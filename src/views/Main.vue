<template>
  <div class="main-container">
    <div :class="['page-wrapper', { 'no-foot': hideFoot }]">
      <RouterView v-slot="{ Component, route }">
        <transition :name="tabTransition" :css="tabTransition !== 'none'">
          <keep-alive :include="KEEP_ALIVE_VIEWS">
            <component
              :is="Component"
              v-if="Component"
              :key="String(route.name || route.path)"
              class="page-view"
            />
          </keep-alive>
        </transition>
      </RouterView>
    </div>

    <app-tabbar
      v-show="!hideFoot"
      :class="{ 'tab-nav-faded': quickSheetOpen }"
      :items="navItems"
      :current="activeTab"
      :route-enabled="true"
    />

    <!-- 红包雨全局宿主：登录态 + 场次时间内 + 不在游戏/充值页 → 自动降红包雨 -->
    <MoneyRainHost />

    <!-- 登录/注册就地底部弹出：首页等 tab 页点登录不再跳 /auth 整页 -->
    <AuthSheetHost />

    <!-- 充值就地底部弹出：各页面点「充值」不再跳 /recharge 整页 -->
    <RechargeSheetHost />
  </div>
</template>

<script>
import { homeMock } from '@/mock/home.js'
import { queryOpenDrawSchedule, queryGamePrizeConfig } from '@/api/draw-schedule.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
import {
  refreshGameBaseSet,
  setGamePrizeConfig,
  getGamePrizeConfig as getCachedGamePrizeConfig,
  getGameBetConfig as getCachedGameBetConfig,
  refreshGameBetConfig
} from '@/store/app-store.js'
import { setDrawScheduleCache, hasDrawScheduleCache } from '@/store/draw-schedule-cache.js'
import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
import MoneyRainHost from '@/components/money-rain/money-rain-host.vue'
import AuthSheetHost from '@/components/auth-sheet-host/auth-sheet-host.vue'
import RechargeSheetHost from '@/components/recharge-sheet/recharge-sheet.vue'
import { tabFromRoute, SHELL_PATH_TO_TAB } from '@/utils/route-map.js'
import { saveAppActiveTab } from '@/utils/tab-navigation.js'
import { consumePopNavigation } from '@/utils/pop-navigation.js'
import { isDualPageSliding } from '@/utils/route-progress.js'

const KEEP_ALIVE_VIEWS = ['Home', 'Agent', 'Account', 'Promotions', 'Results', 'Tris', 'Live']
const TAB_ORDER = ['home', 'agent', 'results', 'tris', 'live', 'promotions', 'account']

