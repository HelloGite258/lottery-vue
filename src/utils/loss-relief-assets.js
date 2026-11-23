/**
 * 亏损救济金（LossReliefActiveDetail）素材清单
 *
 * 见 utils/image-preload.js：提前下载 + 解码。
 * 这页是 v-if 挂载的整屏弹层，contact.avif（51KB 那张插画）不预热的话，
 * 打开时会先把文案和按钮排好、背景后补一块。
 */

import { preloadImages } from './image-preload.js'

const ASSET_URLS = [
	'/static/home/kuisun/contact.avif',   // 中部关系图 / 主插画（CSS background，最大一张）
	'/static/home/kuisun/head_12.avif',   // 顶部 logo
	'/static/home/kuisun/text_bg.avif'    // 文案背板（CSS background）
]

export function preloadLossReliefAssets() {
	return preloadImages(ASSET_URLS)
}
