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
			<!-- 头部活动切换暂时下线：v-if 保留组件便于恢复，不渲染也不会触发请求 -->
			<activity-switcher v-if="false" :current-id="RED_MONEY_ACTIVITY_ID"  />
		</view>
		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view v-if="loading" class="state-text"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
					<!-- 进行中：倒数到本场结束；不在场次：用 queryRedMoneyTime 的 remainSeconds 倒数到下一场开始 -->
					<view v-if="running" class="hero-card">
						<text class="hero-kicker">{{ $t('redMoneyActivity.sessionRunning') }}</text>
						<text class="hero-amount">{{ countdown }}</text>
						<text class="hero-note">
							{{ $t('redMoneyActivity.heroRange', { start: period.startTime, end: period.endTime }) }}
						</text>
					</view>
					<view v-else-if="nextCountdown" class="hero-card">
						<text class="hero-kicker">{{ $t('redMoneyActivity.heroNextLabel') }}</text>
						<text class="hero-amount">{{ nextCountdown }}</text>
					</view>

					<!-- 场次与倒计时按活动列表的 timeList 本地算，时钟已用 queryRedMoneyTime 的服务器时间校准 -->
					<view class="section-card">
						<text class="section-title">{{ $t('redMoneyActivity.sessionsTitle') }}</text>
						<view class="session-grid">
							<view
								v-for="(row, index) in sessionRows"
								:key="index"
								:class="['session-chip', { 'is-running': row.running, 'is-past': row.past }]"
							>
								<text class="session-range">{{ row.startTime }} - {{ row.endTime }}</text>
								<text class="session-state">{{ sessionStateText(row) }}</text>
							</view>
						</view>
						<text v-if="!sessionRows.length" class="desc-line">{{ $t('redMoneyActivity.noSession') }}</text>
					</view>

					<view class="section-card">
						<text class="section-title">{{ $t('redMoneyActivity.howToTitle') }}</text>
						<view class="step-list">
							<view v-for="n in 4" :key="'step-' + n" class="step-row">
								<text class="step-no">{{ n }}</text>
								<text class="step-text">{{ $t('redMoneyActivity.howTo' + n) }}</text>
							</view>
						</view>
					</view>

					<view class="section-card">
						<text class="section-title">{{ $t('redMoneyActivity.rulesTitle') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.rule1') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.rule2') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.rule3') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.claimLimitBody') }}</text>
						<text class="desc-line">{{ $t('redMoneyActivity.abuseRule') }}</text>
						<view v-if="wagerExplain" class="rule-highlight">
							<text class="rule-highlight-text">{{ wagerExplain }}</text>
						</view>
						<text class="rule-final">{{ $t('redMoneyActivity.finalRule') }}</text>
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
		resolveRedMoneyCountdown,
		resolveRedMoneySchedule,
		resolveRedMoneySessions
	} from '@/utils/money-rain.js'
	import { getActivityDetailContext } from '@/utils/activity-detail-context.js'
import { queryRedMoneyTime } from '@/api/red-money.js'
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
				// 本地时钟：每秒跳一次，场次切换和倒计时都靠它重算
				nowTick: Date.now(),
				// 服务器时间 - 本地时间 的毫秒差（queryRedMoneyTime 校准用，手机时间不准也能对齐场次）
				serverOffset: 0,
				// queryRedMoneyTime 的 remainSeconds：距下一场开始秒数（进行中为 0、无场次为 null → 存 null）
				nextRemainSeconds: null,
				// 进行中场次（queryRedMoneyTime 直接给）：startTime/endTime 为 HH:mm，endRemainSeconds 为距结束秒数
				serverPeriod: null,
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
			// 进行中场次优先用接口给的 start/end/endRemainSeconds；接口没在场上时回退本地 timeList 反算
			period() {
				return this.serverPeriod || this.schedule.period
			},
			running() {
				return !!this.period
			},
			countdown() {
				return this.running ? formatCountdown(Math.max(0, this.period.remainSeconds)) : ''
			},
			// 不在场次时的倒计时：优先用接口给的 remainSeconds 走秒；
			// 接口没给（失败/无场次）就退回本地按校准时钟算
			nextCountdown() {
				if (this.running) return ''
				if (this.nextRemainSeconds != null && this.nextRemainSeconds > 0) {
					return formatCountdown(this.nextRemainSeconds)
				}
				const next = resolveRedMoneyCountdown(this.config.timeList, this.nowTick)
				if (next && !next.running && next.seconds > 0) return formatCountdown(next.seconds)
				return ''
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
				this.nowTick = Date.now() + this.serverOffset
			this._clock = setInterval(() => {
				this.nowTick = Date.now() + this.serverOffset
				// 进行中本场走秒到结束，归零后回接口切「下一场」
				if (this.serverPeriod) {
					this.serverPeriod.remainSeconds = Math.max(0, this.serverPeriod.remainSeconds - 1)
					if (this.serverPeriod.remainSeconds <= 0) this.syncServerTime()
				}
				// 下一场倒计时走秒，归零后重新拉接口刷新「进行中/下一场」状态
				if (this.nextRemainSeconds != null && this.nextRemainSeconds > 0) {
					this.nextRemainSeconds -= 1
					if (this.nextRemainSeconds <= 0) this.syncServerTime()
				}
			}, 1000)
			},
			// 服务器时间校准：场次配置的 HH:mm 和后端判断用的是服务器时钟，
			// 手机本地时间不准会导致「进行中」高亮和倒计时跟实际对不上。
			// queryRedMoneyTime 免登录，拿一次 nowTime 算出毫秒差，之后走秒全在本地。
			// 顺带取 remainSeconds（距下一场开始秒数，进行中为 0、无场次为 null）
			syncServerTime() {
				queryRedMoneyTime()
					.then((data) => {
						const text = data && data.nowTime ? String(data.nowTime).trim() : ''
						// "yyyy-MM-dd HH:mm:ss" → Date（换 / 分隔，iOS Safari 才认）
						const parsed = text ? new Date(text.replace(/-/g, '/')) : null
						if (parsed && !Number.isNaN(parsed.getTime())) {
							this.serverOffset = parsed.getTime() - Date.now()
							this.nowTick = Date.now() + this.serverOffset
						}
						const remain = data ? data.remainSeconds : null
						const secs = remain === null || remain === undefined || remain === '' ? null : Number(remain)
						this.nextRemainSeconds = Number.isFinite(secs) && secs > 0 ? Math.floor(secs) : null
						// 进行中场次：后端直接给 endRemainSeconds（不在进行中为空），据此判断是否用接口时段
						const endRaw = data ? data.endRemainSeconds : null
						const endSecs = endRaw === null || endRaw === undefined || endRaw === '' ? null : Number(endRaw)
						if (Number.isFinite(endSecs) && endSecs >= 0) {
							this.serverPeriod = {
								startTime: String((data && data.startTime) || ''),
								endTime: String((data && data.endTime) || ''),
								remainSeconds: Math.max(0, Math.floor(endSecs))
							}
						} else {
							// 不在进行中：清空，让 period/running/countdown 回退到本地 timeList
							this.serverPeriod = null
						}
					})
					.catch(() => {})
			},
			sessionStateText(row) {
				if (row.running) return this.$t('redMoneyActivity.runningTag')
				if (row.past) return this.$t('redMoneyActivity.statusEnded')
				return this.$t('redMoneyActivity.statusUpcoming')
			},
			stopClock() {
				if (!this._clock) return
				clearInterval(this._clock)
				this._clock = null
			},
			load() {
				// 不管配置走缓存还是接口，都先用服务器系统时间校准时钟
				this.syncServerTime()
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
				// 活动详情返回统一落首页
				reLaunchWithProgress({ url: '/home' })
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

/* 每日场次：2 列状态小卡，每张卡 = 时间段 + 状态小字；进行中金底提亮，已过变暗 */
.session-grid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 12rpx;
}

