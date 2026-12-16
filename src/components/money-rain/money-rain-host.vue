<template>
	<!--
		红包雨全局宿主：挂在 Main.vue（所有路由的容器）上常驻，负责「什么时候该下雨」的调度。
		玩家登录态 + 当前在该场次时间段内 + 不在老虎机/充值等页面 → 自动降红包雨。

		弹窗与动画本身在 money-rain.vue，这里只做调度和接口调用：
		   GET  /redMoney/queryRedMoney → 场次信息
		   POST /redMoney/open          → 本场开抢：服务端把本场金额拆成多包（先不入账），返回每包金额
		   POST /redMoney/grab          → 点中一包：只给这一包入账（同一包重复调返回已领金额）
		   POST /redMoney/close         → 雨结束 / 关页面：没点到的包作废，不入账
	-->
	<MoneyRain
		:visible="visible"
		:inactive="!active"
		:amount="amountText"
		:amount-note="amountNote"
		:packets="packets"
		:grab-packet="grabPacket"
		:duration="rainDuration"
		:claiming="claiming"
		:claimed="claimed"
		:claimed-amount="claimedAmount"
		@close="close"
		@action="handleAction"
		@grabbed="handleGrabbed"
		@over="handleOver"
	/>
</template>

<script>
	import MoneyRain from '@/components/money-rain/money-rain.vue'
	import {
		closeRedMoney,
		closeRedMoneyOnUnload,
		grabRedMoney,
		openRedMoney,
		queryRedMoney
	} from '@/api/red-money.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import {
		clearAutoShownThisPeriod,
		consumeMoneyRainOpenPending,
		formatCountdown,
		formatRainMoney,
		hasAutoShownThisPeriod,
		hasMoneyRainPreviewParam,
		isMoneyRainBlocked,
		markPeriodAutoShown,
		normalizeRedMoneyGrab,
		normalizeRedMoneyInfo,
		normalizeRedMoneySession,
		onMoneyRainBlockChange,
		onMoneyRainOpenRequest
	} from '@/utils/money-rain.js'

	// 轮询间隔：有可参与场次、且本场还没结论时勤一点（20 秒）
	const POLL_ACTIVE = 20000
	// 今天已经没有下一场了：慢查，只为跨天/运营改配置时能发现
	const POLL_IDLE = 180000
	// 已知下一场开始时刻（nextPeriod）/ 本场已有结论时，睡到指定时刻再查。
	// 上限 30 分钟兜底：万一运营临时改场次（提前开始、加场、改时段），最多 30 分钟内也能发现
	const POLL_MAX_SLEEP = 1800 * 1000
	// 抖动：把同一时刻醒来的客户端摊开，避免场次开始瞬间几千人同时打接口
	const POLL_JITTER = 3000

	export default {
		name: 'MoneyRainHost',
		components: { MoneyRain },
		data() {
			return {
				visible: false,
				info: null,
				remainSeconds: 0,
				// 本场结束时刻（查询那一刻 + remainSeconds）。用它算剩余时间，
				// 不依赖本地倒计时是否在跑（弹窗关掉后倒计时会停）
				periodEndAt: 0,
				// 下一场开始时刻（查询那一刻 + nextPeriod.remainSeconds，接口没给下一场则为 0）
				nextStartAt: 0,
				countdownTimer: null,
				pollTimer: null,
				// 本场服务端拆好的包（open 返回，先不入账；null 状态用空数组表示「还没开抢」）
				packets: [],
				opened: false,
				sessionOver: false,
				// 已抢到（组件逐包入账后回传的累计）
				grabbed: 0,
				claiming: false,
				claimed: false,
				claimedAmount: '',
				// 本次弹窗是自动弹的（用于「进游戏页被强制收起」时撤销本场已弹标记）
				autoOpened: false,
				// close 只发一次（雨结束 / 关页面 / 组件卸载都可能触发）
				closeSent: false,
				_offOpenRequest: null,
				_offAuthChanged: null,
				_offAuthExpired: null,
				_offBlockChanged: null,
				_onVisibility: null,
				_onUnload: null,
				_balanceTimer: null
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
				if (this.claimed) return this.claimedAmount || '—'
				if (!this.active) return '--:--'
				if (this.opened) return formatRainMoney(this.grabbed)
				return formatCountdown(this.remainSeconds)
			},
			amountNote() {
				const period = this.info && this.info.period
				if (!period) {
					// 接口给了下一场时间就不说「请留意场次时间」这种空话，直接告诉他几点开始
					const next = this.info && this.info.nextPeriod
					if (next && next.startTime) {
						return this.$t('home.moneyRain.nextPeriodNote', {
							start: next.startTime,
							end: next.endTime
						})
					}
					return this.$t('home.moneyRain.notStartedNote')
				}
				if (!this.active) return this.$t('home.moneyRain.endedNote')
				if (this.opened) {
					return this.$t('home.moneyRain.remainLeft', {
						time: formatCountdown(this.remainSeconds)
					})
				}
				return this.$t('home.moneyRain.periodRange', {
					start: period.startTime,
					end: period.endTime
				})
			},
			// 本场可抢时长：默认 15 秒，场次剩余不足就按剩余时间缩短
			// 下限放到 6 秒：场次只剩 8 秒时若还硬保 10 秒，结算会拖过场次结束时间
			rainDuration() {
				const left = Math.floor(Number(this.remainSeconds) || 0)
				if (left <= 0) return 15
				return Math.max(6, Math.min(15, left))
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
				// 从活动详情页点「Entrar ahora」回来：宿主在 Main 上是常驻的，
				// 不会因为换路由重新 mounted，所以挂载时那次消费赶不上这次点击，
				// 靠路由落定这一下把 storage 里的意图取出来。
				if (consumeMoneyRainOpenPending()) this.open()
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

			// 玩家直接关页面 / 切走浏览器：本场剩余包必须作废（close）。
			// 用 pagehide + beforeunload 双保险，且走 keepalive fetch，卸载途中也能发出去
			if (typeof window !== 'undefined') {
				this._onUnload = () => {
					if (!this.opened || this.closeSent) return
					this.closeSent = true
					closeRedMoneyOnUnload()
				}
				window.addEventListener('pagehide', this._onUnload)
				window.addEventListener('beforeunload', this._onUnload)
			}

			// ?moneyRain=1：联调预览，不看场次也不看是否已领
			if (hasMoneyRainPreviewParam()) {
				this.open()
				return
			}
			// 从活动详情页点「Entrar ahora」回来：那一页发的事件宿主还没挂载、收不到，
			// 意图存在 storage 里，这里补开一次（open 自己会查场次，过期就按"已结束"展示）
			if (consumeMoneyRainOpenPending()) {
				this.open()
			}
			// 从后台切回前台：立刻补查一次（后台期间定时器可能被浏览器冻结/延迟）
			if (typeof document !== 'undefined') {
				this._onVisibility = () => {
					if (document.hidden || this.visible) return
					this.scheduleCheck(1200)
				}
				document.addEventListener('visibilitychange', this._onVisibility)
			}
			this.scheduleCheck(1500)
		},
		beforeUnmount() {
			this.stopScheduler()
			this.stopCountdown()
			// 宿主被卸载（退出应用壳/热更新）时同样要把本场剩余包作废
			this.finishSession()
			if (this._balanceTimer) {
				clearTimeout(this._balanceTimer)
				this._balanceTimer = null
			}
			if (this._onUnload && typeof window !== 'undefined') {
				window.removeEventListener('pagehide', this._onUnload)
				window.removeEventListener('beforeunload', this._onUnload)
			}
			if (this._onVisibility && typeof document !== 'undefined') {
				document.removeEventListener('visibilitychange', this._onVisibility)
			}
			if (this._offOpenRequest) this._offOpenRequest()
			if (this._offAuthChanged) this._offAuthChanged()
			if (this._offAuthExpired) this._offAuthExpired()
			if (this._offBlockChanged) this._offBlockChanged()
		},
		methods: {
			currentPath() {
				return (this.$route && this.$route.path) || ''
			},
			// userType=3 为博主：不参与红包雨（不自动弹、手动入口也不开抢）
			isBlogger() {
				const session = getAuthSession()
				return Number(session && session.userInfo && session.userInfo.userType) === 3
			},
			// ------------------------------------------------------------------
			// 调度：登录态 + 不在黑名单页面 + 当前没有弹层 → 查场次
			// ------------------------------------------------------------------
			canAutoCheck() {
				if (this.visible) return false
				if (this.isBlogger()) return false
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
			// 本场还剩多少毫秒（用查询时刻记下的结束时间算，弹窗关掉后也准）
			periodLeftMs() {
				if (!this.periodEndAt) return 0
				return Math.max(0, this.periodEndAt - Date.now())
			},
			// 下一场还有多少毫秒开始（接口没给 nextPeriod 则为 0）
			nextStartMs() {
				if (!this.nextStartAt) return 0
				return Math.max(0, this.nextStartAt - Date.now())
			},
			// 加 0~3 秒随机抖动，避免所有客户端在同一秒醒来
			withJitter(ms) {
				return ms + Math.round(Math.random() * POLL_JITTER)
			},
			// 睡到「再过 ms 毫秒」再查（下限 3 秒防打转，上限 30 分钟兜底改配置）
			sleepFor(ms) {
				const wait = Math.min(Math.max(Math.round(ms), 3000), POLL_MAX_SLEEP)
				return this.withJitter(wait)
			},
			nextInterval() {
				const period = this.info && this.info.period
				// 1) 本场进行中，但已经有结论（已领取 / 已自动弹过——玩家关掉了）：
				//    本场剩余时间内绝不会再弹，直接睡到本场结束
				if (period && this.periodLeftMs() > 0) {
					if (period.claimed || hasAutoShownThisPeriod(period)) {
						return this.sleepFor(this.periodLeftMs() + 3000)
					}
					return this.withJitter(POLL_ACTIVE)
				}
				// 2) 当前不在场次内：接口给了下一场开始时刻，就睡到那时再查
				//    （之前只能 60 秒盲查，一场间隔几小时等于白刷几百次）
				const nextLeft = this.nextStartMs()
				if (nextLeft > 0) return this.sleepFor(nextLeft + 1000)
				// 3) 今天没有下一场了：慢查，等跨天或运营改配置
				if (!period) return this.withJitter(POLL_IDLE)
				// 4) 本场已到点但接口还没切场次：勤查一下等新场次
				return this.withJitter(POLL_ACTIVE)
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
						this.syncPeriodClock(info)
						this.scheduleCheck()
						if (this.shouldAutoOpen(info)) this.show(info, true)
					})
					.catch(() => {
						this.scheduleCheck(POLL_IDLE)
					})
			},
			// 记下本场结束时刻 / 下一场开始时刻（下一次调度靠它们算「睡多久」）；
			// 弹窗没开时顺便把剩余秒数刷成后端最新值（弹窗开着由本地倒计时接管，别往回跳）
			syncPeriodClock(info) {
				const period = info && info.period
				const next = info && info.nextPeriod
				const left = period ? Math.max(0, Number(period.remainSeconds) || 0) : 0
				const nextLeft = next ? Math.max(0, Number(next.remainSeconds) || 0) : 0
				this.periodEndAt = left > 0 ? Date.now() + left * 1000 : 0
				this.nextStartAt = nextLeft > 0 ? Date.now() + nextLeft * 1000 : 0
				if (!this.visible) this.remainSeconds = left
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
				// claimedAmount 不清：接口不返回已领金额，留着才能让「已领取」态继续显示本场到账数额
				this.packets = []
				this.opened = false
				this.sessionOver = false
				this.closeSent = false
				this.grabbed = 0
				this.claiming = false
				this.syncPeriodClock(info)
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
				if (this.isBlogger()) return
				this.resetState(null)
				queryRedMoney()
					.then((data) => {
						const info = normalizeRedMoneyInfo(data)
						this.show(info, false)
					})
					.catch((error) => {
						this.info = null
						this.remainSeconds = 0
						this.periodEndAt = 0
						this.nextStartAt = 0
						uni.showToast({
							title: (error && error.message) || this.$t('serviceError.REQUEST_FAILED'),
							icon: 'none'
						})
					})
			},
			close() {
				// 关掉面板 = 本场结束：没点到的包调 close 作废，已抢到的各包早已入账
				if (this.opened) this.claimed = true
				this.finishSession()
				this.visible = false
				this.autoOpened = false
				this.stopCountdown()
				// 关掉后继续按剩余时间/下一场轮询（本场已被标记，不会重复弹）
				this.scheduleCheck()
			},
			forceClose() {
				this.finishSession()
				this.visible = false
				this.autoOpened = false
				this.stopCountdown()
			},
			// 自动弹着的时候玩家进了老虎机/充值页：收起并撤销「本场已弹」标记，回来还能再弹
			closeByBlocked() {
				const wasAuto = this.autoOpened
				const period = this.info && this.info.period
				// 本场已经 open 过（包已发、可能已经入账）就不再撤销标记：
				// 否则本场会再次弹出，而服务端那批包已经被 close 作废了
				const untouched = !this.opened && !this.claimed
				this.forceClose()
				if (wasAuto && period && untouched) clearAutoShownThisPeriod(period)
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
			// 本场流程：open 拆包 → 逐包 grab 入账 → close 作废剩余
			// ------------------------------------------------------------------
			// 面板按钮：待开抢 = 调 open 拿本场的包；结算面板 = 确认收下
			handleAction() {
				if (this.claiming || this.claimed) return
				// 结算面板（本场已 close 过）：只是收下面板
				if (this.sessionOver) {
					this.close()
					return
				}
				if (!this.active) return
				this.openSession()
			},
			// open：服务端按配置把本场金额拆成多包，先不入账，返回每包金额
			openSession() {
				if (this.claiming || this.opened || this.claimed) return
				if (this.isBlogger()) return
				if (!this.active) return
				this.claiming = true
				openRedMoney()
					.then((res) => {
						const session = normalizeRedMoneySession(res)
						// 服务端没给包：本场已经参与过/已抢完，按「已领取」收尾，避免反复 open
						if (!session.packets.length) {
							uni.showToast({
								title: this.$t('home.moneyRain.claimEmpty'),
								icon: 'none'
							})
							this.claimed = true
							if (this.info && this.info.period) this.info.period.claimed = true
							return
						}
						this.opened = true
						this.sessionOver = false
						this.closeSent = false
						this.grabbed = 0
						this.claimedAmount = ''
						// 交给组件：包到手后它自己开始下雨
						this.packets = session.packets
					})
					.catch((error) => {
						uni.showToast({
							title: (error && error.message) || this.$t('serviceError.REQUEST_FAILED'),
							icon: 'none'
						})
					})
					.finally(() => {
						this.claiming = false
					})
			},
			// 点中一包：只给这一包入账；同一包重复调由服务端返回已领金额，不会重复加钱
			grabPacket(packetId) {
				if (packetId === null || packetId === undefined || packetId === '') {
					return Promise.reject(new Error('missing packet id'))
				}
				return grabRedMoney(packetId).then((res) => {
					const result = normalizeRedMoneyGrab(res)
					if (result.amount > 0) this.refreshBalanceSoon()
					return result
				})
			},
			// 组件逐包入账后回传累计
			handleGrabbed(payload) {
				if (!payload) return
				this.grabbed = Number(payload.grabbed) || 0
				// 最后一两笔请求可能在雨结束后才回来：结算金额跟着累计走
				if (this.sessionOver) this.claimedAmount = formatRainMoney(this.grabbed)
			},
			// 时间到 / 场次提前结束：组件已经停雨，这里把剩余包作废
			handleOver(payload) {
				if (payload) this.grabbed = Number(payload.grabbed) || 0
				this.finishSession()
			},
			// close：雨结束或玩家关掉页面时调，没点到的包作废、不入账（只发一次）
			finishSession() {
				if (!this.opened || this.closeSent) return
				this.closeSent = true
				closeRedMoney().catch(() => {})
				this.sessionOver = true
				this.packets = []
				// 本场到账金额 = 逐包入账的累计（未点到的包已在服务端作废）
				this.claimedAmount = formatRainMoney(this.grabbed)
				if (this.info && this.info.period) this.info.period.claimed = true
				this.refreshBalanceSoon()
			},
			// 抢红包期间余额是一笔笔涨的，合并成一次刷新，别每包都打一遍用户信息
			refreshBalanceSoon() {
				if (this._balanceTimer) return
				this._balanceTimer = setTimeout(() => {
					this._balanceTimer = null
					refreshGlobalUserInfo().catch(() => {})
				}, 800)
			}
		}
	}
</script>
