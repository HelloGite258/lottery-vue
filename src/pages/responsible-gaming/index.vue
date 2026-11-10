<template>
	<view class="rg-page">
		<view class="page-bg"></view>

		<!-- 顶部导航 -->
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('drawer.items.responsibleGaming') }}</text>
				<text class="header-desc">{{ $t('responsible.pageDesc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- ── 紧急求助横幅 ── -->
				<view class="alert-banner">
					<view class="alert-accent-bar"></view>
					<view class="alert-inner">
						<view class="alert-head">
<!--							<view class="alert-icon-wrap">-->
<!--								<text class="alert-icon">🛡️</text>-->
<!--							</view>-->
							<view class="alert-copy">
								<text class="alert-title">{{ $t('responsible.alertTitle') }}</text>
								<text class="alert-body">{{ $t('responsible.alertBody') }}</text>
							</view>
						</view>
						<view class="alert-hotline" @tap="callHotline">
							<view class="hotline-top">
								<text class="hotline-label">{{ $t('responsible.hotlineLabel') }}</text>
							</view>
							<view class="hotline-num-row">
								<text class="hotline-phone">📞</text>
								<text class="hotline-number">800 911 2000</text>
							</view>
						</view>
					</view>
				</view>

				<!-- ── 什么是赌博成瘾 ── -->
				<view class="section-card is-amber">
					<view class="section-head">
<!--						<view class="section-mark is-amber">-->
<!--							<text class="mark-char">!</text>-->
<!--						</view>-->
						<text class="section-title">{{ $t('responsible.whatIsTitle') }}</text>
					</view>
					<text class="section-body">{{ $t('responsible.whatIsBody1') }}</text>
					<text class="section-body">{{ $t('responsible.whatIsBody2') }}</text>
					<view class="pill-list">
						<view class="pill is-red">
							<view class="pill-bar"></view>
							<text class="pill-text">{{ $t('responsible.pill1') }}</text>
						</view>
						<view class="pill is-amber">
							<view class="pill-bar"></view>
							<text class="pill-text">{{ $t('responsible.pill2') }}</text>
						</view>
						<view class="pill is-green">
							<view class="pill-bar"></view>
							<text class="pill-text">{{ $t('responsible.pill3') }}</text>
						</view>
					</view>
				</view>

				<!-- ── 自我评估 ── -->
				<view class="section-card is-blue">
					<view class="section-head">
						<text class="section-title">{{ $t('responsible.evalTitle') }}</text>
					</view>
					<text class="section-body intro-body">{{ $t('responsible.evalIntro') }}</text>
					<view class="qa-list">
						<view
							v-for="(q, i) in questions"
							:key="i"
							class="qa-row"
						>
							<view class="qa-num">
								<text class="qa-num-text">{{ i + 1 }}</text>
							</view>
							<text class="qa-text">{{ q }}</text>
						</view>
					</view>
					<view class="qa-result">
						<text class="qa-result-text">{{ $t('responsible.evalResultText') }}</text>
						<view class="qa-link" @tap="openDirectory">
							<text class="qa-link-text">{{ $t('responsible.evalLinkText') }}</text>
							<uni-icons type="right" size="13" color="var(--th-accent)"></uni-icons>
						</view>
					</view>
				</view>

				<!-- ── 建议 ── -->
				<view class="section-card is-green">
					<view class="section-head">
						<text class="section-title">{{ $t('responsible.tipsTitle') }}</text>
					</view>
					<view class="tip-list">
						<view v-for="(tip, i) in tips" :key="i" class="tip-row">
							<text class="tip-check">✓</text>
							<text class="tip-text">{{ tip }}</text>
						</view>
					</view>
				</view>

				<!-- ── 承诺 ── -->
				<view class="commitment-card">
					<view class="commitment-deco-top"></view>
					<text class="commitment-quote">“</text>
					<text class="commitment-text">{{ $t('responsible.commitmentText', { siteName }) }}</text>
				</view>

				<!-- ── 外部资源 ── -->
<!--				<view class="resource-card" @tap="openOIC">-->
<!--					<view class="resource-left">-->
<!--						<view class="resource-icon-wrap">-->
<!--							<text class="resource-icon">🌐</text>-->
<!--						</view>-->
<!--						<view class="resource-copy">-->
<!--							<text class="resource-title">{{ $t('responsible.resourceTitle') }}</text>-->
<!--							<text class="resource-url">oic.segob.gob.mx</text>-->
<!--						</view>-->
<!--					</view>-->
<!--					<view class="resource-arrow">-->
<!--						<uni-icons type="right" size="16" color="var(&#45;&#45;th-accent)"></uni-icons>-->
<!--					</view>-->
<!--				</view>-->

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'

	export default {
		name: 'ResponsibleGamingPage',
		computed: {
			siteName() {
				return siteConfig.name
			},
			questions() {
				return this.$t('responsible.questions') || []
			},
			tips() {
				return this.$t('responsible.tips') || []
			}
		},
		methods: {
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					uni.reLaunch({ url: '/home' })
				}
			},
			callHotline() {
				uni.makePhoneCall({
					phoneNumber: '8009112000',
					fail: () => {
						uni.setClipboardData({
							data: '800 911 2000',
							success: () => uni.showToast({ title: this.$t('responsible.copiedMsg'), icon: 'none' })
						})
					}
				})
			},
			openOIC() {
				// #ifdef H5
				window.open('https://oic.segob.gob.mx/es/Juegos_y_Sorteos/Preguntas_de_Ludopatia_', '_blank')
				// #endif
				// #ifndef H5
				uni.showToast({ title: 'oic.segob.gob.mx', icon: 'none' })
				// #endif
			},
			openDirectory() {
				// #ifdef H5
				window.open('https://www.loterianacional.gob.mx/Documentos/JuegoResponsable/Directorio_de_servicios_prevenci%C3%B3n_juego_patol%C3%B3gico_M%C3%A9xico.pdf', '_blank')
				// #endif
				// #ifndef H5
				uni.showToast({ title: this.$t('responsible.evalLinkText'), icon: 'none' })
				// #endif
			}
		}
	}
</script>

<style>
	page { background: transparent; }

	html .rg-page.rg-page,
	html .rg-page.rg-page .page-bg,
	html[data-theme='light'] .rg-page.rg-page,
	html[data-theme='light'] .rg-page.rg-page .page-bg {
		background-color: #0A0A0A !important;
		background-image: url('/static/beijn/mxg.webp') !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
	}
</style>

<style scoped>
	button {
		padding: 0; margin: 0; border: 0;
		border-radius: 0; background: transparent;
		color: inherit; font: inherit; line-height: normal;
	}
	button::after { display: none; }

	/* ── 页面结构 ──────────────────────────────────── */

	.rg-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background-color: #0A0A0A;
		background-image: url('/static/beijn/mxg.webp');
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		color: #ffffff;
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background-color: #0A0A0A;
		background-image: url('/static/beijn/mxg.webp');
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		pointer-events: none;
	}

	/* ── 顶部导航 ──────────────────────────────────── */

	.page-header {
		position: fixed;
		left: 0; right: 0; top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		width: 100%;
		height: calc(116rpx + env(safe-area-inset-top));
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.97) 60%, rgba(var(--th-bg-rgb), 0));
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
		gap: 6rpx;
		min-width: 0;
	}

	.header-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.15;
	}

	.header-desc {
		color: rgba(var(--th-tx-rgb), 0.48);
		font-size: 22rpx;
		font-weight: 700;
	}

	/* ── 内容区域 ──────────────────────────────────── */

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: var(--real-vh, 100lvh);
	}

	.page-content {
		box-sizing: border-box;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx 0;
		display: flex;
		flex-direction: column;
		gap: 20rpx;
	}

	.bottom-pad {
		height: calc(60rpx + env(safe-area-inset-bottom));
	}

	/* ── 紧急求助横幅 ──────────────────────────────── */

	.alert-banner {
		position: relative;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		overflow: hidden;
	}

	.alert-accent-bar {
		position: absolute;
		left: 0; top: 0; bottom: 0;
		width: 6rpx;
		background: #d4af37;
		border-radius: 0;
	}

	.alert-inner {
		padding: 28rpx 28rpx 24rpx 34rpx;
		display: flex;
		flex-direction: column;
		gap: 20rpx;
	}

	.alert-head {
		display: flex;
		gap: 20rpx;
		align-items: flex-start;
	}

	.alert-icon-wrap {
		flex-shrink: 0;
		width: 64rpx;
		height: 64rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 16rpx;
		background: rgba(var(--th-amber-3-rgb), 0.16);
	}

	.alert-icon { font-size: 30rpx; }

	.alert-copy {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.alert-title {
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.alert-body {
		color: rgba(255, 255, 255, 0.82);
		font-size: 23rpx;
		font-weight: 600;
		line-height: 1.65;
	}

	/* 热线电话区域 */
	.alert-hotline {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		padding: 18rpx 22rpx;
		border-radius: 0;
		background: #111111;
		border: 1px solid rgba(212, 175, 55, 0.45);
	}

	.hotline-top {
		display: flex;
		align-items: center;
	}

	.hotline-label {
		color: #f6d98a;
		font-size: 20rpx;
		font-weight: 700;
		letter-spacing: 0.04em;
	}

	.hotline-num-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.hotline-phone {
		font-size: 26rpx;
	}

	.hotline-number {
		color: #f6d98a;
		font-size: 38rpx;
		font-weight: 900;
		letter-spacing: 3rpx;
	}

	/* ── 通用卡片 ──────────────────────────────────── */

	.section-card {
		position: relative;
		overflow: hidden;
		padding: 28rpx 28rpx 32rpx 34rpx;
		border-radius: 0;
		display: flex;
		flex-direction: column;
		gap: 18rpx;
		background: #0a0a0a;
		border: 1px solid rgba(212, 175, 55, 0.45);
	}

	.section-card::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		width: 6rpx;
		border-radius: 0;
		background: #d4af37;
	}

	.section-card.is-amber,
	.section-card.is-blue,
	.section-card.is-green {
		background: #0a0a0a;
		border: 1px solid rgba(212, 175, 55, 0.45);
	}

	/* ── 卡片头部 ──────────────────────────────────── */

	.section-head {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.section-mark {
		flex-shrink: 0;
		width: 52rpx;
		height: 52rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 14rpx;
	}

	.section-mark.is-amber {
		background: rgba(var(--th-gold-rgb), 0.14);
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.26);
	}
	.section-mark.is-blue {
		background: rgba(var(--th-gold-rgb), 0.14);
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.26);
	}
	.section-mark.is-green {
		background: rgba(var(--th-gold-rgb), 0.14);
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.26);
	}

	.mark-char {
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1;
	}
	.section-mark.is-amber .mark-char { color: var(--th-gold); }
	.section-mark.is-blue  .mark-char { color: var(--th-gold); }
	.section-mark.is-green .mark-char { color: var(--th-gold); }

	.section-title {
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1.3;
	}

	.section-body {
		color: rgba(255, 255, 255, 0.82);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.8;
	}

	.intro-body {
		padding: 16rpx 18rpx;
		border-radius: 0;
		background: #111111;
		border-left: 3rpx solid #d4af37;
		color: rgba(255, 255, 255, 0.82);
		font-size: 23rpx;
	}

	/* ── Pill 标签（左竖条式）──────────────────────── */

	.pill-list {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.pill {
		display: flex;
		align-items: stretch;
		border-radius: 12rpx;
		overflow: hidden;
	}

	.pill-bar {
		flex-shrink: 0;
		width: 6rpx;
		border-radius: 3rpx 0 0 3rpx;
	}

	.pill-text {
		flex: 1;
		padding: 14rpx 18rpx;
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1.55;
	}

	.pill.is-red,
	.pill.is-amber,
	.pill.is-green {
		background: #111111;
		border: 1px solid rgba(212, 175, 55, 0.45);
	}

	.pill.is-red .pill-bar,
	.pill.is-amber .pill-bar,
	.pill.is-green .pill-bar {
		background: #d4af37;
	}

	.pill.is-red .pill-text,
	.pill.is-amber .pill-text,
	.pill.is-green .pill-text {
		color: rgba(255, 255, 255, 0.82);
	}

	/* ── 问卷列表 ──────────────────────────────────── */

	.qa-list {
		display: flex;
		flex-direction: column;
		gap: 0;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		overflow: hidden;
		background: #0a0a0a;
	}

	.qa-row {
		display: flex;
		gap: 18rpx;
		align-items: flex-start;
		padding: 18rpx 20rpx;
		border-bottom: 1px solid rgba(212, 175, 55, 0.22);
		background: #0a0a0a;
	}

	.qa-row:last-child {
		border-bottom: none;
	}

	.qa-row:nth-child(odd) {
		background: #111111;
	}

	.qa-num {
		flex-shrink: 0;
		width: 44rpx;
		height: 44rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 0;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}

	.qa-num-text {
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	.qa-text {
		flex: 1;
		color: rgba(255, 255, 255, 0.82);
		font-size: 23rpx;
		font-weight: 600;
		line-height: 1.65;
		padding-top: 10rpx;
	}

	.qa-result {
		padding: 20rpx 22rpx;
		border-radius: 0;
		background: #111111;
		border: 1px solid rgba(212, 175, 55, 0.45);
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.qa-result-text {
		color: rgba(255, 255, 255, 0.72);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.65;
	}

	.qa-link {
		display: flex;
		align-items: center;
		justify-content: center;
		align-self: flex-start;
		padding: 14rpx 28rpx;
		border-radius: 999rpx;
		background: #d4af37;
	}

	.qa-link-text {
		color: #1a1408;
		font-size: 22rpx;
		font-weight: 800;
	}

	/* ── 建议列表 ──────────────────────────────────── */

	.tip-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.tip-row {
		display: flex;
		gap: 16rpx;
		align-items: flex-start;
	}

	.tip-check {
		flex-shrink: 0;
		color: #d4af37;
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1;
		margin-top: 8rpx;
	}

	.tip-text {
		flex: 1;
		color: rgba(255, 255, 255, 0.82);
		font-size: 23rpx;
		font-weight: 600;
		line-height: 1.72;
	}

	/* ── 承诺区块 ──────────────────────────────────── */

	.commitment-card {
		position: relative;
		padding: 32rpx 32rpx 32rpx 36rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		overflow: hidden;
	}

	.commitment-deco-top {
		position: absolute;
		left: 0; top: 0; bottom: 0;
		width: 5rpx;
		background: #d4af37;
		border-radius: 0;
	}

	.commitment-quote {
		display: block;
		color: rgba(212, 175, 55, 0.55);
		font-size: 80rpx;
		font-weight: 900;
		line-height: 0.6;
		margin-bottom: 16rpx;
		font-family: Georgia, serif;
	}

	.commitment-text {
		color: rgba(255, 255, 255, 0.82);
		font-size: 23rpx;
		font-weight: 600;
		line-height: 1.85;
	}

	/* ── 外部资源卡片 ──────────────────────────────── */

	.resource-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 22rpx 24rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 18rpx;
		background: rgba(var(--th-dk-04120a-rgb), 0.7);
		gap: 16rpx;
	}

	.resource-card:active { opacity: 0.82; }

	.resource-left {
		display: flex;
		align-items: center;
		gap: 18rpx;
		min-width: 0;
	}

	.resource-icon-wrap {
		flex-shrink: 0;
		width: 56rpx;
		height: 56rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 14rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
	}

	.resource-icon { font-size: 26rpx; }

	.resource-copy {
		display: flex;
		flex-direction: column;
		gap: 5rpx;
		min-width: 0;
	}

	.resource-title {
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 25rpx;
		font-weight: 800;
	}

	.resource-url {
		color: var(--th-accent);
		font-size: 21rpx;
		font-weight: 700;
	}

	.resource-arrow {
		flex-shrink: 0;
		width: 40rpx;
		height: 40rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.10);
	}

	/* ── 响应式 ────────────────────────────────────── */

	@media screen and (min-width: 768px) {
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}
	}
</style>
