<template>
  <MobileHome
    class="page-view-inner"
    embedded
    :home-data="homeData"
    :auth-session="authSession"
    @session-updated="refreshAuthSession"
    @switch-tab="onSwitchTab"
    @quick-sheet-change="onQuickSheet"
  />
</template>

<script>
import { homeMock } from '@/mock/home.js'
import { getAuthSession } from '@/utils/auth-storage.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
import MobileHome from '@/pages/index/components/MobileHome.vue'
import { navigateAppTab } from '@/utils/tab-navigation.js'
import { requireLoginForTab } from '@/utils/auth-gate.js'
import { refreshBalanceNow } from '@/utils/balance-refresher.js'

export default {
  name: 'Home',
  components: { MobileHome },
  data() {
    return {
      homeData: { ...homeMock },
      authSession: { token: '', userInfo: null },
      _offUserInfoUpdated: null,
      _offAuthChanged: null
    }
  },
  created() {
    this.bootHome()
  },
  activated() {
    this.refreshAuthSession()
    this.refreshBalance()
  },
  beforeUnmount() {
    this.unbindAuthEvents()
  },
  onLoad() {
    this.bootHome()
  },
  onShow() {
    this.refreshAuthSession()
    this.refreshBalance()
  },
  onHide() {},
  onUnload() {
    this.unbindAuthEvents()
  },
  methods: {
    onSwitchTab(key) {
      // 页内入口（如底部「邀请好友/代理」）与底栏走同一道登录闸门
      if (!requireLoginForTab(key)) return
      navigateAppTab(key, 'home')
    },
    bootHome() {
      this.refreshAuthSession()
      this.bindAuthEvents()
      // 首页不再请求 TRIS / CHISPAZO 开奖日程，直接使用 mock 里的导航与基础文案
    },
    onQuickSheet() {
      // 底栏在 Main，快选层打开时由页面自行处理；此处预留
    },
    refreshAuthSession() {
      this.authSession = getAuthSession()
    },
    /**
     * 从其他页面切回首页时拉一次 /user/gameUser，保证顶部余额是服务端最新值
     * （第三方支付回来、别的端投注、后台补币等场景靠本地缓存是看不到的）。
     * 未登录不发请求——refreshBalanceNow 内部会判断登录态直接返回。
     * onShow 与 activated 会接连触发，这里用 800ms 去重，避免同一时刻打两次。
     */
    refreshBalance() {
      const now = Date.now()
      if (now - (this._lastBalanceRefreshAt || 0) < 800) return
      this._lastBalanceRefreshAt = now
      refreshBalanceNow({ force: true })
    },
    bindAuthEvents() {
      this.unbindAuthEvents()
      this._offUserInfoUpdated = onAppEvent(APP_EVENTS.USER_INFO_UPDATED, () => this.refreshAuthSession())
      this._offAuthChanged = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => this.refreshAuthSession())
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
    }
  }
}
</script>

<style scoped>
.page-view-inner {
  height: 100%;
  min-height: 0;
}
</style>
