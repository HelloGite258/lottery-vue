<template>
	<view
		v-if="shouldRender"
		ref="layer"
		:class="['drawer-layer', { 'is-closing': isClosing, 'is-entering': isEntering }]"
		@animationend="onLayerAnimationEnd"
	>
		<view class="drawer-mask" @tap.stop="closeDrawer" @touchmove.stop.prevent></view>
		<view class="drawer-panel" @tap.stop @touchmove.stop>
			<view class="drawer-head">
				<view class="drawer-brand" :aria-label="siteName">
					<!-- 品牌标识改为文字字标（衬线 + 香槟金渐变）；原图片 logo 保留注释便于恢复 -->
					<!-- <image v-if="siteLogo" class="drawer-logo" :src="siteLogo" mode="heightFix"></image> -->
					<text class="drawer-brand-text">{{ siteName }}</text>
				</view>
				<button class="drawer-close" aria-label="Close" @tap.stop="closeDrawer">
					<svg class="drawer-close-svg" viewBox="0 0 24 24" aria-hidden="true">
						<line x1="18" y1="6" x2="6" y2="18"></line>
						<line x1="6" y1="6" x2="18" y2="18"></line>
					</svg>
				</button>
			</view>

			<scroll-view scroll-y class="drawer-scroll" :show-scrollbar="false">
				<view class="drawer-body">
				<view class="drawer-user-card">
					<view class="drawer-user-main">
						<image
							v-if="userAvatar"
							class="drawer-avatar"
							:src="userAvatar"
							mode="aspectFill"
						></image>
						<view v-else class="drawer-avatar drawer-avatar-fallback">
							<text>{{ avatarInitial }}</text>
						</view>
						<view class="drawer-user-copy">
							<view class="drawer-name-row">
								<text class="drawer-user-name">{{ displayName }}</text>
								<text v-if="drawerLoggedIn" class="drawer-vip-chip" @tap.stop="goVipCenter">VIP {{ userVipLevel }}</text>
							</view>
							<view class="drawer-user-id-row">
								<text class="drawer-user-id">{{ userSubtitle }}</text>
								<view v-if="userIdText" class="drawer-id-copy" @tap.stop="copyUserId">
									<uni-icons custom-prefix="iconfont" type="icon-copy" size="14" color="var(--th-accent-14)"></uni-icons>
								</view>
							</view>
							<view v-if="drawerLoggedIn" class="drawer-user-balance-row">
								<!-- 与首页顶栏同一口径：符号 / 整数 / 小数三段 -->
								<view class="drawer-user-balance">
									<template v-if="balanceVisible">
										<text class="drawer-user-balance-cur">{{ balanceParts.symbol }}</text>
										<text class="drawer-user-balance-int">{{ balanceParts.int }}</text>
										<text class="drawer-user-balance-dec">{{ balanceParts.dec }}</text>
									</template>
									<text v-else class="drawer-user-balance-int">****</text>
								</view>
								<view :class="['drawer-balance-refresh', { 'is-spinning': balanceRefreshing }]" @tap.stop="refreshUserInfo">
									<uni-icons type="refreshempty" size="15" color="var(--th-accent-14)"></uni-icons>
								</view>
							</view>
						</view>
					</view>

					<view v-if="drawerLoggedIn" class="drawer-wallet-actions">
						<button class="drawer-wallet-btn is-deposit" @tap.stop="handleWalletAction('deposit')">
							<text class="wallet-icon is-plus"></text>
							<text>{{ $t('drawer.user.deposit') }}</text>
						</button>
						<button class="drawer-wallet-btn is-withdraw" @tap.stop="handleWalletAction('withdraw')">
							<text class="wallet-icon is-minus"></text>
							<text>{{ $t('drawer.user.withdraw') }}</text>
						</button>
					</view>
					<view v-else class="drawer-wallet-actions drawer-auth-actions">
						<button class="drawer-wallet-btn is-login" @tap.stop="goAuth('login')">
							<text>{{ $t('auth.login') }}</text>
						</button>
						<button class="drawer-wallet-btn is-register" @tap.stop="goAuth('register')">
							<text>{{ $t('auth.register') }}</text>
						</button>
					</view>
				</view>

			<view class="drawer-section">
				<text class="drawer-section-title">{{ $t('drawer.sections.records') }}</text>
				<!-- 我的游戏：历史记录 / 收藏，左右并排。两个都是本地缓存，不发请求、不上报 -->
				<view class="drawer-game-links">
					<view class="drawer-game-link" @tap="goGameLibrary('history')">
						<view class="drawer-game-link-ico">
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M12 7.2v5.1l3.2 1.9M3.7 8.6A9 9 0 1 1 3 13.4M3 4.2v4.6h4.6"></path>
							</svg>
						</view>
						<text class="drawer-game-link-label">{{ $t('home.lobby.history') }}</text>
						<text class="drawer-game-link-count">{{ gameHistoryCount }}</text>
					</view>
					<view class="drawer-game-link" @tap="goGameLibrary('favorite')">
						<view class="drawer-game-link-ico">
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"></path>
							</svg>
						</view>
						<text class="drawer-game-link-label">{{ $t('home.lobby.favorites') }}</text>
						<text class="drawer-game-link-count">{{ gameFavoriteCount }}</text>
					</view>
				</view>
				<view class="drawer-menu-card">
				<view class="drawer-menu-row" @tap="goResults">
					<view class="drawer-menu-icon drawer-menu-icon--jackpot">
						<svg class="drawer-menu-svg" viewBox="0 0 24 24" aria-hidden="true">
							<circle cx="12" cy="12" r="9"></circle>
							<polyline points="12 7 12 12 15 15"></polyline>
						</svg>
					</view>
					<text class="drawer-menu-label">{{ $t('drawer.items.drawHistory') }}</text>
					<text class="drawer-menu-arrow">&gt;</text>
				</view>
				<view class="drawer-menu-row" @tap="goBetRecords">
					<view class="drawer-menu-icon">
						<svg class="drawer-menu-svg" viewBox="0 0 24 24" aria-hidden="true">
							<line x1="8" y1="6" x2="21" y2="6"></line>
							<line x1="8" y1="12" x2="21" y2="12"></line>
							<line x1="8" y1="18" x2="21" y2="18"></line>
							<line x1="3" y1="6" x2="3.01" y2="6"></line>
							<line x1="3" y1="12" x2="3.01" y2="12"></line>
							<line x1="3" y1="18" x2="3.01" y2="18"></line>
						</svg>
					</view>
					<text class="drawer-menu-label">{{ $t('account.betRecords') }}</text>
					<text class="drawer-menu-arrow">&gt;</text>
				</view>
				</view>
			</view>

			<view class="drawer-section">
				<text class="drawer-section-title">{{ $t('drawer.sections.more') }}</text>
				<view class="drawer-menu-card">
				<!-- 「Promociones」入口按要求先注释掉（方法 goPromotions 保留，恢复时把这段解开即可）
				<view class="drawer-menu-row" @tap="goPromotions">
					<view class="drawer-menu-icon drawer-menu-icon--jackpot">
						<svg class="drawer-menu-svg" viewBox="0 0 24 24" aria-hidden="true">
							<polyline points="20 12 20 22 4 22 4 12"></polyline>
							<rect x="2" y="7" width="20" height="5"></rect>
							<line x1="12" y1="22" x2="12" y2="7"></line>
						</svg>
					</view>
					<text class="drawer-menu-label">{{ $t('drawer.items.promotions') }}</text>
					<text class="drawer-menu-arrow">&gt;</text>
				</view>
				-->
				<!-- 在线聊天室：大厅 + 群主群（当前纯界面，未接接口） -->
				<view class="drawer-menu-row" @tap="handleSimpleAction('', '/chat')">
					<view class="drawer-menu-icon">
						<svg class="drawer-menu-svg" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
						</svg>
					</view>
					<text class="drawer-menu-label">{{ $t('chat.entry') }}</text>
					<view class="drawer-live-dot"></view>
					<text class="drawer-menu-arrow">&gt;</text>
				</view>
				<view class="drawer-menu-row" @tap="handleSimpleAction('', '/customer-service')">
					<view class="drawer-menu-icon">
						<svg class="drawer-menu-svg" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
							<path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
						</svg>
					</view>
					<text class="drawer-menu-label">{{ $t('customerService.title') }}</text>
					<text class="drawer-menu-arrow">&gt;</text>
				</view>
				<!-- 添加到主屏幕（仅 H5 有意义；App 端编译时该入口无害但不会有人点到，安卓无指引图先用文字步骤） -->
				<!-- #ifdef H5 -->
				<view class="drawer-menu-row" @tap="openInstallGuide">
					<view class="drawer-menu-icon">
						<svg class="drawer-menu-svg" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
							<polyline points="7 10 12 15 17 10"></polyline>
							<line x1="12" y1="15" x2="12" y2="3"></line>
						</svg>
					</view>
					<text class="drawer-menu-label">{{ $t('drawer.items.addToHome') }}</text>
					<text class="drawer-menu-arrow">&gt;</text>
				</view>
				<!-- #endif -->
				</view>
			</view>
				</view>
			</scroll-view>

			<!-- 加入群组：渠道与首页社群入口/PC 页脚同源（social-channels.js），后台没配渠道时整块不渲染。
			     2026-11-27 按需求先从抽屉下线（社群入口不再出现在这里）。样式、computed、openSocialChannel
			     一律保留，要恢复只把下面这段的注释去掉即可。
			<view v-if="socialChannels.length" class="drawer-social">
				<view class="drawer-social-head">
					<svg-icon name="handshake" :size="16" color="#D4AF37" />
					<text class="drawer-social-title">{{ $t('drawer.items.joinGroup') }}</text>
				</view>
				<view class="drawer-social-list">
					<view
						v-for="item in socialChannels"
						:key="item.key"
						class="drawer-social-item"
						@tap="openSocialChannel(item)"
					>
						<image :class="['drawer-social-ico', { 'is-square': item.square }]" :src="item.icon" mode="aspectFit"></image>
					</view>
				</view>
			</view>
			-->

			<view class="drawer-tool-row">
				<view class="drawer-tool-item is-language" @tap="openLanguageModal">
					<image class="drawer-tool-language-flag" :src="getLocaleFlag(activeLocale)" mode="aspectFit"></image>
					<text class="drawer-tool-label">{{ currentLocaleLabel || $t('common.language') }}</text>
					<svg class="drawer-tool-chevron" viewBox="0 0 24 24" aria-hidden="true">
						<polyline points="6 9 12 15 18 9"></polyline>
					</svg>
				</view>
				<view v-if="drawerLoggedIn" class="drawer-tool-item is-logout" @tap="openLogoutConfirm">
					<svg class="drawer-tool-logout-ico" viewBox="0 0 24 24" aria-hidden="true">
						<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
						<polyline points="16 17 21 12 16 7"></polyline>
						<line x1="21" y1="12" x2="9" y2="12"></line>
					</svg>
					<text class="drawer-tool-label">{{ $t('account.logout') }}</text>
				</view>
			</view>
		</view>

		<!-- 退出登录确认：文案与「我的」页同源，版式压到首页的深黑金语言 -->
		<view v-if="logoutModalVisible" class="drawer-logout-mask" @tap.stop="logoutModalVisible = false">
			<view class="drawer-logout-card" @tap.stop>
				<view class="drawer-logout-ico">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
						<polyline points="16 17 21 12 16 7"></polyline>
						<line x1="21" y1="12" x2="9" y2="12"></line>
					</svg>
				</view>
				<text class="drawer-logout-title">{{ $t('account.logout') }}</text>
				<text class="drawer-logout-desc">{{ $t('account.logoutConfirm') }}</text>
				<view class="drawer-logout-actions">
					<button class="drawer-logout-btn is-cancel" @tap="logoutModalVisible = false">{{ $t('common.cancel') }}</button>
					<button class="drawer-logout-btn is-confirm" @tap="confirmLogout">{{ $t('account.logout') }}</button>
				</view>
			</view>
		</view>

		<!-- 添加到主屏幕指引：和首页横幅共用同一个图文步骤弹窗（pwa-install-steps）。
		     必须挂在这一层：.drawer-panel 自身有 transform，放进去会让 fixed 定位跟着面板走 -->
		<pwa-install-steps
			:visible="installGuideVisible"
			:mode="installMode"
			@close="installGuideVisible = false"
		/>

		<!-- 语言选择：与「我的」页共用同一个弹窗组件 -->
		<language-modal
			:visible="langModalVisible"
			@close="closeLanguageModal"
			@select="selectLanguage"
		/>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import { navigateAppTab } from '@/utils/tab-navigation.js'
	import { navigateToWithProgress, reLaunchWithProgress } from '@/utils/route-progress.js'
	import { openLoginPage } from '@/utils/auth-navigation.js'
	import { clearAuthSession, formatUserBalanceParts, getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { logoutUser } from '@/api/auth.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { ensureUserAvatarIndex, getUserAvatarPath } from '@/utils/user-avatar.js'
	import { accountLabel } from '@/utils/user-display.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import { getLocaleFlag } from '@/utils/locale-flag.js'
	import { getPlayedGames } from '@/utils/game-history.js'
	import { getFavoriteGames } from '@/utils/game-favorites.js'
	import { buildSocialChannels, normalizeSocialUrl } from '@/utils/social-channels.js'
	import { appStore, subscribeGameBaseSet } from '@/store/app-store.js'
	import { getInstallGuideMode, requestInstall } from '@/utils/pwa-install.js'
	import LanguageModal from '@/components/language-modal/language-modal.vue'
	import PwaInstallSteps from '@/components/pwa-install-steps/pwa-install-steps.vue'
	import { showToast } from '@/utils/toast.js'

	export default {
		name: 'HomeDrawer',
		components: {
			LanguageModal,
			PwaInstallSteps
		},
		props: {
			visible: {
				type: Boolean,
				default: false
			},
			userInfo: {
				type: Object,
				default: () => ({})
			},
			authSession: {
				type: Object,
				default: () => ({
					token: '',
					userInfo: null
				})
			},
			routeEnabled: {
				type: Boolean,
				default: true
			}
		},
		data() {
			return {
				shouldRender: this.visible,
				isClosing: false,
				isEntering: false,
				closeTimer: null,
				enterTimer: null,
				balanceVisible: true,
				balanceRefreshing: false,
				localUserInfo: {},
				langModalVisible: false,
				logoutModalVisible: false,
				installGuideVisible: false,
				installMode: 'iosSafari',
				authEventOffs: [],
				// 「我的游戏」两个入口右上角的条数（本地缓存，打开抽屉时刷新）
				gameHistoryCount: 0,
				gameFavoriteCount: 0,
				// 社群渠道数据源（gameBaseSet.base），挂载后订阅 store 更新
				socialBase: (appStore.gameBaseSet && appStore.gameBaseSet.base) || {},
				unsubscribeSocial: null
			}
		},
		watch: {
			visible(value) {
				if (value) {
					this.openDrawer()
					return
				}

				if (this.shouldRender) {
					this.startCloseAnimation(false)
				}
			},
			userInfo: {
				immediate: true,
				deep: true,
				handler(value) {
					this.localUserInfo = { ...(value || {}) }
				}
			},
			authSession: {
				immediate: true,
				deep: true,
				handler(session) {
					if (session && session.userInfo) {
						this.localUserInfo = { ...session.userInfo }
					}
				}
			}
		},
		beforeDestroy() {
			this.clearCloseTimer()
			this.clearEnterTimer()
			this.clearAuthEventListeners()
			this.unbindSocialChannels()
		},
		beforeUnmount() {
			this.clearCloseTimer()
			this.clearEnterTimer()
			this.clearAuthEventListeners()
			this.unbindSocialChannels()
		},
		mounted() {
			this.bindAuthEventListeners()
			this.bindSocialChannels()
			// 初次挂载时抽屉就处于打开态（父级 visible 初始 true）也要正常播一次入场动画
			if (this.visible) this.openDrawer()
		},
		// 首页各 tab 用 <keep-alive> 缓存：切走时 DOM 被移出文档，切回时再插回，
		// 元素上还挂着的 CSS animation 会被浏览器整段重播一遍（抽屉看起来又开了一次）。
		// 所以入场动画播完就卸类，页面进出缓存时也把动画中间态清干净。
		activated() {
			this.isEntering = false
			this.clearEnterTimer()
		},
		deactivated() {
			this.isEntering = false
			this.clearEnterTimer()
			if (this.isClosing) {
				this.clearCloseTimer()
				this.isClosing = false
				this.shouldRender = false
				this.$emit('close')
			}
		},
		computed: {
			// 与首页社群入口 / PC 页脚共用同一份渠道定义，只渲染后台已配置的
			socialChannels() {
				return buildSocialChannels(this.socialBase)
			},
			siteName() {
				return siteConfig.name
			},
			siteLogo() {
				return siteConfig.logo
			},
			effectiveUserInfo() {
				const candidates = [
					this.localUserInfo,
					this.authSession && this.authSession.userInfo,
					getAuthSession().userInfo
				]
				for (let i = 0; i < candidates.length; i += 1) {
					const info = candidates[i]
					if (!info || typeof info !== 'object') continue
					const id = info.id != null ? info.id : info.playerId
					if ((id != null && id !== '') || String(info.nickname || '').trim()) return info
				}
				return {}
			},
			drawerLoggedIn() {
				if (!(isLoggedIn(this.authSession) || isLoggedIn(getAuthSession()))) return false
				const info = this.effectiveUserInfo
				const id = info.id != null ? info.id : info.playerId
				return id != null && id !== ''
			},
			userAvatar() {
				return getUserAvatarPath(ensureUserAvatarIndex())
			},
			displayName() {
				const userInfo = this.effectiveUserInfo
				if (!this.drawerLoggedIn) return this.$t('drawer.user.guestName')
				// 按需求不再显示昵称，改用 user_name（登录账号）前 6 位（缺失时退回本地账号再退 --）
				return accountLabel(userInfo) || '--'
			},
			userVipLevel() {
				const userInfo = this.effectiveUserInfo
				return userInfo.vip_lever ?? userInfo.vipLevel ?? 0
			},
			userSubtitle() {
				const userInfo = this.effectiveUserInfo
				if (this.userIdText) return `ID ${this.userIdText}`
				return this.$t('drawer.user.guestTip')
			},
			userIdText() {
				const userInfo = this.effectiveUserInfo
				const id = userInfo.id != null ? userInfo.id : userInfo.playerId
				return id != null && id !== '' ? String(id) : ''
			},
			avatarInitial() {
				const name = String(this.displayName || '').trim()
				return name ? name.charAt(0).toUpperCase() : 'U'
			},
			// 余额三段（符号 / 整数 / 小数），与首页顶栏共用同一个格式化口径
			balanceParts() {
				return formatUserBalanceParts(this.effectiveUserInfo)
			},
			activeLocale() {
				return typeof this.$getLocale === 'function' ? this.$getLocale() : ''
			},
			currentLocaleLabel() {
				const options = this.$getLocaleOptions()
				const match = options.find((option) => option.code === this.activeLocale)
				return match ? match.label : ''
			}
		},
		methods: {
			getLocaleFlag,
			openDrawer() {
				this.clearCloseTimer()
				this.syncLatestAuthSession()
				this.refreshGameCounts()
				this.isClosing = false
				this.shouldRender = true
				// 入场动画只在打开的这一次挂上，animationend 后（或 260ms 兜底）卸掉，
				// 缓存页面切回来时元素上没有 animation，就不会重播
				this.isEntering = true
				this.clearEnterTimer()
				this.enterTimer = setTimeout(() => {
					this.enterTimer = null
					this.isEntering = false
				}, 260)
			},
			onLayerAnimationEnd(event) {
				if (!this.isEntering) return
				const target = event && event.target
				// 遮罩和面板都会冒泡，只认面板那条动画
				if (!target || !target.classList || !target.classList.contains('drawer-panel')) return
				this.isEntering = false
				this.clearEnterTimer()
			},
			clearEnterTimer() {
				if (!this.enterTimer) return
				clearTimeout(this.enterTimer)
				this.enterTimer = null
			},
			syncLatestAuthSession() {
				const session = getAuthSession()
				if (session && session.userInfo) {
					this.localUserInfo = { ...session.userInfo }
				}
			},
			bindAuthEventListeners() {
				this.clearAuthEventListeners()
				this.authEventOffs = [
					onAppEvent(APP_EVENTS.AUTH_CHANGED, (payload = {}) => {
						if (payload.userInfo) {
							this.localUserInfo = { ...payload.userInfo }
							return
						}
						this.syncLatestAuthSession()
					}),
					onAppEvent(APP_EVENTS.USER_INFO_UPDATED, (userInfo) => {
						if (userInfo) this.localUserInfo = { ...userInfo }
					})
				]
			},
			clearAuthEventListeners() {
				;(this.authEventOffs || []).forEach((off) => {
					if (typeof off === 'function') off()
				})
				this.authEventOffs = []
			},
			closeDrawer() {
				this.startCloseAnimation(true)
			},
			startCloseAnimation(emitClose) {
				this.clearCloseTimer()
				this.isClosing = true
				this.closeTimer = setTimeout(() => {
					this.shouldRender = false
					this.isClosing = false
					this.closeTimer = null

					if (emitClose) {
						this.$emit('close')
					}
				}, 220)
			},
			clearCloseTimer() {
				if (!this.closeTimer) return
				clearTimeout(this.closeTimer)
				this.closeTimer = null
			},
			toggleBalanceVisible() {
				this.balanceVisible = !this.balanceVisible
			},
			async openInstallGuide() {
				// 已装 / 原生弹窗 / 图文步骤 / 电脑端只能提示地址栏，判定与首页横幅共用一份逻辑
				const result = await requestInstall()
				if (result === 'already') {
					uni.showToast({ title: this.$t('home.pwaInstall.alreadyAdded'), icon: 'success' })
					return
				}
				if (result === 'native' || result === 'cancelled') return
				// 电脑端没有「分享 → 添加到主屏幕」，弹图文步骤没有意义，改成一句轻提示
				if (result === 'manual') {
					showToast({ message: this.$t('home.pwaInstall.deskManualHint'), type: 'info', duration: 3800 })
					return
				}
				this.installMode = getInstallGuideMode()
				this.installGuideVisible = true
			},
			openLanguageModal() {
				this.langModalVisible = true
			},
			closeLanguageModal() {
				this.langModalVisible = false
			},
			openLogoutConfirm() {
				if (!this.drawerLoggedIn) return
				this.logoutModalVisible = true
			},
			// 与「我的」页同一套退出流程：先请求后端登出（失败也不阻塞），再清本地会话。
			// 清会话会广播 AUTH_CHANGED，父级收到 session-updated 后刷新 props，
			// 抽屉里的头像/昵称/充值提现按钮会跟着回到游客态。
			async confirmLogout() {
				if (!this.drawerLoggedIn) {
					this.logoutModalVisible = false
					return
				}
				this.logoutModalVisible = false
				try {
					await logoutUser()
				} catch (error) {
					// 网络异常也要能退出本地登录
				}
				clearAuthSession()
				this.localUserInfo = {}
				this.closeDrawer()
				this.$emit('session-updated')
			},
			// 加入群组：跳转逻辑与首页社群入口一致（H5 新窗口 / App 内开 URL / 兜底复制）
			openSocialChannel(item) {
				if (!item) return
				const url = normalizeSocialUrl(item.key, item.url)
				if (!url) return
				// #ifdef H5
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
					return
				}
				// #endif
				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
					return
				}
				// #endif
				uni.setClipboardData({ data: url })
			},
			// 订阅渠道配置更新（后台改了 telegram_server 等字段后抽屉实时跟着变）
			bindSocialChannels() {
				if (this.unsubscribeSocial) return
				this.unsubscribeSocial = subscribeGameBaseSet((data) => {
					this.socialBase = (data && data.base) || {}
				})
			},
			unbindSocialChannels() {
				if (typeof this.unsubscribeSocial === 'function') {
					this.unsubscribeSocial()
				}
				this.unsubscribeSocial = null
			},
			selectLanguage(code) {
				if (code === this.activeLocale) {
					this.closeLanguageModal()
					return
				}
				this.$setLocale(code)
				this.closeLanguageModal()
				this.closeDrawer()
				reLaunchWithProgress({ url: '/home' })
			},
			copyUserId() {
				if (!this.userIdText) return
				uni.setClipboardData({
					data: this.userIdText,
					success: () => {
						uni.showToast({
							title: this.$t('common.copySuccess'),
							icon: 'success'
						})
					}
				})
			},
			refreshUserInfo() {
				if (this.balanceRefreshing) return
				if (!isLoggedIn(getAuthSession())) return

				this.balanceRefreshing = true
				const minDelay = new Promise(resolve => setTimeout(resolve, 500))
				Promise.all([refreshGlobalUserInfo({ force: true }), minDelay])
					.then(([userInfo]) => {
						if (userInfo) this.localUserInfo = { ...userInfo }
						this.$emit('session-updated')
					})
					.catch(() => {})
					.finally(() => {
						this.balanceRefreshing = false
					})
			},
			handleWalletAction(type) {
				this.$emit('wallet-action', type)
			},
			goAuth(mode) {
				this.closeDrawer()
				openLoginPage({ mode })
			},
			goResults() {
				this.closeDrawer()
				navigateToWithProgress({
					url: '/results-history'
				})
			},
			// VIP 徽章 → 独立的 VIP 等级页（不再跳活动页的 VIP 分页）
			goVipCenter() {
				this.closeDrawer()
				navigateToWithProgress({ url: '/vip-levels' })
			},
			goPromotions() {
				this.closeDrawer()
				if (!this.routeEnabled) {
					this.$emit('tab-change', 'promotions')
					return
				}
				navigateAppTab('promotions')
			},
			goBetRecords() {
				this.closeDrawer()
				navigateToWithProgress({
					url: '/bet-records'
				})
			},
			// 历史 / 收藏的条数：只读本地缓存，打开抽屉时刷一次
			refreshGameCounts() {
				try {
					this.gameHistoryCount = getPlayedGames().length
					this.gameFavoriteCount = getFavoriteGames().length
				} catch (error) {
					this.gameHistoryCount = 0
					this.gameFavoriteCount = 0
				}
			},
			// 我的游戏库：?tab=history|favorite 决定落在哪个页签
			goGameLibrary(tab) {
				const key = tab === 'favorite' ? 'favorite' : 'history'
				this.closeDrawer()
				navigateToWithProgress({ url: `/game-library?tab=${key}` })
			},
			handleSimpleAction(label, url) {
				if (url) {
					this.closeDrawer()
					navigateToWithProgress({ url })
					return
				}
				uni.showToast({
					title: label,
					icon: 'none'
				})
			},
			handleAction(item) {
				if (!item) return

				if (item.url) {
					this.closeDrawer()
					navigateToWithProgress({
						url: item.url
					})
					return
				}

				if (item.type === 'tab') {
					this.$emit('tab-change', item.key)
					this.closeDrawer()
					return
				}

				uni.showToast({
					title: item.label,
					icon: 'none'
				})
			}
		}
	}
