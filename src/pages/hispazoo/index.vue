<template>
	<view class="hz-page">
		<view class="hz-bg"></view>

		<play-page-header
			:title="$t('hispazoo.pageTitle')"
			:subtitle="headerSubtitle"
			show-history
			@back="goBack"
			@records="goRecords"
			@history="goDrawHistory"
		/>

		<scroll-view scroll-y class="hz-scroll">
			<view class="hz-content">
			<view v-if="sessions.length" class="hz-session-strip">
				<view class="hz-session-title-line">
					<view class="hz-session-line"></view>
					<text class="hz-session-title">{{ $t('bet.mobileStep.selectDraws') }}</text>
					<view class="hz-session-line"></view>
				</view>
				<scroll-view scroll-x :show-scrollbar="false" class="hz-session-scroll">
					<view class="hz-session-tabs">
						<view
							v-for="item in sessions"
							:key="item.key"
							:class="['hz-session-tab', { 'is-on': selectedSessionKeys.indexOf(item.key) !== -1 }]"
							@tap="selectSession(item)"
						>
							<view v-if="selectedSessionKeys.indexOf(item.key) !== -1" class="hz-session-check">
								<uni-icons type="checkmarkempty" size="11" color="#CFA346"></uni-icons>
							</view>
							<text class="hz-tab-date">{{ item.dateLabel }}</text>
							<text class="hz-tab-time">{{ item.drawTimeText }}</text>
							<text class="hz-tab-name">{{ item.nameLabel }}</text>
							<text class="hz-tab-sub">#{{ item.batchNo }}</text>
						</view>
						<view class="hz-session-arrow">
							<uni-icons type="right" size="16" color="rgba(207, 163, 70, 0.35)"></uni-icons>
						</view>
					</view>
				</scroll-view>
			</view>

			<view class="hz-official" @tap="openOfficialResults">
				<text class="hz-official-text">{{ $t('hispazoo.officialTitle') }}</text>
				<view class="hz-official-go">
					<text>{{ $t('resultsPage.officialSourceAction') }}</text>
					<uni-icons type="right" size="12" color="#CFA346"></uni-icons>
				</view>
			</view>

			<view class="hz-editor">
			<view class="hz-section-head">
				<text class="hz-section-title">{{ $t('hispazoo.pickTitle') }}</text>
				<text class="hz-pick-count">{{ selected.length }}/{{ pickMax }}</text>
				<view class="hz-info" @tap="showRule">
					<uni-icons type="info" size="16" color="#CFA346"></uni-icons>
				</view>
			</view>
			<text class="hz-summary">{{ summaryText }}</text>

			<view class="hz-payout">
				<view
					v-for="row in payouts"
					:key="row.hits"
					:class="['hz-payout-card', { 'is-on': selectedHits === row.hits }]"
					@tap="selectHits(row.hits)"
				>
					<text class="hz-hit">{{ $t('hispazoo.hit', { count: row.hits }) }}</text>
					<text class="hz-pay">{{ formatMoney(row.amount) }}</text>
				</view>
			</view>

			<view class="hz-grid">
				<view
					v-for="number in numbers"
					:key="number"
					:class="['hz-cell', { 'is-on': isSelected(number) }]"
					@tap="toggleNumber(number)"
				>
					<text class="hz-cell-num">{{ number }}</text>
					<text v-if="isSelected(number)" class="hz-cell-check">✓</text>
				</view>
			</view>

			<view class="hz-tools">
				<view class="hz-tool hz-tool-ghost" @tap="clearSelection">
					<uni-icons type="trash" size="16" color="#CFA346"></uni-icons>
					<text>{{ $t('hispazoo.clear') }}</text>
				</view>
				<view class="hz-tool hz-tool-solid" @tap="pickRandom">
					<uni-icons type="refreshempty" size="16" color="#111111"></uni-icons>
					<text>{{ $t('hispazoo.random') }}</text>
				</view>
			</view>

			<view class="hz-rules">
				<view class="hz-rules-icon">
					<uni-icons type="info" size="16" color="#CFA346"></uni-icons>
				</view>
				<text class="hz-rules-text">{{ $t('hispazoo.rule', { count: pickMax }) }}</text>
			</view>

			<view v-if="listedNumbers.length" class="hz-combo">
				<text class="hz-combo-count">{{ $t('hispazoo.comboCount', { count: combosTotal }) }}</text>
				<view ref="comboBox" :class="['hz-combo-box', { 'is-expanded': comboExpanded }]">
					<text v-for="(item, index) in visibleCombinations" :key="index" class="hz-chip">{{ item }}</text>
				</view>
				<view v-if="showComboToggle" class="hz-combo-toggle" @tap="toggleCombo">
					<text>{{ comboExpanded ? $t('hispazoo.showLess') : $t('hispazoo.showAll', { count: combosTotal }) }}</text>
					<uni-icons :type="comboExpanded ? 'top' : 'bottom'" size="14" color="#CFA346"></uni-icons>
				</view>
			</view>
			</view>

			<view class="hz-amount">
				<view class="hz-amount-row">
					<text class="hz-amount-label">{{ $t('hispazoo.perTicket') }}</text>
					<view class="hz-stepper">
						<view class="hz-step-btn" @tap="stepTicket(-1)"><text>−</text></view>
						<input
							class="hz-step-input"
							type="number"
							:value="ticketInput"
							@input="onTicketInput"
							@blur="commitTicket"
						/>
						<view class="hz-step-btn" @tap="stepTicket(1)"><text>+</text></view>
					</view>
				</view>
				<view class="hz-prize-line">
					<text>{{ $t('hispazoo.winUpTo') }}</text>
					<text class="hz-prize-num">${{ formatMoney(selectedPrize) }}</text>
				</view>
			</view>
			<text class="hz-note">{{ $t('hispazoo.disclaimer') }}</text>
			<view class="hz-spacer"></view>
			</view>
		</scroll-view>

		<view class="hz-bottom">
			<view class="hz-bottom-stats">
				<view class="hz-bottom-stat">
					<text class="hz-bottom-label">{{ $t('bet.mobileStep.balance') }}</text>
					<text class="hz-bottom-num">{{ balanceText }}</text>
				</view>
				<view class="hz-bottom-sep"></view>
				<view class="hz-bottom-stat">
					<text class="hz-bottom-label">{{ $t('bet.mobileStep.amount') }}</text>
					<text class="hz-bottom-num is-amount">{{ formatMoney(stakeAmount) }}</text>
				</view>
			</view>
			<view :class="['hz-play', { 'is-ready': canPlay, 'is-busy': betting }]" @tap="play">
				<text>{{ $t('bet.mobileStep.play') }}</text>
			</view>
		</view>

		<!-- 投注成功提示：2s 后自动消失，底部进度条同步走完 -->
		<bet-success-toast ref="betSuccessToast" />
	</view>
</template>

