const LOCALE_FLAG_MAP = {
	'zh-CN': '/static/country/cn.png',
	'en-US': '/static/country/gb.png',
	'es-MX': '/static/country/mx.png'
}

export function getLocaleFlag(locale) {
	return LOCALE_FLAG_MAP[locale] || ''
}
