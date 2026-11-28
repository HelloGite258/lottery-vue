/**
 * 聊天消息全局提醒
 *
 * 为什么放在 App 级：聊天页离开时会退订 WebSocket，如果未读只在聊天页组件内统计，
 * 玩家待在首页/其他页面时收不到任何新消息，首页也就无从提醒。
 * 本模块在登录后常驻订阅「大厅 + 全部已加群」，统一累计未读并持久化，
 * 首页与聊天页都通过事件订阅同一份状态。
 */
import { wsClient } from './ws-client.js'
import { getAuthSession, isLoggedIn } from './auth-storage.js'
import { APP_EVENTS, onAppEvent } from './app-events.js'

const UNREAD_KEY = 'chat_unread_map'
/** 每个会话「已计入未读」的最后消息 id：{ lobby: 123, "<groupId>": 88 } */
const SEEN_KEY = 'chat_seen_id_map'
/** 已加群 id 本地缓存：本次启动即使拉群列表失败，也能先订阅上次的群，不漏未读 */
const GROUP_IDS_KEY = 'chat_group_ids'
/** 首次（没有水位）只把最近 2 分钟内的消息算未读，避免一登录刷出一屏数字 */
const FIRST_SEEN_WINDOW_MS = 120000
/** 群列表拉取失败的重试间隔与次数：一次性失败就让玩家整个会话收不到群消息，必须能自愈 */
const GROUP_RETRY_DELAY_MS = 3000
const GROUP_RETRY_MAX = 8
/**
 * 未读对账间隔。推送只是"快路径"，真正决定数字的是拿服务端历史跟本地已读水位比对，
 * 这样即使订阅没建起来 / 断线 / 站点不一致，数字也不会永远是 0。
 *
 * 为什么从 20s 放到 45s 并加随机抖动：一次对账是 1(大厅) + N(每个已加群) 个请求，
 * 全站在线玩家如果按固定间隔一起发，服务器每隔 20 秒会被齐射一次；
 * 抖动把请求摊平，同时 45s 对「红点纠正」这种非实时需求完全够用（实时靠 WS 推送）。
 */
const UNREAD_SYNC_MS = 45000
/** 抖动上限：每轮在 [45s, 60s) 之间取一个随机值，避免固定节拍同步 */
const UNREAD_SYNC_JITTER_MS = 15000

const UNREAD_CHANGED = 'chat:unread-changed'
/**
 * 未读水位版本。旧版本在"没看会话"时也会推进水位，导致服务端未读被算成已读，
 * 本地水位升一次版本号后清空重算，避免历史脏数据把新消息全吞掉。
 */
const SEEN_VERSION_KEY = 'chat_seen_ver'
const SEEN_VERSION = '3'
const DEST = {
	CHAT_ACTION: '/app/chat/action',
	HALL_TOPIC: '/topic/chat/hall/',
	GROUP_TOPIC: '/topic/chat/group/',
	CHAT_ACK: '/user/queue/chat/ack'
}

// ── 存储通道 ──
/**
 * uni 的 storage 在 H5 隐私模式 / 配额满 / 被浏览器禁用时会直接抛异常，
 * 而调用处的 try/catch 会把它吞掉 —— 结果是"明明写了、其实没写"，
 * 表现为刷新后已读位置丢失、未读一直算不出来。
 * 这里做一条独立前缀的 localStorage 兜底通道：uni 能写就写 uni，
 * 写不进去再写 localStorage，两条都废了才落到内存。
 * 前缀独立是为了不破坏 uni 在 localStorage 里的内部包装结构。
 */
const LS_PREFIX = '__chatNotify_'

function storeGet(key) {
	try {
		const v = uni.getStorageSync(key)
		if (v !== '' && v !== undefined && v !== null) return v
	} catch (error) {}
	try {
		if (typeof localStorage !== 'undefined') {
			const v = localStorage.getItem(LS_PREFIX + key)
			if (v !== null && v !== undefined) return v
		}
	} catch (error) {}
	return ''
}

