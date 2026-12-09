<template>
	<view v-if="visible" class="lm-mask" @tap.stop="handleCancel">
		<view class="lm-modal" @tap.stop>
			<text class="lm-title">{{ $t('drawer.items.language') }}</text>
			<view class="lm-list">
				<view
					v-for="option in options"
					:key="option.code"
					:class="['lm-item', { 'is-active': activeLocale === option.code }]"
					@tap="handleSelect(option.code)"
				>
					<view class="lm-item-copy">
						<image class="lm-item-flag" :src="getLocaleFlag(option.code)" mode="aspectFit"></image>
						<text class="lm-item-label">{{ option.label }}</text>
					</view>
					<view class="lm-check">
						<svg class="lm-check-svg" viewBox="0 0 24 24" aria-hidden="true">
							<polyline points="20 6 9 17 4 12"></polyline>
						</svg>
					</view>
				</view>
			</view>
			<button class="lm-cancel" @tap="handleCancel">{{ $t('common.cancel') }}</button>
		</view>
	</view>
</template>

<script>
	import { getLocaleFlag } from '@/utils/locale-flag.js'

	// 全站统一的语言选择弹窗（居中卡片）。首页抽屉与「我的」页共用同一份视觉与交互，
	// 选中后只抛出 select，由宿主决定是否重载页面（抽屉回首页、我的页就地刷新）。
	export default {
		name: 'LanguageModal',
		props: {
			visible: {
				type: Boolean,
				default: false
			}
		},
		emits: ['close', 'select'],
		computed: {
			options() {
				void this.__localeVersion
				return this.$getLocaleOptions()
			},
			activeLocale() {
				void this.__localeVersion
				return this.$getLocale()
			}
		},
		methods: {
			getLocaleFlag,
			handleSelect(code) {
				this.$emit('select', code)
			},
			handleCancel() {
				this.$emit('close')
			}
		}
	}
</script>

<style scoped>
	.lm-mask {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 20px;
		background: rgba(0, 0, 0, 0.78);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.lm-modal {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		max-width: 340px;
		margin: 0 auto;
		padding: 22px 18px 18px;
		border: 0;
		border-radius: 20px;
		background: radial-gradient(130% 130% at 20% 10%, #26262A 0%, #121214 100%);
		box-shadow:
			inset 0 1px 1px rgba(255, 255, 255, 0.14),
			0 20px 50px rgba(0, 0, 0, 0.85);
		animation: lmIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.lm-modal::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		padding: 1px;
		background: linear-gradient(135deg, rgba(151, 207, 218, 0.3) 0%, rgba(255, 255, 255, 0.04) 50%, rgba(0, 0, 0, 0.6) 100%);
		-webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
		-webkit-mask-composite: xor;
		mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
		mask-composite: exclude;
		pointer-events: none;
	}

	.lm-title {
		display: block;
		width: 100%;
		margin-bottom: 18px;
		color: #C6E8EF;
		font-size: 17px;
		font-weight: 700;
		letter-spacing: 1px;
		line-height: 1.2;
		text-align: center;
	}

	.lm-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 100%;
		margin: 0 0 18px;
	}

	.lm-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		padding: 13px 16px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.025);
		color: #9AA9B4;
	}

	.lm-item:active {
		background: rgba(255, 255, 255, 0.06);
	}

	.lm-item.is-active {
		background: linear-gradient(90deg, rgba(120, 171, 207, 0.12) 0%, rgba(120, 171, 207, 0.03) 100%);
		border-color: rgba(151, 207, 218, 0.45);
		color: #C6E8EF;
	}

	.lm-item-copy {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.lm-item-flag {
		flex-shrink: 0;
		width: 22px;
		height: 16px;
		border-radius: 2px;
	}

	.lm-item-label {
		font-size: 14px;
		font-weight: 500;
	}

	.lm-item.is-active .lm-item-label {
		font-weight: 600;
	}

	.lm-check {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 18px;
		height: 18px;
		border: 1px solid rgba(255, 255, 255, 0.15);
		border-radius: 50%;
		color: transparent;
	}

	.lm-item.is-active .lm-check {
		border-color: transparent;
		background: linear-gradient(135deg, #97CFDA 0%, #5F87A4 100%);
		color: #121213;
	}

	.lm-check-svg {
		width: 11px;
		height: 11px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.8;
		stroke-linecap: round;
		stroke-linejoin: round;
		opacity: 0;
	}

	.lm-item.is-active .lm-check-svg {
		opacity: 1;
	}

	.lm-cancel {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 100%;
		height: 42px;
		margin: 0;
		padding: 0;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.05);
		color: #8DAEC5;
		font-size: 14px;
		font-weight: 600;
		line-height: 1;
	}

	.lm-cancel:active {
		background: rgba(255, 255, 255, 0.09);
	}

	@keyframes lmIn {
		0% {
			transform: scale(0.94);
		}

		100% {
			transform: scale(1);
		}
	}
</style>
