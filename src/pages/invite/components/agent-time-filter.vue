<template>
	<view class="time-filter-root">
		<view class="time-picker-trigger" @tap="visible = true">
			<text class="time-picker-label">{{ options[value] || '' }}</text>
			<text class="time-picker-arrow">▾</text>
		</view>

		<view v-if="visible" class="modal-mask" @tap.stop="visible = false">
			<view class="modal-box" @tap.stop>
				<text class="modal-title">{{ title }}</text>
				<view class="time-list">
					<view
						v-for="(label, index) in options"
						:key="index"
						:class="['time-item', { 'is-active': value === index }]"
						@tap="select(index)"
					>
						<text class="time-item-label">{{ label }}</text>
						<uni-icons
							v-if="value === index"
							type="checkmarkempty"
							size="20"
							color="var(--th-accent)"
						></uni-icons>
					</view>
				</view>
				<button class="modal-btn is-cancel" @tap="visible = false">{{ cancelText }}</button>
			</view>
		</view>
	</view>
</template>

<script>
	export default {
		name: 'AgentTimeFilter',
		props: {
			value: {
				type: Number,
				default: 0
			},
			options: {
				type: Array,
				default: () => []
			},
			title: {
				type: String,
				default: ''
			},
			cancelText: {
				type: String,
				default: ''
			}
		},
		data() {
			return {
				visible: false
			}
		},
		methods: {
			select(index) {
				this.visible = false
				if (index === this.value) return
				this.$emit('change', index)
			}
		}
	}
</script>

<style scoped>
	.time-filter-root {
		margin-left: auto;
	}

	.time-picker-trigger {
		display: flex;
		align-items: center;
		gap: 6rpx;
		height: 48rpx;
		padding: 0 16rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.05);
	}

	.time-picker-label {
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 22rpx;
		font-weight: 800;
		white-space: nowrap;
	}

	.time-picker-arrow {
		color: rgba(var(--th-tx-rgb), 0.4);
		font-size: 18rpx;
		line-height: 1;
	}

	.modal-mask {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		background: rgba(0, 0, 0, 0.6);
		backdrop-filter: blur(6px);
	}

	.modal-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		padding: 40rpx 36rpx calc(48rpx + env(safe-area-inset-bottom));
		overflow: visible;
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-radius: 0;
		border-image-source: url('/static/beijn/chouti.webp');
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
		animation: slideUp 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@keyframes slideUp {
		from { transform: translateY(100%); opacity: 0.6; }
		to { transform: translateY(0); opacity: 1; }
	}

	.modal-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.time-list {
		width: 100%;
		margin-top: 28rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 16rpx;
		overflow: hidden;
	}

	.time-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 96rpx;
		padding: 0 28rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		color: rgba(var(--th-ink-rgb), 0.72);
		font-size: 28rpx;
		font-weight: 700;
	}

	.time-item:last-child {
		border-bottom: 0;
	}

	.time-item:active {
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.time-item.is-active {
		color: var(--th-accent);
	}

	.time-item-label {
		font-size: 28rpx;
		font-weight: 700;
	}

	.modal-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 88rpx;
		margin-top: 24rpx;
		border-radius: 16rpx;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1;
	}

	.modal-btn.is-cancel {
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.07);
		color: rgba(var(--th-ink-rgb), 0.72);
	}
</style>
