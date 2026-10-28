import { replaceBrandName } from '@/utils/site-brand.js'
const zhLegalContent = {
	terms: [
		{
			title: '一、服务协议概述',
			body: '欢迎使用 TuLotero 彩票平台。本服务条款是您与平台之间关于使用在线投注平台、开奖记录、账户与资金服务的协议。注册或使用本平台，即表示您已阅读、理解并同意本条款。'
		},
		{
			title: '二、用户资格与年龄限制',
			body: '您必须年满 18 周岁，并具备完全民事行为能力。若您所在地区法律禁止参与相关彩票或博彩活动，请勿使用本平台服务。平台有权要求您提供身份与年龄证明。'
		},
		{
			title: '三、账户注册与安全',
			body: '每位用户仅可注册并使用一个账户。您应妥善保管账号、密码及支付凭证，账户下产生的投注、充值、提现等操作均视为账户持有人本人行为。'
		},
		{
			title: '四、投注规则与开奖结果',
			body: '所有投注必须在销售截止时间前完成，逾期投注无效。开奖结果以官方开奖数据及平台公布结果为准。不同玩法的中奖条件、赔率和限额以玩法规则及投注配置为准。'
		},
		{
			title: '五、资金充值、派彩与提现',
			body: '用户应通过平台认可的方式进行充值。中奖金额将在开奖结算后计入账户余额。提现可能需要完成身份验证，并受平台风控、打码或合规要求限制。'
		},
		{
			title: '六、禁止行为',
			body: '禁止使用虚假身份、冒用他人资料、洗钱、欺诈、恶意刷单、利用系统漏洞或任何干扰平台正常运行的行为。平台发现异常时，有权暂停服务、冻结资金或关闭账户。'
		},
		{
			title: '七、风险提示',
			body: '彩票及博彩活动具有随机性和风险。请理性参与，量力而行。平台不承诺任何收益，也不对因用户过度投注造成的损失承担责任。'
		},
		{
			title: '八、知识产权',
			body: '平台页面、标识、文案、规则说明、交互设计及相关内容受知识产权法律保护。未经授权，不得复制、传播、改编或用于商业用途。'
		},
		{
			title: '九、条款变更',
			body: '平台可根据法律法规、业务调整或风控需要更新本条款。更新后的条款将在平台内展示，您继续使用服务即视为接受更新内容。'
		},
		{
			title: '十、适用法律与争议处理',
			body: '本条款适用平台运营所在地及相关业务适用法律。因本条款或平台服务产生的争议，双方应优先友好协商解决。'
		}
	],
	privacy: [
		{
			title: '一、我们收集的信息',
			body: '我们可能收集您的手机号、用户名、登录信息、身份验证资料、充值提现记录、投注记录、设备信息、IP 地址及页面使用行为等必要信息。'
		},
		{
			title: '二、信息使用目的',
			body: '我们使用相关信息用于账户注册与登录、身份验证、投注与结算、充值提现处理、客服支持、风险控制、合规审查以及产品体验优化。'
		},
		{
			title: '三、信息共享与披露',
			body: '我们不会出售您的个人信息。仅在法律法规要求、监管要求、支付处理、身份验证、技术服务或保障平台安全所必需的范围内共享信息。'
		},
		{
			title: '四、数据安全保护',
			body: '我们采用加密传输、访问控制、日志审计等措施保护您的信息安全。但互联网环境并非绝对安全，请您也妥善保管账户和密码。'
		},
		{
			title: '五、Cookie 与本地缓存',
			body: '平台可能使用 Cookie 或本地缓存保存登录状态、语言偏好、邀请来源及页面设置，以提供更稳定和个性化的服务体验。'
		},
		{
			title: '六、未成年人保护',
			body: '本平台禁止 18 周岁以下用户注册或使用。如发现未成年人信息，我们将尽快采取删除信息、限制或关闭账户等措施。'
		},
		{
			title: '七、您的权利',
			body: '您可以通过客服渠道申请查询、更正、删除个人信息，或对信息使用提出疑问。法律法规另有规定或业务留存要求的除外。'
		},
		{
			title: '八、信息保存期限',
			body: '我们仅在实现本政策所述目的、满足法律合规、风控审计及争议处理所需期限内保存您的信息。'
		},
		{
			title: '九、隐私政策更新',
			body: '我们可能根据法律法规或业务变化更新本政策。重大变更会通过平台公告或页面提示告知您。'
		},
		{
			title: '十、联系我们',
			body: '如您对隐私政策或个人信息处理有任何疑问，请通过平台客服与我们联系。'
		}
	]
}