function storeSet(key, val) {
	try {
		uni.setStorageSync(key, val)
		// 适配层内部 catch 掉了写入异常，只能读回来确认真的落盘了
		const back = uni.getStorageSync(key)
		if (back !== '' && back !== undefined && back !== null) return true
	} catch (error) {}
	try {
		if (typeof localStorage !== 'undefined') {
			localStorage.setItem(LS_PREFIX + key, val)
			return true
		}
	} catch (error) {}
	return false
}

function storeRemove(key) {
	try { uni.removeStorageSync(key) } catch (error) {}
	try {
		if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_PREFIX + key)
	} catch (error) {}
}

/**
 * 统一解析存储里读出来的值。
 *
 * 关键：Web 端 uni 适配层（src/platform/uni.js）在 getStorageSync 里已经
 * 做了一次 JSON.parse —— 也就是说存进去的 '{"lobby":68}' 读出来是「对象」。
 * 如果这里再 JSON.parse(object)，会抛异常并被 catch 吞掉，函数返回 {}，
 * 表现为「明明写过、刷新后水位/未读数全丢，历史又被重新算成未读」。
 * 所以对象直接用，只有字符串才解析。
 */
function parseStored(raw, fallback) {
	const empty = fallback === undefined ? {} : fallback
	if (raw === null || raw === undefined || raw === '') return empty
	if (typeof raw === 'object') return raw
	try {
		const v = JSON.parse(raw)
		return v && typeof v === 'object' ? v : empty
	} catch (error) {
		return empty
	}
}

// ── 持久化 ──
/**
 * 内存兜底：H5 隐私模式 / 存储配额满 / 浏览器禁用本地存储时，setStorageSync 会
 * 静默失败（异常被吞），只靠 storage 会让未读永远是 0、水位永远是空。
 * 这里挂一层内存副本，storage 能用就同步一份，不能用也不影响功能。
 * 挂在 globalThis 上是为了 HMR 热更新后不丢。
 */
const MEM = (() => {
	const g = typeof globalThis !== 'undefined' ? globalThis : {}
	if (!g.__chatNotifyMem) g.__chatNotifyMem = { unread: null, seen: null }
	return g.__chatNotifyMem
})()

function readMap() {
	if (MEM.unread) return Object.assign({}, MEM.unread)
	try {
		const obj = parseStored(storeGet(UNREAD_KEY), null)
		if (obj && typeof obj === 'object') {
			MEM.unread = obj
			return Object.assign({}, obj)
		}
	} catch (error) {}
	return {}
}

function writeMap(map) {
	const next = map && typeof map === 'object' ? Object.assign({}, map) : {}
	MEM.unread = next
	storeSet(UNREAD_KEY, JSON.stringify(next))
	emitUnread()
}

function emitUnread() {
	if (typeof uni !== 'undefined' && uni.$emit) uni.$emit(UNREAD_CHANGED, getUnreadMap())
}

// ── 对外状态 API ──
export function getUnreadMap() {
	return readMap()
}

export function getUnreadTotal() {
	const map = readMap()
	let total = 0
	Object.keys(map).forEach((k) => { total += Number(map[k] || 0) })
	return total
}

export function addUnread(key, step) {
	if (!key) return
	const map = readMap()
	map[key] = Number(map[key] || 0) + (step == null ? 1 : Number(step) || 0)
	writeMap(map)
}

export function clearUnread(key) {
	const map = readMap()
	if (!Object.prototype.hasOwnProperty.call(map, key)) return
	delete map[key]
	writeMap(map)
}

export function clearAllUnread() {
	writeMap({})
}

/** 订阅未读变化，订阅时立即用当前值回灌一次 */
export function bindUnread(handler) {
	if (typeof handler !== 'function') return () => {}
	const sync = (value) => handler(value || getUnreadMap())
	sync()
	if (typeof uni === 'undefined' || !uni.$on) return () => {}
	uni.$on(UNREAD_CHANGED, sync)
	return () => uni.$off(UNREAD_CHANGED, sync)
}

