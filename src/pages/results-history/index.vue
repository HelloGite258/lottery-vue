<!--
	独立开奖历史页(纯净版,不挂底部导航/不进任何功能页):
	全量已开奖记录,开奖时间倒序,滚动到底自动翻页(每页 50,走 queryDrawResultsHistory)。
	入口:直接发 /#/results-history;可选 ?g=TRIS_FAST 查自营快频游戏。
	行样式与主题令牌走全站同一套;按日期插分隔行,行内=时间/场次/期号 + 号码球 + MP✓。
-->
<template>
	<view class="rh-page">
		<view class="rh-bg"></view>
		<view class="rh-top">
			<view class="rh-header">
				<view class="rh-back" @tap="goBack">
					<uni-icons type="left" size="18" color="#f6d98a"></uni-icons>
				</view>
				<view class="rh-copy">
					<text class="rh-title">{{ $t('drawer.items.drawHistory') }}</text>
				</view>
			</view>
			<view class="rh-kind-tabs">
				<view
					v-for="tab in kindTabs"
					:key="tab.key"
					:class="['rh-kind-tab', { 'is-active': historyKind === tab.key }]"
					@tap="selectKind(tab.key)"
				>
					<text class="rh-kind-text">{{ tab.label }}</text>
				</view>
			</view>
		</view>

		<!-- H5 外壳 overflow:hidden，页级 onReachBottom 无效；用内部 scroll-view 承接滚动与翻页 -->
		<scroll-view
			v-if="historyKind === 'tris'"
			scroll-y
			class="rh-scroll"
			:show-scrollbar="false"
			@scrolltolower="onScrollToLower"
		>
			<view class="rh-body">
				<draw-hub-card
					variant="mobile"
					single
					:show-history="false"
					:home-data="homeData"
					:current-time="currentTime"
					@bet="goBet"
					@live-draw="openLiveDraw"
				/>
				<view class="rh-official" @tap="openOfficialResults">
					<view class="rh-official-copy">
						<text class="rh-official-title">{{ $t('resultsPage.officialSourceTitle') }}</text>
						<text class="rh-official-desc">{{ $t('resultsPage.officialSourceDesc') }}</text>
					</view>
					<view class="rh-official-btn">
						<text>{{ $t('resultsPage.officialSourceAction') }}</text>
					</view>
				</view>
				<template v-for="(row, index) in rows">
					<view v-if="row.dateLabel" :key="'d' + row.dateLabel + index" class="rh-date-sep">
						<view class="rh-date-icon">
							<uni-icons type="calendar" size="16" color="#f6d98a"></uni-icons>
						</view>
						<text class="rh-date-text">{{ row.dateLabel }}</text>
						<view class="rh-date-line"></view>
					</view>
					<view v-else :key="'r' + row.periodNo" class="rh-row">
						<view class="rh-row-icon">
							<uni-icons custom-prefix="iconfont" type="icon-jilu" size="18" color="#f6d98a"></uni-icons>
						</view>
						<view class="rh-row-main">
							<text class="rh-row-name">{{ row.name }}</text>
							<view class="rh-row-meta">
								<text class="rh-row-time">{{ row.time }}</text>
								<text class="rh-row-period">#{{ row.periodNo }}</text>
							</view>
						</view>
						<view class="rh-row-balls">
							<text v-for="(d, di) in row.digits" :key="'b' + di" class="rh-ball">{{ d }}</text>
							<text :class="['rh-mp', { on: row.mp }]">{{ row.mp ? '✓' : '✕' }}</text>
						</view>
					</view>
				</template>

				<view class="rh-state">
					<text v-if="loading">{{ $t('common.loading') }}</text>
					<text v-else-if="!hasMore && rows.length">{{ $t('balanceRecords.noMore') }}</text>
					<text v-else-if="!rows.length">{{ $t('balanceRecords.noMore') }}</text>
				</view>
			</view>
		</scroll-view>

		<scroll-view
			v-else
			scroll-y
			class="rh-scroll"
			:show-scrollbar="false"
			@scrolltolower="loadChispazoPage"
		>
			<view class="rh-body">
				<view class="rh-official" @tap="openChispazoOfficial">
					<view class="rh-official-copy">
						<text class="rh-official-title">{{ $t('hispazoo.officialTitle') }}</text>
					</view>
					<view class="rh-official-btn">
						<text>{{ $t('resultsPage.officialSourceAction') }}</text>
					</view>
				</view>
				<template v-for="(row, index) in chispazoRows">
					<view v-if="row.dateLabel" :key="'cd' + row.dateLabel + index" class="rh-date-sep">
						<view class="rh-date-icon">
							<uni-icons type="calendar" size="16" color="#f6d98a"></uni-icons>
						</view>
						<text class="rh-date-text">{{ row.dateLabel }}</text>
						<view class="rh-date-line"></view>
					</view>
					<view v-else :key="'cr' + row.batchNo" class="rh-row">
						<view class="rh-row-icon">
							<uni-icons custom-prefix="iconfont" type="icon-jilu" size="18" color="#f6d98a"></uni-icons>
						</view>
						<view class="rh-row-main">
							<text class="rh-row-name">#{{ row.batchNo }}</text>
						</view>
						<view class="rh-row-balls">
							<text v-for="(d, di) in row.digits" :key="'cb' + di" class="rh-ball is-wide">{{ d }}</text>
						</view>
					</view>
				</template>
				<view class="rh-state">
					<text v-if="chispazoLoading">{{ $t('common.loading') }}</text>
					<text v-else-if="!chispazoHasMore && chispazoRows.length">{{ $t('balanceRecords.noMore') }}</text>
					<text v-else-if="!chispazoRows.length">{{ $t('balanceRecords.noMore') }}</text>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { getHomeLotteryDrawSchedule, queryDrawResultsHistory } from '@/api/draw-schedule.js'
	import { queryChispazoDraws } from '@/api/chispazo.js'
	import { getHomeDrawScheduleCache, setHomeDrawScheduleCache } from '@/store/home-draw-cache.js'
	import DrawHubCard from '@/components/draw-hub-card/draw-hub-card.vue'
	import siteConfig from '@/config/site.js'

	const PAGE_SIZE = 50

	export default {
		name: 'ResultsHistory',
		components: { DrawHubCard },
		data() {
			return {
				gameCode: 'TRIS',
				rows: [],       // 渲染行:{dateLabel} 日期分隔行 或 {periodNo,name,time,digits,mp} 结果行
				page: 0,
				loading: false,
				hasMore: true,
				homeData: {
					nextDraw: {},
					previousResult: {},
					todayDraws: []
				},
				currentTime: Date.now(),
				historyKind: 'tris',
				chispazoRows: [],
				chispazoPage: 0,
				chispazoLoading: false,
				chispazoHasMore: true,
				_chispazoSeen: {},
				_chispazoLastDate: '',
				_seen: {},
				_lastDate: '',
				_clock: null,
				_poll: null,
				_scheduleLoading: false,
				_bootstrapped: false
			}
		},
		created() {
			// Vue Router + KeepAlive/Transition 时 onLoad 可能漏掉；created 保证首屏必拉
			this.bootstrap((this.$route && this.$route.query) || {})
			this.startClock()
		},
		beforeUnmount() {
			this.stopClock()
		},
		onLoad(options) {
			this.bootstrap(options || {})
		},
		onShow() {
			this.startClock()
			// 首屏若因时序没数据，回来再补一枪
			if (!this.rows.length && !this.loading) this.loadPage()
		},
		onHide() {
			this.stopClock()
		},
		onUnload() {
			this.stopClock()
		},
		onReachBottom() {
			this.loadPage()
		},
		computed: {
			kindTabs() {
				return [
					{ key: 'tris', label: this.$t('betRecordsPage.kinds.tris') },
					{ key: 'chispazo', label: this.$t('betRecordsPage.kinds.chispazo') }
				]
			}
		},
		methods: {
			bootstrap(options) {
				const g = String((options && (options.g || options.gameCode)) || '').trim().toUpperCase()
				if (g) this.gameCode = g
				// ?kind=chispazo / ?kind=tris：从玩法页「看开奖历史」进来时直接定位到对应页签
				const kind = String((options && options.kind) || '').trim().toLowerCase()
				if (kind === 'chispazo' || kind === 'tris') this.historyKind = kind
				if (!this._seen) this._seen = {}
				this.applyCachedSchedule()
				this.loadHomeDrawSchedule()
				if (this._bootstrapped && (this.rows.length || this.loading)) return
				this._bootstrapped = true
				if (this.historyKind === 'chispazo') {
					if (!this.chispazoRows.length && !this.chispazoLoading) this.loadChispazoPage()
					return
				}
				this.loadPage()
			},
			onScrollToLower() {
				if (this.historyKind !== 'tris') return
				this.loadPage()
			},
			selectKind(key) {
				if (this.historyKind === key) return
				this.historyKind = key
				if (key === 'chispazo' && !this.chispazoRows.length && !this.chispazoLoading) this.loadChispazoPage()
			},
			applyCachedSchedule() {
				const cached = getHomeDrawScheduleCache()
				if (cached) this.applyHomeDrawSchedule(cached)
			},
			loadHomeDrawSchedule() {
				if (this._scheduleLoading) return
				this._scheduleLoading = true
				getHomeLotteryDrawSchedule()
					.then((data) => {
						setHomeDrawScheduleCache(data)
						this.applyHomeDrawSchedule(data)
					})
					.catch(() => {})
					.finally(() => {
						this._scheduleLoading = false
					})
			},
			applyHomeDrawSchedule(data) {
				if (!data) return
				const todayDraws = this.mapTodayDrawSchedules(data.todayDrawSchedules)
				const nextSchedule = this.pickNextDrawSchedule(data.todayDrawSchedules)
				const previousResult = nextSchedule && nextSchedule.lastDrawSchedule
					? this.mapLastDrawSchedule(nextSchedule.lastDrawSchedule)
					: this.mapLastDrawSchedule(data.lastDrawSchedule)
				this.homeData = {
					...this.homeData,
					nextDraw: nextSchedule ? this.mapHomeDrawScheduleNextDraw(nextSchedule) : this.homeData.nextDraw,
					previousResult,
					todayDraws
				}
			},
			mapLastDrawSchedule(schedule) {
				if (!schedule) return {}
				return {
					name: schedule.matchesName || '',
					time: this.formatDrawDateTime(schedule.drawDatetime),
					numbers: this.parseResultNumbers(schedule.resultNumbers),
					mpResult: Boolean(schedule.resultMp),
					issueNo: schedule.periodNo || '',
					winCount: schedule.winCount,
					winAmount: schedule.winAmount
				}
			},
			mapTodayDrawSchedules(schedules) {
				if (!Array.isArray(schedules) || !schedules.length) return []
				return schedules.map((item) => {
					const lastDrawTime = Number(item.lastDrawTime)
					const resultNumbers = this.parseResultNumbers(item.resultNumbers)
					const hasCurrentResult = resultNumbers.length > 0
					return {
						name: item.matchesName || '',
						time: this.formatDrawTime(item.drawTime),
						status: Number(item.status),
						drawStatus: Number(item.status),
						issueNo: item.periodNo || '',
						lastDrawTime,
						nextDrawTime: this.resolveNextDrawTime(lastDrawTime, item.periodNo || item.matchesName),
						resultNumbers,
						resultMp: hasCurrentResult ? Boolean(item.resultMp) : null,
						hasCurrentResult,
						winCount: item.winCount,
						winAmount: item.winAmount,
						jackpotAmount: item.jackpotAmount,
						jackpotAmountText: this.formatJackpotAmount(item.jackpotAmount),
						todayJoinCount: item.todayJoinCount,
						lastDrawSchedule: item.lastDrawSchedule || null,
						previousResult: this.mapLastDrawSchedule(item.lastDrawSchedule)
					}
				})
			},
			pickNextDrawSchedule(schedules) {
				if (!Array.isArray(schedules) || !schedules.length) return null
				const normalized = schedules
					.map((item, index) => ({
						...item,
						__index: index,
						__lastDrawTime: Number(item.lastDrawTime)
					}))
					.filter((item) => Number(item.status) < 2)
				const upcoming = normalized.filter((item) => Number.isFinite(item.__lastDrawTime) && item.__lastDrawTime > 0)
				const candidates = upcoming.length ? upcoming : normalized
				return candidates.sort((a, b) => {
					const at = Number.isFinite(a.__lastDrawTime) ? a.__lastDrawTime : Number.MAX_SAFE_INTEGER
					const bt = Number.isFinite(b.__lastDrawTime) ? b.__lastDrawTime : Number.MAX_SAFE_INTEGER
					if (at !== bt) return at - bt
					return a.__index - b.__index
				})[0] || null
			},
			mapHomeDrawScheduleNextDraw(draw) {
				const lastDrawTime = Number(draw.lastDrawTime)
				return {
					name: draw.matchesName || '',
					issueNo: draw.periodNo || '',
					time: this.formatDrawTime(draw.drawTime),
					nextDrawTime: Number.isFinite(lastDrawTime) ? this.resolveNextDrawTime(lastDrawTime, draw.periodNo || draw.matchesName) : 0,
					drawStatus: Number(draw.status)
				}
			},
			resolveNextDrawTime(lastDrawTime, key) {
				const seconds = Number(lastDrawTime)
				if (!Number.isFinite(seconds)) return 0
				if (seconds <= 0) return Date.now() - 2000
				const id = String(key || seconds)
				if (!this._deadlines) this._deadlines = {}
				const prev = this._deadlines[id]
				if (prev && prev.seconds === seconds) return prev.deadline
				const deadline = Date.now() + seconds * 1000
				this._deadlines[id] = { seconds, deadline }
				return deadline
			},
			parseResultNumbers(value) {
				if (Array.isArray(value)) return value.map((item) => `${item}`)
				const text = String(value || '').trim()
				if (!text) return []
				const parts = text.split(/[\s,，|/-]+/).filter(Boolean)
				if (parts.length > 1) return parts
				return text.split('')
			},
			formatDrawTime(value) {
				const text = String(value || '').trim()
				if (!text) return ''
				const parts = text.split(':')
				return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : text
			},
			formatDrawDateTime(value) {
				const text = String(value || '').trim()
				if (!text) return ''
				const normalized = text.replace('T', ' ')
				const [date = '', time = ''] = normalized.split(' ')
				return [this.formatDrawTime(time), date].filter(Boolean).join(' - ')
			},
			formatJackpotAmount(value) {
				const amount = Number(value)
				if (!Number.isFinite(amount)) return ''
				return `$${Math.max(0, Math.floor(amount)).toLocaleString('en-US')}`
			},
			startClock() {
				this.stopClock()
				this.currentTime = Date.now()
				this._clock = setInterval(() => {
					this.currentTime = Date.now()
				}, 1000)
				this._poll = setInterval(() => {
					this.loadHomeDrawSchedule()
				}, 3000)
			},
			stopClock() {
				if (this._clock) clearInterval(this._clock)
				if (this._poll) clearInterval(this._poll)
				this._clock = null
				this._poll = null
			},
			goBet(payload = {}) {
				const params = []
				const session = payload.session || ''
				if (session) params.push(`session=${encodeURIComponent(session)}`)
				;['numbers', 'mp', 'mode'].forEach((key) => {
					if (payload[key] != null && payload[key] !== '') {
						params.push(`${encodeURIComponent(key)}=${encodeURIComponent(payload[key])}`)
					}
				})
				uni.navigateTo({
					url: `/tris${params.length ? '?' + params.join('&') : ''}`
				})
			},
			openOfficialResults() {
				const url = siteConfig.officialResultsUrl || 'https://www.loterianacional.gob.mx/Tris/Resultados'
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
					return
				}
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
				}
			},
			openChispazoOfficial() {
				const url = 'https://www.loterianacional.gob.mx/Chispazo/Resultados'
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
					return
				}
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
				}
			},
			loadChispazoPage() {
				if (this.chispazoLoading || !this.chispazoHasMore) return
				const pageNo = this.chispazoPage + 1
				this.chispazoLoading = true
				queryChispazoDraws({ pageNo, pageSize: PAGE_SIZE })
					.then((page) => {
						const raw = page && Array.isArray(page.records) ? page.records : []
						raw.forEach((item) => {
							const batchNo = String(item.batchNo || '')
							const digits = String(item.resultNumbers == null ? '' : item.resultNumbers)
								.split(',').map((s) => s.trim()).filter((s) => s !== '')
							if (!batchNo || !digits.length || this._chispazoSeen[batchNo]) return
							this._chispazoSeen[batchNo] = true
							const date = String(item.sessionDate || '')
							if (date && date !== this._chispazoLastDate) {
								this._chispazoLastDate = date
								this.chispazoRows.push({ dateLabel: date })
							}
							this.chispazoRows.push({ batchNo, digits })
						})
						this.chispazoPage = pageNo
						const pages = Number(page && page.pages)
						this.chispazoHasMore = Number.isFinite(pages) && pages > 0 ? pageNo < pages : raw.length >= PAGE_SIZE
					})
					.catch(() => { this.chispazoHasMore = false })
					.finally(() => { this.chispazoLoading = false })
			},
			openLiveDraw() {
				const url = 'https://www.loterianacional.gob.mx/Home/Resultados'
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank')
					return
				}
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
				}
			},
			loadPage() {
				if (this.loading || !this.hasMore) return
				const pageNo = this.page + 1
				this.loading = true
				queryDrawResultsHistory(this.gameCode, pageNo, PAGE_SIZE)
					.then((list) => {
						const raw = Array.isArray(list) ? list : []
						raw.forEach((item) => {
							const periodNo = String(item.periodNo || '')
							const digits = String(item.resultNumbers == null ? '' : item.resultNumbers)
								.split(',').map((s) => s.trim()).filter((s) => s !== '')
							if (!periodNo || !digits.length || this._seen[periodNo]) return
							this._seen[periodNo] = true
							const date = String(item.drawDate || '')
							if (date && date !== this._lastDate) {
								this._lastDate = date
								this.rows.push({ dateLabel: date })
							}
							this.rows.push({
								periodNo,
								name: String(item.matchesName || item.matchesCode || ''),
								time: this.extractHHmm(item.drawTime || item.drawDatetime || ''),
								digits,
								mp: !!item.resultMp
							})
						})
						this.page = pageNo
						this.hasMore = raw.length >= PAGE_SIZE
					})
					.catch(() => { this.hasMore = false })
					.finally(() => { this.loading = false })
			},
			goBack() {
				const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
				if (pages.length > 1) {
					uni.navigateBack()
					return
				}
				uni.reLaunch({ url: '/home' })
			},
			extractHHmm(text) {
				const match = String(text).match(/(\d{1,2}):(\d{2})/)
				return match ? `${match[1].padStart(2, '0')}:${match[2]}` : ''
			}
		}
	}
