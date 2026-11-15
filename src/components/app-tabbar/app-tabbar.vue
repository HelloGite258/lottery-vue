<template>
	<view class="bottom-nav">
		<view
			v-for="item in items"
			:key="item.key"
			:class="['nav-item', { active: item.key === activeKey, featured: item.featured }]"
			role="button"
			:aria-label="item.labelKey ? $t(item.labelKey) : item.label"
			:aria-current="item.key === activeKey ? 'page' : undefined"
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
	import { requireLoginForTab } from '@/utils/auth-gate.js'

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
				// 未登录点「代理」：不切页、底栏高亮也不动，直接在当前页弹登录/注册
				if (!requireLoginForTab(item.key)) return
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
		/* 参考 test.html .bottom-tabbar：64px（100rpx @480 设计宽）+ 安全区 */
		height: calc(100rpx + env(safe-area-inset-bottom));
		margin: 0 auto;
		padding: 0;
		/* 参考新版首页：简洁黑底 + 细金顶线（替代繁复金框贴图） */
		background: linear-gradient(180deg, #100c06 0%, #1a140a 100%);
		border-top: 1rpx solid rgba(212, 175, 55, 0.55);
		box-shadow: 0 -8rpx 24rpx rgba(0, 0, 0, 0.45);
		border-top-left-radius: 18px;
		border-top-right-radius: 18px;
		overflow: visible;
	}

	/* 顶线缺口：金币骑线处把金线断开一截，避免金线压在金币上 */
	.bottom-nav::before {
		content: '';
		position: absolute;
		left: 50%;
		top: -2rpx;
		width: 120rpx;
		height: 6rpx;
		transform: translateX(-50%);
		background: #100c06;
		pointer-events: none;
	}

	.nav-item {
		position: absolute;
		top: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		/* 参考 .tab-item：在 64px 栏内垂直居中，图标 21px + 4px gap + 11px 文字 */
		justify-content: center;
		gap: 6rpx;
		width: 20%;
		height: 100%;
		box-sizing: border-box;
		padding-top: 0;
		transform: translateX(-50%);
	}

	.nav-item:nth-child(1) { left: 10%; }
	.nav-item:nth-child(2) { left: 30%; }
	.nav-item:nth-child(3) { left: 50%; }
	.nav-item:nth-child(4) { left: 70%; }
	.nav-item:nth-child(5) { left: 90%; }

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
		color: #A88B46;
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1;
		text-shadow: none;
	}

	.nav-item:not(.featured):last-child {
		border-right: 0;
	}

	.nav-item:not(.featured).active {
		color: #FFE8B2;
		font-weight: 700;
		background: transparent;
		box-shadow: none;
	}

	.nav-item .nav-icon,
	.nav-item .nav-label {
		position: relative;
		z-index: 1;
	}

	.nav-item.active::after {
		content: none;
	}

	.nav-item.featured {
		z-index: 2;
		/* 与普通项同一套垂直居中：占位块等于图标高，文字才能落在同一条基线上 */
		justify-content: center;
		gap: 6rpx;
		padding-bottom: 0;
		color: #D4AF37;
		font-size: 17rpx;
		line-height: 1;
		overflow: visible;
	}

	.featured-label-spacer {
		width: 33rpx;
		height: 33rpx;
		flex-shrink: 0;
	}

	.nav-item.featured:active .featured-icon-wrap {
		transform: translateX(-50%) translateY(4rpx) scale(0.96);
	}

	.nav-item.featured.active {
		color: #D4AF37;
	}

	.nav-item:not(.featured) .nav-icon {
		/* 参考 .tab-item svg = 21px */
		width: 33rpx;
		height: 33rpx;
		flex-shrink: 0;
	}

	.nav-item:not(.featured) .nav-icon-mask {
		background-color: #8F7638;
		-webkit-mask-size: contain;
		mask-size: contain;
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
		-webkit-mask-position: center;
		mask-position: center;
	}

	/* 选中：提亮 + 单层柔光晕（filter 只在这一处，别处不再覆盖） */
	.nav-item.active .nav-icon-mask {
		background-color: #FFE8B2;
		filter: drop-shadow(0 0 8rpx rgba(255, 232, 178, 0.45));
	}

	/* 骑线光条：选中项顶部压在金线上的一小段亮光 */
	.nav-item.active:not(.featured)::before {
		content: '';
		position: absolute;
		top: -3rpx;
		left: 50%;
		transform: translateX(-50%);
		width: 34rpx;
		height: 6rpx;
		border-radius: 3rpx;
		background: linear-gradient(90deg, rgba(212, 175, 55, 0), #FFE8B2, rgba(212, 175, 55, 0));
		box-shadow: 0 0 12rpx rgba(255, 232, 178, 0.55);
		transition: opacity 180ms ease, transform 240ms ease;
		pointer-events: none;
	}

	.featured-icon-wrap {
		position: absolute;
		left: 50%;
		/* 圆盘下沿要压在「充值」上方留出可见间隙：抬高到圆心大致齐栏顶 */
		top: -50rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 96rpx;
		height: 96rpx;
		border-radius: 50%;
		/* 深色圆盘 + 细金环：金色只留给图标本身 */
		border: 2rpx solid rgba(212, 175, 55, 0.55);
		background: radial-gradient(circle at 50% 40%, #292520 0%, #171512 58%, #0E0D0B 100%);
		box-shadow:
			0 6rpx 16rpx rgba(0, 0, 0, 0.45),
			0 0 0 5rpx rgba(212, 175, 55, 0.04),
			inset 0 1rpx 2rpx rgba(255, 240, 210, 0.16);
		transform: translateX(-50%);
		transition: transform 160ms ease, box-shadow 180ms ease, border-color 180ms ease;
	}

	.featured-icon-wrap::after {
		content: none;
	}

	.featured-icon-wrap::before {
		content: none;
	}

	/* 图标本体是透明底 SVG（金色钱包 + 加号徽章）：
	   84rpx 时绘制内容约占 96rpx 圆盘的 46%，四周留出呼吸位 */
	.featured-icon {
		position: relative;
		z-index: 1;
		width: 84rpx !important;
		height: 84rpx !important;
	}

	.nav-item.featured.active .featured-icon-wrap {
		border-color: rgba(255, 232, 178, 0.72);
		box-shadow:
			0 8rpx 20rpx rgba(0, 0, 0, 0.5),
			0 0 0 5rpx rgba(212, 175, 55, 0.08),
			0 0 18rpx rgba(255, 196, 79, 0.18),
			inset 0 1rpx 2rpx rgba(255, 240, 210, 0.2);
	}

	.nav-item.featured .nav-label {
		position: relative;
		left: auto;
		top: auto;
		margin: 0;
		color: #D4AF37;
		font-size: 17rpx;
		font-weight: 600;
		line-height: 1;
		transform: none;
	}

	.nav-label {
		display: block;
		white-space: nowrap;
	}

	/* 呼吸光晕：挂在金币之下、栏体之上（nav-item.featured 自成 stacking context，
	   z-index:-1 落在其内容之下；只动 opacity，不改 box-shadow/transform） */
	/* 圆钮不要再叠呼吸光晕：深盘 + 金环本身已经够醒目（参考稿也没有光晕） */
	.nav-item.featured::after {
		content: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.nav-item.featured::after {
			animation: none;
			opacity: 0.5;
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
