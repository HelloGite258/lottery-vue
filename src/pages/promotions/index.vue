<template>
	<view :class="['promo-page', { 'is-embedded': embedded }]">
		<view v-if="!embedded" class="page-bg"></view>

		<scroll-view
			scroll-y
			class="content-scroll"
		>
			<view class="page-content">

				<!-- 加载中骨架 -->
				<view v-if="loading" class="skeleton-list">
					<view v-for="i in 4" :key="i" class="skeleton-card">
						<view class="skeleton-img shimmer"></view>
						<view class="skeleton-body">
							<view class="skeleton-line shimmer" style="width: 70%;"></view>
							<view class="skeleton-line shimmer" style="width: 45%; margin-top: 10rpx;"></view>
						</view>
					</view>
				</view>

				<!-- 空状态 -->
				<view v-else-if="list.length === 0" class="empty-wrap">
					<view class="empty-icon-wrap">
						<uni-icons type="gift" size="64" color="rgba(var(--th-accent-rgb), 0.28)"></uni-icons>
					</view>
					<text class="empty-title">{{ $t('promotions.empty') }}</text>
					<text class="empty-desc">{{ $t('promotions.emptyDesc') }}</text>
					<view class="retry-btn" @tap="loadList">
						<text>{{ $t('promotions.retry') }}</text>
					</view>
				</view>

				<!-- 活动列表 -->
				<view v-else class="promo-list">
					<view
						v-for="(item, index) in sortedList"
						:key="promoItemKey(item, index)"
						class="promo-card"
						@tap="goDetail(item)"
					>
						<view class="card-img-wrap">
							<image
								class="card-img"
								:src="buildImageUrl(item.image)"
								mode="aspectFill"
								lazy-load
							></image>
							<view v-if="item.isHot" class="hot-badge">
								<text class="hot-text">HOT</text>
							</view>
						</view>
						<view class="card-footer">
							<text class="card-title">{{ item.title }}</text>
							<view class="card-arrow">
								<svg-icon
									v-if="isJumpActivity(item)"
									name="link"
									:size="30"
									color="#f6d98a"
									class="card-link-icon"
								/>
								<uni-icons v-else type="right" size="15" color="#f6d98a"></uni-icons>
							</view>
						</view>
					</view>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<app-tabbar v-if="!embedded" :items="navItems" current="promotions" />

		<!-- 红包雨：点活动卡（id=15）触发，参考 brazil-f-f 的 Eventos → MoneyRain 链路 -->
		<MoneyRain
			:visible="moneyRainVisible"
			:inactive="!moneyRainActive"
			:amount="moneyRainAmount"
			:amount-note="moneyRainAmountNote"
			:claiming="moneyRainClaiming"
			:claimed="moneyRainClaimed"
			:claimed-amount="moneyRainRewardAmount"
			@close="closeMoneyRain"
			@action="handleMoneyRainAction"
		/>
	</view>
</template>

