import { createApp } from 'vue'
import DrawNotice from '@/components/draw-notice/draw-notice.vue'
import { installI18n } from '@/i18n/index.js'
import { navigateToWithProgress } from '@/utils/route-progress.js'
import { emitOpenPcTab, isPcViewport } from '@/utils/auth-navigation.js'
import { pushDrawNoticePreview } from '@/utils/draw-notice-poller.js'

/**
 * 把开奖结果通知挂成全局单例。
 *
 * uni-app 的 App.vue 没有 template，没有任何一个「所有页面都在」的组件位置可以塞，
 * 所以这里单独 createApp 一个实例挂到 body 下的宿主节点上，脱离页面生命周期常驻。
 *
 * 可行的前提：编译产物里 <view>/<text> 是模块级 import 的组件（`const k=p`），
 * 不依赖主 app 的全局组件注册；组件本身只额外用到 $t，调一次 installI18n 就够了，
 * 不用去碰主 app 的私有 _context。
 */

const HOST_ID = 'draw-notice-host'
const HOME_PAGE_ROUTE = 'home'

let mounted = false

function isOnHomePage() {
	try {
		const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
		const current = pages.length ? pages[pages.length - 1] : null
		return Boolean(current && String(current.route || '').indexOf(HOME_PAGE_ROUTE) !== -1)
	} catch (error) {
		return false
	}
}

// 中奖 →「查看详情」去注单记录
function handleDetail() {
	// PC 的注单记录是首页里的一个 tab，只有待在首页时发事件才有人接；
	// 其余情况（手机端、PC 上停在独立页面）走真实路由
	if (isPcViewport() && isOnHomePage()) {
		emitOpenPcTab('records')
		return
	}
	navigateToWithProgress({ url: '/bet-records' })
}

// 未中奖 →「投下一期」。负反馈弹窗必须留一个正向出口
function handlePlay() {
	if (isPcViewport() && isOnHomePage()) {
		emitOpenPcTab('tris')
		return
	}
	navigateToWithProgress({ url: '/tris' })
}

/**
 * 调试用：URL 上带 ?drawNotice=win|lose 时直接弹一个假通知，方便看样式。
 * 走的是本地预览通道，不查接口也不 ack，关掉刷新就没了。
 */
function readPreviewMode() {
	// #ifdef H5
	if (typeof location === 'undefined') return ''
	const pick = (search) => {
		const match = /[?&]drawNotice=([^&]+)/.exec(search || '')
		return match ? decodeURIComponent(match[1]) : ''
	}
	// uni 的 H5 是 hash 路由，参数可能在 #/xxx?drawNotice=win 里
	const mode = pick(location.search) || pick(location.hash)
	return mode === 'win' || mode === 'lose' ? mode : ''
	// #endif
	// #ifndef H5
	return ''
	// #endif
}

function buildPreviewNotice(mode) {
	const win = mode === 'win'
	return {
		isWin: win ? 1 : 0,
		periodNo: '36814',
		matchesName: 'Tris de las Tres',
		matchesCode: 'TRIS',
		winAmount: win ? 1840.5 : 0,
		winCount: win ? 3 : 0,
		betAmount: 50,
		betCount: 50,
		resultNumbers: '68125',
		__preview: true
	}
}

export function mountDrawNoticeHost() {
	// #ifdef H5
	if (mounted || typeof document === 'undefined') return
	mounted = true

	const host = document.createElement('div')
	host.id = HOST_ID
	document.body.appendChild(host)

	// 不声明 emits 时，onDetail/onPlay 会落到 attrs 上，$emit 依然能找到它们
	const app = createApp(DrawNotice, {
		onDetail: handleDetail,
		onPlay: handlePlay
	})
	installI18n(app)
	app.mount(host)

	// 参数要在延时里读，不能在 onLaunch 当场读：那会儿 uni 的 hash 路由还没落定，
	// 直接进带 hash 的深链时读到的是空字符串
	setTimeout(() => {
		const previewMode = readPreviewMode()
		if (previewMode) pushDrawNoticePreview(buildPreviewNotice(previewMode))
	}, 800)
	// #endif
}
