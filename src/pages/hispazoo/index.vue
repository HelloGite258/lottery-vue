<template>
	<view class="hz-page">
		<view class="hz-bg"></view>

		<view class="hz-header">
			<view class="hz-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#f6d98a"></uni-icons>
			</view>
			<text class="hz-header-title">{{ $t('hispazoo.pageTitle') }}</text>
		</view>

		<view class="hz-scroll">
			<view class="hz-hero">
				<text class="hz-headline">{{ $t('hispazoo.headline', { issue: drawIssue, amount: formatMoney(maxWin) }) }}</text>
				<view class="hz-meta">
					<text class="hz-meta-text">{{ $t('hispazoo.sub', { time: drawTime }) }}</text>
					<text class="hz-rtp">{{ $t('hispazoo.rtp') }}</text>
				</view>
			</view>

			<view class="hz-section-head">
				<text class="hz-section-title">{{ $t('hispazoo.pickTitle') }}</text>
				<view class="hz-info" @tap="showRule">
					<uni-icons type="info" size="16" color="#f6d98a"></uni-icons>
				</view>
				<text class="hz-summary">{{ summaryText }}</text>
			</view>

			<view class="hz-payout">
				<view
					v-for="row in payouts"
					:key="row.hits"
					:class="['hz-payout-card', { 'is-on': selectedHits === row.hits }]"
					@tap="selectHits(row.hits)"
				>
					<text class="hz-hit">{{ $t('hispazoo.hit', { count: row.hits }) }}</text>
					<text class="hz-pay">{{ formatMoney(row.amount) }}</text>
				</view>
			</view>

			<view class="hz-grid">
				<view
					v-for="number in numbers"
					:key="number"
					:class="['hz-cell', { 'is-on': isSelected(number) }]"
					@tap="toggleNumber(number)"
				>
					<text class="hz-cell-num">{{ number }}</text>
					<text v-if="isSelected(number)" class="hz-cell-check">✓</text>
				</view>
			</view>

			<view class="hz-tools">
				<view class="hz-tool hz-tool-ghost" @tap="clearSelection">
					<uni-icons type="trash" size="16" color="#f6d98a"></uni-icons>
					<text>{{ $t('hispazoo.clear') }}</text>
				</view>
				<view class="hz-tool hz-tool-solid" @tap="pickRandom">
					<uni-icons type="refreshempty" size="16" color="#1a1408"></uni-icons>
					<text>{{ $t('hispazoo.random') }}</text>
				</view>
			</view>

			<view v-if="listedNumbers.length" class="hz-combo">
				<text class="hz-combo-count">{{ $t('hispazoo.comboCount', { count: listedNumbers.length }) }}</text>
				<view class="hz-combo-box">
					<text v-for="item in listedNumbers" :key="item" class="hz-chip">{{ item }}</text>
				</view>
			</view>
		</view>

		<view class="hz-dock">
			<view :class="['hz-play', { 'is-ready': canPlay }]" @tap="play">
				<text>{{ $t('hispazoo.play', { amount: formatMoney(selectedPayout.amount) }) }}</text>
			</view>
			<text class="hz-note">{{ $t('hispazoo.disclaimer') }}</text>
		</view>
	</view>
</template>

