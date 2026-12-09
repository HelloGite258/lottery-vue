<template>
	<view v-if="visible" class="gl-mask">
		<view class="gl-box">
			<view class="gl-spinner">
				<view class="gl-orbit gl-orbit-outer"></view>
				<view class="gl-orbit gl-orbit-inner"></view>
				<view class="gl-core">
					<view class="gl-core-dot"></view>
				</view>
				<view class="gl-glow"></view>
			</view>
			<text class="gl-text">{{ title }}</text>
		</view>
	</view>
</template>

<script>
	import { SHOW_EVENT, HIDE_EVENT } from '@/utils/loading.js'

	export default {
		name: 'GlobalLoading',
		data() {
			return {
				visible: false,
				title: ''
			}
		},
		methods: {
			show(title) {
				this.title = title || ''
				this.visible = true
			},
			hide() {
				this.visible = false
			}
		},
		mounted() {
			this._onShow = ({ title }) => {
				this.show(title)
			}
			this._onHide = () => {
				this.hide()
			}
			uni.$on(SHOW_EVENT, this._onShow)
			uni.$on(HIDE_EVENT, this._onHide)
		},
		beforeDestroy() {
			uni.$off(SHOW_EVENT, this._onShow)
			uni.$off(HIDE_EVENT, this._onHide)
		},
		beforeUnmount() {
			uni.$off(SHOW_EVENT, this._onShow)
			uni.$off(HIDE_EVENT, this._onHide)
		}
	}
</script>

<style>
	.gl-mask {
		position: fixed;
		inset: 0;
		z-index: 9999;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(var(--th-bg-rgb), 0.72);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}

	.gl-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 32rpx;
		padding: 56rpx 64rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.28);
		border-radius: 28rpx;
		/* 实心底：浅色 token 下 ink 半透明会几乎看不见弹窗 */
		background: rgba(10, 18, 32, 0.96);
		box-shadow:
			0 0 60rpx rgba(var(--th-gold-rgb), 0.12),
			0 32rpx 80rpx rgba(0, 0, 0, 0.55),
			inset 0 1rpx 0 rgba(255, 255, 255, 0.06);
	}

	/* ── spinner wrapper ── */
	.gl-spinner {
		position: relative;
		width: 100rpx;
		height: 100rpx;
	}

	/* ── orbiting rings ── */
	.gl-orbit {
		position: absolute;
		border-radius: 50%;
		border: 3rpx solid transparent;
	}

	.gl-orbit-outer {
		inset: 0;
		border-top-color: #82E0F2;
		border-right-color: rgba(130, 224, 242, 0.35);
		animation: gl-spin-cw 1s linear infinite;
	}

	.gl-orbit-inner {
		inset: 14rpx;
		border-bottom-color: #e8a0a0;
		border-left-color: rgba(76, 125, 255, 0.45);
		animation: gl-spin-ccw 0.7s linear infinite;
	}

	/* ── center dot ── */
	.gl-core {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.gl-core-dot {
		width: 16rpx;
		height: 16rpx;
		border-radius: 50%;
		background: #82E0F2;
		box-shadow: 0 0 12rpx 4rpx rgba(130, 224, 242, 0.55);
		animation: gl-pulse 1.4s ease-in-out infinite;
	}

	/* ── ambient glow behind the spinner ── */
	.gl-glow {
		position: absolute;
		inset: -10rpx;
		border-radius: 50%;
		background: radial-gradient(circle, rgba(130, 224, 242, 0.16) 0%, transparent 70%);
		animation: gl-pulse 1.4s ease-in-out infinite;
	}

	/* ── label ── */
	.gl-text {
		color: rgba(255, 255, 255, 0.88);
		font-size: 24rpx;
		font-weight: 700;
		letter-spacing: 2rpx;
	}

	/* ── keyframes ── */
	@keyframes gl-spin-cw {
		to { transform: rotate(360deg); }
	}

	@keyframes gl-spin-ccw {
		to { transform: rotate(-360deg); }
	}

	@keyframes gl-pulse {
		0%, 100% { opacity: 1; transform: scale(1); }
		50%       { opacity: 0.6; transform: scale(0.85); }
	}
</style>
