<template>
	<view class="bottom-nav">
		<view
			v-for="item in items"
			:key="item.key"
			:class="['nav-item', { active: item.key === activeKey, featured: item.featured }]"
			@click="handleTap(item)"
		>
			<view v-if="item.featured" class="featured-icon-wrap">
				<image
					class="nav-icon featured-icon"
					:src="getIconPath(item)"
					mode="aspectFit"
				></image>
			</view>
			<view v-if="item.featured" class="featured-label-spacer"></view>
			<!-- 普通项用 mask + 背景色上色：避免 SVG 描边在底栏暗格里发灰发脏 -->
			<view
				v-else
				class="nav-icon nav-icon-mask"
				:style="iconMaskStyle(item)"
			></view>
			<text class="nav-label">{{ item.labelKey ? $t(item.labelKey) : item.label }}</text>
		</view>
	</view>
</template>

<script>
	import { getAppActiveTab, navigateAppTab, saveAppActiveTab } from '@/utils/tab-navigation.js'

	export default {
		name: 'AppTabbar',
		props: {
			items: {
				type: Array,
				default: () => []
			},
			current: {
				type: String,
				default: ''
			},
			routeEnabled: {
				type: Boolean,
				default: true
			}
		},
		data() {
			return {
				activeKey: this.current || getAppActiveTab('home')
			}
		},
		watch: {
			current: {
				immediate: true,
				handler(value) {
					if (!value) return
					this.activeKey = value
					saveAppActiveTab(value)
				}
			}
		},
		methods: {
			getIconPath(item) {
				if (item.key === this.activeKey) {
					return item.activeIconPath || item.iconPath
				}
				return item.iconPath || item.activeIconPath
			},
			iconMaskStyle(item) {
				const src = this.getIconPath(item)
				if (!src) return {}
				const url = `url('${src}')`
				return {
					WebkitMaskImage: url,
					maskImage: url
				}
			},
			handleTap(item) {
				if (!item || !item.key) return
				const currentKey = this.activeKey
				if (item.key === currentKey) return
				// 充值不是壳内 tab，不高亮成当前项，避免返回后底栏还停在充值上。
				if (item.key === 'recharge') {
					const result = this.routeEnabled
						? navigateAppTab('recharge', currentKey)
						: { type: 'recharge', key: 'recharge', previousKey: currentKey }
					this.$emit('change', item, result)
					return
				}
				this.activeKey = item.key
				const result = this.routeEnabled
					? navigateAppTab(item.key, currentKey)
					: { type: 'local', key: item.key, previousKey: currentKey }
				this.$emit('change', item, result)
			}
		}
	}
</script>

