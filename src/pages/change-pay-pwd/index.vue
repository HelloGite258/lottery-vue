<template>
	<view class="cpp-page">
		<view class="page-bg"></view>

		<!-- 顶部导航 -->
		<view class="sec-header">
			<button class="sec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#8DAEC5"></uni-icons>
			</button>
			<view class="sec-copy">
				<text class="sec-title">{{ pageTitle }}</text>
				<text class="sec-sub">{{ $t('changePwd.payPinDesc') }}</text>
			</view>
		</view>

		<!-- PIN 区域 -->
		<view class="pin-area">

			<!-- 步骤指示 -->
			<view class="step-bar">
				<view
					v-for="s in totalSteps"
					:key="s"
					:class="['step-dot', { 'is-done': s < step, 'is-active': s === step }]"
				></view>
			</view>

			<!-- 当前操作说明 -->
			<text class="pin-instruction">{{ stepInstruction }}</text>

			<!-- 6位 PIN 格子 -->
			<view class="pin-row">
				<view
					v-for="i in 6"
					:key="i"
					:class="['pin-cell', { 'is-filled': digits.length >= i, 'is-focus': digits.length === i - 1 && !errorMsg }]"
				>
					<view v-if="digits.length >= i" class="pin-fill"></view>
					<view v-else-if="digits.length === i - 1 && !errorMsg" class="pin-cursor"></view>
				</view>
			</view>

			<!-- 错误提示 -->
			<view class="pin-error-row">
				<template v-if="errorMsg">
					<uni-icons type="info" size="13" color="var(--th-danger)"></uni-icons>
					<text class="pin-error-text">{{ errorMsg }}</text>
				</template>
			</view>

		</view>

		<!-- 数字键盘 -->
		<view class="numpad">
			<view
				v-for="(row, rIdx) in numpadRows"
				:key="rIdx"
				:class="['numpad-row', { 'is-last': rIdx === numpadRows.length - 1 }]"
			>
				<view
					v-for="(key, kIdx) in row"
					:key="kIdx"
					:class="['numpad-key', {
						'is-blank': key === '',
						'is-del': key === 'del',
						'no-right-border': kIdx === 2
					}]"
					@tap="tapNum(key)"
				>
					<text v-if="key !== '' && key !== 'del'" class="key-num">{{ key }}</text>
					<text v-else-if="key === 'del'" class="key-del">⌫</text>
				</view>
			</view>
			<!-- 底部安全区填充 -->
			<view class="numpad-safe"></view>
		</view>
	</view>
</template>

