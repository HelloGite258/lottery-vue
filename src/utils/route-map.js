/**
 * Tab 短路径与当前路由反查。导航调用处已直接写短链，不再做 /pages 翻译。
 */

export const SHELL_TAB_PATHS = {
	home: '/home',
	agent: '/agent',
	results: '/results',
	tris: '/tris',
	promotions: '/promotions',
	chat: '/chat',
	account: '/account'
}

export const SHELL_PATH_TO_TAB = {
	'/': 'home',
	'/home': 'home',
	'/agent': 'agent',
	'/results': 'results',
	'/tris': 'tris',
	'/promotions': 'promotions',
	'/chat': 'chat',
	'/account': 'account'
}

export function toCleanUrl(url) {
	const raw = String(url || '/home')
	const bare = raw.startsWith('#') ? raw.slice(1) : raw
	if (!bare) return '/home'
	return bare.startsWith('/') ? bare : `/${bare}`
}

export function tabFromRoute(route) {
	if (!route) return 'home'
	if (route.meta && route.meta.tab) return route.meta.tab
	const path = route.path || '/home'
	if (SHELL_PATH_TO_TAB[path]) return SHELL_PATH_TO_TAB[path]
	return 'home'
}
