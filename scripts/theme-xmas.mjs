// 圣诞主题迁移：绿强调 → 圣诞红金，蓝灰底色 → 暖调
// 用法：node scripts/theme-xmas.mjs report   预览映射表
//       node scripts/theme-xmas.mjs apply    执行替换
import fs from 'fs'
import path from 'path'

const MODE = process.argv[2] === 'apply' ? 'apply' : 'report'

/* ── 锚点 ────────────────────────────────────────── */
const SRC_ACCENT = '#1FBF6B' // hsl(149,72,44) 当前绿
const DST_ACCENT = '#D42F3C' // hsl(355,66,51) 圣诞红
const SRC_HUE = 149
const DST_HUE = 355
const HUE_COMPRESS = 0.35 // 色相偏移压缩，避免红/金溢出
const L_SHIFT = 0

/* ── 明确指定的映射 ──────────────────────────────── */
const OVERRIDE = new Map([
	['#1FBF6B', '#D42F3C'],
	['31, 191, 107', '212, 47, 60'],
	// 金色族：原先被绿污染，现在归位到真金
	['#58DD8A', '#E8B04A'],
	['88, 221, 138', '232, 176, 74'],
	['#35DA81', '#C98F2E'],
	['53, 218, 129', '201, 143, 46'],
	['#4EE089', '#E04652'],
	['78, 224, 137', '224, 70, 82'],
	['#00CF60', '#E8B04A'],
	['0, 207, 96', '232, 176, 74']
])

/* ── 排除：独立配色，动了会破坏页面语义 ──────────── */
const EXCLUDE_HEX = new Set([
	'#00C2B2', '#007F79', // 签到页自有青绿主题
	'#4C7DFF', '#7DE3FF', '#646CFF', '#4E94FF', // --nx-* 遗留体系
	'#2C335F', // 注释掉的 SVG 内
	'#FF4F62', '#FF4B1A', '#C62828', // 已有红（亏损/危险语义），保持不动
	'#FFFFFF', '#000000'
])

