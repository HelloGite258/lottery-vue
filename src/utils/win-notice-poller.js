import { getHomeLotteryDrawSchedule } from '@/api/draw-schedule.js'
import { navigateToWithProgress } from '@/utils/route-progress.js'
import { openRecharge } from '@/utils/recharge-sheet.js'
import { getAuthSession } from '@/utils/auth-storage.js'
import { emitOpenPcTab, emitOpenPcWallet, isPcViewport } from '@/utils/auth-navigation.js'
import { APP_EVENTS, emitAppEvent } from '@/utils/app-events.js'
import { t } from '@/i18n/index.js'

const POLL_INTERVAL = 20 * 1000
const DRAW_NOTICE_WINDOW = 2 * 60 * 1000
const SHOWN_DAY_STORAGE_KEY = 'globalWinNoticeShownDay'
// 兜底色板；实际取值优先读 theme.css 的 --th-win-confetti-1..6（深浅色各一套）
const CONFETTI_FALLBACK_COLORS = ['#ffd16a', '#10d65e', '#57b7ff', '#ff5a6f', '#ffffff', '#b78cff']
const CONFETTI_COLOR_COUNT = 6
const WIN_TROPHY = '/static/beijn/jiangbei.webp'

let pollTimer = null
let confettiTimer = null
let polling = false
let visible = false
let lastCheckAt = 0
let domReady = false
let overlayEl = null
let cardEl = null
let initialized = false
let confettiColors = CONFETTI_FALLBACK_COLORS
const observedDrawKeys = new Set()
const scheduledTimers = new Map()
let dailyNoticeArmed = false

function formatMoney(value) {
	const num = Number(value)
	const safe = Number.isFinite(num) ? num : 0
	return '$' + safe.toLocaleString('en-US', {
		minimumFractionDigits: 0,
		maximumFractionDigits: 0
	})
}

function todayKey() {
	const now = new Date()
	const month = String(now.getMonth() + 1).padStart(2, '0')
	const day = String(now.getDate()).padStart(2, '0')
	return `${now.getFullYear()}-${month}-${day}`
}

function hasShownWinNoticeToday() {
	try {
		return uni.getStorageSync(SHOWN_DAY_STORAGE_KEY) === todayKey()
	} catch (error) {
		return false
	}
}

function persistShownToday() {
	try {
		uni.setStorageSync(SHOWN_DAY_STORAGE_KEY, todayKey())
	} catch (error) {}
}

function hasResult(draw) {
	if (!draw) return false
	if (Array.isArray(draw.resultNumbers)) return draw.resultNumbers.length > 0
	return Boolean(String(draw.resultNumbers || '').trim()) || Number(draw.status) === 4
}

function buildDrawKey(draw) {
	if (!draw) return ''
	const game = draw.matchesCode || draw.matchesName || draw.produkCode || draw.produkName || ''
	const period = draw.periodNo || draw.issueNo || ''
	const drawAt = draw.drawDatetime || draw.drawDateTime || draw.openTime || ''
	return game && (period || drawAt) ? `${game}:${period || drawAt}` : ''
}

function collectCompletedDraws(payload) {
	const draws = []
	const addDraw = (draw, fallback = {}) => {
		if (!draw || !hasResult(draw)) return
		const normalized = { ...fallback, ...draw }
		const key = buildDrawKey(normalized)
		if (key) draws.push({ key, draw: normalized })
	}

	addDraw(payload && payload.lastDrawSchedule)
	const schedules = payload && payload.todayDrawSchedules
	if (Array.isArray(schedules)) {
		schedules.forEach((schedule) => {
			addDraw(schedule.lastDrawSchedule, schedule)
			addDraw(schedule)
		})
	}
	return draws
}

function createRandomNotice(draw) {
	const amount = Math.floor(500 + Math.random() * 9500)
	const phoneStart = 1 + Math.floor(Math.random() * 8)
	const phoneEnd = String(Math.floor(Math.random() * 100)).padStart(2, '0')
	return {
		matchesName: draw.matchesName || draw.produkName || 'TRIS',
		periodNo: draw.periodNo || draw.issueNo || '',
		winAmount: amount,
		player: `${phoneStart}****${phoneEnd}`
	}
}

