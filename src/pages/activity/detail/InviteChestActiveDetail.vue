<template>
	<!-- 弹层模式挂到 body：宿主的 tab-panel 带 transform（页面切换滑动），
	     会让 position: fixed 变成相对那块面板定位，弹层铺不满屏。
	     路由页模式（popup=false）不用 teleport，保持原渲染位置 -->
	<teleport to="body" :disabled="!popup">
	<view :class="['ic-layer', popup && 'is-popup', popup && closing && 'is-closing']">
		<view v-if="popup" class="ic-mask" @tap="closeSheet"></view>
	<view :class="['invite-chest-page', popup && 'is-sheet']">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="popup ? closeSheet() : goBack()">
				<uni-icons :type="popup ? 'closeempty' : 'left'" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<text class="header-title">{{ displayTitle }}</text>
			<button class="help-btn" @tap="scrollToRules">?</button>
		</view>

		<scroll-view scroll-y class="content-scroll" :scroll-into-view="scrollTarget" scroll-with-animation>
			<view class="page-content">
				<!-- ── 主视觉：整幅场景图 bg_home.avif 当背景，标题/横幅在上，按钮在宝箱下方的草地上 ── -->
				<view class="hero">
					<view class="hero-scene"></view>
					<view class="hero-shade"></view>

					<view class="hero-title">
						<text class="hero-title-top">{{ $t('inviteChestActivity.heroTop') }}</text>
						<text class="hero-title-bottom">{{ $t('inviteChestActivity.heroBottom') }}</text>
					</view>

					<view class="hero-ribbon">
						<text class="ribbon-line">{{ ribbonText }}</text>
					</view>

					<!-- 宝箱本身就在背景图里，这里只负责把按钮顶到图下方的草地上 -->
					<view class="hero-gap"></view>

					<!-- 主按钮：可领取 → 冰蓝实心「Abrir」；否则用参考图的暗纹禁用态 -->
					<view :class="['open-btn', { 'is-idle': !canClaimNow }]" @tap="onOpenTap">
						<template v-if="canClaimNow">
							<image class="open-btn-key" src="/static/active/invite-chest/icon-keys.webp" mode="aspectFit"></image>
							<text class="open-btn-text">{{ $t('inviteChestActivity.openChest') }}</text>
							<text class="open-btn-amount">{{ money(nextReward) }}</text>
						</template>
						<template v-else>
							<text class="open-btn-text is-dim">{{ idleButtonText }}</text>
						</template>
					</view>
				</view>

				<!-- ── 我的物品：两行入口（邀请取钥匙 / 我的链接） ── -->
				<view class="panel items-panel">
					<view class="panel-head">
						<text class="panel-title">{{ $t('inviteChestActivity.itemsTitle') }}</text>
						<text class="panel-link" @tap="scrollToMilestones">{{ $t('inviteChestActivity.milestoneTitle') }} ›</text>
					</view>

					<view class="item-row" @tap="openQrModal">
						<view class="item-icon">
							<image class="item-icon-img" src="/static/active/invite-chest/icon-keys.webp" mode="aspectFit"></image>
						</view>
						<view class="item-copy">
							<text class="item-title">{{ $t('inviteChestActivity.getKeys') }}</text>
							<text class="item-desc">{{ $t('inviteChestActivity.getKeysDesc') }}</text>
						</view>
						<view class="item-badge">{{ effectiveInviteCount }}</view>
						<view class="item-arrow"></view>
					</view>

					<view class="item-row" @tap="copyInviteLink">
						<view class="item-icon">
							<image class="item-icon-img" src="/static/active/invite-chest/icon-shards.webp" mode="aspectFit"></image>
						</view>
						<view class="item-copy">
							<text class="item-title">{{ $t('inviteChestActivity.linkRowTitle') }}</text>
							<text class="item-desc item-desc-link">{{ inviteLinkText }}</text>
						</view>
						<view class="item-copy-btn">{{ $t('inviteChestActivity.copyShort') }}</view>
					</view>

					<text v-if="!userId" class="login-tip">{{ content.loginTip }}</text>

					<view class="share-block">
						<text class="share-block-title">{{ $t('inviteChestActivity.shareTitle') }}</text>
						<view class="share-channels">
							<view
								v-for="ch in shareChannels"
								:key="ch.key"
								class="share-channel"
								@tap="shareTo(ch.key)"
							>
								<view class="share-channel-icon">
									<image class="share-channel-img" :src="ch.icon" mode="aspectFit"></image>
								</view>
								<text class="share-channel-label">{{ ch.label }}</text>
							</view>
						</view>
					</view>
				</view>

				<!-- ── 奖励阶梯：进度 + 横扫宝箱卡（参考图的卡牌收集区） ── -->
				<view id="milestone-anchor" class="panel milestone-panel">
					<view class="ms-head">
						<view class="ms-head-left">
							<text class="ms-title">{{ milestoneHeadTitle }}</text>
							<text class="ms-amount">{{ money(nextReward) }}</text>
						</view>
						<view :class="['ms-claim', { 'is-idle': !canClaimNow }]" @tap="onClaimNext">
							{{ claimingId ? $t('common.loading') : $t('inviteChestActivity.readyOpen') }}
						</view>
					</view>

					<view class="ms-progress-row">
						<view class="ms-progress">
							<view class="ms-progress-fill" :style="{ width: progressPercent + '%' }"></view>
						</view>
						<text class="ms-progress-text">{{ receivedText }}</text>
					</view>

					<view v-if="milestoneCards.length" class="ms-strip-wrap">
					<scroll-view scroll-x class="ms-strip">
						<view class="ms-track">
							<view
								v-for="(item, index) in milestoneCards"
								:key="item.id || index"
								:class="['ms-card', 'is-' + item.status]"
								@tap="claimMilestone(item)"
							>
								<view class="ms-card-art">
									<image class="ms-card-chest" src="/static/active/invite-chest/chest-small.webp" mode="aspectFit"></image>
									<view v-if="item.status === 'locked'" class="ms-card-lock">
										<image class="ms-card-lock-img" src="/static/active/invite-chest/icon-lock.webp" mode="aspectFit"></image>
									</view>
									<view v-if="item.status === 'done'" class="ms-card-check">✓</view>
								</view>
								<text class="ms-card-need">{{ $t('inviteChestActivity.inviteN', { count: item.inviteNum }) }}</text>
								<text class="ms-card-amount">{{ money(item.rewardMoney) }}</text>
								<text class="ms-card-state">{{ item.stateText }}</text>
							</view>
						</view>
					</scroll-view>
					</view>
					<view v-else class="milestone-empty">
						<uni-icons type="info" size="22" color="rgba(125, 221, 255, 0.7)"></uni-icons>
						<text class="milestone-empty-text">{{ $t('inviteChestActivity.emptyRewards') }}</text>
					</view>
				</view>

				<!-- ── 有效条件 ── -->
				<view class="panel cond-panel">
					<view class="panel-head">
						<view class="panel-mark"></view>
						<text class="panel-title">{{ $t('inviteChestActivity.validTitle') }}</text>
					</view>
					<view class="cond-grid">
						<view class="cond-box">
							<view class="cond-icon">
								<svg-icon name="coins" :size="38" class="cond-icon-svg" />
							</view>
							<text class="cond-label">{{ depositConditionLabel }}</text>
							<text class="cond-value">≥ {{ money(depositNeed) }}</text>
						</view>
						<view class="cond-box">
							<view class="cond-icon">
								<svg-icon name="card-check" :size="38" class="cond-icon-svg" />
							</view>
							<text class="cond-label">{{ $t('inviteChestActivity.betNeed') }}</text>
							<text class="cond-value">≥ {{ money(betNeed) }}</text>
						</view>
					</view>
				</view>

				<!-- ── 规则 ── -->
				<view id="rules-anchor" class="panel rules-panel">
					<view class="panel-head" @tap="rulesOpen = !rulesOpen">
						<view class="panel-mark"></view>
						<text class="panel-title">{{ $t('inviteChestActivity.rulesTitle') }}</text>
						<text class="panel-toggle">{{ rulesOpen ? $t('inviteChestActivity.collapse') : $t('inviteChestActivity.expandRulesShort') }}</text>
						<view :class="['panel-chevron', { 'is-open': rulesOpen }]"></view>
					</view>
					<view v-if="rulesOpen" class="rules-list">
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

		<!-- 底部固定 CTA：参考图那颗冰蓝胶囊，两侧箭头是「继续邀请」的暗示 -->
		<view class="fixed-cta">
			<view class="cta-chevron"></view>
			<view class="cta-pill" @tap="openQrModal">
				<image class="cta-pill-icon" src="/static/active/invite-chest/icon-keys.webp" mode="aspectFit"></image>
				<text class="cta-pill-text">{{ $t('inviteChestActivity.inviteCta') }}</text>
			</view>
			<view class="cta-chevron is-right"></view>
		</view>

		<invite-poster-modal
			:visible="qrModalVisible"
			:invite-link="inviteLink"
			:labels="posterLabels"
			@close="closeQrModal"
		/>
	</view>
	</view>
	</teleport>
