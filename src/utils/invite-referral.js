import { reportPromoVisit } from '@/api/promo.js'

// 推广来源单槽位：一次只保留最后点击的那个链接。
// 四种来源共用一个槽位是刻意的——用户先点短信链接、又点业务员链接时，
// 分开存会让"哪个更新"这个信息丢失，注册时只能靠固定优先级瞎猜。
export const INVITE_PROMO_SOURCE_KEY = 'invite_promo_source'
export const PROMO_VISIT_MARK_KEY = 'promo_visit_marks'

// 兼容老版本：三个独立 key，首次读取时迁移进单槽位
export const INVITE_REFERRAL_KEY = 'invite_referral_code'
export const INVITE_AGENT_CODE_KEY = 'invite_agent_code'
export const INVITE_WORKER_ID_KEY = 'invite_worker_id'

export const PROMO_SOURCE_INV = 'inv'
export const PROMO_SOURCE_IC = 'ic'
export const PROMO_SOURCE_SC = 'sc'
export const PROMO_SOURCE_IA = 'ia'

// 同一个 url 同时带多个参数时的取值顺序，与后端注册归属判定保持一致
const SOURCE_PRIORITY = [PROMO_SOURCE_INV, PROMO_SOURCE_IC, PROMO_SOURCE_SC, PROMO_SOURCE_IA]

// 归因窗口 30 天，避免几个月前点过的链接一直压着新的
const SOURCE_TTL = 30 * 24 * 60 * 60 * 1000

const MAX_VISIT_MARKS = 50

// 打点请求在途标记，防止同一次启动里多个入口并发上报
const pendingVisits = {}

