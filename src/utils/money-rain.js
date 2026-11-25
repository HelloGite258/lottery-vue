// 红包雨：场次数据整理 + 倒计时格式化
//
// 后端接口（E:/game/game-f-b 的 RedMoneyController）：
//   GET  /redMoney/queryRedMoney    → { nowTime,
//                                       period:     { startTime, endTime, remainSeconds, claimed },
//                                       nextPeriod: { startTime, endTime, remainSeconds } }
//                                     period 为空：当前不在任何 timeList 时段内
//                                     nextPeriod 为空：今天没有下一场了
//                                     period.remainSeconds = 距结束秒数；nextPeriod.remainSeconds = 距开始秒数
//   POST /redMoney/open             → 本场该玩家的红包包列表（服务端拆包、先不入账）
//   POST /redMoney/grab { packetId } → 只给这一包入账；重复调返回已领金额，不重复加钱
//   POST /redMoney/close            → 雨结束/关页面：没点到的包作废，不入账
// 弹窗文案（标题/说明）不再由接口提供，走 i18n 静态文案。

// 活动列表里代表红包雨的活动 id（与 brazil-f-f 的 item.id === 15 对齐）
export const RED_MONEY_ACTIVITY_ID = 15

// 场次信息归一：
//   period     = 当前命中的场次（remainSeconds = 距结束秒数）
//   nextPeriod = 下一场（remainSeconds = 距开始秒数，没有下一场则为空）
// 两个都为空的含义不同：period 空 = 现在不在场次内；nextPeriod 空 = 今天没有下一场了
function normalizePeriod(period) {
	const remain = Number(period && period.remainSeconds)
	return {
		startTime: (period && period.startTime) || '',
		endTime: (period && period.endTime) || '',
		remainSeconds: Number.isFinite(remain) && remain > 0 ? Math.floor(remain) : 0,
		claimed: !!period && !!period.claimed
	}
}

function isObject(value) {
	return !!value && typeof value === 'object'
}

export function normalizeRedMoneyInfo(raw) {
	const data = raw && typeof raw === 'object' ? raw : null
	const period = data && isObject(data.period) ? normalizePeriod(data.period) : null
	const nextPeriod = data && isObject(data.nextPeriod) ? normalizePeriod(data.nextPeriod) : null
	return {
		nowTime: (data && data.nowTime) || '',
		period,
		nextPeriod,
		active: !!period
	}
}

// ---------------------------------------------------------------------------
// 活动列表（GET /image/gift）里红包雨那条的 params：
//   { minReward, maxReward, betAmountLimit, timeList: [{ startTime:'HH:mm', endTime:'HH:mm' }, ...] }
// 活动详情页不请求 queryRedMoney，直接用这份配置在本地算「当前场 / 下一场」：
// 场次是每天固定时刻，倒计时纯本地走秒即可，切场也由本地时间判断，无需联网。
// 时钟基准用 GET /redMoney/queryRedMoneyTime 的 nowTime（服务器系统时间）校准，
// 手机本地时间不准也不会导致场次高亮 / 倒计时错位。
// ---------------------------------------------------------------------------

// "HH:mm" → 今天该时刻的 Date（不合法返回 null）
function todayAt(hhmm, now) {
	const parts = String(hhmm || '').split(':')
	if (parts.length < 2) return null
	const hour = Number(parts[0])
	const minute = Number(parts[1])
	if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null
	if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null
	return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0)
}

// "HH:mm" 统一成两位（后端若给 "9:00" 也能显示一致）
function normalizeClock(value) {
	const text = String(value || '').trim()
	const match = text.match(/^(\d{1,2}):(\d{1,2})$/)
	if (!match) return ''
	return `${String(Number(match[1])).padStart(2, '0')}:${String(Number(match[2])).padStart(2, '0')}`
}

export function parseRedMoneyConfig(params) {
	let list = []
	try {
		const parsed = typeof params === 'string' ? JSON.parse(params) : params
		list = Array.isArray(parsed) ? parsed : []
	} catch (error) {
		list = []
	}
	const entry = list.find((item) => item && Array.isArray(item.timeList)) || list[0] || null
	const rawList = entry && Array.isArray(entry.timeList) ? entry.timeList : []
	const timeList = rawList
		.map((slot) => ({
			startTime: normalizeClock(slot && slot.startTime),
			endTime: normalizeClock(slot && slot.endTime)
		}))
		.filter((slot) => slot.startTime && slot.endTime)
	return {
		minReward: Number(entry && entry.minReward) || 0,
		maxReward: Number(entry && entry.maxReward) || 0,
		betAmountLimit: Number(entry && entry.betAmountLimit) || 0,
		timeList
	}
}

