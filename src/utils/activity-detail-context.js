const STORAGE_KEY = 'activity_detail_context'
const RECHARGE_PREFILL_KEY = 'recharge_prefill_amount'
const MAX_AGE_MS = 30 * 60 * 1000

export function saveActivityDetailContext(type, activity) {
	if (!type || !activity || typeof activity !== 'object') return
	uni.setStorageSync(STORAGE_KEY, {
		type,
		activity: {
			id: activity.id,
			title: activity.title || '',
			image: activity.image || '',
			params: activity.params || ''
		},
		savedAt: Date.now()
	})
}

export function getActivityDetailContext(type) {
	const context = uni.getStorageSync(STORAGE_KEY)
	if (!context || context.type !== type || !context.activity) return null
	if (Date.now() - Number(context.savedAt || 0) > MAX_AGE_MS) {
		uni.removeStorageSync(STORAGE_KEY)
		return null
	}
	return context.activity
}

export function parseActivityParams(params) {
	if (!params) return []
	try {
		const parsed = typeof params === 'string' ? JSON.parse(params) : params
		return Array.isArray(parsed) ? parsed : []
	} catch (error) {
		return []
	}
}

// 老判据：活动项自带的 params 里带首充档位字段（depositAmountLimit / rewardMoney / modelType）
function hasFirstDepositParams(activity) {
	return parseActivityParams(activity && activity.params).some((item) => (
		item && Object.prototype.hasOwnProperty.call(item, 'depositAmountLimit') &&
		Object.prototype.hasOwnProperty.call(item, 'rewardMoney') &&
		Object.prototype.hasOwnProperty.call(item, 'modelType')
	))
}

/**
 * 首充赠送活动的判据。
 * 后台活动列表（GET /image/gift）里「首充赠送」这条的 type = 0 —— 这是首选判据；
 * id=16 是 brazil-f-f 里的首充活动 id，params 结构是老后台把档位直接挂在活动项上的写法，
 * 两者都保留做兼容，避免后台字段调整后弹窗直接失效。
 */
// 首充赠送到后台的「活动类型」就是 gift 列表的 id（见 campaign-activity.js 注释：
// gift 列表 id = 后台 activityType）。宝箱=1、VIP=6 都是靠 id 识别的，首充同理：
// 本项目首充活动类型 id=0；type=0 是老后台写在活动项 type 字段的写法，一并兼容。
function isZeroActivityType(activity) {
	if (!activity || typeof activity !== 'object') return false
	const id = activity.id
	const type = activity.type
	return (id != null && Number(id) === 0) || (type != null && Number(type) === 0)
}

export function isFirstDepositActivity(activity) {
	if (!activity || typeof activity !== 'object') return false
	if (isZeroActivityType(activity)) return true
	return hasFirstDepositParams(activity)
}

// The activity-list API contains the currently enabled activities. Validate the
// live first-deposit parameters here so PC and mobile share the same decision.
// 优先取 id=0/type=0 里自带档位的那条，保证充值页等只用列表数据的消费者也能拿到档位。
export function findEnabledFirstDepositActivity(list) {
	const activities = Array.isArray(list) ? list : []
	const typedActivities = activities.filter(isZeroActivityType)
	return typedActivities.find(hasFirstDepositParams) ||
		typedActivities[0] ||
		activities.find(hasFirstDepositParams) ||
		null
}

export function buildFirstDepositPopupTiers(activity) {
	const tiers = parseActivityParams(activity && activity.params)
		.map((item) => {
			const deposit = Number(item && item.depositAmountLimit)
			const reward = Number(item && item.rewardMoney)
			const isPercent = Number(item && item.modelType) === 2
			return {
				deposit,
				bonus: isPercent ? deposit * reward / 100 : reward
			}
		})
		.filter((item) => Number.isFinite(item.deposit) && item.deposit > 0 && Number.isFinite(item.bonus) && item.bonus >= 0)
		.sort((left, right) => left.deposit - right.deposit)

	const recommendedIndex = Math.floor(tiers.length / 2)
	return tiers.map((tier, index) => ({
		...tier,
		isRecommended: index === recommendedIndex
	}))
}

export function saveRechargePrefillAmount(amount) {
	const value = Number(amount)
	if (!Number.isFinite(value) || value <= 0) return
	uni.setStorageSync(RECHARGE_PREFILL_KEY, String(value))
}

export function consumeRechargePrefillAmount() {
	const value = Number(uni.getStorageSync(RECHARGE_PREFILL_KEY))
	uni.removeStorageSync(RECHARGE_PREFILL_KEY)
	return Number.isFinite(value) && value > 0 ? value : 0
}
