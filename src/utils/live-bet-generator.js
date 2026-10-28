import { t } from '@/i18n/index.js'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

// 实时注单文案全部对齐投注页（step1/step2）的 i18n 键值：
// 玩法/投注项 → bet.betItem.*，定位 → bet.posLabels.*，龙虎 → bet.dt.*，
// 胆/拖短标 → bet.dtuoDanShort/dtuoTuoShort，其余辅助词条 → bet.liveFeed.*
const TEXT_KEYS = {
	play: 'bet.liveFeed.play',
	betNumber: 'bet.liveFeed.number',
	number: 'bet.liveFeed.number',
	position: 'bet.liveFeed.position',
	option: 'bet.liveFeed.option',
	betMode: 'bet.liveFeed.betMode',
	merge: 'bet.liveFeed.merge',
	single: 'bet.liveFeed.single',
	combo: 'bet.liveFeed.combo',
	numberPool: 'bet.liveFeed.numberPool',
	positionNumbers: 'bet.liveFeed.positionNumbers',
	bet: 'bet.liveFeed.bet',
	dragonSide: 'bet.liveFeed.dragonSide',
	tigerSide: 'bet.liveFeed.tigerSide',
	danDigit: 'bet.liveFeed.danDigits',
	tuoDigit: 'bet.liveFeed.tuoDigits',
	dan: 'bet.dtuoDanShort',
	tuo: 'bet.dtuoTuoShort',
	dragon: 'bet.dt.dragon',
	tiger: 'bet.dt.tiger',
	dragonTiger: 'bet.betItem.DRAGON_TIGER',
	sum: 'bet.betItem.SUM',
	span: 'bet.betItem.SPAN',
	sumBsoe: 'bet.betItem.SUM_BSOE',
	positionBsoe: 'bet.betItem.POSITION_BSOE',
	pair: 'bet.betItem.PAIR',
	straight: 'bet.betItem.STRAIGHT',
	patternCombo: 'bet.betItem.PATTERN_COMBO',
	compound: 'bet.betItem.COMPOUND',
	positionDan: 'bet.betItem.POSITION_DAN',
	noPositionDan: 'bet.betItem.NO_POSITION_DAN',
	danTuo: 'bet.betItem.DAN_TUO',
	pack: 'bet.betItem.PACK',
	direct5: 'bet.betItem.DIRECTA_5',
	direct4: 'bet.betItem.DIRECTA_4',
	direct3: 'bet.betItem.DIRECTA_3',
	front2: 'bet.betItem.PAR_INICIAL',
	back2: 'bet.betItem.PAR_FINAL',
	front1: 'bet.betItem.INICIAL',
	back1: 'bet.betItem.FINAL',
	allPermutation: 'bet.betItem.LOCK_120',
	fourPermutation: 'bet.betItem.LOCK_24',
	pairPermutation: 'bet.betItem.LOCK_12',
	doublePairPermutation: 'bet.betItem.LOCK_6',
	triplePermutation: 'bet.betItem.LOCK_4',
	gran3: 'bet.betItem.GRAN_3',
	gran6: 'bet.betItem.GRAN_6',
	headTail: 'bet.modes.HEAD_TAIL',
	frontBack: 'bet.modes.FRONT2_BACK2'
}

// options 参数保留兼容旧调用（locale 由全局 i18n 决定）
function liveText(options, key, params = {}) {
	return t(TEXT_KEYS[key] || key, params)
}

const POSITIONS = [
	{ index: 0, labelKey: 0 },
	{ index: 1, labelKey: 1 },
	{ index: 2, labelKey: 2 },
	{ index: 3, labelKey: 3 },
	{ index: 4, labelKey: 4 }
]

