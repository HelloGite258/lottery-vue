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

export function queryCoinTransactionLog({ pageNo = 1, pageSize = 20, searchType = 0 } = {}) {
	return request({
		url: '/user/queryCoinTranscationLog',
		method: 'POST',
		data: {
			pageNo,
			pageSize,
			searchType
		}
	}).then(unwrapProResult)
}
