<!--
	首页玩法卡片墙。

	卡片内容全部来自 utils/home-game-cards.js 的数据集，这里只按字段渲染，
	不写死任何一张卡 —— 加卡片只改数据集。

	高度策略：默认只露 1 行，展开后最多 3 行、超出部分在内部滚动。
	行高不写死，挂载后实测第一张卡的高度再算（卡片宽度跟着 3 列栅格走，
	写死 rpx 在不同屏宽下必然对不上）。
-->
<template>
	<view class="hgc" :style="rootStyle">
		<view class="hgc-viewport" :style="viewportStyle">
			<scroll-view
				scroll-y
				:show-scrollbar="false"
				:enable-flex="true"
				class="hgc-scroll"
			>
				<view ref="grid" class="hgc-grid">
					<view
						v-for="card in cards"
						:key="card.key"
						class="hgc-card"
						@tap="handleSelect(card)"
					>
						<image class="hgc-card-bg" :src="cardBg" mode="scaleToFill"></image>

						<view class="hgc-card-body">
							<text class="hgc-title">{{ card.title }}</text>
							<text class="hgc-variant">{{ card.variant }}</text>

							<view class="hgc-slots">
								<view
									v-for="(slot, index) in card.slots"
									:key="`${card.key}-slot-${index}`"
									:class="['hgc-slot', { 'is-blank': isBlank(slot) }]"
								>
									<text class="hgc-slot-text">{{ isBlank(slot) ? 'X' : slot }}</text>
								</view>
							</view>

							<view class="hgc-marker">
								<!--
									标记图标是设计给好的金色 SVG（自带渐变、描边、投影），
									走 <image> 而不是 svg-icon —— 后者只认单色 currentColor，塞不进这套多色资源。
									chevronsBoth 会返回两张图（« »），其余都是一张，模板不用分支。
								-->
								<view v-if="markerIcons(card.marker).length" class="hgc-marker-icons">
									<image
										v-for="(src, i) in markerIcons(card.marker)"
										:key="`${card.key}-mk-${i}`"
										class="hgc-marker-icon"
										:src="src"
										mode="aspectFit"
									></image>
								</view>
								<!-- 成对：两个金球夹一条短横（自绘，没有对应的 SVG 资源） -->
								<view v-else-if="card.marker === 'pair' && card.pair" class="hgc-pair">
									<view class="hgc-pair-ball">
										<text class="hgc-pair-text">{{ card.pair[0] }}</text>
									</view>
									<text class="hgc-pair-dash">–</text>
									<view class="hgc-pair-ball">
										<text class="hgc-pair-text">{{ card.pair[1] }}</text>
									</view>
								</view>
							</view>

							<image class="hgc-brand" :src="brandLogo" mode="aspectFit"></image>
						</view>
					</view>
				</view>
			</scroll-view>
		</view>

		<!-- 展开/收起：居中按钮，两侧各一条横线 -->
		<view v-if="canToggle" class="hgc-toggle" @tap="toggle">
			<view class="hgc-toggle-line"></view>
			<view class="hgc-toggle-btn">
				<text class="hgc-toggle-text">{{ toggleText }}</text>
				<svg-icon
					:class="['hgc-toggle-icon', { 'is-open': expanded }]"
					name="chevron-right"
					:size="22"
					color="currentColor"
				/>
			</view>
			<view class="hgc-toggle-line"></view>
		</view>
	</view>
</template>

