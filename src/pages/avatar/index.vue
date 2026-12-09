<template>
	<view class="avatar-page">
		<view class="page-bg"></view>

		<view class="sec-header">
			<button class="sec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#8DAEC5"></uni-icons>
			</button>
			<view class="sec-copy">
				<text class="sec-title">{{ $t('avatar.title') }}</text>
				<text class="sec-sub">{{ $t('avatar.desc') }}</text>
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

	/* ── 顶部导航：与首页 topbar 同规格（58px + 安全区、#0B0B0D + 金线） ── */
	.sec-header {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		height: calc(58px + env(safe-area-inset-top));
		margin: 0 auto;
		padding: env(safe-area-inset-top) 16px 0;
		border-bottom: 1px solid rgba(120, 171, 207, 0.12);
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(120, 171, 207, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #141516 0%, #0B0B0D 100%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
	}

	.sec-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		width: 28px;
		height: 28px;
		padding: 4px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: #8DAEC5;
	}
	.sec-back:active { background: rgba(255, 255, 255, 0.06); }

	.sec-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.sec-title {
		display: block;
		color: #B4D6DD;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.sec-sub {
		display: block;
		overflow: hidden;
		color: #76828B;
		font-size: 11px;
		font-weight: 500;
		line-height: 1.2;
		white-space: nowrap;
		text-overflow: ellipsis;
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
		padding: calc(58px + env(safe-area-inset-top) + 14px) 16px calc(42rpx + env(safe-area-inset-bottom));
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
		.sec-header,
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}

		.avatar-grid {
			grid-template-columns: repeat(5, minmax(0, 1fr));
		}
	}
</style>
