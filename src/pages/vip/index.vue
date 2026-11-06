<template>
	<view :class="['vip-page', { 'is-embedded': embedded }]">
		<view v-if="!embedded" class="page-bg"></view>

		<scroll-view
			scroll-y
			class="content-scroll"
		>
			<view class="page-content">
				<view v-if="loading" class="skeleton-list">
					<view class="skeleton-card shimmer"></view>
					<view class="skeleton-card small shimmer"></view>
					<view class="skeleton-card small shimmer"></view>
				</view>

				<view v-else-if="needLogin" class="vip-login-gate">
					<text class="vip-login-title">{{ $t('authGate.title') }}</text>
					<text class="vip-login-desc">{{ $t('authGate.content') }}</text>
					<view class="hero-upgrade-btn" @tap="goLogin">
						<text>{{ $t('authGate.confirm') }}</text>
					</view>
				</view>

				<template v-else>
					<view class="vip-hero">
						<view class="vip-level-badge">
							<image class="vip-level-img" :src="vipLevelImage(currentLevelText)" mode="aspectFit"></image>
						</view>
						<view class="vip-hero-copy">
							<view class="vip-level-line">
								<text class="vip-current-label">{{ $t('vip.currentLevel') }}</text>
								<text class="vip-current-level">VIP {{ currentLevelText }}</text>
							</view>
							<view v-if="!canUpgrade" class="hero-progress-group">
								<view v-if="showDepositProgress" class="hero-progress-item">
									<view class="hero-progress-line">
										<text class="hero-progress-percent">{{ $t('vip.needDeposit') }} {{ formatPercent(depositProgress) }}</text>
										<view class="hero-progress-track">
											<view class="hero-progress-fill" :style="{ width: depositProgress + '%' }"></view>
										</view>
										<text class="hero-next-level">VIP {{ nextLevelText }}</text>
									</view>
									<text class="hero-progress-note">{{ $t('vip.remainingDeposit', { amount: money(vipData.need_deposit_next) }) }}</text>
								</view>
								<view v-if="showGameProgress" class="hero-progress-item">
									<view class="hero-progress-line">
										<text class="hero-progress-percent">{{ $t('vip.needGame') }} {{ formatPercent(gameProgress) }}</text>
										<view class="hero-progress-track">
											<view class="hero-progress-fill gold" :style="{ width: gameProgress + '%' }"></view>
										</view>
										<text class="hero-next-level">VIP {{ nextLevelText }}</text>
									</view>
									<text class="hero-progress-note">{{ $t('vip.remainingGame', { amount: money(vipData.need_game_next) }) }}</text>
								</view>
							</view>
							<view v-if="canUpgrade" class="hero-upgrade-ready">
								<view class="hero-upgrade-copy">
									<text class="hero-upgrade-title">{{ $t('vip.upgradeReady') }}</text>
									<text class="hero-upgrade-desc">{{ $t('vip.upgradeReadyDesc') }}</text>
								</view>
								<view
									:class="['hero-upgrade-btn', { disabled: upgrading }]"
									@tap="handleVipLeverUp"
								>
									<text>{{ upgrading ? $t('common.loading') : $t('vip.upgradeNow') }}</text>
								</view>
							</view>
							<view v-if="hasClaimableBonus" class="hero-claim-card">
								<view class="hero-claim-copy">
									<text class="hero-claim-label">{{ $t('vip.claimableBonus') }}</text>
									<text class="hero-claim-amount">{{ money(vipData.bouns) }}</text>
								</view>
								<view
									:class="['hero-claim-btn', { disabled: claimingReward }]"
									@tap="handleVipReward"
								>
									<text>{{ claimingReward ? $t('common.loading') : $t('vip.claimNow') }}</text>
								</view>
							</view>
						</view>
					</view>

					<view class="vip-benefit-shell">
						<view class="section-head">
							<view class="section-wing left"></view>
							<text class="section-title">{{ $t('vip.levelBenefits') }}</text>
							<view class="section-wing right"></view>
						</view>

						<view class="vip-panel-tabs">
							<view
								:class="['vip-panel-tab', { active: activeVipPanel === 'benefits' }]"
								@tap="activeVipPanel = 'benefits'"
							>
								<text>{{ $t('vip.benefitsTab') }}</text>
							</view>
							<view
								:class="['vip-panel-tab', { active: activeVipPanel === 'rules' }]"
								@tap="activeVipPanel = 'rules'"
							>
								<text>{{ $t('vip.rulesTab') }}</text>
							</view>
						</view>

						<view :key="activeVipPanel" class="vip-panel-body panel-fade">
						<template v-if="activeVipPanel === 'benefits'">
							<view v-if="levels.length === 0" class="empty-wrap">
								<text class="empty-title">{{ $t('vip.empty') }}</text>
								<view class="retry-btn" @tap="loadVip">
									<text>{{ $t('promotions.retry') }}</text>
								</view>
							</view>

							<view v-else class="vip-level-list">
								<view v-for="item in levels" :key="item.id || item.vip_lever" class="vip-level-item">
									<view class="level-summary" @tap="toggleLevel(item)">
										<view class="level-mark">
											<image class="level-mark-img" :src="vipLevelImage(item.vip_lever)" mode="aspectFit"></image>
										</view>
										<view class="level-title-block">
											<text class="level-name">VIP {{ item.vip_lever }}</text>
											<view class="level-bonus-line">
												<text class="level-bonus-label">{{ $t('vip.totalBonus') }}</text>
												<text class="level-bonus-value">{{ money(levelTotalBonus(item)) }}</text>
											</view>
										</view>
										<view class="level-expand">
											<text>{{ isLevelOpen(item) ? $t('vip.collapse') : $t('vip.expand') }}</text>
											<uni-icons
												:type="isLevelOpen(item) ? 'up' : 'down'"
												size="15"
												color="rgba(var(--th-gold-rgb), 0.86)"
											></uni-icons>
										</view>
									</view>

									<view v-if="isLevelOpen(item)" class="level-detail">
										<view v-if="!isVipZero(item)" class="detail-block is-bonus">
											<view class="detail-block-head">
												<uni-icons type="gift" size="18" color="var(--th-gold)"></uni-icons>
												<text class="detail-title">{{ $t('vip.upgradeBonus') }}</text>
												<text class="detail-highlight">{{ money(item.up_bouns) }}</text>
											</view>
										</view>

										<view v-if="!isVipZero(item) && hasUpgradeCondition(item)" class="detail-block is-condition">
											<view class="detail-block-head">
												<uni-icons type="medal" size="18" color="var(--th-accent)"></uni-icons>
												<text class="detail-title">{{ $t('vip.upgradeCondition') }}</text>
											</view>
											<view class="condition-grid">
												<view v-if="isNextLevelItem(item) && canUpgrade" class="condition-card condition-met-card">
													<view class="condition-copy">
														<text class="condition-label">{{ $t('vip.upgradeCondition') }}</text>
														<text class="condition-value">{{ $t('vip.conditionMet') }}</text>
													</view>
												</view>
												<view v-if="hasDepositCondition(item)" class="condition-card">
													<view class="condition-copy">
														<text class="condition-label">{{ $t('vip.needDeposit') }}</text>
														<text class="condition-value">{{ conditionDepositText(item) }}</text>
													</view>
													<view v-if="isNextLevelItem(item) && !canUpgrade" class="condition-action" @tap.stop="goRecharge">
														<text>{{ $t('vip.goDeposit') }}</text>
													</view>
												</view>
												<view v-if="hasGameCondition(item)" class="condition-card">
													<view class="condition-copy">
														<text class="condition-label">{{ $t('vip.needGame') }}</text>
														<text class="condition-value">{{ conditionGameText(item) }}</text>
													</view>
													<view v-if="isNextLevelItem(item) && !canUpgrade" class="condition-action play" @tap.stop="goBet">
														<text>{{ $t('vip.goPlay') }}</text>
													</view>
												</view>
											</view>
										</view>

										<view class="detail-block is-privilege">
											<view class="detail-block-head">
												<uni-icons type="vip" size="18" color="var(--th-gold)"></uni-icons>
												<text class="detail-title">{{ $t('vip.privileges') }}</text>
											</view>
											<view class="privilege-grid">
												<view class="privilege-card">
													<uni-icons type="star" size="15" color="var(--th-accent)"></uni-icons>
													<text class="privilege-label">{{ $t('vip.dayReward') }}</text>
													<text class="privilege-value">{{ money(item.day_send) }}</text>
												</view>
												<view class="privilege-card">
													<uni-icons type="calendar" size="15" color="var(--th-accent)"></uni-icons>
													<text class="privilege-label">{{ $t('vip.weekReward') }}</text>
													<text class="privilege-value">{{ money(item.week_send) }}</text>
												</view>
												<view class="privilege-card">
													<uni-icons type="calendar" size="15" color="var(--th-accent)"></uni-icons>
													<text class="privilege-label">{{ $t('vip.monthReward') }}</text>
													<text class="privilege-value">{{ money(item.month_send) }}</text>
												</view>
												<view class="privilege-card">
													<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
													<text class="privilege-label">{{ $t('vip.withdrawTimes') }}</text>
													<text class="privilege-value">{{ item.limit_num || 0 }}</text>
												</view>
												<view class="privilege-card wide">
													<uni-icons type="wallet" size="15" color="var(--th-accent)"></uni-icons>
													<text class="privilege-label">{{ $t('vip.withdrawMax') }}</text>
													<text class="privilege-value">{{ money(item.withdraw_max) }}</text>
												</view>
											</view>
										</view>
									</view>
								</view>
							</view>
						</template>

						<view v-else class="vip-rules-card">
							<view class="vip-rules-head">
								<uni-icons type="info" size="17" color="var(--th-gold)"></uni-icons>
								<text>{{ $t('vip.rulesTitle') }}</text>
							</view>
							<view class="vip-rule-list">
								<view v-for="(rule, index) in vipRuleList" :key="index" class="vip-rule-item">
									<text class="vip-rule-index">{{ index + 1 }}</text>
									<text class="vip-rule-text">{{ rule }}</text>
								</view>
							</view>
						</view>
					</view>
					</view>
				</template>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<app-tabbar v-if="!embedded" :items="navItems" current="promotions" />
	</view>
