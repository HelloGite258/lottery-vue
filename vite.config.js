import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

function replaceRpx(code) {
  return code.replace(/(-?\d*\.?\d+)rpx/g, (_, value) => `calc(${value} * 100vw / 750)`)
}

/** uni-app 的 page 选择器在纯 Vite 里无效，映射到 html/body */
function replacePageSelector(code) {
  return code
    // html[data-theme=x] page → html[data-theme=x]（变量已在 html 上）
    .replace(/html\[([^\]]+)\]\s+page\b/g, 'html[$1]')
    // :root, page / 单独 page → 带上 html, body
    .replace(/(^|[,{\s])page(\s*[,{])/g, '$1html, body$2')
}

function uniTemplate() {
  return {
    name: 'uni-template',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('node_modules')) return null
      const isVueSfc = /\.vue$/.test(id.split('?')[0]) && !id.includes('type=')
      const isStyleLike = /\.(vue|css|scss|sass|less)($|\?)/.test(id)
      if (!isVueSfc && !isStyleLike) return null
      let next = code
      if (isVueSfc) {
        next = next.replace(/<(\/?)view\b/g, '<$1div')
        next = next.replace(/<(\/?)text\b/g, '<$1span')
        next = next.replace(/<(\/?)image\b/g, '<$1uni-img')
        next = next.replace(/@tap(\.[A-Za-z.]+)?/g, (_, mods) => `@click${mods || ''}`)
        next = next.replace(/v-on:tap(\.[A-Za-z.]+)?/g, (_, mods) => `v-on:click${mods || ''}`)
      }
      if (isStyleLike && /\bpage\b/.test(next)) next = replacePageSelector(next)
      if (next.includes('rpx')) next = replaceRpx(next)
      return next === code ? null : { code: next, map: null }
    }
  }
}

// PostCSS 兜底：任何进 CSS 管线的源（含 @import / vue style）都转 rpx
function rpxPostcssPlugin() {
  return {
    postcssPlugin: 'rpx-to-vw',
    Once(root) {
      root.walkRules((rule) => {
        if (rule.selector && /(^|[,{\s])page(\s*[,{]|$)/.test(rule.selector)) {
          rule.selector = replacePageSelector(rule.selector)
        }
      })
      root.walkDecls((decl) => {
        if (decl.value && decl.value.includes('rpx')) {
          decl.value = replaceRpx(decl.value)
        }
      })
      root.walkAtRules((rule) => {
        if (rule.params && rule.params.includes('rpx')) {
          rule.params = replaceRpx(rule.params)
        }
      })
    }
  }
}
rpxPostcssPlugin.postcss = true

export default defineConfig({
  plugins: [uniTemplate(), vue()],
  css: {
    postcss: {
      plugins: [rpxPostcssPlugin()]
    }
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5173,
    host: true
  },
  preview: {
    port: 4173,
    host: true
  },
  build: {
    target: 'es2018',
    cssCodeSplit: true,
    sourcemap: false
  }
})
