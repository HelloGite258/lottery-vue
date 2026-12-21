<template>
  <div class="main-container">
    <div :class="['page-wrapper', { 'no-foot': hideFoot }]">
      <!-- 底栏 tab 之间 / 子页回主页面：瞬时切换，不做任何转场。
           原来那套「克隆当前整页 → 快照滑走」的抽屉已经移除，原因见 script 里 watcher 的注释。 -->
      <RouterView v-slot="{ Component, route }">
        <keep-alive :include="KEEP_ALIVE_VIEWS">
          <component
            :is="Component"
            v-if="Component"
            :key="String(route.name || route.path)"
            class="page-view"
          />
        </keep-alive>
      </RouterView>
    </div>

    <app-tabbar
      v-show="!hideFoot"
      :class="{ 'tab-nav-faded': quickSheetOpen }"
      :items="navItems"
      :current="activeTab"
      :route-enabled="true"
    />

    <!-- 登录/注册就地底部弹出：首页等 tab 页点登录不再跳 /auth 整页 -->
    <AuthSheetHost />

    <!-- 充值就地底部弹出：各页面点「充值」不再跳 /recharge 整页 -->
    <RechargeSheetHost />

    <!-- 邀请红包：分享链接带 ?hb= 落地、登录/注册成功后弹出 -->
    <RedPacketPopup />

    <!-- 邀请宝箱：全站入口（首页横幅 / 抽屉推广位 / 活动列表 / 活动切换器）统一就地弹层，
         不再跳 /activity/invite-chest 路由页 -->
    <InviteChestSheetHost />
  </div>
</template>

<script>
import { homeMock } from '@/mock/home.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
import { refreshGameBaseSet } from '@/store/app-store.js'
import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
import AuthSheetHost from '@/components/auth-sheet-host/auth-sheet-host.vue'
import RechargeSheetHost from '@/components/recharge-sheet/recharge-sheet.vue'
import RedPacketPopup from '@/components/red-packet-popup/red-packet-popup.vue'
import InviteChestSheetHost from '@/components/invite-chest-sheet/invite-chest-sheet.vue'
import { setRedPacketPageReady } from '@/utils/red-packet-claim.js'
import { tabFromRoute, SHELL_PATH_TO_TAB } from '@/utils/route-map.js'
import { saveAppActiveTab } from '@/utils/tab-navigation.js'

// 底栏 tab 常驻缓存；第四格是客服页（组件 name 是 CustomerServicePage）
const KEEP_ALIVE_VIEWS = ['Home', 'Agent', 'Account', 'Promotions', 'Results', 'Tris', 'CustomerServicePage']

export default {
  name: 'MainShell',
  components: {
    AppTabbar,
    AuthSheetHost,
    RechargeSheetHost,
    RedPacketPopup,
    InviteChestSheetHost
  },
  data() {
    return {
      KEEP_ALIVE_VIEWS,
      navItems: homeMock.navItems,
      quickSheetOpen: false,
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
    '$route.path'(to) {
      const toTab = SHELL_PATH_TO_TAB[to] || ''
      // 记住上一次停留的主页面（刷新后回到同一 tab 用）
      if (toTab) saveAppActiveTab(toTab)

      /* ── tab 转场已整体移除，这里刻意保持「瞬时切换」──
       *
       * 旧做法（startTabDrawer）：cloneNode(true) 克隆当前整页 → 插进 .page-wrapper
       * → 逐节点同步滚动位置 → 强制 offsetHeight 布局 → 320ms CSS transform 把快照滑走。
       *
       * 为什么拆掉：
       *   首页（MobileHome）是全场最重的页面（几千节点 + 轮播 + 游戏卡片）。
       *   cloneNode + 一次强制布局就要 100~300ms，低端机更久，这段时间主线程一帧都画不出来。
       *   而 CSS 过渡是按「时间」算不是按帧算的：等浏览器终于能画第一帧时，320ms 已经走完
       *   （或只剩尾巴），视觉上就是「画面闪一下直接变成新页面」，手感是「点下去卡一下」。
       *   这也是老注释里反复调「等 45 帧 / 12% 起始位移」却没根治的原因——问题不在参数，
       *   而在「靠克隆整页做转场」这件事本身在弱设备上不稳。
       *
       * 现在的取舍：底栏切 tab 不做任何动画（连淡入都不要），任何设备都不会抖；
       * 代价是少了滑动感。子页的 push / back 转场在 route-progress.js，不受影响。
       */
    }
  },
  mounted() {
    this.bindAuthEvents()
    this.loadGameBaseSet()
    // 壳层挂好了，红包弹层可以显示了（之前 tryShow 记下的 pendingShow 在这里放行）
    setRedPacketPageReady()
    // TRIS / 25选5 的开奖日程、赔率配置与场次预热已全部下线，首页不再发这些请求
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
    // TRIS / 25选5 预热方法已移除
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

.page-wrapper.no-foot {
  /* tris / 独立页自带底栏或全屏 */
}

.page-view {
  height: 100%;
  min-height: 0;
  width: 100%;
  overflow: hidden;
}
</style>
