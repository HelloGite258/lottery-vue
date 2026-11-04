<template>
	<view class="hz-page">
		<view class="hz-bg"></view>

		<view class="hz-header">
			<view class="hz-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#f6d98a"></uni-icons>
			</view>
			<text class="hz-header-title">{{ $t('hispazoo.pageTitle') }}</text>
		</view>

		<view class="hz-scroll">
			<view class="hz-hero">
				<view class="hz-hero-top">
					<text class="hz-hero-issue">{{ $t('hispazoo.heroIssue', { issue: drawIssue }) }}</text>
					<text class="hz-rtp">{{ $t('hispazoo.rtp') }}</text>
				</view>
				<text class="hz-hero-win">{{ $t('hispazoo.winUpTo') }}</text>
				<text class="hz-hero-amount">${{ formatMoney(maxWin) }}</text>
				<text class="hz-hero-sub">{{ $t('hispazoo.when', { when: drawWhen }) }}</text>
			</view>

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
								<uni-icons type="checkmarkempty" size="11" color="#f6d98a"></uni-icons>
							</view>
							<text class="hz-tab-date">{{ item.dateLabel }}</text>
							<text class="hz-tab-time">{{ item.drawTimeText }}</text>
							<text class="hz-tab-name">{{ item.nameLabel }}</text>
							<text class="hz-tab-sub">#{{ item.batchNo }}</text>
						</view>
						<view class="hz-session-arrow">
							<uni-icons type="right" size="16" color="rgba(246, 217, 138, 0.35)"></uni-icons>
						</view>
					</view>
				</scroll-view>
			</view>

			<view class="hz-section-head">
				<text class="hz-section-title">{{ $t('hispazoo.pickTitle') }}</text>
				<view class="hz-info" @tap="showRule">
					<uni-icons type="info" size="16" color="#f6d98a"></uni-icons>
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
					<uni-icons type="trash" size="16" color="#f6d98a"></uni-icons>
					<text>{{ $t('hispazoo.clear') }}</text>
				</view>
				<view class="hz-tool hz-tool-solid" @tap="pickRandom">
					<uni-icons type="refreshempty" size="16" color="#1a1408"></uni-icons>
					<text>{{ $t('hispazoo.random') }}</text>
				</view>
			</view>

			<view class="hz-rules">
				<view class="hz-rules-icon">
					<uni-icons type="info" size="16" color="#f6d98a"></uni-icons>
				</view>
				<text class="hz-rules-text">{{ $t('hispazoo.rule') }}</text>
			</view>

			<view v-if="listedNumbers.length" class="hz-combo">
				<text class="hz-combo-count">{{ $t('hispazoo.comboCount', { count: combosTotal }) }}</text>
				<view :class="['hz-combo-box', { 'is-expanded': comboExpanded }]">
					<text v-for="(item, index) in visibleCombinations" :key="index" class="hz-chip">{{ item }}</text>
				</view>
				<view v-if="showComboToggle" class="hz-combo-toggle" @tap="toggleCombo">
					<text>{{ comboExpanded ? $t('hispazoo.showLess') : $t('hispazoo.showAll', { count: combosTotal }) }}</text>
					<uni-icons :type="comboExpanded ? 'top' : 'bottom'" size="14" color="#f6d98a"></uni-icons>
				</view>
			</view>
		</view>

		<view class="hz-dock">
			<view class="hz-stake">
				<text class="hz-stake-label">{{ $t('hispazoo.perTicket') }}</text>
				<view class="hz-stake-box">
					<view class="hz-stake-btn" @tap="stepTicket(-1)">-</view>
					<input
						class="hz-stake-input"
						type="number"
						:value="ticketInput"
						@input="onTicketInput"
						@blur="commitTicket"
					/>
					<view class="hz-stake-btn" @tap="stepTicket(1)">+</view>
				</view>
			</view>
			<view :class="['hz-play', { 'is-ready': canPlay, 'is-busy': betting }]" @tap="play">
				<text>{{ $t('hispazoo.play', { amount: formatMoney(stakeAmount) }) }}</text>
			</view>
			<text class="hz-note">{{ $t('hispazoo.disclaimer') }}</text>
		</view>
	</view>
