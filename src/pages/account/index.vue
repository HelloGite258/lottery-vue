<template>
	<view class="account-page">
		<view class="page-bg"></view>

		<view class="account-shell">
		<scroll-view scroll-y class="content-scroll app-tab-transition-surface" :show-scrollbar="false">
			<view class="page-content">

				<!-- 会员卡（wode.html .glass-card.hero-member） -->
				<view class="acct-card acct-hero">
					<!-- 游客态 -->
					<view v-if="!isUserLoggedIn" class="acct-guest">
						<view class="acct-person">
							<view class="acct-avatar">
								<uni-icons type="person" size="22" color="#13243C"></uni-icons>
							</view>
							<view class="acct-person-copy">
								<view class="acct-name-row">
									<text class="acct-name">{{ displayName }}</text>
									<text class="acct-pill">{{ brandPassLabel }}</text>
								</view>
								<text class="acct-sub">{{ $t('drawer.user.guestTip') }}</text>
							</view>
						</view>
						<view class="acct-guest-actions">
							<button class="acct-btn-glass" @tap="goAuth('login')">{{ $t('auth.login') }}</button>
							<button class="acct-btn-gold" @tap="goAuth('register')">{{ $t('auth.register') }}</button>
						</view>
					</view>

					<!-- 已登录态 -->
					<view v-else class="acct-member">
						<view class="acct-person">
							<view class="acct-avatar" @tap="goAvatarSelect">
								<image
									v-if="userAvatar"
									class="acct-avatar-img"
									:src="userAvatar"
									mode="aspectFill"
									@error="handleAvatarError"
								></image>
								<text v-else class="acct-avatar-initial">{{ avatarInitial }}</text>
							</view>
							<view class="acct-person-copy">
								<view class="acct-name-row">
									<text class="acct-name">{{ displayName }}</text>
									<text class="acct-pill" @tap.stop="goVipCenter">VIP {{ userVipLevel }}</text>
								</view>
								<view class="acct-sub-row">
									<text class="acct-sub">{{ userSubtitle }}</text>
									<view v-if="userIdText" class="acct-copy" @tap.stop="copyUserId">
										<uni-icons custom-prefix="iconfont" type="icon-copy" size="12" color="#8E929B"></uni-icons>
									</view>
								</view>
							</view>
						</view>

						<!-- 余额条（wode.html .wallet-bar） -->
						<view class="acct-wallet">
							<view class="acct-balance">
								<view class="acct-balance-top">
									<text class="acct-balance-label">{{ $t('account.balance') }}</text>
									<view class="acct-balance-tools">
										<view :class="['acct-tool', { 'is-spinning': balanceRefreshing }]" @tap.stop="refreshUserInfo">
											<uni-icons type="refreshempty" size="13" color="#8E929B"></uni-icons>
										</view>
										<view class="acct-tool" @tap.stop="toggleBalance">
											<text :class="['acct-eye', { 'is-hidden': !balanceVisible }]"></text>
										</view>
									</view>
								</view>
								<!-- 与首页顶栏同一口径：符号 / 整数 / 小数三段，符号和小数小一号弱一档 -->
								<view :class="['acct-balance-val', balanceSizeClass]">
									<template v-if="balanceVisible">
										<text class="acct-balance-cur">{{ balanceParts.symbol }}</text>
										<text class="acct-balance-int">{{ balanceParts.int }}</text>
										<text class="acct-balance-dec">{{ balanceParts.dec }}</text>
									</template>
									<text v-else class="acct-balance-int is-hidden">****</text>
								</view>
							</view>
							<view class="acct-wallet-btns">
								<button class="acct-btn-sm-gold" @tap="handleWalletAction('deposit')">{{ $t('drawer.user.deposit') }}</button>
								<button class="acct-btn-sm-glass" @tap="handleWalletAction('withdraw')">{{ $t('drawer.user.withdraw') }}</button>
							</view>
						</view>

						<!-- VIP 进度（wode.html .vip-progress-wrap） -->
						<view v-if="vipProgress" class="acct-vip">
							<view class="acct-vip-top">
								<text class="acct-vip-label">{{ $t('drawer.user.vipProgress') }} {{ vipProgress.nextLevel }}</text>
								<text class="acct-vip-num">{{ currencySymbol }}{{ vipProgress.doneText }} / {{ currencySymbol }}{{ vipProgress.needText }}</text>
							</view>
							<view class="acct-vip-track">
								<view class="acct-vip-fill" :style="{ width: vipProgress.percent + '%' }"></view>
							</view>
						</view>
					</view>
				</view>

				<!-- 三格（此处 6 格）快捷入口（wode.html .quick-grid） -->
				<view class="acct-quick-grid">
					<view
						v-for="item in quickItems"
						:key="item.key"
						class="acct-quick"
						@tap="handleMenuTap(item)"
					>
						<view class="acct-quick-ico" v-html="renderQuickMark(item)"></view>
						<text class="acct-quick-name">{{ item.label }}</text>
					</view>
				</view>

				<!-- 功能菜单（wode.html .menu-list） -->
				<view class="acct-section">
					<text class="acct-cap">{{ $t('account.moreOptions') }}</text>
					<view class="acct-card acct-menu">
						<view
							v-for="(item, index) in moreItems"
							:key="item.key"
							:class="['acct-row', { 'is-last': index === moreItems.length - 1 }]"
							@tap="handleMoreTap(item)"
						>
							<view class="acct-row-ico" v-html="item.svg"></view>
							<text class="acct-row-label">{{ item.label }}</text>
							<text v-if="item.meta" class="acct-row-meta">{{ item.meta }}</text>
							<text class="acct-chev">›</text>
						</view>
					</view>
				</view>

				<button v-if="isUserLoggedIn" class="acct-logout" @tap="logoutModalVisible = true">
					{{ $t('account.logout') }}
				</button>

				<text class="acct-copyright">{{ $t('common.copyright') }}</text>
			</view>
		</scroll-view>
		</view>

		<app-tabbar v-if="!embedded" :items="navItems" current="account" />

		<!-- 语言选择底部弹层（wode.html .lang-sheet） -->
		<!-- 语言选择：与首页抽屉共用同一个弹窗组件 -->
		<language-modal
			:visible="langModalVisible"
			@close="langModalVisible = false"
			@select="selectLanguage"
		/>

		<!-- 退出登录确认弹窗 -->
		<view v-if="logoutModalVisible" class="acct-mask" @tap.stop="logoutModalVisible = false">
			<view class="acct-sheet is-confirm" @tap.stop>
				<view class="acct-sheet-pill"></view>
				<view class="acct-confirm-ico">
					<uni-icons type="close-circle" size="34" color="#FF6B6B"></uni-icons>
				</view>
				<text class="acct-sheet-title">{{ $t('account.logout') }}</text>
				<text class="acct-confirm-desc">{{ $t('account.logoutConfirm') }}</text>
				<view class="acct-confirm-actions">
					<button class="acct-btn-glass" @tap="logoutModalVisible = false">{{ $t('common.cancel') }}</button>
					<button class="acct-btn-danger" @tap="confirmLogout">{{ $t('account.logout') }}</button>
				</view>
			</view>
		</view>
	</view>
