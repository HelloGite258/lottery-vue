<template>
	<!-- 规则面板：点弹窗右上角「?」后从底部滑出，就地展示领取/提现规则，
	     不再跳转活动详情页（用户要求：规则就地看着更顺，跳页会丢掉当前选中的档位）
	     配色跟随首充卡主题：卡底墨绿（h5-bg 实测 22,35,6 ~ 45,67,6）+ 标题金 #53B2F6
	     + Total 块绿 28,71,40，不再用中性灰/暖棕，避免和弹窗两块视觉割裂。 -->
	<transition name="fdrs-fade">
		<view v-if="visible" class="fdrs-layer" @tap.stop>
			<view class="fdrs-mask" @tap="close"></view>

			<view class="fdrs-sheet" @tap.stop>
				<view class="fdrs-grab"></view>

				<view class="fdrs-head">
					<view class="fdrs-head-main">
						<view class="fdrs-head-badge">
							<!-- 盾牌：24 网格的标准 shield-check（顶弧 - 两侧竖直 - 底部圆收 - 内部对勾），
							     别再自己手画 top 收尖的路径：宽 8.8×高 14.8 那种梭形看着就像被压扁了。
							     这里图形本身占 16×20 / 24，比例 0.8，等比缩放永远不走形。 -->
							<svg
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill="none"
								preserveAspectRatio="xMidYMid meet"
								aria-hidden="true">
								<path
									d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.73a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
								<path
									d="m9.2 12.2 1.9 1.9 3.7-3.8"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						</view>
						<text class="fdrs-head-title">{{ $t('firstDepositDetail.claimRulesTitle') }}</text>
					</view>
					<view class="fdrs-close" @tap.stop="close">
						<svg viewBox="0 0 22.13335 22.13334" fill="none" aria-hidden="true">
							<path
								d="M0.68131 0.675872C1.58985 -0.225356 3.06167 -0.225225 3.97029 0.675872L11.2555 7.90361L18.1629 1.05346C19.0712 0.153196 20.5434 0.15337 21.4519 1.05346C22.3605 1.95493 22.3605 3.41786 21.4519 4.31933L14.5473 11.1667L21.2474 17.8139C22.1556 18.7154 22.1557 20.1784 21.2474 21.0798C20.3388 21.9811 18.8642 21.9809 17.9555 21.0798L11.2555 14.4325L4.17762 21.4574C3.26909 22.3588 1.79731 22.3585 0.888646 21.4574C-0.0199905 20.5559 -0.0199905 19.0958 0.888646 18.1943L7.96648 11.1695L0.68131 3.93892C-0.226991 3.03742 -0.227215 1.57723 0.68131 0.675872Z"
								fill="currentColor"
							/>
						</svg>
					</view>
				</view>

				<!-- 内容区自己滚（项目里 scroll-view 不会被编译成可滚动容器，只能用普通 view + overflow） -->
				<view class="fdrs-body">
					<!-- 领取与提现规则 -->
					<view class="fdrs-block">
						<view v-for="(item, index) in claimRules" :key="'claim-' + index" class="fdrs-rule">
							<text class="fdrs-no">{{ index + 1 < 10 ? '0' + (index + 1) : index + 1 }}</text>
							<view class="fdrs-rule-line"></view>
							<view class="fdrs-rule-main">
								<text class="fdrs-rule-title">{{ item.title }}</text>
								<text v-if="item.body" class="fdrs-rule-body">{{ item.body }}</text>
								<view v-for="(sub, subIndex) in item.subs" :key="'sub-' + subIndex" class="fdrs-sub">
									<text class="fdrs-sub-title">{{ sub.title }}</text>
									<text class="fdrs-rule-body">{{ sub.body }}</text>
								</view>
							</view>
						</view>

						<view class="fdrs-example">
							<text class="fdrs-example-title">{{ $t('firstDepositDetail.exampleTitle') }}</text>
							<text class="fdrs-example-body">{{ exampleBody }}</text>
						</view>
					</view>

					<!-- 重要提示 -->
					<view class="fdrs-block">
						<view class="fdrs-block-head">
							<view class="fdrs-block-bar"></view>
							<text class="fdrs-card-title">{{ $t('firstDepositDetail.importantInfo') }}</text>
						</view>
						<view v-for="(note, index) in notes" :key="'note-' + index" class="fdrs-note">
							<view class="fdrs-dot"></view>
							<text class="fdrs-note-text">{{ note }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>
	</transition>
</template>

<script>
	import { buildClaimRules, buildExampleBody, buildImportantNotes } from '@/utils/first-deposit-rules.js'

	export default {
		name: 'FirstDepositRulesSheet',
		props: {
			visible: { type: Boolean, default: false },
			/* 当前选中的档位：打码倍数、示例金额都跟着它变 */
			tier: { type: Object, default: null }
		},
		computed: {
			claimRules() {
				return buildClaimRules(this.$t.bind(this), this.tier)
			},
			exampleBody() {
				return buildExampleBody(this.$t.bind(this), this.tier)
			},
			notes() {
				return buildImportantNotes(this.$t.bind(this))
			}
		},
		methods: {
			close() {
				this.$emit('close')
			}
		}
	}
</script>

<style scoped>
	.fdrs-layer {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}

	.fdrs-mask {
		position: absolute;
		inset: 0;
		background: rgba(3, 8, 2, 0.72);
	}

	/* 面板本体：卡底的墨绿做底（h5-bg 实测 #162306 / #2D4306 / #26330D），
	   顶部一道金色光晕呼应礼盒放射光，底部压深，形成"同一张卡"的连续感 */
	.fdrs-sheet {
		position: relative;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-height: 86vh;
		max-height: 86dvh;
		border-radius: 22px 22px 0 0;
		border-top: 1px solid rgba(83, 178, 246, 0.2);
		background: linear-gradient(180deg, #1E330A 0%, #1A2C08 34%, #152405 66%, #101A04 100%);
		box-shadow: 0 -18px 48px rgba(0, 0, 0, 0.62);
		animation: fdrsUp 320ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes fdrsUp {
		from { transform: translateY(100%); }
		to { transform: translateY(0); }
	}

	/* 顶部小横条：告诉用户这是一块可下拉/关闭的面板 */
	.fdrs-grab {
		flex: none;
		width: 38px;
		height: 4px;
		margin: 8px auto 0;
		border-radius: 4px;
		background: rgba(255, 255, 255, 0.2);
	}

	/* 标题栏做“压暗”而不是“提亮”：之前铺了一层淡金光，整条都发黄发亮，
	   现在改成比正文略深一点，靠一条细金线分隔，稳重不闪。 */
	.fdrs-head {
    width: 95%;
    margin: 20rpx auto;
		position: relative;
		z-index: 2;
		flex: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 12px 14px 12px 16px;
		border-bottom: 1px solid rgba(83, 178, 246, 0.12);
		background: rgba(0, 0, 0, 0.12);
	}

	/* 滚动内容在标题栏下方渐隐：否则正文滚上来会硬生生贴在标题栏底边，
	   看着像被切成上下两块。颜色取自标题栏底部的墨绿，不是灰色。 */
	.fdrs-head::after {
		content: '';
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		height: 12px;
		background: linear-gradient(180deg, rgba(28, 45, 9, 0.82) 0%, rgba(28, 45, 9, 0) 100%);
		pointer-events: none;
	}

	.fdrs-head-main {
		display: flex;
		align-items: center;
		flex: 1;
		min-width: 0;
	}

	/* 盾牌小徽章：与弹窗标题的金色同一支，替掉原来纯文字标题。
	   尺寸必须锁死：用 flex 简写 + 三向宽度一起定，任何浏览器算出的
	   可用宽度都不会把这块压成窄条（之前标题撑满时徽章被挤成 14px 宽的胶囊，盾牌跟着压扁）。 */
	.fdrs-head-badge {
		flex: 0 0 26px;
		width: 26px;
		min-width: 26px;
		max-width: 26px;
		height: 26px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-right: 9px;
		border-radius: 9px;
		border: 1px solid rgba(83, 178, 246, 0.2);
		background: rgba(83, 178, 246, 0.07);
		color: rgba(78, 168, 232, 0.95);
	}

	/* 图标同理：不允许收缩，比例由 preserveAspectRatio 兜底，绝不横向压扁 */
	.fdrs-head-badge svg {
		display: block;
		flex: none;
		width: 16px;
		min-width: 16px;
		height: 16px;
	}

	.fdrs-head-title {
		flex: 1;
		min-width: 0;
		/* 全局若有 nowrap（长标题不换行会把左边的徽章挤到变形），这里显式允许换行 */
		white-space: normal;
		overflow-wrap: break-word;
		font-size: 16.5px;
		font-weight: 900;
		line-height: 1.32;
		letter-spacing: 0.2px;
		color: #4EA7E7;
		text-shadow: 0 1px 0 rgba(10, 22, 38, 0.6);
	}

	/* 关闭键：跟弹窗右上那两个按钮同款（半透明白底 + 小圆角方块） */
	.fdrs-close {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 30px;
		margin-left: 12px;
		border-radius: 8px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: rgba(255, 255, 255, 0.1);
		color: rgba(255, 255, 255, 0.82);
	}

	.fdrs-close svg {
		width: 11px;
		height: 11px;
	}

	.fdrs-body {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overflow-x: hidden;
		-webkit-overflow-scrolling: touch;
		overscroll-behavior: contain;
		/* 父层有 transform 动画时，iOS / WebView 会把纵向滑动判成页面手势 */
		touch-action: pan-y;
		box-sizing: border-box;
		padding: 6px 16px calc(18px + env(safe-area-inset-bottom, 0px));
	}

	.fdrs-body::-webkit-scrollbar {
		width: 0;
		height: 0;
	}

	.fdrs-block {
		padding: 0;
	}

	/* ── 一条规则：金色大号序号 | 金色竖线 | 正文 ── */
	.fdrs-rule {
		display: flex;
		align-items: stretch;
		padding: 11px 0;
	}

	/* 规则之间用极淡的金色分隔，代替灰卡片分块 */
	.fdrs-rule + .fdrs-rule {
		border-top: 1px solid rgba(83, 178, 246, 0.09);
	}

	.fdrs-no {
		flex: none;
		width: 40px;
		margin-top: -2px;
		font-size: 21px;
		font-weight: 900;
		line-height: 1.22;
		letter-spacing: 0.5px;
		color: #439EDF;
		text-shadow: 0 2px 3px rgba(0, 0, 0, 0.45);
	}

	.fdrs-rule-line {
		flex: none;
		width: 1px;
		margin: 2px 12px 2px 0;
		border-radius: 1px;
		background: linear-gradient(180deg, rgba(67, 158, 223, 0.6) 0%, rgba(67, 158, 223, 0.26) 48%, rgba(67, 158, 223, 0.04) 100%);
	}

	.fdrs-rule-main {
		flex: 1;
		min-width: 0;
	}

	.fdrs-rule-title {
		display: block;
		font-size: 13.5px;
		font-weight: 700;
		line-height: 1.72;
		color: #E6F0D8;
	}

	.fdrs-rule-body {
		display: block;
		margin-top: 3px;
		font-size: 13px;
		line-height: 1.86;
		color: #BCCBAE;
	}

	/* 第 3 条下的三个子块（本金 / 赠金 / 合计）：
	   左侧线用亮绿（= 档位行的选中描边 #78D64E），不加暗底 */
	.fdrs-sub {
		margin-top: 9px;
		padding: 1px 0 1px 10px;
		border-left: 2px solid rgba(120, 214, 78, 0.4);
	}

	.fdrs-sub-title {
		display: block;
		font-size: 13px;
		font-weight: 700;
		line-height: 1.7;
		color: #8FC94F;
	}

	/* 示例块：直接用 Total Recibido 那块绿（bg-total-n 实测 28,71,40）+ 黄字 #4FB0F6 */
	.fdrs-example {
		margin: 12px 0 2px;
		padding: 10px 12px;
		border-radius: 10px;
		border: 1px solid rgba(120, 214, 78, 0.2);
		background: rgba(30, 74, 40, 0.45);
	}

	.fdrs-example-title {
		display: block;
		font-size: 13px;
		font-weight: 700;
		color: #449DDC;
	}

	.fdrs-example-body {
		display: block;
		margin-top: 3px;
		font-size: 13px;
		line-height: 1.8;
		font-weight: 600;
		color: #DCE9CC;
	}

	/* 第二块的小标题：金色竖条 + 米白字 */
	.fdrs-block-head {
		display: flex;
		align-items: center;
		margin: 18px 0 10px;
	}

	.fdrs-block-bar {
		flex: none;
		width: 3px;
		height: 14px;
		margin-right: 8px;
		border-radius: 2px;
		background: linear-gradient(180deg, #439EDF 0%, #338CCC 100%);
	}

	.fdrs-card-title {
		flex: 1;
		min-width: 0;
		font-size: 14.5px;
		font-weight: 800;
		line-height: 1.4;
		color: #E6F0D8;
	}

	.fdrs-note {
		display: flex;
		align-items: flex-start;
		margin-bottom: 8px;
	}

	.fdrs-note:last-child {
		margin-bottom: 0;
	}

	.fdrs-dot {
		flex: none;
		width: 5px;
		height: 5px;
		margin-top: 8px;
		margin-right: 9px;
		border-radius: 50%;
		background: #3A89C1;
	}

	.fdrs-note-text {
		flex: 1;
		min-width: 0;
		font-size: 12.5px;
		line-height: 1.82;
		color: #B2C2A4;
	}

	/* 遮罩淡入淡出；面板下滑交给 keyframes（进入即播） */
	.fdrs-fade-enter-active,
	.fdrs-fade-leave-active {
		transition: opacity 220ms ease;
	}

	.fdrs-fade-enter-from,
	.fdrs-fade-leave-to {
		opacity: 0;
	}
</style>
