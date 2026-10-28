/**
 * 全站社交/客服渠道的唯一定义。
 *
 * 手机首页的右下角竖排浮标和 PC 页脚的「加入社群」都从这里取，别再各自维护一份 ——
 * 之前两处分开写，加一个渠道要改两个文件，图标和字段名很容易对不上。
 *
 * 渲染与否完全由 gameBaseSet.base 里对应字段有没有值决定，没配的直接不出现。
 */

export const SOCIAL_CHANNELS = [
	{ key: 'whatsapp', icon: '/static/platform/whatsapp.svg', label: 'WhatsApp', fields: ['whatsapp_server'] },
	{ key: 'telegram', icon: '/static/platform/telegram.svg', label: 'Telegram', fields: ['telegram_server'] },
	{ key: 'facebook', icon: '/static/platform/facebook.svg', label: 'Facebook', fields: ['fb_server'] },
	// X 兼容两个字段名：后端目前只有 fb_server / ins_server，X 那个还没建，
	// 叫 x_server 或 twitter_server 都能认，省得上线时对不上
	{ key: 'x', icon: '/static/platform/x.svg', label: 'X (Twitter)', fields: ['x_server', 'twitter_server'] },
	// Instagram 图标本身是圆角方形，不做圆形裁切
	{ key: 'instagram', icon: '/static/platform/ins.svg', label: 'Instagram', fields: ['ins_server'], square: true },
	// TikTok 目前只有 jpg（黑底方图），圆形裁切后和其他圆标一致
	{ key: 'tiktok', icon: '/static/invite/tiktok.jpg', label: 'TikTok', fields: ['tk_server'] }
]

/**
 * 按 gameBaseSet.base 过滤出已配置的渠道，顺序同 SOCIAL_CHANNELS。
 * 返回项在原定义上多一个 url 字段。
 */
export function buildSocialChannels(base) {
	const settings = base && typeof base === 'object' ? base : {}
	return SOCIAL_CHANNELS.map((channel) => {
		// 同一个渠道允许多个候选字段名，取第一个有值的
		let url = ''
		for (let i = 0; i < channel.fields.length; i += 1) {
			const value = String(settings[channel.fields[i]] || '').trim()
			if (value) {
				url = value
				break
			}
		}
		return url ? { ...channel, url } : null
	}).filter(Boolean)
}

/**
 * 补全成可直接打开的链接。
 * whatsapp / telegram 允许后台只填手机号或 @用户名，其余渠道按完整链接处理。
 */
export function normalizeSocialUrl(key, raw) {
	const text = String(raw || '').trim()
	if (!text) return ''
	if (/^https?:\/\//i.test(text)) return text
	if (key === 'telegram') return `https://t.me/${text.replace(/^@/, '')}`
	if (key === 'tiktok' && !/[./]/.test(text)) return `https://www.tiktok.com/@${text.replace(/^@/, '')}`
	if (key === 'whatsapp') {
		const phone = text.replace(/\D/g, '')
		return phone ? `https://wa.me/${phone}` : text
	}
	return `https://${text.replace(/^\/+/, '')}`
}
