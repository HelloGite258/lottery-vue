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
								<uni-icons type="checkmarkempty" size="11" color="#C8B08A"></uni-icons>
							</view>
							<text class="hz-tab-date">{{ item.dateLabel }}</text>
							<text class="hz-tab-time">{{ item.drawTimeText }}</text>
							<text class="hz-tab-name">{{ item.nameLabel }}</text>
							<text class="hz-tab-sub">#{{ item.batchNo }}</text>
						</view>
						<view class="hz-session-arrow">
							<uni-icons type="right" size="16" color="rgba(223, 199, 158, 0.35)"></uni-icons>
						</view>
					</view>
				</scroll-view>
			</view>

			<view class="hz-official" @tap="openOfficialResults">
				<text class="hz-official-text">{{ $t('hispazoo.officialTitle') }}</text>
				<view class="hz-official-go">
					<text>{{ $t('resultsPage.officialSourceAction') }}</text>
					<uni-icons type="right" size="12" color="#C8B08A"></uni-icons>
				</view>
			</view>

			<view class="hz-editor">
			<view class="hz-section-head">
				<text class="hz-section-title">{{ $t('hispazoo.pickTitle') }}</text>
				<text class="hz-pick-count">{{ selected.length }}/{{ pickMax }}</text>
				<view class="hz-info" @tap="showRule">
					<uni-icons type="info" size="16" color="#C8B08A"></uni-icons>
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
					<uni-icons type="trash" size="16" color="#C8B08A"></uni-icons>
					<text>{{ $t('hispazoo.clear') }}</text>
				</view>
				<view class="hz-tool hz-tool-solid" @tap="pickRandom">
					<uni-icons type="refreshempty" size="16" color="#141311"></uni-icons>
					<text>{{ $t('hispazoo.random') }}</text>
				</view>
			</view>

			<view class="hz-rules">
				<view class="hz-rules-icon">
					<uni-icons type="info" size="16" color="#C8B08A"></uni-icons>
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
					<uni-icons :type="comboExpanded ? 'top' : 'bottom'" size="14" color="#C8B08A"></uni-icons>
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
	</view>
</template>

