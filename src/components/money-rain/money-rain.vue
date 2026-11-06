<template>
	<!-- 红包雨：钞票飘落层（可直接点钞票抢） + 活动面板 -->
	<teleport to="body">
		<view v-if="visible" class="money-rain-root" :class="{ 'is-playing': isPlaying }">
			<view class="mr-mask"></view>

			<!-- 钞票飘落层：每张钞票都可点击，点中即抢 -->
			<view class="mr-layer">
				<view
					v-for="packet in packets"
					:key="packet.id"
					class="mr-note"
					:class="{ 'is-caught': packet.caught }"
					:style="packet.style"
					@tap="onNoteTap(packet)"
				></view>
			</view>

			<!-- 抓取反馈：每点一张钞票，浮出 +$x.xx 或「空」 -->
			<view class="mr-bubble-layer">
				<view
					v-for="bubble in bubbles"
					:key="bubble.id"
					class="mr-bubble"
					:class="{ 'is-empty': bubble.isEmpty }"
					:style="bubble.style"
				>{{ bubble.text }}</view>
			</view>

			<!-- 抢钱中：面板收起，只留顶部一条极简信息（倒计时 / 已抢），屏幕全给钞票 -->
			<view v-if="isPlaying" class="mr-hud">
				<view class="mr-hud-pills">
					<view class="mr-hud-pill">
						<text class="mr-hud-time">{{ countdownText }}</text>
					</view>
					<view class="mr-hud-pill">
						<text class="mr-hud-money">{{ grabbedText }}</text>
					</view>
				</view>
				<text v-if="hintVisible" class="mr-hud-tip">{{ $t('home.moneyRain.tapHint') }}</text>
				<button class="mr-hud-exit" @tap="onClose">
					<uni-icons type="closeempty" size="18" color="rgba(255, 232, 178, 0.7)"></uni-icons>
				</button>
			</view>

			<!-- 活动面板：待开抢 / 本场结束 / 已领取（抢钱中不显示） -->
			<view v-if="showDialog" class="mr-dialog">
				<button class="mr-close" @tap="onClose">
					<uni-icons type="closeempty" size="22" color="rgba(255, 232, 178, 0.85)"></uni-icons>
				</button>

				<view class="mr-glow"></view>

				<text class="mr-title">{{ titleText }}</text>
				<text v-if="subtitleText" class="mr-subtitle">{{ subtitleText }}</text>

				<view v-if="phase === 'ready'" class="mr-lines">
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
					:class="{ 'mr-action-done': claimed || (inactive && !isOver), 'mr-action-loading': claiming }"
					:disabled="claiming || claimed || (inactive && !isOver)"
					@tap="onAction"
				>{{ actionText }}</button>
			</view>
		</view>
	</teleport>
</template>

