<template>
	<view class="activity-switcher">
		<view class="switch-trigger" @tap="openDrawer">
			<uni-icons type="bars" size="17" color="currentColor"></uni-icons>
			<text>{{ $t('activitySwitcher.trigger') }}</text>
		</view>

		<view v-if="visible" :class="['switch-mask', closing && 'is-closing']" @tap="closeDrawer">
			<view :class="['switch-drawer', closing && 'is-closing']" @tap.stop>
				<view class="drawer-head">
					<view>
						<text class="drawer-title">{{ $t('activitySwitcher.title') }}</text>
						<text class="drawer-subtitle">{{ $t('activitySwitcher.subtitle') }}</text>
					</view>
					<view class="drawer-close" @tap="closeDrawer">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</view>
				</view>

				<view v-if="loading" class="drawer-loading">
					<view v-for="i in 5" :key="i" class="loading-item"></view>
				</view>

				<view v-else-if="activityList.length === 0" class="drawer-empty">
					<uni-icons type="gift" size="42" color="rgba(var(--th-gold-rgb), 0.42)"></uni-icons>
					<text>{{ $t('activitySwitcher.empty') }}</text>
					<view class="retry-btn" @tap="loadActivities">
						<text>{{ $t('promotions.retry') }}</text>
					</view>
				</view>

				<view v-else class="drawer-scroll">
					<scroll-view scroll-y class="drawer-scroll-inner">
					<view class="activity-list">
						<view
							v-for="item in activityList"
							:key="item.id"
							:class="['activity-item', isCurrent(item) && 'is-current']"
							@tap="handleSelect(item)"
						>
							<image
								v-if="item.image"
								class="activity-img"
								:src="buildImageUrl(item.image)"
								mode="aspectFill"
								lazy-load
							></image>
							<view v-else class="activity-img activity-img-fallback">
								<uni-icons type="gift" size="42" color="rgba(var(--th-gold-rgb), 0.48)"></uni-icons>
							</view>
							<view class="activity-info">
								<view class="activity-title-row">
									<text class="activity-title">{{ item.title || $t('promotions.tabs.promotions') }}</text>
									<view v-if="isCurrent(item)" class="current-chip">
										<text>{{ $t('activitySwitcher.current') }}</text>
									</view>
									<uni-icons type="right" size="15" :color="isCurrent(item) ? 'var(--th-gold)' : 'rgba(var(--th-tx-rgb), 0.6)'"></uni-icons>
								</view>
								<text class="activity-desc">{{ isCurrent(item) ? $t('activitySwitcher.currentDesc') : $t('activitySwitcher.tapToSwitch') }}</text>
							</view>
						</view>
					</view>
					</scroll-view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getGiftList } from '@/api/promotions.js'
	import siteConfig from '@/config/site.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
	import { navigateAppTab } from '@/utils/tab-navigation.js'
	import { requireLoginForTab } from '@/utils/auth-gate.js'
	import { isFirstDepositActivity, saveActivityDetailContext } from '@/utils/activity-detail-context.js'
	import { campaignDetailUrl } from '@/utils/campaign-activity.js'

	export default {
		name: 'ActivitySwitcher',
		props: {
			currentId: {
				type: [Number, String],
				default: ''
			},
			vipActivityId: {
				type: [Number, String],
				default: 6
			},
			registerActivityId: {
				type: [Number, String],
				default: 12
			},
			inviteChestActivityId: {
				type: [Number, String],
				default: 1
			},
			redMoneyActivityId: {
				type: [Number, String],
				default: 15
			}
		},
		data() {
			return {
				visible: false,
				closing: false,
				loading: false,
				loaded: false,
				activityList: [],
				closeTimer: null
			}
		},
		beforeDestroy() {
			if (this.closeTimer) clearTimeout(this.closeTimer)
		},
		beforeUnmount() {
			if (this.closeTimer) clearTimeout(this.closeTimer)
		},
		methods: {
			openDrawer() {
				if (this.closeTimer) {
					clearTimeout(this.closeTimer)
					this.closeTimer = null
				}
				this.closing = false
				this.visible = true
				if (!this.loaded) this.loadActivities()
			},
			closeDrawer() {
				if (!this.visible || this.closing) return
				this.closing = true
				this.closeTimer = setTimeout(() => {
					this.visible = false
					this.closing = false
					this.closeTimer = null
				}, 220)
			},
			loadActivities() {
				this.loading = true
				getGiftList()
					.then((data) => {
						this.activityList = Array.isArray(data) ? data : []
						this.loaded = true
					})
					.catch(() => {
						this.activityList = []
					})
					.finally(() => {
						this.loading = false
					})
			},
			isCurrent(item) {
				return Number(item && item.id) === Number(this.currentId)
			},
			handleSelect(item) {
				if (!item || this.isCurrent(item)) {
					this.closeDrawer()
					return
				}
				this.visible = false
				this.closing = false
				if (isFirstDepositActivity(item)) {
					saveActivityDetailContext('first-deposit', item)
					this.navigateToActivityDetail('/activity/first-deposit')
					return
				}
				if (Number(item.id) === Number(this.inviteChestActivityId)) {
					this.navigateToActivityDetail(`/activity/invite-chest?id=${item.id}&title=${encodeURIComponent(item.title || '')}`)
					return
				}
				// VIP 活动直接进活动页 VIP 页签，不再走 VipActiveDetail
				if (Number(item.id) === Number(this.vipActivityId)) {
					this.$nextTick(() => {
						startDualPageSlide('forward')
						reLaunchWithProgress({ url: '/promotions?activityTab=1' })
					})
					return
				}
				if (Number(item.id) === Number(this.registerActivityId)) {
					saveActivityDetailContext('register-gift', item)
					this.navigateToActivityDetail('/activity/register-gift')
					return
				}
				// 红包雨活动进自己的详情页：场次时间取列表里这条活动的 params.timeList
				if (Number(item.id) === Number(this.redMoneyActivityId)) {
					saveActivityDetailContext('red-money', item)
					this.navigateToActivityDetail(`/activity/red-money?title=${encodeURIComponent(item.title || '')}`)
					return
				}
				const campaignUrl = campaignDetailUrl(item)
				if (campaignUrl) {
					this.navigateToActivityDetail(campaignUrl)
					return
				}
				// 跳转类活动（998/999）：邀请好友进代理页
				if (this.isJumpActivity(item)) {
					this.openJumpActivity(item)
					return
				}
				this.navigateToActivityDetail(`/promotions/detail?id=${item.id}&title=${encodeURIComponent(item.title || '')}&url=${encodeURIComponent(item.url || '')}&image=${encodeURIComponent(this.buildImageUrl(item.image) || '')}&isHot=${item.isHot ? 'true' : 'false'}`)
			},
			isJumpActivity(item) {
				return [998, 999].includes(Number(item && item.id))
			},
			extractJumpTarget(richText) {
				const source = String(richText || '').trim()
				if (!source) return ''
				const paragraphMatch = source.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)
				const paragraph = paragraphMatch ? paragraphMatch[1] : source
				const hrefMatch = paragraph.match(/<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\1/i)
				const rawTarget = hrefMatch
					? hrefMatch[2]
					: paragraph.replace(/<br\s*\/?>/gi, '').replace(/<[^>]+>/g, '').trim()
				return String(rawTarget || '')
					.replace(/&amp;/gi, '&')
					.replace(/&quot;/gi, '"')
					.replace(/&#39;|&apos;/gi, "'")
					.replace(/&lt;/gi, '<')
					.replace(/&gt;/gi, '>')
					.trim()
			},
			openJumpActivity(item) {
				const target = this.extractJumpTarget(item && item.url)
				if (/^https?:\/\//i.test(target)) {
					// #ifdef H5
					if (typeof window !== 'undefined' && typeof window.open === 'function') {
						window.open(target, '_blank', 'noopener,noreferrer')
					}
					// #endif
					return
				}
				if (this.isAgentJumpTarget(item, target)) {
					this.openAgentTab()
					return
				}
				if (target.startsWith('/') && !target.startsWith('//')) {
					this.navigateToActivityDetail(target)
					return
				}
				this.openAgentTab()
			},
			openAgentTab() {
				// 未登录不切页：直接弹登录/注册，连横向滑页动画都不播
				if (!requireLoginForTab('agent')) return
				this.$nextTick(() => {
					startDualPageSlide('forward')
					navigateAppTab('agent')
				})
			},
			isAgentJumpTarget(item, target) {
				const path = String(target || '').split('?')[0].toLowerCase()
				if (path.indexOf('/invite') !== -1 || path.indexOf('invite/index') !== -1) return true
				const title = String((item && item.title) || '').toLowerCase()
				const rawUrl = String((item && item.url) || '').toLowerCase()
				return /invite|agent|socio|partner|referral|代理|邀请/.test(`${title} ${path} ${rawUrl}`)
			},
			navigateToActivityDetail(url) {
				this.$nextTick(() => {
					startDualPageSlide('forward')
					uni.navigateTo({ url })
				})
			},
			normalizeParams(params) {
				if (!params) return ''
				return typeof params === 'string' ? params : JSON.stringify(params)
			},
			buildImageUrl(path) {
				if (!path) return ''
				if (/^https?:\/\//.test(path)) return path
				const base = String(siteConfig.imageBaseUrl || '').replace(/\/$/, '')
				const cleanPath = path.startsWith('/') ? path : '/' + path
				return base + cleanPath
			}
		}
	}
</script>

<style scoped>
	.activity-switcher {
		flex-shrink: 0;
	}

	.switch-trigger {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		height: 58rpx;
		padding: 0 18rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.24);
		border-radius: 999rpx;
		color: var(--th-gold);
		background: rgba(var(--th-gold-rgb), 0.08);
		font-size: 21rpx;
		font-weight: 900;
	}

	.switch-mask {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: flex;
		justify-content: flex-end;
		background: rgba(0, 0, 0, 0.58);
		backdrop-filter: blur(12px);
		animation: maskIn 220ms ease-out both;
	}

	.switch-mask.is-closing {
		animation: maskOut 220ms ease-in both;
	}

	.switch-drawer {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 68vw;
		max-width: 560rpx;
		min-width: 500rpx;
		height: var(--real-vh, 100lvh);
		max-height: var(--real-vh, 100lvh);
		overflow: hidden;
		padding: calc(env(safe-area-inset-top) + 28rpx) 24rpx calc(env(safe-area-inset-bottom) + 24rpx);
		border-left: 1rpx solid rgba(var(--th-steel-rgb), 0.18);
		background: var(--th-activity-switcher-bg);
		box-shadow: -18rpx 0 48rpx rgba(var(--th-shadow-rgb), 0.38);
		animation: drawerIn 220ms ease-out both;
	}

	.switch-drawer.is-closing {
		animation: drawerOut 220ms ease-in both;
	}

	@keyframes maskIn {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	@keyframes maskOut {
		from { opacity: 1; }
		to { opacity: 0; }
	}

	@keyframes drawerIn {
		from { transform: translateX(100%); opacity: 0.4; }
		to { transform: translateX(0); opacity: 1; }
	}

	@keyframes drawerOut {
		from { transform: translateX(0); opacity: 1; }
		to { transform: translateX(100%); opacity: 0.4; }
	}

	.drawer-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
		gap: 18rpx;
		padding-bottom: 20rpx;
		border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	}

	.drawer-title,
	.drawer-subtitle {
		display: block;
	}

	.drawer-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.drawer-subtitle {
		margin-top: 5rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 700;
	}

	.drawer-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 66rpx;
		height: 66rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.drawer-scroll {
		flex: 1;
		height: 0;
		min-height: 0;
		margin-top: 20rpx;
	}

	.drawer-scroll-inner {
		height: 100%;
		/* 滚到边缘时不把滚动链传给底下的页面 */
		overscroll-behavior-y: contain;
	}

	.activity-list,
	.drawer-loading {
		display: flex;
		flex-direction: column;
		gap: 22rpx;
		padding-bottom: 28rpx;
	}

	.activity-item {
		overflow: hidden;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
		border-radius: 22rpx;
		background: rgba(var(--th-dk-07121e-rgb), 0.82);
		box-shadow: 0 14rpx 30rpx rgba(var(--th-shadow-rgb), 0.16);
	}

	.activity-item.is-current {
		border-color: rgba(var(--th-gold-rgb), 0.58);
		background: linear-gradient(135deg, rgba(var(--th-gold-rgb), 0.13), rgba(var(--th-dk-07121e-rgb), 0.9));
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-gold-rgb), 0.08);
	}

	.activity-img {
		display: block;
		width: 100%;
		height: 176rpx;
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.activity-img-fallback {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.activity-info {
		padding: 18rpx 20rpx 20rpx;
	}

	.activity-title-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		min-width: 0;
	}

	.activity-title {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 25rpx;
		font-weight: 900;
	}

	.activity-item.is-current .activity-title {
		color: var(--th-tx-strong);
	}

	.current-chip {
		flex-shrink: 0;
		padding: 5rpx 10rpx;
		border-radius: 999rpx;
		color: #231500;
		background: var(--th-gold);
		font-size: 18rpx;
		font-weight: 900;
	}

	.activity-desc {
		display: block;
		margin-top: 7rpx;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: rgba(var(--th-tx-rgb), 0.8);
		font-size: 21rpx;
		font-weight: 700;
	}

	.loading-item {
		height: 108rpx;
		border-radius: 20rpx;
		background: linear-gradient(90deg, rgba(var(--th-ink-rgb), 0.04), rgba(var(--th-ink-rgb), 0.1), rgba(var(--th-ink-rgb), 0.04));
		background-size: 800rpx 100%;
		animation: shimmer 1.2s infinite linear;
	}

	@keyframes shimmer {
		0% { background-position: -400rpx 0; }
		100% { background-position: 400rpx 0; }
	}

	.drawer-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14rpx;
		padding: 90rpx 20rpx;
		color: rgba(var(--th-tx-rgb), 0.55);
		font-size: 24rpx;
		font-weight: 800;
	}

	.retry-btn {
		margin-top: 8rpx;
		padding: 13rpx 32rpx;
		border-radius: 999rpx;
		color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.1);
	}
</style>
