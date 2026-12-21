// 玩法规则内容。
// META（语言无关）：emoji 图标、难度 level、家族 family（决定主题色）
// 各语言块：what(玩法说明) / steps(如何参与·步骤) / win(如何中奖) / odds(注数·赔率) / example(示例) / tips(温馨提示)
import { t } from '@/i18n/index.js'

// 玩法标题对齐投注页（Step2 玩法选择弹窗）的 i18n 键值，保证首页规则卡与投注页同名
const TITLE_KEYS = {
	directa: 'bet.groups.directa',
	packs: 'bet.modes.packs',
	locks: 'bet.groups.locks',
	baozi: 'bet.modes.patternCombo',
	duizi: 'bet.modes.pair',
	shunzi: 'bet.modes.straight',
	sum: 'bet.modes.sum',
	span: 'bet.modes.span',
	positionBsoe: 'bet.modes.position_bsoe',
	sumBsoe: 'bet.modes.sum_bsoe',
	dragonTiger: 'bet.groups.dragonTiger',
	compound: 'bet.groups.compound',
	positionDan: 'bet.modes.positionDan',
	noPositionDan: 'bet.modes.noPositionDan',
	dantuo: 'bet.groups.dantuo'
}

function alignedTitle(key, fallback) {
	const i18nKey = TITLE_KEYS[key]
	if (!i18nKey) return fallback
	const text = t(i18nKey)
	return text && text !== i18nKey ? text : fallback
}

// 「中奖条件」框文本对齐投注页玩法弹窗的描述（bet.modeBrief.* / 聚合玩法描述）。
// directa / locks 组在弹窗内是多条子玩法描述，无组级单条，保留规则文件原文
const WIN_KEYS = {
	packs: 'bet.modeBrief.packs',
	baozi: 'bet.modeBrief.patternCombo',
	duizi: 'bet.modeBrief.pair',
	shunzi: 'bet.modeBrief.straight',
	sum: 'bet.modeBrief.sum',
	span: 'bet.modeBrief.span',
	positionBsoe: 'bet.modeBrief.position_bsoe',
	sumBsoe: 'bet.modeBrief.sum_bsoe',
	positionDan: 'bet.modeBrief.positionDan',
	noPositionDan: 'bet.modeBrief.noPositionDan',
	dantuo: 'bet.mobileStep.aggregateDantuo',
	compound: 'bet.mobileStep.aggregateCompound',
	dragonTiger: 'bet.mobileStep.aggregateDragonTiger'
}

function alignedWin(key, fallback) {
	const i18nKey = WIN_KEYS[key]
	if (!i18nKey) return fallback
	const text = String(t(i18nKey) || '').trim()
	return text && text !== i18nKey ? text : fallback
}

// 分类（顶部 tab）→ 颜色
const CAT_COLOR = {
	zhix: '#802023',     // 直选（基础玩法）：站内主绿
	zuxuan: '#7c4dcc',   // 组选：紫
	special: '#A61015'   // 特殊玩法：金
}
const CAT_ORDER = ['zhix', 'zuxuan', 'special']

// emoji 仅作 icon 占位，后续可换成自定义 icon 图（item.icon 路径）
const META = {
	directa:       { emoji: '📌', level: 'basic',    cat: 'zhix',    icon: '' },
	packs:         { emoji: '📦', level: 'basic',    cat: 'zhix',    icon: '' },
	locks:         { emoji: '🔀', level: 'basic',    cat: 'zuxuan',  icon: '' },
	baozi:         { emoji: '🐆', level: 'basic',    cat: 'special', icon: '', cards: ['A', 'A', 'A'] },
	duizi:         { emoji: '👯', level: 'basic',    cat: 'special', icon: '', cards: ['A', 'A'] },
	shunzi:        { emoji: '🪜', level: 'basic',    cat: 'special', icon: '', cards: ['A', '2', '3'] },
	sum:           { emoji: '🧮', level: 'advanced', cat: 'special', icon: '' },
	span:          { emoji: '↔️', level: 'advanced', cat: 'special', icon: '' },
	positionBsoe:  { emoji: '⚖️', level: 'advanced', cat: 'special', icon: '' },
	sumBsoe:       { emoji: '🧮', level: 'advanced', cat: 'special', icon: '' },
	dragonTiger:   { emoji: '🐉', level: 'advanced', cat: 'special', icon: '' },
	compound:      { emoji: '🗂️', level: 'advanced', cat: 'zuxuan',  icon: '' },
	positionDan:   { emoji: '🎯', level: 'advanced', cat: 'zuxuan',  icon: '' },
	noPositionDan: { emoji: '🎰', level: 'advanced', cat: 'zuxuan',  icon: '' },
	dantuo:        { emoji: '⚓', level: 'advanced', cat: 'zuxuan',  icon: '' }
}

const ORDER = ['directa', 'packs', 'locks', 'baozi', 'duizi', 'shunzi', 'sum', 'span', 'positionBsoe', 'sumBsoe', 'dragonTiger', 'compound', 'positionDan', 'noPositionDan', 'dantuo']

