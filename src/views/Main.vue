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

      if (!toTab || !fromTab) {
        this.tabTransition = 'none'
        return
      }
      const toIndex = TAB_ORDER.indexOf(toTab)
      const fromIndex = TAB_ORDER.indexOf(fromTab)
      this.tabTransition = toIndex < fromIndex ? 'slide-right' : 'slide-left'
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
    this.unbindAuthEvents()
  },
  methods: {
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
  transition: transform 0.3s ease;
  position: absolute;
  width: 100%;
  top: 0;
  left: 0;
  height: 100%;
		overflow: hidden;
		isolation: isolate;
		will-change: transform;
		backface-visibility: hidden;
	}

.slide-left-enter-active,
.slide-right-leave-active {
  z-index: 10;
}

.slide-left-leave-active,
.slide-right-enter-active {
  z-index: 1;
  pointer-events: none;
}

.slide-left-enter-from,
.slide-right-leave-to {
  transform: translateX(100%);
}

.slide-left-leave-to,
.slide-right-enter-from {
  transform: translateX(-100%);
}
</style>
