/**
 * 投注转盘 / 扭蛋机（BettingWheelActiveDetail）素材清单
 *
 * 见 utils/image-preload.js：提前下载 + 解码。
 * 这台机器是纯 jiqi 套件拼的（底座、球仓罩、立柱、出蛋口全部是 CSS background），
 * 不预热的话弹层滑上来时只有一排按钮，机身零件会一块一块往里补，
 * 而摇奖动画第一帧就要用球贴图，缺图会导致 canvas 先画空白球。
 *
 * 注意：jiqi/10.webp（56KB）不在清单里 —— 代码里没有任何地方引用它，是重构纯 jiqi
 * 机身时留下的废弃素材，别顺手加进来。
 * 奖池里的奖品图是接口下发的动态地址，没法预热，也不该预热。
 */

import { preloadImages } from './image-preload.js'

const ASSET_URLS = [
	'/static/home/touzhu/jiqi/5.webp',    // 球仓玻璃罩（最大一张 77KB）
	'/static/home/touzhu/jiqi/11.webp',   // 底座
	'/static/home/touzhu/jiqi/4.webp',    // 球仓下沿弧形接缝
	'/static/home/touzhu/jiqi/1.webp',    // 出蛋口
	'/static/home/touzhu/jiqi/2.webp',    // 右立柱
	'/static/home/touzhu/jiqi/3.webp',    // 左立柱
	'/static/home/touzhu/jiqi/6.webp',    // 球贴图（canvas）
	'/static/home/touzhu/jiqi/7.webp',    // 球贴图 / 中奖蛋（canvas + 吐蛋动画）
	'/static/home/touzhu/jiqi/8.webp',    // 球贴图（canvas）
	'/static/home/touzhu/jiqi/9.webp',    // 球贴图 / 未中蛋（canvas + 吐蛋动画）
	'/static/beijn/jingbi.png'            // 金币图标（canvas 计分动画）
]

export function preloadBettingWheelAssets() {
	return preloadImages(ASSET_URLS)
}
