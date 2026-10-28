<template>
	<view class="preview-page">
		<home-register-bonus-popup
			v-if="activityReady && activity"
			:reward-amount="rewardAmount"
			@close="closePreview"
		/>
	</view>
</template>

<script>
	import HomeRegisterBonusPopup from '@/pages/index/components/HomeRegisterBonusPopup.vue'
	import { loadHomeActivities } from '@/utils/home-activities.js'
	import { parseRegisterBonusParams } from '@/utils/pc-register-bonus-params.js'

	export default {
		components: { HomeRegisterBonusPopup },
		data() {
			return {
				activityReady: false,
				activity: null,
				rewardAmount: 18.8
			}
		},
		onLoad() {
			loadHomeActivities()
				.then((list) => {
					this.activity = (Array.isArray(list) ? list : []).find((item) => Number(item && item.id) === 12) || null
					const params = parseRegisterBonusParams(this.activity && this.activity.params)
					if (params && params.rewardAmount > 0) this.rewardAmount = params.rewardAmount
				})
				.catch(() => {
					this.activity = null
				})
				.finally(() => {
					this.activityReady = true
				})
		},
		methods: {
			closePreview() {
				uni.navigateBack({
					fail: () => uni.reLaunch({ url: '/home' })
				})
			}
		}
	}
</script>

<style scoped>
	.preview-page { min-height: 100vh; background: #07100d; }
</style>
