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
					class="fdp-title-art"
					src="/static/home/shouchong/tit-es.png"
					mode="scaleToFill"
				></image>

				<!-- 右上角：规则 / 关闭 -->
				<view class="fdp-topbar">
					<view class="fdp-icon-btn" @tap.stop="openRules">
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
									class="fdp-hot"
									src="/static/home/shouchong/ht-es.avif"
									mode="scaleToFill"
								></image>
							</template>
						</view>
					</view>
				</view>
			</view>

			<!-- CTA 在卡片外，紧贴卡底下方（16rpx ≈ 8px，与线上参考实现一致） -->
			<view class="fdp-cta" @tap.stop="goRecharge">
				<text class="fdp-cta-text">{{ $t('home.firstDepositPopup.cta') }}</text>
			</view>
		</view>
		</view>

		<!-- 规则面板：从底部滑出，就地展示「领取与提现规则」，不再跳活动详情页。
		     必须放在 .fdp-fit 之外：那个层有 scale 变换，会把面板一起缩小，
		     底部面板要按真实视口宽度铺满 -->
		<first-deposit-rules-sheet
			:visible="rulesVisible"
			:tier="rulesTier"
			@close="rulesVisible = false"
		></first-deposit-rules-sheet>
	</view>
</template>

<script>
	import { getLocale } from '@/i18n/index.js'
	import { getAuthSession } from '@/utils/auth-storage.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { openRecharge } from '@/utils/recharge-sheet.js'
	import { parseActivityParams, saveRechargePrefillAmount } from '@/utils/activity-detail-context.js'
	import FirstDepositRulesSheet from './first-deposit-rules-sheet.vue'

	/* 首充弹窗：结构、坐标、配色全部取自参考实现（static_activity/65_vip-first-deposit/x04-gold）。
	   设计尺寸 364×385，换算 rpx 的系数是 750/364 ≈ 2.0604，注释里保留原始 px 便于对照。 */
	/* 设计稿整块尺寸（rpx 口径）。
	   弹窗尺寸不再写死：卡片按屏幕宽度等比缩放（屏大就大、屏小就小），
	   但左右始终留出固定比例的空隙，屏再宽也只放大到 MAX_BOX_WIDTH 为止。 */
	const DESIGN_WIDTH = 750
	/* 整块高度：礼盒探出 190 + 卡片 719 + 按钮间距 16 + 按钮 91 = 1016rpx */
	const DESIGN_HEIGHT = 1016
	/* 左右留白：每边 6% 屏宽，且不少于 16px（小屏也看得出边距） */
	const SIDE_GAP_RATIO = 0.06
	const MIN_SIDE_GAP = 16
	/* 视觉宽度上限：平板 / 桌面浏览器再宽也不再放大，避免出现巨型弹窗 */
	const MAX_BOX_WIDTH = 460

	function isSpanishLocale() {
		return /^es/i.test(String(getLocale() || ''))
	}

	export default {
		name: 'FirstDepositPopup',
		components: { FirstDepositRulesSheet },
		props: {
			visible: { type: Boolean, default: false },
			activity: { type: Object, default: null },
			// gameBaseSet.base：充值页同款档位来源（add_list + add_reward_firstDepoist_list）
			base: { type: Object, default: null }
		},
		data() {
			return {
				selectedDeposit: null,
				/* 规则面板（底部滑出）的开关：点右上角「?」打开 */
				rulesVisible: false,
				/* 整块弹窗的等比缩放系数：设计稿按 750rpx 宽 + 1016rpx 高排的，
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
				// scale 恰好为 1 时不要写 transform：即使 matrix(1,0,0,1,0,0) 也会新建
				// 层叠上下文，个别 iOS / Android WebView 版本会因此让卡内 overflow 滚动失效
				if (Math.abs(this.scale - 1) < 0.001) return {}
				return { transform: `scale(${this.scale})` }
			},
			useSpanishArt() {
				return isSpanishLocale()
			},
			/* 档位来源与充值页保持一致（用户要求「参考充值这块的」）：
			   1) 优先 gameBaseSet.base：add_list 是充值金额，add_reward_firstDepoist_list 是对应赠送，
			      两者按下标一一配对；两个字段可能是数组 / JSON 串 / 逗号分隔串，统一走 parseNumberList。
			   2) base 没配时回落 activity.params（depositAmountLimit / rewardMoney / modelType）。
			   这样只要充值页能显示档位，首充弹窗就能显示同一套，不再空白。 */
			allTiers() {
				const base = this.base || {}
				const amounts = this.parseNumberList(base.add_list)
				const rewards = this.parseNumberList(base.add_reward_firstDepoist_list)
				if (amounts.length) {
					return amounts
						.map((amount, index) => {
							const bonus = Number(rewards[index] || 0)
							return {
								key: `base-${amount}-${index}`,
								deposit: amount,
								bonus,
								total: amount + bonus,
								/* 充值页 add_reward_firstDepoist_list 是固定金额，不是百分比 */
								rewardMoney: bonus,
								modelType: 1,
								betAmountLimit: 0
							}
						})
						.filter((tier) => Number.isFinite(tier.deposit) && tier.deposit > 0 && Number.isFinite(tier.bonus) && tier.bonus >= 0)
						.sort((left, right) => left.deposit - right.deposit)
				}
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
							total: deposit + bonus,
							/* 规则面板要用：赠金打码倍数按档位配置，示例金额按档位折算 */
							rewardMoney: reward,
							modelType: Number(item && item.modelType) === 2 ? 2 : 1,
							betAmountLimit: Number(item && item.betAmountLimit) || 0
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
			},
			/* 传给规则面板的档位（口径对齐活动详情页：depositAmountLimit / rewardMoney / modelType / betAmountLimit） */
			rulesTier() {
				const tier = this.selectedTier
				if (!tier) return null
				return {
					depositAmountLimit: tier.deposit,
					rewardMoney: tier.rewardMoney,
					modelType: tier.modelType,
					betAmountLimit: tier.betAmountLimit
				}
			}
		},
		watch: {
			visible: {
				immediate: true,
				handler(next) {
					if (next) {
						this.onOpen()
						return
					}
					this.rulesVisible = false
				}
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
			this.teardownResize()
		},
		beforeUnmount() {
			// 项目是 Vue 3，beforeDestroy 不会触发；两个都留着兼容历史写法
			this.teardownResize()
		},
		methods: {
			teardownResize() {
				uni.offWindowResize && this.onViewportChange && uni.offWindowResize(this.onViewportChange)
				this.onViewportChange = null
			},
			onOpen() {
				const hot = this.tiers[this.hotIndex] || this.tiers[0]
				if (!this.selectedDeposit && hot) this.selectedDeposit = Number(hot.deposit) || null
				this.updateScale()
			},
			/* 自适应尺寸：卡片不写死宽度，跟着屏幕走。
			   设计稿整块是 750rpx 宽 × 1016rpx 高（礼盒探出 190 + 卡片 719 + 按钮 91 + 间距 16），
			   rpx 本身就等于 vw/750，所以只要算一个整体 scale：
			   - 宽度：视觉宽度 = min(屏宽 - 两侧留白, 460)，小屏两侧留 16px、大屏留 6%，
			     于是 375 屏约 330px、447 屏约 402px，屏越大弹窗越大且两边一定有空白；
			   - 高度：整块不超过可视高度的 94%（上下各留 3%），矮屏时按高度让步。 */
			updateScale() {
				let vw = 375
				let vh = 667
				try {
					const info = uni.getSystemInfoSync() || {}
					vw = Number(info.windowWidth) || vw
					vh = Number(info.windowHeight) || vh
				} catch (err) {}
				const designH = vw * DESIGN_HEIGHT / DESIGN_WIDTH
				const sideGap = Math.max(MIN_SIDE_GAP, vw * SIDE_GAP_RATIO)
				const targetW = Math.min(vw - sideGap * 2, MAX_BOX_WIDTH)
				const byWidth = targetW / vw
				const byHeight = (vh * 0.94) / designH
				const next = Math.min(byWidth, byHeight)
				this.viewW = vw
				this.viewH = vh
				this.scale = Math.max(0.2, Math.round(next * 1000) / 1000)
			},
			selectTier(tier) {
				if (!tier) return
				this.selectedDeposit = Number(tier.deposit)
			},
			isSelected(tier) {
				return !!tier && Number(tier.deposit) === Number(this.selectedTier && this.selectedTier.deposit)
			},
			// 与充值页 parseNumberList 同口径：数组 / JSON 串 / 逗号空格分隔串都兼容
			parseNumberList(value) {
				if (Array.isArray(value)) return value.map(Number).filter(Number.isFinite)
				if (value == null || value === '') return []
				if (typeof value === 'number') return [value]
				const text = String(value).trim()
				if (!text) return []
				try {
					const parsed = JSON.parse(text)
					if (Array.isArray(parsed)) return parsed.map(Number).filter(Number.isFinite)
				} catch (error) {}
				return text.split(/[,，\s|/]+/).map(Number).filter(Number.isFinite)
			},
			money(value) {
				const amount = Number(value || 0)
				return '$ ' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
			},
			onMaskTap() {
				this.emitClose()
			},
			emitClose() {
				this.rulesVisible = false
				this.$emit('close')
			},
			/* 「?」不再跳活动详情页（跳页会丢掉当前选中的档位），改为底部滑出规则面板 */
			openRules() {
				this.rulesVisible = true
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
		background: rgba(3, 4, 6, 0.62);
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
		/* 打开时 180ms 淡入。只做透明度：容器内部全是绝对定位 +
		   translateX(-50%) 的 rpx 坐标，任何整体 transform 都会让这些坐标一起动。 */
		animation: fdpPopIn 180ms ease-out both;
	}

	@keyframes fdpPopIn {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	/* ── 卡片本体：h5-bg.avif 拉伸铺满 364×349 ──
	   参考页是 364×385，高度里含 36px 的 VIP 页签区。页签去掉后必须把卡片同高收掉，
	   否则那 36px 会变成标题下方一条空带（"空白太多"）。
	   719 = 标题下 148 + 4 行 508 + 卡底 63（≈29px），这是确认过的版本，别再动。 */
	.fdp-stage {
		position: relative;
		width: 100%;
		height: 719rpx;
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

	/* ── 毛玻璃面板：316×324 宽 ──
	     参考实现是 rgba(240,255,203,.3)，但那套底图更亮；我们的卡底本身是深绿，
	     同样 30% 的米白叠上去会发灰发白（行间、最后一行下方都显脏），
	     所以这里只留一层极淡的提亮，保持"深绿通透"的观感。
	     底边（31rpx）要比档位列表底边（63rpx）**再低 32rpx**：
	     最后一行下方要能看到这块面板/深绿，行底才不像被刀切；4 档 6 档都成立。 */
	.fdp-panel {
		position: absolute;
		top: 74rpx;
		bottom: 41rpx;
		left: 50%;
		z-index: 3;
		width: 651rpx;
		transform: translateX(-50%);
		border-radius: 31rpx;
		background: rgba(240, 255, 203, 0.07);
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

	/* ── 档位列表：卡高 719 = 标题下 148 + 4 行 508 + 卡底 63 ──
	   可视区必须**正好 4 行**（4×115 + 3×16 = 508）：
	   - 小于 508：第 4 行被切一截；
	   - 大于 508：第 5 行会在第 4 行下方露出一条白边。
	   行下方的留白不靠这里做，而是让毛玻璃面板往下多探 32rpx（见 .fdp-panel）。 */
	.fdp-list {
		position: absolute;
		top: 148rpx;
		left: 50%;
		z-index: 5;
		box-sizing: border-box;
		width: 642rpx;
		height: 508rpx;
		/* 左右各 12rpx 的缓冲：overflow 的裁剪边界是 padding box，
		   炸标左边缘正好压在白底左边缘上，没有这点缓冲，素材最左侧一列会被裁掉。 */
		padding: 0 12rpx;
		transform: translateX(-50%);
		/* 用普通 div 的滚动，比 scroll-view 在 H5 上更可控：超出卡片的部分一定被裁掉。
		   touch-action 必须显式给 pan-y：父层有 transform 时，iOS/WebView 会把纵向滑动
		   当成页面手势，导致"滑不动 / 滑不到最底"。
		   scroll-snap 是"下方永远留空隙"的关键：可视区正好 4 行，行距 131rpx，
		   任何一次滑动都必须停在行的起点上，于是最后一行永远是**整行**，
		   行下方永远是面板那 32rpx 深绿 —— 不会滑出半行、也不会露出下一行的白边。
		   （内容高 = n×115+(n-1)×16，减掉 508 后恒为 131 的整数倍，所以末点也正好对齐。） */
		touch-action: pan-y;
		overflow-y: auto;
		overflow-x: hidden;
		overscroll-behavior: contain;
		scroll-snap-type: y mandatory;
	}

	.fdp-list::-webkit-scrollbar {
		width: 0;
		height: 0;
	}

	.fdp-rows {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
		/* 末尾不加气口：行下方的留白统一由面板往下探 32rpx 提供。
		   这里一旦加 padding-bottom，4 档时列表会凭空多出可滚动距离（能上下抖 17px），
		   6 档滚到底时又会和首屏对齐方式不一致。 */
		padding-bottom: 0;
	}

	/* 行：56px 高，满宽 */
	.fdp-row {
		position: relative;
		display: flex;
		flex: none;
		width: 100%;
		height: 115rpx;
		/* 吸附点落在行顶：配合 .fdp-list 的 mandatory，滑完一定露出整行 */
		scroll-snap-align: start;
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
		box-shadow: inset 0 0 0 3rpx rgba(218, 74, 79, 0.85);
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
		color: #697485;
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
    margin-right: -2rpx;
		display: flex;
		flex: 1;
		justify-content: flex-end;
		height: 105%;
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

	/* ── Caliente 炸标：骑在白底左上角，左边与白底左边**齐平** ──
	   按参考页逐像素量：炸标左边缘 x=9、白底左边缘 x=9，两者对齐；
	   若写成 left:-21rpx 向左探出，白底的左上圆角就会在炸标左边露出一个白色小方块。
	   尺寸严格按素材比例（ht-es.avif 156×50 ≈ 3.12:1），
	   不要写"看着差不多"的宽高，否则字会被横向拉扁。 */
	.fdp-hot {
		position: absolute;
		top: 11rpx;
		left: 1rpx;
		z-index: 6;
		width: 132rpx;
		height: 40rpx;
		transform: translateY(-19rpx);
		pointer-events: none;
	}


	/* ── CTA：200×44，紧贴卡底下方 ── */
	.fdp-cta {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 412rpx;
		height: 91rpx;
		margin: 16rpx auto 0;
		background-image: url('/static/home/shouchong/h5-btn.avif');
		background-size: 100% 104%;
		background-repeat: no-repeat;
	}

	.fdp-cta-text {
		color: #FFFFFF;
		font-size: 41rpx;
		line-height: 49rpx;
		font-weight: 800;
		text-shadow: 0 2rpx 2rpx #121A27;
	}
</style>
