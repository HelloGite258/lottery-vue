<!--
	赛车猜名次 —— 竖屏版(手机优先，PC 居中成手机宽度列)。

	【已接后端·服务器时钟驱动】流程:loadRound() 取当前期(GET /bet/racingCurrentRound)→ betting(可投)→ 封盘(locked,
	  Jugar 置灰、等待开奖)→ 开奖时刻起跑。封盘那一刻服务端 WS 推 RACE_LOCK 带名次(HTTP racingRoundScript 兜底),
	  封盘的 lockLeadSec 秒就是剧本到位的缓冲;开奖时刻(=下一期开售)准点起跑,边看比赛边投下一期;
	  evaluate()(250ms 状态机)按 serverNow()=Date.now()+clockOffset 分别推进投注侧(betting→locked→切期)与比赛侧(pending→preStart→racing→result);
	  buildRaceScript(ranking,periodNo) 用 mulberry32(periodNo) 确定性回放,终点顺序严格=服务端 ranking
	  ⇒ 多端同一动画且与结算一致;比赛帧 t=(serverNow-raceStart)/1000 ⇒ 中途/刷新自动快进。
	  结果由服务端 provably-fair 确定性种子定(见 game-base RaceFairDraw),前端只回放+校验(commit/seed)。
	  下注见 submitBet()(gameCode=RACE_PLANE,POS_名次)。

	动画走 CSS transform(bottom%) + requestAnimationFrame，不用 canvas —— uniapp 全端可用、
	低端安卓也顺，且不受 uniapp canvas 受限 API 影响。
