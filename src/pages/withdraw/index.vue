<template>
	<view class="withdraw-page">
		<view class="page-bg"></view>

		<view class="wd-header">
			<button class="wd-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#C0DDE3"></uni-icons>
			</button>
			<view class="wd-head-copy">
				<text class="wd-title">{{ $t('withdraw.title') }}</text>
				<text class="wd-sub">{{ $t('withdraw.desc') }}</text>
			</view>
			<view class="wd-support" :aria-label="$t('customerService.chatTitle')" @tap="openLiveChat">
				<uni-icons type="headphones" size="20" color="#8DAEC5"></uni-icons>
				<view v-if="customerChatUnread" class="wd-support-dot"></view>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll" :show-scrollbar="false" @scrolltolower="handleScrollToLower">
			<view class="page-content">
				<view class="tabs">
					<view :class="['tab', { active: activeTab === 'withdraw' }]" @tap="setActiveTab('withdraw')">{{ $t('withdraw.tabs.withdraw') }}</view>
					<view v-if="!isBlogger" :class="['tab', { active: activeTab === 'tasks' }]" @tap="setActiveTab('tasks')">{{ $t('withdraw.tabs.tasks') }}</view>
				</view>

				<view v-if="activeTab === 'withdraw'" class="withdraw-panel">
					<view class="balance-card">
						<text class="balance-label">{{ $t('withdraw.availableBalance') }}</text>
						<text class="balance-value">{{ formatCurrency(balanceAmount) }}</text>
						<view v-if="!isBlogger && lockedAmount > 0" class="balance-meta">
							<view class="locked-info">
								<text class="locked-text">{{ $t('withdraw.lockedAmount', { amount: formatCurrency(lockedAmount) }) }}</text>
								<view class="locked-help" @tap.stop="toggleLockedTip">?</view>
								<view v-if="lockedTipVisible" class="locked-popover" @tap.stop>
									<text>{{ $t('withdraw.lockedHelp') }}</text>
								</view>
							</view>
						</view>
					</view>

					<view class="amount-section">
						<view class="field-head">
							<text class="section-label">{{ $t('withdraw.amountLabel') }}</text>
							<text class="all-btn" @tap="setAllAmount">{{ $t('withdraw.all') }}</text>
						</view>
						<view class="amount-input-row">
							<text class="currency-symbol">$</text>
							<input
								class="amount-input"
								type="digit"
								:value="amountText"
								:placeholder="$t('withdraw.amountPlaceholder')"
								placeholder-class="amount-placeholder"
								@input="handleAmountInput"
							/>
						</view>
						<text class="limit-tip">{{ withdrawLimitText }}</text>
					</view>

					<view class="account-section">
						<view class="field-head">
							<text class="section-label">{{ $t('withdraw.accountLabel') }}</text>
						</view>
						<view v-if="selectedAccount" class="bank-card" @tap="openAccountModal">
							<view class="bank-icon">
								<uni-icons type="home" size="20" color="currentColor"></uni-icons>
							</view>
							<view class="bank-copy">
								<text class="bank-name">{{ selectedAccount.bankName }}</text>
								<text class="bank-sub">{{ $t('withdraw.clabeLabel') }} {{ maskClabe(selectedAccount.clabe) }}</text>
							</view>
							<uni-icons type="right" size="16" color="#5A656D"></uni-icons>
						</view>
						<view v-else class="bank-card is-empty" @tap="goPaymentMethods">
							<view class="bank-icon">
								<uni-icons type="plus" size="20" color="currentColor"></uni-icons>
							</view>
							<view class="bank-copy">
								<text class="bank-name">{{ $t('withdraw.addAccount') }}</text>
								<text class="bank-sub">{{ $t('withdraw.addAccountDesc') }}</text>
							</view>
							<uni-icons type="right" size="16" color="#5A656D"></uni-icons>
						</view>
					</view>

					<view v-if="!isBlogger && lockedAmount > 0" class="lock-tip" @tap="setActiveTab('tasks')">
						<uni-icons type="locked" size="16" color="#8DAEC5"></uni-icons>
						<text>{{ $t('withdraw.unlockTip', { amount: formatCurrency(lockedAmount) }) }}</text>
					</view>
				</view>

				<view v-else class="task-panel">
					<view v-if="taskRecords.length" class="task-list">
						<view v-for="(item, index) in taskRecords" :key="`${item.create_time || ''}-${index}`" class="task-card">
							<view class="task-card-head">
								<view class="task-main">
									<text class="task-name">{{ getTaskTypeLabel(item.type) }}</text>
									<text class="task-time">{{ item.create_time || '--' }}</text>
								</view>
								<text class="task-value">{{ formatCurrency(item.before_take_game) }}</text>
							</view>
							<view class="task-metrics">
								<view class="task-metric">
									<text class="task-metric-label">{{ $t('withdraw.metrics.operationAmount') }}</text>
									<text class="task-metric-value">{{ formatCurrency(item.before_take_game) }}</text>
								</view>
								<view class="task-metric">
									<text class="task-metric-label">{{ $t('withdraw.metrics.giveawayAmount') }}</text>
									<text class="task-metric-value is-gift">{{ formatCurrency(item.giveaway_Amount) }}</text>
								</view>
								<view class="task-metric">
									<text class="task-metric-label">{{ $t('withdraw.metrics.rate') }}</text>
									<text class="task-metric-value">{{ formatRate(item.rate) }}</text>
								</view>
							</view>
						</view>
					</view>
					<view v-else class="task-empty">
						<uni-icons type="list" size="32" color="#5A656D"></uni-icons>
						<text>{{ taskLoading ? $t('withdraw.taskLoading') : $t('withdraw.taskEmpty') }}</text>
					</view>
					<button v-if="taskHasMore" class="task-load-more" @tap="loadTaskHistory(false)">
						{{ taskLoading ? $t('withdraw.taskLoading') : $t('withdraw.loadMore') }}
					</button>
				</view>
			</view>
		</scroll-view>

		<view v-if="activeTab === 'withdraw'" class="wd-bottom">
			<button :class="['wd-submit', { disabled: !canSubmit }]" @tap="confirmWithdraw">
				{{ $t('withdraw.submit', { amount: submitAmountText }) }}
			</button>
			<text class="bottom-tip">{{ $t('withdraw.bottomTip') }}</text>
		</view>

		<view v-if="accountModalVisible" class="account-modal-mask" @tap.stop="closeAccountModal">
			<view class="account-modal" @tap.stop>
				<view class="account-modal-head">
					<view>
						<text class="account-modal-title">{{ $t('withdraw.selectAccount') }}</text>
						<text class="account-modal-sub">{{ $t('withdraw.selectAccountDesc') }}</text>
					</view>
					<button class="account-modal-close" @tap="closeAccountModal">
						<uni-icons type="closeempty" size="18" color="#76828B"></uni-icons>
					</button>
				</view>
				<view class="account-options">
					<view
						v-for="item in accounts"
						:key="item.id"
						:class="['account-option', { active: selectedAccount && selectedAccount.id === item.id }]"
						@tap="selectAccount(item)"
					>
						<view class="account-option-icon">
							<uni-icons type="home" size="20" color="currentColor"></uni-icons>
						</view>
						<view class="account-option-copy">
							<view class="account-option-title-row">
								<text class="account-option-title">{{ item.bankName }}</text>
								<text v-if="item.isDefault" class="account-default-chip">{{ $t('withdraw.defaultAccount') }}</text>
							</view>
							<text class="account-option-sub">{{ $t('withdraw.clabeLabel') }} {{ maskClabe(item.clabe) }}</text>
						</view>
						<uni-icons
							v-if="selectedAccount && selectedAccount.id === item.id"
							type="checkmarkempty"
							size="20"
							color="#97CFDA"
						></uni-icons>
					</view>
				</view>
				<button class="wd-manage-btn" @tap="goPaymentMethods">
					<text>{{ $t('withdraw.manageAccount') }}</text>
					<uni-icons type="right" size="16" color="currentColor"></uni-icons>
				</button>
			</view>
		</view>

		<view v-if="payPwdVisible" class="pin-mask" @tap.stop="closePayPwd">
			<view class="pin-sheet" @tap.stop>
				<view class="pin-handle"></view>
				<view class="pin-head">
					<view class="pin-icon">
						<uni-icons type="locked" size="26" color="#8DAEC5"></uni-icons>
					</view>
					<text class="pin-title">{{ $t('withdraw.payPwdTitle') }}</text>
					<text class="pin-desc">{{ $t('withdraw.payPwdDesc') }}</text>
				</view>
				<view class="pin-box-row">
					<view
						v-for="index in 6"
						:key="index"
						:class="['pin-box', { filled: payPasswordDigits.length >= index }]"
					></view>
				</view>
				<view v-if="payPwdError" class="pin-error">
					<uni-icons type="info" size="13" color="#E4695F"></uni-icons>
					<text>{{ payPwdError }}</text>
				</view>
				<view class="pin-numpad">
					<view
						v-for="(row, rowIndex) in numpadRows"
						:key="rowIndex"
						class="pin-numpad-row"
					>
						<view
							v-for="(key, keyIndex) in row"
							:key="keyIndex"
							:class="['pin-numpad-key', { 'is-blank': key === '', 'is-del': key === 'del' }]"
							@tap="tapPayPwdKey(key)"
						>
							<text v-if="key !== '' && key !== 'del'" class="pin-key-num">{{ key }}</text>
							<uni-icons v-else-if="key === 'del'" type="trash" size="22" color="#76828B"></uni-icons>
						</view>
					</view>
				</view>
			</view>
		</view>

		<view v-if="processingOrderVisible && processingOrder" class="processing-mask" @tap.stop>
			<view class="processing-modal" @tap.stop>
				<view class="processing-icon">
					<uni-icons type="checkmarkempty" size="34" color="#97CFDA"></uni-icons>
				</view>
				<text class="processing-title">{{ $t('withdraw.processing.title') }}</text>
				<text class="processing-desc">{{ $t('withdraw.processing.desc') }}</text>
				<view class="processing-card">
					<view class="processing-row">
						<text class="processing-label">{{ $t('withdraw.processing.orderNo') }}</text>
						<view class="processing-copy-value" @tap="copyProcessingOrderNo">
							<text class="processing-value">{{ formatShortOrderNo(processingOrder.txid) }}</text>
							<uni-icons
								v-if="processingOrder.txid"
								class="processing-copy-icon"
								custom-prefix="iconfont"
								type="icon-copy"
								size="14"
								color="#8DAEC5"
							></uni-icons>
						</view>
					</view>
					<view class="processing-row">
						<text class="processing-label">{{ $t('withdraw.processing.amount') }}</text>
						<text class="processing-value amount">{{ formatCurrency(processingOrder.opAmount) }}</text>
					</view>
					<view class="processing-row">
						<text class="processing-label">{{ $t('withdraw.processing.status') }}</text>
						<view class="processing-status">
							<uni-icons custom-prefix="iconfont" type="icon-shenhezhong" size="12" color="currentColor"></uni-icons>
							<text>{{ $t('withdraw.processing.statusProcessing') }}</text>
						</view>
					</view>
					<view class="processing-row">
						<text class="processing-label">{{ $t('withdraw.processing.submitTime') }}</text>
						<text class="processing-value">{{ formatOrderTime(processingOrder.orderTime) }}</text>
					</view>
					<view class="processing-divider"></view>
					<view class="processing-bank">
						<view class="bank-icon">
							<uni-icons type="home" size="20" color="currentColor"></uni-icons>
						</view>
						<view class="bank-copy">
							<text class="bank-name">{{ processingOrder.targetSourceBank || '--' }}</text>
							<text class="bank-sub">{{ maskClabe(processingOrder.targetSourceBankAccountNum) }}</text>
							<text class="bank-sub">{{ processingOrder.targetSourceBankAccountName || '--' }}</text>
						</view>
					</view>
				</view>
				<view class="processing-note">
					<view class="processing-note-icon">
						<uni-icons type="info" size="13" color="currentColor"></uni-icons>
					</view>
					<text>{{ $t('withdraw.processing.note') }}</text>
				</view>
				<view class="processing-actions">
					<button class="wd-process-btn secondary" @tap="goWithdrawRecords">{{ $t('withdraw.processing.viewRecords') }}</button>
					<button class="wd-process-btn" @tap="processingOrderVisible = false">{{ $t('withdraw.processing.ok') }}</button>
				</view>
			</view>
		</view>

		<!-- 未登录时就地底部弹出登录/注册 sheet（不再用 showModal 提示框，也不跳 /auth 整页） -->
		<AuthSheetHost />
	</view>
