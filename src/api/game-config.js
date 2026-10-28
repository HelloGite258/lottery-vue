import { request } from './request.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject(result)
	}

	return result && Object.prototype.hasOwnProperty.call(result, 'data') ? result.data : result
}

export function getGameBaseSet() {
	return request({
		url: '/user/gameBaseSet',
		method: 'GET'
	}).then(unwrapProResult)
}

export function getHomeAnnouncementList() {
	return request({
		url: '/user/gameBaseSet',
		method: 'POST'
	}).then(unwrapProResult)
}
