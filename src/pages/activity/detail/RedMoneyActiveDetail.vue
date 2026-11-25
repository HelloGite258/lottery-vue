<template>
	<view class="campaign-page red-money-page">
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
					<!-- 主卡：左侧「状态 + 倒计时 + 场次」/ 右侧礼盒图 + 奖励角标。
					     之前这里只有一枚 kicker 加一行巨大数字，卡右侧整块是空的，
					     跟首充、注册礼那几张卡的版式完全不一个路子。
					     现在照它们的骨架来：文字列只占 58%，礼盒图压在右侧，奖励上限挂在图上。 -->
					<view v-if="running || nextCountdown" class="hero-card">
						<view class="hero-orb"></view>
						<view class="hero-copy">
							<view class="hero-kicker">
								<svg-icon name="gift" :size="26" class="hero-kicker-ico" />
								<text>{{ running ? $t('redMoneyActivity.sessionRunning') : $t('redMoneyActivity.heroNextKicker') }}</text>
							</view>
							<text class="hero-clock">{{ running ? countdown : nextCountdown }}</text>
							<text v-if="heroNoteText" class="hero-note">{{ heroNoteText }}</text>
						</view>
						<view class="hero-art-wrap">
							<image class="hero-art" src="/static/active/activity-gift-chest-transparent.webp" mode="aspectFit"></image>
							<view v-if="maxRewardText" class="hero-bonus">
								<text class="hero-bonus-label">{{ $t('redMoneyActivity.heroBonusLabel') }}</text>
								<text class="hero-bonus-value">{{ maxRewardText }}</text>
							</view>
						</view>
					</view>

					<!-- 场次：只列「进行中 + 还没开始」的，已结束的收成一行小结。
					     原来 6 格全铺，一天里大半场都是灰的，整块像死了一样。 -->
					<view class="section-card">
						<text class="section-title">{{ $t('redMoneyActivity.sessionsTitle') }}</text>
						<view v-if="openSessionRows.length" class="session-grid">
							<view
								v-for="row in openSessionRows"
								:key="row.startTime"
								:class="['session-chip', { 'is-running': row.running }]"
							>
								<text class="session-range">{{ row.startTime }} - {{ row.endTime }}</text>
								<text class="session-state">{{ sessionStateText(row) }}</text>
							</view>
						</view>
						<text v-else class="session-empty">{{ $t('redMoneyActivity.noSession') }}</text>
						<text v-if="pastSessionCount" class="session-past">
							{{ $t('redMoneyActivity.sessionsPastCount', { count: pastSessionCount }) }}
						</text>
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

					<!-- CTA 是 fixed 的，页尾补一段空白，别让最后一行规则压在按钮下面 -->
					<view v-if="running" class="bottom-pad"></view>
				</template>
			</view>
		</scroll-view>

		<!-- 主按钮只在场次进行中出现：不在场次时没有可点的动作，
		     与其放一个禁用的灰按钮，不如不放 -->
		<view v-if="running && countdown" class="fixed-cta">
			<view class="fixed-cta-copy">
				<text class="fixed-cta-label">{{ $t('redMoneyActivity.ctaLabel') }}</text>
				<text class="fixed-cta-value">{{ countdown }}</text>
			</view>
			<view class="fixed-btn" @tap="enterRain">
				<text>{{ $t('redMoneyActivity.enterNow') }}</text>
				<uni-icons type="right" size="15" color="#ffffff"></uni-icons>
			</view>
		</view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { getGiftList } from '@/api/promotions.js'
	import {
		RED_MONEY_ACTIVITY_ID,
		formatCountdown,
		parseRedMoneyConfig,
		requestOpenMoneyRainAfterReturn,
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
			// 只留「进行中 + 还没开始」的场次；已结束的从网格里撤掉，避免一整屏灰格
			openSessionRows() {
				return this.sessionRows.filter((row) => !row.past)
			},
			pastSessionCount() {
				return this.sessionRows.filter((row) => row.past).length
			},
			// 主卡倒计时下面那行小字：进行中报本场时段，否则报下一场几点开始
			heroNoteText() {
				if (this.running) {
					const start = String(this.period.startTime || '')
					const end = String(this.period.endTime || '')
					// 后端只给了 endRemainSeconds、没给时段时不硬拼「Sesión  - 」
					if (!start || !end) return ''
					return this.$t('redMoneyActivity.heroRange', { start, end })
				}
				const next = this.sessionRows.find((row) => !row.past && !row.running)
				if (next) {
					return this.$t('redMoneyActivity.heroNextDesc', { time: next.startTime })
				}
				return this.$t('redMoneyActivity.heroNextLabel')
			},
			// 主卡右侧奖励角标：后台配了 maxReward 才显示（没配就不摆一个 $0）
			maxRewardText() {
				const max = Number(this.config.maxReward)
				if (!Number.isFinite(max) || max <= 0) return ''
				return this.money(max)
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
			// 主按钮「Entrar ahora」：红包雨弹层由首页壳里的 MoneyRainHost 负责，
			// 这一页自己不开弹窗。直接 emit 会丢——那一刻宿主还没挂载；
			// 所以先把「回来就开」的意图记下，回首页后宿主挂载时自己消费。
			enterRain() {
				requestOpenMoneyRainAfterReturn()
				startDualPageSlide('back')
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

/* ── 背景：这一页要自己一套，不能吃全站统一底 ──
   theme.css 末尾有一条「全站页面底色统一 = 首页」的兜底：
     html .page-bg.page-bg { … radial-gradient(100% 70% at 50% 25%, #161514 → #0B0B0D) !important }
   它把上半屏整片铺成 rgb(22,21,20) 的暖灰、往下转黑，没有方向光也没有质感，
   在 390 宽的手机上就是一团糊住的灰雾——红包雨页最显眼就是因为它是全屏独立页。
   同类规则还有 html .campaign-page > .page-bg（已被 :not(.red-money-page) 排除）。
   本页的覆盖必须同时满足：特异性高于 (0,2,1)、带 !important、并且用类名双写，
   否则会被那两条按源顺序压回去。

   新版只做三件事，把「平涂」拆成有方向的层次：
   1. 顶部一束香槟金主光，衰减快，不往卡片区漫；
   2. 纵向明度梯走暖黑（hue≈30），不做中性灰；
   3. ::after 叠 2.8% 的胶片颗粒——纯色渐变在手机上一定有色彩断层，
      颗粒是消除断层、把「糊」变成「哑光」的关键，也是首页在用的同一招。
   第二处散光（曾经在左下加余温）已去掉：卡片几乎占满屏宽，背景只在缝里露一条，
   多一盏灯只会让那条缝变脏，留「一盏主光 + 一条纵向梯」就够。 */
html .red-money-page > .page-bg.page-bg {
	background-color: #07070A !important;
	background-image:
		radial-gradient(80% 30% at 50% -8%, rgba(240, 190, 108, 0.2) 0%, rgba(214, 152, 74, 0.075) 34%, rgba(150, 96, 44, 0.022) 56%, rgba(0, 0, 0, 0) 72%),
		linear-gradient(180deg, #14100C 0%, #0C0A08 28%, #08080A 64%, #070709 100%) !important;
	background-repeat: no-repeat !important;
	background-position: center center !important;
	background-size: 100% 100% !important;
}

html .red-money-page > .page-bg.page-bg::after {
	content: "";
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	pointer-events: none;
	opacity: 0.028;
	background-repeat: repeat;
	/* 与首页 --lobby-noise-page 同一份 feTurbulence 噪点 */
	background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

/* 页头：全站是 rgba(10,10,11,.82) 一块平涂，压在暖光顶上会出现一条「发蓝的灰」横带。
   改成顶部暖黑实、向下渐透，跟背景接上。 */
.page-header {
	background: linear-gradient(180deg, rgba(20, 16, 12, 0.94) 0%, rgba(11, 9, 7, 0.5) 100%);
	box-shadow: 0 1rpx 0 rgba(226, 190, 122, 0.07);
}

/* 区块卡：共享样式给的是 #151519 → #101013（偏蓝紫的冷黑），压在暖黑背景上
   色相打架，缝里那条冷灰就成了「脏」的来源。这里拉到同一暖侧，并比背景亮半档，
   让卡片重新有边界——共享值改不动（签到/转盘弹层还在用），只在本页覆盖。 */
.section-card {
	border-color: rgba(255, 255, 255, 0.055);
	background: linear-gradient(180deg, #16130F 0%, #100D0B 100%);
	box-shadow: inset 0 1rpx 0 rgba(255, 236, 208, 0.05);
}

/* ── 主卡：左侧「胶囊 + 倒计时 + 场次」/ 右侧礼盒图 + 奖励角标 ──
   骨架对齐首充、注册礼那两张卡：文字列只占 58%，图压在右侧，
   卡面不再是一行数字孤零零地挂在左边。 */
.hero-copy {
	position: relative;
	z-index: 2;
	width: 58%;
}

/* 右上角一团暖光：卡面右侧原来完全空的，加光晕后图有「被打亮」的落点 */
.hero-orb {
	position: absolute;
	top: -70rpx;
	right: -50rpx;
	width: 300rpx;
	height: 300rpx;
	border-radius: 50%;
	pointer-events: none;
	background: radial-gradient(circle, rgba(240, 194, 108, 0.22) 0%, rgba(240, 194, 108, 0.05) 46%, transparent 70%);
}

/* 倒计时：主视觉数字，香槟金 + 极淡暖光（同 campaign-detail 的 hero-amount 口径，
   只是从 62rpx 抬到 68rpx 并强制等宽，避免每秒跳秒时整行抖） */
.hero-clock {
	display: block;
	margin-top: 14rpx;
	color: #F3D095;
	font-size: 68rpx;
	font-weight: 800;
	line-height: 1.06;
	letter-spacing: 1rpx;
	font-variant-numeric: tabular-nums;
	text-shadow: 0 0 26rpx rgba(240, 196, 110, 0.16);
}

.hero-kicker {
	display: inline-flex;
	align-items: center;
	gap: 8rpx;
}

.hero-kicker-ico {
	flex: none;
}

.hero-art-wrap {
	position: absolute;
	z-index: 1;
	top: 16rpx;
	right: 4rpx;
	width: 246rpx;
	height: 226rpx;
}

.hero-art {
	position: absolute;
	top: 0;
	left: 0;
	width: 246rpx;
	height: 196rpx;
	/* 给礼盒打一圈暖光，让它「浮」在卡面上而不是贴上去 */
	filter: drop-shadow(0 6rpx 18rpx rgba(232, 168, 74, 0.4)) drop-shadow(0 0 34rpx rgba(240, 186, 96, 0.2));
}

/* 奖励上限角标：图中的盒子已经占满，角标落在图下面，不压图 */
.hero-bonus {
	position: absolute;
	right: 0;
	bottom: 0;
	left: 0;
	display: flex;
	align-items: baseline;
	justify-content: center;
	gap: 6rpx;
}

.hero-bonus-label {
	color: rgba(var(--th-tx-rgb), 0.5);
	font-size: 21rpx;
	letter-spacing: 0.5rpx;
}

.hero-bonus-value {
	color: #F2D293;
	font-size: 30rpx;
	font-weight: 800;
	letter-spacing: 0.5rpx;
}

.hero-note {
	display: block;
	margin-top: 12rpx;
	color: rgba(var(--th-tx-rgb), 0.7);
	font-size: 24rpx;
	letter-spacing: 0.5rpx;
}

/* 每日场次：2 列状态小卡，每张卡 = 时间段 + 状态小字；进行中金底提亮 */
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

/* 一天里只剩一场没开始时，别让它缩在半边留着右侧空白 */
.session-chip:only-child {
	grid-column: 1 / -1;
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

/* 无场次：不再借用规则列表的「•」条目，单独一行居中灰字 */
.session-empty {
	display: block;
	padding: 8rpx 0 4rpx;
	color: rgba(var(--th-tx-rgb), 0.42);
	font-size: 24rpx;
	text-align: center;
}

/* 已结束场次小结：一行灰字，放在网格下面 */
.session-past {
	display: block;
	margin-top: 16rpx;
	color: rgba(var(--th-tx-rgb), 0.32);
	font-size: 21rpx;
	text-align: center;
}

/* ── 底部固定条（进行中才出现）── */
.bottom-pad {
	height: 168rpx;
}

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
	border-top: 1rpx solid rgba(226, 190, 122, 0.16);
	background:
		radial-gradient(90% 120% at 50% 130%, rgba(226, 190, 122, 0.12) 0%, transparent 66%),
		rgba(10, 10, 11, 0.94);
	-webkit-backdrop-filter: blur(16px);
	backdrop-filter: blur(16px);
}

.fixed-cta-copy {
	flex: 1;
	min-width: 0;
}

.fixed-cta-label,
.fixed-cta-value {
	display: block;
	overflow: hidden;
	white-space: nowrap;
	text-overflow: ellipsis;
}

.fixed-cta-label {
	color: rgba(var(--th-tx-rgb), 0.58);
	font-size: 22rpx;
}

.fixed-cta-value {
	margin-top: 6rpx;
	color: #F2D19A;
	font-size: 28rpx;
	font-weight: 700;
	font-variant-numeric: tabular-nums;
}

.fixed-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 8rpx;
	min-width: 236rpx;
	padding: 22rpx 16rpx;
	border: 1rpx solid rgba(255, 236, 196, 0.4);
	border-radius: 12rpx;
	color: #1F1706;
	background: linear-gradient(180deg, #F3DAA8 0%, #D9B87A 52%, #C9A463 100%);
	font-size: 26rpx;
	font-weight: 800;
	box-shadow:
		inset 0 1rpx 0 rgba(255, 250, 236, 0.6),
		0 8rpx 22rpx -6rpx rgba(233, 190, 118, 0.5);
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