const USERS = [
	'Carlos87',
	'MariaLopez',
	'JoseMX',
	'AnaSofia',
	'LuisBet',
	'Diego777',
	'Valeria',
	'MateoPro',
	'RosaPlay',
	'LeoTris',
	'JoséLuis',
	'MaríaG',
	'JuanPablo',
	'SofíaMX',
	'ÁngelBet',
	'Raúl777',
	'LucíaPlay',
	'XimenaTR',
	'Fernanda',
	'Miguelito',
	'Guadalupe',
	'PacoNorte',
	'Lupita88',
	'ChuyMX',
	'ToñoTris',
	'PepeGana',
	'Memo777',
	'FerLotto',
	'NicoCDMX',
	'KarlaBet',
	'DaniSuerte',
	'IñakiPlay',
	'RenéeMX',
	'BetoGDL',
	'VeroPuebla',
	'Adrián99',
	'CamilaQRO',
	'EmilioNL',
	'ReginaBet',
	'ÓscarPlay',
	'MónicaMX',
	'IvánTris',
	'NoéGana',
	'Fátima77',
	'AndrésMX',
	'NataliaTR',
	'CésarBet',
	'JazmínPlay',
	'Elías777',
	'PaolaMX',
	'TomásGana',
	'RocíoTris',
	'RubénCDMX',
	'Yolanda88',
	'DiegoOax',
	'MayraPue',
	'HéctorNL',
	'GretaMX',
	'IsabelT',
	'BrunoBet',
	'ClaudiaG',
	'Enrique7',
	'PatySuerte',
	'LuísÁngel',
	'MarisolMX',
	'RodrigoBet',
	'PilarGana',
	'JorgeCDMX',
	'Selene777',
	'GabyTris',
	'ArturoPlay',
	'ElenaQRO',
	'VíctorNL',
	'NormaLoto',
	'GermánBet',
	'BeatrizMX',
	'SamyPuebla',
	'Lorena88',
	'RafaGDL',
	'ItzelTris',
	'Manuelito',
	'CaritoMX',
	'Ernesto7',
	'Alejandra',
	'NachoBet',
	'LeticiaG',
	'FabiánPlay',
	'JulietaTR',
	'MartínMX',
	'Conchita',
	'Pancho777',
	'TeresaBet',
	'SantiGana',
	'NayeliMX',
	'JoaquínTR',
	'Daniela7',
	'RobertoNL',
	'Cristina',
	'LaloPlay',
	'Esperanza',
	'AgustínMX',
	'CarolinaG',
	'TereSuerte',
	'Bárbara88',
	'RicardoTR',
	'AuroraBet',
	'OctavioMX',
	'Georgina',
	'Ignacio7',
	'Mauricio',
	'CarmenMX',
	'Salvador',
	'BlancaBet',
	'ArmandoTR',
	'AriadnaMX',
	'Ismael777',
	'Patricia',
	'RogelioG',
	'Lourdes88',
	'VicenteMX',
	'ÁlvaroBet',
	'Milagros',
	'JavierTR',
	'Consuelo',
	'Esteban7',
	'Verónica',
	'RamónMX',
	'EduardoG',
	'Margarita',
	'Gustavo88',
	'TeresoBet',
	'RenataMX',
	'NoeliaTR',
	'Felipe777',
	'AliciaG',
	'EugenioMX',
	'PerlaBet',
	'YahirPlay',
	'SandraTR',
	'MelisaMX',
	'Orlando7',
	'TadeoGana',
	'AbrilLoto',
	'MirandaMX',
	'LeandroTR',
	'Jimena77',
	'UlisesBet',
	'RuthSuerte',
	'AbelCDMX',
	'YareliMX',
	'HugoTris',
	'Berenice',
	'Saúl777',
	'KikeGDL',
	'DulceBet',
	'MontseMX',
	'ChelaPlay',
	'ChavaTR',
	'LetyGana',
	'MajoMX',
	'PauSuerte',
	'TavoBet',
	'FerCDMX',
	'YamiPlay',
	'LinaMX',
	'ChioTris',
	'Vane777',
	'PabloNL',
	'MemoGana',
	'LupeBet',
	'TaniaMX',
	'ChecoTR',
	'KatiaPlay',
	'Aldo777',
	'RomiSuerte',
	'CharlyMX',
	'MiliGana',
	'JuliBet',
	'PonchoTR',
	'BettyMX',
	'GioPlay',
	'Nando77',
	'CeciSuerte',
	'RickyGDL',
	'AnaPau',
	'FridaMX',
	'LunaBet',
	'GaelTR',
	'Maximiliano',
	'Valentina',
	'Emiliano7',
	'Montserrat',
	'Sebastián',
	'CatalinaMX',
	'Mateo777',
	'RominaBet',
	'Santiago',
	'ValeriaQRO',
	'Leonardo',
	'Fernandita',
	'RegioLoto',
	'Tapatío777',
	'ChilangoMX',
	'PoblanaBet',
	'JarochoTR',
	'Yucateca',
	'Norteño88',
	'AztecaGana',
	'TequilaMX',
	'Mariachi7',
	'Chapultepec',
	'Coyoacán',
	'PolancoBet',
	'TlalpanMX',
	'Monterrey',
	'Guadalajara',
	'Querétaro',
	'PueblaPlay',
	'Toluca777',
	'MéridaMX',
	'OaxacaBet',
	'CancúnTR',
	'Tijuana7',
	'LeónGana',
	'MoreliaMX',
	'Veracruz',
	'Hermosillo',
	'Culiacán',
	'Mexicali',
	'Acapulco',
	'DurangoBet',
	'TampicoTR',
	'Zacatecas',
	'ColimaMX',
	'Campeche7',
	'TuxtlaG',
	'CelayaPlay',
	'Irapuato',
	'Mazatlán',
	'NogalesMX',
	'Rosarito',
	'LaPazBet',
	'OrizabaTR',
	'Tapachula',
	'Xalapa777',
	'TexcocoMX',
	'Cuernavaca',
	'Saltillo',
	'Torreón',
	'PachucaBet',
	'Ensenada',
	'Matamoros',
	'ReynosaMX',
	'VictoriaTR',
	'LuckyNacho',
	'SuerteAzul',
	'GanaHoyMX',
	'BoletoVerde',
	'TrisFeliz',
	'NumeroSanto',
	'MiSuerte77',
	'PremioClaro',
	'RachaVerde',
	'BolitaMX',
	'CincoDigitos',
	'Multiplica',
	'MiNumero7',
	'PremioMX',
	'JuegaSeguro',
	'GiroSuerte',
	'BonoTris',
	'ApuestaMX',
	'BuenaRacha',
	'SuerteNeta'
]

