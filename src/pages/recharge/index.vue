<template>
	<view class="recharge-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="#f6d98a"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('recharge.title') }}</text>
				<text class="header-desc">{{ $t('recharge.desc') }}</text>
			</view>
			<!-- 实时客服入口：未配置 Tawk 时不渲染，脚本未就绪时回退到站内客服页 -->
			<view v-if="tawkReady" class="support-btn" :aria-label="$t('customerService.title')" @tap="openLiveChat">
				<uni-icons type="headphones" size="22" color="#ffffff"></uni-icons>
				<view v-if="supportUnreadCount > 0" class="support-badge">{{ supportUnreadCount > 99 ? '99+' : supportUnreadCount }}</view>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll" :show-scrollbar="false">
		<view class="page-content">
			<view class="balance-row">
				<uni-icons type="wallet" size="16" color="var(--th-accent)"></uni-icons>
				<text class="balance-label">{{ $t('recharge.currentBalance') }}</text>
				<text class="balance-value">{{ balanceText }}</text>
			</view>

			<view class="amount-section">
				<text class="section-label">{{ $t('recharge.amountLabel') }}</text>
				<view class="amount-input-row">
					<text class="currency-symbol">$</text>
					<input
						class="amount-input"
						type="digit"
						v-model="amountText"
						:maxlength="10"
						placeholder="0"
						placeholder-class="amount-placeholder"
						@input="handleAmountInput"
					/>
				</view>
				<text v-if="limitTipText" class="limit-tip">{{ limitTipText }}</text>
			</view>

			<view class="quick-grid">
				<button
					v-for="item in quickAmounts"
					:key="item.key"
					:class="['quick-btn', { active: item.amount === selectedAmount, 'has-reward': hasQuickReward(item) }]"
					@tap="selectAmount(item)"
				>
					<text class="quick-amount">{{ formatCurrency(item.amount) }}</text>
					<text v-if="hasQuickReward(item)" :class="['reward-badge', isFirstDepositUser && 'is-first-deposit']">{{ quickRewardLabel(item) }}</text>
				</button>
			</view>

			<view v-if="selectedReward > 0" class="reward-card">
				<uni-icons type="gift" size="18" color="var(--th-accent)"></uni-icons>
				<text>{{ $t('recharge.rewardTip', { reward: selectedRewardLabel, amount: formatCurrency(receiveAmount) }) }}</text>
			</view>

			<view class="channel-section">
				<view class="section-title-row">
					<text class="section-label">{{ $t('recharge.channelTitle') }}</text>
					<button :class="['channel-refresh', { 'is-spinning': channelsLoading }]" @tap="loadChannels">
						<view class="channel-refresh-icon">
							<uni-icons type="refreshempty" size="20" color="var(--th-accent)"></uni-icons>
						</view>
					</button>
				</view>
				<view v-if="channelsLoading && !depositChannels.length" class="channel-state">
					<uni-icons type="refresh" size="16" color="var(--th-accent)"></uni-icons>
					<text>{{ $t('recharge.channelLoading') }}</text>
				</view>
				<view v-else-if="!depositChannels.length" class="channel-state is-empty">
					<uni-icons type="info" size="16" color="rgba(var(--th-steel-4-rgb), 0.72)"></uni-icons>
					<text>{{ $t('recharge.channelEmpty') }}</text>
				</view>
				<view v-else class="channel-list">
					<button
						v-for="item in depositChannels"
						:key="item.id"
						:class="['channel-card', { active: selectedChannelId === item.id }]"
						@tap="selectChannel(item.id)"
					>
						<view class="channel-icon">
							<uni-icons type="wallet" size="17" color="currentColor"></uni-icons>
						</view>
						<view class="channel-copy">
							<text class="channel-name">{{ item.name }}</text>
							<text class="channel-desc">{{ $t('recharge.channelDesc') }}</text>
						</view>
						<uni-icons
							v-if="selectedChannelId === item.id"
							type="checkmarkempty"
							size="18"
							color="var(--th-accent)"
						></uni-icons>
					</button>
				</view>
			</view>
		</view>
		</scroll-view>

		<view class="bottom-bar">
			<button :class="['submit-btn', { disabled: !canSubmit, loading: submitting }]" @tap="submitRecharge">
				<text v-if="submitting" class="submit-spinner"></text>
				<text>{{ $t('recharge.submit', { amount: submitAmountText }) }}</text>
			</button>
			<text class="bottom-tip">{{ $t('recharge.bottomTip') }}</text>
		</view>

		<view v-if="paymentModalVisible" class="payment-modal-mask">
			<view class="payment-modal">
				<view class="payment-modal-header">
					<view class="payment-title-wrap">
						<text class="payment-title">{{ $t('recharge.paymentTitle') }}</text>
						<text class="payment-subtitle">{{ $t('recharge.paymentSubtitle') }}</text>
					</view>
					<button class="payment-close" @tap="closePaymentModal">
						<uni-icons type="closeempty" size="24" color="rgba(var(--th-tx-rgb), 0.82)"></uni-icons>
					</button>
				</view>
				<view class="payment-frame-wrap">
					<!-- #ifdef H5 -->
					<iframe
						v-if="paymentUrl"
						class="payment-frame"
						:src="paymentUrl"
						frameborder="0"
						allowpaymentrequest
					></iframe>
					<!-- #endif -->
					<!-- #ifndef H5 -->
					<view class="payment-native-tip">
						<uni-icons type="info" size="22" color="var(--th-accent)"></uni-icons>
						<text>{{ $t('recharge.paymentNativeTip') }}</text>
					</view>
					<!-- #endif -->
				</view>
				<view class="payment-actions">
					<button class="payment-action secondary" @tap="openPaymentExternal">
						{{ $t('recharge.openExternal') }}
					</button>
					<button class="payment-action primary" @tap="finishPayment">
						{{ $t('recharge.paymentDone') }}
					</button>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getAuthSession, formatUserBalance, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { consumeRechargePrefillAmount } from '@/utils/activity-detail-context.js'
	import { getGameBaseSet, setGameBaseSet } from '@/store/app-store.js'
	import { getGameBaseSet as fetchGameBaseSet } from '@/api/game-config.js'
	import { getDepositChannels, submitDepositOrder } from '@/api/wallet-transaction.js'
	import { startRechargeBalanceWatch } from '@/utils/recharge-balance-watcher.js'
	import { navigateBackWithProgress } from '@/utils/route-progress.js'
	import tawkEntry from '@/mixins/tawk-entry.js'


	export default {
		name: 'RechargePage',
		mixins: [tawkEntry],
		data() {
			return {
				authSession: { token: '', userInfo: null },
				gameBaseSet: getGameBaseSet({}),
				amountText: '',
				channels: [],
				channelsLoading: false,
				selectedChannelId: '',
				submitting: false,
				paymentUrl: '',
				paymentModalVisible: false
			}
		},
		computed: {
			balanceText() {
				return formatUserBalance(this.authSession.userInfo || {})
			},
			baseConfig() {
				return (this.gameBaseSet && this.gameBaseSet.base) || {}
			},
			// 充值上下限:读后台配置 base.min_add / base.max_add(配置缺失时不限制,由后端兜底校验)
			minAddAmount() {
				const value = Number(this.baseConfig.min_add)
				return Number.isFinite(value) && value > 0 ? value : 0
			},
			maxAddAmount() {
				const value = Number(this.baseConfig.max_add)
				return Number.isFinite(value) && value > 0 ? value : 0
			},
			limitTipText() {
				if (!this.minAddAmount && !this.maxAddAmount) return ''
				return this.$t('recharge.limitTip', {
					min: this.minAddAmount ? this.formatCurrency(this.minAddAmount) : '—',
					max: this.maxAddAmount ? this.formatCurrency(this.maxAddAmount) : '—'
				})
			},
			depositCount() {
				const value = Number(this.authSession && this.authSession.userInfo && this.authSession.userInfo.deposit_num)
				return Number.isFinite(value) && value > 0 ? value : 0
			},
			isFirstDepositUser() {
				return this.depositCount === 0
			},
			quickAmounts() {
				const amounts = this.parseNumberList(this.baseConfig.add_list)
				const rewardField = this.isFirstDepositUser
					? 'add_reward_firstDepoist_list'
					: 'add_reward_list'
				const rewards = this.parseNumberList(this.baseConfig[rewardField])
				return amounts
					.map((amount, index) => {
						return {
							key: `${amount}-${index}`,
							amount,
							reward: Number(rewards[index] || 0)
						}
					})
					.filter((item) => item.amount > 0)
			},
			selectedAmount() {
				const amount = Number(this.amountText)
				return Number.isFinite(amount) ? amount : 0
			},
			selectedReward() {
				const matched = this.quickAmounts.find((item) => item.amount === this.selectedAmount)
				return matched ? Number(matched.reward || 0) : 0
			},
			selectedRewardLabel() {
				return this.isFirstDepositUser
					? this.formatCurrency(this.selectedReward)
					: this.formatReward(this.selectedReward)
			},
			receiveAmount() {
				const amount = this.selectedAmount
				const reward = this.selectedReward
				if (reward <= 0) return amount
				return this.isFirstDepositUser ? amount + reward : amount + amount * reward / 100
			},
			depositChannels() {
				return this.channels.filter((item) => item && item.id)
			},
			submitAmountText() {
				return this.selectedAmount > 0 ? this.formatCurrency(this.selectedAmount) : '$0'
			},
			canSubmit() {
				return this.selectedAmount > 0 && !!this.selectedChannelId && !this.submitting
			}
		},
		onLoad() {
			this.authSession = getAuthSession()
			const prefillAmount = consumeRechargePrefillAmount()
			if (prefillAmount > 0) this.amountText = String(prefillAmount)
			this.ensureGameBaseSet()
			this.loadChannels()
			this.$nextTick(() => {
				if (this.quickAmounts.length && !this.amountText) {
					this.selectAmount(this.quickAmounts[0])
				}
			})
		},
		methods: {
			hasQuickReward(item) {
				return Number(item && item.reward) > 0
			},
			quickRewardLabel(item) {
				const reward = Number(item && item.reward)
				if (!Number.isFinite(reward) || reward <= 0) return ''
				return this.isFirstDepositUser
					? `+${this.formatCurrency(reward)}`
					: `+${this.formatReward(reward)}`
			},
			ensureGameBaseSet() {
				const rewardField = this.isFirstDepositUser
					? 'add_reward_firstDepoist_list'
					: 'add_reward_list'
				const hasAmounts = this.parseNumberList(this.baseConfig.add_list).some((amount) => amount > 0)
				const rewardConfig = this.baseConfig[rewardField]
				const hasRewardConfig = rewardConfig != null && rewardConfig !== ''
				if (hasAmounts && hasRewardConfig) return
				fetchGameBaseSet()
					.then((data) => {
						this.gameBaseSet = setGameBaseSet(data)
						this.$nextTick(() => {
							if (this.quickAmounts.length && !this.amountText) this.selectAmount(this.quickAmounts[0])
						})
					})
					.catch(() => {})
			},
			parseNumberList(value) {
				if (Array.isArray(value)) return value.map(Number).filter(Number.isFinite)
				if (value == null || value === '') return []
				if (typeof value === 'number') return [value]
				const text = String(value).trim()
				if (!text) return []
				try {
					const parsed = JSON.parse(text)
					if (Array.isArray(parsed)) return parsed.map(Number).filter(Number.isFinite)
				} catch (error) {}
				return text.split(/[,，\s|/]+/).map(Number).filter(Number.isFinite)
			},
			selectAmount(item) {
				if (!item || !item.amount) return
				this.amountText = String(item.amount)
			},
			selectChannel(id) {
				this.selectedChannelId = id
			},
			async loadChannels() {
				if (this.channelsLoading) return
				const startedAt = Date.now()
				this.channelsLoading = true
				try {
					this.channels = await getDepositChannels()
					const current = this.channels.find((item) => item.id === this.selectedChannelId)
					this.selectedChannelId = current ? current.id : (this.channels[0] && this.channels[0].id) || ''
				} catch (error) {
					this.channels = []
					this.selectedChannelId = ''
					uni.showToast({
						title: (error && error.message) || this.$t('recharge.channelLoadFail'),
						icon: 'none'
					})
				} finally {
					const remaining = Math.max(0, 300 - (Date.now() - startedAt))
					if (remaining > 0) {
						await new Promise((resolve) => setTimeout(resolve, remaining))
					}
					this.channelsLoading = false
				}
			},
			handleAmountInput(event) {
				const value = String(event && event.detail ? event.detail.value : this.amountText)
				const normalized = value
					.replace(/[^\d.]/g, '')
					.replace(/^(\d*\.?\d{0,2}).*$/, '$1')
				this.amountText = normalized
			},
			formatCurrency(value) {
				const amount = Number(value || 0)
				const safeAmount = Number.isFinite(amount) ? amount : 0
				return `$${safeAmount.toLocaleString('en-US', {
					minimumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})}`
			},
			formatReward(value) {
				const reward = Number(value || 0)
				if (!Number.isFinite(reward)) return '0%'
				return `${reward % 1 === 0 ? reward.toFixed(0) : reward.toFixed(2)}%`
			},
			submitRecharge() {
				// GET /user/addOrder 有 @PassToken，页面可以看渠道。PUT 提交没有，必须先登录。
				if (!isLoggedIn(getAuthSession())) {
					requireLoginOrLeave({ onCancel: function () {} })
					return
				}
				if (this.selectedAmount <= 0) {
					uni.showToast({ title: this.$t('recharge.selectAmount'), icon: 'none' })
					return
				}
				// 上下限前端预校验(min_add/max_add 来自后台配置;后端仍兜底)
				if (this.minAddAmount && this.selectedAmount < this.minAddAmount) {
					uni.showToast({ title: this.$t('recharge.amountTooLow', { min: this.formatCurrency(this.minAddAmount) }), icon: 'none' })
					return
				}
				if (this.maxAddAmount && this.selectedAmount > this.maxAddAmount) {
					uni.showToast({ title: this.$t('recharge.amountTooHigh', { max: this.formatCurrency(this.maxAddAmount) }), icon: 'none' })
					return
				}
				if (!this.selectedChannelId) {
					uni.showToast({ title: this.$t('recharge.selectChannel'), icon: 'none' })
					return
				}
				if (this.submitting) return
				this.submitting = true

				submitDepositOrder({
					payType: this.selectedChannelId,
					money: this.selectedAmount
				}).then((paymentUrl) => {
					const safePaymentUrl = this.normalizePaymentUrl(paymentUrl)
					if (!safePaymentUrl) {
						uni.showToast({ title: this.$t('recharge.payUrlMissing'), icon: 'none' })
						return
					}
					this.paymentUrl = safePaymentUrl
					this.paymentModalVisible = true
				}).catch((error) => {
					uni.showToast({
						title: (error && error.message) || this.$t('recharge.submitFail'),
						icon: 'none'
					})
				}).finally(() => {
					this.submitting = false
				})
			},
			normalizePaymentUrl(value) {
				if (typeof value === 'string') return value.trim()
				if (value && typeof value.url === 'string') return value.url.trim()
				if (value && typeof value.data === 'string') return value.data.trim()
				return ''
			},
			openPaymentExternal() {
				if (!this.paymentUrl) return
				// #ifdef H5
				window.open(this.paymentUrl, '_blank', 'noopener,noreferrer')
				// #endif
				// #ifndef H5
				plus.runtime.openURL(this.paymentUrl)
				// #endif
			},
			closePaymentModal() {
				this.paymentModalVisible = false
				// 关窗即开启到账轮询：用户可能已在外部支付页付完，只是没点"完成支付"
				startRechargeBalanceWatch()
			},
			finishPayment() {
				this.paymentModalVisible = false
				this.paymentUrl = ''
				startRechargeBalanceWatch()
				uni.showToast({
					title: this.$t('recharge.paymentProcessingTip'),
					icon: 'none',
					duration: 2200
				})
			},
			goBack() {
				navigateBackWithProgress()
			}
		}
	}
