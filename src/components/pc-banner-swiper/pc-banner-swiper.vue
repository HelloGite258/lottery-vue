<template>
	<swiper
		class="pc-banner-swiper"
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
			<view class="pc-banner-slide" @click="handleTap(banner)">
				<image
					v-if="banner.imageUrl"
					class="pc-banner-image"
					:src="banner.imageUrl"
					mode="widthFix"
				></image>
				<view v-else class="pc-banner-empty"></view>
			</view>
		</swiper-item>
	</swiper>
</template>

<script>
	export default {
		name: 'PcBannerSwiper',
		props: {
			banners: {
				type: Array,
				default: () => []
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
		emits: ['change', 'tap'],
		methods: {
			handleChange(event) {
				this.$emit('change', event.detail.current)
			},
			handleTap(banner) {
				this.$emit('tap', banner)
			}
		}
	}
</script>

<style scoped>
	.pc-banner-swiper {
		box-sizing: border-box;
		width: 100%;
		height: auto;
		min-height: 0;
		overflow: hidden;
		background: #0a0a0a;
	}

	.pc-banner-slide,
	.pc-banner-empty {
		width: 100%;
	}

	.pc-banner-image {
		display: block;
		width: 100%;
	}

	.pc-banner-empty {
		height: 100%;
		background: transparent;
	}
</style>