function getNoticeAction() {
	const session = getAuthSession()
	const rawBalance = session && session.userInfo ? session.userInfo.money : 0
	const balance = Number(String(rawBalance == null ? 0 : rawBalance).replace(/,/g, ''))
	const canBet = Number.isFinite(balance) && balance >= 1
	return canBet
		? { action: 'bet', label: t('globalWinNotice.betNow'), url: '/tris' }
		: { action: 'recharge', label: t('globalWinNotice.recharge'), url: '/recharge' }
}

function runNoticeAction(copy) {
	if (!copy) return
	if (isPcViewport()) {
		if (copy.action === 'recharge' && emitOpenPcWallet('deposit')) return
		if (copy.action === 'bet' && emitOpenPcTab('tris')) return
	}
	// 充值跟其他入口保持一致：就地底部弹层，不跳整页
	if (copy.action === 'recharge') {
		openRecharge()
		return
	}
	if (copy.url) navigateToWithProgress({ url: copy.url })
}

function escapeHtml(text) {
	return String(text == null ? '' : text)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;')
}

function highlightAmount(message, amount) {
	const safe = escapeHtml(message)
	const token = escapeHtml(amount)
	if (!token || safe.indexOf(token) < 0) return safe
	return safe.replace(token, '<span class="gwn-amount">' + token + '</span>')
}

function getNoticeCopy(notice) {
	return {
		title: t('globalWinNotice.title'),
		amount: formatMoney(notice && notice.winAmount),
		matches: notice && notice.matchesName ? notice.matchesName : '--',
		period: notice && notice.periodNo ? '#' + notice.periodNo : '--',
		message: t('globalWinNotice.playerWon', { player: notice && notice.player ? notice.player : '1****00', amount: formatMoney(notice && notice.winAmount), matches: notice && notice.matchesName ? notice.matchesName : '--' }),
		...getNoticeAction()
	}
}

