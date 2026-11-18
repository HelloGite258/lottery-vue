import { request } from './request.js'
import { t } from '@/i18n/index.js'
import { buildAdAttributionPayload } from '@/utils/ad-attribution.js'
import { getInviteRegistrationParams } from '@/utils/invite-referral.js'
import { saveLastAccount } from '@/utils/saved-auth-credentials.js'

const REGISTER_URL = '/user/login/regis'
const LOGIN_URL = '/user/login/login'
const LOGIN_BY_TOKEN_URL = '/user/login/loginByToken'
const LOGOUT_URL = '/user/loginOut'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject({
			message: result.message || t('serviceError.REQUEST_FAILED'),
			result
		})
	}

	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}

	return result
}

function normalizeExistsResult(result) {
	if (typeof result === 'boolean') return result
	if (typeof result === 'number') return result === 1
	if (result && typeof result === 'object') {
		if (typeof result.exists === 'boolean') return result.exists
		if (typeof result.data === 'boolean') return result.data
		if (typeof result.data === 'number') return result.data === 1
		if (result.data && typeof result.data.exists === 'boolean') return result.data.exists
	}
	return false
}

export function registerUser(payload) {
	const inviteParams = getInviteRegistrationParams()
	return request({
		url: REGISTER_URL,
		method: 'POST',
		data: {
			phone: payload.phone,
			user_name: payload.user_name,
			nickname: payload.nickname,
			password: payload.password,
			password2: payload.password2,
			father1: payload.inviteCode || inviteParams.father1 || '',
			inviteCode: inviteParams.inviteCode || '',
			workerId: inviteParams.workerId || null,
			promoCode: inviteParams.promoCode || '',
			adAttribution: buildAdAttributionPayload()
		},
		loading: true
	}).then(unwrapProResult)
}

export function loginUser(payload) {
	return request({
		url: LOGIN_URL,
		method: 'POST',
		data: {
			user_name: payload.user_name,
			password: payload.password
		},
		loading: true
	}).then(unwrapProResult).then((result) => {
		// 记下登录账号：头像旁要显示 user_name 前 6 位，后台回包缺字段时用它兜底
		try {
			saveLastAccount(payload.user_name || payload.phone)
		} catch (error) {}
		return result
	})
}

export function loginByToken(token) {
	return request({
		url: LOGIN_BY_TOKEN_URL,
		method: 'GET',
		data: {
			token
		},
		loading: true
	}).then(unwrapProResult)
}

export function validAccount(playerAccount) {
	return request({
		url: '/user/validAccount',
		method: 'GET',
		data: {
			playerAccount
		}
	}).then((result) => !normalizeExistsResult(result))
}

export function validMobile(mobile) {
	return request({
		url: '/user/validMobile',
		method: 'GET',
		data: {
			mobile
		}
	}).then((result) => !normalizeExistsResult(result))
}

export function logoutUser() {
	return request({
		url: LOGOUT_URL,
		method: 'GET'
	}).then(unwrapProResult)
}

export function getUserInfo() {
	return request({
		url: '/user/gameUser',
		method: 'GET'
	}).then(unwrapProResult)
}
