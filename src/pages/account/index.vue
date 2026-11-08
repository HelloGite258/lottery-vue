<template>
	<view class="account-page">
		<view class="page-bg"></view>

		<view class="account-shell">
		<scroll-view scroll-y class="content-scroll app-tab-transition-surface" :show-scrollbar="false">
			<view class="page-content">
				<view :class="['account-sheet', { 'is-guest': !isUserLoggedIn, 'is-member': isUserLoggedIn }]">
				<view class="profile-card">
					<view class="profile-settings-btn" @tap="goSettings">
						<text v-if="!isUserLoggedIn" class="guest-tune"></text>
						<uni-icons v-else type="settings-filled" size="22" color="#f6d98a"></uni-icons>
					</view>

					<view class="profile-top">
						<view class="avatar-wrap" @tap="goAvatarSelect">
							<image
								v-if="isUserLoggedIn && userAvatar"
								class="avatar-image"
								:src="userAvatar"
								mode="aspectFill"
								@error="handleAvatarError"
							></image>
							<view v-else class="avatar-placeholder">
								<text v-if="isUserLoggedIn">{{ avatarInitial }}</text>
								<text v-else class="guest-person"></text>
							</view>
							<view v-if="isUserLoggedIn" class="avatar-edit">
								<text></text>
							</view>
						</view>

						<view class="profile-copy">
							<view class="name-row">
								<text class="profile-name">{{ displayName }}</text>
								<text v-if="!isUserLoggedIn" class="guest-shield"></text>
								<text v-if="isUserLoggedIn" class="vip-chip" @tap.stop="goVipCenter">{{ $t('account.vip') }} {{ userVipLevel }}</text>
							</view>
							<view class="profile-id-row">
								<text class="profile-id">{{ userSubtitle }}</text>
								<view v-if="userIdText" class="profile-id-copy" @tap.stop="copyUserId">
									<uni-icons custom-prefix="iconfont" type="icon-copy" size="14" color="#f6d98a"></uni-icons>
								</view>
							</view>
						</view>
					</view>

					<template v-if="isUserLoggedIn">
						<view class="balance-panel">
							<view class="balance-head">
								<view class="balance-label-wrap">
									<text class="balance-wallet-ico"></text>
									<text class="balance-label">{{ $t('account.balance') }}</text>
								</view>
								<view class="balance-head-right">
									<view :class="['balance-refresh', { 'is-spinning': balanceRefreshing }]" @tap.stop="refreshUserInfo">
										<uni-icons type="refreshempty" size="20" color="#f6d98a"></uni-icons>
									</view>
									<button class="eye-btn" @tap="toggleBalance">
											<text :class="['eye-icon', { 'is-hidden': !balanceVisible }]"></text>
										</button>
									</view>
								</view>
							<text class="balance-value">{{ balanceText }}</text>
							<view class="wallet-actions">
								<button class="wallet-btn is-primary" @tap="handleWalletAction('deposit')">
									<text class="wallet-icon is-plus"></text>
									<text>{{ $t('drawer.user.deposit') }}</text>
								</button>
								<button class="wallet-btn is-secondary" @tap="handleWalletAction('withdraw')">
									<text class="wallet-icon is-minus"></text>
									<text>{{ $t('drawer.user.withdraw') }}</text>
								</button>
							</view>
						</view>
					</template>

					<template v-else>
						<button class="guest-auth-btn" @tap="goAuth('login')">
							<text>{{ $t('auth.login') }} / {{ $t('auth.register') }}</text>
							<text class="guest-auth-arrow"></text>
						</button>
					</template>
				</view>

				<view class="quick-grid">
					<view
						v-for="item in quickItems"
						:key="item.key"
						class="quick-item"
						@tap="handleMenuTap(item)"
					>
						<view :class="['quick-icon', 'is-' + item.tone]">
							<view class="quick-mark" v-html="renderQuickMark(item)"></view>
						</view>
						<text class="quick-label">{{ item.label }}</text>
					</view>
				</view>

