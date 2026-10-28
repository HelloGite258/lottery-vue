import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import viteCompression from 'vite-plugin-compression'

function replaceRpx(code) {
  return code.replace(/(-?\d*\.?\d+)rpx/g, (_, value) => `calc(${value} * 100vw / 750)`)
}

/**
 * uni-app 的 page 选择器在纯 Vite 里无效。
 * 注意：不能把 `:root, page` 扩成 `:root, html, body`——深色 token 写在 body 上后，
 * light 主题只打在 html 上，body/子树会继续继承深绿，关于我们等页标语/Logo 就会发绿。
 */
function replacePageSelector(code) {
  return code
    // html[data-theme=x] page → html[data-theme=x]
    .replace(/html\[([^\]]+)\]\s+page\b/g, 'html[$1]')
    // :root, page / page, :root → 只留 :root（:root 即 html）
    .replace(/:root\s*,\s*page\b/g, ':root')
    .replace(/\bpage\s*,\s*:root\b/g, ':root')
    // 其余单独 page { / page, .x → html
    .replace(/(^|[,{\s])page(\s*[,{])/g, '$1html$2')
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
  plugins: [
    uniTemplate(),
    vue(),
    // 对齐 brazil-f-f：build 后额外产出 .gz，Nginx gzip_static 可直接吃
    viteCompression({
      algorithm: 'gzip',
      ext: '.gz',
      threshold: 1024,
      deleteOriginFile: false
    })
  ],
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
