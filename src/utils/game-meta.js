/**
 * 游戏卡统一快照
 *
 * 首页 lobby（MobileHome）、全部游戏（slot-games）两处拿到的卡片形态不一致：
 *   首页   { key, title, imageUrl, raw }
 *   全部游戏 { key, gameCode, title, imageUrl, raw }
 *   热门位 { key, gameCode, title, imageUrl, url, raw }
 *
 * 历史记录和收藏都要「关掉 app 再进来还能重新开局」，所以必须把再开一局
 * 真正需要的字段一起落盘（/user/gameUrl 依赖 game_code / game_code2 / game_type / id）。
 * 这里统一抽出精简快照，避免把整包厂商对象（含分类树）塞进本地缓存。
 */

import { normalizeBannerImageUrl } from './pc-home-banners.js'

/* 重新开局要用到的字段，其余一律丢弃 */
function pickLaunchFields(raw) {
	if (!raw || typeof raw !== 'object') return {}
	return {
		id: raw.id,
		game_code: raw.game_code,
		gameCode: raw.gameCode,
		game_code2: raw.game_code2,
		gameCode2: raw.gameCode2,
		game_type: raw.game_type,
		gameType: raw.gameType,
		name: raw.name,
		image: raw.image,
		weigh: raw.weigh,
		isHot: raw.isHot,
		isMaintain: raw.isMaintain,
		is_maintain: raw.is_maintain,
		lang: raw.lang
	}
}

/**
 * @param {object} card 任意一处的游戏卡
 * @returns {{gameCode:string,title:string,imageUrl:string,url:string,raw:object}|null}
 */
export function normalizeGameMeta(card) {
	if (!card || typeof card !== 'object') return null
	const raw = card.raw && typeof card.raw === 'object' ? card.raw : {}
	// game_code 最稳；热门位只有 id；再兜底用标题 —— 历史/收藏都以它去重
	const codeSource = raw.game_code || raw.gameCode || card.gameCode || raw.id || card.id || ''
	const gameCode = String(codeSource || '').trim()
	const title = String(card.title || raw.name || raw.gameName || raw.game_name || '').trim()
	const imageUrl = card.imageUrl
		|| normalizeBannerImageUrl(raw.image || raw.img || raw.gameImg || raw.icon || '')
	if (!gameCode && !title) return null
	return {
		gameCode: gameCode || title,
		title: title || gameCode,
		imageUrl: imageUrl || '',
		url: String(card.url || raw.url || '').trim(),
		raw: pickLaunchFields(raw)
	}
}

/**
 * 缓存条目转成页面可直接用的卡片（launchGame 认 card.raw / card.url / card.title）
 */
export function metaToCard(meta, prefix) {
	if (!meta) return null
	return {
		key: `${prefix || 'cached'}-${meta.gameCode}`,
		gameCode: meta.gameCode,
		title: meta.title,
		imageUrl: meta.imageUrl,
		url: meta.url || '',
		raw: meta.raw || {},
		// 历史页要显示「上次玩的时间」，收藏页按收藏时间倒序，两个戳一起带出去
		playedAt: Number(meta.playedAt) || 0,
		favedAt: Number(meta.favedAt) || 0
	}
}

/* ── 本地缓存读写（历史与收藏共用同一套） ── */

/* 内存镜像：首页大厅一屏就有 60+ 个星标，每个都 uni.getStorageSync 同步读 + JSON.parse
   会把首帧拖住。所有写入都经过 writeGameList，镜像跟着一起更新，读直接命中。 */
const listMirror = new Map()

function normalizeList(stored) {
	return Array.isArray(stored) ? stored.filter((item) => item && item.gameCode) : []
}

export function readGameList(storageKey) {
	if (listMirror.has(storageKey)) return listMirror.get(storageKey).slice()
	let list = []
	try {
		const stored = uni.getStorageSync(storageKey)
		list = normalizeList(stored)
	} catch (error) {
		list = []
	}
	listMirror.set(storageKey, list)
	return list.slice()
}

export function writeGameList(storageKey, list) {
	const next = normalizeList(list)
	listMirror.set(storageKey, next)
	try {
		uni.setStorageSync(storageKey, next)
	} catch (error) {}
}

