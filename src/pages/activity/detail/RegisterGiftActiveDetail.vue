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
			<activity-switcher class="header-switcher" :current-id="REGISTER_ACTIVITY_ID" />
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
								<text class="hero-title">{{ $t('registerGiftActivity.claimRewardPrefix') }}</text>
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

				<view class="summary-grid">
					<view class="summary-card">
						<view class="summary-icon">
							<svg-icon name="gauge" :size="40" class="summary-icon-svg" />
						</view>
						<view class="summary-copy">
							<text class="summary-title">{{ $t('registerGiftActivity.summary.rollover') }}</text>
							<text class="summary-value">{{ withdrawLimitOdd }}x</text>
						</view>
					</view>
					<view class="summary-card">
						<view class="summary-icon">
							<svg-icon name="calendar" :size="40" class="summary-icon-svg" />
						</view>
						<view class="summary-copy">
							<text class="summary-title">{{ $t('registerGiftActivity.summary.validity') }}</text>
							<text class="summary-value">{{ $t('registerGiftActivity.validDays', { days: validDays }) }}</text>
						</view>
					</view>
				</view>

				<view class="section-card">
					<view class="section-head section-head-accent">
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
						<view class="section-icon">
							<uni-icons type="info" size="15" color="var(--th-gold)"></uni-icons>
						</view>
						<text class="section-title">{{ $t('registerGiftActivity.rulesTitle') }}</text>
					</view>
					<view class="rules-list">
						<view v-for="(rule, index) in rulesList" :key="index" class="rule-item">
							<view class="rule-bullet"></view>
							<text class="rule-text">{{ formatRule(rule) }}</text>
						</view>
					</view>
				</view>

				<view v-if="hasDepositRequirement" class="bottom-pad"></view>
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
	import { getActivityDetailContext, saveRechargePrefillAmount } from '@/utils/activity-detail-context.js'

	const REGISTER_ACTIVITY_ID = 12

	export default {
		name: 'RegisterGiftActiveDetail',
		components: { ActivitySwitcher },
		data() {
			return {
				REGISTER_ACTIVITY_ID,
				activityTitle: '',
				withdrawLimitOdd: 5,
				needDeposit: 0,
				validDays: 7,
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
			stepsList() {
				const list = this.$t('registerGiftActivity.steps.items')
				if (!Array.isArray(list)) return []
				return list.map((item, index) => {
					if (index !== 1 || !this.hasDepositRequirement) return item
					return {
						...item,
						desc: this.$t('registerGiftActivity.steps.depositBonusDesc', {
							amount: this.money(this.needDeposit)
						})
					}
				})
			},
			rulesList() {
				const list = this.$t('registerGiftActivity.rules.items')
				return Array.isArray(list) ? list : []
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
				else this.loadActivityConfig()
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
					const odd = Number(params.withdrawLimitOdd)
					const deposit = Number(params.needDeposit)
					if (Number.isFinite(odd) && odd > 0) this.withdrawLimitOdd = odd
					this.needDeposit = Number.isFinite(deposit) && deposit > 0 ? deposit : 0
				} catch (e) {}
			},
			formatRule(text) {
				return String(text || '')
					.replace(/\{odd\}/g, String(this.withdrawLimitOdd))
			},
			money(value) {
				const num = Number(value)
				const safe = Number.isFinite(num) ? num : 0
				return '$' + safe.toLocaleString('en-US', {
					minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
			},
			goRecharge() {
				const session = getAuthSession()
				if (session && session.token) {
					saveRechargePrefillAmount(this.needDeposit)
					navigateToWithProgress({ url: '/recharge' })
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
				return siteConfig.name || 'F78'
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
				reLaunchWithProgress({ url: '/promotions' })
			}
		}
	}
</script>

<style>
	page {
		background: var(--th-bg);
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
		min-height: var(--real-vh, 100%);
		background: var(--th-bg);
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background:
			radial-gradient(circle at 16% 6%, rgba(var(--th-accent-rgb), 0.2), transparent 28%),
			radial-gradient(circle at 88% 22%, rgba(var(--th-gold-rgb), 0.18), transparent 24%),
			linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 50%, var(--th-bg) 100%);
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
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.96), rgba(var(--th-bg-rgb), 0));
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
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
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
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.15;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.header-subtitle {
		display: block;
		overflow: hidden;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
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
		padding: calc(132rpx + env(safe-area-inset-top)) 28rpx 0;
	}

	/* 参照 InviteChest 顶卡的浅色金调 */
	.hero-card {
		position: relative;
		overflow: hidden;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.28);
		border-radius: 30rpx;
		background:
			linear-gradient(135deg, rgba(var(--th-gold-rgb), 0.09), rgba(var(--th-gold-rgb), 0.03) 58%, rgba(var(--th-gold-rgb), 0.12)),
			var(--th-card);
		box-shadow: 0 24rpx 56rpx rgba(var(--th-shadow-rgb), 0.12);
	}

	.hero-glow {
		position: absolute;
		top: -100rpx;
		right: -80rpx;
		width: 280rpx;
		height: 280rpx;
		border-radius: 50%;
		background: radial-gradient(circle, rgba(var(--th-gold-rgb), 0.24), transparent 62%);
	}

	.hero-content {
		position: relative;
		padding: 26rpx 24rpx 26rpx 34rpx;
	}

	.hero-main {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 6rpx;
	}

	.hero-copy {
		flex: 1;
		position: relative;
		z-index: 2;
		min-width: 0;
	}

	.hero-art {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 270rpx;
		height: 246rpx;
		margin-right: -20rpx;
		border-radius: 42rpx;
		background: radial-gradient(circle at 58% 48%, rgba(var(--th-gold-rgb), 0.18), rgba(var(--th-gold-rgb), 0.06) 42%, transparent 72%);
	}

	.hero-art-img {
		display: block;
		width: 384rpx;
		filter: drop-shadow(0 14rpx 24rpx rgba(var(--th-shadow-rgb), 0.28));
	}

	.hero-kicker {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-bottom: 12rpx;
		color: var(--th-gold);
		font-size: 26rpx;
		font-weight: 600;
	}

	.hero-kicker-svg {
		display: block;
		flex-shrink: 0;
		width: 30rpx;
		height: 30rpx;
	}

	.hero-title {
		display: block;
		color: var(--th-tx-strong);
		max-width: 500rpx;
		font-size: 35rpx;
		font-weight: 900;
		line-height: 1.12;
		letter-spacing: -0.5rpx;
	}

	.hero-desc {
		display: block;
		max-width: 660rpx;
		margin: 16rpx auto 0;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 24rpx;
		font-weight: 700;
		line-height: 1.55;
		text-align: center;
	}

	.summary-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16rpx;
		margin-top: 18rpx;
	}

	/* 摘要卡：左侧浅绿圆角方图标 + 右侧绿标签/深色数值（对照设计稿） */
	.summary-card {
		display: flex;
		align-items: center;
		gap: 16rpx;
		min-height: 96rpx;
		padding: 18rpx 20rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.15);
		border-radius: 20rpx;
		background: var(--th-card);
	}

	.summary-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 76rpx;
		height: 76rpx;
		border-radius: 20rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent-2);
	}

	.summary-icon-svg {
		display: block;
		width: 40rpx;
		height: 40rpx;
	}

	.summary-copy {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.summary-title {
		display: block;
		color: var(--th-accent-2);
		font-size: 22rpx;
		font-weight: 800;
	}

	.summary-value {
		display: block;
		color: var(--th-tx-strong);
		font-size: 32rpx;
		font-weight: 900;
	}

	.deposit-notice {
		display: flex;
		align-items: flex-start;
		gap: 8rpx;
		margin-top: 8rpx;
		padding-top: 16rpx;
		border-top: 1rpx solid rgba(var(--th-gold-rgb), 0.16);
	}

	.deposit-notice :deep(.uni-icons) {
		flex-shrink: 0;
		margin-top: 2rpx;
	}

	.deposit-notice-text {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 19rpx;
		font-weight: 650;
		line-height: 1.35;
	}

	.section-card {
		margin-top: 20rpx;
		padding: 22rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.13);
		border-radius: 24rpx;
		background: rgba(var(--th-panel-rgb), 0.88);
		box-sizing: border-box;
	}

	.section-title {
		display: block;
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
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
		gap: 10rpx;
		margin-bottom: 16rpx;
	}

	.section-accent {
		width: 6rpx;
		height: 28rpx;
		border-radius: 999rpx;
		background: var(--th-gold);
		box-shadow: 0 0 14rpx rgba(var(--th-gold-rgb), 0.32);
	}

	.section-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: rgba(var(--th-gold-rgb), 0.12);
	}

	.steps-list,
	.rules-list {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.step-item,
	.rule-item {
		display: flex;
		gap: 14rpx;
		padding: 16rpx;
		border-radius: 16rpx;
		background: rgba(var(--th-ink-rgb), 0.035);
	}

	/* 规则条：金色 tint 底条（对照设计稿） */
	.rule-item {
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.25);
		background: rgba(var(--th-gold-rgb), 0.07);
	}

	.step-index {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 38rpx;
		height: 38rpx;
		border-radius: 12rpx;
		color: var(--th-white);
		background: var(--th-gold);
		font-size: 21rpx;
		font-weight: 900;
	}

	.rule-bullet {
		flex-shrink: 0;
		width: 8rpx;
		height: 8rpx;
		margin-top: 14rpx;
		border-radius: 50%;
		background: var(--th-gold);
		box-shadow: 0 0 12rpx rgba(var(--th-gold-rgb), 0.42);
	}

	.step-copy {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.step-title {
		color: var(--th-tx-strong);
		font-size: 24rpx;
		font-weight: 900;
	}

	.step-desc,
	.rule-text {
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.45;
	}

	.rules-card {
		background:
			linear-gradient(180deg, rgba(var(--th-gold-rgb), 0.06), transparent 38%),
			rgba(var(--th-panel-rgb), 0.88);
	}

	.bottom-pad {
		height: calc(150rpx + env(safe-area-inset-bottom));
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