</script>

<style scoped>
	.drawer-layer {
		position: fixed;
		inset: 0;
		z-index: 400;
	}

	.drawer-mask {
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.62);
		backdrop-filter: blur(4px);
		-webkit-backdrop-filter: blur(4px);
	}

	.drawer-panel {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 70%;
		max-width: 550rpx;
		padding: 36rpx 28rpx 28rpx;
		overflow: hidden;
		border-right: 1rpx solid rgba(212, 175, 55, 0.26);
		background: linear-gradient(180deg, rgba(20, 18, 13, 0.97) 0%, rgba(8, 8, 8, 0.98) 100%);
		backdrop-filter: blur(18px);
		-webkit-backdrop-filter: blur(18px);
		box-shadow: 12rpx 0 40rpx rgba(0, 0, 0, 0.55);
	}

	.drawer-panel::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: auto;
		box-sizing: border-box;
		pointer-events: none;
		background: radial-gradient(circle at 10% -6%, rgba(212, 175, 55, 0.14), transparent 46%);
	}

	.drawer-head,
	.drawer-scroll {
		position: relative;
		z-index: 1;
	}

	/* 入场动画只跟随 .is-entering（打开后 220ms 即卸掉），
	   避免 keep-alive 切回首页时元素重新插入文档又把动画播一遍 */
	.drawer-layer.is-entering .drawer-mask {
		animation: drawerMaskIn 220ms ease-out both;
	}

	.drawer-layer.is-entering .drawer-panel {
		animation: drawerIn 220ms ease-out both;
	}

	.drawer-layer.is-closing .drawer-mask {
		animation: drawerMaskOut 220ms ease-in both;
	}

	.drawer-layer.is-closing .drawer-panel {
		animation: drawerOut 220ms ease-in both;
	}

	.drawer-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		height: 32px;
		min-height: 32px;
		max-height: 32px;
		margin: 0 0 18px;
		padding: 0;
		border: 0;
	}

	.drawer-brand {
		min-width: 0;
	}

	.drawer-logo {
		display: block;
    height: 66rpx;
    max-width: 320rpx;
	}

	.drawer-brand-text {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
	}

	.drawer-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		width: 32px;
		height: 32px;
		min-height: 32px;
		max-height: 32px;
		padding: 0;
		margin: 0;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		color: #C8B08A;
		font-size: 16px;
		line-height: 1;
	}

	.drawer-close::after {
		border: 0;
	}

	.drawer-close-svg {
		display: block;
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	.drawer-body {
		display: flex;
		flex-direction: column;
		gap: 18px;
		min-height: 100%;
		box-sizing: border-box;
		/* 底部留一截滑行余量：否则滚到底时最后一张卡的边框正好贴着可视区下沿，
		   看起来像被切了一半。24px ≈ 一张卡圆角的视觉呼吸量，再多就显空。 */
		padding-bottom: 24px;
	}

	.drawer-menu-card {
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background: rgba(255, 255, 255, 0.025);
	}

	.drawer-scroll {
		flex: 1 1 0%;
		height: 0;
		min-height: 0;
		scrollbar-width: none;
		-ms-overflow-style: none;
		/* 滚到边缘时不把滚动链传给底下的页面 */
		overscroll-behavior-y: contain;
	}

	.drawer-scroll ::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.drawer-section {
		padding: 0;
		border: 0;
		background: transparent;
	}

	.drawer-section-title {
		display: block;
		margin: 0 0 8px;
		padding-left: 4px;
		color: #8C7E6A;
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.5px;
		text-transform: none;
	}

	.drawer-user-card {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		margin: 24rpx 0 8rpx;
		padding: 28rpx 24rpx 24rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.05);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.06), 0 10rpx 30rpx rgba(0, 0, 0, 0.35);
	}

	.drawer-user-main {
		display: flex;
		align-items: center;
		gap: 22rpx;
	}

	.drawer-avatar {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 112rpx;
		height: 112rpx;
		border: 2rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 50%;
		background: rgba(212, 175, 55, 0.1);
		overflow: hidden;
	}

	.drawer-avatar-fallback {
		background: linear-gradient(135deg, #f0d78c, #D4AF37);
		color: #4a3305;
		font-size: 38rpx;
		font-weight: 900;
	}

	.drawer-user-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 7rpx;
	}

	.drawer-name-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
	}

	.drawer-user-name {
		display: block;
		min-width: 0;
		overflow: hidden;
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.drawer-vip-chip {
		flex-shrink: 0;
		padding: 7rpx 14rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, var(--th-gold-3), var(--th-amber-deep));
		color: #261100;
		font-size: 18rpx;
		font-weight: 900;
		line-height: 1;
		cursor: pointer;
	}

	.drawer-user-id {
		color: rgba(var(--th-tx-rgb), 0.84);
		font-size: 25rpx;
		font-weight: 850;
		line-height: 1.25;
	}

	.drawer-user-id-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		min-width: 0;
	}

	.drawer-id-copy {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36rpx;
		height: 36rpx;
		border-radius: 8rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	/* 余额：符号 + 整数 + 小数三段，字号走 em，父级改字号三段一起缩 */
	.drawer-user-balance {
		display: flex;
		align-items: baseline;
		margin-top: 4rpx;
		color: var(--th-tx-strong);
		font-size: 38rpx;
		font-weight: 950;
		line-height: 1.05;
		letter-spacing: 0;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.drawer-user-balance-cur {
		margin-right: 0.18em;
		color: #9E8E76;
		font-size: 0.62em;
		font-weight: 800;
		letter-spacing: 0;
	}

	.drawer-user-balance-int {
		color: var(--th-tx-strong);
		font-size: 1em;
		font-weight: 950;
		letter-spacing: 0;
	}

	.drawer-user-balance-dec {
		color: #C8B08A;
		font-size: 0.78em;
		font-weight: 800;
		letter-spacing: 0;
	}

	.drawer-user-balance-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-top: 4rpx;
	}

	.drawer-balance-refresh {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 40rpx;
		height: 40rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.07);
	}

	.drawer-balance-refresh.is-spinning {
		animation: drawerIconSpin 0.8s linear infinite;
	}

	.drawer-balance-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-top: 24rpx;
		padding: 18rpx 20rpx;
		border-radius: 14rpx;
		background: rgba(0, 0, 0, 0.18);
	}

	.drawer-balance-copy {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 6rpx;
	}

	.drawer-balance-label {
		color: rgba(var(--th-tx-rgb), 0.56);
		font-size: 20rpx;
		font-weight: 800;
	}

	.drawer-balance-value {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.drawer-eye-btn {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 54rpx;
		height: 54rpx;
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.drawer-eye-btn::after {
		border: 0;
	}

	.drawer-eye-icon {
		position: relative;
		display: block;
		width: 28rpx;
		height: 18rpx;
		border: 3rpx solid rgba(var(--th-tx-rgb), 0.84);
		border-radius: 50%;
	}

	.drawer-eye-icon::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: 8rpx;
		height: 8rpx;
		border-radius: 50%;
		background: rgba(var(--th-tx-rgb), 0.84);
		transform: translate(-50%, -50%);
	}

	.drawer-eye-icon.is-hidden::before {
		content: '';
		position: absolute;
		left: -5rpx;
		top: 7rpx;
		width: 38rpx;
		height: 3rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-tx-rgb), 0.92);
		transform: rotate(-35deg);
	}

	.drawer-wallet-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 14rpx;
		margin-top: 16rpx;
	}

	.drawer-wallet-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		height: 62rpx;
		padding: 0 14rpx;
		margin: 0;
		border: 0;
		border-radius: 12rpx;
		color: #04110b;
		font-size: 23rpx;
		font-weight: 900;
		line-height: 1;
	}

	.drawer-wallet-btn::after {
		border: 0;
	}

	.drawer-wallet-btn.is-deposit {
		background: linear-gradient(135deg, var(--th-accent), var(--th-accent-soft));
	}

	.drawer-wallet-btn.is-withdraw {
		background: rgba(var(--th-ink-rgb), 0.1);
		color: rgba(var(--th-ink-rgb), 0.9);
	}

	.drawer-auth-actions {
		margin-top: 18rpx;
	}

	.drawer-wallet-btn.is-login {
		height: 64rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.5);
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.05);
		color: #f3d78a;
		box-shadow: none;
	}

	.drawer-wallet-btn.is-register {
		height: 64rpx;
		border: 1rpx solid rgba(255, 244, 214, 0.6);
		border-radius: 999rpx;
		background: radial-gradient(circle at 28% 18%, rgba(255, 255, 255, 0.4), transparent 46%),
			linear-gradient(135deg, #ffe9ad 0%, #f0d78c 36%, #D4AF37 76%, #b8922e 100%);
		color: #4a3305;
		box-shadow: 0 6rpx 16rpx rgba(212, 175, 55, 0.35);
	}

	.wallet-icon {
		position: relative;
		display: block;
		width: 28rpx;
		height: 28rpx;
		border-radius: 50%;
		background: rgba(var(--th-dk-03130a-rgb), 0.16);
	}

	.wallet-icon::before,
	.wallet-icon::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		border-radius: 999rpx;
		background: currentColor;
		transform: translate(-50%, -50%);
	}

	.wallet-icon::before {
		width: 14rpx;
		height: 3rpx;
	}

	.wallet-icon.is-plus::after {
		width: 3rpx;
		height: 14rpx;
	}

	.drawer-menu-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-height: 58rpx;
		border-radius: 12rpx;
		color: #f2ead8;
	}

	.drawer-menu-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 42rpx;
		height: 42rpx;
		color: #e8c96a;
		font-size: 23rpx;
		font-weight: 900;
	}

	.drawer-menu-label {
		flex: 1;
		min-width: 0;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.25;
	}

	.drawer-menu-meta {
		color: rgba(246, 217, 138, 0.55);
		font-size: 21rpx;
		font-weight: 700;
	}

	.drawer-menu-arrow {
		flex-shrink: 0;
		color: rgba(246, 217, 138, 0.5);
		font-size: 34rpx;
		line-height: 1;
	}

	/* 「在线聊天」入口右侧的绿点：说明大厅里有人在线，不抢金色 */
	.drawer-live-dot {
		flex-shrink: 0;
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
		background: #3ddc84;
		box-shadow: 0 0 0 4rpx rgba(61, 220, 132, 0.16);
	}

	.drawer-panel {
		width: 70%;
		max-width: 550rpx;
		padding: 40rpx 30rpx 28rpx;
		overflow: hidden;
		border-right: 1rpx solid rgba(212, 175, 55, 0.26);
		background: linear-gradient(180deg, rgba(20, 18, 13, 0.97) 0%, rgba(8, 8, 8, 0.98) 100%);
		color: #f2ead8;
		box-shadow: 12rpx 0 40rpx rgba(0, 0, 0, 0.55);
	}

	.drawer-head {
		padding: 0;
		border: 0;
	}

	.drawer-brand-text {
		color: var(--th-tx-strong);
		font-size: 32rpx;
	}

	.drawer-close {
		width: 32px;
		height: 32px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(255, 255, 255, 0.04);
		color: #C8B08A;
		font-size: 16px;
	}

	.drawer-user-card {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		margin: 20rpx 0 28rpx;
		padding: 28rpx 24rpx 24rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.05);
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.06), 0 10rpx 30rpx rgba(0, 0, 0, 0.35);
	}

	.drawer-avatar {
		width: 112rpx;
		height: 112rpx;
		border: 2rpx solid rgba(212, 175, 55, 0.45);
		background: rgba(212, 175, 55, 0.1);
	}

	.drawer-avatar-fallback {
		background: linear-gradient(135deg, #f0d78c, #D4AF37);
		color: #4a3305;
		font-size: 38rpx;
	}

	.drawer-user-name {
		display: block;
		min-width: 0;
		overflow: hidden;
		color: var(--th-tx-strong);
		font-size: 30rpx;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.drawer-name-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
	}

	.drawer-vip-chip {
		flex-shrink: 0;
		padding: 7rpx 14rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, var(--th-gold-3), var(--th-amber-deep));
		color: #261100;
		font-size: 18rpx;
		font-weight: 900;
		line-height: 1;
	}

	.drawer-user-id {
		color: rgba(var(--th-tx-rgb), 0.84);
		font-size: 25rpx;
		font-weight: 850;
	}

	.drawer-user-id-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		min-width: 0;
	}

	.drawer-id-copy {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36rpx;
		height: 36rpx;
		border-radius: 8rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.drawer-user-balance {
		margin-top: 4rpx;
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 950;
		line-height: 1.05;
	}

	.drawer-user-balance-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-top: 4rpx;
	}

	.drawer-balance-refresh {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 40rpx;
		height: 40rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.07);
	}

	.drawer-balance-refresh.is-spinning {
		animation: drawerIconSpin 0.8s linear infinite;
	}

	.drawer-wallet-actions {
		gap: 14rpx;
		margin-top: 22rpx;
	}

	.drawer-wallet-btn {
		height: 64rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.5);
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.05);
		color: #f3d78a;
		font-size: 23rpx;
		font-weight: 850;
	}

	.drawer-wallet-btn.is-deposit {
		border-color: rgba(255, 244, 214, 0.6);
		background: linear-gradient(135deg, #ffe9ad 0%, #f0d78c 36%, #D4AF37 76%, #b8922e 100%);
		color: #4a3305;
		box-shadow: 0 6rpx 16rpx rgba(212, 175, 55, 0.35);
	}

	.drawer-wallet-btn.is-withdraw {
		background: rgba(255, 255, 255, 0.05);
		color: #f3d78a;
	}

	.drawer-wallet-btn.is-login {
		height: 64rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.5);
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.05);
		color: #f3d78a;
		box-shadow: none;
	}

	.drawer-wallet-btn.is-register {
		height: 64rpx;
		border: 1rpx solid rgba(255, 244, 214, 0.6);
		border-radius: 999rpx;
		background: radial-gradient(circle at 28% 18%, rgba(255, 255, 255, 0.4), transparent 46%),
			linear-gradient(135deg, #ffe9ad 0%, #f0d78c 36%, #D4AF37 76%, #b8922e 100%);
		color: #4a3305;
		box-shadow: 0 6rpx 16rpx rgba(212, 175, 55, 0.35);
	}

	.drawer-section {
		padding: 0;
		border: 0;
		background: transparent;
	}

	.drawer-section-title {
		margin: 0 0 8px;
		padding-left: 4px;
		color: #8C7E6A;
		font-size: 12px;
		font-weight: 600;
		text-transform: none;
	}

	.drawer-menu-row {
		min-height: 70rpx;
		border-radius: 12rpx;
		color: #f2ead8;
	}

	.drawer-menu-icon {
		width: 36rpx;
		height: 36rpx;
		color: #e8c96a;
		font-size: 21rpx;
	}

	.drawer-menu-label {
		color: #E2D4BC;
		font-size: 14px;
		font-weight: 400;
	}

	.drawer-menu-arrow {
		color: #6E6559;
		font-size: 14px;
	}

	/* 「我的游戏」：左右并排两张入口卡（尺寸一律 px，与面板 max-width:310px 对齐）。
	   配色跟 .drawer-menu-card 同一套中性白，不描金：抽屉里金色只留给余额/充值这类主动作，
	   这里只是次级入口，带金会和菜单卡抢注意力，也把面板整体提亮。 */
	.drawer-game-links {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
		margin-bottom: 8px;
	}

	.drawer-game-link {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 8px;
		box-sizing: border-box;
		min-width: 0;
		padding: 11px 10px 10px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.025);
		transition: background-color 160ms ease;
	}

	.drawer-game-link:active {
		background: rgba(255, 255, 255, 0.06);
		transform: scale(0.985);
	}

	.drawer-game-link-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 26px;
		height: 26px;
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.05);
		color: #B9AC97;
	}

	.drawer-game-link-ico svg {
		display: block;
		width: 15px;
		height: 15px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.drawer-game-link-label {
		min-width: 0;
		overflow: hidden;
		color: #D8CCB8;
		font-size: 12px;
		font-weight: 500;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* 条数：压在卡片右上角；0 也显示，让用户知道「有入口但还没数据」 */
	.drawer-game-link-count {
		position: absolute;
		top: 8px;
		right: 8px;
		min-width: 18px;
		padding: 0 5px;
		border-radius: 9px;
		background: rgba(255, 255, 255, 0.05);
		color: #8C7E6A;
		font-size: 10px;
		font-weight: 600;
		line-height: 18px;
		text-align: center;
	}

	/* 加入群组：位于语言/关于工具行上方，与工具行同一条分隔线体系。
	   尺寸一律用 px（不用 rpx）：抽屉面板被 theme.css 钉在 max-width:310px，
	   而 rpx 按视口宽度换算，宽屏下会把图标/字号放大到撑破面板，窄屏又偏小。 */
	.drawer-social {
		flex-shrink: 0;
		padding: 14px 0 13px;
		border-top: 1px solid rgba(255, 255, 255, 0.06);
	}

	.drawer-social-head {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		margin-bottom: 10px;
	}

	.drawer-social-title {
		color: #D4AF37;
		font-size: 13px;
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: 0.5px;
		white-space: nowrap;
	}

	/* svg-icon 的 size 走 rpx（宽屏会跟着放大），这里按 px 覆盖，与标题同一固定比例 */
	.drawer-social-head :deep(.svg-icon) {
		width: 16px !important;
		height: 16px !important;
	}

	/* 居中 + 轻微自适应（clamp 上限锁死到面板内宽），渠道多时换行不溢出 */
	.drawer-social-list {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 10px clamp(8px, 2.6vw, 14px);
	}

	.drawer-social-item {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
	}

	/* 渠道图标自带品牌底色，不垫底色只做圆形裁切（同首页社群入口） */
	.drawer-social-ico {
		width: clamp(30px, 8.4vw, 34px);
		height: clamp(30px, 8.4vw, 34px);
		border-radius: 50%;
	}

	/* Instagram 是圆角方形，不裁圆（与首页/邀请页保持一致） */
	.drawer-social-ico.is-square {
		border-radius: 8px;
	}

	/* 工具行：语言 / 退出登录两枚等宽按钮。
	   具体皮肤（高度、底色、描边、字色）在 theme.css 的 .drawer-layer 段统一钉死，
	   这里只负责 flex 布局与图标尺寸，避免 scoped 被全局 !important 压过去。 */
	.drawer-tool-row {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		gap: 10px;
		margin-top: 0;
		padding-top: 14px;
		border-top: 1px solid rgba(255, 255, 255, 0.06);
	}

	.drawer-tool-item {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1 1 0;
		min-width: 0;
		gap: 6px;
		padding: 0 8px;
		overflow: hidden;
		text-align: center;
		white-space: nowrap;
	}

	.drawer-tool-label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.drawer-tool-chevron,
	.drawer-tool-logout-ico {
		display: block;
		flex-shrink: 0;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.drawer-tool-chevron {
		width: 12px;
		height: 12px;
		color: #8C8275;
	}

	.drawer-tool-logout-ico {
		width: 14px;
		height: 14px;
	}

	.drawer-tool-language-flag {
		flex-shrink: 0;
		width: 16px;
		height: 12px;
		border-radius: 2px;
	}

	/* ── 退出登录确认弹窗：居中深黑卡，与首页玻璃态同一套色 ── */
	.drawer-logout-mask {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 0 24px;
		background: rgba(0, 0, 0, 0.68);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}

	.drawer-logout-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		max-width: 320px;
		padding: 26px 22px 22px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		background: radial-gradient(130% 130% at 15% 10%, #2A2A2E, #131315);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 18px 50px rgba(0, 0, 0, 0.6);
	}

	.drawer-logout-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 46px;
		height: 46px;
		margin-bottom: 14px;
		border: 1px solid rgba(201, 138, 138, 0.28);
		border-radius: 50%;
		background: rgba(201, 138, 138, 0.08);
		color: #C98A8A;
	}

	.drawer-logout-ico svg {
		display: block;
		width: 22px;
		height: 22px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.drawer-logout-title {
		color: #F3E5D0;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		text-align: center;
	}

	.drawer-logout-desc {
		margin-top: 10px;
		color: #8C8275;
		font-size: 13px;
		font-weight: 400;
		line-height: 1.55;
		text-align: center;
	}

	.drawer-logout-actions {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		margin-top: 22px;
	}

	.drawer-logout-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1 1 0;
		min-width: 0;
		box-sizing: border-box;
		height: 42px;
		padding: 0;
		margin: 0;
		border-radius: 10px;
		font-size: 14px;
		font-weight: 700;
		line-height: 1;
		appearance: none;
		-webkit-appearance: none;
	}

	.drawer-logout-btn::after {
		border: 0;
	}

	/* theme.css 的 html .page.lobby-page button 会用 !important 把所有按钮字色锁成米金，
	   香槟实心的确认钮会变成浅字压浅底；这里用同等 !important + 更高特异性夺回来。 */
	html .drawer-layer .drawer-logout-mask .drawer-logout-btn.is-cancel {
		border: 1px solid rgba(255, 255, 255, 0.1);
		background: rgba(255, 255, 255, 0.04);
		color: #E2D4BC !important;
	}

	html .drawer-layer .drawer-logout-mask .drawer-logout-btn.is-confirm {
		border: 0;
		background: linear-gradient(135deg, #DFC79E, #A88B5B);
		color: #141311 !important;
	}


	@keyframes drawerIn {
		0% {
			transform: translateX(-100%);
			opacity: 0.9;
		}

		100% {
			transform: translateX(0);
			opacity: 1;
		}
	}

	@keyframes drawerOut {
		0% {
			transform: translateX(0);
			opacity: 1;
		}

		100% {
			transform: translateX(-100%);
			opacity: 0.92;
		}
	}

	@keyframes drawerMaskIn {
		0% {
			opacity: 0;
		}

		100% {
			opacity: 1;
		}
	}

	@keyframes drawerMaskOut {
		0% {
			opacity: 1;
		}

		100% {
			opacity: 0;
		}
	}

	@keyframes drawerIconSpin {
		0% {
			transform: rotate(0deg);
		}

		100% {
			transform: rotate(360deg);
		}
	}
</style>

<style>
	/* rpx 布局必须由组件样式编译；颜色仍统一来自 light 主题配置。 */
	html[data-theme='light'] .drawer-head {
		position: relative;
		z-index: 1;
		flex-shrink: 0;
		height: 32px;
		min-height: 32px;
		max-height: 32px;
		margin: 0 0 18px;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
	}
	/* 旧版左下角燕尾装饰已弃用；玻璃态只用细金线分隔 */
	html[data-theme='light'] .drawer-head::after {
		content: none;
		display: none;
	}
</style>
