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
			<!-- 客服 tab 的未读小红点：玩家离开会话后客服回消息时亮起 -->
			<view v-if="showBadge(item)" class="nav-badge" aria-hidden="true"></view>
		</view>
	</view>
</template>

<script>
	import { getAppActiveTab, navigateAppTab, saveAppActiveTab } from '@/utils/tab-navigation.js'
	import { requireLoginForTab } from '@/utils/auth-gate.js'
	import { bindCustomerChatUnread } from '@/utils/customer-chat.js'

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
				activeKey: this.current || getAppActiveTab('home'),
				customerChatUnread: false,
				offChatUnread: null
			}
		},
		mounted() {
			// 底栏常驻，客服未读在这里统一订阅一次
			this.offChatUnread = bindCustomerChatUnread((unread) => { this.customerChatUnread = unread })
		},
		beforeUnmount() {
			if (this.offChatUnread) this.offChatUnread()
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
			showBadge(item) {
				// 玩家正停在这个 tab 上时不亮：他已经在看这一屏了
				if (!item || item.key !== 'support') return false
				if (item.key === this.activeKey) return false
				return !!this.customerChatUnread
			},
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
		background: linear-gradient(180deg, #080A0E 0%, #0D1117 100%);
		border-top: 1rpx solid rgba(63, 145, 204, 0.55);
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
		background: #080A0E;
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
		color: #4B7EA3;
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1;
		text-shadow: none;
	}

	.nav-item:not(.featured):last-child {
		border-right: 0;
	}

	.nav-item:not(.featured).active {
		color: #A7EFFD;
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
		color: #3F91CC;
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
		color: #3F91CC;
	}

	.nav-item:not(.featured) .nav-icon {
		/* 参考 .tab-item svg = 21px */
		width: 33rpx;
		height: 33rpx;
		flex-shrink: 0;
	}

	.nav-item:not(.featured) .nav-icon-mask {
		background-color: #3C6A8B;
		-webkit-mask-size: contain;
		mask-size: contain;
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
		-webkit-mask-position: center;
		mask-position: center;
	}

	/* 选中：提亮 + 单层柔光晕（filter 只在这一处，别处不再覆盖） */
	.nav-item.active .nav-icon-mask {
		background-color: #A7EFFD;
		filter: drop-shadow(0 0 8rpx rgba(167, 239, 253, 0.45));
	}

	/* 客服未读小红点：贴在图标右上角，不挤动图标与文字 */
	.nav-badge {
		position: absolute;
		top: 22rpx;
		left: 50%;
		width: 12rpx;
		height: 12rpx;
		margin-left: 8rpx;
		border: 3rpx solid #0B0F14;
		border-radius: 50%;
		background: #ff284f;
		box-shadow: 0 0 8rpx rgba(255, 40, 79, 0.55);
		pointer-events: none;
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
		background: linear-gradient(90deg, rgba(63, 145, 204, 0), #A7EFFD, rgba(63, 145, 204, 0));
		box-shadow: 0 0 12rpx rgba(167, 239, 253, 0.55);
		transition: opacity 180ms ease, transform 240ms ease;
		pointer-events: none;
	}

	/* 中央圆钮：完全对齐 test.html 的 .center-disc
	   —— 54px 圆盘、1px 浅香槟金实线、两层阴影（外投影 + 内高光），
	   不用 rpx 是为了避开亚像素：390 宽下 2rpx≈1.04px、96rpx≈49.9px，
	   圆环会落在半像素上，渲染出来是有毛边的土黄色双圈。
	   px 下 1px 在 DPR2/3 都是整数物理像素，边缘干净锐利。 */
	.featured-icon-wrap {
		position: absolute;
		left: 50%;
		/* 保持圆心仍压在栏顶线上：54px 圆 → top = -1 - 27 = -28px */
		top: -28px;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 54px;
		height: 54px;
		border-radius: 50%;
		border: 1px solid rgba(151, 207, 218, 0.45);
		background: radial-gradient(120% 120% at 30% 20%, #28292B 0%, #121214 100%);
		box-shadow:
			0 6px 16px rgba(0, 0, 0, 0.85),
			inset 0 1px 2px rgba(198, 244, 254, 0.25);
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

	/* 选中态只把描边提亮一档，不追加外扩光环：多叠一层就会重新出现毛边 */
	.nav-item.featured.active .featured-icon-wrap {
		border-color: rgba(151, 207, 218, 0.72);
		box-shadow:
			0 6px 16px rgba(0, 0, 0, 0.85),
			inset 0 1px 2px rgba(198, 244, 254, 0.32);
	}

	.nav-item.featured .nav-label {
		position: relative;
		left: auto;
		top: auto;
		margin: 0;
		color: #3F91CC;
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
