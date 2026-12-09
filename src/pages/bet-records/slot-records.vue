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
				<view class="summary-card is-wide profit-card">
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
				<block v-for="(item, index) in displayList" :key="item.roundNo || index">
					<view v-if="item.showDateHeader" class="record-date-divider">
						<text>{{ item.dateText }}</text>
						<view class="record-date-line"></view>
					</view>
					<view :class="['record-card', item.statusTone]">
						<view :class="['record-icon', item.statusTone]">
							<uni-icons :type="item.statusIcon" size="22" color="currentColor"></uni-icons>
						</view>
						<view class="record-main">
							<view class="record-head">
								<view class="record-title-wrap">
									<text class="record-title">{{ $t('betRecordsPage.kinds.slots') }}</text>
									<text class="record-period" @tap.stop="copyOrderNo(item.roundNo)">#{{ item.roundNo || '--' }}</text>
								</view>
								<text :class="['record-profit', item.amountTone]">{{ item.amountText }}</text>
							</view>
							<view class="record-meta">
								<view :class="['status-badge', item.statusTone]">
									<text>{{ item.winStatusText }}</text>
								</view>
								<text>{{ item.timeText }}</text>
							</view>
							<view class="record-extra">
								<text>{{ $t('betRecordsPage.stake') }} {{ formatMoney(item.betAmount) }}</text>
								<text>{{ $t('betRecordsPage.payout') }} {{ formatMoney(item.payoutAmount) }}</text>
							</view>
						</view>
					</view>
				</block>
			</view>
			<view class="bottom-pad"></view>
		</view>
	</scroll-view>
</template>

<script>
	import { querySlotBettingHistory } from '@/api/order.js'

	function dayText(value) {
		const match = String(value || '').match(/(\d{4}-\d{2}-\d{2})/)
		return match ? match[1] : '--'
	}

	function timeText(value) {
		const match = String(value || '').match(/(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/)
		if (match) return `${match[1].slice(5)} ${match[2]}`
		return dayText(value)
	}

	export default {
		name: 'SlotBetRecords',
		data() {
			return {
				searchType: 2,
				loading: false,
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
					const dateText = dayText(item.create_time)
					const previous = index > 0 ? dayText(this.list[index - 1].create_time) : ''
					const bet = Number(item.money) || 0
					const payout = Number(item.true_money) || 0
					const profit = payout - bet
					const won = payout > 0
					return {
						roundNo: item.add_order || '',
						betAmount: bet,
						payoutAmount: payout,
						dateText,
						timeText: timeText(item.create_time),
						showDateHeader: index === 0 || dateText !== previous,
						winStatusText: this.$t(won ? 'betRecordsPage.winStatus.win' : 'betRecordsPage.winStatus.lost'),
						statusTone: won ? 'is-win' : 'is-lost',
						statusIcon: won ? 'checkmarkempty' : 'closeempty',
						amountTone: profit > 0 ? 'is-income' : (profit < 0 ? 'is-expense' : 'is-neutral'),
						amountText: this.formatSignedMoney(profit)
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
			async loadList() {
				this.loading = true
				try {
					const data = await querySlotBettingHistory({ time: this.searchType })
					const list = data && Array.isArray(data.list) ? data.list : []
					const winCount = list.filter((item) => Number(item && item.true_money) > 0).length
					this.list = list
					this.summary = {
						totalBet: Number(data && data.take_total) || 0,
						totalWin: Number(data && data.total_add) || 0,
						winLose: Number(data && data.take_profit) || 0,
						betCount: list.length,
						winCount,
						winRate: list.length ? (winCount / list.length) * 100 : 0
					}
				} catch (e) {
					this.list = []
					this.summary = {
						totalBet: 0,
						totalWin: 0,
						winLose: 0,
						betCount: 0,
						winCount: 0,
						winRate: 0
					}
				} finally {
					this.loading = false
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
		border: 1px solid rgba(63, 145, 204, 0.45);
		border-radius: 999rpx;
		background: #0a0a0a;
		color: #82E0F2;
		font-size: 22rpx;
		font-weight: 900;
	}

	.filter-chip.is-active {
		border-color: #3F91CC;
		background: #3F91CC;
		color: #0C1016;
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
		border: 1px solid rgba(63, 145, 204, 0.45);
		background: #0a0a0a;
	}

	.summary-card.is-wide {
		grid-column: 1 / -1;
	}

	.summary-label {
		color: #82E0F2;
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
	.record-profit.is-income {
		color: #82E0F2;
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
		background: rgba(63, 145, 204, 0.22);
	}

	.record-card,
	.skeleton-card {
		display: flex;
		align-items: flex-start;
		gap: 18rpx;
		padding: 26rpx 24rpx;
		border: 1px solid rgba(63, 145, 204, 0.45);
		background: #0a0a0a;
	}

	.record-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(63, 145, 204, 0.45);
		border-radius: 20rpx;
		color: #82E0F2;
	}

	.record-icon.is-win,
	.status-badge.is-win {
		background: rgba(63, 145, 204, 0.18);
		color: #82E0F2;
	}

	.record-icon.is-lost,
	.status-badge.is-lost {
		background: rgba(255, 79, 98, 0.16);
		color: #ff4f62;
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
	.record-extra {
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
		max-width: 280rpx;
		padding: 4rpx 9rpx;
		border-radius: 7rpx;
		background: rgba(63, 145, 204, 0.12);
		color: #82E0F2;
		font-size: 18rpx;
		font-weight: 900;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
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
		color: rgba(130, 224, 242, 0.72);
		font-size: 21rpx;
		font-weight: 700;
	}

	.status-badge {
		padding: 7rpx 12rpx;
		border-radius: 7rpx;
		font-size: 19rpx;
		font-weight: 900;
		line-height: 1;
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
		border: 1px solid rgba(63, 145, 204, 0.45);
		background: #0a0a0a;
	}

	.empty-svg-icon {
		font-size: 56px;
		color: #82E0F2;
		line-height: 1;
	}

	.empty-title {
		margin-top: 24rpx;
		color: #82E0F2;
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
		background: #3F91CC;
		color: #0C1016;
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
