import { readAuthCredentials, readLastAccount } from '@/utils/saved-auth-credentials.js'

/**
 * 头像旁展示的账号名：不显示昵称，统一显示 user_name（登录账号）前 6 位。
 *
 * user_name 就是注册/登录用的账号（本站即手机号），但接口回包的字段名不统一，
 * 有些环境只有 mobile/phone，所以按顺序兜底；号码形态的账号带空格、短横线或
 * +52 国家码时，先清理再去掉国家码，最后统一截前 6 位。都取不到返回空串，
 * 由调用方决定兜底文案。
 */
const ACCOUNT_KEYS = [
	'user_name',
	'userName',
	'username',
	'account',
	'loginName',
	'playerAccount',
	'userAccount',
	'mobile',
	'phone',
	'mobilePhone',
	'tel',
	'phoneNumber'
]

function normalizeAccount(raw) {
	let text = String(raw == null ? '' : raw).trim()
	if (!text) return ''
	// 去掉手机号常见的空格 / 短横线 / 括号与开头的 +
	text = text.replace(/[\s\-()]/g, '').replace(/^\+/, '')
	// 本地号 10 位；多出来的 52 / 521 是国家码，先剥掉再截取
	if (/^\d{10,}$/.test(text)) {
		if (text.indexOf('521') === 0 && text.length > 13) text = text.slice(3)
		else if (text.indexOf('52') === 0 && text.length > 10) text = text.slice(2)
	}
	return text
}

export function accountPrefix(userInfo, len = 6) {
	const info = userInfo && typeof userInfo === 'object' ? userInfo : {}
	for (let i = 0; i < ACCOUNT_KEYS.length; i += 1) {
		const name = normalizeAccount(info[ACCOUNT_KEYS[i]])
		if (name) return len > 0 ? name.slice(0, len) : name
	}
	return ''
}

/**
 * 完整账号名（不做前 6 位截断），供需要完整展示用户名的位置使用。
 * 取值与兜底顺序同 accountPrefix。
 */
export function accountFullName(userInfo) {
	const fromInfo = accountPrefix(userInfo, 0)
	if (fromInfo) return fromInfo
	const fromSaved = accountPrefix(readAuthCredentials(), 0)
	if (fromSaved) return fromSaved
	return accountPrefix({ user_name: readLastAccount() }, 0)
}

/**
 * 接口回包里没有账号字段时的兜底：先用「记住账号」本地存下的登录账号，
 * 再退到最近一次登录用过的账号。这样服务端少返回字段也不会退化成 --。
 */
export function accountLabel(userInfo, len = 6) {
	const fromInfo = accountPrefix(userInfo, len)
	if (fromInfo) return fromInfo
	const fromSaved = accountPrefix(readAuthCredentials(), len)
	if (fromSaved) return fromSaved
	return accountPrefix({ user_name: readLastAccount() }, len)
}
