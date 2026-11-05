<template>
	<view class="campaign-page">
		<view class="page-bg"></view>
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ titleText }}</text>
				<text class="header-subtitle">{{ $t('lossReliefActivity.subtitle') }}</text>
			</view>
			<activity-switcher :current-id="24" />
		</view>
		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view v-if="loading" class="state-text"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
					<image v-if="bannerUrl" class="banner" :src="bannerUrl" mode="widthFix" />
					<view class="section-card">
						<text class="section-title">{{ $t('lossReliefActivity.levels') }}</text>
						<view v-for="(level, index) in levels" :key="index" class="relief-tier">
							<view class="tier-copy">
								<text class="tier-label">{{ $t('lossReliefActivity.lossLimit') }}</text>
								<view class="tier-amount-row">
									<text class="tier-amount">{{ money(level.lossAmountLimit) }}</text>
									<text v-if="maxNum(level) > 0" class="tier-wager">{{ $t('lossReliefActivity.tierMax', { n: money(level.maxReliefAmount) }) }}</text>
									<text v-if="wagerNum(level) > 0" class="tier-wager">{{ $t('lossReliefActivity.tierWager', { n: wagerNum(level) }) }}</text>
								</view>
							</view>
							<view class="tier-rate">
								<text class="tier-rate-num">{{ rateNum(level) }}</text>
								<text class="tier-rate-unit">%</text>
							</view>
						</view>
					</view>
					<view class="section-card">
						<text class="section-title">{{ $t('lossReliefActivity.rules') }}</text>
						<text class="rule-lead">{{ $t('lossReliefActivity.ruleLead') }}</text>
						<view class="rule-block">
							<text class="rule-head">{{ $t('lossReliefActivity.ruleLossTitle') }}</text>
							<view class="rule-body">
								<text class="rule-line">{{ $t('lossReliefActivity.ruleLossBody') }}</text>
								<text class="rule-line">{{ $t('lossReliefActivity.ruleLossNote') }}</text>
							</view>
						</view>
						<view class="rule-block">
							<text class="rule-head">{{ $t('lossReliefActivity.rulePayTitle') }}</text>
							<view class="rule-body">
								<text class="rule-line">{{ $t('lossReliefActivity.rulePayTime') }}</text>
								<text class="rule-line">{{ $t('lossReliefActivity.rulePayAmount') }}</text>
								<text class="rule-line">{{ $t('lossReliefActivity.rulePayOnce') }}</text>
							</view>
						</view>
						<view class="rule-block">
							<text class="rule-head">{{ $t('lossReliefActivity.ruleTierTitle') }}</text>
							<view class="rule-body">
								<text class="rule-line">{{ $t('lossReliefActivity.ruleTierHit') }}</text>
								<text class="rule-line">{{ $t('lossReliefActivity.ruleTierCap') }}</text>
							</view>
						</view>
						<view class="rule-block">
							<text class="rule-head">{{ $t('lossReliefActivity.ruleWithdrawTitle') }}</text>
							<view class="rule-body">
								<text class="rule-line">{{ $t('lossReliefActivity.ruleWithdrawUse') }}</text>
								<text class="rule-line">{{ $t('lossReliefActivity.ruleWithdrawWager') }}</text>
								<text class="rule-line">{{ $t('lossReliefActivity.ruleWithdrawInvalid') }}</text>
							</view>
						</view>
						<view v-if="extraDescHtml" class="desc html-desc" v-html="extraDescHtml"></view>
					</view>
				</template>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { queryLossRelief } from '@/api/campaigns.js'
	import { siteConfig } from '@/config/config.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'

	export default {
		components: { ActivitySwitcher },
		data() {
			return {
				loading: true,
				info: {}
			}
		},
		computed: {
			titleText() {
				return this.info.activityName || this.$t('lossReliefActivity.title')
			},
			levels() {
				return Array.isArray(this.info.levels) ? this.info.levels : []
			},
			bannerUrl() {
				return this.buildImageUrl(this.info.imgUrl)
			},
			extraDescHtml() {
				const raw = String(this.info.description || '').trim()
				if (!raw) return ''
				const text = raw.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
				const title = String(this.info.activityName || this.$t('lossReliefActivity.title')).trim()
				if (!text || text === title) return ''
				return raw
			}
		},
		created() {
			this.load()
		},
		onLoad() {
			if (!this.info || !Object.keys(this.info).length) this.load()
		},
		methods: {
			money(value) {
				const num = Number(value)
				const safe = Number.isFinite(num) ? num : 0
				return '$' + safe.toLocaleString('en-US', {
					minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
			},
			buildImageUrl(path) {
				if (!path) return ''
				if (/^https?:\/\//.test(path)) return path
				const base = String(siteConfig.imageBaseUrl || '').replace(/\/$/, '')
				const cleanPath = path.startsWith('/') ? path : '/' + path
				return base + cleanPath
			},
			rateNum(level) {
				const rate = Number(level && level.reliefRate)
				return Number.isFinite(rate) ? rate : 0
			},
			maxNum(level) {
				const max = Number(level && level.maxReliefAmount)
				return Number.isFinite(max) ? max : 0
			},
			wagerNum(level) {
				const wager = Number(level && level.betAmountLimit)
				return Number.isFinite(wager) ? wager : 0
			},
			load() {
				this.loading = true
				queryLossRelief()
					.then((data) => { this.info = data || {} })
					.catch(() => { this.info = {} })
					.finally(() => { this.loading = false })
			},
			goBack() {
				startDualPageSlide('back')
				reLaunchWithProgress({ url: '/promotions' })
			}
		}
	}
</script>

<style scoped>
@import './campaign-detail.css';

.banner {
	display: block;
	width: 100%;
	margin-bottom: 24rpx;
	border: 1rpx solid rgba(var(--th-gold-rgb), 0.28);
	border-radius: 26rpx;
}

.relief-tier {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 20rpx;
	margin-bottom: 14rpx;
	padding: 22rpx 24rpx;
	border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
	border-radius: 20rpx;
	background:
		linear-gradient(180deg, rgba(var(--th-gold-rgb), 0.05), rgba(var(--th-gold-rgb), 0.01)),
		rgba(var(--th-ink-rgb), 0.05);
}

.relief-tier:last-child {
	margin-bottom: 0;
}

.tier-copy {
	flex: 1;
	min-width: 0;
}

.tier-label {
	display: block;
	color: rgba(var(--th-tx-rgb), 0.6);
	font-size: 22rpx;
	letter-spacing: 1rpx;
}

.tier-amount-row {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 12rpx;
	margin-top: 6rpx;
}

.tier-amount {
	color: var(--th-tx);
	font-size: 34rpx;
	font-weight: 800;
}

.tier-wager {
	padding: 4rpx 14rpx;
	border: 1rpx solid rgba(var(--th-gold-rgb), 0.35);
	border-radius: 999rpx;
	color: rgba(var(--th-tx-rgb), 0.7);
	font-size: 20rpx;
	white-space: nowrap;
}

.tier-rate {
	flex-shrink: 0;
	display: flex;
	align-items: baseline;
	gap: 2rpx;
	color: var(--th-gold);
}

.tier-rate-num {
	font-size: 44rpx;
	font-weight: 800;
	line-height: 1;
	text-shadow: 0 0 18rpx rgba(var(--th-gold-rgb), 0.3);
}

.tier-rate-unit {
	font-size: 24rpx;
	font-weight: 700;
}

.rule-lead {
	display: block;
	margin-top: 16rpx;
	padding-bottom: 14rpx;
	border-bottom: 1rpx solid rgba(var(--th-gold-rgb), 0.16);
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 24rpx;
	font-weight: 800;
	line-height: 1.5;
}

.rule-block {
	display: flex;
	flex-direction: column;
	gap: 12rpx;
	margin-top: 16rpx;
	padding: 18rpx 20rpx;
	box-sizing: border-box;
	border: 1rpx solid rgba(var(--th-gold-rgb), 0.14);
	border-radius: 16rpx;
	background: rgba(var(--th-gold-rgb), 0.05);
}

.rule-head {
	padding-left: 14rpx;
	border-left: 5rpx solid rgba(var(--th-gold-rgb), 0.6);
	color: #f6d98a;
	font-size: 25rpx;
	font-weight: 900;
	line-height: 1.4;
}

.rule-body {
	display: flex;
	flex-direction: column;
	gap: 10rpx;
	padding-left: 19rpx;
}

.rule-line {
	color: rgba(var(--th-tx-rgb), 0.78);
	font-size: 22rpx;
	font-weight: 600;
	line-height: 1.6;
}
</style>
