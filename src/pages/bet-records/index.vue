<template>
	<view :class="['records-page bet-records-page', { 'is-embedded': embedded }]">
		<view class="page-bg"></view>

		<!-- 内嵌模式(solo 页右侧抽屉等):宿主自带标题/关闭,不渲染整页大头部 -->
		<!-- 顶部导航：与首页 topbar 同一套（58px 高 / 左右 16px / 深黑金渐层 + 1px 金线）。
		     类名走 rec-* 命名空间：theme.css 里 html .page-header 会给页头套 tanchuang.webp 金框，
		     那几条带 !important，scoped 样式压不过，换类名是最稳的隔离方式。 -->
		<view v-if="!embedded" class="rec-header">
			<button class="rec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#C8B08A"></uni-icons>
			</button>
			<view class="rec-copy">
				<text class="rec-title">{{ $t('account.betRecords') }}</text>
				<text class="rec-sub">{{ $t('betRecordsPage.desc') }}</text>
			</view>
		</view>

		<view v-if="!embedded" class="record-kind-tabs">
			<view
				v-for="tab in kindTabs"
				:key="tab.key"
				:class="['record-kind-tab', { 'is-active': recordKind === tab.key }]"
				@tap="selectKind(tab.key)"
			>
				<text class="record-kind-text">{{ tab.label }}</text>
			</view>
		</view>

		<scroll-view
			v-if="embedded || recordKind === 'tris'"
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
					<view class="summary-card is-bet">
						<view class="summary-title-row">
							<text class="summary-label">{{ $t('betRecordsPage.totalBet') }}</text>
						</view>
						<text class="summary-value">{{ formatMoney(summary.totalBet) }}</text>
						<text class="summary-sub">{{ summary.betCount || 0 }} {{ $t('betRecordsPage.betUnit') }}</text>
					</view>
					<view class="summary-card is-win-card">
						<view class="summary-title-row">
							<text class="summary-label">{{ $t('betRecordsPage.totalWin') }}</text>
						</view>
						<text class="summary-value is-income">{{ formatMoney(summary.totalWin) }}</text>
						<text class="summary-sub is-income">{{ summary.winCount || 0 }} {{ $t('betRecordsPage.winUnit') }}</text>
					</view>
					<view :class="['summary-card', 'is-wide', 'profit-card', profitCardTone]">
						<view class="profit-left">
							<text
								v-if="profitIcon"
								:class="['iconfont', profitIcon, 'profit-trend-icon']"
							></text>
							<view class="profit-copy">
								<text class="summary-label">{{ $t('betRecordsPage.periodProfit') }}</text>
								<text :class="['summary-value', winLoseTone]">{{ formatSignedMoney(summary.winLose) }}</text>
							</view>
						</view>
						<view class="win-rate-box">
							<text class="summary-label">{{ $t('betRecordsPage.winRate') }}</text>
							<text :class="['win-rate-value', winRateTone]">{{ formatRate(summary.winRate) }}</text>
						</view>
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
					<text class="empty-title">{{ $t('betRecordsPage.emptyTitle') }}</text>
					<text class="empty-desc">{{ $t('betRecordsPage.emptyDesc') }}</text>
					<view class="retry-btn" @tap="refreshAll">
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
						:class="['record-card', item.statusTone, { 'is-cancelled-record': item.isCancel }]"
						:style="getRecordEnterStyle(index)"
						@tap="toggleOrderExpand(item)"
					>
						<view :class="['record-icon', item.statusTone]">
							<text
								v-if="item.statusCustomIcon"
								:class="['iconfont', item.statusIcon, 'record-custom-icon']"
							></text>
							<uni-icons
								v-else
								:type="item.statusIcon"
								size="24"
								color="currentColor"
							></uni-icons>
            </view>
						<view class="record-main">
							<view class="record-head">
								<view class="record-title-wrap">
									<text class="record-title">{{ getRecordTitle(item) }}</text>
									<text class="record-period">#{{ item.periodNo || '--' }}</text>
								</view>
								<view class="record-amount-wrap">
									<text :class="['record-profit', item.amountTone]">{{ item.amountText }}</text>
									<uni-icons
										:class="['record-expand-icon', { 'is-open': isOrderExpanded(item.id) }]"
										type="bottom"
										size="12"
										color="#C8B08A"
									></uni-icons>
								</view>
							</view>
							<view class="record-meta">
								<view :class="['status-badge', item.statusTone]">
									<text>{{ item.winStatusText }}</text>
								</view>
								<text class="record-time">{{ formatTime(item.createTime) }}</text>
							</view>
							<view
								v-if="item.canCancel"
								:class="['record-cancel-btn', { 'is-loading': cancelingOrderId === item.id }]"
								@tap.stop="confirmCancelOrder(item)"
							>
								<uni-icons type="closeempty" size="12" color="currentColor"></uni-icons>
								<text>{{ $t('betRecordsPage.cancelAction') }}</text>
							</view>
						</view>
					</view>
					<view
						v-if="isOrderExpanded(item.id)"
						class="order-expand-panel"
					>
						<view class="expand-meta">
							<view class="expand-row">
								<text class="expand-label">{{ isRaceItem(item) ? $t('racing.arrivalOrder') : $t('betRecordsPage.drawNumbers') }}</text>
								<view v-if="getResultBalls(item).length" class="draw-result-balls">
									<text
										v-for="(ball, numIndex) in getResultBalls(item)"
										:key="numIndex"
										class="draw-result-ball"
										:style="ball.style"
									>{{ ball.text }}</text>
									<text
										v-if="hasMpResult(item)"
										:class="['draw-mp-ball', isMpHit(item) ? 'is-hit' : 'is-miss']"
									>{{ isMpHit(item) ? '✓' : '×' }}</text>
								</view>
								<text v-else class="expand-muted">{{ $t('betRecordsPage.pendingDraw') }}</text>
							</view>
							<view class="expand-row">
								<text class="expand-label">{{ $t('betRecordsPage.orderNo') }}</text>
								<view class="order-copy" @tap.stop="copyOrderNo(item.orderNo)">
									<text class="order-copy-text">{{ item.orderNo || '--' }}</text>
									<uni-icons custom-prefix="iconfont" type="icon-copy" size="12" color="rgba(var(--th-tx-rgb), 0.85)"></uni-icons>
								</view>
							</view>
						</view>

						<view class="detail-list">
							<view
								v-if="getDetailState(item.id).loading && !getDetailState(item.id).records.length"
								class="detail-state"
							>{{ $t('betRecordsPage.detailLoading') }}</view>
							<view
								v-else-if="!getDetailState(item.id).records.length"
								class="detail-state"
							>{{ $t('betRecordsPage.detailEmpty') }}</view>
							<view
								v-for="detail in formatDetailList(item.id)"
								:key="detail.id"
								:class="['detail-card', detail.statusTone, { 'is-cancelled-record': detail.isCancel }]"
								@tap.stop="detail.race ? null : openNumberModal(detail)"
							>
								<text v-if="detail.mergeMode" class="detail-merge-tag">{{ $t('bet.mergeTag') }}</text>
								<view class="detail-line">
									<view class="detail-title-row">
										<text class="detail-play">{{ detail.playTitle }}</text>
										<text :class="['detail-status', detail.statusTone]">{{ detail.statusText }}</text>
									</view>
									<text :class="['detail-profit', detail.amountTone]">{{ detail.amountText }}</text>
								</view>
								<view class="detail-line">
									<view v-if="detail.display && detail.display.numberGroups.length" class="detail-num-groups">
										<template v-for="(group, gi) in detail.display.numberGroups">
											<view v-if="group.length > 1 && (detail.display.numberGroups.length > 1 || detail.display.mergeNumbers)" :key="'chip-' + gi" class="detail-num-chip">
												<text>{{ group.join('') }}</text>
											</view>
											<view v-else :key="'ball-' + gi" class="detail-num-group">
												<view v-for="(d, di) in group" :key="di" class="slip-num-ball">
													<text class="slip-num-text">{{ d }}</text>
												</view>
											</view>
										</template>
									</view>
									<view v-else-if="detail.display && detail.display.badges.length" class="slip-type-bet-items">
										<template v-for="(badge, bi) in detail.display.badges" :key="bi">
											<text v-if="badge.op" :class="['slip-dt-operator', badge.cls]">{{ badge.text }}</text>
											<text v-else :class="['slip-type-bet-item', badge.cls]">{{ badge.text }}</text>
										</template>
									</view>
									<view v-else-if="detail.race" class="detail-race">
										<template v-for="(part, pi) in detail.race.parts" :key="pi">
											<text
												v-if="part.type === 'car'"
												class="race-chip"
												:style="{ background: part.car.color }"
											>{{ part.car.num }}</text>
											<text v-else class="detail-summary detail-race-text">{{ part.text }}</text>
										</template>
									</view>
									<text v-else-if="!detail.display" class="detail-summary">{{ detail.summaryText }}</text>
									<view v-if="!detail.isCancel && !detail.race" class="detail-more">{{ $t('betRecordsPage.viewNumbers') }}</view>
								</view>
								<view v-if="detail.display && detail.display.numberGroups.length && (detail.display.badges.length || detail.display.numberTotal)" class="slip-type-bet-items">
									<template v-for="(badge, bi) in detail.display.badges" :key="'b' + bi">
										<text v-if="badge.op" :class="['slip-dt-operator', badge.cls]">{{ badge.text }}</text>
										<text v-else :class="['slip-type-bet-item', badge.cls]">{{ badge.text }}</text>
									</template>
									<!-- 号码总数角标：仅 1 个号码时不显示（×1 无意义）；×2 起 = 一共买了几个号码，点「查看号码」看全部 -->
									<text
										v-if="detail.display.numberTotal > 1"
										class="slip-type-bet-item slip-merge-count"
									>×{{ detail.display.numberTotal }}</text>
								</view>
							</view>
						</view>

						<view v-if="getDetailPages(item.id) > 1" class="detail-pager">
							<view
								:class="['detail-page-btn', { 'is-disabled': getDetailState(item.id).pageNo <= 1 }]"
								@tap.stop="changeDetailPage(item.id, -1)"
							>&lt;</view>
							<text class="detail-page-current">{{ getDetailState(item.id).pageNo }} / {{ getDetailPages(item.id) }}</text>
							<view
								:class="['detail-page-btn', { 'is-disabled': getDetailState(item.id).pageNo >= getDetailPages(item.id) }]"
								@tap.stop="changeDetailPage(item.id, 1)"
							>&gt;</view>
						</view>
					</view>
					</block>

					<view class="load-state">
						<text v-if="loading">{{ $t('common.loading') }}</text>
						<text v-else-if="finished">{{ $t('balanceRecords.noMore') }}</text>
						<text v-else>{{ $t('balanceRecords.loadMore') }}</text>
					</view>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<chispazo-bet-records v-if="!embedded && recordKind === 'chispazo'" class="kind-pane" />
		<slot-bet-records v-if="!embedded && recordKind === 'slots'" class="kind-pane" />

		<view v-if="numberModal.visible" class="modal-mask number-modal-mask" @tap="closeNumberModal">
			<view class="number-modal" @tap.stop>
				<view class="number-modal-head">
					<text class="number-modal-title">{{ $t('betRecordsPage.numberTitle') }}</text>
					<view class="number-modal-meta">
						<text class="number-modal-sub">{{ numberModal.detailTitle || '--' }}</text>
						<text v-if="numberTotalCount" class="number-modal-count">{{ numberTotalCount }}{{ $t('betRecordsPage.betShort') }}</text>
					</view>
				</view>

				<view class="number-modal-body">
					<view v-if="numberModal.loading && !numberModal.records.length" class="number-state">{{ $t('betRecordsPage.numberLoading') }}</view>
					<view v-else-if="!numberModal.records.length" class="number-state">{{ $t('betRecordsPage.numberEmpty') }}</view>
					<view
						v-for="(num, index) in formatNumberList()"
						:key="num.id || `${num.playCode}-${num.betNumbers}-${index}`"
						:class="['number-row', num.statusTone]"
					>
						<view class="number-row-main">
							<view class="number-code-row">
								<text class="number-code">{{ getBetCodeText(num.playCode) }}</text>
								<text :class="['number-hit-badge', num.statusTone]">{{ num.statusText }}</text>
							</view>
							<text class="number-value">{{ num.betNumberText }}</text>
						</view>
						<view class="number-row-side">
							<text :class="['number-win', num.amountTone]">{{ num.amountText }}</text>
							<text v-if="num.mpWinText" class="number-mp-win">{{ num.mpWinText }}</text>
							<text class="number-count">{{ num.betCount || 0 }}{{ $t('betRecordsPage.betShort') }}</text>
						</view>
					</view>
				</view>

				<view v-if="getNumberPages() > 1" class="detail-pager number-pager">
					<view
						:class="['detail-page-btn', { 'is-disabled': numberModal.pageNo <= 1 }]"
						@tap.stop="changeNumberPage(-1)"
					>&lt;</view>
					<text class="detail-page-current">{{ numberModal.pageNo }} / {{ getNumberPages() }}</text>
					<view
						:class="['detail-page-btn', { 'is-disabled': numberModal.pageNo >= getNumberPages() }]"
						@tap.stop="changeNumberPage(1)"
					>&gt;</view>
				</view>
				<button class="number-modal-dismiss" @tap="closeNumberModal">{{ $t('common.cancel') }}</button>
			</view>
		</view>
	</view>
