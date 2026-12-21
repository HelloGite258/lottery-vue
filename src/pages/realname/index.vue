<template>
	<view class="realname-page">
		<view class="page-bg"></view>

		<!-- 顶部导航 -->
		<view class="sec-header">
			<button class="sec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#8DAEC5"></uni-icons>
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
							<uni-icons type="checkmarkempty" size="22" color="#4D95C8"></uni-icons>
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
								<text class="info-label">{{ $t('realname.nin') }}</text>
							</view>
							<text class="info-value">{{ maskedNin }}</text>
						</view>
						<view class="info-row is-last">
							<view class="info-label-wrap">
								<view class="info-dot"></view>
								<text class="info-label">{{ $t('realname.bvn') }}</text>
							</view>
							<text class="info-value">{{ maskedBvn }}</text>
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

						<!-- NIN -->
						<view class="field-group">
							<view class="field-header">
								<text class="field-label">{{ $t('realname.nin') }}</text>
								<text class="field-badge">{{ $t('realname.digitsBadge', { n: NIN_LENGTH }) }}</text>
							</view>
							<c-input
								v-model="form.nin"
								:placeholder="$t('realname.ninPlaceholder')"
								:maxlength="NIN_LENGTH"
								inputmode="numeric"
								:has-error="showErrors && !ninValid"
								@input="onDigitsInput('nin', $event)"
							/>
							<text v-if="showErrors && !ninValid" class="field-error">
								{{ $t('realname.ninError', { n: NIN_LENGTH }) }}
							</text>
						</view>

						<view class="field-divider"></view>

						<!-- BVN -->
						<view class="field-group">
							<view class="field-header">
								<text class="field-label">{{ $t('realname.bvn') }}</text>
								<text class="field-badge">{{ $t('realname.digitsBadge', { n: BVN_LENGTH }) }}</text>
							</view>
							<c-input
								v-model="form.bvn"
								:placeholder="$t('realname.bvnPlaceholder')"
								:maxlength="BVN_LENGTH"
								inputmode="numeric"
								:has-error="showErrors && !bvnValid"
								@input="onDigitsInput('bvn', $event)"
							/>
							<text v-if="showErrors && !bvnValid" class="field-error">
								{{ $t('realname.bvnError', { n: BVN_LENGTH }) }}
							</text>
						</view>

					</view>
				</view>

				<!-- 隐私说明 -->
				<view v-if="verified" class="privacy-note is-verified">
					<uni-icons type="locked" size="15" color="#61849D"></uni-icons>
					<text class="privacy-text">{{ $t('realname.privacyNote') }}</text>
				</view>
				<view v-if="!verified" class="privacy-note">
					<uni-icons type="locked" size="15" color="#76828B"></uni-icons>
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

	// 尼日利亚证件：NIN（National Identification Number）与 BVN（Bank Verification Number）
	// 都是 11 位纯数字，与墨西哥的 INE / CURP（18 位字母数字）完全不同。
	const NIN_LENGTH = 11
	const BVN_LENGTH = 11

	export default {
		name: 'RealnamePage',
		data() {
			return {
				NIN_LENGTH,
				BVN_LENGTH,
				submitting: false,
				verified: false,
				showErrors: false,
				info: { realName: '', nin: '', bvn: '' },
				form: { realName: '', nin: '', bvn: '' }
			}
		},
		computed: {
			realNameValid() {
				const v = String(this.form.realName || '').trim()
				// 尼日利亚姓名用拉丁字母，允许连字符和撇号（Obi-Wan、O'Brien）
				return v.length >= 2 && /^[A-Za-z][A-Za-z\s'.-]*$/.test(v)
			},
			ninValid() {
				return new RegExp(`^\\d{${NIN_LENGTH}}$`).test(String(this.form.nin || ''))
			},
			bvnValid() {
				return new RegExp(`^\\d{${BVN_LENGTH}}$`).test(String(this.form.bvn || ''))
			},
			canSubmit() {
				return this.realNameValid && this.ninValid && this.bvnValid
			},
			maskedNin() {
				return this.maskDigits(this.info.nin, 3)
			},
			maskedBvn() {
				return this.maskDigits(this.info.bvn, 3)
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
			// 11 位号码：前 3 后 3 保留，中间 5 位打码
			maskDigits(value, keep) {
				const v = String(value || '')
				if (v.length <= keep * 2) return v
				return v.slice(0, keep) + '*'.repeat(v.length - keep * 2) + v.slice(-keep)
			},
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
							nin: d.nin || '',
							bvn: d.bvn || ''
						}
						if (d.realName && d.nin && d.bvn) {
							this.verified = true
						} else {
							this.form = { ...this.info }
						}
					}
				} catch (e) {
					// 加载失败时直接展示空表单
				}
			},
			// NIN / BVN 只收数字，粘贴进来的空格和横线直接吃掉
			onDigitsInput(field, val) {
				this.form[field] = String(val || '').replace(/\D/g, '')
			},
			async handleSubmit() {
				this.showErrors = true
				if (!this.canSubmit) return
				this.submitting = true
				try {
					await setRealInfo({
						realName: this.form.realName.trim(),
						nin: this.form.nin,
						bvn: this.form.bvn
					})
					uni.showToast({ title: this.$t('realname.submitSuccess'), icon: 'success', duration: 2000 })
					this.info = { realName: this.form.realName.trim(), nin: this.form.nin, bvn: this.form.bvn }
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
			radial-gradient(circle at 75% 82%, rgba(134, 204, 218, 0.14) 0%, transparent 45%),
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
		background-color: #131C2E;
		background-image: radial-gradient(120% 78% at 50% 0%, rgba(77, 149, 200, 0.05) 0%, transparent 58%);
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
		border: 1px solid rgba(77, 149, 200, 0.18);
		border-radius: 50%;
	}

	.seal-core {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 46px;
		height: 46px;
		border: 1px solid rgba(77, 149, 200, 0.34);
		border-radius: 50%;
		background: rgba(77, 149, 200, 0.12);
	}

	.verified-title {
		color: #B4D6DD;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: 0;
	}

	.verified-desc {
		margin-top: 6px;
		color: #76828B;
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
		color: #76828B;
		font-size: 11px; font-weight: 600; line-height: 1;
		letter-spacing: 0.4px;
	}

	/* ── 卡片 ─────────────────────────────────── */
	.rn-card {
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background: #131C2E;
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
		background: #61849D;
	}

	.info-label {
		color: #839099;
		font-size: 13px; font-weight: 500;
	}

	.info-value {
		color: #C9E3E8;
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
		color: #76828B;
		font-size: 11px; font-weight: 600; line-height: 1; letter-spacing: 0.4px;
	}

	.field-header .field-label { margin-bottom: 0; }

	.field-badge {
		padding: 3px 8px;
		border-radius: 999px;
		background: rgba(77, 149, 200, 0.1);
		color: #61849D;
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
		color: #76828B;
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
		background: linear-gradient(135deg, #5BA4D8, #357CAE);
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
