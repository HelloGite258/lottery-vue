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
			<activity-switcher class="header-switcher" :current-id="activityId" />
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
	import { navigateBackWithProgress, navigateToWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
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
					navigateToWithProgress({ url: '/recharge' })
					return
				}
				navigateToWithProgress({ url: '/auth?mode=register' })
			},
			goBack() {
				startDualPageSlide('back')
				navigateBackWithProgress({ fallbackUrl: '/promotions' })
			}
		}
	}
</script>

<style scoped>
	.first-deposit-page { min-height: var(--real-vh, 100%); background: var(--th-bg); color: var(--th-tx-strong); }
	.page-bg { position: fixed; inset: 0; pointer-events: none; background: radial-gradient(circle at 12% 0%, rgba(var(--th-accent-rgb), 0.18), transparent 30%), radial-gradient(circle at 94% 18%, rgba(var(--th-gold-rgb), 0.13), transparent 26%), linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 56%, var(--th-bg) 100%); }
	.page-header { position: fixed; top: 0; left: 0; right: 0; z-index: 30; display: flex; align-items: center; gap: 20rpx; box-sizing: border-box; height: calc(118rpx + env(safe-area-inset-top)); padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx; background: linear-gradient(180deg, rgba(var(--th-bg-rgb), .96), rgba(var(--th-bg-rgb), 0)); }
	.back-btn { display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: 72rpx; height: 72rpx; margin: 0; padding: 0; border: 1rpx solid rgba(var(--th-ink-rgb), .12); border-radius: 50%; background: rgba(var(--th-ink-rgb), .08); }
	.back-btn::after { display: none; }
	.header-copy { display: flex; flex: 1; flex-direction: column; gap: 4rpx; min-width: 0; }
	.header-title, .header-subtitle { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
	.header-title { color: rgba(var(--th-ink-rgb), .96); font-size: 34rpx; font-weight: 900; line-height: 1.15; }
	.header-subtitle { color: rgba(var(--th-tx-rgb), .52); font-size: 22rpx; font-weight: 700; line-height: 1.2; }
	.header-switcher { flex-shrink: 0; }
	.content-scroll { position: relative; z-index: 1; height: var(--real-vh, 100%); min-height: 0; }
	.page-content { box-sizing: border-box; width: 100%; max-width: 860rpx; margin: 0 auto; padding: calc(132rpx + env(safe-area-inset-top)) 24rpx 0; }
	/* 先铺不透明深底，再叠暖金 tint，避免透出页面底图导致文案发虚 */
	.hero-card {
		position: relative;
		min-height: 278rpx;
		overflow: hidden;
		padding: 32rpx 30rpx;
		border: 1rpx solid rgba(246, 217, 138, 0.42);
		border-radius: 28rpx;
		background:
			radial-gradient(circle at 82% 26%, rgba(var(--th-gold-rgb), 0.22), transparent 34%),
			linear-gradient(135deg, rgba(var(--th-gold-rgb), 0.16), rgba(8, 16, 10, 0.94) 58%, rgba(12, 20, 12, 0.96)),
			rgba(6, 14, 8, 0.96);
		box-shadow: 0 18rpx 44rpx rgba(var(--th-shadow-rgb), 0.12);
	}
	.hero-orb { position: absolute; border-radius: 50%; filter: blur(26rpx); }
	.hero-orb-one { top: -78rpx; right: -50rpx; width: 220rpx; height: 220rpx; background: rgba(var(--th-gold-rgb), .18); }
	.hero-orb-two { right: 72rpx; bottom: -78rpx; width: 150rpx; height: 150rpx; background: rgba(var(--th-gold-rgb), .12); }
	.hero-copy { position: relative; z-index: 2; width: 60%; }
	.hero-art-wrap { position: absolute; z-index: 1; top: 8rpx; right: 4rpx; width: 252rpx; height: 230rpx; }
	.hero-art { position: absolute; left: 0; bottom: 0; width: 210rpx; height: 198rpx; opacity: .96; filter: drop-shadow(0 12rpx 16rpx rgba(var(--th-shadow-rgb), .35)); }
	.eyebrow { display: flex; align-items: center; gap: 8rpx; color: #f6d98a; font-size: 26rpx; font-weight: 900; letter-spacing: 1.2rpx; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.75); }
	.hero-title { display: block; margin-top: 16rpx; color: #ffffff; font-size: 39rpx; font-weight: 900; line-height: 1.2; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85); }
	.hero-title-accent { color: #f6d98a; }
	.hero-desc { display: block; margin-top: 14rpx; color: rgba(255, 255, 255, 0.92); font-size: 21rpx; line-height: 1.45; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8); }
	.hero-bonus {
		position: absolute;
		z-index: 2;
		top: 4rpx;
		right: 2rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 78rpx;
		padding: 8rpx 12rpx 7rpx;
		border-radius: 16rpx;
		background: linear-gradient(165deg, #fff6d4 0%, #f6d27a 46%, #e0a43a 100%);
		box-shadow: 0 8rpx 16rpx rgba(42, 22, 4, 0.28), inset 0 1rpx 0 rgba(255, 255, 255, 0.85);
		transform: rotate(6deg);
	}
	.hero-bonus-label { color: #8a5314; font-size: 15rpx; font-weight: 800; letter-spacing: 0.4rpx; line-height: 1; }
	.hero-bonus-value { margin-top: 2rpx; color: #3d2408; font-size: 28rpx; font-weight: 900; line-height: 1; }
	.hero-bonus-suffix { margin-top: 1rpx; color: #8a5314; font-size: 13rpx; font-weight: 800; line-height: 1; }
	.how-card, .tiers-card, .rules-card { margin-top: 22rpx; padding: 26rpx; border: 1rpx solid rgba(var(--th-accent-rgb), .18); border-radius: 24rpx; background: var(--th-card); }
	.section-title-row { display: flex; align-items: center; gap: 10rpx; }
	.section-mark { width: 7rpx; height: 30rpx; border-radius: 999rpx; background: var(--th-gold); box-shadow: 0 0 12rpx rgba(var(--th-gold-rgb), .4); }
	.section-title { color: var(--th-tx-strong); font-size: 28rpx; font-weight: 900; }
	.steps-row { display: flex; align-items: flex-start; margin-top: 24rpx; }
	.mini-step { display: flex; flex: 1; flex-direction: column; align-items: center; text-align: center; color: rgba(var(--th-tx-rgb), .85); font-size: 19rpx; font-weight: 700; line-height: 1.35; }
	.mini-icon { display: flex; align-items: center; justify-content: center; width: 48rpx; height: 48rpx; margin-bottom: 9rpx; border-radius: 50%; color: #211707; background: linear-gradient(135deg, #ffe09a, #c8922c); font-size: 24rpx; font-weight: 900; }
	.step-line { flex: 0 0 35rpx; height: 2rpx; margin-top: 23rpx; background: linear-gradient(90deg, rgba(233, 187, 86, .76), rgba(233, 187, 86, .12)); }
	.tier-heading { justify-content: space-between; align-items: flex-start; }
	.section-note { display: block; margin-top: 5rpx; color: rgba(var(--th-tx-rgb), .7); font-size: 19rpx; font-weight: 600; }
	.tier-count { padding: 8rpx 13rpx; border-radius: 999rpx; background: rgba(var(--th-gold-rgb), .12); color: var(--th-gold); font-size: 18rpx; font-weight: 800; }
	.tier-table-head, .tier-row { display: grid; grid-template-columns: 1.06fr .92fr 1.15fr; gap: 12rpx; align-items: center; }
	/* 表头：绿色大写 + 下方分隔线（对照设计稿） */
	.tier-table-head { margin: 25rpx 8rpx 0; padding-bottom: 14rpx; border-bottom: 1rpx solid rgba(var(--th-accent-rgb), .16); color: var(--th-accent-2); font-size: 17rpx; font-weight: 900; letter-spacing: .5rpx; text-transform: uppercase; }
	.tier-row { min-height: 102rpx; margin-top: 10rpx; padding: 14rpx 14rpx; border: 1rpx solid rgba(var(--th-ink-rgb), .08); border-radius: 18rpx; background: rgba(var(--th-ink-rgb), .04); }
	.tier-row.is-recommended { border-color: rgba(var(--th-gold-rgb), .6); background: rgba(var(--th-gold-rgb), .12); }
	.tier-money, .reward-main, .reward-sub, .tier-condition text { display: block; }
	.tier-money { color: var(--th-tx-strong); font-size: 28rpx; font-weight: 900; }
	.recommended-tag { display: inline-block; margin-top: 5rpx; padding: 3rpx 8rpx; border-radius: 6rpx; color: #2a1b04; background: linear-gradient(135deg, #ffe29a, #d49a31); font-size: 14rpx; font-weight: 900; }
	.reward-main { color: var(--th-gold); font-size: 36rpx; font-weight: 900; line-height: 1; text-shadow: 0 4rpx 14rpx rgba(var(--th-gold-rgb), .24); }
	.reward-sub { margin-top: 7rpx; color: rgba(var(--th-tx-rgb), .72); font-size: 19rpx; font-weight: 800; }
	.tier-condition { color: rgba(var(--th-tx-rgb), .85); font-size: 18rpx; line-height: 1.55; font-weight: 700; }
	.tier-empty { padding: 48rpx 0 26rpx; color: rgba(var(--th-tx-rgb), .6); text-align: center; font-size: 22rpx; }
	.info-dot { display: flex; align-items: center; justify-content: center; width: 30rpx; height: 30rpx; border-radius: 50%; background: rgba(var(--th-accent-rgb), .12); }
	.rule { display: flex; align-items: flex-start; gap: 11rpx; margin-top: 18rpx; color: rgba(var(--th-tx-rgb), .88); font-size: 21rpx; font-weight: 600; line-height: 1.45; }
	.rule-dot { width: 8rpx; height: 8rpx; flex: 0 0 auto; margin-top: 10rpx; border-radius: 50%; background: rgba(var(--th-gold-rgb), .88); }
	.fd-rule-title { display: block; padding-bottom: 14rpx; border-bottom: 1rpx solid rgba(var(--th-gold-rgb), .16); color: #f6d98a; font-size: 28rpx; font-weight: 900; line-height: 1.4; }
	.fd-rule-item { display: flex; align-items: flex-start; gap: 16rpx; margin-top: 14rpx; padding: 16rpx 18rpx; box-sizing: border-box; border: 1rpx solid rgba(var(--th-gold-rgb), .14); border-radius: 16rpx; background: rgba(var(--th-gold-rgb), .05); }
	.fd-rule-no { display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: 36rpx; height: 36rpx; margin-top: 2rpx; border-radius: 10rpx; background: rgba(var(--th-gold-rgb), .16); color: #f6d98a; font-size: 20rpx; font-weight: 900; line-height: 1; }
	.fd-rule-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8rpx; }
	.fd-rule-label { color: #f6d98a; font-size: 24rpx; font-weight: 900; line-height: 1.45; }
	.fd-rule-body { display: block; color: rgba(var(--th-tx-rgb), .78); font-size: 22rpx; font-weight: 600; line-height: 1.6; }
	.fd-rule-sub { display: flex; flex-direction: column; gap: 6rpx; margin-top: 8rpx; padding-left: 16rpx; border-left: 3rpx solid rgba(var(--th-gold-rgb), .2); }
	.fd-rule-example { display: flex; flex-direction: column; gap: 6rpx; margin-top: 18rpx; padding: 14rpx 16rpx; border-radius: 12rpx; background: rgba(var(--th-gold-rgb), .08); }
	.fd-rule-note { display: flex; align-items: flex-start; gap: 12rpx; margin-top: 14rpx; color: rgba(var(--th-tx-rgb), .78); font-size: 22rpx; font-weight: 600; line-height: 1.6; }
	.fd-rule-dot { flex-shrink: 0; width: 8rpx; height: 8rpx; margin-top: 12rpx; border-radius: 50%; background: #f6d98a; }
	.bottom-pad { height: 168rpx; }
	.fixed-cta { position: fixed; z-index: 8; right: 0; bottom: 0; left: 0; display: flex; align-items: center; gap: 16rpx; padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom)); border-top: 1rpx solid rgba(var(--th-ink-rgb), .08); background: rgba(var(--th-bg-rgb), .95); box-shadow: 0 -12rpx 34rpx rgba(var(--th-shadow-rgb), .12); backdrop-filter: blur(16px); }
	.cta-copy { min-width: 0; flex: 1; }
	.cta-label, .cta-value { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
	.cta-label { color: rgba(var(--th-tx-rgb), .85); font-size: 23rpx; font-weight: 800; }
	.cta-value { margin-top: 5rpx; color: var(--th-gold); font-size: 30rpx; font-weight: 900; text-shadow: 0 3rpx 12rpx rgba(var(--th-gold-rgb), .2); }
	.cta-button { display: flex; align-items: center; justify-content: center; gap: 8rpx; min-width: 248rpx; padding: 22rpx 16rpx; border-radius: 16rpx; color: #241704; background: linear-gradient(135deg, #ffe4a0, #c98c27); box-shadow: 0 8rpx 18rpx rgba(201, 140, 39, .26); font-size: 25rpx; font-weight: 900; }
	@media screen and (min-width: 99999px) { .page-content { width: 760rpx; margin: 0 auto; } .fixed-cta { padding-left: calc(50% - 380rpx); padding-right: calc(50% - 380rpx); } }
</style>
