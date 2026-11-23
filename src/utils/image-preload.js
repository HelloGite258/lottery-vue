/**
 * 静态图片预热：提前下载 + 解码
 *
 * 为什么需要：
 *   弹层（首充、签到等）都是 `v-if` 挂载的，图片节点进入 DOM 的那一刻浏览器
 *   才发第一个请求。所以必然是「文字先出、图片后补」——文字数据在内存里，
 *   图片却要从零走「请求 → 下载 → 解码 → 栅格化」。
 *   这里把请求起点提前到用户看不见的时候（接口返回后 / 页面空闲），
 *   弹层打开时直接命中缓存与已解码的位图，第一帧就是完整的。
 *
 * 注意：这是「后台把活干完」，不是「让用户等着」。不要用它去做显隐门控，
 *   否则用户点开弹层先看到一块空遮罩，观感更差。
 *
 * new Image() 在浏览器里是低优先级请求，不会抢首屏的 CSS / JS。
 */

/* 同一批素材只真正跑一次：多个入口重复调用时共享同一个 Promise */
const registry = new Map()

function loadOne(url) {
	return new Promise((resolve) => {
		if (typeof Image === 'undefined') {
			resolve()
			return
		}
		const img = new Image()
		img.onload = () => {
			// AVIF 解码比 PNG / WebP 贵，把解码成本也提前付掉
			if (typeof img.decode === 'function') img.decode().then(resolve, resolve)
			else resolve()
		}
		img.onerror = resolve
		img.src = url
		// 已在缓存里时不会再触发 onload 的「加载完成」分支，同步兜一次，省掉一帧空窗
		if (img.complete && img.naturalWidth) resolve()
	})
}

/**
 * @param {string[]} urls 要预热的图片地址
 * @returns {Promise<void>} 全部结束（含失败）后 resolve，永不 reject
 */
export function preloadImages(urls) {
	if (!urls || !urls.length) return Promise.resolve()
	const key = urls.join('|')
	if (!registry.has(key)) {
		registry.set(key, Promise.all(urls.map(loadOne)).catch(() => {}))
	}
	return registry.get(key)
}