</script>

<style>
	page {
		background: transparent;
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}

	button::after {
		border: 0;
	}

	.recharge-page {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100vh;
		height: 100dvh;
		overflow: hidden;
		color: var(--th-tx-strong);
		background: #0a0a0a url('/static/beijn/wede.jpg') center bottom / cover no-repeat;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		background-color: #0a0a0a;
		background-image: url('/static/beijn/wede.jpg');
		background-repeat: no-repeat;
		background-position: center bottom;
		background-size: cover;
		pointer-events: none;
	}

	.page-header {
		position: relative;
		z-index: 2;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		gap: 22rpx;
		box-sizing: border-box;
		padding: calc(var(--status-bar-height, 0px) + 28rpx) 32rpx 18rpx;
	}

	/* 对齐原版：金环透明底 + 金色箭头，透出大理石底纹 */
	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 78rpx;
		height: 78rpx;
		margin: 0;
		padding: 0;
		border: 2rpx solid rgba(246, 217, 138, 0.92);
		border-radius: 50%;
		background: transparent;
		color: #f6d98a;
		box-shadow: none;
	}

	.back-btn::after {
		border: 0;
	}

	.header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	/* 客服：半透明深底圆 + 白耳机，对齐原版右侧 */
	.support-btn {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 70rpx;
		height: 70rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.22);
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.28);
		box-shadow: none;
	}

	.support-btn:active {
		opacity: 0.75;
	}

	/* 未读角标：红底白字固定色，不随主题翻转 */
	.support-badge {
		position: absolute;
		top: -8rpx;
		right: -8rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-width: 30rpx;
		height: 30rpx;
		padding: 0 8rpx;
		border: 3rpx solid var(--th-bg);
		border-radius: 999rpx;
		background: #ff284f;
		color: #ffffff;
		font-size: 18rpx;
		font-weight: 800;
		line-height: 1;
	}

	.header-title {
		color: #ffffff;
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.15;
	}

	.header-desc {
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.25;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		flex: 1;
		width: 100%;
		height: calc(100dvh - 168rpx - env(safe-area-inset-top));
		min-height: 0;
	}

	.page-content {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		padding: 24rpx 32rpx calc(280rpx + env(safe-area-inset-bottom));
	}

	.balance-row {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-top: 6rpx;
		color: #f6d98a;
		font-size: 23rpx;
		font-weight: 700;
	}

	.balance-value {
		margin-left: 6rpx;
		color: #f6d98a;
		font-size: 23rpx;
		font-weight: 900;
	}

	.amount-section {
		margin-top: 30rpx;
	}

	.section-label {
		display: block;
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 800;
	}

	/* 对齐 uniapp：金色 $ + 金底线；未输入 0 用暗灰占位，输入后才是大号白字 */
	.amount-input-row {
		display: flex;
		align-items: center;
		margin-top: 18rpx;
		padding: 0 0 14rpx;
		border: 0;
		border-bottom: 4rpx solid #d4af37;
		background: transparent;
	}

	.currency-symbol {
		margin-right: 8rpx;
		color: #d4af37;
		font-size: 46rpx;
		font-weight: 900;
		line-height: 1;
	}

	.amount-input {
		flex: 1;
		min-width: 0;
		height: 66rpx;
		margin: 0;
		padding: 0;
		border: 0 !important;
		border-radius: 0 !important;
		outline: none !important;
		background: transparent !important;
		background-color: transparent !important;
		box-shadow: none !important;
		color: #ffffff;
		font-size: 60rpx;
		font-weight: 900;
		line-height: 66rpx;
		caret-color: #f6d98a;
		-webkit-appearance: none;
		appearance: none;
	}

	.amount-input:focus,
	.amount-input:active {
		background: transparent !important;
		background-color: transparent !important;
	}

	/* H5 原生 input 不吃 placeholder-class，必须用 ::placeholder */
	.amount-input::placeholder {
		color: rgba(255, 255, 255, 0.22);
		-webkit-text-fill-color: rgba(255, 255, 255, 0.22);
		font-size: 48rpx;
		font-weight: 600;
		opacity: 1;
	}

	.amount-placeholder {
		color: rgba(255, 255, 255, 0.22);
		font-size: 48rpx;
		font-weight: 600;
	}

	.limit-tip {
		display: block;
		margin-top: 14rpx;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 700;
	}

	.quick-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 18rpx;
		margin-top: 28rpx;
	}

	.quick-btn {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: 86rpx;
		margin: 0;
		padding: 0;
		overflow: visible;
		border: 2rpx solid rgba(212, 175, 55, 0.72);
		border-radius: 16rpx;
		background: #0a0a0a;
		color: #ffffff;
		font-size: 27rpx;
		font-weight: 900;
	}

	.quick-btn::after {
		border: 0;
	}

	.quick-btn .quick-amount {
		color: inherit;
		font-size: 28rpx;
		font-weight: 900;
	}

	.quick-btn.active {
		border-color: #d4af37;
		background: #d4af37;
		color: #1a1408;
		box-shadow: none;
	}

	.quick-btn.active .quick-amount {
		color: #1a1408;
	}

	.quick-btn.has-reward {
		justify-content: flex-start;
		padding-left: 18rpx;
	}

	/* 右上角赠送角标：米白底金字，对齐目标稿 */
	.reward-badge,
	.reward-badge.is-first-deposit {
		position: absolute;
		top: -8rpx;
		right: -6rpx;
		z-index: 2;
		max-width: 120rpx;
		padding: 5rpx 10rpx;
		border: 1rpx solid #e2bd5c;
		border-radius: 8rpx;
		background: #fff1c7;
		color: #765619;
		font-size: 18rpx;
		font-weight: 800;
		line-height: 1;
		box-shadow: 0 5rpx 12rpx rgba(190, 145, 43, 0.18);
	}

	.reward-card {
		display: flex;
		align-items: center;
		gap: 14rpx;
		min-height: 72rpx;
		margin-top: 28rpx;
		padding: 0 22rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.5);
		border-radius: 14rpx;
		background: #0a0a0a;
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 900;
	}

	.channel-section {
		margin-top: 30rpx;
	}

	.section-title-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
	}

	.channel-refresh {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
		border: none;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.06);
		color: rgba(var(--th-steel-4-rgb), 0.9);
	}

	.channel-refresh::after {
		border: none;
	}

	.channel-refresh.is-spinning {
		pointer-events: none;
	}

	.channel-refresh-icon {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.channel-refresh.is-spinning .channel-refresh-icon {
		animation: channelRefreshSpin 0.8s linear infinite;
	}

	@keyframes channelRefreshSpin {
		from {
			transform: rotate(0deg);
		}

		to {
			transform: rotate(360deg);
		}
	}

	.channel-state {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		box-sizing: border-box;
		min-height: 92rpx;
		margin-top: 16rpx;
		border: 1rpx dashed rgba(212, 175, 55, 0.35);
		border-radius: 18rpx;
		background: #0a0a0a;
		color: #f6d98a;
		font-size: 23rpx;
		font-weight: 800;
	}

	.channel-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
		margin-top: 16rpx;
	}

	.channel-card {
		display: flex;
		align-items: center;
		gap: 16rpx;
		box-sizing: border-box;
		width: 100%;
		min-height: 92rpx;
		padding: 16rpx 18rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 18rpx;
		background: #0a0a0a;
		color: #f6d98a;
		text-align: left;
	}

	.channel-card.active {
		border-color: #d4af37;
		background: #14120c;
		box-shadow: none;
	}

	.channel-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 54rpx;
		height: 54rpx;
		border-radius: 16rpx;
		background: rgba(212, 175, 55, 0.16);
		color: #f6d98a;
	}

	.channel-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 4rpx;
	}

	.channel-name {
		overflow: hidden;
		color: #ffffff;
		font-size: 26rpx;
		font-weight: 900;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.channel-desc {
		overflow: hidden;
		color: #f6d98a;
		font-size: 21rpx;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.bottom-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 5;
		box-sizing: border-box;
		padding: 20rpx 26rpx calc(22rpx + env(safe-area-inset-bottom));
		background: linear-gradient(180deg, rgba(10, 10, 10, 0), #0a0a0a 22%);
	}

	.submit-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		width: 100%;
		height: 104rpx;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 18rpx;
		background: linear-gradient(180deg, #e3c56a, #d4af37 45%, #b8922d);
		color: #1a1408;
		font-size: 31rpx;
		font-weight: 950;
		box-shadow: 0 12rpx 28rpx rgba(212, 175, 55, 0.28);
	}

	.submit-btn::after {
		border: 0;
	}

	.submit-btn.disabled {
		opacity: 0.45;
	}

	.submit-btn.loading {
		opacity: 0.86;
	}

	.submit-spinner {
		box-sizing: border-box;
		width: 30rpx;
		height: 30rpx;
		border: 4rpx solid rgba(var(--th-dk-02170a-rgb), 0.22);
		border-top-color: var(--th-dk-02170a);
		border-radius: 999rpx;
		animation: submitSpin 0.72s linear infinite;
	}

	@keyframes submitSpin {
		to {
			transform: rotate(360deg);
		}
	}

	.bottom-tip {
		display: block;
		margin-top: 18rpx;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 700;
		text-align: center;
	}

	.payment-modal-mask {
		position: fixed;
		inset: 0;
		z-index: 80;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		box-sizing: border-box;
		padding: 0;
		background: rgba(0, 0, 0, 0.72);
		backdrop-filter: blur(12rpx);
	}

	.payment-modal {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		width: 100%;
		height: 90%;
		max-height: 90vh;
		border: 1rpx solid rgba(60, 96, 127, 0.62);
		border-radius: 28rpx 28rpx 0 0;
		background: var(--th-dk-071522);
		box-shadow: 0 30rpx 80rpx rgba(var(--th-shadow-rgb), 0.46);
		animation: paymentSheetUp 220ms ease-out;
	}

	@keyframes paymentSheetUp {
		from {
			transform: translateY(100%);
		}
		to {
			transform: translateY(0);
		}
	}

	.payment-modal-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
		box-sizing: border-box;
		padding: 24rpx 24rpx 20rpx;
		border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
	}

	.payment-title-wrap {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 4rpx;
	}

	.payment-title {
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 950;
		line-height: 1.2;
	}

	.payment-subtitle {
		color: rgba(var(--th-steel-4-rgb), 0.72);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.25;
	}

	.payment-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 62rpx;
		height: 62rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.1);
	}

	.payment-frame-wrap {
		position: relative;
		flex: 1;
		min-height: 0;
		background: var(--th-white);
	}

	.payment-frame {
		display: block;
		width: 100%;
		height: 100%;
		background: var(--th-white);
	}

	.payment-native-tip {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 14rpx;
		box-sizing: border-box;
		height: 100%;
		padding: 40rpx;
		background: var(--th-dk-071522);
		color: rgba(var(--th-tx-rgb), 0.82);
		font-size: 24rpx;
		font-weight: 800;
		text-align: center;
	}

	.payment-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0;
		flex-shrink: 0;
		box-sizing: border-box;
		padding: 0 0 env(safe-area-inset-bottom);
		border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
		background: linear-gradient(180deg, rgba(var(--th-dk-0a1c2b-rgb), 0.98), rgba(var(--th-dk-06121d-rgb), 0.98));
		box-shadow: 0 -10rpx 24rpx rgba(var(--th-shadow-rgb), 0.18);
	}

	.payment-action {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 96rpx;
		border-radius: 0;
		font-size: 26rpx;
		font-weight: 950;
		line-height: 1;
		letter-spacing: 0;
	}

	.payment-action::after {
		border: none;
	}

	.payment-action.secondary {
		border-right: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
		background: rgba(var(--th-tx-rgb), 0.06);
		color: rgba(var(--th-tx-rgb), 0.78);
	}

	.payment-action.primary {
		background: linear-gradient(180deg, var(--th-accent-11), var(--th-accent-5));
		color: var(--th-on-accent);
	}
</style>
