<template>
	<!--
		红包雨全局宿主：挂在 Main.vue（所有路由的容器）上常驻，负责「什么时候该下雨」的调度。
		玩家登录态 + 当前在该场次时间段内 + 不在老虎机/充值等页面 → 自动降红包雨。

		弹窗与动画本身在 money-rain.vue，这里只做调度和接口调用：
		   GET  /redMoney/queryRedMoney     → 场次信息
		   POST /redMoney/getRedMoneyReward → 领取本场随机金额（一场只发一次）
	-->
	<MoneyRain
		:visible="visible"
		:inactive="!active"
		:amount="amountText"
		:amount-note="amountNote"
		:action="actionText"
		:total="total"
		:duration="rainDuration"
		:claiming="claiming"
		:claimed="claimed"
		:claimed-amount="claimedAmount"
		@close="close"
		@action="handleAction"
		@grab="handleGrab"
		@grabbed="handleGrabbed"
		@over="handleOver"
	/>
</template>

<script>
	import MoneyRain from '@/components/money-rain/money-rain.vue'
	import { getRedMoneyReward, queryRedMoney } from '@/api/red-money.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import {
		clearAutoShownThisPeriod,
		formatCountdown,
		formatRainMoney,
		hasAutoShownThisPeriod,
		hasMoneyRainPreviewParam,
		isMoneyRainBlocked,
		markPeriodAutoShown,
		normalizeRedMoneyInfo,
		normalizeRedMoneyReward,
		onMoneyRainBlockChange,
		onMoneyRainOpenRequest
	} from '@/utils/money-rain.js'

	// 轮询间隔：有可参与场次时勤一点，没有场次/本场已领时放慢，别白刷接口
	const POLL_ACTIVE = 20000
	const POLL_IDLE = 60000

	export default {
		name: 'MoneyRainHost',
		components: { MoneyRain },
		data() {
			return {
				visible: false,
				info: null,
				remainSeconds: 0,
				countdownTimer: null,
				pollTimer: null,
				// 本场总额（第一下点钞票时调接口拿到，null = 还没领）
				total: null,
				// 已抢到（组件逐笔揭示后回传的累计）
				grabbed: 0,
				claiming: false,
				claimed: false,
				claimedAmount: '',
				// 本次弹窗是自动弹的（用于「进游戏页被强制收起」时撤销本场已弹标记）
				autoOpened: false,
				_offOpenRequest: null,
				_offAuthChanged: null,
				_offAuthExpired: null,
				_offBlockChanged: null
			}
		},
		computed: {
			// 可参与场次：接口命中 timeList 时段且本场还有剩余秒数
			active() {
				const info = this.info
				return !!(info && info.active && this.remainSeconds > 0)
			},
			// 金额区：未开抢显示本场倒计时；开抢后显示已抢累计；已领显示实际到账金额（组件用 claimedAmount）
			amountText() {
				if (this.claimed) return ''
				if (!this.active) return '--:--'
				if (this.total !== null) return formatRainMoney(this.grabbed)
				return formatCountdown(this.remainSeconds)
			},
			amountNote() {
				const period = this.info && this.info.period
				if (!period) return this.$t('home.moneyRain.notStartedNote')
				if (!this.active) return this.$t('home.moneyRain.endedNote')
				if (this.total !== null) {
					return this.$t('home.moneyRain.remainLeft', {
						time: formatCountdown(this.remainSeconds)
					})
				}
				return this.$t('home.moneyRain.periodRange', {
					start: period.startTime,
					end: period.endTime
				})
			},
			// 本场可抢时长：默认 30 秒，场次剩余不足就按剩余时间缩短
			rainDuration() {
				const left = Math.floor(Number(this.remainSeconds) || 0)
				if (left <= 0) return 30
				return Math.min(30, Math.max(10, left))
			},
			// 按钮：还没开抢 = 立即抢红包；已开抢 = 收下累计金额
			actionText() {
				if (this.total === null || this.claimed) return ''
				return this.$t('home.moneyRain.takeAll', {
					amount: formatRainMoney(this.total)
				})
			}
		},
		watch: {
			// 进入/离开游戏链接页后立即补一次检查，不用等下一轮轮询
			'$route.path'(to, from) {
				if (this.visible && isMoneyRainBlocked(to)) {
					this.closeByBlocked()
					return
				}
				if (isMoneyRainBlocked(to)) return
				if (isMoneyRainBlocked(from)) this.scheduleCheck(600)
			}
		},
		mounted() {
			this._offOpenRequest = onMoneyRainOpenRequest(() => this.open())
			this._offAuthChanged = onAppEvent(APP_EVENTS.AUTH_CHANGED, (payload) => {
				if (payload && payload.isLogin) {
					this.scheduleCheck(1200)
					return
				}
				this.stopScheduler()
				this.forceClose()
			})
			this._offAuthExpired = onAppEvent(APP_EVENTS.AUTH_EXPIRED, () => {
				this.stopScheduler()
				this.forceClose()
			})
			// 支付链接弹层打开/关闭：打开时收起弹层并暂停调度，关掉后再补查
			this._offBlockChanged = onMoneyRainBlockChange((blocked) => {
				if (blocked) {
					if (this.visible) this.closeByBlocked()
					else this.stopScheduler()
					return
				}
				this.scheduleCheck(600)
			})

			// ?moneyRain=1：联调预览，不看场次也不看是否已领
			if (hasMoneyRainPreviewParam()) {
				this.open()
				return
			}
			this.scheduleCheck(1500)
		},
		beforeUnmount() {
			this.stopScheduler()
			this.stopCountdown()
			if (this._offOpenRequest) this._offOpenRequest()
			if (this._offAuthChanged) this._offAuthChanged()
			if (this._offAuthExpired) this._offAuthExpired()
			if (this._offBlockChanged) this._offBlockChanged()
		},
		methods: {
			currentPath() {
				return (this.$route && this.$route.path) || ''
			},
			// ------------------------------------------------------------------
			// 调度：登录态 + 不在黑名单页面 + 当前没有弹层 → 查场次
			// ------------------------------------------------------------------
			canAutoCheck() {
				if (this.visible) return false
				if (!isLoggedIn(getAuthSession())) return false
				if (isMoneyRainBlocked(this.currentPath())) return false
				if (typeof document !== 'undefined' && document.hidden) return false
				return true
			},
			scheduleCheck(delay) {
				this.stopScheduler()
				const wait = typeof delay === 'number' ? delay : this.nextInterval()
				this.pollTimer = setTimeout(() => {
					this.pollTimer = null
					this.checkOnce()
				}, wait)
			},
			nextInterval() {
				const period = this.info && this.info.period
				if (!period) return POLL_IDLE
				if (period.claimed) return POLL_IDLE
				return POLL_ACTIVE
			},
			stopScheduler() {
				if (this.pollTimer) {
					clearTimeout(this.pollTimer)
					this.pollTimer = null
				}
			},
			checkOnce() {
				if (!this.canAutoCheck()) {
					this.scheduleCheck()
					return
				}
				queryRedMoney()
					.then((data) => {
						const info = normalizeRedMoneyInfo(data)
						this.info = info
						this.scheduleCheck()
						if (this.shouldAutoOpen(info)) this.show(info, true)
					})
					.catch(() => {
						this.scheduleCheck(POLL_IDLE)
					})
			},
			shouldAutoOpen(info) {
				const period = info && info.period
				if (!info || !info.active || !period) return false
				if (period.claimed) return false
				if (period.remainSeconds <= 0) return false
				// 本场已经自动弹过（玩家关掉了），不再打扰；活动卡手动入口不受此限制
				if (hasAutoShownThisPeriod(period)) return false
				return true
			},
			// ------------------------------------------------------------------
			// 弹窗状态
			// ------------------------------------------------------------------
			resetState(info) {
				this.info = info
				this.claimed = !!(info && info.period && info.period.claimed)
				this.claimedAmount = ''
				this.total = null
				this.grabbed = 0
				this.claiming = false
				this.remainSeconds = info && info.period ? info.period.remainSeconds : 0
			},
			show(info, auto) {
				if (this.visible) return
				this.resetState(info)
				this.autoOpened = !!auto
				this.visible = true
				this.startCountdown()
				if (auto && info && info.period) markPeriodAutoShown(info.period)
			},
			// 手动入口（活动卡点击 / ?moneyRain=1）：不看黑名单、不看本场是否弹过
			open() {
				if (this.visible) return
				this.resetState(null)
				queryRedMoney()
					.then((data) => {
						const info = normalizeRedMoneyInfo(data)
						this.show(info, false)
					})
					.catch((error) => {
						this.info = null
						this.remainSeconds = 0
						uni.showToast({
							title: (error && error.message) || this.$t('serviceError.REQUEST_FAILED'),
							icon: 'none'
						})
					})
			},
			close() {
				this.visible = false
				this.autoOpened = false
				this.stopCountdown()
				// 关掉后继续按剩余时间/下一场轮询（本场已被标记，不会重复弹）
				this.scheduleCheck()
			},
			forceClose() {
				this.visible = false
				this.autoOpened = false
				this.stopCountdown()
			},
			// 自动弹着的时候玩家进了老虎机/充值页：收起并撤销「本场已弹」标记，回来还能再弹
			closeByBlocked() {
				const wasAuto = this.autoOpened
				const period = this.info && this.info.period
				this.forceClose()
				if (wasAuto && period && !this.claimed) clearAutoShownThisPeriod(period)
				this.scheduleCheck()
			},
			// 本场倒计时：后端只给查询那一刻的 remainSeconds，之后本地走秒，归零即视为本场结束
			startCountdown() {
				this.stopCountdown()
				if (!this.active) return
				this.countdownTimer = setInterval(() => {
					this.remainSeconds = Math.max(0, this.remainSeconds - 1)
					if (this.remainSeconds <= 0) {
						this.stopCountdown()
						this.scheduleCheck(1000)
					}
				}, 1000)
			},
			stopCountdown() {
				if (this.countdownTimer) {
					clearInterval(this.countdownTimer)
					this.countdownTimer = null
				}
			},
			// ------------------------------------------------------------------
			// 抢 & 领取
			// ------------------------------------------------------------------
			// 第一下点钞票：去领本场额度
			handleGrab() {
				if (this.claiming) return
				if (this.total !== null) return
				if (!this.active) return
				this.requestReward()
			},
			// 面板按钮：没开抢就发起领取；已开抢就是「收下」
			handleAction() {
				if (this.claiming || this.claimed) return
				if (!this.active) return
				if (this.total === null) {
					this.requestReward()
					return
				}
				this.settle()
			},
			// 组件逐笔揭示金额后回传累计
			handleGrabbed(payload) {
				if (!payload) return
				this.grabbed = Number(payload.grabbed) || 0
			},
			// 时间到抢完：组件自己弹结算面板，这里只同步累计金额
			handleOver(payload) {
				if (!payload) return
				this.grabbed = Number(payload.grabbed) || 0
			},
			// 领取本场额度：后端一次随机 min~max 并直接入账，前端把这笔额度拆成一笔笔给用户点
			requestReward() {
				this.claiming = true
				getRedMoneyReward()
					.then((res) => {
						const reward = normalizeRedMoneyReward(res)
						if (!reward.amount) {
							uni.showToast({
								title: this.$t('home.moneyRain.claimEmpty'),
								icon: 'none'
							})
							return
						}
						this.total = reward.amount
						this.grabbed = 0
						refreshGlobalUserInfo().catch(() => {})
					})
					.catch((error) => {
						// 1004 = 本场已领过（多端/重复点击），直接同步成已领取态
						if (String(error && error.code) === '1004') {
							this.claimed = true
							if (this.info && this.info.period) this.info.period.claimed = true
						}
						uni.showToast({
							title: (error && error.message) || this.$t('serviceError.REQUEST_FAILED'),
							icon: 'none'
						})
					})
					.finally(() => {
						this.claiming = false
					})
			},
			// 结算：显示本场共抢到多少（金额以接口真实到账为准）
			settle() {
				if (this.claimed || this.total === null) return
				this.claimed = true
				this.claimedAmount = formatRainMoney(this.total)
				if (this.info && this.info.period) this.info.period.claimed = true
				uni.showToast({
					title: this.$t('home.moneyRain.claimSuccess'),
					icon: 'none'
				})
				refreshGlobalUserInfo().catch(() => {})
			}
		}
	}
</script>
