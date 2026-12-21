<template>
	<view class="turntable-mask" @tap="closePopup">
		<view class="turntable-dialog" @tap.stop>
			<view class="wheel-composition">
				<image class="background-layer" src="/static/homeTurntable/background.webp" mode="aspectFit"></image>
				<view class="wheel-layer">
					<view class="wheel-rotor" :style="wheelStyle">
						<image class="wheel-image" src="/static/homeTurntable/turntable.webp" mode="aspectFit"></image>
						<view
							v-for="(prize, index) in prizes"
							:key="prize.id"
							:class="['prize-node', { 'is-losing': prize.isLosing, 'is-guaranteed': showWinHighlight && prize.id === 'cash-777' }]"
							:style="getPrizePositionStyle(prize, index)"
						>
							<text class="prize-label" :style="getPrizeLabelStyle(prize)">{{ prize.label }}</text>
							<view
								v-if="!prize.isLosing"
				:class="['prize-cash-wrap', 'is-' + prize.iconKey]"
				:style="getPrizeCashStyle(prize)"
							>
								<image class="prize-cash" :src="prize.icon" mode="aspectFit"></image>
							</view>
						</view>
						<svg v-if="showWinHighlight" class="winning-sector-svg" viewBox="0 0 100 100" aria-hidden="true">
							<path class="winning-sector-path" d="M50 50 L36.4 8.15 A44 44 0 0 1 63.6 8.15 Z"></path>
						</svg>
					</view>
					<button
						:class="['start-btn', { spinning: isSpinning }]"
						:disabled="isSpinning || showClaim"
						@tap.stop="startSpin"
					>
						<view v-if="isSpinning" class="spin-dots" aria-hidden="true">
							<text v-for="index in 3" :key="index" class="spin-dot"></text>
						</view>
						<text v-else>{{ $t('home.turntable.start') }}</text>
					</button>
				</view>
				<image class="pointer-layer" src="/static/homeTurntable/pointer.webp" mode="aspectFit"></image>
			</view>

			<view v-if="showClaim" class="claim-guide" @tap.stop>
				<button class="claim-btn" @tap="claimPrize">
					<text>{{ $t('home.turntable.claimBonus') }}</text>
				</button>
				<image class="claim-hand" src="/static/homeTurntable/Dw-GHacG.webp" mode="aspectFit"></image>
			</view>

			<button class="close-btn" @tap="closePopup">
				<uni-icons type="closeempty" size="26" color="#ffffff"></uni-icons>
			</button>
		</view>
	</view>
</template>

