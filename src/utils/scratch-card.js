import { getScratchGameList } from '@/api/scratch-card.js'
import { readCachedScratchGameList, setScratchGameList } from '@/store/scratch-card-store.js'

// 刮刮乐列表的共享拉取层：首页卡片栏和刮奖页都走这里，
// 同一时刻最多一个 /gglGame/gameList，10 分钟内进任何页面零请求。
let pendingRequest = null

function normalizeList(data) {
	if (Array.isArray(data)) return data
	if (!data || typeof data !== 'object') return []
	if (Array.isArray(data.data)) return data.data
	if (Array.isArray(data.records)) return data.records
	if (Array.isArray(data.list)) return data.list
	return []
}

/**
 * @param {{forceRefresh?: boolean}} [options]
 * @returns {Promise<Array>} 游戏列表
 */
export function loadScratchGames(options = {}) {
	const forceRefresh = options === true || Boolean(options && options.forceRefresh)
	if (!forceRefresh) {
		const cached = readCachedScratchGameList()
		if (cached) return Promise.resolve(cached)
	}
	if (pendingRequest) return pendingRequest

	pendingRequest = getScratchGameList()
		.then((data) => setScratchGameList(normalizeList(data)))
		.finally(() => {
			pendingRequest = null
		})

	return pendingRequest
}
