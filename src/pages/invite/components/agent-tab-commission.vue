<template>
	<view class="ag-cm">
		<view class="ag-cm-summary">
			<view v-for="(item, index) in summaryList" :key="item.key" class="ag-cm-metric">
				<text class="ag-cm-metric-value">{{ item.value }}</text>
				<text class="ag-cm-metric-label">{{ item.label }}</text>
				<view v-if="index < summaryList.length - 1" class="ag-cm-metric-split"></view>
			</view>
		</view>

		<view class="ag-cm-panel">
			<view class="ag-cm-head">
				<text class="ag-cm-kicker">{{ cm.commissionTitle }}</text>
				<agent-time-filter
					:value="dateIndex"
					:options="c.timeOptions"
					:title="cm.commissionTitle"
					:cancel-text="c.cancel"
					@change="onTimeChange"
				/>
			</view>

			<view class="ag-cm-filters">
				<view
					v-for="filter in levelFilters"
					:key="filter.key"
					:class="['ag-cm-filter', { 'is-active': selectedLevel === filter.value }]"
					@tap="selectLevel(filter.value)"
				>
					<text>{{ filter.label }}</text>
				</view>
			</view>

			<view v-for="(item, index) in visibleRecords" :key="recordKey(item, index)" class="ag-cm-row">
				<view class="ag-cm-row-main">
					<text class="ag-cm-type">{{ typeLabel(item) }}</text>
					<text class="ag-cm-amount">+{{ money(item.amount) }}</text>
				</view>
				<view class="ag-cm-row-sub">
					<text class="ag-cm-source">{{ sourceLabel(item) }}</text>
					<text :class="['ag-cm-status', statusClass(item)]">{{ statusLabel(item) }}</text>
				</view>
				<view
					:class="['ag-cm-row-foot', { 'is-expandable': hasRecordDetails(item) }]"
					@tap="onRecordFooterTap(item, index)"
				>
					<text class="ag-cm-time">{{ formatTime(item.rewardTime || item.createTime || item.statisticalTime) }}</text>
					<text v-if="hasRecordDetails(item)" :class="['ag-cm-chevron', { 'is-expanded': isRecordExpanded(item, index) }]">›</text>
				</view>
				<view v-if="hasRecordDetails(item) && isRecordExpanded(item, index)" class="ag-cm-detail">
					<text class="ag-cm-detail-line">{{ cm.validBets }} · {{ validBetText(item) }}</text>
					<text class="ag-cm-detail-line">{{ cm.appliedRate }} · {{ rateText(item) }}</text>
				</view>
			</view>

			<view v-if="!loading && visibleRecords.length === 0 && !hasMore" class="ag-cm-empty">
				<view class="ag-empty-ico" v-html="EMPTY_ICONS.record"></view>
				<text>{{ cm.empty }}</text>
			</view>
			<view v-if="hasMore" class="ag-cm-more" @tap="loadRecords(false)">
				<text>{{ loading ? '...' : cm.loadMore }}</text>
			</view>
			<view v-else-if="visibleRecords.length > 0" class="ag-cm-end">
				<text>{{ cm.noMore }}</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { getLocale } from '@/i18n/index.js'
	import { getInvitePageContent } from '@/utils/invite-page-content.js'
	import { getAgentCenterContent } from '@/utils/agent-center-content.js'
	import { getAgentCommissionSummary, getAgentCommissionList } from '@/api/invite.js'
	import AgentTimeFilter from './agent-time-filter.vue'

	// agent.html 的空状态图标：44px 玻璃圆 + 线性图标
	const EMPTY_ICONS = {
		record: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>'
	}

	export default {
		name: 'AgentTabCommission',
		components: {
			AgentTimeFilter
		},
		data() {
			return {
				EMPTY_ICONS,
				summary: null,
				records: [],
				page: 1,
				pageSize: 10,
				total: 0,
				loading: false,
				requestId: 0,
				expandedRecordKeys: [],
				dateIndex: 0,
				selectedLevel: null
			}
		},
		computed: {
			c() {
				return getInvitePageContent(getLocale())
			},
			ac() {
				return getAgentCenterContent(getLocale())
			},
			cm() {
				return this.ac.commission
			},
			summaryList() {
				const s = this.summary
				const fmt = (v) => (s == null || v == null ? '--' : this.money(v))
				const pending = this.firstValue(s, ['pending', 'pendingAmount', 'unsettled', 'unsettledAmount'])
				const hasPending = pending != null
				return [
					{ key: 'today', label: this.cm.summaryToday, value: fmt(s && s.today) },
					{
						key: hasPending ? 'pending' : 'yesterday',
						label: hasPending ? this.cm.summaryPending : this.cm.summaryYesterday,
						value: fmt(hasPending ? pending : (s && s.yesterday))
					},
					{ key: 'total', label: this.cm.summaryTotal, value: fmt(s && s.total) }
				]
			},
			levelFilters() {
				return [
					{ key: 'all', value: null, label: this.cm.filterAll },
					{ key: 'level1', value: 1, label: `${this.cm.level} 1` },
					{ key: 'level2', value: 2, label: `${this.cm.level} 2` },
					{ key: 'level3', value: 3, label: `${this.cm.level} 3` }
				]
			},
			visibleRecords() {
				if (this.selectedLevel == null) return this.records
				return this.records.filter((item) => Number(item.rewardLevel || item.level) === this.selectedLevel)
			},
			hasMore() {
				return this.records.length < this.total
			}
		},
		created() {
			this.loadSummary()
			this.loadRecords(true)
		},
		methods: {
			firstValue(source, keys) {
				if (!source) return null
				for (let i = 0; i < keys.length; i += 1) {
					const value = source[keys[i]]
					if (value !== undefined && value !== null && value !== '') return value
				}
				return null
			},
			money(val) {
				const n = parseFloat(val)
				return '$' + (Number.isFinite(n) ? n : 0).toLocaleString('en-US', {
					minimumFractionDigits: 2,
					maximumFractionDigits: 2
				})
			},
			typeLabel(item) {
				return Number(item.rewardType) === 23 ? this.cm.typeBet : this.cm.typeInvite
			},
			sourceLabel(item) {
				const level = Number(item.rewardLevel || item.level)
				const levelText = Number.isFinite(level) && level > 0 ? `${this.cm.level} ${level}` : `${this.cm.level} --`
				const rawId = this.firstValue(item, [
					'sourcePlayerId', 'sourceUserId', 'playerId', 'userId',
					'sourceUser', 'sourceAccount', 'sourcePlayerAccount', 'playerAccount'
				])
				return `${levelText} · ID:${rawId == null ? '--' : rawId}`
			},
			statusLabel(item) {
				const status = Number(item.status)
				if (status === 1) return this.cm.statusSettled
				if (status === 0) return this.cm.statusPending
				return this.cm.statusRejected
			},
			statusClass(item) {
				const status = Number(item.status)
				if (status === 1) return 'is-settled'
				if (status === 0) return 'is-pending'
				return 'is-rejected'
			},
			validBetText(item) {
				const value = this.firstValue(item, [
					'sourceBetAmount', 'validBets', 'validBet', 'validBetAmount', 'betAmount',
					'turnover', 'sourceAmount', 'baseAmount'
				])
				return value == null ? '--' : this.money(value)
			},
			rateText(item) {
				const value = this.firstValue(item, [
					'appliedRate', 'commissionRate', 'rewardRate', 'rebateRate', 'rate'
				])
				if (value == null) return '--'
				const n = Number(value)
				if (!Number.isFinite(n)) return '--'
				const percent = n / 10000
				return `${parseFloat(percent.toFixed(4))}%`
			},
			hasRecordDetails(item) {
				if (!item) return false
				const hasBetAmount = item.sourceBetAmount !== undefined && item.sourceBetAmount !== null
				const hasRebateRate = item.rebateRate !== undefined && item.rebateRate !== null
				return hasBetAmount || hasRebateRate
			},
			recordKey(item, index) {
				if (item && item.id != null) return `id-${item.id}`
				return [
					item && (item.rewardTime || item.createTime),
					item && item.amount,
					item && (item.sourcePlayerId || item.playerId),
					index
				].join('-')
			},
			isRecordExpanded(item, index) {
				return this.expandedRecordKeys.indexOf(this.recordKey(item, index)) > -1
			},
			toggleRecord(item, index) {
				const key = this.recordKey(item, index)
				const position = this.expandedRecordKeys.indexOf(key)
				if (position > -1) {
					this.expandedRecordKeys.splice(position, 1)
				} else {
					this.expandedRecordKeys.push(key)
				}
			},
			onRecordFooterTap(item, index) {
				if (!this.hasRecordDetails(item)) return
				this.toggleRecord(item, index)
			},
			formatTime(value) {
				if (!value) return '--'
				const text = String(value)
				const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/)
				if (!match) return text
				const months = this.cm.monthsShort || []
				const month = months[Number(match[2]) - 1] || match[2]
				return `${Number(match[3])} ${month} ${match[1]} · ${match[4]}:${match[5]}`
			},
			onTimeChange(index) {
				this.dateIndex = Number(index) || 0
				this.loadRecords(true)
			},
			selectLevel(level) {
				if (this.selectedLevel === level) return
				this.selectedLevel = level
				this.loadRecords(true)
			},
			loadSummary() {
				getAgentCommissionSummary().then((data) => {
					this.summary = data || {}
				}).catch(() => {})
			},
			loadRecords(reset) {
				if (this.loading && !reset) return
				if (reset) {
					this.page = 1
					this.records = []
					this.total = 0
					this.expandedRecordKeys = []
					this.requestId += 1
				}
				const requestId = this.requestId
				this.loading = true
				getAgentCommissionList({
					pageNo: this.page,
					pageSize: this.pageSize,
					time: this.dateIndex,
					level: this.selectedLevel
				}).then((data) => {
					if (requestId !== this.requestId) return
					const rows = (data && data.records) || []
					this.records = this.records.concat(rows)
					this.total = (data && Number(data.total)) || this.records.length
					this.page += 1
				}).catch(() => {
				}).finally(() => {
					if (requestId === this.requestId) this.loading = false
				})
			}
		}
	}
