// PWA「添加到主屏幕」引导的判定与状态。
//
// 现在的策略（2026-11）：
//   电脑 / 安卓 Chrome —— 已经能装（manifest + sw.js 就位），点「安装」直接弹浏览器
//     自己的「安装应用」窗口，不弹我们自己的图文步骤；
//   iOS —— 系统压根不给安装 API，只能 分享 → 添加到主屏幕，继续用图文步骤；
//   电脑拿不到原生事件（已装过 / 非 HTTPS / 浏览器不支持）—— 只提示地址栏的安装图标。
// 原生事件的接住在 index.html 内联脚本里（早于 Vue，事件只触发一次，错过就没有）。
const DISMISS_KEY = 'pwaInstallGuideDismissedAt'
// 用户关掉后的静默期，避免反复骚扰
const DISMISS_QUIET_DAYS = 14

// 原生安装事件（beforeinstallprompt）在 index.html 的内联脚本里接住 ——
// 它早于 Vue，且这类事件只触发一次，错过就再也没有了。
// 这里只读写这个槽位，不再自己注册监听，否则同一个事件被取两次，第二次 prompt() 会抛错。
const PROMPT_EVENT_KEY = '__pwaPromptEvent'

/**
 * 注册 Service Worker。
 * 它不做缓存，唯一作用是让 Chrome 判定站点可安装、进而抛出 beforeinstallprompt，
 * 安卓才能走系统级一键安装。注册失败（未部署 /sw.js、非 HTTPS 等）静默降级到手动引导。
 */
function registerServiceWorker() {
	// #ifdef H5
	try {
		if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
		// SW 只在 HTTPS 或 localhost 下可用，其它环境直接跳过，避免控制台报错
		const host = window.location.hostname
		const secure = window.location.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1'
		if (!secure) return
		const register = () => {
			navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {})
		}
		// 等首屏资源加载完再注册，别和首屏抢带宽。
		// 注意：这个模块是 main.js 里异步 import 进来的，执行时 load 可能已经过了，
		// 那时再挂 load 监听会永远等不到 —— readyState 已是 complete 就直接注册。
		if (document.readyState === 'complete') register()
		else window.addEventListener('load', register, { once: true })
	} catch (error) {}
	// #endif
}

export function initPwaInstall() {
	// #ifdef H5
	if (typeof window === 'undefined') return
	registerServiceWorker()
	window.addEventListener('appinstalled', () => {
		window[PROMPT_EVENT_KEY] = null
		markInstallGuideDismissed()
	})
	// #endif
}

/** 是否已经以「独立应用」方式打开（即已添加到主屏幕并从图标启动） */
export function isStandalone() {
	// #ifdef H5
	try {
		if (typeof window === 'undefined') return false
		// iOS 用私有属性，其它平台用媒体查询
		if (window.navigator && window.navigator.standalone === true) return true
		return !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
	} catch (error) {
		return false
	}
	// #endif
	// #ifndef H5
	return true
	// #endif
}

/** 平台判定：ios / android / other */
export function getPwaPlatform() {
	// #ifdef H5
	try {
		const ua = String(window.navigator.userAgent || '')
		if (/iPad|iPhone|iPod/.test(ua)) return 'ios'
		// iPadOS 13+ 的 Safari 会伪装成 Mac，用触点数辅助判断
		if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return 'ios'
		if (/Android/i.test(ua)) return 'android'
	} catch (error) {}
	// #endif
	return 'other'
}

/**
 * App 内置浏览器（WebView）判定。
 * 这类环境两端都装不了：iOS 的内置 WebView 没有「添加到主屏幕」入口，
 * Android 的 WebView 也没有浏览器菜单。唯一出路是让用户在系统浏览器里重新打开。
 */
const IN_APP_UA = /MicroMessenger|WeiBo|QQ\/|MQQBrowser|FBAN|FBAV|FB_IAB|FBSV|Instagram|Line\/|Twitter|TikTok|musical_ly|Snapchat|KAKAOTALK|Zalo/i

