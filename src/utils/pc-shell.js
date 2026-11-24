/** 电脑外层：只套手机框 iframe，真正业务跑在 iframe 里（对齐 brazil-f-f） */
export function isPcDesktop() {
	return /Windows|Macintosh/i.test(navigator.userAgent) || window.innerWidth > window.innerHeight
}

export function isInIframe() {
	return window.self !== window.top
}

/**
 * 手机框外壳最低启用宽度。
 * 外壳里的 iframe 是 width:56vh 居中的，窗口越窄两侧的缝越细，窄到一定程度就只剩
 * 几像素的一条背景色，看起来像「页面没占满、左边有条缝」。
 * 所以只有真的够宽（≥900px）才套壳；所有手机、窄桌面窗口直接全宽渲染。
 */
export const PC_SHELL_MIN_WIDTH = 900

export function isPcIframeShell() {
	if (!isPcDesktop() || isInIframe()) return false
	const w = window.innerWidth || document.documentElement.clientWidth || 0
	if (w < PC_SHELL_MIN_WIDTH) return false
	// 宽度够但比高度小（竖着的桌面窗口）也不套壳：56vh 会超过窗口宽，没意义
	return w > (window.innerHeight || document.documentElement.clientHeight || 0)
}

/**
 * 真·电脑浏览器（排除手机 / 平板 / 微信内置浏览器）。
 * 用于「第三方收银台这种整页应用」的分支：在电脑上嵌进窄 iframe 会按 980px 桌面版渲染再缩放，
 * 字小到看不清，所以改在新标签整页打开。
 * 注意不能用 isPcDesktop()：横屏手机会被判成「宽 > 高」，iPadOS 13+ 的 UA 还伪装成 Macintosh。
 */
export function isDesktopBrowser() {
	if (typeof navigator === 'undefined') return false
	const ua = navigator.userAgent || ''
	if (/Android|iPhone|iPod|iPad|Mobile|HarmonyOS|MicroMessenger/i.test(ua)) return false
	return isPcDesktop()
}

export function buildPcIframeSrc() {
	try {
		const url = new URL(window.location.href)
		url.searchParams.delete('_t')
		url.searchParams.set('_t', String(Date.now()))
		return url.toString()
	} catch (error) {
		return window.location.origin + '/home'
	}
}
