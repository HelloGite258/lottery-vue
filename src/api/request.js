import siteConfig from '@/config/site.js'
import { t } from '@/i18n/index.js'
import { showLoading, hideLoading } from '@/utils/loading.js'
import { getAuthSession, clearAuthSession } from '@/utils/auth-storage.js'
import { navigateToLogin } from '@/utils/auth-navigation.js'
import { classifyAuthFailure, getServiceErrorMessage } from '@/utils/service-error-code.js'
import { showToast } from '@/utils/toast.js'
import { APP_EVENTS, emitAppEvent } from '@/utils/app-events.js'
import { getAppConfig } from '@/utils/runtime-config.js'

const AUTH_ERROR_CODES = [401, 4011, 4012, 4013]

// query/body 序列化:
// - GET:把 data 编码合进 url(底层 fetch 的 GET 不带 body,参数必须进 url)
// - 非 GET:统一 stringify 成字符串,交给底层原样发送
function serializeRequest({ url, method, data }) {
	const m = String(method || 'GET').toUpperCase()
	const rawUrl = String(url || '')
	if (m !== 'GET') {
		return { url: rawUrl, data: typeof data === 'string' ? data : JSON.stringify(data == null ? {} : data) }
	}
	const obj = data || {}
	const extra = []
	Object.keys(obj).forEach((k) => {
		const v = obj[k]
		if (v === null || v === undefined) return
		extra.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)))
	})
	if (!extra.length) return { url: rawUrl, data: {} }
	return { url: rawUrl + (rawUrl.indexOf('?') >= 0 ? '&' : '?') + extra.join('&'), data: {} }
}

let _redirectingToLogin = false

function isCurrentAuthPage() {
	try {
		const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
		const current = pages && pages.length ? pages[pages.length - 1] : null
		const route = current && current.route ? String(current.route) : ''
		return route.indexOf('auth') !== -1
	} catch (error) {
		return false
	}
}

function promptLogin(message) {
	if (isCurrentAuthPage() || _redirectingToLogin) return
	if (message) showToast.error(message)
	_redirectingToLogin = true
	navigateToLogin({
		complete: () => {
			_redirectingToLogin = false
		}
	})
}

// 空 Token 是「未登录」(Not Login!)，Redis 没有或 lapseTime 过了才是失效。
// 响应回来时如果本地 Token 已经换成另一个，说明这是旧请求，不能清掉新会话。
function handleAuthFailure(code, message, requestToken) {
	const kind = classifyAuthFailure(code, message)
	if (!kind || kind === 'locked') return
	const currentToken = getAuthSession().token || ''
	const sentToken = requestToken || ''
	if (sentToken && currentToken && sentToken !== currentToken) return
	if (kind === 'guest') {
		if (currentToken) return
		promptLogin(t('serviceError.ERROR4011'))
		return
	}
	clearAuthSession()
	emitAppEvent(APP_EVENTS.AUTH_EXPIRED)
	promptLogin(t(kind === 'invalid' ? 'serviceError.ERROR4013' : 'serviceError.ERROR4012'))
}

// baseURL 取运行时配置 SERVER_ROOT（public/runtime-config.js），部署时改配置即可，不用重新打包。
// 没配 SERVER_ROOT 时回落到 siteConfig.baseApiUrl，老配置仍然有效。
function buildRequestUrl(url) {
	const runtimeRoot = getAppConfig().SERVER_ROOT
	const base = String(runtimeRoot || siteConfig.baseApiUrl || '').replace(/\/+$/, '')
	const requestPath = String(url || '').replace(/^\/+/, '')
	return base ? `${base}/${requestPath}` : `/${requestPath}`
}

function buildAuthHeader() {
	const token = getAuthSession().token
	return token ? { Authorization: token } : {}
}

// 推广渠道头：与 brazil-f-f 对齐，只带 X-IA（代理）/ X-IC（业务员）两个。
// 这两个都在后端 Access-Control-Allow-Headers 白名单里，跨域预检能过；
// 早先的 X-Device-Id / x-inv / x-sc 不在白名单，跨域时浏览器会在 OPTIONS 阶段拦掉全部请求。
// 来源仍用本地单槽位推广记录（inv/ic/sc/ia，最后点击的覆盖旧的，30 天归因窗口）：
// inv / sc 不走请求头，落地打点由 /user/promo/visit 上报（见 api/promo.js）。
function buildPromoHeader() {
	const headers = {}
	try {
		if (typeof localStorage === 'undefined') return headers
		const ia = localStorage.getItem('ia')
		if (ia) headers['X-IA'] = ia
		const ic = localStorage.getItem('ic')
		if (ic) headers['X-IC'] = ic
	} catch (e) {}
	return headers
}

function rejectWithServiceError(reject, code, fallbackMessage, response, result) {
	const error = {
		code,
		message: getServiceErrorMessage(code, fallbackMessage),
		response,
		result
	}
	emitAppEvent(APP_EVENTS.API_ERROR, error)
	reject(error)
}

function isAccountLockedResponse(code, message) {
	return String(code) === '401' && String(message || '').trim().toLowerCase() === 'account is locked!'
}

// silent：连非 2xx 和网络失败的 toast 一起吞掉。
// toastError 只管业务码报错，网络层的两处 showToast.error 是无条件的，
// 后台常驻轮询（开奖通知）网断时会一直弹提示打断浏览，所以需要这个开关。
export function request({ url, method = 'GET', data = {}, header = {}, loading = false, toastError = false, silent = false }) {
	if (loading) {
		showLoading(t('common.loading'))
	}

	// query/body 序列化统一走 serializeRequest,保证发给后端的字节是确定的
	const payload = serializeRequest({ url, method, data })
	const requestToken = getAuthSession().token || ''

	return new Promise((resolve, reject) => {
		uni.request({
			url: buildRequestUrl(payload.url),
			method,
			data: payload.data,
			header: {
				'content-type': 'application/json',
				...buildPromoHeader(),
				...buildAuthHeader(),
				...header
			},
			success: (response) => {
				if (loading) hideLoading()
				const statusCode = Number(response.statusCode)
				const body = response.data
				const bizCode = Number(body && body.code)

				if ((statusCode === 401 || AUTH_ERROR_CODES.indexOf(bizCode) !== -1) && !isAccountLockedResponse(body && body.code, body && body.message)) {
					const code = AUTH_ERROR_CODES.indexOf(bizCode) !== -1 ? bizCode : 401
					handleAuthFailure(code, body && body.message, requestToken)
					rejectWithServiceError(reject, code, body && body.message, response, body)
					return
				}

				if (statusCode >= 200 && statusCode < 300) {
					if (body && (body.success === false || (body.code != null && Number(body.code) !== 200))) {
						const message = getServiceErrorMessage(body.code, body.message)
						if (toastError) showToast.error(message)
						rejectWithServiceError(reject, body.code, body.message, response, body)
						return
					}
					resolve(body)
					return
				}

				const code = body && body.code
				const fallback = (body && body.message) || t('serviceError.REQUEST_FAILED')
				const message = getServiceErrorMessage(code, fallback)
				if (!silent) showToast.error(message)
				rejectWithServiceError(reject, code, fallback, response, body)
			},
			fail: (err) => {
				if (loading) hideLoading()
				const error = {
					...err,
					message: (err && err.message) || t('serviceError.NETWORK_ERROR')
				}
				if (!silent) showToast.error(error.message)
				emitAppEvent(APP_EVENTS.API_ERROR, error)
				reject(error)
			}
		})
	})
}
