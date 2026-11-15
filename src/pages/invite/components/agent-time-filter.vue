<template>
	<view class="tf-root">
		<view class="time-picker-trigger" @tap="visible = true">
			<text class="time-picker-label">{{ options[value] || '' }}</text>
			<text class="time-picker-arrow">▾</text>
		</view>

		<view v-if="visible" ref="mask" class="tf-mask" @tap.stop="close">
			<view class="tf-sheet" @tap.stop>
				<view class="tf-grip"></view>
				<text class="tf-title">{{ title }}</text>
				<view class="tf-list">
					<view
						v-for="(label, index) in options"
						:key="index"
						:class="['tf-item', { 'is-active': value === index }]"
						@tap="select(index)"
					>
						<text class="tf-item-label">{{ label }}</text>
						<uni-icons
							v-if="value === index"
							type="checkmarkempty"
							size="18"
							color="#C8B08A"
						></uni-icons>
					</view>
				</view>
				<button class="tf-cancel" @tap="close">{{ cancelText }}</button>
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
		watch: {
			visible(value) {
				if (value) {
					this.$nextTick(() => this.attachToBody())
				}
			}
		},
		beforeDestroy() {
			/* 弹层可能还挂在 body 上（切 tab / 离开页面时组件被销毁），要手动摘掉，
			   否则遮罩会留在屏幕上 */
			const mask = this.$refs.mask
			if (mask && mask.parentNode === document.body) document.body.removeChild(mask)
		},
		methods: {
			/**
			 * 弹层必须挂到 body：
			 * 代理页的正文在 .uni-scroll-view（position:relative; z-index:1）里，
			 * 那是独立层叠上下文，弹层 z-index 再大也高不过主壳底栏（z-index:20），
			 * 会被 bottom bar 盖住一半。挂到 body 后才真正全屏。
			 */
			attachToBody() {
				const mask = this.$refs.mask
				if (mask && mask.parentNode !== document.body) {
					document.body.appendChild(mask)
				}
			},
			/* 关闭前把节点挪回组件根：不然 v-if 卸载时 Vue 找不到原父节点会报错 */
			detachFromBody() {
				const mask = this.$refs.mask
				if (mask && mask.parentNode === document.body) {
					this.$el.appendChild(mask)
				}
			},
			close() {
				this.detachFromBody()
				this.visible = false
			},
			select(index) {
				this.detachFromBody()
				this.visible = false
				if (index === this.value) return
				this.$emit('change', index)
			}
		}
	}
</script>

<style scoped>
	.tf-root {
		margin-left: auto;
	}

	/* 日期选择胶囊 */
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
		color: #C0B199;
		font-size: 11.5px;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
	}

	.time-picker-arrow {
		color: #6E6559;
		font-size: 9px;
		line-height: 1;
	}

	/* ── 日期弹层：类名走 tf-* 命名空间 ──
	   theme.css 里 html .modal-box 会被 chouti.webp 金框接管、
	   html[data-theme='light'] .invite-page .time-item.is-active 会刷成实心亮金，
	   那几条都带 !important，所以这里**不复用** modal-* / time-item 这类公共类名。 */
	.tf-mask {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 999;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 0;
		background: rgba(0, 0, 0, 0.66);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}

	.tf-sheet {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 100%;
		max-width: 480px;
		padding: 10px 16px calc(16px + env(safe-area-inset-bottom));
		border: 1px solid rgba(212, 175, 115, 0.18);
		border-bottom: 0 none;
		border-radius: 22px 22px 0 0;
		background-color: #131315;
		background-image: radial-gradient(120% 90% at 50% 0%, rgba(212, 175, 115, 0.07) 0%, transparent 70%);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 -18px 48px rgba(0, 0, 0, 0.55);
		animation: tfSlideUp 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@keyframes tfSlideUp {
		from { transform: translateY(100%); opacity: 0.5; }
		to { transform: translateY(0); opacity: 1; }
	}

	.tf-grip {
		align-self: center;
		width: 38px;
		height: 4px;
		margin: 0 auto 12px;
		border-radius: 2px;
		background: rgba(255, 255, 255, 0.14);
	}

	.tf-title {
		display: block;
		color: #E2D4BC;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
	}

	.tf-list {
		box-sizing: border-box;
		width: 100%;
		margin-top: 12px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background: rgba(255, 255, 255, 0.03);
		overflow: hidden;
	}

	.tf-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 46px;
		padding: 0 14px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.04);
	}

	.tf-item:last-child {
		border-bottom: 0 none;
	}

	.tf-item:active {
		background: rgba(255, 255, 255, 0.05);
	}

	.tf-item-label {
		color: #C0B199;
		font-size: 13.5px;
		font-weight: 500;
		line-height: 1;
	}

	/* 选中态：安静的一层香槟底 + 香槟字，不再是实心亮金长条 */
	.tf-item.is-active {
		background: rgba(212, 175, 115, 0.14);
	}

	.tf-item.is-active .tf-item-label {
		color: #E8D9BC;
		font-weight: 700;
	}

	.tf-cancel {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 44px;
		margin: 12px 0 0;
		padding: 0;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.04);
		color: #A2957F;
		font-size: 13px;
		font-weight: 600;
		line-height: 1;
	}

	.tf-cancel::after {
		display: none;
	}

	.tf-cancel:active {
		background: rgba(255, 255, 255, 0.08);
	}
</style>
