// 红包雨：场次数据整理 + 倒计时格式化
//
// 后端接口（E:/game/game-f-b 的 RedMoneyController）：
//   GET  /redMoney/queryRedMoney    → { nowTime, period: { startTime, endTime, remainSeconds, claimed } }
//                                     period 为 null：活动未配置或当前不在任何 timeList 时段内
//   POST /redMoney/getRedMoneyReward → 无入参，返回本场随机红包金额（BigDecimal，可能为 0）
// 弹窗文案（标题/说明）不再由接口提供，走 i18n 静态文案。

// 活动列表里代表红包雨的活动 id（与 brazil-f-f 的 item.id === 15 对齐）
export const RED_MONEY_ACTIVITY_ID = 15

// 场次信息归一：只认 period，period 为空即「当前没有可参与场次」
export function normalizeRedMoneyInfo(raw) {
	const data = raw && typeof raw === 'object' ? raw : null
	const period = data && data.period && typeof data.period === 'object' ? data.period : null
	if (!period) {
		return {
			nowTime: (data && data.nowTime) || '',
			period: null,
			active: false
		}
	}
	const remain = Number(period.remainSeconds)
	return {
		nowTime: data.nowTime || '',
		period: {
			startTime: period.startTime || '',
			endTime: period.endTime || '',
			remainSeconds: Number.isFinite(remain) && remain > 0 ? Math.floor(remain) : 0,
			claimed: !!period.claimed
		},
		active: true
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
	const day = new Date().toISOString().slice(0, 10)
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

