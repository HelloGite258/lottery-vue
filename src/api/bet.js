import { request } from './request.js'
import { t } from '@/i18n/index.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject({
			message: result.message || t('serviceError.REQUEST_FAILED'),
			result
		})
	}

	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}

	return result
}

export function playerLotteryBet(data) {
	return request({
		url: '/bet/playerLotteryBet',
		method: 'POST',
		data,
		loading: true
	}).then(unwrapProResult)
}

export function queryMainOrderStatic({ searchType = 0 } = {}) {
	return request({
		url: '/bet/queryMainOrderStatic',
		method: 'GET',
		data: {
			searchType
		}
	}).then(unwrapProResult)
}

export function queryBetList({ pageNo = 1, pageSize = 10, searchType = 0, orderStatus } = {}) {
	const data = {
		pageNo,
		pageSize,
		searchType
	}
	if (orderStatus !== undefined && orderStatus !== null) {
		data.orderStatus = orderStatus
	}
	return request({
		url: '/bet/queryBetList',
		method: 'GET',
		data
	}).then(unwrapProResult)
}

export function queryBetDetailList({ mainId, pageNo = 1, pageSize = 5 } = {}) {
	return request({
		url: '/bet/queryBetDetailList',
		method: 'GET',
		data: {
			mainId,
			pageNo,
			pageSize
		}
	}).then(unwrapProResult)
}

export function cancelBetOrder(mainId) {
	return request({
		url: `/bet/cancelBetOrder?mainId=${encodeURIComponent(mainId)}`,
		method: 'POST',
		loading: true
	}).then(unwrapProResult)
}

export function queryDetailNumbers({ detailId, pageNo = 1, pageSize = 20 } = {}) {
	return request({
		url: '/bet/queryDetailNumbers',
		method: 'GET',
		data: {
			detailId,
			pageNo,
			pageSize
		}
	}).then(unwrapProResult)
}

// 已被 queryDrawNotice 取代（那个中奖/未中奖统一返回），保留仅为兼容旧客户端
export function queryWinNotice() {
	return request({
		url: '/bet/queryWinNotice',
		method: 'GET'
	}).then(unwrapProResult)
}

// 开奖结果通知：返回玩家最近一期已结算的投注结果，isWin 区分中奖/未中奖。
// silent —— 这是后台常驻轮询，网络抖动不该弹错误提示打断浏览
export function queryDrawNotice() {
	return request({
		url: '/bet/queryDrawNotice',
		method: 'GET',
		silent: true
	}).then(unwrapProResult)
}

// 弹窗真正展示后才调，服务端据此在 24h 内不再推送该期。
// 参数拼在 URL 上：后端是 @RequestParam，而 request() 固定发 JSON body，绑不上（同 cancelBetOrder）
export function ackDrawNotice(periodNo) {
	return request({
		url: `/bet/ackDrawNotice?periodNo=${encodeURIComponent(periodNo)}`,
		method: 'POST',
		silent: true
	}).then(unwrapProResult)
}
