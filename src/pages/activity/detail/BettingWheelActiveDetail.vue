<template>
	<!-- 弹层模式（popup=true，由首页 / 活动中心挂载）挂到 body：
	     宿主的 tab-panel 带 transform 做页面滑动，会让 position: fixed 相对那块面板
	     定位，弹层就铺不满屏。路由页模式（外部链接直接打开）不套这层，保持原位置。 -->
	<teleport to="body" :disabled="!popup">
	<view :class="['campaign-layer', popup && 'is-popup', popup && closing && 'is-closing']">
		<!-- 遮罩：点一下等同关闭（带下滑退场，不是硬切） -->
		<view v-if="popup" class="layer-mask" @tap="closeSheet"></view>
	<view class="campaign-page bw-page sheet-page">
		<view class="bw-bg"></view>

		<!-- 顶栏：参考页只有两个方块按钮（? / ×），这里换成返回 + 规则 -->
		<view class="bw-header">
			<button class="bw-icon-btn" @tap="closeSheet">
				<uni-icons type="left" size="18" color="#FFFFFF"></uni-icons>
			</button>
			<view class="bw-header-fill"></view>
			<view class="bw-icon-btn" @tap="rulesOpen = !rulesOpen">
				<text class="bw-icon-q">?</text>
			</view>
			<!-- 头部活动切换暂时下线：v-if 保留组件便于恢复，不渲染也不会触发请求 -->
			<activity-switcher v-if="false" :current-id="19" />
		</view>

		<scroll-view scroll-y class="bw-scroll">
			<view class="bw-content">
				<view v-if="loading" class="bw-loading"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
					<!-- ── 舞台：扭蛋机 ──────────────────────────────────────────
					     机身直接用 public/static/home/touzhu/machine.png（750×722）：
					       上盖梯形 y 4-148 / 双胶囊 y 152-262（内壁 x 95-655）/ 深槽 x 40-710 y 356-532
					     球和蛋由 canvas 画（gacha-globe.js），球压进上盖 140rpx，出蛋口骑在球底接缝上，
					     两颗按钮精准落进机台自带的胶囊内壁里。
					     ──────────────────────────────────────────────────────── -->
					<view class="bw-hero">
						<view class="bw-hero-copy">
							<text class="bw-hero-title">{{ $t('bettingWheelActivity.title') }}</text>
							<text class="bw-hero-sub">{{ $t('bettingWheelActivity.pointRule', { bet: money(info.betToPoint), point: points(info.pointPerSpin) }) }}</text>
						</view>

						<!-- ── 扭蛋机：全部由 jiqi 切图拼装 ──
						     坐标按 750×664 的设计稿等比定位（见 style 里 .gm 那段）：
						       底座 11 / 球仓罩 5 / 接缝 4 / 立柱 2·3 / 出蛋口 1
						     球体本身仍由 canvas 逐帧画，因为摇奖时整台机器会 rotate，
						     贴一层图的光影会跟着歪。 -->
						<view class="gm">
							<view class="gm-base"></view>

							<view class="gm-globe" :class="{ 'is-shaking': eggPhase === 'shake' }">
								<canvas ref="globeCanvas" class="gm-canvas"></canvas>
							</view>

							<!-- 球仓玻璃罩：上半透出扭蛋，下半就是机身本体 -->
							<view class="gm-shell"></view>

							<!-- 球仓下沿：弧形接缝 -->
							<view class="gm-hoop"></view>

							<!-- 机身左右立柱 -->
							<view class="gm-pillar gm-pillar-l"></view>
							<view class="gm-pillar gm-pillar-r"></view>

							<!-- 出蛋口：紫红内腔就是出蛋的洞 -->
							<view class="gm-hatch" :class="{ 'is-open': eggPhase === 'drop' }">
								<view class="gm-hatch-hole">
									<image v-if="droppedEgg" class="egg-drop" :src="droppedEgg" mode="aspectFit" />
								</view>
							</view>
						</view>

						<!-- ── 操作区 ── -->
						<view class="gm-ops">
							<view class="gm-btn gm-btn-grey" :class="{ 'is-off': !canSpin || spinning }" @tap="spin">
								<view v-if="spinning" class="bw-cta-dots">
									<text v-for="d in 3" :key="d" class="bw-cta-dot"></text>
								</view>
								<block v-else>
									<text class="gm-btn-word">{{ $t('bettingWheelActivity.spin') }}</text>
									<text class="gm-btn-num">{{ spinsLeft }}</text>
								</block>
							</view>
							<view class="gm-btn gm-btn-green" :class="{ 'is-off': !canExchange || exchanging }" @tap="exchange">
								<text class="gm-btn-word gm-btn-word-green">{{ $t('bettingWheelActivity.exchange') }}</text>
							</view>
						</view>

						<!-- 奖池横滑 -->
						<view class="gm-slot">
							<scroll-view scroll-x class="bw-strip">
								<view class="bw-strip-row">
									<view
										v-for="(item, index) in prizes"
										:key="index"
										:class="['bw-prize', { 'is-win': winIndex === index, 'is-miss': isMiss(item) }]"
									>
										<image
											v-if="showPrizeImage(item)"
											class="bw-prize-img"
											:src="prizeImage(item)"
											mode="aspectFit"
										/>
										<text class="bw-prize-name">{{ prizeText(item) }}</text>
									</view>
								</view>
							</scroll-view>
						</view>

						<!-- 计分条：还差多少投注额换 1 分 -->
						<view class="gm-meter">
							<view class="gm-meter-track">
								<view class="gm-meter-fill" :style="{ width: pointProgress + '%' }"></view>
							</view>
							<view class="gm-meter-copy">
								<text class="gm-meter-text">{{ $t('bettingWheelActivity.nextPoint', { bet: money(nextPointRemain) }) }}</text>
								<text class="gm-meter-tag">{{ $t('bettingWheelActivity.exchangeTimes', { n: exchangeTimes }) }}</text>
							</view>
						</view>
					</view>

					<!-- ── 明细：数据 / 记录 / 规则，收在深色面板里 ── -->
					<view class="bw-sheet">
						<view class="bw-block">
							<view class="bw-metrics">
								<view class="bw-metric">
									<text class="bw-metric-label">{{ $t('bettingWheelActivity.totalBet') }}</text>
									<text class="bw-metric-value">{{ money(info.totalBetAmount) }}</text>
								</view>
								<view class="bw-metric">
									<text class="bw-metric-label">{{ $t('bettingWheelActivity.exchangedBet') }}</text>
									<text class="bw-metric-value">{{ money(info.exchangedBetAmount) }}</text>
								</view>
								<view class="bw-metric">
									<text class="bw-metric-label">{{ $t('bettingWheelActivity.remainingBet') }}</text>
									<text class="bw-metric-value">{{ money(info.remainingBetAmount) }}</text>
								</view>
								<view class="bw-metric">
									<text class="bw-metric-label">{{ $t('bettingWheelActivity.usedPoints') }}</text>
									<text class="bw-metric-value">{{ points(info.usedPoints) }}</text>
								</view>
							</view>
						</view>

						<view class="bw-block bw-block-last">
							<view class="bw-tabs">
								<view
									:class="['bw-tab', { 'is-on': recordTab === 'spin' }]"
									@tap="recordTab = 'spin'"
								>
									<text>{{ $t('bettingWheelActivity.tabSpins') }}</text>
								</view>
								<view
									:class="['bw-tab', { 'is-on': recordTab === 'exchange' }]"
									@tap="recordTab = 'exchange'"
								>
									<text>{{ $t('bettingWheelActivity.tabExchanges') }}</text>
								</view>
							</view>

							<template v-if="recordTab === 'spin'">
								<text v-if="!loggedIn" class="record-empty">{{ $t('bettingWheelActivity.loginToView') }}</text>
								<text v-else-if="!betRecords.length" class="record-empty">{{ $t('bettingWheelActivity.noBetRecords') }}</text>
								<view v-else class="record-list">
									<view v-for="(row, index) in betRecords" :key="'bet-' + index" class="record-row">
										<view class="record-dot"></view>
										<view class="record-copy">
											<text class="record-main">{{ row.lotteryTime || '--' }}</text>
											<text class="record-sub">{{ $t('bettingWheelActivity.spinCost', { n: points(row.usedPoints) }) }}</text>
										</view>
										<text class="record-amount">{{ spinRecordText(row) }}</text>
									</view>
								</view>
								<view v-if="betHasMore" class="record-more" @tap="loadSpinRecords(false)">
									<text>{{ betLoadingMore ? $t('common.loading') : $t('bettingWheelActivity.loadMore') }}</text>
								</view>
							</template>

							<template v-else>
								<text v-if="!loggedIn" class="record-empty">{{ $t('bettingWheelActivity.loginToView') }}</text>
								<text v-else-if="!exchangeRecords.length" class="record-empty">{{ $t('bettingWheelActivity.noExchangeRecords') }}</text>
								<view v-else class="record-list">
									<view v-for="(row, index) in exchangeRecords" :key="'ex-' + index" class="record-row">
										<view class="record-dot"></view>
										<view class="record-copy">
											<text class="record-main">{{ row.exchangeTime || '--' }}</text>
											<text class="record-sub">{{ $t('bettingWheelActivity.rate', { bet: money(row.betToPoint) }) }}</text>
										</view>
										<view class="record-side">
											<text class="record-amount">{{ money(row.betAmount) }}</text>
											<text class="record-points">{{ $t('bettingWheelActivity.gainedPoints', { n: points(row.points) }) }}</text>
										</view>
									</view>
								</view>
								<view v-if="exchangeHasMore" class="record-more" @tap="loadExchangeRecords(false)">
									<text>{{ exchangeLoadingMore ? $t('common.loading') : $t('bettingWheelActivity.loadMore') }}</text>
								</view>
							</template>
						</view>

						<!-- 规则入口只留在顶栏的「?」，页内不再放一行「Reglas / Ver reglas」 -->
					</view>
				</template>
			</view>
			</scroll-view>

			<!-- 规则面板：底部滑出 -->
			<view class="bw-mask" :class="{ 'is-on': rulesOpen }" @tap="rulesOpen = false"></view>
			<view class="bw-rules-panel" :class="{ 'is-on': rulesOpen }">
				<view class="bw-rules-grab"></view>
				<view class="bw-rules-head">
					<text class="bw-rules-title">{{ $t('bettingWheelActivity.rules') }}</text>
					<view class="bw-rules-close" @tap="rulesOpen = false">
						<text>{{ $t('bettingWheelActivity.hideRules') }}</text>
						<uni-icons type="down" size="12" color="rgba(242, 247, 248, 0.5)"></uni-icons>
					</view>
				</view>
				<scroll-view scroll-y class="bw-rules-body">
					<text class="rule-lead">{{ $t('bettingWheelActivity.ruleLead') }}</text>
					<view class="rule-block">
						<text class="rule-head">{{ $t('bettingWheelActivity.ruleGetTitle') }}</text>
						<view class="rule-body">
							<text class="rule-line">{{ $t('bettingWheelActivity.ruleGet1', { bet: money(info.betToPoint) }) }}</text>
							<text class="rule-line">{{ $t('bettingWheelActivity.ruleGet2') }}</text>
							<text class="rule-line">{{ $t('bettingWheelActivity.ruleGet3') }}</text>
						</view>
					</view>
					<view class="rule-block">
						<text class="rule-head">{{ $t('bettingWheelActivity.rulePlayTitle') }}</text>
						<view class="rule-body">
							<text class="rule-line">{{ $t('bettingWheelActivity.rulePlay1') }}</text>
							<text class="rule-line">{{ $t('bettingWheelActivity.rulePlay2', { point: points(info.pointPerSpin) }) }}</text>
							<text class="rule-line">{{ $t('bettingWheelActivity.rulePlay3') }}</text>
						</view>
					</view>
					<view class="rule-block">
						<text class="rule-head">{{ $t('bettingWheelActivity.ruleClaimTitle') }}</text>
						<view class="rule-body">
							<text class="rule-line">{{ $t('bettingWheelActivity.ruleClaim1') }}</text>
							<text class="rule-line">{{ $t('bettingWheelActivity.ruleClaim2') }}</text>
						</view>
					</view>
					<view class="rule-block">
						<text class="rule-head">{{ $t('bettingWheelActivity.ruleTipTitle') }}</text>
						<view class="rule-body">
							<text class="rule-line">{{ $t('bettingWheelActivity.ruleTip') }}</text>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>
	</view>
	</teleport>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { queryBettingWheel, exchangeBettingPoints, spinBettingWheel, queryBettingWheelBetRecords, queryBettingWheelExchangeRecords } from '@/api/campaigns.js'
	import { isLoggedIn, getAuthSession } from '@/utils/auth-storage.js'
	import { showLoginRequiredConfirm } from '@/utils/auth-navigation.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
	import { siteConfig } from '@/config/config.js'
	import { createGachaGlobe } from './gacha-globe.js'

	const PAGE_SIZE = 10
	// 金额类奖项统一用本地金币图标（不走 CDN imageBaseUrl）
	const COIN_ICON = '/static/beijn/jingbi.png'
	// 吐到洞口那颗蛋也用真球贴图：中奖走金币球，没中走 Thank You 球
	const EGG_HIT = '/static/home/touzhu/jiqi/7.webp'
	const EGG_MISS = '/static/home/touzhu/jiqi/9.webp'
	const SHAKE_MS = 2200 // 球要绕着球心转好几圈才够看，1.5s 太赶
	const DROP_MS = 760 // 蛋从洞口弹出来到坐稳

	export default {
		components: { ActivitySwitcher },
		// popup：由首页 / 活动中心就地挂载时打开，套一层弹层容器（底部滑出、占满整屏），
		// 关闭只 emit('close')，页面栈不动；直接访问路由时保持普通整页
		props: {
			popup: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				loading: true,
				exchanging: false,
				spinning: false,
				info: {},
				loggedIn: false,
				recordTab: 'spin',
				rulesOpen: false,
				closing: false,
				betRecords: [],
				betPage: 1,
				betTotal: 0,
				betLoadingMore: false,
				exchangeRecords: [],
				exchangePage: 1,
				exchangeTotal: 0,
				exchangeLoadingMore: false,
				winIndex: -1,
				// 扭蛋机状态机：'' 静止 / 'shake' 球在摇 / 'drop' 正在吐蛋
				eggPhase: '',
				droppedEgg: null
			}
		},
		computed: {
			prizes() {
				return Array.isArray(this.info.lotteryOutDtoList) ? this.info.lotteryOutDtoList : []
			},
			// 剩余可摇次数：积分口径（可用积分 / 每次消耗），后端若另外下发了剩余次数，
			// 两个口径取大者——任一边有效就能把按钮点亮，不至于字段对不上就永远是 0 次
			spinsLeft() {
				const cost = Number(this.info.pointPerSpin || 0)
				const available = Number(this.info.availablePoints || 0)
				const byPoints = cost > 0 && Number.isFinite(available) ? Math.floor(available / cost) : 0
				const draws = Number(this.info.drawsNumber)
				const byDraws = Number.isFinite(draws) && draws > 0 ? Math.floor(draws) : 0
				return Math.max(0, byPoints, byDraws)
			},
			// 还能兑换几次（用「待兑换投注额」算，和 canExchange 同一口径）
			exchangeTimes() {
				const rate = Number(this.info.betToPoint || 0)
				const bet = Number(this.info.remainingBetAmount || 0)
				if (!(rate > 0)) return 0
				return Math.max(0, Math.floor(bet / rate))
			},
			// 距离下一个整点数的进度（0~100）
			pointProgress() {
				const rate = Number(this.info.betToPoint || 0)
				if (!(rate > 0)) return 0
				const rest = Number(this.info.remainingBetAmount || 0) % rate
				return Math.min(100, Math.max(0, (rest / rate) * 100))
			},
			// 还差多少投注额换到下 1 点
			nextPointRemain() {
				const rate = Number(this.info.betToPoint || 0)
				if (!(rate > 0)) return 0
				const rest = Number(this.info.remainingBetAmount || 0) % rate
				return Math.max(0, rate - rest)
			},
			canExchange() {
				const bet = Number(this.info.remainingBetAmount || 0)
				const rate = Number(this.info.betToPoint || 0)
				return rate > 0 && Math.floor(bet / rate) > 0 && !this.spinning
			},
			canSpin() {
				return this.spinsLeft > 0 && !this.exchanging
			},
			betHasMore() {
				return this.loggedIn && this.betTotal > this.betRecords.length
			},
			exchangeHasMore() {
				return this.loggedIn && this.exchangeTotal > this.exchangeRecords.length
			}
		},
		watch: {
			// 舞台是 v-else 渲染的：加载态一结束就建球，别等下一帧用户看到空圆
			loading(v) {
				if (!v) this.initGlobe()
			}
		},
		created() {
			this.load()
		},
		mounted() {
			this.initGlobe()
		},
		beforeUnmount() {
			clearTimeout(this._closeTimer)
			this.disposeGlobe()
		},
		onLoad() {
			this.load()
		},
		methods: {
			/* ── 玻璃球：canvas 初始化 / 重建 / 销毁 ── */
			initGlobe() {
				this.$nextTick(() => {
					if (this.globe) return
					const el = this.$refs.globeCanvas
					// 舞台在 v-else 里，加载态还没结束时节点根本不存在，等它出来
					if (!el || !el.clientWidth) {
						clearTimeout(this._globeTimer)
						this._globeTries = (this._globeTries || 0) + 1
						if (this._globeTries > 60) return
						this._globeTimer = setTimeout(() => this.initGlobe(), 100)
						return
					}
					this.globe = createGachaGlobe(el)
					this.globe.mount()
					if (typeof ResizeObserver !== 'undefined') {
						this._globeRO = new ResizeObserver(() => {
							if (!this.globe) return
							const w = el.clientWidth
							if (!w || Math.abs(w - this.globe.w) < 1) return
							this.globe.layout()
							this.globe.resize()
							this.globe.draw()
						})
						this._globeRO.observe(el)
					}
				})
			},
			disposeGlobe() {
				clearTimeout(this._globeTimer)
				if (this._globeRO) {
					this._globeRO.disconnect()
					this._globeRO = null
				}
				if (this.globe) {
					this.globe.destroy()
					this.globe = null
				}
			},
			money(v) {
				const n = Number(v)
				const safe = Number.isFinite(n) ? n : 0
				return '₦' + safe.toLocaleString('en-US', {
					minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
			},
			points(v) {
				const n = Number(v)
				return Number.isFinite(n) ? String(Math.trunc(n)) : '0'
			},
			buildImageUrl(path) {
				if (!path) return ''
				if (/^https?:\/\//.test(path)) return path
				const base = String(siteConfig.imageBaseUrl || '').replace(/\/$/, '')
				const cleanPath = path.startsWith('/') ? path : '/' + path
				return base + cleanPath
			},
			isMiss(item) {
				return Number(item && item.prizeKind) === 0
			},
			isMoneyPrize(item) {
				return Number(item && item.prizeKind) === 1
			},
			isImagePrize(item) {
				return Number(item && item.prizeKind) === 2
			},
			prizeImage(item) {
				// 金额奖项：上方固定金币图，下方显示金额（文案由 prizeText 输出）
				if (this.isMoneyPrize(item)) return COIN_ICON
				return this.buildImageUrl(item && item.imgUrl)
			},
			showPrizeImage(item) {
				return !!this.prizeImage(item)
			},
			prizeText(item) {
				if (this.isMoneyPrize(item)) return this.money(item && item.rewardMoney)
				if (this.isMiss(item)) return (item && item.prizeName) || this.$t('bettingWheelActivity.miss')
				return (item && item.prizeName) || ''
			},
			spinRecordText(row) {
				const kind = Number(row && row.prizeKind)
				if (kind === 1) return this.money(row.rewardAmount)
				if (kind === 2) return (row && row.prizeName) || ''
				return (row && row.prizeName) || this.$t('bettingWheelActivity.miss')
			},
			load() {
				this.loading = true
				this.loggedIn = isLoggedIn(getAuthSession())
				const jobs = [
					queryBettingWheel()
						.then((data) => {
							this.info = data || {}
						})
						.catch(() => {
							this.info = {}
						})
				]
				if (this.loggedIn) {
					jobs.push(this.loadSpinRecords(true), this.loadExchangeRecords(true))
				} else {
					this.betRecords = []
					this.betPage = 1
					this.betTotal = 0
					this.exchangeRecords = []
					this.exchangePage = 1
					this.exchangeTotal = 0
				}
				Promise.all(jobs).finally(() => {
					this.loading = false
				})
			},
			loadSpinRecords(reset = true) {
				if (!isLoggedIn(getAuthSession())) {
					this.betRecords = []
					this.betPage = 1
					this.betTotal = 0
					return Promise.resolve()
				}
				if (!reset && (this.betLoadingMore || this.betRecords.length >= this.betTotal)) return Promise.resolve()
				const pageNo = reset ? 1 : this.betPage + 1
				if (!reset) this.betLoadingMore = true
				return queryBettingWheelBetRecords(pageNo, PAGE_SIZE)
					.then((page) => {
						const parsed = this.pageRows(page)
						this.betRecords = reset ? parsed.rows : this.betRecords.concat(parsed.rows)
						this.betPage = pageNo
						this.betTotal = parsed.total
					})
					.catch(() => {
						if (reset) {
							this.betRecords = []
							this.betPage = 1
							this.betTotal = 0
						}
					})
					.finally(() => {
						this.betLoadingMore = false
					})
			},
			loadExchangeRecords(reset = true) {
				if (!isLoggedIn(getAuthSession())) {
					this.exchangeRecords = []
					this.exchangePage = 1
					this.exchangeTotal = 0
					return Promise.resolve()
				}
				if (!reset && (this.exchangeLoadingMore || this.exchangeRecords.length >= this.exchangeTotal)) return Promise.resolve()
				const pageNo = reset ? 1 : this.exchangePage + 1
				if (!reset) this.exchangeLoadingMore = true
				return queryBettingWheelExchangeRecords(pageNo, PAGE_SIZE)
					.then((page) => {
						const parsed = this.pageRows(page)
						this.exchangeRecords = reset ? parsed.rows : this.exchangeRecords.concat(parsed.rows)
						this.exchangePage = pageNo
						this.exchangeTotal = parsed.total
					})
					.catch(() => {
						if (reset) {
							this.exchangeRecords = []
							this.exchangePage = 1
							this.exchangeTotal = 0
						}
					})
					.finally(() => {
						this.exchangeLoadingMore = false
					})
			},
			pageRows(page) {
				if (Array.isArray(page)) return { rows: page, total: page.length }
				const rows = page && Array.isArray(page.records) ? page.records : []
				const total = Number(page && page.total)
				return { rows, total: Number.isFinite(total) ? total : rows.length }
			},
			ensureLogin() {
				if (isLoggedIn(getAuthSession())) return true
				showLoginRequiredConfirm({ mode: 'login' })
				return false
			},
			exchange() {
				if (!this.canExchange || this.exchanging) return
				if (!this.ensureLogin()) return
				this.exchanging = true
				exchangeBettingPoints()
					.then((data) => {
						const before = Number(this.info.availablePoints || 0)
						const after = Number(data && data.availablePoints != null ? data.availablePoints : before)
						const got = Math.max(0, after - before)
						uni.showToast({
							title: this.$t('bettingWheelActivity.exchangeOk', { n: got }),
							icon: 'none'
						})
						this.load()
					})
					.catch(() => {})
					.finally(() => {
						this.exchanging = false
					})
			},
			spin() {
				if (!this.canSpin || this.spinning) return
				if (!this.ensureLogin()) return
				this.spinning = true
				this.winIndex = -1
				this.droppedEgg = null
				this._pendingHit = null
				this._pendingWinIndex = -1
				this._aborted = false
				// 球立刻开始摇：蛋在球里乱跳，球体本身也小幅晃
				this.eggPhase = 'shake'
				if (this.globe) this.globe.shake()
				spinBettingWheel()
					.then((data) => {
						const hit = data || {}
						const byType = this.prizes.findIndex((item) => Number(item.rewardType) === Number(hit.rewardType))
						// 只记账，先不亮：接口往往几十毫秒就回来了，这时候球才刚开始摇，
						// 下方奖池就先亮起来，等于提前剧透。等 dropEgg 吐蛋那一刻再点亮。
						this._pendingWinIndex = byType >= 0 ? byType : 0
						this._pendingHit = hit
						clearTimeout(this._watchdog)
						// 结果回来也先摇够 SHAKE_MS 再吐蛋，不然"一点就中"没有扭蛋的手感
						setTimeout(() => this.dropEgg(hit), SHAKE_MS)
					})
					.catch(() => {
						this._aborted = true
						clearTimeout(this._watchdog)
						this.resetMachine()
					})
				// 接口 8 秒无响应的兜底，避免按钮永久卡在"摇奖中"
				this._watchdog = setTimeout(() => {
					if (this.spinning && !this._pendingHit) {
						this._aborted = true
						this.resetMachine()
					}
				}, 8000)
			},
			resetMachine() {
				this.spinning = false
				this.eggPhase = ''
				this.droppedEgg = null
				if (this.globe) this.globe.calm()
			},
			// 吐蛋：球里最靠下的那颗滚向洞口，同时洞口弹出一颗——中奖走金，没中走灰绿
			dropEgg(hit) {
				if (!this.spinning || this._aborted) return
				const kind = Number(hit && hit.prizeKind)
				// 球摇完、蛋落到洞口，这时才点亮奖池那一格
				const idx = this._pendingWinIndex
				if (idx != null && idx >= 0 && this.prizes[idx]) {
					this.winIndex = idx
					this.prizes[idx].issuedCount = Number(this.prizes[idx].issuedCount || 0) + 1
				}
				this.droppedEgg = kind === 1 ? EGG_HIT : EGG_MISS
				this.eggPhase = 'drop'
				if (this.globe) this.globe.drop()
				setTimeout(() => this.finishSpin(this._pendingHit || {}), DROP_MS)
			},
			finishSpin(data) {
				this.spinning = false
				this.eggPhase = ''
				if (this.globe) this.globe.calm()
				if (data.availablePoints != null) {
					this.info.availablePoints = data.availablePoints
				}
				if (data.usedPoints != null) {
					this.info.usedPoints = data.usedPoints
				}
				this.info.drawsNumber = data.drawsNumber != null
					? data.drawsNumber
					: Math.max(0, Number(this.info.drawsNumber || 0) - 1)
				uni.showToast({ title: this.spinResultText(data), icon: 'none' })
				this.loadSpinRecords()
				// 蛋在洞口多停一会儿再收走，让人看清开出来的是什么
				clearTimeout(this._clearEgg)
				this._clearEgg = setTimeout(() => {
					if (this.spinning) return
					this.droppedEgg = null
					// 蛋收走了，球里的堆形补回来，下一把才能接着摇
					if (this.globe) this.globe.reset()
				}, 2800)
			},
			spinResultText(data) {
				const kind = Number(data && data.prizeKind)
				if (kind === 1) return this.money(data && data.rewardAmount)
				if (kind === 0) return (data && data.prizeName) || this.$t('bettingWheelActivity.missToast')
				return (data && data.prizeName) || ''
			},
			// 关闭：弹层模式下滑退场后报给宿主卸载；路由页模式退回首页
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
				reLaunchWithProgress({ url: '/home' })
			}
		}
	}
</script>

<style scoped>
@import './campaign-detail.css';

/* =====================================================================
 * 投注转盘详情页（2026-11 扭蛋机版）
 * 舞台是台真实的扭蛋机，不用 CSS 硬画整台机器：
 *   · 机身 = public/static/home/touzhu/machine.png（750×722 实测坐标）
 *       上盖梯形 y 4-148 / 双胶囊 y 152-262（内壁 x 95-655）/ 深槽 x 40-710 y 356-532
 *   · 玻璃球与球里的扭蛋都由 canvas 画（gacha-globe.js）：
 *       球体光影逐帧算，扭蛋直接用 jiqi/6-9 的真球贴图，只做落影和刚体碰撞
 *     球宽 70%、压进上盖 140rpx；出蛋口是 jiqi/1 真件（176×140），骑在球底接缝上
 *   · 摇奖 = 球晃 + 蛋跳 → 洞口弹出真球（中奖金币球 / 未中 Thank You 球）→ toast 出结果
 * 旧的 640rpx 三滚轮（roller / roller-strip / CELL_H）已整段移除，
 * campaign-detail.css 里的 .roller 不再被任何节点命中。
 * ===================================================================== */

.bw-page {
	--bw-base: #0D1523;
	--bw-teal: #900D12;
	--bw-teal-deep: #163567;
	--bw-window: #142A4E;
	--bw-green: #A61015;
	--bw-mint: #D77376;
	--bw-slot: #1C2C45;
	--bw-ink: #F2F7F8;
	--bw-ink-2: rgba(242, 247, 248, 0.6);
	--bw-line: rgba(255, 255, 255, 0.07);
	position: relative;
	display: flex;
	flex-direction: column;
	/* iOS：100vh 量的是「含地址栏和工具栏」的高度，底部会被浏览器工具栏
	   盖住一截（规则那行正好被吃掉）。dvh 跟着可视区走，iOS 15.4+ 都支持；
	   老浏览器退回 100vh，再用下面的 safe-area 内边距兜底。 */
	height: 100vh;
	height: 100dvh;
	overflow: hidden;
	background: var(--bw-base);
	color: var(--bw-ink);
}

/* 背景：球后面一束蓝光把玻璃球托出来，四周压到近黑蓝，机器才不飘 */
.bw-bg {
	position: fixed;
	inset: 0;
	z-index: 0;
	pointer-events: none;
	background:
		radial-gradient(52% 30% at 50% 24%, rgba(229, 58, 64, 0.4) 0%, rgba(162, 15, 20, 0.16) 46%, transparent 76%),
		radial-gradient(120% 28% at 50% 104%, rgba(182, 17, 23, 0.16) 0%, transparent 72%),
		linear-gradient(180deg, #152846 0%, #10203A 32%, #0E1829 62%, #0A101A 100%);
}

/* ── 顶栏：两个深色方块按钮，跟参考页的 ? / × 同一尺寸 ── */
.bw-header {
	position: relative;
	z-index: 20;
	display: flex;
	align-items: center;
	gap: 14rpx;
	padding: calc(14rpx + env(safe-area-inset-top)) 24rpx 10rpx;
}

.bw-icon-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: none;
	width: 68rpx;
	height: 68rpx;
	padding: 0;
	margin: 0;
	border: none;
	border-radius: 14rpx;
	background: rgba(13, 21, 34, 0.34);
	line-height: normal;
}

.bw-icon-btn::after {
	display: none;
}

.bw-icon-q {
	color: #FFFFFF;
	font-size: 32rpx;
	font-weight: 800;
	line-height: 1;
}

.bw-header-fill {
	flex: 1;
	min-width: 0;
}

.bw-scroll {
	position: relative;
	z-index: 1;
	flex: 1;
	min-height: 0;
}

.bw-content {
	/* 底部留出 iPhone 的 Home 指示条高度，最后那行规则才不会被挡住 */
	padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
}

.bw-loading {
	padding: 260rpx 0;
	text-align: center;
	color: rgba(255, 255, 255, 0.72);
	font-size: 24rpx;
}

/* ── 舞台：标题贴顶、机器贴底，撑满首屏 ── */
/* ── 舞台：扭蛋机（球 + 机身 + 出蛋口 + 双按钮 + 奖池槽） ── */
.bw-hero {
	position: relative;
	padding: 4rpx 26rpx 0;
}

.bw-hero-copy {
	position: relative;
	z-index: 3;
	padding: 20rpx 40rpx 0;
	text-align: center;
}

/* 参考页标题是白色气泡字，这里用 4rpx 的实心投影替代描边，得到同样的厚度 */
.bw-hero-title {
	display: block;
	color: #FFFFFF;
	font-size: 52rpx;
	font-weight: 900;
	line-height: 1.12;
	letter-spacing: 2rpx;
	text-shadow:
		0 4rpx 0 rgba(20, 38, 68, 0.72),
		0 12rpx 26rpx rgba(9, 15, 25, 0.55);
}

.bw-hero-sub {
	display: block;
	margin-top: 12rpx;
	color: rgba(223, 211, 190, 0.82);
	font-size: 21rpx;
	line-height: 1.4;
}

/* ── 扭蛋机：按 750×664 的设计稿等比定位 ──
   整台机器只用 jiqi 切图拼：底座 11 / 球仓罩 5 / 接缝 4 / 立柱 2·3 / 出蛋口 1。
   .gm 用 aspect-ratio 锁死画幅，内部全部百分比，390 和 320 宽都是同一台机器。 */
.gm {
	position: relative;
	width: 100%;
	aspect-ratio: 750 / 664;
	margin-top: 18rpx;
}

/* 底座 jiqi/11：336×108 @ (207, 556) */
.gm-base {
	position: absolute;
	left: 27.6%;
	top: 83.73%;
	z-index: 1;
	width: 44.8%;
	aspect-ratio: 336 / 108;
	background: url('/static/home/touzhu/jiqi/11.webp') center / 100% 100% no-repeat;
}

/* ── 玻璃球 ──
   球体本身全交给 canvas（gacha-globe.js）：内壁亮环、顶部压暗、球底青光、
   外沿紫光、蛋的碰撞堆叠都是逐帧算出来的，CSS 只剩定位和"整台机器跟着晃"。
   这里的 background 只是 canvas 取不到上下文时的兜底色。 */
.gm-globe {
	position: absolute;
	left: 13.2%;
	top: 0;
	z-index: 2;
	width: 73.6%;
	aspect-ratio: 1 / 1;
	overflow: hidden;
	border-radius: 50%;
	transform-origin: 50% 88%;
	background: radial-gradient(72% 62% at 34% 26%, #950E13 0%, #15315E 42%, #0F1F3A 74%, #101E35 100%);
}

.gm-globe.is-shaking {
	animation: gm-shake 460ms ease-in-out infinite;
}

.gm-canvas {
	display: block;
	width: 100%;
	height: 100%;
}

/* ── 球仓玻璃罩 jiqi/5：552×544 @ (99, 0) ──
   上半透明露出扭蛋，下半那层青绿就是机身本体 ——
   它和接缝(4)、出蛋口(1) 是同一张稿切出来的，所以位置能严丝合缝。 */
.gm-shell {
	position: absolute;
	left: 13.2%;
	top: 0;
	z-index: 3;
	width: 73.6%;
	aspect-ratio: 552 / 544;
	background: url('/static/home/touzhu/jiqi/5.webp') center / 100% 100% no-repeat;
	pointer-events: none;
}

/* ── 球仓下沿 jiqi/4：512×268 @ (119, 351)，弧形接缝 ── */
.gm-hoop {
	position: absolute;
	left: 15.87%;
	top: 52.86%;
	z-index: 4;
	width: 68.27%;
	aspect-ratio: 512 / 268;
	background: url('/static/home/touzhu/jiqi/4.webp') center / 100% 100% no-repeat;
	pointer-events: none;
}

/* ── 机身立柱 jiqi/2·3：44×160 ──
   必须落在球的赤道（球最宽处）：再往下球壁已经收窄，竖条会悬在半空。 */
.gm-pillar {
	position: absolute;
	top: 29.5%;
	z-index: 5;
	width: 5.87%;
	aspect-ratio: 44 / 160;
	pointer-events: none;
}

.gm-pillar-l {
	left: 8.9%;
	background: url('/static/home/touzhu/jiqi/3.webp') center / 100% 100% no-repeat;
}

.gm-pillar-r {
	left: 85.23%;
	background: url('/static/home/touzhu/jiqi/2.webp') center / 100% 100% no-repeat;
}

/* ── 出蛋口 jiqi/1：176×140 @ (287, 412)，紫红内腔就是出口 ── */
.gm-hatch {
	position: absolute;
	left: 50%;
	top: 62.05%;
	z-index: 6;
	width: 23.47%;
	aspect-ratio: 176 / 140;
	transform: translateX(-50%);
	background: url('/static/home/touzhu/jiqi/1.webp') center / 100% 100% no-repeat;
	transition: filter 0.3s ease;
}

/* 吐蛋时洞口的暖光透出来 */
.gm-hatch.is-open {
	filter: drop-shadow(0 0 22rpx rgba(255, 120, 190, 0.55)) brightness(1.08);
}

/* 洞只占真件中间那一块，蛋在这块里出现 */
.gm-hatch-hole {
	position: absolute;
	left: 10%;
	top: 13%;
	width: 80%;
	height: 74%;
	overflow: hidden;
	border-radius: 14rpx;
}

/* 掉落的那颗蛋：真球贴图从洞口上方弹进来，再稳住 */
.egg-drop {
	position: absolute;
	left: 8%;
	top: 8%;
	width: 84%;
	height: 84%;
	animation: egg-drop 640ms cubic-bezier(0.2, 1.5, 0.4, 1) both;
}

@keyframes egg-drop {
	0% {
		opacity: 0;
		transform: translateY(-150%) scale(0.55);
	}
	55% {
		opacity: 1;
		transform: translateY(8%) scale(1.06);
	}
	78% {
		transform: translateY(-5%) scale(0.97);
	}
	100% {
		opacity: 1;
		transform: translateY(0) scale(1);
	}
}

/* ── 操作区：吊在机器下方的一排，不再嵌进机身 ── */
.gm-ops {
	display: flex;
	gap: 16rpx;
	margin-top: 14rpx;
}

.gm-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 14rpx;
	flex: 1;
	min-width: 0;
	height: 98rpx;
	padding: 0 12rpx;
	box-sizing: border-box;
	border-radius: 22rpx;
	transition: transform 0.12s ease, opacity 0.2s ease;
}

.gm-btn:active {
	transform: scale(0.975);
}

/* 摇奖键：有次数时是实心青绿（和机身同色系，但比右侧兑换键更深一档，两个键不会看混）；
   没次数才转成灰。以前无论能不能摇都是浅灰，白字压在浅灰上，等于"看起来永远禁用"。 */
.gm-btn-grey {
	background: linear-gradient(180deg, #95A5BF 0%, #B9141A 46%, #18396F 100%);
	box-shadow:
		inset 0 2rpx 0 rgba(255, 255, 255, 0.72),
		inset 0 -4rpx 0 rgba(18, 30, 48, 0.28),
		0 8rpx 18rpx -8rpx rgba(9, 15, 25, 0.75);
}

.gm-btn-grey.is-off {
	background: linear-gradient(180deg, #B4BBB9 0%, #97A09E 48%, #7C8583 100%);
	box-shadow:
		inset 0 2rpx 0 rgba(255, 255, 255, 0.5),
		inset 0 -3rpx 0 rgba(0, 0, 0, 0.12),
		0 6rpx 12rpx -6rpx rgba(7, 9, 13, 0.55);
}

.gm-btn-green {
	background: linear-gradient(180deg, #F9C84A 0%, #DD464B 46%, #D22228 100%);
	box-shadow:
		inset 0 2rpx 0 rgba(255, 255, 255, 0.6),
		inset 0 -4rpx 0 rgba(18, 39, 72, 0.22),
		0 6rpx 14rpx -6rpx rgba(17, 27, 43, 0.6);
}

.gm-btn-word {
	color: #FFFFFF;
	font-size: 27rpx;
	font-weight: 800;
	line-height: 1.2;
	letter-spacing: 0;
	text-align: center;
	text-shadow: 0 2rpx 4rpx rgba(21, 34, 55, 0.55);
}

.gm-btn-word-green {
	text-shadow: 0 2rpx 4rpx rgba(22, 51, 98, 0.58);
}

.gm-btn-num {
	margin-left: 18rpx;
	color: #FFFFFF;
	font-size: 27rpx;
	font-weight: 900;
	line-height: 1;
	text-shadow: 0 2rpx 4rpx rgba(21, 34, 55, 0.55);
}

.gm-btn.is-off {
	opacity: 0.62;
	filter: grayscale(0.7);
}

.gm-btn.is-off .gm-btn-word,
.gm-btn.is-off .gm-btn-num {
	color: #F5F4F1;
	text-shadow: none;
}

.bw-cta-dots {
	display: flex;
	align-items: center;
	gap: 10rpx;
	height: 30rpx;
}

.bw-cta-dot {
	display: block;
	width: 12rpx;
	height: 12rpx;
	border-radius: 50%;
	background: #6E7674;
	box-shadow: 0 0 10rpx rgba(110, 118, 116, 0.7);
	animation: bw-dot 900ms ease-in-out infinite;
}

.bw-cta-dot:nth-child(2) {
	animation-delay: 150ms;
}

.bw-cta-dot:nth-child(3) {
	animation-delay: 300ms;
}

@keyframes bw-dot {
	0%, 100% {
		opacity: 0.35;
		transform: translateY(0);
	}
	50% {
		opacity: 1;
		transform: translateY(-4rpx);
	}
}

@keyframes gm-shake {
	0%, 100% {
		transform: rotate(-1.1deg) translateY(0);
	}
	20% {
		transform: rotate(1.3deg) translateY(-5rpx);
	}
	45% {
		transform: rotate(-0.7deg) translateY(3rpx);
	}
	70% {
		transform: rotate(1deg) translateY(-3rpx);
	}
}

/* 摇奖时球里的蛋由 canvas 物理驱动（见 gacha-globe.js），
   这里不再给蛋挂 keyframes——那只是"16 张贴纸一起跳"。 */

/* ── 奖池：机器下方的独立横条 ── */
.gm-slot {
	position: relative;
	display: flex;
	align-items: center;
	margin-top: 18rpx;
	padding: 14rpx 6rpx;
	box-sizing: border-box;
	overflow: hidden;
	border-radius: 24rpx;
	background: rgba(15, 25, 41, 0.52);
	box-shadow: inset 0 0 0 1rpx rgba(135, 154, 184, 0.14);
	-webkit-mask-image: linear-gradient(90deg, #000 0, #000 96%, rgba(0, 0, 0, 0.15) 100%);
	mask-image: linear-gradient(90deg, #000 0, #000 96%, rgba(0, 0, 0, 0.15) 100%);
}

.bw-strip {
	width: 100%;
	white-space: nowrap;
}

.bw-strip-row {
	display: inline-flex;
	gap: 10rpx;
	padding: 0 8rpx;
}

.bw-prize {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 6rpx;
	width: 118rpx;
	height: 156rpx;
	padding: 0 4rpx;
	box-sizing: border-box;
	border-radius: 12rpx;
	background: rgba(255, 255, 255, 0.09);
	box-shadow: inset 0 0 0 1rpx rgba(255, 255, 255, 0.12);
	transition: box-shadow 0.2s ease, background 0.2s ease;
}

.bw-prize-img {
	width: 58rpx;
	height: 58rpx;
}

/* 奖品名最长是 "Sigue intentando"，一格放不下一行，给它两行 */
.bw-prize-name {
	display: -webkit-box;
	width: 100%;
	overflow: hidden;
	color: #DCD1BD;
	font-size: 18rpx;
	line-height: 1.16;
	text-align: center;
	white-space: normal;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
}

.bw-prize.is-miss {
	background: rgba(255, 255, 255, 0.035);
}

.bw-prize.is-win {
	background: linear-gradient(180deg, rgba(136, 155, 186, 0.34) 0%, rgba(230, 24, 31, 0.14) 100%);
	box-shadow:
		inset 0 0 0 2rpx rgba(219, 75, 80, 0.72),
		0 0 22rpx -4rpx rgba(227, 47, 53, 0.6);
}

.bw-prize.is-win .bw-prize-name {
	color: #E5C166;
}

/* ── 明细面板：深色 #101621，与参考页 dialog 底色同一个值 ── */
.bw-sheet {
	margin: 24rpx 18rpx 0;
	padding: 0 22rpx;
	border-radius: 26rpx;
	background: rgba(16, 22, 33, 0.94);
	box-shadow:
		inset 0 1rpx 0 rgba(255, 255, 255, 0.07),
		0 24rpx 50rpx -34rpx #000000;
}

.bw-block {
	padding: 24rpx 0;
	border-bottom: 1rpx solid var(--bw-line);
}

.bw-block-last {
	border-bottom: none;
}

.bw-metrics {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 16rpx;
}

.bw-metric {
	padding: 16rpx 18rpx;
	border-radius: 14rpx;
	background: rgba(255, 255, 255, 0.04);
}

.bw-metric-label {
	display: block;
	color: var(--bw-ink-2);
	font-size: 20rpx;
}

.bw-metric-value {
	display: block;
	margin-top: 6rpx;
	color: var(--bw-mint);
	font-size: 30rpx;
	font-weight: 800;
}

/* ── 计分条：还差多少投注额换 1 分 ── */
.gm-meter {
	margin-top: 16rpx;
	padding: 20rpx 24rpx;
	box-sizing: border-box;
	border-radius: 20rpx;
	background: rgba(15, 25, 41, 0.42);
	box-shadow: inset 0 0 0 1rpx rgba(135, 154, 184, 0.1);
}

.gm-meter-track {
	height: 12rpx;
	overflow: hidden;
	border-radius: 999rpx;
	background: rgba(8, 14, 24, 0.66);
	box-shadow: inset 0 1rpx 3rpx rgba(0, 0, 0, 0.4);
}

.gm-meter-fill {
	height: 100%;
	border-radius: 999rpx;
	background: linear-gradient(90deg, #D02A30 0%, #D77376 100%);
	box-shadow: 0 0 12rpx rgba(215, 115, 118, 0.45);
	transition: width 0.5s ease;
}

.gm-meter-copy {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 12rpx;
	margin-top: 10rpx;
}

.gm-meter-text {
	color: rgba(223, 211, 190, 0.66);
	font-size: 20rpx;
	font-weight: 600;
}

.gm-meter-tag {
	flex: none;
	color: #F9C644;
	font-size: 20rpx;
	font-weight: 800;
}

/* ── 记录切页 ── */
.bw-tabs {
	display: flex;
	gap: 8rpx;
	padding: 6rpx;
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.05);
}

.bw-tab {
	flex: 1;
	padding: 14rpx 0;
	border-radius: 999rpx;
	color: var(--bw-ink-2);
	font-size: 24rpx;
	font-weight: 600;
	text-align: center;
	transition: background 0.2s ease, color 0.2s ease;
}

.bw-tab.is-on {
	background: linear-gradient(180deg, #D02A30 0%, #A61015 100%);
	color: #FFFFFF;
	box-shadow: 0 6rpx 14rpx -8rpx rgba(166, 16, 21, 0.9);
}

.record-list {
	margin-top: 8rpx;
}

.record-row {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 18rpx 0;
	border-bottom: 1rpx solid var(--bw-line);
}

.record-row:last-child {
	padding-bottom: 0;
	border-bottom: none;
}

.record-dot {
	flex: none;
	width: 16rpx;
	height: 16rpx;
	border: 3rpx solid rgba(215, 115, 118, 0.6);
	border-radius: 50%;
	background: rgba(215, 115, 118, 0.3);
}

.record-copy {
	flex: 1;
	min-width: 0;
}

.record-main {
	display: block;
	color: var(--bw-ink);
	font-size: 24rpx;
	font-weight: 600;
}

.record-sub {
	display: block;
	margin-top: 4rpx;
	color: var(--bw-ink-2);
	font-size: 20rpx;
}

.record-side {
	flex: none;
	text-align: right;
}

.record-amount {
	flex: none;
	color: var(--bw-mint);
	font-size: 26rpx;
	font-weight: 800;
}

.record-points {
	display: block;
	margin-top: 4rpx;
	color: rgba(215, 115, 118, 0.72);
	font-size: 20rpx;
	font-weight: 600;
}

.record-empty {
	display: block;
	padding: 44rpx 0;
	color: rgba(242, 247, 248, 0.42);
	font-size: 23rpx;
	text-align: center;
}

.record-more {
	margin-top: 16rpx;
	color: var(--bw-ink-2);
	font-size: 24rpx;
	font-weight: 600;
	text-align: center;
}

/* ── 规则（入口在顶栏「?」，样式见下方弹层） ── */

/* ── 规则：从底部滑出的面板 ──
   遮罩和面板都常驻 DOM，只切 is-on 做 transform 过渡（比 v-if 顺：
   进场不闪，退场也能看到往下滑走的过程）。
   面板最高 82dvh，正文超长时在 .bw-rules-body 里滚，不会顶穿屏幕。 */
.bw-mask {
	position: fixed;
	inset: 0;
	z-index: 55;
	background: rgba(6, 8, 11, 0.62);
	opacity: 0;
	pointer-events: none;
	transition: opacity 0.3s ease;
}

.bw-mask.is-on {
	opacity: 1;
	pointer-events: auto;
}

.bw-rules-panel {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 60;
	display: flex;
	flex-direction: column;
	max-height: 82vh;
	max-height: 82dvh;
	padding: 0 24rpx calc(24rpx + env(safe-area-inset-bottom));
	box-sizing: border-box;
	border-radius: 30rpx 30rpx 0 0;
	background: #101621;
	box-shadow:
		inset 0 1rpx 0 rgba(255, 255, 255, 0.08),
		0 -24rpx 60rpx -22rpx rgba(0, 0, 0, 0.86);
	transform: translateY(101%);
	transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
	will-change: transform;
}

.bw-rules-panel.is-on {
	transform: translateY(0);
}

/* 顶部小横条：暗示这一层可以往下推走 */
.bw-rules-grab {
	flex: none;
	width: 64rpx;
	height: 8rpx;
	margin: 16rpx auto 2rpx;
	border-radius: 999rpx;
	background: rgba(242, 247, 248, 0.18);
}

.bw-rules-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16rpx;
	flex: none;
	padding: 14rpx 2rpx 18rpx;
	border-bottom: 1rpx solid var(--bw-line);
}

.bw-rules-title {
	color: var(--bw-ink);
	font-size: 30rpx;
	font-weight: 800;
}

.bw-rules-close {
	display: flex;
	align-items: center;
	gap: 8rpx;
	padding: 8rpx 0 8rpx 16rpx;
	color: var(--bw-ink-2);
	font-size: 22rpx;
}

/* flex:1 1 auto 而不是 1 1 0——面板高度是内容撑开的（只受 max-height 约束），
   basis 写 0 会让它在 auto 高度下直接塌成 0 */
.bw-rules-body {
	flex: 1 1 auto;
	min-height: 0;
	max-height: calc(82vh - 190rpx);
	max-height: calc(82dvh - 190rpx);
	box-sizing: border-box;
}

.bw-rules-body .rule-lead {
	padding-top: 20rpx;
}

.rule-lead {
	display: block;
	padding-bottom: 14rpx;
	border-bottom: 1rpx solid var(--bw-line);
	color: rgba(242, 247, 248, 0.88);
	font-size: 24rpx;
	font-weight: 600;
	line-height: 1.5;
}

.rule-block {
	display: flex;
	flex-direction: column;
	gap: 10rpx;
	margin-top: 16rpx;
	padding: 18rpx 20rpx;
	box-sizing: border-box;
	border-radius: 12rpx;
	background: rgba(255, 255, 255, 0.04);
}

.rule-head {
	padding-left: 14rpx;
	border-left: 4rpx solid rgba(215, 115, 118, 0.66);
	color: rgba(242, 247, 248, 0.94);
	font-size: 26rpx;
	font-weight: 700;
	line-height: 1.4;
}

.rule-body {
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.rule-line {
	color: rgba(242, 247, 248, 0.66);
	font-size: 23rpx;
	line-height: 1.65;
}
</style>