</script>

<style scoped>
	.rh-page {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background: transparent;
	}

	.rh-scroll {
		position: relative;
		z-index: 1;
		flex: 1 1 auto;
		height: 0;
		min-height: 0;
		width: 100%;
		box-sizing: border-box;
	}

	.rh-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		background-color: #0a0a0a;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
	}

	/* 顶部固定块(横幅 + tab 行):与玩法页头部同配色令牌 */
	.rh-top {
		position: fixed;
		z-index: 20;
		top: 0;
		left: 0;
		right: 0;
		background: transparent;
	}

	.rh-header {
		display: flex;
		align-items: center;
		gap: 14rpx;
		padding: calc(20rpx + env(safe-area-inset-top)) 26rpx 18rpx;
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-image-source: url('/static/beijn/tanchuang.webp');
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
	}

	.rh-kind-tabs {
		display: flex;
		width: 100%;
		box-sizing: border-box;
		padding: 0 26rpx;
		background: #0a0a0a;
	}

	.rh-kind-tab {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 72rpx;
		min-width: 0;
		border-bottom: 3rpx solid transparent;
	}

	.rh-kind-tab.is-active {
		border-bottom-color: #d4af37;
	}

	.rh-kind-text {
		color: rgba(255, 255, 255, 0.45);
		font-size: 24rpx;
		font-weight: 700;
	}

	.rh-kind-tab.is-active .rh-kind-text {
		color: #f6d98a;
	}

	.rh-copy {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.rh-back {
		display: flex;
		align-items: center;
		justify-content: center;
		align-self: center;
		width: 52rpx;
		height: 52rpx;
		margin-right: 4rpx;
		border-radius: 50%;
		background: rgba(var(--th-home-header-ink-rgb), 0.1);
	}

	.rh-title {
		color: #f6d98a;
		font-size: 33rpx;
		font-weight: 900;
	}

	.rh-subtitle {
		color: rgba(246, 217, 138, 0.78);
		font-size: 23rpx;
		font-weight: 700;
	}

	.rh-body {
		position: relative;
		z-index: 1;
		padding: calc(220rpx + env(safe-area-inset-top)) 18rpx calc(30rpx + env(safe-area-inset-bottom));
		box-sizing: border-box;
	}

	.rh-body :deep(.draw-hub-card) {
		margin-bottom: 22rpx;
	}

	.rh-official {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-bottom: 22rpx;
		padding: 18rpx 20rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.rh-official-copy {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.rh-official-title {
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 800;
	}

	.rh-official-desc {
		color: #c4a45a;
		font-size: 22rpx;
		font-weight: 700;
	}

	.rh-official-btn,
	.rh-official-btn text {
		flex-shrink: 0;
		padding: 12rpx 22rpx;
		border: 1px solid #ffe7a3;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
		color: #1a1408;
		font-size: 24rpx;
		font-weight: 900;
	}

	.rh-official-btn text {
		padding: 0;
		border: 0;
		background: transparent;
	}

	.rh-date-sep {
		display: flex;
		align-items: center;
		gap: 10rpx;
		box-sizing: border-box;
		width: 100%;
		margin: 28rpx 0 16rpx;
		padding: 0 4rpx;
		border: none;
		border-radius: 0;
		background: transparent;
	}

	.rh-date-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: #f6d98a;
	}

	.rh-date-text {
		flex-shrink: 0;
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1;
	}

	.rh-date-line {
		flex: 1;
		height: 4rpx;
		min-width: 40rpx;
		border-radius: 999rpx;
		background: linear-gradient(90deg, #d4af37 0%, rgba(212, 175, 55, 0.45) 42%, transparent 100%);
		clip-path: polygon(0 0, 100% 42%, 100% 58%, 0 100%);
	}

	.rh-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		margin-bottom: 12rpx;
		padding: 18rpx 20rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
	}

	.rh-row-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 52rpx;
		height: 52rpx;
		border: 2rpx solid rgba(212, 175, 55, 0.9);
		border-radius: 50%;
		background: radial-gradient(circle at 50% 42%, rgba(72, 56, 22, 0.72), rgba(8, 8, 8, 0.88));
		color: #f6d98a;
	}

	.rh-row-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6rpx;
		text-align: left;
	}

	.rh-row-name {
		display: block;
		width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: #e3c56a;
		font-size: 26rpx;
		font-weight: 800;
		text-align: left;
	}

	.rh-row-meta {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 12rpx;
		width: 100%;
	}

	.rh-row-time,
	.rh-row-period {
		text-align: left;
	}

	.rh-row-time {
		color: #c4a45a;
		font-size: 24rpx;
		font-weight: 700;
	}

	.rh-row-period {
		color: #c4a45a;
		font-size: 22rpx;
		font-weight: 700;
	}

	.rh-row-balls {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex-shrink: 0;
	}

	.rh-ball.is-wide {
		width: 56rpx;
		font-size: 22rpx;
	}

	.rh-ball,
	.rh-mp {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 52rpx;
		height: 52rpx;
		border: 2rpx solid #d4af37;
		border-radius: 50%;
		background: #111111;
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1;
	}

	.rh-mp {
		margin-left: 4rpx;
		border-color: rgba(212, 175, 55, 0.45);
		color: rgba(246, 217, 138, 0.45);
	}

	.rh-mp.on {
		border-color: #d4af37;
		background: #d4af37;
		color: #1a1408;
	}

	.rh-state {
		padding: 26rpx 0 10rpx;
		text-align: center;
		color: rgba(255, 255, 255, 0.62);
		font-size: 23rpx;
	}
