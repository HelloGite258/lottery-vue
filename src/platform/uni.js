/**
 * Web 端 uni API 适配层。业务代码仍调用 uni.*，这里落到 Vue Router / localStorage / DOM。
 */
import { toCleanUrl } from '@/utils/route-map.js'

let router = null
const listeners = {}
let loadingEl = null
let toastTimer = null

export function bindRouter(nextRouter) {
	router = nextRouter
}

function unwrapUniStorage(parsed) {
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return parsed
	const keys = Object.keys(parsed)
	if (keys.length !== 2 || !Object.prototype.hasOwnProperty.call(parsed, 'type') || !Object.prototype.hasOwnProperty.call(parsed, 'data')) {
		return parsed
	}
	const type = parsed.type
	if (type !== 'string' && type !== 'number' && type !== 'boolean' && type !== 'object' && type !== 'null') {
		return parsed
	}
	return parsed.data == null ? '' : parsed.data
}

function readStorage(key) {
	try {
		const raw = localStorage.getItem(String(key))
		if (raw == null || raw === '') return ''
		try {
			return unwrapUniStorage(JSON.parse(raw))
		} catch (error) {
			return raw
		}
	} catch (error) {
		return ''
	}
}

function writeStorage(key, value) {
	try {
		if (value === undefined) {
			localStorage.removeItem(String(key))
			return
		}
		localStorage.setItem(String(key), typeof value === 'string' ? value : JSON.stringify(value))
	} catch (error) {}
}

function removeStorage(key) {
	try {
		localStorage.removeItem(String(key))
	} catch (error) {}
}

function clearStorage() {
	try {
		localStorage.clear()
	} catch (error) {}
}

function toRouteLocation(url) {
	const cleaned = toCleanUrl(url || '/')
	const queryIndex = cleaned.indexOf('?')
	const pathPart = queryIndex === -1 ? cleaned : cleaned.slice(0, queryIndex)
	const query = queryIndex === -1 ? {} : Object.fromEntries(new URLSearchParams(cleaned.slice(queryIndex + 1)))
	const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
	return { path, query }
}

function go(url, replace) {
	const location = toRouteLocation(url)
	if (router) {
		const action = replace ? router.replace(location) : router.push(location)
		if (action && typeof action.catch === 'function') action.catch(() => {})
		return
	}
	const qs = new URLSearchParams(location.query).toString()
	const href = location.path + (qs ? `?${qs}` : '')
	if (replace) window.location.replace(href)
	else window.location.assign(href)
}

function request(options = {}) {
	const method = String(options.method || 'GET').toUpperCase()
	const headers = { ...(options.header || {}) }
	let body
	if (method !== 'GET' && method !== 'HEAD' && options.data != null && options.data !== '') {
		if (typeof options.data === 'string' || options.data instanceof FormData) {
			body = options.data
		} else {
			if (!headers['content-type'] && !headers['Content-Type']) {
				headers['content-type'] = 'application/json'
			}
			body = JSON.stringify(options.data)
		}
	}
	const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
	const timeout = Number(options.timeout) || 0
	let timer = null
	if (controller && timeout > 0) {
		timer = setTimeout(() => controller.abort(), timeout)
	}
	fetch(options.url, {
		method,
		headers,
		body,
		signal: controller ? controller.signal : undefined
	})
		.then(async (response) => {
			if (timer) clearTimeout(timer)
			const text = await response.text()
			let data = text
			if (text) {
				try {
					data = JSON.parse(text)
				} catch (error) {}
			}
			const header = {}
			response.headers.forEach((value, key) => {
				header[key] = value
			})
			if (typeof options.success === 'function') {
				options.success({ statusCode: response.status, data, header })
			}
		})
		.catch((error) => {
			if (timer) clearTimeout(timer)
			if (typeof options.fail === 'function') options.fail(error)
		})
		.finally(() => {
			if (typeof options.complete === 'function') options.complete()
		})
}