// ── 常驻监听 ──
let watcherStarted = false
let offHall = null
let offAck = null
let offStatus = null
let offAuth = null
let offVisible = null
let offGroup = {}
let hallSiteId = 0
let hallSubscribedSiteId = null
let bootSeq = 0
let pending = {}
let reqSeq = 0
/** 聊天页当前正在看的会话 key（lobby 或群 id），该会话的消息不重复计未读 */
let activeSession = ''
/** 群列表拉取失败的重试状态 */
let groupLoadAttempt = 0
let groupLoadTimer = null
/** 未读对账 */
let syncTimer = null
let syncing = false
let lastSyncAt = 0
/** 最近一次对账的诊断信息（仅调试面板使用） */
let lastProbe = {}
/**
 * 旧版本读存储时会把对象再 JSON.parse 一次，异常被吞掉 → 水位永远是空的。
 * 升级到 v3 的这一轮对账只把水位对齐到最新，不把历史重新算成未读（一次性）。
 */
let legacyAlign = false

export function setActiveChatSession(key) {
	activeSession = key ? String(key) : ''
}

/** 聊天页加/退群后调用，刷新全局群订阅 */
export function refreshChatGroups() {
	if (watcherStarted && isLoggedIn()) loadGroupsAndSubscribe()
}

/** 回到首页/其它页面时立即对账一次，不用等下一次定时 */
export function refreshChatUnread() {
	if (!watcherStarted || !isLoggedIn()) return
	emitUnread()
	syncUnreadNow()
}

function request(action, params, timeoutMs) {
	return new Promise((resolve, reject) => {
		if (!wsClient.isConnected()) {
			reject(new Error('ws offline'))
			return
		}
		const rid = `n${++reqSeq}-${Date.now()}`
		const timer = setTimeout(() => {
			delete pending[rid]
			reject(new Error('timeout'))
		}, timeoutMs || 6000)
		pending[rid] = { resolve, reject, timer }
		if (!wsClient.send(DEST.CHAT_ACTION, { action, params: params || {}, requestId: rid })) {
			clearTimeout(timer)
			delete pending[rid]
			reject(new Error('ws offline'))
		}
	})
}

function onAck(msg) {
	const d = (msg && msg.data) || {}
	const rid = d.requestId
	if (!rid || !pending[rid]) return
	const p = pending[rid]
	clearTimeout(p.timer)
	delete pending[rid]
	if (d.success) p.resolve(d.result)
	else p.reject(new Error(d.message || 'ack failed'))
}

// ── 已读水位（按消息 id，按会话分开）──
// 用 id 而不是时间戳：聊天消息 id 全局自增、同一会话内严格递增，
// 毫秒时间戳在批量消息里可能相同，用 ts 会漏算或重复算。
function readSeenMap() {
	if (MEM.seen) return Object.assign({}, MEM.seen)
	try {
		const obj = parseStored(storeGet(SEEN_KEY), null)
		if (obj && typeof obj === 'object') {
			MEM.seen = obj
			return Object.assign({}, obj)
		}
	} catch (error) {}
	return {}
}

function writeSeenMap(map) {
	const next = map && typeof map === 'object' ? Object.assign({}, map) : {}
	MEM.seen = next
	storeSet(SEEN_KEY, JSON.stringify(next))
}

export function getSeenId(key) {
	if (!key) return 0
	const map = readSeenMap()
	return Number(map[key] || 0) || 0
}

function setSeenId(key, id) {
	const n = Number(id) || 0
	if (!key || n <= 0) return
	const map = readSeenMap()
	if (n <= Number(map[key] || 0)) return
	map[key] = n
	writeSeenMap(map)
}

/** 登出时清水位：换账号后不能让上个账号的已读位置把新消息吞掉 */
function clearSeenMap() {
	MEM.seen = {}
	storeRemove(SEEN_KEY)
}