<script>
	const NUMBER_MAX = 28

	function joinedCombinations(values, size) {
		if (size <= 1) return values.map((value) => String(value))
		if (values.length < size) return []
		const result = []
		const path = []
		const walk = (start) => {
			if (path.length === size) {
				result.push(path.join('-'))
				return
			}
			for (let i = start; i < values.length; i += 1) {
				path.push(values[i])
				walk(i + 1)
				path.pop()
			}
		}
		walk(0)
		return result
	}

	export default {
		name: 'Hispazoo',
		data() {
			return {
				numbers: Array.from({ length: NUMBER_MAX }, (_, index) => index + 1),
				selected: [],
				selectedHits: 1,
				drawIssue: '5/28',
				drawTime: '21:00',
				maxWin: 835380,
				payouts: [
					{ hits: 1, amount: 47.6 },
					{ hits: 2, amount: 321.2 },
					{ hits: 3, amount: 2784.7 },
					{ hits: 4, amount: 34807 },
					{ hits: 5, amount: 835380 }
				]
			}
		},
		computed: {
			selectedPayout() {
				return this.payouts.find((row) => row.hits === this.selectedHits) || this.payouts[0]
			},
			canPlay() {
				return this.listedNumbers.length > 0
			},
			listedNumbers() {
				const values = this.selected.slice().sort((a, b) => a - b)
				if (!values.length) return []
				if (this.selectedHits <= 1) return values.map((value) => String(value))
				return joinedCombinations(values, this.selectedHits)
			},
			summaryText() {
				if (!this.selected.length) return this.$t('hispazoo.selectedEmpty')
				return this.$t('hispazoo.pickSummary', {
					count: this.selected.length,
					bets: this.listedNumbers.length
				})
			}
		},
		methods: {
			formatMoney(value) {
				const num = Number(value)
				const digits = Number.isInteger(num) ? 0 : 1
				return num.toLocaleString('en-US', {
					minimumFractionDigits: digits,
					maximumFractionDigits: digits
				})
			},
			isSelected(number) {
				return this.selected.indexOf(number) !== -1
			},
			toggleNumber(number) {
				const index = this.selected.indexOf(number)
				if (index !== -1) {
					this.selected.splice(index, 1)
					return
				}
				this.selected.push(number)
			},
			selectHits(hits) {
				this.selectedHits = hits
			},
			clearSelection() {
				this.selected = []
			},
			pickRandom() {
				const pool = this.numbers.slice()
				const count = 1 + Math.floor(Math.random() * pool.length)
				const next = []
				while (next.length < count) {
					const index = Math.floor(Math.random() * pool.length)
					next.push(pool.splice(index, 1)[0])
				}
				this.selected = next
			},
			showRule() {
				uni.showToast({ title: this.$t('hispazoo.rule'), icon: 'none' })
			},
			play() {
				if (!this.canPlay) {
					uni.showToast({ title: this.$t('hispazoo.needPick'), icon: 'none' })
					return
				}
				uni.showToast({
					title: this.$t('hispazoo.pickSummary', {
						count: this.selected.length,
						bets: this.listedNumbers.length
					}),
					icon: 'none'
				})
			},
			goBack() {
				uni.navigateBack({ delta: 1 })
			}
		}
	}
</script>

