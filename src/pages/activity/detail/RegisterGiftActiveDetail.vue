<template>
	<view class="register-gift-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ displayTitle }}</text>
				<text class="header-subtitle">{{ $t('registerGiftActivity.subtitle') }}</text>
			</view>
			<!-- 头部活动切换暂时下线：v-if 保留组件便于恢复，不渲染也不会触发请求 -->
			<activity-switcher v-if="false" class="header-switcher" :current-id="REGISTER_ACTIVITY_ID"  />
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view class="hero-card">
					<view class="hero-glow"></view>
					<view class="hero-content">
						<view class="hero-main">
							<view class="hero-copy">
								<view class="hero-kicker">
									<svg-icon name="gift" :size="30" class="hero-kicker-svg" />
									<text>{{ $t('registerGiftActivity.kicker') }}</text>
								</view>
								<text class="hero-title">{{ heroLead }}</text>
								<text v-if="Number(rewardAmount) > 0" class="hero-amount">{{ money(rewardAmount) }}</text>
								<text v-if="Number(withdrawLimitOdd) > 0" class="hero-meta">{{ wagerMeta }}</text>
							</view>
							<view class="hero-art">
								<image class="hero-art-img" src="/static/active/registerGift.webp" mode="aspectFit"></image>
							</view>
						</view>
						<view v-if="hasDepositRequirement" class="deposit-notice">
							<uni-icons type="help" size="14" color="var(--th-gold)"></uni-icons>
							<text class="deposit-notice-text">{{ $t('registerGiftActivity.depositRequiredDesc', { amount: money(needDeposit) }) }}</text>
						</view>
					</view>
				</view>

				<text v-if="descLead" class="desc-lead">{{ descLead }}</text>

				<view class="section-card">
					<view class="section-head">
						<view class="section-accent"></view>
						<text class="section-title">{{ $t('registerGiftActivity.howTitle') }}</text>
					</view>
					<view class="steps-list">
						<view v-for="(item, index) in stepsList" :key="index" class="step-item">
							<view class="step-index">{{ index + 1 }}</view>
							<view class="step-copy">
								<text class="step-title">{{ item.title }}</text>
								<text class="step-desc">{{ item.desc }}</text>
							</view>
						</view>
					</view>
				</view>

				<view class="section-card rules-card">
					<view class="section-head">
						<view class="section-accent"></view>
						<text class="section-title">{{ $t('registerGiftActivity.rulesTitle') }}</text>
					</view>
					<view class="rules-list">
						<view v-for="(rule, index) in descRules" :key="index" class="rule-block">
							<text class="rule-label">{{ rule.title }}</text>
							<text class="rule-text">{{ rule.body }}</text>
						</view>
					</view>
				</view>

				<view :class="['bottom-pad', { 'is-cta': hasDepositRequirement }]"></view>
			</view>
		</scroll-view>

		<view v-if="hasDepositRequirement" class="fixed-cta">
			<view class="fixed-reward">
				<text class="fixed-reward-label">{{ $t('registerGiftActivity.depositRequired') }}</text>
				<text class="fixed-reward-value">{{ money(needDeposit) }}</text>
			</view>
			<view class="fixed-btn" @tap="goRecharge">
				<text>{{ $t('registerGiftActivity.depositNow') }}</text>
				<uni-icons type="right" size="15" color="#ffffff"></uni-icons>
			</view>
		</view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import siteConfig from '@/config/site.js'
	import { getGiftList } from '@/api/promotions.js'
	import { getAuthSession } from '@/utils/auth-storage.js'
	import { navigateToWithProgress, reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
	import { openRecharge } from '@/utils/recharge-sheet.js'
	import { getActivityDetailContext, saveRechargePrefillAmount } from '@/utils/activity-detail-context.js'

	const REGISTER_ACTIVITY_ID = 12

	export default {
		name: 'RegisterGiftActiveDetail',
		components: { ActivitySwitcher },
		data() {
			return {
				REGISTER_ACTIVITY_ID,
				activityTitle: '',
				rewardAmount: 0,
				withdrawLimitOdd: 0,
				needDeposit: 0,
				sameIpClickNum: 0,
				sameDeviceClickNum: 0,
				userInfo: null,
				pageUrl: ''
			}
		},
		computed: {
			displayTitle() {
				return this.activityTitle || this.$t('registerGiftActivity.title')
			},
			hasDepositRequirement() {
				return Number(this.needDeposit) > 0
			},
			turnoverAmount() {
				const reward = Number(this.rewardAmount) || 0
				const odd = Number(this.withdrawLimitOdd) || 0
				if (!reward || !odd) return 0
				return reward * odd
			},
			heroLead() {
				if (Number(this.rewardAmount) > 0) return this.$t('registerGiftActivity.heroLead')
				return this.$t('registerGiftActivity.claimRewardPrefix')
			},
			wagerMeta() {
				const odd = this.formatOdd(this.withdrawLimitOdd)
				const multiple = this.$t('registerGiftActivity.summary.rolloverValue', { odd })
				const label = this.$t('registerGiftActivity.summary.rollover')
				if (this.turnoverAmount > 0) {
					const note = this.$t('registerGiftActivity.summary.rolloverNote', {
						turnover: this.money(this.turnoverAmount)
					})
					return `${label} ${multiple} · ${note}`
				}
				return `${label} ${multiple}`
			},
			descLead() {
				const amount = Number(this.rewardAmount) > 0 ? this.money(this.rewardAmount) : ''
				const odd = Number(this.withdrawLimitOdd) > 0 ? this.formatOdd(this.withdrawLimitOdd) : ''
				if (amount && odd) return this.$t('registerGiftActivity.descLead', { amount, odd })
				if (amount) return this.$t('registerGiftActivity.descLeadAmount', { amount })
				return ''
			},
			stepsList() {
				const amount = this.money(this.rewardAmount)
				const odd = this.formatOdd(this.withdrawLimitOdd)
				const steps = [
					{
						title: this.$t('registerGiftActivity.how1Title'),
						desc: this.$t('registerGiftActivity.how1Desc')
					}
				]
				if (this.hasDepositRequirement) {
					const deposit = this.money(this.needDeposit)
					steps.push({
						title: this.$t('registerGiftActivity.how2Title'),
						desc: Number(this.rewardAmount) > 0
							? this.$t('registerGiftActivity.steps.depositBonusDesc', {
								amount: deposit,
								reward: amount
							})
							: this.$t('registerGiftActivity.steps.depositOnlyDesc', { amount: deposit })
					})
				} else if (Number(this.rewardAmount) > 0) {
					steps.push({
						title: this.$t('registerGiftActivity.how2Title'),
						desc: this.$t('registerGiftActivity.how2Desc', { amount })
					})
				}
				if (this.turnoverAmount > 0) {
					steps.push({
						title: this.$t('registerGiftActivity.how3Title'),
						desc: this.$t('registerGiftActivity.how3Desc', {
							amount,
							odd,
							turnover: this.money(this.turnoverAmount)
						})
					})
				}
				return steps
			},
			descRules() {
				const amount = Number(this.rewardAmount) > 0 ? this.money(this.rewardAmount) : ''
				const rules = [
					{
						title: this.$t('registerGiftActivity.descRule1Title'),
						body: this.$t('registerGiftActivity.descRule1Body')
					}
				]
				if (amount) {
					rules.push({
						title: this.$t('registerGiftActivity.descRule2Title'),
						body: this.$t('registerGiftActivity.descRule2Body', { amount })
					})
				}
				rules.push(
					{
						title: this.$t('registerGiftActivity.descRule3Title'),
						body: this.$t('registerGiftActivity.descRule3Body')
					},
					{
						title: this.$t('registerGiftActivity.descRule4Title'),
						body: this.$t('registerGiftActivity.descRule4Body')
					},
					{
						title: this.$t('registerGiftActivity.descRule5Title'),
						body: this.$t('registerGiftActivity.descRule5Body')
					}
				)
				return rules
			},
			userId() {
				const user = this.userInfo || {}
				return user.id || user.userId || user.playerId || ''
			},
			isLoggedIn() {
				return !!this.userId
			},
			inviteLink() {
				return this.buildInviteLink()
			},
			shareText() {
				return `${this.$t('registerGiftActivity.shareDesc')} ${this.inviteLink}`
			},
			ctaText() {
				return this.$t('registerGiftActivity.depositNow')
			}
		},
		created() {
			this.enterRegisterGift()
		},
		onLoad() {
			this.enterRegisterGift()
		},
		onShow() {
			this.userInfo = getAuthSession().userInfo || null
		},
		methods: {
			enterRegisterGift() {
				if (this._registerGiftEntered) return
				this._registerGiftEntered = true
				this.userInfo = getAuthSession().userInfo || null
				this.pageUrl = this.getCurrentPageUrl()
				const context = getActivityDetailContext('register-gift')
				if (context) this.applyActivity(context)
				this.loadActivityConfig()
			},
			loadActivityConfig() {
				getGiftList()
					.then((data) => {
						const list = this.extractActivityList(data)
						const target = list.find((item) => Number(item.id) === REGISTER_ACTIVITY_ID)
						if (!target) return
						this.applyActivity(target)
					})
					.catch(() => {})
			},
			extractActivityList(data) {
				if (Array.isArray(data)) return data
				if (!data || typeof data !== 'object') return []
				if (Array.isArray(data.data)) return data.data
				if (Array.isArray(data.records)) return data.records
				if (Array.isArray(data.list)) return data.list
				if (data.page && Array.isArray(data.page.records)) return data.page.records
				return []
			},
			applyActivity(activity) {
				if (!activity || typeof activity !== 'object') return
				this.activityTitle = activity.title || this.activityTitle
				this.applyParams(activity.params)
			},
			applyParams(rawParams) {
				if (!rawParams) return
				try {
					const parsed = typeof rawParams === 'string' ? JSON.parse(rawParams) : rawParams
					const params = Array.isArray(parsed) ? parsed[0] : parsed
					if (!params || typeof params !== 'object') return
					const reward = Number(params.rewardAmount)
					const odd = Number(params.withdrawLimitOdd)
					const deposit = Number(params.needDeposit)
					const sameIp = Number(params.sameIpClickNum)
					const sameDevice = Number(params.sameDeviceClickNum)
					this.rewardAmount = Number.isFinite(reward) && reward > 0 ? reward : 0
					this.withdrawLimitOdd = Number.isFinite(odd) && odd > 0 ? odd : 0
					this.needDeposit = Number.isFinite(deposit) && deposit > 0 ? deposit : 0
					this.sameIpClickNum = Number.isFinite(sameIp) && sameIp > 0 ? sameIp : 0
					this.sameDeviceClickNum = Number.isFinite(sameDevice) && sameDevice > 0 ? sameDevice : 0
				} catch (e) {}
			},
			formatOdd(value) {
				const num = Number(value)
				if (!Number.isFinite(num)) return '0'
				return num % 1 === 0 ? String(num) : String(Math.round(num * 100) / 100)
			},
			money(value) {
				const num = Number(value)
				const safe = Number.isFinite(num) ? num : 0
				return '₦' + safe.toLocaleString('en-US', {
					minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
			},
			goRecharge() {
				const session = getAuthSession()
				if (session && session.token) {
					saveRechargePrefillAmount(this.needDeposit)
					openRecharge()
					return
				}
				this.goRegister()
			},
			goRegister() {
				navigateToWithProgress({ url: '/auth?mode=register' })
			},
			getCurrentPageUrl() {
				// #ifdef H5
				if (typeof window !== 'undefined' && window.location && window.location.href) {
					return window.location.href
				}
				// #endif
				return siteConfig.name || 'christmas'
			},
			buildInviteLink() {
				if (!this.userId) return ''
				const source = String(this.pageUrl || '')
				if (/^https?:\/\//.test(source)) {
					try {
						const url = new URL(source)
						return `${url.origin}?inv=${encodeURIComponent(this.userId)}`
					} catch (error) {
						const origin = source.split('#')[0].split('?')[0].replace(/\/[^/]*$/, '')
						return `${origin}?inv=${encodeURIComponent(this.userId)}`
					}
				}
				return `${source}?inv=${encodeURIComponent(this.userId)}`
			},
			ensureInviteReady() {
				if (this.userId) return true
				uni.showToast({ title: this.$t('registerGiftActivity.needLogin'), icon: 'none' })
				return false
			},
			copyInviteLink() {
				if (!this.ensureInviteReady()) return
				uni.setClipboardData({
					data: this.inviteLink,
					success: () => {
						uni.showToast({ title: this.$t('registerGiftActivity.shareCopied'), icon: 'none' })
					}
				})
			},
			shareNative() {
				if (!this.ensureInviteReady()) return

				// #ifdef H5
				if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
					navigator.share({
						title: this.$t('registerGiftActivity.shareTitle'),
						text: this.$t('registerGiftActivity.shareDesc'),
						url: this.inviteLink
					}).catch(() => {})
					return
				}
				// #endif

				// #ifdef APP-PLUS
				uni.share({
					provider: 'system',
					type: 0,
					title: this.$t('registerGiftActivity.shareTitle'),
					summary: this.shareText,
					href: this.inviteLink,
					fail: () => {
						this.copyInviteLink()
					}
				})
				return
				// #endif

				this.copyInviteLink()
			},
			goBack() {
				startDualPageSlide('back')
				reLaunchWithProgress({ url: '/home' })
			}
		}
	}
</script>

<style>
	page {
		background: #090D13;
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}
	button::after { display: none; }

	.register-gift-page {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		background: #090D13;
		color: var(--th-tx-strong);
		overflow: hidden;
		/* 局部令牌：与首页一致（近黑底 + 灰白字） */
		--th-bg: #090D13;
		--th-bg-top: #151414;
		--th-bg-rgb: 10, 10, 11;
		--th-panel-rgb: 23, 22, 22;
		--th-tx-rgb: 232, 232, 235;
		--th-tx: #E8E8EB;
		--th-tx-strong: #F2F2F4;
		--th-gold-rgb: 124, 139, 164;
		--th-gold: #7C8BA4;
		--th-accent-rgb: 124, 139, 164;
		--th-accent: #7C8BA4;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background:
			radial-gradient(120% 52% at 50% -6%, rgba(129, 144, 168, 0.16) 0%, rgba(124, 139, 164, 0.05) 38%, transparent 68%),
			radial-gradient(70% 34% at 96% 18%, rgba(188, 41, 46, 0.1) 0%, transparent 72%),
			radial-gradient(90% 40% at 4% 62%, rgba(72, 87, 110, 0.07) 0%, transparent 74%),
			radial-gradient(110% 34% at 50% 104%, rgba(91, 109, 137, 0.08) 0%, transparent 70%),
			linear-gradient(180deg, #181516 0%, #0C0B0C 34%, #090D13 100%);
		pointer-events: none;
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
		width: 72rpx;
		height: 72rpx;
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
		flex-direction: column;
		flex: 1;
		gap: 4rpx;
		min-width: 0;
	}

	.header-title {
		overflow: hidden;
		color: #E8E8EB;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1.15;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.header-subtitle {
		display: block;
		overflow: hidden;
		color: rgba(232, 232, 235, 0.55);
		font-size: 22rpx;
		font-weight: 400;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.header-switcher {
		flex-shrink: 0;
	}

	/* UniScrollView 内联 height:100% 会把滚动区撑满整页，底部被根节点 overflow 裁掉 */
	.content-scroll {
		position: relative;
		z-index: 1;
		flex: 1 1 auto;
		height: auto !important;
		min-height: 0 !important;
		overflow-x: hidden;
		overflow-y: auto !important;
		-webkit-overflow-scrolling: touch;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(132rpx + env(safe-area-inset-top)) 28rpx 0;
	}

	/* 英雄卡：暖棕金面 + 金边（与首充详情统一），下面卡片保持中性灰 */
	.hero-card {
		position: relative;
		overflow: hidden;
		border: 1rpx solid rgba(129, 144, 168, 0.22);
		border-radius: 18px;
		background:
			radial-gradient(96% 84% at 92% 4%, rgba(212, 76, 81, 0.16) 0%, transparent 62%),
			linear-gradient(158deg, #131A26 0%, #1A1717 44%, #141313 100%);
		box-shadow:
			inset 0 1rpx 0 rgba(230, 198, 116, 0.16),
			0 18rpx 44rpx -24rpx rgba(0, 0, 0, 0.9);
	}

	.hero-card::before {
		content: '';
		position: absolute;
		z-index: 3;
		top: 0;
		left: 12%;
		right: 12%;
		height: 2rpx;
		background: linear-gradient(90deg, transparent, rgba(229, 193, 102, 0.6), transparent);
	}

	/* 顶部装饰线已去掉：与首页一致的纯平面卡片 */
	.hero-card::after {
		content: none;
	}

	.hero-glow {
		display: none;
	}

	.hero-content {
		position: relative;
		padding: 30rpx 28rpx 26rpx;
	}

	.hero-main {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20rpx;
	}

	.hero-copy {
		flex: 1;
		position: relative;
		z-index: 2;
		min-width: 0;
	}

	.hero-art {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 248rpx;
		height: 232rpx;
	}

	.hero-art::before {
		content: none;
	}

	.hero-art-img {
		position: relative;
		display: block;
		width: 240rpx;
		height: 224rpx;
		/* 不再给插画加投影 */
	}

	.hero-kicker {
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
		padding: 8rpx 18rpx;
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.06);
		color: rgba(124, 139, 164, 0.92);
		font-size: 21rpx;
		font-weight: 500;
		letter-spacing: 0.5rpx;
	}

	.hero-kicker-svg {
		display: block;
		flex-shrink: 0;
		width: 30rpx;
		height: 30rpx;
	}

	.hero-title {
		display: block;
		margin-top: 14rpx;
		color: rgba(var(--th-tx-rgb), 0.92);
		max-width: 420rpx;
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.3;
	}

	.hero-amount {
		display: block;
		margin-top: 8rpx;
		font-size: 68rpx;
		font-weight: 700;
		line-height: 1.05;
		letter-spacing: -1rpx;
		color: #7C8BA4;
	}

	.hero-meta {
		display: inline-block;
		max-width: 420rpx;
		margin-top: 16rpx;
		padding: 10rpx 18rpx;
		border-radius: 10rpx;
		background: rgba(255, 255, 255, 0.04);
		box-sizing: border-box;
		color: rgba(232, 232, 235, 0.7);
		font-size: 21rpx;
		font-weight: 400;
		line-height: 1.45;
	}

	.deposit-notice {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-top: 16rpx;
		padding: 14rpx 18rpx;
		border: 1rpx dashed rgba(var(--th-gold-rgb), 0.32);
		border-radius: 12rpx;
		background: rgba(var(--th-gold-rgb), 0.06);
	}

	.deposit-notice :deep(.uni-icons) {
		flex-shrink: 0;
	}

	.deposit-notice-text {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 21rpx;
		font-weight: 650;
		line-height: 1.45;
	}

	.section-card {
		margin-top: 24rpx;
		padding: 26rpx 24rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.13);
		border-radius: 28rpx;
		background: rgba(var(--th-panel-rgb), 0.96);
		box-sizing: border-box;
	}

	.section-title {
		display: block;
		flex: 0 1 auto;
		margin: 0;
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
		text-align: left;
	}

	.section-desc {
		display: block;
		margin-top: 8rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1.45;
	}

	.section-head {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 12rpx;
		width: 100%;
		margin-bottom: 12rpx;
	}

	.section-accent {
		width: 4rpx;
		height: 26rpx;
		border-radius: 999rpx;
		background: rgba(124, 139, 164, 0.7);
	}

	.steps-list,
	.rules-list {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
	}

	/* 导语：卡外的说明文字。原来是无内边距的大号白字，看着像「样式没加载」，
	   改成左侧细金线的引导语，与卡片区衔接得自然一些 */
	.desc-lead {
		display: block;
		margin: 4rpx 4rpx 18rpx;
		padding-left: 16rpx;
		border-left: 3rpx solid rgba(129, 144, 168, 0.45);
		color: rgba(232, 232, 235, 0.78);
		font-size: 24rpx;
		font-weight: 500;
		line-height: 1.55;
	}

	.rule-block {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		margin-top: 14rpx;
		padding: 18rpx 20rpx;
		box-sizing: border-box;
		border-radius: 12rpx;
		background: rgba(255, 255, 255, 0.03);
	}

	.rule-label {
		padding-left: 14rpx;
		border-left: 4rpx solid rgba(124, 139, 164, 0.6);
		color: rgba(232, 232, 235, 0.92);
		font-size: 25rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	.rule-block .rule-text {
		padding-left: 19rpx;
		font-weight: 400;
		color: rgba(232, 232, 235, 0.72);
	}

	.steps-list {
		margin-top: 6rpx;
	}

	.step-item {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: 18rpx;
		padding: 20rpx 0;
	}

	/* 步骤连接虚线：改暖金细虚线，与编号徽章同一色系 */
	.step-item:not(:last-child)::after {
		content: '';
		position: absolute;
		left: 21rpx;
		top: 74rpx;
		bottom: -8rpx;
		width: 0;
		border-left: 2rpx dashed rgba(129, 144, 168, 0.18);
		pointer-events: none;
	}

	.rule-item {
		display: flex;
		gap: 14rpx;
		padding: 14rpx 0;
	}

	.step-index {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 42rpx;
		height: 42rpx;
		border: 1rpx solid rgba(129, 144, 168, 0.3);
		border-radius: 10rpx;
		color: #90A0BA;
		background: rgba(129, 144, 168, 0.16);
		font-size: 22rpx;
		font-weight: 700;
	}

	.rule-bullet {
		flex-shrink: 0;
		width: 6rpx;
		height: 6rpx;
		margin-top: 16rpx;
		border-radius: 50%;
		background: rgba(232, 232, 235, 0.32);
	}

	.step-copy {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
		padding-top: 4rpx;
	}

	.step-title {
		color: rgba(232, 232, 235, 0.9);
		font-size: 24rpx;
		font-weight: 600;
	}

	.step-desc {
		padding-left: 0;
		color: rgba(232, 232, 235, 0.68);
		font-size: 23rpx;
		font-weight: 400;
		line-height: 1.55;
	}

	.rule-text {
		color: rgba(232, 232, 235, 0.72);
		font-size: 23rpx;
		font-weight: 400;
		line-height: 1.6;
	}

	.rules-card {
		background: rgba(var(--th-panel-rgb), 0.88);
	}

	.bottom-pad {
		height: calc(48rpx + env(safe-area-inset-bottom));
	}

	.bottom-pad.is-cta {
		height: calc(240rpx + env(safe-area-inset-bottom));
	}

	.fixed-cta {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 20;
		display: flex;
		align-items: center;
		gap: 18rpx;
		box-sizing: border-box;
		padding: 18rpx 28rpx calc(18rpx + env(safe-area-inset-bottom));
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0), rgba(var(--th-bg-rgb), 0.96) 26%, var(--th-bg) 100%);
	}

	.fixed-reward {
		display: flex;
		flex-direction: column;
		flex-shrink: 0;
		min-width: 112rpx;
	}

	.fixed-reward-label {
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 20rpx;
		font-weight: 800;
	}

	.fixed-reward-value {
		margin-top: 2rpx;
		color: var(--th-gold);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.fixed-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		gap: 8rpx;
		height: 82rpx;
		border-radius: 18rpx;
		color: var(--th-white);
		background: var(--th-accent);
		font-size: 28rpx;
		font-weight: 900;
		box-shadow: 0 16rpx 36rpx rgba(var(--th-accent-rgb), 0.24);
	}
</style>
