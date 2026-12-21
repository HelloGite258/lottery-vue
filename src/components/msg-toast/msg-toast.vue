<template>
	<view v-if="visible" class="msg-toast-wrap">
		<view :class="['msg-toast', 'msg-toast--' + type, leaving ? 'is-leaving' : 'is-entering']">
			<view class="msg-toast-icon">
				<uni-icons v-if="type === 'success'" type="checkmarkempty" size="16" color="currentColor"></uni-icons>
				<uni-icons v-else-if="type === 'error'" type="closeempty" size="16" color="currentColor"></uni-icons>
				<uni-icons v-else type="info" size="16" color="currentColor"></uni-icons>
			</view>
			<text class="msg-toast-text">{{ message }}</text>
		</view>
	</view>
</template>

<script>
import { TOAST_EVENT } from '@/utils/toast.js'

/**
 * 共用消息提示组件
 * 用法：在页面注册后放置 <msg-toast ref="msgToast" />，
 * 调用 this.$refs.msgToast.show({ message, type, duration })
 *   type: 'info' | 'success' | 'error'（默认 info）
 */
export default {
	name: 'MsgToast',
	props: {
		global: {
			type: Boolean,
			default: false
		}
	},
	data() {
		return {
			visible: false,
			leaving: false,
			message: '',
			type: 'info',
			_timer: null,
			_leaveTimer: null
		}
	},
	mounted() {
		if (!this.global) return
		this._onGlobalToast = (opts) => {
			this.show(opts)
		}
		uni.$on(TOAST_EVENT, this._onGlobalToast)
	},
	methods: {
		show(opts = {}) {
			const { message = '', type = 'info', duration = 1600 } = typeof opts === 'string' ? { message: opts } : opts
			// 清除上一条的计时器，立即覆盖显示
			if (this._timer) clearTimeout(this._timer)
			if (this._leaveTimer) clearTimeout(this._leaveTimer)
			this.message = message
			this.type = type
			this.leaving = false
			this.visible = true
			this._timer = setTimeout(() => this.hide(), duration)
		},
		hide() {
			// 先播放退出动画，再卸载
			this.leaving = true
			this._leaveTimer = setTimeout(() => {
				this.visible = false
				this.leaving = false
			}, 220)
		}
	},
	beforeDestroy() {
		if (this._timer) clearTimeout(this._timer)
		if (this._leaveTimer) clearTimeout(this._leaveTimer)
		if (this._onGlobalToast) uni.$off(TOAST_EVENT, this._onGlobalToast)
	},
	beforeUnmount() {
		if (this._timer) clearTimeout(this._timer)
		if (this._leaveTimer) clearTimeout(this._leaveTimer)
		if (this._onGlobalToast) uni.$off(TOAST_EVENT, this._onGlobalToast)
	}
}
</script>

<style scoped>
	.msg-toast-wrap {
		position: fixed;
		top: calc(var(--status-bar-height, 0px) + 110rpx);
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 99999;
		pointer-events: none;
	}

	.msg-toast {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14rpx;
		max-width: 82%;
		min-height: 72rpx;
		padding: 16rpx 26rpx 16rpx 20rpx;
		border-radius: 20rpx;
		overflow: hidden;
		background:
			radial-gradient(circle at 12% 0%, rgba(var(--th-accent-rgb), 0.10), transparent 48%),
			rgba(var(--th-dk-0a1622-rgb), 0.96);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.10);
		box-shadow:
			0 18rpx 48rpx rgba(var(--th-shadow-rgb), 0.48),
			inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.08);
		backdrop-filter: blur(16rpx);
		-webkit-backdrop-filter: blur(16rpx);
	}

	/* 左侧细色条标识类型 */
	.msg-toast::before {
		content: '';
		position: absolute;
		left: 0;
		top: 16rpx;
		bottom: 16rpx;
		width: 6rpx;
		border-radius: 0 4rpx 4rpx 0;
		background: #C96A12;
	}

	.msg-toast--success::before { background: var(--th-accent); }
	.msg-toast--error::before   { background: #F3666B; }

	.msg-toast-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 38rpx;
		height: 38rpx;
		border-radius: 50%;
		background: rgba(201, 106, 18, 0.14);
		color: #E1393F;
	}

	.msg-toast--success .msg-toast-icon {
		background: rgba(var(--th-accent-rgb), 0.14);
		color: var(--th-accent);
	}

	.msg-toast--error .msg-toast-icon {
		background: rgba(243, 102, 107, 0.14);
		color: #F3666B;
	}

	.msg-toast-text {
		font-size: 25rpx;
		font-weight: 800;
		color: rgba(var(--th-tx-rgb), 0.95);
		line-height: 1.35;
	}

	.is-entering {
		animation: msgToastIn 260ms cubic-bezier(0.21, 1.02, 0.73, 1) both;
	}

	.is-leaving {
		animation: msgToastOut 220ms ease-in both;
	}

	@keyframes msgToastIn {
		0%   { opacity: 0; transform: translateY(-28rpx) scale(0.94); }
		100% { opacity: 1; transform: translateY(0) scale(1); }
	}

	@keyframes msgToastOut {
		0%   { opacity: 1; transform: translateY(0) scale(1); }
		100% { opacity: 0; transform: translateY(-22rpx) scale(0.96); }
	}
</style>
