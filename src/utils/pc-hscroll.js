/** PC 鼠标左键拖动横向滚动。mouseup / blur 必须清掉监听，避免“点完拖不动也点不了”。 */
export function attachPcHScroll(vm, selector) {
	if (!vm || typeof document === 'undefined' || !selector) return function () {}
	const state = { drag: null, stopClick: null, stopClickTimer: null }

	function hosts() {
		const root = vm.$el
		if (!root || typeof root.querySelectorAll !== 'function') return []
		return Array.from(root.querySelectorAll(selector))
	}

	function lock(host) {
		if (!host || typeof host.getBoundingClientRect !== 'function') return
		const prevWidth = host.style.width
		const prevMax = host.style.maxWidth
		host.style.width = ''
		host.style.maxWidth = ''
		const rect = host.getBoundingClientRect()
		const viewW = (document.documentElement && document.documentElement.clientWidth) || window.innerWidth || 0
		const left = Math.max(rect.left, 0)
		const right = Math.min(rect.right, viewW)
		let limit = Math.floor(right - left)
		if (!(limit > 40)) limit = Math.floor(viewW)
		const inner = host.querySelector('.lobby-brand-row, .brand-row, .uni-scroll-view-content')
		const contentW = inner ? (inner.scrollWidth || inner.getBoundingClientRect().width || 0) : 0
		if (!(contentW > limit + 1)) {
			host.style.width = prevWidth
			host.style.maxWidth = prevMax
			return
		}
		host.style.boxSizing = 'border-box'
		host.style.display = 'block'
		host.style.width = limit + 'px'
		host.style.maxWidth = limit + 'px'
		host.style.minWidth = '0px'
		host.style.overflowX = 'auto'
		host.style.overflowY = 'hidden'
		host.querySelectorAll('.uni-scroll-view').forEach((node) => {
			node.style.maxWidth = '100%'
			node.style.minWidth = '0px'
			node.style.boxSizing = 'border-box'
		})
	}

	function resolve(host) {
		if (!host) return null
		const nodes = [host].concat(Array.from(host.querySelectorAll('.uni-scroll-view')))
		let best = null
		let bestOverflow = 0
		nodes.forEach((node) => {
			const overflow = node.scrollWidth - node.clientWidth
			if (overflow > bestOverflow + 1) {
				best = node
				bestOverflow = overflow
			}
		})
		return best || host
	}

	function hostFromEvent(e) {
		let target = e && e.target
		if (target && target.nodeType === 3) target = target.parentElement
		if (!target || typeof target.closest !== 'function') return null
		const host = target.closest(selector)
		const root = vm.$el
		if (!host || !root || typeof root.contains !== 'function' || !root.contains(host)) return null
		return host
	}

	function clearStopClick() {
		if (state.stopClickTimer) {
			clearTimeout(state.stopClickTimer)
			state.stopClickTimer = null
		}
		if (state.stopClick) {
			document.removeEventListener('click', state.stopClick, true)
			state.stopClick = null
		}
	}

	function clearDragListeners() {
		window.removeEventListener('mousemove', onMove)
		window.removeEventListener('mouseup', onUp)
		window.removeEventListener('blur', onUp)
		document.removeEventListener('mouseleave', onUp)
	}

	function onWheel(e) {
		const host = hostFromEvent(e)
		if (!host) return
		lock(host)
		const el = resolve(host)
		if (!el) return
		const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
		if (!delta) return
		if (e.preventDefault) e.preventDefault()
		el.scrollLeft += delta
	}

	function onDown(e) {
		if (!e || e.button !== 0) return
		const host = hostFromEvent(e)
		if (!host) return
		lock(host)
		const el = resolve(host)
		if (!el) return
		clearStopClick()
		state.drag = {
			el,
			host,
			startX: e.clientX,
			startScrollLeft: el.scrollLeft || 0,
			moved: false
		}
		host.classList.add('is-dragging')
		window.addEventListener('mousemove', onMove)
		window.addEventListener('mouseup', onUp)
		window.addEventListener('blur', onUp)
		document.addEventListener('mouseleave', onUp)
	}

	function onMove(e) {
		const drag = state.drag
		if (!drag || !e) return
		const deltaX = e.clientX - drag.startX
		if (Math.abs(deltaX) > 4) drag.moved = true
		if (drag.moved && e.preventDefault) e.preventDefault()
		drag.el.scrollLeft = drag.startScrollLeft - deltaX
	}

	function onUp() {
		const drag = state.drag
		if (drag && drag.host) drag.host.classList.remove('is-dragging')
		state.drag = null
		clearDragListeners()
		if (!drag || !drag.moved) return
		clearStopClick()
		const stopClick = (ev) => {
			ev.preventDefault()
			ev.stopPropagation()
			clearStopClick()
		}
		state.stopClick = stopClick
		document.addEventListener('click', stopClick, true)
		// 防止 click 未触发时拦截器永久挂着，导致后续点击全死
		state.stopClickTimer = setTimeout(clearStopClick, 80)
	}

	function onResize() {
		hosts().forEach(lock)
	}

	document.addEventListener('mousedown', onDown, true)
	document.addEventListener('wheel', onWheel, { passive: false, capture: true })
	window.addEventListener('resize', onResize)
	if (typeof vm.$nextTick === 'function') vm.$nextTick(() => hosts().forEach(lock))

	return function unbind() {
		clearStopClick()
		clearDragListeners()
		document.removeEventListener('mousedown', onDown, true)
		document.removeEventListener('wheel', onWheel, true)
		window.removeEventListener('resize', onResize)
		hosts().forEach((host) => host.classList.remove('is-dragging'))
	}
}
