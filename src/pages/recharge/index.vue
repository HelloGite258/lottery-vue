<template>
	<view class="recharge-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('recharge.title') }}</text>
				<text class="header-desc">{{ $t('recharge.desc') }}</text>
			</view>
			<view class="support-btn" :aria-label="$t('customerService.chatTitle')" @tap="openLiveChat">
				<uni-icons type="headphones" size="22" color="#f6d98a"></uni-icons>
				<view v-if="customerChatUnread" class="support-dot"></view>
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
				<!-- 纯 Vite 项目没有 uni 条件编译，#ifdef 只是普通注释；本页曾因 #ifndef 分支同时渲染出
				     全屏 payment-native-tip 盖住 iframe 和底部按钮（看得见点不着），已删除 App 分支 -->
				<iframe
					v-if="paymentUrl"
					class="payment-frame"
					:src="paymentUrl"
					frameborder="0"
					allowpaymentrequest
				></iframe>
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
	import { consumeRechargePrefillAmount, findEnabledFirstDepositActivity } from '@/utils/activity-detail-context.js'
	import { buildRewardTiers, findRewardTier, isPercentTier, isTierAvailableForUser } from '@/utils/deposit-reward.js'
	import { getGiftList } from '@/api/promotions.js'
	import { getGameBaseSet, setGameBaseSet } from '@/store/app-store.js'
	import { getGameBaseSet as fetchGameBaseSet } from '@/api/game-config.js'
	import { getDepositChannels, submitDepositOrder } from '@/api/wallet-transaction.js'
	import { startRechargeBalanceWatch } from '@/utils/recharge-balance-watcher.js'
	import { setMoneyRainPaymentBlocked } from '@/utils/money-rain.js'
	import { navigateBackWithProgress } from '@/utils/route-progress.js'
	import { openCustomerChat, bindCustomerChatUnread } from '@/utils/customer-chat.js'


	export default {
		name: 'RechargePage',
		data() {
			return {
				authSession: { token: '', userInfo: null },
				gameBaseSet: getGameBaseSet({}),
				// 首充/充值活动的真实档位（含 modelType / termType），为空时回退到 base 上的旧字段
				rewardTiers: [],
				amountText: '',
				channels: [],
				channelsLoading: false,
				selectedChannelId: '',
				submitting: false,
				paymentUrl: '',
				paymentModalVisible: false,
				customerChatUnread: false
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
			// 活动档位里只保留对「下一次充值」生效的（termType 1=第N次及以上 / 2=仅第N次）
			activeRewardTiers() {
				if (!this.rewardTiers.length) return []
				return this.rewardTiers.filter((tier) => isTierAvailableForUser(tier, this.depositCount))
			},
			// 有活动档位时按 modelType 区分固定值/百分比，不再靠「是否首充」猜类型
			hasRewardTiers() {
				return this.activeRewardTiers.length > 0
			},
			quickAmounts() {
				const legacyField = this.isFirstDepositUser ? 'add_reward_firstDepoist_list' : 'add_reward_list'
				const legacyRewards = this.parseNumberList(this.baseConfig[legacyField])
				const configuredAmounts = this.parseNumberList(this.baseConfig.add_list)
				// 未配置 add_list 时用活动档位金额兜底
				const amounts = configuredAmounts.length
					? configuredAmounts
					: this.activeRewardTiers.map((tier) => tier.deposit)
				return amounts
					.map((amount, index) => {
						const tier = this.hasRewardTiers ? findRewardTier(this.activeRewardTiers, amount) : null
						// 档位命中时 reward 是「配置值」：百分比档就是比例，固定值档才是金额
						const reward = tier ? Number(tier.reward || 0) : Number(legacyRewards[index] || 0)
						// 回退路径沿用旧约定：首充列表按固定金额、其余按百分比
						const isPercent = tier ? isPercentTier(tier) : !this.isFirstDepositUser
						return {
							key: `${amount}-${index}`,
							amount,
							reward,
							isPercent
						}
					})
					.filter((item) => item.amount > 0)
			},
			selectedAmount() {
				const amount = Number(this.amountText)
				return Number.isFinite(amount) ? amount : 0
			},
			selectedRewardInfo() {
				const amount = this.selectedAmount
				if (!(amount > 0)) return { reward: 0, isPercent: false }
				if (this.hasRewardTiers) {
					const tier = findRewardTier(this.activeRewardTiers, amount)
					return {
						reward: tier ? Number(tier.reward || 0) : 0,
						isPercent: !!tier && isPercentTier(tier)
					}
				}
				const matched = this.quickAmounts.find((item) => item.amount === amount)
				return {
					reward: matched ? Number(matched.reward || 0) : 0,
					isPercent: !!(matched && matched.isPercent)
				}
			},
			selectedReward() {
				return Number(this.selectedRewardInfo.reward || 0)
			},
			// 百分比档位显示 "+8%"，固定值档位显示 "+$8"
			selectedRewardLabel() {
				const info = this.selectedRewardInfo
				return info.isPercent ? this.formatReward(info.reward) : this.formatCurrency(info.reward)
			},
			receiveAmount() {
				const amount = this.selectedAmount
				const info = this.selectedRewardInfo
				if (!(info.reward > 0)) return amount
				return info.isPercent ? amount + amount * info.reward / 100 : amount + info.reward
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
		watch: {
			// 支付链接弹层打开期间告诉红包雨宿主「现在别弹」；关掉弹层再放开
			paymentModalVisible(value) {
				setMoneyRainPaymentBlocked(value)
			}
		},
		mounted() {
			this.offCustomerUnread = bindCustomerChatUnread((unread) => { this.customerChatUnread = unread })
		},
		beforeUnmount() {
			setMoneyRainPaymentBlocked(false)
			if (this.offCustomerUnread) this.offCustomerUnread()
		},
		created() {
			this.bootRecharge()
		},
		onLoad() {
			this.bootRecharge()
		},
		methods: {
			openLiveChat() {
				openCustomerChat()
			},
			bootRecharge() {
				this.authSession = getAuthSession()
				const prefillAmount = consumeRechargePrefillAmount()
				if (prefillAmount > 0) this.amountText = String(prefillAmount)
				this.ensureGameBaseSet()
				this.ensureRewardTiers()
				this.loadChannels()
				this.$nextTick(() => {
					if (this.quickAmounts.length && !this.amountText) {
						this.selectAmount(this.quickAmounts[0])
					}
				})
			},
			hasQuickReward(item) {
				return Number(item && item.reward) > 0
			},
			quickRewardLabel(item) {
				const reward = Number(item && item.reward)
				if (!Number.isFinite(reward) || reward <= 0) return ''
				return item && item.isPercent ? `+${this.formatReward(reward)}` : `+${this.formatCurrency(reward)}`
			},
			// 活动档位是唯一可信的类型来源（modelType / termType），配置没拉到就保持空、不瞎猜
			ensureRewardTiers() {
				if (this.rewardTiers.length) return
				getGiftList()
					.then((data) => {
						const list = this.extractActivityList(data)
						const activity = findEnabledFirstDepositActivity(list)
						this.rewardTiers = activity ? buildRewardTiers(activity) : []
					})
					.catch(() => {})
			},
			extractActivityList(data) {
				if (Array.isArray(data)) return data
				if (data && Array.isArray(data.data)) return data.data
				if (data && Array.isArray(data.records)) return data.records
				if (data && Array.isArray(data.list)) return data.list
				if (data && data.page && Array.isArray(data.page.records)) return data.page.records
				return []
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
				const raw = event && event.detail && event.detail.value != null
					? event.detail.value
					: (event && event.target ? event.target.value : this.amountText)
				const value = String(raw == null ? '' : raw)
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
				// 去掉多余的小数位：2.50 -> 2.5，8 -> 8
				return `${Number(reward.toFixed(2))}%`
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
				window.open(this.paymentUrl, '_blank', 'noopener,noreferrer')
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
		height: 100%;
		min-height: 0;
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

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 78rpx;
		height: 78rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.14);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	/* 实时客服入口：图标和圆圈固定金色，和左侧返回键同一套金环 */
	.support-btn {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 70rpx;
		height: 70rpx;
		border: 1.5px solid rgba(246, 217, 138, 0.92);
		border-radius: 50%;
		background: transparent;
		color: #f6d98a;
		box-shadow: none;
	}

	.support-btn :deep(.uni-icons),
	.support-btn :deep([class*='uniui-']) {
		color: #f6d98a !important;
	}

	.support-btn:active {
		opacity: 0.75;
	}

	.support-dot {
		position: absolute;
		top: 8rpx;
		right: 8rpx;
		width: 14rpx;
		height: 14rpx;
		border: 3rpx solid #141414;
		border-radius: 50%;
		background: #ff284f;
	}

	.header-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.15;
	}

	.header-desc {
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.25;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		flex: 1;
		width: 100%;
		height: 0;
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
		color: rgba(var(--th-steel-4-rgb), 0.82);
		font-size: 23rpx;
		font-weight: 700;
	}

	.balance-value {
		margin-left: 6rpx;
		color: var(--th-tx-bright);
		font-size: 23rpx;
		font-weight: 900;
	}

	.amount-section {
		margin-top: 30rpx;
	}

	.section-label {
		display: block;
		color: rgba(var(--th-steel-4-rgb), 0.82);
		font-size: 24rpx;
		font-weight: 800;
	}

	.amount-input-row {
		display: flex;
		align-items: center;
		margin-top: 18rpx;
		padding-bottom: 14rpx;
		border-bottom: 4rpx solid var(--th-accent);
	}

	.currency-symbol {
		margin-right: 8rpx;
		color: var(--th-accent);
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
		border: 0;
		border-radius: 0;
		outline: none;
		background: transparent;
		box-shadow: none;
		color: var(--th-tx-strong);
		font-size: 60rpx;
		font-weight: 900;
		line-height: 66rpx;
		-webkit-appearance: none;
		appearance: none;
	}

	.amount-input::placeholder {
		color: rgba(var(--th-tx-rgb), 0.28);
		opacity: 1;
	}

	.amount-placeholder {
		color: rgba(var(--th-ink-rgb), 0.2);
	}

	.limit-tip {
		display: block;
		margin-top: 14rpx;
		color: rgba(var(--th-steel-4-rgb), 0.72);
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
		border: 1rpx solid rgba(212, 175, 55, 0.55);
		border-radius: 16rpx;
		background: #0a0a0a;
		color: #f6d98a;
		font-size: 27rpx;
		font-weight: 900;
	}

	.quick-btn.active {
		border-color: #d4af37;
		background: #d4af37;
		color: #1a1408;
		box-shadow: none;
	}

	.quick-btn.has-reward {
		justify-content: flex-start;
		padding-left: 18rpx;
	}

	.reward-badge {
		position: absolute;
		top: 8rpx;
		right: 8rpx;
		max-width: 104rpx;
		padding: 5rpx 9rpx;
		border-radius: 8rpx;
		background: linear-gradient(135deg, var(--th-danger-2), #ff9f43);
		color: var(--th-white);
		font-size: 19rpx;
		font-weight: 900;
		line-height: 1;
		box-shadow: 0 4rpx 10rpx rgba(var(--th-danger-3-rgb), 0.24);
	}

	.reward-badge.is-first-deposit {
		background: linear-gradient(135deg, #ffe5a3, #c98d2b);
		color: #2a1903;
		box-shadow: 0 8rpx 18rpx rgba(201, 141, 43, 0.3);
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
		border: 1rpx dashed rgba(var(--th-steel-rgb), 0.22);
		border-radius: 18rpx;
		background: rgba(var(--th-dk-0c1925-rgb), 0.48);
		color: rgba(var(--th-steel-4-rgb), 0.82);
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
		color: var(--th-tx-bright);
		font-size: 26rpx;
		font-weight: 900;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.channel-desc {
		overflow: hidden;
		color: rgba(var(--th-steel-4-rgb), 0.68);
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
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0), var(--th-bg) 18%);
	}

	.submit-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		width: 100%;
		height: 104rpx;
		border-radius: 18rpx;
		background: linear-gradient(180deg, var(--th-accent-11), var(--th-accent-5));
		color: var(--th-on-accent);
		font-size: 31rpx;
		font-weight: 950;
		box-shadow: 0 16rpx 30rpx rgba(var(--th-accent-rgb), 0.24);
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
		color: rgba(var(--th-steel-4-rgb), 0.74);
		font-size: 22rpx;
		font-weight: 700;
		text-align: center;
	}

	.payment-modal-mask {
		position: fixed;
		inset: 0;
		z-index: 1000;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		box-sizing: border-box;
		padding: 0;
		background: rgba(0, 0, 0, 0.7);
		backdrop-filter: blur(12rpx);
	}

	.payment-modal {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		width: 100%;
		height: 90%;
		max-height: 90vh;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.22);
		border-radius: 28rpx 28rpx 0 0;
		/* 注意别用 --th-dk-071522：黑金主题下它是半透明色，iframe 内容会从弹窗背后透出来 */
		background: var(--th-card);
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
		padding: 26rpx 28rpx 22rpx;
		border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
	}

	.payment-title-wrap {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 6rpx;
	}

	.payment-title {
		color: var(--th-tx-strong);
		font-size: 32rpx;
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

	.payment-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 20rpx;
		flex-shrink: 0;
		box-sizing: border-box;
		padding: 20rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
		background: var(--th-card);
	}

	.payment-action {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 92rpx;
		border-radius: 18rpx;
		font-size: 27rpx;
		font-weight: 950;
		line-height: 1;
		letter-spacing: 0;
	}

	.payment-action::after {
		border: none;
	}

	.payment-action.secondary {
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.32);
		background: transparent;
		color: rgba(var(--th-tx-rgb), 0.85);
	}

	.payment-action.primary {
		background: linear-gradient(180deg, var(--th-accent-11), var(--th-accent-5));
		color: var(--th-on-accent);
		box-shadow: 0 12rpx 24rpx rgba(var(--th-accent-rgb), 0.22);
	}
</style>
