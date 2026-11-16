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
					<uni-icons type="left" size="18" color="#C8B08A"></uni-icons>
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
							<uni-icons type="calendar" size="16" color="#C8B08A"></uni-icons>
						</view>
						<text class="rh-date-text">{{ row.dateLabel }}</text>
						<view class="rh-date-line"></view>
					</view>
					<view v-else :key="'r' + row.periodNo" class="rh-row">
						<view class="rh-row-icon">
							<uni-icons custom-prefix="iconfont" type="icon-jilu" size="18" color="#C8B08A"></uni-icons>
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
				<!-- CHISPAZO 当前期：倒计时 → 摇奖中 → 开奖号码，逻辑同 TRIS draw-hub-card -->
				<view :class="['rh-chis-card', { 'is-drawing': chisIsDrawing, 'is-result': chisHasResult }]">
					<view class="rh-chis-head">
						<view class="rh-chis-title">
							<uni-icons type="timer" size="14" color="#C8B08A"></uni-icons>
							<text>{{ $t('hispazoo.countdownTitle') }}</text>
							<text v-if="chisBatchNo" class="rh-chis-issue">#{{ chisBatchNo }}</text>
						</view>
						<text v-if="chisSessionName" class="rh-chis-session">{{ chisSessionName }}</text>
					</view>

					<!-- 倒计时中 -->
					<view v-if="chisIsCountdown" class="rh-chis-count-row">
						<template v-for="(item, index) in chisCountdownDisplay" :key="'rh-chis-' + item.key">
							<view class="rh-chis-unit">
								<text class="rh-chis-num">{{ item.value }}</text>
								<text class="rh-chis-label">{{ item.label }}</text>
							</view>
							<text v-if="index < chisCountdownDisplay.length - 1" class="rh-chis-colon">:</text>
						</template>
					</view>

					<!-- 到开奖时间但号码还没出：摇奖特效 -->
					<view v-else-if="chisIsDrawing" class="rh-chis-drawing-row">
						<view class="rh-chis-orbit"><text></text><text></text><text></text></view>
						<view class="rh-chis-drawing-copy">
							<text class="rh-chis-drawing-title">{{ $t('hispazoo.drawingTitle') }}</text>
							<text class="rh-chis-drawing-sub">{{ $t('hispazoo.drawingSub') }}</text>
						</view>
					</view>

					<!-- 号码已出 -->
					<view v-else-if="chisHasResult" class="rh-chis-result-row">
						<view class="rh-chis-result-copy">
							<text class="rh-chis-result-title">{{ $t('hispazoo.resultTitle') }}</text>
							<text class="rh-chis-result-sub">#{{ chisBatchNo }}</text>
						</view>
						<view class="rh-chis-balls">
							<text v-for="(d, di) in chisResultDigits" :key="'rh-chis-ball-' + di" class="rh-chis-ball">{{ d }}</text>
						</view>
					</view>

					<view v-else class="rh-chis-empty">
						<text>{{ $t('hispazoo.noSession') }}</text>
					</view>
				</view>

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
							<uni-icons type="calendar" size="16" color="#C8B08A"></uni-icons>
						</view>
						<text class="rh-date-text">{{ row.dateLabel }}</text>
						<view class="rh-date-line"></view>
					</view>
					<view v-else :key="'cr' + row.batchNo" class="rh-row">
						<view class="rh-row-icon">
							<uni-icons custom-prefix="iconfont" type="icon-jilu" size="18" color="#C8B08A"></uni-icons>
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
	import { queryChispazoCountdown, queryChispazoDraws } from '@/api/chispazo.js'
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
				// CHISPAZO 当前期倒计时：服务器时间校准 + 本地走秒，batchNo 变化即跨期
				chisBatchNo: '',
				chisSessionName: '',
				chisRemain: null,
				chisDrawStatus: null,
				chisResultNumbers: '',
				_chisServerOffset: 0,
				_chisDeadline: 0,
				_chisPollAt: 0,
				_chisClock: null,
				_chisLoading: false,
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
			if (this.historyKind === 'chispazo') this.startChisCountdown()
		},
		beforeUnmount() {
			this.stopClock()
			this.stopChisCountdown()
		},
		onLoad(options) {
			this.bootstrap(options || {})
		},
		onShow() {
			this.startClock()
			if (this.historyKind === 'chispazo') this.startChisCountdown()
			// 首屏若因时序没数据，回来再补一枪
			if (!this.rows.length && !this.loading) this.loadPage()
		},
		onHide() {
			this.stopClock()
			this.stopChisCountdown()
		},
		onUnload() {
			this.stopClock()
			this.stopChisCountdown()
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
			},
			chisResultDigits() {
				return String(this.chisResultNumbers || '')
					.split(/[\s,，|]+/)
					.map((s) => s.trim())
					.filter(Boolean)
			},
			chisHasResult() {
				return Number(this.chisDrawStatus) === 1 && this.chisResultDigits.length > 0
			},
			// 到开奖时间了但号码还没出：显示摇奖特效，等下次轮询拿到号码
			chisIsDrawing() {
				return this.chisRemain === 0 && !this.chisHasResult && !!this.chisBatchNo
			},
			chisIsCountdown() {
				return this.chisRemain != null && this.chisRemain > 0
			},
			chisCountdownDisplay() {
				const total = Math.max(0, Number(this.chisRemain) || 0)
				const pad = (n) => String(n).padStart(2, '0')
				return [
					{ key: 'h', value: pad(Math.floor(total / 3600)), label: this.$t('home.hours') },
					{ key: 'm', value: pad(Math.floor((total % 3600) / 60)), label: this.$t('home.minutes') },
					{ key: 's', value: pad(total % 60), label: this.$t('home.seconds') }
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
					this.startChisCountdown()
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
				if (key === 'chispazo') {
					if (!this.chispazoRows.length && !this.chispazoLoading) this.loadChispazoPage()
					this.startChisCountdown()
				} else {
					this.stopChisCountdown()
				}
			},

			// ── CHISPAZO 倒计时：服务器时间校准，本地走秒，跨期/摇奖时按需回接口 ──
			startChisCountdown() {
				if (this._chisClock) return
				this.loadChisCountdown()
				this._chisClock = setInterval(() => {
					if (this.chisRemain != null && this.chisRemain > 0 && this._chisDeadline) {
						const left = Math.max(0, Math.ceil((this._chisDeadline - Date.now()) / 1000))
						this.chisRemain = left
					}
					if (Date.now() >= this._chisPollAt) this.loadChisCountdown()
				}, 1000)
			},
			stopChisCountdown() {
				if (this._chisClock) {
					clearInterval(this._chisClock)
					this._chisClock = null
				}
			},
			loadChisCountdown() {
				if (this._chisLoading) return
				this._chisLoading = true
				queryChispazoCountdown()
					.then((data) => this.applyChisCountdown(data))
					.catch(() => {
						// 接口失败不打扰用户，5s 后静默重试
						this._chisPollAt = Date.now() + 5000
					})
					.finally(() => { this._chisLoading = false })
			},
			applyChisCountdown(data) {
				if (!data) {
					this._chisPollAt = Date.now() + 15000
					return
				}
				// 服务器时间校准：场次判断按后端时钟，手机时间不准也能对齐
				const nowText = data.nowTime ? String(data.nowTime).trim() : ''
				const parsed = nowText ? new Date(nowText.replace(/-/g, '/')) : null
				if (parsed && !Number.isNaN(parsed.getTime())) {
					this._chisServerOffset = parsed.getTime() - Date.now()
				}
				const batchNo = String(data.batchNo == null ? '' : data.batchNo)
				const rawRemain = data.remainSeconds
				const remain = rawRemain === null || rawRemain === undefined || rawRemain === '' ? null : Math.max(0, Math.floor(Number(rawRemain)))
				const drawStatus = data.drawStatus === null || data.drawStatus === undefined || data.drawStatus === '' ? null : Number(data.drawStatus)
				const resultNumbers = String(data.resultNumbers == null ? '' : data.resultNumbers)

				// batchNo 变化 = 跨期，先清掉上一期的号码，避免摇奖动画还没结束就露出旧号
				if (this.chisBatchNo && batchNo && batchNo !== this.chisBatchNo) {
					this.chisResultNumbers = ''
					this.chisDrawStatus = null
				}
				this.chisBatchNo = batchNo
				this.chisSessionName = String(data.sessionName || '')
				this.chisDrawStatus = Number.isFinite(drawStatus) ? drawStatus : null
				this.chisResultNumbers = resultNumbers

				if (remain != null && Number.isFinite(remain) && remain > 0) {
					this.chisRemain = remain
					this._chisDeadline = Date.now() + remain * 1000
					// 归零瞬间立刻拉接口，避免卡在 00:00:00
					this._chisPollAt = this._chisDeadline
				} else if (remain === 0) {
					this.chisRemain = 0
					this._chisDeadline = 0
					const hasResult = this.chisDrawStatus === 1 && this.chisResultDigits.length > 0
					// 摇奖中 3s 一拉（号码随时出），已开奖 15s 一拉（等下一期 batchNo）
					this._chisPollAt = Date.now() + (hasResult ? 15000 : 3000)
				} else {
					this.chisRemain = null
					this._chisDeadline = 0
					this._chisPollAt = Date.now() + 15000
				}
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
	/* ═══════════════════════════════════════════════════════════════════
	   开奖历史：形状语言取自 history.html 参考稿（圆角卡 + 3D 哑光球 +
	   日期分组 + 状态圆标），配色换成全站已落地的抽屉 / 首页实测色板：
	   卡面 #131315（左上 15% 径向提亮）· 细白 6% 描边 · 金边 212,175,115
	   香槟金 #DFC79E → #A88B5B · 米白字 #F3E5D0 · 副标 #8C8275 · 图标 #C8B08A
	   ═══════════════════════════════════════════════════════════════════ */
	.rh-page {
		--rh-card: #131315;
		--rh-card-grad: radial-gradient(130% 130% at 15% 10%, #2A2A2E 0%, #131315 100%);
		--rh-line: rgba(212, 175, 115, 0.22);
		--rh-line-soft: rgba(255, 255, 255, 0.06);
		--rh-tx: #F3E5D0;
		--rh-tx-sub: #8C8275;
		--rh-gold: #DFC79E;
		--rh-gold-deep: #A88B5B;
		--rh-ico: #C8B08A;
		--rh-dim: #6E6559;
		--rh-shadow-card: inset 0 1px 1px rgba(255, 255, 255, 0.10), 0 8px 20px rgba(0, 0, 0, 0.35);
		--rh-shadow-row: inset 0 1px 1px rgba(255, 255, 255, 0.10), 0 6px 16px rgba(0, 0, 0, 0.28);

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
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(212, 175, 115, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #161514 0%, #0B0B0D 100%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
	}

	/* ── 顶部固定块：去掉旧 tanchuang.webp 弹窗金框，改首页同款毛玻璃横条 ── */
	.rh-top {
		position: fixed;
		z-index: 20;
		top: 0;
		left: 0;
		right: 0;
		background: rgba(11, 11, 13, 0.86);
		background-image: linear-gradient(180deg, rgba(22, 21, 20, 0.94) 0%, rgba(11, 11, 13, 0.74) 100%);
		backdrop-filter: blur(18px) saturate(1.15);
		-webkit-backdrop-filter: blur(18px) saturate(1.15);
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
	}

	.rh-header {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: calc(env(safe-area-inset-top) + 14px) 16px 10px;
	}

	.rh-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid var(--rh-line);
	}

	.rh-back:active {
		background: rgba(255, 255, 255, 0.08);
	}

	.rh-copy {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.rh-title {
		color: var(--rh-tx);
		font-size: 17px;
		font-weight: 800;
		letter-spacing: 0.2px;
		line-height: 1.2;
	}

	/* ── 彩种切换：独立胶囊，选中态走全站金色实心按钮 ── */
	.rh-kind-tabs {
		display: flex;
		width: 100%;
		box-sizing: border-box;
		gap: 10px;
		padding: 0 16px 12px;
		background: transparent;
	}

	.rh-kind-tab {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 40px;
		min-width: 0;
		border-radius: 999px;
		border: 1px solid var(--rh-line-soft);
		background: rgba(255, 255, 255, 0.03);
		transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
	}

	.rh-kind-tab:active {
		background: rgba(255, 255, 255, 0.06);
	}

	.rh-kind-tab.is-active {
		border-color: rgba(243, 229, 208, 0.35);
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		box-shadow: 0 2px 10px rgba(168, 139, 91, 0.25);
	}

	.rh-kind-text {
		color: var(--rh-tx-sub);
		font-size: 13px;
		font-weight: 700;
		letter-spacing: 0.4px;
	}

	.rh-kind-tab.is-active .rh-kind-text {
		color: #141311;
		font-weight: 800;
	}

	/* 固定块高度 = safe + 60(页头) + 52(胶囊行)，正文让位 118px */
	.rh-body {
		position: relative;
		z-index: 1;
		padding: calc(env(safe-area-inset-top) + 118px) 14px calc(28px + env(safe-area-inset-bottom));
		box-sizing: border-box;
	}

	.rh-body :deep(.draw-hub-card) {
		margin-bottom: 14px;
	}

	/* 顶部「下期开奖」卡：组件 is-single 走的是「方角 + #0a0a0a + 金边」的旧语言，
	   本页统一拉回圆角细白边 + 香槟金计时盒（参考稿的 10px 圆角数字块） */
	.rh-body :deep(.draw-hub-card.is-single) {
		overflow: hidden;
		border: 1px solid var(--rh-line) !important;
		border-radius: 16px !important;
		background: var(--rh-card-grad) !important;
		box-shadow: var(--rh-shadow-card) !important;
	}

	.rh-body :deep(.draw-hub-card.is-single .draw-hub-count-title) {
		color: var(--rh-tx) !important;
	}

	.rh-body :deep(.draw-hub-card.is-single .draw-hub-time-label),
	.rh-body :deep(.draw-hub-card.is-single .draw-hub-time) {
		color: var(--rh-tx-sub) !important;
		font-weight: 500 !important;
	}

	.rh-body :deep(.draw-hub-card.is-single .draw-hub-colon) {
		color: var(--rh-gold) !important;
	}

	.rh-body :deep(.draw-hub-card.is-single .draw-hub-issue) {
		border-radius: 6px !important;
		background: rgba(223, 199, 158, 0.14) !important;
		color: var(--rh-gold) !important;
	}

	.rh-body :deep(.draw-hub-card.is-single .draw-hub-time-num),
	.rh-body :deep(.draw-hub-card.is-single.is-mobile .draw-hub-time-num) {
		border: 1px solid rgba(212, 175, 115, 0.26) !important;
		border-radius: 10px !important;
		background: rgba(0, 0, 0, 0.40) !important;
		color: #E5D2AE !important;
	}

	/* ── CHISPAZO 当前期卡：倒计时 / 摇奖中 / 开奖号码 ── */
	.rh-chis-card {
		margin-bottom: 14px;
		padding: 16px;
		border-radius: 16px;
		border: 1px solid var(--rh-line);
		background: var(--rh-card-grad);
		box-shadow: var(--rh-shadow-card);
	}

	.rh-chis-card.is-drawing {
		border-color: rgba(212, 175, 115, 0.38);
		background:
			linear-gradient(135deg, rgba(212, 175, 115, 0.1), transparent 52%),
			var(--rh-card-grad);
	}

	.rh-chis-card.is-result {
		border-color: rgba(33, 221, 118, 0.24);
		background:
			linear-gradient(135deg, rgba(33, 221, 118, 0.08), transparent 52%),
			var(--rh-card-grad);
	}

	.rh-chis-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 14px;
	}

	.rh-chis-title {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 7px;
		min-width: 0;
		color: var(--rh-tx);
		font-size: 13px;
		font-weight: 800;
	}

	.rh-chis-issue {
		padding: 2px 8px;
		border-radius: 6px;
		background: rgba(223, 199, 158, 0.14);
		color: var(--rh-gold);
		font-size: 11px;
		font-weight: 900;
	}

	.rh-chis-session {
		flex-shrink: 1;
		min-width: 0;
		overflow: hidden;
		color: var(--rh-tx-sub);
		font-size: 12px;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.rh-chis-count-row,
	.rh-chis-drawing-row,
	.rh-chis-result-row {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 52px;
	}

	.rh-chis-count-row {
		align-items: flex-start;
	}

	.rh-chis-unit {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
	}

	.rh-chis-num {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 48px;
		height: 46px;
		border: 1px solid rgba(212, 175, 115, 0.26);
		border-radius: 10px;
		background: rgba(0, 0, 0, 0.4);
		color: #E5D2AE;
		font-size: 22px;
		font-weight: 900;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.rh-chis-colon {
		color: var(--rh-gold);
		font-size: 22px;
		font-weight: 900;
		line-height: 46px;
	}

	.rh-chis-label {
		display: block;
		width: 100%;
		color: var(--rh-tx-sub);
		font-size: 11px;
		font-weight: 700;
		line-height: 1;
		text-align: center;
	}

	/* 摇奖特效：与 TRIS draw-hub-card 同一套轨道旋转 + 三点脉冲 */
	.rh-chis-orbit {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 46px;
		width: 46px;
		height: 46px;
		border-radius: 50%;
		background: rgba(212, 175, 115, 0.1);
		box-shadow: inset 0 0 0 1px rgba(212, 175, 115, 0.24);
	}

	.rh-chis-orbit::before {
		content: '';
		position: absolute;
		inset: 6px;
		border: 3px solid rgba(212, 175, 115, 0.18);
		border-top-color: var(--rh-gold);
		border-radius: 50%;
		animation: rhChisSpin 900ms linear infinite;
	}

	.rh-chis-orbit text {
		position: relative;
		z-index: 1;
		width: 5px;
		height: 5px;
		margin: 0 2px;
		border-radius: 50%;
		background: var(--rh-gold);
		animation: rhChisDot 900ms ease-in-out infinite;
	}

	@keyframes rhChisSpin {
		to { transform: rotate(360deg); }
	}

	@keyframes rhChisDot {
		0%, 100% { opacity: 1; transform: scale(1); }
		50% { opacity: 0.4; transform: scale(0.7); }
	}

	.rh-chis-drawing-copy,
	.rh-chis-result-copy {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.rh-chis-drawing-title,
	.rh-chis-result-title {
		color: var(--rh-tx);
		font-size: 14px;
		font-weight: 900;
	}

	.rh-chis-drawing-sub,
	.rh-chis-result-sub {
		color: var(--rh-tx-sub);
		font-size: 12px;
		font-weight: 600;
	}

	.rh-chis-result-row {
		justify-content: space-between;
	}

	.rh-chis-balls {
		display: flex;
		flex-wrap: nowrap;
		justify-content: flex-end;
		gap: 5px;
	}

	.rh-chis-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 32px;
		width: 32px;
		height: 32px;
		border: 1px solid rgba(212, 175, 115, 0.34);
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.4);
		color: #E5D2AE;
		font-size: 14px;
		font-weight: 900;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.rh-chis-empty {
		padding: 6px 0;
		color: var(--rh-tx-sub);
		font-size: 13px;
	}

	/* ── 官方核对入口 ── */
	.rh-official {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 14px;
		padding: 14px 16px;
		border-radius: 16px;
		border: 1px solid var(--rh-line);
		background: var(--rh-card-grad);
		box-shadow: var(--rh-shadow-card);
	}

	.rh-official-copy {
		display: flex;
		flex-direction: column;
		gap: 5px;
		min-width: 0;
	}

	.rh-official-title {
		color: var(--rh-tx);
		font-size: 14px;
		font-weight: 700;
		line-height: 1.35;
	}

	.rh-official-desc {
		color: var(--rh-tx-sub);
		font-size: 12px;
		font-weight: 500;
	}

	.rh-official-btn {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 8px 16px;
		border-radius: 10px;
		border: 1px solid rgba(243, 229, 208, 0.35);
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		box-shadow: 0 2px 10px rgba(168, 139, 91, 0.25);
		/* uni-app 把 <text> 编译成 <uni-text>，选择器打不中，深色字靠父级继承 */
		color: #141311;
	}

	.rh-official-btn:active {
		opacity: 0.88;
	}

	/* uni-app H5 把 <text> 编译成带 data-v 的 <span>，text/uni-text 选择器都打不中 */
	.rh-official-btn span,
	.rh-official-btn text,
	.rh-official-btn :deep(uni-text) {
		color: #141311 !important;
		font-size: 12.5px;
		font-weight: 800;
		letter-spacing: 0.2px;
	}

	/* ── 日期分组标题 ── */
	.rh-date-sep {
		display: flex;
		align-items: center;
		gap: 8px;
		box-sizing: border-box;
		width: 100%;
		margin: 20px 0 10px;
		padding: 0 2px;
	}

	.rh-date-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: var(--rh-ico);
	}

	.rh-date-text {
		flex-shrink: 0;
		color: var(--rh-tx-sub);
		font-size: 12.5px;
		font-weight: 600;
		letter-spacing: 0.6px;
		line-height: 1;
	}

	.rh-date-line {
		flex: 1;
		height: 1px;
		min-width: 40px;
		background: linear-gradient(90deg, rgba(212, 175, 115, 0.30) 0%, rgba(212, 175, 115, 0.10) 46%, transparent 100%);
	}

	/* ── 单条开奖记录 ── */
	.rh-row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
		padding: 13px 14px;
		border-radius: 14px;
		border: 1px solid var(--rh-line-soft);
		background: var(--rh-card-grad);
		box-shadow: var(--rh-shadow-row);
	}

	.rh-row-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: var(--rh-ico);
	}

	.rh-row-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		text-align: left;
	}

	.rh-row-name {
		display: block;
		width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--rh-tx);
		font-size: 14.5px;
		font-weight: 700;
		text-align: left;
	}

	.rh-row-meta {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 8px;
		width: 100%;
		overflow: hidden;
	}

	.rh-row-time,
	.rh-row-period {
		text-align: left;
		color: var(--rh-tx-sub);
		font-weight: 500;
		white-space: nowrap;
	}

	.rh-row-time {
		font-size: 12px;
	}

	.rh-row-period {
		font-size: 11.5px;
		font-variant-numeric: tabular-nums;
	}

	/* ── 号码球：沿用参考稿的哑光 3D 球（纯球面漫反射 + 落影，无描边高光） ── */
	.rh-row-balls {
		display: flex;
		align-items: center;
		gap: 5px;
		flex-shrink: 0;
	}

	.rh-ball,
	.rh-mp {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		border-radius: 50%;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.rh-ball {
		width: 28px;
		height: 28px;
		font-size: 13px;
		font-weight: 800;
		color: #E5D2AE;
		background: radial-gradient(circle at 35% 32%, #3E3A33 0%, #242019 55%, #121110 100%);
		box-shadow: 0 3px 5px rgba(0, 0, 0, 0.65), inset 0 1px 1px rgba(255, 255, 255, 0.14);
	}

	.rh-ball.is-wide {
		width: 32px;
		font-size: 11.5px;
	}

	/* 右侧 MP 核对圆标 */
	.rh-mp {
		width: 22px;
		height: 22px;
		margin-left: 2px;
		font-size: 11px;
		font-weight: 800;
		background: rgba(255, 255, 255, 0.06);
		color: var(--rh-dim);
	}

	.rh-mp.on {
		background: rgba(223, 199, 158, 0.16);
		color: var(--rh-gold);
	}

	.rh-state {
		padding: 20px 0 10px;
		text-align: center;
		color: var(--rh-dim);
		font-size: 12px;
	}
</style>

<style>
	/* theme.css 用 `html .rh-header`（0,1,1）!important 把子页头强铺成 tanchuang.webp
	   弹窗金框并收缩内边距；这里类名双写抬到 (0,2,1) 拉回纯净毛玻璃横条 */
	html .rh-header.rh-header,
	html[data-theme='light'] .rh-header.rh-header {
		border: 0 !important;
		border-width: 0 !important;
		border-image-source: none !important;
		border-radius: 0 !important;
		padding: calc(env(safe-area-inset-top) + 14px) 16px 10px !important;
		background: transparent !important;
		background-image: none !important;
		box-shadow: none !important;
		overflow: visible !important;
	}

	/* 标题回到米白（theme.css 把它写死成 #f6d98a） */
	html .rh-page.rh-page .rh-title,
	html .rh-header.rh-header .rh-title,
	html[data-theme='light'] .rh-page.rh-page .rh-title,
	html[data-theme='light'] .rh-header.rh-header .rh-title {
		color: #F3E5D0 !important;
		font-size: 17px !important;
		font-weight: 800 !important;
	}

	/* 页面底色由 theme.css 全站双径向统一提供，这里只补回 .rh-bg 的兜底不透明底 */
	html .rh-page.rh-page .rh-bg,
	html[data-theme='light'] .rh-page.rh-page .rh-bg {
		background-color: #0B0B0D !important;
	}
</style>
