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
			<app-tabbar
				:class="{ 'tab-nav-faded': quickSheetOpen }"
				:items="homeData.navItems"
				:current="activeMobileTab"
				:route-enabled="false"
				@change="handleMobileTabChange"
			/>
		</view>
	</view>
</template>

<script>
	import { homeMock } from '@/mock/home.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import { refreshGameBaseSet } from '@/store/app-store.js'
	import MobileHome from './components/MobileHome.vue'
	import ActivityPage from '@/pages/activity/index.vue'
	import AccountPage from '@/pages/account/index.vue'
	import InvitePage from '@/pages/invite/index.vue'
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import { queuePcAuthModal, clearPcAuthPendingMode, stripPcAuthQueryFromUrl, navigateToLogin } from '@/utils/auth-navigation.js'
	import { saveAppActiveTab } from '@/utils/tab-navigation.js'
	import { requireLoginForTab } from '@/utils/auth-gate.js'
	import { openRecharge } from '@/utils/recharge-sheet.js'
	import { SHELL_TAB_PATHS, tabFromRoute } from '@/utils/route-map.js'

	export default {
		components: {
			MobileHome,
			ActivityPage,
			AccountPage,
			InvitePage,
			AppTabbar
		},
		data() {
			return {
				homeData: homeMock,
				authSession: {
					token: '',
					userInfo: null
				},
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
			this.loadGameBaseSet()
		},
		onShow() {
			this.syncTabFromRoute()
			this.refreshAuthSession()
		},
		onHide() {},
		onUnload() {
			this.unbindAuthEvents()
		},
		methods: {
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
					openRecharge()
					return
				}
				const previousKey = (result && result.previousKey) || this.activeMobileTab
				this.switchMobileTab(key, previousKey)
			},
			switchMobileTab(key, previousKey = this.activeMobileTab) {
				if (!key || key === this.activeMobileTab) return
				// 未登录点「代理」：不切 surface、不动路由，直接弹登录/注册
				if (!requireLoginForTab(key)) return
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
				const order = ['home', 'agent', 'promotions', 'account']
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
