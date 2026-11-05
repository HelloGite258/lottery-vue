<template>
	<view class="campaign-page">
		<view class="page-bg"></view>
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('bettingWheelActivity.title') }}</text>
				<text class="header-subtitle">{{ $t('bettingWheelActivity.pointRule', { bet: money(info.betToPoint), point: points(info.pointPerSpin) }) }}</text>
			</view>
			<activity-switcher :current-id="19" />
		</view>
		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view v-if="loading" class="state-text"><text>{{ $t('common.loading') }}</text></view>
				<template v-else>
					<view class="hero-card">
						<text class="hero-kicker">{{ $t('bettingWheelActivity.spins') }}</text>
						<text class="hero-amount">{{ info.drawsNumber || 0 }}</text>
						<view class="stat-row">
							<view class="stat">
								<text class="stat-label">{{ $t('bettingWheelActivity.totalBet') }}</text>
								<text class="stat-value">{{ money(info.totalBetAmount) }}</text>
							</view>
							<view class="stat">
								<text class="stat-label">{{ $t('bettingWheelActivity.exchangedBet') }}</text>
								<text class="stat-value">{{ money(info.exchangedBetAmount) }}</text>
							</view>
							<view class="stat">
								<text class="stat-label">{{ $t('bettingWheelActivity.remainingBet') }}</text>
								<text class="stat-value">{{ money(info.remainingBetAmount) }}</text>
							</view>
						</view>
						<view class="stat-row stat-row-sub">
							<view class="stat">
								<text class="stat-label">{{ $t('bettingWheelActivity.availablePoints') }}</text>
								<text class="stat-value">{{ points(info.availablePoints) }}</text>
							</view>
							<view class="stat">
								<text class="stat-label">{{ $t('bettingWheelActivity.usedPoints') }}</text>
								<text class="stat-value">{{ points(info.usedPoints) }}</text>
							</view>
						</view>
					</view>
					<view class="roller-wrap">
						<view class="roller">
							<view
								v-for="(reel, ri) in reels"
								:key="ri"
								class="roller-reel"
							>
								<view class="roller-strip" :style="reelStripStyle(ri)">
									<view
										v-for="(item, ci) in reelCells"
										:key="ci"
										:class="['roller-cell', { 'is-win': spinning && ri === 1 && ci === winCellIndex }]"
									>
										<image
											v-if="showPrizeImage(item)"
											class="roller-cell-img"
											:src="prizeImage(item)"
											mode="aspectFit"
										/>
										<view class="roller-label">{{ prizeText(item) }}</view>
									</view>
								</view>
							</view>
						</view>
					</view>
					<view class="cta-row">
						<view class="cta cta-ghost" :class="{ 'is-disabled': !canExchange || exchanging }" @tap="exchange">
							<text>{{ $t('bettingWheelActivity.exchange') }}</text>
						</view>
						<view class="cta" :class="{ 'is-disabled': !canSpin || spinning }" @tap="spin">
							<text>{{ spinning ? $t('bettingWheelActivity.spinning') : $t('bettingWheelActivity.spin') }}</text>
						</view>
					</view>
					<view class="section-card">
						<text class="section-title">{{ $t('bettingWheelActivity.prizes') }}</text>
						<view class="prize-grid">
							<view
								v-for="(item, index) in prizes"
								:key="index"
								:class="['prize-chip', { 'is-win': winIndex === index, 'is-miss': isMiss(item) }]"
							>
								<image
									v-if="showPrizeImage(item)"
									class="prize-chip-img"
									:src="prizeImage(item)"
									mode="aspectFit"
								/>
								<text class="prize-chip-name">{{ prizeText(item) }}</text>
							</view>
						</view>
					</view>
					<view class="section-card">
						<text class="section-title">{{ $t('bettingWheelActivity.betRecords') }}</text>
						<text v-if="!loggedIn" class="record-empty">{{ $t('bettingWheelActivity.loginToView') }}</text>
						<text v-else-if="!betRecords.length" class="record-empty">{{ $t('bettingWheelActivity.noBetRecords') }}</text>
						<view v-else class="record-list">
							<view v-for="(row, index) in betRecords" :key="'bet-' + index" class="record-row">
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
					</view>
					<view class="section-card">
						<text class="section-title">{{ $t('bettingWheelActivity.exchangeRecords') }}</text>
						<text v-if="!loggedIn" class="record-empty">{{ $t('bettingWheelActivity.loginToView') }}</text>
						<text v-else-if="!exchangeRecords.length" class="record-empty">{{ $t('bettingWheelActivity.noExchangeRecords') }}</text>
						<view v-else class="record-list">
							<view v-for="(row, index) in exchangeRecords" :key="'ex-' + index" class="record-row">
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
					</view>
					<view class="section-card">
						<text class="section-title">{{ $t('bettingWheelActivity.rules') }}</text>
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
					</view>
				</template>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { queryBettingWheel, exchangeBettingPoints, spinBettingWheel, queryBettingWheelBetRecords, queryBettingWheelExchangeRecords } from '@/api/campaigns.js'
	import { isLoggedIn, getAuthSession } from '@/utils/auth-storage.js'
	import { showLoginRequiredConfirm } from '@/utils/auth-navigation.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
	import { siteConfig } from '@/config/config.js'

	const REEL_LOOPS = 8
	const CELL_H = 246
	const GLIDE_MS = 4200 // 单段连续减速：起步极快 → 一点一点慢 → 缓缓锁进中奖格（尾巴极长的 easeOutQuint，慢爬阶段占全程约一半）
	const START_DELAYS = [0, 500, 250] // 错峰启动：左先停、右次之、中间压轴，一个一个定格
	const PAGE_SIZE = 10
	// 金额类奖项统一用本地金币图标（不走 CDN imageBaseUrl）
	const COIN_ICON = '/static/beijn/jingbi.png'

	export default {
		components: { ActivitySwitcher },
		data() {
			return {
				loading: true,
				exchanging: false,
				spinning: false,
				info: {},
				loggedIn: false,
				betRecords: [],
				betPage: 1,
				betTotal: 0,
				betLoadingMore: false,
				exchangeRecords: [],
				exchangePage: 1,
				exchangeTotal: 0,
				exchangeLoadingMore: false,
				winIndex: -1,
				offsets: [0, 0, 0],
				// 每个滚轮各自的 transition（主滚动/落定/复位各自不同，不能共用一个布尔）
				reelTransition: ['none', 'none', 'none'],
				reels: [0, 1, 2]
			}
		},
		computed: {
			prizes() {
				return Array.isArray(this.info.lotteryOutDtoList) ? this.info.lotteryOutDtoList : []
			},
			reelCells() {
				const list = this.prizes.length ? this.prizes : [{}]
				const cells = []
				for (let i = 0; i < REEL_LOOPS; i++) cells.push(...list)
				return cells
			},
			winCellIndex() {
				if (this.winIndex < 0 || !this.prizes.length) return -1
				return (REEL_LOOPS - 1) * this.prizes.length + this.winIndex
			},
			canExchange() {
				const bet = Number(this.info.remainingBetAmount || 0)
				const rate = Number(this.info.betToPoint || 0)
				return rate > 0 && Math.floor(bet / rate) > 0 && !this.spinning
			},
			canSpin() {
				const available = Number(this.info.availablePoints || 0)
				const cost = Number(this.info.pointPerSpin || 0)
				return cost > 0 && Math.floor(available / cost) > 0 && !this.exchanging
			},
			betHasMore() {
				return this.loggedIn && this.betTotal > this.betRecords.length
			},
			exchangeHasMore() {
				return this.loggedIn && this.exchangeTotal > this.exchangeRecords.length
			}
		},
		created() {
			this.load()
		},
		onLoad() {
			this.load()
		},
		methods: {
			money(v) {
				const n = Number(v)
				const safe = Number.isFinite(n) ? n : 0
				return '$' + safe.toLocaleString('en-US', {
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
			idleOffsets() {
				const n = Math.max(this.prizes.length, 1)
				return [0, CELL_H * (1 % n), CELL_H * (2 % n)]
			},
			reelStripStyle(ri) {
				const n = Number(this.offsets[ri]) || 0
				const width = window.innerWidth || document.documentElement.clientWidth || 375
				const y = n * width / 750
				return {
					transform: `translateY(-${y}px)`,
					transition: this.reelTransition[ri]
				}
			},
			load() {
				this.loading = true
				this.loggedIn = isLoggedIn(getAuthSession())
				const jobs = [
					queryBettingWheel()
						.then((data) => {
							this.info = data || {}
							this.offsets = this.idleOffsets()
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
				this._pendingHit = null
				this._aborted = false
				// 关过渡瞬间归位（复位本身不可见，不产生倒滚）
				this.reelTransition = ['none', 'none', 'none']
				this.offsets = this.idleOffsets()
				spinBettingWheel()
					.then((data) => {
						const hit = data || {}
						const byType = this.prizes.findIndex((item) => Number(item.rewardType) === Number(hit.rewardType))
						this.winIndex = byType >= 0 ? byType : 0
						if (this.prizes[this.winIndex]) {
							const prize = this.prizes[this.winIndex]
							prize.issuedCount = Number(prize.issuedCount || 0) + 1
						}
						this._pendingHit = hit
						// 拿到结果后才开始转：从静止到中奖格一次性完成
						// “起步极快 → 一点一点慢 → 缓缓锁进中奖格”，全程一条连续减速曲线
						clearTimeout(this._watchdog)
						setTimeout(() => this.startGlide(), 40)
					})
					.catch(() => {
						this._aborted = true
						clearTimeout(this._watchdog)
						this.spinning = false
						this.reelTransition = ['none', 'none', 'none']
						this.offsets = this.idleOffsets()
					})
				// 接口 8 秒无响应的兜底，避免按钮永久卡在“摇奖中”
				this._watchdog = setTimeout(() => {
					if (this.spinning && !this._pendingHit) {
						this._aborted = true
						this.spinning = false
						this.reelTransition = ['none', 'none', 'none']
						this.offsets = this.idleOffsets()
					}
				}, 8000)
			},
			// 单段连续减速：easeOutQuint 起步斜率≈5（起步就是最快的“呼呼转”），
			// 之后速度一点一点往下掉，尾巴极长——后一半时间都在逐格慢爬，锁进中奖格
			startGlide() {
				if (!this.spinning || this._aborted) return
				const target = Math.max(0, this.winCellIndex) * CELL_H
				this._doneCount = 0
				for (let ri = 0; ri < 3; ri++) {
					setTimeout(() => this.glideReel(ri, target), START_DELAYS[ri])
				}
			},
			glideReel(ri, target) {
				if (!this.spinning || this._aborted) return
				// easeOutQuint（起步斜率≈5）：前 30% 跑完大部分路程，后一半时间都在
				// 一格一格慢慢爬——减速感拉满。直接滑到中奖格，无任何附加动作。
				this.reelTransition.splice(ri, 1, `transform ${GLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`)
				this.offsets.splice(ri, 1, target)
				// 滑到位即定格，此后本滚轮不再有动画
				setTimeout(() => {
					if (!this.spinning || this._aborted) return
					this._doneCount = (this._doneCount || 0) + 1
					if (this._doneCount >= 3) this.finishSpin(this._pendingHit || {})
				}, GLIDE_MS + 40)
			},
			finishSpin(data) {
				this.spinning = false
				// 三个滚轮都精确停在中奖格且静止，关过渡不产生任何视觉跳变
				this.reelTransition = ['none', 'none', 'none']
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
			},
			spinResultText(data) {
				const kind = Number(data && data.prizeKind)
				if (kind === 1) return this.money(data && data.rewardAmount)
				if (kind === 0) return (data && data.prizeName) || this.$t('bettingWheelActivity.missToast')
				return (data && data.prizeName) || ''
			},
			goBack() {
				startDualPageSlide('back')
				const pages = getCurrentPages()
				if (pages.length > 1) {
					uni.navigateBack()
					return
				}
				reLaunchWithProgress({ url: '/promotions' })
			}
		}
	}
</script>

<style scoped>
@import './campaign-detail.css';

.cta-row {
	display: flex;
	gap: 16rpx;
	margin-bottom: 24rpx;
}

.cta-row .cta {
	flex: 1;
	margin-bottom: 0;
}

.stat-row-sub {
	margin-top: 12rpx;
}

.prize-chip {
	display: flex;
	flex-direction: column;
	align-items: center;
	/* 同行格子被拉伸等高时，内容垂直居中（单行/两行/带图都居中） */
	justify-content: center;
	gap: 8rpx;
}

.prize-chip-img,
.roller-cell-img {
	width: 72rpx;
	height: 72rpx;
}

.roller-cell {
	gap: 6rpx;
}

.roller-cell-img,
.roller-label {
	flex: none;
	height: auto;
}

/* 滚轮里的奖项图必须固定高：uni-image 无固有高度，height:auto 会塌成 0 看不见 */
.roller-cell-img {
	width: 72rpx;
	height: 72rpx;
}

.roller-label {
	width: 100%;
	line-height: 1.2;
	text-align: center;
}

.prize-chip-name {
	display: block;
}

.record-list {
	margin-top: 8rpx;
}

.record-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16rpx;
	padding: 18rpx 0;
	border-bottom: 1rpx solid rgba(var(--th-gold-rgb), 0.16);
}

.record-row:last-child {
	border-bottom: none;
	padding-bottom: 0;
}

.record-copy,
.record-side {
	display: flex;
	flex-direction: column;
	gap: 6rpx;
}

.record-side {
	align-items: flex-end;
	flex-shrink: 0;
}

.record-main,
.record-amount {
	font-size: 26rpx;
	font-weight: 700;
	color: var(--th-tx-strong);
}

.record-sub,
.record-empty {
	font-size: 22rpx;
	color: rgba(var(--th-tx-rgb), 0.55);
}

.record-empty {
	display: block;
	margin-top: 12rpx;
}

.record-more {
	margin-top: 16rpx;
	text-align: center;
	font-size: 24rpx;
	font-weight: 700;
	color: rgba(var(--th-gold-rgb), 0.95);
}

.record-points {
	font-size: 22rpx;
	font-weight: 700;
	color: rgba(var(--th-gold-rgb), 0.95);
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