-->
<template>
	<view class="racing-page">
		<!-- 固定头部:与 mobileBetStep2 共用 play-page-header(默认右侧就是「我的注单」入口);
		     内容区 .stage 用 padding-top 让出头部高度 -->
		<play-page-header :title="$t('racing.title')" :subtitle="headerSubtitle" @back="goBack" @records="goViewBets" />
		<view class="stage">
			<!-- 顶部状态条:期号用接口真数据;下注/等待阶段不显示右侧状态(赛道胶囊已有倒计时) -->
			<view class="topbar">
				<view class="round">{{ $t('racing.round', { no: periodNo || '—' }) }}</view>
				<!-- 右侧:历史开奖结果入口(状态/倒计时统一放赛道胶囊,这里不再放状态条) -->
				<view class="results-btn" @tap="openResults">
					<svg-icon name="history" :size="26" color="#0f7a43" />
					<text>{{ $t('racing.results') }}</text>
				</view>
			</view>

			<!-- 竖向赛道:车从底部往顶部终点冲。
			     未开赛(waiting/betting)收缩成矮条(只露飞机+倒计时胶囊),3-2-1 开始时高度过渡撑回全高 -->
			<view
				class="track"
				:class="[theme.trackClass, { compact: isTrackCompact, returning: trackReturning, fast: racePhase === 'racing' || racePhase === 'go' || racePhase === 'preStart' }]"
				:style="roadTilePx ? { '--road-tile': roadTilePx + 'px' } : {}"
			>
				<view v-if="theme.clouds" class="clouds">
						<image v-for="c in clouds" :key="c.id" class="cloud" :src="c.img" mode="widthFix"
							:style="{ left: c.left, width: c.width, opacity: c.opacity, animationDuration: c.dur, animationDelay: c.delay }"></image>
					</view>
					<!-- 紧凑态:赛道顶部唯一的状态胶囊,按阶段换内容(可投:距截止;封盘:等开跑),全程只看这一处 -->
					<view v-if="isTrackCompact" class="next-race-pill" :class="phase">
						<view class="pill-dot"></view>
						<text class="next-race-label">{{ pillLabel }}</text>
						<text v-if="pillClock" class="next-race-time">{{ pillClock }}</text>
					</view>
					<!-- 顶部:距终点公里数,≤200KM 变终点旗 META(紧凑态不显示) -->
					<view class="finish" v-if="nearFinish"></view>
					<view v-if="!isTrackCompact" class="track-top" :class="{ near: nearFinish }">
						<text class="top-label">{{ nearFinish ? 'META' : distanceKm + ' KM' }}</text>
					</view>
					<!-- 发车前 3-2-1-GO 倒计时遮罩 -->
					<view class="start-mask" :class="{ go: startCount === 'GO' }" v-if="startCount !== null">
						<text class="start-count" :key="startCount" :class="{ go: startCount === 'GO' }">{{ startCount }}</text>
					</view>
				<view class="lanes">
					<view class="lane" v-for="(car, i) in cars" :key="car.id">
						<text class="lane-num">{{ car.num }}</text>
						<text class="lane-name">{{ car.name }}</text>
						<view
							class="plane-wrap"
							:class="{ leader: leaderId === car.id }"
							:style="{ bottom: progress[i] * TRAVEL + '%', '--glow': car.color }"
						>
							<image v-if="car.flame" class="flame" :class="{ on: racePhase === 'racing' }" :style="{ filter: car.flameFilter }" :src="car.flame" mode="widthFix"></image>
							<image class="plane" :src="car.plane" mode="widthFix"></image>
							<!-- 编号已移到车道中央 lane-num -->
						</view>
					</view>
				</view>
			</view>

			<!-- 投注区:复用 mobileBetStep2 的卡片体系(editor-card/mode-info/amount-card/bottom-bar),无 MP -->
			<view class="editor-card">
				<!-- 玩法选择行(同 step2 mode-select-row;目前仅定位,其余玩法开放后接 ActionSheet) -->
				<view class="mode-select-row" @tap="openPlaySheet">
					<view class="mode-select-icon">
						<svg-icon name="game-mode" :size="40" color="var(--th-accent)" />
					</view>
					<view class="mode-select-text">
						<text class="mode-select-label">{{ $t('racing.modeTitle') }}</text>
						<text class="mode-select-hint">{{ $t('racing.modeHint') }}</text>
					</view>
					<view class="mode-select-action">
						<text>{{ $t('racing.change') }}</text>
						<view class="mode-select-arrow">
							<uni-icons type="right" size="14" color="var(--th-accent)"></uni-icons>
						</view>
					</view>
				</view>

				<!-- 玩法信息卡:标题 + 金标最高倍率 + 规则入口 + 描述 -->
				<view class="mode-info-card">
					<view class="mode-info-head">
						<view class="mode-info-title-wrap">
							<text class="mode-info-title">{{ activePlayMeta.title }}</text>
							<view class="mode-info-help" @tap="openRules">
								<uni-icons type="help" size="22" color="var(--th-accent)"></uni-icons>
							</view>
						</view>
						<view v-if="activePlayMeta.odds" class="mode-info-rate">
							<svg-icon name="coins" :size="26" color="var(--th-gold-deep)" class="mode-info-rate-icon" />
							<text>Máx. x{{ activePlayMeta.odds }}</text>
						</view>
					</view>
					<text class="mode-info-description">{{ activePlayMeta.desc }}</text>
				</view>

				<!-- 选择区:名次 × 飞机 多选矩阵 -->
				<view class="number-panel">
					<view class="number-panel-title-row">
						<view class="position-title-wrap">
							<uni-icons type="info" size="20" color="var(--th-accent)"></uni-icons>
							<text class="editor-title">{{ activePlayMeta.hint }}</text>
						</view>
						<view class="panel-tools">
							<view class="clear-number-btn" @tap="resetPicks">
								<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
								<text>{{ $t('racing.clear') }}</text>
							</view>
							<view class="random-fill-btn" @tap="randomPick">
								<view :class="['random-fill-icon', { spinning: randomSpinning }]">
									<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
								</view>
								<text>{{ $t('racing.random') }}</text>
							</view>
						</view>
					</view>
					<view v-if="activePlayKey === 'POSITION'" class="pos-grid">
						<view class="pos-row" v-for="rank in 5" :key="'pr' + rank">
							<text class="pos-label">{{ rank }}.º lugar</text>
							<view class="pos-cars">
								<view
									v-for="car in cars"
									:key="'pc' + rank + '-' + car.id"
									:class="['pos-car', { sel: isPicked(rank, car.id) }]"
									@tap="togglePick(rank, car.id)"
								>
									<view v-if="isPicked(rank, car.id)" class="pos-car-check">
										<uni-icons type="checkmarkempty" size="11" color="#ffffff"></uni-icons>
									</view>
									<view class="pos-car-dot" :style="{ background: car.color }"></view>
									<text>{{ car.num }}</text>
								</view>
							</view>
						</view>
					</view>
					<!-- 对决 1v1:两行各选一台,上排=押它名次更靠前(A),下排=另一台(B);同一台不能两边都选 -->
					<view v-else-if="activePlayKey === 'DRAGON_TIGER'" class="pos-grid duel-grid">
						<view class="pos-row">
							<text class="pos-label duel-label">{{ $t('racing.arrivesFirst') }}</text>
							<view class="pos-cars">
								<view
									v-for="car in cars"
									:key="'da' + car.id"
									:class="['pos-car', { sel: duel.a === car.id, dim: duel.b === car.id }]"
									@tap="pickDuel('a', car.id)"
								>
									<view v-if="duel.a === car.id" class="pos-car-check">
										<uni-icons type="checkmarkempty" size="11" color="#ffffff"></uni-icons>
									</view>
									<view class="pos-car-dot" :style="{ background: car.color }"></view>
									<text>{{ car.num }}</text>
								</view>
							</view>
						</view>
						<view class="duel-vs"><svg-icon name="vs-badge" :size="48" /></view>
						<view class="pos-row">
							<text class="pos-label duel-label">{{ $t('racing.arrivesAfter') }}</text>
							<view class="pos-cars">
								<view
									v-for="car in cars"
									:key="'db' + car.id"
									:class="['pos-car', { sel: duel.b === car.id, dim: duel.a === car.id }]"
									@tap="pickDuel('b', car.id)"
								>
									<view v-if="duel.b === car.id" class="pos-car-check">
										<uni-icons type="checkmarkempty" size="11" color="#ffffff"></uni-icons>
									</view>
									<view class="pos-car-dot" :style="{ background: car.color }"></view>
									<text>{{ car.num }}</text>
								</view>
							</view>
						</view>
						<!-- 选齐 A/B 后的押注摘要卡:一句话确认押的是谁先到 -->
						<view v-if="duelSummary" class="duel-summary">
							<uni-icons type="checkbox" size="22" color="#0f7a43"></uni-icons>
							<view class="duel-summary-text">
								<text>{{ duelSummary.aName }}</text>
								<text class="duel-ball" :style="{ background: duelSummary.aColor }">{{ duelSummary.aNum }}</text>
								<text>{{ $t('racing.duelSummaryMid') }}</text>
								<text>{{ duelSummary.bName }}</text>
								<text class="duel-ball" :style="{ background: duelSummary.bColor }">{{ duelSummary.bNum }}</text>
							</view>
						</view>
					</view>
					<!-- 前二/前三:按名次多选,名次间不同车的笛卡尔积自动展开为多注直选 -->
					<view v-else-if="isTopPlay" class="pos-grid">
						<view class="pos-row" v-for="rank in topRows" :key="'tr' + rank">
							<text class="pos-label">{{ rank }}.º lugar</text>
							<view class="pos-cars">
								<view
									v-for="car in cars"
									:key="'tc' + rank + '-' + car.id"
									:class="['pos-car', { sel: isTopPicked(rank, car.id) }]"
									@tap="toggleTopPick(rank, car.id)"
								>
									<view v-if="isTopPicked(rank, car.id)" class="pos-car-check">
										<uni-icons type="checkmarkempty" size="11" color="#ffffff"></uni-icons>
									</view>
									<view class="pos-car-dot" :style="{ background: car.color }"></view>
									<text>{{ car.num }}</text>
								</view>
							</view>
						</view>
					</view>
					<!-- 组合卡(step2 同款):前二/前三有组合时显示;折叠预览前 3 组 + "+N más",展开列出全部 -->
					<view v-if="isTopPlay && topCombos.length" class="combo-section">
						<view class="combo-header" @tap="comboExpanded = !comboExpanded">
							<view class="combo-header-left">
								<uni-icons custom-prefix="iconfont" type="icon-pailie" size="16" color="var(--th-accent)"></uni-icons>
								<text class="combo-title">{{ $t('bet.mobileStep.combinations') }}</text>
								<view class="combo-count"><text>{{ topCombos.length }}</text></view>
							</view>
							<uni-icons :type="comboExpanded ? 'top' : 'bottom'" size="18" color="var(--th-accent)"></uni-icons>
						</view>
						<view v-if="!comboExpanded && comboPreview.shown.length" class="combo-preview" @tap="comboExpanded = true">
							<view v-for="(perm, permIndex) in comboPreview.shown" :key="'combo-prev-' + permIndex" class="combo-perm-chip combo-preview-chip">
								<text>{{ perm }}</text>
							</view>
							<text v-if="comboPreview.rest > 0" class="combo-preview-more">{{ $t('bet.mobileStep2.comboMore', { count: comboPreview.rest }) }}</text>
						</view>
						<view v-if="comboExpanded" class="combo-body">
							<scroll-view scroll-y class="combo-perm-scroll">
								<view class="combo-perm-grid">
									<view v-for="(perm, permIndex) in comboChips" :key="'combo-perm-' + permIndex" class="combo-perm-chip">
										<text>{{ perm }}</text>
									</view>
								</view>
							</scroll-view>
						</view>
					</view>
				</view>
			</view>

			<!-- 金额卡(step2 amount-card,无 MP):步进 + 注数/赔率/可赢三列 -->
			<view class="amount-card">
				<view class="amount-control">
					<text class="amount-label">{{ $t('racing.amountPerBet') }}</text>
					<view class="stepper">
						<view :class="['stepper-btn', { disabled: !canDecreaseAmount }]" @tap="stepAmount(-1)"><text>−</text></view>
						<input
							class="stepper-value stepper-input"
							type="number"
							inputmode="numeric"
							:value="String(betAmount)"
							@input="onAmountInput"
						/>
						<view class="stepper-btn" @tap="stepAmount(1)"><text>+</text></view>
					</view>
				</view>
				<view class="prize-preview">
					<view class="prize-column">
						<text>{{ $t(totalCount === 1 ? 'racing.betsTimes' : 'racing.betsTimesPlural', { count: totalCount, amount: betAmount }) }}</text>
						<strong>${{ totalAmountText }}</strong>
					</view>
					<text class="math-sign">·</text>
					<view class="prize-column">
						<text>{{ $t('racing.odds') }}</text>
						<strong>{{ posOdds ? 'x' + posOdds : '-' }}</strong>
					</view>
					<text class="math-sign">=</text>
					<view class="prize-column prize-total">
						<text>{{ $t('racing.winUpTo') }}</text>
						<strong>${{ maxWinText }}</strong>
					</view>
				</view>

				<!-- 追号:选 N 期,提交后每开新期自动按本次选号/金额续投(仅页面保持打开期间有效) -->
				<view v-if="!chase" class="chase-line">
					<text class="chase-label">{{ $t('racing.chaseLabel') }}</text>
					<view class="chase-chips">
						<view :class="['chase-chip', { sel: chaseRounds === 0 }]" @tap="chaseRounds = 0">{{ $t('racing.chaseNo') }}</view>
						<view
							v-for="n in chaseOptions"
							:key="'ch' + n"
							:class="['chase-chip', { sel: chaseRounds === n }]"
							@tap="chaseRounds = n"
						>{{ n }}</view>
					</view>
				</view>
				<view v-else class="chase-line chase-active">
					<text class="chase-status">{{ $t('racing.chaseStatus', { n: chase.remaining }) }}</text>
					<view class="chase-cancel" @tap="cancelChase">{{ $t('racing.cancel') }}</view>
				</view>
			</view>

		</view>

		<!-- 底部投注栏(step2 同款 bottom-bar:Saldo / Importe / Jugar),常驻;非下注窗口 Jugar 置灰 -->
		<view class="bottom-bar">
			<view class="bottom-main-row">
				<view class="bottom-stat">
					<text class="bottom-num">{{ balanceText }}</text>
					<text class="bottom-label">{{ $t('racing.balance') }}</text>
				</view>
				<view class="bottom-stat dark">
					<text class="bottom-num white">{{ totalAmountText }}</text>
					<text class="bottom-label">{{ $t('racing.amount') }}</text>
				</view>
				<view :class="['play-btn', { disabled: !canSubmit }]" @tap="submitBet">
					<text>{{ submitting ? '...' : (phase === 'locked' ? $t('racing.closed') : $t('racing.play')) }}</text>
				</view>
			</view>
		</view>

		<!-- 玩法选择抽屉(同 mobileBetStep2 的 mode-sheet:玩法名 + 介绍 + 单选圈;不做 Básico/Plus 切换) -->
		<view v-if="playSheetOpen" :class="['sheet-mask', { 'is-closing': playSheetClosing }]" @tap="closePlaySheet">
			<view class="mode-sheet" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="mode-sheet-close" @tap.stop="closePlaySheet">
					<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
				</view>
				<view class="sheet-title-row">
					<view></view>
					<text class="sheet-title">{{ $t('racing.modesTitle') }}</text>
					<!-- 规则入口:标题右侧小链接,点开规则弹窗(叠在玩法抽屉之上) -->
					<view class="sheet-rules-link" @tap.stop="openRules">
						<uni-icons type="help" size="16" color="var(--th-accent)"></uni-icons>
						<text>{{ $t('racing.rulesEntry') }}</text>
					</view>
				</view>
				<scroll-view scroll-y class="mode-list">
					<view
						v-for="entry in playSheetEntries"
						:key="'ps' + entry.key"
						:class="['mode-option', { disabled: entry.disabled }]"
						@tap="selectPlay(entry)"
					>
						<view class="mode-text">
							<view class="mode-title-row">
								<text class="mode-title">{{ entry.label }}</text>
								<view v-if="entry.recommended" class="mode-reco-tag">
									<svg-icon name="thumb-up" :size="26" color="#fff" class="mode-reco-icon" />
									<text class="mode-reco-text">{{ $t('racing.recommended') }}</text>
								</view>
								<text v-if="entry.disabled" class="mode-soon">{{ $t('racing.comingSoon') }}</text>
							</view>
							<text v-if="entry.desc" class="mode-desc">{{ entry.desc }}</text>
						</view>
						<view :class="['mode-radio', { active: activePlayKey === entry.key }]">
							<uni-icons v-if="activePlayKey === entry.key" type="checkmarkempty" size="16" color="#ffffff"></uni-icons>
						</view>
					</view>
					<view style="height: calc(env(safe-area-inset-bottom) + 20rpx)"></view>
				</scroll-view>
			</view>
		</view>

		<!-- 规则弹窗(复用 mode-sheet 抽屉骨架;z-index 高于玩法抽屉,可从抽屉内叠开):
		     ① 怎么玩(4 玩法 + 车色球示例) ② 赔率(与 betConfigGroups 同源) ③ 期次与封盘 ④ 公平性 -->
		<view v-if="rulesOpen" :class="['sheet-mask', 'rules-mask', { 'is-closing': rulesClosing }]" @tap="closeRules">
			<view class="mode-sheet" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="mode-sheet-close" @tap.stop="closeRules">
					<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
				</view>
				<view class="sheet-title-row">
					<view></view>
					<text class="sheet-title">{{ $t('racing.rulesTitle') }}</text>
					<view></view>
				</view>
				<scroll-view scroll-y class="rules-list">
					<!-- ① 怎么玩:每个玩法一段说明 + 用当前皮肤车色球拼的示例句 -->
					<view class="rules-section">
						<text class="rules-section-title">{{ $t('racing.rulesHowTitle') }}</text>
						<view v-for="p in rulesPlays" :key="'rp' + p.key" class="rules-play">
							<view class="rules-play-head">
								<text class="rules-play-title">{{ p.title }}</text>
								<text v-if="p.odds" class="rules-play-odds">x{{ p.odds }}</text>
							</view>
							<text class="rules-play-desc">{{ p.desc }}</text>
							<view v-if="p.example.length" class="rules-example">
								<template v-for="(part, pi) in p.example">
									<text v-if="part.type === 'car'" :key="'re' + p.key + pi" class="duel-ball rules-ball" :style="{ background: part.car.color }">{{ part.car.num }}</text>
									<text v-else :key="'re' + p.key + pi" class="rules-example-text">{{ part.text }}</text>
								</template>
							</view>
						</view>
					</view>
					<!-- ② 赔率:直接读 betConfigGroups,与下注面板同源永远一致 -->
					<view class="rules-section">
						<text class="rules-section-title">{{ $t('racing.rulesOddsTitle') }}</text>
						<view class="rules-odds-table">
							<view v-for="p in rulesPlays" :key="'ro' + p.key" class="rules-odds-row">
								<text class="rules-odds-name">{{ p.title }}</text>
								<text class="rules-odds-value">{{ p.odds ? 'x' + p.odds : '—' }}</text>
							</view>
						</view>
						<text class="rules-note">{{ $t('racing.rulesOddsNote') }}</text>
					</view>
					<!-- ③ 期次与封盘:间隔/封盘提前量用接口真数据(intervalSec、drawMs-saleEndMs) -->
					<view class="rules-section">
						<text class="rules-section-title">{{ $t('racing.rulesTimingTitle') }}</text>
						<view v-for="(line, li) in rulesTimingLines" :key="'rl' + li" class="rules-bullet">
							<view class="rules-bullet-dot"></view>
							<text class="rules-bullet-text">{{ line }}</text>
						</view>
					</view>
					<!-- ④ 公平性:commit 先于开售、seed 事后公布可验证(验证页以后再接) -->
					<view class="rules-section">
						<text class="rules-section-title">{{ $t('racing.rulesFairTitle') }}</text>
						<view class="rules-bullet">
							<view class="rules-bullet-dot"></view>
							<text class="rules-bullet-text">{{ $t('racing.rulesFair1') }}</text>
						</view>
						<view class="rules-bullet">
							<view class="rules-bullet-dot"></view>
							<text class="rules-bullet-text">{{ $t('racing.rulesFair2') }}</text>
						</view>
					</view>
					<view style="height: calc(env(safe-area-inset-bottom) + 24rpx)"></view>
				</scroll-view>
			</view>
		</view>

		<!-- Resultados:最近开奖结果弹层(期号 / 名次顺序 / 时间),点遮罩或 X 关闭 -->
		<view class="overlay results-overlay" :class="{ show: resultsShown }" v-if="resultsOpen" @tap="closeResults">
			<view class="results-sheet" @tap.stop>
				<view class="results-head">
					<text class="results-title">{{ $t('racing.resultsRecent') }}</text>
					<view class="results-close" @tap="closeResults">
						<uni-icons type="closeempty" size="20" color="#1f3d2b"></uni-icons>
					</view>
				</view>
				<!-- 名次 tab(同结果页 Tendencia 的布局):Orden=完整到达顺序列表;1.º~5.º=该名次的车号走势表 -->
				<view class="rt-tabs">
					<view :class="['rt-tab', { active: trendPos === 'order' }]" @tap="trendPos = 'order'">{{ $t('racing.tabAll') }}</view>
					<view v-for="p in 5" :key="'rtp' + p" :class="['rt-tab', { active: trendPos === p }]" @tap="trendPos = p">{{ $t('racing.nth', { n: p }) }}</view>
					<text class="rt-count">{{ $t('racing.roundsCount', { n: resultsList.length }) }}</text>
				</view>

				<!-- Orden:到达顺序列表(期号 / 5 个名次色标 / 时间)+ 底部"各车在各名次的到达次数"分布 -->
				<view v-if="trendPos === 'order'" class="rt-zone">
					<!-- 表头:期次 + 5 个名次;列宽与底部统计完全一致,每行的号码球正好落在对应名次列上 -->
					<view class="rt-head">
						<text class="rt-issue">{{ $t('racing.colRound') }}</text>
						<view v-for="p in 5" :key="'oh' + p" class="rt-cell head">
							<text class="rt-pos-label">{{ $t('racing.nth', { n: p }) }}</text>
						</view>
					</view>
					<scroll-view scroll-y class="results-list" lower-threshold="120" @scrolltolower="loadResultsPage">
						<view v-if="resultsLoading && !resultsList.length" class="results-empty">{{ $t('racing.loading') }}</view>
						<view v-else-if="!resultsList.length" class="results-empty">{{ $t('racing.noResults') }}</view>
						<view v-for="(row, ri) in resultsList" :key="row.periodNo" :class="['rt-row', 'order', { latest: ri === 0 }]">
							<view class="rt-issue col">
								<text class="rt-period">#{{ row.periodNo }}</text>
								<text class="rt-time">{{ row.timeText }}</text>
							</view>
							<view v-for="(id, i) in row.ranking" :key="row.periodNo + '-' + i" class="rt-cell">
								<text :class="['results-chip', { first: i === 0 }]" :style="{ background: carColor(id) }">{{ carNum(id) }}</text>
							</view>
						</view>
						<!-- 分页页脚:加载中 / 到底了(有数据时才显示) -->
						<view v-if="resultsList.length" class="results-foot">
							<text v-if="resultsLoading">{{ $t('racing.loading') }}</text>
							<text v-else-if="resultsHasMore" @tap="loadResultsPage">{{ $t('racing.more') }}</text>
							<text v-else>{{ $t('racing.noMore') }}</text>
						</view>
					</scroll-view>
					<!-- 名次分布(与上表同列):行=车,列=名次,值=到达次数;每个名次列里最多的那台标绿 -->
					<view class="rt-foot">
						<view class="rt-foot-row head">
							<text class="rt-issue foot">{{ $t('racing.colArrivals') }}</text>
							<view v-for="p in 5" :key="'osh' + p" class="rt-cell foot">
								<text class="rt-pos-label">{{ $t('racing.nth', { n: p }) }}</text>
							</view>
						</view>
						<view v-for="stat in orderStats" :key="stat.key" class="rt-foot-row">
							<view class="rt-issue foot">
								<text class="rt-head-chip small" :style="{ background: stat.color }">{{ stat.num }}</text>
								<text class="rt-car-name">{{ carName(stat.id) }}</text>
							</view>
							<text
								v-for="cell in stat.cells"
								:key="stat.key + '-' + cell.pos"
								:class="['rt-cell', 'foot', { top: cell.top }]"
							>{{ cell.value }}</text>
						</view>
					</view>
				</view>

				<!-- 走势表:列=车号,行=期次(新在上)。命中格=车色圆点并连线到下一行命中格;其余格=该车在此名次的遗漏期数(临界红);
				     底部统计 Veces / Ausencia actual / Max. ausencia / Prom. ausencia -->
				<view v-else class="rt-zone">
					<scroll-view scroll-y class="rt-y" lower-threshold="120" @scrolltolower="loadResultsPage">
						<view class="rt-table">
							<view class="rt-head">
								<text class="rt-issue">{{ $t('racing.colRound') }}</text>
								<view v-for="c in cars" :key="'rth' + c.id" class="rt-cell head">
									<text class="rt-head-chip" :style="{ background: c.color }">{{ c.num }}</text>
								</view>
							</view>
							<view v-if="resultsLoading && !resultsList.length" class="results-empty">{{ $t('racing.loading') }}</view>
							<view v-else-if="!resultsList.length" class="results-empty">{{ $t('racing.noResults') }}</view>
							<view v-for="row in trendRows" :key="row.periodNo" :class="['rt-row', { latest: row.isLatest }]">
								<text class="rt-issue">#{{ row.periodNo }}</text>
								<view
									v-for="cell in row.cells"
									:key="row.periodNo + '-' + cell.id"
									:class="['rt-cell', { hit: cell.hit, critical: cell.critical }]"
								>
									<template v-if="cell.hit">
										<view class="rt-point" :style="{ background: cell.color }">{{ cell.num }}</view>
										<view v-if="cell.lineStyle" class="rt-line" :style="cell.lineStyle"></view>
									</template>
									<text v-else class="rt-miss">{{ cell.missing }}</text>
								</view>
							</view>
							<view v-if="resultsList.length" class="results-foot">
								<text v-if="resultsLoading">{{ $t('racing.loading') }}</text>
								<text v-else-if="resultsHasMore" @tap="loadResultsPage">{{ $t('racing.more') }}</text>
								<text v-else>{{ $t('racing.noMore') }}</text>
							</view>
						</view>
					</scroll-view>
					<view class="rt-foot">
						<view v-for="stat in trendStats" :key="stat.key" class="rt-foot-row">
							<text class="rt-issue foot">{{ stat.label }}</text>
							<text
								v-for="cell in stat.cells"
								:key="stat.key + '-' + cell.id"
								:class="['rt-cell', 'foot', { critical: cell.critical }]"
							>{{ cell.value }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 结算浮层:前三名领奖台(用飞机图,不用奖牌)+ 4/5名压缩行 + 下一轮倒计时 -->
		<view class="overlay" v-if="racePhase === 'result' && !resultDismissed">
			<view class="result-card">
				<view class="rf-chip">{{ $t('racing.resultChip') }}</view>
				<text class="rf-title">{{ $t('racing.resultTitle') }}</text>
				<text class="rf-sub">{{ $t('racing.round', { no: result.periodNo || periodNo }) }}</text>
				<view class="rf-divider">
					<view class="rf-divider-line"></view>
					<text>{{ $t('racing.arrivalOrder') }}</text>
					<view class="rf-divider-line"></view>
				</view>
				<view class="podium">
					<view
						v-for="(carId, idx) in podiumIds"
						:key="'pd' + carId"
						:class="['podium-card', 'p' + (idx + 1), { hit: isResultHit(idx + 1, carId) }]"
					>
						<text class="podium-rank">{{ idx + 1 }}.º</text>
						<image class="podium-plane" :src="planeImg(carId)" mode="aspectFit"></image>
						<text class="podium-chip" :style="{ background: carColor(carId) }">{{ carNum(carId) }}</text>
						<text class="podium-name">{{ carName(carId) }}</text>
					</view>
				</view>
				<view class="minor-row">
					<view
						v-for="(carId, i) in minorIds"
						:key="'mn' + carId"
						:class="['minor-item', { hit: isResultHit(i + 4, carId) }]"
					>
						<text class="minor-rank">{{ i + 4 }}.º</text>
						<text class="minor-chip" :style="{ background: carColor(carId) }">{{ carNum(carId) }}</text>
						<text class="minor-name">{{ carName(carId) }}</text>
					</view>
				</view>
				<!-- 前二/前三结果(有押时显示):组合数 + 是否命中 -->
				<view v-if="result.tops && result.tops.length" class="duel-results">
					<view v-for="(t, i) in result.tops" :key="'tr' + i" :class="['duel-result', { hit: t.hit }]">
						<text class="duel-result-vs">{{ $t('racing.topComb', { n: t.play === 'TOP3' ? 3 : 2, count: t.count }) }}</text>
						<text class="duel-result-tag">{{ t.hit ? $t('racing.hit') : $t('racing.miss') }}</text>
					</view>
				</view>
				<!-- 对决结果(有押对决时显示) -->
				<view v-if="result.duels && result.duels.length" class="duel-results">
					<view v-for="(d, i) in result.duels" :key="'dr' + i" :class="['duel-result', { hit: d.hit }]">
						<text class="minor-chip" :style="{ background: carColor(d.a) }">{{ carNum(d.a) }}</text>
						<text class="duel-result-vs">vs</text>
						<text class="minor-chip" :style="{ background: carColor(d.b) }">{{ carNum(d.b) }}</text>
						<text class="duel-result-tag">{{ d.hit ? $t('racing.hit') : $t('racing.miss') }}</text>
					</view>
				</view>
				<view class="rf-dashed"></view>
				<view class="rf-next">
					<uni-icons type="clock" size="15" color="rgba(90, 110, 100, 0.9)"></uni-icons>
					<text>{{ nextRoundText }}</text>
				</view>
				<view class="rf-btn" @tap="dismissResult">{{ $t('racing.done') }}</view>
			</view>
		</view>
	</view>
</template>

<script>
import PlayPageHeader from '@/components/play-page-header/play-page-header.vue'
import { navigateToWithProgress } from '@/utils/route-progress.js'
import { openRecharge } from '@/utils/recharge-sheet.js'
import { openLoginPage } from '@/utils/auth-navigation.js'
import { saveAppActiveTab } from '@/utils/tab-navigation.js'
import { getRacingCurrentRound, getRacingRoundScript, placeRacingBet } from '@/api/racing.js'
import { queryGameBetConfig, queryDrawScheduleResults } from '@/api/draw-schedule.js'
import { refreshBalanceNow } from '@/utils/balance-refresher.js'
import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
import { wsClient } from '@/utils/ws-client.js'
import { raceCars } from '@/utils/race-cars.js'
import { refreshDrawNoticePoller } from '@/utils/draw-notice-poller.js'

// 赛道行程百分比：车从 bottom:0 冲到 bottom:TRAVEL%（留出车高 + 终点带）
const TRAVEL = 82

// 5 架飞机:统一用红焰底图(flame_red3,红焰那套质感最好且有 5 档),
// 每架用 CSS filter 染成对应色。将来可按飞行强度切 flame_red1~5 做尾焰长短。
const RED_FLAME = '/static/game/plane/flame_red3.webp'
// 载具 id/编号/昵称/颜色的唯一真源在 utils/race-cars.js(注单页、开奖弹窗也从那取);这里只叠加各皮肤的图与尾焰滤镜
//   赛车:蓝 Mirage / 绿 Crosshairs / 紫 Shockwave / 红 Sideswipe / 黄 Bumblebee
//   飞机:蓝 Rayo(闪电) / 绿 Veneno(毒液) / 紫 Sombra(暗影) / 红 Fuego(火焰) / 橙 Solar(太阳)
const PLANE_SKINS = [
	{ plane: '/static/game/plane/plane_blue.webp',   flameFilter: 'hue-rotate(205deg) saturate(1.25)' },
	{ plane: '/static/game/plane/plane_green.webp',  flameFilter: 'hue-rotate(120deg) saturate(1.15)' },
	{ plane: '/static/game/plane/plane_purple.webp', flameFilter: 'hue-rotate(265deg) saturate(1.1)' },
	{ plane: '/static/game/plane/plane_red.webp',    flameFilter: 'none' },
	// 5号机身是白金色(标识色在 race-cars 里定为橘色:白色在浅底圆点/结果芯片上看不清)
	{ plane: '/static/game/plane/plane_white.webp',  flameFilter: 'grayscale(0.85) brightness(1.4)' }
]
const PLANE_DEFS = raceCars('RACE_PLANE').map((c, i) => ({ ...c, ...PLANE_SKINS[i], flame: RED_FLAME }))

// 5 台赛车(top-view 车头朝上,与飞机同构图);尾焰复用飞机的红焰底图,按车色染色
const CAR_SKINS = [
	{ plane: '/static/game/car/car_blue.webp',   flameFilter: 'hue-rotate(205deg) saturate(1.25)' },
	{ plane: '/static/game/car/car_green.webp',  flameFilter: 'hue-rotate(120deg) saturate(1.15)' },
	{ plane: '/static/game/car/car_purple.webp', flameFilter: 'hue-rotate(265deg) saturate(1.1)' },
	{ plane: '/static/game/car/car_red.webp',    flameFilter: 'none' },
	{ plane: '/static/game/car/car_yellow.webp', flameFilter: 'hue-rotate(42deg) saturate(1.3) brightness(1.1)' }
]
const CAR_DEFS = raceCars('RACE_CAR').map((c, i) => ({ ...c, ...CAR_SKINS[i], flame: RED_FLAME }))

const CLOUD_IMAGES = [
	'/static/game/plane/cloud/c1.webp',
	'/static/game/plane/cloud/c2.webp',
	'/static/game/plane/cloud/c3.webp',
	'/static/game/plane/cloud/c4.webp',
	'/static/game/plane/cloud/c5.webp',
	'/static/game/plane/cloud/c6.webp'
]

/**
 * 皮肤注册表:同一页面按 ?game= 切换(默认 plane)。
 * 加新皮肤 = 加一个条目(produk_code + 载具素材 + 赛道样式 + 文案量词),页面逻辑零改动。
 */
const THEMES = {
	plane: {
		produkCode: 'RACE_PLANE',
		unitKey: 'Plane',         // 载具量词 i18n 后缀:racing.unitPlane / unitPlaneLower / unitPlanePlural
		trackClass: 'sky',        // 赛道底:天空
		clouds: true,             // 云朵下飘装饰
		cars: PLANE_DEFS,
		preload: [
			'/static/game/plane/sky_bg.webp',
			...PLANE_DEFS.map((c) => c.plane),
			'/static/game/plane/flame_red1.webp',
			'/static/game/plane/flame_red2.webp',
			'/static/game/plane/flame_red3.webp',
			'/static/game/plane/flame_red4.webp',
			'/static/game/plane/flame_red5.webp',
			...CLOUD_IMAGES
		]
	},
	car: {
		produkCode: 'RACE_CAR',
		unitKey: 'Car',           // racing.unitCar / unitCarLower / unitCarPlural
		trackClass: 'road',       // 赛道底:car_bg.webp 可平铺路面图,跑步机式向下无限滚动(见 .track.road::before)
		clouds: false,
		cars: CAR_DEFS,
		preload: ['/static/game/car/car_bg.webp', ...CAR_DEFS.map((c) => c.plane), RED_FLAME]
	}
}

// 开跑前大屏 3-2-1 的时长(ms):开奖时刻前 3 秒赛道撑开、倒数、提示音
const RACE_PRE_COUNT_MS = 3000
// 结果卡固定停留 3s 后自动收起(Listo 可提前);收起那一刻才触发自动追注(下一期此时已开放投注)
const RESULT_HOLD_MS = 3000
// 剧本 HTTP 兜底的退避间隔(ms)
const SCRIPT_RETRY_MS = 2000
// WS 在线时,封盘后先等 RACE_LOCK 推送这么久再 HTTP 兜底(封盘缓冲 ≥6s,等一会儿不影响起跑)
const WS_LOCK_GRACE_MS = 1500
// Resultados 历史弹层每页条数(1 分钟一期一天上千条,必须分页;滚到底续拉)
const RESULTS_PAGE_SIZE = 50
// Resultados 弹层展开/收起过渡时长(ms),须与 CSS .results-overlay/.results-sheet 的 transition 一致
const RESULTS_ANIM_MS = 320
// 走势表几何(rpx,须与 CSS 的 .rt-cell 宽 / .rt-row 高一致):连线按格中心到下一行格中心算长度与角度
const TREND_CELL_W = 100
const TREND_ROW_H = 64
// 状态机轮询间隔(ms):按服务器时钟判断当前该处于 betting/countdown/racing/result
const STATE_TICK_MS = 250
// 无可投注期次时的重试间隔(ms)
const RETRY_MS = 4000

// 随机生成几朵云,CSS 无限下飘,营造"赛道在动"的无限循环感;放在飞机下层,不遮挡飞机
function buildClouds() {
	const list = []
	for (let i = 0; i < 6; i++) {
		list.push({
			id: i,
			img: '/static/game/plane/cloud/c' + (i + 1) + '.webp',
			left: (6 + Math.random() * 88).toFixed(1) + '%',
			width: (46 + Math.random() * 58).toFixed(0) + 'px',
			opacity: (0.4 + Math.random() * 0.35).toFixed(2),
			dur: (7 + Math.random() * 7).toFixed(1) + 's',
			delay: '-' + (Math.random() * 14).toFixed(1) + 's'
		})
	}
	return list
}

// 赛车路面图 car_bg.webp 的高宽比(720×1280,上下可拼接):一张的渲染高度 = 赛道宽 × 该比值,作为滚动一周期的位移
const ROAD_BG_RATIO = 1920 / 1080

export default {
	components: { PlayPageHeader },
	data() {
		return {
			TRAVEL,
			phase: 'waiting', // 投注侧:waiting(无期次) | betting(可投) | locked(已封盘,等开奖)
			racePhase: 'idle', // 比赛侧:idle | pending(封盘等开跑) | preStart(开跑前3s) | go(到点缺剧本) | racing | result
			countdown: 0,      // 距投注截止(saleEnd)秒数
			lockCountdown: 0,  // 封盘后距开奖(起跑)秒数
			theme: THEMES.plane,          // 当前皮肤(onLoad 按 ?game= 解析)
			produkCode: THEMES.plane.produkCode,
			cars: THEMES.plane.cars.map((c) => ({ ...c })),
			progress: [0, 0, 0, 0, 0],
			leaderId: null,
			result: null,
			startCount: null,
			distanceKm: 1000,
			clouds: buildClouds(),
			roadTilePx: 0,         // 赛车路面图一张平铺的渲染高度(px),滚动一周期的位移;0=未测量
			intervalSec: 0,        // 期次间隔(秒,racingCurrentRound 带回),头部副标题据此显示"Cada N min"
			upcomingRounds: [],    // WS 推来的未来期次队列(按封盘时间升序);到点直接切下一期,不再请求 racingCurrentRound
			betAmount: 1,          // 每注金额(步进器)
			activePlayKey: 'POSITION', // 当前玩法 tab
			posPicks: { 1: [], 2: [], 3: [], 4: [], 5: [] },   // 定位多选:名次 → 已选飞机 id 列表
			duel: { a: null, b: null },    // 对决 1v1:a=押名次更靠前的那台,b=另一台
			placedDuels: [],               // 本局已提交的对决 [{a,b}](结算浮层判中用)
			topPicks: { 1: [], 2: [], 3: [] }, // 前二/前三:名次 → 已选车 id 列表(多选,自动展开为直选组合)
			comboExpanded: false,          // 组合卡展开(折叠时预览前几组 + "+N más")
			placedTops: [],                // 本局已提交的前二/前三 [{play:'TOP2'|'TOP3', combos:[[a,b(,c)],...]}]
			randomSpinning: false, // 机选图标旋转动效
			trackReturning: false, // 归位编排中:飞机先滑回起点,再允许赛道收起
			// 追号:提交时若选了 N 期,记下选号/金额,每开新期自动续投(仅页面存活期间;关页即停)
			chaseOptions: [5, 10, 20, 30, 50],
			chaseRounds: 0,        // 计划追的期数(0=不追,含首期)
			chase: null,           // 进行中 { picks, betAmount, remaining, lastPeriod }
			resultDismissed: false, // 结算浮层被 Listo 关闭(新一轮自动复位)
			nextRoundInSec: -1,     // 距下一场开跑(=本期开奖时刻 drawMs)秒数,-1=未知
			resultsOpen: false,     // Resultados 历史弹层(已挂载;收起动画播完才卸载)
			resultsShown: false,    // 弹层动画态:true=遮罩淡入+抽屉滑上;false=反向(挂载后下一帧置 true 触发过渡)
			resultsList: [],        // [{ periodNo, ranking:[车id…], timeText }](分页累加)
			resultsLoading: false,
			resultsPage: 0,         // 已加载到第几页(0=未加载)
			resultsHasMore: true,   // 还有下一页
			resultsDate: '',        // 本次查询的日期(yyyy-MM-dd,由服务端期号转译)
			trendPos: 'order',      // 弹层 tab(默认 Orden):'order'=到达顺序列表;1~5=该名次的车号走势表(命中/遗漏/连线+底部统计)
			playSheetOpen: false,   // 玩法选择抽屉
			playSheetClosing: false,// 抽屉收起动画中
			rulesOpen: false,       // 规则弹窗(入口:玩法抽屉标题右侧 Reglas / 玩法信息卡右上角 ?)
			rulesClosing: false,    // 规则弹窗收起动画中
			placedPicks: { 1: [], 2: [], 3: [], 4: [], 5: [] },// 本局已提交的注单选择(结算浮层判中用)
			userMoney: 0,          // 余额展示(Saldo)
			betConfigGroups: null, // RACE_PLANE 投注配置组列表(queryGameBetConfig),定位赔率/限额从这取
			realPeriodNo: '',    // 真实可投注期次(下注用)
			submitting: false,
			// —— ② 服务端驱动:时钟同步 + 本局剧本 ——
			periodNo: '',        // 当前跟踪的期次(投注/回放同一期)
			saleEndMs: 0,        // 本期封盘时刻(投注截止)
			drawMs: 0,           // 本期开奖时刻(=比赛起跑锚点;过后切下一期投注)
			clockOffset: 0,      // 服务器时钟偏移:serverNow = Date.now()+offset
			noRound: false       // 暂无可投注期次
		}
	},
	computed: {
		nearFinish() {
			return this.racePhase === 'racing' && this.distanceKm <= 200
		},
		// 开跑前最后 3 秒:大屏 3-2-1 阶段(赛道提前撑开)
		preStart() {
			return this.racePhase === 'preStart'
		},
		// 赛道收缩时机:没有比赛在演(idle)/封盘等开跑(pending),以及结算弹窗被 Listo 关掉之后;
		// 归位编排中先保持全高,载具滑回起点后才收(否则矮条里只剩停在顶部的机尾)
		isTrackCompact() {
			if (this.trackReturning || this.preStart) return false
			if (this.racePhase === 'idle' || this.racePhase === 'pending') return true
			return this.racePhase === 'result' && this.resultDismissed
		},
		// 载具量词(按皮肤取 i18n):unit 单数 / unitLower 小写单数 / plural 复数,文案里统一用这组
		uw() {
			const k = this.theme.unitKey || 'Plane'
			return {
				unit: this.$t('racing.unit' + k),
				unitLower: this.$t('racing.unit' + k + 'Lower'),
				plural: this.$t('racing.unit' + k + 'Plural')
			}
		},
		// 赛道胶囊(页面唯一的状态区):可投 → "Cierra en MM:SS";封盘 → "Apuestas cerradas · Carrera en MM:SS";等期次占位
		pillLabel() {
			if (this.phase === 'betting') return this.$t('racing.pillCloseIn')
			if (this.phase === 'locked') return this.$t('racing.pillLockedRaceIn')
			return this.$t('racing.pillWaiting')
		},
		pillClock() {
			if (this.phase === 'betting') return this.formatClock(this.countdown)
			if (this.phase === 'locked') return this.formatClock(this.lockCountdown)
			return ''
		},
		// 玩法 tab:按配置组渲染;当前只有定位可投,其余先禁用(逐个玩法开放时去掉 disabled)
		playTabs() {
			const labels = { POSITION: this.$t('racing.playPosition'), DRAGON_TIGER: this.$t('racing.playDuel') }
			const groups = Array.isArray(this.betConfigGroups) && this.betConfigGroups.length
				? this.betConfigGroups
				: [{ key: 'POSITION' }]
			const enabled = ['POSITION', 'DRAGON_TIGER', 'TOP2', 'TOP3']   // 已接通的玩法;其余待开放
			const tabs = []
			groups.forEach((g) => {
				// 冠亚和(SUM_TOP2)已砍:5 台车和值分档吸引力低,模板已去组;旧存库配置里残留的也直接忽略
				if (!g || g.key === 'SUM_TOP2') return
				if (g.key === 'COMBO') {
					// 前二/前三在一个配置组里,前端拆成两个玩法入口
					tabs.push({ key: 'TOP2', label: this.$t('racing.playTop2'), disabled: false })
					tabs.push({ key: 'TOP3', label: this.$t('racing.playTop3'), disabled: false })
					return
				}
				tabs.push({
					key: g.key,
					label: labels[g.key] || g.label || g.key,   // 优先多语言文案;后台配置的 label 只做未知玩法的兜底
					disabled: enabled.indexOf(g.key) === -1
				})
			})
			return tabs
		},
		// 对决摘要:A/B 都选了(且不同)才有 —— "Mirage ● llegará antes que Crosshairs ●"(编号用车色球体)
		duelSummary() {
			const a = this.duel.a
			const b = this.duel.b
			if (a === null || b === null || a === b) return null
			return {
				aName: this.carName(a), aNum: this.carNum(a), aColor: this.carColor(a),
				bName: this.carName(b), bNum: this.carNum(b), bColor: this.carColor(b)
			}
		},
		// 玩法抽屉条目:playTabs + 每个玩法的一句话介绍;猜名次(POSITION)挂"Recomendado"标签
		playSheetEntries() {
			const u = this.uw
			const descs = {
				POSITION: this.$t('racing.positionSheetDesc', { unit: u.unitLower, units: u.plural }),
				TOP2: this.$t('racing.topSheetDesc', { n: 2 }),
				TOP3: this.$t('racing.topSheetDesc', { n: 3 }),
				DRAGON_TIGER: this.$t('racing.duelDesc', { units: u.plural })
			}
			return this.playTabs.map((t) => ({
				...t,
				desc: descs[t.key] || '',
				recommended: t.key === 'POSITION'
			}))
		},
		// 规则弹窗的 4 个玩法条目:标题/说明/示例句(文本段+车色球段)/赔率。赔率与下注面板同取自 betConfigGroups,
		// 永远一致;配置未到位时(odds=0)赔率显示"—"、示例整条隐藏,不出现 "x0"
		rulesPlays() {
			const u = this.uw
			const c = this.cars
			const top2 = this.comboOdds('TOP2_STRAIGHT')
			const top3 = this.comboOdds('TOP3_STRAIGHT')
			const ex = (odds, key, cars) => (odds ? this.exampleParts(key, { odds }, cars) : [])
			return [
				{
					key: 'POSITION',
					title: this.$t('racing.positionTitle'),
					odds: this.posOdds,
					desc: this.$t('racing.rulesPositionDesc', { unit: u.unitLower }),
					example: ex(this.posOdds, 'racing.rulesPositionEx', [c[2]])
				},
				{
					key: 'TOP2',
					title: this.$t('racing.topTitle', { n: 2 }),
					odds: top2,
					desc: this.$t('racing.rulesTopDesc', { n: 2, units: u.plural }),
					example: ex(top2, 'racing.rulesTop2Ex', [c[0], c[3]])
				},
				{
					key: 'TOP3',
					title: this.$t('racing.topTitle', { n: 3 }),
					odds: top3,
					desc: this.$t('racing.rulesTopDesc', { n: 3, units: u.plural }),
					example: ex(top3, 'racing.rulesTop3Ex', [c[1], c[4], c[2]])
				},
				{
					key: 'DRAGON_TIGER',
					title: this.$t('racing.duelTitle'),
					odds: this.dtOdds,
					desc: this.$t('racing.rulesDuelDesc', { units: u.plural }),
					example: ex(this.dtOdds, 'racing.rulesDuelEx', [c[0], c[2]])
				}
			]
		},
		// 规则弹窗「期次与封盘」条目:间隔/封盘提前量优先用接口真数据(intervalSec、drawMs-saleEndMs),未知时退通用文案
		rulesTimingLines() {
			const lines = []
			const s = this.intervalSec
			if (s > 0) {
				lines.push(s % 60 === 0
					? this.$t('racing.rulesTimingIntervalMin', { n: s / 60 })
					: this.$t('racing.rulesTimingIntervalSec', { n: s }))
			} else {
				lines.push(this.$t('racing.rulesTimingIntervalGeneric'))
			}
			const lock = this.saleEndMs && this.drawMs ? Math.round((this.drawMs - this.saleEndMs) / 1000) : 0
			lines.push(lock > 0 ? this.$t('racing.rulesTimingLock', { s: lock }) : this.$t('racing.rulesTimingLockGeneric'))
			lines.push(this.$t('racing.rulesTimingResult'))
			lines.push(this.$t('racing.rulesTimingSettle'))
			return lines
		},
		// 定位玩法节点:赔率/限额来自管理端配置(各名次同赔率,取第一个)
		posNode() {
			if (!Array.isArray(this.betConfigGroups)) return null
			const group = this.betConfigGroups.find((g) => g && g.key === 'POSITION')
			const children = group && group.children
			return (Array.isArray(children) && children[0]) || null
		},
		posOdds() {
			return Number(this.posNode && this.posNode.prizeRate) || 0
		},
		// 对决 1v1 节点(DT_CUSTOM)
		dtNode() {
			if (!Array.isArray(this.betConfigGroups)) return null
			const group = this.betConfigGroups.find((g) => g && g.key === 'DRAGON_TIGER')
			const children = group && group.children
			if (!Array.isArray(children)) return null
			return children.find((c) => c && c.playCode === 'DT_CUSTOM') || children[0] || null
		},
		dtOdds() {
			return Number(this.dtNode && this.dtNode.prizeRate) || 0
		},
		// 前二/前三直选节点(复式展开后每注按直选赔率)
		topNode() {
			if (!Array.isArray(this.betConfigGroups)) return null
			const group = this.betConfigGroups.find((g) => g && g.key === 'COMBO')
			const children = group && group.children
			if (!Array.isArray(children)) return null
			const code = this.activePlayKey === 'TOP3' ? 'TOP3_STRAIGHT' : 'TOP2_STRAIGHT'
			return children.find((c) => c && c.playCode === code) || null
		},
		topOdds() {
			return Number(this.topNode && this.topNode.prizeRate) || 0
		},
		isTopPlay() {
			return this.activePlayKey === 'TOP2' || this.activePlayKey === 'TOP3'
		},
		topRows() {
			return this.activePlayKey === 'TOP3' ? 3 : 2
		},
		// 前二/前三:各名次所选的笛卡尔积,剔除同一台车占多个名次 ⇒ 每个元组 = 一注直选
		topCombos() {
			if (!this.isTopPlay) return []
			const rows = this.topRows
			const out = []
			const walk = (depth, acc) => {
				if (depth > rows) { out.push(acc.slice()); return }
				;(this.topPicks[depth] || []).forEach((id) => {
					if (acc.indexOf(id) !== -1) return
					acc.push(id); walk(depth + 1, acc); acc.pop()
				})
			}
			walk(1, [])
			return out
		},
		// 组合卡:每个组合按名次顺序显示车号,如 "3·1"(P1=3号,P2=1号);折叠态预览前 3 组
		comboChips() {
			return this.topCombos.map((combo) => combo.map((id) => this.carNum(id)).join('·'))
		},
		comboPreview() {
			const list = this.comboChips
			const shown = list.slice(0, 3)
			return { shown, rest: Math.max(0, list.length - shown.length) }
		},
		// 当前玩法节点/文案(信息卡、选号提示、限额都从这取)
		activeNode() {
			if (this.activePlayKey === 'DRAGON_TIGER') return this.dtNode
			if (this.isTopPlay) return this.topNode
			return this.posNode
		},
		activePlayMeta() {
			const u = this.uw
			if (this.activePlayKey === 'DRAGON_TIGER') {
				return {
					title: this.$t('racing.duelTitle'),
					desc: this.$t('racing.duelDesc', { units: u.plural }),
					hint: this.$t('racing.duelHint', { unit: u.unitLower }),
					odds: this.dtOdds
				}
			}
			if (this.isTopPlay) {
				const n = this.topRows
				return {
					title: this.$t('racing.topTitle', { n }),
					desc: this.$t('racing.topDesc', { n, units: u.plural }),
					hint: this.$t('racing.topHint'),   // 组合数不在这里重复显示,下方组合卡已有完整列表与计数
					odds: this.topOdds
				}
			}
			return {
				title: this.$t('racing.positionTitle'),
				desc: this.$t('racing.positionDesc', { unit: u.unitLower }),
				hint: this.$t('racing.positionHint', { units: u.plural }),
				odds: this.posOdds
			}
		},
		// 注数:定位=各名次已选数之和(每勾选一注);对决=选齐 A/B 即 1 注;前二/前三=组合数
		totalCount() {
			if (this.activePlayKey === 'DRAGON_TIGER') {
				return this.duel.a !== null && this.duel.b !== null && this.duel.a !== this.duel.b ? 1 : 0
			}
			if (this.isTopPlay) return this.topCombos.length
			let n = 0
			for (let r = 1; r <= 5; r++) n += (this.posPicks[r] || []).length
			return n
		},
		totalAmount() {
			return this.totalCount * (Number(this.betAmount) || 0)
		},
		totalAmountText() {
			const v = this.totalAmount
			return v % 1 === 0 ? v.toFixed(2) : v.toFixed(2)
		},
		balanceText() {
			const v = Number(this.userMoney) || 0
			return v.toFixed(2)
		},
		// 最高可赢:定位=每个名次最多中 1 注 ⇒ 有选择的名次数 × 单注 × 赔率;对决=单注 × 赔率
		maxWinText() {
			let v
			if (this.activePlayKey === 'DRAGON_TIGER') {
				v = this.totalCount * (Number(this.betAmount) || 0) * this.dtOdds
			} else if (this.isTopPlay) {
				// 前二/前三:所有组合里最多只有一注命中 ⇒ 单注 × 直选赔率
				v = (this.totalCount > 0 ? 1 : 0) * (Number(this.betAmount) || 0) * this.topOdds
			} else {
				let ranksWithPicks = 0
				for (let r = 1; r <= 5; r++) if ((this.posPicks[r] || []).length) ranksWithPicks++
				v = ranksWithPicks * (Number(this.betAmount) || 0) * this.posOdds
			}
			return v % 1 === 0 ? String(v) : v.toFixed(2)
		},
		// 头部副标题:期次间隔来自接口(60s → "Cada 1 min",300s → "Cada 5 min",<60s 显示秒);未知时用皮肤默认文案
		headerSubtitle() {
			const s = this.intervalSec
			if (!(s > 0)) return this.$t('racing.subtitleDefault')
			return s % 60 === 0
				? this.$t('racing.subtitleEveryMin', { n: s / 60 })
				: this.$t('racing.subtitleEverySec', { n: s })
		},
		podiumIds() {
			return ((this.result && this.result.ranking) || []).slice(0, 3)
		},
		minorIds() {
			return ((this.result && this.result.ranking) || []).slice(3, 5)
		},
		// 结算卡底部:下一期已开放 → 显示其期号与截止倒计时;封盘中 → 等开奖;其他 → 结算中
		nextRoundText() {
			if (this.phase === 'betting' && this.periodNo) return this.$t('racing.nextBetting', { no: this.periodNo, time: this.formatClock(this.countdown) })
			if (this.phase === 'locked') return this.$t('racing.nextLocked', { time: this.formatClock(this.lockCountdown) })
			return this.$t('racing.settling')
		},
		// 走势表行:按所选名次,每行标出该名次的车(命中点,带到下一行命中点的连线),其余格显示遗漏期数
		trendRows() {
			if (this.trendPos === 'order') return []
			const rows = this.resultsList
			const pos = Number(this.trendPos)
			const hitList = rows.map((r) => this.trendHitId(r, pos))
			const map = this.buildTrendMissingMap(rows, pos)
			return rows.map((row, idx) => ({
				periodNo: row.periodNo,
				isLatest: idx === 0,
				cells: this.buildTrendCells(row, idx, hitList, map, pos)
			}))
		},
		// 底部统计(按车):Veces 命中次数 / Ausencia actual 当前遗漏 / Max. ausencia 最大遗漏 / Prom. ausencia 平均遗漏
		trendStats() {
			if (this.trendPos === 'order') return []
			const map = this.buildTrendMissingMap(this.resultsList, Number(this.trendPos))
			const defs = [
				{ key: 'count', label: this.$t('racing.statCount') },
				{ key: 'current', label: this.$t('racing.statCurrent') },
				{ key: 'max', label: this.$t('racing.statMax') },
				{ key: 'avg', label: this.$t('racing.statAvg') }
			]
			return defs.map((d) => ({
				...d,
				cells: this.cars.map((c) => {
					const info = map[c.id] || { count: 0, current: 0, max: 0, avg: 0 }
					return { id: c.id, value: info[d.key], critical: d.key === 'current' && this.isTrendCritical(info) }
				})
			}))
		},
		// Orden 底部统计(行=车,列=名次,与列表同列对齐):每台车在各名次的到达次数;每个名次列里最多的那台标绿
		orderStats() {
			const rows = this.resultsList
			const counts = this.cars.map((c) => [1, 2, 3, 4, 5].map((p) =>
				rows.reduce((n, r) => n + ((r.ranking || [])[p - 1] === c.id ? 1 : 0), 0)))
			const colMax = [0, 1, 2, 3, 4].map((pi) => Math.max(0, ...counts.map((arr) => arr[pi])))
			return this.cars.map((c, ci) => ({
				key: 'c' + c.id,
				id: c.id,
				num: c.num,
				color: c.color,
				cells: [1, 2, 3, 4, 5].map((p) => ({
					pos: p,
					value: counts[ci][p - 1],
					top: colMax[p - 1] > 0 && counts[ci][p - 1] === colMax[p - 1]
				}))
			}))
		},
		canDecreaseAmount() {
			const node = this.activeNode || {}
			const min = Number(node.minBetAmount) > 0 ? Number(node.minBetAmount) : 1
			return (Number(this.betAmount) || 0) > min
		},
		canSubmit() {
			return this.phase === 'betting' && !this.submitting && this.totalCount > 0
				&& !!this.realPeriodNo && Number(this.betAmount) > 0
		}
	},
	created() {
		this.bootRacing((this.$route && this.$route.query) || {})
	},
	onLoad(options) {
		this.bootRacing(options || {})
	},
	onReady() {
		// 赛车皮肤:量赛道宽,算出路面图一张平铺的渲染高度作为滚动周期(保证滚一周正好一张图,无缝衔接)
		if (this.theme.trackClass !== 'road') return
		try {
			uni.createSelectorQuery().in(this).select('.track').boundingClientRect((rect) => {
				if (rect && rect.width > 0) this.roadTilePx = Math.round(rect.width * ROAD_BG_RATIO)
			}).exec()
		} catch (e) {}
	},
	onUnload() {
		this.clearAll()
		if (this._offUserInfo) { this._offUserInfo(); this._offUserInfo = null }
		if (this._offWsRace) { this._offWsRace(); this._offWsRace = null }
		if (this._offWsStatus) { this._offWsStatus(); this._offWsStatus = null }
	},
	onHide() {
		// 离开页面停动画,别在后台空转(低端安卓省电);状态机轮询也停,回来再拉
		this.stopRaf()
		if (this._stateTimer) { clearInterval(this._stateTimer); this._stateTimer = null }
	},
	onShow() {
		// 回到页面:重新校时并接续当前可投注期(按服务器时钟继续回放)
		if (this._race !== undefined && !this._loading) {
			// 离开太久的比赛对象已无意义(结果早该收起),直接清掉;否则按服务器时钟接着演
			if (this._race && this.serverNow() > this._race.startMs + RESULT_HOLD_MS + 5000) this.clearRace()
			this.loadRound()
		}
		this.loadBalance()
		refreshBalanceNow()
		// 进玩法页补查一次开奖通知(结算推送在线走 WS,离线期间错过的靠这一下补上)
		refreshDrawNoticePoller()
	},
	methods: {
		bootRacing(options) {
			if (this._racingBooted) return
			this._racingBooted = true
			// 皮肤解析:?game=car → 赛车;缺省/未知 → 飞机
			const theme = THEMES[options && options.game] || THEMES.plane
			this.theme = theme
			this.produkCode = theme.produkCode
			this.cars = theme.cars.map((c) => ({ ...c }))
			this._raf = null
			this._nextTimer = null
			this._stateTimer = null
			this._goTimer = null
			this._t0 = 0
			this._script = null
			this._race = null
			this._scriptRetryAt = 0
			this._loading = false
			this._scriptFetching = false
			this.preloadGameImages()
			this.loadRound()
			queryGameBetConfig(this.produkCode)
				.then((groups) => { this.betConfigGroups = Array.isArray(groups) ? groups : null })
				.catch(() => {})
			this.loadBalance()
			refreshBalanceNow()
			this._offUserInfo = onAppEvent(APP_EVENTS.USER_INFO_UPDATED, () => { this.loadBalance() })
			this._offWsRace = wsClient.subscribe('/topic/race/' + this.produkCode, (msg) => this.handleWsRace(msg))
			this._offWsStatus = wsClient.onStatus((st) => {
				if (st.status === 'reconnected') {
					if (this.noRound || this.phase === 'waiting') this.advanceRound()
					else if (this._race && !this._race.script) this.fetchScript()
				}
			})
		},
		clearAll() {
			this.stopRaf()
			if (this._stateTimer) { clearInterval(this._stateTimer); this._stateTimer = null }
			if (this._nextTimer) { clearTimeout(this._nextTimer); this._nextTimer = null }
			if (this._goTimer) { clearTimeout(this._goTimer); this._goTimer = null }
			if (this._returnTimer) { clearTimeout(this._returnTimer); this._returnTimer = null }
			if (this._resultsCloseTimer) { clearTimeout(this._resultsCloseTimer); this._resultsCloseTimer = null }
			if (this._playSheetTimer) { clearTimeout(this._playSheetTimer); this._playSheetTimer = null }
			if (this._rulesTimer) { clearTimeout(this._rulesTimer); this._rulesTimer = null }
			if (this._beepAudio) { try { this._beepAudio.destroy() } catch (e) {} this._beepAudio = null }
		},
		stopRaf() {
			if (this._raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this._raf)
			this._raf = null
		},
		goBack() {
			// 追号进行中:退出即终止(前端追号只在页面存活期间有效),先确认再走
			if (this.chase && this.chase.remaining > 0) {
				uni.showModal({
					title: this.$t('racing.chaseActiveTitle'),
					content: this.$t('racing.chaseActiveContent', { n: this.chase.remaining }),
					confirmText: this.$t('racing.exit'),
					cancelText: this.$t('common.cancel'),
					success: (res) => {
						if (res.confirm) {
							this.chase = null
							this.exitToHall()
						}
					}
				})
				return
			}
			this.exitToHall()
		},
		// 返回游戏大厅(Juegos tab):index 按 ?tab= 直落大厅,清空页面栈(同 step2 的返回策略)
		exitToHall() {
			saveAppActiveTab('tris')
			uni.reLaunch({ url: '/home?tab=tris' })
		},
		goViewBets() {
			navigateToWithProgress({ url: '/bet-records' })
		},
		// 拉当前可投注期次(下注要用真 periodNo)。动画/倒计时仍是本地演示,不受影响
		// ---------- ② 服务端驱动:校时 + 拉本局剧本 + 按服务器时钟回放 ----------
		serverNow() {
			return Date.now() + this.clockOffset
		},
		applyClock(serverTimeMs) {
			if (typeof serverTimeMs === 'number' && serverTimeMs > 0) {
				this.clockOffset = serverTimeMs - Date.now()
			}
		},
		// 归位编排:飞机若不在起点,先保持赛道全高、以 CSS 过渡滑回起点,滑完再允许收起
		returnPlanesToStart() {
			const away = this.progress.some((p) => p > 0.01)
			this.progress = [0, 0, 0, 0, 0]
			if (!away) return
			this.trackReturning = true
			if (this._returnTimer) clearTimeout(this._returnTimer)
			this._returnTimer = setTimeout(() => {
				this._returnTimer = null
				this.trackReturning = false
			}, 680)
		},
		// WS 期次事件("推即用",数据直接来自推送;HTTP 只在没推到时兜底):
		//   RACE_ROUND(期次已生成,通常提前 1~2 期)→ 入队;正在等期次则立刻应用
		//   RACE_LOCK (封盘那一刻推名次)→ 给本期的比赛对象建好剧本,开奖时刻准点起跑,不再请求 racingRoundScript
		//   RACE_DRAW (开奖,种子揭晓)→ 记 seed(名次缺失时也补上)
		handleWsRace(msg) {
			const type = msg && msg.type
			const data = (msg && msg.data) || {}
			if (data.serverTimeMs) this.applyClock(Number(data.serverTimeMs))
			if (type === 'RACE_ROUND') {
				this.enqueueRound(data)
				if (this.noRound || this.phase === 'waiting') {
					if (this._nextTimer) { clearTimeout(this._nextTimer); this._nextTimer = null }
					this.advanceRound()
				}
				return
			}
			if (type === 'RACE_LOCK' || type === 'RACE_DRAW') {
				const r = this.ensureRaceFor(data.periodNo)
				if (!r) return
				if (data.commit) r.commit = data.commit
				if (data.seed) r.seed = data.seed
				if (!r.ranking && data.resultNumbers) this.setRaceRanking(r, data.resultNumbers)
			}
		},
		// 未来期次入队(按期号去重、按封盘时间升序;已封盘的不收)
		enqueueRound(info) {
			if (!info || !info.periodNo || !info.saleEndTimeMs) return
			if (Number(info.saleEndTimeMs) <= this.serverNow()) return
			if (info.periodNo === this.periodNo) return
			if (this.upcomingRounds.some((r) => r.periodNo === info.periodNo)) return
			const next = this.upcomingRounds.concat([{
				periodNo: String(info.periodNo),
				saleEndTimeMs: Number(info.saleEndTimeMs) || 0,
				drawDatetimeMs: Number(info.drawDatetimeMs) || 0,
				intervalSeconds: Number(info.intervalSeconds) || 0
			}])
			next.sort((a, b) => a.saleEndTimeMs - b.saleEndTimeMs)
			this.upcomingRounds = next
		},
		// 切下一期:队列里有"还没封盘"的就直接用(零请求),没有才回退 HTTP 取当前期
		advanceRound() {
			const now = this.serverNow()
			const queue = this.upcomingRounds.filter((r) => r.saleEndTimeMs > now)
			this.upcomingRounds = queue
			if (queue.length) {
				const info = queue[0]
				this.upcomingRounds = queue.slice(1)
				this.applyRoundInfo({ ...info, serverTimeMs: 0 })
				return
			}
			this.loadRound()
		},
		// 拉「当前可投注期次」并跟踪它:进入下注,由状态机按服务器时钟推进到封盘/起跑/开奖
		loadRound() {
			if (this._loading) return
			this._loading = true
			getRacingCurrentRound(this.produkCode)
				.then((info) => {
					this._loading = false
					if (!info || !info.open) {
						if (info) this.applyClock(info.serverTimeMs)
						this.noRound = true
						this.phase = 'waiting'
						this.realPeriodNo = ''
						this.scheduleRetry()
						return
					}
					this.applyRoundInfo(info)
				})
				.catch(() => {
					this._loading = false
					this.noRound = true
					this.phase = 'waiting'
					this.scheduleRetry()
				})
		},
		// 应用一期(来源:HTTP racingCurrentRound 或 WS 队列)作为"当前投注期"。只切投注侧状态;
		// 正在演的比赛(_race,上一期)不受影响,它按自己的起跑/结束时刻继续演完
		applyRoundInfo(info) {
			if (info && info.serverTimeMs) this.applyClock(info.serverTimeMs)
			const now = this.serverNow()
			const nextPeriod = String(info.periodNo)
			// 上一期若已建比赛对象,切期前把它的注单快照定稿(此后 placed* 归新期)
			if (this._race && this._race.periodNo === this.periodNo && this.periodNo !== nextPeriod) {
				this._race.placed = this.snapshotPlaced()
			}
			this.noRound = false
			this.periodNo = nextPeriod
			this.realPeriodNo = nextPeriod
			this.saleEndMs = Number(info.saleEndTimeMs) || 0
			this.drawMs = Number(info.drawDatetimeMs) || 0
			if (Number(info.intervalSeconds) > 0) this.intervalSec = Number(info.intervalSeconds)
			this.phase = now < this.saleEndMs ? 'betting' : 'locked'
			// 追号进行中保留选号显示(用户据此知道在追什么);未追号才按局重置
			if (!this.chase) this.resetPicks()
			this.placedPicks = { 1: [], 2: [], 3: [], 4: [], 5: [] }
			this.placedDuels = []
			this.placedTops = []
			// 清掉队列里比当前期还早的(已过期)
			this.upcomingRounds = this.upcomingRounds.filter((r) => r.periodNo !== this.periodNo && r.saleEndTimeMs > this.saleEndMs)
			this.startStateTimer()
			this.evaluate()
			// 追号不在这里触发:切期那一刻正是上一场起跑,提示会被比赛/结果卡盖住;
			// 改为结果卡收起(Listo 或 3s 自动)时续投,见 dismissResult / clearRace
		},
		scheduleRetry(ms) {
			if (this._nextTimer) clearTimeout(this._nextTimer)
			this._nextTimer = setTimeout(() => { this._nextTimer = null; this.advanceRound() }, ms || RETRY_MS)
		},
		startStateTimer() {
			if (this._stateTimer) return
			this._stateTimer = setInterval(() => { this.evaluate() }, STATE_TICK_MS)
		},
		// 拉比赛对象那一期的剧本(HTTP 兜底;正常由 RACE_LOCK 推送直接给):封盘后有 ranking(据此建回放脚本),开奖后有 seed。
		// 未封盘/失败时 2s 退避重试,避免状态机 250ms 一跳连环请求
		fetchScript() {
			const r = this._race
			if (!r || this._scriptFetching) return
			if (this.serverNow() < this._scriptRetryAt) return
			this._scriptFetching = true
			getRacingRoundScript(this.produkCode, r.periodNo)
				.then((sc) => {
					this._scriptFetching = false
					if (!sc || !sc.ok) { this._scriptRetryAt = this.serverNow() + SCRIPT_RETRY_MS; return }
					this.applyClock(sc.serverTimeMs)
					if (sc.commit) r.commit = sc.commit
					if (sc.revealed && sc.seed) r.seed = sc.seed
					if (sc.ranking && !r.ranking) this.setRaceRanking(r, sc.ranking)
					if (!r.ranking) this._scriptRetryAt = this.serverNow() + SCRIPT_RETRY_MS
					// 这一期若仍是当前投注期,顺带校准它的封盘/开奖时刻
					if (r.periodNo === this.periodNo) {
						if (sc.saleEndTimeMs) this.saleEndMs = sc.saleEndTimeMs
						if (sc.drawDatetimeMs) { this.drawMs = sc.drawDatetimeMs; r.startMs = sc.drawDatetimeMs }
					}
				})
				.catch(() => { this._scriptFetching = false; this._scriptRetryAt = this.serverNow() + SCRIPT_RETRY_MS })
		},
		// 状态机(250ms 一跳,纯按 serverNow 判定,可中途快进、多端一致)。两条互相独立的时间线:
		//   投注期(periodNo/saleEndMs/drawMs):now<saleEnd 可投(betting)→ saleEnd≤now<draw 已封盘等开奖(locked)→ now≥draw 切下一期;
		//   比赛(_race,封盘时由本期生成,起跑锚点=本期 draw):pending → 开跑前 3s preStart(3-2-1+提示音)→ racing → result → 收起。
		// 即:封盘的 lockLeadSec 秒是"等待开奖"的缓冲,剧本(RACE_LOCK 推送/HTTP 兜底)在这段时间内到位,开奖时刻准点起跑;
		// 起跑同时下一期已开放投注(边看边投),结果卡停留 RESULT_HOLD_MS 或 Listo 后收起。
		evaluate() {
			const now = this.serverNow()
			if (!this.noRound && !this._loading && this.saleEndMs) {
				const saleEnd = this.saleEndMs
				const draw = this.drawMs || (saleEnd + 10000)
				this.nextRoundInSec = Math.max(0, Math.ceil((draw - now) / 1000))
				if (now < saleEnd) {
					if (this.phase !== 'betting') this.phase = 'betting'
					this.countdown = Math.max(0, Math.ceil((saleEnd - now) / 1000))
				} else if (now < draw) {
					if (this.phase !== 'locked') { this.phase = 'locked'; this.countdown = 0 }
					this.lockCountdown = Math.max(0, Math.ceil((draw - now) / 1000))
					const r = this.ensureRace()
					// 剧本:WS 在线给 RACE_LOCK 推送一点到达窗口(封盘缓冲 ≥6s,不急),没到再 HTTP;离线直接 HTTP
					if (r && !r.script && (!wsClient.isConnected() || now - saleEnd > WS_LOCK_GRACE_MS)) this.fetchScript()
				} else {
					this.ensureRace()      // 极端情况(页面冻结跨过整个封盘期)也要把本期比赛对象建出来
					// 切下一期投注:队列有就零请求,没有才 HTTP;比赛对象保留继续演。节流 500ms 防时钟微偏差时连环切
					if (now - (this._lastAdvanceAt || 0) > 500) {
						this._lastAdvanceAt = now
						this.advanceRound()
						return             // applyRoundInfo 会再调 evaluate;loadRound 异步期间下一跳接着跑比赛侧
					}
				}
			}
			this.evaluateRace(now)
		},
		// 比赛侧状态机:只看 _race(起跑=其 startMs),与投注侧解耦
		evaluateRace(now) {
			const r = this._race
			if (!r) {
				if (this.racePhase !== 'idle') this.racePhase = 'idle'
				return
			}
			const start = r.startMs
			if (now < start - RACE_PRE_COUNT_MS) {
				if (this.racePhase !== 'pending') { this.racePhase = 'pending'; this.startCount = null }
				return
			}
			if (now < start) {
				// 开跑前 3 秒:赛道撑开,屏内大字 3-2-1 跟真实倒计时走,播提示音(每场一次),滚回顶部让整条赛道露出
				if (this.racePhase !== 'preStart') this.racePhase = 'preStart'
				this.startCount = Math.min(3, Math.max(1, Math.ceil((start - now) / 1000)))
				this.playCountdownBeep(r.periodNo)
				this.scrollToTrack(r.periodNo)
				return
			}
			if (!r.script) {
				// 到点还没剧本(推送没到 + 兜底没回):GO 等着,继续兜底;等太久(开奖早过了)就放弃这场
				if (this.racePhase !== 'go') { this.racePhase = 'go'; this.startCount = 'GO' }
				if (now > start + 30000) { this.clearRace(); return }
				if (!wsClient.isConnected() || now - start > 600) this.fetchScript()
				return
			}
			const raceEnd = start + r.script.maxFinish * 1000
			if (now < raceEnd) {
				if (this.racePhase !== 'racing') {
					this.racePhase = 'racing'
					this._t0 = start
					this.startCount = 'GO'
					if (this._goTimer) clearTimeout(this._goTimer)
					this._goTimer = setTimeout(() => { if (this.racePhase === 'racing') this.startCount = null }, 600)
					this.beginRaceLoop()
				}
				return
			}
			if (this.racePhase !== 'result') {
				this.stopRaf()
				this.startCount = null
				this.renderFinalFrame()
				this.showResult()
				// 种子由 RACE_DRAW 推送揭晓(页面当前不展示);WS 离线才请求一次补齐
				if (!wsClient.isConnected() && !r.seed) this.fetchScript()
			}
			// 结果停留 RESULT_HOLD_MS 后自动收起(Listo 可提前);下一场快开跑时也必须让位
			const nextStart = this.drawMs && this.periodNo !== r.periodNo ? this.drawMs : 0
			if (now >= raceEnd + RESULT_HOLD_MS || (nextStart && now >= nextStart - RACE_PRE_COUNT_MS - 700)) {
				this.clearRace()
			}
		},
		// 本期进入封盘 → 生成比赛对象(起跑=本期开奖时刻);同一期只建一次。上一场若还在展示,先收掉
		ensureRace() {
			if (!this.periodNo || !this.drawMs) return null
			if (this._race && this._race.periodNo === this.periodNo) return this._race
			if (this._race) this.clearRace()
			this._race = {
				periodNo: this.periodNo,
				startMs: this.drawMs,
				ranking: null,
				script: null,
				commit: '',
				seed: '',
				placed: this.snapshotPlaced()
			}
			this._script = null
			this.racePhase = 'pending'
			this.startCount = null
			return this._race
		},
		// 推送/接口按期号找比赛对象:正在演的那期直接给;是当前投注期(封盘推送可能比本地状态机早到几十 ms)就顺手建;其他期忽略
		ensureRaceFor(periodNo) {
			const p = periodNo ? String(periodNo) : ''
			if (!p) return null
			if (this._race && this._race.periodNo === p) return this._race
			if (p === this.periodNo) return this.ensureRace()
			return null
		},
		// 名次到位 → 按其确定性生成回放脚本(终点顺序严格=服务端名次)
		setRaceRanking(r, rankingStr) {
			const ranking = this.parseRanking(rankingStr)
			if (!ranking || !ranking.length) return
			r.ranking = ranking
			r.script = this.buildRaceScript(ranking, r.periodNo)
			if (this._race === r) this._script = r.script
		},
		// 本期已提交注单的快照(结算卡判中用;切期后 placed* 归新期,所以比赛对象要自己留一份)
		snapshotPlaced() {
			const p = this.placedPicks || {}
			return {
				picks: { 1: (p[1] || []).slice(), 2: (p[2] || []).slice(), 3: (p[3] || []).slice(), 4: (p[4] || []).slice(), 5: (p[5] || []).slice() },
				duels: (this.placedDuels || []).slice(),
				tops: (this.placedTops || []).slice()
			}
		},
		// 收起比赛:清对象与结果卡,载具先滑回起点再让赛道收缩(returnPlanesToStart 的归位编排)
		clearRace() {
			this._race = null
			this._script = null
			this.stopRaf()
			this.racePhase = 'idle'
			this.result = null
			this.resultDismissed = false
			this.startCount = null
			this.leaderId = null
			this.distanceKm = 1000
			this.returnPlanesToStart()
			// 结果卡自动收起(或这场被放弃)→ 此时下一期在投注中,触发自动续投
			this.maybeChaseBet()
		},
		// Resultados:走通用开奖记录接口 queryDrawScheduleResults?date&gameCode(gameCode=本皮肤 produkCode)。
		// 日期默认"今日",但取自服务端下发的期号(yyyyMMdd-N → yyyy-MM-dd)而不是设备时钟:期号按服务端时区生成,
		// 设备本地日期可能已经跨天/没跨天,对不上。每次打开都刷新(比赛结束后再开能看到最新一期)
		openResults() {
			if (this._resultsCloseTimer) { clearTimeout(this._resultsCloseTimer); this._resultsCloseTimer = null }
			this.resultsOpen = true
			// 先挂载(初始态在屏幕下方),下一帧切 show 触发 CSS 过渡:遮罩淡入 + 抽屉从底部滑上
			this.resultsShown = false
			this.$nextTick(() => {
				setTimeout(() => { if (this.resultsOpen) this.resultsShown = true }, 30)
			})
			this.resultsList = []
			this.resultsPage = 0
			this.resultsHasMore = true
			this.resultsDate = this.periodDateOf(this.periodNo)
				|| this.periodDateOf(this._race && this._race.periodNo)
				|| this.serverDateFallback()
			this.loadResultsPage()
		},
		// 分页拉取(服务端按开奖时间倒序,最新在前);滚到底部续拉,回来的条数不足一页即到底
		loadResultsPage() {
			if (this.resultsLoading || !this.resultsHasMore) return
			const pageNo = this.resultsPage + 1
			const reqId = (this._resultsReqId || 0) + 1
			this._resultsReqId = reqId
			this.resultsLoading = true
			queryDrawScheduleResults(this.resultsDate, this.produkCode, { pageNo, pageSize: RESULTS_PAGE_SIZE })
				.then((list) => {
					if (reqId !== this._resultsReqId || !this.resultsOpen) return
					const raw = Array.isArray(list) ? list : []
					const rows = raw.map((r) => ({
						periodNo: String(r.periodNo || ''),
						ranking: this.parseRanking(r.resultNumbers) || [],
						timeText: this.extractHHmm(r.drawDatetime || r.drawTime || '')
					})).filter((r) => r.periodNo && r.ranking.length)   // 未开奖的期(还没名次)不列
					const seen = {}
					this.resultsList.forEach((r) => { seen[r.periodNo] = true })
					this.resultsList = this.resultsList.concat(rows.filter((r) => !seen[r.periodNo]))
					this.resultsPage = pageNo
					this.resultsHasMore = raw.length >= RESULTS_PAGE_SIZE
				})
				.catch(() => {
					if (reqId === this._resultsReqId) this.resultsHasMore = false
				})
				.finally(() => {
					if (reqId === this._resultsReqId) this.resultsLoading = false
				})
		},
		// 收起:先播反向过渡(抽屉滑下 + 遮罩淡出),播完再卸载
		closeResults() {
			if (!this.resultsOpen) return
			this.resultsShown = false
			if (this._resultsCloseTimer) clearTimeout(this._resultsCloseTimer)
			this._resultsCloseTimer = setTimeout(() => {
				this._resultsCloseTimer = null
				this.resultsOpen = false
			}, RESULTS_ANIM_MS)
		},
		// ---------- 走势表(同结果页 Tendencia 的算法:遗漏按旧→新累计,临界=当前遗漏≥max(3, 最大遗漏×0.8)) ----------
		trendHitId(row, pos) {
			const v = row && row.ranking ? row.ranking[pos - 1] : undefined
			return v === undefined || v === null ? null : v
		},
		buildTrendMissingMap(rows, pos) {
			const map = {}
			const asc = rows.slice().reverse()   // 旧→新累计遗漏
			this.cars.forEach((c) => {
				let max = 0
				let gap = 0
				let count = 0
				const timelineAsc = []
				asc.forEach((row) => {
					if (this.trendHitId(row, pos) === c.id) {
						count += 1
						if (gap > max) max = gap
						gap = 0
						timelineAsc.push(0)
					} else {
						gap += 1
						timelineAsc.push(gap)
					}
				})
				if (gap > max) max = gap
				const timeline = timelineAsc.reverse()
				// 平均遗漏 = 未出现的期数 ÷ (出现次数 + 1):平均隔多少期出一次(0 = 几乎期期都出)
				map[c.id] = {
					count,
					current: timeline[0] || 0,
					max,
					avg: rows.length ? Math.round((rows.length - count) / (count + 1)) : 0,
					timeline
				}
			})
			return map
		},
		buildTrendCells(row, rowIndex, hitList, map, pos) {
			const hitId = hitList[rowIndex]
			const nextHit = hitList[rowIndex + 1]
			const colOf = (id) => this.cars.findIndex((c) => c.id === id)
			return this.cars.map((c, col) => {
				const hit = hitId === c.id
				const info = map[c.id] || { timeline: [] }
				const missing = info.timeline && info.timeline[rowIndex] !== undefined ? info.timeline[rowIndex] : rowIndex + 1
				const critical = !hit && this.isTrendCritical({ current: missing, max: info.max || 0 })
				const nextCol = nextHit === null || nextHit === undefined ? -1 : colOf(nextHit)
				const lineStyle = hit && nextCol !== -1 ? this.trendLineStyle(col, nextCol) : null
				return { id: c.id, num: c.num, color: c.color, hit, missing, critical, lineStyle }
			})
		},
		isTrendCritical(info) {
			if (!info || !info.max) return false
			return info.current > 0 && info.current >= Math.max(3, Math.ceil(info.max * 0.8))
		},
		// 连线:从本行命中格中心画到下一行(更早一期)命中格中心
		trendLineStyle(curCol, nextCol) {
			const dx = (nextCol - curCol) * TREND_CELL_W
			const dy = TREND_ROW_H
			const len = Math.sqrt(dx * dx + dy * dy)
			const angle = Math.atan2(dy, dx) * 180 / Math.PI
			return { width: `${len}rpx`, transform: `rotate(${angle}deg)` }
		},
		// 期号 yyyyMMdd-N → 'yyyy-MM-dd'(自营期号按服务端时区生成,拿它当"今日"最准)
		periodDateOf(periodNo) {
			const m = /^(\d{4})(\d{2})(\d{2})-/.exec(String(periodNo || ''))
			return m ? `${m[1]}-${m[2]}-${m[3]}` : ''
		},
		periodSeqOf(periodNo) {
			const m = /-(\d+)$/.exec(String(periodNo || ''))
			return m ? Number(m[1]) : 0
		},
		// 没有任何期号可参考时才退回服务器时钟(按设备时区格式化,仅兜底)
		serverDateFallback() {
			const d = new Date(this.serverNow())
			return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
		},
		// 开奖时间 HH:mm:字符串('yyyy-MM-dd HH:mm:ss' / 'HH:mm:ss' / ISO)直接抠,服务端时区原样展示不经 Date 换算;
		// 万一是时间戳再按设备时区格式化
		extractHHmm(v) {
			if (typeof v === 'number' && v > 0) {
				const d = new Date(v)
				return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
			}
			const m = /(\d{2}):(\d{2})/.exec(String(v || ''))
			return m ? `${m[1]}:${m[2]}` : '--:--'
		},
		formatClock(sec) {
			let s = Number(sec)
			if (!(s >= 0)) return '--:--'
			s = Math.floor(s)
			const mm = String(Math.floor(s / 60)).padStart(2, '0')
			const ss = String(s % 60).padStart(2, '0')
			return `${mm}:${ss}`
		},
		// 封盘期间选号一律拦下(只提示,不改选择;Jugar 也已置灰)
		betLocked() {
			if (this.phase !== 'locked') return false
			uni.showToast({ title: this.$t('racing.betsClosedWait'), icon: 'none' })
			return true
		},
		// 比赛帧循环:t0=起跑锚点(服务器时钟),t=serverNow-t0 ⇒ 天然支持中途快进
		beginRaceLoop() {
			const run = () => {
				const s = this._script
				if (!s) { this._raf = null; return }
				const t = Math.min(s.maxFinish, (this.serverNow() - this._t0) / 1000)
				this.applyFrame(t)
				if (t >= s.maxFinish) { this._raf = null; return }
				this._raf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame(run) : setTimeout(run, 16)
			}
			run()
		},
		applyFrame(t) {
			const s = this._script
			if (!s) return
			const next = this.progress.slice()
			// 领先者(光晕归属):进度最高者;已冲线的按冲线时间早者优先(冲线后进度都=1,不能再比进度,
			// 否则并列时永远落在数组第一辆=1号车);刚起跑谁都没动时不标领先
			let leadId = null
			let best = -1
			let bestScore = -1
			for (let i = 0; i < s.cars.length; i++) {
				const car = s.cars[i]
				const p = this.progressOf(car, t)
				next[i] = p
				if (p > best) best = p
				const score = p >= 0.999 ? 10 - car.finishTime : p
				if (score > bestScore) { bestScore = score; leadId = car.id }
			}
			this.progress = next
			this.leaderId = best > 0.01 ? leadId : null
			this.distanceKm = Math.max(0, Math.round((1 - best) * 100) * 10)
		},
		renderFinalFrame() {
			if (this._script) this.applyFrame(this._script.maxFinish)
		},
		showResult() {
			const r = this._race
			const s = r && r.script
			// 判中按这一期的注单快照(切期后 placed* 已归新期):ranking[rank-1] 是该名次的获胜载具
			const placed = (r && r.placed) || this.snapshotPlaced()
			const picks = placed.picks || {}
			let betted = false
			let win = false
			const duels = []
			const tops = []
			if (s) {
				for (let rk = 1; rk <= 5; rk++) {
					const arr = picks[rk] || []
					if (!arr.length) continue
					betted = true
					if (arr.indexOf(s.ranking[rk - 1]) !== -1) win = true
				}
				// 对决:A 的名次(下标)小于 B 即中
				;(placed.duels || []).forEach((d) => {
					const ra = s.ranking.indexOf(d.a)
					const rb = s.ranking.indexOf(d.b)
					const hit = ra !== -1 && rb !== -1 && ra < rb
					betted = true
					if (hit) win = true
					duels.push({ a: d.a, b: d.b, hit })
				})
				// 前二/前三:任一组合与名次表前 n 位逐位相同即中
				;(placed.tops || []).forEach((t) => {
					const hit = (t.combos || []).some((combo) => combo.every((id, i) => s.ranking[i] === id))
					betted = true
					if (hit) win = true
					tops.push({ play: t.play, count: (t.combos || []).length, hit })
				})
			}
			this.result = {
				periodNo: r ? r.periodNo : this.periodNo,
				ranking: s ? s.ranking.slice() : [],
				betted,
				win,
				picks: { 1: (picks[1] || []).slice(), 2: (picks[2] || []).slice(), 3: (picks[3] || []).slice(), 4: (picks[4] || []).slice(), 5: (picks[5] || []).slice() },
				duels,
				tops
			}
			this.resultDismissed = false
			this.racePhase = 'result'
		},
		// 关闭结算弹窗:载具先滑回起点,随后赛道收起(不等下一期),胶囊显示距下一轮倒计时
		dismissResult() {
			this.resultDismissed = true
			this.returnPlanesToStart()
			// 结果卡关掉 → 下一期(已开售)自动续投;按期号防重,clearRace 再调也只投一次
			this.maybeChaseBet()
		},
		// 载具昵称(结算卡/统计/车道标签用);没配昵称回退"单位 + 编号"
		carName(id) {
			const car = this.cars.find((c) => c.id === id)
			if (!car) return ''
			return car.name || `${this.uw.unit} ${car.num}`
		},
		parseRanking(str) {
			if (!str) return null
			return String(str).split(',').map((x) => parseInt(x.trim(), 10)).filter((x) => !isNaN(x))
		},
		// 定位下注:每个勾选 = 1 注 item {playCode:'POS_'+名次, numbers:[飞机id], unitAmount}
		submitBet() {
			if (this.phase !== 'betting') { uni.showToast({ title: this.$t('racing.betsClosed'), icon: 'none' }); return }
			if (this.totalCount <= 0) { uni.showToast({ title: this.$t('racing.chooseAtLeast', { unit: this.uw.unitLower }), icon: 'none' }); return }
			if (!this.realPeriodNo) { uni.showToast({ title: this.$t('racing.noOpenRound'), icon: 'none' }); return }
			if (!(this.betAmount > 0)) { uni.showToast({ title: this.$t('racing.invalidAmount'), icon: 'none' }); return }
			// 未登录/余额不足:复用 step2 的弹窗交互(登录引导 / 余额不足带 Depositar);后端仍兜底校验
			if (!this.ensureBetLogin()) return
			if (!this.ensureBalanceEnough()) return
			// 限额预校验(按当前玩法节点;配置未加载时跳过,后端仍会兜底校验)
			const node = this.activeNode
			if (node) {
				const min = Number(node.minBetAmount)
				const max = Number(node.maxBetAmount)
				if (min > 0 && this.betAmount < min) { uni.showToast({ title: this.$t('racing.minAmount', { n: min }), icon: 'none' }); return }
				if (max > 0 && this.betAmount > max) { uni.showToast({ title: this.$t('racing.maxAmount', { n: max }), icon: 'none' }); return }
			}
			if (this.submitting) return
			// 提交确认弹窗(仅手动下注;追号续投不弹)。锁在弹窗之前加上，取消时释放。
			this.submitting = true
			let requestStarted = false
			uni.showModal({
				title: this.$t('racing.confirmTitle'),
				content: this.$t('racing.confirmContent', {
					bets: this.$t(this.totalCount === 1 ? 'racing.betsWord' : 'racing.betsWordPlural', { count: this.totalCount }),
					amount: this.formatMoney(this.totalAmount)
				}),
				confirmText: this.$t('racing.confirmOk'),
				cancelText: this.$t('common.cancel'),
				success: (res) => {
					if (!res || !res.confirm) return
					requestStarted = true
					this.doSubmitBet()
				},
				fail: () => {
					requestStarted = false
				},
				complete: () => {
					if (!requestStarted) this.submitting = false
				}
			})
		},
		// 真正提交(校验与确认已在 submitBet 完成)。调用时 submitting 已经为 true。
		doSubmitBet() {
			if (this.phase !== 'betting') {
				this.submitting = false
				return
			}
			const play = this.activePlayKey
			const items = this.buildBetItems(play, this.posPicks, this.duel, this.betAmount, this.topPicks)
			if (!items.length) { this.submitting = false; return }
			const payload = {
				gameCode: this.produkCode,
				periodNos: [this.realPeriodNo],
				source: 'H5',
				items
			}
			const submitted = this.posPicks
			const submittedDuel = { ...this.duel }
			const submittedTops = { 1: (this.topPicks[1] || []).slice(), 2: (this.topPicks[2] || []).slice(), 3: (this.topPicks[3] || []).slice() }
			placeRacingBet(payload)
				.then(() => {
					uni.showToast({ title: this.$t('racing.betPlaced'), icon: 'success' })
					// 记入本局已提交注单(结算浮层判中),清空当前选择避免重复提交
					this.recordPlaced(play, submitted, submittedDuel, submittedTops)
					// 选了追号:以本次玩法/选号/金额开启(本期算第 1 期)
					if (this.chaseRounds > 0 && !this.chase) {
						this.chase = {
							play,
							picks: {
								1: (submitted[1] || []).slice(), 2: (submitted[2] || []).slice(), 3: (submitted[3] || []).slice(),
								4: (submitted[4] || []).slice(), 5: (submitted[5] || []).slice()
							},
							duel: submittedDuel,
							tops: submittedTops,
							betAmount: this.betAmount,
							remaining: this.chaseRounds - 1,
							lastPeriod: this.realPeriodNo
						}
						if (this.chase.remaining <= 0) this.chase = null
					}
					// 追号进行中不清选号:让用户直接看到在追什么(省一块"追注内容"展示区);
					// 此时改选号只影响下一次手动提交,不影响已开启追注的快照
					if (!this.chase) this.resetPicks()
					refreshBalanceNow()
				})
				.catch((err) => {
					uni.showToast({ title: (err && err.message) || this.$t('bet.betFail'), icon: 'none' })
				})
				.finally(() => { this.submitting = false })
		},
		// 首次进入即预加载本页所有游戏图,15s 下注窗口足够,发车/换云时不闪
		preloadGameImages() {
			(this.theme.preload || []).forEach((src) => {
				// #ifdef H5
				try { const img = new Image(); img.src = src } catch (e) {}
				// #endif
				// #ifndef H5
				try { uni.getImageInfo({ src }) } catch (e) {}
				// #endif
			})
		},
		carNum(id) {
			const c = this.cars.find((x) => x.id === id)
			return c ? c.num : ''
		},
		carColor(id) {
			const c = this.cars.find((x) => x.id === id)
			return c ? c.color : '#888'
		},
		planeImg(id) {
			const c = this.cars.find((x) => x.id === id)
			return c ? c.plane : ''
		},
		// ---------- 定位多选 + 玩法 tab + 金额步进 + 余额 ----------
		isPicked(rank, carId) {
			return (this.posPicks[rank] || []).indexOf(carId) !== -1
		},
		togglePick(rank, carId) {
			if (this.betLocked()) return
			// 任何阶段都可选号(提交时才校验是否在下注窗口),避免"点了没反应"
			const arr = (this.posPicks[rank] || []).slice()
			const i = arr.indexOf(carId)
			if (i === -1) arr.push(carId)
			else arr.splice(i, 1)
			this.posPicks[rank] = arr
		},
		resetPicks() {
			this.posPicks = { 1: [], 2: [], 3: [], 4: [], 5: [] }
			this.duel = { a: null, b: null }
			this.topPicks = { 1: [], 2: [], 3: [] }
		},
		isTopPicked(rank, carId) {
			return (this.topPicks[rank] || []).indexOf(carId) !== -1
		},
		toggleTopPick(rank, carId) {
			if (this.betLocked()) return
			const arr = (this.topPicks[rank] || []).slice()
			const i = arr.indexOf(carId)
			if (i === -1) arr.push(carId)
			else arr.splice(i, 1)
			this.topPicks = { ...this.topPicks, [rank]: arr }
		},
		// 前二/前三组合展开(纯函数,追号快照也用):rows=2/3,picks={1:[],2:[],3:[]} → [[a,b(,c)],...](名次间不同车)
		expandTopCombos(rows, picks) {
			const out = []
			const walk = (depth, acc) => {
				if (depth > rows) { out.push(acc.slice()); return }
				;((picks && picks[depth]) || []).forEach((id) => {
					if (acc.indexOf(id) !== -1) return
					acc.push(id); walk(depth + 1, acc); acc.pop()
				})
			}
			walk(1, [])
			return out
		},
		// 对决选择:side='a'(押靠前) / 'b'(另一台);同一台不能两边都是,点已选即取消
		pickDuel(side, carId) {
			if (this.betLocked()) return
			const other = side === 'a' ? 'b' : 'a'
			if (this.duel[other] === carId) return
			this.duel = { ...this.duel, [side]: this.duel[side] === carId ? null : carId }
		},
		// 把当前(或快照)选择展开成下注 items;对决 = 一注 DT_CUSTOM numbers=[A,B];
		// 前二/前三 = 每个组合一注 TOP2_STRAIGHT/TOP3_STRAIGHT numbers=[P1,P2(,P3)]
		buildBetItems(play, picks, duel, amount, tops) {
			const items = []
			if (play === 'DRAGON_TIGER') {
				if (duel && duel.a !== null && duel.b !== null && duel.a !== duel.b) {
					items.push({ playCode: 'DT_CUSTOM', numbers: [duel.a, duel.b], unitAmount: amount })
				}
				return items
			}
			if (play === 'TOP2' || play === 'TOP3') {
				const rows = play === 'TOP3' ? 3 : 2
				const code = play === 'TOP3' ? 'TOP3_STRAIGHT' : 'TOP2_STRAIGHT'
				this.expandTopCombos(rows, tops).forEach((combo) => {
					items.push({ playCode: code, numbers: combo.slice(), unitAmount: amount })
				})
				return items
			}
			for (let r = 1; r <= 5; r++) {
				((picks && picks[r]) || []).forEach((carId) => {
					items.push({ playCode: 'POS_' + r, numbers: [carId], unitAmount: amount })
				})
			}
			return items
		},
		// 玩法切换(step2 的 Cambiar 行):ActionSheet 列出配置里的玩法,未开放的选中后提示
		// 玩法抽屉:打开即挂载(CSS sheetUp 入场);关闭先播 240ms 收起动画再卸载
		openPlaySheet() {
			if (this._playSheetTimer) { clearTimeout(this._playSheetTimer); this._playSheetTimer = null }
			this.playSheetClosing = false
			this.playSheetOpen = true
		},
		closePlaySheet() {
			if (!this.playSheetOpen || this.playSheetClosing) return
			this.playSheetClosing = true
			this._playSheetTimer = setTimeout(() => {
				this._playSheetTimer = null
				this.playSheetOpen = false
				this.playSheetClosing = false
			}, 240)
		},
		selectPlay(entry) {
			if (!entry) return
			if (entry.disabled) { uni.showToast({ title: this.$t('racing.comingSoon'), icon: 'none' }); return }
			this.activePlayKey = entry.key
			this.comboExpanded = false
			this.closePlaySheet()
		},
		// 规则弹窗:开/关同玩法抽屉的动画编排(关闭先播 240ms 收起再卸载);可叠在玩法抽屉之上打开
		openRules() {
			if (this._rulesTimer) { clearTimeout(this._rulesTimer); this._rulesTimer = null }
			this.rulesClosing = false
			this.rulesOpen = true
		},
		closeRules() {
			if (!this.rulesOpen || this.rulesClosing) return
			this.rulesClosing = true
			this._rulesTimer = setTimeout(() => {
				this._rulesTimer = null
				this.rulesOpen = false
				this.rulesClosing = false
			}, 240)
		},
		// 前二/前三直选赔率(规则弹窗用,不依赖当前选中的玩法;下注面板的 topOdds 按 activePlayKey 取同一节点)
		comboOdds(code) {
			if (!Array.isArray(this.betConfigGroups)) return 0
			const group = this.betConfigGroups.find((g) => g && g.key === 'COMBO')
			const children = group && group.children
			if (!Array.isArray(children)) return 0
			const node = children.find((c) => c && c.playCode === code)
			return Number(node && node.prizeRate) || 0
		},
		// 规则示例句拼装:i18n 文案里用 {car1}/{car2}/{car3} 占位车色球,先替换成标记再切成 文本段/车段,
		// 模板把车段渲成 duel-ball 同款色球(球上有编号),文字段原样排
		exampleParts(key, params, exCars) {
			const str = this.$t(key, { ...params, car1: '⟦1⟧', car2: '⟦2⟧', car3: '⟦3⟧' })
			const parts = []
			String(str).split(/(⟦[123]⟧)/).forEach((seg) => {
				const m = seg.match(/^⟦([123])⟧$/)
				if (m) {
					const car = exCars[Number(m[1]) - 1]
					if (car) parts.push({ type: 'car', car })
				} else if (seg) {
					parts.push({ type: 'text', text: seg })
				}
			})
			return parts
		},
		// 开跑前滚回页面顶部(每场一次):scrollTop=0 即"头部 + 期号行 + 完整赛道"的视口,
		// 先 uni.pageScrollTo,H5 再兜底 window.scrollTo(部分 H5 容器下 pageScrollTo 不生效)
		scrollToTrack(key) {
			if (this._scrollPeriod === key) return
			this._scrollPeriod = key
			try { uni.pageScrollTo({ scrollTop: 0, duration: 300 }) } catch (e) {}
			// #ifdef H5
			try {
				if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
			} catch (e) {}
			// #endif
		},
		// 开跑倒计时提示音:开跑前 3 秒播一次(按场次防重;浏览器自动播放策略拒绝时静默忽略)
		playCountdownBeep(key) {
			if (this._beepPeriod === key) return
			this._beepPeriod = key
			try {
				if (!this._beepAudio) {
					this._beepAudio = uni.createInnerAudioContext()
					this._beepAudio.src = '/static/game/mp3/countDownBeep.mp3'
				}
				this._beepAudio.stop()
				this._beepAudio.play()
			} catch (e) {}
		},
		// ---------- 追号引擎 ----------
		cancelChase() {
			this.chase = null
			uni.showToast({ title: this.$t('racing.chaseCancelled'), icon: 'none' })
		},
		stopChase(msg) {
			this.chase = null
			if (msg) uni.showToast({ title: msg, icon: 'none' })
		},
		// 新期开放时续投:登录/余额兜底检查,失败即停追(不静默烧钱)
		maybeChaseBet() {
			const c = this.chase
			if (!c || c.remaining <= 0) return
			if (this.phase !== 'betting') return   // 只在当前期可投时续投(封盘/等期次时等下一次机会)
			if (!this.realPeriodNo || c.lastPeriod === this.realPeriodNo) return
			if (this._chaseSubmitting) return
			if (!isLoggedIn(getAuthSession())) { this.stopChase(this.$t('racing.chaseStoppedSession')); return }
			const items = this.buildBetItems(c.play || 'POSITION', c.picks, c.duel, c.betAmount, c.tops)
			if (!items.length) { this.chase = null; return }
			const total = items.length * c.betAmount
			if (total > this.userMoney) { this.stopChase(this.$t('racing.chaseStoppedBalance')); return }
			this._chaseSubmitting = true
			const periodNo = this.realPeriodNo
			placeRacingBet({ gameCode: this.produkCode, periodNos: [periodNo], source: 'H5', items })
				.then(() => {
					c.lastPeriod = periodNo
					c.remaining -= 1
					// 记入本局注单,结算浮层能判中
					this.recordPlaced(c.play || 'POSITION', c.picks, c.duel, c.tops)
					refreshBalanceNow()
					if (c.remaining <= 0) {
						this.chase = null
						uni.showToast({ title: this.$t('racing.chaseDoneAll'), icon: 'success' })
					} else {
						uni.showToast({ title: this.$t('racing.chaseDoneRemain', { n: c.remaining }), icon: 'success' })
					}
				})
				.catch((err) => {
					this.stopChase((err && err.message) ? this.$t('racing.chaseStoppedWith', { msg: err.message }) : this.$t('racing.chaseStopped'))
				})
				.finally(() => { this._chaseSubmitting = false })
		},
		// 机选:定位=每个名次随机选一架;对决=随机两台不同的;前二/前三=每名次随机一台(互不相同)。覆盖当前选择,转一下图标
		randomPick() {
			if (this.activePlayKey === 'DRAGON_TIGER') {
				const ids = this.cars.map((c) => c.id)
				const a = ids.splice(Math.floor(Math.random() * ids.length), 1)[0]
				const b = ids[Math.floor(Math.random() * ids.length)]
				this.duel = { a, b }
			} else if (this.isTopPlay) {
				const ids = this.cars.map((c) => c.id)
				const picks = { 1: [], 2: [], 3: [] }
				for (let r = 1; r <= this.topRows; r++) {
					picks[r] = [ids.splice(Math.floor(Math.random() * ids.length), 1)[0]]
				}
				this.topPicks = picks
			} else {
				const picks = { 1: [], 2: [], 3: [], 4: [], 5: [] }
				for (let r = 1; r <= 5; r++) {
					picks[r] = [this.cars[Math.floor(Math.random() * this.cars.length)].id]
				}
				this.posPicks = picks
			}
			this.randomSpinning = true
			if (this._spinTimer) clearTimeout(this._spinTimer)
			this._spinTimer = setTimeout(() => { this.randomSpinning = false }, 400)
		},
		// 金额步进:步长/上下限来自配置(缺省 1/1/不限)
		stepAmount(dir) {
			const node = this.activeNode || {}
			const step = Number(node.stepAmount) > 0 ? Number(node.stepAmount) : 1
			const min = Number(node.minBetAmount) > 0 ? Number(node.minBetAmount) : 1
			const max = Number(node.maxBetAmount) > 0 ? Number(node.maxBetAmount) : Infinity
			let v = (Number(this.betAmount) || 0) + dir * step
			v = Math.max(min, Math.min(max, v))
			this.betAmount = v
		},
		onAmountInput(event) {
			// 兼容层 <input> 是原生元素：event.detail.value 不存在（原生 InputEvent.detail 是 0），
			// 必须回退读 target.value，否则每敲一个字都会把金额清成 0
			const detailValue = event && event.detail && event.detail.value != null ? String(event.detail.value) : ''
			const raw = detailValue || String((event && event.target && event.target.value) || '')
			const v = parseInt(raw.replace(/\D/g, ''), 10)
			this.betAmount = Number.isFinite(v) && v > 0 ? v : 0
		},
		loadBalance() {
			const session = getAuthSession()
			this.userMoney = Number(session && session.userInfo && session.userInfo.money) || 0
		},
		formatMoney(value) {
			const n = Number(value)
			return (Number.isFinite(n) ? n : 0).toFixed(2)
		},
		// 登录/余额弹窗:与 mobileBetStep2 同款(uni.showModal + 同一组 i18n 文案)
		ensureBetLogin() {
			if (isLoggedIn(getAuthSession())) return true
			uni.showModal({
				title: this.$t('bet.loginRequiredTitle'),
				content: this.$t('bet.loginRequiredContent'),
				confirmText: this.$t('bet.loginRequiredConfirm'),
				cancelText: this.$t('common.cancel'),
				success: (res) => {
					if (res.confirm) {
						openLoginPage({ mode: 'login' })
					}
				}
			})
			return false
		},
		ensureBalanceEnough() {
			const balance = this.userMoney
			const needAmount = Number(this.totalAmount || 0)
			if (balance >= needAmount) return true
			uni.showModal({
				title: this.$t('bet.balanceNotEnoughTitle'),
				icon: 'error',
				content: this.$t('bet.balanceNotEnoughContent', {
					balance: this.formatMoney(balance),
					amount: this.formatMoney(needAmount)
				}),
				confirmText: this.$t('bet.balanceRecharge'),
				cancelText: this.$t('common.cancel'),
				success: (res) => {
					if (res.confirm) {
						openRecharge()
					}
				}
			})
			return false
		},
		// 把一次成功提交记入本局注单(定位并入 placedPicks,对决追加到 placedDuels),结算浮层据此判中
		recordPlaced(play, picks, duel, tops) {
			if (play === 'DRAGON_TIGER') {
				if (duel && duel.a !== null && duel.b !== null) this.placedDuels = [...this.placedDuels, { a: duel.a, b: duel.b }]
				return
			}
			if (play === 'TOP2' || play === 'TOP3') {
				const combos = this.expandTopCombos(play === 'TOP3' ? 3 : 2, tops)
				if (combos.length) this.placedTops = [...this.placedTops, { play, combos }]
				return
			}
			for (let r = 1; r <= 5; r++) {
				const merged = (this.placedPicks[r] || []).slice()
				;((picks && picks[r]) || []).forEach((id) => { if (merged.indexOf(id) === -1) merged.push(id) })
				this.placedPicks[r] = merged
			}
		},
		// 结算浮层判中:该名次是否被押中(placedPicks 是本局已提交的注单)
		isResultHit(rank, carId) {
			return this.result && this.result.betted && (this.result.picks[rank] || []).indexOf(carId) !== -1
		},

		// ---------- 剧本 & 运动模型:名次来自服务端,轨迹由本地按 periodNo 确定性回放 ----------
		// 入参 ranking:车号按名次(下标0=P1 冠军);终点顺序严格等于它。抖动/摆动用 periodNo 播种 ⇒ 多端同一动画。
		buildRaceScript(ranking, periodNo) {
			const ids = this.cars.map((c) => c.id)
			const order = (ranking && ranking.length) ? ranking.slice() : ids.slice()
			ids.forEach((id) => { if (order.indexOf(id) === -1) order.push(id) })   // 兜底:服务端未覆盖的排最后
			const rnd = this.mulberry32(this.hashStr('R|' + periodNo))
			// 全程时长(末名冲线)由 periodNo 种子在 0.5s~3s 内随机 ⇒ 多端一致,且允许出现闪电场:
			//   冠军 ≈ 0.55T,其后每名 +0.1125T(4 个间隔共 0.45T),末名 ≈ T
			const T = 0.5 + rnd() * 2.5
			const BASE = T * 0.55
			const GAP = T * 0.1125
			const finishTimes = {}
			// 名次间抖动 < GAP ⇒ 终点顺序仍严格等于服务端 ranking
			order.forEach((id, rank) => { finishTimes[id] = BASE + rank * GAP + rnd() * (GAP * 0.6) })
			const cars = this.cars.map((c) => ({
				id: c.id,
				finishTime: finishTimes[c.id] != null ? finishTimes[c.id] : BASE + (order.length - 1) * GAP,
				amp: 0.22 + rnd() * 0.16,
				omega: 1.2 + rnd() * 1.3,
				phase: rnd() * Math.PI * 2
			}))
			const maxFinish = Math.max.apply(null, cars.map((c) => c.finishTime))
			return { cars, ranking: order.slice(0, this.cars.length), maxFinish }
		},
		// 确定性 PRNG(mulberry32)+ 字符串散列(FNV-1a):同一 periodNo ⇒ 各端同一序列
		mulberry32(a) {
			return function () {
				a |= 0; a = (a + 0x6D2B79F5) | 0
				let t = Math.imul(a ^ (a >>> 15), 1 | a)
				t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
				return ((t ^ (t >>> 14)) >>> 0) / 4294967296
			}
		},
		hashStr(str) {
			let h = 2166136261
			for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 16777619) }
			return h >>> 0
		},

		// 速度恒正模型:位置=正速度积分,严格单调递增 ⇒ 只前进不后退不停顿,过程仍有快慢反超
		progressOf(car, t) {
			if (t >= car.finishTime) return 1
			const dist = (tt) => tt - (car.amp / car.omega) * (Math.cos(tt * car.omega + car.phase) - Math.cos(car.phase))
			const dfin = dist(car.finishTime) || 1
			const p = dist(t) / dfin
			// 速度 s=1+amp·sin(·)>0 恒成立 ⇒ dist 单调递增,进度只增不减
			return Math.max(0, Math.min(0.999, p))
		}
	}
}
</script>

