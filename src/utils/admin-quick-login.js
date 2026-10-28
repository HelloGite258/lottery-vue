import { loginByToken } from '@/api/auth.js'
import { t } from '@/i18n/index.js'
import { setGlobalAuthSession } from '@/store/global-state.js'
import { showToast } from '@/utils/toast.js'

const PENDING_LOGIN_TICKET_KEY = 'pending_login_ticket'

let handlingToken = ''
let handledToken = ''

function getTokenFromQuery(query = {}) {
	const token = query.loginToken || query.logintoken
	return token ? String(token).trim() : ''
}

function getTokenFromUrl() {
	// #ifdef H5
	if (typeof window === 'undefined') return ''
	try {
		const url = new URL(window.location.href)
		const directToken = url.searchParams.get('loginToken') || url.searchParams.get('logintoken')
		if (directToken) return String(directToken).trim()

		const hash = String(url.hash || '')
		const queryIndex = hash.indexOf('?')
		if (queryIndex === -1) return ''
		const hashParams = new URLSearchParams(hash.slice(queryIndex + 1))
		const hashToken = hashParams.get('loginToken') || hashParams.get('logintoken')
		return hashToken ? String(hashToken).trim() : ''
	} catch (e) {
		return ''
	}
	// #endif
	// #ifndef H5
	return ''
	// #endif
}

function stripTokenFromUrl() {
	// #ifdef H5
	if (typeof window === 'undefined' || !window.history || !window.history.replaceState) return
	try {
		const url = new URL(window.location.href)
		url.searchParams.delete('loginToken')
		url.searchParams.delete('logintoken')

		const hash = String(url.hash || '')
		const queryIndex = hash.indexOf('?')
		if (queryIndex !== -1) {
			const hashPath = hash.slice(0, queryIndex)
			const hashParams = new URLSearchParams(hash.slice(queryIndex + 1))
			hashParams.delete('loginToken')
			hashParams.delete('logintoken')
			const nextHashQuery = hashParams.toString()
			url.hash = nextHashQuery ? `${hashPath}?${nextHashQuery}` : hashPath
		}

		window.history.replaceState(null, document.title, url.toString())
	} catch (e) {
		// URL cleanup is best-effort only.
	}
	// #endif
}

function readStoredTicket() {
	// #ifdef H5
	try {
		const fromWindow = typeof window !== 'undefined' ? window.__pendingLoginTicket : ''
		const fromSession = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(PENDING_LOGIN_TICKET_KEY) : ''
		return String(fromWindow || fromSession || '').trim()
	} catch (e) {
		return ''
	}
	// #endif
	// #ifndef H5
	return ''
	// #endif
}

function clearStoredTicket() {
	// #ifdef H5
	try {
		if (typeof window !== 'undefined') delete window.__pendingLoginTicket
	} catch (e) {}
	try {
		if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(PENDING_LOGIN_TICKET_KEY)
	} catch (e) {}
	// #endif
}

// 先把票据从地址栏和临时存储拿走，再发登录请求，避免后续图片、客服脚本带出 Referer。
function takeLoginTicket(options = {}) {
	const token = getTokenFromQuery(options.query) || getTokenFromUrl() || readStoredTicket()
	stripTokenFromUrl()
	clearStoredTicket()
	return token
}

export function handleAdminQuickLogin(options = {}) {
	const token = takeLoginTicket(options)
	if (!token || token === handlingToken || token === handledToken) return Promise.resolve(null)

	handlingToken = token
	handledToken = token
	return loginByToken(token)
		.then((session) => {
			setGlobalAuthSession(session)
			showToast.success(t('auth.loginSuccess'))
			return session
		})
		.catch((error) => {
			showToast.error((error && error.message) || t('auth.loginFailed'))
			return null
		})
		.finally(() => {
			handlingToken = ''
		})
}
