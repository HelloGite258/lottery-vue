/**
 * 游戏历史记录（本地缓存，不上报服务器）
 *
 * 记的是「玩过哪些游戏」，不是投注流水 —— 投注记录走 bet-records，两回事。
 * 在 openLobbyGameFrame 这个唯一出口写入，所以首页 lobby 和「全部游戏」点进去的
 * 游戏都能记到，不会漏。
 *
 * 同一游戏重复玩只保留一条，按最近一次玩的时间排在最前，超过 MAX_ITEMS 丢最旧的。
 */

import { normalizeGameMeta, metaToCard, readGameList, writeGameList } from './game-meta.js'

const STORAGE_KEY = 'gamePlayHistory'
const MAX_ITEMS = 50

/** 页面监听它刷新计数与列表 */
export const HISTORY_CHANGED_EVENT = 'game-history:changed'

function emit(list) {
	try {
		uni.$emit(HISTORY_CHANGED_EVENT, list)
	} catch (error) {}
}

/**
 * 记录一次开局
 * @param {object} card 任意一处的游戏卡（内部会归一化成精简快照）
 */
export function recordPlayedGame(card) {
	const meta = normalizeGameMeta(card)
	if (!meta) return false
	const rest = readGameList(STORAGE_KEY).filter((item) => item.gameCode !== meta.gameCode)
	const next = [{ ...meta, playedAt: Date.now() }].concat(rest).slice(0, MAX_ITEMS)
	writeGameList(STORAGE_KEY, next)
	emit(next)
	return true
}

/** 历史列表：已转成页面可直接渲染的卡片（新→旧） */
export function getPlayedGames() {
	return readGameList(STORAGE_KEY)
		.map((item) => metaToCard(item, 'hist'))
		.filter(Boolean)
}

export function clearPlayedGames() {
	writeGameList(STORAGE_KEY, [])
	emit([])
}
