import { request } from './request.js'
import { t } from '@/i18n/index.js'
import { buildAdAttributionPayload } from '@/utils/ad-attribution.js'

function assertApiSuccess(res, fallbackMsg) {
	if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
		return Promise.reject({
			code: res.code,
			message: res.message || fallbackMsg
		})
	}
	return res
}

function mapDepositChannel(item, index = 0) {
	return {
		id: String(item.id != null ? item.id : ''),
		name: String(item.name || '')
	}
}

/**
 * 获取充值渠道
 * @returns {Promise<Array<{ id: string, name: string }>>}
 */
export function getDepositChannels() {
	return request({
		url: '/user/addOrder',
		method: 'GET'
	}).then((res) => assertApiSuccess(res, t('recharge.channelLoadFail'))).then((res) => {
		const data = res && res.data != null ? res.data : res
		const list = Array.isArray(data) ? data : []
		return list.map(mapDepositChannel).filter((item) => item.id)
	})
}

/**
 * 提交充值订单
 * @param {{ payType: string|number, money: number|string }} data
 * @returns {Promise<string>} 支付地址
 */
export function submitDepositOrder({ payType, money }) {
	return request({
		url: '/user/addOrder',
		method: 'PUT',
		data: {
			pay_type: payType,
			money,
			adAttribution: buildAdAttributionPayload()
		},
		loading: true
	}).then((res) => assertApiSuccess(res, t('recharge.submitFail'))).then((res) => {
		const data = res && res.data != null ? res.data : ''
		if (typeof data === 'string') return data.trim()
		if (data && typeof data.url === 'string') return data.url.trim()
		return ''
	})
}

/**
 * 提交提现
 * @param {{ cardId: string|number, take_money: number|string, take_password: string, take_type?: number }} data
 */
export function submitWithdraw(data) {
	return request({
		url: '/user/takeOrder',
		method: 'POST',
		data: {
			cardId: data.cardId,
			take_money: data.take_money,
			take_password: data.take_password
		},
		loading: true
	}).then((res) => assertApiSuccess(res, t('orderHistory.wallet.withdrawFail'))).then((res) => {
		return res && res.data != null ? res.data : res
	})
}
