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
	/* 位置统一放在卡片内部（正偏移）。外层缩略图普遍带 overflow:hidden，
	   负偏移会把星星裁掉；深色圆底保证在亮色游戏封面上也能看清。 */
	.game-fav {
		position: absolute;
		top: 8rpx;
		right: 8rpx;
		z-index: 3;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 52rpx;
		height: 52rpx;
		border: 1rpx solid rgba(246, 217, 138, 0.42);
		border-radius: 50%;
		background: rgba(4, 14, 8, 0.78);
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.55);
		transition: transform 150ms ease, background 150ms ease;
	}

	.game-fav:active {
		transform: scale(0.9);
		background: rgba(4, 14, 8, 0.94);
	}

	.game-fav-icon {
		width: 30rpx;
		height: 30rpx;
		display: block;
		filter: drop-shadow(0 1rpx 2rpx rgba(0, 0, 0, 0.7));
	}
</style>
