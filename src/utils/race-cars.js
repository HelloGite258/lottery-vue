/**
 * 自营赛车/飞机的载具字典(唯一真源):后端 betNumbers / result_numbers 里存的是车 id(0 基:0~4),
 * 玩家看到的永远是编号(1 基:1~5)+ 昵称 + 车色。玩法页、注单页、开奖通知弹窗都从这里取,
 * 避免各处把 0 基 id 当编号直接显示("0 号车"并不存在)。
 *
 * betNumbers 约定(与 game-business racingLotteryBet / 结算 computeRankPlay 一致):
 *   POS_x         "车id:名次"      如 "3:1"  = 4 号车 拿第 1 名
 *   DT_CUSTOM     "A>B"            如 "0>2"  = 1 号车 名次先于 3 号车
 *   TOP2_STRAIGHT "a|b"  TOP3_STRAIGHT "a|b|c"  按名次顺序的车 id
 * result_numbers  "3,1,4,0,2"      按名次的车 id(下标 0 = 冠军)
 */
export const RACE_PRODUKS = ['RACE_PLANE', 'RACE_CAR']

const COLORS = {
	RACE_PLANE: ['#4f7bff', '#17c98a', '#b98cff', '#ff5d73', '#279FF4'],   // 5 号机身白金色,标识色用橘色
	RACE_CAR: ['#4f7bff', '#17c98a', '#b98cff', '#ff5d73', '#51ADEE']
}
const NAMES = {
	// 飞机:短西语名(车道水印只放得下 ≤10 字母),按颜色 蓝闪电/绿毒液/紫暗影/红火焰/橘太阳
	RACE_PLANE: ['Rayo', 'Veneno', 'Sombra', 'Fuego', 'Solar'],
	RACE_CAR: ['Mirage', 'Crosshairs', 'Shockwave', 'Sideswipe', 'Bumblebee']
}
const FALLBACK_COLOR = '#7a8a99'

function normProduk(code) {
	return String(code || '').toUpperCase()
}

export function isRaceProduk(code) {
	return RACE_PRODUKS.indexOf(normProduk(code)) !== -1
}

/** 某站点的 5 台载具 [{ id, num, name, color }](id 0 基、num 1 基) */
export function raceCars(produkCode) {
	const p = normProduk(produkCode)
	const colors = COLORS[p] || COLORS.RACE_CAR
	const names = NAMES[p] || NAMES.RACE_CAR
	return colors.map((color, i) => ({ id: i, num: i + 1, name: names[i] || '', color }))
}

/** 单台载具;id 越界也给个可显示的兜底(num=id+1) */
export function raceCar(produkCode, id) {
	const n = Number(id)
	const list = raceCars(produkCode)
	return list[n] || { id: n, num: Number.isFinite(n) ? n + 1 : '?', name: '', color: FALLBACK_COLOR }
}

/** 游戏名(i18n):RACE_PLANE → games.planeName,RACE_CAR → games.carName;t 传 this.$t */
export function raceGameName(produkCode, t) {
	const p = normProduk(produkCode)
	if (typeof t !== 'function') return p
	return t(p === 'RACE_PLANE' ? 'games.planeName' : 'games.carName')
}

/** "3,1,4,0,2" / "3|1|4" → [3,1,4,0,2] */
export function parseRaceIds(str) {
	return String(str === null || str === undefined ? '' : str)
		.split(/[,|]/)
		.map((x) => parseInt(String(x).trim(), 10))
		.filter((x) => !isNaN(x))
}

/** 开奖名次 → 按到达顺序的色球 [{ rank, id, num, name, color }] */
export function raceRankingChips(produkCode, resultNumbers) {
	return parseRaceIds(resultNumbers).map((id, i) => ({ rank: i + 1, ...raceCar(produkCode, id) }))
}

/**
 * 注单描述(注单页/弹窗用):按 modeKey + betNumbers 给出 { title, text, chips, parts }
 *   title 玩法名(i18n);text 纯文字一句话(如 "1.º · Thundercracker (1)");chips 涉及的载具(按出现顺序);
 *   parts 富文本分段 [{ type:'text', text } | { type:'car', car }],模板把 car 段渲成车色球(球上有编号)、文字段原样排,
 *        统一不带昵称:定位 "1.º · ●",对决 "● llegará antes que ●",前二/前三 "1.º ● · 2.º ● · 3.º ●"
 */
export function describeRaceBet(produkCode, modeKey, betNumbers, t) {
	const tt = typeof t === 'function' ? t : (k) => k
	const mode = String(modeKey || '').toUpperCase()
	const raw = String(betNumbers === null || betNumbers === undefined ? '' : betNumbers).trim()
	const label = (car) => `${car.name || ''}${car.name ? ' ' : ''}(${car.num})`.trim()
	const T = (text) => ({ type: 'text', text })
	const C = (car) => ({ type: 'car', car })
	// 注单里统一只放色球(球上有编号),不带昵称 —— 昵称只在玩法页/结算卡展示
	const N = (car) => [C(car)]

	if (/^POS_\d$/.test(mode) || /^\d+:\d+$/.test(raw)) {
		const m = raw.match(/^(\d+):(\d+)$/)
		const car = raceCar(produkCode, m ? m[1] : NaN)
		const rank = m ? Number(m[2]) : Number(mode.replace('POS_', '')) || 0
		return {
			title: tt('racing.positionTitle'),
			text: `${tt('racing.nth', { n: rank })} · ${label(car)}`,
			chips: [car],
			parts: [T(`${tt('racing.nth', { n: rank })} ·`), ...N(car)]
		}
	}
	if (mode === 'DT_CUSTOM' || raw.indexOf('>') !== -1) {
		const ab = raw.split('>')
		const a = raceCar(produkCode, ab[0])
		const b = raceCar(produkCode, ab[1])
		return {
			title: tt('racing.duelTitle'),
			text: `${label(a)} ${tt('racing.duelSummaryMid')} ${label(b)}`,
			chips: [a, b],
			parts: [...N(a), T(tt('racing.duelSummaryMid')), ...N(b)]
		}
	}
	if (mode === 'TOP2_STRAIGHT' || mode === 'TOP3_STRAIGHT' || raw.indexOf('|') !== -1) {
		const cars = parseRaceIds(raw).map((id) => raceCar(produkCode, id))
		const n = mode === 'TOP3_STRAIGHT' ? 3 : (mode === 'TOP2_STRAIGHT' ? 2 : cars.length)
		// 前二/前三一注涉及 2~3 台车,带昵称会折成两行;这里只放名次 + 色球(球上有编号),保证一行排完
		const parts = []
		cars.forEach((c, i) => {
			if (i > 0) parts.push(T('·'))
			parts.push(T(tt('racing.nth', { n: i + 1 })), C(c))
		})
		return {
			title: tt('racing.topTitle', { n }),
			text: cars.map((c, i) => `${tt('racing.nth', { n: i + 1 })} ${label(c)}`).join(' · '),
			chips: cars,
			parts
		}
	}
	return { title: mode || '', text: raw, chips: [], parts: [T(raw)] }
}
