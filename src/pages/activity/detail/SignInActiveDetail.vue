<template>
	<!-- 弹层模式挂到 body：宿主的 tab-panel 带 transform（页面切换滑动），
	     会让 position: fixed 变成相对那块面板定位，弹层就铺不满屏。
	     路由页模式（popup=false）不用 teleport，保持原渲染位置 -->
	<teleport to="body" :disabled="!popup">
	<view :class="['campaign-layer', popup && 'is-popup', popup && closing && 'is-closing']">
		<!-- 遮罩：点一下等同关闭（带下滑退场，不是硬切） -->
		<view :class="['layer-mask', closing && 'is-closing']" @tap="closeSheet"></view>
		<view :class="['campaign-page', 'is-sheet', 'si-page', isZhLocale && 'is-zh', closing && 'is-closing']">
			<view class="page-bg"></view>
			<view class="page-header">
				<view class="header-copy">
					<text class="header-title">{{ titleText }}</text>
					<text class="header-subtitle">{{ $t('signInActivity.streak', { day: info.signInDay || 0 }) }}</text>
				</view>
				<view class="close-btn" @tap="closeSheet">
					<uni-icons type="closeempty" size="20" color="rgba(255, 255, 255, 0.82)"></uni-icons>
				</view>
			</view>

			<scroll-view scroll-y class="content-scroll si-scroll">
				<view class="si-content">
					<view v-if="loading" class="si-state"><text>{{ $t('common.loading') }}</text></view>
					<template v-else>
						<!-- ── 顶部视觉区：bg.avif 主视觉铺底 + 左下本轮标题与「最高可得」斜标签 ── -->
						<view class="si-banner">
							<view class="si-banner-copy">
								<text class="si-banner-title">{{ $t('signInActivity.daysStrip', { n: days.length || 7 }) }}</text>
								<view class="si-banner-pill">
									<text class="si-banner-pill-text">{{ $t('signInActivity.upTo', { amount: money(maxTotal) }) }}</text>
								</view>
							</view>
						</view>

						<!-- ── 本轮奖励：7 天纵向链式列表（对照活动中台签到弹窗） ──
						     每天一行：顶部斜体天数条 + 行内奖励格 + 右侧签到按钮，
						     行底两侧挂链条节点，把 7 天串成一条竖线 -->
						<view class="si-days">
							<view
								v-for="(day, index) in days"
								:key="'day-' + index"
								:class="['si-day', 'is-' + dayState(day)]"
							>
								<view class="si-day-inner">
									<view class="si-day-head">
										<text class="si-day-title">{{ $t('signInActivity.day', { n: day.signInDay }) }}</text>
										<text v-if="dayState(day) === 'done'" class="si-day-flag">✓</text>
									</view>
									<view class="si-day-body">
										<view class="si-reward">
											<image class="si-reward-icon" src="/static/home/qiandao/cash.avif" mode="aspectFit"></image>
											<view class="si-reward-dots"></view>
											<text class="si-reward-num">{{ money(day.rewardMoney) }}</text>
										</view>
										<view
											v-if="isActiveDay(day)"
											:class="['si-claim', { 'is-off': !ctaEnabled || acting }]"
											@tap.stop="submit"
										>
											<text class="si-claim-text">{{ claimBtnText }}</text>
										</view>
									</view>
								</view>
								<view v-if="index < days.length - 1" class="si-chain">
									<image class="si-chain-node" src="/static/active/sign-in-chain.svg" mode="aspectFit"></image>
									<image class="si-chain-node" src="/static/active/sign-in-chain.svg" mode="aspectFit"></image>
								</view>
							</view>
							<view v-if="!days.length" class="si-days-empty">
								<text>{{ $t('signInActivity.days') }}</text>
							</view>
						</view>

						<!-- ── 今日门槛：充值 / 投注两条进度 ── -->
						<view class="si-card">
							<view class="si-card-head">
								<view class="si-card-bar"></view>
								<text class="si-card-title">{{ $t('signInActivity.streakLabel') }}</text>
								<text class="si-card-extra">{{ $t('signInActivity.streakCycle', { n: days.length || 7 }) }}</text>
							</view>
							<view class="si-gate">
								<view class="si-gate-top">
									<text class="si-gate-label">{{ $t('signInActivity.deposit') }}</text>
									<text class="si-gate-value">{{ money(info.depositToday) }} / {{ money(info.depositAmount) }}</text>
								</view>
								<view class="si-bar">
									<view class="si-bar-fill" :style="{ width: depositPct + '%' }"></view>
								</view>
							</view>
							<view class="si-gate">
								<view class="si-gate-top">
									<text class="si-gate-label">{{ $t('signInActivity.bet') }}</text>
									<text class="si-gate-value">{{ money(info.betToday) }} / {{ money(info.betAmount) }}</text>
								</view>
								<view class="si-bar">
									<view class="si-bar-fill" :style="{ width: betPct + '%' }"></view>
								</view>
							</view>
							<text v-if="showCtaNote" class="si-gate-note">{{ $t('signInActivity.noteReady', { amount: money(todayReward) }) }}</text>
						</view>

						<!-- ── 本月签到记录 ── -->
						<view class="si-card">
							<view class="si-card-head">
								<view class="si-card-bar"></view>
								<text class="si-card-title">{{ $t('signInActivity.monthRecord', { m: monthName }) }}</text>
								<text class="si-card-extra">{{ $t('signInActivity.monthTotal', { n: monthSignedCount }) }}</text>
							</view>
							<view class="si-cal">
								<view class="si-cal-head">
									<view class="si-cal-lg">
										<view class="si-cal-dot is-done"></view>
										<text class="si-cal-lg-text">{{ $t('signInActivity.dayDone') }}</text>
										<view class="si-cal-dot"></view>
										<text class="si-cal-lg-text">{{ $t('signInActivity.dayLater') }}</text>
									</view>
								</view>
								<view class="si-cal-grid">
									<text v-for="(w, i) in weekdayLabels" :key="'w' + i" class="si-cal-week">{{ w }}</text>
									<view v-for="(cell, i) in calendarCells" :key="'c' + i" class="si-cal-cell">
										<view
											v-if="!cell.blank"
											:class="['si-cal-day', { 'is-signed': cell.signed, 'is-today': cell.today && !cell.signed, 'is-future': cell.future && !cell.signed }]"
										>
											<text v-if="cell.signed" class="si-cal-check">✓</text>
											<text v-else class="si-cal-num">{{ cell.day }}</text>
										</view>
									</view>
								</view>
							</view>
						</view>

						<!-- ── 规则 ── -->
						<view class="si-card">
							<view class="si-card-head">
								<view class="si-card-bar"></view>
								<text class="si-card-title">{{ $t('signInActivity.rules') }}</text>
							</view>
							<view v-for="(block, bi) in ruleBlocks" :key="'rb' + bi" class="si-rule">
								<text class="si-rule-head">{{ block.head }}</text>
								<view class="si-rule-body">
									<view v-for="(line, index) in block.lines" :key="'rl' + index" class="si-rule-line">
										<text class="si-rule-no">{{ line.no }}</text>
										<text class="si-rule-copy">{{ line.body }}</text>
									</view>
								</view>
							</view>
							<view v-if="extraDescHtml" class="si-rule-desc" v-html="extraDescHtml"></view>
						</view>
					</template>
				</view>
			</scroll-view>
		</view>
	</view>
	</teleport>
