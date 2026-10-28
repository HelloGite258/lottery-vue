const MP_PRIZE_ORDER = ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3', 'PAR_INICIAL', 'PAR_FINAL', 'INICIAL', 'FINAL']

const MP_PRIZE_LABEL_KEYS = {
	DIRECTA_5: 'bet.modes.direct5',
	DIRECTA_4: 'bet.modes.direct4',
	DIRECTA_3: 'bet.modes.direct3',
	PAR_INICIAL: 'bet.modes.front2',
	PAR_FINAL: 'bet.modes.back2',
	INICIAL: 'bet.modes.first1',
	FINAL: 'bet.modes.last1'
}

const MP_PRIZE_FALLBACK = [
	['bet.modes.direct5', '$50,000', '$200,000', '$250,000'],
	['bet.modes.direct4', '$5,000', '$20,000', '$25,000'],
	['bet.modes.direct3', '$500', '$2,000', '$2,500'],
	['bet.modes.front2', '$50', '$200', '$250'],
	['bet.modes.back2', '$50', '$200', '$250'],
	['bet.modes.first1', '$5', '$20', '$25'],
	['bet.modes.last1', '$5', '$20', '$25']
]

const MP_INFO_BASE_STAKE = 4
const MP_INFO_MP_STAKE = 2
const MP_INFO_LEGEND_STAKE = 2

function formatPrizeAmount(value) {
	return '$' + Number(value || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function parseFallbackMoney(value) {
	return Number(String(value || '').replace(/[$,]/g, '')) || 0
}

export function formatMpInfoNumber(value) {
	const number = Number(value || 0)
	return Number.isFinite(number)
		? number.toLocaleString('en-US', { maximumFractionDigits: 2 })
		: '0'
}

export function formatMpInfoMoney(value) {
	return '$' + formatMpInfoNumber(value)
}

export function buildMpInfoRates(gamePrizeConfig) {
	const keys = MP_PRIZE_ORDER.filter((key) => getMpPrizeConfigByKey(gamePrizeConfig, key))
	const base = gamePrizeConfig && gamePrizeConfig.BASE
	const getMpRate = (key) => Number((getMpPrizeConfigByKey(gamePrizeConfig, key) || {}).prizeRate || 0)
	const getBaseRate = (key) => Number((base && base[key] ? base[key].prizeRate : 0) || 0)

	if (!gamePrizeConfig || !keys.length) {
		const validMpRates = MP_PRIZE_FALLBACK.map((row) => parseFallbackMoney(row[2])).filter((rate) => rate > 0)
		const baseRate = parseFallbackMoney(MP_PRIZE_FALLBACK[0][1])
		const mpRate = parseFallbackMoney(MP_PRIZE_FALLBACK[0][2])
		const baseStake = MP_INFO_BASE_STAKE
		const mpStake = MP_INFO_MP_STAKE
		const basePrize = baseRate * baseStake
		const mpPrize = mpRate * mpStake
		return {
			minMpRate: validMpRates.length ? Math.min(...validMpRates) : 0,
			maxMpRate: validMpRates.length ? Math.max(...validMpRates) : 0,
			baseRate,
			mpRate,
			baseStake,
			mpStake,
			basePrize,
			mpPrize,
			totalPrize: basePrize + mpPrize,
			legendStake: MP_INFO_LEGEND_STAKE,
			legendPrize: baseRate * MP_INFO_LEGEND_STAKE
		}
	}

	const validMpRates = keys.map(getMpRate).filter((rate) => Number.isFinite(rate) && rate > 0)
	const baseRate = getBaseRate('DIRECTA_5')
	const mpRate = getMpRate('DIRECTA_5')
	const baseStake = MP_INFO_BASE_STAKE
	const mpStake = MP_INFO_MP_STAKE
	const basePrize = baseRate * baseStake
	const mpPrize = mpRate * mpStake
	return {
		minMpRate: validMpRates.length ? Math.min(...validMpRates) : 0,
		maxMpRate: validMpRates.length ? Math.max(...validMpRates) : 0,
		baseRate,
		mpRate,
		baseStake,
		mpStake,
		basePrize,
		mpPrize,
		totalPrize: basePrize + mpPrize,
		legendStake: MP_INFO_LEGEND_STAKE,
		legendPrize: baseRate * MP_INFO_LEGEND_STAKE
	}
}

export function getPrizeConfigByKey(gamePrizeConfig, key) {
	if (!gamePrizeConfig || !key) return null
	const normalizedKey = String(key)
	const candidates = [normalizedKey]
	if (/D$/.test(normalizedKey)) candidates.push(normalizedKey.replace(/D$/, ''))
	const groups = ['BASE', 'LOCK', 'GRAN', 'FC3D_EXTEND', 'PACKS']
	for (const candidate of candidates) {
		for (const group of groups) {
			const bucket = gamePrizeConfig[group]
			if (bucket && bucket[candidate]) return bucket[candidate]
		}
		if (gamePrizeConfig[candidate] && typeof gamePrizeConfig[candidate] === 'object') {
			return gamePrizeConfig[candidate]
		}
	}
	return null
}

export function getMpPrizeConfigByKey(gamePrizeConfig, key) {
	const prizeConfig = getPrizeConfigByKey(gamePrizeConfig, key)
	if (prizeConfig && prizeConfig.mp) return prizeConfig.mp
	if (gamePrizeConfig && gamePrizeConfig.MP && key) {
		const normalizedKey = String(key)
		return gamePrizeConfig.MP[normalizedKey] || gamePrizeConfig.MP[normalizedKey.replace(/D$/, '')] || null
	}
	return null
}

export function buildMpRichText(raw) {
	return `<div style="color:rgba(var(--th-tx-rgb), 0.75);font-size:13px;line-height:1.8">${raw}</div>`
}

export function buildMpPrizeTable(gamePrizeConfig, t) {
	const base = gamePrizeConfig && gamePrizeConfig.BASE

	const keys = MP_PRIZE_ORDER.filter((key) => getMpPrizeConfigByKey(gamePrizeConfig, key))

	if (!gamePrizeConfig || !keys.length) {
		return MP_PRIZE_FALLBACK.map(([labelKey, tris, mpPrize, total]) => [
			t(labelKey),
			tris,
			mpPrize,
			total
		])
	}

	return keys
		.map((key) => {
			const mpRate = (getMpPrizeConfigByKey(gamePrizeConfig, key) || {}).prizeRate || 0
			const baseRate = (base && base[key] ? base[key].prizeRate : 0) || 0
			const labelKey = MP_PRIZE_LABEL_KEYS[key]
			return [
				labelKey ? t(labelKey) : key,
				formatPrizeAmount(baseRate),
				formatPrizeAmount(mpRate),
				formatPrizeAmount(baseRate + mpRate)
			]
		})
}