function ensureDom() {
	// #ifdef H5
	if (typeof document === 'undefined') return false
	if (domReady && overlayEl && cardEl) return true

	const styleId = 'global-win-notice-style'
	if (!document.getElementById(styleId)) {
		const style = document.createElement('style')
		style.id = styleId
		style.textContent = `
			.global-win-notice-mask {
				position: fixed;
				inset: 0;
				z-index: 2147483200;
				display: none;
				align-items: center;
				justify-content: center;
				padding: 24px;
				background: rgba(var(--th-bg-rgb), 0.74);
				backdrop-filter: blur(10px);
				-webkit-backdrop-filter: blur(10px);
				box-sizing: border-box;
			}
			.global-win-notice-mask.is-visible {
				display: flex;
				animation: gwn-mask-in 220ms ease-out both;
			}
			.gwn-stack {
				position: relative;
				z-index: 2;
				display: flex;
				flex-direction: column;
				align-items: center;
				gap: 22px;
			}
			.global-win-notice-card {
				position: relative;
				box-sizing: border-box;
				width: min(74vw, 320px);
				overflow: visible;
				border-style: solid;
				border-width: 14px;
				border-color: transparent;
				border-radius: 0;
				border-image-source: url('/static/beijn/tanchuang.webp');
				border-image-slice: 12 fill;
				border-image-width: 14px;
				border-image-outset: 0;
				border-image-repeat: stretch;
				background-color: transparent;
				background-image: none;
				background-clip: padding-box;
				box-shadow: none;
				color: #f4efe2;
				transform-origin: center;
				animation: gwn-card-in 420ms cubic-bezier(.2, 1.12, .38, 1) both;
			}
			.gwn-confetti-layer {
				position: absolute;
				inset: 0;
				z-index: 1;
				pointer-events: none;
				overflow: hidden;
			}
			.gwn-confetti {
				position: absolute;
				left: var(--sx);
				bottom: var(--sy);
				width: var(--w);
				height: var(--h);
				border-radius: 2px;
				background: var(--c);
				transform: translate3d(0, 0, 0) rotate(var(--r));
				animation: gwn-confetti-spray var(--dur) cubic-bezier(.13, .78, .28, 1) both;
				animation-delay: var(--d);
			}
			.gwn-confetti.is-dot {
				border-radius: 50%;
			}
			.gwn-body {
				position: relative;
				z-index: 2;
				padding: 40px 22px 52px;
				text-align: center;
			}
			.gwn-trophy {
				display: block;
				width: 112px;
				height: auto;
				margin: 0 auto 4px;
			}
			.gwn-title {
				display: block;
				margin: 0 0 8px;
				color: #f6d98a;
				font-size: 28px;
				font-weight: 950;
				line-height: 1.15;
				text-shadow: 0 2px 10px rgba(212, 175, 55, 0.35);
			}
			.gwn-divider {
				display: flex;
				align-items: center;
				justify-content: center;
				gap: 12px;
				width: min(86%, 300px);
				margin: 0 auto 14px;
				color: #f6d98a;
			}
			.gwn-divider::before,
			.gwn-divider::after {
				content: '';
				flex: 1;
				height: 1px;
				border-radius: 1px;
			}
			.gwn-divider::before {
				background: linear-gradient(90deg, rgba(246, 217, 138, 0) 0%, rgba(246, 217, 138, 0.95) 28%, rgba(246, 217, 138, 0.95) 100%);
			}
			.gwn-divider::after {
				background: linear-gradient(270deg, rgba(246, 217, 138, 0) 0%, rgba(246, 217, 138, 0.95) 28%, rgba(246, 217, 138, 0.95) 100%);
			}
			.gwn-divider-mark {
				flex: none;
				font-size: 12px;
				line-height: 1;
			}
			.gwn-amount {
				display: inline;
				margin: 0;
				color: #f6d98a;
				font-size: inherit;
				font-weight: 950;
				text-shadow: 0 2px 10px rgba(212, 175, 55, 0.28);
			}
			.gwn-info {
				margin: 0 0 16px;
				padding: 0 2px;
				color: rgba(255, 255, 255, 0.92);
				font-size: 14px;
				font-weight: 700;
				line-height: 1.5;
			}
			.gwn-actions {
				display: flex;
				justify-content: center;
			}
			.gwn-floating-close {
				display: grid;
				place-items: center;
				flex: none;
				box-sizing: border-box;
				width: 46px;
				height: 46px;
				margin: 0;
				padding: 0;
				border: 2px solid #e3c56a;
				border-radius: 50%;
				background: radial-gradient(circle at 50% 38%, #3a3118, #0c0c0c 72%);
				color: #f6d98a;
				line-height: 0;
				box-shadow: 0 0 16px rgba(212, 175, 55, 0.45);
				cursor: pointer;
				appearance: none;
				-webkit-appearance: none;
			}
			.gwn-floating-close svg {
				display: block;
				width: 22px;
				height: 22px;
			}
			.gwn-btn {
				display: flex;
				align-items: center;
				justify-content: center;
				gap: 8px;
				box-sizing: border-box;
				width: 86%;
				height: 44px;
				border-radius: 999px;
				border: 1px solid #f6d98a;
				background: linear-gradient(180deg, #f8e3a6 0%, #e3c56a 42%, #c9962e 100%);
				color: #1a1408;
				font-size: 17px;
				font-weight: 900;
				box-shadow:
					inset 0 1px 0 rgba(255, 255, 255, 0.55),
					0 8px 18px rgba(0, 0, 0, 0.32);
				cursor: pointer;
				user-select: none;
			}
			.gwn-btn-arrow {
				font-size: 20px;
				font-weight: 700;
				line-height: 1;
			}
			@keyframes gwn-mask-in {
				from { opacity: 0; }
				to { opacity: 1; }
			}
			@keyframes gwn-card-in {
				0% { opacity: 0; transform: translateY(20px) scale(.92); }
				70% { transform: translateY(-3px) scale(1.02); }
				100% { opacity: 1; transform: translateY(0) scale(1); }
			}
			@keyframes gwn-confetti-spray {
				0% { opacity: 0; transform: translate3d(0, 0, 0) scale(.55) rotate(var(--r)); }
				10% { opacity: 1; }
				72% { opacity: 1; }
				100% { opacity: 0; transform: translate3d(var(--x), var(--y), 0) scale(1) rotate(calc(var(--r) + var(--spin))); }
			}
		`
		document.head.appendChild(style)
	}

	overlayEl = document.createElement('div')
	overlayEl.className = 'global-win-notice-mask'
	// 卡片和关闭按钮放在同一列容器里，关闭按钮跟着卡片高度走，文案换行也不会错位
	overlayEl.innerHTML = '<div class="gwn-confetti-layer"></div><div class="gwn-stack"><div class="global-win-notice-card"></div><button class="gwn-floating-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path></svg></button></div>'
	cardEl = overlayEl.querySelector('.global-win-notice-card')
	document.body.appendChild(overlayEl)
	domReady = true
	return true
	// #endif
	// #ifndef H5
	return false
	// #endif
}

