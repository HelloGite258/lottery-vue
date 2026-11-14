<template>
	<view :class="['game-fav', { 'is-active': active, 'is-bursting': bursting }]" @tap.stop="toggle">
		<!-- 点收藏时的金色扩散圈：key 变化才会重播，所以用 burstSeq 当 key -->
		<view v-if="bursting" :key="burstSeq" class="game-fav-burst"></view>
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
	const BURST_MS = 460

	/**
	 * 游戏封面上的收藏星标。
	 * 首页(移动端 lobby)与「全部游戏」(slot-games)共用这一份样式与动效，
	 * 页面里不要再写 :deep(.game-fav) 覆盖几何 —— 一改就会两边不一致。
	 */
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
				active: false,
				bursting: false,
				burstSeq: 0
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
		beforeUnmount() {
			if (this._burstTimer) clearTimeout(this._burstTimer)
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
				this.playBurst()
			},
			playBurst() {
				this.burstSeq += 1
				this.bursting = true
				if (this._burstTimer) clearTimeout(this._burstTimer)
				this._burstTimer = setTimeout(() => {
					this.bursting = false
					this._burstTimer = null
				}, BURST_MS)
			}
		}
	}
</script>

<style scoped>
	/* 几何按「全部游戏」页的参考稿定：半透明圆底、无描边、不抢封面主体。
	   不加 backdrop-filter：首页一屏三四十个图块各背一层合成层，iOS 上会黑块。 */
	.game-fav {
		position: absolute;
		top: 10rpx;
		right: 10rpx;
		z-index: 3;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 46rpx;
		height: 46rpx;
		border: 0;
		border-color: transparent;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.56);
		box-shadow: none;
		transition: transform 160ms ease, background-color 160ms ease;
	}

	.game-fav:active {
		transform: scale(0.84);
		background: rgba(0, 0, 0, 0.72);
	}

	.game-fav.is-active {
		background: rgba(0, 0, 0, 0.66);
	}

	.game-fav-icon {
		width: 28rpx;
		height: 28rpx;
		display: block;
		filter: drop-shadow(0 1rpx 2rpx rgba(0, 0, 0, 0.7));
		transform: scale(1);
		transform-origin: 50% 50%;
	}

	/* 星标本身弹一下：放大回弹 + 金色光晕，收藏/取消都播 */
	.game-fav.is-bursting .game-fav-icon {
		animation: game-fav-pop 460ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.game-fav.is-bursting.is-active .game-fav-icon {
		filter: drop-shadow(0 0 6rpx rgba(255, 225, 74, 0.85)) drop-shadow(0 1rpx 2rpx rgba(0, 0, 0, 0.7));
	}

	/* 金色扩散圈：从圆底边缘往外扩一圈再消失 */
	.game-fav-burst {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 46rpx;
		height: 46rpx;
		margin-left: -23rpx;
		margin-top: -23rpx;
		border-radius: 50%;
		border: 2rpx solid rgba(255, 225, 74, 0.9);
		opacity: 0;
		pointer-events: none;
		animation: game-fav-ring 460ms ease-out forwards;
	}

	@keyframes game-fav-pop {
		0% { transform: scale(1); }
		38% { transform: scale(1.34); }
		70% { transform: scale(0.94); }
		100% { transform: scale(1); }
	}

	@keyframes game-fav-ring {
		0% { transform: scale(0.72); opacity: 0.95; }
		60% { opacity: 0.42; }
		100% { transform: scale(2.05); opacity: 0; }
	}
</style>