const BASE_PLAYS = [
	{ code: 'DIRECTA_5', nameKey: 'direct5', count: 5, positions: [0, 1, 2, 3, 4] },
	{ code: 'DIRECTA_4', nameKey: 'direct4', count: 4, positions: [1, 2, 3, 4] },
	{ code: 'DIRECTA_3', nameKey: 'direct3', count: 3, positions: [2, 3, 4] },
	{ code: 'PAR_INICIAL', nameKey: 'front2', count: 2, positions: [0, 1] },
	{ code: 'PAR_FINAL', nameKey: 'back2', count: 2, positions: [3, 4] },
	{ code: 'INICIAL', nameKey: 'front1', count: 1, positions: [0] },
	{ code: 'FINAL', nameKey: 'back1', count: 1, positions: [4] }
]

const BSOE_ITEMS = [
	{ key: 'BIG' },
	{ key: 'SMALL' },
	{ key: 'ODD' },
	{ key: 'EVEN' },
	{ key: 'BIG_ODD' },
	{ key: 'BIG_EVEN' },
	{ key: 'SMALL_ODD' },
	{ key: 'SMALL_EVEN' }
]

const PATTERN_ITEMS = [
	{ key: 'BAO_ZI_3D' },
	{ key: 'BAO_ZI_4D' },
	{ key: 'BAO_ZI_5D' },
	{ key: 'SAN_TIAO_4D' },
	{ key: 'SAN_TIAO_5D' },
	{ key: 'SAN_TIAO_PAIR_5D' },
	{ key: 'SI_TIAO_5D' }
]

const PAIR_ITEMS = [
	{ key: 'PAIR_2D' },
	{ key: 'PAIR_3D' },
	{ key: 'PAIR_4D' },
	{ key: 'PAIR_5D' },
	{ key: 'TWO_PAIR_4D' },
	{ key: 'TWO_PAIR_5D' }
]

const STRAIGHT_ITEMS = [
	{ key: 'STRAIGHT_3D' },
	{ key: 'STRAIGHT_4D' },
	{ key: 'STRAIGHT_5D' }
]

function rand(max) {
	return Math.floor(Math.random() * max)
}

function pick(list) {
	return list[rand(list.length)]
}

function randomDigits(count, unique = false) {
	const pool = [...DIGITS]
	const result = []
	for (let index = 0; index < count; index += 1) {
		const sourceIndex = unique ? rand(pool.length) : rand(DIGITS.length)
		result.push(unique ? pool.splice(sourceIndex, 1)[0] : DIGITS[sourceIndex])
	}
	return result
}

function sample(list, count) {
	const pool = [...list]
	const result = []
	const size = Math.min(count, pool.length)
	for (let index = 0; index < size; index += 1) {
		result.push(pool.splice(rand(pool.length), 1)[0])
	}
	return result
}

function randomPositions(min = 1, max = 5) {
	const count = min + rand(Math.max(1, max - min + 1))
	return sample(POSITIONS, count).sort((a, b) => a.index - b.index)
}

function positionLabel(item, options) {
	// 定位标签对齐投注页：DM / UM / C / D / U
	const index = Number(item && item.labelKey != null ? item.labelKey : item && item.index)
	return t('bet.posLabels.p' + (index + 1))
}

function itemLabel(group, item, options) {
	// 投注项标签对齐投注页 bet.betItem.*
	return t('bet.betItem.' + item.key)
}

function positionText(positions, options) {
	return positions.map((item) => positionLabel(item, options)).join('+')
}

function tokenList(values, tone = '') {
	return values.map((value) => ({ text: String(value), tone }))
}

