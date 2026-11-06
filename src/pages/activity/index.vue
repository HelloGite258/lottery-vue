<template>
	<view :class="['activity-page', { 'is-vip-active': activeTab === 1 }]">
		<view class="page-bg"></view>

		<!-- ── Tab 切换器 ── -->
		<view class="tabs-bar">
			<view class="tabs-inner">
				<!-- 滑动金色胶囊指示器 -->
				<view :class="['tab-indicator', activeTab === 1 && 'tab-indicator-slide']"></view>
				<view class="tab-btn" @tap="switchTab(0)">
					<text :class="['tab-text', activeTab === 0 && 'tab-text-on']">{{ $t('promotions.tabs.promotions') }}</text>
				</view>
				<view class="tab-btn" @tap="switchTab(1)">
					<text :class="['tab-text', activeTab === 1 && 'tab-text-on']">{{ $t('promotions.tabs.vip') }}</text>
				</view>
			</view>
		</view>

		<!-- ── Tab 内容（CSS transform 左右滑动）── -->
		<view class="tab-panels app-tab-transition-surface">
			<!-- 活动面板：active → 居中，否则 → 滑到左侧 -->
			<view :class="['tab-panel', activeTab === 0 ? 'panel-center' : 'panel-left']">
				<view class="panel-content">
					<tab-promotions class="panel-page" :active="activeTab === 0" embedded ref="promoTab" />
				</view>
			</view>
			<!-- VIP 面板：active → 居中，否则 → 等待右侧 -->
			<view :class="['tab-panel', activeTab === 1 ? 'panel-center' : 'panel-right']">
				<view class="panel-content">
					<tab-vip class="panel-page" :active="activeTab === 1" embedded ref="vipTab" />
				</view>
			</view>
		</view>

		<app-tabbar v-if="!embedded" :items="navItems" current="promotions" />
	</view>
</template>

<script>
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import TabPromotions from '@/pages/promotions/index.vue'
	import TabVip from '@/pages/vip/index.vue'
	import { homeMock } from '@/mock/home.js'

	export default {
		name: 'ActivityPage',
		components: { AppTabbar, TabPromotions, TabVip },
		props: {
			embedded: {
				type: Boolean,
				default: false
			},
			activityTab: {
				type: [Number, String],
				default: ''
			}
		},
		watch: {
			activityTab: {
				immediate: true,
				handler(value) {
					if (value === '' || value == null) return
					const next = Number(value)
					if (!Number.isFinite(next)) return
					this.activeTab = next
				}
			}
		},
		data() {
			return {
				navItems: homeMock.navItems,
				activeTab: 0
			}
		},
		onLoad(options) {
			// 支持通过 ?tab=1 直接打开 VIP tab
			if (options && options.tab) {
				this.activeTab = Number(options.tab) || 0
			}
		},
		methods: {
			switchTab(index) {
				this.activeTab = index
			}
		}
	}
</script>

<style>
	page { background: var(--th-bg); }
</style>

<style scoped>
	/* ─── 页面容器：flex 列布局，撑满视口 ── */
	.activity-page {
		position: relative;
		height: 100%;
		min-height: 0;
		box-sizing: border-box;
		padding-top: calc(env(safe-area-inset-top) + 10px);
		background: #0a0a0a;
		color: var(--th-tx-strong);
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background-color: #0a0a0a;
		/* 与首页 .lobby-page .content-scroll 同款金箔纹理 + 压黑渐变，
		   保证 tabbar 后面透出的是纹理而不是死黑 */
		background-image:
			linear-gradient(
				180deg,
				rgba(5, 5, 4, 0.18) 0%,
				rgba(5, 5, 4, 0.3) 50%,
				rgba(5, 5, 4, 0.42) 100%
			),
			url('/static/beijn/mxg.png');
		background-repeat: no-repeat;
		background-position: center top;
		background-size: 100% auto;
		pointer-events: none;
	}

	/* ─── Tab 切换器（自然布局，不 fixed）── */
	.tabs-bar {
		flex-shrink: 0;
		padding: 10rpx 36rpx 12rpx;
		background: transparent;
		backdrop-filter: none;
		border-bottom: 0;
		z-index: 2;
	}

	.tabs-inner {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 5rpx;
		padding: 8rpx 12rpx;
		border: 0 !important;
		border-radius: 0 !important;
		overflow: hidden;
		background-color: transparent !important;
		background-image: url('/static/beijn/hengfu.webp') !important;
		background-repeat: no-repeat !important;
		background-position: center !important;
		background-size: 100% 100% !important;
	}

	.tab-indicator {
		position: absolute;
		top: 20%;
		bottom: 20%;
		left: 6%;
		width: calc(44% - 8rpx);
		border-radius: 999rpx;
		background:
			linear-gradient(
				180deg,
				rgba(255, 255, 255, 0.32) 0%,
				rgba(255, 255, 255, 0.08) 45%,
				rgba(255, 255, 255, 0) 55%
			),
			linear-gradient(
				105deg,
				var(--th-vip-tab-gold-deep) 0%,
				var(--th-vip-tab-gold) 25%,
				var(--th-vip-tab-gold-soft) 50%,
				var(--th-vip-tab-gold) 75%,
				var(--th-vip-tab-gold-deep) 100%
			);
		box-shadow:
			inset 0 1rpx 0 rgba(255, 255, 255, 0.45),
			0 3rpx 8rpx rgba(151, 105, 25, 0.18);
		transition: transform 280ms cubic-bezier(0.4, 0, 0.2, 1);
		will-change: transform;
		pointer-events: none;
		z-index: 0;
	}

	.tab-indicator-slide {
		transform: translateX(calc(100% + 16rpx));
	}

	.tab-btn {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 72rpx;
		border-radius: 0;
	}

	.tab-text {
		color: rgba(255, 255, 255, 0.72);
		font-size: 24rpx;
		font-weight: 900;
		transition: color 220ms;
	}

	.tab-text-on {
		color: #24180a;
	}

	/* ─── Tab 内容面板区域 ── */
	.tab-panels {
		/* 铺满剩余高度直到视口底：内容延伸到固定 tabbar 后面透出（与首页/我的一致） */
		flex: 1 1 auto;
		position: relative;
		height: auto;
		min-height: 360rpx;
		overflow: hidden;
		z-index: 1;
	}

	/* 所有面板共享：绝对覆盖 + 滑动过渡 */
	.tab-panel {
		position: absolute;
		inset: 0;
		overflow: hidden;
		transition: transform 280ms cubic-bezier(0.4, 0, 0.2, 1);
		will-change: transform;
	}

	.panel-content {
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.panel-page {
		display: block;
		height: 100%;
		min-height: 0;
	}

	/* 面板延伸到 tabbar 后面后，内嵌页滚动容器必须按面板实际高度算：
	   VIP 页写死 height: var(--real-vh)（整视口），会比面板高出一截，
	   滚到底时底部留白被面板 overflow 裁掉，末行（如 VIP15）卡在导航栏后面出不来 */
	.tab-panels :deep(.content-scroll) {
		height: 100%;
	}

	/* 居中（当前激活） */
	.panel-center {
		transform: translateX(0);
		pointer-events: auto;
	}

	/* 滑到左侧屏幕外（活动面板非激活时） */
	.panel-left {
		transform: translateX(-100%);
		pointer-events: none;
	}

	/* 等待右侧屏幕外（VIP 面板非激活时） */
	.panel-right {
		transform: translateX(100%);
		pointer-events: none;
	}
</style>
