import { request } from './request.js'

const PROMO_VISIT_URL = '/user/promo/visit'

/**
 * 推广链接落地打点。
 * 后端按 ip + 设备号去重，重复上报不会重复计数；这里静默失败，绝不能影响落地页。
 * @param {{ sc?: string, ia?: string, ic?: string, inv?: string }} payload 只填中选的那一个
 */
export function reportPromoVisit(payload) {
	return request({
		url: PROMO_VISIT_URL,
		method: 'POST',
		data: payload
	})
}
