<template>
	<view class="clp-page">
		<view class="page-bg"></view>

		<!-- 顶部导航 -->
		<view class="sec-header">
			<button class="sec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#8DAEC5"></uni-icons>
			</button>
			<view class="sec-copy">
				<text class="sec-title">{{ $t('changePwd.loginTitle') }}</text>
				<text class="sec-sub">{{ $t('changePwd.loginDesc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- 表单卡片 -->
				<view class="menu-section">
					<view class="menu-card form-card">

						<!-- 原密码 -->
						<view class="field-group">
							<text class="field-label">{{ $t('changePwd.oldPwd') }}</text>
							<c-input
								v-model="form.oldPassword"
								type="password"
								:placeholder="$t('changePwd.oldPwdPlaceholder')"
								:has-error="showErrors && !oldPwdValid"
							/>
							<text v-if="showErrors && !oldPwdValid" class="field-error">
								{{ $t('changePwd.oldPwdRequired') }}
							</text>
						</view>

						<view class="field-divider"></view>

						<!-- 新密码 -->
						<view class="field-group">
							<text class="field-label">{{ $t('changePwd.newPwd') }}</text>
							<c-input
								v-model="form.newPassword"
								type="password"
								:placeholder="$t('changePwd.newPwdPlaceholder')"
								:has-error="showErrors && !newPwdValid"
							/>
							<!-- 强度仪表条 -->
							<view v-if="form.newPassword" class="password-meter">
								<view class="password-meter-track">
									<view :class="['password-meter-fill', newPwdStrengthClass]"></view>
								</view>
								<text :class="['password-meter-text', newPwdStrengthClass]">{{ newPwdStrengthText }}</text>
							</view>
							<!-- 规则 Pills -->
							<view v-if="form.newPassword" class="password-rules">
								<text :class="['password-rule', { pass: newPwdRules.length }]">{{ $t('changePwd.pwdRuleLength') }}</text>
								<text :class="['password-rule', { pass: newPwdRules.upper }]">{{ $t('changePwd.pwdRuleUpper') }}</text>
								<text :class="['password-rule', { pass: newPwdRules.lower }]">{{ $t('changePwd.pwdRuleLower') }}</text>
								<text :class="['password-rule', { pass: newPwdRules.number }]">{{ $t('changePwd.pwdRuleNumber') }}</text>
								<text :class="['password-rule', { pass: newPwdRules.special }]">{{ $t('changePwd.pwdRuleSpecial') }}</text>
							</view>
							<text v-if="showErrors && !newPwdValid" class="field-error">
								{{ $t('changePwd.newPwdStrong') }}
							</text>
						</view>

						<view class="field-divider"></view>

						<!-- 确认新密码 -->
						<view class="field-group">
							<text class="field-label">{{ $t('changePwd.confirmPwd') }}</text>
							<c-input
								v-model="form.confirmPassword"
								type="password"
								:placeholder="$t('changePwd.confirmPwdPlaceholder')"
								:has-error="showErrors && !confirmValid"
							/>
							<text v-if="showErrors && !confirmValid" class="field-error">
								{{ $t('changePwd.confirmMismatch') }}
							</text>
						</view>

					</view>
				</view>

				<!-- 提交按钮 -->
				<button
					class="submit-btn"
					:disabled="submitting"
					@tap="handleSubmit"
				>
					<text class="submit-text">
						{{ submitting ? $t('common.loading') : $t('changePwd.submitBtn') }}
					</text>
				</button>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { changeLoginPassword } from '@/api/security.js'

	export default {
		name: 'ChangeLoginPwdPage',
		data() {
			return {
				submitting: false,
				showErrors: false,
				form: {
					oldPassword: '',
					newPassword: '',
					confirmPassword: ''
				}
			}
		},
		computed: {
			oldPwdValid() {
				return String(this.form.oldPassword || '').length > 0
			},
			// 与注册页保持一致的 5 项规则
			newPwdRules() {
				const pwd = String(this.form.newPassword || '')
				return {
					length:  pwd.length >= 8,
					upper:   /[A-ZÁÉÍÓÚÜÑ]/.test(pwd),
					lower:   /[a-záéíóúüñ]/.test(pwd),
					number:  /\d/.test(pwd),
					special: /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/.test(pwd)
				}
			},
			newPwdScore() {
				const r = this.newPwdRules
				return [r.length, r.upper, r.lower, r.number, r.special].filter(Boolean).length
			},
			newPwdStrengthClass() {
				if (this.newPwdScore <= 2) return 'weak'
				if (this.newPwdScore <= 4) return 'medium'
				return 'strong'
			},
			newPwdStrengthText() {
				if (this.newPwdScore <= 2) return this.$t('changePwd.pwdStrengthWeak')
				if (this.newPwdScore <= 4) return this.$t('changePwd.pwdStrengthMedium')
				return this.$t('changePwd.pwdStrengthStrong')
			},
			newPwdValid() {
				return this.newPwdScore === 5
			},
			confirmValid() {
				return this.form.confirmPassword === this.form.newPassword && this.newPwdValid
			},
			canSubmit() {
				return this.oldPwdValid && this.newPwdValid && this.confirmValid
			}
		},
		methods: {
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					uni.reLaunch({ url: '/security' })
				}
			},
			async handleSubmit() {
				this.showErrors = true
				if (!this.canSubmit) return
				this.submitting = true
				try {
					await changeLoginPassword({
						oldPassword: this.form.oldPassword,
						newPassword: this.form.newPassword
					})
					uni.showToast({ title: this.$t('changePwd.loginSuccess'), icon: 'success', duration: 2000 })
					setTimeout(() => this.goBack(), 1800)
				} catch (e) {
					const msg = (e && e.message) || this.$t('changePwd.loginFail')
					uni.showToast({ title: msg, icon: 'none', duration: 2500 })
				} finally {
					this.submitting = false
				}
			}
		}
	}
</script>

<style>
	page { background: transparent; }

	html .clp-page.clp-page,
	html .clp-page.clp-page .page-bg,
	html[data-theme='light'] .clp-page.clp-page,
	html[data-theme='light'] .clp-page.clp-page .page-bg {
		background-color: #0B0B0D !important;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(120, 171, 207, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #141516 0%, #0B0B0D 100%) !important;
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

	/* ── 页面结构 ── */
	.clp-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: transparent;
		color: var(--th-tx-strong);
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background-color: #0a0a0a;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(63, 145, 204, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(63, 145, 204, 0.08), transparent 38%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		pointer-events: none;
	}

	/* ── 顶部导航：与首页 topbar 同规格（58px + 安全区、#0B0B0D + 金线） ── */
	.sec-header {
		position: fixed;
		left: 0; right: 0; top: 0;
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
		display: flex; align-items: center; justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		width: 28px; height: 28px;
		padding: 4px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: #8DAEC5;
	}
	.sec-back:active { background: rgba(255, 255, 255, 0.06); }

	.sec-copy {
		display: flex; flex: 1;
		flex-direction: column; gap: 2px; min-width: 0;
	}

	.sec-title {
		display: block;
		color: #B4D6DD; font-size: 17px; font-weight: 700; line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.sec-sub {
		display: block;
		overflow: hidden;
		color: #76828B; font-size: 11px; font-weight: 500; line-height: 1.2;
		white-space: nowrap; text-overflow: ellipsis;
	}

	/* ── 内容区域 ── */
	.content-scroll { position: relative; z-index: 1; height: 100vh; height: var(--real-vh, 100lvh); }

	.page-content {
		box-sizing: border-box;
		width: 100%; max-width: 1180px;
		margin: 0 auto;
		padding: calc(58px + env(safe-area-inset-top) + 14px) 16px 0;
	}

	.bottom-pad { height: calc(60rpx + env(safe-area-inset-bottom)); }

	/* ── 表单卡片 ── */
	.menu-section { margin-bottom: 28rpx; }

	.menu-card {
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 22rpx;
		background: rgba(var(--th-panel-rgb), 0.9);
		overflow: hidden;
	}

	.form-card { padding: 8rpx 0; }

	.field-group {
		padding: 20rpx 28rpx 16rpx;
	}

	.field-label {
		display: block;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 800;
		margin-bottom: 10rpx;
		line-height: 1;
	}

	.field-error {
		display: block;
		margin-top: 8rpx;
		color: var(--th-danger);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.3;
	}

	/* ── 密码强度条 ── */
	.password-meter {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-top: 14rpx;
	}

	.password-meter-track {
		flex: 1;
		height: 8rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.08);
		overflow: hidden;
	}

	.password-meter-fill {
		height: 100%;
		border-radius: 999rpx;
		transition: width 0.3s ease, background 0.3s ease;
	}

	.password-meter-fill.weak   { width: 34%; background: var(--th-orange-2); }
	.password-meter-fill.medium { width: 68%; background: var(--th-gold-amber); }
	.password-meter-fill.strong { width: 100%; background: var(--th-accent); }

	.password-meter-text {
		flex-shrink: 0;
		font-size: 20rpx;
		font-weight: 700;
		line-height: 1;
	}

	.password-meter-text.weak   { color: var(--th-orange); }
	.password-meter-text.medium { color: var(--th-gold-amber); }
	.password-meter-text.strong { color: var(--th-accent); }

	/* ── 规则 Pills ── */
	.password-rules {
		display: flex;
		flex-wrap: wrap;
		gap: 10rpx;
		margin-top: 14rpx;
	}

	.password-rule {
		padding: 7rpx 16rpx;
		border-radius: 999rpx;
		font-size: 20rpx;
		font-weight: 700;
		line-height: 1;
		background: rgba(var(--th-ink-rgb), 0.06);
		color: rgba(var(--th-tx-rgb), 0.72);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		transition: background 0.2s ease, color 0.2s ease;
	}

	.password-rule.pass {
		background: rgba(var(--th-accent-rgb), 0.14);
		color: var(--th-accent);
		border-color: rgba(var(--th-accent-rgb), 0.28);
	}

	.field-divider {
		height: 1rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
		margin: 0 28rpx;
	}

	/* ── 提交按钮 ── */
	.submit-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 96rpx;
		border-radius: 22rpx;
		background: var(--th-accent);
		box-shadow: 0 14rpx 36rpx rgba(var(--th-accent-rgb), 0.28);
		margin-bottom: 20rpx;
		transition: opacity 200ms ease;
	}

	.submit-btn[disabled] {
		opacity: 0.45;
		box-shadow: none;
	}

	.submit-btn:active { opacity: 0.82; }

	.submit-text {
		color: var(--th-white);
		font-size: 30rpx;
		font-weight: 900;
	}
</style>
