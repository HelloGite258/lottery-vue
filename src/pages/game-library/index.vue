<!--
	我的游戏库 —— 历史记录 / 收藏，两个独立界面共用一个页面骨架。

	入口:
	  · 侧边抽屉「Detalle」区的两个并排入口（左历史 / 右收藏）
	  · 「全部游戏」页头部右上角的时钟 / 星星两个钮

	数据全部来自本地缓存（game-history.js / game-favorites.js），不发请求、不上报。
	query.tab = history | favorite 决定进来落在哪个页签；页签切换只改本地状态，不压路由。
-->
<template>
	<view class="gl-page">
		<!-- ① 顶栏 -->
		<view class="gl-header">
			<view class="gl-back" @tap="goBack">
				<!-- 与充值页 .rc-circle 同款：细描边 + 上下渐变 + 内高光，箭头用香槟金（#E5CFA4） -->
				<svg class="gl-back-ico" viewBox="0 0 24 24" aria-hidden="true">
					<polyline points="15 18 9 12 15 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></polyline>
				</svg>
			</view>
			<text class="gl-title">{{ $t('home.lobby.gameLibrary') }}</text>
			<view
				v-if="tab === 'history' && historyGames.length"
				class="gl-clear"
				@tap="askClearHistory"
			>
				<text>{{ $t('home.lobby.clear') }}</text>
			</view>
		</view>

		<!-- ② 两个页签：左右并排，数量跟在后面 -->
		<view class="gl-tabs">
			<view :class="['gl-tab', { 'is-on': tab === 'history' }]" @tap="setTab('history')">
				<svg class="gl-tab-ico" viewBox="0 0 24 24" aria-hidden="true">
					<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 7.2v5.1l3.2 1.9M3.7 8.6A9 9 0 1 1 3 13.4M3 4.2v4.6h4.6"/>
				</svg>
				<text class="gl-tab-label">{{ $t('home.lobby.history') }}</text>
				<text class="gl-tab-count">{{ historyGames.length }}</text>
			</view>
			<view :class="['gl-tab', { 'is-on': tab === 'favorite' }]" @tap="setTab('favorite')">
				<svg class="gl-tab-ico" viewBox="0 0 24 24" aria-hidden="true">
					<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"/>
				</svg>
				<text class="gl-tab-label">{{ $t('home.lobby.favorites') }}</text>
				<text class="gl-tab-count">{{ favoriteGames.length }}</text>
			</view>
		</view>

		<!-- ③ 列表 -->
		<scroll-view scroll-y class="gl-scroll" :show-scrollbar="false">
			<view v-if="!currentGames.length" class="gl-empty">
				<view class="gl-empty-ico">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<circle cx="12" cy="12" r="9"></circle>
						<polyline points="12 7 12 12 15 15"></polyline>
					</svg>
				</view>
				<text class="gl-empty-text">{{ emptyText }}</text>
				<view class="gl-empty-btn" @tap="goAllGames">
					<text>{{ $t('home.lobby.allGames') }}</text>
				</view>
			</view>

			<view v-else class="gl-grid">
				<view v-for="card in currentGames" :key="card.key" class="gl-card" @tap="launch(card)">
					<view class="gl-thumb">
						<image
							v-if="card.imageUrl"
							class="gl-cover"
							:src="card.imageUrl"
							mode="aspectFill"
						></image>
						<text v-else class="gl-cover-fallback">{{ card.title }}</text>
						<game-fav-btn :game="card" />
						<text v-if="tab === 'history' && timeText(card)" class="gl-time">{{ timeText(card) }}</text>
					</view>
					<text class="gl-name">{{ card.title }}</text>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { getPlayedGames, clearPlayedGames, HISTORY_CHANGED_EVENT } from '@/utils/game-history.js'
	import { getFavoriteGames, FAVORITE_CHANGED_EVENT } from '@/utils/game-favorites.js'
	import { launchLobbyGame } from '@/utils/lobby-game-launch.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import GameFavBtn from '@/components/game-fav-btn/game-fav-btn.vue'

	export default {
		components: {
			GameFavBtn
		},
		data() {
			return {
				// 'history' | 'favorite'
				tab: 'history',
				historyGames: [],
				favoriteGames: []
			}
		},
		computed: {
			currentGames() {
				return this.tab === 'favorite' ? this.favoriteGames : this.historyGames
			},
			emptyText() {
				return this.tab === 'favorite'
					? this.$t('home.lobby.favoritesEmpty')
					: this.$t('home.lobby.historyEmpty')
			}
		},
		created() {
			this.applyRouteQuery((this.$route && this.$route.query) || {})
			this.refresh()
			// 收藏页里点星标取消收藏、或从本页进游戏回到历史，列表都要跟着变
			this._onLocalChanged = () => this.refresh()
			try {
				uni.$on(HISTORY_CHANGED_EVENT, this._onLocalChanged)
				uni.$on(FAVORITE_CHANGED_EVENT, this._onLocalChanged)
			} catch (error) {}
		},
		onLoad(query) {
			this.applyRouteQuery(query)
			this.refresh()
		},
		activated() {
			this.refresh()
		},
		beforeUnmount() {
			try {
				uni.$off(HISTORY_CHANGED_EVENT, this._onLocalChanged)
				uni.$off(FAVORITE_CHANGED_EVENT, this._onLocalChanged)
			} catch (error) {}
		},
		methods: {
			applyRouteQuery(query) {
				const raw = String((query && query.tab) || '').toLowerCase()
				this.tab = raw === 'favorite' || raw === 'favorites' || raw === 'fav' ? 'favorite' : 'history'
			},
			refresh() {
				this.historyGames = getPlayedGames()
				this.favoriteGames = getFavoriteGames()
			},
			setTab(tab) {
				if (this.tab === tab) return
				this.tab = tab
				this.refresh()
			},
			askClearHistory() {
				if (!this.historyGames.length) return
				uni.showModal({
					title: this.$t('home.lobby.history'),
					content: this.$t('home.lobby.clearHistoryConfirm'),
					confirmText: this.$t('home.lobby.clear'),
					cancelText: this.$t('common.cancel'),
					success: (res) => {
						if (!res.confirm) return
						clearPlayedGames()
						this.refresh()
					}
				})
			},
			launch(card) {
				launchLobbyGame(card)
			},
			goAllGames() {
				navigateToWithProgress({ url: '/slot-games' })
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
					return
				}
				uni.reLaunch({ url: '/home' })
			},
			// 历史卡左下角：上次玩的时间（MM-DD HH:mm），不做相对时间，省一套文案
			timeText(card) {
				const ts = Number(card && card.playedAt) || 0
				if (!ts) return ''
				const date = new Date(ts)
				const pad = (value) => String(value).padStart(2, '0')
				return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
			}
		}
	}
