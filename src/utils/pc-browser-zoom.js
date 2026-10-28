/**
 * PC H5：阻止 uni-app 在浏览器缩放时重算 rpx 根字号，使页面跟随 Ctrl +/- 等比缩放。
 */

let refCount = 0
let savedFontSize = ''
let baselineOuterInnerRatio = 0
let onWindowResize = null
let onViewportResize = null

function getRootFontSize() {
  const html = document.documentElement
  return html.style.fontSize || getComputedStyle(html).fontSize
}

function applyFontSize(value) {
  if (value) document.documentElement.style.fontSize = value
}

function captureBaseline() {
  const innerW = window.innerWidth || 1
  const outerW = window.outerWidth || innerW
  baselineOuterInnerRatio = outerW / innerW
  savedFontSize = getRootFontSize()
}

function isBrowserZoomEvent() {
  const vv = window.visualViewport
  if (vv && typeof vv.scale === 'number' && Math.abs(vv.scale - 1) > 0.01) {
    return true
  }

  const innerW = window.innerWidth || 1
  const outerW = window.outerWidth || innerW
  const ratio = outerW / innerW
  return Math.abs(ratio - baselineOuterInnerRatio) > 0.05
}

function restoreLockedFontSize() {
  applyFontSize(savedFontSize)
  requestAnimationFrame(() => applyFontSize(savedFontSize))
}

function handleViewportChange() {
  if (isBrowserZoomEvent()) {
    restoreLockedFontSize()
    return
  }

  captureBaseline()
  applyFontSize(savedFontSize)
}

function attachListeners() {
  onWindowResize = () => handleViewportChange()
  onViewportResize = () => handleViewportChange()

  window.addEventListener('resize', onWindowResize)
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onViewportResize)
  }
}

function detachListeners() {
  if (onWindowResize) {
    window.removeEventListener('resize', onWindowResize)
  }
  if (window.visualViewport && onViewportResize) {
    window.visualViewport.removeEventListener('resize', onViewportResize)
  }
  onWindowResize = null
  onViewportResize = null
}

export function enablePcBrowserZoom() {
  if (typeof window === 'undefined') return

  refCount += 1
  if (refCount > 1) return

  captureBaseline()
  attachListeners()
}

export function disablePcBrowserZoom() {
  if (typeof window === 'undefined') return

  refCount = Math.max(0, refCount - 1)
  if (refCount > 0) return

  detachListeners()
  savedFontSize = ''
  baselineOuterInnerRatio = 0
}
