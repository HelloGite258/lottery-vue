import { loginUser, registerUser } from '@/api/auth.js'
import { saveAuthSession } from '@/utils/auth-storage.js'
import { markFirstDepositPopupAfterAuth } from '@/utils/first-deposit-popup.js'
import { clearInviteRegistrationParams } from '@/utils/invite-referral.js'
import { saveAuthCredentials } from '@/utils/saved-auth-credentials.js'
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
 * 注册时填的手机号后端不回包（/user/userPersonData 也不返回 mobile），
 * 个人资料页要只读展示它，所以在注册成功时并进本地会话。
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