function num(value, fallback) {
	return value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : fallback
}

function decimalPlaces(value) {
	const text = String(value)
	return text.indexOf('.') >= 0 ? text.split('.')[1].length : 0
}

function snapToStep(value, min, max, step) {
	const safeStep = Number(step || 1) || 1
	let next = Math.max(Number(min || 0), Number(value || 0))
	if (max != null) next = Math.min(Number(max), next)
	const snapped = Math.round((next - Number(min || 0)) / safeStep) * safeStep + Number(min || 0)
	return Number(snapped.toFixed(decimalPlaces(safeStep)))
}

function walkBetConfig(list, callback) {
	if (!Array.isArray(list)) return null
	for (let index = 0; index < list.length; index += 1) {
		const item = list[index]
		if (callback(item)) return item
		const child = walkBetConfig(item && item.children, callback)
		if (child) return child
		const betItem = walkBetConfig(item && item.betItems, callback)
		if (betItem) return betItem
	}
	return null
}

export function findLiveBetConfig(gameBetConfig, playCode, basePrizeRef) {
	const target = String(playCode || '')
	const baseRef = String(basePrizeRef || '')
	return walkBetConfig(gameBetConfig, (item) => {
		const configKey = String((item && item.configKey) || '')
		return configKey === target || (!!baseRef && configKey === baseRef)
	})
}

export function getLiveBetLimits(gameBetConfig, submitItem = {}) {
	const cfg = findLiveBetConfig(gameBetConfig, submitItem.playCode, submitItem.basePrizeRef) || {}
	const minBet = num(cfg.minBetAmount, 1)
	const maxBet = cfg.maxBetAmount != null ? num(cfg.maxBetAmount, null) : null
	const stepBet = num(cfg.stepAmount, 1)
	const minMp = num(cfg.minMpAmount, 0)
	const maxMp = cfg.maxMpAmount != null ? num(cfg.maxMpAmount, null) : null
	const stepMp = num(cfg.stepMpAmount, 1)
	return {
		minBet,
		maxBet,
		stepBet,
		minMp,
		maxMp,
		stepMp,
		mpStatus: cfg.mpStatus != null ? !!cfg.mpStatus : true
	}
}

export function normalizeLiveBetAmounts(bet, gameBetConfig) {
	if (!bet || !bet.submitItem) return bet
	const limits = getLiveBetLimits(gameBetConfig, bet.submitItem)
	const unitAmount = snapToStep(
		Number(bet.stakeAmount || bet.submitItem.unitAmount || limits.minBet),
		limits.minBet,
		limits.maxBet,
		limits.stepBet
	)
	let mpAmount = Number(bet.mpAmount || bet.submitItem.mpAmount || 0)
	const mpMax = Math.min(unitAmount, limits.maxMp != null ? limits.maxMp : unitAmount)
	if (!limits.mpStatus || mpMax <= 0) {
		mpAmount = 0
	} else if (mpAmount > 0) {
		mpAmount = snapToStep(mpAmount, 0, mpMax, limits.stepMp)
		if (mpAmount < limits.minMp) mpAmount = 0
	}
	const quantity = Math.max(1, Number(bet.submitItem.quantity || 1))
	const next = {
		...bet,
		stakeAmount: unitAmount,
		mpAmount,
		amount: `$${unitAmount + mpAmount}`,
		totalAmount: (unitAmount + mpAmount) * quantity,
		submitItem: {
			...bet.submitItem,
			unitAmount,
			mpAmount
		}
	}
	return next
}

function money(limits) {
	const safeLimits = limits || { minBet: 1, maxBet: null, stepBet: 1, minMp: 0, maxMp: null, stepMp: 1, mpStatus: true }
	const maxBet = safeLimits.maxBet != null ? safeLimits.maxBet : Math.max(safeLimits.minBet * 20, 20)
	const steps = Math.max(1, Math.min(12, Math.floor((maxBet - safeLimits.minBet) / safeLimits.stepBet) + 1))
	const base = snapToStep(safeLimits.minBet + rand(steps) * safeLimits.stepBet, safeLimits.minBet, safeLimits.maxBet, safeLimits.stepBet)
	const mpMax = Math.min(base, safeLimits.maxMp != null ? safeLimits.maxMp : base)
	let mp = 0
	if (safeLimits.mpStatus && mpMax > 0 && Math.random() > 0.58) {
		const mpMin = safeLimits.minMp || safeLimits.stepMp || 1
		const mpSteps = Math.max(1, Math.min(8, Math.floor((mpMax - mpMin) / safeLimits.stepMp) + 1))
		mp = snapToStep(mpMin + rand(mpSteps) * safeLimits.stepMp, 0, mpMax, safeLimits.stepMp)
		if (mp < safeLimits.minMp) mp = 0
	}
	return {
		stakeAmount: base,
		mpAmount: mp,
		totalAmount: base + mp
	}
}

