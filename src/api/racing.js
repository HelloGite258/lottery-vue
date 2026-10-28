import { request } from './request.js'
import { playerLotteryBet } from './bet.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject({ message: result.message, result })
	}
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

/**
 * 自营赛车:当前可投注期次。
 * @param {string} produkCode 如 'RACE_PLANE'
 * @returns {Promise<{open:boolean, periodNo?:string, saleEndTimeMs?:number, drawDatetimeMs?:number, serverTimeMs:number}>}
 */
export function getRacingCurrentRound(produkCode) {
	return request({
		url: '/bet/racingCurrentRound',
		method: 'GET',
		data: { produkCode }
	}).then(unwrapProResult)
}

/**
 * 自营赛车:某一期的本局剧本。
 * @returns {Promise<{ok:boolean, serverTimeMs:number, periodNo:string, mode:string, status:number,
 *   saleEndTimeMs:number, drawDatetimeMs:number, startAtMs:number, durationMs:number,
 *   commit:string, ranking?:string, number?:number, count?:number, revealed:boolean, seed?:string}>}
 */
export function getRacingRoundScript(produkCode, periodNo) {
	return request({
		url: '/bet/racingRoundScript',
		method: 'GET',
		data: { produkCode, periodNo }
	}).then(unwrapProResult)
}

/**
 * 下注:直接复用通用投注接口(自带 i18n 错误处理)。payload 结构:
 * { gameCode:produkCode, periodNos:[periodNo], source:'H5', items:[{playCode:'POS_'+rank, numbers:[carId], unitAmount}] }
 */
export function placeRacingBet(payload) {
	return playerLotteryBet(payload)
}