const ZH = {
	_title: '彩票玩法规则', _desc: 'LOTTERY PLAY GUIDE',
	_level: { basic: '基础', advanced: '进阶' },
	_section: { what: '玩法说明', how: '投注规则', win: '如何中奖', odds: '注数 · 赔率', example: '示例', tips: '温馨提示' },
	_cats: { all: '全部', zhix: '直选', zuxuan: '组选', special: '特殊玩法' },
	_subtab: { how: '怎么玩', odds: '赔率表', example: '示例', tips: '技巧' },
	_winLabel: '中奖条件',
	_countTpl: '共 {n} 种玩法',
	_search: '搜索玩法名称…',
	_emptyTips: '按规则投注即可，暂无特别技巧。',
	_oddsEmpty: '赔率加载中…',
	_eg: { bet: '投注号码', draw: '开奖号码', win: '中奖', lose: '未中奖', hit: '命中玩法', miss: '未命中玩法', pick: '选择号码', perms: '注单', genPerms: '注单', result: '结果：', posPick: '选择位置', hitResult: '命中结果', dan: '胆码', tuo: '拖码', mode: '玩法', sel: '选号', gen: '注单' },
	_odds: { play: '玩法类型', rate: '赔率', prize: '单注奖金', value: '数值', pos: '定位单双大小', sumbsoe: '和值单双大小', digit: '{n}位', code: '{n}码', dash: '—', maxLabel: '全部命中最高可中' },
	directa: {
		title: '直选', tagline: '精确指定每位数字',
		what: '在每个位置精确指定一个数字，开奖号码与投注号码完全一致（顺序、位置都相同）即中奖。含直选5 / 直选4 / 直选3、前二、任二、前一、任一等。',
		steps: ['选择直选玩法（位数 / 前后位）', '逐位填入数字', '设置金额，加入投注单'],
		win: '投注号码与开奖号码完全一致（位置相同）即中奖。',
		odds: '固定赔率，位数越多赔率越高、中奖越难。',
		example: { cases: [
			{ title: '示例一：直选3', bet: ['1', '2', '3'], draw: ['1', '2', '3'], win: true, result: '中奖，三个号码与位置完全一致。' },
			{ title: '示例二：位置不同', bet: ['1', '2', '3'], draw: ['1', '3', '2'], win: false, result: '未中奖，虽然号码相同，但位置不一致。' },
			{ title: '示例三：前二', bet: ['4', '8'], draw: ['4', '8', '6', '2', '1'], win: true, result: '中奖，前两位号码与投注一致。' }
		] },
		tips: [
			'先确认位数：直选5、直选4、直选3 等位数不同，中奖难度和赔率不同。',
			'注意位置顺序：号码相同但位置不同，不算直选中奖。',
			'直选看重号码和位置，适合精准选号。',
			'想扩大覆盖范围可用「复式」降低难度，只看部分位置可选「前二」「任二」等玩法。'
		]
	},
	packs: {
		title: '组合包', tagline: '一组号码，覆盖多种玩法',
		what: 'PACKS 是捆绑投注玩法。选一组完整的 5 位号码，系统自动为其生成直选5/4/3、前二、任二、前一、任一等多种玩法的投注单，每种独立计算中奖。',
		steps: ['在右侧玩法列表选择 PACKS', '填写完整的 5 位号码', '在「组合数量」调整各玩法注数（最少 1 注）', '设置金额，加入投注单'],
		win: '所含任一玩法命中即按其规则中奖；同一组号码可同时命中多种玩法。',
		odds: '合注 = 整体一注；独注 = 每个组合各自计费。奖金随金额等比增加。',
		example: {
			bet: ['1', '2', '3', '4', '5'], draw: ['1', '2', '3', '8', '5'],
			hit: ['直选3', '前二', '前一', '任一'], miss: ['直选5', '直选4', '任二'],
			note: '同一组号码可同时命中多个玩法，奖金按各玩法规则分别计算。'
		},
		tips: [
			{ t: '先看覆盖范围', d: '确认本包包含哪些玩法，避免误以为只投注单一玩法。' },
			{ t: '再核对总金额', d: '组合包会生成多笔投注，注数和金额会随玩法数量增加。' },
			{ t: '命中分别计算', d: '任一子玩法命中即按对应赔率派奖，多个玩法命中奖金可叠加。' },
			{ t: '新手优先 PACKS', d: '不熟悉玩法时，可先选择系统推荐组合，减少配置成本。' }
		]
	},
	locks: {
		title: '排列', tagline: '一组号码，自动全排列',
		what: '只需选一组号码，系统按数字重复规律自动生成所有排列，分别参与对应直选玩法。',
		steps: ['选一组号码（3-5 位）', '选择独注或合注', '系统自动生成全部排列', '设置金额，加入投注单'],
		win: '开奖号码顺序命中任一排列即中奖。',
		odds: '独注 = 每个排列各一注；合注 = 整体一注。AAB = 3 注，ABC = 6 注。',
		example: {
			pick: ['1', '2', '3'], permsLabel: 'gen',
			perms: ['123', '132', '213', '231', '312', '321'],
			draw: ['3', '1', '2'], win: true,
			result: '中奖。因为 312 在自动排列中。',
			note: '排列会根据所选号码自动生成所有顺序组合，任一排列与开奖号码一致即中奖。'
		},
		tips: [
			{ t: '号码看好即可', d: '不需要提前判断顺序，系统会自动覆盖所有排列。' },
			{ t: '减少手动操作', d: '一组号码可自动生成多注，省去逐条添加。' },
			{ t: '适合顺序不确定', d: '看好几个数字但拿不准位置时，排列更方便。' },
			{ t: '开奖更好核对', d: '只要开奖号码属于自动排列组合，即视为命中。' }
		]
	},
	baozi: {
		title: '豹子', tagline: '相同数字成组',
		what: '开奖的 5 位号码中，只要存在「3 位及以上相同的数字」（任意位置，不必连续、不必固定位）即中奖。可按强度选豹子（3/4/5 位全同）、三条、四条、三条+对子。',
		steps: ['选择豹子 / 三条 / 四条 等类型（可多选）', '设置金额，加入投注单'],
		win: '开奖出现所选形态对应数量的相同数字即中奖。',
		odds: '位数 / 形态不同赔率不同，见赔率表。',
		example: { note: '说明：按玩法位数判断末尾对应位，前面不参与的位置用 X 标出。绿色 = 命中的相同数字，位置可以打乱。', rows: [
			{ key: 'BAO_ZI_3D', tiles: ['X', 'X', '1', '1', '1'], hl: [2, 3, 4] },
			{ key: 'BAO_ZI_4D', tiles: ['X', '6', '6', '6', '6'], hl: [1, 2, 3, 4] },
			{ key: 'BAO_ZI_5D', tiles: ['3', '3', '3', '3', '3'], hl: [0, 1, 2, 3, 4] },
			{ key: 'SAN_TIAO_4D', tiles: ['X', '8', '2', '8', '8'], hl: [1, 3, 4] },
			{ key: 'SAN_TIAO_5D', tiles: ['4', '7', '4', '9', '4'], hl: [0, 2, 4] },
			{ key: 'SAN_TIAO_PAIR_5D', tiles: ['5', '2', '5', '2', '5'], hl: [0, 1, 2, 3, 4] },
			{ key: 'SI_TIAO_5D', tiles: ['9', '1', '9', '9', '9'], hl: [0, 2, 3, 4] }
		] },
		tips: [
			{ t: '不用看位置', d: '只要相同数字数量满足条件，即可按对应玩法命中。' },
			{ t: '数量决定难度', d: '3D、4D、5D 要求的相同数字数量不同，数量越多越难中。' },
			{ t: '可按形态选择', d: '根据 3 同号、4 同号、5 同号等形态选择投注项。' },
			{ t: '核对方式简单', d: '开奖后统计每个数字出现次数，即可判断是否命中。' }
		]
	},
	duizi: {
		title: '对子', tagline: '含成对数字',
		what: '开奖的 5 位号码中，只要含有「一对相同数字」（任意位置）即中奖。可选对子（一对）、两对（两组对子）。',
		steps: ['选择对子 / 两对（可多选）', '设置金额，加入投注单'],
		win: '开奖出现所选形态对应的成对数字即中奖。',
		odds: '位数不同赔率不同，见赔率表。',
		example: { note: '说明：按玩法位数判断末尾对应位，出现成对数字即命中。X 表示该位置不加入判定结果的范围。绿色 = 成对的数字。', rows: [
			{ key: 'PAIR_2D', tiles: ['X', 'X', 'X', '1', '1'], hl: [3, 4] },
			{ key: 'PAIR_3D', tiles: ['X', 'X', '1', '3', '1'], hl: [2, 4] },
			{ key: 'PAIR_4D', tiles: ['X', '3', '1', '4', '1'], hl: [2, 4] },
			{ key: 'PAIR_5D', tiles: ['3', '1', '5', '1', '4'], hl: [1, 3] },
			{ key: 'TWO_PAIR_4D', tiles: ['X', '1', '3', '1', '3'], hl: [1, 2, 3, 4] },
			{ key: 'TWO_PAIR_5D', tiles: ['3', '1', '5', '3', '1'], hl: [0, 1, 3, 4] }
		] },
		tips: [
			{ t: '看成对数字', d: '对子判断是否出现两个相同数字，不要求位置固定。' },
			{ t: '位数不同赔率不同', d: '两位、三位、四位、五位的判断范围不同，赔率也不同。' },
			{ t: '两对要分清', d: '“两对”表示同时出现两组不同的对子，例如 1 1 和 3 3。' },
			{ t: '核对方式简单', d: '开奖后先找相同数字，再判断是否符合所选对子形态。' }
		]
	},
	shunzi: {
		title: '顺子', tagline: '连续数字',
		what: '开奖的 5 位号码中，只要出现「连续递增的数字」（任意位置组成顺子）即中奖。可选 3 / 4 / 5 位顺子。',
		steps: ['选择 3 / 4 / 5 位顺子（可多选）', '设置金额，加入投注单'],
		win: '开奖出现所选位数的连续数字即中奖。',
		odds: '位数越多赔率越高，见赔率表。',
		example: { note: '说明：顺子只判断是否存在连续数字，位置可以打乱，不要求按顺序相邻。绿色 = 组成顺子的数字。', rows: [
			{ key: 'STRAIGHT_3D', tiles: ['8', '2', '5', '1', '3'], hl: [1, 3, 4] },
			{ key: 'STRAIGHT_4D', tiles: ['4', '9', '2', '1', '3'], hl: [0, 2, 3, 4] },
			{ key: 'STRAIGHT_5D', tiles: ['3', '5', '1', '4', '2'], hl: [0, 1, 2, 3, 4] }
		] },
		tips: [
			{ t: '覆盖感更强', d: '顺子不要求固定位置，数字打乱也能命中，适合想用一个形态覆盖更多开奖号码的玩家。' },
			{ t: '号码更好记', d: '1 2 3、4 5 6 这类连续数字直观好记，下注和开奖核对都更轻松。' },
			{ t: '适合搏形态', d: '当你觉得本期号码会走连续趋势时，买顺子比逐位猜号码更直接。' },
			{ t: '赔率有层次', d: '3 位顺子门槛较低，4 位、5 位回报更高，可以按预算和风险偏好选择。' }
		]
	},
	sum: {
		title: '和值', tagline: '押定位数字之和',
		what: '先选 2 位及以上定位，再选这些位数字之和的目标值。',
		steps: ['选 2 位及以上定位', '选目标和值（可多选）', '设置金额，加入投注单'],
		win: '所选定位上的数字之和等于你选的和值即中奖。',
		odds: '可多选和值，各算一注；位数越多和值范围越大、赔率不同。',
		example: { note: '说明：玩家可自选 2 位及以上定位参与计算。例：选择万、百、个，开奖号码为 8、X、2、X、3，和值 = 8 + 2 + 3 = 13，选中 13 即中奖。X 表示该位置不参与和值计算。', rows: [
			{ label: '万百个', tiles: ['8', 'X', '2', 'X', '3'], hl: [0, 2, 4] },
			{ label: '千十', tiles: ['X', '6', 'X', '7', 'X'], hl: [1, 3] }
		] },
		tips: [
			{ t: '选择更灵活', d: '和值可以自选两位、三位或更多定位，不必只押固定位置，适合按自己看好的位置组合下注。' },
			{ t: '不用猜顺序', d: '只要所选定位的数字加起来等于目标和值即可，重点看总和，不需要逐位完全命中。' },
			{ t: '可同时押多个值', d: '看好一个和值区间时，可以多选相邻和值，提高覆盖范围。' },
			{ t: '定位越多越有取舍', d: '参与计算的位置越多，和值范围越大；可以根据预算选择两位稳一点，或多位搏更高赔率。' }
		]
	},
	span: {
		title: '跨度', tagline: '押最大减最小的差',
		what: '先选 2 位及以上定位，再选目标跨度（最大数 − 最小数，范围 0-9）。',
		steps: ['选 2 位及以上定位', '选目标跨度值（可多选）', '设置金额，加入投注单'],
		win: '所选定位的最大数减最小数等于你选的跨度即中奖。',
		odds: '可多选跨度，各算一注。',
		example: { note: '说明：玩家可自选 2 位及以上定位参与计算。X 表示该位置不参与跨度计算。', rows: [
			{ label: '万百个', tiles: ['8', 'X', '2', 'X', '3'], hl: [0, 2, 4], note: '最大数 8，最小数 2，跨度 = 8 - 2 = 6，选中 6 即中奖。' },
			{ label: '千十', tiles: ['X', '6', 'X', '9', 'X'], hl: [1, 3], note: '最大数 9，最小数 6，跨度 = 9 - 6 = 3，选中 3 即中奖。' },
			{ label: '千百十', tiles: ['X', '5', '5', '5', 'X'], hl: [1, 2, 3], note: '最大数 5，最小数 5，跨度 = 5 - 5 = 0，选中 0 即中奖。' }
		] },
		tips: [
			{ t: '不用猜具体号码', d: '跨度押的是最大数和最小数的差，不需要把每一位数字都猜准。' },
			{ t: '适合看冷热距离', d: '如果你判断本期号码会拉开距离，可以选较大跨度；觉得号码集中，则选较小跨度。' },
			{ t: '定位组合更自由', d: '可选两位、三位或更多定位参与计算，方便围绕自己看好的位置做判断。' },
			{ t: '可多选做覆盖', d: '拿不准单个跨度时，可以选择一段相邻跨度，用金额换更大的命中覆盖。' }
		]
	},
	positionBsoe: {
		title: '定位大小单双', tagline: '押单个定位的数字属性',
		what: '先选择一个或多个定位，再押该定位开奖号码的大小或单双属性。大 = 5-9，小 = 0-4；单 = 奇数，双 = 偶数。组合项如「大单」「小双」需要大小和单双同时满足。',
		steps: ['选择要判断的定位（可多选）', '选择 大 / 小 / 单 / 双 / 大单 / 大双 / 小单 / 小双', '设置金额，加入投注单'],
		win: '所选定位上的开奖号码属性与投注属性一致即中奖；多选定位时，各定位按对应属性分别判断。',
		odds: '定位型只看单个数字本身的属性，多选定位会按定位数量分别计费。',
		example: { note: '说明：定位大小单双只判断所选位置的单个数字。绿色 = 命中所押属性的数字。', rows: [
			{ label: '万位大', tiles: ['8', 'X', 'X', 'X', 'X'], hl: [0], note: '万位开出 8，8 属于大，押「大」中奖。' },
			{ label: '十位小双', tiles: ['X', 'X', 'X', '4', 'X'], hl: [3], note: '十位开出 4，4 同时满足小和双，押「小双」中奖。' },
			{ label: '个位大单', tiles: ['X', 'X', 'X', 'X', '9'], hl: [4], note: '个位开出 9，9 同时满足大和单，押「大单」中奖。' }
		] },
		tips: [
			{ t: '判断很直接', d: '定位型只看单个位置的数字，不需要计算和值，适合快速判断某一位走势。' },
			{ t: '可多定位覆盖', d: '看好多个位置时可以一起选择，每个定位独立判断，覆盖感更强。' },
			{ t: '组合项更精细', d: '大单、小双这类组合项要求同时满足两个属性，命中条件更精确。' },
			{ t: '适合看单点趋势', d: '当你只看好某一位偏大、偏小、偏单或偏双时，定位型更清晰。' }
		]
	},
	sumBsoe: {
		title: '和值大小单双', tagline: '押多位和值的属性',
		what: '先选择 2 位及以上定位，把所选定位上的数字相加得到和值，再判断和值属性。单双直接看和值本身的奇偶；大小按和值的数根判断：若和值大于 9，则继续拆位相加到 0-9，再按大 = 5-9、小 = 0-4 判断。',
		steps: ['选择 2 位及以上定位', '选择 大 / 小 / 单 / 双 / 大单 / 大双 / 小单 / 小双', '设置金额，加入投注单'],
		win: '所选定位数字求和后的属性与投注属性一致即中奖。单双看和值本身，大小看和值数根后的值；组合项如“大单”“小双”需要大小和单双同时满足。',
		odds: '和值型按所选定位数量区分赔率；两位、三位、四位、五位的赔率可能不同。',
		example: { note: '说明：先把所选定位数字相加得到和值。单双看和值本身；大小看和值数根。X 表示该位置不参与判断。', rows: [
			{ label: '万百个', tiles: ['8', 'X', '7', 'X', '3'], hl: [0, 2, 4], note: '和值 = 8 + 7 + 3 = 18；单双看和值 18，为双；大小看数根 1 + 8 = 9，为大。' },
			{ label: '千十', tiles: ['X', '6', 'X', '7', 'X'], hl: [1, 3], note: '和值 = 6 + 7 = 13；单双看和值 13，为单；大小看数根 1 + 3 = 4，为小。' },
			{ label: '万千百', tiles: ['2', '4', '6', 'X', 'X'], hl: [0, 1, 2], note: '和值 = 2 + 4 + 6 = 12；单双看和值 12，为双；大小看数根 1 + 2 = 3，为小。' }
		] },
		tips: [
			{ t: '先看和值方向', d: '和值大小单双押的是多位数字合起来后的属性，不需要猜完整号码顺序，适合判断整体偏向。' },
			{ t: '单双看和值', d: '单双按所选定位数字相加后的和值判断，例如 8 + 7 + 3 = 18，18 为双。' },
			{ t: '大小看数根', d: '大小不是直接看和值大小，而是先把和值拆位累加到 0-9，再按 5-9 为大、0-4 为小判断。' },
			{ t: '组合项要同时满足', d: '大单、小双这类组合项需要两个条件都成立：先确认数根大小，再确认和值单双。' },
			{ t: '定位越多越偏形态', d: '选择的位置越多，越像在判断一组号码的综合属性，可按预算选择两位到五位。' }
		]
	},
	dragonTiger: {
		title: '龙虎', tagline: '比两边谁大',
		what: '比较两边定位拼成的数。万位VS个位、万千VS十个为固定；自选则先点龙、后点虎。',
		steps: ['选对比方式（固定或自选）', '押 龙 / 虎 / 和', '设置金额，加入投注单'],
		win: '龙边大押「龙」、虎边大押「虎」、两边相等押「和」。',
		odds: '龙 / 虎 / 和 各算一注，按对应赔率中奖。',
		example: { cases: [
			{ title: '龙赢示例：万千VS十个', bet: ['龙'], betColors: ['red'], draw: ['8', '5', '5', '5', '3'], drawColors: ['red', 'red', 'plain', 'blue', 'blue'], win: true, result: '开奖号码 85553，龙边取万千 = 85，虎边取十个 = 53，85 > 53，龙赢。' },
			{ title: '和局示例：万千VS十个', bet: ['和'], betColors: ['gold'], draw: ['5', '3', '8', '5', '3'], drawColors: ['red', 'red', 'plain', 'blue', 'blue'], win: true, result: '开奖号码 53853，龙边取万千 = 53，虎边取十个 = 53，53 = 53，和局中奖。' }
		] },
		tips: [
			{ t: '判断直观', d: '龙虎只看两边谁大，规则简单，适合想快速判断走势的玩家。' },
			{ t: '固定玩法省心', d: '万位VS个位、万千VS十个是固定对比，不需要自己再组合位置。' },
			{ t: '自选定位更灵活', d: '看好某几位强弱变化时，可以用自选定位把判断集中到指定位置。' },
			{ t: '和的回报更高', d: '两边相等出现概率更低，通常赔率更高，适合小额搏高回报。' }
		]
	},
	compound: {
		title: '复式', tagline: '同一组号覆盖全组合',
		what: '选一组数字作为号码池，每个位置都从这组数字中取、数字可重复；系统按笛卡尔积生成全部组合。',
		steps: ['选择位数（3/4/5 位）', '选一组数字（至少与位数相同）', '设置金额，提交投注'],
		win: '开奖命中任一生成的组合即按对应直选赔率中奖。',
		odds: '注数 = 池内数字个数 ^ 位数（如 3 个数字选 3 位 = 3³ = 27 注）。',
		example: {
			pick: ['1', '2', '3'],
			perms: ['111', '112', '113', '121', '122', '123', '131', '132', '133', '211', '212', '213'],
			permsTotal: 27,
			draw: ['2', '1', '3'], win: true,
			result: '中奖。因为 213 在自动覆盖的 27 个组合中。',
			note: '复式按「每一位都可取池内任意数字」生成组合（含 111、222 这类重复数字组合），共 3³ = 27 注（此处仅展示部分），任一组合与开奖一致即中奖。'
		},
		tips: [
			{ t: '池越大注数越多', d: '注数按池大小的位数次方增长：3 个数字选 3 位是 27 注，4 个数字就是 64 注。' },
			{ t: '数字可重复', d: '生成的组合允许同一数字出现多次（如 112、222），无需为重复号更换玩法。' },
			{ t: '投前核对组合数', d: '提交前先看系统计算的组合数、注数和总金额。' },
			{ t: '适合扩大覆盖', d: '当你锁定少数几个号码但不确定排列时，复式一次覆盖全部可能。' }
		]
	},
	positionDan: {
		title: '定位胆', tagline: '逐位选号，组合下单',
		what: '点选 1-5 个定位（万千百十个），每个选中的定位下再选 1 个或多个数字。',
		steps: ['点列头选中定位（1-5 个）', '每个定位下选号码', '设置金额，加入投注单'],
		win: '各定位上的数字全部命中（按位序）即中奖。',
		odds: '注数 = 各定位所选数字个数的乘积；按定位数读取对应赔率。',
		example: {
			posPick: [0, 2],
			posBets: [{ pos: 0, digits: ['1', '3'] }, { pos: 2, digits: ['6'] }],
			draw: ['1', '8', '6', '2', '9'], drawHl: [0, 2],
			hits: ['DM：命中 1', 'C：命中 6'],
			note: '定位胆按位置分别判断，只要投注号码出现在对应位置，即按命中位置派奖。'
		},
		tips: [
			{ t: '位置比号码更重要', d: '先选万、千、百、十、个等位置，再选择对应号码。' },
			{ t: '命中按位计算', d: '只要号码出现在对应位置，即可按该位置规则中奖。' },
			{ t: '多选会增加注数', d: '位置和号码都可多选，覆盖更广，金额也会随之增加。' },
			{ t: '投前确认明细', d: '提交前核对已选位置、号码、注数和总金额。' }
		]
	},
	noPositionDan: {
		title: '不定位胆', tagline: '押数字出现，不分位置',
		what: '选档位（1-5 码）+ 一组不重复数字，押这些数字出现（不分位置）。',
		steps: ['选档位 1-5 码', '选一组不重复数字', '设置金额，加入投注单'],
		win: '所押数字全部开出即中奖。',
		odds: '注数 = C(选号个数, 档位数) 组合数。',
		example: { ndCases: [
			{ mode: '2码', pick: ['2', '3', '4'], perms: ['23', '24', '34'], draw: ['1', '2', '4', '8', '9'], hl: [1, 2], win: true, result: '中奖，命中组合 24。', note: '23 和 32 视为同一组合，不重复计算。' },
			{ mode: '3码', pick: ['2', '3', '4', '5'], perms: ['234', '235', '245', '345'], draw: ['1', '2', '3', '5', '9'], hl: [1, 2, 3], win: true, result: '中奖，命中组合 235。', note: '顺序不同视为同一组合，只计一注。' }
		] },
		tips: [
			{ t: '先定几码', d: '选择 1-5 码档位，决定每注需要命中几个数字。' },
			{ t: '组合不重复', d: '系统只生成唯一组合，23 和 32 算同一注。' },
			{ t: '多选会拆注', d: '选的号码越多，自动生成的组合越多，注数也会增加。' },
			{ t: '不看位置顺序', d: '组合内号码全部开出即可命中，不要求位置相同。' }
		]
	},
	dantuo: {
		title: '胆拖', tagline: '锁定胆码，拖码补全',
		what: '选胆码（必出，可重复）+ 拖码（候选），系统覆盖所有「含胆码」的直选排列。',
		steps: ['选胆码（必出，可重复）', '选拖码（候选，不能与胆码同号）', '设置金额，加入投注单'],
		win: '开奖命中任一含胆码的排列即中奖。',
		odds: '注数 = C(拖码数, N−胆码数) × N! ÷ 重复胆码阶乘。',
		example: {
			posPick: [2, 3, 4],
			dan: ['1'], tuo: ['2', '3', '4'],
			perms: ['123', '124', '134'],
			draw: ['1', '3', '4'], win: true,
			result: '中奖。开奖号码包含胆码 1，并命中组合 134。'
		},
		tips: [
			{ t: '锁定重点号码', d: '胆码代表必须出现的号码，适合放你最看好的数字。' },
			{ t: '用拖码扩展组合', d: '拖码负责补全投注组合，拖码越多，覆盖范围越大。' },
			{ t: '核对注数金额', d: '系统会自动生成组合，投注前确认注数和总金额。' },
			{ t: '注意不要重号', d: '胆码和拖码不能选择相同号码。' }
		]
	}
}

