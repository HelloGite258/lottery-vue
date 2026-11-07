<template>
	<view v-if="visible" class="pwa-mask" @tap="dismiss">
		<view class="pwa-sheet" @tap.stop>
			<view class="pwa-close" @tap.stop="dismiss">
				<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.8)"></uni-icons>
			</view>
			<view class="pwa-sheet-body">

			<view class="pwa-head">
				<view class="pwa-icon-wrap">
					<image class="pwa-icon" :src="siteLogo" mode="aspectFit"></image>
				</view>
				<view class="pwa-head-copy">
					<text class="pwa-title">{{ copy.title }}</text>
					<text class="pwa-sub">{{ copy.subtitle }}</text>
				</view>
			</view>

			<!-- App 内置浏览器（微信/FB/TikTok 等）两端都装不了，只引导换浏览器 -->
			<view v-if="tip" class="pwa-tip">
				<uni-icons type="info" size="16" color="var(--th-gold)"></uni-icons>
				<text class="pwa-tip-text">{{ tip }}</text>
			</view>

			<!-- Safari 与 Chrome 操作路径不同，各用各的指引图；加载失败退回文字步骤 -->
			<image
				v-else-if="guideImage && !imageFailed"
				class="pwa-guide-img"
				:src="guideImage"
				mode="widthFix"
				@error="imageFailed = true"
			></image>

			<view v-else class="pwa-steps">
				<view v-for="(step, index) in steps" :key="index" class="pwa-step">
					<text class="pwa-step-num">{{ index + 1 }}</text>
					<text class="pwa-step-text">{{ step }}</text>
				</view>
			</view>

			<view v-if="mode === 'native'" class="pwa-cta" @tap.stop="installNow">
				<text>{{ copy.installNow }}</text>
			</view>
			<view v-else class="pwa-cta pwa-cta--ghost" @tap.stop="dismiss">
				<text>{{ copy.gotIt }}</text>
			</view>

			<text class="pwa-never" @tap.stop="dismiss">{{ copy.later }}</text>
			</view>
		</view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import {
		shouldShowInstallGuide,
		getInstallGuideMode,
		getInstallGuideImage,
		showNativePrompt,
		markInstallGuideDismissed
	} from '@/utils/pwa-install.js'

	// 首屏后延迟弹出：让用户先看到内容，别一进来就被弹窗挡住
	const SHOW_DELAY_MS = 12000

	export default {
		name: 'PwaInstallGuide',
		data() {
			return {
				visible: false,
				mode: 'iosSafari',
				imageFailed: false,
				showTimer: null
			}
		},
		computed: {
			siteLogo() {
				return siteConfig.logo || siteConfig.logo_icon
			},
			copy() {
				return {
					title: this.$t('home.pwaInstall.title'),
					subtitle: this.$t('home.pwaInstall.subtitle'),
					installNow: this.$t('home.pwaInstall.installNow'),
					gotIt: this.$t('home.pwaInstall.gotIt'),
					later: this.$t('home.pwaInstall.later')
				}
			},
			guideImage() {
				return getInstallGuideImage(this.mode)
			},
			tip() {
				if (this.mode === 'iosInApp') return this.$t('home.pwaInstall.openInSafari')
				if (this.mode === 'androidInApp') return this.$t('home.pwaInstall.openInBrowser')
				return ''
			},
			steps() {
				if (this.mode === 'android') {
					return [
						this.$t('home.pwaInstall.androidStep1'),
						this.$t('home.pwaInstall.androidStep2')
					]
				}
				if (this.mode === 'desktop') {
					return [
						this.$t('home.pwaInstall.desktopStep1'),
						this.$t('home.pwaInstall.desktopStep2')
					]
				}
				return [
					this.$t('home.pwaInstall.iosStep1'),
					this.$t('home.pwaInstall.iosStep2')
				]
			}
		},
		mounted() {
			// #ifdef H5
			if (!shouldShowInstallGuide()) return
			this.showTimer = setTimeout(() => {
				this.showTimer = null
				this.mode = getInstallGuideMode()
				this.imageFailed = false
				this.visible = true
			}, SHOW_DELAY_MS)
			// #endif
		},
		beforeDestroy() {
			this.clearShowTimer()
		},
		beforeUnmount() {
			this.clearShowTimer()
		},
		methods: {
			clearShowTimer() {
				if (this.showTimer) {
					clearTimeout(this.showTimer)
					this.showTimer = null
				}
			},
			async installNow() {
				const ok = await showNativePrompt()
				if (!ok) {
					// 原生弹窗失效，退回手动步骤而不是直接关掉
					this.mode = getInstallGuideMode()
					return
				}
				this.visible = false
			},
			dismiss() {
				this.visible = false
				markInstallGuideDismissed()
			}
		}
	}
