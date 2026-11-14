<template>
	<scroll-view scroll-y class="kind-scroll">
		<view class="page-content">
			<scroll-view scroll-x class="filter-scroll" show-scrollbar="false">
				<view class="filter-row">
					<view
						v-for="item in filters"
						:key="item.value"
						:class="['filter-chip', { 'is-active': searchType === item.value }]"
						@tap="changeFilter(item.value)"
					>
						<text>{{ item.label }}</text>
					</view>
				</view>
			</scroll-view>

			<view class="summary-grid">
				<view class="summary-card">
					<text class="summary-label">{{ $t('betRecordsPage.totalBet') }}</text>
					<text class="summary-value">{{ formatMoney(summary.totalBet) }}</text>
					<text class="summary-sub">{{ summary.betCount || 0 }} {{ $t('betRecordsPage.betUnit') }}</text>
				</view>
				<view class="summary-card">
					<text class="summary-label">{{ $t('betRecordsPage.totalWin') }}</text>
					<text class="summary-value is-income">{{ formatMoney(summary.totalWin) }}</text>
					<text class="summary-sub is-income">{{ summary.winCount || 0 }} {{ $t('betRecordsPage.winUnit') }}</text>
				</view>
				<view :class="['summary-card', 'is-wide', 'profit-card']">
					<view class="profit-copy">
						<text class="summary-label">{{ $t('betRecordsPage.periodProfit') }}</text>
						<text :class="['summary-value', winLoseTone]">{{ formatSignedMoney(summary.winLose) }}</text>
					</view>
					<view class="win-rate-box">
						<text class="summary-label">{{ $t('betRecordsPage.winRate') }}</text>
						<text class="win-rate-value">{{ formatRate(summary.winRate) }}</text>
					</view>
				</view>
			</view>

			<view v-if="loading && list.length === 0" class="skeleton-list">
				<view v-for="i in 4" :key="i" class="skeleton-card">
					<view class="skeleton-line title"></view>
					<view class="skeleton-line short"></view>
				</view>
			</view>

			<view v-else-if="list.length === 0" class="empty-wrap">
				<view class="empty-icon-wrap">
					<text class="iconfont icon-emptylist empty-svg-icon"></text>
				</view>
				<text class="empty-title">{{ $t('betRecordsPage.emptyTitle') }}</text>
				<text class="empty-desc">{{ $t('betRecordsPage.emptyDesc') }}</text>
				<view class="retry-btn" @tap="loadList">
					<text>{{ $t('common.retry') }}</text>
				</view>
			</view>

			<view v-else class="record-list">
				<block v-for="(item, index) in displayList" :key="item.id || item.orderNo || index">
					<view v-if="item.showDateHeader" class="record-date-divider">
						<text>{{ item.dateText }}</text>
						<view class="record-date-line"></view>
					</view>
					<view
						:class="['record-card', item.statusTone, { 'is-cancelled-record': item.cancelled, 'is-open': expandedId === item.id }]"
						@tap="toggleExpand(item)"
					>
						<view :class="['record-icon', item.statusTone]">
							<text v-if="item.pending" class="iconfont icon-jindu_shalou record-custom-icon"></text>
							<uni-icons v-else :type="item.statusIcon" size="22" color="currentColor"></uni-icons>
						</view>
						<view class="record-main">
							<view class="record-head">
								<view class="record-title-wrap">
									<text class="record-title">{{ item.playText }}</text>
									<text class="record-period">#{{ item.batchNo || '--' }}</text>
								</view>
								<view class="record-amount-wrap">
									<text :class="['record-profit', item.amountTone]">{{ item.amountText }}</text>
									<uni-icons
										:class="['record-expand-icon', { 'is-open': expandedId === item.id }]"
										type="bottom"
										size="12"
										color="#DFC79E"
									></uni-icons>
								</view>
							</view>
							<view class="record-meta">
								<view :class="['status-badge', item.statusTone]">
									<text>{{ item.winStatusText }}</text>
								</view>
								<text>{{ item.sessionText }}</text>
								<text v-if="item.timeText">{{ item.timeText }}</text>
							</view>
							<view v-if="item.balls.length" class="ball-row">
								<text v-for="(ball, ballIndex) in item.balls" :key="ballIndex" class="ball">{{ ball }}</text>
							</view>
							<view class="order-line" @tap.stop="copyOrderNo(item.orderNo)">
								<text class="order-label">{{ $t('betRecordsPage.orderNo') }}</text>
								<text class="order-value">{{ item.orderNo || '--' }}</text>
							</view>
							<view class="record-extra">
								<text>{{ item.betCount }}{{ $t('betRecordsPage.betShort') }}</text>
								<text>{{ $t('betRecordsPage.stake') }} {{ formatMoney(item.betAmount) }}</text>
								<text v-if="!item.pending && !item.cancelled">{{ $t('betRecordsPage.prize') }} {{ formatMoney(item.prizeAmount) }}</text>
								<text v-if="!item.pending && !item.cancelled">{{ $t('betRecordsPage.hitCount', { count: item.hitCount }) }}</text>
							</view>
							<view
								v-if="item.canCancel"
								:class="['record-cancel-btn', { 'is-loading': cancelingId === item.id }]"
								@tap.stop="confirmCancel(item)"
							>
								<uni-icons type="closeempty" size="12" color="currentColor"></uni-icons>
								<text>{{ $t('betRecordsPage.cancelAction') }}</text>
							</view>
						</view>
					</view>

					<view v-if="expandedId === item.id" class="cx-panel">
						<view class="cx-row">
							<text class="cx-label">{{ $t('betRecordsPage.drawNumbers') }}</text>
							<view v-if="item.resultBalls.length" class="cx-draw-balls">
								<text v-for="(ball, bi) in item.resultBalls" :key="'r' + bi" class="ball">{{ ball }}</text>
							</view>
							<text v-else class="cx-muted">{{ item.pending ? $t('betRecordsPage.pendingDraw') : '--' }}</text>
						</view>
						<view class="cx-row">
							<text class="cx-label">{{ $t('betRecordsPage.playHit', { count: item.playCount }) }}</text>
							<text class="cx-value">{{ $t('betRecordsPage.comboPerTicket', { amount: formatMoney(perTicketAmount(item)) }) }}</text>
						</view>
						<view class="cx-combo">
							<text class="cx-combo-count">{{ $t('betRecordsPage.comboCount', { count: expandedTotal }) }}</text>
							<view class="cx-combo-box">
								<text v-for="(combo, ci) in expandedCombos" :key="'c' + ci" class="cx-chip">{{ combo }}</text>
							</view>
							<text v-if="expandedTotal > expandedCombos.length" class="cx-combo-note">
								{{ $t('betRecordsPage.comboCapNote', { count: comboMax }) }}
							</text>
						</view>
					</view>
				</block>
			</view>
			<view class="bottom-pad"></view>
		</view>
	</scroll-view>
