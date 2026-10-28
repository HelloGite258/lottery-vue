<template>
  <div class="main-container">
    <div :class="['page-wrapper', { 'no-foot': hideFoot }]">
      <RouterView v-slot="{ Component, route }">
        <transition :name="tabTransition">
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

    <home-register-bonus-popup
      v-if="showTurntablePopup"
      :reward-amount="turntableRewardAmount"
      @close="showTurntablePopup = false"
    />
  </div>
</template>

<script>
import { homeMock } from '@/mock/home.js'
import { queryOpenDrawSchedule, queryGamePrizeConfig, queryGameBetConfig } from '@/api/draw-schedule.js'
import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
import { clearHomeTurntableDismissed } from '@/utils/home-turntable-popup.js'
import { loadHomeActivities } from '@/utils/home-activities.js'
import { parseRegisterBonusParams } from '@/utils/pc-register-bonus-params.js'
import {
  refreshGameBaseSet,
  setGamePrizeConfig,
  getGamePrizeConfig as getCachedGamePrizeConfig,
  setGameBetConfig,
  getGameBetConfig as getCachedGameBetConfig
} from '@/store/app-store.js'
import { setDrawScheduleCache, hasDrawScheduleCache } from '@/store/draw-schedule-cache.js'
import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
import HomeRegisterBonusPopup from '@/pages/index/components/HomeRegisterBonusPopup.vue'
import { tabFromRoute } from '@/utils/route-map.js'
import { saveAppActiveTab } from '@/utils/tab-navigation.js'

const KEEP_ALIVE_VIEWS = ['Home', 'Agent', 'Account', 'Promotions', 'Results', 'Tris']
const TAB_ORDER = ['home', 'agent', 'results', 'tris', 'promotions', 'account']

export default {
  name: 'MainShell',
  components: {
    AppTabbar,
    HomeRegisterBonusPopup
  },
  data() {
    return {
      KEEP_ALIVE_VIEWS,
      navItems: homeMock.navItems,
      quickSheetOpen: false,
      tabTransition: 'tab-fade',
      showTurntablePopup: false,
      turntablePopupPending: false,
      turntableActivityReady: false,
      turntableActivity: null,
      turntableRewardAmount: 7.77,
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
      const toTab = tabFromRoute({ path: to })
      const fromTab = tabFromRoute({ path: from })
      if (TAB_ORDER.indexOf(toTab) !== -1) saveAppActiveTab(toTab)
      if (TAB_ORDER.indexOf(toTab) === -1 || TAB_ORDER.indexOf(fromTab) === -1) {
        this.tabTransition = 'tab-fade'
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
    // 首入未登录展示「注册就送」弹窗（原 PC 开屏关闭后置 pending，开屏下线后这里直接打开）
    this.turntablePopupPending = true
    this.loadTurntableActivity()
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
      queryGameBetConfig()
        .then((data) => setGameBetConfig(data))
        .catch((error) => console.warn('load game bet config failed', error))
    },
    prefetchBetDrawSchedule() {
      if (hasDrawScheduleCache()) return
      queryOpenDrawSchedule()
        .then((list) => setDrawScheduleCache(list))
        .catch(() => {})
    },
    tryShowFirstEntryTurntable() {
      if (!this.turntablePopupPending || !this.turntableActivityReady) return
      if (!this.turntableActivity) {
        this.turntablePopupPending = false
        return
      }
      if (isLoggedIn(getAuthSession())) {
        this.turntablePopupPending = false
        return
      }
      clearHomeTurntableDismissed()
      try {
        const app = getApp()
        app.globalData = app.globalData || {}
        if (app.globalData.__homeTurntableShown) {
          this.turntablePopupPending = false
          return
        }
        app.globalData.__homeTurntableShown = true
      } catch (error) {
        this.turntablePopupPending = false
        return
      }
      this.turntablePopupPending = false
      this.showTurntablePopup = true
    },
    loadTurntableActivity() {
      loadHomeActivities()
        .then((list) => {
          const activity = (Array.isArray(list) ? list : []).find((item) => Number(item && item.id) === 12) || null
          const params = parseRegisterBonusParams(activity && activity.params)
          this.turntableActivity = activity
          this.turntableRewardAmount = params && params.rewardAmount > 0 ? params.rewardAmount : 7.77
        })
        .catch(() => {
          this.turntableActivity = null
        })
        .finally(() => {
          this.turntableActivityReady = true
          this.tryShowFirstEntryTurntable()
        })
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
