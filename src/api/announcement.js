import { request } from './request.js'
import { t } from '@/i18n/index.js'

function assertSuccess(res, fallbackMsg) {
	if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
		return Promise.reject({
			code: res.code,
			message: res.message || fallbackMsg
		})
	}
	return res
}

/**
 * 获取玩家消息列表
 * @param {{ pageNo?: number, pageSize?: number, type?: number|string }} params
 * type: 1 通知公告 | 2 系统消息 | 3 普通邮件，不传查全部
 */
export function getPlayEmailList({ pageNo = 1, pageSize = 20, type } = {}) {
	const params = { pageNo, pageSize }
	if (type != null && type !== '') {
		params.type = type
	}
	return request({
		url: '/announcementSend/getPlayEmailList',
		method: 'GET',
		data: params
	}).then((res) => assertSuccess(res, t('messages.loadFail'))).then((res) => {
		const data = res && res.data ? res.data : {}
		return {
			records: Array.isArray(data.records) ? data.records : [],
			current: Number(data.current || pageNo),
			size: Number(data.size || pageSize),
			total: Number(data.total || 0),
			pages: Number(data.pages || 0)
		}
	})
}

/** 获取未读消息数量 */
export function getPlayNotReadEmailNum() {
	return request({
		url: '/announcementSend/getPlayNotReadEmailNum',
		method: 'GET'
	}).then((res) => assertSuccess(res, t('messages.loadFail'))).then((res) => {
		const num = Number(res && res.data)
		return Number.isFinite(num) ? num : 0
	})
}

/** 标记单条消息已读 */
export function editById(id) {
	return request({
		url: '/announcementSend/editById',
		method: 'POST',
		data: { id }
	}).then((res) => assertSuccess(res, t('messages.markReadFail')))
}

/** 标记全部消息已读 */
export function editAll() {
	return request({
		url: '/announcementSend/editAll',
		method: 'POST'
	}).then((res) => assertSuccess(res, t('messages.markAllFail')))
}
