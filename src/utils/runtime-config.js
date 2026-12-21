// 运行时配置读取入口（对齐 brazil-f-f 的 utils/runtime-config.ts）。
// 配置来自 public/runtime-config.js，由 index.html 在应用脚本之前同步引入，
// 所以这里读到的值在应用启动时一定已经就绪，不需要等待。

export const CONFIG_KEY = 'siteConfig'

export function getAppConfig() {
	const config = (typeof window !== 'undefined' && window.__APP_CONFIG__) || {}
	return config
}

/** 接口根地址，兜底回落到 siteConfig.baseApiUrl（老配置仍然有效） */
export function getServerRoot(fallback = '') {
	const root = getAppConfig().SERVER_ROOT
	if (root) return String(root)
	return String(fallback || '')
}
