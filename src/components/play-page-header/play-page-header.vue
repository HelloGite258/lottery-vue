<!--
	玩法页固定头部(从 mobileBetStep2 的 manual-header 抽出,两边共用防止样式漂移):
	左返回圆钮 · 中标题/副标题(支持倒计时警示态) · 右「我的注单」入口(可用具名插槽覆盖)。
	fixed 定位,高度 = safe-area + 18rpx + 68rpx + 14rpx = 100rpx + 安全区,页面内容需自行让位。
-->
<template>
	<view class="play-page-header">
		<view class="header-row">
			<!-- 独立落地页(solo)无处可返回:整钮去掉,标题贴左自然排,不留空占位 -->
			<view v-if="!noBack" class="back-btn" @tap="$emit('back')">
				<uni-icons type="left" size="18" color="#f6d98a"></uni-icons>
			</view>
			<view class="game-title-block">
				<view class="game-title-row">
					<text :class="['game-name', { 'game-name--countdown': countdown, 'game-name--urgent': urgent }]">{{ title }}</text>
				</view>
				<text :class="['game-schedule', { 'game-schedule--warning': warning, 'game-schedule--closed': closed }]">{{ subtitle }}</text>
			</view>
			<!-- 看开奖历史：独立历史页入口（TRIS / CHISPAZO 玩法页共用） -->
			<view v-if="showHistory" class="header-history-btn" @tap="$emit('history')">
				<svg-icon name="history" :size="26" color="#f6d98a" />
				<text class="header-record-text">{{ historyLabel }}</text>
			</view>
			<slot name="right">
				<view v-if="!noRecords" class="header-record-btn" @tap="$emit('records')">
					<uni-icons type="calendar" size="15" color="#f6d98a"></uni-icons>
					<text class="header-record-text">{{ recordLabel }}</text>
				</view>
			</slot>
		</view>
	</view>
</template>

<script>
	export default {
		name: 'PlayPageHeader',
		props: {
			title: { type: String, default: '' },
			subtitle: { type: String, default: '' },
			/** 标题进入倒计时展示态(step2 封盘倒计时用) */
			countdown: { type: Boolean, default: false },
			/** 倒计时进入紧急态(红色脉冲) */
			urgent: { type: Boolean, default: false },
			/** 副标题警示态 */
			warning: { type: Boolean, default: false },
			/** 副标题封盘态 */
			closed: { type: Boolean, default: false },
			/** 右侧按钮文案,默认「我的注单」 */
			recordText: { type: String, default: '' },
			/** 显示右侧「看开奖历史」钮(玩法页用,点击 emit history) */
			showHistory: { type: Boolean, default: false },
			/** 「看开奖历史」按钮文案,默认走 bet.drawHistory */
			historyText: { type: String, default: '' },
			/** 隐藏左侧返回钮(独立落地页 solo 用) */
			noBack: { type: Boolean, default: false },
			/** 隐藏右侧「我的注单」钮(独立落地页 solo 用) */
			noRecords: { type: Boolean, default: false }
		},
		computed: {
			recordLabel() {
				return this.recordText || this.$t('bet.betRecords')
			},
			historyLabel() {
				return this.historyText || this.$t('bet.drawHistory')
			}
		}
	}
</script>

<style scoped>
	/* 布局尺寸沿用 mobileBetStep2 原 manual-header;配色走 home-header 令牌:
	   浅色主题 = 深绿横幅 + 白字(同大厅/首页头部),深色主题自动切深色 */
	.play-page-header {
		position: fixed;
		z-index: 20;
		top: 0;
		left: 0;
		right: 0;
		box-sizing: border-box;
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-radius: 0;
		border-image-source: url('/static/beijn/tanchuang.webp');
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
		overflow: visible;
		/* 不加投影:原 step2 头部就是无影的,阴影会压出一条压在期次条上的暗带 */
		padding: calc(env(safe-area-inset-top) + 18rpx) 24rpx 14rpx;
	}

	.header-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.72);
		border-radius: 50%;
		background: rgba(212, 175, 55, 0.12);
		padding: 0;
		margin: 0;
	}

	.game-title-block {
		flex: 1;
		min-width: 0;
	}

	.game-title-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
		overflow: hidden;
	}

	.game-name {
		display: block;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--th-home-header-text);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	/* 倒计时/封盘状态色:换成亮琥珀/亮红,绿底与深色底上都够醒目(原橙红系在绿底上发闷) */
	.game-name--countdown {
		color: #e0a100;
		font-size: 28rpx;
		font-weight: 950;
		letter-spacing: 1rpx;
	}

	.game-name--urgent {
		color: #ff4b7d;
		animation: countdownPulse 1s ease-in-out infinite;
	}

	.game-schedule {
		display: block;
		margin-top: 6rpx;
		color: rgba(255, 255, 255, 0.88);
		font-size: 22rpx;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.65);
	}

	.game-schedule--warning {
		color: var(--th-home-header-text);
		font-size: 18rpx;
		font-weight: 700;
	}

	.game-schedule--closed {
		color: #ff4b7d;
		font-size: 20rpx;
		font-weight: 850;
	}

	.header-record-btn,
	.header-history-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		gap: 7rpx;
		min-width: 0;
		padding: 12rpx 15rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.72);
		border-radius: 999rpx;
		background: rgba(212, 175, 55, 0.12);
	}

	/* 两个钮并排时给历史钮收一点内边距,避免中文窄屏把标题挤没 */
	.header-history-btn {
		padding: 12rpx 12rpx;
	}

	.header-record-btn:active,
	.header-history-btn:active {
		opacity: 0.72;
	}

	.header-record-text {
		color: #f6d98a;
		font-size: 22rpx;
		line-height: 1;
		white-space: nowrap;
	}

	@keyframes countdownPulse {
		0%, 100% { opacity: 1; }
		50% { opacity: 0.55; }
	}
</style>
