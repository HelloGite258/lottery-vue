import { request } from './request.js'
import { t } from '@/i18n/index.js'

/**
 * 获取个人资料
 * GET /user/userPersonData（对齐 brazil-f-f 的 person_data）
 * 原 /user/getPlayerInfoBinding 已 404。后端字段名是 ws/fb/te（WhatsApp/Facebook/Telegram），
 * 这里转成页面在用的 facebook / telegram / whatsApp，页面不用改。
 * 手机号后端返回的字段名是 phone（不是 mobile），这里统一转成 mobile。
 * @returns {Promise<object>} { mobile, email, facebook, instagram, telegram, whatsApp }
 */
export function getPlayerInfo() {
	return request({
		url: '/user/userPersonData',
		method: 'GET'
	}).then((res) => {
		const data = (res && res.data) || {}
		return {
			mobile: data.phone || data.mobile || '',
			email: data.email || '',
			facebook: data.fb || '',
			instagram: data.instagram || '',
			telegram: data.te || '',
			whatsApp: data.ws || ''
		}
	})
}

/**
 * 保存个人资料
 * POST /user/userPersonData（对齐 brazil-f-f 的 change_person_data）
 * 原 /user/setPlayerInfoBinding 已 404。后端只认 ws / fb / te / email；
 * 参考项目的个人资料页也不提交手机号（手机号在注册时确定），mobile / instagram 不发。
 */
export function bindingPlayerInfo(data) {
	return request({
		url: '/user/userPersonData',
		method: 'POST',
		data: {
			ws: data.whatsApp || '',
			fb: data.facebook || '',
			te: data.telegram || '',
			email: data.email || ''
		},
		loading: true
	})
}

/**
 * 账户安全状态（安全等级、绑定项、上次登录时间）
 * 原 /user/getPlayerSate 已 404，参考项目 brazil-f-f 里也没有这个接口，
 * 改为用两个已存在的接口拼出来：
 *   GET /user/gameUser        → take_password（是否已设支付密码）、上次登录时间
 *   GET /user/userPersonData  → phone（手机号，字段名是 phone 不是 mobile）/ email / realName
 * 两个请求都 silent，接口挂了不再弹「请求失败」，页面回退到本地会话兜底。
 * @returns {Promise<{mobile, email, realName, bindMobile, bindEmail, bindRealName, bindSafePassword, lastLoginTime}>}
 */
export function getPlayerState() {
	const safe = (promise) => promise.catch(() => null)
	return Promise.all([
		safe(request({ url: '/user/gameUser', method: 'GET', silent: true })),
		safe(request({ url: '/user/userPersonData', method: 'GET', silent: true }))
	]).then(([userRes, personRes]) => {
		const u = (userRes && userRes.data) || {}
		const p = (personRes && personRes.data) || {}
		const mobile = p.phone || p.mobile || u.phone || u.mobile || ''
		const email = p.email || u.email || ''
		const realName = p.realName || u.realName || ''
		return {
			mobile,
			email,
			realName,
			bindMobile: !!mobile,
			bindEmail: !!email,
			bindRealName: !!realName,
			bindSafePassword: Number(u.take_password) === 1,
			lastLoginTime: u.lastLoginTime || u.last_login_time || u.loginTime || null
		}
	})
}

/**
 * 获取实名认证信息
 * /user/getPlayerRealInfo 后端不存在（404，参考项目也没有），silent 掉不再弹「请求失败」。
 */
export function getRealInfo() {
	return request({
		url: '/user/getPlayerRealInfo',
		method: 'GET',
		silent: true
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
			nin: data.nin,
			bvn: data.bvn
		},
		loading: true
	})
}

// ── 收款账户（对齐 brazil-f-f 的 api/persion.ts）──────────────────────────
// 后端实际只有这三个入口，旧路径 /user/cardList、/user/setTakeCardDefault 已 404。
// 语义和旧接口不同：没有 isDefault 字段，「默认」= 后端当前选中卡（status === 1），
// 切换选中是 DELETE /user/takeCard/{id}；支付密码不随添加卡一起提交，单独校验。

/**
 * 添加收款账户
 * POST /user/takeCard
 * @param {{ bankId: number|string, card: string, name: string }} data
 *   bankId 取自 /user/bankActiveList 的 id，后端字段名叫 type
 */
