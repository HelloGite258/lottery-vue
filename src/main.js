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

// 电脑外层只套 iframe，避免接口/业务初始化打两遍（对齐 brazil-f-f）
const isShell = isPcIframeShell()
if (!isShell) {
  import('@/api/request.js')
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

