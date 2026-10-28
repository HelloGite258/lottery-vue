const HOME_DRAW_SCHEDULE_CACHE_KEY = 'homeDrawScheduleCache'
const HOME_DRAW_SCHEDULE_CACHE_TTL = 60 * 1000

let memoryCache = readCache()

function readCache() {
	try {
		const cached = uni.getStorageSync(HOME_DRAW_SCHEDULE_CACHE_KEY)
		return cached && typeof cached === 'object' ? cached : null
	} catch (error) {
		return null
	}
}

function writeCache(cache) {
	memoryCache = cache
	try {
		uni.setStorageSync(HOME_DRAW_SCHEDULE_CACHE_KEY, cache)
	} catch (error) {}
}

export function getHomeDrawScheduleCache({ allowExpired = true } = {}) {
	const cached = memoryCache || readCache()
	if (!cached || !cached.data) return null

	const createdAt = Number(cached.createdAt || 0)
	const expired = !createdAt || Date.now() - createdAt > HOME_DRAW_SCHEDULE_CACHE_TTL
	if (expired && !allowExpired) return null

	return cached.data
}

export function setHomeDrawScheduleCache(data) {
	if (!data) return null
	const cache = {
		createdAt: Date.now(),
		data
	}
	writeCache(cache)
	return data
}

