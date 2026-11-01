<template>
	<!-- 红包雨：飘落的钞票动画层 + 活动弹窗（参考 brazil-f-f 的 MoneyRain，改成黑金主题 + 本地钞票图） -->
	<teleport to="body">
		<view v-if="visible" class="money-rain-root">
			<view class="mr-mask"></view>

			<!-- 钞票飘落层：只做视觉，不吃点击 -->
			<view class="mr-layer">
				<view
					v-for="packet in packets"
					:key="packet.id"
					class="mr-note"
					:style="packet.style"
				></view>
			</view>

			<!-- 活动弹窗 -->
			<view class="mr-dialog">
				<button class="mr-close" @tap="onClose">
					<uni-icons type="closeempty" size="22" color="rgba(255, 232, 178, 0.85)"></uni-icons>
				</button>

				<view class="mr-glow"></view>

				<text class="mr-title">{{ titleText }}</text>
				<text class="mr-subtitle">{{ subtitleText }}</text>

				<view class="mr-lines">
					<view v-for="(line, index) in lineTexts" :key="index" class="mr-line">
						<text class="mr-star">✦</text>
						<text class="mr-line-text">{{ line }}</text>
					</view>
				</view>

				<view class="mr-amount-box">
					<text class="mr-amount">{{ amountText }}</text>
					<text class="mr-amount-note">{{ amountNoteText }}</text>
				</view>

				<button
					class="mr-action"
					:class="{ 'mr-action-done': claimed || inactive, 'mr-action-loading': claiming }"
					:disabled="claiming || claimed || inactive"
					@tap="onAction"
				>{{ actionText }}</button>
			</view>
		</view>
	</teleport>
</template>

<script>
	const NOTE_SOURCES = [
		'/static/beijn/hongbaoyu/banknote1.png',
		'/static/beijn/hongbaoyu/banknote2.png',
		'/static/beijn/hongbaoyu/banknote3.png'
	]

	// 同时存在于屏幕上的钞票上限，避免低端机掉帧
	const MAX_PACKETS = 34
	const SPAWN_INTERVAL = 90

	function randomBetween(min, max) {
		return min + Math.random() * (max - min)
	}

	export default {
		name: 'MoneyRain',
		props: {
			visible: {
				type: Boolean,
				default: false
			},
			// 以下文案不传时走 i18n 默认值
			title: {
				type: String,
				default: ''
			},
			subtitle: {
				type: String,
				default: ''
			},
			lines: {
				type: Array,
				default: () => []
			},
			amount: {
				type: String,
				default: ''
			},
			amountNote: {
				type: String,
				default: ''
			},
			action: {
				type: String,
				default: ''
			},
			// 领取状态：请求中 / 已领取（领取后展示实际到账金额）
			claiming: {
				type: Boolean,
				default: false
			},
			claimed: {
				type: Boolean,
				default: false
			},
			claimedAmount: {
				type: String,
				default: ''
			},
			// 当前不在活动场次时段：按钮置灰不可点
			inactive: {
				type: Boolean,
				default: false
			}
		},
		emits: ['close', 'action'],
		data() {
			return {
				packets: [],
				spawnTimer: null,
				seq: 0
			}
		},
		computed: {
			titleText() {
				return this.title || this.$t('home.moneyRain.title')
			},
			subtitleText() {
				return this.subtitle || this.$t('home.moneyRain.subtitle')
			},
			lineTexts() {
				if (this.lines && this.lines.length) return this.lines
				return [this.$t('home.moneyRain.line1'), this.$t('home.moneyRain.line2')]
			},
			// 金额区：可领时是场次倒计时，已领后换成实际到账金额
			amountText() {
				if (this.claimed && this.claimedAmount) return this.claimedAmount
				return this.amount || '--:--'
			},
			amountNoteText() {
				if (this.claimed) return this.$t('home.moneyRain.claimedNote')
				return this.amountNote || this.$t('home.moneyRain.amountNote')
			},
			actionText() {
				if (this.claimed) return this.$t('home.moneyRain.claimed')
				if (this.claiming) return this.$t('home.moneyRain.claiming')
				if (this.inactive) return this.action || this.$t('home.moneyRain.notStarted')
				return this.action || this.$t('home.moneyRain.action')
			}
		},
		watch: {
			visible: {
				immediate: true,
				handler(value) {
					if (value) this.startRain()
					else this.stopRain()
				}
			}
		},
		beforeUnmount() {
			this.stopRain()
		},
		methods: {
			startRain() {
				if (this.spawnTimer) return
				for (let i = 0; i < 8; i++) this.spawnPacket(true)
				this.spawnTimer = setInterval(() => this.spawnPacket(false), SPAWN_INTERVAL)
			},
			stopRain() {
				if (this.spawnTimer) {
					clearInterval(this.spawnTimer)
					this.spawnTimer = null
				}
				this.packets = []
			},
			spawnPacket(preloaded) {
				if (!this.visible) return
				if (this.packets.length >= MAX_PACKETS) return
				const id = this.seq++
				const width = randomBetween(7, 13) // vw，随屏宽自适应（内联样式里不能用 rpx）
				const height = width * randomBetween(0.72, 0.92)
				const duration = randomBetween(3.4, 6.2)
				const rotate = Math.round(randomBetween(180, 700)) * (Math.random() < 0.5 ? 1 : -1)
				const drift = randomBetween(-8, 8)
				const style = {
					left: randomBetween(0, 94).toFixed(2) + 'vw',
					width: width.toFixed(2) + 'vw',
					height: height.toFixed(2) + 'vw',
					backgroundImage: 'url(' + NOTE_SOURCES[id % NOTE_SOURCES.length] + ')',
					animationDuration: duration.toFixed(2) + 's',
					// 预生成的钞票已经在半空，避免开场一片空白
					animationDelay: (preloaded ? -randomBetween(0, duration) : 0).toFixed(2) + 's',
					'--mr-rotate': rotate + 'deg',
					'--mr-drift': drift.toFixed(2) + 'vw'
				}
				this.packets.push({ id, style })
				setTimeout(() => {
					this.packets = this.packets.filter((item) => item.id !== id)
				}, (duration + 1.2) * 1000)
			},
			onClose() {
				this.$emit('close')
			},
			onAction() {
				this.$emit('action')
			}
		}
	}
