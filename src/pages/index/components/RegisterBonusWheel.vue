<template>
	<view class="rbw-mask" @tap="handleClose">
		<view class="rbw-card" @tap.stop>
			<button class="rbw-close" @tap="handleClose">
				<uni-icons type="closeempty" size="24" color="rgba(246, 217, 138, 0.9)"></uni-icons>
			</button>

			<!-- 三层拼接：zhuangpan 盘面（旋转层，预转 22.5° 对齐格子中心）→ kuangjjia 机架压在上面 → zhizheng 指针挂顶部 -->
			<view class="rbw-machine">
				<view :class="['rbw-disc', { 'is-spinning': phase === 'spinning' }]" :style="{ transform: 'rotate(' + rotation + 'deg)' }">
					<!-- 盘面用 view+背景图（image mode=aspectFit 会被兼容层内联撑大，导致盘面超出机架圆孔） -->
					<view class="rbw-disc-img"></view>
					<view
						v-for="(item, index) in sectors"
						:key="`sector-${index}`"
						class="rbw-sector-label"
						:style="{ '--rbw-angle': (index * 45) + 'deg' }"
					>
						<text :class="['rbw-sector-amount', { 'is-prize': item.prize }]">{{ item.label }}</text>
						<image class="rbw-sector-cash" src="/static/beijn/zhuanpan/caopiao.png" mode="aspectFit"></image>
					</view>
				</view>
				<image class="rbw-frame-img" src="/static/beijn/zhuanpan/kuangjjia.png" mode="widthFix"></image>
					<view class="rbw-pointer"></view>
					<!-- 中心 GO 按钮：点它开始摇奖；摇完点击=去注册领取（用 view+背景图，image 的 mode 会内联覆盖宽高） -->
					<view
					:class="['rbw-hub-btn', { 'is-spinning': phase === 'spinning', 'is-won': phase === 'won' }]"
						@tap="phase === 'won' ? handleClaim() : spin()"
					></view>
				</view>
				<!-- 摇奖结束必中注册奖励：弹出中奖提示 + 去注册领取按钮 -->
				<view v-if="phase === 'won'" class="rbw-claim-bar" @tap="handleClaim">
					<text class="rbw-claim-win">{{ $t('registerWheel.win', { amount: prizeLabel }) }}</text>
					<view class="rbw-claim-btn">
						<text class="rbw-claim-btn-text">{{ $t('registerWheel.claim') }}</text>
					</view>
				</view>
			</view>
	</view>
</template>

<script>
	// 注册摇奖转盘：8 格里只有顶部一格是真实奖励（注册就送金额），其余为展示金额；
	// 必中：摇奖目标角度恒回到顶部格。素材 static/beijn/zhuanpan/{zhucezhuanpan,caopiao}.png
	const RBW_SECTOR_COUNT = 8
	const RBW_FAKE_AMOUNTS = [50, 500, 25, 1000, 75, 100, 200]
	// 盘面几何（zhucezhuanpan.png 内）：圆心 (159,150) 内缩半径 92px，显示宽 600rpx
	const RBW_IMG_W = 319
	const RBW_IMG_H = 301
	const RBW_DISPLAY_W = 600
	const RBW_DISC_CX = 159
	const RBW_DISC_CY = 150
	const RBW_DISC_R = 92
	const RBW_SCALE = RBW_DISPLAY_W / RBW_IMG_W

	export default {
		name: 'RegisterBonusWheel',
		props: {
			rewardAmount: {
				type: Number,
				default: 0
			}
		},
		data() {
			return {
				phase: 'ready', // ready | spinning | won
				rotation: 0,
				_spinTimer: null
			}
		},
		computed: {
			sectors() {
				const list = []
				for (let i = 0; i < RBW_SECTOR_COUNT; i += 1) {
					if (i === 0) {
						list.push({ label: this.formatAmount(this.rewardAmount), prize: true })
					} else {
						const fake = RBW_FAKE_AMOUNTS[i - 1]
						list.push({ label: this.formatAmount(fake), prize: false })
					}
				}
				return list
			},
			prizeLabel() {
				return this.formatAmount(this.rewardAmount)
			}
		},
		beforeDestroy() {
			this.clearSpinTimer()
		},
		beforeUnmount() {
			this.clearSpinTimer()
		},
		methods: {
			clearSpinTimer() {
				if (this._spinTimer) {
					clearTimeout(this._spinTimer)
					this._spinTimer = null
				}
			},
			formatAmount(value) {
				const num = Number(value) || 0
				return '$' + num.toLocaleString('en-US', { maximumFractionDigits: 2 })
			},
			spin() {
				if (this.phase !== 'ready') return
				this.phase = 'spinning'
				this.clearSpinTimer()
				// 必中顶部真实奖励格：目标角度恒 ≡0 (mod 360)，±8° 抖动模拟随机但不出格
				const jitter = Math.round(Math.random() * 16 - 8)
				this.rotation += 360 * 5 + jitter
				this._spinTimer = setTimeout(() => {
					this._spinTimer = null
					this.phase = 'won'
				}, 4500)
			},
			handleClaim() {
				this.$emit('claim')
			},
			handleClose() {
				if (this.phase === 'spinning') {
					this.clearSpinTimer()
				}
				this.$emit('close')
			}
		}
	}
