<template>
	<view class="bonus-mask" @tap="closePopup">
		<view class="bonus-dialog" @tap.stop>
			<view class="bonus-artboard">
				<image class="bonus-background" src="/static/homeTurntable/background2.webp" mode="aspectFit"></image>

				<view class="brand-area">
					<image class="brand-icon" :src="brandIcon" mode="aspectFit"></image>
					<text class="brand-name">{{ brandName }}</text>
				</view>

				<text class="bonus-title">{{ $t('home.registerBonusPopup.title') }}</text>

				<view class="amount-area">
					<text v-if="hasStarted" class="amount-ghost amount-ghost--top">{{ formatAmount(previousAmount) }}</text>
					<view class="amount-main-wrap">
						<text :class="['amount-main', { rolling: isRolling, settled: hasSettled }]">
							{{ hasStarted ? formatAmount(displayAmount) : $t('home.registerBonusPopup.pendingAmount') }}
						</text>
					</view>
					<text v-if="hasStarted" class="amount-ghost amount-ghost--bottom">{{ formatAmount(nextAmount) }}</text>
					<text class="amount-hint">{{ $t('home.registerBonusPopup.amountHint') }}</text>
				</view>

				<view class="bonus-side bonus-side--left">
					<text>{{ $t('home.registerBonusPopup.newUsers') }}</text>
				</view>
				<view class="bonus-side bonus-side--right">
					<text>{{ $t('home.registerBonusPopup.free') }}</text>
				</view>

				<button :class="['register-btn', { rolling: isRolling, 'is-claim': !hasStarted }]" @tap.stop="handlePrimaryAction">
					<text>{{ $t(primaryActionKey) }}</text>
					<text v-if="hasSettled" class="register-arrow">››</text>
				</button>
				<text class="register-hint">{{ $t('home.registerBonusPopup.registerHint') }}</text>
			</view>

			<button class="bonus-close" @tap.stop="closePopup">
				<uni-icons type="closeempty" size="27" color="#ffffff"></uni-icons>
			</button>
		</view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import { markHomeTurntableDismissed } from '@/utils/home-turntable-popup.js'

	const ROLLING_AMOUNTS = [3, 5, 7, 10, 15, 18.8,35,50,77.7,88.8,99.9]

	export default {
		name: 'HomeRegisterBonusPopup',
		props: {
			rewardAmount: {
				type: Number,
				default: 18.8
			}
		},
		data() {
			return {
				displayAmount: ROLLING_AMOUNTS[0],
				previousAmount: ROLLING_AMOUNTS[1],
				nextAmount: ROLLING_AMOUNTS[2],
				hasStarted: false,
				isRolling: false,
				hasSettled: false,
				rollTimer: null,
				stopTimer: null
			}
		},
		computed: {
			brandIcon() {
				return siteConfig.logo_icon || siteConfig.logo
			},
			brandName() {
				return siteConfig.name || ''
			},
			finalAmount() {
				const amount = Number(this.rewardAmount)
				return Number.isFinite(amount) && amount > 0 ? amount : 18.8
			},
			primaryActionKey() {
				if (this.isRolling) return 'home.registerBonusPopup.revealingBonus'
				return this.hasSettled
					? 'home.registerBonusPopup.registerNow'
					: 'home.registerBonusPopup.claimMyBonus'
			}
		},
		beforeDestroy() {
			this.clearTimers()
		},
		beforeUnmount() {
			this.clearTimers()
		},
		methods: {
			formatAmount(value) {
				const amount = Number(value)
				if (!Number.isFinite(amount)) return '$0'
				return `$${amount.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}`
			},
			getRandomAmount(exclude) {
				const candidates = ROLLING_AMOUNTS.filter((amount) => amount !== exclude)
				return candidates[Math.floor(Math.random() * candidates.length)]
			},
			startAmountRoll() {
				if (this.isRolling || this.hasSettled) return
				this.hasStarted = true
				this.isRolling = true
				this.rollTimer = setInterval(() => {
					this.previousAmount = this.displayAmount
					this.displayAmount = this.nextAmount
					this.nextAmount = this.getRandomAmount(this.displayAmount)
				}, 90)
				this.stopTimer = setTimeout(() => this.stopAmountRoll(), 2400)
			},
			stopAmountRoll() {
				if (this.stopTimer) {
					clearTimeout(this.stopTimer)
					this.stopTimer = null
				}
				if (this.rollTimer) {
					clearInterval(this.rollTimer)
					this.rollTimer = null
				}
				this.previousAmount = this.getRandomAmount(this.finalAmount)
				this.displayAmount = this.finalAmount
				this.nextAmount = this.getRandomAmount(this.finalAmount)
				this.isRolling = false
				this.hasSettled = true
			},
			closePopup() {
				markHomeTurntableDismissed('register-bonus-close')
				this.$emit('close')
			},
			handlePrimaryAction() {
				if (this.isRolling) return
				if (!this.hasSettled) {
					this.startAmountRoll()
					return
				}
				this.goRegister()
			},
			goRegister() {
				markHomeTurntableDismissed('register-bonus-register')
				this.$emit('claim', { amount: this.finalAmount })
				this.$emit('close')
				uni.navigateTo({ url: '/auth?mode=register' })
			},
			clearTimers() {
				if (this.rollTimer) clearInterval(this.rollTimer)
				if (this.stopTimer) clearTimeout(this.stopTimer)
				this.rollTimer = null
				this.stopTimer = null
			}
		}
	}
