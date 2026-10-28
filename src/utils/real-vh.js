/**
 * 页面壳高度。只在这里写 --real-vh。
 *
 * iPhone Chrome 刷新、点地址栏、键盘弹起时，第一次 innerHeight / visualViewport
 * 可能是变矮后的布局视口。外壳如果记下这个值，刷新后页面会一直偏矮。
 * 外壳只用布局高度，不用整屏高度，避免底栏和底部弹窗被推到可视区域外面。
 * 手机上宽度不变时不把外壳改小。宽度变了（横竖屏、桌面拉窗口）才按新尺寸重算。
 */

const KEYBOARD_DROP = 150
const WIDTH_STABLE = 40
const HINT_KEY = 'f78-real-vh'

let acceptedHeight = 0
let acceptedWidth = 0
let lastLogKey = ''

function screenSpan() {
	const sw = window.screen.width || 0
	const sh = window.screen.height || 0
	if ((window.innerWidth || 0) > (window.innerHeight || 0)) return Math.min(sw, sh) || sw || sh
	return Math.max(sw, sh) || sh || sw
}

function readMetrics() {
	const vv = window.visualViewport
	return {
		innerHeight: Math.round(window.innerHeight || 0),
		clientHeight: Math.round(document.documentElement.clientHeight || 0),
		vvHeight: vv ? Math.round(vv.height || 0) : 0,
		offsetTop: vv ? Math.round(vv.offsetTop || 0) : 0,
		scale: vv && typeof vv.scale === 'number' ? vv.scale : 1,
		innerWidth: Math.round(window.innerWidth || document.documentElement.clientWidth || 0)
	}
}

function layoutHeight(metrics) {
	const vvSum = metrics.vvHeight ? metrics.vvHeight + metrics.offsetTop : 0
	return Math.max(metrics.innerHeight, metrics.clientHeight, vvSum)
}

function isPhoneWidth(width) {
	if (width > 960) return false
	if (typeof window.matchMedia !== 'function') return true
	const fine = window.matchMedia('(pointer: fine)').matches
	const coarse = window.matchMedia('(pointer: coarse)').matches
	if (fine && !coarse) return false
	return true
}

function readHint(width) {
	try {
		const data = JSON.parse(sessionStorage.getItem(HINT_KEY) || 'null')
		if (!data || Math.abs(data.w - width) > WIDTH_STABLE) return 0
		if (Math.abs((data.sw || 0) - (window.screen.width || 0)) > 2) return 0
		if (Math.abs((data.sh || 0) - (window.screen.height || 0)) > 2) return 0
		return data.h > 200 ? data.h : 0
	} catch (error) {
		return 0
	}
}

function saveHint(width, height) {
	try {
		sessionStorage.setItem(HINT_KEY, JSON.stringify({
			w: width,
			h: height,
			sw: window.screen.width || 0,
			sh: window.screen.height || 0
		}))
	} catch (error) {}
}

function logDecision(reason, metrics, written) {
	const key = [reason, written, metrics.innerHeight, metrics.vvHeight, metrics.offsetTop, metrics.innerWidth].join('|')
	if (key === lastLogKey) return
	lastLogKey = key
	console.info('[real-vh]', reason, {
		innerHeight: metrics.innerHeight,
		clientHeight: metrics.clientHeight,
		visualViewportHeight: metrics.vvHeight,
		visualViewportOffsetTop: metrics.offsetTop,
		visualViewportScale: metrics.scale,
		innerWidth: metrics.innerWidth,
		written
	})
}

function targetHeight(metrics) {
	const next = layoutHeight(metrics)
	if (!isPhoneWidth(metrics.innerWidth)) return next
	const span = screenSpan()
	if (span > 0 && span - next > KEYBOARD_DROP) {
		const hint = readHint(metrics.innerWidth)
		if (hint && hint > next && span - hint <= KEYBOARD_DROP && hint <= span) return hint
	}
	return next
}

function commitHeight(height, width, reason, metrics) {
	if (!height) return
	const changed = height !== acceptedHeight
	acceptedHeight = height
	acceptedWidth = width
	document.documentElement.style.setProperty('--real-vh', `${height}px`)
	if (isPhoneWidth(width) && screenSpan() - height <= KEYBOARD_DROP) saveHint(width, height)
	if (changed) logDecision(reason, metrics, height)
}

function setRealVh(reason) {
	const metrics = readMetrics()
	if (Math.abs(metrics.scale - 1) > 0.01) {
		logDecision('skip-zoom', metrics, acceptedHeight || 0)
		return
	}
	const next = targetHeight(metrics)
	const width = metrics.innerWidth
	if (!acceptedHeight) {
		commitHeight(next, width, reason || 'init', metrics)
		return
	}
	const widthStable = Math.abs(width - acceptedWidth) <= WIDTH_STABLE
	const phone = isPhoneWidth(width) && isPhoneWidth(acceptedWidth)
	if (phone && widthStable && next + 2 < acceptedHeight) {
		logDecision('skip-shrink', metrics, acceptedHeight)
		return
	}
	commitHeight(next, width, reason || 'update', metrics)
}

export function startRealVh() {
	if (typeof window === 'undefined' || window.__realVhStarted) return
	window.__realVhStarted = true
	const remeasure = (reason) => setRealVh(reason)
	remeasure('init')
	window.addEventListener('resize', () => remeasure('resize'))
	window.addEventListener('pageshow', () => remeasure('pageshow'))
	window.addEventListener('orientationchange', () => {
		window.setTimeout(() => remeasure('orientation'), 300)
	})
	window.setTimeout(() => remeasure('settle'), 350)
	if (window.visualViewport) {
		window.visualViewport.addEventListener('resize', () => remeasure('vv-resize'))
		window.visualViewport.addEventListener('scroll', () => remeasure('vv-scroll'))
	}
}
