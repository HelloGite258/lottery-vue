/**
 * 圣诞主题 v2 —— 按参考图「深藏蓝夜空 + 圣诞红 + 亮金 + 雪白」重做配色。
 *
 * 参考图取色（499×334 像素统计）：
 *   夜空最暗 #001D46 / 夜空中间 #001E48 / 夜空亮部 #365485
 *   深红暗部 #4D0000 / 正红 #A50000 / 亮红高光 #F6181B
 *   深金 #FCBF07 / 正金 #FCE558 / 亮金高光 #FDF49A
 *   雪白 #FEFEFE
 *
 * 上一版（theme-xmas.mjs）的问题：把所有语义色按色相统一压成一个红，
 * 导致 --th-accent / --th-amber / --th-blue / --th-cyan / --th-danger 全部同值，
 * 页面失去层次。本脚本按「语义分治」处理，不再无脑转色相。
 *
 * 用法：node scripts/theme-xmas-v2.mjs report   （预览映射）
 *       node scripts/theme-xmas-v2.mjs apply    （执行）
 */

import fs from 'fs'
import path from 'path'

/* ── 色彩工具 ─────────────────────────────────────── */
const hex2rgb = (hex) => {
	let h = hex.replace('#', '')
	if (h.length === 3) h = h.split('').map((c) => c + c).join('')
	return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
const rgb2hex = (r, g, b) =>
	'#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()
const rgb2hsl = (r, g, b) => {
	r /= 255; g /= 255; b /= 255
	const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2
	let s = 0, h = 0
	if (mx !== mn) {
		const d = mx - mn
		s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
		if (mx === r) h = (g - b) / d + (g < b ? 6 : 0)
		else if (mx === g) h = (b - r) / d + 2
		else h = (r - g) / d + 4
		h *= 60
	}
	return [h, s * 100, l * 100]
}
const hsl2rgb = (h, s, l) => {
	h = ((h % 360) + 360) % 360; s /= 100; l /= 100
	const c = (1 - Math.abs(2 * l - 1)) * s
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
	const m = l - c / 2
	let r = 0, g = 0, b = 0
	if (h < 60) [r, g, b] = [c, x, 0]
	else if (h < 120) [r, g, b] = [x, c, 0]
	else if (h < 180) [r, g, b] = [0, c, x]
	else if (h < 240) [r, g, b] = [0, x, c]
	else if (h < 300) [r, g, b] = [x, 0, c]
	else [r, g, b] = [c, 0, x]
	return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}
const hsl2hex = (h, s, l) => rgb2hex(...hsl2rgb(h, Math.max(0, Math.min(100, s)), Math.max(0, Math.min(100, l))))

/* ── 参考图锚点 ───────────────────────────────────── */
const NAVY_HUE = 217        // #001D46 的色相
const RED_HUE = 358         // 圣诞红
const GOLD_HUE = 43         // #FCBF07 的色相

/* ── 显式映射：语义色回归各自语义（上一版被压成同一个红） ── */
const OVERRIDE = new Map([
	// 语义「金」回归真金
	['#D7B467', '#F2B93B'], ['#E8B04A', '#F5C34A'], ['#D4B87B', '#E6BE6A'],
	['#D4B97E', '#E6BE6A'], ['#D4BA7F', '#E6BE6A'], ['#DBC493', '#EDD08A'],
	['#F6C445', '#FCE558'], ['#F7D56A', '#FDF49A'], ['#F8EDD2', '#FFF6DC'],
	['#CDBB9A', '#E8D6A8'], ['#D7CBB6', '#E9E2D2'],
	// 语义「蓝/青」回归蓝（信息/链接/次要强调）
	['#E0404E', '#4C8DFF'], ['#E03F4A', '#4C8DFF'], ['#E03F52', '#4CC3E8'],
	['#D76D75', '#5B9BFF'], ['#B71723', '#3A6FD8'], ['#D76E7A', '#6FA8FF'],
	['#DA7883', '#7FB4FF'], ['#D95E6D', '#5B9BFF'],
	// 语义「琥珀/警告」回归暖橙
	['#CF2232', '#F08A24'], ['#9E1320', '#C96A12'], ['#A91522', '#D9781E'],
	// 危险色：与主红拉开色相，往橙红走
	['#FF6B6B', '#FF6B3D'], ['#FF5050', '#FF5A36']
])
// 注意：#D47782 / #DB7984 / #D17782 / #CF7A84 虽在 theme.css 里叫 --th-invite-gold，
// 但组件里硬编码用途是 loading spinner / 返回箭头 / 次要文字 / 彩带色 —— 语义是「次要强调」，
// 不是金。归入 steel 分支走冷蓝灰，避免图标和 spinner 变成一片金。

/* ── 排除：独立配色，动了会破坏功能 ─────────────── */
const EXCLUDE_HEX = new Set([
	'#00C2B2', '#007F79',            // 签到页自有青绿主题
	'#4C7DFF', '#7DE3FF', '#646CFF', '#4E94FF', '#7B5CFF',  // --nx-* 遗留体系
	'#2C335F',                        // 注释掉的 SVG 内
	'#FFFFFF', '#FFF', '#000000', '#000',
	'#00424A', '#1E361A'              // 参考图外的一次性深色
])

/* ── 分类 ─────────────────────────────────────────── */
const classify = (h, s, l) => {
	// 暖红深底（上一版把蓝底转成的暖底）→ 深藏蓝
	if ((h <= 25 || h >= 335) && s >= 8 && l <= 30) return 'bg'
	// 暖棕灰（次要文字/边框）→ 冷蓝灰
	if ((h <= 32 || h >= 330) && s >= 5 && s < 42 && l > 30) return 'gray'
	// 饱和红
	if ((h <= 22 || h >= 338) && s >= 42) {
		// 高明度低饱和的「脏粉」原本是钢蓝灰 → 回冷蓝灰
		if (l >= 60 && s <= 62) return 'steel'
		return 'red'
	}
	// 金
	if (h >= 25 && h <= 58 && s >= 35) return 'gold'
	// 已经是冷色（蓝/青/紫）→ 校准到参考图的夜空蓝
	if (h >= 180 && h <= 265 && s >= 6) return 'cool'
	return 'skip'
}

/* ── 映射 ─────────────────────────────────────────── */
// 深底 → 深藏蓝：保住明度阶梯，饱和度按明度分档（越暗越收敛，避免整屏发蓝）
const mapBg = (h, s, l) => {
	let ns
	if (l <= 6) ns = Math.min(38, 20 + s * 0.6)
	else if (l <= 12) ns = Math.min(52, 28 + s * 0.8)
	else if (l <= 20) ns = Math.min(60, 32 + s * 0.9)
	else ns = Math.min(64, 34 + s * 0.9)
	return hsl2hex(NAVY_HUE, ns, l)
}

// 暖棕灰 → 冷蓝灰：只转色相，饱和保持低（次要文字不能发蓝）
const mapGray = (h, s, l) => hsl2hex(NAVY_HUE, Math.min(22, s * 0.85), l)

// 脏粉（原钢蓝灰）→ 冷蓝灰
const mapSteel = (h, s, l) => hsl2hex(NAVY_HUE, Math.min(30, 14 + s * 0.22), l)

// 红 → 圣诞红：主色保持，高光档略提饱和贴近参考图的 #F6181B
const mapRed = (h, s, l) => {
	let ns = s
	if (l >= 70) ns = s * 0.72
	else if (l >= 60) ns = s * 0.85
	else ns = Math.min(88, s * 1.06)
	return hsl2hex(RED_HUE, Math.min(92, Math.max(35, ns)), l)
}

// 金 → 亮金：参考图 #FCBF07 / #FCE558 饱和度 90+
const mapGold = (h, s, l) => {
	if (l <= 20) return hsl2hex(GOLD_HUE, Math.min(60, s), l)
	return hsl2hex(GOLD_HUE, Math.min(94, Math.max(60, s * 1.4)), Math.max(52, l))
}

// 冷色 → 校准到夜空蓝带（信息色保持可用对比）
const mapCool = (h, s, l) => {
	if (l >= 88) return hsl2hex(h, s, l)          // 近白不动
	if (l <= 20) return hsl2hex(NAVY_HUE, Math.min(45, s * 0.6), l)
	return hsl2hex(h, s, l)                        // 亮蓝/青保持原样（信息色需要区分度）
}

const mapHex = (hex) => {
	const up = hex.toUpperCase()
	if (EXCLUDE_HEX.has(up)) return { to: null, kind: 'skip:excluded' }
	if (OVERRIDE.has(up)) return { to: OVERRIDE.get(up), kind: 'override' }
	const [h, s, l] = rgb2hsl(...hex2rgb(up))
	const kind = classify(h, s, l)
	let to = null
	if (kind === 'bg') to = mapBg(h, s, l)
	else if (kind === 'gray') to = mapGray(h, s, l)
	else if (kind === 'steel') to = mapSteel(h, s, l)
	else if (kind === 'red') to = mapRed(h, s, l)
	else if (kind === 'gold') to = mapGold(h, s, l)
	else if (kind === 'cool') to = mapCool(h, s, l)
	// 恒等映射不算改动（冷色里近白/亮蓝本来就保持原样）
	if (!to || to.toUpperCase() === up) return { to: null, kind: 'skip:identity' }
	return { to, kind }
}

const mapTriple = (r, g, b) => {
	const key = `${r}, ${g}, ${b}`
	const hex = rgb2hex(Number(r), Number(g), Number(b))
	const res = mapHex(hex)
	if (!res.to) return res
	return { to: hex2rgb(res.to).join(', '), kind: res.kind }
}

/* ── 扫描与替换 ───────────────────────────────────── */
const files = []
const walk = (d) => {
	for (const e of fs.readdirSync(d, { withFileTypes: true })) {
		const p = path.join(d, e.name)
		if (e.isDirectory()) walk(p)
		else if (/\.(vue|js|css)$/.test(e.name)) files.push(p)
	}
}
walk('src')
files.push('index.html')

const mode = process.argv[2] || 'report'
const table = new Map()
const stat = {}
let hits = 0
let touched = 0

for (const f of files) {
	let src = fs.readFileSync(f, 'utf8')
	const orig = src

	src = src.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, (m) => {
		const { to, kind } = mapHex(m)
		if (!to) { stat[kind] = (stat[kind] || 0) + 1; return m }
		hits++
		stat[kind] = (stat[kind] || 0) + 1
		const k = `${m.toUpperCase()} → ${to}  [${kind}]`
		table.set(k, (table.get(k) || 0) + 1)
		return to
	})

	src = src.replace(/(rgba?\(\s*|--th-[a-z0-9-]*-rgb:\s*)(\d{1,3})(\s*,\s*)(\d{1,3})(\s*,\s*)(\d{1,3})/g, (m, pre, r, s1, g, s2, b) => {
		const { to, kind } = mapTriple(r, g, b)
		if (!to) { stat[kind] = (stat[kind] || 0) + 1; return m }
		hits++
		stat[kind] = (stat[kind] || 0) + 1
		const k = `rgb(${r}, ${g}, ${b}) → rgb(${to})  [${kind}]`
		table.set(k, (table.get(k) || 0) + 1)
		return pre + to
	})

	if (src !== orig) {
		touched++
		if (mode === 'apply') fs.writeFileSync(f, src, 'utf8')
	}
}

const label = {
	bg: '暖红深底 → 深藏蓝',
	gray: '暖棕灰 → 冷蓝灰',
	steel: '脏粉(原钢蓝灰) → 冷蓝灰',
	red: '红 → 圣诞红',
	gold: '金 → 亮金',
	cool: '冷色校准',
	override: '语义色显式回归'
}

console.log(`模式: ${mode}  |  替换 ${hits} 处  |  改动文件 ${touched}`)
console.log('\n分类统计:')
for (const [k, v] of Object.entries(stat).sort((a, b) => b[1] - a[1])) {
	console.log(`  ${String(v).padStart(5)}  ${label[k] || k}`)
}
console.log('\n映射明细（按次数）:')
;[...table.entries()].sort((a, b) => b[1] - a[1]).slice(0, 70).forEach(([k, v]) => console.log(`  ${k}  ×${v}`))
