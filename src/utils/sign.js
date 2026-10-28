// 请求签名(防重放):生成 X-T/X-N/X-S 三个请求头,后端 SignatureInterceptor 校验
// 签名串: X-T \n X-N \n METHOD大写 \n PATH \n 排序query \n body的SHA-256
// X-S = HMAC-SHA256(secret, 签名串) 的 hex 小写
// 注意:签名串格式前后端定死,任何一侧改动都必须同步另一侧
// 零依赖纯 JS 实现,H5/App/小程序 通用

// ---------- SHA-256 ----------

const K = [
	0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
	0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
	0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
	0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
	0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
	0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
	0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
	0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]

function rotr(x, n) {
	return (x >>> n) | (x << (32 - n))
}

function utf8Bytes(str) {
	const bytes = []
	for (let i = 0; i < str.length; i++) {
		let code = str.codePointAt(i)
		if (code > 0xffff) i++
		if (code < 0x80) {
			bytes.push(code)
		} else if (code < 0x800) {
			bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63))
		} else if (code < 0x10000) {
			bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63))
		} else {
			bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63))
		}
	}
	return bytes
}

function sha256Bytes(bytes) {
	const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
	const len = bytes.length
	const data = bytes.slice()
	data.push(0x80)
	while (data.length % 64 !== 56) data.push(0)
	const bitLenHi = Math.floor(len / 0x20000000)
	const bitLenLo = (len << 3) >>> 0
	data.push((bitLenHi >>> 24) & 0xff, (bitLenHi >>> 16) & 0xff, (bitLenHi >>> 8) & 0xff, bitLenHi & 0xff)
	data.push((bitLenLo >>> 24) & 0xff, (bitLenLo >>> 16) & 0xff, (bitLenLo >>> 8) & 0xff, bitLenLo & 0xff)
	const w = new Array(64)
	for (let off = 0; off < data.length; off += 64) {
		for (let i = 0; i < 16; i++) {
			w[i] = (data[off + i * 4] << 24) | (data[off + i * 4 + 1] << 16) | (data[off + i * 4 + 2] << 8) | data[off + i * 4 + 3]
		}
		for (let i = 16; i < 64; i++) {
			const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
			const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
			w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
		}
		let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7]
		for (let i = 0; i < 64; i++) {
			const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
			const ch = (e & f) ^ (~e & g)
			const t1 = (h + S1 + ch + K[i] + w[i]) | 0
			const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
			const maj = (a & b) ^ (a & c) ^ (b & c)
			const t2 = (S0 + maj) | 0
			h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
		}
		H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0
		H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0
	}
	const out = []
	for (let i = 0; i < 8; i++) {
		out.push((H[i] >>> 24) & 0xff, (H[i] >>> 16) & 0xff, (H[i] >>> 8) & 0xff, H[i] & 0xff)
	}
	return out
}

function hex(bytes) {
	let s = ''
	for (let i = 0; i < bytes.length; i++) {
		s += (bytes[i] >>> 4).toString(16) + (bytes[i] & 0xf).toString(16)
	}
	return s
}

export function sha256Hex(str) {
	return hex(sha256Bytes(utf8Bytes(str)))
}

export function hmacSha256Hex(keyStr, msgStr) {
	let key = utf8Bytes(keyStr)
	if (key.length > 64) key = sha256Bytes(key)
	const ipad = new Array(64)
	const opad = new Array(64)
	for (let i = 0; i < 64; i++) {
		ipad[i] = (key[i] || 0) ^ 0x36
		opad[i] = (key[i] || 0) ^ 0x5c
	}
	const inner = sha256Bytes(ipad.concat(utf8Bytes(msgStr)))
	return hex(sha256Bytes(opad.concat(inner)))
}

// ---------- 签名组装 ----------

// 时钟偏差(服务器时间 - 本地时间):设备时间不准的用户签出的 X-T 会超出后端 ±5 分钟窗口,
// 收到 1101 时 request.js 用响应头 X-ST 调 syncServerTime 校准,之后所有请求都用校准后的时间
let clockOffsetMs = 0

