/* 首充「领取与提现规则」文案装配。
   活动详情页（FirstDepositActiveDetail.vue）与首充弹窗的规则面板共用这一份口径，
   避免两边各写一份、改一处忘一处：
   - 本金侧固定 1 倍有效投注；
   - 赠金侧取所选档位接口配置的 betAmountLimit，没配或 ≤0 时改成「无打码要求」；
   - 示例金额跟随所选档位（充值额取 depositAmountLimit，赠金按 modelType 折算）。 */

const SAMPLE_AMOUNT = 100
const PRINCIPAL_ODD = 1
/* 没有拿到档位时的兜底示例金额，与详情页保持一致 */
const FALLBACK_DEPOSIT = 1000

function cleanNumber(value) {
	const number = Number(value)
	return Number.isFinite(number) ? number : 0
}

export function money(value) {
	return '$' + cleanNumber(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

function plain(value) {
	return cleanNumber(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

/* 赠金打码倍数：接口每个档位一个 betAmountLimit */
export function getWagerOdd(tier) {
	const odd = Number(tier && tier.betAmountLimit)
	return Number.isFinite(odd) && odd > 0 ? odd : 0
}

function tierDeposit(tier) {
	if (!tier) return FALLBACK_DEPOSIT
	const value = tier.depositAmountLimit != null ? tier.depositAmountLimit : tier.deposit
	return Number(value) || FALLBACK_DEPOSIT
}

/* 该档位的赠金（modelType 2 = 百分比，其余为固定额） */
function tierBonus(tier) {
	if (!tier) return 250
	if (Number(tier.modelType) === 2) {
		return tierDeposit(tier) * Number(tier.rewardMoney || 0) / 100
	}
	if (tier.rewardMoney != null) return Number(tier.rewardMoney) || 0
	return Number(tier.bonus) || 0
}

/* 1/2/3 条主规则（第 3 条带三个子块） */
export function buildClaimRules(t, tier) {
	const sample = SAMPLE_AMOUNT
	const bonusOdd = getWagerOdd(tier)
	const bonusBody = bonusOdd > 0
		? t('firstDepositDetail.bonusBody', {
			odd: bonusOdd,
			amount: money(sample),
			turnover: money(sample * bonusOdd)
		})
		: t('firstDepositDetail.noWager')
	return [
		{
			title: t('firstDepositDetail.claim1Title'),
			body: t('firstDepositDetail.claim1Body'),
			subs: []
		},
		{
			title: t('firstDepositDetail.claim2Title'),
			body: t('firstDepositDetail.claim2Body'),
			subs: []
		},
		{
			title: t('firstDepositDetail.claim3Title'),
			body: '',
			subs: [
				{
					title: t('firstDepositDetail.principalTitle'),
					body: t('firstDepositDetail.principalBody', {
						odd: PRINCIPAL_ODD,
						amount: money(sample),
						turnover: money(sample * PRINCIPAL_ODD)
					})
				},
				{
					title: t('firstDepositDetail.bonusTitle'),
					body: bonusBody
				},
				{
					title: t('firstDepositDetail.totalTitle'),
					body: t('firstDepositDetail.totalBody')
				}
			]
		}
	]
}

/* 示例段落：金额、倍数全部按当前所选档位算 */
export function buildExampleBody(t, tier) {
	const principalOdd = PRINCIPAL_ODD
	const bonusOdd = getWagerOdd(tier)
	const deposit = tierDeposit(tier)
	const bonus = tierBonus(tier)
	const principalTurnover = deposit * principalOdd
	const bonusTurnover = bonus * bonusOdd
	if (bonusOdd <= 0) {
		return t('firstDepositDetail.exampleBodyNoBonus', {
			deposit: money(deposit),
			principalOdd,
			principalTurnover: plain(principalTurnover)
		})
	}
	return t('firstDepositDetail.exampleBody', {
		deposit: money(deposit),
		bonus: money(bonus),
		principalOdd,
		bonusOdd,
		principalTurnover: plain(principalTurnover),
		bonusTurnover: plain(bonusTurnover),
		total: money(principalTurnover + bonusTurnover)
	})
}

/* 「重要提示」三条 */
export function buildImportantNotes(t) {
	return [
		t('firstDepositDetail.note1'),
		t('firstDepositDetail.note2'),
		t('firstDepositDetail.note3', { days: 7 })
	]
}