</template>

<script>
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
		components: { InvitePosterModal },
		/* popup = 作为弹层使用（首页活动横幅点开）：不自带页面栈，
		   关闭只 emit('close') 交给宿主卸载；路由页直接用地址打开时不传，关掉走返回 */
		props: {
			popup: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				INVITE_CHEST_ACTIVITY_ID,
				closing: false,
				activityTitle: '',
				betNeed: 0,
				depositNeed: 0,
				needFirstDeposit: false,
				milestones: [],
				effectiveInviteCount: 0,
				claimedCount: 0,
				claimingId: null,
				qrModalVisible: false,
				rulesOpen: false,
				scrollTarget: '',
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
			// 可领取的那一档（open === 1）：主按钮和「Reclamar」都指向它
			claimableMilestone() {
				return this.milestones.find((item) => item.open === 1) || null
			},
			canClaimNow() {
				return Boolean(this.claimableMilestone)
			},
			// 当前正在爬的那一档：已解锁但没领的优先，其次第一个未解锁的
			nextMilestone() {
				return this.claimableMilestone
					|| this.milestones.find((item) => item.open === 0)
					|| this.milestones[this.milestones.length - 1]
					|| null
			},
			nextReward() {
				return this.nextMilestone ? this.nextMilestone.rewardMoney : 0
			},
			// 阶梯顶端的标题：能领就写「已解锁」，否则写「下一档」
			milestoneHeadTitle() {
				if (this.canClaimNow) return this.$t('inviteChestActivity.unlockedReward')
				if (this.allClaimed) return this.$t('inviteChestActivity.allUnlocked')
				return this.$t('inviteChestActivity.nextPrize')
			},
			allClaimed() {
				return this.milestones.length > 0 && this.claimedCount >= this.milestones.length
			},
			// 丝带上那句「最高可拿」：取所有档位里的最大金额
			ribbonText() {
				const max = this.milestones.reduce((acc, item) => Math.max(acc, Number(item.rewardMoney) || 0), 0)
				if (!max) return this.$t('inviteChestActivity.ribbonPlain')
				return this.$t('inviteChestActivity.ribbon', { amount: this.money(max) })
			},
			idleButtonText() {
				if (this.allClaimed) return this.$t('inviteChestActivity.openAllDone')
				return this.$t('inviteChestActivity.openChest')
			},
			// 进度条：距下一档还差多少（已达成的那档按 100%）
			progressPercent() {
				const next = this.nextMilestone
				if (!next || !next.inviteNum) return 0
				if (this.effectiveInviteCount >= next.inviteNum) return 100
				return Math.max(2, Math.min(100, Math.round((this.effectiveInviteCount / next.inviteNum) * 100)))
			},
			receivedText() {
				return this.$t('inviteChestActivity.received', {
					done: this.claimedCount,
					total: this.milestones.length
				})
			},
			milestoneCards() {
				return this.milestones.map((item) => {
					let status = 'locked'
					if (item.open === 2) status = 'done'
					else if (item.open === 1) status = 'claim'
					const remain = Math.max(0, item.inviteNum - this.effectiveInviteCount)
					const lockKey = remain === 1 ? 'inviteChestActivity.lockedTagOne' : 'inviteChestActivity.lockedTag'
					let stateText = this.$t(lockKey, { count: remain })
					if (status === 'done') stateText = this.$t('inviteChestActivity.claimedTag')
					if (status === 'claim') stateText = this.$t('inviteChestActivity.unlocked')
					return { ...item, status, remain, stateText }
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
			// 主按钮：能领就领，不能领就滚到阶梯说明差多少（比放一个死按钮有用）
			onOpenTap() {
				if (this.canClaimNow) {
					this.claimMilestone(this.claimableMilestone)
					return
				}
				this.scrollToMilestones()
			},
			onClaimNext() {
				if (!this.canClaimNow || this.claimingId) return
				this.claimMilestone(this.claimableMilestone)
			},
			scrollToMilestones() {
				this.jumpTo('milestone-anchor')
			},
			scrollToRules() {
				// 折叠状态下滚过去只会看到一行标题，先把内容摊开
				this.rulesOpen = true
				this.$nextTick(() => {
					this.jumpTo('rules-anchor')
				})
			},
			jumpTo(anchor) {
				// scroll-into-view 只在值变化时触发，先清空再设
				this.scrollTarget = ''
				this.$nextTick(() => {
					this.scrollTarget = anchor
					setTimeout(() => {
						this.scrollTarget = ''
					}, 600)
				})
			},
			claimMilestone(item) {
				if (!item || item.open !== 1 || this.claimingId) return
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
				return siteConfig.name || 'OROV'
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
			/* 关闭：先播下滑退场（200ms）再收尾。
			   弹层模式只 emit('close')，不碰路由——关掉还停在首页原位置；
			   路由页模式（外部链接直接打开）才返回 */
			closeSheet() {
				if (this.closing) return
				this.closing = true
				clearTimeout(this._closeTimer)
				this._closeTimer = setTimeout(() => {
					this._closeTimer = null
					if (this.popup) {
						this.$emit('close')
						this.closing = false
						return
					}
					this.goBack()
				}, 200)
			},
			goBack() {
				// 活动详情约定：返回落首页
				startDualPageSlide('back')
				reLaunchWithProgress({ url: '/home' })
			}
		},
		beforeUnmount() {
			clearTimeout(this._closeTimer)
		}
	}
</script>

<style>
	page {
		background: #080B14;
	}
</style>

<style scoped>
	/* ══════════════════════════════════════════════════════════════════
	   弹层模式（popup = true，首页活动横幅点开时用）
	     - 不跳页：组件挂在首页里，transform 从底部滑出，占满整屏
	     - 关闭只 emit('close')，宿主卸载即回到原位置，页面栈不动
	     - 路由页模式（外链直接打开）不加 .is-popup，保持原样
	   ══════════════════════════════════════════════════════════════════ */
	.ic-layer.is-popup {
		position: fixed;
		inset: 0;
		/* 压过首页 PWA 安装条（101）和 tabbar */
		z-index: 300;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		background: rgba(0, 0, 0, 0.55);
		animation: ic-mask-in 0.24s ease both;
	}

	.ic-layer.is-popup .ic-mask {
		position: absolute;
		inset: 0;
		z-index: 0;
	}

	.ic-layer.is-popup .invite-chest-page {
		position: relative;
		z-index: 1;
		height: 100%;
		min-height: 0;
		animation: ic-sheet-up 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
		will-change: transform;
	}

	/* 退场：面板下滑 + 遮罩淡出，时长和 closeSheet 里 200ms 的定时器对齐 */
	.ic-layer.is-popup.is-closing {
		animation: ic-mask-out 0.2s ease both;
	}

	.ic-layer.is-popup.is-closing .invite-chest-page {
		animation: ic-sheet-down 0.2s cubic-bezier(0.4, 0, 1, 1) both;
	}

	@keyframes ic-mask-in {
		from { background: rgba(0, 0, 0, 0); }
		to { background: rgba(0, 0, 0, 0.55); }
	}

	@keyframes ic-mask-out {
		from { background: rgba(0, 0, 0, 0.55); }
		to { background: rgba(0, 0, 0, 0); }
	}

	@keyframes ic-sheet-up {
		from { transform: translateY(100%); }
		to { transform: translateY(0); }
	}

	@keyframes ic-sheet-down {
		from { transform: translateY(0); }
		to { transform: translateY(100%); }
	}

	/* ══════════════════════════════════════════════════════════════════
	   邀请宝箱 · 参考 eluck 的「Caja Misteriosa de Estrellas」重做
	   配色统一到午夜蓝 / 冰蓝：
	     底 #080B14 / 面板 #1B2C49→#101A2E / 强调 冰蓝 #7DDDFF / 金额 亮蓝 #63E2FB
	   参考图真正值得学的是信息节奏：
	     全屏主视觉（3D 标题 + 丝带 + 宝箱 + 大按钮）→ 两行入口 → 卡牌阶梯 → 底部胶囊 CTA
	   ══════════════════════════════════════════════════════════════════ */
	.invite-chest-page {
		position: relative;
		min-height: var(--real-vh, 100%);
		background: #080B14;
		color: #A6EEFF;
		overflow: hidden;
		--th-bg: #080B14;
		--th-bg-rgb: 8, 11, 20;
		--th-panel-rgb: 27, 44, 73;
		--th-tx-rgb: 220, 238, 255;
		--th-tx: #DCEEFF;
		--th-tx-strong: #F0FAFF;
		--th-gold-rgb: 99, 226, 251;
		--th-gold: #63E2FB;
		--th-accent-rgb: 125, 221, 255;
		--th-accent: #7DDDFF;
		--th-accent-2: #A6EEFF;
		--ic-bg: #080B14;
		--ic-panel-top: #1B2C49;
		--ic-panel-bottom: #101A2E;
		--ic-lime: #7DDDFF;
		--ic-lime-deep: #57D6FF;
		--ic-gold: #63E2FB;
		--ic-text: #DCEEFF;
		--ic-sub: #9BB8CC;
	}

	/* 背景必须压过 theme.css 末尾那条全站兜底：
	   html .page-bg.page-bg { …!important } 特异性 (0,2,1)，
	   这里用 html .invite-chest-page > .page-bg.page-bg（(0,3,1) + 双写类名）才压得住。 */
	html .invite-chest-page > .page-bg.page-bg {
		background-color: #080B14 !important;
		background-image:
			radial-gradient(78% 30% at 50% -6%, rgba(125, 221, 255, 0.16) 0%, rgba(63, 145, 204, 0.05) 40%, rgba(0, 0, 0, 0) 72%),
			radial-gradient(60% 26% at 96% 30%, rgba(125, 221, 255, 0.07) 0%, rgba(0, 0, 0, 0) 76%),
			radial-gradient(90% 30% at 4% 78%, rgba(27, 44, 73, 0.16) 0%, rgba(0, 0, 0, 0) 74%),
			linear-gradient(180deg, #101A2E 0%, #080B14 30%, #080B14 68%, #050914 100%) !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
	}

	.page-bg {
		position: fixed;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 0;
		pointer-events: none;
	}

	/* ── 页头：透明压在主视觉上，参考图就是「返回/关闭浮在图上」 ── */
	html .invite-chest-page .page-header.page-header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		box-sizing: border-box;
		height: calc(112rpx + env(safe-area-inset-top));
		padding: calc(20rpx + env(safe-area-inset-top)) 24rpx 16rpx;
		border-width: 0 !important;
		background-color: transparent !important;
		background-image: linear-gradient(180deg, rgba(8, 11, 20, 0.72) 0%, rgba(8, 11, 20, 0) 100%) !important;
		box-shadow: none !important;
	}

	.back-btn,
	.help-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 64rpx;
		height: 64rpx;
		margin: 0;
		padding: 0;
		border: 1rpx solid rgba(125, 221, 255, 0.22);
		border-radius: 50%;
		background: rgba(125, 221, 255, 0.12);
	}

	.back-btn::after,
	.help-btn::after {
		display: none;
	}

	.help-btn {
		color: #7DDDFF;
		font-size: 30rpx;
		font-weight: 800;
		line-height: 1;
	}

	html .invite-chest-page .page-header .header-title {
		flex: 1;
		margin: 0 16rpx;
		color: rgba(166, 238, 255, 0.92) !important;
		font-size: 27rpx !important;
		font-weight: 700 !important;
		letter-spacing: 0.6rpx !important;
		line-height: 1.2;
		text-align: center;
		text-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.6) !important;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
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
		padding: 0 22rpx;
	}

	/* ── 主视觉 ──
	   整幅场景图当背景，内容按「标题/横幅在上 → 宝箱（在图里）→ 按钮在下」布局。
	   图上宝箱在竖向 31%~59%（342~650rpx），若图从 0 开始铺，标题和横幅会把宝箱压住；
	   所以图整体下移 120rpx（宝箱 462~770rpx），横幅底 406rpx 与宝箱之间留 56rpx 空气，
	   同时让开浮层页头的高度，标题不会再钻到页头底下。 */
	.hero {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		/* 撑满整宽：.page-content 有 22rpx 内边距，这里用负边距把背景铺到屏幕两边 */
		margin: 0 -22rpx;
		/* 高度 = 宝箱底(770) + 按钮上间隙(16) + 按钮(124) + 底留白(56)：
		   取到宝箱下沿刚好收住，按钮才贴着宝箱，不会隔着一大片蓝毯。
		   高度要跟着安全区走，否则刘海屏上文字整体下移、而背景图钉在顶部，标题会压到宝箱。
		   注意 padding-top 必须 ≥ 页头高度（112rpx）+ 空隙，否则标题会被浮层页头的渐变压住。 */
		height: calc(966rpx + env(safe-area-inset-top));
		padding: calc(env(safe-area-inset-top) + 140rpx) 22rpx 56rpx;
		overflow: hidden;
		background: #080B14;
	}

	.hero-scene {
		position: absolute;
		top: env(safe-area-inset-top);
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 0;
		pointer-events: none;
		background-image: url('/static/active/invite-chest/bg_home.avif');
		background-repeat: no-repeat;
		/* 图整体下移 120rpx：宝箱顶 342→462rpx，既让开上方横幅，
		   也给浮层页头（112rpx）留出走道，标题不会再被页头渐变压住。
		   左右铺满，多出的高度由 .hero 的 overflow 裁掉 */
		background-position: center 120rpx;
		/* 100% auto：宽度铺满、按原比例出高度（1104rpx），比 hero 高出的部分自然被裁 */
		background-size: 100% auto;
	}

	/* 场景原图是翡翠绿宝箱 + 草地，这里用 color 混合统一染成午夜蓝，保留原图明暗和金属高光 */
	.hero-scene::after {
		content: '';
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		background: #2E7FD1;
		mix-blend-mode: color;
		opacity: 0.72;
	}

	/* 顶部压暗：标题正好压在光束起点和飘浮卡牌上，不垫一层会花。
	   只在最上面 420rpx 渐变到透明，别把画面整体压灰。 */
	.hero-shade {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		z-index: 1;
		height: 420rpx;
		pointer-events: none;
		background: linear-gradient(
			180deg,
			rgba(8, 11, 20, 0.92) 0%,
			rgba(8, 11, 20, 0.72) 38%,
			rgba(8, 11, 20, 0) 100%
		);
	}

	/* 底部收口：草地是整图最亮的一块，直接切到下面面板会留下一条硬边。
	   只压最下面 118rpx——按钮现在离宝箱只有 16rpx，渐变太高会把按钮整块拖进暗部。 */
	.hero::after {
		content: '';
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 1;
		height: 118rpx;
		pointer-events: none;
		background: linear-gradient(180deg, rgba(8, 11, 20, 0) 0%, rgba(8, 11, 20, 0.62) 58%, #080B14 100%);
	}

	/* 把按钮顶到图上宝箱下方的草地位置（宝箱在图的竖向 31%~59%） */
	.hero-gap {
		flex: 1;
	}

	.hero-title {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	/* 3D 标题：靠描边 + 逐级 text-shadow 堆出厚度（参考图的标题是一张渲染好的 logo 图） */
	.hero-title-top {
		display: block;
		color: #B8F5FF;
		font-size: 78rpx;
		font-weight: 900;
		line-height: 1.02;
		letter-spacing: 2rpx;
		-webkit-text-stroke: 2rpx #101A2E;
		text-shadow:
			0 4rpx 0 #1B2C49,
			0 8rpx 0 #101A2E,
			0 12rpx 22rpx rgba(0, 0, 0, 0.7),
			0 0 40rpx rgba(125, 221, 255, 0.35);
	}

	.hero-title-bottom {
		display: block;
		margin-top: 2rpx;
		color: #E8F4FF;
		font-size: 62rpx;
		font-weight: 900;
		line-height: 1.04;
		letter-spacing: 1rpx;
		-webkit-text-stroke: 2rpx #1B2C49;
		text-shadow:
			0 4rpx 0 #3F91CC,
			0 8rpx 0 #1B2C49,
			0 12rpx 20rpx rgba(0, 0, 0, 0.66),
			0 0 30rpx rgba(166, 238, 255, 0.22);
	}

	/* 丝带：原图是亮绿贴图，改成纯 CSS 冰蓝折角丝带，避免残留绿色素材 */
	.hero-ribbon {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 660rpx;
		min-height: 112rpx;
		margin-top: 8rpx;
		padding: 6rpx 84rpx;
		background: linear-gradient(180deg, #B8F5FF 0%, #7DDDFF 46%, #3F91CC 100%);
		clip-path: polygon(0 14%, 95% 0, 100% 50%, 95% 100%, 5% 86%, 0 50%);
		filter: drop-shadow(0 8rpx 14rpx rgba(2, 8, 20, 0.42));
	}

	.ribbon-line {
		color: #080B14;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.25;
		letter-spacing: 0.2rpx;
		text-align: center;
	}

	/* 主按钮：可领取态是冰蓝实心 + 深墨字；禁用态换成参考图的暗纹按钮贴图 */
	.open-btn {
		position: relative;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 556rpx;
		height: 124rpx;
		margin-top: 2rpx;
		border-radius: 20rpx;
		border: 1rpx solid rgba(166, 238, 255, 0.5);
		background: linear-gradient(180deg, #A6EEFF 0%, #7DDDFF 52%, #3F91CC 100%);
		box-shadow:
			inset 0 2rpx 0 rgba(255, 255, 255, 0.55),
			0 12rpx 26rpx -8rpx rgba(125, 221, 255, 0.5);
	}

	.open-btn:active {
		transform: translateY(1rpx);
	}

	/* 禁用态：原图是灰色塑料贴图，改成深蓝磨砂 + 细冰蓝描边，融进整体主题 */
	.open-btn.is-idle {
		border-color: rgba(125, 221, 255, 0.28);
		background: linear-gradient(180deg, #1B2C49 0%, #101A2E 100%);
		box-shadow:
			inset 0 2rpx 0 rgba(166, 238, 255, 0.08),
			0 10rpx 22rpx -10rpx rgba(2, 8, 20, 0.8);
		filter: none;
	}

	.open-btn-key {
		width: 40rpx;
		height: 40rpx;
		margin-right: 14rpx;
		filter: hue-rotate(180deg) saturate(0.9) brightness(1.05);
	}

	.open-btn-text {
		color: #080B14;
		font-size: 38rpx;
		font-weight: 900;
		letter-spacing: 1rpx;
	}

	.open-btn-text.is-dim {
		color: rgba(166, 238, 255, 0.62);
		font-size: 30rpx;
		font-weight: 700;
		letter-spacing: 0.4rpx;
	}

	.open-btn-amount {
		margin-left: 14rpx;
		color: #0C1B2F;
		font-size: 32rpx;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
	}

	/* ── 面板通用：黑色外圈 + 深蓝面，是参考图最明显的材质特征 ── */
	.panel {
		position: relative;
		box-sizing: border-box;
		margin-bottom: 24rpx;
		padding: 22rpx 20rpx;
		border-radius: 26rpx;
		border: 1rpx solid rgba(166, 238, 255, 0.1);
		background: linear-gradient(180deg, var(--ic-panel-top) 0%, var(--ic-panel-bottom) 100%);
		box-shadow:
			0 0 0 6rpx #050914,
			0 18rpx 34rpx -22rpx rgba(0, 0, 0, 0.95),
			inset 0 1rpx 0 rgba(166, 238, 255, 0.07);
	}

	.panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 6rpx 6rpx;
	}

	.panel-mark {
		width: 6rpx;
		height: 26rpx;
		margin-right: 12rpx;
		border-radius: 4rpx;
		background: linear-gradient(180deg, #A6EEFF 0%, #3F91CC 100%);
		box-shadow: 0 0 12rpx rgba(125, 221, 255, 0.5);
	}

	.panel-title {
		flex: 1;
		color: var(--ic-lime);
		font-size: 31rpx;
		font-weight: 900;
		letter-spacing: 0.4rpx;
		line-height: 1.2;
		text-shadow: 0 0 18rpx rgba(125, 221, 255, 0.28);
	}

	.panel-link {
		flex: none;
		color: rgba(125, 221, 255, 0.78);
		font-size: 22rpx;
		font-weight: 600;
	}

	/* ── 我的物品 ── */
	.item-row {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		margin-top: 14rpx;
		padding: 18rpx;
		border-radius: 18rpx;
		border: 1rpx solid rgba(166, 238, 255, 0.08);
		background: linear-gradient(180deg, #101A2E 0%, #080B14 100%);
	}

	.item-row:active {
		background: linear-gradient(180deg, #101A2E 0%, #101A2E 100%);
	}

	.item-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 68rpx;
		height: 68rpx;
		margin-right: 18rpx;
		border-radius: 16rpx;
		border: 1rpx solid rgba(125, 221, 255, 0.16);
		background: linear-gradient(180deg, #1B2C49 0%, #101A2E 100%);
	}

	.item-icon-img {
		width: 40rpx;
		height: 40rpx;
	}

	.item-copy {
		flex: 1;
		min-width: 0;
	}

	.item-title {
		display: block;
		color: #A6EEFF;
		font-size: 27rpx;
		font-weight: 800;
		line-height: 1.25;
	}

	.item-desc {
		display: block;
		margin-top: 4rpx;
		color: var(--ic-sub);
		font-size: 21rpx;
		font-weight: 400;
		line-height: 1.35;
	}

	.item-desc-link {
		color: rgba(166, 238, 255, 0.82);
		font-family: 'SF Mono', Menlo, Consolas, monospace;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.item-badge {
		flex: none;
		min-width: 56rpx;
		margin-left: 12rpx;
		padding: 10rpx 14rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(125, 221, 255, 0.28);
		background: rgba(125, 221, 255, 0.12);
		color: var(--ic-lime);
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	.item-copy-btn {
		flex: none;
		margin-left: 12rpx;
		padding: 14rpx 22rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(125, 221, 255, 0.34);
		background: linear-gradient(180deg, rgba(125, 221, 255, 0.2) 0%, rgba(63, 145, 204, 0.1) 100%);
		color: #A6EEFF;
		font-size: 21rpx;
		font-weight: 800;
		line-height: 1;
	}

	/* 右侧箭头用两条边框拼，不用图片 */
	.item-arrow {
		flex: none;
		width: 12rpx;
		height: 12rpx;
		margin-left: 16rpx;
		border-top: 3rpx solid rgba(125, 221, 255, 0.7);
		border-right: 3rpx solid rgba(125, 221, 255, 0.7);
		transform: rotate(45deg);
	}

	.login-tip {
		display: block;
		padding: 14rpx 6rpx 0;
		color: rgba(78, 171, 237, 0.86);
		font-size: 21rpx;
	}

	.share-block {
		margin-top: 20rpx;
		padding-top: 18rpx;
		border-top: 1rpx solid rgba(166, 238, 255, 0.08);
	}

	.share-block-title {
		display: block;
		padding: 0 6rpx 14rpx;
		color: rgba(166, 238, 255, 0.52);
		font-size: 21rpx;
		font-weight: 600;
		letter-spacing: 0.4rpx;
	}

	.share-channels {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
	}

	.share-channel {
		display: flex;
		flex-direction: column;
		align-items: center;
		flex: 1;
	}

	.share-channel-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 76rpx;
		height: 76rpx;
		border-radius: 22rpx;
		border: 1rpx solid rgba(166, 238, 255, 0.1);
		background: rgba(255, 255, 255, 0.05);
	}

	.share-channel-img {
		width: 44rpx;
		height: 44rpx;
	}

	.share-channel-label {
		display: block;
		margin-top: 8rpx;
		color: rgba(166, 238, 255, 0.5);
		font-size: 18rpx;
		line-height: 1.2;
	}

	/* ── 奖励阶梯 ── */
	.ms-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 2rpx 4rpx 0;
	}

	.ms-head-left {
		flex: 1;
		min-width: 0;
	}

	.ms-title {
		display: block;
		color: #A6EEFF;
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.ms-amount {
		display: block;
		margin-top: 4rpx;
		color: var(--ic-gold);
		font-size: 42rpx;
		font-weight: 900;
		line-height: 1.1;
		letter-spacing: 0.5rpx;
		font-variant-numeric: tabular-nums;
		text-shadow: 0 0 22rpx rgba(78, 171, 237, 0.3);
	}

	.ms-claim {
		flex: none;
		margin-left: 16rpx;
		padding: 18rpx 30rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(166, 238, 255, 0.55);
		background: linear-gradient(180deg, #A6EEFF 0%, #7DDDFF 100%);
		color: #080B14;
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1;
		box-shadow: 0 8rpx 20rpx -8rpx rgba(125, 221, 255, 0.62);
	}

	.ms-claim.is-idle {
		border-color: rgba(125, 221, 255, 0.16);
		background: rgba(255, 255, 255, 0.06);
		color: rgba(166, 238, 255, 0.34);
		box-shadow: none;
	}

	.ms-progress-row {
		display: flex;
		align-items: center;
		margin-top: 16rpx;
		padding: 0 4rpx;
	}

	.ms-progress {
		flex: 1;
		height: 12rpx;
		border-radius: 999rpx;
		background: rgba(0, 0, 0, 0.5);
		box-shadow: inset 0 1rpx 2rpx rgba(0, 0, 0, 0.7);
		overflow: hidden;
	}

	.ms-progress-fill {
		height: 100%;
		border-radius: 999rpx;
		background: linear-gradient(90deg, #3F91CC 0%, #A6EEFF 100%);
		box-shadow: 0 0 8rpx rgba(125, 221, 255, 0.35);
		transition: width 0.5s ease;
	}

	.ms-progress-text {
		flex: none;
		margin-left: 16rpx;
		color: var(--ic-lime);
		font-size: 21rpx;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}

	.ms-strip-wrap {
		position: relative;
		margin-top: 18rpx;
	}

	/* 右端渐隐：横滑内容在面板边被硬切时，会像「渲染被裁掉」，
	   盖一层同色渐变既遮住切口，也提示后面还有档位 */
	.ms-strip-wrap::after {
		content: '';
		position: absolute;
		top: 0;
		right: -20rpx;
		bottom: 0;
		width: 74rpx;
		pointer-events: none;
		background: linear-gradient(90deg, rgba(8, 11, 20, 0) 0%, rgba(8, 11, 20, 0.5) 44%, rgba(8, 11, 20, 0.9) 100%);
	}

	.ms-strip {
		width: 100%;
		white-space: nowrap;
	}

	.ms-track {
		display: flex;
		padding-bottom: 4rpx;
	}

	.ms-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		flex: none;
		box-sizing: border-box;
		width: 186rpx;
		margin-right: 14rpx;
		padding: 18rpx 10rpx 16rpx;
		border-radius: 20rpx;
		border: 1rpx solid rgba(166, 238, 255, 0.09);
		background: linear-gradient(180deg, #101A2E 0%, #080B14 100%);
	}

	.ms-card:last-child {
		margin-right: 0;
	}

	.ms-card-art {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100rpx;
		height: 100rpx;
	}

	.ms-card-chest {
		width: 92rpx;
		height: 92rpx;
	}

	.ms-card-lock {
		position: absolute;
		right: -6rpx;
		bottom: -4rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40rpx;
		height: 40rpx;
		border-radius: 50%;
		background: rgba(8, 11, 20, 0.92);
		border: 1rpx solid rgba(166, 238, 255, 0.14);
	}

	.ms-card-lock-img {
		width: 26rpx;
		height: 26rpx;
		filter: hue-rotate(155deg) saturate(1.1) brightness(1.08);
	}

	.ms-card-check {
		position: absolute;
		right: -4rpx;
		bottom: -2rpx;
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: linear-gradient(180deg, #A6EEFF 0%, #7DDDFF 100%);
		color: #080B14;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 34rpx;
		text-align: center;
	}

	.ms-card-need {
		display: block;
		margin-top: 12rpx;
		color: rgba(166, 238, 255, 0.6);
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1.2;
	}

	.ms-card-amount {
		display: block;
		margin-top: 6rpx;
		color: var(--ic-gold);
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.15;
		font-variant-numeric: tabular-nums;
	}

	.ms-card-state {
		display: block;
		margin-top: 12rpx;
		padding: 7rpx 14rpx;
		border-radius: 999rpx;
		color: rgba(166, 238, 255, 0.5);
		font-size: 18rpx;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
	}

	/* 可领取：全场唯一被冰蓝点亮的一格 */
	.ms-card.is-claim {
		border-color: rgba(125, 221, 255, 0.5);
		background: linear-gradient(180deg, #1B2C49 0%, #101A2E 100%);
		box-shadow: 0 0 22rpx rgba(125, 221, 255, 0.2);
	}

	.ms-card.is-claim .ms-card-state {
		background: linear-gradient(180deg, #A6EEFF 0%, #7DDDFF 100%);
		color: #080B14;
	}

	.ms-card.is-claim .ms-card-need {
		color: rgba(166, 238, 255, 0.78);
	}

	.ms-card.is-done {
		opacity: 0.46;
	}

	.ms-card.is-done .ms-card-amount {
		color: rgba(78, 171, 237, 0.8);
	}

	.milestone-empty {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 40rpx 0 30rpx;
	}

	.milestone-empty-text {
		margin-left: 12rpx;
		color: rgba(166, 238, 255, 0.45);
		font-size: 22rpx;
	}

	/* ── 有效条件 ── */
	.cond-grid {
		display: flex;
		margin-top: 12rpx;
	}

	.cond-box {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		flex: 1;
		box-sizing: border-box;
		padding: 20rpx 18rpx;
		border-radius: 18rpx;
		border: 1rpx solid rgba(166, 238, 255, 0.08);
		background: linear-gradient(180deg, #101A2E 0%, #080B14 100%);
	}

	.cond-box:first-child {
		margin-right: 14rpx;
	}

	.cond-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 60rpx;
		height: 60rpx;
		margin-bottom: 12rpx;
		border-radius: 16rpx;
		background: rgba(125, 221, 255, 0.1);
	}

	.cond-label {
		color: rgba(166, 238, 255, 0.56);
		font-size: 21rpx;
		line-height: 1.3;
	}

	.cond-value {
		margin-top: 4rpx;
		color: #A6EEFF;
		font-size: 27rpx;
		font-weight: 800;
		line-height: 1.2;
		font-variant-numeric: tabular-nums;
	}

	/* ── 规则 ── */
	.panel-toggle {
		flex: none;
		margin-right: 12rpx;
		color: rgba(166, 238, 255, 0.42);
		font-size: 21rpx;
		font-weight: 600;
	}

	.panel-chevron {
		flex: none;
		width: 12rpx;
		height: 12rpx;
		margin-top: -4rpx;
		border-right: 3rpx solid rgba(166, 238, 255, 0.42);
		border-bottom: 3rpx solid rgba(166, 238, 255, 0.42);
		transform: rotate(45deg);
		transition: transform 0.2s ease;
	}

	.panel-chevron.is-open {
		margin-top: 4rpx;
		transform: rotate(-135deg);
	}

	.rules-list {
		margin-top: 8rpx;
	}

	.rule-section {
		padding: 14rpx 0;
		border-bottom: 1rpx solid rgba(166, 238, 255, 0.06);
	}

	.rule-section:last-child {
		border-bottom: 0;
		padding-bottom: 0;
	}

	.rule-section-title {
		display: block;
		color: rgba(166, 238, 255, 0.88);
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1.45;
	}

	.rule-section-body {
		margin-top: 6rpx;
	}

	.rule-body {
		display: block;
		color: var(--ic-sub);
		font-size: 21rpx;
		line-height: 1.55;
	}

	.rule-row {
		display: flex;
		align-items: flex-start;
		margin-top: 6rpx;
	}

	.rule-dot {
		flex: none;
		width: 7rpx;
		height: 7rpx;
		margin: 12rpx 12rpx 0 4rpx;
		border-radius: 50%;
		background: rgba(125, 221, 255, 0.6);
	}

	.rule-text {
		flex: 1;
		color: var(--ic-sub);
		font-size: 21rpx;
		line-height: 1.55;
	}

	.bottom-pad {
		height: calc(146rpx + env(safe-area-inset-bottom));
	}

	/* ── 底部固定 CTA ── */
	.fixed-cta {
		position: fixed;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 40;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 16rpx 22rpx calc(16rpx + env(safe-area-inset-bottom));
		background: linear-gradient(180deg, rgba(8, 11, 20, 0) 0%, rgba(8, 11, 20, 0.86) 44%, #080B14 100%);
	}

	.cta-chevron {
		flex: none;
		width: 16rpx;
		height: 16rpx;
		margin-right: 10rpx;
		border-left: 4rpx solid rgba(125, 221, 255, 0.6);
		border-top: 4rpx solid rgba(125, 221, 255, 0.6);
		transform: rotate(-45deg);
	}

	.cta-chevron.is-right {
		margin-right: 0;
		margin-left: 10rpx;
		transform: rotate(135deg);
	}

	.cta-pill {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		box-sizing: border-box;
		height: 96rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(166, 238, 255, 0.7);
		background: linear-gradient(180deg, #A6EEFF 0%, #7DDDFF 54%, #3F91CC 100%);
		box-shadow:
			inset 0 2rpx 0 rgba(255, 255, 255, 0.6),
			0 10rpx 30rpx -8rpx rgba(125, 221, 255, 0.55);
	}

	.cta-pill:active {
		transform: translateY(1rpx);
	}

	.cta-pill-icon {
		width: 38rpx;
		height: 38rpx;
		margin-right: 12rpx;
		filter: hue-rotate(180deg) saturate(0.9) brightness(1.05);
	}

	.cta-pill-text {
		color: #080B14;
		font-size: 26rpx;
		font-weight: 900;
		letter-spacing: 0.3rpx;
	}
</style>