</script>

<style scoped>
	.money-rain-root {
		position: fixed;
		inset: 0;
		z-index: 2000;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.mr-mask {
		position: absolute;
		inset: 0;
		background: rgba(4, 4, 4, 0.72);
	}

	.mr-layer {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.mr-note {
		position: absolute;
		top: 0;
		background-repeat: no-repeat;
		background-position: center;
		background-size: contain;
		will-change: transform, opacity;
		animation-name: mr-fall;
		animation-timing-function: linear;
		animation-iteration-count: 1;
		animation-fill-mode: forwards;
	}

	@keyframes mr-fall {
		0% {
			transform: translate3d(0, -14vh, 0) rotate(0deg);
			opacity: 0;
		}
		10% {
			opacity: 1;
		}
		100% {
			transform: translate3d(var(--mr-drift, 0vw), 108vh, 0) rotate(var(--mr-rotate, 360deg));
			opacity: 0.95;
		}
	}

	.mr-dialog {
		position: relative;
		width: 600rpx;
		max-width: 88vw;
		padding: 44rpx 40rpx 40rpx;
		box-sizing: border-box;
		border-radius: 32rpx;
		border: 2rpx solid rgba(212, 175, 55, 0.72);
		background:
			radial-gradient(ellipse at 50% -10%, rgba(212, 175, 55, 0.28), transparent 62%),
			linear-gradient(180deg, #1a1305 0%, #0b0a09 58%, #080807 100%);
		box-shadow:
			0 24rpx 64rpx rgba(0, 0, 0, 0.6),
			inset 0 1rpx 0 rgba(255, 232, 178, 0.28);
		overflow: hidden;
	}

	.mr-glow {
		position: absolute;
		top: -120rpx;
		left: 50%;
		width: 420rpx;
		height: 260rpx;
		transform: translateX(-50%);
		background: radial-gradient(circle, rgba(255, 209, 106, 0.34) 0%, transparent 68%);
		pointer-events: none;
	}

	.mr-close {
		position: absolute;
		top: 14rpx;
		right: 14rpx;
		width: 56rpx;
		height: 56rpx;
		padding: 0;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border: none;
		background: transparent;
		line-height: 1;
		z-index: 2;
	}

	.mr-close::after {
		border: none;
	}

	.mr-title {
		position: relative;
		display: block;
		text-align: center;
		font-size: 40rpx;
		font-weight: 700;
		letter-spacing: 1rpx;
		color: #ffe8b2;
		text-shadow: 0 4rpx 16rpx rgba(255, 191, 82, 0.4);
	}

	.mr-subtitle {
		position: relative;
		display: block;
		margin-top: 12rpx;
		text-align: center;
		font-size: 24rpx;
		color: rgba(255, 236, 196, 0.62);
	}

	.mr-lines {
		position: relative;
		margin-top: 32rpx;
		display: flex;
		flex-direction: column;
		gap: 18rpx;
	}

	.mr-line {
		display: flex;
		align-items: flex-start;
		gap: 14rpx;
	}

	.mr-star {
		flex: 0 0 auto;
		margin-top: 2rpx;
		font-size: 22rpx;
		line-height: 1.5;
		color: #ffd16a;
	}

	.mr-line-text {
		flex: 1;
		font-size: 26rpx;
		line-height: 1.5;
		color: rgba(255, 255, 255, 0.82);
	}

	.mr-amount-box {
		position: relative;
		margin-top: 32rpx;
		padding: 26rpx 20rpx;
		border-radius: 24rpx;
		border: 1rpx dashed rgba(212, 175, 55, 0.5);
		background: rgba(255, 203, 92, 0.07);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10rpx;
	}

	.mr-amount {
		font-size: 64rpx;
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: 1rpx;
		color: #ffd76b;
		background: linear-gradient(180deg, #fff3c9 0%, #ffd05c 52%, #e0a429 100%);
		-webkit-background-clip: text;
		background-clip: text;
		-webkit-text-fill-color: transparent;
	}

	.mr-amount-note {
		font-size: 22rpx;
		color: rgba(255, 236, 196, 0.6);
	}

	.mr-action {
		position: relative;
		margin-top: 36rpx;
		width: 100%;
		height: 92rpx;
		line-height: 92rpx;
		border-radius: 46rpx;
		border: 2rpx solid rgba(255, 232, 178, 0.9);
		background: linear-gradient(180deg, #ffe6a5 0%, #ffc94f 46%, #d99b1f 100%);
		box-shadow: 0 12rpx 28rpx rgba(217, 155, 31, 0.34);
		color: #4a2c00;
		font-size: 30rpx;
		font-weight: 700;
		letter-spacing: 2rpx;
	}

	.mr-action::after {
		border: none;
	}

	.mr-action:active {
		transform: scale(0.98);
		opacity: 0.92;
	}

	.mr-action-loading {
		opacity: 0.86;
	}

	/* 已领取：不再用实心金按钮，避免用户以为还能再点 */
	.mr-action-done {
		background: rgba(255, 213, 116, 0.12);
		border-color: rgba(255, 232, 178, 0.42);
		box-shadow: none;
		color: #ffd76b;
	}

	.mr-action[disabled] {
		opacity: 1;
	}
</style>
