const fs = require('fs')
const path = require('path')
const root = process.argv[2]
const { parse } = require(path.join(root, 'node_modules', '@vue', 'compiler-sfc'))
const file = path.join(root, 'src', 'pages', 'slot-games', 'index.vue')
const src = fs.readFileSync(file, 'utf8')
const { descriptor } = parse(src, { filename: file })
const lines = descriptor.script.content.split('\n')
console.log('script 行数:', lines.length)
console.log('--- 145..165 ---')
for (let i = 144; i < Math.min(166, lines.length); i += 1) {
  console.log(String(i + 1).padStart(4) + ' | ' + lines[i])
}
