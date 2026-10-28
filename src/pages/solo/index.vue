<!--
	独立快捷投注页(可单独发出去的落地页):
	同一投注引擎注册第二条路由 —— 本文件只 re-export mobileBetStep2,
	页面行为全由 URL 参数驱动:?solo=1(只保留前2/后2 玩法、隐藏返回入口)
	  + quick=1(未登录提交时弹注册、注册即登录、0.5s 拉充值、选号草稿缓存)
	  + mode=PAR_FINAL/PAR_INICIAL(直落玩法)
	入口:/fast 短链(q 手机端分流至此),或直发
	  https://域名/#/solo?mode=PAR_FINAL&quick=1&solo=1
	不要在这里加逻辑:solo 相关分支都在 mobileBetStep2 内(搜 soloMode)。
-->
<script>
import MobileBetStep2 from '@/pages/bet/mobileBetStep2.vue'

export default MobileBetStep2
</script>
