import siteConfig from '@/config/site.js'

export function normalizeBannerImageUrl(value) {
	const url = String(value || '').trim()
	if (!url) return ''
	if (/^(https?:)?\/\//.test(url) || url.startsWith('/')) return url
	const baseUrl = String(siteConfig.imageBaseUrl || '').replace(/\/+$/, '')
	const path = url.replace(/^\/+/, '')
	return baseUrl ? `${baseUrl}/${path}` : `/${path}`
}

export function buildHeroBanners(gameBaseSet, fallbackBanners = []) {
	const configs = gameBaseSet && Array.isArray(gameBaseSet.bannerChartConfigs)
		? gameBaseSet.bannerChartConfigs
		: []
	const banners = configs
		.map((item, index) => {
			const imageUrl = normalizeBannerImageUrl(item && item.bannerImg)
			if (!imageUrl) return null
			return {
				id: `base-banner-${index}-${item.bannerImg || ''}`,
				imageUrl,
				linkUrl: String((item && item.bannerLink) || '').trim()
			}
		})
		.filter(Boolean)
	return banners.length ? banners : (fallbackBanners || [])
}
