export const AD_ATTRIBUTION_KEY = 'ad_attribution'

const TRACKING_FIELDS = [
	'utm_source',
	'utm_medium',
	'utm_campaign',
	'utm_content',
	'utm_term',
	'utm_id',
	'source',
	'channel',
	'fbclid',
	'ad_account_id',
	'igshid',
	'igsh',
	'ig_mid',
	'ig_rid',
	'campaign_id',
	'adset_id',
	'ad_id',
	'placement',
	'site_source_name'
]

function normalizeValue(value) {
	return String(value || '').trim().slice(0, 512)
}

function payloadValue(value, maxLength) {
	return String(value || '').trim().slice(0, maxLength)
}

function createTolerantSearchParams(source) {
	const raw = String(source || '')
	const queryIndex = raw.indexOf('?')
	if (queryIndex === -1) return null
	// Some promotion platforms append a second "?" even when the landing URL
	// already has query parameters. Treat every extra raw "?" as "&".
	return new URLSearchParams(raw.slice(queryIndex + 1).replace(/\?/g, '&'))
}

function readParams(source) {
	const result = {}
	if (!source) return result

	if (typeof source === 'object' && !(source instanceof String)) {
		TRACKING_FIELDS.forEach((field) => {
			const value = normalizeValue(source[field])
			if (value) result[field] = value
		})
		return result
	}

	const params = createTolerantSearchParams(source)
	if (!params) return result
	TRACKING_FIELDS.forEach((field) => {
		const value = normalizeValue(params.get(field))
		if (value) result[field] = value
	})
	return result
}

function resolvePlatform(params, referrer = '') {
	const source = String(params.utm_source || params.site_source_name || params.source || params.channel || '').toLowerCase()
	const referrerHost = String(referrer).toLowerCase()
	if (params.igshid || params.igsh || params.ig_mid || params.ig_rid || /(^|[^a-z])instagram([^a-z]|$)|(^|[^a-z])ig([^a-z]|$)/.test(source) || referrerHost.indexOf('instagram.com') !== -1) {
		return 'instagram'
	}
	if (params.fbclid || /facebook|(^|[^a-z])fb([^a-z]|$)|meta/.test(source) || referrerHost.indexOf('facebook.com') !== -1 || referrerHost.indexOf('fb.com') !== -1) {
		return 'facebook'
	}
	return ''
}

function hasTrackingParams(params) {
	return Object.keys(params).length > 0
}

function readCookie(name) {
	// #ifdef H5
	if (typeof document !== 'undefined') {
		const prefix = `${name}=`
		const item = String(document.cookie || '').split(';').map((value) => value.trim()).find((value) => value.indexOf(prefix) === 0)
		return item ? decodeURIComponent(item.slice(prefix.length)) : ''
	}
	// #endif
	return ''
}

export function getAdAttribution() {
	try {
		const value = uni.getStorageSync(AD_ATTRIBUTION_KEY)
		return value && typeof value === 'object' ? value : {}
	} catch (error) {
		return {}
	}
}

export function captureAdAttribution(options = {}) {
	const params = readParams(options)
	let referrer = ''

	// #ifdef H5
	if (typeof window !== 'undefined' && window.location) {
		Object.assign(params, readParams(window.location.search))
		if (window.location.hash && window.location.hash.indexOf('?') !== -1) {
			Object.assign(params, readParams(window.location.hash.slice(window.location.hash.indexOf('?'))))
		}
		referrer = typeof document !== 'undefined' ? document.referrer || '' : ''
	}
	// #endif

	if (!hasTrackingParams(params)) return getAdAttribution()
	const platform = resolvePlatform(params, referrer)
	if (!platform) return getAdAttribution()

	const attribution = {
		platform,
		...params,
		capturedAt: Date.now(),
		landingUrl: '',
		referrerUrl: referrer,
		clientUserAgent: ''
	}
	// #ifdef H5
	if (typeof window !== 'undefined' && window.location) {
		attribution.landingUrl = window.location.href
		attribution.clientUserAgent = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
	}
	// #endif
	try {
		if (!getAdAttribution().platform) uni.setStorageSync(AD_ATTRIBUTION_KEY, attribution)
	} catch (error) {}
	return getAdAttribution().platform ? getAdAttribution() : attribution
}

/**
 * The only wire format used by registration and deposit APIs.
 */
export function buildAdAttributionPayload() {
	const source = getAdAttribution()
	if (!source || !source.platform) return undefined
	const capturedAt = Number(source.capturedAt || Date.now())
	const fbcCookie = readCookie('_fbc')
	const fbpCookie = readCookie('_fbp')
	return {
		platform: source.platform,
		fbclid: payloadValue(source.fbclid, 512),
		fbc: payloadValue(fbcCookie || source.fbc || (source.fbclid ? `fb.1.${capturedAt}.${source.fbclid}` : ''), 512),
		fbp: payloadValue(fbpCookie || source.fbp, 512),
		adAccountId: payloadValue(source.ad_account_id, 50),
		campaignId: payloadValue(source.campaign_id || source.utm_id || source.utm_campaign, 128),
		adsetId: payloadValue(source.adset_id, 128),
		adId: payloadValue(source.ad_id, 128),
		placement: payloadValue(source.placement, 128),
		siteSourceName: payloadValue(source.site_source_name, 128),
		utmSource: payloadValue(source.utm_source, 255),
		utmMedium: payloadValue(source.utm_medium, 255),
		utmContent: payloadValue(source.utm_content, 255),
		utmTerm: payloadValue(source.utm_term, 255),
		landingUrl: payloadValue(source.landingUrl, 1000),
		referrerUrl: payloadValue(source.referrerUrl, 1000),
		clientUserAgent: payloadValue(source.clientUserAgent, 1000),
		clickTime: new Date(capturedAt).toISOString()
	}
}
