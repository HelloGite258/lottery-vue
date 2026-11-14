import { getAuthSession, hasSavedAccount, isLoggedIn } from '@/utils/auth-storage.js'
import { navigateToLogin } from '@/utils/auth-navigation.js'

/**
 * 未登录不允许进入的底部 tab。
 * 「代理 / Agente」是拉新推广页，游客进去只会看到空数据，
 * 所以点击时不切页，直接在当前页盖一层登录/注册弹窗。
 */
export const LOGIN_REQUIRED_TABS = ['agent']

export function isLoginRequiredTab(key) {
	return LOGIN_REQUIRED_TABS.indexOf(String(key || '')) !== -1
}

/**
 * tab 级登录闸门。
 * @returns {boolean} true = 放行；false = 已拦截并弹出登录/注册层，调用方必须中止切页
 */
export function requireLoginForTab(key, options = {}) {
	if (!isLoginRequiredTab(key)) return true
	if (isLoggedIn(getAuthSession())) return true
	// 不强制 mode：老用户弹登录、全新用户弹注册，弹窗内本身可互切
	const mode = options.mode || (hasSavedAccount() ? 'login' : 'register')
	navigateToLogin({ mode })
	return false
}

/**
 * 整页级登录闸门（充值 / 提现这类必须登录才有意义的页面）。
 * 未登录就直接在页面里盖一层登录/注册 sheet —— 不再弹「需要登录，是否前往」的 showModal 提示框。
 * 页面需自带 <AuthSheetHost />，否则会退化成跳 /auth 整页。
 * @returns {boolean} true = 已登录放行；false = 已弹出登录/注册层
 */
export function requirePageLogin(options = {}) {
	if (isLoggedIn(getAuthSession())) return true
	const mode = options.mode || (hasSavedAccount() ? 'login' : 'register')
	navigateToLogin({ mode })
	return false
}
