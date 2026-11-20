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
			<!-- 头部活动切换暂时下线：v-if 保留组件便于恢复，不渲染也不会触发请求 -->
			<activity-switcher v-if="false" :current-id="24"  />
		</view>
		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view v-if="loading" class="state-text"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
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
	import { getLocale } from '@/i18n/index.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'

	/* 后台几个文案字段（activityName / description）是运营手填的**单语言**字符串，
	   这条活动填的是中文。西语、英语页面直接显示就会穿帮（页头标题、页底描述都会是中文），
	   所以统一在这里挡一道：非中文语种下，含中文的字段一律走 i18n 兜底。 */
	const CJK_TEXT = /[\u3400-\u9FFF]/
	function isChineseLocale() {
		return /^zh/i.test(String(getLocale() || ''))
	}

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
				const name = String(this.info.activityName || '').trim()
				if (name && (isChineseLocale() || !CJK_TEXT.test(name))) return name
				return this.$t('lossReliefActivity.title')
			},
			levels() {
				return Array.isArray(this.info.levels) ? this.info.levels : []
			},
			extraDescHtml() {
				const raw = String(this.info.description || '').trim()
				if (!raw) return ''
				const text = raw.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
				const title = String(this.info.activityName || this.$t('lossReliefActivity.title')).trim()
				if (!text || text === title) return ''
				/* 这条活动的 description 就是中文「亏损救济金」（2026-11-20 用户截图实锤：
				   规则卡末尾多出一块中文）。本页规则已全部走 i18n（ruleLossTitle 等），
				   不依赖后端描述，所以非中文语种下含中文就整段不渲染。 */
				if (!isChineseLocale() && CJK_TEXT.test(text)) return ''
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
				reLaunchWithProgress({ url: '/home' })
			}
		}
	}
</script>

<style scoped>
@import './campaign-detail.css';

.relief-tier {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 20rpx;
	margin-bottom: 14rpx;
	padding: 22rpx 24rpx;
	border: 1rpx solid rgba(255, 255, 255, 0.05);
	border-radius: 12rpx;
	background: rgba(255, 255, 255, 0.03);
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
	color: rgba(var(--th-tx-rgb), 0.58);
	font-size: 23rpx;
	letter-spacing: 0.5rpx;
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
	font-weight: 700;
}

.tier-wager {
	padding: 4rpx 14rpx;
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.06);
	color: rgba(var(--th-tx-rgb), 0.65);
	font-size: 21rpx;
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
	font-weight: 700;
	line-height: 1;
}

.tier-rate-unit {
	font-size: 24rpx;
	font-weight: 600;
}

.rule-lead {
	display: block;
	margin-top: 16rpx;
	padding-bottom: 14rpx;
	border-bottom: 1rpx solid rgba(255, 255, 255, 0.06);
	color: rgba(var(--th-tx-rgb), 0.86);
	font-size: 24rpx;
	font-weight: 600;
	line-height: 1.5;
}

.rule-block {
	display: flex;
	flex-direction: column;
	gap: 12rpx;
	margin-top: 16rpx;
	padding: 18rpx 20rpx;
	box-sizing: border-box;
	border-radius: 12rpx;
	background: rgba(255, 255, 255, 0.03);
}

.rule-head {
	padding-left: 14rpx;
	border-left: 4rpx solid rgba(212, 180, 117, 0.6);
	color: rgba(var(--th-tx-rgb), 0.92);
	font-size: 26rpx;
	font-weight: 600;
	line-height: 1.4;
}

.rule-body {
	display: flex;
	flex-direction: column;
	gap: 10rpx;
	padding-left: 19rpx;
}

.rule-line {
	color: rgba(var(--th-tx-rgb), 0.72);
	font-size: 23rpx;
	font-weight: 400;
	line-height: 1.65;
}
</style>
