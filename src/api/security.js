import { request } from './request.js'

/**
 * 修改登录密码
 * PUT /user/loginPassword（对齐 brazil-f-f 的 change_login_password）
 * 后端字段名反直觉：password = 旧登录密码，take_password = 新登录密码。
 */
export function changeLoginPassword(data) {
	return request({
		url: '/user/loginPassword',
		method: 'PUT',
		data: {
			password: data.oldPassword,
			take_password: data.newPassword
		},
		loading: true
	})
}

/**
 * 修改支付密码（已设置过才能调用）
 * PUT /user/paymentPassword（对齐 brazil-f-f 的 change_payment_password）
 * password = 旧支付密码，take_password = 新支付密码。
 */
export function changePayPassword(data) {
	return request({
		url: '/user/paymentPassword',
		method: 'PUT',
		data: {
			password: data.oldPassword,
			take_password: data.newPassword
		},
		loading: true
	})
}

/**
 * 首次设置支付密码
 * POST /user/userSet（对齐 brazil-f-f 的 post_user_set），只发 take_password。
 * 已设置过的账号再打这个接口后端会回 1034「安全密码已绑定」。
 */
export function bindPayPassword(takePassword) {
	return request({
		url: '/user/userSet',
		method: 'POST',
		data: {
			take_password: takePassword
		},
		loading: true
	})
}
