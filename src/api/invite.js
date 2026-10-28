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

/**
 * 分销代理基础参数配置（成为代理的前置条件 + 各星级门槛与返利比例）
 * @returns {Promise<{inviteNum: number, inviteTurnover: number, levels: Array<{level: number, direct: number, team: number, rate1: number, rate2: number, rate3: number}>}>}
 */
export function getAgentConfig() {
	return request({ url: '/user/agent/config', method: 'GET' }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

/**
 * 申请成为分销代理（幂等：已是代理直接返回 success）
 * @returns {Promise<{success: boolean, agentLevel: number, needCount: number, validCount: number}>}
 */
export function applyAgent() {
	return request({ url: '/user/agent/apply', method: 'POST', loading: true }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

/**
 * 团队分级统计（时段内新增/3日活跃/充值/投注/佣金，按 1~3 级固定三行）
 * @param {number} type 0=今天 1=昨天 2=近7天 3=近15天 4=近30天
 * @returns {Promise<Array<{level: number, newCount: number, activeCount: number, deposit: number, bet: number, commission: number}>>}
 */
export function getAgentTeamStats(type = 0) {
	return request({ url: '/user/agent/teamStats', method: 'GET', data: { type } }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

/**
 * 分销代理等级福利（当前星级 + 直属/团队人数 + 距下一星级差值 + 各星级配置）
 * @returns {Promise<{agentLevel: number, directCount: number, teamCount: number, nextLevel: number|null, lackDirect: number, lackTeam: number, levels: Array}>}
 */
export function getAgentBenefit() {
	return request({ url: '/user/agent/benefit', method: 'GET' }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

/**
 * 佣金汇总（今日/昨日/累计）
 * @returns {Promise<{today: number, yesterday: number, total: number}>}
 */
export function getAgentCommissionSummary() {
	return request({ url: '/user/agent/commissionSummary', method: 'GET' }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}

/**
 * 佣金记录分页
 * @param {{ pageNo: number, pageSize: number, type: number|null, time: number|null, level: number|null }} params
 * type: null=全部 1=邀请类 2=投注返利；time: 0今天/1昨天/2近7天/3近15天/4近30天；level: null=全部/1~3层级
 * @returns {Promise<{records: Array, total: number, current: number, pages: number}>}
 */
export function getAgentCommissionList({ pageNo = 1, pageSize = 10, type = null, time = null, level = null } = {}) {
	const data = { pageNo, pageSize }
	if (type != null) {
		data.type = type
	}
	if (time != null) {
		data.time = time
	}
	if (level != null) {
		data.level = level
	}
	return request({ url: '/user/agent/commissionList', method: 'GET', data }).then((res) => {
		return (res && res.data) ? res.data : res
	})
}
