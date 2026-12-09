<template>
	<view :class="['records-page bet-records-page', { 'is-embedded': embedded }]">
		<view class="page-bg"></view>

		<!-- 内嵌模式（solo 页右侧抽屉等）：宿主自带标题/关闭，不渲染整页大头部 -->
		<view v-if="!embedded" class="rec-header">
			<button class="rec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#8DAEC5"></uni-icons>
			</button>
			<view class="rec-copy">
				<text class="rec-title">{{ $t('account.betRecords') }}</text>
				<text class="rec-sub">{{ $t('betRecordsPage.desc') }}</text>
			</view>
		</view>

		<!-- 投注记录只保留「其他」（老虎机 / 转盘类注单） -->
		<slot-bet-records class="kind-pane" />
	</view>
</template>

<script>
	import SlotBetRecords from './slot-records.vue'
	import { reLaunchWithProgress } from '@/utils/route-progress.js'

	export default {
		name: 'BetRecordsPage',
		components: {
			SlotBetRecords
		},
		props: {
			// 内嵌为普通组件（solo 页右侧抽屉等）：隐藏整页头部、尺寸随宿主容器
			embedded: {
				type: Boolean,
				default: false
			}
		},
		methods: {
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/account' })
				}
			}
		}
	}
</script>

<style>
	page {
		background: transparent;
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	.records-page {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100vh;
		height: var(--real-vh, 100lvh);
		min-height: 0;
		background: transparent;
		color: #ffffff;
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: transparent;
		pointer-events: none;
	}

	.rec-header {
		position: relative;
		z-index: 12;
		display: flex;
		align-items: center;
		flex-shrink: 0;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		height: calc(58px + env(safe-area-inset-top));
		padding: env(safe-area-inset-top) 16px 0;
		border-bottom: 1px solid rgba(120, 171, 207, 0.12);
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(120, 171, 207, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #141516 0%, #0B0B0D 100%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
	}

	.rec-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		width: 28px;
		height: 28px;
		padding: 4px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: #8DAEC5;
	}

	.rec-back:active {
		background: rgba(255, 255, 255, 0.06);
	}

	.rec-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.rec-title {
		display: block;
		color: #B4D6DD;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.rec-sub {
		display: block;
		overflow: hidden;
		color: #76828B;
		font-size: 11px;
		font-weight: 500;
		line-height: 1.2;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.kind-pane {
		position: relative;
		z-index: 1;
		flex: 1 1 auto;
		min-height: 0;
		height: auto !important;
		overflow-x: hidden;
		overflow-y: auto;
	}

	/* 内嵌模式：尺寸随宿主容器，大头部已隐藏，page-bg 不能再 fixed 满屏（会盖到宿主页面） */
	.records-page.is-embedded {
		min-height: 100%;
		height: 100%;
	}

	.records-page.is-embedded .page-bg {
		position: absolute;
	}
</style>
