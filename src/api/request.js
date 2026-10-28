import siteConfig from '@/config/site.js'
import { t } from '@/i18n/index.js'
import { showLoading, hideLoading } from '@/utils/loading.js'
import { getAuthSession, clearAuthSession } from '@/utils/auth-storage.js'
import { getDeviceId } from '@/utils/device-id.js'
import { navigateToLogin } from '@/utils/auth-navigation.js'
import { classifyAuthFailure, getServiceErrorMessage } from '@/utils/service-error-code.js'
import { showToast } from '@/utils/toast.js'
import { APP_EVENTS, emitAppEvent } from '@/utils/app-events.js'
import { buildSignedRequest, syncServerTime } from '@/utils/sign.js'
import { getPromoSource } from '@/utils/invite-referral.js'

const AUTH_ERROR_CODES = [401, 4011, 4012, 4013]

// 验签失败(后端 SignatureInterceptor 返回)
const SIGN_ERROR_CODE = 1101
const SIGN_REFRESH_GUARD_KEY = 'sign_refresh_guard_at'

function getResponseHeader(headers, name) {
	if (!headers) return ''
	if (headers[name] !== undefined) return headers[name]
	const lower = name.toLowerCase()
	const key = Object.keys(headers).find((k) => k.toLowerCase() === lower)
	return key ? headers[key] : ''
}

// 校准重试后仍 1101:大概率是缓存的旧版页面(如换过签名密钥),提示后整页刷新拉新包。
// 60 秒防死循环:刷新后还失败说明不是缓存问题,刷也没用,只提示不再刷
function handleSignatureError() {
	showToast.error(t('serviceError.ERROR1101'))
	let last = 0
	try { last = Number(uni.getStorageSync(SIGN_REFRESH_GUARD_KEY)) || 0 } catch (e) {}
	if (Date.now() - last < 60000) return
	try { uni.setStorageSync(SIGN_REFRESH_GUARD_KEY, String(Date.now())) } catch (e) {}
	// 给 toast 一点展示时间;整页刷新仅 H5 有效
	setTimeout(() => {
		if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') {
			window.location.reload()
		}
	}, 1500)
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

function buildRequestUrl(url) {
	const baseApiUrl = String(siteConfig.baseApiUrl || '').replace(/\/$/, '')
	const requestPath = String(url || '').replace(/^\//, '')
	return baseApiUrl ? `${baseApiUrl}/${requestPath}` : `/${requestPath}`
}

function buildAuthHeader() {
	const token = getAuthSession().token
	return token ? { Authorization: token } : {}
}

function buildDeviceHeader() {
	const deviceId = getDeviceId()
	return deviceId ? { 'X-Device-Id': deviceId } : {}
}

// 推广渠道头:未登录用户各渠道配置不同(如按代理下发的 gameBaseSet),后端靠它区分。
// 取现成的单槽位推广来源(inv/ic/sc/ia,最后点击的链接覆盖旧的,30 天归因窗口),同一时刻只有一种;
// 头名 = "x-" + 来源类型(如 x-ia / x-ic),值为编码,与后端 request.getHeader("x-ia") 口径一致。
// 无来源(自然流量)不带头;签名(X-T/X-N/X-S)只覆盖 query/body,加头不影响验签
function buildPromoHeader() {
	try {
		const source = getPromoSource()
		if (!source) return {}
		const headers = {}
		headers['x-' + source.type] = source.code
		return headers
	} catch (e) {
		return {}
	}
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
export function request({ url, method = 'GET', data = {}, header = {}, loading = false, toastError = false, silent = false, _signRetried = false }) {
	if (loading) {
		showLoading(t('common.loading'))
	}

	// 请求签名(X-T/X-N/X-S):query/body 的序列化统一交给 sign.js,保证签名与发送字节一致
	const signed = buildSignedRequest({ url, method, data, secret: siteConfig.signSecret })
	const requestToken = getAuthSession().token || ''

	return new Promise((resolve, reject) => {
		uni.request({
			url: buildRequestUrl(signed.url),
			method,
			data: signed.data,
			header: {
				'content-type': 'application/json',
				...buildDeviceHeader(),
				...buildPromoHeader(),
				...buildAuthHeader(),
				...signed.headers,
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

				// 验签失败:先用响应头 X-ST 的服务器时间校准时钟偏差,静默重试一次
				// (设备时间不准的用户由此自愈),重试仍失败才提示并刷新页面
				if (bizCode === SIGN_ERROR_CODE) {
					if (!_signRetried) {
						syncServerTime(getResponseHeader(response.header, 'X-ST'))
						resolve(request({ url, method, data, header, loading, toastError, silent, _signRetried: true }))
						return
					}
					handleSignatureError()
					rejectWithServiceError(reject, bizCode, body && body.message, response, body)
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