function closeDomNotice() {
	// #ifdef H5
	stopConfetti()
	if (overlayEl) overlayEl.classList.remove('is-visible')
	if (overlayEl) {
		const layer = overlayEl.querySelector('.gwn-confetti-layer')
		if (layer) layer.innerHTML = ''
	}
	visible = false
	// #endif
}

function randomBetween(min, max) {
	return min + Math.random() * (max - min)
}

// 主题可切换，所以每次弹窗都重新取一次（切主题后不用重载页面）
function readConfettiColors() {
	if (typeof window === 'undefined' || typeof document === 'undefined') return CONFETTI_FALLBACK_COLORS
	const styles = window.getComputedStyle(document.documentElement)
	const colors = []
	for (let i = 1; i <= CONFETTI_COLOR_COUNT; i += 1) {
		const value = String(styles.getPropertyValue(`--th-win-confetti-${i}`) || '').trim()
		if (value) colors.push(value)
	}
	return colors.length ? colors : CONFETTI_FALLBACK_COLORS
}

function stopConfetti() {
	if (confettiTimer) {
		clearInterval(confettiTimer)
		confettiTimer = null
	}
}

function emitConfetti(side) {
	// #ifdef H5
	if (!overlayEl) return
	const layer = overlayEl.querySelector('.gwn-confetti-layer')
	if (!layer) return
	const isLeft = side === 'left'
	const count = 13 + Math.floor(Math.random() * 8)
	for (let i = 0; i < count; i += 1) {
		const piece = document.createElement('i')
		const color = confettiColors[Math.floor(Math.random() * confettiColors.length)]
		const viewportWidth = Math.max(window.innerWidth || 0, 360)
		const viewportHeight = Math.max(window.innerHeight || 0, 640)
		const x = isLeft
			? randomBetween(viewportWidth * 0.18, viewportWidth * 0.82)
			: randomBetween(-viewportWidth * 0.82, -viewportWidth * 0.18)
		const y = -randomBetween(viewportHeight * 0.34, viewportHeight * 0.92)
		const rightOffset = randomBetween(-10, 26)
		piece.className = 'gwn-confetti' + (Math.random() > 0.62 ? ' is-dot' : '')
		piece.style.setProperty(
			'--sx',
			isLeft
				? randomBetween(-10, 26) + 'px'
				: rightOffset < 0
					? `calc(100% + ${Math.abs(rightOffset)}px)`
					: `calc(100% - ${rightOffset}px)`
		)
		piece.style.setProperty('--sy', randomBetween(-12, 28) + 'px')
		piece.style.setProperty('--x', x + 'px')
		piece.style.setProperty('--y', y + 'px')
		piece.style.setProperty('--r', Math.round(randomBetween(0, 360)) + 'deg')
		piece.style.setProperty('--spin', Math.round(randomBetween(260, 760)) + 'deg')
		piece.style.setProperty('--d', Math.round(randomBetween(0, 90)) + 'ms')
		piece.style.setProperty('--dur', Math.round(randomBetween(1250, 1750)) + 'ms')
		piece.style.setProperty('--w', Math.round(randomBetween(5, 8)) + 'px')
		piece.style.setProperty('--h', Math.round(randomBetween(7, 13)) + 'px')
		piece.style.setProperty('--c', color)
		layer.appendChild(piece)
		setTimeout(() => {
			if (piece && piece.parentNode) piece.parentNode.removeChild(piece)
		}, 1900)
	}
	// #endif
}

function startConfetti() {
	// #ifdef H5
	stopConfetti()
	confettiColors = readConfettiColors()
	emitConfetti('left')
	emitConfetti('right')
	confettiTimer = setInterval(() => {
		emitConfetti('left')
		emitConfetti('right')
	}, 220)
	// #endif
}

