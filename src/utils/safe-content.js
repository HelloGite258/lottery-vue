import { toCleanUrl } from '@/utils/route-map.js'

const REGISTERED_PAGE_PATHS = [
	'/home',
	'/agent',
	'/account',
	'/promotions',
	'/results',
	'/tris',
	'/auth',
	'/recharge',
	'/withdraw',
	'/messages',
	'/settings',
	'/profile',
	'/vip',
	'/games',
	'/slot-games',
	'/racing',
	'/bet',
	'/bet/step1',
	'/bet/step2',
	'/bet-records',
	'/balance-records',
	'/order-history',
	'/payment-methods',
	'/customer-service',
	'/play-rules',
	'/promotions/detail',
	'/about',
	'/faq',
	'/avatar',
	'/realname',
	'/redeem',
	'/security',
	'/security-faq',
	'/change-login-pwd',
	'/change-pay-pwd',
	'/responsible-gaming',
	'/results-history',
	'/go-game',
	'/solo',
	'/home-register-bonus',
	'/home-turntable',
	'/q',
	'/activity/vip',
	'/activity/sign-in',
	'/activity/register-gift',
	'/activity/invite-chest',
	'/activity/first-deposit',
	'/activity/loss-relief',
	'/activity/betting-wheel'
]

const ALLOWED_RICH_TAGS = {
	a: true,
	br: true,
	p: true,
	div: true,
	span: true,
	strong: true,
	em: true,
	b: true,
	i: true,
	u: true,
	ul: true,
	ol: true,
	li: true
}

function escapeHtml(text) {
	return String(text == null ? '' : text)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;')
}

function decodeHtmlEntities(value) {
	let text = String(value || '')
	for (let round = 0; round < 2; round += 1) {
		const next = text
			.replace(/&#(\d+);/g, (_, num) => {
				const code = Number(num)
				return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ''
			})
			.replace(/&#x([0-9a-f]+);/gi, (_, num) => {
				const code = parseInt(num, 16)
				return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ''
			})
			.replace(/&quot;/gi, '"')
			.replace(/&#39;|&apos;/gi, "'")
			.replace(/&lt;/gi, '<')
			.replace(/&gt;/gi, '>')
			.replace(/&amp;/gi, '&')
		if (next === text) break
		text = next
	}
	return text
}

function pagePathOf(url) {
	const raw = String(url || '').trim()
	const withSlash = raw.charAt(0) === '/' ? raw : `/${raw}`
	return withSlash.split('#')[0].split('?')[0]
}

export function isRegisteredPageUrl(url) {
	const raw = String(url || '').trim()
	if (!raw || raw.indexOf('\\') !== -1 || raw.indexOf('..') !== -1) return false
	if (/[\s<>"']/.test(raw)) return false
	const path = pagePathOf(raw)
	if (REGISTERED_PAGE_PATHS.indexOf(path) !== -1) return true
	const cleaned = pagePathOf(toCleanUrl(path))
	return REGISTERED_PAGE_PATHS.indexOf(cleaned) !== -1
}

export function isSafeHttpsUrl(url) {
	const raw = String(url || '').trim()
	if (!/^https:\/\//i.test(raw) || /[\s<>"']/.test(raw)) return false
	try {
		const parsed = new URL(raw)
		return parsed.protocol === 'https:' && !parsed.username && !parsed.password
	} catch (error) {
		return false
	}
}

export function isValidAnnouncementLink(linkUrl) {
	const url = String(linkUrl || '').trim()
	if (!url) return false
	if (/^https:\/\//i.test(url)) return isSafeHttpsUrl(url)
	return isRegisteredPageUrl(url)
}

function readHref(attrs) {
	const match = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(String(attrs || ''))
	if (!match) return ''
	return decodeHtmlEntities(match[1] || match[2] || match[3] || '').trim()
}

function renderTag(tagSource) {
	const match = /^<\s*(\/)?\s*([a-zA-Z0-9]+)\b([^>]*)>$/.exec(tagSource)
	if (!match) return ''
	const closing = Boolean(match[1])
	const tag = match[2].toLowerCase()
	if (!ALLOWED_RICH_TAGS[tag]) return ''
	if (tag === 'br') return '<br/>'
	if (closing) return `</${tag}>`
	if (tag !== 'a') return `<${tag}>`
	const href = readHref(match[3])
	if (!isValidAnnouncementLink(href)) return '<a>'
	return `<a href="${escapeHtml(href)}" style="color:var(--th-accent);text-decoration:underline;">`
}

// 公告和站内信只保留少量排版标签。链接必须是 https 或已注册页面，其余属性和脚本都丢掉。
export function sanitizeRichText(input) {
	const source = String(input || '').replace(/<!--[\s\S]*?-->/g, '')
	if (!source.trim()) return ''
	const parts = source.split(/(<[^>]*>)/g)
	let html = ''
	for (let i = 0; i < parts.length; i += 1) {
		const part = parts[i]
		if (!part) continue
		if (part.charAt(0) === '<' && part.charAt(part.length - 1) === '>') {
			html += renderTag(part)
			continue
		}
		html += escapeHtml(part).replace(/\r\n|\r|\n/g, '<br/>')
	}
	return html
}
