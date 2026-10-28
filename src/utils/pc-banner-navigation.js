const GIFT_ID_PC_ACTION = {
	1: { tab: 'promotions', detail: 'inviteChest' },
	4: { tab: 'promotions', detailMethod: 'openNewcomerDetail' },
	6: { tab: 'vip' },
	12: { tab: 'promotions', detailMethod: 'openRegisterDetail' }
}

const PATH_PC_ACTION = {
	'pages/activity/detail/invitechestactivedetail': { tab: 'promotions', detail: 'inviteChest' },
	'pages/activity/detail/vipactivedetail': { tab: 'vip' },
	'pages/activity/detail/registergiftactivedetail': { tab: 'promotions', detailMethod: 'openRegisterDetail' },
	'promotions': { tab: 'promotions' },
	'promotions': { tab: 'promotions' },
	'bet': { tab: 'tris' }
}

function parseLinkQuery(linkUrl) {
	const raw = String(linkUrl || '').trim()
	if (!raw || raw.indexOf('/') === -1) {
		return { path: '', params: {} }
	}

	const queryIndex = raw.indexOf('?')
	const pathPart = queryIndex >= 0 ? raw.slice(0, queryIndex) : raw
	const queryPart = queryIndex >= 0 ? raw.slice(queryIndex + 1) : ''
	const path = pathPart.replace(/^\//, '').replace(/\.html$/i, '').toLowerCase()
	const params = {}

	if (queryPart) {
		queryPart.split('&').forEach((segment) => {
			if (!segment) return
			const eqIndex = segment.indexOf('=')
			const key = decodeURIComponent(eqIndex >= 0 ? segment.slice(0, eqIndex) : segment)
			const value = decodeURIComponent(eqIndex >= 0 ? segment.slice(eqIndex + 1) : '')
			if (key) params[key] = value
		})
	}

	return { path, params }
}

function resolveGiftAction(giftId) {
	const id = Number(giftId)
	if (!Number.isFinite(id)) return null
	return GIFT_ID_PC_ACTION[id] || null
}

export function resolvePcBannerAction(linkUrl) {
	const url = String(linkUrl || '').trim()
	if (!url) return null

	if (/^https?:\/\//.test(url)) {
		return { kind: 'external', url }
	}

	if (url.indexOf('/') === -1) return null

	const { path, params } = parseLinkQuery(url)
	if (!path) return null

	const pathAction = PATH_PC_ACTION[path]
	if (pathAction) {
		const giftAction = resolveGiftAction(params.id)
		if (giftAction) {
			return { kind: 'internal', ...giftAction }
		}
		return { kind: 'internal', ...pathAction }
	}

	if (path === 'promotions/detail') {
		const giftAction = resolveGiftAction(params.id)
		if (giftAction) {
			return { kind: 'internal', ...giftAction }
		}
		return { kind: 'internal', tab: 'promotions' }
	}

	for (const [prefix, action] of Object.entries(PATH_PC_ACTION)) {
		if (path.startsWith(prefix)) {
			return { kind: 'internal', ...action }
		}
	}

	return {
		kind: 'navigate',
		url: url.startsWith('/') ? url : `/${url}`
	}
}
