import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import viteCompression from 'vite-plugin-compression'
import { APP_RELEASE } from './src/config/app-release.js'

function withReleaseQuery(code, version) {
  const token = encodeURIComponent(version)
  // 只改写完整文件名。头像、VIP 这类地址是 /static/.../avatar${n}.webp，
  // 不能把 ?v= 插到 ${} 前面，否则图片地址会坏。
  const re = /\/static\/[A-Za-z0-9@._~/-]+\.(?:png|jpe?g|gif|webp|svg|ico|bmp|avif|mp3|mp4|woff2?)(?:\?[^"'`\\\s)]*)?/gi
  return code.replace(re, (match, offset) => {
    const next = code.charAt(offset + match.length)
    if (next === '$' || next === '{' || /[A-Za-z0-9]/.test(next)) return match
    const q = match.indexOf('?')
    const path = q === -1 ? match : match.slice(0, q)
    const query = q === -1 ? '' : match.slice(q + 1)
    const parts = query ? query.split('&').filter((part) => part && !part.startsWith('v=')) : []
    parts.push('v=' + token)
    return path + '?' + parts.join('&')
  })
}

function appReleasePlugin() {
  const source = JSON.stringify({ version: APP_RELEASE })
  return {
    name: 'app-release',
    enforce: 'pre',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || ''
        if (url === '/release.json' || url.startsWith('/release.json?')) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(source)
          return
        }
        next()
      })
    },
    transform(code, id) {
      if (id.includes('node_modules')) return null
      const file = id.split('?')[0]
      if (!/\.(vue|js|css|scss|html)$/.test(file)) return null
      if (!code.includes('/static/')) return null
      const next = withReleaseQuery(code, APP_RELEASE)
      return next === code ? null : { code: next, map: null }
    },
    transformIndexHtml(html) {
      return withReleaseQuery(html, APP_RELEASE)
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'release.json',
        source
      })
    }
  }
}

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
    appReleasePlugin(),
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
    host: true,
    /*
     * 冷启动预热（Vite 4.3+）：dev server 是「按需编译」的——第一个请求打到哪个
     * 模块，才现编哪个。首页链路的 MobileHome.vue 源码 0.3MB，首编 + 依赖预构建
     * 实测要 6~11 秒，刚 `npm run dev` 完立刻打开就会一直白屏/转圈，
     * 看起来像「服务没起来 / 打不开」。
     *
     * 这里让服务启动完后先在后台把这几个文件编译掉，首次访问直接命中缓存。
     * 只列首屏真正会走到的文件：加太多会拖慢 `npm run dev` 本身的启动时间。
     */
    warmup: {
      clientFiles: [
        './src/main.js',
        './src/App.vue',
        './src/router/index.js',
        './src/pages/index/index.vue',
        './src/pages/index/components/MobileHome.vue',
        './src/components/home-drawer/home-drawer.vue'
      ]
    }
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