<script>
	import { bindPayPassword, changePayPassword } from '@/api/security.js'
	import { getGameUser } from '@/api/profile.js'
	import { patchGlobalUserInfo } from '@/store/global-state.js'
	import { redirectToWithProgress, reLaunchWithProgress } from '@/utils/route-progress.js'

	function readQueryValue(value) {
		if (Array.isArray(value)) return value[0] || ''
		return value || ''
	}

	export default {
		name: 'ChangePayPwdPage',
		data() {
			return {
				mode: 'bind',   // 'bind' | 'change'
				step: 1,
				digits: [],
				firstPwd: '',   // bind 模式第一步暂存
				oldPwd: '',     // change 模式原密码
				newPwd: '',     // change 模式新密码
				errorMsg: '',
				submitting: false,
				redirect: '',   // 设置成功后要跳回的页面（提现 / 收款账户）
				numpadRows: [
					['1', '2', '3'],
					['4', '5', '6'],
					['7', '8', '9'],
					['',  '0', 'del']
				]
			}
		},
		computed: {
			totalSteps() {
				return this.mode === 'change' ? 3 : 2
			},
			pageTitle() {
				return this.mode === 'bind'
					? this.$t('changePwd.bindPayTitle')
					: this.$t('changePwd.changePayTitle')
			},
			stepInstruction() {
				if (this.mode === 'bind') {
					return this.step === 1
						? this.$t('changePwd.step1Bind')
						: this.$t('changePwd.step2Bind')
				}
				if (this.step === 1) return this.$t('changePwd.step1Change')
				if (this.step === 2) return this.$t('changePwd.step2Change')
				return this.$t('changePwd.step3Change')
			}
		},
		created() {
			this.syncMode()
		},
		onLoad(options) {
			this.syncMode(options)
		},
		methods: {
			// 模式以后端为准：参考项目 Password_set.vue onMounted 先 restMoney() 拉 gameUser，
			// 再用 take_password === 1 判「已设置」，本地会话不可信（可能过期或被覆盖）。
			// created 和 onLoad 都会触发，用 _modeSynced 防止重复打两次 gameUser。
			async syncMode(options) {
				if (this._modeSynced) return
				this._modeSynced = true
				const query = (this.$route && this.$route.query) || {}
				const mode = readQueryValue((options && options.mode) || query.mode)
				this.redirect = readQueryValue((options && options.redirect) || query.redirect)
				let alreadySet = null
				try {
					const user = await getGameUser()
					alreadySet = Number(user && user.take_password) === 1
				} catch (error) {
					alreadySet = null
				}
				if (alreadySet === null) {
					// 查不到状态：只按显式 mode 走，绝不误判成「已设置」去要旧密码
					if (mode === 'change') this.mode = 'change'
					return
				}
				// 已设置过必须走 PUT /user/paymentPassword，不能再打首次绑定（后端会回 1034）
				this.mode = (mode === 'change' || alreadySet) ? 'change' : 'bind'
				// 参考项目：已设置却进了首次设置路由 → 直接跳回来源页，不让用户白输一遍
				if (alreadySet && mode !== 'change' && this.redirect) {
					redirectToWithProgress({ url: this.redirect })
				}
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/security' })
				}
			},
			// 设置/修改成功后回到来源页；没有来源就退回安全中心
			leaveAfterSuccess() {
				if (this.redirect) {
					redirectToWithProgress({ url: this.redirect })
					return
				}
				this.goBack()
			},

			tapNum(key) {
				if (key === '' || this.submitting) return
				if (key === 'del') {
					if (this.digits.length > 0) {
						this.digits = this.digits.slice(0, -1)
						this.errorMsg = ''
					}
					return
				}
				if (this.digits.length >= 6) return
				this.errorMsg = ''
				this.digits = [...this.digits, key]
				if (this.digits.length === 6) {
					setTimeout(() => this.onComplete(), 280)
				}
			},

			onComplete() {
				if (this.mode === 'bind') {
					if (this.step === 1) {
						this.firstPwd = this.digits.join('')
						this.digits = []
						this.step = 2
					} else {
						if (this.digits.join('') !== this.firstPwd) {
							this.errorMsg = this.$t('changePwd.pinMismatch')
							this.digits = []
							return
						}
						this.submitBind()
					}
				} else if (this.step === 1) {
					this.oldPwd = this.digits.join('')
					this.digits = []
					this.step = 2
				} else if (this.step === 2) {
					this.newPwd = this.digits.join('')
					this.digits = []
					this.step = 3
				} else {
					if (this.digits.join('') !== this.newPwd) {
						this.errorMsg = this.$t('changePwd.pinMismatch')
						this.digits = []
						return
					}
					this.submitChange()
				}
			},

			async submitBind() {
				this.submitting = true
				try {
					await bindPayPassword(this.firstPwd)
					patchGlobalUserInfo({ take_password: 1 })
					uni.showToast({ title: this.$t('changePwd.bindSuccess'), icon: 'success', duration: 2000 })
					setTimeout(() => this.leaveAfterSuccess(), 1800)
				} catch (e) {
					const msg = (e && e.message) || this.$t('changePwd.pwdFail')
					uni.showToast({ title: msg, icon: 'none', duration: 2500 })
					this.digits = []
					this.step = 1
					this.firstPwd = ''
				} finally {
					this.submitting = false
				}
			},

			async submitChange() {
				this.submitting = true
				try {
					await changePayPassword({
						oldPassword: this.oldPwd,
						newPassword: this.newPwd
					})
					uni.showToast({ title: this.$t('changePwd.changeSuccess'), icon: 'success', duration: 2000 })
					setTimeout(() => this.leaveAfterSuccess(), 1800)
				} catch (e) {
					const msg = (e && e.message) || this.$t('changePwd.pwdFail')
					uni.showToast({ title: msg, icon: 'none', duration: 2500 })
					// 原密码可能错误，回到第一步
					this.digits = []
					this.step = 1
					this.oldPwd = ''
					this.newPwd = ''
				} finally {
					this.submitting = false
				}
			}
		}
	}
