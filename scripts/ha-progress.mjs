import fs from 'node:fs'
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

// 判断「值与英文相同」是否属于天然相同（品牌名 / 单字母徽标 / 纯符号数字），
// 这类条目豪萨语本来就照抄英文，不该算进待译。
// 纯数字 / 符号 / 货币 / emoji，无字母，无需翻译
const PURE_SYMBOL = /^[\d\s.,:;%+\-*/=()[\]{}<>|\\@#$^&~`!?"'₦$€£¥₱₲₵₹\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]*$/u
// 1-4 位短徽标：O / MP / S2 / 10K / HRS
const SHORT_BADGE = /^[A-Z0-9]{1,4}$/

// 已知品牌 / 游戏名 / 专有名词白名单（豪萨语照抄，不译）
const KEEP_AS_IS = new Set([
	'TRIS', '3D', 'VIP', 'ID', 'BONUS', 'CHISPAZO',
	'Dragon Tiger', 'Baccarat', 'Roulette', 'Blackjack', 'Poker', 'Keno', 'Bingo',
	'SUPER 3', 'SUPER 4', 'SUPER 5', 'GRAN 3', 'GRAN 6',
	'DIRECTA 2', 'DIRECTA 3', 'DIRECTA 4', 'DIRECTA 5', 'RAPIDO', 'MP',
	'Nigeria', 'Naira', 'NGN', 'USDT', 'BTC', 'ETH', 'TRC20', 'ERC20', 'BEP20',
	'PWA', 'APK', 'iOS', 'Android', 'SMS', 'OTP', 'KYC', 'PIN',
	'WhatsApp', 'Telegram', 'Facebook', 'Instagram', 'Twitter', 'TikTok', 'YouTube',
	'Google', 'Apple', 'Chrome', 'Safari', 'Microsoft',
	'Mastercard', 'Visa', 'Verve', 'Paystack', 'Flutterwave', 'Opay', 'PalmPay',
	'Bank', 'GTBank', 'Zenith', 'Access', 'UBA', 'First Bank', 'Kuda', 'Moniepoint',
	// 技术术语借词，豪萨语中同样直接使用
	'Matrix', 'Jackpot', 'PIN', 'Online', 'WhatsApp', 'Telegram'
])

// 技术标识符：这些键的值用于 CSS 类名 / 图标名 / 状态枚举 / 布尔开关，
// 翻译会破坏功能，必须原样保留。
const TECH_KEY = /(^|\.)(tone|icon|key|wide|status|type|variant|color|size|theme|mode|platform|device|os|browser|channel|scene|level|state|action|dir|align|position|pos|slot|tag|flag|enabled|disabled|active|open|visible|hidden|checked|selected|expanded|collapsed)$/

const isNaturalSame = (v, key = '') => {
	if (typeof v !== 'string') return true
	const s = v.trim()
	if (!s) return true
	if (TECH_KEY.test(key)) return true
	if (KEEP_AS_IS.has(s)) return true
	if (PURE_SYMBOL.test(s)) return true
	if (SHORT_BADGE.test(s)) return true
	// 去掉 {param} 占位符后，若剩余文本不含「2 个以上连续小写字母」的单词，
	// 说明只是占位符 + 符号/缩写（如 "{odd}x"、"12% APR"、"VIP Lv.{level}"），无需翻译。
	const stripped = s.replace(/\{[a-zA-Z0-9_]+\}/g, '')
	return !/[a-z]{2,}/.test(stripped)
}

const stat = {}
const byDomain = {}
const sameList = []
for (const k of Object.keys(fe)) {
	const domain = k.split('.')[0]
	stat[domain] = stat[domain] || { total: 0, pending: 0, same: 0 }
	stat[domain].total++
	if (fh[k] === fe[k]) {
		if (isNaturalSame(fe[k], k)) {
			stat[domain].same++
			sameList.push({ key: k, en: fe[k] })
		} else {
			stat[domain].pending++
			;(byDomain[domain] ||= []).push({ key: k, en: fe[k] })
		}
	}
}

const arr = Object.entries(stat).sort((a, b) => b[1].pending - a[1].pending)
console.log('域: 待译/天然相同/总数')
arr.forEach(([k, v]) =>
	console.log('  ' + k.padEnd(26) + String(v.pending).padStart(4) + ' /' + String(v.same).padStart(4) + ' /' + String(v.total).padStart(5))
)
const totalPending = arr.reduce((a, b) => a + b[1].pending, 0)
const totalSame = arr.reduce((a, b) => a + b[1].same, 0)
console.log('\n真待译', totalPending, '| 天然相同(照抄英文)', totalSame, '| 总键数', Object.keys(fe).length)

fs.writeFileSync('.workbuddy/tmp-ha/pending-by-domain.json', JSON.stringify(byDomain, null, 1))
fs.writeFileSync('.workbuddy/tmp-ha/same-as-is.json', JSON.stringify(sameList, null, 1))
console.log('已导出 pending-by-domain.json / same-as-is.json')