<script>
	import { getChispazoConfig, getChispazoSessions, placeChispazoBet, queryChispazoCountdown } from '@/api/chispazo.js'
	import {
		getChispazoSessionCache,
		hasChispazoSessionCache,
		isChispazoSessionCacheStale,
		normalizeChispazoSessionList,
		setChispazoSessionCache
	} from '@/store/chispazo-session-cache.js'
	import PlayPageHeader from '@/components/play-page-header/play-page-header.vue'
	// 投注成功提示:与 TRIS 投注页共用同一组件(同一套深灰卡片 + 左侧金条 + 倒计时进度条)
	import BetSuccessToast from '@/components/bet-success-toast/bet-success-toast.vue'
	import { refreshGlobalUserInfo, subscribeGlobalState } from '@/store/global-state.js'
	import { attachPcHScroll } from '@/utils/pc-hscroll.js'
	import {
		CHISPAZO_NUMBER_MAX,
		chispazoCombinationCount,
		chispazoCombinations
	} from '@/utils/chispazo-combos.js'

	const NUMBER_MAX = CHISPAZO_NUMBER_MAX
	// 一注最多选多少个号码（超了直接点不动，并提示）
	const NUMBER_PICK_MAX = 15
	// 收起态展示的组合条数（3 列 × 4 行）
	const COMBO_PREVIEW = 12
	// 组合列表渲染上限：再多 DOM 会卡，超出部分用组合公式计数，不影响注数
	const COMBO_LIST_MAX = 1000

	function toCents(value) {
		const num = Number(value)
		if (!Number.isFinite(num)) return 0
		return Math.round(num * 100)
	}

	function isUnitMultiple(amount, unit) {
		const unitCents = toCents(unit)
		const amountCents = toCents(amount)
		return unitCents > 0 && amountCents >= unitCents && amountCents % unitCents === 0
	}

	function moneyText(value) {
		const cents = toCents(value)
		if (cents <= 0) return ''
		const whole = Math.floor(cents / 100)
		const rest = cents % 100
		return rest ? `${whole}.${String(rest).padStart(2, '0')}` : String(whole)
	}

	function clockText(value) {
		const text = String(value || '')
		const parts = text.split(':')
		if (parts.length < 2) return text
		return `${parts[0]}:${parts[1]}`
	}

	// iOS 不认 "2026-11-23 19:00:00" 这种带连字符的格式，先按标准 ISO 试，
	// 不行再换成 "/" 分隔（两种写法在各自支持的平台上都按同一坐标系解析）
	function parseLocalTimestamp(text) {
		const raw = String(text || '').trim()
		if (!raw) return 0
		let ts = Date.parse(raw)
		if (!Number.isFinite(ts)) ts = Date.parse(raw.replace(/-/g, '/'))
		return Number.isFinite(ts) ? ts : 0
	}

	// 设备本地日期 yyyy-MM-dd：服务器时间没到之前，先用它挡住「昨天及更早」的场次
	function formatLocalDate(date) {
		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		return `${year}-${month}-${day}`
	}

	/**
	 * 场次截止（开奖）时间戳，单位 ms；拿不到返回 0（未知，不参与过滤，避免误删）
	 *
	 * 只用「服务器墙上时间」这一套坐标：
	 *   - drawTime / sessionDate 都是不带时区的字符串，按设备本地时区解析
	 *   - 页面再用 /chispazo/countdown 的 nowTime（同样不带时区）求偏移校准，
	 *     两个字符串用同一个解析器，时区偏移相减后抵消，剩余时长是准的
	 * 因此即使手机时区不是服务器所在时区，截止判断也不会偏。
	 * 带时区标记（Z / +08:00）的时间串刻意不用：会和上面这套坐标系混在一起。
	 */
	function resolveSessionDeadline(item, dateText) {
		const rawDatetime = String(item.drawDatetime || '').trim()
		const hasZone = /[Zz]$|[+-]\d{2}:?\d{2}$/.test(rawDatetime)
		if (rawDatetime && !hasZone) {
			const ts = parseLocalTimestamp(rawDatetime)
			if (ts) return ts
		}
		const date = dateText || (item.sessionDate ? String(item.sessionDate).slice(0, 10) : '')
		const time = String(item.drawTime || '').trim()
		if (date && time) {
			const ts = parseLocalTimestamp(`${date} ${time}`)
			if (ts) return ts
		}
		return 0
	}

	// 兼容层 <input> 是原生元素：uni 的 event.detail.value 不存在，
	// 优先 detail（真机 uni 环境有），否则读 target.value（H5 原生 InputEvent）
	function readNativeInputValue(event) {
		if (event && event.detail && event.detail.value != null) return String(event.detail.value)
		if (event && event.target && event.target.value != null) return String(event.target.value)
		return ''
	}

	export default {
		name: 'Hispazoo',
		components: { PlayPageHeader, BetSuccessToast },
		data() {
			return {
				numbers: Array.from({ length: NUMBER_MAX }, (_, index) => index + 1),
				// 号码选择上限（模板里显示「已选 x/15」）
				pickMax: NUMBER_PICK_MAX,
				selected: [],
				selectedHits: 1,
				comboExpanded: false,
				drawIssue: '',
				drawWhen: '',
				maxWin: 0,
				ticketUnit: 0,
				ticketAmount: 0,
				ticketInput: '',
				configActive: false,
				sessions: [],
				selectedSessionKeys: [],
				betting: false,
				payouts: [],
				userInfo: null
			}
		},
		computed: {
			// 奖金表按票面单位（ticketUnit）固定报价，不随每注金额变化；
			// 「最高可赢」单独按 当前每注金额 / 票面单位 线性缩放
			payoutRatio() {
				const unit = Number(this.ticketUnit) || 0
				const amount = Number(this.ticketAmount) || 0
				return unit > 0 && amount > 0 ? amount / unit : 1
			},
			selectedPayout() {
				return this.payouts.find((row) => row.hits === this.selectedHits) || this.payouts[0]
			},
			canPlay() {
				return this.combosTotal > 0 && this.configActive && this.pickedSessions.length > 0 && !this.betting
			},
			pickedSessions() {
				return this.sessions.filter((item) => item.open && item.batchNo && this.selectedSessionKeys.indexOf(item.key) !== -1)
			},
			stakeAmount() {
				return Number(this.ticketAmount || 0) * this.combosTotal * Math.max(this.pickedSessions.length, 0)
			},
			combosTotal() {
				if (!this.selected.length) return 0
				if (this.selectedHits <= 1) return this.selected.length
				return chispazoCombinationCount(this.selected.length, this.selectedHits)
			},
			listedNumbers() {
				const values = this.selected.slice().sort((a, b) => a - b)
				if (!values.length) return []
				if (this.selectedHits <= 1) return values.map((value) => String(value))
				return chispazoCombinations(values, this.selectedHits, COMBO_LIST_MAX)
			},
			visibleCombinations() {
				return this.comboExpanded ? this.listedNumbers : this.listedNumbers.slice(0, COMBO_PREVIEW)
			},
			showComboToggle() {
				return this.combosTotal > COMBO_PREVIEW
			},
			summaryText() {
				if (!this.selected.length) return this.$t('hispazoo.selectedEmpty')
				return this.$t('hispazoo.pickSummary', {
					count: this.selected.length,
					bets: this.combosTotal
				})
			},
			headerSubtitle() {
				return this.$t('hispazoo.when', { when: this.drawWhen || '' }).replace(/\s*·\s*$/, '')
			},
			selectedPrize() {
				const row = this.selectedPayout
				const base = row ? Number(row.amount) || 0 : Number(this.maxWin) || 0
				return base * this.payoutRatio
			},
			balanceText() {
				const raw = this.userInfo ? this.userInfo.money : 0
				const amount = Number(String(raw == null ? 0 : raw).replace(/,/g, ''))
				return this.formatMoney(Number.isFinite(amount) ? amount : 0)
			}
		},
		created() {
			// null = 还没拿到服务器时间；为 null 时不按绝对时间过滤，避免设备时区不同导致误删
			this._serverOffsetMs = null
			this._serverTodayText = ''
			this._deviceTodayText = formatLocalDate(new Date())
			this._unsubGlobalState = subscribeGlobalState((state) => {
				this.userInfo = state.userInfo || null
			})
			this.loadChispazo()
			// 每 1s 检查一次：场次到点立刻从列表摘掉并自动切下一场（同 TRIS 的倒计时归零处理）
			this.startSessionTicker()
			// 后台标签页里 setInterval 会被浏览器降频，回到前台立刻补剪一次
			if (typeof document !== 'undefined' && document.addEventListener) {
				this._onVisibilityChange = () => {
					if (document.visibilityState === 'visible') this.pruneExpiredSessions()
				}
				document.addEventListener('visibilitychange', this._onVisibilityChange)
			}
		},
		mounted() {
			this._unbindSessionHScroll = attachPcHScroll(this, '.hz-session-scroll')
		},
		beforeUnmount() {
			this.stopSessionTicker()
			if (this._onVisibilityChange && typeof document !== 'undefined') {
				document.removeEventListener('visibilitychange', this._onVisibilityChange)
				this._onVisibilityChange = null
			}
			if (this._unbindSessionHScroll) this._unbindSessionHScroll()
			if (this._unsubGlobalState) this._unsubGlobalState()
		},
		methods: {
			formatMoney(value) {
				const num = Number(value)
				if (!Number.isFinite(num)) return '0'
				return num.toLocaleString('en-US', {
					minimumFractionDigits: 0,
					maximumFractionDigits: 2
				})
			},
			isSelected(number) {
				return this.selected.indexOf(number) !== -1
			},
			toggleNumber(number) {
				const index = this.selected.indexOf(number)
				if (index !== -1) {
					this.selected.splice(index, 1)
					return
				}
				// 上限 15 个：再点不选中，给一次提示（避免玩家以为点了没反应）
				if (this.selected.length >= NUMBER_PICK_MAX) {
					uni.showToast({
						title: this.$t('hispazoo.full', { count: NUMBER_PICK_MAX }),
						icon: 'none'
					})
					return
				}
				this.selected.push(number)
			},
			selectHits(hits) {
				this.selectedHits = hits
			},
			clearSelection() {
				this.selected = []
				this.comboExpanded = false
			},
			toggleCombo() {
				this.comboExpanded = !this.comboExpanded
				// 收起时内容骤减，容器里残留的 scrollTop 会让盒子渲染成一片空白（iOS 触摸滚动尤其明显），归零
				this.$nextTick(() => {
					const ref = this.$refs.comboBox
					const el = ref && ref.$el ? ref.$el : ref
					if (el && el.scrollTop) el.scrollTop = 0
				})
			},
			pickRandom() {
				const pool = this.numbers.slice()
				// 随机也不超过 15 个上限
				const limit = Math.min(pool.length, NUMBER_PICK_MAX)
				const count = 1 + Math.floor(Math.random() * limit)
				const next = []
				while (next.length < count) {
					const index = Math.floor(Math.random() * pool.length)
					next.push(pool.splice(index, 1)[0])
				}
				this.selected = next
			},
			showRule() {
				uni.showToast({ title: this.$t('hispazoo.rule', { count: NUMBER_PICK_MAX }), icon: 'none' })
			},
			loadChispazo() {
				const cached = getChispazoSessionCache()
				const hasCache = hasChispazoSessionCache()
				// 缓存先上屏：里面若混着已截止的场次，applySessions 会按绝对截止时间剔掉
				if (hasCache && cached && cached.length) this.applySessions(cached)

				const needSessions = !hasCache || !cached || !cached.length || isChispazoSessionCacheStale()
				Promise.all([
					getChispazoConfig().catch(() => null),
					needSessions ? getChispazoSessions().catch(() => null) : Promise.resolve(null),
					// 只为拿服务器当前时间做校准：手机时区/时钟不准时，截止判断也不会偏
					queryChispazoCountdown().catch(() => null)
				]).then(([config, sessionRows, countdown]) => {
					this.syncServerClock(countdown)
					if (config) this.applyConfig(config)
					if (sessionRows) {
						setChispazoSessionCache(sessionRows)
						this.applySessions(sessionRows)
					} else {
						// 没拉到新数据：用校准后的时间再剪一次缓存里的过期场次
						// （进页面时缓存已先上屏，这一步是「不弹提示」的补剪）
						this.pruneExpiredSessions(true)
					}
				})
			},
			applyConfig(payload) {
				const config = payload && payload.config
				this.configActive = !!(config && Number(config.active) === 1)
				const min = Number(config && config.numberMin) || 1
				const max = Number(config && config.numberMax) || NUMBER_MAX
				this.numbers = Array.from({ length: Math.max(0, max - min + 1) }, (_, index) => min + index)
				this.selected = this.selected.filter((number) => number >= min && number <= max)
				const unit = Number(config && config.ticketAmount) || 0
				this.ticketUnit = unit
				if (!isUnitMultiple(this.ticketAmount, unit)) {
					this.ticketAmount = unit
					this.ticketInput = moneyText(unit)
				}
				const pickCount = Number(config && config.pickCount) || 5
				const prizes = Array.isArray(payload && payload.prizes) ? payload.prizes : []
				const payouts = prizes
					.filter((item) => Number(item && item.active) === 1 && Number(item.playCount) > 0 && Number(item.playCount) <= pickCount)
					.map((item) => ({
						hits: Number(item.playCount),
						amount: Number(item.prizeAmount) || 0
					}))
					.sort((a, b) => a.hits - b.hits)
				this.payouts = payouts
				if (payouts.length) {
					if (!payouts.some((item) => item.hits === this.selectedHits)) {
						this.selectedHits = payouts[0].hits
					}
					this.maxWin = payouts.reduce((maxPrize, item) => Math.max(maxPrize, item.amount), 0)
				} else {
					this.maxWin = 0
				}
			},
			/**
			 * 场次列表：把截止时间换算成绝对时间戳，已截止的直接剔出列表
			 * （后端「开放场次」接口有延迟，不能只信 open 标记）
			 */
			applySessions(sessionRows) {
				const rows = normalizeChispazoSessionList(sessionRows)
				const now = this.nowMs()
				this.sessions = rows
					.filter((item) => item && item.batchNo)
					.map((item) => {
						const dateText = item.sessionDate ? String(item.sessionDate).slice(0, 10) : ''
						const batchNo = String(item.batchNo)
						const deadlineMs = resolveSessionDeadline(item, dateText)
						return {
							batchNo,
							sessionDate: dateText,
							sessionNo: Number(item.sessionNo) || 0,
							sessionCode: item.sessionCode || '',
							deadlineMs,
							// 截止时间已知且已过 → 不可投
							open: !this.isSessionExpired(dateText, deadlineMs, now),
							key: batchNo,
							dateLabel: dateText.length >= 10 ? dateText.slice(5) : dateText,
							nameLabel: item.sessionName || '',
							drawTimeText: clockText(item.drawTime)
						}
					})
					.filter((item) => item.open)

				const openKeys = this.sessions.map((item) => item.key)
				const kept = this.selectedSessionKeys.filter((key) => openKeys.indexOf(key) !== -1)
				this.selectedSessionKeys = kept.length ? kept : (openKeys[0] ? [openKeys[0]] : [])
				this.syncHero()
			},
			/** 当前时间 = 本机时钟 + 服务器偏移（进页面时用 /chispazo/countdown 校准一次） */
			nowMs() {
				return Date.now() + (this._serverOffsetMs || 0)
			},
			/**
			 * 场次是否已截止
			 * - 日期早于服务器「今天」→ 一定截止（纯字符串比较，不受设备时区影响）
			 * - 已用服务器时间校准过，且截止时刻已过 → 截止
			 * - 未校准（countdown 拉失败）→ 不按时刻判断，宁可显示也不误删
			 */
			isSessionExpired(dateText, deadlineMs, now) {
				const todayText = this._serverTodayText || this._deviceTodayText || ''
				if (todayText && dateText && dateText < todayText) return true
				if (this._serverOffsetMs == null) return false
				return !!deadlineMs && deadlineMs <= now
			},
			syncServerClock(countdown) {
				if (!countdown) return
				const nowText = String(countdown.nowTime || '').trim()
				// 只有「不带时区」的服务器时间才能和场次的 drawTime 同一坐标系；
				// 带 Z / +08:00 的串会让两套时间轴错位，这种情况下只取日期、不做时刻校准
				const hasZone = /[Zz]$|[+-]\d{2}:?\d{2}$/.test(nowText)
				if (!hasZone) {
					const ts = parseLocalTimestamp(nowText)
					if (ts) this._serverOffsetMs = ts - Date.now()
				}
				if (nowText.length >= 10) this._serverTodayText = nowText.slice(0, 10)
			},
			startSessionTicker() {
				this.stopSessionTicker()
				this._sessionTicker = setInterval(() => this.pruneExpiredSessions(), 1000)
			},
			stopSessionTicker() {
				if (!this._sessionTicker) return
				clearInterval(this._sessionTicker)
				this._sessionTicker = null
			},
			/** 到点的场次立刻下架；选中的那场被下架时切到下一场并静默补拉 */
			pruneExpiredSessions(silent = false) {
				if (!this.sessions.length) return
				const now = this.nowMs()
				const alive = this.sessions.filter(
					(item) => !this.isSessionExpired(item.sessionDate, item.deadlineMs, now)
				)
				if (alive.length === this.sessions.length) return

				const expiredSelected = this.selectedSessionKeys.some(
					(key) => !alive.some((item) => item.key === key)
				)
				this.sessions = alive
				const openKeys = alive.map((item) => item.key)
				const kept = this.selectedSessionKeys.filter((key) => openKeys.indexOf(key) !== -1)
				this.selectedSessionKeys = kept.length ? kept : (openKeys[0] ? [openKeys[0]] : [])
				this.syncHero()

				if (expiredSelected) {
					if (!silent) uni.showToast({ title: this.$t('bet.sessionClosed'), icon: 'none' })
					this.refreshSessionsSilently()
				}
			},
			refreshSessionsSilently() {
				if (this._sessionsRefreshing) return
				this._sessionsRefreshing = true
				getChispazoSessions()
					.then((payload) => {
						setChispazoSessionCache(payload)
						this.applySessions(payload)
					})
					.catch(() => {})
					.finally(() => {
						this._sessionsRefreshing = false
					})
			},
			selectSession(session) {
				if (!session || !session.open || !session.batchNo) return
				const index = this.selectedSessionKeys.indexOf(session.key)
				if (index === -1) this.selectedSessionKeys.push(session.key)
				else this.selectedSessionKeys.splice(index, 1)
				this.syncHero()
			},
			syncHero() {
				const chosen = this.pickedSessions[0]
				if (!chosen) {
					this.drawIssue = ''
					this.drawWhen = ''
					return
				}
				this.drawIssue = chosen.batchNo
				this.drawWhen = [chosen.sessionDate ? chosen.sessionDate.slice(5) : '', chosen.drawTimeText].filter(Boolean).join(' ')
			},
			play() {
				if (this.betting) return
				if (!this.configActive) {
					uni.showToast({ title: this.$t('hispazoo.notOpen'), icon: 'none' })
					return
				}
				const chosen = this.pickedSessions
				if (!chosen.length) {
					uni.showToast({ title: this.$t('hispazoo.needSession'), icon: 'none' })
					return
				}
				if (!this.combosTotal) {
					uni.showToast({ title: this.$t('hispazoo.needPick'), icon: 'none' })
					return
				}
				this.commitTicket()
				const ticketAmount = Number(this.ticketAmount)
				if (!isUnitMultiple(ticketAmount, this.ticketUnit)) {
					uni.showToast({
						title: this.$t('hispazoo.ticketStep', { amount: this.formatMoney(this.ticketUnit) }),
						icon: 'none'
					})
					return
				}
				const numbers = Array.from(new Set(this.selected.map((number) => Number(number))))
					.filter((number) => Number.isFinite(number))
					.sort((a, b) => a - b)
				this.betting = true
				// 提示里的注数/金额必须在 clearSelection() 之前取，否则读到的是清空后的 0
				const betCount = this.combosTotal * Math.max(this.pickedSessions.length, 1)
				const betAmount = this.formatMoney(this.stakeAmount)
				placeChispazoBet({
					batchNos: chosen.map((item) => String(item.batchNo)),
					playCount: Number(this.selectedHits),
					ticketAmount,
					numbers
				}).then(() => {
					const summaryKey = betCount === 1 ? 'hispazoo.successSummaryOne' : 'hispazoo.successSummary'
					if (this.$refs.betSuccessToast) {
						this.$refs.betSuccessToast.show({
							title: this.$t('hispazoo.betOk'),
							detail: this.$t(summaryKey, { count: betCount, amount: betAmount })
						})
					}
					this.clearSelection()
					refreshGlobalUserInfo({ force: true }).catch(() => {})
				}).catch(() => {}).finally(() => {
					this.betting = false
				})
			},
			stepTicket(dir) {
				const unitCents = toCents(this.ticketUnit)
				if (unitCents <= 0 || this.betting) return
				const current = toCents(this.ticketAmount)
				const next = Math.max(unitCents, (current >= unitCents ? current : unitCents) + dir * unitCents)
				this.ticketAmount = next / 100
				this.ticketInput = moneyText(this.ticketAmount)
			},
			onTicketInput(event) {
				// 兼容层里这是原生 <input>：uni 的 event.detail.value 不存在（原生 InputEvent.detail 是 0），
				// 必须回退读 target.value，否则每敲一个字 ticketInput 都被置空、失焦兜底回单位金额
				const value = readNativeInputValue(event)
				this.ticketInput = value
			},
			commitTicket() {
				const unitCents = toCents(this.ticketUnit)
				if (unitCents <= 0) return
				const raw = Number(String(this.ticketInput || '').replace(/,/g, ''))
				let cents = toCents(raw)
				if (!isUnitMultiple(cents / 100, this.ticketUnit)) {
					const multiple = Math.max(1, Math.round(cents / unitCents) || 1)
					cents = multiple * unitCents
				}
				this.ticketAmount = cents / 100
				this.ticketInput = moneyText(this.ticketAmount)
			},
			goRecords() {
				uni.navigateTo({ url: '/bet-records?kind=chispazo' })
			},
			// 看开奖历史：独立历史页，直接落在 CHISPAZO 页签
			goDrawHistory() {
				uni.navigateTo({ url: '/results-history?kind=chispazo' })
			},
			openOfficialResults() {
				const url = 'https://www.loterianacional.gob.mx/Chispazo/Resultados'
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
					return
				}
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
				}
			},
			goBack() {
				uni.navigateBack({ delta: 1 })
			}
		}
	}