function setClipboardData(options = {}) {
	const data = String(options.data || '')
	const done = (ok) => {
		if (ok && typeof options.success === 'function') options.success({ data })
		if (!ok && typeof options.fail === 'function') options.fail(new Error('clipboard failed'))
		if (typeof options.complete === 'function') options.complete()
	}
	if (navigator.clipboard && navigator.clipboard.writeText) {
		navigator.clipboard.writeText(data).then(() => done(true)).catch(() => done(false))
		return
	}
	try {
		const input = document.createElement('textarea')
		input.value = data
		input.setAttribute('readonly', '')
		input.style.position = 'fixed'
		input.style.left = '-9999px'
		document.body.appendChild(input)
		input.select()
		const ok = document.execCommand('copy')
		document.body.removeChild(input)
		done(ok)
	} catch (error) {
		done(false)
	}
}

function getSystemInfoSync() {
	const width = window.innerWidth || document.documentElement.clientWidth || 375
	const height = window.innerHeight || document.documentElement.clientHeight || 667
	const ua = navigator.userAgent || ''
	return {
		windowWidth: width,
		windowHeight: height,
		screenWidth: window.screen.width || width,
		screenHeight: window.screen.height || height,
		pixelRatio: window.devicePixelRatio || 1,
		platform: /iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Android/i.test(ua) ? 'android' : 'web',
		system: ua,
		language: navigator.language || 'es-MX',
		safeArea: {
			left: 0,
			right: width,
			top: 0,
			bottom: height,
			width,
			height
		},
		safeAreaInsets: {
			top: 0,
			right: 0,
			bottom: 0,
			left: 0
		}
	}
}

function createSelectorQuery() {
	const tasks = []
	const query = {
		_component: null,
		in(component) {
			this._component = component
			return this
		},
		select(selector) {
			tasks.push({ type: 'select', selector })
			return this
		},
		selectAll(selector) {
			tasks.push({ type: 'selectAll', selector })
			return this
		},
		boundingClientRect(callback) {
			const last = tasks[tasks.length - 1]
			if (last) last.callback = callback
			last && (last.measure = 'boundingClientRect')
			return this
		},
		fields(fields, callback) {
			const last = tasks[tasks.length - 1]
			if (last) {
				last.fields = fields
				last.callback = callback
				last.measure = 'fields'
			}
			return this
		},
		exec(callback) {
			const root = (this._component && this._component.$el) || document
			const results = tasks.map((task) => {
				const nodes = task.type === 'selectAll'
					? Array.from(root.querySelectorAll(task.selector))
					: [root.querySelector(task.selector)].filter(Boolean)
				const mapNode = (node) => {
					if (!node) return null
					const rect = node.getBoundingClientRect()
					const base = {
						id: node.id || '',
						dataset: { ...(node.dataset || {}) },
						left: rect.left,
						right: rect.right,
						top: rect.top,
						bottom: rect.bottom,
						width: rect.width,
						height: rect.height
					}
					if (task.fields && task.fields.size) {
						base.width = node.offsetWidth
						base.height = node.offsetHeight
					}
					return base
				}
				const value = task.type === 'selectAll' ? nodes.map(mapNode) : mapNode(nodes[0])
				if (typeof task.callback === 'function') task.callback(value)
				return value
			})
			if (typeof callback === 'function') callback(results)
			return results
		}
	}
	return query
}

function ensureLoading() {
	if (loadingEl || typeof document === 'undefined') return loadingEl
	loadingEl = document.createElement('div')
	loadingEl.id = 'app-global-loading'
	loadingEl.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.35);'
	loadingEl.innerHTML = '<div style="min-width:96px;padding:16px 18px;border-radius:12px;background:rgba(10,10,10,.92);color:#f6d98a;font-size:13px;text-align:center;">Loading...</div>'
	document.body.appendChild(loadingEl)
	return loadingEl
}

function showLoading(options = {}) {
	const el = ensureLoading()
	if (!el) return
	const title = typeof options === 'string' ? options : (options.title || 'Loading...')
	el.firstChild.textContent = title
	el.style.display = 'flex'
}

function hideLoading() {
	if (loadingEl) loadingEl.style.display = 'none'
}

