const SAVED_AUTH_CREDS_KEY = 'auth_saved_creds'

function readStoredRecord() {
	try {
		const raw = uni.getStorageSync(SAVED_AUTH_CREDS_KEY)
		if (!raw) return null
		const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
		if (!parsed || typeof parsed !== 'object') return null
		return parsed
	} catch (error) {
		return null
	}
}

function accountFromRecord(record) {
	if (!record) return ''
	return String(record.phone || record.account || '').trim()
}

function writeAccount(phone) {
	const loginAccount = String(phone || '').trim()
	if (!loginAccount) {
		removeAuthCredentials()
		return null
	}
	const next = { phone: loginAccount }
	try {
		uni.setStorageSync(SAVED_AUTH_CREDS_KEY, JSON.stringify(next))
	} catch (error) {}
	return next
}

// 旧版本的 auth_saved_creds 同时存了账号和明文密码。
// 启动、读取和退出时：只要记录里还有密码，就删除整条，不保留这份旧数据。
// 之后「记住账号」只会重新写入 { phone }。
export function purgeStoredPassword() {
	const record = readStoredRecord()
	if (!record) return null
	if (Object.prototype.hasOwnProperty.call(record, 'password') || !accountFromRecord(record)) {
		removeAuthCredentials()
		return null
	}
	if (record.account || Object.keys(record).some((key) => key !== 'phone')) {
		return writeAccount(accountFromRecord(record))
	}
	return { phone: accountFromRecord(record) }
}

export function saveAuthCredentials({ account, phone } = {}) {
	return writeAccount(account || phone)
}

export function removeAuthCredentials() {
	try {
		uni.removeStorageSync(SAVED_AUTH_CREDS_KEY)
	} catch (error) {}
}

export function readAuthCredentials() {
	return purgeStoredPassword()
}

// ── 最近一次登录用过的账号 ──
// 只用于界面展示（头像旁显示 user_name 前 6 位）。后台 user/gameUser 回包不一定带
// user_name/mobile，缺字段时靠这份记录兜底，避免显示成 --。
const LAST_ACCOUNT_KEY = 'auth_last_account'

export function saveLastAccount(account) {
	const text = String(account || '').trim()
	if (!text) return
	try {
		uni.setStorageSync(LAST_ACCOUNT_KEY, text)
	} catch (error) {}
}

export function readLastAccount() {
	try {
		return String(uni.getStorageSync(LAST_ACCOUNT_KEY) || '').trim()
	} catch (error) {
		return ''
	}
}
