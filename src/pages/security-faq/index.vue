<template>
	<view class="faq-page security-faq-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ pageContent.title }}</text>
				<text class="header-desc">{{ pageContent.desc }}</text>
			</view>
		</view>

		<view class="faq-shell">
			<view class="faq-card">
				<view
					v-for="item in pageContent.items"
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
						<rich-text class="faq-answer" :nodes="item.answerHtml"></rich-text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getLocale, onLocaleChange } from '@/i18n/index.js'
	import { getSecurityFaqContent } from '@/mock/security-faq-page.js'

	export default {
		data() {
			return {
				activeKey: '',
				currentLocale: getLocale(),
				offLocaleChange: null
			}
		},
		computed: {
			pageContent() {
				return getSecurityFaqContent(this.currentLocale)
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
					uni.reLaunch({ url: '/security' })
				}
			},
			openFirstFaq() {
				const firstItem = this.pageContent.items[0]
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
		background: transparent;
	}

	html .security-faq-page.security-faq-page,
	html .security-faq-page.security-faq-page .page-bg,
	html[data-theme='light'] .security-faq-page.security-faq-page,
	html[data-theme='light'] .security-faq-page.security-faq-page .page-bg {
		background-color: #0a0a0a !important;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%) !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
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
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: transparent;
		color: var(--th-tx-strong);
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
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		pointer-events: none;
	}

	.page-header {
		position: fixed;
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
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.header-desc {
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.faq-shell {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		width: 100%;
		max-width: 760rpx;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx calc(72rpx + env(safe-area-inset-bottom));
	}

	.faq-card {
		box-sizing: border-box;
		padding: 28rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		border-radius: 16rpx;
		background:
			linear-gradient(90deg, rgba(var(--th-accent-rgb), 0.07), transparent 42%),
			linear-gradient(145deg, rgba(var(--th-dk-0c1927-rgb), 0.95), rgba(var(--th-dk-050f18-rgb), 0.96));
		box-shadow: 0 18rpx 44rpx rgba(var(--th-shadow-rgb), 0.22);
	}

	.faq-row {
		padding: 24rpx 0;
		border-bottom: 1rpx solid rgba(var(--th-accent-rgb), 0.08);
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
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.32);
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent);
		font-size: 24rpx;
		font-weight: 900;
	}

	.faq-question {
		flex: 1;
		min-width: 0;
		color: rgba(var(--th-tx-bright-rgb), 0.94);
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
		background: rgba(var(--th-ink-rgb), 0.06);
		color: var(--th-accent);
		transition: background-color 220ms ease;
	}

	.faq-row.is-open .faq-toggle {
		background: rgba(var(--th-accent-rgb), 0.12);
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
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.65;
	}
</style>
