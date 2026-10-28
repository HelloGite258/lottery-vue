<template>
	<view class="game-fav" @tap.stop="toggle">
		<svg v-if="active" viewBox="0 0 24 24" class="game-fav-icon" aria-hidden="true">
			<path fill="#ffe14a" d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"/>
		</svg>
		<svg v-else viewBox="0 0 24 24" class="game-fav-icon" aria-hidden="true">
			<path fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"/>
		</svg>
	</view>
</template>

<script>
	const STORAGE_KEY = 'gameFavoriteIds'

	export default {
		name: 'GameFavBtn',
		props: {
			gameKey: {
				type: String,
				default: ''
			}
		},
		data() {
			return {
				active: false
			}
		},
		watch: {
			gameKey: {
				immediate: true,
				handler() {
					this.active = this.read().indexOf(this.gameKey) !== -1
				}
			}
		},
		methods: {
			read() {
				try {
					const list = uni.getStorageSync(STORAGE_KEY)
					return Array.isArray(list) ? list.map((item) => String(item)) : []
				} catch (error) {
					return []
				}
			},
			toggle() {
				if (!this.gameKey) return
				const list = this.read().filter((id) => id !== this.gameKey)
				this.active = !this.active
				if (this.active) list.push(this.gameKey)
				try {
					uni.setStorageSync(STORAGE_KEY, list)
				} catch (error) {}
			}
		}
	}
</script>

<style scoped>
	.game-fav {
		position: absolute;
		top: 8rpx;
		right: 8rpx;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
		background: transparent;
	}

	.game-fav-icon {
		width: 28rpx;
		height: 28rpx;
		display: block;
	}
</style>
