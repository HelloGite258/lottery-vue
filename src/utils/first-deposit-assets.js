/**
 * 首充弹窗素材清单
 *
 * 见 utils/image-preload.js：提前下载 + 解码，弹窗打开时第一帧就是完整的。
 * 素材总量约 85KB（最大 gift.avif 46KB），比弹层本身的数据请求还轻。
 */

import { preloadImages } from './image-preload.js'

const ASSET_URLS = [
	'/static/home/shouchong/h5-bg.avif',       // 卡片底 / 绿色发光框（CSS background）
	'/static/home/shouchong/h5-gift-bg.avif',  // 礼盒背后的放射光
	'/static/home/shouchong/gift.avif',        // 礼盒本体（最大一张）
	'/static/home/shouchong/tit-es.png',       // 西语标题烧字图
	'/static/home/shouchong/coin-l.avif',      // 左右金币
	'/static/home/shouchong/ht-es.avif',       // Caliente 炸标
	'/static/home/shouchong/bg-total-n.avif',  // 合计栏底图（CSS background）
	'/static/home/shouchong/h5-btn.avif'       // CTA 按钮底图（CSS background）
]

export function preloadFirstDepositAssets() {
	return preloadImages(ASSET_URLS)
}