function myPlayerId() {
	const session = getAuthSession()
	if (!session) return ''
	const info = session.userInfo || {}
	// playerId / id / player_id 三种都有可能出现，任一能取到就行
	const raw = session.playerId != null
		? session.playerId
		: (info.playerId != null ? info.playerId : info.id)
	if (raw == null) return ''
	const me = String(raw).trim()
	// "0" 是后台/系统账号：一旦被当成"我"，后台发的每条大厅消息都会被静默吞掉，
	// 既不计未读还把水位推到最新，表现为「怎么发都没有红点」。
	if (!me || me === '0' || me === 'undefined' || me === 'null') return ''
	return me
}

function isMyMessage(msg) {
	if (!msg) return false
	// senderType=2 是后台管理员/系统，永远不可能是我自己发的
	if (Number(msg.senderType) === 2) return false
	const me = myPlayerId()
	const sender = msg.senderId
	return !!me && sender != null && String(sender).trim() === me
}

/** 聊天页读完某会话后调用：水位推到最后一条消息 id，离开后不会被算成未读 */
export function markChatRead(key, lastMessageId) {
	if (!key) return
	const id = Number(lastMessageId) || 0
	if (id > 0) setSeenId(String(key), id)
}

/** 兼容旧调用：标记大厅已读，参数改为最后一条消息的 id */
export function markLobbyRead(lastMessageId) {
	markChatRead('lobby', lastMessageId)
}

/**
 * 直接用历史列表标记已读：取列表里最大的消息 id。
 * 比外部传 `list[0].id` 稳——不依赖后端排序，也不依赖字段一定叫 id。
 */
export function markChatReadFromList(key, list) {
	if (!key || !Array.isArray(list)) return
	let max = 0
	list.forEach((m) => {
		const id = msgIdOf(m)
		if (id > max) max = id
	})
	if (max > 0) setSeenId(String(key), max)
}

/** 取消息 id：后端字段可能叫 id / msgId / messageId，任一能取到就行 */
function msgIdOf(m) {
	if (!m) return 0
	const raw = m.id != null ? m.id : (m.msgId != null ? m.msgId : m.messageId)
	const n = Number(raw)
	return Number.isFinite(n) && n > 0 ? n : 0
}

function onIncoming(msg) {
	if (!msg) return
	// 服务端统一用 CHAT_MESSAGE 推送；没有 type 的消息也照常处理，避免版本差异导致整条被过滤
	if (msg.type && msg.type !== 'CHAT_MESSAGE') return
	// 兼容两种报文：{type,data} 包装 与 直接是消息体
	const d = msg.data && typeof msg.data === 'object' ? msg.data : msg
	if (d.type && d.type !== 'CHAT_MESSAGE') return
	const groupId = d.groupId != null ? String(d.groupId) : ''
	const chatType = Number(d.chatType || (groupId ? 2 : 0))
	const key = chatType === 1 ? 'lobby' : groupId
	if (!key) return
	const msgId = msgIdOf(d)
	// 自己发的消息不算未读（推送到的消息同样推水位，避免轮询再算一次）
	if (isMyMessage(d)) {
		if (msgId > 0) setSeenId(key, msgId)
		return
	}
	// 正在看的会话不算未读（聊天页自己会显示并滚到底）
	// 页面切到后台/其它页时必须不算"正在看"，否则消息会被静默吞掉
	const pageVisible = !(typeof document !== 'undefined' && document.hidden)
	const watching = pageVisible && activeSession === key
	if (watching) {
		if (msgId > 0) setSeenId(key, msgId)
		// 玩家正看着这个会话，之前积的未读也该立刻消掉
		clearUnread(key)
		return
	}
	// 没看这个会话：只累计未读，绝不能推进已读水位
	// （水位一旦推上去，历史对账会认为"已读"，未读数会被算成 0）
	addUnread(key, 1)
}

// ── 未读对账：以服务端历史 + 本地已读水位为准 ──
// 推送只负责"快"，这里负责"对"。任何一次推送丢失、订阅没建起来、断线重连，
// 都会在下一次对账时被修正；数字按消息 id 计算，重跑多少次结果都一样。

