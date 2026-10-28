<template>
  <!-- 电脑端外层：两侧铺背景，中间手机比例 iframe（对齐 brazil-f-f） -->
  <div v-if="isPcShell" class="div-iframe">
    <iframe class="iframe1" :src="iframeSrc" title="F78"></iframe>
  </div>
  <div v-else class="route">
    <RouterView />
    <!-- 全局「加载中」弹层：request({ loading: true }) 靠事件驱动，必须挂在壳上才能全站可见 -->
    <global-loading />
  </div>
</template>

<script setup>
import { RouterView } from 'vue-router'
import { isPcIframeShell, buildPcIframeSrc } from '@/utils/pc-shell.js'
import GlobalLoading from '@/components/global-loading/global-loading.vue'

const isPcShell = isPcIframeShell()
const iframeSrc = isPcShell ? buildPcIframeSrc() : ''

// iframe 已经拷走带 loginToken 的地址。外层地址栏去掉票据，登录只在 iframe 里做一次。
if (isPcShell) {
  try {
    const url = new URL(window.location.href)
    url.searchParams.delete('loginToken')
    url.searchParams.delete('logintoken')
    const hash = String(url.hash || '')
    const queryIndex = hash.indexOf('?')
    if (queryIndex !== -1) {
      const hashPath = hash.slice(0, queryIndex)
      const hashParams = new URLSearchParams(hash.slice(queryIndex + 1))
      hashParams.delete('loginToken')
      hashParams.delete('logintoken')
      const nextHashQuery = hashParams.toString()
      url.hash = nextHashQuery ? `${hashPath}?${nextHashQuery}` : hashPath
    }
    window.history.replaceState(null, document.title, url.toString())
  } catch (error) {}
}

const KEYBOARD_DROP = 150
const WIDTH_STABLE = 40
let acceptedHeight = 0
let acceptedWidth = 0

function isKeyboardOpen() {
  const vv = window.visualViewport
  if (!vv) return false
  return window.innerHeight - vv.height > 80
}

function getLayoutHeight() {
  const vv = window.visualViewport
  const vvHeight = vv ? Math.round(vv.height + vv.offsetTop) : 0
  return Math.max(window.innerHeight, document.documentElement.clientHeight, vvHeight)
}

function setRealVh(force = false) {
  const width = Math.round(window.innerWidth || document.documentElement.clientWidth || 0)
  const height = getLayoutHeight()
  const widthStable = acceptedWidth && Math.abs(width - acceptedWidth) <= WIDTH_STABLE
  // 键盘弹出时不改外壳。visualViewport 变矮、或布局视口被一起压矮，都跳过。
  if (!force && (isKeyboardOpen() || (widthStable && acceptedHeight - height > KEYBOARD_DROP))) return
  acceptedHeight = height
  acceptedWidth = width
  document.documentElement.style.setProperty('--real-vh', `${height}px`)
}

setRealVh(true)
window.addEventListener('resize', () => setRealVh())
window.addEventListener('orientationchange', () => {
  window.setTimeout(() => setRealVh(true), 300)
})
window.visualViewport?.addEventListener('resize', () => setRealVh())
window.visualViewport?.addEventListener('scroll', () => setRealVh())
</script>

<style>
/* 对齐 uni-app H5 默认 page 字体：否则 Windows 会落到 Times New Roman，活动页观感全崩 */
html,
body,
#app {
  margin: 0;
  padding: 0;
  width: 100%;
  height: var(--real-vh, 100%);
  min-height: var(--real-vh, 100%);
  max-height: var(--real-vh, 100%);
  overflow: hidden;
  background: var(--th-bg, #0a0a0a);
  color: var(--th-tx, #ebf3fb);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    'Noto Sans', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  line-height: 1.5;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

*,
*::before,
*::after {
  box-sizing: border-box;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
}

/* 清掉 UA button 默认边框/内边距/字体，避免详情页 back-btn 等变形 */
button {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font: inherit;
  color: inherit;
  line-height: inherit;
}

/* 输入框仍可编辑/选中，避免登录注册等无法操作 */
input,
textarea,
[contenteditable="true"] {
  cursor: text;
  -webkit-user-select: text;
  user-select: text;
}

.div-iframe {
  height: var(--real-vh, 100%);
  overflow: hidden;
  text-align: center;
  background-color: #1a1408;
  background-image: url('/static/beijn/mxg.png');
  background-repeat: no-repeat;
  background-position: center center;
  background-size: cover;
}

.iframe1 {
  height: var(--real-vh, 100%);
  width: 56vh;
  max-width: 100%;
  border: none;
  overflow: hidden;
  background: var(--th-bg, #0a0a0a);
  vertical-align: top;
}

.route {
  height: var(--real-vh, 100%);
  width: 100%;
  overflow: hidden;
  -webkit-overflow-scrolling: touch;
}

.route > * {
  height: 100%;
  min-height: 0;
}

[scroll-y],
.scroll-y {
  overflow-y: auto;
  min-height: 0;
  -webkit-overflow-scrolling: touch;
}

/* 全站隐藏滚动条，保留滚动能力 */
* {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

*::-webkit-scrollbar {
  display: none;
  width: 0 !important;
  height: 0 !important;
  background: transparent;
}
</style>