</script>

<style scoped>
	.hz-page {
		position: relative;
		height: 100%;
		overflow: hidden;
		background: #09090b;
		color: #8E8E93;
	}

	.hz-bg {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(ellipse at 50% 0%, rgba(207, 163, 70, 0.18), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(207, 163, 70, 0.08), transparent 36%);
		pointer-events: none;
	}

	.hz-header {
		position: absolute;
		z-index: 3;
		left: 0;
		right: 0;
		top: 0;
		display: flex;
		align-items: center;
		gap: 16rpx;
		box-sizing: border-box;
		height: calc(108rpx + env(safe-area-inset-top));
		padding: calc(18rpx + env(safe-area-inset-top)) 28rpx 12rpx;
	}

	.hz-back {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(207, 163, 70, 0.45);
		border-radius: 50%;
		background: rgba(12, 12, 12, 0.72);
	}

	.hz-header-title {
		color: #CFA346;
		font-size: 34rpx;
		font-weight: 900;
		letter-spacing: 1rpx;
	}

	.hz-scroll {
		position: absolute;
		z-index: 1;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		box-sizing: border-box;
	}

	.hz-content {
		box-sizing: border-box;
		padding: calc(148rpx + env(safe-area-inset-top)) 18rpx 0;
	}

	.hz-editor,
	.hz-amount {
		box-sizing: border-box;
		margin-top: 16rpx;
		border: 1px solid rgba(212, 175, 115, 0.22);
		border-radius: 16rpx;
		background-color: #131315;
		background-image: radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%);
		background-clip: padding-box;
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 8rpx 24rpx rgba(0, 0, 0, 0.35);
		overflow: visible;
	}

	/* 原来靠 12px 图片边框做内缩，改细边后把等量留白并入 padding */
	.hz-editor {
		padding: 32rpx 36rpx 40rpx;
	}

	.hz-amount {
		padding: 32rpx 40rpx 36rpx;
	}

	.hz-amount-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		min-height: 92rpx;
	}

	.hz-amount-label,
	.hz-prize-line {
		color: rgba(142, 142, 147, 0.82);
		font-size: 24rpx;
		font-weight: 700;
	}

	.hz-stepper {
		display: grid;
		grid-template-columns: 58rpx 124rpx 58rpx;
		align-items: center;
		gap: 10rpx;
	}

	.hz-step-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 58rpx;
		height: 58rpx;
		border-radius: 50%;
		background: #B5892E;
	}

	.hz-step-btn text {
		color: #111111;
		font-size: 32rpx;
		font-weight: 800;
		line-height: 1;
	}

	.hz-step-input,
	.hz-step-input:focus,
	.hz-stepper :deep(.uni-input-wrapper),
	.hz-stepper :deep(.uni-input-input),
	.hz-stepper :deep(.uni-input-input:focus) {
		width: 100%;
		height: 58rpx;
		padding: 0;
		border: none;
		border-radius: 0;
		outline: none;
		box-shadow: none;
		background: transparent;
		color: #CFA346;
		font-size: 31rpx;
		font-weight: 800;
		text-align: center;
		-webkit-appearance: none;
		appearance: none;
	}

	.hz-step-input::-webkit-outer-spin-button,
	.hz-step-input::-webkit-inner-spin-button {
		appearance: none;
		margin: 0;
	}

	.hz-prize-line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 8rpx 4rpx 6rpx;
		border-top: 1px solid rgba(207, 163, 70, 0.16);
	}

	.hz-prize-num {
		color: #F2F2F7;
		font-size: 28rpx;
		font-weight: 900;
	}

	.hz-spacer {
		height: calc(150rpx + env(safe-area-inset-bottom));
	}

	.hz-hero {
		margin-bottom: 22rpx;
		padding: 24rpx 26rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(207, 163, 70, 0.35);
		border-radius: 24rpx;
		background:
			radial-gradient(ellipse at 88% -20%, rgba(207, 163, 70, 0.22), transparent 55%),
			rgba(14, 12, 6, 0.72);
	}

	.hz-hero-top {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.hz-hero-issue {
		flex: 1;
		min-width: 0;
		color: rgba(142, 142, 147, 0.9);
		font-size: 26rpx;
		font-weight: 800;
		letter-spacing: 2rpx;
		line-height: 1.2;
	}

	.hz-hero-win {
		display: block;
		margin-top: 16rpx;
		color: rgba(142, 142, 147, 0.62);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.hz-hero-amount {
		display: block;
		margin-top: 4rpx;
		background: linear-gradient(180deg, #cfa346 8%, #CFA346 46%, #cfa346 100%);
		-webkit-background-clip: text;
		background-clip: text;
		-webkit-text-fill-color: transparent;
		font-size: 64rpx;
		font-weight: 900;
		line-height: 1.1;
		letter-spacing: 1rpx;
		font-variant-numeric: tabular-nums;
	}

	.hz-hero-sub {
		display: block;
		margin-top: 10rpx;
		color: rgba(142, 142, 147, 0.55);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	.hz-official {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin: 0 0 16rpx;
		padding: 16rpx 18rpx;
		border: 1px solid rgba(207, 163, 70, 0.45);
		background: rgba(10, 10, 10, 0.72);
	}

	.hz-official-text {
		min-width: 0;
		color: #CFA346;
		font-size: 26rpx;
		font-weight: 800;
	}

	.hz-official-go {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		gap: 2rpx;
		height: 48rpx;
		padding: 0 10rpx 0 18rpx;
		border: 1rpx solid rgba(207, 163, 70, 0.7);
		border-radius: 999rpx;
		background: rgba(207, 163, 70, 0.12);
	}

	.hz-official-go text {
		color: #CFA346;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1;
	}

	.hz-session-strip {
		width: 100%;
		max-width: 100%;
		min-width: 0;
		margin: 0 0 18rpx;
		padding-top: 8rpx;
		overflow: hidden;
		border-bottom: 1rpx solid rgba(207, 163, 70, 0.12);
	}

	.hz-session-title-line {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 16rpx;
		padding: 0 44rpx 8rpx;
	}

	.hz-session-line {
		flex: 1;
		height: 1rpx;
		background: rgba(207, 163, 70, 0.22);
	}

	.hz-session-title {
		color: #8E8E93;
		font-size: 27rpx;
		font-weight: 700;
		white-space: nowrap;
	}

	.hz-session-scroll {
		display: block;
		width: 100%;
		max-width: 100%;
		min-width: 0;
		overflow-x: auto !important;
		overflow-y: hidden !important;
		touch-action: pan-x;
		white-space: nowrap;
	}

	.hz-session-scroll :deep(.uni-scroll-view-content) {
		width: max-content !important;
		min-width: 100%;
	}

	.hz-session-tabs {
		display: flex;
		flex-wrap: nowrap;
		align-items: center;
		width: max-content;
		min-width: 100%;
		padding: 4rpx 16rpx 10rpx;
	}

	.hz-session-tab {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 140rpx;
		box-sizing: border-box;
		padding: 12rpx 10rpx;
		gap: 3rpx;
		margin: 6rpx 4rpx;
		border-radius: 10rpx;
		background: rgba(10, 10, 10, 0.72);
		border: 1rpx solid rgba(207, 163, 70, 0.45);
		flex-shrink: 0;
		overflow: hidden;
	}

	.hz-session-tab.is-on {
		box-shadow: 0 8rpx 18rpx rgba(207, 163, 70, 0.22);
		background: #cfa346;
		border-color: #CFA346;
	}

	.hz-session-check {
		position: absolute;
		top: 0;
		right: 0;
		width: 30rpx;
		height: 30rpx;
		border-radius: 0 10rpx 0 18rpx;
		background: #111111;
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 2;
	}

	.hz-tab-date,
	.hz-tab-time,
	.hz-tab-name,
	.hz-tab-sub {
		width: 100%;
		text-align: center;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.hz-tab-date {
		color: rgba(207, 163, 70, 0.72);
		font-size: 19rpx;
		font-weight: 600;
		line-height: 1.2;
	}

	.hz-tab-time {
		color: #CFA346;
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.hz-tab-name {
		color: rgba(207, 163, 70, 0.86);
		font-size: 18rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.hz-tab-sub {
		color: rgba(207, 163, 70, 0.62);
		font-size: 16rpx;
		font-weight: 600;
	}

	.hz-session-tab.is-on .hz-tab-date,
	.hz-session-tab.is-on .hz-tab-time,
	.hz-session-tab.is-on .hz-tab-name,
	.hz-session-tab.is-on .hz-tab-sub {
		color: #111111;
	}

	.hz-session-arrow {
		display: flex;
		align-items: center;
		padding: 0 8rpx;
	}

	.hz-rtp {
		flex: none;
		padding: 6rpx 14rpx;
		border-radius: 999rpx;
		background: linear-gradient(180deg, #cfa346 0%, #cfa346 100%);
		color: #111111;
		font-size: 20rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.hz-section-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-bottom: 8rpx;
	}

	.hz-section-title {
		color: #CFA346;
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	/* 已选数量 / 上限，靠右显示，让玩家一眼知道还能选几个 */
	.hz-pick-count {
		margin-left: auto;
		margin-right: 4rpx;
		font-size: 22rpx;
		font-weight: 700;
		letter-spacing: 0.5rpx;
		font-variant-numeric: tabular-nums;
		color: rgba(207, 163, 70, 0.55);
	}

	.hz-info {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36rpx;
		height: 36rpx;
	}

	.hz-summary {
		display: block;
		margin-bottom: 16rpx;
		color: rgba(142, 142, 147, 0.6);
		font-size: 21rpx;
		font-weight: 600;
		line-height: 1.3;
	}

	.hz-rules {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-top: 20rpx;
		padding: 20rpx 22rpx;
		box-sizing: border-box;
		/* 1px 而非 1rpx：0.5px 细线在部分设备上会被亚像素取整丢弃（下边框消失） */
		border: 1px solid rgba(207, 163, 70, 0.22);
		border-radius: 18rpx;
		background: rgba(12, 12, 12, 0.45);
	}

	.hz-rules-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 40rpx;
		height: 40rpx;
		border: 1rpx solid rgba(207, 163, 70, 0.4);
		border-radius: 50%;
	}

	.hz-rules-text {
		flex: 1;
		min-width: 0;
		color: rgba(142, 142, 147, 0.72);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.5;
	}

	.hz-combo {
		margin-top: 18rpx;
	}

	.hz-combo-count {
		display: block;
		margin-bottom: 10rpx;
		color: #CFA346;
		font-size: 24rpx;
		font-weight: 800;
		line-height: 1.3;
	}

	.hz-combo-box {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12rpx;
		margin-top: 0;
		padding: 16rpx;
		overflow-x: hidden;
		overflow-y: auto;
		box-sizing: border-box;
		border: 1rpx solid rgba(207, 163, 70, 0.28);
		border-radius: 20rpx;
		background: rgba(12, 12, 12, 0.55);
		-webkit-overflow-scrolling: touch;
	}

	/* 展开态给个滚动上限，避免超长列表把页面撑爆（渲染侧另有 1000 条封顶） */
	.hz-combo-box.is-expanded {
		max-height: 640rpx;
	}

	.hz-combo-toggle {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		margin-top: 14rpx;
		padding: 16rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(207, 163, 70, 0.4);
		border-radius: 999rpx;
		background: rgba(12, 12, 12, 0.55);
		color: #CFA346;
		font-size: 24rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.hz-chip {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		padding: 10rpx 8rpx;
		border: 1rpx solid rgba(207, 163, 70, 0.45);
		border-radius: 999rpx;
		color: #CFA346;
		font-size: 21rpx;
		font-weight: 800;
		line-height: 1.2;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.hz-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 14rpx;
	}

	.hz-cell {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: calc((100% - 84rpx) / 7);
		aspect-ratio: 1 / 1;
		box-sizing: border-box;
		border: 2rpx solid rgba(207, 163, 70, 0.55);
		border-radius: 18rpx;
		background: rgba(20, 16, 8, 0.92);
	}

	.hz-cell.is-on {
		border-color: #CFA346;
		background: #cfa346;
		box-shadow: 0 8rpx 18rpx rgba(201, 150, 46, 0.28);
	}

	.hz-cell-num {
		color: #CFA346;
		font-size: 34rpx;
		font-weight: 800;
		line-height: 1;
	}

	.hz-cell.is-on .hz-cell-num {
		color: #111111;
	}

	.hz-cell-check {
		position: absolute;
		top: 4rpx;
		right: 6rpx;
		color: #111111;
		font-size: 16rpx;
		font-weight: 900;
		line-height: 1;
	}

	.hz-tools {
		display: flex;
		gap: 16rpx;
		margin-top: 26rpx;
	}

	.hz-tool {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		height: 82rpx;
		border-radius: 18rpx;
		font-size: 26rpx;
		font-weight: 800;
	}

	.hz-tool-ghost {
		flex: 0.9;
		border: 2rpx solid rgba(207, 163, 70, 0.5);
		background: rgba(12, 12, 12, 0.55);
		color: #CFA346;
	}

	.hz-tool-solid {
		flex: 1.1;
		border: 1rpx solid #CFA346;
		background: linear-gradient(180deg, #cfa346 0%, #cfa346 42%, #cfa346 100%);
		color: #111111;
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.45);
	}

	.hz-payout {
		display: flex;
		gap: 10rpx;
		margin-bottom: 22rpx;
	}

	.hz-payout-card {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-width: 0;
		min-height: 104rpx;
		padding: 12rpx 4rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(207, 163, 70, 0.35);
		border-radius: 16rpx;
		background: rgba(12, 12, 12, 0.55);
	}

	.hz-payout-card.is-on {
		border-color: #CFA346;
		background: #cfa346;
	}

	.hz-hit {
		color: rgba(142, 142, 147, 0.88);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.1;
	}

	.hz-payout-card.is-on .hz-hit,
	.hz-payout-card.is-on .hz-pay {
		color: #111111;
	}

	.hz-pay {
		color: #CFA346;
		font-size: 19rpx;
		font-weight: 800;
		line-height: 1.1;
		white-space: nowrap;
	}

	.hz-stake {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-bottom: 14rpx;
	}

	.hz-stake-label {
		flex-shrink: 0;
		color: #CFA346;
		font-size: 24rpx;
		font-weight: 800;
	}

	.hz-stake-box {
		display: flex;
		align-items: center;
		height: 72rpx;
		border: 1rpx solid rgba(207, 163, 70, 0.55);
		border-radius: 12rpx;
		background: #09090b;
		overflow: hidden;
	}

	.hz-stake-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 72rpx;
		height: 72rpx;
		color: #CFA346;
		font-size: 36rpx;
		font-weight: 700;
		line-height: 1;
	}

	.hz-stake-input {
		width: 160rpx;
		height: 72rpx;
		border: 0;
		background: transparent;
		color: #ffffff;
		font-size: 28rpx;
		font-weight: 900;
		text-align: center;
		appearance: textfield;
	}

	.hz-stake-input::-webkit-outer-spin-button,
	.hz-stake-input::-webkit-inner-spin-button {
		appearance: none;
		margin: 0;
	}

	.hz-bottom {
		position: absolute;
		z-index: 3;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		align-items: stretch;
		gap: 16rpx;
		box-sizing: border-box;
		padding: 16rpx 20rpx calc(env(safe-area-inset-bottom) + 16rpx);
		background: #09090b;
		border-top: 1rpx solid rgba(207, 163, 70, 0.28);
	}

	.hz-bottom-stats {
		display: flex;
		align-items: center;
		flex: 1;
		min-width: 0;
		padding: 12rpx 22rpx;
		border: 1rpx solid rgba(207, 163, 70, 0.28);
		border-radius: 16rpx;
		background: rgba(18, 14, 8, 0.96);
	}

	.hz-bottom-stat {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
	}

	.hz-bottom-sep {
		width: 1rpx;
		height: 46rpx;
		margin: 0 12rpx;
		background: rgba(207, 163, 70, 0.28);
	}

	.hz-bottom-label {
		color: rgba(207, 163, 70, 0.72);
		font-size: 20rpx;
		font-weight: 700;
	}

	.hz-bottom-num {
		color: #CFA346;
		font-size: 30rpx;
		font-weight: 800;
		line-height: 1.15;
	}

	.hz-bottom-num.is-amount {
		color: #F2F2F7;
	}

	.hz-play {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 200rpx;
		border-radius: 16rpx;
		border: 1rpx solid rgba(207, 163, 70, 0.28);
		background: linear-gradient(180deg, rgba(240, 210, 122, 0.22), rgba(184, 146, 43, 0.16));
		color: rgba(207, 163, 70, 0.55);
		font-size: 32rpx;
		font-weight: 900;
	}

	.hz-play.is-ready {
		border: 0;
		background: linear-gradient(180deg, #cfa346 0%, #B5892E 52%, #cfa346 100%);
		color: #111111;
		box-shadow: 0 8rpx 20rpx rgba(207, 163, 70, 0.22);
	}

	.hz-play.is-busy {
		opacity: 0.6;
	}

	.hz-note {
		display: block;
		margin-top: 12rpx;
		color: rgba(142, 142, 147, 0.45);
		font-size: 20rpx;
		line-height: 1.4;
		text-align: center;
	}

	/* ══════════════════════════════════════════════════════════════════
	   玩法页皮肤层（按 tris-bet.html 参考稿，与 TRIS 页同一套）
	     · 页底 #09090B，卡面 #121215 平色，无投影
	     · 描边两级：白 12%（控件）/ 白 6%（卡与分隔）
	     · 金色只有 #CFA346，选中态＝实心金 + #111 字
	     · 文字：#F2F2F7 主 / #8E8E93 次 / #636366 最弱
	   放在样式块最后，同特异性下后写覆盖先写。
	   ══════════════════════════════════════════════════════════════════ */
	.hz-page {
		--hz-card-grad: #121215;
		--hz-ctl: #09090B;
		--hz-soft: rgba(255, 255, 255, 0.04);
		--hz-line: rgba(255, 255, 255, 0.06);
		--hz-line-strong: rgba(255, 255, 255, 0.12);
		--hz-ball-line: rgba(255, 255, 255, 0.14);
		--hz-gold-soft: rgba(207, 163, 70, 0.12);
		--hz-gold-line: rgba(207, 163, 70, 0.35);
		--hz-tx: #F2F2F7;
		--hz-body: #8E8E93;
		--hz-sub: #8E8E93;
		--hz-dim: #636366;
		--hz-gold: #CFA346;
		--hz-gold-deep: #B5892E;
		--hz-on-gold: #111111;
		--hz-ico: #CFA346;
		--hz-cta: linear-gradient(135deg, #DFB654 0%, #B5892E 100%);
		background: #09090B;
		color: var(--hz-body);
	}

	/* 参考稿没有页面顶光，背景层直接清空 */
	.hz-bg {
		background: none;
	}

	/* ── 分组标题 ── */
	.hz-section-title {
		color: var(--hz-tx);
		font-size: 15px;
		font-weight: 700;
		letter-spacing: 0.2px;
	}

	.hz-session-title {
		color: var(--hz-sub);
		font-size: 11.5px;
		font-weight: 600;
		letter-spacing: 0.6px;
	}

	.hz-session-line,
	.hz-session-line::before,
	.hz-session-line::after {
		background: var(--hz-line);
		background-image: none;
	}

	.hz-pick-count {
		color: var(--hz-sub);
	}

	.hz-info {
		color: var(--hz-ico);
	}

	.hz-summary {
		color: var(--hz-sub);
		font-size: 11.5px;
	}

	/* ── 官方开奖条：平卡 ── */
	.hz-official {
		padding: 12px 14px;
		border: 1px solid var(--hz-line);
		border-radius: 16px;
		background: var(--hz-card-grad);
		box-shadow: none;
	}

	.hz-official-text {
		color: var(--hz-tx);
		font-size: 13px;
		font-weight: 700;
	}

	.hz-official-go {
		height: 28px;
		padding: 0 10px 0 12px;
		border: 1px solid var(--hz-line-strong);
		border-radius: 16px;
		background: var(--hz-ctl);
	}

	.hz-official-go text,
	.hz-official-go span {
		color: var(--hz-tx);
		font-size: 11.5px;
		font-weight: 500;
	}

	/* ── 期次胶囊：未选=页底黑 + 12% 白描边；选中=12% 金底 + 金描边 ── */
	.hz-session-tab {
		border: 1px solid var(--hz-line-strong);
		border-radius: 12px;
		background: var(--hz-ctl);
		box-shadow: none;
	}

	.hz-session-tab.is-on {
		border-color: var(--hz-gold);
		background: var(--hz-gold-soft);
		box-shadow: none;
	}

	.hz-session-tab.is-on .hz-tab-date,
	.hz-session-tab.is-on .hz-tab-time,
	.hz-session-tab.is-on .hz-tab-name,
	.hz-session-tab.is-on .hz-tab-sub {
		color: var(--hz-gold);
	}

	.hz-tab-date {
		color: var(--hz-sub);
		font-weight: 600;
	}

	.hz-tab-time {
		color: var(--hz-tx);
		font-weight: 700;
	}

	.hz-tab-name,
	.hz-tab-sub {
		color: var(--hz-dim);
	}

	/* ── 选号卡 / 份数卡：拆掉 12px border-image 金框，换平卡 ── */
	.hz-editor,
	.hz-amount {
		border: 1px solid var(--hz-line);
		border-width: 1px;
		border-image-source: none;
		border-image-slice: 0;
		border-image-width: 0;
		border-radius: 16px;
		background-color: var(--hz-card-grad);
		background-image: none;
		background-clip: border-box;
		box-shadow: none;
	}

	.hz-editor {
		padding: 14px 12px 16px;
	}

	.hz-amount {
		padding: 4px 14px 12px;
	}

	/* ── 号码球：圆形暗底 + 14% 白描边，选中走哑光金实心 ── */
	.hz-cell {
		border: 1px solid var(--hz-ball-line);
		border-radius: 50%;
		background: var(--hz-ctl);
		box-shadow: none;
	}

	.hz-cell.is-on {
		border-color: var(--hz-gold);
		background: var(--hz-gold);
		box-shadow: none;
	}

	.hz-cell-num {
		color: #E5E5EA;
		font-size: 16px;
		font-weight: 600;
	}

	.hz-cell.is-on .hz-cell-num {
		color: var(--hz-on-gold);
		font-weight: 800;
	}

	/* 参考稿的号码球选中只有「金色实心」一种信号，没有角标；
	   16rpx 的小勾在圆形里只剩一个黑点，直接隐藏 */
	.hz-cell-check {
		display: none;
	}

	/* ── 工具按钮：幽灵（暗底细边） / 金色实心 ── */
	.hz-tool {
		height: 42px;
		border-radius: 12px;
		font-size: 13px;
		font-weight: 700;
	}

	.hz-tool-ghost {
		border: 1px solid var(--hz-line-strong);
		background: var(--hz-ctl);
		color: var(--hz-tx);
	}

	.hz-tool-solid {
		border: 1px solid var(--hz-gold);
		background: var(--hz-gold);
		color: var(--hz-on-gold);
		box-shadow: none;
	}

	/* ── 规则提示：安静的文字块 ── */
	.hz-rules {
		padding: 12px 14px;
		border: 1px solid var(--hz-line);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.03);
	}

	.hz-rules-icon {
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--hz-ico);
		width: 20px;
		height: 20px;
	}

	.hz-rules-text {
		color: var(--hz-sub);
		font-size: 11.5px;
		font-weight: 500;
	}

	/* ── 命中档位卡 ── */
	.hz-payout-card {
		border: 1px solid var(--hz-line);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.03);
	}

	.hz-payout-card.is-on {
		border-color: var(--hz-gold);
		background: var(--hz-gold);
	}

	.hz-payout-card.is-on .hz-hit,
	.hz-payout-card.is-on .hz-pay {
		color: var(--hz-on-gold);
	}

	.hz-hit {
		color: var(--hz-sub);
	}

	.hz-pay {
		color: var(--hz-gold);
	}

	/* ── 组合预览 ── */
	.hz-combo-count {
		color: var(--hz-sub);
	}

	.hz-combo-box {
		border: 1px solid var(--hz-line);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.03);
		/* 3 列宽胶囊看起来像表格；改成流式小胶囊 */
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding: 12px;
	}

	.hz-chip {
		flex: 0 0 auto;
		padding: 5px 12px;
		border: 1px solid var(--hz-line-strong);
		border-radius: 999px;
		background: var(--hz-ctl);
		color: var(--hz-sub);
		font-size: 11.5px;
		font-weight: 600;
	}

	.hz-combo-toggle {
		color: var(--hz-gold);
	}

	/* ── 份数 / 金额 ── */
	.hz-amount-label,
	.hz-prize-line {
		color: var(--hz-sub);
		font-size: 12px;
		font-weight: 500;
	}

	.hz-step-btn {
		background: var(--hz-ctl);
		border: 1px solid var(--hz-line-strong);
	}

	.hz-step-btn text,
	.hz-step-btn span {
		color: var(--hz-tx);
		font-weight: 600;
	}

	.hz-step-input,
	.hz-step-input:focus,
	.hz-stepper :deep(.uni-input-wrapper),
	.hz-stepper :deep(.uni-input-input) {
		color: var(--hz-tx);
	}

	.hz-prize-line {
		border-top: 1px solid var(--hz-line);
	}

	.hz-prize-num {
		color: var(--hz-gold);
		font-size: 15px;
		font-weight: 700;
	}

	.hz-note {
		color: var(--hz-dim);
		font-size: 10.5px;
	}

	/* ── 底部投注栏：深底 + 顶部细线 + 金色 CTA ── */
	.hz-bottom {
		padding: 10px 16px calc(env(safe-area-inset-bottom) + 10px);
		background: rgba(14, 14, 17, 0.94);
		border-top: 1px solid var(--hz-line-strong);
		-webkit-backdrop-filter: blur(18px) saturate(1.15);
		backdrop-filter: blur(18px) saturate(1.15);
	}

	.hz-bottom-stats {
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
	}

	.hz-bottom-sep {
		width: 1px;
		background: var(--hz-line);
	}

	.hz-bottom-label {
		color: var(--hz-sub);
		font-size: 11px;
		font-weight: 500;
	}

	.hz-bottom-num {
		color: var(--hz-tx);
		font-size: 14px;
		font-weight: 700;
	}

	.hz-bottom-num.is-amount {
		color: var(--hz-gold);
	}

	.hz-play {
		flex: 0 0 116px;
		border: 1px solid var(--hz-line);
		border-radius: 22px;
		background: rgba(255, 255, 255, 0.04);
		color: var(--hz-dim);
		font-size: 14.5px;
		font-weight: 700;
	}

	.hz-play.is-ready {
		border: 0;
		background: var(--hz-cta);
		color: var(--hz-on-gold);
		box-shadow: none;
	}

	/* 页头 60px 后内容让位 */
	html .hz-page .hz-content {
		padding-top: calc(env(safe-area-inset-top) + 70px) !important;
	}

	/* H5 上 <text> 是 <span>，补一份 span 版本 */
	.hz-official-go span { color: var(--hz-tx); font-size: 11.5px; font-weight: 500; }
	.hz-step-btn span { color: var(--hz-tx); font-size: 15px; font-weight: 600; }
</style>