/**
 * 统计一个会话里 id 大于已读水位的他人消息条数。
 * 没有水位时（第一次算这个会话）把历史里所有非本人消息都算未读。
 *
 * @returns {boolean} 是否"真的拿到了这个会话的数据"。
 *   拿不到（接口失败/空列表）时必须返回 false —— 否则调用方会把「没数据」当成
 *   「0 条未读」写回去，把推送已经累计好的红点整个抹掉。
 */
function applySessionUnread(key, list, seen, out) {
	if (!Array.isArray(list)) return false
	const watermark = Number(seen[key] || 0)
	const items = list
		.filter((m) => msgIdOf(m) > 0)
		.sort((a, b) => msgIdOf(a) - msgIdOf(b))
	if (!items.length) {
		// 列表非空但一条都取不到 id：说明消息结构和预期不一致（字段改名/整包是字符串）。
		// 这时不能当成"0 条未读"静默返回，否则永远不会有红点，退化成按条数提示。
		if (!list.length) return false
		let fallback = 0
		list.forEach((m) => {
			if (m && typeof m === 'object' && isMyMessage(m)) return
			fallback++
		})
		if (fallback > 0) out[key] = fallback
		return true
	}
	if (watermark === 0) {
		// 没有已读缓存（新登录/换账号/本地被清）：历史里所有非本人消息都算未读，
		// 不做任何比较。注意这里刻意不写水位 —— 一旦写了，下一轮就变成"只算新增"，
		// 之前没读过的那些会被永久吞掉，数字会突然变少。
		let count = 0
		items.forEach((m) => { if (!isMyMessage(m)) count++ })
		if (count > 0) out[key] = count
		return true
	}
	// 有已读缓存：只统计比它新的他人消息
	let count = 0
	items.forEach((m) => {
		if (msgIdOf(m) <= watermark) return
		if (isMyMessage(m)) return
		count++
	})
	if (count > 0) out[key] = count
	return true
}

/**
 * 玩家此刻正停在这个会话上（聊天页打开着、页面可见）：
 * 对账时直接把水位对齐到最新，并把这个会话的未读清掉。
 * 这样即使聊天页某次 markRead 没调到（比如历史接口慢/失败），
 * 只要人还看着，就不会被算成未读。
 */
function advanceIfWatching(key, list, out, force) {
	const k = String(key)
	if (!force) {
		if (String(activeSession) !== k) return
		if (typeof document !== 'undefined' && document.hidden) return
	}
	let max = 0
	;(list || []).forEach((m) => {
		const id = msgIdOf(m)
		if (id > max) max = id
	})
	if (max <= 0) return
	setSeenId(k, max)
	if (out) delete out[k]
}

export function syncUnreadNow() {
	if (!watcherStarted || !isLoggedIn()) return Promise.resolve()
	return syncUnreadOnce()
}

