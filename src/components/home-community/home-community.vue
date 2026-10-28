<!--
	首页社群入口。

	渠道来自 utils/social-channels.js 的同一份定义（PC 页脚也用它），
	渲染哪几个完全由 gameBaseSet.base 的 *_server 决定，没配的不出现；
	一个都没配就整块不渲染。

	只有一排图标：不带标题、不带文字标签、不套 panel 底卡 ——
	图标本身自带品牌色和形状，已经足够认，加壳反而在首页多出一层框。
-->
<template>
	<view v-if="channels.length" class="hcm">
		<view class="hcm-list">
			<view
				v-for="item in channels"
				:key="item.key"
				class="hcm-item"
				@tap="open(item)"
			>
				<image
					:class="['hcm-icon', { 'is-square': item.square }]"
					:src="item.icon"
					mode="aspectFit"
				></image>
			</view>
		</view>
	</view>
</template>

<script>
	import { buildSocialChannels, normalizeSocialUrl } from '@/utils/social-channels.js'

	export default {
		name: 'HomeCommunity',
		props: {
			// gameBaseSet.base，由首页传进来，组件本身不订阅
			base: {
				type: Object,
				default: () => ({})
			}
		},
		computed: {
			channels() {
				return buildSocialChannels(this.base)
			}
		},
		methods: {
			open(item) {
				if (!item) return
				// 后台可能只填手机号或 @用户名，补全逻辑与右侧浮标、PC 页脚共用
				const url = normalizeSocialUrl(item.key, item.url)
				if (!url) return
				// #ifdef H5
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
					return
				}
				// #endif
				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
					return
				}
				// #endif
				uni.setClipboardData({ data: url })
			}
		}
	}
</script>

<style scoped>
	/*
		上下几乎不留白：这排图标和上下模块之间的间距由首页容器的 gap 给（实测 15.5px），
		自己再垫 20rpx 就等于双份，图标行会被撑出近一倍的高度。
	*/
	.hcm {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 4rpx 0;
	}

	/*
		居中聚拢 + 固定间距的紧凑排法。渠道数量由后台 *_server 决定（可到 6 个），
		原来 space-between 首尾贴边的排法会把整行摊满屏宽，数量少时中间空一大块，
		数量多时又显得散；固定间距对任意数量都成立，也不再需要 is-sparse 分档。
	*/
	.hcm-list {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 30rpx;
		width: 100%;
	}

	.hcm-item {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
	}

	/* 图标 SVG 自带品牌底色，不再垫白底 */
	.hcm-icon {
		width: 84rpx;
		height: 84rpx;
		border-radius: 50%;
	}

	/* Instagram 图标本身是圆角方形，不做圆形裁切（同右侧浮标与 invite 页） */
	.hcm-icon.is-square {
		border-radius: 20rpx;
	}
</style>
