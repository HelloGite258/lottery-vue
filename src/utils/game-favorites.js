/**
 * 游戏收藏（本地缓存，不上报服务器）
 *
 * 和 game-fav-btn 星标共用这一份数据：点星标写这里，收藏面板读这里。
 * 存的是完整精简快照（不只是 gameCode），因为收藏面板要直接渲染封面并支持再开一局。
 *
 * 说明：旧版 game-fav-btn 曾用 `gameFavoriteIds` 只存 id 数组，且该组件从未被
 * 任何页面引用（等于没有真实数据），所以这里不迁移那个 key，直接启用新结构。
 */

import { normalizeGameMeta, metaToCard, readGameList, writeGameList } from './game-meta.js'

const STORAGE_KEY = 'gameFavorites'
const MAX_ITEMS = 100

/** 页面监听它刷新星标状态与计数 */
export const FAVORITE_CHANGED_EVENT = 'game-favorite:changed'

function emit(payload) {
	try {
		uni.$emit(FAVORITE_CHANGED_EVENT, payload)
	} catch (error) {}
}

export function getFavoriteGames() {
	return readGameList(STORAGE_KEY)
		.map((item) => metaToCard(item, 'fav'))
		.filter(Boolean)
}

export function isFavoriteGame(gameCode) {
	const code = String(gameCode || '').trim()
	if (!code) return false
	return readGameList(STORAGE_KEY).some((item) => item.gameCode === code)
}

/**
 * 切换收藏状态
 * @param {object} card 任意一处的游戏卡
 * @returns {{active:boolean,changed:boolean}}
 */
export function toggleFavoriteGame(card) {
	const meta = normalizeGameMeta(card)
	if (!meta) return { active: false, changed: false }
	const list = readGameList(STORAGE_KEY)
	const index = list.findIndex((item) => item.gameCode === meta.gameCode)
	let active = false
	if (index === -1) {
		list.unshift({ ...meta, favedAt: Date.now() })
		active = true
	} else {
		list.splice(index, 1)
	}
	const next = list.slice(0, MAX_ITEMS)
	writeGameList(STORAGE_KEY, next)
	emit({ gameCode: meta.gameCode, active, list: next })
	return { active, changed: true }
}
