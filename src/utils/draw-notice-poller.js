import { queryDrawNotice, ackDrawNotice } from '@/api/bet.js'
import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
import { wsClient } from '@/utils/ws-client.js'
import { refreshBalanceNow } from '@/utils/balance-refresher.js'
import { patchGlobalUserInfo } from '@/store/global-state.js'

/**
 * 开奖结果通知轮询器（取代 pc-win-notice-poller.js）。
 *
 * 后端 /bet/queryDrawNotice 中奖和未中奖统一返回，isWin 区分，所以这里不再区分两套流程。
 *
 * 现在的形态:WS 主干 + 一次性补查(不再定频)
 *   主干:服务端结算完成时 WS 推 USER_SETTLE(推即用,见 ensureWsSettleSubscription),在线用户零请求直接弹窗。
 *   补查(只查一次 queryDrawNotice,覆盖"结算那一刻不在线"):
 *     1) 启动 / App 切回前台 / 进玩法页(startDrawNoticePoller immediate、refreshDrawNoticePoller);
 *     2) WS 断线重连成功(App.vue onStatus reconnected);
 *     3) 页面切回可见(visibilitychange,30s 节流)。
 *   兜底:只有 WS 整体未启用(config.wsUrl 为空)时才退回旧逻辑——DRAW_COMPLETED 后 20/60/150s 补查 + 5 分钟定频;
 *        WS 启用但此刻断开时,DRAW_COMPLETED 的补查也保留(重连后再补一次也只会弹一次,按期号去重)。
 */

const FALLBACK_POLL_INTERVAL = 5 * 60 * 1000
const SETTLE_RETRY_DELAYS = [20 * 1000, 60 * 1000, 150 * 1000]
const VISIBILITY_THROTTLE = 30 * 1000
const MIN_CHECK_GAP = 5 * 1000
const SHOWN_KEY = 'drawNoticeShownKeys'
const MAX_STORED_KEYS = 40

let started = false
let pollTimer = null
let polling = false
let lastCheckAt = 0
let latestNotice = null
let offDrawCompleted = null
let offWsSettle = null
let visibilityHandler = null
const listeners = new Set()
const settleTimers = new Set()

function readShownKeys() {
	try {
		const cached = uni.getStorageSync(SHOWN_KEY)
		if (Array.isArray(cached)) return cached.filter(Boolean)
	} catch (error) {}
	return []
}

function writeShownKeys(keys) {
	// 用 uni 持久化存储而不是 sessionStorage：刷新页面不该把已看过的通知重新弹一遍
	const safeKeys = Array.from(new Set((keys || []).filter(Boolean))).slice(-MAX_STORED_KEYS)
	try {
		uni.setStorageSync(SHOWN_KEY, safeKeys)
	} catch (error) {}
}

function isNoticeShown(key) {
	return !!key && readShownKeys().indexOf(key) !== -1
}

// 期号唯一标识一期，用它做 key。金额/注数不进 key：
// 撤销重结会改金额，进了 key 就会让同一期再弹一次
export function buildDrawNoticeKey(notice) {
	if (!notice) return ''
	return String(notice.periodNo || '').trim()
}

export function isWinNotice(notice) {
	return Number(notice && notice.isWin) === 1
}

export function formatDrawNoticeMoney(value) {
	const num = Number(value)
	const safe = Number.isFinite(num) ? num : 0
	return '$' + safe.toLocaleString('en-US', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})
}

/**
 * 弹窗真正展示后调用：本地记一笔，同时告诉服务端别再推这期。
 * 服务端刻意不在查询时标记 —— 那样"查到了但组件还没挂载"就会把通知吞掉。
 */
export function markDrawNoticeShown(notice) {
	// 预览的假通知不能落标记、更不能 ack，否则会把真实的同期号通知顶掉
	if (notice && notice.__preview) return
	const key = buildDrawNoticeKey(notice)
	if (!key || isNoticeShown(key)) return
	writeShownKeys(readShownKeys().concat(key))
	if (latestNotice && buildDrawNoticeKey(latestNotice) === key) latestNotice = null
	ackDrawNotice(key).catch(() => {})
}

function notifyListeners(notice) {
	listeners.forEach((listener) => {
		try {
			listener(notice)
		} catch (error) {}
	})
}

/**
 * 订阅时会补发一次还没展示过的 latestNotice：
 * 轮询是全局跑的，命中那一刻用户可能不在挂着弹窗组件的页面上，回来时得能补上。
 */
export function subscribeDrawNotice(listener) {
	if (typeof listener !== 'function') return () => {}
	listeners.add(listener)
	if (latestNotice && !isNoticeShown(buildDrawNoticeKey(latestNotice))) {
		listener(latestNotice)
	}
	return () => {
		listeners.delete(listener)
	}
}

