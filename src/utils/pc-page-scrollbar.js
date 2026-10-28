export const PC_PAGE_SCROLL_CLASS = 'pc-home-scroll'
const PC_SCROLL_STYLE_ID = 'pc-home-scroll-style'

const PC_SCROLLBAR_CSS = `
html.pc-home-scroll,
html.pc-home-scroll body,
html.pc-home-scroll #app,
html.pc-home-scroll .app-shell,
html.pc-home-scroll .index-page,
html.pc-home-scroll .page {
	scrollbar-width: thin;
	scrollbar-color: rgba(var(--th-accent-rgb), 0.45) rgba(var(--th-ink-rgb), 0.06);
}

html.pc-home-scroll ::-webkit-scrollbar,
html.pc-home-scroll *::-webkit-scrollbar {
	width: 8px;
	height: 8px;
}

html.pc-home-scroll ::-webkit-scrollbar-track,
html.pc-home-scroll *::-webkit-scrollbar-track {
	background: rgba(var(--th-ink-rgb), 0.06);
	border-radius: 4px;
}

html.pc-home-scroll ::-webkit-scrollbar-thumb,
html.pc-home-scroll *::-webkit-scrollbar-thumb {
	background: rgba(var(--th-accent-rgb), 0.45);
	border-radius: 4px;
}

html.pc-home-scroll ::-webkit-scrollbar-thumb:hover,
html.pc-home-scroll *::-webkit-scrollbar-thumb:hover {
	background: rgba(var(--th-accent-rgb), 0.62);
}

html.pc-home-scroll .pc-tris-page-x-bar {
	overflow-x: scroll !important;
	scrollbar-width: thin;
	scrollbar-color: rgba(var(--th-accent-rgb), 0.55) rgba(var(--th-ink-rgb), 0.08);
}

html.pc-home-scroll .pc-tris-page-x-bar::-webkit-scrollbar {
	display: block !important;
	-webkit-appearance: none;
	height: 10px !important;
}

html.pc-home-scroll .pc-tris-page-x-bar::-webkit-scrollbar:horizontal {
	height: 10px !important;
}

html.pc-home-scroll .pc-tris-page-x-bar::-webkit-scrollbar-thumb {
	background: rgba(var(--th-accent-rgb), 0.55);
	border-radius: 5px;
}

html.pc-home-scroll .pc-tris-page-x-bar::-webkit-scrollbar-track {
	background: rgba(var(--th-ink-rgb), 0.08);
	border-radius: 5px;
}

.pc-tris-back-top-fab {
	position: fixed;
	right: 24px;
	top: 50%;
	bottom: auto;
	z-index: 99999;
	display: none;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 2px;
	width: 56px;
	min-width: 56px;
	height: 56px;
	padding: 0;
	margin: 0;
	border: 1px solid var(--th-icon-primary);
	border-radius: 14px;
	background: #edf6ef;
	color: var(--th-icon-primary);
	font-size: 13px;
	font-weight: 700;
	font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
	line-height: 1;
	cursor: pointer;
	box-shadow: 0 8px 22px rgba(var(--th-icon-primary-rgb), 0.18);
	transform: translateY(-50%);
	transition:
		transform 0.22s ease,
		border-color 0.22s ease,
		box-shadow 0.22s ease,
		background 0.22s ease;
}

.pc-tris-back-top-fab:hover {
	transform: translateY(calc(-50% - 3px));
	border-color: var(--th-icon-primary);
	background: #e2f0e5;
	box-shadow: 0 12px 28px rgba(var(--th-icon-primary-rgb), 0.24);
}

.pc-tris-back-top-fab:active {
	transform: translateY(-50%) scale(0.94);
}

/* Tawk 聊天窗的尺寸不在这里管：它每条样式都是内联 !important，样式表压不过，
   统一由 utils/pc-tawk-window.js 用 style.setProperty(..., 'important') 覆盖 */

.pc-tris-back-top-fab:focus-visible {
	outline: none;
	border-color: var(--th-accent);
	box-shadow:
		0 0 0 3px rgba(var(--th-accent-rgb), 0.22),
		0 8px 24px rgba(var(--th-shadow-rgb), 0.4);
}

.pc-tris-back-top-fab-icon {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 20px;
	height: 20px;
}

.pc-tris-back-top-fab-icon svg {
	display: block;
	width: 20px;
	height: 20px;
}

.pc-tris-back-top-fab-label {
	display: block;
	padding: 0;
	margin: 0;
	color: var(--th-icon-primary);
	font-size: 10px;
	font-weight: 850;
	line-height: 1;
	letter-spacing: 0.02em;
	white-space: nowrap;
}
`

