import { request } from './request.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject(result)
	}

	return result && Object.prototype.hasOwnProperty.call(result, 'data') ? result.data : result
}

/**
 * 客服列表
 * GET /user/gameBaseSet → data.kfList（对齐 brazil-f-f 的 api/base.ts base_set）
 * 原 /user/list 已 404。kfList 每项形如 { type: 'Telegram', like: 'https://...' }，
 * 这里转成客服页现有的 { customerType, customerName, customerLink } 结构，页面不用改。
 * 注意 kfList 需要登录态；未登录时后端回 code 1005、data 为空，这里返回空数组。
 */
export function queryCustomerServiceList() {
	return request({
		url: '/user/gameBaseSet',
		method: 'GET'
	}).then((result) => {
		const data = unwrapProResult(result)
		const list = data && Array.isArray(data.kfList) ? data.kfList : []
		return list.map((item) => ({
			customerType: (item && item.type) || '',
			customerName: (item && item.type) || '',
			customerLink: (item && item.like) || ''
		}))
	})
}
