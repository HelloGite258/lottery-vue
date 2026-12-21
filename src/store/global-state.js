import { getUserInfo } from '@/api/auth.js'
import { getAuthSession, saveAuthSession, clearAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { APP_EVENTS, emitAppEvent, onAppEvent } from '@/utils/app-events.js'
import { shouldApplyUserRefresh } from '@/utils/user-refresh-guard.js'

const listeners = []
let refreshSeq = 0

function invalidateInflightUserRefresh() {
	refreshSeq += 1
	if (globalState.refreshingUser) {
		globalState.refreshingUser = false
		notify()
	}
}

export const globalState = {
	authSession: getAuthSession(),
	userInfo: getAuthSession().userInfo || null,
	isLogin: isLoggedIn(getAuthSession()),
	refreshingUser: false,
	lastError: null
}

function notify() {
	listeners.slice().forEach((listener) => {
		if (typeof listener === 'function') listener({ ...globalState })
	})
}

export function subscribeGlobalState(listener) {
	if (typeof listener !== 'function') return function noop() {}
	listeners.push(listener)
	listener({ ...globalState })
	return function unsubscribe() {
		const index = listeners.indexOf(listener)
		if (index !== -1) listeners.splice(index, 1)
	}
}

export function setGlobalAuthSession(session, options = {}) {
	invalidateInflightUserRefresh()
	const saved = saveAuthSession(session || {}, { emit: false })
	globalState.authSession = saved
	globalState.userInfo = saved.userInfo || null
	globalState.isLogin = isLoggedIn(saved)
	notify()

	if (options.emit !== false) {
		emitAppEvent(APP_EVENTS.AUTH_CHANGED, {
			isLogin: globalState.isLogin,
			userInfo: globalState.userInfo
		})
	}
	return { ...globalState }
}

export function clearGlobalAuthSession(options = {}) {
	invalidateInflightUserRefresh()
	clearAuthSession({ emit: false })
	globalState.authSession = { token: '', userInfo: null }
	globalState.userInfo = null
	globalState.isLogin = false
	notify()

	if (options.emit !== false) {
		emitAppEvent(APP_EVENTS.AUTH_CHANGED, {
			isLogin: false,
			userInfo: null
		})
	}
	return { ...globalState }
}

export function syncGlobalAuthFromStorage(options = {}) {
	invalidateInflightUserRefresh()
	const session = getAuthSession()
	globalState.authSession = session
	globalState.userInfo = session.userInfo || null
	globalState.isLogin = isLoggedIn(session)
	notify()
	if (options.emit) {
		emitAppEvent(APP_EVENTS.AUTH_CHANGED, {
			isLogin: globalState.isLogin,
			userInfo: globalState.userInfo
		})
	}
	return { ...globalState }
}

export function setGlobalError(error) {
	globalState.lastError = error || null
	notify()
	return globalState.lastError
}

/**
 * 合并用户信息时保留本地手机号：服务端有就用服务端的，没有就沿用本地会话里的。
 */
function keepLocalMobile(nextUserInfo, localUserInfo) {
	if (!nextUserInfo || typeof nextUserInfo !== 'object') return nextUserInfo || null
	const serverMobile = nextUserInfo.mobile || nextUserInfo.phone || ''
	if (serverMobile) return nextUserInfo
	const localMobile = (localUserInfo && (localUserInfo.mobile || localUserInfo.phone)) || ''
	if (!localMobile) return nextUserInfo
	return { ...nextUserInfo, mobile: localMobile }
}

export function refreshGlobalUserInfo(options = {}) {
	const session = getAuthSession()
	if (!session.token) {
		clearGlobalAuthSession({ emit: options.emit !== false })
		return Promise.resolve(null)
	}
	if (globalState.refreshingUser && !options.force) {
		return Promise.resolve(globalState.userInfo)
	}

	const requestToken = session.token
	const requestSeq = ++refreshSeq
	globalState.refreshingUser = true
	notify()
	return getUserInfo()
		.then((userInfo) => {
			const currentToken = getAuthSession().token
			if (!shouldApplyUserRefresh({
				requestSeq,
				requestToken,
				currentToken,
				latestSeq: refreshSeq
			})) {
				return null
			}
			const nextSession = {
				token: requestToken,
				// gameUser 不返回手机号，刷新时保留本地已有的 mobile / phone，
				// 否则注册时存下的号码会被整体覆盖掉，个人资料页又变成「未绑定」。
				userInfo: keepLocalMobile(userInfo, session.userInfo)
			}
			saveAuthSession(nextSession, { emit: false })
			globalState.authSession = nextSession
			globalState.userInfo = nextSession.userInfo
			globalState.isLogin = true
			emitAppEvent(APP_EVENTS.USER_INFO_UPDATED, globalState.userInfo)
			if (options.emitAuth) {
				emitAppEvent(APP_EVENTS.AUTH_CHANGED, {
					isLogin: true,
					userInfo: globalState.userInfo
				})
			}
			return globalState.userInfo
		})
		.catch((error) => {
			setGlobalError(error)
			if (options.throwError) throw error
			return null
		})
		.finally(() => {
			if (requestSeq !== refreshSeq) return
			globalState.refreshingUser = false
			notify()
		})
}

/**
 * 本地打补丁更新用户信息(如 WS 推送带来的结算后余额):只合并字段 + 落缓存 + 广播 USER_INFO_UPDATED,
 * 不发 AUTH_CHANGED(那会让 ws-client 误以为换了 token 去重连)。未登录时忽略。
 */
export function patchGlobalUserInfo(partial) {
	if (!partial || typeof partial !== 'object') return null
	const session = getAuthSession()
	if (!session.token || !session.userInfo) return null
	invalidateInflightUserRefresh()
	const nextSession = {
		token: session.token,
		userInfo: { ...session.userInfo, ...partial }
	}
	saveAuthSession(nextSession, { emit: false })
	globalState.authSession = nextSession
	globalState.userInfo = nextSession.userInfo
	emitAppEvent(APP_EVENTS.USER_INFO_UPDATED, globalState.userInfo)
	notify()
	return globalState.userInfo
}

let installed = false
let offAuthExpired = null
let offAuthChanged = null
let offApiError = null

export function installGlobalState(VueOrApp) {
	if (!VueOrApp || installed) return
	installed = true

	if (VueOrApp.prototype) {
		VueOrApp.prototype.$globalState = globalState
		VueOrApp.prototype.$refreshUserInfo = refreshGlobalUserInfo
	} else if (VueOrApp.config && VueOrApp.config.globalProperties) {
		VueOrApp.config.globalProperties.$globalState = globalState
		VueOrApp.config.globalProperties.$refreshUserInfo = refreshGlobalUserInfo
	}

	offAuthExpired = onAppEvent(APP_EVENTS.AUTH_EXPIRED, () => {
		clearGlobalAuthSession({ emit: true })
	})

	offAuthChanged = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => {
		syncGlobalAuthFromStorage({ emit: false })
	})

	offApiError = onAppEvent(APP_EVENTS.API_ERROR, (error) => {
		setGlobalError(error)
	})

	syncGlobalAuthFromStorage({ emit: false })
}

export function uninstallGlobalState() {
	if (offAuthExpired) offAuthExpired()
	if (offAuthChanged) offAuthChanged()
	if (offApiError) offApiError()
	offAuthExpired = null
	offAuthChanged = null
	offApiError = null
	installed = false
}
