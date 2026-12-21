<template>
	<view v-if="visible" class="rs-layer">
		<view class="rs-mask" @tap="close"></view>
		<view class="rs-sheet">
			<recharge-page sheet-mode @close="close" />
		</view>
	</view>
</template>

<script>
	import RechargePage from '@/pages/recharge/index.vue'
	import { APP_RECHARGE_SHEET_EVENT, registerRechargeSheetHost, unregisterRechargeSheetHost } from '@/utils/recharge-sheet.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { openLoginPage } from '@/utils/auth-navigation.js'

	/**
	 * 充值「就地底部弹出」宿主。
	 * 挂在 Main 壳层里：首页 / 我的 / 游戏内 / 活动页点「充值」不再跳 /recharge 整页，
	 * 直接在当前页面上滑出一层充值面板，背后页面照常可见。
	 *
	 * 层级取 900：高于活动详情弹层(300)与首充弹窗(900 同级)，低于登录层(1000)——
	 * 这样既不会被活动弹窗压住，充值面板开着时唤起登录层也不会被压在下面点不到。
	 */
	export default {
		name: 'RechargeSheetHost',
		components: { RechargePage },
		data() {
			return {
				visible: false
			}
		},
		watch: {
			// 面板里点「余额记录」等会跳到别的路由，Main 不重建，必须在这里主动收起
			$route() {
				if (this.visible) this.visible = false
			}
		},
		mounted() {
			if (typeof uni !== 'undefined' && typeof uni.$on === 'function') {
				uni.$on(APP_RECHARGE_SHEET_EVENT, this.open)
			}
			registerRechargeSheetHost()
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
					uni.$off(APP_RECHARGE_SHEET_EVENT, this.open)
				}
				unregisterRechargeSheetHost()
			},
			open() {
				// 未登录先弹登录/注册：充值面板必须登录才有内容，叠两层反而挡住登录层
				if (!isLoggedIn(getAuthSession())) {
					openLoginPage()
					return
				}
				this.visible = true
			},
			close() {
				this.visible = false
			}
		}
	}
</script>

<style>
	.rs-layer {
		position: fixed;
		inset: 0;
		/* 900：和首充活动弹窗同档，高于活动详情弹层(300)、低于登录层(1000)。
		   原来取 110 是错的——活动弹窗点「充值」时，充值面板从底部滑上来
		   却被 300 的活动层压在下面，只露出标题栏，内容全被插图盖住。 */
		z-index: 900;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}

	.rs-mask {
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.62);
		animation: rsFade 220ms ease both;
	}

	.rs-sheet {
		position: relative;
		width: 100%;
		max-width: 100%;
		max-height: 88vh;
		display: flex;
		flex-direction: column;
		border-radius: 22px 22px 0 0;
		background: #151414;
		box-shadow: 0 -18px 48px rgba(0, 0, 0, 0.6);
		/* 注意：不能用 fill-mode both —— 终态 transform 会一直留着，
		   把面板里 position:fixed 的支付弹层变成相对面板定位（被裁在面板里） */
		animation: rsUp 300ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes rsUp {
		from {
			transform: translateY(100%);
		}
		to {
			transform: translateY(0);
		}
	}

	@keyframes rsFade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
</style>
