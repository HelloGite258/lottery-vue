import fs from 'node:fs'

/**
 * 把 { key: 豪萨语译文 } 应用到 src/i18n/locales/ha-NG.js
 * key 用点号路径，如 "common.deposit" / "pc.home.quickBet.clear"
 * 用法：node scripts/apply-ha.mjs <翻译json文件> [更多文件...]
 */

const TARGET = 'src/i18n/locales/ha-NG.js'
const files = process.argv.slice(2)
if (!files.length) {
	console.error('用法: node scripts/apply-ha.mjs <翻译json> ...')
	process.exit(1)
}

let translations = {}
for (const f of files) {
	const data = JSON.parse(fs.readFileSync(f, 'utf8'))
	Object.assign(translations, data)
	console.log(`读取 ${f}: ${Object.keys(data).length} 条`)
}

let src = fs.readFileSync(TARGET, 'utf8')
const lines = src.split('\n')

// 建立「当前域路径」栈，遍历时跟踪嵌套层级
let pathStack = []
const arrIndex = []
const inArrObj = []
let applied = 0
const notFound = []

for (let i = 0; i < lines.length; i++) {
	const line = lines[i]
	if (line === null) continue // 已被跨行合并消费掉

	// 进入一个对象：  someKey: {
	const open = line.match(/^(\s*)([A-Za-z_][A-Za-z_0-9]*|'[^']+'|"[^"]+"):\s*\{\s*$/)
	if (open) {
		pathStack.push(open[2].replace(/^['"]|['"]$/g, ''))
		continue
	}
	// 进入一个数组：  someKey: [
	const openArr = line.match(/^(\s*)([A-Za-z_][A-Za-z_0-9]*|'[^']+'|"[^"]+"):\s*\[\s*$/)
	if (openArr) {
		pathStack.push(openArr[2].replace(/^['"]|['"]$/g, ''))
		arrIndex.push(0)
		continue
	}
	// 数组里的对象开始：  {   或   { title: '...', desc: '...' }
	const arrObjOpen = line.match(/^(\s*)\{\s*$/)
	if (arrObjOpen && arrIndex.length) {
		// 多行对象：推入当前数组下标作为路径段
		pathStack.push(String(arrIndex[arrIndex.length - 1]))
		arrIndex[arrIndex.length - 1] += 1
		inArrObj.push(true)
		continue
	}
	// 单行内联对象：  { title: '...', desc: '...' }
	const inlineObj = line.match(/^(\s*)\{(.+)\},?\s*$/)
	if (inlineObj && arrIndex.length) {
		const idx = arrIndex[arrIndex.length - 1]
		arrIndex[arrIndex.length - 1] = idx + 1
		const base = [...pathStack, String(idx)].join('.')
		let body = inlineObj[2]
		let changed = false
		body = body.replace(/([A-Za-z_][A-Za-z_0-9]*)\s*:\s*'((?:\\.|[^'\\])*)'/g, (m, k, _v) => {
			const fullKey = base + '.' + k
			const ha = translations[fullKey]
			if (ha === undefined) return m
			const normalized = ha.replace(/\r?\n/g, '\\n')
			const escaped = normalized.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
			const fixed = escaped.replace(/\\\\n/g, '\\n')
			applied++
			delete translations[fullKey]
			changed = true
			return `${k}: '${fixed}'`
		})
		if (changed) lines[i] = `${inlineObj[1]}{${body}}${/,\s*$/.test(line) ? ',' : ''}`
		continue
	}
	// 数组里的对象结束：  },
	if (/^\s*\},?\s*$/.test(line) && inArrObj.length && inArrObj[inArrObj.length - 1]) {
		pathStack.pop()
		inArrObj.pop()
		continue
	}
	// 离开对象
	if (/^\s*\},?\s*$/.test(line) && pathStack.length) {
		pathStack.pop()
		if (arrIndex.length) arrIndex.pop()
		continue
	}
	// 离开数组
	if (/^\s*\],?\s*$/.test(line) && pathStack.length) {
		pathStack.pop()
		arrIndex.pop()
		continue
	}

	// 数组元素（裸字符串）
	const arrItem = line.match(/^(\s*)'((?:\\.|[^'\\])*)'(,?)\s*$/)
	if (arrItem && arrIndex.length) {
		const idx = arrIndex[arrIndex.length - 1]
		arrIndex[arrIndex.length - 1] = idx + 1
		const fullKey = [...pathStack, String(idx)].join('.')
		const ha = translations[fullKey]
		if (ha === undefined) continue
		const normalized = ha.replace(/\r?\n/g, '\\n')
		const escaped = normalized.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
		const fixed = escaped.replace(/\\\\n/g, '\\n')
		lines[i] = `${arrItem[1]}'${fixed}'${arrItem[3]}`
		applied++
		delete translations[fullKey]
		continue
	}

	// 叶子字符串（单引号或双引号）
	const leaf = line.match(/^(\s*)([A-Za-z_][A-Za-z_0-9]*|'[^']+'|"[^"]+"):\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")(,?)\s*$/)
	// 值在下一行：  someKey:\n        'value',
	const leafNextLine = !leaf && line.match(/^(\s*)([A-Za-z_][A-Za-z_0-9]*|'[^']+'|"[^"]+"):\s*$/)
	if (leafNextLine) {
		const nxt = lines[i + 1]
		const valLine = nxt && nxt.match(/^(\s*)(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")(,?)\s*$/)
		if (valLine) {
			const [, indent, rawKey] = leafNextLine
			const keyName = rawKey.replace(/^['"]|['"]$/g, '')
			const fullKey = [...pathStack, keyName].join('.')
			const ha = translations[fullKey]
			if (ha !== undefined && typeof ha === 'string') {
				const normalized = ha.replace(/\r?\n/g, '\\n')
				const escaped = normalized.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
				const fixed = escaped.replace(/\\\\n/g, '\\n')
				lines[i] = `${indent}${rawKey}: '${fixed}'${valLine[3] || ','}`
				lines[i + 1] = null
				applied++
				delete translations[fullKey]
			}
		}
		continue
	}
	if (!leaf) continue
	const [, indent, rawKey, , , comma] = leaf
	const keyName = rawKey.replace(/^['"]|['"]$/g, '')
	const fullKey = [...pathStack, keyName].join('.')

	const ha = translations[fullKey]
	if (ha === undefined) continue

	if (typeof ha !== 'string') {
		console.warn(`跳过非字符串: ${fullKey}`)
		continue
	}

	// 译文里的字面换行必须转成 \n，否则会破坏 JS 字符串字面量
	const normalized = ha.replace(/\r?\n/g, '\\n')
	const escaped = normalized.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
	// 上面 replace('\\') 会把刚转好的 \n 变成 \\n，这里对 \n 还原
	const fixed = escaped.replace(/\\\\n/g, '\\n')
	lines[i] = `${indent}${rawKey}: '${fixed}'${comma}`
	applied++
	delete translations[fullKey]
}

notFound.push(...Object.keys(translations))

fs.writeFileSync(TARGET, lines.filter(l => l !== null).join('\n'), 'utf8')

console.log(`\n已应用 ${applied} 条`)
if (notFound.length) {
	console.log(`未匹配到键 ${notFound.length} 条:`)
	notFound.slice(0, 20).forEach(k => console.log('  ' + k))
}
