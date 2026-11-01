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

// 预览开关：?moneyRain=1（联调用，不需要活动卡片命中）
export function hasMoneyRainPreviewParam() {
	try {
		const search = (window.location && window.location.search) || ''
		return /[?&]moneyRain=1\b/.test(search)
	} catch (error) {
		return false
	}
}