function toNow(value) {
	return value instanceof Date ? new Date(value.getTime()) : new Date(value || Date.now())
}

// timeList → 今天的场次（带 Date 区间 + 状态），按开始时间排序
function buildSlots(timeList, now) {
	return (Array.isArray(timeList) ? timeList : [])
		.map((slot) => {
			const start = todayAt(slot && slot.startTime, now)
			const endRaw = todayAt(slot && slot.endTime, now)
			if (!start || !endRaw) return null
			// 结束时间早于开始时间视为跨零点场次（正常配置不会出现，兜一下）
			const end = endRaw.getTime() <= start.getTime() ? new Date(endRaw.getTime() + 24 * 3600 * 1000) : endRaw
			const state = now >= end ? 'past' : now >= start ? 'running' : 'upcoming'
			return { startTime: slot.startTime, endTime: slot.endTime, start, end, state }
		})
		.filter(Boolean)
		.sort((left, right) => left.start.getTime() - right.start.getTime())
}

// 每天的全部场次：页面直接把时间段列出来，不再出现「下一场」这种相对时间
export function resolveRedMoneySessions(timeList, nowValue) {
	const now = toNow(nowValue)
	return buildSlots(timeList, now).map((slot) => ({
		startTime: slot.startTime,
		endTime: slot.endTime,
		state: slot.state,
		running: slot.state === 'running',
		past: slot.state === 'past'
	}))
}

// 当前场（只用来跑倒计时和状态格），返回结构跟 normalizeRedMoneyInfo 的 period 一致
export function resolveRedMoneySchedule(timeList, nowValue) {
	const now = toNow(nowValue)
	const slots = buildSlots(timeList, now)
	const current = slots.find((slot) => slot.state === 'running') || null
	const period = current ? {
		startTime: current.startTime,
		endTime: current.endTime,
		remainSeconds: Math.max(0, Math.round((current.end.getTime() - now.getTime()) / 1000)),
		claimed: false
	} : null
	return { period, active: !!current }
}

// 首页挂件倒计时：场次进行中倒数到结束，否则倒数到下一场开始。
// 今天的场次都过了，就倒数到明天第一场。
export function resolveRedMoneyCountdown(timeList, nowValue) {
	const now = toNow(nowValue)
	const slots = buildSlots(timeList, now)
	if (!slots.length) return null
	const running = slots.find((slot) => slot.state === 'running')
	if (running) {
		return {
			running: true,
			seconds: Math.max(0, Math.round((running.end.getTime() - now.getTime()) / 1000))
		}
	}
	const upcoming = slots.find((slot) => slot.state === 'upcoming')
	const target = upcoming
		? upcoming.start
		: new Date(slots[0].start.getTime() + 24 * 3600 * 1000)
	return {
		running: false,
		seconds: Math.max(0, Math.round((target.getTime() - now.getTime()) / 1000))
	}
}

