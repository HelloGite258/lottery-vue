<template>
	<!-- 根节点常驻，v-if 放在卡片上，别挪回根节点。
	     本组件由 utils/draw-notice-host.js 单独 createApp 挂到 body 下常驻；
	     根节点带 v-if 时 $el 是个注释锚点，一旦被搬动 Vue 3 再 patch 就插不回来，卡片永远渲染不出来
	     —— 被取代的 PcWinNotice.vue 就是栽在这上面 -->
	<view class="draw-notice-root" :class="[rootClass, { 'is-idle': !open, 'is-preview': preview }]">
		<!--
			中奖和未中奖共用这张居中大弹窗，只在主视觉、中段内容和按钮文案上分叉。
			原来未中奖走的是一张右下角小卡片，已按新设计统一掉了。
		-->
		<view v-if="open" class="dnw-mask" @tap="onMaskTap">
			<!--
				彩带只给中奖。v-for 渲染，不要改回 document.createElement：
				scoped CSS 只给模板里的节点加 data-v 属性，手动建的节点匹配不上 .dnw-confetti[data-v-x]。
			-->
			<view v-if="win" class="dnw-confetti-layer">
				<view
					v-for="piece in confettiPieces"
					:key="piece.id"
					class="dnw-confetti"
					:class="{ 'is-dot': piece.dot }"
					:style="piece.style"
				></view>
			</view>

			<!--
				外面这层壳只负责 PC 上整体放大（见样式里的 media query）。
				缩放不能直接写在 .dnw-card 上：它自己有入场动画 dnw-pop-in，
				keyframes 的终态是 scale(1)，会把缩放覆盖掉。
			-->
			<view class="dnw-shell">
				<!-- 中奖 / 未中奖：整卡背景图 + 居中玻璃内容（结构统一，仅内容分叉） -->
				<view
					class="dnl-card"
					:class="win ? 'is-win' : 'is-lose'"
					:style="{ backgroundImage: 'url(/static/noticeBackground/lose.webp)' }"
					@tap.stop
				>
					<button class="dnl-dismiss" type="button" aria-label="Close" @tap="close">
						<svg class="dnl-dismiss-icon" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path>
						</svg>
					</button>

					<view class="dnl-stage">
						<text class="dnl-headline">{{ titleText }}</text>
						<text class="dnl-support">{{ subtitleText }}</text>

						<!-- 中奖：金额主视觉 -->
						<template v-if="win">
							<text class="dnl-amount">{{ amountText }}</text>
							<view class="dnl-badge">
								<view class="dnl-badge-check"><text class="dnl-badge-mark">&#10003;</text></view>
								<text class="dnl-badge-text">{{ $t('drawNotice.prizeCredited') }}</text>
							</view>
						</template>

						<!-- 未中奖：官方号码 -->
						<template v-else>
							<text class="dnl-kicker">{{ isRace ? $t('racing.arrivalOrder') : $t('drawNotice.officialResult') }}</text>
							<view v-if="isRace ? raceChips.length : resultBalls.length" class="dnl-digits">
								<template v-if="isRace">
									<view
										v-for="(chip, index) in raceChips"
										:key="'dnl-race-' + index"
										class="dnl-digit dnl-digit--race"
										:style="{ background: chip.color }"
									>
										<text class="dnl-digit-text">{{ chip.num }}</text>
									</view>
								</template>
								<template v-else>
									<view
										v-for="(ball, index) in resultBalls"
										:key="'dnl-digit-' + index"
										class="dnl-digit"
									>
										<text class="dnl-digit-text">{{ ball }}</text>
									</view>
								</template>
							</view>
						</template>

						<view class="dnl-sheet">
							<text class="dnl-sheet-game">{{ primaryText }}</text>
							<text class="dnl-sheet-line">{{ drawLabelText }}</text>
							<text v-if="win && winCountText" class="dnl-sheet-line">{{ winCountText }}</text>
							<text v-else-if="!win" class="dnl-sheet-line">{{ betSummaryText }}</text>
						</view>

						<view class="dnl-actions">
							<button class="dnl-btn dnl-btn--ghost" type="button" @tap="close">
								{{ $t('drawNotice.close') }}
							</button>
							<button class="dnl-btn dnl-btn--gold" type="button" @tap="openPrimary">
								{{ $t('drawNotice.detail') }}
							</button>
						</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import {
		subscribeDrawNotice,
		markDrawNoticeShown,
		formatDrawNoticeMoney,
		isWinNotice,
		buildDrawNoticeKey
	} from '@/utils/draw-notice-poller.js'
	import { isRaceProduk, raceRankingChips } from '@/utils/race-cars.js'
	import { parseResultNumbers } from '@/utils/pc-results-analytics.js'

	/*
		彩带参数沿用原先假中奖播报（win-notice-poller.js）那一套，只把每轮的片数加了约一倍。
		颜色优先读主题的 --th-win-confetti-1..6（深浅色各一套），读不到才用兜底色板。
	*/
	const CONFETTI_FALLBACK_COLORS = ['#ffd16a', '#10d65e', '#57b7ff', '#ff5a6f', '#ffffff', '#b78cff']
	const CONFETTI_COLOR_COUNT = 6
	const CONFETTI_VOLLEY_MS = 220
	const CONFETTI_LIFE_MS = 1900
	// 原来是每侧 13~20 片，这里加到 24~32
	const CONFETTI_MIN = 24
	const CONFETTI_MAX = 32
	/*
		四个喷口：下方两角 + 左右边中部，全部朝上喷。
		不要改成上方两角往下掉 —— 那样纸片是「落下来」，而这里要的是从侧边中段
		再补一股往上的喷发，让画面中部也有东西在飞。
	*/
	const CONFETTI_EMITTERS = [
		{ left: true, middle: false },
		{ left: false, middle: false },
		{ left: true, middle: true },
		{ left: false, middle: true }
	]

	function randomBetween(min, max) {
		return min + Math.random() * (max - min)
	}

	export default {
		name: 'DrawNotice',
		data() {
			return {
				visible: false,
				notice: null,
				unsubscribe: null,
				confettiPieces: [],
				confettiColors: CONFETTI_FALLBACK_COLORS,
				confettiTimer: null,
				confettiSeq: 0
			}
		},
		computed: {
			open() {
				return Boolean(this.visible && this.notice)
			},
			win() {
				return isWinNotice(this.notice)
			},
			preview() {
				return Boolean(this.notice && this.notice.__preview)
			},
			rootClass() {
				return this.win ? 'is-win' : 'is-lose'
			},
			periodText() {
				return String((this.notice && this.notice.periodNo) || '').trim()
			},
			amountText() {
				return formatDrawNoticeMoney(this.notice && this.notice.winAmount)
			},
			titleText() {
				return this.$t(this.win ? 'drawNotice.winTitle' : 'drawNotice.loseTitle')
			},
			heroSrc() {
				return '/static/noticeBackground/lose.webp'
			},
			// 自营赛车/飞机的通知(produkCode=RACE_*):结果按车色球显示,名称用游戏名而非场次名("PLANE"/"CAR")
			isRace() {
				return isRaceProduk(this.notice && this.notice.produkCode)
			},
			raceChips() {
				if (!this.isRace) return []
				return raceRankingChips(this.notice.produkCode, this.notice.resultNumbers)
			},
			// 复用结果页那套解析：号码可能是 "62100" 也可能是 "6,2,1,0,0"
			resultBalls() {
				return parseResultNumbers(this.notice && this.notice.resultNumbers)
			},
			betSummaryText() {
				const notice = this.notice || {}
				return this.$t('drawNotice.betSummary', {
					count: Number(notice.betCount) || 0,
					amount: formatDrawNoticeMoney(notice.betAmount)
				})
			},
			subtitleText() {
				return this.win ? this.$t('drawNotice.winSubtitle') : this.$t('drawNotice.loseSubtitle')
			},
			// 标题 = 后台配置的场次名(自营赛车/飞机同样由后台把场次名配成给玩家看的名字,前端不转换)
			primaryText() {
				const notice = this.notice || {}
				return String(notice.matchesName || '').trim() || this.periodText || '--'
			},
			drawLabelText() {
				return this.$t('drawNotice.drawLabel', { period: this.periodText || '--' })
			},
			// 撤销重结会清掉中奖通知行，winCount 可能为空，这时整行不渲染
			winCountText() {
				const count = this.notice && this.notice.winCount
				if (count == null) return ''
				return this.$t('drawNotice.winCount', { count: Number(count) || 0 })
			},
		},
		mounted() {
			this.unsubscribe = subscribeDrawNotice((notice) => {
				this.showNotice(notice)
			})
		},
		beforeDestroy() {
			this.teardown()
		},
		beforeUnmount() {
			this.teardown()
		},
		methods: {
			// 主题可切换，所以每次弹窗都重新取一次色板（切主题后不用重载页面）
			readConfettiColors() {
				// #ifdef H5
				if (typeof window === 'undefined' || typeof document === 'undefined') return CONFETTI_FALLBACK_COLORS
				const styles = window.getComputedStyle(document.documentElement)
				const colors = []
				for (let i = 1; i <= CONFETTI_COLOR_COUNT; i += 1) {
					const value = String(styles.getPropertyValue('--th-win-confetti-' + i) || '').trim()
					if (value) colors.push(value)
				}
				return colors.length ? colors : CONFETTI_FALLBACK_COLORS
				// #endif
				// #ifndef H5
				return CONFETTI_FALLBACK_COLORS
				// #endif
			},
			prefersReducedMotion() {
				// #ifdef H5
				return typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
					window.matchMedia('(prefers-reduced-motion: reduce)').matches
				// #endif
				// #ifndef H5
				return false
				// #endif
			},
			/*
				四个角各一个喷口。corner 形如 'bottom-left'：
				左侧往右飞、右侧往左飞；下方往上飞、上方往下飞。

				纵向定位统一用 CSS 的 bottom，上方喷口靠 calc(100% - Npx) 顶到顶部，
				不另开一套 top 分支 —— 否则同一个 .dnw-confetti 要维护两组定位属性。
			*/
			emitConfetti(emitter) {
				const isLeft = emitter.left
				const isMiddle = emitter.middle
				const vw = Math.max((typeof window !== 'undefined' && window.innerWidth) || 0, 360)
				const vh = Math.max((typeof window !== 'undefined' && window.innerHeight) || 0, 640)
				const count = CONFETTI_MIN + Math.floor(Math.random() * (CONFETTI_MAX - CONFETTI_MIN + 1))
				const added = []
				for (let i = 0; i < count; i += 1) {
					const color = this.confettiColors[Math.floor(Math.random() * this.confettiColors.length)]
					const x = isLeft
						? randomBetween(vw * 0.18, vw * 0.82)
						: randomBetween(-vw * 0.82, -vw * 0.18)
					// 中部喷口起点本来就高，射程给短一点，纸片才会在中段多停一会儿，
					// 而不是一瞬间全冲出屏幕顶
					const y = isMiddle
						? -randomBetween(vh * 0.22, vh * 0.60)
						: -randomBetween(vh * 0.34, vh * 0.92)
					const edgeOffset = randomBetween(-10, 26)
					const sideValue = edgeOffset < 0
						? 'calc(100% + ' + Math.abs(edgeOffset) + 'px)'
						: 'calc(100% - ' + edgeOffset + 'px)'
					const sx = isLeft ? randomBetween(-10, 26) + 'px' : sideValue
					// 纵向定位统一用 CSS 的 bottom：中部喷口就是 calc(50% ± 抖动)
					const sy = isMiddle
						? 'calc(50% - ' + Math.round(randomBetween(-30, 50)) + 'px)'
						: randomBetween(-12, 28) + 'px'
					this.confettiSeq += 1
					added.push({
						id: this.confettiSeq,
						dot: Math.random() > 0.62,
						style: {
							'--sx': sx,
							'--sy': sy,
							'--x': x + 'px',
							'--y': y + 'px',
							'--r': Math.round(randomBetween(0, 360)) + 'deg',
							'--spin': Math.round(randomBetween(260, 760)) + 'deg',
							'--d': Math.round(randomBetween(0, 90)) + 'ms',
							'--dur': Math.round(randomBetween(1250, 1750)) + 'ms',
							'--w': Math.round(randomBetween(5, 8)) + 'px',
							'--h': Math.round(randomBetween(7, 13)) + 'px',
							'--c': color
						}
					})
				}
				this.confettiPieces = this.confettiPieces.concat(added)
				const ids = added.map((item) => item.id)
				setTimeout(() => {
					const dead = new Set(ids)
					this.confettiPieces = this.confettiPieces.filter((item) => !dead.has(item.id))
				}, CONFETTI_LIFE_MS)
			},
			emitConfettiVolley() {
				CONFETTI_EMITTERS.forEach((emitter) => this.emitConfetti(emitter))
			},
			startConfetti() {
				this.stopConfetti()
				if (this.prefersReducedMotion()) return
				this.confettiColors = this.readConfettiColors()
				this.emitConfettiVolley()
				this.confettiTimer = setInterval(this.emitConfettiVolley, CONFETTI_VOLLEY_MS)
			},
			stopConfetti() {
				if (this.confettiTimer) {
					clearInterval(this.confettiTimer)
					this.confettiTimer = null
				}
				this.confettiPieces = []
			},
			teardown() {
				this.stopConfetti()
				if (this._winAudio) {
					try { this._winAudio.destroy() } catch (e) {}
					this._winAudio = null
				}
				clearTimeout(this._previewReopenTimer)
				this._previewReopenTimer = null
				if (typeof this.unsubscribe === 'function') {
					this.unsubscribe()
					this.unsubscribe = null
				}
			},
			showNotice(notice) {
				if (!notice || this.visible) return
				this.notice = notice
				this.visible = true
				// 展示了才 ack：服务端刻意不在查询时标记，否则组件没挂载时通知会被吞掉
				markDrawNoticeShown(notice)
				if (isWinNotice(notice)) {
					this.$nextTick(() => this.startConfetti())
					this.playWinSound()
				}
			},
			// 中奖音效:懒创建复用实例;浏览器自动播放策略拒绝时静默忽略。
			// 两道闸防"重复播报":①后台标签不出声(弹窗照常挂着,回来能看到);
			// ②跨标签按期号去重——多开标签时每个标签都有自己的 WS 连接和弹窗宿主,推送一到就各放一遍,
			//   声音只让先写入标记的那个标签放(localStorage 同源共享)
			playWinSound() {
				// #ifdef H5
				try { if (typeof document !== 'undefined' && document.hidden) return } catch (e) {}
				// #endif
				try {
					const key = buildDrawNoticeKey(this.notice)
					if (key && !(this.notice && this.notice.__preview)) {
						if (uni.getStorageSync('drawNoticeSoundKey') === key) return
						uni.setStorageSync('drawNoticeSoundKey', key)
					}
				} catch (e) {}
				try {
					if (!this._winAudio) {
						this._winAudio = uni.createInnerAudioContext()
						this._winAudio.src = '/static/game/mp3/win.mp3'
					}
					this._winAudio.stop()
					this._winAudio.play()
				} catch (e) {}
			},
			// 中奖弹窗是全屏遮罩，点空白处关掉；卡片自身 @tap.stop 拦住冒泡
			onMaskTap() {
				this.close()
			},
			close() {
				clearTimeout(this._previewReopenTimer)
				this._previewReopenTimer = null
				this.stopConfetti()
				this.visible = false
				this.notice = null
			},
			openPrimary() {
				this.close()
				this.$emit('detail')
			}
		}
	}
