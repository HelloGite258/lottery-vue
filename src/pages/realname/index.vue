<template>
	<view class="realname-page">
		<view class="page-bg"></view>

		<!-- 顶部导航 -->
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('security.realName') }}</text>
				<text class="header-desc">{{ $t('realname.pageDesc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- ── 已验证状态 ── -->
				<view v-if="verified" class="verified-card">
					<view class="verified-icon-wrap">
						<view class="verified-icon">
							<uni-icons type="checkmarkempty" size="28" color="var(--th-accent)"></uni-icons>
						</view>
					</view>
					<view class="verified-copy">
						<text class="verified-title">{{ $t('realname.verifiedTitle') }}</text>
						<text class="verified-desc">{{ $t('realname.verifiedDesc') }}</text>
					</view>
				</view>

				<!-- 身份信息：已认证也回填到输入框，只是不能再改 -->
				<view class="menu-section">
					<text class="section-title">{{ $t('realname.infoSection') }}</text>
					<view class="menu-card form-card">

						<!-- 真实姓名 -->
						<view class="field-group">
							<text class="field-label">{{ $t('realname.realName') }}</text>
							<c-input
								v-model="form.realName"
								:placeholder="$t('realname.realNamePlaceholder')"
								:disabled="verified"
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
								:disabled="verified"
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
								:disabled="verified"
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
				<view v-if="!verified" class="privacy-note">
					<uni-icons type="locked" size="18" color="rgba(var(--th-tx-rgb), 0.8)"></uni-icons>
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

	function unwrapPayload(res) {
		let current = res
		for (let i = 0; i < 3; i += 1) {
			if (!current || typeof current !== 'object' || Array.isArray(current)) break
			if (!current.data || typeof current.data !== 'object' || Array.isArray(current.data)) break
			current = current.data
		}
		return current && typeof current === 'object' && !Array.isArray(current) ? current : null
	}

	function textOf(source, keys) {
		if (!source) return ''
		for (let i = 0; i < keys.length; i += 1) {
			const value = source[keys[i]]
			if (value != null && String(value).trim()) return String(value).trim()
		}
		return ''
	}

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
			this.bootRealname()
		},
		onLoad() {
			this.bootRealname()
		},
		onShow() {
			this.bootRealname()
		},
		methods: {
			bootRealname() {
				// getPlayerRealInfo 没有 @PassToken
				if (!isLoggedIn(getAuthSession())) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						requireLoginOrLeave()
					}
					return
				}
				this._loginGateShown = false
				this.loadInfo()
			},
			async loadInfo() {
				try {
					const res = await getRealInfo()
					const d = unwrapPayload(res) || {}
					const info = {
						realName: textOf(d, ['realName', 'real_name', 'name']),
						ine: textOf(d, ['ine', 'INE']),
						curp: textOf(d, ['curp', 'CURP'])
					}
					this.info = info
					this.form = { ...info }
					this.verified = !!(info.realName && info.ine && info.curp)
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
	.realname-page {
		position: relative;
		min-height: 100vh;
		min-height: 100dvh;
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
		width: 72rpx; height: 72rpx;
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
	.content-scroll { position: relative; z-index: 1; height: 100vh; height: 100dvh; }

	.page-content {
		box-sizing: border-box;
		width: 100%; max-width: 1180px;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx 0;
	}

	.bottom-pad { height: calc(60rpx + env(safe-area-inset-bottom)); }

	/* ── 已验证卡片 ───────────────────────────── */
	.verified-card {
		display: flex;
		align-items: center;
		gap: 24rpx;
		margin-bottom: 28rpx;
		padding: 28rpx 28rpx 28rpx 24rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
		border-radius: 26rpx;
		background:
			linear-gradient(135deg, rgba(var(--th-accent-rgb), 0.14), rgba(var(--th-accent-rgb), 0.04) 60%, transparent),
			rgba(var(--th-panel-rgb), 0.94);
	}

	.verified-icon-wrap { flex-shrink: 0; }

	.verified-icon {
		width: 88rpx; height: 88rpx;
		border-radius: 24rpx;
		background: rgba(var(--th-accent-rgb), 0.16);
		display: flex; align-items: center; justify-content: center;
	}

	.verified-copy {
		display: flex; flex: 1;
		flex-direction: column; gap: 10rpx; min-width: 0;
	}

	.verified-title {
		color: var(--th-accent);
		font-size: 28rpx; font-weight: 900; line-height: 1.2;
	}

	.verified-desc {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx; font-weight: 700; line-height: 1.4;
	}

	/* ── 分区 ─────────────────────────────────── */
	.menu-section { margin-bottom: 20rpx; }

	.section-title {
		display: block;
		margin-bottom: 14rpx;
		padding-left: 4rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx; font-weight: 900; line-height: 1;
	}

	/* ── 卡片 ─────────────────────────────────── */
	.menu-card {
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 22rpx;
		background: rgba(var(--th-panel-rgb), 0.9);
		overflow: hidden;
	}

	/* ── 只读信息行 ───────────────────────────── */
	.info-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		min-height: 88rpx;
		padding: 20rpx 24rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		box-sizing: border-box;
	}

	.info-row.is-last { border-bottom: 0; }

	.info-label {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 24rpx; font-weight: 800;
		flex-shrink: 0;
	}

	.info-value {
		color: rgba(var(--th-ink-rgb), 0.9);
		font-size: 24rpx; font-weight: 700;
		text-align: right;
		word-break: break-all;
	}

	/* ── 表单卡片 ─────────────────────────────── */
	.form-card { padding: 0; }

	.field-group {
		padding: 20rpx 24rpx 16rpx;
	}

	.field-header {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-bottom: 4rpx;
	}

	.field-label {
		display: block;
		margin-bottom: 8rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx; font-weight: 900; line-height: 1;
	}

	.field-header .field-label { margin-bottom: 0; }

	.field-badge {
		padding: 4rpx 12rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.14);
		color: var(--th-accent);
		font-size: 18rpx; font-weight: 900; line-height: 1;
	}

	.field-error {
		display: block;
		margin-top: 10rpx;
		color: var(--th-danger);
		font-size: 20rpx; font-weight: 700; line-height: 1.3;
	}

	.field-divider {
		height: 1rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
		margin: 0 24rpx;
	}

	/* ── 隐私说明 ─────────────────────────────── */
	.privacy-note {
		display: flex;
		align-items: flex-start;
		gap: 10rpx;
		margin-bottom: 28rpx;
		padding: 0 4rpx;
	}

	.privacy-text {
		flex: 1;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 20rpx; font-weight: 700; line-height: 1.6;
	}

	/* ── 提交按钮 ─────────────────────────────── */
	.submit-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 96rpx;
		border-radius: 20rpx;
		background: var(--th-accent);
		box-shadow: 0 8rpx 32rpx rgba(var(--th-accent-rgb), 0.28);
		margin-bottom: 28rpx;
	}

	.submit-btn[disabled] {
		opacity: 0.5;
	}

	.submit-btn:active {
		opacity: 0.85;
		transform: scale(0.99);
	}

	.submit-text {
		color: var(--th-white);
		font-size: 28rpx; font-weight: 900; line-height: 1;
	}

	@media screen and (min-width: 99999px) {
		.page-content { padding-left: 40rpx; padding-right: 40rpx; }
	}
</style>