</template>

<script>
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
		/* popup = 作为弹层使用（首页活动横幅点开）：不自带页面栈，
		   从底部滑出占满全屏，关闭靠 emit('close') 交给宿主，不 navigateBack */
		props: {
			popup: {
				type: Boolean,
				default: false
			}
		},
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
			/* 参考页是西语烧字，斜体很好看；中文被 CSS 斜切会糊成一团，
			   所以中文语种下去掉 italic（模板根节点加 is-zh） */
			isZhLocale() {
				return isChineseLocale()
			},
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
			/** 本轮上限（7 天全额）：顶部「最高可得 ₦x」，与参考页的 Up to 177.00 同义 */
			maxTotal() {
				return this.days.reduce((sum, day) => sum + (Number(day && day.rewardMoney) || 0), 0)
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
			/** 行内按钮文案要短：86×36 的按钮放不下「Regístrate · Recibe ₦x」 */
			claimBtnText() {
				if (this.info.claimRewards) return this.$t('signInActivity.dayDone')
				if (!this.ctaEnabled) return this.$t('signInActivity.dayLater')
				return this.$t('signInActivity.sign')
			},
			ruleBlocks() {
				return [
					{ head: this.$t('signInActivity.ruleJoinTitle'), lines: this.joinRuleLines },
					{ head: this.$t('signInActivity.ruleRewardTitle'), lines: this.rewardRuleLines },
					{ head: this.$t('signInActivity.ruleStreakTitle'), lines: this.streakRuleLines }
				]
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
				return '₦' + safe.toLocaleString('en-US', {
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
			/** 只有「今天且未领」那一行挂签到按钮，和参考页一致 */
			isActiveDay(day) {
				return this.dayState(day) === 'today'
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
			/* 关闭：先播下滑退场（200ms），再收尾。
			   弹层模式只 emit('close') 交给宿主卸载，不碰路由——
			   「不要跳页」，关掉应该还停在首页原位置；
			   路由页模式（外部链接直接打开）才 navigateBack */
			closeSheet() {
				if (this.closing) return
				this.closing = true
				clearTimeout(this._closeTimer)
				this._closeTimer = setTimeout(() => {
					this._closeTimer = null
					if (this.popup) {
						this.$emit('close')
						// 组件被宿主 destroy 前若还留着，重置一下以免下次打开是「已关闭」态
						this.closing = false
						return
					}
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

/* ═══════════════════════════════════════════════════════════════════
 * 弹层模式（popup = true，首页活动横幅点开时用）
 *   - 不再跳页：组件挂在本页，靠 transform 从底部滑出，占满整屏
 *   - 关闭只 emit('close')，宿主卸载即回到原位置，页面栈不动
 *   - 路由页模式（外部链接直接打开）不加 .is-popup，保持原样
 * ═══════════════════════════════════════════════════════════════════ */
.campaign-layer.is-popup {
	position: fixed;
	inset: 0;
	/* 要压过首页的 PWA 安装条（z-index 101）和 tabbar，否则顶部会被它们盖住 */
	z-index: 300;
	display: flex;
	flex-direction: column;
	justify-content: flex-end;
	background: rgba(0, 0, 0, 0.55);
	animation: si-mask-in 0.24s ease both;
}

/* 遮罩铺满：占全屏时看不见，但下滑退场那 200ms 会露出来，点击也能关 */
.campaign-layer.is-popup .layer-mask {
	position: absolute;
	inset: 0;
	z-index: 0;
}

.campaign-layer.is-popup .campaign-page {
	position: relative;
	z-index: 1;
	height: 100%;
	animation: si-sheet-up 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
	will-change: transform;
}

/* 退场：面板下滑 + 遮罩淡出，时长和 closeSheet 里 200ms 的定时器对齐 */
.campaign-layer.is-popup.is-closing {
	animation: si-mask-out 0.2s ease both;
}

.campaign-layer.is-popup.is-closing .campaign-page {
	animation: si-sheet-down 0.2s cubic-bezier(0.4, 0, 1, 1) both;
}

@keyframes si-mask-in {
	from { background: rgba(0, 0, 0, 0); }
	to { background: rgba(0, 0, 0, 0.55); }
}

@keyframes si-mask-out {
	from { background: rgba(0, 0, 0, 0.55); }
	to { background: rgba(0, 0, 0, 0); }
}

@keyframes si-sheet-up {
	from { transform: translateY(100%); }
	to { transform: translateY(0); }
}

@keyframes si-sheet-down {
	from { transform: translateY(0); }
	to { transform: translateY(100%); }
}

/* ═══════════════════════════════════════════════════════════════════
 * 签到页主题：照活动中台「7 天登记」弹窗改的深青绿皮肤
 *   底 #00424A + 两团绿光；可领的那天用青色渐变 + 黄绿描边发光；
 *   未到的那天压成 rgba(0,0,0,.6)。
 * 只在本页覆盖（.si-page），不动 campaign-detail.css 的黑金基线，
 * 免得把亏损救济金 / 转盘 / 红包那几页一起染绿。
 * ═══════════════════════════════════════════════════════════════════ */
.si-page {
	--th-bg: #00424a;
	--th-bg-rgb: 0, 66, 74;
	--th-tx: #F5F2EC;
	--th-tx-rgb: 245, 242, 236;
	--th-gold: #FAC94F;
	--th-gold-rgb: 250, 201, 79;
	--th-accent: #00C2B2;
}

/* 底色要压在 .campaign-page.is-sheet 的 #151212 之上，
   所以选择器把三个类都写上（同元素、更高特异性） */
.campaign-page.is-sheet.si-page {
	background: #00424a;
}

.campaign-page.is-sheet.si-page::after {
	background: linear-gradient(90deg, transparent, rgba(250, 203, 84, 0.32), transparent);
}

/* 背景光：两团绿光 + 深海青底（取自参考页 .new-checkin-bg） */
.si-page .page-bg {
	background:
		radial-gradient(45.45% 76.26% at 100% 102%, rgba(233, 22, 29, 0.38) 0%, rgba(233, 22, 29, 0) 100%),
		radial-gradient(54% 33.51% at -3.47% 62.52%, rgba(233, 22, 29, 0.38) 0%, rgba(233, 22, 29, 0) 100%),
		#00424a;
}

.si-page .page-header {
	padding: 26rpx 24rpx 14rpx;
	background: transparent;
	box-shadow: none;
}

.si-page .header-title {
	color: #FFFFFF;
	font-size: 34rpx;
	font-weight: 800;
	font-style: italic;
	letter-spacing: 0.5rpx;
}

.si-page .header-subtitle {
	margin-top: 6rpx;
	color: rgba(255, 255, 255, 0.66);
	font-size: 22rpx;
}

/* 关闭按钮：只留白色叉，去掉底衬方块（深色底上那块半透明黑块很脏） */
.si-page .close-btn {
	border-color: transparent;
	background: transparent;
	box-shadow: none;
	backdrop-filter: none;
	-webkit-backdrop-filter: none;
}

.si-scroll {
	overflow-y: auto;
	-webkit-overflow-scrolling: touch;
	overscroll-behavior: contain;
	touch-action: pan-y;
}

.si-content {
	padding: 0 0 calc(30rpx + env(safe-area-inset-bottom));
}

.si-state {
	padding: 120rpx 0;
	color: rgba(255, 255, 255, 0.6);
	font-size: 26rpx;
	text-align: center;
}

/* ── 顶部视觉区 ─────────────────────────────────────── */
/* bg.avif 是 1125×684 插画，原比例铺会把底部那片空草地全露出来，
   所以容器只留上部（1125:520 ≈ 2.16:1），用 cover + top 对齐裁掉底部草地；
   再用下负边距让第一张签到卡半压上来，头部就不会显得空 */
.si-banner {
	position: relative;
	overflow: hidden;
	aspect-ratio: 1125 / 520;
	margin: 10rpx 24rpx 0;
	padding: 0;
	border-radius: 24rpx;
	border: 0;
	background: #00424A url('/static/home/qiandao/bg.avif') center top / cover no-repeat;
}

/* 两层遮罩：
   ① 左上角径向暗角 —— 压住标题区的彩底，保证白字可读
   ② 底部渐隐到页面底色 #00424A —— 第一张半透明签到卡压上来时
      底下是纯色而不是彩色插画，不会显得花 */
.si-banner::after {
	content: '';
	position: absolute;
	inset: 0;
	background:
		radial-gradient(
			118% 112% at 0% 0%,
			rgba(9, 15, 25, 0.92) 0%,
			rgba(9, 15, 25, 0.7) 32%,
			rgba(9, 15, 25, 0.28) 56%,
			rgba(9, 15, 25, 0) 76%
		),
		linear-gradient(
			180deg,
			rgba(0, 66, 74, 0) 68%,
			rgba(0, 66, 74, 0.6) 73%,
			rgba(0, 66, 74, 0.9) 77%,
			rgba(0, 66, 74, 1) 83%
		);
	pointer-events: none;
}

.si-banner-copy {
	position: absolute;
	left: 30rpx;
	right: 30rpx;
	top: 34rpx;
	z-index: 1;
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: 18rpx;
}

.si-banner-title {
	display: block;
	max-width: 72%;
	color: #FFFFFF;
	font-size: 44rpx;
	font-weight: 900;
	font-style: italic;
	line-height: 1.18;
	letter-spacing: 0.5rpx;
	text-shadow:
		0 2rpx 8rpx rgba(8, 10, 14, 0.7),
		0 3rpx 0 rgba(11, 18, 29, 0.55);
}

/* 「最高可得 ₦X」：斜切黄标签，底图用签到活动的牌匾图（边框、描边都在图里，别再叠 CSS 边） */
.si-banner-pill {
	display: inline-flex;
	align-items: center;
	padding: 8rpx 30rpx;
	border: 0;
	border-radius: 0;
	background: transparent url('/static/home/qiandao/font_bg.avif') center / 100% 100% no-repeat;
	transform: skewX(-8deg);
}

.si-banner-pill-text {
	color: #FFF81E;
	font-size: 26rpx;
	font-weight: 900;
	font-style: italic;
	letter-spacing: 0.5rpx;
	transform: skewX(8deg);
}

/* ── 7 天链式列表 ───────────────────────────────────── */
/* 负上边距把列表顶到主视觉上，第一张卡压住约半行高度（对照参考弹窗） */
.si-days {
	position: relative;
	z-index: 2;
	margin-top: -84rpx;
	padding: 0 24rpx;
}

.si-day {
	position: relative;
	margin-bottom: 12rpx;
	border-radius: 24rpx;
	border: 1rpx solid rgba(255, 255, 255, 0.12);
}

/* 可领：黄绿描边 + 青色渐变 + 外发光（.item-act） */
.si-day.is-today {
	border-color: #F8B612;
	box-shadow: 0 0 18px rgba(201, 255, 51, 0.48);
}

.si-day-inner {
	display: flex;
	flex-direction: column;
	gap: 12rpx;
	overflow: hidden;
	border-radius: inherit;
	background: rgba(0, 0, 0, 0.6);
}

.si-day.is-today .si-day-inner {
	background: linear-gradient(0deg, #01696F 0%, #10223E 26.87%, #13294D 100%);
}

/* 天数条：只圆上两角，压在行的最上沿 */
.si-day-head {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	height: 46rpx;
	border-radius: inherit;
	border-bottom-left-radius: 0;
	border-bottom-right-radius: 0;
	background: rgba(0, 0, 0, 0.12);
}

.si-day.is-today .si-day-head {
	background: rgba(0, 0, 0, 0.25);
}

.si-day-title {
	color: rgba(255, 255, 255, 0.68);
	font-size: 24rpx;
	font-weight: 600;
	font-style: italic;
	letter-spacing: 0.5rpx;
}

.si-day.is-today .si-day-title,
.si-day.is-done .si-day-title {
	color: #FFFFFF;
}

.si-day-flag {
	margin-left: 8rpx;
	color: #FACC58;
	font-size: 22rpx;
	font-weight: 800;
}

.si-day-body {
	display: flex;
	align-items: center;
	padding: 0 24rpx 14rpx 0;
}

/* 奖励格：高 44px、圆角 8px、1px 白边。接口一天只有一个金额，
   所以做成「票券」横排：左金币 → 中间点线 → 右金额，格子撑满不留大片空白 */
.si-reward {
	display: flex;
	flex: 1;
	align-items: center;
	gap: 16rpx;
	height: 88rpx;
	margin-left: 36rpx;
	padding: 0 26rpx;
	border: 2rpx solid rgba(255, 255, 255, 0.12);
	border-radius: 16rpx;
	background: linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.015) 100%);
	overflow: hidden;
}

.si-day.is-today .si-reward {
	border-color: rgba(255, 255, 255, 0.24);
	background: rgba(255, 255, 255, 0.08);
}

.si-reward-icon {
	flex: none;
	width: 62rpx;
	height: 62rpx;
}

/* 中间点线：把「金币」和「金额」连起来，视觉上填满整格 */
.si-reward-dots {
	flex: 1;
	min-width: 20rpx;
	height: 2rpx;
	background: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.26) 0 8rpx, transparent 8rpx 18rpx);
}

.si-reward-num {
	flex: none;
	color: #FFFFFF;
	font-size: 40rpx;
	font-weight: 900;
	font-style: italic;
	letter-spacing: 0.5rpx;
	text-shadow: 0 2rpx 0 rgba(0, 0, 0, 0.35);
}

.si-day.is-later .si-reward-num {
	color: rgba(255, 255, 255, 0.55);
}

.si-day.is-later .si-reward-icon {
	opacity: 0.55;
}

/* 签到按钮：86×36，可领时亮黄、门槛未达时压灰 */
.si-claim {
	display: flex;
	flex: none;
	align-items: center;
	justify-content: center;
	width: 172rpx;
	height: 72rpx;
	margin-left: 16rpx;
	border-radius: 12rpx;
	border: 1rpx solid rgba(250, 207, 97, 0.7);
	background: linear-gradient(180deg, #FACF61 0%, #F8BB21 100%);
	box-shadow: 0 6rpx 16rpx -8rpx rgba(249, 197, 66, 0.9);
	transition: transform 0.14s ease;
}

.si-claim:active {
	transform: scale(0.96);
}

.si-claim.is-off {
	border-color: rgba(255, 255, 255, 0.14);
	background: rgba(255, 255, 255, 0.14);
	box-shadow: none;
}

.si-claim-text {
	color: #0F1F3A;
	font-size: 24rpx;
	font-weight: 900;
	font-style: italic;
}

.si-claim.is-off .si-claim-text {
	color: rgba(255, 255, 255, 0.6);
}

/* 链条节点：挂在行底部两侧，把上下两天串起来（行间距只有 12rpx，
   所以节点要探到行外，父级不能 overflow:hidden） */
.si-chain {
	position: absolute;
	right: 0;
	bottom: -32rpx;
	left: 0;
	z-index: 2;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0 2rpx;
	pointer-events: none;
}

/* 节点往回收半个宽度：圆心正好落在行的左右边框上，
   这样不会压住行内的金币和金额 */
.si-chain-node {
	width: 20rpx;
	height: 66rpx;
	margin: 0 -8rpx;
}

.si-days-empty {
	padding: 60rpx 0;
	color: rgba(255, 255, 255, 0.5);
	font-size: 24rpx;
	text-align: center;
}

/* ── 区块卡（门槛 / 月历 / 规则） ──────────────────── */
.si-card {
	margin: 24rpx 24rpx 0;
	padding: 26rpx 24rpx;
	border-radius: 24rpx;
	border: 1rpx solid rgba(255, 255, 255, 0.1);
	background: rgba(0, 0, 0, 0.34);
	animation: siRise 0.42s ease both;
}

@keyframes siRise {
	from {
		opacity: 0;
		transform: translateY(16rpx);
	}
	to {
		opacity: 1;
		transform: translateY(0);
	}
}

.si-card-head {
	display: flex;
	align-items: center;
	gap: 12rpx;
	margin-bottom: 22rpx;
}

.si-card-bar {
	flex: none;
	width: 6rpx;
	height: 26rpx;
	border-radius: 3rpx;
	background: linear-gradient(180deg, #A71015 0%, #14305C 100%);
}

.si-card-title {
	flex: 1;
	min-width: 0;
	color: #FFFFFF;
	font-size: 28rpx;
	font-weight: 700;
	font-style: italic;
}

.si-card-extra {
	flex: none;
	color: rgba(255, 255, 255, 0.55);
	font-size: 22rpx;
}

/* ── 今日门槛两条进度 ─────────────────────────────── */
.si-gate + .si-gate {
	margin-top: 20rpx;
}

.si-gate-top {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 16rpx;
}

.si-gate-label {
	color: rgba(255, 255, 255, 0.66);
	font-size: 24rpx;
}

.si-gate-value {
	color: #F5F2EC;
	font-size: 25rpx;
	font-weight: 700;
}

.si-bar {
	position: relative;
	height: 12rpx;
	margin-top: 12rpx;
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.1);
	overflow: hidden;
}

.si-bar-fill {
	height: 100%;
	border-radius: 999rpx;
	background: linear-gradient(90deg, #153362 0%, #E53036 100%);
	box-shadow: 0 0 12rpx rgba(229, 48, 54, 0.5);
	transition: width 0.5s ease;
}

.si-gate-note {
	display: block;
	margin-top: 18rpx;
	color: #FACC58;
	font-size: 22rpx;
	text-align: center;
}

/* ── 月历 ─────────────────────────────────────────── */
.si-cal {
	padding: 20rpx 8rpx 10rpx;
	border-radius: 16rpx;
	background: rgba(0, 0, 0, 0.28);
}

.si-cal-head {
	display: flex;
	justify-content: flex-end;
	padding: 0 8rpx 12rpx;
}

.si-cal-lg {
	display: flex;
	align-items: center;
	gap: 8rpx;
}

.si-cal-dot {
	width: 14rpx;
	height: 14rpx;
	border-radius: 50%;
	background: rgba(255, 255, 255, 0.25);
}

.si-cal-dot.is-done {
	background: #00C2B2;
}

.si-cal-lg-text {
	color: rgba(255, 255, 255, 0.5);
	font-size: 20rpx;
}

.si-cal-grid {
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	gap: 10rpx 6rpx;
}

.si-cal-week {
	color: rgba(255, 255, 255, 0.4);
	font-size: 20rpx;
	text-align: center;
}

.si-cal-cell {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 58rpx;
}

.si-cal-day {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 54rpx;
	height: 54rpx;
	border-radius: 50%;
	border: 1rpx solid transparent;
}

.si-cal-num {
	color: rgba(255, 255, 255, 0.62);
	font-size: 23rpx;
}

.si-cal-day.is-future .si-cal-num {
	color: rgba(255, 255, 255, 0.24);
}

.si-cal-day.is-signed {
	background: linear-gradient(160deg, #00C2B2 0%, #007F79 100%);
	box-shadow: 0 0 12rpx rgba(0, 194, 178, 0.45);
}

.si-cal-check {
	color: #0E1725;
	font-size: 23rpx;
	font-weight: 800;
}

.si-cal-day.is-today {
	border-color: rgba(248, 182, 18, 0.7);
	background: rgba(248, 182, 18, 0.14);
}

.si-cal-day.is-today .si-cal-num {
	color: #FBD36E;
	font-weight: 800;
}

/* ── 规则 ─────────────────────────────────────────── */
.si-rule + .si-rule {
	margin-top: 22rpx;
}

.si-rule-head {
	display: block;
	padding-left: 14rpx;
	border-left: 4rpx solid rgba(167, 16, 21, 0.7);
	color: #FFFFFF;
	font-size: 25rpx;
	font-weight: 700;
	line-height: 1.4;
}

.si-rule-body {
	display: flex;
	flex-direction: column;
	gap: 10rpx;
	margin-top: 12rpx;
	padding-left: 18rpx;
}

.si-rule-line {
	display: flex;
	align-items: flex-start;
	gap: 12rpx;
}

.si-rule-no {
	flex: none;
	color: rgba(167, 16, 21, 0.85);
	font-size: 22rpx;
	font-weight: 700;
	line-height: 1.66;
}

.si-rule-copy {
	flex: 1;
	min-width: 0;
	color: rgba(245, 242, 236, 0.74);
	font-size: 22rpx;
	line-height: 1.66;
}

.si-rule-desc {
	margin-top: 22rpx;
	padding-top: 20rpx;
	border-top: 1rpx solid rgba(255, 255, 255, 0.08);
	color: rgba(245, 242, 236, 0.62);
	font-size: 22rpx;
	line-height: 1.7;
}

/* 中文下取消斜体：CSS 斜切中文字形会变形，标题和数字都不斜 */
.si-page.is-zh .si-banner-title,
.si-page.is-zh .si-banner-pill-text,
.si-page.is-zh .si-day-title,
.si-page.is-zh .si-card-title,
.si-page.is-zh .si-claim-text,
.si-page.is-zh .si-reward-num {
	font-style: normal;
}
</style>
