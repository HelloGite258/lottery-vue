/**
 * 首页「TRIS 中奖播报」演示数据。
 *
 * 真实环境这里应该是后端「最近中奖」列表（目前没有对应接口）。
 * 接上接口后不用改模板：把服务端返回的 list 按同样字段（avatar / user / chipKey / period / amountText）
 * 塞进 MobileHome 的 trisWinFeed 即可，字段对不上就在 map 里转一层。
 *
 * 玩法口径（2026-11 修正）：
 * TRIS 实际只有 10 个玩法块 —— DIRECTA 2/SUPER 3/4/5、RAPIDO、DIRECTA 3/4/5、NO FIJA、SUMA，
 * 就是投注页 type-bet-item-chip 那 10 块（见 mobileBetStep2.chipKeyOf）。
 * 所以这里只列这 10 个 chipKey，展示名走 i18n 的 bet.chip.*，和投注页用的是同一套词条：
 * 西语 DIRECTA 2 / RAPIDO / NO FIJA / SUMA，中文 直选2 / 定位胆 / 不定位胆 / 和值。
 * 之前用 bet.betItem.* 里的 LOCK 12、Cualquier orden、Dragón Tigre 等，都是后台配置里存在、
 * 但首页快捷块并不展示的玩法，播报里出现会让人找不到对应入口，已剔除。
 */

/**
 * 玩法池 + 出现权重。真实播报里小额玩法远比「直选5」常见，
 * 所以按投注热度给权重，避免 12 条里冒出三个 DIRECTA 5 这种一眼假的列表。
 *
 * weight 依据投注页默认选中的块（SUPER 2 / DIRECTA 3 / SUMA 最常用）大致给。
 */
const CHIP_WEIGHTS = {
	s2: 4,
	s3: 2,
	s4: 2,
	s5: 1,
	rapido: 3,
	d3: 4,
	d4: 3,
	d5: 1,
	nofija: 3,
	suma: 3
}

/**
 * 派彩区间：按 betJson.json 的 prizeRate 量级给，保持难度越高金额越大的关系。
 * DIRECTA_5 50000 / DIRECTA_4 5000 / DIRECTA_3 500 / PAR_INICIAL 50，
 * UNPOS 2.3~99、POSITION_DAN 9.5、SUM 10~1000。
 * 金额只是「别人中了多少」，不等于赔率，所以做成年化后的合理区间即可。
 */
const PRIZE_RANGE = {
	d5: [6800, 32000],
	d4: [2600, 14000],
	d3: [520, 3200],
	s5: [2400, 11000],
	s4: [900, 4600],
	s3: [320, 1600],
	s2: [180, 1100],
	rapido: [60, 520],
	nofija: [70, 680],
	suma: [80, 900]
}

/**
 * TRIS 的单注价（MXN）。玩家买的是「注数 × 8.5」，派彩 = 注数 × 赔率，
 * 所以任何一条真实派彩都必然是 8.5 的整数倍 —— 出现 $3,200.00 这种整数
 * 反而是最容易被看穿的假数据。下面金额一律按 8.5 的倍数生成。
 */
const TICKET_PRICE = 8.5

const AVATAR_TOTAL = 19
// 期号跟真实开奖期号同量级（5 位数，见 draw-notice-host 的 36814），4 位数一眼假
const BASE_PERIOD = 36814

/**
 * 墨西哥手机号是 10 位：2 位区号（lada）+ 8 位号码。掩码展示保留区号和尾 4 位，
 * 中间 4 位打星，例如 55****4321。这里只用真实存在的两位数区号，
 * 避免出现 16****63 这种 8 位数、既不是墨西哥号也不像手机号的串。
 */
const MX_AREA_CODES = [
	'55', // CDMX
	'56', // CDMX / Edomex
	'33', // Guadalajara
	'81', // Monterrey
	'22', // Puebla
	'44', // Cuernavaca
	'77', // Pachuca
	'99', // Villahermosa
	'62', // Hermosillo
	'74' // Chilpancingo
]

function shuffle(list) {
	const out = list.slice()
	for (let i = out.length - 1; i > 0; i -= 1) {
		const j = Math.floor(Math.random() * (i + 1))
		const tmp = out[i]
		out[i] = out[j]
		out[j] = tmp
	}
	return out
}

// 按权重摊平成一个池，洗牌后逐个取，取完再洗
function buildPool() {
	const pool = []
	Object.keys(CHIP_WEIGHTS).forEach((key) => {
		const weight = CHIP_WEIGHTS[key]
		for (let i = 0; i < weight; i += 1) pool.push(key)
	})
	return shuffle(pool)
}

function maskUser() {
	// 墨西哥手机号掩码：区号(2) + **** + 尾 4 位，共 10 位，如 55****4321
	const area = MX_AREA_CODES[Math.floor(Math.random() * MX_AREA_CODES.length)]
	const tail = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
	return `${area}****${tail}`
}

function prizeAmount(chipKey) {
	const range = PRIZE_RANGE[chipKey] || [100, 1000]
	// 先算出区间内的「注数」上下限，再按注数派彩，保证结果一定是 8.5 的整数倍
	const minTickets = Math.ceil(range[0] / TICKET_PRICE)
	const maxTickets = Math.max(Math.floor(range[1] / TICKET_PRICE), minTickets)
	const tickets = minTickets + Math.floor(Math.random() * (maxTickets - minTickets + 1))
	// 8.5 × 整数不会有浮点误差（0.5 的倍数在二进制里可精确表示），乘完仍是 .0 / .5 结尾
	return tickets * TICKET_PRICE
}

function formatAmount(value) {
	return '$' + Number(value).toLocaleString('en-US', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})
}

export function buildTrisWinFeed(count = 12) {
	// 玩法池洗牌后再取，同一屏不会出现相邻重复；用尽后重新洗
	let pool = buildPool()
	// 头像同样洗牌取，避免两行同一个人
	let avatarPool = shuffle(
		Array.from({ length: AVATAR_TOTAL }, (_, i) => i + 1)
	)

	const list = []
	let period = BASE_PERIOD
	let lastChip = ''

	for (let i = 0; i < count; i += 1) {
		if (!pool.length) pool = buildPool()
		let chipKey = pool.pop()
		// 池子里恰好排到同一个玩法时，和上一条换一下，避免相邻两条一样
		if (chipKey === lastChip && pool.length) {
			const alt = pool.pop()
			pool.push(chipKey)
			chipKey = alt
		}
		lastChip = chipKey

		if (!avatarPool.length) {
			avatarPool = shuffle(Array.from({ length: AVATAR_TOTAL }, (_, k) => k + 1))
		}
		const avatarIndex = avatarPool.pop()

		// 最近一期（最新）在最上面，往下期号递减，两条共用一期
		if (i > 0 && i % 2 === 0) period -= 1

		const amount = prizeAmount(chipKey)
		list.push({
			id: `tris-win-${i}-${chipKey}-${period}`,
			avatar: `/static/userAvatar/avatar${avatarIndex}.webp`,
			user: maskUser(),
			chipKey,
			period: `#${period}`,
			amountText: formatAmount(amount)
		})
	}
	return list
}
