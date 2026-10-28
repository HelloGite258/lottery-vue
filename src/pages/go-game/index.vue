<template>
	<view class="go-game-page">
		<!-- #ifdef H5 -->
		<iframe
			v-if="frameSrc"
			class="go-game-iframe"
			:src="frameSrc"
			allow="autoplay; fullscreen; payment"
			frameborder="0"
			@load="onFrameLoad"
		></iframe>
		<!-- #endif -->
		<!-- #ifndef H5 -->
		<web-view v-if="frameSrc" class="go-game-webview" :src="frameSrc"></web-view>
		<!-- #endif -->

		<view class="go-game-back" @tap="handleBack">
			<uni-icons type="left" size="22" color="#ffffff"></uni-icons>
		</view>
	</view>
</template>

<script>
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { clearLobbyGameUrl, readLobbyGameUrl } from '@/utils/lobby-game-launch.js'

	export default {
		name: 'GoGamePage',
		data() {
			return {
				frameSrc: ''
			}
		},
		created() {
			this.openLobbyFrame()
		},
		onLoad() {
			this.openLobbyFrame()
		},
		onUnload() {
			clearLobbyGameUrl()
		},
		methods: {
			openLobbyFrame() {
				if (this._lobbyOpened) return
				this._lobbyOpened = true
				// 只从 storage 读原始链接，避免 query 二次 decode 把 reurl 里的 %3D 弄坏
				this.frameSrc = readLobbyGameUrl()
				if (!this.frameSrc) {
					uni.showToast({ title: this.$t('home.lobby.gameOpenFail'), icon: 'none' })
					setTimeout(() => this.leaveGame(false), 400)
				}
			},
			onFrameLoad() {},
			handleBack() {
				uni.showModal({
					title: this.$t('home.lobby.gameTip'),
					content: this.$t('home.lobby.gameBackConfirm'),
					confirmText: this.$t('common.confirm'),
					cancelText: this.$t('common.cancel'),
					success: (res) => {
						if (res.confirm) this.leaveGame(true)
					}
				})
			},
			leaveGame(refreshBalance) {
				clearLobbyGameUrl()
				const done = () => {
					uni.navigateBack({
						fail: () => {
							uni.reLaunch({ url: '/home' })
						}
					})
				}
				if (refreshBalance) {
					refreshGlobalUserInfo({ force: true }).finally(done)
					return
				}
				done()
			}
		}
	}
</script>

<style>
	page {
		background: #000;
	}
</style>

<style scoped>
	.go-game-page {
		position: fixed;
		inset: 0;
		z-index: 9999;
		width: 100%;
		height: 100%;
		background: #000;
		overflow: hidden;
	}

	.go-game-iframe,
	.go-game-webview {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
		margin: 0;
		padding: 0;
		background: #000;
	}

	.go-game-back {
		position: fixed;
		top: calc(24rpx + env(safe-area-inset-top));
		left: 28rpx;
		z-index: 10000;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 72rpx;
		height: 72rpx;
		border: 2rpx solid rgba(255, 255, 255, 0.85);
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.35);
	}
</style>
