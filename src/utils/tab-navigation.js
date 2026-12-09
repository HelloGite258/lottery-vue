import { redirectTabWithProgress } from '@/utils/route-progress.js'
import { openRecharge } from '@/utils/recharge-sheet.js'
import { SHELL_TAB_PATHS } from '@/utils/route-map.js'

export const HOME_ACTIVE_TAB_KEY = 'homeActiveTab'
export const APP_ACTIVE_TAB_KEY = 'appActiveTab'

const HOME_TAB_KEYS = ['home']
const APP_TAB_ORDER = ['home', 'agent', 'recharge', 'chat', 'account']
// promotions 保留在壳内 tab 表中：底栏已换成聊天大厅，但抽屉/活动入口仍可能跳 /promotions
const SHELL_TABS = ['home', 'agent', 'results', 'tris', 'promotions', 'chat', 'account']

export const APP_TAB_ROUTES = {
	home: '/home',
	agent: '/agent',
	results: '/results',
	tris: '/tris',
	promotions: '/promotions',
	chat: '/chat',
	account: '/account',
	recharge: '/recharge'
}

export function isHomeTabKey(key) {
	return HOME_TAB_KEYS.includes(key)
}

export function saveAppActiveTab(key) {
	try {
		uni.setStorageSync(APP_ACTIVE_TAB_KEY, key || 'home')
	} catch (error) {}
	return key || 'home'
}

export function getAppActiveTab(defaultKey = 'home') {
	try {
		return uni.getStorageSync(APP_ACTIVE_TAB_KEY) || defaultKey
	} catch (error) {
		return defaultKey
	}
}

export function saveHomeActiveTab(key) {
	if (!isHomeTabKey(key)) return ''
	try {
		uni.setStorageSync(HOME_ACTIVE_TAB_KEY, key)
	} catch (error) {}
	return key
}

export function takeHomeActiveTab() {
	let tabKey = ''
	try {
		tabKey = uni.getStorageSync(HOME_ACTIVE_TAB_KEY) || ''
		uni.removeStorageSync(HOME_ACTIVE_TAB_KEY)
	} catch (error) {
		tabKey = ''
	}
	return isHomeTabKey(tabKey) ? tabKey : ''
}

/**
 * 与 brazil 一致：底栏切到独立子路由 /home /agent /account …
 */
export function navigateAppTab(key, currentKey = '', query = '') {
	if (!key || (key === currentKey && !query)) return { type: 'noop', key }

	if (key === 'recharge') {
		openRecharge()
		return { type: 'route', key }
	}

	if (SHELL_TABS.indexOf(key) === -1) return { type: 'unknown', key }

	saveAppActiveTab(key)
	if (isHomeTabKey(key)) saveHomeActiveTab(key)
	const direction = getTabTransitionDirection(currentKey, key)

	const params = []
	String(query || '').replace(/^\?/, '').split('&').forEach((part) => {
		if (!part) return
		if (part.indexOf('tab=') === 0) {
			params.push('activityTab=' + encodeURIComponent(part.slice(4)))
			return
		}
		params.push(part)
	})

	const base = SHELL_TAB_PATHS[key] || '/home'
	const url = params.length ? `${base}?${params.join('&')}` : base
	redirectTabWithProgress({ url }, { direction })
	return { type: 'route', key }
}

function getTabTransitionDirection(currentKey, nextKey) {
	const currentIndex = APP_TAB_ORDER.indexOf(currentKey)
	const nextIndex = APP_TAB_ORDER.indexOf(nextKey)
	if (currentIndex === -1 || nextIndex === -1) return 'from-right'
	return nextIndex < currentIndex ? 'from-left' : 'from-right'
}
