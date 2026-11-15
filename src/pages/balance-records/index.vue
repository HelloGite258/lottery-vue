<template>
	<view class="records-page balance-records-page">
		<view class="page-bg"></view>

		<!-- 顶部导航：与首页 topbar 同一套（58px 高 / 左右 16px / 深黑金渐层 + 1px 金线）。
		     类名走 rec-* 命名空间：theme.css 里 html .page-header 会给页头套 tanchuang.webp 金框，
		     那几条带 !important，scoped 样式压不过，换类名是最稳的隔离方式。 -->
		<view class="rec-header">
			<button class="rec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#C8B08A"></uni-icons>
			</button>
			<view class="rec-copy">
				<text class="rec-title">{{ $t('balanceRecords.title') }}</text>
				<text class="rec-sub">{{ $t('balanceRecords.desc') }}</text>
			</view>
		</view>

		<scroll-view
			scroll-y
			class="content-scroll"
			lower-threshold="120"
			@scrolltolower="loadMore"
		>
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
					<view class="summary-card is-expense">
						<text class="summary-label">{{ $t('balanceRecords.summary.totalBet') }}</text>
						<text class="summary-value is-expense">{{ formatSignedSummary(summary.totalBet, 'expense') }}</text>
					</view>
					<view class="summary-card is-income">
						<text class="summary-label">{{ $t('balanceRecords.summary.totalPayout') }}</text>
						<text class="summary-value is-income">{{ formatSignedSummary(summary.totalPayout, 'income') }}</text>
					</view>
					<view :class="['summary-card', 'is-wide', summaryProfitLossTone]">
						<text class="summary-label">{{ $t('balanceRecords.summary.totalProfitLoss') }}</text>
						<text :class="['summary-value', summaryProfitLossTone]">{{ formatProfitLoss(summary.totalProfitLoss) }}</text>
					</view>
				</view>

				<view v-if="loading && list.length === 0" class="skeleton-list">
					<view v-for="i in 6" :key="i" class="skeleton-card">
						<view class="skeleton-line shimmer title"></view>
						<view class="skeleton-line shimmer short"></view>
					</view>
				</view>

				<view v-else-if="list.length === 0" class="empty-wrap">
					<view class="empty-icon-wrap">
						<text class="iconfont icon-emptylist empty-svg-icon"></text>
					</view>
					<text class="empty-title">{{ $t('balanceRecords.empty') }}</text>
					<text class="empty-desc">{{ $t('balanceRecords.emptyDesc') }}</text>
					<view class="retry-btn" @tap="refreshList">
						<text>{{ $t('promotions.retry') }}</text>
					</view>
				</view>

				<view v-else class="record-list">
					<block v-for="(item, index) in displayList" :key="item.txid || index">
						<view v-if="item.showDateHeader" class="record-date-divider">
							<text>{{ item.dateText }}</text>
							<view class="record-date-line"></view>
						</view>
						<view
							class="record-card"
							:style="getRecordEnterStyle(index)"
						>
							<view :class="['record-icon', 'is-' + item.amountTone]">
								<uni-icons :type="item.amountTone === 'expense' ? 'minus' : 'plus'" size="24" color="currentColor"></uni-icons>
							</view>
							<view class="record-main">
								<view class="record-top">
									<text class="record-title">{{ item.typeLabel }}</text>
									<text :class="['record-amount', 'is-' + item.amountTone]">{{ item.amountText }}</text>
								</view>
								<view class="record-meta">
									<view v-if="item.txid" class="record-txid-wrap" @tap.stop="copyTxid(item.txid)">
										<view class="record-copy-icon">
											<uni-icons custom-prefix="iconfont" type="icon-copy" size="12" color="currentColor"></uni-icons>
										</view>
										<text class="record-txid">{{ item.txid }}</text>
									</view>
									<text class="record-time">{{ item.timeText }}</text>
								</view>
							</view>
						</view>
					</block>

					<view class="load-state">
						<text v-if="loading">{{ $t('balanceRecords.loading') }}</text>
						<text v-else-if="finished">{{ $t('balanceRecords.noMore') }}</text>
						<text v-else>{{ $t('balanceRecords.pullMore') }}</text>
					</view>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { queryCoinTransactionLog } from '@/api/wallet.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { getWalletLogAmountTone, getWalletLogTypeLabel } from '@/constants/wallet-log-types.js'
	import { reLaunchWithProgress } from '@/utils/route-progress.js'

	export default {
		name: 'BalanceRecordsPage',
		data() {
			return {
				// 默认「近 7 天」而不是「今天」：录屏里看到用户反复点进记录页却总是空的 ——
				// 昨天的单子在今天筛选下不显示，而用户不会主动去点时间筛选
				searchType: 2,
				pageNo: 1,
				pageSize: 20,
				total: 0,
				list: [],
				summary: {
					totalBet: 0,
					totalPayout: 0,
					totalProfitLoss: 0
				},
				loading: false,
				finished: false
			}
		},
		computed: {
			filters() {
				void this.__localeVersion
				return [
					{ value: 0, label: this.$t('balanceRecords.filters.today') },
					{ value: 1, label: this.$t('balanceRecords.filters.yesterday') },
					{ value: 2, label: this.$t('balanceRecords.filters.last7') },
					{ value: 3, label: this.$t('balanceRecords.filters.last15') },
					{ value: 4, label: this.$t('balanceRecords.filters.last30') }
				]
			},
			displayList() {
				return this.list.map((item, index) => {
					const amountTone = getWalletLogAmountTone(item.opType, item.opAmount)
					const dateText = this.formatDate(item.opTime)
					const previous = index > 0 ? this.list[index - 1] : null
					const previousDateText = previous ? this.formatDate(previous.opTime) : ''
					return {
						...item,
						dateText,
						showDateHeader: index === 0 || dateText !== previousDateText,
						amountTone,
						typeLabel: getWalletLogTypeLabel(item.opType),
						timeText: this.formatTime(item.opTime),
						amountText: this.formatAmount(item.opAmount, amountTone)
					}
				})
			},
			summaryProfitLossTone() {
				const value = Number(this.summary.totalProfitLoss || 0)
				//持平(0)按盈利处理，避免出现第三种灰色态
				return value < 0 ? 'is-expense' : 'is-income'
			}
		},
		created() {
			this.bootRecords()
		},
		onShow() {
			this.bootRecords()
		},
		methods: {
			bootRecords() {
				if (!isLoggedIn(getAuthSession())) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						requireLoginOrLeave({ fallbackUrl: '/account' })
					}
					return
				}
				this._loginGateShown = false
				this.refreshList()
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/account' })
				}
			},
			changeFilter(value) {
				if (this.searchType === value) return
				this.searchType = value
				this.refreshList()
			},
			refreshList() {
				if (!isLoggedIn(getAuthSession())) return
				this.pageNo = 1
				this.finished = false
				this.loadList(true)
			},
			loadMore() {
				if (this.loading || this.finished) return
				this.pageNo += 1
				this.loadList(false)
			},
			async loadList(reset) {
				if (this.loading) return
				this.loading = true
				try {
					const page = await queryCoinTransactionLog({
						pageNo: this.pageNo,
						pageSize: this.pageSize,
						searchType: this.searchType
					})
					const pageData = page && page.page ? page.page : page
					const records = this.extractRecords(pageData)
					this.summary = this.extractSummary(page)
					this.total = Number(pageData && pageData.total) || 0
					this.list = reset ? records : this.list.concat(records)
					this.finished = records.length < this.pageSize || (this.total > 0 && this.list.length >= this.total)
				} catch (e) {
					if (!reset) this.pageNo -= 1
					uni.showToast({ title: (e && e.message) || this.$t('balanceRecords.loadFail'), icon: 'none' })
				} finally {
					this.loading = false
				}
			},
			extractRecords(page) {
				if (Array.isArray(page)) return page
				if (page && Array.isArray(page.records)) return page.records
				if (page && Array.isArray(page.list)) return page.list
				if (page && Array.isArray(page.rows)) return page.rows
				return []
			},
			extractSummary(data) {
				return {
					totalBet: data && data.totalBet != null ? data.totalBet : 0,
					totalPayout: data && data.totalPayout != null ? data.totalPayout : 0,
					totalProfitLoss: data && data.totalProfitLoss != null ? data.totalProfitLoss : 0
				}
			},
			getRecordEnterStyle(index) {
				const delay = Math.min(index, 10) * 46
				return {
					animationDelay: `${delay}ms`
				}
			},
			formatDate(value) {
				if (!value) return '--'
				const d = new Date(value)
				if (isNaN(d.getTime())) return String(value).slice(0, 10) || '--'
				const pad = n => String(n).padStart(2, '0')
				return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
			},
			formatTime(value) {
				if (!value) return '--'
				const d = new Date(value)
				if (isNaN(d.getTime())) return String(value)
				const pad = n => String(n).padStart(2, '0')
				return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
			},
			formatAmount(value, tone) {
				const num = Number(value || 0)
				const absText = Math.abs(num).toFixed(2)
				if (tone === 'expense') return `-${absText}`
				if (tone === 'income') return `+${absText}`
				return num.toFixed(2)
			},
			formatSignedSummary(value, tone) {
				const num = Math.abs(Number(value || 0))
				const prefix = tone === 'expense' ? '-' : '+'
				return `${prefix}${num.toFixed(2)}`
			},
			formatProfitLoss(value) {
				const num = Number(value || 0)
				if (num > 0) return `+${num.toFixed(2)}`
				if (num < 0) return num.toFixed(2)
				return '0.00'
			},
			copyTxid(txid) {
				if (!txid) return
				uni.setClipboardData({
					data: String(txid),
					success: () => {
						uni.showToast({ title: this.$t('balanceRecords.copied'), icon: 'none' })
					}
				})
			}
		}
	}
