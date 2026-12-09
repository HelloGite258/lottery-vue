import { hasSavedAccount, getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { isRegisteredPageUrl } from '@/utils/safe-content.js'
import { navigateBackWithProgress, navigateToWithProgress, reLaunchWithProgress } from '@/utils/route-progress.js'
import { getAppActiveTab } from '@/utils/tab-navigation.js'
import { SHELL_TAB_PATHS, toCleanUrl } from '@/utils/route-map.js'
import { t } from '@/i18n/index.js'

export const PC_BREAKPOINT = 900
export const PC_AUTH_PENDING_KEY = 'pcAuthPendingMode'
export const PC_AUTH_OPEN_EVENT = 'pc-auth-open'
export const PC_WALLET_OPEN_EVENT = 'pc-wallet-open'
export const PC_NAV_TAB_EVENT = 'pc-nav-tab'

// 就地底部弹出：壳层里挂了 auth-sheet-host 时，点登录不再跳 /auth 整页
export const APP_AUTH_SHEET_EVENT = 'app-auth-sheet-open'
let authSheetHostCount = 0

export function registerAuthSheetHost() {
	authSheetHostCount += 1
}

export function unregisterAuthSheetHost() {
	authSheetHostCount = Math.max(0, authSheetHostCount - 1)
}

export function isAuthSheetHostReady() {
	return authSheetHostCount > 0
}

export const MOBILE_LOGIN_PAGE = '/auth'
export const PC_HOME_PAGE = '/home'
const AUTH_RETURN_KEY = 'authReturnUrl'
const INDEX_TAB_KEYS = ['home', 'agent', 'results', 'tris', 'promotions', 'chat', 'account']

export function isPcViewport() {
	// 桌面站已下线：电脑浏览器也走手机端页面和跳转
	return false
}

export function resolveAuthMode(mode) {
	if (mode === 'register' || mode === 'login') return mode
	return hasSavedAccount() ? 'login' : 'register'
}

export function queuePcAuthModal(mode = 'login') {
	const resolved = resolveAuthMode(mode)
	try {
		uni.setStorageSync(PC_AUTH_PENDING_KEY, resolved)
	} catch (error) {}
	return resolved
}

export function clearPcAuthPendingMode() {
	try {
		uni.removeStorageSync(PC_AUTH_PENDING_KEY)
	} catch (error) {}
}

export function stripPcAuthQueryFromUrl() {
	// #ifdef H5
	if (typeof window === 'undefined' || !window.history || !window.location) return
	try {
		const url = new URL(window.location.href)
		if (!url.searchParams.has('auth')) return
		url.searchParams.delete('auth')
		const next = `${url.pathname}${url.search}${url.hash}`
		window.history.replaceState(window.history.state, '', next)
	} catch (error) {}
	// #endif
}

export function takePcAuthPendingMode() {
	try {
		const mode = uni.getStorageSync(PC_AUTH_PENDING_KEY) || ''
		if (mode === 'login' || mode === 'register') {
			uni.removeStorageSync(PC_AUTH_PENDING_KEY)
			return mode
		}
	} catch (error) {}
	return ''
}

export function emitOpenPcAuth(mode = 'login') {
	const resolved = resolveAuthMode(mode)
	if (typeof uni !== 'undefined' && typeof uni.$emit === 'function') {
		uni.$emit(PC_AUTH_OPEN_EVENT, resolved)
		return true
	}
	return false
}

export function emitOpenPcWallet(mode = 'deposit') {
	if (typeof uni !== 'undefined' && typeof uni.$emit === 'function') {
		uni.$emit(PC_WALLET_OPEN_EVENT, mode === 'withdraw' ? 'withdraw' : 'deposit')
		return true
	}
	return false
}

export function emitOpenPcTab(tab) {
	if (!tab || typeof uni === 'undefined' || typeof uni.$emit !== 'function') return false
	uni.$emit(PC_NAV_TAB_EVENT, tab)
	return true
}

function currentPagePath() {
	try {
		const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
		const current = pages && pages.length ? pages[pages.length - 1] : null
		const route = current && current.route ? String(current.route) : ''
		if (!route) return ''
		return route.charAt(0) === '/' ? route : `/${route}`
	} catch (error) {
		return ''
	}
}

export function sanitizeAuthReturnUrl(raw) {
	const text = String(raw || '').trim()
	if (!text || text.indexOf('\\') !== -1 || text.indexOf('..') !== -1) return ''
	const cleaned = toCleanUrl(text)
	const path = cleaned.split('?')[0]
	if (path === MOBILE_LOGIN_PAGE) return ''
	if (!isRegisteredPageUrl(cleaned)) return ''
	return cleaned
}

export function rememberAuthReturnFromCurrentPage() {
	const path = currentPagePath()
	if (!path || path === MOBILE_LOGIN_PAGE) return ''
	let url = path
	const tab = getAppActiveTab('home')
	if ((path === '/' || path === '/home') && INDEX_TAB_KEYS.indexOf(tab) !== -1 && tab !== 'home') {
		url = SHELL_TAB_PATHS[tab] || '/home'
	} else if (SHELL_TAB_PATHS[tab] === path) {
		url = path
	}
	url = sanitizeAuthReturnUrl(url)
	if (!url) return ''
	try {
		uni.setStorageSync(AUTH_RETURN_KEY, url)
	} catch (error) {}
	return url
}

export function takeAuthReturnUrl() {
	let raw = ''
	try {
		raw = uni.getStorageSync(AUTH_RETURN_KEY) || ''
		uni.removeStorageSync(AUTH_RETURN_KEY)
	} catch (error) {
		raw = ''
	}
	return sanitizeAuthReturnUrl(raw)
}

export function clearAuthReturnUrl() {
	try {
		uni.removeStorageSync(AUTH_RETURN_KEY)
	} catch (error) {}
}

export function openLoginPage(options = {}) {
	const mode = resolveAuthMode(options.mode)
	const complete = typeof options.complete === 'function' ? options.complete : undefined
	// 当前页面壳层内已有弹层宿主：就地底部弹出，页面不跳转
	if (!options.replace && isAuthSheetHostReady()) {
		uni.$emit(APP_AUTH_SHEET_EVENT, { mode })
		if (complete) complete()
		return
	}
	rememberAuthReturnFromCurrentPage()
	const url = `${MOBILE_LOGIN_PAGE}?mode=${encodeURIComponent(mode)}&resume=1`
	if (options.replace) {
		reLaunchWithProgress({ url, complete })
		return
	}
	navigateToWithProgress({ url, complete })
}

export function navigateToLogin(options = {}) {
	const mode = resolveAuthMode(options.mode)
	const complete = typeof options.complete === 'function' ? options.complete : undefined

	if (isPcViewport(options.breakpoint)) {
		queuePcAuthModal(mode)
		reLaunchWithProgress({
			url: `${PC_HOME_PAGE}?auth=${encodeURIComponent(mode)}`,
			complete
		})
		return
	}

	openLoginPage({ mode, complete })
}

export function showLoginRequiredConfirm(options = {}) {
	const mode = options.mode || 'login'
	uni.showModal({
		title: options.title || t('authGate.title'),
		content: options.content || t('authGate.content'),
		cancelText: options.cancelText || t('common.cancel'),
		confirmText: options.confirmText || t('authGate.confirm'),
		success: (result) => {
			if (result.confirm) navigateToLogin({ mode })
			if (typeof options.success === 'function') options.success(result)
		}
	})
}

export function requireLoginOrLeave(options = {}) {
	if (isLoggedIn(getAuthSession())) return true
	showLoginRequiredConfirm({
		mode: options.mode,
		title: options.title,
		content: options.content,
		success: (result) => {
			if (result && result.confirm) return
			if (typeof options.onCancel === 'function') {
				options.onCancel()
				return
			}
			navigateBackWithProgress({ fallbackUrl: options.fallbackUrl || PC_HOME_PAGE })
		}
	})
	return false
}
