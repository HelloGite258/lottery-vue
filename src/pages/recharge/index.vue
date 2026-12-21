<template>
	<view :class="['rc-page', { 'is-sheet': sheetMode }]">
		<view v-if="!sheetMode" class="rc-bg"></view>

		<!-- 底部弹层模式的小握把（整页模式不渲染） -->
		<view v-if="sheetMode" class="rc-grab">
			<view class="rc-grab-bar"></view>
		</view>

		<!-- 顶部吸顶栏（chongzhi.html .top-bar） -->
		<view class="rc-topbar">
			<view class="rc-nav-left">
				<button class="rc-circle" :aria-label="sheetMode ? $t('common.close') : $t('common.back')" @tap="goBack">
					<svg v-if="sheetMode" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
						<line x1="6" y1="6" x2="18" y2="18"></line>
						<line x1="18" y1="6" x2="6" y2="18"></line>
					</svg>
					<svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
						<polyline points="15 18 9 12 15 6"></polyline>
					</svg>
				</button>
				<view class="rc-head">
					<text class="rc-title">{{ $t('recharge.title') }}</text>
					<text class="rc-sub">{{ $t('recharge.desc') }}</text>
				</view>
			</view>
		</view>

		<scroll-view scroll-y class="rc-scroll" :show-scrollbar="false">
			<view class="rc-body">
				<!-- 余额条 -->
				<view class="rc-card rc-balance">
					<view class="rc-bal-left">
						<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#57D6FF" stroke-width="2" stroke-linecap="round">
							<rect x="2" y="5" width="20" height="14" rx="2"></rect>
							<line x1="2" y1="10" x2="22" y2="10"></line>
						</svg>
						<text class="rc-bal-label">{{ $t('recharge.currentBalance') }}</text>
						<text class="rc-bal-val">{{ balanceText }}</text>
					</view>
					<text class="rc-rec-link" @tap="goRecords">{{ $t('recharge.recordsLink') }}</text>
				</view>

				<!-- 金额卡 -->
				<view class="rc-card rc-amount">
					<view class="rc-card-head">
						<text class="rc-card-title">{{ $t('recharge.amountLabel') }}</text>
						<text v-if="limitTipText" class="rc-limit">{{ limitTipText }}</text>
					</view>

					<view class="rc-well">
						<text class="rc-cur">$</text>
						<input
							class="rc-input"
							type="digit"
							v-model="amountText"
							:maxlength="10"
							placeholder="0"
							placeholder-class="rc-input-ph"
							@input="handleAmountInput"
						/>
						<view v-if="amountText" class="rc-clear" @tap="clearAmount">
							<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
								<line x1="5" y1="5" x2="19" y2="19"></line>
								<line x1="19" y1="5" x2="5" y2="19"></line>
							</svg>
						</view>
					</view>

					<view class="rc-presets">
						<button
							v-for="item in quickAmounts"
							:key="item.key"
							:class="['rc-preset', { active: item.amount === selectedAmount }]"
							@tap="selectAmount(item)"
						>
							<text>{{ formatCurrency(item.amount) }}</text>
							<text v-if="joinActivity && hasQuickReward(item)" class="rc-badge">{{ quickRewardLabel(item) }}</text>
						</button>
					</view>

					<!-- 不参与充值活动（对齐 brazil-f-f Add_money.vue 的 skip_deposit_activity）：
					     默认参与；勾选后金额档位角标和加赠提示整块不显示，提交带 joinDepositCarouse=false -->
					<view :class="['rc-skip', { 'is-on': !joinActivity }]" @tap="toggleJoinActivity">
						<text class="rc-skip-text">{{ $t('recharge.skipActivity') }}</text>
						<view class="rc-skip-box">
							<view v-if="!joinActivity" class="rc-skip-check"></view>
						</view>
					</view>
				</view>

				<!-- 充值渠道 -->
				<view class="rc-sec">
					<view class="rc-sec-head">
						<text class="rc-sec-title">{{ $t('recharge.channelTitle') }}</text>
						<view class="rc-sec-right">
							<text class="rc-instant">{{ $t('recharge.instant') }}</text>
							<button :class="['rc-refresh', { 'is-spinning': channelsLoading }]" @tap="loadChannels">
								<uni-icons type="refreshempty" size="16" color="#7DDDFF"></uni-icons>
							</button>
						</view>
					</view>

					<view v-if="channelsLoading && !depositChannels.length" class="rc-card rc-channel-state">
						<text>{{ $t('recharge.channelLoading') }}</text>
					</view>
					<view v-else-if="!depositChannels.length" class="rc-card rc-channel-state is-empty">
						<text>{{ $t('recharge.channelEmpty') }}</text>
					</view>
					<view v-else class="rc-channels">
						<view
							v-for="(item, index) in depositChannels"
							:key="item.id"
							:class="['rc-card', 'rc-channel', { selected: selectedChannelId === item.id }]"
							@tap="selectChannel(item.id)"
						>
							<view class="rc-ch-ico">
								<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
									<polyline v-if="index % 2 === 1" points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polyline>
									<template v-else>
										<rect x="2" y="5" width="20" height="14" rx="2"></rect>
										<line x1="2" y1="10" x2="22" y2="10"></line>
									</template>
								</svg>
							</view>
							<view class="rc-ch-copy">
								<view class="rc-ch-name">
									<text>{{ item.name }}</text>
									<text v-if="index === 0" class="rc-fast">{{ $t('recharge.recommendTag') }}</text>
								</view>
								<text class="rc-ch-desc">{{ $t('recharge.channelDesc') }}</text>
							</view>
							<view class="rc-radio"></view>
						</view>
					</view>
				</view>

				<!-- 加赠提示：选了「不参与充值活动」时不显示 -->
				<view v-if="joinActivity && selectedReward > 0" class="rc-card rc-bonus-card">
					<view class="rc-gift">
						<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
							<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7"></path>
							<path d="M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7z"></path>
							<path d="M12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"></path>
						</svg>
					</view>
					<view class="rc-bonus-copy">
						<text class="rc-bonus-title">{{ $t('recharge.bonusTitle') }}</text>
						<text class="rc-bonus-desc">{{ bonusText }}</text>
					</view>
				</view>
			</view>
		</scroll-view>

		<!-- 底部提交区 -->
		<view class="rc-dock">
			<button :class="['rc-submit', { disabled: !canSubmit }]" @tap="submitRecharge">
				<text v-if="submitting" class="rc-spinner"></text>
				<text>{{ $t('recharge.submit', { amount: submitAmountText }) }}</text>
			</button>
			<text class="rc-dock-tip">{{ $t('recharge.bottomTip') }}</text>
		</view>

		<!-- 支付弹层 -->
		<view v-if="paymentModalVisible" :class="['rc-pay-mask', { 'is-desktop': isDesktopPc }]">
			<view class="rc-pay">
				<view class="rc-pay-head">
					<view class="rc-pay-copy">
						<text class="rc-pay-title">{{ $t('recharge.paymentTitle') }}</text>
						<text class="rc-pay-sub">{{ $t('recharge.paymentSubtitle') }}</text>
					</view>
					<button class="rc-pay-close" @tap="closePaymentModal">
						<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
							<line x1="6" y1="6" x2="18" y2="18"></line>
							<line x1="18" y1="6" x2="6" y2="18"></line>
						</svg>
					</button>
				</view>

				<!-- 电脑端也走 iframe，只是把弹层从「贴底整屏」换成「居中大窗」（见 .rc-pay-mask.is-desktop）：
				     收银台是整页应用，手机宽度的窄框会让它挤成一列。不要改成「去新标签打开」的提示页 ——
				     用户点了充值就应该在站内看到付款页。 -->
				<view class="rc-pay-frame">
					<!-- 纯 Vite 项目没有 uni 条件编译，#ifdef 只是普通注释；本页曾因 #ifndef 分支同时渲染出
					     全屏 payment-native-tip 盖住 iframe 和底部按钮（看得见点不着），已删除 App 分支 -->
					<iframe
						v-if="paymentUrl"
						class="rc-pay-iframe"
						:src="paymentUrl"
						frameborder="0"
						allow="payment"
						allowpaymentrequest
					></iframe>
				</view>

				<!-- 「在新窗口打开」保留为兜底：个别收银台带 X-Frame-Options 或 Cloudflare 人机校验，
				     在 iframe 里会白屏/被拦，这时用户还有出路；正常情况主按钮就是站内支付 -->
				<view class="rc-pay-actions">
					<button class="rc-pay-btn secondary" @tap="openPaymentExternal">{{ $t('recharge.openExternal') }}</button>
					<button class="rc-pay-btn primary" @tap="finishPayment">{{ $t('recharge.paymentDone') }}</button>
				</view>
			</view>
		</view>

		<!-- 未登录时就地底部弹出登录/注册 sheet（不再用 showModal 提示框，也不跳 /auth 整页） -->
		<AuthSheetHost v-if="!sheetMode" />
	</view>
