<template>
	<view class="realname-page">
		<view class="page-bg"></view>

		<!-- 顶部导航 -->
		<view class="sec-header">
			<button class="sec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#C8B08A"></uni-icons>
			</button>
			<view class="sec-copy">
				<text class="sec-title">{{ $t('security.realName') }}</text>
				<text class="sec-sub">{{ $t('realname.pageDesc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- ── 已验证状态 ── -->
				<view v-if="verified" class="verified-hero">
					<view class="verified-seal">
						<view class="seal-ring"></view>
						<view class="seal-core">
							<uni-icons type="checkmarkempty" size="22" color="#CFA346"></uni-icons>
						</view>
					</view>
					<text class="verified-title">{{ $t('realname.verifiedTitle') }}</text>
					<text class="verified-desc">{{ $t('realname.verifiedDesc') }}</text>
				</view>

				<!-- 已验证：只读展示 -->
				<view v-if="verified" class="rn-section">
					<text class="rn-caption">{{ $t('realname.infoSection') }}</text>
					<view class="rn-card">
						<view class="info-row">
							<view class="info-label-wrap">
								<view class="info-dot"></view>
								<text class="info-label">{{ $t('realname.realName') }}</text>
							</view>
							<text class="info-value">{{ info.realName }}</text>
						</view>
						<view class="info-row">
							<view class="info-label-wrap">
								<view class="info-dot"></view>
								<text class="info-label">{{ $t('realname.ine') }}</text>
							</view>
							<text class="info-value">{{ maskedIne }}</text>
						</view>
						<view class="info-row is-last">
							<view class="info-label-wrap">
								<view class="info-dot"></view>
								<text class="info-label">{{ $t('realname.curp') }}</text>
							</view>
							<text class="info-value">{{ maskedCurp }}</text>
						</view>
					</view>
				</view>

				<!-- ── 未验证：表单 ── -->
				<view v-if="!verified" class="rn-section">
					<text class="rn-caption">{{ $t('realname.infoSection') }}</text>
					<view class="rn-card form-card">

						<!-- 真实姓名 -->
						<view class="field-group">
							<text class="field-label">{{ $t('realname.realName') }}</text>
							<c-input
								v-model="form.realName"
								:placeholder="$t('realname.realNamePlaceholder')"
								:has-error="showErrors && !realNameValid"
							/>
							<text v-if="showErrors && !realNameValid" class="field-error">
								{{ $t('realname.realNameError') }}
							</text>
						</view>

						<view class="field-divider"></view>

						<!-- INE -->
						<view class="field-group">
							<view class="field-header">
								<text class="field-label">{{ $t('realname.ine') }}</text>
								<text class="field-badge">18 caracteres</text>
							</view>
							<c-input
								v-model="form.ine"
								:placeholder="$t('realname.inePlaceholder')"
								:maxlength="18"
								:has-error="showErrors && !ineValid"
								@input="onIneInput"
							/>
							<text v-if="showErrors && !ineValid" class="field-error">
								{{ $t('realname.ineError') }}
							</text>
						</view>

						<view class="field-divider"></view>

						<!-- CURP -->
						<view class="field-group">
							<view class="field-header">
								<text class="field-label">{{ $t('realname.curp') }}</text>
								<text class="field-badge">18 caracteres</text>
							</view>
							<c-input
								v-model="form.curp"
								:placeholder="$t('realname.curpPlaceholder')"
								:maxlength="18"
								:has-error="showErrors && !curpValid"
								@input="onCurpInput"
							/>
							<text v-if="showErrors && !curpValid" class="field-error">
								{{ $t('realname.curpError') }}
							</text>
						</view>

					</view>
				</view>

				<!-- 隐私说明 -->
				<view v-if="verified" class="privacy-note is-verified">
					<uni-icons type="locked" size="15" color="#A08A5E"></uni-icons>
					<text class="privacy-text">{{ $t('realname.privacyNote') }}</text>
				</view>
				<view v-if="!verified" class="privacy-note">
					<uni-icons type="locked" size="15" color="#8C8275"></uni-icons>
					<text class="privacy-text">{{ $t('realname.privacyNote') }}</text>
				</view>

				<!-- 提交按钮 -->
				<button
					v-if="!verified"
					class="submit-btn"
					:disabled="submitting"
					@tap="handleSubmit"
				>
					<text class="submit-text">
						{{ submitting ? $t('realname.submitting') : $t('realname.submitBtn') }}
					</text>
				</button>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { getRealInfo, setRealInfo } from '@/api/profile.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'

	export default {
		name: 'RealnamePage',
		data() {
			return {
				submitting: false,
				verified: false,
				showErrors: false,
				info: { realName: '', ine: '', curp: '' },
				form: { realName: '', ine: '', curp: '' }
			}
		},
		computed: {
			realNameValid() {
				const v = String(this.form.realName || '').trim()
				return v.length >= 2 && /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ\s]+$/.test(v)
			},
			ineValid() {
				return /^[A-Z0-9]{18}$/.test(String(this.form.ine || ''))
			},
			curpValid() {
				return /^[A-Z0-9]{18}$/.test(String(this.form.curp || ''))
			},
			canSubmit() {
				return this.realNameValid && this.ineValid && this.curpValid
			},
			maskedIne() {
				const v = this.info.ine || ''
				if (v.length <= 6) return v
				return v.slice(0, 6) + '****' + v.slice(-2)
			},
			maskedCurp() {
				const v = this.info.curp || ''
				if (v.length <= 8) return v
				return v.slice(0, 8) + '****' + v.slice(-2)
			}
		},
		created() {
			this.enterRealname()
		},
		onLoad() {
			this.enterRealname()
		},
		onShow() {
			this.enterRealname()
		},
		methods: {
			enterRealname() {
				// getPlayerRealInfo 没有 @PassToken
				if (!isLoggedIn(getAuthSession())) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						requireLoginOrLeave()
					}
					return
				}
				this._loginGateShown = false
				if (this._realnameLoaded) return
				this._realnameLoaded = true
				this.loadInfo()
			},
			async loadInfo() {
				try {
					const res = await getRealInfo()
					if (res && res.data) {
						const d = res.data
						this.info = {
							realName: d.realName || '',
							ine: d.ine || '',
							curp: d.curp || ''
						}
						if (d.realName && d.ine && d.curp) {
							this.verified = true
						} else {
							this.form = { ...this.info }
						}
					}
				} catch (e) {
					// 加载失败时直接展示空表单
				}
			},
			onIneInput(val) {
				this.form.ine = String(val || '').toUpperCase()
			},
			onCurpInput(val) {
				this.form.curp = String(val || '').toUpperCase()
			},
			async handleSubmit() {
				this.showErrors = true
				if (!this.canSubmit) return
				this.submitting = true
				try {
					await setRealInfo({
						realName: this.form.realName.trim(),
						ine: this.form.ine,
						curp: this.form.curp
					})
					uni.showToast({ title: this.$t('realname.submitSuccess'), icon: 'success', duration: 2000 })
					this.info = { realName: this.form.realName.trim(), ine: this.form.ine, curp: this.form.curp }
					this.verified = true
				} catch (e) {
					uni.showToast({ title: this.$t('realname.submitFail'), icon: 'none' })
				} finally {
					this.submitting = false
				}
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					uni.reLaunch({ url: '/security' })
				}
			}
		}
	}
