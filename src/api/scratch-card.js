import { request } from './request.js'
import { t } from '@/i18n/index.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject({ message: result.message || t('serviceError.REQUEST_FAILED'), result })
	}
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

/**
 * 刮刮乐游戏列表
 * GET /gglGame/gameList
 * 后端 @PassToken：未登录也能拉，首页卡片栏靠它渲染。
 * @returns {Promise<Array<{gameId, img, name, title, content, type, betAmount, rewardList: Array<{name, img, reward}>}>>}
 */
export function getScratchGameList() {
	return request({
		url: '/gglGame/gameList',
		method: 'GET'
	}).then(unwrapProResult)
}

/**
 * 刮一局
 * POST /gglGame/playGame/{gameId}
 * 需登录。后端在这里扣费 / 派彩 / 写游戏日志，前端只负责把结果画出来。
 * 注意字段名是后端拼错的 winReuslt（不是 winResult），别"顺手改对"。
 * @param {number|string} gameId
 * @returns {Promise<{resultImg: Array<{img, val, rewardType}>, winReuslt: number[], freeReuslt: number[], isWin: boolean, winAmount: number, freeNum: number, balance: number}>}
 */
export function playScratchGame(gameId) {
	return request({
		url: `/gglGame/playGame/${encodeURIComponent(String(gameId))}`,
		method: 'POST',
		data: {}
	}).then(unwrapProResult)
}
