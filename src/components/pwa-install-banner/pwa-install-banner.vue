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
				<text class="pib-sub" :class="{ 'is-hint': hintActive }">{{ hintActive ? $t('home.pwaInstall.deskManualHint') : $t('home.pwaInstall.bannerSub') }}</text>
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
				mode: 'iosSafari',
				// 电脑端拿不到浏览器原生安装事件时，把副标题临时换成「点地址栏安装图标」，
				// 不弹浮层也不弹图文步骤，指示就落在用户刚点的这条横幅上
				hintActive: false,
				hintTimer: null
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
		beforeDestroy() {
			if (this.hintTimer) clearTimeout(this.hintTimer)
		},
		methods: {
			async openGuide() {
				// 已装 / 已弹原生安装窗 / 需要图文步骤 / 电脑端只能提示地址栏，四种结果统一在 utils 里判定
				const result = await requestInstall()
				if (result === 'already') {
					this.visible = false
					return
				}
				if (result === 'native') {
					// 用户在浏览器原生窗口里确认安装：横幅收掉
					this.visible = false
					return
				}
				// 原生窗口弹过了但用户取消：保持原样，别收横幅（他可能还想再装）
				if (result === 'cancelled') return
				// 电脑端浏览器没给出原生安装事件（老版本 Chrome / 已装过 / 非 HTTPS）：
				// 桌面根本没有「分享 → 添加到主屏幕」，弹三步图文只会更迷惑，
				// 改成把横幅副标题临时换成「点地址栏的安装图标」
				if (result === 'manual') {
					this.flashHint()
					return
				}
				this.mode = getInstallGuideMode()
				this.guideVisible = true
			},
			// 电脑端浏览器给不出原生安装窗口时，用横幅副标题提示地址栏的安装图标
			flashHint() {
				if (this.hintTimer) clearTimeout(this.hintTimer)
				this.hintActive = true
				this.hintTimer = setTimeout(() => {
					this.hintActive = false
					this.hintTimer = null
				}, 6000)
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
		border-bottom: 1px solid rgba(120, 171, 207, 0.2);
		/* 与首页顶栏 / 页面底色同一套：纯黑打底，只在左侧留一丝金色反光，
		   不再用原来的棕色渐变（#161A20→#101014，偏脏且和顶栏不衔接） */
		background-color: #0B0B0D;
		background-image: linear-gradient(100deg, rgba(77, 149, 200, 0.05) 0%, rgba(77, 149, 200, 0) 44%);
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
		border: 1px solid rgba(77, 149, 200, 0.3);
		border-radius: 10px;
		background: linear-gradient(180deg, rgba(77, 149, 200, 0.16) 0%, rgba(77, 149, 200, 0.06) 100%);
		box-shadow: inset 0 1px 0 rgba(173, 240, 253, 0.12);
	}

	.pib-icon-svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: #79D4E7;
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
		color: #CAEBF1;
		font-size: 13px;
		font-weight: 800;
		line-height: 1.2;
		letter-spacing: 0.1px;
	}

	.pib-sub {
		overflow: hidden;
		color: #8C9BA6;
		font-size: 11px;
		line-height: 1.2;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.pib-sub.is-hint {
		color: #78D2E5;
		font-weight: 700;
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
		background: linear-gradient(180deg, #73D5E9 0%, #4C98CF 52%, #337AAC 100%);
		box-shadow:
			inset 0 1px 0 rgba(193, 243, 253, 0.5),
			0 4px 12px rgba(76, 152, 207, 0.22);
	}

	.pib-cta:active {
		opacity: 0.86;
	}

	.pib-cta-text {
		color: #0D1014;
		font-size: 12px;
		font-weight: 800;
		line-height: 1;
		/*
		 * 视觉居中补偿（不是布局居中）。
		 *
		 * 布局本身没问题：.pib-cta 已经 align-items:center，文字盒在 29px 按钮里
		 * 上下各 8.5px，完全对称。偏的是「字形」不是「盒子」——
		 * line-height:1 时行盒只有 12px，而字体 ascent(13)+descent(3)=16px，
		 * 字形在行盒里天然偏下；"Instalar" 又只有 I/t/l 三个上伸字母，
		 * 眼睛判断重心时主要看小写主体(x-height)，所以会觉得贴着下边。
		 *
		 * 实测（Segoe UI、456px 宽、29px 按钮）补偿量与偏移关系：
		 *   padding-bottom: 0px → 字形bbox +0.50px，x-height重心 +2.00px  ← 现状
		 *   padding-bottom: 1px → 字形bbox  0.00px，x-height重心 +1.50px
		 *   padding-bottom: 3px → 字形bbox -1.00px，x-height重心 +0.50px  ← 采用
		 *   padding-bottom: 4px → 字形bbox -1.50px，x-height重心  0.00px
		 * 取 3px 是折中：小写主体基本居中，上伸字母只高 1px，肉眼看不出。
		 *
		 * 底部补 padding 会把行盒整体上顶上移；中文「安装」无降部，
		 * 补偿后视觉上移约 1px，仍在可接受范围内。
		 */
		padding-bottom: 3px;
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
		stroke: rgba(180, 214, 221, 0.5);
		stroke-width: 2;
		stroke-linecap: round;
	}
</style>
