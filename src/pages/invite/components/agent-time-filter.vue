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

	/* 日期选择胶囊（agent.html .date-select） */
	.time-picker-trigger {
		display: flex;
		align-items: center;
		gap: 4px;
		height: 24px;
		padding: 0 10px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.05);
	}

	.time-picker-label {
		color: #F4F5F7;
		font-size: 11.5px;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
	}

	.time-picker-arrow {
		color: rgba(244, 245, 247, 0.45);
		font-size: 9px;
		line-height: 1;
	}

	.modal-mask {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		background: rgba(0, 0, 0, 0.68);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}

	/* 底部磨砂 sheet（与登录弹层同一套玻璃语言，去掉旧的 chouti.webp 边框画） */
	.modal-box {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 100%;
		max-width: 480px;
		padding: 18px 16px calc(16px + env(safe-area-inset-bottom));
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-bottom: 0 none;
		border-radius: 18px 18px 0 0;
		background: rgba(30, 31, 35, 0.94);
		box-shadow: 0 -20px 50px rgba(0, 0, 0, 0.5);
		backdrop-filter: blur(24px) saturate(140%);
		-webkit-backdrop-filter: blur(24px) saturate(140%);
		animation: slideUp 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@keyframes slideUp {
		from { transform: translateY(100%); opacity: 0.6; }
		to { transform: translateY(0); opacity: 1; }
	}

	.modal-title {
		color: #F4F5F7;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
	}

	.time-list {
		width: 100%;
		margin-top: 12px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 12px;
		background: rgba(0, 0, 0, 0.22);
		overflow: hidden;
	}

	.time-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 46px;
		padding: 0 14px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
		color: rgba(244, 245, 247, 0.72);
		font-size: 13px;
		font-weight: 500;
	}

	.time-item:last-child {
		border-bottom: 0 none;
	}

	.time-item:active {
		background: rgba(255, 255, 255, 0.06);
	}

	.time-item.is-active {
		color: #DFC48C;
	}

	.time-item-label {
		font-size: 13px;
		font-weight: 500;
	}

	.time-item.is-active .time-item-label {
		font-weight: 700;
	}

	.modal-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 44px;
		margin-top: 12px;
		border-radius: 11px;
		font-size: 13px;
		font-weight: 700;
		line-height: 1;
	}

	.modal-btn.is-cancel {
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(255, 255, 255, 0.05);
		color: #F4F5F7;
	}
</style>