</template>

<script>
	import { getAuthSession, formatUserBalance, isLoggedIn } from '@/utils/auth-storage.js'
	import { requirePageLogin } from '@/utils/auth-gate.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import AuthSheetHost from '@/components/auth-sheet-host/auth-sheet-host.vue'
	import { consumeRechargePrefillAmount, findEnabledFirstDepositActivity } from '@/utils/activity-detail-context.js'
	import { buildRewardTiers, findRewardTier, isPercentTier, isTierAvailableForUser } from '@/utils/deposit-reward.js'
	import { getGiftList } from '@/api/promotions.js'
	import { getGameBaseSet, setGameBaseSet } from '@/store/app-store.js'
	import { getGameBaseSet as fetchGameBaseSet } from '@/api/game-config.js'
	import { getDepositChannels, submitDepositOrder } from '@/api/wallet-transaction.js'
	import { startRechargeBalanceWatch } from '@/utils/recharge-balance-watcher.js'
	import { navigateBackWithProgress, navigateToWithProgress } from '@/utils/route-progress.js'
	import { isDesktopBrowser, isInIframe } from '@/utils/pc-shell.js'


	export default {
		name: 'RechargePage',
		components: { AuthSheetHost },
		props: {
			// true = 由 recharge-sheet 宿主挂载，以底部弹层形态出现，不占整页
			sheetMode: { type: Boolean, default: false }
		},
		data() {
			return {
				authSession: { token: '', userInfo: null },
				gameBaseSet: getGameBaseSet({}),
				rewardTiers: [],
				amountText: '',
				// true = 参与充值活动（参考项目 joinDepositCarouse 默认 true，每次打开弹层重置）
				joinActivity: true,
				channels: [],
				channelsLoading: false,
				selectedChannelId: '',
				submitting: false,
				paymentUrl: '',
				paymentModalVisible: false,
				// 电脑端收银台不嵌 iframe（见模板注释），改成新标签打开
				isDesktopPc: false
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
			},
			// 加赠提示（选了「不参与充值活动」时整块不显示）
			bonusText() {
				return this.$t('recharge.bonusGift', {
					reward: this.selectedRewardLabel,
					amount: this.formatCurrency(this.receiveAmount)
				})
			}
		},
		mounted() {
			// 就地登录成功后刷新余额与渠道（本页是独立路由，不依赖整页跳转回来重挂载）
			this.offAuthChanged = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => {
				this.authSession = getAuthSession()
				if (isLoggedIn(this.authSession)) {
					this.loadChannels()
				}
			})
			// 未登录进充值页：直接底部弹出登录/注册，而不是等提交时再弹一个「需要登录」提示框
			this.$nextTick(() => {
				requirePageLogin()
			})
		},
		beforeUnmount() {
			if (this.offAuthChanged) this.offAuthChanged()
		},
		created() {
			// 电脑外层的「手机框」里，业务本身跑在一个 56vh 宽的 iframe 中，可用宽度还是手机尺寸，
			// 所以套壳时要按手机版贴底弹层渲染，只有裸浏览器/独立窗口才铺成大窗。
			this.isDesktopPc = isDesktopBrowser() && !isInIframe()
			this.bootRecharge()
		},
		onLoad() {
			// 弹层模式下兼容层仍会把这里当成路由页触发一次，created 已经 boot 过，跳过避免重复消费预填金额
			if (this.sheetMode) return
			this.bootRecharge()
		},
		methods: {
			bootRecharge() {
				this.authSession = getAuthSession()
				// 参考项目：每次打开充值弹层都把「不参与活动」重置回未勾选
				this.joinActivity = true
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
			toggleJoinActivity() {
				this.joinActivity = !this.joinActivity
			},
			clearAmount() {
				this.amountText = ''
			},
			goRecords() {
				// 参考项目 Add_money.vue 顶部的「Registro_de_Depósito」→ Add_money_history.vue，
				// 走 get_order_history(time, type=1)；本项目对应 /order-history（默认就是充值记录）。
				// 原来跳的 /balance-records 是自造页，接口 /user/queryCoinTranscationLog 后端不存在。
				navigateToWithProgress({ url: '/order-history' })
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
				if (!requirePageLogin()) return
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
					money: this.selectedAmount,
					joinDepositCarouse: this.joinActivity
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
				if (this.sheetMode) {
					this.$emit('close')
					return
				}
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

	/*
	 * 充值页：午夜蓝 / 冰蓝主题
	 * 背景 #080B14 + 右上冰蓝光斑；卡片 #1B2C49→#101A2E 磨砂渐变 + 1px 冰蓝描边 + 顶部内高光；
	 * 冰蓝只用在金额、选中态和主按钮上。尺寸统一 px（不随视口膨胀）。
	 * 注意：不设 max-width，PC 端手机框（56vh）里必须铺满，否则两侧留白看似「只有半边」。
	 */
	.rc-page {
		--rc-gold-light: #A6EEFF;
		--rc-gold: #57D6FF;
		--rc-gold-dark: #3F91CC;
		--rc-gold-dim: rgba(87, 214, 255, 0.16);
		--rc-tx: #E8F4FF;
		--rc-gray: #A5BCD8;
		--rc-muted: #7791AE;
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		min-height: 0;
		margin: 0 auto;
		overflow: hidden;
		color: var(--rc-tx);
		background: #080B14;
	}

	.rc-bg {
		/* fixed 而非 absolute：滚动/弹层时背景始终铺满整屏 */
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		background-color: #080B14;
		background-image:
			radial-gradient(circle at 80% 10%, rgba(87, 214, 255, 0.16) 0%, transparent 42%),
			linear-gradient(180deg, #101A2E 0%, #080B14 38%);
	}

	/* ── 顶部栏 ── */
	.rc-topbar {
		position: relative;
		z-index: 5;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		box-sizing: border-box;
		padding: calc(var(--status-bar-height, 0px) + 12px) 16px 12px;
		border-bottom: 1px solid rgba(125, 221, 255, 0.14);
		background: rgba(8, 14, 26, 0.86);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
	}

	.rc-nav-left {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.rc-circle {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 36px;
		height: 36px;
		border: 1px solid rgba(125, 221, 255, 0.14);
		border-radius: 50%;
		background: linear-gradient(180deg, #1B2C49 0%, #101A2E 100%);
		box-shadow: inset 0 1px 0 rgba(166, 238, 255, 0.28);
		color: var(--rc-tx);
	}

	.rc-circle:active {
		background: linear-gradient(180deg, #22385C 0%, #15223A 100%);
	}

	.rc-dot {
		position: absolute;
		top: 6px;
		right: 6px;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: #FF6B6B;
		box-shadow: 0 0 0 2px #101A2E;
	}

	.rc-head {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.rc-title {
		color: var(--rc-tx);
		font-size: 16px;
		font-weight: 700;
		line-height: 1.2;
	}

	.rc-sub {
		color: var(--rc-gray);
		font-size: 11px;
		line-height: 1.25;
	}

	/* ── 滚动区 ── */
	.rc-scroll {
		position: relative;
		z-index: 1;
		flex: 1;
		min-height: 0;
	}

	.rc-body {
		display: flex;
		flex-direction: column;
		gap: 16px;
		box-sizing: border-box;
		padding: 16px 16px 20px;
	}

	/* 统一微立体磨砂卡 */
	.rc-card {
		position: relative;
		box-sizing: border-box;
		overflow: hidden;
		border: 1px solid rgba(125, 221, 255, 0.14);
		background: linear-gradient(180deg, #1B2C49 0%, #101A2E 100%);
		box-shadow:
			inset 0 1px 0 rgba(166, 238, 255, 0.32),
			0 8px 20px rgba(2, 8, 20, 0.52);
	}

	/* ── 余额条 ── */
	.rc-balance {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 11px 14px;
		border-radius: 12px;
	}

	.rc-bal-left {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		font-size: 13px;
		color: var(--rc-gray);
	}

	.rc-bal-label {
		color: var(--rc-gray);
		font-size: 13px;
	}

	.rc-bal-val {
		color: var(--rc-gold-light);
		font-size: 14px;
		font-weight: 700;
	}

	.rc-rec-link {
		flex: none;
		color: var(--rc-gray);
		font-size: 12px;
	}

	/* ── 金额卡 ── */
	.rc-amount {
		padding: 16px;
		border-radius: 16px;
	}

	.rc-card-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		margin-bottom: 12px;
	}

	.rc-card-title {
		color: var(--rc-tx);
		font-size: 13px;
		font-weight: 700;
	}

	.rc-limit {
		color: var(--rc-muted);
		font-size: 11.5px;
	}

	.rc-well {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		margin-bottom: 14px;
		padding: 10px 14px;
		border: 1px solid rgba(125, 221, 255, 0.16);
		border-radius: 12px;
		background: rgba(2, 8, 20, 0.36);
		transition: border-color 0.2s;
	}

	.rc-well:focus-within {
		border-color: rgba(87, 214, 255, 0.7);
	}

	.rc-cur {
		margin-right: 8px;
		color: var(--rc-gold);
		font-size: 26px;
		font-weight: 800;
		line-height: 1;
	}

	.rc-input {
		flex: 1;
		min-width: 0;
		height: 34px;
		padding: 0;
		border: 0;
		background: transparent;
		outline: none;
		color: var(--rc-tx);
		font-size: 30px;
		font-weight: 800;
		letter-spacing: -0.5px;
		line-height: 34px;
	}

	.rc-input-ph {
		color: #6E89A8;
		font-weight: 800;
	}

	.rc-clear {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: rgba(125, 221, 255, 0.16);
		color: var(--rc-gray);
	}

	/* 3×3 快捷金额 */
	.rc-presets {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 9px;
	}

	.rc-preset {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 44px;
		border: 1px solid rgba(125, 221, 255, 0.14);
		border-radius: 11px;
		background: linear-gradient(180deg, #1E3152 0%, #15223A 100%);
		box-shadow: inset 0 1px 0 rgba(125, 221, 255, 0.18);
		color: var(--rc-tx);
		font-size: 14px;
		font-weight: 700;
		transition: all 0.15s;
	}

	.rc-preset.active {
		border-color: rgba(166, 238, 255, 0.6);
		background: linear-gradient(180deg, #8FE6FF 0%, #3F91CC 100%);
		box-shadow:
			inset 0 1px 0 rgba(217, 244, 255, 0.75),
			0 4px 12px rgba(87, 214, 255, 0.34);
		color: #061423;
	}

	.rc-badge {
		position: absolute;
		top: -1px;
		right: -1px;
		padding: 1px 5px;
		border-radius: 0 10px 0 7px;
		background: rgba(87, 214, 255, 0.30);
		color: var(--rc-gold-light);
		font-size: 9.5px;
		font-weight: 800;
		line-height: 1.4;
	}

	.rc-preset.active .rc-badge {
		background: rgba(6, 20, 35, 0.18);
		color: #061423;
	}

	/* ── 不参与充值活动（整行开关，勾选态 = 高亮描边 + 右侧对勾） ── */
	.rc-skip {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		height: 44px;
		margin-top: 12px;
		padding: 0 14px;
		border: 1px solid rgba(125, 221, 255, 0.14);
		border-radius: 11px;
		background: rgba(2, 8, 20, 0.36);
		color: var(--rc-gray);
		font-size: 13px;
		font-weight: 600;
		transition: all 0.15s;
	}

	.rc-skip.is-on {
		border-color: rgba(87, 214, 255, 0.6);
		background: rgba(87, 214, 255, 0.12);
		color: var(--rc-tx);
	}

	.rc-skip-box {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 18px;
		height: 18px;
		border: 1.5px solid var(--rc-muted);
		border-radius: 5px;
	}

	.rc-skip.is-on .rc-skip-box {
		border-color: var(--rc-gold);
		background: linear-gradient(180deg, #8FE6FF 0%, #3F91CC 100%);
	}

	.rc-skip-check {
		width: 9px;
		height: 5px;
		margin-top: -2px;
		border-left: 2px solid #061423;
		border-bottom: 2px solid #061423;
		transform: rotate(-45deg);
	}

	/* ── 渠道 ── */
	.rc-sec-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		margin-bottom: 10px;
	}

	.rc-sec-title {
		color: var(--rc-tx);
		font-size: 13.5px;
		font-weight: 700;
	}

	.rc-sec-right {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.rc-instant {
		color: var(--rc-gray);
		font-size: 11.5px;
	}

	.rc-refresh {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 26px;
		height: 26px;
		border-radius: 50%;
	}

	.rc-refresh.is-spinning {
		animation: rcSpin 0.9s linear infinite;
	}

	@keyframes rcSpin {
		to {
			transform: rotate(360deg);
		}
	}

	.rc-channels {
		display: flex;
		flex-direction: column;
		gap: 9px;
	}

	.rc-channel {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 13px 14px;
		border-radius: 14px;
		transition: border-color 0.2s;
	}

	.rc-channel.selected {
		border-color: rgba(87, 214, 255, 0.6);
	}

	.rc-ch-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 40px;
		height: 40px;
		border: 1px solid rgba(87, 214, 255, 0.34);
		border-radius: 11px;
		background: rgba(2, 8, 20, 0.32);
		color: var(--rc-gold);
	}

	.rc-ch-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 2px;
	}

	.rc-ch-name {
		display: flex;
		align-items: center;
		gap: 6px;
		color: var(--rc-tx);
		font-size: 14px;
		font-weight: 700;
	}

	.rc-fast {
		padding: 1px 6px;
		border-radius: 4px;
		background: var(--rc-gold-dim);
		color: var(--rc-gold-light);
		font-size: 10px;
		font-weight: 700;
	}

	.rc-ch-desc {
		color: var(--rc-gray);
		font-size: 11.5px;
	}

	.rc-radio {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 18px;
		height: 18px;
		border: 1.5px solid var(--rc-muted);
		border-radius: 50%;
	}

	.rc-channel.selected .rc-radio {
		border-color: var(--rc-gold);
	}

	.rc-channel.selected .rc-radio::after {
		content: "";
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--rc-gold-light);
	}

	.rc-channel-state {
		padding: 14px;
		border-radius: 14px;
		color: var(--rc-gray);
		font-size: 12.5px;
		text-align: center;
	}

	/* ── 加赠提示 ── */
	.rc-bonus-card {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 13px 14px;
		border-radius: 14px;
	}

	.rc-gift {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 36px;
		height: 36px;
		border: 1px solid rgba(87, 214, 255, 0.30);
		border-radius: 10px;
		background: rgba(87, 214, 255, 0.18);
		color: var(--rc-gold-light);
	}

	.rc-bonus-copy {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 2px;
	}

	.rc-bonus-title {
		color: var(--rc-gold-light);
		font-size: 13.5px;
		font-weight: 700;
	}

	.rc-bonus-desc {
		color: var(--rc-gray);
		font-size: 11.5px;
		line-height: 1.35;
	}

	/* ── 底部提交 ── */
	.rc-dock {
		position: relative;
		z-index: 5;
		flex-shrink: 0;
		box-sizing: border-box;
		padding: 12px 16px calc(16px + env(safe-area-inset-bottom));
		border-top: 1px solid rgba(125, 221, 255, 0.16);
		background: rgba(8, 14, 26, 0.92);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
	}

	.rc-submit {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
		height: 46px;
		border: 1px solid rgba(166, 238, 255, 0.55);
		border-radius: 12px;
		background: linear-gradient(180deg, #8FE6FF 0%, #3F91CC 100%);
		box-shadow:
			inset 0 1px 0 rgba(217, 244, 255, 0.7),
			0 6px 16px rgba(2, 8, 20, 0.45);
		color: #061423;
		font-size: 15px;
		font-weight: 800;
	}

	.rc-submit:active {
		transform: scale(0.985);
	}

	.rc-submit.disabled {
		opacity: 0.5;
		transform: none;
	}

	.rc-spinner {
		width: 14px;
		height: 14px;
		border: 2px solid rgba(6, 20, 35, 0.25);
		border-top-color: #061423;
		border-radius: 50%;
		animation: rcSpin 0.7s linear infinite;
	}

	.rc-dock-tip {
		display: block;
		margin-top: 8px;
		color: var(--rc-gray);
		font-size: 11px;
		text-align: center;
	}

	/* ── 支付弹层 ── */
	.rc-pay-mask {
		position: fixed;
		inset: 0;
		z-index: 80;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		background: rgba(2, 8, 20, 0.72);
	}

	.rc-pay {
		display: flex;
		width: 100%;
		/* 贴底支付弹层不限宽，PC 手机框内铺满整屏 */
		max-width: 100%;
		height: 86vh;
		max-height: 86vh;
		flex-direction: column;
		overflow: hidden;
		border-top: 1px solid rgba(125, 221, 255, 0.16);
		border-radius: 18px 18px 0 0;
		background: #101A2E;
		box-shadow: 0 -20px 50px rgba(2, 8, 20, 0.55);
	}

	.rc-pay-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-shrink: 0;
		padding: 14px 16px;
		border-bottom: 1px solid rgba(125, 221, 255, 0.14);
	}

	.rc-pay-copy {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 2px;
	}

	.rc-pay-title {
		color: var(--rc-tx);
		font-size: 15px;
		font-weight: 700;
	}

	.rc-pay-sub {
		color: var(--rc-gray);
		font-size: 11.5px;
	}

	.rc-pay-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: rgba(125, 221, 255, 0.16);
		color: var(--rc-tx);
	}

	.rc-pay-frame {
		position: relative;
		flex: 1;
		min-height: 0;
		background: #fff;
	}

	.rc-pay-iframe {
		display: block;
		width: 100%;
		height: 100%;
		background: #fff;
	}

	.rc-pay-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		flex-shrink: 0;
		padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
		border-top: 1px solid rgba(125, 221, 255, 0.14);
		background: #101A2E;
	}

	/* 电脑端：把「贴底整屏」换成「居中大窗」。收银台（starpago / global-payment）都是整页应用，
	   手机宽度的窄框会让它挤成一列；给到 ~1040px 宽、88vh 高，让它按自己的布局渲染。 */
	.rc-pay-mask.is-desktop {
		align-items: center;
		box-sizing: border-box;
		padding: 24px;
	}

	.rc-pay-mask.is-desktop .rc-pay {
		width: min(1040px, calc(100vw - 48px));
		height: min(880px, calc(100vh - 48px));
		max-width: 1040px;
		max-height: calc(100vh - 48px);
		border: 1px solid rgba(125, 221, 255, 0.16);
		border-radius: 16px;
		box-shadow: 0 28px 70px rgba(2, 8, 20, 0.6);
	}

	/* 大窗里两个按钮别各拉半个屏宽：靠右排列，给固定最小宽度 */
	.rc-pay-mask.is-desktop .rc-pay-actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		padding: 12px 16px;
	}

	.rc-pay-mask.is-desktop .rc-pay-btn {
		flex: none;
		min-width: 156px;
		padding: 0 20px;
	}

	.rc-pay-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 44px;
		border-radius: 11px;
		font-size: 13.5px;
		font-weight: 700;
	}

	.rc-pay-btn.secondary {
		border: 1px solid rgba(166, 238, 255, 0.32);
		color: rgba(216, 233, 255, 0.9);
	}

	.rc-pay-btn.primary {
		border: 1px solid rgba(166, 238, 255, 0.55);
		background: linear-gradient(180deg, #8FE6FF 0%, #3F91CC 100%);
		color: #061423;
	}

	/* ── 底部弹层模式（首页 / 我的 / 游戏内就地弹出，不跳整页） ── */

	.rc-page.is-sheet {
		/* 高度由内容决定，最高 88vh；超出后由 .rc-scroll 内部滚动 */
		height: auto;
		max-height: 88vh;
		border-radius: 22px 22px 0 0;
		background: #0B1425;
		background-image:
			radial-gradient(circle at 80% 0%, rgba(87, 214, 255, 0.14) 0%, transparent 46%),
			linear-gradient(180deg, #152644 0%, #0B1425 30%);
	}

	.rc-grab {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		padding: 8px 0 2px;
	}

	.rc-grab-bar {
		width: 38px;
		height: 4px;
		border-radius: 2px;
		background: rgba(166, 238, 255, 0.38);
	}

	.rc-page.is-sheet .rc-topbar {
		/* 弹层里不再需要状态栏留白，去掉吸顶磨砂，改成面板内的普通标题栏 */
		padding: 8px 16px 12px;
		border-bottom: 1px solid rgba(125, 221, 255, 0.12);
		background: transparent;
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
	}

	/* 内容滚到标题栏下方时用一层渐变收口，避免卡片被硬切一刀 */
	.rc-page.is-sheet .rc-topbar::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -14px;
		height: 14px;
		background: linear-gradient(180deg, rgba(21, 38, 68, 0.96) 0%, rgba(21, 38, 68, 0) 100%);
		pointer-events: none;
	}

	.rc-page.is-sheet .rc-scroll {
		/* basis auto 才能让面板跟着内容长高，超过 88vh 再收缩滚动 */
		flex: 1 1 auto;
	}

	.rc-page.is-sheet .rc-body {
		padding: 14px 16px 18px;
	}

	.rc-page.is-sheet .rc-dock {
		background: rgba(11, 20, 37, 0.94);
	}

</style>