/* ── 色彩工具 ────────────────────────────────────── */
const hex2rgb = (hex) => {
	let h = hex.replace('#', '')
	if (h.length === 3) h = h.split('').map((c) => c + c).join('')
	return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()

const rgb2hsl = (r, g, b) => {
	r /= 255; g /= 255; b /= 255
	const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2
	let s = 0, h = 0
	if (mx !== mn) {
		const d = mx - mn
		s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
		h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
		h *= 60
	}
	return [h, s * 100, l * 100]
}
const hsl2rgb = (h, s, l) => {
	h = ((h % 360) + 360) % 360; s /= 100; l /= 100
	const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2
	let r = 0, g = 0, b = 0
	if (h < 60) [r, g, b] = [c, x, 0]
	else if (h < 120) [r, g, b] = [x, c, 0]
	else if (h < 180) [r, g, b] = [0, c, x]
	else if (h < 240) [r, g, b] = [0, x, c]
	else if (h < 300) [r, g, b] = [x, 0, c]
	else [r, g, b] = [c, 0, x]
	return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}
const hex2hsl = (hex) => rgb2hsl(...hex2rgb(hex))
const hsl2hex = (h, s, l) => rgb2hex(...hsl2rgb(h, s, l))

/* ── 分类与映射 ──────────────────────────────────── */
const classify = (h, s, l) => {
	// 绿色族
	if (h >= 95 && h <= 175 && s >= 12) {
		// 近黑深绿底：转暖黑（页面底色，要跟整体一致）
		if (l < 12) return 'darkbg'
		// 高饱和 = 强调色
		if (s >= 45) return 'accent'
		// 低饱和 = 次要文字/边框（原「钢绿」），走暖棕，不染粉
		return 'steel'
	}
	// 蓝系底色 / 蓝灰 → 暖调
	if (h >= 190 && h <= 260 && s >= 6 && l <= 60) return 'bluebg'
	if (s < 6) return 'skip:neutral'
	return 'skip:other'
}

// 强调色 → 红 / 金：高明度高饱和的高光交给金色（圣诞红太亮会发粉）
const mapAccent = (h, s, l) => {
	if (l >= 68) {
		const goldH = 42 + (h - SRC_HUE) * 0.12
		const ns = Math.min(74, Math.max(46, s * 1.05))
		return hsl2hex(goldH, ns, Math.max(54, l - 8))
	}
	const dh = (h - SRC_HUE) * HUE_COMPRESS
	const nh = DST_HUE + dh
	// 红色同等饱和下比绿更抢眼，分档收敛；但中亮度别压太狠，否则发粉
	let ns
	if (l >= 58) ns = s * 0.92
	else if (l >= 48) ns = s * 1.0
	else ns = Math.min(80, s * 1.06)
	ns = Math.min(78, Math.max(30, ns))
	return hsl2hex(nh, ns, Math.min(92, l + L_SHIFT))
}

// 次要文字/边框 → 暖棕：保持低饱和，避免整站发粉
const mapSteel = (h, s, l) => {
	if (l >= 70) return hsl2hex(38, Math.min(34, s * 0.95), l)
	if (l >= 45) return hsl2hex(18, Math.min(22, s * 0.7), l)
	return hsl2hex(14, Math.min(24, s * 0.7), l)
}

// 近黑深绿底 → 暖黑
const mapDarkBg = (h, s, l) => hsl2hex(352, Math.min(20, s * 0.28), l)

// 蓝灰底 → 暖调：保持明度阶梯，色相转深酒红，饱和度收敛
const mapBlueBg = (h, s, l) => {
	const nh = 352 + (h - 220) * 0.15
	// 深底：压饱和，只留一点暖意，避免整站发红
	if (l <= 10) return hsl2hex(nh, Math.min(22, s * 0.5), l)
	if (l <= 25) return hsl2hex(nh, Math.min(26, s * 0.55), l)
	// 中性蓝灰文字/边框：只转色相，饱和保持低
	if (s < 20) return hsl2hex(nh, s * 0.55, l)
	return hsl2hex(nh, Math.min(28, s * 0.6), l)
}

const mapHex = (hex) => {
	const up = hex.toUpperCase()
	if (EXCLUDE_HEX.has(up)) return { to: null, kind: 'skip:excluded' }
	if (OVERRIDE.has(up)) return { to: OVERRIDE.get(up), kind: 'override' }
	const [h, s, l] = hex2hsl(up)
	const kind = classify(h, s, l)
	if (kind === 'accent') return { to: mapAccent(h, s, l), kind }
	if (kind === 'steel') return { to: mapSteel(h, s, l), kind }
	if (kind === 'darkbg') return { to: mapDarkBg(h, s, l), kind }
	if (kind === 'bluebg') return { to: mapBlueBg(h, s, l), kind }
	return { to: null, kind }
}

const mapTriple = (r, g, b) => {
	const key = `${r}, ${g}, ${b}`
	if (OVERRIDE.has(key)) return { to: OVERRIDE.get(key), kind: 'override' }
	const [h, s, l] = rgb2hsl(r, g, b)
	const kind = classify(h, s, l)
	const fn = { accent: mapAccent, steel: mapSteel, darkbg: mapDarkBg, bluebg: mapBlueBg }[kind]
	if (!fn) return { to: null, kind }
	return { to: hex2rgb(fn(h, s, l)).join(', '), kind }
}

/* ── 文件收集 ────────────────────────────────────── */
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
if (fs.existsSync('public/runtime-config.js')) files.push('public/runtime-config.js')

const HEX_RE = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g
const TRIP_RE = /(rgba?\(\s*|--th-[a-z0-9-]*-rgb:\s*)(\d{1,3})(\s*,\s*)(\d{1,3})(\s*,\s*)(\d{1,3})/g

const stats = new Map()
const skipStats = new Map()
const table = new Map()
let hexHits = 0, tripHits = 0, touched = 0

for (const f of files) {
	let src = fs.readFileSync(f, 'utf8')
	const orig = src

	src = src.replace(HEX_RE, (m) => {
		const { to, kind } = mapHex(m)
		if (!to) { skipStats.set(kind, (skipStats.get(kind) || 0) + 1); return m }
		hexHits++
		stats.set(kind, (stats.get(kind) || 0) + 1)
		const k = m.toUpperCase() + ' → ' + to
		table.set(k, (table.get(k) || 0) + 1)
		return to
	})

	src = src.replace(TRIP_RE, (m, pre, r, s1, g, s2, b) => {
		const { to, kind } = mapTriple(Number(r), Number(g), Number(b))
		if (!to) { skipStats.set(kind, (skipStats.get(kind) || 0) + 1); return m }
		tripHits++
		stats.set(kind, (stats.get(kind) || 0) + 1)
		return pre + to
	})

	if (src !== orig) {
		touched++
		if (MODE === 'apply') fs.writeFileSync(f, src, 'utf8')
	}
}

/* ── 报告 ────────────────────────────────────────── */
const label = {
	accent: '强调色 → 圣诞红/金',
	steel: '次要文字/边框 → 暖棕',
	darkbg: '近黑深绿底 → 暖黑',
	bluebg: '蓝灰底色 → 暖调',
	override: '显式指定'
}
console.log(`模式: ${MODE}`)
console.log(`扫描文件: ${files.length}  改动文件: ${touched}`)
console.log(`hex 替换: ${hexHits}  RGB 三元组替换: ${tripHits}`)
console.log('\n分类统计:')
for (const [k, v] of [...stats.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${(label[k] || k).padEnd(22)} ${v}`)
console.log('\n跳过统计:')
for (const [k, v] of [...skipStats.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(22)} ${v}`)

const rows = [...table.entries()].sort((a, b) => b[1] - a[1])
console.log(`\n映射表（去重 ${rows.length} 条，列出前 50）:`)
rows.slice(0, 50).forEach(([k, v]) => console.log(`  ${k}  ×${v}`))
if (MODE === 'report') console.log('\n确认无误后执行: node scripts/theme-xmas.mjs apply')
