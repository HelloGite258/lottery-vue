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