export default {
  name: 'MainShell',
  components: {
    AppTabbar,
    MoneyRainHost,
    AuthSheetHost,
    RechargeSheetHost
  },
  data() {
    return {
      KEEP_ALIVE_VIEWS,
      navItems: homeMock.navItems,
      quickSheetOpen: false,
      tabTransition: 'tab-fade',
      _offUserInfoUpdated: null,
      _offAuthChanged: null
    }
  },
  computed: {
    activeTab() {
      return tabFromRoute(this.$route)
    },
    hideFoot() {
      const meta = (this.$route && this.$route.meta) || {}
      if (meta.hideTabbar) return true
      return this.activeTab === 'tris'
    }
  },
  watch: {
    '$route.path'(to, from) {
      const toTab = SHELL_PATH_TO_TAB[to] || ''
      const fromTab = SHELL_PATH_TO_TAB[from] || ''
      if (toTab) saveAppActiveTab(toTab)

      // 浏览器前进/后退（iOS 左右滑手势）：目标页多是 keep-alive 缓存页，
      // 应该瞬时切换。再套淡入/滑动转场就会被看成「页面刷新了一下」，直接关掉。
      if (consumePopNavigation()) {
        this.tabTransition = 'none'
        return
      }

      // 双页滑动转场（ghost 克隆页在滑）本身就是横向抽屉动画，
      // 这里再叠一层 CSS 转场就变成动两次了，让位给 ghost。
      if (isDualPageSliding()) {
        this.tabTransition = 'none'
        return
      }

      // 子页路径不在六个主页面里。以前这里会把来源算成首页，于是对缓存页再播一次横滑。
      // 回到主页面时直接显示，不再淡入。
      if (toTab && !fromTab) {
        this.tabTransition = 'none'
        return
      }

      if (!toTab || !fromTab || toTab === fromTab) {
        this.tabTransition = 'none'
        return
      }
      const toIndex = TAB_ORDER.indexOf(toTab)
      const fromIndex = TAB_ORDER.indexOf(fromTab)

      // 底栏切换不走 CSS 淡入/单页位移，那会在两页之间露出黑底。
      // 旧页克隆一份收走，新页贴着它一起滑出来。
      this.tabTransition = 'none'
      this.startTabDrawer(toIndex < fromIndex ? 'back' : 'forward')
    }
  },
  mounted() {
    this.bindAuthEvents()
    this.loadGameBaseSet()
    this.loadGamePrizeConfig()
    this.loadGameBetConfig()
    setTimeout(() => this.prefetchBetDrawSchedule(), 800)
  },
  beforeUnmount() {
    this.cancelTabDrawer()
    this.unbindAuthEvents()
  },
  methods: {
    placeDrawerGhost(node, zIndex) {
      node.classList.add('page-drawer-ghost')
      node.setAttribute('aria-hidden', 'true')
      Object.assign(node.style, {
        position: 'absolute',
        top: '0',
        left: '0',
        width: '100%',
        height: '100%',
        margin: '0',
        zIndex: String(zIndex),
        pointerEvents: 'none',
        overflow: 'hidden',
        transition: 'none',
        transform: 'translate3d(0,0,0)',
        // 提前提升为合成层：动画阶段只做合成位移，不再整屏重绘。
        willChange: 'transform',
        backfaceVisibility: 'hidden',
        webkitBackfaceVisibility: 'hidden'
      })
      return node
    },
    // cloneNode 不复制滚动位置。首页滚在中间时，克隆页会跳回顶部，
    // 滑入瞬间就是「内容跳一下」——按原节点把 scrollTop/scrollLeft 搬过去。
    syncCloneScroll(source, clone) {
      const fromList = source.querySelectorAll('*')
      const toList = clone.querySelectorAll('*')
      const len = Math.min(fromList.length, toList.length)
      for (let i = 0; i < len; i++) {
        const s = fromList[i]
        const d = toList[i]
        if (!s || !d) continue
        if (s.scrollTop || s.scrollLeft) {
          d.scrollTop = s.scrollTop
          d.scrollLeft = s.scrollLeft
        }
      }
    },
    cancelTabDrawer() {
      this._drawerToken = null
      if (this._drawerTimer) {
        clearTimeout(this._drawerTimer)
        this._drawerTimer = null
      }
      const wrapper = this._drawerWrapper
      if (!wrapper) return
      wrapper.querySelectorAll('.page-drawer-ghost').forEach((node) => node.remove())
      const page = wrapper.querySelector('.page-view')
      this.clearPageMotion(page)
      this._drawerWrapper = null
    },
    finishTabDrawer(token, page) {
      if (this._drawerToken !== token) return
      this._drawerToken = null
      if (this._drawerTimer) {
        clearTimeout(this._drawerTimer)
        this._drawerTimer = null
      }
      const wrapper = this._drawerWrapper
      if (wrapper) wrapper.querySelectorAll('.page-drawer-ghost').forEach((node) => node.remove())
      this.clearPageMotion(page)
      this._drawerWrapper = null
    },
    // 动画期间给真实页加过 transform（会改变 fixed 子元素的包含块），
    // 结束时必须全部清掉，否则悬浮广告/弹窗的 fixed 定位永久失效。
    clearPageMotion(page) {
      if (!page) return
      page.style.transform = ''
      page.style.transition = ''
      page.style.willChange = ''
      page.style.pointerEvents = ''
      page.style.visibility = ''
    },
    startTabDrawer(direction) {
      const wrapper = this.$el && this.$el.querySelector('.page-wrapper')
      const current = wrapper && wrapper.querySelector('.page-view')
      if (!wrapper || !current) return
      this.cancelTabDrawer()
      const ghost = this.placeDrawerGhost(current.cloneNode(true), 10)
      this.syncCloneScroll(current, ghost)
      wrapper.appendChild(ghost)
      this._drawerWrapper = wrapper
      const token = {}
      this._drawerToken = token
      // reveal 式抽屉：不再克隆新页。真实新页此刻已在底层可见，
      // 浏览器必然优先把它画完整——旧页快照从上面滑走揭开它。
      // 之前克隆新页预热 2 帧只够画完头部，滑动中就是「头部先到、
      // 内容还透着旧页」的撕裂帧（2026-11-13 帧流捕获实锤）。
      const sign = direction === 'back' ? -1 : 1
      const timing = 'transform 0.32s cubic-bezier(0.22, 0.72, 0.22, 1)'
      const alive = () => this._drawerToken === token
      const nextFrame = (fn) =>
        requestAnimationFrame(() => {
          if (!alive()) return
          fn()
        })

      this.$nextTick(() => {
        if (!alive()) return
        /*
         * 新页可能是异步组件（路由懒加载）：$nextTick 时新节点还没挂上。
         * 原来的写法这时会直接 finishTabDrawer → ghost 被移除、动画一秒都不播，
         * 视觉上就是「硬切 / 闪过去」。台式机 chunk 快、刚好赶得上，
         * 手机（弱 CPU / 慢网络 / 已缓存但组件首次解析）经常赶不上，于是只有手机端闪。
         * 这里改成最多等 45 帧（≈750ms，足够手机下载并解析一个懒加载 chunk）
         * 让新页出现，等到了再正常播抽屉。
         */
        let waited = 0
        const begin = () => {
          if (!alive()) return
          if (!ghost.isConnected) {
            this.finishTabDrawer(token, null)
            return
          }
          // 过渡期间新旧页可能同时存在（且旧的在前），必须显式排除旧节点，
          // 否则会把位移加到正在被移除的旧页上，新页依旧是「瞬间出现」。
          const views = Array.from(wrapper.querySelectorAll('.page-view'))
          const page = views.filter((node) => node !== current && node !== ghost).pop() || null
          if (!page) {
            if (waited++ < 45) {
              requestAnimationFrame(begin)
            } else {
              this.finishTabDrawer(token, null)
            }
            return
          }
          // 新页只带 12% 起始位移给一点跟进感，全程 88% 以上在视口内，
          // 绘制不受位移影响；期间禁点，防止动画中点到新页。
          page.style.transition = 'none'
          page.style.transform = `translate3d(${sign * 12}%,0,0)`
          page.style.willChange = 'transform'
          page.style.pointerEvents = 'none'
          void page.offsetWidth
          // 预热旧页快照：静止可见 2 帧，画完再动。
          void ghost.offsetHeight
          nextFrame(() =>
            nextFrame(() => {
              if (!alive() || !ghost.isConnected) {
                this.finishTabDrawer(token, page)
                return
              }
              // 旧页滑走揭开新页，新页同步归位。
              page.style.transition = timing
              ghost.style.transition = timing
              page.style.transform = 'translate3d(0,0,0)'
              ghost.style.transform = `translate3d(${-sign * 100}%,0,0)`
              this._drawerTimer = setTimeout(() => this.finishTabDrawer(token, page), 380)
            })
          )
        }
        begin()
      })
    },
    bindAuthEvents() {
      this.unbindAuthEvents()
      this._offUserInfoUpdated = onAppEvent(APP_EVENTS.USER_INFO_UPDATED, () => {})
      this._offAuthChanged = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => {})
    },
    unbindAuthEvents() {
      if (this._offUserInfoUpdated) {
        this._offUserInfoUpdated()
        this._offUserInfoUpdated = null
      }
      if (this._offAuthChanged) {
        this._offAuthChanged()
        this._offAuthChanged = null
      }
    },
    loadGameBaseSet() {
      refreshGameBaseSet().catch((error) => {
        console.warn('load game base set failed', error)
      })
    },
    loadGamePrizeConfig() {
      if (getCachedGamePrizeConfig() !== null) {
        // still refresh in background
      }
      queryGamePrizeConfig()
        .then((data) => setGamePrizeConfig(data))
        .catch((error) => console.warn('load game prize config failed', error))
    },
    loadGameBetConfig() {
      if (getCachedGameBetConfig() !== null) return
      // 走 store 的并发去重：移动端首页也在拉同一份配置，
      // 两边各自裸请求会同时打两遍 /drawSchedule/queryGameBetConfig
      refreshGameBetConfig()
        .catch((error) => console.warn('load game bet config failed', error))
    },
    prefetchBetDrawSchedule() {
      if (hasDrawScheduleCache()) return
      queryOpenDrawSchedule()
        .then((list) => setDrawScheduleCache(list))
        .catch(() => {})
    }
  }
}
</script>

