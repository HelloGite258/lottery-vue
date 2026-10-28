<template>
	<view
		v-if="visible"
		class="route-progress"
		:style="{ width: percent + '%' }"
	></view>
</template>

<script>
	import { subscribeRouteProgress } from '@/utils/route-progress.js'

	export default {
		name: 'RouteProgress',
		data() {
			return {
				visible: false,
				percent: 0,
				unsubscribe: null
			}
		},
		mounted() {
			this.unsubscribe = subscribeRouteProgress((state) => {
				this.visible = !!state.visible
				this.percent = Number(state.percent || 0)
			})
		},
		beforeDestroy() {
			if (this.unsubscribe) this.unsubscribe()
		},
		beforeUnmount() {
			if (this.unsubscribe) this.unsubscribe()
		}
	}
</script>

<style scoped>
	.route-progress {
		position: fixed;
		left: 0;
		top: 0;
		z-index: 99999;
		height: 6rpx;
		border-radius: 0 999rpx 999rpx 0;
		background: linear-gradient(90deg, var(--th-accent), #42f586);
		box-shadow: 0 0 18rpx rgba(var(--th-accent-rgb), 0.45);
		transition: width 220ms ease, opacity 180ms ease;
		pointer-events: none;
	}
</style>
