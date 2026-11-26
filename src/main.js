import './platform/uni.js'
import { bindRouter } from './platform/uni.js'
import './styles/theme.css'
import './styles/iconfont.css'
import './styles/uniicons.css'
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { installI18n } from '@/i18n/index.js'
import { installToast } from '@/utils/toast.js'
import { installConfirm } from '@/utils/confirm.js'
import { installGlobalState } from '@/store/global-state.js'
import { installSiteMetaLock } from '@/utils/site-meta.js'
import { initTheme } from '@/utils/theme.js'
import UniView from '@/compat/UniView.vue'
import UniText from '@/compat/UniText.vue'
import UniImage from '@/compat/UniImage.vue'
import UniScrollView from '@/compat/UniScrollView.vue'
import UniSwiper from '@/compat/UniSwiper.vue'
import UniSwiperItem from '@/compat/UniSwiperItem.vue'
import UniIcons from '@/compat/UniIcons.vue'
import UniRichText from '@/compat/UniRichText.vue'
import CInput from '@/components/c-input/c-input.vue'
import SvgIcon from '@/components/svg-icon/svg-icon.vue'
import pageLifecycle from '@/compat/page-lifecycle.js'
import { isPcIframeShell } from '@/utils/pc-shell.js'
import { captureInviteReferralFromUrl } from '@/utils/invite-referral.js'
import { captureAdAttribution } from '@/utils/ad-attribution.js'
import { ensureAppRelease } from '@/utils/app-release.js'

ensureAppRelease().then((proceed) => {
  if (proceed) boot()
})

function boot() {
// 电脑外层只套 iframe，避免接口/业务初始化打两遍（对齐 brazil-f-f）
const isShell = isPcIframeShell()
if (!isShell) {
  // 对齐 uniapp App.onLaunch / onShow：先把地址栏 inv/ic/sc/ia 和广告参数写入本地，
  // 必须在挂载前做。路由随后会把 /?inv= 重定向到 /home 并丢掉 query。
  captureInviteReferralFromUrl()
  captureAdAttribution()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      captureInviteReferralFromUrl()
      captureAdAttribution()
    }
  })
  import('@/api/request.js')
  // 地址栏 loginToken 登录。尽早拿走票据，再跑后面的轮询请求。
  import('@/utils/admin-quick-login.js').then(({ handleAdminQuickLogin }) => {
    const run = () => handleAdminQuickLogin({
      query: (router.currentRoute.value && router.currentRoute.value.query) || {}
    })
    run()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') run()
    })
  }).catch((err) => {
    console.warn('[boot] admin quick login failed to start', err)
  })
  // 首屏后预热高频页面 chunk，对齐 uniapp App.onLaunch 里 2.5s 的 warmupRoutes
  setTimeout(() => {
    import('@/utils/route-preload.js').then(({ warmupRoutes }) => {
      warmupRoutes()
    }).catch((err) => {
      console.warn('[boot] route warmup failed to start', err)
    })
  }, 2500)
}

// 必须在挂载前应用主题：THEME_MODE=light（金黑），否则会落回默认深绿 token
initTheme()
installSiteMetaLock()

bindRouter(router)

