import { request } from './request.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject(result)
	}

	return result && Object.prototype.hasOwnProperty.call(result, 'data') ? result.data : result
}

/**
 * 抢聊天红包（须登录）。
 * 抢到即入账；同一红包重复调用幂等返回原金额（justGrabbed=false）。
 * 返回 { redpackId, amount, opType, justGrabbed }
 */
export function grabChatRedpack(redpackId) {
	return request({
		url: '/chatRedpack/grab',
		method: 'POST',
		data: { redpackId }
	}).then(unwrapProResult)
}
