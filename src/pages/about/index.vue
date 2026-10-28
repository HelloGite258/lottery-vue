<template>
	<view class="about-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('about.title') }}</text>
				<text class="header-desc">{{ $t('about.desc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll" :show-scrollbar="false">
			<view class="about-content">
				<view class="brand-block">
					<view class="logo-box">
						<image v-if="siteLogo" class="brand-logo" :src="siteLogo" mode="aspectFit"></image>
						<text v-else class="brand-fallback">{{ siteInitial }}</text>
					</view>
					<text class="brand-name">{{ siteName }}</text>
					<view class="brand-subtitle">
						<view class="brand-subtitle-star">
							<uni-icons type="star-filled" size="11" color="var(--th-white)"></uni-icons>
						</view>
						<text class="brand-subtitle-text">{{ $t('about.tagline') }}</text>
					</view>
					<text class="brand-desc">{{ $t('about.intro') }}</text>
				</view>

				<view class="menu-card">
					<view
						v-for="(item, index) in menuItems"
						:key="item.key"
						:class="['menu-row', { 'is-last': index === menuItems.length - 1 }]"
						@tap="handleMenu(item)"
					>
						<view :class="['row-icon', 'is-' + item.tone]">
							<uni-icons
								v-if="item.customPrefix"
								:custom-prefix="item.customPrefix"
								:type="item.icon"
								size="18"
								color="currentColor"
							></uni-icons>
							<uni-icons
								v-else
								:type="item.icon"
								size="18"
								color="currentColor"
							></uni-icons>
						</view>
						<view class="row-copy">
							<text class="row-title">{{ item.label }}</text>
							<text v-if="item.desc" class="row-desc">{{ item.desc }}</text>
						</view>
						<view class="row-arrow"></view>
					</view>
				</view>

				<view class="age-card">
					<view class="age-badge">18+</view>
					<text class="age-text">{{ $t('about.ageTip') }}</text>
				</view>

				<view class="trust-footer">
					<view class="copyright">
						<text class="copyright-p">f78.mx es una marca operada por GAMEWIZ MÉXICO LTDA CNPJ nº 56.195.099/0001-89, debidamente autorizada por el Ministerio de Hacienda bajo la Autorización SPA/MF nº 2.104-10.</text>
						<text class="copyright-p">Este producto está destinado a usuarios de 18 años o más y es solo para fines de entretenimiento. Este f78.mx incluye compras dentro de la aplicación. La participación o el éxito de un jugador en los juegos de apuestas sociales de f78.mx no garantiza el éxito futuro en apuestas con dinero real o juegos relacionados.</text>
					</view>
				</view>
			</view>
		</scroll-view>

		<view v-if="activeDoc" class="doc-overlay" @tap.stop>
			<view class="doc-mask" @tap="activeDoc = ''"></view>
			<view class="doc-sheet" @tap.stop>
				<view class="doc-header">
					<text class="doc-title">{{ currentDocTitle }}</text>
					<button class="doc-close" @tap="activeDoc = ''">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</button>
				</view>
				<scroll-view scroll-y class="doc-scroll" :show-scrollbar="false">
					<view class="doc-content">
						<view v-for="(sec, index) in currentDocContent" :key="index" class="doc-section">
							<text class="doc-sec-title">{{ sec.title }}</text>
							<text class="doc-sec-body">{{ sec.body }}</text>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import { getAuthLegalContent } from '@/mock/auth-legal-content.js'
	import { navigateBackWithProgress, navigateToWithProgress, reLaunchWithProgress } from '@/utils/route-progress.js'

	export default {
		name: 'AboutPage',
		data() {
			return {
				activeDoc: '',
				currentLocale: ''
			}
		},
		computed: {
			siteName() {
				return siteConfig.name || 'F78'
			},
			siteLogo() {
				return siteConfig.logo_icon || ''
			},
			siteInitial() {
				return String(this.siteName || 'T').slice(0, 1).toUpperCase()
			},
			legalContent() {
				return getAuthLegalContent(this.currentLocale || 'es-MX', siteConfig.name)
			},
			currentDocTitle() {
				return this.activeDoc === 'terms' ? this.$t('about.terms') : this.$t('about.privacy')
			},
			currentDocContent() {
				return this.activeDoc === 'terms' ? this.legalContent.terms : this.legalContent.privacy
			},
			menuItems() {
				return [
					{
						key: 'terms',
						label: this.$t('about.terms'),
						desc: this.$t('about.termsDesc'),
						icon: 'compose',
						tone: 'green'
					},
					{
						key: 'privacy',
						label: this.$t('about.privacy'),
						desc: this.$t('about.privacyDesc'),
						icon: 'locked',
						tone: 'blue'
					},
					{
						key: 'responsible',
						label: this.$t('about.responsible'),
						desc: this.$t('about.responsibleDesc'),
						icon: 'icon-shuzi18',
						customPrefix: 'iconfont',
						tone: 'gold',
						url: '/responsible-gaming'
					},
					{
						key: 'contact',
						label: this.$t('about.contact'),
						desc: this.$t('about.contactDesc'),
						icon: 'headphones',
						tone: 'cyan',
						url: '/customer-service'
					}
				]
			}
		},
		created() {
			this.currentLocale = typeof this.$getLocale === 'function' ? this.$getLocale() : 'es-MX'
			const q = (this.$route && this.$route.query) || {}
			const doc = q.doc
			if (doc === 'terms' || doc === 'privacy') this.activeDoc = doc
		},
		onLoad(options) {
			this.currentLocale = typeof this.$getLocale === 'function' ? this.$getLocale() : 'es-MX'
			const doc = options && options.doc
			if (doc === 'terms' || doc === 'privacy') this.activeDoc = doc
		},
		methods: {
			goBack() {
				if (getCurrentPages().length > 1) {
					navigateBackWithProgress({ delta: 1 })
					return
				}
				reLaunchWithProgress({ url: '/home' })
			},
			handleMenu(item) {
				if (item.key === 'terms' || item.key === 'privacy') {
					this.activeDoc = item.key
					return
				}
				if (item.url) {
					navigateToWithProgress({ url: item.url })
					return
				}
				uni.showToast({
					title: this.$t('about.contentPending'),
					icon: 'none'
				})
			}
		}
	}
</script>

<style>
	page {
		background: var(--th-bg);
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	.about-page {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		background: #0a0a0a;
		color: var(--th-tx);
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
		position: relative;
		z-index: 1;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 22rpx;
		padding: calc(var(--status-bar-height, 0px) + 28rpx) 32rpx 18rpx;
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 78rpx;
		height: 78rpx;
		border-radius: 50%;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.14);
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.header-copy {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.header-title {
		font-size: 34rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
	}

	.header-desc {
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.85);
	}

	/* UniScrollView 内联 height:100% 会把滚动区撑满整页，叠上顶栏后底部被 overflow 裁掉；
	   用 flex 占满剩余高度，并用 !important 压过内联 height */
	.content-scroll {
		position: relative;
		z-index: 1;
		flex: 1 1 auto;
		min-height: 0 !important;
		height: auto !important;
	}

	.about-content {
		padding: 34rpx 32rpx calc(48rpx + env(safe-area-inset-bottom));
	}

	.brand-block {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		padding: 18rpx 24rpx 34rpx;
	}

	.logo-box {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 168rpx;
		height: 168rpx;
		border-radius: 38rpx;
		/* 勿用 --th-dk-0a1922：light 主题里被映射成墨绿(4,22,12)，Logo 背后光会发绿 */
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.35);
		background: linear-gradient(145deg, rgba(var(--th-gold-rgb), 0.2), rgba(10, 10, 10, 0.96));
		box-shadow: 0 20rpx 56rpx rgba(var(--th-gold-rgb), 0.22);
	}

	.brand-logo {
		width: 128rpx;
		height: 128rpx;
	}

	.brand-fallback {
		font-size: 44rpx;
		font-weight: 900;
		color: var(--th-gold);
	}

	.brand-name {
		margin-top: 24rpx;
		font-size: 38rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
	}

	/* 标语胶囊：金星 + 金字（light 黑金主题，不再走会发绿的 accent 旧皮） */
	.brand-subtitle {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-top: 18rpx;
		max-width: 100%;
		padding: 8rpx 20rpx 8rpx 10rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.35);
		border-radius: 999rpx;
		background: rgba(var(--th-gold-rgb), 0.1);
	}

	.brand-subtitle-star {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32rpx;
		height: 32rpx;
		border-radius: 50%;
		background: var(--th-gold);
	}

	.brand-subtitle-text {
		font-size: 21rpx;
		font-weight: 800;
		color: var(--th-gold);
		white-space: nowrap;
	}

	.brand-desc {
		margin-top: 26rpx;
		max-width: 620rpx;
		font-size: 26rpx;
		line-height: 1.75;
		font-weight: 600;
		color: rgba(var(--th-tx-rgb), 0.88);
	}

	.menu-card {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
		overflow: visible;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
	}

	.menu-row {
		position: relative;
		display: flex;
		align-items: center;
		gap: 20rpx;
		min-height: 132rpx;
		padding: 22rpx 48rpx 22rpx 28rpx;
		border: 0;
		background-color: transparent;
		background-image: url('/static/beijn/zhanghu.webp');
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
	}

	.menu-row::after {
		display: none;
	}

	.row-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 52rpx;
		height: 52rpx;
		border: 3rpx solid rgba(212, 175, 55, 0.9);
		border-radius: 50%;
		background: radial-gradient(circle at 50% 42%, rgba(72, 56, 22, 0.72), rgba(8, 8, 8, 0.88));
		color: #f6d98a;
		flex-shrink: 0;
	}

	.row-icon.is-green,
	.row-icon.is-blue,
	.row-icon.is-gold,
	.row-icon.is-cyan {
		color: #f6d98a;
		background: radial-gradient(circle at 50% 42%, rgba(72, 56, 22, 0.72), rgba(8, 8, 8, 0.88));
	}

	.row-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 6rpx;
	}

	.row-title {
		font-size: 30rpx;
		font-weight: 800;
		color: #f6d98a;
	}

	.row-desc {
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(246, 217, 138, 0.72);
	}

	.row-arrow {
		width: 14rpx;
		height: 14rpx;
		border-top: 3rpx solid #f6d98a;
		border-right: 3rpx solid #f6d98a;
		transform: rotate(45deg);
	}

	.age-card {
		display: flex;
		align-items: center;
		gap: 18rpx;
		margin-top: 28rpx;
		padding: 22rpx 24rpx;
		border-radius: 18rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.28);
		background: rgba(var(--th-gold-rgb), 0.08);
	}

	.age-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56rpx;
		height: 56rpx;
		border-radius: 50%;
		background: var(--th-gold);
		color: var(--th-white);
		font-size: 22rpx;
		font-weight: 900;
		flex-shrink: 0;
	}

	.age-text {
		font-size: 23rpx;
		line-height: 1.55;
		font-weight: 700;
		color: var(--th-gold-amber);
	}

	.trust-footer {
		margin-top: 16rpx;
		padding: 0;
	}

	.payments-card {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.trust-logo {
		width: 100%;
		max-width: 640rpx;
	}

	.copyright {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		box-sizing: border-box;
		width: 100%;
		margin-top: 12rpx;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent !important;
		background-color: transparent !important;
		background-image: none !important;
		gap: 18rpx;
	}

	.copyright-p {
		display: block;
		width: 100%;
		color: rgba(246, 217, 138, 0.92);
		font-size: 22rpx;
		font-weight: 650;
		line-height: 1.55;
		text-align: left;
		white-space: normal;
		word-break: break-word;
	}

	.doc-overlay {
		position: fixed;
		inset: 0;
		z-index: 40;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		box-sizing: border-box;
		/* 与 theme modal-mask 一致：四周留白，chouti 金框四边完整可见 */
		padding: 28rpx;
	}

	.doc-mask {
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.68);
		backdrop-filter: blur(10rpx);
	}

	.doc-sheet {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-height: calc(100% - 0px);
		max-height: min(82vh, 100%);
		border-radius: 30rpx 30rpx 0 0;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.10);
		background: var(--th-bg);
		box-shadow: 0 -18rpx 60rpx rgba(var(--th-shadow-rgb), 0.24);
		overflow: hidden;
		animation: docSheetIn 220ms ease-out;
	}

	.doc-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: 0 0 auto;
		padding: 26rpx 30rpx 22rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.doc-title {
		display: block;
		font-size: 32rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
	}

	.doc-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 60rpx;
		height: 60rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.doc-scroll {
		flex: 1 1 auto;
		min-height: 0;
		height: 0;
		width: 100%;
	}

	.doc-content {
		padding: 26rpx 30rpx 34rpx;
	}

	.doc-section {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		padding: 22rpx 0;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
	}

	.doc-section:first-child {
		padding-top: 0;
	}

	.doc-section:last-child {
		border-bottom: 0;
	}

	.doc-sec-title {
		display: block;
		font-size: 28rpx;
		font-weight: 900;
		color: rgba(var(--th-ink-rgb), 0.92);
	}

	.doc-sec-body {
		display: block;
		font-size: 24rpx;
		line-height: 1.72;
		font-weight: 600;
		color: rgba(var(--th-tx-rgb), 0.88);
	}

	@keyframes docSheetIn {
		from {
			opacity: 0;
			transform: translateY(28rpx);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