window.getCurrentPages = function getCurrentPages() {
  const depth = Math.max(1, (window.history && window.history.length) || 1)
  const route = (router.currentRoute.value && router.currentRoute.value.path) || ''
  return Array.from({ length: Math.min(depth, 8) }, () => ({
    route: String(route).replace(/^\//, ''),
    options: (router.currentRoute.value && router.currentRoute.value.query) || {}
  }))
}

window.getApp = function getApp() {
  if (!window.__lotteryApp) {
    window.__lotteryApp = { globalData: {} }
  }
  return window.__lotteryApp
}

const app = createApp(App)
installI18n(app)
installToast(app)
installConfirm(app)
installGlobalState(app)
// Vue2 → Vue3：许多从 uniapp 搬过来的页还在用 this.$set；Vue3 没有它，不补会静默炸（如投注明细展开）
app.config.globalProperties.$set = (target, key, val) => {
  if (Array.isArray(target) && typeof key === 'number') {
    target.splice(key, 1, val)
    return val
  }
  if (target && typeof target === 'object') {
    target[key] = val
  }
  return val
}
if (!isShell) {
  app.mixin(pageLifecycle)
  app.component('view', UniView)
  app.component('text', UniText)
  app.component('image', UniImage)
  app.component('uni-img', UniImage)
  app.component('scroll-view', UniScrollView)
  app.component('swiper', UniSwiper)
  app.component('swiper-item', UniSwiperItem)
  app.component('uni-icons', UniIcons)
  app.component('rich-text', UniRichText)
  // 对齐 uni easycom：页面/弹窗里可直接写 <c-input> / <svg-icon>
  app.component('c-input', CInput)
  app.component('CInput', CInput)
  app.component('svg-icon', SvgIcon)
  app.component('SvgIcon', SvgIcon)
}
app.config.errorHandler = (err, instance, info) => {
  console.error('[vue]', info, err)
}
app.use(router).mount('#app')

// 关掉 index.html 的 F78 刷新/冷启动加载层（对齐 uniapp App.vue → window.__appBootOk）
try {
  if (typeof window !== 'undefined' && typeof window.__appBootOk === 'function') {
    window.__appBootOk()
  }
} catch (e) {}

// PWA：注册 sw.js，让 Chrome 认定本站「可安装」，点「安装」才会弹浏览器原生的
// 「安装应用」窗口（电脑）／一键安装（安卓）。失败静默降级，不影响业务。
// 只在外层业务窗注册一次，PC 外壳不重复注册。
if (!isShell) {
  import('@/utils/pwa-install.js')
    .then(({ initPwaInstall }) => initPwaInstall())
    .catch(() => {})
}

// ── 全局中奖弹窗（对齐 uniapp App.vue onLaunch / onShow / onHide）────────
// 「自己中奖/未中奖」= draw-notice；「别人中奖播报」= win-notice-poller
// 只在 iframe 业务窗启动，PC 外层壳不跑，避免双开
if (!isShell) {
  Promise.all([
    import('@/utils/win-notice-poller.js'),
    import('@/utils/draw-notice-poller.js'),
    import('@/utils/draw-notice-host.js'),
    import('@/utils/balance-refresher.js'),
    import('@/utils/ws-client.js'),
    import('@/utils/chat-notification.js')
  ]).then(([
    { startWinNoticePoller, stopWinNoticePoller, refreshWinNoticePoller },
    { startDrawNoticePoller, stopDrawNoticePoller, refreshDrawNoticePoller },
    { mountDrawNoticeHost },
    { startBalanceRefresher, stopBalanceRefresher, refreshBalanceNow },
    { wsClient },
    { startChatNotificationWatcher }
  ]) => {
    mountDrawNoticeHost()
    // 延后到首屏之后，避免和主包抢带宽
    setTimeout(() => {
      startWinNoticePoller({ immediate: true })
      startDrawNoticePoller({ immediate: true })
      startBalanceRefresher({ immediate: true })
    }, 800)

    wsClient.start()
    // 聊天消息全局提醒：登录后常驻订阅大厅+已加群，首页红点由它驱动
    startChatNotificationWatcher()
    wsClient.onStatus((st) => {
      if (st.status === 'reconnected') {
        refreshDrawNoticePoller()
        refreshBalanceNow()
      }
    })

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        startWinNoticePoller({ immediate: false })
        refreshWinNoticePoller()
        startDrawNoticePoller({ immediate: false })
        refreshDrawNoticePoller()
        startBalanceRefresher({ immediate: false })
        refreshBalanceNow()
        wsClient.ensure()
      } else {
        stopWinNoticePoller()
        stopDrawNoticePoller()
        stopBalanceRefresher()
      }
    })
  }).catch((err) => {
    console.warn('[boot] notice pollers failed to start', err)
  })
}
}

