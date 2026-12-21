<template>
	<view v-if="visible" class="rp-mask" @tap="onMaskTap">
		<view class="rp-wrap" @tap.stop="onOpen">
			<image
				v-show="!opened"
				class="rp-img"
				:class="{ 'is-loading': claiming }"
				src="/static/redPacket/redEnvelope.png"
				mode="widthFix"
			></image>
			<image
				v-show="opened"
				class="rp-img"
				src="/static/redPacket/openRedEnvelopes.png"
				mode="widthFix"
			></image>
			<text v-if="opened && displayAmount" class="rp-amount">{{ currencySymbol }}{{ displayAmount }}</text>
		</view>
		<view class="rp-close" @tap.stop="close">
			<svg class="rp-close-icon" viewBox="0 0 22.13335 22.13334" fill="none" aria-hidden="true">
				<path
					d="M0.68131 0.675872C1.58985 -0.225356 3.06167 -0.225225 3.97029 0.675872L11.2555 7.90361L18.1629 1.05346C19.0712 0.153196 20.5434 0.15337 21.4519 1.05346C22.3605 1.95493 22.3605 3.41786 21.4519 4.31933L14.5473 11.1667L21.2474 17.8139C22.1556 18.7154 22.1557 20.1784 21.2474 21.0798C20.3388 21.9811 18.8642 21.9809 17.9555 21.0798L11.2555 14.4325L4.17762 21.4574C3.26909 22.3588 1.79731 22.3585 0.888646 21.4574C-0.0199905 20.5559 -0.0276715 20.0958 0.888646 19.1943C1.80305 18.2947 6.25554 13.93892 6.25554 13.93892L0.68131 7.93892C-0.226991 7.03861 -0.227215 5.57799 0.68131 4.67651Z"
					fill="currentColor"
				/>
			</svg>
		</view>
	</view>
</template>

<script>
	import { queryRedPacket } from '@/api/red-packet.js'
	import { claimPendingRedPacket, dismissRedPacketFromUrl } from '@/utils/red-packet-claim.js'
	import { redPacketStore, patchRedPacketStore, subscribeRedPacketStore } from '@/store/red-packet-store.js'
	import { CURRENCY_SYMBOL } from '@/utils/auth-storage.js'
	import { showToast } from '@/utils/toast.js'
	import { t } from '@/i18n/index.js'

	/**
	 * 邀请红包弹层（对齐 brazil-f-f 的 components/phone/RedPacketPopup.vue）。
	 *
	 * 未开：整张红包图可点，点一下调 claim 领取；
	 * 已开（领取成功 / 之前已领过）：换成拆开的图 + 中间显示金额。
	 * 关闭时把本地序列号和地址栏的 hb 一起擦掉，刷新不会重复弹。
	 *
	 * 层级 950：高于充值面板(900)，低于登录层(1000)——登录时不能被红包挡住。
	 */
	export default {
		name: 'RedPacketPopup',
		data() {
			return {
				visible: false,
				opened: false,
				amount: '',
				claiming: false,
				currencySymbol: CURRENCY_SYMBOL,
				_off: null
			}
		},
		computed: {
			displayAmount() {
				const amount = this.amount
				if (amount === '' || amount == null) return ''
				const num = Number(amount)
				return Number.isFinite(num) ? num.toFixed(2) : String(amount)
			}
		},
		mounted() {
			this._off = subscribeRedPacketStore((store) => {
				this.visible = store.show
				this.opened = store.opened
				this.amount = store.amount
				this.claiming = store.claiming
			})
		},
		beforeUnmount() {
			if (this._off) this._off()
			this._off = null
		},
		methods: {
			close() {
				patchRedPacketStore({ show: false })
				dismissRedPacketFromUrl()
			},
			onMaskTap() {
				// 参考项目 :close-on-click-overlay="false" —— 点遮罩不关，避免误触把红包弄丢
			},
			async onOpen() {
				if (this.opened || this.claiming) return
				patchRedPacketStore({ claiming: true })
				try {
					const amount = await claimPendingRedPacket()
					patchRedPacketStore({
						amount: amount == null ? '' : amount,
						opened: true
					})
				} catch (error) {
					const code = String((error && error.code != null ? error.code : (error && error.data && error.data.code)) || '')
					if (code === '1127') {
						// 已领过：后端不给金额，再查一次拿 claimAmount 展示
						await this.fillAmountFromQuery()
						patchRedPacketStore({ opened: true })
					} else if (['401', '4011', '4012', '4013'].indexOf(code) === -1) {
						// 登录态问题保留弹层（登录完回来还能领）；其余直接收掉
						const message = (error && error.message) || t('serviceError.REQUEST_FAILED')
						showToast.error(message)
						patchRedPacketStore({ show: false })
					}
				} finally {
					patchRedPacketStore({ claiming: false })
				}
			},
			async fillAmountFromQuery() {
				let serial = ''
				try {
					serial = localStorage.getItem('hb') || ''
				} catch (e) {}
				if (!serial) return
				try {
					const data = await queryRedPacket(serial)
					const payload = (data && data.data) || data
					if (payload && payload.claimAmount != null) {
						patchRedPacketStore({ amount: payload.claimAmount })
					}
				} catch (error) {}
				try {
					localStorage.removeItem('hb')
				} catch (e) {}
			}
		}
	}
</script>

<style scoped>
	.rp-mask {
		position: fixed;
		top: 50%;
		left: 50%;
		z-index: 950;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 100vw;
		height: 100vh;
		height: 100dvh;
		transform: translate(-50%, -50%);
		overflow: hidden;
		background: rgba(3, 6, 3, 0.62);
	}

	.rp-wrap {
		position: relative;
		width: 540rpx;
		max-width: 72vw;
	}

	.rp-img {
		display: block;
		width: 100%;
		height: auto;
		user-select: none;
		-webkit-user-drag: none;
	}

	.rp-img.is-loading {
		opacity: 0.75;
	}

	.rp-amount {
		position: absolute;
		top: 24%;
		left: 50%;
		transform: translateX(-50%);
		color: #c9a227;
		font-size: 48rpx;
		font-weight: 700;
		line-height: 1;
		white-space: nowrap;
		text-shadow: 0 2rpx 6rpx rgba(255, 255, 255, 0.35);
	}

	.rp-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 72rpx;
		height: 72rpx;
		margin-top: 32rpx;
		color: #ffffff;
	}

	.rp-close-icon {
		width: 44rpx;
		height: 44rpx;
	}
</style>
