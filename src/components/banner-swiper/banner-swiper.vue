<template>
	<swiper
		:class="['banner-swiper', variant]"
		:style="swiperStyle"
		:autoplay="autoplay"
		:circular="banners.length > 1"
		:indicator-dots="banners.length > 1"
		indicator-color="rgba(255,255,255,0.45)"
		indicator-active-color="#D2141A"
		:interval="interval"
		:duration="duration"
		@change="handleChange"
	>
		<swiper-item v-for="banner in banners" :key="banner.id">
			<view class="banner-slide" @click="handleTap(banner)">
				<image
					v-if="banner.imageUrl"
					class="banner-image"
					:src="banner.imageUrl"
					:mode="imageMode"
					@load="handleImageLoad"
				></image>
				<view v-else class="banner-empty"></view>
			</view>
		</swiper-item>
	</swiper>
</template>

<script>
	export default {
		name: 'BannerSwiper',
		props: {
			banners: {
				type: Array,
				default: () => []
			},
			variant: {
				type: String,
				default: 'mobile'
			},
			autoplay: {
				type: Boolean,
				default: true
			},
			interval: {
				type: Number,
				default: 3500
			},
			duration: {
				type: Number,
				default: 400
			}
		},
		data() {
			return {
				pcSwiperHeight: 0
			}
		},
		computed: {
			imageMode() {
				return this.variant === 'pc' ? 'widthFix' : 'aspectFill'
			},
			swiperStyle() {
				if (this.variant !== 'pc' || !this.pcSwiperHeight) return {}
				return {
					height: `${this.pcSwiperHeight}px`
				}
			}
		},
		methods: {
			handleImageLoad(event) {
				if (this.variant !== 'pc') return
				const detail = (event && event.detail) || {}
				const imgWidth = Number(detail.width)
				const imgHeight = Number(detail.height)
				if (!imgWidth || !imgHeight) return

				this.$nextTick(() => {
					const query = uni.createSelectorQuery().in(this)
					query.select('.banner-swiper.pc').boundingClientRect((rect) => {
						if (!rect || !rect.width) return
						this.pcSwiperHeight = Math.max(1, Math.round(rect.width * imgHeight / imgWidth))
					}).exec()
				})
			},
			handleChange(event) {
				this.$emit('change', event.detail.current)
			},
			handleTap(banner) {
				if (!banner || !banner.linkUrl) {
					return
				}

				if (/^https?:\/\//.test(banner.linkUrl)) {
					// #ifdef H5
					window.open(banner.linkUrl, '_blank')
					// #endif
					return
				}

				if (banner.linkUrl.indexOf('/') === -1) {
					return
				}

				uni.navigateTo({
					url: banner.linkUrl
				})
			}
		}
	}
</script>

<style>
	.banner-swiper {
		width: 100%;
		overflow: hidden;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		border-radius: 16rpx;
		background: var(--th-dk-07111c);
	}

	.banner-swiper.mobile {
		height: 308rpx;
	}

	.banner-swiper.pc {
		min-height: 350px;
		border-width: 1px;
		border-radius: 8px;
	}

	.banner-swiper.pc .banner-slide {
		height: auto;
	}

	.banner-swiper.pc .banner-image {
		display: block;
		height: auto;
	}

	.banner-slide,
	.banner-image,
	.banner-empty {
		width: 100%;
		height: 100%;
	}

	.banner-empty {
		background: linear-gradient(135deg, var(--th-dk-07111c), var(--th-dk-0b1a2b));
	}
</style>
