import router from '@/router'
import { toCleanUrl } from '@/utils/route-map.js'

let listeners = []
let hideTimer = null
let trickleTimer = null
let startTimer = null
let progressState = {
	visible: false,
	percent: 0
}

const TAB_TRANSITION_DELAY_MS = 180
const TAB_TRANSITION_ENTER_MS = 340
const TAB_PRELOAD_TIMEOUT_MS = 1200
const NAVIGATION_READY_DELAY_MS = 90
const NAVIGATION_COMMIT_DELAY_MS = 180
const NAVIGATION_READY_PERCENT = 76

function emit(nextState) {
	progressState = {
		...progressState,
		...nextState
	}
	listeners.forEach((listener) => {
		try {
			listener(progressState)
		} catch (error) {}
	})
	updateDomProgress(progressState)
}

function clearTimers() {
	if (hideTimer) {
		clearTimeout(hideTimer)
		hideTimer = null
	}
	if (startTimer) {
		clearTimeout(startTimer)
		startTimer = null
	}
	if (trickleTimer) {
		clearInterval(trickleTimer)
		trickleTimer = null
	}
}

function startTrickle() {
	if (trickleTimer) return
	trickleTimer = setInterval(() => {
		if (!progressState.visible) return
		const current = Number(progressState.percent || 0)
		if (current >= 88) return
		const next = current + Math.max(2, Math.round((88 - current) * 0.16))
		emit({ percent: Math.min(next, 88) })
	}, 180)
}

export function subscribeRouteProgress(listener) {
	if (typeof listener !== 'function') return () => {}
	listeners.push(listener)
	listener(progressState)
	return () => {
		listeners = listeners.filter((item) => item !== listener)
	}
}

export function startRouteProgress() {
	clearTimers()
	emit({ visible: true, percent: 8 })
	startTimer = setTimeout(() => {
		startTimer = null
		emit({ visible: true, percent: 34 })
	}, 40)
	startTrickle()
}

export function setRouteProgress(percent) {
	const nextPercent = Math.max(0, Math.min(100, Number(percent || 0)))
	if (!progressState.visible) {
		emit({ visible: true, percent: nextPercent })
		return
	}
	emit({ percent: Math.max(Number(progressState.percent || 0), nextPercent) })
}

export function finishRouteProgress() {
	clearTimers()
	emit({ visible: true, percent: 100 })
	hideTimer = setTimeout(() => {
		emit({ visible: false, percent: 0 })
	}, 320)
}

export function failRouteProgress() {
	clearTimers()
	emit({ visible: false, percent: 0 })
}

function callNavigation(method, options) {
	let progressShown = false
	let settled = false

	// 进度条延后显示：目标 chunk 已预热时跳转几乎是瞬时的，此时立刻画一条
	// 0→100 的进度条只会闪一下，看着反而更像卡顿。超过这个时间还没跳完
	// （chunk 要现拉、或页面挂载慢），才值得给用户一个等待反馈。
	const showTimer = setTimeout(() => {
		if (settled) return
		progressShown = true
		startRouteProgress()
		setRouteProgress(NAVIGATION_READY_PERCENT)
	}, NAVIGATION_READY_DELAY_MS)

	const settle = (run) => {
		settled = true
		clearTimeout(showTimer)
		run()
	}

	const commit = () => {
		if (progressShown) setRouteProgress(NAVIGATION_READY_PERCENT)
		let failed = false
		const navOptions = {
			...(options || {}),
			success: (...args) => {
				if (options && typeof options.success === 'function') options.success(...args)
			},
			fail: (...args) => {
				failed = true
				settle(() => {
					if (progressShown) failRouteProgress()
				})
				if (options && typeof options.fail === 'function') options.fail(...args)
			},
			complete: (...args) => {
				if (options && typeof options.complete === 'function') options.complete(...args)
				settle(() => {
					if (!failed && progressShown) finishRouteProgress()
				})
			}
		}
		const navigation = getUniNavigation(method)
		if (navigation) {
			navigation(navOptions)
			return
		}

		fallbackH5Navigation(method, navOptions)
	}

	return commit()
}

function toRouteLocation(url) {
	const cleaned = toCleanUrl(url || '/')
	const queryIndex = cleaned.indexOf('?')
	const path = queryIndex === -1 ? cleaned : cleaned.slice(0, queryIndex)
	const query = queryIndex === -1 ? {} : Object.fromEntries(new URLSearchParams(cleaned.slice(queryIndex + 1)))
	return {
		path: path.startsWith('/') ? path : `/${path}`,
		query
	}
}

