<template>
	<view :class="['common-page-header', { 'is-fixed': fixed }]">
		<button class="common-page-header__back" @tap="$emit('back')">
			<uni-icons type="left" :size="backIconSize" color="var(--th-home-header-text)"></uni-icons>
		</button>
		<view class="common-page-header__copy">
			<text class="common-page-header__title">{{ title }}</text>
			<text v-if="subtitle" class="common-page-header__subtitle">{{ subtitle }}</text>
		</view>
		<slot name="right"></slot>
	</view>
</template>

<script>
	export default {
		name: 'CommonPageHeader',
		props: {
			title: { type: String, default: '' },
			subtitle: { type: String, default: '' },
			fixed: { type: Boolean, default: true },
			backIconSize: { type: [Number, String], default: 18 }
		}
	}
</script>

<style scoped>
	.common-page-header {
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		height: calc(116rpx + env(safe-area-inset-top));
		margin: 0 auto;
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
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
		box-shadow: none;
	}

	.common-page-header.is-fixed {
		position: fixed;
		inset: 0 0 auto;
	}

	.common-page-header__back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		padding: 0;
		border: 1rpx solid rgba(var(--th-home-header-ink-rgb), 0.42);
		border-radius: 50%;
		background: rgba(var(--th-home-header-ink-rgb), 0.1);
	}

	.common-page-header__back::after {
		border: 0;
	}

	.common-page-header__copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.common-page-header__title,
	.common-page-header__subtitle {
		display: block;
		overflow: hidden;
		color: var(--th-home-header-text);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* 行高必须给足降部空间:文本带 overflow:hidden,1.1/1.2 会把 g/j/p 的下缘裁掉 */
	.common-page-header__title {
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.25;
	}

	.common-page-header__subtitle {
		color: rgba(var(--th-home-header-ink-rgb), 0.82);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.35;
	}
</style>
