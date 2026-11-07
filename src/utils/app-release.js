import { APP_RELEASE } from '@/config/app-release.js'

const RELOAD_KEY = 'app_release_reload_for'

function stripReloadFlag() {
	try {
		const url = new URL(window.location.href)
		if (!url.searchParams.has('_r')) return
		url.searchParams.delete('_r')
		const next = url.pathname + url.search + url.hash
		window.history.replaceState(window.history.state, '', next)
	} catch (error) {}
}

async function dropBrowserCache() {
	try {
		if (window.caches && caches.keys) {
			const keys = await caches.keys()
			await Promise.all(keys.map((key) => caches.delete(key)))
		}
	} catch (error) {}
	try {
		if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
			const regs = await navigator.serviceWorker.getRegistrations()
			await Promise.all(regs.map((reg) => reg.unregister()))
		}
	} catch (error) {}
}

/**
 * 对比服务器上的 release.json。
 * 不一致就清掉浏览器缓存并整页重新请求；一致才继续启动。
 * 返回 false 表示正在跳转，调用方不要再挂载。
 */
export function ensureAppRelease() {
	if (typeof window === 'undefined' || typeof fetch !== 'function') {
		return Promise.resolve(true)
	}
	return fetch('/release.json?t=' + Date.now(), { cache: 'no-store' })
		.then((res) => (res.ok ? res.json() : null))
		.then(async (data) => {
			const remote = data && data.version != null ? String(data.version).trim() : ''
			if (!remote || remote === APP_RELEASE) {
				stripReloadFlag()
				return true
			}
			let last = ''
			try { last = sessionStorage.getItem(RELOAD_KEY) || '' } catch (error) {}
			if (last === remote) return true
			try { sessionStorage.setItem(RELOAD_KEY, remote) } catch (error) {}
			await dropBrowserCache()
			const url = new URL(window.location.href)
			url.searchParams.set('_r', remote)
			window.location.replace(url.toString())
			return false
		})
		.catch(() => true)
}
