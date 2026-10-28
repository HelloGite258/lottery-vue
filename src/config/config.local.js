const localConfig = {
  name: 'F78',
  pageTitle: 'F78',
  logo: '/static/beijn/favicon.webp',
  logo_icon: '/static/beijn/favicon.webp',
  baseApiUrl: 'http://localhost:801/api',
  imageBaseUrl: 'https://d3bs86mjgil1jw.cloudfront.net',
  // WebSocket 推送服务(game-websocket)原生 WS 端点;留空 = 不启用 WS,全部走现有轮询
  wsUrl: 'ws://localhost:803/api/ws',

  // 请求签名密钥,必须与后端 Nacos 的 sign.secret 完全一致;留空则不带签名头
  signSecret: 'Om03FIH3/Bofi/24EcApAtYIFKDSU6IbuaeDp5UNDEpSS7B1ldDo9z1Kt+hjAnhZ',

  // TRIS 官方开奖结果页（结果页顶部「Consultar」按钮跳转目标）。
  // 放在配置里而不是写死在组件：官方站点改版换路径时只改这一处
  officialResultsUrl: 'https://www.loterianacional.gob.mx/Tris/Resultados',
}

export default localConfig
