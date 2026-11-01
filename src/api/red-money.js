import { request } from './request.js'
import { t } from '@/i18n/index.js'

function unwrapRedMoneyResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject({ message: result.message || t('serviceError.REQUEST_FAILED'), result })
	}
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

/**
 * 红包雨活动基本信息
 * GET /redMoney/queryRedMoney
 * @returns {Promise<object>}
 */
export function queryRedMoney() {
	return request({
		url: '/redMoney/queryRedMoney',
		method: 'GET',
		silent: true
	}).then(unwrapRedMoneyResult)
}

/**
 * 领取红包雨奖励
 * POST /redMoney/getRedMoneyReward
 * @param {object} data 领取参数（活动 id 等，按后端要求传）
 * @returns {Promise<any>}
 */
export function getRedMoneyReward(data = {}) {
	return request({
		url: '/redMoney/getRedMoneyReward',
		method: 'POST',
		data,
		loading: true
	}).then(unwrapRedMoneyResult)
}