<!--				<view class="records-card">-->
<!--					<view-->
<!--						v-for="item in recordItems"-->
<!--						:key="item.key"-->
<!--						class="record-item"-->
<!--						@tap="handleMenuTap(item)"-->
<!--					>-->
<!--						<text class="record-count">{{ item.count }}</text>-->
<!--						<text class="record-label">{{ item.label }}</text>-->
<!--					</view>-->
<!--				</view>-->

				<view class="menu-section">
					<view class="section-head">
						<text class="section-title">{{ $t('account.manage') }}</text>
					</view>
					<view class="menu-card">
						<view
							v-for="(item, index) in manageItems"
							:key="item.key"
							:class="['menu-row', { 'is-last': index === manageItems.length - 1 }]"
							@tap="handleMenuTap(item)"
						>
							<view :class="['row-icon', 'is-' + item.tone]">
								<uni-icons
									v-if="item.uniIcon"
									class="row-uni-icon"
									:type="item.uniIcon"
									size="16"
									color="currentColor"
								></uni-icons>
								<text v-else :class="['account-manage-icon', 'is-' + item.key]"></text>
							</view>
							<view class="row-copy">
								<text class="row-title">{{ item.label }}</text>
								<text v-if="item.desc" class="row-desc">{{ item.desc }}</text>
							</view>
							<text v-if="item.meta" class="row-meta">{{ item.meta }}</text>
							<text class="row-arrow"></text>
						</view>
					</view>
				</view>

			<button v-if="isUserLoggedIn" class="logout-btn" @tap="logoutModalVisible = true">
					{{ $t('account.logout') }}
				</button>
				</view>

				<text class="copyright">{{ $t('common.copyright') }}</text>
			</view>
		</scroll-view>
		</view>

		<app-tabbar v-if="!embedded" :items="navItems" current="account" />

		<!-- 退出登录确认弹窗 -->
		<view v-if="logoutModalVisible" class="modal-mask" @tap.stop="logoutModalVisible = false">
			<view class="logout-modal-box" @tap.stop>
				<view class="modal-icon">
					<uni-icons type="close-circle" size="38" color="#ff5252"></uni-icons>
				</view>
				<text class="modal-title">{{ $t('account.logout') }}</text>
				<text class="modal-desc">{{ $t('account.logoutConfirm') }}</text>
				<view class="modal-actions">
					<button class="modal-btn is-cancel" @tap="logoutModalVisible = false">{{ $t('common.cancel') }}</button>
					<button class="modal-btn is-confirm" @tap="confirmLogout">{{ $t('account.logout') }}</button>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { homeMock } from '@/mock/home.js'
	import { getAuthSession, isLoggedIn, clearAuthSession, formatUserBalance, hasSavedAccount } from '@/utils/auth-storage.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { navigateToLogin, showLoginRequiredConfirm } from '@/utils/auth-navigation.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { navigateAppTab } from '@/utils/tab-navigation.js'
	import { logoutUser } from '@/api/auth.js'
	import { ensureUserAvatarIndex, getUserAvatarPath } from '@/utils/user-avatar.js'
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'

	export default {
		name: 'AccountPage',
		components: {
			AppTabbar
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
				balanceRefreshing: false
			}
		},
		computed: {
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
				return String(this.userInfo.nickname || '').trim() || '--'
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
			balanceText() {
				if (!this.balanceVisible) return '****'
				return formatUserBalance(this.userInfo)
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
					{ key: 'coupons', mark: '<svg t="1779647667890" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="49406" width="200" height="200"><path d="M80 962c0 22.1 17.9 40 40 40h784c22.1 0 40-17.9 40-40V655.7c0-14-11.5-25.8-25.5-25.6-13.6 0.2-24.5 11.4-24.5 25V932c0 11-9 20-20 20H150c-11 0-20-9-20-20V565c0-13.8-11.2-25-25-25s-25 11.2-25 25v397z" fill="#c0895a" p-id="49407"></path><path d="M984 198H40c-22.1 0-40 17.9-40 40v292c0 22.1 17.9 40 40 40h125c13.8 0 25-11.2 25-25s-11.2-25-25-25H70c-11 0-20-9-20-20V268c0-11 9-20 20-20h904v252c0 11-9 20-20 20H849c-13.8 0-25 11.2-25 25v0.1c0 13.8 11.2 25 25 25l135-0.1c22.1 0 40-17.9 40-40V238c0-22.1-17.9-40-40-40z" fill="#c0895a" p-id="49408"></path><path d="M742.4 424.9L453.9 713.4l-145-145c-9.8-9.8-25.6-9.8-35.4 0s-9.8 25.6 0 35.4l162.6 162.6c9.8 9.8 25.6 9.8 35.4 0l306.2-306.2c9.8-9.8 9.8-25.6 0-35.4-9.7-9.7-25.5-9.7-35.3 0.1zM887 204C887 93.5 797.5 4 687 4c-75.3 0-140.9 41.6-175 103.2C477.9 45.6 412.3 4 337 4 226.5 4 137 93.5 137 204h50c0-40.1 15.6-77.7 43.9-106.1C259.2 69.6 296.9 54 337 54s77.7 15.6 106.1 43.9c28.3 28.3 43.9 66 43.9 106.1h50c0-40.1 15.6-77.7 43.9-106.1C609.3 69.6 647 54 687 54s77.7 15.6 106.1 43.9c28.3 28.3 43.9 66 43.9 106.1h50z" fill="#c0895a" p-id="49409"></path></svg>', tone: 'pink', label: this.$t('account.coupons'), url: '/redeem' },
					{ key: 'invite', mark: '<svg t="1779647623934" class="icon" viewBox="0 0 1072 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="48369" width="200" height="200"><path d="M605.915429 972.361143c-244.199619 0.536381-529.944381-2.681905-581.632-5.851429A27.014095 27.014095 0 0 1 0 939.641905a486.64381 486.64381 0 0 1 355.815619-468.748191 253.561905 253.561905 0 0 1-123.172571-217.283047A253.952 253.952 0 0 1 486.15619 0c139.800381 0 253.561905 113.810286 253.561905 253.610667a253.415619 253.415619 0 0 1-123.026285 217.234285 483.376762 483.376762 0 0 1 135.314285 61.342477 306.566095 306.566095 0 0 0-189.098666 283.257904c0 57.246476 15.701333 110.933333 43.056761 156.867048v0.048762z m264.143238-358.692572A202.703238 202.703238 0 0 1 1072.761905 816.37181c0 28.184381-5.315048 54.613333-15.847619 79.091809a203.190857 203.190857 0 0 1-108.007619 107.812571 198.753524 198.753524 0 0 1-78.848 15.84762 202.703238 202.703238 0 0 1-187.245715-123.660191 197.583238 197.583238 0 0 1-15.847619-79.091809 202.459429 202.459429 0 0 1 203.093334-202.752z m115.858285 230.790096a27.209143 27.209143 0 0 0 20.187429-8.484572 28.281905 28.281905 0 0 0 8.289524-20.48 27.501714 27.501714 0 0 0-8.289524-20.23619 27.501714 27.501714 0 0 0-20.187429-8.289524h-86.406095v-86.406095a27.89181 27.89181 0 0 0-8.533333-20.382476 27.89181 27.89181 0 0 0-20.431238-8.582096 27.111619 27.111619 0 0 0-20.187429 8.484572 28.281905 28.281905 0 0 0-8.289524 20.48v86.406095h-86.357333a27.209143 27.209143 0 0 0-20.284952 8.289524 27.501714 27.501714 0 0 0-8.240762 20.23619c0 7.94819 2.681905 14.726095 8.289524 20.382476a27.111619 27.111619 0 0 0 20.23619 8.582096h86.308571v85.918476c0 7.94819 2.779429 14.823619 8.338286 20.48a27.111619 27.111619 0 0 0 20.187429 8.484571 27.794286 27.794286 0 0 0 20.48-8.484571 27.89181 27.89181 0 0 0 8.484571-20.382476v-86.016h86.406095z" fill="#93662F" p-id="48370"></path></svg>', tone: 'purple', label: this.$t('drawer.items.inviteFriends'), url: '/agent', noAuth: true }
				]
			},
			recordItems() {
				return [
					{ key: 'today-bets', count: '0', label: this.$t('account.todayBets') },
					{ key: 'pending', count: '0', label: this.$t('account.pending') },
					{ key: 'coupons', count: '0', label: this.$t('account.coupons') }
				]
			},
			manageItems() {
				return [
					{ key: 'profile', mark: 'P', uniIcon: 'person', tone: 'green', label: this.$t('drawer.items.profile'), desc: this.$t('account.profileDesc'), url: '/profile' },
					{ key: 'security', mark: 'S', uniIcon: 'locked', tone: 'blue', label: this.$t('drawer.items.security'), desc: this.$t('account.securityDesc'), url: '/security' },
					{ key: 'payments', mark: '$', tone: 'gold', label: this.$t('drawer.items.paymentMethods'), desc: this.$t('account.paymentDesc') },
					// { key: 'notifications', mark: 'N', tone: 'pink', label: this.$t('drawer.items.notifications'), desc: this.$t('account.notifyDesc') }
				]
			},
		},
		onLoad() {
			this.refreshAuthSession()
		},
		onShow() {
			this.refreshAuthSession()
			if (isLoggedIn(getAuthSession())) {
				this.refreshUserInfo()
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
		methods: {
			refreshAccountPage() {
				this.refreshAuthSession()
				if (isLoggedIn(getAuthSession())) {
					this.refreshUserInfo()
				}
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
						navigateToWithProgress({ url: '/recharge' })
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
			// VIP 徽章 → 活动页的 VIP 分页
			goVipCenter() {
				navigateAppTab('promotions', 'account', 'tab=1')
			},
			goSettings() {
				this.guardLogin(() => {
					navigateToWithProgress({ url: '/settings' })
				})
			},
			handleMenuTap(item) {
				if (item.key === 'invite') {
					if (!this.isUserLoggedIn) {
						showLoginRequiredConfirm({
							mode: 'login',
							content: this.$t('inviteGate.content')
						})
						return
					}
					if (this.embedded) {
						this.$emit('switch-tab', 'agent')
						return
					}
					navigateAppTab('agent')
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

	.account-page {
		position: relative;
		height: 100%;
		min-height: 0;
		color: var(--th-tx-strong);
		background: #0a0a0a url('/static/beijn/wede.jpg') center bottom / cover no-repeat;
		overflow: hidden;
	}

	/* 根节点同时挂着 .mobile-tab-surface（display:block），flex 不能写在根上。
	   内层列把滚动区高度定死，scroll-view 才能用原生惯性，而不是被 height:100% 算成一块滑不动的内容。 */
	.account-shell {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		background-color: #0a0a0a;
		background-image: url('/static/beijn/wede.jpg');
		background-repeat: no-repeat;
		background-position: center bottom;
		background-size: cover;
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
		max-width: 1180px;
		margin: 0 auto;
		/* 底部留白需盖过固定导航（112rpx）+ 中央凸起 Logo（44rpx）+ 呼吸空间，否则版权行被遮挡 */
		padding: calc(32rpx + env(safe-area-inset-top)) 28rpx calc(208rpx + env(safe-area-inset-bottom));
	}

	.profile-card {
		position: relative;
		box-sizing: border-box;
		padding: 28rpx 24rpx 24rpx;
		border-style: solid;
		border-width: 28rpx;
		border-color: transparent;
		border-radius: 0;
		border-image: url('/static/beijn/wode.webp') 24 fill / 28rpx / 0 stretch;
		background: #0a0a0a;
		background-clip: padding-box;
		box-shadow: none;
		overflow: visible;
	}

	.account-sheet.is-guest {
		box-sizing: border-box;
		padding: 0;
		overflow: visible;
		border: 0;
		border-image: none;
		background: transparent;
	}

	.account-sheet.is-guest .profile-card {
		padding: 56rpx 44rpx 48rpx;
		overflow: hidden;
		border-style: none !important;
		border-width: 0 !important;
		border-image: none !important;
		border-radius: 28rpx;
		background-color: transparent !important;
		background-image: url('/static/beijn/weidenglu.webp') !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
		background-clip: border-box !important;
		box-shadow: none !important;
		backdrop-filter: none !important;
	}

	.account-sheet.is-guest .profile-name {
		color: #f6d98a !important;
		font-size: 34rpx;
	}

	.account-sheet.is-guest .profile-id {
		color: rgba(246, 217, 138, 0.78) !important;
		font-size: 24rpx;
		font-weight: 600;
	}

	.account-sheet.is-guest .profile-top {
		gap: 28rpx;
		padding-right: 56rpx;
	}

	.account-sheet.is-guest .profile-id-row {
		margin-top: 14rpx;
	}

	.account-sheet.is-guest .avatar-wrap {
		width: 96rpx;
		height: 96rpx;
		padding: 0;
		border: 2rpx solid rgba(212, 175, 55, 0.95);
		background: radial-gradient(circle at 50% 42%, rgba(72, 56, 22, 0.55), rgba(8, 8, 8, 0.92));
		box-shadow: 0 0 16rpx rgba(212, 175, 55, 0.28);
	}

	.account-sheet.is-guest .avatar-placeholder {
		width: 100%;
		height: 100%;
		background: transparent;
		color: #f6d98a;
	}

	.guest-person {
		position: relative;
		display: block;
		width: 40rpx;
		height: 40rpx;
		color: #f6d98a;
	}

	.guest-person::before {
		content: '';
		position: absolute;
		left: 50%;
		top: 0;
		width: 16rpx;
		height: 16rpx;
		border: 2rpx solid currentColor;
		border-radius: 50%;
		box-sizing: border-box;
		transform: translateX(-50%);
	}

	.guest-person::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 0;
		width: 30rpx;
		height: 16rpx;
		border: 2rpx solid currentColor;
		border-bottom: 0;
		border-radius: 16rpx 16rpx 0 0;
		box-sizing: border-box;
		transform: translateX(-50%);
	}

	.guest-shield {
		position: relative;
		flex-shrink: 0;
		width: 22rpx;
		height: 26rpx;
		margin-left: 2rpx;
		border: 2rpx solid #f6d98a;
		border-radius: 4rpx 4rpx 12rpx 12rpx;
		box-sizing: border-box;
	}

	.guest-shield::after {
		content: '';
		position: absolute;
		left: 5rpx;
		top: 6rpx;
		width: 8rpx;
		height: 5rpx;
		border-left: 2rpx solid #f6d98a;
		border-bottom: 2rpx solid #f6d98a;
		transform: rotate(-45deg);
	}

	.guest-tune {
		position: relative;
		display: block;
		width: 30rpx;
		height: 22rpx;
		background:
			linear-gradient(#f6d98a, #f6d98a) left 2rpx / 100% 2rpx no-repeat,
			linear-gradient(#f6d98a, #f6d98a) left 10rpx / 100% 2rpx no-repeat,
			linear-gradient(#f6d98a, #f6d98a) left 18rpx / 100% 2rpx no-repeat;
	}

	.guest-tune::before,
	.guest-tune::after {
		content: '';
		position: absolute;
		width: 8rpx;
		height: 8rpx;
		border: 2rpx solid #f6d98a;
		border-radius: 50%;
		background: #0a0a0a;
		box-sizing: border-box;
	}

	.guest-tune::before {
		left: 16rpx;
		top: -1rpx;
	}

	.guest-tune::after {
		left: 4rpx;
		top: 15rpx;
	}

	.guest-auth-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		width: 86%;
		height: 84rpx;
		margin: 56rpx auto 4rpx;
		border-radius: 999rpx;
		background: linear-gradient(180deg, #f8e7b0 0%, #e2c36a 46%, #c9962e 100%);
		color: #1a1408;
		font-size: 28rpx;
		font-weight: 800;
		line-height: 1;
	}

	.guest-auth-arrow {
		width: 12rpx;
		height: 12rpx;
		margin-left: 4rpx;
		border-top: 3rpx solid #1a1408;
		border-right: 3rpx solid #1a1408;
		transform: rotate(45deg);
	}

	.profile-settings-btn {
		position: absolute;
		top: 22rpx;
		right: 22rpx;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48rpx;
		height: 48rpx;
		border-radius: 50%;
		background: transparent;
	}

	.account-sheet.is-guest .profile-settings-btn {
		top: 40rpx;
		right: 36rpx;
	}

	.profile-card::after {
		display: none;
	}

	.profile-top {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 22rpx;
	}

	.avatar-wrap,
	.avatar-image,
	.avatar-placeholder {
		width: 112rpx;
		height: 112rpx;
		border-radius: 50%;
	}

	.avatar-wrap {
		position: relative;
		flex-shrink: 0;
		padding: 5rpx;
		background: linear-gradient(135deg, #f6d98a, rgba(212, 175, 55, 0.35));
	}

	.avatar-wrap:active {
		transform: scale(0.98);
	}

	.avatar-image,
	.avatar-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		background: linear-gradient(135deg, var(--th-dk-0e273a), var(--th-dk-103f33));
		overflow: hidden;
	}

	.avatar-placeholder {
		color: var(--th-tx-strong);
		font-size: 44rpx;
		font-weight: 900;
	}

	.avatar-edit {
		position: absolute;
		right: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36rpx;
		height: 36rpx;
		border: 3rpx solid var(--th-dk-0b1826);
		border-radius: 50%;
		background: #f6d98a;
	}

	.avatar-edit text {
		position: relative;
		display: block;
		width: 16rpx;
		height: 16rpx;
	}

	.avatar-edit text::before,
	.avatar-edit text::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		border-radius: 999rpx;
		background: #1a1408;
		transform: translate(-50%, -50%);
	}

	.avatar-edit text::before {
		width: 16rpx;
		height: 3rpx;
	}

	.avatar-edit text::after {
		width: 3rpx;
		height: 16rpx;
	}

	.profile-copy {
		flex: 1;
		min-width: 0;
	}

	.name-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
	}

	.profile-name {
		display: block;
		max-width: 320rpx;
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.2;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.profile-id-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		min-width: 0;
		margin-top: 10rpx;
	}

	.profile-id {
		display: block;
		color: rgba(var(--th-tx-rgb), 0.84);
		font-size: 25rpx;
		font-weight: 850;
		line-height: 1.2;
	}

	.profile-id-copy {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36rpx;
		height: 36rpx;
		border-radius: 8rpx;
		background: rgba(212, 175, 55, 0.16);
	}

	.vip-chip {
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

	.balance-panel {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		margin-top: 28rpx;
		padding: 28rpx 24rpx;
		overflow: visible;
		border-style: solid !important;
		border-width: 16rpx 22rpx !important;
		border-color: transparent !important;
		border-radius: 0 !important;
		border-image-source: url('/static/beijn/biankuang2.webp') !important;
		border-image-slice: 8 fill !important;
		border-image-width: 16rpx 22rpx !important;
		border-image-outset: 0 !important;
		border-image-repeat: stretch !important;
		background-color: #0a0a0a !important;
		background-image: none !important;
		background-clip: padding-box !important;
	}

	.balance-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
	}

	.balance-head-right {
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.balance-refresh {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.balance-refresh.is-spinning {
		animation: iconSpin 0.8s linear infinite;
	}

	@keyframes iconSpin {
		from { transform: rotate(0deg); }
		to { transform: rotate(360deg); }
	}

	.balance-label {
		color: rgba(var(--th-tx-rgb), 0.58);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1;
	}

	.balance-value {
		display: block;
		margin-top: 12rpx;
		color: var(--th-tx-strong);
		font-size: 48rpx;
		font-weight: 900;
		line-height: 1.08;
	}

	.eye-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 52rpx;
		height: 52rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.eye-icon {
		position: relative;
		display: block;
		width: 28rpx;
		height: 18rpx;
		border: 3rpx solid #f6d98a;
		border-radius: 50%;
	}

	.eye-icon::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: 8rpx;
		height: 8rpx;
		border-radius: 50%;
		background: #f6d98a;
		transform: translate(-50%, -50%);
	}

	.eye-icon.is-hidden::before {
		content: '';
		position: absolute;
		left: -6rpx;
		top: 7rpx;
		width: 40rpx;
		height: 3rpx;
		border-radius: 999rpx;
		background: #f6d98a;
		transform: rotate(-35deg);
	}

	.wallet-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20rpx;
		width: 100%;
		margin-top: 22rpx;
	}

	.wallet-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		width: 100%;
		height: 76rpx;
		margin: 0;
		border-radius: 18rpx;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1;
	}

	.wallet-btn.is-primary,
	.wallet-btn.is-secondary {
		box-sizing: border-box;
		padding: 0 12rpx;
		overflow: visible !important;
		border-style: solid !important;
		border-width: 12rpx 16rpx !important;
		border-color: transparent !important;
		border-radius: 0 !important;
		border-image-source: url('/static/beijn/biankuang2.webp') !important;
		border-image-slice: 8 fill !important;
		border-image-width: 12rpx 16rpx !important;
		border-image-outset: 0 !important;
		border-image-repeat: stretch !important;
		background-color: transparent !important;
		background-image: none !important;
		background-clip: padding-box !important;
		box-shadow: none !important;
		color: #f6d98a !important;
	}

	.wallet-btn::after {
		border: none;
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

	.quick-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16rpx;
		margin-top: 22rpx;
	}

	.quick-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		box-sizing: border-box;
		height: 196rpx;
		overflow: visible;
		border-style: solid;
		border-width: 16rpx;
		border-color: transparent;
		border-radius: 0;
		border-image: url('/static/beijn/youxi.webp') 20 fill / 16rpx / 0 stretch;
		background-color: #0a0a0a !important;
		background-image: none !important;
		background-clip: padding-box !important;
		backdrop-filter: none !important;
	}

	.quick-icon,
	.row-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		border-radius: 18rpx;
		font-weight: 900;
		line-height: 1;
	}

	.quick-icon {
		width: 64rpx;
		height: 64rpx;
		border-radius: 50%;
		font-size: 24rpx;
	}

	.quick-mark {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		line-height: 0;
		color: inherit;
	}

	.quick-mark :deep(svg) {
		display: block;
		width: 26px;
		height: 26px;
		fill: currentColor;
	}

	.quick-mark :deep(svg path) {
		fill: currentColor;
	}

	.quick-label {
		display: block;
		max-width: 100%;
		padding: 0 6rpx;
		color: #f6d98a;
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.25;
		text-align: center;
		white-space: normal;
		word-break: break-word;
	}

	.records-card {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		margin-top: 22rpx;
		padding: 20rpx 0;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 20rpx;
		background: rgba(var(--th-panel-rgb), 0.9);
	}

	.record-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-height: 92rpx;
		border-right: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}

	.record-item:last-child {
		border-right: 0;
	}

	.record-count {
		color: var(--th-tx-strong);
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1;
	}

	.record-label {
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 21rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.menu-section {
		margin-top: 28rpx;
	}

	.section-head {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 18rpx;
		margin-bottom: 14rpx;
	}

	.section-head::before,
	.section-head::after {
		content: '';
		width: 10rpx;
		height: 10rpx;
		background: #d4af37;
		transform: rotate(45deg);
	}

	.section-title {
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1;
	}

	.menu-card {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
		border: 0;
		border-radius: 0;
		background: transparent;
		overflow: visible;
	}

	.menu-row {
		position: relative;
		display: flex;
		align-items: center;
		box-sizing: border-box;
		min-height: 112rpx;
		padding: 12rpx 16rpx;
		border: 0;
		border-radius: 0;
		background: transparent;
	}

	.menu-row:active {
		opacity: 0.86;
	}

	.quick-item:active {
		opacity: 0.86;
	}

	.menu-row.is-last {
		border-bottom: 0;
	}

	.row-icon {
		width: 64rpx;
		height: 64rpx;
		font-size: 24rpx;
	}

	.menu-row .row-icon {
		position: absolute;
		left: -45rpx;
		top: 50%;
		width: 40rpx;
		height: 40rpx;
		margin: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
		transform: translate(-50%, -50%);
		color: #f6d98a;
	}

	.menu-row .row-icon::after {
		display: none;
	}

	.menu-row .row-icon.is-green,
	.menu-row .row-icon.is-blue,
	.menu-row .row-icon.is-gold {
		background: transparent;
		color: #f6d98a;
	}

	.account-manage-icon {
		position: relative;
		z-index: 1;
		display: block;
		width: 34rpx;
		height: 34rpx;
	}

	.row-uni-icon,
	.row-uni-icon :deep(.uni-icons) {
		font-weight: normal !important;
	}

	.account-manage-icon.is-profile::before {
		content: '';
		position: absolute;
		left: 50%;
		top: 3rpx;
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
		background: currentColor;
		transform: translateX(-50%);
	}

	.account-manage-icon.is-profile::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 4rpx;
		width: 26rpx;
		height: 15rpx;
		border-radius: 15rpx 15rpx 8rpx 8rpx;
		background: currentColor;
		transform: translateX(-50%);
	}

	.account-manage-icon.is-payments::before {
		content: '';
		position: absolute;
		left: 1rpx;
		top: 6rpx;
		width: 32rpx;
		height: 23rpx;
		border-radius: 7rpx;
		border: 3rpx solid currentColor;
		box-sizing: border-box;
	}

	.account-manage-icon.is-payments::after {
		content: '';
		position: absolute;
		left: 7rpx;
		top: 14rpx;
		width: 20rpx;
		height: 3rpx;
		border-radius: 999rpx;
		background: currentColor;
		box-shadow: 0 8rpx 0 -1rpx currentColor;
	}

	.is-green {
		background: rgba(var(--th-accent-rgb), 0.16);
		color: var(--th-accent-2);
	}

	.is-blue {
		background: rgba(var(--th-blue-rgb), 0.16);
		color: #8ec5ff;
	}

	.is-gold {
		background: rgba(var(--th-amber-rgb), 0.18);
		color: #ffd56a;
	}

	.is-cyan {
		background: rgba(var(--th-cyan-rgb), 0.16);
		color: #67e8f9;
	}

	.is-pink {
		background: rgba(194, 24, 91, 0.12);
		color: #ff8ab5;
	}

	.is-purple {
		background: rgba(124, 77, 204, 0.14);
		color: #c4b5fd;
	}

	.quick-item .quick-icon,
	.quick-item .quick-icon.is-green,
	.quick-item .quick-icon.is-blue,
	.quick-item .quick-icon.is-gold,
	.quick-item .quick-icon.is-cyan,
	.quick-item .quick-icon.is-pink,
	.quick-item .quick-icon.is-purple {
		background: none !important;
		background-color: transparent !important;
		box-shadow: none !important;
		border-radius: 0 !important;
		color: #f6d98a !important;
	}

	.menu-row .row-icon,
	.menu-row .row-icon.is-green,
	.menu-row .row-icon.is-blue,
	.menu-row .row-icon.is-gold,
	.menu-row .row-icon.is-cyan,
	.menu-row .row-icon.is-pink,
	.menu-row .row-icon.is-purple {
		background: none !important;
		background-color: transparent !important;
		box-shadow: none !important;
		border-radius: 0 !important;
		color: #f6d98a !important;
	}

	.row-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 7rpx;
		min-width: 0;
	}

	.row-title {
		color: #f6d98a;
		font-size: 28rpx;
		line-height: 1.15;
	}

	.row-desc {
		color: #d4b56a;
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.row-meta {
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.48);
		font-size: 22rpx;
		font-weight: 800;
	}

	.row-arrow {
		display: none;
	}

	.logout-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 96rpx;
		margin-top: 28rpx;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: #ffffff;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9);
	}

	.logout-btn::after {
		border: none;
	}

	.account-sheet.is-member .profile-name,
	.account-sheet.is-member .profile-id {
		color: #f6d98a !important;
	}

	.account-sheet.is-member .profile-card {
		padding: 8rpx 4rpx 0;
		border-style: none;
		border-width: 0;
		border-image: none;
		background: transparent;
		box-shadow: none;
		backdrop-filter: none;
	}

	.account-sheet.is-member .balance-panel {
		margin-top: 28rpx;
		padding: 28rpx 28rpx 24rpx;
		overflow: hidden;
		border-style: solid !important;
		border-width: 1rpx !important;
		border-color: rgba(212, 175, 55, 0.55) !important;
		border-radius: 28rpx !important;
		border-image: none !important;
		background-color: #0c0c0c !important;
		background-image: url('/static/beijn/yue.webp') !important;
		background-repeat: no-repeat !important;
		background-position: right center !important;
		background-size: cover !important;
		background-clip: border-box !important;
	}

	.account-sheet.is-member .balance-label-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
	}

	.account-sheet.is-member .balance-wallet-ico {
		position: relative;
		width: 28rpx;
		height: 22rpx;
		border: 2rpx solid #f6d98a;
		border-radius: 6rpx;
		box-sizing: border-box;
	}

	.account-sheet.is-member .balance-wallet-ico::before {
		content: '';
		position: absolute;
		top: -7rpx;
		right: 4rpx;
		width: 12rpx;
		height: 8rpx;
		border: 2rpx solid #f6d98a;
		border-bottom: 0;
		border-radius: 4rpx 4rpx 0 0;
	}

	.account-sheet.is-member .balance-label {
		color: #f6d98a;
		font-size: 26rpx;
	}

	.account-sheet.is-member .balance-value {
		max-width: 68%;
		margin-top: 18rpx;
		color: #f6d98a;
		font-size: 56rpx;
		letter-spacing: 0.5rpx;
	}

	.account-sheet.is-member .balance-refresh,
	.account-sheet.is-member .eye-btn {
		background: transparent;
	}

	.account-sheet.is-member .wallet-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		width: 100%;
		margin-top: 36rpx;
		gap: 22rpx;
	}

	.account-sheet.is-member .wallet-btn.is-primary,
	.account-sheet.is-member .wallet-btn.is-secondary {
		width: 100% !important;
		height: 84rpx;
		border-style: solid !important;
		border-width: 1rpx !important;
		border-radius: 999rpx !important;
		border-image: none !important;
		box-shadow: none !important;
	}

	.account-sheet.is-member .wallet-btn.is-primary {
		border-color: #f6d98a !important;
		background: linear-gradient(180deg, #f8e7b0 0%, #e2c36a 42%, #c9962e 100%) !important;
		color: #1a1408 !important;
	}

	.account-sheet.is-member .wallet-btn.is-secondary {
		border-color: rgba(212, 175, 55, 0.75) !important;
		background: rgba(10, 10, 10, 0.55) !important;
		color: #f6d98a !important;
	}

	.account-sheet.is-member .wallet-icon {
		background: transparent;
	}

	.account-sheet.is-member .quick-grid,
	.account-sheet.is-guest .quick-grid {
		gap: 18rpx;
		margin-top: 28rpx;
	}

	.account-sheet.is-member .quick-item,
	.account-sheet.is-guest .quick-item {
		height: 176rpx;
		border-style: solid;
		border-width: 1rpx;
		border-color: rgba(212, 175, 55, 0.5);
		border-radius: 22rpx;
		border-image: none;
		background: rgba(14, 12, 8, 0.9) !important;
	}

	.account-sheet.is-member .quick-label,
	.account-sheet.is-guest .quick-label {
		color: #f3efe4;
		font-size: 24rpx;
	}

	.account-sheet.is-member .section-head,
	.account-sheet.is-guest .section-head {
		margin: 8rpx 0 18rpx;
	}

	.account-sheet.is-member .section-head::before,
	.account-sheet.is-member .section-head::after,
	.account-sheet.is-guest .section-head::before,
	.account-sheet.is-guest .section-head::after {
		width: 88rpx;
		height: 2rpx;
		background: linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.9));
		transform: none;
	}

	.account-sheet.is-member .section-head::after,
	.account-sheet.is-guest .section-head::after {
		background: linear-gradient(90deg, rgba(212, 175, 55, 0.9), transparent);
	}

	.account-sheet.is-member .menu-card {
		gap: 18rpx;
		overflow: visible;
		border: 0;
		border-radius: 0;
		background: transparent;
	}

	.account-sheet.is-member .menu-row {
		min-height: 132rpx;
		padding: 22rpx 48rpx 22rpx 28rpx;
		border-style: none !important;
		border-width: 0 !important;
		border-image: none !important;
		border-radius: 0;
		background-color: transparent !important;
		background-image: url('/static/beijn/zhanghu.webp') !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
	}

	.account-sheet.is-member .menu-row.is-last {
		border-bottom-width: 0;
	}

	.account-sheet.is-member .menu-row .row-icon {
		position: static;
		left: auto;
		top: auto;
		width: 52rpx;
		height: 52rpx;
		margin-right: 18rpx;
		transform: none;
	}

	.account-sheet.is-member .row-title {
		color: #f4efe2;
		font-size: 30rpx;
		font-weight: 800;
	}

	.account-sheet.is-member .row-desc {
		color: rgba(246, 217, 138, 0.72);
	}

	.account-sheet.is-member .row-arrow {
		display: block;
		width: 14rpx;
		height: 14rpx;
		margin-left: 12rpx;
		border-top: 3rpx solid #f6d98a;
		border-right: 3rpx solid #f6d98a;
		transform: rotate(45deg);
	}

	.account-sheet.is-member .logout-btn {
		width: 280rpx;
		height: 76rpx;
		margin: 36rpx auto 0;
		border: 1rpx solid rgba(212, 175, 55, 0.7);
		border-radius: 999rpx;
		background: rgba(12, 12, 12, 0.8);
		color: #f6d98a;
		font-size: 28rpx;
		text-shadow: none;
	}

	.copyright {
		display: block;
		margin-top: 28rpx;
		color: #f6d98a !important;
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1.5;
		text-align: center;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9);
	}

	@media screen and (min-width: 99999px) {
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}

		.quick-grid {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}

	/* 退出登录弹窗 */
	.modal-mask {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		background: rgba(0, 0, 0, 0.6);
		backdrop-filter: blur(6px);
	}

	.logout-modal-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		padding: 40rpx 36rpx calc(48rpx + env(safe-area-inset-bottom));
		overflow: visible;
		border-style: solid;
		border-width: 24rpx 36rpx;
		border-color: transparent;
		border-radius: 0;
		border-image: url('/static/beijn/tanchuang.webp') 12 fill / 24rpx 36rpx / 0 stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
		box-shadow: none;
		animation: modalSlideUp 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.modal-icon {
		margin-bottom: 20rpx;
	}

	.modal-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.modal-desc {
		margin-top: 14rpx;
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 26rpx;
		font-weight: 500;
		text-align: center;
		line-height: 1.6;
	}

	.modal-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18rpx;
		width: 100%;
		margin-top: 40rpx;
	}

	.modal-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
		border-radius: 16rpx;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1;
	}

	.modal-btn.is-cancel {
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.07);
		color: rgba(var(--th-ink-rgb), 0.72);
	}

	.modal-btn.is-confirm {
		border: 1rpx solid rgba(255, 60, 60, 0.32);
		background: rgba(255, 40, 40, 0.14);
		color: #ff5252;
	}

	@keyframes modalSlideUp {
		from {
			transform: translateY(100%);
			opacity: 0.6;
		}
		to {
			transform: translateY(0);
			opacity: 1;
		}
	}

</style>
