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

export function isFirstDepositActivity(activity) {
	return parseActivityParams(activity && activity.params).some((item) => (
		item && Object.prototype.hasOwnProperty.call(item, 'depositAmountLimit') &&
		Object.prototype.hasOwnProperty.call(item, 'rewardMoney') &&
		Object.prototype.hasOwnProperty.call(item, 'modelType')
	))
}

// The activity-list API contains the currently enabled activities. Validate the
// live first-deposit parameters here so PC and mobile share the same decision.
export function findEnabledFirstDepositActivity(list) {
	const activities = Array.isArray(list) ? list : []
	return activities.find((item) => Number(item && item.id) === 16 && isFirstDepositActivity(item)) ||
		activities.find(isFirstDepositActivity) ||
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