<script>
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import MoneyRain from '@/components/money-rain/money-rain.vue'
	import { getGiftList } from '@/api/promotions.js'
	import { getRedMoneyReward, queryRedMoney } from '@/api/red-money.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import {
		RED_MONEY_ACTIVITY_ID,
		formatCountdown,
		hasMoneyRainPreviewParam,
		normalizeRedMoneyInfo,
		normalizeRedMoneyReward
	} from '@/utils/money-rain.js'
	import { homeMock } from '@/mock/home.js'
	import siteConfig from '@/config/site.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
	import { navigateAppTab } from '@/utils/tab-navigation.js'
	import { isFirstDepositActivity, saveActivityDetailContext } from '@/utils/activity-detail-context.js'
	import { campaignDetailUrl } from '@/utils/campaign-activity.js'

	export default {
		name: 'PromotionsPage',
		components: { AppTabbar, MoneyRain },
		props: {
			active: { type: Boolean, default: true },
			embedded: { type: Boolean, default: false }
		},
		data() {
			return {
				navItems: homeMock.navItems,
				list: [],
				loading: true,
				loaded: false,
				// 红包雨：场次信息来自 /redMoney/queryRedMoney，倒计时本地走秒
				moneyRainVisible: false,
				moneyRainInfo: null,
				moneyRainRemainSeconds: 0,
				moneyRainTimer: null,
				moneyRainClaiming: false,
				moneyRainClaimed: false,
				moneyRainRewardAmount: ''
			}
		},
		computed: {
			sortedList() {
				return this.list
			},
			// 是否处于可参与场次：接口命中 timeList 时段且本场还有剩余秒数
			moneyRainActive() {
				const info = this.moneyRainInfo
				return !!(info && info.active && this.moneyRainRemainSeconds > 0)
			},
			// 金额区：可领时显示本场倒计时，已领显示实际到账金额（组件用 claimedAmount），无场次显示 --:--
			moneyRainAmount() {
				if (this.moneyRainClaimed) return ''
				if (!this.moneyRainActive) return '--:--'
				return formatCountdown(this.moneyRainRemainSeconds)
			},
			moneyRainAmountNote() {
				const period = this.moneyRainInfo && this.moneyRainInfo.period
				if (!period) return this.$t('home.moneyRain.notStartedNote')
				if (!this.moneyRainActive) return this.$t('home.moneyRain.endedNote')
				return this.$t('home.moneyRain.periodRange', {
					start: period.startTime,
					end: period.endTime
				})
			}
		},
		onLoad() {
			if (!this.embedded) this.loadList()
			// ?moneyRain=1 预览红包雨（联调用，不需要点活动卡）
			if (hasMoneyRainPreviewParam()) this.openMoneyRain()
		},
		beforeUnmount() {
			this.stopMoneyRainTimer()
		},
		watch: {
			active: {
				immediate: true,
				handler(value) {
					if (value && this.embedded && !this.loaded) {
						this.loaded = true
						this.loadList()
					}
					// 本页在 ActivityPage 里是 embedded 子组件，compat 层的 onLoad 只对路由页根触发，
					// ?moneyRain=1 预览要在 active 变化里兜一手
					if (value && hasMoneyRainPreviewParam()) this.openMoneyRain()
				}
			}
		},
		methods: {
			isJumpActivity(item) {
				return [998, 999].includes(Number(item && item.id))
			},
			// 打开红包雨：先拉场次信息（GET /redMoney/queryRedMoney）
			// 返回 period 为空说明当前不在任何 timeList 时段，弹窗照开但按钮置灰（提示不在活动时间）
			openMoneyRain() {
				if (this.moneyRainVisible) return
				this.moneyRainClaimed = false
				this.moneyRainRewardAmount = ''
				queryRedMoney()
					.then((data) => {
						const info = normalizeRedMoneyInfo(data)
						this.moneyRainInfo = info
						this.moneyRainClaimed = !!(info.period && info.period.claimed)
						this.moneyRainRemainSeconds = info.period ? info.period.remainSeconds : 0
						this.moneyRainVisible = true
						this.startMoneyRainTimer()
					})
					.catch((error) => {
						this.moneyRainInfo = null
						this.moneyRainRemainSeconds = 0
						uni.showToast({
							title: (error && error.message) || this.$t('serviceError.REQUEST_FAILED'),
							icon: 'none'
						})
					})
			},
			// 本场倒计时：后端只给查询那一刻的 remainSeconds，之后本地走秒，归零即视为本场结束
			startMoneyRainTimer() {
				this.stopMoneyRainTimer()
				if (!this.moneyRainActive) return
				this.moneyRainTimer = setInterval(() => {
					this.moneyRainRemainSeconds = Math.max(0, this.moneyRainRemainSeconds - 1)
					if (this.moneyRainRemainSeconds <= 0) this.stopMoneyRainTimer()
				}, 1000)
			},
			stopMoneyRainTimer() {
				if (this.moneyRainTimer) {
					clearInterval(this.moneyRainTimer)
					this.moneyRainTimer = null
				}
			},
			closeMoneyRain() {
				this.moneyRainVisible = false
				this.stopMoneyRainTimer()
			},
			handleMoneyRainAction() {
				if (this.moneyRainClaiming || this.moneyRainClaimed) return
				if (!this.moneyRainActive) return
				this.moneyRainClaiming = true
				// 后端从登录态取用户，无入参；返回本场随机金额，可能为 0（没抢到）
				getRedMoneyReward()
					.then((res) => {
						const reward = normalizeRedMoneyReward(res)
						if (!reward.amount) {
							uni.showToast({
								title: this.$t('home.moneyRain.claimEmpty'),
								icon: 'none'
							})
							return
						}
						this.moneyRainClaimed = true
						this.moneyRainRewardAmount = reward.amountText
						if (this.moneyRainInfo && this.moneyRainInfo.period) {
							this.moneyRainInfo.period.claimed = true
						}
						uni.showToast({
							title: this.$t('home.moneyRain.claimSuccess'),
							icon: 'none'
						})
						refreshGlobalUserInfo().catch(() => {})
					})
					.catch((error) => {
						// 1004 = 本场已领过（多端/重复点击），把按钮同步成已领取态
						if (String(error && error.code) === '1004') {
							this.moneyRainClaimed = true
							if (this.moneyRainInfo && this.moneyRainInfo.period) {
								this.moneyRainInfo.period.claimed = true
							}
						}
						uni.showToast({
							title: (error && error.message) || this.$t('serviceError.REQUEST_FAILED'),
							icon: 'none'
						})
					})
					.finally(() => {
						this.moneyRainClaiming = false
					})
			},
			promoItemKey(item, index) {
				return `${item && item.id != null ? item.id : 'promo'}-${index}-${item && item.image ? item.image : ''}`
			},
			loadList() {
				this.loading = true
				getGiftList()
					.then((data) => {
						this.list = this.extractGiftList(data)
					})
					.catch(() => {
						this.list = []
						uni.showToast({ title: this.$t('promotions.loadFail'), icon: 'none' })
					})
					.finally(() => {
						this.loading = false
					})
			},
			extractGiftList(data) {
				if (Array.isArray(data)) return data
				if (!data || typeof data !== 'object') return []
				if (Array.isArray(data.data)) return data.data
				if (Array.isArray(data.records)) return data.records
				if (Array.isArray(data.list)) return data.list
				if (data.page && Array.isArray(data.page.records)) return data.page.records
				return []
			},
			buildImageUrl(path) {
				if (!path) return ''
				if (/^https?:\/\//.test(path)) return path
				const base = String(siteConfig.imageBaseUrl || '').replace(/\/$/, '')
				const cleanPath = path.startsWith('/') ? path : '/' + path
				return base + cleanPath
			},
			goDetail(item) {
				if (this.isJumpActivity(item)) {
					this.openJumpActivity(item)
					return
				}
				if (isFirstDepositActivity(item)) {
					saveActivityDetailContext('first-deposit', item)
					this.navigateToDetail('/activity/first-deposit')
					return
				}
				if (Number(item && item.id) === 1) {
					this.navigateToDetail(`/activity/invite-chest?id=${item.id}&title=${encodeURIComponent(item.title || '')}`)
					return
				}
				// VIP 活动切到活动页 VIP 页签
				if (Number(item && item.id) === 6) {
					this.openVipTab()
					return
				}
				if (Number(item && item.id) === 12) {
					saveActivityDetailContext('register-gift', item)
					this.navigateToDetail('/activity/register-gift')
					return
				}
				// 红包雨活动：不进详情页，直接开雨（对齐 brazil-f-f 的 item.id === 15 触发）
				if (Number(item && item.id) === RED_MONEY_ACTIVITY_ID) {
					this.openMoneyRain()
					return
				}
				const campaignUrl = campaignDetailUrl(item)
				if (campaignUrl) {
					this.navigateToDetail(campaignUrl)
					return
				}
				this.navigateToDetail(`/promotions/detail?id=${item.id}&title=${encodeURIComponent(item.title || '')}&url=${encodeURIComponent(item.url || '')}&image=${encodeURIComponent(this.buildImageUrl(item.image) || '')}&isHot=${item.isHot ? 'true' : 'false'}`)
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

				return this.decodeHtmlEntities(rawTarget).trim()
			},
			decodeHtmlEntities(value) {
				return String(value || '')
					.replace(/&amp;/gi, '&')
					.replace(/&quot;/gi, '"')
					.replace(/&#39;|&apos;/gi, "'")
					.replace(/&lt;/gi, '<')
					.replace(/&gt;/gi, '>')
					.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
					.replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
			},
			openJumpActivity(item) {
				const target = this.extractJumpTarget(item && item.url)
				if (/^https?:\/\//i.test(target)) {
					this.openExternalLink(target)
					return
				}
				// 邀请好友 / 代理跳转活动：切到代理界面
				if (this.isAgentJumpTarget(item, target)) {
					this.openAgentTab()
					return
				}
				if (target.startsWith('/') && !target.startsWith('//')) {
					this.navigateToDetail(target)
					return
				}
				// 跳转类活动没有有效外链时，默认进代理（邀请好友）
				this.openAgentTab()
			},
			isAgentJumpTarget(item, target) {
				const path = String(target || '').split('?')[0].toLowerCase()
				if (path.indexOf('/invite') !== -1 || path.indexOf('invite/index') !== -1) return true
				const title = String((item && item.title) || '').toLowerCase()
				const rawUrl = String((item && item.url) || '').toLowerCase()
				const blob = `${title} ${path} ${rawUrl}`
				return /invite|agent|socio|partner|referral|代理|邀请/.test(blob)
			},
			openAgentTab() {
				startDualPageSlide('forward')
				navigateAppTab('agent')
			},
			openExternalLink(url) {
				// #ifdef H5
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
				}
				// #endif

				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
				}
				// #endif
			},
			openVipTab() {
				if (this.embedded) {
					let parent = this.$parent
					while (parent && typeof parent.switchTab !== 'function') {
						parent = parent.$parent
					}
					if (parent && typeof parent.switchTab === 'function') {
						parent.switchTab(1)
						return
					}
				}
				startDualPageSlide('forward')
				reLaunchWithProgress({ url: '/promotions?activityTab=1' })
			},
			navigateToDetail(url) {
				startDualPageSlide('forward')
				uni.navigateTo({ url })
			},
			normalizeParams(params) {
				if (!params) return ''
				return typeof params === 'string' ? params : JSON.stringify(params)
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
	/* ─── 页面结构 ───────────────────────────────────────── */

	.promo-page {
		position: relative;
		min-height: 100vh;
		min-height: 100dvh;
		background: var(--th-bg);
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.promo-page.is-embedded {
		height: 100%;
		min-height: 0;
		background: transparent;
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

	/* ─── 滚动区域 ──────────────────────────────────────── */

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: 100dvh;
	}

	.promo-page.is-embedded .content-scroll {
		height: 100%;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(env(safe-area-inset-top) + 48rpx) 28rpx 0;
	}

	.promo-page.is-embedded .page-content {
		padding-top: 16rpx;
	}

	.bottom-pad {
		height: calc(104rpx + env(safe-area-inset-bottom) + 24rpx);
	}

	/* ─── 页内标题 ──────────────────────────────────────── */

	.page-title-area {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		margin-bottom: 18rpx;
	}

	.page-main-title {
		color: var(--th-tx-strong);
		font-size: 44rpx;
		font-weight: 900;
		line-height: 1.15;
	}

	.page-sub-title {
		color: rgba(var(--th-tx-rgb), 0.48);
		font-size: 24rpx;
		font-weight: 700;
	}

	/* ─── 骨架屏 ────────────────────────────────────────── */

	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 24rpx;
	}

	.skeleton-card {
		border-radius: 20rpx;
		overflow: hidden;
		background: rgba(var(--th-panel-rgb), 0.88);
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.1);
	}

	.skeleton-img {
		width: 100%;
		height: 320rpx;
	}

	.skeleton-body {
		padding: 24rpx;
	}

	.skeleton-line {
		height: 28rpx;
		border-radius: 8rpx;
	}

	@keyframes shimmer {
		0% { background-position: -600rpx 0; }
		100% { background-position: 600rpx 0; }
	}

	.shimmer {
		background: linear-gradient(
			90deg,
			rgba(var(--th-ink-rgb), 0.04) 0%,
			rgba(var(--th-ink-rgb), 0.1) 50%,
			rgba(var(--th-ink-rgb), 0.04) 100%
		);
		background-size: 1200rpx 100%;
		animation: shimmer 1.4s infinite;
	}

	/* ─── 空状态 ────────────────────────────────────────── */

	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 100rpx 40rpx;
		gap: 16rpx;
	}

	.empty-icon-wrap {
		margin-bottom: 12rpx;
	}

	.empty-title {
		color: rgba(var(--th-tx-rgb), 0.6);
		font-size: 28rpx;
		font-weight: 800;
	}

	.empty-desc {
		color: rgba(var(--th-tx-rgb), 0.3);
		font-size: 24rpx;
		font-weight: 600;
		text-align: center;
	}

	.retry-btn {
		margin-top: 16rpx;
		padding: 16rpx 40rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.35);
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.08);
	}

	.retry-btn text {
		color: var(--th-accent);
		font-size: 24rpx;
		font-weight: 700;
	}

	/* ─── 活动卡片列表 ──────────────────────────────────── */

	.promo-list {
		display: flex;
		flex-direction: column;
		gap: 24rpx;
	}

	.promo-card {
		border-radius: 20rpx;
		overflow: hidden;
		border: 1px solid rgba(212, 175, 55, 0.72);
		background-color: #0a0a0a;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%);
		box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.35);
	}

	.promo-card:active {
		opacity: 0.88;
		transform: scale(0.99);
	}

	.card-img-wrap {
		position: relative;
		width: 100%;
		aspect-ratio: 16 / 7;
		overflow: hidden;
		background-color: #0a0a0a;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%);
	}

	.card-img,
	.card-img-wrap ::v-deep uni-image,
	.card-img-wrap ::v-deep img,
	.card-img-wrap ::v-deep div {
		background-color: transparent !important;
	}

	.card-img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.hot-badge {
		position: absolute;
		top: 16rpx;
		right: 16rpx;
		padding: 6rpx 16rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, #f97316, #ef4444);
		box-shadow: 0 4rpx 12rpx rgba(239, 68, 68, 0.4);
	}

	.hot-text {
		color: var(--th-tx-strong);
		font-size: 18rpx;
		font-weight: 900;
		letter-spacing: 1rpx;
	}

	.card-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 24rpx 28rpx;
		gap: 16rpx;
	}

	.card-title {
		flex: 1;
		min-width: 0;
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 800;
		line-height: 1.35;
	}

	.card-arrow {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.card-link-icon {
		display: block;
		width: 30rpx;
		height: 30rpx;
	}

	/* ─── 响应式 ────────────────────────────────────────── */

	@media screen and (min-width: 99999px) {
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}

		.promo-list {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
