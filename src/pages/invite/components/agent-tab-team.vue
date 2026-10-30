<template>
	<view class="ag-tm">
		<!-- 团队数据 -->
		<view class="ag-tm-panel">
			<view class="ag-tm-head">
				<text class="ag-tm-kicker">{{ ac.team.teamDataTitle }}</text>
				<view class="ag-tm-toggle">
					<view
						:class="['ag-tm-toggle-btn', { 'is-active': statsView === 'summary' }]"
						@tap="setStatsView('summary')"
					>
						<text>{{ ac.team.viewSummary }}</text>
					</view>
					<view
						:class="['ag-tm-toggle-btn', { 'is-active': statsView === 'level' }]"
						@tap="setStatsView('level')"
					>
						<text>{{ ac.team.viewByLevel }}</text>
					</view>
				</view>
			</view>

			<view v-if="statsView === 'summary'" class="ag-tm-metrics">
				<view class="ag-tm-metric">
					<text class="ag-tm-metric-value">{{ directCount }}</text>
					<text class="ag-tm-metric-label">{{ ac.team.summaryDirect }}</text>
					<text class="ag-tm-metric-sub">{{ ac.team.summaryDirectSub }}</text>
					<view class="ag-tm-metric-split"></view>
				</view>
				<view class="ag-tm-metric">
					<text class="ag-tm-metric-value">{{ teamCount }}</text>
					<text class="ag-tm-metric-label">{{ ac.team.summaryTeam }}</text>
					<text class="ag-tm-metric-sub">{{ ac.team.summaryTeamSub }}</text>
					<view class="ag-tm-metric-split"></view>
				</view>
				<view class="ag-tm-metric">
					<text class="ag-tm-metric-value is-gold">{{ validCount }}</text>
					<text class="ag-tm-metric-label">{{ ac.team.summaryValid }}</text>
					<text class="ag-tm-metric-sub">{{ ac.team.summaryValidSub }}</text>
				</view>
			</view>

			<view v-else class="ag-tm-level-wrap">
				<view class="ag-tm-level-filter">
					<agent-time-filter
						:value="statsTimeIndex"
						:options="c.timeOptions"
						:title="c.recordsTitle"
						:cancel-text="c.cancel"
						@change="onStatsTimeChange"
					/>
				</view>

				<template v-if="statsList.length">
					<view class="ag-tm-lvl is-total">
						<view class="ag-tm-lvl-head">
							<text class="ag-tm-lvl-tag">{{ ac.team.totalRow }}</text>
							<text class="ag-tm-lvl-meta">{{ statsTotal.newCount }} {{ ac.team.thNew }} · {{ statsTotal.activeCount }} {{ ac.team.thActive }}</text>
						</view>
						<view class="ag-tm-lvl-grid">
							<view class="ag-tm-lvl-cell">
								<text class="ag-tm-lvl-value">{{ formatMoneyShort(statsTotal.deposit) }}</text>
								<text class="ag-tm-lvl-label">{{ ac.team.deposits }}</text>
							</view>
							<view class="ag-tm-lvl-cell">
								<text class="ag-tm-lvl-value">{{ formatMoneyShort(statsTotal.bet) }}</text>
								<text class="ag-tm-lvl-label">{{ ac.team.bets }}</text>
							</view>
							<view class="ag-tm-lvl-cell">
								<text class="ag-tm-lvl-value is-gold">{{ formatMoneyShort(statsTotal.commission) }}</text>
								<text class="ag-tm-lvl-label">{{ ac.team.commissionLabel }}</text>
							</view>
						</view>
					</view>

					<view v-for="row in statsList" :key="row.level" class="ag-tm-lvl">
						<view class="ag-tm-lvl-head">
							<text class="ag-tm-lvl-tag">{{ ac.team.levelTabs[row.level - 1] }}</text>
							<text class="ag-tm-lvl-meta">{{ row.newCount }} {{ ac.team.thNew }} · {{ row.activeCount }} {{ ac.team.thActive }}</text>
						</view>
						<view class="ag-tm-lvl-grid">
							<view class="ag-tm-lvl-cell">
								<text class="ag-tm-lvl-value">{{ formatMoneyShort(row.deposit) }}</text>
								<text class="ag-tm-lvl-label">{{ ac.team.deposits }}</text>
							</view>
							<view class="ag-tm-lvl-cell">
								<text class="ag-tm-lvl-value">{{ formatMoneyShort(row.bet) }}</text>
								<text class="ag-tm-lvl-label">{{ ac.team.bets }}</text>
							</view>
							<view class="ag-tm-lvl-cell">
								<text class="ag-tm-lvl-value is-gold">{{ formatMoneyShort(row.commission) }}</text>
								<text class="ag-tm-lvl-label">{{ ac.team.commissionLabel }}</text>
							</view>
						</view>
					</view>
				</template>
				<view v-else-if="!statsLoading" class="ag-tm-empty">
					<text>{{ c.recordsEmpty }}</text>
				</view>
			</view>
		</view>

		<!-- 层级筛选 -->
		<view class="ag-tm-filters">
			<view
				v-for="(label, index) in levelTabItems"
				:key="index"
				:class="['ag-tm-filter', { 'is-active': levelIndex === index }]"
				@tap="selectLevel(index)"
			>
				<text>{{ label }}</text>
			</view>
		</view>

		<!-- 成员列表 -->
		<view class="ag-tm-panel">
			<view class="ag-tm-head">
				<text class="ag-tm-kicker">{{ ac.team.membersTitle }}</text>
				<agent-time-filter
					:value="recordsTimeIndex"
					:options="c.timeOptions"
					:title="c.recordsTitle"
					:cancel-text="c.cancel"
					@change="onRecordsTimeChange"
				/>
			</view>

			<view class="ag-tm-status">
				<view
					v-for="st in statusTabs"
					:key="st.key"
					:class="['ag-tm-status-btn', { 'is-active': statusFilter === st.key }]"
					@tap="statusFilter = st.key"
				>
					<text>{{ st.label }}</text>
				</view>
			</view>

			<view
				v-for="(item, index) in filteredRecords"
				:key="item.sonId"
				class="ag-tm-row"
				@tap="openDetail(item, index)"
			>
				<view class="ag-tm-row-main">
					<view class="ag-tm-id-wrap">
						<text class="ag-tm-id">ID: {{ item.sonId }}</text>
						<text class="ag-tm-copy" @tap.stop="copySonId(item)">⧉</text>
					</view>
					<text :class="['ag-tm-amount', { 'is-on': item.commissionGenerated > 0 }]">
						{{ formatAmount(item.commissionGenerated) }}
					</text>
				</view>
				<view class="ag-tm-row-sub">
					<text class="ag-tm-meta">{{ memberLevelLabel(item) }} · {{ item.activeStatus ? ac.team.accountActive : ac.team.accountInactive }}</text>
					<text class="ag-tm-amount-label">{{ ac.team.commissionLabel }}</text>
				</view>
				<view class="ag-tm-row-foot">
					<text :class="['ag-tm-tag', 'is-' + statusOf(item)]">{{ statusTagText(item) }}</text>
					<text class="ag-tm-reg">{{ ac.team.registerLabel }} {{ item.registerTime }}</text>
					<text class="ag-tm-chevron">›</text>
				</view>
				<view class="ag-tm-today">
					<text class="ag-tm-today-item">{{ ac.team.depositsToday }} {{ formatAmount(item.todayDeposit) }}</text>
					<text class="ag-tm-today-item">{{ ac.team.betsToday }} {{ formatAmount(item.todayValidBet) }}</text>
				</view>
			</view>

			<view v-if="!filteredRecords.length && !recordsLoading" class="ag-tm-empty">
				<text>{{ c.recordsEmpty }}</text>
			</view>
			<view v-if="records.length > 0 && !recordsNoMore" class="ag-tm-more" @tap="loadRecords(false)">
				<text>{{ recordsLoading ? '...' : c.loadMore }}</text>
			</view>
			<view v-else-if="records.length > 0" class="ag-tm-end">
				<text>{{ c.noMore }}</text>
			</view>
		</view>

		<!-- 成员详情：Teleport 到 body，避免被滚动容器/层叠上下文劫持 fixed 定位（否则头部和底栏点得到） -->
		<teleport to="body">
			<view v-if="detailVisible" class="ag-tm-mask" @tap.stop="detailVisible = false">
				<view class="ag-tm-modal" @tap.stop>
					<view class="ag-tm-modal-head">
						<text class="ag-tm-modal-title">{{ ac.team.detailTitle }}</text>
						<text class="ag-tm-modal-close" @tap="detailVisible = false">✕</text>
					</view>

					<view v-if="detailItem" class="ag-tm-modal-body">
					<view class="ag-tm-user">
						<text class="ag-tm-user-id">ID: {{ detailItem.sonId }} · {{ memberLevelLabel(detailItem) }}</text>
						<text :class="['ag-tm-user-state', { 'is-on': detailItem.activeStatus }]">
							{{ detailItem.activeStatus ? ac.team.accountActive : ac.team.accountInactive }}
						</text>
					</view>

					<text class="ag-tm-group">{{ ac.team.todayTitle }}</text>
					<view class="ag-tm-detail-grid">
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.deposits }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailItem.todayDeposit) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.bets }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailItem.todayBet) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.validBets }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailItem.todayValidBet) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.commissionLabel }}</text>
							<text class="ag-tm-detail-value is-gold">{{ formatAmount(detailItem.todayCommission) }}</text>
						</view>
					</view>

					<text class="ag-tm-group">{{ ac.team.totalsTitle }}</text>
					<view class="ag-tm-detail-grid">
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.depositsTotal }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailItem.totalin) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.betsTotal }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailItem.totalBet) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.validBets }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailItem.totalValidBet) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.commissionTotal }}</text>
							<text class="ag-tm-detail-value is-gold">{{ formatAmount(detailItem.commissionGenerated) }}</text>
						</view>
					</view>

					<view class="ag-tm-last">
						<text class="ag-tm-last-label">{{ ac.team.lastActivity }}</text>
						<text class="ag-tm-last-value">{{ detailItem.loginTime || '--' }}</text>
					</view>
					</view>
				</view>
			</view>
		</teleport>
	</view>
