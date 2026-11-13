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
import { tabFromRoute, SHELL_PATH_TO_TAB } from '@/utils/route-map.js'
import { saveAppActiveTab } from '@/utils/tab-navigation.js'
import { consumePopNavigation } from '@/utils/pop-navigation.js'
import { isDualPageSliding } from '@/utils/route-progress.js'

const KEEP_ALIVE_VIEWS = ['Home', 'Agent', 'Account', 'Promotions', 'Results', 'Tris']
const TAB_ORDER = ['home', 'agent', 'results', 'tris', 'promotions', 'account']

export default {
  name: 'MainShell',
  components: {
    AppTabbar,
    MoneyRainHost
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

      // ⚠️ 首页参与的切换不做抽屉滑屏，直接瞬切。
      // startTabDrawer 是把新旧页各 cloneNode 一份去滑（真实页 visibility:hidden），
      // 克隆页要重新 paint 整屏；首页有上百个图块 + 哑光渐变 + 阴影，
      // 0.32s 动画窗口内画不完，滑入的那一页就是空白 → 表现为「切过去闪一下」。
      // 我的↔代理 这类轻页面克隆瞬间就有内容，所以不闪（2026-11-13 用户反馈）。
      if (toTab === 'home' || fromTab === 'home') {
        this.cancelTabDrawer()
        this.tabTransition = 'none'
        return
      }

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
        transform: 'translate3d(0,0,0)'
      })
      return node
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
      if (page) page.style.visibility = ''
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
      if (page) page.style.visibility = ''
      this._drawerWrapper = null
    },
    startTabDrawer(direction) {
      const wrapper = this.$el && this.$el.querySelector('.page-wrapper')
      const current = wrapper && wrapper.querySelector('.page-view')
      if (!wrapper || !current) return
      this.cancelTabDrawer()
      const ghost = this.placeDrawerGhost(current.cloneNode(true), 4)
      wrapper.appendChild(ghost)
      this._drawerWrapper = wrapper
      const token = {}
      this._drawerToken = token
      // 往右切：新页从右边贴着旧页进来，旧页向左收。往回切相反。
      // 只移动克隆出来的画面。真实页面不做位移，底部弹窗和侧边抽屉仍相对整屏固定。
      const sign = direction === 'back' ? -1 : 1
      this.$nextTick(() => {
        if (this._drawerToken !== token) return
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (this._drawerToken !== token || !ghost.isConnected) return
            const page = wrapper.querySelector('.page-view')
            if (!page) {
              this.finishTabDrawer(token, null)
              return
            }
            const incoming = this.placeDrawerGhost(page.cloneNode(true), 3)
            wrapper.appendChild(incoming)
            page.style.visibility = 'hidden'
            const timing = 'transform 0.32s cubic-bezier(0.22, 0.72, 0.22, 1)'
            incoming.style.transition = 'none'
            incoming.style.transform = `translate3d(${sign * 100}%,0,0)`
            void incoming.offsetWidth
            incoming.style.transition = timing
            ghost.style.transition = timing
            incoming.style.transform = 'translate3d(0,0,0)'
            ghost.style.transform = `translate3d(${-sign * 100}%,0,0)`
            this._drawerTimer = setTimeout(() => this.finishTabDrawer(token, page), 360)
          })
        })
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

/* 苹果左右滑会先露出旧画面，再让 Vue 换页。这一帧如果还在淡入，页面就会闪一下。 */
:global(html.history-nav) .tab-fade-enter-active,
:global(html.history-nav) .tab-fade-leave-active,
:global(html.history-nav) .slide-left-enter-active,
:global(html.history-nav) .slide-left-leave-active,
:global(html.history-nav) .slide-right-enter-active,
:global(html.history-nav) .slide-right-leave-active,
:global(html.history-nav) .page-view {
  transition: none !important;
  animation: none !important;
  transform: none !important;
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
