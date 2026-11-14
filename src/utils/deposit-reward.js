import { parseActivityParams } from './activity-detail-context.js'

// 后台首充/充值活动档位字段约定（与 PC、移动端共用，勿按「是否首充」猜类型）：
//   modelType 1 = 固定值（rewardMoney 就是赠送金额）
//   modelType 2 = 百分比（rewardMoney 是比例，赠送 = 充值金额 × rewardMoney / 100）
//   termType  1 = 第 term 次充值及以上（大于等于）
//   termType  2 = 仅第 term 次充值（等于）
export const REWARD_MODEL_FIXED = 1
export const REWARD_MODEL_PERCENT = 2
export const TERM_TYPE_MIN = 1
export const TERM_TYPE_EXACT = 2

export function isPercentTier(tier) {
	if (!tier) return false
	// 归一化后的档位用 isPercent，接口原始档位用 modelType
	if (typeof tier.isPercent === 'boolean') return tier.isPercent
	return Number(tier.modelType) === REWARD_MODEL_PERCENT
}

function parseFinite(value, fallback = NaN) {
	return Number.isFinite(Number(value)) ? Number(value) : fallback
}

// 把活动 params 归一化成档位列表：{ deposit 门槛, reward 配置值, isPercent, term, termType }
export function buildRewardTiers(activity) {
	return parseActivityParams(activity && activity.params)
		.map((item) => {
			const deposit = parseFinite(item && item.depositAmountLimit, NaN)
			const reward = parseFinite(item && item.rewardMoney, NaN)
			const termType = parseFinite(item && item.termType, 0)
			const term = parseFinite(item && item.term, 0)
			return {
				deposit,
				reward,
				term,
				termType,
				isPercent: Number(item && item.modelType) === REWARD_MODEL_PERCENT,
				raw: item
			}
		})
		.filter((tier) => Number.isFinite(tier.deposit) && tier.deposit > 0 && Number.isFinite(tier.reward) && tier.reward >= 0)
		.sort((left, right) => left.deposit - right.deposit)
}

// 该档位是否适用于「下一次充值」：depositCount 是用户当前已成功充值次数
// termType 1（含未配置）= 第 term 次及以上；termType 2 = 仅第 term 次
export function isTierAvailableForUser(tier, depositCount) {
	const term = Number(tier && tier.term)
	if (!Number.isFinite(term) || term <= 0) return true
	const nextDeposit = Math.max(0, Number(depositCount) || 0) + 1
	return Number(tier && tier.termType) === TERM_TYPE_EXACT ? nextDeposit === term : nextDeposit >= term
}

// 按充值金额取档：命中 depositAmountLimit ≤ amount 的最高档（档位是「满多少」阶梯）
export function findRewardTier(tiers, amount) {
	const value = Number(amount)
	if (!Number.isFinite(value) || value <= 0) return null
	const list = Array.isArray(tiers) ? tiers : []
	let matched = null
	for (let index = 0; index < list.length; index += 1) {
		const tier = list[index]
		if (!tier || !(tier.deposit <= value)) continue
		if (!matched || tier.deposit > matched.deposit) matched = tier
	}
	return matched
}

// 该档位在指定充值金额下实际赠送的金额（百分比档按比例折算）
export function computeRewardAmount(tier, amount) {
	if (!tier) return 0
	if (isPercentTier(tier)) {
		const value = Number(amount)
		if (!Number.isFinite(value) || value <= 0) return 0
		return value * Number(tier.reward) / 100
	}
	return Number(tier.reward) || 0
}