</template>

<script>
	import { cancelChispazoBet, queryChispazoMyBets } from '@/api/chispazo.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { chispazoCombinationCount, chispazoCombinations } from '@/utils/chispazo-combos.js'

	const PAGE_SIZE = 50
	const MAX_PAGES = 20
	// 展开面板里的组合渲染上限：一笔最多几万注，全渲染会卡死列表
	const COMBO_RECORD_MAX = 300

	// 明细行里开奖号码的字段名后端未固定，按常见几种都试一遍
	function parseNumberList(raw) {
		if (raw == null || raw === '') return []
		if (Array.isArray(raw)) {
			return raw.map((item) => String(item).trim()).filter((item) => item !== '')
		}
		return String(raw)
			.split(',')
			.map((part) => part.trim())
			.filter((part) => part !== '')
	}

	function resultBallsOf(row) {
		if (!row) return []
		return parseNumberList(row.resultNumbers != null ? row.resultNumbers : row.drawNumbers)
	}

	function pad(n) {
		return String(n).padStart(2, '0')
	}

	function ymd(date) {
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
	}

	function rangeFor(searchType) {
		const end = new Date()
		end.setHours(0, 0, 0, 0)
		const start = new Date(end.getTime())
		if (searchType === 1) {
			start.setDate(start.getDate() - 1)
			end.setDate(end.getDate() - 1)
		} else if (searchType === 2) {
			start.setDate(start.getDate() - 6)
		} else if (searchType === 3) {
			start.setDate(start.getDate() - 14)
		} else if (searchType === 4) {
			start.setDate(start.getDate() - 29)
		}
		return { start: ymd(start), end: ymd(end) }
	}

	function parseTime(value) {
		if (value == null || value === '') return null
		if (typeof value === 'number') {
			const date = new Date(value)
			return isNaN(date.getTime()) ? null : date
		}
		if (Array.isArray(value) && value.length >= 3) {
			const date = new Date(
				Number(value[0]),
				Number(value[1]) - 1,
				Number(value[2] || 1),
				Number(value[3] || 0),
				Number(value[4] || 0),
				Number(value[5] || 0)
			)
			return isNaN(date.getTime()) ? null : date
		}
		const text = String(value).trim()
		if (/^\d{13}$/.test(text)) return new Date(Number(text))
		if (/^\d{10}$/.test(text)) return new Date(Number(text) * 1000)
		const matched = text.match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/)
		if (!matched) return null
		return new Date(
			Number(matched[1]),
			Number(matched[2]) - 1,
			Number(matched[3]),
			Number(matched[4] || 0),
			Number(matched[5] || 0),
			Number(matched[6] || 0)
		)
	}

	function dayText(value) {
		const date = parseTime(value)
		return date ? ymd(date) : ''
	}

	function clockText(value) {
		const date = parseTime(value)
		if (!date) return ''
		return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
	}

	export default {
		name: 'ChispazoBetRecords',
		data() {
			return {
				searchType: 2,
				loading: false,
				cancelingId: null,
				expandedId: null,
				expandedCombos: [],
				expandedTotal: 0,
				comboMax: COMBO_RECORD_MAX,
				list: [],
				summary: {
					totalBet: 0,
					betCount: 0,
					totalWin: 0,
					winCount: 0,
					winLose: 0,
					winRate: 0
				}
			}
		},
		computed: {
			filters() {
				return [
					{ value: 0, label: this.$t('betRecordsPage.filters.today') },
					{ value: 1, label: this.$t('betRecordsPage.filters.yesterday') },
					{ value: 2, label: this.$t('betRecordsPage.filters.last7') },
					{ value: 3, label: this.$t('betRecordsPage.filters.last15') },
					{ value: 4, label: this.$t('betRecordsPage.filters.last30') }
				]
			},
			winLoseTone() {
				return Number(this.summary.winLose || 0) < 0 ? 'is-expense' : 'is-income'
			},
			displayList() {
				return this.list.map((item, index) => {
					const dateText = dayText(item.createTime) || '--'
					const previous = index > 0 ? dayText(this.list[index - 1].createTime) : ''
					const cancelled = Number(item.settleStatus) === 1
					const pending = !cancelled && Number(item.winStatus) === 0
					const won = !cancelled && Number(item.winStatus) === 2
					const statusKey = cancelled ? 'cancelled' : (pending ? 'pending' : (won ? 'win' : 'lost'))
					const bet = Number(item.betAmount) || 0
					const prize = Number(item.prizeAmount) || 0
					const balls = String(item.numbers || '').split(',').map((part) => part.trim()).filter(Boolean)
					let amountTone = 'is-neutral'
					let amountText = this.formatMoney(0)
					if (pending) {
						amountTone = 'is-stake'
						amountText = this.formatMoney(bet)
					} else if (won) {
						amountTone = 'is-income'
						amountText = prize > 0 ? `+${this.formatMoney(prize)}` : this.formatMoney(0)
					} else if (!cancelled) {
						amountTone = 'is-expense'
						amountText = bet > 0 ? `-${this.formatMoney(bet)}` : this.formatMoney(0)
					}
					return {
						...item,
						dateText,
						showDateHeader: index === 0 || dateText !== previous,
						cancelled,
						pending,
						canCancel: pending && Number(item.settleStatus) === 0,
						balls,
						resultBalls: resultBallsOf(item),
						playCount: Number(item.playCount) || 1,
						betCount: Number(item.betCount) || 0,
						hitCount: Number(item.hitCount) || 0,
						playText: this.$t('betRecordsPage.playHit', { count: Number(item.playCount) || 0 }),
						sessionText: item.sessionName || '--',
						timeText: clockText(item.createTime),
						winStatusText: this.$t(`betRecordsPage.winStatus.${statusKey}`),
						statusTone: `is-${statusKey === 'win' ? 'win' : statusKey}`,
						statusIcon: cancelled || (!pending && !won) ? 'closeempty' : (pending ? 'info' : 'checkmarkempty'),
						amountTone,
						amountText
					}
				})
			}
		},
		mounted() {
			this.loadList()
		},
		methods: {
			changeFilter(value) {
				if (this.searchType === value || this.loading) return
				this.searchType = value
				this.loadList()
			},
			// 展开/收起一笔注单的组合明细（同时只展开一笔，避免列表被撑太长）
			toggleExpand(item) {
				if (!item) return
				if (this.expandedId === item.id) {
					this.collapseExpand()
					return
				}
				this.expandedId = item.id
				const values = (item.balls || [])
					.map((value) => Number(value))
					.filter((value) => Number.isFinite(value))
					.sort((a, b) => a - b)
				const playCount = Math.max(1, Number(item.playCount) || 1)
				this.expandedTotal = playCount <= 1
					? values.length
					: chispazoCombinationCount(values.length, playCount)
				this.expandedCombos = chispazoCombinations(values, playCount, COMBO_RECORD_MAX)
			},
			collapseExpand() {
				this.expandedId = null
				this.expandedCombos = []
				this.expandedTotal = 0
			},
			// 单注金额：后端只给总额和注数，按平均值还原即可（每注等额）
			perTicketAmount(item) {
				const count = Number(item && item.betCount) || 0
				const total = Number(item && item.betAmount) || 0
				return count > 0 ? total / count : 0
			},
			async loadList() {
				this.loading = true
				this.collapseExpand()
				const range = rangeFor(this.searchType)
				const singleDay = this.searchType === 0 || this.searchType === 1
				const collected = []
				try {
					let pageNo = 1
					let pages = 1
					while (pageNo <= pages && pageNo <= MAX_PAGES) {
						const query = { pageNo, pageSize: PAGE_SIZE }
						if (singleDay) query.createDate = range.start
						const page = await queryChispazoMyBets(query)
						const records = (page && (page.records || page.list)) || []
						pages = Number(page && page.pages) || 1
						if (!records.length) break
						let oldest = ''
						records.forEach((row) => {
							const day = dayText(row && row.createTime)
							if (day && (!oldest || day < oldest)) oldest = day
							if (singleDay || !day || (day >= range.start && day <= range.end)) collected.push(row)
						})
						if (!singleDay && oldest && oldest < range.start) break
						if (records.length < PAGE_SIZE) break
						pageNo += 1
					}
					this.list = collected
					this.summary = this.buildSummary(collected)
				} catch (e) {
					this.list = []
					this.summary = this.buildSummary([])
				} finally {
					this.loading = false
				}
			},
			buildSummary(rows) {
				let totalBet = 0
				let totalWin = 0
				let winLose = 0
				let betCount = 0
				let winCount = 0
				let settled = 0
				rows.forEach((row) => {
					if (Number(row.settleStatus) === 1) return
					const bet = Number(row.betAmount) || 0
					const prize = Number(row.prizeAmount) || 0
					const pending = Number(row.winStatus) === 0
					betCount += 1
					totalBet += bet
					if (pending) return
					settled += 1
					if (Number(row.winStatus) === 2) {
						winCount += 1
						totalWin += prize
						winLose += prize - bet
					} else {
						winLose -= bet
					}
				})
				return {
					totalBet,
					totalWin,
					betCount,
					winCount,
					winLose,
					winRate: settled ? (winCount / settled) * 100 : 0
				}
			},
			formatMoney(value) {
				const num = Number(value || 0)
				return `$${num.toFixed(2)}`
			},
			formatSignedMoney(value) {
				const num = Number(value || 0)
				if (num > 0) return `+${this.formatMoney(num)}`
				if (num < 0) return `-${this.formatMoney(Math.abs(num))}`
				return this.formatMoney(0)
			},
			formatRate(value) {
				const num = Number(value || 0)
				const text = Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '')
				return `${text}%`
			},
			confirmCancel(item) {
				if (!item || !item.id || this.cancelingId) return
				uni.showModal({
					title: this.$t('betRecordsPage.cancelConfirmTitle'),
					content: this.$t('betRecordsPage.cancelConfirmContent'),
					cancelText: this.$t('betRecordsPage.cancelDismissAction'),
					confirmText: this.$t('betRecordsPage.cancelConfirmAction'),
					confirmColor: '#ff5f7e',
					success: (res) => {
						if (res.confirm) this.cancelOrder(item)
					}
				})
			},
			async cancelOrder(item) {
				if (!item || !item.id || this.cancelingId) return
				this.cancelingId = item.id
				try {
					await cancelChispazoBet(item.id)
					uni.showToast({ title: this.$t('betRecordsPage.cancelSuccess'), icon: 'none' })
					refreshGlobalUserInfo({ force: true })
					await this.loadList()
				} catch (e) {
				} finally {
					this.cancelingId = null
				}
			},
			copyOrderNo(orderNo) {
				if (!orderNo) return
				uni.setClipboardData({
					data: String(orderNo),
					success: () => {
						uni.showToast({ title: this.$t('betRecordsPage.orderCopied'), icon: 'none' })
					}
				})
			}
		}
	}
