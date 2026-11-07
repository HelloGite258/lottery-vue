// Tawk.to 实时客服集成（仅 H5 生效）
// 配置来源：后台参数 gameBaseSet.base.tawk_config（Tawk 客服直链，如
// https://tawk.to/chat/6a6a1072d423521d43bc5157/1jun50gdq），由 parseTawkLink 解析出
// propertyId / widgetId。gameBaseSet 带本地缓存，冷启动通常立即可用；首次访问等接口返回后注入。
// 思路：拿到合法链接即全局注入 Tawk 嵌入脚本，但始终不渲染 Tawk 自带的聊天气泡
// （autoStart:false + start({showWidget:false})），站内自有客服图标是唯一入口。
// 玩家最小化聊天回到站内后，脚本仍在后台保持 socket 连接，
// 坐席回复通过 onUnreadCountChanged 实时推送未读数，驱动客服图标角标。
import { getGameBaseSet, subscribeGameBaseSet } from '@/store/app-store.js'
import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'

export const TAWK_UNREAD_CHANGED = 'app:tawk-unread-changed'

const state = {
	initialized: false,
	injected: false,
	ready: false,
	unreadCount: 0,
	// onUnreadCountChanged 是 Tawk 官方封装（tawk-messenger-vue 等）依赖的回调，
	// 一旦确认它会触发，就停用 onChatMessageAgent 的手动计数兜底，避免重复累加
	nativeUnreadSeen: false,
	// 上次同步给坐席的属性快照，用于跳过重复上报（见 syncTawkVisitor）
	lastVisitorKey: '',
	// setAttributes 要等 widget 挂载完才存在，未就绪时的重试计时器与剩余次数
	visitorRetryTimer: null,
	visitorRetryLeft: 0
}

