<template>
	<view class="detail-page">
		<view class="page-bg"></view>

		<!-- 头部 -->
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<text class="header-title">{{ title }}</text>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- 活动主图 -->
				<view class="hero-img-wrap" v-if="image">
					<image
						class="hero-img"
						:src="image"
						mode="widthFix"
						@error="imageError = true"
					></image>
				</view>
				<view v-else class="hero-placeholder">
					<uni-icons type="gift" size="80" color="rgba(var(--th-accent-rgb), 0.25)"></uni-icons>
				</view>

				<!-- 活动标题卡片 -->
				<view class="info-card">
					<view class="info-title-row">
						<text class="info-title">{{ title }}</text>
						<view class="hot-chip" v-if="isHot">
							<text class="hot-chip-text">HOT</text>
						</view>
					</view>
					<view class="divider"></view>
					<text class="info-hint">{{ $t('promotions.detailHint') }}</text>
				</view>

				<!-- 跳转按钮：有 url 时展示 -->
				<view v-if="detailUrl" class="action-area">
					<view class="join-btn" @tap="handleOpen">
						<text class="join-btn-text">{{ $t('promotions.joinNow') }}</text>
						<uni-icons type="right" size="16" color="#0E141C"></uni-icons>
					</view>
					<text class="join-hint">{{ $t('promotions.joinHint') }}</text>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'

	export default {
		name: 'PromotionDetail',
		data() {
			return {
				id: '',
				title: '',
				detailUrl: '',
				image: '',
				isHot: false,
				imageError: false
			}
		},
		created() {
			this.applyDetailQuery((this.$route && this.$route.query) || {})
		},
		onLoad(options) {
			this.applyDetailQuery(options || {})
		},
		methods: {
			applyDetailQuery(options) {
				if (this._detailApplied) return
				this._detailApplied = true
				this.id = options.id || ''
				this.title = decodeURIComponent(options.title || '')
				this.detailUrl = decodeURIComponent(options.url || '')
				this.image = decodeURIComponent(options.image || '')
				this.isHot = options.isHot === 'true'
			},
			goBack() {
				startDualPageSlide('back')
				reLaunchWithProgress({ url: '/promotions' })
			},
			handleOpen() {
				const url = this.detailUrl
				if (!url) return

				// 内部页面路由
				if (url.startsWith('/')) {
					uni.navigateTo({ url })
					return
				}

				// 外部链接
				// #ifdef H5
				window.open(url, '_blank')
				// #endif

				// #ifdef APP-PLUS
				try {
					plus.runtime.openURL(url)
				} catch (e) {
					this.copyUrlFallback(url)
				}
				// #endif

				// #ifdef MP-WEIXIN
				uni.setClipboardData({
					data: url,
					success: () => {
						uni.showToast({ title: this.$t('promotions.urlCopied'), icon: 'none', duration: 2000 })
					}
				})
				// #endif
			},
			copyUrlFallback(url) {
				uni.setClipboardData({
					data: url,
					success: () => {
						uni.showToast({ title: this.$t('promotions.urlCopied'), icon: 'none', duration: 2000 })
					}
				})
			}
		}
	}
</script>

<style>
	page {
		background: #080B14;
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

	/* ─── 页面结构 ───────────────────────────────────────── */

	.detail-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: #080B14;
		color: var(--th-tx-strong);
		overflow: hidden;
		/* 局部令牌：与首页一致（近黑底 + 灰白字，金色只做点缀） */
		--th-bg: #080B14;
		--th-bg-top: #131316;
		--th-bg-rgb: 10, 10, 11;
		--th-panel-rgb: 21, 21, 24;
		--th-tx-rgb: 232, 232, 235;
		--th-tx: #E8E8EB;
		--th-tx-strong: #F2F2F4;
		--th-gold-rgb: 122, 172, 207;
		--th-gold: #7AACCF;
		--th-accent-rgb: 122, 172, 207;
		--th-accent: #7AACCF;
	}

	.page-bg {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		background:
			radial-gradient(circle at 50% 0%, rgba(122, 172, 207, 0.07) 0%, transparent 42%),
			linear-gradient(180deg, #131316 0%, #080B14 32%);
		pointer-events: none;
	}

	/* ─── 头部 ──────────────────────────────────────────── */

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
		background: linear-gradient(180deg, rgba(10, 10, 11, 0.94), rgba(10, 10, 11, 0.55));
		backdrop-filter: blur(14px);
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.06);
	}

	.header-title {
		flex: 1;
		min-width: 0;
		color: #E8E8EB;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1.2;
		/* 超长标题省略 */
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* ─── 滚动内容 ──────────────────────────────────────── */

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: var(--real-vh, 100lvh);
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding-top: calc(120rpx + env(safe-area-inset-top));
		padding-left: 0;
		padding-right: 0;
	}

	.bottom-pad {
		height: calc(60rpx + env(safe-area-inset-bottom));
	}

	/* ─── 主图 ──────────────────────────────────────────── */

	.hero-img-wrap {
		width: 100%;
		overflow: hidden;
		/* 主图不再贴着页头通栏，收进卡片里与信息卡同一圆角语言 */
		border-radius: 0 0 16px 16px;
	}

	.hero-img {
		display: block;
		width: 100%;
	}

	.hero-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 360rpx;
		background: #19191C;
	}

	/* ─── 信息卡片 ──────────────────────────────────────── */

	.info-card {
		margin: 24rpx 28rpx 0;
		padding: 32rpx;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 16px;
		background: linear-gradient(180deg, #17171A 0%, #121214 100%);
	}

	.info-title-row {
		display: flex;
		align-items: flex-start;
		gap: 16rpx;
	}

	.info-title {
		flex: 1;
		min-width: 0;
		color: #E8E8EB;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1.45;
	}

	.hot-chip {
		flex-shrink: 0;
		padding: 6rpx 14rpx;
		border-radius: 999rpx;
		background: rgba(122, 172, 207, 0.16);
		margin-top: 4rpx;
	}

	.hot-chip-text {
		color: #9DD5E1;
		font-size: 21rpx;
		font-weight: 600;
		letter-spacing: 0.5rpx;
	}

	.divider {
		height: 1rpx;
		background: rgba(255, 255, 255, 0.06);
		margin: 24rpx 0;
	}

	.info-hint {
		color: rgba(232, 232, 235, 0.6);
		font-size: 24rpx;
		font-weight: 400;
		line-height: 1.6;
	}

	/* ─── 参与按钮 ──────────────────────────────────────── */

	.action-area {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
		margin: 32rpx 28rpx 0;
	}

	.join-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		width: 100%;
		height: 96rpx;
		border-radius: 14rpx;
		background: linear-gradient(180deg, #8FD1DF 0%, #7AACCF 100%);
	}

	.join-btn:active {
		opacity: 0.88;
		transform: scale(0.99);
	}

	.join-btn-text {
		color: #0B111A;
		font-size: 30rpx;
		font-weight: 700;
	}

	.join-hint {
		color: rgba(232, 232, 235, 0.42);
		font-size: 21rpx;
		font-weight: 400;
		text-align: center;
	}

	/* ─── 响应式 ────────────────────────────────────────── */

	@media screen and (min-width: 99999px) {
		.page-header {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}

		.info-card,
		.action-area {
			margin-left: 40rpx;
			margin-right: 40rpx;
		}
	}
</style>
