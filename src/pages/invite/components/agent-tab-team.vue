<template>
	<view class="ag-tm">
		<!-- 团队数据 -->
		<view class="ag-tm-panel">
			<!-- 后端 userSon/{id} 只有 1、2 级的首充/充值，没有 3 级与投注/佣金拆分，
			     分级视图残缺，故只保留汇总，去掉「汇总/分级」切换。 -->
			<view class="ag-tm-head">
				<text class="ag-tm-kicker">{{ ac.team.teamDataTitle }}</text>
			</view>

			<view class="ag-tm-metrics">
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
					<text class="ag-tm-meta">{{ memberLevelLabel(item) ? memberLevelLabel(item) + ' · ' : '' }}{{ item.activeStatus ? ac.team.accountActive : ac.team.accountInactive }}</text>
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

					<view v-if="detailLoading" class="ag-tm-modal-body ag-tm-detail-loading">...</view>
					<view v-else-if="detailRow" class="ag-tm-modal-body">
					<view class="ag-tm-user">
						<text class="ag-tm-user-id">ID: {{ detailRow.who_add_id }}{{ detailRow.who_add_lever ? ' · V' + detailRow.who_add_lever : '' }}</text>
						<text v-if="detailRow.first_add === 1" class="ag-tm-user-state is-on">{{ ac.team.firstRecharge }}</text>
					</view>

					<text class="ag-tm-group">{{ ac.team.todayTitle }}</text>
					<view class="ag-tm-detail-grid">
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.registrationDate }}</text>
							<text class="ag-tm-detail-value">{{ detailDate(detailRow.create_time) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.loginDate }}</text>
							<text class="ag-tm-detail-value">{{ detailDate(detailRow.login_time) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.yourSubordinates }}</text>
							<text class="ag-tm-detail-value">{{ detailRow.child_count != null ? detailRow.child_count : '--' }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.commissionLabel }}</text>
							<text class="ag-tm-detail-value is-gold">{{ formatAmount(detailRow.commission) }}</text>
						</view>
					</view>

					<text class="ag-tm-group">{{ ac.team.totalsTitle }}</text>
					<view class="ag-tm-detail-grid">
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.directRecharge }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailTotal.son1_add_money) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.directFirstRecharge }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailTotal.son1_first_add) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.otherDeposit }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailTotal.son2_add_money) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.otherFirstRecharge }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailTotal.son2_first_add) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.totalDeposit }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailTotal.all_add) }}</text>
						</view>
						<view class="ag-tm-detail-cell">
							<text class="ag-tm-detail-label">{{ ac.team.totalFirstDeposit }}</text>
							<text class="ag-tm-detail-value">{{ formatAmount(detailTotal.first_add_all) }}</text>
						</view>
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
	import { getSonDetail, getUserSonTotal, resolveTimeRange } from '@/api/invite.js'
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
				statusFilter: 'all',
				records: [],
				recordsPage: 1,
				recordsPageSize: 10,
				recordsTotal: 0,
				recordsLoading: false,
				recordsNoMore: false,
				recordsTimeIndex: 2,
				detailVisible: false,
				detailItem: null,
				detailIndex: 0,
				detailRow: null,
				detailTotal: {},
				detailLoading: false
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
			// 详情数据源：PUT /userSon/1（对齐 brazil get_user_son_total），返回 { list, total }。
			// 用当前成员 id 从 list 里匹配对应行；total 是团队汇总，直接展示接口返回字段。
			openDetail(item, index) {
				this.detailItem = item
				this.detailIndex = index
				this.detailVisible = true
				this.detailRow = null
				this.detailTotal = {}
				this.detailLoading = true
				const { begin, end } = resolveTimeRange(this.recordsTimeIndex)
				const sonId = item && item.sonId
				getUserSonTotal(1, begin, end)
					.then((data) => {
						const body = data || {}
						const list = Array.isArray(body.list) ? body.list : []
						this.detailTotal = body.total || {}
						// 优先按 sonId 精确匹配，退而取第一行
						const matched = list.find((row) => String(row && row.who_add_id) === String(sonId)) || list[0] || null
						this.detailRow = matched
					})
					.catch(() => {
						this.detailRow = null
						this.detailTotal = {}
					})
					.finally(() => {
						this.detailLoading = false
					})
			},
			// 日期字段（create_time / login_time）只取日期部分，空值显示 --
			detailDate(value) {
				if (!value) return '--'
				return String(value).split(' ')[0]
			},
			// 后端 sonDetail 不返回层级字段：没有就留空，模板不再拼层级文案
			memberLevelLabel(item) {
				const lv = Number(item && (item.childLevel != null ? item.childLevel : item.level))
				if (!Number.isFinite(lv) || lv < 1) return ''
				return this.ac.team.levelTabs[lv - 1] || ''
			},
			onRecordsTimeChange(index) {
				if (this.recordsTimeIndex === index) return
				this.recordsTimeIndex = index
				this.loadRecords(true)
			},
			loadRecords(reset = false) {
				if (this.recordsLoading) return
				if (!reset && this.recordsNoMore) return
				// 数据源：PUT /user/userSon/sonDetail（对齐 brazil-f-f 的 get_subordinate_data）
				// 后端一次返回全量数组，没有分页；时间范围用秒级时间戳 begin / end。
				if (reset) {
					this.recordsPage = 1
					this.recordsNoMore = false
					this.records = []
				}
				const { begin, end } = resolveTimeRange(this.recordsTimeIndex)
				this.recordsLoading = true
				getSonDetail({ begin, end })
					.then((list) => {
						const rows = (Array.isArray(list) ? list : []).map((item) => this.mapRecord(item))
						this.records = rows
						this.recordsTotal = rows.length
						this.recordsNoMore = true
					})
					.catch(() => {
					})
					.finally(() => {
						this.recordsLoading = false
					})
			},
			// 后端字段（sonDetail）：sonId / vipLevel / registerTime / loginTime / totalBet /
			// commissionGenerated / netProfit / currentBalance / activeStatus / lockFlag
			mapRecord(item) {
				const src = item || {}
				const active = src.activeStatus
				return {
					...src,
					sonId: src.sonId,
					childLevel: src.childLevel != null ? src.childLevel : src.level,
					// 页面用 availFlag 判「有效」，后端给的是 activeStatus（true / 'Ativo'）
					availFlag: active === true || active === 1 || active === 'Ativo',
					commissionGenerated: src.commissionGenerated,
					registerTime: src.registerTime || '',
					loginTime: src.loginTime || ''
				}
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
		background: rgba(34, 31, 31, 0.78);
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
		color: #989192;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.8px;
		line-height: 1.2;
		text-transform: uppercase;
		white-space: nowrap;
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
		color: #8998AF;
	}

	.ag-tm-metric-label {
		color: #F4F5F7;
		font-size: 11.5px;
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
	}

	.ag-tm-metric-sub {
		color: #686162;
		font-size: 10.5px;
		font-weight: 500;
		line-height: 1.3;
		text-align: center;
	}

	.ag-tm-metric-split {
		display: none;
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
		color: #989192;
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
		color: rgba(137, 152, 175, 0.85);
		font-size: 12px;
		font-weight: 600;
	}

	.ag-tm-amount {
		color: #989192;
		font-size: 14px;
		font-weight: 800;
	}

	.ag-tm-amount.is-on {
		color: #8998AF;
	}

	.ag-tm-row-sub {
		margin-top: 6px;
	}

	.ag-tm-meta,
	.ag-tm-amount-label {
		color: #989192;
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
		color: #8998AF;
		background: rgba(137, 152, 175, 0.14);
	}

	.ag-tm-tag.is-pending {
		color: rgba(244, 245, 247, 0.7);
		background: rgba(255, 255, 255, 0.08);
	}

	.ag-tm-tag.is-invalid {
		color: #DC9C9E;
		background: rgba(220, 156, 158, 0.12);
	}

	.ag-tm-reg {
		flex: 1;
		color: #686162;
		font-size: 10.5px;
		font-weight: 500;
		text-align: right;
	}

	.ag-tm-chevron {
		color: rgba(152, 145, 146, 0.8);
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
		color: #989192;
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
		color: #989192;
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
		color: #686162;
	}

	.ag-empty-ico :deep(svg) {
		display: block;
		width: 20px;
		height: 20px;
	}

	.ag-tm-end {
		padding: 16px 0 4px;
		color: #686162;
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
		background: rgba(34, 31, 31, 0.94);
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
		background: rgba(137, 152, 175, 0.14);
		color: #8998AF;
	}

	.ag-tm-group {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 16px 0 8px;
		color: #989192;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.8px;
		text-transform: uppercase;
	}

	.ag-tm-detail-loading {
		min-height: 120px;
		display: flex;
		align-items: center;
		justify-content: center;
		color: #989192;
		font-size: 13px;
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
		color: #989192;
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
		color: #8998AF;
	}
</style>
