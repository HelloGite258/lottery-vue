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
import { getHomeLotteryDrawSchedule } from '@/api/draw-schedule.js'
import { getAuthSession } from '@/utils/auth-storage.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
import { getHomeDrawScheduleCache, setHomeDrawScheduleCache } from '@/store/home-draw-cache.js'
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
      nextDrawPollTimer: null,
      nextDrawLoading: false,
      nextDrawRefreshActive: true,
      _offUserInfoUpdated: null,
      _offAuthChanged: null
    }
  },
  created() {
    this.bootHome()
  },
  activated() {
    this.nextDrawRefreshActive = true
    this.refreshAuthSession()
    this.refreshBalance()
    this.resumeNextDrawRefresh()
  },
  beforeUnmount() {
    this.nextDrawRefreshActive = false
    this.stopNextDrawTimers()
    this.unbindAuthEvents()
  },
  onLoad() {
    this.bootHome()
  },
  onShow() {
    this.nextDrawRefreshActive = true
    this.refreshAuthSession()
    this.refreshBalance()
    this.resumeNextDrawRefresh()
  },
  onHide() {
    this.nextDrawRefreshActive = false
    this.stopNextDrawTimers()
  },
  onUnload() {
    this.nextDrawRefreshActive = false
    this.stopNextDrawTimers()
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
      this.applyCachedHomeDrawSchedule()
      this.loadHomeDrawSchedule()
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
    },
    loadHomeDrawSchedule() {
      if (this.nextDrawLoading) return
      this.nextDrawLoading = true
      getHomeLotteryDrawSchedule()
        .then((data) => {
          setHomeDrawScheduleCache(data)
          this.applyHomeDrawSchedule(data)
        })
        .catch((error) => {
          console.warn('load home draw schedule failed', error)
          this.scheduleNextDrawRefresh()
        })
        .finally(() => {
          this.nextDrawLoading = false
        })
    },
    applyCachedHomeDrawSchedule() {
      const cached = getHomeDrawScheduleCache()
      if (cached) this.applyHomeDrawSchedule(cached, { skipRefreshSchedule: true })
    },
    applyHomeDrawSchedule(data, options = {}) {
      if (!data) return
      const todayDraws = this.mapTodayDrawSchedules(data.todayDrawSchedules, this.homeData.todayDraws)
      const nextSchedule = this.pickNextDrawSchedule(data.todayDrawSchedules)
      const previousResult = nextSchedule && nextSchedule.lastDrawSchedule
        ? this.mapLastDrawSchedule(nextSchedule.lastDrawSchedule, this.homeData.previousResult)
        : this.mapLastDrawSchedule(data.lastDrawSchedule, this.homeData.previousResult)

      this.homeData = {
        ...this.homeData,
        nextDraw: nextSchedule ? this.mapHomeDrawScheduleNextDraw(nextSchedule, this.homeData.nextDraw) : this.homeData.nextDraw,
        previousResult,
        todayDraws,
        hotGamePlayCounts: this.mapHotGamePlayCounts(data.hotGamePlayCounts, this.homeData.hotGamePlayCounts)
      }
      if (!options.skipRefreshSchedule) this.scheduleNextDrawRefresh()
    },
    mapHotGamePlayCounts(counts, fallback) {
      if (!counts || typeof counts !== 'object') return fallback || {}
      const result = { ...(fallback || {}), ...counts }
      if (result.extend == null && result['3d'] != null) result.extend = result['3d']
      if (result['3d'] == null && result.extend != null) result['3d'] = result.extend
      return result
    },
    mapLastDrawSchedule(schedule, fallback) {
      if (!schedule) return fallback
      return {
        ...(fallback || {}),
        name: schedule.matchesName || (fallback && fallback.name) || '',
        time: this.formatDrawDateTime(schedule.drawDatetime),
        numbers: this.parseResultNumbers(schedule.resultNumbers),
        mpResult: Boolean(schedule.resultMp),
        issueNo: schedule.periodNo || '',
        winCount: schedule.winCount,
        winAmount: schedule.winAmount
      }
    },
    mapTodayDrawSchedules(schedules, fallback) {
      if (!Array.isArray(schedules) || !schedules.length) return fallback
      return schedules.map((item) => {
        const lastDrawTime = Number(item.lastDrawTime)
        const resultNumbers = this.parseResultNumbers(item.resultNumbers)
        const hasCurrentResult = resultNumbers.length > 0
        return {
          name: item.matchesName || '',
          time: this.formatDrawTime(item.drawTime),
          status: Number(item.status),
          drawStatus: Number(item.status),
          issueNo: item.periodNo || '',
          lastDrawTime,
          nextDrawTime: this.resolveNextDrawTime(lastDrawTime, item.periodNo || item.matchesName),
          resultNumbers,
          resultMp: hasCurrentResult ? Boolean(item.resultMp) : null,
          hasCurrentResult,
          winCount: item.winCount,
          winAmount: item.winAmount,
          jackpotAmount: item.jackpotAmount,
          jackpotAmountText: this.formatJackpotAmount(item.jackpotAmount),
          todayJoinCount: item.todayJoinCount,
          lastDrawSchedule: item.lastDrawSchedule || null,
          previousResult: this.mapLastDrawSchedule(item.lastDrawSchedule, null)
        }
      })
    },
    pickNextDrawSchedule(schedules) {
      if (!Array.isArray(schedules) || !schedules.length) return null
      const normalized = schedules
        .map((item, index) => ({ ...item, __index: index, __lastDrawTime: Number(item.lastDrawTime) }))
        .filter((item) => Number(item.status) < 2)
      const upcoming = normalized.filter((item) => Number.isFinite(item.__lastDrawTime) && item.__lastDrawTime > 0)
      const candidates = upcoming.length
        ? upcoming
        : (normalized.length
          ? normalized
          : schedules.map((item, index) => ({ ...item, __index: index, __lastDrawTime: Number(item.lastDrawTime) })))
      return candidates.sort((a, b) => {
        const at = Number.isFinite(a.__lastDrawTime) ? a.__lastDrawTime : Number.MAX_SAFE_INTEGER
        const bt = Number.isFinite(b.__lastDrawTime) ? b.__lastDrawTime : Number.MAX_SAFE_INTEGER
        if (at !== bt) return at - bt
        return a.__index - b.__index
      })[0] || null
    },
    mapHomeDrawScheduleNextDraw(draw, fallback) {
      const lastDrawTime = Number(draw.lastDrawTime)
      const nextDrawTime = Number.isFinite(lastDrawTime)
        ? this.resolveNextDrawTime(lastDrawTime, draw.periodNo || draw.matchesName)
        : (fallback && fallback.nextDrawTime) || 0
      return {
        ...(fallback || {}),
        name: draw.matchesName || (fallback && fallback.name) || '',
        issueNo: draw.periodNo || (fallback && fallback.issueNo) || '',
        time: this.formatDrawTime(draw.drawTime) || (fallback && fallback.time) || '',
        nextDrawTime,
        drawStatus: Number(draw.status)
      }
    },
    parseResultNumbers(value) {
      if (Array.isArray(value)) return value.map((item) => `${item}`)
      const text = String(value || '').trim()
      if (!text) return []
      const parts = text.split(/[\s,，|/-]+/).filter(Boolean)
      if (parts.length > 1) return parts
      return text.split('')
    },
    resolveNextDrawTime(lastDrawTime, key) {
      const seconds = Number(lastDrawTime)
      if (!Number.isFinite(seconds)) return 0
      if (seconds <= 0) return Date.now() - 2000
      const id = String(key || seconds)
      if (!this._deadlines) this._deadlines = {}
      const prev = this._deadlines[id]
      if (prev && prev.seconds === seconds) return prev.deadline
      const deadline = Date.now() + seconds * 1000
      this._deadlines[id] = { seconds, deadline }
      return deadline
    },
    formatDrawTime(value) {
      const text = String(value || '').trim()
      if (!text) return ''
      const parts = text.split(':')
      return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : text
    },
    formatDrawDateTime(value) {
      const text = String(value || '').trim()
      if (!text) return ''
      const normalized = text.replace('T', ' ')
      const [date = '', time = ''] = normalized.split(' ')
      return [this.formatDrawTime(time), date].filter(Boolean).join(' - ')
    },
    formatJackpotAmount(value) {
      const amount = Number(value)
      if (!Number.isFinite(amount)) return (this.homeData.jackpot && this.homeData.jackpot.amount) || '$0'
      return `$${Math.max(0, Math.floor(amount)).toLocaleString('en-US')}`
    },
    scheduleNextDrawRefresh() {
      this.stopNextDrawTimers()
      if (!this.nextDrawRefreshActive) return
      this.nextDrawPollTimer = setInterval(() => {
        this.loadHomeDrawSchedule()
      }, 10000)
    },
    resumeNextDrawRefresh() {
      if (!this.nextDrawRefreshActive) return
      this.scheduleNextDrawRefresh()
    },
    stopNextDrawTimers() {
      if (this.nextDrawPollTimer) {
        clearInterval(this.nextDrawPollTimer)
        this.nextDrawPollTimer = null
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
