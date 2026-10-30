<template>
	<view class="ag-lv">
		<view class="ag-lv-hero">
			<view class="ag-lv-hero-copy">
				<text class="ag-lv-hero-title">{{ copy.title }}</text>
				<text class="ag-lv-hero-desc">{{ copy.subtitle }}</text>
			</view>
			<image class="ag-lv-logo" src="/static/beijn/dailitubiao.png" mode="aspectFit"></image>
		</view>

		<view v-if="!tiers.length" class="ag-lv-card">
			<text class="ag-lv-req-text">{{ copy.empty }}</text>
		</view>

		<view v-else class="ag-lv-card">
			<text class="ag-lv-card-label">{{ copy.title }}</text>
			<view class="ag-lv-rate-table">
				<view v-for="row in tiers" :key="row.level" class="ag-lv-rate-row">
					<text class="ag-lv-rate-lv">{{ row.text }}</text>
					<text class="ag-lv-rate-val">{{ row.rate }}</text>
				</view>
			</view>
		</view>

		<view v-if="notes.length" class="ag-lv-card">
			<view class="ag-lv-notes">
				<text v-for="note in notes" :key="note" class="ag-lv-note">{{ note }}</text>
			</view>
		</view>

		<button class="ag-lv-cta" @tap="$emit('go-invite')">
			<text class="ag-lv-cta-text">{{ ac.apply.keepInviting }}</text>
		</button>
	</view>
</template>

<script>
	import { getLocale } from '@/i18n/index.js'
	import { getAgentCenterContent } from '@/utils/agent-center-content.js'

	export default {
		name: 'AgentTabBenefits',
		props: {
			linkJump: {
				type: Object,
				default: null
			}
		},
		computed: {
			ac() {
				return getAgentCenterContent(getLocale())
			},
			copy() {
				return this.ac.commissionTiers || {}
			},
			levels() {
				const list = this.linkJump && Array.isArray(this.linkJump.levels) ? this.linkJump.levels : []
				return list.slice().sort((a, b) => Number(a.level) - Number(b.level))
			},
			tiers() {
				const copy = this.copy
				return this.levels.map((level) => {
					const n = Number(level.level)
					const tpl = n === 1 ? copy.row1 : copy.row23
					return {
						level: n,
						rate: this.rateText(level.commissionRate),
						text: this.fill(tpl, {
							level: n,
							team: level.teamCount,
							valid: level.validCount
						})
					}
				})
			},
			notes() {
				if (!this.levels.length) return []
				const copy = this.copy
				const cfg = this.linkJump || {}
				const notes = [this.fill(copy.validUser, {
					deposit: this.money(cfg.validDepositAmount),
					bet: this.money(cfg.validBetAmount)
				})]
				if (cfg.excludeSameDevice !== false) notes.push(copy.device)
				if (cfg.excludeSameIp !== false) notes.push(copy.ip)
				if (copy.stop) notes.push(copy.stop)
				if (cfg.requirePositiveNgr !== false) notes.push(copy.ngr)
				return notes.filter(Boolean)
			}
		},
		methods: {
			fill(tpl, map) {
				return String(tpl || '').replace(/\{(\w+)\}/g, (matched, name) => {
					return map[name] != null ? map[name] : matched
				})
			},
			rateText(value) {
				const n = Number(value)
				if (!Number.isFinite(n)) return '--'
				const text = Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100)
				return text + '%'
			},
			money(value) {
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