<script>
	import { formatCountdown, formatRainMoney } from '@/utils/money-rain.js'

	const NOTE_SOURCES = [
		'/static/beijn/hongbaoyu/banknote1.png',
		'/static/beijn/hongbaoyu/banknote2.png',
		'/static/beijn/hongbaoyu/banknote3.png'
	]

	// 同时存在于屏幕上的钞票上限，避免低端机掉帧
	// 钞票变大后同屏数量适当收一点，避免满屏堆叠、也降低低端机压力
	const MAX_PACKETS = 18
	const SPAWN_INTERVAL = 110

	// 一场抢红包的时长（秒）：默认 30 秒，最多 30 秒、最少 10 秒（场次快结束时按剩余时间缩）
	const MAX_PLAY_SECONDS = 30
	const MIN_PLAY_SECONDS = 10
	// 收尾：结束前这段时间不再生成新钞票，让空中已有的钞票落完，避免「时间到」时钞票突然消失
	const TAIL_MS = 5000
	// 操作提示显示多久
	const HINT_MS = 6000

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
			},
			// 本场接口返回的总额度（null = 还没领，第一下点钞票才去领）
			total: {
				type: Number,
				default: null
			},
			// 本场可抢时长（秒）：由父组件按场次剩余时间给，默认 30 秒
			duration: {
				type: Number,
				default: MAX_PLAY_SECONDS
			}
		},
		emits: ['close', 'action', 'grab', 'grabbed', 'over'],
		data() {
			return {
				// ready 待开抢（面板+按钮） / playing 抢钱中（只剩钞票） / over 本场结束（结算面板）
				phase: 'ready',
				// 抢钱剩余秒数（HUD 显示）
				remainSeconds: 0,
				hintVisible: false,
				packets: [],
				bubbles: [],
				spawnTimer: null,
				playTimer: null,
				tailTimer: null,
				hudTimer: null,
				hintTimer: null,
				seq: 0,
				bubbleSeq: 0,
				// 本次已经抢到（已揭示）的金额，严格不超过 total
				grabbed: 0,
				// 首次点击：挂在等接口总额那一下
				pendingTap: false,
				pendingLeft: ''
			}
		},
		computed: {
			// 抢钱中：面板收起，屏幕交给钞票
			isPlaying() {
				return this.phase === 'playing'
			},
			showDialog() {
				return this.phase !== 'playing'
			},
			countdownText() {
				return formatCountdown(this.remainSeconds)
			},
			grabbedText() {
				return formatRainMoney(this.grabbed)
			},
			// 本场还没从接口拿到总额
			pending() {
				return this.total === null || this.total === undefined
			},
			// 还没被抢走的余额
			remaining() {
				if (this.pending) return 0
				return Math.max(0, Math.round((Number(this.total) - this.grabbed) * 100) / 100)
			},
			titleText() {
				if (this.isOver) return this.$t('home.moneyRain.overTitle')
				return this.title || this.$t('home.moneyRain.title')
			},
			subtitleText() {
				// 结算面板不再重复副标题，只留金额
				if (this.isOver) return ''
				return this.subtitle || this.$t('home.moneyRain.subtitle')
			},
			lineTexts() {
				if (this.lines && this.lines.length) return this.lines
				return [this.$t('home.moneyRain.line1'), this.$t('home.moneyRain.line2')]
			},
			// 本场已结束、还没收下：结算面板
			isOver() {
				return this.phase === 'over' && !this.claimed
			},
			// 金额区：待开抢是场次倒计时；结束时是本场共抢到；已领后换成实际到账金额
			amountText() {
				if (this.claimed && this.claimedAmount) return this.claimedAmount
				if (this.isOver) return formatRainMoney(this.pending ? 0 : this.total)
				return this.amount || '--:--'
			},
			amountNoteText() {
				if (this.claimed) return this.$t('home.moneyRain.claimedNote')
				if (this.isOver) return this.$t('home.moneyRain.overNote')
				return this.amountNote || this.$t('home.moneyRain.amountNote')
			},
			actionText() {
				if (this.claimed) return this.$t('home.moneyRain.claimed')
				if (this.claiming) return this.$t('home.moneyRain.claiming')
				// 结算确认优先于场次到点：抢钱结束时场次往往刚好归零（inactive=true），
				// 此时按钮必须是「知道了」，不能被「未到活动时间」抢走
				if (this.isOver) return this.action || this.$t('home.moneyRain.overConfirm')
				if (this.inactive) return this.action || this.$t('home.moneyRain.notStarted')
				return this.action || this.$t('home.moneyRain.action')
			}
		},
		watch: {
			visible: {
				immediate: true,
				handler(value) {
					if (value) {
						// 打开时先停在「待开抢」：面板 + 立即抢红包，点了才开始下雨
						this.resetSession()
						if (!this.claimed && !this.inactive && !this.pending) this.startPlay()
						return
					}
					this.stopEverything()
				}
			},
			// 领取失败（请求结束但总额仍为空）：放开挂起状态，允许再点
			claiming(value) {
				if (!value && this.pending) this.pendingTap = false
			},
			// 本场总额回来 → 立刻开抢（面板收起，钞票开始落）
			total: {
				handler(value) {
					if (value === null || value === undefined) return
					this.grabbed = 0
					if (this.phase === 'ready' && !this.claimed) this.startPlay()
					if (!this.pendingTap) return
					this.pendingTap = false
					this.reveal(this.pendingLeft)
				}
			},
			// 场次提前结束：直接收尾结算
			inactive(value) {
				if (value && this.phase === 'playing') this.endPlay()
			}
		},
		beforeUnmount() {
			this.stopEverything()
		},
		methods: {
			// ------------------------------------------------------------------
			// 一场的节奏：待开抢 →（点按钮/拿到额度）→ 抢钱中 30 秒 → 结算
			// ------------------------------------------------------------------
			startPlay() {
				if (this.phase === 'playing' || this.claimed) return
				const seconds = Math.min(
					MAX_PLAY_SECONDS,
					Math.max(MIN_PLAY_SECONDS, Math.round(Number(this.duration) || MAX_PLAY_SECONDS))
				)
				const totalMs = seconds * 1000
				const tailMs = Math.min(TAIL_MS, Math.round(totalMs * 0.25))

				this.phase = 'playing'
				this.remainSeconds = seconds
				this.hintVisible = true
				this.grabbed = 0
				this.startRain()

				// 收尾：提前停生成，空中钞票继续落完
				this.tailTimer = setTimeout(() => this.stopSpawn(), totalMs - tailMs)
				// 时间到 → 结算
				this.playTimer = setTimeout(() => this.endPlay(), totalMs)
				// HUD 倒计时（只做展示，结束以 playTimer 为准）
				this.hudTimer = setInterval(() => {
					this.remainSeconds = Math.max(0, this.remainSeconds - 1)
				}, 1000)
				this.hintTimer = setTimeout(() => {
					this.hintVisible = false
				}, HINT_MS)
			},
			endPlay() {
				if (this.phase !== 'playing') return
				this.stopSpawn()
				this.stopPlayTimers()
				this.hintVisible = false
				this.bubbles = []
				// 没点完的余量也算本场（后端一次性入账），避免 HUD 数字和结算金额对不上
				if (!this.pending) {
					this.grabbed = Math.round(Number(this.total) * 100) / 100
					this.$emit('grabbed', { amount: 0, grabbed: this.grabbed, total: this.total })
				}
				this.phase = 'over'
				this.$emit('over', { grabbed: this.grabbed, total: this.total })
			},
			stopPlayTimers() {
				if (this.playTimer) {
					clearTimeout(this.playTimer)
					this.playTimer = null
				}
				if (this.tailTimer) {
					clearTimeout(this.tailTimer)
					this.tailTimer = null
				}
				if (this.hudTimer) {
					clearInterval(this.hudTimer)
					this.hudTimer = null
				}
				if (this.hintTimer) {
					clearTimeout(this.hintTimer)
					this.hintTimer = null
				}
			},
			resetSession() {
				this.stopPlayTimers()
				this.phase = 'ready'
				this.remainSeconds = 0
				this.hintVisible = false
				this.bubbles = []
				this.grabbed = 0
				this.pendingTap = false
				this.pendingLeft = ''
			},
			stopEverything() {
				this.resetSession()
				this.stopRain()
			},
			startRain() {
				if (this.spawnTimer) return
				// 开场钞票一律从屏幕上方落下，只用一点延迟错开（不能再用负延迟，
				// 负延迟等于把动画快进到中段，钞票会凭空出现在屏幕中间）
				for (let i = 0; i < 8; i++) this.spawnPacket(randomBetween(0, 1.1))
				this.spawnTimer = setInterval(() => this.spawnPacket(0), SPAWN_INTERVAL)
			},
			// 只停生成，不清理已生成的（收尾阶段让它们自然落完）
			stopSpawn() {
				if (this.spawnTimer) {
					clearInterval(this.spawnTimer)
					this.spawnTimer = null
				}
			},
			stopRain() {
				this.stopSpawn()
				this.packets = []
			},
			spawnPacket(startDelay) {
				if (!this.visible || this.phase !== 'playing') return
				if (this.packets.length >= MAX_PACKETS) return
				const id = this.seq++
				// 26~38vw：375 屏宽约 98~142px，下落中的钞票也点得到（用户反馈 16~24vw 太小点不中）
				// （vw 随屏宽自适应，内联样式里不能用 rpx）
				const width = randomBetween(26, 38)
				const height = width * randomBetween(0.72, 0.92)
				const duration = randomBetween(3.4, 6.2)
				const delay = Math.max(0, Number(startDelay) || 0)
				const rotate = Math.round(randomBetween(180, 700)) * (Math.random() < 0.5 ? 1 : -1)
				const drift = randomBetween(-8, 8)
				const style = {
					left: randomBetween(0, 94).toFixed(2) + 'vw',
					width: width.toFixed(2) + 'vw',
					height: height.toFixed(2) + 'vw',
					backgroundImage: 'url(' + NOTE_SOURCES[id % NOTE_SOURCES.length] + ')',
					animationDuration: duration.toFixed(2) + 's',
					animationDelay: delay.toFixed(2) + 's',
					'--mr-rotate': rotate + 'deg',
					'--mr-drift': drift.toFixed(2) + 'vw'
				}
				this.packets.push({ id, style })
				setTimeout(() => {
					this.packets = this.packets.filter((item) => item.id !== id)
				}, (duration + delay + 1.2) * 1000)
			},
			onClose() {
				this.$emit('close')
			},
			onAction() {
				// 待开抢：点「立即抢红包」→ 父组件去领本场额度；额度回来才正式开抢
				this.$emit('action')
			},
			// 点钞票抢钱：
			// - 还没拿到本场总额 → 第一下点击去领（父组件调接口），把这一下挂起等总额回来
			// - 已拿到总额 → 从剩余额度里随机切一笔出来（可能是空），累计 + 浮动气泡
			onNoteTap(packet) {
				if (!packet || packet.caught) return
				const left = packet.style.left
				this.catchPacket(packet)

				// 结算后 / 非抢钱阶段的钞票只做消失动画，不再算钱
				if (this.phase !== 'playing') return
				if (this.inactive || this.claimed) return

				if (this.pending) {
					// 请求中不重复发起，只做抓取动画
					if (this.claiming || this.pendingTap) return
					this.pendingTap = true
					this.pendingLeft = left
					this.$emit('grab', packet.id)
					return
				}

				this.reveal(left)
			},
			// 从剩余额度里切一笔：有一定概率是空手；最后一笔自动补齐，保证累计 == 总额
			reveal(left) {
				const remaining = this.remaining
				const amount = this.pickAmount(remaining)
				this.grabbed = Math.round((this.grabbed + amount) * 100) / 100
				this.popBubble(left, amount)
				this.$emit('grabbed', {
					amount,
					grabbed: this.grabbed,
					total: this.total
				})
				// 额度提前抢完不结束本场：钞票继续落、继续可以点（点空），到点再结算
			},
			pickAmount(remaining) {
				if (!(remaining > 0)) return 0
				// 剩余很少时直接给完，避免尾差拖太久
				if (remaining <= 0.3) return remaining
				// 空手概率：额度越大越容易空，最多 28%
				const emptyRate = remaining > 1 ? 0.28 : 0.15
				if (Math.random() < emptyRate) return 0
				// 每笔切掉剩余的 18%~50%，六七下左右能抢完
				const amount = remaining * randomBetween(0.18, 0.5)
				return Math.min(remaining, Math.max(0.01, Math.round(amount * 100) / 100))
			},
			// 抓走这张钞票（放大淡出）
			catchPacket(packet) {
				packet.caught = true
				setTimeout(() => {
					this.packets = this.packets.filter((item) => item.id !== packet.id)
				}, 320)
			},
			// 在钞票位置浮出金额气泡
			popBubble(left, amount) {
				const id = this.bubbleSeq++
				const isEmpty = !(amount > 0)
				this.bubbles.push({
					id,
					isEmpty,
					text: isEmpty ? this.$t('home.moneyRain.grabEmpty') : '+$' + Number(amount).toFixed(2),
					style: { left: left || '42vw' }
				})
				setTimeout(() => {
					this.bubbles = this.bubbles.filter((item) => item.id !== id)
				}, 900)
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

	/* 抢钱中：压暗一点背景，钞票更清楚（面板此时已收起） */
	.money-rain-root.is-playing .mr-mask {
		background: rgba(4, 4, 4, 0.62);
	}

	/* 抢钱中顶部信息条：倒计时 + 已抢，轻量、不吃点击 */
	.mr-hud {
		position: absolute;
		top: calc(24rpx + env(safe-area-inset-top, 0px));
		left: 0;
		right: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14rpx;
		pointer-events: none;
		z-index: 3;
	}

	.mr-hud-pills {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.mr-hud-pill {
		padding: 10rpx 26rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		background: rgba(10, 8, 4, 0.62);
	}

	.mr-hud-time {
		font-size: 30rpx;
		font-weight: 700;
		letter-spacing: 1rpx;
		font-variant-numeric: tabular-nums;
		color: #ffe8b2;
	}

	.mr-hud-money {
		font-size: 30rpx;
		font-weight: 700;
		color: #ffd76a;
	}

	.mr-hud-tip {
		font-size: 22rpx;
		color: rgba(255, 232, 178, 0.78);
	}

	/* 中途退出：只有抢钱中才出现（此时面板已收起） */
	.mr-hud-exit {
		position: absolute;
		top: 0;
		right: 20rpx;
		width: 62rpx;
		height: 62rpx;
		padding: 0;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border: none;
		border-radius: 50%;
		background: rgba(10, 8, 4, 0.55);
		line-height: 1;
		pointer-events: auto;
	}

	.mr-hud-exit::after {
		border: none;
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
		/* both：延迟期间就套用 0% 帧（停在屏幕上方外），不然会有一张静止钞票贴在顶部 */
		animation-fill-mode: both;
		/* 父层 pointer-events:none，这里单独打开：钞票本身可点 */
		pointer-events: auto;
		cursor: pointer;
	}

	/* 抓取反馈气泡层：不吃点击 */
	.mr-bubble-layer {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.mr-bubble {
		position: absolute;
		top: 52vh;
		transform: translateX(-50%);
		font-size: 34rpx;
		font-weight: 700;
		white-space: nowrap;
		color: #ffd76a;
		text-shadow: 0 4rpx 18rpx rgba(255, 176, 32, 0.6);
		animation: mr-bubble-float 0.9s ease-out forwards;
	}

	.mr-bubble.is-empty {
		font-size: 28rpx;
		color: rgba(255, 245, 220, 0.62);
		text-shadow: none;
	}

	@keyframes mr-bubble-float {
		0% {
			transform: translate(-50%, 14rpx) scale(0.8);
			opacity: 0;
		}
		20% {
			transform: translate(-50%, 0) scale(1.06);
			opacity: 1;
		}
		68% {
			opacity: 1;
		}
		100% {
			transform: translate(-50%, -96rpx) scale(1);
			opacity: 0;
		}
	}

	/* 点中钞票：原地放大淡出（用 !important 压掉内联的 animation-duration） */	.mr-note.is-caught {
		animation-name: mr-catch !important;
		animation-duration: 0.32s !important;
		animation-timing-function: ease-out !important;
		animation-iteration-count: 1 !important;
		animation-fill-mode: forwards !important;
	}

	@keyframes mr-catch {
		0% {
			transform: scale(1);
			opacity: 1;
		}
		100% {
			transform: scale(1.7);
			opacity: 0;
		}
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
