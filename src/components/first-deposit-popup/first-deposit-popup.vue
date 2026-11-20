<template>
	<view v-if="visible" class="fdp-mask" :style="maskStyle" @tap="onMaskTap">
		<!-- fit 层只负责整体缩放：设计稿是按 750rpx 宽算死的，屏幕更矮/更宽时
		     由 JS 算出一个 scale 等比缩小，保证整块（礼盒 + 卡片 + 按钮）都在一屏内 -->
		<view class="fdp-fit" :style="fitStyle">
		<!-- 舞台按参考页的 364×385 设计尺寸换算成 rpx（系数 750/364），
		     所有子元素都用绝对定位，坐标与参考实现一一对应 -->
		<view class="fdp-pop" @tap.stop>
			<view class="fdp-stage">
				<!-- 礼盒背后的放射光（素材 gift-h5-bg.avif） -->
				<image class="fdp-gift-bg" src="/static/home/shouchong/h5-gift-bg.avif" mode="scaleToFill"></image>
				<!-- 礼盒本体（素材 gift.png） -->
				<image class="fdp-gift" src="/static/home/shouchong/gift.avif" mode="aspectFit"></image>

				<!-- 毛玻璃面板：rgba(240,255,203,0.3) + blur(4px)，压在卡片底图上 -->
				<view class="fdp-panel"></view>

				<!-- 标题：西语直接用运营烧字图 tit-es.png（设计稿就是这张图），
				     其它语种没有对应素材，才回落到文案 + 描边 -->
				<image
					v-if="useSpanishArt"
					class="fdp-title-art"
					src="/static/home/shouchong/tit-es.png"
					mode="scaleToFill"
				></image>
				<text v-else class="fdp-title">{{ $t('home.firstDepositPopup.title') }}</text>

				<!-- 右上角：规则 / 关闭 -->
				<view class="fdp-topbar">
					<view class="fdp-icon-btn" @tap.stop="goDetail">
						<svg class="fdp-icon-q" viewBox="0 0 8 12" fill="none" aria-hidden="true">
							<path
								d="M2.77647 7.83896C2.44706 5.39221 5.78824 4.84675 5.78824 3.33507C5.78824 2.38442 5.03529 1.85455 3.79608 1.85455C2.83922 1.85455 2.0549 2.29091 1.28627 3.08571L0 1.91688C1.00392 0.763636 2.38431 0 4.06275 0C6.33726 0 8 1.05974 8 3.13247C8 5.40779 4.56471 5.68831 4.81569 7.83896H2.77647ZM3.81177 12C2.99608 12 2.41569 11.4234 2.41569 10.613C2.41569 9.8026 3.01177 9.24156 3.81177 9.24156C4.59608 9.24156 5.19216 9.8026 5.19216 10.613C5.19216 11.4234 4.59608 12 3.81177 12Z"
								fill="currentColor"
							/>
						</svg>
					</view>
					<view class="fdp-icon-btn" @tap.stop="emitClose">
						<svg class="fdp-icon-x" viewBox="0 0 22.13335 22.13334" fill="none" aria-hidden="true">
							<path
								d="M0.68131 0.675872C1.58985 -0.225356 3.06167 -0.225225 3.97029 0.675872L11.2555 7.90361L18.1629 1.05346C19.0712 0.153196 20.5434 0.15337 21.4519 1.05346C22.3605 1.95493 22.3605 3.41786 21.4519 4.31933L14.5473 11.1667L21.2474 17.8139C22.1556 18.7154 22.1557 20.1784 21.2474 21.0798C20.3388 21.9811 18.8642 21.9809 17.9555 21.0798L11.2555 14.4325L4.17762 21.4574C3.26909 22.3588 1.79731 22.3585 0.888646 21.4574C-0.0199905 20.5559 -0.0199905 19.0958 0.888646 18.1943L7.96648 11.1695L0.68131 3.93892C-0.226991 3.03742 -0.227215 1.57723 0.68131 0.675872Z"
								fill="currentColor"
							/>
						</svg>
					</view>
				</view>

				<!-- VIP 等级页签：当前等级可点，更高等级带锁（与参考实现一致） -->
				<view class="fdp-tabs">
					<scroll-view scroll-x :show-scrollbar="false" class="fdp-tabs-scroll">
						<view class="fdp-tabs-row">
							<view
								v-for="tab in vipTabs"
								:key="'vip-' + tab"
								:class="['fdp-tab', { 'is-active': tab === vipLevel }]"
								@tap.stop="selectVip(tab)"
							>
								<text class="fdp-tab-text">VIP{{ tab }}</text>
								<svg v-if="tab > vipLevel" class="fdp-tab-lock" viewBox="0 0 24 24" fill="none" aria-hidden="true">
									<path
										d="M20 10.5H3.5C2.67 10.5 2 11.17 2 12V21C2 22.66 3.34 24 5 24H18.5C20.16 24 21.5 22.66 21.5 21V12C21.5 11.17 20.83 10.5 20 10.5Z"
										fill="currentColor"
									/>
									<path
										d="M7.93 6.75C7.93 4.68 9.61 3 11.68 3C13.75 3 15.43 4.68 15.43 6.75V9H18.5V6.75C18.5 3.02 15.48 0 11.75 0C8.02 0 5 3.02 5 6.75V9H7.93V6.75Z"
										fill="currentColor"
									/>
								</svg>
							</view>
						</view>
					</scroll-view>
				</view>

				<!-- 卡片左右散落的金币（装饰，与参考坐标一致） -->
				<image class="fdp-coin fdp-coin-l" src="/static/home/shouchong/coin-l.avif" mode="scaleToFill"></image>
				<image class="fdp-coin fdp-coin-r" src="/static/home/shouchong/coin-l.avif" mode="scaleToFill"></image>

				<!-- 档位列表：卡内固定区域的滚动区（高度由 CSS 撑到卡底），6 档以上在卡内滚动 -->
				<view class="fdp-list">
					<view class="fdp-rows">
						<view v-for="(tier, index) in tiers" :key="tier.key" class="fdp-row" @tap.stop="selectTier(tier)">
							<view :class="['fdp-row-bg', { 'is-selected': isSelected(tier) }]">
								<view class="fdp-row-inner">
									<view class="fdp-cell fdp-cell-deposit">
										<text class="fdp-label">{{ $t('home.firstDepositPopup.deposit') }}</text>
										<text class="fdp-value">{{ money(tier.deposit) }}</text>
									</view>
									<text class="fdp-plus">+</text>
									<view class="fdp-cell fdp-cell-bonus">
										<text class="fdp-label">{{ $t('home.firstDepositPopup.bonusLabel') }}</text>
										<text class="fdp-value">{{ money(tier.bonus) }}</text>
									</view>
									<view class="fdp-total-wrap">
										<view class="fdp-total">
											<text class="fdp-total-label">{{ $t('home.firstDepositPopup.totalReceived') }}</text>
											<text class="fdp-total-value">{{ money(tier.total) }}</text>
										</view>
									</view>
								</view>
							</view>

							<!-- Caliente 炸标：贴在推荐档左上角，向上探出行外 -->
							<template v-if="index === hotIndex">
								<image
									v-if="useSpanishArt"
									class="fdp-hot"
									src="/static/home/shouchong/ht-es.avif"
									mode="aspectFit"
								></image>
								<!-- 非西语种没有烧字素材，用同样尺寸的橙色小标签兜底 -->
								<view v-else class="fdp-hot fdp-hot-fallback">
									<text class="fdp-hot-text">{{ $t('home.firstDepositPopup.hot') }}</text>
								</view>
							</template>
						</view>
					</view>
				</view>
			</view>

			<!-- CTA 在卡片外：参考实现 top 466px（卡片高 385），即卡底下方 81px -->
			<view class="fdp-cta" @tap.stop="goRecharge">
				<text class="fdp-cta-text">{{ $t('home.firstDepositPopup.cta') }}</text>
			</view>
		</view>
		</view>
	</view>