<script>
	import { HOME_GAME_CARDS, isBlankSlot } from '@/utils/home-game-cards.js'

	// 展开后最多露 3 行，再多就在内部滚动
	const MAX_VISIBLE_ROWS = 3
	const COLLAPSED_ROWS = 1

	/*
		标记图标资源。五张图都是 64×64 viewBox、自带金色渐变 + 描边 + 投影的完整 SVG，
		所以按图片引用而不是进 svg-icon 注册表（那边只存路径、只能上一种颜色）。

		每张图内部都用了同名的 id="gold" / id="shadow"，走 <image src> 时各自是独立文档，
		不会互相串；哪天要内联进 DOM，得先给 id 加前缀。

		chevronsBoth 没有单独的资源，用「左双箭头 + 右双箭头」两张拼出参考图里 Par Laterales 的 « »。
	*/
	const MARKER_ICONS = {
		target: ['/static/game/bullseye.svg'],
		forward: ['/static/game/arrow-right.svg'],
		back: ['/static/game/arrow-left.svg'],
		chevronsLeft: ['/static/game/double-arrow-left.svg'],
		chevronsRight: ['/static/game/double-arrow-right.svg'],
		chevronsBoth: ['/static/game/double-arrow-left.svg', '/static/game/double-arrow-right.svg']
	}

	export default {
		name: 'HomeGameCards',
		props: {
			items: {
				type: Array,
				default: () => []
			},
			// 每行几张。手机 3，PC 5
			columns: {
				type: Number,
				default: 3
			},
			/*
				卡片内部尺寸的统一放大系数。

				卡片宽度是栅格分出来的，PC 上一张卡有手机的近两倍宽，
				但里面的字号、球径都是 rpx —— 桌面端 rpx 被钉死（1rpx = 0.5px），
				不跟着放大的话卡片会变成"大画框裱小画"。

				所有内部尺寸都写成 calc(var(--hgc-scale) * Nrpx)，只调这一个数就整体缩放。
			*/
			scale: {
				type: Number,
				default: 1
			}
		},
		data() {
			return {
				expanded: false,
				// 实测出来的一行高度（含卡片高度，不含行间距）
				rowHeight: 0,
				rowGap: 0,
				cardBg: '/static/game/milaloto-game-card-blank-bg.webp',
				brandLogo: '/static/tris_no_borde.png'
			}
		},
		computed: {
			rootStyle() {
				return {
					'--hgc-cols': String(this.columns),
					'--hgc-scale': String(this.scale)
				}
			},
			cards() {
				return this.items && this.items.length ? this.items : HOME_GAME_CARDS
			},
			totalRows() {
				return Math.ceil(this.cards.length / Math.max(1, this.columns))
			},
			// 只有超过一行才需要展开按钮
			canToggle() {
				return this.totalRows > COLLAPSED_ROWS
			},
			visibleRows() {
				if (!this.expanded) return COLLAPSED_ROWS
				return Math.min(MAX_VISIBLE_ROWS, this.totalRows)
			},
			viewportStyle() {
				// 还没量到行高时不限高，避免首帧把内容压成 0 高
				if (!this.rowHeight) return {}
				const rows = this.visibleRows
				const height = this.rowHeight * rows + this.rowGap * Math.max(0, rows - 1)
				return { maxHeight: height + 'px' }
			},
			toggleText() {
				return this.expanded ? this.$t('home.gameCards.collapse') : this.$t('home.gameCards.expand')
			}
		},
		watch: {
			// 列数/缩放变了卡片就换了个尺寸，行高得重量一次
			columns: 'measureRow',
			scale: 'measureRow'
		},
		mounted() {
			this.measureRow()
			// #ifdef H5
			if (typeof window !== 'undefined') window.addEventListener('resize', this.measureRow)
			// #endif
		},
		beforeDestroy() {
			this.teardown()
		},
		beforeUnmount() {
			this.teardown()
		},
		methods: {
			teardown() {
				// #ifdef H5
				if (typeof window !== 'undefined') window.removeEventListener('resize', this.measureRow)
				// #endif
				if (this._measureTimer) {
					clearTimeout(this._measureTimer)
					this._measureTimer = null
				}
			},
			/*
				量一行的高度。不写死 rpx：卡片宽度是栅格分出来的，
				屏宽或列数一变卡片高度就变（卡片是固定宽高比），写死必然对不上。
			*/
			measureRow() {
				if (this._measureTimer) clearTimeout(this._measureTimer)
				this._measureTimer = setTimeout(() => {
					this._measureTimer = null
					// #ifdef H5
					const grid = this.$refs.grid && (this.$refs.grid.$el || this.$refs.grid)
					if (!grid || !grid.querySelector) return
					const card = grid.querySelector('.hgc-card')
					if (!card) return
					const rect = card.getBoundingClientRect()
					if (!rect.height) return
					this.rowHeight = rect.height
					const gap = parseFloat(window.getComputedStyle(grid).rowGap)
					this.rowGap = Number.isFinite(gap) ? gap : 0
					// #endif
				}, 60)
			},
			isBlank(slot) {
				return isBlankSlot(slot)
			},
			// marker → 图标资源。返回数组是为了 chevronsBoth（« + »）能复用同一段模板；
			// pair / none 落在这里之外，由模板的后续分支处理
			markerIcons(marker) {
				return MARKER_ICONS[marker] || []
			},
			toggle() {
				this.expanded = !this.expanded
			},
			handleSelect(card) {
				this.$emit('select', card)
			}
		}
	}