<style scoped>
.main-container {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: transparent;
}

.page-wrapper {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: var(--th-bg, #0a0a0a);
}

/* 苹果左右滑会先露出旧画面，再让 Vue 换页。这一帧如果还在淡入，页面就会闪一下。
   ⚠️ 必须排除抽屉层：.page-drawer-ghost 是旧页快照，它**就靠 transform 滑走**；
   一旦被这里的 transform:none 压掉，旧页会停在原地直到 380ms 后被移除，
   用户看到的就是「点一下 → 画面不动 → 突然变新页」，也就是手机端的「闪过去」。
   同理，正在做抽屉位移的新页（.page-view[style*=translate3d]）也要放行。 */
:global(html.history-nav) .tab-fade-enter-active:not(.page-drawer-ghost),
:global(html.history-nav) .tab-fade-leave-active:not(.page-drawer-ghost),
:global(html.history-nav) .slide-left-enter-active:not(.page-drawer-ghost),
:global(html.history-nav) .slide-left-leave-active:not(.page-drawer-ghost),
:global(html.history-nav) .slide-right-enter-active:not(.page-drawer-ghost),
:global(html.history-nav) .slide-right-leave-active:not(.page-drawer-ghost) {
  transition: none !important;
  animation: none !important;
  transform: none !important;
  opacity: 1 !important;
}

:global(html.history-nav) .page-view:not(.page-drawer-ghost) {
  transition: none !important;
  animation: none !important;
  opacity: 1 !important;
}

.page-wrapper.no-foot {
  /* tris / 独立页自带底栏或全屏 */
}

.page-view {
  height: 100%;
  min-height: 0;
  width: 100%;
  overflow: hidden;
}

.tab-fade-enter-active,
.tab-fade-leave-active {
  transition: opacity 0.18s ease;
}

.tab-fade-enter-from,
.tab-fade-leave-to {
  opacity: 0;
}

.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active {
  position: absolute;
  width: 100%;
  top: 0;
  left: 0;
  height: 100%;
}

/* 在上面动的那一页：往右切是新页从右边盖上来，往回切是旧页向右抽走。 */
.slide-left-enter-active,
.slide-right-leave-active {
  z-index: 2;
  transition: transform 0.3s ease;
}

/* 底下那页不动。留一个位移，活动页里 position:fixed 的底图才不会铺满全屏盖住抽屉。 */
.slide-left-leave-active,
.slide-right-enter-active {
  z-index: 1;
  transform: translate3d(0, 0, 0);
}

.slide-left-leave-active,
.slide-right-leave-active {
  pointer-events: none;
}

.slide-left-enter-from,
.slide-right-leave-to {
  transform: translateX(100%);
}
</style>