<script>
	import { markHomeTurntableDismissed } from '@/utils/home-turntable-popup.js'

	const FIXED_PRIZES = [
		{ id: 'cash-777', amount: 7.77, label: '$7.77', iconKey: 'stack', icon: '/static/homeTurntable/cash/cash-stack.webp' },
		{ id: 'lose-1', isLosing: true, labelKey: 'home.turntable.noPrize' },
		{ id: 'cash-10', amount: 10, label: '$10', radius: 31.5, iconKey: 'stack', icon: '/static/homeTurntable/cash/cash-stack.webp' },
		{ id: 'cash-3', amount: 3, label: '$3', radius: 31.5, iconX: -10, iconKey: 'fan', icon: '/static/homeTurntable/cash/cash-fan.webp' },
		{ id: 'cash-5', amount: 5, label: '$5', radius: 30, iconX: -15, iconKey: 'bills', icon: '/static/homeTurntable/cash/cash-bills.webp' },
		{ id: 'cash-15', amount: 15, label: '$15', radius: 30.5, iconX: 0, iconKey: 'fan', icon: '/static/homeTurntable/cash/cash-fan.webp' },
		{ id: 'lose-2', isLosing: true, labelKey: 'home.turntable.noPrize', labelX: 15 },
		{ id: 'cash-1', amount: 1, label: '$1', iconX: 10, iconKey: 'stack', icon: '/static/homeTurntable/cash/cash-stack.webp' },
		{ id: 'cash-8', amount: 8, label: '$8', iconX: 10, iconKey: 'fan', icon: '/static/homeTurntable/cash/cash-fan.webp' },
		{ id: 'cash-2', amount: 2, label: '$2', iconKey: 'bills', icon: '/static/homeTurntable/cash/cash-bills.webp' }
	]

	function formatPrizeAmount(value) {
		const amount = Number(value)
		if (!Number.isFinite(amount)) return '$0'
		return `$${amount.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}`
	}

	export default {
		name: 'HomeTurntablePopup',
		props: {
			rewardAmount: {
				type: Number,
				default: 7.77
			}
		},
		data() {
			return {
				rotation: 36,
				isSpinning: false,
				spinTimer: null,
				showWinHighlight: false,
				showClaim: false
			}
		},
		computed: {
			prizes() {
				const guaranteedAmount = Number(this.rewardAmount) > 0 ? Number(this.rewardAmount) : 7.77
				return FIXED_PRIZES.map((prize) => {
					if (prize.id === 'cash-777') {
						return { ...prize, amount: guaranteedAmount, label: formatPrizeAmount(guaranteedAmount) }
					}
					return prize.labelKey ? { ...prize, label: this.$t(prize.labelKey) } : { ...prize }
				})
			},
			wheelStyle() {
				return {
					transform: `rotate(${this.rotation}deg)`,
					transition: this.isSpinning ? 'transform 3s cubic-bezier(0.12, 0.72, 0.18, 1)' : 'none'
				}
			}
		},
		beforeDestroy() {
			this.clearSpinTimer()
		},
		beforeUnmount() {
			this.clearSpinTimer()
		},
		methods: {
			formatPrizeAmount(value) {
				return formatPrizeAmount(value)
			},
			dismissPopup(reason) {
				markHomeTurntableDismissed(reason)
				this.$emit('close')
			},
			getPrizePositionStyle(prize, index) {
				const angle = index * 36
				const radians = angle * Math.PI / 180
				const radius = Number(prize && prize.radius) || 33
				return {
					left: `${50 + Math.sin(radians) * radius}%`,
					top: `${50 - Math.cos(radians) * radius}%`,
					transform: `translate(-50%, -50%) rotate(${angle}deg)`
				}
			},
			getPrizeCashStyle(prize) {
				const scales = { fan: 1.04, stack: 1.02, bills: 1.08 }
				const offsetX = Number(prize && prize.iconX) || 0
				const offsetY = Number(prize && prize.iconY) || 0
				const scale = scales[prize && prize.iconKey] || 1
				return {
					transform: `translate(${offsetX}rpx, ${offsetY}rpx) scale(${scale})`
				}
			},
			getPrizeLabelStyle(prize) {
				const offsetX = Number(prize && prize.labelX != null ? prize.labelX : prize && prize.iconX) || 0
				const offsetY = Number(prize && prize.labelY) || 0
				return {
					transform: `translate(${offsetX}rpx, ${offsetY}rpx)`
				}
			},
			closePopup() {
				if (this.isSpinning) return
				this.dismissPopup('close')
			},
			startSpin() {
				if (this.isSpinning || this.showClaim) return
				this.showWinHighlight = false
				this.showClaim = false
				this.$nextTick(() => this.spinToGuaranteedPrize())
			},
			spinToGuaranteedPrize() {
				const targetIndex = this.prizes.findIndex((prize) => prize.id === 'cash-777')
				if (targetIndex < 0) return
				this.isSpinning = true
				const targetRotation = (360 - targetIndex * 36) % 360
				const currentRotation = ((this.rotation % 360) + 360) % 360
				const alignmentDelta = (targetRotation - currentRotation + 360) % 360
				this.rotation += 360 * 6 + alignmentDelta
				this.spinTimer = setTimeout(() => {
					this.isSpinning = false
					this.spinTimer = null
					this.showWinHighlight = true
					this.showClaim = true
					uni.showToast({
						title: this.$t('home.turntable.winMessage', { amount: this.formatPrizeAmount(this.rewardAmount) }),
						icon: 'success'
					})
				}, 3000)
			},
			claimPrize() {
				this.$emit('claim', { amount: Number(this.rewardAmount) || 7.77 })
				this.dismissPopup('register')
				uni.navigateTo({
					url: '/auth?mode=register'
				})
			},
			clearSpinTimer() {
				if (!this.spinTimer) return
				clearTimeout(this.spinTimer)
				this.spinTimer = null
			}
		}
	}