function createInnerAudioContext() {
	const audio = new Audio()
	return {
		src: '',
		set src(value) {
			audio.src = value
		},
		get src() {
			return audio.src
		},
		play() {
			return audio.play()
		},
		pause() {
			audio.pause()
		},
		stop() {
			audio.pause()
			audio.currentTime = 0
		},
		destroy() {
			audio.pause()
			audio.removeAttribute('src')
		},
		onPlay(fn) {
			audio.addEventListener('play', fn)
		},
		onEnded(fn) {
			audio.addEventListener('ended', fn)
		},
		onError(fn) {
			audio.addEventListener('error', fn)
		}
	}
}

function getImageInfo(options = {}) {
	const img = new Image()
	img.onload = () => {
		if (typeof options.success === 'function') {
			options.success({
				width: img.naturalWidth,
				height: img.naturalHeight,
				path: options.src,
				orientation: 'up',
				type: ''
			})
		}
		if (typeof options.complete === 'function') options.complete()
	}
	img.onerror = (error) => {
		if (typeof options.fail === 'function') options.fail(error)
		if (typeof options.complete === 'function') options.complete()
	}
	img.src = options.src
}

function showModal(options = {}) {
	const ok = window.confirm([options.title, options.content].filter(Boolean).join('\n'))
	if (typeof options.success === 'function') options.success({ confirm: ok, cancel: !ok })
	if (typeof options.complete === 'function') options.complete()
}

function toast(options = {}) {
	const title = typeof options === 'string' ? options : (options.title || options.message || '')
	const duration = (options && options.duration) || 1600
	if (typeof document !== 'undefined') {
		let host = document.getElementById('uni-shim-toast')
		if (!host) {
			host = document.createElement('div')
			host.id = 'uni-shim-toast'
			host.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:2147483647;max-width:80vw;padding:10px 14px;border-radius:10px;background:rgba(0,0,0,.82);color:#fff;font-size:13px;line-height:1.4;text-align:center;pointer-events:none;'
			document.body.appendChild(host)
		}
		host.textContent = title
		host.style.display = 'block'
		if (toastTimer) clearTimeout(toastTimer)
		toastTimer = setTimeout(() => {
			host.style.display = 'none'
		}, duration)
	}
	if (options && typeof options.success === 'function') options.success({})
	if (options && typeof options.complete === 'function') options.complete({})
}

