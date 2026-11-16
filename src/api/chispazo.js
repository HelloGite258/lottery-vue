import { request } from './request.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject(result)
	}
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

export function getChispazoConfig() {
	return request({
		url: '/chispazo/config',
		method: 'GET'
	}).then(unwrapProResult)
}

/**
 * CHISPAZO 当前期开奖倒计时
 * GET /chispazo/countdown
 * 返回 { nowTime, batchNo, sessionName, remainSeconds, drawStatus, resultNumbers }
 * - nowTime 服务器时间，前端用它校准本地递减
 * - batchNo 变化时表示跨期，需要重新拉接口
 * - remainSeconds=0 且 drawStatus=0（号码未出）→ 摇奖中；drawStatus=1 且有 resultNumbers → 已开奖
 */
export function queryChispazoCountdown() {
	return request({
		url: '/chispazo/countdown',
		method: 'GET',
		silent: true
	}).then(unwrapProResult)
}

export function queryChispazoDraws({ pageNo = 1, pageSize = 50 } = {}) {
	return request({
		url: '/chispazo/draws',
		method: 'GET',
		data: { pageNo, pageSize }
	}).then(unwrapProResult)
}

export function getChispazoSessions() {
	return request({
		url: '/chispazo/sessions',
		method: 'GET'
	}).then(unwrapProResult)
}

export function placeChispazoBet(data) {
	return request({
		url: '/chispazoBet/bet',
		method: 'POST',
		data,
		toastError: true
	}).then(unwrapProResult)
}

export function queryChispazoMyBets({ createDate, pageNo = 1, pageSize = 50 } = {}) {
	const data = { pageNo, pageSize }
	if (createDate) data.createDate = createDate
	return request({
		url: '/chispazoBet/myBets',
		method: 'GET',
		data,
		toastError: true
	}).then(unwrapProResult)
}

export function cancelChispazoBet(betId) {
	return request({
		url: `/chispazoBet/cancelBet?betId=${encodeURIComponent(betId)}`,
		method: 'POST',
		toastError: true
	}).then(unwrapProResult)
}
