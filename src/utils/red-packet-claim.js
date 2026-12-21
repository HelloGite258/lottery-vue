import { queryRedPacket, claimRedPacket } from '@/api/red-packet.js'
import { patchRedPacketStore, redPacketStore } from '@/store/red-packet-store.js'
import { isLoggedIn, getAuthSession } from '@/utils/auth-storage.js'
import { navigateToLogin } from '@/utils/auth-navigation.js'
import { refreshGlobalUserInfo } from '@/store/global-state.js'

// 邀请红包领取流程（对齐 brazil-f-f 的 utils/red-packet-claim.ts）。
//
// 完整链路：
//   1. 分享链接带 ?hb=序列号 落地 → captureRedPacketFromUrl() 存进 localStorage
//   2. 未登录 → 弹登录/注册；登录/注册成功后 auth-submit 里再调 tryShowRedPacketPopup()
//   3. 已登录 → queryRedPacket() 查状态：claimed=true 直接展示金额；否则等用户点开
//   4. 用户点红包 → claimRedPacket() 领取 → 刷新余额
//
// 序列号只在「确认失效」时才清掉：401/4011/4012/4013（登录态问题）和 1127（已领过）
// 都要保留，否则用户登录完回来红包就没了。

const STORAGE_KEY = 'hb'
const KEEP_SERIAL_CODES = ['401', '4011', '4012', '4013', '1127']

let shown = false
let querying = false
let pageReady = false
let pendingShow = false

function readSerial() {
	try {
		return localStorage.getItem(STORAGE_KEY) || ''
	} catch (error) {
		return ''
	}
}

function writeSerial(serial) {
	try {
		if (serial) localStorage.setItem(STORAGE_KEY, serial)
		else localStorage.removeItem(STORAGE_KEY)
	} catch (error) {}
}

function readErrorCode(error) {
	if (!error) return ''
	const code = error.code != null ? error.code : (error.data && error.data.code)
	return String(code == null ? '' : code)
}

// 参考项目兼容三种包裹层（res.data.data / res.data / res），取到带 claimed 的那层
function resolveQueryPayload(res) {
	const candidates = [res && res.data, res, res && res.result && res.result.data]
	for (let i = 0; i < candidates.length; i += 1) {
		const item = candidates[i]
		if (item && typeof item === 'object' && ('claimed' in item || 'claimAmount' in item)) {
			return item
		}
	}
	return res && res.data
}

function isAlreadyClaimed(data) {
	const flag = data && data.claimed
	return flag === true || flag === 1 || flag === '1' || flag === 'true'
}

/**
 * 从地址栏（query 和 hash query 都认）读 hb
 */
export function getHbFromUrl() {
	if (typeof window === 'undefined' || !window.location) return ''
	try {
		const href = decodeURIComponent(window.location.href)
		const match = href.match(/[?&]hb=([^&%#]+)/)
		if (match && match[1]) return match[1]
		return new URL(window.location.href).searchParams.get('hb') || ''
	} catch (error) {
		return ''
	}
}

function revealPopup() {
	if (pageReady) {
		patchRedPacketStore({ show: true })
		pendingShow = false
		return
	}
	// 壳层还没挂好（首屏加载层还盖着），先记着，等 setRedPacketPageReady()
	pendingShow = true
	patchRedPacketStore({ show: false })
}

/**
 * 壳层就绪（对齐参考项目 Main.vue 的 loading 结束后调用）
 */
export function setRedPacketPageReady() {
	pageReady = true
	if (pendingShow || redPacketStore.opened) {
		patchRedPacketStore({ show: true })
		pendingShow = false
		return
	}
	tryShowRedPacketPopup()
}

export function saveRedPacketSerial(serial) {
	if (!serial) return
	writeSerial(String(serial))
}

/**
 * 落地时把地址栏的 hb 存下来。
 * @param {(name: string) => string} [getParam] 可选，App 启动参数读取器
 */
export function captureRedPacketFromUrl(getParam) {
	let serial = ''
	if (typeof getParam === 'function') serial = getParam('hb') || ''
	if (!serial) serial = getHbFromUrl()
	if (serial) {
		// 换了一个新红包码，之前查过的状态作废
		shown = false
		saveRedPacketSerial(serial)
	}
	return serial
}

export function hasPendingRedPacket() {
	return !!readSerial()
}

/**
 * 有序列号就查状态并弹层。未登录先弹登录/注册。
 */
export function tryShowRedPacketPopup() {
	const serial = getHbFromUrl() || readSerial()
	if (!serial) return

	if (!isLoggedIn(getAuthSession())) {
		navigateToLogin({})
		return
	}
	if (querying) return
	if (shown && redPacketStore.show) return

	querying = true
	queryRedPacket(serial)
		.then((res) => {
			const data = resolveQueryPayload(res)
			shown = true
			const patch = { claiming: false }
			if (isAlreadyClaimed(data)) {
				patch.opened = true
				patch.amount = (data && data.claimAmount != null) ? data.claimAmount : ''
			} else {
				patch.opened = false
				patch.amount = ''
			}
			patchRedPacketStore(patch)
			revealPopup()
		})
		.catch((error) => {
			// 序列号确认失效（码为空/无效/未开始/已结束/已抢完/非本站）才丢掉，
			// 登录态问题和「已领过」要留着，否则登录完回来红包就没了
			const code = readErrorCode(error)
			if (KEEP_SERIAL_CODES.indexOf(code) === -1) writeSerial('')
		})
		.finally(() => {
			querying = false
		})
}

/**
 * 领取。成功后清掉本地序列号并刷新余额。
 * @returns {Promise<number|string>} 领取到的金额
 */
export function claimPendingRedPacket() {
	const serial = readSerial() || getHbFromUrl()
	if (!serial) return Promise.reject(new Error('empty'))

	return claimRedPacket(serial)
		.then((data) => {
			writeSerial('')
			// 派彩到账要等后端落账，稍等一下再拉余额
			setTimeout(() => {
				refreshGlobalUserInfo({ force: true }).catch(() => {})
			}, 400)
			return data && data.claimAmount != null ? data.claimAmount : data
		})
		.catch((error) => {
			const code = readErrorCode(error)
			if (KEEP_SERIAL_CODES.indexOf(code) === -1) writeSerial('')
			throw error
		})
}

/**
 * 关掉弹层：本地序列号作废，地址栏的 hb 也擦掉，避免刷新又弹一次
 */
export function dismissRedPacketFromUrl() {
	writeSerial('')
	if (typeof window === 'undefined' || !window.location || !window.history) return
	try {
		const url = new URL(window.location.href)
		let dirty = false
		if (url.searchParams.has('hb')) {
			url.searchParams.delete('hb')
			dirty = true
		}
		const hashQueryIndex = url.hash.indexOf('?')
		if (hashQueryIndex !== -1) {
			const hashPath = url.hash.slice(0, hashQueryIndex)
			const hashParams = new URLSearchParams(url.hash.slice(hashQueryIndex + 1))
			if (hashParams.has('hb')) {
				hashParams.delete('hb')
				dirty = true
			}
			const hashQuery = hashParams.toString()
			url.hash = hashQuery ? `${hashPath}?${hashQuery}` : hashPath
		}
		if (dirty) window.history.replaceState(window.history.state, '', url.toString())
	} catch (error) {}
}
