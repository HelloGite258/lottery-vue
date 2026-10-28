<template>
	<view class="ag-lv">
		<!-- ── 未解锁：顶栏 + 进度 + 权益 + CTA ── -->
		<template v-if="myLevel < 1">
			<view class="ag-lv-hero">
				<view class="ag-lv-hero-copy">
					<text class="ag-lv-hero-title">{{ b.unlockTitle }}</text>
					<text class="ag-lv-hero-desc">{{ unlockDescText }}</text>
				</view>
				<image class="ag-lv-logo" src="/static/beijn/dailitubiao.png" mode="aspectFit"></image>
			</view>

			<view class="ag-lv-card">
				<view v-for="row in unlockRows" :key="row.key" class="ag-lv-bar">
					<view class="ag-lv-bar-icon">
						<text>{{ row.key === 'team' ? '◎' : '◈' }}</text>
					</view>
					<view class="ag-lv-bar-main">
						<view class="ag-lv-bar-head">
							<text class="ag-lv-bar-label">{{ row.label }}</text>
							<text class="ag-lv-bar-num">{{ row.countText }} ({{ row.percent }}%)</text>
						</view>
						<view class="ag-lv-track">
							<view :class="['ag-lv-fill', { 'is-done': row.done }]" :style="{ width: row.percent + '%' }"></view>
						</view>
					</view>
				</view>
			</view>

			<view class="ag-lv-card ag-lv-perk-card">
				<view class="ag-lv-perk-copy">
					<text class="ag-lv-perk-title">{{ b.becomeAgentTitle }}</text>
					<view v-for="perk in b.becomePerks" :key="perk" class="ag-lv-perk">
						<text class="ag-lv-check">✓</text>
						<text class="ag-lv-perk-text">{{ perk }}</text>
					</view>
				</view>
				<image class="ag-lv-perk-gift" src="/static/active/inviteGift.webp" mode="aspectFit"></image>
			</view>

			<button class="ag-lv-cta" @tap="$emit('go-invite')">
				<text class="ag-lv-cta-text">{{ unlockCtaText }}</text>
			</button>
		</template>

		<!-- ── 已是代理：当前等级头卡 ── -->
		<template v-else>
			<view class="ag-lv-hero">
				<view class="ag-lv-hero-copy">
					<text class="ag-lv-hero-title">{{ currentLevelName }}</text>
					<text class="ag-lv-hero-desc">{{ isMaxed ? b.maxDesc : b.activatedDesc }}</text>
				</view>
				<image
					v-if="myLevel >= 1"
					class="ag-lv-logo is-rank"
					:src="rankIconPath(myLevel)"
					mode="aspectFit"
				></image>
				<image v-else class="ag-lv-logo" src="/static/beijn/dailitubiao.png" mode="aspectFit"></image>
			</view>

			<view class="ag-lv-card">
				<text class="ag-lv-card-label">{{ b.currentRatesTitle }}</text>
				<view class="ag-lv-rate-table">
					<view v-for="(rate, i) in currentRates" :key="i" class="ag-lv-rate-row">
						<text class="ag-lv-rate-lv">{{ b.rateLevelLabels[i] }}</text>
						<text class="ag-lv-rate-val">{{ rate }}</text>
					</view>
				</view>
				<view v-if="isMaxed" class="ag-lv-max-list">
					<view v-for="perk in b.maxPerks" :key="perk" class="ag-lv-perk">
						<text class="ag-lv-check">✓</text>
						<text class="ag-lv-perk-text">{{ perk }}</text>
					</view>
				</view>
			</view>

			<view v-if="!isMaxed" class="ag-lv-card">
				<view class="ag-lv-next-line">
					<text class="ag-lv-card-label">{{ b.nextLevelTitle }}</text>
					<text class="ag-lv-next-name">{{ nextLevelName }}</text>
				</view>
				<view v-for="row in nextRows" :key="row.key" class="ag-lv-bar">
					<view class="ag-lv-bar-icon">
						<text>{{ row.key === 'team' ? '◎' : '◈' }}</text>
					</view>
					<view class="ag-lv-bar-main">
						<view class="ag-lv-bar-head">
							<text class="ag-lv-bar-label">{{ row.label }}</text>
							<text class="ag-lv-bar-num">{{ row.countText }} ({{ row.percent }}%)</text>
						</view>
						<view class="ag-lv-track">
							<view :class="['ag-lv-fill', { 'is-done': row.done }]" :style="{ width: row.percent + '%' }"></view>
						</view>
					</view>
				</view>
				<text class="ag-lv-hint">{{ nextHintText }}</text>
				<button class="ag-lv-cta" @tap="$emit('go-invite')">
					<text class="ag-lv-cta-text">{{ b.nextCta }}</text>
				</button>
			</view>

			<view v-else class="ag-lv-card">
				<text class="ag-lv-card-label">{{ b.growthTitle }}</text>
				<view class="ag-lv-growth">
					<view v-for="cell in growthCells" :key="cell.label" class="ag-lv-growth-cell">
						<text class="ag-lv-growth-value">{{ cell.value }}</text>
						<text class="ag-lv-growth-label">{{ cell.label }}</text>
					</view>
				</view>
				<button class="ag-lv-cta" @tap="$emit('go-invite')">
					<text class="ag-lv-cta-text">{{ b.maxCta }}</text>
				</button>
			</view>
		</template>

		<!-- ── 等级路线（横向步进） ── -->
		<view class="ag-lv-section">
			<text class="ag-lv-section-title">{{ b.routeTitle }}</text>
			<scroll-view scroll-x class="ag-lv-route-scroll" :show-scrollbar="false">
				<view class="ag-lv-route">
					<template v-for="(node, ni) in routeNodes" :key="'n-' + node.level">
						<view
							:class="['ag-lv-step', 'is-' + node.state, { 'is-selected': node.level === viewLevel }]"
							@tap="selectRouteLevel(node.level)"
						>
							<view class="ag-lv-step-mark">
								<uni-icons
									v-if="node.level === 0"
									type="person-filled"
									:size="22"
									:color="node.level === viewLevel ? '#f6d98a' : 'rgba(246,217,138,0.75)'"
								></uni-icons>
								<image
									v-else
									class="ag-lv-step-img"
									:src="rankIconPath(node.level)"
									mode="aspectFit"
								></image>
							</view>
							<text class="ag-lv-step-name">{{ node.name }}</text>
						</view>
						<text
							v-if="ni < routeNodes.length - 1"
							class="ag-lv-step-arrow"
						>›</text>
					</template>
				</view>
			</scroll-view>
		</view>

		<!-- ── 选中等级详情 ── -->
		<view
			class="ag-lv-card"
			@touchstart="onRouteTouchStart"
			@touchend="onRouteTouchEnd"
		>
			<view class="ag-lv-detail-head">
				<text class="ag-lv-detail-name">{{ levelNameOf(viewLevel) }}</text>
				<text class="ag-lv-lv-badge">Lv.{{ viewLevel }}</text>
			</view>

			<view v-if="!(isMaxed && viewLevel === maxLevel) && detailReqs.length" class="ag-lv-detail-block">
				<text class="ag-lv-card-label">{{ b.reqTitle }}</text>
				<text class="ag-lv-req-text">{{ detailReqs.join('，') }}</text>
			</view>
			<view v-else-if="isMaxed && viewLevel === maxLevel" class="ag-lv-detail-block">
				<text class="ag-lv-req-text is-gold">✓ {{ b.maxBadge }}</text>
			</view>

			<view class="ag-lv-detail-block">
				<text class="ag-lv-card-label">{{ b.ratesTitle }}</text>
				<view class="ag-lv-rate-table">
					<view v-for="(rate, i) in detailRateChanges" :key="i" class="ag-lv-rate-row">
						<text class="ag-lv-rate-lv">{{ b.rateLevelLabels[i] }}</text>
						<view class="ag-lv-rate-right">
							<text v-if="rate.from" class="ag-lv-rate-old">{{ rate.from }}</text>
							<text v-if="rate.from" class="ag-lv-rate-arrow">→</text>
							<text class="ag-lv-rate-val">{{ rate.to }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- ── 团队等级明细表 ── -->
		<view class="ag-lv-card">
			<view class="ag-lv-table">
				<view class="ag-lv-tr is-head">
					<text class="ag-lv-td is-level">{{ b.levelTableCols[0] }}</text>
					<text class="ag-lv-td is-team">{{ b.levelTableCols[1] }}</text>
					<text class="ag-lv-td is-bet">{{ b.levelTableCols[2] }}</text>
				</view>
				<view
					v-for="row in levelTableRows"
					:key="row.level"
					:class="['ag-lv-tr', { 'is-current': row.isCurrent }]"
				>
					<text class="ag-lv-td is-level">{{ row.name }}</text>
					<text class="ag-lv-td is-team">{{ row.team }}</text>
					<text class="ag-lv-td is-bet">{{ row.bet }}</text>
				</view>
			</view>
			<view class="ag-lv-notes">
				<text v-for="note in b.levelTableNotes" :key="note" class="ag-lv-note">{{ note }}</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { getLocale } from '@/i18n/index.js'
	import { getAgentCenterContent } from '@/utils/agent-center-content.js'

	export default {
		name: 'AgentTabBenefits',
		props: {
			agentData: {
				type: Object,
				default: null
			}
		},
		data() {
			return {
				selectedLevel: -1,
				routeTransitionName: 'route-forward',
				routeTouchStartX: 0,
				routeTouchStartY: 0
			}
		},
		computed: {
			ac() {
				return getAgentCenterContent(getLocale())
			},
			b() {
				return this.ac.benefits
			},
			maxLevel() {
				return Math.max(0, this.b.levelNames.length - 1)
			},
			myLevel() {
				const d = this.agentData || {}
				const n = Number(d.agentLevel)
				return Number.isFinite(n) && n > 0 ? n : 0
			},
			rawLevel() {
				const d = this.agentData || {}
				const n = Number(d.agentLevel)
				return Number.isFinite(n) ? n : -1
			},
			levels() {
				const d = this.agentData || {}
				return Array.isArray(d.levels) ? d.levels : []
			},
			isMaxed() {
				const d = this.agentData || {}
				return this.myLevel >= this.maxLevel || (this.myLevel > 0 && d.nextLevel == null)
			},
			currentLevelName() {
				if (this.rawLevel < 0) return this.b.levelNone
				return this.levelNameOf(this.rawLevel)
			},
			nextLevelNum() {
				const d = this.agentData || {}
				const n = Number(d.nextLevel)
				return Number.isFinite(n) && n > 0 ? n : Math.min(this.myLevel + 1, this.maxLevel)
			},
			nextLevelName() {
				return this.levelNameOf(this.nextLevelNum)
			},
			unlockRows() {
				const d = this.agentData || {}
				const lv1 = this.cfgOf(1)
				const rows = [
					{ key: 'team', label: this.b.progressTeam, now: d.teamCount, target: lv1 && lv1.team },
					{ key: 'bet', label: this.b.progressBet, now: d.teamBetAmount, target: lv1 && lv1.bet, money: true }
				]
				return rows.map((r) => this.buildRow(r)).filter((r) => r.hasTarget)
			},
			unlockDescText() {
				const lv1 = this.cfgOf(1)
				const n = lv1 && lv1.team != null ? lv1.team : '--'
				return this.fmt(this.b.unlockDesc, { n })
			},
			unlockCtaText() {
				return this.b.unlockCta
			},
			currentRates() {
				return this.ratesOf(this.myLevel)
			},
			nextRows() {
				const d = this.agentData || {}
				const cfg = this.cfgOf(this.nextLevelNum)
				const rows = [
					{ key: 'team', label: this.b.progressTeam, now: d.teamCount, target: cfg && cfg.team },
					{ key: 'bet', label: this.b.progressBet, now: d.teamBetAmount, target: cfg && cfg.bet, money: true }
				]
				return rows.map((r) => this.buildRow(r)).filter((r) => r.hasTarget)
			},
			nextHintText() {
				return this.fmt(this.b.nextHint, { name: this.nextLevelName })
			},
			growthCells() {
				const d = this.agentData || {}
				const reward = parseFloat(d.reward)
				const agentDays = Number(d.agentDays)
				return [
					{ label: this.b.growthDirect, value: d.directCount != null ? String(d.directCount) : '--' },
					{ label: this.b.growthTeam, value: d.totalTeamCount != null ? String(d.totalTeamCount) : '--' },
					{ label: this.b.growthReward, value: '$' + (Number.isFinite(reward) ? reward : 0).toFixed(2) },
					{ label: this.b.growthAgentDays, value: Number.isFinite(agentDays) && agentDays >= 0 ? String(Math.floor(agentDays)) : '--' }
				]
			},
			routeNodes() {
				const target = this.rawLevel < 0 ? 0 : this.nextLevelNum
				return this.b.levelNames.map((name, index) => {
					const level = index
					let state = 'locked'
					if (level <= this.rawLevel) {
						state = 'done'
					} else if (!this.isMaxed && level === target) {
						state = 'next'
					}
					return { level, name, state, isMax: this.isMaxed && level === this.maxLevel }
				})
			},
			viewLevel() {
				if (this.selectedLevel >= 0) return this.selectedLevel
				if (this.rawLevel < 0) return 0
				return Math.min(this.maxLevel, Math.max(0, this.rawLevel))
			},
			detailReqs() {
				const cfg = this.cfgOf(this.viewLevel)
				const reqs = []
				if (cfg && Number(cfg.team) > 0) reqs.push(this.fmt(this.b.reqTeam, { n: cfg.team }))
				if (cfg && Number(cfg.bet) > 0) reqs.push(this.fmt(this.b.reqBet, { n: this.fmtMoney(cfg.bet) }))
				return reqs
			},
			detailRates() {
				return this.ratesOf(this.viewLevel)
			},
			levelTableRows() {
				return this.levels
					.filter((lv) => Number.isFinite(Number(lv.level)))
					.slice()
					.sort((a, b) => Number(a.level) - Number(b.level))
					.map((lv) => {
						const level = Number(lv.level)
						return {
							level,
							name: this.levelNameOf(level),
							team: lv.team != null ? String(lv.team) : '--',
							bet: lv.bet != null ? this.fmtMoney(lv.bet) : '--',
							isCurrent: level === this.rawLevel
						}
					})
			},
			detailRateChanges() {
				const current = this.detailRates
				const previous = this.viewLevel > 0 ? this.ratesOf(this.viewLevel - 1) : []
				return current.map((rate, index) => ({
					from: previous[index] && previous[index] !== '--' ? previous[index] : '',
					to: rate
				}))
			}
		},
		methods: {
			selectRouteLevel(level) {
				const next = Math.min(this.maxLevel, Math.max(0, Number(level) || 0))
				if (next === this.viewLevel) return
				this.routeTransitionName = next > this.viewLevel ? 'route-forward' : 'route-backward'
				this.selectedLevel = next
			},
			onRouteTouchStart(event) {
				const touch = event && event.touches && event.touches[0]
				if (!touch) return
				this.routeTouchStartX = touch.clientX
				this.routeTouchStartY = touch.clientY
			},
			onRouteTouchEnd(event) {
				const touch = event && event.changedTouches && event.changedTouches[0]
				if (!touch) return
				const deltaX = touch.clientX - this.routeTouchStartX
				const deltaY = touch.clientY - this.routeTouchStartY
				if (Math.abs(deltaX) < 44 || Math.abs(deltaX) <= Math.abs(deltaY)) return
				this.selectRouteLevel(this.viewLevel + (deltaX < 0 ? 1 : -1))
			},
			rankIconPath(level) {
				const n = Math.min(this.maxLevel, Math.max(1, Number(level) || 1))
				// 资源：rank-1-star.webp，rank-2-stars.webp … rank-5-stars.webp
				return `/static/invite/rank-${n}-${n === 1 ? 'star' : 'stars'}.webp`
			},
			levelNameOf(level) {
				const n = Number(level)
				return (Number.isFinite(n) && n >= 0 ? this.b.levelNames[n] : '') || '--'
			},
			cfgOf(level) {
				return this.levels.find((lv) => Number(lv.level) === Number(level)) || null
			},
			ratesOf(level) {
				const cfg = this.cfgOf(level) || {}
				return [this.formatRate(cfg.rate1), this.formatRate(cfg.rate2), this.formatRate(cfg.rate3)]
			},
			formatRate(val) {
				const n = parseFloat(val)
				if (!Number.isFinite(n)) return '--'
				return parseFloat((n / 10000).toFixed(4)) + '%'
			},
			fmt(tpl, map) {
				let out = String(tpl || '')
				Object.keys(map).forEach((key) => {
					out = out.replace('{' + key + '}', map[key])
				})
				return out
			},
			buildRow(row) {
				const now = Number(row.now)
				const target = Number(row.target)
				const hasNow = Number.isFinite(now)
				const hasTarget = Number.isFinite(target) && target > 0
				const percent = hasNow && hasTarget ? Math.min(100, Math.round((now / target) * 100)) : 0
				const done = hasNow && hasTarget && now >= target
				const show = (value) => (row.money ? this.fmtMoney(value) : value)
				return {
					key: row.key,
					label: row.label,
					hasTarget,
					percent,
					done,
					countText: this.fmt(this.b.progressOf, {
						now: hasNow ? show(now) : '--',
						target: hasTarget ? show(target) : '--'
					})
				}
			},
			fmtMoney(value) {
				const n = Number(value)
				if (!Number.isFinite(n)) return '--'
				return '$' + Math.round(n).toLocaleString('en-US')
			}
		}
	}
</script>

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

	.ag-lv {
		display: flex;
		flex-direction: column;
		gap: 20rpx;
		color: #fff;
	}

	.ag-lv-hero {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16rpx;
		padding: 8rpx 4rpx 4rpx;
	}

	.ag-lv-hero-copy {
		flex: 1;
		min-width: 0;
	}

	.ag-lv-hero-title {
		display: block;
		color: #f6d98a;
		font-size: 40rpx;
		font-weight: 900;
		line-height: 1.25;
		margin-bottom: 10rpx;
	}

	.ag-lv-hero-desc {
		display: block;
		color: rgba(255, 255, 255, 0.58);
		font-size: 24rpx;
		font-weight: 650;
		line-height: 1.45;
	}

	.ag-lv-logo {
		width: 96rpx;
		height: 96rpx;
		flex-shrink: 0;
		margin-top: 4rpx;
	}

	.ag-lv-logo.is-rank {
		width: 88rpx;
		height: 88rpx;
	}

	.ag-lv-card {
		padding: 24rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 18rpx;
		background: rgba(12, 12, 12, 0.92);
	}

	.ag-lv-card-label {
		display: block;
		color: rgba(246, 217, 138, 0.78);
		font-size: 22rpx;
		font-weight: 800;
		margin-bottom: 12rpx;
	}

	.ag-lv-bar {
		display: flex;
		align-items: flex-start;
		gap: 14rpx;
	}

	.ag-lv-bar + .ag-lv-bar {
		margin-top: 22rpx;
	}

	.ag-lv-bar-icon {
		width: 44rpx;
		height: 44rpx;
		margin-top: 2rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		border: 1rpx solid rgba(212, 175, 55, 0.4);
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 900;
		flex-shrink: 0;
	}

	.ag-lv-bar-main {
		flex: 1;
		min-width: 0;
	}

	.ag-lv-bar-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin-bottom: 10rpx;
	}

	.ag-lv-bar-label {
		color: rgba(255, 255, 255, 0.82);
		font-size: 24rpx;
		font-weight: 750;
	}

	.ag-lv-bar-num {
		color: rgba(255, 255, 255, 0.48);
		font-size: 22rpx;
		font-weight: 700;
		white-space: nowrap;
	}

	.ag-lv-track {
		height: 12rpx;
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.1);
		overflow: hidden;
	}

	.ag-lv-fill {
		height: 100%;
		border-radius: 999rpx;
		background: linear-gradient(90deg, #b8942e, #f6d98a);
	}

	.ag-lv-fill.is-done {
		background: linear-gradient(90deg, #d4af37, #ffe9a8);
	}

	.ag-lv-perk-card {
		display: flex;
		align-items: center;
		gap: 18rpx;
	}

	.ag-lv-perk-gift {
		width: 120rpx;
		height: 120rpx;
		flex-shrink: 0;
	}

	.ag-lv-perk-copy {
		flex: 1;
		min-width: 0;
	}

	.ag-lv-perk-title {
		display: block;
		color: #fff;
		font-size: 26rpx;
		font-weight: 850;
		margin-bottom: 12rpx;
	}

	.ag-lv-perk {
		display: flex;
		align-items: flex-start;
		gap: 10rpx;
		margin-bottom: 8rpx;
	}

	.ag-lv-perk:last-child {
		margin-bottom: 0;
	}

	.ag-lv-check {
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1.4;
	}

	.ag-lv-perk-text {
		flex: 1;
		color: rgba(255, 255, 255, 0.72);
		font-size: 22rpx;
		font-weight: 650;
		line-height: 1.4;
	}

	.ag-lv-cta {
		height: 88rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 0 !important;
		border-radius: 999rpx !important;
		background: linear-gradient(90deg, #c9a227 0%, #f0d57a 48%, #d4af37 100%) !important;
		box-shadow: 0 8rpx 24rpx rgba(212, 175, 55, 0.28);
	}

	.ag-lv-cta-text {
		color: #1a1408;
		font-size: 30rpx;
		font-weight: 900;
	}

	.ag-lv-rate-table {
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.ag-lv-rate-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		padding: 14rpx 0;
		border-top: 1rpx solid rgba(255, 255, 255, 0.08);
	}

	.ag-lv-rate-row:first-child {
		border-top: 0;
		padding-top: 4rpx;
	}

	.ag-lv-rate-lv {
		color: rgba(255, 255, 255, 0.55);
		font-size: 24rpx;
		font-weight: 700;
	}

	.ag-lv-rate-right {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.ag-lv-rate-old {
		color: rgba(255, 255, 255, 0.32);
		font-size: 22rpx;
		font-weight: 650;
		text-decoration: line-through;
	}

	.ag-lv-rate-arrow {
		color: rgba(246, 217, 138, 0.55);
		font-size: 20rpx;
	}

	.ag-lv-rate-val {
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 900;
	}

	.ag-lv-max-list {
		margin-top: 12rpx;
		padding-top: 12rpx;
		border-top: 1rpx solid rgba(255, 255, 255, 0.08);
	}

	.ag-lv-next-line {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12rpx;
		margin-bottom: 8rpx;
	}

	.ag-lv-next-name {
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 850;
	}

	.ag-lv-hint {
		display: block;
		margin: 16rpx 0 4rpx;
		color: rgba(255, 255, 255, 0.5);
		font-size: 22rpx;
		font-weight: 650;
		line-height: 1.4;
	}

	.ag-lv-growth {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12rpx;
		margin-bottom: 8rpx;
	}

	.ag-lv-growth-cell {
		padding: 16rpx 12rpx;
		border-radius: 12rpx;
		background: #14120e;
		text-align: center;
	}

	.ag-lv-growth-value {
		display: block;
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 900;
		margin-bottom: 6rpx;
	}

	.ag-lv-growth-label {
		display: block;
		color: rgba(255, 255, 255, 0.45);
		font-size: 20rpx;
		font-weight: 650;
	}

	.ag-lv-section {
		padding: 8rpx 4rpx 0;
	}

	.ag-lv-section-title {
		display: block;
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 900;
		margin-bottom: 18rpx;
	}

	.ag-lv-route-scroll {
		width: 100%;
		white-space: nowrap;
	}

	.ag-lv-route {
		display: inline-flex;
		align-items: flex-start;
		gap: 6rpx;
		padding: 4rpx 2rpx 12rpx;
	}

	.ag-lv-step {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 10rpx;
		width: 108rpx;
	}

	.ag-lv-step-mark {
		width: 72rpx;
		height: 72rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		border: 2rpx solid rgba(212, 175, 55, 0.28);
		background: #14120e;
	}

	.ag-lv-step.is-selected .ag-lv-step-mark {
		border-color: #d4af37;
		border-width: 3rpx;
		box-shadow: 0 0 0 4rpx rgba(212, 175, 55, 0.18);
		background: rgba(212, 175, 55, 0.12);
	}

	.ag-lv-step.is-done .ag-lv-step-mark {
		border-color: rgba(212, 175, 55, 0.55);
	}

	.ag-lv-step.is-locked {
		opacity: 0.42;
	}

	.ag-lv-step-img {
		width: 40rpx;
		height: 40rpx;
	}

	.ag-lv-step-name {
		min-height: 44rpx;
		color: rgba(255, 255, 255, 0.7);
		font-size: 18rpx;
		font-weight: 750;
		text-align: center;
		white-space: normal;
		line-height: 1.2;
	}

	.ag-lv-step.is-selected .ag-lv-step-name {
		color: #f6d98a;
	}

	.ag-lv-step-arrow {
		flex-shrink: 0;
		margin-top: 18rpx;
		color: rgba(246, 217, 138, 0.45);
		font-size: 34rpx;
		line-height: 1;
		padding: 0 2rpx;
	}

	.ag-lv-detail-head {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-bottom: 18rpx;
	}

	.ag-lv-detail-name {
		color: #fff;
		font-size: 32rpx;
		font-weight: 900;
	}

	.ag-lv-lv-badge {
		padding: 4rpx 14rpx;
		border-radius: 999rpx;
		background: rgba(212, 175, 55, 0.16);
		color: #f6d98a;
		font-size: 20rpx;
		font-weight: 850;
	}

	.ag-lv-detail-block {
		margin-bottom: 16rpx;
	}

	.ag-lv-detail-block:last-child {
		margin-bottom: 0;
	}

	.ag-lv-req-text {
		display: block;
		color: rgba(255, 255, 255, 0.72);
		font-size: 24rpx;
		font-weight: 650;
		line-height: 1.5;
	}

	.ag-lv-req-text.is-gold {
		color: #f6d98a;
	}

	.ag-lv-table {
		border-radius: 12rpx;
		overflow: hidden;
	}

	.ag-lv-tr {
		display: grid;
		grid-template-columns: 1.25fr 0.9fr 1.1fr;
		border-top: 1rpx solid rgba(255, 255, 255, 0.06);
	}

	.ag-lv-tr.is-head {
		border-top: 0;
	}

	.ag-lv-tr.is-current {
		background: rgba(212, 175, 55, 0.08);
	}

	.ag-lv-td {
		padding: 16rpx 8rpx;
		color: rgba(255, 255, 255, 0.7);
		font-size: 22rpx;
		font-weight: 700;
		text-align: center;
	}

	.ag-lv-tr.is-head .ag-lv-td {
		color: #f6d98a;
		font-size: 20rpx;
		font-weight: 850;
		padding-top: 4rpx;
	}

	.ag-lv-tr.is-current .ag-lv-td {
		color: #fff;
	}

	.ag-lv-notes {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		margin-top: 18rpx;
	}

	.ag-lv-note {
		color: rgba(255, 255, 255, 0.4);
		font-size: 20rpx;
		font-weight: 650;
		line-height: 1.45;
	}
</style>