const uni = {
	getStorageSync: readStorage,
	setStorageSync: writeStorage,
	removeStorageSync: removeStorage,
	clearStorageSync: clearStorage,
	getStorage(options = {}) {
		try {
			const data = readStorage(options.key)
			if (typeof options.success === 'function') options.success({ data })
		} catch (error) {
			if (typeof options.fail === 'function') options.fail(error)
		}
		if (typeof options.complete === 'function') options.complete()
	},
	setStorage(options = {}) {
		try {
			writeStorage(options.key, options.data)
			if (typeof options.success === 'function') options.success({})
		} catch (error) {
			if (typeof options.fail === 'function') options.fail(error)
		}
		if (typeof options.complete === 'function') options.complete()
	},
	request,
	showToast: toast,
	hideToast() {},
	showModal,
	showLoading,
	hideLoading,
	setClipboardData,
	getSystemInfoSync,
	getWindowInfo: getSystemInfoSync,
	createSelectorQuery,
	createInnerAudioContext,
	getImageInfo,
	preloadPage(options = {}) {
		if (typeof options.success === 'function') options.success({})
		if (typeof options.complete === 'function') options.complete({})
		return Promise.resolve()
	},
	share(options = {}) {
		if (navigator.share && options.href) {
			navigator.share({ title: options.title || '', text: options.summary || '', url: options.href }).catch(() => {})
		} else if (options.href) {
			setClipboardData({ data: options.href, success: options.success, fail: options.fail, complete: options.complete })
			return
		}
		if (typeof options.success === 'function') options.success({})
		if (typeof options.complete === 'function') options.complete({})
	},
	addPhoneCalendar(options = {}) {
		if (typeof options.fail === 'function') options.fail(new Error('calendar unsupported'))
		if (typeof options.complete === 'function') options.complete()
	},
	getClipboardData(options = {}) {
		const done = (data, ok) => {
			if (ok && typeof options.success === 'function') options.success({ data })
			if (!ok && typeof options.fail === 'function') options.fail(new Error('clipboard read failed'))
			if (typeof options.complete === 'function') options.complete()
		}
		if (navigator.clipboard && navigator.clipboard.readText) {
			navigator.clipboard.readText().then((data) => done(data, true)).catch(() => done('', false))
			return
		}
		done('', false)
	},
	pageScrollTo(options = {}) {
		const top = Number(options.scrollTop) || 0
		const el = document.scrollingElement || document.documentElement
		el.scrollTo({ top, behavior: options.duration ? 'smooth' : 'auto' })
		if (typeof options.success === 'function') options.success({})
		if (typeof options.complete === 'function') options.complete({})
	},
	makePhoneCall(options = {}) {
		if (options.phoneNumber) window.location.href = `tel:${options.phoneNumber}`
		if (typeof options.success === 'function') options.success({})
		if (typeof options.complete === 'function') options.complete({})
	},
	createCanvasContext() {
		const canvas = document.createElement('canvas')
		const ctx = canvas.getContext('2d')
		return ctx
	},
	canvasToTempFilePath(options = {}) {
		try {
			const canvas = options.canvasId ? document.getElementById(options.canvasId) : null
			const url = canvas && canvas.toDataURL ? canvas.toDataURL('image/png') : ''
			if (typeof options.success === 'function') options.success({ tempFilePath: url })
		} catch (error) {
			if (typeof options.fail === 'function') options.fail(error)
		}
		if (typeof options.complete === 'function') options.complete()
	},
	saveImageToPhotosAlbum(options = {}) {
		if (options.filePath) {
			const a = document.createElement('a')
			a.href = options.filePath
			a.download = 'image.png'
			a.click()
			if (typeof options.success === 'function') options.success({})
		} else if (typeof options.fail === 'function') {
			options.fail(new Error('no filePath'))
		}
		if (typeof options.complete === 'function') options.complete()
	},
	navigateTo(options = {}) {
		go(options.url, false)
		if (typeof options.success === 'function') options.success({ errMsg: 'navigateTo:ok' })
		if (typeof options.complete === 'function') options.complete({ errMsg: 'navigateTo:ok' })
	},
	redirectTo(options = {}) {
		go(options.url, true)
		if (typeof options.success === 'function') options.success({ errMsg: 'redirectTo:ok' })
		if (typeof options.complete === 'function') options.complete({ errMsg: 'redirectTo:ok' })
	},
	reLaunch(options = {}) {
		go(options.url, true)
		if (typeof options.success === 'function') options.success({ errMsg: 'reLaunch:ok' })
		if (typeof options.complete === 'function') options.complete({ errMsg: 'reLaunch:ok' })
	},
	switchTab(options = {}) {
		go(options.url, true)
		if (typeof options.success === 'function') options.success({ errMsg: 'switchTab:ok' })
		if (typeof options.complete === 'function') options.complete({ errMsg: 'switchTab:ok' })
	},
	navigateBack(options = {}) {
		const delta = Math.max(1, Number(options.delta) || 1)
		if (router) {
			if (window.history.length > delta) router.go(-delta)
			else router.replace('/home')
		} else if (window.history.length > delta) {
			window.history.go(-delta)
		}
		if (typeof options.success === 'function') options.success({ errMsg: 'navigateBack:ok' })
		if (typeof options.complete === 'function') options.complete({ errMsg: 'navigateBack:ok' })
	},
	$on(event, handler) {
		if (!listeners[event]) listeners[event] = []
		listeners[event].push(handler)
	},
	$off(event, handler) {
		if (!listeners[event]) return
		listeners[event] = handler ? listeners[event].filter((item) => item !== handler) : []
	},
	$emit(event, payload) {
		;(listeners[event] || []).slice().forEach((handler) => handler(payload))
	}
}

window.uni = uni
globalThis.uni = uni
export default uni
