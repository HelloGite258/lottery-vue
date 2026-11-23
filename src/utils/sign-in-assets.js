/**
 * 签到（SignInActiveDetail）素材清单
 *
 * 见 utils/image-preload.js：提前下载 + 解码。
 * 这页是 v-if 挂载的整屏弹层，主视觉 bg.avif（40KB）和奖励图标 cash.avif（51KB）
 * 都比较大，不预热就会「文字先排好、背景后补一块」。
 * 三个入口共用：首页横幅、活动中心卡片、活动中心页签。
 */

import { preloadImages } from './image-preload.js'

const ASSET_URLS = [
	'/static/home/qiandao/bg.avif',            // 顶部主视觉底图（CSS background）
	'/static/home/qiandao/cash.avif',          // 奖励图标（最大一张，51KB）
	'/static/home/qiandao/font_bg.avif',       // 标题背光（CSS background）
	'/static/active/sign-in-chain.svg'         // 连续签到链条节点（矢量，351B）
]

export function preloadSignInAssets() {
	return preloadImages(ASSET_URLS)
}
