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
					<view class="ag-empty-ico" v-html="EMPTY_ICONS.team"></view>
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
				<view class="ag-empty-ico" v-html="EMPTY_ICONS.member"></view>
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

	// agent.html 的空状态图标：44px 玻璃圆 + 线性图标
	const EMPTY_ICONS = {
		member: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
		team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
	}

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
				EMPTY_ICONS,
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
		gap: 14px;
		color: #F4F5F7;
	}

	/* 通用磨砂卡（agent.html .glass-card） */
	.ag-tm-panel {
		box-sizing: border-box;
		padding: 16px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		/* 熔砂感不能放在卡片本身：backdrop-filter 会给 position: fixed 的后代
		   （日期筛选弹层 .tf-mask）创建 containing block，弹层会被裁进这张卡片里。
		   改用半透明面 + 描边承担质感，弹层才能正常铺满全屏。 */
		background: rgba(30, 31, 35, 0.78);
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
	}

	.ag-tm-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		margin-bottom: 12px;
	}

	.ag-tm-kicker {
		color: #8E929B;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.8px;
		line-height: 1.2;
		text-transform: uppercase;
		white-space: nowrap;
	}

	/* 分段控件（agent.html .pill-switch） */
	.ag-tm-toggle {
		display: flex;
		flex-shrink: 0;
		padding: 3px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 9px;
		background: rgba(0, 0, 0, 0.28);
	}

	.ag-tm-toggle-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 26px;
		padding: 0 10px;
		border-radius: 6px;
		color: #8E929B;
		font-size: 11.5px;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
	}

	.ag-tm-toggle-btn.is-active {
		background: rgba(255, 255, 255, 0.12);
		color: #F4F5F7;
	}

	.ag-tm-metrics {
		display: flex;
		gap: 8px;
	}

	.ag-tm-metric {
		position: relative;
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		padding: 12px 6px;
		border-radius: 11px;
		background: rgba(255, 255, 255, 0.03);
	}

	.ag-tm-metric-value {
		color: #F4F5F7;
		font-size: 19px;
		font-weight: 800;
		line-height: 1.1;
	}

	.ag-tm-metric-value.is-gold {
		color: #86CCDA;
	}

	.ag-tm-metric-label {
		color: #F4F5F7;
		font-size: 11.5px;
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
	}

	.ag-tm-metric-sub {
		color: #5E626B;
		font-size: 10.5px;
		font-weight: 500;
		line-height: 1.3;
		text-align: center;
	}

	.ag-tm-metric-split {
		display: none;
	}

	.ag-tm-level-filter {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 10px;
	}

	.ag-tm-lvl {
		padding: 12px 14px;
		margin-bottom: 8px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 12px;
		background: rgba(0, 0, 0, 0.22);
	}

	.ag-tm-lvl.is-total {
		border-color: rgba(134, 204, 218, 0.24);
		background: rgba(134, 204, 218, 0.08);
	}

	.ag-tm-lvl:last-child {
		margin-bottom: 0;
	}

	.ag-tm-lvl-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 10px;
	}

	.ag-tm-lvl-tag {
		padding: 3px 8px;
		border-radius: 6px;
		background: rgba(134, 204, 218, 0.14);
		color: #86CCDA;
		font-size: 11px;
		font-weight: 700;
		line-height: 1.3;
	}

	.ag-tm-lvl-meta {
		color: #8E929B;
		font-size: 11px;
		line-height: 1.3;
	}

	.ag-tm-lvl-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	.ag-tm-lvl-cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 3px;
		min-width: 0;
	}

	.ag-tm-lvl-grid .ag-tm-lvl-cell + .ag-tm-lvl-cell {
		border-left: 1px solid rgba(255, 255, 255, 0.06);
	}

	.ag-tm-lvl-value {
		max-width: 100%;
		color: #F4F5F7;
		font-size: 14px;
		font-weight: 800;
		line-height: 1.1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.ag-tm-lvl-value.is-gold {
		color: #86CCDA;
	}

	.ag-tm-lvl-label {
		color: #5E626B;
		font-size: 10.5px;
		line-height: 1.3;
	}

	/* 筛选胶囊（agent.html .filter-chip） */
	.ag-tm-filters {
		display: flex;
		gap: 8px;
	}

	.ag-tm-filter {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 34px;
		padding: 0 4px;
		border: 1px solid transparent;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.05);
		color: #8E929B;
		font-size: 12.5px;
		font-weight: 600;
	}

	.ag-tm-filter.is-active {
		border-color: rgba(255, 255, 255, 0.15);
		background: rgba(255, 255, 255, 0.12);
		color: #F4F5F7;
	}

	.ag-tm-status {
		display: flex;
		gap: 8px;
		margin: 10px 0 4px;
	}

	.ag-tm-status-btn {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 32px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.05);
		color: #8E929B;
		font-size: 12px;
		font-weight: 600;
	}

	.ag-tm-status-btn.is-active {
		background: rgba(255, 255, 255, 0.12);
		color: #F4F5F7;
	}

	.ag-tm-row {
		padding: 13px 0;
		border-top: 1px solid rgba(255, 255, 255, 0.05);
	}

	.ag-tm-row-main,
	.ag-tm-row-sub,
	.ag-tm-row-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}

	.ag-tm-id-wrap {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	.ag-tm-id {
		color: #F4F5F7;
		font-size: 13px;
		font-weight: 700;
	}

	.ag-tm-copy {
		color: rgba(134, 204, 218, 0.85);
		font-size: 12px;
		font-weight: 600;
	}

	.ag-tm-amount {
		color: #8E929B;
		font-size: 14px;
		font-weight: 800;
	}

	.ag-tm-amount.is-on {
		color: #86CCDA;
	}

	.ag-tm-row-sub {
		margin-top: 6px;
	}

	.ag-tm-meta,
	.ag-tm-amount-label {
		color: #8E929B;
		font-size: 11px;
		font-weight: 500;
	}

	.ag-tm-row-foot {
		margin-top: 8px;
	}

	.ag-tm-tag {
		padding: 2px 7px;
		border-radius: 6px;
		font-size: 10.5px;
		font-weight: 700;
		line-height: 1.4;
	}

	.ag-tm-tag.is-valid {
		color: #86CCDA;
		background: rgba(134, 204, 218, 0.14);
	}

	.ag-tm-tag.is-pending {
		color: rgba(244, 245, 247, 0.7);
		background: rgba(255, 255, 255, 0.08);
	}

	.ag-tm-tag.is-invalid {
		color: #E8909A;
		background: rgba(232, 144, 154, 0.12);
	}

	.ag-tm-reg {
		flex: 1;
		color: #5E626B;
		font-size: 10.5px;
		font-weight: 500;
		text-align: right;
	}

	.ag-tm-chevron {
		color: rgba(142, 146, 155, 0.8);
		font-size: 15px;
		line-height: 1;
	}

	.ag-tm-today {
		display: flex;
		gap: 12px;
		margin-top: 8px;
		padding: 8px 10px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 10px;
		background: rgba(0, 0, 0, 0.22);
	}

	.ag-tm-today-item {
		color: #8E929B;
		font-size: 11px;
		font-weight: 500;
	}

	/* 精致空状态（agent.html .empty-state） */
	.ag-tm-empty,
	.ag-cm-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 30px 16px 18px;
		text-align: center;
	}

	.ag-tm-empty text,
	.ag-cm-empty text {
		color: #8E929B;
		font-size: 13px;
		line-height: 1.4;
	}

	.ag-empty-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		color: #5E626B;
	}

	.ag-empty-ico :deep(svg) {
		display: block;
		width: 20px;
		height: 20px;
	}

	.ag-tm-end {
		padding: 16px 0 4px;
		color: #5E626B;
		font-size: 11.5px;
		text-align: center;
	}

	.ag-tm-more {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 36px;
		margin-top: 12px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.05);
		color: #F4F5F7;
		font-size: 12.5px;
		font-weight: 600;
	}

	/* 成员详情：底部磨砂 sheet（与登录弹层同一套玻璃语言） */
	.ag-tm-mask {
		position: fixed;
		inset: 0;
		z-index: 1000;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		box-sizing: border-box;
		background: rgba(0, 0, 0, 0.68);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}

	.ag-tm-modal {
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 100%;
		max-height: 82vh;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-bottom: 0 none;
		border-radius: 18px 18px 0 0;
		background: rgba(30, 31, 35, 0.94);
		box-shadow: 0 -20px 50px rgba(0, 0, 0, 0.5);
		backdrop-filter: blur(24px) saturate(140%);
		-webkit-backdrop-filter: blur(24px) saturate(140%);
		overflow: hidden;
		animation: agTmSheetUp 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@keyframes agTmSheetUp {
		from { transform: translateY(100%); }
		to { transform: translateY(0); }
	}

	.ag-tm-modal-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
		padding: 16px 16px 12px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
	}

	.ag-tm-modal-title {
		color: #F4F5F7;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
	}

	.ag-tm-modal-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 28px;
		height: 28px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.06);
		color: rgba(244, 245, 247, 0.7);
		font-size: 12px;
		line-height: 1;
	}

	.ag-tm-modal-body {
		padding: 16px 16px calc(20px + env(safe-area-inset-bottom));
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.ag-tm-user {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}

	.ag-tm-user-id {
		min-width: 0;
		color: #F4F5F7;
		font-size: 14px;
		font-weight: 700;
	}

	.ag-tm-user-state {
		flex-shrink: 0;
		padding: 4px 10px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
		color: rgba(244, 245, 247, 0.65);
		font-size: 11px;
		font-weight: 600;
	}

	.ag-tm-user-state.is-on {
		background: rgba(134, 204, 218, 0.14);
		color: #86CCDA;
	}

	.ag-tm-group {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 16px 0 8px;
		color: #8E929B;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.8px;
		text-transform: uppercase;
	}

	.ag-tm-detail-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}

	.ag-tm-detail-cell {
		padding: 10px 12px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 10px;
		background: rgba(0, 0, 0, 0.22);
	}

	.ag-tm-detail-label {
		display: block;
		margin-bottom: 4px;
		color: #8E929B;
		font-size: 10.5px;
		line-height: 1.3;
	}

	.ag-tm-detail-value {
		display: block;
		color: #F4F5F7;
		font-size: 14px;
		font-weight: 800;
		line-height: 1.2;
	}

	.ag-tm-detail-value.is-gold {
		color: #86CCDA;
	}

	.ag-tm-last {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		margin-top: 10px;
		padding: 10px 12px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 10px;
		background: rgba(0, 0, 0, 0.22);
	}

	.ag-tm-last-label {
		color: #8E929B;
		font-size: 11px;
	}

	.ag-tm-last-value {
		color: #F4F5F7;
		font-size: 12px;
		font-weight: 600;
	}
</style>
