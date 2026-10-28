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
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 28rpx;
		background: rgba(var(--th-ink-rgb), 0.05);
		box-shadow:
			0 0 60rpx rgba(var(--th-accent-rgb), 0.08),
			0 32rpx 80rpx rgba(var(--th-shadow-rgb), 0.5),
			inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.08);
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
		border-top-color: var(--th-accent);
		border-right-color: rgba(var(--th-accent-rgb), 0.3);
		animation: gl-spin-cw 1s linear infinite;
	}

	.gl-orbit-inner {
		inset: 14rpx;
		border-bottom-color: var(--th-accent-5);
		border-left-color: rgba(22, 201, 95, 0.3);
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
		background: var(--th-accent);
		box-shadow: 0 0 12rpx 4rpx rgba(var(--th-accent-rgb), 0.6);
		animation: gl-pulse 1.4s ease-in-out infinite;
	}

	/* ── ambient glow behind the spinner ── */
	.gl-glow {
		position: absolute;
		inset: -10rpx;
		border-radius: 50%;
		background: radial-gradient(circle, rgba(var(--th-accent-rgb), 0.12) 0%, transparent 70%);
		animation: gl-pulse 1.4s ease-in-out infinite;
	}

	/* ── label ── */
	.gl-text {
		color: rgba(var(--th-tx-rgb), 0.78);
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
