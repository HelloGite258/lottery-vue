<template>
	<view v-if="visible" class="pib">
		<view class="pib-main" @tap="openGuide">
			<view class="pib-icon">
				<svg class="pib-icon-svg" viewBox="0 0 24 24" aria-hidden="true">
					<path d="M12 3.6v9"></path>
					<path d="M8.4 9.1 12 12.7l3.6-3.6"></path>
					<path d="M4.6 14.9v3.3a2.1 2.1 0 0 0 2.1 2.1h10.6a2.1 2.1 0 0 0 2.1-2.1v-3.3"></path>
				</svg>
			</view>
			<view class="pib-copy">
				<text class="pib-title">{{ $t('home.pwaInstall.bannerTitle') }}</text>
				<text class="pib-sub">{{ $t('home.pwaInstall.bannerSub') }}</text>
			</view>
		</view>

		<view class="pib-cta" @tap.stop="openGuide">
			<text class="pib-cta-text">{{ $t('home.pwaInstall.bannerCta') }}</text>
		</view>

		<view class="pib-close" @tap.stop="dismiss" aria-label="close">
			<svg class="pib-close-svg" viewBox="0 0 24 24" aria-hidden="true">
				<path d="M7 7 17 17"></path>
				<path d="M17 7 7 17"></path>
			</svg>
		</view>

		<pwa-install-steps :visible="guideVisible" :mode="mode" @close="closeGuide" />
	</view>
</template>

<script>
	import {
		isStandalone,
		isInstallGuideQuiet,
		getInstallGuideMode,
		requestInstall,
		markInstallGuideDismissed
	} from '@/utils/pwa-install.js'
	import PwaInstallSteps from '@/components/pwa-install-steps/pwa-install-steps.vue'

	export default {
		name: 'PwaInstallBanner',
		components: { PwaInstallSteps },
		data() {
			return {
				visible: false,
				guideVisible: false,
				mode: 'iosSafari'
			}
		},
		mounted() {
			// #ifdef H5
			// 已从主屏幕打开（说明装过了），或用户刚关掉过横幅（静默期内），都不展示
			if (isStandalone()) return
			if (isInstallGuideQuiet()) return
			this.visible = true
			// #endif
		},
		methods: {
			async openGuide() {
				// 已装 / 已唤起系统弹窗 / 需要图文步骤，三种结果统一在 utils 里判定
				const result = await requestInstall()
				if (result === 'already') {
					this.visible = false
					return
				}
				if (result === 'native') {
					this.visible = false
					return
				}
				this.mode = getInstallGuideMode()
				this.guideVisible = true
			},
			closeGuide() {
				this.guideVisible = false
			},
			dismiss() {
				this.visible = false
				// 复用 14 天静默期，关掉后不要反复打扰
				markInstallGuideDismissed()
			}
		}
	}
</script>

<style scoped>
	.pib {
		position: relative;
		z-index: 101;
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		box-sizing: border-box;
		height: 52px;
		padding: 0 12px;
		border-bottom: 1px solid rgba(212, 175, 115, 0.14);
		background-color: #15130F;
		background-image: linear-gradient(100deg, #241D12 0%, #17151A 54%, #101014 100%);
	}

	.pib-main {
		display: flex;
		flex: 1;
		align-items: center;
		min-width: 0;
		gap: 9px;
	}

	.pib-icon {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		border: 1px solid rgba(207, 163, 70, 0.24);
		border-radius: 10px;
		background: rgba(207, 163, 70, 0.1);
	}

	.pib-icon-svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: #E0B96F;
		stroke-width: 1.9;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.pib-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		gap: 3px;
	}

	.pib-title {
		color: #F0E4CC;
		font-size: 13px;
		font-weight: 800;
		line-height: 1.2;
		letter-spacing: 0.1px;
	}

	.pib-sub {
		overflow: hidden;
		color: #8C8275;
		font-size: 11px;
		line-height: 1.2;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.pib-cta {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		height: 29px;
		margin-left: 8px;
		padding: 0 13px;
		border-radius: 99px;
		background: linear-gradient(135deg, #DFB654 0%, #B5892E 100%);
		box-shadow: 0 4px 12px rgba(223, 182, 84, 0.18);
	}

	.pib-cta:active {
		opacity: 0.86;
	}

	.pib-cta-text {
		color: #14100A;
		font-size: 12px;
		font-weight: 800;
		line-height: 1;
	}

	.pib-close {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		margin-left: 4px;
	}

	.pib-close-svg {
		width: 11px;
		height: 11px;
		fill: none;
		stroke: rgba(226, 212, 188, 0.5);
		stroke-width: 2;
		stroke-linecap: round;
	}
</style>