<style scoped>
.racing-page {
	min-height: 100vh;
	min-height: var(--real-vh, 100lvh);
	/* 对齐 mobileBetStep2 的可见背景:其光晕都藏在不透明头部后面,肉眼所见就是
	   bg-top→bg 的纵向渐变,所以这里不加光晕,只保留同款线性渐变(按视口定尺寸) */
	background-image: linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 50%, var(--th-bg) 100%);
	background-repeat: no-repeat;
	background-size: 100% 100vh;
	background-attachment: fixed;
	background-color: var(--th-bg);
	display: flex;
	flex-direction: column;
	align-items: center;
}
.stage {
	width: 100%;
	max-width: 480px;
	/* 上:固定头部(play-page-header 高 100rpx + 安全区);下:固定投注栏让位 */
	padding: calc(100rpx + env(safe-area-inset-top) + 20rpx) 24rpx calc(180rpx + env(safe-area-inset-bottom));
	box-sizing: border-box;
}

.topbar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 8rpx 4rpx 16rpx;
}
.round {
	font-size: 26rpx;
	font-weight: 800;
	color: var(--th-tx-strong, #eaf1fb);
}
.state {
	font-size: 24rpx;
	font-weight: 700;
	padding: 6rpx 16rpx;
	border-radius: 999rpx;
	color: #fff;
}
.state.betting { background: #1746c8; }
.state.racing { background: #d64560; }
.state.result { background: #0bb07b; }
.state.countdown { background: #b26a00; }

/* ---------- 发车 3-2-1-GO 倒计时遮罩 ---------- */
.start-mask {
	position: absolute;
	inset: 0;
	z-index: 6;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(6, 10, 22, 0.5);
}
/* GO 时飞机已出发,去掉压暗背景,只留 GO 字 */
.start-mask.go {
	background: transparent;
}
.start-count {
	font-size: 84px;
	font-weight: 900;
	color: #fff;
	text-shadow: 0 0 24rpx rgba(79, 123, 255, 0.9), 0 6rpx 18rpx rgba(0, 0, 0, 0.6);
	animation: countPop 0.7s ease;
}
.start-count.go {
	color: #17c98a;
	font-size: 96px;
	text-shadow: 0 0 30rpx rgba(23, 201, 138, 0.95), 0 6rpx 18rpx rgba(0, 0, 0, 0.6);
}
@keyframes countPop {
	0% { transform: scale(0.4); opacity: 0; }
	35% { transform: scale(1.15); opacity: 1; }
	100% { transform: scale(1); opacity: 1; }
}

/* ---------- 赛道 ---------- */
.track {
	position: relative;
	height: 56vh;
	min-height: 380px;
	border-radius: 22rpx;
	overflow: hidden;
	box-shadow: inset 0 0 0 1px rgba(120, 150, 200, 0.14);
	/* 收缩↔撑开的高度过渡(3-2-1 开始时撑回全高) */
	transition: height 480ms cubic-bezier(0.22, 0.9, 0.3, 1), min-height 480ms cubic-bezier(0.22, 0.9, 0.3, 1);
}

/* 赛道底按皮肤切换:sky=飞机(天空图) / road=赛车(柏油,纯 CSS;有路面素材后替换为 url) */
.track.sky {
	background:
		linear-gradient(180deg, rgba(6, 10, 22, 0) 55%, rgba(6, 10, 22, 0.28) 100%),
		url('/static/game/plane/sky_bg.webp') center top / cover no-repeat,
		linear-gradient(180deg, #0d1730 0%, #060a16 100%);
}
/* 赛车:路面图在 ::before 上纵向平铺并向下无限滚动(跑步机),一周期位移 = 一张图的渲染高度(--road-tile,JS 测量)。
   图片需上下边缘可拼接(虚线周期整除图高),否则每周期会看到接缝。压暗渐变放在 ::after,不随图滚动 */
.track.road {
	background: linear-gradient(180deg, #3a3f47 0%, #1d2026 100%);
	--road-tile: 711px;   /* 兜底(≈400px 宽 × 1.78);onReady 会按实际赛道宽重算 */
	--road-dur: 18s;      /* 怠速(下注/等待):一张图(≈711px)滚 18s ≈ 40px/s,缓慢流动不晕 */
}
.track.road.fast { --road-dur: 2s; }     /* 比赛中提速到 ≈355px/s,速度感拉满 */
.track.road::before {
	content: '';
	position: absolute;
	inset: 0;
	z-index: 0;
	background: url('/static/game/car/car_bg.webp') center top / 100% auto repeat-y;
	animation: roadScroll var(--road-dur) linear infinite;
	will-change: background-position;
}
.track.road::after {
	content: '';
	position: absolute;
	inset: 0;
	z-index: 0;
	pointer-events: none;
	background: linear-gradient(180deg, rgba(0, 0, 0, 0) 55%, rgba(0, 0, 0, 0.3) 100%);
}
@keyframes roadScroll {
	from { background-position-y: 0; }
	to   { background-position-y: var(--road-tile); }
}

/* 未开赛紧凑态:矮条,只露底部飞机 + 倒计时胶囊 */
.track.compact {
	height: 330rpx;
	min-height: 0;
}

/* 归位编排:飞机 bottom 走 CSS 过渡滑回起点(平时由 rAF 逐帧驱动,不能带过渡) */
.track.returning .plane-wrap {
	transition: bottom 620ms cubic-bezier(0.3, 0.8, 0.4, 1);
}

/* 紧凑态编号加白(全高比赛中维持原半透明灰,不抢画面) */
.track.compact .lane-num {
	color: rgba(255, 255, 255, 0.95);
	font-size: 44rpx;
	top: 38%;
}
/* 车道昵称:编号正下方的小字水印(全高比赛中淡一点不抢画面;紧凑态跟编号一起加白) */
.lane-name {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, 34rpx);
	font-size: 16rpx;
	font-weight: 800;
	letter-spacing: 1rpx;
	text-transform: uppercase;
	white-space: nowrap;
	color: rgba(255, 255, 255, 0.42);
	text-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.55);
	pointer-events: none;
}
.track.compact .lane-name {
	top: 38%;
	transform: translate(-50%, 28rpx);
	color: rgba(255, 255, 255, 0.85);
}

/* 下一场开赛倒计时胶囊(紧凑态顶部居中) */
.next-race-pill {
	position: absolute;
	top: 18rpx;
	left: 50%;
	transform: translateX(-50%);
	z-index: 5;
	display: flex;
	align-items: center;
	gap: 10rpx;
	padding: 10rpx 22rpx;
	border-radius: 999rpx;
	background: rgba(6, 14, 30, 0.45);
	backdrop-filter: blur(6rpx);
	white-space: nowrap;
	/* 绝对定位 + left:50% 时收缩宽度只能用到容器的右半边,长文案(封盘态)会被迫折行;
	   按内容撑开,再用 max-width 兜住超窄屏 */
	width: max-content;
	max-width: calc(100% - 24rpx);
}
.next-race-label {
	color: rgba(255, 255, 255, 0.9);
	font-size: 22rpx;
	font-weight: 700;
	white-space: nowrap;
}
.next-race-divider {
	color: rgba(255, 255, 255, 0.4);
	font-size: 22rpx;
}
.next-race-time {
	min-width: 78rpx;
	text-align: center;
	color: #ffffff;
	font-size: 25rpx;
	font-weight: 900;
	font-variant-numeric: tabular-nums;
}
/* 胶囊左侧状态点:可投=绿、封盘=橙、等期次=灰 */
.pill-dot {
	width: 14rpx;
	height: 14rpx;
	border-radius: 50%;
	background: #2ecc71;
	box-shadow: 0 0 10rpx rgba(46, 204, 113, 0.9);
}
.next-race-pill.locked .pill-dot {
	background: #ffb020;
	box-shadow: 0 0 10rpx rgba(255, 176, 32, 0.9);
}
.next-race-pill.waiting .pill-dot {
	background: rgba(255, 255, 255, 0.5);
	box-shadow: none;
}
/* 期号行右侧 Resultados 入口(白底绿描边胶囊) */
.results-btn {
	display: inline-flex;
	align-items: center;
	gap: 8rpx;
	padding: 8rpx 20rpx;
	border-radius: 999rpx;
	border: 2rpx solid #0f7a43;
	background: #ffffff;
	color: #0f7a43;
	font-size: 24rpx;
	font-weight: 800;
}
.finish {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	height: 22rpx;
	z-index: 3;
	background-image:
		linear-gradient(45deg, #fff 25%, transparent 25%, transparent 75%, #fff 75%),
		linear-gradient(45deg, #fff 25%, #10182c 25%, #10182c 75%, #fff 75%);
	background-size: 22rpx 22rpx;
	background-position: 0 0, 11rpx 11rpx;
	opacity: 0.9;
}

/* ---------- 云朵:无限下飘,让赛道"活"起来(在飞机下层,不遮挡) ---------- */
.clouds {
	position: absolute;
	inset: 0;
	z-index: 1;
	pointer-events: none;
	overflow: hidden;
}
.cloud {
	position: absolute;
	top: -18%;
	transform: translateX(-50%);
	animation-name: cloudFall;
	animation-timing-function: linear;
	animation-iteration-count: infinite;
	will-change: top;
}
@keyframes cloudFall {
	from { top: -18%; }
	to   { top: 116%; }
}

/* ---------- 顶部距终点横幅(1000KM 递减,≤200 变 META 终点旗) ---------- */
.track-top {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	z-index: 4;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 8rpx 0;
	background: linear-gradient(180deg, rgba(6, 10, 22, 0.55), rgba(6, 10, 22, 0));
	pointer-events: none;
}
.top-label {
	font-size: 26rpx;
	font-weight: 900;
	color: #fff;
	letter-spacing: 1rpx;
	text-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.75);
}
.track-top.near .top-label {
	color: #17c98a;
	font-size: 30rpx;
}
.lanes {
	position: absolute;
	inset: 0;
	display: flex;
	z-index: 2;
}
.lane {
	position: relative;
	flex: 1;
}
/* 赛车皮肤:car_bg 的 4 条虚线正好把整幅宽度五等分(1080/5),车道容器满宽即对齐,与飞机同规则 */
/* 编号做成车道中央的水印,飞机往上飞会盖过它 */
.lane-num {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	font-size: 64rpx;
	font-weight: 900;
	color: rgba(255, 255, 255, 0.5);
	text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.55);
	pointer-events: none;
}

/* 开放航道:不画车道分隔线,飞机在通道里散开往上冲,名次按飞行高度 */

.plane-wrap {
	position: absolute;
	left: 50%;
	bottom: 0;
	transform: translateX(-50%);
	width: 72%;              /* 相对车道宽,避免 rpx 在 PC 上被放大失真 */
	will-change: bottom;
	z-index: 2;
}
.plane {
	position: relative;
	display: block;
	width: 100%;
	z-index: 2;
	filter: drop-shadow(0 4rpx 10rpx rgba(0, 0, 0, 0.45));
}
/* 领先者光晕:只给当前第一名,颜色跟车身(--glow 由 CAR_DEFS/PLANE_DEFS 的 color 注入:蓝/绿/紫/红/黄) */
.plane-wrap.leader .plane {
	filter: drop-shadow(0 0 8rpx var(--glow, #ffffff)) drop-shadow(0 0 18rpx var(--glow, #ffffff)) drop-shadow(0 4rpx 10rpx rgba(0, 0, 0, 0.45));
}
/* 尾焰:从机尾(下方)喷出朝下拖尾;比赛中才点火 + 抖动,领先的抖更快 */
.flame {
	position: absolute;
	left: 50%;
	top: 62%;
	transform: translateX(-50%);
	transform-origin: top center;
	width: 58%;
	z-index: 1;
	opacity: 0;
	transition: opacity 0.2s ease;
}
.flame.on {
	opacity: 0.95;
	animation: flameFlicker 0.16s infinite alternate;
}
.plane-wrap.leader .flame.on {
	animation-duration: 0.12s;
}
@keyframes flameFlicker {
	from { transform: translateX(-50%) scaleY(0.92); opacity: 0.82; }
	to   { transform: translateX(-50%) scaleY(1.18); opacity: 1; }
}
.plane-num {
	position: absolute;
	top: -30rpx;
	left: 50%;
	transform: translateX(-50%);
	font-size: 22rpx;
	font-weight: 900;
	color: #fff;
	text-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.7);
	z-index: 3;
}

/* ---------- 投注区 ---------- */
.panel {
	margin-top: 20rpx;
	background: var(--th-card, #0f1830);
	border: 2rpx solid var(--th-line, #21304f);
	border-radius: 18rpx;
	padding: 18rpx 18rpx 8rpx;
}
/* ══ 以下卡片体系整体复用 mobileBetStep2 的样式(类名一致,去掉 MP 相关) ══ */

.editor-card,
.amount-card {
	background: var(--th-dk-091823);
	border: 1px solid rgba(132, 172, 192, 0.2);
	border-radius: 16rpx;
	overflow: hidden;
}

.editor-card { margin-top: 20rpx; }
.amount-card { margin-top: 18rpx; }

/* 玩法选择行 */
.mode-select-row { display: flex; align-items: center; gap: 20rpx; min-height: 112rpx; margin: 18rpx 18rpx 24rpx; padding: 20rpx 22rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.22); border-radius: 20rpx; background: rgba(var(--th-accent-rgb), 0.06); box-sizing: border-box; }
.mode-select-icon { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 72rpx; height: 72rpx; border-radius: 50%; background: rgba(var(--th-accent-rgb), 0.14); }
.mode-select-text { flex: 1 1 auto; display: flex; flex-direction: column; gap: 4rpx; min-width: 0; }
.mode-select-label { color: rgba(var(--th-tx-rgb), 0.95); font-size: 30rpx; font-weight: 700; line-height: 1.25; }
.mode-select-hint { color: var(--th-accent); font-size: 27rpx; font-weight: 400; line-height: 1.2; }
.mode-select-action { flex: 0 0 auto; display: flex; align-items: center; gap: 4rpx; height: 60rpx; padding: 0 20rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.6); border-radius: 999rpx; color: var(--th-accent); font-size: 26rpx; font-weight: 700; }
.mode-select-arrow { display: flex; align-items: center; animation: modeArrowNudge 3s ease-in-out infinite; }
@keyframes modeArrowNudge {
	0%, 24%, 100% { transform: translateX(0); }
	6% { transform: translateX(8rpx); }
	12% { transform: translateX(0); }
	18% { transform: translateX(8rpx); }
}

/* 玩法信息卡 */
.mode-info-card { margin: 14rpx 18rpx; padding: 18rpx; border: 1px solid rgba(var(--th-accent-rgb), 0.2); border-radius: 10rpx; background: rgba(var(--th-accent-rgb), 0.055); }
.mode-info-head { display: flex; align-items: center; justify-content: space-between; gap: 14rpx; }
.mode-info-title { min-width: 0; color: var(--th-tx-strong); font-size: 26rpx; font-weight: 900; }
.mode-info-rate { display: inline-flex; align-items: center; justify-content: center; gap: 6rpx; flex-shrink: 0; padding: 6rpx 15rpx; border-radius: 999rpx; border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.45); background: rgba(var(--th-gold-rgb), 0.16); color: var(--th-gold); font-size: 21rpx; font-weight: 900; line-height: 1.3; white-space: nowrap; box-shadow: 0 3rpx 10rpx rgba(var(--th-gold-deep-rgb), 0.12); }
.mode-info-rate-icon { flex: none; }
.mode-info-description { display: block; margin-top: 13rpx; padding-left: 15rpx; border-left: 4rpx solid rgba(var(--th-accent-rgb), 0.72); color: rgba(var(--th-tx-rgb), 0.9); font-size: 23rpx; font-weight: 600; line-height: 1.55; text-align: left; }

/* 选择区外框 + 标题行 + 工具 */
.number-panel { margin: 0 18rpx 18rpx; padding: 16rpx; border: 1px solid rgba(148, 179, 194, 0.18); border-radius: 10rpx; background: rgba(var(--th-dk-020b12-rgb), 0.28); }
.number-panel-title-row { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; margin-bottom: 14rpx; padding: 3rpx 0; }
.position-title-wrap { display: flex; align-items: center; gap: 7rpx; min-width: 0; }
.editor-title { display: block; font-size: 25rpx; color: rgba(var(--th-tx-rgb), 0.95); }
.panel-tools { display: flex; align-items: center; gap: 26rpx; flex-shrink: 0; padding: 5rpx 0; }
.clear-number-btn { display: flex; align-items: center; gap: 7rpx; color: var(--th-accent); font-size: 26rpx; font-weight: 600; }
.clear-number-btn:active { opacity: 0.72; }
.random-fill-btn { display: flex; align-items: center; gap: 8rpx; border-radius: 5rpx; color: var(--th-accent); font-size: 26rpx; font-weight: 600; }
.random-fill-btn:active { opacity: 0.72; }
.random-fill-icon { display: flex; align-items: center; justify-content: center; line-height: 1; }
.random-fill-icon.spinning { animation: randomSpin 380ms linear; }
@keyframes randomSpin {
	from { transform: rotate(0deg); }
	to { transform: rotate(360deg); }
}

/* 名次 × 飞机 多选矩阵(格子样式对齐 step2 的 position-cell) */
.pos-grid { display: flex; flex-direction: column; gap: 14rpx; }
.pos-row { display: flex; align-items: center; gap: 14rpx; }
.pos-label { flex: 0 0 130rpx; font-size: 24rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.92); }
.pos-cars { display: flex; gap: 12rpx; flex: 1; min-width: 0; }
.pos-car {
	flex: 1;
	min-width: 0;
	height: 84rpx;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 4rpx;
	border-radius: 12rpx;
	border: 2rpx solid rgba(var(--th-ink-rgb), 0.14);
	background: rgba(var(--th-ink-rgb), 0.04);
	box-sizing: border-box;
	transition: border-color 160ms ease, background 160ms ease;
}
.pos-car text { font-size: 25rpx; font-weight: 800; color: var(--th-tx-strong); line-height: 1; }
.pos-car-dot { width: 12rpx; height: 12rpx; border-radius: 50%; }
/* 选中:浅绿底 + 绿框 + 绿字,右上角绿圆勾角标;圆点保持机色 */
.pos-car { position: relative; }
.pos-car.sel {
	background: rgba(var(--th-accent-rgb), 0.07);
	border-color: var(--th-accent);
}
.pos-car.sel text { color: var(--th-accent); font-weight: 900; }
/* 对决:已被另一侧选中的那台置灰不可选 */
.pos-car.dim { opacity: 0.35; pointer-events: none; }
.duel-label { flex-basis: 190rpx; }
/* 选齐后的摘要卡:浅绿底 + 绿描边 + 对勾,一句话确认押注方向 */
.duel-summary {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 12rpx;
	margin-top: 6rpx;
	padding: 18rpx 20rpx;
	border: 1rpx solid rgba(15, 122, 67, 0.35);
	border-radius: 16rpx;
	background: rgba(15, 122, 67, 0.1);
}
.duel-summary-text {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: center;
	gap: 8rpx;
	font-size: 25rpx;
	font-weight: 700;
	color: #0f5a33;
	text-align: center;
}
/* 摘要里的编号球:车色底白字,与结果列表的色球同款 */
.duel-ball {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 38rpx;
	height: 38rpx;
	border-radius: 50%;
	color: #ffffff;
	font-size: 20rpx;
	font-weight: 900;
	line-height: 1;
	box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.18);
}
/* 两行之间的 VS 徽标(红 V 蓝 S 双色 svg),带一点投影从浅底上立起来 */
.duel-vs {
	display: flex;
	justify-content: center;
	align-items: center;
	padding: 2rpx 0;
	filter: drop-shadow(0 2rpx 4rpx rgba(0, 0, 0, 0.18));
}
/* 结算卡的对决结果行 */
.duel-results {
	display: flex;
	flex-direction: column;
	gap: 10rpx;
	margin-top: 14rpx;
}
.duel-result {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 12rpx;
	padding: 12rpx;
	border-radius: 14rpx;
	border: 1rpx solid rgba(60, 70, 60, 0.12);
	background: #ffffff;
}
.duel-result-vs { font-size: 20rpx; font-weight: 800; color: #6a756a; }
.duel-result-tag { margin-left: 8rpx; font-size: 22rpx; font-weight: 900; color: #b3261e; }
.duel-result.hit { border-color: rgba(14, 122, 51, 0.4); background: #f1faf3; }
.duel-result.hit .duel-result-tag { color: #0e7a33; }

/* ── 组合卡(样式整体复用 mobileBetStep2 的 combo-*) ── */
.combo-section {
	margin-top: 14rpx;
	padding: 12rpx 4rpx 4rpx;
	border-top: 1px solid rgba(var(--th-tx-rgb), 0.08);
}
.combo-header { min-height: 54rpx; display: flex; align-items: center; justify-content: space-between; gap: 14rpx; }
.combo-header-left { display: flex; align-items: center; gap: 10rpx; color: rgba(var(--th-tx-rgb), 0.82); }
.combo-title { color: rgba(var(--th-tx-rgb), 0.82); font-size: 25rpx; }
.combo-count { display: flex; align-items: center; justify-content: center; min-width: 38rpx; height: 28rpx; padding: 0 10rpx; border-radius: 999rpx; background: rgba(var(--th-accent-rgb), 0.16); }
.combo-count text { color: var(--th-accent); font-size: 22rpx; font-weight: 900; line-height: 1; }
.combo-preview { display: flex; align-items: center; flex-wrap: wrap; gap: 12rpx; padding: 2rpx 2rpx 12rpx; }
.combo-preview .combo-preview-chip { flex: 0 0 auto; width: auto; padding: 0 20rpx; }
.combo-preview-more { flex-shrink: 0; display: flex; align-items: center; height: 56rpx; padding: 0 18rpx; border-radius: 8rpx; background: rgba(var(--th-blue-3-rgb), 0.12); border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.22); color: var(--th-blue-2); font-size: 24rpx; font-weight: 800; box-sizing: border-box; }
.combo-body { display: flex; flex-direction: column; gap: 10rpx; padding: 8rpx 0 4rpx; }
.combo-perm-scroll { max-height: 440rpx; }
.combo-perm-grid { display: flex; flex-wrap: wrap; gap: 12rpx; padding: 2rpx; }
.combo-perm-chip { display: flex; align-items: center; justify-content: center; flex: 0 0 calc((100% - 48rpx) / 5); min-width: 0; height: 56rpx; border-radius: 8rpx; background: rgba(var(--th-blue-3-rgb), 0.1); border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.18); box-sizing: border-box; }
.combo-perm-chip text { color: rgba(var(--th-tx-rgb), 0.82); font-size: 26rpx; font-weight: 800; line-height: 1; }
.pos-car-check {
	position: absolute;
	top: -10rpx;
	right: -10rpx;
	width: 34rpx;
	height: 34rpx;
	border-radius: 50%;
	background: #0a8f46;
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 2;
	box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.28);
}

/* 金额卡(无 MP) */
.amount-control { min-height: 92rpx; padding: 0 22rpx; display: flex; align-items: center; justify-content: space-between; gap: 18rpx; border-bottom: 1px solid rgba(var(--th-tx-rgb), 0.08); }
.amount-label { font-size: 25rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.95); }
.stepper { display: grid; grid-template-columns: 58rpx minmax(104rpx, 124rpx) 58rpx; align-items: center; gap: 10rpx; }
.stepper-btn {
	width: 58rpx;
	height: 58rpx;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	background: var(--th-icon-primary);
	touch-action: manipulation;
	-webkit-tap-highlight-color: transparent;
	user-select: none;
}
.stepper-btn text { color: #fff; font-size: 30rpx; font-weight: 800; }
.stepper-btn.disabled { pointer-events: none; background: rgba(var(--th-tx-rgb), 0.12); }
.stepper-btn.disabled text { color: rgba(var(--th-tx-rgb), 0.48); }
.stepper-value { min-width: 74rpx; color: var(--th-accent-14); font-size: 31rpx; font-weight: 800; text-align: center; }
.stepper-input { width: 100%; height: 58rpx; min-width: 0; padding: 0; border: 0; outline: 0; background: transparent; line-height: 58rpx; box-sizing: border-box; appearance: textfield; -moz-appearance: textfield; }
.stepper-input::-webkit-outer-spin-button,
.stepper-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }

/* 注数 · 赔率 = 可赢 三列 */
.prize-preview { display: grid; grid-template-columns: 1fr 30rpx 1fr 30rpx 1fr; align-items: center; padding: 20rpx 16rpx 24rpx; }
.prize-column { min-width: 0; text-align: center; }
.prize-column text { display: block; color: rgba(var(--th-tx-rgb), 0.75); font-size: 20rpx; }
.prize-column strong { display: block; margin-top: 6rpx; color: var(--th-tx-5); font-size: 23rpx; }
.prize-column.prize-total strong { color: var(--th-accent-13); }
.math-sign { color: rgba(var(--th-tx-rgb), 0.6); text-align: center; }

/* 追号行 */
.chase-line {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 14rpx;
	min-height: 84rpx;
	padding: 12rpx 22rpx;
	border-top: 1px solid rgba(var(--th-tx-rgb), 0.08);
}
.chase-label {
	flex-shrink: 0;
	font-size: 24rpx;
	font-weight: 700;
	color: rgba(var(--th-tx-rgb), 0.95);
}
.chase-chips {
	display: flex;
	gap: 10rpx;
	flex-wrap: wrap;
	justify-content: flex-end;
}
.chase-chip {
	min-width: 60rpx;
	height: 52rpx;
	padding: 0 14rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.35);
	color: var(--th-accent);
	font-size: 22rpx;
	font-weight: 800;
}
.chase-chip.sel {
	background: var(--th-accent);
	border-color: var(--th-accent);
	color: #fff;
}
.chase-active .chase-status {
	font-size: 23rpx;
	font-weight: 800;
	color: var(--th-accent);
}
.chase-cancel {
	flex-shrink: 0;
	padding: 10rpx 22rpx;
	border-radius: 999rpx;
	border: 1rpx solid rgba(var(--th-tx-rgb), 0.25);
	color: rgba(var(--th-tx-rgb), 0.8);
	font-size: 22rpx;
	font-weight: 700;
}

/* 底部投注栏(step2 同款) */
.bottom-bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 30;
	display: flex;
	flex-direction: column;
	gap: 12rpx;
	padding: 14rpx 18rpx calc(env(safe-area-inset-bottom) + 14rpx);
	background: rgba(var(--th-dk-040c14-rgb), 0.98);
	border-top: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
	backdrop-filter: blur(16px);
}
.bottom-main-row {
	display: grid;
	grid-template-columns: 1fr 1fr 1.95fr;
	min-height: 82rpx;
	overflow: hidden;
}
.bottom-stat {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	color: var(--th-accent);
	border-right: 1rpx solid rgba(var(--th-tx-rgb), 0.12);
}
.bottom-stat.dark { color: var(--th-tx); }
.bottom-num { font-size: 36rpx; font-weight: 900; line-height: 1; }
.bottom-num.white { color: var(--th-tx); }
.bottom-label { margin-top: 8rpx; color: rgba(var(--th-tx-rgb), 0.78); font-size: 20rpx; font-weight: 700; }
.play-btn {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10rpx;
	background: linear-gradient(180deg, #18df72 0%, #0eb85a 100%);
	color: var(--th-tx-strong);
	box-shadow: 0 -8rpx 28rpx rgba(var(--th-accent-rgb), 0.14);
	font-size: 34rpx;
	font-weight: 900;
}
.play-btn.disabled {
	background: rgba(var(--th-tx-rgb), 0.1);
	color: rgba(var(--th-tx-rgb), 0.54);
	box-shadow: none;
}



.overlay {
	position: fixed;
	inset: 0;
	z-index: 50;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 40rpx;
	background: rgba(6, 10, 20, 0.72);
}
/* ---- 玩法选择抽屉(样式同 mobileBetStep2 的 mode-sheet) ---- */
.sheet-mask {
	position: fixed;
	inset: 0;
	z-index: 60;
	display: flex;
	align-items: flex-end;
	background: rgba(6, 10, 20, 0.62);
	animation: sheetMaskIn 200ms ease both;
}
.sheet-mask.is-closing { pointer-events: none; animation: sheetMaskOut 240ms ease both; }
.sheet-mask.is-closing .mode-sheet { animation: sheetDown 240ms cubic-bezier(0.4, 0, 1, 1) both; }
@keyframes sheetMaskIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes sheetMaskOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes sheetUp { from { transform: translate3d(0, 100%, 0); } to { transform: translate3d(0, 0, 0); } }
@keyframes sheetDown { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(0, 100%, 0); } }
.mode-sheet { position: relative; width: 100%; max-height: 86vh; background: var(--th-card); border: 1rpx solid rgba(var(--th-steel-rgb), 0.18); border-bottom: none; border-radius: 24rpx 24rpx 0 0; overflow: hidden; animation: sheetUp 220ms ease both; }
.sheet-handle { width: 72rpx; height: 7rpx; margin: 18rpx auto 26rpx; border-radius: 8rpx; background: rgba(var(--th-tx-rgb), 0.25); }
.mode-sheet .sheet-handle { margin-bottom: 62rpx; }
.mode-sheet-close { position: absolute; top: 8rpx; right: 24rpx; z-index: 3; padding: 8rpx; }
.sheet-title-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10rpx; padding: 0 20rpx; margin-bottom: 28rpx; }
.sheet-title { display: block; text-align: center; color: var(--th-tx); font-size: 28rpx; font-weight: 900; }
.mode-list { max-height: 62vh; border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.12); }
.mode-option { display: flex; align-items: center; justify-content: space-between; gap: 20rpx; min-height: 94rpx; padding: 14rpx 36rpx; background: rgba(var(--th-ink-rgb), 0.03); border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12); box-sizing: border-box; }
.mode-option.disabled { opacity: 0.55; }
.mode-text { display: flex; flex-direction: column; gap: 6rpx; min-width: 0; }
.mode-title { color: var(--th-tx-soft-2); font-size: 27rpx; font-weight: 600; }
.mode-desc { color: var(--th-tx); font-size: 25rpx; font-weight: 600; line-height: 1.4; }
.mode-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10rpx; }
.mode-reco-tag { display: inline-flex; align-items: center; gap: 6rpx; height: 38rpx; padding: 0 16rpx 0 11rpx; border-radius: 999rpx; background: linear-gradient(135deg, var(--th-accent), var(--th-accent-2)); box-shadow: 0 3rpx 10rpx rgba(var(--th-accent-rgb), 0.32); }
.mode-reco-icon { flex-shrink: 0; }
.mode-reco-text { color: #fff; font-size: 23rpx; font-weight: 950; letter-spacing: 0.04em; line-height: 1; }
.mode-soon { color: rgba(var(--th-tx-rgb), 0.55); font-size: 21rpx; font-weight: 700; }
.mode-radio { flex: 0 0 38rpx; display: flex; align-items: center; justify-content: center; width: 38rpx; height: 38rpx; padding: 0; border: 5rpx solid var(--th-accent); border-radius: 50%; box-sizing: border-box; line-height: 0; overflow: hidden; }
.mode-radio.active { background: var(--th-accent); }

/* ---- 规则弹窗(复用 mode-sheet 骨架;入口:信息卡 ? / 玩法抽屉 Reglas) ---- */
.mode-info-title-wrap { display: inline-flex; align-items: center; gap: 8rpx; min-width: 0; }
.mode-info-help { display: flex; align-items: center; justify-content: center; width: 44rpx; height: 44rpx; margin: -6rpx; line-height: 0; }
.sheet-rules-link { justify-self: end; display: inline-flex; align-items: center; gap: 6rpx; height: 44rpx; padding: 0 18rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.4); border-radius: 999rpx; background: rgba(var(--th-accent-rgb), 0.08); color: var(--th-accent); font-size: 23rpx; font-weight: 800; line-height: 1; }
.rules-mask { z-index: 70; }
.rules-list { max-height: 70vh; padding: 0 32rpx; border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.12); box-sizing: border-box; }
.rules-section { padding: 26rpx 0 22rpx; border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12); }
.rules-section:last-of-type { border-bottom: none; }
.rules-section-title { display: block; margin-bottom: 18rpx; color: var(--th-accent); font-size: 24rpx; font-weight: 900; letter-spacing: 0.05em; text-transform: uppercase; }
.rules-play { margin-bottom: 26rpx; }
.rules-play:last-child { margin-bottom: 0; }
.rules-play-head { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.rules-play-title { color: var(--th-tx-strong); font-size: 26rpx; font-weight: 900; }
.rules-play-odds { padding: 3rpx 14rpx; border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.45); border-radius: 999rpx; background: rgba(var(--th-gold-rgb), 0.16); color: var(--th-gold); font-size: 20rpx; font-weight: 900; line-height: 1.4; }
.rules-play-desc { display: block; color: rgba(var(--th-tx-rgb), 0.88); font-size: 23rpx; font-weight: 600; line-height: 1.55; }
/* 示例句:浅底圆角条,文本段与车色球(duel-ball 同款)行内混排 */
.rules-example { display: flex; flex-wrap: wrap; align-items: center; gap: 6rpx; margin-top: 12rpx; padding: 12rpx 16rpx; border-radius: 10rpx; background: rgba(var(--th-accent-rgb), 0.07); }
.rules-example-text { color: rgba(var(--th-tx-rgb), 0.82); font-size: 22rpx; font-weight: 600; line-height: 1.5; }
.rules-ball { width: 34rpx; height: 34rpx; font-size: 19rpx; flex-shrink: 0; }
.rules-odds-table { border: 1rpx solid rgba(var(--th-steel-rgb), 0.18); border-radius: 12rpx; overflow: hidden; }
.rules-odds-row { display: flex; align-items: center; justify-content: space-between; padding: 16rpx 20rpx; border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12); background: rgba(var(--th-ink-rgb), 0.03); }
.rules-odds-row:last-child { border-bottom: none; }
.rules-odds-name { color: var(--th-tx); font-size: 24rpx; font-weight: 700; }
.rules-odds-value { color: var(--th-gold); font-size: 24rpx; font-weight: 900; }
.rules-note { display: block; margin-top: 12rpx; color: rgba(var(--th-tx-rgb), 0.62); font-size: 21rpx; font-weight: 600; line-height: 1.5; }
.rules-bullet { display: flex; align-items: flex-start; gap: 12rpx; margin-bottom: 12rpx; }
.rules-bullet:last-child { margin-bottom: 0; }
.rules-bullet-dot { flex-shrink: 0; width: 10rpx; height: 10rpx; margin-top: 13rpx; border-radius: 50%; background: var(--th-accent); }
.rules-bullet-text { color: rgba(var(--th-tx-rgb), 0.88); font-size: 23rpx; font-weight: 600; line-height: 1.55; }

