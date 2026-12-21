import fs from 'node:fs'
import path from 'node:path'

const MODE = process.argv[2] || 'report'

// ── 锚点 ────────────────────────────────────────────────
const SRC_ANCHOR = '#3F91CC'   // 现有主色 hsl(205,58%,52%)
const DST_ANCHOR = '#1FBF6B'   // 目标主色 hsl(148,72%,44%)
const HUE_COMPRESS = 0.35      // 色相偏移压缩，保持在绿色带内
const L_SHIFT = -8             // 44-52

// 绿色在同等饱和度下视觉冲击远强于蓝青：只对中低明度提饱和，
// 高明度一律降饱和，避免 #82E0F2 这类柔和亮青变成荧光绿。
function satGain(l) {
	if (l >= 75) return 0.55
	if (l >= 65) return 0.7
	if (l >= 55) return 0.85
	return 1.24
}
// 饱和度上限：越亮越低
function satCap(l) {
	if (l >= 88) return 38
	if (l >= 80) return 48
	if (l >= 70) return 62
	if (l >= 60) return 72
	return 100
}
// 低饱和钢蓝灰（次要文字/边框）只转色相，不提饱和，避免整站发绿
const LOW_SAT = 45

function hexToRgb(h) {
	h = h.replace('#', '')
	if (h.length === 3) h = h.split('').map(c => c + c).join('')
	return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
function rgbToHex([r, g, b]) {
	return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()
}
function rgbToHsl([r, g, b]) {
	r /= 255; g /= 255; b /= 255
	const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
	let h = 0, s = 0, l = (mx + mn) / 2
	if (d) {
		s = d / (1 - Math.abs(2 * l - 1))
		if (mx === r) h = ((g - b) / d) % 6
		else if (mx === g) h = (b - r) / d + 2
		else h = (r - g) / d + 4
		h *= 60; if (h < 0) h += 360
	}
	return [h, s * 100, l * 100]
}
function hslToRgb([h, s, l]) {
	h = ((h % 360) + 360) % 360; s /= 100; l /= 100
	const c = (1 - Math.abs(2 * l - 1)) * s
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
	const m = l - c / 2
	let r, g, b
	if (h < 60) [r, g, b] = [c, x, 0]
	else if (h < 120) [r, g, b] = [x, c, 0]
	else if (h < 180) [r, g, b] = [0, c, x]
	else if (h < 240) [r, g, b] = [0, x, c]
	else if (h < 300) [r, g, b] = [x, 0, c]
	else [r, g, b] = [c, 0, x]
	return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

const A = rgbToHsl(hexToRgb(SRC_ANCHOR))
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function classify(h, s, l) {
	if (h < 165 || h > 250) return 'skip:nonblue'
	if (s < 20) return 'skip:neutral'
	if (l < 22) return 'skip:darkbg'
	if (l > 94) return 'skip:nearwhite'
	return 'ok'
}
function transform(rgb) {
	const [h, s, l] = rgbToHsl(rgb)
	if (classify(h, s, l) !== 'ok') return null
	const nh = clamp(148 + (h - A[0]) * HUE_COMPRESS, 130, 165)
	const gain = s < LOW_SAT ? 1 : satGain(l)
	const ns = clamp(Math.min(s * gain, satCap(l)), 0, 100)
	const nl = clamp(l + L_SHIFT, 0, 100)
	return hslToRgb([nh, ns, nl])
}

// 硬覆盖：主色精确落到指定值
const OVERRIDE = new Map([
	['#3F91CC', '#1FBF6B'],
	['63, 145, 204', '31, 191, 107']
])

// 排除：与主色体系无关的独立配色
const EXCLUDE_HEX = new Set([
	'#00C2B2',  // 签到活动页自有青绿主题（配 #007F79）
	'#007F79',
	'#4C7DFF',  // --nx-* 遗留变量体系
	'#7DE3FF',
	'#646CFF',
	'#4E94FF',
	'#2C335F'   // 注释掉的 SVG 内
])

function walk(dir, out = []) {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name)
		if (e.isDirectory()) walk(p, out)
		else if (/\.(vue|css|js)$/.test(e.name)) out.push(p)
	}
	return out
}
const targets = [...walk('src')]
for (const extra of ['index.html', 'public/runtime-config.js']) if (fs.existsSync(extra)) targets.push(extra)

