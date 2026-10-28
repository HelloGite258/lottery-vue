/**
 * 全局主题配置（代码写死，前端不提供切换入口）
 *
 * 切换主题：只改下面这一行的 THEME_MODE（'dark' | 'light'），重新发布即可。
 * 颜色 Token 定义在 /static/theme.css：深色为默认（:root），
 * 浅色通过 html[data-theme="light"] 覆盖。
 */

export const THEME_DARK = 'dark'
export const THEME_LIGHT = 'light'

/** ★ 全局主题在这里写死 ★ */
export const THEME_MODE = THEME_LIGHT

const STORAGE_KEY = 'app_theme'

/** 两种主题下浏览器状态栏/地址栏的着色（对应 --th-bg） */
const META_THEME_COLOR = {
	[THEME_DARK]: '#02070d',
	[THEME_LIGHT]: '#0A0A0A'
}

export function getThemeMode() {
	return THEME_MODE === THEME_LIGHT ? THEME_LIGHT : THEME_DARK
}

export function isLightTheme() {
	return getThemeMode() === THEME_LIGHT
}

/** 启动时调用：把写死的主题应用到文档（H5） */
export function initTheme() {
	const mode = getThemeMode()
	// #ifdef H5
	try {
		const root = document.documentElement
		if (mode === THEME_LIGHT) {
			root.setAttribute('data-theme', THEME_LIGHT)
		} else {
			root.removeAttribute('data-theme')
		}
		let meta = document.querySelector('meta[name="theme-color"]')
		if (!meta) {
			meta = document.createElement('meta')
			meta.setAttribute('name', 'theme-color')
			document.head.appendChild(meta)
		}
		meta.setAttribute('content', META_THEME_COLOR[mode] || META_THEME_COLOR[THEME_DARK])
	} catch (error) {}
	// #endif
	// 同步到 storage：index.html 的内联脚本靠它在下次启动的首帧前应用主题（防闪烁）
	try {
		uni.setStorageSync(STORAGE_KEY, mode)
	} catch (error) {}
}
