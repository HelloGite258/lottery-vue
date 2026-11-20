<template>
	<view class="campaign-layer">
		<!-- 遮罩：点一下等同关闭（带下滑退场，不是硬切） -->
		<view :class="['layer-mask', closing && 'is-closing']" @tap="closeSheet"></view>
		<view :class="['campaign-page', 'is-sheet', closing && 'is-closing']">
			<view class="page-bg"></view>
			<view class="page-header">
				<view class="header-copy">
					<text class="header-title">{{ titleText }}</text>
					<text class="header-subtitle">{{ $t('signInActivity.streak', { day: info.signInDay || 0 }) }}</text>
				</view>
				<!-- 头部活动切换暂时下线：v-if 保留组件便于恢复，不渲染也不会触发请求 -->
				<activity-switcher v-if="false" :current-id="5"  />
				<view class="close-btn" @tap="closeSheet">
					<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.82)"></uni-icons>
				</view>
			</view>
		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view v-if="loading" class="state-text"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
					<view class="hero-card">
						<view class="hero-top">
							<view class="hero-copy">
								<text class="hero-kicker">{{ $t('signInActivity.vipBadge', { n: info.vipLevel || 0 }) }}</text>
								<text class="streak-label">{{ $t('signInActivity.streakLabel') }}</text>
								<view class="streak-row">
									<text class="streak-num">{{ info.signInDay || 0 }}</text>
									<text class="streak-unit">{{ $t('signInActivity.streakCycle', { n: days.length || 7 }) }}</text>
								</view>
							</view>
						<view class="cycle-ring">
							<svg class="ring-svg" viewBox="0 0 100 100">
								<circle class="ring-track" cx="50" cy="50" r="44"></circle>
								<circle
									v-if="ringPct > 0"
									class="ring-bar"
									cx="50"
									cy="50"
									r="44"
									:stroke-dasharray="ringDash"
									transform="rotate(-90 50 50)"
								></circle>
							</svg>
							<view class="ring-hole">
								<text class="ring-pct">{{ ringPct }}%</text>
								<text class="ring-label">{{ $t('signInActivity.ringLabel') }}</text>
							</view>
						</view>
						</view>
						<view class="stat-row">
							<view class="stat">
								<view class="stat-head">
									<uni-icons type="wallet" size="14" color="var(--th-gold)"></uni-icons>
									<text class="stat-label">{{ $t('signInActivity.deposit') }}</text>
								</view>
								<text class="stat-value">{{ money(info.depositToday) }} / {{ money(info.depositAmount) }}</text>
								<view class="progress-track">
									<view class="progress-fill" :style="{ width: depositPct + '%' }"></view>
								</view>
							</view>
							<view class="stat">
								<view class="stat-head">
									<uni-icons type="fire" size="14" color="var(--th-gold)"></uni-icons>
									<text class="stat-label">{{ $t('signInActivity.bet') }}</text>
								</view>
								<text class="stat-value">{{ money(info.betToday) }} / {{ money(info.betAmount) }}</text>
								<view class="progress-track">
									<view class="progress-fill" :style="{ width: betPct + '%' }"></view>
								</view>
							</view>
						</view>
						<view class="cta" :class="{ 'is-disabled': !ctaEnabled || acting }" @tap="submit">
							<text>{{ ctaText }}</text>
						</view>
						<text v-if="showCtaNote" class="cta-note">{{ $t('signInActivity.noteReady', { amount: money(todayReward) }) }}</text>
					</view>
					<view class="section-card">
						<text class="section-title">{{ $t('signInActivity.daysStrip', { n: days.length || 7 }) }}</text>
						<!-- 原来是横向滑动条：一屏只露 4 天多一点，右侧没露出半个卡片就等于没提示。
						     改成 4 列换行网格，7 天一眼全看完（对照弹窗设计稿的日卡排布） -->
						<view class="strip-grid">
							<view
								v-for="(day, index) in days"
								:key="index"
								:class="['strip-cell', 'is-' + dayState(day)]"
							>
								<text class="cell-day">{{ $t('signInActivity.day', { n: day.signInDay }) }}</text>
								<text class="cell-money">{{ money(day.rewardMoney) }}</text>
								<text class="cell-badge">{{ dayState(day) === 'done' ? '✓ ' : '' }}{{ dayStateText(day) }}</text>
							</view>
						</view>
					</view>
					<view class="section-card">
						<view class="cal-head">
							<text class="section-title cal-title">{{ $t('signInActivity.monthRecord', { m: monthName }) }}</text>
							<view class="cal-legend">
								<text class="lg-dot is-done"></text>
								<text class="lg-text">{{ $t('signInActivity.dayDone') }}</text>
								<text class="lg-dot"></text>
								<text class="lg-text">{{ $t('signInActivity.dayLater') }}</text>
							</view>
						</view>
						<view class="cal-panel">
							<view class="cal-summary">
								<text class="cal-total">{{ $t('signInActivity.monthTotal', { n: monthSignedCount }) }}</text>
								<text class="cal-streak">{{ $t('signInActivity.streak', { day: info.signInDay || 0 }) }}</text>
							</view>
							<view class="cal-grid">
								<text v-for="(w, i) in weekdayLabels" :key="'w' + i" class="cal-week">{{ w }}</text>
								<view v-for="(cell, i) in calendarCells" :key="'c' + i" class="cal-cell">
									<view
										v-if="!cell.blank"
										:class="['cal-day', { 'is-signed': cell.signed, 'is-today': cell.today && !cell.signed, 'is-future': cell.future && !cell.signed }]"
									>
										<text v-if="cell.signed" class="cal-check">✓</text>
										<text v-else class="cal-num">{{ cell.day }}</text>
									</view>
								</view>
							</view>
						</view>
					</view>
					<view class="section-card">
						<text class="section-title">{{ $t('signInActivity.rules') }}</text>
						<view class="rule-block">
							<text class="rule-head">{{ $t('signInActivity.ruleJoinTitle') }}</text>
							<view class="rule-body">
								<view v-for="(line, index) in joinRuleLines" :key="'join-' + index" class="rule-line">
									<text class="rule-no">{{ line.no }}</text>
									<text class="rule-copy">{{ line.body }}</text>
								</view>
							</view>
						</view>
						<view class="rule-block">
							<text class="rule-head">{{ $t('signInActivity.ruleRewardTitle') }}</text>
							<view class="rule-body">
								<view v-for="(line, index) in rewardRuleLines" :key="'reward-' + index" class="rule-line">
									<text class="rule-no">{{ line.no }}</text>
									<text class="rule-copy">{{ line.body }}</text>
								</view>
							</view>
						</view>
						<view class="rule-block">
							<text class="rule-head">{{ $t('signInActivity.ruleStreakTitle') }}</text>
							<view class="rule-body">
								<view v-for="(line, index) in streakRuleLines" :key="'streak-' + index" class="rule-line">
									<text class="rule-no">{{ line.no }}</text>
									<text class="rule-copy">{{ line.body }}</text>
								</view>
							</view>
						</view>
						<view v-if="extraDescHtml" class="desc html-desc" v-html="extraDescHtml"></view>
					</view>
				</template>
			</view>
		</scroll-view>
		</view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { queryDailySignIn, signDailySignIn } from '@/api/campaigns.js'
	import { getLocale } from '@/i18n/index.js'
	import { isLoggedIn, getAuthSession } from '@/utils/auth-storage.js'
	import { showLoginRequiredConfirm } from '@/utils/auth-navigation.js'
	import { navigateBackWithProgress } from '@/utils/route-progress.js'

	/* 后台 activityName / description 是运营手填的单语言字符串（实测是中文），
	   西语、英语页面直接显示会穿帮，非中文语种下含中文就退回 i18n 文案。 */
	const CJK_TEXT = /[\u3400-\u9FFF]/
	function isChineseLocale() {
		return /^zh/i.test(String(getLocale() || ''))
	}

	export default {
		components: { ActivitySwitcher },
		data() {
			return {
				loading: true,
				acting: false,
				/* 关闭中：遮罩淡出 + 面板下滑，动画播完再真正跳走，
				   否则点 X 那一刻整页被路由瞬间换掉，看着像闪退 */
				closing: false,
				info: {}
			}
		},
		computed: {
			titleText() {
				const name = String(this.info.activityName || '').trim()
				// 后台 activityName 是单语言文案，非中文语种下含中文就用 i18n 标题兜底
				if (name && (isChineseLocale() || !CJK_TEXT.test(name))) return name
				return this.$t('signInActivity.title')
			},
			days() {
				return Array.isArray(this.info.signInParam) ? this.info.signInParam : []
			},
			signedToday() {
				const value = this.info.signIn != null ? this.info.signIn : this.info.isSignIn
				return !!value
			},
			targetDay() {
				const fromApi = Number(this.info.todayDay)
				if (fromApi > 0) return fromApi
				const streak = Number(this.info.signInDay || 0)
				return this.signedToday ? streak : streak + 1
			},
			todayReward() {
				const row = this.days.find((day) => Number(day.signInDay) === this.targetDay)
				return row ? row.rewardMoney : 0
			},
			progressReady() {
				return Number(this.info.depositToday || 0) >= Number(this.info.depositAmount || 0)
					&& Number(this.info.betToday || 0) >= Number(this.info.betAmount || 0)
			},
			depositPct() {
				const target = Number(this.info.depositAmount || 0)
				if (!(target > 0)) return this.info.depositToday ? 100 : 0
				return Math.min(100, Math.round((Number(this.info.depositToday || 0) / target) * 100))
			},
			betPct() {
				const target = Number(this.info.betAmount || 0)
				if (!(target > 0)) return this.info.betToday ? 100 : 0
				return Math.min(100, Math.round((Number(this.info.betToday || 0) / target) * 100))
			},
			/**
			 * 周期进度：实签天数 / 周期总天数。
			 * 用「已完成」口径而不是「进行到第几天」——签 1 天就是 1/7≈14%，
			 * 不把今天还没签的那天预支进百分比。
			 */
			ringPct() {
				const total = this.days.length
				if (!(total > 0)) return 0
				const done = Math.min(Number(this.info.signInDay || 0), total)
				return Math.min(100, Math.max(0, Math.round((done / total) * 100)))
			},
			/**
			 * SVG 圆环弧长：r=44，周长 2πr≈276.46。
			 * dasharray =「进度弧长 空白弧长」，rotate(-90) 让弧线从正上方起笔。
			 * 用 SVG 而不是 conic-gradient：部分 WebView 不支持后者，整条背景会被静默丢弃。
			 */
			ringDash() {
				const c = 2 * Math.PI * 44
				const len = (c * this.ringPct) / 100
				return len + ' ' + c
			},
			showCtaNote() {
				return this.ctaEnabled
			},
			/** 当前月份名（i18n months 数组的第 N 项） */
			monthName() {
				const names = String(this.$t('signInActivity.months')).split(',')
				const m = new Date().getMonth()
				return names[m] || (m + 1)
			},
			weekdayLabels() {
				return String(this.$t('signInActivity.weekdays')).split(',')
			},
			/**
			 * 本月签到日历。接口没有按日期的签到记录，用已有数据推导：
			 * 连续签到 N 天 = 从「今天（已签）或昨天（未签）」往回数 N 天全部已签，
			 * 跨月的部分自然落在上月、不计入本月累计。
			 */
			calendarCells() {
				const now = new Date()
				const y = now.getFullYear()
				const m = now.getMonth()
				const today = now.getDate()
				const daysInMonth = new Date(y, m + 1, 0).getDate()
				const signedSet = new Set()
				const streak = Number(this.info.signInDay || 0)
				if (streak > 0) {
					const endOffset = this.signedToday ? 0 : 1
					for (let i = 0; i < streak; i += 1) {
						const d = new Date(y, m, today - endOffset - i)
						if (d.getMonth() === m) signedSet.add(d.getDate())
					}
				}
				// 周一开头：getDay() 周日=0 → 换算周一=0
				let first = new Date(y, m, 1).getDay()
				first = (first + 6) % 7
				const cells = []
				for (let i = 0; i < first; i += 1) cells.push({ blank: true })
				for (let d = 1; d <= daysInMonth; d += 1) {
					cells.push({
						day: d,
						signed: signedSet.has(d),
						today: d === today,
						future: d > today
					})
				}
				return cells
			},
			monthSignedCount() {
				return this.calendarCells.filter((cell) => cell.signed).length
			},
			/**
			 * 已登录以接口 canClaim 为准：今天还没入账，且充值、投注都够。
			 * 未登录时 query 不填 canClaim；门槛看起来已够就仍允许点，submit 里再拉登录。
			 */
			ctaEnabled() {
				if (this.info.claimRewards) return false
				if (this.info.canClaim) return true
				return !isLoggedIn(getAuthSession()) && this.progressReady
			},
			ctaText() {
				if (this.info.claimRewards) return this.$t('signInActivity.claimed')
				if (!this.ctaEnabled) return this.$t('signInActivity.need')
				return this.$t('signInActivity.signNow', { amount: this.money(this.todayReward) })
			},
			joinRuleLines() {
				return [
					this.splitRuleNo(this.$t('signInActivity.ruleJoin1', {
						deposit: this.money(this.info.depositAmount),
						bet: this.money(this.info.betAmount)
					})),
					this.splitRuleNo(this.$t('signInActivity.ruleJoin2'))
				]
			},
			rewardRuleLines() {
				return [
					this.splitRuleNo(this.$t('signInActivity.ruleReward1')),
					this.splitRuleNo(this.$t('signInActivity.ruleReward2', { odd: this.info.betAmountLimit || 0 }))
				]
			},
			streakRuleLines() {
				return [
					this.splitRuleNo(this.$t('signInActivity.ruleStreak1')),
					this.splitRuleNo(this.$t('signInActivity.ruleStreak2', { n: this.days.length || 7 }))
				]
			},
			extraDescHtml() {
				const raw = String(this.info.description || '').trim()
				if (!raw) return ''
				const text = raw.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
				const title = String(this.info.activityName || this.$t('signInActivity.title')).trim()
				if (!text || text === title || text === '签到奖励') return ''
				// 同亏损救济金页：后台 description 是单语言运营文案（中文），
				// 非中文语种下整段含中文就不渲染，避免页底露出中文
				if (!isChineseLocale() && CJK_TEXT.test(text)) return ''
				return raw
			}
		},
		created() {
			this.load()
		},
		onLoad() {
			this.load()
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
			splitRuleNo(text) {
				const raw = String(text || '')
				const match = raw.match(/^(\d+\.)\s*/)
				if (!match) return { no: '', body: raw }
				return { no: match[1], body: raw.slice(match[0].length) }
			},
			dayState(day) {
				const n = Number(day && day.signInDay)
				if (n < this.targetDay) return 'done'
				if (n === this.targetDay) return this.info.claimRewards ? 'done' : 'today'
				return 'later'
			},
			dayStateText(day) {
				const state = this.dayState(day)
				if (state === 'done') return this.info.claimRewards && Number(day.signInDay) === this.targetDay
					? this.$t('signInActivity.claimed')
					: this.$t('signInActivity.dayDone')
				if (state === 'today') return this.$t('signInActivity.dayToday')
				return this.$t('signInActivity.dayLater')
			},
			load() {
				queryDailySignIn()
					.then((data) => { this.info = data || {} })
					.catch(() => {})
					.finally(() => { this.loading = false })
			},
			submit() {
				if (!this.ctaEnabled || this.acting) return
				if (!isLoggedIn(getAuthSession())) {
					showLoginRequiredConfirm({ mode: 'login' })
					return
				}
				this.acting = true
				signDailySignIn()
					.then((amount) => {
						const num = Number(amount)
						uni.showToast({
							title: Number.isFinite(num) ? this.money(num) : this.$t('signInActivity.signed'),
							icon: 'none'
						})
						this.load()
					})
					.catch(() => {})
					.finally(() => { this.acting = false })
			},
			/* 关闭：先播下滑退场（200ms），再走返回。
			   改为 navigateBack 而不是 reLaunch('/home')——弹层是「就地打开」的，
			   从活动中心点开再关掉应该回到活动中心；只有直接开链接（无上一页）才回落首页 */
			closeSheet() {
				if (this.closing) return
				this.closing = true
				clearTimeout(this._closeTimer)
				this._closeTimer = setTimeout(() => {
					this._closeTimer = null
					this.goBack()
				}, 200)
			},
			goBack() {
				navigateBackWithProgress({ fallbackUrl: '/home' })
			}
		},
		beforeDestroy() {
			clearTimeout(this._closeTimer)
		},
		beforeUnmount() {
			clearTimeout(this._closeTimer)
		}
	}
