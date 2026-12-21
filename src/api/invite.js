import { request } from './request.js'

/**
 * 获取玩家邀请汇总数据
 * @returns {{ son: number, effective_son: number, no_get_reward: number }}
 */
export function getUserSon() {
	return request({ url: '/user/userSon', method: 'GET' }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

export function getInviteConfig() {
	return request({ url: '/user/getInviteConfig', method: 'GET' }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

export function getInviteReward(id) {
	return request({
		url: '/user/getInviteReward',
		method: 'POST',
		data: { id }
	}).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

/**
 * 获取下级详情列表
 * @param {{ pageNo: number, pageSize: number }} params
 * @returns {Promise<{records: Array, total: number, size: number, current: number, pages: number}>}
 */
export function getSonDetail({ pageNo = 1, pageSize = 10, time = 0, childLevel = 1 } = {}) {
	return request({
		url: '/user/userSon/sonDetail',
		method: 'PUT',
		data: { pageNo, pageSize, time, childLevel }
	}).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

/**
 * 下级团队时间段汇总（充值/投注/佣金等）
 * @param {number} type 0=今天 1=昨天 2=近7天 3=近15天 4=近30天
 * @returns {Promise<{son_add_money_all: number, betting: number, commission: number}>}
 */
export function getUserTypeSon(type = 0) {
	return request({ url: `/user/userSon/${type}`, method: 'GET' }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}
