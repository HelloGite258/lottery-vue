/**
 * Web 端 uni API 适配层。业务代码仍调用 uni.*，这里落到 Vue Router / localStorage / DOM。
 */
import { toCleanUrl } from '@/utils/route-map.js'

let router = null
const listeners = {}
let toastTimer = null
const LOADING_SHOW = '__gl_show__'
const LOADING_HIDE = '__gl_hide__'
/** getImageInfo 缓存的 HTMLImageElement，供 canvas.drawImage 使用（浏览器不能像小程序那样传路径字符串） */
const imageInfoCache = new Map()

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
		language: navigator.language || 'en-US',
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

function upx2px(value) {
	const n = Number(value) || 0
	const width = window.innerWidth || document.documentElement.clientWidth || 375
	return Math.round(n * width / 750)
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

/** 与 utils/loading.js / GlobalLoading 同一事件总线，展示「加载中…」弹窗 */
function showLoading(options = {}) {
	const title = typeof options === 'string' ? options : (options && options.title) || ''
	uni.$emit(LOADING_SHOW, { title })
}

function hideLoading() {
	uni.$emit(LOADING_HIDE)
}

function createInnerAudioContext() {
	const audio = new Audio()
	return {
		set src(/** @type {string} */ value) {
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
	const src = String(options.src || '')
	if (!src) {
		if (typeof options.fail === 'function') options.fail(new Error('empty image src'))
		if (typeof options.complete === 'function') options.complete()
		return
	}
	const cached = imageInfoCache.get(src)
	if (cached && cached.complete && cached.naturalWidth) {
		if (typeof options.success === 'function') {
			options.success({
				width: cached.naturalWidth,
				height: cached.naturalHeight,
				path: cached,
				orientation: 'up',
				type: ''
			})
		}
		if (typeof options.complete === 'function') options.complete()
		return
	}
	const img = new Image()
	// 同域 static 可画入 canvas；跨域需 CDN 开 CORS，否则 toDataURL 会脏画布
	try {
		img.crossOrigin = 'anonymous'
	} catch (e) {}
	img.onload = () => {
		imageInfoCache.set(src, img)
		if (typeof options.success === 'function') {
			options.success({
				width: img.naturalWidth,
				height: img.naturalHeight,
				path: img,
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
	img.src = src
}

function resolveCanvasElement(canvasId, component) {
	const id = String(canvasId || '')
	if (!id || typeof document === 'undefined') return null
	let el = document.getElementById(id)
	if (el && el.tagName === 'CANVAS') return el
	const root = component && (component.$el || component)
	if (root && typeof root.querySelector === 'function') {
		el = root.querySelector(`#${CSS.escape ? CSS.escape(id) : id}`)
			|| root.querySelector(`canvas[canvas-id="${id}"]`)
		if (el && el.tagName === 'CANVAS') return el
	}
	el = document.querySelector(`canvas[canvas-id="${id}"]`)
	return el && el.tagName === 'CANVAS' ? el : null
}

function wrapUniCanvasContext(ctx, canvas) {
	if (!ctx || ctx.__uniCanvasWrapped) return ctx
	ctx.__uniCanvasWrapped = true
	ctx.__canvas = canvas

	const nativeDrawImage = ctx.drawImage.bind(ctx)
	ctx.drawImage = (image, ...args) => {
		let source = image
		if (typeof image === 'string') {
			source = imageInfoCache.get(image) || null
		}
		if (!source || typeof source === 'string') {
			throw new TypeError(
				"Failed to execute 'drawImage' on 'CanvasRenderingContext2D': invalid image source"
			)
		}
		return nativeDrawImage(source, ...args)
	}

	ctx.setFillStyle = (value) => {
		ctx.fillStyle = value
	}
	ctx.setStrokeStyle = (value) => {
		ctx.strokeStyle = value
	}
	ctx.setFontSize = (value) => {
		const size = Number(value) || 12
		ctx.__fontSize = size
		const weight = ctx.__fontWeight || 'normal'
		const family = ctx.__fontFamily || 'Arial, sans-serif'
		ctx.font = `${weight} ${size}px ${family}`
	}
	ctx.setTextAlign = (value) => {
		ctx.textAlign = value
	}
	ctx.setTextBaseline = (value) => {
		ctx.textBaseline = value
	}
	ctx.setShadow = (x = 0, y = 0, blur = 0, color = 'transparent') => {
		ctx.shadowOffsetX = Number(x) || 0
		ctx.shadowOffsetY = Number(y) || 0
		ctx.shadowBlur = Number(blur) || 0
		ctx.shadowColor = color || 'transparent'
	}
	ctx.setGlobalAlpha = (value) => {
		ctx.globalAlpha = value
	}
	ctx.setLineWidth = (value) => {
		ctx.lineWidth = value
	}
	// 小程序 canvas 提交接口；H5 2d 已即时绘制，只回调
	ctx.draw = (reserve, callback) => {
		const cb = typeof reserve === 'function' ? reserve : callback
		if (typeof cb === 'function') {
			Promise.resolve().then(() => cb())
		}
	}
	return ctx
}

function showModal(options = {}) {
	const ok = window.confirm([options.title, options.content].filter(Boolean).join('\n'))
	if (typeof options.success === 'function') options.success({ confirm: ok, cancel: !ok })
	if (typeof options.complete === 'function') options.complete()
}

/**
 * H5 的 showActionSheet：shim 早期漏了这个 API，聊天页「分享注单」调用时
 * 直接 TypeError 被 .catch 兜住，用户只看到「操作失败」。
 * 这里按项目深色主题自绘一个底部选择层，行为对齐 uni 小程序端：
 * 点项 → success({ tapIndex })；点取消/遮罩/ESC → fail（与小程序一致，便于调用方忽略取消）。
 */
let actionSheetClose = null

function showActionSheet(options = {}) {
	const finish = (ok, index) => {
		if (actionSheetClose) actionSheetClose()
		const errMsg = ok ? 'showActionSheet:ok' : 'showActionSheet:fail cancel'
		if (ok) {
			if (typeof options.success === 'function') options.success({ tapIndex: index, errMsg })
		} else if (typeof options.fail === 'function') {
			options.fail({ errMsg })
		}
		if (typeof options.complete === 'function') options.complete({ tapIndex: index, errMsg })
	}

	if (typeof document === 'undefined') {
		finish(false)
		return
	}

	const list = (Array.isArray(options.itemList) ? options.itemList : [])
		.filter((item) => item !== null && item !== undefined)
		.map((item) => String(item))
	if (!list.length) {
		finish(false)
		return
	}

	// 同一时刻只保留一个选择层，避免连点叠加
	if (actionSheetClose) actionSheetClose()

	const itemColor = options.itemColor || '#CFE9EE'
	const cancelText = options.cancelText || 'Cancel'

	const mask = document.createElement('div')
	mask.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;z-index:2147483646;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,.55);'

	const panel = document.createElement('div')
	panel.style.cssText = 'padding:0 12px calc(env(safe-area-inset-bottom, 0px) + 12px);'

	const sheet = document.createElement('div')
	sheet.style.cssText = 'overflow:hidden;border-radius:16px;background-color:#191818;background-image:radial-gradient(130% 130% at 15% 10%, #182C4D 0%, #191818 100%);box-shadow:0 12px 32px rgba(0,0,0,.6), inset 0 1px 1px rgba(255,255,255,.08);'

	const listBox = document.createElement('div')
	listBox.style.cssText = 'max-height:52vh;overflow-y:auto;-webkit-overflow-scrolling:touch;'

	list.forEach((text, index) => {
		const row = document.createElement('div')
		row.textContent = text
		row.style.cssText = `padding:15px 18px;text-align:center;font-size:15px;line-height:1.35;color:${itemColor};word-break:break-all;cursor:pointer;${index ? 'border-top:1px solid rgba(255,255,255,.07);' : ''}`
		row.addEventListener('click', (event) => {
			event.stopPropagation()
			finish(true, index)
		})
		listBox.appendChild(row)
	})

	const cancel = document.createElement('button')
	cancel.type = 'button'
	cancel.textContent = cancelText
	cancel.style.cssText = 'display:block;width:100%;margin:10px 0 0;padding:15px 18px;border:0;border-radius:16px;background-color:#202024;color:#CFE9EE;font-size:15px;line-height:1.35;cursor:pointer;-webkit-appearance:none;'
	cancel.addEventListener('click', (event) => {
		event.stopPropagation()
		finish(false)
	})

	const onKeydown = (event) => {
		if (event.key === 'Escape') finish(false)
	}

	sheet.appendChild(listBox)
	panel.appendChild(sheet)
	panel.appendChild(cancel)
	mask.appendChild(panel)
	mask.addEventListener('click', (event) => {
		if (event.target === mask) finish(false)
	})
	document.addEventListener('keydown', onKeydown)
	document.body.appendChild(mask)

	actionSheetClose = () => {
		actionSheetClose = null
		document.removeEventListener('keydown', onKeydown)
		if (mask.parentNode) mask.parentNode.removeChild(mask)
	}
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

/**
 * H5 图片选择：用隐藏的 <input type="file"> 模拟 uni.chooseImage。
 * 返回 tempFilePaths/blob URL 与原始 File（tempFiles[i].file），
 * 调用方上传时应优先传 File，只有小程序端才传 path。
 */
function chooseImage(options = {}) {
	if (typeof document === 'undefined' || !document.createElement) {
		if (typeof options.fail === 'function') options.fail(new Error('chooseImage unavailable'))
		if (typeof options.complete === 'function') options.complete({})
		return
	}
	const input = document.createElement('input')
	input.type = 'file'
	input.accept = 'image/*'
	input.multiple = Number(options.count || 1) > 1
	input.style.position = 'fixed'
	input.style.left = '-9999px'
	input.style.top = '0'
	input.style.opacity = '0'
	document.body.appendChild(input)
	let settled = false
	const finish = (ok, result, error) => {
		if (settled) return
		settled = true
		if (input.parentNode) input.parentNode.removeChild(input)
		if (ok && typeof options.success === 'function') options.success(result)
		if (!ok && typeof options.fail === 'function') options.fail(error || new Error('chooseImage:cancel'))
		if (typeof options.complete === 'function') options.complete(result || {})
	}
	input.onchange = () => {
		const files = Array.prototype.slice.call(input.files || [])
		if (!files.length) {
			finish(false, null, new Error('chooseImage:cancel'))
			return
		}
		const tempFilePaths = files.map((file) => URL.createObjectURL(file))
		const tempFiles = files.map((file, index) => ({
			path: tempFilePaths[index],
			size: file.size,
			name: file.name,
			type: file.type,
			file: file
		}))
		finish(true, { tempFilePaths, tempFiles })
	}
	input.oncancel = () => finish(false, null, new Error('chooseImage:cancel'))
	input.click()
}

const uni = {
	chooseImage,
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
	showActionSheet,
	showLoading,
	hideLoading,
	setClipboardData,
	getSystemInfoSync,
	getWindowInfo: getSystemInfoSync,
	createSelectorQuery,
	upx2px,
	createInnerAudioContext,
	getImageInfo,
	preloadPage(options = {}) {
		const done = (ok) => {
			if (ok && typeof options.success === 'function') options.success({})
			if (!ok && typeof options.fail === 'function') options.fail({})
			if (typeof options.complete === 'function') options.complete({})
		}
		const rawUrl = String(options.url || '').split('?')[0]
		if (!rawUrl || !router) {
			done(true)
			return Promise.resolve()
		}
		let loaders = []
		try {
			const resolved = router.resolve(toCleanUrl(rawUrl))
			loaders = (resolved.matched || []).map((record) => {
				const comp = record.components && record.components.default
				return typeof comp === 'function' ? comp : null
			}).filter(Boolean)
		} catch (error) {
			done(false)
			return Promise.resolve()
		}
		if (!loaders.length) {
			done(true)
			return Promise.resolve()
		}
		return Promise.all(loaders.map((load) => Promise.resolve().then(load))).then(() => {
			done(true)
		}).catch(() => {
			done(false)
		})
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
	createCanvasContext(canvasId, component) {
		let canvas = resolveCanvasElement(canvasId, component)
		if (!canvas) {
			canvas = document.createElement('canvas')
			if (canvasId) canvas.id = String(canvasId)
		}
		const attrW = Number(canvas.getAttribute('width'))
		const attrH = Number(canvas.getAttribute('height'))
		if (attrW > 0) canvas.width = attrW
		if (attrH > 0) canvas.height = attrH
		const ctx = canvas.getContext('2d')
		return wrapUniCanvasContext(ctx, canvas)
	},
	canvasToTempFilePath(options = {}, component) {
		try {
			const canvas = options.canvas
				|| resolveCanvasElement(options.canvasId, component)
			if (!canvas || typeof canvas.toDataURL !== 'function') {
				throw new Error('canvas not found')
			}
			const type = options.fileType === 'jpg' || options.fileType === 'jpeg' ? 'image/jpeg' : 'image/png'
			const quality = typeof options.quality === 'number' ? options.quality : 1
			const url = canvas.toDataURL(type, quality)
			if (!url || url === 'data:,') throw new Error('empty canvas export')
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
