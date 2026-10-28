/** 电脑外层：只套手机框 iframe，真正业务跑在 iframe 里（对齐 brazil-f-f） */
export function isPcDesktop() {
	return /Windows|Macintosh/i.test(navigator.userAgent) || window.innerWidth > window.innerHeight
}

export function isInIframe() {
	return window.self !== window.top
}

export function isPcIframeShell() {
	return isPcDesktop() && !isInIframe()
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