</script>

<style scoped>
@import './campaign-detail.css';

/* ═══════════════════════════════════════════════════════════════
 * 底部弹出面板（对照弹窗设计稿）
 * 结构：.campaign-layer（铺满视口、内容贴底）
 *        ├─ .layer-mask   半透明遮罩，点一下关闭
 *        └─ .campaign-page.is-sheet   圆角面板，从下方滑入
 * 原来是一整页（页头带返回箭头 + 内容占满屏）。改成弹层后：
 *   · 顶部两个大圆角 + 上滑入场，关掉时下滑退场
 *   · 页头改为「大标题 + 副标题 + 右上圆形 X」，不再用返回箭头
 *   · 面板高度写死 92vh，内部滚动区才有确定高度可分配
 *     （只给 max-height 时父容器高度不确定，flex:1 + height:0 的
 *      滚动区会被压成 0，内容直接消失）
 * ═══════════════════════════════════════════════════════════════ */
.campaign-layer {
	position: fixed;
	inset: 0;
	z-index: 60;
	display: flex;
	flex-direction: column;
	justify-content: flex-end;
}

.layer-mask {
	position: absolute;
	inset: 0;
	background: rgba(0, 0, 0, 0.66);
	animation: sheetMaskIn 220ms ease;
}

.layer-mask.is-closing {
	animation: sheetMaskOut 200ms ease forwards;
}