</template>

<script>
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import { getVipLever, vipLeverUp, getVipReward } from '@/api/promotions.js'
	import { homeMock } from '@/mock/home.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { navigateToLogin } from '@/utils/auth-navigation.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'

	export default {
		name: 'VipPage',
		components: { AppTabbar },
		props: {
			active: { type: Boolean, default: true },
			embedded: { type: Boolean, default: false }
		},
		data() {
			return {
				navItems: homeMock.navItems,
				vipData: {},
				openLevels: [],
				activeVipPanel: 'benefits',
				loading: true,
				needLogin: false,
				loaded: false,
				upgrading: false,
				claimingReward: false
			}
		},
		computed: {
			levels() {
				return Array.isArray(this.vipData.lever_list) ? this.vipData.lever_list : []
			},
			nextLevelText() {
				return this.vipData.next_lever && this.vipData.next_lever.vip_lever != null
					? this.vipData.next_lever.vip_lever
					: '--'
			},
			currentLevelText() {
				const next = Number(this.nextLevelText)
				if (Number.isFinite(next)) return Math.max(0, next - 1)
				return 0
			},
			depositProgress() {
				return this.progressByRemaining(this.vipData.need_deposit, this.vipData.need_deposit_next)
			},
			gameProgress() {
				return this.progressByRemaining(this.vipData.need_game, this.vipData.need_game_next)
			},
			showDepositProgress() {
				return Number(this.vipData.need_deposit || 0) > 0
			},
			showGameProgress() {
				return Number(this.vipData.need_game || 0) > 0
			},
			canUpgrade() {
				const next = Number(this.nextLevelText)
				if (!Number.isFinite(next)) return false
				return Number(this.vipData.need_game_next || 0) <= 0
					&& Number(this.vipData.need_deposit_next || 0) <= 0
			},
			hasClaimableBonus() {
				return Number(this.vipData.bouns || 0) > 0
			},
			vipRuleList() {
				const rules = this.$t('vip.rules.items')
				return Array.isArray(rules) ? rules : []
			}
		},
		created() {
			this.enterVip()
		},
		onLoad() {
			this.enterVip()
		},
		mounted() {
			this._offAuth = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => {
				if (isLoggedIn(getAuthSession())) this.loadVip()
			})
		},
		beforeUnmount() {
			if (this._offAuth) this._offAuth()
			this._offAuth = null
		},
		beforeDestroy() {
			if (this._offAuth) this._offAuth()
			this._offAuth = null
		},
		watch: {
			active: {
				immediate: true,
				handler(value) {
					if (!value || !this.embedded) return
					if (!this.loaded) {
						this.loaded = true
						this.loadVip()
						return
					}
					this.openDefaultNextLevel()
				}
			}
		},
		methods: {
			enterVip() {
				if (this.embedded || this._vipEntered) return
				this._vipEntered = true
				this.loadVip()
			},
			loadVip() {
				// /user/vipLever 没有 @PassToken。/user/vipList 才对游客开放，但这页用的是玩家进度。
				if (!isLoggedIn(getAuthSession())) {
					this.loading = false
					this.needLogin = true
					this.vipData = {}
					return Promise.resolve(null)
				}
				this.needLogin = false
				this.loading = true
				return getVipLever()
					.then((data) => {
						this.vipData = data || {}
						this.openDefaultNextLevel()
					})
					.catch(() => {
						this.vipData = {}
						uni.showToast({ title: this.$t('vip.loadFail'), icon: 'none' })
					})
					.finally(() => {
						this.loading = false
					})
			},
			progressByRemaining(totalNeed, remaining) {
				const total = Math.max(0, Number(totalNeed || 0))
				const r = Math.max(0, Number(remaining || 0))
				if (r === 0) return 100
				if (!total) return 0
				const completed = Math.max(0, total - r)
				return Math.max(0, Math.min(100, (completed / total) * 100))
			},
			formatPercent(value) {
				const n = Math.max(0, Math.min(100, Number(value || 0)))
				return `${Math.round(n)}%`
			},
			vipLevelImage(level) {
				const value = Number(level)
				const normalized = Number.isFinite(value) ? Math.max(0, Math.min(15, value)) : 0
				return `/static/vip/vip${normalized}.webp`
			},
			levelKey(item) {
				return String(item && (item.id || item.vip_lever))
			},
			isLevelOpen(item) {
				return this.openLevels.includes(this.levelKey(item))
			},
			isNextLevelItem(item) {
				return Number(item && item.vip_lever) === Number(this.nextLevelText)
			},
			isVipZero(item) {
				return Number(item && item.vip_lever) === 0
			},
			hasDepositCondition(item) {
				const value = this.isNextLevelItem(item)
					? Number(this.vipData.need_deposit_next || 0)
					: Number(item && item.need_deposit || 0)
				return value > 0
			},
			hasGameCondition(item) {
				const value = this.isNextLevelItem(item)
					? Number(this.vipData.need_game_next || 0)
					: Number(item && item.need_game || 0)
				return value > 0
			},
			hasUpgradeCondition(item) {
				if (this.isNextLevelItem(item) && this.canUpgrade) return true
				return this.hasDepositCondition(item) || this.hasGameCondition(item)
			},
			toggleLevel(item) {
				const key = this.levelKey(item)
				if (!key) return
				if (this.openLevels.includes(key)) {
					this.openLevels = this.openLevels.filter((value) => value !== key)
					return
				}
				this.openLevels = [...this.openLevels, key]
			},
			openDefaultNextLevel() {
				const nextLevel = Number(this.nextLevelText)
				if (!Number.isFinite(nextLevel)) {
					this.openLevels = []
					return
				}
				const nextItem = this.levels.find((item) => Number(item && item.vip_lever) === nextLevel)
				this.openLevels = nextItem ? [this.levelKey(nextItem)] : []
			},
			levelTotalBonus(item) {
				return ['up_bouns', 'day_send', 'week_send', 'month_send'].reduce((total, key) => {
					return total + Number((item && item[key]) || 0)
				}, 0)
			},
			conditionDepositText(item) {
				if (this.isNextLevelItem(item) && this.canUpgrade) return this.$t('vip.conditionMet')
				return this.isNextLevelItem(item)
					? this.$t('vip.stillNeedDeposit', { amount: this.money(this.vipData.need_deposit_next) })
					: this.money(item && item.need_deposit)
			},
			conditionGameText(item) {
				if (this.isNextLevelItem(item) && this.canUpgrade) return this.$t('vip.conditionMet')
				return this.isNextLevelItem(item)
					? this.$t('vip.stillNeedGame', { amount: this.money(this.vipData.need_game_next) })
					: this.money(item && item.need_game)
			},
			goLogin() {
				navigateToLogin({ mode: 'login' })
			},
			goRecharge() {
				navigateToWithProgress({ url: '/recharge' })
			},
			goBet() {
				navigateToWithProgress({ url: '/tris' })
			},
			async handleVipLeverUp() {
				if (!isLoggedIn(getAuthSession())) {
					this.goLogin()
					return
				}
				if (!this.canUpgrade || this.upgrading) return
				this.upgrading = true
				try {
					await vipLeverUp()
					await this.loadVip()
					uni.showToast({ title: this.$t('vip.upgradeSuccess'), icon: 'success' })
				} catch (error) {
					uni.showToast({
						title: (error && error.message) || this.$t('vip.upgradeFail'),
						icon: 'none'
					})
				} finally {
					this.upgrading = false
				}
			},
			async handleVipReward() {
				if (!isLoggedIn(getAuthSession())) {
					this.goLogin()
					return
				}
				if (!this.hasClaimableBonus || this.claimingReward) return
				this.claimingReward = true
				try {
					await getVipReward()
					await this.loadVip()
					uni.showToast({ title: this.$t('vip.claimSuccess'), icon: 'success' })
				} catch (error) {
					uni.showToast({
						title: (error && error.message) || this.$t('vip.claimFail'),
						icon: 'none'
					})
				} finally {
					this.claimingReward = false
				}
			},
			money(value) {
				const n = Number(value || 0)
				return `$${n.toFixed(2)}`
			}
		}
	}