</template>

<script>
	import { getLocale } from '@/i18n/index.js'
	import { getAuthSession } from '@/utils/auth-storage.js'
	import { getVipLever } from '@/api/promotions.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { openRecharge } from '@/utils/recharge-sheet.js'
	import { parseActivityParams, saveActivityDetailContext, saveRechargePrefillAmount } from '@/utils/activity-detail-context.js'

	/* 首充弹窗：结构、坐标、配色全部取自参考实现（static_activity/65_vip-first-deposit/x04-gold）。
	   设计尺寸 364×385，换算 rpx 的系数是 750/364 ≈ 2.0604，注释里保留原始 px 便于对照。 */
	const MAX_VIP = 15
	/* 设计稿整块尺寸（rpx 口径）与缩放上限 */
	const DESIGN_WIDTH = 750
	const DESIGN_HEIGHT = 1241
	const MAX_BOX_WIDTH = 460

	function isSpanishLocale() {
		return /^es/i.test(String(getLocale() || ''))
	}

	export default {
		name: 'FirstDepositPopup',
		props: {
			visible: { type: Boolean, default: false },
			activity: { type: Object, default: null }
		},
		data() {
			return {
				selectedDeposit: null,
				vipLevel: 2,
				vipLevelLoaded: false,
				/* 整块弹窗的等比缩放系数：设计稿按 750rpx 宽 + 1241rpx 高排的，
				   屏幕比例不一致时靠它把整块缩到一屏内（不再出现上下被裁） */
				scale: 1,
				/* 视口尺寸（px）：遮罩直接按它铺满，避开 100vh 在移动端浏览器里的地址栏误差 */
				viewW: 0,
				viewH: 0
			}
		},
		computed: {
			maskStyle() {
				if (!this.viewW || !this.viewH) return {}
				return { width: `${this.viewW}px`, height: `${this.viewH}px` }
			},
			fitStyle() {
				return { transform: `scale(${this.scale})` }
			},
			useSpanishArt() {
				return isSpanishLocale()
			},
			/* 当前等级起、到 VIP15 的页签（参考实现就是 VIP2 可点、3 以上带锁） */
			vipTabs() {
				const start = Math.max(1, Math.min(MAX_VIP, Number(this.vipLevel) || 2))
				const list = []
				for (let n = start; n <= MAX_VIP; n++) list.push(n)
				return list
			},
			/* 后端 params 每条档位：depositAmountLimit / rewardMoney / modelType(2=百分比) */
			allTiers() {
				return parseActivityParams(this.activity && this.activity.params)
					.map((item, index) => {
						const deposit = Number(item && item.depositAmountLimit)
						const reward = Number(item && item.rewardMoney)
						const isPercent = Number(item && item.modelType) === 2
						const bonus = isPercent ? deposit * reward / 100 : reward
						return {
							key: `${deposit}-${reward}-${index}`,
							deposit,
							bonus,
							total: deposit + bonus
						}
					})
					.filter((tier) => Number.isFinite(tier.deposit) && tier.deposit > 0 && Number.isFinite(tier.bonus) && tier.bonus >= 0)
					.sort((left, right) => left.deposit - right.deposit)
			},
			tiers() {
				return this.allTiers
			},
			/* 推荐档（挂 Caliente 炸标）：第二档，与参考实现一致 */
			hotIndex() {
				if (!this.tiers.length) return -1
				return Math.min(1, this.tiers.length - 1)
			},
			selectedTier() {
				const selected = Number(this.selectedDeposit)
				return this.tiers.find((tier) => Number(tier.deposit) === selected) || this.tiers[this.hotIndex] || this.tiers[0] || null
			}
		},
		watch: {
			visible(next) {
				if (next) this.onOpen()
			},
			tiers() {
				if (!this.tiers.length) return
				const exists = this.tiers.some((tier) => Number(tier.deposit) === Number(this.selectedDeposit))
				if (!exists) {
					const hot = this.tiers[this.hotIndex] || this.tiers[0]
					this.selectedDeposit = Number(hot && hot.deposit) || null
				}
			}
		},
		mounted() {
			this.updateScale()
			this.onViewportChange = () => this.updateScale()
			uni.onWindowResize && uni.onWindowResize(this.onViewportChange)
		},
		beforeDestroy() {
			uni.offWindowResize && this.onViewportChange && uni.offWindowResize(this.onViewportChange)
		},
		methods: {
			onOpen() {
				const hot = this.tiers[this.hotIndex] || this.tiers[0]
				if (!this.selectedDeposit && hot) this.selectedDeposit = Number(hot.deposit) || null
				this.updateScale()
				this.loadVipLevel()
			},
			/* 等比缩放：设计稿整块 750rpx 宽 × 1241rpx 高（礼盒探出 190 + 卡片 793 + 按钮 91 + 间距 167）。
			   取"高度放得下"和"宽度不超上限"两个约束里更小的那个，任何屏幕都能整块看见。 */
			updateScale() {
				let vw = 375
				let vh = 667
				try {
					const info = uni.getSystemInfoSync() || {}
					vw = Number(info.windowWidth) || vw
					vh = Number(info.windowHeight) || vh
				} catch (err) {}
				const designH = vw * DESIGN_HEIGHT / DESIGN_WIDTH
				const byHeight = (vh * 0.94) / designH
				const byWidth = MAX_BOX_WIDTH / vw
				const next = Math.min(1, byHeight, byWidth)
				this.viewW = vw
				this.viewH = vh
				this.scale = Math.max(0.2, Math.round(next * 1000) / 1000)
			},
			loadVipLevel() {
				if (this.vipLevelLoaded) return
				const session = getAuthSession()
				if (!session || !session.token) return
				this.vipLevelLoaded = true
				getVipLever()
					.then((data) => {
						const info = data || {}
						const level = Number(
							info.vip_lever != null ? info.vip_lever
								: info.vipLever != null ? info.vipLever
									: info.lever
						)
						if (Number.isFinite(level) && level > 0) this.vipLevel = Math.min(MAX_VIP, level)
					})
					.catch(() => {})
			},
			selectVip(tab) {
				// 更高等级带锁，点击无反应（与参考实现一致）
				if (Number(tab) > Number(this.vipLevel)) return
			},
			selectTier(tier) {
				if (!tier) return
				this.selectedDeposit = Number(tier.deposit)
			},
			isSelected(tier) {
				return !!tier && Number(tier.deposit) === Number(this.selectedTier && this.selectedTier.deposit)
			},
			money(value) {
				const amount = Number(value || 0)
				return '$ ' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
			},
			onMaskTap() {
				this.emitClose()
			},
			emitClose() {
				this.$emit('close')
			},
			goDetail() {
				this.$emit('close')
				if (this.activity) saveActivityDetailContext('first-deposit', this.activity)
				navigateToWithProgress({ url: '/activity/first-deposit' })
			},
			goRecharge() {
				const tier = this.selectedTier
				this.$emit('close')
				const session = getAuthSession()
				if (!session || !session.token) {
					navigateToWithProgress({ url: '/auth?mode=register' })
					return
				}
				if (tier) saveRechargePrefillAmount(tier.deposit)
				openRecharge()
			}
		}
	}
