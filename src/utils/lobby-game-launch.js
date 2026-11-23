import { navigateToWithProgress } from '@/utils/route-progress.js'
import { recordPlayedGame } from '@/utils/game-history.js'
import { getGameLaunchUrl } from '@/api/promotions.js'
import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { openLoginPage } from '@/utils/auth-navigation.js'

export const LOBBY_GAME_URL_KEY = 'lobby_game_url'

/**
 * 拿到第三方游戏启动链接后：写入本地并跳转全屏 iframe 页（对齐 brazil-f-f go_game）
 * 注意：不要把完整 URL 塞进路由 query —— 长链接里的 %xx 会被 uni 再 decode 一次，破坏 reurl/token。
 *
 * 这里是「真正进游戏」的唯一出口，所以历史记录也在这里写：
 * 首页 lobby 和「全部游戏」的入口都汇到这里，不会出现某条路径漏记。
 *
 * @param {string} url 游戏启动链接
 * @param {object} [gameCard] 游戏卡（可选）：传了就记一条历史，不传只跳转
 */
export function openLobbyGameFrame(url, gameCard) {
	const link = String(url || '').trim()
	if (!link) return false
	try {
		uni.setStorageSync(LOBBY_GAME_URL_KEY, link)
	} catch (e) {
		return false
	}
	// 能拿到可用链接才记，避免把「点了但没进去」也算成玩过
	if (gameCard) recordPlayedGame(gameCard)
	navigateToWithProgress({
		url: '/go-game'
	})
	return true
}

/**
 * 从一张游戏卡直接开局（历史 / 收藏这类「只剩一张卡、没有列表上下文」的页面用）
 *
 * 与「全部游戏」页点卡片的逻辑一致：维护中不启动、未登录先登录、
 * 有直达链接就直接进、否则用 game_code 换一次启动链接。
 * 无论走哪条，最终都汇到 openLobbyGameFrame，所以历史记录照常写入。
 *
 * @param {object} card 游戏卡（含 raw / url）
 * @returns {boolean} 是否已发起启动（false 表示维护中或缺链接）
 */
export function launchLobbyGame(card) {
	if (!card || typeof card !== 'object') return false
	const raw = card.raw && typeof card.raw === 'object' ? card.raw : null
	const directUrl = String(card.url || '').trim()
	if (!raw) {
		return directUrl ? openLobbyGameFrame(directUrl, card) : false
	}
	if (raw.isMaintain === true || raw.is_maintain === true) return false
	const gameCode = raw.game_code || raw.gameCode || ''
	const gameCode2 = raw.game_code2 || raw.gameCode2 || ''
	if (!isLoggedIn(getAuthSession())) {
		openLoginPage({ mode: 'login' })
		return false
	}
	if (!gameCode) {
		return directUrl ? openLobbyGameFrame(directUrl, card) : false
	}
	getGameLaunchUrl({
		id: raw.id,
		game_code: gameCode,
		game_code2: gameCode2,
		game_type: raw.game_type != null ? raw.game_type : raw.gameType,
		image: raw.image || '',
		name: raw.name || card.title || '',
		weigh: raw.weigh,
		isHot: raw.isHot,
		isMaintain: raw.isMaintain,
		lang: raw.lang || 'en',
		what: 'money'
	}).then((url) => {
		const link = typeof url === 'string'
			? url.trim()
			: String((url && (url.url || url.gameUrl || url.data)) || '').trim()
		if (link) openLobbyGameFrame(link, card)
	}).catch(() => {})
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