function toNumbers(values) {
	return values.map((item) => Number(item)).filter((item) => Number.isFinite(item))
}

function createSubmitItem(overrides = {}) {
	return {
		playCode: overrides.playCode || '',
		modeKey: overrides.modeKey || '',
		numbers: overrides.numbers || [],
		positions: overrides.positions || [],
		selectedKeys: overrides.selectedKeys || [],
		sumItemKey: overrides.sumItemKey || '',
		dragonPositions: overrides.dragonPositions || [],
		tigerPositions: overrides.tigerPositions || [],
		danRows: overrides.danRows || [],
		unposN: overrides.unposN || null,
		unposDigits: overrides.unposDigits || [],
		danDigits: overrides.danDigits || [],
		tuoDigits: overrides.tuoDigits || [],
		mergeMode: !!overrides.mergeMode,
		packsQuantities: overrides.packsQuantities || {},
		basePrizeRef: overrides.basePrizeRef || '',
		unitAmount: Number(overrides.unitAmount || 1),
		mpAmount: Number(overrides.mpAmount || 0),
		quantity: Number(overrides.quantity || 1)
	}
}

function buildBet(playName, summary, tokens, extra = {}, gameBetConfig, options = {}) {
	const tempSubmitItem = createSubmitItem({
		playCode: extra.playCode,
		basePrizeRef: extra.basePrizeRef
	})
	const amount = money(getLiveBetLimits(gameBetConfig, tempSubmitItem))
	const submitItem = createSubmitItem({
		playCode: extra.playCode,
		modeKey: extra.modeKey,
		numbers: extra.submitNumbers || toNumbers(tokens.map((item) => item.text)),
		positions: extra.positions,
		selectedKeys: extra.selectedKeys,
		sumItemKey: extra.sumItemKey,
		dragonPositions: extra.dragonPositions,
		tigerPositions: extra.tigerPositions,
		danRows: extra.danRows,
		unposN: extra.unposN,
		unposDigits: extra.unposDigits,
		danDigits: extra.danDigits,
		tuoDigits: extra.tuoDigits,
		mergeMode: extra.mergeMode,
		packsQuantities: extra.packsQuantities,
		basePrizeRef: extra.basePrizeRef,
		unitAmount: amount.stakeAmount,
		mpAmount: amount.mpAmount,
		quantity: extra.quantity
	})
	const quantity = Math.max(1, Number(submitItem.quantity || 1))
	return {
		id: `live-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
		userName: pick(USERS),
		playName,
		summary,
		numbers: tokens.map((item) => item.text),
		tokens,
		amount: `$${amount.totalAmount}`,
		stakeAmount: amount.stakeAmount,
		mpAmount: amount.mpAmount,
		totalAmount: amount.totalAmount * quantity,
		submitItem,
		mpResult: Math.random() >= 0.5,
		createdAt: Date.now(),
		isFresh: true,
		...extra
	}
}

function createBaseBet(gameBetConfig, options = {}) {
	const play = pick(BASE_PLAYS)
	const playName = liveText(options, play.nameKey)
	const digits = randomDigits(play.count)
	return buildBet(playName, `${playName} ${digits.join('')}`, tokenList(digits), {
		playCode: play.code,
		modeKey: play.code.toLowerCase(),
		detailLines: [
			{ label: liveText(options, 'play'), value: playName },
			{ label: liveText(options, 'betNumber'), value: digits.join('') },
			{ label: liveText(options, 'position'), value: positionText(play.positions.map((index) => POSITIONS[index]), options) }
		]
	}, gameBetConfig, options)
}

function createPacksBet(gameBetConfig, options = {}) {
	const digits = randomDigits(5)
	const qtys = BASE_PLAYS.map((item) => `${liveText(options, item.nameKey)}×1`)
	const packName = liveText(options, 'pack')
	return buildBet(packName, `${packName} ${digits.join('')} · ${qtys.join(' / ')}`, tokenList(digits), {
		playCode: 'PACK',
		modeKey: 'pack',
		packsQuantities: BASE_PLAYS.reduce((map, item) => {
			map[item.code] = 1
			return map
		}, {}),
		detailLines: [
			{ label: liveText(options, 'play'), value: packName },
			{ label: liveText(options, 'number'), value: digits.join('') },
			{ label: liveText(options, 'combo'), value: qtys.join(' / ') }
		]
	}, gameBetConfig, options)
}

function createLocksBet(gameBetConfig, options = {}) {
	const lockOptions = [
		{ code: 'LOCK_120', nameKey: 'allPermutation', count: 5, unique: true },
		{ code: 'LOCK_24', nameKey: 'fourPermutation', count: 4, unique: true },
		{ code: 'LOCK_12', nameKey: 'pairPermutation', digits: () => {
			// 规则 [2,1,1]：一个对子 + 两个互不相同且不等于对子的数（如 1123）
			const pair = randomDigits(1)[0]
			const others = sample(DIGITS.filter((num) => num !== pair), 2)
			return [pair, pair, ...others]
		} },
		{ code: 'LOCK_6', nameKey: 'doublePairPermutation', digits: () => {
			const pairA = randomDigits(1)[0]
			const pairB = randomDigits(1, true).filter((num) => num !== pairA)[0] || DIGITS.find((num) => num !== pairA)
			return [pairA, pairA, pairB, pairB]
		} },
		{ code: 'LOCK_4', nameKey: 'triplePermutation', digits: () => {
			const triple = randomDigits(1)[0]
			const tail = DIGITS.filter((num) => num !== triple)[rand(9)]
			return [triple, triple, triple, tail]
		} },
		{ code: 'GRAN_3', nameKey: 'gran3', digits: () => {
			const pair = randomDigits(1)[0]
			const single = DIGITS.filter((num) => num !== pair)[rand(9)]
			return [pair, pair, single]
		} },
		{ code: 'GRAN_6', nameKey: 'gran6', count: 3, unique: true }
	]
	const play = pick(lockOptions)
	const playName = liveText(options, play.nameKey)
	const digits = play.digits ? play.digits() : randomDigits(play.count, play.unique)
	// 只生成独注订单（合注生成已按需求关闭）
	const merge = false
	return buildBet(playName, `${playName} ${digits.join('')} · ${merge ? liveText(options, 'merge') : liveText(options, 'single')}`, tokenList(digits), {
		playCode: play.code,
		modeKey: play.code.toLowerCase(),
		mergeMode: merge,
		quantity: merge ? 1 : Number(play.code.replace(/\D/g, '')) || 1,
		detailLines: [
			{ label: liveText(options, 'play'), value: playName },
			{ label: liveText(options, 'number'), value: digits.join('') },
			{ label: liveText(options, 'betMode'), value: merge ? liveText(options, 'merge') : liveText(options, 'single') }
		]
	}, gameBetConfig, options)
}

function createSumLikeBet(type, gameBetConfig, options = {}) {
	const isSum = type === 'SUM'
	const positions = randomPositions(2, 5)
	const maxValue = isSum ? positions.length * 9 : 9
	const count = 1 + rand(3)
	const values = sample(Array.from({ length: maxValue + 1 }, (_, index) => index), count).sort((a, b) => a - b)
	const name = isSum ? liveText(options, 'sum') : liveText(options, 'span')
	return buildBet(name, `${positionText(positions, options)} · ${name} ${values.join(', ')}`, tokenList(values, isSum ? 'gold' : 'blue'), {
		playCode: type,
		modeKey: type.toLowerCase(),
		positions: positions.map((item) => item.index),
		selectedKeys: values.map((item) => `${type}_${item}`),
		sumItemKey: `${positions.length}D`,
		submitNumbers: [],
		quantity: values.length,
		detailLines: [
			{ label: liveText(options, 'play'), value: name },
			{ label: liveText(options, 'position'), value: positionText(positions, options) },
			{ label: liveText(options, 'option'), value: values.join(', ') }
		]
	}, gameBetConfig, options)
}

function createBsoeBet(sumMode = false, gameBetConfig, options = {}) {
	const positions = sumMode ? randomPositions(2, 5) : randomPositions(1, 3)
	const items = sample(BSOE_ITEMS, 1 + rand(3))
	const name = sumMode ? liveText(options, 'sumBsoe') : liveText(options, 'positionBsoe')
	const labels = items.map((item) => itemLabel('bsoe', item, options))
	return buildBet(name, `${positionText(positions, options)} · ${labels.join(', ')}`, tokenList(labels, 'green'), {
		playCode: sumMode ? 'SUM_BSOE' : 'POSITION_BSOE',
		modeKey: sumMode ? 'sumBsoe' : 'positionBsoe',
		positions: positions.map((item) => item.index),
		selectedKeys: items.map((item) => item.key),
		sumItemKey: sumMode ? `${positions.length}D` : '',
		submitNumbers: [],
		quantity: Math.max(1, positions.length * items.length),
		detailLines: [
			{ label: liveText(options, 'play'), value: name },
			{ label: liveText(options, 'position'), value: positionText(positions, options) },
			{ label: liveText(options, 'option'), value: labels.join(', ') }
		]
	}, gameBetConfig, options)
}

function createDragonTigerBet(gameBetConfig, options = {}) {
	const fixed = [
		{ key: 'HEAD_TAIL', labelKey: 'headTail', dragon: [POSITIONS[0]], tiger: [POSITIONS[4]] },
		{ key: 'FRONT2_BACK2', labelKey: 'frontBack', dragon: [POSITIONS[0], POSITIONS[1]], tiger: [POSITIONS[3], POSITIONS[4]] }
	]
	const mode = Math.random() > 0.35 ? pick(fixed) : null
	const dragon = mode ? mode.dragon : randomPositions(1, 1)
	const tiger = mode
		? mode.tiger
		: sample(POSITIONS.filter((item) => !dragon.some((d) => d.index === item.index)), 1)
	const side = pick([{ key: 'DRAGON', labelKey: 'dragon' }, { key: 'TIGER', labelKey: 'tiger' }])
	const sideLabel = liveText(options, side.labelKey)
	const modeLabel = mode ? liveText(options, mode.labelKey) : `${positionText(dragon, options)}VS${positionText(tiger, options)}`
	const playName = liveText(options, 'dragonTiger')
	return buildBet(playName, `${modeLabel} · ${sideLabel}`, tokenList([sideLabel], side.key === 'DRAGON' ? 'red' : 'blue'), {
		playCode: 'DRAGON_TIGER',
		modeKey: mode ? mode.key : 'CUSTOM_POSITION',
		selectedKeys: [side.key],
		dragonPositions: dragon.map((item) => item.index),
		tigerPositions: tiger.map((item) => item.index),
		submitNumbers: [],
		detailLines: [
			{ label: liveText(options, 'play'), value: playName },
			{ label: liveText(options, 'dragonSide'), value: positionText(dragon, options) },
			{ label: liveText(options, 'tigerSide'), value: positionText(tiger, options) },
			{ label: liveText(options, 'bet'), value: sideLabel }
		]
	}, gameBetConfig, options)
}

function createTypeBet(kind, gameBetConfig, options = {}) {
	const list = kind === 'PAIR' ? PAIR_ITEMS : kind === 'STRAIGHT' ? STRAIGHT_ITEMS : PATTERN_ITEMS
	const items = sample(list, 1 + rand(2))
	const group = kind === 'PAIR' ? 'pair' : kind === 'STRAIGHT' ? 'straight' : 'pattern'
	const nameMap = { PAIR: liveText(options, 'pair'), STRAIGHT: liveText(options, 'straight'), PATTERN_COMBO: liveText(options, 'patternCombo') }
	const labels = items.map((item) => itemLabel(group, item, options))
	return buildBet(nameMap[kind], labels.join(', '), tokenList(labels, 'purple'), {
		playCode: kind,
		modeKey: kind.toLowerCase(),
		selectedKeys: items.map((item) => item.key),
		submitNumbers: [],
		quantity: items.length,
		detailLines: [
			{ label: liveText(options, 'play'), value: nameMap[kind] },
			{ label: liveText(options, 'option'), value: labels.join(', ') }
		]
	}, gameBetConfig, options)
}

function createCompoundBet(gameBetConfig, options = {}) {
	const count = pick([3, 4, 5])
	const digits = randomDigits(count + rand(3), true)
	// 只生成独注订单（合注生成已按需求关闭）
	const merge = false
	const playName = liveText(options, 'compound')
	const modeName = t('bet.betItem.COMPOUND_' + count + 'D')
	return buildBet(playName, `${modeName} ${digits.join('')} · ${merge ? liveText(options, 'merge') : liveText(options, 'single')}`, tokenList(digits), {
		playCode: 'COMPOUND',
		modeKey: `COMPOUND_${count}D`,
		basePrizeRef: `DIRECTA_${count}`,
		mergeMode: merge,
		quantity: merge ? 1 : Math.max(1, digits.length),
		detailLines: [
			{ label: liveText(options, 'play'), value: modeName },
			{ label: liveText(options, 'numberPool'), value: digits.join('') },
			{ label: liveText(options, 'betMode'), value: merge ? liveText(options, 'merge') : liveText(options, 'single') }
		]
	}, gameBetConfig, options)
}

function createPositionDanBet(gameBetConfig, options = {}) {
	const rows = sample(POSITIONS, 2 + rand(3)).map((pos) => ({
		label: positionLabel(pos, options),
		position: pos.index,
		digits: randomDigits(1 + rand(3), true).sort()
	})).sort((a, b) => a.position - b.position)
	const playName = liveText(options, 'positionDan')
	return buildBet(playName, rows.map((row) => `${row.label}:${row.digits.join('')}`).join(' / '), tokenList(rows.map((row) => row.label), 'green'), {
		playCode: 'POSITION_DAN',
		modeKey: `POSITION_DAN_${rows.length}D`,
		danRows: rows.map((row) => ({
			position: row.position,
			digits: toNumbers(row.digits)
		})),
		submitNumbers: [],
		quantity: rows.reduce((sum, row) => sum + row.digits.length, 0),
		detailLines: [
			{ label: liveText(options, 'play'), value: playName },
			{ label: liveText(options, 'positionNumbers'), value: rows.map((row) => `${row.label}:${row.digits.join('')}`).join(' / ') }
		]
	}, gameBetConfig, options)
}

function createNoPositionDanBet(gameBetConfig, options = {}) {
	const n = 1 + rand(5)
	const digits = randomDigits(n + rand(3), true).sort()
	const playName = liveText(options, 'noPositionDan')
	const modeName = t('bet.betItem.NO_POSITION_DAN_' + n + 'D')
	return buildBet(playName, `${modeName} · ${digits.join('')}`, tokenList(digits), {
		playCode: 'NO_POSITION_DAN',
		modeKey: `NO_POSITION_DAN_${n}D`,
		unposN: n,
		unposDigits: toNumbers(digits),
		submitNumbers: [],
		quantity: Math.max(1, digits.length),
		detailLines: [
			{ label: liveText(options, 'play'), value: modeName },
			{ label: liveText(options, 'number'), value: digits.join(', ') }
		]
	}, gameBetConfig, options)
}

function createDanTuoBet(gameBetConfig, options = {}) {
	const n = pick([3, 4, 5])
	const dan = randomDigits(1, true)
	const tuo = sample(DIGITS.filter((item) => dan.indexOf(item) === -1), (n - 1) + rand(3))
	// 只生成独注订单（合注生成已按需求关闭）
	const merge = false
	const playName = liveText(options, 'danTuo')
	const modeName = liveText(options, 'danTuo') + ' ' + n + 'D'
	return buildBet(playName, `${modeName} · ${liveText(options, 'dan')}${dan.join('')} ${liveText(options, 'tuo')}${tuo.join('')} · ${merge ? liveText(options, 'merge') : liveText(options, 'single')}`, [
		...tokenList(dan, 'red'),
		...tokenList(tuo, 'green')
	], {
		playCode: 'DAN_TUO',
		modeKey: `DAN_TUO_${n}D`,
		danDigits: toNumbers(dan),
		tuoDigits: toNumbers(tuo),
		mergeMode: merge,
		submitNumbers: [],
		quantity: merge ? 1 : Math.max(1, tuo.length),
		detailLines: [
			{ label: liveText(options, 'play'), value: modeName },
			{ label: liveText(options, 'danDigit'), value: dan.join(', ') },
			{ label: liveText(options, 'tuoDigit'), value: tuo.join(', ') },
			{ label: liveText(options, 'betMode'), value: merge ? liveText(options, 'merge') : liveText(options, 'single') }
		]
	}, gameBetConfig, options)
}

const CREATORS = [
	createBaseBet,
	createPacksBet,
	createLocksBet,
	(gameBetConfig, options) => createSumLikeBet('SUM', gameBetConfig, options),
	(gameBetConfig, options) => createSumLikeBet('SPAN', gameBetConfig, options),
	(gameBetConfig, options) => createBsoeBet(false, gameBetConfig, options),
	(gameBetConfig, options) => createBsoeBet(true, gameBetConfig, options),
	createDragonTigerBet,
	(gameBetConfig, options) => createTypeBet('PATTERN_COMBO', gameBetConfig, options),
	(gameBetConfig, options) => createTypeBet('PAIR', gameBetConfig, options),
	(gameBetConfig, options) => createTypeBet('STRAIGHT', gameBetConfig, options),
	createCompoundBet,
	createPositionDanBet,
	createNoPositionDanBet,
	createDanTuoBet
]

export function getNextLiveBetDelay() {
	return 300 + Math.floor(Math.random() * 1201)
}

export function getRandomLiveBetUserName() {
	return pick(USERS)
}

export function createRandomLiveBet(gameBetConfig, options = {}) {
	return pick(CREATORS)(gameBetConfig, options)
}

export function createInitialLiveBets(count = 5, gameBetConfig, options = {}) {
	const now = Date.now()
	return Array.from({ length: count }, (_, index) => ({
		...createRandomLiveBet(gameBetConfig, options),
		createdAt: now - (index + 1) * 3200,
		isFresh: false
	}))
}
