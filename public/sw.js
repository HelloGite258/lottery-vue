/**
 * 最小 Service Worker（站点根路径版本）。
 *
 * 存在的唯一目的：让 Chrome 判定本站「可安装」，从而抛出 beforeinstallprompt。
 * 电脑端点「安装」时弹出的就是浏览器原生的「安装应用」窗口（专用窗口打开），
 * 安卓则是系统级一键安装，不用再看图文步骤。
 *
 * 部署说明：必须从站点根路径提供，作用域才覆盖 /。
 * public/sw.js 打包后就是 /sw.js，无需 nginx 额外配置。
 * （/static/sw.js 是同一份副本，留给已经配了 `location = /sw.js { alias .../static/sw.js; }`
 *   的旧部署；改动时两份要同步。）
 *
 * 刻意不做任何缓存：站点是实时投注/开奖，缓存旧页面的风险远大于收益。
 * fetch 监听只做「不拦截」的空转，用来满足部分 Chrome 版本对可安装性的要求。
 */

self.addEventListener('install', () => {
	// 新版本立即接管，避免用户停在旧 SW 上
	self.skipWaiting()
})

self.addEventListener('activate', (event) => {
	// claim 之后顶层页面立刻受控，不装 SW 的父窗口也能被判定为可安装
	event.waitUntil(self.clients.claim())
})

// 不调用 respondWith：请求原样走网络，SW 只是「在场」
self.addEventListener('fetch', () => {})