export function isInAppBrowser() {
	// #ifdef H5
	try {
		return IN_APP_UA.test(String(window.navigator.userAgent || ''))
	} catch (error) {
		return false
	}
	// #endif
	return false
}

/** iOS 上是否是 Safari 本尊（第三方浏览器都会带自己的标识） */
function isIosSafariBrowser() {
	// #ifdef H5
	try {
		const ua = String(window.navigator.userAgent || '')
		return !/CriOS|EdgiOS|FxiOS|OPiOS|OPT\//i.test(ua)
	} catch (error) {
		return true
	}
	// #endif
	return true
}

/**
 * 统一的引导形态判定，抽屉入口和自动引导层共用一份，避免两处逻辑走偏。
 *
 *   native       Android 且原生安装弹窗可用（注册 SW 后才有）
 *   iosSafari    iOS Safari —— 展示 Safari 版指引图
 *   iosOther     iOS 第三方浏览器(Chrome/Edge 等) —— 展示 Chrome 版指引图
 *   iosInApp     iOS App 内置浏览器 —— 装不了，提示改用 Safari
 *   android      Android 普通浏览器 —— 文字步骤
 *   androidInApp Android App 内置浏览器 —— 装不了，提示改用系统浏览器
 *   desktop      桌面端 —— 文字步骤
 */
export function getInstallGuideMode() {
	// #ifdef H5
	if (hasNativePrompt()) return 'native'
	const platform = getPwaPlatform()
	const inApp = isInAppBrowser()
	if (platform === 'ios') {
		if (inApp) return 'iosInApp'
		return isIosSafariBrowser() ? 'iosSafari' : 'iosOther'
	}
	if (platform === 'android') {
		return inApp ? 'androidInApp' : 'android'
	}
	return 'desktop'
	// #endif
	// #ifndef H5
	return 'desktop'
	// #endif
}

/** 指引截图路径；没有对应截图的形态返回空串，调用方退回文字步骤 */
export function getInstallGuideImage(mode) {
	if (mode === 'iosSafari') return '/static/install/pwa-install-safari.webp'
	if (mode === 'iosOther') return '/static/install/pwa-install-chrome.webp'
	return ''
}

/** 当前窗口是否握着一个还没用掉的原生安装事件 */
export function hasNativePrompt() {
	try {
		return !!(typeof window !== 'undefined' && window[PROMPT_EVENT_KEY])
	} catch (error) {
		return false
	}
}

/** 取出本窗的安装事件。事件是一次性的，取完即作废，避免重复 prompt */
function takePromptEvent() {
	try {
		const event = window[PROMPT_EVENT_KEY]
		if (!event) return null
		window[PROMPT_EVENT_KEY] = null
		return event
	} catch (error) {
		return null
	}
}

/** 把事件交给浏览器：弹它自己的「安装应用」窗口（电脑端就是这个原生对话框） */
async function promptWithEvent(event) {
	try {
		event.prompt()
		const choice = await event.userChoice
		if (choice && choice.outcome === 'accepted') {
			markInstallGuideDismissed()
			return 'native'
		}
		// 用户在原生弹窗里点了取消：什么都没装，横幅别收，下次还能再点
		return 'cancelled'
	} catch (error) {
		return ''
	}
}

/**
 * 唤起浏览器原生安装弹窗。
 * 返回 true = 已唤起（无论用户最终是否同意），false = 当前不可用，需要走手动引导。
 */
export async function showNativePrompt() {
	const event = takePromptEvent()
	if (!event) return false
	const result = await promptWithEvent(event)
	return result === 'native'
}

/**
 * 电脑端是两层 index.html：业务跑在 iframe 里，安装按钮也在 iframe 里，
 * 但 beforeinstallprompt 只发给顶层文档。所以把点击转发给父窗，由父窗拿事件调 prompt()。
 * 点击产生的用户激活会冒泡到祖先窗口，顶层调 prompt() 不算无手势调用。
 * 返回 'native' 表示父窗已弹窗，空串表示父窗拿不到事件（老版本外层 / 跨域嵌入）。
 */
