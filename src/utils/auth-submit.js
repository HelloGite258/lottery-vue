import { loginUser, registerUser } from '@/api/auth.js'
import { saveAuthSession } from '@/utils/auth-storage.js'
import { markFirstDepositPopupAfterAuth } from '@/utils/first-deposit-popup.js'
import { clearInviteRegistrationParams } from '@/utils/invite-referral.js'
import { saveAuthCredentials } from '@/utils/saved-auth-credentials.js'
import { tryShowRedPacketPopup } from '@/utils/red-packet-claim.js'
import { t } from '@/i18n/index.js'

function toastError(error, fallbackKey) {
	uni.showToast({
		title: error && error.message ? error.message : t(fallbackKey),
		icon: 'none'
	})
}

/**
 * 登录（auth-modal 就地弹层与 /auth 整页共用）。
 * 成功后写会话、标记首充弹窗并提示；失败已 toast，调用方只需吞掉 reject。
 */
export function submitAuthLogin(payload) {
	return loginUser(payload).then((result) => {
		saveAuthSession(result)
		markFirstDepositPopupAfterAuth()
		// 带着红包序列号落地的新用户，登录成功后弹红包（对齐 brazil-f-f LoginRegister.vue）
		tryShowRedPacketPopup()
		uni.showToast({
			title: t('auth.loginSuccess'),
			icon: 'success'
		})
		return result
	}).catch((error) => {
		toastError(error, 'auth.loginFailed')
		throw error
	})
}

/**
 * 注册接口的返回体里没有手机号（GET /user/userPersonData 才会返回 phone），
 * 个人资料页要只读展示它，所以注册成功时先把手机号并进本地会话做兜底，
 * 之后资料页会用 userPersonData 的 phone 覆盖。
 */
export function withRegisteredPhone(result, phone) {
	const mobile = String(phone || '').trim()
	if (!mobile || !result || typeof result !== 'object') return result
	return {
		...result,
		userInfo: {
			...(result.userInfo || {}),
			mobile
		}
	}
}

/**
 * 注册（同上）。成功后再补存账号密码，方便下次一键登录。
 */
export function submitAuthRegister(payload) {
	return registerUser(payload).then((result) => {
		clearInviteRegistrationParams()
		saveAuthCredentials({
			account: payload.user_name || payload.phone
		})
		saveAuthSession(withRegisteredPhone(result, payload.phone))
		markFirstDepositPopupAfterAuth()
		// 新用户注册完正是领邀请红包的时机（对齐 brazil-f-f Register.vue）
		tryShowRedPacketPopup()
		uni.showToast({
			title: t('auth.registerSuccess'),
			icon: 'success'
		})
		return result
	}).catch((error) => {
		toastError(error, 'auth.registerFailed')
		throw error
	})
}
