import fs from 'node:fs'

const SRC = 'src/i18n/locales/en-US.js'
const OUT = 'src/i18n/locales/ha-NG.js'

const en2ha = JSON.parse(fs.readFileSync('.workbuddy/tmp-ha/en2ha.json', 'utf8'))
const errHa = JSON.parse(fs.readFileSync('.workbuddy/tmp-ha/err.json', 'utf8'))

let src = fs.readFileSync(SRC, 'utf8')

// 错误码：参考项目键是 '401'，本项目是 ERROR401
const errMap = {}
for (const [k, v] of Object.entries(errHa)) errMap['ERROR' + k] = v

let autoHit = 0, errHit = 0, pending = []

// 逐行处理叶子字符串：key: 'value'
// 只替换单行、值在同一行的条目，多行模板字符串保持原样
src = src.split('\n').map((line) => {
	const m = line.match(/^(\s*)([A-Za-z_][A-Za-z_0-9]*|'[^']+'|"[^"]+"):\s*'((?:\\.|[^'\\])*)'(,?)\s*$/)
	if (!m) return line
	const [, indent, key, rawVal, comma] = m
	const val = rawVal.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\')

	// 错误码段
	if (key.startsWith('ERROR') && errMap[key]) {
		errHit++
		return `${indent}${key}: '${errMap[key].replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'${comma}`
	}

	// 英文值精确匹配
	const hits = en2ha[val]
	if (hits && hits.length === 1) {
		const ha = hits[0].h
		// 含 {param} 占位符的跳过自动替换，避免占位符丢失
		if (!/\{[a-zA-Z_]+\}/.test(val) && !/\{[a-zA-Z_]+\}/.test(ha)) {
			autoHit++
			return `${indent}${key}: '${ha.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'${comma}`
		}
	}

	pending.push({ key, val })
	return line
}).join('\n')

src = src.replace(/^export default \{/, `/**
 * 豪萨语（Hausa）—— 尼日利亚北部主要语言
 * 译文来源：
 *   1. 参考项目 brazil-f-f 的 ha.ts / lang-ha-extra.ts / error-ha.ts（按英文译文中介对应）
 *   2. 其余由本项目英文文案翻译
 * 货币符号统一 ₦（尼日利亚奈拉）。
 */
export default {`)

fs.writeFileSync(OUT, src, 'utf8')

console.log(`自动套用: 通用词 ${autoHit} 条, 错误码 ${errHit} 条`)
console.log(`待翻译: ${pending.length} 条`)
fs.writeFileSync('.workbuddy/tmp-ha/pending.json', JSON.stringify(pending, null, 1))
console.log('待翻译样本:')
pending.slice(0, 25).forEach(p => console.log(`  ${p.key}: ${p.val}`))
