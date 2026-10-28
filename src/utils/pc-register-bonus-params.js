export function parseRegisterBonusParams(rawParams) {
	if (!rawParams) return null
	let parsed = rawParams
	if (typeof rawParams === 'string') {
		try {
			parsed = JSON.parse(rawParams)
		} catch (error) {
			return null
		}
	}
	const params = Array.isArray(parsed) ? parsed[0] : parsed
	if (!params || typeof params !== 'object') return null

	const rewardAmount = Number(params.rewardAmount)
	const withdrawLimitOdd = Number(params.withdrawLimitOdd)

	return {
		rewardAmount: Number.isFinite(rewardAmount) && rewardAmount > 0 ? rewardAmount : 0,
		withdrawLimitOdd: Number.isFinite(withdrawLimitOdd) && withdrawLimitOdd > 0 ? withdrawLimitOdd : 0
	}
}

export function formatRegisterBonusMoney(value) {
	const num = Number(value)
	const safe = Number.isFinite(num) ? num : 0
	return '$' + safe.toLocaleString('en-US', {
		minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
		maximumFractionDigits: 2
	})
}

export function getRegisterBonusTurnover(rewardAmount, withdrawLimitOdd) {
	const reward = Number(rewardAmount) || 0
	const odd = Number(withdrawLimitOdd) || 0
	if (!reward || !odd) return 0
	return reward * odd
}
