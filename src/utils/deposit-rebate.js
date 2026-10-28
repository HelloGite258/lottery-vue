import { buildDepositQuickAmounts } from '@/utils/wallet-channels.js'

export const DEPOSIT_REBATE_GIFT_ID = 2

export function normalizeDepositRebateConfig(raw) {
	const list = Array.isArray(raw) ? raw : (raw ? [raw] : [])
	const config = list[0] || {}
	const tiers = (Array.isArray(config.paramConfigDtoList) ? config.paramConfigDtoList : [])
		.map((item) => ({
			depositAmountLimit: Number(item.depositAmountLimit) || 0,
			betAmountLimit: Number(item.betAmountLimit) || 0,
			rewardRate: Number(item.rewardRate) || 0
		}))
		.filter((item) => item.depositAmountLimit > 0 && item.rewardRate > 0)
		.sort((a, b) => a.depositAmountLimit - b.depositAmountLimit)

	return {
		rewardLimit: config.rewardLimit === true,
		maxRewardAmount: Number(config.maxRewardAmount) || 0,
		tiers
	}
}

export function parseDepositRebateGiftParams(rawParams) {
	if (rawParams == null || rawParams === '') return null
	let parsed = rawParams
	if (typeof rawParams === 'string') {
		try {
			parsed = JSON.parse(rawParams)
		} catch (error) {
			return null
		}
	}
	const config = normalizeDepositRebateConfig(parsed)
	return config.tiers.length ? config : null
}

export function getDepositRebateRateRange(config) {
	if (!config || !Array.isArray(config.tiers) || !config.tiers.length) {
		return { min: 0, max: 0 }
	}
	const rates = config.tiers
		.map((item) => Number(item.rewardRate) || 0)
		.filter((rate) => rate > 0)
	if (!rates.length) return { min: 0, max: 0 }
	return {
		min: Math.min(...rates),
		max: Math.max(...rates)
	}
}

export function formatDepositRebateRateRange(config) {
	const { min, max } = getDepositRebateRateRange(config)
	if (!min) return ''
	if (min === max) return `${min}%`
	return `${min}%~${max}%`
}

export function formatDepositRebateMaxReward(amount) {
	const num = Number(amount) || 0
	if (!num) return '$0'
	return '$' + num.toLocaleString('en-US', {
		minimumFractionDigits: num % 1 === 0 ? 0 : 2,
		maximumFractionDigits: 2
	})
}

export function getDepositRebateRate(amount, config) {
	if (!config || !config.tiers || !config.tiers.length) return 0
	const value = Number(amount) || 0
	if (value <= 0) return 0
	let matched = 0
	config.tiers.forEach((tier) => {
		if (value >= tier.depositAmountLimit) {
			matched = tier.rewardRate
		}
	})
	return matched
}

export function calcDepositRebateAmount(amount, config) {
	const rate = getDepositRebateRate(amount, config)
	if (rate <= 0) return 0
	let bonus = (Number(amount) || 0) * rate / 100
	if (config.rewardLimit && config.maxRewardAmount > 0) {
		bonus = Math.min(bonus, config.maxRewardAmount)
	}
	return bonus
}

export function buildDepositQuickAmountsWithRebate(baseConfig = {}, rebateConfig = null) {
	const base = buildDepositQuickAmounts(baseConfig)
	if (!rebateConfig || !rebateConfig.tiers || !rebateConfig.tiers.length) {
		return base
	}
	return base.map((item) => ({
		...item,
		reward: getDepositRebateRate(item.amount, rebateConfig)
	}))
}
