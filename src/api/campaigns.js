import { request } from './request.js'
import { t } from '@/i18n/index.js'

function unwrap(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject({ message: result.message || t('serviceError.REQUEST_FAILED'), result })
	}
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

function call(url, method) {
	return request({ url, method, toastError: true }).then(unwrap)
}

export function queryLossRelief() {
	return call('/lossRelief/query', 'GET')
}

export function queryLinkJump() {
	return request({ url: '/linkJump/query', method: 'GET', toastError: false }).then(unwrap)
}

export function queryDailySignIn() {
	return call('/dailySignIn/query', 'GET')
}

/** 签到并发放当天奖金。返回本次入账金额。 */
export function signDailySignIn() {
	return call('/dailySignIn/signIn', 'POST')
}

export function queryBettingWheel() {
	return call('/bettingOnWheels/bettingOnWheelsQuery', 'GET')
}

export function exchangeBettingPoints() {
	return call('/bettingOnWheels/exchangePoints', 'POST')
}

export function spinBettingWheel() {
	return call('/bettingOnWheels/lottery', 'POST')
}

export function queryBettingWheelBetRecords(pageNo, pageSize) {
	return request({
		url: '/bettingOnWheels/betRecords',
		method: 'GET',
		data: { pageNo, pageSize },
		toastError: true
	}).then(unwrap)
}

export function queryBettingWheelExchangeRecords(pageNo, pageSize) {
	return request({
		url: '/bettingOnWheels/exchangeRecords',
		method: 'GET',
		data: { pageNo, pageSize },
		toastError: true
	}).then(unwrap)
}