<script>
	import { getChispazoConfig, getChispazoSessions, placeChispazoBet } from '@/api/chispazo.js'
	import PlayPageHeader from '@/components/play-page-header/play-page-header.vue'
	import { showToast } from '@/utils/toast.js'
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

	// 兼容层 <input> 是原生元素：uni 的 event.detail.value 不存在，
	// 优先 detail（真机 uni 环境有），否则读 target.value（H5 原生 InputEvent）
	function readNativeInputValue(event) {
		if (event && event.detail && event.detail.value != null) return String(event.detail.value)
		if (event && event.target && event.target.value != null) return String(event.target.value)
		return ''
	}

	export default {
		name: 'Hispazoo',
		components: { PlayPageHeader },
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
			this._unsubGlobalState = subscribeGlobalState((state) => {
				this.userInfo = state.userInfo || null
			})
			this.loadChispazo()
		},
		mounted() {
			this._unbindSessionHScroll = attachPcHScroll(this, '.hz-session-scroll')
		},
		beforeUnmount() {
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
				Promise.all([
					getChispazoConfig().catch(() => null),
					getChispazoSessions().catch(() => null)
				]).then(([config, sessions]) => {
					this.applyConfig(config, sessions)
				})
			},
			applyConfig(payload, sessionRows) {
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
				const rawSessions = Array.isArray(sessionRows) ? sessionRows : []
				this.sessions = rawSessions.filter((item) => item && item.batchNo).map((item) => {
					const dateText = item.sessionDate ? String(item.sessionDate).slice(0, 10) : ''
					const batchNo = String(item.batchNo)
					return {
						batchNo,
						sessionDate: dateText,
						sessionNo: Number(item.sessionNo) || 0,
						sessionCode: item.sessionCode || '',
						open: true,
						key: batchNo,
						dateLabel: dateText.length >= 10 ? dateText.slice(5) : dateText,
						nameLabel: item.sessionName || '',
						drawTimeText: clockText(item.drawTime)
					}
				})
				const openKeys = this.sessions.filter((item) => item.open && item.batchNo).map((item) => item.key)
				const kept = this.selectedSessionKeys.filter((key) => openKeys.indexOf(key) !== -1)
				this.selectedSessionKeys = kept.length ? kept : (openKeys[0] ? [openKeys[0]] : [])
				this.syncHero()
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
				placeChispazoBet({
					batchNos: chosen.map((item) => String(item.batchNo)),
					playCount: Number(this.selectedHits),
					ticketAmount,
					numbers
				}).then(() => {
					showToast.success(this.$t('hispazoo.betOk'))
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
		background: #050504;
		color: #E2D4BC;
	}

	.hz-bg {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(ellipse at 50% 0%, rgba(223, 199, 158, 0.18), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(223, 199, 158, 0.08), transparent 36%);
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
		border: 1rpx solid rgba(227, 197, 106, 0.45);
		border-radius: 50%;
		background: rgba(12, 12, 12, 0.72);
	}

	.hz-header-title {
		color: #DFC79E;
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
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-radius: 0;
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-clip: padding-box;
		overflow: visible;
	}

	.hz-editor {
		padding: 8rpx 12rpx 16rpx;
		border-image-source: url('/static/beijn/chouti.webp');
	}

	.hz-amount {
		padding: 8rpx 16rpx 12rpx;
		border-image-source: url('/static/beijn/tanchuang.webp');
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
		color: rgba(226, 212, 188, 0.82);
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
		background: #A88B5B;
	}

	.hz-step-btn text {
		color: #141311;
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
		color: #DFC79E;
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
		border-top: 1px solid rgba(223, 199, 158, 0.16);
	}

	.hz-prize-num {
		color: #F3E5D0;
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
		border: 1rpx solid rgba(227, 197, 106, 0.35);
		border-radius: 24rpx;
		background:
			radial-gradient(ellipse at 88% -20%, rgba(223, 199, 158, 0.22), transparent 55%),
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
		color: rgba(226, 212, 188, 0.9);
		font-size: 26rpx;
		font-weight: 800;
		letter-spacing: 2rpx;
		line-height: 1.2;
	}

	.hz-hero-win {
		display: block;
		margin-top: 16rpx;
		color: rgba(226, 212, 188, 0.62);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.hz-hero-amount {
		display: block;
		margin-top: 4rpx;
		background: linear-gradient(180deg, #ffe9a8 8%, #DFC79E 46%, #c9962e 100%);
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
		color: rgba(226, 212, 188, 0.55);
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
		border: 1px solid rgba(223, 199, 158, 0.45);
		background: rgba(10, 10, 10, 0.72);
	}

	.hz-official-text {
		min-width: 0;
		color: #DFC79E;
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
		border: 1rpx solid rgba(223, 199, 158, 0.7);
		border-radius: 999rpx;
		background: rgba(223, 199, 158, 0.12);
	}

	.hz-official-go text {
		color: #DFC79E;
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
		border-bottom: 1rpx solid rgba(223, 199, 158, 0.12);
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
		background: rgba(223, 199, 158, 0.22);
	}

	.hz-session-title {
		color: #E2D4BC;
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
		border: 1rpx solid rgba(223, 199, 158, 0.45);
		flex-shrink: 0;
		overflow: hidden;
	}

	.hz-session-tab.is-on {
		box-shadow: 0 8rpx 18rpx rgba(223, 199, 158, 0.22);
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
		border-color: #DFC79E;
	}

	.hz-session-check {
		position: absolute;
		top: 0;
		right: 0;
		width: 30rpx;
		height: 30rpx;
		border-radius: 0 10rpx 0 18rpx;
		background: #141311;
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
		color: rgba(223, 199, 158, 0.72);
		font-size: 19rpx;
		font-weight: 600;
		line-height: 1.2;
	}

	.hz-tab-time {
		color: #DFC79E;
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.hz-tab-name {
		color: rgba(223, 199, 158, 0.86);
		font-size: 18rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.hz-tab-sub {
		color: rgba(223, 199, 158, 0.62);
		font-size: 16rpx;
		font-weight: 600;
	}

	.hz-session-tab.is-on .hz-tab-date,
	.hz-session-tab.is-on .hz-tab-time,
	.hz-session-tab.is-on .hz-tab-name,
	.hz-session-tab.is-on .hz-tab-sub {
		color: #141311;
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
		background: linear-gradient(180deg, #f8e3a6 0%, #c9962e 100%);
		color: #141311;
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
		color: #DFC79E;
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
		color: rgba(223, 199, 158, 0.55);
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
		color: rgba(226, 212, 188, 0.6);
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
		border: 1px solid rgba(227, 197, 106, 0.22);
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
		border: 1rpx solid rgba(227, 197, 106, 0.4);
		border-radius: 50%;
	}

	.hz-rules-text {
		flex: 1;
		min-width: 0;
		color: rgba(226, 212, 188, 0.72);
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
		color: #DFC79E;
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
		border: 1rpx solid rgba(227, 197, 106, 0.28);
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
		border: 1rpx solid rgba(227, 197, 106, 0.4);
		border-radius: 999rpx;
		background: rgba(12, 12, 12, 0.55);
		color: #DFC79E;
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
		border: 1rpx solid rgba(227, 197, 106, 0.45);
		border-radius: 999rpx;
		color: #DFC79E;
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
		border: 2rpx solid rgba(227, 197, 106, 0.55);
		border-radius: 18rpx;
		background: rgba(20, 16, 8, 0.92);
	}

	.hz-cell.is-on {
		border-color: #DFC79E;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
		box-shadow: 0 8rpx 18rpx rgba(201, 150, 46, 0.28);
	}

	.hz-cell-num {
		color: #DFC79E;
		font-size: 34rpx;
		font-weight: 800;
		line-height: 1;
	}

	.hz-cell.is-on .hz-cell-num {
		color: #141311;
	}

	.hz-cell-check {
		position: absolute;
		top: 4rpx;
		right: 6rpx;
		color: #141311;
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
		border: 2rpx solid rgba(227, 197, 106, 0.5);
		background: rgba(12, 12, 12, 0.55);
		color: #DFC79E;
	}

	.hz-tool-solid {
		flex: 1.1;
		border: 1rpx solid #DFC79E;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 42%, #c9962e 100%);
		color: #141311;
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
		border: 1rpx solid rgba(227, 197, 106, 0.35);
		border-radius: 16rpx;
		background: rgba(12, 12, 12, 0.55);
	}

	.hz-payout-card.is-on {
		border-color: #DFC79E;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
	}

	.hz-hit {
		color: rgba(226, 212, 188, 0.88);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.1;
	}

	.hz-payout-card.is-on .hz-hit,
	.hz-payout-card.is-on .hz-pay {
		color: #141311;
	}

	.hz-pay {
		color: #DFC79E;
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
		color: #DFC79E;
		font-size: 24rpx;
		font-weight: 800;
	}

	.hz-stake-box {
		display: flex;
		align-items: center;
		height: 72rpx;
		border: 1rpx solid rgba(223, 199, 158, 0.55);
		border-radius: 12rpx;
		background: #0a0a0a;
		overflow: hidden;
	}

	.hz-stake-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 72rpx;
		height: 72rpx;
		color: #DFC79E;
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
		background: #0a0a0a;
		border-top: 1rpx solid rgba(223, 199, 158, 0.28);
	}

	.hz-bottom-stats {
		display: flex;
		align-items: center;
		flex: 1;
		min-width: 0;
		padding: 12rpx 22rpx;
		border: 1rpx solid rgba(223, 199, 158, 0.28);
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
		background: rgba(223, 199, 158, 0.28);
	}

	.hz-bottom-label {
		color: rgba(223, 199, 158, 0.72);
		font-size: 20rpx;
		font-weight: 700;
	}

	.hz-bottom-num {
		color: #DFC79E;
		font-size: 30rpx;
		font-weight: 800;
		line-height: 1.15;
	}

	.hz-bottom-num.is-amount {
		color: #F3E5D0;
	}

	.hz-play {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 200rpx;
		border-radius: 16rpx;
		border: 1rpx solid rgba(223, 199, 158, 0.28);
		background: linear-gradient(180deg, rgba(240, 210, 122, 0.22), rgba(184, 146, 43, 0.16));
		color: rgba(223, 199, 158, 0.55);
		font-size: 32rpx;
		font-weight: 900;
	}

	.hz-play.is-ready {
		border: 0;
		background: linear-gradient(180deg, #f0d27a 0%, #A88B5B 52%, #b8922b 100%);
		color: #141311;
		box-shadow: 0 8rpx 20rpx rgba(223, 199, 158, 0.22);
	}

	.hz-play.is-busy {
		opacity: 0.6;
	}

	.hz-note {
		display: block;
		margin-top: 12rpx;
		color: rgba(226, 212, 188, 0.45);
		font-size: 20rpx;
		line-height: 1.4;
		text-align: center;
	}

	/* ══════════════════════════════════════════════════════════════════
	   首页风格统一层
	   目标：与首页 lobby 同一套语言 —— 纯黑底 + #131315 径向卡面 +
	   6% 白描边 + 香槟金 #DFC79E→#A88B5B 只用于重点，
	   彻底去掉 tanchuang/chouti 金色图片边框与高饱和亮金。
	   放在样式块最后，同特异性下后写覆盖先写。
	   ══════════════════════════════════════════════════════════════════ */
	.hz-page {
		--hz-card-grad: radial-gradient(130% 130% at 15% 10%, #2A2A2E 0%, #131315 100%);
		--hz-soft: rgba(255, 255, 255, 0.035);
		--hz-line: rgba(255, 255, 255, 0.06);
		--hz-line-strong: rgba(255, 255, 255, 0.10);
		--hz-tx: #F3E5D0;
		--hz-body: #E2D4BC;
		--hz-sub: #8C8275;
		--hz-dim: #6E6559;
		--hz-gold: #DFC79E;
		--hz-gold-deep: #A88B5B;
		--hz-on-gold: #141311;
		--hz-ico: #C8B08A;
		--hz-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.10), 0 8px 20px rgba(0, 0, 0, 0.35);
		background: #0A0A0A;
		color: var(--hz-body);
	}

	/* 背景只留一层极淡的香槟色顶光，去掉原来的金色双椭圆 */
	.hz-bg {
		background: radial-gradient(120% 46% at 50% -6%, rgba(223, 199, 158, 0.06), transparent 62%);
	}

	/* ── 分组标题 ── */
	.hz-section-title {
		color: var(--hz-tx);
		font-size: 15px;
		font-weight: 800;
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

	/* ── 官方开奖条：一张低调软面卡 ── */
	.hz-official {
		padding: 12px 14px;
		border: 1px solid var(--hz-line);
		border-radius: 12px;
		background: var(--hz-card-grad);
		box-shadow: var(--hz-shadow);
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
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.05);
	}

	.hz-official-go text {
		color: #D6C5A9;
		font-size: 11.5px;
		font-weight: 600;
	}

	/* ── 期次胶囊：未选=软面，选中=香槟金实心 ── */
	.hz-session-tab {
		border: 1px solid var(--hz-line);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.03);
		box-shadow: none;
	}

	.hz-session-tab.is-on {
		border-color: rgba(243, 229, 208, 0.35);
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		box-shadow: 0 2px 10px rgba(168, 139, 91, 0.25);
	}

	.hz-session-tab.is-on .hz-tab-date,
	.hz-session-tab.is-on .hz-tab-time,
	.hz-session-tab.is-on .hz-tab-name,
	.hz-session-tab.is-on .hz-tab-sub {
		color: var(--hz-on-gold);
	}

	.hz-tab-date {
		color: var(--hz-tx);
		font-weight: 700;
	}

	.hz-tab-time {
		color: var(--hz-gold);
	}

	.hz-tab-name,
	.hz-tab-sub {
		color: var(--hz-sub);
	}

	/* ── 选号卡 / 份数卡：拆掉 12px border-image 金框，换平卡 ── */
	.hz-editor,
	.hz-amount {
		border: 1px solid var(--hz-line);
		border-width: 1px;
		border-image-source: none;
		border-image-slice: 0;
		border-image-width: 0;
		border-radius: 14px;
		background-color: transparent;
		background-image: var(--hz-card-grad);
		background-clip: border-box;
		box-shadow: var(--hz-shadow);
	}

	.hz-editor {
		padding: 14px 12px 16px;
	}

	.hz-amount {
		padding: 4px 14px 12px;
	}

	/* ── 号码格：哑光深底 + 香槟字，选中走金色实心 ── */
	.hz-cell {
		border: 1px solid var(--hz-line);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.04);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.05);
	}

	.hz-cell.is-on {
		border-color: rgba(243, 229, 208, 0.35);
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		box-shadow: 0 2px 10px rgba(168, 139, 91, 0.28);
	}

	.hz-cell-num {
		color: #E5D2AE;
		font-size: 16px;
		font-weight: 700;
	}

	.hz-cell.is-on .hz-cell-num,
	.hz-cell-check {
		color: var(--hz-on-gold);
	}

	/* ── 工具按钮：幽灵 / 金色实心 ── */
	.hz-tool {
		height: 42px;
		border-radius: 12px;
		font-size: 13px;
		font-weight: 700;
	}

	.hz-tool-ghost {
		border: 1px solid var(--hz-line-strong);
		background: rgba(255, 255, 255, 0.04);
		color: #D6C5A9;
	}

	.hz-tool-solid {
		border: 1px solid rgba(243, 229, 208, 0.32);
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		color: var(--hz-on-gold);
		box-shadow: 0 2px 10px rgba(168, 139, 91, 0.25);
	}

	/* ── 规则提示：安静的文字块 ── */
	.hz-rules {
		padding: 12px 14px;
		border: 1px solid var(--hz-line);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.028);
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
		border-color: rgba(243, 229, 208, 0.35);
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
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
		background: rgba(255, 255, 255, 0.028);
		/* 3 列宽胶囊看起来像表格；改成流式小胶囊，更接近首页的标签语言 */
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding: 12px;
	}

	.hz-chip {
		flex: 0 0 auto;
		padding: 5px 12px;
		border: 1px solid var(--hz-line);
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.04);
		color: #D6C5A9;
		font-size: 11.5px;
		font-weight: 700;
	}

	.hz-combo-toggle {
		color: var(--hz-gold);
	}

	/* ── 份数 / 金额 ── */
	.hz-amount-label,
	.hz-prize-line {
		color: var(--hz-sub);
		font-size: 12px;
		font-weight: 600;
	}

	.hz-step-btn {
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid var(--hz-line-strong);
	}

	.hz-step-btn text {
		color: var(--hz-gold);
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
		font-weight: 800;
	}

	.hz-note {
		color: var(--hz-dim);
		font-size: 10.5px;
	}

	/* ── 底部投注栏：毛玻璃 + 金色 CTA ── */
	.hz-bottom {
		padding: 12px 16px calc(env(safe-area-inset-bottom) + 12px);
		background: rgba(11, 11, 13, 0.92);
		border-top: 1px solid var(--hz-line);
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
		font-size: 10.5px;
		font-weight: 600;
	}

	.hz-bottom-num {
		color: var(--hz-tx);
		font-size: 16px;
		font-weight: 800;
	}

	.hz-bottom-num.is-amount {
		color: var(--hz-gold);
	}

	.hz-play {
		flex: 0 0 116px;
		border: 1px solid var(--hz-line);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.04);
		color: var(--hz-dim);
		font-size: 15px;
		font-weight: 800;
	}

	.hz-play.is-ready {
		border: 1px solid rgba(243, 229, 208, 0.32);
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		color: var(--hz-on-gold);
		box-shadow: 0 4px 14px rgba(168, 139, 91, 0.28);
	}

	/* 页头压到 60px 后内容让位 */
	html .hz-page .hz-content {
		padding-top: calc(env(safe-area-inset-top) + 70px) !important;
	}

	/* H5 上 <text> 是 <span>，补一份 span 版本 */
	.hz-official-go span { color: #D6C5A9; font-size: 11.5px; font-weight: 600; }
	.hz-step-btn span { color: var(--hz-gold); font-size: 15px; font-weight: 700; }
</style>
