<template>
	<view class="invite-chest-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ displayTitle }}</text>
				<text class="header-subtitle">{{ $t('inviteChestActivity.subtitle') }}</text>
			</view>
			<activity-switcher class="header-switcher" :current-id="INVITE_CHEST_ACTIVITY_ID" />
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view class="next-card">
					<view class="next-glow"></view>
					<view class="next-badge">
						<view class="next-badge-star">
							<svg-icon name="star-badge" :size="26" class="next-badge-star-svg" />
						</view>
						<text class="next-badge-text">{{ $t('inviteChestActivity.next') }}</text>
					</view>
					<image class="next-hero-gift" src="/static/active/inviteBoxMainGift.webp" mode="aspectFit"></image>
					<view class="next-main">
						<view class="next-copy">
							<text class="next-desc">{{ nextText }}</text>
							<text class="next-money">{{ money(nextReward) }}</text>
						</view>
					</view>
					<view class="next-stats">
						<view class="stat-box">
							<view class="stat-head">
								<svg-icon name="people" :size="30" color="var(--th-accent-2)" class="stat-icon-svg" />
								<text class="stat-label">{{ $t('inviteChestActivity.validSub') }}</text>
							</view>
							<text class="stat-value">{{ effectiveInviteCount }}{{ $t('inviteChestActivity.people') }}</text>
						</view>
						<view class="stat-box">
							<view class="stat-head">
								<svg-icon name="gift" :size="30" color="var(--th-accent-2)" class="stat-icon-svg" />
								<text class="stat-label">{{ $t('inviteChestActivity.claimedCount') }}</text>
							</view>
							<text class="stat-value">{{ claimedCount }}</text>
						</view>
					</view>
				</view>

				<view class="invite-code-card">
					<view class="link-block invite-field">
						<view class="invite-link-row">
							<!-- 链接大图标（圆形底） -->
							<view class="invite-link-badge">
								<svg-icon name="link" :size="44" class="invite-link-badge-svg" />
							</view>
							<view class="invite-link-copywrap">
								<text class="copy-label">{{ content.inviteLink }}</text>
								<text class="link-value">{{ inviteLinkText }}</text>
							</view>
							<button class="copy-btn" @tap="copyInviteLink">
								<uni-icons custom-prefix="iconfont" type="icon-copy" size="14" color="var(--th-accent-bright)"></uni-icons>
								<text class="copy-btn-text">{{ content.copyLink }}</text>
							</button>
						</view>
					</view>

					<text v-if="!userId" class="login-tip">{{ content.loginTip }}</text>

					<view class="divider"></view>

					<view class="share-channels">
						<view
							v-for="ch in shareChannels"
							:key="ch.key"
							class="share-channel"
							@tap="shareTo(ch.key)"
						>
							<view :class="['share-channel-icon', { 'is-square': ch.key === 'instagram' }]">
								<image class="share-channel-img" :src="ch.icon" mode="aspectFit"></image>
							</view>
							<text class="share-channel-label">{{ ch.label }}</text>
						</view>
					</view>
				</view>

				<view class="timeline-section">
					<!-- 标题行右侧装饰插图 -->
					<image class="timeline-head-art" src="/static/active/inviteBoxGift.webp" mode="aspectFit"></image>
					<view class="section-head">
						<view class="section-accent"></view>
						<text class="section-title">{{ $t('inviteChestActivity.milestoneTitle') }}</text>
					</view>

					<view v-if="visibleMilestones.length" class="timeline-list">
						<view
							v-for="(item, index) in visibleMilestones"
							:key="item.inviteNum + '-' + index"
							:class="['timeline-item', item.status, { claiming: claimingId === item.id }]"
							@tap="claimMilestone(item)"
						>
							<view class="timeline-line"></view>
							<view class="timeline-node">
								<uni-icons
									v-if="item.status === 'done'"
									type="checkmarkempty"
									size="15"
									color="var(--th-white)"
								></uni-icons>
								<view v-else-if="item.status === 'current'" class="current-ring"></view>
								<uni-icons
									v-else
									type="locked"
									size="13"
									color="rgba(var(--th-tx-rgb), 0.36)"
								></uni-icons>
							</view>
							<view class="timeline-card">
								<view class="timeline-left">
									<text class="timeline-title">
										{{ $t('inviteChestActivity.inviteN', { count: item.inviteNum }) }}
										<text v-if="item.status === 'current'" class="current-inline"> · {{ money(item.rewardMoney) }}</text>
									</text>
								</view>
								<text :class="['timeline-reward', item.status]">
									{{ timelineRightText(item) }}
								</text>
							</view>
						</view>
					</view>
					<view v-else class="milestone-empty">
						<uni-icons type="info" size="22" color="rgba(var(--th-gold-rgb), 0.72)"></uni-icons>
						<text>{{ $t('inviteChestActivity.emptyRewards') }}</text>
					</view>

					<view v-if="milestones.length > visibleCount" class="expand-btn" @tap="expanded = !expanded">
						<text>{{ expanded ? $t('inviteChestActivity.collapse') : $t('inviteChestActivity.expand', { count: milestones.length }) }}</text>
						<uni-icons :type="expanded ? 'up' : 'down'" size="14" color="rgba(var(--th-tx-rgb), 0.56)"></uni-icons>
					</view>
				</view>

				<view class="condition-card">
					<view class="condition-title-row">
						<!-- 金色六边形对勾徽章（内联 SVG 生成） -->
						<view class="condition-badge">
							<svg-icon name="hex-check" :size="40" class="condition-badge-svg" />
						</view>
						<text class="condition-title">{{ $t('inviteChestActivity.validTitle') }}</text>
					</view>
					<view class="condition-grid">
						<view class="condition-box">
							<view class="condition-icon">
								<svg-icon name="coins" :size="40" class="condition-icon-svg" />
							</view>
							<view class="condition-copy">
								<text class="condition-label">{{ depositConditionLabel }}</text>
								<text class="condition-value">&gt;= {{ money(depositNeed) }}</text>
							</view>
						</view>
						<view class="condition-box">
							<view class="condition-icon">
								<svg-icon name="card-check" :size="40" class="condition-icon-svg" />
							</view>
							<view class="condition-copy">
								<text class="condition-label">{{ $t('inviteChestActivity.betNeed') }}</text>
								<text class="condition-value">&gt;= {{ money(betNeed) }}</text>
							</view>
						</view>
					</view>
				</view>

				<view class="rules-card">
					<view class="section-head compact">
						<view class="section-accent"></view>
						<text class="section-title">{{ $t('inviteChestActivity.rulesTitle') }}</text>
					</view>
					<view class="rules-list">
						<view v-for="(section, index) in rulesList" :key="index" class="rule-section">
							<text class="rule-section-title">{{ section.title }}</text>
							<view v-if="section.body || (section.points && section.points.length)" class="rule-section-body">
								<text v-if="section.body" class="rule-body">{{ section.body }}</text>
								<view v-for="(point, pointIndex) in section.points" :key="pointIndex" class="rule-row">
									<view class="rule-dot"></view>
									<text class="rule-text">{{ point }}</text>
								</view>
							</view>
						</view>
					</view>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<invite-poster-modal
			:visible="qrModalVisible"
			:invite-link="inviteLink"
			:labels="posterLabels"
			@close="closeQrModal"
		/>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { getInviteConfig, getInviteReward } from '@/api/invite.js'
	import { getAuthSession } from '@/utils/auth-storage.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
	import siteConfig from '@/config/site.js'
	import { getLocale } from '@/i18n/index.js'
	import { getInvitePageContent } from '@/utils/invite-page-content.js'
	import InvitePosterModal from '@/components/invite-poster-modal/invite-poster-modal.vue'

	const INVITE_CHEST_ACTIVITY_ID = 1

	export default {
		name: 'InviteChestActiveDetail',
		components: { ActivitySwitcher, InvitePosterModal },
		data() {
			return {
				INVITE_CHEST_ACTIVITY_ID,
				activityTitle: '',
				betNeed: 0,
				depositNeed: 0,
				needFirstDeposit: false,
				milestones: [],
				effectiveInviteCount: 0,
				claimedCount: 0,
				claimingId: null,
				qrModalVisible: false,
				expanded: false,
				visibleCount: 5,
				userInfo: null,
				pageUrl: ''
			}
		},
		computed: {
			content() {
				return getInvitePageContent(getLocale())
			},
			displayTitle() {
				return this.activityTitle || this.$t('inviteChestActivity.title')
			},
			nextMilestone() {
				return this.milestones.find((item) => item.open === 1)
					|| this.milestones.find((item) => item.open === 0)
					|| this.milestones[this.milestones.length - 1]
					|| null
			},
			nextReward() {
				return this.nextMilestone ? this.nextMilestone.rewardMoney : 0
			},
			nextText() {
				if (!this.nextMilestone) return this.$t('inviteChestActivity.allUnlocked')
				const remain = Math.max(0, this.nextMilestone.inviteNum - this.effectiveInviteCount)
				return this.$t('inviteChestActivity.nextDesc', { count: remain })
			},
			visibleMilestones() {
				const source = this.expanded ? this.milestones : this.milestones.slice(0, this.visibleCount)
				return source.map((item) => {
					const remain = Math.max(0, item.inviteNum - this.effectiveInviteCount)
					let status = 'locked'
					if (item.open === 2) status = 'done'
					else if (this.nextMilestone && item.inviteNum === this.nextMilestone.inviteNum) status = 'current'
					return { ...item, remain, status }
				})
			},
			rulesList() {
				const list = this.$t('inviteChestActivity.rules.sections')
				return Array.isArray(list) ? list : []
			},
			depositConditionLabel() {
				return this.needFirstDeposit
					? this.$t('inviteChestActivity.firstDepositNeed')
					: this.$t('inviteChestActivity.depositNeed')
			},
			userId() {
				const user = this.userInfo || {}
				return user.id || user.userId || user.playerId || ''
			},
			inviteLinkText() {
				return this.userId ? this.inviteLink : '--'
			},
			inviteLink() {
				return this.buildInviteLink()
			},
			posterLabels() {
				return {
					posterTitle: this.content.posterTitle,
					posterSubtitle: this.content.posterSubtitle,
					generating: this.content.posterGenerating,
					retry: this.content.retry,
					save: this.content.saveQrImage,
					share: this.content.sharePoster,
					shareMessage: this.content.sharePromo,
					saved: this.content.qrSaved,
					saveFail: this.content.qrSaveFail,
					saveFailTitle: this.content.posterSaveFailTitle,
					saveFallback: this.content.posterSaveFallback,
					saveFallbackConfirm: this.content.posterSaveFallbackConfirm,
					shareFail: this.content.posterShareFail,
					shareUnsupported: this.content.posterShareUnsupported,
					imageLoadFail: this.content.posterImageLoadFail,
					qrGenerateFail: this.content.posterQrGenerateFail,
					exportFail: this.content.posterExportFail,
					generateFail: this.content.posterGenerateFail
				}
			},
			shareChannels() {
				return [
					{ key: 'more', icon: '/static/platform/all.svg', label: this.content.shareMore },
					{ key: 'whatsapp', icon: '/static/platform/whatsapp.svg', label: 'WhatsApp' },
					{ key: 'telegram', icon: '/static/platform/telegram.svg', label: 'Telegram' },
					{ key: 'facebook', icon: '/static/platform/facebook.svg', label: 'Facebook' },
					{ key: 'x', icon: '/static/platform/x.svg', label: 'X' },
					{ key: 'instagram', icon: '/static/platform/ins.svg', label: 'Instagram' }
				]
			}
		},
		created() {
			this.bootInviteChest((this.$route && this.$route.query) || {})
		},
		onLoad(options = {}) {
			this.bootInviteChest(options)
		},
		onShow() {
			this.userInfo = getAuthSession().userInfo || null
		},
		methods: {
			bootInviteChest(options = {}) {
				this.userInfo = getAuthSession().userInfo || null
				this.pageUrl = this.getCurrentPageUrl()
				const raw = options && options.title != null ? String(options.title) : ''
				let title = raw
				try {
					title = decodeURIComponent(raw)
				} catch (error) {
					title = raw
				}
				this.activityTitle = title || this.$t('inviteChestActivity.title')
				this.loadInviteConfig()
			},
			loadInviteConfig() {
				getInviteConfig()
					.then((data) => {
						this.applyInviteConfig(data || {})
					})
					.catch(() => {})
			},
			applyInviteConfig(config) {
				this.betNeed = this.numberValue(config.totalSum || 0)
				this.depositNeed = this.numberValue(config.depositSum || 0)
				this.needFirstDeposit = Boolean(config.needFirstDeposit)
				this.effectiveInviteCount = this.numberValue(config.validNum || 0)
				this.claimedCount = this.numberValue(config.clickNum || 0)
				const list = Array.isArray(config.data) ? config.data : []
				this.milestones = list
					.map((item) => ({
						id: item.id,
						open: Number(item.open || 0),
						inviteNum: this.numberValue(item.num),
						rewardMoney: this.numberValue(item.prize),
						dm: this.numberValue(item.dm)
					}))
					.filter((item) => item.inviteNum > 0)
					.sort((a, b) => a.inviteNum - b.inviteNum)
			},
			numberValue(value) {
				const num = Number(value)
				return Number.isFinite(num) ? num : 0
			},
			money(value) {
				const num = Number(value)
				const safe = Number.isFinite(num) ? num : 0
				return '$' + safe.toLocaleString('en-US', {
					minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
			},
			timelineRightText(item) {
				if (!item) return ''
				if (this.claimingId === item.id) return this.$t('common.loading')
				if (item.status === 'done') {
					return this.$t('inviteChestActivity.claimedAmount', { amount: this.money(item.rewardMoney) })
				}
				if (item.status === 'current') {
					if (item.open === 1) return this.$t('inviteChestActivity.readyOpen')
					return this.$t('inviteChestActivity.remainPeople', { count: item.remain })
				}
				return this.money(item.rewardMoney)
			},
			claimMilestone(item) {
				if (!item || item.open !== 1 || item.status !== 'current' || this.claimingId) return
				this.claimingId = item.id
				getInviteReward(item.id)
					.then(() => {
						uni.showToast({ title: this.$t('inviteChestActivity.claimSuccess'), icon: 'success' })
						this.loadInviteConfig()
					})
					.catch((error) => {
						uni.showToast({
							title: (error && error.message) || this.$t('inviteChestActivity.claimFail'),
							icon: 'none'
						})
					})
					.finally(() => {
						this.claimingId = null
					})
			},
			getCurrentPageUrl() {
				// #ifdef H5
				if (typeof window !== 'undefined' && window.location && window.location.href) {
					return window.location.href
				}
				// #endif
				return siteConfig.name || 'F78'
			},
			buildInviteLink() {
				if (!this.userId) return ''
				const source = String(this.pageUrl || '')
				if (/^https?:\/\//.test(source)) {
					try {
						const url = new URL(source)
						return `${url.origin}?inv=${encodeURIComponent(this.userId)}`
					} catch (error) {
						const origin = source.split('#')[0].split('?')[0].replace(/\/[^/]*$/, '')
						return `${origin}?inv=${encodeURIComponent(this.userId)}`
					}
				}
				return `${source}?inv=${encodeURIComponent(this.userId)}`
			},
			ensureInviteReady() {
				if (this.userId) return true
				uni.showToast({ title: this.content.needLogin, icon: 'none' })
				return false
			},
			openQrModal() {
				if (!this.ensureInviteReady()) return
				this.qrModalVisible = true
			},
			closeQrModal() {
				this.qrModalVisible = false
			},
			copyInviteLink() {
				if (!this.ensureInviteReady()) return
				this.copyText(this.inviteLink)
			},
			copyText(text) {
				uni.setClipboardData({
					data: text,
					success: () => {
						uni.showToast({ title: this.content.copied, icon: 'success' })
					}
				})
			},
			shareTo(key) {
				if (key === 'more') {
					this.openQrModal()
					return
				}
				if (!this.ensureInviteReady()) return
				const url = encodeURIComponent(this.inviteLink)
				const text = encodeURIComponent(this.content.sharePromo)
				let target = ''
				if (key === 'whatsapp') {
					target = `https://wa.me/?text=${text}%0A%0A${url}`
				} else if (key === 'telegram') {
					target = `https://telegram.me/share/url?url=${url}&text=${text}`
				} else if (key === 'facebook') {
					target = `https://www.facebook.com/sharer/sharer.php?u=${url}&t=${text}`
				} else if (key === 'x') {
					target = `https://x.com/intent/tweet?text=${text}&url=${url}`
				} else if (key === 'instagram') {
					this.copyText(this.content.sharePromo + '\n' + this.inviteLink)
					target = 'https://www.instagram.com/'
				}
				if (target) this.openExternal(target)
			},
			openExternal(url) {
				// #ifdef H5
				window.open(url, '_blank')
				return
				// #endif
				// #ifdef APP-PLUS
				plus.runtime.openURL(url)
				// #endif
			},
			goBack() {
				// 活动详情约定：返回落活动页（与注册礼等一致）
				startDualPageSlide('back')
				reLaunchWithProgress({ url: '/promotions' })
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
	.invite-chest-page {
		position: relative;
		min-height: var(--real-vh, 100%);
		background: var(--th-bg);
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background:
			radial-gradient(circle at 12% 0%, rgba(var(--th-accent-rgb), 0.18), transparent 30%),
			radial-gradient(circle at 94% 18%, rgba(var(--th-gold-rgb), 0.13), transparent 26%),
			linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 56%, var(--th-bg) 100%);
		pointer-events: none;
	}

	.page-header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		height: calc(118rpx + env(safe-area-inset-top));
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
		margin: 0;
		padding: 0;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.back-btn::after {
		display: none;
	}

	.header-copy {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.header-title {
		display: block;
		color: rgba(var(--th-ink-rgb), 0.96);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.15;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.header-subtitle {
		display: block;
		overflow: hidden;
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.header-switcher {
		flex-shrink: 0;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: var(--real-vh, 100%);
		min-height: 0;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(env(safe-area-inset-top) + 132rpx) 24rpx 0;
	}

	.next-card,
	.invite-code-card,
	.timeline-section,
	.condition-card,
	.rules-card {
		position: relative;
		box-sizing: border-box;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 22rpx;
		background: var(--th-card);
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.06);
	}

	/* 整卡金色调：先铺不透明深色底，再叠暖金 tint，避免透出页面底图导致字看不清 */
	.next-card {
		overflow: hidden;
		min-height: 278rpx;
		padding: 104rpx 28rpx 30rpx;
		border-color: rgba(var(--th-gold-rgb), 0.42);
		background:
			radial-gradient(circle at 82% 26%, rgba(var(--th-gold-rgb), 0.22), transparent 34%),
			linear-gradient(135deg, rgba(var(--th-gold-rgb), 0.16), rgba(8, 16, 10, 0.94) 58%, rgba(12, 20, 12, 0.96)),
			rgba(6, 14, 8, 0.96);
	}

	.next-glow {
		position: absolute;
		right: -88rpx;
		top: -92rpx;
		width: 300rpx;
		height: 300rpx;
		border-radius: 50%;
		background: radial-gradient(circle, rgba(var(--th-gold-rgb), 0.24), transparent 66%);
	}

	.next-hero-gift {
		position: absolute;
		right: -8rpx;
		top: 24rpx;
		width: 256rpx;
		height: 256rpx;
		opacity: 0.96;
		filter: drop-shadow(0 16rpx 24rpx rgba(var(--th-gold-rgb), 0.22));
	}

	/* 悬浮金色胶囊徽章：白圆底五角星 + 白字 */
	.next-badge {
		position: absolute;
		left: 28rpx;
		top: 24rpx;
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 8rpx 18rpx 8rpx 10rpx;
		border-radius: 999rpx;
		background: var(--th-gold);
		box-shadow: 0 6rpx 14rpx rgba(var(--th-gold-rgb), 0.35);
	}

	.next-badge-star {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: var(--th-white);
	}

	.next-badge-star-svg {
		display: block;
		width: 26rpx;
		height: 26rpx;
	}

	.next-badge-text {
		color: var(--th-white);
		font-size: 19rpx;
		font-weight: 950;
	}

	.next-main {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 104rpx;
		max-width: 68%;
		margin-top: 6rpx;
	}

	.next-copy {
		display: flex;
		flex-direction: column;
		gap: 2rpx;
		min-width: 0;
	}

	.next-desc {
		color: #ffffff;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1.22;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85), 0 0 10px rgba(0, 0, 0, 0.45);
	}

	.next-money {
		color: #f6d98a;
		font-size: 58rpx;
		font-weight: 950;
		line-height: 1.08;
		text-shadow: 0 2px 6px rgba(0, 0, 0, 0.75), 0 0 12px rgba(212, 175, 55, 0.35);
	}

	.next-stats {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18rpx;
		margin-top: 28rpx;
	}

	/* next 卡内的统计格：加深底色，保证标签/数值可读 */
	.stat-box {
		padding: 24rpx 22rpx;
		border: 1rpx solid rgba(246, 217, 138, 0.42);
		border-radius: 22rpx;
		background: rgba(4, 12, 8, 0.78);
	}

	.stat-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.stat-icon-svg {
		display: block;
		flex-shrink: 0;
		width: 30rpx;
		height: 30rpx;
		color: var(--th-accent-2);
	}

	/* 里程碑卡标题行右侧的装饰插图（卡片已 position:relative，绝对定位到右上角） */
	.timeline-head-art {
		position: absolute;
		right: -22rpx;
		top: -20rpx;
		width: 180rpx;
		height: 142rpx;
		pointer-events: none;
	}

	/* 条件格：左圆形图标 + 右标签/数值，金色调细边框 */
	.condition-box {
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 20rpx 18rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.35);
		border-radius: 18rpx;
		background: rgba(var(--th-gold-rgb), 0.06);
	}

	.condition-badge {
		display: flex;
		flex-shrink: 0;
	}

	.condition-badge-svg {
		display: block;
		width: 40rpx;
		height: 40rpx;
	}

	.condition-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent-2);
	}

	.condition-icon-svg {
		display: block;
		width: 40rpx;
		height: 40rpx;
	}

	.condition-copy {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.stat-label,
	.condition-label {
		color: rgba(255, 255, 255, 0.92);
		font-size: 20rpx;
		font-weight: 800;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.75);
	}

	.stat-value,
	.condition-value {
		display: block;
		margin-top: 8rpx;
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 950;
	}

	/* 统计数值提亮，避免融进背景 */
	.stat-value {
		color: #f6d98a;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
	}

	.invite-code-card {
		margin-top: 22rpx;
		padding: 26rpx 24rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 22rpx;
		background: var(--th-card);
	}

	.code-block,
	.link-block {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		min-width: 0;
	}

	.invite-field-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
		min-width: 0;
	}

	.copy-label {
		color: var(--th-tx-strong);
		font-size: 21rpx;
		font-weight: 900;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.link-value {
		display: block;
		flex: 1;
		min-width: 0;
		color: var(--th-tx-strong);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.35;
		word-break: break-all;
	}

	.invite-link-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.invite-link-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 84rpx;
		height: 84rpx;
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent-2);
	}

	.invite-link-badge-svg {
		display: block;
		width: 44rpx;
		height: 44rpx;
	}

	.invite-link-copywrap {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.copy-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		flex-shrink: 0;
		height: 58rpx;
		margin: 0;
		padding: 0 28rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.1);
		line-height: normal;
	}

	.copy-btn::after {
		display: none;
	}

	.copy-btn-text {
		color: var(--th-accent-bright);
		font-size: 22rpx;
		font-weight: 900;
		letter-spacing: 0.02em;
	}

	.divider {
		height: 1rpx;
		margin: 22rpx 0;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.login-tip {
		display: block;
		margin-top: 16rpx;
		color: rgba(var(--th-gold-rgb), 0.8);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.4;
	}

	.share-channels {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 10rpx;
	}

	.share-channel {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
	}

	.share-channel:active {
		opacity: 0.75;
	}

	.share-channel-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 76rpx;
		height: 76rpx;
		border-radius: 50%;
		box-shadow: 0 6rpx 18rpx rgba(var(--th-shadow-rgb), 0.3);
		overflow: hidden;
	}

	.share-channel-icon.is-square {
		border-radius: 18rpx;
	}

	.share-channel-img {
		width: 100%;
		height: 100%;
	}

	.share-channel-label {
		max-width: 100%;
		overflow: hidden;
		color: var(--th-tx-strong);
		font-size: 19rpx;
		font-weight: 700;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.timeline-section,
	.condition-card,
	.rules-card {
		margin-top: 22rpx;
		padding: 24rpx;
		background: var(--th-card);
	}

	.section-head {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-bottom: 20rpx;
	}

	.section-head.compact {
		margin-bottom: 14rpx;
	}

	.section-accent {
		width: 6rpx;
		height: 28rpx;
		border-radius: 999rpx;
		background: var(--th-gold);
	}

	.section-title {
		flex: 1;
		color: var(--th-tx-strong);
		font-size: 27rpx;
		font-weight: 950;
	}

	.timeline-list {
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.milestone-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		min-height: 156rpx;
		border: 1rpx dashed rgba(var(--th-gold-rgb), 0.26);
		border-radius: 16rpx;
		background: rgba(var(--th-dk-020c0a-rgb), 0.24);
		color: rgba(var(--th-tx-rgb), 0.6);
		font-size: 24rpx;
		font-weight: 800;
	}

	.timeline-item {
		position: relative;
		display: flex;
		align-items: center;
		gap: 18rpx;
		min-height: 76rpx;
	}

	.timeline-line {
		position: absolute;
		left: 19rpx;
		top: 50%;
		bottom: -38rpx;
		width: 2rpx;
		background: rgba(var(--th-steel-rgb), 0.18);
	}

	.timeline-item:last-child .timeline-line {
		display: none;
	}

	.timeline-node {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 38rpx;
		height: 38rpx;
		border-radius: 50%;
		border: 4rpx solid rgba(var(--th-steel-rgb), 0.28);
		background: rgba(var(--th-dk-020c0a-rgb), 0.92);
	}

	.timeline-item.done .timeline-node {
		border-color: var(--th-accent);
		background: var(--th-accent);
	}

	.timeline-item.current .timeline-node {
		border-color: var(--th-gold);
		background: rgba(var(--th-dk-07140e-rgb), 0.96);
		box-shadow: 0 0 0 6rpx rgba(var(--th-gold-rgb), 0.08);
	}

	.current-ring {
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
		background: var(--th-gold);
	}

	.timeline-card {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		min-width: 0;
		min-height: 62rpx;
		padding: 7rpx 0;
	}

	.timeline-item.current .timeline-card {
		min-height: 54rpx;
		padding: 10rpx 18rpx;
		border: 2rpx solid rgba(var(--th-gold-rgb), 0.78);
		border-radius: 16rpx;
		background: rgba(var(--th-gold-rgb), 0.06);
	}

	.timeline-item.current:not(.claiming) .timeline-card:active {
		transform: scale(0.992);
	}

	.timeline-item.claiming {
		opacity: 0.72;
		pointer-events: none;
	}

	.timeline-left {
		display: flex;
		flex-direction: column;
		gap: 5rpx;
	}

	.timeline-title {
		color: rgba(var(--th-tx-rgb), 0.86);
		font-size: 24rpx;
		font-weight: 900;
	}

	.timeline-item.done .timeline-title {
		color: rgba(var(--th-tx-rgb), 0.58);
	}

	.timeline-item.current .timeline-title {
		color: var(--th-tx-strong);
		font-size: 23rpx;
	}

	.current-inline {
		color: var(--th-tx-strong);
	}

	.timeline-reward {
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 900;
	}

	.timeline-reward.current {
		color: var(--th-gold);
		font-size: 20rpx;
	}

	.timeline-item.current .timeline-reward.current {
		padding: 7rpx 14rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent);
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-accent-rgb), 0.22);
	}

	.timeline-item.current.claiming .timeline-reward.current {
		color: var(--th-gold);
		background: rgba(var(--th-gold-rgb), 0.1);
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-gold-rgb), 0.2);
	}

	.timeline-reward.done {
		color: rgba(var(--th-tx-rgb), 0.42);
	}

	.timeline-reward.locked {
		color: rgba(var(--th-tx-rgb), 0.85);
	}

	.expand-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		margin-top: 10rpx;
		color: rgba(var(--th-tx-rgb), 0.62);
		font-size: 22rpx;
		font-weight: 900;
	}

	.condition-title-row {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-bottom: 18rpx;
	}

	.condition-title {
		color: var(--th-tx-strong);
		font-size: 27rpx;
		font-weight: 950;
	}

	.condition-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16rpx;
	}

	.condition-value {
		color: var(--th-accent-bright);
	}

	.rules-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.rule-section {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		padding: 18rpx 20rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.14);
		border-radius: 16rpx;
		background: rgba(var(--th-gold-rgb), 0.05);
	}

	.rule-section-title {
		padding-left: 14rpx;
		border-left: 5rpx solid rgba(var(--th-gold-rgb), 0.6);
		color: #f6d98a;
		font-size: 25rpx;
		font-weight: 900;
		line-height: 1.4;
	}

	.rule-section-body {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		padding-left: 19rpx;
	}

	.rule-body {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.6;
	}

	.rule-row {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
	}

	.rule-dot {
		width: 8rpx;
		height: 8rpx;
		margin-top: 14rpx;
		border-radius: 50%;
		background: rgba(var(--th-gold-rgb), 0.88);
	}

	.rule-text {
		flex: 1;
		color: rgba(var(--th-tx-rgb), 0.78);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.6;
	}

	.bottom-pad {
		height: calc(72rpx + env(safe-area-inset-bottom));
	}

</style>