<style scoped>
	.hz-page {
		position: relative;
		height: 100%;
		overflow: hidden;
		background: #050504;
		color: #f4efe2;
	}

	.hz-bg {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.18), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 36%);
		pointer-events: none;
	}

	.hz-header {
		position: absolute;
		z-index: 3;
		left: 0;
		right: 0;
		top: 0;
		display: flex;
		align-items: center;
		gap: 16rpx;
		box-sizing: border-box;
		height: calc(108rpx + env(safe-area-inset-top));
		padding: calc(18rpx + env(safe-area-inset-top)) 28rpx 12rpx;
	}

	.hz-back {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(227, 197, 106, 0.45);
		border-radius: 50%;
		background: rgba(12, 12, 12, 0.72);
	}

	.hz-header-title {
		color: #f6d98a;
		font-size: 34rpx;
		font-weight: 900;
		letter-spacing: 1rpx;
	}

	.hz-scroll {
		position: absolute;
		z-index: 1;
		left: 0;
		right: 0;
		top: calc(108rpx + env(safe-area-inset-top));
		bottom: calc(188rpx + env(safe-area-inset-bottom));
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		padding: 8rpx 28rpx 24rpx;
		box-sizing: border-box;
	}

	.hz-hero {
		padding: 0 4rpx 16rpx;
	}

	.hz-headline {
		display: block;
		color: #f6d98a;
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.25;
	}

	.hz-meta {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		margin-top: 12rpx;
	}

	.hz-meta-text {
		flex: 1;
		min-width: 0;
		color: rgba(244, 239, 226, 0.72);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.45;
	}

	.hz-rtp {
		flex: none;
		padding: 6rpx 14rpx;
		border-radius: 999rpx;
		background: linear-gradient(180deg, #f8e3a6 0%, #c9962e 100%);
		color: #1a1408;
		font-size: 20rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.hz-section-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-bottom: 16rpx;
	}

	.hz-section-title {
		color: #f6d98a;
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.hz-info {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36rpx;
		height: 36rpx;
	}

	.hz-summary {
		margin-left: auto;
		color: rgba(244, 239, 226, 0.72);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.3;
		text-align: right;
	}

	.hz-combo {
		margin-top: 18rpx;
	}

	.hz-combo-count {
		display: block;
		margin-bottom: 10rpx;
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 800;
		line-height: 1.3;
	}

	.hz-combo-box {
		display: flex;
		flex-wrap: wrap;
		gap: 10rpx;
		max-height: 240rpx;
		margin-top: 0;
		padding: 16rpx;
		overflow-x: hidden;
		overflow-y: auto;
		box-sizing: border-box;
		border: 1rpx solid rgba(227, 197, 106, 0.28);
		border-radius: 20rpx;
		background: rgba(12, 12, 12, 0.55);
		-webkit-overflow-scrolling: touch;
	}

	.hz-chip {
		flex: none;
		padding: 8rpx 14rpx;
		border: 1rpx solid rgba(227, 197, 106, 0.45);
		border-radius: 999rpx;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.2;
		white-space: nowrap;
	}

	.hz-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
	}

	.hz-cell {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: calc((100% - 72rpx) / 7);
		height: 84rpx;
		box-sizing: border-box;
		border: 2rpx solid rgba(227, 197, 106, 0.55);
		border-radius: 16rpx;
		background: rgba(20, 16, 8, 0.92);
	}

	.hz-cell.is-on {
		border-color: #f6d98a;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
		box-shadow: 0 8rpx 18rpx rgba(201, 150, 46, 0.28);
	}

	.hz-cell-num {
		color: #f6d98a;
		font-size: 30rpx;
		font-weight: 800;
		line-height: 1;
	}

	.hz-cell.is-on .hz-cell-num {
		color: #1a1408;
	}

	.hz-cell-check {
		position: absolute;
		top: 4rpx;
		right: 6rpx;
		color: #1a1408;
		font-size: 16rpx;
		font-weight: 900;
		line-height: 1;
	}

	.hz-tools {
		display: flex;
		gap: 16rpx;
		margin-top: 22rpx;
	}

	.hz-tool {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		height: 76rpx;
		border-radius: 18rpx;
		font-size: 26rpx;
		font-weight: 800;
	}

	.hz-tool-ghost {
		flex: 0.9;
		border: 2rpx solid rgba(227, 197, 106, 0.5);
		background: rgba(12, 12, 12, 0.55);
		color: #f6d98a;
	}

	.hz-tool-solid {
		flex: 1.1;
		border: 1rpx solid #f6d98a;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 42%, #c9962e 100%);
		color: #1a1408;
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.45);
	}

	.hz-payout {
		display: flex;
		gap: 10rpx;
		margin-bottom: 18rpx;
	}

	.hz-payout-card {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		min-width: 0;
		min-height: 92rpx;
		padding: 10rpx 4rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(227, 197, 106, 0.35);
		border-radius: 16rpx;
		background: rgba(12, 12, 12, 0.55);
	}

	.hz-payout-card.is-on {
		border-color: #f6d98a;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 46%, #c9962e 100%);
	}

	.hz-hit {
		color: rgba(244, 239, 226, 0.88);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.1;
	}

	.hz-payout-card.is-on .hz-hit,
	.hz-payout-card.is-on .hz-pay {
		color: #1a1408;
	}

	.hz-pay {
		color: #f6d98a;
		font-size: 18rpx;
		font-weight: 800;
		line-height: 1.1;
	}

	.hz-dock {
		position: absolute;
		z-index: 3;
		left: 0;
		right: 0;
		bottom: 0;
		box-sizing: border-box;
		padding: 16rpx 28rpx calc(18rpx + env(safe-area-inset-bottom));
		background: linear-gradient(180deg, rgba(5, 5, 4, 0), #050504 28%);
	}

	.hz-play {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 92rpx;
		border-radius: 18rpx;
		background: rgba(227, 197, 106, 0.28);
		color: rgba(26, 20, 8, 0.55);
		font-size: 30rpx;
		font-weight: 900;
	}

	.hz-play.is-ready {
		border: 1rpx solid #f6d98a;
		background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 42%, #c9962e 100%);
		color: #1a1408;
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.5), 0 10rpx 24rpx rgba(0, 0, 0, 0.35);
	}

	.hz-note {
		display: block;
		margin-top: 12rpx;
		color: rgba(244, 239, 226, 0.45);
		font-size: 20rpx;
		line-height: 1.4;
		text-align: center;
	}
</style>
