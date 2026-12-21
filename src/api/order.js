import { request } from './request.js'

/**
 * 充值 / 提现记录
 * @param {object} data
 * @param {number}  data.type          必传：1=充值  2=提现（后端没有「全部」查询）
 * @param {number}  data.time          0今天 1昨天 2近7天 3近15天 4近30天
 * @param {number}  [data.accountType] 0=法币(default)  1=USDT
 */
export function getOrderHistory(data) {
	return request({
		url: '/user/OrderHistory',
		method: 'POST',
		data
	})
}

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject(result)
	}
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

/** 老虎机投注。time：0今天 1昨天 2近7天 3近15天 4近30天。type 必须是 "0" 或 "1"，两条都会查出老虎机记录。 */
export function querySlotBettingHistory({ time = 0 } = {}) {
	return request({
		url: '/user/bettingHistory',
		method: 'POST',
		data: {
			type: '0',
			time,
			pageNo: 1,
			pageSize: 10
		},
		toastError: true
	}).then(unwrapProResult)
}
