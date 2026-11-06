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
