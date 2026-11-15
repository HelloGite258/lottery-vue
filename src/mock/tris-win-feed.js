/**
 * 首页「TRIS 中奖播报」演示数据。
 *
 * 真实环境这里应该是后端「最近中奖」列表（目前没有对应接口）。
 * 接上接口后不用改模板：把服务端返回的 list 按同样字段（avatar / user / chipKey / period / amountText）
 * 塞进 MobileHome 的 trisWinFeed 即可，字段对不上就在 map 里转一层。
 *
 * 玩法口径（2026-11 修正）：
 * TRIS 实际只有 10 个玩法块 —— SUPER 2/3/4/5、RAPIDO、DIRECTA 3/4/5、NO FIJA、SUMA，
 * 就是投注页 type-bet-item-chip 那 10 块（见 mobileBetStep2.chipKeyOf）。
 * 所以这里只列这 10 个 chipKey，展示名走 i18n 的 bet.chip.*，和投注页用的是同一套词条：
 * 西语 SUPER 2 / RAPIDO / NO FIJA / SUMA，中文 超级2 / 定位胆 / 不定位胆 / 和值。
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

const AVATAR_TOTAL = 19
// 期号跟真实开奖期号同量级（5 位数，见 draw-notice-host 的 36814），4 位数一眼假
const BASE_PERIOD = 36814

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
	// 参考稿那种掩码：两位数字 + **** + 两位数字
	const head = String(Math.floor(Math.random() * 90) + 10).slice(0, 2)
	const tail = String(Math.floor(Math.random() * 90) + 10).slice(0, 2)
	return `${head}****${tail}`
}

function prizeAmount(chipKey) {
	const range = PRIZE_RANGE[chipKey] || [100, 1000]
	const raw = range[0] + Math.random() * (range[1] - range[0])
	// 大额按 50 取整、小额按 10 取整，像真实派彩
	const step = raw > 3000 ? 50 : 10
	return Math.round(raw / step) * step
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
