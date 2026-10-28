const prodConfig = {
  name: 'F78',
  pageTitle: 'F78',
  logo: '/static/beijn/favicon.webp',
  logo_icon: '/static/beijn/favicon.webp',

  // TODO: Replace these with the real production backend domain before release.
  baseApiUrl: '/api',
  imageBaseUrl: 'https://d3bs86mjgil1jw.cloudfront.net',
  // WebSocket 推送服务(game-websocket)原生 WS 端点,如 'wss://api.xxx.com/ws-api/ws'(Nginx 需转发 Upgrade)。
  // TODO: 生产部署 WS 服务后填上;留空 = 不启用 WS,全部走现有轮询,不影响功能
  wsUrl: '/api/ws',

  // 请求签名密钥,必须与生产 Nacos 的 sign.secret 完全一致;留空则不带签名头
  // TODO: 生产启用时另行生成新密钥(openssl rand -base64 48),不要复用本地这串
  signSecret: 'dbF+QTRiNNPpAd6XHmAQF6RFbcCJCXEsXH6+yAXzkWHBx+fr/c1AKgWysYU42bbu',

  // TRIS 官方开奖结果页（结果页顶部「Consultar」按钮跳转目标）。
  // 放在配置里而不是写死在组件：官方站点改版换路径时只改这一处
  officialResultsUrl: 'https://www.loterianacional.gob.mx/Tris/Resultados',
}

export default prodConfig