</template>
<script>
	import { homeMock } from '@/mock/home.js'
	import { CURRENCY_SYMBOL, getAuthSession, isLoggedIn, clearAuthSession, formatUserBalanceParts, hasSavedAccount } from '@/utils/auth-storage.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import { navigateToLogin, showLoginRequiredConfirm } from '@/utils/auth-navigation.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { openRecharge } from '@/utils/recharge-sheet.js'
	import { navigateAppTab } from '@/utils/tab-navigation.js'
	import { logoutUser } from '@/api/auth.js'
	import { ensureUserAvatarIndex, getUserAvatarPath } from '@/utils/user-avatar.js'
	import { accountLabel } from '@/utils/user-display.js'
	import { getVipLever } from '@/api/promotions.js'
	import siteConfig from '@/config/site.js'
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import LanguageModal from '@/components/language-modal/language-modal.vue'

	// 功能菜单线性图标（与 wode.html 的 1.8 描边 SVG 同一套视觉）
	const ROW_ICONS = {
		profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
		security: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
		payments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
		promotions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/></svg>',
		support: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
		settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.01a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15z"/></svg>',
		language: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'
	}

	export default {
		name: 'AccountPage',
		components: {
			AppTabbar,
			LanguageModal
		},
		props: {
			embedded: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				navItems: homeMock.navItems,
				authSession: { token: '', userInfo: null },
				balanceVisible: true,
				avatarIndex: 1,
				avatarLoadFailed: false,
				logoutModalVisible: false,
				balanceRefreshing: false,
				langModalVisible: false,
				currentLocale: '',
				vipData: null
			}
		},
		computed: {
			// 游客态右上角品牌胶囊（wode.html 的 "OROV PASS"）
			brandPassLabel() {
				const name = String(siteConfig.name || 'OROV').trim().toUpperCase()
				return `${name} PASS`
			},
			localeOptions() {
				void this.__localeVersion
				return this.$getLocaleOptions()
			},
			currentLocaleLabel() {
				void this.__localeVersion
				const match = this.localeOptions.find((o) => o.code === this.currentLocale)
				return match ? match.label : ''
			},
			// VIP 升级进度：need_deposit 为升级门槛，need_deposit_next 为还差多少
			vipProgress() {
				const data = this.vipData
				if (!data || !this.isUserLoggedIn) return null
				const nextLevel = data.next_lever && data.next_lever.vip_lever
				if (nextLevel == null) return null
				const need = Math.max(0, Number(data.need_deposit || 0))
				const remaining = Math.max(0, Number(data.need_deposit_next || 0))
				if (!need) return null
				const done = Math.max(0, Math.min(need, need - remaining))
				return {
					nextLevel,
					percent: Math.max(0, Math.min(100, (done / need) * 100)),
					doneText: this.formatAmount(done),
					needText: this.formatAmount(need)
				}
			},
			isUserLoggedIn() {
				return isLoggedIn(this.authSession)
			},
			userInfo() {
				return this.authSession.userInfo || {}
			},
			userAvatar() {
				if (this.avatarLoadFailed) return ''
				return getUserAvatarPath(this.avatarIndex)
			},
			displayName() {
				if (!this.isUserLoggedIn) return this.$t('drawer.user.guestName')
				// 按需求不再显示昵称，改用 user_name（登录账号）前 6 位
				return accountLabel(this.userInfo) || '--'
			},
			userVipLevel() {
				return this.userInfo.vip_lever ?? 0
			},
			userSubtitle() {
				if (this.userIdText) return `${this.$t('account.accountId')} ${this.userIdText}`
				return this.isUserLoggedIn ? `${this.$t('account.accountId')} --` : this.$t('drawer.user.guestTip')
			},
			userIdText() {
				const id = this.userInfo.id != null ? this.userInfo.id : this.userInfo.playerId
				return id != null && id !== '' ? String(id) : ''
			},
			avatarInitial() {
				const name = String(this.displayName || '').trim()
				return name ? name.charAt(0).toUpperCase() : 'U'
			},
			// 余额三段（符号 / 整数 / 小数），与首页顶栏共用同一个格式化口径
			balanceParts() {
				return formatUserBalanceParts(this.userInfo)
			},
			// 位数多（带 MX$ 且整数位变长）时整组降档字号，避免被卡片宽度截断
			balanceSizeClass() {
				const parts = this.balanceParts
				const len = parts.symbol.length + parts.int.length + parts.dec.length
				if (len >= 14) return 'is-xlong'
				if (len >= 12) return 'is-long'
				return ''
			},
			currencySymbol() {
				return CURRENCY_SYMBOL
			},
			quickItems() {
				return [
					{ key: 'balance-records',
            mark: '<svg t="1779647157539" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="16316" width="200" height="200"><path d="M283.635241 1023.722955H452.357581a42.228572 42.228572 0 0 0 0-84.457144H283.635241a168.97827 168.97827 0 0 1-168.786322-168.722339V253.179483A168.97827 168.97827 0 0 1 283.635241 84.457144h464.194378a168.97827 168.97827 0 0 1 168.786322 168.786322v182.670565a42.228572 42.228572 0 0 0 84.457144 0V253.179483A253.499397 253.499397 0 0 0 747.765636 0H283.635241A253.499397 253.499397 0 0 0 30.455758 253.179483v517.363989A253.499397 253.499397 0 0 0 283.635241 1023.722955zM273.078098 338.596367h400.915502a42.228572 42.228572 0 1 0 0-84.457143H273.078098a42.228572 42.228572 0 0 0 0 84.457143z m10.557143 225.666929H447.878793A42.228572 42.228572 0 0 0 447.878793 479.870135H283.635241a42.228572 42.228572 0 0 0 0 84.457144z m464.194378 415.887451c-127.965369 0-232.065197-104.099828-232.065198-232.065198 0-127.965369 104.099828-232.12918 232.065198-232.12918 127.965369 0 232.12918 104.099828 232.12918 232.12918a230.977492 230.977492 0 0 1-50.546321 144.40892l59.247966 59.183983a42.228572 42.228572 0 1 1-59.695845 59.695845l-63.342858-63.342858c-34.55065 20.410476-74.859741 32.119308-117.72814 32.119308z m0-379.801217a147.863984 147.863984 0 0 0-147.672037 147.736019A147.863984 147.863984 0 0 0 747.829619 895.757586a147.863984 147.863984 0 0 0 147.736019-147.672037 147.863984 147.863984 0 0 0-147.736019-147.736019z" p-id="16317"></path></svg>',
            tone: 'green', label: this.$t('account.balanceRecords'), url: '/balance-records'
          },
					{ key: 'transactions',
            mark: '<svg t="1779647255852" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="19470" width="200" height="200"><path d="M923.113264 457.510924c-21.99841 0-39.827121-16.638797-39.827121-37.157313V276.893982c0-20.518517 17.828711-37.157314 39.827121-37.157314S962.930385 256.375465 962.930385 276.893982v143.459629c0 20.518517-17.828711 37.157314-39.817121 37.157313zM299.898319 986.222701H110.062043C49.896393 986.222701 0.999928 938.726135 0.999928 880.340356v-774.444012C0.999928 47.510565 49.896393 0.004 110.062043 0.004h559.409558c21.99841 0 39.817121 16.638797 39.817121 37.157313s-17.828711 37.157314-39.817121 37.157314H110.062043c-16.248825 0-29.477869 14.168976-29.477869 31.577717v774.444012c0 17.408741 13.229044 31.567718 29.477869 31.567718h189.836276c21.99841 0 39.817121 16.638797 39.817121 37.157313s-17.828711 37.157314-39.817121 37.157314z" p-id="19471"></path><path d="M545.670551 274.70414H239.382694c-21.99841 0-39.827121-16.628798-39.827121-37.157313s17.828711-37.157314 39.827121-37.157314h306.287857c21.99841 0 39.817121 16.638797 39.817121 37.157314s-17.828711 37.157314-39.817121 37.157313zM432.018767 489.618603H239.272702c-21.99841 0-39.817121-16.638797-39.817122-37.157314s17.828711-37.157314 39.817122-37.157313h192.746065c21.99841 0 39.817121 16.628798 39.817122 37.157313s-17.818712 37.157314-39.817122 37.157314zM923.553232 313.751317H738.756592c-60.155651 0-109.102112-47.506566-109.102113-105.892344V37.161313c0-15.058911 9.739296-28.63793 24.668217-34.367515s32.08768-2.479821 43.446859 8.219406l254.081631 239.442689c11.299183 10.64923 14.638942 26.608076 8.449389 40.447076s-20.678505 22.848348-36.747343 22.848348zM709.288722 127.494783v80.36419c0 17.418741 13.219044 31.577717 29.46787 31.577717h89.333541zM988.928505 733.021006H507.963277a34.99747 34.99747 0 0 1 0-69.994939h480.965228a34.99747 34.99747 0 0 1 0 69.994939z" p-id="19472"></path><path d="M988.928505 733.021006a34.827482 34.827482 0 0 1-17.608726-4.779654l-167.987856-97.992916a34.99747 34.99747 0 0 1 35.27745-60.455629l167.987855 97.992915A34.99747 34.99747 0 0 1 988.928505 733.021006zM988.928505 926.007054H507.963277a34.99747 34.99747 0 0 1 0-69.994939h480.965228a34.99747 34.99747 0 0 1 0 69.994939z" p-id="19473"></path><path d="M672.951349 1023.99997a34.827482 34.827482 0 0 1-17.608727-4.779654l-167.987855-97.992916a34.99747 34.99747 0 0 1 35.277449-60.455629l167.987856 97.992915A34.99747 34.99747 0 0 1 672.951349 1023.99997z" p-id="19474"></path></svg>',
            tone: 'blue', label: this.$t('account.transactions'), url: '/order-history' },
					{ key: 'wins',
            mark: '<svg t="1779647941465" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="60137" width="200" height="200"><path d="M283.2896 716.8h-71.68c-20.48 0-34.0992 13.6704-34.0992 34.1504s17.0496 34.0992 34.0992 34.0992h71.68c20.48 0 34.1504-13.6192 34.1504-34.0992S300.3904 716.8 283.2896 716.8z m211.6608 238.9504h-317.44c-58.0608 0-105.8304-44.3904-105.8304-102.4V170.6496c0-58.0096 47.7696-102.4 105.8304-102.4h566.5792c58.0608 0 105.8304 44.3904 105.8304 102.4v170.7008c0 20.48 17.0496 34.0992 34.1504 34.0992 20.48 0 34.0992-13.6192 34.0992-34.0992V170.6496C918.1696 75.1104 839.68 0 740.7104 0h-563.2C78.4896 0 0 75.1104 0 170.6496v682.7008C0 948.8896 78.4896 1024 177.5104 1024h317.44c20.48 0 34.0992-13.6704 34.0992-34.1504s-13.6192-34.0992-34.0992-34.0992z m-211.6608-409.6h-71.68c-20.48 0-34.0992 13.6192-34.0992 34.0992S194.56 614.4 211.6096 614.4h71.68c20.48 0 34.1504-13.6704 34.1504-34.1504s-17.0496-34.0992-34.1504-34.0992zM358.4 409.6c0-20.48-17.0496-34.1504-34.1504-34.1504h-112.64c-20.48 0-34.0992 13.6704-34.0992 34.1504s17.0496 34.1504 34.0992 34.1504h112.64C344.7296 443.7504 358.4 430.08 358.4 409.6z m348.16-34.1504c-174.08 0-317.44 136.5504-317.44 307.2 0 170.7008 143.36 307.2 317.44 307.2 174.08 0 317.44-136.4992 317.44-307.2 0-170.6496-143.36-307.2-317.44-307.2zM706.56 921.6C570.0096 921.6 460.8 815.7696 460.8 682.6496c0-133.12 109.2096-238.8992 245.76-238.8992s245.76 105.7792 245.76 238.8992c0 133.12-109.2096 238.9504-245.76 238.9504z m92.16-334.4896h-13.6704l-3.3792-17.1008c-10.24-30.72-37.5808-51.2-71.68-51.2-34.1504 0-61.44 20.48-71.68 51.2l-6.8608 17.1008H614.4c-34.1504 0-61.44 20.48-71.68 51.2-10.24 30.72 0 64.8192 27.2896 81.92l13.6704 10.24-6.8096 17.0496a80.384 80.384 0 0 0 10.24 68.2496c13.6192 20.48 37.5296 30.72 61.44 30.72 17.0496 0 30.72-6.8096 44.3392-13.6192l13.6704-10.24 13.6704 10.24c13.6192 10.24 30.72 13.6192 44.3392 13.6192 23.9104 0 47.8208-13.6192 61.44-30.72 13.6704-20.48 17.1008-44.3392 10.24-68.2496l-6.8096-17.0496 13.6704-10.24c27.2896-20.48 37.5296-51.2 27.2896-81.92-6.8096-30.72-37.5296-51.2-71.68-51.2z m10.24 92.16l-23.9104 17.0496c-13.6192 10.24-20.48 27.2896-13.6192 44.3904l10.24 27.2896c3.3792 10.24 0 17.0496-6.8608 23.9104-6.8096 3.3792-17.0496 3.3792-20.48 0l-20.48-17.1008C727.04 768 716.8 768 709.9904 768c-10.24 0-17.1008 3.4304-23.9104 6.8096l-23.9104 17.1008c-10.24 6.8096-20.48 3.3792-27.2896-3.4304-3.4304-6.8096-3.4304-13.6704-3.4304-20.48l10.24-27.2896c6.8608-17.1008 0-34.1504-13.6192-44.3904l-23.9104-17.0496c-6.8096-6.8608-10.24-13.6704-6.8096-23.9104a23.04 23.04 0 0 1 20.48-13.6704h27.2896c17.0496 0 34.1504-10.24 37.5296-27.2896l10.24-27.2896a20.1728 20.1728 0 0 1 37.5808 0L737.28 614.4c6.8096 17.0496 20.48 27.2896 37.5296 27.2896h27.3408c10.24 0 17.0496 6.8608 20.48 13.6704a29.5936 29.5936 0 0 1-13.6704 23.9104z m-177.5104-440.32c0-20.48-17.0496-34.1504-34.0992-34.1504H211.6096c-20.48 0-34.0992 13.6704-34.0992 34.1504s17.0496 34.0992 34.0992 34.0992h385.7408c20.48 0 34.0992-13.6192 34.0992-34.0992z" fill="currentColor" p-id="60138"></path></svg>',
            tone: 'gold', label: this.$t('account.betRecords'), url: '/bet-records' },
					{ key: 'wallet',
            mark: '<svg t="1779647831261" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="58117" width="200" height="200"><path d="M550.4 601.6h-12.8V480c32 0 60.8 28.8 60.8 60.8h60.8c0-67.2-54.4-121.6-121.6-121.6v-32H480v32c-67.2 0-121.6 54.4-121.6 121.6s54.4 121.6 121.6 121.6v121.6c-32 0-60.8-28.8-60.8-60.8h-60.8c0 67.2 54.4 121.6 121.6 121.6v32h60.8v-32c67.2 0 121.6-54.4 124.8-121.6 0-35.2-19.2-70.4-41.6-92.8-22.4-16-51.2-28.8-73.6-28.8z m-70.4 0c-32 0-60.8-28.8-60.8-60.8S444.8 480 480 480v121.6z m60.8 182.4v-121.6c32 0 60.8 28.8 60.8 60.8 0 35.2-28.8 60.8-60.8 60.8z m160-473.6c41.6-28.8 99.2-70.4 99.2-128 0-57.6-22.4-86.4-41.6-99.2-19.2-12.8-44.8-19.2-67.2-19.2-19.2 0-38.4 3.2-57.6 12.8C601.6 32 560 16 512 16s-89.6 16-118.4 57.6c-22.4-9.6-41.6-12.8-60.8-12.8-25.6 0-48 6.4-67.2 19.2-22.4 16-44.8 44.8-44.8 102.4 0 57.6 57.6 99.2 99.2 128-86.4 57.6-268.8 201.6-256 473.6-12.8 214.4 176 236.8 176 236.8h534.4s192-22.4 176-236.8c19.2-272-166.4-416-249.6-473.6z m192 476.8c9.6 140.8-92.8 163.2-118.4 169.6H246.4c-28.8-3.2-128-28.8-118.4-169.6v-6.4c-9.6-169.6 67.2-310.4 227.2-416 16-12.8 28.8-32 28.8-51.2 0-25.6-9.6-44.8-28.8-57.6-48-32-70.4-57.6-70.4-76.8 0-25.6 6.4-41.6 12.8-44.8 12.8-6.4 22.4-9.6 35.2-9.6 9.6 0 22.4 3.2 32 6.4 9.6 3.2 16 6.4 25.6 6.4 19.2 0 41.6-9.6 54.4-28.8 9.6-16 25.6-28.8 67.2-28.8s57.6 12.8 67.2 28.8c12.8 19.2 32 28.8 54.4 28.8 9.6 0 16-3.2 25.6-6.4 12.8-6.4 22.4-6.4 32-6.4 12.8 0 22.4 3.2 32 9.6 6.4 6.4 12.8 22.4 12.8 48 0 19.2-22.4 44.8-70.4 76.8-16 12.8-28.8 32-28.8 51.2 0 22.4 9.6 41.6 28.8 51.2 160 108.8 236.8 249.6 227.2 416v9.6z" p-id="58118"></path></svg>'
            , tone: 'cyan', label: this.$t('account.wallet'), url: '/payment-methods' },
					{ key: 'coupons', mark: '<svg t="1779647667890" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="49406" width="200" height="200"><path d="M80 962c0 22.1 17.9 40 40 40h784c22.1 0 40-17.9 40-40V655.7c0-14-11.5-25.8-25.5-25.6-13.6 0.2-24.5 11.4-24.5 25V932c0 11-9 20-20 20H150c-11 0-20-9-20-20V565c0-13.8-11.2-25-25-25s-25 11.2-25 25v397z" fill="#5F95BB" p-id="49407"></path><path d="M984 198H40c-22.1 0-40 17.9-40 40v292c0 22.1 17.9 40 40 40h125c13.8 0 25-11.2 25-25s-11.2-25-25-25H70c-11 0-20-9-20-20V268c0-11 9-20 20-20h904v252c0 11-9 20-20 20H849c-13.8 0-25 11.2-25 25v0.1c0 13.8 11.2 25 25 25l135-0.1c22.1 0 40-17.9 40-40V238c0-22.1-17.9-40-40-40z" fill="#5F95BB" p-id="49408"></path><path d="M742.4 424.9L453.9 713.4l-145-145c-9.8-9.8-25.6-9.8-35.4 0s-9.8 25.6 0 35.4l162.6 162.6c9.8 9.8 25.6 9.8 35.4 0l306.2-306.2c9.8-9.8 9.8-25.6 0-35.4-9.7-9.7-25.5-9.7-35.3 0.1zM887 204C887 93.5 797.5 4 687 4c-75.3 0-140.9 41.6-175 103.2C477.9 45.6 412.3 4 337 4 226.5 4 137 93.5 137 204h50c0-40.1 15.6-77.7 43.9-106.1C259.2 69.6 296.9 54 337 54s77.7 15.6 106.1 43.9c28.3 28.3 43.9 66 43.9 106.1h50c0-40.1 15.6-77.7 43.9-106.1C609.3 69.6 647 54 687 54s77.7 15.6 106.1 43.9c28.3 28.3 43.9 66 43.9 106.1h50z" fill="#5F95BB" p-id="49409"></path></svg>', tone: 'pink', label: this.$t('account.coupons'), url: '/redeem' },
					{ key: 'invite', mark: '<svg t="1779647623934" class="icon" viewBox="0 0 1072 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="48369" width="200" height="200"><path d="M605.915429 972.361143c-244.199619 0.536381-529.944381-2.681905-581.632-5.851429A27.014095 27.014095 0 0 1 0 939.641905a486.64381 486.64381 0 0 1 355.815619-468.748191 253.561905 253.561905 0 0 1-123.172571-217.283047A253.952 253.952 0 0 1 486.15619 0c139.800381 0 253.561905 113.810286 253.561905 253.610667a253.415619 253.415619 0 0 1-123.026285 217.234285 483.376762 483.376762 0 0 1 135.314285 61.342477 306.566095 306.566095 0 0 0-189.098666 283.257904c0 57.246476 15.701333 110.933333 43.056761 156.867048v0.048762z m264.143238-358.692572A202.703238 202.703238 0 0 1 1072.761905 816.37181c0 28.184381-5.315048 54.613333-15.847619 79.091809a203.190857 203.190857 0 0 1-108.007619 107.812571 198.753524 198.753524 0 0 1-78.848 15.84762 202.703238 202.703238 0 0 1-187.245715-123.660191 197.583238 197.583238 0 0 1-15.847619-79.091809 202.459429 202.459429 0 0 1 203.093334-202.752z m115.858285 230.790096a27.209143 27.209143 0 0 0 20.187429-8.484572 28.281905 28.281905 0 0 0 8.289524-20.48 27.501714 27.501714 0 0 0-8.289524-20.23619 27.501714 27.501714 0 0 0-20.187429-8.289524h-86.406095v-86.406095a27.89181 27.89181 0 0 0-8.533333-20.382476 27.89181 27.89181 0 0 0-20.431238-8.582096 27.111619 27.111619 0 0 0-20.187429 8.484572 28.281905 28.281905 0 0 0-8.289524 20.48v86.406095h-86.357333a27.209143 27.209143 0 0 0-20.284952 8.289524 27.501714 27.501714 0 0 0-8.240762 20.23619c0 7.94819 2.681905 14.726095 8.289524 20.382476a27.111619 27.111619 0 0 0 20.23619 8.582096h86.308571v85.918476c0 7.94819 2.779429 14.823619 8.338286 20.48a27.111619 27.111619 0 0 0 20.187429 8.484571 27.794286 27.794286 0 0 0 20.48-8.484571 27.89181 27.89181 0 0 0 8.484571-20.382476v-86.016h86.406095z" fill="#34688E" p-id="48370"></path></svg>', tone: 'purple', label: this.$t('drawer.items.inviteFriends'),  action: 'invite' }
				]
			},
			recordItems() {
				return [
					{ key: 'today-bets', count: '0', label: this.$t('account.todayBets') },
					{ key: 'pending', count: '0', label: this.$t('account.pending') },
					{ key: 'coupons', count: '0', label: this.$t('account.coupons') }
				]
			},
			// 功能菜单（wode.html .menu-list，图标用 1.8 描边的线性 SVG）
			// 图标色/文字色统一由 .acct-row-ico / .acct-row-label 决定（对齐首页抽屉：亮金图标 + 米白文字）
			moreItems() {
				void this.__localeVersion
				return [
					{ key: 'profile', svg: ROW_ICONS.profile, label: this.$t('drawer.items.profile'), url: '/profile', auth: true },
					{ key: 'security', svg: ROW_ICONS.security, label: this.$t('drawer.items.security'), url: '/security', auth: true },
					{ key: 'payments', svg: ROW_ICONS.payments, label: this.$t('drawer.items.paymentMethods'), action: 'payments', auth: true },
					// 「Promociones」入口按要求先注释掉（onRowTap 里的 promotions 分支保留，恢复时把这行解开即可）
					// { key: 'promotions', svg: ROW_ICONS.promotions, label: this.$t('drawer.items.promotions'), action: 'promotions' },
					{ key: 'support', svg: ROW_ICONS.support, label: this.$t('customerService.title'), meta: '24/7', action: 'support' },
					// 「设置」页里只有「客服与帮助」和「语言」两项，本列表已经各有一行，入口重复，按要求删掉
					// （/settings 路由与页面保留，直接访问仍可用，恢复时把这行解开即可）
					// { key: 'settings', svg: ROW_ICONS.settings, label: this.$t('account.settings'), url: '/settings' },
					{ key: 'language', svg: ROW_ICONS.language, label: this.$t('drawer.items.language'), meta: this.currentLocaleLabel, action: 'language' }
				]
			},
		},
		created() {
			this.syncLocale()
			// 首页/我的页就地弹层登录成功不会触发 onShow（tab 页一直挂着），
			// 必须订阅 AUTH_CHANGED 才能立刻切成会员态
			this._offAuthChanged = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => {
				this.handleAuthChanged()
			})
		},
		onLoad() {
			this.syncLocale()
			this.refreshAuthSession()
		},
		onShow() {
			this.syncLocale()
			this.refreshAuthSession()
			if (isLoggedIn(getAuthSession())) {
				this.refreshUserInfo()
				this.loadVipProgress()
			}
		},
		watch: {
			__localeVersion() {
				this.syncLocale()
			}
		},
		mounted() {
			if (!this.embedded) return
			this.refreshAccountPage()
		},
		activated() {
			if (!this.embedded) return
			this.refreshAccountPage()
		},
		beforeUnmount() {
			if (this._offAuthChanged) this._offAuthChanged()
			this._offAuthChanged = null
		},
		beforeDestroy() {
			if (this._offAuthChanged) this._offAuthChanged()
			this._offAuthChanged = null
		},
		methods: {
			// 登录/退出后的就地刷新（不依赖页面 onShow）
			handleAuthChanged() {
				this.refreshAuthSession()
				if (this.isUserLoggedIn) {
					this.refreshUserInfo()
					this.loadVipProgress()
				} else {
					this.vipData = null
					this.logoutModalVisible = false
				}
			},
			refreshAccountPage() {
				this.syncLocale()
				this.refreshAuthSession()
				if (isLoggedIn(getAuthSession())) {
					this.refreshUserInfo()
					this.loadVipProgress()
				} else {
					this.vipData = null
				}
			},
			// ── 语言 ──
			syncLocale() {
				this.currentLocale = this.$getLocale()
			},
			selectLanguage(code) {
				if (code === this.currentLocale) {
					this.langModalVisible = false
					return
				}
				this.$setLocale(code)
				this.syncLocale()
				this.langModalVisible = false
			},
			formatAmount(value) {
				const n = Number(value) || 0
				return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
			},
			// VIP 进度：/user/vipLever（游客不请求）
			loadVipProgress() {
				if (!this.isUserLoggedIn) {
					this.vipData = null
					return Promise.resolve(null)
				}
				return getVipLever()
					.then((data) => {
						this.vipData = data || {}
					})
					.catch(() => {
						this.vipData = null
					})
			},
			refreshUserInfo() {
				if (this.balanceRefreshing) return
				this.balanceRefreshing = true
				const minDelay = new Promise(resolve => setTimeout(resolve, 500))
				Promise.all([refreshGlobalUserInfo({ force: true }), minDelay])
					.then(() => {
						this.refreshAuthSession()
					})
					.catch(() => {})
					.finally(() => {
						this.balanceRefreshing = false
					})
			},
			refreshAuthSession() {
				this.authSession = getAuthSession()
				this.avatarIndex = ensureUserAvatarIndex()
				this.avatarLoadFailed = false
			},
			handleAvatarError() {
				this.avatarLoadFailed = true
			},
			goAvatarSelect() {
				navigateToWithProgress({ url: '/avatar' })
			},
			toggleBalance() {
				this.balanceVisible = !this.balanceVisible
			},
			goAuth(mode) {
				navigateToLogin({ mode })
			},
			handleWalletAction(type) {
				this.guardLogin(() => {
					if (type === 'deposit') {
						openRecharge()
						return
					}
					navigateToWithProgress({ url: '/withdraw' })
				})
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
			/**
			 * 渲染 quick-item 的 mark：
			 *  - 纯文字直接返回（v-html 正常渲染）
			 *  - SVG 字符串：注入品牌色 + 缩放至 26×26 适配图标框
			 */
			renderQuickMark(item) {
				const mark = String(item.mark || '')
				if (!mark.trimStart().startsWith('<svg')) return mark

				// 颜色交给 CSS：根标签填 currentColor，继承 .quick-icon.is-xxx 的 color
				// （原先这里写死了一张深色主题的调色板，会盖掉主题 Token）
				const color = 'currentColor'

				const tagEnd = mark.indexOf('>')
				if (tagEnd === -1) return mark
				let tag  = mark.slice(0, tagEnd + 1)
				const rest = mark.slice(tagEnd + 1)

				const setAttr = (str, attr, val) => {
					const re = new RegExp(`\\b${attr}="[^"]*"`)
					return re.test(str)
						? str.replace(re, `${attr}="${val}"`)
						: str.replace('<svg ', `<svg ${attr}="${val}" `)
				}
				tag = setAttr(tag, 'width',  '26')
				tag = setAttr(tag, 'height', '26')
				tag = setAttr(tag, 'fill',   color)

				const cleanRest = rest.replace(/\s+fill="[^"]*"/g, '')
				return tag + cleanRest
			},
			/**
			 * 登录守卫：未登录时根据是否存在历史账号决定跳登录或注册
			 * @param {Function} onPass 已登录时执行的回调
			 */
			guardLogin(onPass) {
				if (this.isUserLoggedIn) {
					onPass && onPass()
					return
				}
				const mode = hasSavedAccount() ? 'login' : 'register'
				navigateToLogin({ mode })
			},
			/**
			 * 「邀请好友 / 代理」统一入口：
			 * 未登录不弹「请先登录」确认框、也不切页，直接给登录/注册弹窗。
			 */
			goInvite() {
				if (!this.isUserLoggedIn) {
					this.guardLogin()
					return
				}
				if (this.embedded) {
					this.$emit('switch-tab', 'agent')
					return
				}
				navigateAppTab('agent')
			},
			// VIP 徽章 → 独立的 VIP 等级页（不再跳活动页的 VIP 分页）
			goVipCenter() {
				navigateToWithProgress({ url: '/vip-levels' })
			},
			goSettings() {
				this.guardLogin(() => {
					navigateToWithProgress({ url: '/settings' })
				})
			},
			handleMenuTap(item) {
				if (item.key === 'invite') {
					this.goInvite()
					return
				}
				if (item.noAuth) {
					if (item.url) {
						navigateToWithProgress({ url: item.url })
						return
					}
					uni.showToast({ title: item.label, icon: 'none' })
					return
				}
				this.guardLogin(() => {
					if (item.key === 'payments') {
						this.goPaymentMethods()
						return
					}
					if (item.url) {
						navigateToWithProgress({ url: item.url })
						return
					}
					uni.showToast({ title: item.label, icon: 'none' })
				})
			},
			goPaymentMethods() {
				navigateToWithProgress({ url: '/payment-methods' })
			},
			// 功能菜单：语言弹层 / 活动 tab / 路由 / 支付方式
			handleMoreTap(item) {
				if (item.action === 'language') {
					this.langModalVisible = true
					return
				}
				if (item.action === 'promotions') {
					if (this.embedded) {
						this.$emit('switch-tab', 'promotions')
						return
					}
					navigateAppTab('promotions')
					return
				}
				// 客服已是底栏 tab：按 tab 切换走，避免往 /customer-service push 出多层历史
				if (item.action === 'support') {
					if (this.embedded) {
						this.$emit('switch-tab', 'support')
						return
					}
					navigateAppTab('support')
					return
				}
				if (item.auth) {
					this.guardLogin(() => {
						if (item.action === 'payments') {
							this.goPaymentMethods()
							return
						}
						if (item.url) navigateToWithProgress({ url: item.url })
					})
					return
				}
				if (item.url) {
					navigateToWithProgress({ url: item.url })
					return
				}
				uni.showToast({ title: item.label, icon: 'none' })
			},
			confirmLogout() {
				this.logoutModalVisible = false
				logoutUser()
					.catch(() => {})
					.finally(() => {
						clearAuthSession()
						this.authSession = { token: '', userInfo: null }
					})
			},
		}
	}
