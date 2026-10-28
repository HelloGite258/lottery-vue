import { getRandomLiveBetUserName } from '@/utils/live-bet-generator.js'

// 与 MobileHome.vue 保持一致，PC 只读写同一份缓存
export const MOBILE_WIN_NOTICE_CACHE_KEY = 'homeWinNoticeMessages'
export const MOBILE_WIN_NOTICE_CACHE_TTL = 10 * 60 * 1000

export function getMobileWinNoticeCacheKey(locale = 'es-MX') {
	return `${MOBILE_WIN_NOTICE_CACHE_KEY}:${locale}`
}

export function getCachedMobileWinNoticeMessages(locale = 'es-MX') {
	try {
		const cached = uni.getStorageSync(getMobileWinNoticeCacheKey(locale))
		if (!cached || typeof cached !== 'object') return []
		const expired = Date.now() - Number(cached.createdAt || 0) >= MOBILE_WIN_NOTICE_CACHE_TTL
		const messages = Array.isArray(cached.messages)
			? cached.messages.filter((item) => {
				const text = String(item || '')
				return text && !text.includes('{name}') && !text.includes('{user}') && !text.includes('$$')
			})
			: []
		return expired ? [] : messages
	} catch (error) {
		return []
	}
}

export function cacheMobileWinNoticeMessages(messages, locale = 'es-MX') {
	try {
		uni.setStorageSync(getMobileWinNoticeCacheKey(locale), {
			createdAt: Date.now(),
			messages: Array.isArray(messages) ? messages : []
		})
	} catch (error) {}
}

function createRandomWinPrize() {
	const rate = Math.random() * 100
	if (rate < 80) return randomPrizeAmount(500, 5000)
	if (rate < 95) return randomPrizeAmount(5000, 10000)
	if (rate < 99) return randomPrizeAmount(10000, 50000)
	if (rate < 99.95) return randomPrizeAmount(50000, 200000)
	return randomPrizeAmount(200000, 1000000)
}

function randomPrizeAmount(min, max) {
	return Math.floor(min + Math.random() * (max - min + 1))
}

function formatNoticePrize(amount) {
	const value = Number(amount)
	return Math.max(0, Math.floor(Number.isFinite(value) ? value : 0)).toLocaleString('en-US')
}

function maskNoticeUserName(userName) {
	const text = String(userName || '').trim()
	if (!text) return '***'
	const chars = Array.from(text)
	return `${chars.slice(0, Math.min(4, chars.length)).join('')}***`
}

export function buildPcWinNoticeMessages(translate, locale = 'es-MX') {
	const cached = getCachedMobileWinNoticeMessages(locale)
	if (cached.length) return cached

	const count = 2 + Math.floor(Math.random() * 4)
	const used = new Set()
	const messages = Array.from({ length: count }, () => {
		let userName = getRandomLiveBetUserName()
		let guard = 0
		while (used.has(userName) && guard < 8) {
			userName = getRandomLiveBetUserName()
			guard += 1
		}
		used.add(userName)
		return translate('home.winNotice', {
			name: maskNoticeUserName(userName),
			amount: formatNoticePrize(createRandomWinPrize())
		})
	})
	cacheMobileWinNoticeMessages(messages, locale)
	return messages
}

export function buildPcHomeNoticeText({ winNoticeMessages = [], scrollText = '' } = {}) {
	const GAP = '\u3000\u3000\u3000\u3000'
	return [
		...(winNoticeMessages || []),
		String(scrollText || '').trim()
	].filter(Boolean).join(GAP)
}