export function addTakeCard(data) {
	return request({
		url: '/user/takeCard',
		method: 'POST',
		data: {
			type: Number(data.bankId),
			card: data.card,
			name: data.name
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

/**
 * 校验支付密码
 * PUT /user/takeCard/1  body { take_password }
 * @returns {Promise<boolean>} data === 1 表示密码正确
 */
export function checkTakePassword(takePassword) {
	return request({
		url: '/user/takeCard/1',
		method: 'PUT',
		data: { take_password: takePassword },
		loading: true
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return Number(res && res.data) === 1
	})
}

/**
 * 收款账户列表
 * GET /user/takeCard/2
 * @returns {Promise<Array<{ id, card, name, type, status, phone?, email? }>>}
 *   status === 1 为后端当前选中卡
 */
export function getTakeCardList() {
	return request({
		url: '/user/takeCard/2',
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

/**
 * 当前选中的收款账户
 * GET /user/takeCard/1
 * @returns {Promise<object|null>}
 */
export function getSelectedTakeCard() {
	return request({
		url: '/user/takeCard/1',
		method: 'GET'
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		const data = res && res.data
		return data && typeof data === 'object' && !Array.isArray(data) ? data : null
	})
}

/**
 * 切换当前选中的收款账户
 * DELETE /user/takeCard/{id}
 * @returns {Promise<Array>} 切换后的账户列表
 */
export function setTakeCardDefault(id) {
	return request({
		url: `/user/takeCard/${encodeURIComponent(id)}`,
		method: 'DELETE',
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

/**
 * 是否已设置支付密码
 * 旧接口 /user/getPlayerSate 已 404，改看 /user/gameUser 的 take_password（1 = 已设置）。
 * @returns {Promise<boolean>}
 */
export function getPayPasswordBound() {
	return request({
		url: '/user/gameUser',
		method: 'GET'
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		const data = (res && res.data) || {}
		return Number(data.take_password) === 1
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

/**
 * 提交提现订单
 * POST /user/takeOrder
 * 对齐 brazil-f-f 的 sub_take_order：只发 take_money + take_password，
 * 收款账户由后端按「当前选中卡」决定（切换选中走 setTakeCardDefault）。
 * silent: 网络失败 / 非 2xx 时 request 层不要再自己弹 toast ——
 * 提示统一由提现页 catch 决定放哪儿（密码框下方红字 或 页内 toast），
 * 否则同一次失败会弹两条一模一样的话。
 */
export function submitWithdrawOrder(data) {
	const requestData = {
		take_money: data.take_money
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

/**
 * 最新提现订单（用于展示「提现处理中」）
 * GET /user/getWithdrawalOrder（原 /user/queryProcessingOrder 已 404）
 * @returns {Promise<object|null>} 没有进行中订单时后端回 null / 空对象
 */
export function queryProcessingWithdrawOrder() {
	return request({
		url: '/user/getWithdrawalOrder',
		method: 'GET'
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		const data = res && res.data
		if (!data || typeof data !== 'object') return null
		// 参考项目用 id 判空：id 为空说明没有进行中的订单
		return data.id == null ? null : data
	})
}

/**
 * 打码任务（未完成投注明细）
 * GET /user/takeGameAddHistory2（对齐 brazil-f-f 的 take_game_add_history，无参数、一次返回全量）
 * 返回 data = { takeOrderOutDtos: [...], remaining_coding_tasks: 待审核打码总额 }
 * 每项字段：task_name / create_time / before_take_game / giveaway_Amount / new_take_game
 */
export function takeGameAddHistory() {
	return request({
		url: '/user/takeGameAddHistory2',
		method: 'GET'
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		const data = (res && res.data) ? res.data : res
		const list = Array.isArray(data)
			? data
			: (Array.isArray(data && data.takeOrderOutDtos)
				? data.takeOrderOutDtos
				: (Array.isArray(data && data.records) ? data.records : []))
		return {
			records: list,
			current: 1,
			size: list.length,
			total: list.length,
			pages: 1,
			remainingCodingTasks: Number((data && data.remaining_coding_tasks) || 0)
		}
	})
}

/**
 * 玩家实时信息
 * GET /user/gameUser —— take_game（未完成打码金额）、take_password（是否已设支付密码）等
 */
export function getGameUser() {
	return request({
		url: '/user/gameUser',
		method: 'GET'
	}).then((res) => {
		if (res && (res.success === false || (res.code != null && Number(res.code) !== 200))) {
			return Promise.reject({
				code: res.code,
				message: res.message || t('common.requestFailed')
			})
		}
		return (res && res.data) ? res.data : {}
	})
}
