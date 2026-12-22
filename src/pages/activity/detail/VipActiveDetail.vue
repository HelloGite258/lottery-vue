<template>
	<!-- 弹层模式（popup=true，由首页 / 活动中心挂载）挂到 body：宿主的 tab-panel 带
	     transform，会让 position: fixed 相对那块面板定位、铺不满屏。
	     路由页模式（外部链接直接打开）不套这层，保持原渲染位置 -->
	<teleport to="body" :disabled="!popup">
	<view :class="['campaign-layer', popup && 'is-popup', popup && closing && 'is-closing']">
		<view v-if="popup" class="layer-mask" @tap="closeSheet"></view>
	<view class="vip-page sheet-page">
		<view class="page-bg"></view>

		<view class="vp-header">
			<button class="vp-back" @tap="closeSheet">
				<uni-icons type="left" size="18" color="rgba(232, 232, 235, 0.92)"></uni-icons>
			</button>
			<view class="vp-header-copy">
				<text class="vp-header-title">{{ displayTitle }}</text>
				<text class="vp-header-subtitle">{{ $t('vipActivity.subtitle') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<!-- ── 主视觉：绿色光带 + 台座光斑（参考 AFUN VIP 顶部条） ── -->
				<view class="vp-hero">
					<view class="vp-hero-copy">
						<view class="vp-hero-top">
							<text class="vp-hero-label">{{ $t('vipActivity.heroLabel', { n: currentLevel }) }}</text>
							<view class="vp-hero-more" @tap="goVipCenter">
								<text class="vp-hero-more-text">{{ $t('vipActivity.heroDetails') }}</text>
								<uni-icons type="right" size="11" color="#19E978"></uni-icons>
							</view>
						</view>
						<text class="vp-hero-desc">{{ $t('vipActivity.heroDesc') }}</text>
					</view>
					<view class="vp-hero-stage">
						<view class="vp-hero-pad"></view>
						<view class="vp-hero-contact"></view>
						<image
							class="vp-hero-chest"
							src="/static/active/inviteBoxGift.webp"
							mode="aspectFit"
						></image>
						<view class="vp-hero-light"></view>
					</view>
				</view>

				<!-- ── 等级切换：横向滚动的 VIP 1..n ── -->
				<view v-if="vipRows.length || loading" class="vp-tabs-wrap">
					<view class="vp-tabs">
						<view
							v-for="(row, index) in vipRows"
							:key="row.id || row.vip_lever"
							:class="['vp-tab', index === activeIndex && 'is-active']"
							@tap="selectLevel(index)"
						>
							<text class="vp-tab-text">VIP {{ row.vip_lever }}</text>
							<view v-if="index === activeIndex" class="vp-tab-dot"></view>
						</view>
						<view v-if="!vipRows.length && loading" class="vp-tabs-skeleton">
							<view v-for="i in 3" :key="i" class="vp-tab-skeleton"></view>
						</view>
					</view>
				</view>

				<view v-if="!loading && !vipRows.length" class="vp-empty">
					<text class="vp-empty-text">{{ $t('vipActivity.empty') }}</text>
					<view class="vp-empty-btn" @tap="loadVipList">
						<text class="vp-empty-btn-text">{{ $t('promotions.retry') }}</text>
					</view>
				</view>

				<!-- ── 权益卡：一张卡 = 一类奖金 ── -->
				<view v-for="card in cards" :key="card.key" class="vp-card">
					<view class="vp-card-head">
						<text class="vp-card-title">{{ card.title }}</text>
						<view class="vp-help" @tap.stop="openHelp(card.key)">
							<text class="vp-help-mark">?</text>
						</view>
					</view>

					<view class="vp-card-body">
						<view class="vp-card-art">
							<image class="vp-card-img" :src="card.art" mode="aspectFit"></image>
						</view>
						<view class="vp-card-rows">
							<view v-for="(row, i) in card.rows" :key="i" class="vp-row">
								<text class="vp-row-label">{{ row.label }}</text>
								<text class="vp-row-value">{{ row.value }}</text>
							</view>
						</view>
					</view>

					<view class="vp-card-foot">
						<view :class="['vp-chip', card.primary && 'is-primary']" @tap="goVipCenter">
							<text class="vp-chip-text">{{ card.action }}</text>
							<uni-icons type="right" size="10" color="#19E978"></uni-icons>
						</view>
					</view>
				</view>

				<!-- ── 规则 ── -->
				<view class="vp-card vp-rules-card">
					<view class="vp-card-head">
						<text class="vp-card-title">{{ $t('vipActivity.rulesTitle') }}</text>
					</view>
					<view class="vp-rules">
						<view v-for="(rule, index) in rulesList" :key="index" class="vp-rule">
							<view class="vp-rule-bullet"></view>
							<text class="vp-rule-text">{{ rule }}</text>
						</view>
					</view>
				</view>

				<view class="vp-bottom-pad"></view>
			</view>
		</scroll-view>

		<!-- ── 卡片说明：底部滑出 ── -->
		<view v-if="helpOpen" class="vp-sheet-mask" @tap="closeHelp">
			<view class="vp-sheet" @tap.stop>
				<view class="vp-sheet-grip"></view>
				<text class="vp-sheet-title">{{ helpTitle }}</text>
				<text class="vp-sheet-text">{{ helpText }}</text>
				<view class="vp-sheet-btn" @tap="closeHelp">
					<text class="vp-sheet-btn-text">{{ $t('common.confirm') }}</text>
				</view>
			</view>
		</view>
	</view>
	</view>
	</teleport>
</template>

<script>
	import { getVipLever } from '@/api/promotions.js'
	import { navigateToWithProgress, reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'

	export default {
		name: 'VipActiveDetail',
		// popup：由首页 / 活动中心就地挂载，套弹层容器（底部滑出、占满整屏），
		// 关闭只 emit('close')、页面栈不动；直接访问路由时是普通整页
		props: {
			popup: {
				type: Boolean,
				default: false
			},
			// 弹层模式下活动标题由宿主传进来（路由 query 拿不到）
			title: {
				type: String,
				default: ''
			}
		},
		data() {
			return {
				loading: true,
				vipRows: [],
				activeIndex: 0,
				activityTitle: '',
				helpOpen: false,
				helpKey: '',
				closing: false
			}
		},
		computed: {
			displayTitle() {
				return this.activityTitle || this.$t('vipActivity.title')
			},
			currentRow() {
				return this.vipRows[this.activeIndex] || null
			},
			currentLevel() {
				return this.currentRow ? this.currentRow.vip_lever : 1
			},
			/* 主视觉不再放大数字，改为说明文（heroDesc），该等级金额放在下面的权益卡里 */
			rulesList() {
				const rules = this.$t('vipActivity.rules.items')
				return Array.isArray(rules) ? rules : []
			},
			/* 卡片按「一类奖金一张」排，行内容为 0 的自动省略 */
			cards() {
				const row = this.currentRow
				if (!row) return []
				const t = (k) => this.$t('vipActivity.' + k)
				const level = this.currentLevel
				const action = this.$t('vipActivity.cardAction')

				const levelRows = [{ label: this.$t('vipActivity.columns.upgrade'), value: this.money(row.up_bouns) }]
				if (this.numberValue(row.need_deposit) > 0) {
					levelRows.push({ label: this.$t('vipActivity.columns.deposit'), value: this.money(row.need_deposit) })
				}
				if (this.numberValue(row.need_game) > 0) {
					levelRows.push({ label: this.$t('vipActivity.columns.turnover'), value: this.money(row.need_game) })
				}

				const monthRows = [{ label: t('amount'), value: this.money(row.month_send) }]
				monthRows.push({ label: this.$t('vipActivity.columns.level'), value: 'VIP ' + level })

				const dailyRows = [{ label: t('amount'), value: this.money(row.day_send) }]
				if (this.numberValue(row.week_send) > 0) {
					dailyRows.push({ label: this.$t('vipActivity.columns.week'), value: this.money(row.week_send) })
				}

				return [
					{
						key: 'level',
						title: t('cardLevel'),
						art: '/static/home/vip/31.avif',
						rows: levelRows,
						action,
						primary: true
					},
					{
						key: 'month',
						title: t('cardMonth'),
						art: '/static/home/vip/27.avif',
						rows: monthRows,
						action
					},
					{
						key: 'daily',
						title: t('cardDaily'),
						art: '/static/home/vip/42.avif',
						rows: dailyRows,
						action
					}
				]
			},
			helpTitle() {
				const map = {
					level: 'cardLevel',
					month: 'cardMonth',
					daily: 'cardDaily'
				}
				return this.helpKey ? this.$t('vipActivity.' + map[this.helpKey]) : ''
			},
			helpText() {
				return this.helpKey ? this.$t('vipActivity.help.' + this.helpKey) : ''
			}
		},
		created() {
			this.enterVipActivity((this.$route && this.$route.query) || {})
		},
		onLoad(options = {}) {
			this.enterVipActivity(options)
		},
		beforeUnmount() {
			clearTimeout(this._closeTimer)
		},
		methods: {
			enterVipActivity(options = {}) {
				if (this._vipActivityEntered) return
				this._vipActivityEntered = true
				this.activityTitle =
					decodeURIComponent(options.title || '') ||
					this.title ||
					this.$t('vipActivity.title')
				this.loadVipList()
			},
			loadVipList() {
				this.loading = true
				// 等级配置改走 /user/vipLever：它返回的是玩家进度对象，等级列表在 lever_list 里
				getVipLever()
					.then((data) => {
						const source = data && typeof data === 'object' ? data.lever_list : data
						const rows = Array.isArray(source) ? source : []
						this.vipRows = rows.sort(
							(a, b) => Number(a.vip_lever || 0) - Number(b.vip_lever || 0)
						)
						if (this.activeIndex >= this.vipRows.length) this.activeIndex = 0
						this.scrollActiveTab()
					})
					.catch(() => {
						this.vipRows = []
						uni.showToast({ title: this.$t('vipActivity.loadFail'), icon: 'none' })
					})
					.finally(() => {
						this.loading = false
					})
			},
			selectLevel(index) {
				if (index === this.activeIndex) return
				this.activeIndex = index
				this.scrollActiveTab()
			},
			/* 选中项只是「保证可见」，不做居中 —— 居中会让首尾两档永远各被切一半，
			   看着像页面被裁；按需最小滚动则初始态总是从 VIP 1 完整开始 */
			scrollActiveTab() {
				if (typeof document === 'undefined') return
				this.$nextTick(() => {
					const wrap = document.querySelector('.vp-tabs-wrap')
					const el = document.querySelector('.vp-tab.is-active')
					if (!wrap || !el) return
					const pad = 8
					const start = el.offsetLeft - pad
					const end = el.offsetLeft + el.offsetWidth + pad
					const viewStart = wrap.scrollLeft
					const viewEnd = viewStart + wrap.clientWidth
					let target = null
					if (start < viewStart) target = start
					else if (end > viewEnd) target = end - wrap.clientWidth
					if (target === null) return
					const left = Math.max(0, target)
					if (typeof wrap.scrollTo === 'function') {
						wrap.scrollTo({ left, behavior: 'smooth' })
					} else {
						wrap.scrollLeft = left
					}
				})
			},
			openHelp(key) {
				this.helpKey = key
				this.helpOpen = true
			},
			closeHelp() {
				this.helpOpen = false
			},
			// 关闭：弹层模式下滑退场后报给宿主卸载；路由页模式退回首页
			closeSheet() {
				if (this.closing) return
				this.closing = true
				clearTimeout(this._closeTimer)
				this._closeTimer = setTimeout(() => {
					this._closeTimer = null
					if (this.popup) {
						this.$emit('close')
						this.closing = false
						return
					}
					this.goBack()
				}, 200)
			},
			goBack() {
				startDualPageSlide('back')
				reLaunchWithProgress({ url: '/home' })
			},
			/* 「Detalles」/「Ver en Club VIP」：进俱乐部等级页。
			   弹层模式下这个按钮在弹层里，而弹层是 teleport 到 body 的整屏层、
			   不受路由控制——直接 push 会变成「新页面被弹层压住」，看着像没反应。
			   所以先 $emit('close') 让宿主卸载弹层，下一帧再跳。 */
			goVipCenter() {
				if (this.popup) {
					this.$emit('close')
					this.$nextTick(() => {
						navigateToWithProgress({ url: '/vip-levels' })
					})
					return
				}
				navigateToWithProgress({ url: '/vip-levels' })
			},
			numberValue(value) {
				const num = Number(value)
				return Number.isFinite(num) ? num : 0
			},
			money(value) {
				const num = this.numberValue(value)
				return '₦' + num.toLocaleString('en-US', {
					minimumFractionDigits: num % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
			}
		}
	}
</script>

<style>
	page {
		background: #13181E;
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}
	button::after {
		display: none;
	}

	/* =====================================================================
	 * VIP 活动详情（参考 AFUN「Club VIP」）
	 *   绿系：#19E978 亮绿 / #0E3B2B 深墨绿 / 金额黄橙渐变
	 *   骨架：光带主视觉 → 等级胶囊切换 → 一类奖金一张卡 → 规则
	 * ===================================================================== */

	.vip-page {
		position: relative;
		min-height: var(--real-vh, 100%);
		overflow: hidden;
		color: #E8E8EB;
		background: #13181E;
		--vp-green: #19E978;
		--vp-green-dim: rgba(25, 233, 120, 0.16);
		--vp-green-deep: #0E3B2B;
		--vp-ink: #B3B8C1;
		--vp-card-top: #252B32;
		--vp-card-bottom: #191E23;
		--vp-chip: #343B41;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background:
			radial-gradient(120% 46% at 50% 0%, rgba(25, 233, 120, 0.07) 0%, transparent 62%),
			radial-gradient(80% 40% at 100% 26%, rgba(25, 233, 120, 0.05) 0%, transparent 70%),
			linear-gradient(180deg, #141A20 0%, #13181E 40%, #10141A 100%);
		pointer-events: none;
	}

	/* 页头：不用 .page-header —— campaign-detail.css 给那套类加了金色描边与大理石底，
	   本页是绿系，必须自己起名，否则会被主题压成金色 */
	.vp-header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		height: calc(118rpx + env(safe-area-inset-top));
		padding: calc(22rpx + env(safe-area-inset-top)) 24rpx 18rpx;
		background: linear-gradient(180deg, rgba(19, 24, 30, 0.98), rgba(19, 24, 30, 0.86));
		backdrop-filter: blur(14px);
	}

	.vp-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.12);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.07);
	}

	.vp-header-copy {
		display: flex;
		flex-direction: column;
		flex: 1;
		gap: 4rpx;
		min-width: 0;
	}

	.vp-header-title {
		display: block;
		overflow: hidden;
		color: #F2F2F4;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1.15;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.vp-header-subtitle {
		display: block;
		overflow: hidden;
		color: rgba(179, 184, 193, 0.72);
		font-size: 22rpx;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: var(--real-vh, 100%);
		min-height: 0;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 10px auto 0 auto;
		padding: calc(118rpx + env(safe-area-inset-top)) 23rpx 0;
	}

	/* ── 主视觉：光带 + 台座光斑 ─────────────────────────────── */
	.vp-hero {
		position: relative;
		overflow: hidden;
		box-sizing: border-box;
		height: 330rpx;
		border-radius: 16rpx;
		/* pc_info_bg 是 2400×530 的深绿光带，放大裁切后仍是无接缝的抽象光，用 cover 安全 */
		background:
			linear-gradient(90deg, rgba(10, 14, 18, 0.72) 0%, rgba(10, 14, 18, 0.1) 58%, rgba(10, 14, 18, 0) 100%),
			#0B110E url('/static/home/vip/pc_info_bg.avif') center right / cover no-repeat;
	}

	.vp-hero-copy {
		position: absolute;
		top: 30rpx;
		left: 28rpx;
		right: 300rpx;
		z-index: 2;
		display: flex;
		flex-direction: column;
	}

	.vp-hero-top {
		display: flex;
		align-items: center;
		gap: 18rpx;
	}

	.vp-hero-label {
		color: var(--vp-ink);
		font-size: 24rpx;
		font-weight: 500;
		line-height: 1.4;
	}

	.vp-hero-more {
		display: flex;
		align-items: center;
		gap: 2rpx;
		padding: 2rpx 0;
	}

	.vp-hero-more-text {
		color: var(--vp-green);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	/* 说明文：原来那句「Nivel VIP n Detalles」下面挂的整段规则说明 */
	.vp-hero-desc {
		margin-top: 14rpx;
		color: rgba(255, 255, 255, 0.92);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.5;
	}

	/* 台座 + 宝箱：整组放进 hero，靠「环境光 + 接触阴影」把它压进背景，
	   不做任何外发光描边——加了就像贴纸贴在光带上 */
	.vp-hero-stage {
		position: absolute;
		right: 0;
		bottom: 0;
		width: 360rpx;
		height: 320rpx;
		z-index: 1;
		pointer-events: none;
	}

	.vp-hero-pad {
		position: absolute;
		right: 24rpx;
		bottom: 10rpx;
		width: 250rpx;
		height: 52rpx;
		border-radius: 50%;
		background: radial-gradient(50% 50% at 50% 50%, rgba(25, 233, 120, 0.42) 0%, rgba(25, 233, 120, 0.13) 54%, rgba(25, 233, 120, 0) 100%);
		filter: blur(2rpx);
	}

	/* 接触阴影：礼盒底部压出来的那圈暗，边缘完全化开，宝箱才像「落」在光圈上 */
	.vp-hero-contact {
		position: absolute;
		right: 54rpx;
		bottom: 30rpx;
		width: 180rpx;
		height: 40rpx;
		border-radius: 50%;
		background: radial-gradient(50% 50% at 50% 50%, rgba(2, 12, 8, 0.55) 0%, rgba(2, 12, 8, 0.22) 48%, rgba(2, 12, 8, 0) 100%);
	}

	/* 宝箱：inviteBoxGift（绿盒 + 金丝带）原图四周留白大（左右各约 26%、下方留 25%），
	   按 aspectFit 直接塞进 hero 会把礼盒缩得很小。这里把图放大到 533×355rpx，再用
	   负的 right/bottom 把空白部分甩到 hero 外，由 hero 的 overflow:hidden 裁掉——
	   结果礼盒本体约 200×222rpx，正放，底沿正好压在下面那块台座光斑上。
	   filter 只降亮度/饱和、不加外发光；底部用 mask 化开，礼盒下沿「溶」进光圈里 */
	.vp-hero-chest {
		position: absolute;
		right: -110rpx;
		bottom: -49rpx;
		width: 533rpx;
		height: 355rpx;
		filter: brightness(0.9) saturate(0.86) contrast(0.97);
		-webkit-mask-image: linear-gradient(180deg, #000 0%, #000 80%, rgba(0, 0, 0, 0.74) 92%, rgba(0, 0, 0, 0) 100%);
		mask-image: linear-gradient(180deg, #000 0%, #000 80%, rgba(0, 0, 0, 0.74) 92%, rgba(0, 0, 0, 0) 100%);
	}

	/* 环境光：只用纯径向（四边全透明，不会有硬边）在光圈位置补一层绿雾，
	   让礼盒看着是「站在光里」，而不是贴上去的 */
	.vp-hero-light {
		position: absolute;
		inset: 0;
		z-index: 3;
		background:
			radial-gradient(48% 54% at 67% 50%, rgba(14, 74, 50, 0.2) 0%, rgba(14, 74, 50, 0.07) 56%, rgba(14, 74, 50, 0) 82%),
			radial-gradient(62% 56% at 57% 94%, rgba(25, 233, 120, 0.16) 0%, rgba(25, 233, 120, 0.05) 50%, rgba(25, 233, 120, 0) 82%);
		pointer-events: none;
	}

	/* 等级切换：自己横向滚动（原生 overflow，不用 scroll-view —— 本页不是 uni-app，
	   scroll-view 只是普通标签，既不能滚也控制不了 scrollLeft） */
	.vp-tabs-wrap {
		margin-top: 22rpx;
		overflow-x: auto;
		overflow-y: hidden;
		-webkit-overflow-scrolling: touch;
		scrollbar-width: none;
	}

	.vp-tabs-wrap::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.vp-tabs {
		display: flex;
		align-items: center;
		gap: 6rpx;
		box-sizing: border-box;
		width: max-content;
		min-width: 100%;
		padding: 4rpx;
		border-radius: 38rpx;
		background: #22272C;
	}

	.vp-tab {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1 0 auto;
		gap: 8rpx;
		box-sizing: border-box;
		min-width: 168rpx;
		height: 64rpx;
		padding: 0 22rpx;
		border-radius: 14rpx;
	}

	.vp-tab-text {
		color: var(--vp-ink);
		font-size: 26rpx;
		font-weight: 700;
		line-height: 1;
	}

	.vp-tab.is-active {
		background: linear-gradient(180deg, rgba(25, 233, 120, 0.2) 0%, rgba(25, 233, 120, 0.1) 100%);
		box-shadow: inset 0 0 0 1rpx rgba(25, 233, 120, 0.24);
	}

	.vp-tab.is-active .vp-tab-text {
		color: var(--vp-green);
	}

	.vp-tab-dot {
		width: 8rpx;
		height: 8rpx;
		border-radius: 50%;
		background: var(--vp-green);
		box-shadow: 0 0 10rpx 2rpx rgba(25, 233, 120, 0.7);
	}

	.vp-tabs-skeleton {
		display: flex;
		gap: 6rpx;
	}

	.vp-tab-skeleton {
		width: 168rpx;
		height: 64rpx;
		border-radius: 14rpx;
		background: rgba(255, 255, 255, 0.05);
	}

	/* ── 权益卡 ───────────────────────────────────────────── */
	.vp-card {
		overflow: hidden;
		margin-top: 22rpx;
		border-radius: 16rpx;
		background: linear-gradient(180deg, var(--vp-card-top) 0%, var(--vp-card-bottom) 52%, var(--vp-card-bottom) 100%);
	}

	.vp-card-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 20rpx 23rpx;
		border-bottom: 1rpx solid rgba(255, 255, 255, 0.04);
		background: rgba(255, 255, 255, 0.03);
	}

	.vp-card-title {
		color: #FFFFFF;
		font-size: 31rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.vp-help {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 40rpx;
		height: 40rpx;
		margin: -6rpx -6rpx -6rpx 0;
		border: 1rpx solid rgba(179, 184, 193, 0.45);
		border-radius: 50%;
	}

	.vp-help-mark {
		color: rgba(179, 184, 193, 0.9);
		font-size: 25rpx;
		font-weight: 700;
		line-height: 1;
	}

	.vp-card-body {
		display: flex;
		align-items: center;
		gap: 18rpx;
		padding: 20rpx 23rpx 0;
	}

	.vp-card-art {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 154rpx;
		height: 154rpx;
	}

	.vp-card-img {
		width: 150rpx;
		height: 150rpx;
	}

	.vp-card-rows {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		flex: 1;
		min-width: 0;
	}

	.vp-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 14rpx;
	}

	.vp-row-label {
		flex-shrink: 0;
		color: var(--vp-ink);
		font-size: 23rpx;
		font-weight: 500;
		line-height: 1.5;
	}

	.vp-row-value {
		color: #FFFFFF;
		font-size: 23rpx;
		font-weight: 600;
		line-height: 1.5;
		text-align: right;
		word-break: break-word;
	}

	.vp-card-foot {
		display: flex;
		justify-content: flex-end;
		padding: 16rpx 23rpx 22rpx;
	}

	/* 底部胶囊：参考页那颗「🔒 VIP 5 para desbloquear」的同款形状 */
	.vp-chip {
		display: flex;
		align-items: center;
		gap: 8rpx;
		box-sizing: border-box;
		height: 54rpx;
		padding: 0 20rpx;
		border-radius: 12rpx;
		background: var(--vp-chip);
	}

	.vp-chip-text {
		color: var(--vp-ink);
		font-size: 24rpx;
		font-weight: 700;
		line-height: 1;
	}

	.vp-chip.is-primary {
		background: linear-gradient(180deg, rgba(25, 233, 120, 0.22) 0%, rgba(25, 233, 120, 0.12) 100%);
		box-shadow: inset 0 0 0 1rpx rgba(25, 233, 120, 0.4);
	}

	.vp-chip.is-primary .vp-chip-text {
		color: var(--vp-green);
	}

	/* ── 规则 ─────────────────────────────────────────────── */
	.vp-rules {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
		padding: 22rpx 23rpx 26rpx;
	}

	.vp-rule {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
	}

	.vp-rule-bullet {
		flex-shrink: 0;
		width: 8rpx;
		height: 8rpx;
		margin-top: 12rpx;
		border-radius: 50%;
		background: rgba(25, 233, 120, 0.7);
	}

	.vp-rule-text {
		flex: 1;
		color: rgba(179, 184, 193, 0.92);
		font-size: 23rpx;
		line-height: 1.6;
	}

	/* ── 空态 ─────────────────────────────────────────────── */
	.vp-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 20rpx;
		padding: 70rpx 0;
	}

	.vp-empty-text {
		color: rgba(179, 184, 193, 0.7);
		font-size: 26rpx;
	}

	.vp-empty-btn {
		padding: 14rpx 40rpx;
		border-radius: 40rpx;
		background: var(--vp-green-dim);
	}

	.vp-empty-btn-text {
		color: var(--vp-green);
		font-size: 25rpx;
		font-weight: 600;
	}

	.vp-bottom-pad {
		height: calc(60rpx + env(safe-area-inset-bottom));
	}

	/* ── 说明面板 ─────────────────────────────────────────── */
	.vp-sheet-mask {
		position: fixed;
		inset: 0;
		z-index: 400;
		display: flex;
		align-items: flex-end;
		background: rgba(0, 0, 0, 0.52);
		animation: vp-fade 0.2s ease both;
	}

	.vp-sheet {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 100%;
		padding: 18rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
		border-radius: 28rpx 28rpx 0 0;
		background: linear-gradient(180deg, #232A31 0%, #191E23 100%);
		animation: vp-slide-up 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.vp-sheet-grip {
		align-self: center;
		width: 72rpx;
		height: 8rpx;
		margin-bottom: 24rpx;
		border-radius: 8rpx;
		background: rgba(255, 255, 255, 0.16);
	}

	.vp-sheet-title {
		color: #FFFFFF;
		font-size: 32rpx;
		font-weight: 700;
		line-height: 1.3;
	}

	.vp-sheet-text {
		margin-top: 16rpx;
		color: rgba(179, 184, 193, 0.92);
		font-size: 25rpx;
		line-height: 1.7;
	}

	.vp-sheet-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
		margin-top: 32rpx;
		border-radius: 16rpx;
		background: linear-gradient(180deg, #20F183 0%, #19E978 100%);
	}

	.vp-sheet-btn-text {
		color: #0B221A;
		font-size: 29rpx;
		font-weight: 700;
	}

	@keyframes vp-fade {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	@keyframes vp-slide-up {
		from { transform: translateY(100%); }
		to { transform: translateY(0); }
	}

	/* =====================================================================
	 * 弹层骨架（popup 模式，宿主页就地挂载）
	 *   本页没有 @import campaign-detail.css（自带一整套绿系样式），所以
	 *   .campaign-layer / .layer-mask / .sheet-page 这套骨架得在这里补齐。
	 *   缺了它 = 面板留在文档流里、只有 fixed 的页头浮在首页上，看着像
	 *   「VIP 详情不见了，只剩一个标题」。骨架和 campaign-detail.css 保持
	 *   一致（0.34s 滑出 / 0.2s 退场，和组件里 200ms 定时器对齐）。
	 * ===================================================================== */
	.campaign-layer.is-popup {
		position: fixed;
		inset: 0;
		/* 压过首页 PWA 安装条（101）和 tabbar */
		z-index: 300;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		background: rgba(0, 0, 0, 0.55);
		animation: vp-layer-in 0.24s ease both;
	}

	.campaign-layer.is-popup .layer-mask {
		position: absolute;
		inset: 0;
		z-index: 0;
	}

	.campaign-layer.is-popup .sheet-page {
		position: relative;
		z-index: 1;
		width: 100%;
		height: var(--real-vh, 100dvh);
		min-height: 0;
		animation: vp-sheet-in 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
		will-change: transform;
	}

	.campaign-layer.is-popup.is-closing {
		animation: vp-layer-out 0.2s ease both;
	}

	.campaign-layer.is-popup.is-closing .sheet-page {
		animation: vp-sheet-out 0.2s cubic-bezier(0.4, 0, 1, 1) both;
	}

	@keyframes vp-layer-in {
		from { background: rgba(0, 0, 0, 0); }
		to { background: rgba(0, 0, 0, 0.55); }
	}

	@keyframes vp-layer-out {
		from { background: rgba(0, 0, 0, 0.55); }
		to { background: rgba(0, 0, 0, 0); }
	}

	@keyframes vp-sheet-in {
		from { transform: translateY(100%); }
		to { transform: translateY(0); }
	}

	@keyframes vp-sheet-out {
		from { transform: translateY(0); }
		to { transform: translateY(100%); }
	}
</style>