</script>

<style>
	page {
		background: var(--th-bg);
	}
</style>

<style scoped>
	.gl-page {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		height: 100vh;
		height: var(--real-vh, 100lvh);
		min-height: 0;
		overflow: hidden;
		background: var(--th-bg);
		color: var(--th-tx-strong);
	}

	/* ① 顶栏 */
	.gl-header {
		display: flex;
		align-items: center;
		gap: 20rpx;
		flex: 0 0 auto;
		box-sizing: border-box;
		padding: calc(env(safe-area-inset-top) + 20rpx) 28rpx 16rpx;
	}

	/* 返回钮对齐充值页 .rc-circle：上下渐变 + 1rpx 白描边 + 顶部内高光，
	   图标走香槟金 —— 这一处是全站统一的「返回」语言，别按页面主色另调 */
	.gl-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		border-radius: 50%;
		background: linear-gradient(180deg, #26262a 0%, #19191c 100%);
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.12);
		color: #e5cfa4;
	}

	.gl-back:active {
		background: linear-gradient(180deg, #2e2e33 0%, #202024 100%);
	}

	.gl-back-ico {
		display: block;
		width: 34rpx;
		height: 34rpx;
	}

	.gl-title {
		flex: 1;
		min-width: 0;
		color: #EFE6D5;
		font-size: 34rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	/* 清空是破坏性次级动作：只给到「比正文更暗一档的暖灰」，不描金也不铺白底 */
	.gl-clear {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		height: 56rpx;
		padding: 0 22rpx;
		border: 1rpx solid rgba(226, 212, 188, 0.12);
		border-radius: 999rpx;
		background: rgba(226, 212, 188, 0.05);
		color: #B9AC97;
		font-size: 23rpx;
		font-weight: 600;
	}

	.gl-clear:active {
		background: rgba(226, 212, 188, 0.1);
	}

	/* ② 页签 */
	.gl-tabs {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16rpx;
		flex: 0 0 auto;
		box-sizing: border-box;
		padding: 6rpx 28rpx 18rpx;
	}

	.gl-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		box-sizing: border-box;
		height: 78rpx;
		border: 1rpx solid rgba(226, 212, 188, 0.07);
		border-radius: 22rpx;
		background: #131316;
		color: rgba(216, 204, 184, 0.52);
		font-size: 25rpx;
		font-weight: 700;
		transition: color 160ms ease, background-color 160ms ease, border-color 160ms ease;
	}

	.gl-tab:active {
		transform: scale(0.98);
	}

	/* 选中态：底色比未选中暖一档 + 米色描边 + 米白字。
	   不用金色（在这页比别处亮一截），也不用纯白（面积一大就惨白）。 */
	.gl-tab.is-on {
		border-color: rgba(226, 212, 188, 0.2);
		background: #1E1C18;
		color: #E9DFCC;
	}

	.gl-tab-ico {
		display: block;
		flex-shrink: 0;
		width: 30rpx;
		height: 30rpx;
	}

	.gl-tab-label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.gl-tab-count {
		flex-shrink: 0;
		min-width: 34rpx;
		padding: 0 8rpx;
		border-radius: 999rpx;
		background: rgba(226, 212, 188, 0.07);
		color: inherit;
		font-size: 20rpx;
		font-weight: 800;
		line-height: 30rpx;
		text-align: center;
	}

	.gl-tab.is-on .gl-tab-count {
		background: rgba(226, 212, 188, 0.14);
	}

	/* ③ 列表 */
	.gl-scroll {
		flex: 1 1 auto;
		min-height: 0;
		padding-bottom: calc(28rpx + env(safe-area-inset-bottom));
	}

	.gl-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24rpx 18rpx;
		box-sizing: border-box;
		padding: 4rpx 28rpx 28rpx;
		align-content: start;
	}

	.gl-card {
		display: flex;
		flex-direction: column;
		min-width: 0;
		align-self: start;
	}

	.gl-card:active {
		transform: scale(0.97);
	}

	.gl-thumb {
		position: relative;
		width: 100%;
		/* 封面素材 256×350，整格同比例，图未到也不会塌 */
		aspect-ratio: 256 / 350;
		overflow: hidden;
		border-radius: 20rpx;
		background: #1c1c20;
	}

	.gl-cover {
		display: block;
		width: 100%;
		height: 100%;
	}

	.gl-thumb :deep(.gl-cover),
	.gl-thumb :deep(.gl-cover .uni-image),
	.gl-thumb :deep(.gl-cover .uni-image-img) {
		position: absolute !important;
		inset: 0 !important;
		display: block !important;
		width: 100% !important;
		height: 100% !important;
		max-height: none !important;
		min-height: 0 !important;
		object-fit: cover !important;
		object-position: center center;
	}

	.gl-cover-fallback {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: 0 10rpx;
		background: linear-gradient(135deg, #2a2a2f 0%, #1b1b1f 100%);
		color: rgba(222, 212, 194, 0.72);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
	}

	/* 上次游玩时间：压在封面左下角，不与右上角星标打架 */
	.gl-time {
		position: absolute;
		left: 10rpx;
		bottom: 10rpx;
		z-index: 2;
		padding: 2rpx 10rpx;
		border-radius: 999rpx;
		background: rgba(0, 0, 0, 0.56);
		color: rgba(240, 233, 220, 0.9);
		font-size: 18rpx;
		font-weight: 600;
		line-height: 26rpx;
		font-variant-numeric: tabular-nums;
	}

	.gl-name {
		display: -webkit-box;
		margin-top: 10rpx;
		overflow: hidden;
		color: rgba(238, 229, 212, 0.86);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.3;
		text-overflow: ellipsis;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
	}

	/* ④ 空态 */
	.gl-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 22rpx;
		box-sizing: border-box;
		min-height: 60vh;
		padding: 40rpx 56rpx;
	}

	.gl-empty-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 132rpx;
		height: 132rpx;
		border: 1rpx solid rgba(226, 212, 188, 0.08);
		border-radius: 50%;
		background: #17171A;
		color: #7E7568;
	}

	.gl-empty-ico svg {
		width: 60rpx;
		height: 60rpx;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.gl-empty-text {
		color: rgba(216, 204, 184, 0.46);
		font-size: 25rpx;
		font-weight: 500;
		line-height: 1.5;
		text-align: center;
	}

	/* 空态主按钮：暖米描边款。深底上一块高亮金会吸走视线，铺白底又惨白，
	   这里只比卡片亮一档，靠描边和字重区分层级 */
	.gl-empty-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 76rpx;
		margin-top: 6rpx;
		padding: 0 44rpx;
		border: 1rpx solid rgba(226, 212, 188, 0.22);
		border-radius: 999rpx;
		background: rgba(226, 212, 188, 0.1);
		color: #E9DFCC;
		font-size: 25rpx;
		font-weight: 700;
	}

	.gl-empty-btn:active {
		background: rgba(226, 212, 188, 0.16);
		transform: scale(0.97);
	}
</style>
