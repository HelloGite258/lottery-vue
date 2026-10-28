<template>
	<view class="campaign-page">
		<view class="page-bg"></view>
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ titleText }}</text>
				<text class="header-subtitle">{{ periodText }}</text>
			</view>
			<activity-switcher :current-id="24" />
		</view>
		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view v-if="loading" class="state-text"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
					<view class="hero-card">
						<text class="hero-kicker">{{ $t('lossReliefActivity.reliefAmount') }}</text>
						<text class="hero-amount">{{ money(info.reliefAmount) }}</text>
						<view class="stat-row">
							<view class="stat">
								<text class="stat-label">{{ $t('lossReliefActivity.currentLoss') }}</text>
								<text class="stat-value">{{ money(info.currentLoss) }}</text>
							</view>
							<view class="stat">
								<text class="stat-label">{{ $t('lossReliefActivity.period') }}</text>
								<text class="stat-value">{{ rangeText }}</text>
							</view>
						</view>
					</view>
					<view class="cta" :class="{ 'is-disabled': !canReceive || receiving }" @tap="receive">
						<text>{{ ctaText }}</text>
					</view>
					<!-- 今日资金判断：领取昨日救济金前，按今日余额/提现/充值判断是否达标 -->
					<view v-if="gate.hasData" :class="['gate-card', gate.passed ? 'is-pass' : 'is-block']">
						<view class="gate-head">
							<text class="section-title">{{ $t('lossReliefActivity.checkTitle') }}</text>
							<view :class="['gate-pill', gate.passed ? 'is-pass' : 'is-block']">
								<text>{{ gate.passed ? $t('lossReliefActivity.checkPass') : $t('lossReliefActivity.checkFail') }}</text>
							</view>
						</view>
						<view class="gate-row">
							<text class="gate-label">{{ $t('lossReliefActivity.checkBalance') }}</text>
							<text class="gate-value">{{ money(gate.balance) }}</text>
						</view>
						<view class="gate-row">
							<text class="gate-label">{{ $t('lossReliefActivity.checkWithdraw') }}</text>
							<text class="gate-value is-plus">+{{ money(gate.withdraw) }}</text>
						</view>
						<view class="gate-row">
							<text class="gate-label">{{ $t('lossReliefActivity.checkDeposit') }}</text>
							<text class="gate-value is-minus">-{{ money(gate.deposit) }}</text>
						</view>
						<view class="gate-total">
							<text class="gate-total-label">{{ $t('lossReliefActivity.checkValue') }}</text>
							<text class="gate-total-value">{{ money(gate.value) }}</text>
						</view>
						<text class="gate-note">{{ $t('lossReliefActivity.checkNote', { n: gate.threshold }) }}</text>
						<text class="gate-note">{{ $t('lossReliefActivity.checkWindow', { time: gate.checkTime }) }}</text>
					</view>
					<view class="section-card">
						<text class="section-title">{{ $t('lossReliefActivity.levels') }}</text>
						<view
							v-for="(level, index) in levels"
							:key="index"
							:class="['relief-tier', { 'is-hit': level.hit }]"
						>
							<view class="tier-copy">
								<text class="tier-label">{{ $t('lossReliefActivity.lossLimit') }}</text>
								<view class="tier-amount-row">
									<text class="tier-amount">{{ money(level.lossAmountLimit) }}</text>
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
						<text class="desc-line">{{ $t('lossReliefActivity.rulePeriod', { period: periodText }) }}</text>
						<text class="desc-line">{{ $t('lossReliefActivity.ruleHit') }}</text>
						<text class="desc-line">{{ $t('lossReliefActivity.ruleCheck', { n: gate.threshold }) }}</text>
						<text class="desc-line">{{ $t('lossReliefActivity.ruleWindow') }}</text>
						<text class="desc-line">{{ $t('lossReliefActivity.ruleOnce') }}</text>
						<text class="desc-line">{{ $t('lossReliefActivity.ruleWager') }}</text>
						<view v-if="extraDescHtml" class="desc html-desc" v-html="extraDescHtml"></view>
					</view>
				</template>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { queryLossRelief, receiveLossRelief } from '@/api/campaigns.js'
	import { isLoggedIn, getAuthSession } from '@/utils/auth-storage.js'
	import { showLoginRequiredConfirm } from '@/utils/auth-navigation.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'

	export default {
		components: { ActivitySwitcher },
		data() {
			return {
				loading: true,
				receiving: false,
				info: {}
			}
		},
		computed: {
			titleText() {
				return this.info.activityName || this.$t('lossReliefActivity.title')
			},
			periodText() {
				return Number(this.info.periodType) === 2
					? this.$t('lossReliefActivity.periodWeekly')
					: this.$t('lossReliefActivity.periodDaily')
			},
			rangeText() {
				const start = this.info.periodStart || ''
				const end = this.info.periodEnd || ''
				return start && end ? `${start} ~ ${end}` : this.periodText
			},
			levels() {
				return Array.isArray(this.info.levels) ? this.info.levels : []
			},
			canReceive() {
				if (this.info.claimed) return false
				// 今日资金未达标时前端也拦住（后端同样会校验，这里只影响按钮态）
				if (this.gate.hasData && !this.gate.passed) return false
				return !!this.info.canClaim
			},
			hasRelief() {
				return Number(this.info.reliefAmount || 0) > 0
			},
			/**
			 * 今日资金判断
			 * 判断值 = 今日可用余额 + 今日成功提现总额 - 今日成功充值总额
			 * 判断值 < 门槛(默认 10) 可领；>= 门槛 不可领
			 * 字段兼容多种命名，后端任选其一返回即可；若后端直接给判断值则优先使用
			 */
			gate() {
				const info = this.info || {}
				const threshold = this.pickNum(info, ['checkThreshold', 'threshold', 'qualifyAmount'])
				const direct = this.pickNum(info, ['checkValue', 'judgeValue', 'eligibilityValue'])
				const balance = this.pickNum(info, ['todayBalance', 'availableBalance', 'currentBalance', 'balance'])
				const withdraw = this.pickNum(info, ['todayWithdrawAmount', 'todayWithdraw', 'withdrawAmountToday'])
				const deposit = this.pickNum(info, ['todayDepositAmount', 'todayDeposit', 'depositAmountToday'])
				const limit = threshold != null ? threshold : 10
				let value = direct
				let hasData = false
				if (value != null) {
					hasData = true
				} else if (balance != null && withdraw != null && deposit != null) {
					value = balance + withdraw - deposit
					hasData = true
				}
				return {
					hasData,
					threshold: limit,
					balance: balance != null ? balance : 0,
					withdraw: withdraw != null ? withdraw : 0,
					deposit: deposit != null ? deposit : 0,
					value: value != null ? value : 0,
					passed: hasData ? value < limit : false,
					checkTime: this.checkTimeText(info)
				}
			},
			ctaText() {
				if (this.info.claimed) return this.$t('lossReliefActivity.claimed')
				if (this.canReceive) return this.$t('lossReliefActivity.claim')
				if (this.gate.hasData && !this.gate.passed) return this.$t('lossReliefActivity.checkFailCta')
				if (!this.hasRelief) return this.$t('lossReliefActivity.noRelief')
				return this.$t('lossReliefActivity.cannotClaim')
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
			/** 从多个候选字段名里取第一个有效数字，取不到返回 null（区别于 0） */
			pickNum(source, keys) {
				if (!source) return null
				for (let i = 0; i < keys.length; i++) {
					const raw = source[keys[i]]
					if (raw == null || raw === '') continue
					const num = Number(raw)
					if (Number.isFinite(num)) return num
				}
				return null
			},
			/** 资格检查时点文案：优先用后端给的检查时间，否则用当前本地时间 */
			checkTimeText(info) {
				const raw = info.checkTime || info.statTime || info.queryTime || ''
				const text = String(raw).trim()
				if (!text) {
					const now = new Date()
					const pad = (n) => (n < 10 ? '0' + n : String(n))
					return `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
				}
				// "2026-10-26 15:20:31" / "2026-10-26T15:20:31" → 只留时分秒
				const matched = text.match(/(\d{2}:\d{2})(:\d{2})?/)
				return matched ? matched[0] : text
			},
			/** 档位救济比例（数字部分，% 在模板里） */
			rateNum(level) {
				const rate = Number(level && level.reliefRate)
				return Number.isFinite(rate) ? rate : 0
			},
			/** 档位打码倍数，<=0 视为无要求不展示 */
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
			receive() {
				if (!this.canReceive || this.receiving) return
				if (!isLoggedIn(getAuthSession())) {
					showLoginRequiredConfirm({ mode: 'login' })
					return
				}
				this.receiving = true
				receiveLossRelief()
					.then((amount) => {
						uni.showToast({ title: this.money(amount), icon: 'success' })
						this.load()
					})
					.catch(() => {})
					.finally(() => { this.receiving = false })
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

/* ── 今日资金判断卡 ─────────────────────────────────── */
.gate-card {
	position: relative;
	margin-top: 24rpx;
	margin-bottom: 24rpx;
	padding: 26rpx 28rpx;
	border: 1rpx solid rgba(var(--th-gold-rgb), 0.28);
	border-radius: 26rpx;
	background:
		linear-gradient(160deg, rgba(var(--th-gold-rgb), 0.07), rgba(var(--th-gold-rgb), 0) 42%),
		rgba(var(--th-panel-rgb), 0.92);
	backdrop-filter: blur(12px);
	box-shadow: 0 10rpx 28rpx rgba(var(--th-shadow-rgb), 0.18);
	animation: rise-in 0.45s ease 0.1s both;
}

.gate-card.is-block {
	border-color: rgba(var(--th-danger-rgb), 0.34);
}

.gate-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 16rpx;
}

.gate-head .section-title {
	margin-bottom: 0;
}

.gate-pill {
	padding: 5rpx 18rpx;
	border-radius: 999rpx;
	font-size: 22rpx;
	font-weight: 900;
	line-height: 1.5;
}

/* 实心金底 + 深色字，对齐活动切换器“当前”徽章的配色惯例 */
.gate-pill.is-pass {
	color: #231500;
	background: var(--th-gold);
}

.gate-pill.is-block {
	color: #ffffff;
	background: rgba(var(--th-danger-rgb), 0.9);
}

.gate-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 13rpx 0;
	border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
}

.gate-label {
	color: rgba(var(--th-tx-rgb), 0.72);
	font-size: 26rpx;
}

.gate-value {
	color: rgba(var(--th-tx-rgb), 0.92);
	font-size: 26rpx;
	font-weight: 600;
}

.gate-value.is-plus {
	color: var(--th-gold);
}

.gate-value.is-minus {
	color: rgba(var(--th-danger-rgb), 0.9);
}

.gate-total {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	margin-top: 18rpx;
}

.gate-total-label {
	color: rgba(var(--th-tx-rgb), 0.82);
	font-size: 26rpx;
	font-weight: 600;
}

.gate-total-value {
	color: var(--th-gold);
	font-size: 40rpx;
	font-weight: 800;
	letter-spacing: 0.5rpx;
}

.gate-card.is-block .gate-total-value {
	color: rgba(var(--th-danger-rgb), 0.95);
}

.gate-note {
	display: block;
	margin-top: 10rpx;
	color: rgba(var(--th-tx-rgb), 0.55);
	font-size: 22rpx;
	line-height: 1.6;
}

/* ── 救济档位：左侧门槛金额 + 打码徽章，右侧救济比例 ── */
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
	transition: border-color 0.2s ease;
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

/* 命中档：金框高亮，比例变为实心金徽章 */
.relief-tier.is-hit {
	border-color: rgba(var(--th-gold-rgb), 0.85);
	background:
		linear-gradient(135deg, rgba(var(--th-gold-rgb), 0.18), rgba(var(--th-gold-rgb), 0.05) 60%),
		rgba(var(--th-panel-rgb), 0.7);
	box-shadow:
		inset 0 0 20rpx rgba(var(--th-gold-rgb), 0.1),
		0 0 18rpx rgba(var(--th-gold-rgb), 0.18);
}

.relief-tier.is-hit .tier-rate {
	padding: 8rpx 20rpx;
	border-radius: 16rpx;
	background: linear-gradient(135deg, #fff1ae, #f2b842 52%, #bd7411);
	color: #221500;
	box-shadow: 0 4rpx 14rpx rgba(var(--th-amber-rgb), 0.35);
}

.relief-tier.is-hit .tier-rate-num {
	text-shadow: none;
}
</style>