</template>

<script>
	import { cancelBetOrder, queryBetDetailList, queryBetList, queryDetailNumbers, queryMainOrderStatic } from '@/api/bet.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { reLaunchWithProgress } from '@/utils/route-progress.js'
	import { isRaceProduk, raceRankingChips, describeRaceBet } from '@/utils/race-cars.js'
	import ChispazoBetRecords from './chispazo-records.vue'
	import SlotBetRecords from './slot-records.vue'

	const WIN_STATUS_MAP = {
		0: { key: 'pending', tone: 'is-pending', icon: 'icon-jindu_shalou', customIcon: true },
		1: { key: 'lost', tone: 'is-lost', icon: 'closeempty' },
		2: { key: 'win', tone: 'is-win', icon: 'checkmarkempty' },
		3: { key: 'partial', tone: 'is-partial', icon: 'starhalf' }
	}

	export default {
		name: 'BetRecordsPage',
		components: {
			ChispazoBetRecords,
			SlotBetRecords
		},
		props: {
			// 内嵌为普通组件(solo 页右侧抽屉等):隐藏整页头部、尺寸随宿主容器
			embedded: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				// 默认「近 7 天」（filters 的第三项 value=2）：只看今天多数时候是空的，
				// 用户点进来第一眼就没内容
				recordKind: 'tris',
				searchType: 2,
				pageNo: 1,
				pageSize: 10,
				total: 0,
				list: [],
				summary: {
					totalBet: 0,
					betCount: 0,
					totalWin: 0,
					winCount: 0,
					winLose: 0,
					winRate: 0
				},
				loading: false,
				finished: false,
				cancelingOrderId: null,
				expandedMainId: null,
				detailStateMap: {},
				numberModal: {
					visible: false,
					detailId: null,
					detailTitle: '',
					pageNo: 1,
					pageSize: 20,
					total: 0,
					records: [],
					loading: false,
					// 合并卡的号码弹窗：明细 id -> 单注单价（如 73/74 各 $1），null = 普通单明细
					unitByDetailId: null
				}
			}
		},
		computed: {
			kindTabs() {
				return [
					{ key: 'tris', label: this.$t('betRecordsPage.kinds.tris') },
					{ key: 'chispazo', label: this.$t('betRecordsPage.kinds.chispazo') },
					{ key: 'slots', label: this.$t('betRecordsPage.kinds.slots') }
				]
			},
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
				//持平(0)按盈利处理，避免出现第三种灰色态
				return Number(this.summary.winLose || 0) < 0 ? 'is-expense' : 'is-income'
			},
			// 号码弹窗标题下的「N 注」：优先用接口 total，合并卡/分页时回退当前已加载行数
			numberTotalCount() {
				const total = Number(this.numberModal.total)
				if (Number.isFinite(total) && total > 0) return total
				return this.numberModal.records.length
			},
			profitCardTone() {
				const value = Number(this.summary.winLose || 0)
				if (value >= 0) return 'is-profit'
				return 'is-loss'
			},
			profitIcon() {
				const value = Number(this.summary.winLose || 0)
				if (value > 0) return 'icon-shangzhang'
				if (value < 0) return 'icon-xiadie'
				return ''
			},
			winRateTone() {
				const rate = Number(this.summary.winRate || 0)
				if (rate >= 60) return 'is-high'
				if (rate >= 21) return 'is-mid'
				return 'is-low'
			},
			displayList() {
				return this.list.map((item, index) => {
					const dateText = this.formatDate(item.createTime)
					const previous = index > 0 ? this.list[index - 1] : null
					const previousDateText = previous ? this.formatDate(previous.createTime) : ''
					const isCancel = this.isCancelled(item)
					const status = isCancel
						? { key: 'cancelled', tone: 'is-cancelled', icon: 'closeempty' }
						: (WIN_STATUS_MAP[Number(item.winStatus)] || WIN_STATUS_MAP[0])
					const pending = !isCancel && Number(item.winStatus) === 0
					const stakeAmount = Number(item.totalAmount || 0)
					const winAmount = Number(item.totalWinAmount || 0)
					return {
						...item,
						isCancel,
						dateText,
						showDateHeader: index === 0 || dateText !== previousDateText,
						winStatusText: this.$t(`betRecordsPage.winStatus.${status.key}`),
						statusTone: status.tone,
						statusIcon: status.icon,
						statusCustomIcon: !!status.customIcon,
						canCancel: this.canCancelOrder(item),
						stakeAmount,
						winAmount,
						// 金额口径 = 实际到账金额，不是净盈亏：
						// 中奖显示「+中奖金额」(+$12)，未中显示「-投注额」(-$4)，未开奖显示投注额。
						// 之前显示的是 totalWinAmount - totalAmount（中12投4 → +$8），
						// 跟顶部「Total ganado」的毛额口径不一致，用户看到 +8 会以为只中了 8。
						// 保留 + 号：chispazo-records.vue 的中奖行本来就是 `+${prize}`（毛额带加号），
						// 这里跟它对齐，同一个 App 里两套写法会显得错乱。
						amountText: pending
							? this.formatMoney(stakeAmount)
							: (winAmount > 0 ? this.formatSignedMoney(winAmount) : this.formatSignedMoney(-stakeAmount)),
						amountTone: pending ? 'is-stake' : (winAmount > 0 ? 'is-income' : 'is-expense')
					}
				})
			}
		},
		onShow() {
			if (this.embedded || this.recordKind !== 'tris') return
			// created 已拉过首屏；立刻再来的 onShow 跳过，避免 loading 互斥把 reset 请求丢掉
			if (this._skipNextShowBoot) {
				this._skipNextShowBoot = false
				return
			}
			this.bootRecords()
		},
		created() {
			const kind = this.$route && this.$route.query ? this.$route.query.kind : ''
			if (!this.embedded && (kind === 'chispazo' || kind === 'slots')) this.recordKind = kind
			// 非内嵌也在 created 拉数：H5/路由页 onShow 偶发不触发时，否则只能点「重试」才有数据
			this._skipNextShowBoot = !this.embedded
			if (this.recordKind === 'tris') this.bootRecords()
		},
		methods: {
			selectKind(key) {
				if (this.recordKind === key) return
				this.recordKind = key
				if (key === 'tris' && !this.list.length && !this.loading) this.bootRecords()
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
				this.refreshAll()
			},
			bootRecords() {
				// queryBetList / queryMainOrderStatic 没有 @PassToken
				if (!isLoggedIn(getAuthSession())) {
					if (this.embedded || this._loginGateShown) return
					this._loginGateShown = true
					requireLoginOrLeave({ fallbackUrl: '/account' })
					return
				}
				this._loginGateShown = false
				this.refreshAll()
			},
			refreshAll() {
				if (!isLoggedIn(getAuthSession())) return
				this.loadStatic()
				this.refreshList()
			},
			refreshList() {
				this.pageNo = 1
				this.finished = false
				this.expandedMainId = null
				this.detailStateMap = {}
				this.loadList(true)
			},
			loadMore() {
				if (this.loading || this.finished) return
				this.pageNo += 1
				this.loadList(false)
			},
			async loadStatic() {
				try {
					const data = await queryMainOrderStatic({
						searchType: this.searchType
					})
					this.summary = {
						totalBet: data && data.totalBet != null ? data.totalBet : 0,
						betCount: data && data.betCount != null ? data.betCount : 0,
						totalWin: data && data.totalWin != null ? data.totalWin : 0,
						winCount: data && data.winCount != null ? data.winCount : 0,
						winLose: data && data.winLose != null ? data.winLose : 0,
						winRate: data && data.winRate != null ? data.winRate : 0
					}
				} catch (e) {
					uni.showToast({ title: (e && e.message) || this.$t('betRecordsPage.staticLoadFail'), icon: 'none' })
				}
			},
			async loadList(reset) {
				// reset 必须能打断进行中的旧请求；否则首屏/重试双触发时第二次被 if (loading) 吃掉
				if (this.loading && !reset) return
				const seq = (this._listSeq = (this._listSeq || 0) + 1)
				this.loading = true
				try {
					const page = await queryBetList({
						pageNo: this.pageNo,
						pageSize: this.pageSize,
						searchType: this.searchType
					})
					if (seq !== this._listSeq) return
					const records = this.extractRecords(page)
					this.total = Number(page && page.total) || 0
					this.list = reset ? records : this.list.concat(records)
					this.finished = records.length < this.pageSize || (this.total > 0 && this.list.length >= this.total)
				} catch (e) {
					if (seq !== this._listSeq) return
					if (!reset) this.pageNo -= 1
					uni.showToast({ title: (e && e.message) || this.$t('betRecordsPage.listLoadFail'), icon: 'none' })
				} finally {
					if (seq === this._listSeq) this.loading = false
				}
			},
			extractRecords(page) {
				if (Array.isArray(page)) return page
				if (page && Array.isArray(page.records)) return page.records
				if (page && Array.isArray(page.list)) return page.list
				if (page && Array.isArray(page.rows)) return page.rows
				return []
			},
			toggleOrderExpand(item) {
				const mainId = item && item.id
				if (!mainId) return
				if (this.expandedMainId === mainId) {
					this.expandedMainId = null
					return
				}
				this.expandedMainId = mainId
				const state = this.ensureDetailState(mainId)
				if (!state.records.length) {
					this.loadDetailList(mainId, true)
				}
			},
			isOrderExpanded(mainId) {
				return !!mainId && this.expandedMainId === mainId
			},
			ensureDetailState(mainId) {
				if (!this.detailStateMap[mainId]) {
					// Vue3 无 $set；直接写响应式对象即可。保留 $set 兼容调用。
					const init = {
						pageNo: 1,
						pageSize: 5,
						total: 0,
						records: [],
						loading: false
					}
					if (typeof this.$set === 'function') this.$set(this.detailStateMap, mainId, init)
					else this.detailStateMap[mainId] = init
				}
				return this.detailStateMap[mainId]
			},
			patchDetailState(mainId, patch) {
				const next = { ...this.ensureDetailState(mainId), ...patch }
				if (typeof this.$set === 'function') this.$set(this.detailStateMap, mainId, next)
				else this.detailStateMap[mainId] = next
				return next
			},
			getDetailState(mainId) {
				return this.detailStateMap[mainId] || {
					pageNo: 1,
					pageSize: 5,
					total: 0,
					records: [],
					loading: false
				}
			},
			async loadDetailList(mainId, reset) {
				const state = this.ensureDetailState(mainId)
				if (state.loading) return
				this.patchDetailState(mainId, { pageNo: 1, loading: true })
				try {
					// 一次性拉全该订单的明细：明细分页器已下线，同玩法单注在 formatDetailList 里合并成一张卡，
					// 号码超出展示上限不铺开，只用 ×总数 角标提示；reset 参数保留兼容旧调用
					const PAGE_SIZE = 100
					const all = []
					let pageNo = 1
					let fetched = 0
					let total = 0
					do {
						const page = await queryBetDetailList({
							mainId,
							pageNo,
							pageSize: PAGE_SIZE
						})
						const records = this.extractRecords(page)
						;(records || []).forEach(record => all.push(record))
						total = Number(page && page.total) || fetched + (records || []).length
						fetched += (records || []).length
						pageNo++
					} while (fetched < total && pageNo <= 50)
					this.patchDetailState(mainId, {
						pageNo: 1,
						total: all.length,
						// pageSize 与 total 一致 → getDetailPages 恒为 1，分页器不再出现
						pageSize: Math.max(all.length, 1),
						records: all,
						loading: false
					})
				} catch (e) {
					this.patchDetailState(mainId, { loading: false })
					uni.showToast({ title: (e && e.message) || this.$t('betRecordsPage.detailLoadFail'), icon: 'none' })
				}
			},
			getDetailPages(mainId) {
				const state = this.getDetailState(mainId)
				const total = Number(state.total || 0)
				const pageSize = Number(state.pageSize || 5)
				if (!total || !pageSize) return 1
				return Math.max(1, Math.ceil(total / pageSize))
			},
			changeDetailPage(mainId, step) {
				const state = this.ensureDetailState(mainId)
				const pages = this.getDetailPages(mainId)
				const nextPage = state.pageNo + step
				if (state.loading || nextPage < 1 || nextPage > pages) return
				this.patchDetailState(mainId, { pageNo: nextPage })
				this.loadDetailList(mainId, false)
			},
			formatDetailList(mainId) {
				const state = this.getDetailState(mainId)
				// 明细 DTO 不带 produkCode,从主单取:自营赛车/飞机(gameCode=RANK)的 betNumbers 是 0 基车 id,要按字典翻译
				const main = (this.list || []).find(r => r && r.id === mainId)
				const produkCode = main && main.produkCode
				const isRace = isRaceProduk(produkCode) || (main && String(main.gameCode || '').toUpperCase() === 'RANK')
				const list = state.records.map(item => {
					const status = this.getDetailStatus(item)
					const stakeAmount = Number(item.totalAmount || 0)
					const winAmount = Number(item.totalWinAmount || 0)
					const isCancel = this.isCancelled(item)
					const race = (isRace || isRaceProduk(item.produkCode))
						? describeRaceBet(item.produkCode || produkCode || 'RACE_CAR', item.modeKey, item.betNumbers, (k, p) => this.$t(k, p))
						: null
					const pending = status.tone === 'is-pending'
					return {
						...item,
						isCancel,
						statusText: status.text,
						statusTone: status.tone,
						stakeAmount,
						winAmount,
						// 与主单同口径：中奖显示中奖金额，未中显示 -投注额
						amountText: pending
							? this.formatMoney(stakeAmount)
							: (winAmount > 0 ? this.formatSignedMoney(winAmount) : this.formatSignedMoney(-stakeAmount)),
						amountTone: pending ? 'is-stake' : (winAmount > 0 ? 'is-income' : 'is-expense'),
						playTitle: race ? race.title : this.getDetailPlayTitle(item),
						mergeMode: race ? false : this.getDetailMergeMode(item),
						display: race ? null : this.getDetailDisplay(item),
						race,   // 自营赛车/飞机:色球 + 一句话(模板单独渲染,不走号码球/徽章那套)
						summaryText: race ? race.text : this.buildDetailSummary(item)
					}
				})
				// 相邻的同玩法、同状态的定位单注（如任2 的 73、74 各一张卡）合并为一张卡：
				// 号码芯片并排显示（73 74），徽章（十/个）只保留一份，金额合计；芯片只展示前 MERGE_MAX_CHIPS 个，
				// 超出的不铺开，靠 numberTotal 在徽章行显示 ×号码总数
				const MERGE_MAX_CHIPS = 7
				const merged = []
				list.forEach(detail => {
					const prev = merged[merged.length - 1]
					if (
						prev && detail && !prev.race && !detail.race &&
						!prev.isCancel && !detail.isCancel &&
						prev.display && detail.display &&
						prev.display.mergeNumbers && detail.display.mergeNumbers &&
						prev.display.numberGroups.length && detail.display.numberGroups.length &&
						prev.playTitle === detail.playTitle &&
						prev.statusText === detail.statusText &&
						prev.statusTone === detail.statusTone &&
						prev.amountTone === detail.amountTone &&
						prev.mergeMode === detail.mergeMode
					) {
						// 记录每条被合并明细的单注单价，「查看号码」弹窗按明细分别拉取、逐行摊算金额
						const unitOf = d => Number(d.totalAmount || 0) / Math.max(1, Number(d.betCount) || 1)
						if (!prev.mergeUnits) prev.mergeUnits = { [prev.id]: unitOf(prev) }
						prev.mergeUnits[detail.id] = unitOf(detail)
						const combined = prev.display.numberGroups.concat(detail.display.numberGroups)
						const total = (Number(prev.display.numberTotal) || prev.display.numberGroups.length) +
							(Number(detail.display.numberTotal) || detail.display.numberGroups.length)
						const shown = combined.slice(0, MERGE_MAX_CHIPS)
						// 金额合计：未开奖求和投注额，已结算求和「中奖金额」（全未中则求和投注额取负）
						// 注意必须把累加结果写回 prev.totalAmount：之前只算「第一条 + 当前条」，
						// 3 条以上合并时金额停在第 2 条的值（例如 15 注 x $1 的订单明细显示成 $2.00）
						prev.totalAmount = Number(prev.totalAmount || 0) + Number(detail.totalAmount || 0)
						prev.betCount = Number(prev.betCount || 0) + Number(detail.betCount || 0)
						prev.winAmount = Number(prev.winAmount || 0) + Number(detail.winAmount || 0)
						prev.display = {
							...prev.display,
							numberGroups: shown,
							numberTotal: total,
							moreGroups: Math.max(0, total - shown.length)
						}
						prev.amountText = prev.amountTone === 'is-stake'
							? this.formatMoney(prev.totalAmount)
							: (prev.winAmount > 0 ? this.formatSignedMoney(prev.winAmount) : this.formatSignedMoney(-prev.totalAmount))
					} else {
						merged.push(detail)
					}
				})
				return merged
			},
			openNumberModal(detail) {
				if (!detail || !detail.id) return
				this.numberModal = {
					...this.numberModal,
					visible: true,
					// 未开奖(settleStatus=0)的注单,号码行不能标"未中",要显示等待开奖
					pending: Number(detail.settleStatus) === 0 && !detail.isCancel,
					// number 表不存每行金额,由主明细摊算:总额 ÷ 总注数 = 单注价(全玩法统一单价,PACK 也一致,摊算即精确值)
					lineUnitAmount: Number(detail.betCount) > 0 ? Number(detail.totalAmount || 0) / Number(detail.betCount) : 0,
					// 合并卡(如 73/74 多条明细并一张)带上各明细单价,loadNumberList 会逐明细拉取
					unitByDetailId: detail.mergeUnits || null,
					detailId: detail.id,
					detailTitle: detail.playTitle || this.getDetailPlayTitle(detail),
					pageNo: 1,
					total: 0,
					records: [],
					loading: false
				}
				this.loadNumberList()
			},
			closeNumberModal() {
				this.numberModal = {
					...this.numberModal,
					visible: false
				}
			},
			async loadNumberList() {
				if (!this.numberModal.detailId || this.numberModal.loading) return
				this.numberModal = {
					...this.numberModal,
					loading: true
				}
				try {
					const mergedUnits = this.numberModal.unitByDetailId
					if (mergedUnits && Object.keys(mergedUnits).length > 1) {
						// 合并卡：逐明细把号码行全部拉出来拼在一起（每行带上所属明细的单注单价），
						// 一次性给完，弹窗内不再分页（getNumberPages 会因 total==pageSize 显示单页）
						const MERGE_PAGE_SIZE = 100
						const all = []
						for (const id of Object.keys(mergedUnits)) {
							const unit = Number(mergedUnits[id]) || this.numberModal.lineUnitAmount
							let pageNo = 1
							let fetched = 0
							let total = 0
							do {
								const page = await queryDetailNumbers({ detailId: id, pageNo, pageSize: MERGE_PAGE_SIZE })
								const records = this.extractRecords(page)
								;(records || []).forEach(record => all.push({ ...record, _unitAmount: unit }))
								total = Number(page && page.total) || fetched + (records || []).length
								fetched += (records || []).length
								pageNo++
							} while (fetched < total && pageNo <= 100)
						}
						this.numberModal = {
							...this.numberModal,
							total: all.length,
							pageSize: Math.max(all.length, 1),
							records: all,
							loading: false
						}
						return
					}
					const page = await queryDetailNumbers({
						detailId: this.numberModal.detailId,
						pageNo: this.numberModal.pageNo,
						pageSize: this.numberModal.pageSize
					})
					const records = this.extractRecords(page)
					this.numberModal = {
						...this.numberModal,
						total: Number(page && page.total) || records.length,
						records,
						loading: false
					}
				} catch (e) {
					this.numberModal = {
						...this.numberModal,
						loading: false
					}
					uni.showToast({ title: (e && e.message) || this.$t('betRecordsPage.numberLoadFail'), icon: 'none' })
				}
			},
			getNumberPages() {
				const total = Number(this.numberModal.total || 0)
				const pageSize = Number(this.numberModal.pageSize || 20)
				if (!total || !pageSize) return 1
				return Math.max(1, Math.ceil(total / pageSize))
			},
			changeNumberPage(step) {
				const pages = this.getNumberPages()
				const nextPage = this.numberModal.pageNo + step
				if (this.numberModal.loading || nextPage < 1 || nextPage > pages) return
				this.numberModal = {
					...this.numberModal,
					pageNo: nextPage
				}
				this.loadNumberList()
			},
			formatNumberList() {
				return this.numberModal.records.map(item => {
					const isWin = Number(item.isWin) === 1
					// 行自带 settleStatus 就按行判;不带则跟随主单的未结算状态
					const pending = !isWin && (item.settleStatus != null ? Number(item.settleStatus) === 0 : this.numberModal.pending)
					// 金额栏与外层 detail 口径统一,显示实际到账金额:中奖 = +本行中奖金额(绿),
					// 其余(未开奖/未中) = 投注额 / -投注额。不再用 winAmount - 本行投注额 的净额,
					// 否则外层显示「+12」、里面显示「+11」两个数对不上
					// 合并卡的行优先用所属明细的单注单价(_unitAmount),普通卡回退整单摊算价
					const lineUnit = Number(item._unitAmount) || this.numberModal.lineUnitAmount
					const lineAmount = lineUnit * Math.max(1, Number(item.betCount) || 1)
					return {
						...item,
						statusText: pending
							? this.$t('betRecordsPage.numberStatus.pending')
							: (isWin ? this.$t('betRecordsPage.numberStatus.win') : this.$t('betRecordsPage.numberStatus.miss')),
						statusTone: pending ? 'is-pending' : (isWin ? 'is-win' : 'is-lost'),
						amountTone: pending ? 'is-stake' : (isWin ? 'is-win' : 'is-lost'),
						amountText: pending
							? this.formatMoney(lineAmount)
							: (isWin
								? this.formatSignedMoney(Number(item.winAmount) || 0)
								: this.formatSignedMoney(-lineAmount)),
						betNumberText: this.getBetValueText(item.betNumbers),
						mpWinText: this.getMpWinText(item.mpWinAmount)
					}
				})
			},
			getMpWinText(value) {
				const amount = Number(value || 0)
				if (!Number.isFinite(amount) || amount <= 0) return ''
				return `MP+${this.formatMoney(amount)}`
			},
			getBetItemText(code) {
				if (!code) return '--'
				const key = `bet.betItem.${code}`
				const text = this.$t(key)
				return text && text !== key ? text : String(code)
			},
			getBetCodeText(code) {
				if (!code) return '--'
				const itemKey = `bet.betItem.${code}`
				const itemText = this.$t(itemKey)
				if (itemText && itemText !== itemKey) return itemText
				const modeKey = `bet.modes.${code}`
				const modeText = this.$t(modeKey)
				return modeText && modeText !== modeKey ? modeText : String(code)
			},
			getBetValueText(value) {
				if (value === null || value === undefined || value === '') return '--'
				const text = String(value)
				if (/^\d+$/.test(text)) return text
				const positionBsoeMatch = text.match(/^([0-4])_(.+)$/)
				if (positionBsoeMatch) {
					return `${this.getPositionText(positionBsoeMatch[1])}: ${this.getBetItemText(positionBsoeMatch[2])}`
				}
				if (/^(SUM|SPAN)_\d+$/.test(text)) {
					return text.replace(/^(SUM|SPAN)_/, '')
				}
				return this.getBetCodeText(text)
			},
			getDetailPlayTitle(item) {
				if (!item) return '--'
				const gameText = this.getBetItemText(item.gameCode)
				const modeText = this.getBetItemText(item.modeKey)
				if (!item.modeKey || !modeText || modeText === String(item.modeKey) || modeText === gameText) {
					return gameText
				}
				return `${gameText} - ${modeText}`
			},
			getDetailMergeMode(item) {
				if (!item || !item.betNumberJson) return false
				try {
					const json = typeof item.betNumberJson === 'string'
						? JSON.parse(item.betNumberJson)
						: item.betNumberJson
					const value = json && json.mergeMode
					return value === true || value === 'true' || value === 1 || value === '1'
				} catch (e) {
					return false
				}
			},
			getDetailStatus(item) {
				if (this.isCancelled(item)) {
					return { text: this.$t('betRecordsPage.detailStatus.cancelled'), tone: 'is-cancelled' }
				}
				if (Number(item.settleStatus) === 0) {
					return { text: this.$t('betRecordsPage.detailStatus.pending'), tone: 'is-pending' }
				}
				if (Number(item.settleStatus) === 2) {
					return { text: this.$t('betRecordsPage.detailStatus.lost'), tone: 'is-lost' }
				}
				if (Number(item.isWin) === 1) {
					return { text: this.$t('betRecordsPage.detailStatus.win'), tone: 'is-win' }
				}
				return { text: this.$t('betRecordsPage.detailStatus.lost'), tone: 'is-lost' }
			},
			isCancelled(item) {
				if (!item) return false
				const value = item.isCancel
				return value === true || value === 'true' || value === 1 || value === '1'
			},
			canCancelOrder(item) {
				if (!item || this.isCancelled(item)) return false
				return item.canCancel === true || item.canCancel === 'true' || item.canCancel === 1 || item.canCancel === '1'
			},
			confirmCancelOrder(item) {
				if (!item || !item.id || this.cancelingOrderId) return
				uni.showModal({
					title: this.$t('betRecordsPage.cancelConfirmTitle'),
					content: this.$t('betRecordsPage.cancelConfirmContent'),
					cancelText: this.$t('betRecordsPage.cancelDismissAction'),
					confirmText: this.$t('betRecordsPage.cancelConfirmAction'),
					confirmColor: '#ff5f7e',
					success: (res) => {
						if (res.confirm) {
							this.cancelOrder(item)
						}
					}
				})
			},
			async cancelOrder(item) {
				if (!item || !item.id || this.cancelingOrderId) return
				this.cancelingOrderId = item.id
				try {
					await cancelBetOrder(item.id)
					uni.showToast({ title: this.$t('betRecordsPage.cancelSuccess'), icon: 'none' })
					this.refreshAll()
				} catch (e) {
					uni.showToast({ title: (e && e.message) || this.$t('betRecordsPage.cancelFail'), icon: 'none' })
				} finally {
					this.cancelingOrderId = null
				}
			},
			// 把 betNumberJson 解析成注单篮同款的徽章/号码球结构；解析不了返回 null，回退旧文本摘要
			getDetailDisplay(item) {
				if (!item || !item.betNumberJson) return null
				let json
				try {
					json = typeof item.betNumberJson === 'string' ? JSON.parse(item.betNumberJson) : item.betNumberJson
				} catch (e) {
					return null
				}
				if (!json || typeof json !== 'object') return null
				const playCode = String(json.playCode || item.gameCode || '').toUpperCase()
				const badges = []
				const numberGroups = []
				let moreGroups = 0
				// 号码总数（含未展示的），模板在徽章行渲染 ×N：N = 一共买了多少个号码
				let numberTotal = 0
				// 定位类玩法（如任2 十/个）标记 mergeNumbers：整号合并显示（26、36 一块），不拆单数字球
				let hasPositionPlay = false
				const chip = (text, cls) => {
					if (text !== '' && text !== null && text !== undefined) badges.push({ text: String(text), cls: cls || '' })
				}
				const posChip = (positions, sep) => {
					if (Array.isArray(positions) && positions.length) {
						chip(positions.map(pos => this.getPositionText(pos)).join(sep || '/'), 'slip-pos-tag')
					}
				}
				const countChip = () => chip('×' + (Number(item.betCount) || 1))
				const pushNumbers = (list) => {
					const groups = (Array.isArray(list) ? list : [])
						.map(value => String(value == null ? '' : value).replace(/\D/g, ''))
						.filter(Boolean)
					// 只展示 MAX_GROUPS 个号码芯片，其余不铺开，靠 ×总数 角标提示
					const MAX_GROUPS = 7
					groups.slice(0, MAX_GROUPS).forEach(group => numberGroups.push(group.split('')))
					if (groups.length > MAX_GROUPS) moreGroups = groups.length - MAX_GROUPS
					numberTotal = groups.length
				}
				// 复式/胆拖默认定位缺省时，从 basePrizeRef(DIRECTA_N) 推出尾部 N 位
				const positionsOrRef = () => {
					if (Array.isArray(json.positions) && json.positions.length) return json.positions
					const match = String(json.basePrizeRef || '').match(/(\d)/)
					const n = match ? Number(match[1]) : 0
					if (!n || n > 5) return []
					return Array.from({ length: n }, (_, i) => 5 - n + i)
				}
				const selectedKeys = Array.isArray(json.selectedKeys) ? json.selectedKeys : []

				if (playCode === 'DRAGON_TIGER') {
					const hasDragon = Array.isArray(json.dragonPositions) && json.dragonPositions.length
					const hasTiger = Array.isArray(json.tigerPositions) && json.tigerPositions.length
					if (hasDragon) {
						chip(this.$t('bet.dt.dragon') + ':' + json.dragonPositions.map(pos => this.getPositionText(pos)).join('+'), 'slip-dt-dragon')
					}
					if (hasDragon && hasTiger) badges.push({ text: 'VS', cls: '', op: true })
					if (hasTiger) {
						chip(this.$t('bet.dt.tiger') + ':' + json.tigerPositions.map(pos => this.getPositionText(pos)).join('+'), 'slip-dt-tiger')
					}
					selectedKeys.forEach(key => chip(this.getBetItemText(key), this.getDragonTigerKeyClass(key)))
				} else if (playCode === 'SUM' || playCode === 'SPAN') {
					posChip(json.positions, playCode === 'SPAN' ? '/' : '+')
					chip(
						playCode === 'SPAN' ? this.$t('bet.mobileStep.spanLabel') : this.getTierText('bet.sumDigit.', json.sumItemKey),
						'slip-sum-item-key'
					)
					selectedKeys.forEach(value => {
						const text = String(value)
						chip(/^(SUM|SPAN)_/.test(text) ? text.replace(/^(SUM|SPAN)_/, '') : this.getBetItemText(text))
					})
				} else if (playCode === 'SUM_BSOE') {
					posChip(json.positions, '+')
					chip(this.getTierText('bet.bsoeDigit.', json.sumItemKey), 'slip-sum-item-key')
					countChip()
				} else if (playCode === 'POSITION_BSOE') {
					posChip(json.positions, ',')
					countChip()
				} else if (playCode === 'PAIR' || playCode === 'PATTERN_COMBO' || playCode === 'STRAIGHT') {
					chip(this.getSelectedKeysCifras(selectedKeys))
					countChip()
				} else if (playCode === 'POSITION_DAN') {
					const rows = Array.isArray(json.danRows) ? json.danRows : []
					rows.forEach(row => {
						if (!row || !Array.isArray(row.digits) || !row.digits.length) return
						const label = row.label || this.getPositionText(row.position)
						chip(label + ':' + row.digits.join('/'), 'slip-dan-tag is-position-' + (Number(row.position) || 0))
					})
					countChip()
				} else if (playCode === 'NO_POSITION_DAN') {
					const tier = Number(json.unposN || 0)
					if (tier) chip(this.$t(tier === 1 ? 'bet.unposGuessPromptOne' : 'bet.unposGuessPrompt', { tier }), 'slip-sum-item-key')
					if (Array.isArray(json.unposDigits) && json.unposDigits.length) {
						chip(json.unposDigits.join(' · '), 'slip-pos-tag')
					}
					countChip()
				} else if (playCode === 'DAN_TUO') {
					posChip(positionsOrRef(), '/')
					if (Array.isArray(json.danDigits) && json.danDigits.length) {
						chip(this.$t('bet.dtuoDanShort') + ' ' + json.danDigits.join(' · '), 'slip-dtuo-dan')
					}
					if (Array.isArray(json.tuoDigits) && json.tuoDigits.length) {
						chip(this.$t('bet.dtuoTuoShort') + ' ' + json.tuoDigits.join(' · '), 'slip-dtuo-tuo')
					}
					countChip()
				} else if (playCode === 'COMPOUND') {
					posChip(positionsOrRef(), '/')
					if (Array.isArray(json.numbers) && json.numbers.length) {
						chip(this.$t('bet.compoundSlipDigits') + ': ' + json.numbers.join(' · '))
					}
					countChip()
				} else if (playCode === 'PACK') {
					if (Array.isArray(json.numbers) && json.numbers.length) pushNumbers([json.numbers.join('')])
					const quantities = json.packsQuantities && typeof json.packsQuantities === 'object' ? json.packsQuantities : {}
					Object.keys(quantities).forEach(key => chip(this.getBetCodeText(key) + ' x' + quantities[key]))
				} else if (playCode.indexOf('LOCK_') === 0 || playCode.indexOf('GRAN_') === 0) {
					posChip(json.positions, '/')
					if (Array.isArray(json.numbers) && json.numbers.length) pushNumbers([json.numbers.join('')])
					countChip()
				} else {
					// 直选类：单注 numbers；合并后为 numberList（每个号码一组号码球）
					// 定位类玩法（如任2 十/个）标记 mergeNumbers：整号合并显示，不拆单数字球
					hasPositionPlay = Array.isArray(json.positions) && json.positions.length > 0
					posChip(json.positions, '/')
					if (Array.isArray(json.numberList) && json.numberList.length) {
						pushNumbers(json.numberList)
					} else if (Array.isArray(json.numbers) && json.numbers.length) {
						pushNumbers([json.numbers.join('')])
					}
				}

				if (!badges.length && !numberGroups.length) return null
				return { badges, numberGroups, moreGroups, numberTotal, mergeNumbers: hasPositionPlay }
			},
			getDragonTigerKeyClass(key) {
				const text = String(key || '').toUpperCase()
				if (text.indexOf('TIGER') !== -1 || text.indexOf('TIGRE') !== -1) return 'slip-dt-tiger'
				if (text.indexOf('TIE') !== -1 || text.indexOf('DRAW') !== -1 || text.indexOf('EMPATE') !== -1) return 'slip-dt-tie'
				return 'slip-dt-dragon'
			},
			getTierText(prefix, key) {
				if (!key) return ''
				const fullKey = prefix + key
				const text = this.$t(fullKey)
				return text && text !== fullKey ? text : String(key)
			},
			getSelectedKeysCifras(keys) {
				// 从投注项 key 提取位数覆盖，如 PAIR_2D/PAIR_3D → "2/3 cifras"（与注单篮摘要一致）
				const digits = []
				;(Array.isArray(keys) ? keys : []).forEach(key => {
					const match = String(key).match(/(\d)D\b/)
					if (match && digits.indexOf(match[1]) === -1) digits.push(match[1])
				})
				if (!digits.length) return ''
				digits.sort()
				const key = 'bet.mobileStep2.cifrasMany'
				const text = this.$t(key, { n: digits.join('/') })
				return text && text !== key ? text : digits.join('/') + 'D'
			},
			buildDetailSummary(item) {
				if (item.betNumbers) return this.getBetValueText(item.betNumbers)
				const raw = item.betNumberJson
				if (!raw) return item.modeKey || item.gameCode || '--'
				try {
					const json = typeof raw === 'string' ? JSON.parse(raw) : raw
					if ((item.gameCode || json.playCode) === 'DRAGON_TIGER') {
						return this.buildDragonTigerSummary(item, json)
					}
					const parts = []
					if (Array.isArray(json.positions) && json.positions.length) {
						parts.push(this.$t('betRecordsPage.positionLabel', { positions: json.positions.map(pos => this.getPositionText(pos)).join('') }))
					}
					if (Array.isArray(json.selectedKeys) && json.selectedKeys.length) {
						parts.push(json.selectedKeys.map(key => this.getBetValueText(key)).join('、'))
					}
					if (Array.isArray(json.numbers) && json.numbers.length) {
						parts.push(json.numbers.join(''))
					}
					if (Array.isArray(json.unposDigits) && json.unposDigits.length) {
						if (json.unposN) {
							parts.push(this.getUnposPickText(json.unposN))
						}
						parts.push(json.unposDigits.map(v => this.getBetValueText(v)).join('、'))
					}
					if (Array.isArray(json.danRows) && json.danRows.length) {
						parts.push(...this.formatDanRows(json.danRows))
					}
					if (Array.isArray(json.danDigits) && json.danDigits.length) {
						parts.push(this.$t('betRecordsPage.danLabel', { digits: json.danDigits.join(',') }))
					}
					if (Array.isArray(json.tuoDigits) && json.tuoDigits.length) {
						parts.push(this.$t('betRecordsPage.tuoLabel', { digits: json.tuoDigits.join(',') }))
					}
					return parts.join(' / ') || item.modeKey || item.gameCode || '--'
				} catch (e) {
					return item.modeKey || item.gameCode || '--'
				}
			},
			buildDragonTigerSummary(item, json) {
				const modeKey = json.modeKey || item.modeKey
				const modeText = this.getBetModeText(modeKey)
				const dragonText = this.formatPositionGroup(json.dragonPositions)
				const tigerText = this.formatPositionGroup(json.tigerPositions)
				const selectedText = Array.isArray(json.selectedKeys) && json.selectedKeys.length
					? json.selectedKeys.map(key => this.getBetItemText(key)).join('、')
					: '--'
				const compareText = dragonText || tigerText
					? `${this.getBetItemText('DRAGON')}: ${dragonText || '--'} VS ${this.getBetItemText('TIGER')}: ${tigerText || '--'}`
					: ''
				return [modeText, compareText, selectedText].filter(Boolean).join(' / ')
			},
			getBetModeText(code) {
				if (!code) return '--'
				const key = `bet.modes.${code}`
				const text = this.$t(key)
				return text && text !== key ? text : String(code)
			},
			formatPositionGroup(positions) {
				if (!Array.isArray(positions) || !positions.length) return ''
				return positions.map(pos => this.getPositionText(pos)).join('')
			},
			formatDanRows(rows) {
				if (!Array.isArray(rows)) return []
				return rows
					.filter(row => row && Array.isArray(row.digits) && row.digits.length)
					.map(row => {
						const position = row.position !== undefined && row.position !== null
							? this.getPositionText(row.position)
							: '--'
						const digits = row.digits.map(v => this.getBetValueText(v)).join('、')
						return `${position}: ${digits}`
					})
			},
			getPositionText(position) {
				const index = Number(position)
				if (Number.isNaN(index)) return String(position)
				const key = `bet.posLabels.p${index + 1}`
				const text = this.$t(key)
				return text && text !== key ? text : String(position)
			},
			getUnposPickText(n) {
				const key = 'bet.unposPickN'
				const text = this.$t(key, { n })
				return text && text !== key ? text : `N${n}`
			},
			isRaceItem(item) {
				return isRaceProduk(item && item.produkCode)
			},
			// 主单标题 = 后台配置的场次名(自营赛车/飞机也一样,后台把场次名配成给玩家看的名字即可,前端不做转换)
			getRecordTitle(item) {
				return (item && item.matchesName) || 'TRIS'
			},
			// 开奖号码球:自营赛车/飞机按到达顺序显示车色球 + 编号(result_numbers 是 0 基车 id,不能直接显示);TRIS 原样
			getResultBalls(item) {
				if (isRaceProduk(item && item.produkCode)) {
					return raceRankingChips(item.produkCode, item.resultNumbers).map((c) => ({
						text: c.num,
						style: { background: c.color, borderColor: 'transparent', color: '#ffffff' }
					}))
				}
				return this.getResultNumbers(item).map((num) => ({ text: num, style: null }))
			},
			getResultNumbers(item) {
				const raw = item && item.resultNumbers
				if (Array.isArray(raw)) return raw.filter(v => v !== null && v !== undefined && v !== '')
				if (raw === null || raw === undefined || raw === '') return []
				const text = String(raw)
				if (text.indexOf(',') >= 0) {
					return text.split(',').map(v => v.trim()).filter(Boolean)
				}
				return text.split('').filter(Boolean)
			},
			hasMpResult(item) {
				return item && item.resultMp !== null && item.resultMp !== undefined && item.resultMp !== ''
			},
			isMpHit(item) {
				const value = item && item.resultMp
				return value === true || value === 1 || value === '1' || value === 'true'
			},
			copyOrderNo(orderNo) {
				if (!orderNo) return
				uni.setClipboardData({
					data: String(orderNo),
					success: () => {
						uni.showToast({ title: this.$t('betRecordsPage.orderCopied'), icon: 'none' })
					}
				})
			},
			getRecordEnterStyle(index) {
				const delay = Math.min(index, 10) * 46
				return {
					animationDelay: `${delay}ms`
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
		display: flex;
		flex-direction: column;
		height: 100vh;
		height: var(--real-vh, 100lvh);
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
		position: relative;
		z-index: 12;
		display: flex;
		align-items: center;
		flex-shrink: 0;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		height: calc(58px + env(safe-area-inset-top));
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

	.record-kind-tabs {
		position: relative;
		z-index: 12;
		display: flex;
		flex-shrink: 0;
		box-sizing: border-box;
		width: 100%;
		padding: 8px 16px 0;
		border-bottom: 1rpx solid rgba(212, 175, 55, 0.22);
	}

	.record-kind-tab {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 72rpx;
		min-width: 0;
		border-bottom: 3rpx solid transparent;
	}

	.record-kind-tab.is-active {
		border-bottom-color: #d4af37;
	}

	.record-kind-text {
		color: rgba(255, 255, 255, 0.45);
		font-size: 24rpx;
		font-weight: 700;
		white-space: nowrap;
	}

	.record-kind-tab.is-active .record-kind-text {
		color: #DFC79E;
		font-weight: 850;
	}

	.kind-pane {
		position: relative;
		z-index: 1;
		flex: 1 1 auto;
		min-height: 0;
		height: auto !important;
		overflow-x: hidden;
		overflow-y: auto;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		flex: 1;
		height: auto;
		min-height: 0;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		margin: 0 auto;
		padding: 9px 16px 0;
	}

	/* 内嵌模式:尺寸随宿主容器,大头部已隐藏,顶部留白收小;page-bg 不能再 fixed 满屏(会盖到宿主页面) */
	.records-page.is-embedded {
		min-height: 100%;
		height: 100%;
	}

	.records-page.is-embedded .content-scroll {
		flex: 1;
		height: auto;
		min-height: 0;
	}

	.records-page.is-embedded .page-bg {
		position: absolute;
	}

	.records-page.is-embedded .page-content {
		padding-top: 18rpx;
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
		border-radius: 0;
		background: #0a0a0a;
	}

	.summary-card.is-bet,
	.summary-card.is-win-card {
		border-color: rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.summary-card.is-wide {
		grid-column: 1 / -1;
	}

	.summary-title-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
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
		overflow-wrap: anywhere;
	}

	.summary-sub {
		color: rgba(255, 255, 255, 0.72);
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.summary-sub.is-income,
	.summary-value.is-income {
		color: #DFC79E;
	}

	.summary-value.is-expense {
		color: #ff4f62;
	}

	.summary-value.is-neutral {
		color: #ffffff;
	}

	.profit-card {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		min-height: 104rpx;
		border-color: rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
		color: #ffffff;
	}

	.profit-card.is-loss,
	.profit-card.is-profit {
		border-color: rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
		color: #ffffff;
	}

	.profit-left {
		display: flex;
		align-items: center;
		gap: 14rpx;
		min-width: 0;
	}

	.profit-trend-icon {
		flex-shrink: 0;
		font-size: 20px;
		line-height: 1;
	}

	.profit-copy {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.win-rate-box {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8rpx;
		flex-shrink: 0;
	}

	.win-rate-value {
		font-size: 34rpx;
		font-weight: 950;
		line-height: 1;
	}

	.win-rate-value,
	.win-rate-value.is-low,
	.win-rate-value.is-mid,
	.win-rate-value.is-high {
		color: #ffffff;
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

	.record-card,
	.skeleton-card {
		display: flex;
		align-items: center;
		gap: 18rpx;
		padding: 26rpx 24rpx 28rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
	}

	.record-card {
		position: relative;
		opacity: 0;
		transform: translateY(-18rpx) scale(0.985);
		animation: betRecordEnter 520ms cubic-bezier(0.2, 1.45, 0.34, 1) both;
	}

	.record-card.is-win,
	.record-card.is-lost,
	.record-card.is-partial,
	.record-card.is-pending,
	.record-card.is-cancelled {
		border-color: rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.is-cancelled-record .record-title,
	.is-cancelled-record .record-period,
	.is-cancelled-record .record-profit,
	.is-cancelled-record .record-time,
	.is-cancelled-record .record-bet-summary,
	.is-cancelled-record .detail-play,
	.is-cancelled-record .detail-summary,
	.is-cancelled-record .detail-profit {
		text-decoration: line-through;
		text-decoration-thickness: 2rpx;
		text-decoration-color: rgba(var(--th-tx-rgb), 0.5);
		opacity: 0.64;
	}

	.record-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 20rpx;
	}

	.record-icon :deep(.uni-icons) {
		display: flex;
		align-items: center;
		justify-content: center;
		line-height: 1;
	}

	.record-custom-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		font-size: 22px;
		line-height: 1;
	}

	.record-icon.is-win,
	.status-badge.is-win {
		background: rgba(var(--th-accent-rgb), 0.18);
		color: var(--th-accent-14);
	}

	.record-icon.is-win {
		border-color: rgba(var(--th-accent-rgb), 0.42);
	}

	.record-icon.is-lost,
	.status-badge.is-lost {
		background: rgba(var(--th-danger-rgb), 0.17);
		color: var(--th-danger);
	}

	.record-icon.is-lost {
		border-color: rgba(var(--th-red-2-rgb), 0.42);
	}

	.record-icon.is-pending,
	.status-badge.is-pending,
	.detail-status.is-pending,
	.number-hit-badge.is-pending {
		background: rgba(212, 175, 55, 0.14);
		color: #DFC79E;
		border-color: rgba(212, 175, 55, 0.55);
	}

	.record-icon.is-partial,
	.status-badge.is-partial {
		background: rgba(var(--th-gold-deep-rgb), 0.16);
		color: var(--th-gold-deep);
	}

	.record-icon.is-partial {
		border-color: rgba(var(--th-gold-deep-rgb), 0.42);
	}

	.record-icon.is-cancelled,
	.status-badge.is-cancelled {
		background: rgba(var(--th-slate-rgb), 0.14);
		color: rgba(var(--th-tx-rgb), 0.66);
	}

	.record-icon.is-cancelled {
		border-color: rgba(var(--th-slate-rgb), 0.36);
	}

	.record-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.record-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16rpx;
	}

	.record-amount-wrap {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		gap: 8rpx;
	}

	.record-title-wrap {
		display: flex;
		align-items: center;
		flex: 1;
		flex-wrap: wrap;
		gap: 10rpx;
		min-width: 0;
	}

	.record-title {
		min-width: 0;
		color: rgba(var(--th-ink-rgb), 0.92);
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1.3;
		white-space: normal;
	}

	.record-period {
		flex-shrink: 0;
		padding: 4rpx 9rpx;
		border-radius: 7rpx;
		background: rgba(var(--th-steel-2-rgb), 0.12);
		color: rgba(var(--th-steel-2-rgb), 0.82);
		font-size: 18rpx;
		font-weight: 900;
	}

	.status-badge {
		flex-shrink: 0;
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
		background: transparent;
		color: #DFC79E;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	.record-cancel-btn :deep(.uni-icons) {
		display: flex;
		align-items: center;
		justify-content: center;
		line-height: 1;
	}

	.record-cancel-btn.is-loading {
		opacity: 0.62;
	}

	.record-profit {
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 29rpx;
		font-weight: 950;
		line-height: 1.15;
	}

	.record-profit.is-income {
		color: #DFC79E;
	}

	.record-profit.is-stake,
	.detail-profit.is-stake,
	.number-win.is-stake {
		color: #DFC79E;
	}

	.record-profit.is-expense,
	.detail-profit.is-expense,
	.number-win.is-lost {
		color: #ff4f62;
	}

	.record-profit.is-neutral {
		color: #ffffff;
	}

	.record-meta {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
		color: rgba(223, 199, 158, 0.72);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.35;
	}

	.record-bet-summary {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 20rpx;
		font-weight: 800;
	}

	.record-expand-icon {
		display: flex;
		margin-left: 4rpx;
		transition: transform 180ms ease;
	}

	.record-expand-icon.is-open {
		transform: rotate(180deg);
	}

	.order-expand-panel {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
		margin-top: -2rpx;
		padding: 20rpx 22rpx 22rpx;
		border: 1px solid rgba(212, 175, 55, 0.35);
		border-radius: 18rpx;
		background: #0a0a0a;
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.04);
		opacity: 0;
		transform: translateY(-10rpx);
		animation: betDetailEnter 280ms ease both;
	}

	.expand-meta {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
		padding-bottom: 16rpx;
		border-bottom: 1rpx solid rgba(var(--th-steel-2-rgb), 0.12);
	}

	.expand-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
		min-width: 0;
	}

	.expand-label {
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 21rpx;
		font-weight: 900;
	}

	.expand-muted {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 21rpx;
		font-weight: 800;
	}

	.draw-result-balls {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8rpx;
		min-width: 0;
	}

	/* 自营赛车/飞机明细:一行富文本,车色球内嵌在文字里(球代替编号) */
	.detail-race {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8rpx;
		min-width: 0;
	}
	.race-chip {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 38rpx;
		height: 38rpx;
		border-radius: 50%;
		color: #ffffff;
		font-size: 20rpx;
		font-weight: 900;
		line-height: 1;
		box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.18);
	}
	.detail-race-text {
		display: inline;
	}

	.draw-result-ball,
	.draw-mp-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40rpx;
		height: 40rpx;
		border-radius: 999rpx;
		font-size: 20rpx;
		font-weight: 950;
		line-height: 1;
	}

	.draw-result-ball {
		border: 1px solid rgba(212, 175, 55, 0.72);
		background: rgba(212, 175, 55, 0.16);
		color: #DFC79E;
	}

	.draw-mp-ball.is-hit {
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.42);
		background: rgba(var(--th-accent-rgb), 0.22);
		color: var(--th-accent-bright);
	}

	.draw-mp-ball.is-miss {
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.16);
		background: rgba(var(--th-ink-rgb), 0.09);
		color: rgba(var(--th-tx-rgb), 0.62);
	}

	.order-copy {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 10rpx;
		min-width: 0;
		padding: 8rpx 12rpx;
		border: 1rpx solid rgba(var(--th-steel-2-rgb), 0.16);
		border-radius: 10rpx;
		background: rgba(var(--th-steel-2-rgb), 0.06);
	}

	.order-copy-text {
		min-width: 0;
		color: rgba(var(--th-tx-rgb), 0.9);
		font-size: 21rpx;
		font-weight: 800;
		line-height: 1.3;
		white-space: normal;
		word-break: break-all;
	}

	.detail-list {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.detail-state {
		padding: 20rpx 0;
		text-align: center;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 800;
	}

	.detail-card {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 14rpx;
		box-sizing: border-box;
		padding: 14px 12px 12px;
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-radius: 0;
		border-image-source: url('/static/beijn/chouti.webp');
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
		overflow: visible;
	}

	.detail-line {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16rpx;
		width: 100%;
		min-width: 0;
	}

	.detail-main {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.detail-title-row {
		display: flex;
		align-items: flex-end;
		gap: 10rpx;
		min-width: 0;
		flex: 1;
	}

	.detail-play {
		min-width: 0;
		color: rgba(var(--th-ink-rgb), 0.9);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1.3;
		white-space: normal;
	}

	.detail-status {
		flex-shrink: 0;
		padding: 5rpx 9rpx;
		border-radius: 7rpx;
		font-size: 18rpx;
		font-weight: 900;
		line-height: 1;
	}

	.detail-merge-tag {
		position: absolute;
		top: -1rpx;
		left: -1rpx;
		flex-shrink: 0;
		padding: 5rpx 11rpx;
		border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.3);
		border-radius: 14rpx 0 10rpx 0;
		background: rgba(var(--th-gold-deep-rgb), 0.13);
		color: var(--th-gold-deep);
		font-size: 17rpx;
		font-weight: 950;
		line-height: 1;
	}

	.detail-status.is-win {
		background: rgba(var(--th-accent-rgb), 0.16);
		color: var(--th-accent-bright);
	}

	.detail-status.is-lost {
		background: rgba(var(--th-danger-rgb), 0.17);
		color: var(--th-danger);
	}

	.detail-status.is-pending {
		background: rgba(212, 175, 55, 0.14);
		color: #DFC79E;
	}

	.detail-status.is-cancelled {
		background: rgba(var(--th-slate-rgb), 0.14);
		color: rgba(var(--th-tx-rgb), 0.66);
	}

	.detail-summary {
		min-width: 0;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.35;
		white-space: normal;
	}

	/* ===== 投注项徽章（对齐投注单样式） ===== */
	.detail-badge-area {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10rpx;
		min-width: 0;
	}

	.detail-num-groups {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 10rpx;
		min-width: 0;
	}

	.detail-num-group {
		display: flex;
		gap: 6rpx;
	}

	/* 多注合并单里的多位注(前2/后2 等):方框芯片,注与注之间不粘连;一位数注仍用圆球 */
	.detail-num-chip {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 56rpx;
		height: 44rpx;
		padding: 0 12rpx;
		border: 0;
		border-radius: 8rpx;
		background: #d4af37;
	}
	.detail-num-chip text {
		color: #1a1408;
		font-size: 22rpx;
		font-weight: 900;
		letter-spacing: 0.04em;
		line-height: 1;
	}

	.slip-num-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		background: #d4af37;
		border: 0;
	}

	.slip-num-text {
		color: #1a1408;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	.slip-type-bet-items {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6rpx;
	}

	.slip-type-bet-item {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 36rpx;
		max-width: 100%;
		padding: 0 12rpx;
		border: 0;
		border-radius: 8rpx;
		background: #d4af37;
		color: #1a1408;
		font-size: 20rpx;
		font-weight: 900;
		line-height: 1;
		box-sizing: border-box;
		white-space: normal;
		word-break: break-word;
	}

	.slip-pos-tag {
		background: #d4af37;
		color: #1a1408;
	}

	.slip-sum-item-key {
		background: rgba(var(--th-accent-rgb), 0.18);
		color: var(--th-accent);
	}

	.slip-dtuo-dan {
		border-color: rgba(var(--th-danger-rgb), 0.42);
		background: rgba(var(--th-danger-rgb), 0.14);
		color: #ff7b7b;
	}

	.slip-dtuo-tuo {
		border-color: rgba(var(--th-accent-rgb), 0.38);
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent-6);
	}

	.slip-dan-tag {
		--dan-color: var(--th-accent);
		--dan-bg: rgba(var(--th-accent-rgb), 0.1);
		border-color: var(--dan-color);
		background: var(--dan-bg);
		color: var(--dan-color);
	}

	.slip-dan-tag.is-position-1 { --dan-color: #ae79ff; --dan-bg: rgba(174, 121, 255, 0.12); }
	.slip-dan-tag.is-position-2 { --dan-color: #f4c34e; --dan-bg: rgba(244, 195, 78, 0.12); }
	.slip-dan-tag.is-position-3 { --dan-color: #35c8df; --dan-bg: rgba(53, 200, 223, 0.12); }
	.slip-dan-tag.is-position-4 { --dan-color: #65a9ff; --dan-bg: rgba(101, 169, 255, 0.12); }

	.slip-dt-dragon {
		border-color: rgba(var(--th-red-rgb), 0.38);
		background: rgba(var(--th-red-rgb), 0.18);
		color: var(--th-danger);
	}

	.slip-dt-tiger {
		border-color: rgba(var(--th-blue-4-rgb), 0.38);
		background: rgba(var(--th-blue-4-rgb), 0.18);
		color: var(--th-blue-2);
	}

	.slip-dt-tie {
		border-color: rgba(var(--th-gold-deep-rgb), 0.42);
		background: rgba(var(--th-gold-deep-rgb), 0.14);
		color: var(--th-gold-deep);
	}

	.slip-dt-operator {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 26rpx;
		height: 32rpx;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 19rpx;
		font-weight: 950;
		line-height: 1;
	}

	.detail-side {
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: center;
		flex-shrink: 0;
		gap: 10rpx;
	}

	.detail-profit {
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.78);
		font-size: 23rpx;
		font-weight: 950;
		line-height: 1;
	}

	.detail-profit.is-income {
		color: var(--th-accent-14);
	}

	.detail-more {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		height: 44rpx;
		padding: 0 14rpx;
		border-radius: 8rpx;
		background: #d4af37;
		color: #1a1408;
		font-size: 20rpx;
		font-weight: 900;
		line-height: 1;
	}

	.detail-pager {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20rpx;
		margin-top: 8rpx;
		padding: 0;
		border: 0;
		background: transparent;
	}

	.detail-page-btn,
	.detail-page-current {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 64rpx;
		height: 64rpx;
		min-width: 64rpx;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: url('/static/beijn/biankuang2.webp') center / 100% 100% no-repeat;
		box-shadow: none;
		color: #DFC79E;
		font-size: 20rpx;
		font-weight: 950;
	}

	.detail-page-btn.is-disabled {
		opacity: 0.36;
	}

	.detail-page-current {
		width: 64rpx;
		min-width: 64rpx;
	}

	.number-modal-mask {
		position: fixed;
		inset: 0;
		z-index: 40;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		box-sizing: border-box;
		background: rgba(0, 0, 0, 0.6);
		backdrop-filter: blur(6px);
	}

	.number-modal {
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 1180px;
		max-height: 78vh;
		overflow: hidden;
		animation: numberModalEnter 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.number-modal-head {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
		padding: 8rpx 8rpx 18rpx;
	}

	.number-modal-title {
		color: #DFC79E;
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.2;
		text-align: center;
	}

	.number-modal-sub {
		color: rgba(255, 255, 255, 0.72);
		font-size: 24rpx;
		font-weight: 700;
		line-height: 1.2;
		text-align: center;
	}

	.number-modal-dismiss {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 88rpx;
		margin-top: 18rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 16rpx;
		background: #0a0a0a;
		color: #DFC79E;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1;
	}

	.number-modal-dismiss::after {
		border: 0;
	}

	.number-modal-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 12rpx;
		min-height: 220rpx;
		max-height: 52vh;
		overflow-y: auto;
		padding: 20rpx 22rpx;
	}

	.number-state {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 180rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 23rpx;
		font-weight: 800;
	}

	.number-row,
	.number-row.is-win,
	.number-row.is-lost,
	.number-row.is-pending {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
		padding: 17rpx 18rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		background-image: none;
	}

	.number-row-main {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 9rpx;
		min-width: 0;
	}

	.number-code-row {
		display: flex;
		align-items: center;
		gap: 9rpx;
		min-width: 0;
	}

	.number-code {
		min-width: 0;
		color: rgba(var(--th-tx-rgb), 0.9);
		font-size: 20rpx;
		font-weight: 900;
		line-height: 1.3;
		white-space: normal;
		word-break: break-all;
	}

	.number-hit-badge {
		flex-shrink: 0;
		padding: 5rpx 9rpx;
		border-radius: 7rpx;
		font-size: 17rpx;
		font-weight: 900;
		line-height: 1;
	}

	.number-hit-badge.is-win {
		background: rgba(var(--th-accent-rgb), 0.16);
		color: var(--th-accent-14);
	}

	.number-hit-badge.is-lost {
		background: rgba(var(--th-danger-rgb), 0.14);
		color: var(--th-danger);
	}

	.number-hit-badge.is-pending {
		background: rgba(212, 175, 55, 0.14);
		color: #DFC79E;
	}

	.number-value {
		min-width: 0;
		color: var(--th-tx-strong);
		font-size: 27rpx;
		font-weight: 950;
		letter-spacing: 1rpx;
		line-height: 1.3;
		white-space: normal;
		word-break: break-all;
	}

	.number-row-side {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		flex-shrink: 0;
		gap: 5rpx;
	}

	.number-win {
		color: var(--th-accent-14);
		font-size: 23rpx;
		font-weight: 950;
	}

	.number-mp-win {
		color: var(--th-gold-deep);
		font-size: 20rpx;
		font-weight: 950;
		line-height: 1.1;
	}

	.number-count {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 19rpx;
		font-weight: 800;
	}

	.number-pager {
		padding: 0 0 22rpx;
	}

	.record-order {
		min-width: 0;
		white-space: normal;
		word-break: break-all;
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

	.skeleton-card {
		display: block;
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

	@keyframes betRecordEnter {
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

	@keyframes betDetailEnter {
		from {
			opacity: 0;
			transform: translateY(-10rpx);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes numberModalEnter {
		from {
			opacity: 0;
			transform: translateY(36rpx);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.bottom-pad {
		height: calc(64rpx + env(safe-area-inset-bottom));
	}
</style>