const EN = {
	_title: 'Game Rules', _desc: 'LOTTERY PLAY GUIDE',
	_level: { basic: 'Basic', advanced: 'Advanced' },
	_section: { what: 'How it works', how: 'Betting rules', win: 'How to win', odds: 'Bets · Odds', example: 'Example', tips: 'Tips' },
	_cats: { all: 'All', zhix: 'Straight', zuxuan: 'Combo', special: 'Special' },
	_subtab: { how: 'How to', odds: 'Odds', example: 'Example', tips: 'Tips' },
	_winLabel: 'Winning condition',
	_countTpl: '{n} plays',
	_search: 'Search a play…',
	_emptyTips: 'No special tips — just bet by the rules.',
	_oddsEmpty: 'Loading odds…',
	_eg: { bet: 'Your number', draw: 'Draw', win: 'Win', lose: 'No win', hit: 'Plays hit', miss: 'Plays missed', pick: 'Picked', perms: 'Bets', genPerms: 'Bets', result: 'Result: ', posPick: 'Positions', hitResult: 'Hits', dan: 'Bankers', tuo: 'Drags', mode: 'Mode', sel: 'Picked', gen: 'Bets' },
	_odds: { play: 'Play', rate: 'Odds', prize: 'Prize / bet', value: 'Value', pos: 'Positional B/S O/E', sumbsoe: 'Sum B/S O/E', digit: '{n}-digit', code: '{n} digits', codeOne: '1 digit', dash: '—', maxLabel: 'Max if all hit' },
	directa: { title: 'Straight', tagline: 'Exact digit per position', what: 'Specify an exact digit at each position; win if your number matches the draw exactly (same order and positions). Includes Straight-5/4/3, Front2, Back2, Front1, Back1.', steps: ['Pick a straight play (length / position)', 'Fill each digit', 'Set amount and add to slip'], win: 'Win if your number matches the draw exactly (same positions).', odds: 'Fixed odds; more digits = higher odds, harder to hit.', example: { cases: [
			{ title: 'Case 1: Straight-3', bet: ['1', '2', '3'], draw: ['1', '2', '3'], win: true, result: 'Win — all three digits and positions match exactly.' },
			{ title: 'Case 2: Wrong order', bet: ['1', '2', '3'], draw: ['1', '3', '2'], win: false, result: 'No win — same digits but the positions differ.' },
			{ title: 'Case 3: Front2', bet: ['4', '8'], draw: ['4', '8', '6', '2', '1'], win: true, result: 'Win — the first two digits match your bet.' }
		] }, tips: [
		'Check the length first: Straight-5/4/3 differ in difficulty and odds.',
		'Order matters: same digits in different positions do NOT win a straight.',
		'Straight rewards exact digits AND positions — best for precise picks.',
		'To widen coverage use Compound; to bet only some positions use Front2 / Back2.'
	] },
	packs: { title: 'Combo Pack', tagline: 'One number set, many plays', what: 'PACKS bundles bets: pick one full 5-digit number and the system auto-creates tickets for Straight-5/4/3, Front2, Back2, etc., each scored independently.', steps: ['Choose PACKS', 'Fill a full 5-digit number', 'Set the count per play (min 1)', 'Set amount and add to slip'], win: 'Win if any included play hits, by its rule; one set can hit several plays.', odds: 'Merge = one bet; Split = each combo billed separately. Prize scales with stake.', example: {
			bet: ['1', '2', '3', '4', '5'], draw: ['1', '2', '3', '8', '5'],
			hit: ['Straight-3', 'Front2', 'Front1', 'Back1'], miss: ['Straight-5', 'Straight-4', 'Back2'],
			note: 'One number set can hit several plays at once; each prize is paid by its own rule.'
		}, tips: [
			{ t: 'Check the coverage first', d: 'Confirm which plays this pack includes — don\'t assume it\'s a single play.' },
			{ t: 'Then verify the total', d: 'A pack creates several bets; count and amount grow with the number of plays.' },
			{ t: 'Each hit pays separately', d: 'Any sub-play that hits pays at its own odds; multiple hits stack.' },
			{ t: 'Beginners start with PACKS', d: 'If unsure, pick a system-recommended set to cut setup effort.' }
		] },
	locks: { title: 'Permutation', tagline: 'One set, all arrangements', what: 'Pick one set of numbers; all valid arrangements are auto-generated into the matching straight play.', steps: ['Pick a set (3-5 digits)', 'Choose Split or Merge', 'Arrangements auto-generated', 'Set amount and add to slip'], win: 'Win if the draw order matches any arrangement.', odds: 'Split = each arrangement a bet; Merge = one. AAB = 3, ABC = 6.', example: {
			pick: ['1', '2', '3'], permsLabel: 'gen',
			perms: ['123', '132', '213', '231', '312', '321'],
			draw: ['3', '1', '2'], win: true,
			result: 'Win — 312 is among the auto-generated arrangements.',
			note: 'Permutation auto-generates every order of your picks; you win if any matches the draw.'
		}, tips: [
			{ t: 'Just like the digits', d: 'No need to guess the order — every arrangement is covered automatically.' },
			{ t: 'Less manual work', d: 'One set auto-creates several bets, saving you from adding them one by one.' },
			{ t: 'Good for uncertain order', d: 'When you like some digits but not the order, permutation is easier.' },
			{ t: 'Easy to check draws', d: 'If the draw belongs to the auto arrangements, it counts as a hit.' }
		] },
	baozi: { title: 'Triplet', tagline: 'Same digits grouped', what: 'If the 5 drawn digits contain 3 or more identical digits — at ANY position, not necessarily consecutive or fixed — you win. Pick the strength: Triplet (3/4/5 same), 3/4-of-a-kind, triple+pair.', steps: ['Select Triplet / 3-of-kind / 4-of-kind (multi)', 'Set amount and add to slip'], win: 'Win if the draw shows the matching count of identical digits.', odds: 'Rate varies by length/pattern — see table.', example: { note: 'Green = the matching identical digits (any position)', rows: [
		{ key: 'BAO_ZI_3D', tiles: ['7', '2', '1', '1', '1'], hl: [2, 3, 4] },
		{ key: 'BAO_ZI_4D', tiles: ['6', '6', '6', '6', '2'], hl: [0, 1, 2, 3] },
		{ key: 'BAO_ZI_5D', tiles: ['3', '3', '3', '3', '3'], hl: [0, 1, 2, 3, 4] },
		{ key: 'SAN_TIAO_4D', tiles: ['8', '8', '8', '2', '5'], hl: [0, 1, 2] },
		{ key: 'SAN_TIAO_5D', tiles: ['4', '4', '4', '7', '9'], hl: [0, 1, 2] },
		{ key: 'SAN_TIAO_PAIR_5D', tiles: ['5', '5', '5', '2', '2'], hl: [0, 1, 2, 3, 4] },
		{ key: 'SI_TIAO_5D', tiles: ['9', '9', '9', '9', '1'], hl: [0, 1, 2, 3] }
	] }, tips: [
		{ t: 'Position-free', d: 'As long as the count of identical digits is met, the matching play hits.' },
		{ t: 'Count sets difficulty', d: '3D/4D/5D need different counts of identical digits — more is harder.' },
		{ t: 'Choose by pattern', d: 'Pick by shape: 3-same, 4-same, 5-same, etc.' },
		{ t: 'Easy to verify', d: 'After the draw, count how often each digit appears to check a hit.' }
	] },
	duizi: { title: 'Pair', tagline: 'Has a matching pair', what: 'If the 5 drawn digits contain a matching pair (any position), you win. Pick Pair (one pair) or Two-Pair (two pairs).', steps: ['Select Pair / Two-Pair (multi)', 'Set amount and add to slip'], win: 'Win if the draw shows the matching pair(s).', odds: 'Rate varies by length — see table.', example: { note: 'Green = the pair(s), any position', rows: [
		{ key: 'PAIR_5D', tiles: ['5', '8', '3', '1', '1'], hl: [3, 4] },
		{ key: 'TWO_PAIR_5D', tiles: ['1', '1', '2', '2', '7'], hl: [0, 1, 2, 3] }
	] }, tips: 'Two-Pair needs two pairs at once.' },
	shunzi: { title: 'Straight', tagline: 'Consecutive digits', what: 'If the 5 drawn digits contain a consecutive run (forming a straight at any position), you win. Pick 3/4/5-digit straight.', steps: ['Select 3/4/5-digit straight (multi)', 'Set amount and add to slip'], win: 'Win if the draw shows the consecutive run of the chosen length.', odds: 'More digits = higher odds — see table.', example: { note: 'Green = the consecutive run, any position', rows: [
		{ key: 'STRAIGHT_3D', tiles: ['1', '2', '3', '5', '8'], hl: [0, 1, 2] },
		{ key: 'STRAIGHT_4D', tiles: ['1', '2', '3', '4', '9'], hl: [0, 1, 2, 3] },
		{ key: 'STRAIGHT_5D', tiles: ['1', '2', '3', '4', '5'], hl: [0, 1, 2, 3, 4] }
	] }, tips: 'Longer = harder, higher odds.' },
	sum: { title: 'Sum', tagline: 'Bet the digit total', what: 'Pick 2+ positions, then the target sum of those digits.', steps: ['Pick 2+ positions', 'Pick target sum(s)', 'Set amount and add to slip'], win: 'Win if those digits add up to your value.', odds: 'Multi-select sums (each a bet); more positions = wider range.', example: { note: 'T+U draw 8,5 → sum = 13', rows: [{ label: 'T+U', tiles: ['8', '5'] }] }, tips: '' },
	span: { title: 'Span', tagline: 'Bet max minus min', what: 'Pick 2+ positions, then the target span (max − min, 0-9).', steps: ['Pick 2+ positions', 'Pick target span(s)', 'Set amount and add to slip'], win: 'Win if max minus min equals your span.', odds: 'Multi-select spans (each a bet).', example: { note: 'T+U draw 8,5 → span = 3', rows: [{ label: 'T+U', tiles: ['8', '5'] }] }, tips: '' },
	bsoe: { title: 'Big/Small Odd/Even', tagline: 'Bet size & parity', what: 'Judge a number\'s size & parity: Big = 5-9, Small = 0-4, Odd, Even. Positional bets one digit\'s attribute; sum-based bets the total\'s attribute.', steps: ['Pick a position or the sum', 'Pick: Big / Small / Odd / Even…', 'Set amount and add to slip'], win: 'Win if that digit (or sum) attribute matches your bet.', odds: 'Big/Small/Odd/Even and combos; positions billed separately.', example: { note: 'Green = a digit matching the bet attribute', rows: [
		{ label: 'Big', tiles: ['8'], hl: [0] },
		{ label: 'Small', tiles: ['2'], hl: [0] },
		{ label: 'Odd', tiles: ['7'], hl: [0] },
		{ label: 'Even', tiles: ['4'], hl: [0] },
		{ label: 'Big-Odd', tiles: ['9'], hl: [0] },
		{ label: 'Small-Even', tiles: ['0'], hl: [0] }
	] }, tips: 'Big-Odd / Small-Even etc. combine size + parity — both must hold.' },
	dragonTiger: { title: 'Dragon Tiger', tagline: 'Which side is bigger', what: 'Compare the two sides\' numbers. Fixed pairs or custom (1st=Dragon, 2nd=Tiger).', steps: ['Pick comparison or custom positions', 'Bet Dragon / Tiger / Tie', 'Set amount and add to slip'], win: 'Dragon bigger → Dragon; Tiger bigger → Tiger; equal → Tie.', odds: 'Dragon / Tiger / Tie each a bet.', example: { note: 'Dragon 85 > Tiger 53 → Dragon', rows: [{ label: 'Dragon', color: 'red', tiles: ['8', '5'] }, { label: 'Tiger', color: 'blue', tiles: ['5', '3'] }] }, tips: '' },
	compound: { title: 'Compound', tagline: 'One pool, every combo', what: 'Pick a digit pool; every position draws from the same pool and digits may repeat — combos are generated as a Cartesian product.', steps: ['Choose the length (3/4/5 positions)', 'Pick a digit pool (at least as many digits as positions)', 'Set amount and place the bet'], win: 'Win any generated combo at the matching straight rate.', odds: 'Bets = pool size ^ positions (e.g. 3 digits × 3 positions = 3³ = 27 bets).', example: {
			pick: ['1', '2', '3'],
			perms: ['111', '112', '113', '121', '122', '123', '131', '132', '133', '211', '212', '213'],
			permsTotal: 27,
			draw: ['2', '1', '3'], win: true,
			result: 'Win — 213 is among the 27 covered combos.',
			note: 'Every position may take any pool digit (repeats like 111 or 222 included); 3³ = 27 bets in total (partially shown). You win if any combo matches the draw.'
		}, tips: [
			{ t: 'Bigger pool, many more bets', d: 'Bets grow as a power: 3 digits × 3 positions = 27; with 4 digits it is 64.' },
			{ t: 'Digits can repeat', d: 'Combos may repeat a digit (112, 222) — no need to switch plays for repeats.' },
			{ t: 'Check the combo count', d: 'Before submitting, review the combo count, bets and total amount.' },
			{ t: 'Great for wide coverage', d: 'When you trust a few digits but not the order, compound covers every possibility at once.' }
		] },
	positionDan: { title: 'Positional Key', tagline: 'Pick digits per position', what: 'Tap 1-5 positions; under each pick one or more digits.', steps: ['Tap headers to pick positions', 'Pick digits under each', 'Set amount and add to slip'], win: 'Win if all chosen digits hit their positions (in order).', odds: 'Bets = product of digit counts; rate by number of positions.', example: {
			posPick: [0, 2],
			posBets: [{ pos: 0, digits: ['1', '3'] }, { pos: 2, digits: ['6'] }],
			draw: ['1', '8', '6', '2', '9'], drawHl: [0, 2],
			hits: ['DM: 1 hit', 'C: 6 hit'],
			note: 'Each position is judged separately; if your digit appears at its position, that position pays.'
		}, tips: [
			{ t: 'Position over digit', d: 'Pick positions (DM/UM/C/D/U) first, then the digits for each.' },
			{ t: 'Paid per position', d: 'As long as the digit shows at its position, it wins by that position\'s rule.' },
			{ t: 'More picks, more bets', d: 'Both positions and digits allow multi-select; wider coverage raises the amount.' },
			{ t: 'Review before betting', d: 'Before submitting, check chosen positions, digits, bet count and total.' }
		] },
	noPositionDan: { title: 'Any-Position Key', tagline: 'Bet digits, any position', what: 'Pick a tier (1-5) + distinct digits; bet they all appear (any position).', steps: ['Pick a tier (1-5)', 'Pick distinct digits', 'Set amount and add to slip'], win: 'Win if all bet digits are drawn.', odds: 'Bets = C(picked, tier).', example: { ndCases: [
			{ mode: '2-key', pick: ['2', '3', '4'], perms: ['23', '24', '34'], draw: ['1', '2', '4', '8', '9'], hl: [1, 2], win: true, result: 'Win — combo 24 is drawn.', note: '23 and 32 are the same combo, counted once.' },
			{ mode: '3-key', pick: ['2', '3', '4', '5'], perms: ['234', '235', '245', '345'], draw: ['1', '2', '3', '5', '9'], hl: [1, 2, 3], win: true, result: 'Win — combo 235 is drawn.', note: 'Order doesn\'t matter; each combo counts once.' }
		] }, tips: [
			{ t: 'Pick the tier first', d: 'The 1-5 digit tier sets how many digits each bet must hit.' },
			{ t: 'No duplicate combos', d: 'Only unique combos are made; 23 and 32 are one bet.' },
			{ t: 'More picks, more bets', d: 'The more digits you pick, the more combos and bets are generated.' },
			{ t: 'Position-free', d: 'All digits of a combo just need to be drawn — positions don\'t matter.' }
		] },
	dantuo: { title: 'Banker-Drag', tagline: 'Lock bankers, fill with drags', what: 'Pick bankers (must appear, repeatable) + drags (candidates); covers all straights containing the bankers.', steps: ['Pick bankers (repeatable)', 'Pick drags (≠ bankers)', 'Set amount and add to slip'], win: 'Win any arrangement that contains the bankers.', odds: 'Bets = C(drags, N−bankers) × N! ÷ repeat-factorials.', example: {
			posPick: [2, 3, 4],
			dan: ['1'], tuo: ['2', '3', '4'],
			perms: ['123', '124', '134'],
			draw: ['1', '3', '4'], win: true,
			result: 'Win — the draw contains banker 1 and matches combo 134.'
		}, tips: [
			{ t: 'Lock your key digit', d: 'A banker must appear — use it for the digit you trust most.' },
			{ t: 'Extend with drags', d: 'Drags complete the combos; more drags mean wider coverage.' },
			{ t: 'Check bets and amount', d: 'Combos are generated automatically; confirm bet count and total before betting.' },
			{ t: 'No duplicate digits', d: 'A banker and a drag cannot be the same digit.' }
		] }
}

