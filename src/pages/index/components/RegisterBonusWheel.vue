<template>
	<view class="rbw-mask" @tap="handleClose">
		<view class="rbw-card" @tap.stop>
			<!-- 背景彩屑：铺在人物和按钮后面当气氛底，不参与任何布局与交互 -->
			<view class="rbw-confetti"></view>
			<button class="rbw-close" @tap="handleClose">
				<uni-icons type="closeempty" size="24" color="rgba(130, 224, 242, 0.9)"></uni-icons>
			</button>

			<!-- 头部：一排彩旗 + 标语 + 最高可得金额，和参考图的三段式一致 -->
			<view class="rbw-head">
				<view class="rbw-bunting">
					<view
						v-for="flag in buntingFlags"
						:key="`flag-${flag.i}`"
						:class="['rbw-flag', 'is-c' + flag.c]"
						:style="{ '--k': flag.k }"
					></view>
				</view>
				<text class="rbw-head-title">{{ $t('registerWheel.giftTitle') }}</text>
				<view class="rbw-head-amount">
					<text class="rbw-head-amount-word">{{ $t('registerWheel.upTo') }}</text>
					<text class="rbw-head-amount-value">{{ headAmountLabel }}</text>
					<text class="rbw-head-amount-unit">MXN</text>
				</view>
			</view>

			<!-- 左人物 + 右卷轴：素材 meinv.png 与 reel-frame.webp，人物手向右侧做「展示」动作 -->
			<view class="rbw-stage">
				<!-- 左：人物。背景按高度撑满、左下对齐，右侧多余部分自然裁掉（人像主体和脸都在左侧） -->
				<view class="rbw-girl"></view>

				<!-- 右：卷轴框。内窗口按素材实测比例定位（229/320 × 458/640），奖励在窗口里竖向滚动 -->
				<view class="rbw-reel">
					<view class="rbw-reel-window">
						<!-- 列表是「一份奖励 × 2」，idle 动画正好跑一份的高度，首尾画面一致 → 无缝循环 -->
						<view
							ref="reelTrack"
							class="rbw-reel-track"
							:style="{ '--rbw-idx': reelIndex }"
						>
							<view
								v-for="(item, index) in reelItems"
								:key="`reel-${index}`"
								:class="['rbw-reel-item', { 'is-prize': item.prize }]"
							>
								<!-- 每格一张独立的浅色奖励卡：内腔是深色，没有卡片金额就像浮在洞口里 -->
								<view class="rbw-reel-card">
									<image class="rbw-reel-icon" :src="item.icon" mode="aspectFit"></image>
									<text class="rbw-reel-amount">{{ item.label }}</text>
								</view>
							</view>
						</view>
					</view>
					<!-- 中间行的着重边框：钉在窗口第二行，内容从它后面一格一格走过。
					     放在窗口外面，发光才不会被窗口的 overflow 裁掉；层级压在内腔之上、框体之下 -->
					<view class="rbw-reel-focus"></view>
					<view class="rbw-reel-frame"></view>
				</view>

				<!-- 掌心补片：同一张人物图、同一套 background 定位，只裁出「托掌」这一块提到框上面。
				     否则拇指（朝上竖起）会被框底座压住，只剩一小截，看着像断了 -->
				<view class="rbw-hand"></view>
			</view>

			<!-- 底部动作区：待摇奖显示 GIRAR，中奖后换成领取条 -->
			<view class="rbw-actions">
				<view
					v-if="phase !== 'won'"
					:class="['rbw-go', { 'is-spinning': phase === 'spinning' }]"
					@tap="spin"
				>
					<text class="rbw-go-text">{{ $t('registerWheel.spin') }}</text>
				</view>
				<view v-else class="rbw-claim-bar" @tap="handleClaim">
					<text class="rbw-claim-win">{{ $t('registerWheel.win', { amount: prizeLabel }) }}</text>
					<view class="rbw-claim-btn">
						<text class="rbw-claim-btn-text">{{ $t('registerWheel.claim') }}</text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	/* 注册摇奖：左侧人物固定展示，右侧卷轴里滚动奖励，最终必定停在真实奖励格。
	   假奖励只是滚动过程里的陪衬，与真实奖励无关，纯前端展示，不请求任何接口。
	   待摇奖状态下卷轴自己是缓慢匀速转的（idle），点按钮才加速冲底停在奖励格。 */
	const RBW_FAKE_AMOUNTS = [50, 500, 25, 1000, 75, 100, 200, 300, 150, 80]
	// 假奖励重复圈数：3 圈 = 30 格，足够转出老虎机的手感
	const RBW_REEL_LOOPS = 3
	// 真实奖励后面补 2 格陪衬，避免滚到底时窗口下沿露白
	const RBW_REEL_TAIL = 2
	// 滚动时长，需与 .rbw-reel-track 的 transition 时长一致
	const RBW_SPIN_MS = 3200
	// 待摇奖时每隔这么久往下走一格，配合 CSS 里 380ms 的每步过渡 —— 一行一行走，停顿感明确
	const RBW_IDLE_STEP_MS = 760
	// 奖项图标只有两种，逐行交替：一行钞票、一行金币（素材在 yaojiang/ 下，亮色、缩到 20px 也认得出）
	const RBW_ICON_CASH = '/static/yaojiang/caopiao.webp'
	const RBW_ICON_COIN = '/static/yaojiang/jingbi.webp'
	const RBW_ICONS = [RBW_ICON_CASH, RBW_ICON_COIN]

	export default {
		name: 'RegisterBonusWheel',
		props: {
			rewardAmount: {
				type: Number,
				default: 0
			},
			// 顶部「Hasta $X」的展示口径：营销上限，可与真实奖励不同。
			// 传 0 时退回 rewardAmount；卷轴真奖格与「¡Ganaste!」始终用 rewardAmount。
			headAmount: {
				type: Number,
				default: 0
			}
		},
		data() {
			return {
				phase: 'ready', // ready | spinning | won
				// 卷轴当前停在哪个下标（窗口第二行居中显示该格），初始停在第 2 格制造随机感
				reelIndex: 1,
				_spinTimer: null,
				_idleTimer: null
			}
		},
		computed: {
			// 一份完整奖励序列（33 格）：30 格陪衬 + 1 格真奖 + 2 格补尾
			reelBaseItems() {
				const list = []
				let slot = 0
				const loops = Math.max(1, RBW_REEL_LOOPS)
				for (let loop = 0; loop < loops; loop += 1) {
					RBW_FAKE_AMOUNTS.forEach((value) => {
						list.push({
							label: this.formatAmount(value),
							prize: false,
							icon: RBW_ICONS[slot % RBW_ICONS.length]
						})
						slot += 1
					})
				}
				list.push({ label: this.formatAmount(this.rewardAmount), prize: true, icon: RBW_ICONS[slot % RBW_ICONS.length] })
				slot += 1
				for (let tail = 0; tail < RBW_REEL_TAIL; tail += 1) {
					list.push({
						label: this.formatAmount(RBW_FAKE_AMOUNTS[tail]),
						prize: false,
						icon: RBW_ICONS[(slot + tail) % RBW_ICONS.length]
					})
				}
				return list
			},
			// 整条轨道的节点 = 奖励序列 × 2，后半份供 idle 无缝循环和冲底使用
			reelItems() {
				const base = this.reelBaseItems
				return base.concat(base.map((item) => ({ ...item })))
			},
			// 一份奖励的格数 = idle 动画一圈要走的格数
			reelHalfCount() {
				return this.reelBaseItems.length
			},
			// 真实奖励所在下标 = 滚动目标
			prizeIndex() {
				return this.reelItems.findIndex((item) => item.prize)
			},
			// 彩旗：11 片，中间的往下垂（k 越大越靠下），两端最高 —— 拼出悬挂的弧线
			buntingFlags() {
				const total = 11
				const mid = (total - 1) / 2
				return Array.from({ length: total }, (_, i) => ({
					i,
					k: Math.round(mid - Math.abs(i - mid)),
					c: i % 4
				}))
			},
			// 卷轴真奖格 / 中奖提示用真实奖励
			prizeLabel() {
				return this.formatAmount(this.rewardAmount)
			},
			// 顶部「Hasta $X」的展示值：优先 headAmount，没传就用真实奖励
			headAmountLabel() {
				const display = Number(this.headAmount) || Number(this.rewardAmount) || 0
				return this.formatAmount(display)
			}
		},
		beforeDestroy() {
			this.clearSpinTimer()
			this.stopIdle()
		},
		beforeUnmount() {
			this.clearSpinTimer()
			this.stopIdle()
		},
		mounted() {
			this.startIdle()
		},
		methods: {
			clearSpinTimer() {
				if (this._spinTimer) {
					clearTimeout(this._spinTimer)
					this._spinTimer = null
				}
			},
			stopIdle() {
				if (this._idleTimer) {
					clearInterval(this._idleTimer)
					this._idleTimer = null
				}
			},
			// 待摇奖：一行一行往下走（每步正好一格），不是匀速长滚
			startIdle() {
				this.stopIdle()
				this._idleTimer = setInterval(() => this.stepIdle(), RBW_IDLE_STEP_MS)
			},
			stepIdle() {
				if (this.phase !== 'ready') return
				const half = this.reelHalfCount
				const next = this.reelIndex + 1
				// 走满一份后无过渡瞬移回起点。判据是 idx 与 idx-half 画面完全重合：
				// 列表是「一份 × 2」，idx 的 idx-1/idx/idx+1 三行要和 idx-half 的三行一模一样，
				// 只有 idx ≥ half+1 时成立（idx=34 才会显示 33/34/35 这三格，正是一份的开头）
				if (next > half + 1) {
					const track = this.$refs.reelTrack
					if (track) track.style.transition = 'none'
					this.reelIndex = next - half
					this.$nextTick(() => {
						// 回绕的瞬间用户正好点了摇奖：别把冲底的 3.2s 过渡改回每步的短过渡
						if (track && this.phase === 'ready') track.style.transition = ''
					})
					return
				}
				this.reelIndex = next
			},
			formatAmount(value) {
				const num = Number(value) || 0
				return '$' + num.toLocaleString('en-US', { maximumFractionDigits: 2 })
			},
			// 冲底：从当前格直接过渡到奖励格，过渡时长单独指定（idle 的每步过渡只有几百毫秒）
			startReelSpin() {
				const track = this.$refs.reelTrack
				if (!track) return
				const firstCell = track.firstElementChild
				const cell = firstCell ? firstCell.getBoundingClientRect().height : 0
				if (!cell) return
				// 用后半份里的奖励格：一定在当前位移更上方，只会继续向上滚，不会倒车
				const targetIdx = this.prizeIndex + this.reelHalfCount
				track.style.transition = `transform ${RBW_SPIN_MS}ms cubic-bezier(0.16, 0.84, 0.28, 1)`
				track.style.transform = `translate3d(0, ${(1 - targetIdx) * cell}px, 0)`
			},
			spin() {
				if (this.phase !== 'ready') return
				const target = this.prizeIndex
				if (target < 0) {
					this.phase = 'won'
					return
				}
				this.stopIdle()
				this.phase = 'spinning'
				this.clearSpinTimer()
				// 一次滚到底：卷轴冲过所有陪衬格，缓出停在真实奖励
				this.startReelSpin()
				this._spinTimer = setTimeout(() => {
					this._spinTimer = null
					this.phase = 'won'
				}, RBW_SPIN_MS)
			},
			handleClaim() {
				this.$emit('claim')
			},
			handleClose() {
				this.stopIdle()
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

	/* 不套卡片背景：人物 + 卷轴本身就是弹窗主体，直接浮在遮罩上 */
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

	/* 背景彩屑：confetti.webp 600×1043 竖版、透明底，单张图的碎屑很稀疏，铺一层只有几片。
	   同图叠三层（不同缩放 + 不同位置）才有「散落」的气氛；透明度压低、层级垫底，
	   只在人物和框的周围露出来，不抢主体 */
	.rbw-confetti {
		position: absolute;
		inset: -36rpx -20rpx;
		z-index: 0;
		background-image:
			url('/static/yaojiang/confetti.webp'),
			url('/static/yaojiang/confetti.webp'),
			url('/static/yaojiang/confetti.webp');
		background-size: 78% auto, 92% auto, 66% auto;
		background-position: 4% 2%, 98% 46%, 40% 96%;
		background-repeat: no-repeat;
		opacity: 0.9;
		/* 素材碎屑偏暗金，在深色遮罩上发闷，提一档亮度才看得出是彩屑 */
		filter: brightness(1.1) saturate(1.12);
		pointer-events: none;
		animation: rbwConfettiIn 420ms ease-out both;
	}

	@keyframes rbwConfettiIn {
		from { opacity: 0; }
		to { opacity: 0.9; }
	}

	/* ── 头部：彩旗 + 标语 + 最高金额 ──
	   宽同舞台（640rpx），层级与舞台一致压在彩屑上面 */
	.rbw-head {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 640rpx;
	}

	/* 彩旗串：一排三角旗，--k 越大越往下 → 中间的垂、两端高，拼出悬挂的弧线。
	   总宽 11×40 + 10×6 = 500rpx，右端留出 70rpx 空白给关闭键，不会互相压住 */
	.rbw-bunting {
		display: flex;
		align-items: flex-start;
		justify-content: center;
		gap: 6rpx;
		width: 100%;
		height: 88rpx;
	}

	.rbw-flag {
		flex: 0 0 auto;
		width: 40rpx;
		height: 42rpx;
		clip-path: polygon(0 0, 100% 0, 50% 100%);
		/* 每档 8rpx：中央比两端低 40rpx（≈旗高），弧线才看得出来 */
		transform: translateY(calc(var(--k, 0) * 8rpx));
		filter: drop-shadow(0 3rpx 4rpx rgba(0, 0, 0, 0.45));
	}

	.rbw-flag.is-c0 { background: linear-gradient(180deg, #55dd78 0%, #1f9b3f 100%); }
	.rbw-flag.is-c1 { background: linear-gradient(180deg, #5FE1FB 0%, #2091E2 100%); }
	.rbw-flag.is-c2 { background: linear-gradient(180deg, #ff7a6b 0%, #d52b1e 100%); }
	.rbw-flag.is-c3 { background: linear-gradient(180deg, #79c8ff 0%, #2a72cf 100%); }

	/* 标语：金黄实心 + 深棕描边 + 底部厚投影，参考图那种「贴纸字」的立体感 */
	.rbw-head-title {
		margin-top: 2rpx;
		font-size: 42rpx;
		font-weight: 900;
		line-height: 1.08;
		text-align: center;
		color: #58B4F6;
		-webkit-text-stroke: 3rpx #152438;
		paint-order: stroke fill;
		text-shadow:
			0 4rpx 0 #274268,
			0 8rpx 14rpx rgba(0, 0, 0, 0.65);
	}

	.rbw-head-amount {
		display: flex;
		align-items: baseline;
		justify-content: center;
		gap: 8rpx;
		/* 标语有描边和投影，金额再往上贴就糊在一起了 */
		margin-top: 8rpx;
	}

	.rbw-head-amount-word {
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1;
		color: #C4F4FD;
		-webkit-text-stroke: 2rpx rgba(17, 31, 51, 0.9);
		paint-order: stroke fill;
	}

	.rbw-head-amount-value {
		font-size: 62rpx;
		font-weight: 900;
		line-height: 1;
		color: #58B4F6;
		-webkit-text-stroke: 3.5rpx #152438;
		paint-order: stroke fill;
		text-shadow:
			0 4rpx 0 #274268,
			0 0 18rpx rgba(70, 172, 245, 0.55);
	}

	.rbw-head-amount-unit {
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1;
		color: #ADF0FD;
		-webkit-text-stroke: 2rpx rgba(17, 31, 51, 0.85);
		paint-order: stroke fill;
	}

	.rbw-close {
		position: absolute;
		/* 框已缩小并下移，关闭键留在人物头顶右侧的空白处，避免压住框顶蝴蝶结 */
		top: 10rpx;
		right: -6rpx;
		z-index: 5;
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

	/* ── 舞台 ──
	   640×640 的正方形盒子，人物当背景铺满（height:100%），卷轴绝对定位「卡进」她两只手之间。
	   层级：框(3) > 人物(2)。框压住她的前臂，手掌从框的上下边缘后面露出来 →
	   视觉上是「她把框端在手上」，而不是「框站在她手臂后面」。 */
	.rbw-stage {
		position: relative;
		z-index: 1;
		width: 640rpx;
		height: 640rpx;
	}

	/* meinv.png 1222×1287（aspect 0.9495）：按高度撑满 = 宽 607rpx，左下定位，右侧留 33rpx 透明边。
	   实测她的手：上手指尖 y 9%~23% / x 76%~99%，下手掌 y 78%~89.5% / x 65%~91%，
	   中间 y 24%~78% 是空的，正好放框。 */
	.rbw-girl {
		position: absolute;
		left: 0;
		bottom: 0;
		z-index: 2;
		width: 100%;
		height: 100%;
		background: url('/static/yaojiang/meinv.png') left bottom / auto 100% no-repeat;
		pointer-events: none;
	}

	/* 掌心补片：与 .rbw-girl 完全相同的背景与定位，所以裁出来的像素跟下面那层严丝合缝，
	   重叠处看不出接缝；只有落在框上的部分（拇指 + 掌沿）会盖住框。
	   裁切范围 640×640 里 x 62.5%~87.5%、y 75%~87.5%：
	   上边界 75% 在掌心轮廓之上的透明区、下边界 87.5% 在框底之下、左边界 62.5% 在框左边之外，
	   三条边都落在「没有框」或「与下层同像素」的位置，不会留切边。 */
	.rbw-hand {
		position: absolute;
		inset: 0;
		z-index: 4;
		background: url('/static/yaojiang/meinv.png') left bottom / auto 100% no-repeat;
		clip-path: inset(75% 12.5% 12.5% 62.5%);
		pointer-events: none;
	}


	/* reel-frame-Cyz04t9m.webp 320×640，内窗口实测 229×458、四周边距左右 45 / 上下 91。
	   显示 210×438：只拉高不改宽（纵向多 4.3%，木柱与金边看不出来），
	   好让窗口里三格之间留出缝隙。
	   位置对着人物的托掌调：下手掌实测在 x 403~560rpx、y 506~579rpx（640 舞台内），
	   框左边压到 405rpx 才能让底座中段坐进掌心；框底 542rpx 落在掌心正中（手掌中心 542），
	   手指从底座下沿包出来 → 才是「端在手上」。放在 430rpx 时底座右半整片悬空，看着像扶了一下。
	   内部窗口全部用百分比，改这里的宽高整框等比缩放，不用再调窗口坐标。 */
	.rbw-reel {
		position: absolute;
		left: 405rpx;
		top: 104rpx;
		z-index: 3;
		width: 210rpx;
		height: 438rpx;
		/* 每格高 = 窗口高 313.44rpx / 3 行 */
		--rbw-cell: 104.48rpx;
	}

	.rbw-reel-window {
		position: absolute;
		left: 14.0625%;
		top: 14.21875%;
		width: 71.5625%;
		height: 71.5625%;
		z-index: 1;
		overflow: hidden;
		border-radius: 9rpx;
		/* 卷轴内腔底色：比透明更沉，金额才有「印刷」感 */
		background: radial-gradient(120% 80% at 50% 40%, #3a0f08 0%, #1b0703 100%);
	}

	/* 位移让 --rbw-idx 指定的那格停在窗口第二行（正中间）。
	   待摇奖时由 stepIdle 每 760ms 把 idx 加 1：每步 380ms 缓出，走完停一下再走下一格，
	   不是匀速长滚；走满一份（33 格）就无过渡瞬移回起点，两份内容一样，看不出跳。 */
	.rbw-reel-track {
		display: flex;
		flex-direction: column;
		transform: translate3d(0, calc((1 - var(--rbw-idx, 0)) * var(--rbw-cell)), 0);
		transition: transform 380ms cubic-bezier(0.22, 0.68, 0.32, 1);
		will-change: transform;
	}

	.rbw-reel-item {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 var(--rbw-cell);
		height: var(--rbw-cell);
		/* 上下各 8rpx → 相邻两张卡之间空 16rpx，露出内腔深色，一格一格分得开 */
		padding: 8rpx 4rpx;
		box-sizing: border-box;
	}

	/* 中间行的着重边框：钉在窗口第二行，不随内容滚动。
	   窗口占整框 14.0625%~85.625%、高 71.5625%，三等分后中间行 = top 38.07%、高 23.85%。
	   再用 4/8rpx 的 insets 把这些尺寸收回到「卡片本身」——格子里有 padding，
	   不收的话金边会浮在卡片外的缝里，看着像套了一个大一号的空框。 */
	.rbw-reel-focus {
		position: absolute;
		left: calc(14.0625% + 4rpx);
		top: calc(38.0729% + 8rpx);
		width: calc(71.5625% - 8rpx);
		height: calc(23.854% - 16rpx);
		z-index: 2;
		box-sizing: border-box;
		border-radius: 12rpx;
		box-shadow:
			inset 0 0 0 3rpx #50B1F6,
			0 0 14rpx 2rpx rgba(51, 164, 244, 0.8),
			inset 0 0 16rpx rgba(51, 164, 244, 0.3);
		pointer-events: none;
	}

	/* 奖励卡：奶白→蜜桃的浅色渐变，圆角 + 内高光，窗口里才有「印刷卡片」的实体感 */
	.rbw-reel-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2rpx;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		border-radius: 12rpx;
		background: linear-gradient(180deg, #E7FAFE 0%, #B8F2FD 44%, #88E9FC 100%);
		border: 1.5rpx solid rgba(255, 255, 255, 0.9);
		box-shadow:
			0 3rpx 6rpx rgba(0, 0, 0, 0.32),
			inset 0 -4rpx 0 rgba(85, 156, 207, 0.22);
	}

	/* 中奖格：金边 + 外发光，滚动过程中一眼能认出停在哪 */
	.rbw-reel-item.is-prize .rbw-reel-card {
		background: linear-gradient(180deg, #fffff8 0%, #C1F3FD 46%, #91EAFC 100%);
		border: 3rpx solid #33A4F4;
		box-shadow:
			0 0 0 2rpx rgba(81, 177, 246, 0.95),
			0 0 18rpx 4rpx rgba(72, 173, 245, 0.85),
			0 3rpx 6rpx rgba(0, 0, 0, 0.3),
			inset 0 -4rpx 0 rgba(85, 156, 207, 0.2);
	}

	/* 奖项图标：钞票 / 金币 逐行交替（yaojiang 下的方形小图），统一塞进固定盒子 aspectFit。
	   窗口一格只有 52px 高，图标再大就挤掉金额，46×42rpx 是「认得出 + 不挤压」的折中 */
	.rbw-reel-icon {
		width: 46rpx;
		height: 42rpx;
		filter: brightness(1.04) saturate(1.05) drop-shadow(0 2rpx 3rpx rgba(22, 43, 72, 0.38));
	}

	.rbw-reel-item.is-prize .rbw-reel-icon {
		width: 52rpx;
		height: 46rpx;
	}

	.rbw-reel-amount {
		color: #e8431c;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
		-webkit-text-stroke: 1.2rpx rgba(126, 32, 8, 0.55);
		paint-order: stroke fill;
		text-shadow: 0 1rpx 0 rgba(255, 255, 255, 0.7);
	}

	.rbw-reel-item.is-prize .rbw-reel-amount {
		color: #e0320f;
		font-size: 30rpx;
		-webkit-text-stroke: 1.2rpx rgba(110, 24, 4, 0.6);
		text-shadow:
			0 1rpx 0 rgba(255, 255, 255, 0.8),
			0 0 10rpx rgba(70, 172, 245, 0.6);
	}

	/* 框体压在最上层，只做视觉不做交互（窗口滚动由下层承担） */
	.rbw-reel-frame {
		position: absolute;
		inset: 0;
		z-index: 3;
		background: url('/static/yaojiang/reel-frame.webp') center / 100% 100% no-repeat;
		pointer-events: none;
	}

	/* 动作区宽同舞台：按钮整排铺满，不再右对齐挤在框下面 */
	.rbw-actions {
		position: relative;
		z-index: 1;
		display: flex;
		justify-content: center;
		align-items: center;
		width: 640rpx;
		margin-top: 14rpx;
		box-sizing: border-box;
	}

	/* 摇奖按钮：整排一条（单行不换行），宽度收到舞台的 78%，两侧留出空气感 */
	.rbw-go {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 500rpx;
		max-width: 100%;
		height: 82rpx;
		padding: 0 24rpx;
		border-radius: 14rpx;
		background: linear-gradient(180deg, #5AB5F6 0%, #36A5F4 46%, #1D9AF3 100%);
		border: 2rpx solid rgba(170, 239, 253, 0.95);
		box-shadow:
			0 8rpx 18rpx rgba(17, 117, 188, 0.45),
			inset 0 2rpx 0 rgba(255, 255, 255, 0.75),
			inset 0 -4rpx 0 rgba(15, 112, 181, 0.28);
		animation: rbwGoPulse 1.8s ease-in-out infinite;
	}

	.rbw-go.is-spinning {
		pointer-events: none;
		opacity: 0.72;
		animation: none;
	}

	.rbw-go-text {
		/* 单行到底：西语长文案也只压在一排里，靠字号自适应不折行 */
		white-space: nowrap;
		color: #E7FAFE;
		font-size: 32rpx;
		font-weight: 900;
		letter-spacing: 1rpx;
		line-height: 1;
		text-shadow:
			0 2rpx 0 rgba(9, 102, 169, 0.85),
			0 3rpx 6rpx rgba(24, 54, 96, 0.45);
	}

	/* 整排按钮不再缩放（缩放会顶出舞台宽度、边缘跟着抖），改成亮度呼吸 */
	@keyframes rbwGoPulse {
		0%, 100% { filter: brightness(1) saturate(1); }
		50% { filter: brightness(1.1) saturate(1.05); }
	}

	/* 中奖领取条：金琥珀渐变胶囊，与首页注册胶囊同风格 */
	.rbw-claim-bar {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: 640rpx;
		max-width: 100%;
		gap: 12rpx;
		padding: 14rpx 18rpx 14rpx 28rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, #A3EEFD 0%, #85DBEC 38%, #3F91CC 78%, #357DB1 100%);
		border: 1rpx solid rgba(201, 245, 254, 0.75);
		box-shadow:
			0 8rpx 20rpx rgba(63, 145, 204, 0.42),
			inset 0 1rpx 0 rgba(255, 255, 255, 0.5);
		animation: rbwClaimIn 300ms ease-out both;
	}

	@keyframes rbwClaimIn {
		from { transform: translateY(16rpx); opacity: 0; }
		to { transform: translateY(0); opacity: 1; }
	}

	.rbw-claim-win {
		/* min-width:0 让 flex 子项能收缩，否则西语长文案会把整条顶开 */
		flex: 1 1 auto;
		min-width: 0;
		font-size: 28rpx;
		font-weight: 900;
		color: #13243C;
		line-height: 1.25;
		white-space: normal;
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
		color: #BDF3FD;
		/* 去掉 nowrap："Registrarse y reclamar" 在窄按钮里按空格折成两行 */
		white-space: normal;
		text-align: center;
		line-height: 1.15;
	}
</style>