async function syncUnreadOnce() {
	if (syncing || !isLoggedIn() || !wsClient.isConnected()) return
	if (typeof document !== 'undefined' && document.hidden) return
	syncing = true
	try {
		const seen = readSeenMap()
		const prev = readMap()
		const next = {}
		let ok = 0
		// 本轮有没有请求失败：有任何一路没拿到数据，就先别结束「升级首轮对齐」
		let partial = false
		const probe = { hall: -1, ids: [], g: {}, err: '' }

		const hall = await request('hallHistory', { limit: 50 }, 8000).catch((e) => {
			probe.err = 'hall:' + (e && e.message)
			return null
		})
		if (Array.isArray(hall)) {
			ok++
			probe.hall = hall.length
			const m0 = hall[0]
			probe.s0 = !m0 ? 'empty' : (typeof m0 === 'string' ? 'str' : Object.keys(m0).join(','))
			if (!applySessionUnread('lobby', hall, seen, next) && prev.lobby) next.lobby = prev.lobby
			advanceIfWatching('lobby', hall, next, legacyAlign)
		} else {
			partial = true
			if (prev.lobby) next.lobby = prev.lobby
		}

		const groups = await request('myGroups', {}, 8000).catch(() => null)
		const ids = []
		if (Array.isArray(groups)) {
			ok++
			groups.forEach((g) => {
				const id = g && (g.id != null ? g.id : g.groupId)
				if (id != null && String(id) !== '') ids.push(String(id))
			})
			writeCachedGroupIds(ids)
		} else {
			partial = true
			readCachedGroupIds().forEach((id) => ids.push(String(id)))
		}
		probe.ids = ids.slice()

		for (let i = 0; i < ids.length; i++) {
			const id = ids[i]
			const list = await request('history', { groupId: Number(id), limit: 20 }, 8000).catch(() => null)
			if (Array.isArray(list)) {
				ok++
				probe.g[id] = list.length
				if (!applySessionUnread(id, list, seen, next) && prev[id]) next[id] = prev[id]
				advanceIfWatching(id, list, next, legacyAlign)
			} else {
				partial = true
				if (prev[id]) next[id] = prev[id]
			}
		}

		// 两次请求都失败说明网络/会话异常，保留原数字，别把界面清空
		if (!ok) { lastProbe = probe; return }
		// 只有一轮全部拿到数据，才算「升级对齐」完成；否则下一轮继续对齐
		if (!partial) legacyAlign = false
		lastSyncAt = Date.now()
		lastProbe = probe
		writeMap(next)
	} finally {
		syncing = false
	}
}

/**
 * 排下一轮对账（递归 setTimeout 而非 setInterval：每轮间隔带随机抖动）。
 * 页面在后台时这一轮直接跳过（不发请求），但仍会把下一轮排上，
 * 回到前台后最迟一个间隔内就会重新对齐。
 */
function scheduleUnreadSync() {
	if (!watcherStarted) return
	if (syncTimer) clearTimeout(syncTimer)
	const wait = UNREAD_SYNC_MS + Math.floor(Math.random() * UNREAD_SYNC_JITTER_MS)
	syncTimer = setTimeout(() => {
		syncTimer = null
		if (!watcherStarted) return
		if (isLoggedIn() && !(typeof document !== 'undefined' && document.hidden)) {
			Promise.resolve(syncUnreadOnce()).catch(() => {})
		}
		scheduleUnreadSync()
	}, wait)
}

function startUnreadSync() {
	if (syncTimer) return
	scheduleUnreadSync()
}

function stopUnreadSync() {
	if (syncTimer) { clearTimeout(syncTimer); syncTimer = null }
}

function subscribeGroup(id) {
	const key = String(id)
	if (!key || key === 'undefined' || key === 'null' || offGroup[key]) return
	offGroup[key] = wsClient.subscribe(DEST.GROUP_TOPIC + key, onIncoming)
}

function readCachedGroupIds() {
	try {
		// 同样：适配层读出来可能已经是数组，别再 JSON.parse
		const arr = parseStored(storeGet(GROUP_IDS_KEY), null)
		return Array.isArray(arr) ? arr : []
	} catch (error) {
		return []
	}
}

function writeCachedGroupIds(ids) {
	try {
		uni.setStorageSync(GROUP_IDS_KEY, JSON.stringify(ids || []))
	} catch (error) {}
}

/**
 * 拉群列表并订阅。
 * 群消息的未读完全依赖群频道订阅，所以这里不能"失败一次就永久放弃"：
 * WebSocket 刚连上时后台接口可能还没就绪，一次失败就会让玩家整个会话收不到群消息。
 */
function loadGroupsAndSubscribe() {
	if (groupLoadTimer) { clearTimeout(groupLoadTimer); groupLoadTimer = null }
	if (!isLoggedIn()) return
	if (!wsClient.isConnected()) { scheduleGroupRetry(); return }
	const seq = bootSeq
	request('myGroups', {}, 6000).then((list) => {
		if (seq !== bootSeq) return
		groupLoadAttempt = 0
		const groups = Array.isArray(list) ? list : []
		const ids = []
		groups.forEach((g) => {
			const id = g && (g.id != null ? g.id : g.groupId)
			if (id != null) ids.push(String(id))
			subscribeGroup(id)
		})
		writeCachedGroupIds(ids)
	}).catch(() => {
		if (seq !== bootSeq) return
		scheduleGroupRetry()
	})
}

