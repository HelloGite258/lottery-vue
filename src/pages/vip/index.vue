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
	/*
	 * VIP 页：统一到活动页 / 充值页的「深黑磨砂金」体系
	 * 卡片 #26262A→#19191C + 1px 白 7% 描边 + 顶部内高光；金色只做点缀（等级、金额、主按钮）。
	 * 尺寸统一 px：PC 手机框（56vh）里 rpx 会随视口膨胀，卡片会被撑变形。
	 */
	.vip-page {
		--vip-gold-light: #F3DFB3;
		--vip-gold: #D4B475;
		--vip-gold-dark: #A68344;
		--vip-tx: #F5F5F7;
		--vip-gray: #8E8E93;
		--vip-muted: #5C5C62;
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: #09090B;
		color: var(--vip-tx);
		overflow: hidden;
	}

	.vip-page.is-embedded {
		height: 100%;
		min-height: 0;
		background: transparent;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background-color: #09090B;
		background-image:
			radial-gradient(circle at 50% 0%, rgba(212, 180, 117, 0.12) 0%, transparent 45%),
			linear-gradient(180deg, #151518 0%, #09090B 35%);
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

	/* 不限宽：PC 手机框内要铺满，否则两侧留白看起来「只有半边」 */
	.page-content {
		box-sizing: border-box;
		width: 100%;
		padding: calc(env(safe-area-inset-top) + 14px) 16px 0;
	}

	.vip-page.is-embedded .page-content {
		padding-top: 12px;
	}

	/* ── 未登录 ── */
	.vip-login-gate {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		margin-top: 12px;
		padding: 22px 18px;
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 16px;
		background: linear-gradient(180deg, #26262A 0%, #19191C 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.14),
			0 8px 20px rgba(0, 0, 0, 0.52);
	}

	.vip-login-title {
		color: var(--vip-tx);
		font-size: 17px;
		font-weight: 800;
	}

	.vip-login-desc {
		color: var(--vip-gray);
		font-size: 12.5px;
		line-height: 1.5;
	}

	/* ── 当前等级卡 ── */
	.vip-hero {
		display: flex;
		align-items: flex-start;
		gap: 13px;
		padding: 15px 14px;
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 16px;
		background: linear-gradient(180deg, #26262A 0%, #19191C 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.14),
			0 8px 20px rgba(0, 0, 0, 0.52);
	}

	.vip-level-badge {
		flex: none;
		width: 58px;
		height: 58px;
	}

	.vip-level-img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.vip-hero-copy {
		display: flex;
		flex-direction: column;
		gap: 9px;
		flex: 1;
		min-width: 0;
	}

	.vip-level-line {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.vip-current-label {
		padding: 2px 7px;
		border: 1px solid rgba(212, 180, 117, 0.3);
		border-radius: 5px;
		background: rgba(212, 180, 117, 0.12);
		color: var(--vip-gold-light);
		font-size: 9.5px;
		font-weight: 700;
		letter-spacing: 0.2px;
		white-space: nowrap;
	}

	.vip-current-level {
		color: var(--vip-gold-light);
		font-size: 19px;
		font-weight: 900;
		letter-spacing: 0.3px;
		line-height: 1;
	}

	.hero-progress-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.hero-progress-item {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.hero-progress-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 3px 7px;
	}

	.hero-progress-percent {
		order: 1;
		color: var(--vip-gray);
		font-size: 10.5px;
		font-weight: 600;
		white-space: nowrap;
	}

	.hero-progress-track {
		order: 3;
		flex: 1 0 100%;
		height: 5px;
		border-radius: 3px;
		background: rgba(0, 0, 0, 0.45);
		overflow: hidden;
	}

	.hero-progress-fill {
		display: block;
		height: 100%;
		border-radius: 3px;
		background: linear-gradient(90deg, #C7A76B 0%, #E8D1A3 100%);
		transition: width 0.3s ease;
	}

	.hero-progress-fill.gold {
		background: linear-gradient(90deg, #A68344 0%, #D4B475 100%);
	}

	.hero-next-level {
		order: 2;
		margin-left: auto;
		color: var(--vip-muted);
		font-size: 10px;
		font-weight: 700;
		white-space: nowrap;
	}

	.hero-progress-note {
		color: var(--vip-muted);
		font-size: 10.5px;
		line-height: 1.3;
	}

	.hero-upgrade-ready,
	.hero-claim-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 9px 10px;
		border: 1px solid rgba(212, 180, 117, 0.24);
		border-radius: 10px;
		background: rgba(212, 180, 117, 0.08);
	}

	.hero-upgrade-copy,
	.hero-claim-copy {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.hero-upgrade-title {
		color: var(--vip-gold-light);
		font-size: 12px;
		font-weight: 800;
	}

	.hero-upgrade-desc,
	.hero-claim-label {
		color: var(--vip-gray);
		font-size: 10.5px;
		line-height: 1.3;
	}

	.hero-claim-amount {
		color: var(--vip-gold-light);
		font-size: 15px;
		font-weight: 900;
	}

	/* 主按钮：香槟渐变实心，字用深色 */
	.hero-upgrade-btn,
	.hero-claim-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		min-width: 74px;
		height: 30px;
		padding: 0 14px;
		border-radius: 999px;
		background: linear-gradient(180deg, #E8D1A3 0%, #C7A76B 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.5),
			0 3px 10px rgba(0, 0, 0, 0.4);
		color: #16130D;
		font-size: 11.5px;
		font-weight: 800;
	}

	.hero-upgrade-btn.disabled,
	.hero-claim-btn.disabled {
		opacity: 0.5;
	}

	.hero-upgrade-btn:active,
	.hero-claim-btn:active {
		transform: scale(0.97);
	}

	/* ── 权益外壳 ── */
	.vip-benefit-shell {
		margin-top: 14px;
	}

	.section-head {
		position: relative;
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
		padding-left: 10px;
	}

	/* 金竖条 + 标题，和活动页 .sec-head 同一套 */
	.section-head::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		width: 3px;
		height: 13px;
		border-radius: 2px;
		background: linear-gradient(180deg, #F3DFB3, #C7A76B);
		transform: translateY(-50%);
	}

	.section-title {
		color: var(--vip-tx);
		font-size: 14px;
		font-weight: 800;
		letter-spacing: 0.2px;
	}

	/* 原来的左右装饰翼已去掉，留空占位不影响布局 */
	.section-wing {
		display: none;
	}

	/* 分段切换：深槽 + 金色滑块 */
	.vip-panel-tabs {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 4px;
		margin-bottom: 12px;
		padding: 3px;
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 12px;
		background: #0D0D0F;
	}

	.vip-panel-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 34px;
		border-radius: 9px;
		transition: all 0.2s;
	}

	.vip-panel-tab text {
		color: var(--vip-gray);
		font-size: 12.5px;
		font-weight: 700;
	}

	.vip-panel-tab.active {
		background: linear-gradient(180deg, #E8D1A3 0%, #C7A76B 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.55),
			0 3px 10px rgba(0, 0, 0, 0.4);
	}

	.vip-panel-tab.active text {
		color: #16130D;
		font-weight: 800;
	}

	.panel-fade {
		animation: vipPanelFade 0.24s ease;
	}

	@keyframes vipPanelFade {
		from {
			opacity: 0;
			transform: translateY(4px);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	/* ── 等级列表 ── */
	.vip-level-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.vip-level-item {
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 14px;
		background: linear-gradient(180deg, #26262A 0%, #19191C 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.12),
			0 6px 16px rgba(0, 0, 0, 0.45);
		overflow: hidden;
	}

	.level-summary {
		display: flex;
		align-items: center;
		gap: 11px;
		padding: 11px 12px;
	}

	.level-mark {
		flex: none;
		width: 36px;
		height: 36px;
	}

	.level-mark-img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.level-title-block {
		display: flex;
		flex-direction: column;
		gap: 3px;
		flex: 1;
		min-width: 0;
	}

	.level-name {
		color: var(--vip-tx);
		font-size: 13.5px;
		font-weight: 800;
		letter-spacing: 0.2px;
	}

	.level-bonus-line {
		display: flex;
		align-items: baseline;
		gap: 4px;
	}

	.level-bonus-label {
		color: var(--vip-muted);
		font-size: 10.5px;
	}

	.level-bonus-value {
		color: var(--vip-gold);
		font-size: 11.5px;
		font-weight: 800;
	}

	.level-expand {
		display: flex;
		align-items: center;
		gap: 3px;
		flex: none;
		color: var(--vip-gray);
		font-size: 11px;
		font-weight: 600;
	}

	.level-detail {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 0 12px 12px;
	}

	.detail-block {
		padding: 9px 10px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.04);
	}

	.detail-block-head {
		display: flex;
		align-items: center;
		gap: 5px;
	}

	.detail-title {
		flex: 1;
		color: var(--vip-gray);
		font-size: 11px;
		font-weight: 600;
	}

	.detail-highlight {
		color: var(--vip-gold-light);
		font-size: 13px;
		font-weight: 900;
	}

	.condition-grid {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-top: 7px;
	}

	.condition-card {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 7px 9px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.03);
	}

	.condition-copy {
		display: flex;
		flex-direction: column;
		gap: 2px;
		flex: 1;
		min-width: 0;
	}

	.condition-label {
		color: var(--vip-muted);
		font-size: 10px;
	}

	.condition-value {
		color: var(--vip-tx);
		font-size: 11.5px;
		font-weight: 700;
	}

	.condition-met-card {
		border-color: rgba(212, 180, 117, 0.28);
		background: rgba(212, 180, 117, 0.1);
	}

	.condition-met-card .condition-value {
		color: var(--vip-gold-light);
	}

	/* 次按钮：透明磨砂胶囊 + 香槟字，不再用实心金 */
	.condition-action {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 24px;
		padding: 0 10px;
		border: 1px solid rgba(212, 180, 117, 0.32);
		border-radius: 999px;
		background: rgba(212, 180, 117, 0.1);
	}

	.condition-action text {
		color: var(--vip-gold-light);
		font-size: 10.5px;
		font-weight: 700;
	}

	.condition-action:active {
		background: rgba(212, 180, 117, 0.18);
	}

	.privilege-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 6px;
		margin-top: 7px;
	}

	.privilege-card {
		display: flex;
		align-items: center;
		gap: 5px;
		padding: 7px 8px;
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.035);
	}

	.privilege-card.wide {
		grid-column: span 2;
	}

	.privilege-label {
		flex: 1;
		min-width: 0;
		color: var(--vip-gray);
		font-size: 10px;
	}

	.privilege-value {
		color: var(--vip-gold-light);
		font-size: 11.5px;
		font-weight: 800;
	}

	/* ── 规则 ── */
	.vip-rules-card {
		padding: 12px;
		border: 1px solid rgba(255, 255, 255, 0.07);
		border-radius: 14px;
		background: linear-gradient(180deg, #26262A 0%, #19191C 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.12),
			0 6px 16px rgba(0, 0, 0, 0.45);
	}

	.vip-rules-head {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-bottom: 9px;
		color: var(--vip-tx);
		font-size: 12.5px;
		font-weight: 800;
	}

	.vip-rule-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.vip-rule-item {
		display: flex;
		gap: 7px;
		align-items: flex-start;
	}

	.vip-rule-index {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 17px;
		height: 17px;
		border-radius: 5px;
		background: rgba(212, 180, 117, 0.12);
		color: var(--vip-gold);
		font-size: 9.5px;
		font-weight: 800;
		line-height: 1;
	}

	.vip-rule-text {
		flex: 1;
		color: var(--vip-gray);
		font-size: 11px;
		line-height: 1.55;
	}

	/* ── 空态 / 骨架 ── */
	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 40px 20px;
	}

	.empty-title {
		color: var(--vip-gray);
		font-size: 12.5px;
		font-weight: 600;
	}

	.retry-btn {
		padding: 7px 18px;
		border: 1px solid rgba(212, 180, 117, 0.32);
		border-radius: 999px;
		background: rgba(212, 180, 117, 0.1);
	}

	.retry-btn text {
		color: var(--vip-gold-light);
		font-size: 11.5px;
		font-weight: 700;
	}

	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.skeleton-card {
		height: 96px;
		border-radius: 16px;
		background: rgba(255, 255, 255, 0.05);
	}

	.skeleton-card.small {
		height: 56px;
		border-radius: 14px;
	}

	.shimmer {
		background-image: linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.06) 50%, rgba(255, 255, 255, 0) 100%);
		background-size: 300px 100%;
		animation: shimmer 1.4s infinite;
	}

	@keyframes shimmer {
		0% {
			background-position: -300px 0;
		}

		100% {
			background-position: 300px 0;
		}
	}

	.bottom-pad {
		/* 顶过底部导航（约 78px）再留 18px，最后一张等级卡能完整滚出导航栏 */
		height: calc(96px + env(safe-area-inset-bottom));
	}
</style>
