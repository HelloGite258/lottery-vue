// 红包雨：场次数据整理 + 倒计时格式化
//
// 后端接口（E:/game/game-f-b 的 RedMoneyController）：
//   GET  /redMoney/queryRedMoney    → { nowTime,
//                                       period:     { startTime, endTime, remainSeconds, claimed },
//                                       nextPeriod: { startTime, endTime, remainSeconds } }
//                                     period 为空：当前不在任何 timeList 时段内
//                                     nextPeriod 为空：今天没有下一场了
//                                     period.remainSeconds = 距结束秒数；nextPeriod.remainSeconds = 距开始秒数
//   POST /redMoney/getRedMoneyReward → 无入参，返回本场随机红包金额（BigDecimal，可能为 0）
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

// 剩余秒数 → mm:ss
export function formatCountdown(seconds) {
	const total = Math.max(0, Math.floor(Number(seconds) || 0))
	const minutes = Math.floor(total / 60)
	const rest = total % 60
	return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

// 领取返回：接口直接给金额数字
export function normalizeRedMoneyReward(raw) {
	const value = raw !== null && raw !== undefined && raw !== '' ? Number(raw) : NaN
	const valid = Number.isFinite(value)
	return {
		amount: valid ? value : 0,
		amountText: valid ? formatMoney(value) : ''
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
// 全局自动降红包雨：只为「真正在玩 / 真正在付钱」的场景让路
//  1) 游戏链接页 /go-game —— 点游戏拿到链接后打开的三方游戏 iframe，弹层会挡住游戏操作
//  2) 支付链接弹层 —— 充值页提交订单后弹出的支付 iframe（运行时状态，见 setMoneyRainPaymentBlocked）
// 充值页本身、游戏大厅/游戏列表、应用内投注页都不拦：玩家只是在浏览/选号，红包雨照常降
// ---------------------------------------------------------------------------
const BLOCKED_PATH_PREFIXES = ['/go-game']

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

export function requestOpenMoneyRain() {
	try {
		uni.$emit(OPEN_EVENT)
	} catch (error) {}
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