function scheduleGroupRetry() {
	if (groupLoadAttempt >= GROUP_RETRY_MAX || !isLoggedIn()) return
	groupLoadAttempt++
	if (groupLoadTimer) clearTimeout(groupLoadTimer)
	groupLoadTimer = setTimeout(() => {
		groupLoadTimer = null
		if (isLoggedIn() && wsClient.isConnected()) loadGroupsAndSubscribe()
	}, GROUP_RETRY_DELAY_MS)
}

/** 先用上次成功拉到并缓存的群 id 订阅，保证"本次拉列表失败"也不会漏群消息 */
function subscribeCachedGroups() {
	readCachedGroupIds().forEach((id) => subscribeGroup(id))
}

function ensureAck() {
	if (offAck) return
	offAck = wsClient.subscribe(DEST.CHAT_ACK, onAck)
}

function teardown() {
	bootSeq++
	stopUnreadSync()
	if (offHall) { offHall(); offHall = null }
	if (offAck) { offAck(); offAck = null }
	if (groupLoadTimer) { clearTimeout(groupLoadTimer); groupLoadTimer = null }
	groupLoadAttempt = 0
	Object.keys(offGroup).forEach((k) => { if (offGroup[k]) offGroup[k]() })
	offGroup = {}
	Object.keys(pending).forEach((k) => clearTimeout(pending[k].timer))
	pending = {}
	hallSubscribedSiteId = null
	hallSiteId = 0
}

function subscribeHall(force) {
	const site = hallSiteId > 0 ? hallSiteId : 0
	if (!force && hallSubscribedSiteId === site) return
	if (offHall) offHall()
	offHall = wsClient.subscribe(DEST.HALL_TOPIC + site, onIncoming)
	hallSubscribedSiteId = site
}

/**
 * 建立/重建订阅。必须可在连接建立后重复调用：
 * App 启动时 WebSocket 往往还没连上，此时 mySiteId/myGroups 请求都会失败，
 * 若用「已订阅就 return」的守卫，连上后就永远拿不到正确站点的大厅和群订阅。
 */
function bootstrap() {
	if (!isLoggedIn()) return
	ensureAck()
	bootSeq++
	fetchHallSite(0)
	// 先按上次缓存的群订阅，再拉最新名单补齐：拉取失败也不会整段时间收不到群消息
	subscribeCachedGroups()
	loadGroupsAndSubscribe()
	// 推送之外再加一层定时对账：订阅/站点/断线任一出问题，数字仍会被修正过来
	startUnreadSync()
	syncUnreadNow()
}

/**
 * 取玩家所属站点并订阅对应大厅。
 * 站点拿不到时会重试几次：后端要按「玩家 -> 代理 -> 绑定站点」回落查询，
 * 一次超时就把订阅钉死在 hall/0 的话，后台按真实站点推送的大厅消息将永远收不到。
 */
function fetchHallSite(attempt) {
	const seq = bootSeq
	request('mySiteId', {}, 6000).then((sid) => {
		if (seq !== bootSeq || !isLoggedIn()) return
		const n = Number(sid)
		const site = Number.isFinite(n) && n > 0 ? n : 0
		if (site > 0) {
			hallSiteId = site
			subscribeHall(true)
			return
		}
		retryHallSite(attempt + 1)
	}).catch(() => {
		if (seq !== bootSeq) return
		retryHallSite(attempt + 1)
	})
}

function retryHallSite(attempt) {
	if (attempt > 5 || !isLoggedIn()) {
		// 实在拿不到站点：先保持默认大厅订阅，重连时还会再刷一次
		if (hallSubscribedSiteId == null) subscribeHall(true)
		return
	}
	setTimeout(() => {
		if (isLoggedIn() && wsClient.isConnected()) fetchHallSite(attempt)
	}, 4000)
}

