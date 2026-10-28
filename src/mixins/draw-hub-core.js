import { getLiveStream, queryPeriodWinSummary } from '@/api/draw-schedule.js'

export default {
	data() {
		return {
			activeDrawName: '',
			drawStableStateMap: {},
			drawTabTouched: false,
			drawSlideDirection: 'next',
			previousResultExpanded: false,
			currentResultExpanded: false,
			luckyNumbers: [],
			luckyMpResult: false,
			luckyRolling: false,
			luckyRollTimer: null,
			luckyRollStopTimer: null,
			resultRolling: false,
			resultRollNumbers: [],
			resultRollMp: false,
			resultRollTimer: null,
			resultRollStopTimer: null,
			periodWinSummaryMap: {},
			periodWinSummaryLoadingMap: {},
			periodWinSummaryRequestedMap: {},
			liveStreamUrl: '',
			jackpotDisplayChars: [],
			jackpotChangingIndexes: [],
			jackpotDigitRollTimers: [],
			jackpotDisplayRaw: null,
			jackpotTrend: 'up',
			participantDisplayText: '0',
			participantDisplayRaw: null,
			participantTrend: 'up',
			participantAmountFade: false,
			participantAmountFadeTimer: null
		}
	},
	computed: {
		drawHubSchedules() {
			return Array.isArray(this.homeData.todayDraws) ? this.homeData.todayDraws : []
		},
		activeDrawSchedule() {
			const draws = this.drawHubSchedules
			const found = draws.find((draw) => draw.name === this.activeDrawName)
			const nextDraw = this.homeData.nextDraw || {}
			return found || draws.find((draw) => draw.name === nextDraw.name) || nextDraw
		},
		activeJackpotAmountRaw() {
			const raw = this.activeDrawSchedule && this.activeDrawSchedule.jackpotAmount != null
				? this.activeDrawSchedule.jackpotAmount
				: (this.homeData.jackpot && this.homeData.jackpot.rawAmount)
			const amount = Number(raw)
			return Number.isFinite(amount) ? amount : null
		},
		activeJoinCountRaw() {
			const raw = this.activeDrawSchedule && this.activeDrawSchedule.todayJoinCount != null
				? this.activeDrawSchedule.todayJoinCount
				: ((this.homeData.jackpot && this.homeData.jackpot.todayJoinCount) || this.jackpotParticipants)
			const count = Number(raw)
			return Number.isFinite(count) ? count : 0
		},
		activePreviousResult() {
			return {
				numbers: [],
				...(this.homeData.previousResult || {}),
				...(this.activeDrawSchedule.previousResult || {})
			}
		},
		activeDrawCurrentNumbers() {
			const numbers = this.activeDrawSchedule && this.activeDrawSchedule.resultNumbers
			if (Array.isArray(numbers) && numbers.length) return numbers
			const cached = this.getDrawStableState(this.activeDrawSchedule)
			return cached && Array.isArray(cached.resultNumbers) ? cached.resultNumbers : []
		},
		activeDrawCurrentMp() {
			const draw = this.activeDrawSchedule || {}
			if (Array.isArray(draw.resultNumbers) && draw.resultNumbers.length) {
				return Boolean(draw.resultMp)
			}
			const cached = this.getDrawStableState(draw)
			return cached && cached.hasResult ? Boolean(cached.resultMp) : Boolean(draw.resultMp)
		},
		activeCurrentResultStats() {
			const draw = this.activeDrawSchedule || {}
			const summary = this.getCachedPeriodWinSummary(draw.issueNo)
			return {
				winCount: summary ? summary.winnerCount : draw.winCount,
				winAmount: summary ? summary.winAmount : draw.winAmount
			}
		},
		activePreviousResultStats() {
			const previous = this.activePreviousResult || {}
			const summary = this.getCachedPeriodWinSummary(previous.issueNo)
			return {
				winCount: summary ? summary.winnerCount : previous.winCount,
				winAmount: summary ? summary.winAmount : previous.winAmount
			}
		},
		activeDrawDisplayNumbers() {
			return this.resultRolling ? this.resultRollNumbers : this.activeDrawCurrentNumbers
		},
		activeDrawDisplayMp() {
			return this.resultRolling ? this.resultRollMp : this.activeDrawCurrentMp
		},
		activeDrawHasResult() {
			const cached = this.getDrawStableState(this.activeDrawSchedule)
			return this.activeDrawCurrentNumbers.length > 0 ||
				!!(this.activeDrawSchedule && this.activeDrawSchedule.hasCurrentResult) ||
				!!(cached && cached.hasResult)
		},
		activeDrawStatusTitle() {
			if (this.activeDrawHasResult) return this.$t('home.drawHub.currentDraw')
			if (this.activeDrawIsDrawing) return this.$t('home.drawHub.drawingLabel')
			return this.$t('home.nextDraw')
		},
		activeDrawResultKey() {
			if (!this.activeDrawHasResult) return ''
			const draw = this.activeDrawSchedule || {}
			const issue = draw.issueNo || draw.periodNo || ''
			const name = draw.name || ''
			return [name, issue, this.activeDrawCurrentNumbers.join(''), this.activeDrawCurrentMp ? '1' : '0']
				.filter(Boolean)
				.join(':')
		},
		activeDrawIsDrawing() {
			if (this.activeDrawHasResult) return false
			const draw = this.activeDrawSchedule || {}
			const cached = this.getDrawStableState(draw)
			return this.isDrawDrawingState(draw) || !!(cached && cached.isDrawing)
		},
		countdownDisplay() {
			const nextDraw = this.activeDrawSchedule
			if (!nextDraw || !nextDraw.nextDrawTime) return []

			const diff = nextDraw.nextDrawTime - this.currentTime
			if (diff <= 0) {
				return [
					{ label: this.$t('home.hours') || 'HORAS', value: '00' },
					{ label: this.$t('home.minutes') || 'MIN', value: '00' },
					{ label: this.$t('home.seconds') || 'SEG', value: '00' }
				]
			}

			const hours = Math.floor(diff / (1000 * 60 * 60))
			const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
			const seconds = Math.floor((diff % (1000 * 60)) / 1000)

			return [
				{ label: this.$t('home.hours') || 'HORAS', value: hours.toString().padStart(2, '0') },
				{ label: this.$t('home.minutes') || 'MIN', value: minutes.toString().padStart(2, '0') },
				{ label: this.$t('home.seconds') || 'SEG', value: seconds.toString().padStart(2, '0') }
			]
		},
		isLiveDrawing() {
			return Number(this.activeDrawSchedule.drawStatus) === 3 || this.activeDrawIsDrawing
		},
		todayDrawCount() {
			return this.drawHubSchedules.length
		},
		drawHubTabs() {
			return this.drawHubSchedules
		},
		drawSlideClass() {
			return this.drawSlideDirection === 'prev' ? 'is-slide-prev' : 'is-slide-next'
		},
		nextDrawClockText() {
			if (this.activeDrawSchedule && this.activeDrawSchedule.time) return this.activeDrawSchedule.time
			const text = this.nextDrawTimeText || ''
			return text.split(/\s+/).pop() || ''
		},
		nextDrawTimeText() {
			const nextDraw = this.activeDrawSchedule
			if (!nextDraw || !nextDraw.nextDrawTime) return ''

			const date = new Date(nextDraw.nextDrawTime)
			const hours = date.getHours()
			const minutes = date.getMinutes().toString().padStart(2, '0')
			const timeStr = `${hours.toString().padStart(2, '0')}:${minutes}`

			let periodKey = ''
			if (hours >= 0 && hours < 6) periodKey = 'earlyMorning'
			else if (hours >= 6 && hours < 12) periodKey = 'morning'
			else if (hours >= 12 && hours < 14) periodKey = 'noon'
			else if (hours >= 14 && hours < 18) periodKey = 'afternoon'
			else periodKey = 'tonight'

			const period = this.$t(`home.timePeriods.${periodKey}`)
			return `${period} ${timeStr}`
		},
		jackpotAmountText() {
			return this.jackpotDisplayChars.length
				? this.jackpotDisplayChars.join('')
				: this.getActiveJackpotAmountText()
		}
	},
	watch: {
		'homeData.todayDraws': {
			immediate: true,
			handler(draws) {
				if (!Array.isArray(draws) || !draws.length) return
				this.rememberDrawStableStates(draws)
				const defaultDraw = this.single
					? this.getCountdownDraw(draws)
					: this.getDefaultDrawSchedule(draws)
				if (!defaultDraw) return
				if (this.single) {
					if (defaultDraw.name !== this.activeDrawName) this.setActiveDrawName(defaultDraw.name, false)
					return
				}
				if (!this.drawTabTouched) {
					this.setActiveDrawName(defaultDraw.name, false)
					return
				}
				const exists = draws.some((draw) => draw.name === this.activeDrawName)
				if (!exists) {
					this.drawTabTouched = false
					this.setActiveDrawName(defaultDraw.name, false)
				}
			}
		},
		activeDrawResultKey: {
			immediate: true,
			handler(key) {
				if (!key) return
				this.handleActiveDrawResultSeen(key)
			}
		},
		activeJackpotAmountRaw: {
			immediate: true,
			handler(value) {
				this.syncJackpotDisplay(value)
			}
		},
		activeJoinCountRaw: {
			immediate: true,
			handler(value) {
				this.syncParticipantDisplay(value)
			}
		}
	},
	mounted() {
		this.initLuckyNumbers()
		this.loadHomeLiveStream()
	},
	beforeDestroy() {
		this.stopLuckyRoll()
		this.stopResultRoll()
		this.stopMetricDigitRoll('jackpotDigitRollTimers')
		this.stopMetricTextEffects()
	},
	beforeUnmount() {
		this.stopLuckyRoll()
		this.stopResultRoll()
		this.stopMetricDigitRoll('jackpotDigitRollTimers')
		this.stopMetricTextEffects()
	},
	methods: {
		selectDrawHubTab(draw) {
			if (!draw || !draw.name) return
			const draws = this.drawHubTabs
			const currentIndex = draws.findIndex((item) => item.name === this.activeDrawName)
			const nextIndex = draws.findIndex((item) => item.name === draw.name)
			if (nextIndex !== -1 && currentIndex !== -1 && nextIndex !== currentIndex) {
				this.drawSlideDirection = nextIndex > currentIndex ? 'next' : 'prev'
			}
			this.drawTabTouched = true
			this.setActiveDrawName(draw.name, true)
		},
		getCountdownDraw(draws) {
			const list = Array.isArray(draws) ? draws : []
			const pending = list
				.filter((draw) => {
					const status = Number(draw && draw.drawStatus)
					return status !== 5 && !this.hasDrawResultState(draw)
				})
				.sort((a, b) => {
					const at = Number(a && a.nextDrawTime) || Number.MAX_SAFE_INTEGER
					const bt = Number(b && b.nextDrawTime) || Number.MAX_SAFE_INTEGER
					return at - bt
				})
			if (pending.length) return pending[0]
			return list.find((draw) => this.hasDrawResultState(draw)) || list[0] || null
		},
		getDefaultDrawSchedule(draws) {
			const list = Array.isArray(draws) ? draws : []
			if (!list.length) return null

			// Prefer bettable (status < 2) or drawing sessions without results.
			const actionable = list.find((draw) => {
				const status = Number(draw && draw.drawStatus)
				return !this.hasDrawResultState(draw) &&
					(this.isDrawDrawingState(draw) || (Number.isFinite(status) && status < 2))
			})
			if (actionable) return actionable

			// Avoid defaulting onto finished draws while others are still pending.
			const pending = list.find((draw) => {
				const status = Number(draw && draw.drawStatus)
				return !this.hasDrawResultState(draw) && status !== 4 && status !== 5
			})
			if (pending) return pending

			// When everything has results, show the first finished draw.
			return list.find((draw) => this.hasDrawResultState(draw) || Number(draw && draw.drawStatus) === 4) || list[0]
		},
		setActiveDrawName(name, touched) {
			if (!name) return
			if (typeof touched === 'boolean') this.drawTabTouched = touched
			this.activeDrawName = name
			this.previousResultExpanded = false
			this.currentResultExpanded = false
		},
		getDrawTabId(index) {
			return `draw-hub-tab-${index}`
		},
		getDrawStableKey(draw) {
			if (!draw) return ''
			const name = draw.name || draw.matchesName || ''
			const issue = draw.issueNo || draw.periodNo || ''
			const time = draw.time || draw.drawTime || draw.nextDrawTime || ''
			return [name, issue || time].filter(Boolean).join(':')
		},
		hasDrawResultState(draw) {
			if (!draw) return false
			const numbers = Array.isArray(draw.resultNumbers) ? draw.resultNumbers : []
			return numbers.length > 0 || !!draw.hasCurrentResult
		},
		isDrawDrawingState(draw) {
			if (!draw) return false
			const status = Number(draw.drawStatus)
			const nextDrawTime = Number(draw.nextDrawTime)
			return status === 3 || (Number.isFinite(nextDrawTime) && nextDrawTime > 0 && nextDrawTime <= this.currentTime)
		},
		getDrawStableState(draw) {
			const key = this.getDrawStableKey(draw)
			return key ? this.drawStableStateMap[key] : null
		},
		rememberDrawStableStates(draws) {
			const nextMap = {}
			draws.forEach((draw) => {
				const key = this.getDrawStableKey(draw)
				if (!key) return
				const previous = this.drawStableStateMap[key] || {}
				const numbers = Array.isArray(draw.resultNumbers) ? draw.resultNumbers : []
				const hasResult = this.hasDrawResultState(draw) || !!previous.hasResult
				nextMap[key] = {
					hasResult,
					isDrawing: hasResult ? false : (this.isDrawDrawingState(draw) || !!previous.isDrawing),
					resultNumbers: numbers.length ? numbers : (Array.isArray(previous.resultNumbers) ? previous.resultNumbers : []),
					resultMp: numbers.length ? Boolean(draw.resultMp) : Boolean(previous.resultMp)
				}
			})
			this.drawStableStateMap = nextMap
		},
		loadHomeLiveStream() {
			getLiveStream()
				.then((data) => {
					this.liveStreamUrl = String(data || '').trim()
				})
				.catch(() => {
					this.liveStreamUrl = ''
				})
		},
		openOfficialLiveStream() {
			const target = String(this.liveStreamUrl || '').trim()
			if (!target) {
				this.$emit('live-draw')
				return
			}

			// #ifdef H5
			if (typeof window !== 'undefined' && typeof window.open === 'function') {
				window.open(target, '_blank', 'noopener,noreferrer')
				return
			}
			// #endif

			// #ifdef APP-PLUS
			if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
				plus.runtime.openURL(target)
				return
			}
			// #endif

			uni.setClipboardData({ data: target })
		},
		togglePreviousResultStats() {
			this.previousResultExpanded = !this.previousResultExpanded
			if (this.previousResultExpanded) {
				this.loadPeriodWinSummary(this.activePreviousResult && this.activePreviousResult.issueNo)
			}
		},
		toggleCurrentResultStats() {
			this.currentResultExpanded = !this.currentResultExpanded
			if (this.currentResultExpanded) {
				this.loadPeriodWinSummary(this.activeDrawSchedule && this.activeDrawSchedule.issueNo)
			}
		},
		getCachedPeriodWinSummary(periodNo) {
			const key = String(periodNo || '')
			return key ? this.periodWinSummaryMap[key] : null
		},
		loadPeriodWinSummary(periodNo) {
			const key = String(periodNo || '')
			if (!key) return
			if (this.periodWinSummaryMap[key] || this.periodWinSummaryLoadingMap[key] || this.periodWinSummaryRequestedMap[key]) return
			this.$set(this.periodWinSummaryLoadingMap, key, true)
			this.$set(this.periodWinSummaryRequestedMap, key, true)
			queryPeriodWinSummary(key)
				.then((data) => {
					this.$set(this.periodWinSummaryMap, key, {
						winnerCount: data && data.winnerCount,
						winAmount: data && data.winAmount
					})
				})
				.catch(() => {
					this.$delete(this.periodWinSummaryRequestedMap, key)
				})
				.finally(() => {
					this.$delete(this.periodWinSummaryLoadingMap, key)
				})
		},
		initLuckyNumbers() {
			this.luckyNumbers = this.createLuckyNumbers()
			this.luckyMpResult = this.createLuckyMpResult()
		},
		createLuckyNumbers() {
			return Array.from({ length: 5 }, () => `${Math.floor(Math.random() * 10)}`)
		},
		createLuckyMpResult() {
			return Math.random() >= 0.5
		},
		refreshLuckyNumbers() {
			if (this.luckyRolling) return
			const finalNumbers = this.createLuckyNumbers()
			const finalMpResult = this.createLuckyMpResult()
			this.luckyRolling = true
			this.luckyRollTimer = setInterval(() => {
				this.luckyNumbers = this.createLuckyNumbers()
				this.luckyMpResult = this.createLuckyMpResult()
			}, 70)
			this.luckyRollStopTimer = setTimeout(() => {
				this.stopLuckyRoll()
				this.luckyNumbers = finalNumbers
				this.luckyMpResult = finalMpResult
			}, 780)
		},
		stopLuckyRoll() {
			if (this.luckyRollTimer) {
				clearInterval(this.luckyRollTimer)
				this.luckyRollTimer = null
			}
			if (this.luckyRollStopTimer) {
				clearTimeout(this.luckyRollStopTimer)
				this.luckyRollStopTimer = null
			}
			this.luckyRolling = false
		},
		getResultRollCacheKey(key) {
			return `HOME_DRAW_RESULT_ROLL:${key}`
		},
		hasResultRollPlayed(key) {
			if (!key) return true
			try {
				return !!uni.getStorageSync(this.getResultRollCacheKey(key))
			} catch (error) {
				return false
			}
		},
		markResultRollPlayed(key) {
			if (!key) return
			try {
				uni.setStorageSync(this.getResultRollCacheKey(key), Date.now())
			} catch (error) {}
		},
		handleActiveDrawResultSeen(key) {
			if (!this.activeDrawHasResult || this.hasResultRollPlayed(key)) return
			this.startResultRoll(key)
		},
		startResultRoll(key) {
			const finalNumbers = [...this.activeDrawCurrentNumbers]
			const finalMp = this.activeDrawCurrentMp
			if (!finalNumbers.length) return
			this.markResultRollPlayed(key)
			this.stopResultRoll()
			this.resultRolling = true
			this.resultRollNumbers = this.createLuckyNumbers()
			this.resultRollMp = this.createLuckyMpResult()
			this.resultRollTimer = setInterval(() => {
				this.resultRollNumbers = this.createLuckyNumbers()
				this.resultRollMp = this.createLuckyMpResult()
			}, 70)
			this.resultRollStopTimer = setTimeout(() => {
				this.stopResultRoll()
				this.resultRollNumbers = finalNumbers
				this.resultRollMp = finalMp
			}, 2000)
		},
		stopResultRoll() {
			if (this.resultRollTimer) {
				clearInterval(this.resultRollTimer)
				this.resultRollTimer = null
			}
			if (this.resultRollStopTimer) {
				clearTimeout(this.resultRollStopTimer)
				this.resultRollStopTimer = null
			}
			this.resultRolling = false
		},
		getActiveJackpotAmountText() {
			if (this.activeJackpotAmountRaw != null) {
				return this.formatJackpotRawAmount(this.activeJackpotAmountRaw)
			}
			return (this.homeData.jackpot && this.homeData.jackpot.amount) || '$0'
		},
		formatJackpotRawAmount(value) {
			const amount = Number(value)
			if (!Number.isFinite(amount)) return '$0'
			return `$${Math.max(0, Math.floor(amount)).toLocaleString('en-US')}`
		},
		syncJackpotDisplay(value) {
			const nextText = this.formatJackpotRawAmount(value)
			const previousRaw = this.jackpotDisplayRaw
			const nextRaw = Number(value)
			const animate = previousRaw !== null && Number.isFinite(nextRaw) && nextRaw !== Number(previousRaw)
			this.jackpotTrend = animate && nextRaw < Number(previousRaw) ? 'down' : 'up'
			this.jackpotDisplayRaw = Number.isFinite(nextRaw) ? nextRaw : null
			this.setRollingMetricChars({
				nextChars: nextText.split(''),
				animate,
				direction: this.jackpotTrend,
				charsProp: 'jackpotDisplayChars',
				changingProp: 'jackpotChangingIndexes',
				timersProp: 'jackpotDigitRollTimers',
				minDuration: 1000
			})
		},
		syncParticipantDisplay(value) {
			const nextRaw = Number(value || 0)
			const nextText = Math.max(0, Math.floor(Number.isFinite(nextRaw) ? nextRaw : 0)).toLocaleString('en-US')
			const previousRaw = this.participantDisplayRaw
			const animate = previousRaw !== null && Number.isFinite(nextRaw) && nextRaw !== Number(previousRaw)
			this.participantTrend = animate && nextRaw < Number(previousRaw) ? 'down' : 'up'
			this.participantDisplayRaw = Number.isFinite(nextRaw) ? nextRaw : 0
			this.participantDisplayText = nextText
			this.triggerParticipantAmountFade(animate)
		},
		triggerParticipantAmountFade(animate) {
			clearTimeout(this.participantAmountFadeTimer)
			this.participantAmountFade = false
			if (!animate) return
			this.$nextTick(() => {
				this.participantAmountFade = true
				this.participantAmountFadeTimer = setTimeout(() => {
					this.participantAmountFade = false
				}, 380)
			})
		},
		stopMetricTextEffects() {
			clearTimeout(this.participantAmountFadeTimer)
			this.participantAmountFadeTimer = null
			this.participantAmountFade = false
		},
		setRollingMetricChars({ nextChars, animate, direction, charsProp, changingProp, timersProp, minDuration = 0 }) {
			const previousChars = this[charsProp] || []
			if (!animate || previousChars.length !== nextChars.length) {
				this.stopMetricDigitRoll(timersProp)
				this[charsProp] = nextChars
				this[changingProp] = []
				return
			}

			const rollPlans = this.createMetricRollPlans(previousChars, nextChars, direction)
			if (!rollPlans.length) {
				this.stopMetricDigitRoll(timersProp)
				this[charsProp] = nextChars
				this[changingProp] = []
				return
			}

			this.startMetricDigitRoll({
				rollPlans,
				nextChars,
				charsProp,
				changingProp,
				timersProp,
				minDuration
			})
		},
		createMetricRollPlans(previousChars, nextChars, direction) {
			return nextChars.reduce((plans, targetChar, index) => {
				const startChar = previousChars[index]
				if (!this.isJackpotNumberChar(startChar) || !this.isJackpotNumberChar(targetChar) || startChar === targetChar) {
					return plans
				}
				plans.push({
					index,
					sequence: this.createMetricDigitSequence(Number(startChar), Number(targetChar), direction)
				})
				return plans
			}, [])
		},
		createMetricDigitSequence(startDigit, targetDigit, direction) {
			const sequence = []
			const stepDirection = direction === 'down' ? -1 : 1
			let current = startDigit
			do {
				current = (current + stepDirection + 10) % 10
				sequence.push(`${current}`)
			} while (current !== targetDigit)
			return sequence
		},
		startMetricDigitRoll({ rollPlans, nextChars, charsProp, changingProp, timersProp, minDuration = 0 }) {
			this.stopMetricDigitRoll(timersProp)
			this[charsProp] = [...this[charsProp]]
			this[changingProp] = rollPlans.map((plan) => plan.index)
			const maxSteps = Math.max(...rollPlans.map((plan) => plan.sequence.length), 1)
			const intervalMs = Math.max(70, Math.ceil(minDuration / maxSteps))

			let finishedCount = 0
			rollPlans.forEach((plan) => {
				let step = 0
				const timer = setInterval(() => {
					if (this.$set) {
						this.$set(this[charsProp], plan.index, plan.sequence[step])
					} else {
						this[charsProp].splice(plan.index, 1, plan.sequence[step])
					}
					step += 1

					if (step >= plan.sequence.length) {
						clearInterval(timer)
						finishedCount += 1
						if (finishedCount === rollPlans.length) {
							this[charsProp] = nextChars
							this[changingProp] = []
							this[timersProp] = []
						}
					}
				}, intervalMs)
				this[timersProp].push(timer)
			})
		},
		stopMetricDigitRoll(timersProp) {
			;(this[timersProp] || []).forEach((timer) => clearInterval(timer))
			this[timersProp] = []
		},
		isJackpotNumberChar(char) {
			return /\d/.test(char)
		},
		getCountdownUnitLabel(index) {
			const keys = ['home.hours', 'home.minutes', 'home.seconds']
			return keys[index] ? this.$t(keys[index]) : ''
		},
		formatIssueNo(issueNo) {
			const value = String(issueNo || '').trim()
			return value ? `#${value}` : ''
		},
		formatWinnerCount(value) {
			const count = Number(value)
			if (!Number.isFinite(count)) {
				return this.$t('home.drawHub.winnerCountValue', { count: 0 })
			}
			return this.$t('home.drawHub.winnerCountValue', {
				count: Math.max(0, Math.floor(count)).toLocaleString()
			})
		},
		formatPrizeAmount(value) {
			const amount = Number(value)
			if (!Number.isFinite(amount)) return '$0.00'
			return `$${amount.toLocaleString('en-US', {
				minimumFractionDigits: 2,
				maximumFractionDigits: 2
			})}`
		}
	}
}
