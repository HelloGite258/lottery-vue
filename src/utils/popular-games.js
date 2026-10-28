export const POPULAR_GAME_ROUTES = {
	tris: {},
	extend: { tab: 'advanced' },
	'3d': { tab: 'advanced' },
	packs: { tab: 'basic', mode: 'packs' },
	'gran-lock': { tab: 'basic', group: 'locks', mode: 'lock120' },
	'position-dan': { tab: 'advanced', mode: 'POSITION_DAN' }
}

export function getPopularGameRoute(modeId) {
	return POPULAR_GAME_ROUTES[normalizePopularGameId(modeId)] || POPULAR_GAME_ROUTES[modeId] || {}
}

export function normalizePopularGameId(modeOrId) {
	const id = typeof modeOrId === 'string' ? modeOrId : (modeOrId && modeOrId.id)
	return id === '3d' ? 'extend' : id
}

function translateKey(t, key, fallback = '') {
	if (typeof t !== 'function') return fallback
	const value = t(key)
	return value === key ? fallback : value
}

export function getPopularGameTitle(mode, t) {
	const id = normalizePopularGameId(mode)
	if (id) {
		return translateKey(t, `pc.home.popularGames.titles.${id}`, (mode && mode.title) || '')
	}
	return (mode && mode.title) || ''
}

export function getPopularGameSubtitle(mode, t) {
	const id = normalizePopularGameId(mode)
	if (id) {
		return translateKey(t, `pc.home.popularGames.subtitles.${id}`, (mode && mode.desc) || '')
	}
	return (mode && mode.desc) || ''
}

export function getPopularGameDesc(mode, t) {
	const id = normalizePopularGameId(mode)
	if (id) {
		return translateKey(t, `pc.home.popularGames.descs.${id}`, (mode && mode.desc) || '')
	}
	return (mode && mode.desc) || ''
}

export function getPopularGameBadge(mode, t) {
	const id = normalizePopularGameId(mode)
	if (id) {
		return translateKey(t, `pc.home.popularGames.badges.${id}`, translateKey(t, 'pc.home.popularGames.badges.default', 'HOT'))
	}
	return translateKey(t, 'pc.home.popularGames.badges.default', 'HOT')
}

export function getPopularGameTone(mode) {
	const id = normalizePopularGameId(mode)
	if (id === 'extend') return 'red'
	return (mode && mode.tone) || 'green'
}

export function getPopularGamePlayers(mode, hotGamePlayCounts = {}) {
	const id = normalizePopularGameId(mode)
	const rawId = mode && mode.id
	const value = hotGamePlayCounts[id] != null ? hotGamePlayCounts[id] : hotGamePlayCounts[rawId]
	if (value != null) return formatPopularGamePlayers(value)
	const players = {
		tris: '2.4k',
		extend: '1.1k',
		packs: '876',
		'gran-lock': '543',
		'position-dan': '1.6k'
	}
	return players[id] || '1k'
}

export function formatPopularGamePlayers(value) {
	const count = Number(value)
	if (!Number.isFinite(count)) return `${value || 0}`
	if (count >= 1000) {
		const fixed = count >= 10000 ? Math.round(count / 1000) : Math.round(count / 100) / 10
		return `${fixed}k`
	}
	return Math.max(0, Math.floor(count)).toLocaleString('en-US')
}

export function buildPopularGameEntryOptions(modeId, issueNo = '') {
	const route = getPopularGameRoute(modeId)
	const options = { ...route }
	if (issueNo) {
		options.session = String(issueNo)
	}
	return options
}