/* Resultados 历史弹层:底部抽屉,与结算卡同一套米白底。
   展开/收起过渡:遮罩淡入淡出 + 抽屉从底部滑上/滑下(.show 切换,时长与 JS 的 RESULTS_ANIM_MS 一致) */
.results-overlay {
	align-items: flex-end;
	padding: 0;
	opacity: 0;
	transition: opacity 320ms ease;
}
.results-overlay.show {
	opacity: 1;
}
.results-overlay .results-sheet {
	transform: translateY(100%);
	transition: transform 320ms cubic-bezier(0.22, 0.9, 0.3, 1);
}
.results-overlay.show .results-sheet {
	transform: translateY(0);
}
.results-sheet {
	width: 100%;
	height: 94vh;
	max-height: 94vh;
	display: flex;
	flex-direction: column;
	background: #fdfbf3;
	border-radius: 28rpx 28rpx 0 0;
	padding: 24rpx 24rpx calc(24rpx + env(safe-area-inset-bottom));
	box-shadow: 0 -16rpx 48rpx rgba(0, 0, 0, 0.3);
}
.results-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding-bottom: 16rpx;
}
.results-title {
	font-size: 30rpx;
	font-weight: 900;
	color: #1f3d2b;
}
.results-close {
	width: 56rpx;
	height: 56rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: rgba(31, 61, 43, 0.08);
}
.results-list {
	flex: 1;
	min-height: 0;
	height: calc(94vh - 560rpx);
}
.results-chip {
	width: 42rpx;
	height: 42rpx;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #ffffff;
	font-size: 22rpx;
	font-weight: 900;
	line-height: 1;
}
.results-chip.first {
	box-shadow: 0 0 0 4rpx #f5c400;
}
.results-empty {
	padding: 60rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: rgba(31, 61, 43, 0.55);
}
.results-foot {
	padding: 22rpx 0 10rpx;
	text-align: center;
	font-size: 22rpx;
	color: rgba(31, 61, 43, 0.55);
}
/* ---- 走势表(结果页 Tendencia 同构,米白底配色) ---- */
.rt-tabs {
	display: flex;
	align-items: center;
	gap: 10rpx;
	padding: 2rpx 0 14rpx;
}
.rt-tab {
	height: 52rpx;
	padding: 0 22rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 10rpx;
	border: 1rpx solid rgba(31, 61, 43, 0.12);
	background: rgba(31, 61, 43, 0.05);
	color: rgba(31, 61, 43, 0.75);
	font-size: 22rpx;
	font-weight: 900;
}
.rt-tab.active {
	background: #0f7a43;
	border-color: #0f7a43;
	color: #ffffff;
}
.rt-count {
	margin-left: auto;
	font-size: 20rpx;
	font-weight: 700;
	color: rgba(31, 61, 43, 0.55);
}
.rt-zone {
	flex: 1;
	min-height: 0;
	display: flex;
	flex-direction: column;
	border: 1rpx solid rgba(31, 61, 43, 0.1);
	border-radius: 12rpx;
	overflow: hidden;
	background: #fdfbf3;
}
.rt-y {
	flex: 1;
	min-height: 0;
	height: calc(94vh - 440rpx);
}
.rt-table {
	min-width: 100%;
}
.rt-head,
.rt-row,
.rt-foot-row {
	display: grid;
	grid-template-columns: 190rpx repeat(5, 100rpx);
	align-items: center;
	min-height: 64rpx;
	border-bottom: 1rpx solid rgba(31, 61, 43, 0.08);
}
.rt-head {
	position: sticky;
	top: 0;
	z-index: 8;
	min-height: 60rpx;
	background: #f3f1e6;
}
.rt-row {
	position: relative;
	background: #fdfbf3;
}
.rt-row.latest {
	background: rgba(15, 122, 67, 0.08);
}
.rt-issue {
	display: flex;
	align-items: center;
	height: 100%;
	padding-left: 14rpx;
	color: #1f3d2b;
	font-size: 20rpx;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
}
.rt-issue.foot {
	font-size: 18rpx;
	line-height: 1.15;
	color: rgba(31, 61, 43, 0.8);
}
.rt-cell {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	height: 64rpx;
	overflow: visible;
}
.rt-cell.head {
	height: 60rpx;
}
.rt-head-chip {
	width: 40rpx;
	height: 40rpx;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #ffffff;
	font-size: 20rpx;
	font-weight: 900;
	line-height: 1;
}
.rt-point {
	position: relative;
	z-index: 3;
	width: 42rpx;
	height: 42rpx;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #ffffff;
	font-size: 21rpx;
	font-weight: 900;
	line-height: 1;
	box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.18);
}
.rt-miss {
	position: relative;
	z-index: 2;
	color: rgba(31, 61, 43, 0.45);
	font-size: 19rpx;
	font-weight: 800;
}
.rt-cell.critical .rt-miss {
	color: #e0392f;
}
.rt-line {
	position: absolute;
	left: 50%;
	top: 50%;
	z-index: 1;
	height: 3rpx;
	border-radius: 999rpx;
	background: rgba(15, 122, 67, 0.5);
	transform-origin: left center;
}
.rt-foot {
	border-top: 2rpx solid rgba(31, 61, 43, 0.14);
	background: #f3f1e6;
}
.rt-foot-row {
	min-height: 48rpx;
}
.rt-foot-row:last-child {
	border-bottom: 0;
}
.rt-cell.foot {
	height: 48rpx;
	color: #1f3d2b;
	font-size: 19rpx;
	font-weight: 800;
}
.rt-cell.foot.critical {
	color: #e0392f;
}
.rt-cell.foot.top {
	color: #0f7a43;
	font-weight: 900;
}
/* Orden 列表:左列期号+时间两行;行高随之加大,号码球与底部统计同列对齐 */
.rt-row.order {
	min-height: 80rpx;
}
.rt-row.order .rt-cell {
	height: 80rpx;
}
.rt-issue.col {
	flex-direction: column;
	align-items: flex-start;
	justify-content: center;
	gap: 4rpx;
}
.rt-period {
	font-size: 20rpx;
	font-weight: 800;
	color: #1f3d2b;
	line-height: 1.1;
	font-variant-numeric: tabular-nums;
}
.rt-time {
	font-size: 18rpx;
	font-weight: 700;
	color: rgba(31, 61, 43, 0.55);
	line-height: 1.1;
	font-variant-numeric: tabular-nums;
}
.rt-pos-label {
	font-size: 20rpx;
	font-weight: 900;
	color: rgba(31, 61, 43, 0.7);
}
.rt-issue.foot {
	gap: 8rpx;
}
.rt-car-name {
	font-size: 18rpx;
	font-weight: 800;
	color: rgba(31, 61, 43, 0.8);
}
.rt-foot-row.head {
	background: #ece9dc;
}
.rt-head-chip.small {
	width: 34rpx;
	height: 34rpx;
	font-size: 18rpx;
}
/* 结算卡:米白纸感底(参考稿),深绿点睛 */
.result-card {
	width: 100%;
	max-width: 620rpx;
	background: #fdfbf3;
	border-radius: 28rpx;
	padding: 30rpx 28rpx 28rpx;
	text-align: center;
	box-shadow: 0 24rpx 60rpx rgba(0, 0, 0, 0.35);
}
.rf-chip {
	display: inline-flex;
	align-items: center;
	padding: 8rpx 22rpx;
	border-radius: 999rpx;
	border: 1rpx solid rgba(14, 122, 51, 0.35);
	background: rgba(14, 122, 51, 0.08);
	color: #0e7a33;
	font-size: 20rpx;
	font-weight: 900;
	letter-spacing: 2rpx;
}
.rf-title {
	display: block;
	margin-top: 14rpx;
	color: #21261f;
	font-size: 36rpx;
	font-weight: 900;
}
.rf-sub {
	display: block;
	margin-top: 6rpx;
	color: rgba(60, 70, 60, 0.62);
	font-size: 23rpx;
	font-weight: 600;
}
.rf-divider {
	display: flex;
	align-items: center;
	gap: 16rpx;
	margin: 22rpx 0 18rpx;
	color: #3c4a3c;
	font-size: 24rpx;
	font-weight: 800;
}
.rf-divider-line {
	flex: 1;
	height: 2rpx;
	background: rgba(14, 122, 51, 0.22);
}