// 从 Tawk 客服直链中提取 { propertyId, widgetId }，解析失败返回 null。
// 兼容 https://tawk.to/chat/{propertyId}/{widgetId}、https://embed.tawk.to/{propertyId}/{widgetId}
// 及裸格式 "{propertyId}/{widgetId}"；widgetId 缺省为 default
export function parseTawkLink(link) {
	// 去掉所有空白（后台配置偶尔混入空格/换行也能解析）
	const value = String(link || '').replace(/\s+/g, '')
	if (!value) return null
	const cleaned = value
		.replace(/^https?:\/\/[^/]*tawk\.to\//i, '')
		.replace(/^chat\//i, '')
	const segments = cleaned.split(/[/?#]/).filter(Boolean)
	const propertyId = segments[0] || ''
	if (!/^[0-9a-f]{20,}$/i.test(propertyId)) return null
	const widgetId = segments[1] && /^[\w-]+$/.test(segments[1]) ? segments[1] : 'default'
	return { propertyId, widgetId }
}

function getConfiguredTawkConfig() {
	const baseSet = getGameBaseSet()
	const base = (baseSet && baseSet.base) || {}
	// 后台实际字段为 tawk_config，兼容 tawk_link 写法
	return parseTawkLink(base.tawk_config || base.tawk_link)
}

export function getTawkChatPageUrl() {
	const config = getConfiguredTawkConfig()
	if (!config) return ''
	return `https://tawk.to/chat/${config.propertyId}/${config.widgetId}`
}

export const CUSTOMER_CHAT_OPEN = 'customer-chat:open'

export function openCustomerChat() {
	if (typeof uni === 'undefined' || !uni.$emit) return
	uni.$emit(CUSTOMER_CHAT_OPEN)
}

export function isTawkAvailable() {
	let available = false
	// #ifdef H5
	available = !!getConfiguredTawkConfig()
	// #endif
	return available
}

export function getTawkUnreadCount() {
	return state.unreadCount
}

export function onTawkUnreadChange(listener) {
	return onAppEvent(TAWK_UNREAD_CHANGED, listener)
}

function setUnreadCount(count) {
	const next = Math.max(0, Number(count) || 0)
	if (next === state.unreadCount) return
	state.unreadCount = next
	uni.$emit(TAWK_UNREAD_CHANGED, next)
}

function getTawkApi() {
	// #ifdef H5
	if (typeof window !== 'undefined' && window.Tawk_API) return window.Tawk_API
	// #endif
	return null
}

function safeCall(method) {
	const api = getTawkApi()
	if (!api || typeof api[method] !== 'function') return false
	try {
		api[method]()
		return true
	} catch (error) {
		return false
	}
}

function isChatMaximized() {
	const api = getTawkApi()
	try {
		return !!(api && typeof api.isChatMaximized === 'function' && api.isChatMaximized())
	} catch (error) {
		return false
	}
}

// 登录后把玩家身份同步给坐席（Tawk 后台会话里可直接看到玩家 ID / 手机号），退出登录不清除历史会话
function buildVisitorAttributes() {
	const session = getAuthSession()
	if (!isLoggedIn(session) || !session.userInfo) return null
	const info = session.userInfo
	// 字段名以 authUserInfo 的实际结构为准：id / user_name(本系统手机号存这里) / nickname
	const userId = info.id != null ? info.id : info.playerId
	if (userId == null || userId === '') return null
	// 坐席列表里的访客名直接用 ID，最便于跟后台对单（昵称另给一个自定义字段）
	const attributes = {
		name: String(userId),
		userId: String(userId)
	}
	const phone = String(info.user_name || '').trim()
	if (phone) attributes.phone = phone
	const nickname = String(info.nickname || '').trim()
	if (nickname) attributes.nickname = nickname
	return attributes
}

function scheduleVisitorRetry() {
	if (state.visitorRetryTimer || state.visitorRetryLeft <= 0) return
	state.visitorRetryLeft -= 1
	state.visitorRetryTimer = setTimeout(function() {
		state.visitorRetryTimer = null
		syncTawkVisitor()
	}, 1000)
}

function syncTawkVisitor() {
	const attributes = buildVisitorAttributes()
	if (!attributes) return
	const api = getTawkApi()
	// onBeforeLoad 阶段 setAttributes 还不存在，而 showWidget:false 时 onLoad 不保证触发，
	// 所以拿不到就排一次重试，别静默丢掉（否则坐席端永远只看到 Tawk 随机生成的访客名）
	if (!state.ready || !api || typeof api.setAttributes !== 'function') {
		scheduleVisitorRetry()
		return
	}
	// USER_INFO_UPDATED 每次刷新用户信息（含余额变动）都会派发，属性没变就不重复上报
	const key = JSON.stringify(attributes)
	if (key === state.lastVisitorKey) return
	state.lastVisitorKey = key
	try {
		api.setAttributes(attributes, function(error) {
			// 失败就撤销快照并重试，避免一次失败后被去重逻辑永久挡住
			if (!error) return
			state.lastVisitorKey = ''
			scheduleVisitorRetry()
		})
	} catch (error) {
		state.lastVisitorKey = ''
		scheduleVisitorRetry()
	}
}

// 打开聊天窗口；Tawk 未就绪（未配置 / 非 H5 / 脚本还没加载完）返回 false，调用方自行回退
export function openTawkChat() {
	if (!state.ready) return false
	// 气泡被隐藏时 maximize 不生效，需先 showWidget 再 maximize；
	// 玩家关闭聊天时 onChatMinimized 会再次 hideWidget，保证站内始终看不到默认气泡
	safeCall('showWidget')
	return safeCall('maximize')
}

// 关闭聊天窗口。minimize 会连带触发 onChatMinimized，那里再 hideWidget 收掉气泡
export function closeTawkChat() {
	return safeCall('minimize')
}

/* ---------------------------------------------------------------------------
 * 聊天窗外挂关闭按钮
 *
 * Tawk 的两种窗口形态里有一种不带原生关闭按钮，所以不做检测，一律挂一个上去。
 * 定位不能靠选择器：Tawk 的 iframe 全是 about:blank，id 每次加载随机生成，
 * 也没有 class/title。改用几何特征找——position:fixed 且 z-index 极高的 iframe
 * 就是 Tawk 那一摞，其中面积最大的是聊天面板。这样 Tawk 改 DOM 也不会失效。
 *
 * 只在 PC 宽度挂：手机上聊天窗铺满全屏，Tawk 自带的返回键够用。
 * ------------------------------------------------------------------------- */

const CLOSE_BUTTON_ID = 'tawk-external-close'
const CLOSE_BUTTON_STYLE_ID = 'tawk-external-close-style'
const CLOSE_BUTTON_SIZE = 28
// 每隔 CYCLE 转一圈，单圈耗时 SPIN，其余时间静止
const CLOSE_BUTTON_SPIN_CYCLE_MS = 3000
const CLOSE_BUTTON_SPIN_MS = 500
const CLOSE_BUTTON_GAP = 8
// 面板自带的 ☰ 菜单就在右上角，退回面板内侧摆放时要给它让开这么宽
const CLOSE_BUTTON_NATIVE_CLEARANCE = 44
const PC_MIN_WIDTH = 768
// Tawk 最高的 iframe 是 1000004，压在它上面
const CLOSE_BUTTON_Z_INDEX = 1000010

let closeButtonEl = null
let closeButtonTimer = null

function isPcViewport() {
	return typeof window !== 'undefined' && window.innerWidth >= PC_MIN_WIDTH
}

// Tawk 那一摞 iframe：固定定位 + 超高 z-index，且当前可见
function getVisibleTawkFrames() {
	if (typeof document === 'undefined') return []
	return Array.from(document.querySelectorAll('body iframe')).filter(function(frame) {
		const style = window.getComputedStyle(frame)
		if (style.position !== 'fixed' || style.visibility === 'hidden' || style.display === 'none') return false
		if (Number(style.zIndex) < 1000000) return false
		const rect = frame.getBoundingClientRect()
		return rect.width > 0 && rect.height > 0
	})
}

// 面积最大的那个就是聊天面板（其余是气泡、提示条之类的小块）
function getChatPanelRect() {
	let best = null
	getVisibleTawkFrames().forEach(function(frame) {
		const rect = frame.getBoundingClientRect()
		if (!best || rect.width * rect.height > best.width * best.height) best = rect
	})
	return best
}

// 关键帧只能写在样式表里，按钮是 JS 建的，所以单独注入一段
function ensureCloseButtonStyle() {
	if (typeof document === 'undefined') return
	if (document.getElementById(CLOSE_BUTTON_STYLE_ID)) return

	// 用关键帧百分比控制「转 0.5s、歇 2.5s」，比开定时器反复加类干净，
	// 标签页休眠再回来也不会错位
	const spinEnd = Math.round((CLOSE_BUTTON_SPIN_MS / CLOSE_BUTTON_SPIN_CYCLE_MS) * 100)
	const style = document.createElement('style')
	style.id = CLOSE_BUTTON_STYLE_ID
	style.textContent = [
		`@keyframes tawkCloseSpin{0%{transform:rotate(0deg)}${spinEnd}%{transform:rotate(360deg)}100%{transform:rotate(360deg)}}`,
		`#${CLOSE_BUTTON_ID} .tawk-close-glyph{display:block;animation:tawkCloseSpin ${CLOSE_BUTTON_SPIN_CYCLE_MS}ms linear infinite}`,
		// 悬浮时直接取消动画而不是 paused：paused 会卡在半路的歪角度
		`#${CLOSE_BUTTON_ID}:hover .tawk-close-glyph{animation:none;transform:rotate(0deg)}`,
		// 系统开了「减少动态效果」就别转，这类装饰性动画是该让位的
		`@media (prefers-reduced-motion:reduce){#${CLOSE_BUTTON_ID} .tawk-close-glyph{animation:none}}`
	].join('')
	document.head.appendChild(style)
}

function ensureCloseButton() {
	if (closeButtonEl) return closeButtonEl
	if (typeof document === 'undefined') return null

	ensureCloseButtonStyle()

	const button = document.createElement('div')
	button.id = CLOSE_BUTTON_ID
	button.setAttribute('role', 'button')
	button.setAttribute('aria-label', 'Close chat')
	// 叉单独包一层：只转字形，不动圆底和阴影
	const glyph = document.createElement('span')
	glyph.className = 'tawk-close-glyph'
	glyph.textContent = '×'
	button.appendChild(glyph)
	button.style.cssText = [
		'position:fixed',
		'display:none',
		'align-items:center',
		'justify-content:center',
		`width:${CLOSE_BUTTON_SIZE}px`,
		`height:${CLOSE_BUTTON_SIZE}px`,
		`z-index:${CLOSE_BUTTON_Z_INDEX}`,
		'border-radius:50%',
		'background:rgba(0,0,0,0.55)',
		'color:#fff',
		'font-size:20px',
		'line-height:1',
		'font-family:system-ui,-apple-system,sans-serif',
		'cursor:pointer',
		'user-select:none',
		'box-shadow:0 2px 8px rgba(0,0,0,0.28)'
	].join(';')
	button.addEventListener('click', function(event) {
		event.stopPropagation()
		closeTawkChat()
		hideCloseButton()
	})

	document.body.appendChild(button)
	closeButtonEl = button
	return button
}

function positionCloseButton() {
	const button = closeButtonEl
	if (!button) return
	const rect = getChatPanelRect()
	// 面板还没渲染出来（Tawk 有几百毫秒的延迟）就先不显示，等下一次轮询
	if (!rect || !isPcViewport()) {
		button.style.display = 'none'
		return
	}
	button.style.display = 'flex'

	// 默认摆在面板正上方、右边缘对齐：面板自带的 ☰ 菜单占着右上角，
	// 摆进面板内侧会直接压上去
	let left = rect.right - CLOSE_BUTTON_SIZE
	let top = rect.top - CLOSE_BUTTON_SIZE - CLOSE_BUTTON_GAP

	// 面板顶到视口上沿时上方没位置，退回面板内侧，并向左让开 ☰
	if (top < CLOSE_BUTTON_GAP) {
		top = rect.top + CLOSE_BUTTON_GAP
		left = rect.right - CLOSE_BUTTON_SIZE - CLOSE_BUTTON_NATIVE_CLEARANCE
	}

	// 兜住视口边界，别让按钮跑出屏幕
	left = Math.min(Math.max(left, CLOSE_BUTTON_GAP), window.innerWidth - CLOSE_BUTTON_SIZE - CLOSE_BUTTON_GAP)
	top = Math.max(top, CLOSE_BUTTON_GAP)

	button.style.left = `${Math.round(left)}px`
	button.style.top = `${Math.round(top)}px`
}

function showCloseButton() {
	if (!isPcViewport()) return
	if (!ensureCloseButton()) return
	positionCloseButton()
	if (closeButtonTimer) return
	// Tawk 打开后面板尺寸会变几次（加载、渲染、动画），轮询跟住；
	// resize 也一并覆盖，省得再单独监听
	closeButtonTimer = setInterval(positionCloseButton, 300)
}

function hideCloseButton() {
	if (closeButtonTimer) {
		clearInterval(closeButtonTimer)
		closeButtonTimer = null
	}
	if (closeButtonEl) closeButtonEl.style.display = 'none'
}

const TAWK_FRAME_MAX = 960
const TAWK_FRAME_WIDTH = 450
const TAWK_BUBBLE_GAP = 16
const watchedBubbleFrames = new WeakSet()
let tawkBubbleWatching = false

function readFrameDocument(frame) {
	try {
		return frame.contentDocument || null
	} catch (error) {
		return null
	}
}

function isTawkBubbleFrame(frame) {
	const doc = readFrameDocument(frame)
	if (!doc) return false
	// 气泡内部是 .tawk-min-container，聊天窗是 .tawk-max-container，别把聊天窗钉到手机框上
	return !!(doc.querySelector('.tawk-min-container') && !doc.querySelector('.tawk-max-container'))
}

function setBubbleStyle(frame, property, value) {
	if (frame.style.getPropertyValue(property) === value && frame.style.getPropertyPriority(property) === 'important') return
	frame.style.setProperty(property, value, 'important')
}

// 宽屏时页面被收成中间 450px。Tawk 气泡是相对整个窗口固定的，
// 第二份会落到手机框右边的黑边上。只留一份，并把它收到手机框右下角。
function placeTawkBubbles() {
	if (typeof document === 'undefined' || typeof window === 'undefined') return
	const frames = Array.from(document.querySelectorAll('iframe')).filter(isTawkBubbleFrame)
	const wide = window.innerWidth > TAWK_FRAME_MAX
	const gutter = Math.max(0, (window.innerWidth - TAWK_FRAME_WIDTH) / 2)
	frames.forEach(function(frame, index) {
		if (!watchedBubbleFrames.has(frame)) {
			watchedBubbleFrames.add(frame)
			const observer = new MutationObserver(function() {
				placeTawkBubbles()
			})
			observer.observe(frame, { attributes: true, attributeFilter: ['style'] })
		}
		if (index > 0) {
			setBubbleStyle(frame, 'display', 'none')
			setBubbleStyle(frame, 'visibility', 'hidden')
			return
		}
		if (!wide) {
			if (frame.getAttribute('data-tawk-frame-pinned') === '1') {
				frame.style.removeProperty('right')
				frame.style.removeProperty('left')
				frame.removeAttribute('data-tawk-frame-pinned')
			}
			return
		}
		frame.setAttribute('data-tawk-frame-pinned', '1')
		setBubbleStyle(frame, 'left', 'auto')
		setBubbleStyle(frame, 'right', `${Math.round(gutter + TAWK_BUBBLE_GAP)}px`)
	})
}

function watchTawkBubbles() {
	if (tawkBubbleWatching || typeof window === 'undefined') return
	tawkBubbleWatching = true
	let attempts = 0
	const timer = window.setInterval(function() {
		attempts += 1
		placeTawkBubbles()
		if (attempts >= 40) window.clearInterval(timer)
	}, 200)
	window.addEventListener('resize', placeTawkBubbles)
	placeTawkBubbles()
}

function injectTawkScript(config) {
	if (state.injected) return
	state.injected = true

	const api = window.Tawk_API = window.Tawk_API || {}
	window.Tawk_LoadStart = new Date()

	// 禁用自动启动：默认流程会先渲染出 Tawk 自带气泡。
	// 不能在 onBeforeLoad 里再调 start()：新版脚本经常不理会 autoStart:false，
	// 自己已经启动过一次，onBeforeLoad 里再 start() 就会再挂一个气泡。
	api.autoStart = false
	let startRequested = false
	function requestStart() {
		if (startRequested || typeof api.start !== 'function') return
		startRequested = true
		try {
			api.start({ showWidget: false })
		} catch (error) {
			startRequested = false
		}
	}
	api.onBeforeLoad = function() {
		// 能进这里说明 widget 已经在启动，记下标记，避免 onload 再 start 一次
		startRequested = true
		state.ready = true
		// showWidget:false 时 onLoad 可能不触发，这里也同步一次玩家身份
		// （此刻 setAttributes 多半还没挂上，syncTawkVisitor 会自己排重试）
		state.visitorRetryLeft = 20
		syncTawkVisitor()
	}
	api.onLoad = function() {
		state.ready = true
		// 兜底：老版本 widget 不认 autoStart/showWidget 参数时仍会渲染气泡，这里再隐藏一次
		safeCall('hideWidget')
		watchTawkBubbles()
		state.visitorRetryLeft = 20
		syncTawkVisitor()
	}
	// 坐席回复且玩家未打开聊天窗时触发，count 为当前会话未读消息数（打开聊天窗后归零）
	api.onUnreadCountChanged = function(count) {
		state.nativeUnreadSeen = true
		if (isChatMaximized()) return
		setUnreadCount(count)
	}
	// 兜底计数：部分版本 widget 不派发 onUnreadCountChanged 时退化为逐条累加
	api.onChatMessageAgent = function() {
		if (state.nativeUnreadSeen || isChatMaximized()) return
		setUnreadCount(state.unreadCount + 1)
	}
	api.onChatMaximized = function() {
		setUnreadCount(0)
		showCloseButton()
	}
	api.onChatMinimized = function() {
		hideCloseButton()
		safeCall('hideWidget')
	}

	// 每次身份变化都重置重试预算，避免早期重试耗尽后再登录补不上
	const resyncVisitor = function() {
		state.visitorRetryLeft = 20
		syncTawkVisitor()
	}
	onAppEvent(APP_EVENTS.AUTH_CHANGED, resyncVisitor)
	onAppEvent(APP_EVENTS.USER_INFO_UPDATED, resyncVisitor)

	const script = document.createElement('script')
	script.async = true
	script.src = `https://embed.tawk.to/${config.propertyId}/${config.widgetId}`
	script.charset = 'UTF-8'
	script.setAttribute('crossorigin', '*')
	const first = document.getElementsByTagName('script')[0]
	if (first && first.parentNode) {
		first.parentNode.insertBefore(script, first)
	} else {
		document.head.appendChild(script)
	}
	// 脚本自己没启动（确实遵守了 autoStart:false）时，再手动启动一次。
	// onload 时若 onBeforeLoad 已走过，startRequested 为 true，这里不会再开一份。
	script.addEventListener('load', function() {
		window.setTimeout(function() {
			if (!startRequested) requestStart()
		}, 600)
		watchTawkBubbles()
	})
}

export function initTawk() {
	// #ifdef H5
	if (state.initialized || typeof window === 'undefined' || typeof document === 'undefined') return
	state.initialized = true

	// 订阅时会立即用当前值（含本地缓存）回调一次；之后接口刷新 gameBaseSet 再次触发。
	// 本次会话内首个合法 tawk_link 生效，后续变更下次启动生效
	subscribeGameBaseSet(function() {
		if (state.injected) return
		const config = getConfiguredTawkConfig()
		if (config) injectTawkScript(config)
	})
	// #endif
}