</script>

<style>
	.rbw-mask {
		position: fixed;
		inset: 0;
		z-index: 1100;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24rpx;
		background: rgba(0, 0, 0, 0.72);
		backdrop-filter: blur(10px);
	}

	/* 不套卡片背景：内容直接浮在遮罩上，机器图就是弹窗本体 */
	.rbw-card {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		animation: rbwCardIn 260ms ease-out both;
	}

	@keyframes rbwCardIn {
		from { transform: scale(0.86); opacity: 0; }
		to { transform: scale(1); opacity: 1; }
	}

	.rbw-close {
		position: absolute;
		/* 机架右上角：皇冠右侧、金环外上方（对齐用户标注位置） */
		top: 4rpx;
		right: 60rpx;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 60rpx;
		height: 60rpx;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		line-height: 1;
	}

	.rbw-close::after {
		border: 0;
	}

	/* kuangjjia.png 269x392，显示宽 620rpx → 高 903rpx；圆孔圆心 (132.5,180) R102.5 → (305,415) R236rpx */
	/* 注意：机架不能加 drop-shadow——金环底部与红绸之间有透明缝隙，投影会从缝隙漏出形似盘边漏黑 */
	.rbw-machine {
		position: relative;
		width: 620rpx;
		height: 903rpx;
		margin-top: 6rpx;
	}

	/* 盘面直径 552rpx（在 526 基础上再放大藏边：半径约 119.8px，仍小于金环最薄覆盖 123px@204°，边完全埋进金环底下） */
	.rbw-disc {
		position: absolute;
		left: 29rpx;
		top: 139rpx;
		width: 552rpx;
		height: 552rpx;
		z-index: 1;
		transition: transform 4.4s cubic-bezier(0.15, 0.9, 0.05, 1);
		will-change: transform;
	}

	.rbw-disc-img {
		position: absolute;
		inset: 0;
		background: url('/static/beijn/zhuanpan/zhuangpan.png') center / 100% 100% no-repeat;
		/* 盘面辐条在 0/45/90 方位，预转 22.5° 让格子中心对准顶部指针 */
		transform: rotate(22.5deg);
	}

	.rbw-sector-label {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 112rpx;
		margin: -42rpx 0 0 -56rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2rpx;
		/* 参考图样式：文字随格子方向旋转（不反向回正），只有径向位移；整体贴向外圈金环内侧 */
		transform: rotate(var(--rbw-angle)) translateY(-172rpx);
	}

	.rbw-sector-amount {
		color: #ffdf82;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 32rpx;
		white-space: nowrap;
		-webkit-text-stroke: 2rpx rgba(58, 28, 5, 0.95);
		paint-order: stroke fill;
		text-shadow: 0 2rpx 4rpx rgba(0, 0, 0, 0.55);
	}

	.rbw-sector-cash {
		width: 78rpx;
		height: 55rpx;
		filter: drop-shadow(0 2rpx 4rpx rgba(0, 0, 0, 0.55));
	}

	.rbw-frame-img {
		position: absolute;
		inset: 0;
		z-index: 2;
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.rbw-pointer {
		position: absolute;
		left: 50%;
		top: 88rpx;
		z-index: 3;
		width: 88rpx;
		height: 127rpx;
		margin-left: -44rpx;
		background: url('/static/beijn/zhuanpan/zhizheng.png') center / 100% 100% no-repeat;
		/* 素材金尖朝上，转 180° 挂顶部朝下指向盘面 */
		transform: rotate(180deg);
		filter: drop-shadow(0 4rpx 8rpx rgba(0, 0, 0, 0.5));
	}

	/* 中心 GO 按钮：盖住盘面中心辐条汇聚处（孔心 305,415） */
	.rbw-hub-btn {
		position: absolute;
		left: 245rpx;
		top: 355rpx;
		z-index: 4;
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		background: url('/static/beijn/zhuanpan/anniu.png') center / 100% 100% no-repeat;
		filter: drop-shadow(0 4rpx 10rpx rgba(0, 0, 0, 0.55));
	}

	.rbw-hub-btn.is-spinning {
		pointer-events: none;
		opacity: 0.85;
	}

	/* 摇奖结束：中心按钮脉冲提示可领取 */
	.rbw-hub-btn.is-won {
		animation: rbwHubPulse 1.2s ease-in-out infinite;
	}

	@keyframes rbwHubPulse {
		0%, 100% { transform: scale(1); }
		50% { transform: scale(1.08); }
	}

	/* 中奖领取栏：金琥珀渐变胶囊，与首页注册胶囊同风格。
	   宽度跟机架对齐（620rpx）而不是由内容撑开；两段文字都允许在空格处换行，
	   否则西语长文案会把整条顶到满屏宽、按钮被挤成单行。 */
	.rbw-claim-bar {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: 660rpx;
		max-width: 100%;
		gap: 12rpx;
		margin-top: 18rpx;
		padding: 14rpx 18rpx 14rpx 28rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, #ffe9ad 0%, #f0d78c 38%, #d4af37 78%, #b8922e 100%);
		border: 1rpx solid rgba(255, 244, 214, 0.75);
		box-shadow:
			0 8rpx 20rpx rgba(212, 175, 55, 0.42),
			inset 0 1rpx 0 rgba(255, 255, 255, 0.5);
		animation: rbwClaimIn 300ms ease-out both;
	}

	@keyframes rbwClaimIn {
		from { transform: translateY(16rpx); opacity: 0; }
		to { transform: translateY(0); opacity: 1; }
	}

	.rbw-claim-win {
		/* min-width:0 让 flex 子项能收缩，否则 nowrap 时代的内容最小宽度会顶开整条 */
		flex: 1 1 auto;
		min-width: 0;
		font-size: 28rpx;
		font-weight: 900;
		color: #4a2a05;
		line-height: 1.25;
		white-space: normal;
		/* 极窄屏仍要折行时，让两行长度均衡，别把金额单独甩到第二行 */
		text-wrap: balance;
	}

	.rbw-claim-btn {
		flex: 0 0 auto;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		max-width: 220rpx;
		padding: 12rpx 18rpx;
		border-radius: 999rpx;
		background: linear-gradient(180deg, #c3281c 0%, #a01b12 100%);
		box-shadow: 0 4rpx 10rpx rgba(120, 12, 6, 0.5);
	}

	.rbw-claim-btn-text {
		font-size: 26rpx;
		font-weight: 900;
		color: #ffe9c9;
		/* 关键：去掉 nowrap，"Registrarse y reclamar" 在窄按钮里按空格折成两行 */
		white-space: normal;
		text-align: center;
		line-height: 1.15;
	}
</style>