export function syncServerTime(serverMillis) {
	const ms = Number(serverMillis)
	if (isFinite(ms) && ms > 0) {
		clockOffsetMs = ms - Date.now()
	}
}

function signTime() {
	return String(Date.now() + clockOffsetMs)
}

function randomNonce() {
	if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
		const buf = new Uint8Array(16)
		crypto.getRandomValues(buf)
		return hex(Array.prototype.slice.call(buf))
	}
	let s = ''
	for (let i = 0; i < 32; i++) {
		s += '0123456789abcdef'[Math.floor(Math.random() * 16)]
	}
	return s
}

// 与后端 URLDecoder.decode 对齐:'+' 按空格解;解码失败返回原串
function tryDecode(s) {
	try {
		return decodeURIComponent(String(s).replace(/\+/g, '%20'))
	} catch (e) {
		return String(s)
	}
}

/**
 * 生成签名头,并接管 query/body 的序列化——签名和实际发送的必须是同一串字节:
 * - GET:data 在这里编码合入 url,uni.request 不再二次序列化
 * - 非 GET:data 在这里 stringify 成字符串发送,与参与签名的串逐字节一致
 *
 * @param {{ url: string, method: string, data: any, secret: string }} options
 *   url 为应用内路径(不含 baseApiUrl,后端 context-path 由后端剥除,两侧天然对齐)
 * @returns {{ url: string, data: any, headers: Object }} 处理后的 url/data 与签名头
 */
export function buildSignedRequest({ url, method, data, secret }) {
	const m = String(method || 'GET').toUpperCase()
	const rawUrl = String(url || '')
	const qIndex = rawUrl.indexOf('?')
	const path = '/' + (qIndex >= 0 ? rawUrl.slice(0, qIndex) : rawUrl).replace(/^\/+/, '')

	// 收集参与签名的 query 参数(解码后原值):url 自带的在前,GET 的 data 在后
	const params = []
	if (qIndex >= 0) {
		const pairs = rawUrl.slice(qIndex + 1).split('&')
		for (let i = 0; i < pairs.length; i++) {
			if (!pairs[i]) continue
			const eq = pairs[i].indexOf('=')
			const k = eq >= 0 ? pairs[i].slice(0, eq) : pairs[i]
			const v = eq >= 0 ? pairs[i].slice(eq + 1) : ''
			params.push([tryDecode(k), tryDecode(v)])
		}
	}

	let sendUrl = rawUrl
	let sendData = data
	let bodyStr = ''
	if (m === 'GET') {
		const extra = []
		const obj = data || {}
		Object.keys(obj).forEach((k) => {
			const v = obj[k]
			if (v === null || v === undefined) return
			params.push([k, String(v)])
			extra.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)))
		})
		if (extra.length) {
			sendUrl = rawUrl + (qIndex >= 0 ? '&' : '?') + extra.join('&')
		}
		sendData = {}
	} else {
		bodyStr = typeof data === 'string' ? data : JSON.stringify(data == null ? {} : data)
		sendData = bodyStr
	}

	if (!secret) {
		// 未配置密钥时不签名(如生产尚未启用),请求原样发出
		return { url: sendUrl, data: sendData, headers: {} }
	}

	// 排序规则与后端 TreeMap 一致:按 key 码元升序,同名 key 保持出现顺序(sort 是稳定排序)
	params.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
	const sortedQuery = params.map((p) => p[0] + '=' + p[1]).join('&')

	const t = signTime()
	const n = randomNonce()
	const canonical = t + '\n' + n + '\n' + m + '\n' + path
		+ '\n' + sortedQuery
		+ '\n' + (bodyStr ? sha256Hex(bodyStr) : '')
	return {
		url: sendUrl,
		data: sendData,
		headers: { 'X-T': t, 'X-N': n, 'X-S': hmacSha256Hex(secret, canonical) }
	}
}
