<template>
	<!-- 红包雨：钞票飘落层（可直接点钞票抢） + 活动面板 -->
	<teleport to="body">
		<view v-if="visible" class="money-rain-root" :class="{ 'is-playing': isPlaying, 'is-modal': showCard }">
			<!-- 遮罩：抢钱中 + 结算/已领取大卡时显示；待开抢横条不遮罩，不挡下方首页滑动 -->
			<view v-if="isPlaying || showCard" class="mr-mask"></view>

			<!-- 钞票飘落层：每张钞票绑定服务端下发的一个红包包，点中即入账 -->
			<view class="mr-layer">
				<view
					v-for="note in notes"
					:key="note.key"
					class="mr-note"
					:class="{ 'is-caught': note.caught }"
					:style="note.style"
					@tap="onNoteTap(note)"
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

			<!--
				待开抢横条：顶部悬浮卡，不铺全屏、不带遮罩，下方首页照常可滚动。
				分两行是因为单行放不下：按钮占掉一百多像素后，西语标题只剩一百五十来像素，
				会被截成「¡Llegó la lluvia de s…」；场次倒计时也没有位置显示。
				第一行标题 + 关闭，第二行倒计时 + 场次 + 参与按钮。
			-->
			<view v-if="showBar" class="mr-bar">
				<view class="mr-bar-head">
					<text class="mr-bar-title">{{ titleText }}</text>
					<button class="mr-bar-close" @tap="onClose">
						<uni-icons type="closeempty" size="18" color="rgba(255, 232, 178, 0.85)"></uni-icons>
					</button>
				</view>

				<view class="mr-bar-foot">
					<text v-if="!inactive" class="mr-bar-clock">{{ amountText }}</text>
					<text class="mr-bar-note">{{ bannerNote }}</text>
					<button
						class="mr-bar-action"
						:class="{ 'mr-bar-action-done': claimed || (inactive && !isOver), 'mr-action-loading': claiming }"
						:disabled="claiming || claimed || (inactive && !isOver)"
						@tap="onAction"
					>{{ actionText }}</button>
				</view>
			</view>

			<!-- 结算 / 已领取大卡：恢复原版居中弹窗样式（金额框 + 按钮） -->
			<view v-if="showCard" class="mr-dialog">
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

	// 同屏钞票上限，避免低端机掉帧
	const MAX_NOTES = 20
	const SPAWN_INTERVAL = 110

	// 空包上限（同屏）：空包只负责「补画面」，不能把真包的位置挤掉。
	// 池子里真包越多，空包越少（真包存在感强，点到的概率也高）；
	// 真包放完了才用空包把雨补满，避免屏幕空掉
	const EMPTY_CAP_RICH = 9
	const EMPTY_CAP_LOW = 12
	const EMPTY_CAP_EMPTY = 18

	// 真包投放节奏：把真包摊到整场里，而不是开场一两秒全放完
	// （每个包之间的间隔 = 距投放截止还剩的时间 / 剩余包数，夹在下面这个区间里）
	const REAL_GAP_MIN = 800
	const REAL_GAP_MAX = 3500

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

	function round2(value) {
		return Math.round((Number(value) || 0) * 100) / 100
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
			// open 请求中 / 已结束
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
			// 服务端拆好的红包包列表：[{ id, amount }]（open 返回，先不入账）
			packets: {
				type: Array,
				default: () => []
			},
			// 点中一包 → 父组件调 /redMoney/grab 入账，返回 Promise<{amount}>
			grabPacket: {
				type: Function,
				default: null
			},
			// 本场可抢时长（秒）：由父组件按场次剩余时间给，默认 30 秒
			duration: {
				type: Number,
				default: MAX_PLAY_SECONDS
			}
		},
		emits: ['close', 'action', 'grabbed', 'over'],
		data() {
			return {
				// ready 待开抢（面板+按钮） / playing 抢钱中（只剩钞票） / over 本场结束（结算面板）
				phase: 'ready',
				// 抢钱剩余秒数（HUD 显示）
				remainSeconds: 0,
				hintVisible: false,
				// 空中的钞票（每张绑定一个服务端包 id）
				notes: [],
				bubbles: [],
				// 还没飘出来的包；钞票落完没点中会回池，本场结束才作废
				pool: [],
				// 下一个真包什么时候放（把真包摊在整场里的节奏控制）
				nextRealAt: 0,
				// 真包投放截止时刻（留够下落和下点击的时间，不放到最后一秒）
				releaseDeadlineAt: 0,
				spawnTimer: null,
				playTimer: null,
				tailTimer: null,
				hudTimer: null,
				hintTimer: null,
				seq: 0,
				bubbleSeq: 0,
				// 本场已入账金额（逐包累加，不再本地随机切分）
				grabbed: 0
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
			// 待开抢横条（头部悬浮条）：只用于 ready 且未领取
			showBar() {
				return this.showDialog && this.phase === 'ready' && !this.claimed
			},
			// 结算 / 已领取：恢复原版居中大卡（带遮罩）
			showCard() {
				return this.showDialog && !this.showBar
			},
			countdownText() {
				return formatCountdown(this.remainSeconds)
			},
			grabbedText() {
				return formatRainMoney(this.grabbed)
			},
			// 本场是否已经拿到服务端拆好的包（open 成功）
			hasPackets() {
				return Array.isArray(this.packets) && this.packets.length > 0
			},
			titleText() {
				if (this.isOver) return this.$t('home.moneyRain.overTitle')
				return this.title || this.$t('home.moneyRain.title')
			},
			// 横条第二行右侧的说明：优先场次信息/剩余时间（短、有用），
			// 没给就退回副标题（横条窄，塞不下「副标题 · 场次」两段，必然被截断）
			bannerNote() {
				return this.amountNote || this.subtitle || this.$t('home.moneyRain.subtitle')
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
			// 金额区：待开抢是场次倒计时；开抢后是已入账累计；已领后换成实际到账金额
			amountText() {
				if (this.claimed && this.claimedAmount) return this.claimedAmount
				if (this.phase === 'over') return formatRainMoney(this.grabbed)
				if (this.hasPackets) return formatRainMoney(this.grabbed)
				return this.amount || '--:--'
			},
			amountNoteText() {
				if (this.claimed) return this.$t('home.moneyRain.claimedNote')
				// 结算面板只说「共抢到多少、已入账」，不提「没点到已作废」——
				// 那等于提醒玩家还有钱没抢到，体验上不该说破
				if (this.phase === 'over') return this.$t('home.moneyRain.overNote')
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
						// 包里已经有数据（open 已返回）就直接开抢
						if (!this.claimed && !this.inactive && this.hasPackets) this.startPlay()
						return
					}
					this.stopEverything()
				}
			},
			// open 返回的包到达 → 立刻开抢（面板收起，钞票开始落）
			packets(value) {
				if (this.phase !== 'ready' || this.claimed) return
				if (!Array.isArray(value) || !value.length) return
				this.startPlay()
			},
			// 场次提前结束：直接收尾结算（未点的包由父组件调 close 作废）
			inactive(value) {
				if (value && this.phase === 'playing') this.endPlay()
			}
		},
		beforeUnmount() {
			this.stopEverything()
		},
		methods: {
			// ------------------------------------------------------------------
			// 一场的节奏：待开抢 →（open 拿到包）→ 抢钱中 30 秒 → 结算
			// 金额全部来自服务端拆好的包：点中一包才入账一笔
			// ------------------------------------------------------------------
			startPlay() {
				if (this.phase === 'playing' || this.claimed) return
				if (!this.hasPackets) return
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
				// 本场池子 = 服务端下发的所有包（已经抢过的不会在这里，因为每场 open 一次）
				this.pool = this.packets.map((item) => ({ id: String(item.id), amount: Number(item.amount) || 0 }))
				// 真包从第一秒就开始放，最后一个真包别放到最后一秒（还要留时间下落、点中）
				const now = Date.now()
				this.nextRealAt = now
				this.releaseDeadlineAt = now + Math.max(1000, totalMs - tailMs - 800)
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
				// 没点到的包不入账：清空池子，由父组件调 /redMoney/close 作废
				this.pool = []
				this.notes = []
				this.phase = 'over'
				this.$emit('over', { grabbed: this.grabbed })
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
				this.notes = []
				this.pool = []
				this.nextRealAt = 0
				this.releaseDeadlineAt = 0
				this.grabbed = 0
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
				this.notes = []
			},
			spawnPacket(startDelay) {
				if (!this.visible || this.phase !== 'playing') return
				if (this.notes.length >= MAX_NOTES) return
				const now = Date.now()
				// 真包到点就放：数量固定，摊在整场里，任何时刻都可能点到钱
				const realDue = this.pool.length > 0 && now >= this.nextRealAt
				if (!realDue) {
					// 空包只负责补画面，不能把真包位置挤掉（池子里真包多时空包更少）
					if (this.emptyOnScreen() >= this.emptyCap()) return
				}
				const packet = realDue ? this.pool.shift() : null
				if (realDue) this.nextRealAt = now + this.realGap()
				const isEmpty = !packet
				const id = this.seq++
				// 21~30vw：375 屏宽约 79~113px；此前 26~38vw 偏大，落下来挡视线
				// （vw 随屏宽自适应，内联样式里不能用 rpx）
				const width = randomBetween(21, 30)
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
				const note = isEmpty
					? { key: id, packetId: null, amount: 0, isEmpty: true, style }
					: { key: id, packetId: packet.id, amount: packet.amount, isEmpty: false, style }
				this.notes.push(note)
				setTimeout(() => {
					// 落出屏幕还没点中：真包回池，后面还能再飘出来（空包直接丢弃）
					this.dropNote(note)
				}, (duration + delay + 1.2) * 1000)
			},
			// 下一个真包的间隔：把池子里剩下的包按「距投放截止还剩多久」均分，
			// 这样最后一个真包也落在截止时刻之前，整场都持续有钱出现
			realGap() {
				const left = Math.max(0, this.releaseDeadlineAt - Date.now())
				const slots = Math.max(1, this.pool.length + 1)
				return Math.min(REAL_GAP_MAX, Math.max(REAL_GAP_MIN, Math.round(left / slots)))
			},
			// 同屏空包上限：真包多 → 空包少；真包放完了 → 空包补满
			emptyCap() {
				if (!this.pool.length) return EMPTY_CAP_EMPTY
				if (this.pool.length >= 4) return EMPTY_CAP_RICH
				return EMPTY_CAP_LOW
			},
			emptyOnScreen() {
				let count = 0
				for (let i = 0; i < this.notes.length; i++) {
					if (this.notes[i].isEmpty) count++
				}
				return count
			},
			// 从空中移除一张钞票；没抢到的真包放回池子
			dropNote(note, backToPool = true) {
				const index = this.notes.findIndex((item) => item.key === note.key)
				if (index === -1) return
				this.notes.splice(index, 1)
				if (!backToPool || note.caught || note.isEmpty || this.phase !== 'playing') return
				if (note.packetId === null || note.packetId === undefined) return
				this.pool.push({ id: note.packetId, amount: note.amount })
			},
			onClose() {
				this.$emit('close')
			},
			onAction() {
				// 待开抢：点「立即抢红包」→ 父组件调 /redMoney/open 拿本场的包
				this.$emit('action')
			},
			// 点中一包：真包才调 /redMoney/grab 入账；空包只给一个「空」的反馈
			onNoteTap(note) {
				if (!note || note.caught || note.busy) return
				const left = note.style.left
				this.catchNote(note)

				// 结算后 / 非抢钱阶段的钞票只做消失动画，不再算钱
				if (this.phase !== 'playing') return
				if (this.inactive || this.claimed) return

				// 空包：不占服务端包、不调接口，避免每次都白白打一次 grab
				if (note.isEmpty) {
					this.popBubble(left, 0)
					return
				}

				const grab = this.grabPacket
				if (typeof grab !== 'function') {
					this.popBubble(left, 0)
					return
				}
				note.busy = true
				grab(note.packetId)
					.then((res) => {
						const amount = Math.max(0, Number(res && res.amount) || 0)
						this.grabbed = round2(this.grabbed + amount)
						this.popBubble(left, amount)
						this.$emit('grabbed', { amount, grabbed: this.grabbed })
					})
					.catch(() => {
						// 入账失败：这包没算抢到，放回池子让玩家还能再点
						this.popBubble(left, 0)
						if (this.phase === 'playing' && note.packetId !== null && note.packetId !== undefined) {
							this.pool.push({ id: note.packetId, amount: note.amount })
						}
					})
			},
			// 抓走这张钞票（放大淡出）
			catchNote(note) {
				note.caught = true
				const key = note.key
				setTimeout(() => {
					this.notes = this.notes.filter((item) => item.key !== key)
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
		/* 默认不拦截触摸（待开抢横条穿透）；抢钱中/结算大卡恢复交互 */
		pointer-events: none;
	}

	.money-rain-root.is-playing,
	.money-rain-root.is-modal {
		pointer-events: auto;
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
		/* 结算 / 已领取：原版居中大卡 */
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

	.mr-bar {
		/*
			待开抢横条：顶部悬浮卡（两行），不铺全屏、不带遮罩，下方首页照常可滚。
			宽度只到左右各 16rpx，高度约 90px，剩下整屏都留给首页。
		*/
		position: absolute;
		top: calc(12rpx + env(safe-area-inset-top, 0px));
		left: 16rpx;
		right: 16rpx;
		display: flex;
		flex-direction: column;
		gap: 16rpx;
		padding: 20rpx 22rpx 20rpx 26rpx;
		box-sizing: border-box;
		border-radius: 24rpx;
		border: 2rpx solid rgba(212, 175, 55, 0.72);
		background:
			radial-gradient(ellipse at 50% -10%, rgba(212, 175, 55, 0.28), transparent 62%),
			linear-gradient(180deg, #1a1305 0%, #0b0a09 58%, #080807 100%);
		box-shadow:
			0 24rpx 64rpx rgba(0, 0, 0, 0.6),
			inset 0 1rpx 0 rgba(255, 232, 178, 0.28);
		overflow: hidden;
		/* 只有横条本身接收点击，横条外的触摸全部穿透到首页 */
		pointer-events: auto;
	}

	.mr-bar-head {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
	}

	.mr-bar-foot {
		display: flex;
		align-items: center;
		gap: 14rpx;
		min-width: 0;
	}

	/* 倒计时：整条里最该被看见的信息，等宽数字避免跳秒时左右抖 */
	.mr-bar-clock {
		flex: 0 0 auto;
		font-size: 34rpx;
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.5rpx;
		font-variant-numeric: tabular-nums;
		color: #ffd76b;
		text-shadow: 0 2rpx 10rpx rgba(255, 191, 82, 0.32);
	}

	.mr-bar-note {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		font-size: 20rpx;
		line-height: 1.3;
		color: rgba(255, 236, 196, 0.62);
		white-space: nowrap;
		text-overflow: ellipsis;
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

	/* 横条的关闭按钮：跟在标题右侧，右缘内收 4rpx 做视觉对齐 */
	.mr-bar-close {
		flex: 0 0 auto;
		width: 44rpx;
		height: 44rpx;
		padding: 0;
		margin: 0 -4rpx 0 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border: none;
		background: transparent;
		line-height: 1;
		z-index: 2;
		pointer-events: auto;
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

	/* 横条标题：左对齐小字号，占满标题行剩余宽度，超宽省略 */
	.mr-bar-title {
		position: relative;
		flex: 1;
		min-width: 0;
		display: block;
		text-align: left;
		font-size: 28rpx;
		font-weight: 700;
		letter-spacing: 1rpx;
		color: #ffe8b2;
		text-shadow: 0 4rpx 16rpx rgba(255, 191, 82, 0.4);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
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

	/* 横条按钮：紧凑金胶囊（第二行右侧，和倒计时同一行） */
	.mr-bar-action {
		position: relative;
		flex: 0 0 auto;
		margin: 0;
		padding: 0 24rpx;
		height: 64rpx;
		line-height: 64rpx;
		border-radius: 999rpx;
		border: 2rpx solid rgba(255, 232, 178, 0.9);
		background: linear-gradient(180deg, #ffe6a5 0%, #ffc94f 46%, #d99b1f 100%);
		box-shadow: 0 12rpx 28rpx rgba(217, 155, 31, 0.34);
		color: #4a2c00;
		font-size: 22rpx;
		font-weight: 700;
		letter-spacing: 0.5rpx;
		white-space: nowrap;
		pointer-events: auto;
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
	.mr-action-done,
	.mr-bar-action-done {
		background: rgba(255, 213, 116, 0.12);
		border-color: rgba(255, 232, 178, 0.42);
		box-shadow: none;
		color: #ffd76b;
	}

	.mr-action[disabled],
	.mr-bar-action[disabled] {
		opacity: 1;
	}
</style>
