<template>
	<view v-if="noticeText" :class="['home-notice-wrap', variantClass, { 'is-beat': isBeat }]">
		<view class="notice-sound">
			<svg class="notice-svg" viewBox="0 0 1490 1024" fill="none" xmlns="http://www.w3.org/2000/svg">
				<g transform="translate(128,128) scale(0.75)">
					<path fill="currentColor" d="M821.76 10.24c-19.2-7.04-40.96-5.12-55.04 7.04l-300.8 242.56H225.92c-14.72 0-26.24 4.48-35.84 14.72-9.6 7.04-14.72 21.76-16.64 33.92v405.76c0 14.72 5.12 26.24 14.72 35.84 9.6 9.6 24.32 14.72 35.84 14.72h242.56l297.6 242.56c16.64 12.16 35.84 14.72 55.04 7.04 19.2-7.04 28.8-26.24 31.36-45.44V55.68c2.56-19.2-9.6-38.4-28.8-45.44z"/>
				</g>
				<path class="sv-w sv-w1" d="M930 367A210 210 0 0 1 930 707" stroke="currentColor" stroke-width="60" stroke-linecap="round"/>
				<path class="sv-w sv-w2" d="M1050 242A310 310 0 0 1 1050 822" stroke="currentColor" stroke-width="60" stroke-linecap="round"/>
			</svg>
		</view>
		<view class="home-notice">
			<!-- PC 与手机统一用 CSS 跑马灯常驻滚动（速度按文案宽度换算，PC 32px/s、手机 22px/s），
			     轨道里放两份相同文案，走到 -50% 即一整份，无缝衔接 -->
			<view ref="track" class="home-notice-track" :style="{ animationDuration: noticeDuration }">
				<text class="home-notice-line">{{ noticeText }}</text>
				<text class="home-notice-line">{{ noticeText }}</text>
			</view>
		</view>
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
			},
			// 首页统一下发的动效节拍：true 的那一下推进一段
			beat: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				winNoticeMessages: [],
				gameBaseSet: appStore.gameBaseSet,
				unsubscribeGameBaseSet: null,
				noticeDuration: '36s',
				copyWidth: 0
			}
		},
		computed: {
			isPc() {
				return this.variant === 'pc'
			},
			isBeat() {
				return this.isPc ? true : !!this.beat
			},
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
			this.$nextTick(this.syncNoticeMetrics)
			// 字体加载完成后宽度会变，重新按实际文案长度算一遍
			if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
				document.fonts.ready.then(() => this.syncNoticeMetrics()).catch(() => {})
			}
			if (typeof window !== 'undefined') {
				this._onResize = () => this.syncNoticeMetrics()
				window.addEventListener('resize', this._onResize)
			}
		},
		watch: {
			noticeText() {
				this.$nextTick(this.syncNoticeMetrics)
			},
		},
		beforeDestroy() {
			this.stopGameBaseSetSubscription()
			this.unbindResize()
		},
		beforeUnmount() {
			this.stopGameBaseSetSubscription()
			this.unbindResize()
		},
		methods: {
			unbindResize() {
				if (this._onResize && typeof window !== 'undefined') window.removeEventListener('resize', this._onResize)
				this._onResize = null
			},
			// 量出一份文案的宽度（轨道里放了两份相同文案）：
			// PC 用它算跑马灯速度，手机用它算每次推进多少像素
			syncNoticeMetrics() {
				const ref = this.$refs.track
				const node = ref && (ref.$el || ref)
				if (!node || !node.scrollWidth) return
				const copyWidth = node.scrollWidth / 2
				if (!copyWidth) return
				this.copyWidth = copyWidth
				// 跑马灯速度按「每秒多少像素」算，而不是写死时长：
				// 文案长的语种（中文 120+ 字）原来 36s 走完 1457px ≈ 40px/s，肉眼跟不上，
				// 这里压到 22px/s（PC 32px/s），文案变长/变短速度都保持一致。
				const speed = this.isPc ? 32 : 22
				const seconds = Math.min(150, Math.max(18, copyWidth / speed))
				this.noticeDuration = `${seconds.toFixed(1)}s`
			},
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

	/* 声波只跟着节拍闪：静止期两条弧线停在半透明状态，不再每帧重绘 */
	.sv-w {
		opacity: 0.45;
	}

	.home-notice-wrap.is-pc .sv-w1,
	.is-beat .sv-w1 {
		animation: svWavePulse 0.5s ease-in-out 0s 2 both;
	}

	.home-notice-wrap.is-pc .sv-w2,
	.is-beat .sv-w2 {
		animation: svWavePulse 0.5s ease-in-out 0.18s 2 both;
	}

	@keyframes svWavePulse {
		0%, 100% { opacity: 0.45; }
		50% { opacity: 1; }
	}

	.home-notice {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		background: transparent !important;
	}

	.home-notice-track {
		display: inline-flex;
		align-items: center;
		width: max-content;
		animation: homeNoticeMarquee linear infinite;
		will-change: transform;
	}

	.home-notice-line {
		flex-shrink: 0;
		padding-right: 48px;
		color: #E1C8A3;
		font-size: 12px;
		font-weight: 600;
		line-height: 64rpx;
		white-space: nowrap;
		background: transparent;
	}

	.home-notice-wrap.is-pc .home-notice-line {
		line-height: 38px;
		font-size: 13px;
	}

	@keyframes homeNoticeMarquee {
		from { transform: translateX(0); }
		to { transform: translateX(-50%); }
	}
</style>

<style>
	/* PC 首页浅色主题：中奖公告栏白色背景 */
	html[data-theme='light'] .pc-page .home-notice-wrap.is-pc {
		background: #ffffff !important;
	}
</style>
