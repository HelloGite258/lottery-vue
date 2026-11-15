/**
 * 最小 Service Worker（/static/sw.js 副本）。
 *
 * 与 public/sw.js 同一份代码，保留给已经按老方式部署的站点：
 *   location = /sw.js { alias /站点目录/static/sw.js; }
 * 改动时两份要同步。
 *
 * 唯一目的：让 Chrome 判定本站「可安装」，从而抛出 beforeinstallprompt，
 * 电脑端点「安装」直接弹浏览器原生的「安装应用」窗口，安卓是系统级一键安装。
 * 不做缓存：站点是实时投注/开奖，缓存旧页面风险远大于收益。
 */

self.addEventListener('install', () => {
	self.skipWaiting()
})

self.addEventListener('activate', (event) => {
	event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', () => {})
