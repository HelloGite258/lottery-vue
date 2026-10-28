import { request } from './request.js'

/**
 * 修改登录密码
 */
export function changeLoginPassword(data) {
	return request({
		url: '/user/password/login',
		method: 'PUT',
		data: {
			oldPassword: data.oldPassword,
			newPassword: data.newPassword
		},
		loading: true
	})
}

/**
 * 修改支付密码。PUT /user/password/pay，原密码和新密码都不能空。
 */
export function changePayPassword(data) {
	return request({
		url: '/user/password/pay',
		method: 'PUT',
		data: {
			oldPassword: data.oldPassword,
			newPassword: data.newPassword
		},
		loading: true
	})
}

/**
 * 首次绑定支付密码
 */
export function bindPayPassword(takePassword) {
	return request({
		url: '/user/password/bind',
		method: 'POST',
		data: {
			take_password: takePassword
		},
		loading: true
	})
}
