<template>
	<view class="security-page">
		<view class="page-bg"></view>

		<!-- 顶部导航：与首页/客服页一致的纯平磨砂页头，不再用弹窗金框位图 -->
		<view class="sec-header">
			<button class="sec-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#E2D4BC"></uni-icons>
			</button>
			<view class="sec-head-copy">
				<text class="sec-title">{{ $t('drawer.items.security') }}</text>
				<text class="sec-sub">{{ $t('security.pageDesc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- ── 安全等级主卡 ── -->
				<view class="sec-hero">
					<view class="sec-hero-top">
						<view class="sec-shield">
							<uni-icons custom-prefix="iconfont" type="icon-anquandengji" size="26" color="#141311"></uni-icons>
						</view>
						<view class="sec-hero-copy">
							<text class="sec-hero-label">{{ $t('security.levelTitle') }}</text>
							<text class="sec-hero-level">{{ $t('security.level.' + securityLevel) }}</text>
						</view>
						<view class="sec-score">
							<text class="sec-score-val">{{ securityScore }}</text>
							<text class="sec-score-max">/4</text>
						</view>
					</view>

					<view class="sec-bar">
						<view
							v-for="i in 4"
							:key="i"
							:class="['sec-bar-seg', { 'is-on': i <= securityScore }]"
						></view>
					</view>

					<view v-if="securityAdviceItems.length" class="sec-advice">
						<view
							v-for="item in securityAdviceItems"
							:key="item.key"
							class="sec-advice-row"
						>
							<view class="sec-advice-dot"></view>
							<text class="sec-advice-text">{{ item.text }}</text>
						</view>
					</view>

					<view class="sec-meta">
						<uni-icons type="clock" size="13" color="#6E6559"></uni-icons>
						<text class="sec-meta-text">{{ $t('security.lastLogin') }} {{ lastLoginTime }}</text>
					</view>
				</view>

				<!-- ── 密码管理 ── -->
				<view class="sec-section">
					<text class="sec-section-title">{{ $t('security.passwords') }}</text>
					<view class="sec-card">
						<view
							v-for="(item, index) in passwordItems"
							:key="item.key"
							:class="['sec-row', { 'is-last': index === passwordItems.length - 1 }]"
							@tap="handleTap(item)"
						>
							<view class="sec-row-ico">
								<uni-icons
									v-if="item.customPrefix"
									:custom-prefix="item.customPrefix"
									:type="item.icon"
									size="20"
									color="#C8B08A"
								></uni-icons>
								<uni-icons
									v-else
									:type="item.icon"
									size="20"
									color="#C8B08A"
								></uni-icons>
							</view>
							<view class="sec-row-copy">
								<text class="sec-row-title">{{ item.label }}</text>
								<text v-if="item.desc" class="sec-row-desc">{{ item.desc }}</text>
							</view>
							<text class="sec-chev">›</text>
						</view>
					</view>
				</view>

				<!-- ── 账号绑定 ── -->
				<view class="sec-section">
					<text class="sec-section-title">{{ $t('security.bindings') }}</text>
					<view class="sec-card">
						<view
							v-for="(item, index) in bindingItems"
							:key="item.key"
							:class="['sec-row', { 'is-last': index === bindingItems.length - 1 }]"
							@tap="handleTap(item)"
						>
							<view class="sec-row-ico">
								<uni-icons :type="item.icon" size="20" color="#C8B08A"></uni-icons>
							</view>
							<view class="sec-row-copy">
								<text class="sec-row-title">{{ item.label }}</text>
								<text v-if="item.desc" class="sec-row-desc">{{ item.desc }}</text>
							</view>
							<view :class="['sec-tag', item.bound ? 'is-bound' : 'is-unbound']">
								<text class="sec-tag-text">
									{{ item.bound ? $t('security.bound') : $t('security.unbound') }}
								</text>
							</view>
							<text class="sec-chev">›</text>
						</view>
					</view>
				</view>

				<!-- ── 风险与帮助 ── -->
				<view class="sec-section">
					<text class="sec-section-title">{{ $t('security.risk') }}</text>
					<view class="sec-card">
						<view
							v-for="(item, index) in riskItems"
							:key="item.key"
							:class="['sec-row', { 'is-last': index === riskItems.length - 1 }]"
							@tap="handleTap(item)"
						>
							<view class="sec-row-ico">
								<uni-icons :type="item.icon" size="20" color="#C8B08A"></uni-icons>
							</view>
							<view class="sec-row-copy">
								<text class="sec-row-title">{{ item.label }}</text>
							</view>
							<text class="sec-chev">›</text>
						</view>
					</view>
				</view>

				<!-- ── 安全提示 ── -->
				<view class="sec-tip">
					<view class="sec-tip-ico">
						<uni-icons type="info-filled" size="16" color="#C8B08A"></uni-icons>
					</view>
					<text class="sec-tip-text">{{ $t('security.safetyTip') }}</text>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { navigateToWithProgress, reLaunchWithProgress } from '@/utils/route-progress.js'
	import { getPlayerState } from '@/api/profile.js'

	export default {
		name: 'SecurityPage',
		data() {
			return {
				userInfo: null,
				playerState: null
			}
		},
		computed: {
			maskedPhone() {
				const phone = String(
					(this.userInfo && (this.userInfo.mobile || this.userInfo.phone)) || ''
				)
				if (!phone) return '--'
				if (phone.length <= 7) return phone
				return phone.slice(0, 3) + '****' + phone.slice(-4)
			},
			lastLoginTime() {
				const t = (this.playerState && this.playerState.lastLoginTime)
					|| (this.userInfo && (this.userInfo.lastLoginTime || this.userInfo.lastLoginAt))
				if (!t) return '--'
				const d = typeof t === 'number' ? new Date(t) : new Date(t)
				if (isNaN(d.getTime())) return String(t)
				const pad = (n) => String(n).padStart(2, '0')
				return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
			},
			phoneIsBound() {
				if (this.playerState) return !!this.playerState.bindMobile
				return !!(this.userInfo && (this.userInfo.mobile || this.userInfo.phone))
			},
			emailIsBound() {
				if (this.playerState) return !!this.playerState.bindEmail
				return !!(this.userInfo && this.userInfo.email)
			},
			realNameVerified() {
				if (this.playerState) return !!this.playerState.bindRealName
				return !!(this.userInfo && (this.userInfo.realName || this.userInfo.curp || this.userInfo.ine || this.userInfo.idCard || this.userInfo.verified))
			},
			payPwdSet() {
				if (this.playerState) return !!this.playerState.bindSafePassword
				return !!(this.userInfo && (this.userInfo.hasPayPwd || this.userInfo.payPwdSet))
			},
			// 优先使用后端返回的 safeLevel（0-4），否则本地计算
			securityScore() {
				if (this.playerState && this.playerState.safeLevel != null) {
					return this.playerState.safeLevel
				}
				return [this.phoneIsBound, this.emailIsBound, this.realNameVerified, this.payPwdSet]
					.filter(Boolean).length
			},
			securityLevel() {
				if (this.securityScore <= 1) return 'low'
				if (this.securityScore <= 2) return 'medium'
				return 'high'
			},
			securityAdviceItems() {
				return [
					{
						key: 'payPwd',
						show: !this.payPwdSet,
						text: this.$t('security.advice.payPwd')
					},
					{
						key: 'mobile',
						show: !this.phoneIsBound,
						text: this.$t('security.advice.mobile')
					},
					{
						key: 'email',
						show: !this.emailIsBound,
						text: this.$t('security.advice.email')
					},
					{
						key: 'realName',
						show: !this.realNameVerified,
						text: this.$t('security.advice.realName')
					}
				].filter(item => item.show)
			},
			passwordItems() {
				return [
					{
						key: 'change-login-pwd',
						icon: 'locked',
						label: this.$t('settings.changeLoginPwd'),
						desc:  this.$t('settings.changeLoginPwdDesc'),
						url: '/change-login-pwd'
					},
					{
						key: 'change-pay-pwd',
						icon: 'icon-meiyuan',
						customPrefix: 'iconfont',
						label: this.payPwdSet
							? this.$t('settings.changePayPwd')
							: this.$t('security.setPayPwd'),
						desc: this.payPwdSet
							? this.$t('settings.changePayPwdDesc')
							: this.$t('security.setPayPwdDesc'),
						url: this.payPwdSet
							? '/change-pay-pwd?mode=change'
							: '/change-pay-pwd?mode=bind'
					}
				]
			},
			bindingItems() {
				const s = this.playerState || {}
				return [
					{
						key: 'bind-phone',
						icon: 'phone-filled',
						label: this.$t('security.bindPhone'),
						desc: s.mobile
							? s.mobile
							: (this.phoneIsBound ? this.maskedPhone : this.$t('security.bindPhoneDesc')),
						bound: this.phoneIsBound,
						url: '/profile'
					},
					{
						key: 'bind-email',
						icon: 'email-filled',
						label: this.$t('security.bindEmail'),
						desc: s.email
							? s.email
							: (this.emailIsBound ? (this.userInfo && this.userInfo.email || '') : this.$t('security.bindEmailDesc')),
						bound: this.emailIsBound,
						url: '/profile'
					},
					{
						key: 'real-name',
						icon: 'person',
						label: this.$t('security.realName'),
						desc: s.realName
							? s.realName
							: (this.realNameVerified ? this.$t('security.verified') : this.$t('security.realNameDesc')),
						bound: this.realNameVerified,
						url: '/realname'
					}
				]
			},
			riskItems() {
				return [
					{
						key: 'help',
						icon: 'help',
						label: this.$t('security.helpCenter'),
						url: '/security-faq'
					}
				]
			}
		},
		created() {
			this.enterSecurity()
		},
		onLoad() {
			this.enterSecurity()
		},
		onShow() {
			this.enterSecurity()
		},
		methods: {
			enterSecurity() {
				this.userInfo = getAuthSession().userInfo || this.userInfo
				// getPlayerSate 没有 @PassToken。每次显示都刷新，未登录先拦住。
				if (!isLoggedIn(getAuthSession())) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						requireLoginOrLeave()
					}
					return
				}
				this._loginGateShown = false
				this.fetchPlayerState()
			},
			async fetchPlayerState() {
				if (!isLoggedIn(getAuthSession())) return
				try {
					const res = await getPlayerState()
					if (res && res.data) {
						this.playerState = res.data
					}
				} catch (e) {
					// 接口失败时保持 userInfo 兜底
				}
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/account' })
				}
			},
			handleTap(item) {
				if (item.url) {
					navigateToWithProgress({ url: item.url })
					return
				}
				uni.showToast({ title: item.label, icon: 'none' })
			}
		}
	}
