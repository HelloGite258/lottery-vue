import siteConfig from '@/config/site.js'
import { isValidAnnouncementLink, sanitizeRichText } from '@/utils/safe-content.js'

export { isValidAnnouncementLink } from '@/utils/safe-content.js'

export const ANNOUNCEMENT_HIDE_DATE_KEY = 'homeAnnouncementHiddenDate'

export function getTodayKey() {
	const date = new Date()
	const month = `${date.getMonth() + 1}`.padStart(2, '0')
	const day = `${date.getDate()}`.padStart(2, '0')
	return `${date.getFullYear()}-${month}-${day}`
}

export function isAnnouncementHiddenToday() {
	try {
		return uni.getStorageSync(ANNOUNCEMENT_HIDE_DATE_KEY) === getTodayKey()
	} catch (error) {
		return false
	}
}

export function saveAnnouncementHiddenToday() {
	try {
		uni.setStorageSync(ANNOUNCEMENT_HIDE_DATE_KEY, getTodayKey())
	} catch (error) {}
}

export function normalizeBannerImageUrl(value) {
	const url = String(value || '').trim()
	if (!url) return ''
	if (/^(https?:)?\/\//.test(url) || url.startsWith('/')) return url
	const baseUrl = String(siteConfig.imageBaseUrl || '').replace(/\/+$/, '')
	const path = url.replace(/^\/+/, '')
	return baseUrl ? `${baseUrl}/${path}` : `/${path}`
}

export function normalizeAnnouncementRichText(text) {
	return sanitizeRichText(text)
}

export function normalizeAnnouncements(list) {
	if (!Array.isArray(list)) return []
	return list
		.filter((item) => item && item.status !== 0)
		.sort((a, b) => Number(b.weigh || 0) - Number(a.weigh || 0))
		.map((item, index) => {
			const imageUrl = normalizeBannerImageUrl(item.activityImg)
			const text = String(item.text_value || '').trim()
			const linkUrl = String(item.activityLink || '').trim()
			if (!imageUrl && !text) return null
			return {
				id: item.id || `announcement-${index}`,
				title: String(item.title || '').trim(),
				// 后台约定 activityImg 和 text_value 基本只会填一个；万一都填了，按图片走
				type: imageUrl ? 'image' : 'text',
				imageUrl,
				text: normalizeAnnouncementRichText(text),
				linkUrl,
				canJoin: isValidAnnouncementLink(linkUrl)
			}
		})
		.filter(Boolean)
}

export function getAnnouncementImageHeightPx(width, height, hasAction = false, options = {}) {
	let viewportHeight = 900
	try {
		const info = uni.getSystemInfoSync()
		viewportHeight = Number(info.windowHeight) || viewportHeight
	} catch (error) {}
	const contentWidthPx = Number(options.contentWidthPx) > 0 ? Number(options.contentWidthPx) : 464
	const actionMax = Number(options.actionMaxHeight) > 0 ? Number(options.actionMaxHeight) : 440
	const plainMax = Number(options.plainMaxHeight) > 0 ? Number(options.plainMaxHeight) : 500
	const naturalHeight = contentWidthPx * (height / width)
	const reserved = hasAction ? 300 : 260
	const maxHeight = Math.max(200, Math.min(hasAction ? actionMax : plainMax, viewportHeight - reserved))
	return `${Math.round(Math.max(160, Math.min(naturalHeight, maxHeight)))}px`
}
