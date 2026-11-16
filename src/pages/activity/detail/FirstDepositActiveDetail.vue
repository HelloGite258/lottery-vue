<template>
	<view class="first-deposit-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ displayTitle }}</text>
				<text class="header-subtitle">{{ $t('firstDepositDetail.headerSubtitle') }}</text>
			</view>
			<!-- 头部活动切换暂时下线：v-if 保留组件便于恢复，不渲染也不会触发请求 -->
			<activity-switcher v-if="false" class="header-switcher" :current-id="activityId"  />
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view class="hero-card">
					<view class="hero-orb hero-orb-one"></view>
					<view class="hero-orb hero-orb-two"></view>
					<view class="hero-copy">
						<view class="eyebrow"><svg-icon name="gift" :size="28" /><text>{{ $t('firstDepositDetail.eyebrow') }}</text></view>
						<text class="hero-title">{{ $t('firstDepositDetail.heroTitleFirst') }}<br />{{ $t('firstDepositDetail.heroTitleSecond') }} <text class="hero-title-accent">{{ $t('firstDepositDetail.heroTitleHighlight') }}</text></text>
						<text class="hero-desc">{{ $t('firstDepositDetail.heroDesc') }}</text>
					</view>
					<view class="hero-art-wrap">
						<image class="hero-art" src="/static/active/activity-gift-chest-transparent.webp" mode="aspectFit"></image>
						<view class="hero-bonus">
							<text class="hero-bonus-label">{{ $t('firstDepositDetail.upTo') }}</text>
							<text class="hero-bonus-value">{{ highestReward }}</text>
							<text v-if="highestRewardLabel" class="hero-bonus-suffix">{{ highestRewardLabel }}</text>
						</view>
					</view>
				</view>

				<view class="how-card">
					<view class="section-title-row"><view class="section-mark"></view><text class="section-title">{{ $t('firstDepositDetail.howItWorks') }}</text></view>
					<view class="steps-row">
						<view class="mini-step"><view class="mini-icon">1</view><text>{{ $t('firstDepositDetail.steps.deposit') }}</text></view>
						<view class="step-line"></view>
						<view class="mini-step"><view class="mini-icon">2</view><text>{{ $t('firstDepositDetail.steps.wait') }}</text></view>
						<view class="step-line"></view>
						<view class="mini-step"><view class="mini-icon">3</view><text>{{ $t('firstDepositDetail.steps.play') }}</text></view>
					</view>
				</view>

				<view class="tiers-card">
					<view class="section-title-row tier-heading">
						<view><text class="section-title">{{ $t('firstDepositDetail.chooseBonus') }}</text><text class="section-note">{{ $t('firstDepositDetail.tierNote') }}</text></view>
						<view class="tier-count"><text>{{ $t('firstDepositDetail.optionCount', { count: tiers.length }) }}</text></view>
					</view>
					<view class="tier-table-head">
						<text>{{ $t('firstDepositDetail.columns.deposit') }}</text><text>{{ $t('firstDepositDetail.columns.bonus') }}</text><text>{{ $t('firstDepositDetail.columns.condition') }}</text>
					</view>
					<view v-for="(tier, index) in tiers" :key="tier.key" :class="['tier-row', isRecommended(index) && 'is-recommended']" @tap="selectTier(index)">
						<view class="tier-deposit"><text class="tier-money">{{ money(tier.depositAmountLimit) }}</text><text v-if="isRecommended(index)" class="recommended-tag">{{ $t('firstDepositDetail.recommended') }}</text></view>
						<view class="tier-reward"><text class="reward-main">{{ rewardDisplay(tier) }}</text><text class="reward-sub">{{ rewardDescription(tier, index) }}</text></view>
						<view class="tier-condition"><text>{{ termLabel(tier) }}</text><text>{{ wagerLabel(tier) }}</text></view>
					</view>
					<view v-if="tiers.length === 0" class="tier-empty"><text>{{ $t('firstDepositDetail.empty') }}</text></view>
				</view>

				<view class="rules-card">
					<text class="fd-rule-title">{{ $t('firstDepositDetail.claimRulesTitle') }}</text>
					<view v-for="(item, index) in claimRuleLines" :key="'claim-' + index" class="fd-rule-item">
						<text class="fd-rule-no">{{ index + 1 }}</text>
						<view class="fd-rule-main">
							<text class="fd-rule-label">{{ item.title }}</text>
							<text v-if="item.body" class="fd-rule-body">{{ item.body }}</text>
							<view v-for="(sub, subIndex) in item.subs" :key="'sub-' + subIndex" class="fd-rule-sub">
								<text class="fd-rule-label">{{ sub.title }}</text>
								<text class="fd-rule-body">{{ sub.body }}</text>
							</view>
						</view>
					</view>
					<view class="fd-rule-example">
						<text class="fd-rule-label">{{ $t('firstDepositDetail.exampleTitle') }}</text>
						<text class="fd-rule-body">{{ exampleBody }}</text>
					</view>
				</view>

				<view class="rules-card">
					<text class="fd-rule-title">{{ $t('firstDepositDetail.importantInfo') }}</text>
					<view v-for="(note, index) in importantNotes" :key="'note-' + index" class="fd-rule-note">
						<view class="fd-rule-dot"></view>
						<text>{{ note }}</text>
					</view>
				</view>
				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<view class="fixed-cta">
			<view class="cta-copy"><text class="cta-label">{{ ctaLabel }}</text><text class="cta-value">{{ ctaValue }}</text></view>
			<view class="cta-button" @tap="goRecharge"><text>{{ $t('firstDepositDetail.depositNow') }}</text><uni-icons type="right" size="16" color="#241704"></uni-icons></view>
		</view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { getGiftList } from '@/api/promotions.js'
	import { getAuthSession } from '@/utils/auth-storage.js'
	import { navigateToWithProgress, reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
	import { openRecharge } from '@/utils/recharge-sheet.js'
	import { getActivityDetailContext, isFirstDepositActivity, parseActivityParams, saveRechargePrefillAmount } from '@/utils/activity-detail-context.js'

	export default {
		name: 'FirstDepositActiveDetail',
		components: { ActivitySwitcher },
		data() {
			return { activityId: '', activityTitle: '', tiers: [], selectedIndex: 0 }
		},
		computed: {
			displayTitle() { return this.$t('firstDepositDetail.title') },
			selectedTier() { return this.tiers[this.selectedIndex] || this.tiers[0] || null },
			// 打码倍数：读接口配置的 betAmountLimit（每个档位一个），没配或 ≤0 视为无打码要求
			wagerOdd() {
				const odd = Number(this.selectedTier && this.selectedTier.betAmountLimit)
				return Number.isFinite(odd) && odd > 0 ? odd : 0
			},
			highestTier() { return this.tiers[this.tiers.length - 1] || null },
			highestReward() { return this.highestTier ? this.rewardDisplay(this.highestTier) : this.$t('firstDepositDetail.bonus') },
			highestRewardLabel() { return this.highestTier && Number(this.highestTier.modelType) === 2 ? this.$t('firstDepositDetail.extra') : '' },
			ctaLabel() { return this.selectedTier ? this.$t('firstDepositDetail.ctaTryDeposit', { amount: this.money(this.selectedTier.depositAmountLimit) }) : this.$t('firstDepositDetail.ctaStart') },
			ctaValue() {
				if (!this.selectedTier) return this.$t('firstDepositDetail.ctaViewPromotion')
				if (Number(this.selectedTier.modelType) === 2) return this.$t('firstDepositDetail.ctaPercentReward', { rate: this.rewardDisplay(this.selectedTier), amount: this.money(this.rewardAtDeposit(this.selectedTier)) })
				return this.$t('firstDepositDetail.ctaFixedReward', { amount: this.rewardDisplay(this.selectedTier) })
			},
			claimRuleLines() {
				const sample = 100
				const principalOdd = 1
				// 赠金部分打码倍数 = 接口配置的 betAmountLimit（随所选档位变化）
				const bonusOdd = this.wagerOdd
				const bonusBody = bonusOdd > 0
					? this.$t('firstDepositDetail.bonusBody', {
						odd: bonusOdd,
						amount: this.money(sample),
						turnover: this.money(sample * bonusOdd)
					})
					: this.$t('firstDepositDetail.noWager')
				return [
					{
						title: this.$t('firstDepositDetail.claim1Title'),
						body: this.$t('firstDepositDetail.claim1Body')
					},
					{
						title: this.$t('firstDepositDetail.claim2Title'),
						body: this.$t('firstDepositDetail.claim2Body')
					},
					{
						title: this.$t('firstDepositDetail.claim3Title'),
						subs: [
							{
								title: this.$t('firstDepositDetail.principalTitle'),
								body: this.$t('firstDepositDetail.principalBody', {
									odd: principalOdd,
									amount: this.money(sample),
									turnover: this.money(sample * principalOdd)
								})
							},
							{
								title: this.$t('firstDepositDetail.bonusTitle'),
								body: bonusBody
							},
							{
								title: this.$t('firstDepositDetail.totalTitle'),
								body: this.$t('firstDepositDetail.totalBody')
							}
						]
					}
				]
			},
			exampleBody() {
				const tier = this.selectedTier
				const principalOdd = 1
				const bonusOdd = this.wagerOdd
				// 示例金额按所选档位走接口配置：充值 = depositAmountLimit，获赠 = 按该档位奖励规则折算
				const deposit = tier ? (Number(tier.depositAmountLimit) || 1000) : 1000
				const bonus = tier ? (this.rewardAtDeposit(tier) || 250) : 250
				const principalTurnover = deposit * principalOdd
				const bonusTurnover = bonus * bonusOdd
				if (bonusOdd <= 0) {
					return this.$t('firstDepositDetail.exampleBodyNoBonus', {
						deposit: this.money(deposit),
						principalOdd,
						principalTurnover: this.plain(principalTurnover)
					})
				}
				return this.$t('firstDepositDetail.exampleBody', {
					deposit: this.money(deposit),
					bonus: this.money(bonus),
					principalOdd,
					bonusOdd,
					principalTurnover: this.plain(principalTurnover),
					bonusTurnover: this.plain(bonusTurnover),
					total: this.money(principalTurnover + bonusTurnover)
				})
			},
			importantNotes() {
				return [
					this.$t('firstDepositDetail.note1'),
					this.$t('firstDepositDetail.note2'),
					this.$t('firstDepositDetail.note3', { days: 7 })
				]
			}
		},
		created() {
			this.bootFirstDeposit()
		},
		onLoad() {
			this.bootFirstDeposit()
		},
		methods: {
			bootFirstDeposit() {
				const context = getActivityDetailContext('first-deposit')
				if (context) this.applyActivity(context)
				if (!this.tiers.length) this.loadActivity()
			},
			loadActivity() {
				getGiftList().then((data) => {
					const list = this.extractList(data)
					const target = list.find(isFirstDepositActivity)
					if (target) this.applyActivity(target)
				}).catch(() => {})
			},
			extractList(data) {
				if (Array.isArray(data)) return data
				if (data && Array.isArray(data.data)) return data.data
				if (data && Array.isArray(data.records)) return data.records
				if (data && Array.isArray(data.list)) return data.list
				if (data && data.page && Array.isArray(data.page.records)) return data.page.records
				return []
			},
			applyActivity(activity) {
				this.activityId = activity.id || ''
				this.activityTitle = activity.title || ''
				this.tiers = parseActivityParams(activity.params)
					.filter((item) => item && Number(item.depositAmountLimit) > 0 && Number(item.rewardMoney) >= 0)
					.map((item, index) => ({ ...item, key: `${item.depositAmountLimit}-${item.rewardMoney}-${index}` }))
					.sort((left, right) => Number(left.depositAmountLimit) - Number(right.depositAmountLimit))
				this.selectedIndex = this.recommendedIndex()
			},
			selectTier(index) { this.selectedIndex = index },
			recommendedIndex() { return this.tiers.length ? Math.floor((this.tiers.length - 1) / 2) : 0 },
			isRecommended(index) { return index === this.recommendedIndex() },
			rewardDisplay(tier) {
				if (Number(tier.modelType) === 2) return `${this.cleanNumber(tier.rewardMoney)}%`
				return this.money(tier.rewardMoney)
			},
			rewardDescription(tier, index) {
				if (Number(tier.modelType) === 2) return this.$t('firstDepositDetail.rewardRange', { range: this.rewardRange(tier, index) })
				return this.$t('firstDepositDetail.fixedBonus')
			},
			rewardRange(tier, index) {
				const rate = Number(tier.rewardMoney) / 100
				const minimum = Number(tier.depositAmountLimit) * rate
				const nextTier = this.tiers[index + 1]
				if (!nextTier) return this.$t('firstDepositDetail.rewardToMax', { minimum: this.money(minimum) })
				const maximum = Math.max(minimum, (Number(nextTier.depositAmountLimit) - 0.01) * rate)
				return `${this.money(minimum)} ~ ${this.money(maximum)}`
			},
			rewardAtDeposit(tier) {
				if (Number(tier.modelType) !== 2) return Number(tier.rewardMoney)
				return Number(tier.depositAmountLimit) * Number(tier.rewardMoney) / 100
			},
			termLabel(tier) {
				const term = Number(tier.term)
				if (!term) return this.$t('firstDepositDetail.unlimited')
				// termType 2 = 仅第 term 次充值（等于）；termType 1 = 第 term 次及以上（大于等于）
				return Number(tier.termType) === 2 ? this.$t('firstDepositDetail.exactDeposit', { term }) : this.$t('firstDepositDetail.minimumDeposit', { term })
			},
			wagerLabel(tier) {
				const multiplier = Number(tier.betAmountLimit)
				return multiplier > 0 ? this.$t('firstDepositDetail.wager', { multiplier: this.cleanNumber(multiplier) }) : this.$t('firstDepositDetail.noWager')
			},
			money(value) { return '$' + this.plain(value) },
			plain(value) { return this.cleanNumber(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) },
			cleanNumber(value) { const number = Number(value); return Number.isFinite(number) ? number : 0 },
			goRecharge() {
				const session = getAuthSession()
				if (session && session.token) {
					if (this.selectedTier) saveRechargePrefillAmount(this.selectedTier.depositAmountLimit)
					openRecharge()
					return
				}
				navigateToWithProgress({ url: '/auth?mode=register' })
			},
			goBack() {
				startDualPageSlide('back')
				reLaunchWithProgress({ url: '/home' })
			}
		}
	}
</script>

<style scoped>
	/* 首充详情：与首页 / 其它活动详情统一——近黑底 + 深灰面 + 灰白文字，
	   金色只用于金额与主按钮，不做金框、发光、光球、渐变描边 */
	.first-deposit-page {
		position: relative;
		min-height: var(--real-vh, 100%);
		background: #0A0A0B;
		color: #E8E8EB;
		--th-bg: #0A0A0B;
		--th-bg-top: #131316;
		--th-bg-rgb: 10, 10, 11;
		--th-panel-rgb: 21, 21, 24;
		--th-tx-rgb: 232, 232, 235;
		--th-tx: #E8E8EB;
		--th-tx-strong: #F2F2F4;
		--th-gold-rgb: 212, 180, 117;
		--th-gold: #D4B475;
		--th-accent-rgb: 212, 180, 117;
		--th-accent: #D4B475;
		--th-accent-2: #8E8E93;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		pointer-events: none;
		background:
			radial-gradient(circle at 50% 0%, rgba(212, 180, 117, 0.07) 0%, transparent 42%),
			linear-gradient(180deg, #131316 0%, #0A0A0B 32%);
	}

	.page-header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		height: calc(118rpx + env(safe-area-inset-top));
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
		background: linear-gradient(180deg, rgba(10, 10, 11, 0.94), rgba(10, 10, 11, 0.55));
		backdrop-filter: blur(14px);
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		margin: 0;
		padding: 0;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.06);
	}

	.back-btn::after {
		display: none;
	}

	.header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.header-title,
	.header-subtitle {
		display: block;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.header-title {
		color: #E8E8EB;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1.15;
	}

	.header-subtitle {
		color: rgba(232, 232, 235, 0.55);
		font-size: 22rpx;
		font-weight: 400;
		line-height: 1.2;
	}

	.header-switcher {
		flex-shrink: 0;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: var(--real-vh, 100%);
		min-height: 0;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(132rpx + env(safe-area-inset-top)) 24rpx 0;
	}

	/* ── 英雄卡：深灰面 + 一行细金标，没有光球和彩色渐变 ── */
	.hero-card {
		position: relative;
		overflow: hidden;
		padding: 32rpx 30rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 16px;
		background: linear-gradient(180deg, #17171A 0%, #121214 100%);
	}

	.hero-orb {
		display: none;
	}

	.hero-copy {
		position: relative;
		z-index: 2;
		width: 58%;
	}

	.hero-art-wrap {
		position: absolute;
		z-index: 1;
		top: 12rpx;
		right: 6rpx;
		width: 250rpx;
		height: 226rpx;
	}

	.hero-art {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 200rpx;
		height: 188rpx;
		opacity: 0.95;
	}

	.eyebrow {
		display: flex;
		align-items: center;
		gap: 8rpx;
		color: rgba(212, 180, 117, 0.9);
		font-size: 24rpx;
		font-weight: 600;
		letter-spacing: 0.5rpx;
	}

	.hero-title {
		display: block;
		margin-top: 16rpx;
		color: #F2F2F4;
		font-size: 38rpx;
		font-weight: 700;
		line-height: 1.25;
	}

	.hero-title-accent {
		color: #D4B475;
	}

	.hero-desc {
		display: block;
		margin-top: 14rpx;
		color: rgba(232, 232, 235, 0.62);
		font-size: 22rpx;
		line-height: 1.5;
	}

	.hero-bonus {
		position: absolute;
		z-index: 2;
		top: 6rpx;
		right: 2rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 84rpx;
		padding: 8rpx 12rpx;
		border-radius: 12rpx;
		background: rgba(212, 180, 117, 0.14);
	}

	.hero-bonus-label {
		color: rgba(232, 232, 235, 0.6);
		font-size: 20rpx;
		font-weight: 500;
		line-height: 1;
	}

	.hero-bonus-value {
		margin-top: 4rpx;
		color: #E5CFA4;
		font-size: 28rpx;
		font-weight: 700;
		line-height: 1;
	}

	.hero-bonus-suffix {
		margin-top: 2rpx;
		color: rgba(232, 232, 235, 0.5);
		font-size: 18rpx;
		font-weight: 500;
		line-height: 1;
	}

	/* ── 通用卡片 ── */
	.how-card,
	.tiers-card,
	.rules-card {
		margin-top: 22rpx;
		padding: 26rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 16px;
		background: linear-gradient(180deg, #17171A 0%, #121214 100%);
	}

	.section-title-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.section-mark {
		width: 4rpx;
		height: 26rpx;
		border-radius: 999rpx;
		background: rgba(212, 180, 117, 0.7);
	}

	.section-title {
		color: #E8E8EB;
		font-size: 28rpx;
		font-weight: 600;
	}

	.steps-row {
		display: flex;
		align-items: flex-start;
		margin-top: 24rpx;
	}

	.mini-step {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		text-align: center;
		color: rgba(232, 232, 235, 0.62);
		font-size: 21rpx;
		font-weight: 400;
		line-height: 1.4;
	}

	.mini-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
		margin-bottom: 10rpx;
		border-radius: 50%;
		color: rgba(212, 180, 117, 0.95);
		background: rgba(255, 255, 255, 0.06);
		font-size: 22rpx;
		font-weight: 600;
	}

	.step-line {
		flex: 0 0 35rpx;
		height: 1rpx;
		margin-top: 22rpx;
		background: rgba(255, 255, 255, 0.08);
	}

	.tier-heading {
		justify-content: space-between;
		align-items: flex-start;
	}

	.section-note {
		display: block;
		margin-top: 6rpx;
		color: rgba(232, 232, 235, 0.5);
		font-size: 20rpx;
		font-weight: 400;
	}

	.tier-count {
		padding: 6rpx 14rpx;
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.05);
		color: rgba(232, 232, 235, 0.6);
		font-size: 20rpx;
		font-weight: 500;
	}

	.tier-table-head,
	.tier-row {
		display: grid;
		grid-template-columns: 1.06fr .92fr 1.15fr;
		gap: 12rpx;
		align-items: center;
	}

	.tier-table-head {
		margin: 25rpx 8rpx 0;
		padding-bottom: 14rpx;
		border-bottom: 1rpx solid rgba(255, 255, 255, 0.06);
		color: rgba(232, 232, 235, 0.42);
		font-size: 20rpx;
		font-weight: 500;
		letter-spacing: 0.5rpx;
		text-transform: uppercase;
	}

	.tier-row {
		min-height: 102rpx;
		margin-top: 10rpx;
		padding: 14rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.05);
		border-radius: 12rpx;
		background: rgba(255, 255, 255, 0.03);
	}

	.tier-row.is-recommended {
		border-color: rgba(212, 180, 117, 0.32);
		background: rgba(212, 180, 117, 0.06);
	}

	.tier-money,
	.reward-main,
	.reward-sub,
	.tier-condition text {
		display: block;
	}

	.tier-money {
		color: #E8E8EB;
		font-size: 28rpx;
		font-weight: 600;
	}

	.recommended-tag {
		display: inline-block;
		margin-top: 6rpx;
		padding: 3rpx 8rpx;
		border-radius: 6rpx;
		color: #E5CFA4;
		background: rgba(212, 180, 117, 0.16);
		font-size: 18rpx;
		font-weight: 500;
	}

	.reward-main {
		color: #D4B475;
		font-size: 34rpx;
		font-weight: 700;
		line-height: 1;
	}

	.reward-sub {
		margin-top: 8rpx;
		color: rgba(232, 232, 235, 0.55);
		font-size: 20rpx;
		font-weight: 400;
	}

	.tier-condition {
		color: rgba(232, 232, 235, 0.7);
		font-size: 20rpx;
		line-height: 1.55;
		font-weight: 400;
	}

	.tier-empty {
		padding: 48rpx 0 26rpx;
		color: rgba(232, 232, 235, 0.5);
		text-align: center;
		font-size: 22rpx;
	}

	/* ── 规则 ── */
	.fd-rule-title {
		display: block;
		padding-bottom: 14rpx;
		border-bottom: 1rpx solid rgba(255, 255, 255, 0.06);
		color: #E8E8EB;
		font-size: 28rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	.fd-rule-item {
		display: flex;
		align-items: flex-start;
		gap: 16rpx;
		margin-top: 14rpx;
		padding: 16rpx 18rpx;
		box-sizing: border-box;
		border-radius: 12rpx;
		background: rgba(255, 255, 255, 0.03);
	}

	.fd-rule-no {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 34rpx;
		height: 34rpx;
		margin-top: 2rpx;
		border-radius: 8rpx;
		background: rgba(255, 255, 255, 0.07);
		color: rgba(232, 232, 235, 0.72);
		font-size: 21rpx;
		font-weight: 600;
		line-height: 1;
	}

	.fd-rule-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.fd-rule-label {
		color: rgba(232, 232, 235, 0.86);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.45;
	}

	.fd-rule-body {
		display: block;
		color: rgba(232, 232, 235, 0.68);
		font-size: 23rpx;
		font-weight: 400;
		line-height: 1.65;
	}

	.fd-rule-sub {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		margin-top: 8rpx;
		padding-left: 16rpx;
		border-left: 2rpx solid rgba(255, 255, 255, 0.08);
	}

	.fd-rule-example {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		margin-top: 18rpx;
		padding: 14rpx 16rpx;
		border-radius: 12rpx;
		background: rgba(255, 255, 255, 0.03);
	}

	.fd-rule-note {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		margin-top: 14rpx;
		color: rgba(232, 232, 235, 0.68);
		font-size: 23rpx;
		font-weight: 400;
		line-height: 1.65;
	}

	.fd-rule-dot {
		flex-shrink: 0;
		width: 6rpx;
		height: 6rpx;
		margin-top: 14rpx;
		border-radius: 50%;
		background: rgba(232, 232, 235, 0.32);
	}

	.bottom-pad {
		height: 168rpx;
	}

	/* ── 底部固定条 ── */
	.fixed-cta {
		position: fixed;
		z-index: 8;
		right: 0;
		bottom: 0;
		left: 0;
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid rgba(255, 255, 255, 0.06);
		background: rgba(10, 10, 11, 0.94);
		backdrop-filter: blur(16px);
	}

	.cta-copy {
		min-width: 0;
		flex: 1;
	}

	.cta-label,
	.cta-value {
		display: block;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.cta-label {
		color: rgba(232, 232, 235, 0.6);
		font-size: 22rpx;
		font-weight: 400;
	}

	.cta-value {
		margin-top: 6rpx;
		color: rgba(232, 232, 235, 0.9);
		font-size: 28rpx;
		font-weight: 600;
	}

	.cta-button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-width: 236rpx;
		padding: 22rpx 16rpx;
		border-radius: 12rpx;
		color: #1F1706;
		background: linear-gradient(180deg, #E3C896 0%, #D4B475 100%);
		font-size: 26rpx;
		font-weight: 700;
	}

	@media screen and (min-width: 99999px) {
		.page-content { width: 760rpx; margin: 0 auto; }
		.fixed-cta { padding-left: calc(50% - 380rpx); padding-right: calc(50% - 380rpx); }
	}
</style>
