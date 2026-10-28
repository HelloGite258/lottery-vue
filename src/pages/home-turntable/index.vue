<template>
	<view class="turntable-page">
		<view class="ambient ambient-one"></view>
		<view class="ambient ambient-two"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="20" color="#fff7cf"></uni-icons>
			</button>
			<text class="page-title">幸运大转盘</text>
			<view class="header-space"></view>
		</view>

		<view class="stage">
			<view class="wheel-composition">
				<image class="background-layer" src="/static/homeTurntable/background.webp" mode="aspectFit"></image>

				<view class="wheel-layer">
					<image
						class="wheel-image"
						src="/static/homeTurntable/turntable.webp"
						mode="aspectFit"
						:style="wheelStyle"
					></image>
					<button
						:class="['start-btn', { spinning: isSpinning }]"
						:disabled="isSpinning"
						@tap.stop="startSpin"
					>
						<text class="start-text">{{ isSpinning ? '好运中' : '开始' }}</text>
					</button>
				</view>

				<image class="pointer-layer" src="/static/homeTurntable/pointer.webp" mode="aspectFit"></image>
			</view>

			<text class="spin-tip">{{ isSpinning ? '幸运正在降临…' : '点击中间按钮，开启你的好运' }}</text>
		</view>
	</view>
</template>

<script>
	export default {
		name: 'HomeTurntablePage',
		data() {
			return {
				rotation: 0,
				isSpinning: false,
				spinTimer: null
			}
		},
		computed: {
			wheelStyle() {
				return {
					transform: `rotate(${this.rotation}deg)`,
					transition: this.isSpinning ? 'transform 3s cubic-bezier(0.12, 0.72, 0.18, 1)' : 'none'
				}
			}
		},
		beforeDestroy() {
			this.clearSpinTimer()
		},
		onUnload() {
			this.clearSpinTimer()
		},
		methods: {
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
					return
				}
				uni.reLaunch({ url: '/home' })
			},
			startSpin() {
				if (this.isSpinning) return

				this.isSpinning = true
				const extraAngle = 36 + Math.floor(Math.random() * 288)
				this.rotation += 360 * 6 + extraAngle

				this.spinTimer = setTimeout(() => {
					this.isSpinning = false
					this.spinTimer = null
				}, 3000)
			},
			clearSpinTimer() {
				if (!this.spinTimer) return
				clearTimeout(this.spinTimer)
				this.spinTimer = null
			}
		}
	}
</script>

<style>
	page {
		background: var(--th-dk-071307);
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		background: transparent;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	.turntable-page {
		position: relative;
		min-height: 100vh;
		min-height: 100dvh;
		overflow: hidden;
		background:
			radial-gradient(circle at 50% 40%, rgba(115, 180, 32, 0.2), transparent 44%),
			linear-gradient(180deg, var(--th-dk-10220c) 0%, var(--th-dk-071307) 52%, var(--th-dk-030803) 100%);
		color: #fff7cf;
	}

	.ambient {
		position: absolute;
		width: 360rpx;
		height: 360rpx;
		border-radius: 50%;
		filter: blur(80rpx);
		opacity: 0.2;
		pointer-events: none;
	}

	.ambient-one {
		top: 8%;
		left: -180rpx;
		background: #ffbd24;
	}

	.ambient-two {
		right: -190rpx;
		bottom: 6%;
		background: #45c83a;
	}

	.page-header {
		position: relative;
		z-index: 10;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: calc(var(--status-bar-height, 0px) + 24rpx) 28rpx 16rpx;
	}

	.back-btn,
	.header-space {
		width: 72rpx;
		height: 72rpx;
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1rpx solid rgba(255, 224, 102, 0.3);
		border-radius: 50%;
		background: rgba(var(--th-dk-12300e-rgb), 0.72);
	}

	.page-title {
		font-size: 36rpx;
		font-weight: 900;
		letter-spacing: 4rpx;
		text-shadow: 0 4rpx 16rpx rgba(255, 186, 30, 0.34);
	}

	.stage {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: calc(100vh - 150rpx);
		min-height: calc(100dvh - 150rpx);
		padding: 10rpx 20rpx 70rpx;
		box-sizing: border-box;
	}

	.wheel-composition {
		position: relative;
		width: min(94vw, 760rpx);
		height: min(94vw, 760rpx);
	}

	.background-layer,
	.wheel-layer {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.background-layer {
		z-index: 1;
		pointer-events: none;
	}

	.wheel-layer {
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.wheel-image {
		width: 78%;
		height: 78%;
		will-change: transform;
	}

	.pointer-layer {
		position: absolute;
		z-index: 4;
		top: 12.5%;
		left: 50%;
		width: 25%;
		height: 25%;
		transform: translate(-50%, -55%);
		pointer-events: none;
		filter: drop-shadow(0 10rpx 12rpx rgba(30, 10, 0, 0.48));
	}

	.start-btn {
		position: absolute;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 142rpx;
		height: 142rpx;
		border: 8rpx solid #ffd84d;
		border-radius: 50%;
		background: linear-gradient(145deg, #ff553b, #d81916 66%, #9b090c);
		box-shadow:
			inset 0 8rpx 10rpx rgba(var(--th-ink-rgb), 0.38),
			inset 0 -8rpx 12rpx rgba(94, 0, 0, 0.32),
			0 0 0 5rpx #99600b,
			0 12rpx 26rpx rgba(80, 13, 0, 0.55);
		transition: transform 160ms ease, filter 160ms ease;
	}

	.start-btn:active {
		transform: scale(0.94);
	}

	.start-btn.spinning {
		filter: brightness(0.92);
	}

	.start-text {
		color: #fff8cf;
		font-size: 34rpx;
		font-weight: 900;
		letter-spacing: 2rpx;
		text-shadow: 0 3rpx 2rpx rgba(91, 0, 0, 0.55);
	}

	.spin-tip {
		margin-top: 34rpx;
		font-size: 25rpx;
		font-weight: 700;
		color: rgba(255, 247, 207, 0.74);
		letter-spacing: 1rpx;
	}

	@media screen and (min-width: 99999px) {
		.wheel-composition {
			width: 690px;
			height: 690px;
		}

		.start-btn {
			width: 118px;
			height: 118px;
		}
	}
</style>