const PC_BACK_TOP_FAB_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 19V5M6 11l6-6 6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'

const PC_BACK_TOP_FAB_SELECTOR = '#pc-tris-back-top-fab, #pc-home-back-top-fab, .pc-tris-back-top-fab, .pc-home-back-top-fab'

export function getPcPageScrollTop() {
	if (typeof window === 'undefined') return 0
	const values = [
		window.scrollY,
		window.pageYOffset,
		document.documentElement && document.documentElement.scrollTop,
		document.body && document.body.scrollTop
	]
	const pageBody = typeof document !== 'undefined'
		? (document.querySelector('.app-shell') || document.querySelector('uni-page-body'))
		: null
	const pageWrapper = typeof document !== 'undefined'
		? (document.querySelector('.index-page') || document.querySelector('uni-page-wrapper'))
		: null
	const appEl = typeof document !== 'undefined' ? document.querySelector('#app') : null
	if (pageBody) values.push(pageBody.scrollTop)
	if (pageWrapper) values.push(pageWrapper.scrollTop)
	if (appEl) values.push(appEl.scrollTop)
	return values.reduce((max, value) => Math.max(max, Number(value) || 0), 0)
}

export function scrollPcPageToTop(options = {}) {
	if (typeof window === 'undefined') return
	const behavior = options.behavior || 'smooth'
	const scrollOpts = { top: 0, left: 0, behavior }
	window.scrollTo(scrollOpts)
	const roots = [
		document.documentElement,
		document.body,
		document.querySelector('.app-shell'),
		document.querySelector('.index-page'),
		document.querySelector('#app')
	].filter(Boolean)
	roots.forEach((el) => {
		if (typeof el.scrollTo === 'function') {
			el.scrollTo(scrollOpts)
		} else {
			el.scrollTop = 0
		}
	})
}