</script>

<style scoped>
	button { padding: 0; margin: 0; border: 0; background: transparent; line-height: normal; }
	button::after { display: none; }

	.turntable-mask {
		position: fixed;
		inset: 0;
		z-index: 10000;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: calc(28rpx + env(safe-area-inset-top)) 0 calc(28rpx + env(safe-area-inset-bottom));
		background: rgba(4, 6, 8, 0.74);
		backdrop-filter: blur(8rpx);
		animation: maskIn 220ms ease both;
	}

	.turntable-dialog {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100vw;
		box-sizing: border-box;
		animation: dialogIn 280ms cubic-bezier(0.2, 0.84, 0.32, 1.12) both;
	}

	.close-btn {
		position: absolute;
		left: 50%;
		bottom: 20rpx;
		z-index: 8;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 68rpx;
		height: 68rpx;
		margin: 0;
		border-radius: 18rpx;
		background: rgba(21, 41, 72, 0.88);
		box-shadow: 0 8rpx 22rpx rgba(0, 0, 0, 0.34);
		transform: translateX(-50%);
	}

	.wheel-composition { position: relative; flex-shrink: 0; width: 155vw; height: 155vw; max-width: none; max-height: none; }
	.background-layer, .wheel-layer { position: absolute; inset: 0; width: 100%; height: 100%; }
	.background-layer { z-index: 1; pointer-events: none; transform: translateX(1.8%) scale(0.9); transform-origin: center; }
	.wheel-layer { z-index: 2; display: flex; align-items: center; justify-content: center; transform: translateY(1.3%); }
	.wheel-rotor { position: relative; z-index: 2; width: 52.5%; height: 52.5%; will-change: transform; transform-origin: 50% 50%; }
	.wheel-image { position: absolute; inset: 0; width: 100%; height: 100%; }
	.pointer-layer { position: absolute; z-index: 4; top: 38%; left: 50%; width: 12%; height: 12%; transform: translateX(-50%); pointer-events: none; filter: drop-shadow(0 5rpx 7rpx rgba(10, 14, 20, 0.48)); }

	.prize-node { position: absolute; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 102rpx; pointer-events: none; }
	.prize-label { color: #ffffff; font-size: 24rpx; font-weight: 950; line-height: 1; white-space: nowrap; text-shadow: -2rpx -2rpx 0 #142849, 2rpx -2rpx 0 #142849, -2rpx 2rpx 0 #142849, 2rpx 2rpx 0 #142849, 0 4rpx 8rpx rgba(0,0,0,0.46); }
	.prize-cash-wrap { position: relative; width: 78rpx; height: 66rpx; margin-top: 1rpx; transform-origin: center; }
	.prize-cash { width: 100%; height: 100%; filter: drop-shadow(0 3rpx 3rpx rgba(0,0,0,0.34)); }
	.cash-symbol { position: absolute; left: 50%; top: 50%; color: #f7ffd7; font-size: 25rpx; font-weight: 950; line-height: 1; text-shadow: 0 2rpx 3rpx rgba(19, 42, 78,0.7); transform: translate(-50%, -50%); }
	.prize-node.is-losing { width: 82rpx; }
	.prize-node.is-losing .prize-label { color: #E0D4C0; font-size: 20rpx; white-space: normal; text-align: center; line-height: 1.08; }
	.prize-node.is-guaranteed .prize-label { color: #F5C34A; font-size: 27rpx; }

	.winning-sector-svg { position: absolute; inset: 0; z-index: 5; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
	.winning-sector-path { fill: rgba(144, 162, 191, 0.16); stroke: #E9C15B; stroke-width: 1.65; stroke-linejoin: round; vector-effect: non-scaling-stroke; filter: drop-shadow(0 0 4rpx rgba(227, 46, 52, 0.46)) drop-shadow(0 0 9rpx rgba(231, 25, 32, 0.34)); animation: winningSectorFlash 760ms ease-in-out infinite alternate; }

	.claim-guide { position: absolute; left: 50%; bottom: 112rpx; z-index: 12; width: 430rpx; height: 92rpx; transform: translateX(-50%); animation: claimGuideIn 260ms ease-out both; }
	.claim-btn { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; border: 4rpx solid #E33238; border-radius: 22rpx; background: linear-gradient(180deg, #94A5C1 0%, #caff6a 100%); box-shadow: 0 10rpx 28rpx rgba(0,0,0,0.36), inset 0 3rpx 7rpx rgba(255,255,255,0.72); }
	.claim-btn text { color: #111608; font-size: 31rpx; font-weight: 950; letter-spacing: 1rpx; }
	.claim-hand { position: absolute; right: -28rpx; bottom: -70rpx; z-index: 2; width: 126rpx; height: 126rpx; pointer-events: none; filter: drop-shadow(0 7rpx 8rpx rgba(0,0,0,0.28)); animation: claimHandSwipe 1.35s ease-in-out infinite; }

	.start-btn {
		position: absolute;
    top:45%;
    left: 45%;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 112rpx;
		height: 112rpx;
		border: 8rpx solid #DA494E;
		border-radius: 50%;
		background: linear-gradient(145deg, #F04A4F, #DE1017 66%, #9A0A0F);
		box-shadow: inset 0 9rpx 12rpx rgba(255,255,255,0.4), 0 0 0 6rpx #163465, 0 12rpx 28rpx rgba(16, 34, 64,0.58);
	}
	.start-btn:active { transform: scale(0.94); }
	.start-btn text { color: #EDD08A; font-size: 40rpx; font-weight: 900; letter-spacing: 2rpx; text-shadow: 0 4rpx 3rpx rgba(18, 39, 73,0.58); }
	.spin-dots { display: flex; align-items: center; justify-content: center; gap: 10rpx; height: 34rpx; }
	.spin-dot { display: block; width: 13rpx; height: 13rpx; border-radius: 50%; background: #EDD08A; box-shadow: 0 3rpx 4rpx rgba(18, 39, 73,0.5); animation: spinDotWave 900ms ease-in-out infinite; animation-delay: -300ms; }
	.spin-dot:nth-child(2) { animation-delay: -150ms; }
	.spin-dot:nth-child(3) { animation-delay: 0ms; }

	@keyframes maskIn { from { opacity: 0; } to { opacity: 1; } }
	@keyframes dialogIn { from { opacity: 0; transform: translateY(28rpx) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
	@keyframes winningSectorFlash {
    from { opacity: 0.42; stroke: #E33036; stroke-width: 1.2; }
    to { opacity: 1; stroke: #ffffff; stroke-width: 2.15; }
	}
	@keyframes claimGuideIn { from { opacity: 0; transform: translate(-50%, 18rpx) scale(0.96); } to { opacity: 1; transform: translate(-50%, 0) scale(1); } }
	@keyframes claimHandSwipe {
		0% { opacity: 0; transform: translate(42rpx, 42rpx) scale(0.9); }
		18% { opacity: 1; }
		62% { opacity: 1; transform: translate(-6rpx, -10rpx) scale(1); }
		100% { opacity: 0; transform: translate(-30rpx, -34rpx) scale(0.96); }
	}
	@keyframes spinDotWave {
		0%, 100% { transform: translateY(5rpx); }
		50% { transform: translateY(-8rpx); }
	}

	@media screen and (max-height: 650px) {
		.wheel-composition { width: min(155vw, 88vh); height: min(155vw, 88vh); }
	}
</style>
