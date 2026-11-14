<template>
	<auth-modal
		:visible="visible"
		:mode="mode"
		show-close
		@update:mode="mode = $event"
		@close="close"
		@browse="close"
		@login="handleLogin"
		@register="handleRegister"
	/>
</template>

<script>
	import AuthModal from '@/components/auth-modal/auth-modal.vue'
	import { APP_AUTH_SHEET_EVENT, registerAuthSheetHost, unregisterAuthSheetHost } from '@/utils/auth-navigation.js'
	import { submitAuthLogin, submitAuthRegister } from '@/utils/auth-submit.js'
	import { APP_EVENTS } from '@/utils/app-events.js'

	/**
	 * 登录/注册“就地底部弹出”宿主。
	 * 挂在 Main 壳层里：首页/代理/开奖/活动/我的 点登录时不再跳 /auth 整页，
	 * 直接在当前页盖一层 login.html 同款磨砂 sheet，从底部滑上来。
	 */
	export default {
		name: 'AuthSheetHost',
		components: { AuthModal },
		data() {
			return {
				visible: false,
				mode: 'login'
			}
		},
		mounted() {
			if (typeof uni !== 'undefined' && typeof uni.$on === 'function') {
				uni.$on(APP_AUTH_SHEET_EVENT, this.open)
			}
			registerAuthSheetHost()
		},
		beforeDestroy() {
			this.teardown()
		},
		beforeUnmount() {
			this.teardown()
		},
		methods: {
			teardown() {
				if (typeof uni !== 'undefined' && typeof uni.$off === 'function') {
					uni.$off(APP_AUTH_SHEET_EVENT, this.open)
				}
				unregisterAuthSheetHost()
			},
			open(payload) {
				const mode = payload && payload.mode === 'register' ? 'register' : 'login'
				this.mode = mode
				this.visible = true
			},
			close() {
				this.visible = false
				// 供「必须登录才能用」的整页（充值/提现）决定：用户放弃登录后要不要退出该页
				this.$emit('dismiss')
			},
			handleLogin(payload) {
				submitAuthLogin(payload).then(() => {
					this.afterAuth()
				}).catch(() => {})
			},
			handleRegister(payload) {
				submitAuthRegister(payload).then(() => {
					this.afterAuth()
				}).catch(() => {})
			},
			afterAuth() {
				// 关掉弹层、留在当前页；广播登录态变化让首页/我的等刷新余额与头像
				setTimeout(() => {
					this.visible = false
					if (typeof uni !== 'undefined' && typeof uni.$emit === 'function') {
						uni.$emit(APP_EVENTS.AUTH_CHANGED)
					}
				}, 420)
			}
		}
	}
</script>
