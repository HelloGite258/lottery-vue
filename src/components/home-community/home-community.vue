<!--
	首页社群入口。

	渠道来自 utils/social-channels.js 的同一份定义（PC 页脚也用它），
	渲染哪几个完全由 gameBaseSet.base 的 *_server 决定，没配的不出现；
	一个都没配就整块不渲染。

	版式：左右并排的等宽按钮（图标 + 渠道名），不再是一排居中聚拢的裸图标。
	裸图标中间挤两个、两边空一大截，看不出来是可以点的；做成按钮后左侧 WhatsApp、
	右侧 Telegram，各自占半屏，点击区域也够大。
	渠道数量由后台决定（1~6）：单个 → 独占整行；双数 → 每行两个；奇数 → 最后一个独占整行。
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
				<text class="hcm-label">{{ item.label }}</text>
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
		上下几乎不留白：这排按钮和上下模块之间的间距由首页容器的 gap 与 lobby-divider 给，
		自己再垫 20rpx 就等于双份，按钮行会被撑出近一倍的高度。
	*/
	.hcm {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		width: 100%;
		padding: 4rpx 0;
	}

	.hcm-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16rpx;
		width: 100%;
	}

	/* 只有一个渠道时独占整行；3/5 个时最后那个也别半拉子留个洞 */
	.hcm-item:only-child,
	.hcm-item:last-child:nth-child(odd) {
		grid-column: 1 / -1;
	}

	/* 次级入口：中性底色 + 细描边，不用品牌色铺底，也不描金（两枚并排已经够醒目） */
	.hcm-item {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		box-sizing: border-box;
		min-width: 0;
		height: 88rpx;
		padding: 0 16rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		border-radius: 18rpx;
		background: rgba(255, 255, 255, 0.035);
		transition: background-color 160ms ease;
	}

	.hcm-item:active {
		background: rgba(255, 255, 255, 0.075);
	}

	/* 图标 SVG 自带品牌底色，不垫白底 */
	.hcm-icon {
		flex: none;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
	}

	/* Instagram 图标本身是圆角方形，不做圆形裁切（同右侧浮标与 invite 页） */
	.hcm-icon.is-square {
		border-radius: 12rpx;
	}

	/* X (Twitter) 这类长名字在半个屏宽里会顶到边，省略号收尾 */
	.hcm-label {
		min-width: 0;
		overflow: hidden;
		color: #A0AABB;
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
