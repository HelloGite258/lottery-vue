import { navigateToWithProgress } from '@/utils/route-progress.js'

export const LOBBY_GAME_URL_KEY = 'lobby_game_url'

/**
 * 拿到第三方游戏启动链接后：写入本地并跳转全屏 iframe 页（对齐 brazil-f-f go_game）
 * 注意：不要把完整 URL 塞进路由 query —— 长链接里的 %xx 会被 uni 再 decode 一次，破坏 reurl/token。
 * @param {string} url
 */
export function openLobbyGameFrame(url) {
	const link = String(url || '').trim()
	if (!link) return false
	try {
		uni.setStorageSync(LOBBY_GAME_URL_KEY, link)
	} catch (e) {
		return false
	}
	navigateToWithProgress({
		url: '/go-game'
	})
	return true
}

export function readLobbyGameUrl() {
	try {
		return String(uni.getStorageSync(LOBBY_GAME_URL_KEY) || '').trim()
	} catch (e) {
		return ''
	}
}

export function clearLobbyGameUrl() {
	try {
		uni.removeStorageSync(LOBBY_GAME_URL_KEY)
	} catch (e) {}
}