/* 前三名领奖台:飞机图替代奖牌,冠军金框高亮 */
.podium {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 14rpx;
}
.podium-card {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8rpx;
	padding: 18rpx 10rpx 16rpx;
	border-radius: 18rpx;
	border: 2rpx solid rgba(60, 70, 60, 0.14);
	background: #ffffff;
}
.podium-card.p1 {
	border-color: #e5b53a;
	background: #fffaea;
	box-shadow: 0 6rpx 18rpx rgba(229, 181, 58, 0.25);
}
.podium-card.p2 { border-color: rgba(140, 150, 160, 0.45); }
.podium-card.p3 { border-color: rgba(196, 132, 60, 0.45); }
.podium-card.hit { box-shadow: 0 0 0 4rpx rgba(14, 122, 51, 0.25); }
.podium-rank {
	font-size: 26rpx;
	font-weight: 950;
	color: #21261f;
}
.podium-card.p1 .podium-rank { color: #b8860b; }
.podium-plane {
	width: 96rpx;
	height: 84rpx;
}
.podium-chip {
	min-width: 40rpx;
	height: 40rpx;
	padding: 0 8rpx;
	border-radius: 10rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 22rpx;
	font-weight: 900;
	color: #ffffff;
	text-shadow: 0 1rpx 3rpx rgba(0, 0, 0, 0.3);
}
.podium-name {
	font-size: 22rpx;
	font-weight: 800;
	color: #3c4a3c;
}

/* 4/5 名压缩行 */
.minor-row {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 0;
	margin-top: 14rpx;
	padding: 14rpx 10rpx;
	border-radius: 14rpx;
	border: 1rpx solid rgba(60, 70, 60, 0.12);
	background: #ffffff;
}
.minor-item {
	flex: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10rpx;
}
.minor-item + .minor-item {
	border-left: 1rpx solid rgba(60, 70, 60, 0.14);
}
.minor-item.hit .minor-name { color: #0e7a33; font-weight: 900; }
.minor-rank {
	font-size: 24rpx;
	font-weight: 900;
	color: #21261f;
}
.minor-chip {
	min-width: 36rpx;
	height: 36rpx;
	padding: 0 6rpx;
	border-radius: 8rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 20rpx;
	font-weight: 900;
	color: #ffffff;
	text-shadow: 0 1rpx 3rpx rgba(0, 0, 0, 0.3);
}
.minor-name {
	font-size: 22rpx;
	font-weight: 700;
	color: #3c4a3c;
}

.rf-dashed {
	margin: 20rpx 0 14rpx;
	border-top: 2rpx dashed rgba(60, 70, 60, 0.2);
}
.rf-next {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 8rpx;
	color: #3c4a3c;
	font-size: 24rpx;
	font-weight: 700;
}
.rf-btn {
	margin-top: 18rpx;
	height: 92rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 18rpx;
	background: linear-gradient(180deg, #12854a 0%, #0a6b39 100%);
	color: #ffffff;
	font-size: 32rpx;
	font-weight: 900;
	box-shadow: 0 10rpx 22rpx rgba(10, 107, 57, 0.3);
}
.rf-btn:active { opacity: 0.85; }
</style>
