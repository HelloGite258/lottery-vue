// runtime-config.js
// 运行时配置：改这里不需要重新打包，部署时直接替换本文件即可（对齐 brazil-f-f）。
// 由 index.html 在应用脚本之前同步引入，挂在 window.__APP_CONFIG__ 上。

window.__APP_CONFIG__ = {
  // 站点对外访问地址（分享出去的邀请链接用这个拼，不能用 window.location.origin：
  // 玩家可能从镜像域名 / 代理域名进来，链接要固定指向主域名）
  LOCAL_HTTP: 'http://localhost:5173',

  // 接口根地址。结尾必须带 /，请求路径直接拼在后面（user/userSon → .../api/user/userSon）。
  // 本地直连后端 801：跨域预检能过，因为本项目只带 Authorization / X-IA / X-IC，
  // 这三个都在后端 Access-Control-Allow-Headers 白名单内。
  SERVER_ROOT: 'http://127.0.0.1:801/api/',

  // 图片根地址（CDN）
  IMAGE_ROOT: 'https://dk6cxmtlee9r4.cloudfront.net/',

  // 代理页邀请链接的落地参数名（参考项目固定用 inv）
  INVITE_PARAM: 'inv'
}