</script>

<style>
	page { background: transparent; }

	html .security-page.security-page,
	html .security-page.security-page .page-bg,
	html[data-theme='light'] .security-page.security-page,
	html[data-theme='light'] .security-page.security-page .page-bg {
		background-color: #0B0B0D !important;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(212, 175, 115, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #161514 0%, #0B0B0D 100%) !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
	}
</style>

<style scoped>
	button {
		padding: 0; margin: 0; border: 0; border-radius: 0;
		background: transparent; color: inherit; font: inherit; line-height: normal;
	}
	button::after { display: none; }

	/* ── 首页风格令牌（与「我的」/客服页同一套实测色值） ───── */
	.security-page {
		--sec-gold: #DFC79E;
		--sec-gold-deep: #A88B5B;
		--sec-gold-line: rgba(212, 175, 115, 0.24);
		--sec-gold-soft: rgba(212, 175, 115, 0.12);
		--sec-card-bg: #131315;
		--sec-card-grad: radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%);
		--sec-menu-bg: rgba(255, 255, 255, 0.024);
		--sec-line: rgba(255, 255, 255, 0.06);
		--sec-row-line: rgba(255, 255, 255, 0.04);
		--sec-tx: #F3E5D0;
		--sec-tx-menu: #E2D4BC;
		--sec-tx-sub: #8C8275;
		--sec-tx-label: #8C7E6A;
		--sec-tx-dim: #6E6559;
		--sec-ico: #C8B08A;
		--sec-ink: #141311;

		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: transparent;
		color: var(--sec-tx);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: transparent;
		pointer-events: none;
	}

	/* ── 顶部导航（纯平 + 毛玻璃 + 6% 白细分隔线） ────────── */
	.sec-header {
		position: fixed;
		left: 0; right: 0; top: 0;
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
		border-bottom: 1px solid var(--sec-line);
		background: rgba(11, 11, 13, 0.86);
		backdrop-filter: blur(18px) saturate(1.15);
		-webkit-backdrop-filter: blur(18px) saturate(1.15);
	}

	.sec-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
	}

	.sec-back:active { background: rgba(255, 255, 255, 0.09); }

	.sec-head-copy {
		display: flex; flex: 1;
		flex-direction: column; gap: 6rpx; min-width: 0;
	}

	.sec-title {
		color: var(--sec-tx);
		font-size: 34rpx;
		font-weight: 800;
		line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.sec-sub {
		overflow: hidden;
		color: var(--sec-tx-sub);
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1.3;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	/* ── 内容区域 ─────────────────────────────── */
	.content-scroll { position: relative; z-index: 1; height: 100vh; height: var(--real-vh, 100lvh); }

	.page-content {
		box-sizing: border-box;
		width: 100%; max-width: 1180px;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx 0;
	}

	.bottom-pad { height: calc(60rpx + env(safe-area-inset-bottom)); }

	/* ── 安全等级主卡 ─────────────────────────── */
	.sec-hero {
		box-sizing: border-box;
		padding: 28rpx;
		border: 1px solid var(--sec-gold-line);
		border-radius: 32rpx;
		background-color: var(--sec-card-bg);
		background-image:
			radial-gradient(120% 130% at 8% 0%, rgba(212, 175, 115, 0.14), transparent 52%),
			var(--sec-card-grad);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.10), 0 12rpx 32rpx rgba(0, 0, 0, 0.35);
	}

	.sec-hero-top {
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	/* 盾牌：香槟渐变实心圆 + 深色字，替代原来的金色圆环图标 */
	.sec-shield {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 76rpx;
		height: 76rpx;
		border-radius: 50%;
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.45);
	}

	.sec-hero-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.sec-hero-label {
		color: var(--sec-tx-sub);
		font-size: 21rpx;
		font-weight: 600;
		letter-spacing: 0.4px;
		line-height: 1;
	}

	.sec-hero-level {
		color: var(--sec-tx);
		font-size: 32rpx;
		font-weight: 800;
		line-height: 1.15;
	}

	.sec-score {
		display: flex;
		align-items: baseline;
		gap: 2rpx;
		flex-shrink: 0;
		height: 44rpx;
		padding: 0 16rpx;
		border: 1px solid var(--sec-gold-line);
		border-radius: 999rpx;
		background: var(--sec-gold-soft);
	}

	.sec-score-val {
		color: var(--sec-gold);
		font-size: 24rpx;
		font-weight: 800;
		line-height: 44rpx;
	}

	.sec-score-max {
		color: rgba(223, 199, 158, 0.6);
		font-size: 20rpx;
		font-weight: 700;
		line-height: 44rpx;
	}

	.sec-bar {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-top: 22rpx;
	}

	.sec-bar-seg {
		flex: 1;
		height: 8rpx;
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.08);
		transition: background 300ms ease;
	}

	/* 竖向渐变：每段色相一致，连起来读作一条进度条，而不是四段各自明暗 */
	.sec-bar-seg.is-on {
		background: linear-gradient(180deg, #EBD6B2 0%, #C8A97A 100%);
	}

	.sec-advice {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		margin-top: 22rpx;
	}

	.sec-advice-row {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		min-width: 0;
	}

	.sec-advice-dot {
		flex-shrink: 0;
		width: 8rpx;
		height: 8rpx;
		margin-top: 12rpx;
		border-radius: 50%;
		background: var(--sec-gold);
		opacity: 0.75;
	}

	.sec-advice-text {
		flex: 1;
		min-width: 0;
		color: #C8B08A;
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1.45;
	}

	.sec-meta {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-top: 22rpx;
		padding-top: 22rpx;
		border-top: 1px solid var(--sec-row-line);
	}

	.sec-meta-text {
		color: var(--sec-tx-sub);
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1;
	}

	/* ── 分区标题 ─────────────────────────────── */
	.sec-section { margin-top: 36rpx; }

	.sec-section-title {
		display: block;
		margin: 0 0 16rpx;
		padding-left: 4rpx;
		color: var(--sec-tx-label);
		font-size: 22rpx;
		font-weight: 600;
		letter-spacing: 1rpx;
		line-height: 1;
		text-transform: uppercase;
	}

	/* ── 菜单卡（2.4% 白面 + 6% 白线，行间 4% 白分隔线） ──── */
	.sec-card {
		overflow: hidden;
		border: 1px solid var(--sec-line);
		border-radius: 28rpx;
		background: var(--sec-menu-bg);
	}

	.sec-row {
		display: flex;
		align-items: center;
		gap: 22rpx;
		padding: 26rpx 28rpx;
		border-bottom: 1px solid var(--sec-row-line);
	}

	.sec-row.is-last { border-bottom: 0; }

	.sec-row:active { background: rgba(255, 255, 255, 0.04); }

	/* 图标回到首页抽屉的裸图标：无金环、无底框 */
	.sec-row-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 40rpx;
		height: 40rpx;
		color: var(--sec-ico);
	}

	.sec-row-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.sec-row-title {
		color: var(--sec-tx-menu);
		font-size: 28rpx;
		font-weight: 600;
		line-height: 1.25;
	}

	.sec-row-desc {
		color: var(--sec-tx-sub);
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1.4;
		white-space: normal;
		word-break: break-word;
	}

	.sec-chev {
		flex-shrink: 0;
		color: var(--sec-tx-dim);
		font-size: 34rpx;
		font-weight: 400;
		line-height: 1;
	}

	/* 绑定状态标签 */
	.sec-tag {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		height: 38rpx;
		padding: 0 14rpx;
		border-radius: 999rpx;
	}

	.sec-tag.is-bound {
		border: 1px solid var(--sec-gold-line);
		background: var(--sec-gold-soft);
	}

	.sec-tag.is-unbound {
		border: 1px solid rgba(255, 255, 255, 0.08);
		background: rgba(255, 255, 255, 0.05);
	}

	.sec-tag-text {
		font-size: 19rpx;
		font-weight: 700;
		line-height: 1;
	}

	.sec-tag.is-bound   .sec-tag-text { color: var(--sec-gold); }
	.sec-tag.is-unbound .sec-tag-text { color: var(--sec-tx-sub); }

	/* ── 底部安全提示 ─────────────────────────── */
	.sec-tip {
		display: flex;
		align-items: flex-start;
		gap: 16rpx;
		margin-top: 32rpx;
		padding: 24rpx 26rpx;
		border: 1px solid var(--sec-line);
		border-radius: 24rpx;
		background: var(--sec-menu-bg);
	}

	.sec-tip-ico { flex-shrink: 0; padding-top: 2rpx; }

	.sec-tip-text {
		flex: 1;
		min-width: 0;
		color: var(--sec-tx-sub);
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1.6;
	}

	@media screen and (min-width: 99999px) {
		.page-content { padding-left: 40rpx; padding-right: 40rpx; }
	}
</style>
