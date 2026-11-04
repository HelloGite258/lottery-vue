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
 * 返回 { nowTime, period: { startTime, endTime, remainSeconds, claimed } }，period 为 null 表示当前不在任何场次
 * @returns {Promise<object|null>}
 */
export function queryRedMoney() {
	return request({
		url: '/redMoney/queryRedMoney',
		method: 'GET',
		silent: true
	}).then(unwrapRedMoneyResult)
}

/**
 * 红包雨倒计时
 * GET /redMoney/queryRedMoneyTime
 * 不用登录。remainSeconds：距下一场开始的秒数；正在进行中为 0；活动未开或没有场次为空
 * @returns {Promise<{nowTime: string, remainSeconds: number|null}>}
 */
export function queryRedMoneyTime() {
	return request({
		url: '/redMoney/queryRedMoneyTime',
		method: 'GET',
		silent: true
	}).then(unwrapRedMoneyResult)
}

/**
 * 领取红包雨奖励
 * POST /redMoney/getRedMoneyReward
 * 后端从登录态取用户，无入参；返回本场随机红包金额（BigDecimal，可能为 0）
 * @returns {Promise<number>}
 */
export function getRedMoneyReward() {
	return request({
		url: '/redMoney/getRedMoneyReward',
		method: 'POST',
		loading: true
	}).then(unwrapRedMoneyResult)
}
