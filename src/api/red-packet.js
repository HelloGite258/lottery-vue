import { request } from './request.js'

// 邀请红包（对齐 brazil-f-f 的 api/redPacket.ts）。
// 序列号来自分享链接上的 ?hb=xxx，落地时存进本地，登录/注册成功后弹红包。
// 注意：这两个接口不在 /user/* 下，参考项目用的是 http2.post('redPacket/query'|'redPacket/claim')。

function unwrap(result) {
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

/**
 * 查询红包状态。
 * 返回里带 claimed / claimAmount：已领过就只展示金额，不能再领。
 * @param {string} serialCode
 */
export function queryRedPacket(serialCode) {
	return request({
		url: '/redPacket/query',
		method: 'POST',
		data: { serialCode },
		// 查不到就静默：序列号失效是常态（链接被转发过很多次），不该弹错误打断用户
		silent: true
	}).then(unwrap)
}

/**
 * 领取红包。
 * 失败提示由调用方（red-packet-popup）统一处理：
 * 1127（已领过）要回查金额、401 系列要留着序列号等用户重新登录，都不该在这里直接弹错。
 * @param {string} serialCode
 * @returns {Promise<number|string>} 领取到的金额
 */
export function claimRedPacket(serialCode) {
	return request({
		url: '/redPacket/claim',
		method: 'POST',
		data: { serialCode },
		silent: true
	}).then(unwrap)
}
