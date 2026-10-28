const LEVEL_TONES = ['cyan', 'purple', 'gold', 'green', 'gold', 'cyan', 'purple', 'gold']
const LEVEL_EMOJIS = ['⭐', '🛡', '👑', '🔥', '💎', '🌟', '🎯', '🏅']

export function parseNewcomerRewardParams(rawParams) {
	if (!rawParams) return []
	let parsed = rawParams
	if (typeof rawParams === 'string') {
		try {
			parsed = JSON.parse(rawParams)
		} catch (error) {
			return []
		}
	}
	if (!Array.isArray(parsed)) return []
	return parsed
		.map((item) => ({
			registerDay: Number(item && item.registerDay),
			betAmountLimit: Number(item && item.betAmountLimit) || 0,
			depositAmountLimit: Number(item && item.depositAmountLimit) || 0,
			rewardMoney: Number(item && item.rewardMoney) || 0
		}))
		.filter((item) => Number.isFinite(item.registerDay) && item.registerDay > 0)
		.sort((a, b) => a.registerDay - b.registerDay)
}

export function formatRewardMoney(value) {
	const num = Number(value)
	const safe = Number.isFinite(num) ? num : 0
	return '$' + safe.toLocaleString('en-US', {
		minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
		maximumFractionDigits: 2
	})
}

export function buildNewcomerLevelsFromParams(rawParams, translate) {
	const tiers = parseNewcomerRewardParams(rawParams)
	if (!tiers.length || typeof translate !== 'function') return []

	return tiers.map((tier, index) => {
		const day = tier.registerDay
		const reward = formatRewardMoney(tier.rewardMoney)
		const conditions = [
			{
				icon: 'calendar',
				text: translate('newcomerRewardActivity.dynamic.dayCondition', { day })
			}
		]
		if (tier.betAmountLimit > 0) {
			conditions.push({
				icon: 'bet',
				text: translate('newcomerRewardActivity.dynamic.betCondition', {
					amount: formatRewardMoney(tier.betAmountLimit)
				})
			})
		} else {
			conditions.push({
				icon: 'check',
				text: translate('newcomerRewardActivity.dynamic.noBetCondition')
			})
		}
		if (tier.depositAmountLimit > 0) {
			conditions.push({
				icon: 'coin',
				text: translate('newcomerRewardActivity.dynamic.depositCondition', {
					amount: formatRewardMoney(tier.depositAmountLimit)
				})
			})
		}

		const isFirst = index === 0
		return {
			level: `Lv.${day}`,
			name: translate('newcomerRewardActivity.dynamic.tierName', { day }),
			emoji: LEVEL_EMOJIS[index % LEVEL_EMOJIS.length],
			tone: LEVEL_TONES[index % LEVEL_TONES.length],
			reward,
			dayLabel: translate('newcomerRewardActivity.dynamic.dayLabel', { day }),
			statusReady: isFirst
				? translate('newcomerRewardActivity.dynamic.statusReadyNow')
				: translate('newcomerRewardActivity.dynamic.statusReady'),
			statusLocked: translate('newcomerRewardActivity.dynamic.statusLocked', { day }),
			summaryDay: translate('newcomerRewardActivity.dynamic.summaryDay', { day }),
			rewardNote: tier.betAmountLimit > 0
				? translate('newcomerRewardActivity.dynamic.rewardNoteWithBet')
				: translate('newcomerRewardActivity.dynamic.rewardNoteNoBet'),
			conditions
		}
	})
}

export function getNewcomerMaxReward(rawParams) {
	const tiers = parseNewcomerRewardParams(rawParams)
	if (!tiers.length) return 0
	return tiers.reduce((sum, item) => sum + (Number(item.rewardMoney) || 0), 0)
}

export function getNewcomerValidDays(rawParams) {
	const tiers = parseNewcomerRewardParams(rawParams)
	if (!tiers.length) return 0
	return tiers.reduce((max, item) => Math.max(max, Number(item.registerDay) || 0), 0)
}
