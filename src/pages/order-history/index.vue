<template>
	<view class="records-page order-history-page">
		<view class="page-bg"></view>

		<!-- 顶部导航：与首页 topbar 同一套（58px 高 / 左右 16px / 深黑金渐层 + 1px 金线）。
		     类名走 rec-* 命名空间：theme.css 里 html .page-header 会给页头套  金框，
		     那几条带 !important，scoped 样式压不过，换类名是最稳的隔离方式。 -->
		<view class="rec-header">
			<button class="rec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#8DAEC5"></uni-icons>
			</button>
			<view class="rec-copy">
				<text class="rec-title">{{ $t('orderHistory.title') }}</text>
				<text class="rec-sub">{{ $t('orderHistory.desc') }}</text>
			</view>
		</view>

		<scroll-view
			scroll-y
			class="content-scroll"
			@scrolltolower="loadMore"
		>
			<view class="page-content">
				<scroll-view scroll-x class="filter-scroll" show-scrollbar="false">
					<view class="filter-row">
						<view
							v-for="item in timeOptions"
							:key="item.value"
							:class="['filter-chip', { 'is-active': selectedTime === item.value }]"
							@tap="onTimeChange(item.value)"
						>
							<text>{{ item.label }}</text>
						</view>
					</view>
				</scroll-view>

				<view class="type-filter-row">
					<view
						v-for="item in typeOptions"
						:key="String(item.value)"
						:class="['type-chip', { 'is-active': selectedType === item.value }]"
						@tap="onTypeChange(item.value)"
					>
						<text>{{ item.label }}</text>
					</view>
				</view>

				<view class="summary-grid">
					<view class="summary-card is-income">
						<text class="summary-label">{{ $t('orderHistory.totalDeposit') }}</text>
						<text class="summary-value is-income">{{ formatMoney(summary.total_add) }}</text>
					</view>
					<view class="summary-card is-expense">
						<text class="summary-label">{{ $t('orderHistory.totalWithdraw') }}</text>
						<text class="summary-value is-expense">{{ formatMoney(summary.take_total) }}</text>
					</view>
					<view :class="['summary-card', 'is-wide', profitTone]">
						<text class="summary-label">{{ $t('orderHistory.totalProfit') }}</text>
						<text :class="['summary-value', profitTone]">{{ profitText }}</text>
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
					<text class="empty-title">{{ $t('orderHistory.empty') }}</text>
					<text class="empty-desc">{{ $t('orderHistory.desc') }}</text>
					<view class="retry-btn" @tap="fetchData">
						<text>{{ $t('promotions.retry') }}</text>
					</view>
				</view>

				<view v-else class="record-list">
					<block v-for="(item, index) in displayList" :key="item.id || item.rawOrderNo || index">
						<view v-if="item.showDateHeader" class="record-date-divider">
							<text>{{ item.dateText }}</text>
							<view class="record-date-line"></view>
						</view>
						<view
							class="record-card"
							:style="getRecordEnterStyle(index)"
						>
							<view :class="['record-icon', item.isDeposit ? 'is-income' : 'is-expense']">
								<uni-icons :type="item.isDeposit ? 'download' : 'upload'" size="24" color="currentColor"></uni-icons>
							</view>
							<view class="record-main">
								<view class="record-top">
									<text class="record-title">{{ item.typeLabel }}</text>
									<text :class="['record-amount', item.isDeposit ? 'is-income' : 'is-expense', item.amountStatusClass]">{{ item.amountText }}</text>
								</view>
								<view class="record-meta">
									<view class="record-order-wrap">
										<text class="record-order">{{ item.orderText }}</text>
									</view>
									<text class="record-time">{{ item.timeText }}</text>
								</view>
								<view class="record-extra">
									<text v-if="item.cardText" class="record-card-text">{{ item.cardText }}</text>
									<view class="record-extra-spacer"></view>
									<text
										v-if="item.actualAmountText"
										class="record-actual"
									>
										{{ item.actualAmountText }}
									</text>
									<view :class="['status-badge', item.statusClass]">
										<text class="status-text">{{ item.statusText }}</text>
									</view>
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
	import { getOrderHistory } from '@/api/order.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { reLaunchWithProgress } from '@/utils/route-progress.js'

	/**
	 * 订单状态约定：0=审核中，1=已通过，2=已拒绝。
	 * 除 2 以外的所有值（0、空值、NaN、以及服务端将来新增的状态）一律按「审核中」显示。
	 * 宁可让玩家多等一会儿，也不能把还在走流程的单子误报成「已拒绝」——
	 * 之前用「非 0 非 1 即拒绝」的兜底写法，任何新状态都会变成红字拒绝，属于误导。
	 */
	const ORDER_STATUS = {
		REVIEWING: 0,
		SUCCESS: 1,
		REJECTED: 2
	}

	export default {
		name: 'OrderHistoryPage',
		data() {
			return {
				loading: false,
				// 默认「近 7 天」而不是「今天」：录屏里看到用户反复点进记录页却总是空的 ——
				// 昨天的单子在今天筛选下不显示，而用户不会主动去点时间筛选
				selectedTime: 2,
				selectedType: 1,
				pageNo: 1,
				pageSize: 20,
				total: 0,
				finished: false,
				summary: {
					total_add: 0,
					take_total: 0,
					take_profit: 0
				},
				list: []
			}
		},
		computed: {
			timeOptions() {
				void this.__localeVersion
				return [
					{ value: 0, label: this.$t('orderHistory.today') },
					{ value: 1, label: this.$t('orderHistory.yesterday') },
					{ value: 2, label: this.$t('orderHistory.last7days') },
					{ value: 3, label: this.$t('orderHistory.last15days') },
					{ value: 4, label: this.$t('orderHistory.last30days') }
				]
			},
			// 后端 OrderHistory 的 type 必传，只有 1=充值 / 2=提现 两种查询，
			// 不存在「全部」查询（参考项目里「所有类型」也是注释掉的），所以没有全部按钮。
			typeOptions() {
				void this.__localeVersion
				return [
					{ value: 1, label: this.$t('orderHistory.deposit') },
					{ value: 2, label: this.$t('orderHistory.withdraw') }
				]
			},
			profitTone() {
				const profit = Number(this.summary.take_profit || 0)
				//持平(0)按盈利处理，避免出现第三种灰色态
				return Number(profit) < 0 ? 'is-profit-negative' : 'is-profit-positive'
			},
			profitText() {
				const profit = Number(this.summary.take_profit || 0)
				if (profit > 0) return `+${this.formatMoney(profit)}`
				if (profit < 0) return `-${this.formatMoney(Math.abs(profit))}`
				return this.formatMoney(0)
			},
			displayList() {
				void this.__localeVersion
				return this.list.map((item, index) => {
					const isDeposit = this.isDeposit(item)
					const money = this.formatMoney(item.money)
					const status = Number(item.status)
					const trueMoneyVisible = !isDeposit && status === ORDER_STATUS.SUCCESS && item.true_money != null && String(item.true_money) !== String(item.money)
					const dateText = this.formatDate(item.create_time)
					const previous = index > 0 ? this.list[index - 1] : null
					const previousDateText = previous ? this.formatDate(previous.create_time) : ''
					return {
						...item,
						dateText,
						showDateHeader: index === 0 || dateText !== previousDateText,
						isDeposit,
						typeLabel: isDeposit ? this.$t('orderHistory.deposit') : this.$t('orderHistory.withdraw'),
						amountText: money,
						rawOrderNo: this.rawOrderNo(item),
						orderText: this.orderNo(item),
						timeText: item.create_time || '--',
						cardText: item.card ? this.maskedCard(item.card) : '',
						actualAmountText: trueMoneyVisible
							? `${this.$t('orderHistory.actualAmount')} ${this.formatMoney(item.true_money)}`
							: '',
						isRejected: status === ORDER_STATUS.REJECTED,
						amountStatusClass: this.amountStatusClass(status),
						statusText: this.statusText(item.status),
						statusClass: this.statusClass(item.status)
					}
				})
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
			onTimeChange(value) {
				if (this.selectedTime === value) return
				this.selectedTime = value
				this.refreshList()
			},
			onTypeChange(value) {
				if (this.selectedType === value) return
				this.selectedType = value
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
			async fetchData() {
				this.refreshList()
			},
			async loadList(reset) {
				if (this.loading) return
				this.loading = true
				const params = {
					time: this.selectedTime,
					type: this.selectedType,
					accountType: 0,
					pageNo: this.pageNo,
					pageSize: this.pageSize
				}
				try {
					const res = await getOrderHistory(params)
					const data = (res && res.data) ? res.data : res
					const pageData = data && data.page ? data.page : data
					const records = this.extractRecords(pageData)
					this.total = Number(pageData && pageData.total) || 0
					this.list = reset ? records : this.list.concat(records)
					this.finished = records.length < this.pageSize || (this.total > 0 && this.list.length >= this.total)
					this.summary = {
						total_add: data && data.total_add ? data.total_add : 0,
						take_total: data && data.take_total ? data.take_total : 0,
						take_profit: data && data.take_profit ? data.take_profit : 0
					}
				} catch (e) {
					if (!reset) this.pageNo -= 1
					uni.showToast({ title: this.$t('orderHistory.loadFail'), icon: 'none', duration: 2500 })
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
			isDeposit(item) {
				if (Number(item.orderType) === 1) return true
				if (Number(item.orderType) === 2) return false
				if (item.add_order) return true
				if (item.take_order) return false
				return Number(this.selectedType) === 1
			},
			rawOrderNo(item) {
				if (Number(item.orderType) === 1) return item.add_order || item.take_order || ''
				if (Number(item.orderType) === 2) return item.add_order || item.take_order || ''
				return item.add_order || item.take_order || ''
			},
			orderNo(item) {
				const no = this.rawOrderNo(item)
				if (!no) return '--'
				return no.length > 24 ? no.slice(0, 10) + '...' + no.slice(-8) : no
			},
			maskedCard(card) {
				const s = String(card || '')
				if (!s) return ''
				if (s.length <= 8) return s
				return s.slice(0, 4) + ' **** ' + s.slice(-4)
			},
			formatMoney(val) {
				const n = Number(val || 0)
				return `$${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
			},
			statusText(status) {
				const normalized = Number(status)
				if (normalized === ORDER_STATUS.SUCCESS) return this.$t('orderHistory.statusSuccess')
				if (normalized === ORDER_STATUS.REJECTED) return this.$t('orderHistory.statusFailed')
				return this.$t('orderHistory.statusReviewing')
			},
			statusClass(status) {
				const normalized = Number(status)
				if (normalized === ORDER_STATUS.SUCCESS) return 'is-success'
				if (normalized === ORDER_STATUS.REJECTED) return 'is-failed'
				return 'is-reviewing'
			},
			amountStatusClass(status) {
				const normalized = Number(status)
				if (normalized === ORDER_STATUS.SUCCESS) return 'is-success-amount'
				if (normalized === ORDER_STATUS.REJECTED) return 'is-rejected'
				return 'is-reviewing-amount'
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/account' })
				}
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
		border-bottom: 1px solid rgba(120, 171, 207, 0.12);
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(120, 171, 207, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #141516 0%, #0B0B0D 100%);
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
		color: #8DAEC5;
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
		color: #B4D6DD;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.rec-sub {
		display: block;
		overflow: hidden;
		color: #76828B;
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
		margin-bottom: 14rpx;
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

	.filter-chip,
	.type-chip {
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

	.filter-chip.is-active,
	.type-chip.is-active {
		border-color: #3F91CC;
		background: #3F91CC;
		color: #0C1016;
	}

	.type-filter-row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12rpx;
		margin-bottom: 20rpx;
	}

	.type-chip {
		padding: 0 8rpx;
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
		border: 1px solid rgba(63, 145, 204, 0.45);
		border-radius: 0;
		background: #0a0a0a;
	}

	.summary-card.is-income,
	.summary-card.is-profit-positive,
	.summary-card.is-expense,
	.summary-card.is-profit-negative {
		border-color: rgba(63, 145, 204, 0.45);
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
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	.summary-value.is-income,
	.summary-value.is-profit-positive {
		color: #82E0F2;
	}

	.summary-value.is-expense {
		color: #ffffff;
	}

	.summary-value.is-neutral {
		color: #ffffff;
	}

	.summary-value.is-profit-negative {
		color: #ff4f62;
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
		margin: 8rpx 0 -2rpx;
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
		border: 1px solid rgba(63, 145, 204, 0.45);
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

	.record-icon.is-income,
	.record-icon.is-expense {
		border: 1px solid rgba(63, 145, 204, 0.45);
		background: #111111;
		color: #82E0F2;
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
		color: #82E0F2;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1.2;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.record-amount {
		flex-shrink: 0;
		color: #ffffff;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.record-amount.is-income,
	.record-amount.is-success-amount {
		color: #82E0F2;
	}

	.record-amount.is-expense,
	.record-amount.is-reviewing-amount {
		color: #ffffff;
	}

	.record-amount.is-rejected {
		color: rgba(255, 255, 255, 0.55);
		text-decoration: line-through;
		text-decoration-thickness: 2rpx;
	}

	.record-meta,
	.record-extra {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-top: 10rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.record-order-wrap {
		flex: 1;
		min-width: 0;
	}

	.record-order,
	.record-card-text,
	.record-actual {
		display: block;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.record-time {
		flex-shrink: 0;
	}

	.record-card-text {
		flex: 1;
	}

	.record-extra-spacer {
		flex: 1;
		min-width: 0;
	}

	.record-actual {
		flex-shrink: 0;
	}

	.status-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		height: 36rpx;
		padding: 0 14rpx;
		border: 1rpx solid transparent;
		border-radius: 999rpx;
	}

	.status-badge.is-pending {
		border-color: rgba(19, 150, 243, 0.28);
		background: rgba(19, 150, 243, 0.14);
	}

	.status-badge.is-reviewing {
		border-color: rgba(74, 174, 245, 0.34);
		background: rgba(74, 174, 245, 0.15);
	}

	.status-badge.is-success {
		border-color: rgba(var(--th-accent-rgb), 0.28);
		background: rgba(var(--th-accent-rgb), 0.14);
	}

	.status-badge.is-failed {
		border-color: rgba(var(--th-red-2-rgb), 0.28);
		background: rgba(var(--th-red-2-rgb), 0.14);
	}

	.status-text {
		font-size: 19rpx;
		font-weight: 900;
		line-height: 1;
	}

	.is-pending .status-text {
		color: #0D93F2;
	}

	.is-reviewing .status-text {
		color: #50B1F6;
	}

	.is-success .status-text {
		color: var(--th-accent);
	}

	.is-failed .status-text {
		color: var(--th-danger);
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

	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.skeleton-card {
		padding: 24rpx;
		border: 1px solid rgba(63, 145, 204, 0.45);
		border-radius: 0;
		background: #0a0a0a;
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