</style>

<style>
	html .rh-page.rh-page,
	html[data-theme='light'] .rh-page.rh-page {
		background-color: transparent !important;
		background-image: none !important;
	}

	html .rh-page.rh-page .rh-bg,
	html[data-theme='light'] .rh-page.rh-page .rh-bg {
		background-color: #0a0a0a !important;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%) !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
	}

	html .rh-page.rh-page .rh-row,
	html[data-theme='light'] .rh-page.rh-page .rh-row {
		background: #0a0a0a !important;
		background-image: none !important;
		border: 1px solid rgba(212, 175, 55, 0.45) !important;
	}

	html .rh-page.rh-page .rh-date-sep,
	html[data-theme='light'] .rh-page.rh-page .rh-date-sep {
		background: transparent !important;
		border: none !important;
		box-shadow: none !important;
	}

	html .rh-page.rh-page .rh-title,
	html .rh-page.rh-page .rh-date-text,
	html[data-theme='light'] .rh-page.rh-page .rh-title,
	html[data-theme='light'] .rh-page.rh-page .rh-date-text {
		color: #f6d98a !important;
	}

	html .rh-page.rh-page .rh-subtitle,
	html[data-theme='light'] .rh-page.rh-page .rh-subtitle {
		color: rgba(246, 217, 138, 0.78) !important;
		opacity: 1 !important;
	}

	html .rh-page.rh-page .rh-row-name,
	html[data-theme='light'] .rh-page.rh-page .rh-row-name {
		color: #e3c56a !important;
	}

	html .rh-page.rh-page .rh-row-time,
	html .rh-page.rh-page .rh-row-period,
	html[data-theme='light'] .rh-page.rh-page .rh-row-time,
	html[data-theme='light'] .rh-page.rh-page .rh-row-period {
		color: #c4a45a !important;
	}

	html .rh-page.rh-page .rh-ball,
	html[data-theme='light'] .rh-page.rh-page .rh-ball {
		background: #111111 !important;
		border-color: #d4af37 !important;
		color: #f6d98a !important;
	}

	html .rh-page.rh-page .rh-mp,
	html[data-theme='light'] .rh-page.rh-page .rh-mp {
		background: #111111 !important;
		border-color: rgba(212, 175, 55, 0.45) !important;
		color: rgba(246, 217, 138, 0.45) !important;
	}

	html .rh-page.rh-page .rh-mp.on,
	html[data-theme='light'] .rh-page.rh-page .rh-mp.on {
		background: #d4af37 !important;
		border-color: #d4af37 !important;
		color: #1a1408 !important;
	}

	html .rh-page.rh-page .rh-official,
	html[data-theme='light'] .rh-page.rh-page .rh-official {
		background: #0a0a0a !important;
		background-image: none !important;
		border: 1px solid rgba(212, 175, 55, 0.45) !important;
	}

	html .rh-page.rh-page .rh-official-title,
	html[data-theme='light'] .rh-page.rh-page .rh-official-title {
		color: #f6d98a !important;
	}

	html .rh-page.rh-page .rh-official-desc,
	html[data-theme='light'] .rh-page.rh-page .rh-official-desc {
		color: #c4a45a !important;
	}

	html .rh-page.rh-page .rh-official-btn,
	html .rh-page.rh-page .rh-official-btn text,
	html[data-theme='light'] .rh-page.rh-page .rh-official-btn,
	html[data-theme='light'] .rh-page.rh-page .rh-official-btn text {
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%) !important;
		color: #1a1408 !important;
		border: 1px solid #ffe7a3 !important;
	}

	html .rh-page.rh-page .rh-official-btn text,
	html[data-theme='light'] .rh-page.rh-page .rh-official-btn text {
		background: transparent !important;
		border: 0 !important;
	}

	html .rh-page.rh-page .rh-row-main,
	html .rh-page.rh-page .rh-row-name,
	html .rh-page.rh-page .rh-row-time,
	html .rh-page.rh-page .rh-row-period,
	html[data-theme='light'] .rh-page.rh-page .rh-row-main,
	html[data-theme='light'] .rh-page.rh-page .rh-row-name,
	html[data-theme='light'] .rh-page.rh-page .rh-row-time,
	html[data-theme='light'] .rh-page.rh-page .rh-row-period {
		text-align: left !important;
	}

	html .rh-page.rh-page :deep(.draw-hub-card.is-single),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single) {
		border: 1px solid rgba(212, 175, 55, 0.45) !important;
		border-radius: 0 !important;
		background: #0a0a0a !important;
		background-image: none !important;
		box-shadow: none !important;
	}

	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-countdown),
	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-countdown.is-drawing),
	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-countdown.is-result),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-countdown),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-countdown.is-drawing),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-countdown.is-result) {
		background: transparent !important;
		background-image: none !important;
		box-shadow: none !important;
		border: 0 !important;
	}

	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-time-num),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-time-num) {
		border-color: rgba(212, 175, 55, 0.7) !important;
		background: #141210 !important;
		color: #ffe7a3 !important;
	}

	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-count-title),
	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-time),
	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-colon),
	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-time-label),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-count-title),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-time),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-colon),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-time-label) {
		color: #c4a45a !important;
	}

	html .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-issue),
	html[data-theme='light'] .rh-page.rh-page :deep(.draw-hub-card.is-single .draw-hub-issue) {
		background: rgba(212, 175, 55, 0.16) !important;
		color: #ffe7a3 !important;
	}
</style>
