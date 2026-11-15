/**
 * 首页「TRIS 中奖播报」演示数据。
 *
 * 真实环境这里应该是后端「最近中奖」列表（目前没有对应接口）。
 * 接上接口后不用改模板：把服务端返回的 list 按同样字段（avatar / user / playKey / period / amountText）
 * 塞进 MobileHome 的 trisWinFeed 即可，字段对不上就在 map 里转一层。
 */

/**
 * 玩法一律用 i18n key（bet.betItem.*），不写死展示字符串：
 * 1) 三语自动跟投注页保持一致，不会出现某个语言下没有的玩法；
 * 2) 只挑 src/pages/bet/betJson.json 里真实存在的配置项，
 *    已剔除 TRIS EXPRESS / TRIS PICK 3 / SUPER SUMA 这类本平台没有的玩法。
 */
const PLAY_KEYS = [
	'DIRECTA_5',
	'DIRECTA_4',
	'DIRECTA_3',
	'DIRECTA_3D',
	'PACK',
	'GRAN_3',
	'GRAN_6',
	'LOCK_120',
	'LOCK_24',
	'LOCK_12',
	'LOCK_6',
	'LOCK_4',
	'PAR_INICIAL',
	'PAR_FINAL',
	'INICIAL',
	'FINAL',
	'SUM',
	'SPAN',
	'PAIR',
	'STRAIGHT',
	'DRAGON_TIGER'
]

// 派彩区间按玩法赔率梯度给，避免「和值中 8 千」「直选 5 中 120」这种一眼假的组合
const PRIZE_RANGE = {
	DIRECTA_5: [6200, 16800],
	DIRECTA_4: [2400, 7600],
	DIRECTA_3: [600, 3200],
	DIRECTA_3D: [500, 2800],
	PACK: [420, 2600],
	GRAN_3: [300, 1800],
	GRAN_6: [220, 1300],
	LOCK_120: [1600, 5200],
	LOCK_24: [1200, 4200],
	LOCK_12: [800, 3000],
	LOCK_6: [600, 2200],
	LOCK_4: [500, 1900],
	PAR_INICIAL: [180, 1100],
	PAR_FINAL: [180, 1100],
	INICIAL: [140, 900],
	FINAL: [140, 900],
	SUM: [110, 760],
	SPAN: [110, 700],
	PAIR: [150, 980],
	STRAIGHT: [160, 1000],
	DRAGON_TIGER: [150, 950]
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

function maskUser() {
	// 参考稿那种掩码：两位数字 + **** + 两位数字
	const head = String(Math.floor(Math.random() * 90) + 10).slice(0, 2)
	const tail = String(Math.floor(Math.random() * 90) + 10).slice(0, 2)
	return `${head}****${tail}`
}

function prizeAmount(playKey) {
	const range = PRIZE_RANGE[playKey] || [120, 1200]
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
	let pool = shuffle(PLAY_KEYS)
	// 头像同样洗牌取，避免两行同一个人
	let avatarPool = shuffle(
		Array.from({ length: AVATAR_TOTAL }, (_, i) => i + 1)
	)

	const list = []
	let period = BASE_PERIOD

	for (let i = 0; i < count; i += 1) {
		if (!pool.length) pool = shuffle(PLAY_KEYS)
		const playKey = pool.pop()

		if (!avatarPool.length) {
			avatarPool = shuffle(Array.from({ length: AVATAR_TOTAL }, (_, k) => k + 1))
		}
		const avatarIndex = avatarPool.pop()

		// 最近一期（最新）在最上面，往下期号递减，两条共用一期
		if (i > 0 && i % 2 === 0) period -= 1

		const amount = prizeAmount(playKey)
		list.push({
			id: `tris-win-${i}-${playKey}-${period}`,
			avatar: `/static/userAvatar/avatar${avatarIndex}.webp`,
			user: maskUser(),
			playKey,
			period: `#${period}`,
			amountText: formatAmount(amount)
		})
	}
	return list
}
