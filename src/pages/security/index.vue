<template>
	<view class="security-page">
		<view class="page-bg"></view>

		<!-- 顶部导航 -->
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('drawer.items.security') }}</text>
				<text class="header-desc">{{ $t('security.pageDesc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- ── 安全状态卡 ── -->
				<view class="status-card">
					<!-- 盾牌装饰 -->
					<view class="shield-wrap">
						<view :class="['shield-icon', 'level-' + securityLevel]">
							<uni-icons  custom-prefix="iconfont" type="icon-anquandengji" size="28" :color="securityLevelColor"></uni-icons>
						</view>
					</view>

					<view class="status-main">
						<!-- 安全等级标题 + 等级条 -->
						<view class="level-row">
							<text class="level-label">{{ $t('security.levelTitle') }}</text>
							<view class="level-bar">
								<view
									v-for="i in 4"
									:key="i"
									:class="['level-dot', { 'is-on': i <= securityScore, ['tone-' + securityLevel]: i <= securityScore }]"
								></view>
							</view>
							<text :class="['level-badge', 'level-' + securityLevel]">
								{{ $t('security.level.' + securityLevel) }}
							</text>
						</view>

						<view v-if="securityAdviceItems.length" class="security-advice-list">
							<view
								v-for="item in securityAdviceItems"
								:key="item.key"
								class="security-advice-item"
							>
								<uni-icons type="info-filled" size="13" color="var(--th-gold-amber)"></uni-icons>
								<text class="security-advice-text">{{ item.text }}</text>
							</view>
						</view>

						<!-- 上次登录 -->
						<view class="status-meta">
							<view class="meta-row">
								<uni-icons type="clock" size="14" color="rgba(var(--th-tx-rgb), 0.85)"></uni-icons>
								<text class="meta-text">{{ $t('security.lastLogin') }} {{ lastLoginTime }}</text>
							</view>
						</view>
					</view>
				</view>

				<!-- ── 密码管理 ── -->
				<view class="menu-section">
					<text class="section-title">{{ $t('security.passwords') }}</text>
					<view class="menu-card">
						<view
							v-for="(item, index) in passwordItems"
							:key="item.key"
							:class="['menu-row', { 'is-last': index === passwordItems.length - 1 }]"
							@tap="handleTap(item)"
						>
							<view :class="['row-icon', 'is-' + item.tone]">
								<uni-icons
									v-if="item.customPrefix"
									:custom-prefix="item.customPrefix"
									:type="item.icon"
									size="20"
									color="currentColor"
								></uni-icons>
								<uni-icons
									v-else
									:type="item.icon"
									size="20"
									color="currentColor"
								></uni-icons>
							</view>
							<view class="row-copy">
								<text class="row-title">{{ item.label }}</text>
								<text v-if="item.desc" class="row-desc">{{ item.desc }}</text>
							</view>
							<view class="row-arrow"></view>
						</view>
					</view>
				</view>

				<!-- ── 账号绑定 ── -->
				<view class="menu-section">
					<text class="section-title">{{ $t('security.bindings') }}</text>
					<view class="menu-card">
						<view
							v-for="(item, index) in bindingItems"
							:key="item.key"
							:class="['menu-row', { 'is-last': index === bindingItems.length - 1 }]"
							@tap="handleTap(item)"
						>
							<view :class="['row-icon', 'is-' + item.tone]">
								<uni-icons :type="item.icon" size="20" color="currentColor"></uni-icons>
							</view>
							<view class="row-copy">
								<text class="row-title">{{ item.label }}</text>
								<text v-if="item.desc" class="row-desc">{{ item.desc }}</text>
							</view>
							<view :class="['status-tag', item.bound ? 'is-bound' : 'is-unbound']">
								<text class="status-tag-text">
									{{ item.bound ? $t('security.bound') : $t('security.unbound') }}
								</text>
							</view>
							<view class="row-arrow"></view>
						</view>
					</view>
				</view>

				<!-- ── 风险与帮助 ── -->
				<view class="menu-section">
					<text class="section-title">{{ $t('security.risk') }}</text>
					<view class="menu-card">
						<view
							v-for="(item, index) in riskItems"
							:key="item.key"
							:class="['menu-row', { 'is-last': index === riskItems.length - 1 }]"
							@tap="handleTap(item)"
						>
							<view :class="['row-icon', 'is-' + item.tone]">
								<uni-icons :type="item.icon" size="20" color="currentColor"></uni-icons>
							</view>
							<view class="row-copy">
								<text class="row-title">{{ item.label }}</text>
							</view>
							<view class="row-arrow"></view>
						</view>
					</view>
				</view>

				<!-- ── 安全提示 ── -->
				<view class="safety-tip">
					<view class="tip-icon-wrap">
						<uni-icons type="info-filled" size="24" color="var(--th-gold)"></uni-icons>
					</view>
					<text class="tip-text">{{ $t('security.safetyTip') }}</text>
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
			securityLevelIcon() {
				if (this.securityLevel === 'high')   return 'locked'
				if (this.securityLevel === 'medium') return 'lock'
				return 'info'
			},
			securityLevelColor() {
				if (this.securityLevel === 'high')   return 'var(--th-accent)'
				if (this.securityLevel === 'medium') return 'var(--th-gold-amber)'
				return 'var(--th-danger)'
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
						tone: 'blue',
						label: this.$t('settings.changeLoginPwd'),
						desc:  this.$t('settings.changeLoginPwdDesc'),
						url: '/change-login-pwd'
					},
					{
						key: 'change-pay-pwd',
						icon: 'icon-meiyuan',
						tone: 'gold',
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
						tone: 'blue',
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
						tone: 'gold',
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
						tone: 'cyan',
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
					// {
					// 	key: 'appeal',
					// 	icon: 'info',
					// 	tone: 'orange',
					// 	label: this.$t('security.appeal')
					// },
					{
						key: 'help',
						icon: 'help',
						tone: 'cyan',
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
		background-color: #0a0a0a !important;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%) !important;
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

	/* ── 页面结构 ─────────────────────────────── */
	.security-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: transparent;
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background-color: #0a0a0a;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		pointer-events: none;
	}

	/* ── 顶部导航 ─────────────────────────────── */
	.page-header {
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
		display: flex; flex: 1;
		flex-direction: column; gap: 8rpx; min-width: 0;
	}

	.header-title {
		color: var(--th-tx-strong); font-size: 34rpx; font-weight: 900; line-height: 1.1;
	}

	.header-desc {
		color: rgba(var(--th-tx-rgb), 0.85); font-size: 22rpx; font-weight: 700; line-height: 1.2;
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

	/* ── 安全状态卡 ── */
	.status-card {
		display: flex;
		align-items: center;
		gap: 24rpx;
		margin-bottom: 28rpx;
		padding: 28rpx 28rpx 28rpx 24rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 26rpx;
		background:
			linear-gradient(135deg, rgba(var(--th-accent-rgb), 0.12), rgba(var(--th-blue-rgb), 0.06) 60%, transparent),
			rgba(var(--th-panel-rgb), 0.94);
		overflow: hidden;
		position: relative;
	}

	.status-card::after {
		content: '';
		position: absolute;
		right: -60rpx; top: -60rpx;
		width: 200rpx; height: 200rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.12);
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.04);
	}

	/* 盾牌图标 */
	.shield-wrap { flex-shrink: 0; }

	.shield-icon {
		width: 88rpx; height: 88rpx;
		border-radius: 24rpx;
		display: flex; align-items: center; justify-content: center;
	}

	.shield-icon.level-high   { background: rgba(var(--th-accent-rgb), 0.18); }
	.shield-icon.level-medium { background: rgba(var(--th-gold-rgb), 0.18); }
	.shield-icon.level-low    { background: rgba(var(--th-red-2-rgb), 0.18); }

	.shield-body { line-height: 1; }

	.shield-text { font-size: 40rpx; }

	/* 状态主体 */
	.status-main { flex: 1; min-width: 0; }

	.level-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-bottom: 16rpx;
	}

	.level-label {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 800;
		flex-shrink: 0;
	}

	.level-bar {
		display: flex;
		align-items: center;
		gap: 6rpx;
		flex: 1;
	}

	.level-dot {
		flex: 1;
		height: 8rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.1);
		transition: background 300ms ease;
	}

	.level-dot.is-on.tone-high   { background: var(--th-accent); }
	.level-dot.is-on.tone-medium { background: var(--th-gold-amber); }
	.level-dot.is-on.tone-low    { background: var(--th-danger); }

	.level-badge {
		flex-shrink: 0;
		padding: 5rpx 14rpx;
		border-radius: 999rpx;
		font-size: 20rpx;
		font-weight: 900;
		line-height: 1;
	}

	.level-badge.level-high   { background: rgba(var(--th-accent-rgb), 0.16);  color: var(--th-accent); }
	.level-badge.level-medium { background: rgba(var(--th-gold-rgb), 0.16);  color: var(--th-gold-amber); }
	.level-badge.level-low    { background: rgba(var(--th-red-2-rgb), 0.16);   color: var(--th-danger); }

	.security-advice-list {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		margin-bottom: 14rpx;
	}

	.security-advice-item {
		display: flex;
		align-items: flex-start;
		gap: 8rpx;
		min-width: 0;
	}

	.security-advice-text {
		flex: 1;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.35;
	}

	.status-meta {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.meta-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.meta-text {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1;
	}

	/* ── 分区 ─────────────────────────────────── */
	.menu-section { margin-bottom: 28rpx; }

	.section-title {
		display: block;
		margin-bottom: 14rpx;
		padding-left: 4rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	/* ── 菜单卡片 ─────────────────────────────── */
	.menu-card {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
		overflow: visible;
		border: 0;
		border-radius: 0;
		background: transparent;
	}

	.menu-row {
		display: flex;
		align-items: center;
		gap: 14rpx;
		min-height: 132rpx;
		padding: 22rpx 48rpx 22rpx 28rpx;
		border: 0;
		border-radius: 0;
		background-color: transparent;
		background-image: url('/static/beijn/zhanghu.webp');
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		box-sizing: border-box;
	}

	.menu-row:active { opacity: 0.88; }
	.menu-row.is-last { border-bottom: 0; }

	.row-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 52rpx;
		height: 52rpx;
		border: 3rpx solid rgba(212, 175, 55, 0.9);
		border-radius: 50%;
		background: radial-gradient(circle at 50% 42%, rgba(72, 56, 22, 0.72), rgba(8, 8, 8, 0.88));
		color: #f6d98a;
	}

	.row-copy {
		display: flex; flex: 1;
		flex-direction: column; gap: 4rpx; min-width: 0;
	}

	.row-title {
		color: #f6d98a;
		font-size: 30rpx;
		font-weight: 800;
		line-height: 1.15;
	}

	.row-desc {
		color: rgba(246, 217, 138, 0.72);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.32;
		white-space: normal;
		word-break: break-word;
	}

	.row-arrow {
		position: relative;
		flex-shrink: 0;
		width: 14rpx;
		height: 14rpx;
		margin-left: 12rpx;
		border-top: 3rpx solid #f6d98a;
		border-right: 3rpx solid #f6d98a;
		transform: rotate(45deg);
	}

	/* 绑定状态标签 */
	.status-tag {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		height: 40rpx;
		padding: 0 14rpx;
		border-radius: 999rpx;
		margin-right: 0;
	}

	.status-tag.is-bound {
		background: rgba(var(--th-accent-rgb), 0.14);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
	}

	.status-tag.is-unbound {
		background: rgba(var(--th-ink-rgb), 0.06);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
	}

	.status-tag-text {
		font-size: 20rpx; font-weight: 900; line-height: 1;
	}

	.status-tag.is-bound   .status-tag-text { color: var(--th-accent); }
	.status-tag.is-unbound .status-tag-text { color: rgba(var(--th-tx-rgb), 0.75); }

	/* ── 色调 ─────────────────────────────────── */
	.is-blue   { background: rgba(var(--th-blue-rgb), 0.16);  color: var(--th-blue); }
	.is-gold   { background: rgba(var(--th-amber-rgb), 0.18);  color: #a87b00; }
	.is-cyan   { background: rgba(var(--th-cyan-rgb), 0.16);  color: #0b7c93; }
	.is-orange { background: rgba(198, 93, 8, 0.14);  color: #c65d08; }
	.is-green  { background: rgba(var(--th-accent-rgb), 0.16);   color: var(--th-accent-2); }

	/* ── 底部安全提示 ─────────────────────────── */
	.safety-tip {
		display: flex;
		align-items: flex-start;
		gap: 16rpx;
		padding: 24rpx 22rpx;
		margin-bottom: 28rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.28);
		border-radius: 18rpx;
		background: rgba(var(--th-gold-rgb), 0.08);
	}

	.tip-icon-wrap { flex-shrink: 0; padding-top: 2rpx; }

	.tip-text {
		flex: 1;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.65;
	}

	@media screen and (min-width: 99999px) {
		.page-content { padding-left: 40rpx; padding-right: 40rpx; }
	}
</style>
