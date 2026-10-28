const contentMap = {
	'zh-CN': {
		title: '常见安全问题',
		desc: '账户、密码与资金安全说明',
		items: [
			{
				key: 'info-protection',
				question: '平台如何保护我的个人信息？',
				answerHtml: '平台会对账户资料、联系方式、实名信息等敏感数据进行必要的安全保护。请不要在非官方页面填写个人信息，也不要把验证码、身份证件照片或账户截图发送给陌生人。'
			},
			{
				key: 'pay-password',
				question: '为什么建议设置支付密码？',
				answerHtml: '支付密码用于资金相关操作的二次验证。即使登录密码泄露，未通过支付密码验证也更难完成提现、转账等敏感操作。'
			},
			{
				key: 'forgot-password',
				question: '忘记登录密码或支付密码怎么办？',
				answerHtml: '请优先使用已绑定的手机号或邮箱找回。找回后建议立即修改密码，并检查手机号、邮箱、实名信息是否仍为本人持有。'
			},
			{
				key: 'bind-phone-email',
				question: '绑定手机号和邮箱有什么作用？',
				answerHtml: '手机号和邮箱可用于登录验证、找回密码、接收账户变动提醒。建议至少绑定一种常用联系方式，并保持可正常接收验证码。'
			},
			{
				key: 'real-name',
				question: '实名认证会影响账户安全吗？',
				answerHtml: '实名认证有助于确认账户归属，降低被盗号后恶意修改资料的风险，也便于处理提现、风控核验等场景。'
			},
			{
				key: 'scam',
				question: '如何识别冒充客服的诈骗？',
				answerHtml: '平台客服不会索要登录密码、支付密码、短信验证码，也不会要求你向私人账户转账。遇到可疑链接、二维码或转账要求，请停止操作并联系官方客服核实。'
			},
			{
				key: 'device',
				question: '发现异常登录应该怎么处理？',
				answerHtml: '请立即修改登录密码和支付密码，确认绑定手机号、邮箱是否被篡改，并联系官方客服反馈异常情况。'
			}
		]
	},
	'en-US': {
		title: 'Security FAQ',
		desc: 'Account, password, and fund security tips',
		items: [
			{
				key: 'pay-password',
				question: 'Why should I set a payment password?',
				answerHtml: 'A payment password adds a second verification step for fund-related actions. It helps protect withdrawals and other sensitive operations even if your login password is exposed.'
			},
			{
				key: 'forgot-password',
				question: 'What should I do if I forget a password?',
				answerHtml: 'Use your bound phone or email to recover it first. After recovery, change your password and confirm that your phone, email, and identity details still belong to you.'
			},
			{
				key: 'bind-phone-email',
				question: 'Why bind my phone and email?',
				answerHtml: 'They help with login verification, password recovery, and important account notifications. Keep at least one frequently used contact method available.'
			},
			{
				key: 'real-name',
				question: 'Does identity verification improve security?',
				answerHtml: 'Yes. It helps confirm account ownership and supports withdrawal checks, risk review, and account recovery scenarios.'
			},
			{
				key: 'info-protection',
				question: 'How is my personal information protected?',
				answerHtml: 'Sensitive account details, contact information, and identity data are protected with necessary security measures. Do not enter personal information on unofficial pages or send verification codes, ID photos, or account screenshots to strangers.'
			},
			{
				key: 'scam',
				question: 'How can I spot fake support scams?',
				answerHtml: 'Support will never ask for your login password, payment password, SMS codes, or private transfers. Stop immediately if you receive suspicious links, QR codes, or payment requests.'
			},
			{
				key: 'device',
				question: 'What if I notice abnormal login activity?',
				answerHtml: 'Change your login and payment passwords immediately, check whether your phone or email was changed, and contact official support.'
			}
		]
	},
	'es-MX': {
		title: 'Preguntas de seguridad',
		desc: 'Consejos para cuenta, contrasenas y fondos',
		items: [
			{
				key: 'pay-password',
				question: 'Por que establecer una contrasena de pago?',
				answerHtml: 'La contrasena de pago agrega una segunda verificacion para operaciones de fondos y ayuda a proteger retiros y acciones sensibles.'
			},
			{
				key: 'forgot-password',
				question: 'Que hago si olvide una contrasena?',
				answerHtml: 'Usa tu telefono o correo vinculado para recuperarla. Despues cambia la contrasena y revisa que tus datos sigan siendo tuyos.'
			},
			{
				key: 'bind-phone-email',
				question: 'Para que vincular telefono y correo?',
				answerHtml: 'Sirven para verificar inicios de sesion, recuperar la cuenta y recibir avisos importantes. Mantén al menos un contacto disponible.'
			},
			{
				key: 'real-name',
				question: 'La verificacion de identidad mejora la seguridad?',
				answerHtml: 'Si. Ayuda a confirmar la propiedad de la cuenta y facilita revisiones de retiro, riesgo y recuperacion.'
			},
			{
				key: 'info-protection',
				question: 'Como se protege mi informacion personal?',
				answerHtml: 'Los datos sensibles de la cuenta, contacto e identidad se protegen con medidas de seguridad necesarias. No ingreses informacion personal en paginas no oficiales ni envies codigos, fotos de documentos o capturas de cuenta a desconocidos.'
			},
			{
				key: 'scam',
				question: 'Como identificar falsos mensajes de soporte?',
				answerHtml: 'Soporte nunca pedira tu contrasena, PIN de pago, codigos SMS ni transferencias privadas. Detente ante enlaces, QR o pagos sospechosos.'
			},
			{
				key: 'device',
				question: 'Que hago si veo un inicio de sesion anormal?',
				answerHtml: 'Cambia de inmediato tus contrasenas, revisa si tu telefono o correo fueron modificados y contacta al soporte oficial.'
			}
		]
	}
}

export function getSecurityFaqContent(locale) {
	return contentMap[locale] || contentMap['zh-CN']
}

export default getSecurityFaqContent
