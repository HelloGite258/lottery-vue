<template>
	<view class="auth-page" :style="authPageStyle">
		<view class="auth-backdrop"></view>
		<auth-modal
			v-if="!leaving"
			:visible="true"
			page-layout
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

	export default {
		name: 'AuthPage',
		components: {
			AuthModal,
			GlobalLoading
		},
		data() {
			return {
				mode: 'login',
				keyboardInset: 0,
				resumeAfterAuth: false,
				leaving: false
			}
		},
		computed: {
			authPageStyle() {
				const style = {}
				if (this.keyboardInset > 0) style.paddingBottom = this.keyboardInset + 'px'
				return style
			}
		},
		created() {
			this.enterAuth((this.$route && this.$route.query) || {})
		},
		onLoad(query) {
			this.enterAuth(query || {})
		},
		onUnload() {
			this.unbindKeyboard()
		},
		beforeDestroy() {
			this.unbindKeyboard()
		},
		beforeUnmount() {
			this.unbindKeyboard()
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
				this.bindKeyboard()
			},
			bindKeyboard() {
				if (typeof window === 'undefined' || typeof document === 'undefined') return
				this._onViewport = () => {
					const vv = window.visualViewport
					const inset = vv
						? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
						: 0
					const open = inset > 80
					this.keyboardInset = open ? inset : 0
					document.documentElement.classList.toggle('auth-kb-scroll', open)
				}
				this._onFocusIn = (event) => {
					const target = event.target
					if (!target || typeof target.closest !== 'function' || !target.closest('.auth-dialog')) return
					setTimeout(() => {
						if (typeof target.scrollIntoView === 'function') {
							target.scrollIntoView({ block: 'center', inline: 'nearest' })
						}
					}, 280)
				}
				this._onViewport()
				window.addEventListener('resize', this._onViewport)
				if (window.visualViewport) {
					window.visualViewport.addEventListener('resize', this._onViewport)
					window.visualViewport.addEventListener('scroll', this._onViewport)
				}
				document.addEventListener('focusin', this._onFocusIn)
			},
			unbindKeyboard() {
				if (typeof document !== 'undefined') {
					document.documentElement.classList.remove('auth-kb-scroll')
				}
				if (typeof window === 'undefined') return
				if (this._onViewport) {
					window.removeEventListener('resize', this._onViewport)
					if (window.visualViewport) {
						window.visualViewport.removeEventListener('resize', this._onViewport)
						window.visualViewport.removeEventListener('scroll', this._onViewport)
					}
				}
				if (this._onFocusIn && typeof document !== 'undefined') {
					document.removeEventListener('focusin', this._onFocusIn)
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
					saveAuthSession(result)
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
		min-height: 100dvh;
		overflow: visible;
		background: transparent;
	}

	.auth-page::before {
		content: '';
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100vh;
		height: 100lvh;
		background-color: #0A0A0A;
		background-image: url('/static/beijn/loginbeijin2.jpg');
		background-position: center center;
		background-size: 100% 100%;
		background-repeat: no-repeat;
		pointer-events: none;
	}

	.auth-page .auth-layer {
		position: relative !important;
		inset: auto;
		z-index: 1;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: auto !important;
		min-height: 100vh;
		min-height: 100dvh;
		padding-top: calc(env(safe-area-inset-top) + 24px);
		padding-right: 15%;
		padding-bottom: calc(env(safe-area-inset-bottom) + 24px);
		padding-left: 15%;
		overflow: visible !important;
	}

	.auth-page .auth-dialog {
		display: flex;
		flex-direction: column;
		flex: 0 0 auto;
		width: 100%;
		height: auto !important;
		max-height: none !important;
		overflow: visible !important;
	}

	.auth-page .auth-dialog-body {
		max-height: none !important;
		overflow: visible !important;
	}

	.auth-backdrop {
		position: absolute;
		inset: 0;
		background: none;
		pointer-events: none;
	}
</style>