</script>

<style scoped>
	button {
		padding: 0;
		margin: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: inherit;
	}

	button::after {
		display: none;
	}


	/* ===================== 中奖：居中大弹窗 ===================== */

	/*
		颜色全部走主题变量，不写死。参考稿是浅色的，浅色主题下 --th-dk-0e1820-rgb 就是白，
		深色主题下自动变深；文字用 --th-accent（浅色是深绿 rgb(38,122,61)，深色是亮绿
		rgb(16,214,94)），两套主题各自都够对比度。
		之前 PcWinNotice 把信息框写死成 rgba(0,0,0,.28)，浅色主题下变灰块配深字，就是栽在写死上。
	*/
	.dnw-mask {
		position: fixed;
		inset: 0;
		z-index: inherit;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 32rpx;
		box-sizing: border-box;
		background: rgba(0, 0, 0, 0.45);
		backdrop-filter: blur(6rpx);
		-webkit-backdrop-filter: blur(6rpx);
		pointer-events: auto;
		animation: dnw-fade-in 200ms ease-out both;
	}

	/*
		彩带要盖在卡片之上（z-index 高于 .dnw-card 的 2），否则卡片是不透明的，
		纸片几乎全被挡住，只剩卡片外那一圈能看见。
		pointer-events: none 保证它不吃点击，下面的按钮照常能按。
	*/
	.dnw-confetti-layer {
		position: absolute;
		inset: 0;
		z-index: 3;
		overflow: hidden;
		pointer-events: none;
	}

	.dnw-confetti {
		position: absolute;
		left: var(--sx);
		bottom: var(--sy);
		width: var(--w);
		height: var(--h);
		border-radius: 2px;
		background: var(--c);
		transform: translate3d(0, 0, 0) rotate(var(--r));
		animation: dnw-confetti-spray var(--dur) cubic-bezier(.13, .78, .28, 1) both;
		animation-delay: var(--d);
	}

	.dnw-confetti.is-dot {
		border-radius: 50%;
	}

	/*
		PC 上整体放大用的壳。手机端不缩放（scale 1），所以这里是空壳。

		为什么整体缩放而不是逐条覆盖字号：卡片内十几个尺寸全是 rpx，
		而 rpx 在桌面宽度下不再随视口增长（uni 把根字号钉在 16px），
		逐条改要维护十几个值，漏一个比例就崩。缩放只有一个旋钮。

		注意 transform 会让 position: fixed 的后代以它为包含块 —— 卡片内部没有 fixed，
		彩带层在壳外面，不受影响。
	*/
	.dnw-shell {
		z-index: 2;
		position: relative;
		/*
			必须给宽度：卡片是 width:100%，壳不定宽的话 100% 会退化成「按内容撑开」，
			中奖态（内容窄）就比未中奖态（有一排号码球）细一圈，两态宽度对不上。
		*/
		box-sizing: border-box;
		width: 100%;
		max-width: 640rpx;
		transform-origin: center center;
	}

	.dnw-card {
		z-index: 2;
		position: relative;
		box-sizing: border-box;
		width: 100%;
		max-width: 640rpx;
		overflow: hidden;
		border-radius: 40rpx;
		background: rgb(var(--th-dk-0e1820-rgb));
		box-shadow: 0 32rpx 80rpx rgba(var(--th-shadow-rgb), 0.45);
		animation: dnw-pop-in 360ms cubic-bezier(.2, 1.06, .34, 1) both;
	}

	.dnw-hero {
		position: relative;
		width: 100%;
	}

	/*
		用 background 而不是 <image mode="aspectFill">：
		aspectFill 是「居中裁」，想裁掉 lose.png 底部那截纯白，顶部的光效会被一起切掉。
		background-position: top 才能只从底部裁。
		高度由下面的 .is-win / .is-lose 分别给，这里不写死。
	*/
	.dnw-hero-img {
		display: block;
		width: 100%;
		background-repeat: no-repeat;
		background-size: cover;
		background-position: top center;
	}

	.dnw-close {
		position: absolute;
		top: 24rpx;
		right: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48rpx;
		height: 48rpx;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.92);
		box-shadow: 0 6rpx 16rpx rgba(0, 0, 0, 0.18);
		cursor: pointer;
	}

	.dnw-close-icon {
		color: #245036;
		font-size: 34rpx;
		font-weight: 600;
		line-height: 1;
	}

	.dnw-body {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 28rpx 36rpx 36rpx;
	}

	/*
		标题/金额两侧的三道绿色小斜线。用 mask + background-color 而不是把 SVG 当
		background-image：data URI 里没法写 CSS 变量，那样颜色就跟不了主题。
	*/
	.dnw-flank {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 14rpx;
		width: 100%;
	}

	/*
		两组小斜线颜色不同：标题那组偏浅黄绿，金额那组深一档。
		这两个值对白底和深底都够看（纯装饰，不承载信息），所以不分主题。
	*/
	.dnw-flank {
		--dnw-flank-color: #a9d46b;
	}

	.dnw-flank--amount {
		--dnw-flank-color: #7cb342;
	}

	.dnw-flank::before,
	.dnw-flank::after {
		content: '';
		flex: none;
		width: 32rpx;
		height: 44rpx;
		background-color: var(--dnw-flank-color);
		-webkit-mask-image: var(--dnw-flank-mask);
		mask-image: var(--dnw-flank-mask);
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
		-webkit-mask-size: contain;
		mask-size: contain;
		-webkit-mask-position: center;
		mask-position: center;
	}

	/* 镜像放在左边这枚：两组小斜线的开口方向整体反过来 */
	.dnw-flank::before {
		transform: scaleX(-1);
	}

	.dnw-flank--amount::before,
	.dnw-flank--amount::after {
		height: 56rpx;
	}

	.dnw-title {
		color: var(--th-accent);
		/*
			38rpx 是为了让「¡Felicidades, ganaste!」在 320px 宽的卡片里排成一行。
			44rpx 会折成两行，而第二行只有 ganaste!，两侧的小斜线贴的是整块的边，
			看上去就离标题特别远 —— 根因是折行，不是间距。
		*/
		font-size: 38rpx;
		white-space: nowrap;
		font-weight: 900;
		line-height: 1.2;
		text-align: center;
	}

	/* 按钮里的箭头图标 */
	.dnw-btn-arrow {
		flex: none;
	}

	.dnw-sub {
		/* 文案里用
 写死断行位置，避免不同机型自动折行导致排版走样 */
		white-space: pre-line;
		margin-top: 10rpx;
		color: rgba(var(--th-tx-rgb), 0.62);
		font-size: 26rpx;
		font-weight: 600;
		line-height: 1.35;
		text-align: center;
	}

	.dnw-amount {
		color: var(--th-accent);
		font-size: 82rpx;
		font-weight: 900;
		line-height: 1.1;
		letter-spacing: -1rpx;
		white-space: nowrap;
	}

	.dnw-flank--amount {
		margin-top: 18rpx;
	}

	/* 金额下方那道浅绿弧线：用只留上边框的扁椭圆做出弯曲感 */
	.dnw-underline {
		width: 60%;
		height: 16rpx;
		margin-top: 6rpx;
		border-top: 5rpx solid #b5d98d;
		border-radius: 50%;
	}

	/*
		这枚徽章的绿比主题的 --th-accent 亮一档 —— 浅色主题里 accent 是深林绿 #267a3d，
		做不出参考稿那种鲜绿。所以在这里成对写死前景和背景，并给深色主题单独一套。

		注意是「底色和字色一起写死」，不是「写死底色 + 主题变量字色」：后者就是
		PcWinNotice 那个浅色主题下变灰块配深字的坑。两套主题的对比度都实测过。
	*/
	.dnw-badge {
		--dnw-ok: var(--th-accent);
		--dnw-ok-text: var(--th-accent);
		--dnw-ok-bg: rgba(var(--th-accent-rgb), 0.14);
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-top: 26rpx;
		padding: 18rpx 38rpx;
		border-radius: 999rpx;
		background: var(--dnw-ok-bg);
	}

	html[data-theme='light'] .dnw-badge {
		--dnw-ok: #22c55e;
		--dnw-ok-text: #1a7f37;
		--dnw-ok-bg: #e4f6e9;
	}

	.dnw-badge-check {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 42rpx;
		height: 42rpx;
		border-radius: 50%;
		background: var(--dnw-ok);
	}

	.dnw-badge-mark {
		color: #ffffff;
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1;
	}

	.dnw-badge-text {
		color: var(--dnw-ok-text);
		font-size: 28rpx;
		font-weight: 800;
	}

	/*
		原图大星在左下、小星在右上。要的是大星在右上，横竖都得翻 —— 也就是转 180°，
		只翻竖轴（scaleY）只能把大星送到左上。
		翻转写在这里而不是改 path 数据：图标注册表里留着原始路径，别处复用时不受影响。
	*/
	.dnw-badge-spark {
		flex: none;
		margin-left: 2rpx;
		transform: rotate(180deg);
	}

	/*
		期次卡在浅色主题下走米黄，跟上面那枚绿徽章拉开层次；深色主题保持中性半透明，
		米黄压在深底上会脏。同样是底色和字色成对定义，别只换一半。
	*/

	/* 未中奖：官方开奖号码 */
	.dnw-result {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		margin-top: 24rpx;
		padding: 22rpx 20rpx 26rpx;
		border: 2rpx solid var(--dnw-result-border);
		border-radius: 24rpx;
		background: var(--dnw-result-bg);
	}

	.dnw-result {
		--dnw-result-bg: rgba(var(--th-accent-rgb), 0.08);
		--dnw-result-border: rgba(var(--th-accent-rgb), 0.18);
	}

	html[data-theme='light'] .dnw-result {
		--dnw-result-bg: rgba(0, 0, 0, 0.28);
		--dnw-result-border: rgba(212, 175, 55, 0.42);
	}

	.dnw-result-title {
		color: var(--th-accent);
		font-size: 28rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.dnw-result-balls {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		margin-top: 18rpx;
	}

	/* 球做成正圆：宽高相等 + border-radius 50%，flex 里必须 flex:none，
	   否则号码位数多了会被压成椭圆 */
	.dnw-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 92rpx;
		height: 92rpx;
		border-radius: 50%;
		background:
			radial-gradient(circle at 34% 28%, rgba(255, 255, 255, 0.42), transparent 58%),
			linear-gradient(160deg, var(--th-accent-bright), var(--th-accent));
		box-shadow:
			inset 0 -6rpx 12rpx rgba(0, 0, 0, 0.18),
			0 8rpx 16rpx rgba(var(--th-accent-rgb), 0.28);
	}

	.dnw-ball-text {
		color: #ffffff;
		font-size: 44rpx;
		font-weight: 900;
		line-height: 1;
		text-shadow: 0 3rpx 6rpx rgba(0, 0, 0, 0.24);
	}
	/* 赛车/飞机:纯车色底(background 由内联样式给),保留高光与内阴影的立体感 */
	.dnw-ball.dnw-ball--race {
		background-image: radial-gradient(circle at 34% 28%, rgba(255, 255, 255, 0.42), transparent 58%);
	}

	/*
		高度按「源图里真正有画面的那部分」给，不是按整张图的比例。
		lose.webp 1280x911，画面铺到底，按原比例：320 / 1.405 ≈ 228px = 452rpx。
	*/
	.dnw-hero-img.is-win {
		height: 452rpx;
	}

	/*
		lose.png 1420x1000(1.42:1)，但画面内容到 y=777 就结束了，下面 22.3% 是纯白。
		按整图比例给 452rpx 会白白空出约 50px 的虚化区。
		按有效内容算：1420 / 777 = 1.83 → 320 / 1.83 ≈ 175px = 350rpx，
		配合 background-position: top，多出来的白边被裁在盒子外面。

		换图后重算：先找到画面结束的行 y，再取 350rpx ÷ ((新图宽 ÷ y) ÷ 1.83)。
	*/
	.dnw-hero-img.is-lose {
		height: 350rpx;
	}

	/*
		win.png 底部收在金色(251,202,36)，直接压在卡片底(250,252,254)上会有一道硬边。
		lose.png 已经渐隐到纯白，不需要这层。用伪元素盖一层渐隐兜住，
		以后换图不用再管收边 —— 但注意 .dnw-hero 是 relative，遮罩只覆盖主视觉自己。
	*/
	.dnw-hero::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 220rpx;
		pointer-events: none;
		background: linear-gradient(180deg, rgba(7, 7, 7, 0) 0%, rgba(7, 7, 7, 0.45) 38%, rgba(7, 7, 7, 0.96) 100%);
	}

	.dnw-info {
		--dnw-info-bg: rgba(var(--th-ink-rgb), 0.05);
		--dnw-info-border: rgba(var(--th-ink-rgb), 0.08);
		--dnw-info-icon-bg: rgba(var(--th-accent-rgb), 0.14);
		--dnw-info-title: var(--th-tx-strong);
		--dnw-info-row: rgba(var(--th-tx-rgb), 0.86);
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		width: 100%;
		margin-top: 26rpx;
		padding: 22rpx 24rpx;
		border: 2rpx solid var(--dnw-info-border);
		border-radius: 24rpx;
		background: var(--dnw-info-bg);
	}

	html[data-theme='light'] .dnw-info {
		--dnw-info-bg: rgba(0, 0, 0, 0.28);
		--dnw-info-border: rgba(212, 175, 55, 0.42);
		--dnw-info-icon-bg: rgba(212, 175, 55, 0.16);
		--dnw-info-title: #f6d98a;
		--dnw-info-row: rgba(246, 217, 138, 0.82);
	}

	/* 宽高必须相等，border-radius:50% 才是正圆而不是椭圆。
	   背景色别再丢：之前 face-sad 自带实心圆顶替了它，换成非圆形图标就会露出来 */
	.dnw-info-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 104rpx;
		height: 104rpx;
		border-radius: 50%;
		background: var(--dnw-info-icon-bg);
	}

	.dnw-info-copy {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.dnw-info-title {
		color: var(--dnw-info-title);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
		word-break: break-word;
	}

	.dnw-info-row {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
	}

	.dnw-info-row-text {
		color: var(--dnw-info-row);
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1.3;
		word-break: break-word;
	}

	.dnw-actions {
		display: grid;
		grid-template-columns: 1fr 1.2fr;
		gap: 20rpx;
		width: 100%;
		margin-top: 30rpx;
	}

	.dnw-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		height: 92rpx;
		padding: 0;
		border-radius: 22rpx;
		font-size: 30rpx;
		font-weight: 800;
		cursor: pointer;
	}

	.dnw-btn--ghost {
		border: 3rpx solid rgba(var(--th-accent-rgb), 0.55);
		background: transparent;
		color: var(--th-accent);
	}

	.dnw-btn--primary {
		border: 0;
		background: var(--th-accent);
		color: #ffffff;
		box-shadow: 0 12rpx 26rpx rgba(var(--th-accent-rgb), 0.28);
	}

	.dnw-btn--block {
		width: 100%;
	}

	/* 未中奖：整卡 lose.webp，轻罩 + 居中玻璃内容，贴合光效气质 */
	.dnl-card {
		z-index: 2;
		position: relative;
		box-sizing: border-box;
		width: 100%;
		max-width: 640rpx;
		padding: 48rpx 28rpx 32rpx;
		overflow: hidden;
		border-radius: 36rpx;
		border: 1rpx solid rgba(246, 217, 138, 0.28);
		background-color: #050504;
		background-repeat: no-repeat;
		background-size: cover;
		background-position: center top;
		box-shadow: 0 28rpx 72rpx rgba(0, 0, 0, 0.5);
		animation: dnw-pop-in 360ms cubic-bezier(.2, 1.06, .34, 1) both;
	}

	.dnl-card::before {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(
			180deg,
			rgba(5, 5, 4, 0.12) 0%,
			rgba(5, 5, 4, 0.28) 38%,
			rgba(5, 5, 4, 0.62) 100%
		);
	}

	.dnl-card > * {
		position: relative;
		z-index: 1;
	}

	.dnl-dismiss {
		position: absolute;
		top: 18rpx;
		right: 18rpx;
		z-index: 3;
		display: grid;
		place-items: center;
		box-sizing: border-box;
		width: 56rpx;
		height: 56rpx;
		margin: 0;
		padding: 0;
		border: 1rpx solid rgba(246, 217, 138, 0.78);
		border-radius: 50%;
		background: rgba(10, 10, 10, 0.46);
		color: #f6d98a;
		line-height: 0;
		box-shadow: none;
		cursor: pointer;
		appearance: none;
		-webkit-appearance: none;
	}

	.dnl-dismiss::after {
		display: none;
		border: 0;
	}

	.dnl-dismiss-icon {
		display: block;
		width: 28rpx;
		height: 28rpx;
	}

	.dnl-stage {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 18rpx;
		padding: 12rpx 8rpx 0;
	}

	.dnl-kicker {
		margin-top: 6rpx;
		color: rgba(246, 217, 138, 0.78);
		font-size: 22rpx;
		font-weight: 700;
		letter-spacing: 3rpx;
		line-height: 1;
		text-transform: uppercase;
		text-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.45);
	}

	.dnl-digits {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 14rpx;
		width: 100%;
		margin: 8rpx 0 6rpx;
	}

	.dnl-digit {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 92rpx;
		height: 92rpx;
		border-radius: 50%;
		border: 2rpx solid rgba(246, 217, 138, 0.55);
		background:
			radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.34), transparent 52%),
			linear-gradient(160deg, #e8c56a, #b8922f);
		box-shadow:
			inset 0 -6rpx 12rpx rgba(0, 0, 0, 0.18),
			0 10rpx 22rpx rgba(184, 146, 47, 0.28);
		box-sizing: border-box;
	}

	.dnl-digit--race {
		border-color: rgba(255, 255, 255, 0.35);
		background-image: radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.34), transparent 52%);
	}

	.dnl-digit-text {
		color: #ffffff;
		font-size: 40rpx;
		font-weight: 900;
		line-height: 1;
		text-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.28);
		font-variant-numeric: tabular-nums;
	}

	.dnl-headline {
		margin-top: 8rpx;
		color: #ffe7a3;
		font-size: 38rpx;
		font-weight: 900;
		line-height: 1.25;
		text-align: center;
		text-shadow: 0 4rpx 18rpx rgba(0, 0, 0, 0.45);
	}

	.dnl-card.is-win .dnl-headline {
		color: #fff4c8;
	}

	.dnl-support {
		white-space: pre-line;
		max-width: 520rpx;
		color: rgba(255, 255, 255, 0.78);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.45;
		text-align: center;
		text-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.4);
	}

	.dnl-amount {
		margin-top: 4rpx;
		color: #ffe7a3;
		font-size: 84rpx;
		font-weight: 900;
		line-height: 1.05;
		letter-spacing: -1rpx;
		text-align: center;
		text-shadow: 0 6rpx 24rpx rgba(0, 0, 0, 0.4);
		font-variant-numeric: tabular-nums;
	}

	.dnl-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		margin-top: 4rpx;
		padding: 14rpx 28rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(246, 217, 138, 0.35);
		background: rgba(212, 175, 55, 0.18);
		backdrop-filter: blur(10px);
	}

	.dnl-badge-check {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 36rpx;
		height: 36rpx;
		border-radius: 50%;
		background: #d4af37;
	}

	.dnl-badge-mark {
		color: #1a1408;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	.dnl-badge-text {
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1;
	}

	.dnl-sheet {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
		box-sizing: border-box;
		width: 100%;
		margin-top: 8rpx;
		padding: 22rpx 24rpx;
		border-radius: 22rpx;
		border: 1rpx solid rgba(246, 217, 138, 0.28);
		background: rgba(8, 8, 8, 0.42);
		backdrop-filter: blur(12px);
	}

	.dnl-sheet-game {
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 850;
		line-height: 1.3;
		text-align: center;
	}

	.dnl-sheet-line {
		color: rgba(255, 255, 255, 0.78);
		font-size: 24rpx;
		font-weight: 650;
		line-height: 1.35;
		text-align: center;
	}

	.dnl-actions {
		display: grid;
		grid-template-columns: 1fr 1.15fr;
		gap: 16rpx;
		width: 100%;
		margin-top: 12rpx;
	}

	.dnl-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
		padding: 0 16rpx;
		border-radius: 22rpx;
		font-size: 28rpx;
		font-weight: 800;
		cursor: pointer;
	}

	.dnl-btn--ghost {
		border: 2rpx solid rgba(246, 217, 138, 0.65);
		background: rgba(0, 0, 0, 0.28);
		color: #f6d98a;
	}

	.dnl-btn--gold {
		border: 0;
		background: linear-gradient(180deg, #f0d078, #d4af37);
		color: #2a1f0a;
		box-shadow: 0 10rpx 24rpx rgba(212, 175, 55, 0.32);
	}

	@keyframes dnw-fade-in {
		from { opacity: 0; }
		to { opacity: 1; }
	}


	/*
		PC 放大。分档是因为卡片高度固定（未中奖约 537px、中奖约 582px），
		窗口不够高时放大会顶出屏幕 —— 所以矮窗口降档。
		只改这里的 scale 就能整体调大小。
	*/
	@media (min-width: 99999px) {
		.dnw-shell {
			transform: scale(1.3);
		}
	}

	/* 中奖卡 582 × 1.3 = 757，加上遮罩上下留白需要约 790 的窗口高，不够就降到 1.1 */
	@media (min-width: 99999px) and (max-height: 820px) {
		.dnw-shell {
			transform: scale(1.1);
		}
	}

	/* 再矮就不放大了，按手机端原尺寸走，保证完整可见 */
	@media (min-width: 99999px) and (max-height: 700px) {
		.dnw-shell {
			transform: scale(1);
		}
	}

	@keyframes dnw-confetti-spray {
		0% { opacity: 0; transform: translate3d(0, 0, 0) scale(.55) rotate(var(--r)); }
		10% { opacity: 1; }
		72% { opacity: 1; }
		100% { opacity: 0; transform: translate3d(var(--x), var(--y), 0) scale(1) rotate(calc(var(--r) + var(--spin))); }
	}

	@keyframes dnw-pop-in {
		0% { opacity: 0; transform: translateY(28rpx) scale(.92); }
		70% { transform: translateY(-4rpx) scale(1.015); }
		100% { opacity: 1; transform: translateY(0) scale(1); }
	}

	/* ===================== 未中奖：保持原来的轻量卡片 ===================== */

	/* 两态共用一套骨架，靠 --dn-tone-rgb 换主色：中奖走 accent 绿，未中奖走中性灰。
	   未中奖刻意做得比中奖弱一档 —— 频率高得多，做成同样醒目只会劝退。
	   不自动关闭，只能手动点掉 */
	.draw-notice-root {
		--dnw-flank-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 22'%3E%3Cg fill='none' stroke='%23000' stroke-width='2.6' stroke-linecap='round'%3E%3Cpath d='M3 4 L12 1.5'/%3E%3Cpath d='M2 11 L13 11'/%3E%3Cpath d='M3 18 L12 20.5'/%3E%3C/g%3E%3C/svg%3E");
		/* 只当容器：真正铺满屏幕的是里面的 .dnw-mask，它自己就是 fixed inset:0。
		   根节点保留 fixed + pointer-events:none，免得空闲时挡住底下的点击 */
		position: fixed;
		inset: 0;
		z-index: 9999;
		pointer-events: none;
	}

	/* 常驻根节点在没通知时彻底让位，别拦住底下的点击 */
	.draw-notice-root.is-idle {
		display: none;
	}

	/*
		只有 ?drawNotice=win|lose 的调试预览需要盖过欢迎遮罩（z-index: 100000）。
		生产环境两者不可能同时在：欢迎页只在未登录时显示，而真实通知要登录后才查得到，
		所以正常层级保持 9999 不动。
	*/
	.draw-notice-root.is-preview {
		z-index: 100001;
	}

	.draw-notice-root.is-lose {
		--dn-tone-rgb: var(--th-tx-rgb);
	}

	.is-lose .draw-notice-badge {
		background: rgba(var(--th-ink-rgb), 0.1);
		color: rgba(var(--th-tx-rgb), 0.68);
		box-shadow: none;
	}</style>
