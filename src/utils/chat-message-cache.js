/**
 * 聊天消息本地缓存（按会话 key 存最近 200 条原始消息）。
 *
 * <pre>
 * 为什么要有：
 *   聊天页没有 keep-alive，离开就卸载，原来每次进来都要向服务端拉 200 条
 *   （WS action → Redis ZREVRANGE 200 + JSON 序列化，约 60~100KB），
 *   人一多就是纯浪费。现在先渲染本地缓存（0 请求、秒开），
 *   再用 sinceScore 只补增量，正常只有 0~几条。
 *
 * 存的是「服务端原始消息对象」而不是渲染后的对象：
 *   发送者名称、时间格式都由页面按当前语言重新渲染，缓存不该把中文/西语固化下来。
 *
 * TTL 24 小时，与服务端 Redis 消息保留时长对齐；过期的直接丢弃。
 * </pre>
 */
const PREFIX = 'chat.cache.v1:'
const TTL_MS = 24 * 60 * 60 * 1000
/** 与服务端大厅上限一致，群聊也只缓存这么多，避免 localStorage 膨胀 */
const MAX = 200

function storageGet(key) {
	try {
		return uni.getStorageSync(key)
	} catch (e) {
		return ''
	}
}

function storageSet(key, value) {
	try {
		uni.setStorageSync(key, value)
	} catch (e) {
		// 存储满/隐私模式：缓存失败不影响聊天，直接放弃
	}
}

function storageRemove(key) {
	try {
		uni.removeStorageSync(key)
	} catch (e) {}
}

/** @return 原始消息数组（旧→新），没有缓存或已过期返回 null */
export function readThreadCache(key) {
	if (!key) return null
	const raw = storageGet(PREFIX + key)
	if (!raw) return null
	try {
		const data = typeof raw === 'string' ? JSON.parse(raw) : raw
		if (!data || !Array.isArray(data.list) || !data.t) return null
		if (Date.now() - Number(data.t) > TTL_MS) {
			storageRemove(PREFIX + key)
			return null
		}
		return data.list
	} catch (e) {
		storageRemove(PREFIX + key)
		return null
	}
}

/** 写入缓存（只保留最后 MAX 条） */
export function writeThreadCache(key, list) {
	if (!key || !Array.isArray(list) || !list.length) return
	const tail = list.length > MAX ? list.slice(list.length - MAX) : list
	storageSet(PREFIX + key, JSON.stringify({ t: Date.now(), list: tail }))
}

export function removeThreadCache(key) {
	if (key) storageRemove(PREFIX + key)
}

/** 缓存里最新一条消息的发送毫秒（增量拉取的起点） */
export function latestScore(list) {
	let max = 0
	;(list || []).forEach((d) => {
		const s = Number(d && (d.sendTime || d.time)) || 0
		if (s > max) max = s
	})
	return max
}

/** 删掉缓存里的某条消息（后台删消息时同步，避免刷新后又冒出来） */
export function removeCachedMessage(key, id) {
	const list = readThreadCache(key)
	if (!list || !list.length) return
	const next = list.filter((d) => String((d && d.id) || '') !== String(id))
	if (next.length) writeThreadCache(key, next)
	else removeThreadCache(key)
}
