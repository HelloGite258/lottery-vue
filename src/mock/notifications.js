/** PC / 消息通知 mock 数据（接口就绪后替换） */

export const NOTIFICATION_TYPES = ['system', 'notice']

function hoursAgo(h) {
	return Date.now() - h * 60 * 60 * 1000
}

function daysAgo(d) {
	return Date.now() - d * 24 * 60 * 60 * 1000
}

export function getMockNotifications(locale = 'zh-CN') {
	const zh = locale === 'zh-CN' || locale.startsWith('zh')
	const es = locale === 'es-MX' || locale.startsWith('es')

	if (es) {
		return [
			{
				id: 'n-001',
				type: 'notice',
				title: '¡Felicidades! Ganaste en TRIS Mediodía',
				body: 'Tu boleto #2847193 acertó Directa 3. El premio de $1,250.00 MXN se acreditó a tu saldo.',
				time: hoursAgo(2),
				actionLabel: 'Ver boleto',
				actionTab: 'records',
				actionSection: 'bet-records'
			},
			{
				id: 'n-002',
				type: 'notice',
				title: 'Resultado TRIS Vespertino publicado',
				body: 'Sorteo #20250622003 — números ganadores: 4 · 7 · 2 · 9 · 1. Revisa si alguno de tus boletos coincide.',
				time: hoursAgo(5),
				actionLabel: 'Ver resultados',
				actionTab: 'results'
			},
			{
				id: 'n-003',
				type: 'notice',
				title: 'Recarga exitosa',
				body: 'Se acreditó $500.00 MXN a tu cuenta. Saldo disponible: $2,340.50 MXN.',
				time: hoursAgo(8),
				actionLabel: 'Ver movimientos',
				actionTab: 'records',
				actionSection: 'order-history'
			},
			{
				id: 'n-004',
				type: 'notice',
				title: 'Bono de bienvenida disponible',
				body: 'Completa tu primer depósito y recibe hasta $100 MXN en bonificación. Válido hasta el 30 de junio.',
				time: daysAgo(1),
				actionLabel: 'Ver promociones',
				actionTab: 'promotions'
			},
			{
				id: 'n-005',
				type: 'system',
				title: 'Mantenimiento programado',
				body: 'El 24 de junio de 02:00 a 04:00 (hora CDMX) realizaremos mantenimiento. Algunos servicios pueden no estar disponibles.',
				time: daysAgo(2)
			},
			{
				id: 'n-006',
				type: 'notice',
				title: 'Recordatorio: cierre de apuestas',
				body: 'TRIS Nocturno cierra en 15 minutos. Asegúrate de confirmar tus números antes del corte.',
				time: daysAgo(3)
			},
			{
				id: 'n-007',
				type: 'notice',
				title: 'Inicio de sesión desde nuevo dispositivo',
				body: 'Detectamos un acceso desde Windows · Chrome · Ciudad de México. Si no fuiste tú, cambia tu contraseña de inmediato.',
				time: daysAgo(5),
				actionLabel: 'Seguridad',
				actionTab: 'account',
				actionSection: 'security'
			}
		]
	}

	if (!zh) {
		return [
			{
				id: 'n-001',
				type: 'notice',
				title: 'Congratulations! You won on TRIS Midday',
				body: 'Ticket #2847193 matched Directa 3. Prize $1,250.00 MXN has been credited to your balance.',
				time: hoursAgo(2),
				actionLabel: 'View ticket',
				actionTab: 'records',
				actionSection: 'bet-records'
			},
			{
				id: 'n-002',
				type: 'notice',
				title: 'TRIS Evening draw results published',
				body: 'Draw #20250622003 — winning numbers: 4 · 7 · 2 · 9 · 1. Check if any of your tickets matched.',
				time: hoursAgo(5),
				actionLabel: 'View results',
				actionTab: 'results'
			},
			{
				id: 'n-003',
				type: 'notice',
				title: 'Deposit successful',
				body: '$500.00 MXN has been credited. Available balance: $2,340.50 MXN.',
				time: hoursAgo(8),
				actionLabel: 'View transactions',
				actionTab: 'records',
				actionSection: 'order-history'
			},
			{
				id: 'n-004',
				type: 'notice',
				title: 'Welcome bonus available',
				body: 'Complete your first deposit and get up to $100 MXN bonus. Valid until June 30.',
				time: daysAgo(1),
				actionLabel: 'View promotions',
				actionTab: 'promotions'
			},
			{
				id: 'n-005',
				type: 'system',
				title: 'Scheduled maintenance',
				body: 'On June 24 from 02:00 to 04:00 (CDMX) we will perform maintenance. Some services may be unavailable.',
				time: daysAgo(2)
			},
			{
				id: 'n-006',
				type: 'notice',
				title: 'Reminder: betting closes soon',
				body: 'TRIS Night closes in 15 minutes. Confirm your numbers before the cutoff.',
				time: daysAgo(3)
			},
			{
				id: 'n-007',
				type: 'notice',
				title: 'Login from new device',
				body: 'We detected access from Windows · Chrome · Mexico City. If this was not you, change your password immediately.',
				time: daysAgo(5),
				actionLabel: 'Security',
				actionTab: 'account',
				actionSection: 'security'
			}
		]
	}

	return [
		{
			id: 'n-001',
			type: 'notice',
			title: '恭喜中奖！TRIS 午间场',
			body: '您的票据 #2847193 命中直选三，奖金 $1,250.00 MXN 已入账至账户余额。',
			time: hoursAgo(2),
			actionLabel: '查看投注',
			actionTab: 'records',
			actionSection: 'bet-records'
		},
		{
			id: 'n-002',
			type: 'notice',
			title: 'TRIS 晚间场开奖结果已公布',
			body: '期号 #20250622003 — 开奖号码：4 · 7 · 2 · 9 · 1。请查看您的票据是否中奖。',
			time: hoursAgo(5),
			actionLabel: '查看开奖',
			actionTab: 'results'
		},
		{
			id: 'n-003',
			type: 'notice',
			title: '充值成功',
			body: '账户已到账 $500.00 MXN，当前可用余额：$2,340.50 MXN。',
			time: hoursAgo(8),
			actionLabel: '查看交易',
			actionTab: 'records',
			actionSection: 'order-history'
		},
		{
			id: 'n-004',
			type: 'notice',
			title: '新用户礼金已到账',
			body: '完成首充即可领取最高 $100 MXN 奖励，活动有效期至 6 月 30 日。',
			time: daysAgo(1),
			actionLabel: '查看活动',
			actionTab: 'promotions'
		},
		{
			id: 'n-005',
			type: 'system',
			title: '系统维护通知',
			body: '6 月 24 日 02:00–04:00（墨西哥城时间）将进行系统维护，期间部分功能可能暂时不可用。',
			time: daysAgo(2)
		},
		{
			id: 'n-006',
			type: 'notice',
			title: '投注截止提醒',
			body: 'TRIS 夜间场将在 15 分钟后截止投注，请尽快确认您的号码。',
			time: daysAgo(3)
		},
		{
			id: 'n-007',
			type: 'notice',
			title: '新设备登录提醒',
			body: '检测到来自 Windows · Chrome · 墨西哥城 的登录。如非本人操作，请立即修改密码。',
			time: daysAgo(5),
			actionLabel: '账户安全',
			actionTab: 'account',
			actionSection: 'security'
		}
	]
}

const STORAGE_READ_KEY = 'pc_notify_read_ids'

export function loadReadIds() {
	try {
		const raw = uni.getStorageSync(STORAGE_READ_KEY)
		return Array.isArray(raw) ? raw : []
	} catch (error) {
		return []
	}
}

export function saveReadIds(ids) {
	try {
		uni.setStorageSync(STORAGE_READ_KEY, ids)
	} catch (error) {}
}
