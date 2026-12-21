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

			<!-- 搜索：抽屉第一屏就能找游戏，落地页是 Slots 列表（那里自带搜索框） -->
			<view class="drawer-search" @tap="goSearch">
				<svg class="drawer-search-ico" viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="11" cy="11" r="7.2"></circle>
					<line x1="16.3" y1="16.3" x2="21" y2="21"></line>
				</svg>
				<text class="drawer-search-text">{{ $t('drawer.search') }}</text>
			</view>

			<!-- 游戏分类三宫格：原「明细」里的收藏/最近并进来，不再单占一个分组。
			     形态按参考抽屉做成「图标居中的长条」：文字删了（三格内容就写在 aria-label 里），
			     收藏/历史的条数只在 >0 时冒角标，0 的时候保持干净的一排图标 -->
			<!-- 三个图标共用一条钢蓝渐变：色标直接取抽屉字标 .drawer-brand-text 的那条
			     （#BBE6EE → #87AFCB → #5380A1），所以图标和 OROV 字标是同一块金属 -->
			<svg class="drawer-game-grad" width="0" height="0" aria-hidden="true" focusable="false">
				<linearGradient id="drawerGameGrad" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stop-color="#BBE6EE"></stop>
					<stop offset="45%" stop-color="#87AFCB"></stop>
					<stop offset="100%" stop-color="#5380A1"></stop>
				</linearGradient>
			</svg>

			<view class="drawer-games">
				<view
					class="drawer-game-tile"
					:aria-label="$t('home.lobby.hotTab')"
					@tap="goHotGames"
				>
					<svg class="drawer-game-ico" viewBox="0 0 24 24" aria-hidden="true">
						<path fill="url(#drawerGameGrad)" d="M12.963 2.286a.75.75 0 0 0-1.071-.136 9.742 9.742 0 0 0-3.539 6.177A7.547 7.547 0 0 1 6.648 6.61a.75.75 0 0 0-1.152-.082A9 9 0 1 0 15.68 4.534a7.46 7.46 0 0 1-2.717-2.248Z"></path>
					</svg>
				</view>
				<view
					class="drawer-game-tile"
					:aria-label="$t('home.lobby.favorites')"
					@tap="goGameLibrary('favorite')"
				>
					<svg class="drawer-game-ico is-line" viewBox="0 0 24 24" aria-hidden="true">
						<path stroke="url(#drawerGameGrad)" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"></path>
					</svg>
					<text v-if="gameFavoriteCount > 0" class="drawer-game-tile-badge">{{ gameFavoriteCount }}</text>
				</view>
				<view
					class="drawer-game-tile"
					:aria-label="$t('home.lobby.history')"
					@tap="goGameLibrary('history')"
				>
					<svg class="drawer-game-ico" viewBox="0 0 24 24" aria-hidden="true">
						<path fill="url(#drawerGameGrad)" fill-rule="evenodd" clip-rule="evenodd" d="M12 3.2a8.8 8.8 0 1 1 0 17.6 8.8 8.8 0 0 1 0-17.6Zm-.95 3.05a.85.85 0 0 0-.85.85v4.15c0 .31.17.6.44.75l3.5 1.79a.85.85 0 0 0 .76-1.52l-3.05-1.56V7.1a.85.85 0 0 0-.85-.85Z"></path>
					</svg>
					<text v-if="gameHistoryCount > 0" class="drawer-game-tile-badge">{{ gameHistoryCount }}</text>
				</view>
			</view>

			<!-- 两张入口大卡（对齐参考抽屉的 Aposta / Agente）：图标 + 标题 + 一句说明 -->
			<view class="drawer-entries">
				<view class="drawer-entry" @tap="goBetRecords">
					<view class="drawer-entry-ico">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M4 7.6h16v8.9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"></path>
							<path d="M4 7.6V5.7a2 2 0 0 1 2-2h10.3L20 7.6"></path>
							<path d="M9.6 11.6h4.8"></path>
						</svg>
					</view>
					<view class="drawer-entry-copy">
						<text class="drawer-entry-title">{{ $t('drawer.entries.betRecords') }}</text>
						<text class="drawer-entry-sub">{{ $t('drawer.entries.betRecordsSub') }}</text>
					</view>
					<text class="drawer-entry-arrow">›</text>
				</view>
				<view class="drawer-entry" @tap="goAgent">
					<view class="drawer-entry-ico">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<circle cx="9.2" cy="8.2" r="3.2"></circle>
							<path d="M3.8 19.4c0-3 2.4-5.1 5.4-5.1s5.4 2.1 5.4 5.1"></path>
							<path d="M17.4 6.4v5.2M14.8 9h5.2"></path>
						</svg>
					</view>
					<view class="drawer-entry-copy">
						<text class="drawer-entry-title">{{ $t('drawer.entries.agent') }}</text>
						<text class="drawer-entry-sub">{{ $t('drawer.entries.agentSub') }}</text>
					</view>
					<text class="drawer-entry-arrow">›</text>
				</view>
			</view>

			<!-- 推广位（对齐参考抽屉的 Promoção）：横幅按原比例铺满，不裁字、不改比例 -->
			<view class="drawer-section">
				<text class="drawer-section-title">{{ $t('drawer.sections.promotions') }}</text>
				<view class="drawer-promo-list">
					<view class="drawer-promo" @tap="openInviteChest">
						<image class="drawer-promo-img" src="/static/home/huodong/jimeng-6.jpg" mode="widthFix"></image>
					</view>
				</view>
			</view>

			<view class="drawer-section">
				<text class="drawer-section-title">{{ $t('drawer.sections.more') }}</text>
				<view class="drawer-menu-card">
				<view class="drawer-menu-row" @tap="goCustomerService">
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
					<svg-icon name="handshake" :size="16" color="#3F91CC" />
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
	import { openInviteChestSheet } from '@/utils/invite-chest-sheet.js'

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
					// 不再只看 id/playerId：后端 gameUser 回包可能缺这两个字段，
					// 但有账号名/昵称/余额等任意资料就说明这是登录用户的资料，采纳它。
					const id = info.id != null ? info.id : info.playerId
					if (
						(id != null && id !== '') ||
						String(info.nickname || '').trim() ||
						accountLabel(info) ||
						Object.keys(info).length > 0
					) return info
				}
				return {}
			},
			drawerLoggedIn() {
				// 与首页顶栏 isUserLoggedIn 同一口径：只看 token。
				// 此前额外要求 effectiveUserInfo 里有 id/playerId，后端回包缺字段时
				// 明明已登录却被判成游客，抽屉一直显示「登录/注册」。
				return isLoggedIn(this.authSession) || isLoggedIn(getAuthSession())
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
				// 已登录但后端没回 id 时，退到账号名，而不是再显示「登录查看账户信息」
				if (this.drawerLoggedIn) return accountLabel(userInfo) || ''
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
			// 与「我的」页同一套退出流程：后端没有登出接口，直接清本地会话。
			// 清会话会广播 AUTH_CHANGED，父级收到 session-updated 后刷新 props，
			// 抽屉里的头像/昵称/充值提现按钮会跟着回到游客态。
			confirmLogout() {
				if (!this.drawerLoggedIn) {
					this.logoutModalVisible = false
					return
				}
				this.logoutModalVisible = false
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
			// 客服已是底栏 tab：抽屉里点它按 tab 切换走，不再 push 一个「无返回键的 tab 页」
			goCustomerService() {
				this.closeDrawer()
				if (!this.routeEnabled) {
					this.$emit('tab-change', 'support')
					return
				}
				navigateAppTab('support')
			},
			// 搜索：落到 Slots 列表（那边自带搜索框），比新开一个空搜索页体验完整
			goSearch() {
				this.closeDrawer()
				navigateToWithProgress({ url: '/slot-games' })
			},
			goAgent() {
				this.closeDrawer()
				if (!this.routeEnabled) {
					this.$emit('tab-change', 'agent')
					return
				}
				navigateAppTab('agent')
			},
			goBetRecords() {
				this.closeDrawer()
				navigateToWithProgress({ url: '/bet-records' })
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
			// 火焰图标 → 全部游戏页并直接落在「热门」页签（对齐首页热门区 Ver todos）。
			// 不带 hot=1 时 slot-games 默认选中第一个厂商，看起来像「跳到某品牌」，与图标语义不符。
			goHotGames() {
				this.closeDrawer()
				navigateToWithProgress({ url: '/slot-games?hot=1' })
			},
			// 我的游戏库：?tab=history|favorite 决定落在哪个页签
			goGameLibrary(tab) {
				const key = tab === 'favorite' ? 'favorite' : 'history'
				this.closeDrawer()
				navigateToWithProgress({ url: `/game-library?tab=${key}` })
			},
			// 邀请宝箱：就地弹层，不跳 /activity/invite-chest 路由页
			openInviteChest() {
				this.closeDrawer()
				openInviteChestSheet()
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
		border-right: 1rpx solid rgba(63,145,204, 0.26);
		background: linear-gradient(180deg, rgba(14,16,19, 0.97) 0%, rgba(8, 8, 8, 0.98) 100%);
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
		background: radial-gradient(circle at 10% -6%, rgba(63,145,204, 0.14), transparent 46%);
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
		color: #8DAEC5;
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
		color: #6C7E8A;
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
		border: 1rpx solid rgba(63,145,204, 0.28);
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
		border: 2rpx solid rgba(63,145,204, 0.45);
		border-radius: 50%;
		background: rgba(63,145,204, 0.1);
		overflow: hidden;
	}

	.drawer-avatar-fallback {
		background: linear-gradient(135deg, #85DBEC, #3F91CC);
		color: #13243C;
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
		color: #08111E;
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
		color: #788D9C;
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
		color: #8DAEC5;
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
		border: 1rpx solid rgba(63, 145, 204, 0.5);
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.05);
		color: #82DDEF;
		box-shadow: none;
	}

	.drawer-wallet-btn.is-register {
		height: 64rpx;
		border: 1rpx solid rgba(201, 245, 254, 0.6);
		border-radius: 999rpx;
		background: radial-gradient(circle at 28% 18%, rgba(255, 255, 255, 0.4), transparent 46%),
			linear-gradient(135deg, #A3EEFD 0%, #85DBEC 36%, #3F91CC 76%, #357DB1 100%);
		color: #13243C;
		box-shadow: 0 6rpx 16rpx rgba(63, 145, 204, 0.35);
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
		color: #CFE9EE;
	}

	.drawer-menu-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 42rpx;
		height: 42rpx;
		color: #70B2E2;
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
		color: rgba(130,224,242, 0.55);
		font-size: 21rpx;
		font-weight: 700;
	}

	.drawer-menu-arrow {
		flex-shrink: 0;
		color: rgba(130,224,242, 0.5);
		font-size: 34rpx;
		line-height: 1;
	}

	/* 「在线聊天」入口右侧的绿点：说明大厅里有人在线，不抢金色 */
	.drawer-panel {
		width: 70%;
		max-width: 550rpx;
		padding: 40rpx 30rpx 28rpx;
		overflow: hidden;
		border-right: 1rpx solid rgba(63,145,204, 0.26);
		background: linear-gradient(180deg, rgba(14,16,19, 0.97) 0%, rgba(8, 8, 8, 0.98) 100%);
		color: #CFE9EE;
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
		color: #8DAEC5;
		font-size: 16px;
	}

	.drawer-user-card {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		margin: 20rpx 0 28rpx;
		padding: 28rpx 24rpx 24rpx;
		border: 1rpx solid rgba(63,145,204, 0.28);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.05);
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.06), 0 10rpx 30rpx rgba(0, 0, 0, 0.35);
	}

	.drawer-avatar {
		width: 112rpx;
		height: 112rpx;
		border: 2rpx solid rgba(63,145,204, 0.45);
		background: rgba(63,145,204, 0.1);
	}

	.drawer-avatar-fallback {
		background: linear-gradient(135deg, #85DBEC, #3F91CC);
		color: #13243C;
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
		color: #08111E;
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
		border: 1rpx solid rgba(63,145,204, 0.5);
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.05);
		color: #82DDEF;
		font-size: 23rpx;
		font-weight: 850;
	}

	.drawer-wallet-btn.is-deposit {
		border-color: rgba(201,245,254, 0.6);
		background: linear-gradient(135deg, #A6EEFF 0%, #85DBEC 36%, #3F91CC 76%, #357DB1 100%);
		color: #13243C;
		box-shadow: 0 6rpx 16rpx rgba(63,145,204, 0.35);
	}

	.drawer-wallet-btn.is-withdraw {
		background: rgba(255, 255, 255, 0.05);
		color: #82DDEF;
	}

	.drawer-wallet-btn.is-login {
		height: 64rpx;
		border: 1rpx solid rgba(63, 145, 204, 0.5);
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.05);
		color: #82DDEF;
		box-shadow: none;
	}

	.drawer-wallet-btn.is-register {
		height: 64rpx;
		border: 1rpx solid rgba(201, 245, 254, 0.6);
		border-radius: 999rpx;
		background: radial-gradient(circle at 28% 18%, rgba(255, 255, 255, 0.4), transparent 46%),
			linear-gradient(135deg, #A3EEFD 0%, #85DBEC 36%, #3F91CC 76%, #357DB1 100%);
		color: #13243C;
		box-shadow: 0 6rpx 16rpx rgba(63, 145, 204, 0.35);
	}

	.drawer-section {
		padding: 0;
		border: 0;
		background: transparent;
	}

	.drawer-section-title {
		margin: 0 0 8px;
		padding-left: 4px;
		color: #6C7E8A;
		font-size: 12px;
		font-weight: 600;
		text-transform: none;
	}

	.drawer-menu-row {
		min-height: 70rpx;
		border-radius: 12rpx;
		color: #CFE9EE;
	}

	.drawer-menu-icon {
		width: 36rpx;
		height: 36rpx;
		color: #70B2E2;
		font-size: 21rpx;
	}

	.drawer-menu-label {
		color: #B4D6DD;
		font-size: 14px;
		font-weight: 400;
	}

	.drawer-menu-arrow {
		color: #5A656D;
		font-size: 14px;
	}

	/* ── 抽屉功能入口：顺序对齐 brazil-f-f 的 SideBox
	      （搜索 → 游戏四宫格 → 入口大卡 → 推广位）。
	      尺寸一律用 px：抽屉面板被 theme.css 钉在 max-width:310px，
	      而 rpx 按视口宽度换算，宽屏下会把卡片撑破面板。 ── */
	.drawer-search {
		display: flex;
		align-items: center;
		gap: 10px;
		box-sizing: border-box;
		min-height: 42px;
		padding: 0 14px;
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.035);
		transition: background-color 160ms ease;
	}

	.drawer-search:active {
		background: rgba(255, 255, 255, 0.07);
	}

	.drawer-search-ico {
		flex-shrink: 0;
		width: 17px;
		height: 17px;
		fill: none;
		stroke: #7F97A6;
		stroke-width: 1.8;
		stroke-linecap: round;
	}

	.drawer-search-text {
		min-width: 0;
		overflow: hidden;
		color: #7F97A6;
		font-size: 13px;
		line-height: 1;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* 三个入口：一行三格，每格是「图标居中」的长条 —— 形态对齐参考抽屉的图标条。
	   图标全部换成单色矢量：原来 30px 见方塞 3D 彩图，细节糊成一团；
	   现在火焰与时钟实心、心形描边，三格的轻重有节奏，22px 下轮廓也清楚 */
	.drawer-games {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}

	.drawer-game-tile {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-width: 0;
		height: 40px;
		border-radius: 11px;
		/* 底色 / 图标色全部走主题变量，不再写死色值：
		   之前那对 #2B2416 / #EFD8B4 是从参考截图（暖棕底的另一个站）采过来的，
		   跟本站的冰蓝主题不是同一色系；而且写死之后浅色主题切换也不会跟着变。
		   现在用 --th-gold-rgb 通道叠层，色相与面板、VIP 徽章、按钮渐变完全同源。 */
		background: rgba(var(--th-gold-rgb), 0.09);
		transition: background-color 160ms ease, transform 160ms ease;
	}

	.drawer-game-tile:active {
		background: rgba(var(--th-gold-rgb), 0.17);
		transform: scale(0.98);
	}

	/* 渐变定义本身：宽高为 0 且脱离文档流，不参与网格与 gap 计算 */
	.drawer-game-grad {
		position: absolute;
		width: 0;
		height: 0;
		overflow: hidden;
	}

	/* 图标只给尺寸，上色交给 path 上的 fill/stroke 引用的渐变。
	   注意这里不能再写 fill / stroke 颜色：CSS 声明优先级高于 SVG 表现属性，
	   一旦写上就会把 url(#drawerGameGrad) 覆盖掉，图标退回单色 */
	.drawer-game-ico {
		display: block;
		width: 22px;
		height: 22px;
	}

	/* 心形走描边：三格里留一格「线」，三个实心团并排时边界才分得清 */
	.drawer-game-ico.is-line {
		fill: none;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* 条数：只在 >0 时冒出来，0 的时候保持干净的一排图标 */
	.drawer-game-tile-badge {
		position: absolute;
		top: 5px;
		right: 6px;
		min-width: 14px;
		padding: 0 4px;
		border-radius: 7px;
		background: rgba(var(--th-gold-rgb), 0.2);
		color: var(--th-gold-3);
		font-size: 9px;
		font-weight: 600;
		line-height: 14px;
		text-align: center;
	}

	/* 两张入口大卡：横排「图标 + 标题/说明 + 箭头」，对应参考的 Aposta / Agente */
	.drawer-entries {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.drawer-entry {
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		padding: 11px 12px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.025);
		transition: background-color 160ms ease;
	}

	.drawer-entry:active {
		background: rgba(255, 255, 255, 0.06);
	}

	.drawer-entry-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32px;
		height: 32px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.05);
		color: #99ABB7;
	}

	.drawer-entry-ico svg {
		display: block;
		width: 17px;
		height: 17px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.drawer-entry-copy {
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
	}

	.drawer-entry-title {
		color: #CFE9EE;
		font-size: 13px;
		font-weight: 600;
		line-height: 1.2;
	}

	.drawer-entry-sub {
		overflow: hidden;
		color: #6C7E8A;
		font-size: 11px;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.drawer-entry-arrow {
		margin-left: auto;
		padding-left: 6px;
		color: #5A656D;
		font-size: 17px;
		line-height: 1;
	}

	/* 推广位：横幅 1894×830，按原比例铺满，不裁字、不改比例 */
	.drawer-promo-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.drawer-promo {
		/* translateZ(0) 不是装饰：.drawer-panel 带 backdrop-filter（blur 18px），
		   在部分 WebView / headless 合成路径下，它的图片子元素会被整块吞掉（图标能画、位图不画）。
		   给卡片单独提一层，图片就稳定渲染 —— 已用 CDP 复现并验证。 */
		transform: translateZ(0);
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.03);
	}

	.drawer-promo:active {
		opacity: 0.88;
	}

	.drawer-promo-img {
		display: block;
		width: 100%;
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
		color: #3F91CC;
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
		color: #76828B;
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
		background: radial-gradient(130% 130% at 15% 10%, #2A2A2E, #131C2E);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 18px 50px rgba(0, 0, 0, 0.6);
	}

	.drawer-logout-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 46px;
		height: 46px;
		margin-bottom: 14px;
		border: 1px solid rgba(201,138,138, 0.28);
		border-radius: 50%;
		background: rgba(201,138,138, 0.08);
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
		color: #C6E8EF;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		text-align: center;
	}

	.drawer-logout-desc {
		margin-top: 10px;
		color: #76828B;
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
		color: #B4D6DD !important;
	}

	html .drawer-layer .drawer-logout-mask .drawer-logout-btn.is-confirm {
		border: 0;
		background: linear-gradient(135deg, #97CFDA, #5F87A4);
		color: #121213 !important;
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
