export function cutBetAmount(n) {
	return Math.trunc((Number(n) || 0) * 100) / 100
}

export function formatBetPrizeAmount(n) {
	return cutBetAmount(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/**
 * 计算单条投注的最高可中金额（与手机端 bet.vue 保持一致）
 * @param {object} bet
 * @param {{ packsPrizeMap?: object }} [options]
 * @returns {{ total: string, tris: string|null, mp: string|null }|null}
 */
export function getBetPrize(bet, options = {}) {
	const fmt = formatBetPrizeAmount
	const packsPrizeMap = bet.packsPrizeMap || options.packsPrizeMap || {}

	if (bet.isPacks) {
		const qtys = bet.packsQuantities || {}
		const prizeMap = packsPrizeMap
		const keys = Object.keys(qtys).filter((key) => prizeMap[key])
		if (!keys.length) return null
		const totalQty = keys.reduce((sum, key) => sum + (Number(qtys[key]) || 0), 0) || 1
		const totalBaseAmount = bet.mergeMode
			? Number(bet.price || 0)
			: Number(bet.price || 0) * totalQty
		const totalMpAmount = bet.mergeMode
			? Number(bet.mpAmount || 0)
			: Number(bet.mpAmount || 0) * totalQty
		const unitBase = totalBaseAmount / totalQty
		const unitMp = totalMpAmount / totalQty
		let trisPrize = 0
		let mpPrize = 0
		keys.forEach((key) => {
			const qty = Number(qtys[key]) || 0
			if (!qty) return
			const cfg = prizeMap[key] || {}
			const baseRate = Number(cfg.prizeRate || 0)
			const mpRate = Number(cfg.mpPrizeRate || 0)
			trisPrize += qty * unitBase * baseRate
			if (totalMpAmount > 0 && bet.mpStatus !== false && mpRate > 0) {
				mpPrize += qty * unitMp * mpRate
			}
		})
		trisPrize = cutBetAmount(trisPrize)
		mpPrize = cutBetAmount(mpPrize)
		if (!trisPrize && !mpPrize) return null
		if (mpPrize > 0) {
			return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
		}
		return { total: fmt(trisPrize), tris: null, mp: null }
	}

	if (bet.isLocks) {
		const rawBaseRate = Number(bet.prizeRate || 0)
		const baseRate = isLock120Play(bet)
			? direct5PrizeRateForPositions(rawBaseRate, bet.positions)
			: rawBaseRate
		if (!baseRate) return null
		const count = Math.max(1, Number(bet.locksPermCount || 1))
		const totalBaseAmount = bet.mergeMode
			? Number(bet.price || 0)
			: Number(bet.price || 0) * count
		const totalMpAmount = bet.mergeMode
			? Number(bet.mpAmount || 0)
			: Number(bet.mpAmount || 0) * count
		const trisPrize = cutBetAmount((totalBaseAmount / count) * baseRate)
		if (bet.mpAmount > 0 && bet.mpStatus !== false) {
			const rawMpRate = Number(bet.mpPrizeRate || 0)
			const mpRate = isLock120Play(bet)
				? direct5PrizeRateForPositions(rawMpRate, bet.positions)
				: rawMpRate
			const mpPrize = cutBetAmount((totalMpAmount / count) * mpRate)
			if (mpPrize > 0) {
				return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
			}
		}
		return { total: fmt(trisPrize), tris: null, mp: null }
	}

	if (bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length) {
		const maxRate = bet.sumSelectedKeys.reduce(
			(m, v) => Math.max(m, Number((bet.sumPrizeMap && bet.sumPrizeMap[v]) || 0)), 0)
		if (!maxRate) return null
		const trisPrize = cutBetAmount(bet.price * maxRate)
		if (bet.mpAmount > 0 && bet.mpStatus !== false && bet.mpPrizeRate > 0) {
			const mpPrize = cutBetAmount(bet.mpAmount * bet.mpPrizeRate)
			return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
		}
		return { total: fmt(trisPrize), tris: null, mp: null }
	}

	if (bet.isPositionDan && bet.betItemPrizeMap && Object.keys(bet.betItemPrizeMap).length) {
		const entries = Object.values(bet.betItemPrizeMap)
		const best = entries.reduce((b, v) =>
			Number(v.prizeRate || 0) > Number(b.prizeRate || 0) ? v : b, entries[0])
		const bestRate = Number(best.prizeRate || 0)
		if (!bestRate) return null
		const count = Math.max(1, Number(bet.danBetCount || 1))
		const unitBase = bet.mergeMode ? Number(bet.price || 0) / count : Number(bet.price || 0)
		const unitMp = bet.mergeMode ? Number(bet.mpAmount || 0) / count : Number(bet.mpAmount || 0)
		const trisPrize = cutBetAmount(unitBase * bestRate)
		const bestMpRate = Number(best.mpPrizeRate || 0)
		if (unitMp > 0 && bet.mpStatus !== false && bestMpRate > 0) {
			const mpPrize = cutBetAmount(unitMp * bestMpRate)
			return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
		}
		return { total: fmt(trisPrize), tris: null, mp: null }
	}

	if (bet.isTypeBet && bet.betItemPrizeMap && Object.keys(bet.betItemPrizeMap).length) {
		const entries = Object.values(bet.betItemPrizeMap)
		const best = entries.reduce((b, v) =>
			Number(v.prizeRate || 0) > Number(b.prizeRate || 0) ? v : b, entries[0])
		const bestRate = Number(best.prizeRate || 0)
		if (!bestRate) return null
		const trisPrize = cutBetAmount(bet.price * bestRate)
		const bestMpRate = Number(best.mpPrizeRate || 0)
		if (bet.mpAmount > 0 && bet.mpStatus !== false && bestMpRate > 0) {
			const mpPrize = cutBetAmount(bet.mpAmount * bestMpRate)
			return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
		}
		return { total: fmt(trisPrize), tris: null, mp: null }
	}

	const rawBaseRate = Number(bet.prizeRate || 0)
	const rawMpRate = Number(bet.mpPrizeRate || 0)
	const baseRate = isPositionScaledPrizePlay(bet) ? direct5PrizeRateForPositions(rawBaseRate, bet.positions) : rawBaseRate
	if (!baseRate) return null
	const trisPrize = cutBetAmount(bet.price * baseRate)
	if (bet.mpAmount > 0 && bet.mpStatus !== false) {
		const mpRate = isPositionScaledPrizePlay(bet) ? direct5PrizeRateForPositions(rawMpRate, bet.positions) : rawMpRate
		const mpPrize = cutBetAmount(bet.mpAmount * mpRate)
		if (mpPrize > 0) {
			return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
		}
	}
	return { total: fmt(trisPrize), tris: null, mp: null }
}

export function getBetItemQuantity(bet) {
	if (bet.isPacks && !bet.mergeMode) return bet.packsTotalQty || 1
	if (bet.isLocks) return bet.mergeMode ? 1 : (bet.locksPermCount || 1)
	if (bet.isDan && bet.danBetCount) return bet.mergeMode ? 1 : bet.danBetCount
	if (bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length) return bet.sumSelectedKeys.length
	if (bet.positionBsoeKeys && bet.positionBsoeKeys.length) return bet.positionBsoeKeys.length
	if (bet.isTypeBet && bet.betItemKeys && bet.betItemKeys.length) {
		return bet.betItemKeys.length * (bet.positions && bet.positions.length ? bet.positions.length : 1)
	}
	return 1
}

export function resolveBetMergeMode(bet) {
	if (bet.mergeMode != null) return !!bet.mergeMode
	if (bet.isLocks) return !!bet.locksMergeMode
	if (bet.isPacks) return !!bet.packsMergeMode
	return false
}

function basicPlayCode(mode) {
	return String((mode && (mode.configKey || mode.key || mode.modeKey)) || '')
		.toUpperCase()
		.replace(/[^A-Z0-9]/g, '')
}

export function isDirect5Play(mode) {
	const code = basicPlayCode(mode)
	return code === 'DIRECTA5' || code === 'DIRECT5'
}

export function isLock120Play(mode) {
	return basicPlayCode(mode) === 'LOCK120'
}

/** 任意排列：赔率随所选位数折算。直选5固定 5 位，不走这里。 */
export function isPositionScaledPrizePlay(mode) {
	return isLock120Play(mode)
}

/** 任意排列：5 位用配置赔率，每少一位除以 10。例如 90000、9000、900、90、9。 */
export function direct5PrizeRateForPositions(rate, positions) {
	const base = Number(rate) || 0
	if (!base || !Array.isArray(positions)) return base
	const count = positions.length
	if (count >= 5 || count < 1) return base
	return base / Math.pow(10, 5 - count)
}

function isBack2PlayCode(code) {
	return code === 'PARFINAL' || code === 'BACK2'
}

function isLast1PlayCode(code) {
	return code === 'FINAL' || code === 'LAST1'
}

const SUPER_PLAY_ART = {
	DIRECTA5: '/static/beijn/anniu/directa5.webp',
	DIRECT5: '/static/beijn/anniu/directa5.webp',
	DIRECTA4: '/static/beijn/anniu/directa4.webp',
	DIRECT4: '/static/beijn/anniu/directa4.webp',
	DIRECTA3: '/static/beijn/anniu/directa3.webp',
	DIRECT3: '/static/beijn/anniu/directa3.webp',
	PARINICIAL: '/static/beijn/anniu/super2.webp',
	FRONT2: '/static/beijn/anniu/super2.webp'
}

export function getSuperPlayArt(mode) {
	return SUPER_PLAY_ART[basicPlayCode(mode)] || ''
}

const ANY_PICK_ART = {
	5: '/static/beijn/anniu/super5.webp',
	4: '/static/beijn/anniu/super4.webp',
	3: '/static/beijn/anniu/super3.webp',
	1: '/static/beijn/anniu/rapido.webp'
}

export function getAnyPickArt(n) {
	return ANY_PICK_ART[Number(n)] || ''
}

export const NO_POSITION_DAN_ART = '/static/beijn/anniu/location.webp'
export const SUM_PLAY_ART = '/static/beijn/anniu/sum.webp'

export const ANY_PICK_COUNTS = [1, 5, 4, 3]

/** 任选 5/4/3 走排列：5 位任意排列、4 位排列、3 位组选。任选 1 仍是不定位。 */
export const ANY_PICK_PERM = {
	5: { key: 'lock120', configKey: 'LOCK_120', count: 5, startPos: 1 },
	4: { key: 'lock24', configKey: 'LOCK_24', count: 4, startPos: 2 },
	3: { key: 'gran6', configKey: 'GRAN_6', count: 3, startPos: 3 }
}

/**
 * 选号卡玩法图块（Super2…Suma）的展示顺序 —— 唯一真源。
 * 顺序调整只改这里，不要再在页面里写 displayOrder / order 之类的局部排序表。
 *
 * key：图块条目 key（basic 玩法 = mode.key，任选系 = perm-N / rapido / no-position-dan / sum）。
 * aliases：等价写法（玩法 configKey / 线上接口返回的 code），便于其它页面按 configKey 直接取序。
 * 未登记的 key 统一排在末尾，并保持各自原有相对顺序。
 */
const PLAY_CHIP_DEFS = [
	{ key: 'front2', aliases: ['PARINICIAL', 'PAR_INICIAL', 'FRONT2'] },
	{ key: 'perm-3', aliases: ['GRAN6', 'GRAN_6'] },
	{ key: 'perm-4', aliases: ['LOCK24', 'LOCK_24'] },
	{ key: 'perm-5', aliases: ['LOCK120', 'LOCK_120'] },
	{ key: 'rapido', aliases: ['POSITIONDAN', 'POSITION_DAN'] },
	{ key: 'direct3', aliases: ['DIRECTA3', 'DIRECTA_3', 'DIRECT3'] },
	{ key: 'direct4', aliases: ['DIRECTA4', 'DIRECTA_4', 'DIRECT4'] },
	{ key: 'direct5', aliases: ['DIRECTA5', 'DIRECTA_5', 'DIRECT5'] },
	{ key: 'no-position-dan', aliases: ['NOPOSITIONDAN', 'NO_POSITION_DAN'] },
	{ key: 'sum', aliases: ['SUM'] }
]

const normChipKey = (key) => String(key || '').toUpperCase().replace(/[^A-Z0-9]/g, '')

const PLAY_CHIP_RANK = (() => {
	const map = {}
	PLAY_CHIP_DEFS.forEach((def, index) => {
		map[normChipKey(def.key)] = index
		;(def.aliases || []).forEach(alias => { map[normChipKey(alias)] = index })
	})
	return map
})()

/** 图块展示顺序（按 key 排列，便于对照） */
export const PLAY_CHIP_ORDER = PLAY_CHIP_DEFS.map(def => def.key)

/** 图块展示权重：越小越靠前；未登记的 key 返回末尾权重。 */
export function playChipRank(key) {
	const rank = PLAY_CHIP_RANK[normChipKey(key)]
	return rank === undefined ? PLAY_CHIP_DEFS.length : rank
}

export function mergeMissingSuperPlays(modes, fallbackModes) {
	const list = Array.isArray(modes) ? modes.slice() : []
	const seen = {}
	list.forEach(mode => {
		const art = getSuperPlayArt(mode)
		if (art) seen[art] = true
	})
	;(fallbackModes || []).forEach(mode => {
		const art = getSuperPlayArt(mode)
		if (art && !seen[art]) {
			list.push(mode)
			seen[art] = true
		}
	})
	return list
}

function isFront2PlayCode(code) {
	return code === 'PARINICIAL' || code === 'FRONT2'
}

/** 基础玩法：直选5 / 直选4 / 直选3 / 直选2。进阶玩法不走这里。 */
export function isKeptBasicPlay(mode) {
	const code = basicPlayCode(mode)
	return code === 'DIRECTA5' || code === 'DIRECT5'
		|| code === 'DIRECTA4' || code === 'DIRECT4'
		|| code === 'DIRECTA3' || code === 'DIRECT3'
		|| isFront2PlayCode(code)
}

export function keptBasicPlayOrder(mode) {
	const code = basicPlayCode(mode)
	if (isFront2PlayCode(code)) return 0
	if (code === 'DIRECTA3' || code === 'DIRECT3') return 1
	if (code === 'DIRECTA4' || code === 'DIRECT4') return 2
	if (code === 'DIRECTA5' || code === 'DIRECT5') return 3
	return 99
}

/** Directa 5（任意排列）固定 5 位，不能改定位。 */
export function isFlexiblePositionPlay() {
	return false
}

/** 直选2、后二、后一：位数仍是 2 / 1，位置可改到任意位。 */
export function isSelectablePositionPlay(mode) {
	const code = basicPlayCode(mode)
	return isFront2PlayCode(code) || isBack2PlayCode(code) || isLast1PlayCode(code)
}
