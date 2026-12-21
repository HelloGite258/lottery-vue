// 圣诞主题补充轮：处理漏掉的「次要文字/边框」档蓝灰（l 60-72，饱和 < 40）
// 用法：node scripts/theme-xmas-2.mjs
import fs from 'fs'
import path from 'path'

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

// 独立配色 / 品牌色不动
const EXCLUDE = new Set(['#4C7DFF', '#7DE3FF', '#646CFF', '#4E94FF', '#7B5CFF', '#FFFFFF', '#00C2B2', '#007F79', '#2C335F'])

const map = (hex) => {
	const up = hex.toUpperCase()
	if (EXCLUDE.has(up)) return null
	const [h, s, l] = rgb2hsl(...hex2rgb(up))
	// 只动次要文字/边框档：蓝相、饱和偏低、亮度中上（近白浅灰 l>72 不动）
	if (!(h >= 185 && h <= 265 && s >= 6 && s < 40 && l > 60 && l <= 72)) return null
	return rgb2hex(...hsl2rgb(18, Math.min(16, s * 0.75), l))
}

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

const HEX_RE = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g
const TRIP_RE = /(rgba?\(\s*|--th-[a-z0-9-]*-rgb:\s*)(\d{1,3})(\s*,\s*)(\d{1,3})(\s*,\s*)(\d{1,3})/g

const table = new Map()
let hits = 0, touched = 0

for (const f of files) {
	let src = fs.readFileSync(f, 'utf8')
	const orig = src

	src = src.replace(HEX_RE, (m) => {
		const to = map(m)
		if (!to) return m
		hits++
		const k = m.toUpperCase() + ' → ' + to
		table.set(k, (table.get(k) || 0) + 1)
		return to
	})

	src = src.replace(TRIP_RE, (m, pre, r, s1, g, s2, b) => {
		const to = map(rgb2hex(Number(r), Number(g), Number(b)))
		if (!to) return m
		hits++
		return pre + hex2rgb(to).join(', ')
	})

	if (src !== orig) {
		touched++
		fs.writeFileSync(f, src, 'utf8')
	}
}

console.log('补充替换:', hits, '处 | 改动文件:', touched)
;[...table.entries()].sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('  ' + k + '  ×' + v))
