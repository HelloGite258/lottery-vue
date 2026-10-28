<template>
	<view class="index-page">
		<view class="mobile-tab-host">
			<keep-alive>
				<MobileHome
					v-if="activeMobileTab === 'home'"
					key="home"
					class="mobile-tab-surface"
					embedded
					:home-data="homeData"
					:auth-session="authSession"
					@session-updated="refreshAuthSession"
					@switch-tab="switchMobileTab($event)"
					@quick-sheet-change="quickSheetOpen = $event"
				/>
				<InvitePage
					v-else-if="activeMobileTab === 'agent'"
					key="agent"
					class="mobile-tab-surface"
					embedded
					:auth-session="authSession"
					@session-updated="refreshAuthSession"
					@back-home="switchMobileTab('home')"
				/>
				<ResultsPage
					v-else-if="activeMobileTab === 'results'"
					key="results"
					class="mobile-tab-surface"
					embedded
					:auth-session="authSession"
					@session-updated="refreshAuthSession"
					@back-home="switchMobileTab('home')"
				/>
				<MobileBetStep2
					v-else-if="activeMobileTab === 'tris'"
					key="tris"
					class="mobile-tab-surface"
					embedded
					:auth-session="authSession"
					@session-updated="refreshAuthSession"
					@back-home="switchMobileTab('home')"
				/>
				<ActivityPage
					v-else-if="activeMobileTab === 'promotions'"
					key="promotions"
					class="mobile-tab-surface"
					embedded
					:activity-tab="activityInnerTab"
					:auth-session="authSession"
					@session-updated="refreshAuthSession"
					@back-home="switchMobileTab('home')"
				/>
				<AccountPage
					v-else
					key="account"
					class="mobile-tab-surface"
					embedded
					:auth-session="authSession"
					@session-updated="refreshAuthSession"
					@back-home="switchMobileTab('home')"
					@switch-tab="switchMobileTab($event)"
				/>
			</keep-alive>
			<!-- tris tab 嵌的是投注页(自带底栏),藏 tabbar；壳内 tab 本地切换，避免重复 router.replace -->
			<app-tabbar
				v-if="activeMobileTab !== 'tris'"
				:class="{ 'tab-nav-faded': quickSheetOpen }"
				:items="homeData.navItems"
				:current="activeMobileTab"
				:route-enabled="false"
				@change="handleMobileTabChange"
			/>
		</view>
		<home-register-bonus-popup
			v-if="showTurntablePopup"
			:reward-amount="turntableRewardAmount"
			@close="showTurntablePopup = false"
		/>
	</view>
</template>