function runVueRoute(method, options) {
	const navOptions = options || {}
	if (method === 'navigateBack') {
		const back = router.back()
		Promise.resolve(back).then(
			() => {
				if (typeof navOptions.success === 'function') navOptions.success({ errMsg: 'navigateBack:ok' })
				if (typeof navOptions.complete === 'function') navOptions.complete({ errMsg: 'navigateBack:ok' })
			},
			(error) => {
				router.replace(toRouteLocation(navOptions.fallbackUrl || '/home'))
				if (typeof navOptions.complete === 'function') navOptions.complete(error)
			}
		)
		return
	}
	const location = toRouteLocation(navOptions.url)
	const action = method === 'navigateTo' ? router.push(location) : router.replace(location)
	Promise.resolve(action).then(
		() => {
			if (typeof navOptions.success === 'function') navOptions.success({ errMsg: `${method}:ok` })
			if (typeof navOptions.complete === 'function') navOptions.complete({ errMsg: `${method}:ok` })
		},
		(error) => {
			if (typeof navOptions.fail === 'function') navOptions.fail(error)
			if (typeof navOptions.complete === 'function') navOptions.complete(error)
		}
	)
}

function getUniNavigation(method) {
	if (method === 'navigateBack') return (options) => runVueRoute('navigateBack', options)
	if (method === 'navigateTo') return (options) => runVueRoute('navigateTo', options)
	return (options) => runVueRoute(method || 'redirectTo', options)
}

function fallbackH5Navigation(method, options) {
	// #ifdef H5
	if (typeof window !== 'undefined' && options && options.url && method !== 'navigateBack') {
		const url = String(options.url || '')
		window.location.hash = url.indexOf('#') === 0 ? url : `#${url}`
		if (typeof options.success === 'function') options.success({ errMsg: `${method}:ok` })
		if (typeof options.complete === 'function') options.complete({ errMsg: `${method}:ok` })
		return
	}

	if (typeof window !== 'undefined' && method === 'navigateBack') {
		// 禁止 window.history.back()：浏览器历史上一条可能是站外来源，会直接跳出网站。
		const fallbackUrl = (options && options.fallbackUrl) || '/home'
		const relaunch = getUniNavigation('reLaunch')
		if (relaunch) {
			relaunch({
				url: fallbackUrl,
				success: options.success,
				fail: options.fail,
				complete: options.complete
			})
			return
		}
		try {
			window.location.assign(fallbackUrl)
		} catch (error) {}
		if (typeof options.success === 'function') options.success({ errMsg: `${method}:ok` })
		if (typeof options.complete === 'function') options.complete({ errMsg: `${method}:ok` })
		return
	}
	// #endif

	failRouteProgress()
	const error = { errMsg: `${method}:fail method is not available` }
	if (options && typeof options.fail === 'function') options.fail(error)
	if (options && typeof options.complete === 'function') options.complete(error)
	return error
}

/**
 * 抽屉切换：底下那页留在原地，上面那页从侧边盖上或抽回。
 * direction: 'forward' 新页从右侧盖上来 | 'back' 当前页向右抽走，露出底下。
 */
export function startDualPageSlide(direction) {
	// #ifdef H5
	if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
	const getCurrentPage = () => {
		const pages = Array.from(document.querySelectorAll('uni-page:not(.page-slide-ghost)'))
		return pages[pages.length - 1] || null
	}
	const current = getCurrentPage()
	if (!current) return
	document.querySelectorAll('.page-slide-ghost').forEach((node) => node.remove())
	const ghost = current.cloneNode(true)
	ghost.classList.remove(
		'page-slide-enter-from-left',
		'page-slide-enter-from-right',
		'page-slide-drawer-enter',
		'page-slide-drawer-enter-left'
	)
	ghost.classList.add('page-slide-ghost')
	document.body.appendChild(ghost)

	const isBack = direction === 'back'
	let done = false

	const clearMotion = (node) => {
		if (!node) return
		node.classList.remove(
			'page-slide-move',
			'page-slide-from-right',
			'page-slide-from-left',
			'page-slide-to-left',
			'page-slide-to-right',
			'page-slide-top'
		)
	}

	const enterFrom = (node, fromClass) => {
		if (!node) return
		node.classList.add('page-slide-move', fromClass)
		void node.offsetWidth
		node.classList.remove(fromClass)
	}

	const leaveTo = (node, toClass) => {
		if (!node) return
		node.classList.add('page-slide-move')
		void node.offsetWidth
		node.classList.add(toClass)
	}

	const finish = (pageNode) => {
		if (done) return
		done = true
		observer.disconnect()
		clearMotion(pageNode)
		ghost.remove()
	}

	const animateTo = (pageNode) => {
		if (!pageNode || pageNode === ghost) return false
		if (isBack) {
			ghost.classList.add('page-slide-top')
			enterFrom(pageNode, 'page-slide-from-left')
			leaveTo(ghost, 'page-slide-to-right')
		} else {
			pageNode.classList.add('page-slide-top')
			leaveTo(ghost, 'page-slide-to-left')
			enterFrom(pageNode, 'page-slide-from-right')
		}
		const onEnd = (event) => {
			if (event.target !== pageNode && event.target !== ghost) return
			pageNode.removeEventListener('transitionend', onEnd)
			ghost.removeEventListener('transitionend', onEnd)
			finish(pageNode)
		}
		pageNode.addEventListener('transitionend', onEnd)
		ghost.addEventListener('transitionend', onEnd)
		setTimeout(() => finish(pageNode), 360)
		return true
	}

	const observer = new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			for (const added of mutation.addedNodes) {
				if (added && added.tagName === 'UNI-PAGE' && animateTo(added)) return
			}
			for (const removed of mutation.removedNodes) {
				if (removed && removed.tagName === 'UNI-PAGE' && removed !== ghost) {
					// navigateBack 复用旧页面节点：动画目标是留存的那个 uni-page
					if (animateTo(getCurrentPage())) return
				}
			}
		}
	})
	observer.observe(document.body, { childList: true, subtree: true })
	setTimeout(() => finish(null), 3000)
	// #endif
}

