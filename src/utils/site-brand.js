// 历史文案（FAQ、服务条款、隐私政策等）里大量写死了原始品牌名 TuLotero，
// 这里统一按 config/site.js 的站点名替换，避免每次换站点都要改几十段长文本。
//
// 约定：
// - 大小写不敏感，邮箱 / 域名 / YouTube 账号里的 tulotero 一并替换；
// - 保留原有的大小写形态：全小写的匹配（多见于 URL、邮箱）替换成小写站点名，
//   其余按 config 里配置的写法，这样 info@tulotero.mx 不会变成 info@MiLoto.mx；
// - 替换后 URL / 邮箱大概率是不存在的地址，需要在文案里同步换成真实地址（由业务侧维护）。

const BRAND_PATTERN = /tulotero/gi

export function replaceBrandName(text, siteName) {
	const name = String(siteName || '').trim()
	if (!name) return String(text || '')
	return String(text || '').replace(BRAND_PATTERN, (match) => {
		return match === match.toLowerCase() ? name.toLowerCase() : name
	})
}
