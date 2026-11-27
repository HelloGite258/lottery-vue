import { request } from './request.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject(result)
	}

	return result && Object.prototype.hasOwnProperty.call(result, 'data') ? result.data : result
}

/**
 * 首页「TRIS 中奖播报」：最近中奖明细（后端已脱敏、已去重）。
 * 返回 [{ id, user, chipKey, periodNo, winAmount, avatarIndex }]
 */
export function queryTrisWinners(limit = 12) {
	return request({
		url: '/lotteryWinner/recent',
		method: 'GET',
		data: { limit }
	}).then(unwrapProResult)
}
