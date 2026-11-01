// 红包雨触发与数据整理
// 数据来源：GET /redMoney/queryRedMoney（活动基本信息）、POST /redMoney/getRedMoneyReward（领取）
//
// 后端字段名未最终确认，这里用候选字段兜底映射；确认真实返回后把对应候选删掉即可。
const DISMISS_KEY = 'moneyRainDismissedOn'
const DISMISS_PREFIX = 'moneyRainClaimedOn'

// 活动列表里代表红包雨的活动 id（与 brazil-f-f 的 item.id === 15 对齐）
export const RED_MONEY_ACTIVITY_ID = 15

function pick(source, keys) {
	if (!source || typeof source !== 'object') return null
	for (let i = 0; i < keys.length; i++) {
		const value = source[keys[i]]
		if (value !== null && value !== undefined && value !== '') return value
	}
	return null
}

function toTime(value) {
	if (value === null || value === undefined || value === '') return 0
	if (typeof value === 'number') return value < 1e12 ? value * 1000 : value
	const normalized = String(value).replace(/-/g, '/').replace(/\.\d+Z?$/, '')
	const parsed = new Date(normalized).getTime()
	return Number.isFinite(parsed) ? parsed : 0
}

export function normalizeRedMoneyInfo(raw) {
	const data = raw && typeof raw === 'object' ? raw : {}
	const amount = pick(data, ['amount', 'rewardAmount', 'totalAmount', 'poolAmount', 'maxAmount', 'money', 'reward'])
	return {
		raw: data,
		id: pick(data, ['id', 'activityId', 'redMoneyId', 'redId']),
		title: pick(data, ['title', 'name', 'activityName']),
		subtitle: pick(data, ['subtitle', 'subTitle', 'description', 'desc', 'remark']),
		// 规则说明可能是数组，也可能是换行/分号分隔的字符串
		rules: (() => {
			const value = pick(data, ['rules', 'ruleList', 'content', 'rule', 'detail'])
			if (Array.isArray(value)) return value.filter((item) => !!item)
			if (typeof value === 'string' && value.trim()) {
				return value
					.split(/\r?\n|；|;/)
					.map((item) => item.trim())
					.filter((item) => !!item)
			}
			return []
		})(),
		amount,
		amountNote: pick(data, ['amountNote', 'rewardDesc', 'poolDesc', 'periodDesc', 'roundDesc']),
		startTime: toTime(pick(data, ['startTime', 'beginTime', 'startDate', 'start', 'begin'])),
		endTime: toTime(pick(data, ['endTime', 'overTime', 'endDate', 'end', 'over'])),
		canReceive: pick(data, ['canReceive', 'canGet', 'canReceiveReward', 'receiveFlag'])
	}
}

// 领取返回：把可能的金额字段拆出来，用于弹窗「已领取」态展示
export function normalizeRedMoneyReward(raw) {
	const data = raw && typeof raw === 'object' ? raw : {}
	const value = pick(data, ['amount', 'rewardAmount', 'money', 'reward', 'balance', 'redMoney'])
	const num = Number(value)
	const valid = value !== null && Number.isFinite(num)
	return {
		raw: data,
		amount: valid ? num : null,
		amountText: valid ? formatMoney(num) : ''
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

// 只按时间窗判断是否在活动中；没有时间字段时视为常开（领取失败由后端提示兜底）
export function isRedMoneyActive(info) {
	if (!info) return false
	const now = Date.now()
	if (info.startTime && now < info.startTime) return false
	if (info.endTime && now > info.endTime) return false
	if (info.canReceive === false || info.canReceive === 0 || info.canReceive === '0') return false
	return true
}

function todayStamp() {
	const now = new Date()
	const month = String(now.getMonth() + 1).padStart(2, '0')
	const day = String(now.getDate()).padStart(2, '0')
	return `${now.getFullYear()}-${month}-${day}`
}

function readStamp(key) {
	try {
		return uni.getStorageSync(key) || ''
	} catch (error) {
		return ''
	}
}

function writeStamp(key, value) {
	try {
		uni.setStorageSync(key, value)
	} catch (error) {}
}

// 一天只自动弹一次，用户手动关掉后当天不再打扰
export function hasDismissedMoneyRainToday() {
	return readStamp(DISMISS_KEY) === todayStamp()
}

export function markMoneyRainDismissed() {
	writeStamp(DISMISS_KEY, todayStamp())
}

// 当天已领过就不再自动弹
export function hasClaimedMoneyRainToday() {
	return readStamp(DISMISS_PREFIX) === todayStamp()
}

export function markMoneyRainClaimed() {
	writeStamp(DISMISS_PREFIX, todayStamp())
}

// 预览开关：?moneyRain=1（联调用，跳过接口判断）
export function hasMoneyRainPreviewParam() {
	try {
		const search = (window.location && window.location.search) || ''
		return /[?&]moneyRain=1\b/.test(search)
	} catch (error) {
		return false
	}
}