.campaign-page.is-sheet {
	position: relative;
	z-index: 1;
	height: 92vh;
	height: 92dvh;
	max-height: 92vh;
	border-radius: 26px 26px 0 0;
	background: #121116;
	box-shadow: 0 -18px 48px rgba(0, 0, 0, 0.62);
	animation: sheetUp 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* 顶沿一条极细暖光：遮罩是黑的、面板也是深的，没有这道线时
   「弹层边缘」和「页面顶部」几乎分不出来（整块看起来像一张全屏页） */
.campaign-page.is-sheet::after {
	content: '';
	position: absolute;
	top: 0;
	left: 10%;
	right: 10%;
	z-index: 3;
	height: 1rpx;
	background: linear-gradient(90deg, transparent, rgba(255, 236, 196, 0.3), transparent);
	pointer-events: none;
}

.campaign-page.is-sheet.is-closing {
	animation: sheetDown 200ms cubic-bezier(0.4, 0, 1, 1) forwards;
}

/* 背景光晕原来是 position: fixed（铺满整屏），弹层里必须改成 absolute，
   否则会把遮罩一起盖住、圆角也裁不到它 */
.campaign-page.is-sheet .page-bg {
	position: absolute;
	inset: 0;
	border-radius: inherit;
}

/* 页头：去掉磨砂底与分隔线，改成弹窗式「标题 + 副标题 + X」 */
.campaign-page.is-sheet .page-header {
	padding: 26rpx 28rpx 12rpx;
	background: transparent;
	backdrop-filter: none;
	box-shadow: none;
}

.campaign-page.is-sheet .header-title {
	font-size: 38rpx;
	font-weight: 700;
	letter-spacing: 0.5rpx;
}

.campaign-page.is-sheet .header-subtitle {
	margin-top: 6rpx;
	font-size: 23rpx;
}

.close-btn {
	flex-shrink: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 62rpx;
	height: 62rpx;
	border: 1rpx solid rgba(var(--th-tx-rgb), 0.16);
	border-radius: 50%;
	background: rgba(var(--th-tx-rgb), 0.06);
	transition: background 0.18s ease;
}

.close-btn:active {
	background: rgba(var(--th-tx-rgb), 0.14);
}

/* 弹层里内容从页头下方开始，不需要原来「距页头 24rpx」那段空隙 */
.campaign-page.is-sheet .page-content {
	padding-top: 16rpx;
}

@keyframes sheetUp {
	from {
		transform: translateY(100%);
	}
	to {
		transform: translateY(0);
	}
}

@keyframes sheetDown {
	from {
		transform: translateY(0);
	}
	to {
		transform: translateY(100%);
	}
}

@keyframes sheetMaskIn {
	from {
		opacity: 0;
	}
	to {
		opacity: 1;
	}
}

@keyframes sheetMaskOut {
	from {
		opacity: 1;
	}
	to {
		opacity: 0;
	}
}

/* ── 英雄卡上部：左侧连签文案，右侧周期进度环 ── */
.hero-top {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 20rpx;
}

.hero-copy {
	flex: 1;
	min-width: 0;
}

.streak-label {
	display: block;
	margin-top: 18rpx;
	color: rgba(var(--th-tx-rgb), 0.58);
	font-size: 24rpx;
	letter-spacing: 0.5rpx;
}

.streak-row {
	display: flex;
	align-items: baseline;
	gap: 8rpx;
	margin-top: 4rpx;
}

.streak-num {
	color: var(--th-gold);
	font-size: 68rpx;
	font-weight: 800;
	line-height: 1.1;
}

.streak-unit {
	color: rgba(var(--th-tx-rgb), 0.58);
	font-size: 24rpx;
}

.cycle-ring {
	position: relative;
	flex-shrink: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 136rpx;
	height: 136rpx;
}

/* SVG 圆环：轨道 + 进度弧，stroke-linecap 圆头 */
.ring-svg {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
}

.ring-track,
.ring-bar {
	fill: none;
	stroke-width: 7;
}

.ring-track {
	stroke: rgba(226, 190, 122, 0.16);
}

.ring-bar {
	stroke: #EBCA93;
	stroke-linecap: round;
	filter: drop-shadow(0 0 2rpx rgba(255, 208, 128, 0.7));
}

.ring-hole {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 104rpx;
	height: 104rpx;
	border: 1rpx solid rgba(226, 190, 122, 0.16);
	border-radius: 50%;
	background: radial-gradient(circle at 50% 0%, #241E15 0%, #141416 70%);
}

.ring-pct {
	color: #F0CE96;
	font-size: 26rpx;
	font-weight: 700;
	line-height: 1.2;
}

.ring-label {
	color: rgba(var(--th-tx-rgb), 0.5);
	font-size: 20rpx;
}

/* ── 数据框：图标 + 标签一行，数值一行，底部细进度条 ── */
.stat-head {
	display: flex;
	align-items: center;
	gap: 8rpx;
}

.stat-head .stat-label {
	white-space: nowrap;
}

/* 签到按钮收进英雄卡内：贴在数据框下方 */
.hero-card .cta {
	margin-top: 26rpx;
	margin-bottom: 0;
}

/* 按钮下的说明行 */
.cta-note {
	display: block;
	margin-top: 14rpx;
	color: rgba(var(--th-tx-rgb), 0.55);
	font-size: 21rpx;
	text-align: center;
	line-height: 1.5;
}

/* ── 本轮奖励：4 列日卡网格（原来横向滑动，右侧露半张卡也没提示） ── */
.strip-grid {
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	gap: 12rpx;
}

.strip-cell {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 5rpx;
	min-width: 0;
	padding: 18rpx 6rpx;
	border: 1rpx solid rgba(255, 255, 255, 0.05);
	border-radius: 14rpx;
	background: rgba(255, 255, 255, 0.03);
	text-align: center;
	transition: border-color 0.2s ease;
}

.cell-day {
	color: rgba(var(--th-tx-rgb), 0.58);
	font-size: 20rpx;
	white-space: nowrap;
}

.cell-money {
	color: var(--th-tx);
	font-size: 26rpx;
	font-weight: 700;
	white-space: nowrap;
}

/* 状态徽章：中性药丸。4 列并排后单格只剩 ~74px，
   徽章字号和左右内边距都收一档，避免「Pendiente」被挤成两行 */
.cell-badge {
	margin-top: 2rpx;
	padding: 3rpx 10rpx;
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.06);
	color: rgba(var(--th-tx-rgb), 0.55);
	font-size: 17rpx;
	font-weight: 600;
	white-space: nowrap;
}

/* 已签：金色实心徽章，一眼看出「这天已经领了」 */
.strip-cell.is-done .cell-badge {
	background: linear-gradient(160deg, #F7DCA6 0%, #D9B678 100%);
	color: #241704;
	font-weight: 800;
}

.strip-cell.is-done .cell-money {
	color: #E5CFA4;
}

/* 今天：与首充档位的「选中态」同一套视觉——金边 + 暗金渐变底 + 左侧金条 */
.strip-cell.is-today {
	position: relative;
	overflow: hidden;
	border-color: rgba(240, 202, 138, 0.55);
	background:
		radial-gradient(126% 160% at 0% 50%, rgba(243, 202, 132, 0.2) 0%, rgba(240, 198, 128, 0.05) 48%, transparent 74%),
		linear-gradient(100deg, rgba(62, 49, 28, 0.95) 0%, rgba(30, 28, 24, 0.94) 100%);
	box-shadow:
		inset 0 1rpx 0 rgba(255, 238, 198, 0.2),
		0 8rpx 22rpx -12rpx rgba(226, 180, 100, 0.5);
}

.strip-cell.is-today::before {
	content: '';
	position: absolute;
	top: 0;
	bottom: 0;
	left: 0;
	width: 5rpx;
	background: linear-gradient(180deg, #FFE2AD, #C9A268);
	box-shadow: 0 0 12rpx rgba(255, 208, 128, 0.6);
}

.strip-cell.is-today .cell-day,
.strip-cell.is-today .cell-money {
	color: #FFE3AF;
}

.strip-cell.is-today .cell-badge {
	background: linear-gradient(160deg, #F7DCA6 0%, #D9B678 100%);
	color: #241704;
	font-weight: 800;
}

/* 未到：金额置灰 */
.strip-cell.is-later .cell-money {
	color: rgba(var(--th-tx-rgb), 0.45);
}

/* ── 本月签到记录：月历 ── */
.cal-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16rpx;
}

.cal-title {
	margin-bottom: 0;
}

.cal-legend {
	display: flex;
	align-items: center;
	gap: 8rpx;
	flex-shrink: 0;
}

.lg-dot {
	width: 14rpx;
	height: 14rpx;
	border-radius: 50%;
	background: rgba(var(--th-tx-rgb), 0.25);
}

.lg-dot.is-done {
	background: rgba(212, 180, 117, 0.85);
}

.lg-text {
	color: rgba(var(--th-tx-rgb), 0.55);
	font-size: 21rpx;
}

/* 月历本体：比外层卡片更深一档的面板 */
.cal-panel {
	margin-top: 20rpx;
	padding: 24rpx 20rpx;
	border-radius: 12rpx;
	background: rgba(0, 0, 0, 0.3);
}

.cal-summary {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 16rpx;
	padding: 0 6rpx 18rpx;
}

.cal-total {
	color: rgba(var(--th-tx-rgb), 0.72);
	font-size: 24rpx;
}

.cal-streak {
	color: rgba(var(--th-tx-rgb), 0.5);
	font-size: 22rpx;
}

.cal-grid {
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	gap: 12rpx 8rpx;
	margin-top: 14rpx;
	padding: 20rpx 14rpx 16rpx;
	border: 1rpx solid rgba(255, 255, 255, 0.055);
	border-radius: 14rpx;
	background:
		radial-gradient(130% 60% at 50% 0%, rgba(226, 190, 122, 0.05) 0%, transparent 62%),
		rgba(0, 0, 0, 0.22);
}

.cal-week {
	color: rgba(var(--th-tx-rgb), 0.42);
	font-size: 20rpx;
	text-align: center;
	padding-bottom: 4rpx;
}

.cal-cell {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 60rpx;
}

.cal-day {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 56rpx;
	height: 56rpx;
	border-radius: 50%;
	border: 1rpx solid transparent;
}

.cal-num {
	color: rgba(var(--th-tx-rgb), 0.62);
	font-size: 24rpx;
}

/* 未来日期更暗一档 */
.cal-day.is-future .cal-num {
	color: rgba(var(--th-tx-rgb), 0.26);
}

/* 已签：金色实心圆 + 深色勾，微光让「已领」在日历里跳出来 */
.cal-day.is-signed {
	background: linear-gradient(160deg, #F7DCA6 0%, #D9B678 100%);
	box-shadow: 0 0 10rpx rgba(233, 194, 122, 0.45);
}

.cal-check {
	color: #1F1706;
	font-size: 24rpx;
	font-weight: 800;
}

/* 今天未签：金圈 + 淡金底 + 金色数字 */
.cal-day.is-today {
	border-color: rgba(240, 202, 138, 0.6);
	background: rgba(226, 190, 122, 0.14);
}

.cal-day.is-today .cal-num {
	color: #FFE3AF;
	font-weight: 800;
}

.rule-block {
	display: flex;
	flex-direction: column;
	gap: 12rpx;
	margin-top: 16rpx;
	padding: 18rpx 20rpx;
	box-sizing: border-box;
	border-left: 2rpx solid rgba(212, 180, 117, 0.22);
	border-radius: 0 12rpx 12rpx 0;
	background: linear-gradient(90deg, rgba(226, 190, 122, 0.07) 0%, rgba(255, 255, 255, 0.02) 50%, rgba(255, 255, 255, 0.02) 100%);
}

.rule-head {
	padding-left: 14rpx;
	border-left: 4rpx solid rgba(233, 194, 122, 0.75);
	color: rgba(var(--th-tx-rgb), 0.94);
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
	display: flex;
	align-items: flex-start;
	gap: 14rpx;
}

.rule-no {
	flex-shrink: 0;
	color: rgba(212, 180, 117, 0.8);
	font-size: 23rpx;
	font-weight: 600;
	line-height: 1.6;
}

.rule-copy {
	flex: 1;
	min-width: 0;
	color: rgba(var(--th-tx-rgb), 0.72);
	font-size: 23rpx;
	font-weight: 400;
	line-height: 1.65;
}
</style>
