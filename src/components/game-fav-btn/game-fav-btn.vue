<template>
	<view :class="['game-fav', { 'is-active': active, 'is-bursting': bursting, 'is-small': small }]" @tap.stop="toggle">
		<!-- 点收藏时的扩散圈：key 变化才会重播，所以用 burstSeq 当 key -->
		<view v-if="bursting" :key="burstSeq" class="game-fav-burst"></view>
		<svg v-if="active" viewBox="0 0 24 24" class="game-fav-icon" aria-hidden="true">
			<path fill="#E9DFCC" d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"/>
		</svg>
		<svg v-else viewBox="0 0 24 24" class="game-fav-icon" aria-hidden="true">
			<path fill="none" stroke="#F0E9DC" stroke-width="1.8" stroke-linejoin="round" d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"/>
		</svg>
	</view>
</template>

<script>
	import { normalizeGameMeta } from '@/utils/game-meta.js'
	import { isFavoriteGame, toggleFavoriteGame, FAVORITE_CHANGED_EVENT } from '@/utils/game-favorites.js'

	const BURST_MS = 460

	/**
	 * 游戏封面上的收藏星标。
	 * 首页(移动端 lobby)与「全部游戏」(slot-games)共用这一份样式与动效，
	 * 页面里不要再写 :deep(.game-fav) 覆盖几何 —— 一改就会两边不一致。
	 * 首页一张卡只有「全部游戏」的 3/4 宽，那边传 small 用小一号，不要另写覆盖。
	 *
	 * 数据落在 game-favorites.js（本地缓存，存完整快照，收藏面板要靠它渲染封面 + 再开局）。
	 * 传 game 整卡最好；只有 id 时退回 gameKey。
	 */
	export default {
		name: 'GameFavBtn',
		props: {
			game: {
				type: Object,
				default: null
			},
			gameKey: {
				type: String,
				default: ''
			},
			// 小一号（38rpx）：首页 4 列卡的封面只有 85px 宽，46rpx 会压住画面
			small: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				active: false,
				bursting: false,
				burstSeq: 0
			}
		},
		computed: {
			// 统一成快照：首页卡没有 gameCode，要从 raw.game_code 里取
			meta() {
				if (this.game) return normalizeGameMeta(this.game)
				const key = String(this.gameKey || '').trim()
				return key ? { gameCode: key, title: '', imageUrl: '', url: '', raw: {} } : null
			},
			code() {
				return this.meta ? this.meta.gameCode : ''
			}
		},
		watch: {
			code: {
				immediate: true,
				handler() {
					this.sync()
				}
			}
		},
		created() {
			// 收藏面板里取消收藏时，主网格上同一游戏的星标要跟着灭
			this._onFavoriteChanged = () => this.sync()
			try {
				uni.$on(FAVORITE_CHANGED_EVENT, this._onFavoriteChanged)
			} catch (error) {}
		},
		beforeUnmount() {
			if (this._burstTimer) clearTimeout(this._burstTimer)
			try {
				uni.$off(FAVORITE_CHANGED_EVENT, this._onFavoriteChanged)
			} catch (error) {}
		},
		methods: {
			sync() {
				this.active = this.code ? isFavoriteGame(this.code) : false
			},
			toggle() {
				if (!this.meta) return
				const result = toggleFavoriteGame(this.meta)
				if (!result.changed) return
				this.active = result.active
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
		/* 直径由 CSS 定：默认 46rpx，「全部游戏」用；首页 4 列小卡用 is-small */
		width: 46rpx;
		height: 46rpx;
		border: 0;
		border-color: transparent;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.56);
		box-shadow: none;
		transition: transform 160ms ease, background-color 160ms ease;
	}

	/* 首页大厅卡：封面约 85px 宽，46rpx 会盖住右上角画面，收成 38rpx 并贴紧边角 */
	.game-fav.is-small {
		top: 8rpx;
		right: 8rpx;
		width: 38rpx;
		height: 38rpx;
	}

	.game-fav:active {
		transform: scale(0.84);
		background: rgba(0, 0, 0, 0.72);
	}

	.game-fav.is-active {
		background: rgba(0, 0, 0, 0.66);
	}

	/* 图标按圆圈直径的比例走（61% ≈ 46rpx 时的 28rpx），换 size 不用再改这里 */
	.game-fav-icon {
		width: 61%;
		height: 61%;
		display: block;
		filter: drop-shadow(0 1rpx 2rpx rgba(0, 0, 0, 0.7));
		transform: scale(1);
		transform-origin: 50% 50%;
	}

	/* 星标本身弹一下：放大回弹，收藏/取消都播（只动形变，不发光） */
	.game-fav.is-bursting .game-fav-icon {
		animation: game-fav-pop 460ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	/* 金色扩散圈：从圆底边缘往外扩一圈再消失（inset:0 直接等于直径，不用再算负 margin） */
	.game-fav-burst {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		border: 2rpx solid rgba(233, 223, 204, 0.62);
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
