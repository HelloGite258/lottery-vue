<!--
	快捷拉新短链跳转器:唯一职责是把极简参数翻译成真实落地页,自身不渲染内容。
	  /#/q?m=pf          → 后2(PAR_FINAL)快捷下注
	  /#/q?m=pi          → 前2(PAR_INICIAL)
	  可选:&g=fast(落 TRIS_FAST 站点,仅手机端)、&inv=邀请码(注册弹窗自动填)
	分流:统一走手机端落地页(pages/solo,复用 step2 引擎)。
	(PC 桌面站已下线,原「PC 视口 → 首页 PcTris 快捷链路」分支已移除。)
	配合 Nginx 可再缩短(运营链接不带 hash):
	  location = /q/pf { return 302 /#/q?m=pf; }
	  location = /q/pi { return 302 /#/q?m=pi; }
-->
<template>
	<view class="q-redirect"></view>
</template>

<script>
	const MODE_MAP = {
		pf: 'PAR_FINAL',
		pi: 'PAR_INICIAL'
	}

	export default {
		name: 'QuickRedirect',
		created() {
			this.redirectQuick((this.$route && this.$route.query) || {})
		},
		onLoad(options) {
			this.redirectQuick(options || {})
		},
		methods: {
			redirectQuick(options) {
			if (this._quickRedirected) return
			this._quickRedirected = true
			const m = String((options && (options.m || options.mode)) || '').toLowerCase()
			const mode = MODE_MAP[m] || String((options && options.mode) || 'PAR_FINAL').toUpperCase()
			const game = String((options && options.g) || '').toLowerCase() === 'fast' ? 'TRIS_FAST' : ''
			const inv = options && options.inv ? '&inv=' + encodeURIComponent(options.inv) : ''
		// 落独立落地页(pages/solo,复用 step2 引擎):solo=1 只留前2/后2、无返回出口,可整链单独投放
			uni.redirectTo({
				url: `/solo?mode=${mode}&quick=1&solo=1${game ? '&game=' + game : ''}${inv}`
			})
			}
		}
	}
</script>

<style scoped>
	.q-redirect {
		min-height: 100vh;
		background: var(--th-bg, #f6f6f6);
	}
</style>