<script>
	import { homeMock } from '@/mock/home.js'
	import { getHomeLotteryDrawSchedule, queryOpenDrawSchedule, queryGamePrizeConfig, queryGameBetConfig } from '@/api/draw-schedule.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import { clearHomeTurntableDismissed } from '@/utils/home-turntable-popup.js'
	import { loadHomeActivities } from '@/utils/home-activities.js'
	import { parseRegisterBonusParams } from '@/utils/pc-register-bonus-params.js'
	import { refreshGameBaseSet, setGamePrizeConfig, getGamePrizeConfig as getCachedGamePrizeConfig, setGameBetConfig, getGameBetConfig as getCachedGameBetConfig } from '@/store/app-store.js'
	import { setDrawScheduleCache, hasDrawScheduleCache } from '@/store/draw-schedule-cache.js'
	import { getHomeDrawScheduleCache, setHomeDrawScheduleCache } from '@/store/home-draw-cache.js'
	import MobileHome from './components/MobileHome.vue'
	import MobileBetStep2 from '@/pages/bet/mobileBetStep2.vue'
	import ResultsPage from '@/pages/results/index.vue'
	import ActivityPage from '@/pages/activity/index.vue'
	import AccountPage from '@/pages/account/index.vue'
	import InvitePage from '@/pages/invite/index.vue'
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import HomeRegisterBonusPopup from './components/HomeRegisterBonusPopup.vue'
	import { queuePcAuthModal, clearPcAuthPendingMode, stripPcAuthQueryFromUrl, navigateToLogin } from '@/utils/auth-navigation.js'
	import { saveAppActiveTab } from '@/utils/tab-navigation.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { SHELL_TAB_PATHS, tabFromRoute } from '@/utils/route-map.js'

	export default {
		components: {
			MobileHome,
			MobileBetStep2,
			ResultsPage,
			ActivityPage,
			AccountPage,
			InvitePage,
			AppTabbar,
			HomeRegisterBonusPopup
		},
		data() {
			return {
				homeData: homeMock,
				authSession: {
					token: '',
					userInfo: null
				},
				nextDrawPollTimer: null,
				nextDrawLoading: false,
				nextDrawRefreshActive: true,
				showTurntablePopup: false,
				// 注意：turntablePopupPending 原由 PC 开屏页关闭时置 true（handleSplashDismissed）。
				// PC 站下线后该触发点已不存在，当前无人置 true，首入注册奖金弹窗链路实际不生效。
				// 保留字段与判定逻辑，待产品确认是否恢复 —— 恢复只需在首页就绪处置 true 并调用
				// tryShowFirstEntryTurntable() 即可。
				turntablePopupPending: false,
				turntableActivityReady: false,
				turntableActivity: null,
				turntableRewardAmount: 7.77,
				// 首页容器每次创建都从首页 tab 开始，不恢复上次底部导航位置。
				activeMobileTab: 'home',
				activityInnerTab: '',
				mobileTabTransitionName: '',
				quickSheetOpen: false
			}
		},
		watch: {
			'$route.path': {
				immediate: true,
				handler() {
					this.syncTabFromRoute()
				}
			},
			'$route.query.activityTab'(value) {
				if (value != null && value !== '') this.activityInnerTab = String(value)
			}
		},
		onLoad(options) {
			this.syncTabFromRoute()
			if (options && options.activityTab != null && options.activityTab !== '') {
				this.activityInnerTab = String(options.activityTab)
			}
			this.loadTurntableActivity()
			if (options && (options.auth === 'login' || options.auth === 'register')) {
				if (isLoggedIn(getAuthSession())) {
					clearPcAuthPendingMode()
					stripPcAuthQueryFromUrl()
				} else {
					queuePcAuthModal(options.auth)
				}
			}
			this.refreshAuthSession()
			// 余额刷新器等在后台更新完用户信息后只广播事件，不会主动碰这里的 authSession；
			// 订阅回来同步成 prop，PC 顶栏/移动端各 tab 的余额才会跟着动
			this.bindAuthEvents()
			this.applyCachedHomeDrawSchedule()
			this.loadGameBaseSet()
			this.loadGamePrizeConfig()
			this.loadGameBetConfig()
			this.loadHomeDrawSchedule()
			// 首页渲染稳定后，静默预热投注页赛程缓存
			// 800ms 延迟确保首页自身的请求优先完成，不争抢带宽
			setTimeout(() => this.prefetchBetDrawSchedule(), 800)
		},
		onShow() {
			this.syncTabFromRoute()
			this.nextDrawRefreshActive = true
			this.refreshAuthSession()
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
			tryShowFirstEntryTurntable() {
				// 公告弹窗已整体下线，这里只剩「活动就绪 + 有待展示弹窗」的判断
				if (!this.turntablePopupPending || !this.turntableActivityReady) return
				if (!this.turntableActivity) {
					this.turntablePopupPending = false
					return
				}
				const session = getAuthSession()
				if (isLoggedIn(session)) {
					this.turntablePopupPending = false
					return
				}

				// 未登录用户刷新首页后仍需再次展示；仅保留本次运行期间的关闭状态。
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
			},
			/**
			 * 静默预热投注页赛程缓存
			 * 已有缓存则跳过（避免重复请求）
			 */
			prefetchBetDrawSchedule() {
				if (hasDrawScheduleCache()) return
				queryOpenDrawSchedule()
					.then((list) => setDrawScheduleCache(list))
					.catch(() => {}) // 静默失败，不影响首页
			},
			refreshAuthSession() {
				this.authSession = getAuthSession()
			},
			bindAuthEvents() {
				// 从投注页 reLaunch 回首页会重建本页并再触发 onLoad，先解绑防止重复订阅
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
			loadGameBaseSet() {
				refreshGameBaseSet()
					.catch((error) => {
						console.warn('load game base set failed', error)
					})
			},
			loadGamePrizeConfig() {
				// 缓存先渲染，后台仍拉取最新赔率覆盖（订阅方自动刷新），
				// 避免后台调整赔率后前端因"有缓存即跳过"长期展示旧值
				queryGamePrizeConfig()
					.then((data) => {
						setGamePrizeConfig(data)
					})
					.catch((error) => {
						console.warn('load game prize config failed', error)
					})
			},
			loadGameBetConfig() {
				if (getCachedGameBetConfig() !== null) return
				queryGameBetConfig()
					.then((data) => {
						setGameBetConfig(data)
					})
					.catch((error) => {
						console.warn('load game bet config failed', error)
					})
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
				if (cached) {
					this.applyHomeDrawSchedule(cached, { skipRefreshSchedule: true })
				}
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
				const result = {
					...(fallback || {}),
					...counts
				}
				if (result.extend == null && result['3d'] != null) {
					result.extend = result['3d']
				}
				if (result['3d'] == null && result.extend != null) {
					result['3d'] = result.extend
				}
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
						nextDrawTime: this.resolveNextDrawTime(lastDrawTime),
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
					.map((item, index) => ({
						...item,
						__index: index,
						__lastDrawTime: Number(item.lastDrawTime)
					}))
					.filter((item) => Number(item.status) < 2)
				const upcoming = normalized.filter((item) => Number.isFinite(item.__lastDrawTime) && item.__lastDrawTime > 0)
				const candidates = upcoming.length ? upcoming : (normalized.length ? normalized : schedules.map((item, index) => ({
					...item,
					__index: index,
					__lastDrawTime: Number(item.lastDrawTime)
				})))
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
					? this.resolveNextDrawTime(lastDrawTime)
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
			resolveNextDrawTime(lastDrawTime) {
				const seconds = Number(lastDrawTime)
				if (!Number.isFinite(seconds)) return 0
				if (seconds <= 0) return Date.now() - 2000
				return Date.now() + seconds * 1000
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
			hasDueDrawWithoutResult(draws = this.homeData.todayDraws) {
				if (!Array.isArray(draws) || !draws.length) return false
				const now = Date.now()
				return draws.some((draw) => {
					if (!draw || draw.hasCurrentResult) return false
					const drawStatus = Number(draw.drawStatus)
					const nextDrawTime = Number(draw.nextDrawTime)
					return drawStatus === 3 ||
						drawStatus >= 2 ||
						(drawStatus < 2 && Number.isFinite(nextDrawTime) && nextDrawTime > 0 && nextDrawTime <= now)
				})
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
			},
			syncTabFromRoute() {
				const tab = tabFromRoute(this.$route)
				if (!tab || tab === this.activeMobileTab) return
				const previousKey = this.activeMobileTab
				const fromLeft = this.getMobileTabDirection(previousKey, tab) === 'left'
				saveAppActiveTab(tab)
				this.mobileTabTransitionName = fromLeft ? 'slide-right' : 'slide-left'
				this.activeMobileTab = tab
			},
			handleMobileTabChange(item, result) {
				const key = item && item.key
				if (!key || key === this.activeMobileTab) return
				if (key === 'recharge') {
					navigateToWithProgress({ url: '/recharge' })
					return
				}
				const previousKey = (result && result.previousKey) || this.activeMobileTab
				this.switchMobileTab(key, previousKey)
			},
			switchMobileTab(key, previousKey = this.activeMobileTab) {
				if (!key || key === this.activeMobileTab) return
				this.quickSheetOpen = false
				const fromLeft = this.getMobileTabDirection(previousKey, key) === 'left'
				saveAppActiveTab(key)
				this.mobileTabTransitionName = fromLeft ? 'slide-right' : 'slide-left'
				this.activeMobileTab = key
				const target = SHELL_TAB_PATHS[key] || '/'
				if (this.$route && this.$route.path !== target) {
					this.$router.replace({ path: target, query: this.$route.query }).catch(() => {})
				}
			},
			getMobileTabDirection(previousKey, nextKey) {
				const order = ['home', 'agent', 'results', 'tris', 'promotions', 'account']
				const previousIndex = order.indexOf(previousKey)
				const nextIndex = order.indexOf(nextKey)
				if (previousIndex === -1 || nextIndex === -1) return 'right'
				return nextIndex < previousIndex ? 'left' : 'right'
			},
		}
	}
</script>

<style>
	page {
		background: var(--th-bg);
	}

	/* 与 brazil-f-f 相同：transition 在插入前就放好起始位置，结束后类名卸掉时页面已在原位 */
	.mobile-tab-host .slide-left-enter-active,
	.mobile-tab-host .slide-left-leave-active,
	.mobile-tab-host .slide-right-enter-active,
	.mobile-tab-host .slide-right-leave-active {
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

	.mobile-tab-host .slide-left-enter-active,
	.mobile-tab-host .slide-right-leave-active {
		z-index: 10;
	}

	.mobile-tab-host .slide-left-leave-active,
	.mobile-tab-host .slide-right-enter-active {
		z-index: 1;
		pointer-events: none;
	}

	.mobile-tab-host .slide-left-enter-from,
	.mobile-tab-host .slide-right-leave-to {
		transform: translateX(100%);
	}

	.mobile-tab-host .slide-left-leave-to,
	.mobile-tab-host .slide-right-enter-from {
		transform: translateX(-100%);
	}
</style>

<style scoped>
	.index-page {
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background: transparent;
	}

	.mobile-tab-host {
		position: relative;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background: transparent;
	}

	.mobile-tab-surface {
		display: block;
		/* 高度跟 uni-page-body 的 --real-vh，不再用 100vh / 100dvh 把文档撑出第二层滚动 */
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}
</style>