</template>

<script>
	import { getChispazoConfig, getChispazoSessions, placeChispazoBet } from '@/api/chispazo.js'
	import { showToast } from '@/utils/toast.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { attachPcHScroll } from '@/utils/pc-hscroll.js'

	const NUMBER_MAX = 28
	// 收起态展示的组合条数（3 列 × 4 行）
	const COMBO_PREVIEW = 12
	// 组合列表渲染上限：再多 DOM 会卡，超出部分用组合公式计数，不影响注数
	const COMBO_LIST_MAX = 1000

	function joinedCombinations(values, size, max) {
		if (size <= 1) return values.map((value) => String(value))
		if (values.length < size) return []
		const result = []
		const path = []
		const walk = (start) => {
			if (result.length >= max) return
			if (path.length === size) {
				result.push(path.join(','))
				return
			}
			for (let i = start; i < values.length; i += 1) {
				path.push(values[i])
				walk(i + 1)
				path.pop()
				if (result.length >= max) return
			}
		}
		walk(0)
		return result
	}

	// 组合数 C(n, k)，用于显示真实注数（列表本身有渲染上限，不能靠 length）
	function combinationCount(n, k) {
		if (k <= 0 || k > n) return 0
		let result = 1
		for (let i = 1; i <= k; i += 1) {
			result = (result * (n - k + i)) / i
		}
		return Math.round(result)
	}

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

	export default {
		name: 'Hispazoo',
		data() {
			return {
				numbers: Array.from({ length: NUMBER_MAX }, (_, index) => index + 1),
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
				payouts: []
			}
		},
		computed: {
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
				return combinationCount(this.selected.length, this.selectedHits)
			},
			listedNumbers() {
				const values = this.selected.slice().sort((a, b) => a - b)
				if (!values.length) return []
				if (this.selectedHits <= 1) return values.map((value) => String(value))
				return joinedCombinations(values, this.selectedHits, COMBO_LIST_MAX)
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
			}
		},
		created() {
			this.loadChispazo()
		},
		mounted() {
			this._unbindSessionHScroll = attachPcHScroll(this, '.hz-session-scroll')
		},
		beforeUnmount() {
			if (this._unbindSessionHScroll) this._unbindSessionHScroll()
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
			},
			pickRandom() {
				const pool = this.numbers.slice()
				const count = 1 + Math.floor(Math.random() * pool.length)
				const next = []
				while (next.length < count) {
					const index = Math.floor(Math.random() * pool.length)
					next.push(pool.splice(index, 1)[0])
				}
				this.selected = next
			},
			showRule() {
				uni.showToast({ title: this.$t('hispazoo.rule'), icon: 'none' })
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
				const value = event && event.detail ? event.detail.value : ''
				this.ticketInput = value == null ? '' : String(value)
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
		color: #f4efe2;
	}

	.hz-bg {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.18), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 36%);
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
		color: #f6d98a;
		font-size: 34rpx;
		font-weight: 900;
		letter-spacing: 1rpx;
	}

	.hz-scroll {
		position: absolute;
		z-index: 1;
		left: 0;
		right: 0;
		top: calc(108rpx + env(safe-area-inset-top));
		bottom: calc(292rpx + env(safe-area-inset-bottom));
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		padding: 8rpx 28rpx 24rpx;
		box-sizing: border-box;
	}

	.hz-hero {
		margin-bottom: 22rpx;
		padding: 24rpx 26rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(227, 197, 106, 0.35);
		border-radius: 24rpx;
		background:
			radial-gradient(ellipse at 88% -20%, rgba(212, 175, 55, 0.22), transparent 55%),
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
		color: rgba(244, 239, 226, 0.9);
		font-size: 26rpx;
		font-weight: 800;
		letter-spacing: 2rpx;
		line-height: 1.2;
	}

	.hz-hero-win {
		display: block;
		margin-top: 16rpx;
		color: rgba(244, 239, 226, 0.62);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.hz-hero-amount {
		display: block;
		margin-top: 4rpx;
		background: linear-gradient(180deg, #ffe9a8 8%, #f6d98a 46%, #c9962e 100%);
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
		color: rgba(244, 239, 226, 0.55);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	.hz-session-strip {
		width: 100%;
		max-width: 100%;
		min-width: 0;
		margin: 0 0 18rpx;
		padding-top: 8rpx;
		overflow: hidden;
		border-bottom: 1rpx solid rgba(246, 217, 138, 0.12);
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
		background: rgba(246, 217, 138, 0.22);
	}

	.hz-session-title {
		color: #f4efe2;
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
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		flex-shrink: 0;
		overflow: hidden;
	}

	.hz-session-tab.is-on {
		box-shadow: 0 8rpx 18rpx rgba(212, 175, 55, 0.22);
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
		border-color: #f6d98a;
	}

	.hz-session-check {
		position: absolute;
		top: 0;
		right: 0;
		width: 30rpx;
		height: 30rpx;
		border-radius: 0 10rpx 0 18rpx;
		background: #1a1408;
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
		color: rgba(246, 217, 138, 0.72);
		font-size: 19rpx;
		font-weight: 600;
		line-height: 1.2;
	}

	.hz-tab-time {
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.hz-tab-name {
		color: rgba(246, 217, 138, 0.86);
		font-size: 18rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.hz-tab-sub {
		color: rgba(246, 217, 138, 0.62);
		font-size: 16rpx;
		font-weight: 600;
	}

	.hz-session-tab.is-on .hz-tab-date,
	.hz-session-tab.is-on .hz-tab-time,
	.hz-session-tab.is-on .hz-tab-name,
	.hz-session-tab.is-on .hz-tab-sub {
		color: #1a1408;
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
		color: #1a1408;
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
		color: #f6d98a;
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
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
		color: rgba(244, 239, 226, 0.6);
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
		border: 1rpx solid rgba(227, 197, 106, 0.22);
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
		color: rgba(244, 239, 226, 0.72);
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
		color: #f6d98a;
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
		color: #f6d98a;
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
		color: #f6d98a;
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
		border-color: #f6d98a;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
		box-shadow: 0 8rpx 18rpx rgba(201, 150, 46, 0.28);
	}

	.hz-cell-num {
		color: #f6d98a;
		font-size: 34rpx;
		font-weight: 800;
		line-height: 1;
	}

	.hz-cell.is-on .hz-cell-num {
		color: #1a1408;
	}

	.hz-cell-check {
		position: absolute;
		top: 4rpx;
		right: 6rpx;
		color: #1a1408;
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
		color: #f6d98a;
	}

	.hz-tool-solid {
		flex: 1.1;
		border: 1rpx solid #f6d98a;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 42%, #c9962e 100%);
		color: #1a1408;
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
		border-color: #f6d98a;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
	}

	.hz-hit {
		color: rgba(244, 239, 226, 0.88);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.1;
	}

	.hz-payout-card.is-on .hz-hit,
	.hz-payout-card.is-on .hz-pay {
		color: #1a1408;
	}

	.hz-pay {
		color: #f6d98a;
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
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 800;
	}

	.hz-stake-box {
		display: flex;
		align-items: center;
		height: 72rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.55);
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
		color: #f6d98a;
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

	.hz-dock {
		position: absolute;
		z-index: 3;
		left: 0;
		right: 0;
		bottom: 0;
		box-sizing: border-box;
		padding: 16rpx 28rpx calc(18rpx + env(safe-area-inset-bottom));
		background: linear-gradient(180deg, rgba(5, 5, 4, 0), #050504 28%);
	}

	.hz-play {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 92rpx;
		border-radius: 18rpx;
		background: rgba(227, 197, 106, 0.28);
		color: rgba(26, 20, 8, 0.55);
		font-size: 30rpx;
		font-weight: 900;
	}

	.hz-play.is-ready {
		border: 1rpx solid #f6d98a;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 42%, #c9962e 100%);
		color: #1a1408;
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.5), 0 10rpx 24rpx rgba(0, 0, 0, 0.35);
	}

	.hz-play.is-busy {
		opacity: 0.6;
	}

	.hz-note {
		display: block;
		margin-top: 12rpx;
		color: rgba(244, 239, 226, 0.45);
		font-size: 20rpx;
		line-height: 1.4;
		text-align: center;
	}
</style>