const ES = {
	_title: 'Reglas de Juego', _desc: 'LOTTERY PLAY GUIDE',
	_level: { basic: 'Básico', advanced: 'Avanzado' },
	_section: { what: 'Cómo funciona', how: 'Reglas de apuesta', win: 'Cómo ganar', odds: 'Apuestas · Cuotas', example: 'Ejemplo', tips: 'Consejos' },
	_cats: { all: 'Todo', zhix: 'Directa', zuxuan: 'Combo', special: 'Especial' },
	_subtab: { how: 'Cómo', odds: 'Cuotas', example: 'Ejemplo', tips: 'Consejos' },
	_winLabel: 'Condición de premio',
	_countTpl: '{n} juegos',
	_search: 'Busca un juego…',
	_emptyTips: 'Sin consejos especiales — apuesta según las reglas.',
	_oddsEmpty: 'Cargando cuotas…',
	_eg: { bet: 'Tu número', draw: 'Sorteo', win: 'Ganas', lose: 'No ganas', hit: 'Jugadas que ganan', miss: 'Jugadas que no ganan', pick: 'Elegidos', perms: 'Apuestas', genPerms: 'Apuestas', result: 'Resultado: ', posPick: 'Posiciones', hitResult: 'Aciertos', dan: 'Fijos', tuo: 'Arrastres', mode: 'Modo', sel: 'Elegidos', gen: 'Apuestas' },
	_odds: { play: 'Juego', rate: 'Cuota', prize: 'Premio / apuesta', value: 'Valor', pos: 'Posicional A/B P/I', sumbsoe: 'Suma A/B P/I', digit: '{n} cifras', code: '{n} cifras', codeOne: '1 cifra', dash: '—', maxLabel: 'Máx. si todo acierta' },
	directa: { title: 'Directa', tagline: 'Dígito exacto por posición', what: 'Indica un dígito exacto en cada posición; ganas si tu número coincide exactamente con el sorteo (mismo orden y posiciones). Incluye Directa-5/4/3, Frente2, Final2, Frente1, Final1.', steps: ['Elige una jugada directa (longitud / posición)', 'Llena cada dígito', 'Pon monto y agrega al boleto'], win: 'Ganas si tu número coincide exactamente con el sorteo (mismas posiciones).', odds: 'Cuotas fijas; más dígitos = mayor cuota, más difícil.', example: { cases: [
			{ title: 'Caso 1: Directa-3', bet: ['1', '2', '3'], draw: ['1', '2', '3'], win: true, result: 'Ganas — los tres dígitos y posiciones coinciden.' },
			{ title: 'Caso 2: Orden distinto', bet: ['1', '2', '3'], draw: ['1', '3', '2'], win: false, result: 'No ganas — mismos dígitos pero distinta posición.' },
			{ title: 'Caso 3: Frente2', bet: ['4', '8'], draw: ['4', '8', '6', '2', '1'], win: true, result: 'Ganas — los dos primeros dígitos coinciden.' }
		] }, tips: [
		'Confirma la longitud: Directa-5/4/3 difieren en dificultad y cuota.',
		'El orden importa: mismos dígitos en otra posición NO ganan la directa.',
		'La directa premia dígitos Y posiciones — ideal para selección precisa.',
		'Para ampliar la cobertura, utilice otros tipos de juegos combinados;'
	] },
	packs: { title: 'Paquete Combo', tagline: 'Un número, muchas jugadas', what: 'PACKS agrupa apuestas: elige un número de 5 dígitos y el sistema crea boletos de Directa-5/4/3, Frente2, Final2, etc., cada uno con premio propio.', steps: ['Elige PACKS', 'Llena un número de 5 dígitos', 'Ajusta la cantidad por jugada (mín 1)', 'Pon monto y agrega al boleto'], win: 'Ganas si cualquier jugada acierta, por su regla; un número puede acertar varias.', odds: 'Unir = una apuesta; Separar = cada combo aparte. El premio escala con el monto.', example: {
			bet: ['1', '2', '3', '4', '5'], draw: ['1', '2', '3', '8', '5'],
			hit: ['Directa-3', 'Frente2', 'Frente1', 'Final1'], miss: ['Directa-5', 'Directa-4', 'Final2'],
			note: 'Un mismo número puede acertar varias jugadas a la vez; cada premio se paga por su propia regla.'
		}, tips: [
			{ t: 'Mira primero la cobertura', d: 'Confirma qué jugadas incluye el paquete — no asumas que es una sola.' },
			{ t: 'Luego revisa el total', d: 'El paquete crea varias apuestas; la cantidad y el monto crecen con el número de jugadas.' },
			{ t: 'Cada acierto paga aparte', d: 'Cualquier sub-jugada que acierte paga a su cuota; varios aciertos se suman.' },
			{ t: 'Principiantes: usa PACKS', d: 'Si dudas, elige un combo recomendado por el sistema para configurar menos.' }
		] },
	locks: { title: 'Permutación', tagline: 'Un conjunto, todos los arreglos', what: 'Elige un conjunto; todas las combinaciones válidas se generan en la directa correspondiente.', steps: ['Elige un conjunto (3-5 dígitos)', 'Elige Separar o Unir', 'Se generan los arreglos', 'Pon monto y agrega'], win: 'Ganas si el orden del sorteo coincide con alguno.', odds: 'Separar = cada arreglo; Unir = uno. AAB = 3, ABC = 6.', example: {
			pick: ['1', '2', '3'], permsLabel: 'gen',
			perms: ['123', '132', '213', '231', '312', '321'],
			draw: ['3', '1', '2'], win: true,
			result: 'Ganas — 312 está entre los arreglos generados.',
			note: 'La permutación genera todos los órdenes de tus dígitos; ganas si alguno coincide con el sorteo.'
		}, tips: [
			{ t: 'Basta con los dígitos', d: 'No necesitas adivinar el orden — todos los arreglos se cubren solos.' },
			{ t: 'Menos trabajo manual', d: 'Un conjunto crea varias apuestas, sin agregarlas una a una.' },
			{ t: 'Ideal si dudas del orden', d: 'Cuando te gustan dígitos pero no el orden, la permutación es más fácil.' },
			{ t: 'Fácil de verificar', d: 'Si el sorteo pertenece a los arreglos generados, cuenta como acierto.' }
		] },
	baozi: { title: 'Trío', tagline: 'Dígitos iguales agrupados', what: 'Si los 5 dígitos sorteados contienen 3 o más dígitos iguales — en CUALQUIER posición, no necesariamente seguidos ni fijos — ganas. Elige la fuerza: Trío (3/4/5 iguales), tercia/póker, trío+par.', steps: ['Elige Trío / tercia / póker (varios)', 'Pon monto y agrega'], win: 'Ganas si el sorteo muestra la cantidad de dígitos iguales elegida.', odds: 'La cuota varía por longitud/patrón — ver tabla.', example: { note: 'Verde = los dígitos iguales (cualquier posición)', rows: [
		{ key: 'BAO_ZI_3D', tiles: ['7', '2', '1', '1', '1'], hl: [2, 3, 4] },
		{ key: 'BAO_ZI_4D', tiles: ['6', '6', '6', '6', '2'], hl: [0, 1, 2, 3] },
		{ key: 'BAO_ZI_5D', tiles: ['3', '3', '3', '3', '3'], hl: [0, 1, 2, 3, 4] },
		{ key: 'SAN_TIAO_4D', tiles: ['8', '8', '8', '2', '5'], hl: [0, 1, 2] },
		{ key: 'SAN_TIAO_5D', tiles: ['4', '4', '4', '7', '9'], hl: [0, 1, 2] },
		{ key: 'SAN_TIAO_PAIR_5D', tiles: ['5', '5', '5', '2', '2'], hl: [0, 1, 2, 3, 4] },
		{ key: 'SI_TIAO_5D', tiles: ['9', '9', '9', '9', '1'], hl: [0, 1, 2, 3] }
	] }, tips: [
		{ t: 'Sin importar la posición', d: 'Mientras se cumpla la cantidad de dígitos iguales, la jugada acierta.' },
		{ t: 'La cantidad marca la dificultad', d: '3/4/5 piden distinta cantidad de iguales — más cantidad, más difícil.' },
		{ t: 'Elige por forma', d: 'Selecciona según la forma: 3, 4 o 5 iguales, etc.' },
		{ t: 'Fácil de verificar', d: 'Tras el sorteo, cuenta cuántas veces sale cada dígito para comprobar el acierto.' }
	] },
	duizi: { title: 'Par', tagline: 'Tiene un par', what: 'Si los 5 dígitos sorteados contienen un par (cualquier posición), ganas. Elige Par (un par) o Doble Par (dos pares).', steps: ['Elige Par / Doble Par (varios)', 'Pon monto y agrega'], win: 'Ganas si el sorteo muestra el/los par(es).', odds: 'La cuota varía por longitud — ver tabla.', example: { note: 'Verde = el/los par(es), cualquier posición', rows: [
		{ key: 'PAIR_5D', tiles: ['5', '8', '3', '1', '1'], hl: [3, 4] },
		{ key: 'TWO_PAIR_5D', tiles: ['1', '1', '2', '2', '7'], hl: [0, 1, 2, 3] }
	] }, tips:[
			{
				t: 'Un solo acierto basta',
				d: 'Si el resultado contiene al menos un par, tu apuesta será ganadora.'
			},
			{
				t: 'Ideal para jugar con frecuencia',
				d: 'Las apuestas por patrones son sencillas y rápidas, perfectas para participar en varias rondas.'
			},
			{
				t: 'Combínalo con otros patrones',
				d: 'Puedes combinar esta apuesta con otras formas de juego para diversificar tu estrategia.'
			}
		] },
	shunzi: { title: 'Escalera', tagline: 'Dígitos consecutivos', what: 'Si los 5 dígitos sorteados forman una racha consecutiva (escalera en cualquier posición), ganas. Elige escalera de 3/4/5.', steps: ['Elige escalera de 3/4/5 (varios)', 'Pon monto y agrega'], win: 'Ganas si el sorteo muestra la racha consecutiva elegida.', odds: 'Más dígitos = mayor cuota — ver tabla.', example: { note: 'Verde = la racha consecutiva, cualquier posición', rows: [
		{ key: 'STRAIGHT_3D', tiles: ['3', '5', '8', '1', '2'], hl: [0, 3, 4] },
		{ key: 'STRAIGHT_4D', tiles: ['1', '2', '9', '3', '4'], hl: [0, 1, 3, 4] },
		{ key: 'STRAIGHT_5D', tiles: [ '2','1', '5', '3', '4'], hl: [0, 1, 2, 3, 4] }
	] }, tips: [
			{
				t: 'Solo importa la secuencia',
				d: 'Lo importante es que aparezca una escalera válida, no los números concretos.'
			},
			{
				t: 'Una apuesta fácil de seguir',
				d: 'Las apuestas por secuencias son rápidas de entender y muy fáciles de jugar.'
			},
			{
				t: 'Prueba distintos patrones',
				d: 'Combinar varias apuestas por patrones puede ayudarte a ampliar la cobertura.'
			}
		] },
	sum: { title: 'Suma', tagline: 'Apuesta el total', what: 'Elige 2+ posiciones y la suma objetivo de esos dígitos.', steps: ['Elige 2+ posiciones', 'Elige suma(s) objetivo', 'Pon monto y agrega'], win: 'Ganas si esos dígitos suman tu valor.', odds: 'Multiselección de sumas (cada una una apuesta).', example: { note: 'D+U salen 8,5 → suma = 13', rows: [{ label: 'D+U', tiles: ['8', '5'] }] }
		, tips: [
			{
				t: 'Busca cuotas más altas',
				d: 'Las sumas extremas suelen pagar más porque aparecen con menor frecuencia.'
			},
			{
				t: 'Las sumas centrales son comunes',
				d: 'Los valores intermedios tienen más probabilidades de salir, pero normalmente ofrecen menores premios.'
			},
			{
				t: 'Diversifica tus elecciones',
				d: 'Combinar distintos valores de suma puede aumentar la cobertura de tu apuesta.'
			},
			{
				t: 'Controla tu presupuesto',
				d: 'Ajusta el importe de cada apuesta según tu estrategia.'
			}
		]
	},
	span: { title: 'Amplitud', tagline: 'Mayor menos menor', what: 'Elige 2+ posiciones y la amplitud objetivo (máx − mín, 0-9).', steps: ['Elige 2+ posiciones', 'Elige amplitud(es)', 'Pon monto y agrega'], win: 'Ganas si máx menos mín es tu amplitud.', odds: 'Multiselección de amplitudes.', example: { note: 'máx DM − mín D = 8 - 1 → resta = 7', rows: [{ label: 'DM·D·U', tiles: ['8','1', '5'] }] }
		, tips: [
			{
				t: 'Los extremos pagan más',
				d: 'Las diferencias muy pequeñas o muy grandes aparecen con menos frecuencia, pero suelen ofrecer mejores cuotas.'
			},
			{
				t: 'Las diferencias medias son comunes',
				d: 'Los valores intermedios suelen aparecer con mayor frecuencia, aunque normalmente pagan menos.'
			},
			{
				t: 'Combina riesgo y premio',
				d: 'Mezclar diferencias medias y extremas puede ayudarte a equilibrar cobertura y posibles ganancias.'
			},
			{
				t: 'Apuesta con control',
				d: 'Distribuye tu presupuesto entre varias diferencias en lugar de concentrarlo en una sola.'
			}
		]
	},
	bsoe: { title: 'Alto/Bajo Par/Impar', tagline: 'Tamaño y paridad', what: ' Alto = 5-9, Bajo = 0-4, Impar, Par. Posicional apuesta el atributo de un dígito; por suma apuesta el del total.', steps: ['Elige una posición o la suma', 'Elige: Alto / Bajo / Par / Impar…', 'Pon monto y agrega'], win: 'Ganas si el atributo del dígito (o suma) coincide con tu apuesta.', odds: 'Alto/Bajo/Par/Impar y combinaciones; posiciones aparte.', example: { note: 'Verde = un dígito que cumple el atributo', rows: [
		{ label: 'Alto', tiles: ['8'], hl: [0] },
		{ label: 'Bajo', tiles: ['2'], hl: [0] },
		{ label: 'Impar', tiles: ['7'], hl: [0] },
		{ label: 'Par', tiles: ['4'], hl: [0] },
		{ label: 'Alto-Impar', tiles: ['9'], hl: [0] },
		{ label: 'Bajo-Par', tiles: ['0'], hl: [0] }
	] }, tips: [
			{
				t: 'Las cuotas suelen ser equilibradas',
				d: 'Las opciones Alto/Bajo y Par/Impar normalmente ofrecen cuotas similares, ideales para estrategias estables.'
			},
			{
				t: 'Combina distintas posiciones',
				d: 'Apostar en varias posiciones puede ampliar la cobertura sin depender de un solo dígito.'
			},
			{
				t: 'Sigue una estrategia',
				d: 'Mantén una misma estrategia durante varias rondas en lugar de cambiar tu elección constantemente.'
			},
			{
				t: 'Gestiona tu presupuesto',
				d: 'Define un importe adecuado para cada apuesta y juega siempre dentro de tus límites.'
			}
		] },
	dragonTiger: { title: 'Dragón Tigre', tagline: 'Qué lado es mayor', what: 'Compara los números de cada lado. ', steps: ['Elige comparación o posiciones', 'Apuesta Dragón / Tigre / Empate', 'Pon monto y agrega'], win: 'Dragón mayor → Dragón; Tigre mayor → Tigre; igual → Empate.', odds: 'Dragón / Tigre / Empate cada una una apuesta.', example: { note: 'Dragón 85 > Tigre 53 → Dragón', rows: [{ label: 'Dragón', color: 'red', tiles: ['8', '5'] }, { label: 'Tigre', color: 'blue', tiles: ['5', '3'] }] }
		, tips: [
			{
				t: 'Prueba distintos pares',
				d: 'Comparar diferentes posiciones puede ofrecer más oportunidades de encontrar el resultado esperado.'
			},
			{
				t: 'Diversifica tus elecciones',
				d: 'No concentres todas tus apuestas en un solo par de posiciones.'
			},
			{
				t: 'Combina Dragón y Tigre',
				d: 'Alternar tus selecciones puede ayudarte a distribuir mejor el riesgo.'
			},
			{
				t: 'Apuesta con disciplina',
				d: 'Establece un presupuesto y síguelo en cada ronda.'
			}
		]
	},
	compound: { title: 'Múltiple', tagline: 'Un grupo, todas las combinaciones', what: 'Selecciona un grupo de cifras. Todas las posiciones utilizarán ese mismo grupo y el sistema generará automáticamente todas las combinaciones posibles.', steps: ['Elige la longitud (3/4/5 posiciones)', 'Seleccione un conjunto de números (mínimo igual a las posiciones)', 'Pon monto y apuesta'], win: 'Ganas cualquier combinación generada a la cuota directa.', odds: 'Apuestas = cifras del grupo ^ posiciones (ej. 3 cifras × 3 posiciones = 3³ = 27 apuestas).', example: {
			pick: ['1', '2', '3'],
			perms: ['111', '112', '113', '121', '122', '123', '131', '132', '133', '211', '212', '213'],
			permsTotal: 27,
			draw: ['2', '1', '3'], win: true,
			result: 'Ganas — 213 está entre las 27 combinaciones cubiertas.',
			note: 'Cada posición puede tomar cualquier cifra del grupo (se permiten repetidas como 111 o 222); en total 3³ = 27 apuestas (se muestran solo algunas). Ganas si alguna coincide con el sorteo.'
		}, tips: [
			{ t: 'Más cifras, muchas más apuestas', d: 'Las apuestas crecen como potencia: 3 cifras × 3 posiciones = 27.' },
			{ t: 'Cifras repetibles', d: 'Las combinaciones pueden repetir cifras (112, 222); no necesitas otra jugada para repetidos.' },
			{ t: 'Revisa el número de combinaciones', d: 'Antes de enviar, mira las combinaciones, apuestas y el total.' },
			{ t: 'Ideal para ampliar cobertura', d: 'Si confías en pocas cifras pero no en el orden, el múltiple cubre todas las posibilidades de una vez.' }
		] },
	positionDan: { title: 'Clave Posicional', tagline: 'Dígitos por posición', what: 'Toca 1-5 posiciones; bajo cada una elige uno o más dígitos.', steps: ['Toca encabezados para elegir posiciones', 'Elige dígitos en cada una', 'Pon monto y agrega'], win: 'Ganas si todos los dígitos aciertan su posición (en orden).', odds: 'Apuestas = producto de cantidades; cuota por nº de posiciones.', example: {
			posPick: [0, 2],
			posBets: [{ pos: 0, digits: ['1', '3'] }, { pos: 2, digits: ['6'] }],
			draw: ['1', '8', '6', '2', '9'], drawHl: [0, 2],
			hits: ['DM: acierta 1', 'C: acierta 6'],
			note: 'Cada posición se evalúa por separado; si tu dígito aparece en su posición, esa posición paga.'
		}, tips: [
			{ t: 'La posición manda', d: 'Elige primero las posiciones (DM/UM/C/D/U) y luego sus dígitos.' },
			{ t: 'Se paga por posición', d: 'Mientras el dígito salga en su posición, gana por la regla de esa posición.' },
			{ t: 'Más elecciones, más apuestas', d: 'Posiciones y dígitos admiten multiselección; más cobertura sube el monto.' },
			{ t: 'Revisa antes de apostar', d: 'Antes de enviar, verifica posiciones, dígitos, apuestas y total.' }
		] },
	noPositionDan: { title: 'Clave Libre', tagline: 'Dígitos, sin posición', what: 'Elige nivel (1-5) + dígitos distintos; apuestas a que todos aparezcan.', steps: ['Elige nivel (1-5)', 'Elige dígitos distintos', 'Pon monto y agrega'], win: 'Ganas si todos los dígitos salen.', odds: 'Apuestas = C(elegidos, nivel).', example: { ndCases: [
			{ mode: '2 cifras', pick: ['2', '3', '4'], perms: ['23', '24', '34'], draw: ['1', '2',  '8','4', '9'], hl: [1, 3], win: true, result: 'Ganas — sale la combinación 24.', note: '23 y 32 son la misma combinación, se cuenta una vez.' },
			{ mode: '3 cifras', pick: ['2', '3', '4', '5'], perms: ['234', '235', '245', '345'], draw: ['1', '3', '2', '9', '5'], hl: [1, 2, 4], win: true, result: 'Ganas — sale la combinación 235.', note: 'El orden no importa; cada combinación cuenta una vez.' }
		] }, tips: [
			{ t: 'Define el nivel primero', d: 'El nivel de 1-5 cifras fija cuántos dígitos debe acertar cada apuesta.' },
			{ t: 'Sin combos repetidos', d: 'Solo se crean combos únicos;' },
			{ t: 'Más elecciones, más apuestas', d: 'Cuantos más dígitos elijas, más combos y apuestas se generan.' },
			{ t: 'Sin importar la posición', d: 'Basta con que salgan todos los dígitos del combo — la posición da igual.' }
		] },
	dantuo: { title: 'Fijo-Arrastre', tagline: 'Fija y completa', what: 'Elige fijos (deben salir, repetibles) + arrastres; cubre las directas que contengan los fijos.', steps: ['Elige fijos (repetibles)', 'Elige arrastres (≠ fijos)', 'Pon monto y agrega'], win: 'Ganas cualquier arreglo que contenga los fijos.', odds: 'Apuestas = C(arrastres, N−fijos) × N! ÷ factoriales repetidos.', example: {
			posPick: [2, 3, 4],
			dan: ['1'], tuo: ['2', '3', '4'],
			perms: ['123', '124', '134'],
			draw: ['1', '3', '4'], win: true,
			result: 'Ganas — el sorteo contiene el fijo 1 y acierta la combinación 134.'
		}, tips: [
			{
				t: 'Elige tu número fijo',
				d: 'El número fijo debe aparecer en el resultado. Elige el que consideres más probable.'
			},
			{
				t: 'Añade números de apoyo',
				d: 'Cuantos más números de apoyo selecciones, más combinaciones obtendrás.'
			},
			{
				t: 'Confirma tu apuesta',
				d: 'Revisa la cantidad de apuestas y el importe total antes de apostar.'
			},
			{
				t: 'No repitas números',
				d: 'El número fijo no puede repetirse entre los números de apoyo.'
			}
		] }
}