</script>

<style scoped>
	.hgc {
		width: 100%;
	}

	/*
		限高放在外层，滚动交给里面的 scroll-view。
		max-height 过渡能做出展开的滑动感；高度是 JS 算出来的具体 px，
		所以 transition 有效（auto 是过渡不了的）。
	*/
	.hgc-viewport {
		overflow: hidden;
		transition: max-height 280ms cubic-bezier(0.22, 0.72, 0.22, 1);
	}

	.hgc-scroll {
		width: 100%;
		max-height: inherit;
	}

	/*
		列数和缩放都由父级通过内联 CSS 变量给（见 rootStyle），
		组件里只写 var(...) + 兜底值，这样手机/PC 共用同一份样式。
	*/
	.hgc-grid {
		display: grid;
		grid-template-columns: repeat(var(--hgc-cols, 3), minmax(0, 1fr));
		gap: calc(var(--hgc-scale, 1) * 18rpx);
		width: 100%;
	}

	/*
		卡片宽高比锁死 4:5，和背景图 800×1000 一致 —— 不锁的话内容多寡会撑变形，
		底图也会被拉伸。
	*/
	.hgc-card {
		position: relative;
		width: 100%;
		/*
			卡片高度就靠这一个值调，别改成写死 height —— 宽度是 3 列栅格分出来的，
			写死高度在不同屏宽下比例就崩了。分母越大卡片越高。

			底图是 800×1000(0.8)，这里给到 0.7 意味着底图被纵向拉伸约 14%。
			底图基本是纯绿加底部一道金弧，这个幅度看不出来；
			真要拉到 0.6 以下建议重新导一张对应比例的底图，别硬拉。
		*/
		aspect-ratio: 4 / 5.7;
		overflow: hidden;
		border-radius: calc(var(--hgc-scale, 1) * 18rpx);
		box-shadow: 0 calc(var(--hgc-scale, 1) * 8rpx) calc(var(--hgc-scale, 1) * 20rpx) rgba(0, 0, 0, 0.18);
	}

	/*
		底图压一点透明度。注意卡片上的文字是白色/金色，透下去的是页面浅色底，
		调太透会把绿色洗淡、白标题就糊了 —— 改这个值时顺手看一眼标题还读不读得清。
	*/
	.hgc-card-bg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0.85;
	}

	.hgc-card-body {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: calc(var(--hgc-scale, 1) * 18rpx) calc(var(--hgc-scale, 1) * 12rpx) calc(var(--hgc-scale, 1) * 14rpx);
	}

	.hgc-title {
		color: #ffffff;
		font-size: calc(var(--hgc-scale, 1) * 26rpx);
		font-weight: 800;
		line-height: 1.1;
		text-align: center;
		text-shadow: 0 2rpx 4rpx rgba(0, 0, 0, 0.35);
	}

	.hgc-variant {
		margin-top: 2rpx;
		color: #ffd54a;
		font-size: calc(var(--hgc-scale, 1) * 30rpx);
		font-weight: 900;
		line-height: 1.1;
		text-align: center;
		text-shadow: 0 2rpx 4rpx rgba(0, 0, 0, 0.4);
	}

	.hgc-slots {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(var(--hgc-scale, 1) * 4rpx);
		margin-top: calc(var(--hgc-scale, 1) * 12rpx);
	}

	/*
		参考图那种样式：浅黄绿实心圆 + 深蓝粗数字，没有渐变和内阴影。
		占位的 X 用同一套（按要求「包括未选中的 x」），只是字符不同 ——
		想把两者再拉开区分的话，改下面 .is-blank 那条就行。
		flex:none + 等宽高：列窄时不会被压成椭圆。
	*/
	.hgc-slot {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		box-sizing: border-box;
		width: calc(var(--hgc-scale, 1) * 38rpx);
		height: calc(var(--hgc-scale, 1) * 38rpx);
		/* 边框跟数字同色，深绿卡面上球的轮廓才咬得住 */
		border: calc(var(--hgc-scale, 1) * 3rpx) solid #26583D;
		border-radius: 50%;
		background: #E8EE72;
		/*
			命中球周围一圈微发光。用 box-shadow 而不是 filter: drop-shadow —— 后者会把
			整个元素（含数字）都糊一层，而这里只要球体外缘发光。
			两层：贴边一圈实的 + 外扩一圈虚的，单层看起来像描边而不像光。
			占位球不要这个，见下面 .is-blank。
		*/
		box-shadow:
			0 0 calc(var(--hgc-scale, 1) * 4rpx) rgba(232, 238, 114, 0.9),
			0 0 calc(var(--hgc-scale, 1) * 12rpx) rgba(232, 238, 114, 0.55);
	}

	/*
		占位球：同一个形状语言，但压暗去饱和，让它"退到后面"。
		底色亮度从 0.795 降到 0.480（相对亮度），和号码球拉开一档；
		边框也淡一半，轮廓不抢戏。
	*/
	.hgc-slot.is-blank {
		border-color: rgba(38, 88, 61, 0.55);
		background: #dee3d7;
		/* 占位球不发光：发光是"命中"的信号，两种球都发就白区分了 */
		box-shadow: none;
	}

	.hgc-slot-text {
		/* #1b52a0 配 #cbe36b 实测对比度 5.3:1 */
		color: #26583D;
		font-size: calc(var(--hgc-scale, 1) * 24rpx);
		font-weight: 900;
		line-height: 1;
	}

	/* X 保持满色：底色已经把两者分开了，字再淡就读不清（实测 4.15:1） */
	.hgc-slot.is-blank .hgc-slot-text {
		color: #26583D;
	}

	/* 标记区高度固定：marker 为 none 时也占位，四张卡的底部 logo 才在同一水平线 */
	.hgc-marker {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		min-height: 0;
	}

	.hgc-marker-icons {
		display: flex;
		align-items: center;
		justify-content: center;
		/* 只有 chevronsBoth 是两张，两边留一点缝，贴在一起会读成一个四箭头 */
		gap: calc(var(--hgc-scale, 1) * 4rpx);
	}

	/*
		五张图共用 64×64 viewBox，方框统一给同一个尺寸 + aspectFit，
		靶心和箭头的视觉大小就自动对齐了，不用逐个调。
	*/
	.hgc-marker-icon {
		flex: none;
		width: calc(var(--hgc-scale, 1) * 72rpx);
		height: calc(var(--hgc-scale, 1) * 72rpx);
	}

	/* 成对标记：两个金球 + 短横，和号码球区分开（金色实心，无边框） */
	.hgc-pair {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(var(--hgc-scale, 1) * 6rpx);
	}

	.hgc-pair-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: calc(var(--hgc-scale, 1) * 44rpx);
		height: calc(var(--hgc-scale, 1) * 44rpx);
		border-radius: 50%;
		background: linear-gradient(180deg, #ffe082, #f0b429);
		box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.25);
	}

	.hgc-pair-text {
		color: #5a3a00;
		font-size: calc(var(--hgc-scale, 1) * 26rpx);
		font-weight: 900;
		line-height: 1;
	}

	.hgc-pair-dash {
		color: #ffd54a;
		font-size: calc(var(--hgc-scale, 1) * 28rpx);
		font-weight: 900;
		line-height: 1;
	}

	.hgc-brand {
		flex: none;
		/* 原图 150×46，约 3.26:1 */
		width: 100%;
		height: calc(var(--hgc-scale, 1) * 65rpx);
	}

	.hgc-toggle {
		display: flex;
		align-items: center;
		gap: 16rpx;
		margin-top: calc(var(--hgc-scale, 1) * 18rpx);
	}

	.hgc-toggle-line {
		flex: 1;
		height: 2rpx;
		background: rgba(var(--th-ink-rgb), 0.12);
	}

	.hgc-toggle-btn {
		display: flex;
		align-items: center;
		gap: 6rpx;
		flex: none;
		padding: 8rpx 22rpx;
		border: 2rpx solid rgba(var(--th-accent-rgb), 0.3);
		border-radius: 999rpx;
		color: var(--th-accent);
	}

	.hgc-toggle-text {
		font-size: 24rpx;
		font-weight: 700;
	}

	/* 箭头默认朝下（右转 90°），展开后朝上 */
	.hgc-toggle-icon {
		transform: rotate(90deg);
		transition: transform 240ms ease;
	}

	.hgc-toggle-icon.is-open {
		transform: rotate(-90deg);
	}
</style>
