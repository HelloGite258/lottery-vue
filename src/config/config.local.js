const localConfig = {
  name: 'christmas',
  pageTitle: 'christmas',
  logo: '/static/logo/logo.png',
  logo_icon: '/static/logo/logo.png',
  // 走 vite 开发代理(见 vite.config.js 的 server.proxy),发同源相对路径 /api/xxx。
  // 不能写成 http://localhost:801/api:跨域会触发 OPTIONS 预检,而后端
  // Access-Control-Allow-Headers 没放行 X-N / X-S / X-Device-Id / x-inv / x-sc,
  // 浏览器会直接拦掉请求(DevTools 全部红叉、无响应)。改绝对地址前先补后端白名单。
  baseApiUrl: '/api',
  imageBaseUrl: 'https://dk6cxmtlee9r4.cloudfront.net',

  // 不配 signSecret:后端不校验请求签名,请求不带 X-T / X-N / X-S 头。
  // 之后若要启用,在 siteConfig 补 signSecret 并填入与后端一致的密钥即可(sign.js 逻辑仍在)。
}

export default localConfig