function getRuleText(text, key) {
	if (text[key]) return text[key]
	if ((key === 'positionBsoe' || key === 'sumBsoe') && text.bsoe) return text.bsoe
	return {}
}

export function getPlayRulesContent(locale) {
	const text = ({ 'zh-CN': ZH, 'en-US': EN, 'es-MX': ES })[locale] || ZH
	const items = ORDER.map(k => {
		const ruleText = getRuleText(text, k)
		return {
			key: k,
			emoji: META[k].emoji,
			icon: META[k].icon || '',
			cards: META[k].cards || null,
			level: META[k].level,
			cat: META[k].cat,
			catLabel: text._cats[META[k].cat],
			catColor: CAT_COLOR[META[k].cat],
			...ruleText,
			// 标题、中奖条件与投注页玩法选择弹窗对齐（i18n 同源）
			title: alignedTitle(k, ruleText.title),
			win: alignedWin(k, ruleText.win)
		}
	})
	// 「全部」下按顶部分类顺序排（直选→组选→大小单双→特殊），同类内保持原序
	items.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat))
	// 分类 tab（含全部 + 各分类计数）
	const cats = [{ key: 'all', label: text._cats.all, color: '', count: items.length }].concat(
		CAT_ORDER.filter(c => items.some(it => it.cat === c)).map(c => ({
			key: c,
			label: text._cats[c],
			color: CAT_COLOR[c],
			count: items.filter(it => it.cat === c).length
		}))
	)
	return {
		title: text._title,
		desc: text._desc,
		levelLabels: text._level,
		sectionLabels: text._section,
		subtabLabels: text._subtab,
		winLabel: text._winLabel,
		countTpl: text._countTpl,
		searchPlaceholder: text._search,
		emptyTips: text._emptyTips,
		oddsEmpty: text._oddsEmpty,
		oddsLabels: text._odds,
		egLabels: text._eg,
		cats,
		items
	}
}

