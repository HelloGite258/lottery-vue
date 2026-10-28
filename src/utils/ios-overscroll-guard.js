/**
 * 抑制 iOS Safari 文档级弹性下拉（系统「下拉刷新」）。
 *
 * 原则：宁可漏拦刷新，也不要掐死横滑。
 * - 手势轴向锁定；接近斜向时优先判为横向，整段手势不再 preventDefault
 * - 未判定轴向前绝不拦截
 * - 仅在「明确纵向 + 向下拉 + 所有纵向容器已到顶」时拦截
 */

function isAppleTouchDevice() {
	if (typeof navigator === 'undefined') return false
	const ua = navigator.userAgent || ''
	if (/iP(hone|od|ad)/.test(ua)) return true
	return navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1
}

function isEditableTarget(el) {
	if (!el || el === document || el === document.documentElement) return false
	let node = el.nodeType === 3 ? el.parentElement : el
	while (node && node !== document.body) {
		const tag = (node.tagName || '').toLowerCase()
		if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
		if (node.isContentEditable) return true
		node = node.parentElement
	}
	return false
}

function overflowAllows(value) {
	return value === 'auto' || value === 'scroll' || value === 'overlay'
}

function canScrollY(el) {
	if (!el || el === document.body || el === document.documentElement) return false
	try {
		const style = window.getComputedStyle(el)
		if (!overflowAllows(style.overflowY)) return false
		return el.scrollHeight > el.clientHeight + 1
	} catch (e) {
		return false
	}
}

function canScrollX(el) {
	if (!el || el === document.body || el === document.documentElement) return false
	try {
		const style = window.getComputedStyle(el)
		if (!overflowAllows(style.overflowX)) return false
		return el.scrollWidth > el.clientWidth + 1
	} catch (e) {
		return false
	}
}

function hasHorizontalScroller(target) {
	let el = target && target.nodeType === 3 ? target.parentElement : target
	while (el && el !== document.body && el !== document.documentElement) {
		if (canScrollX(el)) return true
		el = el.parentElement
	}
	return false
}

function allVerticalScrollersAtTop(target) {
	let el = target && target.nodeType === 3 ? target.parentElement : target
	while (el && el !== document.body && el !== document.documentElement) {
		if (canScrollY(el) && el.scrollTop > 0) return false
		el = el.parentElement
	}
	const root = document.documentElement
	const docTop = window.pageYOffset || root.scrollTop || document.body.scrollTop || 0
	return docTop <= 0
}

/**
 * @returns {() => void} dispose
 */
export function enableIosOverscrollGuard() {
	if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}
	if (window.__iosOverscrollGuardOn) return window.__iosOverscrollGuardDispose || (() => {})

	document.documentElement.classList.add('h5-overscroll-none')

	if (!isAppleTouchDevice()) {
		window.__iosOverscrollGuardOn = true
		window.__iosOverscrollGuardDispose = () => {
			document.documentElement.classList.remove('h5-overscroll-none')
			window.__iosOverscrollGuardOn = false
		}
		return window.__iosOverscrollGuardDispose
	}

	const AXIS_THRESHOLD = 10
	// |dx| >= |dy| * HORIZ_BIAS → 判横向。0.5 约等于 45° 及更平都算横滑
	const HORIZ_BIAS = 0.5
	// 手指落在可横滑容器上时，要更「竖直」才锁纵向，避免斜滑品牌条被掐
	const HORIZ_NESTED_BIAS = 0.35

	let startX = 0
	let startY = 0
	/** @type {null | 'x' | 'y'} */
	let axis = null
	let touchInHScroll = false

	const onTouchStart = (e) => {
		if (!e.touches || e.touches.length !== 1) return
		startX = e.touches[0].clientX
		startY = e.touches[0].clientY
		axis = null
		touchInHScroll = hasHorizontalScroller(e.target)
	}

	const onTouchMove = (e) => {
		if (!e.touches || e.touches.length !== 1) return
		const root = document.documentElement
		if (root.classList.contains('auth-kb-scroll')) return
		if (root.classList.contains('pc-home-scroll')) return
		if (isEditableTarget(e.target)) return

		const deltaX = e.touches[0].clientX - startX
		const deltaY = e.touches[0].clientY - startY
		const ax = Math.abs(deltaX)
		const ay = Math.abs(deltaY)

		// 未锁轴向：小幅抖动不拦截；一旦有足够位移再判定
		if (!axis) {
			if (ax < AXIS_THRESHOLD && ay < AXIS_THRESHOLD) return
			const bias = touchInHScroll || hasHorizontalScroller(e.target) ? HORIZ_NESTED_BIAS : HORIZ_BIAS
			axis = ax >= ay * bias ? 'x' : 'y'
		}

		// 横滑（含斜向被判成横的）整段手势放行，绝不能 preventDefault
		if (axis === 'x') return

		// 只拦「向下拉」触发的系统刷新；上推到底不拦
		if (deltaY <= 0) return
		if (!allVerticalScrollersAtTop(e.target)) return

		if (e.cancelable !== false) e.preventDefault()
	}

	const onTouchEnd = () => {
		axis = null
		touchInHScroll = false
	}

	document.addEventListener('touchstart', onTouchStart, { capture: true, passive: true })
	document.addEventListener('touchmove', onTouchMove, { capture: true, passive: false })
	document.addEventListener('touchend', onTouchEnd, { capture: true, passive: true })
	document.addEventListener('touchcancel', onTouchEnd, { capture: true, passive: true })

	const dispose = () => {
		document.removeEventListener('touchstart', onTouchStart, { capture: true })
		document.removeEventListener('touchmove', onTouchMove, { capture: true })
		document.removeEventListener('touchend', onTouchEnd, { capture: true })
		document.removeEventListener('touchcancel', onTouchEnd, { capture: true })
		document.documentElement.classList.remove('h5-overscroll-none')
		window.__iosOverscrollGuardOn = false
		window.__iosOverscrollGuardDispose = null
	}

	window.__iosOverscrollGuardOn = true
	window.__iosOverscrollGuardDispose = dispose
	return dispose
}
