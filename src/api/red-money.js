import { request } from './request.js'
import { t } from '@/i18n/index.js'
import siteConfig from '@/config/site.js'
import { buildSignedRequest } from '@/utils/sign.js'
import { getAuthSession } from '@/utils/auth-storage.js'
import { getDeviceId } from '@/utils/device-id.js'

function unwrapRedMoneyResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject({ message: result.message || t('serviceError.REQUEST_FAILED'), result })
	}
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

/**
 * 红包雨活动基本信息
 * GET /redMoney/queryRedMoney
 * 返回 { nowTime, period: { startTime, endTime, remainSeconds, claimed } }，period 为 null 表示当前不在任何场次
 * @returns {Promise<object|null>}
 */
export function queryRedMoney() {
	return request({
		url: '/redMoney/queryRedMoney',
		method: 'GET',
		silent: true
	}).then(unwrapRedMoneyResult)
}

/**
 * 红包雨倒计时
 * GET /redMoney/queryRedMoneyTime
 * 不用登录。返回：
 * - nowTime           服务器系统时间 yyyy-MM-dd HH:mm:ss（校准本地时钟）
 * - remainSeconds     距下一场开始的秒数；进行中为 0；无场次为空
 * - startTime/endTime 当前进行中场次的起止时间 HH:mm；不在进行中为空
 * - endRemainSeconds  当前进行中场次距结束的秒数（最小 0）；不在进行中为空
 * 不在进行中时 startTime / endTime / endRemainSeconds 均为空。
 * @returns {Promise<{nowTime: string, remainSeconds: number|null, startTime: string, endTime: string, endRemainSeconds: number|null}>}
 */
export function queryRedMoneyTime() {
	return request({
		url: '/redMoney/queryRedMoneyTime',
		method: 'GET',
		silent: true
	}).then(unwrapRedMoneyResult)
}

/**
 * 开始本场红包雨（红包雨开始 / 玩家进入场次时调一次）
 * POST /redMoney/open
 * 服务端按配置把「这个玩家这一场」的金额拆成多包，先不入账，把每包金额返回给前端。
 * 返回支持数组或 { packets: [...] }，元素形如 { id, amount }（字段名见 normalizeRedMoneySession）
 * @returns {Promise<object>}
 */
export function openRedMoney() {
	return request({
		url: '/redMoney/open',
		method: 'POST',
		silent: true
	}).then(unwrapRedMoneyResult)
}

/**
 * 点中一包（玩家点中哪包就调哪次）
 * POST /redMoney/grab
 * 只给这一包入账；同一包重复调，服务端返回已领金额，不重复加钱。
 * @param {string|number} packetId 服务端下发的包 id
 * @returns {Promise<object>}
 */
export function grabRedMoney(packetId) {
	return request({
		url: '/redMoney/grab',
		method: 'POST',
		// packetId 是约定字段；再带一份 id 兼容后端用 @RequestParam id / DTO.id 的实现，多传无副作用
		data: { packetId, id: packetId },
		silent: true
	}).then(unwrapRedMoneyResult)
}

/**
 * 结束本场红包雨：雨结束或玩家关掉页面时调，没点到的包作废、不入账
 * POST /redMoney/close
 * @returns {Promise<object>}
 */
export function closeRedMoney() {
	return request({
		url: '/redMoney/close',
		method: 'POST',
		silent: true
	}).then(unwrapRedMoneyResult)
}

/**
 * 关页面时的兜底 close：用 keepalive 的 fetch 发，卸载过程中不会被浏览器直接掐掉。
 * 走同一套签名 + 鉴权头，语义等同于 closeRedMoney()，只是不经过 uni.request（避免被路由卸载中断）。
 * 失败静默——页面已经在关了，没有可提示的界面。
 */
export function closeRedMoneyOnUnload() {
	try {
		if (typeof fetch !== 'function') return
		const signed = buildSignedRequest({ url: '/redMoney/close', method: 'POST', data: {}, secret: siteConfig.signSecret })
		const baseApiUrl = String(siteConfig.baseApiUrl || '').replace(/\/$/, '')
		const path = String(signed.url || '').replace(/^\//, '')
		const token = getAuthSession().token || ''
		const deviceId = getDeviceId()
		const headers = {
			'content-type': 'application/json',
			...signed.headers
		}
		if (deviceId) headers['X-Device-Id'] = deviceId
		if (token) headers.Authorization = token
		fetch(baseApiUrl ? `${baseApiUrl}/${path}` : `/${path}`, {
			method: 'POST',
			headers,
			body: JSON.stringify(signed.data || {}),
			keepalive: true,
			credentials: 'omit'
		}).catch(() => {})
	} catch (error) {}
}
