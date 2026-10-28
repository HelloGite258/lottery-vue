import { queryGameBetConfig } from '@/api/draw-schedule.js'
import { getGameBaseSet as queryGameBaseSet } from '@/api/game-config.js'

const GAME_BASE_SET_STORAGE_KEY = 'gameBaseSet'
const GAME_PRIZE_CONFIG_STORAGE_KEY = 'gamePrizeConfig'
const GAME_BET_CONFIG_STORAGE_KEY = 'gameBetConfig'

function readStorage(key, defaultValue) {
	try {
		return uni.getStorageSync(key) || defaultValue
	} catch (error) {
		return defaultValue
	}
}

function writeStorage(key, value) {
	try {
		uni.setStorageSync(key, value)
	} catch (error) {}
}

// ─── gameBaseSet ──────────────────────────────────────────

const listeners = []
let refreshingGameBaseSetPromise = null

export const appStore = {
	gameBaseSet: readStorage(GAME_BASE_SET_STORAGE_KEY, {}),
	gamePrizeConfig: readStorage(GAME_PRIZE_CONFIG_STORAGE_KEY, null),
	gameBetConfig: readStorage(GAME_BET_CONFIG_STORAGE_KEY, null)
}

function notifyGameBaseSetChange() {
	listeners.slice().forEach((listener) => {
		if (typeof listener === 'function') listener(appStore.gameBaseSet)
	})
}

export function setGameBaseSet(data) {
	appStore.gameBaseSet = data || {}
	writeStorage(GAME_BASE_SET_STORAGE_KEY, appStore.gameBaseSet)
	notifyGameBaseSetChange()
	return appStore.gameBaseSet
}

export function getGameBaseSet(defaultValue = {}) {
	return appStore.gameBaseSet || defaultValue
}

// 缓存仅用于首屏同步渲染；每次应用冷启动/页面刷新仍从接口获取最新配置并覆盖缓存。
// 并发调用复用同一请求，避免 App.onLaunch 与首页 onLoad 重复请求。
export function refreshGameBaseSet(options = {}) {
	if (refreshingGameBaseSetPromise && !options.force) return refreshingGameBaseSetPromise

	refreshingGameBaseSetPromise = queryGameBaseSet()
		.then((data) => setGameBaseSet(data))
		.finally(() => {
			refreshingGameBaseSetPromise = null
		})

	return refreshingGameBaseSetPromise
}

export function subscribeGameBaseSet(listener) {
	if (typeof listener !== 'function') return () => {}

	listeners.push(listener)
	listener(appStore.gameBaseSet)

	return function unsubscribe() {
		const index = listeners.indexOf(listener)
		if (index !== -1) listeners.splice(index, 1)
	}
}

// ─── gamePrizeConfig ──────────────────────────────────────

const prizeConfigListeners = []

function notifyPrizeConfigChange() {
	prizeConfigListeners.slice().forEach((listener) => {
		if (typeof listener === 'function') listener(appStore.gamePrizeConfig)
	})
}

export function setGamePrizeConfig(data) {
	appStore.gamePrizeConfig = data || null
	writeStorage(GAME_PRIZE_CONFIG_STORAGE_KEY, appStore.gamePrizeConfig)
	notifyPrizeConfigChange()
	return appStore.gamePrizeConfig
}

export function getGamePrizeConfig(defaultValue = null) {
	return appStore.gamePrizeConfig !== null ? appStore.gamePrizeConfig : defaultValue
}

export function subscribeGamePrizeConfig(listener) {
	if (typeof listener !== 'function') return () => {}

	prizeConfigListeners.push(listener)
	listener(appStore.gamePrizeConfig)

	return function unsubscribe() {
		const index = prizeConfigListeners.indexOf(listener)
		if (index !== -1) prizeConfigListeners.splice(index, 1)
	}
}

// ─── gameBetConfig ────────────────────────────────────────

const betConfigListeners = []
let refreshingGameBetConfigPromise = null

function notifyBetConfigChange() {
	betConfigListeners.slice().forEach((listener) => {
		if (typeof listener === 'function') listener(appStore.gameBetConfig)
	})
}

export function setGameBetConfig(data) {
	appStore.gameBetConfig = data || null
	writeStorage(GAME_BET_CONFIG_STORAGE_KEY, appStore.gameBetConfig)
	notifyBetConfigChange()
	return appStore.gameBetConfig
}

export function getGameBetConfig(defaultValue = null) {
	return appStore.gameBetConfig !== null ? appStore.gameBetConfig : defaultValue
}

export function refreshGameBetConfig(options = {}) {
	if (refreshingGameBetConfigPromise && !options.force) return refreshingGameBetConfigPromise

	refreshingGameBetConfigPromise = queryGameBetConfig()
		.then((data) => setGameBetConfig(data))
		.finally(() => {
			refreshingGameBetConfigPromise = null
		})

	return refreshingGameBetConfigPromise
}

export function subscribeGameBetConfig(listener) {
	if (typeof listener !== 'function') return () => {}

	betConfigListeners.push(listener)
	listener(appStore.gameBetConfig)

	return function unsubscribe() {
		const index = betConfigListeners.indexOf(listener)
		if (index !== -1) betConfigListeners.splice(index, 1)
	}
}