</script>

<style scoped>
	.fdp-mask {
		position: fixed;
		top: 50%;
		left: 50%;
		z-index: 900;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		/* 用视口单位 + 中心定位，避免被外层（有 transform/padding 的祖先）收窄 */
		width: 100vw;
		height: 100vh;
		height: 100dvh;
		transform: translate(-50%, -50%);
		overflow: hidden;
		padding: 0;
		background: rgba(3, 6, 3, 0.62);
	}

	/* 缩放层：只负等比缩放，不改内部任何坐标 */
	.fdp-fit {
		position: relative;
		flex: none;
		width: 100%;
		max-width: 750rpx;
		transform-origin: center center;
	}

	/* 整个弹窗：卡片 385px + 礼盒探出 92.37px + 按钮区 125px */
	.fdp-pop {
		position: relative;
		width: 100%;
		margin: 0 auto;
		/* 给礼盒留出探出卡片的高度（-92.37px） */
		padding-top: 190rpx;
		animation: fdpPopIn 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes fdpPopIn {
		from { opacity: 0; transform: translateY(24rpx) scale(0.96); }
		to { opacity: 1; transform: translateY(0) scale(1); }
	}

	/* ── 卡片本体：h5-bg.avif 拉伸铺满 364×385 ── */
	.fdp-stage {
		position: relative;
		width: 100%;
		height: 793rpx;
		background-image: url('/static/home/shouchong/h5-bg.avif');
		background-size: 100% 100%;
		background-repeat: no-repeat;
	}

	/* ── 礼盒与放射光 ── */
	/* gift-h5-bg.avif：364×212，top -92.37px */
	.fdp-gift-bg {
		position: absolute;
		top: -190rpx;
		left: 50%;
		z-index: 1;
		width: 100%;
		height: 437rpx;
		transform: translateX(-50%);
		pointer-events: none;
	}

	/* gift.png：232×171，top -85.85px */
	.fdp-gift {
		position: absolute;
		top: -177rpx;
		left: 50%;
		z-index: 2;
		width: 478rpx;
		height: 352rpx;
		transform: translateX(-50%);
		pointer-events: none;
	}

	/* ── 毛玻璃面板：316×324，top 35.91px ── */
	.fdp-panel {
		position: absolute;
		top: 74rpx;
		left: 50%;
		z-index: 3;
		width: 651rpx;
		height: 668rpx;
		transform: translateX(-50%);
		border-radius: 31rpx;
		background: rgba(240, 255, 203, 0.3);
		backdrop-filter: blur(8rpx);
		-webkit-backdrop-filter: blur(8rpx);
	}

	/* ── 标题：266×36，top 21.63px ── */
	.fdp-title-art {
		position: absolute;
		top: 45rpx;
		left: 50%;
		z-index: 4;
		width: 548rpx;
		height: 74rpx;
		transform: translateX(-50%);
	}

	/* 非西语种的文字兜底：金色 + 深棕描边，尺寸对齐素材 */
	.fdp-title {
		position: absolute;
		top: 45rpx;
		left: 50%;
		z-index: 4;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 548rpx;
		height: 74rpx;
		transform: translateX(-50%);
		color: #FFD54A;
		font-size: 40rpx;
		font-weight: 900;
		line-height: 1;
		text-align: center;
		text-shadow:
			0 2rpx 0 #5A2E00, 0 -2rpx 0 #5A2E00, 2rpx 0 0 #5A2E00, -2rpx 0 0 #5A2E00,
			2rpx 2rpx 0 #5A2E00, -2rpx 2rpx 0 #5A2E00, 2rpx -2rpx 0 #5A2E00, -2rpx -2rpx 0 #5A2E00,
			0 0 6rpx rgba(255, 255, 255, 0.8);
	}

	/* ── 右上角按钮：24×24，top -79.5px，right -0.89px ── */
	.fdp-topbar {
		position: absolute;
		top: -164rpx;
		right: -2rpx;
		z-index: 6;
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.fdp-icon-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 49rpx;
		height: 49rpx;
		border-radius: 8rpx;
		background: rgba(255, 255, 255, 0.16);
		color: #FFFFFF;
	}

	.fdp-icon-q {
		width: 16rpx;
		height: 25rpx;
	}

	.fdp-icon-x {
		width: 21rpx;
		height: 21rpx;
	}

	/* ── VIP 页签：轨道 300×36，top 61px ── */
	.fdp-tabs {
		position: absolute;
		top: 126rpx;
		left: 50%;
		z-index: 4;
		width: 618rpx;
		height: 74rpx;
		transform: translateX(-50%);
		box-sizing: border-box;
		border-radius: 16rpx;
		background: rgba(18, 56, 36, 0.6);
	}

	.fdp-tabs-scroll {
		width: 100%;
		height: 74rpx;
		box-sizing: border-box;
		padding: 8rpx;
		white-space: nowrap;
	}

	.fdp-tabs-row {
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
		height: 58rpx;
	}

	.fdp-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		gap: 4rpx;
		box-sizing: border-box;
		height: 58rpx;
		min-width: 140rpx;
		padding: 0 21rpx;
		border: 2rpx solid transparent;
		border-radius: 12rpx;
		color: #FFF8DA;
		font-weight: 600;
	}

	.fdp-tab.is-active {
		border-color: rgba(255, 254, 251, 0.26);
		background: rgba(78, 213, 48, 0.6);
		color: #FFE439;
		font-weight: 900;
	}

	.fdp-tab-text {
		font-size: 27rpx;
		line-height: 33rpx;
		white-space: nowrap;
	}

	.fdp-tab-lock {
		width: 21rpx;
		height: 21rpx;
		flex: none;
	}

	/* ── 装饰金币：18×17，left 3 / top 191，right 344 / top 276 ── */
	.fdp-coin {
		position: absolute;
		z-index: 4;
		width: 37rpx;
		height: 35rpx;
		pointer-events: none;
	}

	.fdp-coin-l {
		top: 394rpx;
		left: 6rpx;
	}

	.fdp-coin-r {
		top: 569rpx;
		left: 709rpx;
	}

	/* ── 档位列表：300×248，top 105px，底部与卡内边缘留 66rpx ── */
	.fdp-list {
		position: absolute;
		top: 216rpx;
		bottom: 66rpx;
		left: 50%;
		z-index: 5;
		width: 618rpx;
		height: auto;
		transform: translateX(-50%);
		/* 用普通 div 的滚动，比 scroll-view 在 H5 上更可控：超出卡片的部分一定被裁掉 */
		overflow-y: auto;
		overflow-x: hidden;
		-webkit-overflow-scrolling: touch;
		overscroll-behavior: contain;
	}

	.fdp-list::-webkit-scrollbar {
		width: 0;
		height: 0;
	}

	.fdp-rows {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	/* 行：56px 高，满宽 */
	.fdp-row {
		position: relative;
		display: flex;
		flex: none;
		width: 100%;
		height: 115rpx;
	}

	/* 白底：宽 100%、圆角 8px */
	.fdp-row-bg {
		position: relative;
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		border-radius: 16rpx;
		background: #FFFFFF;
		transition: box-shadow 140ms ease;
	}

	/* 选中提示：只加一圈极细的绿描边，参考图里四行同色 */
	.fdp-row-bg.is-selected {
		box-shadow: inset 0 0 0 3rpx rgba(120, 214, 78, 0.85);
	}

	.fdp-row-inner {
		display: flex;
		align-items: center;
		width: 100%;
		height: 100%;
	}

	.fdp-cell {
		display: flex;
		flex-direction: column;
		justify-content: center;
		box-sizing: border-box;
		height: 100%;
		gap: 4rpx;
		padding-left: 16rpx;
	}

	/* Depositar：98px 宽 */
	.fdp-cell-deposit {
		width: 202rpx;
	}

	/* Bonos：74px 宽 */
	.fdp-cell-bonus {
		width: 152rpx;
	}

	.fdp-label {
		color: #5F8F74;
		font-size: 21rpx;
		line-height: 25rpx;
		font-weight: 600;
		white-space: nowrap;
	}

	.fdp-value {
		color: #363635;
		font-size: 25rpx;
		line-height: 33rpx;
		font-weight: 900;
		white-space: nowrap;
	}

	.fdp-plus {
		flex: none;
		color: #363635;
		font-size: 33rpx;
		line-height: 49rpx;
		font-weight: 900;
	}

	.fdp-total-wrap {
		display: flex;
		flex: 1;
		justify-content: flex-end;
		height: 100%;
		min-width: 0;
	}

	/* Total Recibido：最小 110px 宽的绿色块，右边缘与白底齐平 */
	.fdp-total {
		display: flex;
		flex-direction: column;
		justify-content: center;
		box-sizing: border-box;
		height: 100%;
		min-width: 227rpx;
		gap: 4rpx;
		overflow: hidden;
		border-radius: 16rpx;
		padding-left: 16rpx;
		padding-right: 4rpx;
		background-image: url('/static/home/shouchong/bg-total-n.avif');
		background-size: 100% 100%;
		background-repeat: no-repeat;
	}

	.fdp-total-label {
		color: #FFFFFF;
		font-size: 21rpx;
		line-height: 29rpx;
		font-weight: 600;
		white-space: nowrap;
	}

	.fdp-total-value {
		color: #FFFC46;
		font-size: 29rpx;
		line-height: 41rpx;
		font-weight: 900;
		white-space: nowrap;
	}

	/* ── Caliente 炸标：25px 高，向上探出 9px ── */
	.fdp-hot {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 6;
		width: 190rpx;
		height: 52rpx;
		transform: translateY(-19rpx);
		pointer-events: none;
	}

	/* 非西语兜底：同尺寸的橙色小标签 */
	.fdp-hot-fallback {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: auto;
		min-width: 120rpx;
		padding: 0 14rpx;
		border-radius: 8rpx;
		background: linear-gradient(90deg, #FF7A18 0%, #F03B0B 100%);
		box-shadow: 0 4rpx 8rpx rgba(0, 0, 0, 0.35);
	}

	.fdp-hot-text {
		color: #FFFFFF;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
	}

	/* ── CTA：200×44，卡底下方 81px ── */
	.fdp-cta {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 412rpx;
		height: 91rpx;
		margin: 167rpx auto 0;
		background-image: url('/static/home/shouchong/h5-btn.avif');
		background-size: 100% 104%;
		background-repeat: no-repeat;
	}

	.fdp-cta-text {
		color: #FFFFFF;
		font-size: 41rpx;
		line-height: 49rpx;
		font-weight: 800;
		text-shadow: 0 2rpx 2rpx #0F2A1E;
	}
</style>
