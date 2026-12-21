import { reactive } from 'vue'

// 刮刮乐状态。本项目没有 pinia，沿用 red-packet-store 的「reactive 对象 + 订阅」写法。
// 对齐 brazil-f-f 的 store.gameId / gameBetAmount / ggl_game_item / ggl_game_list。
//
// 选中游戏要落 storage：刮奖页是独立路由，刷新或从外部链接直接进来时内存态会丢，
// 丢了就只剩一个 gameId，拿不到 betAmount / rewardList（页面底部奖品表会空）。

const SELECTED_KEY = 'scratch_card_selected'
const LIST_KEY = 'scratch_card_list'
const LIST_TTL = 10 * 60 * 1000

export const scratchCardStore = reactive({
	gameId: null,
	betAmount: 0,
	// 当前游戏的奖品配置（底部「可用奖品」表）
	rewardList: [],
	title: '',
	image: '',
	// 游戏列表（首页卡片栏用），带拉取时间用于 TTL
	list: [],
	listLoadedAt: 0
})

const listeners = []

function notify() {
	listeners.slice().forEach((listener) => {
		if (typeof listener === 'function') listener(scratchCardStore)
	})
}

function readStorage(key) {
	try {
		const value = uni.getStorageSync(key)
		return value && typeof value === 'object' ? value : null
	} catch (error) {
		return null
	}
}

function writeStorage(key, value) {
	try {
		uni.setStorageSync(key, value)
	} catch (error) {}
}

function applySelected(game) {
	if (!game || typeof game !== 'object') return
	scratchCardStore.gameId = game.gameId != null ? game.gameId : null
	scratchCardStore.betAmount = Number(game.betAmount) || 0
	scratchCardStore.rewardList = Array.isArray(game.rewardList) ? game.rewardList : []
	scratchCardStore.title = String(game.title || game.name || '')
	scratchCardStore.image = String(game.img || '')
}

/** 记录当前选中的游戏并跳页前调用 */
export function selectScratchGame(game) {
	applySelected(game)
	writeStorage(SELECTED_KEY, {
		gameId: scratchCardStore.gameId,
		betAmount: scratchCardStore.betAmount,
		rewardList: scratchCardStore.rewardList,
		title: scratchCardStore.title,
		img: scratchCardStore.image
	})
	notify()
	return scratchCardStore
}

/** 页面挂载时调一次：内存里没有就从 storage 恢复（刷新 / 深链进来） */
export function restoreSelectedScratchGame() {
	if (scratchCardStore.gameId != null) return scratchCardStore
	const cached = readStorage(SELECTED_KEY)
	if (cached) applySelected(cached)
	return scratchCardStore
}

export function clearSelectedScratchGame() {
	scratchCardStore.gameId = null
	scratchCardStore.betAmount = 0
	scratchCardStore.rewardList = []
	scratchCardStore.title = ''
	scratchCardStore.image = ''
	try {
		uni.removeStorageSync(SELECTED_KEY)
	} catch (error) {}
	notify()
}

/** 缓存游戏列表（首页卡片栏 / 刮奖页共用，避免两处各拉一次） */
export function setScratchGameList(list) {
	scratchCardStore.list = Array.isArray(list) ? list : []
	scratchCardStore.listLoadedAt = Date.now()
	writeStorage(LIST_KEY, { createdAt: scratchCardStore.listLoadedAt, list: scratchCardStore.list })
	notify()
	return scratchCardStore.list
}

/** 读缓存列表；过期或没有返回 null，调用方自己去拉 */
export function readCachedScratchGameList() {
	if (scratchCardStore.list.length) return scratchCardStore.list
	const cached = readStorage(LIST_KEY)
	if (!cached || !Array.isArray(cached.list)) return null
	if (Date.now() - Number(cached.createdAt || 0) >= LIST_TTL) return null
	scratchCardStore.list = cached.list
	scratchCardStore.listLoadedAt = Number(cached.createdAt || 0)
	return scratchCardStore.list
}

export function subscribeScratchCardStore(listener) {
	if (typeof listener !== 'function') return function noop() {}
	listeners.push(listener)
	listener(scratchCardStore)
	return function unsubscribe() {
		const index = listeners.indexOf(listener)
		if (index > -1) {
			listeners.splice(index, 1)
		}
	}
}
