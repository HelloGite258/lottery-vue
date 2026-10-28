/**
 * 首页玩法卡片的展示数据集。
 *
 * 卡片长什么样完全由这里的字段决定，组件只负责按字段渲染，不写死任何一张卡：
 *   title    大标题（玩法族名，如 Directa 3）
 *   variant  副名（Final / Central / Inicial / Nones），渲染成金色那行
 *   slots    号码球。数字直接显示；BLANK 渲染成占位的 X 球。长度不限，几个球就渲染几个
 *   marker   中间那个图标：靶心 / 指向后 / 指向前 / 不显示
 *   playCode 点击后带去投注页的玩法标识
 *
 * 加新卡片只要往数组里追加一条，不用改组件。
 */

// 占位球（图里那个 X）
export const GAME_CARD_BLANK = 'x'

export const GAME_CARD_MARKER = {
	TARGET: 'target',			// 靶心：命中位置在中间
	FORWARD: 'forward',			// 指向前：命中位置靠前
	BACK: 'back',				// 指向后：命中位置靠后
	CHEVRONS_LEFT: 'chevronsLeft',	// 双箭头朝左
	CHEVRONS_RIGHT: 'chevronsRight',// 双箭头朝右
	CHEVRONS_BOTH: 'chevronsBoth',	// 一左一右，表示两端
	PAIR: 'pair',				// 两个金球 + 短横，配合 pair 字段
	NONE: 'none'				// 不显示
}

const B = GAME_CARD_BLANK

export const HOME_GAME_CARDS = [
	{
		key: 'directa3-final',
		title: 'Directa 3',
		variant: 'Final',
		// X X 3 4 5 —— 命中位置在末尾，所以标记指向后
		slots: [B, B, '3', '4', '5'],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'DIRECTA_3'
	},
	{
		key: 'directa3-central',
		title: 'Directa 3',
		variant: 'Central',
		// X 2 3 4 X —— 命中位置居中，用靶心
		slots: [B, '2', '3', '4', B],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'DIRECTA_3'
	},
	{
		key: 'directa3-inicial',
		title: 'Directa 3',
		variant: 'Inicial',
		// 1 2 3 X X —— 命中位置靠前
		slots: ['1', '2', '3', B, B],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'DIRECTA_3'
	},
	{
		key: 'directa3-nones',
		title: 'Directa 3',
		variant: 'Nones',
		// 1 X 3 X 5 —— 间隔命中，没有方向可言，不放标记
		slots: ['1', B, '3', B, '5'],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'DIRECTA_3'
	},
	/* ---------- Directa 4：4 位直选 ---------- */
	{
		key: 'directa4-final',
		title: 'Directa 4',
		variant: 'Final',
		slots: [B, '2', '3', '4', '5'],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'DIRECTA_4'
	},
	{
		key: 'directa4-inicial',
		title: 'Directa 4',
		variant: 'Inicial',
		slots: ['1', '2', '3', '4', B],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'DIRECTA_4'
	},
	{
		key: 'directa4-xtremos',
		title: 'Directa 4',
		variant: 'Xtremos',
		slots: ['1', '2', B, '4', '5'],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'DIRECTA_4'
	},

	/*
		---------- Directa 5 ----------
		五位全中，没有选位可挑，所以副名不写玩法变体而写 Packs：
		变体那行留空的话，这张卡比同排少一行文字，视觉上会空一块。
		跳转也跟着去 PACK —— 它的默认选位就是 1~5 全选，和卡面一致。
	*/
	{
		key: 'directa5-packs',
		title: 'Directa 5',
		variant: 'Packs',
		slots: ['1', '2', '3', '4', '5'],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'PACK'
	},

	/*
		---------- 以下 1 位 / 2 位的都走定位胆 ----------
		直选 2/1 的选位是写死的，改不了，所以这些卡片跳到 POSITION_DAN，
		由它的 danPositions 承接卡面上的位置。
	*/
	{
		key: 'digito-inicial',
		title: 'Dígito',
		variant: 'Inicial',
		slots: ['1', B, B, B, B],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'POSITION_DAN'
	},
	{
		key: 'digito-segundo',
		title: 'Segundo',
		variant: 'Dígito',
		slots: [B, '2', B, B, B],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'POSITION_DAN'
	},
	{
		key: 'digito-tercer',
		title: 'Tercer',
		variant: 'Dígito',
		slots: [B, B, '3', B, B],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'POSITION_DAN'
	},
	{
		key: 'digito-cuarto',
		title: 'Cuarto',
		variant: 'Dígito',
		slots: [B, B, B, '4', B],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'POSITION_DAN'
	},
	{
		key: 'digito-final',
		title: 'Dígito',
		variant: 'Final',
		slots: [B, B, B, B, '5'],
		marker: GAME_CARD_MARKER.TARGET,
		playCode: 'POSITION_DAN'
	},
	{
		key: 'par-inicial',
		title: 'Par',
		variant: 'Inicial',
		slots: ['1', '2', B, B, B],
		marker: GAME_CARD_MARKER.PAIR,
		pair: ['1', '2'],
		playCode: 'POSITION_DAN'
	},
	{
		key: 'par-final',
		title: 'Par',
		variant: 'Final',
		slots: [B, B, B, '4', '5'],
		marker: GAME_CARD_MARKER.PAIR,
		pair: ['4', '5'],
		playCode: 'POSITION_DAN'
	},
	{
		key: 'par-laterales',
		title: 'Par',
		variant: 'Laterales',
		slots: ['1', B, B, B, '5'],
		marker: GAME_CARD_MARKER.CHEVRONS_BOTH,
		playCode: 'POSITION_DAN'
	},
	{
		key: 'par-lateral-izquierdo',
		title: 'Par Lateral',
		variant: 'Izquierdo',
		slots: [B, '2', '3', B, B],
		marker: GAME_CARD_MARKER.CHEVRONS_LEFT,
		playCode: 'POSITION_DAN'
	},
	{
		key: 'par-lateral-derecho',
		title: 'Par Lateral',
		variant: 'Derecho',
		slots: [B, B, '3', '4', B],
		marker: GAME_CARD_MARKER.CHEVRONS_RIGHT,
		playCode: 'POSITION_DAN'
	}
]

export function isBlankSlot(slot) {
	return String(slot) === GAME_CARD_BLANK
}

/**
 * slots 里非占位的下标 = 投注页的选位。
 *
 * 卡面上那几个数字是「第几位」而不是号码，所以 Nones 的 [1, X, 3, X, 5]
 * 对应的是 0-based 的 [0, 2, 4]，正好就是 mobileBetStep2 里 ticket.positions 的口径
 * （0~4，允许不连续）。
 */
export function slotsToPositions(slots) {
	return (Array.isArray(slots) ? slots : [])
		.map((slot, index) => (isBlankSlot(slot) ? -1 : index))
		.filter((index) => index >= 0)
}