function normalizeCode(value) {
	// 不能让追加的追踪参数混进邀请码，例如：inv=5?utm_source=facebook
	return String(value || '').split(/[?&#]/, 1)[0].trim().replace(/[^\w-]/g, '')
}

function normalizeNumericCode(value) {
	const normalized = String(value || '').trim()
	return /^\d{1,19}$/.test(normalized) ? normalized : ''
}

// inv/ic 是数据库自增 id，必须是纯数字；ia/sc 允许字母
function normalizeByType(type, value) {
	if (type === PROMO_SOURCE_INV || type === PROMO_SOURCE_IC) return normalizeNumericCode(value)
	return normalizeCode(value)
}

function createTolerantSearchParams(source) {
	const raw = String(source || '')
	const queryIndex = raw.indexOf('?')
	if (queryIndex === -1) return new URLSearchParams()
	// 有些推广平台会在已有 query 的链接后再拼一个 "?"，把多余的 "?" 当成 "&"
	return new URLSearchParams(raw.slice(queryIndex + 1).replace(/\?/g, '&'))
}

function readStorage(key) {
	try {
		return uni.getStorageSync(key)
	} catch (error) {
		return ''
	}
}

function writeStorage(key, value) {
	try {
		uni.setStorageSync(key, value)
	} catch (error) {}
}

function removeStorage(key) {
	try {
		uni.removeStorageSync(key)
	} catch (error) {}
}

function migrateLegacySource() {
	const legacy = [
		{ type: PROMO_SOURCE_INV, code: normalizeByType(PROMO_SOURCE_INV, readStorage(INVITE_REFERRAL_KEY)) },
		{ type: PROMO_SOURCE_IC, code: normalizeByType(PROMO_SOURCE_IC, readStorage(INVITE_WORKER_ID_KEY)) },
		{ type: PROMO_SOURCE_IA, code: normalizeByType(PROMO_SOURCE_IA, readStorage(INVITE_AGENT_CODE_KEY)) }
	]
	removeStorage(INVITE_REFERRAL_KEY)
	removeStorage(INVITE_WORKER_ID_KEY)
	removeStorage(INVITE_AGENT_CODE_KEY)

	// 老数据分不出先后，按与后端一致的优先级挑一个
	const picked = legacy.find((item) => item.code)
	if (!picked) return null
	const source = { type: picked.type, code: picked.code, ts: Date.now() }
	writeStorage(INVITE_PROMO_SOURCE_KEY, JSON.stringify(source))
	return source
}

/**
 * 当前生效的推广来源，过期或非法返回 null
 */
export function getPromoSource() {
	const raw = readStorage(INVITE_PROMO_SOURCE_KEY)
	if (!raw) return migrateLegacySource()

	let source = null
	try {
		source = typeof raw === 'string' ? JSON.parse(raw) : raw
	} catch (error) {
		removeStorage(INVITE_PROMO_SOURCE_KEY)
		return null
	}
	if (!source || SOURCE_PRIORITY.indexOf(source.type) === -1) {
		removeStorage(INVITE_PROMO_SOURCE_KEY)
		return null
	}
	const code = normalizeByType(source.type, source.code)
	if (!code) {
		removeStorage(INVITE_PROMO_SOURCE_KEY)
		return null
	}
	const ts = Number(source.ts) || 0
	if (ts && Date.now() - ts > SOURCE_TTL) {
		removeStorage(INVITE_PROMO_SOURCE_KEY)
		return null
	}
	return { type: source.type, code, ts }
}

/**
 * 覆盖式写入：最后点的链接赢
 */
export function savePromoSource(type, code) {
	const normalized = normalizeByType(type, code)
	if (!normalized || SOURCE_PRIORITY.indexOf(type) === -1) return null
	const source = { type, code: normalized, ts: Date.now() }
	writeStorage(INVITE_PROMO_SOURCE_KEY, JSON.stringify(source))

	// 与 brazil-f-f 对齐：ia / ic 额外写一份裸 localStorage 键，
	// api/request.js 的 buildPromoHeader 直接读这两个键拼 X-IA / X-IC 请求头
	// （后端白名单只放行了这两个渠道头，inv / sc 走 /user/promo/visit 打点）。
	syncPromoHeaderKeys(type, normalized)
	return source
}

function syncPromoHeaderKeys(type, code) {
	// #ifdef H5
	try {
		if (typeof localStorage === 'undefined') return
		if (type === PROMO_SOURCE_IA) localStorage.setItem('ia', code)
		else if (type === PROMO_SOURCE_IC) localStorage.setItem('ic', code)
	} catch (error) {}
	// #endif
}

function readVisitMarks() {
	const raw = readStorage(PROMO_VISIT_MARK_KEY)
	if (!raw) return []
	try {
		const marks = typeof raw === 'string' ? JSON.parse(raw) : raw
		return Array.isArray(marks) ? marks : []
	} catch (error) {
		return []
	}
}

/**
 * 打点。同一个 type:code 在本设备只上报一次，换了码就再报一次——
 * 与后端 ip+设备号 的去重口径一致。上报失败不落标记，下次进来会自动补
 */
function reportVisitOnce(source) {
	if (!source) return
	const mark = `${source.type}:${source.code}`
	if (pendingVisits[mark]) return
	const marks = readVisitMarks()
	if (marks.indexOf(mark) !== -1) return

	pendingVisits[mark] = true
	const payload = {}
	payload[source.type] = source.code
	Promise.resolve()
		.then(() => reportPromoVisit(payload))
		.then(() => {
			const latest = readVisitMarks()
			if (latest.indexOf(mark) === -1) {
				latest.push(mark)
				writeStorage(PROMO_VISIT_MARK_KEY, JSON.stringify(latest.slice(-MAX_VISIT_MARKS)))
			}
		})
		.catch(() => {})
		.then(() => {
			delete pendingVisits[mark]
		})
}

function captureFromParams(params) {
	if (!params) return null
	const getParam = typeof params.get === 'function'
		? (key) => params.get(key)
		: (key) => params[key]

	// 一次落地正常只带一个参数；真带了多个就按优先级取一个，
	// 打点也只打这一个，否则点击数会虚高、和注册数对不上
	for (let i = 0; i < SOURCE_PRIORITY.length; i += 1) {
		const type = SOURCE_PRIORITY[i]
		const code = normalizeByType(type, getParam(type))
		if (code) return savePromoSource(type, code)
	}
	return null
}

/**
 * 从启动参数和 url 捕获推广来源，捕获到新来源时顺带打点。
 * @returns {string} 玩家转介码（inv），供注册页预填邀请码用；其它来源返回空串
 */
export function captureInviteReferralFromUrl(options = {}) {
	let captured = captureFromParams(options)

	// #ifdef H5
	if (typeof window !== 'undefined' && window.location) {
		const candidates = [
			window.location.search || '',
			window.location.hash && window.location.hash.indexOf('?') !== -1
				? window.location.hash.slice(window.location.hash.indexOf('?'))
				: ''
		]
		for (let i = 0; i < candidates.length; i += 1) {
			const capturedFromUrl = captureFromParams(createTolerantSearchParams(candidates[i]))
			if (capturedFromUrl) captured = capturedFromUrl
		}
	}
	// #endif

	if (captured) reportVisitOnce(captured)

	const source = captured || getPromoSource()
	return source && source.type === PROMO_SOURCE_INV ? source.code : ''
}

/**
 * 玩家转介码（inv）。注册页用它预填并锁定邀请码输入框，
 * 其它来源不该占用这个输入框，所以返回空串
 */
export function getInviteReferralCode() {
	const source = getPromoSource()
	return source && source.type === PROMO_SOURCE_INV ? source.code : ''
}

/**
 * 注册参数。单槽位保证四个字段里最多只有一个有值，
 * 后端不需要再靠优先级去猜哪个才是本次生效的来源
 */
export function getInviteRegistrationParams() {
	const params = { father1: '', inviteCode: '', workerId: '', promoCode: '' }
	const source = getPromoSource()
	if (!source) return params
	if (source.type === PROMO_SOURCE_INV) params.father1 = source.code
	else if (source.type === PROMO_SOURCE_IC) params.workerId = source.code
	else if (source.type === PROMO_SOURCE_IA) params.inviteCode = source.code
	else if (source.type === PROMO_SOURCE_SC) params.promoCode = source.code
	return params
}

export function clearInviteReferralCode() {
	const source = getPromoSource()
	if (source && source.type === PROMO_SOURCE_INV) {
		removeStorage(INVITE_PROMO_SOURCE_KEY)
	}
}

export function clearInviteRegistrationParams() {
	removeStorage(INVITE_PROMO_SOURCE_KEY)
	removeStorage(INVITE_REFERRAL_KEY)
	removeStorage(INVITE_AGENT_CODE_KEY)
	removeStorage(INVITE_WORKER_ID_KEY)

	// #ifdef H5
	if (typeof window !== 'undefined' && window.location && window.history && window.history.replaceState) {
		const url = new URL(window.location.href)
		SOURCE_PRIORITY.forEach((key) => url.searchParams.delete(key))
		const hashQueryIndex = url.hash.indexOf('?')
		if (hashQueryIndex !== -1) {
			const hashPath = url.hash.slice(0, hashQueryIndex)
			const hashParams = new URLSearchParams(url.hash.slice(hashQueryIndex + 1))
			SOURCE_PRIORITY.forEach((key) => hashParams.delete(key))
			const hashQuery = hashParams.toString()
			url.hash = hashQuery ? `${hashPath}?${hashQuery}` : hashPath
		}
		window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
	}
	// #endif
}
