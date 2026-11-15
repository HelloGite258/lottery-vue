// PWA「添加到主屏幕」引导的判定与状态。
//
// 为什么需要引导：iOS 完全不提供安装提示，只能用户自己走 分享 → 添加到主屏幕，
// 不教用户就几乎没人会装；Android 的原生安装横幅要求注册了 Service Worker，
// 阶段一还没有，所以两端都先用手动引导，等阶段二有了 SW 再自动切到原生弹窗。
const DISMISS_KEY = 'pwaInstallGuideDismissedAt'
// 用户关掉后的静默期，避免反复骚扰
const DISMISS_QUIET_DAYS = 14

// Android 的原生安装事件（有 SW 时才会触发），提前接住备用
let deferredPrompt = null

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
		// 等首屏加载完再注册，别和首屏资源抢带宽
		window.addEventListener('load', () => {
			navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {})
		})
	} catch (error) {}
	// #endif
}

export function initPwaInstall() {
	// #ifdef H5
	if (typeof window === 'undefined') return
	registerServiceWorker()
	window.addEventListener('beforeinstallprompt', (event) => {
		// 拦掉浏览器自带的横幅，改由我们的引导层在合适时机唤起
		event.preventDefault()
		deferredPrompt = event
	})
	window.addEventListener('appinstalled', () => {
		deferredPrompt = null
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

/** 是否有 Android 原生安装弹窗可用（阶段二注册 SW 后才会有） */
export function hasNativePrompt() {
	return !!deferredPrompt
}

/**
 * 唤起 Android 原生安装弹窗。
 * 返回 true = 已唤起（无论用户最终是否同意），false = 当前不可用，需要走手动引导。
 */
export async function showNativePrompt() {
	if (!deferredPrompt) return false
	try {
		deferredPrompt.prompt()
		const result = await deferredPrompt.userChoice
		deferredPrompt = null
		if (result && result.outcome === 'accepted') {
			markInstallGuideDismissed()
		}
		return true
	} catch (error) {
		deferredPrompt = null
		return false
	}
}

/**
 * 统一的安装入口动作，首页横幅与侧边抽屉共用，避免两处各写一套。
 * 返回：
 *   'already' 已在独立应用里打开（装过了），调用方给个已添加提示即可
 *   'native'  已唤起系统安装弹窗，不用再展示图文步骤
 *   'guide'   需要展示图文步骤，调用方用 getInstallGuideMode() 取形态再打开弹窗
 */
export async function requestInstall() {
	// #ifdef H5
	if (isStandalone()) return 'already'
	const mode = getInstallGuideMode()
	// 安卓有原生安装弹窗就直接用系统的，用户取消或失败再退回图文步骤
	if (mode === 'native') {
		const prompted = await showNativePrompt()
		if (prompted) return 'native'
	}
	// #endif
	return 'guide'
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
