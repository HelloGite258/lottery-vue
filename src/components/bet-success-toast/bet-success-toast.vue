<template>
	<!-- 投注成功提示：TRIS / CHISPAZO 共用一套（原来是各页各写一份样式，改一次要改两处）
	     :key 保证连投时整条动画重播，不会「第二次只改文案不动画」 -->
	<view
		v-if="visible"
		:key="toastKey"
		class="bet-success-toast"
		:style="{ animationDuration: duration + 'ms' }"
	>
		<view class="bet-success-toast-badge">
			<uni-icons type="checkmarkempty" size="16" color="#689EC4"></uni-icons>
		</view>
		<view class="bet-success-toast-copy">
			<text class="bet-success-toast-title">{{ text }}</text>
			<text v-if="detail" class="bet-success-toast-sub">{{ detail }}</text>
		</view>
		<view class="bet-success-toast-bar" :style="{ animationDuration: duration + 'ms' }"></view>
	</view>
</template>

<script>
	/**
	 * 投注成功轻反馈
	 * 用法：<bet-success-toast ref="betSuccessToast" />，调用
	 *   this.$refs.betSuccessToast.show({ detail: '3 apuestas · $12.00' })
	 * duration 默认 2000ms，倒计时进度条与隐藏定时器同步。
	 */
	export default {
		name: 'BetSuccessToast',
		props: {
			duration: {
				type: Number,
				default: 2000
			}
		},
		data() {
			return {
				visible: false,
				text: '',
				detail: '',
				// 每次 show 自增，配合 :key 强制重播动画
				toastKey: 0,
				_timer: null
			}
		},
		methods: {
			show(options) {
				const opts = typeof options === 'string' ? { detail: options } : (options || {})
				this.text = opts.title || this.$t('bet.betSuccess')
				this.detail = opts.detail || ''
				this.visible = true
				this.toastKey += 1
				clearTimeout(this._timer)
				this._timer = setTimeout(() => {
					this.visible = false
				}, this.duration)
			},
			hide() {
				clearTimeout(this._timer)
				this.visible = false
			}
		},
		beforeDestroy() {
			clearTimeout(this._timer)
		},
		beforeUnmount() {
			clearTimeout(this._timer)
		}
	}
</script>

<style scoped>
	/* 与 CHISPAZO 投注页原提示条同一套语言：中性深灰卡片 + 左侧竖向金条 + 暗金圆形徽章
	   + 暖白标题 + 金色注数金额 + 底部 2s 倒计时进度条。
	   颜色全部写死，不用 var(--th-chrome) / var(--th-on-accent)：
	   投注页 .manual-page 把这两个变量覆盖成 #09090B / #111111，
	   历史上正是它们把提示做成黑字压黑底（对比度 1.05:1），用户以为提示丢了。 */
	.bet-success-toast {
		position: fixed;
		z-index: 220;
		top: calc(128rpx + env(safe-area-inset-top));
		left: 50%;
		display: flex;
		align-items: center;
		gap: 18rpx;
		max-width: 86vw;
		/* 底部预留 20rpx 给进度条，文字不会被压到 */
		padding: 16rpx 30rpx 20rpx 22rpx;
		border-radius: 20rpx;
		overflow: hidden;
		border: 1rpx solid rgba(255, 255, 255, 0.12);
		background: linear-gradient(180deg, rgba(49, 49, 54, 0.97) 0%, rgba(41, 41, 45, 0.97) 100%);
		box-shadow:
			0 16rpx 40rpx rgba(0, 0, 0, 0.55),
			inset 0 1rpx 0 rgba(255, 255, 255, 0.07);
		backdrop-filter: blur(16rpx);
		-webkit-backdrop-filter: blur(16rpx);
		pointer-events: none;
		animation: betSuccessLife 2000ms ease both;
		transform: translateX(-50%);
	}

	/* 左侧竖向金条：只占 6rpx，不发光不外扩 */
	.bet-success-toast::before {
		content: '';
		position: absolute;
		left: 0;
		top: 14rpx;
		bottom: 14rpx;
		width: 6rpx;
		border-radius: 0 4rpx 4rpx 0;
		background: #689EC4;
	}

	.bet-success-toast-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 54rpx;
		height: 54rpx;
		border-radius: 50%;
		/* 暗金：18% 金底 + 金色对勾，不用亮金实心圆 */
		background: rgba(104, 158, 196, 0.18);
		animation: betSuccessBadgePop 420ms ease-out both;
	}

	.bet-success-toast-copy {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
		overflow: hidden;
	}

	.bet-success-toast-title {
		display: block;
		color: #CBE3E8;
		font-size: 27rpx;
		font-weight: 800;
		letter-spacing: 0.2rpx;
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.bet-success-toast-sub {
		display: block;
		/* 注数/金额用金色：用户最关心的信息，压灰后一眼扫不到 */
		color: #689EC4;
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.25;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* 底部进度条：跑完 = 提示消失，用户知道还剩多久 */
	.bet-success-toast-bar {
		position: absolute;
		left: 0;
		bottom: 0;
		height: 3rpx;
		width: 100%;
		background: linear-gradient(90deg, rgba(104, 158, 196, 0.9) 0%, rgba(104, 158, 196, 0.35) 100%);
		transform-origin: left center;
		animation: betSuccessBar 2000ms linear both;
	}

	@keyframes betSuccessLife {
		0% { opacity: 0; transform: translateX(-50%) translateY(-14rpx) scale(0.97); }
		9% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
		86% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
		100% { opacity: 0; transform: translateX(-50%) translateY(-6rpx) scale(0.99); }
	}

	@keyframes betSuccessBadgePop {
		0% { transform: scale(0.86); opacity: 0; }
		100% { transform: scale(1); opacity: 1; }
	}

	@keyframes betSuccessBar {
		0% { transform: scaleX(1); }
		100% { transform: scaleX(0); }
	}
</style>
