// 闲置重置：客户离开（切后台/关标签）超过 IDLE_RESET_MS 后再次打开时，
// 不恢复上次浏览的页面/底部 tab，一律回到首页。
// 原理：前台期间定时记录「最后活跃时间」，切后台时再记一次（闲置起点）；
// App 启动/回前台时对比该时间，超时则归位 home tab 并 reLaunch 首页。
import { saveAppActiveTab, getAppActiveTab } from '@/utils/tab-navigation.js'

const LAST_ACTIVE_KEY = 'appLastActiveAt'
const IDLE_RESET_MS = 60 * 60 * 1000 // 1 小时
const TOUCH_INTERVAL_MS = 5 * 60 * 1000 // 前台心跳：每 5 分钟续一次，防止长会话被误判为闲置

let touchTimer = null
let bootRouteResetDone = false

// 独立投放页/带推广参数的深链:闲置重置对它们一律不生效(启动改写和运行期 reLaunch 都豁免)
const STANDALONE_ROUTES = ['/q/', '/solo/', '/results-history/']

function isStandaloneLandingHash(hash) {
	const text = String(hash || '')
	for (let i = 0; i < STANDALONE_ROUTES.length; i++) {
		if (text.indexOf(STANDALONE_ROUTES[i]) !== -1) return true
	}
	return /[?&](quick=1|solo=1|ia=|ic=|inv=|sc=)/.test(text)
}

// main.js 阶段 uni 存储 API 可能未就绪，直接读 localStorage 兜底
// （uni H5 的 setStorageSync 可能把值包成 JSON，如 {"type":"number","data":175...}，做模糊提取）
function readLastActiveAtBoot() {
	try {
		if (typeof uni !== 'undefined' && uni.getStorageSync) {
			const value = Number(uni.getStorageSync(LAST_ACTIVE_KEY))
			if (value > 0) return value
		}
	} catch (error) {}
	try {
		if (typeof localStorage !== 'undefined') {
			const raw = localStorage.getItem(LAST_ACTIVE_KEY)
			const digits = raw ? String(raw).match(/\d{10,}/) : null
			if (digits) return Number(digits[0])
		}
	} catch (error) {}
	return 0
}

// H5 专用：在 main.js 里、框架创建路由之前调用。
// 闲置超时（或本地无活跃记录，视为过期，如首次访问/缓存被清）时，
// 直接把初始 hash 改写回首页，让框架一开始就以首页为初始路由——
// 避免 onLaunch 里 setTimeout + reLaunch 与初始路由加载竞速导致的静默失败。
export function applyIdleResetOnH5Boot() {
	// #ifdef H5
	try {
		if (typeof location === 'undefined') return
		const bootHash = String(location.hash || '')
		// 营销落地深链豁免:快捷短链跳转器(pages/q)、独立投放页(solo 投注/开奖历史)、
		// 带 quick/推广参数(ia/ic/inv/sc)的链接——都是用户明确点击进入的投放链接,
		// 即使闲置超时也不能劫持回首页,否则渠道链路首访即失效
		if (isStandaloneLandingHash(bootHash)) return
		const last = readLastActiveAtBoot()
		// 只有"确实有过活跃记录且已超时"才改写;首次访问(无记录)当前 hash 就是用户刚点的链接,
		// 不存在"恢复上次页面"的问题,必须尊重 —— 之前把无记录也当过期,深链首访会被劫持到首页,
		// 刷新后(记录已写入)才正常,与运行期 checkIdleReset 的口径(last > 0 &&)也不一致
		const expired = last > 0 && Date.now() - last >= IDLE_RESET_MS
		if (!expired) return
		// 标记已处理，onLaunch 的 checkIdleReset 只需归位底部 tab，不再重复 reLaunch
		bootRouteResetDone = true
		const path = String(location.pathname || '/')
		const isHome = path === '/' || path === '/home'
		if (isHome) return
		// 用 replace：不产生新历史记录，返回键不会回到昨天的页面
		location.replace('/home' + (location.search || ''))
	} catch (error) {}
	// #endif
}

export function touchLastActive() {
	try {
		uni.setStorageSync(LAST_ACTIVE_KEY, Date.now())
	} catch (error) {}
}

export function startActiveHeartbeat() {
	stopActiveHeartbeat()
	touchLastActive()
	touchTimer = setInterval(touchLastActive, TOUCH_INTERVAL_MS)
}

export function stopActiveHeartbeat() {
	if (touchTimer) {
		clearInterval(touchTimer)
		touchTimer = null
	}
	// 进入后台的时刻就是闲置计时起点
	touchLastActive()
}

// 启动/回前台时调用；返回 true 表示已触发回首页
export function checkIdleReset() {
	let last = 0
	try {
		last = Number(uni.getStorageSync(LAST_ACTIVE_KEY)) || 0
	} catch (error) {}
	const expired = last > 0 && Date.now() - last >= IDLE_RESET_MS
	touchLastActive()

	// H5 启动阶段已在 main.js 改写 hash 回首页，这里只需归位底部 tab 记忆
	if (bootRouteResetDone) {
		bootRouteResetDone = false
		saveAppActiveTab('home')
		return true
	}

	if (!expired) return false

	const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
	const current = pages[pages.length - 1]
	const route = current && current.route ? String(current.route) : ''
	// 运行期同样豁免独立投放页:用户停在 solo 投注/开奖历史页,闲置多久都不该被拽回首页
	if (isStandaloneLandingHash('/' + route)) return false
	const onHomeAlready = (route === '' || route === '/') && getAppActiveTab('home') === 'home'

	// 首页容器的底部 tab 从 storage 恢复，必须一并归位
	saveAppActiveTab('home')
	if (onHomeAlready) return false

	// 延后到路由就绪再跳，兼容 onLaunch 阶段调用
	setTimeout(() => {
		uni.reLaunch({ url: '/home' })
	}, 0)
	return true
}