function promptThroughParent() {
	return new Promise((resolve) => {
		let parent = null
		try {
			if (typeof window === 'undefined' || window.self === window.top) {
				resolve('')
				return
			}
			parent = window.parent
		} catch (error) {
			resolve('')
			return
		}
		if (!parent) {
			resolve('')
			return
		}

		let settled = false
		const finish = (outcome) => {
			if (settled) return
			settled = true
			window.removeEventListener('message', onMessage)
			resolve(outcome)
		}
		const onMessage = (event) => {
			const data = event && event.data
			if (!data || data.type !== 'f78:install-result' || data.id !== id) return
			if (data.outcome === 'accepted') markInstallGuideDismissed()
			finish(data.outcome === 'accepted' ? 'native' : (data.outcome === 'dismissed' ? 'cancelled' : ''))
		}
		const id = `pwa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

		window.addEventListener('message', onMessage)
		try {
			parent.postMessage({ type: 'f78:install-request', id }, '*')
		} catch (error) {
			finish('')
			return
		}
		// 父窗没接住（老外层、跨域嵌入）就别让按钮一直等着
		setTimeout(() => finish(''), 4000)
	})
}

/**
 * 统一的安装入口动作，首页横幅与侧边抽屉共用，避免两处各写一套。
 * 返回：
 *   'already' 已在独立应用里打开（装过了），调用方给个已添加提示即可
 *   'native'  已弹出浏览器原生安装窗口并确认安装，不用再展示图文步骤
 *   'cancelled' 原生安装窗口弹过但用户取消了，调用方什么都不用做
 *   'guide'   需要展示图文步骤（iOS / 安卓没有原生安装事件时）
 *   'manual'  电脑端拿不到原生安装事件，只能提示用户点地址栏的安装图标（不要弹图文步骤）
 */
export async function requestInstall() {
	if (isStandalone()) return 'already'
	// ① 本窗握着事件（手机浏览器、电脑未套壳）
	const localEvent = takePromptEvent()
	if (localEvent) {
		const prompted = await promptWithEvent(localEvent)
		if (prompted) return prompted
	}
	// ② 电脑套壳：事件在顶层窗口，转发过去由父窗调 prompt()
	const throughParent = await promptThroughParent()
	if (throughParent) return throughParent
	// ③ 浏览器给不出原生安装：iOS / 安卓只能图文步骤；电脑端只提示地址栏安装图标
	const platform = getPwaPlatform()
	if (platform === 'ios' || platform === 'android') return 'guide'
	return 'manual'
}

export function markInstallGuideDismissed() {
	try {
		uni.setStorageSync(DISMISS_KEY, Date.now())
	} catch (error) {}
}

/** 是否处于「刚被用户关掉」的静默期：首页横幅与弹层共用同一份状态 */
export function isInstallGuideQuiet() {
	return isWithinQuietPeriod()
}

function isWithinQuietPeriod() {
	try {
		const at = Number(uni.getStorageSync(DISMISS_KEY)) || 0
		if (!at) return false
		return Date.now() - at < DISMISS_QUIET_DAYS * 24 * 60 * 60 * 1000
	} catch (error) {
		return false
	}
}

/**
 * 是否该展示引导层。
 * 已装、静默期内、或平台压根装不了，都不展示。
 */
export function shouldShowInstallGuide() {
	// #ifdef H5
	if (isStandalone()) return false
	if (isWithinQuietPeriod()) return false
	const platform = getPwaPlatform()
	// 桌面端不引导：这是移动优先的产品，桌面装 PWA 价值低
	if (platform !== 'ios' && platform !== 'android') return false
	return true
	// #endif
	// #ifndef H5
	return false
	// #endif
}
