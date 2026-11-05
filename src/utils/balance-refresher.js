import { refreshGlobalUserInfo } from '@/store/global-state.js'
import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'

/**
 * 余额全局刷新器。余额挂在用户信息接口里，刷余额 = 刷用户信息（refreshGlobalUserInfo）。
 *
 * 触发用四条，而不是定频轮询：
 *   1) 冷启动 —— F5/首次进站立即刷一次（App onLaunch 传 immediate: true），
 *      保证任何入口页打开时余额都是服务端最新值，而不是本地缓存的旧值
 *   2) 开奖驱动 —— 监听 DRAW_COMPLETED。派彩结算是 XXL-Job 跑的，出号到余额入账
 *      有不固定延迟，沿用 draw-notice-poller 验证过的档位补查几次
 *   3) 切回可见 —— 覆盖"去第三方支付完切回来""挂后台很久回来"，比任何轮询都及时
 *   4) 外部按需 —— refreshBalanceNow() 给 PC tab 切换等"进页刷一次"场景调用
 * 余额只在投注/充提/派彩时变，定频轮询 99% 的请求都是空转，所以不做。
 */

const SETTLE_RETRY_DELAYS = [20 * 1000, 60 * 1000, 150 * 1000]
const VISIBILITY_THROTTLE = 10 * 1000
const MIN_REFRESH_GAP = 5 * 1000

let started = false
let offDrawCompleted = null
let visibilityHandler = null
let lastRefreshAt = 0
const settleTimers = new Set()

function doRefresh(options = {}) {
	// 未登录直接跳过：refreshGlobalUserInfo 对无 token 会走清空会话并广播，纯噪音
	if (!isLoggedIn(getAuthSession())) return
	const now = Date.now()
	if (!options.force && now - lastRefreshAt < MIN_REFRESH_GAP) return
	lastRefreshAt = now
	refreshGlobalUserInfo()
}

/**
 * 立刻刷一次余额（刷用户信息）。
 * force: 跳过 5s 节流——给「切回首页必须是最新余额」这类明确场景用。
 */
export function refreshBalanceNow(options = {}) {
	doRefresh(options)
}

function clearSettleTimers() {
	settleTimers.forEach((timer) => clearTimeout(timer))
	settleTimers.clear()
}

// 开奖只是"出号了"，派彩入账要等结算跑完，隔几个档位补查
function scheduleSettleChecks() {
	if (!isLoggedIn(getAuthSession())) return
	SETTLE_RETRY_DELAYS.forEach((delay) => {
		const timer = setTimeout(() => {
			settleTimers.delete(timer)
			doRefresh()
		}, delay)
		settleTimers.add(timer)
	})
}

function bindVisibility() {
	// #ifdef H5
	if (typeof document === 'undefined' || visibilityHandler) return
	let lastVisibleRefreshAt = 0
	visibilityHandler = () => {
		if (document.hidden) return
		const now = Date.now()
		if (now - lastVisibleRefreshAt < VISIBILITY_THROTTLE) return
		lastVisibleRefreshAt = now
		doRefresh()
	}
	document.addEventListener('visibilitychange', visibilityHandler)
	// #endif
}

function unbindVisibility() {
	// #ifdef H5
	if (typeof document === 'undefined' || !visibilityHandler) return
	document.removeEventListener('visibilitychange', visibilityHandler)
	visibilityHandler = null
	// #endif
}

export function startBalanceRefresher({ immediate = true } = {}) {
	if (started) return
	started = true
	if (!offDrawCompleted) {
		offDrawCompleted = onAppEvent(APP_EVENTS.DRAW_COMPLETED, scheduleSettleChecks)
	}
	bindVisibility()
	if (immediate) doRefresh()
}

export function stopBalanceRefresher() {
	if (!started) return
	started = false
	if (offDrawCompleted) {
		offDrawCompleted()
		offDrawCompleted = null
	}
	unbindVisibility()
	clearSettleTimers()
}
