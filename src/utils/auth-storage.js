import { APP_EVENTS, emitAppEvent } from '@/utils/app-events.js'
import { purgeStoredPassword } from '@/utils/saved-auth-credentials.js'

const AUTH_TOKEN_KEY = 'authToken'
const AUTH_USER_KEY = 'authUserInfo'
// 登录成功时写入，退出登录不清除；用于区分"曾经登录过"和"全新用户"
const AUTH_EVER_LOGGED_IN_KEY = 'authEverLoggedIn'

export function saveAuthSession(session, options = {}) {
	const token = session && session.token ? session.token : ''
	const userInfo = session && session.userInfo ? session.userInfo : null

	if (token) {
		uni.setStorageSync(AUTH_TOKEN_KEY, token)
		// 只要成功登录一次就永久标记，供登录守卫判断跳登录还是注册
		uni.setStorageSync(AUTH_EVER_LOGGED_IN_KEY, '1')
	}

	if (userInfo) {
		uni.setStorageSync(AUTH_USER_KEY, userInfo)
	}

	const saved = {
		token,
		userInfo
	}
	if (options.emit !== false) {
		emitAppEvent(APP_EVENTS.AUTH_CHANGED, {
			isLogin: Boolean(token),
			userInfo
		})
	}
	return saved
}

/**
 * 是否存在历史账号，用于决定未登录时跳登录还是注册：
 *  - auth_saved_creds   : 勾选「记住账号」时只写入账号，退出登录不清除
 *  - authEverLoggedIn   : 登录成功时写入的永久标记，退出不清除
 * 任意一个存在 → 跳登录；均不存在 → 跳注册
 */
export function hasSavedAccount() {
	const hasCreds = !!uni.getStorageSync('auth_saved_creds')
	const hasEverLoggedIn = !!uni.getStorageSync(AUTH_EVER_LOGGED_IN_KEY)
	return hasCreds || hasEverLoggedIn
}

export function getAuthSession() {
	const token = uni.getStorageSync(AUTH_TOKEN_KEY) || ''
	const userInfo = uni.getStorageSync(AUTH_USER_KEY) || null

	return {
		token,
		userInfo
	}
}

export function clearAuthSession(options = {}) {
	// 含密码的旧 auth_saved_creds 整条删除。下面仍只移除 Token 和用户资料，不移除「曾经登录过」标记。
	purgeStoredPassword()
	uni.removeStorageSync(AUTH_TOKEN_KEY)
	uni.removeStorageSync(AUTH_USER_KEY)
	if (options.emit !== false) {
		emitAppEvent(APP_EVENTS.AUTH_CHANGED, {
			isLogin: false,
			userInfo: null
		})
	}
}

export function isLoggedIn(session) {
	// 不传参时按当前本地会话判断；此前空调用永远返回 false，
	// 导致依赖登录态的常驻监听（如 WebSocket 订阅）从不建立。
	const s = session || getAuthSession()
	const token = s && s.token
	return typeof token === 'string' && token.trim() !== ''
}

/** 站点计价货币符号（尼日利亚奈拉）。余额展示统一走这里，只改一处即可全站切换 */
export const CURRENCY_SYMBOL = '₦'

export function formatUserBalance(userInfo, symbol = CURRENCY_SYMBOL) {
	const amount = Number(userInfo && userInfo.money != null ? userInfo.money : 0)
	const safeAmount = Number.isFinite(amount) ? amount : 0
	return `${symbol}${safeAmount.toLocaleString('en-US', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})}`
}

/**
 * 余额拆成三段：货币符号 / 整数 / 小数。
 * 首页顶栏、账户页余额卡、侧边抽屉三处都按这三段渲染（符号和小数小一号、弱一档），
 * 视觉口径统一在这里，不要在组件里各写一遍 toLocaleString。
 */
export function formatUserBalanceParts(userInfo, symbol = CURRENCY_SYMBOL) {
	const amount = Number(userInfo && userInfo.money != null ? userInfo.money : 0)
	const safeAmount = Number.isFinite(amount) ? amount : 0
	const formatted = safeAmount.toLocaleString('en-US', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})
	const dot = formatted.lastIndexOf('.')
	return {
		symbol: symbol || '',
		int: dot === -1 ? formatted : formatted.slice(0, dot),
		dec: dot === -1 ? '.00' : formatted.slice(dot)
	}
}