</script>

<style>
	page { background: var(--th-bg); }
</style>

<style scoped>
	.vip-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: var(--th-bg);
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.vip-page.is-embedded {
		height: 100%;
		min-height: 0;
		background: transparent;
		overflow: hidden;
	}

	.vip-login-gate {
		margin: 48rpx 28rpx 0;
		padding: 48rpx 32rpx;
		border-radius: 28rpx;
		background: rgba(var(--th-tx-rgb), 0.04);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 16rpx;
	}

	.vip-login-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 800;
	}

	.vip-login-desc {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 26rpx;
		line-height: 1.45;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background:
			radial-gradient(circle at 18% 8%, rgba(var(--th-gold-rgb), 0.18), transparent 28%),
			radial-gradient(circle at 90% 26%, rgba(var(--th-accent-rgb), 0.16), transparent 24%),
			linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 48%, var(--th-bg) 100%);
		pointer-events: none;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: var(--real-vh, 100lvh);
	}

	.vip-page.is-embedded .content-scroll {
		height: 100%;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(env(safe-area-inset-top) + 48rpx) 28rpx 0;
	}

	.vip-page.is-embedded .page-content {
		padding-top: 16rpx;
	}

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

	.vip-hero {
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 20rpx;
		background: rgba(var(--th-panel-rgb), 0.9);
	}

	.vip-hero {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 20rpx;
		min-height: 196rpx;
		padding: 24rpx 22rpx;
		background:
			linear-gradient(135deg, rgba(var(--th-ink-rgb), 0.08), rgba(var(--th-gold-rgb), 0.1) 46%, rgba(var(--th-accent-rgb), 0.08)),
			rgba(var(--th-panel-rgb), 0.94);
	}

	.vip-level-badge {
		flex-shrink: 0;
		width: 124rpx;
		height: 124rpx;
	}

	.vip-level-img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.vip-hero-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 16rpx;
		min-width: 0;
	}

	.vip-current-label {
		flex-shrink: 0;
		padding: 5rpx 10rpx;
		border-radius: 7rpx;
		background: rgba(var(--th-ink-rgb), 0.08);
		color: rgba(var(--th-tx-rgb), 0.64);
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.vip-level-line {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
	}

	.vip-current-level {
		color: var(--th-tx-strong);
		font-size: 40rpx;
		font-weight: 900;
		font-style: italic;
		line-height: 1;
	}

	.vip-hero-desc {
		color: rgba(201, 246, 220, 0.82);
		font-size: 23rpx;
		font-weight: 800;
		line-height: 1.4;
	}

	.hero-progress-group {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
		margin-top: 2rpx;
	}

	.hero-progress-item {
		display: flex;
		flex-direction: column;
		gap: 7rpx;
		min-width: 0;
	}

	.hero-progress-line {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 14rpx;
		width: 100%;
	}

	.hero-progress-percent,
	.hero-next-level {
		color: var(--th-gold);
		font-size: 21rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
	}

	.hero-next-level {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-style: italic;
	}

	.hero-progress-track {
		height: 14rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.1);
		overflow: hidden;
	}

	.hero-progress-fill {
		height: 100%;
		border-radius: 999rpx;
		background: linear-gradient(90deg, var(--th-accent-bright), var(--th-gold));
	}

	.hero-progress-fill.gold {
		background: linear-gradient(90deg, var(--th-gold), #ff9d13);
	}

	.hero-progress-note {
		color: rgba(201, 246, 220, 0.78);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.35;
	}

	.hero-upgrade-ready {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		margin-top: 2rpx;
		padding: 14rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.18);
		border-radius: 16rpx;
		background:
			linear-gradient(135deg, rgba(var(--th-gold-rgb), 0.16), rgba(var(--th-accent-rgb), 0.08)),
			rgba(var(--th-dk-081712-rgb), 0.74);
	}

	.hero-upgrade-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 5rpx;
		min-width: 0;
	}

	.hero-upgrade-title {
		color: var(--th-gold);
		font-size: 23rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.hero-upgrade-desc {
		color: rgba(var(--th-tx-rgb), 0.68);
		font-size: 19rpx;
		font-weight: 800;
		line-height: 1.25;
	}

	.hero-upgrade-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		min-width: 138rpx;
		padding: 15rpx 18rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, var(--th-gold), #ffad22);
		color: #3a2300;
		font-size: 23rpx;
		font-weight: 900;
		line-height: 1;
		box-shadow: 0 12rpx 28rpx rgba(255, 173, 34, 0.22);
	}

	.hero-upgrade-btn.disabled {
		opacity: 0.62;
	}

	.hero-claim-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		padding: 14rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.24);
		border-radius: 16rpx;
		background:
			radial-gradient(circle at 18% 20%, rgba(255, 231, 143, 0.2), transparent 34%),
			linear-gradient(135deg, rgba(var(--th-gold-rgb), 0.17), rgba(160, 94, 18, 0.09)),
			rgba(var(--th-dk-1f160a-rgb), 0.78);
		box-shadow:
			inset 0 1rpx 0 rgba(255, 245, 197, 0.16),
			0 12rpx 28rpx rgba(var(--th-shadow-rgb), 0.12);
	}

	.hero-claim-copy {
		display: flex;
		flex: 1;
		align-items: baseline;
		gap: 12rpx;
		min-width: 0;
	}

	.hero-claim-label {
		color: rgba(255, 239, 188, 0.78);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.hero-claim-amount {
		color: var(--th-gold);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
		text-shadow: 0 0 18rpx rgba(var(--th-gold-rgb), 0.22);
	}

	.hero-claim-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		min-width: 118rpx;
		padding: 14rpx 18rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, #fff0a6, var(--th-gold) 48%, #c98721);
		color: #3b2500;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
		box-shadow:
			inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.36),
			0 12rpx 28rpx rgba(255, 174, 34, 0.18);
	}

	.hero-claim-btn.disabled {
		opacity: 0.62;
	}

	.vip-benefit-shell {
		position: relative;
		margin-top: 28rpx;
		padding: 22rpx 18rpx 18rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.14);
		border-radius: 24rpx;
		background:
			radial-gradient(circle at 50% 0%, rgba(var(--th-gold-rgb), 0.12), transparent 34%),
			linear-gradient(180deg, rgba(var(--th-gold-rgb), 0.055), rgba(var(--th-dk-0a1521-rgb), 0.18) 42%),
			rgba(var(--th-dk-060e18-rgb), 0.88);
		box-shadow:
			inset 0 1rpx 0 rgba(255, 245, 197, 0.09),
			0 18rpx 42rpx rgba(var(--th-shadow-rgb), 0.2);
		overflow: hidden;
	}

	.vip-benefit-shell::before {
		content: '';
		position: absolute;
		left: 26rpx;
		right: 26rpx;
		top: 0;
		height: 1rpx;
		background: linear-gradient(90deg, transparent, rgba(var(--th-gold-rgb), 0.42), transparent);
	}

	.section-head {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 16rpx;
		margin: 0 0 18rpx;
	}

	.section-title {
		position: relative;
		padding: 0 10rpx;
		background: linear-gradient(180deg, #fff3bf 0%, var(--th-gold) 45%, #c98721 100%);
		-webkit-background-clip: text;
		color: transparent;
		font-size: 30rpx;
		font-weight: 900;
		letter-spacing: 1rpx;
		text-shadow: 0 0 22rpx rgba(var(--th-gold-rgb), 0.16);
		white-space: nowrap;
	}

	.section-wing {
		position: relative;
		width: 92rpx;
		height: 24rpx;
		flex-shrink: 0;
	}

	.section-wing::before,
	.section-wing::after {
		content: '';
		position: absolute;
		top: 50%;
		height: 2rpx;
		border-radius: 999rpx;
		background: linear-gradient(90deg, transparent, rgba(var(--th-gold-rgb), 0.8));
		box-shadow: 0 0 16rpx rgba(var(--th-gold-rgb), 0.2);
	}

	.section-wing::before {
		right: 0;
		width: 86rpx;
	}

	.section-wing::after {
		right: 8rpx;
		width: 48rpx;
		transform: translateY(8rpx);
		opacity: 0.58;
	}

	.section-wing.right {
		transform: scaleX(-1);
	}

	.vip-panel-tabs {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12rpx;
		margin-bottom: 16rpx;
		padding: 6rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		border-radius: 18rpx;
		background: rgba(var(--th-panel-rgb), 0.84);
	}

	.vip-panel-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 66rpx;
		border-radius: 14rpx;
		color: rgba(var(--th-tx-rgb), 0.58);
		font-size: 24rpx;
		font-weight: 900;
		transition: all 0.22s ease;
	}

	.vip-panel-tab.active {
		background: linear-gradient(135deg, rgba(var(--th-gold-rgb), 0.2), rgba(255, 173, 34, 0.1));
		color: var(--th-gold);
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-gold-rgb), 0.18);
	}

	.vip-panel-body {
		min-height: 260rpx;
	}

	.panel-fade {
		animation: vipPanelFade 0.26s ease both;
	}

	@keyframes vipPanelFade {
		from {
			opacity: 0;
			transform: translateY(14rpx);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.vip-level-list {
		display: flex;
		flex-direction: column;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 18rpx;
		background: rgba(var(--th-panel-rgb), 0.9);
		overflow: hidden;
	}

	.vip-level-item {
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}

	.vip-level-item:last-child {
		border-bottom: 0;
	}

	.level-summary {
		display: flex;
		align-items: center;
		gap: 18rpx;
		min-height: 128rpx;
		padding: 18rpx 20rpx;
	}

	.level-summary:active {
		background: rgba(var(--th-ink-rgb), 0.035);
	}

	.level-mark {
		flex-shrink: 0;
		width: 78rpx;
		height: 78rpx;
	}

	.level-mark-img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.level-title-block {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.level-name {
		color: var(--th-tx-strong);
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.level-bonus-line {
		display: flex;
		align-items: baseline;
		gap: 12rpx;
		min-width: 0;
	}

	.level-bonus-label {
		color: rgba(var(--th-tx-rgb), 0.58);
		font-size: 22rpx;
		font-weight: 500;
	}

	.level-bonus-value {
		color: var(--th-gold);
		font-size: 28rpx;
		font-weight: 900;
	}

	.level-expand {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex-shrink: 0;
		color: rgba(var(--th-gold-rgb), 0.9);
		font-size: 22rpx;
		font-weight: 900;
	}

	.level-detail {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
		padding: 0 20rpx 26rpx 116rpx;
	}

	.detail-block {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

  .detail-block.is-bonus {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    max-width: 100%;
    padding: 12rpx 20rpx;
    border-radius: 12rpx;
    border-left: 3rpx solid rgba(var(--th-gold-rgb), 0.75);   /* 头部锚一道实金 */
    background:
        radial-gradient(130% 180% at 0% 50%,
        rgba(var(--th-gold-rgb), 0.32) 0%,
        rgba(var(--th-gold-rgb), 0.12) 32%,
        rgba(var(--th-gold-rgb), 0.02) 62%,
        rgba(var(--th-gold-rgb), 0)    78%);
    box-shadow: inset 0 1rpx 0 rgba(255, 245, 197, 0.10);
  }

	.detail-block-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
	}

	.detail-title {
		color: var(--th-tx-strong);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.2;
	}

	.detail-block.is-bonus .detail-title {
		color: var(--th-gold);
	}

	.detail-block.is-condition .detail-title {
		color: var(--th-accent);
	}

	.detail-block.is-privilege .detail-title {
		color: #e4edf6;
	}

	.detail-highlight {
		padding: 4rpx 12rpx;
		border-radius: 10rpx;
		background: linear-gradient(180deg, #fff3c0, var(--th-gold));
		color: #9a4d00;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.condition-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 12rpx;
	}

	.condition-card,
	.privilege-card {
		box-sizing: border-box;
		min-width: 0;
		border-radius: 14rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.035);
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.035);
	}

	.condition-card {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		column-gap: 14rpx;
		row-gap: 8rpx;
		padding: 14rpx 16rpx;
		background: rgba(var(--th-dk-082016-rgb), 0.58);
		border-color: rgba(var(--th-accent-rgb), 0.18);
	}

	.condition-copy {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.condition-met-card {
		background:
			linear-gradient(135deg, rgba(var(--th-accent-rgb), 0.14), rgba(var(--th-gold-rgb), 0.08)),
			rgba(var(--th-dk-082016-rgb), 0.78);
		border-color: rgba(var(--th-accent-rgb), 0.2);
	}

	.condition-met-card .condition-label {
		color: rgba(var(--th-gold-rgb), 0.86);
	}

	.condition-met-card .condition-value {
		color: var(--th-accent-bright);
	}

	.privilege-card {
		background: rgba(var(--th-dk-061622-rgb), 0.78);
		border-color: rgba(var(--th-gold-rgb), 0.055);
	}

	.condition-label,
	.privilege-label {
		color: rgba(183, 203, 222, 0.76);
		font-size: 20rpx;
		font-weight: 500;
		line-height: 1.2;
	}

	.condition-label {
		color: rgba(109, 244, 161, 0.82);
	}

	.condition-value,
	.privilege-value {
		color: var(--th-tx-strong);
		font-size: 23rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.condition-copy .condition-value {
		min-width: 0;
		font-size: 21rpx;
		line-height: 1.25;
		word-break: break-word;
	}

	.condition-action {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		align-self: center;
		min-width: 96rpx;
		height: 42rpx;
		padding: 5rpx 18rpx;
		border-radius: 12rpx;
		background: var(--th-accent);
		color: #04140b;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1;
		box-shadow: 0 8rpx 18rpx rgba(var(--th-accent-rgb), 0.18);
	}

	.condition-action.play {
		background: var(--th-accent);
		color: #04140b;
	}

	.privilege-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12rpx;
	}

	.privilege-card {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: auto auto;
		column-gap: 8rpx;
		row-gap: 4rpx;
		align-items: center;
		padding: 14rpx 16rpx;
	}

	.privilege-card .uni-icons {
		grid-row: 1 / span 2;
	}

	.privilege-card.wide {
		grid-column: 1 / -1;
	}

	.vip-rules-card {
		padding: 22rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.14);
		border-radius: 20rpx;
		background:
			linear-gradient(180deg, rgba(var(--th-gold-rgb), 0.08), transparent 34%),
			rgba(var(--th-panel-rgb), 0.92);
	}

	.vip-rules-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-bottom: 18rpx;
		color: var(--th-gold);
		font-size: 26rpx;
		font-weight: 900;
	}

	.vip-rule-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.vip-rule-item {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		padding: 16rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.055);
		border-radius: 16rpx;
		background: rgba(var(--th-dk-061622-rgb), 0.72);
	}

	.vip-rule-index {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 34rpx;
		height: 34rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-gold-rgb), 0.14);
		color: var(--th-gold);
		font-size: 20rpx;
		font-weight: 900;
		line-height: 1;
	}

	.vip-rule-text {
		flex: 1;
		color: rgba(220, 232, 243, 0.82);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.55;
	}

	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
	}

	.skeleton-card {
		height: 260rpx;
		border-radius: 20rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.skeleton-card.small {
		height: 150rpx;
	}

	.shimmer {
		background: linear-gradient(90deg, rgba(var(--th-ink-rgb), 0.04), rgba(var(--th-ink-rgb), 0.1), rgba(var(--th-ink-rgb), 0.04));
		background-size: 1200rpx 100%;
		animation: shimmer 1.4s infinite;
	}

	@keyframes shimmer {
		0% { background-position: -600rpx 0; }
		100% { background-position: 600rpx 0; }
	}

	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 18rpx;
		padding: 80rpx 20rpx;
	}

	.empty-title {
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 26rpx;
		font-weight: 800;
	}

	.retry-btn {
		padding: 16rpx 40rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent-bright);
		font-size: 24rpx;
		font-weight: 900;
	}

	.bottom-pad {
		/* 内嵌活动 tab 时内容延伸到固定 tabbar 后面，留白需顶过 tabbar 高度，
		   否则滚到底最后一行（如 VIP 15）卡在导航栏后面出不来 */
		height: calc(143rpx + env(safe-area-inset-bottom) + 88rpx);
	}
</style>
