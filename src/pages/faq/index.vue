<template>
	<view class="faq-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('home.faqTitle') }}</text>
				<text class="header-desc">{{ $t('account.faqDesc') }}</text>
			</view>
		</view>

		<view class="faq-shell">
			<view class="faq-card">
				<view
					v-for="item in faqContent.items"
					:key="item.key"
					:class="['faq-row', { 'is-open': activeKey === item.key }]"
					@tap="toggleFaq(item.key)"
				>
					<view class="faq-top">
						<view class="faq-icon">?</view>
						<text class="faq-question">{{ item.question }}</text>
						<view class="faq-toggle" aria-hidden="true">
							<text class="faq-toggle-line"></text>
							<text class="faq-toggle-line vertical"></text>
						</view>
					</view>
					<view :class="['faq-answer-wrap', { 'is-open': activeKey === item.key }]">
						<rich-text class="faq-answer" :nodes="item.answerHtml || emptyAnswerText"></rich-text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import { getFaqPageContent } from '@/mock/faq-page.js'
	import { getLocale, onLocaleChange } from '@/i18n/index.js'

	export default {
		data() {
			return {
				activeKey: '',
				currentLocale: getLocale(),
				offLocaleChange: null
			}
		},
		computed: {
			faqContent() {
				return getFaqPageContent(this.currentLocale, siteConfig.name)
			},
			emptyAnswerText() {
				if (this.currentLocale === 'es-MX') return 'Respuesta pendiente.'
				if (this.currentLocale === 'en-US') return 'Answer pending.'
				return this.$t('common.empty')
			}
		},
		created() {
			this.openFirstFaq()
			this.offLocaleChange = onLocaleChange((locale) => {
				this.currentLocale = locale
				this.$nextTick(() => {
					this.openFirstFaq()
				})
			})
		},
		beforeDestroy() {
			this.removeLocaleListener()
		},
		beforeUnmount() {
			this.removeLocaleListener()
		},
		methods: {
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					uni.reLaunch({ url: '/home' })
				}
			},
			openFirstFaq() {
				const firstItem = this.faqContent.items[0]
				this.activeKey = firstItem ? firstItem.key : ''
			},
			removeLocaleListener() {
				if (this.offLocaleChange) {
					this.offLocaleChange()
					this.offLocaleChange = null
				}
			},
			toggleFaq(key) {
				this.activeKey = this.activeKey === key ? '' : key
			}
		}
	}
</script>

<style>
	page {
		background: #0a0a0a;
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

	.faq-page {
		position: relative;
		height: 100%;
		min-height: 100%;
		background: #0a0a0a;
		color: #f6d98a;
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		background-color: #0a0a0a;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%);
		pointer-events: none;
	}

	.page-header {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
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
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.96), rgba(var(--th-bg-rgb), 0));
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.header-title {
		color: #f6d98a;
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.header-desc {
		color: rgba(246, 217, 138, 0.72);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.faq-shell {
		position: absolute;
		z-index: 1;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		box-sizing: border-box;
		max-width: 760rpx;
		margin: 0 auto;
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx calc(72rpx + env(safe-area-inset-bottom));
	}

	.faq-card {
		box-sizing: border-box;
		padding: 28rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 16rpx;
		background: rgba(18, 14, 8, 0.96);
		box-shadow: none;
	}

	.faq-row {
		padding: 24rpx 0;
		border-bottom: 1rpx solid rgba(212, 175, 55, 0.16);
	}

	.faq-row:first-child {
		padding-top: 0;
	}

	.faq-row:last-child {
		padding-bottom: 0;
		border-bottom: 0;
	}

	.faq-top {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.faq-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 44rpx;
		height: 44rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.7);
		border-radius: 50%;
		background: rgba(212, 175, 55, 0.14);
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 900;
	}

	.faq-question {
		flex: 1;
		min-width: 0;
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1.4;
	}

	.faq-toggle {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 42rpx;
		height: 42rpx;
		border-radius: 50%;
		background: rgba(212, 175, 55, 0.1);
		color: #f6d98a;
		transition: background-color 220ms ease;
	}

	.faq-row.is-open .faq-toggle {
		background: rgba(212, 175, 55, 0.18);
	}

	.faq-toggle-line {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 18rpx;
		height: 3rpx;
		border-radius: 999rpx;
		background: currentColor;
		transform: translate(-50%, -50%);
		transition: opacity 180ms ease, transform 220ms ease;
	}

	.faq-toggle-line.vertical {
		transform: translate(-50%, -50%) rotate(90deg);
	}

	.faq-row.is-open .faq-toggle-line.vertical {
		opacity: 0;
		transform: translate(-50%, -50%) rotate(90deg) scaleX(0.2);
	}

	.faq-answer-wrap {
		max-height: 0;
		overflow: hidden;
		opacity: 0;
		transform: translateY(-8rpx);
		transition: max-height 280ms ease, opacity 220ms ease, transform 260ms ease;
	}

	.faq-answer-wrap.is-open {
		max-height: 2200rpx;
		opacity: 1;
		transform: translateY(0);
	}

	.faq-answer {
		display: block;
		margin: 18rpx 0 0 60rpx;
		color: rgba(255, 255, 255, 0.82);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.65;
	}

	.faq-answer :deep(b) {
		font-weight: 800;
	}

	.faq-answer :deep(li) {
		display: list-item;
		margin-left: 1.2em;
	}
</style>
