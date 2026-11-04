<template>
	<view class="avatar-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('avatar.title') }}</text>
				<text class="header-desc">{{ $t('avatar.desc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view class="avatar-grid">
					<view
						v-for="item in avatarItems"
						:key="item.index"
						:class="['avatar-cell', { active: item.index === selectedIndex }]"
						@tap="selectAvatar(item.index)"
					>
						<view class="avatar-frame">
							<image
								v-if="!imageErrors[item.index]"
								class="avatar-image"
								:src="item.path"
								mode="aspectFill"
								@error="handleImageError(item.index)"
							></image>
							<view v-else class="avatar-placeholder">
								<text>{{ item.index }}</text>
							</view>
						</view>
						<view v-if="item.index === selectedIndex" class="selected-mark">
							<text></text>
						</view>
					</view>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import {
		USER_AVATAR_COUNT,
		ensureUserAvatarIndex,
		getUserAvatarPath,
		setUserAvatarIndex
	} from '@/utils/user-avatar.js'

	export default {
		name: 'AvatarSelectPage',
		data() {
			return {
				selectedIndex: 1,
				imageErrors: {}
			}
		},
		computed: {
			avatarItems() {
				return Array.from({ length: USER_AVATAR_COUNT }, (_, index) => {
					const avatarIndex = index + 1
					return {
						index: avatarIndex,
						path: getUserAvatarPath(avatarIndex)
					}
				})
			}
		},
		created() {
			this.selectedIndex = ensureUserAvatarIndex()
		},
		onLoad() {
			this.selectedIndex = ensureUserAvatarIndex()
		},
		methods: {
			handleImageError(index) {
				this.imageErrors = {
					...this.imageErrors,
					[index]: true
				}
			},
			selectAvatar(index) {
				this.selectedIndex = setUserAvatarIndex(index)
				uni.showToast({
					title: this.$t('avatar.selected'),
					icon: 'none'
				})
				setTimeout(() => {
					this.goBack()
				}, 260)
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					uni.reLaunch({ url: '/home' })
				}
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
	button {
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	.avatar-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		color: var(--th-tx-strong);
		background: var(--th-bg);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		background:
			radial-gradient(circle at 18% 8%, rgba(var(--th-accent-rgb), 0.2), transparent 28%),
			radial-gradient(circle at 90% 26%, rgba(var(--th-blue-rgb), 0.16), transparent 24%),
			linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 48%, var(--th-bg) 100%);
		pointer-events: none;
	}

	.page-header {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		height: calc(116rpx + env(safe-area-inset-top));
		margin: 0 auto;
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.96), rgba(var(--th-bg-rgb), 0));
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.header-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.header-desc {
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: var(--real-vh, 100lvh);
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx calc(42rpx + env(safe-area-inset-bottom));
	}

	.avatar-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 22rpx;
	}

	.avatar-cell {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 156rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 28rpx;
		background: rgba(var(--th-panel-rgb), 0.88);
	}

	.avatar-cell.active {
		border-color: rgba(var(--th-accent-rgb), 0.78);
		background:
			linear-gradient(135deg, rgba(var(--th-accent-rgb), 0.14), rgba(var(--th-ink-rgb), 0.04)),
			rgba(var(--th-panel-rgb), 0.9);
		box-shadow: 0 12rpx 32rpx rgba(var(--th-accent-rgb), 0.14);
	}

	.avatar-cell:active {
		transform: scale(0.98);
	}

	.avatar-frame {
		width: 108rpx;
		height: 108rpx;
		padding: 4rpx;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--th-accent), rgba(var(--th-ink-rgb), 0.22));
	}

	.avatar-image,
	.avatar-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--th-dk-0e273a), var(--th-dk-103f33));
		overflow: hidden;
	}

	.avatar-placeholder {
		color: rgba(var(--th-ink-rgb), 0.86);
		font-size: 30rpx;
		font-weight: 900;
	}

	.selected-mark {
		position: absolute;
		right: 14rpx;
		top: 14rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: var(--th-accent);
	}

	.selected-mark text {
		width: 14rpx;
		height: 8rpx;
		border-left: 4rpx solid var(--th-bg-green);
		border-bottom: 4rpx solid var(--th-bg-green);
		transform: rotate(-45deg);
	}

	@media screen and (min-width: 99999px) {
		.page-header,
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}

		.avatar-grid {
			grid-template-columns: repeat(5, minmax(0, 1fr));
		}
	}
</style>