.session-chip {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8rpx;
	padding: 20rpx 12rpx;
	border: 1rpx solid transparent;
	border-radius: 16rpx;
	background: rgba(var(--th-tx-rgb), 0.045);
}

.session-range {
	color: rgba(var(--th-tx-rgb), 0.85);
	font-size: 27rpx;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
	letter-spacing: 1rpx;
}

.session-state {
	color: rgba(var(--th-tx-rgb), 0.45);
	font-size: 21rpx;
	font-weight: 600;
	letter-spacing: 0.5rpx;
}

.session-chip.is-past {
	background: rgba(var(--th-tx-rgb), 0.02);
}

.session-chip.is-past .session-range {
	color: rgba(var(--th-tx-rgb), 0.32);
	font-weight: 600;
}

.session-chip.is-past .session-state {
	color: rgba(var(--th-tx-rgb), 0.3);
}

.session-chip.is-running {
	border-color: rgba(212, 180, 117, 0.32);
	background: rgba(212, 180, 117, 0.08);
}

.session-chip.is-running .session-range {
	color: #E5CFA4;
}

.session-chip.is-running .session-state {
	color: rgba(212, 180, 117, 0.85);
}

/* ── 怎么抢：时序步骤条（编号徽章 + 文案），与其它详情页规则编号统一 ── */
.step-list {
	display: flex;
	flex-direction: column;
	gap: 14rpx;
}

.step-row {
	display: flex;
	align-items: flex-start;
	gap: 14rpx;
	padding: 14rpx 16rpx;
	box-sizing: border-box;
	border-left: 2rpx solid rgba(212, 180, 117, 0.22);
	border-radius: 0 12rpx 12rpx 0;
	background: linear-gradient(90deg, rgba(226, 190, 122, 0.07) 0%, rgba(255, 255, 255, 0.02) 50%, rgba(255, 255, 255, 0.02) 100%);
}

.step-no {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	width: 36rpx;
	height: 36rpx;
	margin-top: 2rpx;
	border: 1rpx solid rgba(226, 190, 122, 0.3);
	border-radius: 8rpx;
	background: rgba(226, 190, 122, 0.16);
	color: #EBCA93;
	font-size: 21rpx;
	font-weight: 700;
	line-height: 1;
}

.step-text {
	flex: 1;
	min-width: 0;
	color: rgba(var(--th-tx-rgb), 0.72);
	font-size: 23rpx;
	font-weight: 400;
	line-height: 1.6;
}

/* ── 打码示例：整条金底高亮，突出「金额 × 倍数 = 流水」的算式 ── */
.rule-highlight {
	margin-top: 14rpx;
	padding: 14rpx 16rpx;
	border-radius: 12rpx;
	background: rgba(255, 255, 255, 0.03);
}

.rule-highlight-text {
	color: rgba(212, 180, 117, 0.9);
	font-size: 23rpx;
	font-weight: 600;
	line-height: 1.6;
}

/* 收尾免责行：上分隔线 + 弱化灰，跟正文规则区分开 */
.rule-final {
	display: block;
	margin-top: 20rpx;
	padding-top: 18rpx;
	border-top: 1rpx solid rgba(var(--th-tx-rgb), 0.1);
	color: rgba(var(--th-tx-rgb), 0.5);
	font-size: 21rpx;
	line-height: 1.7;
}
</style>