</script>

<style scoped>
	.kind-scroll {
		position: relative;
		z-index: 1;
		flex: 1;
		height: auto !important;
		min-height: 0;
		overflow-x: hidden;
		overflow-y: auto;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		padding: 18rpx 28rpx 0;
	}

	.filter-scroll {
		width: 100%;
		margin-bottom: 22rpx;
		white-space: nowrap;
	}

	.filter-row {
		display: flex;
		gap: 12rpx;
		width: max-content;
	}

	.filter-chip {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 60rpx;
		padding: 0 22rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 999rpx;
		background: #0a0a0a;
		color: #DFC79E;
		font-size: 22rpx;
		font-weight: 900;
	}

	.filter-chip.is-active {
		border-color: #d4af37;
		background: #d4af37;
		color: #1a1408;
	}

	.summary-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 14rpx;
		margin-bottom: 20rpx;
	}

	.summary-card {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
		min-height: 122rpx;
		padding: 24rpx 26rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.summary-card.is-wide {
		grid-column: 1 / -1;
	}

	.summary-label {
		color: #DFC79E;
		font-size: 21rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.summary-value {
		color: #ffffff;
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.15;
	}

	.summary-sub {
		color: rgba(255, 255, 255, 0.72);
		font-size: 20rpx;
		font-weight: 800;
	}

	.summary-sub.is-income,
	.summary-value.is-income,
	.record-profit.is-income,
	.record-profit.is-stake {
		color: #DFC79E;
	}

	.summary-value.is-expense,
	.record-profit.is-expense {
		color: #ff4f62;
	}

	.profit-card {
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
	}

	.win-rate-box {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8rpx;
	}

	.win-rate-value {
		color: #ffffff;
		font-size: 34rpx;
		font-weight: 950;
	}

	.record-list,
	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.record-date-divider {
		display: flex;
		align-items: center;
		gap: 12rpx;
		color: rgba(255, 255, 255, 0.88);
		font-size: 22rpx;
		font-weight: 900;
	}

	.record-date-line {
		flex: 1;
		height: 1rpx;
		background: rgba(212, 175, 55, 0.22);
	}

	.record-card,
	.skeleton-card {
		display: flex;
		align-items: flex-start;
		gap: 18rpx;
		padding: 26rpx 24rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.record-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 20rpx;
		color: #DFC79E;
	}

	.record-custom-icon {
		font-size: 22px;
		line-height: 1;
	}

	.record-icon.is-win,
	.status-badge.is-win {
		background: rgba(212, 175, 55, 0.18);
		color: #DFC79E;
	}

	.record-icon.is-lost,
	.status-badge.is-lost {
		background: rgba(255, 79, 98, 0.16);
		color: #ff4f62;
	}

	.record-icon.is-pending,
	.status-badge.is-pending {
		background: rgba(212, 175, 55, 0.14);
		color: #DFC79E;
	}

	.record-icon.is-cancelled,
	.status-badge.is-cancelled {
		background: rgba(255, 255, 255, 0.08);
		color: rgba(255, 255, 255, 0.66);
	}

	.record-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.record-head,
	.record-meta,
	.record-extra,
	.ball-row {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.record-head {
		justify-content: space-between;
		align-items: flex-start;
	}

	.record-title-wrap {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10rpx;
		min-width: 0;
	}

	.record-title {
		color: #ffffff;
		font-size: 26rpx;
		font-weight: 900;
	}

	.record-period {
		padding: 4rpx 9rpx;
		border-radius: 7rpx;
		background: rgba(212, 175, 55, 0.12);
		color: #DFC79E;
		font-size: 18rpx;
		font-weight: 900;
	}

	.record-profit {
		flex-shrink: 0;
		color: #ffffff;
		font-size: 29rpx;
		font-weight: 950;
	}

	.record-meta,
	.record-extra {
		flex-wrap: wrap;
		color: rgba(223, 199, 158, 0.72);
		font-size: 21rpx;
		font-weight: 700;
	}

	.order-line {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		min-width: 0;
	}

	.order-label {
		flex-shrink: 0;
		color: rgba(223, 199, 158, 0.72);
		font-size: 21rpx;
		font-weight: 700;
	}

	.order-value {
		flex: 1;
		min-width: 0;
		color: #DFC79E;
		font-size: 21rpx;
		font-weight: 800;
		line-height: 1.35;
		word-break: break-all;
	}

	.status-badge {
		padding: 7rpx 12rpx;
		border-radius: 7rpx;
		font-size: 19rpx;
		font-weight: 900;
		line-height: 1;
	}

	.record-cancel-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		width: 100%;
		height: 56rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(212, 175, 55, 0.55);
		border-radius: 10rpx;
		color: #DFC79E;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	.record-cancel-btn.is-loading {
		opacity: 0.62;
	}

	.ball-row {
		flex-wrap: wrap;
	}

	.ball {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 44rpx;
		height: 44rpx;
		padding: 0 8rpx;
		border-radius: 50%;
		background: #d4af37;
		color: #1a1408;
		font-size: 22rpx;
		font-weight: 900;
	}

	.record-amount-wrap {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex-shrink: 0;
	}

	.record-expand-icon {
		color: #DFC79E;
		transition: transform 0.2s ease;
	}

	.record-expand-icon.is-open {
		transform: rotate(180deg);
	}

	/* 展开面板：与卡片同底色同边框、上边不留缝，视觉上是订单内部展开的明细 */
	.cx-panel {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
		margin-top: -14rpx;
		padding: 20rpx 24rpx 22rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-top: 0;
		background: #0a0a0a;
		box-shadow: inset 0 1rpx 0 rgba(212, 175, 55, 0.1);
		animation: cxPanelEnter 280ms ease both;
	}

	@keyframes cxPanelEnter {
		from {
			opacity: 0;
			transform: translateY(-10rpx);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.cx-row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 12rpx;
	}

	.cx-label {
		color: rgba(223, 199, 158, 0.72);
		font-size: 21rpx;
		font-weight: 700;
	}

	.cx-value {
		color: #ffffff;
		font-size: 21rpx;
		font-weight: 800;
	}

	.cx-muted {
		color: rgba(255, 255, 255, 0.5);
		font-size: 21rpx;
		font-weight: 700;
	}

	.cx-draw-balls {
		display: flex;
		flex-wrap: wrap;
		gap: 8rpx;
	}

	.cx-combo {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.cx-combo-count {
		color: #DFC79E;
		font-size: 22rpx;
		font-weight: 900;
	}

	.cx-combo-box {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10rpx;
		max-height: 520rpx;
		padding: 14rpx;
		box-sizing: border-box;
		overflow-x: hidden;
		overflow-y: auto;
		border: 1px solid rgba(212, 175, 55, 0.28);
		border-radius: 14rpx;
		background: rgba(0, 0, 0, 0.45);
		-webkit-overflow-scrolling: touch;
	}

	.cx-chip {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		padding: 10rpx 6rpx;
		border: 1px solid rgba(212, 175, 55, 0.4);
		border-radius: 999rpx;
		color: #DFC79E;
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.25;
		text-align: center;
		word-break: break-all;
	}

	.cx-combo-note {
		color: rgba(255, 255, 255, 0.55);
		font-size: 19rpx;
		font-weight: 700;
	}

	.is-cancelled-record .record-title,
	.is-cancelled-record .record-period,
	.is-cancelled-record .record-profit {
		text-decoration: line-through;
		opacity: 0.64;
	}

	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 520rpx;
		text-align: center;
	}

	.empty-icon-wrap {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 130rpx;
		height: 130rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.empty-svg-icon {
		font-size: 56px;
		color: #DFC79E;
		line-height: 1;
	}

	.empty-title {
		margin-top: 24rpx;
		color: #DFC79E;
		font-size: 30rpx;
		font-weight: 900;
	}

	.empty-desc {
		margin-top: 12rpx;
		color: rgba(255, 255, 255, 0.72);
		font-size: 23rpx;
		font-weight: 700;
	}

	.retry-btn {
		margin-top: 26rpx;
		padding: 18rpx 34rpx;
		border-radius: 999rpx;
		background: #d4af37;
		color: #1a1408;
		font-size: 24rpx;
		font-weight: 900;
	}

	.skeleton-line {
		height: 24rpx;
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.08);
	}

	.skeleton-line.title {
		width: 72%;
	}

	.skeleton-line.short {
		width: 44%;
		margin-top: 18rpx;
	}

	.bottom-pad {
		height: calc(64rpx + env(safe-area-inset-bottom));
	}
</style>
