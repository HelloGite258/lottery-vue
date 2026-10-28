export const DEPOSIT_QUICK_AMOUNTS = [100, 200, 500, 1000, 2000]

export function parseNumberList(value) {
	if (Array.isArray(value)) return value.map(Number).filter(Number.isFinite)
	if (value == null || value === '') return []
	if (typeof value === 'number') return [value]
	const text = String(value).trim()
	if (!text) return []
	try {
		const parsed = JSON.parse(text)
		if (Array.isArray(parsed)) return parsed.map(Number).filter(Number.isFinite)
	} catch (error) {}
	return text.split(/[,，\s|/]+/).map(Number).filter(Number.isFinite)
}

export function buildDepositQuickAmounts(baseConfig = {}) {
	const amounts = parseNumberList(baseConfig.add_list)
	const rewards = parseNumberList(baseConfig.add_reward_list)
	return amounts
		.filter((amount) => amount > 0)
		.map((amount, index) => ({
			key: `${amount}-${index}`,
			amount,
			reward: Number(rewards[index] || 0)
		}))
}

export const DEFAULT_MIN_DEPOSIT_AMOUNT = 20
export const DEFAULT_MAX_DEPOSIT_AMOUNT = 50000

function parsePositiveNumber(value) {
	const num = Number(value)
	return Number.isFinite(num) && num > 0 ? num : null
}

function pickDepositLimitValue(baseConfig, keys) {
	for (let index = 0; index < keys.length; index += 1) {
		const parsed = parsePositiveNumber(baseConfig[keys[index]])
		if (parsed != null) return parsed
	}
	return null
}

export function getDepositLimits(baseConfig = {}) {
	const quickAmounts = parseNumberList(baseConfig.add_list).filter((amount) => amount > 0)
	const minFromConfig = pickDepositLimitValue(baseConfig, [
		'add_min_money',
		'add_min_amount',
		'add_min',
		'min_add_money',
		'min_add_amount',
		'min_add'
	])
	const maxFromConfig = pickDepositLimitValue(baseConfig, [
		'add_max_money',
		'add_max_amount',
		'add_max',
		'max_add_money',
		'max_add_amount',
		'max_add'
	])

	const min = minFromConfig != null
		? minFromConfig
		: (quickAmounts.length ? Math.min(...quickAmounts) : DEFAULT_MIN_DEPOSIT_AMOUNT)
	const max = maxFromConfig != null
		? maxFromConfig
		: DEFAULT_MAX_DEPOSIT_AMOUNT

	return {
		min,
		max: max >= min ? max : DEFAULT_MAX_DEPOSIT_AMOUNT
	}
}

export const MIN_WITHDRAW_AMOUNT = 50
export const DEFAULT_MIN_WITHDRAW_AMOUNT = MIN_WITHDRAW_AMOUNT
export const DEFAULT_MAX_WITHDRAW_AMOUNT = 50000

export function getWithdrawLimits(baseConfig = {}) {
	const minFromConfig = pickDepositLimitValue(baseConfig, ['min_take'])
	const maxFromConfig = pickDepositLimitValue(baseConfig, ['max_take'])

	const min = minFromConfig != null ? minFromConfig : DEFAULT_MIN_WITHDRAW_AMOUNT
	const max = maxFromConfig != null ? maxFromConfig : DEFAULT_MAX_WITHDRAW_AMOUNT

	return {
		min,
		max: max >= min ? max : DEFAULT_MAX_WITHDRAW_AMOUNT
	}
}

export const MIN_DEPOSIT_AMOUNT = DEFAULT_MIN_DEPOSIT_AMOUNT

export const WITHDRAW_QUICK_RATIOS = [
	{ key: '25', ratio: 0.25 },
	{ key: '50', ratio: 0.5 },
	{ key: '75', ratio: 0.75 },
	{ key: 'all', ratio: 1 }
]

export const DEPOSIT_CHANNEL_TONES = ['green', 'blue', 'gold', 'purple']
export const DEPOSIT_CHANNEL_ICONS = ['wallet', 'upload', 'home', 'shop']
