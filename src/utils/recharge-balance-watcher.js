import { refreshGlobalUserInfo } from '@/store/global-state.js'
import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'

/**
 * 充值后的短时余额轮询。fb 后端没有查充值订单状态的接口，只能盯余额本身。
 *
 * 启动时机：支付窗口被关闭、或点了"完成支付"（两端同一时机）；重复充值就重置窗口重来。
 * 启动后立即查一次 + 每 20s 一次，停止条件任一命中：
 *   1) 到账 —— 任何一次用户信息更新（不限本轮询触发的，手动点刷新、切回可见都算）
 *      余额比上次见到的高就视为到账。基线要跟着往下走：轮询期间投注扣款余额会降，
 *      若死盯启动时的快照，"先输 50 再到账 30"这种就永远检测不到增加了
 *   2) 超时 —— 10 分钟兜底停止（后台标签页定时器会被浏览器降频，但只是延后不丢）
 *   3) 登出
 *
 * uni-app H5 是单页应用：用户关掉充值页去逛别的页面，这里的模块级定时器照常跑，
 * 到账后经 USER_INFO_UPDATED 广播全站余额一起更新；真关标签页/F5 则定时器随页面
 * 销毁，冷启动的那次全局刷新会兜住。
 */

const POLL_INTERVAL = 20 * 1000
const MAX_WATCH_DURATION = 10 * 60 * 1000

let pollTimer = null
let stopTimer = null
let offUserInfoUpdated = null
let lastSeenBalance = 0

function parseBalance(userInfo) {
	if (!userInfo) return null
	const num = Number(String(userInfo.money == null ? '' : userInfo.money).replace(/,/g, ''))
	return Number.isFinite(num) ? num : null
}

function handleUserInfoUpdated(userInfo) {
	const balance = parseBalance(userInfo)
	if (balance == null) return
	if (balance > lastSeenBalance) {
		stopRechargeBalanceWatch()
		return
	}
	lastSeenBalance = balance
}

function tick() {
	if (!isLoggedIn(getAuthSession())) {
		stopRechargeBalanceWatch()
		return
	}
	refreshGlobalUserInfo()
}

export function startRechargeBalanceWatch() {
	stopRechargeBalanceWatch()
	const session = getAuthSession()
	if (!isLoggedIn(session)) return
	const balance = parseBalance(session.userInfo)
	lastSeenBalance = balance == null ? 0 : balance
	offUserInfoUpdated = onAppEvent(APP_EVENTS.USER_INFO_UPDATED, handleUserInfoUpdated)
	pollTimer = setInterval(tick, POLL_INTERVAL)
	stopTimer = setTimeout(stopRechargeBalanceWatch, MAX_WATCH_DURATION)
	// 立即先查一次：点"完成支付"时多半已付完，到账快的话不用干等 20 秒
	tick()
}

export function stopRechargeBalanceWatch() {
	if (pollTimer) {
		clearInterval(pollTimer)
		pollTimer = null
	}
	if (stopTimer) {
		clearTimeout(stopTimer)
		stopTimer = null
	}
	if (offUserInfoUpdated) {
		offUserInfoUpdated()
		offUserInfoUpdated = null
	}
}