async function checkDrawNotice() {
	if (polling) return
	if (!isLoggedIn(getAuthSession())) return
	const now = Date.now()
	if (now - lastCheckAt < MIN_CHECK_GAP) return
	lastCheckAt = now
	polling = true
	try {
		const notice = await queryDrawNotice()
		const key = buildDrawNoticeKey(notice)
		if (!notice || !key) {
			latestNotice = null
			return
		}
		latestNotice = notice
		if (isNoticeShown(key)) return
		notifyListeners(notice)
	} catch (error) {
		// 保持安静。开奖通知不该打断正常浏览
	} finally {
		polling = false
	}
}

function clearSettleTimers() {
	settleTimers.forEach((timer) => clearTimeout(timer))
	settleTimers.clear()
}

// 开奖只是"出号了"，结算还得跑一会儿，所以隔几个档位补查。
// WS 在线时结算结果会直接推过来(USER_SETTLE),不需要这几次补查;WS 未启用或此刻断着才排
function scheduleSettleChecks() {
	if (wsClient.isEnabled() && wsClient.isConnected()) return
	SETTLE_RETRY_DELAYS.forEach((delay) => {
		const timer = setTimeout(() => {
			settleTimers.delete(timer)
			checkDrawNotice()
		}, delay)
		settleTimers.add(timer)
	})
}

function bindVisibility() {
	// #ifdef H5
	if (typeof document === 'undefined' || visibilityHandler) return
	let lastVisibleCheckAt = 0
	visibilityHandler = () => {
		if (document.hidden) return
		const now = Date.now()
		if (now - lastVisibleCheckAt < VISIBILITY_THROTTLE) return
		lastVisibleCheckAt = now
		checkDrawNotice()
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

/**
 * WS 个人结算推送(USER_SETTLE)—— "推即用":载荷齐全就直接弹窗 + 本地更新余额,不再请求;
 * 去重/ack 走与轮询完全相同的一套(按期号 key、展示后 markDrawNoticeShown 才 ack),所以即使
 * 推送和兜底轮询先后都到,也只弹一次。载荷不全(老版本服务端)则退回"查一次"。
 * 订阅常驻:只订一次,不随轮询器 stop 退订(否则 App 每次 onHide/onShow 都退订/重订)。
 */
function ensureWsSettleSubscription() {
	if (offWsSettle) return
	offWsSettle = wsClient.subscribe('/user/queue/settle', (msg) => {
		const d = (msg && msg.data) || {}
		const complete = d && d.periodNo && d.isWin !== undefined && d.isWin !== null
		if (!complete) {
			lastCheckAt = 0
			checkDrawNotice()
			refreshBalanceNow()
			return
		}
		const notice = {
			isWin: Number(d.isWin) === 1 ? 1 : 0,
			periodNo: String(d.periodNo),
			produkCode: d.produkCode || '',
			matchesCode: d.matchesCode || '',
			matchesName: d.matchesName || d.produkCode || '',
			winAmount: Number(d.winAmount) || 0,
			winCount: Number(d.winCount) || 0,
			betAmount: Number(d.betAmount) || 0,
			betCount: Number(d.betCount) || 0,
			resultNumbers: d.resultNumbers || ''
		}
		const key = buildDrawNoticeKey(notice)
		latestNotice = notice
		if (!isNoticeShown(key)) notifyListeners(notice)
		// 余额:载荷带了就本地打补丁(零请求);没带退回刷新
		if (d.balance !== undefined && d.balance !== null && !Number.isNaN(Number(d.balance))) {
			if (!patchGlobalUserInfo({ money: Number(d.balance) })) refreshBalanceNow()
		} else {
			refreshBalanceNow()
		}
	})
}

export function startDrawNoticePoller({ immediate = true } = {}) {
	if (started) return
	started = true
	if (!offDrawCompleted) {
		offDrawCompleted = onAppEvent(APP_EVENTS.DRAW_COMPLETED, scheduleSettleChecks)
	}
	ensureWsSettleSubscription()
	bindVisibility()
	if (immediate) checkDrawNotice()
	// 5 分钟定频只在 WS 整体未启用时保留;WS 启用后通知由推送驱动 + 事件式补查,不再空转
	if (!wsClient.isEnabled()) {
		pollTimer = setInterval(checkDrawNotice, FALLBACK_POLL_INTERVAL)
	}
}

export function stopDrawNoticePoller() {
	started = false
	if (pollTimer) {
		clearInterval(pollTimer)
		pollTimer = null
	}
	if (offDrawCompleted) {
		offDrawCompleted()
		offDrawCompleted = null
	}
	// 注意:WS 个人频道订阅常驻,不随轮询器停止而退订(App onHide/onShow 会频繁停/起)
	unbindVisibility()
	clearSettleTimers()
	polling = false
	latestNotice = null
}

export function refreshDrawNoticePoller() {
	checkDrawNotice()
}

/**
 * 调试预览：绕过接口直接把一条假通知推给弹窗，只给 ?drawNotice=win|lose 用。
 * 不写 latestNotice、不落已看过标记、不 ack —— 纯粹看样式，不污染真实状态。
 */
export function pushDrawNoticePreview(notice) {
	if (!notice) return
	notifyListeners(notice)
}
