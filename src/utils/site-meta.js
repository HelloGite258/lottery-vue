import siteConfig from '@/config/site.js'

const DEFAULT_SITE_TITLE = 'christmas'

let titleObserver = null
let installed = false

function getSiteTitle() {
	return siteConfig.pageTitle || siteConfig.name || DEFAULT_SITE_TITLE
}

function getFaviconHref() {
	return siteConfig.logo_icon || '/static/logo/logo.png'
}

function ensureLink(rel, href) {
	if (typeof document === 'undefined') return
	let link = document.querySelector(`link[rel="${rel}"]`)
	if (!link) {
		link = document.createElement('link')
		link.setAttribute('rel', rel)
		document.head.appendChild(link)
	}
	link.setAttribute('href', href)
}

export function applySiteMeta() {
	// #ifdef H5
	if (typeof document === 'undefined') return
	document.title = getSiteTitle()
	const faviconHref = getFaviconHref()
	ensureLink('icon', faviconHref)
	ensureLink('shortcut icon', faviconHref)
	ensureLink('apple-touch-icon', faviconHref)
	// #endif
}

export function installSiteMetaLock() {
	// #ifdef H5
	if (installed || typeof document === 'undefined') return
	installed = true
	applySiteMeta()

	const titleElement = document.querySelector('title')
	if (titleElement && typeof MutationObserver !== 'undefined') {
		titleObserver = new MutationObserver(() => {
			if (document.title !== getSiteTitle()) {
				document.title = getSiteTitle()
			}
		})
		titleObserver.observe(titleElement, { childList: true })
	}

	window.addEventListener('hashchange', applySiteMeta)
	window.addEventListener('popstate', applySiteMeta)
	document.addEventListener('visibilitychange', applySiteMeta)
	// #endif
}

export function refreshSiteMetaSoon() {
	// #ifdef H5
	applySiteMeta()
	setTimeout(applySiteMeta, 0)
	setTimeout(applySiteMeta, 80)
	// #endif
}
