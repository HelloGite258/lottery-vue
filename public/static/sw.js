/**
 * 最小 Service Worker。
 *
 * 存在的唯一目的：让 Chrome 判定本站「可安装」，从而抛出 beforeinstallprompt，
 * 安卓用户点「添加到主屏幕」就是系统级一键安装，不用再看文字步骤。
 *
 * 刻意不做任何缓存，也不监听 fetch。
 * 空的 fetch 监听会让浏览器每个请求都先等脚本一拍，页面会发卡。
 * 站点是实时投注/开奖，缓存旧页面的风险远大于收益。
 * Chrome 现在判断能否安装，不再要求必须有 fetch 监听。
 *
 * 部署要求：必须从站点根路径提供，作用域才覆盖 /。
 * 打包后文件在 /static/sw.js，nginx 加一条映射到根：
 *   location = /sw.js { alias /站点目录/static/sw.js; }
 *
 * 阶段二做 Web 推送时，在本文件追加 push / notificationclick 监听即可，无需重做。
 */

// 新版本立即接管，避免用户停在旧 SW 上
self.addEventListener('install', () => {
	self.skipWaiting()
})

self.addEventListener('activate', (event) => {
	event.waitUntil(self.clients.claim())
})