</script>

<style>
	page {
		background: transparent;
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	.records-page {
		position: relative;
		height: 100%;
		min-height: 0;
		background: transparent;
		color: #ffffff;
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: transparent;
		pointer-events: none;
	}

	/* 顶部导航：与首页 .lobby-topbar 完全对齐 —— 58px 高、左右 16px、深黑金渐层 + 底部 1px 金线。
	   左侧返回键按首页菜单键的尺寸做成 28×28 纯图标（20px 图标 + 4px padding），
	   所以标题的 x 也是 16 + 28 + 12 = 56，跟首页 logo 的左边界同一条竖线。 */
	.rec-header {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		height: calc(58px + env(safe-area-inset-top));
		margin: 0 auto;
		padding: env(safe-area-inset-top) 16px 0;
		border-bottom: 1px solid rgba(212, 175, 115, 0.12);
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(212, 175, 115, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #161514 0%, #0B0B0D 100%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
	}

	.rec-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		width: 28px;
		height: 28px;
		padding: 4px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: #C8B08A;
	}

	.rec-back:active {
		background: rgba(255, 255, 255, 0.06);
	}

	.rec-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.rec-title {
		display: block;
		color: #E2D4BC;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.rec-sub {
		display: block;
		overflow: hidden;
		color: #8C8275;
		font-size: 11px;
		font-weight: 500;
		line-height: 1.2;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100%;
		background: transparent;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 16px 0;
	}

	.filter-scroll {
		width: 100%;
		margin-bottom: 22rpx;
		white-space: nowrap;
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	.filter-scroll::-webkit-scrollbar,
	.filter-scroll ::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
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
		color: #f6d98a;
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
		gap: 10rpx;
		min-width: 0;
		padding: 22rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
	}

	.summary-card.is-income,
	.summary-card.is-expense {
		border-color: rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.summary-card.is-wide {
		grid-column: 1 / -1;
	}

	.summary-label {
		color: #f6d98a;
		font-size: 21rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.summary-value {
		color: #ffffff;
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	.summary-value.is-income {
		color: #f6d98a;
	}

	.summary-value.is-expense {
		color: #ff4f62;
	}

	.summary-value.is-neutral {
		color: #ffffff;
	}

	.record-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.record-date-divider {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin: 16rpx 0 12rpx;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	.record-date-line {
		flex: 1;
		height: 1rpx;
		background: rgba(var(--th-steel-2-rgb), 0.2);
	}

	.record-card {
		display: flex;
		align-items: center;
		gap: 18rpx;
		padding: 22rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		opacity: 0;
		transform: translateY(-18rpx) scale(0.985);
		animation: recordEnter 520ms cubic-bezier(0.2, 1.45, 0.34, 1) both;
	}

	.record-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border-radius: 20rpx;
	}

	.record-icon.is-income {
		background: rgba(var(--th-accent-rgb), 0.18);
		color: var(--th-accent-14);
	}

	.record-icon.is-expense {
		background: rgba(var(--th-danger-rgb), 0.17);
		color: var(--th-danger);
	}

	.record-icon.is-neutral {
		background: rgba(var(--th-blue-soft-rgb), 0.18);
		color: var(--th-blue);
	}

	.record-main {
		flex: 1;
		min-width: 0;
	}

	.record-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
	}

	.record-title {
		flex: 1;
		min-width: 0;
		color: rgba(var(--th-ink-rgb), 0.92);
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1.2;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.record-amount {
		flex-shrink: 0;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.record-amount.is-income {
		color: var(--th-accent-14);
	}

	.record-amount.is-expense {
		color: var(--th-danger);
	}

	.record-amount.is-neutral {
		color: rgba(var(--th-tx-rgb), 0.92);
	}

	.record-meta {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-top: 10rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.record-txid-wrap {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex: 1;
		min-width: 0;
	}

	.record-copy-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.85);
	}

	.record-txid {
		display: block;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.record-time {
		flex-shrink: 0;
	}

	.load-state {
		display: flex;
		justify-content: center;
		padding: 24rpx 0 6rpx;
		color: rgba(var(--th-tx-rgb), 0.36);
		font-size: 22rpx;
		font-weight: 800;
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
		border-radius: 0;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.empty-svg-icon {
		font-size: 56px;
		color: #f6d98a;
		line-height: 1;
	}

	.empty-title {
		margin-top: 24rpx;
		color: #f6d98a;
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

	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.skeleton-card {
		padding: 24rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 18rpx;
		background: rgba(var(--th-panel-rgb), 0.9);
	}

	.skeleton-line {
		height: 24rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.skeleton-line.title {
		width: 72%;
	}

	.skeleton-line.short {
		width: 44%;
		margin-top: 18rpx;
	}

	.shimmer {
		position: relative;
		overflow: hidden;
	}

	.shimmer::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, transparent, rgba(var(--th-ink-rgb), 0.08), transparent);
		transform: translateX(-100%);
		animation: shimmer 1.2s infinite;
	}

	@keyframes shimmer {
		to {
			transform: translateX(100%);
		}
	}

	@keyframes recordEnter {
		0% {
			opacity: 0;
			transform: translateY(-22rpx) scale(0.985);
		}

		68% {
			opacity: 1;
			transform: translateY(5rpx) scale(1.01);
		}

		100% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	.bottom-pad {
		height: calc(64rpx + env(safe-area-inset-bottom));
	}
</style>