</template>

<script>
	import { getLocale } from '@/i18n/index.js'
	import { getInvitePageContent } from '@/utils/invite-page-content.js'
	import { getAgentCenterContent } from '@/utils/agent-center-content.js'
	import { getSonDetail, getAgentTeamStats } from '@/api/invite.js'
	import AgentTimeFilter from './agent-time-filter.vue'

	export default {
		name: 'AgentTabTeam',
		components: {
			AgentTimeFilter
		},
		props: {
			agentData: {
				type: Object,
				default: null
			}
		},
		data() {
			return {
				levelIndex: 0,
				statusFilter: 'all',
				statsView: 'summary',
				statsTimeIndex: 2,
				statsLoading: false,
				statsLoaded: false,
				statsList: [],
				records: [],
				recordsPage: 1,
				recordsPageSize: 10,
				recordsTotal: 0,
				recordsLoading: false,
				recordsNoMore: false,
				recordsTimeIndex: 2,
				detailVisible: false,
				detailItem: null,
				detailIndex: 0
			}
		},
		computed: {
			c() {
				return getInvitePageContent(getLocale())
			},
			ac() {
				return getAgentCenterContent(getLocale())
			},
			directCount() {
				const a = this.agentData || {}
				return a.totalDirectCount != null ? String(a.totalDirectCount) : '--'
			},
			validCount() {
				const a = this.agentData || {}
				return a.teamCount != null ? String(a.teamCount) : '--'
			},
			teamCount() {
				const a = this.agentData || {}
				const total = a.totalTeamCount != null ? a.totalTeamCount : a.teamCount
				return total != null ? String(total) : '--'
			},
			levelTabItems() {
				const a = this.agentData || {}
				const n1 = Number(a.totalDirectCount)
				const n2 = Number(a.totalLevel2Count)
				const total = Number(a.totalTeamCount != null ? a.totalTeamCount : a.teamCount)
				const n3 = (Number.isFinite(total) && Number.isFinite(n1) && Number.isFinite(n2))
					? Math.max(0, total - n1 - n2)
					: null
				const counts = [
					Number.isFinite(n1) ? n1 : null,
					Number.isFinite(n2) ? n2 : null,
					n3
				]
				return this.ac.team.levelTabs.map((label, i) => {
					return counts[i] != null ? label + ' · ' + counts[i] : label
				})
			},
			statusTabs() {
				const t = this.ac.team
				return [
					{ key: 'all', label: t.statusAll },
					{ key: 'valid', label: t.statusValid },
					{ key: 'pending', label: t.statusPending }
				]
			},
			filteredRecords() {
				if (this.statusFilter === 'all') return this.records
				return this.records.filter((item) => this.statusOf(item) === this.statusFilter)
			},
			statsTotal() {
				const t = { newCount: 0, activeCount: 0, deposit: 0, bet: 0, commission: 0 }
				this.statsList.forEach((row) => {
					t.newCount += Number(row.newCount) || 0
					t.activeCount += Number(row.activeCount) || 0
					t.deposit += Number(row.deposit) || 0
					t.bet += Number(row.bet) || 0
					t.commission += Number(row.commission) || 0
				})
				return t
			}
		},
		created() {
			this.loadRecords(true)
		},
		methods: {
			statusOf(item) {
				if (item.lockFlag !== 0 && item.lockFlag != null) return 'invalid'
				if (item.availFlag) return 'valid'
				return 'pending'
			},
			statusTagText(item) {
				const t = this.ac.team
				const st = this.statusOf(item)
				if (st === 'valid') return '✓ ' + t.tagValid
				if (st === 'invalid') return '✕ ' + t.tagInvalid
				return '◷ ' + t.tagPending
			},
			copySonId(item) {
				uni.setClipboardData({
					data: String(item.sonId),
					success: () => {
						uni.showToast({ title: this.c.copied, icon: 'none' })
					}
				})
			},
			openDetail(item, index) {
				this.detailItem = item
				this.detailIndex = index
				this.detailVisible = true
			},
			setStatsView(view) {
				if (this.statsView === view) return
				this.statsView = view
				if (view === 'level' && !this.statsLoaded) {
					this.loadTeamStats()
				}
			},
			loadTeamStats() {
				if (this.statsLoading) return
				this.statsLoading = true
				getAgentTeamStats(this.statsTimeIndex).then((data) => {
					this.statsList = Array.isArray(data) ? data : []
					this.statsLoaded = true
				}).catch(() => {
				}).finally(() => {
					this.statsLoading = false
				})
			},
			formatMoneyShort(val) {
				if (val === null || val === undefined || val === '') return '--'
				const n = parseFloat(val)
				if (!Number.isFinite(n)) return '--'
				if (Math.abs(n) >= 1000) {
					return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
				}
				return '$' + n.toFixed(2)
			},
			selectLevel(index) {
				if (this.levelIndex === index) return
				this.levelIndex = index
				this.loadRecords(true)
			},
			memberLevelLabel(item) {
				const lv = Number(item && (item.childLevel != null ? item.childLevel : item.level))
				const idx = Number.isFinite(lv) && lv >= 1 ? lv - 1 : this.levelIndex
				return this.ac.team.levelTabs[idx] || ''
			},
			onStatsTimeChange(index) {
				if (this.statsTimeIndex === index) return
				this.statsTimeIndex = index
				this.loadTeamStats()
			},
			onRecordsTimeChange(index) {
				if (this.recordsTimeIndex === index) return
				this.recordsTimeIndex = index
				this.loadRecords(true)
			},
			loadRecords(reset = false) {
				if (this.recordsLoading) return
				if (!reset && this.recordsNoMore) return
				if (reset) {
					this.recordsPage = 1
					this.recordsNoMore = false
					this.records = []
				}
				const time = this.recordsTimeIndex
				const childLevel = this.levelIndex + 1
				this.recordsLoading = true
				getSonDetail({ pageNo: this.recordsPage, pageSize: this.recordsPageSize, time, childLevel })
					.then((page) => {
						const list = this.extractRecords(page)
						this.recordsTotal = Number(page && page.total) || 0
						if (reset) {
							this.records = list
						} else {
							this.records = this.records.concat(list)
						}
						const current = Number(page && page.current) || this.recordsPage
						const pages = Number(page && page.pages) || 0
						this.recordsNoMore = list.length < this.recordsPageSize
							|| (this.recordsTotal > 0 && this.records.length >= this.recordsTotal)
							|| (pages > 0 && current >= pages)
						if (!this.recordsNoMore) this.recordsPage = current + 1
					})
					.catch(() => {
					})
					.finally(() => {
						this.recordsLoading = false
					})
			},
			extractRecords(page) {
				if (Array.isArray(page)) return page
				if (page && Array.isArray(page.records)) return page.records
				if (page && Array.isArray(page.list)) return page.list
				if (page && Array.isArray(page.rows)) return page.rows
				return []
			},
			formatAmount(val) {
				if (val === null || val === undefined || val === '') return '--'
				const n = parseFloat(val)
				if (!Number.isFinite(n)) return '--'
				return '$' + n.toFixed(2)
			}
		}
	}
