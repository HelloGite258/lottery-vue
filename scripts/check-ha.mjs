import ha from '../src/i18n/locales/ha-NG.js'
import en from '../src/i18n/locales/en-US.js'

const flat = (o, p = '', out = {}) => {
	for (const [k, v] of Object.entries(o)) {
		const key = p ? p + '.' + k : k
		if (v && typeof v === 'object') flat(v, key, out)
		else out[key] = v
	}
	return out
}
const fh = flat(ha), fe = flat(en)
const miss = Object.keys(fe).filter(k => !(k in fh))
const extra = Object.keys(fh).filter(k => !(k in fe))
const translated = Object.keys(fe).filter(k => fh[k] !== fe[k])
const same = Object.keys(fe).filter(k => fh[k] === fe[k])

console.log('en 叶子键', Object.keys(fe).length, '| ha 叶子键', Object.keys(fh).length)
console.log('ha 缺键', miss.length, miss.slice(0, 8))
console.log('ha 多键', extra.length, extra.slice(0, 8))
console.log('已译（与 en 不同）', translated.length)
console.log('未译（与 en 相同）', same.length)
console.log('\n已译样本:')
translated.slice(0, 15).forEach(k => console.log(`  ${k}: ${fe[k]}  →  ${fh[k]}`))
