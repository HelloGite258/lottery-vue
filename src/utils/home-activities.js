import { getGiftList } from '@/api/promotions.js'

const HOME_ACTIVITY_CACHE_KEY = 'mobileHomeActivityList'
const HOME_ACTIVITY_CACHE_TTL = 10 * 60 * 1000

let pendingRequest = null

function extractActivityList(data) {
	if (Array.isArray(data)) return data
	if (!data || typeof data !== 'object') return []
	if (Array.isArray(data.data)) return data.data
	if (Array.isArray(data.records)) return data.records
	if (Array.isArray(data.list)) return data.list
	return []
}

function readCachedHomeActivities() {
	try {
		const cached = uni.getStorageSync(HOME_ACTIVITY_CACHE_KEY)
		if (!cached || !Array.isArray(cached.list)) return null
		return Date.now() - Number(cached.createdAt || 0) < HOME_ACTIVITY_CACHE_TTL ? cached.list : null
	} catch (error) {
		return null
	}
}

function cacheHomeActivities(list) {
	try {
		uni.setStorageSync(HOME_ACTIVITY_CACHE_KEY, {
			createdAt: Date.now(),
			list
		})
	} catch (error) {}
}

export function loadHomeActivities(options = {}) {
	const forceRefresh = options === true || Boolean(options && options.forceRefresh)
	if (pendingRequest) return pendingRequest
	const cached = forceRefresh ? null : readCachedHomeActivities()
	if (cached) return Promise.resolve(cached)

	const request = getGiftList()
		.then((data) => {
			const list = extractActivityList(data)
			cacheHomeActivities(list)
			return list
		})

	pendingRequest = request.finally(() => {
		pendingRequest = null
	})

	return pendingRequest
}