// 剩余秒数 → hh:mm:ss
export function formatCountdown(seconds) {
	const total = Math.max(0, Math.floor(Number(seconds) || 0))
	const hours = Math.floor(total / 3600)
	const minutes = Math.floor((total % 3600) / 60)
	const rest = total % 60
	return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

export function formatHangCountdown(seconds) {
	const total = Math.max(0, Math.floor(Number(seconds) || 0))
	const hours = Math.floor(total / 3600)
	const minutes = Math.floor((total % 3600) / 60)
	const rest = total % 60
	const mm = String(minutes).padStart(2, '0')
	const ss = String(rest).padStart(2, '0')
	if (hours > 0) return `${String(hours).padStart(2, '0')}:${mm}:${ss}`
	return `${mm}:${ss}`
}

// ---------------------------------------------------------------------------
// 红包雨「服务端拆包」数据归一
//   POST /redMoney/open  → 本场该玩家的包列表：[{ id, amount }, ...]
//   POST /redMoney/grab  → 这一包的入账金额（重复调返回已领金额，不重复加钱）
// 后端字段名可能因实现不同（id/packetId、amount/money），这里统一抹平，前端只认 {id, amount}
// ---------------------------------------------------------------------------
function pickAmount(item) {
	const value = item && typeof item === 'object'
		? (item.amount != null ? item.amount : (item.money != null ? item.money : item.value))
		: item
	const num = Number(value)
	return Number.isFinite(num) ? num : 0
}

function pickPacketId(item, index) {
	if (!item || typeof item !== 'object') return String(index)
	const raw = item.packetId != null
		? item.packetId
		: (item.id != null ? item.id : (item.packetNo != null ? item.packetNo : index))
	return String(raw)
}

/**
 * open 返回归一：兼容 数组 / {packets|packetList|list|data} / 单包对象
 * @returns {{packets: Array<{id: string, amount: number}>, total: number, empty: boolean}}
 */
export function normalizeRedMoneySession(raw) {
	let list = []
	if (Array.isArray(raw)) {
		list = raw
	} else if (raw && typeof raw === 'object') {
		const candidates = [raw.packets, raw.packetList, raw.list, raw.redMoneyList, raw.data]
		const found = candidates.find((item) => Array.isArray(item))
		if (found) list = found
		else if (raw.id != null || raw.packetId != null) list = [raw]
	}
	const packets = list
		.map((item, index) => ({ id: pickPacketId(item, index), amount: pickAmount(item) }))
		// 金额为负的脏数据直接丢掉；0 元包保留（点开显示「空」，和以前的手感一致）
		.filter((packet) => packet.amount >= 0 && packet.id !== '')
	const total = Math.round(packets.reduce((sum, packet) => sum + packet.amount, 0) * 100) / 100
	return { packets, total, empty: packets.length === 0 }
}

/**
 * grab 返回归一：兼容 金额数字 / {amount|money|redMoneyAmount} / {already:true,...}
 * @returns {{amount: number, already: boolean, amountText: string}}
 */
export function normalizeRedMoneyGrab(raw) {
	const amount = Math.abs(pickAmount(raw))
	const already = !!(raw && typeof raw === 'object' && (raw.already === true || raw.repeat === true))
	return {
		amount,
		already,
		amountText: formatMoney(amount)
	}
}
export function formatMoney(value) {
	const num = Number(value)
	if (!Number.isFinite(num)) return ''
	return '$' + num.toLocaleString('en-US', {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2
	})
}

// 抢红包专用：固定两位小数（$1.50），跟逐笔气泡的 +$0.35 保持同一口径
export function formatRainMoney(value) {
	const num = Number(value)
	if (!Number.isFinite(num)) return '$0.00'
	return '$' + num.toFixed(2)
}

// 预览开关：?moneyRain=1（联调用，不需要活动卡片命中）
export function hasMoneyRainPreviewParam() {
	try {
		const search = (window.location && window.location.search) || ''
		return /[?&]moneyRain=1\b/.test(search)
	} catch (error) {
		return false
	}
}

// ---------------------------------------------------------------------------
// 全局自动降红包雨：只为「真正在玩 / 真正在付钱」以及「红包雨自己的详情页」让路
//  1) 游戏链接页 /go-game —— 点游戏拿到链接后打开的三方游戏 iframe，弹层会挡住游戏操作
//  2) 支付链接弹层 —— 充值页提交订单后弹出的支付 iframe（运行时状态，见 setMoneyRainPaymentBlocked）
//  3) 红包雨活动详情页 /activity/red-money —— 这一页本身就在讲玩法，玩家从活动卡进来是为了看详情，
//     一进来就被弹窗盖住等于「点卡直接弹窗」，所以只在玩家点页面里的按钮时才弹
// 充值页本身、游戏大厅/游戏列表、应用内投注页都不拦：玩家只是在浏览/选号，红包雨照常降
// ---------------------------------------------------------------------------
const BLOCKED_PATH_PREFIXES = ['/go-game', '/activity/red-money']

export function isMoneyRainBlockedPath(path) {
	const target = String(path || '')
	if (!target) return false
	return BLOCKED_PATH_PREFIXES.some((prefix) => target === prefix || target.indexOf(prefix + '/') === 0)
}

// 运行时屏蔽（支付链接打开中）：不按路由，靠页面主动上报
let paymentBlocked = false
const BLOCK_EVENT = 'moneyRain:block-changed'

export function setMoneyRainPaymentBlocked(blocked) {
	const next = !!blocked
	if (next === paymentBlocked) return
	paymentBlocked = next
	try {
		uni.$emit(BLOCK_EVENT, next)
	} catch (error) {}
}

export function isMoneyRainPaymentBlocked() {
	return paymentBlocked
}

export function onMoneyRainBlockChange(handler) {
	if (typeof handler !== 'function') return function noop() {}
	try {
		uni.$on(BLOCK_EVENT, handler)
		return function off() {
			uni.$off(BLOCK_EVENT, handler)
		}
	} catch (error) {
		return function noop() {}
	}
}

// 综合判断：当前是不是「不该降红包雨」的时刻
export function isMoneyRainBlocked(path) {
	if (paymentBlocked) return true
	return isMoneyRainBlockedPath(path)
}

// 每场只自动弹一次：关掉后本场不再打扰（活动卡点击入口不受此限制）
const AUTO_SHOWN_KEY = 'moneyRainAutoShownKey'

function currentPeriodKey(period) {
	if (!period) return ''
	// 必须按本地日期取：toISOString() 是 UTC，东八区 0~8 点会算成前一天，
	// 跨本地 8 点的场次（如 06:00-10:00）同一场会得到两个 key，导致「关掉后不再弹」失效
	const now = new Date()
	const day = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
	return `${day}_${period.startTime || ''}_${period.endTime || ''}`
}

export function hasAutoShownThisPeriod(period) {
	const key = currentPeriodKey(period)
	if (!key) return false
	try {
		return (uni.getStorageSync(AUTO_SHOWN_KEY) || '') === key
	} catch (error) {
		return false
	}
}

export function markPeriodAutoShown(period) {
	const key = currentPeriodKey(period)
	if (!key) return
	try {
		uni.setStorageSync(AUTO_SHOWN_KEY, key)
	} catch (error) {}
}

// 自动弹完又被强制收起（玩家进了游戏/充值页）时撤销标记，让玩家回来后还能再看到
export function clearAutoShownThisPeriod(period) {
	const key = currentPeriodKey(period)
	if (!key) return
	try {
		if ((uni.getStorageSync(AUTO_SHOWN_KEY) || '') === key) {
			uni.removeStorageSync(AUTO_SHOWN_KEY)
		}
	} catch (error) {}
}

// 活动卡点击 → 通知全局红包雨宿主打开（活动页不自己维护弹窗状态）
const OPEN_EVENT = 'moneyRain:open-request'
// 「回到首页就开一场」的跨页意图。宿主挂在首页壳（Main）上，
// 在活动详情页发事件时它还没挂载，事件会直接丢掉，所以先用 storage 存一下。
const OPEN_PENDING_KEY = 'moneyRainOpenPending'

export function requestOpenMoneyRain() {
	try {
		uni.$emit(OPEN_EVENT)
	} catch (error) {}
}

/**
 * 详情页点「Entrar ahora」：记下意图，回首页后由 MoneyRainHost 挂载时消费。
 * 只在宿主不在当前页面（活动详情等独立路由）时用。
 */
export function requestOpenMoneyRainAfterReturn() {
	try {
		uni.setStorageSync(OPEN_PENDING_KEY, 1)
	} catch (error) {}
}

/**
 * 宿主挂载时调用：有 pending 意图就消费掉并返回 true。
 * 读不到 / 读失败都返回 false，不阻塞正常流程。
 */
export function consumeMoneyRainOpenPending() {
	try {
		if (!uni.getStorageSync(OPEN_PENDING_KEY)) return false
		uni.removeStorageSync(OPEN_PENDING_KEY)
		return true
	} catch (error) {
		return false
	}
}

export function onMoneyRainOpenRequest(handler) {
	if (typeof handler !== 'function') return function noop() {}
	try {
		uni.$on(OPEN_EVENT, handler)
		return function off() {
			uni.$off(OPEN_EVENT, handler)
		}
	} catch (error) {
		return function noop() {}
	}
}