</script>

<style scoped>
	button { margin: 0; padding: 0; border: 0; background: transparent; line-height: normal; }
	button::after { display: none; }

	.bonus-mask {
		position: fixed;
		inset: 0;
		z-index: 10000;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: calc(22rpx + env(safe-area-inset-top)) 0 calc(22rpx + env(safe-area-inset-bottom));
		background: rgba(5, 10, 9, 0.76);
		backdrop-filter: blur(8rpx);
		animation: bonusMaskIn 220ms ease both;
	}

	.bonus-dialog { position: relative; width: min(100vw, 450px); animation: bonusDialogIn 300ms cubic-bezier(0.2, 0.82, 0.3, 1.1) both; }
	.bonus-artboard { position: relative; width: min(100vw, 450px); height: min(100vw, 450px); }
	.bonus-background {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 118%;
		height: 118%;
		transform: translate(-50%, -50%);
	}

	.brand-area { position: absolute; top: 5.2%; left: 50.5%; display: flex; flex-direction: column; align-items: center; justify-content: center; transform: translateX(-50%); }
	.brand-icon { width: 138rpx; height: 138rpx; border-radius: 50%; filter: drop-shadow(0 2rpx 5rpx rgba(54, 31, 3, 0.3)); }
	.brand-name { margin-top: -5rpx; padding: 0 8rpx 4rpx; color: #3d9954; font-family: "Cooper Black", "Bree Serif", Georgia, "Times New Roman", serif; font-size: 34rpx; font-weight: 950; line-height: 1; letter-spacing: 1rpx; background: linear-gradient(90deg, #2f984d 0%, #4eaa61 48%, #dc665c 58%, #d8544c 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; filter: drop-shadow(0 3rpx 1rpx rgba(89, 61, 22, 0.2)); }

	.bonus-title { position: absolute; top: 30.7%; left: 51%; width: 58%; color: #b95550; font-family: "Cooper Black", "Bree Serif", Georgia, "Times New Roman", serif; font-size: 39rpx; font-weight: 900; line-height: 1; letter-spacing: 0.5rpx; text-align: center; text-shadow: 0 2rpx 0 #f9ddd0, 0 4rpx 5rpx rgba(101, 47, 31, 0.2); transform: translateX(-50%); }
	.amount-area { position: absolute; top: 38%; left: 18%; width: 64%; height: 31%; text-align: center; overflow: visible; }
	.amount-main-wrap { position: absolute; top: 22%; left: 0; width: 100%; height: 105rpx; overflow: hidden; }
	.amount-main { display: block; color: #fffdf2; font-size: 88rpx; font-weight: 950; line-height: 105rpx; letter-spacing: -2rpx;  }
	.amount-main.rolling { animation: amountRolling 180ms linear infinite; filter: blur(0.7rpx); }
	.amount-main.settled {
		animation:
			amountSettled 520ms cubic-bezier(0.18, 0.88, 0.3, 1.25) both,
			amountGlow 1.8s ease-in-out 520ms infinite;
	}
	.amount-ghost { position: absolute; left: 0; width: 100%; color: rgba(219, 255, 246, 0.23); font-size: 48rpx; font-weight: 900; line-height: 1; }
	.amount-ghost--top { top: 3%; }
	.amount-ghost--bottom { top: 69%; }
	.amount-hint { position: absolute; bottom: -8%; left: -5%; width: 110%; color: #fff4cc; font-size: 22rpx; font-weight: 800; line-height: 1.2; text-shadow: 0 3rpx 5rpx rgba(0, 62, 67, 0.42); }

	.bonus-side { position: absolute; z-index: 2; display: flex; align-items: center; justify-content: center; width: 16%; color: #fff; font-size: 21rpx; font-weight: 900; line-height: 1.08; text-align: center; }
	.bonus-side--left { top: 80%; left: 6.5%; }
	.bonus-side--right { top: 81.5%; right: 6.5%; }
	.register-btn { position: absolute; top: 78%; left: 50%; z-index: 3; display: flex; align-items: center; justify-content: center; gap: 12rpx; width: 42%; height: 68rpx; border: 4rpx solid #f6d36c; border-radius: 999rpx; background: linear-gradient(180deg, #fff7be 0%, #f1c55c 72%, #d49b2c 100%); box-shadow: inset 0 4rpx 8rpx rgba(255,255,255,0.78), 0 9rpx 18rpx rgba(38, 27, 4, 0.34); transform: translateX(-50%); animation: registerPulse 1.45s ease-in-out infinite; }
	.register-btn text { color: #173967; font-size: 26rpx; font-weight: 950; white-space: nowrap; }
	.register-btn.is-claim text { font-size: 27rpx; }
	.register-btn .register-arrow { font-size: 35rpx; letter-spacing: -7rpx; }
	.register-btn.rolling { animation: none; opacity: 0.82; }
	.register-hint { position: absolute; top: 88%; left: 50%; z-index: 3; width: 54%; color: #fff7d2; font-size: 20rpx; font-weight: 750; line-height: 1; text-align: center; transform: translateX(-50%); }

	.bonus-close { position: absolute; top: calc(100% + 12rpx); left: 50%; display: flex; align-items: center; justify-content: center; width: 68rpx; height: 68rpx; border-radius: 50%; background: rgba(255,255,255,0.96); box-shadow: 0 9rpx 24rpx rgba(0,0,0,0.34); transform: translateX(-50%); }
	.bonus-close ::v-deep .uni-icons { color: #33404a !important; }

	@keyframes amountRolling {
		0% { opacity: 0.42; transform: translateY(-22rpx); }
		50% { opacity: 1; transform: translateY(0); }
		100% { opacity: 0.42; transform: translateY(22rpx); }
	}
	@keyframes amountSettled { 0% { opacity: 0.4; transform: scale(0.82); } 65% { transform: scale(1.08); } 100% { opacity: 1; transform: scale(1); } }
	@keyframes amountGlow {
		0%, 100% {
			text-shadow:
				0 3rpx 0 rgba(177, 146, 83, 0.52),
				0 0 8rpx rgba(255, 249, 207, 0.26),
				0 8rpx 16rpx rgba(0, 61, 67, 0.26);
		}
		50% {
			text-shadow:
				0 3rpx 0 rgba(177, 146, 83, 0.58),
				0 0 14rpx rgba(255, 246, 174, 0.48),
				0 0 25rpx rgba(255, 207, 91, 0.2),
				0 8rpx 18rpx rgba(0, 61, 67, 0.3);
		}
	}
	@keyframes registerPulse { 0%, 100% { transform: translateX(-50%) scale(1); } 50% { transform: translateX(-50%) scale(1.035); } }
	@keyframes bonusMaskIn { from { opacity: 0; } to { opacity: 1; } }
	@keyframes bonusDialogIn { from { opacity: 0; transform: translateY(28rpx) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }

	@media screen and (min-width: 961px) {
		.bonus-mask {
			left: 50%;
			right: auto;
			width: 450px;
			margin-left: -225px;
		}
	}
</style>
