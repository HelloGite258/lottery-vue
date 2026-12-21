import { fileURLToPath, URL } from 'node:url'
import { dirname } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import viteCompression from 'vite-plugin-compression'
import { APP_RELEASE } from './src/config/app-release.js'

// 项目根目录：vite.config.js 所在目录 + 盘符强制大写。
// 盘符大小写这事很坑：Windows 下 node 给出的路径可能是小写 e:\game\...（process.cwd()、
// fileURLToPath 都可能是小写），而 rollup 给模块的 id 是大写 E:/game/...。
// vite 的 html-proxy 缓存以「id 去掉 root 前缀」为 key：写入时算出 /index.html，
// 读取时 id 是 E:/... 与小写 root 不匹配、算出的还是全路径 → 永远命中不了，
// index.html 里的内联 <style> 会在构建最后一步抛 No matching HTML proxy module found。
// 统一成大写的绝对路径，两边就对上了。dirname 已经去掉了尾部分隔符（带尾斜杠也会差一个 /）。
const PROJECT_ROOT = dirname(fileURLToPath(import.meta.url)).replace(/^([a-z])(?=:)/, (m) => m.toUpperCase())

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
  // root 显式取 vite.config.js 所在目录，不用默认的 process.cwd()：
  // Windows 下 cwd 的盘符大小写可能是小写（e:\game\...），而 rollup 给模块的 id 是
  // 规范化后的大写盘符（E:/game/...）。vite 的 html-proxy 缓存以「id 去掉 root 前缀」为 key，
  // 写入时 id 是 /index.html、读取时 id 是 E:/game/.../index.html，两边永远对不上 →
  // index.html 里的内联 <style> 会在构建最后一步抛 No matching HTML proxy module found。
  // 用 import.meta.url 取到的路径盘符跟 rollup 一致（E:\），这个不一致就消失了。
  root: PROJECT_ROOT,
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
    // 本地开发把 /api 转发到后端 801,请求变成同源,不再触发 CORS 预检。
    // 后端 Access-Control-Allow-Headers 未放行 X-N / X-S / X-Device-Id / x-inv / x-sc,
    // 直连跨域时浏览器会在 OPTIONS 阶段拦掉所有请求,故本地一律走代理。
    // 不 rewrite:后端 context-path 就是 /api,原样透传即可。
    proxy: {
      '/api': {
        target: 'http://localhost:801',
        changeOrigin: true,
        // 后端靠 Origin 头识别租户(代理/站点):缺 Origin 一律返回 1005 "Agent Info error!"。
        // 走代理后是同源请求,浏览器对同源 GET 不发 Origin,必须在这里补上,
        // 否则接口全部 1005。值 = 开发服务器地址,后端据此命中的就是原来跨域时那个租户。
        headers: {
          Origin: 'http://localhost:5173'
        }
      }
    }
  },
  preview: {
    port: 4173,
    host: true
  },
  build: {
    target: 'es2018',
    cssCodeSplit: true,
    sourcemap: false,
    // outDir 跟着 root 一起写死成大小写一致的绝对路径：只写 'dist' 时 vite 会用 cwd 去解析，
    // cwd 是小写 e:、root 是大写 E:，算相对路径时被当成两个盘 → 产物会落到
    // dist/E:/game/lottery-vue/assets/... 这种多一层的怪路径里。
    outDir: `${PROJECT_ROOT}/dist`
  }
})