</script>

<style scoped>
	.ag-tm {
		display: flex;
		flex-direction: column;
		gap: 22rpx;
		color: #fff;
	}

	.ag-tm-panel {
		padding: 24rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 14rpx;
		background: rgba(10, 10, 10, 0.88);
	}

	.ag-tm-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-bottom: 20rpx;
	}

	.ag-tm-kicker {
		color: rgba(246, 217, 138, 0.75);
		font-size: 20rpx;
		font-weight: 750;
		letter-spacing: 2rpx;
		text-transform: uppercase;
	}

	.ag-tm-toggle {
		display: flex;
		gap: 8rpx;
	}

	.ag-tm-toggle-btn {
		height: 52rpx;
		padding: 0 18rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 8rpx;
		background: #12100c;
		color: rgba(255, 255, 255, 0.5);
		font-size: 20rpx;
		font-weight: 750;
	}

	.ag-tm-toggle-btn.is-active {
		border-color: #d4af37;
		background: rgba(212, 175, 55, 0.14);
		color: #f6d98a;
	}

	.ag-tm-metrics {
		display: flex;
		border: 1rpx solid rgba(212, 175, 55, 0.22);
		border-radius: 10rpx;
		background: #12100c;
		overflow: hidden;
	}

	.ag-tm-metric {
		position: relative;
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
		padding: 24rpx 8rpx;
		min-width: 0;
	}

	.ag-tm-metric-value {
		color: #fff;
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1;
	}

	.ag-tm-metric-value.is-gold {
		color: #f6d98a;
	}

	.ag-tm-metric-label {
		color: rgba(255, 255, 255, 0.72);
		font-size: 20rpx;
		font-weight: 750;
		text-align: center;
	}

	.ag-tm-metric-sub {
		color: rgba(255, 255, 255, 0.4);
		font-size: 18rpx;
		font-weight: 600;
		text-align: center;
	}

	.ag-tm-metric-split {
		position: absolute;
		top: 18rpx;
		bottom: 18rpx;
		right: 0;
		width: 1rpx;
		background: rgba(212, 175, 55, 0.22);
	}

	.ag-tm-level-filter {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 16rpx;
	}

	.ag-tm-lvl {
		padding: 18rpx;
		margin-bottom: 12rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		border-radius: 10rpx;
		background: #12100c;
	}

	.ag-tm-lvl.is-total {
		border-color: rgba(212, 175, 55, 0.35);
		background: rgba(212, 175, 55, 0.08);
	}

	.ag-tm-lvl:last-child {
		margin-bottom: 0;
	}

	.ag-tm-lvl-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin-bottom: 16rpx;
	}

	.ag-tm-lvl-tag {
		padding: 4rpx 14rpx;
		border-radius: 6rpx;
		background: rgba(212, 175, 55, 0.14);
		color: #f6d98a;
		font-size: 20rpx;
		font-weight: 800;
	}

	.ag-tm-lvl-meta {
		color: rgba(255, 255, 255, 0.45);
		font-size: 20rpx;
		font-weight: 650;
	}

	.ag-tm-lvl-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	.ag-tm-lvl-cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6rpx;
		min-width: 0;
	}

	.ag-tm-lvl-grid .ag-tm-lvl-cell + .ag-tm-lvl-cell {
		border-left: 1rpx solid rgba(255, 255, 255, 0.08);
	}

	.ag-tm-lvl-value {
		color: #fff;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1.1;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ag-tm-lvl-value.is-gold {
		color: #f6d98a;
	}

	.ag-tm-lvl-label {
		color: rgba(255, 255, 255, 0.42);
		font-size: 18rpx;
		font-weight: 650;
	}

	.ag-tm-filters {
		display: flex;
		gap: 10rpx;
	}

	.ag-tm-filter {
		flex: 1;
		height: 56rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 8rpx;
		background: rgba(10, 10, 10, 0.88);
		color: rgba(255, 255, 255, 0.5);
		font-size: 20rpx;
		font-weight: 750;
	}

	.ag-tm-filter.is-active {
		border-color: #d4af37;
		background: rgba(212, 175, 55, 0.14);
		color: #f6d98a;
	}

	.ag-tm-status {
		display: flex;
		gap: 10rpx;
		margin-bottom: 8rpx;
	}

	.ag-tm-status-btn {
		flex: 1;
		height: 52rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1rpx solid rgba(255, 255, 255, 0.1);
		border-radius: 8rpx;
		background: #12100c;
		color: rgba(255, 255, 255, 0.5);
		font-size: 20rpx;
		font-weight: 750;
	}

	.ag-tm-status-btn.is-active {
		border-color: rgba(212, 175, 55, 0.45);
		color: #f6d98a;
		background: rgba(212, 175, 55, 0.1);
	}

	.ag-tm-row {
		padding: 22rpx 0;
		border-top: 1rpx solid rgba(255, 255, 255, 0.08);
	}

	.ag-tm-row-main,
	.ag-tm-row-sub,
	.ag-tm-row-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
	}

	.ag-tm-id-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
	}

	.ag-tm-id {
		color: #fff;
		font-size: 26rpx;
		font-weight: 850;
	}

	.ag-tm-copy {
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 700;
	}

	.ag-tm-amount {
		color: rgba(255, 255, 255, 0.45);
		font-size: 28rpx;
		font-weight: 900;
	}

	.ag-tm-amount.is-on {
		color: #f6d98a;
	}

	.ag-tm-row-sub {
		margin-top: 10rpx;
	}

	.ag-tm-meta,
	.ag-tm-amount-label {
		color: rgba(255, 255, 255, 0.45);
		font-size: 20rpx;
		font-weight: 650;
	}

	.ag-tm-row-foot {
		margin-top: 12rpx;
	}

	.ag-tm-tag {
		padding: 4rpx 12rpx;
		border-radius: 6rpx;
		font-size: 18rpx;
		font-weight: 800;
	}

	.ag-tm-tag.is-valid {
		color: #f6d98a;
		background: rgba(212, 175, 55, 0.14);
	}

	.ag-tm-tag.is-pending {
		color: rgba(255, 255, 255, 0.7);
		background: rgba(255, 255, 255, 0.08);
	}

	.ag-tm-tag.is-invalid {
		color: #ff8793;
		background: rgba(255, 92, 112, 0.12);
	}

	.ag-tm-reg {
		flex: 1;
		color: rgba(255, 255, 255, 0.35);
		font-size: 18rpx;
		font-weight: 600;
		text-align: right;
	}

	.ag-tm-chevron {
		color: #f6d98a;
		font-size: 34rpx;
		line-height: 1;
	}

	.ag-tm-today {
		display: flex;
		gap: 20rpx;
		margin-top: 14rpx;
		padding: 12rpx 14rpx;
		border-radius: 8rpx;
		background: #12100c;
		border: 1rpx solid rgba(212, 175, 55, 0.18);
	}

	.ag-tm-today-item {
		color: rgba(255, 255, 255, 0.55);
		font-size: 20rpx;
		font-weight: 650;
	}

	.ag-tm-empty,
	.ag-tm-end {
		padding: 40rpx 0 12rpx;
		text-align: center;
		color: rgba(255, 255, 255, 0.4);
		font-size: 22rpx;
		font-weight: 650;
	}

	.ag-tm-more {
		margin-top: 18rpx;
		height: 72rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1rpx solid rgba(212, 175, 55, 0.4);
		border-radius: 10rpx;
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 800;
	}

	.ag-tm-mask {
		position: fixed;
		inset: 0;
		z-index: 1000;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 40rpx 32rpx;
		background: rgba(0, 0, 0, 0.78);
	}

	.ag-tm-modal {
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 620rpx;
		max-height: 80vh;
		border: 1rpx solid rgba(212, 175, 55, 0.42);
		border-radius: 24rpx;
		background:
			radial-gradient(circle at 88% 0%, rgba(212, 175, 55, 0.14), transparent 44%),
			#0d0b08;
		box-shadow: 0 30rpx 80rpx rgba(0, 0, 0, 0.6);
		overflow: hidden;
	}

	.ag-tm-modal-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
		padding: 24rpx 24rpx 20rpx;
		border-bottom: 1rpx solid rgba(212, 175, 55, 0.18);
	}

	.ag-tm-modal-title {
		position: relative;
		padding-left: 20rpx;
		color: #f6d98a;
		font-size: 30rpx;
		font-weight: 900;
	}

	.ag-tm-modal-title::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		width: 6rpx;
		height: 28rpx;
		border-radius: 999rpx;
		transform: translateY(-50%);
		background: linear-gradient(180deg, #fff1c4, #e0a43a);
	}

	.ag-tm-modal-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 52rpx;
		height: 52rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.18);
		border-radius: 50%;
		color: rgba(255, 255, 255, 0.65);
		font-size: 24rpx;
	}

	.ag-tm-modal-body {
		padding: 24rpx;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.ag-tm-user {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin-bottom: 22rpx;
	}

	.ag-tm-user-id {
		min-width: 0;
		color: #fff;
		font-size: 28rpx;
		font-weight: 850;
	}

	.ag-tm-user-state {
		flex-shrink: 0;
		padding: 6rpx 18rpx;
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.08);
		color: rgba(255, 255, 255, 0.6);
		font-size: 20rpx;
		font-weight: 750;
	}

	.ag-tm-user-state.is-on {
		background: rgba(212, 175, 55, 0.14);
		color: #f6d98a;
	}

	.ag-tm-group {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin: 20rpx 0 14rpx;
		color: rgba(246, 217, 138, 0.8);
		font-size: 20rpx;
		font-weight: 750;
		letter-spacing: 2rpx;
		text-transform: uppercase;
	}

	.ag-tm-group::before {
		content: '';
		width: 6rpx;
		height: 20rpx;
		border-radius: 999rpx;
		background: linear-gradient(180deg, #fff1c4, #e0a43a);
	}

	.ag-tm-detail-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12rpx;
	}

	.ag-tm-detail-cell {
		padding: 16rpx 18rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.18);
		border-radius: 12rpx;
		background: #14110b;
	}

	.ag-tm-detail-label {
		display: block;
		color: rgba(255, 255, 255, 0.45);
		font-size: 19rpx;
		font-weight: 650;
		margin-bottom: 8rpx;
	}

	.ag-tm-detail-value {
		display: block;
		color: #fff;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1.15;
	}

	.ag-tm-detail-value.is-gold {
		color: #f6d98a;
	}

	.ag-tm-last {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin-top: 14rpx;
		padding: 18rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.18);
		border-radius: 12rpx;
		background: #14110b;
	}

	.ag-tm-last-label {
		color: rgba(255, 255, 255, 0.45);
		font-size: 20rpx;
		font-weight: 650;
	}

	.ag-tm-last-value {
		color: #fff;
		font-size: 22rpx;
		font-weight: 750;
	}
</style>