</script>

<style scoped>
	.pwa-mask {
		position: fixed;
		inset: 0;
		z-index: 210;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		box-sizing: border-box;
		padding: 16px;
		background: rgba(0, 0, 0, 0.7);
		animation: pwaMaskIn 200ms ease both;
	}

	.pwa-sheet {
		position: relative;
		width: 100%;
		max-width: 420px;
		box-sizing: border-box;
		padding: 12px 8px 8px;
		border-style: solid !important;
		border-width: 12px !important;
		border-color: transparent !important;
		border-radius: 0 !important;
		border-image-source: url('/static/beijn/chouti.webp') !important;
		border-image-slice: 12 fill !important;
		border-image-width: 12px !important;
		border-image-outset: 0 !important;
		border-image-repeat: stretch !important;
		background-color: #0a0a0a !important;
		background-image: none !important;
		background-clip: padding-box !important;
		box-shadow: none !important;
		overflow: visible !important;
		animation: pwaSheetUp 240ms ease both;
	}

	.pwa-sheet-body {
		max-height: 68vh;
		overflow-y: auto;
	}

	.pwa-guide-img {
		/* widthFix 按宽度推高度，所以限宽而不是限高——限高会把图裁掉 */
		display: block;
		width: 100%;
		max-width: 430rpx;
		margin: 24rpx auto 0;
		border-radius: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.pwa-close {
		position: absolute;
		top: 4rpx;
		right: 4rpx;
		z-index: 3;
		width: 72rpx;
		height: 72rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.pwa-head {
		display: flex;
		align-items: center;
		gap: 20rpx;
		padding-right: 64rpx;
	}

	.pwa-icon-wrap {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 96rpx;
		height: 96rpx;
		padding: 8rpx;
		box-sizing: border-box;
		border: 2rpx solid rgba(212, 175, 55, 0.7);
		border-radius: 20rpx;
		background: radial-gradient(circle at 50% 40%, rgba(72, 56, 22, 0.95), rgba(12, 10, 6, 0.98));
	}

	.pwa-icon {
		display: block;
		width: 80rpx;
		height: 80rpx;
	}

	.pwa-head-copy {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.pwa-title {
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.25;
	}

	.pwa-sub {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		line-height: 1.45;
	}

	.pwa-steps {
		margin-top: 26rpx;
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	.pwa-step {
		display: flex;
		align-items: flex-start;
		gap: 14rpx;
	}

	.pwa-step-num {
		flex-shrink: 0;
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.16);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.42);
		color: var(--th-accent-2);
		font-size: 20rpx;
		font-weight: 900;
		text-align: center;
		line-height: 34rpx;
		box-sizing: border-box;
	}

	.pwa-step-text {
		flex: 1;
		color: var(--th-tx-strong);
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1.5;
	}

	.pwa-tip {
		margin-top: 26rpx;
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		padding: 18rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.3);
		background: rgba(var(--th-gold-rgb), 0.1);
	}

	.pwa-tip-text {
		flex: 1;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 22rpx;
		line-height: 1.5;
	}

	.pwa-cta {
		margin-top: 28rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 84rpx;
		border-radius: 14rpx;
		background: var(--th-accent);
		box-shadow: 0 8rpx 22rpx rgba(var(--th-accent-rgb), 0.24);
	}

	.pwa-cta text {
		color: var(--th-white);
		font-size: 28rpx;
		font-weight: 900;
	}

	.pwa-cta:active {
		opacity: 0.86;
	}

	.pwa-cta--ghost {
		background: rgba(var(--th-ink-rgb), 0.08);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.14);
		box-shadow: none;
	}

	.pwa-never {
		display: block;
		margin-top: 18rpx;
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 21rpx;
		font-weight: 700;
		text-align: center;
	}

	@keyframes pwaMaskIn {
		from { background: rgba(0, 0, 0, 0); }
		to { background: rgba(0, 0, 0, 0.7); }
	}

	@keyframes pwaSheetUp {
		from { transform: translate3d(0, 100%, 0); }
		to { transform: translate3d(0, 0, 0); }
	}
</style>
