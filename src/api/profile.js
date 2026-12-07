import { request } from './request.js'
import { t } from '@/i18n/index.js'

/**
 * 保存玩家个人信息绑定（手机号、邮箱、社交账号）
 */
export function bindingPlayerInfo(data) {
	return request({
		url: '/user/setPlayerInfoBinding',
		method: 'POST',
		data: {
			mobile: data.mobile || '',
			email: data.email || '',
			facebook: data.facebook || '',
			instagram: data.instagram || '',
			telegram: data.telegram || '',
			whatsApp: data.whatsApp || ''
		},
		loading: true
	})
}

/**
 * 获取玩家个人信息绑定（社交账号等扩展字段）
 */
export function getPlayerInfo() {
	return request({
		url: '/user/getPlayerInfoBinding',
		method: 'GET'
	})
}

/**
 * 获取玩家安全状态（安全等级、绑定项、上次登录时间）
 */
export function getPlayerState() {
	return request({
		url: '/user/getPlayerSate',
		method: 'GET'
	})
}

/**
 * 获取实名认证信息
 */
export function getRealInfo() {
	return request({
		url: '/user/getPlayerRealInfo',
		method: 'GET'
	})
}

/**
 * 提交实名认证
 */
export function setRealInfo(data) {
	return request({
		url: '/user/setPlayerRealInfo',
		method: 'POST',
		data: {
			realName: data.realName,
			ine: data.ine,
			curp: data.curp
		},
		loading: true
	})
}

export function addTakeCard(data) {
	return request({
		url: '/user/takeCard',
		method: 'POST',
		data: {
			card: data.card,
			name: data.name,
			type: data.type,
			bankId: data.bankId,
			isDefault: data.isDefault === true,
			payPassword: data.payPassword
		},
		loading: true
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return res
	})
}

export function getTakeCardList() {
	return request({
		url: '/user/cardList',
		method: 'GET',
		loading: true
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return Array.isArray(res && res.data) ? res.data : []
	})
}

export function getBankActiveList() {
	return request({
		url: '/user/bankActiveList',
		method: 'GET'
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return Array.isArray(res && res.data) ? res.data : []
	})
}

export function getWithdrawConfig() {
	return request({
		url: '/user/takeOrderConfig',
		method: 'GET'
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return (res && res.data) ? res.data : res
	})
}

/**
 * 提交提现订单。
 * silent: 网络失败 / 非 2xx 时 request 层不要再自己弹 toast ——
 * 提示统一由提现页 catch 决定放哪儿（密码框下方红字 或 页内 toast），
 * 否则同一次失败会弹两条一模一样的话。
 */
export function submitWithdrawOrder(data) {
	const requestData = {
		take_money: data.take_money,
		take_type: data.take_type == null ? 0 : data.take_type,
		cardId: data.cardId
	}
	if (data.take_password != null && data.take_password !== '') {
		requestData.take_password = data.take_password
	}
	return request({
		url: '/user/takeOrder',
		method: 'POST',
		data: requestData,
		loading: true,
		silent: true
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return (res && res.data) ? res.data : res
	})
}

export function queryProcessingWithdrawOrder() {
	return request({
		url: '/user/queryProcessingOrder',
		method: 'GET'
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return res && res.data ? res.data : null
	})
}

export function takeGameAddHistory({ pageNo = 1, pageSize = 10 } = {}) {
	return request({
		url: '/user/takeGameAddHistory',
		method: 'GET',
		data: {
			pageNo,
			pageSize
		}
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		const data = res && res.data ? res.data : res
		return {
			records: Array.isArray(data && data.records) ? data.records : [],
			current: Number((data && data.current) || pageNo),
			size: Number((data && data.size) || pageSize),
			total: Number((data && data.total) || 0),
			pages: Number((data && data.pages) || 0)
		}
	})
}

export function setTakeCardDefault(id) {
	return request({
		url: `/user/setTakeCardDefault?id=${encodeURIComponent(id)}`,
		method: 'POST',
		loading: true
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return res
	})
}
