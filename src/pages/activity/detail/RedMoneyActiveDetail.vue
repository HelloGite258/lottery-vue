<template>
	<!-- 弹层模式挂到 body：宿主的 tab-panel 带 transform（页面切换滑动），
	     会让 position: fixed 变成相对那块面板定位，弹层铺不满屏。
	     路由页模式（popup=false）不用 teleport，保持原渲染位置 -->
	<teleport to="body" :disabled="!popup">
	<view :class="['campaign-layer', popup && 'is-popup', popup && closing && 'is-closing']">
		<view v-if="popup" class="layer-mask" @tap="closeSheet"></view>
	<view :class="['campaign-page', 'red-money-page', popup && 'sheet-page']">
		<view class="page-bg"></view>
		<!-- 页头：参考图的导航是「返回 + 居中单行标题」。
		     原来这里是「标题 + 副标题」两行左对齐，占了 96rpx 还跟下面的 hero 大标题重复报一遍活动名。 -->
		<view class="page-header">
			<button class="back-btn" @tap="popup ? closeSheet() : goBack()">
				<uni-icons :type="popup ? 'closeempty' : 'left'" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<text class="header-title header-title--center">{{ titleText }}</text>
			<view class="header-gap"></view>
			<!-- 头部活动切换暂时下线：v-if 保留组件便于恢复，不渲染也不会触发请求 -->
			<activity-switcher v-if="false" :current-id="RED_MONEY_ACTIVITY_ID"  />
		</view>
		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view v-if="loading" class="state-text"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
					<!-- ── HERO：照参考图做成「活动落地页头」──
					     原来是一张塞着数字的横卡：标题在页头、倒计时在卡里、按钮钉在屏幕底部，
					     三件事分在三个地方，首屏没有一个完整的「这是什么 + 点哪里」。
					     参考图把标题、主图、主按钮竖着摞在首屏，滚都不用滚就能做决定。 -->
					<view class="hero-stage">
						<view class="hero-aura"></view>
						<view class="hero-rays"></view>
						<text class="hero-title">{{ titleText }}</text>
						<text class="hero-subline">{{ heroSubline }}</text>
						<view class="hero-art-wrap">
							<view class="hero-mist"></view>
							<image class="hero-art" src="/static/active/activity-gift-chest-transparent.webp" mode="aspectFit"></image>
						</view>
						<view :class="['hero-cta', { 'is-idle': !canEnter }]" @tap="enterRain">
							<text class="hero-cta-text">{{ heroCtaText }}</text>
						</view>
					</view>

					<!-- 当前场次：照参考图的「Round N en curso / 红包图标 / 时段 / 右侧倒计时」。
					     倒计时原来挂在 hero 里当主视觉，现在挪到这里——它回答的是「这一场还剩多久」，
					     属于场次信息，不是活动标题，放在首屏按钮下面才读得顺。 -->
					<view v-if="currentRange" class="section-card status-card">
						<text class="status-title">{{ currentTitle }}</text>
						<view class="status-body">
							<view class="status-ico">
								<view :class="['mini-envelope', running ? 'is-live' : 'is-next']"></view>
							</view>
							<view class="status-copy">
								<text class="status-range">{{ currentRange }}</text>
								<text class="status-hint">{{ running ? $t('redMoneyActivity.statusAvailable') : $t('redMoneyActivity.statusUpcoming') }}</text>
							</view>
							<view class="status-timer">
								<text class="status-timer-label">{{ running ? $t('redMoneyActivity.ctaLabel') : $t('redMoneyActivity.startsIn') }}</text>
								<text class="status-timer-value">{{ running ? countdown : nextCountdown }}</text>
							</view>
						</view>
					</view>

					<!-- ── 今日场次：3 列网格（照参考图）──
					     横向滚动条一次只能看见 4 格，还得左右滑才知道今天有几场；
					     参考图把一整天的场次铺成网格，扫一眼就数得清。
					     状态不用描边区分，用「填充」区分：
					       进行中 = 亮绿实底 + 深色字（全场唯一实心格，最跳）
					       下一场 = 深底 + 金框（第二跳，告诉你去哪儿等）
					       已结束 = 压到 35%（直接退到背景里）
					       其余   = 深底白字 -->
					<view class="section-card sessions-card">
						<view class="sessions-head">
							<text class="section-title">{{ $t('redMoneyActivity.roundsTitle') }}</text>
							<text v-if="remainingSessionCount > 0" class="sessions-count">
								{{ $t('redMoneyActivity.sessionsLeft', { count: remainingSessionCount }) }}
							</text>
						</view>
						<view v-if="sessionRows.length" class="round-grid">
							<view
								v-for="(row, index) in sessionRows"
								:key="row.startTime"
								:class="['round-cell', row.running ? 'is-live' : (row.past ? 'is-past' : (row.next ? 'is-next' : 'is-idle'))]"
							>
								<text class="round-label">{{ row.running ? $t('redMoneyActivity.liveTag') : $t('redMoneyActivity.roundLabel', { n: index + 1 }) }}</text>
								<text class="round-time">{{ row.startTime }}–{{ row.endTime }}</text>
							</view>
						</view>
						<text v-else class="session-empty">{{ $t('redMoneyActivity.noSession') }}</text>
					</view>

					<!-- ── 奖励（照参考图的 Premios）──
					     两行都用「红包图标 + 名称 + 右侧数值」的同一骨架，红封 / 金封区分性质：
					     红封是拿得到的钱（每场区间），金封是要满足的条件（提现投注倍数）。
					     数值全部来自后台配置，没有配置就不渲染这一行，不摆空壳。 -->
					<view v-if="prizeRows.length" class="section-card prizes-card">
						<text class="section-title">{{ $t('redMoneyActivity.prizesTitle') }}</text>
						<view v-for="prize in prizeRows" :key="prize.key" class="prize-row">
							<view class="prize-ico">
								<view :class="['mini-envelope', prize.gold ? 'is-gold' : 'is-red']"></view>
							</view>
							<text class="prize-name">{{ prize.label }}</text>
							<text :class="['prize-value', { 'is-gold': prize.gold }]">{{ prize.value }}</text>
						</view>
					</view>

					<!-- 抢钞票四步：2×2 网格 + 图标。
					     竖排四条纯文字读起来像说明书；网格把节奏拉开，图标承担识别，
					     文案只留一行，整块高度从 ~330rpx 压到 ~230rpx。 -->
					<view class="section-card how-card">
						<text class="section-title">{{ $t('redMoneyActivity.howToTitle') }}</text>
						<view class="how-grid">
							<view v-for="step in howToSteps" :key="step.no" class="how-cell">
								<view class="how-cell-head">
									<view class="how-cell-ico">
										<svg-icon :name="step.icon" :size="28" class="how-cell-svg" />
									</view>
									<text class="how-cell-no">{{ step.no }}</text>
								</view>
								<text class="how-cell-text">{{ step.text }}</text>
							</view>
						</view>
					</view>

					<!-- 规则：编号条目。原来五段连续段落像一份文档，
					     编号章 + 左对齐正文让每一行有独立起点，扫读成本低很多。 -->
					<view class="section-card rules-card">
						<text class="section-title">{{ $t('redMoneyActivity.rulesTitle') }}</text>
						<view v-for="(item, index) in ruleItems" :key="'rule-' + index" class="rule-item">
							<text class="rule-no">{{ index + 1 }}</text>
							<text class="rule-text">{{ item }}</text>
						</view>
						<view v-if="wagerExplain" class="rule-highlight">
							<text class="rule-highlight-text">{{ wagerExplain }}</text>
						</view>
						<text class="rule-final">{{ $t('redMoneyActivity.finalRule') }}</text>
					</view>

					<!-- 主按钮已经挪进首屏 hero，页尾不再需要给固定条留位 -->
					<view class="bottom-pad"></view>
				</template>
			</view>
		</scroll-view>
	</view>
	</view>
	</teleport>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { getGiftList } from '@/api/promotions.js'
	import {
		RED_MONEY_ACTIVITY_ID,
		formatCountdown,
		parseRedMoneyConfig,
		requestOpenMoneyRain,
		requestOpenMoneyRainAfterReturn,
		resolveRedMoneyCountdown,
		resolveRedMoneySchedule,
		resolveRedMoneySessions
	} from '@/utils/money-rain.js'
	import { getActivityDetailContext } from '@/utils/activity-detail-context.js'
	import { queryRedMoneyTime } from '@/api/red-money.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'

	// 详情页展示的「每场最高金额」：不再跟后台 params.maxReward 走，固定 100。
	// 后台配 10 时页面也显示 $100，改这个常量即可；场次与提现倍数仍读后台配置。
	const DEFAULT_MAX_REWARD = 100

	export default {
		components: { ActivitySwitcher },
		/* popup = 作为弹层使用（首页活动横幅点开）：不自带页面栈，
		   关闭只 emit('close') 交给宿主卸载；路由页直接用地址打开时不传，关掉走返回 */
		props: {
			popup: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				RED_MONEY_ACTIVITY_ID,
				closing: false,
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
			// 场次：一天的全部时段 + 三个状态标记。
			// next = 「第一个还没开始的」，网格里给它金框——参考图就靠这一格告诉你去哪儿等；
			// 这个标记必须在同一处算，模板里 v-for 拿不到相邻项，没法自己判断。
			sessionRows() {
				const rows = resolveRedMoneySessions(this.config.timeList, this.nowTick)
				let marked = false
				return rows.map((row) => {
					const next = !marked && !row.past && !row.running
					if (next) marked = true
					return next ? Object.assign({}, row, { next: true }) : row
				})
			},
			pastSessionCount() {
				return this.sessionRows.filter((row) => row.past).length
			},
			// 今天还没走完的场次数（含进行中）：标题右侧那句「今日还剩 N 场」用它
			remainingSessionCount() {
				return this.sessionRows.filter((row) => !row.past).length
			},
			// hero 副标题：报「每场最高 $100」，金额取本地常量，不再依赖后台是否配了上限
			heroSubline() {
				return this.$t('redMoneyActivity.heroSubline', { amount: this.money(DEFAULT_MAX_REWARD) })
			},
			// 首屏大按钮：只有真在场次里才可点。
			// 不在场次时按钮不隐藏也不置灰成半透明——参考图那枚按钮是页面的行动锚点，
			// 拿掉之后首屏就只剩一张图，不如让它带着「几点开始」继续待在那儿。
			canEnter() {
				return this.running && !!this.countdown
			},
			heroCtaText() {
				if (this.canEnter) return this.$t('redMoneyActivity.claimNow')
				const next = this.sessionRows.find((row) => row.next)
				if (next) return this.$t('redMoneyActivity.claimStartsAt', { time: next.startTime })
				return this.$t('redMoneyActivity.claimNow')
			},
			// 当前场次卡：进行中报本场，否则报下一场；两样都没有（今天已结束）就不渲染
			currentTitle() {
				if (this.running) return this.$t('redMoneyActivity.currentRound', { n: this.currentRoundNo })
				return this.$t('redMoneyActivity.nextRoundLabel')
			},
			currentRoundNo() {
				const index = this.sessionRows.findIndex((row) => row.running)
				return index >= 0 ? index + 1 : 0
			},
			currentRange() {
				if (this.running) {
					const start = String(this.period.startTime || '')
					const end = String(this.period.endTime || '')
					// 后端只给了 endRemainSeconds、没给时段：退回「进行中」，别拼出「– 」
					if (start && end) return start + ' – ' + end
					return this.$t('redMoneyActivity.sessionRunning')
				}
				const next = this.sessionRows.find((row) => row.next)
				return next ? next.startTime + ' – ' + next.endTime : ''
			},
			// 奖励两条：每场金额固定默认值 + 提现所需投注倍数（倍数读后台配置）。
			// 金额不再取 params.minReward / maxReward，后台配多少都不影响这里显示。
			prizeRows() {
				const rows = []
				rows.push({ key: 'round', gold: false, label: this.$t('redMoneyActivity.prizeRound'), value: this.money(DEFAULT_MAX_REWARD) })
				const odd = Number(this.config.betAmountLimit)
				if (Number.isFinite(odd) && odd > 0) {
					const oddText = odd % 1 === 0 ? String(odd) : String(Math.round(odd * 100) / 100)
					rows.push({ key: 'wager', gold: true, label: this.$t('redMoneyActivity.prizeWager'), value: 'x' + oddText })
				}
				return rows
			},
			// 抢钞票四步：图标承担识别、编号承担顺序，文案只留一句
			howToSteps() {
				return [
					{ no: 1, icon: 'flame', text: this.$t('redMoneyActivity.howTo1') },
					{ no: 2, icon: 'coins', text: this.$t('redMoneyActivity.howTo2') },
					{ no: 3, icon: 'gauge', text: this.$t('redMoneyActivity.howTo3') },
					{ no: 4, icon: 'calendar', text: this.$t('redMoneyActivity.howTo4') }
				]
			},
			// 规则正文：五条规则拆成编号条目，打码示例和免责声明单独放在后面
			ruleItems() {
				return [
					this.$t('redMoneyActivity.rule1'),
					this.$t('redMoneyActivity.rule2'),
					this.$t('redMoneyActivity.rule3'),
					this.$t('redMoneyActivity.claimLimitBody'),
					this.$t('redMoneyActivity.abuseRule')
				]
			},
			// 规则区那条「金额 × 倍数 = 流水」的算式：倍数没配就不显示这条高亮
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
			clearTimeout(this._closeTimer)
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
			/* 关闭：先播下滑退场（200ms）再收尾。
			   弹层模式只 emit('close')，不碰路由；路由页模式才返回 */
			closeSheet() {
				if (this.closing) return
				this.closing = true
				clearTimeout(this._closeTimer)
				this._closeTimer = setTimeout(() => {
					this._closeTimer = null
					if (this.popup) {
						this.$emit('close')
						this.closing = false
						return
					}
					this.goBack()
				}, 200)
			},
			goBack() {
				startDualPageSlide('back')
				// 活动详情返回统一落首页
				reLaunchWithProgress({ url: '/home' })
			},
			// 主按钮「Entrar ahora」：红包雨弹层由首页壳里的 MoneyRainHost 负责。
			// 弹层模式下宿主就在当前壳里，直接发事件开场；路由页模式宿主还没挂载、
			// 事件会丢，所以先记「回来就开」的意图，回首页后由宿主消费。
			enterRain() {
				if (this.popup) {
					this.$emit('close')
					requestOpenMoneyRain()
					return
				}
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

/* 这层在路由页模式下只是占位容器：撑满可用高度，页面根节点的 height:100%
   才有参照，否则百分比高度会退化成 auto，内容区被压成 0。
   弹层模式（.is-popup）由 campaign-detail.css 接管成 fixed 整屏层。 */
.campaign-layer {
	display: flex;
	flex-direction: column;
	height: 100%;
	min-height: 0;
}

/* ── 青碧令牌：把这一页从「金黑」整族挪到青绿侧 ──
   campaign-detail.css 在 .campaign-page 上钉了一套局部令牌（--th-bg / --th-panel /
   --th-tx / --th-gold / --th-accent），共享样式里的卡片底、标题、正文、副文本全部从这里取色。
   所以在同一元素上重新赋值，比逐条去改共享选择器干净得多：改一处，整页跟着走，
   且只在本页生效——签到、转盘、首充、救济金仍然是它们原来的金黑。
   选择器写成 html .red-money-page，是为了稳过 .campaign-page（同元素、源顺序无关）。 */
html .red-money-page {
	--th-bg-rgb: 4, 12, 13;
	--th-bg: #040C0D;
	--th-bg-top: #082024;
	--th-panel-rgb: 12, 34, 36;
	/* 正文从 #E8E8EB（中性白）挪到 #E4F0EC（带 5% 青的白）：
	   纯中性白压在青绿底上会发灰，带一点同色相的白才像同一盏灯照出来的 */
	--th-tx-rgb: 228, 240, 236;
	--th-tx: #E4F0EC;
	--th-tx-strong: #F2FBF8;
	--th-gold-rgb: 47, 191, 160;
	--th-gold: #2FBFA0;
	--th-gold-deep: #1E8E7E;
	--th-amber-rgb: 47, 191, 160;
	--th-accent-rgb: 47, 191, 160;
	--th-accent: #2FBFA0;
}

/* ── 背景：这一页要自己一套，不能吃全站统一底 ──
   theme.css 末尾有一条「全站页面底色统一 = 首页」的兜底：
     html .page-bg.page-bg { … radial-gradient(100% 70% at 50% 25%, #141516 → #0B0B0D) !important }
   它把上半屏整片铺成 rgb(20, 21, 22) 的暖灰、往下转黑，没有方向光也没有质感，
   在 390 宽的手机上就是一团糊住的灰雾——红包雨页最显眼就是因为它是全屏独立页。
   同类规则还有 html .campaign-page > .page-bg（已被 :not(.red-money-page) 排除）。
   本页的覆盖必须同时满足：特异性高于 (0,2,1)、带 !important、并且用类名双写，
   否则会被那两条按源顺序压回去。

   色相从上一版的「绿」(hue≈165) 挪到「深青」(hue≈187)，对齐参考图那层 #082F32：
   青比绿冷、比蓝暖，大面积铺开时更像夜色里的一片光，不容易显出土气。
   层次只有三件：顶部一束青主光、纵向明度梯、2.8% 胶片颗粒（消断层，首页同款）。 */
html .red-money-page > .page-bg.page-bg {
	background-color: #040C0D !important;
	background-image:
		radial-gradient(84% 34% at 50% -6%, rgba(52, 208, 196, 0.20) 0%, rgba(30, 150, 152, 0.07) 36%, rgba(14, 80, 84, 0.022) 58%, rgba(0, 0, 0, 0) 74%),
		linear-gradient(180deg, #082024 0%, #061417 30%, #050E10 66%, #040C0D 100%) !important;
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

/* ── 页头：参考图的导航是「返回 + 居中单行标题」──
   全站页头是 rgba(10,10,11,.82) 一块平涂，压在青绿顶上会切出一条发灰的横带，
   所以这里换成顶部深青实、向下渐透。 */
.page-header {
	background: linear-gradient(180deg, rgba(8, 26, 28, 0.92) 0%, rgba(5, 14, 16, 0.42) 100%);
	box-shadow: 0 1rpx 0 rgba(52, 208, 196, 0.08);
}

.header-title--center {
	flex: 1;
	min-width: 0;
	text-align: center;
	font-size: 28rpx;
	font-weight: 700;
}

/* 右侧占位：左边返回键 64rpx，右边不留同宽的话标题会整体偏左 */
.header-gap {
	flex: none;
	width: 64rpx;
}

/* ── 区块卡 ──
   共享样式给的是 #151519 → #101013（偏蓝紫的冷黑），压在青绿背景上色相打架，
   缝里那条冷灰就成了「脏」的来源。拉到同一青侧，并比背景亮一档：
   卡片和背景色相差接近零，边界只能靠明度撑，#0A2426 压在 #061417 上才看得出卡片浮着。 */
.section-card {
	border-color: rgba(190, 245, 240, 0.075);
	background: linear-gradient(180deg, #0C2426 0%, #081A1C 100%);
	box-shadow: inset 0 1rpx 0 rgba(200, 245, 240, 0.055);
	margin-bottom: 24rpx;
}

/* 参考图的卡标题是 20px 的粗白字，共享样式给的是 28rpx/600，在真机上偏小偏细，
   整页读起来像"说明文档"而不是"活动页"。本页抬到 30rpx/800。 */
.section-card .section-title {
	font-size: 30rpx;
	font-weight: 800;
	color: #F2FBF8;
}

/* 卡标题左那条竖线在共享样式里是硬编码的金（rgba(122, 172, 207,.7)），不吃 --th-gold，
   所以必须单独点名覆盖一次，否则每张卡都挂着一条金色小棍。 */
.section-title::before {
	background: rgba(52, 208, 196, 0.72);
}

/* ═══════════════════════════════════════════════════════════
   HERO：活动落地页头（照参考图）
   标题 / 副标题 / 主图 / 主按钮竖着摞在首屏，滚都不用滚就知道「这是什么 + 点哪里」。
   出血到屏幕两边（负 margin 抵掉 .page-content 的 24rpx），光晕才能铺满整条横幅。
   ═══════════════════════════════════════════════════════════ */
.hero-stage {
	position: relative;
	margin: -24rpx -24rpx 24rpx;
	padding: 34rpx 24rpx 30rpx;
	overflow: hidden;
}

/* 主光：从标题正上方打下来，只负责把标题和礼盒托起来，不往卡片区漫 */
.hero-aura {
	position: absolute;
	top: -180rpx;
	left: 50%;
	width: 860rpx;
	height: 640rpx;
	margin-left: -430rpx;
	border-radius: 50%;
	pointer-events: none;
	background: radial-gradient(circle, rgba(52, 216, 200, 0.19) 0%, rgba(44, 190, 186, 0.055) 46%, rgba(0, 0, 0, 0) 72%);
}

/* 斜向光线：只在右上角压两道，模拟参考图里从舞台顶棚打下来的光柱。
   不用动画——一条静态的、几乎看不见的光，比一条会呼吸的光更不容易显廉价。 */
.hero-rays {
	position: absolute;
	top: -60rpx;
	right: -80rpx;
	width: 520rpx;
	height: 460rpx;
	pointer-events: none;
	opacity: 0.5;
	background:
		linear-gradient(72deg, rgba(120, 245, 226, 0) 34%, rgba(120, 245, 226, 0.075) 42%, rgba(120, 245, 226, 0) 50%),
		linear-gradient(72deg, rgba(120, 245, 226, 0) 54%, rgba(120, 245, 226, 0.05) 61%, rgba(120, 245, 226, 0) 69%);
}

/* 大标题：参考图是金黄渐变 + 粗描边，这里换成青白渐变——
   同一套「赌场招牌」的骨架，但不住回金黑里。字重给到 900，小屏上才撑得住。 */
.hero-title {
	position: relative;
	z-index: 2;
	display: block;
	text-align: center;
	color: #EAFFF9;
	font-size: 52rpx;
	font-weight: 900;
	line-height: 1.14;
	letter-spacing: 1rpx;
	text-transform: uppercase;
	text-shadow:
		0 0 42rpx rgba(52, 216, 200, 0.38),
		0 4rpx 2rpx rgba(0, 0, 0, 0.45);
}

.hero-subline {
	position: relative;
	z-index: 2;
	display: block;
	margin-top: 12rpx;
	text-align: center;
	color: #8FE3CC;
	font-size: 25rpx;
	font-weight: 700;
	letter-spacing: 0.5rpx;
}

.hero-art-wrap {
	position: relative;
	z-index: 1;
	height: 380rpx;
	margin-top: 2rpx;
}

.hero-art {
	position: absolute;
	top: 0;
	left: 50%;
	width: 470rpx;
	height: 380rpx;
	margin-left: -235rpx;
	/* 礼盒是外部素材（红金、硬边抠图、改不了色）。要让它「站在场景里」只有两件事管用：
	     光的方向和色温对得上、脚下有接触面。
	   之前那圈 34rpx 的青绿外发光是「抠图感」的主因：青光是发散的、把整个轮廓包住，
	   看起来像把产品图打在一块灯箱上。现在青只留在背景的光里，物体本身只带
	   「一点暖色自发光 + 一层下沉黑影」，颜色逻辑才顺。 */
	/* 阴影必须走 drop-shadow：它沿 alpha 轮廓投，只落在物体「外面」，
	   所以金币缝隙里会自然露出地面、盒子底边不会被一条暗带切断。
	   之前试过在上面盖一层椭圆暗雾，结果把金币压成一块脏斑——方向错了。
	     第 1 层：贴地的硬影（接触面，让盒子「压」在桌上）
	     第 2 层：大范围虚影（环境遮挡，把周围压暗一点，物体就不跳）
	     第 3 层：一点暖色自发光（金红材质自己在发光，不是被青灯照亮的） */
	filter:
		/* 环境色：左上角有一束青绿主光，物体受光的那一侧边缘应该泛青。
		   做法是把「青色的影子」往左上偏移几个像素——drop-shadow 沿 alpha 轮廓投，
		   所以它只在轮廓外侧露出 1~2px，正好是一条跟形状完全吻合的边光，
		   比任何描边都自然（描边会把内部的暗部也一起涂亮）。 */
		saturate(0.93) brightness(0.97) contrast(1.04)
		drop-shadow(-8rpx -8rpx 12rpx rgba(96, 232, 204, 0.5))
		/* 接触影：贴地那一层，硬、短、黑 */
		drop-shadow(0 6rpx 7rpx rgba(0, 0, 0, 0.55))
		/* 环境遮蔽：大、软、淡，把物体周身压暗一圈，它就不「跳」出画面了 */
		drop-shadow(0 20rpx 26rpx rgba(0, 0, 0, 0.42));
}

/* 礼盒脚下那团光：盒身金红发亮，落在地面上会留一圈暖反光。
   之前这里是青色雾——发光体脚下不可能是青的，这是色温说反了。 */
.hero-mist {
	position: absolute;
	left: 50%;
	bottom: 10rpx;
	width: 400rpx;
	height: 96rpx;
	margin-left: -200rpx;
	border-radius: 50%;
	pointer-events: none;
	background: radial-gradient(ellipse at center, rgba(62, 146, 206, 0.22) 0%, rgba(46, 114, 162, 0.07) 46%, rgba(0, 0, 0, 0) 72%);
}

/* 礼盒脚下那团光：盒身金红发亮，落在地面上会留一圈暖反光。
   之前这里是青色雾——发光体脚下不可能是青的，色温说反了。 */

/* 主按钮：参考图那枚金色大按钮是整页的行动锚点。
   这里保留它的形（宽胶囊 + 厚底边 + 内高光），颜色换成本页的青，
   不做金色——用户刚把金黑否掉，主按钮再回金等于白改。 */
.hero-cta {
	position: relative;
	z-index: 3;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 520rpx;
	height: 96rpx;
	margin: 16rpx auto 0;
	border: 2rpx solid rgba(170, 250, 232, 0.5);
	border-radius: 18rpx;
	background: linear-gradient(180deg, #72EAD0 0%, #2FBFA0 48%, #17957E 100%);
	box-shadow:
		inset 0 2rpx 0 rgba(255, 255, 255, 0.45),
		inset 0 -5rpx 0 rgba(0, 40, 32, 0.22),
		0 12rpx 26rpx -8rpx rgba(0, 0, 0, 0.6),
		0 0 40rpx -6rpx rgba(52, 208, 196, 0.45);
	transition: transform 0.12s ease;
}

.hero-cta:active {
	transform: translateY(2rpx);
}

/* 不在场次：压饱和 + 压亮度，但仍然可读。参考图那枚按钮从不消失，
   它同时承担「告我还要等多久」——文字已经换成「Empieza 23:30」。 */
.hero-cta.is-idle {
	border-color: rgba(160, 230, 220, 0.22);
	background: linear-gradient(180deg, #2C4A47 0%, #1C3331 100%);
	box-shadow:
		inset 0 2rpx 0 rgba(255, 255, 255, 0.12),
		0 8rpx 20rpx -10rpx rgba(0, 0, 0, 0.6);
}

.hero-cta-text {
	color: #04231C;
	font-size: 32rpx;
	font-weight: 900;
	letter-spacing: 1rpx;
}

.hero-cta.is-idle .hero-cta-text {
	color: rgba(200, 240, 232, 0.72);
	font-size: 27rpx;
	font-weight: 700;
}

/* ═══════════════════════════════════════════════════════════
   当前场次卡（照参考图「Ronda N en curso + 红包图标 + 时段 + 右侧倒计时」）
   ═══════════════════════════════════════════════════════════ */
.status-title {
	display: block;
	color: #F2FBF8;
	font-size: 30rpx;
	font-weight: 800;
	letter-spacing: 0.5rpx;
}

.status-body {
	display: flex;
	align-items: center;
	margin-top: 22rpx;
}

.status-ico {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: none;
	width: 84rpx;
	height: 84rpx;
	margin-right: 20rpx;
	border-radius: 16rpx;
	background: rgba(255, 255, 255, 0.04);
}

/* 迷你红包：参考图那一列都靠这枚小红封图标认「这是场次」。
   用两层伪元素画出「红封 + 金色封印」，比缩小一张礼盒图清楚得多。 */
.mini-envelope {
	position: relative;
	width: 44rpx;
	height: 52rpx;
	border-radius: 9rpx;
	box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.32), 0 4rpx 10rpx -3rpx rgba(0, 0, 0, 0.55);
}

.mini-envelope.is-red,
.mini-envelope.is-live {
	background: linear-gradient(165deg, #FF6B5B 0%, #D0231C 62%, #A31410 100%);
}

.mini-envelope.is-gold,
.mini-envelope.is-next {
	background: linear-gradient(165deg, #72E5FB 0%, #3794D7 62%, #1D73B0 100%);
}

.mini-envelope::after {
	content: '';
	position: absolute;
	top: 15rpx;
	left: 50%;
	width: 28rpx;
	height: 28rpx;
	margin-left: -14rpx;
	border-radius: 50%;
	background: radial-gradient(circle at 34% 28%, #B1F0FD 0%, #50AAEA 52%, #257FC0 100%);
	box-shadow: 0 2rpx 5rpx rgba(0, 0, 0, 0.3);
}

.status-copy {
	flex: 1;
	min-width: 0;
}

.status-range {
	display: block;
	color: #F2FBF8;
	font-size: 30rpx;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
	letter-spacing: 0.5rpx;
}

.status-hint {
	display: block;
	margin-top: 6rpx;
	color: rgba(228, 240, 236, 0.42);
	font-size: 22rpx;
}

.status-timer {
	flex: none;
	text-align: right;
}

.status-timer-label {
	display: block;
	color: rgba(228, 240, 236, 0.5);
	font-size: 20rpx;
}

/* 倒计时用比主色更亮的一档绿：它是这页唯一「正在变化」的数字，
   参考图也把它单独拎成了一个高亮色，而不是跟正文一个白 */
.status-timer-value {
	display: block;
	margin-top: 4rpx;
	color: #4DE3A4;
	font-size: 34rpx;
	font-weight: 900;
	font-variant-numeric: tabular-nums;
	letter-spacing: 0.5rpx;
}

/* ═══════════════════════════════════════════════════════════
   今日场次：3 列网格（照参考图）
   横向滚动一次只看得到 4 格，还得滑才知道今天有几场；
   网格把一整天铺开，扫一眼就数得清。状态靠「填充」区分，不靠描边。
   ═══════════════════════════════════════════════════════════ */
.sessions-head {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	margin-bottom: 20rpx;
}

/* 共享的 .section-title 是 block + 自带下边距，放进横排要把下边距收掉 */
.sessions-head .section-title {
	margin-bottom: 0;
}

.sessions-count {
	flex: none;
	color: rgba(228, 240, 236, 0.4);
	font-size: 21rpx;
	font-variant-numeric: tabular-nums;
	letter-spacing: 0.5rpx;
}

.round-grid {
	display: flex;
	flex-wrap: wrap;
	/* 末行不满时保持左对齐：试过居中，5 场时会变成「3 + 2 居中」，
	   第二行两格和第一行三格的列对不上，看着像错位而不是留白。
	   网格对齐比「填满视觉」重要——末行空一格是相册式网格的正常形态。 */
	margin-right: -10rpx;
	margin-bottom: -10rpx;
}

.round-cell {
	display: flex;
	flex-direction: column;
	align-items: center;
	box-sizing: border-box;
	width: calc(33.3333% - 10rpx);
	margin-right: 10rpx;
	margin-bottom: 10rpx;
	padding: 15rpx 4rpx 17rpx;
	border: 2rpx solid transparent;
	border-radius: 14rpx;
	background: #0A2426;
}

.round-label {
	color: rgba(228, 240, 236, 0.38);
	font-size: 20rpx;
	font-weight: 700;
	letter-spacing: 0.5rpx;
}

.round-time {
	margin-top: 7rpx;
	color: #E4F0EC;
	font-size: 24rpx;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
	letter-spacing: 0.3rpx;
}

/* 进行中：全场唯一实心格。亮绿实底 + 深色字，一眼就找到「现在这场」 */
.round-cell.is-live {
	border-color: rgba(160, 255, 210, 0.32);
	background: linear-gradient(180deg, #46E08C 0%, #21C26A 100%);
	box-shadow: 0 6rpx 18rpx -8rpx rgba(46, 210, 130, 0.6);
}

.round-cell.is-live .round-label {
	color: rgba(4, 40, 26, 0.62);
}

.round-cell.is-live .round-time {
	color: #04231C;
}

/* 下一场：深底 + 金框。金只出现在这一处——它是「待会儿来这儿」的指路牌，
   不是装饰，所以只有 2rpx 的一圈，不铺底。 */
.round-cell.is-next {
	border-color: rgba(103, 181, 237, 0.62);
	background: rgba(103, 181, 237, 0.055);
}

.round-cell.is-next .round-label {
	color: rgba(103, 181, 237, 0.78);
}

.round-cell.is-next .round-time {
	color: #69B7EF;
}

/* 已结束：压暗但别压没。0.35 在真机上第一行直接变成一道空白，
   看着像网格没渲染出来；0.55 还留着格子轮廓和时间的形状，一眼知道「这些都过去了」。 */
.round-cell.is-past {
	opacity: 0.62;
	background: #071B1D;
}

.session-empty {
	display: block;
	padding: 8rpx 0 4rpx;
	color: rgba(228, 240, 236, 0.42);
	font-size: 24rpx;
	text-align: center;
}

/* ═══════════════════════════════════════════════════════════
   奖励（照参考图的 Premios）
   同一套「红包图标 + 名称 + 右侧数值」骨架，红封 / 金封区分性质：
   红封是拿得到的钱，金封是要满足的条件。
   ═══════════════════════════════════════════════════════════ */
.prizes-card .section-title {
	margin-bottom: 8rpx;
}

.prize-row {
	display: flex;
	align-items: center;
	padding: 18rpx 0;
}

.prize-row + .prize-row {
	border-top: 1rpx solid rgba(200, 245, 240, 0.07);
}

.prize-ico {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: none;
	width: 68rpx;
	height: 68rpx;
	margin-right: 20rpx;
	border-radius: 14rpx;
	background: rgba(255, 255, 255, 0.04);
}

.prize-name {
	flex: 1;
	min-width: 0;
	color: #E4F0EC;
	font-size: 27rpx;
	font-weight: 700;
}

.prize-value {
	flex: none;
	color: #8FE3CC;
	font-size: 27rpx;
	font-weight: 900;
	font-variant-numeric: tabular-nums;
	letter-spacing: 0.3rpx;
}

.prize-value.is-gold {
	color: #69B7EF;
}

/* ═══════════════════════════════════════════════════════════
   怎么抢：图标锚点 + 编号角标 + 一句文案
   三语文案都是整句（55~70 字符），横排会挤成五六个字一行，
   所以保持竖排，每行左侧给一个 56rpx 的图标块当视觉锚点、右下角叠编号。
   ═══════════════════════════════════════════════════════════ */
.how-grid {
	display: flex;
	flex-direction: column;
}

.how-cell {
	display: flex;
	align-items: flex-start;
	padding: 18rpx 0;
	border-top: 1rpx solid rgba(228, 240, 236, 0.06);
}

.how-cell:first-child {
	padding-top: 2rpx;
	border-top: none;
}

.how-cell:last-child {
	padding-bottom: 0;
}

.how-cell-head {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	flex: none;
	width: 56rpx;
	height: 56rpx;
	margin-right: 20rpx;
	border: 1rpx solid rgba(52, 208, 196, 0.24);
	border-radius: 14rpx;
	background: linear-gradient(180deg, rgba(52, 208, 196, 0.15) 0%, rgba(52, 208, 196, 0.05) 100%);
	color: #8FE3CC;
}

.how-cell-svg {
	flex: none;
}

/* 编号当角标压在图标块右下，不再单独占一列 */
.how-cell-no {
	position: absolute;
	right: -9rpx;
	bottom: -9rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 28rpx;
	height: 28rpx;
	border-radius: 50%;
	border: 1rpx solid rgba(52, 208, 196, 0.34);
	background: #0C2A2B;
	color: #8FE3CC;
	font-size: 17rpx;
	font-weight: 700;
	line-height: 1;
}

.how-cell-text {
	flex: 1;
	min-width: 0;
	padding-top: 6rpx;
	color: rgba(228, 240, 236, 0.7);
	font-size: 23rpx;
	line-height: 1.55;
}

/* ═══════════════════════════════════════════════════════════
   规则：编号 + 正文
   五段连续段落没有共同起点，扫读时眼睛要重新找行首；
   编号列把每条规则的起点固定在同一竖线上。
   ═══════════════════════════════════════════════════════════ */
.rule-item {
	display: flex;
	align-items: flex-start;
	margin-bottom: 16rpx;
}

.rule-item:last-of-type {
	margin-bottom: 0;
}

.rule-no {
	flex: none;
	width: 34rpx;
	color: rgba(143, 227, 204, 0.72);
	font-size: 21rpx;
	font-weight: 700;
	line-height: 1.7;
	font-variant-numeric: tabular-nums;
}

.rule-text {
	flex: 1;
	min-width: 0;
	color: rgba(228, 240, 236, 0.66);
	font-size: 23rpx;
	line-height: 1.7;
}

.rule-highlight {
	margin-top: 14rpx;
	padding: 14rpx 16rpx;
	border-radius: 12rpx;
	background: rgba(255, 255, 255, 0.03);
}

.rule-highlight-text {
	color: rgba(150, 232, 210, 0.92);
	font-size: 23rpx;
	font-weight: 600;
	line-height: 1.6;
}

/* 收尾免责行：上分隔线 + 弱化灰，跟正文规则区分开 */
.rule-final {
	display: block;
	margin-top: 20rpx;
	padding-top: 18rpx;
	border-top: 1rpx solid rgba(228, 240, 236, 0.1);
	color: rgba(228, 240, 236, 0.5);
	font-size: 21rpx;
	line-height: 1.7;
}

/* 主按钮已经挪进首屏 hero，页尾只留一点呼吸 */
.bottom-pad {
	height: 40rpx;
}
</style>