const HEX_RE = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g
const TRIP_RE = /(rgba?\(\s*|--th-[a-z0-9-]*-rgb:\s*)(\d{1,3})(\s*,\s*)(\d{1,3})(\s*,\s*)(\d{1,3})/g

const hexMap = new Map(), tripMap = new Map()
const skipped = new Map()

for (const f of targets) {
	const src = fs.readFileSync(f, 'utf8')
	for (const m of src.matchAll(HEX_RE)) {
		const key = '#' + m[1].toUpperCase()
		if (EXCLUDE_HEX.has(key)) { skipped.set(key, { cls: 'skip:excluded', hsl: [0, 0, 0] }); continue }
		let rgb
		try { rgb = hexToRgb(key) } catch { continue }
		const [h, s, l] = rgbToHsl(rgb)
		const cls = classify(h, s, l)
		if (cls !== 'ok') { skipped.set(key, { cls, hsl: [h, s, l] }); continue }
		if (!hexMap.has(key)) hexMap.set(key, OVERRIDE.get(key) || rgbToHex(transform(rgb)))
	}
	for (const m of src.matchAll(TRIP_RE)) {
		const rgb = [+m[2], +m[4], +m[6]]
		const asHex = rgbToHex(rgb)
		if (EXCLUDE_HEX.has(asHex)) continue
		const [h, s, l] = rgbToHsl(rgb)
		if (classify(h, s, l) !== 'ok') continue
		const key = `${rgb[0]}, ${rgb[1]}, ${rgb[2]}`
		if (!tripMap.has(key)) {
			if (OVERRIDE.has(key)) tripMap.set(key, OVERRIDE.get(key))
			else { const o = transform(rgb).map(v => Math.round(v)); tripMap.set(key, `${o[0]}, ${o[1]}, ${o[2]}`) }
		}
	}
}

if (MODE === 'report') {
	console.log(`锚点: ${SRC_ANCHOR} hsl(${A.map(v => v.toFixed(0)).join(',')}) → ${DST_ANCHOR}\n`)
	const cnt = new Map()
	for (const f of targets) {
		const s = fs.readFileSync(f, 'utf8')
		for (const m of s.matchAll(HEX_RE)) { const k = '#' + m[1].toUpperCase(); cnt.set(k, (cnt.get(k) || 0) + 1) }
	}
	console.log('=== HEX 映射（按出现次数） ===')
	;[...hexMap.entries()].sort((a, b) => (cnt.get(b[0]) || 0) - (cnt.get(a[0]) || 0)).forEach(([k, v]) => {
		const [h, s, l] = rgbToHsl(hexToRgb(k))
		const [h2, s2, l2] = rgbToHsl(hexToRgb(v))
		console.log(`${k} → ${v}   hsl(${h.toFixed(0)},${s.toFixed(0)}%,${l.toFixed(0)}%) → hsl(${h2.toFixed(0)},${s2.toFixed(0)}%,${l2.toFixed(0)}%)   x${cnt.get(k) || 0}`)
	})
	console.log(`\n=== RGB 三元组映射 (${tripMap.size} 个) ===`)
	;[...tripMap.entries()].forEach(([k, v]) => console.log(`  ${k.padEnd(16)} → ${v}`))
	console.log(`\n=== 跳过的颜色 (${skipped.size} 个) ===`)
	const byCls = {}
	for (const [k, v] of skipped) (byCls[v.cls] ||= []).push(k)
	for (const [c, arr] of Object.entries(byCls)) console.log(`  ${c}: ${arr.length} 个  ${arr.slice(0, 14).join(' ')}${arr.length > 14 ? ' …' : ''}`)
	console.log(`\n合计: hex ${hexMap.size} 个, 三元组 ${tripMap.size} 个, 文件 ${targets.length} 个`)
}

if (MODE === 'apply') {
	let changedFiles = 0, changedHex = 0, changedTrip = 0
	const perFile = []
	for (const f of targets) {
		let src = fs.readFileSync(f, 'utf8')
		const before = src
		let hx = 0, tp = 0
		src = src.replace(HEX_RE, (full, digits) => {
			const key = '#' + digits.toUpperCase()
			const to = hexMap.get(key)
			if (!to) return full
			hx++
			return to
		})
		src = src.replace(TRIP_RE, (full, prefix, r1, s1, g1, s2, b1) => {
			const key = `${+r1}, ${+g1}, ${+b1}`
			const to = tripMap.get(key)
			if (!to) return full
			tp++
			return prefix + to
		})
		if (src !== before) {
			fs.writeFileSync(f, src, 'utf8')
			changedFiles++
			changedHex += hx
			changedTrip += tp
			perFile.push(`${f}  hex=${hx} trip=${tp}`)
		}
	}
	console.log(`已改文件 ${changedFiles} 个，hex 替换 ${changedHex} 处，三元组替换 ${changedTrip} 处\n`)
	perFile.sort().forEach(l => console.log('  ' + l))
}