function showDomNotice(notice) {
	if (!ensureDom()) return false
	const copy = getNoticeCopy(notice)
	const confettiLayer = overlayEl.querySelector('.gwn-confetti-layer')
	if (confettiLayer) confettiLayer.innerHTML = ''
	cardEl.innerHTML = `
		<div class="gwn-body">
			<img class="gwn-trophy" src="${WIN_TROPHY}" alt="" aria-hidden="true" />
			<h3 class="gwn-title">${escapeHtml(copy.title)}</h3>
			<div class="gwn-divider"><span class="gwn-divider-mark">&#10022;</span></div>
			<div class="gwn-info">${highlightAmount(copy.message, copy.amount)}</div>
			<div class="gwn-actions">
				<button class="gwn-btn gwn-btn-primary" type="button"><span>${escapeHtml(copy.label)}</span><span class="gwn-btn-arrow" aria-hidden="true">&gt;</span></button>
			</div>
		</div>
	`
	overlayEl.classList.add('is-visible')
	visible = true
	startConfetti()

	const detailBtn = cardEl.querySelector('.gwn-btn-primary')
	const closeBtn = overlayEl.querySelector('.gwn-floating-close')
	if (detailBtn) {
		detailBtn.onclick = () => {
			closeDomNotice()
			runNoticeAction(copy)
		}
	}
	if (closeBtn) closeBtn.onclick = closeDomNotice
	overlayEl.onclick = (event) => {
		// gwn-stack 只是卡片和关闭按钮的排版容器，点它的空白处等同于点遮罩
		if (event.target === overlayEl || event.target.classList.contains('gwn-stack')) closeDomNotice()
	}
	return true
}

function showFallbackNotice(notice) {
	const copy = getNoticeCopy(notice)
	visible = true
	uni.showModal({
		title: copy.title,
		content: copy.message,
		showCancel: false,
		confirmText: copy.label,
		success: (res) => {
			if (res.confirm) {
				runNoticeAction(copy)
			}
		},
		complete: () => {
			visible = false
		}
	})
}

function showWinNotice(notice) {
	if (!notice || visible) return
	const shown = showDomNotice(notice)
	if (!shown) showFallbackNotice(notice)
}

async function checkWinNotice() {
	if (polling) return
	const now = Date.now()
	if (now - lastCheckAt < 5000) return
	lastCheckAt = now
	polling = true
	try {
		const payload = await getHomeLotteryDrawSchedule()
		const completedDraws = collectCompletedDraws(payload)
		if (!initialized) {
			completedDraws.forEach(({ key }) => observedDrawKeys.add(key))
			initialized = true
			return
		}

		completedDraws.forEach(({ key, draw }) => {
			if (observedDrawKeys.has(key)) return
			observedDrawKeys.add(key)
			// 全站只有这里在"发现某期出结果了"，广播给开奖结果通知用，
			// 省得它再单独起一条定频轮询去猜什么时候该查。
			// 注意放在下面的 return 之前：那几个 return 管的是假中奖播报的去重，与真实开奖无关
			emitAppEvent(APP_EVENTS.DRAW_COMPLETED, { key, draw })
			// 当天弹过一次就停，不再按期次各排一个
			if (hasShownWinNoticeToday() || dailyNoticeArmed) return

			dailyNoticeArmed = true
			const delay = Math.floor(Math.random() * DRAW_NOTICE_WINDOW)
			const timer = setTimeout(() => {
				dailyNoticeArmed = false
				scheduledTimers.delete('today')
				if (visible || hasShownWinNoticeToday()) return
				persistShownToday()
				showWinNotice(createRandomNotice(draw))
			}, delay)
			scheduledTimers.set('today', timer)
		})
	} catch (error) {
		// Keep silent. Win notice should never interrupt normal browsing.
	} finally {
		polling = false
	}
}

function readWinNoticePreview() {
	// #ifdef H5
	if (typeof location === 'undefined') return false
	const pick = (search) => {
		const match = /[?&]winNotice(?:=([^&]*))?/.exec(search || '')
		if (!match) return false
		const value = decodeURIComponent(match[1] == null ? '1' : match[1])
		return value !== '0' && value !== 'false'
	}
	return pick(location.search) || pick(location.hash)
	// #endif
	// #ifndef H5
	return false
	// #endif
}

export function startWinNoticePoller({ immediate = true } = {}) {
	if (pollTimer) return
	if (immediate) checkWinNotice()
	pollTimer = setInterval(checkWinNotice, POLL_INTERVAL)
	// 地址带 ?winNotice=1 时直接弹一条假播报，不记“今天已弹过”，也不等新开奖
	if (readWinNoticePreview()) {
		setTimeout(() => {
			showWinNotice(createRandomNotice({
				matchesName: 'Tris de las Tres',
				periodNo: '36814'
			}))
		}, 600)
	}
}

export function stopWinNoticePoller() {
	if (pollTimer) {
		clearInterval(pollTimer)
		pollTimer = null
	}
	scheduledTimers.forEach((timer) => clearTimeout(timer))
	scheduledTimers.clear()
	dailyNoticeArmed = false
	closeDomNotice()
	polling = false
}

export function refreshWinNoticePoller() {
	checkWinNotice()
}