</script>

<style scoped>
	.ag-cm {
		display: flex;
		flex-direction: column;
		gap: 14px;
		color: #F4F5F7;
	}

	/* 三格数据：外层磨砂卡 + 内层暗格（agent.html .glass-card + .stat-item） */
	.ag-cm-summary {
		display: flex;
		gap: 8px;
		box-sizing: border-box;
		padding: 16px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		background: rgba(30, 31, 35, 0.72);
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
		backdrop-filter: blur(24px) saturate(130%);
		-webkit-backdrop-filter: blur(24px) saturate(130%);
	}

	.ag-cm-metric {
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

	.ag-cm-metric-value {
		max-width: 100%;
		color: #DFC48C;
		font-size: 17px;
		font-weight: 800;
		line-height: 1.1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.ag-cm-metric-label {
		color: #8E929B;
		font-size: 11.5px;
		font-weight: 500;
		line-height: 1.3;
		text-align: center;
	}

	.ag-cm-metric-split {
		display: none;
	}

	.ag-cm-panel {
		box-sizing: border-box;
		padding: 16px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		background: rgba(30, 31, 35, 0.72);
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
		backdrop-filter: blur(24px) saturate(130%);
		-webkit-backdrop-filter: blur(24px) saturate(130%);
	}

	.ag-cm-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		margin-bottom: 12px;
	}

	.ag-cm-kicker {
		color: #8E929B;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.8px;
		line-height: 1.2;
		text-transform: uppercase;
		white-space: nowrap;
	}

	/* 筛选胶囊（agent.html .filter-chip） */
	.ag-cm-filters {
		display: flex;
		gap: 8px;
		margin-bottom: 4px;
	}

	.ag-cm-filter {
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

	.ag-cm-filter.is-active {
		border-color: rgba(255, 255, 255, 0.15);
		background: rgba(255, 255, 255, 0.12);
		color: #F4F5F7;
	}

	.ag-cm-row {
		padding: 13px 0;
		border-top: 1px solid rgba(255, 255, 255, 0.05);
	}

	.ag-cm-row-main,
	.ag-cm-row-sub,
	.ag-cm-row-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}

	.ag-cm-type {
		color: #F4F5F7;
		font-size: 13px;
		font-weight: 700;
	}

	.ag-cm-amount {
		color: #DFC48C;
		font-size: 14px;
		font-weight: 800;
	}

	.ag-cm-row-sub {
		margin-top: 6px;
	}

	.ag-cm-source {
		color: #8E929B;
		font-size: 11px;
		font-weight: 500;
	}

	.ag-cm-status {
		padding: 2px 7px;
		border-radius: 6px;
		font-size: 10.5px;
		font-weight: 700;
		line-height: 1.4;
	}

	.ag-cm-status.is-settled {
		color: #DFC48C;
		background: rgba(223, 196, 140, 0.14);
	}

	.ag-cm-status.is-pending {
		color: rgba(244, 245, 247, 0.7);
		background: rgba(255, 255, 255, 0.08);
	}

	.ag-cm-status.is-rejected {
		color: #E8909A;
		background: rgba(232, 144, 154, 0.12);
	}

	.ag-cm-row-foot {
		margin-top: 8px;
	}

	.ag-cm-time {
		color: #5E626B;
		font-size: 10.5px;
		font-weight: 500;
	}

	.ag-cm-chevron {
		color: rgba(142, 146, 155, 0.8);
		font-size: 15px;
		line-height: 1;
		transition: transform 200ms ease;
	}

	.ag-cm-chevron.is-expanded {
		transform: rotate(90deg);
	}

	.ag-cm-detail {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin-top: 8px;
		padding: 8px 10px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 10px;
		background: rgba(0, 0, 0, 0.22);
	}

	.ag-cm-detail-line {
		color: rgba(244, 245, 247, 0.7);
		font-size: 11.5px;
		font-weight: 500;
	}

	/* 精致空状态（agent.html .empty-state） */
	.ag-cm-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 30px 16px 18px;
		text-align: center;
	}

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

	.ag-cm-end {
		padding: 16px 0 4px;
		color: #5E626B;
		font-size: 11.5px;
		text-align: center;
	}

	.ag-cm-more {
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
</style>