const enLegalContent = {
	terms: [
		{ title: '1. Overview', body: 'Welcome to TuLotero. These Terms govern your use of our lottery platform. By registering or using our services, you agree to these Terms.' },
		{ title: '2. Eligibility', body: 'You must be at least 18 years old and legally permitted to participate in lottery games in your jurisdiction.' },
		{ title: '3. Account Security', body: 'One account per user. You are responsible for safeguarding your credentials and all activity under your account.' },
		{ title: '4. Game Rules', body: 'Games operate under applicable regulations. Official draw results are final. Bets must be placed before the deadline.' },
		{ title: '5. Funds', body: 'Deposits use approved payment methods. Winnings are credited after draws. Withdrawals may require identity verification.' },
		{ title: '6. Prohibited Conduct', body: 'Cheating, fraud, money laundering, identity misuse, and abuse of system vulnerabilities are strictly prohibited.' },
		{ title: '7. Risk Notice', body: 'Lottery games are random and risky. Please participate responsibly and within your means.' },
		{ title: '8. Intellectual Property', body: 'All platform content, marks, layouts, and rules are protected and may not be copied without permission.' },
		{ title: '9. Changes', body: 'We may update these Terms. Continued use after updates constitutes acceptance.' },
		{ title: '10. Governing Law', body: 'These Terms are governed by applicable law. Disputes should first be resolved through friendly negotiation.' }
	],
	privacy: [
		{ title: '1. Data We Collect', body: 'We may collect registration data, identity verification data, transactions, betting records, device information, IP address, and usage data.' },
		{ title: '2. How We Use Data', body: 'We use data to provide services, verify identity, process payments, settle bets, support customers, prevent fraud, and improve products.' },
		{ title: '3. Sharing', body: 'We do not sell personal data. We share data only when required by law or necessary for payment, verification, technical service, or security.' },
		{ title: '4. Security', body: 'We use encryption, access controls, and audits to protect your information. Please also keep your account credentials safe.' },
		{ title: '5. Cookies and Local Storage', body: 'We may use cookies or local storage to remember login state, language preference, referral source, and page settings.' },
		{ title: '6. Minors', body: 'Services are not available to users under 18. If minor data is discovered, we will take appropriate deletion or restriction measures.' },
		{ title: '7. Your Rights', body: 'You may request access, correction, or deletion of personal information through customer support, subject to legal and business retention requirements.' },
		{ title: '8. Retention', body: 'We keep information only as long as needed for service, compliance, risk control, audits, and dispute handling.' },
		{ title: '9. Updates', body: 'We may update this policy and will notify material changes through platform notices or page prompts.' },
		{ title: '10. Contact', body: 'If you have questions about privacy or data processing, please contact us through platform support.' }
	]
}

