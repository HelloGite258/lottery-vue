<template>
	<view :class="['manual-page', { 'manual-page--solo': soloMode }]" @touchstart.capture="noteUserActivity" @mousedown.capture="noteUserActivity">
		<!-- 固定头部:抽成公用 play-page-header(赛车等玩法页共用,防样式漂移)。
		     原右上角"手动/机选切换"已下线,如需恢复可用组件的 #right 插槽塞回来 -->
		<play-page-header
			:title="headerTitle"
			:subtitle="headerSubtitle"
			:countdown="headerCountdownVisible"
			:urgent="headerCountdownUrgent"
			:warning="headerCountdownVisible"
			:closed="headerClosedVisible"
			:no-back="soloMode"
			:record-text="soloMode ? $t('racing.results') : ''"
			:show-history="!soloMode"
			@back="finishOrBack"
			@records="onHeaderRecords"
			@history="openDrawHistory"
		/>

		<scroll-view scroll-y class="manual-scroll">
			<view :class="['manual-content', { 'manual-content--solo': soloMode }]">
				<!-- 快频模式(?game=,如 TRIS_FAST):场次多选换成 上期开奖小卡片(期号/倒计时固定头部已有,不重复) -->
				<view v-if="isFastGame" class="fast-strip">
					<!-- 开奖记录入口收进卡片:整卡可点,球排上方右对齐的 Resultados 链接作可点提示(94vh 抽屉:期次列表 + 各位置走势 + MP 走势) -->
					<view :class="['fast-last-card', { flash: lastResultFlash, drawing: fastCardBusy }]" @tap="fastResultsOpen = true">
						<view class="fast-last-info">
							<text class="fast-last-label">{{ fastCardBusy ? $t('bet.fast.drawing') : $t('bet.fast.lastResult') }}</text>
							<text class="fast-last-period">{{ fastCardPeriodText }}</text>
						</view>
						<view class="fast-last-right">
							<view class="fast-results-link">
								<svg-icon name="history" :size="26" color="var(--th-accent)" />
								<text>{{ $t('racing.results') }}</text>
								<uni-icons type="right" size="13" color="var(--th-accent)"></uni-icons>
							</view>
							<view class="fast-last-balls">
								<text
									v-for="(d, di) in fastCardDigits"
									:key="'fd' + di"
									:class="['fast-ball', {
										rolling: fastCardState === 'revealing' && !fastRevealSettled[di],
										pop: fastCardState === 'revealing' && fastRevealSettled[di]
									}]"
								>{{ d }}</text>
								<text class="fast-mp-label">MP</text>
								<text :class="['fast-mp-mark', fastCardBusy ? 'pending' : (lastResult && lastResult.mp ? 'win' : 'lose')]">{{ fastCardBusy ? '–' : (lastResult && lastResult.mp ? '✓' : '×') }}</text>
							</view>
						</view>
					</view>
				</view>
				<!-- 独立落地页(solo):期次条隐藏,自动锁定最近开放一期(applyScheduleData 的 solo 分支) -->
				<view v-if="!isFastGame && !soloMode && sessions.length" class="session-strip">
					<view class="section-title-line session-title-line">
						<view class="line"></view>
						<text class="section-title">{{ $t('bet.mobileStep.selectDraws') }}</text>
						<view class="line"></view>
					</view>
					<scroll-view ref="sessionHscroll" scroll-x enhanced :show-scrollbar="false" :class="['session-scroll', { 'is-dragging': hScrollDragging === 'sessionHscroll' }]">
						<view class="session-tabs">
							<view
								v-for="s in sessions"
								:key="s.key"
								:id="'s2tab-' + s.key"
								:class="['session-tab', { active: selectedKeys.indexOf(s.key) !== -1, closed: isSessionClosed(s) }]"
								@tap="selectSession(s)"
							>
								<view v-if="selectedKeys.indexOf(s.key) !== -1 && !isSessionClosed(s)" class="session-check-corner">
									<uni-icons type="checkmarkempty" size="11" color="#cfa346"></uni-icons>
								</view>
								<text v-if="isSessionClosed(s)" class="session-closed-label">{{ $t('bet.mobileStep.closed') }}</text>
								<text class="tab-date">{{ s.date }}</text>
								<text class="tab-time">{{ s.time }}</text>
								<text class="tab-name">{{ s.label }}</text>
								<text class="tab-sub">#{{ s.sublabel }}</text>
							</view>
							<view v-if="sessions.length" class="session-tab-arrow">
								<uni-icons type="right" size="16" color="rgba(var(--th-tx-rgb), 0.35)"></uni-icons>
							</view>
						</view>
					</scroll-view>
				</view>
				<!-- solo 落地页:选号卡上方的「我的注单」入口(右侧抽屉),未登录先走快捷注册弹窗 -->
				<view v-if="soloMode" class="solo-records-bar" @tap="openSoloRecords">
					<uni-icons type="calendar" size="16" color="var(--th-accent)"></uni-icons>
					<text>{{ $t('bet.betRecords') }}</text>
					<uni-icons type="right" size="13" color="var(--th-accent)"></uni-icons>
				</view>
				<view v-if="!isFastGame" class="official-results-bar" @tap="openOfficialResults">
					<text class="official-results-text">{{ $t('resultsPage.officialSourceTitle') }}</text>
					<view class="official-results-go">
						<text>{{ $t('resultsPage.officialSourceAction') }}</text>
						<uni-icons type="right" size="12" color="#cfa346"></uni-icons>
					</view>
				</view>
				<view ref="ticketTransitionViewport" class="ticket-transition-viewport">
				<view ref="ticketEditorStage" :key="ticketTransitionKey" :class="['ticket-editor-stage', ticketTransitionClass]" :style="ticketEditorStyle">
				<view class="editor-card">
					<view v-if="!soloMode" class="mode-hscroll">
						<view :class="['mode-hscroll-row', { 'is-tile-row': allTileEntries }]">
							<view
								v-for="entry in horizontalModeEntries"
								:key="'hmode-' + entry.key"
								:id="modeChipId(entry.key)"
								:class="['mode-chip', { active: isSheetEntryActive(entry), 'is-tile': isTileEntry(entry) }]"
								@tap="onModeHscrollTap(entry)"
							>
								<text class="mode-chip-label">{{ chipLabel(entry) }}</text>
							</view>
						</view>
					</view>

					<view v-if="!soloMode" class="mode-info-card">
						<view class="mode-info-head">
							<text class="mode-info-title">{{ currentPlayTitle }}</text>
							<!-- 金币图标 + 最高倍率：与快捷投注区同一套样式 -->
							<view v-if="formatRate(getModeDisplayRate(currentMode))" class="mode-info-rate">
								<svg-icon name="coins" :size="26" color="var(--th-gold-deep)" class="mode-info-rate-icon" />
								<text>{{ formatRate(getModeDisplayRate(currentMode)) }}</text>
							</view>
						</view>
						<text v-if="currentMode && currentMode.desc" class="mode-info-description">{{ currentMode.desc }}</text>
					</view>

					<view v-if="!advType" class="number-panel">
						<view class="number-panel-title-row">
							<view class="position-title-wrap" @tap.stop="positionHelpVisible = true">
								<uni-icons type="help" size="20" :color="positionInsufficient ? '#ff3b4d' : 'var(--th-accent)'"></uni-icons>
								<text :key="'editor-title-' + warningShakeTick" :class="['editor-title', { warn: positionInsufficient, shake: warningShakeTick > 0 }]">{{ flexiblePositionPlay ? $t('bet.posSelectAtLeast', { n: 1 }) : $t('bet.posSelectN', { n: modeCount }) }}</text>
							</view>
							<view class="clear-number-btn" @tap="clearCurrentTicket">
								<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
								<text>{{ $t('bet.clear') }}</text>
							</view>
						</view>
						<view class="position-row">
							<view
								v-for="position in positionBoxes"
								:key="'position-' + position.idx"
								:class="['position-cell', { active: activePositions.indexOf(position.idx) !== -1, locked: !positionEditable }]"
								@tap="togglePosition(position.idx)"
							>
								<text>{{ position.label }}</text>
							</view>
						</view>
						<view class="panel-tools panel-tools--row">
							<!-- 两位数玩法:前二保留快捷/传统切换;后二固定快捷网格,不再展示切换 -->
							<view v-if="pairQuickEligible && !isBack2Play && !isFront2Play" class="pair-tab-group">
								<view :class="['pair-tab', { active: pairQuickActive }]" @tap="setPairTab('quick')">
									<text>{{ $t('bet.pairTabQuick') }}</text>
								</view>
								<view :class="['pair-tab', { active: !pairQuickActive }]" @tap="setPairTab('manual')">
									<text>{{ $t('bet.pairTabManual') }}</text>
								</view>
							</view>
							<view class="random-fill-btn" @tap="onRandomFillTap">
								<view :class="['random-fill-icon', { spinning: randomSpinning }]">
									<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
								</view>
								<text>{{ $t('bet.mobileStep.automatic') }}</text>
							</view>
						</view>
						<!-- 快捷:00-99 网格多选(选中数即注数,金额栏照常按注数倍乘) -->
						<template v-if="pairQuickActive">
							<view class="adv-quick-row adv-quick-row--after-tools">
								<view class="adv-quick-btn" @tap="pairQuickFill('all')"><text>{{ $t('bet.quickAll') }}</text></view>
								<view class="adv-quick-btn" @tap="pairQuickFill('big')"><text>{{ $t('bet.quickBig') }}</text></view>
								<view class="adv-quick-btn" @tap="pairQuickFill('small')"><text>{{ $t('bet.quickSmall') }}</text></view>
								<view class="adv-quick-btn" @tap="pairQuickFill('odd')"><text>{{ $t('bet.quickOdd') }}</text></view>
								<view class="adv-quick-btn" @tap="pairQuickFill('even')"><text>{{ $t('bet.quickEven') }}</text></view>
							</view>
							<view class="pair-grid">
								<view
									v-for="pairNum in pairQuickNumbers"
									:key="'pq-' + pairNum"
									:class="['pair-cell', { active: currentQuickPairs.indexOf(pairNum) !== -1 }]"
									@tap="togglePairNumber(pairNum)"
								>
									<text>{{ pairNum }}</text>
								</view>
							</view>
							<view class="pair-grid-foot">
								<text>{{ $t('bet.pairQuickSelected', { n: currentQuickPairs.length }) }}</text>
							</view>
						</template>
						<!-- 任一:与任二快捷同款格子,0-9 多选,每个数字一注 -->
						<template v-else-if="last1QuickActive">
							<view class="pair-grid pair-grid--single">
								<view
									v-for="digit in singleQuickDigits"
									:key="'sq-' + digit"
									:class="['pair-cell', 'pair-cell--single', { active: currentSingleDigits.indexOf(digit) !== -1 }]"
									@tap="toggleSingleDigit(digit)"
								>
									<text>{{ digit }}</text>
								</view>
							</view>
							<view class="pair-grid-foot">
								<text>{{ $t('bet.pairQuickSelected', { n: currentSingleDigits.length }) }}</text>
							</view>
						</template>
						<view v-if="!pairQuickActive && !singleQuickActive" class="number-slots">
							<view
								v-for="position in positionBoxes"
								:key="'slot-' + position.idx"
								:class="['number-slot', {
									active: activePositions.indexOf(position.idx) !== -1 && activeSlotIndex === position.idx,
									filled: activePositions.indexOf(position.idx) !== -1 && currentTicket.numbers[position.idx] !== null,
									disabled: activePositions.indexOf(position.idx) === -1
								}]"
								@tap="setActiveSlot(position.idx)"
							>
								<text>{{ activePositions.indexOf(position.idx) === -1 ? '×' : (currentTicket.numbers[position.idx] !== null ? currentTicket.numbers[position.idx] : '') }}</text>
							</view>
						</view>
						<!-- 一位数玩法(前一):键盘即多选面板;其他玩法维持逐位输入。任一走上方 pair-grid -->
						<view v-if="!pairQuickActive && !last1QuickActive" :class="['number-pad', { 'single-quick': singleQuickActive }]">
							<view v-for="row in digitRows" :key="'digit-row-' + row[0]" class="number-pad-row">
								<view
									v-for="digit in row"
									:key="digit"
									:class="['number-pad-key', {
										disabled: !singleQuickActive && validDigitsForSlot && !validDigitsForSlot.has(digit),
										active: singleQuickActive && currentSingleDigits.indexOf(digit) !== -1
									}]"
									@tap="singleQuickActive ? toggleSingleDigit(digit) : tapDigit(digit)"
								>
									<text>{{ digit }}</text>
								</view>
							</view>
						</view>
						<view v-if="singleQuickActive && !last1QuickActive" class="pair-grid-foot">
							<text>{{ $t('bet.pairQuickSelected', { n: currentSingleDigits.length }) }}</text>
						</view>
<!--						<view class="quick-select-entry" @tap="quickSelectVisible = true">-->
<!--							<view class="quick-select-entry-main">-->
<!--								<view class="quick-select-entry-copy">-->
<!--									<text class="quick-select-entry-kicker">{{ $t('bet.quickSelectTrigger') }}</text>-->
<!--									<view class="quick-select-current-pill">-->
<!--										<text class="quick-select-current-text">{{ activeQuickSelectOption.title }}</text>-->
<!--										<uni-icons type="bottom" size="13" color="rgba(var(--th-accent-rgb), 0.86)"></uni-icons>-->
<!--									</view>-->
<!--								</view>-->
<!--								<text class="quick-select-entry-desc">{{ $t('bet.quickSelectDesc') }}</text>-->
<!--							</view>-->
<!--							<view class="quick-select-generate" @tap.stop="generateQuickSelection">-->
<!--								<text>{{ $t('bet.quickGenerate') }}</text>-->
<!--							</view>-->
<!--						</view>-->
					</view>

					<view v-if="advType" class="advanced-panel">
						<!-- 龙虎：子玩法选择行上方的标题 + 清空 -->
						<view v-if="advType === 'DRAGON_TIGER' && subModeSiblings.length > 1" class="adv-head">
							<text class="adv-hint">{{ $t('bet.choosePlayMode') }}</text>
							<view class="clear-number-btn" @tap="clearCurrentTicket">
								<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
								<text>{{ $t('bet.clear') }}</text>
							</view>
						</view>
						<!-- 聚合玩法（胆拖/龙虎/复式）：先选子玩法 -->
						<view v-if="showSubModeRow" class="adv-tier-row adv-submode-row">
							<view
								v-for="sub in subModeSiblings"
								:key="'submode-' + sub.key"
								:class="['adv-tier', { active: currentMode && currentMode.key === sub.key }]"
								@tap="selectMode(sub)"
							>
								<text class="adv-tier-n adv-submode-label">{{ subModeShortLabel(sub) }}</text>
							</view>
						</view>
						<!-- 各玩法的机选/清空按钮已内嵌到自身提示行（清空在首行右侧、机选在信息行右侧），不再有独立工具行 -->
						<!-- SUM / SPAN / SUM_BSOE：先选定位，再选和值/属性 -->
						<template v-if="advType === 'SUM'">
							<view class="adv-head">
								<view class="adv-hint-wrap" @tap.stop="positionHelpVisible = true">
									<uni-icons type="help" size="20" color="var(--th-accent)"></uni-icons>
									<text class="adv-hint">{{ $t('bet.posSelectSum') }}</text>
								</view>
								<view class="clear-number-btn" @tap="clearCurrentTicket">
									<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
									<text>{{ $t('bet.clear') }}</text>
								</view>
							</view>
							<view class="adv-pos-row">
								<view
									v-for="box in positionBoxes"
									:key="'adv-pos-' + box.idx"
									:class="['adv-pos-cell', { active: currentTicket.advPositions.indexOf(box.idx) !== -1 }]"
									@tap="advTogglePosition(box.idx)"
								>
									<text>{{ box.label }}</text>
								</view>
							</view>
							<view class="adv-select-all-row">
								<view class="adv-select-all" @tap="toggleSelectAllSum">
									<view :class="['adv-check', { checked: isAllSumSelected }]">
										<uni-icons v-if="isAllSumSelected" type="checkmarkempty" size="13" color="var(--bet-on-gold)"></uni-icons>
									</view>
									<text>{{ $t('bet.selectAllBetItems') }}</text>
								</view>
								<view class="random-fill-btn" @tap="onRandomFillTap">
									<view :class="['random-fill-icon', { spinning: randomSpinning }]">
										<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
									</view>
									<text>{{ $t('bet.mobileStep.automatic') }}</text>
								</view>
							</view>
							<view v-if="!sumActiveItem" class="adv-empty">
								<text>{{ $t('bet.posSelectSum') }}</text>
							</view>
							<view v-else-if="isSumAttrMode" class="adv-chip-grid">
								<view
									v-for="cell in sumChildList"
									:key="cell.value"
									:class="['adv-chip', { active: currentTicket.advSelectedKeys.indexOf(cell.value) !== -1 }]"
									@tap="toggleSumKey(cell.value)"
								>
									<view class="adv-chip-top">
										<text class="adv-chip-key">{{ betItemLabel(cell.value) }}</text>
										<text class="adv-chip-prize">×{{ cell.prizeRate }}</text>
									</view>
									<text v-if="betItemHint(cell.value)" class="adv-chip-hint">{{ betItemHint(cell.value) }}</text>
								</view>
							</view>
							<view v-else class="adv-num-grid">
								<view
									v-for="cell in sumChildList"
									:key="cell.value"
									:class="['adv-num-cell', { active: currentTicket.advSelectedKeys.indexOf(cell.value) !== -1 }]"
									@tap="toggleSumKey(cell.value)"
								>
									<text class="adv-num-cell-num">{{ cell.num }}</text>
									<text class="adv-num-cell-prize">×{{ cell.prizeRate }}</text>
								</view>
							</view>
						</template>

						<!-- 定位胆：5 列位置 × 数字 -->
						<template v-else-if="advType === 'POSITION_DAN'">
							<view class="adv-head">
								<view class="adv-hint-wrap adv-hint-wrap--grow" @tap.stop="positionHelpVisible = true">
									<uni-icons type="help" size="20" color="var(--th-accent)"></uni-icons>
									<text class="adv-hint">{{ $t('bet.danPosHint', { max: danMaxN }) }}</text>
								</view>
								<view class="clear-number-btn" @tap="clearCurrentTicket">
									<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
									<text>{{ $t('bet.clear') }}</text>
								</view>
							</view>
							<view class="adv-head adv-head--roomy">
								<text v-if="danActiveBetItem" class="adv-badge">{{ formatCifras(currentTicket.danPositions.length) }} ×{{ danActiveBetItem.prizeRate }}</text>
								<text v-else class="adv-hint"></text>
								<view class="random-fill-btn" @tap="onRandomFillTap">
									<view :class="['random-fill-icon', { spinning: randomSpinning }]">
										<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
									</view>
									<text>{{ $t('bet.mobileStep.automatic') }}</text>
								</view>
							</view>
							<view class="adv-quick-row">
								<view class="adv-quick-btn" @tap="danQuickFill('all')"><text>{{ $t('bet.quickAll') }}</text></view>
								<view class="adv-quick-btn" @tap="danQuickFill('big')"><text>{{ $t('bet.quickBig') }}</text></view>
								<view class="adv-quick-btn" @tap="danQuickFill('small')"><text>{{ $t('bet.quickSmall') }}</text></view>
								<view class="adv-quick-btn" @tap="danQuickFill('odd')"><text>{{ $t('bet.quickOdd') }}</text></view>
								<view class="adv-quick-btn" @tap="danQuickFill('even')"><text>{{ $t('bet.quickEven') }}</text></view>
							</view>
							<view class="dan-columns">
								<view v-for="column in danColumns" :key="'dan-col-' + column.idx" class="dan-col">
									<view :class="['dan-col-label', { active: column.active }]" @tap="danTogglePosition(column.idx)">
										<text>{{ column.label }}</text>
									</view>
									<view
										v-for="digit in digits"
										:key="'dan-key-' + column.idx + '-' + digit"
										:class="['dan-col-key', { active: column.active && column.digits.indexOf(digit) !== -1, disabled: !column.active }]"
										@tap="danToggleDigit(column.idx, digit)"
									>
										<text>{{ digit }}</text>
									</view>
								</view>
							</view>
						</template>

						<!-- 不定位胆：档位 + 数字池 -->
						<template v-else-if="advType === 'NO_POSITION_DAN'">
							<view class="adv-head">
								<text class="adv-hint">{{ $t('bet.choosePlayMode') }}</text>
								<view class="clear-number-btn" @tap="clearCurrentTicket">
									<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
									<text>{{ $t('bet.clear') }}</text>
								</view>
							</view>
							<view class="adv-tier-row">
								<view
									v-for="tier in unposTiers"
									:key="'unpos-tier-' + tier.n"
									:class="['adv-tier', { active: currentTicket.unposN === tier.n }]"
									@tap="selectUnposTier(tier.n)"
								>
									<text class="adv-tier-n">{{ formatCifras(tier.n) }}</text>
									<text class="adv-tier-rate">×{{ tier.prizeRate }}</text>
								</view>
							</view>
							<view class="adv-head adv-head--roomy">
								<text class="adv-hint">{{ $t('bet.unposHint', { n: currentTicket.unposN }) }}</text>
								<view class="random-fill-btn" @tap="onRandomFillTap">
									<view :class="['random-fill-icon', { spinning: randomSpinning }]">
										<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
									</view>
									<text>{{ $t('bet.mobileStep.automatic') }}</text>
								</view>
							</view>
							<view class="adv-quick-row">
								<view class="adv-quick-btn" @tap="unposQuickFill('all')"><text>{{ $t('bet.quickAll') }}</text></view>
								<view class="adv-quick-btn" @tap="unposQuickFill('big')"><text>{{ $t('bet.quickBig') }}</text></view>
								<view class="adv-quick-btn" @tap="unposQuickFill('small')"><text>{{ $t('bet.quickSmall') }}</text></view>
								<view class="adv-quick-btn" @tap="unposQuickFill('odd')"><text>{{ $t('bet.quickOdd') }}</text></view>
								<view class="adv-quick-btn" @tap="unposQuickFill('even')"><text>{{ $t('bet.quickEven') }}</text></view>
							</view>
							<view class="adv-digit-grid">
								<view
									v-for="digit in digits"
									:key="'unpos-' + digit"
									:class="['adv-digit-key', { active: currentTicket.unposDigits.indexOf(digit) !== -1 }]"
									@tap="toggleUnposDigit(digit)"
								>
									<text>{{ digit }}</text>
								</view>
							</view>
						</template>

						<!-- 胆拖：选位 + 胆码 + 拖码 -->
						<template v-else-if="advType === 'DAN_TUO'">
							<view class="adv-head">
								<view class="adv-hint-wrap" @tap.stop="positionHelpVisible = true">
									<uni-icons type="help" size="20" color="var(--th-accent)"></uni-icons>
									<text :key="'dtuo-pos-hint-' + warningShakeTick" :class="['adv-hint', { warn: dtuoPositionInsufficient, shake: dtuoPositionInsufficient && warningShakeTick > 0 }]">{{ $t('bet.posSelectN', { n: dtuoDigitCount }) }}</text>
								</view>
								<view class="clear-number-btn" @tap="clearCurrentTicket">
									<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
									<text>{{ $t('bet.clear') }}</text>
								</view>
							</view>
							<view class="adv-pos-row">
								<view
									v-for="box in positionBoxes"
									:key="'dtuo-pos-' + box.idx"
									:class="['adv-pos-cell', { active: currentTicket.advPositions.indexOf(box.idx) !== -1 }]"
									@tap="dtuoTogglePosition(box.idx)"
								>
									<text>{{ box.label }}</text>
								</view>
							</view>
							<view class="adv-head">
								<text class="adv-hint">{{ $t('bet.dtuoDanHint', { range: dtuoDanRangeText }) }}</text>
								<view class="random-fill-btn" @tap="onRandomFillTap">
									<view :class="['random-fill-icon', { spinning: randomSpinning }]">
										<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
									</view>
									<text>{{ $t('bet.mobileStep.automatic') }}</text>
								</view>
							</view>
							<view class="adv-digit-grid">
								<view
									v-for="digit in digits"
									:key="'dtuo-dan-' + digit"
									:class="['adv-digit-key', 'dtuo-dan-key', { active: dtuoDanCountMap[digit], disabled: dtuoDanKeyDisabled(digit) }]"
									@tap="addDanDigit(digit)"
								>
									<text>{{ digit }}</text>
									<view v-if="dtuoDanCountMap[digit] > 1" class="dtuo-repeat-badge"><text>×{{ dtuoDanCountMap[digit] }}</text></view>
								</view>
							</view>
							<view class="adv-head adv-head--gap">
								<text class="adv-hint">{{ $t('bet.dtuoTuoHint', { n: dtuoTuoNeed }) }}</text>
							</view>
							<view class="adv-digit-grid">
								<view
									v-for="digit in digits"
									:key="'dtuo-tuo-' + digit"
									:class="['adv-digit-key', { active: currentTicket.dtuoTuo.indexOf(digit) !== -1, disabled: dtuoDanCountMap[digit] > 0 }]"
									@tap="toggleTuoDigit(digit)"
								>
									<text>{{ digit }}</text>
								</view>
							</view>
						</template>

						<!-- 复式：数字池 -->
						<template v-else-if="advType === 'COMPOUND'">
							<view class="adv-head">
								<view class="adv-hint-wrap" @tap.stop="positionHelpVisible = true">
									<uni-icons type="help" size="20" color="var(--th-accent)"></uni-icons>
									<text :key="'compound-pos-hint-' + warningShakeTick" :class="['adv-hint', { warn: compoundPositionInsufficient, shake: compoundPositionInsufficient && warningShakeTick > 0 }]">{{ $t('bet.posSelectN', { n: compoundN }) }}</text>
								</view>
								<view class="clear-number-btn" @tap="clearCurrentTicket">
									<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
									<text>{{ $t('bet.clear') }}</text>
								</view>
							</view>
							<view class="adv-pos-row">
								<view
									v-for="box in positionBoxes"
									:key="'compound-pos-' + box.idx"
									:class="['adv-pos-cell', { active: currentTicket.advPositions.indexOf(box.idx) !== -1 }]"
									@tap="compoundTogglePosition(box.idx)"
								>
									<text>{{ box.label }}</text>
								</view>
							</view>
							<view class="adv-head">
								<text class="adv-hint">{{ $t('bet.compoundHint', { min: compoundN, max: compoundMax }) }}</text>
								<view class="random-fill-btn" @tap="onRandomFillTap">
									<view :class="['random-fill-icon', { spinning: randomSpinning }]">
										<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
									</view>
									<text>{{ $t('bet.mobileStep.automatic') }}</text>
								</view>
							</view>
							<view class="adv-digit-grid">
								<view
									v-for="digit in digits"
									:key="'compound-' + digit"
									:class="['adv-digit-key', { active: currentTicket.compoundDigits.indexOf(digit) !== -1 }]"
									@tap="toggleCompoundDigit(digit)"
								>
									<text>{{ digit }}</text>
								</view>
							</view>
						</template>

						<!-- 龙虎 -->
						<template v-else-if="advType === 'DRAGON_TIGER'">
							<view v-if="dtIsCustom" class="adv-head">
								<text :key="'dt-hint-' + warningShakeTick" :class="['adv-hint', { warn: dtPositionInsufficient, shake: dtPositionInsufficient && warningShakeTick > 0 }]">{{ $t('bet.dt.customHint') }}</text>
							</view>
							<view class="adv-pos-row dt-pos-row">
								<template v-for="cell in dtCells">
									<view v-if="cell.vs" :key="cell.key" class="dt-vs"><text>{{ $t('bet.dt.vs') }}</text></view>
									<view
										v-else
										:key="cell.key"
										:class="['adv-pos-cell', cell.side ? 'dt-cell--' + cell.side : '', { disabled: cell.disabled }]"
										@tap="dtTapPosition(cell.idx)"
									>
										<text>{{ cell.disabled ? '×' : cell.label }}</text>
									</view>
								</template>
							</view>
							<view class="adv-select-all-row">
								<view class="adv-select-all" @tap="toggleSelectAllBetItems">
									<view :class="['adv-check', { checked: isAllBetItemsSelected }]">
										<uni-icons v-if="isAllBetItemsSelected" type="checkmarkempty" size="13" color="var(--bet-on-gold)"></uni-icons>
									</view>
									<text>{{ $t('bet.selectAllBetItems') }}</text>
								</view>
								<view class="random-fill-btn" @tap="onRandomFillTap">
									<view :class="['random-fill-icon', { spinning: randomSpinning }]">
										<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
									</view>
									<text>{{ $t('bet.mobileStep.automatic') }}</text>
								</view>
							</view>
							<view class="adv-chip-grid adv-chip-grid--three">
								<view
									v-for="betItem in sortedBetItems"
									:key="betItem.configKey"
									:class="['adv-chip', 'dt-chip--' + String(betItem.configKey).toLowerCase(), { active: currentTicket.advSelectedKeys.indexOf(betItem.configKey) !== -1 }]"
									@tap="toggleBetItem(betItem.configKey)"
								>
									<view class="adv-chip-top">
										<text class="adv-chip-key">{{ betItemLabel(betItem.configKey) }}</text>
										<text class="adv-chip-prize">×{{ betItem.prizeRate }}</text>
									</view>
									<text v-if="betItemHint(betItem.configKey)" class="adv-chip-hint">{{ betItemHint(betItem.configKey) }}</text>
								</view>
							</view>
						</template>

						<!-- 组合类 / 定位大小单双：投注项多选 -->
						<template v-else-if="advType === 'TYPE'">
							<template v-if="isAttrTypeMode">
								<view class="adv-head">
									<view class="adv-hint-wrap adv-hint-wrap--grow" @tap.stop="positionHelpVisible = true">
										<uni-icons type="help" size="20" color="var(--th-accent)"></uni-icons>
										<text class="adv-hint">{{ $t('bet.posSelectMulti') }}</text>
									</view>
									<view class="clear-number-btn" @tap="clearCurrentTicket">
										<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
										<text>{{ $t('bet.clear') }}</text>
									</view>
								</view>
								<view class="adv-pos-row">
									<view
										v-for="box in positionBoxes"
										:key="'attr-pos-' + box.idx"
										:class="['adv-pos-cell', { active: currentTicket.advPositions.indexOf(box.idx) !== -1 }]"
										@tap="advTogglePosition(box.idx)"
									>
										<text>{{ box.label }}</text>
									</view>
								</view>
							</template>
							<view v-if="!isAttrTypeMode" class="adv-head">
								<view class="adv-hint-wrap adv-hint-wrap--grow">
									<text class="adv-hint">{{ $t('bet.chooseComboHint') }}</text>
								</view>
								<view class="clear-number-btn" @tap="clearCurrentTicket">
									<uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>
									<text>{{ $t('bet.clear') }}</text>
								</view>
							</view>
							<view class="adv-select-all-row">
								<view class="adv-select-all" @tap="toggleSelectAllBetItems">
									<view :class="['adv-check', { checked: isAllBetItemsSelected }]">
										<uni-icons v-if="isAllBetItemsSelected" type="checkmarkempty" size="13" color="var(--bet-on-gold)"></uni-icons>
									</view>
									<text>{{ $t('bet.selectAllBetItems') }}</text>
								</view>
								<view class="random-fill-btn" @tap="onRandomFillTap">
									<view :class="['random-fill-icon', { spinning: randomSpinning }]">
										<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
									</view>
									<text>{{ $t('bet.mobileStep.automatic') }}</text>
								</view>
							</view>
							<view :class="['adv-chip-grid', { 'adv-chip-grid--list': isCombinationTypeMode }]">
								<view
									v-for="betItem in sortedBetItems"
									:key="betItem.configKey"
									:class="['adv-chip', { active: currentTicket.advSelectedKeys.indexOf(betItem.configKey) !== -1 }]"
									@tap="toggleBetItem(betItem.configKey)"
								>
									<view class="adv-chip-top">
										<text class="adv-chip-key">{{ betItemLabel(betItem.configKey) }}</text>
										<text class="adv-chip-prize">×{{ betItem.prizeRate }}</text>
									</view>
									<text v-if="betItemHint(betItem.configKey)" class="adv-chip-hint">{{ betItemHint(betItem.configKey) }}</text>
								</view>
							</view>
						</template>
					</view>

					<view v-if="positionWarning" :key="'position-warning-' + warningShakeTick" :class="['position-warning', { shake: warningShakeTick > 0 }]">
						<uni-icons type="info" size="14" color="#fa1d32"></uni-icons>
						<text>{{ positionWarning }}</text>
					</view>

				<!-- 组合数：选号卡内底部；折叠时预览前 3 组，展开显示全部 -->
				<view v-if="showComboPanel" class="combo-section">
					<view class="combo-header" @tap="comboExpanded = !comboExpanded">
						<view class="combo-header-left">
							<view v-if="isPacksTicket" class="combo-info-btn" @tap.stop="comboInfoOpen = !comboInfoOpen">
								<uni-icons type="info" size="20" color="var(--th-accent)"></uni-icons>
							</view>
							<uni-icons v-if="!isPacksTicket" custom-prefix="iconfont" type="icon-pailie" size="16" color="var(--th-accent)"></uni-icons>
							<text class="combo-title">{{ $t('bet.mobileStep.combinations') }}</text>
							<view class="combo-count"><text>{{ currentTicketQuantity }}</text></view>
						</view>
						<uni-icons :type="comboExpanded ? 'top' : 'bottom'" size="18" color="var(--th-accent)"></uni-icons>
					</view>
					<view v-if="comboInfoOpen && isPacksTicket" class="combo-info-panel">
						<view>{{ $t('bet.mobileStep.packsConfigDescription') }}</view>
						<view>{{ $t('bet.mobileStep.packsAutoTotal') }}</view>
					</view>
					<view
						v-if="!comboExpanded && !isPacksTicket && comboPreview.shown.length"
						:class="['combo-preview', comboPreviewSizeClass]"
						@tap="comboExpanded = true"
					>
						<view v-for="(perm, permIndex) in comboPreview.shown" :key="'combo-prev-' + permIndex" class="combo-perm-chip combo-preview-chip">
							<text>{{ perm }}</text>
						</view>
						<text v-if="comboPreview.rest > 0" class="combo-preview-more">{{ $t('bet.mobileStep2.comboMore', { count: comboPreview.rest }) }}</text>
					</view>
					<view v-if="comboExpanded" class="combo-body">
						<template v-if="isPacksTicket">
							<view v-for="row in packsComboRows" :key="row.configKey" class="combo-row">
								<view class="combo-row-name"><text>{{ row.label }}</text></view>
								<view class="combo-stepper">
									<view :class="['combo-btn', { disabled: row.qty <= row.minQty }]" @tap.stop="changePacksQty(row.configKey, -1)"><text>-</text></view>
									<text class="combo-value">{{ row.qty }}</text>
									<view :class="['combo-btn', 'strong', { disabled: row.qty >= 10 }]" @tap.stop="changePacksQty(row.configKey, 1)"><text>+</text></view>
								</view>
							</view>
						</template>
						<template v-else>
							<scroll-view v-if="comboPermutationList.length" scroll-y class="combo-perm-scroll">
								<view :class="['combo-perm-grid', { 'is-unpos': getAdvancedModeType(currentMode) === 'NO_POSITION_DAN' }]">
									<view v-for="(perm, permIndex) in comboPermutationList" :key="'combo-perm-' + permIndex" class="combo-perm-chip">
										<text>{{ perm }}</text>
									</view>
								</view>
							</scroll-view>
							<view v-else class="combo-row">
								<view class="combo-row-name"><text>{{ $t('bet.mobileStep2.comboPermutations') }}</text></view>
								<text class="combo-value">{{ currentTicketQuantity }}</text>
							</view>
						</template>
					</view>
				</view>
				</view>

				<view class="amount-card">
					<view class="amount-control">
						<text class="amount-label">{{ $t('bet.mobileStep.baseAmount') }}</text>
						<view class="stepper">
							<view :class="['stepper-btn', { disabled: !canDecreaseBase }]" @tap="changeBaseAmount(-1)"><text>−</text></view>
							<input
								:key="currentTicket.id + '-unit-' + currentTicket.unitAmountInputKey"
								class="stepper-value stepper-input"
								v-model="currentTicket.unitAmountStr"
								type="number"
								min="0"
								inputmode="decimal"
								@input="onUnitAmountInput"
								@change="onUnitAmountChange"
								@blur="onUnitAmountBlur"
								@confirm="onUnitAmountBlur"
							/>
							<view :class="['stepper-btn', { disabled: !canIncreaseBase }]" @tap="changeBaseAmount(1)"><text>+</text></view>
						</view>
					</view>
					<view :class="['amount-control', 'mp-control', { disabled: !mpEnabled }]">
						<view class="mp-label-wrap">
							<text class="mp-tag">MP</text>
							<text>{{ $t('bet.mobileStep.mpPerBet') }}</text>
							<uni-icons type="help" size="16" color="var(--th-accent)" @tap="mpInfoVisible = true"></uni-icons>
						</view>
						<view class="stepper">
							<view :class="['stepper-btn', { disabled: !canDecreaseMp }]" @tap="changeMpAmount(-1)"><text>−</text></view>
							<input
								:key="currentTicket.id + '-mp-' + currentTicket.mpAmountInputKey"
								:class="['stepper-value', 'stepper-input', { muted: !mpEnabled }]"
								v-model="currentTicket.mpAmountStr"
								type="number"
								min="0"
								inputmode="decimal"
								:disabled="!mpEnabled"
								@input="onMpAmountInput"
								@change="onMpAmountChange"
								@blur="onMpAmountBlur"
								@confirm="onMpAmountBlur"
							/>
							<view :class="['stepper-btn', { disabled: !canIncreaseMp }]" @tap="changeMpAmount(1)"><text>+</text></view>
						</view>
					</view>
					<view class="prize-preview">
						<view class="prize-column">
							<text>{{ $t('bet.mobileStep.basePrize') }}</text>
							<strong>${{ formatMoney(basePrize) }}</strong>
						</view>
						<text class="math-sign">+</text>
						<view class="prize-column">
							<text>{{ $t('bet.mobileStep.mpPrize') }}</text>
							<strong>{{ mpPrize > 0 ? '$' + formatMoney(mpPrize) : '-' }}</strong>
						</view>
						<text class="math-sign">=</text>
						<view class="prize-column prize-total">
							<text>{{ $t('bet.mobileStep.winUpTo') }}</text>
							<strong>${{ formatMoney(basePrize + mpPrize) }}</strong>
						</view>
					</view>
					<view v-if="isPacksTicket" class="packs-multi-win-hint">
						<uni-icons class="packs-multi-win-icon" type="info" size="16" color="rgba(var(--th-tx-rgb), 0.58)"></uni-icons>
						<text class="packs-multi-win-copy">{{ $t('bet.mobileStep.packsMultiWinHint') }}</text>
					</view>
				</view>
				</view>
			</view>
			</view>
			<view class="content-spacer"></view>
		</scroll-view>

		<!-- 提交成功反馈：顶部卡片（2s，底部进度条走完即消失）
		     :key 保证连投多注时整条动画重播，不会「第二次只改文案不动画」 -->
		<view v-if="successToastVisible" :key="successToastKey" class="success-toast">
			<view class="success-toast-badge">
				<uni-icons type="checkmarkempty" size="16" color="#C9A663"></uni-icons>
			</view>
			<view class="success-toast-copy">
				<text class="success-toast-title">{{ $t('bet.betSuccess') }}</text>
				<text class="success-toast-sub">{{ successToastDetail }}</text>
			</view>
			<view class="success-toast-bar"></view>
		</view>

		<!-- 底部查看注单浮动按钮：已下线（右上角有常驻的历史注单入口）
		<view v-if="viewBetsVisible" class="view-bets-float" @tap="goViewBets">
			<view class="view-bets-inner">
				<uni-icons type="calendar" size="16" color="#2ee27f"></uni-icons>
				<text>{{ $t('bet.mobileStep2.viewBets') }}</text>
			</view>
		</view>
		-->


		<view class="bottom-bar">
			<view class="bottom-main-row">
				<view class="bottom-stats">
					<view class="bottom-stat">
						<text class="bottom-label">{{ $t('bet.mobileStep.balance') }}</text>
						<text class="bottom-num">{{ balanceText }}</text>
					</view>
					<view class="bottom-stat-sep"></view>
					<view class="bottom-stat">
						<text class="bottom-label">{{ $t('bet.mobileStep.amount') }}</text>
						<text class="bottom-num is-amount">{{ payableText }}</text>
					</view>
				</view>
				<view :class="['play-btn', { disabled: (!currentTicketComplete || submitting) && !guideHighlightsSubmit }]" @tap="submitCurrentTicket">
					<text>{{ $t('bet.mobileStep.play') }}</text>
				</view>
			</view>
		</view>

		<view
			v-show="modeSheetVisible"
			:class="['sheet-mask', { 'is-closing': sheetClosing.modeSheetVisible }]"
			@tap="closeSheet('modeSheetVisible')"
		>
			<view class="mode-sheet" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="mode-sheet-close" @tap.stop="closeSheet('modeSheetVisible')">
					<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
				</view>
				<view class="sheet-title-row">
					<view></view>
					<text class="sheet-title">{{ $t('bet.mobileStep.modesTitle') }}</text>
					<view class="sheet-rule-btn" @tap.stop="goPlayRules">
						<uni-icons type="help" size="18" color="var(--th-accent)"></uni-icons>
						<text>{{ $t('bet.mobileStep.rules') }}</text>
					</view>
				</view>
				<view v-if="hasAdvancedModes" class="sheet-tabs">
					<view :class="['sheet-tab', { active: modeTab === 'basic' }]" @tap="switchSheetTab('basic')">
						<text>{{ $t('bet.mobileStep.basic') }}</text>
					</view>
					<view :class="['sheet-tab', { active: modeTab === 'advanced' }]" @tap="switchSheetTab('advanced')">
						<text>{{ $t('bet.mobileStep.plus') }}</text>
						<view class="mode-top-hot">
							<svg-icon name="flame" :size="20" color="#fff" class="mode-top-hot-icon" />
							<text class="mode-top-hot-text">{{ $t('bet.mobileStep.hot') }}</text>
						</view>
					</view>
				</view>
				<scroll-view scroll-y scroll-with-animation class="mode-list" :scroll-top="modeScrollTop" @scroll="handleModeListScroll">
					<template v-for="entry in sheetModeEntries">
						<view v-if="entry.isSection" :key="'sheet-section-' + entry.key" class="mode-section">
							<text>{{ entry.title }}</text>
						</view>
						<view
							v-else
							:key="'sheet-mode-' + entry.key"
							:id="getModeOptionId(entry.key)"
							class="mode-option"
							@tap="selectSheetEntry(entry)"
						>
							<view class="mode-text">
								<view class="mode-title-row">
									<text class="mode-title">{{ entry.label }}</text>
									<view v-if="isRecommendedMode(entry)" class="mode-reco-tag">
										<svg-icon name="thumb-up" :size="26" color="#fff" class="mode-reco-icon" />
										<text class="mode-reco-text">{{ $t('bet.mobileStep.recommended') }}</text>
									</view>
								</view>
								<text v-if="entry.desc" class="mode-desc">{{ entry.desc }}</text>
							</view>
							<view :class="['mode-radio', { active: isSheetEntryActive(entry) }]">
								<uni-icons v-if="isSheetEntryActive(entry)" type="checkmarkempty" size="16" color="#04130c"></uni-icons>
							</view>
						</view>
					</template>
					<view style="height: calc(env(safe-area-inset-bottom) + 20rpx)"></view>
				</scroll-view>
			</view>
		</view>

		<view v-if="infoVisible" :class="['sheet-mask', { 'is-closing': sheetClosing.infoVisible }]" @tap="closeSheet('infoVisible')">
			<view class="info-sheet" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="info-sheet-head">
					<text>{{ $t('bet.mobileStep2.infoTitle') }}</text>
					<view @tap="closeSheet('infoVisible')"><uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons></view>
				</view>
				<text class="info-sheet-text">{{ $t('bet.mobileStep2.infoText') }}</text>
			</view>
		</view>

		<view v-if="positionHelpVisible" :class="['sheet-mask', { 'is-closing': sheetClosing.positionHelpVisible }]" @tap="closeSheet('positionHelpVisible')">
			<view class="position-help-sheet" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="position-help-head">
					<view>
						<text class="position-help-title">{{ $t('bet.positionHelpTitle') }}</text>
						<text class="position-help-desc">{{ $t('bet.positionHelpDesc') }}</text>
					</view>
					<view class="position-help-close" @tap="closeSheet('positionHelpVisible')">
						<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</view>
				</view>
				<view class="position-help-tip">
					<view class="position-help-tip-icon">
						<text class="position-help-tip-emoji">💡</text>
					</view>
					<view class="position-help-tip-copy">
						<text class="position-help-tip-title">{{ $t('bet.mobileStep.positionTipTitle') }}</text>
						<text class="position-help-tip-text">{{ $t('bet.mobileStep.positionTipText') }}</text>
					</view>
				</view>
				<scroll-view scroll-y class="position-help-scroll">
					<view class="position-help-list">
						<view v-for="item in positionHelpItems" :key="item.key" class="position-help-item">
							<view class="position-help-code">
								<text class="position-help-code-text">{{ item.code }}</text>
							</view>
							<view class="position-help-copy">
								<text class="position-help-name">{{ item.name }}</text>
								<text class="position-help-text">{{ item.desc }}</text>
								<view class="position-help-eg">
									<text
										v-for="(digit, digitIndex) in item.digits"
										:key="item.key + '-' + digitIndex"
										:class="['position-help-eg-digit', { hi: digitIndex === item.hi }]"
									>{{ digit }}</text>
								</view>
							</view>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>

		<view v-if="mpInfoVisible" :class="['sheet-mask', { 'is-closing': sheetClosing.mpInfoVisible }]" @tap="closeSheet('mpInfoVisible')">
			<view class="mp-info-sheet" @tap.stop>
				<view class="sheet-handle mp-info-handle"></view>
				<view class="mp-info-close" @tap="closeSheet('mpInfoVisible')">
					<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.7)"></uni-icons>
				</view>
				<view class="mp-info-header">
					<image class="mp-info-hero" src="/static/game/multiplier-simple.png" mode="aspectFit"></image>
					<text class="mp-info-hero-title">{{ mpInfoTitleText }}</text>
				</view>
				<view class="mp-info-hr"></view>
				<scroll-view scroll-y class="mp-info-scroll">
					<view class="mp-info-content">
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec1Title') }}</text>
							<text class="mp-info-box-desc">{{ mpInfoSec1DescText }}</text>
						</view>
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec2Title') }}</text>
							<text class="mp-info-box-desc">{{ $t('bet.mpInfoSec2Desc') }}</text>
						</view>
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec3Title') }}</text>
							<rich-text class="mp-info-box-desc" :nodes="mpHowToWin"></rich-text>
						</view>
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec4Title') }}</text>
							<rich-text class="mp-info-box-desc" :nodes="mpPrizesDesc"></rich-text>
						</view>
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec5Title') }}</text>
							<view class="mp-table">
								<view class="mp-tr mp-thead">
									<text class="mp-td mp-td-mode">{{ $t('bet.mpTableMode') }}</text>
									<text class="mp-td mp-td-num">{{ $t('bet.mpTableTris') }}</text>
									<text class="mp-td mp-td-num">{{ $t('bet.mpTableMp') }}</text>
									<text class="mp-td mp-td-num">{{ $t('bet.mpTableTotal') }}</text>
								</view>
								<view
									v-for="(row, rowIndex) in mpPrizeTable"
									:key="'mp-row-' + rowIndex"
									:class="['mp-tr', { 'mp-tr-alt': rowIndex % 2 === 1 }]"
								>
									<text class="mp-td mp-td-mode">{{ row[0] }}</text>
									<text class="mp-td mp-td-num">{{ row[1] }}</text>
									<text class="mp-td mp-td-num">{{ row[2] }}</text>
									<text class="mp-td mp-td-num">{{ row[3] }}</text>
								</view>
							</view>
							<text class="mp-table-legend">{{ mpInfoSec5LegendText }}</text>
						</view>
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec6Title') }}</text>
							<rich-text class="mp-info-box-desc" :nodes="mpModeDiff"></rich-text>
						</view>
						<text class="mp-info-footer">{{ $t('bet.mpInfoFooter') }}</text>
						<view style="height: calc(env(safe-area-inset-bottom) + 40rpx)"></view>
					</view>
				</scroll-view>
			</view>
		</view>

		<view v-if="quickSelectVisible" :class="['sheet-mask', { 'is-closing': sheetClosing.quickSelectVisible }]" @tap="closeSheet('quickSelectVisible')">
			<view class="quick-select-sheet" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="quick-select-head">
					<text class="quick-select-title">{{ $t('bet.quickSelectTitle') }}</text>
					<view class="quick-select-close" @tap="closeSheet('quickSelectVisible')">
						<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</view>
				</view>
				<view class="quick-select-list">
					<view v-for="item in quickSelectOptions" :key="item.type" class="quick-select-item" @tap="selectQuickType(item.type)">
						<view :class="['quick-select-item-icon', 'is-' + item.type]">
							<uni-icons v-if="item.iconType === 'loop'" type="loop" size="23" color="rgba(var(--th-tx-rgb), 0.92)"></uni-icons>
							<text v-else>{{ item.badge }}</text>
						</view>
						<view class="quick-select-item-copy">
							<text class="quick-select-item-title">{{ item.title }}</text>
							<text class="quick-select-item-desc">{{ item.desc }}</text>
						</view>
						<view :class="['quick-select-radio', { active: quickSelectType === item.type }]">
							<view v-if="quickSelectType === item.type" class="quick-select-radio-dot"></view>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 快频模式:开奖记录弹窗(期次列表 + 各位置走势 + MP 走势;组件自带出入场动画) -->
		<fast-results-sheet
			v-if="fastResultsOpen"
			:game-code="gameCode"
			:period="currentFastPeriod"
			@close="fastResultsOpen = false"
		/>

		<!-- 快捷拉新链路(?quick=1):注册/登录弹窗(key 重挂让登录态重读刚存的凭证做预填)。
		     弹窗自身遮罩是透明的,下面垫一层纯视觉的压暗+背景虚化(pointer-events:none,点击仍由弹窗层处理) -->
		<!-- solo:右侧注单抽屉(80% 宽),内嵌完整注单历史页;v-if 挂载,每次打开拉最新数据 -->
		<view v-if="soloRecordsOpen" class="solo-records-mask" @tap="soloRecordsOpen = false">
			<view class="solo-records-drawer" @tap.stop>
				<view class="solo-records-head">
					<text class="solo-records-title">{{ $t('account.betRecords') }}</text>
					<view class="solo-records-close" @tap="soloRecordsOpen = false">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.78)"></uni-icons>
					</view>
				</view>
				<view class="solo-records-body">
					<bet-records-pane embedded />
				</view>
			</view>
		</view>

		<view v-if="quickAuthVisible" class="quick-auth-mask"></view>
		<auth-modal
			v-if="quickAuthVisible"
			:key="'quick-auth-' + quickAuthKey"
			:visible="true"
			:mode="quickAuthMode"
			:show-close="true"
			@update:mode="quickAuthMode = $event"
			@login="onQuickLogin"
			@register="onQuickRegister"
			@close="quickAuthVisible = false"
		/>
	</view>
</template>

<script>
import { refreshGameBetConfig, subscribeGameBetConfig } from '@/store/app-store.js'
import { refreshGlobalUserInfo, subscribeGlobalState } from '@/store/global-state.js'
import { navigateToWithProgress } from '@/utils/route-progress.js'
import { openRecharge } from '@/utils/recharge-sheet.js'
import { openLoginPage } from '@/utils/auth-navigation.js'
import { saveAppActiveTab } from '@/utils/tab-navigation.js'
import { playerLotteryBet } from '@/api/bet.js'
import { queryOpenDrawSchedule, queryGameBetConfig, queryDrawScheduleResults } from '@/api/draw-schedule.js'
import { getRacingCurrentRound, getRacingRoundScript } from '@/api/racing.js'
import { wsClient } from '@/utils/ws-client.js'
import {
	setDrawScheduleCache,
	getDrawScheduleCache,
	getDrawScheduleCacheFetchedAt,
	hasDrawScheduleCache,
	isDrawScheduleCacheStale
} from '@/store/draw-schedule-cache.js'
import siteConfig from '@/config/site.js'
import { getAuthSession, isLoggedIn, saveAuthSession } from '@/utils/auth-storage.js'
import { loginUser, registerUser } from '@/api/auth.js'
import { saveAuthCredentials } from '@/utils/saved-auth-credentials.js'
import { clearInviteRegistrationParams } from '@/utils/invite-referral.js'
import { markFirstDepositPopupAfterAuth } from '@/utils/first-deposit-popup.js'
import AuthModal from '@/components/auth-modal/auth-modal.vue'
import { readLiveFollowPrefill, getLiveFollowModeParam } from '@/utils/live-bet-follow.js'
import { isKeptBasicPlay, keptBasicPlayOrder, isFlexiblePositionPlay, isSelectablePositionPlay, isDirect5Play, isLock120Play, isPositionScaledPrizePlay, direct5PrizeRateForPositions, mergeMissingSuperPlays, ANY_PICK_COUNTS, ANY_PICK_PERM, playChipRank } from '@/utils/tris-bet-core.js'
import fallbackBetConfig from './betJson.json'
import PlayPageHeader from '@/components/play-page-header/play-page-header.vue'
import FastResultsSheet from '@/components/fast-results-sheet/fast-results-sheet.vue'
// solo 落地页:右侧抽屉内嵌注单历史页(embedded 模式,复用整页组件)
import BetRecordsPane from '@/pages/bet-records/index.vue'

const POSITION_LABELS = ['DM', 'UM', 'C', 'D', 'U']
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const MANUAL_TICKETS_STORAGE_KEY = 'manualBetStep2Tickets'
const MANUAL_GUIDE_STORAGE_KEY = 'manualBetStep2GuideShown'
// 快捷拉新链路(?quick=1)的选号草稿:去充值/外部支付回跳是整页重载,内存选号必丢,靠它恢复。
// 与 TRIS 普通草稿(上面那个 key)完全独立,30 分钟过期
const QUICK_DRAFT_STORAGE_KEY = 'quickFunnelBetDraft'
const QUICK_DRAFT_TTL_MS = 30 * 60 * 1000
const ATTR_ORDER = ['SMALL', 'BIG', 'ODD', 'EVEN', 'SMALL_ODD', 'SMALL_EVEN', 'BIG_ODD', 'BIG_EVEN']
const AGGREGATED_GROUP_KEYS = ['dantuo', 'dragonTiger', 'compound']
// 玩法弹窗里带「推荐」标的玩法：直选3(direct3) / 后2(back2)，两种 key 写法都兜住
const RECOMMENDED_MODE_CONFIG_KEYS = ['DIRECT3', 'BACK2', 'DIRECTA_3', 'PAR_FINAL']
// 这两个玩法的 3/4/5 位档由选位数量自动切换（与 PC 端 syncPcDynamicTierMode 同口径）
const DYNAMIC_TIER_GROUP_KEYS = ['dantuo', 'compound']
const PERMUTATION_PREVIEW_LIMIT = 200

function createTicket(index) {
	return {
		id: `ticket_${index}`,
		modeKey: '',
		numbers: [null, null, null, null, null],
		positions: [],
		activeSlotIndex: 0,
		// 两位数玩法(前2/后2)的输入方式:quick=00-99 网格多选(quickPairs 存已选号如 '47',每个号一注,默认),manual=逐位键盘输入
		pairTab: 'quick',
		quickPairs: [],
		// 一位数玩法(前一/后一):0-9 键盘直接多选,每个数字一注(无逐位格子/无 tab)
		singleDigits: [],
		unitAmount: 1,
		unitAmountStr: '1',
		unitAmountInputKey: 0,
		mpAmount: 0,
		mpAmountStr: '0',
		mpAmountInputKey: 0,
		packsQuantities: null,
		advPositions: [],
		advSelectedKeys: [],
		danPositions: [],
		danDigits: [[], [], [], [], []],
		unposN: 0,
		unposDigits: [],
		dtuoDan: [],
		dtuoTuo: [],
		compoundDigits: [],
		dtDragonPositions: [],
		dtTigerPositions: []
	}
}

export default {
	name: 'MobileBetStep2',
	components: { PlayPageHeader, FastResultsSheet, AuthModal, BetRecordsPane },
	props: {
		// 作为首页 tab 内嵌时为 true：返回/切机选走 emit 或页面跳转而非 navigateBack
		embedded: {
			type: Boolean,
			default: false
		}
	},
	data() {
		return {
			// 站点(produk_code):默认 TRIS;?game=TRIS_FAST 等自营 DIGITS 游戏复用本页 ——
			// 玩法面板/赔率/MP 全由 queryGameBetConfig(gameCode) 配置驱动,仅期次层按游戏分流(见 initGameContext)
			gameCode: 'TRIS',
			fastUpcoming: [],      // 快频模式:WS RACE_ROUND 推来的未来期队列 [{key, drawTimeMs(本地时钟)}]
			lastResult: null,      // 快频模式:上期开奖 { periodNo, digits:[…], mp } (头部小卡片)
			lastResultFlash: false,// 开奖瞬间小卡片高亮动效
			// 小卡片状态机:idle=展示上期开奖;drawing=本期封盘"正在开奖中"(球为 -);revealing=收到结果,球从左到右滚动定格
			fastCardState: 'idle',
			fastDrawingPeriod: '', // drawing/revealing 中的期号
			fastRevealDigits: [],  // revealing 中每球当前显示的数字(未定格的在滚动)
			fastRevealSettled: [], // revealing 中每球是否已定格
			fastResultsOpen: false,// 开奖记录弹窗(fast-results-sheet)
			// 快捷拉新链路(?quick=1 进入):选号完成弹注册 → 注册完成弹登录,全程弹窗不离开本页
			quickFunnel: false,
			// 独立落地页(?solo=1,pages/solo 路由):只留前2/后2 玩法、无返回入口
			soloMode: false,
			// solo:右侧注单抽屉(80% 宽,内嵌注单历史页)
			soloRecordsOpen: false,
			quickAuthVisible: false,
			quickAuthMode: 'register',
			quickAuthKey: 0,
			gameBetConfig: null,
			tickets: Array.from({ length: 10 }, (_, index) => createTicket(index)),
			currentIndex: 0,
			ticketScrollLeft: 0,
			modeTab: 'basic',
			infoVisible: false,
			quickSelectVisible: false,
			quickSelectType: 'all',
			ticketTransitionKey: 0,
			ticketTransitionClass: '',
			ticketTransitionOffset: 0,
			ticketTransitionEnabled: true,
			completionHintVisible: false,
			submitting: false,
			randomSpinning: false,
			// 提交成功轻反馈：顶部提示 + 底部临时查看注单按钮
			successToastVisible: false,
			successToastDetail: '',
			// 每次成功投注自增，配合 :key 强制重播提示动画
			successToastKey: 0,
			viewBetsVisible: false,
			// 首次进入分步引导
			guideVisible: false,
			guideStepIndex: 0,
			guideRect: null,
			guideSteps: [
				{ textKey: 'step2', selector: '.session-strip' },
				{ textKey: 'stepMode', selector: '.mode-hscroll' },
				{ textKey: 'step3', selector: '.number-panel,.advanced-panel' },
				{ textKey: 'step4', selector: '.amount-card' },
				{ textKey: 'step5', selector: '.bottom-bar .play-btn' }
			],
			authUserInfo: getAuthSession().userInfo || null,
			// 场次系统（与 Step1 同构）：entrySessions 为 Step1 ?sessions= 传入的初选
			entrySessions: [],
			sessions: [],
			selectedKeys: [],
			closedSessionKeys: [],
			sessionScrollLeft: 0,
			countdownNow: Date.now(),
			countdownTimer: null,
			cutoffHandledKey: '',
			cutoffRefreshing: false,
			comboExpanded: false,
			comboInfoOpen: false,
			positionHelpVisible: false,
			mpInfoVisible: false,
			modeSheetVisible: false,
			hScrollDragging: '',
			modeScrollTop: 0,
			modeListCurrentScrollTop: 0,
			warningShakeTick: 0,
			sheetClosing: {
				infoVisible: false,
				positionHelpVisible: false,
				quickSelectVisible: false,
				mpInfoVisible: false,
				modeSheetVisible: false
			}
		}
	},
	computed: {
		digits() {
			return DIGITS
		},
		digitRows() {
			return [DIGITS.slice(0, 5), DIGITS.slice(5)]
		},
		positionBoxes() {
			return POSITION_LABELS.map((label, idx) => ({ idx, label }))
		},
		normalizedGameBetConfig() {
			const config = this.gameBetConfig
			if (Array.isArray(config) && config.length) return config
			if (config && Array.isArray(config.data) && config.data.length) return config.data
			return Array.isArray(fallbackBetConfig.data) ? fallbackBetConfig.data : []
		},
		modeList() {
			const source = this.normalizedGameBetConfig
			const result = []
			if (source.length) {
				source.forEach((item) => {
					if (!item) return
					if (item.type === 'standalone') result.push(this.normalizeMode(item, null))
					if (item.type === 'group' && Array.isArray(item.children)) {
						item.children.forEach((child) => result.push(this.normalizeMode(child, item)))
					}
				})
			}
			const merged = this.filterSoloModes(mergeMissingSuperPlays(result.length ? result : this.getFallbackModes(), this.getFallbackModes()))
			const withPerm = this.mergePermModes(merged)
			const withEdge = this.mergeEdgeModes(withPerm)
			let list = withEdge
			if (!list.some(mode => String(mode && mode.configKey || '').toUpperCase() === 'NO_POSITION_DAN')) {
				const unpos = this.buildFallbackNoPositionDanMode()
				if (unpos) list = list.concat([unpos])
			}
			if (!list.some(mode => String(mode && mode.configKey || '').toUpperCase() === 'POSITION_DAN')) {
				const positionDan = this.buildFallbackPositionDanMode()
				if (positionDan) list = list.concat([positionDan])
			}
			return list
		},
		basicModes() {
			const modes = this.modeList.filter(mode => mode.level !== 'advanced')
			// solo 落地页只卖前2/后2，不套基础玩法白名单
			if (!this.soloMode) {
				return modes
					.filter(mode => isKeptBasicPlay(mode))
					.sort((a, b) => keptBasicPlayOrder(a) - keptBasicPlayOrder(b))
			}
			const tailOrder = (mode) => {
				const key = String(mode && (mode.configKey || mode.key) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
				if (key === 'PACK' || key === 'PACKS') return 0
				if (key === 'DIRECTA5' || key === 'DIRECT5') return 1
				if (key === 'DIRECTA4' || key === 'DIRECT4') return 2
				if (key === 'DIRECTA3' || key === 'DIRECT3') return 3
				return -1
			}
			const head = []
			const tail = []
			modes.forEach((mode) => {
				if (tailOrder(mode) >= 0) tail.push(mode)
				else head.push(mode)
			})
			tail.sort((a, b) => tailOrder(a) - tailOrder(b))
			return head.concat(tail)
		},
		advancedModes() {
			return this.modeList.filter(mode => mode.level === 'advanced')
		},
		hasAdvancedModes() {
			return this.advancedModes.length > 0
		},
		visibleModes() {
			return this.modeTab === 'advanced' ? this.advancedModes : this.basicModes
		},
		currentTicket() {
			return this.tickets[this.currentIndex] || this.tickets[0]
		},
		ticketEditorStyle() {
			if (!this.ticketTransitionOffset) return {}
			return {
				transform: `translate3d(${this.ticketTransitionOffset}%, 0, 0)`,
				transition: this.ticketTransitionEnabled
					? 'transform 460ms cubic-bezier(0.22, 0.72, 0.22, 1)'
					: 'none'
			}
		},
		currentMode() {
			const ticket = this.currentTicket
			return this.modeList.find(mode => mode.key === ticket.modeKey)
				|| this.getDefaultBasicMode()
				|| this.modeList[0]
		},
		noPositionDanMode() {
			return this.modeList.find(mode => String(mode && mode.configKey || '').toUpperCase() === 'NO_POSITION_DAN') || null
		},
		anyPickChipEntries() {
			if (this.soloMode) return []
			const entries = ANY_PICK_COUNTS.map(n => {
				const perm = ANY_PICK_PERM[n]
				if (perm) {
					const mode = this.findModeByConfig(perm.configKey, perm.key)
					if (!mode) return null
					return {
						key: 'perm-' + n,
						isPerm: true,
						label: this.$t('bet.modes.anyPick' + n),
						mode
					}
				}
				if (n === 1) {
					const mode = this.findModeByConfig('POSITION_DAN', 'positionDan')
					if (!mode) return null
					return {
						key: 'rapido',
						isRapido: true,
						label: this.$t('bet.modes.positionDan'),
						mode
					}
				}
				return null
			}).filter(Boolean)
			const unpos = this.noPositionDanMode
			if (unpos) {
				entries.push({
					key: 'no-position-dan',
					isNoPos: true,
					label: this.$t('bet.modes.noPositionDan'),
					mode: unpos
				})
			}
			const sum = this.findModeByConfig('SUM', 'sum')
			if (sum && String(sum.configKey || sum.key || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === 'SUM') {
				entries.push({
					key: 'sum',
					isSum: true,
					label: this.$t('bet.modes.sum'),
					mode: sum
				})
			}
			return entries
		},
		currentPlayTitle() {
			const code = String(this.currentMode && (this.currentMode.configKey || this.currentMode.key) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			if (code === 'LOCK120') return this.$t('bet.modes.anyPick5')
			if (code === 'LOCK24') return this.$t('bet.modes.anyPick4')
			if (code === 'GRAN6') return this.$t('bet.modes.anyPick3')
			if (code === 'POSITIONDAN') return this.$t('bet.modes.positionDan')
			if (code === 'NOPOSITIONDAN') return this.$t('bet.modes.noPositionDan')
			if (code === 'SUM') return this.$t('bet.modes.sum')
			if (this.isFront2Play) return this.$t('bet.modes.front2')
			return this.currentMode ? this.currentMode.label : '-'
		},
		modeCount() {
			return Math.max(1, Math.min(5, Number(this.currentMode && this.currentMode.count) || 1))
		},
		// ===== 两位数玩法(前2/后2)的 快捷/传统 输入切换 =====
		isBack2Play() {
			return this.isBack2Mode(this.currentMode)
		},
		isFront2Play() {
			return this.isFront2Mode(this.currentMode)
		},
		pairQuickEligible() {
			// 仅两位直选(无排列/组合语义)提供 00-99 快捷网格
			return !this.advType && this.modeCount === 2 && !this.getPermutationModeType(this.currentMode)
		},
		pairQuickActive() {
			if (!this.currentTicket) return false
			// 直选2固定 00-99 快捷键盘，不看位数和上次的传统/快捷记录
			if (this.isFront2Play) return true
			if (!this.pairQuickEligible) return false
			if (this.isBack2Play) return true
			return this.currentTicket.pairTab === 'quick'
		},
		pairQuickNumbers() {
			return Array.from({ length: 100 }, (unused, n) => String(n).padStart(2, '0'))
		},
		currentQuickPairs() {
			return (this.currentTicket && this.currentTicket.quickPairs) || []
		},
		// ===== 一位数玩法(前一/任一):0-9 多选,每个数字一注 =====
		isFirst1Play() {
			return this.isFirst1Mode(this.currentMode)
		},
		isLast1Play() {
			return this.isLast1Mode(this.currentMode)
		},
		isRapidoPlay() {
			return this.isFirst1Play || this.isLast1Play
		},
		singleQuickActive() {
			return !this.advType && this.modeCount === 1 && !this.getPermutationModeType(this.currentMode)
		},
		last1QuickActive() {
			return this.singleQuickActive && (this.isLast1Play || this.isFirst1Play)
		},
		singleQuickDigits() {
			return DIGITS.slice()
		},
		currentSingleDigits() {
			return (this.currentTicket && this.currentTicket.singleDigits) || []
		},
		activePositions() {
			return Array.isArray(this.currentTicket.positions) ? this.currentTicket.positions : []
		},
		activeSlotIndex() {
			const selected = Number(this.currentTicket && this.currentTicket.activeSlotIndex)
			if (this.activePositions.indexOf(selected) !== -1) return selected
			// 选位不足时原焦点若已失效，不再自动回落到其他格子
			if (this.positionInsufficient) return -1
			return this.activePositions[0] == null ? 0 : this.activePositions[0]
		},
		quickSelectOptions() {
			return [
				{ type: 'all', iconType: 'loop', title: this.$t('bet.quickOptionAll'), desc: this.$t('bet.quickOptionAllDesc') },
				{ type: 'big', badge: this.$t('bet.quickBadgeHigh'), title: this.$t('bet.quickOptionHigh'), desc: this.$t('bet.quickOptionHighDesc') },
				{ type: 'small', badge: this.$t('bet.quickBadgeLow'), title: this.$t('bet.quickOptionLow'), desc: this.$t('bet.quickOptionLowDesc') },
				{ type: 'even', badge: this.$t('bet.quickBadgeEven'), title: this.$t('bet.quickOptionEven'), desc: this.$t('bet.quickOptionEvenDesc') },
				{ type: 'odd', badge: this.$t('bet.quickBadgeOdd'), title: this.$t('bet.quickOptionOdd'), desc: this.$t('bet.quickOptionOddDesc') }
			]
		},
		activeQuickSelectOption() {
			return this.quickSelectOptions.find(item => item.type === this.quickSelectType) || this.quickSelectOptions[0]
		},
		flexiblePositionPlay() {
			return isFlexiblePositionPlay(this.currentMode)
		},
		positionEditable() {
			if (this.flexiblePositionPlay || isSelectablePositionPlay(this.currentMode)) return true
			const key = String(this.currentMode && this.currentMode.configKey || '').toUpperCase()
			if (key === 'DIRECTA_4' || key === 'DIRECTA_3' || key === 'PAR_INICIAL') return true
			if (this.isRapidoPlay) return true
			const type = this.getPermutationModeType(this.currentMode)
			return (type === 'LOCK' || type === 'GRAN') && key !== 'LOCK_120'
		},
		currentTicketComplete() {
			return this.isTicketComplete(this.currentTicket)
		},
		currentTicketHasNumbers() {
			if (this.advType) return this.hasAdvancedSelection(this.currentTicket)
			if (this.pairQuickActive) return this.currentQuickPairs.length > 0
			if (this.singleQuickActive) return this.currentSingleDigits.length > 0
			const numbers = this.currentTicket && Array.isArray(this.currentTicket.numbers)
				? this.currentTicket.numbers
				: []
			return numbers.some(value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)))
		},
		currentTicketStatusText() {
			if (this.currentTicketComplete) return this.$t('bet.mobileStep2.complete')
			if (this.currentTicketHasNumbers) return this.$t('bet.mobileStep2.incomplete')
			return this.$t('bet.mobileStep2.empty')
		},
		completedTickets() {
			return this.tickets.filter(ticket => this.isTicketComplete(ticket))
		},
		ticketLetter() {
			return String.fromCharCode(65 + this.currentIndex)
		},
		positionInsufficient() {
			if (this.advType) return false
			if (this.flexiblePositionPlay) return this.activePositions.length < 1
			return this.activePositions.length !== this.modeCount
		},
		horizontalModeEntries() {
			const entries = []
			const groupsSeen = {}
			const pushModes = (modes) => {
				;(modes || []).forEach(mode => {
					const groupKey = String(mode.groupKey || '')
					if (AGGREGATED_GROUP_KEYS.indexOf(groupKey) !== -1) {
						if (groupsSeen[groupKey]) {
							groupsSeen[groupKey].children.push(mode)
							return
						}
						const entry = {
							key: 'group-' + groupKey,
							isGroup: true,
							groupKey,
							label: this.getGroupLabel(groupKey),
							children: [mode]
						}
						groupsSeen[groupKey] = entry
						entries.push(entry)
						return
					}
					entries.push({ key: mode.key, isGroup: false, label: mode.label, mode })
				})
			}
			pushModes(this.basicModes)
			;(this.anyPickChipEntries || []).forEach(entry => entries.push(entry))
			// 两段拼接无法表达交错顺序，统一按 core 的 PLAY_CHIP_ORDER（唯一真源）重排；
			// 未登记的 key（dantuo/compound 聚合组、solo 的 pack）排在末尾并保持原相对顺序。
			entries.sort((a, b) => playChipRank(a.key) - playChipRank(b.key))
			return entries
		},
		// 整行都是玩法文字块（没有 dantuo/compound 之类的胶囊入口）时才启用等宽网格
		allTileEntries() {
			const entries = this.horizontalModeEntries
			return entries.length > 0 && entries.every(entry => this.isTileEntry(entry))
		},
		modeChipIntoView() {
			const entry = this.horizontalModeEntries.find(item => this.isSheetEntryActive(item))
			return entry ? this.modeChipId(entry.key) : ''
		},
		sheetModeEntries() {
			const entries = []
			const groupsSeen = {}
			let lastSectionKey = ''
			this.visibleModes.forEach(mode => {
				const groupKey = String(mode.groupKey || '')
				if (AGGREGATED_GROUP_KEYS.indexOf(groupKey) !== -1) {
					if (groupsSeen[groupKey]) {
						groupsSeen[groupKey].children.push(mode)
						return
					}
					const entry = {
						key: 'group-' + groupKey,
						isGroup: true,
						groupKey,
						label: this.getGroupLabel(groupKey),
						desc: this.getAggregateDesc(groupKey),
						children: [mode]
					}
					groupsSeen[groupKey] = entry
					entries.push(entry)
					return
				}
				// 基础玩法：子玩法所属的分组显示标题行（与 Step1 一致）
				if (this.modeTab === 'basic' && groupKey && groupKey !== mode.key) {
					if (groupKey !== lastSectionKey) {
						const title = this.getGroupLabel(groupKey)
						if (title) entries.push({ key: 'section-' + groupKey, isSection: true, title })
						lastSectionKey = groupKey
					}
				} else {
					lastSectionKey = ''
				}
				entries.push({ key: mode.key, isGroup: false, label: mode.label, desc: mode.desc, mode })
			})
			return entries
		},
		subModeSiblings() {
			const groupKey = String(this.currentMode && this.currentMode.groupKey || '')
			if (AGGREGATED_GROUP_KEYS.indexOf(groupKey) === -1) return []
			return this.modeList.filter(mode => String(mode.groupKey || '') === groupKey)
		},
		// 胆拖 / 复式：档位（3/4/5 位）由选了几个定位自动决定，不再手动选
		isDynamicTierGroup() {
			return DYNAMIC_TIER_GROUP_KEYS.indexOf(String(this.currentMode && this.currentMode.groupKey || '')) !== -1
		},
		// 龙虎仍保留手动子玩法行
		showSubModeRow() {
			return this.subModeSiblings.length > 1 && !this.isDynamicTierGroup
		},
		comboPermutationList() {
			// 折叠态也要算：预览行显示前 3 组
			if (this.isPacksTicket) return []
			const ticket = this.currentTicket
			const mode = this.currentMode
			if (!this.isTicketComplete(ticket)) return []
			const toText = slots => slots.map(digit => (digit === 'x' || digit == null) ? 'X' : digit).join('')
			const type = this.getPermutationModeType(mode)
			if (type === 'LOCK' || type === 'GRAN') {
				const positions = [...(ticket.positions || [])].sort((a, b) => a - b)
				const values = positions.map(position => ticket.numbers[position])
				return this.generatePermutations(values)
					.slice(0, PERMUTATION_PREVIEW_LIMIT)
					.map(perm => toText(this.mapDigitsToSlots(perm, positions)))
			}
			const advType = this.getAdvancedModeType(mode)
			if (advType === 'DAN_TUO') {
				const digitCount = Number(mode.digitCount || 0)
				const positions = this.getDanTuoPositions(ticket, mode)
				const dan = [...ticket.dtuoDan].sort((a, b) => a - b)
				const tuo = [...ticket.dtuoTuo].sort((a, b) => a - b)
				return this.buildDanTuoPermutations(dan, tuo, digitCount, positions).map(toText)
			}
			if (advType === 'COMPOUND') {
				const pick = Math.max(1, Number(mode.minSelectCount || 1))
				const digits = [...ticket.compoundDigits].sort((a, b) => a - b)
				return this.buildCompoundPermutations(digits, pick, this.getCompoundPositions(ticket, mode)).map(toText)
			}
			if (advType === 'POSITION_DAN') {
				const positions = [...ticket.danPositions].sort((a, b) => a - b)
				const rows = positions.map(position => [...(ticket.danDigits[position] || [])].sort((a, b) => a - b))
				return this.buildCartesianCombos(rows).map(combo => toText(this.mapDigitsToSlots(combo, positions)))
			}
			if (advType === 'NO_POSITION_DAN') {
				const digits = [...ticket.unposDigits].sort((a, b) => a - b)
				return this.buildCombinations(digits, Number(ticket.unposN || 0))
					.slice(0, PERMUTATION_PREVIEW_LIMIT)
					.map(combo => combo.join('·'))
			}
			return []
		},
		comboPreview() {
			// 折叠态预览：按组合字符宽度估算一行容量自适应展示，放不下的才收进「+N más」；
			// 剩余数按真实注数算（列表有 200 上限）
			const list = this.comboPermutationList
			const total = this.currentTicketQuantity
			const sample = String(list[0] || '')
			if (!sample) return { shown: [], rest: Math.max(0, total) }
			const segs = sample.split('·').length
			// 字号/内边距与 .combo-size-* 分级样式保持一致（rpx）
			const font = segs >= 5 ? 20 : segs === 4 ? 22 : segs === 3 ? 24 : 26
			const pad = segs >= 5 ? 24 : segs === 4 ? 28 : 40
			// 无分隔符（如 XXX31）按全宽字符算；有分隔符时数字宽 0.62F、点/空格窄 0.33F
			const textW = segs === 1
				? sample.length * font * 0.62
				: segs * font * 0.62 + (sample.length - segs) * font * 0.33
			const chipW = textW + pad + 2 + 12 // 内边距 + 边框 + gap
			const ROW_W = 640 // 预览区可用宽度（rpx，保守值）
			const MAS_W = 130 // 「+N más」占位
			const perRow = Math.max(1, Math.floor(ROW_W / chipW))
			if (total <= perRow && list.length <= perRow) {
				return { shown: list.slice(0, perRow), rest: Math.max(0, total - Math.min(list.length, perRow)) }
			}
			const fit = Math.max(1, Math.floor((ROW_W - MAS_W) / chipW))
			const shown = list.slice(0, fit)
			return { shown, rest: Math.max(0, total - shown.length) }
		},
		validDigitsForSlot() {
			if (this.advType || this.positionInsufficient) return null
			const pattern = this.getModeDigitPattern(this.currentMode)
			if (!pattern) return null
			const positions = this.activePositions
			const slotIndex = this.activeSlotIndex
			if (positions.indexOf(slotIndex) === -1) return null
			const valid = new Set()
			for (let digit = 0; digit <= 9; digit++) {
				const hypothetical = [...this.currentTicket.numbers]
				hypothetical[slotIndex] = digit
				const freq = {}
				let remaining = 0
				positions.forEach(position => {
					const value = hypothetical[position]
					if (value !== null && value !== undefined && value !== '') freq[value] = (freq[value] || 0) + 1
					else remaining++
				})
				if (this.canCompletePattern(Object.values(freq), remaining, pattern)) valid.add(digit)
			}
			return valid
		},
		positionWarning() {
			if (this.advType) {
				if (this.advType === 'SUM' && this.currentTicket.advPositions.length && this.currentTicket.advPositions.length < 2) {
					return this.$t('bet.posSelectSum')
				}
				return ''
			}
			if (this.positionInsufficient) return ''
			if (!this.matchesModePattern(this.currentTicket, this.currentMode) && this.selectedNumberCount === this.modeCount) {
				return this.$t('bet.mobileStep2.patternWarning')
			}
			return ''
		},
		selectedNumberCount() {
			return this.activePositions.filter((position) => {
				const value = this.currentTicket.numbers[position]
				return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))
			}).length
		},
		activeLimits() {
			const mode = this.currentMode || {}
			return {
				minBet: Number(mode.minBetAmount != null ? mode.minBetAmount : 1),
				maxBet: mode.maxBetAmount == null ? null : Number(mode.maxBetAmount),
				stepBet: Number(mode.stepAmount || 1),
				minMp: Number(mode.minMpAmount || 0),
				maxMp: mode.maxMpAmount == null ? null : Number(mode.maxMpAmount),
				stepMp: Number(mode.stepMpAmount || 1)
			}
		},
		mpEnabled() {
			return !this.currentMode || this.currentMode.mpStatus !== false
		},
		mpMax() {
			const configured = this.activeLimits.maxMp
			return configured == null
				? Number(this.currentTicket.unitAmount || 0)
				: Math.min(Number(this.currentTicket.unitAmount || 0), configured)
		},
		mpAmountConfig() {
			return {
				min: this.activeLimits.minMp || 0,
				max: this.mpMax,
				step: this.activeLimits.stepMp || 1
			}
		},
		canDecreaseBase() {
			return Number(this.currentTicket.unitAmount || 0) > this.activeLimits.minBet
		},
		canIncreaseBase() {
			return this.activeLimits.maxBet == null || Number(this.currentTicket.unitAmount || 0) < this.activeLimits.maxBet
		},
		canDecreaseMp() {
			return this.mpEnabled && Number(this.currentTicket.mpAmount || 0) > 0
		},
		canIncreaseMp() {
			return this.mpEnabled && Number(this.currentTicket.mpAmount || 0) < this.mpMax
		},
		currentRates() {
			return this.getTicketPrizeRates(this.currentTicket, this.currentMode)
		},
		basePrize() {
			return Number(this.currentTicket.unitAmount || 0) * this.currentRates.baseRate
		},
		mpPrize() {
			if (!this.mpEnabled) return 0
			return Number(this.currentTicket.mpAmount || 0) * this.currentRates.mpRate
		},
		totalAmount() {
			return this.completedTickets.reduce((total, ticket) => {
				const mode = this.getTicketMode(ticket)
				return total + (Number(ticket.unitAmount || 0) + Number(ticket.mpAmount || 0)) * this.getTicketQuantity(ticket, mode)
			}, 0)
		},
		currentTicketQuantity() {
			return this.getTicketQuantity(this.currentTicket, this.currentMode)
		},
		currentTicketAmount() {
			return (Number(this.currentTicket.unitAmount || 0) + Number(this.currentTicket.mpAmount || 0)) * this.currentTicketQuantity
		},
		submitTotalAmount() {
			// 多场次投注：后端按场次数量倍乘扣款，按钮金额同口径
			const sessions = Math.max(1, this.resolveSubmitPeriodNos().length)
			return this.currentTicketAmount * sessions
		},
		guideHighlightsSubmit() {
			// 引导最后一步展示提交按钮时，强制按钮显示为可用的绿色（遮罩挡住点击，不会误提交）
			const step = this.guideSteps[this.guideStepIndex]
			return this.guideVisible && !!step && step.textKey === 'step5'
		},
		guideHighlightStyle() {
			const rect = this.guideRect
			if (!rect) return { display: 'none' }
			return {
				top: rect.top - 8 + 'px',
				left: rect.left - 8 + 'px',
				width: rect.width + 16 + 'px',
				height: rect.height + 16 + 'px'
			}
		},
		guideTipStyle() {
			const rect = this.guideRect
			if (!rect) return { display: 'none' }
			let winHeight = 812
			try {
				winHeight = window.innerHeight || 812
			} catch (error) {}
			// 目标偏下时提示卡放到目标上方
			if (rect.top + rect.height > winHeight * 0.62) {
				return { bottom: winHeight - rect.top + 20 + 'px' }
			}
			return { top: rect.top + rect.height + 20 + 'px' }
		},
		balanceText() {
			const raw = this.authUserInfo ? this.authUserInfo.money : 0
			const amount = Number(String(raw == null ? 0 : raw).replace(/,/g, ''))
			return this.formatMoney(Number.isFinite(amount) ? amount : 0)
		},
		payableText() {
			return this.formatMoney(this.currentTicketComplete ? this.submitTotalAmount : 0)
		},
		// ===== 快频自营游戏(?game=,如 TRIS_FAST) =====
		isFastGame() {
			return this.gameCode !== 'TRIS'
		},
		fastGameName() {
			// 站点名展示:目前只有 TRIS_FAST;新自营 DIGITS 游戏再加映射
			return this.gameCode === 'TRIS_FAST' ? this.$t('games.fastName') : this.gameCode
		},
		currentFastPeriod() {
			return (this.selectedKeys && this.selectedKeys[0]) || '—'
		},
		fastLastDigits() {
			return this.lastResult && this.lastResult.digits.length ? this.lastResult.digits : ['-', '-', '-', '-', '-']
		},
		fastCardBusy() {
			return this.fastCardState !== 'idle'
		},
		fastCardPeriodText() {
			if (this.fastCardBusy) return this.fastDrawingPeriod ? '#' + this.fastDrawingPeriod : '—'
			return this.lastResult ? '#' + this.lastResult.periodNo : '—'
		},
		fastCardDigits() {
			if (this.fastCardState === 'revealing') return this.fastRevealDigits
			if (this.fastCardState === 'drawing') return ['-', '-', '-', '-', '-']
			return this.fastLastDigits
		},
		// ===== 场次倒计时（与 Step1 同构）=====
		selectedCountdownSession() {
			const selected = new Set(this.selectedKeys || [])
			const timed = (this.sessions || [])
				.filter(session => selected.has(session.key) && Number(session.drawTimeMs || 0) > 0)
				.sort((a, b) => Number(a.drawTimeMs || 0) - Number(b.drawTimeMs || 0))
			return timed.length ? timed[0] : null
		},
		activeRemainingSeconds() {
			const session = this.selectedCountdownSession || {}
			const drawTimeMs = Number(session.drawTimeMs || 0)
			if (!drawTimeMs) return Infinity
			return Math.ceil((drawTimeMs - this.countdownNow) / 1000)
		},
		headerCountdownVisible() {
			return this.activeRemainingSeconds > 0 && this.activeRemainingSeconds <= 600
		},
		headerCountdownUrgent() {
			return this.activeRemainingSeconds > 0 && this.activeRemainingSeconds < 60
		},
		headerClosedVisible() {
			return this.activeRemainingSeconds <= 0 && this.activeRemainingSeconds !== Infinity
		},
		headerTitle() {
			if (this.headerClosedVisible) return this.$t('bet.mobileStep.closed')
			if (this.headerCountdownVisible) {
				return this.$t('bet.mobileStep.countdown', { time: this.formatCountdown(this.activeRemainingSeconds) })
			}
			return this.isFastGame ? this.fastGameName : 'TRIS'
		},
		headerSubtitle() {
			if (this.headerClosedVisible) return this.$t('bet.mobileStep.closedPeriod')
			if (this.headerCountdownVisible) {
				const session = this.selectedCountdownSession || {}
				return `${session.label || (this.isFastGame ? this.fastGameName : 'TRIS')} #${session.sublabel || session.key || ''}`
			}
			return this.isFastGame ? this.$t('bet.fast.headerSubtitle') : this.$t('bet.mobileStep.headerSubtitle')
		},
		isPacksTicket() {
			return this.getPermutationModeType(this.currentMode) === 'PACK'
		},
		isPermutationTicket() {
			const type = this.getPermutationModeType(this.currentMode)
			return type === 'LOCK' || type === 'GRAN'
		},
		showComboPanel() {
			if (this.isPacksTicket || this.isPermutationTicket) return true
			return ['POSITION_DAN', 'NO_POSITION_DAN', 'DAN_TUO', 'COMPOUND'].indexOf(this.advType) !== -1
		},
		advType() {
			return this.getAdvancedModeType(this.currentMode)
		},
		currentModeBetItems() {
			return Array.isArray(this.currentMode && this.currentMode.betItems) ? this.currentMode.betItems : []
		},
		isSumAttrMode() {
			if (this.advType !== 'SUM') return false
			const first = Object.keys(this.currentModeBetItems[0] && this.currentModeBetItems[0].children || {})[0] || ''
			return !/^(SUM|SPAN)_/.test(first)
		},
		isSpanMode() {
			return String(this.currentMode && this.currentMode.configKey || '') === 'SPAN'
		},
		sumDigitLabelPrefix() {
			if (this.isSpanMode) return 'bet.spanDigit.'
			if (String(this.currentMode && this.currentMode.configKey || '') === 'SUM_BSOE') return 'bet.bsoeDigit.'
			return 'bet.sumDigit.'
		},
		sumActiveItem() {
			return this.getSumActiveItem(this.currentTicket, this.currentMode)
		},
		sumChildList() {
			const item = this.sumActiveItem
			if (!item || !item.children) return []
			const entries = Object.keys(item.children).map(key => ({
				value: key,
				num: parseInt(String(key).replace(/^(SUM|SPAN)_/, ''), 10),
				prizeRate: Number(item.children[key] && item.children[key].prizeRate || 0)
			}))
			if (this.isSumAttrMode) {
				return entries.sort((a, b) => ATTR_ORDER.indexOf(a.value) - ATTR_ORDER.indexOf(b.value))
			}
			return entries.sort((a, b) => a.num - b.num)
		},
		sumSelectMax() {
			const item = this.sumActiveItem
			const total = this.sumChildList.length
			if (!item || !total) return 0
			return Math.min(Number(item.maxSelectCount || total) || total, total)
		},
		isAllSumSelected() {
			return this.sumSelectMax > 0 && this.currentTicket.advSelectedKeys.length >= this.sumSelectMax
		},
		sortedBetItems() {
			const items = this.currentModeBetItems
			if (this.isAttrTypeMode) {
				return [...items].sort((a, b) => ATTR_ORDER.indexOf(String(a.configKey)) - ATTR_ORDER.indexOf(String(b.configKey)))
			}
			return items
		},
		isAttrTypeMode() {
			if (this.advType !== 'TYPE') return false
			const first = String(this.currentModeBetItems[0] && this.currentModeBetItems[0].configKey || '')
			return ATTR_ORDER.indexOf(first) !== -1
		},
		isCombinationTypeMode() {
			const configKey = String(this.currentMode && this.currentMode.configKey || '').toUpperCase()
			return ['PAIR', 'PATTERN_COMBO', 'STRAIGHT'].indexOf(configKey) !== -1
		},
		isAllBetItemsSelected() {
			const total = this.currentModeBetItems.length
			return total > 0 && this.currentTicket.advSelectedKeys.length >= total
		},
		danMaxN() {
			return Math.max(1, this.currentModeBetItems.length || 4)
		},
		danDigitMax() {
			return Math.min(Number(this.currentMode && this.currentMode.maxSelectCount || 5) || 5, 10)
		},
		danActiveBetItem() {
			const count = this.currentTicket.danPositions.length
			if (!count) return null
			return this.currentModeBetItems.find(item => String(item.configKey || '').indexOf(count + 'D') !== -1) || null
		},
		danBetCount() {
			return this.getDanBetCount(this.currentTicket)
		},
		danColumns() {
			return POSITION_LABELS.map((label, idx) => ({
				idx,
				label,
				active: this.currentTicket.danPositions.indexOf(idx) !== -1,
				digits: this.currentTicket.danDigits[idx] || []
			}))
		},
		unposTiers() {
			return this.currentModeBetItems
				.map(item => {
					const match = String(item.configKey || '').match(/(\d)D/)
					return {
						n: match ? Number(match[1]) : 0,
						configKey: item.configKey,
						prizeRate: Number(item.prizeRate || 0),
						mpPrizeRate: Number(item.mpPrizeRate || 0)
					}
				})
				.filter(tier => tier.n > 0)
				.sort((a, b) => a.n - b.n)
		},
		unposActiveItem() {
			return this.unposTiers.find(tier => tier.n === this.currentTicket.unposN) || null
		},
		unposDigitMax() {
			return Math.min(Number(this.currentMode && this.currentMode.maxSelectCount || 6) || 6, 10)
		},
		unposBetCount() {
			return this.getUnposBetCount(this.currentTicket)
		},
		dtuoMinDan() {
			return Math.max(1, Number(this.currentMode && this.currentMode.minDanCount || 1))
		},
		dtuoDanRangeText() {
			// 上限为 1 时只显示「1」，有区间才显示「1-2」这类
			return this.dtuoMinDan === this.dtuoMaxDan ? String(this.dtuoMaxDan) : `${this.dtuoMinDan}-${this.dtuoMaxDan}`
		},
		dtuoMaxDan() {
			return Math.max(this.dtuoMinDan, Number(this.currentMode && this.currentMode.maxDanCount || 1))
		},
		dtuoMaxTuo() {
			return Math.max(1, Number(this.currentMode && this.currentMode.maxTuoCount || 1))
		},
		dtuoRepeatable() {
			return !!(this.currentMode && this.currentMode.danRepeatable)
		},
		dtuoTuoNeed() {
			const digitCount = Number(this.currentMode && this.currentMode.digitCount || 0)
			return Math.max(digitCount - this.currentTicket.dtuoDan.length, 0)
		},
		dtuoDanCountMap() {
			return this.currentTicket.dtuoDan.reduce((map, digit) => {
				map[digit] = (map[digit] || 0) + 1
				return map
			}, {})
		},
		dtuoBetCount() {
			return this.getDanTuoBetCount(this.currentTicket, this.currentMode)
		},
		compoundN() {
			return Math.max(1, Number(this.currentMode && this.currentMode.minSelectCount || 1))
		},
		compoundMax() {
			return Math.max(this.compoundN, Number(this.currentMode && this.currentMode.maxSelectCount || this.compoundN))
		},
		dtIsCustom() {
			return String(this.currentMode && this.currentMode.key || '') === 'CUSTOM_POSITION'
		},
		dtCells() {
			const dragon = this.currentTicket.dtDragonPositions
			const tiger = this.currentTicket.dtTigerPositions
			const custom = this.dtIsCustom
			const cells = POSITION_LABELS.map((label, idx) => {
				const side = dragon.indexOf(idx) !== -1 ? 'dragon' : (tiger.indexOf(idx) !== -1 ? 'tiger' : '')
				return { key: 'dt-' + idx, idx, label, side, disabled: !custom && !side }
			})
			if (!custom) cells.splice(2, 1, { key: 'dt-vs', vs: true })
			return cells
		},
		dtPositionReady() {
			if (!this.dtIsCustom) return true
			return this.currentTicket.dtDragonPositions.length > 0 && this.currentTicket.dtTigerPositions.length > 0
		},
		dtPositionInsufficient() {
			return this.advType === 'DRAGON_TIGER' && this.dtIsCustom && !this.dtPositionReady
		},
		compoundPositionInsufficient() {
			return this.advType === 'COMPOUND' && (this.currentTicket.advPositions || []).length !== this.compoundN
		},
		dtuoDigitCount() {
			return Math.max(1, Number(this.currentMode && this.currentMode.digitCount || 1))
		},
		dtuoPositionInsufficient() {
			return this.advType === 'DAN_TUO' && (this.currentTicket.advPositions || []).length !== this.dtuoDigitCount
		},
		packsComboRows() {
			if (!this.isPacksTicket) return []
			const components = this.getPacksComponents(this.currentMode)
			const prizeMap = this.getPacksPrizeMap(this.currentMode)
			const quantities = this.getTicketPacksQuantities(this.currentTicket, this.currentMode)
			const order = ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3', 'PAR_INICIAL', 'PAR_FINAL', 'INICIAL', 'FINAL']
			const keys = Object.keys(components)
			const orderedKeys = [
				...order.filter(key => keys.indexOf(key) !== -1),
				...keys.filter(key => order.indexOf(key) === -1)
			]
			return orderedKeys.map(configKey => {
				const minQty = Math.max(1, Number(components[configKey] || 1))
				return {
					configKey,
					label: this.getModeLabel(configKey, configKey),
					minQty,
					qty: Math.max(minQty, Number(quantities[configKey] || minQty)),
					prizeRate: Number(prizeMap[configKey] && prizeMap[configKey].prizeRate || 0)
				}
			})
		},
		mpPrizeTable() {
			const ORDER = ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3', 'PAR_INICIAL', 'PAR_FINAL', 'INICIAL', 'FINAL']
			const fmt = value => '$' + Number(value || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
			const modes = this.modeList || []
			return ORDER
				.map(key => modes.find(mode => mode.configKey === key))
				.filter(Boolean)
				.map(mode => {
					const baseRate = Number(mode.prizeRate || 0)
					const mpRate = Number(mode.mpPrizeRate || 0)
					return [mode.label || mode.configKey, fmt(baseRate), fmt(mpRate), fmt(baseRate + mpRate)]
				})
		},
		mpInfoRates() {
			const modes = Array.isArray(this.modeList) ? this.modeList : []
			const validMpRates = modes
				.map(mode => Number(mode && mode.mpPrizeRate || 0))
				.filter(rate => Number.isFinite(rate) && rate > 0)
			const direct5 = modes.find(mode => String(mode && mode.configKey || '').toUpperCase() === 'DIRECTA_5') || {}
			const baseRate = Number(direct5.prizeRate || 0)
			const mpRate = Number(direct5.mpPrizeRate || 0)
			const baseStake = 4
			const mpStake = 2
			const basePrize = baseRate * baseStake
			const mpPrize = mpRate * mpStake
			return {
				minMpRate: validMpRates.length ? Math.min(...validMpRates) : 0,
				maxMpRate: validMpRates.length ? Math.max(...validMpRates) : 0,
				baseRate,
				mpRate,
				baseStake,
				mpStake,
				basePrize,
				mpPrize,
				totalPrize: basePrize + mpPrize,
				legendStake: 2,
				legendPrize: baseRate * 2
			}
		},
		mpInfoTitleText() {
			return this.$t('bet.mpInfoTitle', {
				maxPrize: this.mpInfoMoney(this.mpInfoRates.maxMpRate)
			})
		},
		mpInfoSec1DescText() {
			return this.$t('bet.mpInfoSec1Desc', {
				minRate: this.mpInfoNumber(this.mpInfoRates.minMpRate),
				maxRate: this.mpInfoNumber(this.mpInfoRates.maxMpRate)
			})
		},
		mpInfoSec5LegendText() {
			return this.$t('bet.mpInfoSec5Legend', {
				stake: this.mpInfoMoney(this.mpInfoRates.legendStake),
				prize: this.mpInfoMoney(this.mpInfoRates.legendPrize)
			})
		},
		mpHowToWin() {
			return `<div style="color:rgba(var(--th-tx-rgb), 0.75);font-size:13px;line-height:1.8">${this.$t('bet.mpInfoSec3Desc')}</div>`
		},
		mpPrizesDesc() {
			const rates = this.mpInfoRates
			const text = this.$t('bet.mpInfoSec4Desc', {
				baseStake: this.mpInfoMoney(rates.baseStake),
				mpStake: this.mpInfoMoney(rates.mpStake),
				baseRate: this.mpInfoMoney(rates.baseRate),
				basePrize: this.mpInfoMoney(rates.basePrize),
				mpRate: this.mpInfoMoney(rates.mpRate),
				mpPrize: this.mpInfoMoney(rates.mpPrize),
				totalPrize: this.mpInfoMoney(rates.totalPrize)
			})
			return `<div style="color:rgba(var(--th-tx-rgb), 0.75);font-size:13px;line-height:1.8">${text}</div>`
		},
		mpModeDiff() {
			return `<div style="color:rgba(var(--th-tx-rgb), 0.75);font-size:13px;line-height:1.8">${this.$t('bet.mpInfoSec6Desc')}</div>`
		},
		comboPreviewSizeClass() {
			// 收起态组合预览按位数分级字号，位数越多字号越小，避免长组合溢出格子
			const first = (this.comboPreview && this.comboPreview.shown && this.comboPreview.shown[0]) || ''
			const segs = String(first).split('·').length
			if (segs >= 5) return 'combo-size-xs'
			if (segs === 4) return 'combo-size-sm'
			if (segs === 3) return 'combo-size-md'
			return ''
		},
		positionHelpItems() {
			return [
				{ key: 'p1', code: 'DM', hi: 0 },
				{ key: 'p2', code: 'UM', hi: 1 },
				{ key: 'p3', code: 'C', hi: 2 },
				{ key: 'p4', code: 'D', hi: 3 },
				{ key: 'p5', code: 'U', hi: 4 }
			].map(item => ({
				...item,
				name: this.$t(`bet.positionHelp.${item.key}.name`),
				desc: this.$t(`bet.positionHelp.${item.key}.desc`),
				digits: ['1', '2', '3', '4', '5']
			}))
		}
	},
	watch: {
		currentTicketComplete(next, previous) {
			if (next && !previous) this.showCompletionHints()
			if (!next) this.hideCompletionHints()
		},
		tickets: {
			deep: true,
			handler() {
				this.scheduleTicketsPersist()
			}
		},
		currentIndex() {
			this.scheduleTicketsPersist()
		}
	},
	onLoad(options) {
		this.bootStep2(options || {})
	},
	onShow() {
		this.refreshCachedBalance()
		// 快捷模式:从充值页等处回来,若选号被某条返回路径清掉/重建而草稿还在,重新套用(幂等,有选号时不动)
		if (this.quickFunnel) this.reapplyQuickDraftIfEmpty()
		// 快频模式:后台回来当前期可能早已封盘,直接重拉当前期
		if (this.isFastGame && this._gameInited) {
			const s = (this.sessions || [])[0]
			if (!s || this.isSessionClosed(s)) this.loadFastRound()
		}
		// #ifdef H5
		// iOS 键盘可能遗留 window 滚动偏移，会让 fixed 头部/票据导航错位，显示前归零
		try {
			if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
				window.scrollTo(0, 0)
				if (document.scrollingElement) document.scrollingElement.scrollTop = 0
			}
		} catch (error) {}
		// #endif
	},
	created() {
		// 游戏相关初始化(配置/期次/票据)统一走 initGameContext。
		// 独立页 created 先读路由 query，避免 onLoad 没触发时不拉配置和期次。
		if (this.embedded) this.initGameContext('TRIS')
		else this.bootStep2((this.$route && this.$route.query) || {})
		// 订阅全局登录态：登录/登出/余额刷新时同步底栏余额
		this._unsubGlobalState = subscribeGlobalState((state) => {
			this.authUserInfo = state.userInfo || null
		})
	},
	activated() {
		this.refreshCachedBalance()
		// 首页 tris tab 内嵌走 keep-alive，切走再切回不会重建实例。
		// 再次进入不沿用上次手选的玩法，统一回到后二，号码清空。
		// 快捷拉新 / solo 落地页往返充值或开奖历史时保留当前选号。
		if (this._everActivated && !this.quickFunnel && !this.soloMode) {
			this.resetTicketsToDefaultMode()
		}
		this._everActivated = true
		this.$nextTick(() => {
			this.ensurePcHScrolls()
			this.lockHScrollHosts()
		})
	},
	// Vue3 里 beforeDestroy 已更名 beforeUnmount,旧钩子不会触发 —— 之前清理全挂在 beforeDestroy 上,
	// 页面栈弹出后倒计时/WS/音频继续裸奔(快频模式每期封盘前都响一声就是这个原因)。两个名字都挂以防编译目标差异
	// 鼠标拖动监听必须在首次渲染就挂上。updated 不会在挂载时执行，只写在 updated 里的话，页面不发生二次渲染就永远拖不动。
	mounted() {
		this.$nextTick(() => {
			this.ensurePcHScrolls()
			this.lockHScrollHosts()
		})
	},
	updated() {
		this.ensurePcHScrolls()
		this.lockHScrollHosts()
	},
	beforeUnmount() {
		this.teardownStep2()
	},
	beforeDestroy() {
		this.teardownStep2()
	},
	methods: {
		bootStep2(options) {
			if (this._step2Booted) return
			this._step2Booted = true
			const raw = String((options && (options.sessions || options.session)) || '')
			this.entrySessions = raw ? raw.split(',').map(key => key.trim()).filter(Boolean) : []
			this._entryOptions = options || {}
			this._entryPositions = String((options && options.positions) || '')
				.split(',')
				.map((item) => Number(item))
				.filter((item) => Number.isInteger(item) && item >= 0 && item < 5)
			this._entryPrefill = readLiveFollowPrefill(options)
			this._entryModePending = !!((options && (options.mode || options.tab)) || this._entryPrefill)
			this._entryPrefillDeadline = Date.now() + 8000
			this.quickFunnel = String((options && options.quick) || '') === '1'
			this.soloMode = String((options && options.solo) || '') === '1'
			this._skipTicketRestore = this.quickFunnel || !!(options && options.mode)
			if (this.quickFunnel) this._quickDraft = this.readQuickDraft()
			const game = String((options && options.game) || '').trim().toUpperCase()
			this.initGameContext(game && game !== 'TRIS' ? game : 'TRIS')
			this.applyEntryModeIntent()
		},
		// 头部右上角:solo 落地页 = 开奖历史(独立 result 页),普通页 = 我的注单
		onHeaderRecords() {
			if (this.soloMode) {
				navigateToWithProgress({ url: '/results-history' })
				return
			}
			this.goViewBets()
		},
		// 头部「看开奖历史」:独立历史页,带上当前游戏编码(TRIS / TRIS_FAST)
		openDrawHistory() {
			const gameCode = String(this.gameCode || 'TRIS').trim() || 'TRIS'
			navigateToWithProgress({ url: `/results-history?g=${encodeURIComponent(gameCode)}` })
		},
		openOfficialResults() {
			const url = siteConfig.officialResultsUrl || 'https://www.loterianacional.gob.mx/Tris/Resultados'
			if (typeof window !== 'undefined' && typeof window.open === 'function') {
				window.open(url, '_blank', 'noopener,noreferrer')
				return
			}
			if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
				plus.runtime.openURL(url)
			}
		},
		teardownStep2() {
			if (this._tornDown) return
			this._tornDown = true
			this.stopCountdownTimer()
			if (this._offWsRace) { this._offWsRace(); this._offWsRace = null }
			if (this._beepAudio) { try { this._beepAudio.destroy() } catch (e) {} this._beepAudio = null }
			if (this._fastRetryTimer) { clearTimeout(this._fastRetryTimer); this._fastRetryTimer = null }
			if (this._flashTimer) { clearTimeout(this._flashTimer); this._flashTimer = null }
			this.stopFastReveal()
			if (this._successToastTimer) clearTimeout(this._successToastTimer)
			if (this._viewBetsTimer) clearTimeout(this._viewBetsTimer)
			if (this._guideStartTimer) clearTimeout(this._guideStartTimer)
			if (this._guideLocateTimer) clearTimeout(this._guideLocateTimer)
			if (this._randomSpinTimer) clearTimeout(this._randomSpinTimer)
			if (this._unsubGlobalState) this._unsubGlobalState()
			if (this._unsubscribeBetConfig) this._unsubscribeBetConfig()
			if (this._completionHintTimer) clearTimeout(this._completionHintTimer)
			if (this._ticketTransitionTimer) clearTimeout(this._ticketTransitionTimer)
			if (this._warningShakeTimer) clearTimeout(this._warningShakeTimer)
			if (this._modeFocusTimer) clearTimeout(this._modeFocusTimer)
			this.detachHScrollDrag()
			this.unbindPcHScrolls()
			if (this._persistTimer) clearTimeout(this._persistTimer)
			this.persistTickets()
		},
		refreshCachedBalance() {
			if (!isLoggedIn(getAuthSession())) return

			// 独立页面首次进入时 onShow/activated 可能紧邻触发，避免重复请求。
			const now = Date.now()
			if (now - (this._lastBalanceRefreshAt || 0) < 500) return
			this._lastBalanceRefreshAt = now
			refreshGlobalUserInfo({ force: true }).catch(() => {})
		},
		goPlayRules() {
			navigateToWithProgress({ url: '/play-rules' })
		},
		getFallbackModes() {
			return [
				{ key: 'direct5', configKey: 'DIRECTA_5', count: 5, startPos: 1, level: 'basic', prizeRate: 50000, mpPrizeRate: 200000, mpStatus: false },
				{ key: 'direct4', configKey: 'DIRECTA_4', count: 4, startPos: 2, level: 'basic', prizeRate: 5000, mpPrizeRate: 20000, mpStatus: true },
				{ key: 'direct3', configKey: 'DIRECTA_3', count: 3, startPos: 3, level: 'basic', prizeRate: 500, mpPrizeRate: 2000, mpStatus: true },
				{ key: 'front2', configKey: 'PAR_INICIAL', count: 2, startPos: 4, level: 'basic', prizeRate: 50, mpPrizeRate: 200, mpStatus: false },
				{ key: 'back2', configKey: 'PAR_FINAL', count: 2, startPos: 4, level: 'basic', prizeRate: 50, mpPrizeRate: 200, mpStatus: false },
				{ key: 'first1', configKey: 'INICIAL', count: 1, startPos: 1, level: 'basic', prizeRate: 5, mpPrizeRate: 20, mpStatus: true },
				{ key: 'last1', configKey: 'FINAL', count: 1, startPos: 5, level: 'basic', prizeRate: 5, mpPrizeRate: 20, mpStatus: true }
			].map(mode => ({
				...mode,
				label: this.getModeLabel(mode.key, mode.configKey),
				desc: this.getModeDesc(mode.key, mode.configKey),
				minBetAmount: 1,
				maxBetAmount: null,
				stepAmount: 1,
				minMpAmount: 0,
				maxMpAmount: null,
				stepMpAmount: 1
			}))
		},
		normalizeMode(item, parent) {
			const key = item.key || item.configKey
			return {
				...item,
				key,
				configKey: item.configKey || key,
				label: this.getModeLabel(key, item.configKey),
				desc: this.getModeDesc(key, item.configKey),
				count: Number(item.count || this.inferModeCount(item) || 1),
				startPos: this.isFront2Mode(item) ? 4 : Number(item.startPos || this.inferModeStartPos(item) || 1),
				level: item.level || (parent && parent.level) || 'basic',
				groupKey: parent && parent.key ? parent.key : key,
				minBetAmount: item.minBetAmount != null ? Number(item.minBetAmount) : 1,
				maxBetAmount: item.maxBetAmount != null ? Number(item.maxBetAmount) : null,
				stepAmount: item.stepAmount != null ? Number(item.stepAmount) : 1,
				minMpAmount: item.minMpAmount != null ? Number(item.minMpAmount) : 0,
				maxMpAmount: item.maxMpAmount != null ? Number(item.maxMpAmount) : null,
				stepMpAmount: item.stepMpAmount != null ? Number(item.stepMpAmount) : 1,
				prizeRate: Number(item.prizeRate != null ? item.prizeRate : this.getMaxNestedRate(item, 'prizeRate')),
				mpPrizeRate: Number(item.mpPrizeRate != null ? item.mpPrizeRate : this.getMaxNestedRate(item, 'mpPrizeRate')),
				mpStatus: item.mpStatus !== false
			}
		},
		getMaxNestedRate(node, field) {
			let max = Number(node && node[field] || 0)
			const visit = (value) => {
				if (!value) return
				if (Array.isArray(value)) {
					value.forEach(visit)
					return
				}
				if (typeof value !== 'object') return
				max = Math.max(max, Number(value[field] || 0))
				Object.keys(value).forEach(key => {
					if (['children', 'components', 'betItems'].indexOf(key) === -1) return
					const nested = value[key]
					if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
						Object.keys(nested).forEach(nestedKey => visit(nested[nestedKey]))
						return
					}
					visit(nested)
				})
			}
			visit(node)
			return max
		},
		// 独立落地页(solo):玩法只保留两位直选(前2/后2),排列/进阶/其他位数全部不进列表
		filterSoloModes(list) {
			if (!this.soloMode) return list
			return (list || []).filter(mode => mode
				&& Number(mode.count) === 2
				&& mode.level !== 'advanced'
				&& !this.getPermutationModeType(mode))
		},
		getConfigKeyVariants(key) {
			const target = String(key || '').toUpperCase()
			const variants = [target]
			if (target === 'PACK') variants.push('PACKS')
			if (target === 'PACKS') variants.push('PACK')
			return variants.filter(Boolean)
		},
		findBetConfigNodeByKey(key) {
			const targets = this.getConfigKeyVariants(key)
			if (!targets.length) return null
			const visited = new Set()
			const walk = (node, propertyKey = '') => {
				if (!node || typeof node !== 'object' || visited.has(node)) return null
				visited.add(node)
				if (Array.isArray(node)) {
					for (let index = 0; index < node.length; index++) {
						const found = walk(node[index])
						if (found) return found
					}
					return null
				}
				const values = [propertyKey, node.configKey, node.key, node.playCode]
					.map(value => String(value || '').toUpperCase())
				if (values.some(value => targets.indexOf(value) !== -1)) return node
				const nestedKeys = ['children', 'components', 'betItems']
				for (let index = 0; index < nestedKeys.length; index++) {
					const nested = node[nestedKeys[index]]
					if (!nested || typeof nested !== 'object') continue
					if (Array.isArray(nested)) {
						const found = walk(nested)
						if (found) return found
						continue
					}
					const keys = Object.keys(nested)
					for (let childIndex = 0; childIndex < keys.length; childIndex++) {
						const childKey = keys[childIndex]
						const found = walk(nested[childKey], childKey)
						if (found) return found
					}
				}
				return null
			}
			return walk(this.normalizedGameBetConfig)
		},
		getModePrizeRates(mode) {
			if (!mode) return { baseRate: 0, mpRate: 0 }
			if (this.getPermutationModeType(mode) === 'PACK') {
				const { baseRate, mpRate } = this.getPacksAggregatePrizeRates(mode, this.getPacksComponents(mode))
				if (baseRate > 0 || mpRate > 0) return { baseRate, mpRate }
			}
			if (mode.basePrizeRef) {
				const referenced = this.findBetConfigNodeByKey(mode.basePrizeRef)
				if (referenced) {
					return {
						baseRate: Number(referenced.prizeRate != null ? referenced.prizeRate : this.getMaxNestedRate(referenced, 'prizeRate')) || 0,
						mpRate: Number(referenced.mpPrizeRate != null ? referenced.mpPrizeRate : this.getMaxNestedRate(referenced, 'mpPrizeRate')) || 0
					}
				}
			}
			const configNode = this.findBetConfigNodeByKey(mode.configKey || mode.key)
			const source = configNode || mode
			return {
				baseRate: Number(mode.prizeRate || this.getMaxNestedRate(source, 'prizeRate') || this.getMaxNestedRate(mode, 'prizeRate')) || 0,
				mpRate: Number(mode.mpPrizeRate || this.getMaxNestedRate(source, 'mpPrizeRate') || this.getMaxNestedRate(mode, 'mpPrizeRate')) || 0
			}
		},
		getModeDisplayRate(mode) {
			if (this.getAdvancedModeType(mode) === 'NO_POSITION_DAN' && this.unposActiveItem) {
				return Number(this.unposActiveItem.prizeRate || 0)
			}
			const rate = this.getModePrizeRates(mode).baseRate
			if (!isLock120Play(mode)) return rate
			return direct5PrizeRateForPositions(rate, this.currentTicket && this.currentTicket.positions)
		},
		getModeTranslationKey(key, configKey) {
			const code = String(configKey || key || '').toUpperCase()
			const map = {
				DIRECTA_5: 'direct5', DIRECTA_4: 'direct4', DIRECTA_3: 'direct3',
				PAR_INICIAL: 'front2', PAR_FINAL: 'back2', INICIAL: 'first1', FINAL: 'last1',
				PACK: 'packs', PACKS: 'packs', LOCK_120: 'lock120', LOCK_24: 'lock24',
				LOCK_12: 'lock12', LOCK_6: 'lock6', LOCK_4: 'lock4', GRAN_3: 'gran3', GRAN_6: 'gran6'
			}
			return map[code] || String(key || code)
		},
		getTranslatedText(path) {
			const value = this.$t(path)
			return value && value !== path ? String(value) : ''
		},
		getModeLabel(key, configKey) {
			const translationKey = this.getModeTranslationKey(key, configKey)
			return this.getTranslatedText(`bet.modes.${translationKey}`)
				|| this.getTranslatedText(`bet.betItem.${String(configKey || key || '').toUpperCase()}`)
				|| String(configKey || key || '').replace(/_/g, '-')
		},
		getModeDesc(key, configKey) {
			const translationKey = this.getModeTranslationKey(key, configKey)
			return this.getTranslatedText(`bet.modeBrief.${translationKey}`)
				|| this.getModeLabel(key, configKey)
		},
		inferModeCount(mode) {
			const code = String(mode && (mode.configKey || mode.key) || '').toUpperCase()
			const map = {
				DIRECTA_5: 5, DIRECTA_4: 4, DIRECTA_3: 3, PAR_INICIAL: 2, PAR_FINAL: 2,
				INICIAL: 1, FINAL: 1, LOCK_120: 5, LOCK_24: 4, LOCK_12: 4,
				LOCK_6: 4, LOCK_4: 4, GRAN_3: 3, GRAN_6: 3, PACK: 5, PACKS: 5
			}
			return map[code] || 1
		},
		inferModeStartPos(mode) {
			const code = String(mode && (mode.configKey || mode.key) || '').toUpperCase()
			const map = { DIRECTA_5: 1, DIRECTA_4: 2, DIRECTA_3: 3, PAR_INICIAL: 4, PAR_FINAL: 4, INICIAL: 1, FINAL: 5 }
			return map[code] || Math.max(1, 6 - this.inferModeCount(mode))
		},
		// 默认玩法:普通页和 solo 落地页都是后二
		getDefaultBasicMode() {
			const norm = (value) => String(value || '').replace(/[^a-z0-9]/gi, '').toUpperCase()
			const wanted = ['PARFINAL', 'BACK2']
			return this.basicModes.find(mode => mode && (wanted.indexOf(norm(mode.configKey)) !== -1 || wanted.indexOf(norm(mode.key)) !== -1))
				|| this.basicModes[0]
				|| this.getFallbackModes()[0]
		},
		ensureTicketModes() {
			const first = this.getDefaultBasicMode()
			if (!first) return
			this.tickets.forEach((ticket) => {
				const found = this.modeList.find(mode => mode.key === ticket.modeKey)
				if (!found) {
					ticket.modeKey = first.key
					ticket.positions = this.getDefaultPositions(first)
					ticket.activeSlotIndex = ticket.positions[0] == null ? 0 : ticket.positions[0]
					ticket.unitAmount = Number(first.minBetAmount || 1)
					ticket.mpAmount = 0
				}
				this.syncTicketAmountInputs(ticket)
			})
		},
		getTicketMode(ticket) {
			return this.modeList.find(mode => mode.key === ticket.modeKey)
				|| this.getDefaultBasicMode()
				|| this.modeList[0]
		},
		getDefaultPositions(mode) {
			// 直选2默认后二：D、U，不要落在前两位 DM、UM
			if (this.isFront2Mode(mode) || this.isBack2Mode(mode)) return [3, 4]
			const count = Math.max(1, Math.min(5, Number(mode && mode.count) || 1))
			const start = Math.max(0, Math.min(4, Number(mode && mode.startPos || 1) - 1))
			const result = []
			for (let offset = 0; offset < count; offset++) {
				if (start + offset < 5) result.push(start + offset)
			}
			if (result.length === count) return result
			return Array.from({ length: count }, (_, index) => 5 - count + index)
		},
		selectTicket(index, direction = '') {
			this.hideCompletionHints()
			const nextIndex = Math.max(0, Math.min(this.tickets.length - 1, Number(index) || 0))
			if (nextIndex !== this.currentIndex) {
				const transitionDirection = direction || (nextIndex > this.currentIndex ? 'next' : 'previous')
				this.startTicketTransition(transitionDirection)
				this.ticketTransitionKey += 1
			}
			this.currentIndex = nextIndex
			const mode = this.getTicketMode(this.currentTicket)
			this.modeTab = mode && mode.level === 'advanced' ? 'advanced' : 'basic'
			this.scrollTicketIntoView()
			this.$nextTick(() => {
				if (this.currentTicketComplete) this.showCompletionHints()
			})
		},
		resolveStageNode(ref) {
			const target = Array.isArray(ref) ? ref[0] : ref
			if (!target) return null
			if (typeof target.cloneNode === 'function') return target
			return target.$el || null
		},
		startTicketTransition(direction) {
			const isPrevious = direction === 'previous'
			// #ifdef H5
			this.ticketTransitionEnabled = true
			this.ticketTransitionOffset = 0
			const viewport = this.resolveStageNode(this.$refs.ticketTransitionViewport)
			const currentStage = this.resolveStageNode(this.$refs.ticketEditorStage)
			let outgoingStage = null
			let previousHeight = 0
			if (viewport && currentStage) {
				viewport.querySelectorAll('.ticket-editor-stage--outgoing').forEach(stage => stage.remove())
				previousHeight = currentStage.getBoundingClientRect().height
				viewport.style.transition = 'none'
				viewport.style.minHeight = `${previousHeight}px`
				outgoingStage = currentStage.cloneNode(true)
				outgoingStage.removeAttribute('ref')
				outgoingStage.classList.remove('ticket-slide-next', 'ticket-slide-previous')
				outgoingStage.classList.add('ticket-editor-stage--outgoing')
				outgoingStage.setAttribute('aria-hidden', 'true')
				viewport.appendChild(outgoingStage)
			}
			this.ticketTransitionClass = isPrevious ? 'ticket-slide-previous' : 'ticket-slide-next'
			this.$nextTick(() => {
				// 出场动画类与新舞台的入场动画类在同一帧生效，两张卡片才能同步平移、无缝衔接
				if (outgoingStage) {
					outgoingStage.classList.add(isPrevious ? 'ticket-slide-out-previous' : 'ticket-slide-out-next')
				}
				if (viewport) {
					const incomingStage = this.resolveStageNode(this.$refs.ticketEditorStage)
					const nextHeight = incomingStage ? incomingStage.getBoundingClientRect().height : 0
					if (nextHeight && previousHeight && Math.abs(nextHeight - previousHeight) > 1) {
						void viewport.offsetHeight
						viewport.style.transition = 'min-height 460ms cubic-bezier(0.22, 0.72, 0.22, 1)'
						viewport.style.minHeight = `${nextHeight}px`
					}
				}
				if (this._ticketTransitionTimer) clearTimeout(this._ticketTransitionTimer)
				this._ticketTransitionTimer = setTimeout(() => {
					if (outgoingStage) outgoingStage.remove()
					if (viewport) {
						viewport.style.minHeight = ''
						viewport.style.transition = ''
					}
					this.ticketTransitionClass = ''
				}, 500)
			})
			// #endif
			// #ifndef H5
			this.ticketTransitionClass = ''
			this.ticketTransitionEnabled = false
			this.ticketTransitionOffset = isPrevious ? -100 : 100
			this.$nextTick(() => {
				const startIncomingTransition = () => {
					this.ticketTransitionEnabled = true
					this.ticketTransitionOffset = 0
				}
				if (typeof requestAnimationFrame === 'function') {
					requestAnimationFrame(startIncomingTransition)
					return
				}
				setTimeout(startIncomingTransition, 16)
			})
			// #endif
		},
		scrollTicketIntoView() {
			this.$nextTick(() => {
				this.ticketScrollLeft = Math.max(0, this.currentIndex * 34 - 110)
			})
		},
		goNextTicket() {
			// 顺序切换（不跳过已完成的注单），方便用户左右翻看已填的注单
			this.selectTicket((this.currentIndex + 1) % this.tickets.length, 'next')
		},
		goPreviousTicket() {
			if (this.currentIndex <= 0) return
			this.selectTicket(this.currentIndex - 1, 'previous')
		},
		selectMode(mode) {
			if (!mode) return
			if (this.currentMode && this.currentMode.key === mode.key) return
			this.currentTicket.modeKey = mode.key
			if (this.isBack2Mode(mode) || this.isFront2Mode(mode)) this.$set(this.currentTicket, 'pairTab', 'quick')
			this.currentTicket.numbers = [null, null, null, null, null]
			this.currentTicket.positions = this.getDefaultPositions(mode)
			this.currentTicket.activeSlotIndex = this.currentTicket.positions[0] == null ? 0 : this.currentTicket.positions[0]
			this.currentTicket.unitAmount = Number(mode.minBetAmount || 1)
			this.currentTicket.mpAmount = 0
			this.currentTicket.packsQuantities = null
			this.comboExpanded = false
			this.comboInfoOpen = false
			this.resetAdvancedSelections(this.currentTicket)
			this.applyAdvancedDefaults(this.currentTicket, mode)
			this.syncTicketAmountInputs(this.currentTicket)
		},
		showCompletionHints() {
			// 提示常驻，等待玩家下一次操作后再由 noteUserActivity 延时收起
			if (this._completionHintTimer) clearTimeout(this._completionHintTimer)
			this._completionHintTimer = null
			this.completionHintVisible = true
		},
		noteUserActivity() {
			if (!this.completionHintVisible) return
			if (this._completionHintTimer) clearTimeout(this._completionHintTimer)
			this._completionHintTimer = setTimeout(() => {
				this.completionHintVisible = false
			}, 1000)
		},
		hideCompletionHints() {
			if (this._completionHintTimer) clearTimeout(this._completionHintTimer)
			this._completionHintTimer = null
			this.completionHintVisible = false
		},
		togglePosition(position) {
			if (this.isRapidoPlay) {
				this.switchRapidoPosition(position)
				return
			}
			if (!this.positionEditable) return
			const positions = [...this.activePositions]
			const index = positions.indexOf(position)
			if (index !== -1) {
				if (this.flexiblePositionPlay && positions.length <= 1) {
					uni.showToast({ title: this.$t('bet.posSelectAtLeast', { n: 1 }), icon: 'none' })
					return
				}
				positions.splice(index, 1)
				this.currentTicket.numbers.splice(position, 1, null)
			} else {
				if (positions.length >= this.modeCount) {
					uni.showToast({ title: this.$t('bet.mobileStep.maxPositions', { count: this.modeCount }), icon: 'none' })
					return
				}
				positions.push(position)
			}
			this.currentTicket.positions = positions.sort((a, b) => a - b)
			// 选位不足时不移动焦点（此时格子不高亮）；选位补满的瞬间把焦点落到第一个空格
			const positionReady = this.flexiblePositionPlay
				? this.currentTicket.positions.length >= 1
				: this.currentTicket.positions.length === this.modeCount
			if (positionReady) {
				const firstEmpty = this.currentTicket.positions.find(item => this.currentTicket.numbers[item] === null)
				this.currentTicket.activeSlotIndex = firstEmpty != null ? firstEmpty : this.currentTicket.positions[0]
			}
		},
		setActiveSlot(position) {
			if (this.activePositions.indexOf(position) === -1) return
			this.currentTicket.activeSlotIndex = position
		},
		shakeWarning() {
			this.warningShakeTick += 1
			clearTimeout(this._warningShakeTimer)
			this._warningShakeTimer = setTimeout(() => {
				this.warningShakeTick = 0
			}, 450)
		},
		shakePositionWarning() {
			if (!this.positionInsufficient) return
			this.shakeWarning()
		},
		tapDigit(digit) {
			if (this.positionInsufficient) {
				this.shakePositionWarning()
				return
			}
			if (this.validDigitsForSlot && !this.validDigitsForSlot.has(digit)) return
			const position = this.activeSlotIndex
			this.currentTicket.numbers.splice(position, 1, digit)
			const nextEmpty = this.activePositions.find(activePosition => activePosition > position && this.currentTicket.numbers[activePosition] === null)
			const firstEmpty = this.activePositions.find(activePosition => this.currentTicket.numbers[activePosition] === null)
			this.currentTicket.activeSlotIndex = nextEmpty != null ? nextEmpty : (firstEmpty != null ? firstEmpty : position)
		},
		selectDigit(position, digit) {
			if (this.activePositions.indexOf(position) === -1) return
			const value = this.currentTicket.numbers[position] === digit ? null : digit
			this.currentTicket.numbers.splice(position, 1, value)
		},
		onRandomFillTap() {
			this.startRandomSpin()
			this.fillCurrentRandomly()
		},
		// ===== 一位数玩法(前一/后一):0-9 键盘多选 =====
		// 票据是否处于"一位数多选"态(一位直选,无排列/组合语义)
		isTicketSingleQuick(ticket, mode) {
			if (!ticket) return false
			const targetMode = mode || this.getTicketMode(ticket)
			if (!targetMode || this.getAdvancedModeType(targetMode) || this.getPermutationModeType(targetMode)) return false
			return Math.max(1, Math.min(5, Number(targetMode.count) || 1)) === 1
		},
		toggleSingleDigit(digit) {
			if (this.activePositions.length !== this.modeCount) {
				this.shakePositionWarning()
				return
			}
			const ticket = this.currentTicket
			if (!Array.isArray(ticket.singleDigits)) this.$set(ticket, 'singleDigits', [])
			const index = ticket.singleDigits.indexOf(digit)
			if (index === -1) ticket.singleDigits.push(digit)
			else ticket.singleDigits.splice(index, 1)
		},
		// ===== 两位数玩法:快捷 00-99 网格 =====
		isBack2Mode(mode) {
			const key = String(mode && (mode.key || mode.configKey) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			const configKey = String(mode && mode.configKey || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			return key === 'BACK2' || key === 'PARFINAL' || configKey === 'BACK2' || configKey === 'PARFINAL'
		},
		isFront2Mode(mode) {
			const key = String(mode && (mode.key || mode.configKey) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			const configKey = String(mode && mode.configKey || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			return key === 'FRONT2' || key === 'PARINICIAL' || configKey === 'FRONT2' || configKey === 'PARINICIAL'
		},
		isFirst1Mode(mode) {
			const key = String(mode && (mode.key || mode.configKey) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			const configKey = String(mode && mode.configKey || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			return key === 'FIRST1' || key === 'INICIAL' || configKey === 'FIRST1' || configKey === 'INICIAL'
		},
		switchRapidoPosition(position) {
			const slot = Number(position)
			if (slot < 0 || slot > 4) return
			const mode = this.findModeByConfig('FINAL', 'last1') || this.currentMode
			if (!mode) return
			const ticket = this.currentTicket
			const digits = Array.isArray(ticket.singleDigits) ? ticket.singleDigits.slice() : []
			ticket.modeKey = mode.key
			ticket.positions = [slot]
			ticket.activeSlotIndex = slot
			ticket.numbers = [null, null, null, null, null]
			this.$set(ticket, 'singleDigits', digits)
		},
		isLast1Mode(mode) {
			const key = String(mode && (mode.key || mode.configKey) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			const configKey = String(mode && mode.configKey || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			return key === 'LAST1' || key === 'FINAL' || configKey === 'LAST1' || configKey === 'FINAL'
		},
		// 票据是否处于"快捷两位号"输入态(玩法必须是两位直选;旧票据可能没有 pairTab 字段)
		isTicketQuickPair(ticket, mode) {
			const targetMode = mode || this.getTicketMode(ticket)
			if (!targetMode || this.getAdvancedModeType(targetMode) || this.getPermutationModeType(targetMode)) return false
			if (this.isFront2Mode(targetMode) || this.isBack2Mode(targetMode)) return true
			if (Math.max(1, Math.min(5, Number(targetMode.count) || 1)) !== 2) return false
			return !!(ticket && ticket.pairTab === 'quick')
		},
		setPairTab(tab) {
			const ticket = this.currentTicket
			if (!ticket) return
			if (this.isBack2Play || this.isFront2Play) return
			if (!Array.isArray(ticket.quickPairs)) this.$set(ticket, 'quickPairs', [])
			this.$set(ticket, 'pairTab', tab === 'quick' ? 'quick' : 'manual')
		},
		togglePairNumber(pairNum) {
			if (this.activePositions.length !== this.modeCount) {
				this.shakePositionWarning()
				return
			}
			const ticket = this.currentTicket
			if (!Array.isArray(ticket.quickPairs)) this.$set(ticket, 'quickPairs', [])
			const index = ticket.quickPairs.indexOf(pairNum)
			if (index === -1) ticket.quickPairs.push(pairNum)
			else ticket.quickPairs.splice(index, 1)
		},
		// 直选2 快捷筛选：全选 00-99 / 大 50-99 / 小 00-49 / 单 / 双
		pairQuickFill(type) {
			if (this.activePositions.length !== this.modeCount) {
				this.shakePositionWarning()
				return
			}
			const ticket = this.currentTicket
			if (!Array.isArray(ticket.quickPairs)) this.$set(ticket, 'quickPairs', [])
			const all = this.pairQuickNumbers
			let selected = all
			if (type === 'big') selected = all.filter(n => Number(n) >= 50)
			else if (type === 'small') selected = all.filter(n => Number(n) < 50)
			else if (type === 'odd') selected = all.filter(n => Number(n) % 2 === 1)
			else if (type === 'even') selected = all.filter(n => Number(n) % 2 === 0)
			ticket.quickPairs = selected.slice()
		},
		// 快捷网格的机选:每点一次追加一个未选过的随机号
		fillQuickPairRandomly() {
			const ticket = this.currentTicket
			if (!Array.isArray(ticket.quickPairs)) this.$set(ticket, 'quickPairs', [])
			const pool = this.pairQuickNumbers.filter(pairNum => ticket.quickPairs.indexOf(pairNum) === -1)
			if (!pool.length) return
			ticket.quickPairs.push(pool[Math.floor(Math.random() * pool.length)])
		},
		startRandomSpin() {
			// icon 转一圈（最低 0.3s），重复点击可重新触发
			clearTimeout(this._randomSpinTimer)
			this.randomSpinning = false
			this.$nextTick(() => {
				this.randomSpinning = true
				this._randomSpinTimer = setTimeout(() => {
					this.randomSpinning = false
				}, 380)
			})
		},
		fillCurrentRandomly() {
			if (this.advType) {
				this.fillAdvancedRandomly()
				return
			}
			if (this.pairQuickActive) {
				this.fillQuickPairRandomly()
				return
			}
			// 一位数多选:每点一次追加一个未选过的随机数字
			if (this.singleQuickActive) {
				const ticket = this.currentTicket
				if (!Array.isArray(ticket.singleDigits)) this.$set(ticket, 'singleDigits', [])
				const pool = DIGITS.filter(d => ticket.singleDigits.indexOf(d) === -1)
				if (pool.length) ticket.singleDigits.push(pool[Math.floor(Math.random() * pool.length)])
				return
			}
			this.quickFillCurrent('all')
		},
		shuffleValues(values) {
			const result = [...values]
			for (let index = result.length - 1; index > 0; index--) {
				const swap = Math.floor(Math.random() * (index + 1))
				const holder = result[index]
				result[index] = result[swap]
				result[swap] = holder
			}
			return result
		},
		fillAdvancedRandomly() {
			const ticket = this.currentTicket
			const mode = this.currentMode
			const advType = this.advType
			const betItems = this.currentModeBetItems
			const pick = values => values[Math.floor(Math.random() * values.length)]
			// 随机只随机号码/投注项，保留用户已选的位置和档位
			const previousAdvPositions = [...(ticket.advPositions || [])]
			const previousDanPositions = [...(ticket.danPositions || [])]
			const previousDragon = [...(ticket.dtDragonPositions || [])]
			const previousTiger = [...(ticket.dtTigerPositions || [])]
			const previousUnposN = Number(ticket.unposN || 0)
			this.resetAdvancedSelections(ticket)
			this.applyAdvancedDefaults(ticket, mode)
			if (advType === 'SUM') {
				if (previousAdvPositions.length >= 2) {
					ticket.advPositions = [...previousAdvPositions].sort((a, b) => a - b)
				} else {
					const tiers = betItems.map(item => parseInt(item.configKey, 10)).filter(Number.isFinite)
					const tier = tiers.length ? pick(tiers) : 2
					ticket.advPositions = this.shuffleValues([0, 1, 2, 3, 4]).slice(0, tier).sort((a, b) => a - b)
				}
				const item = this.getSumActiveItem(ticket, mode)
				const keys = item && item.children ? Object.keys(item.children) : []
				if (keys.length) ticket.advSelectedKeys = [pick(keys)]
				return
			}
			if (advType === 'TYPE') {
				if (this.isModeAttrType(mode)) {
					ticket.advPositions = previousAdvPositions.length
						? [...previousAdvPositions].sort((a, b) => a - b)
						: [pick([0, 1, 2, 3, 4])]
				}
				if (betItems.length) ticket.advSelectedKeys = [pick(betItems).configKey]
				return
			}
			if (advType === 'DRAGON_TIGER') {
				if (this.dtIsCustom) {
					if (previousDragon.length && previousTiger.length) {
						ticket.dtDragonPositions = [...previousDragon]
						ticket.dtTigerPositions = [...previousTiger]
					} else {
						const shuffled = this.shuffleValues([0, 1, 2, 3, 4])
						ticket.dtDragonPositions = [shuffled[0]]
						ticket.dtTigerPositions = [shuffled[1]]
					}
				}
				if (betItems.length) ticket.advSelectedKeys = [pick(betItems).configKey]
				return
			}
			if (advType === 'POSITION_DAN') {
				ticket.danPositions = previousDanPositions.length
					? [...previousDanPositions].sort((a, b) => a - b)
					: this.shuffleValues([0, 1, 2, 3, 4]).slice(0, 1 + Math.floor(Math.random() * Math.min(2, this.danMaxN))).sort((a, b) => a - b)
				ticket.danPositions.forEach(position => {
					const digitCount = 1 + Math.floor(Math.random() * 2)
					ticket.danDigits[position] = this.shuffleValues(DIGITS).slice(0, digitCount).sort((a, b) => a - b)
				})
				return
			}
			if (advType === 'NO_POSITION_DAN') {
				if (previousUnposN > 0 && this.unposTiers.some(tier => tier.n === previousUnposN)) {
					ticket.unposN = previousUnposN
				} else {
					const tier = this.unposTiers.length ? pick(this.unposTiers) : null
					ticket.unposN = tier ? tier.n : 1
				}
				const digitCount = Math.min(this.unposDigitMax, ticket.unposN + 1)
				ticket.unposDigits = this.shuffleValues(DIGITS).slice(0, digitCount).sort((a, b) => a - b)
				return
			}
			if (advType === 'DAN_TUO') {
				if (previousAdvPositions.length === this.dtuoDigitCount) {
					ticket.advPositions = [...previousAdvPositions].sort((a, b) => a - b)
				}
				const digitCount = Number(mode.digitCount || 0)
				const pool = this.shuffleValues(DIGITS)
				const danCount = this.dtuoMinDan
				ticket.dtuoDan = pool.slice(0, danCount)
				const need = Math.max(digitCount - danCount, 1)
				const tuoCount = Math.min(this.dtuoMaxTuo, Math.max(need, Number(mode.minTuoCount || need)))
				ticket.dtuoTuo = pool.slice(danCount, danCount + tuoCount).sort((a, b) => a - b)
				return
			}
			if (advType === 'COMPOUND') {
				if (previousAdvPositions.length === this.compoundN) {
					ticket.advPositions = [...previousAdvPositions].sort((a, b) => a - b)
				}
				ticket.compoundDigits = this.shuffleValues(DIGITS).slice(0, this.compoundN).sort((a, b) => a - b)
			}
		},
		closeSheet(flagName) {
			if (!this[flagName] || this.sheetClosing[flagName]) return
			this.sheetClosing[flagName] = true
			setTimeout(() => {
				this[flagName] = false
				this.sheetClosing[flagName] = false
			}, 240)
		},
		openModeSheet() {
			const mode = this.currentMode
			this.modeTab = mode && mode.level === 'advanced' ? 'advanced' : 'basic'
			this.modeSheetVisible = true
			this.$nextTick(() => {
				const key = this.activeSheetEntryKey()
				// 等弹窗上滑动画结束后再定位，避免测量到动画中的坐标
				if (key) this.scrollModeIntoFocus(key, 260)
				else this.setModeScrollTop(0)
			})
		},
		switchSheetTab(tab) {
			if (this.modeTab === tab) return
			this.modeTab = tab
			this.$nextTick(() => {
				const key = this.activeSheetEntryKey()
				if (key) this.scrollModeIntoFocus(key)
				else this.setModeScrollTop(0)
			})
		},
		activeSheetEntryKey() {
			const entry = this.sheetModeEntries.find(item => !item.isSection && this.isSheetEntryActive(item))
			return entry ? entry.key : ''
		},
		modeChipId(key) {
			return 'hmode-' + String(key || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '-')
		},
		/**
		 * 玩法快捷块的「编号」：把条目归一到 chip 标签表的键。
		 * 原来这 10 个玩法用金色大理石位图（super2…suma），现在统一改成文字块，
		 * 所以这里只负责认出它属于哪一块，不再返回图片地址。
		 */
		chipKeyOf(entry) {
			if (!entry) return ''
			if (entry.isNoPos || entry.isUnpos) return 'nofija'
			if (entry.isSum) return 'suma'
			if (entry.isRapido) return 'rapido'
			if (entry.isPerm) return 's' + String(entry.key || '').replace('perm-', '')
			const mode = entry.mode || (entry.children && entry.children[0]) || entry
			const code = String(mode && (mode.configKey || mode.key) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			const map = {
				PARINICIAL: 's2',
				FRONT2: 's2',
				DIRECTA3: 'd3',
				DIRECT3: 'd3',
				DIRECTA4: 'd4',
				DIRECT4: 'd4',
				DIRECTA5: 'd5',
				DIRECT5: 'd5'
			}
			return map[code] || ''
		},
		isTileEntry(entry) {
			return !!this.chipKeyOf(entry)
		},
		/**
		 * 玩法文字块走 12 栅格、每行 4 个（每块 span 3）。
		 * 块数除不尽 4 时，末行剩下的块保持同样大小、整体居中排（10 个玩法 = 4/4/2），
		 * 不再像 flex-wrap + justify-content:center 那样把单块甩到中间，也不会出现
		 * 末行两块被拉成双倍宽、选中时变成一条金条。
		 */
		chipLabel(entry) {
			const key = this.chipKeyOf(entry)
			if (key) {
				const text = this.$t('bet.chip.' + key)
				// 少数语言没配 chip 表时回落到原玩法名，避免出现裸键名
				if (text && text.indexOf('bet.chip.') !== 0) return text
			}
			return (entry && entry.label) || ''
		},
		onModeHscrollTap(entry) {
			if (this._hScrollSuppressTap || this._modeHscrollSuppressTap) return
			this.selectSheetEntry(entry)
		},
		hScrollRoot(refName) {
			const inst = this.$refs[refName]
			const root = inst && (inst.$el || inst)
			return root && typeof root.addEventListener === 'function' ? root : null
		},
		hScrollHosts() {
			const root = this.$el
			if (!root || typeof root.querySelectorAll !== 'function') return []
			return Array.from(root.querySelectorAll('.session-scroll'))
		},
		// 横向条会被内容撑满，scrollLeft 没有可滚距离，右边只是被视口裁掉。
		// 宽度必须按视口可见范围锁，不能按已经被撑开的页面宽度算。
		lockHScrollHost(host) {
			if (!host || typeof host.getBoundingClientRect !== 'function') return
			const prevWidth = host.style.width
			const prevMax = host.style.maxWidth
			host.style.width = ''
			host.style.maxWidth = ''
			const rect = host.getBoundingClientRect()
			const viewW = (document.documentElement && document.documentElement.clientWidth) || window.innerWidth || 0
			const left = Math.max(rect.left, 0)
			const right = Math.min(rect.right, viewW)
			let limit = Math.floor(right - left)
			if (!(limit > 40)) limit = Math.floor(viewW)
			const inner = host.querySelector('.session-tabs')
			const contentW = inner ? (inner.scrollWidth || inner.getBoundingClientRect().width || 0) : 0
			if (!(contentW > limit + 1)) {
				host.style.width = prevWidth
				host.style.maxWidth = prevMax
				return
			}
			const next = limit + 'px'
			host.style.boxSizing = 'border-box'
			host.style.display = 'block'
			host.style.width = next
			host.style.maxWidth = next
			host.style.minWidth = '0px'
			host.style.overflowX = 'auto'
			host.style.overflowY = 'hidden'
			host.querySelectorAll('.uni-scroll-view').forEach((node) => {
				node.style.maxWidth = '100%'
				node.style.minWidth = '0px'
				node.style.boxSizing = 'border-box'
			})
		},
		lockHScrollHosts() {
			if (this._hScrollDragState) return
			this.hScrollHosts().forEach((host) => this.lockHScrollHost(host))
		},
		resolveHScrollEl(host) {
			if (!host) return null
			const nodes = [host].concat(Array.from(host.querySelectorAll('.uni-scroll-view')))
			let best = null
			let bestOverflow = 0
			nodes.forEach((node) => {
				const overflow = node.scrollWidth - node.clientWidth
				if (overflow > bestOverflow + 1) {
					best = node
					bestOverflow = overflow
				}
			})
			return best || ((host.scrollWidth > host.clientWidth + 1) ? host : null)
		},
		ensurePcHScrolls() {
			if (this._pcHScrollDocBound || typeof document === 'undefined') return
			this._pcHScrollDocBound = true
			this._onDocHScrollDown = (e) => this.onDocHScrollDown(e)
			this._onDocHScrollWheel = (e) => this.onDocHScrollWheel(e)
			this._onHScrollResize = () => this.lockHScrollHosts()
			document.addEventListener('mousedown', this._onDocHScrollDown, true)
			document.addEventListener('wheel', this._onDocHScrollWheel, { passive: false, capture: true })
			window.addEventListener('resize', this._onHScrollResize)
			this.lockHScrollHosts()
		},
		unbindPcHScrolls() {
			if (typeof document !== 'undefined' && this._pcHScrollDocBound) {
				document.removeEventListener('mousedown', this._onDocHScrollDown, true)
				document.removeEventListener('wheel', this._onDocHScrollWheel, true)
			}
			if (typeof window !== 'undefined' && this._onHScrollResize) window.removeEventListener('resize', this._onHScrollResize)
			this._pcHScrollDocBound = false
		},
		hScrollHostFromEvent(e) {
			let target = e && e.target
			if (target && target.nodeType === 3) target = target.parentElement
			if (!target || typeof target.closest !== 'function') return null
			// 场次条 + 玩法块（10 个玩法已改成一排横向滑动）共用同一套滚轮/拖拽逻辑
			const host = target.closest('.session-scroll, .mode-hscroll')
			if (!host || !this.$el || !this.$el.contains(host)) return null
			return host
		},
		onDocHScrollWheel(e) {
			const host = this.hScrollHostFromEvent(e)
			if (!host) return
			this.lockHScrollHost(host)
			const el = this.resolveHScrollEl(host)
			if (!el) return
			const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
			if (!delta) return
			if (e.preventDefault) e.preventDefault()
			el.scrollLeft += delta
		},
		onDocHScrollDown(e) {
			if (!e || e.button !== 0) return
			const host = this.hScrollHostFromEvent(e)
			if (!host) return
			this.lockHScrollHost(host)
			const el = this.resolveHScrollEl(host)
			if (!el) return
			this._hScrollDragState = {
				host,
				el,
				startX: e.clientX,
				startScrollLeft: el.scrollLeft || 0,
				moved: false
			}
			this._hScrollSuppressTap = false
			this._modeHscrollSuppressTap = false
			this.hScrollDragging = host.classList.contains('mode-hscroll') ? 'modeHscroll' : 'sessionHscroll'
			window.addEventListener('mousemove', this.onHScrollDragMove)
			window.addEventListener('mouseup', this.onHScrollDragEnd)
		},
		onHScrollDragMove(e) {
			const state = this._hScrollDragState
			if (!state || !e) return
			const deltaX = e.clientX - state.startX
			if (Math.abs(deltaX) > 4) state.moved = true
			state.el.scrollLeft = state.startScrollLeft - deltaX
		},
		onHScrollDragEnd() {
			const state = this._hScrollDragState
			if (!state) return
			const moved = Boolean(state.moved)
			const isMode = state.host && state.host.classList.contains('mode-hscroll')
			this._hScrollSuppressTap = moved
			this._modeHscrollSuppressTap = isMode && moved
			this._hScrollDragState = null
			this.hScrollDragging = ''
			this.detachHScrollDrag(true)
			if (moved) {
				clearTimeout(this._modeHscrollTapTimer)
				this._modeHscrollTapTimer = setTimeout(() => {
					this._hScrollSuppressTap = false
					this._modeHscrollSuppressTap = false
				}, 120)
			}
		},
		detachHScrollDrag(keepTimer) {
			if (typeof window !== 'undefined') {
				window.removeEventListener('mousemove', this.onHScrollDragMove)
				window.removeEventListener('mouseup', this.onHScrollDragEnd)
			}
			if (!keepTimer) {
				clearTimeout(this._modeHscrollTapTimer)
				this._hScrollDragState = null
				this._hScrollSuppressTap = false
				this._modeHscrollSuppressTap = false
				this.hScrollDragging = ''
			}
		},
		getModeOptionId(key) {
			return `mode-option-${String(key || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '-')}`
		},
		animateScrollTop(element, to, duration = 550) {
			// #ifdef H5
			const from = element.scrollTop
			const delta = to - from
			if (Math.abs(delta) < 2) {
				element.scrollTop = to
				return
			}
			if (this._modeScrollRaf) cancelAnimationFrame(this._modeScrollRaf)
			if (this._modeScrollFallbackTimer) clearTimeout(this._modeScrollFallbackTimer)
			const startTime = performance.now()
			// 缓入缓出，节奏接近原生 smooth
			const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
			const step = (now) => {
				const progress = Math.min(1, (now - startTime) / duration)
				element.scrollTop = from + delta * easeInOutCubic(progress)
				if (progress < 1) {
					this._modeScrollRaf = requestAnimationFrame(step)
				} else {
					clearTimeout(this._modeScrollFallbackTimer)
				}
			}
			this._modeScrollRaf = requestAnimationFrame(step)
			// 页面被隐藏时 rAF 不触发，超时兜底直接落到目标位置
			this._modeScrollFallbackTimer = setTimeout(() => {
				if (Math.abs(element.scrollTop - to) > 2) element.scrollTop = to
			}, duration + 200)
			// #endif
		},
		handleModeListScroll(event) {
			const scrollTop = Number(event && event.detail && event.detail.scrollTop)
			if (Number.isFinite(scrollTop)) this.modeListCurrentScrollTop = scrollTop
		},
		setModeScrollTop(value) {
			const next = Math.max(0, Number(value) || 0)
			if (Math.abs(next - this.modeScrollTop) < 1) {
				this.modeScrollTop = next + 0.5
				this.$nextTick(() => { this.modeScrollTop = next })
				return
			}
			this.modeScrollTop = next
		},
		scrollModeIntoFocus(entryKey, delay = 80, attempt = 0, requestId = 0) {
			if (!requestId) {
				this._modeFocusRequestId = Number(this._modeFocusRequestId || 0) + 1
				requestId = this._modeFocusRequestId
			}
			if (!entryKey) {
				this.setModeScrollTop(0)
				return
			}
			clearTimeout(this._modeFocusTimer)
			this._modeFocusTimer = setTimeout(() => {
				if (requestId !== this._modeFocusRequestId || !this.modeSheetVisible) return
				this.$nextTick(() => {
					// #ifdef H5
					const sheetEl = document.querySelector('.mode-sheet')
					const listEl = sheetEl && sheetEl.querySelector('.mode-list')
					const targetEl = sheetEl && sheetEl.querySelector(`#${this.getModeOptionId(entryKey)}`)
					// uni-h5 scroll-view 嵌套两层 .uni-scroll-view，真正可滚动的是 scrollHeight 溢出的那层；
					// 弹窗刚打开时内容可能尚未溢出，找不到就走重试，不能兜底到不可滚动的外层
					const scroller = listEl && [...listEl.querySelectorAll('.uni-scroll-view')].find(el => el.scrollHeight > el.clientHeight + 1)
					if (listEl && targetEl && scroller) {
						const listRect = listEl.getBoundingClientRect()
						const targetRect = targetEl.getBoundingClientRect()
						if (listRect.height > 0 && targetRect.height > 0) {
							// rAF 逐帧缓动（uni-h5 的原生 smooth / scroll-top 属性在本页均不生效）
							const targetTop = Math.max(0, scroller.scrollTop + (targetRect.top - listRect.top) + targetRect.height / 2 - listRect.height * 0.45)
							this.animateScrollTop(scroller, targetTop)
							return
						}
					}
					if (attempt < 6) this.scrollModeIntoFocus(entryKey, 90, attempt + 1, requestId)
					// #endif
					// #ifndef H5
					const query = uni.createSelectorQuery().in(this)
					query.select('.mode-list').boundingClientRect()
					query.select(`#${this.getModeOptionId(entryKey)}`).boundingClientRect()
					query.select('.mode-list').scrollOffset()
					query.exec((result) => {
						if (requestId !== this._modeFocusRequestId || !this.modeSheetVisible) return
						const listRect = result && result[0]
						const targetRect = result && result[1]
						const scrollOffset = result && result[2]
						const layoutReady = listRect && targetRect
							&& Number(listRect.height) > 0 && Number(targetRect.height) > 0
						if (!layoutReady) {
							if (attempt < 4) this.scrollModeIntoFocus(entryKey, 70, attempt + 1, requestId)
							return
						}
						const currentTop = Number(scrollOffset && scrollOffset.scrollTop)
						const baseTop = Number.isFinite(currentTop) ? currentTop : this.modeListCurrentScrollTop
						const targetCenter = targetRect.top - listRect.top + targetRect.height / 2
						this.setModeScrollTop(baseTop + targetCenter - listRect.height * 0.45)
					})
					// #endif
				})
			}, delay)
		},
		formatCifras(count) {
			const total = Number(count) || 0
			return this.$t(total === 1 ? 'bet.mobileStep2.cifraOne' : 'bet.mobileStep2.cifrasMany', { n: total })
		},
		getGroupLabel(key) {
			if (key === 'directa') return ''
			const translated = this.getTranslatedText(`bet.groups.${key}`)
			if (translated) return translated
			return String(key || '')
		},
		getAggregateDesc(groupKey) {
			const map = {
				dantuo: 'bet.mobileStep.aggregateDantuo',
				dragonTiger: 'bet.mobileStep.aggregateDragonTiger',
				compound: 'bet.mobileStep.aggregateCompound'
			}
			return map[groupKey] ? this.getTranslatedText(map[groupKey]) : ''
		},
		// 弹窗里给「直选3 / 后2」打推荐标（口径与 RECOMMENDED_MODE_CONFIG_KEYS 一致）
		isRecommendedMode(entry) {
			if (!entry || entry.isGroup || entry.isSection) return false
			const key = String(entry.configKey || entry.key || '').toUpperCase()
			return RECOMMENDED_MODE_CONFIG_KEYS.indexOf(key) !== -1
		},
		isSheetEntryActive(entry) {
			if (!this.currentMode || !entry) return false
			if (entry.isDirecta2) return this.isBack2Play
			if (entry.isPerm) return !!(entry.mode && this.currentMode.key === entry.mode.key)
			if (entry.isRapido) return this.advType === 'POSITION_DAN'
			if (entry.isNoPos) return this.advType === 'NO_POSITION_DAN'
			if (entry.isSum) return String(this.currentMode && (this.currentMode.configKey || this.currentMode.key) || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === 'SUM'
			if (entry.isUnpos) {
				return this.advType === 'NO_POSITION_DAN' && Number(this.currentTicket && this.currentTicket.unposN) === Number(entry.unposN)
			}
			if (entry.isGroup) return String(this.currentMode.groupKey || '') === entry.groupKey
			return this.currentMode.key === entry.key
		},
		selectSheetEntry(entry) {
			if (entry.isUnpos) {
				this.selectAnyPick(entry)
				this.closeSheet('modeSheetVisible')
				return
			}
			if (entry.isGroup) {
				// 已在该组内则保持当前子玩法，否则进入第一个子玩法
				const inGroup = this.currentMode && entry.children.some(child => child.key === this.currentMode.key)
				if (!inGroup && entry.children.length) this.selectMode(entry.children[0])
			} else {
				this.selectMode(entry.mode)
			}
			this.closeSheet('modeSheetVisible')
		},
		selectAnyPick(entry) {
			const mode = this.noPositionDanMode
			if (!mode || !entry) return
			if (!this.currentMode || this.currentMode.key !== mode.key) this.selectMode(mode)
			this.currentTicket.unposN = Number(entry.unposN) || 1
		},
		findModeByConfig(configKey, key) {
			const wanted = [configKey, key].filter(Boolean).map(value => String(value).toUpperCase().replace(/[^A-Z0-9]/g, ''))
			return this.modeList.find(mode => {
				const code = String(mode && (mode.configKey || mode.key) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
				const modeKey = String(mode && mode.key || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
				return wanted.indexOf(code) !== -1 || wanted.indexOf(modeKey) !== -1
			}) || null
		},
		mergePermModes(modes) {
			const list = (modes || []).slice()
			Object.keys(ANY_PICK_PERM).forEach(n => {
				const spec = ANY_PICK_PERM[n]
				const wanted = String(spec.configKey).toUpperCase().replace(/[^A-Z0-9]/g, '')
				if (list.some(mode => String(mode && (mode.configKey || mode.key) || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === wanted)) return
				list.push(this.normalizeMode({
					key: spec.key,
					configKey: spec.configKey,
					count: spec.count,
					startPos: spec.startPos,
					level: 'basic',
					prizeRate: 0,
					mpPrizeRate: 0,
					mpStatus: false
				}, null))
			})
			return list
		},
		mergeEdgeModes(modes) {
			const list = (modes || []).slice()
			;[
				{ key: 'first1', configKey: 'INICIAL', count: 1, startPos: 1 },
				{ key: 'last1', configKey: 'FINAL', count: 1, startPos: 5 }
			].forEach(spec => {
				const wanted = spec.configKey
				if (list.some(mode => String(mode && (mode.configKey || mode.key) || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === wanted)) return
				list.push(this.normalizeMode({
					...spec,
					level: 'basic',
					prizeRate: 5,
					mpPrizeRate: 0,
					mpStatus: false
				}, null))
			})
			return list
		},
		buildFallbackPositionDanMode() {
			return {
				key: 'positionDan',
				configKey: 'POSITION_DAN',
				level: 'advanced',
				label: this.getModeLabel('positionDan', 'POSITION_DAN'),
				desc: this.getModeDesc('positionDan', 'POSITION_DAN'),
				minBetAmount: 1,
				maxBetAmount: null,
				stepAmount: 1,
				minMpAmount: 0,
				maxMpAmount: null,
				stepMpAmount: 1,
				maxSelectCount: 10,
				betItems: [1, 2, 3, 4, 5].map(n => ({
					configKey: 'POSITION_DAN_' + n + 'D',
					prizeRate: 0,
					mpPrizeRate: 0
				}))
			}
		},
		buildFallbackNoPositionDanMode() {
			return {
				key: 'noPositionDan',
				configKey: 'NO_POSITION_DAN',
				level: 'advanced',
				label: this.getModeLabel('noPositionDan', 'NO_POSITION_DAN'),
				desc: this.getModeDesc('noPositionDan', 'NO_POSITION_DAN'),
				minBetAmount: 1,
				maxBetAmount: null,
				stepAmount: 1,
				minMpAmount: 0,
				maxMpAmount: null,
				stepMpAmount: 1,
				maxSelectCount: 10,
				betItems: [1, 2, 3, 4, 5].map(n => ({
					configKey: 'NO_POSITION_DAN_' + n + 'D',
					prizeRate: 0,
					mpPrizeRate: 0
				}))
			}
		},
		subModeShortLabel(mode) {
			const label = String(mode && mode.label || '')
			if (label.indexOf('·') !== -1) return label.split('·').pop().trim()
			const match = label.match(/\d+\s*(cifras|D)\b/i)
			if (match) return match[0]
			return label
		},
		selectQuickType(type) {
			this.quickSelectType = type
			this.closeSheet('quickSelectVisible')
		},
		generateQuickSelection() {
			if (this.quickFillCurrent(this.quickSelectType || 'all')) this.closeSheet('quickSelectVisible')
		},
		quickFillCurrent(type) {
			const pools = {
				all: DIGITS,
				big: [5, 6, 7, 8, 9],
				small: [0, 1, 2, 3, 4],
				even: [0, 2, 4, 6, 8],
				odd: [1, 3, 5, 7, 9]
			}
			const pool = pools[type] || pools.all
			const positions = [...this.activePositions]
			if (!positions.length) return false
			const shuffle = (values) => {
				const result = [...values]
				for (let index = result.length - 1; index > 0; index--) {
					const swapIndex = Math.floor(Math.random() * (index + 1))
					const value = result[index]
					result[index] = result[swapIndex]
					result[swapIndex] = value
				}
				return result
			}
			const next = [null, null, null, null, null]
			const modePattern = this.getModeDigitPattern(this.currentMode)
			const pattern = Array.isArray(modePattern) ? [...modePattern].sort((a, b) => b - a) : []
			if (pattern.length) {
				if (pool.length < pattern.length) return false
				const selected = shuffle(pool).slice(0, pattern.length)
				const digits = []
				pattern.forEach((count, index) => {
					for (let repeat = 0; repeat < count; repeat++) digits.push(selected[index])
				})
				shuffle(digits).slice(0, positions.length).forEach((digit, index) => {
					next[positions[index]] = digit
				})
			} else {
				positions.forEach(position => {
					next[position] = pool[Math.floor(Math.random() * pool.length)]
				})
			}
			this.currentTicket.numbers = next
			this.currentTicket.activeSlotIndex = positions[positions.length - 1]
			return true
		},
		clearCurrentTicket() {
			this.currentTicket.numbers = [null, null, null, null, null]
			this.currentTicket.activeSlotIndex = this.activePositions[0] == null ? 0 : this.activePositions[0]
			this.resetAdvancedSelections(this.currentTicket)
			this.applyAdvancedDefaults(this.currentTicket, this.currentMode)
			// 快捷模式:主动清空 = 草稿也删(persistQuickDraft 对空选择不写入,这里显式删)
			if (this.quickFunnel) this.clearQuickDraft()
		},
		clearAllTickets() {
			uni.showModal({
				title: this.$t('bet.mobileStep2.clearAllTitle'),
				content: this.$t('bet.mobileStep2.clearAllContent'),
				confirmText: this.$t('bet.clear'),
				cancelText: this.$t('common.cancel'),
				confirmColor: '#f05252',
				success: (res) => {
					if (!res.confirm) return
					this.tickets.forEach(ticket => {
						ticket.numbers = [null, null, null, null, null]
						ticket.activeSlotIndex = Array.isArray(ticket.positions) && ticket.positions.length ? ticket.positions[0] : 0
						ticket.packsQuantities = null
						this.resetAdvancedSelections(ticket)
						this.applyAdvancedDefaults(ticket, this.getTicketMode(ticket))
					})
					this.currentIndex = 0
				}
			})
		},
		getModeDigitPattern(mode) {
			const code = String(mode && (mode.configKey || mode.key) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			// 全排列、4位排列允许重复号码，不再套「各位互不相同」的频次模板
			if (code === 'LOCK120' || code === 'LOCK24' || code === 'GRAN6') return null
			if (mode && Array.isArray(mode.digitPattern) && mode.digitPattern.length) return mode.digitPattern
			const raw = String(mode && (mode.configKey || mode.key) || '').toUpperCase()
			const patterns = {
				LOCK_12: [2, 1, 1],
				LOCK_6: [2, 2],
				LOCK_4: [3, 1],
				GRAN_3: [2, 1]
			}
			return patterns[raw] || null
		},
		canCompletePattern(partialFreqValues, remaining, pattern) {
			const sortedPartial = [...partialFreqValues].filter(value => value > 0).sort((a, b) => b - a)
			const sortedPattern = [...pattern].sort((a, b) => b - a)
			if (sortedPartial.length > sortedPattern.length) return false
			const patternSum = sortedPattern.reduce((sum, value) => sum + value, 0)
			const selectedSum = sortedPartial.reduce((sum, value) => sum + value, 0)
			if (selectedSum + remaining !== patternSum) return false
			const usedSlots = new Array(sortedPattern.length).fill(false)
			const tryAssign = (index) => {
				if (index === sortedPartial.length) return true
				for (let slot = 0; slot < sortedPattern.length; slot++) {
					if (!usedSlots[slot] && sortedPartial[index] <= sortedPattern[slot]) {
						usedSlots[slot] = true
						if (tryAssign(index + 1)) return true
						usedSlots[slot] = false
					}
				}
				return false
			}
			return tryAssign(0)
		},
		matchesModePattern(ticket, mode) {
			const type = this.getPermutationModeType(mode)
			if (type !== 'LOCK' && type !== 'GRAN') return true
			const pattern = this.getModeDigitPattern(mode)
			if (!pattern) return true
			const values = (ticket.positions || []).map(position => ticket.numbers[position]).filter(Number.isFinite)
			if (values.length !== pattern.reduce((sum, value) => sum + value, 0)) return false
			const freq = {}
			values.forEach(value => { freq[value] = (freq[value] || 0) + 1 })
			return this.canCompletePattern(Object.values(freq), 0, pattern)
		},
		isTicketComplete(ticket) {
			if (!ticket) return false
			const mode = this.getTicketMode(ticket)
			const advType = this.getAdvancedModeType(mode)
			if (advType) return this.isAdvancedTicketComplete(ticket, mode, advType)
			// 快捷两位号:选位齐 + 至少选了一个 00-99 号即可提交
			if (this.isTicketQuickPair(ticket, mode)) {
				return (ticket.positions || []).length === 2 && (ticket.quickPairs || []).length > 0
			}
			// 一位数多选(前一/后一):至少点亮一个数字
			if (this.isTicketSingleQuick(ticket, mode)) {
				return (ticket.positions || []).length === 1 && (ticket.singleDigits || []).length > 0
			}
			const positions = Array.isArray(ticket.positions) ? ticket.positions : []
			const count = Math.max(1, Math.min(5, Number(mode && mode.count) || 1))
			if (isFlexiblePositionPlay(mode)) {
				if (positions.length < 1) return false
			} else if (positions.length !== count) return false
			if (!positions.every((position) => {
				const value = ticket.numbers[position]
				return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))
			})) return false
			return this.matchesModePattern(ticket, mode)
		},
		getPermutationModeType(mode) {
			const code = String(mode && (mode.configKey || mode.key) || '').toUpperCase()
			if (code.indexOf('LOCK') === 0) return 'LOCK'
			if (code.indexOf('GRAN') === 0) return 'GRAN'
			if (code.indexOf('PACK') === 0) return 'PACK'
			return ''
		},
		getTicketQuantity(ticket, mode) {
			// 返回真实注单数：未完成选择时为 0（组合数/金额如实显示）；
			// 提交由 currentTicketComplete 把关，完成态下各分支必然 > 0
			if (this.isTicketQuickPair(ticket, mode)) return (ticket.quickPairs || []).length
			if (this.isTicketSingleQuick(ticket, mode)) return (ticket.singleDigits || []).length
			const type = this.getPermutationModeType(mode)
			if (type === 'PACK') {
				const quantities = this.getTicketPacksQuantities(ticket, mode)
				const values = Object.values(quantities)
				if (!values.length) return this.getPacksTotal(mode)
				return values.reduce((sum, count) => sum + Math.max(1, Number(count || 1)), 0)
			}
			if (type === 'LOCK' || type === 'GRAN') {
				const values = (ticket.positions || []).map(position => ticket.numbers[position])
				// 全空号码的排列会被去重成 1，必须先校验号码填满
				if (!values.length || values.some(value => value == null || value === '')) return 0
				return this.generatePermutations(values).length
			}
			const advType = this.getAdvancedModeType(mode)
			if (advType === 'SUM') return (ticket.advSelectedKeys || []).length
			if (advType === 'POSITION_DAN') return this.getDanBetCount(ticket)
			if (advType === 'NO_POSITION_DAN') return this.getUnposBetCount(ticket)
			if (advType === 'DAN_TUO') return this.getDanTuoBetCount(ticket, mode)
			if (advType === 'COMPOUND') return this.getCompoundBetCount(ticket, mode)
			if (advType === 'DRAGON_TIGER') return (ticket.advSelectedKeys || []).length
			if (advType === 'TYPE') {
				const positionsCount = this.isModeAttrType(mode) ? (ticket.advPositions || []).length : 1
				return (ticket.advSelectedKeys || []).length * positionsCount
			}
			return 1
		},
		getTicketPacksQuantities(ticket, mode) {
			if (ticket && ticket.packsQuantities && typeof ticket.packsQuantities === 'object') return ticket.packsQuantities
			return this.getPacksComponents(mode)
		},
		ensureTicketPacksQuantities(ticket, mode) {
			if (!ticket || this.getPermutationModeType(mode) !== 'PACK') return
			if (ticket.packsQuantities && typeof ticket.packsQuantities === 'object') return
			ticket.packsQuantities = { ...this.getPacksComponents(mode) }
		},
		changePacksQty(configKey, delta) {
			this.ensureTicketPacksQuantities(this.currentTicket, this.currentMode)
			const quantities = this.currentTicket.packsQuantities
			if (!quantities) return
			const components = this.getPacksComponents(this.currentMode)
			const minQty = Math.max(1, Number(components[configKey] || 1))
			const current = Math.max(minQty, Number(quantities[configKey] || minQty))
			quantities[configKey] = Math.max(minQty, Math.min(10, current + delta))
		},
		getAdvancedModeType(mode) {
			if (!mode) return ''
			const configKey = String(mode.configKey || '').toUpperCase()
			const betItems = Array.isArray(mode.betItems) ? mode.betItems : []
			if (configKey === 'POSITION_DAN') return 'POSITION_DAN'
			if (configKey === 'NO_POSITION_DAN') return 'NO_POSITION_DAN'
			if (configKey === 'DAN_TUO' && mode.digitCount != null) return 'DAN_TUO'
			if (configKey === 'COMPOUND' && mode.minSelectCount != null) return 'COMPOUND'
			if (configKey === 'DRAGON_TIGER' && betItems.length && String(betItems[0].configKey) === 'DRAGON') return 'DRAGON_TIGER'
			if (mode.betStyle === 'type' && betItems.length && betItems[0] && betItems[0].children) return 'SUM'
			if (mode.betStyle === 'type' && betItems.length) return 'TYPE'
			return ''
		},
		getSumActiveItem(ticket, mode) {
			if (!ticket || this.getAdvancedModeType(mode) !== 'SUM') return null
			const count = (ticket.advPositions || []).length
			if (count < 2) return null
			const betItems = Array.isArray(mode.betItems) ? mode.betItems : []
			return betItems.find(item => parseInt(item.configKey, 10) === count) || null
		},
		isModeAttrType(mode) {
			const betItems = Array.isArray(mode && mode.betItems) ? mode.betItems : []
			return ATTR_ORDER.indexOf(String(betItems[0] && betItems[0].configKey || '')) !== -1
		},
		hasAdvancedSelection(ticket) {
			if (!ticket) return false
			return !!((ticket.advSelectedKeys || []).length
				|| (ticket.advPositions || []).length
				|| (ticket.danPositions || []).length
				|| (ticket.unposDigits || []).length
				|| (ticket.dtuoDan || []).length
				|| (ticket.dtuoTuo || []).length
				|| (ticket.compoundDigits || []).length)
		},
		factorial(value) {
			let result = 1
			for (let step = 2; step <= value; step++) result *= step
			return result
		},
		nCr(total, pick) {
			if (pick < 0 || pick > total) return 0
			let result = 1
			for (let step = 0; step < pick; step++) result = result * (total - step) / (step + 1)
			return Math.round(result)
		},
		getDanBetCount(ticket) {
			const positions = (ticket && ticket.danPositions) || []
			if (!positions.length) return 0
			return positions.reduce((product, position) => product * ((ticket.danDigits[position] || []).length), 1)
		},
		getUnposBetCount(ticket) {
			if (!ticket || !ticket.unposN) return 0
			return this.nCr((ticket.unposDigits || []).length, ticket.unposN)
		},
		getDanTuoBetCount(ticket, mode) {
			if (!ticket || !mode) return 0
			const dan = ticket.dtuoDan || []
			const tuo = ticket.dtuoTuo || []
			const digitCount = Number(mode.digitCount || 0)
			const minDan = Math.max(1, Number(mode.minDanCount || 1))
			const maxDan = Math.max(minDan, Number(mode.maxDanCount || 1))
			if (dan.length < minDan || dan.length > maxDan) return 0
			const need = digitCount - dan.length
			if (need < 1 || tuo.length < need) return 0
			const combos = this.nCr(tuo.length, need)
			const counts = dan.reduce((map, digit) => {
				map[digit] = (map[digit] || 0) + 1
				return map
			}, {})
			let denominator = 1
			Object.keys(counts).forEach(digit => { denominator *= this.factorial(counts[digit]) })
			return Math.round(combos * this.factorial(digitCount) / denominator)
		},
		getCompoundBetCount(ticket, mode) {
			if (!ticket || !mode) return 0
			const poolSize = (ticket.compoundDigits || []).length
			const pick = Math.max(1, Number(mode.minSelectCount || 1))
			if (poolSize < pick) return 0
			// 复式：每个位置都可从数字组任选（可重复）→ 笛卡尔积 k^n
			return Math.pow(poolSize, pick)
		},
		getTicketPrizeRates(ticket, mode) {
			if (ticket && this.getPermutationModeType(mode) === 'PACK') {
				const quantities = this.getTicketPacksQuantities(ticket, mode)
				const rates = this.getPacksAggregatePrizeRates(mode, quantities)
				if (rates.baseRate > 0 || rates.mpRate > 0) return rates
			}
			const advType = this.getAdvancedModeType(mode)
			if (!advType || !ticket) return this.direct5Rates(this.getModePrizeRates(mode), mode, ticket)
			if (advType === 'SUM') {
				const item = this.getSumActiveItem(ticket, mode)
				if (!item) return this.getModePrizeRates(mode)
				const children = item.children || {}
				const keys = (ticket.advSelectedKeys || []).length ? ticket.advSelectedKeys : Object.keys(children)
				const baseRate = keys.reduce((max, key) => Math.max(max, Number(children[key] && children[key].prizeRate || 0)), 0)
				return { baseRate, mpRate: Number(item.mpPrizeRate || 0) }
			}
			if (advType === 'POSITION_DAN' || advType === 'NO_POSITION_DAN') {
				const count = advType === 'POSITION_DAN' ? (ticket.danPositions || []).length : Number(ticket.unposN || 0)
				const betItems = Array.isArray(mode.betItems) ? mode.betItems : []
				const item = betItems.find(betItem => String(betItem.configKey || '').indexOf(count + 'D') !== -1)
				if (item) return { baseRate: Number(item.prizeRate || 0), mpRate: Number(item.mpPrizeRate || 0) }
				return this.getModePrizeRates(mode)
			}
			if (advType === 'DRAGON_TIGER' || advType === 'TYPE') {
				const betItems = Array.isArray(mode.betItems) ? mode.betItems : []
				const keys = (ticket.advSelectedKeys || []).length ? ticket.advSelectedKeys : betItems.map(item => item.configKey)
				const candidates = betItems.filter(item => keys.indexOf(item.configKey) !== -1)
				const best = candidates.reduce((selected, item) => {
					if (!selected || Number(item.prizeRate || 0) > Number(selected.prizeRate || 0)) return item
					return selected
				}, null)
				if (best) return { baseRate: Number(best.prizeRate || 0), mpRate: Number(best.mpPrizeRate || 0) }
			}
			return this.direct5Rates(this.getModePrizeRates(mode), mode, ticket)
		},
		direct5Rates(rates, mode, ticket) {
			if (!isPositionScaledPrizePlay(mode)) return rates
			const positions = ticket && ticket.positions
			return {
				baseRate: direct5PrizeRateForPositions(rates.baseRate, positions),
				mpRate: direct5PrizeRateForPositions(rates.mpRate, positions)
			}
		},
		betItemLabel(key) {
			return this.getTranslatedText('bet.betItem.' + key) || String(key).replace(/_/g, ' ')
		},
		betItemHint(key) {
			return this.getTranslatedText('bet.betItemHint.' + key) || ''
		},
		showAdvToast(key, params) {
			uni.showToast({ title: this.$t(key, params || {}), icon: 'none' })
		},
		advTogglePosition(index) {
			const positions = this.currentTicket.advPositions
			const at = positions.indexOf(index)
			if (at !== -1) positions.splice(at, 1)
			else positions.push(index)
			positions.sort((a, b) => a - b)
			if (this.advType === 'SUM') this.currentTicket.advSelectedKeys = []
		},
		toggleSumKey(value) {
			const keys = this.currentTicket.advSelectedKeys
			const at = keys.indexOf(value)
			if (at !== -1) {
				keys.splice(at, 1)
				return
			}
			if (keys.length >= this.sumSelectMax) {
				uni.showToast({ title: this.$t('bet.sumSelectLimit', { n: this.sumSelectMax }), icon: 'none' })
				return
			}
			keys.push(value)
		},
		toggleSelectAllSum() {
			if (this.isAllSumSelected) {
				this.currentTicket.advSelectedKeys = []
				return
			}
			this.currentTicket.advSelectedKeys = this.sumChildList.slice(0, this.sumSelectMax).map(cell => cell.value)
		},
		toggleBetItem(configKey) {
			if (this.dtPositionInsufficient) {
				this.shakeWarning()
				return
			}
			const keys = this.currentTicket.advSelectedKeys
			const at = keys.indexOf(configKey)
			if (at !== -1) keys.splice(at, 1)
			else keys.push(configKey)
		},
		toggleSelectAllBetItems() {
			if (this.dtPositionInsufficient) {
				this.shakeWarning()
				return
			}
			if (this.isAllBetItemsSelected) {
				this.currentTicket.advSelectedKeys = []
				return
			}
			this.currentTicket.advSelectedKeys = this.currentModeBetItems.map(item => item.configKey)
		},
		danTogglePosition(index) {
			const ticket = this.currentTicket
			const at = ticket.danPositions.indexOf(index)
			if (at !== -1) {
				ticket.danPositions.splice(at, 1)
				ticket.danDigits[index] = []
				return
			}
			if (ticket.danPositions.length >= this.danMaxN) return
			ticket.danPositions.push(index)
			ticket.danPositions.sort((a, b) => a - b)
		},
		danToggleDigit(index, digit) {
			const ticket = this.currentTicket
			if (ticket.danPositions.indexOf(index) === -1) return
			const digits = ticket.danDigits[index]
			const at = digits.indexOf(digit)
			if (at !== -1) {
				digits.splice(at, 1)
				return
			}
			if (digits.length >= this.danDigitMax) {
				uni.showToast({ title: this.$t('bet.maxSelectDigitsNice', { n: this.danDigitMax }), icon: 'none' })
				return
			}
			digits.push(digit)
			digits.sort((a, b) => a - b)
		},
		// 定位胆快捷：对已点亮的每位统一套用 全选/大/小/单/双
		danQuickFill(type) {
			const ticket = this.currentTicket
			const positions = ticket.danPositions || []
			if (!positions.length) {
				this.shakeWarning()
				return
			}
			const pools = {
				all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
				big: [5, 6, 7, 8, 9],
				small: [0, 1, 2, 3, 4],
				odd: [1, 3, 5, 7, 9],
				even: [0, 2, 4, 6, 8]
			}
			const pool = pools[type] || pools.all
			const selected = pool.slice(0, this.danDigitMax).sort((a, b) => a - b)
			positions.forEach((index) => {
				ticket.danDigits[index] = selected.slice()
			})
		},
		selectUnposTier(tierN) {
			this.currentTicket.unposN = Number(tierN) || 0
		},
		toggleUnposDigit(digit) {
			const digits = this.currentTicket.unposDigits
			const at = digits.indexOf(digit)
			if (at !== -1) {
				digits.splice(at, 1)
				return
			}
			if (digits.length >= this.unposDigitMax) {
				uni.showToast({ title: this.$t('bet.sumSelectLimit', { n: this.unposDigitMax }), icon: 'none' })
				return
			}
			digits.push(digit)
			digits.sort((a, b) => a - b)
		},
		unposQuickFill(type) {
			const pools = {
				all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
				big: [5, 6, 7, 8, 9],
				small: [0, 1, 2, 3, 4],
				odd: [1, 3, 5, 7, 9],
				even: [0, 2, 4, 6, 8]
			}
			const pool = pools[type] || pools.all
			const take = Math.min(pool.length, this.unposDigitMax)
			this.currentTicket.unposDigits = pool.slice(0, take).sort((a, b) => a - b)
		},
		dtuoDanKeyDisabled(digit) {
			const ticket = this.currentTicket
			if (ticket.dtuoTuo.indexOf(digit) !== -1) return true
			if (!this.dtuoRepeatable && ticket.dtuoDan.indexOf(digit) !== -1) return true
			return false
		},
		addDanDigit(digit) {
			if (this.dtuoPositionInsufficient) {
				this.shakeWarning()
				return
			}
			const ticket = this.currentTicket
			if (ticket.dtuoTuo.indexOf(digit) !== -1) {
				this.showAdvToast('bet.dtuoConflict')
				return
			}
			// 槽位行已移除：已选数字再点 = 取消（不可重复模式直接取消；可重复模式在满员时减一个）
			if (!this.dtuoRepeatable && ticket.dtuoDan.indexOf(digit) !== -1) {
				ticket.dtuoDan.splice(ticket.dtuoDan.indexOf(digit), 1)
				return
			}
			if (ticket.dtuoDan.length >= this.dtuoMaxDan) {
				const at = ticket.dtuoDan.indexOf(digit)
				if (at !== -1) {
					ticket.dtuoDan.splice(at, 1)
					return
				}
				this.showAdvToast('bet.dtuoMaxDan', { n: this.dtuoMaxDan, max: this.dtuoMaxDan })
				return
			}
			ticket.dtuoDan.push(digit)
		},
		removeDanDigit(index) {
			if (this.currentTicket.dtuoDan[index] == null) return
			this.currentTicket.dtuoDan.splice(index, 1)
		},
		toggleTuoDigit(digit) {
			if (this.dtuoPositionInsufficient) {
				this.shakeWarning()
				return
			}
			const ticket = this.currentTicket
			if (ticket.dtuoDan.indexOf(digit) !== -1) {
				this.showAdvToast('bet.dtuoConflict')
				return
			}
			const at = ticket.dtuoTuo.indexOf(digit)
			if (at !== -1) {
				ticket.dtuoTuo.splice(at, 1)
				return
			}
			if (ticket.dtuoTuo.length >= this.dtuoMaxTuo) {
				this.showAdvToast('bet.dtuoMaxTuo', { n: this.dtuoMaxTuo, max: this.dtuoMaxTuo })
				return
			}
			ticket.dtuoTuo.push(digit)
			ticket.dtuoTuo.sort((a, b) => a - b)
		},
		// 复式：定位 3–5 位自由选，选几位就自动切到对应位数的玩法
		compoundTogglePosition(index) {
			const positions = this.currentTicket.advPositions
			const at = positions.indexOf(index)
			if (at !== -1) {
				positions.splice(at, 1)
			} else {
				if (positions.length >= 5) {
					uni.showToast({ title: this.$t('bet.mobileStep.maxPositions', { count: 5 }), icon: 'none' })
					return
				}
				positions.push(index)
				positions.sort((a, b) => a - b)
			}
			this.syncDynamicTierMode('compound', positions.length)
		},
		getCompoundPositions(ticket, mode) {
			const pick = Math.max(1, Number(mode && mode.minSelectCount || 1))
			const positions = [...((ticket && ticket.advPositions) || [])].sort((a, b) => a - b)
			return positions.length === pick ? positions : this.getTrailingPositions(pick)
		},
		// 胆拖：定位 3–5 位自由选，选几位就自动切到对应位数的玩法
		dtuoTogglePosition(index) {
			const positions = this.currentTicket.advPositions
			const at = positions.indexOf(index)
			if (at !== -1) {
				positions.splice(at, 1)
			} else {
				if (positions.length >= 5) {
					uni.showToast({ title: this.$t('bet.mobileStep.maxPositions', { count: 5 }), icon: 'none' })
					return
				}
				positions.push(index)
				positions.sort((a, b) => a - b)
			}
			this.syncDynamicTierMode('dantuo', positions.length)
		},
		/**
		 * 胆拖 / 复式：按已选定位数量切到对应位数的子玩法。
		 * 不能走 selectMode()——那会重置选位和已选号码；这里只换玩法并把号码裁到新上限，
		 * 与 PC 端 syncPcDynamicTierMode 保持同一口径。
		 */
		syncDynamicTierMode(groupKey, positionCount) {
			if (positionCount < 3 || positionCount > 5) return
			const target = this.modeList.find((mode) => {
				if (String(mode.groupKey || '') !== groupKey) return false
				const count = groupKey === 'compound'
					? Number(mode.minSelectCount || 0)
					: Number(mode.digitCount || 0)
				return count === positionCount
			})
			if (!target || (this.currentMode && this.currentMode.key === target.key)) return
			const ticket = this.currentTicket
			ticket.modeKey = target.key
			ticket.unitAmount = Number(target.minBetAmount || ticket.unitAmount || 1)
			if (groupKey === 'compound') {
				const maxDigits = Math.max(1, Number(target.maxSelectCount) || 10)
				if (ticket.compoundDigits.length > maxDigits) {
					ticket.compoundDigits = ticket.compoundDigits.slice(0, maxDigits)
				}
			} else {
				const maxDan = Math.max(1, Number(target.maxDanCount) || 1)
				const maxTuo = Math.max(1, Number(target.maxTuoCount) || 9)
				if (ticket.dtuoDan.length > maxDan) ticket.dtuoDan = ticket.dtuoDan.slice(0, maxDan)
				if (ticket.dtuoTuo.length > maxTuo) ticket.dtuoTuo = ticket.dtuoTuo.slice(0, maxTuo)
			}
			this.syncTicketAmountInputs(ticket)
		},
		getDanTuoPositions(ticket, mode) {
			const pick = Math.max(1, Number(mode && mode.digitCount || 1))
			const positions = [...((ticket && ticket.advPositions) || [])].sort((a, b) => a - b)
			return positions.length === pick ? positions : this.getTrailingPositions(pick)
		},
		toggleCompoundDigit(digit) {
			if (this.compoundPositionInsufficient) {
				this.shakeWarning()
				return
			}
			const digits = this.currentTicket.compoundDigits
			const at = digits.indexOf(digit)
			if (at !== -1) {
				digits.splice(at, 1)
				return
			}
			if (digits.length >= this.compoundMax) {
				this.showAdvToast('bet.compoundMax', { n: this.compoundMax })
				return
			}
			digits.push(digit)
			digits.sort((a, b) => a - b)
		},
		dtTapPosition(index) {
			if (!this.dtIsCustom) return
			const ticket = this.currentTicket
			if (ticket.dtDragonPositions.indexOf(index) !== -1) {
				ticket.dtDragonPositions = []
				return
			}
			if (ticket.dtTigerPositions.indexOf(index) !== -1) {
				ticket.dtTigerPositions = []
				return
			}
			if (!ticket.dtDragonPositions.length) {
				ticket.dtDragonPositions = [index]
				return
			}
			ticket.dtTigerPositions = [index]
		},
		resetAdvancedSelections(ticket) {
			if (!ticket) return
			// 快捷两位号/一位数多选也在此统一清空(清票/切玩法都走这里);输入方式 pairTab 保留用户偏好
			if (Array.isArray(ticket.quickPairs) && ticket.quickPairs.length) ticket.quickPairs = []
			if (Array.isArray(ticket.singleDigits) && ticket.singleDigits.length) ticket.singleDigits = []
			ticket.advPositions = []
			ticket.advSelectedKeys = []
			ticket.danPositions = []
			ticket.danDigits = [[], [], [], [], []]
			ticket.unposN = 0
			ticket.unposDigits = []
			ticket.dtuoDan = []
			ticket.dtuoTuo = []
			ticket.compoundDigits = []
			ticket.dtDragonPositions = []
			ticket.dtTigerPositions = []
		},
		applyAdvancedDefaults(ticket, mode) {
			const advType = this.getAdvancedModeType(mode)
			if (!ticket || !advType) return
			if (advType === 'SUM') {
				// 默认按最小档位选中末尾 N 个定位（如 2D → D+U）
				const betItems = Array.isArray(mode.betItems) ? mode.betItems : []
				const tiers = betItems
					.map(item => parseInt(item.configKey, 10))
					.filter(tier => Number.isFinite(tier) && tier >= 2 && tier <= 5)
				const minTier = tiers.length ? Math.min(...tiers) : 2
				ticket.advPositions = this.getTrailingPositions(minTier)
			}
			if (advType === 'TYPE' && this.isModeAttrType(mode)) {
				// 定位大小单双：默认选中个位
				ticket.advPositions = [4]
			}
			if (advType === 'COMPOUND') {
				// 复式：默认选中末尾 N 位，支持自选
				ticket.advPositions = this.getTrailingPositions(Math.max(1, Number(mode.minSelectCount || 1)))
			}
			if (advType === 'DAN_TUO') {
				// 胆拖：默认选中末尾 N 位，支持自选
				ticket.advPositions = this.getTrailingPositions(Math.max(1, Number(mode.digitCount || 1)))
			}
			if (advType === 'POSITION_DAN') {
				// 定位胆：默认激活个位一列
				ticket.danPositions = [4]
			}
			if (advType === 'NO_POSITION_DAN') {
				const betItems = Array.isArray(mode.betItems) ? mode.betItems : []
				const match = String(betItems[0] && betItems[0].configKey || '').match(/(\d)D/)
				ticket.unposN = match ? Number(match[1]) : 1
			}
			if (advType === 'DRAGON_TIGER') {
				const key = String(mode.key || '')
				if (key === 'HEAD_TAIL') {
					ticket.dtDragonPositions = [0]
					ticket.dtTigerPositions = [4]
				} else if (key === 'FRONT2_BACK2') {
					ticket.dtDragonPositions = [0, 1]
					ticket.dtTigerPositions = [3, 4]
				} else if (key === 'CUSTOM_POSITION') {
					// 自选龙虎：默认龙 DM、虎 U，满足最低要求，可再自行调整
					ticket.dtDragonPositions = [0]
					ticket.dtTigerPositions = [4]
				}
			}
		},
		isAdvancedTicketComplete(ticket, mode, advType) {
			if (advType === 'SUM') {
				return !!this.getSumActiveItem(ticket, mode) && (ticket.advSelectedKeys || []).length > 0
			}
			if (advType === 'POSITION_DAN') {
				return (ticket.danPositions || []).length > 0 && this.getDanBetCount(ticket) > 0
			}
			if (advType === 'NO_POSITION_DAN') {
				return Number(ticket.unposN || 0) > 0 && this.getUnposBetCount(ticket) > 0
			}
			if (advType === 'DAN_TUO') {
				const pick = Math.max(1, Number(mode.digitCount || 1))
				return (ticket.advPositions || []).length === pick
					&& this.getDanTuoBetCount(ticket, mode) > 0
			}
			if (advType === 'COMPOUND') {
				const pick = Math.max(1, Number(mode.minSelectCount || 1))
				return (ticket.advPositions || []).length === pick
					&& (ticket.compoundDigits || []).length >= pick
			}
			if (advType === 'DRAGON_TIGER') {
				const custom = String(mode.key || '') === 'CUSTOM_POSITION'
				const ready = custom
					? (ticket.dtDragonPositions || []).length > 0 && (ticket.dtTigerPositions || []).length > 0
					: true
				return ready && (ticket.advSelectedKeys || []).length > 0
			}
			if (advType === 'TYPE') {
				if (!(ticket.advSelectedKeys || []).length) return false
				return !this.isModeAttrType(mode) || (ticket.advPositions || []).length > 0
			}
			return false
		},
		getPacksComponents(mode) {
			const source = mode && mode.components
			if (!source || typeof source !== 'object') return {}
			const result = {}
			Object.keys(source).forEach(key => {
				const value = source[key]
				result[key] = Math.max(1, Number(value && value.count != null ? value.count : value) || 1)
			})
			return result
		},
		getPacksTotal(mode) {
			const components = this.getPacksComponents(mode)
			const values = Object.values(components)
			return values.length ? values.reduce((sum, count) => sum + Number(count || 0), 0) : 7
		},
		getPacksPrizeMap(mode) {
			const packNode = this.findBetConfigNodeByKey(mode && (mode.configKey || mode.key)) || mode || {}
			const components = packNode.components && typeof packNode.components === 'object' ? packNode.components : {}
			const rawChildren = packNode.children && typeof packNode.children === 'object' ? packNode.children : {}
			const packChildren = Array.isArray(rawChildren)
				? rawChildren.reduce((map, child) => {
					const key = child && (child.configKey || child.key)
					if (key) map[key] = child
					return map
				}, {})
				: rawChildren
			const configKeys = [...new Set([...Object.keys(components), ...Object.keys(packChildren)])]
			const result = {}
			configKeys.forEach((configKey) => {
				const component = components[configKey]
				const child = packChildren[configKey]
				const componentConfig = child && typeof child === 'object'
					? child
					: (component && typeof component === 'object' ? component : {})
				const fallback = this.findBetConfigNodeByKey(configKey)
					|| this.modeList.find(item => String(item.configKey || '').toUpperCase() === String(configKey).toUpperCase())
					|| {}
				result[configKey] = {
					prizeRate: Number(componentConfig.prizeRate != null
						? componentConfig.prizeRate
						: (fallback.prizeRate != null ? fallback.prizeRate : this.getMaxNestedRate(fallback, 'prizeRate'))) || 0,
					mpPrizeRate: Number(componentConfig.mpPrizeRate != null
						? componentConfig.mpPrizeRate
						: (fallback.mpPrizeRate != null ? fallback.mpPrizeRate : this.getMaxNestedRate(fallback, 'mpPrizeRate'))) || 0
				}
			})
			return result
		},
		getPacksAggregatePrizeRates(mode, quantities) {
			const prizeMap = this.getPacksPrizeMap(mode)
			const components = this.getPacksComponents(mode)
			const quantityMap = quantities && typeof quantities === 'object' ? quantities : components
			return Object.keys(prizeMap).reduce((total, configKey) => {
				const configuredQty = Number(quantityMap[configKey])
				const fallbackQty = Math.max(1, Number(components[configKey] || 1))
				const quantity = Number.isFinite(configuredQty) ? Math.max(0, configuredQty) : fallbackQty
				const rates = prizeMap[configKey] || {}
				total.baseRate += Number(rates.prizeRate || 0) * quantity
				total.mpRate += Number(rates.mpPrizeRate || 0) * quantity
				return total
			}, { baseRate: 0, mpRate: 0 })
		},
		generatePermutations(values) {
			const sorted = [...values].sort((a, b) => a - b)
			const result = []
			const used = new Array(sorted.length).fill(false)
			const current = []
			const visit = () => {
				if (current.length === sorted.length) {
					result.push([...current])
					return
				}
				for (let index = 0; index < sorted.length; index++) {
					if (used[index]) continue
					if (index > 0 && sorted[index] === sorted[index - 1] && !used[index - 1]) continue
					used[index] = true
					current.push(sorted[index])
					visit()
					current.pop()
					used[index] = false
				}
			}
			visit()
			return result
		},
		buildCombinations(values, pick) {
			const results = []
			const current = []
			const visit = (start) => {
				if (current.length === pick) {
					results.push([...current])
					return
				}
				for (let index = start; index < values.length; index++) {
					current.push(values[index])
					visit(index + 1)
					current.pop()
				}
			}
			if (pick >= 0 && pick <= values.length) visit(0)
			return results
		},
		buildCartesianCombos(rows) {
			let combos = [[]]
			for (const row of rows) {
				if (!row.length) return []
				const next = []
				for (const combo of combos) {
					for (const digit of row) {
						next.push([...combo, digit])
						if (next.length >= PERMUTATION_PREVIEW_LIMIT) break
					}
					if (next.length >= PERMUTATION_PREVIEW_LIMIT) break
				}
				combos = next
			}
			return combos
		},
		mapDigitsToSlots(digits, positions) {
			const full = ['X', 'X', 'X', 'X', 'X']
			positions.forEach((position, index) => {
				if (digits[index] != null) full[position] = digits[index]
			})
			return full
		},
		buildDanTuoPermutations(dan, tuo, digitCount, positions) {
			const need = digitCount - dan.length
			if (need < 1 || tuo.length < need) return []
			const results = []
			const combos = this.buildCombinations(tuo, need)
			for (let comboIndex = 0; comboIndex < combos.length; comboIndex++) {
				const permutations = this.generatePermutations([...dan, ...combos[comboIndex]])
				for (let permIndex = 0; permIndex < permutations.length; permIndex++) {
					results.push(this.mapDigitsToSlots(permutations[permIndex], positions))
					if (results.length >= PERMUTATION_PREVIEW_LIMIT) return results
				}
			}
			return results
		},
		buildCompoundPermutations(digits, pick, positions) {
			// 复式笛卡尔积（可重复），展示上限截断
			const results = []
			const current = []
			const visit = () => {
				if (results.length >= PERMUTATION_PREVIEW_LIMIT) return
				if (current.length === pick) {
					results.push(this.mapDigitsToSlots(current, positions))
					return
				}
				for (let index = 0; index < digits.length; index++) {
					current.push(digits[index])
					visit()
					current.pop()
					if (results.length >= PERMUTATION_PREVIEW_LIMIT) return
				}
			}
			if (pick > 0 && digits.length) visit()
			return results
		},
		getTrailingPositions(count) {
			const positions = []
			for (let position = Math.max(0, 5 - count); position < 5; position++) positions.push(position)
			return positions
		},
		buildAdvancedSlipItem(ticket, index, mode, advType) {
			const rates = this.getTicketPrizeRates(ticket, mode)
			const quantity = this.getTicketQuantity(ticket, mode)
			const betItems = Array.isArray(mode.betItems) ? mode.betItems : []
			const item = {
				_id: `manual_step2_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 8)}`,
				numbers: [],
				displayNumbers: '',
				positions: [],
				positionLabels: [],
				mode: mode.label,
				modeKey: mode.key,
				configKey: mode.configKey,
				allowBetModeSwitch: !!mode.allowBetModeSwitch,
				basePrizeRef: mode.basePrizeRef || '',
				prizeRate: Number(rates.baseRate || 0),
				mpPrizeRate: Number(rates.mpRate || 0),
				mpStatus: mode.mpStatus !== false,
				isTypeBet: true,
				price: Number(ticket.unitAmount || 0),
				mpAmount: Number(ticket.mpAmount || 0),
				amount: this.formatMoney((Number(ticket.unitAmount || 0) + Number(ticket.mpAmount || 0)) * quantity),
				amountValue: (Number(ticket.unitAmount || 0) + Number(ticket.mpAmount || 0)) * quantity
			}
			if (advType === 'SUM') {
				const activeItem = this.getSumActiveItem(ticket, mode)
				const children = activeItem && activeItem.children ? activeItem.children : {}
				const positions = [...ticket.advPositions].sort((a, b) => a - b)
				const configKey = String(mode.configKey || '').toUpperCase()
				item.isSumBet = true
				item.isSpanBet = configKey === 'SPAN'
				item.isSumBsoeBet = configKey === 'SUM_BSOE'
				item.sumItemKey = activeItem ? activeItem.configKey : ''
				item.sumSelectedKeys = [...ticket.advSelectedKeys]
				item.sumPrizeMap = Object.keys(children).reduce((map, key) => {
					map[key] = Number(children[key] && children[key].prizeRate || 0)
					return map
				}, {})
				item.sumAll = this.isAllSumSelected
				item.positions = positions
				item.positionLabels = positions.map(position => POSITION_LABELS[position])
				// 和值单双大小：属性项收进 Ver desglose（与定位单双大小一致）
				if (item.isSumBsoeBet && item.sumSelectedKeys.length) {
					item.isTypeItemsDetail = true
					item.hasPermutationDetail = true
					item.locksPermutations = [...item.sumSelectedKeys]
					item.locksPermCount = item.sumSelectedKeys.length
				}
				item.displayNumbers = item.sumSelectedKeys
					.map(key => /^(SUM|SPAN)_/.test(key) ? String(key).replace(/^(SUM|SPAN)_/, '') : this.betItemLabel(key))
					.join(' · ')
				return item
			}
			if (advType === 'POSITION_DAN') {
				const rows = [...ticket.danPositions].sort((a, b) => a - b).map(position => ({
					position,
					label: POSITION_LABELS[position],
					digits: [...(ticket.danDigits[position] || [])].sort((a, b) => a - b)
				}))
				const activeItem = betItems.find(betItem => String(betItem.configKey || '').indexOf(rows.length + 'D') !== -1)
				item.isDan = true
				item.isPositionDan = true
				item.mergeMode = false
				item.danBetCount = this.getDanBetCount(ticket)
				item.danRows = rows
				item.positions = rows.map(row => row.position)
				item.positionLabels = rows.map(row => row.label)
				if (activeItem) {
					item.betItemPrizeMap = {
						[activeItem.configKey]: {
							prizeRate: Number(activeItem.prizeRate || 0),
							mpPrizeRate: Number(activeItem.mpPrizeRate || 0)
						}
					}
				}
				// 组合明细：加入注单时算好，供 Step1 注单篮 “Ver desglose” 展开
				const danPermutations = this.buildCartesianCombos(rows.map(row => row.digits))
					.map(combo => this.mapDigitsToSlots(combo, item.positions))
				item.hasPermutationDetail = danPermutations.length > 0
				item.locksPermutations = danPermutations
				item.locksPermCount = item.danBetCount
				item.displayNumbers = rows.map(row => `${row.label}:${row.digits.join('')}`).join(' ')
				return item
			}
			if (advType === 'NO_POSITION_DAN') {
				const digits = [...ticket.unposDigits].sort((a, b) => a - b)
				const activeItem = betItems.find(betItem => String(betItem.configKey || '').indexOf(ticket.unposN + 'D') !== -1)
				item.isDan = true
				item.isNoPosDan = true
				item.mergeMode = false
				item.danBetCount = this.getUnposBetCount(ticket)
				item.unposN = Number(ticket.unposN || 0)
				item.unposDigits = digits
				item.numbers = digits
				if (activeItem) {
					item.betItemPrizeMap = {
						[activeItem.configKey]: {
							prizeRate: Number(activeItem.prizeRate || 0),
							mpPrizeRate: Number(activeItem.mpPrizeRate || 0)
						}
					}
				}
				// 组合明细（C(池,n) 的全部组合），Step1 注单篮以 1·4·7 形式展开显示
				const unposCombinations = this.buildCombinations(digits, item.unposN).slice(0, PERMUTATION_PREVIEW_LIMIT)
				item.hasPermutationDetail = unposCombinations.length > 0
				item.locksPermutations = unposCombinations
				item.locksPermCount = item.danBetCount
				item.displayNumbers = digits.join(' · ')
				return item
			}
			if (advType === 'DAN_TUO') {
				const digitCount = Number(mode.digitCount || 0)
				const positions = this.getDanTuoPositions(ticket, mode)
				const dan = [...ticket.dtuoDan].sort((a, b) => a - b)
				const tuo = [...ticket.dtuoTuo].sort((a, b) => a - b)
				const permutations = this.buildDanTuoPermutations(dan, tuo, digitCount, positions)
				item.isDan = true
				item.isDanTuo = true
				item.isLocks = true
				item.mergeMode = false
				item.permutationModeType = 'DAN_TUO'
				item.danBetCount = this.getDanTuoBetCount(ticket, mode)
				item.locksPermCount = item.danBetCount
				item.locksPermutations = permutations
				item.hasPermutationDetail = permutations.length > 0
				item.dtuoDanText = dan.join('')
				item.dtuoTuoText = tuo.join('')
				item.positions = positions
				item.positionLabels = positions.map(position => POSITION_LABELS[position])
				item.displayNumbers = `${dan.join('')}|${tuo.join('')}`
				return item
			}
			if (advType === 'COMPOUND') {
				const digits = [...ticket.compoundDigits].sort((a, b) => a - b)
				const pickCount = Math.max(1, Number(mode.minSelectCount || 1))
				const positions = this.getCompoundPositions(ticket, mode)
				const permutations = this.buildCompoundPermutations(digits, pickCount, positions)
				item.isCompound = true
				item.isLocks = true
				item.mergeMode = false
				item.permutationModeType = 'COMPOUND'
				item.compoundDigits = digits
				item.numbers = digits
				item.locksPermCount = this.getCompoundBetCount(ticket, mode)
				item.locksPermutations = permutations
				item.hasPermutationDetail = permutations.length > 0
				item.positions = positions
				item.positionLabels = positions.map(position => POSITION_LABELS[position])
				item.displayNumbers = digits.join(' · ')
				return item
			}
			if (advType === 'DRAGON_TIGER') {
				const dragonPositions = [...ticket.dtDragonPositions].sort((a, b) => a - b)
				const tigerPositions = [...ticket.dtTigerPositions].sort((a, b) => a - b)
				item.betItemKeys = [...ticket.advSelectedKeys]
				item.betItemAll = this.currentModeBetItems.length > 0 && item.betItemKeys.length >= this.currentModeBetItems.length
				item.betItemPrizeMap = betItems.reduce((map, betItem) => {
					map[betItem.configKey] = {
						prizeRate: Number(betItem.prizeRate || 0),
						mpPrizeRate: Number(betItem.mpPrizeRate || 0)
					}
					return map
				}, {})
				item.isDragonTiger = true
				item.dtDragonPositions = dragonPositions
				item.dtTigerPositions = tigerPositions
				item.dtDragonLabels = dragonPositions.map(position => POSITION_LABELS[position])
				item.dtTigerLabels = tigerPositions.map(position => POSITION_LABELS[position])
				if (item.betItemKeys.length === 1) item.dtOutcome = String(item.betItemKeys[0]).toLowerCase()
				item.displayNumbers = item.betItemKeys.map(key => this.betItemLabel(key)).join(' · ')
				return item
			}
			const configKey = String(mode.configKey || '').toUpperCase()
			const positions = this.isModeAttrType(mode) ? [...ticket.advPositions].sort((a, b) => a - b) : []
			item.betItemKeys = [...ticket.advSelectedKeys]
			item.betItemAll = betItems.length > 0 && item.betItemKeys.length >= betItems.length
			item.betItemPrizeMap = betItems.reduce((map, betItem) => {
				map[betItem.configKey] = {
					prizeRate: Number(betItem.prizeRate || 0),
					mpPrizeRate: Number(betItem.mpPrizeRate || 0)
				}
				return map
			}, {})
			// 手动多选不打 isPairBet/isStraightBet（那是机选推荐的展示分支）
			// 与机选统一：主行只显示 ×注数，具体投注项收进 Ver desglose 展开区
			if (item.betItemKeys.length) {
				item.isTypeItemsDetail = true
				item.hasPermutationDetail = true
				item.locksPermutations = [...item.betItemKeys]
				item.locksPermCount = item.betItemKeys.length
			}
			item.positions = positions
			item.positionLabels = positions.map(position => POSITION_LABELS[position])
			item.displayNumbers = item.betItemKeys.map(key => this.betItemLabel(key)).join(' · ')
			return item
		},
		buildSlipItem(ticket, index) {
			const mode = this.getTicketMode(ticket)
			const advType = this.getAdvancedModeType(mode)
			if (advType) return this.buildAdvancedSlipItem(ticket, index, mode, advType)
			const rates = this.getModePrizeRates(mode)
			const positions = [...ticket.positions].sort((a, b) => a - b)
			const numbers = positions.map(position => Number(ticket.numbers[position]))
			const type = this.getPermutationModeType(mode)
			const quantity = this.getTicketQuantity(ticket, mode)
			const item = {
				_id: `manual_step2_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 8)}`,
				numbers,
				displayNumbers: ticket.numbers.map(value => value == null ? 'x' : value).join(''),
				positions,
				positionLabels: positions.map(position => POSITION_LABELS[position]),
				mode: mode.label,
				modeKey: mode.key,
				configKey: mode.configKey,
				allowBetModeSwitch: !!mode.allowBetModeSwitch,
				basePrizeRef: mode.basePrizeRef || '',
				prizeRate: Number(rates.baseRate || 0),
				mpPrizeRate: Number(rates.mpRate || 0),
				mpStatus: mode.mpStatus !== false,
				price: Number(ticket.unitAmount || 0),
				mpAmount: Number(ticket.mpAmount || 0),
				amount: this.formatMoney((Number(ticket.unitAmount || 0) + Number(ticket.mpAmount || 0)) * quantity),
				amountValue: (Number(ticket.unitAmount || 0) + Number(ticket.mpAmount || 0)) * quantity
			}
			if (type === 'PACK') {
				item.isPacks = true
				item.mergeMode = false
				item.packsQuantities = { ...this.getTicketPacksQuantities(ticket, mode) }
				item.packsTotalQty = quantity
				item.packsPrizeMap = this.getPacksPrizeMap(mode)
			}
			if (type === 'LOCK' || type === 'GRAN') {
				const permutations = this.generatePermutations(numbers).map(permutation => {
					const full = ['X', 'X', 'X', 'X', 'X']
					positions.forEach((position, digitIndex) => { full[position] = permutation[digitIndex] })
					return full
				})
				item.isLocks = true
				item.mergeMode = false
				item.permutationModeType = type
				item.hasPermutationDetail = permutations.length > 0
				item.locksPermutations = permutations
				item.locksPermCount = permutations.length
			}
			return item
		},
		finishOrBack() {
			if (this.embedded) {
				// 作为首页 tab 内嵌时，返回即切回首页 tab
				this.$emit('back-home')
				return
			}
			// 首页「Juega TRIS」是 navigateTo 压栈进来的；返回应对齐开奖历史：navigateBack，
			// 保留首页实例，只靠 index onShow 刷余额。reLaunch 会整页重建导致列表重拉。
			saveAppActiveTab('home')
			const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
			if (pages && pages.length > 1) {
				uni.navigateBack({
					fail: () => {
						uni.reLaunch({ url: '/home' })
					}
				})
				return
			}
			uni.reLaunch({ url: '/home' })
		},
		// ===== 首页入口参数：玩法/预填 =====
		applyEntryModeIntent() {
			const opts = this._entryOptions || {}
			const prefillItem = this._entryPrefill && this._entryPrefill.submitItem
			if (this._entryModePending) {
				let target = null
				if (opts.mode) target = this.findModeByEntryParam(opts.mode)
				if (!target && prefillItem) target = this.findModeByEntryParam(getLiveFollowModeParam(prefillItem))
				if (!target && String(opts.tab || '') === 'advanced') {
					target = (this.advancedModes || [])[0] || null
				}
				if (target) {
					this.modeTab = target.level === 'advanced' ? 'advanced' : 'basic'
					if (!this.currentMode || this.currentMode.key !== target.key) {
						this.selectMode(target)
					}
				}
				// 配置就绪后玩法选择定稿；未就绪则等 subscribeGameBetConfig 回调重试
				if (this.normalizedGameBetConfig.length || !(opts.mode || String(opts.tab || '') === 'advanced')) {
					this._entryModePending = false
				}
			}
			// 必须等玩法定稿再套选位：selectMode 会把 positions 重置成该玩法的默认值，
			// 早于它套用会被覆盖掉
			if (!this._entryModePending) this.applyEntryPositions()
			this.applyEntryPrefill()
			// 快捷模式:玩法定稿后恢复选号草稿(去充值/支付回跳整页重载后选号不丢)
			this.applyQuickDraft()
		},
		/*
			套用首页玩法卡片带来的选位。

			定位胆和直选用的不是同一个字段：直选写 ticket.positions（长度必须等于玩法位数），
			定位胆写 ticket.danPositions（数量只受 danMaxN 上限约束，且每位还要带自己的号码池）。
			首页那些 1 位/2 位的卡片跳的就是定位胆，所以这里必须分支处理。
		*/
		applyEntryPositions() {
			const wanted = this._entryPositions
			if (!Array.isArray(wanted) || !wanted.length) return
			const ticket = this.currentTicket
			if (!ticket || !this.currentMode) return
			const unique = Array.from(new Set(wanted)).sort((a, b) => a - b)

			if (this.advType === 'POSITION_DAN') {
				// 超过上限就整个放弃，不截断 —— 截出来的选位不是用户在卡片上看到的那个
				if (unique.length > this.danMaxN) {
					this._entryPositions = null
					return
				}
				ticket.danPositions = unique
				// 号码池清空，让用户自己挑；不清的话会留着随机预填的号码
				ticket.danDigits = [[], [], [], [], []]
				this._entryPositions = null
				this.scheduleTicketsPersist()
				return
			}

			// 直选：位数对不上就保留玩法默认值，不拼半残的选位
			if (unique.length !== this.modeCount) {
				this._entryPositions = null
				return
			}
			ticket.positions = unique
			ticket.numbers = [null, null, null, null, null]
			ticket.activeSlotIndex = unique[0]
			this._entryPositions = null
			this.scheduleTicketsPersist()
		},
		findModeByEntryParam(param) {
			const norm = (value) => String(value || '').replace(/[^a-z0-9]/gi, '').toLowerCase()
			const wanted = norm(param)
			if (!wanted) return null
			const list = this.modeList || []
			return list.find(mode => mode && (norm(mode.key) === wanted || norm(mode.configKey) === wanted))
				// 聚合组参数（如 DAN_TUO）：命中组内第一个子玩法
				|| list.find(mode => mode && norm(mode.groupKey) === wanted)
				|| null
		},
		applyEntryPrefill() {
			const prefill = this._entryPrefill
			if (!prefill || !prefill.submitItem) return
			// 宽限期内保留：配置刷新导致的重置之后重新套用
			if (Date.now() > (this._entryPrefillDeadline || 0)) {
				this._entryPrefill = null
				return
			}
			const item = prefill.submitItem
			const ticket = this.currentTicket
			if (Number(item.unitAmount) > 0) ticket.unitAmount = Number(item.unitAmount)
			if (item.mpAuto) {
				ticket.mpAmount = 1
			} else if (Number(item.mpAmount) > 0) {
				ticket.mpAmount = Number(item.mpAmount)
			}
			this.syncTicketAmountInputs(ticket)
			this.applyEntrySelections(item, ticket)
			this.scheduleTicketsPersist()
			if (!this._entryPrefillToastShown) {
				this._entryPrefillToastShown = true
				this.showTip(this.$t('pc.tris.followFilled'), 'success', 1200)
			}
		},
		// 跟注预填：把 submitItem 各玩法字段映射到当前票据对应编辑器
		applyEntrySelections(item, ticket) {
			const toNums = (list, max = 10) => (Array.isArray(list) ? list : [])
				.map(n => Number(n))
				.filter(n => Number.isFinite(n) && n >= 0 && n < max)
			const toPositions = (list) => toNums(list, 5)
			const toKeys = (list) => (Array.isArray(list) ? list : []).map(k => String(k)).filter(Boolean)
			const mode = this.currentMode
			const advType = this.getAdvancedModeType(mode)

			if (!advType) {
				// 基础/排列/组合包：定位 + 按位填号
				const nums = toNums(item.numbers)
				const positions = toPositions(item.positions)
				if (positions.length && this.positionEditable && positions.length === this.modeCount) {
					ticket.positions = [...positions].sort((a, b) => a - b)
				}
				if (nums.length) {
					this.activePositions.forEach((pos, index) => {
						if (index < nums.length && pos >= 0 && pos < 5) {
							ticket.numbers.splice(pos, 1, nums[index])
						}
					})
				}
				if (item.packsQuantities && typeof item.packsQuantities === 'object'
					&& Object.keys(item.packsQuantities).length
					&& this.getPermutationModeType(mode) === 'PACK') {
					ticket.packsQuantities = { ...item.packsQuantities }
				}
				return
			}
			if (advType === 'SUM') {
				// 和值/跨度/和值双面：档位由定位个数驱动
				const positions = toPositions(item.positions)
				if (positions.length >= 2) ticket.advPositions = [...positions].sort((a, b) => a - b)
				const keys = toKeys(item.selectedKeys)
				if (keys.length) ticket.advSelectedKeys = keys
				return
			}
			if (advType === 'TYPE') {
				// 对子/组合型/顺子/定位双面
				const keys = toKeys(item.selectedKeys)
				if (keys.length) ticket.advSelectedKeys = keys
				if (this.isModeAttrType(mode)) {
					const positions = toPositions(item.positions)
					if (positions.length) ticket.advPositions = [...positions].sort((a, b) => a - b)
				}
				return
			}
			if (advType === 'DRAGON_TIGER') {
				const dragon = toPositions(item.dragonPositions)
				const tiger = toPositions(item.tigerPositions)
				if (dragon.length) ticket.dtDragonPositions = dragon
				if (tiger.length) ticket.dtTigerPositions = tiger
				const keys = toKeys(item.selectedKeys)
				if (keys.length) ticket.advSelectedKeys = keys
				return
			}
			if (advType === 'POSITION_DAN') {
				const rows = Array.isArray(item.danRows) ? item.danRows : []
				const positions = []
				const digitsByPos = [[], [], [], [], []]
				rows.forEach(row => {
					const pos = Number(row && row.position)
					if (!Number.isFinite(pos) || pos < 0 || pos > 4) return
					const digits = toNums(row.digits)
					if (!digits.length) return
					positions.push(pos)
					digitsByPos[pos] = [...digits].sort((a, b) => a - b)
				})
				if (positions.length) {
					ticket.danPositions = positions.sort((a, b) => a - b)
					ticket.danDigits = digitsByPos
				}
				return
			}
			if (advType === 'NO_POSITION_DAN') {
				const tier = Number(item.unposN)
				const digits = toNums(item.unposDigits)
				if (Number.isFinite(tier) && tier >= 1 && tier <= 5) ticket.unposN = tier
				if (digits.length) ticket.unposDigits = [...digits].sort((a, b) => a - b)
				return
			}
			if (advType === 'DAN_TUO') {
				const dan = toNums(item.danDigits)
				const tuo = toNums(item.tuoDigits)
				if (dan.length) ticket.dtuoDan = dan
				if (tuo.length) ticket.dtuoTuo = tuo.filter(n => dan.indexOf(n) === -1)
				const positions = toPositions(item.positions)
				if (positions.length) ticket.advPositions = [...positions].sort((a, b) => a - b)
				return
			}
			if (advType === 'COMPOUND') {
				const digits = [...new Set(toNums(item.numbers))].sort((a, b) => a - b)
				if (digits.length) ticket.compoundDigits = digits
				const positions = toPositions(item.positions)
				if (positions.length) ticket.advPositions = [...positions].sort((a, b) => a - b)
			}
		},
		// ===== 游戏上下文初始化(TRIS / 快频自营 DIGITS 游戏分流) =====
		initGameContext(gameCode) {
			if (this._gameInited) return
			this._gameInited = true
			this.gameCode = gameCode || 'TRIS'
			if (this.isFastGame) {
				// 快频游戏:赔率配置按站点直取,不走全局 TRIS 配置仓(否则会被 TRIS 配置覆盖);
				// 票据不做本地持久化(与 TRIS 草稿共用一个 key 会互相污染)
				queryGameBetConfig(this.gameCode)
					.then((data) => {
						this.gameBetConfig = data
						this.ensureTicketModes()
						this.applyEntryModeIntent()
					})
					.catch(() => {})
				this.ensureTicketModes()
				this.loadFastRound()
				this.subscribeFastWs()
			} else {
				this._unsubscribeBetConfig = subscribeGameBetConfig((config) => {
					this.gameBetConfig = config
					this.ensureTicketModes()
					// 入口指定的玩法可能要等配置就绪才找得到，这里重试
					this.applyEntryModeIntent()
				})
				refreshGameBetConfig().catch(() => {})
				this.ensureTicketModes()
				if (!this._skipTicketRestore) this.restoreTicketsFromStorage()
				this.loadSubmitSchedule()
			}
			this.startCountdownTimer()
		},
		// ===== 快频模式:当前期(复用 sessions 机制,单元素) =====
		loadFastRound() {
			if (this._fastLoading) return
			this._fastLoading = true
			getRacingCurrentRound(this.gameCode)
				.then((info) => {
					this._fastLoading = false
					if (!info || !info.open) { this.scheduleFastRetry(); return }
					const round = this.normalizeFastRound(info)
					// 封盘等开奖窗口:接口返回的还是本期(locked)。不能再把它当新期应用(会重置封盘标记导致提示循环),
					// 保持"已封盘"展示,到开奖时刻后再拉——那时接口才切到下一期(WS RACE_ROUND 到了则直接应用,不等这个)
					if (info.locked || round.drawTimeMs <= Date.now() + 500) {
						this.startFastDrawing(String(info.periodNo || ''))
						const serverNow = Number(info.serverTimeMs) || Date.now()
						const wait = Math.max(2000, Math.min(35000, (Number(info.drawDatetimeMs) || 0) - serverNow + 800))
						this.scheduleFastRetry(wait)
						return
					}
					this.applyFastRound(round)
				})
				.catch(() => {
					this._fastLoading = false
					this.scheduleFastRetry()
				})
		},
		scheduleFastRetry(ms) {
			if (this._fastRetryTimer) clearTimeout(this._fastRetryTimer)
			this._fastRetryTimer = setTimeout(() => {
				this._fastRetryTimer = null
				this.loadFastRound()
			}, ms || 4000)
		},
		// 服务端时刻 → 本地时钟:drawTimeMs = 现在 + (封盘时刻 - 服务端当前时刻),倒计时机制照常用 Date.now()
		normalizeFastRound(info) {
			const now = Date.now()
			const serverNow = Number(info.serverTimeMs) || now
			return {
				key: String(info.periodNo || ''),
				drawTimeMs: now + (Number(info.saleEndTimeMs || 0) - serverNow)
			}
		},
		applyFastRound(round) {
			if (!round || !round.key) return
			// 切到新期时上一期若还停在"正在开奖中"(WS 没推到结果),用剧本接口兜底拿结果走揭晓动画
			if (this.fastCardState === 'drawing' && this.fastDrawingPeriod && this.fastDrawingPeriod !== round.key) {
				this.fetchFastDrawResult(this.fastDrawingPeriod)
			}
			this.sessions = [{
				key: round.key,
				date: '',
				time: '',
				label: this.fastGameName,
				sublabel: round.key,
				drawTimeMs: round.drawTimeMs,
				lastDrawTime: Math.max(1, Math.round((round.drawTimeMs - Date.now()) / 1000)),
				drawStatus: 0
			}]
			this.selectedKeys = [round.key]
			this.closedSessionKeys = []
			this.cutoffHandledKey = ''
			if (!this._fastLastLoaded) {
				this._fastLastLoaded = true
				this.loadFastLastResult()
			}
		},
		// 本期封盘 → 切下一期:WS RACE_ROUND 队列里有就零请求,没有回退 HTTP
		advanceFastRound() {
			const now = Date.now()
			const queue = (this.fastUpcoming || []).filter((r) => r.drawTimeMs > now + 1000)
			if (queue.length) {
				this.fastUpcoming = queue.slice(1)
				this.applyFastRound(queue[0])
				return
			}
			this.fastUpcoming = []
			this.loadFastRound()
		},
		subscribeFastWs() {
			this._offWsRace = wsClient.subscribe('/topic/race/' + this.gameCode, (msg) => this.handleFastWs(msg))
		},
		handleFastWs(msg) {
			const type = msg && msg.type
			const data = (msg && msg.data) || {}
			if (type === 'RACE_ROUND') {
				const round = this.normalizeFastRound(data)
				if (!round.key || round.drawTimeMs <= Date.now()) return
				const current = (this.sessions || [])[0]
				if (current && current.key === round.key) return
				if (!current || this.isSessionClosed(current)) { this.applyFastRound(round); return }
				if (!this.fastUpcoming.some((r) => r.key === round.key)) {
					this.fastUpcoming = this.fastUpcoming.concat([round]).sort((a, b) => a.drawTimeMs - b.drawTimeMs)
				}
				return
			}
			if (type === 'RACE_DRAW') {
				// 卡片在"正在开奖中"→ 走滚动揭晓动画;常态(如刚进页)→ 静默更新
				if (this.fastCardState === 'drawing') {
					this.startFastReveal(data.periodNo, data.resultNumbers, data.resultMp)
				} else if (this.fastCardState === 'idle') {
					this.setFastLastResult(data.periodNo, data.resultNumbers, data.resultMp)
				}
			}
		},
		// ===== 快频模式:头部小卡片状态机(上期开奖 → 正在开奖中 → 滚动揭晓) =====
		// 本期封盘 → 卡片切"正在开奖中":期号换成本期,球全为 -
		startFastDrawing(periodNo) {
			if (!periodNo || this.fastCardState === 'revealing') return
			if (this.fastCardState === 'drawing' && this.fastDrawingPeriod === String(periodNo)) return
			this.fastDrawingPeriod = String(periodNo)
			this.fastCardState = 'drawing'
		},
		// 收到开奖结果 → 5 球从左到右滚动定格,最后亮 MP、落定为新的"上期开奖"
		startFastReveal(periodNo, resultNumbers, mp) {
			const digits = String(resultNumbers == null ? '' : resultNumbers)
				.split(',').map((s) => s.trim()).filter((s) => s !== '')
			if (!digits.length) return
			this.stopFastReveal()
			this.fastDrawingPeriod = String(periodNo || this.fastDrawingPeriod)
			this.fastCardState = 'revealing'
			this.fastRevealSettled = digits.map(() => false)
			this.fastRevealDigits = digits.map(() => String(Math.floor(Math.random() * 10)))
			// 未定格的球 60ms 换一个随机数字(滚动感)
			this._revealTickTimer = setInterval(() => {
				this.fastRevealDigits = this.fastRevealDigits.map((d, i) =>
					this.fastRevealSettled[i] ? d : String(Math.floor(Math.random() * 10)))
			}, 60)
			// 从左到右依次定格:首球 500ms,之后每 350ms 一个
			this._revealStepTimers = digits.map((digit, i) => setTimeout(() => {
				this.$set(this.fastRevealDigits, i, String(digit))
				this.$set(this.fastRevealSettled, i, true)
			}, 500 + i * 350))
			// 全部定格后 300ms:亮 MP + 闪光,回到"上期开奖"常态
			this._revealDoneTimer = setTimeout(() => {
				this.stopFastReveal()
				this.lastResult = { periodNo: this.fastDrawingPeriod, digits, mp: !!mp }
				this.fastCardState = 'idle'
				this.fastDrawingPeriod = ''
				this.lastResultFlash = true
				if (this._flashTimer) clearTimeout(this._flashTimer)
				this._flashTimer = setTimeout(() => { this.lastResultFlash = false }, 1600)
			}, 500 + digits.length * 350 + 300)
		},
		stopFastReveal() {
			if (this._revealTickTimer) { clearInterval(this._revealTickTimer); this._revealTickTimer = null }
			;(this._revealStepTimers || []).forEach((t) => clearTimeout(t))
			this._revealStepTimers = []
			if (this._revealDoneTimer) { clearTimeout(this._revealDoneTimer); this._revealDoneTimer = null }
		},
		// WS 缺席时的开奖结果兜底:racingRoundScript 开奖后返回 digits/resultMp
		fetchFastDrawResult(periodNo) {
			getRacingRoundScript(this.gameCode, periodNo)
				.then((r) => {
					if (this.fastCardState !== 'drawing' || this.fastDrawingPeriod !== String(periodNo)) return
					if (r && r.ok && r.digits) this.startFastReveal(periodNo, r.digits, !!r.resultMp)
				})
				.catch(() => {})
		},
		setFastLastResult(periodNo, resultNumbers, mp) {
			const digits = String(resultNumbers == null ? '' : resultNumbers)
				.split(',').map((s) => s.trim()).filter((s) => s !== '')
			if (!digits.length) return
			this.lastResult = { periodNo: String(periodNo || ''), digits, mp: !!mp }
			this.lastResultFlash = true
			if (this._flashTimer) clearTimeout(this._flashTimer)
			this._flashTimer = setTimeout(() => { this.lastResultFlash = false }, 1600)
		},
		// 进页补一次上期结果(此后靠 RACE_DRAW 推送刷新);查询日期由服务端期号 yyyyMMdd-N 转译,不依赖设备时钟。
		// 接口按期号倒序且把"提前建好的未来期/当前期"(resultNumbers=null)排在最前,必须取第一条【已开奖】的行;
		// 当天还没开出任何一期(如零点后头一期)时回退查前一天
		loadFastLastResult(dateStr, isRetry) {
			let date = dateStr
			if (!date) {
				const m = String(this.currentFastPeriod || '').match(/^(\d{4})(\d{2})(\d{2})-/)
				if (!m) return
				date = `${m[1]}-${m[2]}-${m[3]}`
			}
			queryDrawScheduleResults(date, this.gameCode, { pageNo: 1, pageSize: 10 })
				.then((list) => {
					if (this.lastResult) return   // WS 已先到,不覆盖
					const row = (Array.isArray(list) ? list : []).find((r) => r && r.resultNumbers)
					if (row) {
						this.setFastLastResult(row.periodNo, row.resultNumbers, row.resultMp)
						return
					}
					if (!isRetry) {
						const d = new Date(`${date}T12:00:00`)
						if (!isNaN(d.getTime())) {
							d.setDate(d.getDate() - 1)
							const prev = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
							this.loadFastLastResult(prev, true)
						}
					}
				})
				.catch(() => {})
		},
		loadSubmitSchedule() {
			if (hasDrawScheduleCache()) {
				this.applyScheduleData(getDrawScheduleCache(), getDrawScheduleCacheFetchedAt())
				if (isDrawScheduleCacheStale()) {
					queryOpenDrawSchedule()
						.then((list) => {
							setDrawScheduleCache(list)
							this.applyScheduleData(list, Date.now())
						})
						.catch(() => {})
				}
				return
			}
			queryOpenDrawSchedule()
				.then((list) => {
					setDrawScheduleCache(list)
					this.applyScheduleData(list, Date.now())
				})
				.catch(() => {})
		},
		applyScheduleData(list, fetchedAt = Date.now(), options = {}) {
			if (!Array.isArray(list) || list.length === 0) return
			const authoritativeOpenKeys = new Set(
				list
					.filter(item => Number(item && item.lastDrawTime) > 0)
					.map(item => String(item.periodNo))
			)
			this.closedSessionKeys = (this.closedSessionKeys || [])
				.filter(key => !authoritativeOpenKeys.has(String(key)))
			const closedKeys = new Set(this.closedSessionKeys || [])
			const sessions = list.map((item) => {
				const lastDrawTime = item.lastDrawTime != null ? Number(item.lastDrawTime) : null
				const validRemainingSeconds = Number.isFinite(lastDrawTime) ? lastDrawTime : null
				const drawTimeMs = validRemainingSeconds != null && validRemainingSeconds > 0
					? fetchedAt + validRemainingSeconds * 1000
					: 0
				return {
					key: String(item.periodNo),
					date: this.formatDrawDate(item.drawDate),
					time: this.formatDrawTime(item.drawTime),
					label: item.matchesCode,
					sublabel: String(item.periodNo),
					drawTimeMs,
					lastDrawTime: validRemainingSeconds,
					drawStatus: item.drawStatus
				}
			}).filter(session => !closedKeys.has(session.key))

			this.sessions = sessions
			let kept = this.selectedKeys.filter(k => sessions.some(s => s.key === k))
			// Step1 传入的初选场次（一次性），过滤掉已停售的
			if (this.entrySessions.length) {
				const entryKept = this.entrySessions.filter(k => sessions.some(s => s.key === k && Number(s.lastDrawTime || 0) > 0))
				if (entryKept.length) kept = entryKept
				this.entrySessions = []
			}
			if (options && options.preferNext) {
				const expiredKey = String(options.expiredKey || '')
				const keptOpen = kept.filter(key => key !== expiredKey)
				if (keptOpen.length) {
					this.selectedKeys = keptOpen
				} else {
					const nextSession = sessions.find(s => s.key !== expiredKey && Number(s.lastDrawTime || 0) > 0)
						|| sessions.find(s => s.key !== expiredKey)
						|| sessions[0]
					this.selectedKeys = nextSession ? [nextSession.key] : []
				}
			} else if (this.soloMode) {
				// 独立落地页:期次条不展示,始终锁定最近的"开放中"一期(单选),不给残留多选/停售期
				const firstOpen = sessions.find(s => Number(s.lastDrawTime || 0) > 0) || sessions[0]
				this.selectedKeys = firstOpen ? [firstOpen.key] : []
			} else {
				this.selectedKeys = kept.length > 0 ? kept : (sessions[0] ? [sessions[0].key] : [])
			}
			this.cutoffHandledKey = ''
			this.scrollTabIntoView(this.selectedKeys[0])
		},
		resolveSubmitPeriodNos() {
			return (this.selectedKeys || []).filter(key => {
				const session = (this.sessions || []).find(item => item.key === key)
				return session && !this.isSessionClosed(session)
			})
		},
		isSessionClosed(session) {
			if (session && this.closedSessionKeys.indexOf(session.key) !== -1) return true
			if (session && session.lastDrawTime != null && Number(session.lastDrawTime) <= 0) return true
			const drawTimeMs = Number(session && session.drawTimeMs || 0)
			return drawTimeMs > 0 && drawTimeMs <= this.countdownNow
		},
		selectSession(session) {
			if (this._hScrollSuppressTap) return
			if (this.isSessionClosed(session)) {
				this.showTip(this.$t('bet.sessionClosed'))
				return
			}
			const idx = this.selectedKeys.indexOf(session.key)
			if (idx >= 0 && this.selectedKeys.length > 1) {
				this.selectedKeys.splice(idx, 1)
				this.cutoffHandledKey = ''
				this.scrollTabIntoView(this.selectedKeys[0] || session.key)
				return
			}
			if (idx === -1) this.selectedKeys.push(session.key)
			this.cutoffHandledKey = ''
			this.scrollTabIntoView(session.key)
		},
		scrollTabIntoView(key) {
			const index = (this.sessions || []).findIndex(s => s.key === key)
			if (index < 0) return
			let winWidth = 375
			try {
				winWidth = uni.getSystemInfoSync().windowWidth || 375
			} catch (error) {}
			const tabWidth = winWidth * 148 / 750
			const left = Math.max(0, index * tabWidth - winWidth / 2 + tabWidth)
			this.$nextTick(() => {
				const el = this.resolveHScrollEl(this.hScrollRoot('sessionHscroll'))
				if (el) el.scrollLeft = left
			})
		},
		formatDrawTime(value) {
			const text = String(value || '').trim()
			if (!text) return ''
			const parts = text.split(':')
			if (parts.length < 2) return text
			if (parts.length >= 3 && parseInt(parts[2]) !== 0) {
				return `${parts[0]}:${parts[1]}:${parts[2]}`
			}
			return `${parts[0]}:${parts[1]}`
		},
		formatDrawDate(value) {
			const text = String(value || '').trim()
			if (!text) return ''
			const parts = text.split('-')
			return parts.length >= 3 ? `${parts[1]}-${parts[2]}` : text
		},
		formatCountdown(seconds) {
			const safe = Math.max(0, Number(seconds) || 0)
			const minutes = String(Math.floor(safe / 60)).padStart(2, '0')
			const secs = String(safe % 60).padStart(2, '0')
			return `${minutes}:${secs}`
		},
		startCountdownTimer() {
			if (this.countdownTimer) return
			this.countdownNow = Date.now()
			this.countdownTimer = setInterval(() => {
				this.countdownNow = Date.now()
				this.maybeFastCountdownBeep()
				this.checkActiveSessionCutoff()
			}, 1000)
		},
		// 本页是否处于活跃可见状态:navigateTo 走后本页仍留在页面栈里,倒计时定时器不会停;
		// 不加这个闸,用户在别的页面(或浏览器后台标签)会每期封盘前都听到一次铃声
		isPageActive() {
			// #ifdef H5
			try { if (typeof document !== 'undefined' && document.hidden) return false } catch (e) {}
			// #endif
			try {
				const pages = getCurrentPages()
				const current = pages && pages.length ? pages[pages.length - 1] : null
				const route = String((current && current.route) || '')
				return route.indexOf('tris') !== -1
					|| route.indexOf('solo') !== -1
					|| (this.embedded && route.indexOf('home') !== -1)
			} catch (e) { return true }
		},
		// 快频模式:封盘前 3 秒播倒计时提示音(与赛车页同一音源;每期只播一次,浏览器自动播放被拒时静默忽略)
		maybeFastCountdownBeep() {
			if (!this.isFastGame) return
			if (!this.isPageActive()) return
			const session = this.selectedCountdownSession
			if (!session || !session.key) return
			const remaining = this.activeRemainingSeconds
			if (remaining > 3 || remaining <= 0) return
			if (this._beepPeriod === session.key) return
			this._beepPeriod = session.key
			try {
				if (!this._beepAudio) {
					this._beepAudio = uni.createInnerAudioContext()
					this._beepAudio.src = '/static/game/mp3/countDownBeep.mp3'
				}
				this._beepAudio.stop()
				this._beepAudio.play()
			} catch (e) {}
		},
		stopCountdownTimer() {
			if (!this.countdownTimer) return
			clearInterval(this.countdownTimer)
			this.countdownTimer = null
		},
		checkActiveSessionCutoff() {
			const selected = new Set(this.selectedKeys || [])
			const session = (this.sessions || [])
				.filter(item => selected.has(item.key) && this.isSessionClosed(item))
				.sort((a, b) => Number(a.drawTimeMs || 0) - Number(b.drawTimeMs || 0))[0]
			if (!session || !session.key) return
			if (this.cutoffHandledKey === session.key || this.cutoffRefreshing) return
			this.handleActiveSessionCutoff(session)
		},
		handleActiveSessionCutoff(session) {
			// 快频模式:本期封盘,尝试切下一期(WS 队列有就即切;没有则保持"已封盘"等开奖后重拉)。
			// 选号/金额保留,继续投下一期;提示每期只弹一次(封盘到开奖之间会反复进入这里,不能刷屏)
			if (this.isFastGame) {
				this.cutoffHandledKey = session.key
				this.cutoffRefreshing = true
				this.startFastDrawing(session.key)
				if (this._fastClosedToastKey !== session.key) {
					this._fastClosedToastKey = session.key
					this.showTip(this.$t('bet.fast.roundClosed'))
				}
				setTimeout(() => {
					this.advanceFastRound()
					this.cutoffRefreshing = false
				}, 600)
				return
			}
			// 截止投注：本地下架该场次并刷新场次表，自动切到下一场
			this.cutoffHandledKey = session.key
			this.cutoffRefreshing = true
			if (this.closedSessionKeys.indexOf(session.key) === -1) {
				this.closedSessionKeys = [...this.closedSessionKeys, session.key]
			}
			this.showTip(this.$t('bet.sessionClosed'))
			setTimeout(() => {
				this.removeClosedSessionLocally(session)
				queryOpenDrawSchedule()
					.then((list) => {
						setDrawScheduleCache(list)
						this.applyScheduleData(list, Date.now(), {
							expiredKey: session.key,
							preferNext: true
						})
						const changed = this.selectedKeys.indexOf(session.key) === -1
						this.showTip(this.$t(changed ? 'bet.sessionClosedSwitched' : 'bet.sessionClosedRetry'), changed ? 'success' : 'none', 1800)
					})
					.catch(() => {
						this.showTip(this.$t('bet.sessionClosedRefresh'), 'none', 1800)
					})
					.finally(() => {
						this.cutoffRefreshing = false
					})
			}, 900)
		},
		removeClosedSessionLocally(session) {
			const expiredKey = String(session && session.key || '')
			if (!expiredKey) return
			this.sessions = (this.sessions || []).filter(item => item.key !== expiredKey)
			this.selectedKeys = (this.selectedKeys || []).filter(key => key !== expiredKey)
			if (!this.selectedKeys.length) {
				const nextSession = this.sessions.find(item => Number(item.lastDrawTime || 0) > 0 && !this.isSessionClosed(item))
					|| this.sessions[0]
				this.selectedKeys = nextSession ? [nextSession.key] : []
			}
			if (this.selectedKeys[0]) this.scrollTabIntoView(this.selectedKeys[0])
		},
		showTip(message, type = 'none', duration = 1500) {
			if (!message) return
			uni.showToast({
				title: message,
				icon: type === 'success' ? 'success' : 'none',
				duration
			})
		},
		// ===== 首次进入分步引导（H5）=====
		startGuide() {
			this.guideStepIndex = 0
			this.guideVisible = true
			this.locateGuideStep()
		},
		locateGuideStep() {
			// #ifdef H5
			if (typeof document === 'undefined') {
				this.finishGuide()
				return
			}
			const step = this.guideSteps[this.guideStepIndex]
			const target = step ? document.querySelector(step.selector) : null
			if (!target) {
				this.finishGuide()
				return
			}
			// 第 1 步目标在 fixed 头部无需滚动；其余步骤把目标滚到视口中部。
			// 不能用 target.scrollIntoView：它会连带滚动 window（iOS 上 fixed 头部/底栏会错位、底部露出黑边），
			// 只滚内部滚动容器，并把 window 偏移归零
			if (this.guideStepIndex > 0) {
				this.scrollGuideTargetIntoView(target)
			}
			clearTimeout(this._guideLocateTimer)
			this._guideLocateTimer = setTimeout(() => {
				const rect = target.getBoundingClientRect()
				this.guideRect = { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
			}, 120)
			// #endif
			// #ifndef H5
			this.finishGuide()
			// #endif
		},
		nextGuideStep() {
			if (this.guideStepIndex >= this.guideSteps.length - 1) {
				this.finishGuide()
				return
			}
			this.guideRect = null
			this.guideStepIndex += 1
			this.locateGuideStep()
		},
		finishGuide() {
			this.guideVisible = false
			this.guideRect = null
			try {
				uni.setStorageSync(MANUAL_GUIDE_STORAGE_KEY, '1')
			} catch (error) {}
			// 引导期间如有任何 window 偏移（iOS），结束时一并归零，避免 fixed 头部/底栏错位
			this.resetViewportScroll()
			this.scrollManualToTop()
		},
		showBetSuccessFeedback(count, amountText) {
			// 单注用单数文案：西语/英语不加这条会显示 "1 apuestas" / "1 bets"
			const summaryKey = Number(count) === 1 ? 'bet.mobileStep2.successSummaryOne' : 'bet.mobileStep2.successSummary'
			this.successToastDetail = this.$t(summaryKey, { count, amount: amountText })
			this.successToastVisible = true
			this.successToastKey += 1
			clearTimeout(this._successToastTimer)
			this._successToastTimer = setTimeout(() => {
				this.successToastVisible = false
			}, 2000)
		},
		goViewBets() {
			navigateToWithProgress({ url: '/bet-records' })
		},
		scrollManualToTop() {
			// #ifdef H5
			// 引导过程中会把目标滚到视口中部，结束后回到页面顶部
			try {
				const scroller = [...document.querySelectorAll('.manual-scroll .uni-scroll-view')]
					.find(el => el.scrollHeight > el.clientHeight + 1)
				if (scroller) scroller.scrollTop = 0
			} catch (error) {}
			// #endif
		},
		getManualScroller() {
			// #ifdef H5
			try {
				return [...document.querySelectorAll('.manual-scroll .uni-scroll-view')]
					.find(el => el.scrollHeight > el.clientHeight + 1) || null
			} catch (error) {
				return null
			}
			// #endif
			// #ifndef H5
			return null
			// #endif
		},
		scrollGuideTargetIntoView(target) {
			// #ifdef H5
			// 目标在 fixed 底栏等滚动容器之外时不滚动（scrollIntoView 对 fixed 元素会去滚 document）
			try {
				const scroller = this.getManualScroller()
				if (scroller && scroller.contains(target)) {
					const rect = target.getBoundingClientRect()
					const scRect = scroller.getBoundingClientRect()
					const delta = (rect.top + rect.height / 2) - (scRect.top + scRect.height / 2)
					const maxTop = scroller.scrollHeight - scroller.clientHeight
					scroller.scrollTop = Math.max(0, Math.min(scroller.scrollTop + delta, maxTop))
				}
				// 无论滚没滚，都确保 window 无偏移
				if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
					window.scrollTo(0, 0)
					if (document.scrollingElement) document.scrollingElement.scrollTop = 0
				}
			} catch (error) {}
			// #endif
		},
		ensureBetLogin() {
			if (isLoggedIn(getAuthSession())) return true
			// 快捷拉新链路(?quick=1):不跳登录页,原地弹注册弹窗(老用户可在弹窗内切登录 tab),选号不丢
			if (this.quickFunnel) {
				this.openQuickAuth('register')
				return false
			}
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
		// solo:打开右侧注单抽屉;未登录时先弹快捷注册(注册即登录),登录后需再点一次入口
		openSoloRecords() {
			if (!isLoggedIn(getAuthSession())) {
				this.openQuickAuth('register')
				return
			}
			this.soloRecordsOpen = true
		},
		// ===== 快捷拉新链路(?quick=1):选号完成 → 弹注册 → 注册完成 → 弹登录(全弹窗,不离开下注页) =====
		openQuickAuth(mode) {
			this.quickAuthMode = mode === 'login' ? 'login' : 'register'
			this.quickAuthKey += 1   // 重挂:让登录态弹窗重新读取刚存的账号密码做预填
			this.quickAuthVisible = true
		},
		// ---- 快捷模式选号草稿(独立 key,30 分钟过期) ----
		readQuickDraft() {
			try {
				const raw = uni.getStorageSync(QUICK_DRAFT_STORAGE_KEY)
				const draft = raw && typeof raw === 'object' ? raw : null
				if (!draft || !draft.savedAt) return null
				if (Date.now() - Number(draft.savedAt) > QUICK_DRAFT_TTL_MS) {
					uni.removeStorageSync(QUICK_DRAFT_STORAGE_KEY)
					return null
				}
				return draft
			} catch (e) { return null }
		},
		persistQuickDraft() {
			const ticket = this.currentTicket
			if (!ticket) return
			// 存量草稿还没套用前一律不写:初始化阶段票据是空的,先写会把上一轮的草稿冲掉("只能恢复一次"的元凶)
			if (this._quickDraft && !this._quickDraftApplied) return
			const hasSelection = (ticket.quickPairs || []).length > 0
				|| (ticket.singleDigits || []).length > 0
				|| (ticket.numbers || []).some((v) => v !== null && v !== undefined && v !== '')
			// 空选择不覆盖草稿(主动清空走 clearCurrentTicket → 显式删草稿;下注成功也显式删)
			if (!hasSelection) return
			try {
				uni.setStorageSync(QUICK_DRAFT_STORAGE_KEY, {
					gameCode: this.gameCode,
					modeKey: (this.currentMode && this.currentMode.key) || ticket.modeKey || '',
					configKey: (this.currentMode && this.currentMode.configKey) || '',
					pairTab: ticket.pairTab || 'quick',
					quickPairs: (ticket.quickPairs || []).slice(),
					singleDigits: (ticket.singleDigits || []).slice(),
					positions: (ticket.positions || []).slice(),
					numbers: (ticket.numbers || []).slice(),
					unitAmount: Number(ticket.unitAmount || 1),
					mpAmount: Number(ticket.mpAmount || 0),
					savedAt: Date.now()
				})
			} catch (e) {}
		},
		clearQuickDraft() {
			try { uni.removeStorageSync(QUICK_DRAFT_STORAGE_KEY) } catch (e) {}
		},
		// onShow 兜底:当前票据没有任何选号而草稿有货 → 重读重套(有选号时不动,幂等)
		reapplyQuickDraftIfEmpty() {
			const ticket = this.currentTicket
			if (!ticket) return
			const hasSelection = (ticket.quickPairs || []).length > 0
				|| (ticket.singleDigits || []).length > 0
				|| (ticket.numbers || []).some((v) => v !== null && v !== undefined && v !== '')
			if (hasSelection) return
			const draft = this.readQuickDraft()
			if (!draft) return
			this._quickDraft = draft
			this._quickDraftApplied = false
			this.applyQuickDraft()
		},
		// 玩法定稿后套用草稿(只套一次;站点/玩法与草稿不一致时放弃,URL 指令优先)
		applyQuickDraft() {
			if (!this.quickFunnel || this._quickDraftApplied || this._entryModePending) return
			const draft = this._quickDraft
			if (!draft) { this._quickDraftApplied = true; return }
			const mode = this.currentMode
			if (!mode) return
			this._quickDraftApplied = true
			if (draft.gameCode && draft.gameCode !== this.gameCode) return
			// 玩法匹配放宽:key/configKey 交叉比对(fallback 配置的 key 如 'back2' 与服务端配置的 'PAR_FINAL' 可能不一致)
			const draftKeys = [draft.modeKey, draft.configKey].filter(Boolean)
			const modeKeys = [mode.key, mode.configKey].filter(Boolean)
			if (draftKeys.length && !draftKeys.some((k) => modeKeys.indexOf(k) !== -1)) return
			const ticket = this.currentTicket
			if (Array.isArray(draft.positions) && draft.positions.length) ticket.positions = draft.positions.slice()
			if (Array.isArray(draft.numbers) && draft.numbers.length === 5) ticket.numbers = draft.numbers.slice()
			if (draft.pairTab) this.$set(ticket, 'pairTab', draft.pairTab)
			if (Array.isArray(draft.quickPairs)) this.$set(ticket, 'quickPairs', draft.quickPairs.slice())
			if (Array.isArray(draft.singleDigits)) this.$set(ticket, 'singleDigits', draft.singleDigits.slice())
			if (Number(draft.unitAmount) > 0) ticket.unitAmount = Number(draft.unitAmount)
			if (Number(draft.mpAmount) >= 0) ticket.mpAmount = Number(draft.mpAmount)
			this.syncTicketAmountInputs(ticket)
		},
		onQuickRegister(payload) {
			registerUser(payload)
				.then((result) => {
					clearInviteRegistrationParams()
					// 注册接口本身返回 token+userInfo(注册即登录):直接落会话继续下注,不再弹登录
					saveAuthCredentials({
						account: payload.user_name || payload.phone
					})
					saveAuthSession(result)
					uni.showToast({ title: this.$t('auth.registerSuccess'), icon: 'success' })
					this.quickAuthVisible = false
					this.refreshCachedBalance()
					// 注册完成 → 0.5s 后直接进充值页(充值完返回,选号仍保留)
					setTimeout(() => openRecharge(), 500)
				})
				.catch((error) => {
					uni.showToast({
						title: error && error.message ? error.message : this.$t('auth.registerFailed'),
						icon: 'none'
					})
				})
		},
		onQuickLogin(payload) {
			loginUser(payload)
				.then((result) => {
					saveAuthSession(result)
					markFirstDepositPopupAfterAuth()
					uni.showToast({ title: this.$t('auth.loginSuccess'), icon: 'success' })
					this.quickAuthVisible = false
					this.refreshCachedBalance()
				})
				.catch((error) => {
					uni.showToast({
						title: error && error.message ? error.message : this.$t('auth.loginFailed'),
						icon: 'none'
					})
				})
		},
		getSlipItemQuantity(bet) {
			// 与 Step1 getBetItemQuantity 同口径
			if (bet.isPacks && !bet.mergeMode) return bet.packsTotalQty || 1
			if (bet.isLocks) return bet.mergeMode ? 1 : (bet.locksPermCount || 1)
			if (bet.isDan && bet.danBetCount) return bet.mergeMode ? 1 : bet.danBetCount
			if (bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length) return bet.sumSelectedKeys.length
			if (bet.isTypeBet && bet.betItemKeys && bet.betItemKeys.length) {
				return bet.betItemKeys.length * (bet.positions && bet.positions.length ? bet.positions.length : 1)
			}
			return 1
		},
		// 当前票据 → 提交 items:快捷两位号把每个已选 00-99 号展开成一条独立直选 item(号码首位=前一个选位),
		// 其余玩法照旧单 item
		buildSubmitItems() {
			// 一位数多选(前一/后一):每个点亮的数字是一注独立直选
			if (this.singleQuickActive) {
				const ticket = this.currentTicket
				const mode = this.currentMode
				const positions = [...(ticket.positions || [])].sort((a, b) => a - b)
				return [...(ticket.singleDigits || [])]
					.sort((a, b) => a - b)
					.map(digit => this.buildSubmitItem({
						configKey: mode.configKey,
						modeKey: mode.key,
						numbers: [Number(digit)],
						positions,
						basePrizeRef: mode.basePrizeRef || '',
						price: Number(ticket.unitAmount || 0),
						mpAmount: Number(ticket.mpAmount || 0)
					}))
			}
			if (this.pairQuickActive) {
				const ticket = this.currentTicket
				const mode = this.currentMode
				const positions = [...(ticket.positions || [])].sort((a, b) => a - b)
				return [...(ticket.quickPairs || [])]
					.sort((a, b) => Number(a) - Number(b))
					.map(pairNum => this.buildSubmitItem({
						configKey: mode.configKey,
						modeKey: mode.key,
						numbers: [Number(pairNum[0]), Number(pairNum[1])],
						positions,
						basePrizeRef: mode.basePrizeRef || '',
						price: Number(ticket.unitAmount || 0),
						mpAmount: Number(ticket.mpAmount || 0)
					}))
			}
			return [this.buildSubmitItem(this.buildSlipItem(this.currentTicket, this.currentIndex))]
		},
		buildSubmitItem(bet) {
			// 与 Step1 buildBetSubmitPayload 的 item 映射保持一致
			return {
				playCode: bet.configKey,
				modeKey: bet.modeKey || bet.key || '',
				numbers: Array.isArray(bet.numbers) ? bet.numbers.map(n => Number(n)) : [],
				positions: bet.positions || [],
				selectedKeys: bet.sumSelectedKeys || bet.betItemKeys || [],
				sumItemKey: bet.sumItemKey || '',
				dragonPositions: bet.dtDragonPositions || [],
				tigerPositions: bet.dtTigerPositions || [],
				danRows: bet.danRows || [],
				unposN: bet.unposN || null,
				unposDigits: bet.unposDigits || [],
				danDigits: bet.dtuoDanText ? String(bet.dtuoDanText).split('').map(n => Number(n)) : [],
				tuoDigits: bet.dtuoTuoText ? String(bet.dtuoTuoText).split('').map(n => Number(n)) : [],
				mergeMode: !!bet.mergeMode,
				packsQuantities: bet.packsQuantities || {},
				basePrizeRef: bet.basePrizeRef || '',
				unitAmount: Number(bet.price || 0),
				mpAmount: Number(bet.mpAmount || 0),
				quantity: this.getSlipItemQuantity(bet)
			}
		},
		getCurrentBalanceAmount() {
			const raw = this.authUserInfo ? this.authUserInfo.money : 0
			const amount = Number(String(raw == null ? 0 : raw).replace(/,/g, ''))
			return Number.isFinite(amount) ? amount : 0
		},
		ensureBalanceEnough() {
			const balance = this.getCurrentBalanceAmount()
			const needAmount = Number(this.submitTotalAmount || 0)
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
		submitCurrentTicket() {
			if (this.submitting || !this.currentTicketComplete) return
			if (!this.ensureBetLogin()) return
			const periodNos = this.resolveSubmitPeriodNos()
			if (!periodNos.length) {
				uni.showToast({ title: this.$t('bet.sessionClosed'), icon: 'none' })
				return
			}
			if (!this.ensureBalanceEnough()) return
			const items = this.buildSubmitItems()
			if (!items.length) return
			// 注数 = 组合数 ×场次数（无组合的玩法组合数为 1；快捷两位号=已选号码数）
			const betCount = Math.max(1, this.currentTicketQuantity) * periodNos.length
			this.submitting = true
			let requestStarted = false
			uni.showModal({
				title: this.$t('bet.confirmBet'),
				content: this.$t('bet.confirmBetContent', { count: betCount, amount: this.formatMoney(this.submitTotalAmount) }),
				confirmText: this.$t('bet.confirm'),
				cancelText: this.$t('common.cancel'),
				success: (res) => {
					if (!res || !res.confirm) return
					requestStarted = true
					playerLotteryBet({
						gameCode: this.gameCode,
						periodNos: periodNos.map(key => String(key)),
						source: 'H5',
						items
					})
						.then(() => {
							// 摘要要在清票前算好（注数 × 场次、总金额）
							const summaryCount = betCount
							const summaryAmount = this.formatMoney(this.submitTotalAmount)
							this.clearCurrentTicket()
							this.persistTickets()
							// 快捷模式:下注成功即草稿完成使命,清掉(避免下次进来又恢复旧选号)
							if (this.quickFunnel) this.clearQuickDraft()
							refreshGlobalUserInfo({ force: true }).catch(() => {})
							// 轻打断反馈：顶部成功轻提示（2s）+ 底部临时「查看注单」按钮（约 4s），用户留在选号页继续投注
							this.showBetSuccessFeedback(summaryCount, summaryAmount)
						})
						.catch((error) => {
							console.error('[playerLotteryBet] step2 submit failed:', error)
							uni.showToast({
								title: (error && (error.message || error.msg)) || this.$t('bet.betFail'),
								icon: 'none',
								duration: 1800
							})
						})
						.finally(() => {
							this.submitting = false
						})
				},
				fail: () => {
					requestStarted = false
				},
				complete: () => {
					if (!requestStarted) this.submitting = false
				}
			})
		},
		resetViewportScroll() {
			// #ifdef H5
			// iOS 键盘弹出会把 window 滚出偏移且收起后不复位，导致下个页面的 fixed 头部/底栏整体错位；
			// 返回前先收键盘并把文档滚动归零
			try {
				if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
					document.activeElement.blur()
				}
				if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
					window.scrollTo(0, 0)
					if (document.scrollingElement) document.scrollingElement.scrollTop = 0
				}
			} catch (error) {}
			// #endif
		},
		scheduleTicketsPersist() {
			clearTimeout(this._persistTimer)
			this._persistTimer = setTimeout(() => this.persistTickets(), 300)
		},
		persistTickets() {
			// 快捷拉新链路:只存当前票据的选号草稿(独立 key,含快频游戏),不碰 TRIS 普通草稿
			if (this.quickFunnel) {
				this.persistQuickDraft()
				return
			}
			// 快频游戏不持久化票据:与 TRIS 草稿共用一个 key,写入会互相污染(恢复侧在 initGameContext 已跳过)
			if (this.isFastGame) return
			try {
				uni.setStorageSync(MANUAL_TICKETS_STORAGE_KEY, {
					tickets: JSON.parse(JSON.stringify(this.tickets)),
					currentIndex: this.currentIndex
				})
			} catch (error) {
				// 存储失败不影响正常流程
			}
		},
		restoreTicketsFromStorage() {
			let stored = null
			try {
				stored = uni.getStorageSync(MANUAL_TICKETS_STORAGE_KEY)
			} catch (error) {
				stored = null
			}
			if (!stored || !Array.isArray(stored.tickets) || !stored.tickets.length) return
			const savedIndex = Number(stored.currentIndex)
			if (Number.isFinite(savedIndex) && savedIndex >= 0 && savedIndex < this.tickets.length) {
				this.currentIndex = savedIndex
			}
			this.ensureTicketModes()
			// 不恢复上次玩法。从首页、抽屉或其他入口再次进来，都回到后二。
			this.resetTicketsToDefaultMode()
			this.scrollTicketIntoView()
		},
		resetTicketsToDefaultMode() {
			const mode = this.getDefaultBasicMode()
			if (!mode) return
			this.tickets.forEach((ticket) => {
				ticket.modeKey = mode.key
				this.resetTicketToModeDefaults(ticket)
			})
			this.modeTab = mode.level === 'advanced' ? 'advanced' : 'basic'
		},
		// 玩法保留、号码清空：把票据按其玩法重置为空白初始状态（与 selectMode 的重置一致）
		resetTicketToModeDefaults(ticket) {
			if (!ticket) return
			const mode = this.getTicketMode(ticket)
			ticket.numbers = [null, null, null, null, null]
			ticket.positions = this.getDefaultPositions(mode)
			ticket.activeSlotIndex = ticket.positions[0] == null ? 0 : ticket.positions[0]
			ticket.unitAmount = Number((mode && mode.minBetAmount) || 1)
			ticket.mpAmount = 0
			ticket.packsQuantities = null
			this.resetAdvancedSelections(ticket)
			this.applyAdvancedDefaults(ticket, mode)
			this.syncTicketAmountInputs(ticket)
		},
		decimalPlaces(value) {
			const text = String(value || 0)
			return text.includes('.') ? text.split('.')[1].length : 0
		},
		snapToStep(value, min, max, step) {
			const safeStep = Number(step || 1)
			let next = Math.max(Number(min || 0), Number(value || 0))
			if (max != null) next = Math.min(Number(max), next)
			const snapped = Math.round((next - Number(min || 0)) / safeStep) * safeStep + Number(min || 0)
			return Number(snapped.toFixed(this.decimalPlaces(safeStep)))
		},
		normalizeMoneyInput(value, step = 1) {
			let text = String(value || '').replace(/-/g, '')
			if (Number.isInteger(Number(step || 1))) text = text.replace(/\./g, '')
			text = text.replace(/[^0-9.]/g, '')
			const dot = text.indexOf('.')
			if (dot !== -1) text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '')
			return text
		},
		parseMoneyInput(value, fallback = 0) {
			const parsed = parseFloat(String(value || '').replace(/-/g, '').replace(/[^0-9.]/g, ''))
			return Number.isFinite(parsed) ? parsed : fallback
		},
		formatAmountInput(value) {
			const amount = Number(value || 0)
			return Number.isInteger(amount) ? String(amount) : String(Number(amount.toFixed(2)))
		},
		getInputValue(event, fallback = '') {
			if (event && event.detail && event.detail.value != null) return event.detail.value
			if (event && event.target && event.target.value != null) return event.target.value
			return fallback
		},
		syncTicketAmountInputs(ticket) {
			if (!ticket) return
			ticket.unitAmountStr = this.formatAmountInput(ticket.unitAmount)
			ticket.mpAmountStr = this.formatAmountInput(ticket.mpAmount)
			ticket.unitAmountInputKey = Number(ticket.unitAmountInputKey || 0) + 1
			ticket.mpAmountInputKey = Number(ticket.mpAmountInputKey || 0) + 1
		},
		setUnitAmount(value, min = this.activeLimits.minBet, max = this.activeLimits.maxBet, step = this.activeLimits.stepBet) {
			const next = this.snapToStep(this.parseMoneyInput(value, min), min, max, step)
			this.currentTicket.unitAmount = next
			this.currentTicket.unitAmountStr = this.formatAmountInput(next)
			if (this.currentTicket.mpAmount > this.mpAmountConfig.max) {
				this.setMpAmount(this.mpAmountConfig.max)
			}
		},
		setMpAmount(value, min = this.mpAmountConfig.min, max = this.mpAmountConfig.max, step = this.mpAmountConfig.step) {
			if (!this.mpEnabled) {
				this.currentTicket.mpAmount = 0
				this.currentTicket.mpAmountStr = '0'
				return
			}
			const raw = this.parseMoneyInput(value, 0)
			if (!Number.isFinite(raw) || raw <= 0) {
				this.currentTicket.mpAmount = 0
				this.currentTicket.mpAmountStr = '0'
				return
			}
			const next = this.snapToStep(raw, min, max, step)
			if (next <= 0 || next < Number(min || 0)) {
				this.currentTicket.mpAmount = 0
				this.currentTicket.mpAmountStr = '0'
				return
			}
			this.currentTicket.mpAmount = next
			this.currentTicket.mpAmountStr = this.formatAmountInput(next)
		},
		onUnitAmountInput(event) {
			const raw = String(this.getInputValue(event, this.currentTicket.unitAmountStr) || '')
			this.currentTicket.unitAmountStr = this.normalizeMoneyInput(raw, this.activeLimits.stepBet)
			if (raw !== this.currentTicket.unitAmountStr) this.currentTicket.unitAmountInputKey += 1
			return this.currentTicket.unitAmountStr
		},
		onUnitAmountChange(event) {
			const raw = String(this.getInputValue(event, this.currentTicket.unitAmountStr) || '')
			this.currentTicket.unitAmountStr = this.normalizeMoneyInput(raw, this.activeLimits.stepBet)
			this.onUnitAmountBlur()
		},
		onUnitAmountBlur() {
			const { minBet, maxBet, stepBet } = this.activeLimits
			this.setUnitAmount(this.currentTicket.unitAmountStr, minBet, maxBet, stepBet)
			this.currentTicket.unitAmountInputKey += 1
		},
		onMpAmountInput(event) {
			if (!this.mpEnabled) return '0'
			const raw = String(this.getInputValue(event, this.currentTicket.mpAmountStr) || '')
			this.currentTicket.mpAmountStr = this.normalizeMoneyInput(raw, this.mpAmountConfig.step)
			if (raw !== this.currentTicket.mpAmountStr) this.currentTicket.mpAmountInputKey += 1
			return this.currentTicket.mpAmountStr
		},
		onMpAmountChange(event) {
			if (!this.mpEnabled) return '0'
			const raw = String(this.getInputValue(event, this.currentTicket.mpAmountStr) || '')
			this.currentTicket.mpAmountStr = this.normalizeMoneyInput(raw, this.mpAmountConfig.step)
			this.onMpAmountBlur()
		},
		onMpAmountBlur() {
			const { min, max, step } = this.mpAmountConfig
			this.setMpAmount(this.currentTicket.mpAmountStr, min, max, step)
			this.currentTicket.mpAmountInputKey += 1
		},
		changeBaseAmount(direction) {
			if (direction < 0 && !this.canDecreaseBase) return
			if (direction > 0 && !this.canIncreaseBase) return
			const { minBet, maxBet, stepBet } = this.activeLimits
			this.setUnitAmount(Number(this.currentTicket.unitAmount || 0) + direction * stepBet, minBet, maxBet, stepBet)
			this.currentTicket.unitAmountInputKey += 1
		},
		changeMpAmount(direction) {
			if (!this.mpEnabled) return
			if (direction < 0 && !this.canDecreaseMp) return
			if (direction > 0 && !this.canIncreaseMp) return
			const { min, max, step } = this.mpAmountConfig
			if (direction > 0 && Number(this.currentTicket.mpAmount || 0) === 0) {
				this.setMpAmount(Math.max(Number(min || step), step), min, max, step)
			} else {
				this.setMpAmount(Number(this.currentTicket.mpAmount || 0) + direction * step, 0, max, step)
			}
			this.currentTicket.mpAmountInputKey += 1
		},
		formatAmount(value) {
			return Number(value || 0).toFixed(Number.isInteger(Number(value || 0)) ? 0 : 2)
		},
		formatMoney(value) {
			return Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
		},
		mpInfoNumber(value) {
			const number = Number(value || 0)
			return Number.isFinite(number)
				? number.toLocaleString('en-US', { maximumFractionDigits: 2 })
				: '0'
		},
		mpInfoMoney(value) {
			return '$' + this.mpInfoNumber(value)
		},
		formatRate(value) {
			const amount = Number(value || 0)
			if (!amount) return ''
			if (amount >= 1000) return `Máx. x${Math.round(amount / 1000)}K`
			return `Máx. x${amount}`
		},
		formatRateShort(value) {
			const amount = Number(value || 0)
			if (!amount) return ''
			if (amount >= 1000) return `x${Math.round(amount / 1000)}K`
			return `x${amount}`
		}
	}
}
</script>

<style scoped>
page,
.manual-page {
	min-height: 100%;
	background-color: #09090b;
	background-image:
		radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
		radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%);
	background-repeat: no-repeat;
	background-position: center center;
	background-size: 100% 100%;
	color: var(--th-tx-7);
}

.manual-page {
	position: relative;
	height: 100%;
	min-height: 0;
	overflow: hidden;
}

/* 头部样式已整体搬到公用组件 components/play-page-header */

.completion-tooltip {
	position: absolute;
	z-index: 60;
	min-width: max-content;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 13rpx 22rpx;
	border-radius: 10rpx;
	background: linear-gradient(180deg, #2E2E31, #1B1B1D);
	box-shadow: 0 10rpx 26rpx rgba(var(--th-shadow-rgb), 0.4), 0 0 18rpx rgba(var(--th-accent-rgb), 0.28);
	pointer-events: none;
	animation: completionHintIn 180ms ease-out;
}
.completion-tooltip text { color: rgba(var(--th-ink-rgb), 0.95);  font-size: 23rpx; font-weight: 600; line-height: 1; white-space: nowrap; text-align: center; }
.completion-tooltip::before { content: ''; position: absolute; top: -12rpx; width: 0; height: 0; border-left: 12rpx solid transparent; border-right: 12rpx solid transparent; border-bottom: 13rpx solid #2E2E31; }
.completion-tooltip--finish { top: 72rpx; left: 0; }
.completion-tooltip--finish::before { left: 20rpx; }
.completion-tooltip--continue { top: 72rpx; right: 0; }
.completion-tooltip--continue::before { right: 20rpx; }
@keyframes completionHintIn {
	from { opacity: 0; transform: translate3d(0, -6rpx, 0); }
	to { opacity: 1; transform: translate3d(0, 0, 0); }
}
/* 机选 / 手动 分段切换（右上角） */
.pick-mode-switch {
	display: flex;
	align-items: center;
	flex-shrink: 0;
	padding: 4rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.04);
}

.pick-mode-opt {
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 12rpx 16rpx;
	border-radius: 999rpx;
}

.pick-mode-opt text {
	color: rgba(var(--th-tx-rgb), 0.72);
	font-size: 20rpx;
	font-weight: 700;
	line-height: 1;
	white-space: nowrap;
}

.pick-mode-opt.active {
	background: rgba(var(--th-accent-rgb), 0.18);
}

.pick-mode-opt.active text {
	color: var(--th-accent);
}

/* 选中项左侧呼吸灯 */
.pick-mode-dot {
	width: 10rpx;
	height: 10rpx;
	margin-right: 8rpx;
	border-radius: 50%;
	background: var(--th-accent);
	box-shadow: 0 0 8rpx rgba(var(--th-accent-rgb), 0.85);
	animation: pickDotBreath 1.6s ease-in-out infinite;
}

@keyframes pickDotBreath {
	0%, 100% { opacity: 0.35; transform: scale(0.85); }
	50% { opacity: 1; transform: scale(1.15); }
}

/* ===== 提交成功反馈 =====
   与 CHISPAZO 投注页保持同一套（那边走全局 msg-toast）：中性深灰卡片 + 左侧竖向金条
   + 暗金圆形徽章 + 暖白标题，金色只做点缀，不做大面积填充（金底太亮，压过页面内容）。
   注意：底色/字色一律写死，不用 var(--th-chrome) / var(--th-on-accent)。
   本页 .manual-page 把这两个变量覆盖成 #09090B 与 #111111，
   历史上就是它们把提示变成黑字压黑底（对比度 1.05:1），用户以为提示消失了。 */
.success-toast {
	position: fixed;
	z-index: 220;
	top: calc(128rpx + env(safe-area-inset-top));
	left: 50%;
	display: flex;
	align-items: center;
	gap: 18rpx;
	max-width: 86vw;
	/* 底部预留 20rpx 给进度条，文字不会被压到 */
	padding: 16rpx 30rpx 20rpx 22rpx;
	border-radius: 20rpx;
	overflow: hidden;
	border: 1rpx solid rgba(255, 255, 255, 0.12);
	/* 取 CHISPAZO 提示条的实测色：卡片 #2D2D31 附近，比页面黑底亮一档但不抢眼 */
	background: linear-gradient(180deg, rgba(49, 49, 54, 0.97) 0%, rgba(41, 41, 45, 0.97) 100%);
	box-shadow:
		0 16rpx 40rpx rgba(0, 0, 0, 0.55),
		inset 0 1rpx 0 rgba(255, 255, 255, 0.07);
	backdrop-filter: blur(16rpx);
	-webkit-backdrop-filter: blur(16rpx);
	pointer-events: none;
	/* 生命周期与 2s 隐藏定时器对齐：淡入 → 停留 → 淡出 */
	animation: successToastLife 2000ms ease both;
	transform: translateX(-50%);
}

/* 左侧竖向金条：CHISPAZO 那条的身份标识，只占 6rpx，不发光不外扩 */
.success-toast::before {
	content: '';
	position: absolute;
	left: 0;
	top: 14rpx;
	bottom: 14rpx;
	width: 6rpx;
	border-radius: 0 4rpx 4rpx 0;
	background: #c9a663;
}

.success-toast-badge {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	width: 54rpx;
	height: 54rpx;
	border-radius: 50%;
	/* 暗金：18% 金底 + 金色对勾，跟 CHISPAZO 一致；不用亮金实心圆 */
	background: rgba(201, 166, 99, 0.18);
	animation: successBadgePop 420ms ease-out both;
}

.success-toast-copy {
	display: flex;
	flex-direction: column;
	gap: 4rpx;
	min-width: 0;
	overflow: hidden;
}

.success-toast-title {
	display: block;
	color: #ede5d4;
	font-size: 27rpx;
	font-weight: 800;
	letter-spacing: 0.2rpx;
	line-height: 1.2;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.success-toast-sub {
	display: block;
	/* 注数/金额用金色：这是用户最关心的信息，压灰后一眼扫不到 */
	color: #c9a663;
	font-size: 21rpx;
	font-weight: 700;
	line-height: 1.25;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

/* 底部进度条：2s 走完 = 提示消失，用户知道还剩多久（CHISPAZO 没有，这里保留） */
.success-toast-bar {
	position: absolute;
	left: 0;
	bottom: 0;
	height: 3rpx;
	width: 100%;
	background: linear-gradient(90deg, rgba(201, 166, 99, 0.9) 0%, rgba(201, 166, 99, 0.35) 100%);
	transform-origin: left center;
	animation: successToastBar 2000ms linear both;
}

@keyframes successToastLife {
	0% { opacity: 0; transform: translateX(-50%) translateY(-14rpx) scale(0.97); }
	9% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
	86% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
	100% { opacity: 0; transform: translateX(-50%) translateY(-6rpx) scale(0.99); }
}

@keyframes successBadgePop {
	0% { transform: scale(0.86); opacity: 0; }
	100% { transform: scale(1); opacity: 1; }
}

@keyframes successToastBar {
	0% { transform: scaleX(1); }
	100% { transform: scaleX(0); }
}

.view-bets-float {
	position: fixed;
	z-index: 219;
	left: 50%;
	bottom: calc(146rpx + env(safe-area-inset-bottom));
	/* padding 即边框的厚度 */
	padding: 4rpx;
	border-radius: 999rpx;
	background: var(--th-accent);
	box-shadow: 0 12rpx 30rpx rgba(var(--th-shadow-rgb), 0.5), 0 0 20rpx rgba(var(--th-accent-rgb), 0.24);
	transform: translateX(-50%);
	animation: viewBetsIn 300ms ease both;
}

.view-bets-inner {
	display: flex;
	align-items: center;
	gap: 10rpx;
	padding: 17rpx 40rpx;
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.05);
	box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.07);
}

.view-bets-inner text {
	color: var(--th-accent);
	font-size: 24rpx;
	font-weight: 900;
	line-height: 1;
	letter-spacing: 0.5rpx;
	white-space: nowrap;
}

@keyframes viewBetsIn {
	from { opacity: 0; transform: translateX(-50%) translateY(16rpx) scale(0.94); }
	to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
}

/* ===== 首次进入分步引导 ===== */
.guide-mask {
	position: fixed;
	inset: 0;
	z-index: 200;
}

.guide-highlight {
	position: fixed;
	z-index: 201;
	border: 2rpx solid rgba(var(--th-accent-rgb), 0.9);
	border-radius: 16rpx;
	/* 巨型投影制造四周暗化，中间镂空 */
	box-shadow: 0 0 0 9999px rgba(var(--th-shadow-rgb), 0.74), 0 0 24rpx rgba(var(--th-accent-rgb), 0.5);
	pointer-events: none;
	transition: top 220ms ease, left 220ms ease, width 220ms ease, height 220ms ease;
}

.guide-tip {
	position: fixed;
	z-index: 202;
	left: 32rpx;
	right: 32rpx;
	display: flex;
	flex-direction: column;
	gap: 16rpx;
	padding: 24rpx 26rpx 22rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.3);
	border-radius: 18rpx;
	background: #17171A;
	box-shadow: 0 14rpx 40rpx rgba(var(--th-shadow-rgb), 0.5);
}

.guide-tip-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.guide-step-num {
	color: var(--th-accent);
	font-size: 21rpx;
	font-weight: 900;
}

.guide-skip {
	padding: 6rpx 10rpx;
	color: rgba(var(--th-tx-rgb), 0.95);
	font-size: 21rpx;
	font-weight: 700;
}

.guide-text {
	color: rgba(var(--th-tx-rgb), 0.94);
	font-size: 26rpx;
	font-weight: 700;
	line-height: 1.45;
}

.guide-next-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	align-self: flex-end;
	min-width: 148rpx;
	height: 60rpx;
	padding: 0 26rpx;
	border-radius: 999rpx;
	background: linear-gradient(135deg, var(--th-accent), var(--th-accent-2));
	box-shadow: 0 6rpx 16rpx rgba(var(--th-accent-rgb), 0.28);
}

.guide-next-btn text {
	color: #fff;
	font-size: 24rpx;
	font-weight: 900;
}

/* ===== 场次选择条（滚动内容内：头部下方、玩法区上方；视觉复用 Step1 场次卡）===== */
.section-title-line {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 16rpx;
	padding: 0 44rpx 14rpx;
}

.section-title-line .line {
	flex: 1;
	height: 1rpx;
	background: rgba(var(--th-steel-rgb), 0.22);
}

.section-title {
	color: var(--th-tx);
	font-size: 27rpx;
	font-weight: 700;
	white-space: nowrap;
}

.session-title-line {
	padding-bottom: 8rpx;
}

.session-strip {
	width: 100%;
	min-width: 0;
	max-width: 100%;
	overflow-x: hidden;
	box-sizing: border-box;
	margin: 0 -18rpx 14rpx;
	padding-top: 8rpx;
	border-bottom: 1rpx solid rgba(var(--th-accent-rgb), 0.1);
	box-shadow: inset 0 -18rpx 34rpx rgba(var(--th-shadow-rgb), 0.18);
}

/* 快捷拉新链路:注册/登录弹窗下的压暗+背景虚化遮罩(auth-modal 的 .auth-layer 是 z:120,垫在它下面) */
.quick-auth-mask {
	position: fixed;
	inset: 0;
	z-index: 119;
	background: rgba(8, 20, 13, 0.45);
	backdrop-filter: blur(6px);
	-webkit-backdrop-filter: blur(6px);
	pointer-events: none;
	animation: quickAuthMaskIn 220ms ease both;
}
@keyframes quickAuthMaskIn {
	from { opacity: 0; }
	to { opacity: 1; }
}

/* ---- 快频模式(TRIS_FAST):上期开奖小卡片 + 当前期胶囊 ---- */
.fast-strip {
	margin-bottom: 14rpx;
	display: flex;
	flex-direction: column;
	gap: 12rpx;
}
/* 开奖记录入口:卡片右列(球排上方)右对齐的小链接(整卡可点,链接只是提示) */
.fast-last-right {
	display: flex;
	flex-direction: column;
	align-items: flex-end;
	gap: 18rpx;
	flex-shrink: 0;
}
.fast-results-link {
	display: inline-flex;
	align-items: center;
	gap: 6rpx;
	color: var(--th-accent);
	font-size: 25rpx;
	font-weight: 800;
}
.fast-last-card:active { opacity: 0.85; }
.fast-last-card {
	display: flex;
	align-items: stretch;
	justify-content: space-between;
	gap: 16rpx;
	padding: 16rpx 20rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.2);
	border-radius: 14rpx;
	background: rgba(var(--th-accent-rgb), 0.055);
	transition: box-shadow 300ms ease, border-color 300ms ease;
}
.fast-last-card.flash {
	border-color: rgba(var(--th-gold-deep-rgb), 0.65);
	box-shadow: 0 0 22rpx rgba(var(--th-gold-rgb), 0.4);
}
/* 左列两行与右列两行(Resultados 链接 / 球排)上下对齐:列拉伸 + space-between,期号行高对齐球排高度 */
.fast-last-info {
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	min-width: 0;
}
.fast-last-period {
	display: flex;
	align-items: center;
	height: 44rpx;
}
.fast-last-label {
	color: rgba(var(--th-tx-rgb), 0.62);
	font-size: 25rpx;
	font-weight: 700;
}
.fast-last-period {
	color: var(--th-tx-strong);
	font-size: 28rpx;
	font-weight: 900;
	white-space: nowrap;
}
.fast-last-balls {
	display: flex;
	align-items: center;
	gap: 8rpx;
	flex-shrink: 0;
}
.fast-ball {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 44rpx;
	height: 44rpx;
	border-radius: 50%;
	background: linear-gradient(135deg, var(--th-accent), var(--th-accent-2));
	color: #fff;
	font-size: 24rpx;
	font-weight: 900;
	box-shadow: 0 3rpx 8rpx rgba(var(--th-accent-rgb), 0.3);
}
.fast-mp-label {
	margin-left: 4rpx;
	color: rgba(var(--th-tx-rgb), 0.62);
	font-size: 20rpx;
	font-weight: 900;
	letter-spacing: 0.03em;
}
.fast-mp-mark {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 40rpx;
	height: 40rpx;
	border-radius: 50%;
	font-size: 24rpx;
	font-weight: 900;
	color: #fff;
}
.fast-mp-mark.win { background: rgba(207, 163, 70, 0.9); color: #111111; }
.fast-mp-mark.lose { background: rgba(var(--th-tx-rgb), 0.28); }
.fast-mp-mark.pending { background: rgba(var(--th-tx-rgb), 0.18); }
/* 正在开奖中:卡片轻微金色底提示状态切换 */
.fast-last-card.drawing {
	border-color: rgba(var(--th-gold-deep-rgb), 0.45);
	background: rgba(var(--th-gold-rgb), 0.09);
}
/* 揭晓动画:未定格的球轻微抖动+降透明(滚动感由 JS 换数字驱动),定格瞬间弹一下 */
.fast-ball.rolling {
	opacity: 0.68;
	animation: fastBallJitter 120ms linear infinite alternate;
}
@keyframes fastBallJitter {
	from { transform: translateY(-2rpx); }
	to { transform: translateY(2rpx); }
}
.fast-ball.pop {
	animation: fastBallPop 280ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes fastBallPop {
	0% { transform: scale(0.6); }
	70% { transform: scale(1.18); }
	100% { transform: scale(1); }
}

.session-scroll {
	width: 100%;
	white-space: nowrap;
	cursor: grab;
}
.session-scroll :deep(.uni-scroll-view) { overflow-x: auto !important; overflow-y: hidden !important; }
.session-scroll :deep(.uni-scroll-view-content) { width: max-content !important; min-width: 100%; }
.session-scroll.is-dragging { cursor: grabbing; user-select: none; }

.session-tabs {
	display: flex;
	flex-wrap: nowrap;
	align-items: center;
	width: max-content;
	min-width: 100%;
	padding: 4rpx 16rpx 10rpx;
}

.session-tab {
	position: relative;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 140rpx;
	box-sizing: border-box;
	padding: 12rpx 10rpx;
	gap: 3rpx;
	margin: 6rpx 4rpx;
	border-radius: 10rpx;
	background: rgba(10, 10, 10, 0.72);
	border: 1rpx solid rgba(212, 175, 55, 0.45);
	flex-shrink: 0;
	overflow: hidden;
}

.session-tab.active {
	box-shadow: 0 8rpx 18rpx rgba(212, 175, 55, 0.22);
	background: #cfa346;
	border-color: #cfa346;
}

.session-tab.closed,
.session-tab.active.closed {
	background: rgba(255, 255, 255, 0.03);
	border-color: rgba(var(--th-tx-rgb), 0.08);
	box-shadow: none;
	opacity: 0.5;
}

.session-closed-label {
	position: absolute;
	top: 5rpx;
	right: 6rpx;
	padding: 2rpx 6rpx;
	border-radius: 5rpx;
	background: rgba(240, 82, 82, 0.14);
	color: #ff7474;
	font-size: 13rpx;
	font-weight: 800;
	line-height: 1.2;
}

.session-check-corner {
	position: absolute;
	top: 0;
	right: 0;
	width: 30rpx;
	height: 30rpx;
	border-radius: 0 10rpx 0 18rpx;
	background: #111111;
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 2;
}

.tab-date,
.tab-time,
.tab-name,
.tab-sub {
	width: 100%;
	text-align: center;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.tab-date {
	color: rgba(207, 163, 70, 0.72);
	font-size: 19rpx;
	font-weight: 600;
	line-height: 1.2;
}

.tab-time {
	color: #cfa346;
	font-size: 26rpx;
	font-weight: 850;
	line-height: 1.2;
}

.tab-name {
	color: rgba(207, 163, 70, 0.86);
	font-size: 18rpx;
	font-weight: 700;
	line-height: 1.2;
}

.tab-sub {
	color: rgba(207, 163, 70, 0.62);
	font-size: 16rpx;
	font-weight: 600;
}

.session-tab.active .tab-date,
.session-tab.active .tab-time,
.session-tab.active .tab-name,
.session-tab.active .tab-sub {
	color: #111111;
}

.session-tab-arrow {
	display: flex;
	align-items: center;
	padding: 0 8rpx;
}

.ticket-navigator {
	position: fixed;
	z-index: 19;
	top: calc(104rpx + env(safe-area-inset-top));
	left: 0;
	right: 0;
	height: 104rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 9rpx 82rpx 8rpx;
	background: #121215;
	border-bottom: 1px solid rgba(var(--th-tx-rgb), 0.09);
	box-sizing: border-box;
}

.ticket-progress-center { min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5rpx; }
.ticket-scroll { width: 252rpx; height: 28rpx; }
.ticket-dots { min-width: 252rpx; height: 28rpx; display: flex; align-items: center; justify-content: center; gap: 10rpx; }
.ticket-dot { flex: 0 0 12rpx; width: 12rpx; height: 12rpx; border-radius: 50%; background: rgba(var(--th-tx-rgb), 0.2); transition: transform 180ms ease, background 180ms ease; }
.ticket-dot.complete { background: var(--th-accent); }
.ticket-dot.active { background: #58e993; transform: scale(1.22); }
.ticket-status { display: flex; align-items: center; gap: 7rpx; white-space: nowrap; }
.ticket-letter { color: #dce7e2; font-size: 22rpx; font-weight: 700; }
.ticket-status-text { color: rgba(var(--th-tx-rgb), 0.78); font-size: 21rpx; font-weight: 700; }
.ticket-status-text.complete { color: var(--th-accent); }
.next-ticket-btn { position: absolute; right: 18rpx; top: 50%; width: 58rpx; height: 58rpx; border-radius: 50%; background: rgba(var(--th-tx-rgb), 0.08); display: flex; align-items: center; justify-content: center; transform: translateY(-50%); }
.previous-ticket-btn { position: absolute; left: 18rpx; top: 50%; width: 58rpx; height: 58rpx; border-radius: 50%; background: rgba(var(--th-tx-rgb), 0.08); display: flex; align-items: center; justify-content: center; transform: translateY(-50%); }

.manual-scroll {
	height: 100%;
	box-sizing: border-box;
}

/* 只约束页面这一层竖向滚动，不能写到所有 .uni-scroll-view，否则场次/玩法的横向滚动会被关掉 */
.manual-scroll :deep(> .uni-scroll-view) {
	overscroll-behavior-y: contain;
}

.manual-content {
	/* 只需给 fixed 头部留位，场次条在滚动内容里 */
	width: 100%;
	max-width: 100%;
	min-width: 0;
	box-sizing: border-box;
	padding: calc(122rpx + env(safe-area-inset-top)) 18rpx 0;
	overflow-x: hidden;
}

/* 独立落地页(solo):卡片内的「选择玩法」行/玩法介绍卡隐藏后,选号面板(number-panel,自带底色)
   成了 editor-card 的第一个子元素,直接贴到卡片内顶边 —— 补上原来那两块让出的上间距 */
.manual-page--solo .number-panel {
	margin-top: 18rpx;
}

/* solo:选号卡上方的「我的注单」入口条(右对齐轻量链接) */
.solo-records-bar {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 8rpx;
	padding: 0 8rpx 12rpx;
}

.solo-records-bar text {
	color: var(--th-accent);
	font-size: 24rpx;
	font-weight: 800;
}

.official-results-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16rpx;
	margin: 0 8rpx 16rpx;
	padding: 16rpx 18rpx;
	border: 1px solid rgba(212, 175, 55, 0.45);
	background: rgba(10, 10, 10, 0.72);
}

.official-results-text {
	min-width: 0;
	color: #cfa346;
	font-size: 26rpx;
	font-weight: 800;
}

.official-results-go {
	display: flex;
	align-items: center;
	flex-shrink: 0;
	gap: 2rpx;
	height: 48rpx;
	padding: 0 10rpx 0 18rpx;
	border: 1rpx solid rgba(207, 163, 70, 0.7);
	border-radius: 999rpx;
	background: rgba(212, 175, 55, 0.12);
}

.official-results-go text {
	color: #cfa346;
	font-size: 22rpx;
	font-weight: 800;
	line-height: 1;
}

/* solo:右侧注单抽屉(80% 宽,内嵌注单历史页) */
.solo-records-mask {
	position: fixed;
	inset: 0;
	z-index: 3200;
	background: rgba(2, 12, 7, 0.48);
	animation: soloRecordsFade 200ms ease;
}

.solo-records-drawer {
	position: absolute;
	top: 0;
	right: 0;
	bottom: 0;
	display: flex;
	flex-direction: column;
	/* 注单页的汇总卡/明细行按整屏宽设计,80% 宽会挤崩,直接全宽(仍保留右滑入场) */
	width: 100%;
	background: var(--th-bg);
	animation: soloRecordsSlideIn 260ms cubic-bezier(0.22, 0.72, 0.22, 1);
}

.solo-records-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-shrink: 0;
	padding: calc(18rpx + env(safe-area-inset-top)) 24rpx 12rpx;
}

.solo-records-title {
	color: var(--th-tx-strong);
	font-size: 29rpx;
	font-weight: 900;
}

.solo-records-close {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 56rpx;
	height: 56rpx;
	border-radius: 50%;
	background: rgba(var(--th-tx-rgb), 0.07);
}

/* 内嵌的注单页按 100% 高自滚,必须给确定高度的容器 */
.solo-records-body {
	flex: 1;
	min-height: 0;
	overflow: hidden;
}

@keyframes soloRecordsFade {
	from { opacity: 0; }
	to { opacity: 1; }
}

@keyframes soloRecordsSlideIn {
	from { transform: translate3d(100%, 0, 0); }
	to { transform: translate3d(0, 0, 0); }
}

.ticket-transition-viewport { position: relative; width: 100%; overflow: hidden; }
.ticket-editor-stage { position: relative; z-index: 1; width: 100%; }
.ticket-editor-stage--outgoing { position: absolute; z-index: 2; top: 0; left: 0; pointer-events: none; }
.ticket-slide-next { animation: ticketSlideNext 460ms cubic-bezier(0.22, 0.72, 0.22, 1) both; }
.ticket-slide-previous { animation: ticketSlidePrevious 460ms cubic-bezier(0.22, 0.72, 0.22, 1) both; }
.ticket-slide-out-next { animation: ticketSlideOutNext 460ms cubic-bezier(0.22, 0.72, 0.22, 1) both; }
.ticket-slide-out-previous { animation: ticketSlideOutPrevious 460ms cubic-bezier(0.22, 0.72, 0.22, 1) both; }
@keyframes ticketSlideNext {
	from { transform: translate3d(100%, 0, 0); }
	to { transform: translate3d(0, 0, 0); }
}
@keyframes ticketSlidePrevious {
	from { transform: translate3d(-100%, 0, 0); }
	to { transform: translate3d(0, 0, 0); }
}
@keyframes ticketSlideOutNext {
	from { transform: translate3d(0, 0, 0); }
	to { transform: translate3d(-100%, 0, 0); }
}
@keyframes ticketSlideOutPrevious {
	from { transform: translate3d(0, 0, 0); }
	to { transform: translate3d(100%, 0, 0); }
}

.editor-card {
	width: 100%;
	min-width: 0;
	max-width: 100%;
	box-sizing: border-box;
	background-color: transparent;
	background-image: none;
	background-clip: padding-box;
	border-style: solid;
	border-width: 12px;
	border-color: transparent;
	border-radius: 0;
	border-image-source: url('/static/beijn/chouti.webp');
	border-image-slice: 12 fill;
	border-image-width: 12px;
	border-image-outset: 0;
	border-image-repeat: stretch;
	overflow: visible;
}

.amount-card {
	box-sizing: border-box;
	background-color: transparent;
	background-image: none;
	background-clip: padding-box;
	border-style: solid;
	border-width: 12px;
	border-color: transparent;
	border-radius: 0;
	border-image-source: url('/static/beijn/tanchuang.webp');
	border-image-slice: 12 fill;
	border-image-width: 12px;
	border-image-outset: 0;
	border-image-repeat: stretch;
	overflow: visible;
}

.mode-info-card { margin: 14rpx 18rpx; padding: 18rpx; border: 1px solid rgba(var(--th-accent-rgb), 0.2); border-radius: 10rpx; background: rgba(var(--th-accent-rgb), 0.055); }
.mode-info-head { display: flex; align-items: center; justify-content: space-between; gap: 14rpx; }
.mode-info-title { min-width: 0; color: var(--th-tx-strong); font-size: 26rpx; font-weight: 900; }
/* 从 <text> 换成带图标的 <view> 了，得自己撑起横向排布 */
.mode-info-rate { display: inline-flex; align-items: center; justify-content: center; gap: 6rpx; flex-shrink: 0; padding: 6rpx 15rpx; border-radius: 999rpx; border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.45); background: rgba(var(--th-gold-rgb), 0.16); color: var(--th-gold); font-size: 21rpx; font-weight: 900; line-height: 1.3; white-space: nowrap; box-shadow: 0 3rpx 10rpx rgba(var(--th-gold-deep-rgb), 0.12); }
/* 颜色由 color prop 传（svg-icon 把 color 写成内联样式，class 里的 color 压不过它） */
.mode-info-rate-icon { flex: none; }
.mode-info-description { display: block; margin-top: 13rpx; padding-left: 15rpx; border-left: 4rpx solid rgba(var(--th-accent-rgb), 0.72); color: rgba(var(--th-tx-rgb), 0.9); font-size: 23rpx; font-weight: 600; line-height: 1.55; text-align: left; }
.packs-multi-win-hint { display: flex; align-items: flex-start; gap: 9rpx; margin: -8rpx 18rpx 18rpx; padding: 12rpx 14rpx; border-radius: 9rpx; background: rgba(var(--th-tx-rgb), 0.035); color: rgba(var(--th-tx-rgb), 0.7); font-size: 21rpx; font-weight: 650; line-height: 1.45; }
.packs-multi-win-icon { flex: 0 0 auto; margin-top: 2rpx; }
.packs-multi-win-copy { display: block; flex: 1 1 auto; min-width: 0; }
.number-panel { margin: 0 18rpx 18rpx; padding: 16rpx; border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 10rpx; background: rgba(255, 255, 255, 0.022); }
.number-panel-title-row { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; margin-bottom: 14rpx;padding: 3rpx 0; }
.position-title-wrap { display: flex; align-items: center; gap: 7rpx; min-width: 0; }
.editor-title { display: block; font-size: 25rpx; color: rgba(var(--th-tx-rgb), 0.95); transition: color 160ms ease; }
.editor-title.warn { color: #ff3b4d; font-weight: 700; }
.editor-title.shake { animation: warningShake 420ms ease; }
.clear-number-btn { display: flex; align-items: center; gap: 7rpx; color: var(--th-accent); font-size: 26rpx; font-weight: 600; }
.clear-number-btn :deep(.uni-icons) { font-size: 19px !important; }

/* 工具组：机选 + 清空（颜色与页面主绿统一） */
.panel-tools { display: flex; align-items: center; gap: 26rpx; flex-shrink: 0;padding: 5rpx 0; }
/* 基础面板：机选位于选位框与号码格之间，靠右 */
.panel-tools--row { justify-content: flex-end; margin: 18rpx 0 -8rpx; }

/* ---- 两位数玩法(前2/后2):快捷/传统 输入方式切换 + 00-99 快捷网格 ---- */
.pair-tab-group {
	display: flex;
	margin-right: auto;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.4);
	border-radius: 10rpx;
	overflow: hidden;
}
.pair-tab {
	padding: 8rpx 26rpx;
	color: var(--th-accent);
	font-size: 24rpx;
	font-weight: 700;
}
.pair-tab.active {
	background: var(--th-accent);
	color: var(--th-on-accent, #fff);
}
.pair-tab:active { opacity: 0.8; }
.pair-grid {
	display: flex;
	flex-wrap: wrap;
	margin: 22rpx -3rpx 0;
}
/* 10×10:box-sizing 必须收进边框,否则 1rpx 边框把每格撑宽挤成 9 列 */
.pair-cell {
	display: flex;
	align-items: center;
	justify-content: center;
	box-sizing: border-box;
	width: calc(10% - 6rpx);
	margin: 3rpx;
	height: auto;
	aspect-ratio: 1 / 1;
	border: 2rpx solid #cfa346;
	border-radius: 12rpx;
	background: #09090b;
	color: #cfa346;
	font-size: 26rpx;
	font-weight: 700;
}
.pair-cell text,
.pair-cell :deep(uni-text) {
	color: #cfa346;
}
.pair-cell.active {
	border-color: #cfa346;
	background: #cfa346;
	color: #111111;
}
.pair-cell.active text,
.pair-cell.active :deep(uni-text) {
	color: #111111;
}
.pair-grid--single {
	margin-top: 22rpx;
}
.pair-cell--single {
	width: calc(20% - 8rpx);
	margin: 4rpx;
	height: auto;
	aspect-ratio: 1 / 1;
	border-radius: 14rpx;
	font-size: 40rpx;
	font-weight: 800;
}
.pair-grid-foot {
	display: flex;
	justify-content: flex-end;
	margin-top: 14rpx;
	color: rgba(var(--th-tx-rgb), 0.62);
	font-size: 22rpx;
	font-weight: 600;
}
/* 一位数玩法(前一/后一):键盘即多选面板,点亮的数字 = 一注 */
/* 没有逐位格子行,工具行(Automático)的负下边距会让键盘顶得太近,补回间距 */
.number-pad.single-quick {
	margin-top: 26rpx;
}
.number-pad-key.active {
	border-color: var(--th-accent);
	background: var(--th-accent);
}
.number-pad-key.active text {
	color: var(--th-on-accent, #fff);
}
.random-fill-btn {
	display: flex;
	align-items: center;
	gap: 8rpx;
	border-radius: 5rpx;
	color: var(--th-accent);
	font-size: 26rpx;
	font-weight: 600;
}
.random-fill-btn :deep(.uni-icons) { font-size: 18px !important; }
.random-fill-btn:active { opacity: 0.72; }
.clear-number-btn:active { opacity: 0.72; }

.random-fill-icon {
	display: flex;
	align-items: center;
	justify-content: center;
	line-height: 1;
}

.random-fill-icon.spinning {
	animation: randomSpin 380ms linear;
}

@keyframes randomSpin {
	from { transform: rotate(0deg); }
	to { transform: rotate(360deg); }
}
.position-row { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10rpx; }
.position-cell { min-width: 0; height: 64rpx; display: flex; align-items: center; justify-content: center; border-radius: 12rpx; border: 2rpx solid rgba(212, 175, 55, 0.55); background: #09090b; box-sizing: border-box; transition: border-color 160ms ease, background 160ms ease; }
.position-cell text { color: #cfa346; font-size: 26rpx; font-weight: 800; }
.position-cell.active { border-color: #cfa346; background: #cfa346; }
.position-cell.active text { color: #111111; }
.position-cell.locked { opacity: 0.82; }

.number-slots { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16rpx; margin: 28rpx 0 24rpx; }
.number-slot { min-width: 0; height: 88rpx; display: flex; align-items: center; justify-content: center; border: 2rpx solid rgba(var(--th-ink-rgb), 0.14); border-radius: 16rpx; background: rgba(var(--th-ink-rgb), 0.04); box-sizing: border-box; transition: border-color 160ms ease, background 160ms ease; }
.number-slot text { color: var(--th-accent); font-size: 42rpx; font-weight: 900; line-height: 1; }
.number-slot.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.1); box-shadow: 0 0 0 2rpx rgba(var(--th-accent-rgb), 0.13); }
.number-slot.filled { border-color: rgba(var(--th-accent-rgb), 0.48); background: rgba(var(--th-accent-rgb), 0.07); }
.number-slot.disabled { opacity: 0.3; pointer-events: none; }
.number-slot.disabled text { color: rgba(var(--th-tx-rgb), 0.72); font-size: 62rpx; font-weight: 300; }

.number-pad { display: flex; flex-direction: column; gap: 12rpx; margin-bottom: 24rpx; }
.number-pad-row { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12rpx; }
.number-pad-key { min-width: 0; height: 86rpx; display: flex; align-items: center; justify-content: center; border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); border-radius: 14rpx; background: rgba(var(--th-ink-rgb), 0.05); box-sizing: border-box; }
.number-pad-key:active { border-color: rgba(var(--th-accent-rgb), 0.56); background: rgba(var(--th-accent-rgb), 0.12); }
.number-pad-key.disabled { opacity: 0.24; }
.number-pad-key.disabled:active { border-color: rgba(var(--th-ink-rgb), 0.08); background: rgba(var(--th-ink-rgb), 0.05); }
.number-pad-key text { color: var(--th-accent); font-size: 38rpx; font-weight: 900; line-height: 1; }

.quick-select-entry { display: flex; flex-direction: column; align-items: center; gap: 14rpx; margin-top: 18rpx; padding: 18rpx 20rpx 20rpx; border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.07); border-radius: 14rpx; background: rgba(var(--th-accent-rgb), 0.045); }
.quick-select-entry:active { background: rgba(var(--th-accent-rgb), 0.09); }
.quick-select-entry-main { width: 100%; display: flex; flex-direction: column; gap: 8rpx; }
.quick-select-entry-copy { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12rpx; }
.quick-select-entry-kicker { color: rgba(var(--th-tx-rgb), 0.88); font-size: 22rpx; font-weight: 750; line-height: 1.15; text-transform: uppercase; }
.quick-select-current-pill { max-width: 58%; min-height: 44rpx; padding: 0 14rpx 0 18rpx; display: flex; align-items: center; justify-content: space-between; gap: 8rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.45); border-radius: 9rpx; background: rgba(var(--th-accent-rgb), 0.16); box-sizing: border-box; }
.quick-select-current-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--th-accent); font-size: 22rpx; font-weight: 750; line-height: 1; }
.quick-select-entry-desc { color: rgba(var(--th-tx-rgb), 0.78); font-size: 20rpx; font-weight: 650; line-height: 1.25; }
.quick-select-generate { width: 100%; height: 62rpx; padding: 0 22rpx; display: flex; align-items: center; justify-content: center; border: 1rpx solid rgba(207, 163, 70, 0.42); border-radius: 14rpx; background: rgba(207, 163, 70, 0.16); box-shadow: 0 10rpx 22rpx rgba(var(--th-accent-rgb), 0.18); box-sizing: border-box; }
.quick-select-generate:active { transform: translateY(1rpx); box-shadow: 0 6rpx 16rpx rgba(var(--th-accent-rgb), 0.16); }
.quick-select-generate text { color: #CFA346; font-size: 25rpx; font-weight: 600; line-height: 1; }

.position-warning { display: flex; align-items: center; gap: 8rpx; padding: 0 18rpx 18rpx; color: #fa1d32; font-size: 23rpx; font-weight: 600; }
.position-warning.shake { animation: warningShake 420ms ease; }
@keyframes warningShake {
	0%, 100% { transform: translate3d(0, 0, 0); }
	16% { transform: translate3d(-12rpx, 0, 0); }
	33% { transform: translate3d(10rpx, 0, 0); }
	50% { transform: translate3d(-8rpx, 0, 0); }
	66% { transform: translate3d(6rpx, 0, 0); }
	83% { transform: translate3d(-3rpx, 0, 0); }
}

.advanced-panel { margin: 0 18rpx 18rpx; padding: 16rpx; border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 10rpx; background: rgba(255, 255, 255, 0.022); }
.adv-head { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; margin-bottom: 14rpx; }
.adv-head--gap { margin-top: 20rpx; }
.adv-hint-wrap { display: flex; align-items: center; gap: 8rpx; min-width: 0; }
.position-title-wrap :deep(.uni-icons),
.adv-hint-wrap :deep(.uni-icons) { font-size: 22px !important; }
/* 长提示文案占满剩余宽度并允许换行（右侧放按钮时） */
.adv-hint-wrap--grow { flex: 1; }
.adv-hint-wrap--grow .adv-hint { white-space: normal; line-height: 1.35; }
.adv-hint { color: rgba(var(--th-tx-rgb), 0.8); font-size: 25rpx; transition: color 160ms ease; }
.adv-hint.warn { color: #ff3b4d; font-weight: 700; }
.adv-hint.shake { animation: warningShake 420ms ease; }
.adv-badge { color: var(--th-accent-14); font-size: 22rpx; font-weight: 800; white-space: nowrap; }
.adv-pos-row { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12rpx; margin-bottom: 16rpx; }
.adv-pos-cell { min-width: 0; height: 64rpx; display: flex; align-items: center; justify-content: center; border-radius: 12rpx; border: 2rpx solid rgba(212, 175, 55, 0.55); background: #09090b; box-sizing: border-box; transition: border-color 160ms ease, background 160ms ease; }
.adv-pos-cell text { color: #cfa346; font-size: 26rpx; font-weight: 800; }
.adv-pos-cell.active { border-color: #cfa346; background: #cfa346; }
.adv-pos-cell.active text { color: #111111; }
.adv-pos-cell.disabled { opacity: 0.32; pointer-events: none; }
.adv-pos-cell.locked { opacity: 0.82; pointer-events: none; }
.dt-pos-row { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.dt-cell--dragon { border-color: rgba(var(--th-red-rgb), 0.6); background: rgba(var(--th-red-rgb), 0.14); }
.dt-cell--dragon text { color: var(--th-danger); }
.dt-cell--tiger { border-color: rgba(var(--th-blue-4-rgb), 0.6); background: rgba(var(--th-blue-4-rgb), 0.14); }
.dt-cell--tiger text { color: var(--th-blue-2); }
.dt-chip--dragon .adv-chip-key { color: var(--th-danger); }
.dt-chip--tiger .adv-chip-key { color: var(--th-blue-2); }
.dt-chip--tie .adv-chip-key { color: var(--th-gold-deep); }
/* 提升优先级压过 .adv-chip.active 的通用绿色选中态 */
.adv-chip.dt-chip--dragon.active { border-color: rgba(var(--th-red-rgb), 0.6); background: rgba(var(--th-red-rgb), 0.12); }
.adv-chip.dt-chip--tiger.active { border-color: rgba(var(--th-blue-4-rgb), 0.6); background: rgba(var(--th-blue-4-rgb), 0.12); }
.adv-chip.dt-chip--tie.active { border-color: rgba(var(--th-gold-deep-rgb), 0.6); background: rgba(var(--th-gold-deep-rgb), 0.12); }
.adv-chip.dt-chip--dragon.active .adv-chip-key { color: var(--th-danger); }
.adv-chip.dt-chip--tiger.active .adv-chip-key { color: var(--th-blue-2); }
.adv-chip.dt-chip--tie.active .adv-chip-key { color: var(--th-gold-deep); }
.adv-chip.dt-chip--dragon.active .adv-chip-hint { color: rgba(var(--th-danger-rgb), 0.6); }
.adv-chip.dt-chip--tiger.active .adv-chip-hint { color: rgba(var(--th-blue-2-rgb), 0.6); }
.adv-chip.dt-chip--tie.active .adv-chip-hint { color: rgba(var(--th-gold-deep-rgb), 0.6); }
.dt-vs { display: flex; align-items: center; justify-content: center; height: 64rpx; }
.dt-vs text { color: rgba(var(--th-tx-rgb), 0.7); font-size: 24rpx; font-weight: 900; }
.adv-select-all-row { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; margin: 20rpx 0 22rpx; }
.adv-select-all { display: flex; align-items: center; gap: 10rpx; }
.adv-select-all text { color: rgba(var(--th-tx-rgb), 0.82); font-size: 25rpx; }
.adv-check { width: 30rpx; height: 30rpx; border-radius: 8rpx; border: 2rpx solid rgba(var(--th-ink-rgb), 0.24); display: flex; align-items: center; justify-content: center; box-sizing: border-box; }
.adv-check.checked { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.12); }
.adv-empty { padding: 30rpx 0; display: flex; justify-content: center; }
.adv-empty text { color: rgba(var(--th-tx-rgb), 0.6); font-size: 22rpx; }
.adv-chip-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12rpx; }
.adv-chip-grid--three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.adv-chip-grid--list { grid-template-columns: 1fr; }
.adv-chip { min-width: 0; padding: 14rpx 16rpx; border-radius: 12rpx; border: 2rpx solid rgba(var(--th-ink-rgb), 0.12); background: rgba(var(--th-ink-rgb), 0.04); box-sizing: border-box; transition: border-color 160ms ease, background 160ms ease; }
.adv-chip.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.1); }
.adv-chip-top { display: flex; align-items: center; justify-content: space-between; gap: 8rpx; }
.adv-chip-key { color: var(--th-tx-7); font-size: 24rpx; font-weight: 800; }
.adv-chip.active .adv-chip-key { color: var(--th-accent-9); }
.adv-chip-prize { color: rgba(var(--th-accent-rgb), 0.86); font-size: 20rpx; font-weight: 700; white-space: nowrap; }
.adv-chip-hint { display: block; margin-top: 6rpx; color: rgba(var(--th-tx-rgb), 0.65); font-size: 19rpx; line-height: 1.35; }
.adv-num-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12rpx; overflow-y: auto;max-height: 500rpx; }
.adv-num-cell { min-width: 0; height: 88rpx; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2rpx; border-radius: 12rpx; border: 2rpx solid rgba(var(--th-ink-rgb), 0.12); background: rgba(var(--th-ink-rgb), 0.04); box-sizing: border-box; }
.adv-num-cell.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.1); }
.adv-num-cell-num { color: var(--th-tx-7); font-size: 28rpx; font-weight: 900; line-height: 1; }
.adv-num-cell.active .adv-num-cell-num { color: var(--th-accent-9); }
.adv-num-cell-prize { color: rgba(var(--th-accent-rgb), 0.85); font-size: 18rpx; font-weight: 700; }
.adv-tier-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12rpx; margin-bottom: 16rpx; }
.adv-submode-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.adv-submode-row .adv-tier { min-height: 64rpx; justify-content: center; padding: 8rpx 6rpx; }
.adv-submode-label { font-size: 22rpx; text-align: center; line-height: 1.25; word-break: break-word; }
.adv-tier { min-width: 0; padding: 12rpx 0; display: flex; flex-direction: column; align-items: center; gap: 4rpx; border-radius: 12rpx; border: 2rpx solid rgba(var(--th-ink-rgb), 0.12); background: rgba(var(--th-ink-rgb), 0.04); box-sizing: border-box; }
.adv-tier.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.1); }
.adv-tier-n { color: var(--th-tx-7); font-size: 24rpx; font-weight: 800; }
.adv-tier.active .adv-tier-n { color: var(--th-accent-9); }
.adv-tier-rate { color: rgba(var(--th-accent-rgb), 0.85); font-size: 19rpx; font-weight: 700; }
.adv-digit-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12rpx; }
.adv-digit-key { position: relative; min-width: 0; height: 86rpx; display: flex; align-items: center; justify-content: center; border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); border-radius: 14rpx; background: rgba(var(--th-ink-rgb), 0.05); box-sizing: border-box; }
.adv-digit-key text { color: var(--th-accent); font-size: 36rpx; font-weight: 900; line-height: 1; }
.adv-digit-key.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.14); }
/* 固定号码（胆码）选中用红色，与上方红色槽位呼应 */
.adv-digit-key.dtuo-dan-key.active { border-color: var(--th-danger); background: var(--th-danger); }
.adv-digit-key.dtuo-dan-key.active text { color: #ffffff; }
.adv-digit-key.disabled { opacity: 0.28; }
/* 已选中的键不因 disabled（防重复点击）而变暗，保持实色 */
.adv-digit-key.active.disabled { opacity: 1; }
.dtuo-dan-key text { color: var(--th-danger); }
.dtuo-dan-key.active { border-color: rgba(var(--th-red-rgb), 0.6); background: rgba(var(--th-red-rgb), 0.14); }
.dtuo-repeat-badge { position: absolute; top: 6rpx; right: 6rpx; display: flex; align-items: center; justify-content: center; height: 26rpx; padding: 0 8rpx; border-radius: 999rpx; background: rgba(var(--th-red-rgb), 0.22); }
.dtuo-repeat-badge text { color: #f88888; font-size: 19rpx; font-weight: 800; line-height: 1; }
.dan-columns { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10rpx; }
.dan-col { display: flex; flex-direction: column; gap: 8rpx; }
.dan-col-label { height: 58rpx; display: flex; align-items: center; justify-content: center; border-radius: 10rpx; border: 2rpx solid rgba(var(--th-ink-rgb), 0.14); background: rgba(var(--th-ink-rgb), 0.05); box-sizing: border-box; }
.dan-col-label text { color: rgba(var(--th-tx-rgb), 0.78); font-size: 23rpx; font-weight: 800; }
.dan-col-label.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.12); }
.dan-col-label.active text { color: var(--th-accent-9); }
.dan-col-key { height: 56rpx; display: flex; align-items: center; justify-content: center; border-radius: 10rpx; border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); background: rgba(var(--th-ink-rgb), 0.04); box-sizing: border-box; }
.dan-col-key text { color: var(--th-accent); font-size: 27rpx; font-weight: 800; }
.dan-col-key.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.16); }
.dan-col-key.disabled { opacity: 0.24; }

.manual-page .amount-card {
	margin-top: 16rpx;
	overflow: visible !important;
	border-style: solid !important;
	border-width: 12px !important;
	border-color: transparent !important;
	border-radius: 0 !important;
	border-image-source: url('/static/beijn/tanchuang.webp') !important;
	border-image-slice: 12 fill !important;
	border-image-width: 12px !important;
	border-image-outset: 0 !important;
	border-image-repeat: stretch !important;
	background-color: transparent !important;
	background-image: none !important;
	background-clip: padding-box !important;
	box-shadow: none !important;
}
.amount-control { min-height: 92rpx; padding: 0 22rpx; display: flex; align-items: center; justify-content: space-between; gap: 18rpx; border-bottom: 1px solid rgba(var(--th-tx-rgb), 0.08); }
.amount-control.disabled { opacity: 0.42; }
.amount-label,
.mp-label-wrap { color: rgba(var(--th-tx-rgb), 0.82); font-size: 24rpx; }
.mp-label-wrap { display: flex; align-items: center; gap: 9rpx; }
.mp-logo { width: 104rpx; height: 42rpx; }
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
	-webkit-touch-callout: none;
	-webkit-user-select: none;
	user-select: none;
}
.stepper-btn text { color: #fff; font-size: 30rpx; font-weight: 800; }
.stepper-btn.disabled {
	pointer-events: none;
	background: rgba(var(--th-tx-rgb), 0.12);
}
.stepper-btn.disabled text { color: rgba(var(--th-tx-rgb), 0.48); }
.stepper-value { min-width: 74rpx; color: var(--th-accent-14); font-size: 31rpx; font-weight: 800; text-align: center; }
.stepper-input { width: 100%; height: 58rpx; min-width: 0; padding: 0; border: 0; outline: 0; background: transparent; line-height: 58rpx; box-sizing: border-box; appearance: textfield; -moz-appearance: textfield; }
.stepper-input::-webkit-outer-spin-button,
.stepper-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.stepper-input.muted { color: rgba(var(--th-tx-rgb), 0.32); }
/* 选号卡内底部分区（原在金额卡内），顶部分隔线与卡内其他区块对齐 */
.combo-section {
	margin-top: 6rpx;
	padding: 12rpx 20rpx 14rpx;
	border-top: 1px solid rgba(var(--th-tx-rgb), 0.08);
}
.combo-preview { display: flex; align-items: center; flex-wrap: wrap; gap: 12rpx; padding: 2rpx 2rpx 12rpx; }
/* 预览筹码：沿用展开态 .combo-perm-chip 视觉，仅改为自适应宽度
   （用 .combo-preview 提升优先级：基础规则的 1/5 定宽在源码里定义得更晚，否则会盖掉这里） */
.combo-preview .combo-preview-chip { flex: 0 0 auto; width: auto; padding: 0 20rpx; }
/* 按位数分级字号（类由 comboPreviewSizeClass 计算）：位数多则缩小，防止溢出 */
.combo-preview.combo-size-md .combo-perm-chip text { font-size: 24rpx; }
.combo-preview.combo-size-sm .combo-perm-chip text { font-size: 22rpx; }
.combo-preview.combo-size-sm .combo-preview-chip { padding: 0 14rpx; }
.combo-preview.combo-size-xs .combo-perm-chip text { font-size: 20rpx; }
.combo-preview.combo-size-xs .combo-preview-chip { padding: 0 12rpx; }
.combo-preview-more { flex-shrink: 0; display: flex; align-items: center; height: 56rpx; padding: 0 18rpx; border-radius: 8rpx; background: rgba(var(--th-blue-3-rgb), 0.12); border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.22); color: var(--th-blue-2); font-size: 24rpx; font-weight: 800; box-sizing: border-box; }
.combo-header { min-height: 54rpx; display: flex; align-items: center; justify-content: space-between; gap: 14rpx; }
.combo-header-left { display: flex; align-items: center; gap: 10rpx; color: rgba(var(--th-tx-rgb), 0.82); }
.combo-info-btn { display: flex; align-items: center; justify-content: center; width: 32rpx; height: 32rpx; border-radius: 50%; background: rgba(var(--th-tx-rgb), 0.07); flex-shrink: 0; }
.combo-title { color: rgba(var(--th-tx-rgb), 0.82); font-size: 25rpx; }
.combo-count { display: flex; align-items: center; justify-content: center; min-width: 38rpx; height: 28rpx; padding: 0 10rpx; border-radius: 999rpx; background: rgba(var(--th-accent-rgb), 0.16); }
.combo-count text { color: var(--th-accent); font-size: 22rpx; font-weight: 900; line-height: 1; }
.combo-info-panel { margin: 4rpx 0 10rpx; padding: 14rpx 16rpx; border-radius: 10rpx; border: 1rpx solid rgba(11,161,70,0.24); background: rgba(8,97,43,0.08); color: rgba(var(--th-tx-rgb), 0.78); font-size: 22rpx; line-height: 1.45; }
.combo-body { display: flex; flex-direction: column; gap: 10rpx; padding: 8rpx 0 4rpx; }
.combo-row { display: flex; align-items: center; justify-content: space-between; min-height: 58rpx; padding: 0 12rpx; border: 1rpx solid rgba(var(--th-steel-rgb), 0.12); border-radius: 10rpx; background: rgba(255, 255, 255, 0.03); }
.combo-row-name { min-width: 0; color: rgba(var(--th-tx-rgb), 0.82); font-size: 23rpx;  }
.combo-stepper { display: flex; align-items: center; gap: 14rpx; flex-shrink: 0; }
.combo-btn,
.combo-btn.strong {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 42rpx;
	height: 42rpx;
	border-radius: 8rpx;
	background: var(--th-icon-primary);
}
.combo-btn text,
.combo-btn.strong text {
	color: #fff;
	font-size: 26rpx;
	font-weight: 900;
	line-height: 1;
}
.combo-btn.disabled {
	pointer-events: none;
	background: rgba(var(--th-tx-rgb), 0.12);
	opacity: 1;
}
.combo-btn.disabled text { color: rgba(var(--th-tx-rgb), 0.48); }
.combo-value { min-width: 34rpx; text-align: center; color: var(--th-accent); font-size: 26rpx; font-weight: 900; }
.combo-perm-scroll { max-height: 440rpx; }
.combo-perm-grid { display: flex; flex-wrap: wrap; gap: 12rpx; padding: 2rpx; }
.combo-perm-chip { display: flex; align-items: center; justify-content: center; flex: 0 0 calc((100% - 48rpx) / 5); min-width: 0; height: 56rpx; border-radius: 8rpx; background: rgba(var(--th-blue-3-rgb), 0.1); border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.18); box-sizing: border-box; }
.combo-perm-chip text { color: rgba(var(--th-tx-rgb), 0.82); font-size: 26rpx; font-weight: 800; line-height: 1; }
.combo-perm-grid.is-unpos .combo-perm-chip { flex-basis: calc((100% - 24rpx) / 3); min-height: 52rpx; height: auto; padding: 6rpx 8rpx; }

	.prize-preview { display: grid; grid-template-columns: 1fr 30rpx 1fr 30rpx 1fr; align-items: center; padding: 20rpx 16rpx 24rpx; }
.prize-column { min-width: 0; text-align: center; }
.prize-column text { display: block; color: rgba(var(--th-tx-rgb), 0.75); font-size: 20rpx; }
.prize-column strong { display: block; margin-top: 6rpx; color: var(--th-tx-5); font-size: 23rpx; }
.prize-column.prize-total strong { color: var(--th-accent-13); }
.math-sign { color: rgba(var(--th-tx-rgb), 0.6); text-align: center; }
.content-spacer { height: calc(200rpx + env(safe-area-inset-bottom)); }

/* ===== 底部栏：余额 / 金额 + 金色投注按钮 ===== */
.bottom-bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 30;
	padding: 16rpx 20rpx calc(env(safe-area-inset-bottom) + 16rpx);
	background: #09090b;
	border-top: 1rpx solid rgba(212, 175, 55, 0.28);
}

.bottom-main-row {
	display: flex;
	align-items: stretch;
	gap: 16rpx;
	min-height: 96rpx;
}

.bottom-stats {
	display: flex;
	align-items: center;
	flex: 1;
	min-width: 0;
	padding: 12rpx 22rpx;
	border: 1rpx solid rgba(212, 175, 55, 0.28);
	border-radius: 16rpx;
	background: rgba(18, 14, 8, 0.96);
}

.bottom-stat {
	display: flex;
	flex: 1;
	flex-direction: column;
	justify-content: center;
	gap: 8rpx;
	min-width: 0;
}

.bottom-stat-sep {
	flex-shrink: 0;
	width: 1rpx;
	height: 52rpx;
	margin: 0 16rpx;
	background: rgba(212, 175, 55, 0.22);
}

.bottom-label {
	color: rgba(207, 163, 70, 0.62);
	font-size: 20rpx;
	font-weight: 700;
	line-height: 1;
}

.bottom-num {
	color: #cfa346;
	font-size: 32rpx;
	font-weight: 800;
	line-height: 1.1;
}

.bottom-num.is-amount {
	color: #cfa346;
}

.play-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 0 0 220rpx;
	border-radius: 16rpx;
	background: linear-gradient(180deg, #cfa346 0%, #cfa346 52%, #cfa346 100%);
	color: #111111;
	font-size: 32rpx;
	font-weight: 900;
	box-shadow: 0 8rpx 20rpx rgba(212, 175, 55, 0.22);
}

.play-btn.disabled {
	border: 1rpx solid rgba(212, 175, 55, 0.28);
	background: linear-gradient(180deg, rgba(240, 210, 122, 0.22), rgba(184, 146, 43, 0.16));
	color: rgba(207, 163, 70, 0.55);
	box-shadow: none;
}

/* 高级玩法工具行（位数/子玩法选择下方）：随机居左、清空居右 */
.adv-clear-row {
	display: flex;
	margin: 10rpx 0 2rpx;
}

.adv-clear-row .panel-tools {
	width: 100%;
	justify-content: space-between;
}

/* 工具行只剩清空按钮时（如无定位模式的机选已移至下方提示行）保持靠右 */
.adv-clear-row .clear-number-btn {
	margin-left: auto;
}

/* 提示行加大上下间距（与全选行 20/22 对齐） */
.adv-head--roomy {
	margin: 20rpx 0 22rpx;
}

.adv-quick-row {
	display: flex;
	align-items: stretch;
	gap: 12rpx;
	margin: 0 0 18rpx;
}

/* 直选2：拉开与上方「机选」的间距（panel-tools 有负 margin） */
.adv-quick-row--after-tools {
	margin-top: 28rpx;
}

.adv-quick-btn {
	flex: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 0;
	height: 56rpx;
	padding: 0 8rpx;
	border: 1rpx solid rgba(212, 175, 55, 0.55);
	border-radius: 12rpx;
	background: rgba(212, 175, 55, 0.1);
	box-sizing: border-box;
}

.adv-quick-btn text {
	color: #cfa346;
	font-size: 22rpx;
	font-weight: 700;
	line-height: 1;
	white-space: nowrap;
}


.sheet-mask { position: fixed; z-index: 100; inset: 0; display: flex; align-items: flex-end; background: rgba(0,0,0,0.72); animation: sheetMaskIn 200ms ease both; /* 遮罩/面板非滚动区域的滑动手势不传导给底下页面 */ touch-action: none; }
/* 面板内的 scroll-view 独立滚动，滚到边界也不外传 */
.sheet-mask :deep(.uni-scroll-view) { overscroll-behavior-y: contain; }
.info-sheet { width: 100%; padding: 18rpx 28rpx calc(40rpx + env(safe-area-inset-bottom)); border-radius: 22rpx 22rpx 0 0; background: #17171A; border-top: 1px solid rgba(var(--th-accent-rgb), 0.28); box-sizing: border-box; animation: sheetUp 220ms ease both; }
@keyframes sheetMaskIn {
	from { background: rgba(0,0,0,0); }
	to { background: rgba(0,0,0,0.72); }
}
@keyframes sheetUp {
	from { transform: translate3d(0, 100%, 0); }
	to { transform: translate3d(0, 0, 0); }
}
.sheet-mask.is-closing { pointer-events: none; animation: sheetMaskOut 240ms ease both; }
.sheet-mask.is-closing .info-sheet,
.sheet-mask.is-closing .position-help-sheet,
.sheet-mask.is-closing .mp-info-sheet,
.sheet-mask.is-closing .mode-sheet,
.sheet-mask.is-closing .quick-select-sheet { animation: sheetDown 240ms cubic-bezier(0.4, 0, 1, 1) both; }

.mode-hscroll { width: 100%; }
.mode-hscroll-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; width: 100%; gap: 22rpx 28rpx; padding: 12rpx 32rpx 16rpx; box-sizing: border-box; }
.mode-chip { flex: none; display: flex; align-items: center; justify-content: center; height: 64rpx; padding: 0 28rpx; border: 1px solid rgba(212, 175, 55, 0.45); border-radius: 999rpx; background: rgba(0, 0, 0, 0.28); box-sizing: border-box; }
.mode-chip-label { color: #cfa346; font-size: 26rpx; font-weight: 700; line-height: 1; white-space: nowrap; }
.mode-chip.active { border-color: #cfa346; background: #cfa346; }
.mode-chip.active .mode-chip-label { color: #111111; }
/* 玩法切换卡：左侧圆形图标 + 中间标题/小字 + 右侧「Cambiar」胶囊 */
.mode-select-row { display: flex; align-items: center; gap: 20rpx; min-height: 112rpx; margin: 18rpx 18rpx 24rpx; padding: 20rpx 22rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.22); border-radius: 20rpx; background: rgba(var(--th-accent-rgb), 0.06); box-sizing: border-box; }
.mode-select-icon { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 72rpx; height: 72rpx; border-radius: 50%; background: rgba(var(--th-accent-rgb), 0.14); }
.mode-select-text { flex: 1 1 auto; display: flex; flex-direction: column; gap: 4rpx; min-width: 0; }
.mode-select-label { color: rgba(var(--th-tx-rgb), 0.95); font-size: 30rpx; font-weight: 700; line-height: 1.25; }
.mode-select-hint { color: var(--th-accent); font-size: 27rpx; font-weight: 400; line-height: 1.2; }
/* 箭头提示：每 3s 左右轻推两下，其余时间静止 —— 一直动会变成视觉噪音 */
.mode-select-arrow { display: flex; align-items: center; animation: modeArrowNudge 3s ease-in-out infinite; }
@keyframes modeArrowNudge {
	0%, 24%, 100% { transform: translateX(0); }
	6% { transform: translateX(8rpx); }
	12% { transform: translateX(0); }
	18% { transform: translateX(8rpx); }
}
.mode-select-action { flex: 0 0 auto; display: flex; align-items: center; gap: 4rpx; height: 60rpx; padding: 0 20rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.6); border-radius: 999rpx; color: var(--th-accent); font-size: 26rpx; font-weight: 700; }

.mode-sheet { position: relative; box-sizing: border-box; width: 100%; max-height: 86vh; overflow: visible; padding: 12px; border: 1px solid rgba(207, 163, 70, 0.22); border-bottom: 0; border-top-left-radius: 20px; border-top-right-radius: 20px; background-color: #121215; background-image: #121215; box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 -8px 40px rgba(0, 0, 0, 0.5); animation: sheetUp 220ms ease both; }
.mode-sheet .sheet-handle { margin-bottom: 62rpx; }
.mode-sheet-close { position: absolute; top: 8rpx; right: 24rpx; z-index: 3; padding: 8rpx; }
.sheet-title-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10rpx; padding: 0 20rpx; margin-bottom: 28rpx; }
.sheet-title { display: block; text-align: center; color: var(--th-tx); font-size: 28rpx; font-weight: 900; }
.sheet-rule-btn { display: flex; align-items: center; justify-content: center; justify-self: end; gap: 6rpx; min-width: 116rpx; height: 42rpx; padding: 0 14rpx; border-radius: 999rpx; box-sizing: border-box; }
.sheet-rule-btn text { color: var(--th-accent); font-size: 24rpx; }
.sheet-tabs { display: flex; gap: 4rpx; margin: 0 28rpx 20rpx; padding: 6rpx; border: 1rpx solid rgba(var(--th-ink-rgb), 0.1); border-radius: 16rpx; background: rgba(var(--th-ink-rgb), 0.045); }
.sheet-tab { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; height: 58rpx; border: 1rpx solid transparent; border-radius: 11rpx; background: transparent; color: rgba(var(--th-tx-rgb), 0.62); font-size: 25rpx; font-weight: 800; }
.sheet-tab.active { background: rgba(var(--th-accent-rgb), 0.2); border-color: rgba(var(--th-accent-rgb), 0.48); color: var(--th-accent); }
.mode-top-hot { position: absolute; top: -10rpx; right: 10rpx; display: flex; align-items: center; justify-content: center; gap: 3rpx; height: 34rpx; padding: 0 13rpx 0 9rpx; border-radius: 999rpx; background: linear-gradient(135deg, #ff8a2b, #e8302c); box-shadow: 0 3rpx 10rpx rgba(232, 48, 44, 0.35); }
	.mode-top-hot-icon { flex-shrink: 0; }
.mode-top-hot-text { color: #fff; font-size: 19rpx; font-weight: 950; letter-spacing: 0.04em; line-height: 1; }
.mode-list { max-height: 62vh; border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.12); }
.mode-section { display: flex; align-items: center; justify-content: space-between; height: 82rpx; padding: 0 36rpx; color: var(--th-tx-strong); font-size: 29rpx; font-weight: 900; }
.mode-option { display: flex; align-items: center; justify-content: space-between; gap: 20rpx; min-height: 94rpx; padding: 14rpx 36rpx; background: rgba(var(--th-ink-rgb), 0.03); border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12); box-sizing: border-box; }
.mode-text { display: flex; flex-direction: column; gap: 6rpx; min-width: 0; }
.mode-title { color: var(--th-tx-soft-2); font-size: 27rpx; font-weight: 600; }
.mode-desc { color: var(--th-tx); font-size: 25rpx; font-weight: 600; line-height: 1.4; }
	.mode-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10rpx; }
	.mode-reco-tag { display: inline-flex; align-items: center; gap: 6rpx; height: 38rpx; padding: 0 16rpx 0 11rpx; border-radius: 999rpx; background: linear-gradient(135deg, var(--th-accent), var(--th-accent-2)); box-shadow: 0 3rpx 10rpx rgba(var(--th-accent-rgb), 0.32); }
	.mode-reco-icon { flex-shrink: 0; }
	.mode-reco-text { color: #fff; font-size: 23rpx; font-weight: 950; letter-spacing: 0.04em; line-height: 1; }
.mode-radio { flex: 0 0 38rpx; display: flex; align-items: center; justify-content: center; width: 38rpx; height: 38rpx; padding: 0; border: 5rpx solid #11c657; border-radius: 50%; box-sizing: border-box; line-height: 0; overflow: hidden; }
.mode-radio.active { background: var(--th-accent); }
@keyframes sheetMaskOut {
	from { opacity: 1; }
	to { opacity: 0; }
}
@keyframes sheetDown {
	from { transform: translate3d(0, 0, 0); }
	to { transform: translate3d(0, 100%, 0); }
}
.sheet-handle { width: 72rpx; height: 7rpx;
  margin: 18rpx auto 26rpx; border-radius: 8rpx; background: rgba(var(--th-tx-rgb), 0.25); }
.info-sheet-head { display: flex; align-items: center; justify-content: space-between; font-size: 29rpx; font-weight: 800; }
.info-sheet-text { display: block; margin-top: 22rpx; color: rgba(var(--th-tx-rgb), 0.82); font-size: 23rpx; line-height: 1.65; }

.position-help-sheet { width: 100%; max-height: 88vh; display: flex; flex-direction: column; box-sizing: border-box; padding: 12px calc(28rpx + 12px) calc(env(safe-area-inset-bottom) + 28rpx + 12px); overflow: visible; border: 1px solid rgba(207, 163, 70, 0.22); border-bottom: 0; border-top-left-radius: 20px; border-top-right-radius: 20px; background-color: #121215; background-image: #121215; box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 -8px 40px rgba(0, 0, 0, 0.5); animation: sheetUp 220ms ease both; }
.position-help-sheet .sheet-handle { margin: 20rpx auto 0; flex-shrink: 0; }
.position-help-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 20rpx; padding: 22rpx 0 18rpx; flex-shrink: 0; }
.position-help-title, .position-help-desc { display: block; }
.position-help-title { color: var(--th-tx-strong); font-size: 32rpx; font-weight: 950; line-height: 1.2; }
.position-help-desc { margin-top: 6rpx; color: rgba(var(--th-tx-rgb), 0.68); font-size: 22rpx; font-weight: 650; line-height: 1.35; }
.position-help-close { display: flex; align-items: center; justify-content: center; width: 58rpx; height: 58rpx; border-radius: 50%; background: rgba(var(--th-ink-rgb), 0.08); border: 1rpx solid rgba(var(--th-ink-rgb), 0.1); flex-shrink: 0; }
.position-help-tip { display: flex; align-items: center; gap: 16rpx; margin: 0 0 16rpx; padding: 18rpx 20rpx; border-radius: 16rpx; background: linear-gradient(90deg, rgba(207, 163, 70, 0.07), rgba(255, 255, 255, 0.02)); border: 1rpx solid rgba(var(--th-accent-rgb), 0.26); box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.04); flex-shrink: 0; }
.position-help-tip-icon { display: flex; align-items: center; justify-content: center; width: 42rpx; height: 42rpx; border-radius: 50%; flex-shrink: 0; }
.position-help-tip-emoji { font-size: 35rpx; line-height: 1; }
.position-help-tip-copy { display: flex; flex-direction: column; gap: 2rpx; min-width: 0; }
.position-help-tip-title { color: var(--th-accent); font-size: 22rpx; font-weight: 850; line-height: 1.25; }
.position-help-tip-text { color: rgba(var(--th-tx-rgb), 0.84); font-size: 22rpx; font-weight: 650; line-height: 1.35; }
.position-help-scroll { min-height: 0; flex: 1; }
.position-help-list { display: flex; flex-direction: column; gap: 12rpx; }
.position-help-item { display: flex; align-items: center; gap: 16rpx; padding: 18rpx; border-radius: 18rpx; background: rgba(var(--th-ink-rgb), 0.045); border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); }
.position-help-code { display: flex; align-items: center; justify-content: center; width: 74rpx; height: 58rpx; border-radius: 14rpx; background: rgba(var(--th-accent-rgb), 0.12); border: 1rpx solid rgba(var(--th-accent-rgb), 0.42); flex-shrink: 0; }
.position-help-code-text { color: var(--th-accent-10); font-size: 25rpx; font-weight: 950; line-height: 1; }
.position-help-copy { display: flex; flex-direction: column; gap: 4rpx; min-width: 0; }
.position-help-name { color: rgba(var(--th-tx-rgb), 0.92); font-size: 25rpx; font-weight: 900; line-height: 1.25; }
.position-help-text { color: rgba(var(--th-tx-rgb), 0.62); font-size: 21rpx; font-weight: 650; line-height: 1.3; }
.position-help-eg { display: flex; gap: 6rpx; margin-top: 10rpx; }
.position-help-eg-digit { display: flex; align-items: center; justify-content: center; width: 40rpx; height: 44rpx; border-radius: 8rpx; background: rgba(var(--th-ink-rgb), 0.04); border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); color: rgba(var(--th-tx-rgb), 0.4); font-size: 26rpx; font-weight: 800; }
.position-help-eg-digit.hi { background: rgba(var(--th-accent-rgb), 0.16); border-color: rgba(var(--th-accent-rgb), 0.55); color: var(--th-accent); }

.mp-info-sheet { position: relative; box-sizing: border-box; width: 100%; height: 86vh; display: flex; flex-direction: column; overflow: visible; padding: 12px; border: 1px solid rgba(207, 163, 70, 0.22); border-bottom: 0; border-top-left-radius: 20px; border-top-right-radius: 20px; background-color: #121215; background-image: #121215; box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 -8px 40px rgba(0, 0, 0, 0.5); animation: sheetUp 220ms ease both; }
.mp-info-handle { margin: 20rpx auto 0; flex-shrink: 0; }
.mp-info-close { position: absolute; top: 20rpx; right: 24rpx; padding: 8rpx; z-index: 2; }
.mp-info-header { display: flex; flex-direction: column; align-items: center; gap: 18rpx; padding: 24rpx 32rpx 20rpx; flex-shrink: 0; }
.mp-info-hero { width: 220rpx; height: 72rpx; }
.mp-info-hero-title { color: rgba(var(--th-tx-rgb), 0.92); font-size: 30rpx; font-weight: 900; text-align: center; line-height: 1.3; }
.mp-info-hr { height: 1rpx; background: rgba(var(--th-ink-rgb), 0.07); flex-shrink: 0; }
.mp-info-scroll { flex: 1; height: 0; }
.mp-info-content { padding: 0 28rpx; }
.mp-info-box { padding: 28rpx 0 4rpx; }
.mp-info-box-title { display: block; color: var(--th-accent); font-size: 26rpx; font-weight: 800; margin-bottom: 14rpx; line-height: 1.3; }
.mp-info-box-desc { display: block; color: rgba(var(--th-tx-rgb), 0.75); font-size: 25rpx; line-height: 1.8; white-space: pre-line; border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); border-radius: 20rpx; padding: 28rpx; }
.mp-table { margin-top: 6rpx; border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); border-radius: 12rpx; overflow: hidden; }
.mp-tr { display: flex; align-items: center; }
.mp-thead { background: rgba(var(--th-accent-rgb), 0.1); }
.mp-tr-alt { background: rgba(var(--th-ink-rgb), 0.03); }
.mp-td { padding: 16rpx 10rpx; font-size: 22rpx; line-height: 1.4; color: rgba(var(--th-tx-rgb), 0.75); }
.mp-thead .mp-td { color: var(--th-accent); font-weight: 700; font-size: 21rpx; }
.mp-td-mode { flex: 2; padding-left: 18rpx; }
.mp-td-num { flex: 1.5; text-align: right; padding-right: 14rpx; }
.mp-table-legend { display: block; margin-top: 14rpx; margin-bottom: 8rpx; color: rgba(var(--th-tx-rgb), 0.6); font-size: 21rpx; line-height: 1.6; }
.mp-info-footer { display: block; padding: 24rpx 0 8rpx; color: rgba(var(--th-tx-rgb), 0.58); font-size: 21rpx; line-height: 1.7; }

.quick-select-sheet { width: 100%; max-height: 82vh; padding-bottom: calc(env(safe-area-inset-bottom) + 18rpx); border-radius: 24rpx 24rpx 0 0; background: linear-gradient(180deg, #1B1B1E, #121215); border: 1px solid rgba(var(--th-steel-rgb), 0.16); border-bottom: none; box-shadow: 0 28rpx 70rpx rgba(var(--th-shadow-rgb), 0.48); overflow: hidden; box-sizing: border-box; animation: sheetUp 220ms ease both; }
.quick-select-head { display: flex; align-items: center; justify-content: space-between; padding: 18rpx 24rpx; border-bottom: 1px solid rgba(var(--th-ink-rgb), 0.07); }
.quick-select-title { color: rgba(var(--th-tx-rgb), 0.92); font-size: 27rpx; font-weight: 900; }
.quick-select-close { width: 44rpx; height: 44rpx; display: flex; align-items: center; justify-content: center; }
.quick-select-list { padding: 6rpx 24rpx 16rpx; }
.quick-select-item { min-height: 90rpx; padding: 10rpx 0; display: flex; align-items: center; gap: 16rpx; border-bottom: 1px solid rgba(var(--th-ink-rgb), 0.07); box-sizing: border-box; }
.quick-select-item:last-child { border-bottom: none; }
.quick-select-item-icon { flex: 0 0 62rpx; width: 62rpx; height: 62rpx; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: rgba(var(--th-tx-rgb), 0.12); color: var(--th-tx-strong); font-size: 23rpx; font-weight: 900; }
.quick-select-item-icon.is-small { background: rgba(90,128,176,0.28); }
.quick-select-item-icon.is-even { background: rgba(41,109,176,0.34); }
.quick-select-item-icon.is-odd { background: rgba(105,72,176,0.38); }
.quick-select-item-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.quick-select-item-title { color: rgba(var(--th-tx-rgb), 0.94); font-size: 24rpx; font-weight: 900; }
.quick-select-item-desc { margin-top: 3rpx; color: rgba(var(--th-tx-rgb), 0.75); font-size: 19rpx; line-height: 1.25; }
.quick-select-radio { flex: 0 0 32rpx; width: 32rpx; height: 32rpx; display: flex; align-items: center; justify-content: center; border: 2px solid rgba(var(--th-tx-rgb), 0.58); border-radius: 50%; box-sizing: border-box; }
.quick-select-radio.active { border-color: var(--th-accent); }
.quick-select-radio-dot { width: 14rpx; height: 14rpx; border-radius: 50%; background: var(--th-accent); }

@media (max-width: 370px) {
	.digit-cell { height: 54rpx; }
}

/* ══════════════════════════════════════════════════════════════════════
   玩法页皮肤层（按 tris-bet.html 参考稿）
   参考稿把「暖香槟 + 径向渐变卡」换成了冷黑 + 哑光金：
     · 页底 #09090B，卡面 #121215 平色，无投影
     · 描边两级：白 12%（按钮/号码球）/ 白 6%（卡与分隔）
     · 金色只有 #CFA346 一种，选中态＝实心金 + #111 字
     · 文字：#F2F2F7 主 / #8E8E93 次 / #636366 最弱
   放在样式块最后：同特异性下后写覆盖先写；theme.css 里带 !important 的
   规则用 html .manual-page 前缀抬特异性压回去。
   ══════════════════════════════════════════════════════════════════════ */
.manual-page {
	--th-accent: #CFA346;
	--th-accent-rgb: 207, 163, 70;
	--th-accent-13: #CFA346;
	--th-accent-14: #F2F2F7;
	--th-gold: #CFA346;
	--th-gold-rgb: 207, 163, 70;
	--th-gold-deep: #B5892E;
	--th-tx: #8E8E93;
	--th-tx-strong: #F2F2F7;
	--bet-card-grad: #121215;
	--bet-line: rgba(255, 255, 255, 0.06);
	--bet-line-strong: rgba(255, 255, 255, 0.12);
	--bet-soft: rgba(255, 255, 255, 0.04);
	--bet-tx: #F2F2F7;
	--bet-body: #8E8E93;
	--bet-sub: #8E8E93;
	--bet-dim: #636366;
	--bet-gold: #CFA346;
	--bet-gold-deep: #B5892E;
	--bet-on-gold: #111111;
	--bet-ico: #CFA346;
	/* 高级玩法网格沿用 --th-tx-7 / --th-accent-9 等旧令牌（全局值是白字/品牌绿），
	   在页面级统一改成参考稿的浅灰字与深色「金底上的字」 */
	--th-tx-7: #E5E5EA;
	--th-tx-5: #E5E5EA;
	--th-accent-9: #111111;
	--th-accent-2: #B5892E;
	--th-on-accent: #111111;
	--th-icon-primary: #09090B;
	--th-chrome: #09090B;
	--th-chrome-deep: #121215;
	/* 参考稿专用令牌 */
	--rb-ctl: #09090B;
	--rb-panel: #121215;
	--rb-gold: #CFA346;
	--rb-gold-soft: rgba(207, 163, 70, 0.12);
	--rb-gold-line: rgba(207, 163, 70, 0.35);
	--rb-ball-line: rgba(255, 255, 255, 0.14);
	--rb-ball-tx: #E5E5EA;
	--rb-cta: linear-gradient(135deg, #DFB654 0%, #B5892E 100%);
}

/* ── 场次条：未选=页底黑 + 12% 白描边；选中=12% 金底 + 金描边 + 金字 ── */
html .manual-page .section-title {
	color: var(--bet-tx);
	font-size: 12px;
	font-weight: 600;
	letter-spacing: 0.2px;
}

html .manual-page .section-title-line .line {
	height: 1px;
	background: var(--bet-line);
}

html .manual-page .session-tab {
	border: 1px solid var(--bet-line-strong);
	border-radius: 12px;
	background: var(--rb-ctl);
	box-shadow: none;
}

html .manual-page .session-tab .tab-date,
html .manual-page .session-tab .tab-name {
	color: var(--bet-sub);
	font-weight: 600;
}

html .manual-page .session-tab .tab-time {
	color: var(--bet-tx);
	font-weight: 700;
}

html .manual-page .session-tab .tab-sub {
	color: var(--bet-dim);
	font-weight: 600;
}

html .manual-page .session-tab.active {
	border-color: var(--rb-gold);
	background: var(--rb-gold-soft);
	box-shadow: none;
}

html .manual-page .session-tab.active .tab-date,
html .manual-page .session-tab.active .tab-time,
html .manual-page .session-tab.active .tab-name,
html .manual-page .session-tab.active .tab-sub {
	color: var(--bet-gold);
}

html .manual-page .session-tab.closed {
	background: var(--rb-ctl);
	border-color: var(--bet-line);
	opacity: 0.45;
}

/* ── 官方开奖条 ── */
html .manual-page .official-results-bar {
	margin: 0 0 12px;
	padding: 12px 14px;
	border: 1px solid var(--bet-line);
	border-radius: 16px;
	background-color: var(--rb-panel);
	background-image: none;
	box-shadow: none;
}

html .manual-page .official-results-text {
	color: var(--bet-tx);
	font-size: 13px;
	font-weight: 700;
}

html .manual-page .official-results-go {
	height: 28px;
	padding: 0 10px 0 12px;
	border: 1px solid var(--bet-line-strong);
	border-radius: 16px;
	background: var(--rb-ctl);
}

html .manual-page .official-results-go text,
html .manual-page .official-results-go span {
	color: var(--bet-tx);
	font-size: 11.5px;
	font-weight: 500;
}

/* ── 玩法胶囊：未选=暗底次级字，选中=哑光金实心 + #111 字 ── */
html .manual-page .mode-chip {
	height: 32px;
	padding: 0 14px;
	border: 1px solid var(--bet-line-strong);
	border-radius: 18px;
	background: var(--rb-ctl);
}

html .manual-page .mode-chip-label {
	color: var(--bet-sub);
	font-size: 12.5px;
	font-weight: 600;
}

html .manual-page .mode-chip.active {
	border-color: var(--rb-gold);
	background: var(--rb-gold);
}

html .manual-page .mode-chip.active .mode-chip-label {
	color: var(--bet-on-gold);
	font-weight: 700;
}

/* ── 玩法文字块（SUPER 2…SUMA）：等宽卡片 ──
   ⚠️ 选择器必须带 `html .manual-page`：scoped 会给两边都补 [data-v]，
   光是 `.mode-chip.is-tile`（0,3,0）压不过上面的 `html .manual-page .mode-chip`（0,3,1）。 */
html .manual-page .mode-chip.is-tile {
	box-sizing: border-box;
	/* 兜底宽度（非网格场景）：3 列 */
	width: calc((100% - 56rpx) / 3);
	height: 40px;
	padding: 0 4px;
	border: 1px solid var(--bet-line-strong);
	border-radius: 12px;
	background: var(--rb-ctl);
	overflow: hidden;
}

html .manual-page .mode-chip.is-tile .mode-chip-label {
	overflow: hidden;
	color: var(--bet-sub);
	font-size: 12px;
	font-weight: 600;
	letter-spacing: 0.2px;
	line-height: 1.1;
	white-space: nowrap;
	text-overflow: ellipsis;
}

html .manual-page .mode-chip.is-tile.active {
	border-color: var(--rb-gold);
	background: var(--rb-gold);
	box-shadow: none;
}

html .manual-page .mode-chip.is-tile.active .mode-chip-label {
	color: var(--bet-on-gold);
	font-weight: 700;
}

/* ── 玩法文字块的一排横向滑动 ──
   10 个玩法排成一条可左右滑动的轨道：宿主 .mode-hscroll 当滚动容器
   （onDocHScrollDown / 滚轮 / resolveHScrollEl 都是按 .mode-hscroll 识别的，不能换节点），
   行本身撑到内容宽度，块宽由文字决定，短词给最小宽度兜底。 */
html .manual-page .mode-hscroll {
	overflow-x: auto;
	overflow-y: hidden;
	-webkit-overflow-scrolling: touch;
	scrollbar-width: none;
}

html .manual-page .mode-hscroll::-webkit-scrollbar {
	width: 0;
	height: 0;
}

html .manual-page .mode-hscroll-row.is-tile-row {
	display: flex;
	flex-wrap: nowrap;
	align-items: center;
	justify-content: flex-start;
	gap: 8px;
	width: max-content;
	min-width: 100%;
	box-sizing: border-box;
}

html .manual-page .mode-hscroll-row.is-tile-row .mode-chip.is-tile {
	flex: 0 0 auto;
	width: auto;
	min-width: 72px;
	padding: 0 16px;
}

html .manual-page .mode-hscroll-row.is-tile-row .mode-chip.is-tile .mode-chip-label {
	font-size: 11.5px;
	letter-spacing: 0;
}

/* ── 玩法说明卡 ── */
html .manual-page .mode-info-card {
	margin: 10px 0 0;
	padding: 12px 14px;
	border: 1px solid var(--bet-line);
	border-radius: 16px;
	background: var(--rb-panel);
}

html .manual-page .mode-info-title {
	color: var(--bet-tx);
	font-size: 13.5px;
	font-weight: 700;
}

html .manual-page .mode-info-description {
	color: var(--bet-sub);
	font-size: 11.5px;
	line-height: 1.55;
}

html .manual-page .mode-info-rate {
	padding: 3px 8px;
	border: 1px solid var(--rb-gold-line);
	border-radius: 8px;
	background: var(--rb-gold-soft);
	color: var(--bet-gold);
	font-size: 11px;
	font-weight: 700;
}

/* ── 位置 / 号码格 / 键盘：暗底控件 + #E5E5EA 字，选中走哑光金实心 ── */
html .manual-page .position-cell {
	height: 32px;
	border: 1px solid var(--bet-line-strong);
	border-radius: 16px;
	background: var(--rb-ctl);
}

html .manual-page .position-cell text,
html .manual-page .position-cell span {
	color: var(--bet-tx);
	font-size: 12.5px;
	font-weight: 700;
}

html .manual-page .position-cell.active {
	border-color: var(--rb-gold);
	background: var(--rb-gold);
}

html .manual-page .position-cell.active text,
html .manual-page .position-cell.active span {
	color: var(--bet-on-gold);
}

html .manual-page .number-slot {
	height: 46px;
	border: 1px solid var(--bet-line-strong);
	border-radius: 12px;
	background: var(--rb-ctl);
	box-shadow: none;
}

html .manual-page .number-slot text,
html .manual-page .number-slot span {
	color: var(--rb-ball-tx);
	font-size: 21px;
	font-weight: 700;
}

html .manual-page .number-slot.active {
	border-color: var(--rb-gold);
	background: var(--rb-gold-soft);
	box-shadow: none;
}

html .manual-page .number-slot.filled {
	border-color: var(--rb-gold-line);
	background: var(--rb-gold-soft);
}

html .manual-page .number-pad {
	gap: 8px;
}

html .manual-page .number-pad-row {
	gap: 8px;
}

html .manual-page .number-pad-key {
	height: 44px;
	border: 1px solid var(--rb-ball-line);
	border-radius: 10px;
	background: var(--rb-ctl);
	box-shadow: none;
}

html .manual-page .number-pad-key text,
html .manual-page .number-pad-key span {
	color: var(--rb-ball-tx);
	font-size: 19px;
	font-weight: 600;
}

html .manual-page .number-pad-key:active {
	border-color: var(--rb-gold);
	background: var(--rb-gold-soft);
}

html .manual-page .number-pad-key.active {
	border-color: var(--rb-gold);
	background: var(--rb-gold);
}

html .manual-page .number-pad-key.active text,
html .manual-page .number-pad-key.active span {
	color: var(--bet-on-gold);
	font-weight: 800;
}

/* ── 00-99 号码球：31px 圆形格，10 列 ── */
html .manual-page .pair-cell {
	border: 1px solid var(--rb-ball-line);
	border-radius: 50%;
	background: var(--rb-ctl);
	color: var(--rb-ball-tx);
	font-size: 12px;
	font-weight: 600;
}

html .manual-page .pair-cell text,
html .manual-page .pair-cell span,
html .manual-page .pair-cell :deep(uni-text) {
	color: var(--rb-ball-tx);
	font-size: 12px;
	font-weight: 600;
}

html .manual-page .pair-cell.active {
	border-color: var(--rb-gold);
	background: var(--rb-gold);
	color: var(--bet-on-gold);
}

html .manual-page .pair-cell.active text,
html .manual-page .pair-cell.active span,
html .manual-page .pair-cell.active :deep(uni-text) {
	color: var(--bet-on-gold);
	font-weight: 800;
}

/* 一位数玩法的放大格（前一/后一）：保持圆形，字号略大 */
html .manual-page .pair-cell--single {
	border-radius: 50%;
	font-size: 18px;
	font-weight: 700;
}

html .manual-page .pair-grid-foot {
	color: var(--bet-sub);
	font-size: 11.5px;
	font-weight: 500;
}

/* 「已选 N 个」里的数字走金色，同参考稿 .selected-summary */
html .manual-page .pair-grid-foot span {
	color: var(--bet-sub);
}

/* ── 快捷筛选（Todo / Altos / Bajos…）：小胶囊 ── */
html .manual-page .adv-quick-row {
	gap: 8px;
}

html .manual-page .adv-quick-btn {
	height: 30px;
	border: 1px solid var(--bet-line-strong);
	border-radius: 12px;
	background: var(--rb-ctl);
}

html .manual-page .adv-quick-btn text,
html .manual-page .adv-quick-btn span {
	color: var(--bet-sub);
	font-size: 11.5px;
	font-weight: 500;
}

/* ── 工具行文字按钮（Limpiar / Automático） ── */
html .manual-page .clear-number-btn,
html .manual-page .random-fill-btn {
	color: var(--bet-sub);
	font-size: 12px;
	font-weight: 500;
}

/* ── 快捷/传统切换分段器 ── */
html .manual-page .pair-tab-group {
	border: 1px solid var(--bet-line-strong);
	border-radius: 16px;
	overflow: hidden;
}

html .manual-page .pair-tab {
	padding: 5px 14px;
	color: var(--bet-sub);
	font-size: 12px;
	font-weight: 600;
}

html .manual-page .pair-tab.active {
	background: var(--rb-gold);
	color: var(--bet-on-gold);
}

/* ── 金额卡内部 ── */
html .manual-page .amount-control {
	border-bottom: 1px solid var(--bet-line);
}

html .manual-page .amount-label,
html .manual-page .mp-label-wrap {
	color: var(--bet-sub);
	font-size: 12px;
	font-weight: 500;
}

html .manual-page .stepper-btn {
	background: var(--rb-ctl);
	border: 1px solid var(--bet-line-strong);
}

html .manual-page .stepper-btn text,
html .manual-page .stepper-btn span {
	color: var(--bet-tx);
	font-size: 15px;
	font-weight: 600;
}

html .manual-page .stepper-btn.disabled {
	background: var(--rb-ctl);
}

html .manual-page .stepper-btn.disabled text,
html .manual-page .stepper-btn.disabled span {
	color: var(--bet-dim);
}

html .manual-page .stepper-value {
	color: var(--bet-tx);
	font-size: 16px;
	font-weight: 700;
}

html .manual-page .prize-column text,
html .manual-page .prize-column span {
	color: var(--bet-sub);
	font-size: 11px;
	font-weight: 500;
}

html .manual-page .prize-column strong {
	margin-top: 3px;
	color: var(--bet-tx);
	font-size: 13.5px;
	font-weight: 700;
}

html .manual-page .prize-column.prize-total strong {
	color: var(--bet-gold);
}

html .manual-page .math-sign {
	color: var(--bet-dim);
	font-size: 12px;
}

/* 奖金预览：三列窄卡片，符号不挤压文字 */
html .manual-page .prize-preview {
	grid-template-columns: 1fr 14px 1fr 14px 1fr;
	align-items: stretch;
	margin: 2px 0 6px;
	padding: 10px 8px;
	border-radius: 12px;
	background: rgba(255, 255, 255, 0.03);
}

html .manual-page .prize-column {
	display: flex;
	flex-direction: column;
	justify-content: center;
}

/* ── 底部投注栏：深底 + 顶部细线 + 金色 CTA ── */
html .manual-page .bottom-bar {
	padding: 10px 16px calc(env(safe-area-inset-bottom) + 10px) !important;
	background: rgba(14, 14, 17, 0.94) !important;
	border-top: 1px solid var(--bet-line-strong) !important;
	-webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
	backdrop-filter: blur(18px) saturate(1.15) !important;
}

html .manual-page .bottom-bar .play-btn {
	flex: 0 0 116px !important;
	border: 0 !important;
	border-radius: 22px !important;
	background: var(--rb-cta) !important;
	color: var(--bet-on-gold) !important;
	font-size: 14.5px !important;
	font-weight: 700 !important;
	box-shadow: none !important;
}

html .manual-page .bottom-bar .play-btn.disabled {
	border: 1px solid var(--bet-line) !important;
	background: rgba(255, 255, 255, 0.04) !important;
	color: var(--bet-dim) !important;
	box-shadow: none !important;
}

html .manual-page .bottom-label {
	color: var(--bet-sub);
	font-size: 11px;
	font-weight: 500;
}

html .manual-page .bottom-num {
	color: var(--bet-tx);
	font-size: 14px;
	font-weight: 700;
}

html .manual-page .bottom-num.is-amount {
	color: var(--bet-gold);
}

html .manual-page .bottom-stat-sep {
	width: 1px;
	background: var(--bet-line);
}

/* 页头 60px 后，滚动内容让位 */
html .manual-page .manual-content {
	padding-top: calc(env(safe-area-inset-top) + 70px) !important;
}

html .manual-page .bottom-stats {
	padding: 0 !important;
	border: 0 !important;
	border-radius: 0 !important;
	background: transparent !important;
}

/* 底部弹层（玩法抽屉 / 位置说明 / MP 说明）：平卡 + 细边。
   theme.css 里这几条是双类名 + !important 的金框皮肤，这里同样抬特异性压回去 */
html .manual-page .mode-sheet.mode-sheet,
html .manual-page .position-help-sheet.position-help-sheet,
html .manual-page .mp-info-sheet.mp-info-sheet {
	border-style: solid !important;
	border-width: 1px !important;
	border-color: var(--bet-line) !important;
	border-bottom: 0 !important;
	border-image: none !important;
	border-radius: 20px 20px 0 0 !important;
	background-color: var(--rb-panel) !important;
	background-image: none !important;
	background-clip: border-box !important;
	box-shadow: none !important;
}

html .manual-page .sheet-title,
html .manual-page .mode-sheet-title {
	color: var(--bet-tx);
	font-weight: 700;
}

/* 金色「MULTIPLICADOR」位图与参考稿的纯文字语言冲突：行内换成文字徽标 MP，
   说明页大图直接下线（下面本来就有文字标题） */
html .manual-page .mp-logo,
html .manual-page .mp-info-hero {
	display: none !important;
}

/* 工具行（Limpiar / Automático）的图标跟文字同级，别单独发金 */
html .manual-page .panel-tools .uni-icons {
	color: var(--bet-sub) !important;
}

/* 全选方框 / 和值格 / 高级格子：暗底 + 12% 白描边，选中走哑光金实心 */
html .manual-page .adv-check {
	border: 1px solid var(--bet-line-strong);
	border-radius: 5px;
	background: var(--rb-ctl);
}

html .manual-page .adv-check.checked {
	border-color: var(--rb-gold);
	background: var(--rb-gold);
}

html .manual-page .adv-select-all text,
html .manual-page .adv-select-all span {
	color: var(--bet-sub);
	font-size: 12px;
	font-weight: 500;
}

html .manual-page .adv-num-cell,
html .manual-page .adv-chip,
html .manual-page .adv-tier {
	border-radius: 12px;
}

html .manual-page .adv-num-cell-num,
html .manual-page .adv-chip-key,
html .manual-page .adv-tier-n {
	color: var(--rb-ball-tx);
	font-weight: 700;
}

html .manual-page .adv-num-cell-prize,
html .manual-page .adv-chip-prize,
html .manual-page .adv-tier-rate {
	color: var(--bet-sub);
	font-weight: 600;
}

html .manual-page .adv-chip-hint {
	color: var(--bet-sub);
}

/* 定位胆的列头：未选暗底，选中实心金 + 深字（原来是 12% 金底 + 金字） */
html .manual-page .dan-col-label {
	border: 1px solid var(--bet-line-strong);
	background: var(--rb-ctl);
}

html .manual-page .dan-col-label text,
html .manual-page .dan-col-label span {
	color: var(--bet-tx);
}

html .manual-page .dan-col-label.active {
	border-color: var(--rb-gold);
	background: var(--rb-gold);
}

html .manual-page .dan-col-label.active text,
html .manual-page .dan-col-label.active span {
	color: var(--bet-on-gold);
}

html .manual-page .mp-tag {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	height: 17px;
	padding: 0 6px;
	border: 1px solid var(--rb-gold-line);
	border-radius: 6px;
	background: var(--rb-gold-soft);
	color: var(--bet-gold);
	font-size: 10px;
	font-weight: 700;
	letter-spacing: 0.4px;
	line-height: 1;
}

/* 玩法文字块：10 个玩法已不再用金色位图，尺寸与选中态由上面的 .mode-chip.is-tile 统一 */
</style>
