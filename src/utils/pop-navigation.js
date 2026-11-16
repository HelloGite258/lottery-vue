/**
 * 浏览器「前进 / 后退」导航标记。
 *
 * iOS Safari 的左滑返回、右滑前进都是浏览器原生手势，走的是 history 的
 * popstate，不会经过我们的 navigateTo/navigateBack 封装。这类导航的特点是：
 * 目标页多半是 keep-alive 缓存页，DOM 一挂回去就应该是瞬时的——如果再套一层
 * 淡入 / 横向滑动转场，用户看到的就是「页面闪一下像刷新了」。
 *
 * 所以：popstate 时打一个时间戳，路由变化时由 Main.vue 消费掉，转场直接关掉。
 */

let popAt = 0

export function installPopNavigationTracker() {
	if (typeof window === 'undefined') return
	if (window.__wbPopNavBound) return
	window.__wbPopNavBound = true
	// 用捕获阶段，保证比业务里的 popstate 处理更早拿到事件
	try {
		if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
	} catch (error) {}
	window.addEventListener(
		'popstate',
		() => {
			popAt = Date.now()
			const root = document.documentElement
			root.classList.add('history-nav')
			// 手势结束那一帧就会画出转场。类名必须在这一帧就在，下一帧再摘。
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					root.classList.remove('history-nav')
				})
			})
			// rAF 在 iOS 页面被冻结时不会回调，补一个定时器兜底，避免类残留。
			setTimeout(() => root.classList.remove('history-nav'), 200)
		},
		true
	)
}

/**
 * 消费一次「这次路由变化来自前进/后退手势」的标记。
 * 一次 popstate 只对应一次路由变化，所以取完即清，避免误伤后续的点击跳转。
 */
export function consumePopNavigation(maxAgeMs = 1200) {
	// html.history-nav 会（用 !important）关掉 .page-view 的 transition/transform。
	// 正常流程靠两帧 rAF 摘掉，但 iOS 页面被冻结、或 popstate 之后立刻切到后台时
	// rAF 可能不执行，类会一直留在 <html> 上——之后每次点底栏都变成硬切（闪）。
	// 任何一次路由变化都顺手清一次，保证不会残留。
	if (typeof document !== 'undefined') {
		document.documentElement.classList.remove('history-nav')
	}
	if (!popAt) return false
	const fresh = Date.now() - popAt <= maxAgeMs
	popAt = 0
	return fresh
}
