<template>
	<view v-if="noticeText" :class="['home-notice-wrap', variantClass]">
		<view class="notice-sound">
			<svg class="notice-svg" viewBox="0 0 1490 1024" fill="none" xmlns="http://www.w3.org/2000/svg">
				<g transform="translate(128,128) scale(0.75)">
					<path fill="currentColor" d="M821.76 10.24c-19.2-7.04-40.96-5.12-55.04 7.04l-300.8 242.56H225.92c-14.72 0-26.24 4.48-35.84 14.72-9.6 7.04-14.72 21.76-16.64 33.92v405.76c0 14.72 5.12 26.24 14.72 35.84 9.6 9.6 24.32 14.72 35.84 14.72h242.56l297.6 242.56c16.64 12.16 35.84 14.72 55.04 7.04 19.2-7.04 28.8-26.24 31.36-45.44V55.68c2.56-19.2-9.6-38.4-28.8-45.44z"/>
				</g>
				<path class="sv-w sv-w1" d="M930 367A210 210 0 0 1 930 707" stroke="currentColor" stroke-width="60" stroke-linecap="round"/>
				<path class="sv-w sv-w2" d="M1050 242A310 310 0 0 1 1050 822" stroke="currentColor" stroke-width="60" stroke-linecap="round"/>
			</svg>
		</view>
		<uni-notice-bar
			class="home-notice"
			scrollable
			single
			:text="noticeText"
		></uni-notice-bar>
	</view>
</template>

<script>
	import { appStore, subscribeGameBaseSet } from '@/store/app-store.js'
	import { buildPcHomeNoticeText, buildPcWinNoticeMessages } from '@/utils/pc-home-win-notice.js'

	export default {
		name: 'HomeNoticeBar',
		props: {
			variant: {
				type: String,
				default: 'mobile'
			}
		},
		data() {
			return {
				winNoticeMessages: [],
				gameBaseSet: appStore.gameBaseSet,
				unsubscribeGameBaseSet: null
			}
		},
		computed: {
			variantClass() {
				return this.variant === 'pc' ? 'is-pc' : 'is-mobile'
			},
			noticeText() {
				void this.__localeVersion
				if (this.variant !== 'pc') return this.$t('home.lobby.noticeBroadcast')
				const baseText = this.gameBaseSet && this.gameBaseSet.base && this.gameBaseSet.base.scroll_text
				return buildPcHomeNoticeText({
					winNoticeMessages: this.winNoticeMessages,
					scrollText: baseText
				})
			}
		},
		mounted() {
			this.startGameBaseSetSubscription()
			this.initWinNoticeMessages()
		},
		beforeDestroy() {
			this.stopGameBaseSetSubscription()
		},
		beforeUnmount() {
			this.stopGameBaseSetSubscription()
		},
		methods: {
			startGameBaseSetSubscription() {
				this.stopGameBaseSetSubscription()
				this.unsubscribeGameBaseSet = subscribeGameBaseSet((data) => {
					this.gameBaseSet = data || {}
				})
			},
			stopGameBaseSetSubscription() {
				if (typeof this.unsubscribeGameBaseSet === 'function') {
					this.unsubscribeGameBaseSet()
					this.unsubscribeGameBaseSet = null
				}
			},
			initWinNoticeMessages() {
				const locale = typeof this.$getLocale === 'function' ? this.$getLocale() : 'es-MX'
				this.winNoticeMessages = buildPcWinNoticeMessages(this.$t.bind(this), locale)
			}
		}
	}
</script>

<style scoped>
	.home-notice-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin: 10px 0 14rpx;
		padding: 0 14rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 12rpx;
		background: rgba(var(--th-dk-07131e-rgb), 0.86) !important;
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.05);
		overflow: hidden;
	}

	.home-notice-wrap.is-pc {
		gap: 10px;
		margin: 0 0 16px;
		padding: 0 14px;
		border: 1px solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 10px;
		box-shadow: inset 0 1px 0 rgba(var(--th-ink-rgb), 0.05);
	}

	.notice-sound {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 56rpx;
		height: 44rpx;
		border-radius: 10rpx;
		color: #10d65e;
	}

	.home-notice-wrap.is-pc .notice-sound {
		width: 34px;
		height: 28px;
		border-radius: 8px;
		color: var(--th-icon-primary);
	}

	.notice-svg {
		display: block;
		width: 54rpx;
		height: 40rpx;
	}

	.home-notice-wrap.is-pc .notice-svg {
		width: 32px;
		height: 24px;
	}

	.sv-w1 { animation: svWavePulse 0.8s ease-in-out 0s infinite both; }
	.sv-w2 { animation: svWavePulse 0.8s ease-in-out 0.2s infinite both; }

	@keyframes svWavePulse {
		0%, 100% { opacity: 0; }
		50% { opacity: 1; }
	}

	.home-notice {
		flex: 1;
		min-width: 0;
		margin: 0;
		background: transparent !important;
		padding-left: 0 !important;
	}

	.home-notice ::v-deep .uni-noticebar,
	.home-notice ::v-deep .uni-noticebar__content {
		background: transparent !important;
	}

	.home-notice ::v-deep .uni-noticebar {
		margin: 0 !important;
		padding: 0 !important;
		height: 64rpx;
		border-radius: 12rpx;
	}

	.home-notice-wrap.is-pc .home-notice ::v-deep .uni-noticebar {
		height: 38px;
		border-radius: 8px;
	}

	.home-notice ::v-deep .uni-noticebar__content-text,
	.home-notice ::v-deep .uni-noticebar__content-wrapper {
		color: rgba(var(--th-tx-rgb), 0.92) !important;
		font-size: 22rpx;
		font-weight: 700;
	}

	.home-notice-wrap.is-pc .home-notice ::v-deep .uni-noticebar__content-text,
	.home-notice-wrap.is-pc .home-notice ::v-deep .uni-noticebar__content-wrapper {
		font-size: 13px;
	}
</style>

<style>
	/* PC 首页浅色主题：中奖公告栏白色背景 */
	html[data-theme='light'] .pc-page .home-notice-wrap.is-pc {
		background: #ffffff !important;
	}
</style>
