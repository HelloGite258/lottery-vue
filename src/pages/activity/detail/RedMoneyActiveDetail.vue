<template>
	<view class="campaign-page">
		<view class="page-bg"></view>
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ titleText }}</text>
				<text class="header-subtitle">{{ $t('redMoneyActivity.subtitle') }}</text>
			</view>
			<activity-switcher :current-id="RED_MONEY_ACTIVITY_ID" />
		</view>
		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view v-if="loading" class="state-text"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
					<!-- 主卡只在本场进行中时出现：不在场次时页面直接从场次列表开始，不放「未开始」的空卡 -->
					<view v-if="running" class="hero-card">
						<text class="hero-kicker">{{ $t('redMoneyActivity.sessionRunning') }}</text>
						<text class="hero-amount">{{ countdown }}</text>
						<text class="hero-note">
							{{ $t('redMoneyActivity.heroRange', { start: period.startTime, end: period.endTime }) }}
						</text>
					</view>

					<!-- 场次与倒计时全部按活动列表的 timeList 本地算，不请求 queryRedMoney -->
					<view class="section-card">
						<text class="section-title">{{ $t('redMoneyActivity.sessionsTitle') }}</text>
						<view
							v-for="(row, index) in sessionRows"
							:key="index"
							:class="['session-row', { 'is-running': row.running, 'is-past': row.past }]"
						>
							<text class="session-range">{{ row.startTime }} - {{ row.endTime }}</text>
							<text v-if="row.running" class="session-tag">{{ $t('redMoneyActivity.runningTag') }}</text>
						</view>
						<text v-if="!sessionRows.length" class="desc-line">{{ $t('redMoneyActivity.noSession') }}</text>
					</view>

					<view class="section-card">
						<text class="section-title">{{ $t('redMoneyActivity.howToTitle') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.howTo1') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.howTo2') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.howTo3') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.howTo4') }}</text>
					</view>

					<view class="section-card">
						<text class="section-title">{{ $t('redMoneyActivity.rulesTitle') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.rule1') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.rule2') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.rule3') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.claimLimitBody') }}</text>
						<text v-if="wagerExplain" class="desc-line">{{ wagerExplain }}</text>
					</view>
				</template>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { getGiftList } from '@/api/promotions.js'
	import {
		RED_MONEY_ACTIVITY_ID,
		formatCountdown,
		parseRedMoneyConfig,
		resolveRedMoneySchedule,
		resolveRedMoneySessions
	} from '@/utils/money-rain.js'
	import { getActivityDetailContext } from '@/utils/activity-detail-context.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'

	export default {
		components: { ActivitySwitcher },
		data() {
			return {
				RED_MONEY_ACTIVITY_ID,
				loading: true,
				activityTitle: '',
				// 活动列表 params 解出来的配置，timeList = 每天的固定场次 [{ startTime, endTime }]
				config: { minReward: 0, maxReward: 0, betAmountLimit: 0, timeList: [] },
				// 本地时钟：每秒跳一次，场次切换和倒计时都靠它重算，不联网
				nowTick: Date.now(),
				_clock: null,
				_booted: false
			}
		},
		computed: {
			titleText() {
				return this.activityTitle || this.$t('redMoneyActivity.title')
			},
			schedule() {
				return resolveRedMoneySchedule(this.config.timeList, this.nowTick)
			},
			period() {
				return this.schedule.period
			},
			running() {
				return !!this.period
			},
			countdown() {
				return this.running ? formatCountdown(this.period.remainSeconds) : ''
			},
			// 场次卡：直接把每天的时间段全列出来（进行中的那条高亮）
			sessionRows() {
				return resolveRedMoneySessions(this.config.timeList, this.nowTick)
			},
			wagerExplain() {
				const odd = Number(this.config.betAmountLimit)
				if (!Number.isFinite(odd) || odd <= 0) return ''
				const sample = 10
				const oddText = odd % 1 === 0 ? String(odd) : String(Math.round(odd * 100) / 100)
				return this.$t('redMoneyActivity.withdrawTurnover', {
					amount: this.money(sample),
					odd: oddText,
					turnover: this.money(sample * odd)
				})
			}
		},
		created() {
			this.boot((this.$route && this.$route.query) || {})
		},
		onLoad(options = {}) {
			this.boot(options)
		},
		mounted() {
			this.startClock()
		},
		beforeUnmount() {
			this.stopClock()
		},
		methods: {
			boot(options) {
				// created 与 onLoad 都会调一次，只认第一次
				if (this._booted) return
				this._booted = true
				const raw = options && options.title != null ? String(options.title) : ''
				let title = raw
				try {
					title = decodeURIComponent(raw)
				} catch (error) {
					title = raw
				}
				this.activityTitle = title
				this.load()
			},
			startClock() {
				if (this._clock) return
				this.nowTick = Date.now()
				this._clock = setInterval(() => {
					this.nowTick = Date.now()
				}, 1000)
			},
			stopClock() {
				if (!this._clock) return
				clearInterval(this._clock)
				this._clock = null
			},
			load() {
				// 1) 从活动页点进来时，列表那条活动（带 params）已经存在本地，直接复用，零请求
				const cached = getActivityDetailContext('red-money')
				const cachedConfig = parseRedMoneyConfig(cached && cached.params)
				if (cachedConfig.timeList.length) {
					this.applyConfig(cachedConfig, cached && cached.title)
					this.loading = false
					return
				}
				// 2) 直接打开本页（刷新/外链）时，用活动页同一个列表接口取一次配置，不碰 queryRedMoney
				getGiftList()
					.then((data) => {
						const item = this.extractList(data).find((row) => (
							Number(row && row.id) === Number(RED_MONEY_ACTIVITY_ID)
						))
						if (item) this.applyConfig(parseRedMoneyConfig(item.params), item.title)
					})
					.catch(() => {})
					.finally(() => {
						this.loading = false
					})
			},
			applyConfig(config, title) {
				this.config = config
				if (!this.activityTitle && title) this.activityTitle = String(title)
			},
			extractList(data) {
				if (Array.isArray(data)) return data
				if (!data || typeof data !== 'object') return []
				if (Array.isArray(data.data)) return data.data
				if (Array.isArray(data.records)) return data.records
				if (Array.isArray(data.list)) return data.list
				return []
			},
			goBack() {
				startDualPageSlide('back')
				// 回活动列表页签（activityTab=1 是 VIP 页签，别的活动详情页也都回 /promotions）
				reLaunchWithProgress({ url: '/promotions' })
			},
			money(value) {
				const num = Number(value)
				const safe = Number.isFinite(num) ? num : 0
				return '$' + safe.toLocaleString('en-US', {
					minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
			}
		}
	}
</script>

<style scoped>
@import './campaign-detail.css';

/* 进行中主卡：倒计时更大更聚焦，数字等宽避免每秒抖动 */
.hero-card > .hero-amount {
	font-size: 84rpx;
	font-variant-numeric: tabular-nums;
}

.hero-card > .hero-amount::after {
	margin-top: 18rpx;
}

.hero-note {
	display: block;
	margin-top: 12rpx;
	color: rgba(var(--th-tx-rgb), 0.7);
	font-size: 24rpx;
	letter-spacing: 0.5rpx;
}

/* 每日场次：一行一个时间段，进行中的那条金色高亮并整行提亮 */
.session-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 17rpx 0;
	border-bottom: 1rpx dashed rgba(var(--th-tx-rgb), 0.12);
}

.session-row:last-child {
	border-bottom: none;
	padding-bottom: 2rpx;
}

.session-row:first-child {
	padding-top: 4rpx;
}

.session-range {
	color: rgba(var(--th-tx-rgb), 0.82);
	font-size: 27rpx;
	font-weight: 600;
	font-variant-numeric: tabular-nums;
	letter-spacing: 1rpx;
}

.session-row.is-past .session-range {
	color: rgba(var(--th-tx-rgb), 0.36);
	font-weight: 500;
}

.session-row.is-running {
	padding-left: 16rpx;
	padding-right: 16rpx;
	margin: 0 -16rpx;
	border-radius: 16rpx;
	border-bottom-color: transparent;
	background: linear-gradient(90deg, rgba(var(--th-gold-rgb), 0.14), rgba(var(--th-gold-rgb), 0.04));
}

.session-row.is-running + .session-row {
	border-top: none;
}

.session-row.is-running .session-range {
	color: var(--th-gold);
	font-weight: 800;
}

.session-tag {
	padding: 5rpx 16rpx;
	border: 1rpx solid rgba(var(--th-gold-rgb), 0.45);
	border-radius: 999rpx;
	background: rgba(var(--th-gold-rgb), 0.12);
	color: var(--th-gold);
	font-size: 20rpx;
	font-weight: 700;
	letter-spacing: 0.5rpx;
}
</style>
