import { request } from './request.js'
import { t } from '@/i18n/index.js'

/**
 * 提交兑换码
 * @param {string} code
 */
export function submitRedeemCode(code) {
	return request({
		url: '/coupon/exchange',
		method: 'POST',
		data: { code }
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return (res && res.data) ? res.data : res
	})
}

/**
 * 获取兑换记录列表
 * @param {{ pageNo: number, pageSize: number }} params
 */
export function getRedeemHistory({ pageNo = 1, pageSize = 10 } = {}) {
	return request({
		url: '/coupon/exchange/record',
		method: 'GET',
		data: { pageNo, pageSize }
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		const data = res && res.data ? res.data : res
		return {
			records: Array.isArray(data && data.records) ? data.records : [],
			current: Number((data && data.current) || pageNo),
			size: Number((data && data.size) || pageSize),
			total: Number((data && data.total) || 0),
			pages: Number((data && data.pages) || 0)
		}
	})
}