const esLegalContent = {
	terms: [
		{ title: '1. Resumen', body: 'Bienvenido a TuLotero. Estos Terminos regulan el uso de la plataforma de loteria. Al registrarte o usar el servicio, aceptas estas condiciones.' },
		{ title: '2. Elegibilidad', body: 'Debes tener al menos 18 anos y estar legalmente autorizado para participar en juegos de loteria en tu jurisdiccion.' },
		{ title: '3. Seguridad de cuenta', body: 'Solo se permite una cuenta por usuario. Eres responsable de proteger tus credenciales y de toda actividad realizada con tu cuenta.' },
		{ title: '4. Reglas del juego', body: 'Las apuestas deben completarse antes del cierre de venta. Los resultados oficiales y las reglas de cada modalidad prevalecen.' },
		{ title: '5. Fondos', body: 'Los depositos deben realizarse mediante metodos aprobados. Los premios se acreditan despues de la liquidacion y los retiros pueden requerir verificacion.' },
		{ title: '6. Conducta prohibida', body: 'Quedan prohibidos el fraude, lavado de dinero, suplantacion, abuso de vulnerabilidades y cualquier accion que afecte el funcionamiento normal.' },
		{ title: '7. Aviso de riesgo', body: 'Los juegos de loteria son aleatorios y conllevan riesgo. Participa de forma responsable y solo con importes que puedas asumir.' },
		{ title: '8. Propiedad intelectual', body: 'El contenido, marcas, diseno y reglas de la plataforma estan protegidos y no pueden copiarse sin autorizacion.' },
		{ title: '9. Cambios', body: 'Podemos actualizar estos Terminos. El uso continuo del servicio implica la aceptacion de la version actualizada.' },
		{ title: '10. Ley aplicable', body: 'Estos Terminos se rigen por la ley aplicable. Las disputas deberan resolverse primero mediante negociacion amistosa.' }
	],
	privacy: [
		{ title: '1. Datos que recopilamos', body: 'Podemos recopilar datos de registro, verificacion de identidad, transacciones, apuestas, dispositivo, IP y uso de la plataforma.' },
		{ title: '2. Uso de datos', body: 'Usamos los datos para prestar servicios, verificar identidad, procesar pagos, liquidar apuestas, atender soporte, prevenir fraude y mejorar el producto.' },
		{ title: '3. Compartir datos', body: 'No vendemos datos personales. Solo compartimos datos cuando la ley lo exige o cuando es necesario para pagos, verificacion, tecnologia o seguridad.' },
		{ title: '4. Seguridad', body: 'Usamos cifrado, control de acceso y auditorias para proteger tu informacion. Tambien debes proteger tus credenciales.' },
		{ title: '5. Cookies y almacenamiento local', body: 'Podemos usar cookies o almacenamiento local para recordar sesion, idioma, origen de invitacion y configuraciones de pagina.' },
		{ title: '6. Menores', body: 'El servicio no esta disponible para menores de 18 anos. Si detectamos datos de menores, tomaremos medidas de eliminacion o restriccion.' },
		{ title: '7. Tus derechos', body: 'Puedes solicitar acceso, correccion o eliminacion de datos personales mediante soporte, sujeto a requisitos legales y de conservacion.' },
		{ title: '8. Conservacion', body: 'Conservamos la informacion solo durante el tiempo necesario para servicio, cumplimiento, control de riesgo, auditoria y disputas.' },
		{ title: '9. Actualizaciones', body: 'Podemos actualizar esta politica y notificaremos cambios importantes mediante avisos en la plataforma.' },
		{ title: '10. Contacto', body: 'Si tienes preguntas sobre privacidad o tratamiento de datos, contactanos mediante soporte de la plataforma.' }
	]
}

const contentMap = {
	'zh-CN': zhLegalContent,
	'en-US': enLegalContent,
	'es-MX': esLegalContent
}

function replaceBrand(value, siteName) {
	return replaceBrandName(value, siteName)
}

function withSiteName(sections, siteName) {
	return sections.map((section) => ({
		...section,
		title: replaceBrand(section.title, siteName),
		body: replaceBrand(section.body, siteName)
	}))
}

export function getAuthLegalContent(locale, siteName) {
	const brandName = String(siteName || 'TuLotero')
	const document = contentMap[locale] || contentMap['es-MX']
	return {
		terms: withSiteName(document.terms, brandName),
		privacy: withSiteName(document.privacy, brandName)
	}
}
