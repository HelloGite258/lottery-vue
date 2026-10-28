import { request } from './request.js'

/**
 * 充值 / 提现记录
 * @param {object} data
 * @param {string}  [data.type]        '1'=充值  '2'=提现  不传=全部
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