</script>

<style>
	page {
		background: transparent;
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	/* ── 设计变量（wode.html :root） ───────────────────────── */
	.account-page {
		--acct-hover: rgba(255, 255, 255, 0.09);
		--acct-gold: #86CCDA;
		--acct-gold-dim: rgba(134, 204, 218, 0.11);
		/* ── 以下全部取自「首页抽屉」的实测算子值（CDP 读 computed，非源码抄写）── */
		/* 抽屉用户卡：实心面 + 左上径向高光，描边暖金 22% */
		--acct-card-bg: #131C2E;
		--acct-card-grad: radial-gradient(130% 130% at 15% 10%, #2A2A2E 0%, #131C2E 100%);
		--acct-card-line: rgba(120, 171, 207, 0.22);
		/* 抽屉菜单卡：2.4% 白面 + 6% 白线 */
		--acct-menu-bg: rgba(255, 255, 255, 0.024);
		--acct-menu-line: rgba(255, 255, 255, 0.06);
		/* 文字四阶（抽屉实测）：面板字 #CFE9EE / 菜单行 #B4D6DD / 用户名 #C6E8EF / 副标 #76828B */
		--acct-panel-tx: #CFE9EE;
		--acct-label: #B4D6DD;
		--acct-name-tx: #C6E8EF;
		--acct-sub-tx: #76828B;
		--acct-cap-tx: #6C7E8A;
		--acct-dim: #5A656D;
		/* 图标（抽屉 .drawer-menu-icon 实测 #8DAEC5，不是亮金） */
		--acct-ico: #8DAEC5;
		/* 抽屉按钮：次按钮 4% 白面 + 12% 白线 + #A2C9D1 字；主按钮香槟渐变 + #121213 深字 */
		--acct-btn-ghost-bg: rgba(255, 255, 255, 0.04);
		--acct-btn-ghost-line: rgba(255, 255, 255, 0.12);
		--acct-btn-ghost-tx: #A2C9D1;
		--acct-btn-gold-grad: linear-gradient(135deg, #97CFDA 0%, #5F87A4 100%);
		--acct-btn-gold-line: rgba(198, 232, 239, 0.35);
		--acct-btn-gold-tx: #121213;
		--acct-btn-gold-shadow: 0 2px 10px rgba(95, 135, 164, 0.25);
		/* 圆角/阴影直接用抽屉的 px 值（抽屉不随 rpx 缩放，转 rpx 会差 0.5~0.6px） */
		--acct-radius-card: 16px;
		--acct-radius-menu: 14px;
		--acct-radius-btn: 10px;
		/* 文字三阶：标题强 / 正文 / 次要，全部走灰白，避免整页“白到顶” */
		--acct-strong: #F2F2F4;
		--acct-white: #E7E8EB;
		--acct-gray: #8E929B;
		--acct-muted: #5E626B;

		position: relative;
		height: 100%;
		min-height: 0;
		color: var(--acct-white);
		background-color: #111214;
		overflow: hidden;
	}

	.account-shell {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	/* 深色光影底（wode.html .app-shell 背景） */
	.page-bg {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		background-color: #111214;
		background-image:
			radial-gradient(circle at 80% 12%, rgba(134, 204, 218, 0.09) 0%, transparent 45%),
			radial-gradient(circle at 15% 40%, rgba(110, 125, 155, 0.10) 0%, transparent 50%),
			linear-gradient(180deg, #16171A 0%, #0E0F11 100%);
		pointer-events: none;
	}

	.content-scroll {
		position: relative;
		box-sizing: border-box;
		flex: 1 1 auto;
		height: auto;
		min-height: 0;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		overscroll-behavior: none;
	}

	.content-scroll :deep(.uni-scroll-view) {
		height: 100%;
		-webkit-overflow-scrolling: touch;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		/* 底部留白盖过固定导航 + 中央凸起 Logo */
		padding: calc(40rpx + env(safe-area-inset-top)) 32rpx calc(208rpx + env(safe-area-inset-bottom));
		display: flex;
		flex-direction: column;
		gap: 28rpx;
	}

	/* ── 通用卡片：对齐抽屉 .drawer-user-card（实心 #131C2E + 左上径向高光）───── */
	.acct-card {
		position: relative;
		box-sizing: border-box;
		padding: 32rpx;
		border: 1rpx solid var(--acct-card-line);
		border-radius: var(--acct-radius-card);
		background-color: var(--acct-card-bg);
		background-image: var(--acct-card-grad);
		color: var(--acct-panel-tx);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 8px 20px rgba(0, 0, 0, 0.45);
		overflow: hidden;
	}

	/* 顶部高光交给卡片的 inset 白边（与抽屉 user-card 一致），此处不再叠一条 */
	.acct-hero::before {
		display: none;
	}

	/* ── 会员卡头部 ─────────────────────────────────────── */
	.acct-person {
		display: flex;
		align-items: center;
		gap: 24rpx;
	}

	/* 头像：抽屉 .drawer-avatar 实测为香槟渐变实心圆，无描边 */
	.acct-avatar {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
		width: 104rpx;
		height: 104rpx;
		overflow: hidden;
		border: 0;
		border-radius: 50%;
		background: linear-gradient(135deg, #C6E8EF 0%, #5F829B 100%);
		color: #13243C;
	}

	.acct-avatar:active {
		opacity: 0.86;
	}

	.acct-avatar-img {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: 50%;
	}

	.acct-avatar-initial {
		color: #13243C;
		font-size: 40rpx;
		font-weight: 800;
		line-height: 1;
	}

	.acct-person-copy {
		flex: 1;
		min-width: 0;
	}

	.acct-name-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
		min-width: 0;
	}

	.acct-name {
		max-width: 340rpx;
		overflow: hidden;
		color: var(--acct-name-tx);
		font-size: 32rpx;
		font-weight: 700;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.acct-pill {
		flex: 0 0 auto;
		padding: 4rpx 14rpx;
		border: 1rpx solid rgba(134, 204, 218, 0.3);
		border-radius: 10rpx;
		background: var(--acct-gold-dim);
		color: var(--acct-gold);
		font-size: 20rpx;
		font-weight: 800;
		letter-spacing: 1rpx;
		line-height: 1.35;
	}

	.acct-sub-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-top: 8rpx;
	}

	.acct-sub {
		display: block;
		margin-top: 8rpx;
		color: var(--acct-sub-tx);
		font-size: 25rpx;
		font-weight: 850;
		line-height: 1.35;
	}

	.acct-sub-row .acct-sub {
		margin-top: 0;
	}

	.acct-copy {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
		width: 34rpx;
		height: 34rpx;
		border-radius: 8rpx;
		background: rgba(255, 255, 255, 0.06);
	}

	/* ── 游客态按钮组 ───────────────────────────────────── */
	.acct-guest-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20rpx;
		margin-top: 32rpx;
	}

	/* 按钮：尺寸/圆角/配色全部照抄抽屉 .drawer-wallet-btn（实测 36px 高、10px 圆角、13px/700） */
	.acct-btn-glass,
	.acct-btn-gold,
	.acct-btn-danger {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: 72rpx;
		border-radius: var(--acct-radius-btn);
		font-size: 26rpx;
		font-weight: 700;
		line-height: 1;
	}

	.acct-btn-glass {
		border: 1rpx solid var(--acct-btn-ghost-line);
		background: var(--acct-btn-ghost-bg);
		color: var(--acct-btn-ghost-tx);
	}

	.acct-btn-gold {
		border: 1rpx solid var(--acct-btn-gold-line);
		background: var(--acct-btn-gold-grad);
		color: var(--acct-btn-gold-tx);
		box-shadow: var(--acct-btn-gold-shadow);
	}

	.acct-btn-danger {
		border: 1rpx solid rgba(255, 107, 107, 0.32);
		background: rgba(255, 60, 60, 0.14);
		color: #FF6B6B;
	}

	.acct-btn-glass:active,
	.acct-btn-gold:active,
	.acct-btn-danger:active {
		opacity: 0.86;
	}

	/* ── 余额条 ─────────────────────────────────────────── */
	.acct-wallet {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20rpx;
		margin-top: 32rpx;
		padding-top: 28rpx;
		border-top: 1rpx solid rgba(255, 255, 255, 0.06);
	}

	.acct-balance {
		flex: 0 1 auto;
		min-width: 0;
		overflow: hidden;
	}

	.acct-balance-top {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.acct-balance-label {
		color: var(--acct-gray);
		font-size: 23rpx;
		line-height: 1.2;
	}

	.acct-balance-tools {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.acct-tool {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36rpx;
		height: 36rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.06);
	}

	.acct-tool.is-spinning {
		animation: acctSpin 0.8s linear infinite;
	}

	@keyframes acctSpin {
		from { transform: rotate(0deg); }
		to { transform: rotate(360deg); }
	}

	/* 余额：符号 + 整数 + 小数三段，字号都用 em，父级降档时三段一起缩 */
	.acct-balance-val {
		display: flex;
		align-items: baseline;
		margin-top: 6rpx;
		overflow: hidden;
		color: var(--acct-strong);
		font-size: 44rpx;
		font-weight: 800;
		letter-spacing: 0.2rpx;
		line-height: 1.15;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.acct-balance-cur {
		margin-right: 0.18em;
		color: #788D9C;
		font-size: 0.62em;
		font-weight: 700;
		letter-spacing: 0;
	}

	.acct-balance-int {
		color: var(--acct-strong);
		font-size: 1em;
		font-weight: 800;
		letter-spacing: 0.2rpx;
	}

	.acct-balance-dec {
		color: #8DAEC5;
		font-size: 0.78em;
		font-weight: 700;
		letter-spacing: 0;
	}

	.acct-balance-int.is-hidden {
		letter-spacing: 0.5rpx;
	}

	/* 带 MX$ 前缀后位数变多，长金额分两档降字号，避免被卡片宽度截断 */
	.acct-balance-val.is-long {
		font-size: 38rpx;
		letter-spacing: 0;
	}

	.acct-balance-val.is-xlong {
		font-size: 32rpx;
		letter-spacing: 0;
	}

	.acct-eye {
		position: relative;
		display: block;
		width: 26rpx;
		height: 16rpx;
		border: 2rpx solid var(--acct-gray);
		border-radius: 50%;
		box-sizing: border-box;
	}

	.acct-eye::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: 6rpx;
		height: 6rpx;
		border-radius: 50%;
		background: var(--acct-gray);
		transform: translate(-50%, -50%);
	}

	.acct-eye.is-hidden::before {
		content: '';
		position: absolute;
		left: -4rpx;
		top: 5rpx;
		width: 34rpx;
		height: 2rpx;
		border-radius: 999rpx;
		background: var(--acct-gray);
		transform: rotate(-35deg);
	}

	.acct-wallet-btns {
		display: flex;
		gap: 16rpx;
		flex: 0 0 auto;
	}

	.acct-btn-sm-gold,
	.acct-btn-sm-glass {
		box-sizing: border-box;
		padding: 0 26rpx;
		height: 64rpx;
		border-radius: 18rpx;
		font-size: 25rpx;
		font-weight: 700;
		line-height: 64rpx;
		white-space: nowrap;
	}

	.acct-btn-sm-gold {
		border: 1rpx solid var(--acct-btn-gold-line);
		background: var(--acct-btn-gold-grad);
		color: var(--acct-btn-gold-tx);
		box-shadow: var(--acct-btn-gold-shadow);
	}

	.acct-btn-sm-glass {
		border: 1rpx solid var(--acct-btn-ghost-line);
		background: var(--acct-btn-ghost-bg);
		color: var(--acct-btn-ghost-tx);
	}

	.acct-btn-sm-gold:active,
	.acct-btn-sm-glass:active {
		opacity: 0.86;
	}

	/* ── VIP 进度 ───────────────────────────────────────── */
	.acct-vip {
		margin-top: 28rpx;
		padding: 20rpx 24rpx;
		border-radius: 20rpx;
		background: rgba(0, 0, 0, 0.24);
	}

	.acct-vip-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin-bottom: 12rpx;
		color: var(--acct-gray);
		font-size: 22rpx;
		line-height: 1.2;
	}

	.acct-vip-num {
		flex: 0 0 auto;
	}

	.acct-vip-track {
		height: 10rpx;
		overflow: hidden;
		border-radius: 6rpx;
		background: rgba(255, 255, 255, 0.08);
	}

	.acct-vip-fill {
		height: 100%;
		border-radius: 6rpx;
		background: linear-gradient(90deg, #77A7CA, #B5E6EF);
	}

	/* ── 快捷入口 ───────────────────────────────────────── */
	.acct-quick-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 20rpx;
	}

	.acct-quick {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
		box-sizing: border-box;
		padding: 28rpx 14rpx;
		border: 1rpx solid var(--acct-menu-line);
		border-radius: var(--acct-radius-menu);
		background: var(--acct-menu-bg);
	}

	.acct-quick:active {
		background: var(--acct-hover);
	}

	/* 快捷入口图标：同样按抽屉的裸图标处理，只保留占位尺寸 */
	.acct-quick-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 72rpx;
		height: 72rpx;
		border-radius: 0;
		background: transparent;
		/* 抽屉 .drawer-menu-icon 实测 #8DAEC5（暖灰金），配 #B4D6DD 菜单文字 */
		color: var(--acct-ico);
	}

	.acct-quick-ico :deep(svg) {
		display: block;
		width: 36rpx;
		height: 36rpx;
		fill: currentColor;
	}

	.acct-quick-ico :deep(svg path) {
		fill: currentColor;
	}

	.acct-quick-name {
		display: block;
		max-width: 100%;
		color: var(--acct-label);
		font-size: 24rpx;
		font-weight: 500;
		line-height: 1.25;
		text-align: center;
		word-break: break-word;
	}

	/* ── 功能菜单 ───────────────────────────────────────── */
	.acct-section {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.acct-cap {
		display: block;
		padding-left: 8rpx;
		/* 抽屉 .drawer-section-title 实测 #6C7E8A */
		color: var(--acct-cap-tx);
		font-size: 22rpx;
		font-weight: 600;
		letter-spacing: 1.6rpx;
		line-height: 1.2;
		text-transform: uppercase;
	}

	/* 菜单卡：对齐抽屉 .drawer-menu-card（2.4% 白面 + 6% 白线 + 14px 圆角，无阴影） */
	.acct-menu {
		/* 横向内边距交给每行，分隔线才能整条通栏（对齐抽屉 .drawer-menu-row） */
		padding: 8rpx 0;
		border: 1rpx solid var(--acct-menu-line);
		border-radius: var(--acct-radius-menu);
		background: var(--acct-menu-bg);
		background-image: none;
		color: var(--acct-panel-tx);
		box-shadow: none;
	}

	/* 与抽屉 .drawer-menu-row 一致：每行之间 1px 白 4% 分隔线，最后一行不画 */
	.acct-row {
		display: flex;
		align-items: center;
		gap: 22rpx;
		padding: 22rpx 28rpx;
		border-bottom: 1px solid rgba(255, 255, 255, 0.04);
	}

	.acct-row.is-last {
		border-bottom: 0;
	}

	.acct-row:active {
		opacity: 0.72;
	}

	/* 行图标：抽屉里是裸 SVG（无底框、无描边），这里保持一致 */
	.acct-row-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
		box-sizing: border-box;
		width: 40rpx;
		height: 64rpx;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--acct-ico);
	}

	.acct-row-ico :deep(svg) {
		display: block;
		width: 36rpx;
		height: 36rpx;
	}

	.acct-row-label {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		/* 抽屉 .drawer-menu-label 实测 #B4D6DD */
		color: var(--acct-label);
		font-size: 28rpx;
		font-weight: 400;
		line-height: 1.3;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.acct-row-meta {
		flex: 0 0 auto;
		/* 抽屉里没有 meta，取抽屉"次要文字"色（.drawer-user-id 实测 #76828B） */
		color: var(--acct-sub-tx);
		font-size: 25rpx;
		line-height: 1.3;
	}

	.acct-chev {
		flex: 0 0 auto;
		/* 抽屉 .drawer-menu-arrow 实测 #5A656D */
		color: var(--acct-dim);
		font-size: 32rpx;
		line-height: 1;
	}

	/* ── 退出登录 / 版权 ────────────────────────────────── */
	.acct-logout {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 100%;
		height: 88rpx;
		margin-top: 4rpx;
		border: 1rpx solid var(--acct-btn-ghost-line);
		border-radius: var(--acct-radius-btn);
		background: var(--acct-btn-ghost-bg);
		color: var(--acct-btn-ghost-tx);
		font-size: 27rpx;
		font-weight: 600;
		line-height: 1;
	}

	.acct-logout:active {
		background: rgba(255, 255, 255, 0.08);
	}

	.acct-copyright {
		display: block;
		margin-top: 4rpx;
		color: var(--acct-muted);
		font-size: 20rpx;
		line-height: 1.5;
		text-align: center;
	}

	/* ── 底部磨砂弹层（语言 / 退出确认） ────────────────── */
	.acct-mask {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		background: rgba(0, 0, 0, 0.65);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}

	.acct-sheet {
		box-sizing: border-box;
		width: 100%;
		/* 贴底弹层不限宽：PC 手机框 iframe 的宽度就是屏幕宽度，限宽会露出两侧页面 */
		max-width: 100%;
		padding: 24rpx 40rpx calc(56rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid rgba(255, 255, 255, 0.16);
		border-radius: 44rpx 44rpx 0 0;
		background: rgba(34, 35, 40, 0.86);
		backdrop-filter: blur(28px);
		-webkit-backdrop-filter: blur(28px);
		animation: acctSheetUp 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@keyframes acctSheetUp {
		from {
			transform: translateY(100%);
		}
		to {
			transform: translateY(0);
		}
	}

	.acct-sheet-pill {
		width: 72rpx;
		height: 8rpx;
		margin: 0 auto 24rpx;
		border-radius: 4rpx;
		background: rgba(255, 255, 255, 0.22);
	}

	.acct-sheet-title {
		display: block;
		margin-bottom: 24rpx;
		color: var(--acct-white);
		font-size: 30rpx;
		font-weight: 700;
		line-height: 1.3;
		text-align: center;
	}

	.acct-confirm-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 16rpx;
	}

	.acct-confirm-desc {
		display: block;
		color: var(--acct-gray);
		font-size: 26rpx;
		line-height: 1.6;
		text-align: center;
	}

	.acct-confirm-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20rpx;
		margin-top: 36rpx;
	}

	/* 窄屏（iPhone SE 等 360/375px）：余额与按钮各收一档，避免贴边/顶字 */
	@media screen and (max-width: 380px) {
		.acct-wallet {
			gap: 16rpx;
		}

		.acct-balance-val {
			font-size: 38rpx;
		}

		.acct-btn-sm-gold,
		.acct-btn-sm-glass {
			padding: 0 20rpx;
			font-size: 24rpx;
		}
	}

	@media screen and (min-width: 768px) {
		.page-content {
			max-width: 520px;
			padding-left: 24px;
			padding-right: 24px;
		}
	}
</style>