/**
 * App 启动时调用一次。登录/重连后自动(重)建订阅，登出后释放。
 */
/**
 * 调试面板：地址栏带 ?chatdbg=1 时在左下角显示未读相关实时状态。
 * 只看不写，不影响业务；排查完可以一直留着。
 */
function installDebugOverlay() {
	if (typeof document === 'undefined' || !document.body) return
	if (document.getElementById('chat-dbg')) return
	const box = document.createElement('div')
	box.id = 'chat-dbg'
	box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;background:rgba(0,0,0,.85);color:#4ade80;font:11px/1.5 monospace;padding:6px 8px;border-radius:6px;max-width:94vw;white-space:pre-wrap;pointer-events:none'
	document.body.appendChild(box)
	const tick = () => {
		let st = false
		try {
			uni.setStorageSync('__chat_dbg_probe', '1')
			st = String(uni.getStorageSync('__chat_dbg_probe')) === '1'
		} catch (error) {}
		box.textContent = JSON.stringify({
			ws: wsClient.isConnected(),
			login: isLoggedIn(),
			unread: readMap(),
			seen: readSeenMap(),
			site: hallSiteId,
			groups: Object.keys(offGroup),
			sync: lastSyncAt ? Math.round((Date.now() - lastSyncAt) / 1000) + 's前' : '未跑过',
			st,
			probe: lastProbe
		})
	}
	tick()
	setInterval(tick, 1000)
}

export function startChatNotificationWatcher() {
	if (watcherStarted) return
	watcherStarted = true
	// 老版本的已读水位不可信，升级后清一次，保证未读能重新算出来
	migrateSeenOnce()
	if (typeof location !== 'undefined' && /[?&]chatdbg=1/.test(location.search)) installDebugOverlay()

	// 登录态变化：登出清订阅与未读，登录重建
	offAuth = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => {
		if (!isLoggedIn()) {
			teardown()
			activeSession = ''
			clearAllUnread()
			clearSeenMap()
			writeCachedGroupIds([])
		} else {
			bootstrap()
		}
	})

	offStatus = wsClient.onStatus((st) => {
		if (st.status === 'connected' || st.status === 'reconnected') {
			bootstrap()
		}
	})

	// 切回前台立刻对账一次：后台期间推送可能被浏览器挂起
	if (typeof document !== 'undefined') {
		offVisible = () => { if (!document.hidden) syncUnreadNow() }
		document.addEventListener('visibilitychange', offVisible)
	}

	bootstrap()
}

function migrateSeenOnce() {
	let cur = ''
	try { cur = String(storeGet(SEEN_VERSION_KEY) || '') } catch (error) {}
	// storage 不可用时版本号永远读不到，靠内存标记避免每次启动都清一遍
	if (cur === SEEN_VERSION || MEM.seenVer === SEEN_VERSION) return
	// 先写版本号，写成功才清旧水位：写不进去还照清的话，每次刷新都会把
	// 已读位置抹掉，玩家就会看到"明明读过、刷新又变未读"。
	if (!storeSet(SEEN_VERSION_KEY, SEEN_VERSION)) return
	MEM.seenVer = SEEN_VERSION
	MEM.seen = {}
	MEM.unread = {}
	storeRemove(SEEN_KEY)
	storeRemove(UNREAD_KEY)
	// 旧版本的水位不可信：这一轮先把水位对齐到最新，不再按历史重算（否则玩家会看到一屏旧未读）
	legacyAlign = true
}

export function stopChatNotificationWatcher() {
	if (!watcherStarted) return
	watcherStarted = false
	if (offAuth) { offAuth(); offAuth = null }
	if (offStatus) { offStatus(); offStatus = null }
	if (offVisible && typeof document !== 'undefined') {
		document.removeEventListener('visibilitychange', offVisible)
		offVisible = null
	}
	teardown()
}
