import { preloadRoute } from '@/utils/route-progress.js'
import { APP_TAB_ROUTES } from '@/utils/tab-navigation.js'

/**
 * 首屏之后的页面 chunk 预热。
 *
 * uni-app 一页一个 chunk，第一次进某页要当场拉一个 JS + CSS。线上这些冷门 chunk
 * 在 CDN 边缘节点长期是冷的，一次回源约 1 秒——这就是「非底部导航的页面点开就卡」
 * 的来源（底部导航不卡，是因为 redirectTabWithProgress 里本来就会现场 preload）。
 * 趁首屏渲染完的空闲把高频页拉进缓存，点击时只剩组件挂载的开销。
 */

// 名单按站内跳转引用次数取的高频页，别贪多——预热本身也占带宽。
const WARMUP_ROUTES = [
	...Object.values(APP_TAB_ROUTES),
	'/auth',
	'/recharge',
	'/withdraw',
	'/bet-records',
	'/customer-service',
	// 28 选 5 投注页不在底部导航里，但首页游戏卡片是主要入口、点击量很高：
	// 不预热的话第一次点开要现场拉 chunk（CDN 冷节点回源约 1 秒），表现就是「点下去卡一下」。
	// 数据本身由 Main.vue 的 prefetchChispazoSessions 预取。
	'/hispazoo'
]

// 同时最多拉两个，其余排队，避免和首屏图片抢连接
const MAX_CONCURRENCY = 2

const warmed = new Set()

/**
 * 省流量模式和 2G 下不预热：这些用户按流量付费、或者本来就慢，
 * 替他们下载一批可能根本用不上的 chunk 是帮倒忙。
 */
function shouldWarmup() {
	if (typeof uni === 'undefined' || typeof uni.preloadPage !== 'function') return false

	// #ifdef H5
	if (typeof navigator !== 'undefined') {
		const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
		if (connection) {
			if (connection.saveData) return false
			if (connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g') return false
		}
	}
	// #endif

	return true
}

/**
 * 预热一批页面。重复调用安全：已热过的会跳过。
 * @param {string[]} urls 不传则用默认高频名单
 */
export function warmupRoutes(urls = WARMUP_ROUTES) {
	if (!shouldWarmup()) return

	const queue = (urls || []).filter((url) => url && !warmed.has(url))
	if (!queue.length) return

	let running = 0
	const next = () => {
		if (!queue.length || running >= MAX_CONCURRENCY) return
		const url = queue.shift()
		// 先标记再拉：万一被重复调用，不会对同一个 url 发两次请求
		warmed.add(url)
		running += 1
		preloadRoute(url, () => {
			running -= 1
			next()
		})
	}

	for (let i = 0; i < MAX_CONCURRENCY; i += 1) next()
}