export function createPcBackTopFab({
	id,
	rootSelector,
	label,
	onScrollTop,
	shouldShow,
	minWidth = 900,
	placementClass = ''
}) {
	let fab = null
	let syncHandler = null
	let scrollBindings = []
	let currentLabel = label
	let currentPlacementClass = placementClass

	function applyFabMeta(button) {
		button.className = 'pc-tris-back-top-fab'
		if (currentPlacementClass) {
			button.classList.add(currentPlacementClass)
		}
		button.setAttribute('aria-label', currentLabel)
		button.title = currentLabel
	}

	function buildFab() {
		const button = document.createElement('button')
		button.id = id
		button.type = 'button'
		applyFabMeta(button)

		const icon = document.createElement('span')
		icon.className = 'pc-tris-back-top-fab-icon'
		icon.setAttribute('aria-hidden', 'true')
		icon.innerHTML = PC_BACK_TOP_FAB_ICON_SVG
		const labelEl = document.createElement('span')
		labelEl.className = 'pc-tris-back-top-fab-label'
		labelEl.textContent = currentLabel
		button.appendChild(icon)
		button.appendChild(labelEl)

		button.addEventListener('click', (event) => {
			event.preventDefault()
			event.stopPropagation()
			if (typeof onScrollTop === 'function') onScrollTop()
		})
		return button
	}

	function sync() {
		if (!fab) return
		if (!canUseDom() || !document.querySelector(rootSelector)) {
			unmount()
			return
		}
		if (window.innerWidth < minWidth) {
			fab.style.display = 'none'
			return
		}
		fab.style.display = typeof shouldShow === 'function' && shouldShow() ? 'flex' : 'none'
	}

	function attachScrollListeners() {
		syncHandler = () => sync()
		const scrollTargets = [
			window,
			document,
			document.documentElement,
			document.body,
			document.querySelector('.app-shell'),
			document.querySelector('.index-page'),
			document.querySelector('#app')
		].filter(Boolean)
		const bound = new Set()
		scrollTargets.forEach((target) => {
			if (bound.has(target)) return
			bound.add(target)
			if (target === window) {
				target.addEventListener('scroll', syncHandler, { passive: true })
				target.addEventListener('resize', syncHandler)
				scrollBindings.push({ target, handler: syncHandler, type: 'window' })
				return
			}
			if (target === document) {
				target.addEventListener('scroll', syncHandler, { passive: true, capture: true })
				scrollBindings.push({ target, handler: syncHandler, type: 'document-capture' })
				return
			}
			target.addEventListener('scroll', syncHandler, { passive: true })
			scrollBindings.push({ target, handler: syncHandler, type: 'scroll' })
		})
	}

	function detachScrollListeners() {
		scrollBindings.forEach(({ target, handler, type }) => {
			if (type === 'window') {
				target.removeEventListener('scroll', handler)
				target.removeEventListener('resize', handler)
				return
			}
			if (type === 'document-capture') {
				target.removeEventListener('scroll', handler, { capture: true })
				return
			}
			target.removeEventListener('scroll', handler)
		})
		scrollBindings = []
		syncHandler = null
	}

	function mount() {
		unmount()
		if (!canUseDom() || typeof window === 'undefined') return
		if (window.innerWidth < minWidth) return
		if (!document.querySelector(rootSelector)) return

		fab = document.getElementById(id)
		if (!fab) {
			fab = buildFab()
			document.body.appendChild(fab)
		} else {
			const labelEl = fab.querySelector('.pc-tris-back-top-fab-label')
			if (labelEl) labelEl.textContent = currentLabel
			applyFabMeta(fab)
		}

		fab.style.bottom = ''
		fab.style.right = ''
		fab.style.left = ''

		attachScrollListeners()
		sync()
	}

	function unmount() {
		detachScrollListeners()
		if (fab && fab.parentNode) {
			fab.parentNode.removeChild(fab)
		}
		fab = null
	}

	function setLabel(nextLabel) {
		currentLabel = nextLabel
		if (fab) {
			const labelEl = fab.querySelector('.pc-tris-back-top-fab-label')
			if (labelEl) labelEl.textContent = nextLabel
			fab.setAttribute('aria-label', nextLabel)
			fab.title = nextLabel
		}
	}

	return { mount, unmount, sync, setLabel }
}

function canUseDom() {
	return typeof document !== 'undefined' && document.documentElement
}

function ensureScrollbarStyle() {
	if (!canUseDom()) return
	let style = document.getElementById(PC_SCROLL_STYLE_ID)
	if (!style) {
		style = document.createElement('style')
		style.id = PC_SCROLL_STYLE_ID
		style.type = 'text/css'
		document.head.appendChild(style)
	}
	style.textContent = PC_SCROLLBAR_CSS
}

function removeScrollbarStyle() {
	if (!canUseDom()) return
	const style = document.getElementById(PC_SCROLL_STYLE_ID)
	if (style && style.parentNode) {
		style.parentNode.removeChild(style)
	}
}

export function removeAllPcBackTopFabs() {
	if (!canUseDom()) return
	document.querySelectorAll(PC_BACK_TOP_FAB_SELECTOR).forEach((el) => {
		if (el.parentNode) {
			el.parentNode.removeChild(el)
		}
	})
}

export function removeAllPcTrisBackTopFabs() {
	removeAllPcBackTopFabs()
}

export function enablePcPageScrollbar() {
	if (!canUseDom()) return
	ensureScrollbarStyle()
	document.documentElement.classList.add(PC_PAGE_SCROLL_CLASS)
	document.body && document.body.classList.add(PC_PAGE_SCROLL_CLASS)
}

export function disablePcPageScrollbar() {
	if (!canUseDom()) return
	document.documentElement.classList.remove(PC_PAGE_SCROLL_CLASS)
	document.body && document.body.classList.remove(PC_PAGE_SCROLL_CLASS)
	removeScrollbarStyle()
}

export function syncPcPageScrollbar(enabled) {
	if (enabled) {
		enablePcPageScrollbar()
		return
	}
	disablePcPageScrollbar()
}
