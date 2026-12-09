<template>
	<view :class="['game-fav', { 'is-active': active, 'is-bursting': bursting }]" @tap.stop="toggle">
		<!-- 点收藏时的扩散圈：key 变化才会重播，所以用 burstSeq 当 key -->
		<view v-if="bursting" :key="burstSeq" class="game-fav-burst"></view>
		<svg v-if="active" viewBox="0 0 24 24" class="game-fav-icon" aria-hidden="true">
			<path fill="#C4DFE4" d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"/>
		</svg>
		<svg v-else viewBox="0 0 24 24" class="game-fav-icon" aria-hidden="true">
			<path fill="none" stroke="#D3E7EB" stroke-width="1.8" stroke-linejoin="round" d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"/>
		</svg>
	</view>
</template>

<script>
	import { normalizeGameMeta } from '@/utils/game-meta.js'
	import { isFavoriteGame, toggleFavoriteGame, FAVORITE_CHANGED_EVENT } from '@/utils/game-favorites.js'

	const BURST_MS = 460

	/**
	 * 游戏封面上的收藏星标。
	 * 首页(移动端 lobby)、「全部游戏」(slot-games)、收藏页共用这一份样式与动效，
	 * 三处几何完全一致（46rpx 直径 + 10rpx 内边距），页面里不要写 :deep(.game-fav) 覆盖。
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
	/* 直径 46rpx、内边距 10rpx：首页 / 全部游戏 / 收藏页三处共用同一套几何。
	   首页 4 列卡封面约 85px 宽，星标会盖住右上角一点画面 —— 这是刻意的，
	   小一号反而让圆内那颗星小得看不清、像没对齐。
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

	/* 按下只变底色，不做 scale：星标是绝对定位的小圆点，一缩放就会被看成"位置动了" */
	.game-fav:active {
		background: rgba(0, 0, 0, 0.72);
	}

	.game-fav.is-active {
		background: rgba(0, 0, 0, 0.66);
	}

	/* 图标按圆圈直径的比例走（61% × 46rpx ≈ 28rpx）：改直径时这里不用跟着改 */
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

	/* 扩散圈：必须让它在任何内核下都「不占流」。
	   原来只写 inset: 0，旧内核（X5 等）不认 inset → 退化成普通元素参与 flex 排版，
	   把图标往旁边挤，表现就是「点过收藏的那张卡星标位置偏了」。
	   这里显式写 left/top/width/height，另加 flex: none 兜底。 */
	.game-fav-burst {
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		width: 100%;
		height: 100%;
		flex: none;
		border-radius: 50%;
		border: 2rpx solid rgba(196, 223, 228, 0.62);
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
