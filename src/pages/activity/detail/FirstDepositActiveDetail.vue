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
					<view v-for="(tier, index) in tiers" :key="tier.key" :class="['tier-row', isRecommended(index) && 'is-recommended', selectedIndex === index && 'is-selected']" @tap="selectTier(index)">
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
			<view class="cta-button" @tap="goRecharge"><text>{{ $t('firstDepositDetail.depositNow') }}</text><uni-icons type="right" size="16" color="#0A121E"></uni-icons></view>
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
	/* 首充详情视觉基线（2026-11 改版，解决「整页黑灰、太单调」）：
	   ① 背景不再是死黑，而是近黑 + 四处极淡暖光落点；
	   ② 卡片分三层明度：英雄卡「暖棕金面」当主角 → 流程/档位卡中性提亮 → 规则卡压暗下沉；
	   ③ 金色从「只染文字」升级为氛围色：金边、顶部金线、卡脚金线、金色小徽章、微光；
	   仍不做流光动画、不做满屏亮金描边，保持深色高级感。 */
	.first-deposit-page {
		position: relative;
		min-height: var(--real-vh, 100%);
		background: #080B14;
		color: #E8E8EB;
		--th-bg: #080B14;
		--th-bg-top: #131316;
		--th-bg-rgb: 10, 10, 11;
		--th-panel-rgb: 21, 21, 24;
		--th-tx-rgb: 232, 232, 235;
		--th-tx: #E8E8EB;
		--th-tx-strong: #F2F2F4;
		--th-gold-rgb: 122, 172, 207;
		--th-gold: #7AACCF;
		--th-accent-rgb: 122, 172, 207;
		--th-accent: #7AACCF;
		--th-accent-2: #8E8E93;
	}

	/* 背景：三处极淡暖光落点（顶部香槟主光 / 右侧琥珀副光 / 底部收敛），
	   让整页黑底不再是「一块死黑」，仍不抢卡片内容 */
	.page-bg {
		position: fixed;
		inset: 0;
		pointer-events: none;
		background:
			radial-gradient(120% 52% at 50% -6%, rgba(116, 204, 221, 0.17) 0%, rgba(122, 172, 207, 0.05) 38%, transparent 68%),
			radial-gradient(70% 34% at 96% 18%, rgba(80, 144, 190, 0.11) 0%, transparent 72%),
			radial-gradient(90% 40% at 4% 62%, rgba(67, 118, 155, 0.07) 0%, transparent 74%),
			radial-gradient(110% 34% at 50% 104%, rgba(84, 142, 184, 0.08) 0%, transparent 70%),
			linear-gradient(180deg, #16141A 0%, #0C0B0C 34%, #080B14 100%);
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
		background: linear-gradient(180deg, rgba(16, 16, 17, 0.95), rgba(10, 10, 11, 0.52));
		backdrop-filter: blur(14px);
		box-shadow: 0 1rpx 0 rgba(116, 204, 221, 0.1);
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

	/* ── 英雄卡：整页唯一「暖面」——深棕金渐变 + 金色细描边 + 角部光晕，
	    与下面三张冷灰卡形成主次，避免通篇一个灰度 ── */
	.hero-card {
		position: relative;
		overflow: hidden;
		padding: 32rpx 30rpx 34rpx;
		border: 1rpx solid rgba(116, 204, 221, 0.22);
		border-radius: 18px;
		background:
			radial-gradient(96% 84% at 92% 4%, rgba(103, 175, 226, 0.16) 0%, transparent 62%),
			linear-gradient(158deg, #181C21 0%, #1A1717 44%, #131215 100%);
		box-shadow:
			inset 0 1rpx 0 rgba(175, 240, 253, 0.16),
			inset 0 -1rpx 0 rgba(131, 232, 252, 0.06),
			0 18rpx 44rpx -24rpx rgba(0, 0, 0, 0.9);
	}

	/* 顶部一条金色细光，模拟灯打到卡沿（1rpx 会被抗锯齿抹平，用 2rpx） */
	.hero-card::before {
		content: '';
		position: absolute;
		top: 0;
		left: 12%;
		right: 12%;
		height: 2rpx;
		background: linear-gradient(90deg, transparent, rgba(158, 237, 253, 0.62), transparent);
	}

	/* 卡脚金线：从左侧实到右侧透明，给卡片一个「收口」 */
	.hero-card::after {
		content: '';
		position: absolute;
		right: 26%;
		bottom: 0;
		left: 0;
		height: 2rpx;
		background: linear-gradient(90deg, rgba(116, 181, 227, 0.55), rgba(116, 181, 227, 0.12) 58%, transparent);
	}

	/* 原设计把光晕关掉了，属于「太单调」的元凶之一：此处恢复成两团极柔的暖光 */
	.hero-orb {
		position: absolute;
		display: block;
		border-radius: 50%;
		pointer-events: none;
		filter: blur(2rpx);
	}

	.hero-orb-one {
		top: -70rpx;
		right: -50rpx;
		width: 300rpx;
		height: 300rpx;
		background: radial-gradient(circle, rgba(102, 213, 236, 0.24) 0%, rgba(102, 213, 236, 0.06) 46%, transparent 70%);
	}

	.hero-orb-two {
		bottom: -90rpx;
		left: -60rpx;
		width: 240rpx;
		height: 240rpx;
		background: radial-gradient(circle, rgba(68, 129, 172, 0.16) 0%, transparent 68%);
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
		opacity: 1;
		/* 礼物图下方打一圈暖光，让它「浮」在卡面上而不是贴上去 */
		filter: drop-shadow(0 6rpx 18rpx rgba(82, 165, 224, 0.45)) drop-shadow(0 0 34rpx rgba(103, 179, 233, 0.22));
	}

	/* 眉标从纯文字改成暗金胶囊：小面积实色块能立刻提亮顶部 */
	.eyebrow {
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
		padding: 7rpx 16rpx 7rpx 12rpx;
		border: 1rpx solid rgba(116, 204, 221, 0.24);
		border-radius: 999rpx;
		background: rgba(116, 204, 221, 0.12);
		color: #85D5E5;
		font-size: 22rpx;
		font-weight: 600;
		letter-spacing: 0.5rpx;
	}

	.hero-title {
		display: block;
		margin-top: 18rpx;
		color: #E0EEF1;
		font-size: 38rpx;
		font-weight: 700;
		line-height: 1.25;
		letter-spacing: 0.2rpx;
	}

	.hero-title-accent {
		color: #8BDEEE;
		text-shadow: 0 0 18rpx rgba(104, 214, 236, 0.35);
	}

	.hero-desc {
		display: block;
		margin-top: 16rpx;
		color: rgba(207, 227, 231, 0.66);
		font-size: 22rpx;
		line-height: 1.55;
	}

	/* 「HASTA / 8% / EXTRA」徽章：原本是淡金底，改成暖金渐变 + 金边，作为右上角视觉锚点 */
	.hero-bonus {
		position: absolute;
		z-index: 2;
		top: 6rpx;
		right: 2rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 92rpx;
		padding: 9rpx 14rpx;
		border: 1rpx solid rgba(142, 227, 245, 0.34);
		border-radius: 14rpx;
		background: linear-gradient(160deg, rgba(137, 227, 244, 0.26) 0%, rgba(60, 125, 172, 0.14) 100%);
		box-shadow: inset 0 1rpx 0 rgba(196, 244, 253, 0.28);
	}

	.hero-bonus-label {
		color: rgba(216, 248, 254, 0.72);
		font-size: 19rpx;
		font-weight: 600;
		line-height: 1;
		letter-spacing: 0.4rpx;
	}

	.hero-bonus-value {
		margin-top: 4rpx;
		color: #ADF0FD;
		font-size: 30rpx;
		font-weight: 800;
		line-height: 1;
		text-shadow: 0 0 12rpx rgba(112, 228, 251, 0.5);
	}

	.hero-bonus-suffix {
		margin-top: 2rpx;
		color: rgba(216, 248, 254, 0.6);
		font-size: 18rpx;
		font-weight: 500;
		line-height: 1;
	}

	/* ── 通用卡片：三档不同「明度」形成主次，不再是同一张卡复制四遍 ── */
	.how-card,
	.tiers-card,
	.rules-card {
		position: relative;
		margin-top: 22rpx;
		padding: 26rpx;
		border-radius: 16px;
	}

	/* ① 流程卡：中性灰，主色用金线引导 */
	.how-card {
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		background: linear-gradient(180deg, #191920 0%, #121216 100%);
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.05);
	}

	/* ② 档位卡：全页最亮的卡面 + 顶部金线，明确它是主角 */
	.tiers-card {
		overflow: hidden;
		border: 1rpx solid rgba(116, 204, 221, 0.16);
		background:
			radial-gradient(88% 40% at 50% 0%, rgba(116, 204, 221, 0.1) 0%, transparent 62%),
			linear-gradient(180deg, #1C1B20 0%, #141318 100%);
		box-shadow: inset 0 1rpx 0 rgba(184, 242, 253, 0.1);
	}

	.tiers-card::before {
		content: '';
		position: absolute;
		top: 0;
		right: 18%;
		left: 18%;
		height: 2rpx;
		background: linear-gradient(90deg, transparent, rgba(116, 210, 229, 0.62), transparent);
	}

	/* ③ 规则卡：压暗下沉，阅读区不抢戏 */
	.rules-card {
		border: 1rpx solid rgba(255, 255, 255, 0.045);
		background: linear-gradient(180deg, #101014 0%, #0C0C0E 100%);
	}

	.section-title-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.section-mark {
		width: 5rpx;
		height: 28rpx;
		border-radius: 999rpx;
		background: linear-gradient(180deg, #9CECFC 0%, #7AACCF 55%, rgba(122, 172, 207, 0.25) 100%);
		box-shadow: 0 0 12rpx rgba(116, 204, 221, 0.35);
	}

	.section-title {
		color: #DFE8EA;
		font-size: 28rpx;
		font-weight: 600;
		letter-spacing: 0.2rpx;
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
		color: rgba(232, 232, 235, 0.7);
		font-size: 21rpx;
		font-weight: 400;
		line-height: 1.4;
	}

	/* 步骤圆点：暖金渐变的「实心小币」，比原来的灰白底更醒目，也呼应金币主题 */
	.mini-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48rpx;
		height: 48rpx;
		margin-bottom: 12rpx;
		border: 1rpx solid rgba(131, 218, 236, 0.42);
		border-radius: 50%;
		color: #0F1723;
		background: linear-gradient(160deg, #9DE5F4 0%, #7DB0D4 60%, #5F91B4 100%);
		font-size: 23rpx;
		font-weight: 800;
		box-shadow:
			0 0 0 4rpx rgba(116, 204, 221, 0.08),
			0 4rpx 12rpx rgba(0, 0, 0, 0.45);
	}

	.step-line {
		flex: 0 0 35rpx;
		height: 3rpx;
		margin-top: 23rpx;
		border-radius: 999rpx;
		background: linear-gradient(90deg, rgba(116, 210, 229, 0.05), rgba(116, 210, 229, 0.5), rgba(116, 210, 229, 0.05));
		box-shadow: 0 0 10rpx rgba(116, 210, 229, 0.18);
	}

	.tier-heading {
		justify-content: space-between;
		align-items: flex-start;
	}

	.section-note {
		display: block;
		margin-top: 6rpx;
		color: rgba(232, 232, 235, 0.52);
		font-size: 20rpx;
		font-weight: 400;
	}

	.tier-count {
		flex-shrink: 0;
		padding: 7rpx 16rpx;
		border: 1rpx solid rgba(116, 204, 221, 0.24);
		border-radius: 999rpx;
		background: rgba(116, 204, 221, 0.1);
		color: #85D1E0;
		font-size: 20rpx;
		font-weight: 600;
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
		border-bottom: 1rpx solid rgba(255, 255, 255, 0.07);
		color: rgba(116, 204, 221, 0.55);
		font-size: 20rpx;
		font-weight: 600;
		letter-spacing: 0.6rpx;
		text-transform: uppercase;
	}

	/* 档位行：深色玻璃条 + 左侧隐藏金条，选中/推荐时金条点亮 */
	.tier-row {
		position: relative;
		overflow: hidden;
		min-height: 102rpx;
		margin-top: 10rpx;
		padding: 14rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 12rpx;
		background: rgba(255, 255, 255, 0.035);
	}

	.tier-row::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		width: 5rpx;
		background: linear-gradient(180deg, #A3EEFD, #6DA0C4);
		opacity: 0;
	}

	/* 推荐档：只给一层很淡的暖底做提示，不抢「选中」的表现 */
	.tier-row.is-recommended {
		border-color: rgba(124, 210, 228, 0.2);
		background: linear-gradient(100deg, rgba(26, 28, 32, 0.85) 0%, rgba(24, 23, 22, 0.85) 100%);
	}

	/* 选中档：金边 + 暗金玻璃底 + 左金条点亮 + 一点外发光，点哪行一眼看得出 */
	.tier-row.is-selected {
		border-color: rgba(131, 218, 236, 0.58);
		background:
			radial-gradient(126% 170% at 0% 50%, rgba(125, 220, 239, 0.22) 0%, rgba(121, 217, 236, 0.06) 46%, transparent 72%),
			linear-gradient(100deg, rgba(35, 44, 57, 0.96) 0%, rgba(26, 28, 31, 0.94) 100%);
		box-shadow:
			inset 0 1rpx 0 rgba(186, 242, 253, 0.22),
			0 8rpx 24rpx -10rpx rgba(106, 172, 220, 0.5);
	}

	.tier-row.is-recommended::before,
	.tier-row.is-selected::before {
		opacity: 1;
	}

	.tier-row.is-selected::before {
		box-shadow: 0 0 14rpx rgba(120, 230, 252, 0.65);
	}

	/* 点按反馈：按下去轻微内缩，避免「点了没反应」 */
	.tier-row:active {
		transform: scale(0.988);
		transition: transform 0.12s ease;
	}

	.tier-money,
	.reward-main,
	.reward-sub,
	.tier-condition text {
		display: block;
	}

	.tier-money {
		color: #DFE8EA;
		font-size: 29rpx;
		font-weight: 700;
		letter-spacing: 0.2rpx;
	}

	.recommended-tag {
		display: inline-block;
		margin-top: 7rpx;
		padding: 3rpx 10rpx;
		border-radius: 6rpx;
		color: #0A121E;
		background: linear-gradient(160deg, #9DE5F4 0%, #7DB0D4 100%);
		font-size: 18rpx;
		font-weight: 800;
		letter-spacing: 0.2rpx;
	}

	.reward-main {
		color: #84DFF1;
		font-size: 36rpx;
		font-weight: 800;
		line-height: 1;
		letter-spacing: 0.2rpx;
		text-shadow: 0 0 16rpx rgba(104, 214, 236, 0.32);
	}

	.tier-row.is-selected .reward-main {
		color: #A4EEFD;
		text-shadow: 0 0 22rpx rgba(103, 226, 251, 0.5);
	}

	.reward-sub {
		margin-top: 8rpx;
		color: rgba(232, 232, 235, 0.58);
		font-size: 20rpx;
		font-weight: 400;
	}

	.tier-condition {
		color: rgba(232, 232, 235, 0.72);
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
		border-bottom: 1rpx solid rgba(116, 204, 221, 0.14);
		color: #D5E6EA;
		font-size: 28rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	/* 规则条目：左侧一条极细金线做「目录感」，比纯灰块更有结构 */
	.fd-rule-item {
		display: flex;
		align-items: flex-start;
		gap: 16rpx;
		margin-top: 14rpx;
		padding: 16rpx 18rpx;
		box-sizing: border-box;
		border-left: 2rpx solid rgba(122, 172, 207, 0.22);
		border-radius: 0 12rpx 12rpx 0;
		background: linear-gradient(90deg, rgba(116, 204, 221, 0.07) 0%, rgba(255, 255, 255, 0.02) 46%, rgba(255, 255, 255, 0.02) 100%);
	}

	.fd-rule-no {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 34rpx;
		height: 34rpx;
		margin-top: 2rpx;
		border: 1rpx solid rgba(116, 204, 221, 0.3);
		border-radius: 8rpx;
		background: rgba(116, 204, 221, 0.16);
		color: #8CD8E7;
		font-size: 21rpx;
		font-weight: 700;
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
		border-left: 2rpx solid rgba(122, 172, 207, 0.2);
	}

	.fd-rule-example {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		margin-top: 18rpx;
		padding: 15rpx 16rpx;
		border: 1rpx solid rgba(116, 204, 221, 0.18);
		border-radius: 12rpx;
		background: rgba(116, 204, 221, 0.07);
	}

	.fd-rule-note {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		margin-top: 14rpx;
		color: rgba(232, 232, 235, 0.72);
		font-size: 23rpx;
		font-weight: 400;
		line-height: 1.65;
	}

	.fd-rule-dot {
		flex-shrink: 0;
		width: 7rpx;
		height: 7rpx;
		margin-top: 14rpx;
		border-radius: 50%;
		background: rgba(116, 204, 221, 0.75);
		box-shadow: 0 0 8rpx rgba(116, 204, 221, 0.4);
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
		border-top: 1rpx solid rgba(116, 204, 221, 0.16);
		background:
			radial-gradient(90% 120% at 50% 130%, rgba(116, 204, 221, 0.12) 0%, transparent 66%),
			rgba(10, 10, 11, 0.94);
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
		color: rgba(232, 232, 235, 0.58);
		font-size: 22rpx;
		font-weight: 400;
	}

	.cta-value {
		margin-top: 6rpx;
		color: #92DFEE;
		font-size: 28rpx;
		font-weight: 700;
	}

	.cta-button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-width: 236rpx;
		padding: 22rpx 16rpx;
		border: 1rpx solid rgba(184, 242, 253, 0.4);
		border-radius: 12rpx;
		color: #0B111A;
		background: linear-gradient(180deg, #9FE2EF 0%, #7FB1D4 52%, #689EC4 100%);
		font-size: 26rpx;
		font-weight: 800;
		box-shadow:
			inset 0 1rpx 0 rgba(222, 249, 254, 0.6),
			0 8rpx 22rpx -6rpx rgba(112, 209, 228, 0.5);
	}

	@media screen and (min-width: 99999px) {
		.page-content { width: 760rpx; margin: 0 auto; }
		.fixed-cta { padding-left: calc(50% - 380rpx); padding-right: calc(50% - 380rpx); }
	}
</style>
