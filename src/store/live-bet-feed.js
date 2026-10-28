import {
	createInitialLiveBets,
	createRandomLiveBet,
	getNextLiveBetDelay,
	normalizeLiveBetAmounts
} from '@/utils/live-bet-generator.js'
import { subscribeGameBetConfig } from '@/store/app-store.js'
import { getLocale, onLocaleChange } from '@/i18n/index.js'

const INITIAL_ITEMS = 5
const MAX_ITEMS = 100

let liveBets = []
let liveBetTimeNow = Date.now()
let gameBetConfig = null
let listeners = new Set()
let liveBetTimer = null
let liveBetAgeTimer = null
let started = false
let paused = false
let unsubscribeLocaleChange = null
let unsubscribeBetConfig = null

function getLiveBetOptions() {
	return { locale: getLocale() }
}

function refreshLiveBetsLocale() {
	if (!liveBets.length) return
	liveBets = liveBets.map((bet) => ({
		...createRandomLiveBet(gameBetConfig, getLiveBetOptions()),
		createdAt: bet.createdAt,
		isFresh: false
	}))
	emit()
}

function emit() {
	const snapshot = { liveBets, liveBetTimeNow }
	listeners.forEach((listener) => listener(snapshot))
}

function applyGameBetConfig(config) {
	gameBetConfig = config
	if (liveBets.length) {
		liveBets = liveBets.map((bet) => normalizeLiveBetAmounts(bet, gameBetConfig))
		emit()
	}
}

function startBetConfigSubscription() {
	if (unsubscribeBetConfig) return
	unsubscribeBetConfig = subscribeGameBetConfig((config) => {
		applyGameBetConfig(config)
	})
}

function stopBetConfigSubscription() {
	if (typeof unsubscribeBetConfig === 'function') {
		unsubscribeBetConfig()
		unsubscribeBetConfig = null
	}
}

function initLiveBets() {
	liveBets = createInitialLiveBets(INITIAL_ITEMS, gameBetConfig, getLiveBetOptions())
	emit()
}

export function ensureLiveBetFeedMinItems(minCount = INITIAL_ITEMS) {
	const target = Math.max(INITIAL_ITEMS, Number(minCount) || INITIAL_ITEMS)
	if (liveBets.length >= target) return
	const extra = target - liveBets.length
	const appended = Array.from({ length: extra }, () => {
		const bet = createRandomLiveBet(gameBetConfig, getLiveBetOptions())
		return { ...bet, isFresh: false }
	})
	liveBets = [...liveBets, ...appended]
	emit()
}

function replaceLiveBet() {
	const nextBet = createRandomLiveBet(gameBetConfig, getLiveBetOptions())
	liveBets = [
		nextBet,
		...liveBets.map((bet) => ({ ...bet, isFresh: false }))
	].slice(0, MAX_ITEMS)
	emit()
}

function scheduleNextLiveBet() {
	if (paused || !started) return
	const delay = getNextLiveBetDelay()
	liveBetTimer = setTimeout(() => {
		replaceLiveBet()
		scheduleNextLiveBet()
	}, delay)
}

function stopLiveBetFeed() {
	if (liveBetTimer) {
		clearTimeout(liveBetTimer)
		liveBetTimer = null
	}
}

function startLiveBetAgeTimer() {
	if (liveBetAgeTimer) return
	liveBetAgeTimer = setInterval(() => {
		liveBetTimeNow = Date.now()
		emit()
	}, 10000)
}

function stopLiveBetAgeTimer() {
	if (!liveBetAgeTimer) return
	clearInterval(liveBetAgeTimer)
	liveBetAgeTimer = null
}

function startFeed() {
	if (started) return
	started = true
	paused = false
	if (!unsubscribeLocaleChange) {
		unsubscribeLocaleChange = onLocaleChange(refreshLiveBetsLocale)
	}
	startBetConfigSubscription()
	initLiveBets()
	startLiveBetAgeTimer()
	scheduleNextLiveBet()
}

function stopFeed() {
	stopLiveBetFeed()
	stopLiveBetAgeTimer()
	if (typeof unsubscribeLocaleChange === 'function') {
		unsubscribeLocaleChange()
		unsubscribeLocaleChange = null
	}
	stopBetConfigSubscription()
	started = false
	paused = false
}

export function subscribeLiveBetFeed(listener) {
	listeners.add(listener)
	if (!started) startFeed()
	listener({ liveBets, liveBetTimeNow })
	return () => {
		listeners.delete(listener)
		if (!listeners.size) stopFeed()
	}
}

export function pauseLiveBetFeed() {
	paused = true
	stopLiveBetFeed()
}

export function resumeLiveBetFeed() {
	if (!started || !paused) return
	paused = false
	scheduleNextLiveBet()
}