<style>
	.bottom-nav {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 20;
		transition: opacity 200ms ease;
		display: block;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		height: calc(143rpx + env(safe-area-inset-bottom));
		margin: 0 auto;
		padding: 0;
		background: url('/static/beijn/dibu.webp') center top / 100% 143rpx no-repeat;
		border-top: 0;
		box-shadow: none;
		overflow: visible;
	}

	.nav-item {
		position: absolute;
		top: 28rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 16%;
		height: 100rpx;
		transform: translateX(-50%);
	}

	.nav-item:nth-child(1) { left: 13.6%; }
	.nav-item:nth-child(2) { left: 31.6%; }
	.nav-item:nth-child(3) { left: 50%; }
	.nav-item:nth-child(4) { left: 68.3%; }
	.nav-item:nth-child(5) { left: 86.3%; }

	/* 弹层打开时淡出（不卸载，避免重建导致的抖动/动画重启），与遮罩淡入同步 */
	.bottom-nav.tab-nav-faded {
		opacity: 0;
		pointer-events: none;
	}

	.nav-item:not(.featured) {
		gap: 6rpx;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: #D4AF37;
		font-size: 20rpx;
		font-weight: 700;
		line-height: 1;
		text-shadow: none;
	}

	.nav-item:not(.featured):last-child {
		border-right: 0;
	}

	.nav-item:not(.featured).active {
		color: #f3e2a0;
		background: transparent;
		box-shadow: none;
	}

	.nav-item .nav-icon,
	.nav-item .nav-label {
		position: relative;
		z-index: 1;
	}

	.nav-item.active::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 84rpx;
		z-index: 0;
		width: 116%;
		height: 22rpx;
		background: url('/static/beijn/dibugaoliang.webp') center / 100% 100% no-repeat;
		transform: translateX(-50%);
		pointer-events: none;
	}

	.nav-item.featured {
		z-index: 2;
		justify-content: center;
		gap: 6rpx;
		padding-bottom: 0;
		color: #D4AF37;
		overflow: visible;
	}

	.featured-label-spacer {
		width: 40rpx;
		height: 40rpx;
		flex-shrink: 0;
	}

	.nav-item.featured:active .featured-icon-wrap {
		transform: translateX(-50%) translateY(4rpx) scale(0.96);
	}

	.nav-item.featured.active {
		color: #D4AF37;
	}

	.nav-item:not(.featured) .nav-icon {
		width: 40rpx;
		height: 40rpx;
		flex-shrink: 0;
	}

	.nav-item:not(.featured) .nav-icon-mask {
		background-color: #d4af37;
		-webkit-mask-size: contain;
		mask-size: contain;
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
		-webkit-mask-position: center;
		mask-position: center;
	}

	.nav-item:not(.featured).active .nav-icon-mask {
		background-color: #f6d98a;
	}

	.featured-icon-wrap {
		position: absolute;
		left: 50%;
		top: -60rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 104rpx;
		height: 104rpx;
		border-radius: 50%;
		border: 1rpx solid rgba(212, 175, 55, 0.72);
		/* 还原金属金币质感；中心略压暗让 logo 浮起 */
		background:
			radial-gradient(circle at 50% 50%, rgba(18, 14, 8, 0.55) 0%, rgba(18, 14, 8, 0.2) 38%, transparent 52%),
			radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.28), transparent 32%),
			linear-gradient(145deg, #f0d78c, #D4AF37 46%, #8a6e22);
		box-shadow:
			0 18rpx 42rpx rgba(var(--th-accent-rgb), 0.32),
			0 0 0 12rpx rgba(var(--th-accent-rgb), 0.06),
			inset 0 2rpx 0 rgba(var(--th-ink-rgb), 0.20);
		transform: translateX(-50%);
		transition: transform 160ms ease, box-shadow 180ms ease;
		animation: featuredPulse 2.8s ease-in-out infinite;
	}

	.featured-icon-wrap::after {
		content: '';
		position: absolute;
		inset: 12rpx;
		border-radius: 50%;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.16);
		pointer-events: none;
	}

	.featured-icon-wrap::before {
		content: '';
		position: absolute;
		inset: -8rpx;
		border-radius: 50%;
		background:
			conic-gradient(
				from 0deg,
				transparent 0deg,
				transparent 36deg,
				rgba(212, 175, 55, 0.9) 50deg,
				transparent 72deg,
				transparent 150deg,
				rgba(212, 175, 55, 0.7) 168deg,
				transparent 194deg,
				transparent 270deg,
				rgba(240, 215, 140, 0.85) 288deg,
				transparent 314deg,
				transparent 360deg
			);
		filter: none;
		opacity: 0.92;
		animation: featuredOrbit 4.8s linear infinite;
		pointer-events: none;
	}

	.featured-icon {
		position: relative;
		z-index: 1;
		width: 72rpx;
		height: 48rpx;
		border-radius: 0;
		filter: drop-shadow(0 2rpx 3rpx rgba(0, 0, 0, 0.45));
	}

	.nav-item.featured.active .featured-icon-wrap {
		box-shadow:
			0 20rpx 52rpx rgba(var(--th-accent-rgb), 0.40),
			0 0 0 14rpx rgba(var(--th-accent-rgb), 0.08),
			inset 0 2rpx 0 rgba(var(--th-ink-rgb), 0.22);
	}

	.nav-item.featured.active .featured-icon-wrap::before {
		opacity: 1;
	}

	.nav-item.featured .nav-label {
		position: relative;
		left: auto;
		top: auto;
		margin: 0;
		color: #D4AF37;
		font-size: 20rpx;
		font-weight: 700;
		line-height: 1;
		transform: none;
	}

	.nav-label {
		display: block;
		white-space: nowrap;
	}

	@keyframes featuredPulse {
		0%, 100% {
			box-shadow:
				0 18rpx 42rpx rgba(var(--th-accent-rgb), 0.30),
				0 0 0 10rpx rgba(var(--th-accent-rgb), 0.05),
				inset 0 2rpx 0 rgba(var(--th-ink-rgb), 0.20);
		}
		50% {
			box-shadow:
				0 22rpx 54rpx rgba(var(--th-accent-rgb), 0.42),
				0 0 0 15rpx rgba(var(--th-accent-rgb), 0.08),
				inset 0 2rpx 0 rgba(var(--th-ink-rgb), 0.24);
		}
	}

	@keyframes featuredOrbit {
		to {
			transform: rotate(360deg);
		}
	}

	@media screen and (min-width: 99999px) {
		.bottom-nav {
			border-left: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
			border-right: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
			border-top-left-radius: 18rpx;
			border-top-right-radius: 18rpx;
		}
	}
</style>