</script>

<style>
	page { background: transparent; }

	html .realname-page.realname-page,
	html .realname-page.realname-page .page-bg,
	html[data-theme='light'] .realname-page.realname-page,
	html[data-theme='light'] .realname-page.realname-page .page-bg {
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

	/* ── 页面结构 ─────────────────────────────── */
	.realname-page {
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
		background-color: #0A0A0A;
		background-image:
			radial-gradient(circle at 75% 82%, rgba(223, 196, 140, 0.14) 0%, transparent 45%),
			radial-gradient(circle at 20% 22%, rgba(120, 130, 150, 0.1) 0%, transparent 50%),
			linear-gradient(180deg, #16171A 0%, #0E0F11 100%);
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
		border-bottom: 1px solid rgba(212, 175, 115, 0.12);
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(212, 175, 115, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #161514 0%, #0B0B0D 100%);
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
		width: 28px; height: 28px;
		padding: 4px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: #C8B08A;
	}
	.sec-back:active { background: rgba(255, 255, 255, 0.06); }

	.sec-copy {
		display: flex; flex: 1;
		flex-direction: column; gap: 2px; min-width: 0;
	}

	.sec-title {
		display: block;
		color: #E2D4BC; font-size: 17px; font-weight: 700; line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.sec-sub {
		display: block;
		overflow: hidden;
		color: #8C8275; font-size: 11px; font-weight: 500; line-height: 1.2;
		white-space: nowrap; text-overflow: ellipsis;
	}

	/* ── 内容区域 ─────────────────────────────── */
	.content-scroll { position: relative; z-index: 1; height: 100vh; height: var(--real-vh, 100lvh); }

	.page-content {
		box-sizing: border-box;
		width: 100%; max-width: 1180px;
		margin: 0 auto;
		padding: calc(58px + env(safe-area-inset-top) + 14px) 16px 0;
	}

	.bottom-pad { height: calc(60rpx + env(safe-area-inset-bottom)); }

	/* ── 已验证卡片：哑光面 + 细白线，金色只做点缀 ───────── */
	.verified-hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		margin-bottom: 16px;
		padding: 30px 20px 26px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 16px;
		background-color: #131315;
		background-image: radial-gradient(120% 78% at 50% 0%, rgba(207, 163, 70, 0.05) 0%, transparent 58%);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
		animation: rn-fade-up 0.45s ease both;
	}

	.verified-seal {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 64px;
		height: 64px;
		margin-bottom: 16px;
	}

	.seal-ring {
		position: absolute;
		inset: 0;
		border: 1px solid rgba(207, 163, 70, 0.18);
		border-radius: 50%;
	}

	.seal-core {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 46px;
		height: 46px;
		border: 1px solid rgba(207, 163, 70, 0.34);
		border-radius: 50%;
		background: rgba(207, 163, 70, 0.12);
	}

	.verified-title {
		color: #E2D4BC;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: 0;
	}

	.verified-desc {
		margin-top: 6px;
		color: #8C8275;
		font-size: 12px;
		font-weight: 500;
		line-height: 1.5;
		text-align: center;
	}

	@keyframes rn-fade-up {
		from { opacity: 0; transform: translateY(18rpx); }
		to { opacity: 1; transform: translateY(0); }
	}

	/* ── 分区 ─────────────────────────────────── */
	.rn-section { margin-bottom: 10px; }

	.rn-caption {
		display: block;
		margin-bottom: 8px;
		padding-left: 4px;
		color: #8C8275;
		font-size: 11px; font-weight: 600; line-height: 1;
		letter-spacing: 0.4px;
	}

	/* ── 卡片 ─────────────────────────────────── */
	.rn-card {
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background: #131315;
		overflow: hidden;
	}

	/* ── 只读信息行 ───────────────────────────── */
	.info-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 52px;
		padding: 14px 16px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
		box-sizing: border-box;
	}

	.info-row.is-last { border-bottom: 0; }

	.info-label-wrap {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-shrink: 0;
	}

	.info-dot {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: #A08A5E;
	}

	.info-label {
		color: #9A9082;
		font-size: 13px; font-weight: 500;
	}

	.info-value {
		color: #EDE3D2;
		font-size: 13px; font-weight: 600;
		letter-spacing: 0.4px;
		text-align: right;
		word-break: break-all;
	}

	/* ── 表单卡片 ─────────────────────────────── */
	.form-card { padding: 0; }

	.field-group {
		padding: 14px 16px 12px;
	}

	.field-header {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-bottom: 4rpx;
	}

	.field-label {
		display: block;
		margin-bottom: 6px;
		color: #8C8275;
		font-size: 11px; font-weight: 600; line-height: 1; letter-spacing: 0.4px;
	}

	.field-header .field-label { margin-bottom: 0; }

	.field-badge {
		padding: 3px 8px;
		border-radius: 999px;
		background: rgba(207, 163, 70, 0.1);
		color: #A08A5E;
		font-size: 10px; font-weight: 600; line-height: 1;
	}

	.field-error {
		display: block;
		margin-top: 10rpx;
		color: var(--th-danger);
		font-size: 20rpx; font-weight: 700; line-height: 1.3;
	}

	.field-divider {
		height: 1px;
		background: rgba(255, 255, 255, 0.05);
		margin: 0 16px;
	}

	/* ── 隐私说明 ─────────────────────────────── */
	.privacy-note {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin-bottom: 14px;
		padding: 0 4px;
	}

	.privacy-note.is-verified {
		margin-top: 4px;
		padding: 12px 14px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 12px;
		background: #121214;
	}

	.privacy-text {
		flex: 1;
		color: #8C8275;
		font-size: 11px; font-weight: 500; line-height: 1.6;
	}

	/* ── 提交按钮 ─────────────────────────────── */
	.submit-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 48px;
		border-radius: 12px;
		background: linear-gradient(135deg, #DFB654, #B5892E);
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28);
		margin-bottom: 14px;
	}

	.submit-btn[disabled] {
		opacity: 0.5;
	}

	.submit-btn:active {
		opacity: 0.85;
		transform: scale(0.99);
	}

	.submit-text {
		color: #111111;
		font-size: 14px; font-weight: 700; line-height: 1;
	}

	@media screen and (min-width: 99999px) {
		.page-content { padding-left: 40rpx; padding-right: 40rpx; }
	}
</style>
