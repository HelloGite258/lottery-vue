<template>
	<view class="scratch-page">
		<view class="page-bg"></view>

		<view class="sc-header">
			<button class="sc-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#D3C3A7"></uni-icons>
			</button>
			<view class="sc-head-copy">
				<text class="sc-title">{{ $t('scratchCard.navTitle') }}</text>
				<text class="sc-sub">{{ gameTitle || $t('scratchCard.navTitle') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll" :show-scrollbar="false">
			<view class="page-content">
				<!-- 规则头：与参考项目一致的两行文案 -->
				<view class="sc-hero">
					<text class="sc-hero-line">{{ $t('scratchCard.heroLine') }}</text>
					<view class="sc-hero-rules">
						<text>{{ $t('scratchCard.ruleMatch') }}</text>
						<text class="sc-hero-sep">·</text>
						<text>{{ $t('scratchCard.ruleInstant') }}</text>
					</view>
				</view>

				<!-- 刮奖区：奖品格在底层，canvas 遮罩盖在上面 -->
				<view class="sc-area">
					<view class="sc-wrapper">
						<!-- 未开局：整块盖住，只留「购买并刮开」按钮 -->
						<view v-if="!isPlayable && !playLoading" class="sc-lock">
							<button class="sc-lock-btn" @tap="handlePlay">
								{{ $t('scratchCard.buyScratch', { money: currencySymbol, amount: betText }) }}
							</button>
						</view>

						<view v-if="playLoading" class="sc-loading">
							<view class="sc-spinner"></view>
						</view>

						<view v-if="isPlayable" class="sc-grid">
							<view
								v-for="(item, index) in gameItems"
								:key="index"
								:class="['sc-cell', { 'is-win': isWinCell(index) }]"
							>
								<image class="sc-cell-img" :src="prizeImage(item)" mode="aspectFit"></image>
								<!-- rewardType 1 = 现金，才显示金额；2 = 实物不显示 -->
								<text v-if="Number(item && item.rewardType) === 1" class="sc-cell-val">
									{{ currencySymbol }}{{ formatAmount(item.val) }}
								</text>
							</view>
						</view>

						<canvas ref="scratchCanvas" class="sc-canvas"></canvas>
					</view>
				</view>

				<!-- 状态提示：进行中 / 未中奖 / 中奖 三选一 -->
				<view v-if="isPlaying" class="sc-tip">
					<text class="sc-tip-line">{{ $t('scratchCard.howTo') }}</text>
				</view>
				<view v-else-if="playNum > 0 && !isWin" class="sc-tip">
					<text class="sc-tip-line">{{ $t('scratchCard.loseTitle') }}</text>
					<text class="sc-tip-line sc-tip-blink">{{ $t('scratchCard.loseTip') }}</text>
				</view>
				<view v-else-if="playNum > 0 && isWin" class="sc-tip is-win">
					<text class="sc-tip-line">{{ $t('scratchCard.winTitle') }}</text>
					<text class="sc-tip-line sc-tip-amount">
						{{ $t('scratchCard.winAmount', { money: currencySymbol, amount: formatMoney(winAmount) }) }}
					</text>
					<text class="sc-tip-line">{{ $t('scratchCard.winCredit') }}</text>
				</view>

				<!-- 操作栏：三个按钮按局况互斥出现 -->
				<view class="sc-actions">
					<button
						v-if="playNum === 0 && !isPlaying"
						class="sc-btn"
						:disabled="playLoading"
						@tap="handlePlay"
					>
						{{ $t('scratchCard.playBtn', { money: currencySymbol, amount: betText }) }}
					</button>
					<button
						v-if="playNum > 0 && isPlaying"
						class="sc-btn is-reveal"
						@tap="fastScratch"
					>
						{{ $t('scratchCard.reveal') }}
					</button>
					<button
						v-if="playNum > 0 && !isPlaying && isFinished"
						class="sc-btn"
						:disabled="playLoading"
						@tap="handlePlay"
					>
						{{ $t('scratchCard.playAgain', { money: currencySymbol, amount: betText }) }}
					</button>
				</view>

				<!-- 余额 -->
				<view class="sc-banner">
					<text class="sc-banner-label">{{ $t('scratchCard.balance') }}</text>
					<view class="sc-balance-row">
						<text class="sc-balance-amount">{{ balanceHidden ? '****' : formatMoney(balance) }}</text>
						<uni-icons
							:type="balanceHidden ? 'eye-slash' : 'eye'"
							size="18"
							color="rgba(255, 255, 255, 0.7)"
							@tap="balanceHidden = !balanceHidden"
						></uni-icons>
					</view>
				</view>

				<!-- 可中奖品：来自 gameList 的 rewardList -->
				<view v-if="rewardList.length" class="sc-banner">
					<text class="sc-banner-title">{{ $t('scratchCard.prizes') }}</text>
					<view class="sc-prize-grid">
						<view v-for="(item, index) in rewardList" :key="index" class="sc-prize-cell">
							<image class="sc-prize-img" :src="prizeImage(item)" mode="aspectFit"></image>
							<text class="sc-prize-name">{{ item.name }}</text>
							<text class="sc-prize-reward">{{ currencySymbol }}{{ formatAmount(item.reward) }}</text>
						</view>
					</view>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import confetti from 'canvas-confetti'
	import { playScratchGame } from '@/api/scratch-card.js'
	import { restoreSelectedScratchGame, scratchCardStore } from '@/store/scratch-card-store.js'
	import { CURRENCY_SYMBOL, getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { navigateToLogin } from '@/utils/auth-navigation.js'
	import { navigateBackWithProgress } from '@/utils/route-progress.js'
	import { patchGlobalUserInfo } from '@/store/global-state.js'
	import { getAppConfig } from '@/utils/runtime-config.js'
	import siteConfig from '@/config/site.js'
	import { showToast } from '@/utils/toast.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'

	// 刮开多少算刮完：参考项目用 0.7（刮掉七成自动结算）
	const SCRATCH_THRESHOLD = 0.7
	// 手指/鼠标单点擦除半径（CSS 像素）
	const SCRATCH_RADIUS = 20
	const MASK_IMAGE = '/static/scratch/mask.png'
	const WIN_AUDIO = '/static/scratch/win.mp3'
	const LOSE_AUDIO = '/static/scratch/loss.mp3'

	export default {
		name: 'ScratchCardPage',
		data() {
			return {
				currencySymbol: CURRENCY_SYMBOL,
				gameId: null,
				betAmount: 0,
				rewardList: [],
				gameTitle: '',
				// 本局结果
				gameItems: [],
				winIndexes: [],
				isWin: false,
				winAmount: 0,
				// 局况
				playNum: 0,
				isPlayable: false,
				isPlaying: false,
				isFinished: false,
				playLoading: false,
				balance: 0,
				balanceHidden: false
			}
		},
		computed: {
			betText() {
				return this.formatAmount(this.betAmount)
			}
		},
		created() {
			this.enterPage()
		},
		onLoad() {
			this.enterPage()
		},
		mounted() {
			this._offUserInfo = onAppEvent(APP_EVENTS.USER_INFO_UPDATED, () => {
				this.syncBalance()
			})
			this.$nextTick(() => this.resetCanvas())
		},
		beforeUnmount() {
			this.unbindCanvasEvents()
			this.stopConfetti()
			// 没刮完就走：余额已经在后端结算了，走之前落地，别让全局余额停在旧值
			this.settleBalance()
			if (this._offUserInfo) this._offUserInfo()
		},
		onUnload() {
			this.unbindCanvasEvents()
			this.stopConfetti()
			this.settleBalance()
		},
		methods: {
			enterPage() {
				if (this._entered) return
				this._entered = true
				// 刷新 / 深链进来时内存态是空的，从 storage 恢复选中的游戏
				restoreSelectedScratchGame()
				if (scratchCardStore.gameId == null) {
					// 没有选中游戏（直接敲 URL 进来）→ 回首页，别留一个空壳页
					navigateBackWithProgress({ fallbackUrl: '/home' })
					return
				}
				this.gameId = scratchCardStore.gameId
				this.betAmount = Number(scratchCardStore.betAmount) || 0
				this.rewardList = Array.isArray(scratchCardStore.rewardList) ? scratchCardStore.rewardList : []
				this.gameTitle = scratchCardStore.title || ''
				this.syncBalance()
			},

			syncBalance() {
				// 有挂起的结算余额时，本地显示以「已扣本金」为准，别被外部刷新覆盖回旧值
				if (this._pendingBalance != null) return
				const session = getAuthSession()
				const money = Number(session && session.userInfo && session.userInfo.money)
				this.balance = Number.isFinite(money) ? money : 0
			},

			// 结算余额落地：后端回的 balance 已含奖金，只在刮开那一刻才写入
			settleBalance() {
				if (this._pendingBalance == null) return
				const money = this._pendingBalance
				this._pendingBalance = null
				patchGlobalUserInfo({ money })
				this.balance = money
			},

			/* ── 图片地址：接口只回相对路径，补 CDN 根 ── */
			prizeImage(item) {
				const path = String((item && item.img) || '').trim()
				if (!path) return ''
				if (/^(https?:)?\/\//.test(path) || path.charAt(0) === '/') return path
				const root = String(getAppConfig().IMAGE_ROOT || siteConfig.imageBaseUrl || '').replace(/\/+$/, '')
				return root ? `${root}/${path.replace(/^\/+/, '')}` : `/${path.replace(/^\/+/, '')}`
			},

			isWinCell(index) {
				// 中奖格只在「已结算」后高亮：刮到一半就亮等于提前剧透
				return this.isWin && this.isFinished && this.winIndexes.indexOf(index) !== -1
			},

			formatAmount(value) {
				const amount = Number(value)
				const safe = Number.isFinite(amount) ? amount : 0
				return safe.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
			},

			formatMoney(value) {
				const amount = Number(value)
				const safe = Number.isFinite(amount) ? amount : 0
				return safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
			},

			/* ── canvas 遮罩 ── */
			async resetCanvas() {
				const canvas = this.$refs.scratchCanvas
				if (!canvas) return
				canvas.style.opacity = '1'
				canvas.classList.remove('is-fading')
				this.canvasW = canvas.offsetWidth
				this.canvasH = canvas.offsetHeight
				if (!this.canvasW || !this.canvasH) return
				canvas.width = this.canvasW
				canvas.height = this.canvasH
				this.ctx = canvas.getContext('2d')
				await this.drawMask()
				this.bindCanvasEvents()
			},

			drawMask() {
				if (!this.ctx) return Promise.resolve()
				return new Promise((resolve) => {
					const img = new Image()
					img.onload = () => {
						if (!this.ctx) return resolve()
						this.ctx.globalCompositeOperation = 'source-over'
						this.ctx.clearRect(0, 0, this.canvasW, this.canvasH)
						this.ctx.drawImage(img, 0, 0, this.canvasW, this.canvasH)
						resolve()
					}
					img.onerror = () => resolve()
					img.src = MASK_IMAGE
				})
			},

			scratchAt(x, y) {
				if (!this.ctx) return
				this.ctx.globalCompositeOperation = 'destination-out'
				this.ctx.beginPath()
				this.ctx.arc(x, y, SCRATCH_RADIUS, 0, Math.PI * 2)
				this.ctx.fill()
			},

			// 统计已擦掉的像素占比：整块 getImageData 太贵，只在移动中抽样检查
			checkScratchProgress() {
				if (!this.ctx || this.isFinished) return
				const imgData = this.ctx.getImageData(0, 0, this.canvasW, this.canvasH)
				const total = imgData.data.length / 4
				if (!total) return
				let cleared = 0
				for (let i = 3; i < imgData.data.length; i += 4) {
					if (imgData.data[i] === 0) cleared++
				}
				if (cleared / total >= SCRATCH_THRESHOLD) this.finishScratch()
			},

			getPos(event) {
				const canvas = this.$refs.scratchCanvas
				if (!canvas) return { x: 0, y: 0 }
				const rect = canvas.getBoundingClientRect()
				const point = event.touches && event.touches[0] ? event.touches[0] : event
				return {
					x: point.clientX - rect.left,
					y: point.clientY - rect.top
				}
			},

			onPointerStart(event) {
				if (!this.isPlayable || this.isFinished) return
				this.isDrawing = true
				const { x, y } = this.getPos(event)
				this.scratchAt(x, y)
			},

			onPointerMove(event) {
				if (!this.isDrawing) return
				if (event.cancelable) event.preventDefault()
				const { x, y } = this.getPos(event)
				this.scratchAt(x, y)
				this._moveCount = (this._moveCount || 0) + 1
				// 每 4 次移动查一次进度：每次都 getImageData 会明显卡顿
				if (this._moveCount % 4 === 0) this.checkScratchProgress()
			},

			onPointerEnd() {
				this.isDrawing = false
			},

			bindCanvasEvents() {
				const canvas = this.$refs.scratchCanvas
				if (!canvas || this._eventsBound) return
				this._eventsBound = true
				canvas.addEventListener('mousedown', this.onPointerStart)
				canvas.addEventListener('mousemove', this.onPointerMove)
				canvas.addEventListener('mouseup', this.onPointerEnd)
				canvas.addEventListener('mouseleave', this.onPointerEnd)
				canvas.addEventListener('touchstart', this.onPointerStart, { passive: true })
				canvas.addEventListener('touchmove', this.onPointerMove, { passive: false })
				canvas.addEventListener('touchend', this.onPointerEnd)
				canvas.addEventListener('touchcancel', this.onPointerEnd)
			},

			unbindCanvasEvents() {
				const canvas = this.$refs.scratchCanvas
				if (!canvas || !this._eventsBound) return
				this._eventsBound = false
				canvas.removeEventListener('mousedown', this.onPointerStart)
				canvas.removeEventListener('mousemove', this.onPointerMove)
				canvas.removeEventListener('mouseup', this.onPointerEnd)
				canvas.removeEventListener('mouseleave', this.onPointerEnd)
				canvas.removeEventListener('touchstart', this.onPointerStart)
				canvas.removeEventListener('touchmove', this.onPointerMove)
				canvas.removeEventListener('touchend', this.onPointerEnd)
				canvas.removeEventListener('touchcancel', this.onPointerEnd)
			},

			finishScratch() {
				if (this.isFinished) return
				this.isFinished = true
				this.isPlaying = false
				// 刮开了才把结算余额落地：奖金此刻才入账
				this.settleBalance()
				if (this.isWin) {
					this.playSound(WIN_AUDIO)
					this.startConfetti()
				} else {
					this.playSound(LOSE_AUDIO)
				}
				const canvas = this.$refs.scratchCanvas
				if (!canvas) return
				canvas.classList.add('is-fading')
				// 动画结束后彻底透明：残留一层半透明遮罩会挡住中奖高亮
				const onEnd = () => {
					canvas.style.opacity = '0'
					canvas.removeEventListener('animationend', onEnd)
				}
				canvas.addEventListener('animationend', onEnd)
			},

			/* ── 一键全刮：12 条随机轨迹同时擦，比手刮快得多 ── */
			fastScratch() {
				if (this._fastScratching || !this.isPlaying || this.isFinished) return
				const canvas = this.$refs.scratchCanvas
				const ctx = canvas && canvas.getContext('2d')
				if (!canvas || !ctx) return
				this._fastScratching = true

				const radius = 80
				const trackCount = 12
				const step = 20
				const maxFrames = 90
				const tracks = Array.from({ length: trackCount }).map(() => ({
					x: Math.random() * canvas.width,
					y: Math.random() * canvas.height,
					angle: Math.random() * Math.PI * 2
				}))
				let frame = 0

				const draw = () => {
					if (frame >= maxFrames || this.isFinished) {
						this._fastScratching = false
						if (!this.isFinished) this.finishScratch()
						return
					}
					tracks.forEach((track) => {
						track.angle += (Math.random() - 0.5) * 0.5
						track.x += Math.cos(track.angle) * step
						track.y += Math.sin(track.angle) * step
						track.x = Math.max(radius, Math.min(canvas.width - radius, track.x))
						track.y = Math.max(radius, Math.min(canvas.height - radius, track.y))
						ctx.beginPath()
						ctx.globalCompositeOperation = 'destination-out'
						ctx.arc(track.x, track.y, radius, 0, Math.PI * 2)
						ctx.fill()
					})
					frame += 1
					this._fastRaf = requestAnimationFrame(draw)
				}
				draw()
			},

			/* ── 音效：浏览器自动播放策略可能拒绝，静默失败即可 ── */
			playSound(src) {
				try {
					if (!this._audioCache) this._audioCache = {}
					if (!this._audioCache[src]) this._audioCache[src] = new Audio(src)
					const audio = this._audioCache[src]
					audio.currentTime = 0
					const played = audio.play()
					if (played && typeof played.catch === 'function') played.catch(() => {})
				} catch (error) {}
			},

			startConfetti() {
				this.stopConfetti()
				const duration = 3000
				const animationEnd = Date.now() + duration
				// zIndex 必须高于本页所有内容层（.page-bg 0 / .content-scroll 1 / .sc-canvas 10 /
				// .sc-header 12 / .sc-lock·.sc-loading 15），否则彩带 canvas 会被压在内容背后，
				// 只能从卡片缝隙里透出来 —— 看起来就成了「背景在掉彩带」。
				// 取 100（库默认值）：盖住本页内容，但仍低于全局弹窗（auth-modal 160、
				// recharge-sheet 900、msg-toast 99999、welcome-screen 100000），不会挡住弹窗。
				// canvas 自带 pointer-events: none，不影响点击。
				const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 }
				this.raiseConfettiCanvas()
				this._confettiTimer = setInterval(() => {
					const timeLeft = animationEnd - Date.now()
					if (timeLeft <= 0) {
						this.stopConfetti()
						return
					}
					const particleCount = 150 * (timeLeft / duration)
					confetti({ ...defaults, particleCount, origin: { x: this.randomInRange(0.1, 0.5), y: Math.random() - 0.2 } })
					confetti({ ...defaults, particleCount, origin: { x: this.randomInRange(0.7, 0.9), y: Math.random() - 0.2 } })
				}, 100)
			},

			stopConfetti() {
				if (this._confettiTimer) {
					clearInterval(this._confettiTimer)
					this._confettiTimer = null
				}
			},

			// canvas-confetti 的画布是模块级单例，只在首次 fire() 时创建，zIndex 只在创建那一刻写入。
			// 若 body 里已存在旧画布（热更新残留 / 其他页面先用过），后续传什么 zIndex 都不再生效，
			// 彩带会继续压在内容背后。这里每次开局都强制把画布层级抬到内容之上。
			raiseConfettiCanvas() {
				if (typeof document === 'undefined' || !document.body) return
				const canvases = document.body.querySelectorAll('canvas')
				for (let i = 0; i < canvases.length; i += 1) {
					const el = canvases[i]
					if (el.style && el.style.position === 'fixed' && el.style.pointerEvents === 'none') {
						el.style.zIndex = '100'
					}
				}
			},

			randomInRange(min, max) {
				return Math.random() * (max - min) + min
			},

			/* ── 开局 ── */
			async handlePlay() {
				if (this.playLoading) return
				if (!isLoggedIn(getAuthSession())) {
					navigateToLogin({ mode: 'login' })
					return
				}
				// 前端先拦一道余额：省掉一次必然失败的请求（后端仍会再校验一次）
				if (this.balance < this.betAmount) {
					showToast.error({
						message: this.$t('scratchCard.needDeposit', { money: this.betAmount }),
						duration: 4000
					})
					return
				}

				this.playLoading = true
				this.isFinished = false
				this.isPlayable = false
				this._moveCount = 0
				this.stopConfetti()
				if (this._fastRaf) cancelAnimationFrame(this._fastRaf)
				this._fastScratching = false

				try {
					await this.resetCanvas()
					const data = await playScratchGame(this.gameId)
					this.gameItems = Array.isArray(data && data.resultImg) ? data.resultImg : []
					// 后端字段名就是拼错的 winReuslt，两个都兼容一下
					const win = (data && (data.winReuslt || data.winResult)) || []
					this.winIndexes = Array.isArray(win) ? win : []
					this.isWin = Boolean(data && data.isWin)
					this.winAmount = Number(data && data.winAmount) || 0
					this.isPlaying = true
					this.isPlayable = true
					this.playNum += 1
					// 后端回的 balance 是「已扣本金 + 已含奖金」的结算后余额。
					// 此刻遮罩还没刮开，直接落地等于提前剧透中奖结果，
					// 所以这里只扣本金，权威余额挂起，等 finishScratch() 再写入。
					const before = Number(this.balance) || 0
					const bet = Number(this.betAmount) || 0
					this.balance = Math.max(0, before - bet)
					this._pendingBalance = data && data.balance != null ? Number(data.balance) || 0 : null
				} catch (error) {
					showToast.error({ message: this.$t('scratchCard.playFailed'), duration: 3000 })
				} finally {
					this.playLoading = false
				}
			},

			goBack() {
				navigateBackWithProgress({ fallbackUrl: '/home' })
			}
		}
	}
</script>

<style>
	page {
		background: transparent;
	}
</style>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	.scratch-page {
		--sc-gold: #93A0B5;
		--sc-gold-deep: #5B697F;
		--sc-line: rgba(255, 255, 255, 0.06);
		--sc-card-bg: #0F1C32;
		--sc-tx: #E9E2D2;
		--sc-tx-sub: #867B7D;

		position: relative;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		padding-bottom: calc(60rpx + env(safe-area-inset-bottom));
		overflow: hidden;
		color: var(--sc-tx);
		background: transparent;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: transparent;
		pointer-events: none;
	}

	.sc-header {
		position: relative;
		z-index: 12;
		display: flex;
		align-items: center;
		flex-shrink: 0;
		gap: 20rpx;
		box-sizing: border-box;
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
		border-bottom: 1px solid var(--sc-line);
		background: rgba(13, 12, 12, 0.86);
		backdrop-filter: blur(18px) saturate(1.15);
		-webkit-backdrop-filter: blur(18px) saturate(1.15);
	}

	.sc-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
	}

	.sc-head-copy {
		display: flex;
		flex-direction: column;
		flex: 1;
		gap: 4rpx;
		min-width: 0;
	}

	.sc-title {
		display: block;
		overflow: hidden;
		color: #E8E8EB;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1.15;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.sc-sub {
		display: block;
		overflow: hidden;
		color: var(--sc-tx-sub);
		font-size: 22rpx;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		flex: 1;
		min-height: 0;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		padding: 24rpx 28rpx 0;
	}

	/* ── 规则头 ── */
	.sc-hero {
		margin-bottom: 24rpx;
		padding: 24rpx 28rpx;
		border: 1px solid var(--sc-line);
		border-radius: 24rpx;
		background: rgba(255, 255, 255, 0.03);
		text-align: center;
	}

	.sc-hero-line {
		display: block;
		color: var(--sc-gold);
		font-size: 30rpx;
		font-weight: 800;
		letter-spacing: 0.04em;
	}

	.sc-hero-rules {
		margin-top: 12rpx;
		color: rgba(255, 255, 255, 0.72);
		font-size: 24rpx;
	}

	.sc-hero-sep {
		margin: 0 16rpx;
		opacity: 0.5;
	}

	/* ── 刮奖区 ── */
	.sc-area {
		margin-bottom: 24rpx;
		padding: 20rpx;
		border: 1px solid var(--sc-line);
		border-radius: 24rpx;
		background: rgba(255, 255, 255, 0.03);
	}

	.sc-wrapper {
		position: relative;
		width: 100%;
		aspect-ratio: 1 / 1;
		overflow: hidden;
		border-radius: 20rpx;
		background: #0D1420;
	}

	.sc-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: 12rpx;
	}

	/* 间距用 margin 不用 gap：老内核（微信 X5）grid 不支持 gap，会贴在一起 */
	.sc-cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		margin: 6rpx;
		padding: 10rpx;
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.04);
	}

	.sc-cell-img {
		width: 96rpx;
		height: 96rpx;
	}

	.sc-cell-val {
		margin-top: 8rpx;
		color: var(--sc-gold);
		font-size: 24rpx;
		font-weight: 700;
	}

	/* 中奖格：金色描边 + 呼吸光，只在结算后出现 */
	.sc-cell.is-win {
		border: 2rpx solid rgba(248, 184, 21, 0.9);
		box-shadow: 0 0 20rpx rgba(248, 184, 21, 0.35);
		animation: scWinGlow 1.8s infinite;
	}

	@keyframes scWinGlow {
		0%, 100% {
			box-shadow: 0 0 12rpx rgba(248, 184, 21, 0.25);
		}
		50% {
			box-shadow: 0 0 28rpx rgba(248, 184, 21, 0.55);
		}
	}

	.sc-canvas {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 10;
		width: 100%;
		height: 100%;
		border-radius: 20rpx;
		touch-action: none;
	}

	.sc-canvas.is-fading {
		animation: scFadeOut 450ms ease-out forwards;
	}

	@keyframes scFadeOut {
		from {
			opacity: 1;
			transform: scale(1);
		}
		to {
			opacity: 0;
			transform: scale(0.96);
		}
	}

	.sc-lock,
	.sc-loading {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 15;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 20rpx;
	}

	.sc-lock {
		background: rgba(13, 20, 32, 0.92);
	}

	.sc-lock-btn {
		height: 88rpx;
		padding: 0 48rpx;
		border-radius: 999rpx;
		background: linear-gradient(180deg, #FDF49A 0%, #F8B612 100%);
		color: #1A1508;
		font-size: 26rpx;
		font-weight: 700;
	}

	.sc-loading {
		background: rgba(13, 20, 32, 0.72);
	}

	.sc-spinner {
		width: 64rpx;
		height: 64rpx;
		border: 6rpx solid rgba(147, 160, 181, 0.2);
		border-top-color: var(--sc-gold);
		border-radius: 50%;
		animation: scSpin 900ms linear infinite;
	}

	@keyframes scSpin {
		to {
			transform: rotate(360deg);
		}
	}

	/* ── 状态提示 ── */
	.sc-tip {
		margin-bottom: 20rpx;
		padding: 20rpx 28rpx;
		border: 1px solid var(--sc-line);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.03);
		color: rgba(255, 255, 255, 0.78);
		font-size: 24rpx;
		line-height: 1.45;
		text-align: center;
	}

	.sc-tip-line {
		display: block;
	}

	.sc-tip.is-win {
		color: rgba(255, 255, 255, 0.92);
	}

	.sc-tip-amount {
		margin: 8rpx 0;
		color: var(--sc-gold);
		font-weight: 700;
	}

	.sc-tip-blink {
		margin-top: 8rpx;
		animation: scBlink 1s infinite alternate;
	}

	@keyframes scBlink {
		from {
			color: rgba(255, 255, 255, 0.75);
		}
		to {
			color: var(--sc-gold);
		}
	}

	/* ── 操作栏 ── */
	.sc-actions {
		display: flex;
		margin: 24rpx 0 28rpx;
	}

	.sc-btn {
		flex: 1;
		min-height: 92rpx;
		padding: 0 28rpx;
		border-radius: 20rpx;
		background: linear-gradient(180deg, #FDF49A 0%, #F8B612 100%);
		color: #1A1508;
		font-size: 26rpx;
		font-weight: 700;
	}

	.sc-btn.is-reveal {
		background: linear-gradient(180deg, #F5C13D 0%, #BD3136 100%);
		color: #0F1622;
	}

	.sc-btn:disabled {
		opacity: 0.6;
	}

	/* ── 余额 / 奖品表 ── */
	.sc-banner {
		margin-bottom: 24rpx;
		padding: 24rpx 28rpx;
		border: 1px solid var(--sc-line);
		border-radius: 24rpx;
		background: rgba(255, 255, 255, 0.03);
		text-align: center;
	}

	.sc-banner-label {
		display: block;
		margin-bottom: 10rpx;
		color: rgba(255, 255, 255, 0.65);
		font-size: 24rpx;
	}

	.sc-banner-title {
		display: block;
		margin-bottom: 20rpx;
		color: rgba(255, 255, 255, 0.85);
		font-size: 26rpx;
		font-weight: 700;
	}

	.sc-balance-row {
		display: inline-flex;
		align-items: center;
		gap: 16rpx;
	}

	.sc-balance-amount {
		color: var(--sc-gold);
		font-size: 34rpx;
		font-weight: 800;
	}

	.sc-prize-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
	}

	.sc-prize-cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 8rpx;
		padding: 20rpx 16rpx;
		border: 1px solid var(--sc-line);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.04);
	}

	.sc-prize-img {
		width: 88rpx;
		height: 88rpx;
	}

	.sc-prize-name {
		margin-top: 8rpx;
		max-width: 100%;
		overflow: hidden;
		color: rgba(255, 255, 255, 0.75);
		font-size: 22rpx;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.sc-prize-reward {
		margin-top: 4rpx;
		color: var(--sc-gold);
		font-size: 24rpx;
		font-weight: 700;
	}
</style>
