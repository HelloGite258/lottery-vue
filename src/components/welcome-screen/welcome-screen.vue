<!--
	首次进入的欢迎遮罩。

	两个要点：
	1. 不自动关闭 —— 旧的 splash-screen 有 MAX_SHOW 定时器和 splash:hide 事件会自己退场，
	   这里必须由用户主动选择（注册 / 登录 / 先看结果）才离开。
	2. 背景图只是纯渐变，所有文案和标志都由本组件渲染，不依赖图里烧死的内容。
-->
<template>
	<view ref="mask" class="wc-mask" :class="{ 'wc-out': leaving }">
		<view ref="body" class="wc-body" :style="fitStyle">
			<view class="wc-official">
				<image
					class="wc-official-logo"
					src="/static/Logo_de_la_Loteria_Nacional.svg"
					mode="aspectFit"
					@load="scheduleFit"
				/>
			</view>

			<text class="wc-headline">{{ $t('welcome.drawsHeadline') }}</text>
			<text class="wc-headline-sub">{{ $t('welcome.drawsHeadlineSub') }}</text>

			<image class="wc-tris" src="/static/tris_no_borde.png" mode="aspectFit" @load="scheduleFit" />

			<!--
				奖金块：吉祥物和金额左右分栏，共用一行高度。
				这是它能塞进来的前提 —— 上下堆叠要多吃约 160rpx，首屏本来就只剩很窄的余量。
			-->
			<view class="wc-prize">
				<image
					class="wc-prize-mascot"
					src="/static/tris_mascot.webp"
					mode="aspectFit"
					@load="scheduleFit"
				/>
				<view class="wc-prize-copy">
					<text class="wc-prize-kicker">{{ $t('welcome.winUpTo') }}</text>
					<view class="wc-prize-box">
						<text class="wc-prize-amount">{{ prizeAmountText }}</text>
						<text class="wc-prize-per">{{ perBetText }}</text>
					</view>
				</view>
			</view>

			<image class="wc-logo" :src="logo" mode="aspectFit" @load="scheduleFit" />
			<text class="wc-settle-note">{{ $t('welcome.settleNote') }}</text>

			<view v-if="drawTimeText" class="wc-times">
				<text>{{ drawTimeText }}</text>
			</view>

			<view class="wc-btn wc-btn--primary" @tap="goRegister">
				<text>{{ $t('auth.register') }}</text>
			</view>
			<view class="wc-btn wc-btn--ghost" @tap="goLogin">
				<text>{{ $t('auth.login') }}</text>
			</view>

			<view class="wc-guest" @tap="dismiss">
				<text class="wc-guest-text">{{ $t('welcome.browseAsGuest') }}</text>
				<text class="wc-guest-arrow">></text>
			</view>

			<view class="wc-age">
				<text class="wc-age-badge">18+</text>
				<text class="wc-age-text">{{ $t('splash.ageText') }}</text>
			</view>
		</view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import { navigateToLogin } from '@/utils/auth-navigation.js'
	import { subscribeGameBetConfig } from '@/store/app-store.js'
	import { findLiveBetConfig } from '@/utils/live-bet-generator.js'

	const FADE_MS = 320

	/*
		奖金数字的兜底值。理由同下面的 DEFAULT_DRAW_TIMES：本遮罩是首屏最先出现的东西，
		那时 gameBetConfig 接口通常还没回来。拿到真实配置后由 subscribeGameBetConfig 覆盖。
		90000 / 1 取自线上 DIRECTA_5 的 prizeRate 与 minBetAmount。
	*/
	const DEFAULT_PRIZE_RATE = 90000
	const DEFAULT_MIN_BET = 1

	// 缩放下限：再小就影响可读性和点击面积，宁可让它溢出（此时 overflow 已锁死，
	// 说明该机型确实放不下，应回头精简内容而不是无限缩）
	const MIN_FIT_SCALE = 0.62

	// TRIS 每日固定开奖时间。写成常量而不是接口取：本遮罩在首屏最先出现，
	// 那时开奖计划接口通常还没回来。父组件拿到真实数据后可通过 draw-times 覆盖。
	const DEFAULT_DRAW_TIMES = ['13:00', '15:00', '17:00', '19:00', '21:15']

	export default {
		name: 'WelcomeScreen',
		props: {
			drawTimes: {
				type: Array,
				default: () => []
			}
		},
		data() {
			return {
				fitScale: 1,
				fitOffset: 0,
				leaving: false,
				logo: siteConfig.logo,
				name: siteConfig.name,
				betConfig: null,
				offBetConfig: null
			}
		},
		computed: {
			directa5Config() {
				return findLiveBetConfig(this.betConfig, 'DIRECTA_5') || null
			},
			// 不写死金额：首页开奖模块已经在读同一个 configKey，两处必须是同一个数，
			// 否则玩家在首屏看到的和投注页的赔率对不上
			prizeAmountText() {
				const rate = Number(this.directa5Config && this.directa5Config.prizeRate) || DEFAULT_PRIZE_RATE
				return '$' + rate.toLocaleString('en-US')
			},
			perBetText() {
				const min = Number(this.directa5Config && this.directa5Config.minBetAmount) || DEFAULT_MIN_BET
				return this.$t('welcome.perBet', { amount: '$' + min.toFixed(2) })
			},
			fitStyle() {
				// 恒等变换不写 transform，避免无谓地给元素建合成层
				if (this.fitScale === 1 && this.fitOffset === 0) return {}
				return { transform: 'translateY(' + this.fitOffset + 'px) scale(' + this.fitScale + ')' }
			},
			drawTimeText() {
				const list = this.drawTimes && this.drawTimes.length ? this.drawTimes : DEFAULT_DRAW_TIMES
				return list.filter(Boolean).join('  ·  ')
			}
		},
		mounted() {
			this.scheduleFit()
			// 订阅时会立刻回调一次当前值；接口后到时再回调一次，数字变了行高也可能变，顺手重算高度
			this.offBetConfig = subscribeGameBetConfig((config) => {
				this.betConfig = config
				this.scheduleFit()
			})
			// #ifdef H5
			if (typeof window !== 'undefined') window.addEventListener('resize', this.scheduleFit)
			// 字体是异步加载的，落地后行高会变，高度得重算
			if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
				document.fonts.ready.then(this.scheduleFit).catch(() => {})
			}
			// #endif
		},
		beforeDestroy() {
			this.teardownFit()
		},
		beforeUnmount() {
			this.teardownFit()
		},
		methods: {
			teardownFit() {
				// #ifdef H5
				if (typeof window !== 'undefined') window.removeEventListener('resize', this.scheduleFit)
				// #endif
				if (typeof this.offBetConfig === 'function') {
					this.offBetConfig()
					this.offBetConfig = null
				}
				if (this._fitTimer) {
					clearTimeout(this._fitTimer)
					this._fitTimer = null
				}
			},
			scheduleFit() {
				if (this._fitTimer) clearTimeout(this._fitTimer)
				this._fitTimer = setTimeout(this.applyFit, 40)
			},
			/*
				把整块内容等比缩到刚好一屏，杜绝滚动。
				为什么不靠改各元素尺寸：所有间距都是 rpx（跟宽度走），而溢出与否取决于
				高度，两者无关；机型的宽高比一变就会重新溢出。整体缩放能一次性适配所有比例，
				而且完整保留设计稿的相对比例。
			*/
			applyFit() {
				this._fitTimer = null
				const mask = this.$refs.mask && (this.$refs.mask.$el || this.$refs.mask)
				const body = this.$refs.body && (this.$refs.body.$el || this.$refs.body)
				if (!mask || !body || !mask.getBoundingClientRect) return

				// 先还原再量，否则量到的是上一次变换后的结果
				this.fitScale = 1
				this.fitOffset = 0
				this.$nextTick(() => {
					const avail = mask.clientHeight
					const natural = body.scrollHeight
					if (!avail || !natural) return

					// 留 0.5% 余量，避免亚像素误差把内容顶出去
					const scale = natural > avail ? Math.max(MIN_FIT_SCALE, (avail / natural) * 0.995) : 1
					this.fitScale = scale
					// transform 不改变布局盒子：内容高于容器时 margin:auto 会失效，
					// 缩放又绕盒子中心，结果整体偏下被裁。所以改为绕顶部缩放，
					// 再按缩放后的真实高度算平移量来居中 —— 内容放得下时这套算法同样成立
					this.fitOffset = Math.max(0, (avail - natural * scale) / 2)
				})
			},
			goRegister() {
				this.leave(() => navigateToLogin({ mode: 'register' }))
			},
			goLogin() {
				this.leave(() => navigateToLogin({ mode: 'login' }))
			},
			dismiss() {
				this.leave()
			},
			// 统一的退场：先播淡出，再通知父级卸载。action 在淡出开始时就执行，
			// 免得用户点了按钮还要等动画走完才跳转
			leave(action) {
				if (this.leaving) return
				this.leaving = true
				if (typeof action === 'function') action()
				setTimeout(() => this.$emit('dismissed'), FADE_MS)
			}
		}
	}
