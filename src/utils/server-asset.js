import siteConfig from '@/config/site.js'

/** http(s):// 或 // 开头的绝对地址（含协议相对写法） */
const ABSOLUTE_RE = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i

/**
 * 把服务端返回的相对资源地址补成可直接加载的地址。
 *
 * 聊天图片由接口上传后只回 `/temp/chat/...`，这个路径挂在 API 服务的 context-path 下
 * （game-business 配的是 `/api`，实际可达地址是 `/api/temp/**`）。
 * 直接把 `/temp/...` 写进 image 的 src，浏览器会打到前端静态目录上 → 一律 404，
 * 表现就是"消息出来了但图片不显示"。这里统一用 baseApiUrl（origin + context-path）
 * 补一次前缀；已经是绝对地址或 data:/blob: 的原样返回。
 *
 * @param {string} url 服务端下发的地址
 * @returns {string} 可直接用于 <image src> 的地址
 */
export function resolveServerAsset(url) {
	const value = String(url == null ? '' : url).trim()
	if (!value) return ''
	if (ABSOLUTE_RE.test(value) || value.indexOf('data:') === 0 || value.indexOf('blob:') === 0) return value
	const base = String(siteConfig.baseApiUrl || '').replace(/\/+$/, '')
	if (!base) return value
	const path = value.charAt(0) === '/' ? value : `/${value}`
	// 已经带了前缀（历史消息里可能存过 /api/temp/...）就不再叠加
	if (path === base || path.indexOf(`${base}/`) === 0) return path
	return `${base}${path}`
}

export default resolveServerAsset