</template>

<script>
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requirePageLogin } from '@/utils/auth-gate.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import AuthSheetHost from '@/components/auth-sheet-host/auth-sheet-host.vue'
	import { getGameBaseSet, refreshGameBaseSet } from '@/store/app-store.js'
	import { getPlayerState, getTakeCardList, getWithdrawConfig, queryProcessingWithdrawOrder, submitWithdrawOrder, takeGameAddHistory } from '@/api/profile.js'
	import { navigateBackWithProgress, navigateToWithProgress } from '@/utils/route-progress.js'
	import { openCustomerChat, bindCustomerChatUnread } from '@/utils/customer-chat.js'

	const TASK_TYPE_LABEL_KEYS = {
		1: 'withdraw.taskTypes.invite',
		2: 'withdraw.taskTypes.deposit',
		3: 'withdraw.taskTypes.exchangeCode',
		4: 'withdraw.taskTypes.newUser',
		5: 'withdraw.taskTypes.sign',
		6: 'withdraw.taskTypes.vip',
		7: 'withdraw.taskTypes.referral',
		8: 'withdraw.taskTypes.binding',
		9: 'withdraw.taskTypes.dayDeposit',
		10: 'withdraw.taskTypes.financialInvestment',
		11: 'withdraw.taskTypes.depositLotteryReward',
		12: 'withdraw.taskTypes.registerReward',
		13: 'withdraw.taskTypes.turntableRewards',
		14: 'withdraw.taskTypes.depositReferralReward',
		15: 'withdraw.taskTypes.redMoneyReward',
		16: 'withdraw.taskTypes.firstDepositBonus',
		17: 'withdraw.taskTypes.freeSpins',
		18: 'withdraw.taskTypes.betRebate',
		19: 'withdraw.taskTypes.bettingOnWheels',
		20: 'withdraw.taskTypes.depositWheel',
		21: 'withdraw.taskTypes.inviteDeposit',
		22: 'withdraw.taskTypes.totalDeposit'
	}

	export default {
		name: 'WithdrawPage',
		components: { AuthSheetHost },
		data() {
			return {
				authSession: { token: '', userInfo: null },
				gameBaseSet: getGameBaseSet({}),
				activeTab: 'withdraw',
				accounts: [],
				withdrawConfig: {
					commission: 0,
					withdrawNum: 5,
					withdrawMaxAmountDay: 500,
					withdrawMaxAmountOnce: 1000,
					lastWithdrawAmount: 500,
					lastWithdrawLimitAmount: 0
				},
				selectedAccountId: null,
				accountModalVisible: false,
				lockedTipVisible: false,
				amountText: '',
				hasBoundSafePassword: null,
				payPwdVisible: false,
				payPasswordDigits: [],
				payPwdError: '',
				customerChatUnread: false,
				submitting: false,
				processingOrderVisible: false,
				processingOrder: null,
				taskRecords: [],
				taskPageNo: 1,
				taskPageSize: 10,
				taskTotalPages: 0,
				taskLoading: false,
				taskLoaded: false,
				numpadRows: [
					['1', '2', '3'],
					['4', '5', '6'],
					['7', '8', '9'],
					['', '0', 'del']
				]
			}
		},
		computed: {
			userInfo() {
				return this.authSession.userInfo || {}
			},
			// userType=3 为博主：不限单笔最低/最高、不限提现次数、不限打码
			isBlogger() {
				return Number(this.userInfo.userType) === 3
			},
			// 站点基础配置(含单笔最低/最高提现:base.min_take / base.max_take)
			baseConfig() {
				return (this.gameBaseSet && this.gameBaseSet.base) || {}
			},
			minTake() {
				return this.toNumber(this.baseConfig.min_take)
			},
			maxTake() {
				return this.toNumber(this.baseConfig.max_take)
			},
			// 实际生效的单笔上限：站点基础配置(base.max_take) 与 提现接口下发的
			// withdrawMaxAmountOnce 取较小值。注意限额里的 0 = 不让提（不是不限制），
			// 所以 0 要参与取小：任一边为 0，结果就是 0，展示 $0 即表示不可提现。
			effectiveOnceMax() {
				const a = this.toNumber(this.maxTake)
				const b = this.toNumber(this.withdrawConfig.withdrawMaxAmountOnce)
				return Math.min(a, b)
			},
			balanceAmount() {
				return this.toNumber(this.userInfo.money)
			},
			lockedAmount() {
				const configLocked = this.withdrawConfig && this.withdrawConfig.lastWithdrawLimitAmount
				if (configLocked != null && configLocked !== '') return this.toNumber(configLocked)
				return this.toNumber(this.userInfo.withdrawLimitAmount || this.userInfo.withdrawLimit || this.userInfo.withdraw_limit_amount)
			},
			withdrawAmount() {
				return this.toNumber(this.amountText)
			},
			selectedAccount() {
				return this.accounts.find((item) => item.id === this.selectedAccountId) || this.accounts.find((item) => item.isDefault) || this.accounts[0] || null
			},
			submitAmountText() {
				return this.withdrawAmount > 0 ? this.formatCurrency(this.withdrawAmount) : '$0'
			},
			canSubmit() {
				return !this.submitting && this.withdrawAmount > 0 && !!this.selectedAccount
			},
			taskHasMore() {
				return this.taskTotalPages > 0 && this.taskPageNo < this.taskTotalPages
			},
			withdrawLimitText() {
				const commission = this.toNumber(this.withdrawConfig.commission)
				const items = []

				// 手续费与用户类型无关，所有人都显示
				if (commission > 0) {
					items.push(this.$t('withdraw.feeOnly', {
						fee: this.formatPercentValue(commission)
					}))
				}

				if (this.isBlogger) {
					// 博主(userType=3)：不限最低/最高、不限次数、不限打码，只展示专属说明
					items.push(this.$t('withdraw.bloggerTip'))
					return items.join(' · ')
				}

				const amount = this.formatCurrency(this.withdrawConfig.lastWithdrawAmount)
				items.push(this.$t('withdraw.remainingToday', { amount }))

				// 单笔最低/最高，排在最前。最高取「站点配置 base.max_take」与
				// 「接口 withdrawMaxAmountOnce」的较小值，与提交校验的实际生效值一致。
				// 0 = 不让提，照常显示 $0，不能当成"不限"隐藏掉或显示 ∞。
				const onceMax = this.effectiveOnceMax
				items.unshift(this.$t('withdraw.rangeTip', {
					min: this.formatCurrency(this.minTake),
					max: this.formatCurrency(onceMax)
				}))

				return items.join(' · ')
			}
		},
		created() {
			// Vue Router 下 onLoad 可能漏触发；created 先启动提现引导
			this.bootWithdraw(true)
		},
		onLoad() {
			this.bootWithdraw(true)
		},
		onShow() {
			this.bootWithdraw(false)
		},
		mounted() {
			this.offCustomerUnread = bindCustomerChatUnread((unread) => { this.customerChatUnread = unread })
			// 就地登录成功后重新拉提现卡/配置/余额（本页是独立路由，不会因整页跳转回来重挂载）
			this.offAuthChanged = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => {
				this.authSession = getAuthSession()
				if (isLoggedIn(this.authSession)) {
					this._withdrawBooted = false
					this._loginGateShown = false
					this.bootWithdraw(true)
				}
			})
		},
		beforeUnmount() {
			if (this.offCustomerUnread) this.offCustomerUnread()
			if (this.offAuthChanged) this.offAuthChanged()
		},
		methods: {
			openLiveChat() {
				openCustomerChat()
			},
			bootWithdraw(full) {
				this.authSession = getAuthSession()
				// 提现卡、提现配置、处理中订单、玩家状态都没有 @PassToken
				if (!isLoggedIn(this.authSession)) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						// 直接底部弹登录/注册 sheet，不再弹「需要登录，是否前往」提示框
						this.$nextTick(() => { requirePageLogin() })
					}
					return
				}
				this._loginGateShown = false
				if (full || !this._withdrawBooted) {
					this._withdrawBooted = true
					this.loadAccounts()
					this.loadWithdrawConfig()
					this.loadProcessingOrder()
					this.loadPlayerState()
					refreshGameBaseSet().then((data) => { if (data) this.gameBaseSet = data }).catch(() => {})
					return
				}
				this.loadAccounts()
				this.loadPlayerState()
			},
			toNumber(value) {
				const num = Number(value || 0)
				return Number.isFinite(num) ? num : 0
			},
			formatCurrency(value) {
				const amount = this.toNumber(value)
				return `$${amount.toLocaleString('en-US', {
					minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})}`
			},
			formatPercent(value) {
				const percent = this.toNumber(value)
				return `${percent % 1 === 0 ? percent.toFixed(0) : percent.toFixed(2)}%`
			},
			formatPercentValue(value) {
				const percent = this.toNumber(value)
				return percent % 1 === 0 ? percent.toFixed(0) : percent.toFixed(2)
			},
			formatRate(value) {
				if (value == null || value === '') return '--'
				const rate = this.toNumber(value)
				return `×${rate.toLocaleString('en-US', {
					minimumFractionDigits: rate % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})}`
			},
			getTaskTypeLabel(type) {
				const key = TASK_TYPE_LABEL_KEYS[Number(type)] || 'withdraw.taskTypes.activityGift'
				return this.$t(key)
			},
			formatOrderTime(value) {
				if (!value) return '--'
				if (typeof value === 'string') return value
				const date = new Date(value)
				if (Number.isNaN(date.getTime())) return '--'
				const pad = (num) => String(num).padStart(2, '0')
				return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
			},
			formatShortOrderNo(value) {
				const text = String(value || '')
				if (!text) return '--'
				if (text.length <= 18) return text
				return `${text.slice(0, 8)}···${text.slice(-8)}`
			},
			copyProcessingOrderNo() {
				const txid = this.processingOrder && this.processingOrder.txid
				if (!txid) return
				uni.setClipboardData({
					data: String(txid),
					success: () => {
						uni.showToast({
							title: this.$t('withdraw.processing.copied'),
							icon: 'success'
						})
					}
				})
			},
			async loadProcessingOrder() {
				try {
					const order = await queryProcessingWithdrawOrder()
					if (order) {
						this.processingOrder = order
						this.processingOrderVisible = true
					}
				} catch (error) {}
			},
			goWithdrawRecords() {
				this.processingOrderVisible = false
				navigateToWithProgress({ url: '/order-history' })
			},
			setActiveTab(tab) {
				this.activeTab = tab
				this.lockedTipVisible = false
				if (tab === 'tasks' && !this.taskLoaded) {
					this.loadTaskHistory(true)
				}
			},
			handleScrollToLower() {
				if (this.activeTab === 'tasks' && this.taskHasMore && !this.taskLoading) {
					this.loadTaskHistory(false)
				}
			},
			async loadTaskHistory(reset = false) {
				if (this.taskLoading) return
				const nextPage = reset ? 1 : this.taskPageNo + 1
				if (!reset && this.taskTotalPages && nextPage > this.taskTotalPages) return
				this.taskLoading = true
				try {
					const page = await takeGameAddHistory({
						pageNo: nextPage,
						pageSize: this.taskPageSize
					})
					const records = Array.isArray(page.records) ? page.records : []
					this.taskRecords = reset ? records : this.taskRecords.concat(records)
					this.taskPageNo = Number(page.current || nextPage)
					this.taskTotalPages = Number(page.pages || 0)
					this.taskLoaded = true
				} catch (error) {
					if (reset) this.taskRecords = []
					uni.showToast({
						title: (error && error.message) || this.$t('withdraw.loadFail'),
						icon: 'none'
					})
				} finally {
					this.taskLoading = false
				}
			},
			handleAmountInput(event) {
				const raw = event && event.detail && event.detail.value != null
					? event.detail.value
					: (event && event.target ? event.target.value : this.amountText)
				const value = String(raw == null ? '' : raw)
				this.amountText = value
					.replace(/[^\d.]/g, '')
					.replace(/^(\d*\.?\d{0,2}).*$/, '$1')
			},
			setAllAmount() {
				this.amountText = String(Math.max(0, this.balanceAmount))
			},
			mapTakeCard(item) {
				const card = String(item && item.card ? item.card : '')
				return {
					id: item.id,
					bankName: item.type || '--',
					clabe: card,
					holderName: item.name || '',
					isDefault: item.isDefault === true
				}
			},
			async loadAccounts() {
				try {
					const list = await getTakeCardList()
					this.accounts = list.map(this.mapTakeCard)
					if (!this.selectedAccountId && this.selectedAccount) {
						this.selectedAccountId = this.selectedAccount.id
					}
				} catch (error) {
					this.accounts = []
				}
			},
			async loadWithdrawConfig() {
				try {
					const config = await getWithdrawConfig()
					this.withdrawConfig = {
						...this.withdrawConfig,
						...(config || {})
					}
				} catch (error) {}
			},
			async loadPlayerState() {
				try {
					const res = await getPlayerState()
					const state = res && res.data ? res.data : res
					if (state && state.bindSafePassword != null) {
						const flag = state.bindSafePassword
						this.hasBoundSafePassword = flag === true || flag === 1 || flag === '1' || String(flag).toLowerCase() === 'true'
					}
				} catch (error) {}
				return this.hasBoundSafePassword
			},
			maskClabe(value) {
				const text = String(value || '')
				if (!text) return '----'
				return `${text.slice(0, 4)} · · · · ${text.slice(-4)}`
			},
			goPaymentMethods() {
				this.lockedTipVisible = false
				this.accountModalVisible = false
				navigateToWithProgress({ url: '/payment-methods' })
			},
			openAccountModal() {
				this.lockedTipVisible = false
				if (!this.accounts.length) {
					this.goPaymentMethods()
					return
				}
				this.accountModalVisible = true
			},
			closeAccountModal() {
				this.accountModalVisible = false
			},
			selectAccount(item) {
				if (!item || item.id == null) return
				this.selectedAccountId = item.id
				this.accountModalVisible = false
			},
			toggleLockedTip() {
				this.lockedTipVisible = !this.lockedTipVisible
			},
			async confirmWithdraw() {
				if (this.submitting) return
				this.lockedTipVisible = false
				if (this.processingOrder) {
					this.processingOrderVisible = true
					return
				}
				if (!this.selectedAccount) {
					uni.showToast({ title: this.$t('withdraw.needAccount'), icon: 'none' })
					return
				}
				if (this.withdrawAmount <= 0) {
					uni.showToast({ title: this.$t('withdraw.amountRequired'), icon: 'none' })
					return
				}
				// 余额校验对所有人生效；限额/次数/打码限制对博主(userType=3)不生效
				if (this.withdrawAmount > this.balanceAmount) {
					uni.showToast({ title: this.$t('withdraw.balanceLow'), icon: 'none' })
					return
				}
				if (!this.isBlogger) {
					if (this.minTake > 0 && this.withdrawAmount < this.minTake) {
						uni.showToast({ title: this.$t('withdraw.minLimit', { amount: this.formatCurrency(this.minTake) }), icon: 'none' })
						return
					}
					if (this.maxTake > 0 && this.withdrawAmount > this.maxTake) {
						uni.showToast({ title: this.$t('withdraw.maxLimit', { amount: this.formatCurrency(this.maxTake) }), icon: 'none' })
						return
					}
					if (this.lockedAmount > 0) {
						uni.showToast({ title: this.$t('withdraw.lockedToast', { amount: this.formatCurrency(this.lockedAmount) }), icon: 'none' })
						return
					}
					if (this.withdrawAmount > this.toNumber(this.withdrawConfig.withdrawMaxAmountOnce)) {
						uni.showToast({ title: this.$t('withdraw.onceLimit', { amount: this.formatCurrency(this.withdrawConfig.withdrawMaxAmountOnce) }), icon: 'none' })
						return
					}
					if (this.withdrawAmount > this.toNumber(this.withdrawConfig.lastWithdrawAmount)) {
						uni.showToast({ title: this.$t('withdraw.dayLimit', { amount: this.formatCurrency(this.withdrawConfig.lastWithdrawAmount) }), icon: 'none' })
						return
					}
				}

				if (this.hasBoundSafePassword == null) {
					await this.loadPlayerState()
				}
				if (this.hasBoundSafePassword === false) {
					await this.submitWithdraw('')
					return
				}

				this.payPwdError = this.$t('withdraw.pinRequired')
				this.payPasswordDigits = []
				this.payPwdVisible = true
			},
			closePayPwd() {
				this.payPwdVisible = false
				this.payPwdError = ''
				this.payPasswordDigits = []
			},
			tapPayPwdKey(key) {
				if (key === '') return
				this.payPwdError = ''
				if (key === 'del') {
					this.payPasswordDigits.pop()
					return
				}
				if (this.payPasswordDigits.length >= 6) return
				this.payPasswordDigits.push(key)
				if (this.payPasswordDigits.length === 6) {
					this.submitWithdraw(this.payPasswordDigits.join(''))
				}
			},
			async submitWithdraw(payPassword = '') {
				if (!isLoggedIn(getAuthSession())) {
					requirePageLogin()
					return
				}
				const password = String(payPassword || '')
				if (this.hasBoundSafePassword !== false && password.length !== 6) {
					this.payPwdError = this.$t('withdraw.pinRequired')
					return
				}
				if (this.submitting) return
				this.submitting = true
				try {
					const payload = {
						take_money: this.withdrawAmount,
						take_type: 0,
						cardId: this.selectedAccount && this.selectedAccount.id
					}
					if (this.hasBoundSafePassword !== false) {
						payload.take_password = password
					}
					const order = await submitWithdrawOrder(payload)
					this.payPwdVisible = false
					this.payPasswordDigits = []
					this.processingOrder = order || {
						opAmount: this.withdrawAmount,
						orderStatus: 0,
						targetSourceBank: this.selectedAccount && this.selectedAccount.bankName,
						targetSourceBankAccountNum: this.selectedAccount && this.selectedAccount.clabe,
						targetSourceBankAccountName: this.selectedAccount && this.selectedAccount.holderName
					}
					this.processingOrderVisible = true
				} catch (error) {
					// 兜底用「提现提交失败」而不是订单状态的「已拒绝」：
					// 这一步还没生成订单，说「被拒绝」会让玩家以为审核没过。
					const message = (error && error.message) || this.$t('orderHistory.wallet.withdrawFail')
					if (this.payPwdVisible) {
						this.payPwdError = message
					} else {
						uni.showToast({ title: message, icon: 'none' })
					}
					this.payPasswordDigits = []
				} finally {
					this.submitting = false
				}
			},
			goBack() {
				navigateBackWithProgress({ fallbackUrl: '/account' })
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

	/* ── 首页风格令牌（与「我的」/安全页/客服页同一套实测色值） ───── */
	.withdraw-page {
		--wd-gold: #97CFDA;
		--wd-gold-deep: #5F87A4;
		--wd-gold-line: rgba(120, 171, 207, 0.24);
		--wd-gold-soft: rgba(120, 171, 207, 0.12);
		--wd-card-bg: #131C2E;
		--wd-card-grad: radial-gradient(130% 130% at 15% 10%, #1E2C47 0%, #131C2E 100%);
		--wd-soft-bg: rgba(255, 255, 255, 0.024);
		--wd-line: rgba(255, 255, 255, 0.06);
		--wd-row-line: rgba(255, 255, 255, 0.04);
		--wd-tx: #C6E8EF;
		--wd-tx-mid: #B4D6DD;
		--wd-tx-sub: #76828B;
		--wd-tx-label: #6C7E8A;
		--wd-tx-dim: #5A656D;
		--wd-ico: #8DAEC5;

		position: relative;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		padding-bottom: calc(170rpx + env(safe-area-inset-bottom));
		overflow: hidden;
		color: var(--wd-tx);
		background: transparent;
	}

	/* 底色交给 theme.css 的全站统一样式（#0B0B0D + 首页同款暖金微光） */
	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: transparent;
		pointer-events: none;
	}

	/* ── 顶部导航：纯平毛玻璃 + 6% 白细分隔线 ───────────────── */
	.wd-header {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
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
		border-bottom: 1px solid var(--wd-line);
		background: rgba(11, 11, 13, 0.86);
		backdrop-filter: blur(18px) saturate(1.15);
		-webkit-backdrop-filter: blur(18px) saturate(1.15);
	}

	.wd-back {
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

	.wd-back:active {
		background: rgba(255, 255, 255, 0.09);
	}

	.wd-head-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	/* 实时客服入口：与返回键同一套中性圆环，图标用香槟色 */
	.wd-support {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		color: var(--wd-ico);
		box-shadow: none;
	}

	.wd-support-dot {
		position: absolute;
		top: 6rpx;
		right: 6rpx;
		width: 14rpx;
		height: 14rpx;
		border: 3rpx solid #0B0B0D;
		border-radius: 50%;
		background: #ff284f;
	}

	.wd-support :deep(.uni-icons),
	.wd-support :deep([class*='uniui-']) {
		color: var(--wd-ico) !important;
	}

	.wd-support:active {
		background: rgba(255, 255, 255, 0.09);
	}

	.wd-title {
		color: var(--wd-tx);
		font-size: 34rpx;
		font-weight: 800;
		line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.wd-sub {
		overflow: hidden;
		color: var(--wd-tx-sub);
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1.3;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		flex: 1 1 auto;
		height: 0;
		min-height: 0;
		width: 100%;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx 40rpx;
	}

	/* ── 分段器 ──────────────────────────────────────────── */
	.tabs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		height: 72rpx;
		border-bottom: 1px solid var(--wd-line);
	}

	.tab {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--wd-tx-sub);
		font-size: 26rpx;
		font-weight: 600;
	}

	.tab.active {
		color: var(--wd-tx);
		font-weight: 800;
	}

	.tab.active::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1rpx;
		height: 3rpx;
		border-radius: 999rpx;
		background: linear-gradient(90deg, var(--wd-gold) 0%, var(--wd-gold-deep) 100%);
	}

	/* ── 可用余额主卡（对齐安全页 hero） ───────────────────── */
	.balance-card {
		box-sizing: border-box;
		margin-top: 26rpx;
		padding: 30rpx 28rpx;
		border: 1px solid var(--wd-gold-line);
		border-radius: 32rpx;
		background-color: var(--wd-card-bg);
		background-image:
			radial-gradient(120% 130% at 8% 0%, rgba(120, 171, 207, 0.14), transparent 52%),
			var(--wd-card-grad);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.10), 0 12rpx 32rpx rgba(0, 0, 0, 0.35);
	}

	.balance-label {
		display: block;
		color: var(--wd-tx-sub);
		font-size: 21rpx;
		font-weight: 600;
		letter-spacing: 0.4px;
		line-height: 1;
	}

	.section-label {
		color: var(--wd-tx-label);
		font-size: 22rpx;
		font-weight: 600;
		letter-spacing: 0.4px;
	}

	.balance-value {
		display: block;
		margin-top: 16rpx;
		color: var(--wd-tx);
		font-size: 56rpx;
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.2px;
	}

	.balance-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 18rpx;
		margin-top: 20rpx;
		font-size: 22rpx;
		font-weight: 500;
	}

	.locked-text {
		color: var(--wd-ico);
	}

	.locked-info {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
	}

	.locked-help {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28rpx;
		height: 28rpx;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		color: var(--wd-tx-sub);
		font-size: 18rpx;
		font-weight: 700;
		line-height: 1;
	}

	.locked-popover {
		position: absolute;
		left: 0;
		top: calc(100% + 12rpx);
		z-index: 8;
		width: max-content;
		max-width: 380rpx;
		padding: 14rpx 18rpx;
		border: 1px solid var(--wd-line);
		border-radius: 16rpx;
		background: #17171A;
		box-shadow: 0 16rpx 34rpx rgba(0, 0, 0, 0.45);
		color: var(--wd-tx-sub);
		font-size: 21rpx;
		font-weight: 500;
		line-height: 1.4;
	}

	/* ── 金额 / 收款账户：独立平卡 ────────────────────────── */
	.amount-section,
	.account-section {
		box-sizing: border-box;
		margin-top: 24rpx;
		padding: 26rpx 28rpx;
		border: 1px solid var(--wd-line);
		border-radius: 28rpx;
		background-color: var(--wd-card-bg);
		background-image: var(--wd-card-grad);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.08);
	}

	.field-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.all-btn {
		height: 40rpx;
		padding: 0 18rpx;
		border: 1px solid var(--wd-gold-line);
		border-radius: 999rpx;
		background: var(--wd-gold-soft);
		color: var(--wd-gold);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 38rpx;
	}

	.all-btn:active {
		background: rgba(120, 171, 207, 0.2);
	}

	.amount-input-row {
		display: flex;
		align-items: center;
		margin-top: 18rpx;
		padding-bottom: 12rpx;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
	}

	.currency-symbol {
		margin-right: 8rpx;
		color: var(--wd-ico);
		font-size: 42rpx;
		font-weight: 800;
		line-height: 1;
	}

	.amount-input {
		flex: 1;
		min-width: 0;
		width: 0;
		height: 66rpx;
		padding: 0;
		border: 0;
		border-radius: 0;
		outline: none;
		background: transparent;
		background-color: transparent;
		box-shadow: none;
		color: var(--wd-tx);
		font-size: 54rpx;
		font-weight: 800;
		line-height: 66rpx;
	}

	.amount-input::placeholder {
		color: rgba(198, 232, 239, 0.2);
		opacity: 1;
	}

	.amount-placeholder {
		color: rgba(198, 232, 239, 0.2);
	}

	.limit-tip {
		display: block;
		margin-top: 14rpx;
		color: var(--wd-tx-dim);
		font-size: 21rpx;
		font-weight: 500;
	}

	/* 收款账户行：卡内软面行，不再自带金边 */
	.bank-card {
		display: flex;
		align-items: center;
		gap: 18rpx;
		margin-top: 18rpx;
		padding: 20rpx 22rpx;
		border: 1px solid var(--wd-row-line);
		border-radius: 20rpx;
		background: var(--wd-soft-bg);
	}

	.bank-card:active {
		background: rgba(255, 255, 255, 0.05);
	}

	.bank-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 60rpx;
		height: 60rpx;
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.05);
		color: var(--wd-ico);
	}

	.bank-card.is-empty .bank-icon {
		background: rgba(255, 255, 255, 0.05);
		color: var(--wd-ico);
	}

	.bank-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.bank-name {
		color: var(--wd-tx-mid);
		font-size: 26rpx;
		font-weight: 700;
	}

	.bank-sub {
		color: var(--wd-tx-sub);
		font-size: 20rpx;
		font-weight: 500;
		letter-spacing: 0.2px;
	}

	.lock-tip {
		display: flex;
		align-items: center;
		gap: 12rpx;
		box-sizing: border-box;
		margin-top: 24rpx;
		padding: 18rpx 22rpx;
		border: 1px solid var(--wd-line);
		border-radius: 20rpx;
		background: var(--wd-soft-bg);
		color: var(--wd-tx-sub);
		font-size: 21rpx;
		font-weight: 500;
		line-height: 1.35;
	}

	.lock-tip:active {
		background: rgba(255, 255, 255, 0.05);
	}

	/* ── 打码任务列表 ────────────────────────────────────── */
	.task-panel {
		margin-top: 26rpx;
		padding-bottom: 36rpx;
	}

	.task-list {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
	}

	.task-card {
		box-sizing: border-box;
		padding: 24rpx;
		border: 1px solid var(--wd-line);
		border-radius: 24rpx;
		background-color: var(--wd-card-bg);
		background-image: var(--wd-card-grad);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.08);
	}

	.task-card-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 18rpx;
	}

	.task-main {
		min-width: 0;
	}

	.task-name,
	.task-time {
		display: block;
	}

	.task-name {
		color: var(--wd-tx-mid);
		font-size: 26rpx;
		font-weight: 700;
	}

	.task-time {
		margin-top: 6rpx;
		color: var(--wd-tx-dim);
		font-size: 20rpx;
		font-weight: 500;
	}

	.task-value {
		flex-shrink: 0;
		color: var(--wd-gold);
		font-size: 28rpx;
		font-weight: 800;
	}

	.task-metrics {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12rpx;
		margin-top: 18rpx;
	}

	.task-metric {
		padding: 14rpx 12rpx;
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.03);
	}

	.task-metric-label,
	.task-metric-value {
		display: block;
	}

	.task-metric-label {
		color: var(--wd-tx-label);
		font-size: 19rpx;
		font-weight: 500;
	}

	.task-metric-value {
		margin-top: 6rpx;
		color: var(--wd-tx-mid);
		font-size: 22rpx;
		font-weight: 700;
	}

	.task-metric-value.is-gift {
		color: var(--wd-gold);
	}

	.task-empty {
		min-height: 320rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16rpx;
		color: var(--wd-tx-dim);
		font-size: 23rpx;
		font-weight: 500;
	}

	.task-load-more {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 76rpx;
		margin-top: 22rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 18rpx;
		background: rgba(255, 255, 255, 0.04);
		color: #A2C9D1;
		font-size: 23rpx;
		font-weight: 600;
	}

	.task-load-more:active {
		background: rgba(255, 255, 255, 0.07);
	}

	/* ── 底部确认栏 ───────────────────────────────────────── */
	.wd-bottom {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 5;
		box-sizing: border-box;
		padding: 20rpx 28rpx calc(22rpx + env(safe-area-inset-bottom));
		background: linear-gradient(180deg, rgba(11, 11, 13, 0) 0%, #0B0B0D 22%);
	}

	/* 主按钮：安静香槟（10% 底 + 28% 线 + 亮金字），不用实心渐变块 */
	.wd-submit {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 96rpx;
		border: 1px solid rgba(120, 171, 207, 0.28);
		border-radius: 20rpx;
		background: rgba(120, 171, 207, 0.10);
		color: var(--wd-gold);
		font-size: 29rpx;
		font-weight: 800;
		letter-spacing: 0.2px;
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
	}

	.wd-submit:active {
		background: rgba(120, 171, 207, 0.16);
	}

	.wd-submit.disabled {
		border-color: rgba(255, 255, 255, 0.06);
		background: rgba(255, 255, 255, 0.03);
		color: var(--wd-tx-dim);
		box-shadow: none;
	}

	.bottom-tip {
		display: block;
		margin-top: 16rpx;
		color: var(--wd-tx-dim);
		font-size: 21rpx;
		font-weight: 500;
		text-align: center;
	}

	/* ── 选择收款账户弹层 ─────────────────────────────────── */
	.account-modal-mask {
		position: fixed;
		inset: 0;
		z-index: 24;
		display: flex;
		align-items: flex-end;
		background: rgba(0, 0, 0, 0.68);
		backdrop-filter: blur(10rpx);
	}

	.account-modal {
		box-sizing: border-box;
		width: 100%;
		max-height: 76vh;
		padding: 30rpx 28rpx calc(28rpx + env(safe-area-inset-bottom));
		border-top: 1px solid var(--wd-line);
		border-top-left-radius: 34rpx;
		border-top-right-radius: 34rpx;
		background: #121214;
	}

	.account-modal-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20rpx;
	}

	.account-modal-title,
	.account-modal-sub {
		display: block;
	}

	.account-modal-title {
		color: var(--wd-tx);
		font-size: 32rpx;
		font-weight: 800;
	}

	.account-modal-sub {
		margin-top: 8rpx;
		color: var(--wd-tx-sub);
		font-size: 21rpx;
		font-weight: 500;
	}

	.account-modal-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 62rpx;
		height: 62rpx;
		border: 1px solid rgba(255, 255, 255, 0.10);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
	}

	.account-options {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
		margin-top: 26rpx;
		max-height: 48vh;
		overflow-y: auto;
	}

	.account-option {
		display: flex;
		align-items: center;
		gap: 18rpx;
		padding: 20rpx 22rpx;
		border: 1px solid var(--wd-line);
		border-radius: 20rpx;
		background: var(--wd-soft-bg);
	}

	.account-option.active {
		border-color: rgba(120, 171, 207, 0.30);
		background: rgba(120, 171, 207, 0.10);
	}

	.account-option-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 58rpx;
		height: 58rpx;
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.05);
		color: var(--wd-ico);
	}

	.account-option-copy {
		flex: 1;
		min-width: 0;
	}

	.account-option-title-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.account-option-title {
		color: var(--wd-tx-mid);
		font-size: 26rpx;
		font-weight: 700;
	}

	.account-default-chip {
		padding: 4rpx 12rpx;
		border: 1px solid var(--wd-gold-line);
		border-radius: 999rpx;
		background: var(--wd-gold-soft);
		color: var(--wd-gold);
		font-size: 18rpx;
		font-weight: 700;
	}

	.account-option-sub {
		display: block;
		margin-top: 6rpx;
		color: var(--wd-tx-sub);
		font-size: 20rpx;
		font-weight: 500;
	}

	.wd-manage-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		width: 100%;
		height: 82rpx;
		margin-top: 22rpx;
		border: 1px dashed rgba(255, 255, 255, 0.14);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.03);
		color: #A2C9D1;
		font-size: 24rpx;
		font-weight: 600;
	}

	.wd-manage-btn:active {
		background: rgba(255, 255, 255, 0.06);
	}

	/* ── 支付密码键盘 ─────────────────────────────────────── */
	.pin-mask {
		position: fixed;
		inset: 0;
		z-index: 30;
		display: flex;
		align-items: flex-end;
		background: rgba(0, 0, 0, 0.72);
		backdrop-filter: blur(10rpx);
	}

	.pin-sheet {
		box-sizing: border-box;
		width: 100%;
		padding: 18rpx 32rpx calc(26rpx + env(safe-area-inset-bottom));
		border-top: 1px solid var(--wd-line);
		border-top-left-radius: 34rpx;
		border-top-right-radius: 34rpx;
		background: #121214;
	}

	.pin-handle {
		width: 76rpx;
		height: 8rpx;
		margin: 0 auto 22rpx;
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.18);
	}

	.pin-head {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.pin-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 86rpx;
		height: 86rpx;
		border: 1px solid var(--wd-row-line);
		border-radius: 24rpx;
		background: rgba(255, 255, 255, 0.05);
	}

	.pin-title {
		margin-top: 18rpx;
		color: var(--wd-tx);
		font-size: 32rpx;
		font-weight: 800;
	}

	.pin-desc {
		margin-top: 10rpx;
		color: var(--wd-tx-sub);
		font-size: 22rpx;
		font-weight: 500;
	}

	.pin-box-row {
		display: flex;
		justify-content: center;
		gap: 14rpx;
		margin-top: 34rpx;
	}

	.pin-box {
		width: 62rpx;
		height: 72rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.03);
	}

	.pin-box.filled {
		border-color: rgba(120, 171, 207, 0.34);
		background: rgba(120, 171, 207, 0.08);
	}

	.pin-box.filled::after {
		content: '';
		display: block;
		width: 16rpx;
		height: 16rpx;
		margin: 28rpx auto 0;
		border-radius: 50%;
		background: var(--wd-gold);
	}

	.pin-error {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		margin-top: 18rpx;
		color: #E4695F;
		font-size: 22rpx;
		font-weight: 600;
	}

	.pin-numpad {
		margin-top: 28rpx;
	}

	.pin-numpad-row {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14rpx;
		margin-bottom: 14rpx;
	}

	.pin-numpad-key {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 92rpx;
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.05);
		color: var(--wd-tx-mid);
		font-size: 34rpx;
		font-weight: 700;
	}

	.pin-numpad-key:active {
		background: rgba(255, 255, 255, 0.09);
	}

	.pin-numpad-key.is-blank {
		background: transparent;
	}

	/* ── 提现受理成功弹层 ─────────────────────────────────── */
	.processing-mask {
		position: fixed;
		inset: 0;
		z-index: 36;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 36rpx;
		background: rgba(0, 0, 0, 0.72);
		backdrop-filter: blur(10rpx);
	}

	.processing-modal {
		box-sizing: border-box;
		width: 100%;
		max-width: 560rpx;
		padding: 30rpx 26rpx 28rpx;
		border: 1px solid var(--wd-line);
		border-radius: 28rpx;
		background-color: var(--wd-card-bg);
		background-image: var(--wd-card-grad);
		box-shadow: 0 24rpx 70rpx rgba(0, 0, 0, 0.5);
	}

	.processing-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 96rpx;
		height: 96rpx;
		margin: 0 auto;
		border: 1px solid var(--wd-row-line);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.05);
	}

	.processing-title,
	.processing-desc,
	.processing-note {
		display: block;
		text-align: center;
	}

	.processing-title {
		margin-top: 18rpx;
		color: var(--wd-tx);
		font-size: 30rpx;
		font-weight: 800;
	}

	.processing-desc {
		margin-top: 8rpx;
		color: var(--wd-tx-sub);
		font-size: 21rpx;
		font-weight: 500;
		line-height: 1.4;
	}

	.processing-card {
		margin-top: 24rpx;
		padding: 18rpx 20rpx;
		border: 1px solid var(--wd-row-line);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.024);
	}

	.processing-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		padding: 9rpx 0;
	}

	.processing-label {
		color: var(--wd-tx-sub);
		font-size: 21rpx;
		font-weight: 500;
	}

	.processing-value,
	.processing-status {
		min-width: 0;
		color: var(--wd-tx-mid);
		font-size: 22rpx;
		font-weight: 700;
		text-align: right;
		word-break: break-all;
	}

	.processing-copy-value {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8rpx;
		min-width: 0;
		max-width: 330rpx;
	}

	.processing-copy-value .processing-value {
		white-space: nowrap;
	}

	.processing-copy-icon {
		color: var(--wd-ico) !important;
	}

	.processing-value.amount {
		color: var(--wd-gold);
		font-size: 30rpx;
		font-weight: 800;
	}

	.processing-status {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		padding: 6rpx 14rpx;
		border: 1px solid var(--wd-gold-line);
		border-radius: 999rpx;
		background: var(--wd-gold-soft);
		color: var(--wd-gold);
		font-size: 20rpx;
	}

	.processing-divider {
		height: 1rpx;
		margin: 12rpx 0;
		background: var(--wd-row-line);
	}

	.processing-bank {
		display: flex;
		align-items: center;
		gap: 18rpx;
	}

	.processing-note {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		margin-top: 18rpx;
		color: var(--wd-tx-dim);
		font-size: 20rpx;
		font-weight: 500;
		line-height: 1.4;
	}

	.processing-note-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 20rpx;
		height: 20rpx;
		line-height: 1;
	}

	.processing-actions {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 18rpx;
		margin-top: 24rpx;
	}

	.wd-process-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		height: 82rpx;
		border: 1px solid rgba(120, 171, 207, 0.28);
		border-radius: 20rpx;
		background: rgba(120, 171, 207, 0.10);
		color: var(--wd-gold);
		font-size: 26rpx;
		font-weight: 800;
	}

	.wd-process-btn:active {
		background: rgba(120, 171, 207, 0.16);
	}

	.wd-process-btn.secondary {
		border-color: rgba(255, 255, 255, 0.12);
		background: rgba(255, 255, 255, 0.04);
		color: #A2C9D1;
	}
</style>