// 从 gamePrizeConfig 生成某玩法的赔率表
//  返回 { blocks: [ {type:'table', columns, rows, title?} | {type:'digit', digits, columns, byDigit, title?} ] }
//  t = i18n $t（取自投注页词条），L = oddsLabels
export function buildPlayOdds(cfg, key, t, L) {
	if (!cfg) return null
	const base = cfg.BASE || {}
	const ext = cfg.FC3D_EXTEND || {}
	const baseRate = (k) => {
		const b = base[k] || base[String(k || '').replace(/D$/, '')]
		return b ? b.prizeRate : null
	}
	const SINGLE_BET = 1 // 单注奖金 = 赔率 × $1 单注
	const fmt = (n) => Number(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
	const digitN = (n) => L.digit.replace('{n}', n)
	// 档位行标签：1 用单数（如 "1 cifra"），其余用复数模板
	const codeN = (n) => (n === 1 && L.codeOne) ? L.codeOne : L.code.replace('{n}', n)
	// 一行 = [玩法类型, 赔率(1:r), 单注奖金($)]
	const row = (label, r) => [
		label,
		r == null ? L.dash : '1:' + r,
		r == null ? L.dash : '$' + fmt(Math.round(r * SINGLE_BET))
	]
	const cols = [L.play, L.rate, L.prize]
	const colsV = [L.value, L.rate, L.prize]

	if (key === 'packs' || key === 'directa') {
		const items = [
			[t('bet.modes.direct5'), base.DIRECTA_5 && base.DIRECTA_5.prizeRate],
			[t('bet.modes.direct4'), base.DIRECTA_4 && base.DIRECTA_4.prizeRate],
			[t('bet.modes.direct3'), base.DIRECTA_3 && base.DIRECTA_3.prizeRate],
			[t('bet.modes.front2'), base.PAR_INICIAL && base.PAR_INICIAL.prizeRate],
			[t('bet.modes.back2'), base.PAR_FINAL && base.PAR_FINAL.prizeRate],
			[t('bet.modes.first1'), base.INICIAL && base.INICIAL.prizeRate],
			[t('bet.modes.last1'), base.FINAL && base.FINAL.prizeRate]
		]
		const res = { blocks: [{ type: 'table', columns: cols, rows: items.map(it => row(it[0], it[1])) }] }
		// 组合包：同一组号码可同时命中多项 → 全部命中的最高奖金 = 各项之和
		if (key === 'packs') {
			const total = items.reduce((s, it) => s + (it[1] || 0), 0) * SINGLE_BET
			res.maxPrize = '$' + fmt(Math.round(total))
		}
		return res
	}
	if (key === 'locks') {
		return { blocks: [{ type: 'table', columns: cols, rows: [
			row(digitN(3), baseRate('DIRECTA_3')),
			row(digitN(4), baseRate('DIRECTA_4')),
			row(digitN(5), baseRate('DIRECTA_5'))
		] }] }
	}
	if (key === 'compound') {
		const c = (ext.COMPOUND && ext.COMPOUND.children) || {}
		const rows = ['COMPOUND_2D', 'COMPOUND_3D', 'COMPOUND_4D', 'COMPOUND_5D']
			.filter(k => c[k]).map(k => row(digitN(c[k].digitCount), baseRate(c[k].basePrizeRef)))
		return { blocks: [{ type: 'table', columns: cols, rows }] }
	}
	if (key === 'dantuo') {
		const c = (ext.DAN_TUO && ext.DAN_TUO.children) || {}
		const rows = ['DAN_TUO_3D', 'DAN_TUO_4D', 'DAN_TUO_5D']
			.filter(k => c[k]).map(k => row(digitN(c[k].digitCount), baseRate(c[k].basePrizeRef)))
		return { blocks: [{ type: 'table', columns: cols, rows }] }
	}
	if (key === 'positionDan') {
		const c = (ext.POSITION_DAN && ext.POSITION_DAN.children) || {}
		const rows = ['POSITION_1D', 'POSITION_2D', 'POSITION_3D', 'POSITION_4D', 'POSITION_5D']
			.filter(k => c[k]).map(k => row(codeN(parseInt(k.replace(/\D/g, ''), 10)), c[k].prizeRate))
		return { blocks: [{ type: 'table', columns: cols, rows }] }
	}
	if (key === 'noPositionDan') {
		const c = (ext.NO_POSITION_DAN && ext.NO_POSITION_DAN.children) || {}
		const rows = ['NO_POSITION_DAN_1D', 'NO_POSITION_DAN_2D', 'NO_POSITION_DAN_3D', 'NO_POSITION_DAN_4D', 'NO_POSITION_DAN_5D']
			.filter(k => c[k]).map(k => row(codeN(parseInt(k.replace(/\D/g, ''), 10)), c[k].prizeRate))
		return { blocks: [{ type: 'table', columns: cols, rows }] }
	}
	if (key === 'dragonTiger') {
		const dt = (ext.DRAGON_TIGER && ext.DRAGON_TIGER.children) || {}
		const blocks = []
		;['HEAD_TAIL', 'FRONT2_BACK2', 'CUSTOM_POSITION'].filter(m => dt[m]).forEach(m => {
			const ch = dt[m].children || {}
			const ml = t('bet.modes.' + m)
			const rows = []
			;['DRAGON', 'TIGER', 'TIE'].forEach(s => {
				if (ch[s]) rows.push(row(t('bet.betItem.' + s), ch[s].prizeRate))
			})
			if (rows.length) blocks.push({ type: 'table', title: ml, columns: [L.play.replace('类型', ''), L.rate, L.prize], rows })
		})
		return { blocks }
	}
	if (key === 'baozi') {
		const pc = (ext.PATTERN_COMBO && ext.PATTERN_COMBO.children) || {}
		const rows = ['BAO_ZI_3D', 'BAO_ZI_4D', 'BAO_ZI_5D', 'SAN_TIAO_4D', 'SAN_TIAO_5D', 'SAN_TIAO_PAIR_5D', 'SI_TIAO_5D']
			.filter(k => pc[k]).map(k => row(t('bet.betItem.' + k), pc[k].prizeRate))
		return { blocks: [{ type: 'table', columns: cols, rows }] }
	}
	if (key === 'duizi') {
		const pr = (ext.PAIR && ext.PAIR.children) || {}
		const rows = ['PAIR_2D', 'PAIR_3D', 'PAIR_4D', 'PAIR_5D', 'TWO_PAIR_4D', 'TWO_PAIR_5D']
			.filter(k => pr[k]).map(k => row(t('bet.betItem.' + k), pr[k].prizeRate))
		return { blocks: [{ type: 'table', columns: cols, rows }] }
	}
	if (key === 'shunzi') {
		const st = (ext.STRAIGHT && ext.STRAIGHT.children) || {}
		const rows = ['STRAIGHT_3D', 'STRAIGHT_4D', 'STRAIGHT_5D']
			.filter(k => st[k]).map(k => row(t('bet.betItem.' + k), st[k].prizeRate))
		return { blocks: [{ type: 'table', columns: cols, rows }] }
	}
	if (key === 'sum' || key === 'span') {
		const node = (ext[key.toUpperCase()] && ext[key.toUpperCase()].children) || {}
		const prefix = key === 'sum' ? 'SUM_' : 'SPAN_'
		const digits = ['2D', '3D', '4D', '5D'].filter(d => node[d])
		const byDigit = {}
		digits.forEach(d => {
			const ch = node[d].children || {}
			const items = Object.keys(ch)
				.map(vk => ({ v: parseInt(vk.replace(prefix, ''), 10), rate: ch[vk].prizeRate }))
				.sort((a, b) => a.v - b.v)
			if (key === 'sum') {
				const groups = []
				items.forEach(o => {
					let g = groups.find(it => it.rate === o.rate)
					if (!g) {
						g = { rate: o.rate, values: [] }
						groups.push(g)
					}
					g.values.push(o.v)
				})
				byDigit[d] = groups.map(g => row(g.values.join('、'), g.rate))
			} else {
				byDigit[d] = items.map(o => row(String(o.v), o.rate))
			}
		})
		return { blocks: [{ type: 'digit', digits, columns: colsV, byDigit }] }
	}
	if (key === 'positionBsoe' || key === 'bsoe') {
		const order = ['SMALL', 'BIG', 'ODD', 'EVEN', 'SMALL_ODD', 'SMALL_EVEN', 'BIG_ODD', 'BIG_EVEN']
		const pos = (ext.POSITION_BSOE && ext.POSITION_BSOE.children) || {}
		const posRows = order.filter(k => pos[k]).map(k => row(t('bet.betItem.' + k), pos[k].prizeRate))
		return { blocks: posRows.length ? [{ type: 'table', columns: cols, rows: posRows }] : [] }
	}
	if (key === 'sumBsoe') {
		const order = ['SMALL', 'BIG', 'ODD', 'EVEN', 'SMALL_ODD', 'SMALL_EVEN', 'BIG_ODD', 'BIG_EVEN']
		const sb = (ext.SUM_BSOE && ext.SUM_BSOE.children) || {}
		const digits = ['2D', '3D', '4D', '5D'].filter(d => sb[d])
		if (digits.length) {
			const byDigit = {}
			digits.forEach(d => {
				const ch = sb[d].children || {}
				byDigit[d] = order.filter(k => ch[k]).map(k => row(t('bet.betItem.' + k), ch[k].prizeRate))
			})
			return { blocks: [{ type: 'digit', digits, columns: cols, byDigit }] }
		}
		return { blocks: [] }
	}
	return null
}
