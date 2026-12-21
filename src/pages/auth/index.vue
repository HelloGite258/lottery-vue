<template>
	<view class="auth-page">
		<view class="auth-backdrop"></view>
		<auth-modal
			v-if="!leaving"
			:visible="true"
			page-layout
			show-close
			:mode="mode"
			:close-on-mask="false"
			@update:mode="mode = $event"
			@login="handleLogin"
			@register="handleRegister"
			@close="goBack"
		/>
		<global-loading />
	</view>
</template>

<script>
	import { loginUser, registerUser } from '@/api/auth.js'
	import AuthModal from '@/components/auth-modal/auth-modal.vue'
	import GlobalLoading from '@/components/global-loading/global-loading.vue'
	import { getAuthSession, isLoggedIn, saveAuthSession } from '@/utils/auth-storage.js'
	import { clearAuthReturnUrl, isPcViewport, navigateToLogin, takeAuthReturnUrl } from '@/utils/auth-navigation.js'
	import { clearInviteRegistrationParams } from '@/utils/invite-referral.js'
	import { saveAuthCredentials } from '@/utils/saved-auth-credentials.js'
	import { markFirstDepositPopupAfterAuth } from '@/utils/first-deposit-popup.js'
	import { reLaunchWithProgress, navigateBackWithProgress } from '@/utils/route-progress.js'
	import { saveAppActiveTab } from '@/utils/tab-navigation.js'
	import { withRegisteredPhone } from '@/utils/auth-submit.js'

	export default {
		name: 'AuthPage',
		components: {
			AuthModal,
			GlobalLoading
		},
		data() {
			return {
				mode: 'login',
				resumeAfterAuth: false,
				leaving: false
			}
		},
		created() {
			this.enterAuth((this.$route && this.$route.query) || {})
		},
		onLoad(query) {
			this.enterAuth(query || {})
		},
		methods: {
			enterAuth(query) {
				if (this._authEntered) return
				this._authEntered = true
				const mode = query && query.mode === 'register' ? 'register' : 'login'
				this.resumeAfterAuth = !!(query && String(query.resume) === '1')
				if (!this.resumeAfterAuth) clearAuthReturnUrl()
				if (isLoggedIn(getAuthSession())) {
					this.leaving = true
					this.finishAuth(0)
					return
				}
				if (isPcViewport()) {
					navigateToLogin({ mode })
					return
				}
				if (mode === 'register') {
					this.mode = 'register'
				}
			},
			handleLogin(payload) {
				loginUser(payload).then((result) => {
					saveAuthSession(result)
					markFirstDepositPopupAfterAuth()
					uni.showToast({
						title: this.$t('auth.loginSuccess'),
						icon: 'success'
					})
					this.$emit('login', result)
					this.finishAuth()
				}).catch((error) => {
					uni.showToast({
						title: error && error.message ? error.message : this.$t('auth.loginFailed'),
						icon: 'none'
					})
				})
			},
			handleRegister(payload) {
				registerUser(payload).then((result) => {
					clearInviteRegistrationParams()
					saveAuthCredentials({
						account: payload.user_name || payload.phone
					})
					saveAuthSession(withRegisteredPhone(result, payload.phone))
					markFirstDepositPopupAfterAuth()
					uni.showToast({
						title: this.$t('auth.registerSuccess'),
						icon: 'success'
					})
					this.$emit('register', result)
					this.finishAuth()
				}).catch((error) => {
					uni.showToast({
						title: error && error.message ? error.message : this.$t('auth.registerFailed'),
						icon: 'none'
					})
				})
			},
			finishAuth(delay = 450) {
				// 从需要登录的页面进来时退回该页。关闭或普通登录仍回首页。
				// 只用 uni 页面栈，不用浏览器 history.back，避免 H5 退到站外。
				setTimeout(() => {
					const back = this.resumeAfterAuth ? takeAuthReturnUrl() : ''
					if (!this.resumeAfterAuth) clearAuthReturnUrl()
					if (back) {
						const tab = String(back).match(/[?&]tab=([a-z]+)/)
						if (tab) saveAppActiveTab(tab[1])
						const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
						if (pages && pages.length > 1) {
							navigateBackWithProgress({ fallbackUrl: back })
							return
						}
						reLaunchWithProgress({ url: back })
						return
					}
					saveAppActiveTab('home')
					reLaunchWithProgress({ url: '/home' })
				}, delay)
			},
			goBack() {
				clearAuthReturnUrl()
				this.resumeAfterAuth = false
				// 仅关闭按钮：优先退回上一页，栈空或异常时回首页（绝不裸调 history.back）
				navigateBackWithProgress({ fallbackUrl: '/home' })
			}
		}
	}
</script>

<style>
	page {
		width: 100%;
		height: auto;
		min-height: 100%;
		overflow: visible;
		background: var(--th-bg);
	}

	.auth-page {
		position: relative;
		width: 100%;
		height: auto;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		overflow: visible;
		background: transparent;
	}

	.auth-page::before {
		content: '';
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: var(--real-vh, 100lvh);
		/* login.html body 同款深色光影（实际值由 theme.css !important 提供） */
		background-color: #18191C;
		pointer-events: none;
	}

	.auth-page .auth-layer {
		position: relative !important;
		inset: auto;
		z-index: 1;
		/* login.html：sheet 贴底，不再整页居中 */
		align-items: flex-end;
		justify-content: center;
		box-sizing: border-box;
		height: auto !important;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		padding: 0;
		overflow: hidden !important;
	}

	.auth-page .auth-dialog {
		width: 100%;
		height: calc(var(--real-vh, 100lvh) * 0.88) !important;
		max-height: calc(var(--real-vh, 100lvh) * 0.88) !important;
		overflow-x: hidden !important;
		overflow-y: hidden !important;
		-webkit-overflow-scrolling: touch;
	}

	/* 定高卡片内部滚动容器：内容超高（注册态）时在卡内滚动，卡片本身不撑破 88vh */
	.auth-page .auth-dialog-body {
		max-height: none !important;
		overflow-x: hidden !important;
		overflow-y: auto !important;
	}

	.auth-backdrop {
		position: absolute;
		inset: 0;
		background: none;
		pointer-events: none;
	}
</style>