</script>

<style scoped>
	/*
		原设计稿的标题是几何粗体（又宽又饱满）。全站字体是 Arial，没有真正的 900
		字重，浏览器只能合成假粗体 —— 描边能让笔画变粗，但没法让字变宽，所以怎么
		调都差一截。这里引入 Montserrat Black 真字重。
		子集化到 97 个字符：4.5 KB。原来只子集了 46 个字符，缺 H $ 9 0 , —— 加奖金块后
		「GANA HASTA」的 H 和整个金额会逐字回退到 Arial，同一行里两套字形。改子集时务必
		保持是旧字符集的超集。OFL 协议，允许自托管。
	*/
	@font-face {
		font-family: 'MontserratBlack';
		font-style: normal;
		font-weight: 900;
		font-display: swap;
		src: url('/static/fonts/montserrat-black-subset.woff2') format('woff2');
	}

	/*
		单列整体居中，不再分「品牌区 flex:1 + 操作区贴底」两段。
		之前那种分法，多余高度全被品牌区吃掉再内部居中，于是内容下方空出一大块；
		现在多余空间只落在 .wc-body 的上下两侧，元素之间永远是自然间距。
	*/
	.wc-mask {
		position: fixed;
		inset: 0;
		z-index: 100000;
		display: flex;
		flex-direction: column;
		/* 锁死滚动：内容由 applyFit 等比缩放到刚好一屏 */
		overflow: hidden;
		/* 全局午夜蓝：原绿色渐变背景图改为 CSS 蓝色渐变 + 左上圆形徽记 */
		background-color: #080B14;
		background-image:
			radial-gradient(circle at 12% 8%, rgba(87, 214, 255, 0.30) 0%, rgba(87, 214, 255, 0.10) 26%, transparent 44%),
			linear-gradient(180deg, #122038 0%, #0B1426 48%, #05070D 100%);
		background-repeat: no-repeat;
		background-position: top center;
		background-size: cover;
		transition: opacity 320ms ease;
	}

	.wc-out {
		opacity: 0;
		pointer-events: none;
	}

	.wc-body {
		/*
			绝对定位：缩放不改变布局盒子，内容盒子若留在文档流里，父容器的
			scrollHeight 仍是未缩放的高度，overflow:hidden 只挡得住手势、
			挡不住编程滚动（scrollTop 照样能设进去）。抽离文档流后父容器
			的滚动高度恒等于自身高度，彻底没有可滚动的余地。
			垂直居中交给 applyFit 算出的 translateY。
		*/
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		transform-origin: top center;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 40rpx 56rpx calc(40rpx + constant(safe-area-inset-bottom));
		padding: 40rpx 56rpx calc(40rpx + env(safe-area-inset-bottom));
	}

	/*
		禁止收缩：内容总高一旦超过屏高，文字有内在高度压不动，图片会成为唯一的
		「泄压口」被挤扁；而且屏幕越宽 rpx 越大、内容涨得越快，压缩越狠 ——
		表现就是「越宽 TRIS 标越小」。高度不够时由 .wc-mask 的 overflow-y 兜底滚动。
	*/
	.wc-body > * {
		flex-shrink: 0;
	}

	/*
		官方彩票标识（右上角）。

		为什么走 .wc-body 的流内 + align-self，而不是挂在 .wc-mask 的绝对定位角上：
		屏幕矮时 applyFit 会把整块内容等比缩小并把 translateY 压到接近 0，大标题会顶到
		距顶 12px 上下，绝对定位的角标必然和它撞上；流内元素永远撞不上，还能一起缩放、
		一起计入 scrollHeight 参与那套「刚好一屏」的计算。
	*/
	/*
		位置只由这一层的负 margin 决定，跟 logo 尺寸解耦。

		别改回给 .wc-official-logo 写 right: -20%：百分号是按包含块的内容宽解析的，
		而这里的包含块内容宽就等于 logo 自己的宽（实测 141px 时 right 解析成 -28.19px
		= 141 × 20%）。结果是一调宽高位置就跟着漂，两个参数锁死在一起没法单独调。
		负 margin 是绝对值，改尺寸不会带偏位置。

		-40rpx 用来顶掉 .wc-body 的 56rpx 侧 padding，把标识推到贴近屏幕右缘。
	*/
	.wc-official {
		align-self: flex-end;
		display: flex;
		align-items: center;
		margin-top: -12rpx;
		margin-right: -40rpx;
		margin-bottom: 8rpx;
		/* 不留 padding：外层每多一圈内边距，视觉边缘和盒子边缘就多差一截，右上角对齐会越调越偏 */
		padding: 0;
		background: transparent;
	}

	.wc-official-logo {
		/*
			原图 2505×720 ≈ 3.48:1，宽高必须按这个比例给。
			给成别的比例时 aspectFit 会把图缩到盒子里并上下留白（282×98 时实际墨迹只有
			282×81，上下各空 8.5rpx），盒子比看得见的图标大一圈，对齐怎么调都差一点。
		*/
		width: 282rpx;
		height: 81rpx;
	}

	.wc-headline {
		/* 文案里用 
 写死断行位置，避免不同机型自动折行导致排版走样 */
		white-space: pre-line;
		color: #82DDEF;
		font-family: 'MontserratBlack', Arial, sans-serif;
		/* 116rpx 让最长的一行占到可用宽度约 92%，接近设计稿的满幅效果 */
		font-size: 96rpx;
		font-weight: 900;
		/*
			全站字体是 Arial，没有真正的 900 字重，浏览器只能合成假粗体，
			比原设计稿单薄。用描边把字形真正加粗、字距收紧，做出饱满的观感。
			（要完全还原原稿那种圆润粗体得引入 Montserrat Black 之类的网络字体，
			  代价是首屏多几十 KB，暂不引入）
		*/
		line-height: 1.05;
		letter-spacing: -0.5rpx;
		text-align: center;
		text-transform: uppercase;
		text-shadow: 0 6rpx 0 rgba(0, 0, 0, 0.16);
	}

	.wc-headline-sub {
		margin-top: 6rpx;
		color: #ffffff;
		font-family: 'MontserratBlack', Arial, sans-serif;
		font-size: 52rpx;
		font-weight: 900;
		line-height: 1.15;
		text-align: center;
		text-transform: uppercase;
		text-shadow: 0 5rpx 0 rgba(0, 0, 0, 0.16);
	}


	/* 原图 273×200，按比例给宽高，避免非等比拉伸 */
	.wc-tris {
		width: 328rpx;
		height: 240rpx;
		margin-top: 20rpx;
	}

	/*
		奖金块。吉祥物和金额并排，整块只占一行的高度。

		为什么必须左右排：首屏在 iPhone 14 上内容自然高 770px、容器 812px，只剩 42px 余量，
		矮屏（360×540）已经在按 0.72 缩放，而 MIN_FIT_SCALE 是 0.62 —— 上下堆叠会直接把
		小屏顶穿下限被裁掉。左右排后两者共用同一行高度，代价减半。
	*/
	.wc-prize {
		display: flex;
		align-items: center;
		justify-content: center;
		margin-top: 16rpx;
	}

	.wc-prize-mascot {
		flex-shrink: 0;
		/* 原图 481×519，按比例给宽高，避免 aspectFit 在盒子里留白 */
		width: 152rpx;
		height: 164rpx;
		/* 负边距让吉祥物压到金额块上，做出参考图里角色探出来的效果 */
		margin-right: -18rpx;
		position: relative;
		z-index: 1;
	}

	.wc-prize-copy {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 0;
	}

	.wc-prize-kicker {
		color: #ffffff;
		font-family: 'MontserratBlack', Arial, sans-serif;
		font-size: 34rpx;
		font-weight: 900;
		font-style: italic;
		line-height: 1.1;
		text-transform: uppercase;
		text-shadow: 0 4rpx 0 rgba(0, 0, 0, 0.16);
	}

	.wc-prize-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-top: 8rpx;
		padding: 14rpx 30rpx;
		border-radius: 22rpx;
		/* 全局午夜蓝：原深绿卡片改深蓝 */
		background: rgba(10, 24, 44, 0.72);
		box-shadow: 0 8rpx 22rpx rgba(0, 0, 0, 0.20);
	}

	.wc-prize-amount {
		color: #82DDEF;
		font-family: 'MontserratBlack', Arial, sans-serif;
		font-size: 64rpx;
		font-weight: 900;
		line-height: 1.05;
		letter-spacing: -1rpx;
		white-space: nowrap;
	}

	.wc-prize-per {
		margin-top: 4rpx;
		color: rgba(255, 255, 255, 0.94);
		font-size: 26rpx;
		font-weight: 700;
		font-style: italic;
		white-space: nowrap;
	}


	.wc-logo {
		margin-top: 14rpx;
		width: 560rpx;
		height: 182rpx;
	}

	/*
		原来是 25rpx 的小字，现在提升为大白字 —— 对第一次来的墨西哥用户，
		「按官方公布结果结算」是唯一的信任锚点，比之前占着这个位置的营销语值钱得多。
		顺带吃掉了原来的 .wc-source（两者都在讲「结果来自官方 TRIS」，重复）。
		不用 46rpx：这是两行完整句子，字号再大高度就爆了。
	*/
	.wc-settle-note {
		/* 断行位置写死在文案里，避免不同机型自动折行导致排版走样 */
		white-space: pre-line;
		margin-top: 22rpx;
		color: #ffffff;
		font-family: 'MontserratBlack', Arial, sans-serif;
		font-size: 34rpx;
		font-weight: 900;
		font-style: italic;
		line-height: 1.25;
		text-align: center;
		text-shadow: 0 5rpx 0 rgba(0, 0, 0, 0.16);
	}

	.wc-times {
		display: flex;
		align-items: center;
		justify-content: center;
		margin-top: 22rpx;
		padding: 12rpx 28rpx;
		border: 2rpx solid rgba(255, 255, 255, 0.42);
		border-radius: 999rpx;
		color: #ffffff;
		font-size: 24rpx;
		font-weight: 700;
	}

	.wc-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 88rpx;
		margin-top: 22rpx;
		border-radius: 16rpx;
		font-size: 31rpx;
		font-weight: 800;
	}

	.wc-btn--primary {
		color: #0A2942;
		background: #ffffff;
		box-shadow: 0 10rpx 24rpx rgba(0, 0, 0, 0.18);
	}

	.wc-btn--ghost {
		margin-top: 16rpx;
		border: 2rpx solid rgba(255, 255, 255, 0.85);
		color: #ffffff;
	}

	/*
		三段动画共用一个 6s 周期，靠关键帧百分比错开活跃区间，保证永远不会同时播：
		  0.0~0.8s  注册按钮放大
		  1.0~1.8s  登录按钮放大
		  2.4~3.2s  游客入口左右抖动
		  之后静止到本轮结束
		用百分比而不是 animation-delay，是因为 delay 只影响首轮，之后就会重叠。
	*/
	.wc-btn--primary {
		animation: wcPulsePrimary 6s ease-in-out infinite;
	}

	.wc-btn--ghost {
		animation: wcPulseGhost 6s ease-in-out infinite;
	}

	@keyframes wcPulsePrimary {
		0%, 13%, 100% { transform: scale(1); }
		6.5% { transform: scale(1.045); }
	}

	@keyframes wcPulseGhost {
		0%, 17%, 30%, 100% { transform: scale(1); }
		23.5% { transform: scale(1.045); }
	}

	@keyframes wcShakeGuest {
		0%, 40%, 53%, 100% { transform: translateX(0); }
		43% { transform: translateX(-10rpx); }
		46% { transform: translateX(10rpx); }
		49% { transform: translateX(-6rpx); }
		51% { transform: translateX(4rpx); }
	}

	/* 系统开了「减少动态效果」就不播，这类装饰动画该让位 */
	@media (prefers-reduced-motion: reduce) {
		.wc-btn--primary,
		.wc-btn--ghost,
		.wc-guest {
			animation: none;
		}
	}

	/*
		用 inline-flex + align-items:center 让 ">" 和文字按盒子中线对齐。
		直接写在同一个 text 里时，">" 是按基线排的，视觉上会偏高。
	*/
	.wc-guest {
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
		margin-top: 24rpx;
		color: #ffffff;
		font-size: 25rpx;
		font-weight: 700;
		animation: wcShakeGuest 6s ease-in-out infinite;
	}

	.wc-guest-text,
	.wc-guest-arrow {
		line-height: 1;
	}

	.wc-age {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-top: 20rpx;
	}

	.wc-age-badge {
		color: #ffffff;
		font-size: 25rpx;
		font-weight: 900;
	}

	.wc-age-text {
		color: rgba(255, 255, 255, 0.88);
		font-size: 22rpx;
	}
</style>
