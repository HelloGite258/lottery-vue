/**
 * 投注页赛程数据内存缓存
 *
 * 策略：
 *   - 首页加载完毕后静默预热，写入此处
 *   - 进入投注页时立即读取（0 卡顿），后台判断是否过期
 *   - 过期（> STALE_MS）则静默刷新，用新数据平滑替换
 *   - 倒计时用 fetchedAt + lastDrawTime 推算绝对截止时间，
 *     避免每次刷新导致倒计时跳变
 */

const STALE_MS = 30 * 1000 // 30 秒后视为过期，触发后台静默刷新

const _cache = {
	/** @type {Array<{produkName:string, periodNo:string, lastDrawTime:number, drawStatus:number}>|null} */
	data: null,
	/** 本次数据拉取时的时间戳 ms，用于修正倒计时 */
	fetchedAt: 0
}

/** 写入缓存（每次请求成功后调用） */
export function setDrawScheduleCache(list) {
	_cache.data = list || []
	_cache.fetchedAt = Date.now()
}

/** 读取缓存数据 */
export function getDrawScheduleCache() {
	return _cache.data
}

/** 读取缓存写入时间戳 */
export function getDrawScheduleCacheFetchedAt() {
	return _cache.fetchedAt
}

/** 是否已有缓存 */
export function hasDrawScheduleCache() {
	return Array.isArray(_cache.data)
}

/** 缓存是否已超时（需要后台刷新） */
export function isDrawScheduleCacheStale() {
	return !_cache.fetchedAt || (Date.now() - _cache.fetchedAt > STALE_MS)
}
