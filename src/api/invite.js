import { request } from './request.js'

function unwrap(res) {
	return (res && res.data) ? res.data : res
}

/**
 * 邀请汇总
 * GET /user/userSon（对齐 brazil-f-f 的 get_user_son）
 * @returns {{son, son2, sonTotal, son_add, son2_add, son_add_money, son2_add_money,
 *            commission, commission2, no_get_reward, ...}}
 *   son / son2 = 一级 / 二级下级人数，sonTotal = 全部下级
 *   son_add / son2_add = 有充值记录的下级数，commission / commission2 = 一级 / 二级佣金
 */
export function getUserSon() {
	return request({ url: '/user/userSon', method: 'GET' }).then(unwrap)
}

/**
 * 邀请宝箱列表（对齐 brazil-f-f 的 getInvite）
 * GET /user/getInvite
 * @returns {{data: Array<{id, open, num, prize}>, depositSum, totalSum, fcount}}
 *   data[]   每档宝箱：open 0=未达标 1=可领取 2=已领取；num=需邀请人数；prize=奖励金额
 *   depositSum 下级总存款门槛（-1 表示无门槛，前端显示 0）
 *   totalSum   有效投注门槛（-1 表示无门槛，前端显示 0）
 *   fcount     有效下级人数
 */
export function getInvite() {
	return request({ url: '/user/getInvite', method: 'GET' }).then(unwrap)
}

/**
 * 领取宝箱奖励（对齐 brazil-f-f 的 open_box）
 * POST /user/getInvite { id }
 * @param {number|string} id getInvite 返回的 data[].id
 */
export function openBox(id) {
	return request({
		url: '/user/getInvite',
		method: 'POST',
		data: { id }
	}).then(unwrap)
}

/**
 * 时间段汇总
 * GET /user/userSon/{time}（对齐 brazil-f-f 的 get_user_son_history）
 * @param {number} time 0今天 1昨天 2本周 3上周 4本月 5上月
 * @returns {{son_1, first_add, add_people, son1_add_money, son_add_money_all, commission}}
 */
export function getUserSonHistory(time = 0) {
	return request({ url: `/user/userSon/${encodeURIComponent(time)}`, method: 'GET' }).then(unwrap)
}

/**
 * 佣金 / 奖励明细
 * GET /user/userSon/bonusList?type=（对齐 brazil-f-f 的 get_bonus_list）
 * @param {number|string} [type] 不传 = 全部；参考项目里 14 = 首充、1 = 额外奖励
 * @returns {Promise<Array<{rewardTime, status, rewardType, reward}>>}
 */
export function getBonusList(type) {
	const url = (type === undefined || type === null || type === '')
		? '/user/userSon/bonusList'
		: `/user/userSon/bonusList?type=${encodeURIComponent(type)}`
	return request({ url, method: 'GET' }).then((res) => {
		const data = unwrap(res)
		return Array.isArray(data) ? data : []
	})
}

/**
 * 领取待领奖励
 * GET /user/userSon/reward（对齐 brazil-f-f 的 get_user_son_reward）
 */
export function getUserSonReward() {
	return request({ url: '/user/userSon/reward', method: 'GET' }).then(unwrap)
}

/**
 * 下级明细列表
 * PUT /user/userSon/sonDetail（对齐 brazil-f-f 的 get_subordinate_data）
 * 注意：后端不接收 pageNo / pageSize / time / childLevel，一次返回全量数组；
 * 时间范围用秒级时间戳 begin / end，id 是成员 ID 搜索（不传 = 全部）。
 * @returns {Promise<Array<{sonId, vipLevel, registerTime, loginTime, totalBet,
 *   commissionGenerated, netProfit, currentBalance, activeStatus, lockFlag}>>}
 */
export function getSonDetail({ begin, end, id } = {}) {
	const data = { begin, end }
	if (id !== undefined && id !== null && id !== '') data.id = id
	return request({
		url: '/user/userSon/sonDetail',
		method: 'PUT',
		data
	}).then((res) => {
		const body = unwrap(res)
		if (Array.isArray(body)) return body
		if (body && Array.isArray(body.list)) return body.list
		if (body && Array.isArray(body.records)) return body.records
		return []
	})
}

/**
 * 下级汇总（按时间段）
 * PUT /user/userSon/{id}（对齐 brazil-f-f 的 get_user_son_total）
 * @param {number} id 参考项目默认传 1
 * @returns {Promise<{list: Array, total: {all_add, first_add_all, son1_add_money,
 *   son1_first_add, son2_add_money, son2_first_add}}>}
 */
export function getUserSonTotal(id = 1, begin, end) {
	return request({
		url: `/user/userSon/${encodeURIComponent(id)}`,
		method: 'PUT',
		data: { begin, end }
	}).then(unwrap)
}

/**
 * 页面时间筛选项 → 秒级时间戳区间
 * 对应 utils/invite-page-content.js 的 timeOptions：0今天 1昨天 2近7天 3近15天 4近30天
 */
export function resolveTimeRange(index) {
	const now = new Date()
	const dayStart = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 1000)
	const dayEnd = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime() / 1000)
	const DAY = 86400
	switch (Number(index)) {
		case 1:
			return { begin: dayStart - DAY, end: dayStart - 1 }
		case 2:
			return { begin: dayStart - 6 * DAY, end: dayEnd }
		case 3:
			return { begin: dayStart - 14 * DAY, end: dayEnd }
		case 4:
			return { begin: dayStart - 29 * DAY, end: dayEnd }
		default:
			return { begin: dayStart, end: dayEnd }
	}
}
