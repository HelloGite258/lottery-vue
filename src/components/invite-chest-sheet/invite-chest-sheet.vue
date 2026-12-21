<template>
	<!-- v-if 挂载 = 每次打开都重新拉一遍邀请配置，关掉即卸载，页面栈不动 -->
	<invite-chest-active-detail
		v-if="visible"
		:title="title"
		@close="close"
	/>
</template>

<script>
	import InviteChestActiveDetail from '@/pages/activity/detail/InviteChestActiveDetail.vue'
	import {
		APP_INVITE_CHEST_SHEET_EVENT,
		registerInviteChestSheetHost,
		unregisterInviteChestSheetHost
	} from '@/utils/invite-chest-sheet.js'

	/**
	 * 邀请宝箱「就地底部弹出」宿主。
	 *
	 * 挂在 Main 壳层里：首页横幅、侧边抽屉推广位、活动列表、活动切换器
	 * 全部只发事件，当前页面上直接滑出宝箱面板（左上角「✕」关闭），
	 * 不再跳 /activity/invite-chest 路由页（左上角「<」返回）。
	 */
	export default {
		name: 'InviteChestSheetHost',
		components: { InviteChestActiveDetail },
		data() {
			return {
				visible: false,
				title: ''
			}
		},
		watch: {
			// 面板里若触发路由跳转，Main 不重建，必须在这里主动收起
			$route() {
				if (this.visible) this.visible = false
			}
		},
		mounted() {
			if (typeof uni !== 'undefined' && typeof uni.$on === 'function') {
				uni.$on(APP_INVITE_CHEST_SHEET_EVENT, this.open)
			}
			registerInviteChestSheetHost()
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
					uni.$off(APP_INVITE_CHEST_SHEET_EVENT, this.open)
				}
				unregisterInviteChestSheetHost()
			},
			open(payload) {
				const next = payload && payload.title != null ? String(payload.title) : ''
				this.title = next
				// 同一个 key 重新打开要重建组件，否则 created 不会重跑、配置不会刷新
				this.visible = false
				this.$nextTick(() => {
					this.visible = true
				})
			},
			close() {
				this.visible = false
			}
		}
	}
</script>