</script>

<style>
	page { background: transparent; }

	html .cpp-page.cpp-page,
	html .cpp-page.cpp-page .page-bg,
	html[data-theme='light'] .cpp-page.cpp-page,
	html[data-theme='light'] .cpp-page.cpp-page .page-bg {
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
	.cpp-page {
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

	/* ── PIN 区域 ── */
	.pin-area {
		position: fixed;
		left: 0; right: 0;
		top: calc(58px + env(safe-area-inset-top));
		bottom: calc(370rpx + env(safe-area-inset-bottom));
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 0 40rpx;
	}

	/* 步骤条 */
	.step-bar {
		display: flex;
		gap: 14rpx;
		margin-bottom: 36rpx;
	}

	.step-dot {
		width: 18rpx; height: 18rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.14);
		transition: background 0.3s ease, transform 0.3s ease;
	}

	.step-dot.is-done {
		background: rgba(var(--th-accent-rgb), 0.48);
	}

	.step-dot.is-active {
		background: var(--th-accent);
		transform: scale(1.25);
	}

	/* 说明文字 */
	.pin-instruction {
		color: var(--th-tx);
		font-size: 26rpx;
		font-weight: 700;
		text-align: center;
		margin-bottom: 44rpx;
		line-height: 1.4;
	}

	/* PIN 格子行 */
	.pin-row {
		display: flex;
		gap: 18rpx;
		justify-content: center;
		margin-bottom: 24rpx;
	}

	.pin-cell {
		width: 72rpx; height: 72rpx;
		border-radius: 16rpx;
		border: 2rpx solid rgba(var(--th-ink-rgb), 0.16);
		background: rgba(var(--th-ink-rgb), 0.04);
		display: flex;
		align-items: center;
		justify-content: center;
		transition: border-color 0.2s ease, background 0.2s ease;
	}

	.pin-cell.is-focus {
		border-color: rgba(var(--th-accent-rgb), 0.78);
		background: rgba(var(--th-accent-rgb), 0.07);
	}

	.pin-cell.is-filled {
		border-color: rgba(var(--th-accent-rgb), 0.56);
		background: rgba(var(--th-accent-rgb), 0.10);
	}

	.pin-fill {
		width: 22rpx; height: 22rpx;
		border-radius: 50%;
		background: var(--th-accent);
	}

	/* 光标闪烁 */
	.pin-cursor {
		width: 2rpx; height: 36rpx;
		background: var(--th-accent);
		border-radius: 1rpx;
		animation: blink 1s step-end infinite;
	}

	@keyframes blink {
		0%, 100% { opacity: 1; }
		50% { opacity: 0; }
	}

	/* 错误提示行 */
	.pin-error-row {
		height: 36rpx;
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.pin-error-text {
		color: var(--th-danger);
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1;
	}

	/* ── 数字键盘 ── */
	.numpad {
		position: fixed;
		left: 0; right: 0; bottom: 0;
		z-index: 10;
		background: #0a0a0a;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.numpad-row {
		display: flex;
	}

	.numpad-key {
		flex: 1;
		height: 92rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-right: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		box-sizing: border-box;
		transition: background 0.1s;
	}

	.numpad-key:active {
		background: rgba(var(--th-ink-rgb), 0.09);
	}

	.numpad-key.no-right-border {
		border-right: none;
	}

	.numpad-row.is-last .numpad-key {
		border-bottom: none;
	}

	.numpad-key.is-blank {
		pointer-events: none;
	}

	.key-num {
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 44rpx;
		font-weight: 400;
		line-height: 1;
	}

	.key-del {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 38rpx;
		line-height: 1;
	}

	/* 底部安全区 */
	.numpad-safe {
		width: 100%;
		height: env(safe-area-inset-bottom);
		background: #0a0a0a;
	}
</style>
