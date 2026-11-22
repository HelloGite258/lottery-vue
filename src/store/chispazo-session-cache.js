/**
 * CHISPAZO（28 选 5）场次数据内存缓存
 *
 * 和 draw-schedule-cache.js（TRIS 场次）同一套策略：
 *   - 首页加载完毕后静默预热，写入此处
 *   - 进入 28 选 5 投注页时立即读取（0 卡顿），后台判断是否过期
 *   - 过期（> STALE_MS）则静默刷新，用新数据平滑替换
 *   - 截止时间在页面侧由 sessionDate + drawTime 换算成绝对时间戳，
 *     缓存里的旧场次不会因为「后端还没把它摘掉」而在投注页继续可投
 */

const STALE_MS = 30 * 1000 // 30 秒后视为过期，触发后台静默刷新

const _cache = {
	/** @type {Array<Object>|null} */
	data: null,
	/** 本次数据拉取时的时间戳 ms，用于换算相对剩余秒数 */
	fetchedAt: 0
}

/**
 * 接口可能返回裸数组，也可能包一层 { sessions: [] }
 * @param {*} payload
 * @returns {Array<Object>}
 */
export function normalizeChispazoSessionList(payload) {
	if (Array.isArray(payload)) return payload
	if (payload && Array.isArray(payload.sessions)) return payload.sessions
	if (payload && Array.isArray(payload.rows)) return payload.rows
	return []
}

/** 写入缓存（每次请求成功后调用） */
export function setChispazoSessionCache(payload) {
	_cache.data = normalizeChispazoSessionList(payload)
	_cache.fetchedAt = Date.now()
}

/** 读取缓存数据 */
export function getChispazoSessionCache() {
	return _cache.data
}

/** 读取缓存写入时间戳 */
export function getChispazoSessionCacheFetchedAt() {
	return _cache.fetchedAt
}

/** 是否已有缓存 */
export function hasChispazoSessionCache() {
	return Array.isArray(_cache.data)
}

/** 缓存是否已超时（需要后台刷新） */
export function isChispazoSessionCacheStale() {
	return !_cache.fetchedAt || (Date.now() - _cache.fetchedAt > STALE_MS)
}
