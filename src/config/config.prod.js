const prodConfig = {
  name: 'christmas',
  pageTitle: 'christmas',
  logo: '/static/logo/logo.png',
  logo_icon: '/static/logo/logo.png',

  // TODO: Replace these with the real production backend domain before release.
  baseApiUrl: '/api',
  imageBaseUrl: 'https://d3bs86mjgil1jw.cloudfront.net',

  // 不配 signSecret:后端不校验请求签名,请求不带 X-T / X-N / X-S 头。
  // 之后若要启用,在 siteConfig 补 signSecret 并填入与后端一致的密钥即可(sign.js 逻辑仍在)。
}

export default prodConfig
