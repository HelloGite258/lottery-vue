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
		padding-top: 0;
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
		background-color: #09090B;
		/* 参考 huodong.html .app-shell：顶部香槟光晕 + 纵向深黑渐变，不再铺 mxg 位图 */
		background-image:
			radial-gradient(circle at 50% 0%, rgba(212, 180, 117, 0.12) 0%, transparent 45%),
			linear-gradient(180deg, #151518 0%, #09090B 35%);
		pointer-events: none;
	}

	/* ─── 顶部吸顶：磨砂条 + 金色分段（参考 huodong.html .sticky-top / .main-segment）── */
	.tabs-bar {
		flex-shrink: 0;
		box-sizing: border-box;
		padding: calc(env(safe-area-inset-top) + 10px) 16px 10px;
		background: rgba(16, 16, 19, 0.86);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		border-bottom: 1px solid rgba(255, 255, 255, 0.07);
		z-index: 12;
	}

	.tabs-inner {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0;
		padding: 3px;
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 12px;
		overflow: hidden;
		background-color: #0D0D0F !important;
		background-image: none !important;
	}

	.tab-indicator {
		position: absolute;
		top: 3px;
		bottom: 3px;
		left: 3px;
		width: calc(50% - 3px);
		border-radius: 9px;
		background: linear-gradient(180deg, #E8D1A3 0%, #C7A76B 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.55),
			0 3px 10px rgba(0, 0, 0, 0.4);
		transition: transform 280ms cubic-bezier(0.4, 0, 0.2, 1);
		pointer-events: none;
		z-index: 0;
	}

	.tab-indicator-slide {
		transform: translateX(100%);
	}

	.tab-btn {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 36px;
		border-radius: 9px;
	}

	.tab-text {
		color: #8E8E93;
		font-size: 14px;
		font-weight: 700;
		transition: color 220ms;
	}

	.tab-text-on {
		color: #16130D;
		font-weight: 800;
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