export function navigateToWithProgress(options) {
	return callNavigation('navigateTo', normalizeOptions(options))
}

export function reLaunchWithProgress(options) {
	return callNavigation('reLaunch', normalizeOptions(options))
}

export function redirectToWithProgress(options) {
	return callNavigation('redirectTo', normalizeOptions(options))
}

export function redirectTabWithProgress(options, transition = {}) {
	const navOptions = normalizeOptions(options)
	const direction = transition.direction === 'from-left' ? 'back' : 'forward'
	startDualPageSlide(direction)
	const navigation = getUniNavigation('redirectTo')
	if (navigation) {
		navigation(navOptions)
		return
	}
	fallbackH5Navigation('redirectTo', navOptions)
}

export function switchTabWithProgress(options) {
	return callNavigation('switchTab', normalizeOptions(options))
}

export function navigateBackWithProgress(options) {
	const navOptions = options || {}
	const fallbackUrl = navOptions.fallbackUrl || '/home'
	try {
		const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
		if (!pages || pages.length <= 1) {
			const { fallbackUrl: _fallbackUrl, ...rest } = navOptions
			return reLaunchWithProgress({
				...rest,
				url: fallbackUrl
			})
		}
	} catch (error) {}

	const { fallbackUrl: _fallbackUrl, ...backOptions } = navOptions
	const prevFail = backOptions.fail
	const prevComplete = backOptions.complete
	let failed = false
	backOptions.fail = (...args) => {
		failed = true
		if (typeof prevFail === 'function') prevFail(...args)
		// uni.navigateBack 失败时回首页，避免某些 H5 实现退到站外
		reLaunchWithProgress({ url: fallbackUrl })
	}
	backOptions.complete = (...args) => {
		if (typeof prevComplete === 'function') prevComplete(...args)
		if (failed) return
	}
	return callNavigation('navigateBack', backOptions)
}

function normalizeOptions(options) {
	if (typeof options === 'string') return { url: options }
	return options || {}
}

/**
 * 预拉目标页的 chunk 再放行。uni-app 一页一个 chunk，H5 下 uni.preloadPage
 * 的实现就是该页的 route.loader()，即提前把 JS/CSS 下载并执行好。
 * done 在 chunk 就绪或超时后调用——超时是为了不让一次慢网络把跳转彻底卡死。
 * url 为空（如 navigateBack）或当前平台不支持时直接放行。
 */
export function preloadRoute(url, done, timeoutMs = TAB_PRELOAD_TIMEOUT_MS) {
	const finish = once(done)
	if (!url || typeof uni === 'undefined' || typeof uni.preloadPage !== 'function') {
		finish()
		return null
	}

	const timeout = setTimeout(finish, timeoutMs)
	try {
		return uni.preloadPage({
			url,
			success: finish,
			fail: finish,
			complete: () => clearTimeout(timeout)
		})
	} catch (error) {
		clearTimeout(timeout)
		finish()
		return null
	}
}

function once(fn) {
	let called = false
	return (...args) => {
		if (called) return
		called = true
		if (typeof fn === 'function') fn(...args)
	}
}

let domBar = null

function ensureDomBar() {
	// #ifdef H5
	if (typeof document === 'undefined') return null
	if (domBar) return domBar
	domBar = document.createElement('div')
	domBar.id = 'route-progress-bar'
	domBar.style.position = 'fixed'
	domBar.style.left = '0'
	domBar.style.top = '0'
	domBar.style.width = '0%'
	domBar.style.height = '3px'
	domBar.style.zIndex = '2147483647'
	domBar.style.opacity = '0'
	domBar.style.pointerEvents = 'none'
	domBar.style.background = 'linear-gradient(90deg, #10d65e, #42f586)'
	domBar.style.boxShadow = '0 0 12px rgba(16, 214, 94, 0.45)'
	domBar.style.transition = 'width 220ms ease, opacity 180ms ease'
	document.body.appendChild(domBar)
	return domBar
	// #endif
	// #ifndef H5
	return null
	// #endif
}

function updateDomProgress(state) {
	const bar = ensureDomBar()
	if (!bar) return
	bar.style.opacity = state.visible ? '1' : '0'
	bar.style.width = `${Math.max(0, Math.min(100, Number(state.percent || 0)))}%`
	if (!state.visible) {
		setTimeout(() => {
			if (!progressState.visible && bar) {
				const transition = bar.style.transition
				bar.style.transition = 'none'
				bar.style.width = '0%'
				bar.offsetHeight
				bar.style.transition = transition
			}
		}, 190)
	}
}
