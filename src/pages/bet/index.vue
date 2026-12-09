<template>
	<view class="bet-page">
		<view class="page-bg"></view>

		<!-- Fixed header -->
		<view class="page-header">
			<view class="header-row">
				<button class="back-btn" @tap="goBack">
					<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
				</button>
				<view class="game-title-block">
					<view class="game-title-row">
						<text :class="['game-name', { 'game-name--countdown': headerCountdownVisible, 'game-name--urgent': headerCountdownUrgent }]">{{ headerTitle }}</text>
					</view>
					<text :class="['game-schedule', { 'game-schedule--warning': headerCountdownVisible, 'game-schedule--closed': headerClosedVisible }]">{{ headerSubtitle }}</text>
				</view>
				<view class="header-record-btn" @tap="goBetRecords">
					<uni-icons type="calendar" size="15" color="var(--th-accent)"></uni-icons>
					<text class="header-record-text">{{ $t('bet.betRecords') }}</text>
				</view>
			</view>
		</view>

		<!-- Scrollable content -->
		<scroll-view scroll-y class="content-scroll app-tab-transition-surface" :scroll-into-view="slipScrollTarget" :scroll-with-animation="true">

			<!-- Header spacer (pushes content below fixed header) -->
			<view class="header-spacer"></view>

			<!-- Session tabs -->
			<view class="session-bar">
				<scroll-view scroll-x enhanced :show-scrollbar="false" class="session-scroll" :scroll-left="tabScrollLeft" :scroll-with-animation="tabScrollAnimate" @scroll="onTabBarScroll">
					<view class="session-tabs">
						<view
							v-for="s in sessions"
							:key="s.key"
							:id="'stab-' + s.key"
							:class="['session-tab', { active: selectedKeys.indexOf(s.key) !== -1 }]"
							@tap="selectSession(s)"
						>
							<view v-if="selectedKeys.indexOf(s.key) !== -1" class="session-check-corner">
								<uni-icons type="checkmarkempty" size="11" color="#062213"></uni-icons>
							</view>
							<text class="tab-date">{{ s.date }}</text>
							<text class="tab-time">{{ s.time }}</text>
							<text class="tab-name">{{ s.label }}</text>
							<text class="tab-sub">#{{ s.sublabel }}</text>
						</view>
						<view class="session-tab-arrow">
							<uni-icons type="right" size="16" color="rgba(var(--th-tx-rgb), 0.35)"></uni-icons>
						</view>
					</view>
				</scroll-view>
        <view class="session-hint-row">
          <uni-icons type="info" size="16" color="rgba(174, 213, 196, 0.9)"></uni-icons>
          <text class="session-hint-text">{{ $t('bet.sessionSelectHint') }}</text>
        </view>
			</view>

			<view class="page-content">

				<!-- Number selection + Mode list (combined card) -->
				<view class="card number-card">

					<view v-if="hasAdvancedModes" class="mode-top-tabs">
						<view :class="['mode-top-tab', { active: rightPanelTab === 'basic' }]" @tap="switchRightTab('basic')">
							<text class="mode-top-tab-text">{{ $t('bet.tabBasic') }}</text>
						</view>
						<view :class="['mode-top-tab', { active: rightPanelTab === 'advanced' }]" @tap="switchRightTab('advanced')">
							<text class="mode-top-tab-text">{{ $t('bet.tabAdvanced') }}</text>
							<view class="mode-top-hot"><text class="mode-top-hot-text">HOT</text></view>
						</view>
					</view>

					<scroll-view
						scroll-x
						enhanced
						:show-scrollbar="false"
						:scroll-left="modeChoiceScrollLeft"
						:scroll-with-animation="modeChoiceScrollAnimate"
						class="mode-choice-scroll"
						@scroll="onModeChoiceScroll"
					>
						<view :key="rightPanelTabAnimKey" :class="['mode-choice-row', rightPanelTabSlideClass]">
							<view
								v-for="(item, idx) in modeChoiceItems"
								:id="'mode-choice-' + idx"
								:key="item.key"
								:class="['mode-choice-card', { active: activeMode.key === item.mode.key }]"
								@tap="selectModeFromChoice(item.mode, idx)"
							>
								<text class="mode-choice-name">{{ item.label }}</text>
								<text v-if="modeRateText(item.mode)" class="mode-choice-rate">{{ modeRateText(item.mode) }}</text>
							</view>
						</view>
					</scroll-view>
					<view v-if="modeChoiceItems.length > 1" class="mode-choice-dots">
						<view
							v-for="(item, idx) in modeChoiceItems"
							:key="'mode-dot-' + item.key"
							:class="['mode-choice-dot', { active: idx === activeModeChoiceIndex }]"
							@tap="selectModeFromChoice(item.mode, idx)"
						></view>
					</view>

					<view class="bet-body" :class="{ 'bet-body--no-header': isAdvTypeLayout }">
						<view class="bet-left" :class="{ 'bet-left--type-items': isAdvTypeLayout }">

							<template v-if="isAdvTypeLayout">
								<view class="bet-panel-section bet-hint-section">
									<view class="bet-left-header">
										<text class="bet-left-title">{{ $t('bet.modes.' + activeMode.key) }}</text>
										<view class="rules-btn bet-hint-rules-btn" @tap="showRules">
											<uni-icons type="help" size="18" color="rgba(var(--th-tx-rgb), 0.8)"></uni-icons>
											<text class="rules-text">{{ $t('bet.rulesBtn') }}</text>
										</view>
									</view>
									<view v-if="modeBriefText()" class="mode-brief-row">
										<uni-icons type="info" size="13" color="rgba(var(--th-accent-rgb), 0.6)"></uni-icons>
										<text class="mode-brief-text">{{ modeBriefText() }}</text>
									</view>
								</view>
								<view class="bet-panel-section bet-input-section">

							<view v-if="isSumMode" class="sum-wrap">
									<view v-if="needsPositionSelect" class="pos-select">
										<view class="pos-select-head">
											<text class="pos-select-hint">{{ isSumMode ? $t('bet.posSelectSum') : $t('bet.posSelectN', { n: requiredPositionCount }) }}</text>
											<text v-if="isSumMode && sumActiveItem" class="pos-select-badge">{{ $t(sumDigitLabelPrefix + sumActiveItem.configKey) }}</text>
										</view>
										<view class="pos-boxes">
											<view
												v-for="b in positionBoxes"
												:key="b.idx"
												:class="['pos-box', { active: selectedPositions.indexOf(b.idx) !== -1 }]"
												@tap="togglePosition(b.idx)"
											>
												<text class="pos-box-text">{{ b.label }}</text>
											</view>
										</view>
									</view>
									<!-- 全包（下，靠左） -->
									<view class="type-bet-select-all sum-select-all" @tap="toggleSelectAllSum">
										<view :class="['type-bet-select-all-box', { checked: isAllSumSelected }]">
											<uni-icons v-if="isAllSumSelected" type="checkmarkempty" size="13" color="var(--th-accent)"></uni-icons>
										</view>
										<text class="type-bet-select-all-text">{{ $t('bet.selectAllBetItems') }}</text>
										<text v-if="sumActiveItem" class="pos-select-badge sum-select-count">{{ sumSelectedKeys.length }}/{{ sumSelectMax }}</text>
									</view>
									<scroll-view scroll-y :show-scrollbar="false" class="sum-grid-scroll">
										<view v-if="isSumAttrMode" class="type-bet-items-grid">
											<view
												v-for="c in sumChildList"
												:key="c.value"
												:class="['type-bet-item-chip', { active: sumSelectedKeys.indexOf(c.value) !== -1 }]"
												@tap="toggleSumKey(c.value)"
											>
												<view class="type-bet-item-chip-top">
													<text class="type-bet-item-chip-key">{{ $t('bet.betItem.' + c.value) }}</text>
													<text class="type-bet-item-chip-prize">×{{ c.prizeRate }}</text>
												</view>
												<text class="type-bet-item-chip-hint">{{ $t('bet.betItemHint.' + c.value) }}</text>
											</view>
										</view>
										<view v-else-if="isSumMode && !sumActiveItem" class="sum-grid-empty">
											<text class="sum-grid-empty-text">{{ $t('bet.posSelectSum') }}</text>
										</view>
										<view v-else-if="activeMode.configKey === 'SPAN'" class="span-grid">
											<view
												v-for="c in sumChildList"
												:key="c.value"
												:class="['span-cell', { active: sumSelectedKeys.indexOf(c.value) !== -1 }]"
												@tap="toggleSumKey(c.value)"
											>
												<view class="span-cell-badge">
													<text class="span-cell-num">{{ c.num }}</text>
												</view>
												<text class="span-cell-prize">×{{ c.prizeRate }}</text>
											</view>
										</view>
										<view v-else class="sum-grid">
											<view
												v-for="c in sumChildList"
												:key="c.value"
												:class="['sum-cell', { active: sumSelectedKeys.indexOf(c.value) !== -1 }]"
												@tap="toggleSumKey(c.value)"
											>
												<text class="sum-cell-num">{{ c.num }}</text>
												<text class="sum-cell-prize">×{{ c.prizeRate }}</text>
											</view>
										</view>
									</scroll-view>
							</view>

							<view v-else-if="isDragonTiger" class="sum-wrap">
									<!-- 自选：依次点选，第一位为龙、第二位为虎 -->
									<text v-if="dtIsCustom" class="pos-select-hint">{{ $t('bet.dt.customHint') }}</text>
									<view class="pos-boxes dt-pos-boxes">
										<template v-for="c in dtCells">
											<view v-if="c.vs" :key="c.key" class="dt-vs"><text class="dt-vs-text">{{ $t('bet.dt.vs') }}</text></view>
											<view
												v-else
												:key="c.key"
												:class="['pos-box', 'dt-box', c.side ? ('dt-box--' + c.side) : '', { 'dt-box--disabled': c.disabled }]"
												@tap="dtTapPosition(c.idx)"
											>
												<text class="pos-box-text">{{ c.disabled ? 'X' : c.label }}</text>
											</view>
										</template>
									</view>
									<!-- 全包 -->
									<view class="type-bet-select-all sum-select-all" @tap="toggleSelectAllBetItems">
										<view :class="['type-bet-select-all-box', { checked: isAllBetItemsSelected }]">
											<uni-icons v-if="isAllBetItemsSelected" type="checkmarkempty" size="13" color="var(--th-accent)"></uni-icons>
										</view>
										<text class="type-bet-select-all-text">{{ $t('bet.selectAllBetItems') }}</text>
									</view>
									<view class="type-bet-items-grid">
										<view
											v-for="bi in activeMode.betItems"
											:key="bi.configKey"
											:class="['type-bet-item-chip', 'dt-chip--' + bi.configKey.toLowerCase(), { active: selectedBetItemKeys.indexOf(bi.configKey) !== -1 }]"
											@tap="toggleBetItem(bi.configKey)"
										>
											<view class="type-bet-item-chip-top">
												<text class="type-bet-item-chip-key">{{ $t('bet.betItem.' + bi.configKey) }}</text>
												<text class="type-bet-item-chip-prize">×{{ bi.prizeRate }}</text>
											</view>
											<text class="type-bet-item-chip-hint">{{ $t('bet.betItemHint.' + bi.configKey) }}</text>
										</view>
									</view>
								</view>

							<!-- 布局F：定位胆 -->
							<view v-else-if="isPositionDan" class="sum-wrap">
									<view class="pos-select-head">
										<text class="pos-select-hint">{{ $t('bet.danPosHint', { max: danMaxN }) }}</text>
										<text v-if="danActiveBetItem" class="pos-select-badge">{{ danPositions.length }}{{ $t('bet.danCodeUnit') }} ×{{ danActiveBetItem.prizeRate }}</text>
									</view>
									<scroll-view scroll-y :show-scrollbar="false" class="sum-grid-scroll sum-grid-scroll--tall">
										<view class="dan-columns">
											<view v-for="r in danAllColumns" :key="r.idx" class="dan-col">
												<view :class="['dan-col-label', { active: r.active }]" @tap="danTogglePosition(r.idx)">
													<text class="dan-col-label-text">{{ r.label }}</text>
												</view>
												<view
													v-for="d in [0,1,2,3,4,5,6,7,8,9]"
													:key="d"
													:class="['dan-col-key', { active: r.active && r.digits.indexOf(d) !== -1, 'dan-col-key--disabled': !r.active }]"
													@tap="danToggleDigit(r.idx, d)"
												>
													<text class="dan-col-key-text">{{ d }}</text>
												</view>
											</view>
										</view>
									</scroll-view>
								</view>

							<view v-else-if="isNoPositionDan" class="compound-wrap">
									<!-- 妗ｄ綅 tab -->
									<view class="unpos-tiers">
										<view
											v-for="t in unposTiers"
											:key="t.n"
											:class="['unpos-tier', { active: unposN === t.n }]"
											@tap="selectUnposTier(t.n)"
										>
											<text class="unpos-tier-n">{{ t.n }}{{ $t('bet.danCodeUnit') }}</text>
											<text class="unpos-tier-rate">×{{ t.prizeRate }}</text>
										</view>
									</view>
									<!-- 提示 + 注数 -->
									<view class="compound-head">
										<text class="pos-select-hint">{{ $t('bet.unposHint', { n: unposN }) }}</text>
										<text class="pos-select-badge">{{ unposBetCount }} {{ $t('bet.betsUnit') }}</text>
									</view>
									<view class="compound-grid">
										<view
											v-for="d in [0,1,2,3,4,5,6,7,8,9]"
											:key="d"
											:class="['compound-key', { active: unposDigits.indexOf(d) !== -1 }]"
											@tap="toggleUnposDigit(d)"
										>
											<text class="compound-key-text">{{ d }}</text>
										</view>
									</view>
									<view class="quick-row compound-quick-row">
										<view class="quick-btn" @tap="unposQuickFill('all')"><text>{{ $t('bet.quickAll') }}</text></view>
										<view class="quick-btn" @tap="unposQuickFill('big')"><text>{{ $t('bet.quickBig') }}</text></view>
										<view class="quick-btn" @tap="unposQuickFill('small')"><text>{{ $t('bet.quickSmall') }}</text></view>
										<view class="quick-btn" @tap="unposQuickFill('odd')"><text>{{ $t('bet.quickOdd') }}</text></view>
										<view class="quick-btn" @tap="unposQuickFill('even')"><text>{{ $t('bet.quickEven') }}</text></view>
									</view>
								</view>
								<view v-else-if="isDanTuo" class="compound-wrap">
										<view class="dtuo-head">
											<text class="pos-select-hint">{{ $t('bet.dtuoDanHint', { range: dtuoDanRangeText }) }}</text>
											<text class="pos-select-badge">{{ dtuoBetCount }} {{ $t('bet.betsUnit') }}</text>
										</view>

										<!-- 绗竴鎺掞細鑳嗙爜 -->
										<view class="dtuo-row">
											<text class="dtuo-row-label dtuo-row-label--dan">{{ $t('bet.dtuoDanShort') }}</text>
											<view class="dtuo-slots">
												<view
													v-for="i in dtuoMaxDan"
													:key="'dan' + i"
													:class="['dtuo-slot', { filled: dtuoDan[i - 1] != null }]"
													@tap="dtuoDan[i - 1] != null && removeDan(i - 1)"
												>
													<text class="dtuo-slot-text">{{ dtuoDan[i - 1] != null ? dtuoDan[i - 1] : '' }}</text>
												</view>
											</view>
										</view>
										<view class="compound-grid">
											<view
												v-for="d in [0,1,2,3,4,5,6,7,8,9]"
												:key="'dk' + d"
												:class="['compound-key', 'dtuo-dan-key', { active: dtuoDanCountMap[d], 'compound-key--disabled': danKeyDisabled(d) }]"
												@tap="addDan(d)"
											>
												<text class="compound-key-text">{{ d }}</text>
												<text v-if="dtuoDanCountMap[d] > 1" class="dtuo-dan-badge">×{{ dtuoDanCountMap[d] }}</text>
											</view>
										</view>

										<!-- 绗簩鎺掞細鎷栫爜 -->
										<view class="dtuo-row dtuo-row--tuo">
											<text class="dtuo-row-label dtuo-row-label--tuo">{{ $t('bet.dtuoTuoShort') }}</text>
											<text class="pos-select-hint dtuo-tuo-hint">{{ $t('bet.dtuoTuoHint', { n: dtuoTuoNeed }) }}</text>
										</view>
										<view class="compound-grid">
											<view
												v-for="d in [0,1,2,3,4,5,6,7,8,9]"
												:key="'tk' + d"
												:class="['compound-key', { active: dtuoTuo.indexOf(d) !== -1, 'compound-key--disabled': dtuoDanCountMap[d] }]"
												@tap="toggleTuo(d)"
											>
												<text class="compound-key-text">{{ d }}</text>
											</view>
										</view>
									</view>

								<view v-else-if="activeMode.betStyle === 'type' && activeMode.betItems && activeMode.betItems.length" class="type-bet-wrap type-bet-wrap--items">
									<!-- 定位选择（单双大小：先选哪一位） -->
									<view v-if="needsPositionSelect" class="pos-select">
										<text class="pos-select-hint">{{ $t('bet.posSelectMulti') }}</text>
										<view class="pos-boxes">
											<view
												v-for="b in positionBoxes"
												:key="b.idx"
												:class="['pos-box', { active: selectedPositions.indexOf(b.idx) !== -1 }]"
												@tap="togglePosition(b.idx)"
											>
												<text class="pos-box-text">{{ b.label }}</text>
											</view>
										</view>
									</view>
									<view class="type-bet-select-all" @tap="toggleSelectAllBetItems">
										<view :class="['type-bet-select-all-box', { checked: isAllBetItemsSelected }]">
											<uni-icons v-if="isAllBetItemsSelected" type="checkmarkempty" size="13" color="var(--th-accent)"></uni-icons>
										</view>
										<text class="type-bet-select-all-text">{{ $t('bet.selectAllBetItems') }}</text>
									</view>
									<view class="type-bet-items-grid">
										<view
											v-for="bi in sortedBetItems"
											:key="bi.configKey"
											:class="['type-bet-item-chip', { active: selectedBetItemKeys.indexOf(bi.configKey) !== -1 }]"
											@tap="toggleBetItem(bi.configKey)"
										>
											<view class="type-bet-item-chip-top">
												<text class="type-bet-item-chip-key">{{ $t('bet.betItem.' + bi.configKey) }}</text>
												<text class="type-bet-item-chip-prize">×{{ bi.prizeRate }}</text>
											</view>
											<text class="type-bet-item-chip-hint">{{ $t('bet.betItemHint.' + bi.configKey) }}</text>
										</view>
									</view>
								</view>
								<view v-else-if="isCompound" class="compound-wrap">
									<view class="compound-head">
										<text class="pos-select-hint">{{ $t('bet.compoundHint', { min: compoundN, max: compoundMax }) }}</text>
										<text class="pos-select-badge">{{ compoundDigits.length }}/{{ compoundMax }}</text>
									</view>
									<view class="compound-grid">
										<view
											v-for="d in [0,1,2,3,4,5,6,7,8,9]"
											:key="d"
											:class="['compound-key', { active: compoundDigits.indexOf(d) !== -1 }]"
											@tap="toggleCompoundDigit(d)"
										>
											<text class="compound-key-text">{{ d }}</text>
										</view>
									</view>
									<view class="quick-row compound-quick-row">
										<view class="quick-btn" @tap="compoundQuickFill('all')"><text>{{ $t('bet.quickAll') }}</text></view>
										<view class="quick-btn" @tap="compoundQuickFill('big')"><text>{{ $t('bet.quickBig') }}</text></view>
										<view class="quick-btn" @tap="compoundQuickFill('small')"><text>{{ $t('bet.quickSmall') }}</text></view>
										<view class="quick-btn" @tap="compoundQuickFill('odd')"><text>{{ $t('bet.quickOdd') }}</text></view>
										<view class="quick-btn" @tap="compoundQuickFill('even')"><text>{{ $t('bet.quickEven') }}</text></view>
									</view>
								</view>
								</view>
							</template>
							<view v-else :key="pickTabAnimKey" :class="['pick-tab-body', pickTabSlideClass]">
								<view v-if="activeMode.betStyle !== 'type'" class="bet-panel-section bet-hint-section">
									<view class="bet-left-header">
										<text class="bet-left-title">{{ $t('bet.modes.' + activeMode.key) }}</text>
										<view class="rules-btn bet-hint-rules-btn" @tap="showRules">
											<uni-icons type="help" size="18" color="rgba(var(--th-tx-rgb), 0.8)"></uni-icons>
											<text class="rules-text">{{ $t('bet.rulesBtn') }}</text>
										</view>
									</view>

									<view v-if="modeBriefText()" class="mode-brief-row">
										<text class="mode-brief-text">
											<uni-icons type="info" class="mode-brief-icon" size="16" color="rgba(var(--th-accent-rgb), 0.6)"></uni-icons>
											{{ modeBriefText() }}
										</text>
									</view>
								</view>

							<template v-if="activePickTab === 'manual'">

								<!-- 类型投注（无 betItems）：无需选号 -->
								<template v-if="activeMode.betStyle === 'type'">
									<view class="type-bet-wrap">
										<view class="type-bet-icon-row">
											<view class="type-bet-icon-badge">
												<text class="type-bet-icon-text">*</text>
											</view>
										</view>
										<text class="type-bet-name">{{ $t('bet.modes.' + activeMode.key) }}</text>
										<text class="type-bet-desc">{{ $t('bet.typeBetDesc.' + activeMode.key) }}</text>
										<view class="type-bet-hint-row">
											<uni-icons type="info" size="13" color="rgba(var(--th-accent-rgb), 0.55)"></uni-icons>
											<text class="type-bet-hint">{{ $t('bet.typeBetHint') }}</text>
										</view>
									</view>
								</template>

								<!-- 普通选号（betStyle = 'digits' 或默认） -->
								<template v-else>
									<view class="bet-panel-section bet-input-section">
									<view v-if="activeMode.betStyle !== 'type'" class="input-pick-tabs-row">
										<view class="pick-tabs pick-tabs--mode">
											<view :class="['pick-tab', 'active']" @tap="switchPickTab('manual')">
												<uni-icons custom-prefix="iconfont" type="icon-shoudongtongbu" size="17" color="currentColor"></uni-icons>
												<text class="pick-tab-text">{{ $t('bet.tabManual') }}</text>
											</view>
											<view class="pick-tab" @tap="switchPickTab('quick')">
												<uni-icons custom-prefix="iconfont" type="icon-touzi" size="22" color="currentColor"></uni-icons>
												<text class="pick-tab-text">{{ $t('bet.tabQuick') }}</text>
											</view>
										</view>
									</view>
									<!-- fallback: no pos-select clear -->
									<view v-if="!showNumberPositionSelect && activeMode.key !== 'packs' && !showFixedPositionDisplay" class="input-clear-row">
										<view class="clear-btn pos-clear-btn" @tap.stop="clearNumbers">
											<uni-icons type="trash" size="13" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
											<text class="clear-text">{{ $t('bet.clear') }}</text>
										</view>
									</view>
									<!-- digitPattern 规则提示（仅 LOCKS 类玩法显示） -->
									<view v-if="activeMode.digitPattern" class="pattern-hint-row">
										<text class="pattern-hint-desc">{{ digitPatternHintText }}</text>
									</view>

									<view v-if="showNumberPositionSelect" class="pos-select number-pos-select">
										<view class="pos-select-head">
											<view class="pos-select-hint-wrap" @tap.stop="positionHelpVisible = true">
												<uni-icons type="help" size="18" color="rgba(var(--th-tx-rgb), 0.78)"></uni-icons>
												<text class="pos-select-hint">{{ flexiblePositionPlay ? $t('bet.posSelectAtLeast', { n: 1 }) : $t('bet.posSelectN', { n: numberPositionCount }) }}</text>
											</view>
											<view class="clear-btn pos-clear-btn" @tap.stop="clearNumbers">
												<uni-icons type="trash" size="13" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
												<text class="clear-text">{{ $t('bet.clear') }}</text>
											</view>
										</view>
										<view class="pos-boxes">
											<view
												v-for="b in positionBoxes"
												:key="'number-pos-' + b.idx"
												:class="['pos-box', { active: selectedPositions.indexOf(b.idx) !== -1, 'pos-box--locked': numberPositionLocked }]"
												@tap="toggleNumberPosition(b.idx)"
											>
												<text class="pos-box-text">{{ b.label }}</text>
											</view>
										</view>
									</view>

									<!-- PACKS：完整选位区域（只读，全部 5 位锁定） -->
									<view v-else-if="activeMode.key === 'packs'" class="pos-select number-pos-select">
										<view class="pos-select-head">
											<view class="pos-select-hint-wrap" @tap.stop="positionHelpVisible = true">
												<uni-icons type="help" size="18" color="rgba(var(--th-tx-rgb), 0.78)"></uni-icons>
												<text class="pos-select-hint">{{ $t('bet.posSelectN', { n: 5 }) }}</text>
											</view>
											<view class="clear-btn pos-clear-btn" @tap.stop="clearNumbers">
												<uni-icons type="trash" size="13" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
												<text class="clear-text">{{ $t('bet.clear') }}</text>
											</view>
										</view>
										<view class="pos-boxes">
											<view
												v-for="b in positionBoxes"
												:key="'packs-pos-' + b.idx"
												class="pos-box active pos-box--locked"
											>
												<text class="pos-box-text">{{ b.label }}</text>
											</view>
										</view>
									</view>

									<!-- 前后位：固定定位只读展示 -->
									<view v-else-if="showFixedPositionDisplay" class="pos-select number-pos-select">
										<view class="pos-select-head">
											<view class="pos-select-hint-wrap" @tap.stop="positionHelpVisible = true">
												<uni-icons type="help" size="18" color="rgba(var(--th-tx-rgb), 0.78)"></uni-icons>
												<text class="pos-select-hint">{{ $t('bet.posFixedN', { n: numberPositionCount }) }}</text>
											</view>
											<view class="clear-btn pos-clear-btn" @tap.stop="clearNumbers">
												<uni-icons type="trash" size="13" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
												<text class="clear-text">{{ $t('bet.clear') }}</text>
											</view>
										</view>
										<view class="pos-boxes">
											<view
												v-for="b in positionBoxes"
												:key="'fixed-pos-' + b.idx"
												:class="['pos-box', 'pos-box--locked', { active: activeNumberPositions.indexOf(b.idx) !== -1, 'pos-box--off': activeNumberPositions.indexOf(b.idx) === -1 }]"
											>
												<text class="pos-box-text">{{ b.label }}</text>
											</view>
										</view>
									</view>

									<!-- Number slots -->
									<view class="slots-wrap">
										<view
											v-for="i in 5"
											:key="i"
											:class="['num-slot', {
												'is-active':   isNumberPositionEnabled(i - 1) && activeSlotIndex === i - 1,
												'is-filled':   isNumberPositionEnabled(i - 1) && selectedNumbers[i - 1] !== null,
												'is-disabled': !isNumberPositionEnabled(i - 1)
											}]"
											@tap="tapSlot(i)"
										>
											<text class="slot-digit">{{ !isNumberPositionEnabled(i - 1) ? '×' : (selectedNumbers[i - 1] !== null ? selectedNumbers[i - 1] : '') }}</text>
										</view>
									</view>

									<!-- Numpad -->
									<view class="numpad">
										<view class="numpad-row">
											<view
												v-for="n in [0,1,2,3,4]"
												:key="n"
												:class="['numpad-key', { 'numpad-key-dim': validDigitsForSlot && !validDigitsForSlot.has(n) }]"
												@tap="tapNum(n)"
											>
												<text class="key-digit">{{ n }}</text>
											</view>
										</view>
										<view class="numpad-row">
											<view
												v-for="n in [5,6,7,8,9]"
												:key="n"
												:class="['numpad-key', { 'numpad-key-dim': validDigitsForSlot && !validDigitsForSlot.has(n) }]"
												@tap="tapNum(n)"
											>
												<text class="key-digit">{{ n }}</text>
											</view>
										</view>
									</view>

									<!-- Quick fill -->
									<view class="quick-select-entry" @tap="quickSelectVisible = true">
										<view class="quick-select-entry-main">
											<view class="quick-select-entry-copy">
												<text class="quick-select-entry-kicker">{{ $t('bet.quickSelectTrigger') }}</text>
												<view class="quick-select-current-pill">
													<text class="quick-select-current-text">{{ activeQuickSelectOption.title }}</text>
													<uni-icons type="bottom" size="13" style="font-weight: 750;" color="rgba(var(--th-accent-rgb), 0.86)"></uni-icons>
												</view>
											</view>
											<text class="quick-select-entry-desc">{{ $t('bet.quickSelectDesc') }}</text>
										</view>
										<view class="quick-select-generate" @tap.stop="generateQuickSelection">
											<text class="quick-select-generate-text">{{ $t('bet.quickGenerate') }}</text>
										</view>
									</view>
									</view>
								</template>

							</template>

							<template v-else>
								<view class="bet-panel-section bet-input-section">
								<view class="input-pick-tabs-row">
									<view class="pick-tabs pick-tabs--mode">
										<view class="pick-tab" @tap="switchPickTab('manual')">
											<uni-icons custom-prefix="iconfont" type="icon-shoudongtongbu" size="17" color="currentColor"></uni-icons>
											<text class="pick-tab-text">{{ $t('bet.tabManual') }}</text>
										</view>
										<view :class="['pick-tab', 'active']" @tap="switchPickTab('quick')">
											<uni-icons custom-prefix="iconfont" type="icon-touzi" size="22" color="currentColor"></uni-icons>
											<text class="pick-tab-text">{{ $t('bet.tabQuick') }}</text>
										</view>
									</view>
								</view>
								<!-- 注数 stepper -->
								<view class="qp-header-row">
									<text class="qp-count-label">{{ $t('bet.qpCount') }}</text>
									<view class="qp-count-stepper">
										<view :class="['stepper-btn', { 'stepper-btn-disabled': quickPickCount <= 0 }]" @tap="changeQuickPickCount(-1)">
											<text class="stepper-sign">-</text>
										</view>
										<view class="stepper-val qp-stepper-val">
											<input
												class="stepper-input"
												:value="quickPickCountStr"
												type="number"
												@input="onQpCountInput"
												@confirm="onQpCountBlur"
												@blur="onQpCountBlur"
											/>
										</view>
										<view class="stepper-btn" @tap="changeQuickPickCount(1)">
											<text class="stepper-sign">+</text>
										</view>
									</view>
								</view>

								<!-- 列表为空时的提示 -->
								<view v-if="quickPickList.length === 0" class="qp-empty-hint">
									<uni-icons type="info" size="14" color="rgba(var(--th-tx-rgb), 0.25)"></uni-icons>
									<text class="qp-empty-hint-text">{{ $t('bet.qpEmptyHint') }}</text>
								</view>

								<!-- 展开/收起与清空按钮 -->
								<view v-if="quickPickList.length > 0" class="qp-toggle-row">
									<view class="qp-toggle-left" @tap="quickPickExpanded = !quickPickExpanded">
										<uni-icons type="eye" size="14" color="rgba(var(--th-accent-rgb), 0.65)"></uni-icons>
										<text class="qp-toggle-text">{{ quickPickExpanded ? $t('bet.qpHide') : $t('bet.qpShow') }}</text>
										<uni-icons :type="quickPickExpanded ? 'top' : 'bottom'" size="14" color="rgba(var(--th-tx-rgb), 0.56)"></uni-icons>
									</view>
									<view class="clear-btn" @tap.stop="clearQuickPick">
										<uni-icons type="trash" size="13" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
										<text class="clear-text">{{ $t('bet.clear') }}</text>
									</view>
								</view>

								<scroll-view
									v-if="quickPickExpanded && quickPickList.length > 0"
									scroll-y
									class="qp-list"
								>
									<view
										v-for="(combo, idx) in quickPickVisible"
										:key="idx"
										class="qp-item"
									>
										<view class="qp-combo-wrap">
											<text class="qp-combo-text">{{ combo.join('') }}</text>
										</view>
										<view class="qp-refresh-btn" @tap.stop="refreshQuickPickItem(idx)">
											<uni-icons type="refreshempty" size="20" color="rgba(var(--th-accent-rgb), 0.65)"></uni-icons>
										</view>
									</view>
									<!-- 显示更多 -->
									<view v-if="quickPickHasMore" class="qp-more-row" @tap="showMoreQuickPick">
										<text class="qp-more-text">{{ $t('bet.qpMore', { count: 100 }) }}</text>
									</view>
									<view style="height: 8rpx;"></view>
								</scroll-view>
								</view>
							</template>

							</view>
							</view>

						</view>
				</view>

<!--				<view v-if="activeMode.key === 'packs' && activeMode.betStyle !== 'type'" class="card packs-card">-->
<!--					<view class="packs-header" @tap="packsCardExpanded = !packsCardExpanded">-->
<!--						<text class="row-label">{{ $t('bet.packsTitle') }}</text>-->
<!--						<view class="slip-count-chip packs-total-chip">-->
<!--							<text class="slip-count-text">{{ packsTotal }}</text>-->
<!--						</view>-->
<!--						<view class="packs-toggle-icon">-->
<!--							<uni-icons :type="packsCardExpanded ? 'top' : 'bottom'" size="16" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>-->
<!--						</view>-->
<!--					</view>-->
<!--					<view class="packs-mode-row">-->
<!--						<view class="packs-mode-head">-->
<!--							<text class="packs-mode-label">{{ $t('bet.packsBetMode') }}</text>-->
<!--							<view class="packs-mode-tabs">-->
<!--								<view :class="['packs-mode-tab', { active: !packsMergeMode }]" @tap="packsMergeMode = false">-->
<!--									<text class="packs-mode-tab-text">{{ $t('bet.packsSplit') }}</text>-->
<!--								</view>-->
<!--								<view v-if="activeMode.allowBetModeSwitch" :class="['packs-mode-tab', { active: packsMergeMode }]" @tap="packsMergeMode = true">-->
<!--									<text class="packs-mode-tab-text">{{ $t('bet.packsMerge') }}</text>-->
<!--								</view>-->
<!--							</view>-->
<!--						</view>-->
<!--						<text class="packs-mode-desc">{{ packsMergeMode ? $t('bet.packsMergeDesc') : $t('bet.packsSplitDesc') }}</text>-->
<!--					</view>-->

<!--					<view v-if="packsCardExpanded" class="packs-qty-cols">-->
<!--						<view class="packs-qty-col">-->
<!--							<text class="packs-col-title">{{ $t('bet.packsColDirecta') }}</text>-->
<!--							<view-->
<!--								v-for="item in packsQuantityCol1"-->
<!--								:key="item.configKey"-->
<!--								class="packs-qty-row"-->
<!--							>-->
<!--								<text class="packs-qty-label">{{ item.label }}</text>-->
<!--								<view class="packs-qty-stepper">-->
<!--									<view class="stepper-btn" @tap.stop="changePacksQty(item.configKey, -1)">-->
<!--										<text class="stepper-sign">-</text>-->
<!--									</view>-->
<!--									<view class="stepper-val packs-stepper-val">-->
<!--										<text class="stepper-val-text">{{ item.qty }}</text>-->
<!--									</view>-->
<!--									<view class="stepper-btn" @tap.stop="changePacksQty(item.configKey, 1)">-->
<!--										<text class="stepper-sign">+</text>-->
<!--									</view>-->
<!--								</view>-->
<!--							</view>-->
<!--						</view>-->

<!--						&lt;!&ndash; 纵向分隔线 &ndash;&gt;-->
<!--						<view class="packs-col-divider"></view>-->

<!--						&lt;!&ndash; 第二列：其他玩法 &ndash;&gt;-->
<!--						<view class="packs-qty-col">-->
<!--							<text class="packs-col-title">{{ $t('bet.groups.positional') }}</text>-->
<!--							<view-->
<!--								v-for="item in packsQuantityCol2"-->
<!--								:key="item.configKey"-->
<!--								class="packs-qty-row"-->
<!--							>-->
<!--								<text class="packs-qty-label">{{ item.label }}</text>-->
<!--								<view class="packs-qty-stepper">-->
<!--									<view class="stepper-btn" @tap.stop="changePacksQty(item.configKey, -1)">-->
<!--										<text class="stepper-sign">-</text>-->
<!--									</view>-->
<!--									<view class="stepper-val packs-stepper-val">-->
<!--										<text class="stepper-val-text">{{ item.qty }}</text>-->
<!--									</view>-->
<!--									<view class="stepper-btn" @tap.stop="changePacksQty(item.configKey, 1)">-->
<!--										<text class="stepper-sign">+</text>-->
<!--									</view>-->
<!--								</view>-->
<!--							</view>-->
<!--						</view>-->
<!--					</view>-->
<!--				</view>-->

<!--				<view v-if="showPermutationPanel" class="card packs-card">
					<view class="packs-header" @tap="locksCardExpanded = !locksCardExpanded">
						<text class="row-label">{{ $t('bet.locksTitle') }}</text>
						<view class="slip-count-chip packs-total-chip">
							<text class="slip-count-text">{{ betModeSwitchCount || activeMode.betCount || '-' }}</text>
						</view>
						<view class="packs-toggle-icon">
							<uni-icons :type="locksCardExpanded ? 'top' : 'bottom'" size="16" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
						</view>
					</view>

					&lt;!&ndash; 投注方式（常驻） &ndash;&gt;
					<view class="packs-mode-row">
						<view class="packs-mode-head">
							<text class="packs-mode-label">{{ $t('bet.locksBetMode') }}</text>
							<view class="locks-mode-tabs">
								<view :class="['locks-mode-tab', { active: !locksMergeMode }]" @tap.stop="locksMergeMode = false">
									<text class="locks-mode-tab-text">{{ $t('bet.locksSplit') }}</text>
								</view>
								<view v-if="activeMode.allowBetModeSwitch" :class="['locks-mode-tab', { active: locksMergeMode }]" @tap.stop="locksMergeMode = true">
									<text class="locks-mode-tab-text">{{ $t('bet.locksMerge') }}</text>
								</view>
							</view>
						</view>
						<text class="packs-mode-desc">{{ locksMergeMode ? $t('bet.locksMergeDesc') : $t('bet.locksSplitDesc') }}</text>
					</view>

					<view v-if="locksCardExpanded" class="locks-perms-list">
						<view v-if="switchPerms.length === 0" class="locks-perms-empty">
							<text class="locks-perms-empty-text">{{ $t('bet.locksFillFirst') }}</text>
						</view>
						<view v-else class="locks-perms-grid">
							<view
								v-for="(perm, pi) in switchPermsCapped"
								:key="pi"
								class="locks-perm-chip-card"
							>
								<text v-for="(d, di) in perm" :key="di" class="locks-perm-digit-card">{{ d }}</text>
							</view>
							<text v-if="switchPerms.length > switchPermsCapped.length" class="locks-perms-more">{{ $t('bet.locksMore', { n: switchPerms.length }) }}</text>
						</view>
					</view>
				</view>-->

				<!-- 投注金额 & MP -->
<!--				<view class="card amount-card">
					<view class="amount-row">
						&lt;!&ndash; 投注金额 &ndash;&gt;
						<view class="amount-col">
							<text class="amount-col-label">{{ $t('bet.betAmount') }}</text>
							<view class="amount-stepper">
								<view :class="['stepper-btn', { 'stepper-btn-disabled': amountDecDisabled }]" @tap="decreaseAmount">
									<text class="stepper-sign">-</text>
								</view>
								<view class="stepper-val">
									<input
										class="stepper-input"
										:value="unitPriceStr"
										type="digit"
										@input="onAmountInput"
										@confirm="onAmountBlur"
										@blur="onAmountBlur"
									/>
								</view>
								<view :class="['stepper-btn', { 'stepper-btn-disabled': amountIncDisabled }]" @tap="increaseAmount">
									<text class="stepper-sign">+</text>
								</view>
							</view>
						</view>
						&lt;!&ndash; 分隔线 &ndash;&gt;
						<view class="amount-sep"></view>
						&lt;!&ndash; MP 附加投注 &ndash;&gt;
						<view :class="['mp-col', { 'mp-col&#45;&#45;disabled': activeMode.mpStatus === false }]">
							<view class="mp-label-row">
								<image class="mp-label-img" src="/static/game/multiplier-simple.png" mode="aspectFit"></image>
								<view @tap.stop="mpInfoVisible = true">
								<uni-icons type="help" size="22" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
							</view>
							</view>
							<view class="amount-stepper">
								<view :class="['stepper-btn', { 'stepper-btn-disabled': mpDecDisabled || activeMode.mpStatus === false }]" @tap="decreaseMp">
									<text class="stepper-sign">-</text>
								</view>
								<view class="stepper-val" @tap="activeMode.mpStatus === false && onMpNotSupported()">
									<input
										class="stepper-input"
										:value="mpAmountStr"
										:disabled="activeMode.mpStatus === false"
										type="digit"
										@input="onMpInput"
										@confirm="onMpBlur"
										@blur="onMpBlur"
									/>
								</view>
								<view
									:class="['stepper-btn', { 'stepper-btn-disabled': mpIncDisabled && activeMode.mpStatus !== false, 'stepper-btn-dim': activeMode.mpStatus === false }]"
									@tap="onMpIncTap"
								>
									<text class="stepper-sign">+</text>
								</view>
							</view>
						</view>
					</view>
					<view v-if="currentPrizePreview" class="prize-preview-card prize-preview-card&#45;&#45;inside">
						<view class="prize-preview-head">
							<view class="prize-preview-title-wrap">
								<text class="prize-preview-label">{{ $t('bet.maxPrize') }}</text>
								<view class="prize-preview-help">
									<uni-icons type="help" size="17" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
								</view>
							</view>
							<text class="prize-preview-total">${{ currentPrizePreview.total }}</text>
						</view>
						<view class="prize-preview-pills">
							<view class="prize-preview-pill is-base">
								<text class="prize-preview-pill-label">{{ $t('bet.prizeBase') }}</text>
								<text class="prize-preview-pill-amount">${{ currentPrizePreview.basePrize }}</text>
								<text class="prize-preview-pill-rate">x{{ currentPrizePreview.baseRate }}</text>
							</view>
							<view v-if="currentPrizePreview.showMp" class="prize-preview-pill is-mp">
								<text class="prize-preview-pill-label">MP</text>
								<text class="prize-preview-pill-amount">${{ currentPrizePreview.mpPrize }}</text>
								<text class="prize-preview-pill-rate">x{{ currentPrizePreview.mpRate }}</text>
							</view>
						</view>
					</view>
				</view>-->

				<!-- Bet slip -->
				<view id="betslip-anchor" class="card betslip-card">
					<view class="card-row">
						<text class="row-label">{{ $t('bet.slipTitle') }}</text>
						<view class="slip-count-chip">
							<text class="slip-count-text">×{{ betSlip.length }}</text>
						</view>
						<view class="slip-header-actions">
							<view v-if="betSlip.length > 0" class="clear-btn" @tap="clearSlip">
							<text class="clear-text">{{ $t('bet.clear') }}</text>
							</view>
						</view>
					</view>

					<!-- Empty state -->
					<view v-if="betSlip.length === 0" class="slip-empty">
						<view class="slip-empty-icon">
							<uni-icons type="list" size="52" color="rgba(var(--th-accent-rgb), 0.25)"></uni-icons>
						</view>
						<text class="slip-empty-title">{{ $t('bet.slipEmpty') }}</text>
						<text class="slip-empty-desc">{{ $t('bet.slipEmptyDesc') }}</text>
					</view>

					<!-- Slip items -->
					<view v-else class="slip-list">
						<view v-for="bet in reversedBetSlip" :key="bet._id" class="slip-item">

							<view class="slip-main-row">
								<!-- 左侧：号码球 + 奖金 -->
								<view class="slip-left">
									<view v-if="!bet.isTypeBet" class="slip-nums">
										<view v-for="(n, j) in getSlipNumberDisplay(bet)" :key="j" :class="['slip-num-ball', { 'is-placeholder': n === 'x' }]">
											<text class="slip-num-text">{{ n }}</text>
										</view>
									</view>
									<view v-else class="slip-type-badge-wrap">
										<template v-if="bet.isDanTuo">
											<view class="slip-type-bet-items">
												<text class="slip-type-bet-item slip-dt-dragon">{{ $t('bet.dtuoDanShort') }}{{ bet.dtuoDanText }}</text>
												<text class="slip-type-bet-item slip-pos-tag">{{ $t('bet.dtuoTuoShort') }}{{ bet.dtuoTuoText }}</text>
												<text class="slip-type-bet-item slip-all-tag">×{{ bet.danBetCount }}</text>
											</view>
										</template>
										<template v-else-if="bet.isNoPosDan">
											<view class="slip-type-bet-items">
												<text class="slip-type-bet-item slip-sum-item-key">{{ bet.unposN }}{{ $t('bet.danCodeUnit') }}</text>
												<text class="slip-type-bet-item slip-pos-tag">{{ bet.unposDigits.join('') }}</text>
												<text class="slip-type-bet-item slip-all-tag">×{{ bet.danBetCount }}</text>
											</view>
										</template>
										<template v-else-if="bet.isDan">
											<view class="slip-type-bet-items">
												<text
													v-for="(r, ri) in bet.danRows"
													:key="ri"
													class="slip-type-bet-item slip-pos-tag"
												>{{ r.label }}:{{ r.digits.join('') }}</text>
												<text class="slip-type-bet-item slip-all-tag">×{{ bet.danBetCount }}</text>
											</view>
										</template>
										<template v-else-if="bet.isSumBet">
											<view class="slip-type-bet-items">
												<text
													v-if="bet.positionLabels && bet.positionLabels.length"
													class="slip-type-bet-item slip-pos-tag"
												>{{ bet.positionLabels.join('+') }}</text>
												<text class="slip-type-bet-item slip-sum-item-key">{{ $t('bet.sumDigit.' + bet.sumItemKey) }}</text>
												<text v-if="bet.sumAll" class="slip-type-bet-item slip-all-tag">{{ $t('bet.slipAll') }}</text>
												<text
													v-else
													v-for="v in bet.sumSelectedKeys"
													:key="v"
													class="slip-type-bet-item"
												>{{ /^(SUM|SPAN)_/.test(v) ? String(v).replace(/^(SUM|SPAN)_/, '') : $t('bet.betItem.' + v) }}</text>
											</view>
										</template>
										<template v-else-if="bet.betItemKeys && bet.betItemKeys.length">
											<view class="slip-type-bet-items">
												<text
													v-if="bet.isDragonTiger && bet.dtDragonLabels && bet.dtDragonLabels.length"
													class="slip-type-bet-item slip-dt-dragon"
												>{{ $t('bet.dt.dragon') }}{{ bet.dtDragonLabels.join('') }}</text>
												<text
													v-if="bet.isDragonTiger && bet.dtTigerLabels && bet.dtTigerLabels.length"
													class="slip-type-bet-item slip-dt-tiger"
												>{{ $t('bet.dt.tiger') }}{{ bet.dtTigerLabels.join('') }}</text>
												<text
													v-if="bet.positionLabels && bet.positionLabels.length"
													class="slip-type-bet-item slip-pos-tag"
												>{{ bet.positionLabels.join(',') }}</text>
												<text v-if="bet.betItemAll" class="slip-type-bet-item slip-all-tag">{{ $t('bet.slipAll') }}</text>
												<text
													v-else
													v-for="k in bet.betItemKeys"
													:key="k"
													class="slip-type-bet-item"
												>{{ $t('bet.betItem.' + k) }}</text>
											</view>
										</template>
										<!-- 鏃?betItems锛氫繚鐣欏師鏈夊浘鏍?鏍囩 -->
										<template v-else>
											<view class="slip-type-icon-badge">
												<text class="slip-type-icon-text">*</text>
											</view>
											<text class="slip-type-label">{{ $t('bet.typeBetSlipLabel') }}</text>
										</template>
									</view>
									<view v-if="getBetPrize(bet)" class="slip-prize-wrap">
										<view class="slip-prize-top">
											<text class="slip-prize-hint">{{ $t('bet.maxPrize') }}</text>
											<text class="slip-prize-total">${{ getBetPrize(bet).total }}</text>
										</view>
										<view v-if="getBetPrize(bet).tris" class="slip-prize-detail">
											<text class="slip-prize-detail-text">{{ $t('bet.prizeBase') }} ${{ getBetPrize(bet).tris }} / MP ${{ getBetPrize(bet).mp }}</text>
										</view>
									</view>
								</view>

								<view class="slip-info">
									<view class="slip-mode-row">
										<text class="slip-mode-label">{{ bet.mode }}</text>
										<view v-if="bet.isPacks" :class="['slip-packs-badge', bet.mergeMode ? 'badge-merge' : 'badge-split']">
											<text class="slip-packs-badge-text">{{ bet.mergeMode ? $t('bet.packsMerge') : $t('bet.packsSplit') }}</text>
										</view>
										<view v-if="bet.isLocks" :class="['slip-packs-badge', bet.mergeMode ? 'badge-locks-merge' : 'badge-locks-split']">
											<text class="slip-packs-badge-text">{{ bet.mergeMode ? $t('bet.locksMerge') : $t('bet.locksSplit') }}</text>
										</view>
										<view v-if="bet.isPositionDan && bet.allowBetModeSwitch" :class="['slip-packs-badge', bet.mergeMode ? 'badge-locks-merge' : 'badge-locks-split']">
											<text class="slip-packs-badge-text">{{ bet.mergeMode ? $t('bet.locksMerge') : $t('bet.locksSplit') }}</text>
										</view>
									</view>
									<text class="slip-price">
										${{ (bet.isPacks && !bet.mergeMode
											? bet.price * (bet.packsTotalQty || 1)
											: bet.isLocks && !bet.mergeMode
												? bet.price * (bet.locksPermCount || 1)
												: bet.isPositionDan
												? (bet.mergeMode ? bet.price : bet.price * (bet.danBetCount || 1))
												: bet.isDan && bet.danBetCount && !bet.mergeMode
												? bet.price * bet.danBetCount
												: bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length
													? bet.price * bet.sumSelectedKeys.length
													: bet.isTypeBet && bet.betItemKeys && bet.betItemKeys.length
														? bet.price * bet.betItemKeys.length * (bet.positions && bet.positions.length ? bet.positions.length : 1)
														: bet.price
										).toFixed(2) }}
									</text>
									<text v-if="bet.mpAmount > 0" class="slip-mp">
										MP +${{ (bet.isPacks && !bet.mergeMode
											? bet.mpAmount * (bet.packsTotalQty || 1)
											: bet.isLocks && !bet.mergeMode
												? bet.mpAmount * (bet.locksPermCount || 1)
												: bet.isPositionDan
												? (bet.mergeMode ? bet.mpAmount : bet.mpAmount * (bet.danBetCount || 1))
												: bet.isDan && bet.danBetCount && !bet.mergeMode
												? bet.mpAmount * bet.danBetCount
												: bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length
													? bet.mpAmount * bet.sumSelectedKeys.length
													: bet.isTypeBet && bet.betItemKeys && bet.betItemKeys.length
														? bet.mpAmount * bet.betItemKeys.length * (bet.positions && bet.positions.length ? bet.positions.length : 1)
														: bet.mpAmount
										).toFixed(2) }}
									</text>
								</view>

								<view class="slip-del-btn" @tap="deleteBet(bet._id)">
									<uni-icons type="closeempty" size="18" color="rgba(var(--th-tx-rgb), 0.56)"></uni-icons>
								</view>
							</view>

							<view v-if="bet.isPacks && slipExpandedMap[bet._id]" class="slip-packs-breakdown">
								<view
									v-for="row in getPacksBreakdown(bet)"
									:key="row.configKey"
									class="slip-packs-breakdown-chip"
								>
									<text class="slip-packs-chip-label">{{ row.label }}</text>
									<text class="slip-packs-chip-sep"> </text>
									<text class="slip-packs-chip-qty">×{{ row.qty }}</text>
								</view>
							</view>

							<view v-if="bet.isPacks" class="slip-packs-expand-row" @tap="toggleSlipExpand(bet._id)">
								<text class="slip-packs-expand-text">{{ $t('bet.packsDetail') }}</text>
								<uni-icons :type="slipExpandedMap[bet._id] ? 'top' : 'bottom'" size="12" color="rgba(var(--th-tx-rgb), 0.56)"></uni-icons>
							</view>

							<!-- LOCKS 排列明细（展开时显示） -->
							<view v-if="bet.hasPermutationDetail && slipExpandedMap[bet._id]" class="slip-locks-grid">
								<view v-for="(row, ri) in getLocksPermRows(bet)" :key="ri" class="slip-locks-row">
									<view v-for="(perm, pi) in row" :key="pi" class="slip-locks-chip">
										<text v-for="(d, di) in perm" :key="di" class="slip-locks-digit">{{ d }}</text>
									</view>
								</view>
							</view>

							<!-- LOCKS 灞曞紑/鏀惰捣 toggle -->
							<view v-if="bet.hasPermutationDetail" class="slip-packs-expand-row" @tap="toggleSlipExpand(bet._id)">
								<text class="slip-packs-expand-text">{{ $t('bet.locksDetail') }} ×{{ bet.locksPermCount }}</text>
								<uni-icons :type="slipExpandedMap[bet._id] ? 'top' : 'bottom'" size="12" color="rgba(var(--th-tx-rgb), 0.56)"></uni-icons>
							</view>
							<view v-else-if="false && bet.isPositionDan" class="slip-packs-expand-row" @tap="toggleSlipExpand(bet._id)">
								<text class="slip-packs-expand-text">{{ $t('bet.locksDetail') }} ×{{ bet.danBetCount }}</text>
								<uni-icons :type="slipExpandedMap[bet._id] ? 'top' : 'bottom'" size="12" color="rgba(var(--th-tx-rgb), 0.56)"></uni-icons>
							</view>
							<!-- 复式：仅显示排列数量，不展开明细 -->
							<view v-else-if="false && bet.isCompound" class="slip-packs-expand-row">
								<text class="slip-packs-expand-text">{{ $t('bet.locksTitle') }} ×{{ bet.locksPermCount }}</text>
							</view>

						</view>
					</view>
				</view>

				<view
					:class="[
						'bottom-spacer',
						{
							'with-add-slip':
								(activePickTab === 'manual' && canAdd) ||
								(activePickTab === 'quick' && quickPickList.length > 0),
							'with-bottom-panels':
								(activePickTab === 'manual' && canAdd) ||
								(activePickTab === 'quick' && quickPickList.length > 0)
						}
					]"
				></view>
			</view>
		</scroll-view>

		<!-- Fixed bottom bar -->
		<view class="bottom-bar">
			<view
				v-if="(activePickTab === 'manual' && canAdd) || (activePickTab === 'quick' && quickPickList.length > 0)"
				class="bottom-fixed-panels"
			>
				<view v-if="showPermutationPanel" class="bottom-fixed-card bottom-combo-card">
					<view class="packs-header" @tap="locksCardExpanded = !locksCardExpanded">
						<text class="row-label">{{ $t('bet.locksTitle') }}</text>
						<view class="slip-count-chip packs-total-chip">
							<text class="slip-count-text">{{ betModeSwitchCount || activeMode.betCount || '-' }}</text>
						</view>
						<view class="packs-toggle-icon">
							<uni-icons :type="locksCardExpanded ? 'top' : 'bottom'" size="16" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
						</view>
					</view>

					<view v-if="locksCardExpanded" class="locks-perms-list bottom-locks-perms-list">
						<view v-if="switchPerms.length === 0" class="locks-perms-empty">
							<text class="locks-perms-empty-text">{{ $t('bet.locksFillFirst') }}</text>
						</view>
						<view v-else class="locks-perms-grid">
							<view
								v-for="(perm, pi) in switchPermsCapped"
								:key="'bottom-lock-' + pi"
								class="locks-perm-chip-card"
							>
								<text v-for="(d, di) in perm" :key="di" class="locks-perm-digit-card">{{ d }}</text>
							</view>
							<text v-if="switchPerms.length > switchPermsCapped.length" class="locks-perms-more">{{ $t('bet.locksMore', { n: switchPerms.length }) }}</text>
						</view>
					</view>
				</view>

				<view class="bottom-fixed-card bottom-amount-card">
					<view class="amount-row">
						<view class="amount-col">
							<text class="amount-col-label">{{ $t('bet.betAmount') }}</text>
							<view class="amount-stepper">
								<view :class="['stepper-btn', { 'stepper-btn-disabled': amountDecDisabled }]" @tap="decreaseAmount">
									<text class="stepper-sign">-</text>
								</view>
								<view class="stepper-val">
									<input
										class="stepper-input"
										:value="unitPriceStr"
										type="digit"
										@input="onAmountInput"
										@confirm="onAmountBlur"
										@blur="onAmountBlur"
									/>
								</view>
								<view :class="['stepper-btn', { 'stepper-btn-disabled': amountIncDisabled }]" @tap="increaseAmount">
									<text class="stepper-sign">+</text>
								</view>
							</view>
						</view>
						<view class="amount-sep"></view>
						<view :class="['mp-col', { 'mp-col--disabled': activeMode.mpStatus === false }]">
							<view class="mp-label-row">
								<image class="mp-label-img" src="/static/game/multiplier-simple.png" mode="aspectFit"></image>
								<view @tap.stop="mpInfoVisible = true">
									<uni-icons type="help" size="22" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
								</view>
							</view>
							<view class="amount-stepper">
								<view :class="['stepper-btn', { 'stepper-btn-disabled': mpDecDisabled || activeMode.mpStatus === false }]" @tap="decreaseMp">
									<text class="stepper-sign">-</text>
								</view>
								<view class="stepper-val" @tap="activeMode.mpStatus === false && onMpNotSupported()">
									<input
										class="stepper-input"
										:value="mpAmountStr"
										:disabled="activeMode.mpStatus === false"
										type="digit"
										@input="onMpInput"
										@confirm="onMpBlur"
										@blur="onMpBlur"
									/>
								</view>
								<view
									:class="['stepper-btn', { 'stepper-btn-disabled': mpIncDisabled && activeMode.mpStatus !== false, 'stepper-btn-dim': activeMode.mpStatus === false }]"
									@tap="onMpIncTap"
								>
									<text class="stepper-sign">+</text>
								</view>
							</view>
						</view>
					</view>
					<view v-if="currentPrizePreview" class="prize-preview-card prize-preview-card--inside">
						<view class="prize-preview-head">
							<view class="prize-preview-title-wrap">
								<text class="prize-preview-label">{{ $t('bet.maxPrize') }}</text>
								<view class="prize-preview-help">
									<uni-icons type="help" size="17" color="rgba(var(--th-tx-rgb), 0.62)"></uni-icons>
								</view>
							</view>
							<text class="prize-preview-total">${{ currentPrizePreview.total }}</text>
						</view>
						<view class="prize-preview-pills">
							<view class="prize-preview-pill is-base">
								<text class="prize-preview-pill-label">{{ $t('bet.prizeBase') }}</text>
								<text class="prize-preview-pill-amount">${{ currentPrizePreview.basePrize }}</text>
								<text class="prize-preview-pill-rate">x{{ currentPrizePreview.baseRate }}</text>
							</view>
							<view v-if="currentPrizePreview.showMp" class="prize-preview-pill is-mp">
								<text class="prize-preview-pill-label">MP</text>
								<text class="prize-preview-pill-amount">${{ currentPrizePreview.mpPrize }}</text>
								<text class="prize-preview-pill-rate">x{{ currentPrizePreview.mpRate }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>
			<view v-if="activePickTab === 'manual' && canAdd" class="bottom-add-slip-wrap">
				<view class="add-slip-btn bottom-add-slip-btn" @tap="addToBetSlip">
					<uni-icons type="plusempty" size="18" color="var(--th-tx-strong)"></uni-icons>
					<text class="add-slip-btn-text">{{ $t('bet.addToSlip') }}</text>
					<text class="add-slip-btn-sep">·</text>
					<text class="add-slip-btn-amount">${{ singleBetCost.toFixed(2) }}</text>
				</view>
			</view>
			<view v-if="activePickTab === 'quick' && quickPickList.length > 0" class="bottom-add-slip-wrap">
				<view class="add-slip-btn bottom-add-slip-btn" @tap="addAllQuickPickToSlip">
					<uni-icons type="plusempty" size="18" color="var(--th-tx-strong)"></uni-icons>
					<text class="add-slip-btn-text">{{ $t('bet.qpAddAll', { count: quickPickList.length }) }}</text>
					<text class="add-slip-btn-sep">·</text>
					<text class="add-slip-btn-amount">${{ quickPickBetCost.toFixed(2) }}</text>
				</view>
			</view>
			<view class="bottom-main-row">
				<view class="bottom-stats">
					<view class="stat-col">
						<text class="stat-label">{{ $t('bet.statSessions') }}</text>
						<text class="stat-val">{{ selectedKeys.length }}</text>
					</view>
					<view class="stat-sep"></view>
					<view class="stat-col">
						<text class="stat-label">{{ $t('bet.statAmount') }}</text>
						<text class="stat-val">${{ grandTotalAmount }}</text>
						<text v-if="selectedKeys.length > 1 && betSlip.length > 0" class="stat-sub-val">
							${{ totalAmount }} × {{ selectedKeys.length }}
						</text>
					</view>
				</view>
				<view class="bottom-actions">
					<button
						:class="['confirm-btn', { 'confirm-disabled': submitting || betSlip.length === 0 || hasClosedSelectedSession }]"
						:disabled="submitting || betSlip.length === 0 || hasClosedSelectedSession"
						@tap="confirmBet"
					>
						<text class="confirm-btn-text">{{ $t('bet.confirmBet') }}</text>
						<text v-if="betSlip.length > 0" class="confirm-count-badge">{{ betSlip.length > 99 ? '99+' : betSlip.length }}</text>
					</button>
				</view>
			</view>
		</view>

		<!-- Mode picker bottom sheet -->
		<view v-if="modePickerVisible" class="modal-mask" @tap="modePickerVisible = false">
			<view class="mode-sheet" @tap.stop>
				<view class="mode-sheet-handle"></view>
				<text class="mode-sheet-title">{{ $t('bet.selectMode') }}</text>
				<view class="mode-sheet-body">
					<view class="mode-cats">
						<view
							v-for="cat in modeCategories"
							:key="cat.key"
							:class="['mode-cat', { active: activeModeCategory === cat.key }]"
							@tap="activeModeCategory = cat.key"
						>
							<text>{{ $t('bet.cats.' + cat.key) }}</text>
						</view>
					</view>
					<scroll-view scroll-y class="mode-options">
						<view
							v-for="m in currentCategoryModes"
							:key="m.key"
							:class="['mode-option', { active: activeMode.key === m.key }]"
							@tap="selectMode(m)"
						>
							<view class="mode-check">
								<uni-icons v-if="activeMode.key === m.key" type="checkmarkempty" size="16" color="var(--th-accent)"></uni-icons>
							</view>
							<text class="mode-option-label">{{ $t('bet.modes.' + m.key) }}</text>
						</view>
						<view v-if="currentCategoryModes.length === 0" class="mode-coming">
							<text>{{ $t('bet.comingSoon') }}</text>
						</view>
					</scroll-view>
				</view>
			</view>
		</view>

		<!-- Quick number generation -->
		<view v-if="quickSelectVisible" class="modal-mask" @tap="quickSelectVisible = false">
			<view class="quick-select-sheet" @tap.stop>
				<view class="mp-info-handle"></view>
				<view class="quick-select-head">
					<text class="quick-select-title">{{ $t('bet.quickSelectTitle') }}</text>
					<view class="quick-select-close" @tap="quickSelectVisible = false">
						<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</view>
				</view>
				<view class="quick-select-list">
					<view
						v-for="item in quickSelectOptions"
						:key="item.type"
						class="quick-select-item"
						@tap="selectQuickType(item.type)"
					>
						<view :class="['quick-select-item-icon', 'is-' + item.type]">
							<uni-icons v-if="item.iconType === 'loop'" type="loop" size="23" color="rgba(var(--th-tx-rgb), 0.92)"></uni-icons>
							<text v-else class="quick-select-item-icon-text">{{ item.badge }}</text>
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

		<!-- Position abbreviation help -->
		<view v-if="positionHelpVisible" class="modal-mask" @tap="positionHelpVisible = false">
			<view class="position-help-sheet" @tap.stop>
				<view class="mp-info-handle"></view>
				<view class="position-help-head">
					<view>
						<text class="position-help-title">{{ $t('bet.positionHelpTitle') }}</text>
						<text class="position-help-desc">{{ $t('bet.positionHelpDesc') }}</text>
					</view>
					<view class="position-help-close" @tap="positionHelpVisible = false">
						<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</view>
				</view>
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
									v-for="(d, di) in item.digits"
									:key="di"
									:class="['position-help-eg-digit', { hi: di === item.hi }]"
								>{{ d }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- MP 说明底部弹窗 -->
		<view v-if="mpInfoVisible" class="modal-mask" @tap="mpInfoVisible = false">
			<view class="mp-info-sheet" @tap.stop>
				<view class="mp-info-handle"></view>
				<view class="mp-info-close" @tap="mpInfoVisible = false">
					<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.7)"></uni-icons>
				</view>

				<!-- 椤堕儴鏍囬鍖?-->
				<view class="mp-info-header">
					<image class="mp-info-hero" src="/static/game/multiplier-simple.png" mode="aspectFit"></image>
					<text class="mp-info-hero-title">{{ $t('bet.mpInfoTitle') }}</text>
				</view>
				<view class="mp-info-hr"></view>

				<scroll-view scroll-y class="mp-info-scroll">
					<view class="mp-info-content">

						<!-- 1. 驴Qu茅 es? -->
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec1Title') }}</text>
							<text class="mp-info-box-desc">{{ $t('bet.mpInfoSec1Desc') }}</text>
						</view>

						<!-- 2. Puntos clave -->
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec2Title') }}</text>
							<text class="mp-info-box-desc">{{ $t('bet.mpInfoSec2Desc') }}</text>
						</view>

						<!-- 3. Cómo ganar -->
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec3Title') }}</text>
							<rich-text class="mp-info-box-desc" :nodes="mpHowToWin"></rich-text>
						</view>

						<!-- 4. Premios -->
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec4Title') }}</text>
							<rich-text class="mp-info-box-desc" :nodes="mpPrizesDesc"></rich-text>
						</view>

						<!-- 5. Tabla de premios -->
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
									v-for="(row, i) in mpPrizeTable"
									:key="i"
									:class="['mp-tr', { 'mp-tr-alt': i % 2 === 1 }]"
								>
									<text class="mp-td mp-td-mode">{{ row[0] }}</text>
									<text class="mp-td mp-td-num">{{ row[1] }}</text>
									<text class="mp-td mp-td-num">{{ row[2] }}</text>
									<text class="mp-td mp-td-num">{{ row[3] }}</text>
								</view>
							</view>
							<text class="mp-table-legend">{{ $t('bet.mpInfoSec5Legend') }}</text>
						</view>

						<!-- 6. Diferencias -->
						<view class="mp-info-box">
							<text class="mp-info-box-title">{{ $t('bet.mpInfoSec6Title') }}</text>
							<rich-text class="mp-info-box-desc" :nodes="mpModeDiff"></rich-text>
						</view>

						<!-- Footer -->
						<text class="mp-info-footer">{{ $t('bet.mpInfoFooter') }}</text>

						<view style="height: calc(env(safe-area-inset-bottom) + 40rpx)"></view>
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 共用消息提示 -->
		<msg-toast ref="msgToast"></msg-toast>

    <global-loading />
	</view>
</template>

<script>
	import { queryOpenDrawSchedule } from '@/api/draw-schedule.js'
	import { playerLotteryBet } from '@/api/bet.js'
	import {
		setDrawScheduleCache,
		getDrawScheduleCache,
		getDrawScheduleCacheFetchedAt,
		hasDrawScheduleCache,
		isDrawScheduleCacheStale
	} from '@/store/draw-schedule-cache.js'
	import { subscribeGameBetConfig } from '@/store/app-store.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { openRecharge } from '@/utils/recharge-sheet.js'
	import { openLoginPage } from '@/utils/auth-navigation.js'
	import { isKeptBasicPlay, keptBasicPlayOrder, isFlexiblePositionPlay, isSelectablePositionPlay, isDirect5Play, isLock120Play, isPositionScaledPrizePlay, direct5PrizeRateForPositions } from '@/utils/tris-bet-core.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import MsgToast from '@/components/msg-toast/msg-toast.vue'
  import GlobalLoading from '@/components/global-loading/global-loading.vue'

	export default {
		name: 'BetPage',
    components: { MsgToast, GlobalLoading },
		props: {
			embedded: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				gameName: 'TRIS',
				sessions: [
					{ key: 'noon',  time: '13:00', label: 'Medio Dia', sublabel: 'MedioDia' },
					{ key: 'three', time: '15:00', label: 'Tres', sublabel: 'de las Tres' },
					{ key: 'extra', time: '17:00', label: 'Extra', sublabel: 'Extra' },
					{ key: 'seven', time: '19:00', label: 'Siete', sublabel: 'de las Siete' },
					{ key: 'night', time: '21:15', label: 'Clasico', sublabel: 'Clasico' }
				],
				activeSession: { key: 'night', time: '21:15', label: 'Clasico', sublabel: 'Clasico' },
				countdownNow: Date.now(),
				countdownTimer: null,
				cutoffHandledKey: '',
				cutoffRefreshing: false,
				ignoreOptionSessionOnce: false,
				selectedKeys: ['night'],
				submitting: false,

				// Mode picker
				modePickerVisible: false,
				positionHelpVisible: false,
				activeModeCategory: 'basic',
				defaultModeInitialized: false,
				activeMode: { key: 'direct5', configKey: 'DIRECTA_5', label: 'Directa 5', count: 5, startPos: 1, price: 1, minBetAmount: 1, maxBetAmount: null, stepAmount: 1 },
				modeCategories: [
					{
						key: 'basic',
						label: 'Basico',
						modes: [
							{ key: 'direct5', label: 'Directa 5', count: 5, price: 10 },
							{ key: 'direct4', label: 'Directa 4', count: 4, price: 10 },
							{ key: 'direct3', label: 'Directa 3', count: 3, price: 10 },
							{ key: 'front2', label: 'Par Inicial', count: 2, price: 10 },
							{ key: 'back2', label: 'Par Final', count: 2, price: 10 },
							{ key: 'first1', label: 'Inicial', count: 1, price: 10 },
							{ key: 'last1', label: 'Final', count: 1, price: 10 }
						]
					},
					{
						key: 'combo',
						label: 'Combo',
						modes: [
							{ key: 'any3', label: 'Cualquier 3', count: 3, price: 10 },
							{ key: 'any2', label: 'Cualquier 2', count: 2, price: 10 }
						]
					},
					{
						key: 'extended',
						label: 'Plus',
						modes: []
					},
					{
						key: 'mp',
						label: 'MP玩法',
						modes: []
					}
				],

				// Number selection 鈥?5 slots, only first activeMode.count are used
				selectedNumbers: [null, null, null, null, null],
				activeSlotIndex: 0,

				activePickTab: 'manual',
				pickTabAnimKey: 0,
				pickTabSlideClass: '',   // 'tab-slide-left' | 'tab-slide-right'
				slipScrollTarget: '',    // scroll-into-view target id
				quickSelectVisible: false,
				quickSelectType: 'all',
				quickPickCount: 5,
				quickPickCountStr: '5',
				quickPickList: [],        // [[digit, ...], ...]
				quickPickVisibleCount: 20,
				quickPickExpanded: true,

				expandedGroupKeys: { directa: true, positional: false },

				packsCardExpanded: false,

				// PACKS 投注方式：false = 分开（每种玩法独立），true = 合并（统一一注）
				packsMergeMode: false,

				// LOCKS 投注方式：false = 独注（每个排列单独计注），true = 合注（整体一注）
				locksMergeMode: false,
				locksCardExpanded: false,

				packsQuantities: {
					DIRECTA_5: 1,
					DIRECTA_4: 1,
					DIRECTA_3: 1,
					PAR_INICIAL: 1,
					PAR_FINAL: 1,
					INICIAL: 1,
					FINAL: 1
				},

				// Bet slip
				betSlip: [],
				unitPrice: 1,        // Tris 投注金额（数字）
				unitPriceStr: '1',   // 输入框绑定字符串
				mpAmount: 0,
				mpAmountStr: '0',    // 输入框绑定字符串


				// Session tab scroll control
				tabScrollLeft: 0,
				tabScrollAnimate: false,

				// 游戏投注配置（从全局 store 同步，驱动右侧玩法面板）
				gameBetConfig: null,

				rightPanelTab: 'basic',
				// tab 切换动画：key 变化触发重渲染，class 控制滑入方向
				rightPanelTabAnimKey: 0,
				rightPanelTabSlideClass: '',
				modeChoiceScrollLeft: 0,
				modeChoiceScrollAnimate: false,

				// 右侧玩法滚动控制
				rightPanelScrollTop: 0,
				rightPanelScrollAnimate: false,

				// MP 说明弹窗
				mpInfoVisible: false,
				pendingBetPrefill: null,
				pendingLiveFollowPrefill: null,

				slipExpandedMap: {},

				selectedBetItemKeys: [],

				sumActiveItemKey: null,
				sumSelectedKeys: [],
				sumDropdownOpen: false,   // 下拉是否展开

				selectedPositions: [],

				dtDragonPositions: [],
				dtTigerPositions: [],
				dtSelectingSide: 'dragon',

				compoundDigits: [],

				danPositions: [],                    // 閫変腑鐨勫畾浣嶇储寮?0..4
				danDigits: [[], [], [], [], []],     // 每个定位下选中的数字（按位置索引）

				unposN: 0,
				unposDigits: [],

				dtuoDan: [],
				dtuoTuo: []
			}
		},

		watch: {
			modeList(list) {
				if (!list.length) return
				if (this.pendingModeFocus) {
					this.$nextTick(() => {
						this.applyModeFocusFromOptions()
					})
					return
				}
				if (!this.defaultModeInitialized && !this.pendingBetPrefill && !this.pendingLiveFollowPrefill) {
					this.$nextTick(() => {
						this.ensureDefaultModeSelected()
					})
				}
				const found = list.find(m => m.key === this.activeMode.key)
				if (found) {
					// 用最新配置刷新 activeMode
					this.activeMode = { ...found }
					const { minBet, maxBet } = this.activeLimits
					let price = this.unitPrice
					if (price < minBet) price = minBet
					if (maxBet != null && price > maxBet) price = maxBet
					this.unitPrice = price
					this.unitPriceStr = String(price)
					// MP 不能超过 min(配置MP上限, 投注金额)
					const mpMax = this.mpAmountConfig.max
					if (this.mpAmount > mpMax) {
						this.mpAmount = mpMax
						this.mpAmountStr = String(mpMax)
					} else if (!this.pendingBetPrefill && !this.pendingLiveFollowPrefill && this.mpAmount <= 0) {
						this.applyDefaultMpAmount()
					}
				} else {
					this.activeMode = { ...list[0] }
					this.unitPrice = this.activeLimits.minBet
					this.unitPriceStr = String(this.unitPrice)
					this.applyDefaultMpAmount(true)
				}
				this.applyBetPrefillFromOptions()
				this.applyLiveFollowPrefill()
				this.$nextTick(() => {
					if (!this.pendingLiveFollowPrefill) this.ensureDefaultModeSelected()
				})
			},
			unitPrice() {
				const mpMax = this.mpAmountConfig.max
				if (this.mpAmount > mpMax) {
					this.mpAmount = mpMax
					this.mpAmountStr = String(mpMax)
				}
			},
			activeMode() {
        if (this.activePickTab === 'quick' && this.quickPickList.length > 0) {
          this.generateQuickPick()
				}
			},
			activeLimits(lim) {
				let p = this.unitPrice
				if (p < lim.minBet) p = lim.minBet
				if (lim.maxBet != null && p > lim.maxBet) p = lim.maxBet
				p = this._snapToStep(p, lim.minBet, lim.maxBet, lim.stepBet)
				if (p !== this.unitPrice) {
					this.unitPrice = p
					this.unitPriceStr = String(p)
				}
				const mpMax = this.mpAmountConfig.max
				if (this.mpAmount > mpMax) {
					this.mpAmount = mpMax
					this.mpAmountStr = String(mpMax)
				}
			}
		},

		computed: {
			positionHelpItems() {
				return [1, 2, 3, 4, 5].map(n => ({
					key: 'p' + n,
					code: this.$t('bet.posLabels.p' + n),
					name: this.$t('bet.positionHelp.p' + n + '.name'),
					desc: this.$t('bet.positionHelp.p' + n + '.desc'),
					digits: ['1', '2', '3', '4', '5'],
					hi: n - 1
				}))
			},
			activeRemainingSeconds() {
				const session = this.activeSession || {}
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
			normalizedGameBetConfig() {
				const cfg = this.gameBetConfig
				if (Array.isArray(cfg)) return cfg
				if (cfg && Array.isArray(cfg.data)) return cfg.data
				return []
			},
			headerTitle() {
				if (this.headerClosedVisible) return this.$t('bet.sessionClosed')
				if (this.headerCountdownVisible) return `Cierra en ${this.formatCountdown(this.activeRemainingSeconds)}`
				return this.gameName
			},
			headerSubtitle() {
				if (this.headerClosedVisible) return this.$t('bet.sessionClosed')
				if (this.headerCountdownVisible) {
					const session = this.activeSession || {}
					return `${session.label || this.gameName} #${session.sublabel || session.key || ''}`
				}
				return this.$t('bet.scheduleHint')
			},
			hasClosedSelectedSession() {
				const now = this.countdownNow
				return (this.selectedKeys || []).some((key) => {
					const session = this.sessions.find(s => s.key === key)
					const drawTimeMs = Number((session && session.drawTimeMs) || 0)
					return drawTimeMs > 0 && drawTimeMs <= now
				})
			},
			/**
			 *
			 * 姣忎釜 mode 瀵硅薄鍖呭惈锛?
			 *   key, configKey, label, count, startPos,
			 *   digitPattern, betCount,
			 *   price, minBetAmount, maxBetAmount, stepAmount,
			 *   minMpAmount, maxMpAmount, stepMpAmount, prizeRate
			 */
			modeList() {
				void this.__localeVersion
				const betCfg = this.normalizedGameBetConfig

				const enrichMode = (item, parentGroup) => {
					const allowSwitch = item.allowBetModeSwitch != null
						? !!item.allowBetModeSwitch
						: !!(parentGroup && parentGroup.allowBetModeSwitch)
					const showGroup = item.showGroup != null
						? !!item.showGroup
						: (parentGroup && parentGroup.showGroup != null
							? !!parentGroup.showGroup
							: allowSwitch)
					const patternCode = String(item.configKey || item.key || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
					return {
						key: item.key,
						configKey: item.configKey,
						label: this.$t('bet.modes.' + item.key),
						count: item.count || 5,
						startPos: item.startPos || 1,
						digitPattern: (patternCode === 'LOCK120' || patternCode === 'LOCK24' || patternCode === 'GRAN6') ? null : (item.digitPattern || null),
						betCount: item.betCount || null,
						allowBetModeSwitch: allowSwitch,
						showGroup,
						betStyle: item.betStyle || 'digits',
						betItems: item.betItems || null,
						children: item.children || null,
						components: item.components || null,
						mpStatus: item.mpStatus != null ? !!item.mpStatus : true,
						minSelectCount: item.minSelectCount != null ? item.minSelectCount : null,
						maxSelectCount: item.maxSelectCount != null ? item.maxSelectCount : null,
						basePrizeRef: item.basePrizeRef || null,
						// 胆拖专用字段（透传，供 isDanTuo / 胆拖投注区使用）
						digitCount: item.digitCount != null ? item.digitCount : null,
						minDanCount: item.minDanCount != null ? item.minDanCount : null,
						maxDanCount: item.maxDanCount != null ? item.maxDanCount : null,
						minTuoCount: item.minTuoCount != null ? item.minTuoCount : null,
						maxTuoCount: item.maxTuoCount != null ? item.maxTuoCount : null,
						danRepeatable: item.danRepeatable != null ? !!item.danRepeatable : null,
						iconText: null,
						price: item.minBetAmount != null ? Number(item.minBetAmount) : 1,
						minBetAmount: item.minBetAmount != null ? Number(item.minBetAmount) : 1,
						maxBetAmount: item.maxBetAmount != null ? Number(item.maxBetAmount) : null,
						stepAmount: item.stepAmount != null ? Number(item.stepAmount) : 1,
						minMpAmount: item.minMpAmount != null ? Number(item.minMpAmount) : 0,
						maxMpAmount: item.maxMpAmount != null ? Number(item.maxMpAmount) : null,
						stepMpAmount: item.stepMpAmount != null ? Number(item.stepMpAmount) : 1,
						prizeRate: item.prizeRate != null ? Number(item.prizeRate) : null,
						mpPrizeRate: item.mpPrizeRate != null ? Number(item.mpPrizeRate) : null
					}
				}

				// ── 数据驱动路径（gameBetConfig 已加载）──────────────────
				if (betCfg.length) {
					const result = []
					betCfg.forEach(item => {
						if (item.type === 'standalone') {
							result.push(enrichMode(item, null))
						} else if (item.type === 'group' && Array.isArray(item.children)) {
							item.children.forEach(child => result.push(enrichMode(child, item)))
						}
					})
					return result
				}

				return []
			},
			currentCategoryModes() {
				const cat = this.modeCategories.find(c => c.key === this.activeModeCategory)
				return cat ? cat.modes : []
			},
			/** PACKS 各组合数量之和（用于标题旁的注单数展示） */
			packsTotal() {
				return this.packsQuantityList.reduce((sum, item) => sum + (Number(item.qty) || 0), 0)
			},
			/**
			 *
			 *   鎸?rightPanelTab锛坆asic/advanced锛夎繃婊?
			 *
			 */
			modeGroups() {
				void this.__localeVersion
				const betCfg = this.normalizedGameBetConfig
				const modeMap = {}
				this.modeList.forEach(m => { modeMap[m.key] = m })

				// ── 数据驱动路径 ─────────────────────────────────────────
				if (betCfg.length) {
					return betCfg
						.filter(item => item.level === this.rightPanelTab)
						.map(item => {
							if (item.type === 'standalone') {
								if (this.rightPanelTab === 'basic' && !isKeptBasicPlay(item)) return null
								return {
									key: item.key,
									label: this.$t('bet.modes.' + item.key),
									children: null,
									mode: modeMap[item.key]
								}
							}
							if (item.type === 'group') {
								let children = (item.children || [])
									.map(child => modeMap[child.key])
									.filter(Boolean)
								if (this.rightPanelTab === 'basic') {
									children = children
										.filter(mode => isKeptBasicPlay(mode))
										.sort((a, b) => keptBasicPlayOrder(a) - keptBasicPlayOrder(b))
									if (!children.length) return null
								}
								return {
									key: item.key,
									label: this.$t('bet.groups.' + item.key),
									children: children.length > 0 ? children : null,
									mode: children.length === 0 ? modeMap[item.key] : undefined
								}
							}
							return null
						})
						.filter(Boolean)
				}

				// ── 静态回退：基础玩法只留直选5 ─────────────────────────
				const GROUP_DEFS = this.rightPanelTab === 'basic'
					? [{ key: 'directa', labelKey: 'bet.groups.directa', childKeys: ['direct5', 'direct4', 'direct3', 'front2'] }]
					: [
						{ key: 'directa',   labelKey: 'bet.groups.directa',   childKeys: ['direct5', 'direct4', 'direct3'] },
						{ key: 'positional', labelKey: 'bet.groups.positional', childKeys: ['front2', 'back2', 'first1', 'last1'] }
					]
				const groups = []
				GROUP_DEFS.forEach(def => {
					const children = def.childKeys.map(k => modeMap[k]).filter(Boolean)
					if (children.length > 0) {
						groups.push({ key: def.key, label: this.$t(def.labelKey), children })
					}
				})
				if (this.rightPanelTab !== 'basic' && modeMap['packs']) {
					groups.push({ key: 'packs', label: this.$t('bet.modes.packs'), children: null, mode: modeMap['packs'] })
				}
				return groups
			},
			modeChoiceItems() {
				const items = []
				;(this.modeGroups || []).forEach(group => {
					if (group.children && group.children.length) {
						group.children.forEach(mode => {
							items.push({
								key: group.key + '-' + mode.key,
								groupKey: group.key,
								label: this.$t('bet.modes.' + mode.key),
								mode
							})
						})
						return
					}
					if (group.mode) {
						items.push({
							key: group.key,
							groupKey: group.key,
							label: group.label,
							mode: group.mode
						})
					}
				})
				return items
			},
			activeModeChoiceIndex() {
				const idx = this.modeChoiceItems.findIndex(item => item.mode && item.mode.key === this.activeMode.key)
				return idx >= 0 ? idx : 0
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

			/**
			 * 将当前玩法的 digitPattern 转换为字母提示字符串
			 * [2,1]   鈫?"AAB"
			 * [2,1,1] 鈫?"AABC"
			 * [1,1,1] 鈫?"ABC"
			 * [2,2]   鈫?"AABB"
			 * [3,1]   鈫?"AAAB"
			 */
			patternLetterHint() {
				const pattern = this.activeMode && this.activeMode.digitPattern
				if (!pattern || !pattern.length) return ''
				const sorted = [...pattern].sort((a, b) => b - a)
				let str = ''
				sorted.forEach((count, i) => {
					str += String.fromCharCode(65 + i).repeat(count)
				})
				return str
			},

			/**
			 */
			digitPatternHintText() {
				void this.__localeVersion
				const configKey = this.activeMode && this.activeMode.configKey
				if (configKey) {
					const key = 'bet.patternHint' + configKey
					const text = this.$t(key)
					if (text && text !== key) return text
				}
				return this.$t('bet.patternHintSame')
			},

			/**
			 */
			locksPermutations() {
				return this.getCurrentPermutationList()
			},

			locksPermRows() {
				const perms = this.locksPermutations
				if (!perms.length) return []
				const rows = []
				for (let i = 0; i < perms.length; i += 5) {
					rows.push(perms.slice(i, i + 5))
				}
				return rows
			},
			betModeSwitchCount() {
				return this.getCurrentPermutationCount() || this.activeMode.betCount || 0
			},

			/**
			 *
			 * 计算已填数字的频次分布和剩余空槽数，
			 * 用回溯判断是否仍能满足目标 digitPattern。
			 */
			validDigitsForSlot() {
				const pattern = this.activeMode && this.activeMode.digitPattern
				if (!pattern || !pattern.length) return null

				const positions = this.activeNumberPositions
				const idx = this.activeSlotIndex
				if (positions.indexOf(idx) === -1) return null

				const validSet = new Set()
				for (let d = 0; d <= 9; d++) {
					const hypo = [...this.selectedNumbers]
					hypo[idx] = d

					const freq = {}
					let remaining = 0
					positions.forEach((i) => {
						if (hypo[i] !== null) {
							freq[hypo[i]] = (freq[hypo[i]] || 0) + 1
						} else {
							remaining++
						}
					})

					if (this._canCompletePattern(Object.values(freq), remaining, pattern)) {
						validSet.add(d)
					}
				}
				return validSet
			},

			hasAdvancedModes() {
				const betCfg = this.normalizedGameBetConfig
				if (!betCfg.length) return false
				return betCfg.some(item => item.level === 'advanced')
			},
			isAllBetItemsSelected() {
				const items = this.activeMode.betItems
				if (!items || !items.length) return false
				return items.every(bi => this.selectedBetItemKeys.indexOf(bi.configKey) !== -1)
			},
			// Layout A 展示用：单双大小类按固定顺序排，其它保持原序
			sortedBetItems() {
				const items = this.activeMode.betItems
				if (!items || !items.length) return []
				const ORDER = ['SMALL', 'BIG', 'ODD', 'EVEN', 'SMALL_ODD', 'SMALL_EVEN', 'BIG_ODD', 'BIG_EVEN']
				const isAttr = ORDER.indexOf(items[0].configKey) !== -1
				if (!isAttr) return items
				return [...items].sort((a, b) => ORDER.indexOf(a.configKey) - ORDER.indexOf(b.configKey))
			},
			isSumMode() {
				const items = this.activeMode.betItems
				return this.activeMode.betStyle === 'type'
					&& !!items && items.length > 0 && !!items[0].children
			},
			sumIsNumeric() {
				if (!this.isSumMode) return false
				const ch = this.activeMode.betItems[0].children
				const k = ch ? Object.keys(ch)[0] : ''
				return /^(SUM|SPAN)_/.test(k)
			},
			sumActiveItem() {
				if (!this.isSumMode) return null
				const items = this.activeMode.betItems
				const n = this.selectedPositions.length
				if (n < 2) return null
				return items.find(bi => parseInt(bi.configKey, 10) === n) || null
			},
			sumDigitLabelPrefix() {
				if (this.activeMode.configKey === 'SPAN') return 'bet.spanDigit.'
				if (this.activeMode.configKey === 'SUM_BSOE') return 'bet.bsoeDigit.'
				return 'bet.sumDigit.'
			},
			// Layout C 椤堕儴鏍囬
			sumHeaderLabel() {
				if (this.activeMode.configKey === 'SPAN') return this.$t('bet.selectSpanValue')
				if (this.activeMode.configKey === 'SUM_BSOE') return this.$t('bet.selectBsoeValue')
				return this.$t('bet.selectSumValue')
			},
			isSumAttrMode() {
				const item = this.sumActiveItem
				if (!item || !item.children) return false
				const firstKey = Object.keys(item.children)[0]
				return !!firstKey && !/^(SUM|SPAN)_/.test(firstKey)
			},
			//  - 属性型（单双大小）：[{ value, attr:true, prizeRate }]，按固定顺序
			sumChildList() {
				const item = this.sumActiveItem
				if (!item || !item.children) return []
				const keys = Object.keys(item.children)
				const isAttr = keys.length > 0 && !/^(SUM|SPAN)_/.test(keys[0])
				if (isAttr) {
					const ORDER = ['SMALL', 'BIG', 'ODD', 'EVEN', 'SMALL_ODD', 'SMALL_EVEN', 'BIG_ODD', 'BIG_EVEN']
					return keys.map(k => ({
						value: k,
						attr: true,
						prizeRate: item.children[k].prizeRate
					})).sort((a, b) => ORDER.indexOf(a.value) - ORDER.indexOf(b.value))
				}
				return keys.map(k => ({
					value: k,
					num: parseInt(String(k).replace(/^(SUM|SPAN)_/, ''), 10),
					attr: false,
					prizeRate: item.children[k].prizeRate
				})).sort((a, b) => a.num - b.num)
			},
			sumSelectMin() {
				const item = this.sumActiveItem
				const min = Number(item && item.minSelectCount)
				return Number.isFinite(min) && min > 0 ? min : 1
			},
			sumSelectMax() {
				const listLen = this.sumChildList.length || 0
				const item = this.sumActiveItem
				const max = Number(item && item.maxSelectCount)
				if (Number.isFinite(max) && max > 0) return Math.min(max, listLen || max)
				return listLen || 1
			},
			selectableSumChildList() {
				return this.sumChildList.slice(0, this.sumSelectMax)
			},
			isAllSumSelected() {
				const list = this.selectableSumChildList
				if (!list.length) return false
				return list.every(c => this.sumSelectedKeys.indexOf(c.value) !== -1)
			},
			// ─── 定位选择 ─────────────────────────────────────
			isAttrBetItems() {
				const items = this.activeMode.betItems
				if (!items || !items.length || items[0].children) return false
				const ATTR = ['SMALL', 'BIG', 'ODD', 'EVEN', 'SMALL_ODD', 'SMALL_EVEN', 'BIG_ODD', 'BIG_EVEN']
				return ATTR.indexOf(items[0].configKey) !== -1
			},
			isPositionDan() {
				return this.activeMode.configKey === 'POSITION_DAN'
			},
			danMaxN() {
				const items = this.activeMode.betItems
				return items && items.length ? items.length : 4
			},
			danDigitMax() {
				const max = Number(this.activeMode.maxSelectCount)
				return Number.isFinite(max) && max > 0 ? Math.min(max, 10) : 10
			},
			danActiveBetItem() {
				if (!this.isPositionDan) return null
				const n = this.danPositions.length
				if (n < 1) return null
				return (this.activeMode.betItems || []).find(bi => String(bi.configKey).endsWith(n + 'D')) || null
			},
			danBetCount() {
				if (!this.danPositions.length) return 0
				let prod = 1
				for (const p of this.danPositions) {
					const c = this.danDigits[p].length
					if (c === 0) return 0
					prod *= c
				}
				return prod
			},
			danSelectedRows() {
				void this.__localeVersion
				return [...this.danPositions].sort((a, b) => a - b).map(idx => ({
					idx,
					label: this.$t('bet.posLabels.p' + (idx + 1)),
					digits: this.danDigits[idx]
				}))
			},
			danAllColumns() {
				void this.__localeVersion
				return [0, 1, 2, 3, 4].map(idx => ({
					idx,
					label: this.$t('bet.posLabels.p' + (idx + 1)),
					digits: this.danDigits[idx],
					active: this.danPositions.indexOf(idx) !== -1
				}))
			},
			isAdvTypeLayout() {
				return this.isSumMode || this.isDragonTiger || this.isPositionDan
					|| this.isNoPositionDan || this.isCompound || this.isDanTuo
					|| (this.activeMode.betStyle === 'type' && !!this.activeMode.betItems && this.activeMode.betItems.length > 0)
			},
			advHeaderLabel() {
				if (this.isSumMode) return this.sumHeaderLabel
				if (this.isDragonTiger) return this.$t('bet.dt.headerLabel')
				if (this.isPositionDan) return this.$t('bet.danSelectPos')
				if (this.isNoPositionDan) return this.$t('bet.unposSelect')
				if (this.isCompound) return this.$t('bet.compoundSelect', { min: this.compoundN, max: this.compoundMax })
				if (this.isDanTuo) return this.$t('bet.dtuoSelect')
				return this.$t('bet.selectBetItem')
			},
			currentRuleKey() {
				const m = this.activeMode
				if (m.key === 'packs') return 'packs'
				if (this.isCompound) return 'compound'
				if (this.isDanTuo) return 'dantuo'
				if (this.isPositionDan) return 'positionDan'
				if (this.isNoPositionDan) return 'noPositionDan'
				if (this.isDragonTiger) return 'dragonTiger'
				if (this.isSumMode) {
					if (m.configKey === 'SPAN') return 'span'
					if (m.configKey === 'SUM_BSOE') return 'sumBsoe'
					return 'sum'
				}
				if (this.isAttrBetItems) return 'positionBsoe'
				if (m.allowBetModeSwitch) return 'locks'
				if (m.betStyle === 'type' && m.betItems && m.betItems.length) {
					const key = String(m.configKey || m.playCode || m.key || '').toUpperCase()
					if (key === 'PAIR' || key.indexOf('PAIR_') === 0 || key.indexOf('TWO_PAIR') === 0) return 'duizi'
					if (key === 'STRAIGHT' || key.indexOf('STRAIGHT_') === 0) return 'shunzi'
					if (key === 'PATTERN_COMBO' || key.indexOf('BAO_ZI') === 0 || key.indexOf('SAN_TIAO') === 0 || key.indexOf('SI_TIAO') === 0) return 'baozi'
					return 'baozi'
				}
				return ''
			},
			// ─── 胆拖 ─────────────────────────────────────────
			isDanTuo() {
				return this.activeMode.configKey === 'DAN_TUO' && this.activeMode.digitCount != null
			},
			dtuoN() { return this.activeMode.digitCount || 0 },
			dtuoMinDan() { return this.activeMode.minDanCount || 1 },
			dtuoMaxDan() { return this.activeMode.maxDanCount || 1 },
			// 上限为 1 时只显示「1」，有区间才显示「1-2」这类
			dtuoDanRangeText() {
				return this.dtuoMinDan === this.dtuoMaxDan ? String(this.dtuoMaxDan) : `${this.dtuoMinDan}-${this.dtuoMaxDan}`
			},
			dtuoMaxTuo() { return this.activeMode.maxTuoCount || 9 },
			dtuoDanRepeatable() { return this.activeMode.danRepeatable !== false },
			dtuoTuoNeed() { return Math.max(this.dtuoN - this.dtuoDan.length, 0) },
				// 每个数字作为胆码出现的次数
			dtuoDanCountMap() {
				const m = {}
				this.dtuoDan.forEach(d => { m[d] = (m[d] || 0) + 1 })
				return m
			},
			dtuoBetCount() {
				if (!this.isDanTuo) return 0
				const N = this.dtuoN
				const danCount = this.dtuoDan.length
				const tuoCount = this.dtuoTuo.length
				if (danCount < this.dtuoMinDan || danCount > this.dtuoMaxDan) return 0
				const need = N - danCount
				if (need < 1 || tuoCount < need) return 0
				const c = this._nCr(tuoCount, need)
				let denom = 1
				Object.values(this.dtuoDanCountMap).forEach(k => { denom *= this._fact(k) })
				const arrangements = this._fact(N) / denom
				return Math.round(c * arrangements)
			},
			// ─── 不定位胆 ─────────────────────────────────────
			isNoPositionDan() {
				return this.activeMode.configKey === 'NO_POSITION_DAN'
			},
			// 档位列表 [{ n, configKey, prizeRate, mpPrizeRate }]，n 取自 UNPOS_{n}D
			unposTiers() {
				if (!this.isNoPositionDan) return []
				return (this.activeMode.betItems || []).map(bi => ({
					n: parseInt(String(bi.configKey).replace(/\D/g, ''), 10) || 0,
					configKey: bi.configKey,
					prizeRate: bi.prizeRate,
					mpPrizeRate: bi.mpPrizeRate
				})).sort((a, b) => a.n - b.n)
			},
			unposActiveItem() {
				return this.unposTiers.find(t => t.n === this.unposN) || null
			},
			// 注数 = C(K, N)
			unposBetCount() {
				return this._nCr(this.unposDigits.length, this.unposN)
			},
			unposDigitMax() {
				const max = Number(this.activeMode.maxSelectCount)
				return Number.isFinite(max) && max > 0 ? Math.min(max, 10) : 10
			},
			// ─── 复式 ─────────────────────────────────────────
			isCompound() {
				return this.activeMode.configKey === 'COMPOUND'
					&& this.activeMode.minSelectCount != null
			},
			compoundN() {
				return this.activeMode.minSelectCount || 0
			},
			compoundMax() {
				return this.activeMode.maxSelectCount || 9
			},
			compoundPermutations() {
				if (!this.isCompound) return []
				const n = this.compoundN
				if (this.compoundDigits.length < n) return []
				const digits = [...this.compoundDigits].sort((a, b) => a - b)
				return this._generateArrangements(digits, n)
			},
			locksPermsCapped() {
				return this.locksPermutations.slice(0, 200)
			},
			showPermutationPanel() {
				return this.activeMode.showGroup
					&& this.activeMode.key !== 'packs'
					&& this.isPermutationMode(this.activeMode)
			},
			// 胆拖：全部「含胆码」的直选排列（胆码 + 从拖码取 need 个的组合，再各自全排列）
			dtuoPermutations() {
				if (!this.isDanTuo) return []
				const N = this.dtuoN
				const dan = this.dtuoDan
				const tuo = this.dtuoTuo
				if (dan.length < this.dtuoMinDan || dan.length > this.dtuoMaxDan) return []
				const need = N - dan.length
				if (need < 1 || tuo.length < need) return []
				const out = []
				this._combinations(tuo, need).forEach(combo => {
					this._generatePermutations(dan.concat(combo)).forEach(p => out.push(p))
				})
				return out
			},
			dtuoPermsCapped() {
				return this.dtuoPermutations.slice(0, 200)
			},
			positionDanPermutations() {
				if (!this.isPositionDan || !this.danBetCount) return []
				const rows = this.danSelectedRows
					.filter(row => Array.isArray(row.digits) && row.digits.length)
					.map(row => ({
						position: Number(row.idx),
						digits: [...row.digits].sort((a, b) => a - b)
					}))
					.sort((a, b) => a.position - b.position)
				if (!rows.length) return []
				const perms = []
				const current = ['X', 'X', 'X', 'X', 'X']
				const build = (idx) => {
					if (idx >= rows.length) {
						perms.push([...current])
						return
					}
					const row = rows[idx]
					const pos = Math.max(0, Math.min(4, row.position))
					row.digits.forEach((digit) => {
						current[pos] = digit
						build(idx + 1)
						current[pos] = 'X'
					})
				}
				build(0)
				return perms
			},
			positionDanPermsCapped() {
				return this.positionDanPermutations.slice(0, 200)
			},
			noPositionDanPermutations() {
				if (!this.isNoPositionDan || !this.unposN || this.unposDigits.length < this.unposN) return []
				return this._combinations([...this.unposDigits].sort((a, b) => a - b), this.unposN)
			},
			noPositionDanPermsCapped() {
				return this.noPositionDanPermutations.slice(0, 200)
			},
			switchPerms() {
				return this.getCurrentPermutationList()
			},
			switchPermsCapped() {
				return this.switchPerms
			},
			// ─── 龙虎 ─────────────────────────────────────────
			isDragonTiger() {
				const items = this.activeMode.betItems
				return this.activeMode.configKey === 'DRAGON_TIGER'
					&& !!items && items.length > 0 && items[0].configKey === 'DRAGON'
			},
			dtIsCustom() {
				return this.isDragonTiger && this.activeMode.key === 'CUSTOM_POSITION'
			},
			dtCells() {
				void this.__localeVersion
				const cells = []
				for (let i = 0; i < 5; i++) {
					if (!this.dtIsCustom && i === 2) {
						cells.push({ vs: true, key: 'vs' })
						continue
					}
					const side = this.dtDragonPositions.indexOf(i) !== -1 ? 'dragon'
						: this.dtTigerPositions.indexOf(i) !== -1 ? 'tiger' : null
					cells.push({
						vs: false,
						key: 'p' + i,
						idx: i,
						label: this.$t('bet.posLabels.p' + (i + 1)),
						side,
						disabled: !this.dtIsCustom && side === null
					})
				}
				return cells
			},
			// 龙虎定位是否就绪（自选需龙虎各≥1位；固定恒就绪）
			dtPositionReady() {
				if (!this.isDragonTiger) return true
				if (this.dtIsCustom) {
					return this.dtDragonPositions.length >= 1 && this.dtTigerPositions.length >= 1
				}
				return true
			},
			requiredPositionCount() {
				if (this.isSumMode) return 0
				if (this.isAttrBetItems) return 1
				return 0
			},
			needsPositionSelect() {
				return this.isSumMode || this.isAttrBetItems
			},
			numberPositionCount() {
				return Math.max(0, Math.min(5, Number(this.activeMode && this.activeMode.count) || 0))
			},
			flexiblePositionPlay() {
				return isFlexiblePositionPlay(this.activeMode)
			},
			needsNumberPositionSelect() {
				if (this.flexiblePositionPlay) return this.showNumberPositionSelect
				return this.isNumberPositionSelectMode(this.activeMode) && this.numberPositionCount < 5
			},
			showNumberPositionSelect() {
				return this.isNumberPositionSelectMode(this.activeMode)
			},
			// Par Inicial / Par Final / Inicial / Final: posiciones fijas, solo lectura
			showFixedPositionDisplay() {
				const key = String(this.activeMode && this.activeMode.configKey || '').toUpperCase()
				if (isSelectablePositionPlay(this.activeMode)) return false
				return ['PAR_INICIAL', 'INICIAL'].indexOf(key) !== -1
			},
			numberPositionLocked() {
				if (this.flexiblePositionPlay) return false
				return this.showNumberPositionSelect && this.numberPositionCount >= 5
			},
			activeNumberPositions() {
				if (this.showNumberPositionSelect) {
					return [...this.selectedPositions]
						.map(n => Number(n))
						.filter(n => Number.isFinite(n) && n >= 0 && n < 5)
						.sort((a, b) => a - b)
				}
				const startIdx = Math.max(0, (this.activeMode.startPos || 1) - 1)
				const count = this.numberPositionCount
				const positions = []
				for (let i = 0; i < count; i++) {
					const pos = startIdx + i
					if (pos >= 0 && pos < 5) positions.push(pos)
				}
				return positions
			},
			isNumberPositionReady() {
				if (this.flexiblePositionPlay) return this.activeNumberPositions.length >= 1
				if (!this.needsNumberPositionSelect) return true
				return this.activeNumberPositions.length === this.numberPositionCount
			},
			isMultiPosition() {
				return this.isAttrBetItems
			},
			positionBoxes() {
				void this.__localeVersion
				const boxes = []
				for (let i = 0; i < 5; i++) {
					boxes.push({ idx: i, label: this.$t('bet.posLabels.p' + (i + 1)) })
				}
				return boxes
			},
			isPositionReady() {
				if (!this.needsPositionSelect) return true
				if (this.isSumMode) {
					return this.selectedPositions.length >= 2 && !!this.sumActiveItem
				}
				if (this.isMultiPosition) return this.selectedPositions.length >= 1
				return this.selectedPositions.length === this.requiredPositionCount
			},
			/**
			 */
			packsQuantityList() {
				void this.__localeVersion
				const PACKS_KEY_MAP = [
					{ configKey: 'DIRECTA_5', key: 'direct5' },
					{ configKey: 'DIRECTA_4', key: 'direct4' },
					{ configKey: 'DIRECTA_3', key: 'direct3' },
					{ configKey: 'PAR_INICIAL', key: 'front2' },
					{ configKey: 'PAR_FINAL',   key: 'back2' },
					{ configKey: 'INICIAL',     key: 'first1' },
					{ configKey: 'FINAL',       key: 'last1' }
				]
				const pack = this.getPackModeConfig()
				const components = (pack && pack.components) || {}
				const prizeMap = (pack && pack.children) || {}
				return PACKS_KEY_MAP
					.filter(m => components[m.configKey] != null && prizeMap[m.configKey])
					.map(m => {
						const minQty = Math.max(1, Number(components[m.configKey]) || 1)
						const qty = Math.max(minQty, Number(this.packsQuantities[m.configKey]) || minQty)
						return {
							configKey: m.configKey,
							label: this.$t('bet.modes.' + m.key),
							qty,
							minQty,
							prizeRate: Number((prizeMap[m.configKey] || {}).prizeRate) || 0,
							mpPrizeRate: Number((prizeMap[m.configKey] || {}).mpPrizeRate) || 0
						}
					})
			},
			packsQuantityCol1() {
				const DIRECTA = ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3']
				return this.packsQuantityList.filter(item => DIRECTA.includes(item.configKey))
			},
			packsQuantityCol2() {
				const DIRECTA = ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3']
				return this.packsQuantityList.filter(item => !DIRECTA.includes(item.configKey))
			},
			quickPickVisible() {
				return this.quickPickList.slice(0, this.quickPickVisibleCount)
			},
			quickPickHasMore() {
				return this.quickPickList.length > this.quickPickVisibleCount
			},
			activeLimits() {
				if (this.isSumMode) {
					const it = this.sumActiveItem || (this.activeMode.betItems && this.activeMode.betItems[0])
					return this._limitsFrom(it)
				}
				return this._limitsFrom(this.activeMode)
			},
			amountDecDisabled() {
				return this.unitPrice <= this.activeLimits.minBet
			},
			amountIncDisabled() {
				const max = this.activeLimits.maxBet
				return max != null && this.unitPrice >= max
			},
			mpDecDisabled() {
				return this.mpAmount <= 0
			},
			mpIncDisabled() {
				return this.mpAmount >= this.mpAmountConfig.max
			},

			canAdd() {
				if (this.isPositionDan) {
					return this.danPositions.length >= 1 && this.danBetCount > 0
				}
				if (this.isNoPositionDan) {
					return this.unposN >= 1 && this.unposBetCount > 0
				}
				if (this.isDanTuo) {
					return this.dtuoBetCount > 0
				}
				if (this.isCompound) {
					return this.compoundDigits.length >= this.compoundN
				}
				// 龙虎：定位就绪（自选需龙虎各≥1位）+ 至少选中一个投注项
				if (this.isDragonTiger) {
					return this.dtPositionReady && this.selectedBetItemKeys.length > 0
				}
				if (this.isSumMode) {
					return this.isPositionReady && this.sumSelectedKeys.length >= this.sumSelectMin
				}
				if (this.activeMode.betStyle === 'type') {
					// 若有 betItems，必须至少选中一项；单双大小还需选满定位
					if (this.activeMode.betItems && this.activeMode.betItems.length) {
						return this.isPositionReady && this.selectedBetItemKeys.length > 0
					}
					return true
				}
				if (!this.isNumberPositionReady) return false
				const positions = this.activeNumberPositions
				for (let i = 0; i < positions.length; i++) {
					if (this.selectedNumbers[positions[i]] === null) return false
				}
				return true
			},
			totalAmount() {
				return this.betSlip.reduce((sum, bet) => {
					let qty = 1
					if (bet.isPacks && !bet.mergeMode) qty = bet.packsTotalQty || 1
					else if (bet.isLocks) qty = bet.mergeMode ? 1 : (bet.locksPermCount || 1)
					else if (bet.isDan && bet.danBetCount) qty = bet.mergeMode ? 1 : bet.danBetCount
					else if (bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length) qty = bet.sumSelectedKeys.length
					else if (bet.isTypeBet && bet.betItemKeys && bet.betItemKeys.length) qty = bet.betItemKeys.length * (bet.positions && bet.positions.length ? bet.positions.length : 1)
					return sum + (bet.price + (bet.mpAmount || 0)) * qty
				}, 0).toFixed(2)
			},
			grandTotalAmount() {
				const sessions = Math.max(this.selectedKeys.length, 1)
				return (Number(this.totalAmount || 0) * sessions).toFixed(2)
			},
			// 当前单注总额
			singleBetCost() {
				const base = this.unitPrice + (this.mpAmount || 0)
				if (this.activeMode.key === 'packs' && !(this.activeMode.allowBetModeSwitch && this.packsMergeMode)) {
					return base * (this.packsTotal || 1)
				}
				if (this.isDanTuo) {
					return base * (this.locksMergeMode ? 1 : (this.dtuoBetCount || 0))
				}
				if (this.isPositionDan) {
					return base * (this.locksMergeMode ? 1 : (this.danBetCount || 0))
				}
				if (this.isNoPositionDan) {
					return base * (this.locksMergeMode ? 1 : (this.unposBetCount || 0))
				}
				if (this.isPermutationMode(this.activeMode) && this.activeMode.key !== 'packs' && !this.locksMergeMode) {
					return base * (this.getCurrentPermutationCount() || this.activeMode.betCount || 1)
				}
				if (this.isSumMode && this.sumSelectedKeys.length > 0) {
					return base * this.sumSelectedKeys.length
				}
				if (this.activeMode.betStyle === 'type' && this.selectedBetItemKeys.length > 0) {
					const posMul = this.isMultiPosition ? Math.max(this.selectedPositions.length, 1) : 1
					return base * this.selectedBetItemKeys.length * posMul
				}
				return base
			},
			// 机选全部注总额
			quickPickBetCost() {
				return this.singleBetCost * this.quickPickList.length
			},
			currentPrizePreview() {
				const rates = this.getCurrentPrizePreviewRates()
				const positions = isPositionScaledPrizePlay(this.activeMode) ? this.activeNumberPositions : null
				const baseRate = direct5PrizeRateForPositions(rates.baseRate, positions)
				if (!baseRate) return null
				const basePrize = Number(this.unitPrice || 0) * baseRate
				const mpRate = direct5PrizeRateForPositions(rates.mpRate, positions)
				const showMp = Number(this.mpAmount || 0) > 0
					&& this.activeMode.mpStatus !== false
					&& mpRate > 0
				const mpPrize = showMp ? Number(this.mpAmount || 0) * mpRate : 0
				const totalPrize = basePrize + mpPrize
				const basePercent = totalPrize > 0 ? Math.max(0, Math.min(100, (basePrize / totalPrize) * 100)) : 100
				const mpPercent = showMp ? Math.max(0, 100 - basePercent) : 0
				const basePercentText = Math.round(basePercent) + '%'
				const mpPercentText = Math.round(mpPercent) + '%'
				return {
					total: this.formatPrizePreviewAmount(totalPrize),
					basePrize: this.formatPrizePreviewAmount(basePrize),
					mpPrize: this.formatPrizePreviewAmount(mpPrize),
					baseRate: this.formatPrizePreviewRate(baseRate),
					mpRate: this.formatPrizePreviewRate(mpRate),
					wagerAmount: this.formatPrizePreviewAmount(Number(this.unitPrice || 0)),
					basePercent: basePercent.toFixed(2),
					mpPercent: mpPercent.toFixed(2),
					basePercentText,
					mpPercentText,
					showMp
				}
			},
			reversedBetSlip() {
				return [...this.betSlip].reverse()
			},
			/**
			 */
			mpAmountConfig() {
				const lim = this.activeLimits
				// MP 上限 = min(配置 MP 上限, 当前投注金额)；MP 不能大于投注金额
				let max = this.unitPrice
				if (lim.maxMp != null) max = Math.min(max, lim.maxMp)
				return {
					min: lim.minMp || 0,
					max,
					step: lim.stepMp || 1
				}
			},
			mpHowToWin() {
				void this.__localeVersion
				const raw = this.$t('bet.mpInfoSec3Desc')
				return `<div style="color:rgba(var(--th-tx-rgb), 0.75);font-size:13px;line-height:1.8">${raw}</div>`
			},
			mpPrizesDesc() {
				void this.__localeVersion
				const raw = this.$t('bet.mpInfoSec4Desc')
				return `<div style="color:rgba(var(--th-tx-rgb), 0.75);font-size:13px;line-height:1.8">${raw}</div>`
			},
			mpModeDiff() {
				void this.__localeVersion
				const raw = this.$t('bet.mpInfoSec6Desc')
				return `<div style="color:rgba(var(--th-tx-rgb), 0.75);font-size:13px;line-height:1.8">${raw}</div>`
			},
			/**
			 */
			mpPrizeTable() {
				void this.__localeVersion
				const ORDER = ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3', 'PAR_INICIAL', 'PAR_FINAL', 'INICIAL', 'FINAL']
				const fmt = (n) => '$' + Number(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
				const modes = this.modeList || []
				return ORDER
					.map(key => modes.find(m => m.configKey === key))
					.filter(Boolean)
					.map(mode => {
						const baseRate = Number(mode.prizeRate || 0)
						const mpRate = Number(mode.mpPrizeRate || 0)
						return [
							mode.label || mode.configKey,
							fmt(baseRate),
							fmt(mpRate),
							fmt(baseRate + mpRate)
						]
					})
			}
		},

		onLoad(options) {
			this._pageOptions = options || {}
			this.bootstrapBetPage()
		},

		mounted() {
			console.log('[BET] mounted, $refs.gl =', this.$refs.gl, '| GlobalLoading in $options.components =', !!this.$options.components.GlobalLoading)
			this.bootstrapBetPage()
			const initKey = this.selectedKeys[0] || (this.sessions[0] && this.sessions[0].key)
			if (initKey) this.scrollTabIntoView(initKey, false)
		},

		onUnload() {
			this.teardownBetPage()
		},

		beforeDestroy() {
			this.teardownBetPage()
		},

		methods: {
			bootstrapBetPage() {
				if (this._bootstrapped) return
				this._bootstrapped = true

				// 订阅游戏投注配置（驱动右侧玩法面板）
				this._unsubBetConfig = subscribeGameBetConfig((cfg) => {
					this.gameBetConfig = cfg
				})

				const options = this._pageOptions || {}
				this.pendingBetPrefill = this.parseBetPrefillOptions(options)
				this.pendingLiveFollowPrefill = this.readLiveFollowPrefill(options)
				this.pendingModeFocus = this.parseModeFocusOptions(options)
				if (this.pendingLiveFollowPrefill && this.pendingLiveFollowPrefill.submitItem) {
					const item = this.pendingLiveFollowPrefill.submitItem
					this.pendingModeFocus = {
						...(this.pendingModeFocus || {}),
						tab: this.getLiveFollowTab(item),
						mode: this.getLiveFollowModeParam(item)
					}
				}
				if (options.session) {
					const found = this.sessions.find(s => s.key === options.session)
					if (found) {
						this.activeSession = found
						this.selectedKeys = [found.key]
					}
				}
				this.applyBetPrefillFromOptions()
				this.$nextTick(() => {
					const focused = this.applyModeFocusFromOptions()
					if (!focused) {
						this.ensureDefaultModeSelected()
						this.$nextTick(() => this.applyLiveFollowPrefill())
					}
				})
				this.loadSchedule()
				this.startCountdownTimer()
			},

			teardownBetPage() {
				if (this._unsubBetConfig) {
					this._unsubBetConfig()
					this._unsubBetConfig = null
				}
				this.stopCountdownTimer()
			},
			startCountdownTimer() {
				if (this.countdownTimer) return
				this.countdownNow = Date.now()
				this.countdownTimer = setInterval(() => {
					this.countdownNow = Date.now()
					this.checkActiveSessionCutoff()
				}, 1000)
			},
			stopCountdownTimer() {
				if (!this.countdownTimer) return
				clearInterval(this.countdownTimer)
				this.countdownTimer = null
			},
			formatCountdown(seconds) {
				const safe = Math.max(0, Number(seconds) || 0)
				const mm = String(Math.floor(safe / 60)).padStart(2, '0')
				const ss = String(safe % 60).padStart(2, '0')
				return `${mm}:${ss}`
			},
			checkActiveSessionCutoff() {
				const session = this.activeSession
				if (!session || !session.key) return
				const drawTimeMs = Number(session.drawTimeMs || 0)
				if (!drawTimeMs || drawTimeMs > this.countdownNow) return
				if (this.cutoffHandledKey === session.key || this.cutoffRefreshing) return
				this.handleActiveSessionCutoff(session)
			},
			handleActiveSessionCutoff(session) {
				this.cutoffHandledKey = session.key
				this.cutoffRefreshing = true
				this.showTip(this.$t('bet.sessionClosed'), 'info', 1200)
				setTimeout(() => {
					queryOpenDrawSchedule()
						.then((list) => {
							setDrawScheduleCache(list)
							this.ignoreOptionSessionOnce = true
							this.applyScheduleData(list, Date.now(), {
								expiredKey: session.key,
								preferNext: true
							})
							const changed = this.activeSession && this.activeSession.key !== session.key
							this.showTip(changed ? this.$t('bet.sessionClosedSwitched') : this.$t('bet.sessionClosedRetry'), changed ? 'success' : 'info', 1800)
						})
						.catch(() => {
							this.showTip(this.$t('bet.sessionClosedRefresh'), 'info', 1800)
						})
						.finally(() => {
							this.cutoffRefreshing = false
						})
				}, 900)
			},
			ensureDefaultModeSelected() {
				if (this.defaultModeInitialized || this.pendingBetPrefill) return
				const groups = this.modeGroups || []
				const firstGroup = groups.find(group => group && ((group.children && group.children.length) || group.mode))
				if (!firstGroup) return
				const firstMode = firstGroup.children && firstGroup.children.length ? firstGroup.children[0] : firstGroup.mode
				if (!firstMode) return
				this.selectMode(firstMode)
			},
			goBack() {
				if (this.embedded) {
					this.$emit('back-home')
					return
				}
				uni.reLaunch({ url: '/home' })
			},
			parseBetPrefillOptions(options) {
				const rawNumbers = String((options && options.numbers) || '').replace(/\D/g, '').slice(0, 5)
				if (rawNumbers.length !== 5) return null
				return {
					numbers: rawNumbers.split('').map((n) => Number(n)),
					mp: String((options && options.mp) || '') === '1'
				}
			},
			readLiveFollowPrefill(options) {
				if (!options || String(options.liveFollow || '') !== '1') return null
				try {
					const payload = uni.getStorageSync('LIVE_BET_FOLLOW_PREFILL')
					uni.removeStorageSync('LIVE_BET_FOLLOW_PREFILL')
					if (!payload || !payload.bet || !payload.bet.submitItem) return null
					return payload.bet
				} catch (e) {
					return null
				}
			},
			getLiveFollowTab(item) {
				const code = String((item && item.playCode) || '').toUpperCase()
				const advancedCodes = [
					'SUM',
					'SPAN',
					'POSITION_BSOE',
					'SUM_BSOE',
					'PAIR',
					'PATTERN_COMBO',
					'STRAIGHT',
					'DRAGON_TIGER',
					'COMPOUND',
					'POSITION_DAN',
					'NO_POSITION_DAN',
					'DAN_TUO'
				]
				return advancedCodes.indexOf(code) !== -1 ? 'advanced' : 'basic'
			},
			getLiveFollowModeParam(item) {
				const playCode = String((item && item.playCode) || '')
				const modeKey = String((item && item.modeKey) || '')
				const configCodeMap = {
					positionBsoe: 'POSITION_BSOE',
					sumBsoe: 'SUM_BSOE',
					positionDan: 'POSITION_DAN',
					noPositionDan: 'NO_POSITION_DAN',
					danTuo: 'DAN_TUO'
				}
				if (configCodeMap[modeKey]) return configCodeMap[modeKey]
				if (playCode === 'POSITION_DAN') return playCode
				if (playCode === 'NO_POSITION_DAN') return playCode
				if (modeKey.indexOf('_') !== -1) return modeKey
				if (playCode.indexOf('_') !== -1) return playCode
				return modeKey || playCode || (item && item.basePrizeRef) || ''
			},
			parseModeFocusOptions(options) {
				const tab = String((options && (options.tab || options.rightTab)) || '').trim()
				const mode = String((options && (options.mode || options.modeKey)) || '').trim()
				const group = String((options && options.group) || '').trim()
				if (!tab && !mode && !group) return null
				return { tab, mode, group }
			},
			applyModeFocusFromOptions() {
				const focus = this.pendingModeFocus
				if (!focus) return false
				if (focus.tab && focus.tab !== this.rightPanelTab) {
					this.rightPanelTabSlideClass = focus.tab === 'advanced' ? 'right-tab-slide-left' : 'right-tab-slide-right'
					this.rightPanelTab = focus.tab
					this.rightPanelTabAnimKey++
					this.rightPanelScrollAnimate = false
					this.rightPanelScrollTop = 0
				}
				this.$nextTick(() => {
					const targetMode = this.findModeByFocus(focus)
					if (targetMode) {
						this.selectMode(targetMode)
						this.pendingModeFocus = null
						this.$nextTick(() => this.applyLiveFollowPrefill())
					} else if (focus.group) {
						this.expandFocusGroup(focus.group)
						if (!focus.mode) this.pendingModeFocus = null
					} else if (!focus.mode) {
						this.ensureDefaultModeSelected()
						this.pendingModeFocus = null
					}
				})
				return true
			},
			findModeByFocus(focus) {
				if (!focus || !focus.mode) return null
				const target = String(focus.mode).toLowerCase()
				if (target === 'packs' || target === 'pack') {
					return this.modeList.find((mode) => mode.key === 'packs' || mode.configKey === 'PACKS') || null
				}
				return this.modeList.find((mode) => {
					return String(mode.key || '').toLowerCase() === target ||
						String(mode.configKey || '').toLowerCase() === target ||
						String(mode.basePrizeRef || '').toLowerCase() === target
				}) || null
			},
			expandFocusGroup(groupKey) {
				Object.keys(this.expandedGroupKeys).forEach(k => {
					this.$set(this.expandedGroupKeys, k, false)
				})
				if (groupKey) this.$set(this.expandedGroupKeys, groupKey, true)
			},
			applyBetPrefillFromOptions() {
				const prefill = this.pendingBetPrefill
				if (!prefill || !Array.isArray(prefill.numbers) || prefill.numbers.length !== 5) return
				if (!this.modeList || !this.modeList.length) return

				const direct5Mode = this.modeList.find((mode) => mode.configKey === 'DIRECTA_5') || this.modeList.find((mode) => mode.key === 'direct5')
				if (direct5Mode && this.activeMode.key !== direct5Mode.key) {
					this.selectMode(direct5Mode)
				}

				this.activePickTab = 'manual'
				this.selectedNumbers = prefill.numbers.map((n) => Number.isFinite(n) ? n : null)
				this.activeSlotIndex = 4

				if (prefill.mp && this.activeMode.mpStatus !== false) {
					const { max, step } = this.mpAmountConfig
					const next = Math.min(max, step)
					this.mpAmount = next > 0 ? next : 0
					this.mpAmountStr = String(this.mpAmount)
				} else {
					this.mpAmount = 0
					this.mpAmountStr = '0'
				}

				this.pendingBetPrefill = null
				this.showTip(this.$t('bet.liveFollow.luckyFilled'), 'success', 1200)
			},

			/**
			 */
			applyLiveFollowPrefill() {
				const prefill = this.pendingLiveFollowPrefill
				if (!prefill || !prefill.submitItem || !this.modeList || !this.modeList.length) return false
				const item = prefill.submitItem

				const targetMode = this.findModeByFocus({
					mode: this.getLiveFollowModeParam(item)
				})
				if (targetMode && this.activeMode.key !== targetMode.key) {
					this.selectMode(targetMode)
				}

				this.activePickTab = 'manual'
				this.unitPrice = Number(item.unitAmount || this.activeLimits.minBet || 1)
				this.unitPriceStr = String(this.unitPrice)
				if (item.mpAuto && this.activeMode.mpStatus !== false) {
					const { max, step } = this.mpAmountConfig
					const nextMp = Math.min(max, step)
					this.mpAmount = nextMp > 0 ? nextMp : 0
				} else {
					this.mpAmount = Number(item.mpAmount || 0)
				}
				this.mpAmountStr = String(this.mpAmount)
				this.packsMergeMode = !!(this.activeMode.allowBetModeSwitch && item.mergeMode)
				this.locksMergeMode = !!item.mergeMode

				if (Array.isArray(item.positions)) {
					this.selectedPositions = item.positions.map(n => Number(n)).filter(n => Number.isFinite(n))
				}
				if (Array.isArray(item.selectedKeys)) {
					this.selectedBetItemKeys = [...item.selectedKeys]
					this.sumSelectedKeys = [...item.selectedKeys].slice(0, this.sumSelectMax)
				}
				if (item.sumItemKey) {
					this.sumActiveItemKey = item.sumItemKey
				}
				if (Array.isArray(item.dragonPositions)) {
					this.dtDragonPositions = item.dragonPositions.map(n => Number(n)).filter(n => Number.isFinite(n))
				}
				if (Array.isArray(item.tigerPositions)) {
					this.dtTigerPositions = item.tigerPositions.map(n => Number(n)).filter(n => Number.isFinite(n))
				}
				if (Array.isArray(item.unposDigits)) {
					this.unposDigits = item.unposDigits.map(n => Number(n)).filter(n => Number.isFinite(n))
				}
				if (item.unposN != null) {
					this.unposN = Number(item.unposN) || this.unposN
				}
				if (Array.isArray(item.danDigits)) {
					this.dtuoDan = item.danDigits.map(n => Number(n)).filter(n => Number.isFinite(n))
				}
				if (Array.isArray(item.tuoDigits)) {
					this.dtuoTuo = item.tuoDigits.map(n => Number(n)).filter(n => Number.isFinite(n))
				}
				if (Array.isArray(item.danRows)) {
					const rows = [[], [], [], [], []]
					const positions = []
					item.danRows.forEach(row => {
						const pos = Number(row.position)
						if (!Number.isFinite(pos) || pos < 0 || pos > 4) return
						positions.push(pos)
						rows[pos] = Array.isArray(row.digits)
							? row.digits.map(n => Number(n)).filter(n => Number.isFinite(n))
							: []
					})
					this.danPositions = positions
					this.danDigits = rows
				}
				if (item.packsQuantities && typeof item.packsQuantities === 'object') {
					Object.keys(this.packsQuantities).forEach((key) => {
						if (item.packsQuantities[key] != null) {
							this.$set(this.packsQuantities, key, Number(item.packsQuantities[key]) || 1)
						}
					})
				}

				this.applyLiveFollowNumbers(item)
				this.pendingLiveFollowPrefill = null
				this.showTip(prefill.source === 'lucky' ? this.$t('bet.liveFollow.luckyFilled') : this.$t('bet.liveFollow.followFilled'), 'success', 1200)
				return true
			},
			applyLiveFollowNumbers(item) {
				const nums = Array.isArray(item.numbers)
					? item.numbers.map(n => Number(n)).filter(n => Number.isFinite(n))
					: []
				if (!nums.length) return

				if (this.isCompound) {
					this.compoundDigits = [...new Set(nums)].sort((a, b) => a - b)
					return
				}

				const next = [null, null, null, null, null]
				const positions = this.activeNumberPositions
				const count = positions.length || nums.length
				const fill = nums.slice(0, count)
				fill.forEach((n, idx) => {
					const pos = positions[idx]
					if (pos >= 0 && pos < next.length) next[pos] = n
				})

				if (this.activeMode.key === 'packs' && nums.length >= 5) {
					nums.slice(0, 5).forEach((n, idx) => { next[idx] = n })
				}
				this.selectedNumbers = next
				this.focusFirstAvailableNumberSlot()
			},
			selectSession(s) {
				const idx = this.selectedKeys.indexOf(s.key)
				if (idx !== -1) {
					if (this.selectedKeys.length <= 1) {
					this.showTip(this.$t('bet.atLeastOneSession'), 'info', 1500)
					return
				}
					this.selectedKeys.splice(idx, 1)
					if (this.activeSession.key === s.key) {
						const next = this.sessions.find(s2 => this.selectedKeys.indexOf(s2.key) !== -1)
						if (next) {
							this.activeSession = next
							this.cutoffHandledKey = ''
						}
					}
				} else {
					this.selectedKeys.push(s.key)
					this.activeSession = s
					this.cutoffHandledKey = ''
					this.scrollTabIntoView(s.key)
				}
			},

			toggleSelectAllBetItems() {
				const items = this.activeMode.betItems
				if (!items || !items.length) return
				if (this.isAllBetItemsSelected) {
					this.selectedBetItemKeys = []
				} else {
					this.selectedBetItemKeys = items.map(bi => bi.configKey)
				}
			},

			/**
			 * 切换 betItem 选中状态（多选）
			 */
			toggleBetItem(configKey) {
				const idx = this.selectedBetItemKeys.indexOf(configKey)
				if (idx !== -1) {
					this.selectedBetItemKeys.splice(idx, 1)
				} else {
					this.selectedBetItemKeys.push(configKey)
				}
			},

			selectSumItem(key) {
				this.sumActiveItemKey = key
				this.sumSelectedKeys = []
				this.selectedPositions = this.defaultPositionsFor(parseInt(key, 10) || 0)
				this.sumDropdownOpen = false
			},
			defaultPositionsFor(n) {
				if (!n || n < 1) return []
				const arr = []
				for (let i = 5 - n; i <= 4; i++) arr.push(i)
				return arr
			},
			isNumberPositionSelectMode(mode = this.activeMode) {
				const configKey = String(mode && mode.configKey || '').toUpperCase()
				return ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3', 'PAR_INICIAL', 'PAR_FINAL', 'FINAL'].indexOf(configKey) !== -1
					|| isSelectablePositionPlay(mode)
					|| configKey.indexOf('LOCK_') === 0
					|| configKey.indexOf('GRAN_') === 0
			},
			isNumberPositionEnabled(idx) {
				return this.activeNumberPositions.indexOf(Number(idx)) !== -1
			},
			showNumberPositionRequiredTip() {
				if (this.flexiblePositionPlay) {
					this.showTip(this.$t('bet.posSelectAtLeast', { n: 1 }), 'info', 1500)
					return
				}
				const count = this.numberPositionCount
				this.showTip(this.$t('bet.posSelectN', { n: count }), 'info', 1500)
			},
			ensureNumberPositionReadyForInput() {
				if (!this.needsNumberPositionSelect || this.isNumberPositionReady) return true
				this.showNumberPositionRequiredTip()
				return false
			},
			normalizeNumberPositions(mode = this.activeMode) {
				if (!this.isNumberPositionSelectMode(mode)) return
				const count = Math.max(0, Math.min(5, Number(mode && mode.count) || 0))
				let positions = [...this.selectedPositions]
					.map(n => Number(n))
					.filter(n => Number.isFinite(n) && n >= 0 && n < 5)
					.filter((n, index, arr) => arr.indexOf(n) === index)
					.sort((a, b) => a - b)
				if (isFlexiblePositionPlay(mode)) {
					if (!positions.length) positions = this.defaultPositionsFor(count)
				} else if (positions.length !== count) {
					positions = this.defaultPositionsFor(count)
				}
				this.selectedPositions = positions
				this.clearNumbersOutsideActivePositions()
				this.focusFirstAvailableNumberSlot()
			},
			clearNumbersOutsideActivePositions() {
				const enabled = this.activeNumberPositions
				const nums = [...this.selectedNumbers]
				for (let i = 0; i < nums.length; i++) {
					if (enabled.indexOf(i) === -1) nums[i] = null
				}
				this.selectedNumbers = nums
			},
			focusFirstAvailableNumberSlot() {
				const positions = this.activeNumberPositions
				if (!positions.length) {
					this.activeSlotIndex = 0
					return
				}
				const empty = positions.find(pos => this.selectedNumbers[pos] === null)
				this.activeSlotIndex = empty != null ? empty : positions[0]
			},
			toggleNumberPosition(idx) {
				if (!this.showNumberPositionSelect || this.numberPositionLocked) return
				const count = this.numberPositionCount
				const current = [...this.selectedPositions]
				const i = current.indexOf(idx)
				if (i !== -1) {
					if (this.flexiblePositionPlay && current.length <= 1) {
						this.showTip(this.$t('bet.posSelectAtLeast', { n: 1 }), 'info', 1200)
						return
					}
					current.splice(i, 1)
					const nums = [...this.selectedNumbers]
					nums[idx] = null
					this.selectedNumbers = nums
				} else {
					if (current.length >= count) {
						this.showTip(this.$t('bet.maxSelectItemsNice', { n: count }), 'info', 1200)
						return
					}
					current.push(idx)
				}
				this.selectedPositions = current.sort((a, b) => a - b)
				this.clearNumbersOutsideActivePositions()
				this.focusFirstAvailableNumberSlot()
			},
			// 切换定位选择
			togglePosition(idx) {
				const i = this.selectedPositions.indexOf(idx)
				if (i !== -1) {
					this.selectedPositions.splice(i, 1)
					if (this.isSumMode) this.sumSelectedKeys = []
					return
				}
				if (this.isSumMode) {
					this.selectedPositions.push(idx)
					this.sumSelectedKeys = []
					return
				}
				// 定位单双大小：定位自由多选，不限数量
				this.selectedPositions.push(idx)
			},
			dtTapPosition(idx) {
				if (!this.dtIsCustom) return
				if (this.dtDragonPositions[0] === idx) {
					this.dtDragonPositions = []
					return
				}
				if (this.dtTigerPositions[0] === idx) {
					this.dtTigerPositions = []
					return
				}
				if (this.dtDragonPositions.length === 0) {
					this.dtDragonPositions = [idx]
				} else {
					this.dtTigerPositions = [idx]
				}
			},
			toggleSumDropdown() {
				this.sumDropdownOpen = !this.sumDropdownOpen
			},
			// 切换单个和值的选中状态（多选）
			toggleSumKey(value) {
				const idx = this.sumSelectedKeys.indexOf(value)
				if (idx !== -1) this.sumSelectedKeys.splice(idx, 1)
				else {
					if (this.sumSelectedKeys.length >= this.sumSelectMax) {
						this.showTip(this.$t('bet.maxSelectItemsNice', { n: this.sumSelectMax }), 'error', 1500)
						return
					}
					this.sumSelectedKeys.push(value)
				}
			},
			toggleSelectAllSum() {
				if (this.isAllSumSelected) {
					this.sumSelectedKeys = []
				} else {
					this.sumSelectedKeys = this.selectableSumChildList.map(c => c.value)
				}
			},

			selectMode(mode) {
				this.defaultModeInitialized = true
				this.selectedBetItemKeys = []
				// 重置定位选择
				this.selectedPositions = []
				this.sumSelectedKeys = []
				this.sumDropdownOpen = false
				if (mode.betStyle === 'type' && mode.betItems && mode.betItems.length && mode.betItems[0].children) {
					this.sumActiveItemKey = null
					this.selectedPositions = [3, 4]
				} else {
					this.sumActiveItemKey = null
				}
				if (this.isNumberPositionSelectMode(mode)) {
					this.selectedPositions = this.defaultPositionsFor(Number(mode.count) || 0)
				}
				// 复式：清空数字池
				this.compoundDigits = []
				this.danPositions = []
				this.danDigits = [[], [], [], [], []]
				this.dtuoDan = []
				this.dtuoTuo = []
				this.unposDigits = []
				if (mode.configKey === 'NO_POSITION_DAN' && mode.betItems && mode.betItems.length) {
					this.unposN = parseInt(String(mode.betItems[0].configKey).replace(/\D/g, ''), 10) || 1
				} else {
					this.unposN = 0
				}
				// 龙虎：按子玩法设定龙虎定位（固定）或清空（自选）
				this.dtSelectingSide = 'dragon'
				if (mode.configKey === 'DRAGON_TIGER') {
					if (mode.key === 'HEAD_TAIL') {
						this.dtDragonPositions = [0]
						this.dtTigerPositions = [4]
					} else if (mode.key === 'FRONT2_BACK2') {
						this.dtDragonPositions = [0, 1]
						this.dtTigerPositions = [3, 4]
					} else {
						this.dtDragonPositions = []
						this.dtTigerPositions = []
					}
				} else {
					this.dtDragonPositions = []
					this.dtTigerPositions = []
				}
				if (!mode.allowBetModeSwitch) {
					this.locksMergeMode = false
					this.packsMergeMode = false
				}
				// 切换到类型投注时强制回到手动 tab（机选对类型投注无意义）
				if (mode.betStyle === 'type' && this.activePickTab !== 'manual') {
					this.activePickTab = 'manual'
				}
				this.activeMode = mode
				this.modePickerVisible = false
				this.clearNumbers()
				const min = this.activeLimits.minBet
				this.unitPrice = min
				this.unitPriceStr = String(min)
				this.applyDefaultMpAmount(true)
				// 自动展开包含该玩法的分组（手风琴：同时折叠其他分组）
				const group = this.modeGroups.find(g => g.children && g.children.some(c => c.key === mode.key))
				if (group) {
					Object.keys(this.expandedGroupKeys).forEach(k => {
						this.$set(this.expandedGroupKeys, k, false)
					})
					this.$set(this.expandedGroupKeys, group.key, true)
				} else {
					Object.keys(this.expandedGroupKeys).forEach(k => {
						this.$set(this.expandedGroupKeys, k, false)
					})
				}
			},

			// 共用消息提示：message 文本，type: 'info'|'success'|'error'，duration 毫秒
			selectModeFromChoice(mode, idx) {
				this.selectMode(mode)
				this.scrollModeChoiceIntoView(idx)
			},

			onModeChoiceScroll(e) {
				this._modeChoiceScrollCurrentLeft = (e.detail && e.detail.scrollLeft) || 0
			},

			scrollModeChoiceIntoView(idx, animate = true) {
				if (idx == null || idx < 0) return
				this.$nextTick(() => {
					const query = uni.createSelectorQuery().in(this)
					query.select('.mode-choice-scroll').boundingClientRect()
					query.select('#mode-choice-' + idx).boundingClientRect()
					query.exec((res) => {
						const container = res && res[0]
						const item = res && res[1]
						if (!container || !item) return

						const current = this._modeChoiceScrollCurrentLeft || 0
						const relLeft = item.left - container.left
						const relRight = relLeft + item.width
						const padding = 18

						let next = current
						if (relRight > container.width - padding) {
							next = current + (relRight - container.width) + padding
						} else if (relLeft < padding) {
							next = current + relLeft - padding
						}

						next = Math.max(0, Math.round(next))
						if (next !== Math.round(current)) {
							this.modeChoiceScrollAnimate = animate
							this.modeChoiceScrollLeft = next
						}
					})
				})
			},

			showTip(message, type = 'info', duration = 1600) {
				if (this.$refs.msgToast) {
					this.$refs.msgToast.show({ message, type, duration })
				} else {
					uni.showToast({ title: message, icon: 'none', duration })
				}
			},

			showRules() {
				this.goRules(this.currentRuleKey)
			},
			goRules(key) {
				const focus = key || ''
				navigateToWithProgress({ url: '/play-rules' + (focus ? '?focus=' + focus : '') })
			},

			tapSlot(i) {
				if (!this.ensureNumberPositionReadyForInput()) return
				const idx = i - 1
				if (!this.isNumberPositionEnabled(idx)) return
				this.activeSlotIndex = idx
			},

			/**
			 * digitPattern 回溯匹配核心
			 *
			 *
			 * @param {number[]} partialFreqValues  已填数字的频次列表
			 * @param {number}   remaining           鍓╀綑绌烘Ы鏁?
			 * @returns {boolean}
			 */
			/**
			 *
			 * 核心规则：每个格式槽（字母）对应唯一一个不同的数字，不能让两个不同数字
			 *
			 * @param {number}   remaining           鍓╀綑鏈～绌烘Ы鏁?
			 * @param {number[]} pattern             目标格式，如 [2,1,1]
			 */

			/**
			 * 渚嬶細[1,1,2] 鈫?[[1,1,2],[1,2,1],[2,1,1]]
			 */
			_generateArrangements(digits, n) {
				const results = []
				const cur = []
				const used = new Array(digits.length).fill(false)
				const bt = () => {
					if (cur.length === n) { results.push([...cur]); return }
					for (let i = 0; i < digits.length; i++) {
						if (used[i]) continue
						used[i] = true
						cur.push(digits[i])
						bt()
						cur.pop()
						used[i] = false
					}
				}
				bt()
				return results
			},
			// 复式：切换数字池中某个数字（0-9），上限 maxSelectCount
			toggleCompoundDigit(d) {
				const i = this.compoundDigits.indexOf(d)
				if (i !== -1) {
					this.compoundDigits.splice(i, 1)
					return
				}
				if (this.compoundDigits.length >= this.compoundMax) {
					this.showTip(this.$t('bet.compoundMax', { n: this.compoundMax }), 'error', 1500)
					return
				}
				this.compoundDigits.push(d)
			},
			// 闃朵箻
			_fact(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r },
			_combinations(arr, k) {
				const res = []
				const cur = []
				const bt = (start) => {
					if (cur.length === k) { res.push([...cur]); return }
					for (let i = start; i < arr.length; i++) {
						cur.push(arr[i])
						bt(i + 1)
						cur.pop()
					}
				}
				bt(0)
				return res
			},
			danKeyDisabled(d) {
				if (this.dtuoTuo.indexOf(d) !== -1) return true
				if (!this.dtuoDanRepeatable && this.dtuoDanCountMap[d]) return true
				return false
			},
			addDan(d) {
				if (this.dtuoTuo.indexOf(d) !== -1) {
					this.showTip(this.$t('bet.dtuoConflict'), 'error', 1500)
					return
				}
				// 不可重复：已选中的号码禁止再次选择（如需更换请点上方输入位移除）
				if (!this.dtuoDanRepeatable && this.dtuoDanCountMap[d]) return
				if (this.dtuoDan.length >= this.dtuoMaxDan) {
					this.showTip(this.$t('bet.dtuoMaxDan', { n: this.dtuoMaxDan }), 'error', 1500)
					return
				}
				this.dtuoDan.push(d)
			},
			// 胆拖：移除指定位置的胆码
			removeDan(i) {
				this.dtuoDan.splice(i, 1)
			},
			toggleTuo(d) {
				if (this.dtuoDanCountMap[d]) {
					this.showTip(this.$t('bet.dtuoConflict'), 'error', 1500)
					return
				}
				const i = this.dtuoTuo.indexOf(d)
				if (i !== -1) { this.dtuoTuo.splice(i, 1); return }
				if (this.dtuoTuo.length >= this.dtuoMaxTuo) {
					this.showTip(this.$t('bet.dtuoMaxTuo', { n: this.dtuoMaxTuo }), 'error', 1500)
					return
				}
				this.dtuoTuo.push(d)
			},
			_nCr(k, n) {
				if (n < 1 || n > k) return 0
				let r = 1
				for (let i = 0; i < n; i++) r = r * (k - i) / (i + 1)
				return Math.round(r)
			},
			selectUnposTier(n) {
				this.unposN = n
				if (this.unposDigits.length > this.unposDigitMax) {
					this.unposDigits = this.unposDigits.slice(0, this.unposDigitMax)
				}
			},
			// 不定位胆：切换数字池中某数字
			toggleUnposDigit(d) {
				const i = this.unposDigits.indexOf(d)
				if (i !== -1) this.unposDigits.splice(i, 1)
				else {
					if (this.unposDigits.length >= this.unposDigitMax) {
						this.showTip(this.$t('bet.maxSelectDigitsNice', { n: this.unposDigitMax }), 'error', 1500)
						return
					}
					this.unposDigits.push(d)
				}
			},
			// 不定位胆快捷：选中该数字池全部号码（全选/大号/小号/奇/偶）
			unposQuickFill(type) {
				const pools = {
					all:   [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
					big:   [5, 6, 7, 8, 9],
					small: [0, 1, 2, 3, 4],
					odd:   [1, 3, 5, 7, 9],
					even:  [0, 2, 4, 6, 8]
				}
				const pool = pools[type] || pools.all
				const take = Math.min(pool.length, this.unposDigitMax)
				this.unposDigits = pool.slice(0, take).sort((a, b) => a - b)
			},
			danTogglePosition(idx) {
				const i = this.danPositions.indexOf(idx)
				if (i !== -1) {
					this.danPositions.splice(i, 1)
					this.$set(this.danDigits, idx, [])
					return
				}
				if (this.danPositions.length >= this.danMaxN) {
					this.showTip(this.$t('bet.danMaxPos', { n: this.danMaxN }), 'error', 1500)
					return
				}
				this.danPositions.push(idx)
			},
			// 定位胆：切换某定位下的数字（仅已选定位可点）
			danToggleDigit(posIdx, d) {
				if (this.danPositions.indexOf(posIdx) === -1) return
				const arr = this.danDigits[posIdx]
				const i = arr.indexOf(d)
				if (i !== -1) arr.splice(i, 1)
				else {
					if (arr.length >= this.danDigitMax) {
						this.showTip(this.$t('bet.maxSelectDigitsNice', { n: this.danDigitMax }), 'error', 1500)
						return
					}
					arr.push(d)
				}
			},
			// 复式快捷选号：从对应数字池中随机取「最少需要数量」个
			compoundQuickFill(type) {
				const pools = {
					all:   [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
					big:   [5, 6, 7, 8, 9],
					small: [0, 1, 2, 3, 4],
					odd:   [1, 3, 5, 7, 9],
					even:  [0, 2, 4, 6, 8]
				}
				const pool = [...(pools[type] || pools.all)]
				for (let i = pool.length - 1; i > 0; i--) {
					const j = Math.floor(Math.random() * (i + 1))
					;[pool[i], pool[j]] = [pool[j], pool[i]]
				}
				this.compoundDigits = pool.slice(0, this.compoundN).sort((a, b) => a - b)
			},
			_generatePermutations(arr) {
				const results = []
				const sorted = [...arr].sort((a, b) => a - b)
				const n = sorted.length
				const used = new Array(n).fill(false)
				const current = []
				const backtrack = () => {
					if (current.length === n) {
						results.push([...current])
						return
					}
					for (let i = 0; i < n; i++) {
						if (used[i]) continue
						if (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1]) continue
						used[i] = true
						current.push(sorted[i])
						backtrack()
						current.pop()
						used[i] = false
					}
				}
				backtrack()
				return results
			},

			_canCompletePattern(partialFreqValues, remaining, pattern) {
				const sortedPartial = [...partialFreqValues].filter(v => v > 0).sort((a, b) => b - a)
				const sortedPattern = [...pattern].sort((a, b) => b - a)

				// 已选不同数字数不能超过格式槽数
				if (sortedPartial.length > sortedPattern.length) return false

				const patternSum   = sortedPattern.reduce((s, v) => s + v, 0)
				const selectedSum  = sortedPartial.reduce((s, v) => s + v, 0)
				if (selectedSum + remaining !== patternSum) return false

				const usedSlots = new Array(sortedPattern.length).fill(false)
				const tryAssign = (idx) => {
					if (idx === sortedPartial.length) return true
					const f = sortedPartial[idx]
					for (let i = 0; i < sortedPattern.length; i++) {
						if (!usedSlots[i] && f <= sortedPattern[i]) {
							usedSlots[i] = true
							if (tryAssign(idx + 1)) return true
							usedSlots[i] = false
						}
					}
					return false
				}
				return tryAssign(0)
			},

			/**
			 * 验证号码是否完全符合 digitPattern
			 */
			matchesDigitPattern(numbers, pattern) {
				const freq = {}
				numbers.forEach(n => { freq[n] = (freq[n] || 0) + 1 })
				return this._canCompletePattern(Object.values(freq), 0, pattern)
			},

			tapNum(n) {
				if (!this.ensureNumberPositionReadyForInput()) return
				if (this.validDigitsForSlot && !this.validDigitsForSlot.has(n)) return

				const positions = this.activeNumberPositions
				const idx = this.activeSlotIndex
				if (positions.indexOf(idx) === -1) return
				const nums = [...this.selectedNumbers]
				nums[idx] = n
				this.selectedNumbers = nums
				const next = positions.find(pos => pos > idx && nums[pos] === null)
				if (next != null) {
					this.activeSlotIndex = next
				} else {
					const firstEmpty = positions.find(pos => nums[pos] === null)
					if (firstEmpty != null) this.activeSlotIndex = firstEmpty
				}
			},

			clearNumbers() {
				this.selectedNumbers = [null, null, null, null, null]
				this.locksCardExpanded = false
				this.ensurePositionDanDefault()
				if (this.showNumberPositionSelect) {
					this.normalizeNumberPositions()
				} else {
					this.activeSlotIndex = this.activeNumberPositions[0] || 0
				}
			},

			ensurePositionDanDefault() {
				if (!this.isPositionDan) return
				if (this.danPositions.length) return
				const unitPos = 4
				this.danPositions = [unitPos]
				if (!Array.isArray(this.danDigits) || this.danDigits.length !== 5) {
					this.danDigits = [[], [], [], [], []]
				}
			},

			selectQuickType(type) {
				this.quickSelectType = type
				this.quickSelectVisible = false
			},

			generateQuickSelection() {
				const ok = this.quickFill(this.quickSelectType || 'all')
				if (!ok) return
				this.quickSelectVisible = false
			},

			quickFill(type) {
				const pools = {
					all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
					big: [5, 6, 7, 8, 9],
					small: [0, 1, 2, 3, 4],
					odd: [1, 3, 5, 7, 9],
					even: [0, 2, 4, 6, 8]
				}
				const pool = pools[type]
				const positions = this.activeNumberPositions
				const count = positions.length
				if (!count) return false
				const pattern = this.activeMode.digitPattern
				const nums = [...this.selectedNumbers]

				// Fisher-Yates 原地打乱辅助
				const shuffle = (arr) => {
					for (let i = arr.length - 1; i > 0; i--) {
						const j = Math.floor(Math.random() * (i + 1));
						[arr[i], arr[j]] = [arr[j], arr[i]]
					}
					return arr
				}

				if (pattern && pattern.length) {
					// sortedPattern 降序排列，length = 所需不同数字个数
					const sortedPattern = [...pattern].sort((a, b) => b - a)
					const numDistinct = sortedPattern.length

					if (pool.length < numDistinct) {
						// 当前号码池的不同数字不足以满足格式，提示用户
						this.showTip(this.$t('bet.quickFillPoolInsufficient'), 'info', 1500)
						return false
					}

					const chosen = shuffle([...pool]).slice(0, numDistinct)

					const digits = []
					sortedPattern.forEach((cnt, i) => {
						for (let j = 0; j < cnt; j++) digits.push(chosen[i])
					})
					shuffle(digits)

					for (let i = 0; i < count; i++) {
						nums[positions[i]] = digits[i]
					}
				} else {
					// 普通玩法：每个槽独立随机取
					positions.forEach((pos) => {
						nums[pos] = pool[Math.floor(Math.random() * pool.length)]
					})
				}

				this.selectedNumbers = nums
				this.activeSlotIndex = positions[count - 1]
				return true
			},

			randomAll() {
				this.quickFill('all')
			},

			machineSelect() {
				this.quickFill('all')
				this.showTip(this.$t('bet.machinePicked'), 'success', 1000)
			},

			copyNumbers() {
				const positions = this.activeNumberPositions
				for (let i = 0; i < positions.length; i++) {
					if (this.selectedNumbers[positions[i]] === null) {
						this.showTip(this.$t('bet.fillAllNumbers'), 'error')
						return
					}
				}
				const str = positions.map(pos => this.selectedNumbers[pos]).join('')
				uni.setClipboardData({
					data: str,
					success: () => this.showTip(this.$t('bet.copiedNumbers'), 'success')
				})
			},

			pasteNumbers() {
				uni.getClipboardData({
					success: (res) => {
						const str = (res.data || '').replace(/\D/g, '')
						if (!str) {
							this.showTip(this.$t('bet.noClipboard'), 'error')
							return
						}
						const positions = this.activeNumberPositions
						const nums = [...this.selectedNumbers]
						for (let i = 0; i < positions.length && i < str.length; i++) {
							nums[positions[i]] = parseInt(str[i])
						}
						this.selectedNumbers = nums
					}
				})
			},

			showAnalysis() {
				this.showTip(this.$t('bet.analysisTip'))
			},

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

			getCurrentBalanceAmount() {
				const session = getAuthSession()
				const raw = session && session.userInfo ? session.userInfo.money : 0
				const amount = Number(String(raw == null ? 0 : raw).replace(/,/g, ''))
				return Number.isFinite(amount) ? amount : 0
			},

			formatMoney(amount) {
				const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0
				return `$${safeAmount.toLocaleString('en-US', {
					minimumFractionDigits: 2,
					maximumFractionDigits: 2
				})}`
			},

			formatPrizePreviewAmount(amount) {
				const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0
				return safeAmount.toLocaleString('en-US', {
					minimumFractionDigits: 2,
					maximumFractionDigits: 2
				})
			},

			formatPrizePreviewRate(rate) {
				const safeRate = Number.isFinite(Number(rate)) ? Number(rate) : 0
				return safeRate.toLocaleString('en-US', {
					minimumFractionDigits: 0,
					maximumFractionDigits: 2
				})
			},

			modeBriefText(mode = this.activeMode) {
				const key = mode && mode.key
				if (!key) return ''
				const briefKey = 'bet.modeBrief.' + key
				const brief = this.$t(briefKey)
				if (brief && brief !== briefKey) return brief
				const descKey = 'bet.typeBetDesc.' + key
				const desc = this.$t(descKey)
				return desc && desc !== descKey ? desc : ''
			},
			abbrevRate(n) {
				const v = Number(n) || 0
				const trim = (x) => String(Number(x.toFixed(1)))
				if (v >= 1e6) return trim(v / 1e6) + 'M'
				if (v >= 1e3) return trim(v / 1e3) + 'K'
				return trim(v)
			},
			// 递归读取玩法配置中的最大赔率，用于右侧玩法列表展示
			getModeMaxPrizeRate(mode) {
				const seen = new Set()
				const visit = (node) => {
					if (!node || typeof node !== 'object') return 0
					if (seen.has(node)) return 0
					seen.add(node)
					let max = Number(node.prizeRate || 0)
					const scan = (value) => {
						if (!value) return
						if (Array.isArray(value)) {
							value.forEach(item => { max = Math.max(max, visit(item)) })
							return
						}
						if (typeof value === 'object') {
							Object.keys(value).forEach(key => { max = Math.max(max, visit(value[key])) })
						}
					}
					scan(node.betItems)
					scan(node.children)
					scan(node.components)
					return max
				}

				let max = visit(mode)
				const configKey = mode && (mode.configKey || mode.key)
				const node = this.findBetConfigNodeByKey(configKey)
				max = Math.max(max, visit(node))
				if (mode && mode.key === 'packs') {
					max = Math.max(max, visit(this.getPackModeConfig()))
				}
				return max
			},
			getModeMaxMpPrizeRate(mode) {
				const seen = new Set()
				const visit = (node) => {
					if (!node || typeof node !== 'object') return 0
					if (seen.has(node)) return 0
					seen.add(node)
					let max = Number(node.mpPrizeRate || 0)
					const scan = (value) => {
						if (!value) return
						if (Array.isArray(value)) {
							value.forEach(item => { max = Math.max(max, visit(item)) })
							return
						}
						if (typeof value === 'object') {
							Object.keys(value).forEach(key => { max = Math.max(max, visit(value[key])) })
						}
					}
					scan(node.betItems)
					scan(node.children)
					scan(node.components)
					return max
				}

				let max = visit(mode)
				const configKey = mode && (mode.configKey || mode.key)
				const node = this.findBetConfigNodeByKey(configKey)
				max = Math.max(max, visit(node))
				if (mode && mode.key === 'packs') {
					max = Math.max(max, visit(this.getPackModeConfig()))
				}
				return max
			},
			modeRateText(mode) {
				if (!mode) return ''
				const rate = this.getModeMaxPrizeRate(mode)
				if (!rate) return ''
				return this.$t('bet.modeRatePrefix') + ' x' + this.abbrevRate(rate)
			},

			pickBestPrizeRateItem(items) {
				if (!Array.isArray(items) || !items.length) return null
				return items.reduce((best, item) => {
					const itemRate = Number(item && item.prizeRate || 0)
					const bestRate = Number(best && best.prizeRate || 0)
					return itemRate > bestRate ? item : best
				}, items[0])
			},

			getModePrizeRateByKey(key) {
				if (!key) return null
				const node = this.findBetConfigNodeByKey(key)
				if (node) {
					return {
						baseRate: Number(node.prizeRate || 0),
						mpRate: Number(node.mpPrizeRate || 0)
					}
				}
				if (!Array.isArray(this.modeList)) return null
				const mode = this.modeList.find(m => m && (m.configKey === key || m.key === key || m.playCode === key))
				if (!mode) return null
				return {
					baseRate: Number(mode.prizeRate || 0),
					mpRate: Number(mode.mpPrizeRate || 0)
				}
			},

			findBetConfigNodeByKey(key) {
				const target = String(key || '')
				if (!target) return null
				const walk = (node) => {
					if (!node) return null
					if (String(node.configKey || '') === target || String(node.key || '') === target || String(node.playCode || '') === target) {
						return node
					}
					if (Array.isArray(node.children)) {
						for (let i = 0; i < node.children.length; i++) {
							const found = walk(node.children[i])
							if (found) return found
						}
					} else if (node.children && typeof node.children === 'object') {
						const keys = Object.keys(node.children)
						for (let i = 0; i < keys.length; i++) {
							const child = node.children[keys[i]]
							if (keys[i] === target || String(child && child.configKey || '') === target || String(child && child.key || '') === target) {
								return child
							}
							const found = walk(child)
							if (found) return found
						}
					}
					return null
				}
				for (let i = 0; i < this.normalizedGameBetConfig.length; i++) {
					const found = walk(this.normalizedGameBetConfig[i])
					if (found) return found
				}
				return null
			},

			getCurrentPrizePreviewRates() {
				const mode = this.activeMode || {}

				if (mode.key === 'packs') {
					const list = this.packsQuantityList || []
					const bestBase = this.pickBestPrizeRateItem(list)
					const bestMp = list.reduce((best, item) => {
						const itemRate = Number(item && item.mpPrizeRate || 0)
						const bestRate = Number(best && best.mpPrizeRate || 0)
						return itemRate > bestRate ? item : best
					}, null)
					return {
						baseRate: Number(bestBase && bestBase.prizeRate || this.getModeMaxPrizeRate(mode) || 0),
						mpRate: Number(bestMp && bestMp.mpPrizeRate || bestBase && bestBase.mpPrizeRate || this.getModeMaxMpPrizeRate(mode) || 0)
					}
				}

				if (this.isSumMode) {
					const selected = this.sumChildList.filter(c => this.sumSelectedKeys.indexOf(c.value) !== -1)
					const best = this.pickBestPrizeRateItem(selected.length ? selected : this.sumChildList)
					return {
						baseRate: Number(best && best.prizeRate || 0),
						mpRate: Number(this.sumActiveItem && this.sumActiveItem.mpPrizeRate || 0)
					}
				}

				if (this.isPositionDan && this.danActiveBetItem) {
					return {
						baseRate: Number(this.danActiveBetItem.prizeRate || 0),
						mpRate: Number(this.danActiveBetItem.mpPrizeRate || 0)
					}
				}

				if (this.isNoPositionDan && this.unposActiveItem) {
					return {
						baseRate: Number(this.unposActiveItem.prizeRate || 0),
						mpRate: Number(this.unposActiveItem.mpPrizeRate || 0)
					}
				}

				if (mode.basePrizeRef) {
					const refRates = this.getModePrizeRateByKey(mode.basePrizeRef)
					if (refRates) return refRates
				}

				if (Array.isArray(mode.betItems) && mode.betItems.length) {
					const flatItems = []
					mode.betItems.forEach(item => {
						if (!item) return
						if (item.children) {
							Object.keys(item.children).forEach(key => {
								const child = item.children[key] || {}
								flatItems.push({
									configKey: key,
									prizeRate: child.prizeRate,
									mpPrizeRate: child.mpPrizeRate != null ? child.mpPrizeRate : item.mpPrizeRate
								})
							})
							return
						}
						flatItems.push(item)
					})
					const selectedItems = this.selectedBetItemKeys.length
						? flatItems.filter(item => this.selectedBetItemKeys.indexOf(item.configKey) !== -1)
						: []
					const best = this.pickBestPrizeRateItem(selectedItems.length ? selectedItems : flatItems)
					if (best) {
						return {
							baseRate: Number(best.prizeRate || 0),
							mpRate: Number(best.mpPrizeRate || 0)
						}
					}
				}

				return {
					baseRate: Number(mode.prizeRate || this.getModePrizeRateByKey(mode.configKey || mode.key)?.baseRate || 0),
					mpRate: Number(mode.mpPrizeRate || this.getModePrizeRateByKey(mode.configKey || mode.key)?.mpRate || 0)
				}
			},

			ensureBalanceEnough() {
				const balance = this.getCurrentBalanceAmount()
				const needAmount = Number(this.grandTotalAmount || 0)
				if (balance >= needAmount) return true
				uni.showModal({
					title: this.$t('bet.balanceNotEnoughTitle'),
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

			addToBetSlip() {
				if (!this.ensureBetLogin()) return
				const isTypeBet = this.activeMode.betStyle === 'type'
				let numbers = []

				if (!isTypeBet) {
					if (!this.isNumberPositionReady) {
						this.showNumberPositionRequiredTip()
						return
					}
					const positions = this.activeNumberPositions
					numbers = positions.map(pos => this.selectedNumbers[pos])

					// digitPattern 规则验证
					if (this.activeMode.digitPattern && !this.matchesDigitPattern(numbers, this.activeMode.digitPattern)) {
						this.showTip(this.$t('bet.digitPatternError', { pattern: this.patternLetterHint }), 'error', 2000)
						return
					}
				}

				const item = {
					_id: Date.now() + '_' + Math.random(),
					numbers: [...numbers],
					mode: this.$t('bet.modes.' + this.activeMode.key),
					modeKey: this.activeMode.key,
					configKey: this.activeMode.configKey,
					allowBetModeSwitch: !!this.activeMode.allowBetModeSwitch,
					basePrizeRef: this.activeMode.basePrizeRef || '',
					prizeRate: Number(this.activeMode.prizeRate || 0),
					mpPrizeRate: Number(this.activeMode.mpPrizeRate || 0),
					mpStatus: this.activeMode.mpStatus !== false,
					price: this.unitPrice,
					mpAmount: this.mpAmount,
					session: this.activeSession.time
				}
				if (this.isDanTuo) {
					item.isTypeBet = true
					item.isDan = true
					item.isDanTuo = true
					item.mpStatus = this.activeMode.mpStatus !== false
					item.danBetCount = this.dtuoBetCount
					item.basePrizeRef = this.activeMode.basePrizeRef
					item.dtuoDanText = [...this.dtuoDan].sort((a, b) => a - b).join('')
					item.dtuoTuoText = [...this.dtuoTuo].sort((a, b) => a - b).join('')
				} else if (this.isNoPositionDan) {
					item.isTypeBet = true
					item.isDan = true
					item.isNoPosDan = true
					item.mergeMode = !!(this.activeMode.allowBetModeSwitch && this.locksMergeMode)
					item.mpStatus = this.activeMode.mpStatus !== false
					item.danBetCount = this.unposBetCount
					item.unposN = this.unposN
					item.unposDigits = [...this.unposDigits].sort((a, b) => a - b)
					const uact = this.unposActiveItem
					if (uact) {
						item.betItemPrizeMap = { [uact.configKey]: { prizeRate: uact.prizeRate || 0, mpPrizeRate: uact.mpPrizeRate || 0 } }
					}
				} else if (this.isPositionDan) {
					// 定位胆：注数=各定位数字数乘积；赔率取对应 *_{N}D
					item.isTypeBet = true
					item.isDan = true
					item.isPositionDan = true
					item.mergeMode = !!(this.activeMode.allowBetModeSwitch && this.locksMergeMode)
					item.mpStatus = this.activeMode.mpStatus !== false
					item.danBetCount = this.danBetCount
					item.danRows = this.danSelectedRows.map(r => ({ position: r.idx, label: r.label, digits: [...r.digits].sort((a, b) => a - b) }))
					const act = this.danActiveBetItem
					if (act) {
						item.betItemPrizeMap = { [act.configKey]: { prizeRate: act.prizeRate || 0, mpPrizeRate: act.mpPrizeRate || 0 } }
					}
				} else if (this.isCompound) {
					item.numbers = [...this.compoundDigits].sort((a, b) => a - b)
					item.isCompound = true
					item.basePrizeRef = this.activeMode.basePrizeRef
					item.mpStatus = this.activeMode.mpStatus !== false
				} else if (this.isSumMode) {
					item.isTypeBet = true
					item.isSumBet = true
					item.mpStatus = this.activeMode.mpStatus !== false
					item.sumItemKey = this.sumActiveItem ? this.sumActiveItem.configKey : this.sumActiveItemKey
					item.sumSelectedKeys = [...this.sumSelectedKeys]
					// 选中和值的赔率映射 { value: prizeRate }
					item.sumPrizeMap = {}
					this.sumChildList.forEach(c => {
						if (this.sumSelectedKeys.indexOf(c.value) !== -1) {
							item.sumPrizeMap[c.value] = c.prizeRate || 0
						}
					})
					// 父级 betItem 的 MP 赔率
					item.mpPrizeRate = (this.sumActiveItem && this.sumActiveItem.mpPrizeRate) || 0
					item.sumAll = this.sumChildList.length > 0 && this.sumSelectedKeys.length === this.sumChildList.length
				} else if (isTypeBet) {
					item.isTypeBet = true
					item.mpStatus = this.activeMode.mpStatus !== false
					if (this.selectedBetItemKeys.length > 0) {
						item.betItemKeys = [...this.selectedBetItemKeys]
						item.betItemPrizeMap = {}
						if (this.activeMode.betItems) {
							this.activeMode.betItems.forEach(bi => {
								if (this.selectedBetItemKeys.indexOf(bi.configKey) !== -1) {
									item.betItemPrizeMap[bi.configKey] = {
										prizeRate: bi.prizeRate || 0,
										mpPrizeRate: bi.mpPrizeRate || 0
									}
								}
							})
						}
						// 是否选满全部投注类型
						item.betItemAll = !!this.activeMode.betItems
							&& this.selectedBetItemKeys.length === this.activeMode.betItems.length
					}
				}
				if ((this.needsPositionSelect || this.showNumberPositionSelect) && this.selectedPositions.length) {
					const sorted = [...this.selectedPositions].sort((a, b) => a - b)
					item.positions = sorted
					item.positionLabels = sorted.map(i => this.$t('bet.posLabels.p' + (i + 1)))
				}
				if (this.isDragonTiger) {
					item.isDragonTiger = true
					const dragon = [...this.dtDragonPositions].sort((a, b) => a - b)
					const tiger = [...this.dtTigerPositions].sort((a, b) => a - b)
					item.dtDragonPositions = dragon
					item.dtTigerPositions = tiger
					item.dtDragonLabels = dragon.map(i => this.$t('bet.posLabels.p' + (i + 1)))
					item.dtTigerLabels = tiger.map(i => this.$t('bet.posLabels.p' + (i + 1)))
				}
				if (this.activeMode.key === 'packs') {
					item.isPacks = true
					item.mergeMode = !!(this.activeMode.allowBetModeSwitch && this.packsMergeMode)
					item.packsQuantities = this.getPacksQuantitySnapshot()
					item.packsTotalQty = this.packsTotal || 1
					item.packsPrizeMap = this.getPacksPrizeMap()
				}
				if (this.isPermutationMode(this.activeMode) && this.activeMode.key !== 'packs') {
					const snapshot = this.getCurrentPermutationSnapshot()
					item.permutationModeType = snapshot.type
					item.locksPermutations = snapshot.preview
					item.locksPermCount = snapshot.count || (this.activeMode.betCount || 1)
					item.hasPermutationDetail = snapshot.count > 0
					if (['LOCK', 'GRAN', 'DAN_TUO', 'COMPOUND'].indexOf(snapshot.type) !== -1) {
						item.isLocks = true
					}
					item.mergeMode = !!(this.activeMode.allowBetModeSwitch && this.locksMergeMode)
				}
				this.betSlip.push(item)
				this.clearNumbers()
				if (isTypeBet) this.selectedBetItemKeys = []
				if (this.isSumMode) this.sumSelectedKeys = []
				this.showTip(this.$t('bet.addedToSlip'), 'success', 800)
			},

			deleteBet(id) {
				const idx = this.betSlip.findIndex(b => b._id === id)
				if (idx !== -1) {
					this.betSlip.splice(idx, 1)
					this.$delete(this.slipExpandedMap, id)
				}
			},

			toggleSlipExpand(id) {
				this.$set(this.slipExpandedMap, id, !this.slipExpandedMap[id])
			},
			getSlipNumberDisplay(bet) {
				const numbers = Array.isArray(bet && bet.numbers) ? bet.numbers : []
				const positions = this.getSlipDisplayPositions(bet, numbers.length)
				if (!numbers.length || !positions.length || positions.length !== numbers.length || positions.length >= 5) {
					return numbers
				}
				const display = ['x', 'x', 'x', 'x', 'x']
				positions.forEach((pos, index) => {
					if (pos >= 0 && pos < display.length) {
						display[pos] = numbers[index]
					}
				})
				return display
			},
			getSlipDisplayPositions(bet, count) {
				if (Array.isArray(bet && bet.positions) && bet.positions.length) {
					return bet.positions.map(n => Number(n)).filter(n => Number.isFinite(n))
				}
				const key = String((bet && bet.configKey) || '').toUpperCase()
				const fallbackMap = {
					DIRECTA_4: [1, 2, 3, 4],
					DIRECTA_3: [2, 3, 4],
					PAR_INICIAL: [0, 1],
					PAR_FINAL: [3, 4],
					INICIAL: [0],
					FINAL: [4]
				}
				const fallback = fallbackMap[key]
				if (fallback && fallback.length === count) return fallback
				return []
			},

			/**
			 * 切换右侧面板 basic / advanced tab
			 */
			switchRightTab(newTab) {
				if (newTab === this.rightPanelTab) return
				this.rightPanelTabSlideClass = newTab === 'advanced'
					? 'right-tab-slide-left'
					: 'right-tab-slide-right'
				this.rightPanelTab = newTab
				this.rightPanelTabAnimKey++
				// 切换 tab 时重置滚动位置
				this.rightPanelScrollAnimate = false
				this.rightPanelScrollTop = 0
				this.modeChoiceScrollAnimate = false
				this.modeChoiceScrollLeft = 0
				this._modeChoiceScrollCurrentLeft = 0

				this.$nextTick(() => {
					const groups = this.modeGroups
					if (!groups || !groups.length) return
					const first = groups[0]
					const firstMode = first.children ? first.children[0] : first.mode
					if (firstMode) this.selectMode(firstMode)
					Object.keys(this.expandedGroupKeys).forEach(k => {
						this.$set(this.expandedGroupKeys, k, false)
					})
				})
			},

			toggleGroup(groupKey) {
				const isExpanded = !!this.expandedGroupKeys[groupKey]
				Object.keys(this.expandedGroupKeys).forEach(k => {
					this.$set(this.expandedGroupKeys, k, false)
				})
				if (!isExpanded) {
					// 展开目标分组
					this.$set(this.expandedGroupKeys, groupKey, true)
					// 先静默归零（确保 scroll-top 值发生变化可再次触发），
					// 下一 tick DOM 更新后带动画滑到底部
					this.rightPanelScrollAnimate = false
					this.rightPanelScrollTop = 0
					this.$nextTick(() => {
						this.rightPanelScrollAnimate = true
						this.rightPanelScrollTop = 99999
					})
				} else {
					// 鏀惰捣鏃堕潤榛樺洖椤?
					this.rightPanelScrollAnimate = false
					this.rightPanelScrollTop = 0
				}
			},

			isGroupActive(group) {
				if (!group.children) return this.activeMode.key === group.key
				return group.children.some(m => m.key === this.activeMode.key)
			},
			isStandaloneModeActive(group) {
				return this.activeMode.key === group.key && !Object.keys(this.expandedGroupKeys).some(k => this.expandedGroupKeys[k])
			},
			isGroupHeaderActive(group) {
				if (!group.children) return this.activeMode.key === group.key
				return !!this.expandedGroupKeys[group.key]
			},
			getPermutationModeType(mode = this.activeMode) {
				const configKey = String(mode && mode.configKey || '').toUpperCase()
				const key = String(mode && mode.key || '').toUpperCase()
				if (key === 'PACKS' || configKey === 'PACK') return 'PACK'
				if (configKey.indexOf('LOCK_') === 0) return 'LOCK'
				if (configKey.indexOf('GRAN_') === 0) return 'GRAN'
				if (configKey === 'DAN_TUO') return 'DAN_TUO'
				if (configKey === 'POSITION_DAN') return 'POSITION_DAN'
				if (configKey === 'NO_POSITION_DAN') return 'NO_POSITION_DAN'
				if (configKey === 'COMPOUND') return 'COMPOUND'
				return ''
			},
			isPermutationMode(mode = this.activeMode) {
				return !!this.getPermutationModeType(mode)
			},
			getCurrentPermutationList() {
				const type = this.getPermutationModeType(this.activeMode)
				if (!type || type === 'PACK') return []
				if (type === 'COMPOUND') return this.compoundPermutations
				if (type === 'DAN_TUO') return this.dtuoPermutations
				if (type === 'POSITION_DAN') return this.positionDanPermutations
				if (type === 'NO_POSITION_DAN') return this.noPositionDanPermutations
				if (type === 'LOCK' || type === 'GRAN') {
					const nums = this.activeNumberPositions.map(pos => this.selectedNumbers[pos])
					if (nums.some(n => n === null)) return []
					return this._generatePermutations(nums)
				}
				return []
			},
			getCurrentPermutationCount() {
				const type = this.getPermutationModeType(this.activeMode)
				if (!type) return 0
				if (type === 'PACK') return this.packsTotal || 0
				if (type === 'DAN_TUO') return this.dtuoBetCount || 0
				if (type === 'POSITION_DAN') return this.danBetCount || 0
				if (type === 'NO_POSITION_DAN') return this.unposBetCount || 0
				return this.getCurrentPermutationList().length || 0
			},
			getCurrentPermutationSnapshot(limit = Infinity) {
				const list = this.getCurrentPermutationList()
				return {
					type: this.getPermutationModeType(this.activeMode),
					count: this.getCurrentPermutationCount(),
					preview: list.slice(0, limit).map(p => Array.isArray(p) ? [...p] : p)
				}
			},

			getLocksPermRows(bet) {
				const perms = bet.locksPermutations || []
				const rows = []
				for (let i = 0; i < perms.length; i += 5) {
					rows.push(perms.slice(i, i + 5))
				}
				return rows
			},

			getPositionDanPermRows(bet) {
				const rows = Array.isArray(bet.danRows) ? bet.danRows : []
				if (!rows.length) return []
				const sortedRows = rows
					.filter(row => Array.isArray(row.digits) && row.digits.length)
					.map(row => ({
						position: Number(row.position),
						digits: [...row.digits].sort((a, b) => a - b)
					}))
					.sort((a, b) => a.position - b.position)
				if (!sortedRows.length) return []
				const perms = []
				const current = ['X', 'X', 'X', 'X', 'X']
				const build = (idx) => {
					if (idx >= sortedRows.length) {
						perms.push([...current])
						return
					}
					const row = sortedRows[idx]
					const pos = Math.max(0, Math.min(4, row.position))
					row.digits.forEach((digit) => {
						current[pos] = digit
						build(idx + 1)
						current[pos] = 'X'
					})
				}
				build(0)
				const grouped = []
				for (let i = 0; i < perms.length; i += 5) {
					grouped.push(perms.slice(i, i + 5))
				}
				return grouped
			},

			getPacksBreakdown(bet) {
				void this.__localeVersion
				const KEY_MAP = [
					{ configKey: 'DIRECTA_5', key: 'direct5' },
					{ configKey: 'DIRECTA_4', key: 'direct4' },
					{ configKey: 'DIRECTA_3', key: 'direct3' },
					{ configKey: 'PAR_INICIAL', key: 'front2' },
					{ configKey: 'PAR_FINAL',   key: 'back2'  },
					{ configKey: 'INICIAL',     key: 'first1' },
					{ configKey: 'FINAL',       key: 'last1'  }
				]
				const qtys = bet.packsQuantities || {}
				return KEY_MAP
					.filter(m => (qtys[m.configKey] || 0) > 0)
					.map(m => ({
						configKey: m.configKey,
						label: this.$t('bet.modes.' + m.key),
						qty: qtys[m.configKey] || 0
					}))
			},

			clearSlip() {
				uni.showModal({
					title: this.$t('bet.clearSlipTitle'),
					content: this.$t('bet.clearSlipContent'),
					confirmText: this.$t('bet.clear'),
					cancelText: this.$t('common.cancel'),
					confirmColor: '#f05252',
					success: (res) => {
						if (res.confirm) { this.betSlip = []; this.slipExpandedMap = {} }
					}
				})
			},
			goBetRecords() {
				uni.navigateTo({ url: '/bet-records' })
			},

			// ─── 工具函数 ─────────────────────────────────────────
			_decimalPlaces(num) {
				const s = num.toString()
				return s.includes('.') ? s.split('.')[1].length : 0
			},
			_limitsFrom(o) {
				const src = o || {}
				const num = (v, d) => (v != null && v !== '' && isFinite(Number(v)) ? Number(v) : d)
				return {
					minBet: num(src.minBetAmount, 1),
					maxBet: src.maxBetAmount != null ? num(src.maxBetAmount, null) : null,
					stepBet: num(src.stepAmount, 1),
					minMp: num(src.minMpAmount, 0),
					maxMp: src.maxMpAmount != null ? num(src.maxMpAmount, null) : null,
					stepMp: num(src.stepMpAmount, 1)
				}
			},
			getDefaultMpAmount() {
				if (!this.activeMode || this.activeMode.mpStatus === false) return 0
				const { min, max, step } = this.mpAmountConfig
				if (max != null && max <= 0) return 0
				const floor = min > 0 ? min : 0
				const target = Math.max(1, floor)
				const value = this._snapToStep(target, floor, max, step || 1)
				return value > 0 ? value : 0
			},
			applyDefaultMpAmount(force = false) {
				if (!force && this.mpAmount > 0) return
				const next = this.getDefaultMpAmount()
				this.mpAmount = next
				this.mpAmountStr = String(next)
			},
			_snapToStep(value, min, max, step) {
				value = Math.max(min, value)
				if (max != null) value = Math.min(max, value)
				const snapped = Math.round((value - min) / step) * step + min
				const dp = this._decimalPlaces(step)
				return parseFloat(snapped.toFixed(dp))
			},

			// ─── Tris 投注金额 ────────────────────────────────────
			decreaseAmount() {
				const { minBet: min, maxBet: max, stepBet: step } = this.activeLimits
				const next = this._snapToStep(this.unitPrice - step, min, max, step)
				if (next < min) return
				this.unitPrice = next
				this.unitPriceStr = String(next)
			},

			increaseAmount() {
				const { minBet: min, maxBet: max, stepBet: step } = this.activeLimits
				const next = this._snapToStep(this.unitPrice + step, min, max, step)
				if (max != null && next > max) return
				this.unitPrice = next
				this.unitPriceStr = String(next)
			},

			onAmountInput(e) {
				let val = e.detail.value || ''
				const step = this.activeLimits.stepBet
				if (Number.isInteger(step)) val = val.replace(/\./g, '')
				val = val.replace(/[^0-9.]/g, '')
				const dot = val.indexOf('.')
				if (dot !== -1) val = val.slice(0, dot + 1) + val.slice(dot + 1).replace(/\./g, '')
				this.unitPriceStr = val
			},

			onAmountBlur() {
				const { minBet: min, maxBet: max, stepBet: step } = this.activeLimits
				let num = parseFloat(this.unitPriceStr)
				if (!Number.isFinite(num) || num <= 0) num = min
				const val = this._snapToStep(num, min, max, step)
				this.unitPrice = val
				this.unitPriceStr = String(val)
			},

			// ─── MP 附加投注金额 ──────────────────────────────────
			decreaseMp() {
				if (this.mpAmount === 0) return
				const { min, max, step } = this.mpAmountConfig
				const next = this._snapToStep(this.mpAmount - step, 0, max, step)
				if (next <= 0 || next < (min || 0)) { this.mpAmount = 0; this.mpAmountStr = '0'; return }
				this.mpAmount = next
				this.mpAmountStr = String(next)
			},

			onMpNotSupported() {
				this.showTip(this.$t('bet.mpNotSupported'), 'info', 1800)
			},

			onMpIncTap() {
				if (this.activeMode.mpStatus === false) {
					this.onMpNotSupported()
					return
				}
				this.increaseMp()
			},

			increaseMp() {
				const { min, max, step } = this.mpAmountConfig
				const next = this.mpAmount === 0
					? Math.max(min || step, step)
					: this._snapToStep(this.mpAmount + step, 0, max, step)
				if (next > max) return   // 超过 min(配置MP上限, 投注金额) 不再增加
				this.mpAmount = next
				this.mpAmountStr = String(next)
			},

			onMpInput(e) {
				let val = e.detail.value || ''
				const step = this.mpAmountConfig.step
				if (Number.isInteger(step)) val = val.replace(/\./g, '')
				val = val.replace(/[^0-9.]/g, '')
				const dot = val.indexOf('.')
				if (dot !== -1) val = val.slice(0, dot + 1) + val.slice(dot + 1).replace(/\./g, '')
				this.mpAmountStr = val
			},

			onMpBlur() {
				const { min, max, step } = this.mpAmountConfig
				let num = parseFloat(this.mpAmountStr)
				if (!Number.isFinite(num) || num <= 0) {
					this.mpAmount = 0
					this.mpAmountStr = '0'
					return
				}
				const val = this._snapToStep(num, min, max, step)
				this.mpAmount = val
				this.mpAmountStr = String(val)
			},

			cycleMultiplier() { },

			// ─── 机选（Quick Pick）──────────────────────────────
			switchPickTab(tab) {
				if (tab === this.activePickTab) return
				// 自选→机选：内容从右滑入；机选→自选：内容从左滑入
				this.pickTabSlideClass = tab === 'quick' ? 'tab-slide-left' : 'tab-slide-right'
				this.pickTabAnimKey++
				this.activePickTab = tab
				if (tab === 'quick' && this.quickPickList.length === 0) {
					this.generateQuickPick()
				}
			},

			generateQuickPick() {
				const list = []
				for (let i = 0; i < this.quickPickCount; i++) {
					list.push(this.generateQuickPickCombo())
				}
				this.quickPickList = list
				this.quickPickVisibleCount = 20   // 姣忔閲嶆柊鐢熸垚閮介噸缃樉绀洪噺
				this.quickPickExpanded = true
			},

			/** 单独刷新某一条机选号码 */
			refreshQuickPickItem(index) {
				const list = [...this.quickPickList]
				list[index] = this.generateQuickPickCombo()
				this.quickPickList = list
			},

			generateQuickPickCombo() {
				const pattern = this.quickPickPatternForMode()
				if (pattern) {
					const used = []
					const combo = []
					pattern.forEach((repeat) => {
						const digit = this.randomUniqueDigits(1, used)[0]
						used.push(digit)
						for (let i = 0; i < repeat; i++) combo.push(digit)
					})
					return this.shuffleDigits(combo)
				}
				const count = Number(this.activeMode && this.activeMode.count) || 1
				const combo = []
				for (let j = 0; j < count; j++) {
					combo.push(Math.floor(Math.random() * 10))
				}
				return combo
			},

			quickPickPatternForMode() {
				const key = String((this.activeMode && (this.activeMode.configKey || this.activeMode.key)) || '').toUpperCase()
				const compact = key.replace(/[^A-Z0-9]/g, '')
				if (compact === 'LOCK120' || compact === 'LOCK24' || compact === 'GRAN6') return null
				const map = {
					LOCK_12: [2, 1, 1],
					LOCK_6: [2, 2],
					LOCK_4: [3, 1],
					GRAN_3: [2, 1]
				}
				return map[key] ? [...map[key]] : null
			},

			randomUniqueDigits(count, exclude = []) {
				const blocked = new Set(exclude)
				const pool = []
				for (let i = 0; i <= 9; i++) {
					if (!blocked.has(i)) pool.push(i)
				}
				return this.shuffleDigits(pool).slice(0, count)
			},

			shuffleDigits(arr) {
				const out = [...arr]
				for (let i = out.length - 1; i > 0; i--) {
					const j = Math.floor(Math.random() * (i + 1))
					;[out[i], out[j]] = [out[j], out[i]]
				}
				return out
			},

			changeQuickPickCount(delta) {
				const next = this.quickPickCount + delta
				if (next < 0 || next > 999) return
				this.quickPickCount = next
				this.quickPickCountStr = String(next)
				if (next === 0) {
					this.quickPickList = []
					this.quickPickVisibleCount = 20
				} else {
					this.generateQuickPick()
				}
			},

			/** 展开更多：每次显示量 +100 */
			showMoreQuickPick() {
				this.quickPickVisibleCount += 100
			},

			/** 清空机选列表，注数归零 */
			clearQuickPick() {
				this.quickPickList = []
				this.quickPickVisibleCount = 20
				this.quickPickCount = 0
				this.quickPickCountStr = '0'
			},

			onQpCountInput(e) {
				let val = (e.detail.value || '').replace(/[^0-9]/g, '')
				this.quickPickCountStr = val
			},

			/** 注数输入框：失焦后校验并生成 */
			onQpCountBlur() {
				let num = parseInt(this.quickPickCountStr, 10)
				if (isNaN(num) || num < 0) num = 0
				if (num > 999) num = 999
				this.quickPickCount = num
				this.quickPickCountStr = String(num)
				if (num === 0) {
					this.quickPickList = []
					this.quickPickVisibleCount = 20
				} else {
					this.generateQuickPick()
				}
			},

			// ─── PACKS 组合数量 ──────────────────────────────────
			getPackModeConfig() {
				if (this.activeMode && this.activeMode.key === 'packs') return this.activeMode
				return (this.modeList || []).find(m => m.key === 'packs') || null
			},

			getPackComponentMin(configKey) {
				const pack = this.getPackModeConfig()
				const components = (pack && pack.components) || {}
				return Math.max(1, Number(components[configKey]) || 1)
			},

			getPacksPrizeMap() {
				const pack = this.getPackModeConfig()
				return (pack && pack.children) ? pack.children : {}
			},

			getPacksQuantitySnapshot() {
				return this.packsQuantityList.reduce((map, item) => {
					map[item.configKey] = item.qty
					return map
				}, {})
			},

			changePacksQty(configKey, delta) {
				const minQty = this.getPackComponentMin(configKey)
				const cur = Math.max(minQty, Number(this.packsQuantities[configKey]) || minQty)
				const next = cur + delta
				if (next < minQty) return
				this.$set(this.packsQuantities, configKey, next)
			},

			/** 将所有已生成的机选号码加入投注单 */
			addAllQuickPickToSlip() {
				if (!this.ensureBetLogin()) return
				const mode = this.$t('bet.modes.' + this.activeMode.key)
				const configKey = this.activeMode.configKey
				const count = this.quickPickList.length
				const isPacks = this.activeMode.key === 'packs'
				const permutationType = this.getPermutationModeType(this.activeMode)
				const isLocks = ['LOCK', 'GRAN', 'COMPOUND', 'DAN_TUO'].indexOf(permutationType) !== -1
				const numberPositions = this.showNumberPositionSelect
					? [...this.activeNumberPositions].sort((a, b) => a - b)
					: []
				this.quickPickList.forEach((combo, i) => {
					const item = {
						_id: Date.now() + '_' + i + '_' + Math.random(),
						numbers: [...combo],
						mode,
						modeKey: this.activeMode.key,
						configKey,
						basePrizeRef: this.activeMode.basePrizeRef || '',
						prizeRate: Number(this.activeMode.prizeRate || 0),
						mpPrizeRate: Number(this.activeMode.mpPrizeRate || 0),
						mpStatus: this.activeMode.mpStatus !== false,
						price: this.unitPrice,
						mpAmount: this.mpAmount,
						session: this.activeSession.time
					}
					if (numberPositions.length) {
						item.positions = [...numberPositions]
						item.positionLabels = numberPositions.map(pos => this.$t('bet.posLabels.p' + (pos + 1)))
					}
					if (isPacks) {
						item.isPacks = true
						item.mergeMode = !!(this.activeMode.allowBetModeSwitch && this.packsMergeMode)
						item.packsQuantities = this.getPacksQuantitySnapshot()
						item.packsTotalQty = this.packsTotal || 1
						item.packsPrizeMap = this.getPacksPrizeMap()
					}
					if (isLocks) {
						item.isLocks = true
						item.mergeMode = !!(this.activeMode.allowBetModeSwitch && this.locksMergeMode)
						const perms = this._generatePermutations(combo)
						item.permutationModeType = permutationType
						item.hasPermutationDetail = perms.length > 0
						item.locksPermutations = perms
						item.locksPermCount = perms.length || (this.activeMode.betCount || 1)
					}
					this.betSlip.push(item)
				})
				this.quickPickList = []
        this.quickPickCount=0;
        this.quickPickCountStr='0';
				this.quickPickExpanded = false
				this.showTip(this.$t('bet.addedToSlip'), 'success', 800)
			},

		/**
			 * 返回 { label, total } 或 null。
			 */
			getBetPrize(bet) {
				const cut2 = (n) => Math.trunc((Number(n) || 0) * 100) / 100
				const fmt = (n) => cut2(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

				if (bet.isPacks) {
					const qtys = bet.packsQuantities || {}
					const prizeMap = bet.packsPrizeMap || this.getPacksPrizeMap()
					const keys = Object.keys(qtys).filter(key => prizeMap[key])
					if (!keys.length) return null
					const totalQty = keys.reduce((sum, key) => sum + (Number(qtys[key]) || 0), 0) || 1
					const totalBaseAmount = bet.mergeMode
						? Number(bet.price || 0)
						: Number(bet.price || 0) * totalQty
					const totalMpAmount = bet.mergeMode
						? Number(bet.mpAmount || 0)
						: Number(bet.mpAmount || 0) * totalQty
					const unitBase = totalBaseAmount / totalQty
					const unitMp = totalMpAmount / totalQty
					let trisPrize = 0
					let mpPrize = 0
					keys.forEach((key) => {
						const qty = Number(qtys[key]) || 0
						if (!qty) return
						const cfg = prizeMap[key] || {}
						const baseRate = Number(cfg.prizeRate || 0)
						const mpRate = Number(cfg.mpPrizeRate || 0)
						trisPrize += qty * unitBase * baseRate
						if (totalMpAmount > 0 && bet.mpStatus !== false && mpRate > 0) {
							mpPrize += qty * unitMp * mpRate
						}
					})
					trisPrize = cut2(trisPrize)
					mpPrize = cut2(mpPrize)
					if (!trisPrize && !mpPrize) return null
					if (mpPrize > 0) {
						return {
							total: fmt(trisPrize + mpPrize),
							tris: fmt(trisPrize),
							mp: fmt(mpPrize)
						}
					}
					return { total: fmt(trisPrize), tris: null, mp: null }
				}

				if (bet.isLocks) {
					const rawBaseRate = Number(bet.prizeRate || 0)
					const baseRate = isLock120Play(bet)
						? direct5PrizeRateForPositions(rawBaseRate, bet.positions)
						: rawBaseRate
					if (!baseRate) return null
					const count = Math.max(1, Number(bet.locksPermCount || 1))
					const totalBaseAmount = bet.mergeMode
						? Number(bet.price || 0)
						: Number(bet.price || 0) * count
					const totalMpAmount = bet.mergeMode
						? Number(bet.mpAmount || 0)
						: Number(bet.mpAmount || 0) * count
					const trisPrize = cut2((totalBaseAmount / count) * baseRate)
					if (bet.mpAmount > 0 && bet.mpStatus !== false) {
						const rawMpRate = Number(bet.mpPrizeRate || 0)
						const mpRate = isLock120Play(bet)
							? direct5PrizeRateForPositions(rawMpRate, bet.positions)
							: rawMpRate
						const mpPrize = cut2((totalMpAmount / count) * mpRate)
						if (mpPrize > 0) {
							return {
								total: fmt(trisPrize + mpPrize),
								tris: fmt(trisPrize),
								mp: fmt(mpPrize)
							}
						}
					}
					return { total: fmt(trisPrize), tris: null, mp: null }
				}

				if (bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length) {
					const maxRate = bet.sumSelectedKeys.reduce(
						(m, v) => Math.max(m, Number((bet.sumPrizeMap && bet.sumPrizeMap[v]) || 0)), 0)
					if (!maxRate) return null
					const trisPrize = cut2(bet.price * maxRate)
					if (bet.mpAmount > 0 && bet.mpStatus !== false && bet.mpPrizeRate > 0) {
						const mpPrize = cut2(bet.mpAmount * bet.mpPrizeRate)
						return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
					}
					return { total: fmt(trisPrize), tris: null, mp: null }
				}

				if (bet.isPositionDan && bet.betItemPrizeMap && Object.keys(bet.betItemPrizeMap).length) {
					const entries = Object.values(bet.betItemPrizeMap)
					const best = entries.reduce((b, v) =>
						Number(v.prizeRate || 0) > Number(b.prizeRate || 0) ? v : b, entries[0])
					const bestRate = Number(best.prizeRate || 0)
					if (!bestRate) return null
					const count = Math.max(1, Number(bet.danBetCount || 1))
					const unitBase = bet.mergeMode ? Number(bet.price || 0) / count : Number(bet.price || 0)
					const unitMp = bet.mergeMode ? Number(bet.mpAmount || 0) / count : Number(bet.mpAmount || 0)
					const trisPrize = cut2(unitBase * bestRate)
					const bestMpRate = Number(best.mpPrizeRate || 0)
					if (unitMp > 0 && bet.mpStatus !== false && bestMpRate > 0) {
						const mpPrize = cut2(unitMp * bestMpRate)
						return {
							total: fmt(trisPrize + mpPrize),
							tris: fmt(trisPrize),
							mp: fmt(mpPrize)
						}
					}
					return { total: fmt(trisPrize), tris: null, mp: null }
				}

				if (bet.isTypeBet && bet.betItemPrizeMap && Object.keys(bet.betItemPrizeMap).length) {
					const entries = Object.values(bet.betItemPrizeMap)
					// 选出 prizeRate 最高的项，并取其对应的 mpPrizeRate
					const best = entries.reduce((b, v) =>
						Number(v.prizeRate || 0) > Number(b.prizeRate || 0) ? v : b, entries[0])
					const bestRate = Number(best.prizeRate || 0)
					if (!bestRate) return null
					const trisPrize = cut2(bet.price * bestRate)
					const bestMpRate = Number(best.mpPrizeRate || 0)
					if (bet.mpAmount > 0 && bet.mpStatus !== false && bestMpRate > 0) {
						const mpPrize = cut2(bet.mpAmount * bestMpRate)
						return {
							total: fmt(trisPrize + mpPrize),
							tris: fmt(trisPrize),
							mp: fmt(mpPrize)
						}
					}
					return { total: fmt(trisPrize), tris: null, mp: null }
				}

				// 普通投注：倍率来自 gameBetConfig 映射后写入的注单快照
				const positions = isPositionScaledPrizePlay(bet) ? bet.positions : null
				const baseRate = direct5PrizeRateForPositions(bet.prizeRate, positions)
				if (!baseRate) return null
				const trisPrize = cut2(bet.price * baseRate)
				if (bet.mpAmount > 0 && bet.mpStatus !== false) {
					const mpPrize = cut2(bet.mpAmount * direct5PrizeRateForPositions(bet.mpPrizeRate, positions))
					if (mpPrize > 0) {
						return {
							total: fmt(trisPrize + mpPrize),
							tris: fmt(trisPrize),
							mp: fmt(mpPrize)
						}
					}
				}
				return { total: fmt(trisPrize), tris: null, mp: null }
			},

			scrollToSlip() {
				// Set scroll target; reset after animation so re-tapping works
				this.slipScrollTarget = 'betslip-anchor'
				setTimeout(() => { this.slipScrollTarget = '' }, 400)
			},
			getBetItemQuantity(bet) {
				if (bet.isPacks && !bet.mergeMode) return bet.packsTotalQty || 1
				if (bet.isLocks) return bet.mergeMode ? 1 : (bet.locksPermCount || 1)
				if (bet.isDan && bet.danBetCount) return bet.danBetCount
				if (bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length) return bet.sumSelectedKeys.length
				if (bet.isTypeBet && bet.betItemKeys && bet.betItemKeys.length) {
					return bet.betItemKeys.length * (bet.positions && bet.positions.length ? bet.positions.length : 1)
				}
				return 1
			},
			buildBetSubmitPayload() {
				const periodNos = this.selectedKeys.map((key) => String(key))
				const items = this.betSlip.map((bet) => {
					const item = {
						playCode: bet.configKey,
						modeKey: bet.modeKey || bet.key || '',
						numbers: Array.isArray(bet.numbers) ? bet.numbers.map((n) => Number(n)) : [],
						positions: bet.positions || [],
						selectedKeys: bet.sumSelectedKeys || bet.betItemKeys || [],
						sumItemKey: bet.sumItemKey || '',
						dragonPositions: bet.dtDragonPositions || [],
						tigerPositions: bet.dtTigerPositions || [],
						danRows: bet.danRows || [],
						unposN: bet.unposN || null,
						unposDigits: bet.unposDigits || [],
						danDigits: bet.dtuoDanText ? String(bet.dtuoDanText).split('').map((n) => Number(n)) : [],
						tuoDigits: bet.dtuoTuoText ? String(bet.dtuoTuoText).split('').map((n) => Number(n)) : [],
						mergeMode: !!bet.mergeMode,
						packsQuantities: bet.packsQuantities || {},
						basePrizeRef: bet.basePrizeRef || '',
						unitAmount: Number(bet.price || 0),
						mpAmount: Number(bet.mpAmount || 0),
						quantity: this.getBetItemQuantity(bet)
					}
					return item
				})

				return {
					gameCode: 'TRIS',
					periodNos,
					source: 'H5',
					items
				}
			},

			confirmBet() {
				if (this.submitting) return
				if (!this.betSlip.length) return
				if (!this.ensureBetLogin()) return
				if (this.hasClosedSelectedSession) {
					this.showTip(this.$t('bet.sessionClosed'), 'info', 1500)
					return
				}
				if (!this.ensureBalanceEnough()) return
				this.submitting = true
				let requestStarted = false
				uni.showModal({
					title: this.$t('bet.confirmBet'),
					content: this.$t('bet.confirmBetContent', { count: this.betSlip.length, amount: this.grandTotalAmount }),
					confirmText: this.$t('bet.confirm'),
					cancelText: this.$t('common.cancel'),
					success: (res) => {
						if (!res || !res.confirm) return
						requestStarted = true
						const payload = this.buildBetSubmitPayload()
						playerLotteryBet(payload)
							.then(() => {
								this.showTip(this.$t('bet.betSuccess'), 'success', 1500)
								setTimeout(() => {
									this.betSlip = []
									this.clearNumbers()
								}, 400)
							})
							.catch((error) => {
								console.error('[playerLotteryBet] submit failed:', error)
								this.showTip((error && (error.message || error.msg)) || this.$t('bet.betFail'), 'error', 1800)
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

			// ─── 赛程缓存加载 ────────────────────────────────────

			/**
			 * 缓存优先加载赛程
			 *
			 */
			loadSchedule() {
				if (hasDrawScheduleCache()) {
					this.applyScheduleData(
						getDrawScheduleCache(),
						getDrawScheduleCacheFetchedAt()
					)
					if (isDrawScheduleCacheStale()) {
						queryOpenDrawSchedule()
							.then((list) => {
								setDrawScheduleCache(list)
								this.applyScheduleData(list, Date.now())
							})
							.catch(() => {})
					}
				} else {
					queryOpenDrawSchedule()
						.then((list) => {
							setDrawScheduleCache(list)
							this.applyScheduleData(list, Date.now())
						})
						.catch(() => {})
				}
			},

			/**
			 * @param {Array} list      API 杩斿洖鐨勮禌绋嬪垪琛?
			 */
			applyScheduleData(list, fetchedAt, options = {}) {
				if (!Array.isArray(list) || list.length === 0) return

				const now = Date.now()
				const sessions = list.map((item) => {
					let drawTimeMs = 0
					if (item.drawDatetime) {
						const ts = Date.parse(String(item.drawDatetime).replace(' ', 'T'))
						if (Number.isFinite(ts) && ts > now) drawTimeMs = ts
					}
					if (!drawTimeMs && item.lastDrawTime != null && Number(item.lastDrawTime) > 0) {
						drawTimeMs = fetchedAt + Number(item.lastDrawTime) * 1000
					}

					return {
						key: String(item.periodNo),
						time: this.formatDrawTime(item.drawTime),
						date: this.formatDrawDate(item.drawDate),
						label: item.matchesCode,
						sublabel: String(item.periodNo),
						drawTimeMs,
						drawStatus: item.drawStatus
					}
				})

				this.sessions = sessions

				// 恢复已选中的场次；URL 指定 session 时优先定位到对应期号
				const optionSession = !this.ignoreOptionSessionOnce && this._pageOptions && this._pageOptions.session ? String(this._pageOptions.session) : ''
				const optionSessionFound = optionSession && sessions.some(s => s.key === optionSession)
				const kept = this.selectedKeys.filter(k => sessions.some(s => s.key === k))
				if (options && options.preferNext) {
					const expiredKey = String(options.expiredKey || '')
					const nextSession = sessions.find(s => s.key !== expiredKey && Number(s.drawTimeMs || 0) > Date.now())
						|| sessions.find(s => s.key !== expiredKey)
						|| sessions[0]
					this.selectedKeys = nextSession ? [nextSession.key] : []
					this.ignoreOptionSessionOnce = false
				} else {
					this.selectedKeys = optionSessionFound
						? [optionSession]
						: (kept.length > 0 ? kept : (sessions[0] ? [sessions[0].key] : []))
				}

				const primary = sessions.find(s => s.key === this.selectedKeys[0]) || sessions[0]
				if (primary) {
					this.activeSession = primary
					// 数据更新后确保选中 tab 可见（最小滚动，无动画）
					this.scrollTabIntoView(primary.key, false)
				}
			},

			// ─── Session tab 滚动控制 ────────────────────────────

			/**
			 * 记录 tab 横向滚动条的当前位移（非响应式，仅供计算用）
			 */
			onTabBarScroll(e) {
				this._tabScrollCurrentLeft = (e.detail && e.detail.scrollLeft) || 0
			},

			/**
			 * @param {string} key       session.key
			 */
			scrollTabIntoView(key, animate = true) {
				if (!key) return
				this.$nextTick(() => {
					const query = uni.createSelectorQuery().in(this)
					query.select('.session-scroll').boundingClientRect()
					query.select('#stab-' + key).boundingClientRect()
					query.exec((res) => {
						const container = res[0]
						const tab = res[1]
						if (!container || !tab) return

						const current = this._tabScrollCurrentLeft || 0
						const relLeft = tab.left - container.left
						const relRight = relLeft + tab.width
						const padding = 16

						let next = current
						if (relRight > container.width) {
							next = current + (relRight - container.width) + padding
						} else if (relLeft < 0) {
							// tab 宸︿晶瓒呭嚭锛氬悜宸︽渶灏忔粴鍔?
							next = current + relLeft - padding
						}
						// tab 完全可见：不滚动

						next = Math.max(0, next)
						if (next !== current) {
							this.tabScrollAnimate = animate
							this.tabScrollLeft = next
						}
					})
				})
			},

			/**
			 */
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

			/**
			 */
			formatDrawDate(value) {
				const text = String(value || '').trim()
				if (!text) return ''
				const parts = text.split('-')
				return parts.length >= 3 ? `${parts[1]}-${parts[2]}` : text
			}
		}
	}
</script>

<style>
	page {
		background: var(--th-bg);
	}

	* {
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	*::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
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

	/* ─── Page shell ─────────────────────────────────────── */

	.bet-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: var(--th-bg);
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		background:
			radial-gradient(circle at 10% 6%, rgba(var(--th-accent-rgb), 0.18), transparent 26%),
			radial-gradient(circle at 88% 22%, rgba(var(--th-blue-rgb), 0.14), transparent 22%),
			linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 50%, var(--th-bg) 100%);
		pointer-events: none;
	}

	/* ─── Fixed header ───────────────────────────────────── */

	.page-header {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		z-index: 20;
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.98) 60%, rgba(var(--th-bg-rgb), 0));
		padding: calc(env(safe-area-inset-top) + 18rpx) 24rpx 14rpx;
	}

	.header-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.game-title-block {
		flex: 1;
		min-width: 0;
	}

	.game-title-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.game-name {
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.game-name--countdown {
		color: #0C84DA;
		font-size: 28rpx;
		font-weight: 950;
		letter-spacing: 1rpx;
	}

	.game-name--urgent {
		color: #ef1738;
		animation: mobileUrgentCountdownColor 0.8s ease-in-out infinite alternate;
	}

	@keyframes mobileUrgentCountdownColor {
		0% {
			color: #ef1738;
			text-shadow: 0 0 8rpx rgba(239, 23, 56, 0.2);
		}
		100% {
			color: #8f061b;
			text-shadow: 0 0 12rpx rgba(143, 6, 27, 0.32);
		}
	}

	.game-schedule {
		display: block;
		margin-top: 6rpx;
		color: rgba(var(--th-tx-rgb), 0.64);
		font-size: 18rpx;
		font-weight: 600;
	}

	.game-schedule--warning {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 18rpx;
		font-weight: 700;
	}

	.game-schedule--closed {
		color: var(--th-danger-2);
		font-size: 20rpx;
		font-weight: 850;
	}

	.header-record-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		gap: 7rpx;
		min-width: 0;
		padding: 12rpx 15rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.09);
	}

	.header-record-text {
		max-width: 180rpx;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--th-accent);
		font-size: 20rpx;
		font-weight: 850;
		line-height: 1;
	}

	/* ─── Session tabs ───────────────────────────────────── */

	.session-bar {
		padding-top: 8rpx;
		border-bottom: 1rpx solid rgba(var(--th-accent-rgb), 0.1);
		box-shadow: inset 0 -18rpx 34rpx rgba(var(--th-shadow-rgb), 0.18);
	}

	.session-hint-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 12rpx 6rpx ;
    border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
    border-radius: 9rpx;
    background: rgba(var(--th-accent-rgb), 0.09);
    margin: 0 18rpx;
	}

	.session-hint-text {
		color: rgb(217 236 228 / 0.86);
		font-size: 20rpx;
		font-weight: 500;
		line-height: 1.2;
	}

	.session-scroll {
		width: 100%;
		white-space: nowrap;
	}

	.session-tabs {
		display: flex;
		align-items: center;
		padding: 0 16rpx 12rpx;
	}

	.session-tab {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 140rpx;
		box-sizing: border-box;
		padding: 14rpx 10rpx;
		gap: 4rpx;
		margin: 6rpx 4rpx;
		border-radius: 10rpx;
		background: rgba(var(--th-dk-0c1b1c-rgb), 0.72);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		flex-shrink: 0;
		overflow: hidden;
	}

	.session-tab.active {
		box-shadow: inset 0 0 0 2rpx rgba(var(--th-accent-rgb), 0.85), 0 10rpx 26rpx rgba(var(--th-accent-rgb), 0.08);
		background: linear-gradient(180deg, rgba(var(--th-dk-0c3a25-rgb), 0.66), rgba(var(--th-dk-091f1c-rgb), 0.86));
		border-color: rgba(var(--th-accent-rgb), 0.55);
	}

	.session-tab.active::after {
		content: '';
		position: absolute;
		bottom: -4rpx;
		left: 50%;
		transform: translateX(-50%);
		width: 8rpx;
		height: 8rpx;
		background: var(--th-accent);
		border-radius: 50%;
	}

	.session-check-corner {
		position: absolute;
		top: 0;
		right: 0;
		width: 30rpx;
		height: 30rpx;
		border-radius: 0 10rpx 0 18rpx;
		background: #18d66a;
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
		color: rgba(var(--th-tx-rgb), 0.66);
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1.2;
	}

	.session-tab.active .tab-date {
		color: rgba(var(--th-accent-rgb), 0.78);
	}

	.tab-time {
		color: rgba(var(--th-tx-rgb), 0.96);
		font-size: 27rpx;
		font-weight: 850;
		line-height: 1.2;
	}

	.session-tab.active .tab-time {
		color: var(--th-accent-10);
	}

	.tab-name {
		color: rgba(var(--th-tx-rgb), 0.78);
		font-size: 19rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.session-tab.active .tab-name {
		color: rgba(var(--th-accent-rgb), 0.9);
	}

	.tab-sub {
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 17rpx;
		font-weight: 600;
	}

	.session-tab-arrow {
		display: flex;
		align-items: center;
		padding: 0 8rpx;
	}

	/* ─── Content scroll ─────────────────────────────────── */

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: var(--real-vh, 100lvh);
	}

	/* Pushes scroll content below the fixed header */
	.header-spacer {
		height: calc(env(safe-area-inset-top) + 100rpx);
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding-left: 24rpx;
		padding-right: 24rpx;
	}

	.bottom-spacer {
		height: calc(env(safe-area-inset-bottom) + 148rpx);
	}

	.bottom-spacer.with-add-slip {
		height: calc(env(safe-area-inset-bottom) + 236rpx);
	}

	.bottom-spacer.with-bottom-panels {
		height: calc(env(safe-area-inset-bottom) + 650rpx);
	}

	/* ─── Cards ──────────────────────────────────────────── */

	.card {
		margin-top: 20rpx;
		padding: 24rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
		border-radius: 20rpx;
		background: rgba(var(--th-panel-rgb), 0.88);
	}

	.card-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.card-row--type-bet {
		min-height: 30px;
	}

	/* betItems 布局A：头部标题，撑满剩余宽度，与 pick-tab 等高 */
	.type-bet-items-label--header {
		flex: 1;
		font-size: 23rpx;
		font-weight: 600;
		color: rgba(var(--th-tx-rgb), 0.75);
		line-height: 1;
	}

	.row-label {
		color: rgba(var(--th-tx-rgb), 0.9);
		font-size: 26rpx;
		font-weight: 900;
	}

	.row-label-dim {
		color: rgba(var(--th-tx-rgb), 0.66);
		font-size: 24rpx;
		font-weight: 700;
	}

	/* ─── Mode selector ──────────────────────────────────── */

	.mode-row {
		flex-wrap: nowrap;
	}

	.mode-selector {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 10rpx 20rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
		border-radius: 12rpx;
		background: rgba(var(--th-accent-rgb), 0.08);
	}

	.mode-value {
		color: var(--th-accent);
		font-size: 24rpx;
		font-weight: 800;
	}

	.rules-btn {
		display: flex;
		align-items: center;
		gap: 4rpx;
		margin-left: auto;
		flex-shrink: 0;
	}

	.rules-text {
		color: rgba(var(--th-tx-rgb), 0.64);
		font-size: 22rpx;
		font-weight: 500;
	}

	.bet-hint-rules-btn {
		min-height: 44rpx;
		padding: 0 2rpx 0 12rpx;
	}

	.clear-btn {
		display: flex;
		align-items: center;
		gap: 6rpx;
		margin-left: auto;
	}

	.clear-text {
		color: rgba(var(--th-tx-rgb), 0.64);
		font-size: 24rpx;
		font-weight: 700;
	}

	.slip-header-actions {
		display: flex;
		align-items: center;
		gap: 16rpx;
		margin-left: auto;
	}

	.slip-header-actions .clear-btn {
		margin-left: 0;
	}

	/* ─── Tab 切换动画 ──────────────────────────────────── */

	.pick-tab-body {
		overflow: hidden;
	}

	.tab-slide-left {
		animation: tabSlideFromRight 220ms ease;
	}

	.tab-slide-right {
		animation: tabSlideFromLeft 220ms ease;
	}

	@keyframes tabSlideFromRight {
		from { transform: translateX(28rpx); opacity: 0; }
		to   { transform: translateX(0);     opacity: 1; }
	}

	@keyframes tabSlideFromLeft {
		from { transform: translateX(-28rpx); opacity: 0; }
		to   { transform: translateX(0);      opacity: 1; }
	}

	/* ─── Pick tabs ─────────────────────────────────────── */

	.pick-tabs {
		display: flex;
		align-items: center;
		gap: 6rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
		border-radius: 12rpx;
		padding: 4rpx;
	}

	.pick-tab {
		padding: 10rpx 24rpx;
		border-radius: 10rpx;
		transition: background 180ms ease;
	}

	.pick-tab.active {
		background: rgba(var(--th-accent-rgb), 0.18);
	}

	.pick-tab-text {
		color: rgba(var(--th-tx-rgb), 0.66);
		font-size: 24rpx;
		font-weight: 700;
	}

	.pick-tab.active .pick-tab-text {
		color: var(--th-accent);
	}

	/* ─── Number card ────────────────────────────────────── */

	.number-card {
		padding-bottom: 20rpx;

	/* Two-column body */
	}

	.mode-top-tabs {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 5rpx;
		border-radius: 16rpx;
		background: rgba(var(--th-ink-rgb), 0.055);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		margin-bottom: 14rpx;
	}

	.mode-top-tab {
		position: relative;
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 56rpx;
		border-radius: 13rpx;
		transition: background 180ms ease, box-shadow 180ms ease;
	}

	.mode-top-tab.active {
		background: rgba(var(--th-accent-rgb), 0.2);
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-accent-rgb), 0.28);
	}

	.mode-top-tab-text {
		color: rgba(var(--th-tx-rgb), 0.68);
		font-size: 24rpx;
		font-weight: 850;
		line-height: 1;
	}

	.mode-top-tab.active .mode-top-tab-text {
		color: var(--th-accent);
	}

	.mode-top-hot {
		position: absolute;
		top: -8rpx;
		right: 12rpx;
		height: 22rpx;
		padding: 0 8rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, #56B3F6, #ff3f6d);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.mode-top-hot-text {
		color: var(--th-tx-strong);
		font-size: 14rpx;
		font-weight: 950;
		line-height: 1;
	}

	.mode-choice-scroll {
		width: 100%;
		margin-bottom: 8rpx;
		white-space: nowrap;
	}

	.mode-choice-row {
		display: flex;
		gap: 10rpx;
		padding-bottom: 2rpx;
	}

	.mode-choice-card {
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: 132rpx;
		min-height: 82rpx;
		box-sizing: border-box;
		padding: 12rpx 12rpx;
		border-radius: 16rpx;
		background: rgba(var(--th-ink-rgb), 0.04);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.09);
	}

	.mode-choice-card.active {
		background: rgba(var(--th-accent-rgb), 0.1);
		border-color: rgba(var(--th-accent-rgb), 0.42);
		box-shadow: 0 0 18rpx rgba(var(--th-accent-rgb), 0.12);
	}

	.mode-choice-name {
		color: rgba(var(--th-tx-rgb), 0.78);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1.15;
		white-space: normal;
	}

	.mode-choice-card.active .mode-choice-name {
		color: var(--th-accent);
	}

	.mode-choice-rate {
		margin-top: 4rpx;
		color: #5DB7F6;
		font-size: 18rpx;
		font-weight: 950;
		line-height: 1;
	}

	.mode-choice-dots {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-height: 18rpx;
		margin: 0 0 14rpx;
	}

	.mode-choice-dot {
		width: 8rpx;
		height: 8rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-tx-rgb), 0.22);
		transition: width 180ms ease, background 180ms ease, box-shadow 180ms ease;
	}

	.mode-choice-dot.active {
		width: 28rpx;
		background: var(--th-accent);
		box-shadow: 0 0 12rpx rgba(var(--th-accent-rgb), 0.28);
	}

	.bet-body {
		display: flex;
		gap: 16rpx;
		margin-top: 18rpx;
		align-items: stretch;
	}

	.bet-body--no-header {
		margin-top: 18rpx;
	}

	.bet-left {
		flex: 1;
		min-width: 0;
		min-height: 562rpx;
	}

	/* betItems 模式：取消最小高度，内容自适应 */
	.bet-left--type-items {
		min-height: 0;
	}

	.bet-panel-section {
		border-radius: 16rpx;
		padding: 14rpx 16rpx;
		margin-bottom: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.028);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.05);
	}

	.bet-input-section {
		margin-bottom: 0;
	}

	.input-mode-action-row,
	.quick-mode-top-row,
	.input-pick-tabs-row {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		margin-bottom: 14rpx;
	}

	.input-pick-tabs-row {
		justify-content: flex-start;
	}

	.pick-tabs--mode {
		width: auto;
		min-width: 328rpx;
		min-height: 56rpx;
		padding: 4rpx;
		border-radius: 16rpx;
		background: rgba(var(--th-dk-0a161f-rgb), 0.72);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		box-shadow: none;
		box-sizing: border-box;
	}

	.pick-tabs--mode .pick-tab {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-width: 156rpx;
		height: 48rpx;
		padding: 0 16rpx;
		border-radius: 12rpx;
		color: rgba(var(--th-tx-rgb), 0.62);
		border: 1rpx solid transparent;
		background: transparent;
		box-sizing: border-box;
	}

	.pick-tabs--mode .pick-tab.active {
		color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.1);
		border-color: rgba(var(--th-accent-rgb), 0.42);
		box-shadow: inset 0 0 14rpx rgba(var(--th-accent-rgb), 0.08);
	}

	.pick-tabs--mode .pick-tab-text {
		color: currentColor;
		font-size: 22rpx;
		font-weight: 820;
	}

	.pick-mode-switch {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-height: 48rpx;
		padding: 0 16rpx;
		border-radius: 14rpx;
		color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.11);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.34);
		box-sizing: border-box;
	}

	.pick-mode-switch:active {
		background: rgba(var(--th-accent-rgb), 0.18);
	}

	.pick-mode-switch-text {
		color: currentColor;
		font-size: 22rpx;
		font-weight: 850;
		line-height: 1;
	}

	/* 无选位玩法：右对齐的清空按钮行 */
	.input-clear-row {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 10rpx;
	}

	.pos-clear-btn {
		flex-shrink: 0;
		margin-left: 0;
	}

	.pos-clear-btn .clear-text {
		font-size: 22rpx;
	}

	.bet-left-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 4rpx;
		margin-bottom: 4rpx;
	}

	.bet-left-title {
		color: rgba(var(--th-tx-rgb), 0.95);
		font-size: 25rpx;
		font-weight: 800;
	}

	.mode-brief-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin: 2rpx 0 10rpx;
	}

	.mode-brief-text {
		flex: 1;
		min-width: 0;
		color: rgba(var(--th-accent-rgb), 0.72);
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1.35;
	}
	/* Legacy right panel styles kept for mode picker fallback */

	.bet-right {
		position: relative;
		width: 174rpx;
		flex-shrink: 0;
		align-self: stretch;
		min-height: 620rpx;
		overflow: hidden;
	}

	.bet-right-scroll {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		height: auto;
	}

	.bet-right-scroll-with-tabs {
		top: 74rpx;
	}

	.right-panel-body {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	/* ── 右侧面板 tab 切换滑入动画 ─────────────────────────── */
	@keyframes rightSlideInFromRight {
		from { opacity: 0; transform: translateX(24px); }
		to   { opacity: 1; transform: translateX(0); }
	}

	@keyframes rightSlideInFromLeft {
		from { opacity: 0; transform: translateX(-24px); }
		to   { opacity: 1; transform: translateX(0); }
	}

	.right-tab-slide-left {
		animation: rightSlideInFromRight 220ms ease-out both;
	}

	.right-tab-slide-right {
		animation: rightSlideInFromLeft 220ms ease-out both;
	}

	.right-tab-bar {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		display: flex;
		gap: 4rpx;
		flex-shrink: 0;
		background: rgba(var(--th-accent-rgb), 0.08);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 12rpx;
		padding: 4rpx;
		animation: rightTabGlow 2.4s ease-in-out infinite;
	}

	@keyframes rightTabGlow {
		0%, 100% { box-shadow: 0 0 0 rgba(var(--th-accent-rgb), 0); }
		50%      { box-shadow: 0 0 14rpx rgba(var(--th-accent-rgb), 0.35); }
	}

	.right-tab {
		position: relative;
		flex: 1;
		padding: 9rpx 0;
		text-align: center;
		border-radius: 9rpx;
		transition: background 200ms ease;
	}

	.right-tab.active {
		background: rgba(var(--th-accent-rgb), 0.22);
		box-shadow: 0 2rpx 8rpx rgba(var(--th-accent-rgb), 0.2);
	}

	.right-tab-text {
		display: block;
		max-width: 100%;
		font-size: 20rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.7);
		letter-spacing: 0.5rpx;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.right-tab.active .right-tab-text {
		color: var(--th-accent);
	}

	/* 进阶玩法 Hot 标识：固定右上角 + 放大缩小动画 */
	.right-tab-hot {
		position: absolute;
		top: -12rpx;
		right: -10rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 2rpx;
		height: 24rpx;
		padding: 0 8rpx 0 5rpx;
		border-radius: 12rpx 12rpx 12rpx 2rpx;
		background: linear-gradient(135deg, var(--th-orange-2) 0%, #ff4d6d 100%);
		z-index: 5;
		animation: hotGlow 1.8s ease-in-out infinite;
	}

	.right-tab-hot-flame {
		font-size: 15rpx;
		line-height: 1;
		animation: hotFlicker 0.9s ease-in-out infinite;
		transform-origin: center bottom;
	}

	.right-tab-hot-text {
		font-size: 15rpx;
		font-weight: 800;
		color: var(--th-tx-strong);
		letter-spacing: 0.6rpx;
		line-height: 1;
		text-transform: uppercase;
	}

	@keyframes hotGlow {
		0%, 100% { box-shadow: 0 0 4rpx rgba(255, 77, 90, 0.4); }
		50%      { box-shadow: 0 0 14rpx rgba(255, 77, 90, 0.75); }
	}

	@keyframes hotFlicker {
		0%, 100% { transform: translateY(0) scale(1); opacity: 1; }
		50%      { transform: translateY(-1rpx) scale(1.1); opacity: 0.85; }
	}

	.mode-panel-item {
		display: flex;
		align-items: center;
		gap: 10rpx;
		padding: 13rpx 10rpx;
		border-radius: 10rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.09);
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.mode-panel-item.active {
		background: rgba(var(--th-accent-rgb), 0.1);
		border-color: rgba(var(--th-accent-rgb), 0.35);
	}

	.mode-panel-label {
		flex: 1;
		min-width: 0;
		color: rgba(var(--th-tx-rgb), 0.65);
		font-size: 21rpx;
		font-weight: 800;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.mode-panel-item.active .mode-panel-label {
		color: var(--th-accent);
	}

	/* ── 分组容器 ── */
	.mode-group-wrap {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	/* 分组标题行：复用 mode-panel-item，右侧加箭头 */
	.mode-group-header {
		justify-content: space-between;
	}

	.mode-group-header.active {
		background: rgba(var(--th-accent-rgb), 0.08);
		border-color: rgba(var(--th-accent-rgb), 0.28);
	}

	.mode-group-header.active .mode-panel-label {
		color: rgba(var(--th-accent-rgb), 0.9);
	}

	.mode-group-children {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		padding-left: 10rpx;
		animation: groupSlideDown 220ms ease-out both;
	}

	@keyframes groupSlideDown {
		from {
			opacity: 0;
			transform: translateY(-10px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	/* 瀛愰」 tile */
	.mode-panel-child {
		display: flex;
		align-items: center;
		padding: 7rpx 12rpx;
		min-height: 58rpx;
		border-radius: 8rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		background: rgba(var(--th-ink-rgb), 0.03);
	}

	.mode-panel-child.active {
		background: rgba(var(--th-accent-rgb), 0.12);
		border-color: rgba(var(--th-accent-rgb), 0.4);
	}

	.mode-child-label {
		flex: 1;
		min-width: 0;
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 20rpx;
		font-weight: 700;
		line-height: 24rpx;
		white-space: normal;
		word-break: break-word;
		overflow: visible;
		text-overflow: clip;
	}

	.mode-panel-child.active .mode-child-label {
		color: var(--th-accent);
	}

	/* PACKS icon text spacing */
	.mode-label-group {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 5rpx;
		min-width: 0;
	}

	.mode-label-group .mode-panel-label {
		flex: 1;
	}

	.mode-item-inner {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 3rpx;
	}

	.mode-item-inner .mode-label-group,
	.mode-item-inner .mode-panel-label,
	.mode-item-inner .mode-child-label {
		flex: 0 1 auto;
	}

	.mode-rate {
		color: #5DB7F6;
		font-size: 19rpx;
		font-weight: 900;
		line-height: 1.1;
		letter-spacing: 0.3rpx;
		white-space: nowrap;
	}

	.mode-panel-item.active .mode-rate,
	.mode-panel-child.active .mode-rate {
		color: #64E2FB;
		text-shadow: 0 0 10rpx rgba(93, 183, 246, 0.35);
	}

	/* Slot & numpad overrides for narrower left panel */
	.bet-left .slots-wrap {
		gap: 10rpx;
	}

	.bet-left .num-slot {
		flex: 1;
		width: auto;
		height: 68rpx;
	}

	.bet-left .slot-digit {
		font-size: 40rpx;
	}

	.bet-left .numpad-row {
		gap: 8rpx;
	}

	.bet-left .numpad-key {
		height: 78rpx;
	}

	.bet-left .key-digit {
		font-size: 36rpx;
	}

	.bet-left .quick-row {
		gap: 8rpx;
	}

	.bet-left .quick-btn {
		height: 58rpx;
	}



	/* Slots */
	.slots-wrap {
		display: flex;
		justify-content: center;
		gap: 16rpx;
		margin: 28rpx 0 24rpx;
	}

	.num-slot {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 88rpx;
		height: 88rpx;
		border: 2rpx solid rgba(var(--th-ink-rgb), 0.14);
		border-radius: 16rpx;
		background: rgba(var(--th-ink-rgb), 0.04);
		transition: border-color 160ms ease, background 160ms ease;
	}

	.num-slot.is-active {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.1);
		box-shadow: 0 0 0 3rpx rgba(var(--th-accent-rgb), 0.18);
	}

	.num-slot.is-filled {
		border-color: rgba(var(--th-accent-rgb), 0.45);
		background: rgba(var(--th-accent-rgb), 0.06);
	}

	.num-slot.is-filled.is-active {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.14);
	}

	.num-slot.is-disabled {
		border-color: rgba(var(--th-ink-rgb), 0.08);
		background: rgba(var(--th-ink-rgb), 0.02);
		pointer-events: none;
		cursor: not-allowed;
	}

	.num-slot.is-disabled .slot-digit {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 62rpx;
		font-weight: 300;
		line-height: 1;
	}

	.slot-digit {
		color: var(--th-accent);
		font-size: 42rpx;
		font-weight: 900;
		line-height: 1;
	}

	/* digitPattern hint row */
	.pattern-hint-row {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6rpx;
		margin: 6rpx 0 10rpx;
	}

	.pattern-hint-badge {
		padding: 4rpx 14rpx;
		border-radius: 8rpx;
		background: rgba(var(--th-accent-rgb), 0.1);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.35);
	}

	.pattern-hint-badge-text {
		color: var(--th-accent);
		font-size: 22rpx;
		font-weight: 900;
		letter-spacing: 3rpx;
	}

	.pattern-hint-desc {
		color: rgba(var(--th-tx-rgb), 0.58);
		font-size: 22rpx;
		line-height: 1.4;
	}

	.type-bet-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 24rpx 16rpx 12rpx;
		gap: 12rpx;
	}

	/* betItems 妯″紡锛氬乏瀵归綈锛岄《閮ㄧ揣璐?*/
	.type-bet-wrap--items {
		align-items: flex-start;
		padding: 4rpx 0 12rpx;
		gap: 10rpx;
	}

	.type-bet-icon-row {
		display: flex;
		justify-content: center;
	}

	.type-bet-icon-badge {
		width: 80rpx;
		height: 80rpx;
		border-radius: 50%;
		background: linear-gradient(135deg, rgba(var(--th-amber-2-rgb), 0.22), rgba(13, 147, 242, 0.14));
		border: 2rpx solid rgba(var(--th-amber-7-rgb), 0.35);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.type-bet-icon-text {
		color: rgba(var(--th-amber-2-rgb), 0.9);
		font-size: 36rpx;
		line-height: 1;
	}

	.type-bet-name {
		color: var(--th-tx-strong);
		font-size: 28rpx;
		font-weight: 800;
		text-align: center;
		line-height: 1.3;
	}

	.type-bet-desc {
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 20rpx;
		text-align: center;
		line-height: 1.6;
	}

	.type-bet-hint-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-top: 4rpx;
	}

	.type-bet-hint {
		color: rgba(var(--th-accent-rgb), 0.7);
		font-size: 19rpx;
	}

	/* 注单中的类型投注标识 */
	.slip-type-badge-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
		padding: 6rpx 0;
	}

	.slip-type-icon-badge {
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		background: linear-gradient(135deg, rgba(var(--th-amber-2-rgb), 0.2), rgba(13, 147, 242, 0.12));
		border: 1rpx solid rgba(var(--th-amber-7-rgb), 0.3);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.slip-type-icon-text {
		color: rgba(var(--th-amber-2-rgb), 0.85);
		font-size: 20rpx;
		line-height: 1;
	}

	.slip-type-label {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 20rpx;
	}

	.slip-type-bet-items {
		display: flex;
		flex-wrap: wrap;
		gap: 6rpx;
	}

	.slip-type-bet-item {
		color: rgba(var(--th-accent-rgb), 0.85);
		font-size: 19rpx;
		font-weight: 700;
		background: rgba(var(--th-accent-rgb), 0.08);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.25);
		border-radius: 6rpx;
		padding: 2rpx 10rpx;
	}

	.type-bet-items-label {
		color: rgba(var(--th-tx-rgb), 0.65);
		font-size: 23rpx;
		font-weight: 600;
		text-align: left;
		margin-bottom: 10rpx;
	}

	/* 全选行 */
	.type-bet-select-all {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-bottom: 4rpx;
	}

	.type-bet-select-all-box {
		width: 32rpx;
		height: 32rpx;
		border-radius: 8rpx;
		border: 1rpx solid rgba(var(--th-tx-rgb), 0.25);
		background: rgba(var(--th-ink-rgb), 0.04);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.type-bet-select-all-box.checked {
		border-color: rgba(var(--th-accent-rgb), 0.6);
		background: rgba(var(--th-accent-rgb), 0.12);
	}

	.type-bet-select-all-text {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 23rpx;
		font-weight: 700;
	}

	.type-bet-items-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 8rpx;
		width: 100%;
	}

	.type-bet-item-chip {
		display: flex;
		flex-direction: column;
		/* 2列：(100% - 1×gap) / 2 */
		width: calc((100% - 8rpx) / 2);
		padding: 12rpx 12rpx 10rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-tx-rgb), 0.1);
		background: rgba(var(--th-ink-rgb), 0.04);
		box-sizing: border-box;
		gap: 6rpx;
	}

	.type-bet-item-chip.active {
		border-color: rgba(var(--th-accent-rgb), 0.5);
		background: rgba(var(--th-accent-rgb), 0.1);
	}

	/* 上半行：名称 + 倍率 */
	.type-bet-item-chip-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.type-bet-item-chip-key {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1.3;
		flex: 1;
	}

	.type-bet-item-chip.active .type-bet-item-chip-key {
		color: var(--th-accent);
	}

	.type-bet-item-chip-prize {
		color: rgba(var(--th-amber-2-rgb), 0.9);
		font-size: 22rpx;
		font-weight: 800;
		margin-left: 6rpx;
		flex-shrink: 0;
	}

	/* 下半行：说明文字，最多两行，不足两行高度预留 */
	.type-bet-item-chip-hint {
		color: rgba(var(--th-tx-rgb), 0.58);
		font-size: 19rpx;
		line-height: 1.4;
		height: 54rpx;
		overflow: hidden;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		width: 100%;
	}

	.type-bet-item-chip.active .type-bet-item-chip-hint {
		color: rgba(var(--th-accent-rgb), 0.5);
	}

	.sum-wrap {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		width: 100%;
	}

	/* 顶部行：下拉 + 全包 */
	.sum-top-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		width: 100%;
	}

	.sum-select-all {
		margin-bottom: 0;
		flex-shrink: 0;
	}

	.sum-select-count {
		margin-left: 4rpx;
	}

	/* 无下拉时全包靠右 */
	.sum-top-row--end {
		justify-content: flex-end;
	}

	/* 位数下拉 */
	.sum-dropdown {
		position: relative;
		width: 240rpx;
		flex-shrink: 0;
		z-index: 20;
	}

	/* 选号区域：固定高度可滚动 */
	.sum-grid-scroll {
		height: 480rpx;
		width: 100%;
	}

	.sum-grid-scroll--tall {
		height: 640rpx;
	}

	.span-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		width: 100%;
	}

	.span-cell {
		display: flex;
		align-items: center;
		gap: 14rpx;
		/* Two columns */
		width: calc((100% - 12rpx) / 2);
		padding: 12rpx 16rpx;
		border-radius: 14rpx;
		border: 1rpx solid rgba(var(--th-tx-rgb), 0.1);
		background: rgba(var(--th-ink-rgb), 0.04);
		box-sizing: border-box;
	}

	.span-cell.active {
		border-color: rgba(var(--th-accent-rgb), 0.5);
		background: rgba(var(--th-accent-rgb), 0.1);
	}

	.span-cell-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 52rpx;
		height: 52rpx;
		flex-shrink: 0;
		border-radius: 12rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.span-cell.active .span-cell-badge {
		background: rgba(var(--th-accent-rgb), 0.2);
	}

	.span-cell-num {
		font-size: 32rpx;
		font-weight: 800;
		color: rgba(var(--th-tx-rgb), 0.9);
		line-height: 1;
	}

	.span-cell.active .span-cell-num {
		color: var(--th-accent);
	}

	.span-cell-prize {
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(var(--th-amber-2-rgb), 0.9);
		line-height: 1;
	}

	/* 数字和值未选满定位时的占位 */
	.sum-grid-empty {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 200rpx;
		width: 100%;
	}

	.sum-grid-empty-text {
		font-size: 22rpx;
		color: rgba(var(--th-tx-rgb), 0.58);
	}

	.compound-wrap {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
		width: 100%;
	}

	.unpos-tiers {
		display: flex;
		gap: 10rpx;
		width: 100%;
	}

	.unpos-tier {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2rpx;
		padding: 10rpx 0;
		border-radius: 12rpx;
		border: 2rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.unpos-tier.active {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.14);
	}

	.unpos-tier-n {
		font-size: 24rpx;
		font-weight: 800;
		color: rgba(var(--th-tx-rgb), 0.7);
		line-height: 1.1;
	}

	.unpos-tier.active .unpos-tier-n {
		color: var(--th-accent);
	}

	.unpos-tier-rate {
		font-size: 18rpx;
		font-weight: 600;
		color: rgba(var(--th-amber-2-rgb), 0.9);
		line-height: 1.1;
	}

	.compound-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		width: 100%;
	}

	.compound-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		width: 100%;
	}

	.compound-key {
		display: flex;
		align-items: center;
		justify-content: center;
		/* Five columns */
		width: calc((100% - 48rpx) / 5);
		height: 76rpx;
		border-radius: 14rpx;
		border: 2rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.04);
		box-sizing: border-box;
	}

	.compound-key.active {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.14);
	}

	.compound-key-text {
		font-size: 34rpx;
		font-weight: 800;
		color: rgba(var(--th-tx-rgb), 0.85);
	}

	.compound-key.active .compound-key-text {
		color: var(--th-accent);
	}

	.compound-key--disabled {
		opacity: 0.28;
		pointer-events: none;
	}

	.dtuo-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		width: 100%;
	}

	.dtuo-row {
		display: flex;
		align-items: center;
		gap: 14rpx;
		width: 100%;
		margin-bottom: 6rpx;
	}

	.dtuo-row--tuo {
		margin-top: 8rpx;
	}

	.dtuo-row-label {
		flex-shrink: 0;
		font-size: 26rpx;
		font-weight: 900;
	}

	.dtuo-row-label--dan { color: var(--th-danger); }
	.dtuo-row-label--tuo { color: var(--th-accent); }

	.dtuo-slots {
		display: flex;
		gap: 12rpx;
	}

	.dtuo-slot {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 64rpx;
		height: 64rpx;
		border-radius: 12rpx;
		border: 1rpx dashed rgba(var(--th-danger-rgb), 0.4);
		background: rgba(var(--th-danger-rgb), 0.06);
	}

	.dtuo-slot.filled {
		border-style: solid;
		border-color: rgba(var(--th-danger-rgb), 0.6);
		background: rgba(var(--th-danger-rgb), 0.16);
	}

	.dtuo-slot-text {
		font-size: 30rpx;
		font-weight: 800;
		color: var(--th-danger);
	}

	.dtuo-dan-key.active {
		border-color: rgba(var(--th-danger-rgb), 0.6) !important;
		background: rgba(var(--th-danger-rgb), 0.14) !important;
	}

	.dtuo-dan-key.active .compound-key-text {
		color: var(--th-danger) !important;
	}

	.dtuo-dan-key {
		position: relative;
	}

	.dtuo-dan-badge {
		position: absolute;
		top: -8rpx;
		right: -8rpx;
		padding: 0 6rpx;
		height: 26rpx;
		line-height: 26rpx;
		border-radius: 13rpx;
		background: var(--th-danger);
		color: var(--th-tx-strong);
		font-size: 16rpx;
		font-weight: 800;
	}

	.dtuo-tuo-hint {
		margin-top: 4rpx;
	}

	/* 定位胆：每个定位一列，0-9 竖排 */
	.dan-columns {
		display: flex;
		gap: 12rpx;
		width: 100%;
	}

	.dan-col {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.dan-col-label {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 48rpx;
		border-radius: 10rpx;
		border: 2rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.04);
		margin-bottom: 4rpx;
	}

	.dan-col-label.active {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.18);
	}

	.dan-col-label-text {
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.6);
	}

	.dan-col-label.active .dan-col-label-text {
		color: var(--th-accent);
	}

	.dan-col-key {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 50rpx;
		border-radius: 10rpx;
		border: 2rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.04);
		box-sizing: border-box;
	}

	.dan-col-key.active {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.14);
	}

	.dan-col-key-text {
		font-size: 26rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.85);
	}

	.dan-col-key.active .dan-col-key-text {
		color: var(--th-accent);
	}

	.dan-col-key--disabled {
		opacity: 0.3;
		pointer-events: none;
	}

	.locks-perms-more {
		width: 100%;
		margin-top: 8rpx;
		font-size: 20rpx;
		color: rgba(var(--th-tx-rgb), 0.62);
		text-align: center;
	}

	.pos-select {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		width: 100%;
	}

	.number-pos-select {
		margin-bottom: 14rpx;
	}

	.pos-select-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		width: 100%;
	}

	.pos-select-head-actions {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex-shrink: 0;
	}

	.pos-select-hint-wrap {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex: 1;
		min-width: 0;
	}

	.pos-select-hint {
		flex: 1;
		min-width: 0;
		font-size: 22rpx;
		color: rgba(var(--th-tx-rgb), 0.72);
		line-height: 1.3;
	}

	.pos-select-badge {
		flex-shrink: 0;
		padding: 2rpx 12rpx;
		border-radius: 8rpx;
		background: rgba(var(--th-accent-rgb), 0.14);
		color: var(--th-accent);
		font-size: 21rpx;
		font-weight: 800;
		line-height: 1.4;
	}

	.pos-boxes {
		display: flex;
		gap: 10rpx;
		width: 100%;
	}

	.pos-box {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 64rpx;
		border-radius: 12rpx;
		border: 2rpx solid rgba(var(--th-ink-rgb), 0.14);
		background: rgba(var(--th-ink-rgb), 0.04);
		box-sizing: border-box;
		transition: border-color 160ms ease, background 160ms ease;
	}

	.pos-box.active {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.12);
	}

	.pos-box--locked {
		opacity: 0.82;
	}

	/* 前后位固定展示：未参与的定位（暗色虚线） */
	.pos-box--off {
		opacity: 0.4;
		border-style: dashed;
		background: rgba(var(--th-ink-rgb), 0.02);
	}

	.pos-box-text {
		font-size: 26rpx;
		font-weight: 800;
		color: rgba(var(--th-tx-rgb), 0.6);
	}

	.pos-box.active .pos-box-text {
		color: var(--th-accent);
	}

	.dt-pos-boxes {
		align-items: stretch;
	}

	.dt-box--dragon {
		border-color: rgba(var(--th-red-rgb), 0.6) !important;
		background: rgba(var(--th-red-rgb), 0.14) !important;
	}

	.dt-box--dragon .pos-box-text {
		color: var(--th-danger);
	}

	.dt-box--tiger {
		border-color: rgba(var(--th-blue-4-rgb), 0.6) !important;
		background: rgba(var(--th-blue-4-rgb), 0.14) !important;
	}

	.dt-box--tiger .pos-box-text {
		color: var(--th-blue-2);
	}

	.dt-box--disabled {
		border-color: rgba(var(--th-ink-rgb), 0.06) !important;
		background: rgba(var(--th-ink-rgb), 0.02) !important;
	}

	.dt-box--disabled .pos-box-text {
		color: rgba(var(--th-tx-rgb), 0.7);
	}

	.dt-vs {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
		width: 56rpx;
	}

	.dt-vs-text {
		font-size: 22rpx;
		font-weight: 800;
		color: rgba(var(--th-tx-rgb), 0.6);
		letter-spacing: 1rpx;
	}

	/* 自选：选龙/选虎 切换 */
	.dt-side-toggle {
		display: flex;
		gap: 10rpx;
		width: 100%;
	}

	.dt-side-btn {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 56rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.dt-side-btn-text {
		font-size: 23rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.7);
	}

	.dt-side-btn--dragon.active {
		border-color: rgba(var(--th-red-rgb), 0.6);
		background: rgba(var(--th-red-rgb), 0.16);
	}

	.dt-side-btn--dragon.active .dt-side-btn-text {
		color: var(--th-danger);
	}

	.dt-side-btn--tiger.active {
		border-color: rgba(var(--th-blue-4-rgb), 0.6);
		background: rgba(var(--th-blue-4-rgb), 0.16);
	}

	.dt-side-btn--tiger.active .dt-side-btn-text {
		color: var(--th-blue-2);
	}

	.dt-chip--dragon .type-bet-item-chip-key { color: var(--th-danger); }
	.dt-chip--tiger  .type-bet-item-chip-key { color: var(--th-blue-2); }
	.dt-chip--tie    .type-bet-item-chip-key { color: var(--th-gold-deep); }

	.dt-chip--dragon.active {
		border-color: rgba(var(--th-red-rgb), 0.6);
		background: rgba(var(--th-red-rgb), 0.12);
	}
	.dt-chip--tiger.active {
		border-color: rgba(var(--th-blue-4-rgb), 0.6);
		background: rgba(var(--th-blue-4-rgb), 0.12);
	}
	.dt-chip--tie.active {
		border-color: rgba(var(--th-gold-deep-rgb), 0.6);
		background: rgba(var(--th-gold-deep-rgb), 0.12);
	}

	.dt-chip--dragon.active .type-bet-item-chip-key { color: var(--th-danger); }
	.dt-chip--tiger.active  .type-bet-item-chip-key { color: var(--th-blue-2); }
	.dt-chip--tie.active    .type-bet-item-chip-key { color: var(--th-gold-deep); }
	.dt-chip--dragon.active .type-bet-item-chip-hint { color: rgba(var(--th-danger-rgb), 0.6); }
	.dt-chip--tiger.active  .type-bet-item-chip-hint { color: rgba(var(--th-blue-2-rgb), 0.6); }
	.dt-chip--tie.active    .type-bet-item-chip-hint { color: rgba(var(--th-gold-deep-rgb), 0.6); }

	.slip-dt-dragon {
		background: rgba(var(--th-red-rgb), 0.18) !important;
		color: var(--th-danger) !important;
	}

	.slip-dt-tiger {
		background: rgba(var(--th-blue-4-rgb), 0.18) !important;
		color: var(--th-blue-2) !important;
	}

	/* 投注单：定位标签 */
	.slip-pos-tag {
		background: rgba(var(--th-blue-7-rgb), 0.18) !important;
		color: var(--th-blue-2) !important;
	}

	/* 投注单：全包标签 */
	.slip-all-tag {
		background: rgba(var(--th-amber-2-rgb), 0.18) !important;
		color: #46ACF5 !important;
		font-weight: 700;
	}

	.sum-dropdown-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 18rpx;
		height: 56rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-tx-rgb), 0.18);
		background: rgba(var(--th-ink-rgb), 0.05);
	}

	.sum-dropdown-cur {
		color: rgba(var(--th-tx-rgb), 0.9);
		font-size: 24rpx;
		font-weight: 700;
	}

	.sum-dropdown-list {
		position: absolute;
		top: 64rpx;
		left: 0;
		right: 0;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-tx-rgb), 0.15);
		background: var(--th-dk-0d1b2a);
		box-shadow: 0 8rpx 24rpx rgba(var(--th-shadow-rgb), 0.4);
		overflow: hidden;
	}

	.sum-dropdown-opt {
		display: flex;
		align-items: center;
		padding: 0 18rpx;
		height: 56rpx;
	}

	.sum-dropdown-opt.active {
		background: rgba(var(--th-accent-rgb), 0.12);
	}

	.sum-dropdown-opt-text {
		color: rgba(var(--th-tx-rgb), 0.8);
		font-size: 23rpx;
		font-weight: 600;
	}

	.sum-dropdown-opt.active .sum-dropdown-opt-text {
		color: var(--th-accent);
	}

	.sum-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 8rpx;
		width: 100%;
	}

	.sum-cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		/* 5列：(100% - 4×gap) / 5 */
		width: calc((100% - 32rpx) / 5);
		padding: 10rpx 0 8rpx;
		border-radius: 10rpx;
		border: 1rpx solid rgba(var(--th-tx-rgb), 0.1);
		background: rgba(var(--th-ink-rgb), 0.04);
		box-sizing: border-box;
		gap: 2rpx;
	}

	.sum-cell.active {
		border-color: rgba(var(--th-accent-rgb), 0.5);
		background: rgba(var(--th-accent-rgb), 0.1);
	}


	.sum-cell-num {
		color: rgba(var(--th-tx-rgb), 0.9);
		font-size: 24rpx;
		font-weight: 700;
		line-height: 1.1;
	}

	.sum-cell.active .sum-cell-num {
		color: var(--th-accent);
	}

	.sum-cell-prize {
		color: rgba(var(--th-amber-2-rgb), 0.9);
		font-size: 17rpx;
		font-weight: 600;
		line-height: 1.1;
	}

	.slip-sum-item-key {
		background: rgba(var(--th-accent-rgb), 0.18) !important;
		color: var(--th-accent) !important;
	}

	.numpad-key-dim {
		opacity: 0.18;
		pointer-events: none;
	}

	/* Numpad */
	.numpad {
		margin-bottom: 24rpx;
	}

	.numpad-row {
		display: flex;
		gap: 12rpx;
		margin-bottom: 12rpx;
	}

	.numpad-key {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 86rpx;
		border-radius: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.05);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.numpad-key:active {
		background: rgba(var(--th-accent-rgb), 0.14);
		border-color: rgba(var(--th-accent-rgb), 0.4);
	}

	.key-digit {
		color: var(--th-accent);
		font-size: 38rpx;
		font-weight: 900;
		line-height: 1;
	}

	/* Quick pick */
	.quick-row {
		display: flex;
		gap: 12rpx;
	}

	.compound-quick-row {
		gap: 10rpx;
	}

	.compound-quick-row .quick-btn {
		height: 56rpx;
	}

	.quick-btn {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 64rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.quick-btn:active {
		background: rgba(var(--th-accent-rgb), 0.1);
		border-color: rgba(var(--th-accent-rgb), 0.3);
	}

	.quick-btn text {
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 24rpx;
		font-weight: 800;
	}

	.quick-select-entry {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14rpx;
		margin-top: 18rpx;
		padding: 18rpx 20rpx 20rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		border-radius: 14rpx;
		background: rgba(var(--th-accent-rgb), 0.045);
	}

	.quick-select-entry:active {
		background: rgba(var(--th-accent-rgb), 0.09);
	}

	.quick-select-entry-main {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.quick-select-entry-copy {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-direction: row;
		gap: 12rpx;
		min-width: 0;
		width: 100%;
	}

	.quick-select-entry-kicker {
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 22rpx;
		font-weight: 750;
		line-height: 1.15;
		text-transform: uppercase;
	}

	.quick-select-current-pill {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8rpx;
		max-width: 58%;
		min-height: 44rpx;
		padding: 0 14rpx 0 18rpx;
		border-radius: 9rpx;
		background: rgba(var(--th-accent-rgb), 0.16);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.45);
		box-shadow: 0 0 18rpx rgba(var(--th-accent-rgb), 0.08);
		box-sizing: border-box;
	}

	.quick-select-current-text {
		flex: 1;
		min-width: 0;
		color: var(--th-accent);
		font-size: 22rpx;
		line-height: 1;
    font-weight: 750;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.quick-select-entry-desc {
		color: rgba(var(--th-tx-rgb), 0.65);
		font-size: 20rpx;
		font-weight: 650;
		line-height: 1.25;
	}

	.quick-select-generate {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 62rpx;
		padding: 0 22rpx;
		border-radius: 14rpx;
		background: linear-gradient(180deg, #18d96c, #0ebf59);
		border: 1rpx solid rgba(55, 255, 141, 0.42);
		box-shadow: 0 10rpx 22rpx rgba(var(--th-accent-rgb), 0.18);
		box-sizing: border-box;
	}

	.quick-select-generate:active {
		transform: translateY(1rpx);
		box-shadow: 0 6rpx 16rpx rgba(var(--th-accent-rgb), 0.16);
	}

	.quick-select-generate-text {
		color: #052011;
		font-size: 25rpx;
		font-weight: 600;
		line-height: 1;
	}

	.quick-select-sheet {
		width: 100%;
		max-height: 82vh;
		margin: 0;
		padding-bottom: calc(env(safe-area-inset-bottom) + 18rpx);
		border-radius: 28rpx 28rpx 0 0;
		background: linear-gradient(180deg, var(--th-dk-122131), var(--th-dk-081622));
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		border-bottom: none;
		box-shadow: 0 28rpx 70rpx rgba(var(--th-shadow-rgb), 0.48);
		overflow: hidden;
	}

	.quick-select-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 22rpx 26rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}

	.quick-select-title {
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 28rpx;
		font-weight: 900;
	}

	.quick-select-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
	}

	.quick-select-list {
		padding: 8rpx 26rpx 18rpx;
	}

	.quick-select-item {
		display: flex;
		align-items: center;
		gap: 18rpx;
		min-height: 96rpx;
		padding: 12rpx 0;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}

	.quick-select-item:last-child {
		border-bottom: none;
	}

	.quick-select-item-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 66rpx;
		height: 66rpx;
		flex-shrink: 0;
		border-radius: 50%;
		background: rgba(var(--th-tx-rgb), 0.12);
	}

	.quick-select-item-icon.is-big {
		background: rgba(var(--th-tx-rgb), 0.14);
	}

	.quick-select-item-icon.is-small {
		background: rgba(90, 128, 176, 0.28);
	}

	.quick-select-item-icon.is-even {
		background: rgba(41, 109, 176, 0.34);
	}

	.quick-select-item-icon.is-odd {
		background: rgba(105, 72, 176, 0.38);
	}

	.quick-select-item-icon-text {
		color: var(--th-tx-strong);
		font-size: 25rpx;
		font-weight: 950;
		line-height: 1;
	}

	.quick-select-item-copy {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	.quick-select-item-title {
		color: rgba(var(--th-tx-rgb), 0.94);
		font-size: 25rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.quick-select-item-desc {
		margin-top: 4rpx;
		color: rgba(var(--th-tx-rgb), 0.62);
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1.25;
	}

	.quick-select-radio {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		flex-shrink: 0;
		border-radius: 50%;
		border: 3rpx solid rgba(var(--th-tx-rgb), 0.62);
		box-sizing: border-box;
	}

	.quick-select-radio.active {
		border-color: var(--th-accent);
	}

	.quick-select-radio-dot {
		width: 16rpx;
		height: 16rpx;
		border-radius: 50%;
		background: var(--th-accent);
	}


	.qp-header-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin: 16rpx 0 10rpx;
	}

	.qp-count-label {
		color: rgba(var(--th-tx-rgb), 0.65);
		font-size: 23rpx;
		font-weight: 700;
		flex-shrink: 0;
	}

	.qp-count-stepper {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.qp-stepper-val {
		min-width: 72rpx;
	}

	.qp-empty-hint {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 14rpx 4rpx 6rpx;
	}

	.qp-empty-hint-text {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 22rpx;
	}

	.qp-toggle-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8rpx;
		padding: 12rpx 0 8rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		margin-top: 4rpx;
	}

	.qp-toggle-left {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex: 1;
	}

	.qp-toggle-text {
		color: rgba(var(--th-accent-rgb), 0.75);
		font-size: 22rpx;
		font-weight: 600;
	}

	.qp-list {
		height: 500rpx;
		scrollbar-width: none;
	}

	.qp-list ::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.qp-item {
		display: flex;
		align-items: center;
		gap: 10rpx;
		padding: 10rpx 0;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.05);
	}

	.qp-item:last-child {
		border-bottom: none;
	}

	.qp-combo-wrap {
		flex: 1;
		padding: 12rpx 16rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 12rpx;
		background: rgba(var(--th-ink-rgb), 0.03);
	}

	.qp-combo-text {
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 28rpx;
		font-weight: 900;
		letter-spacing: 8rpx;
		font-variant-numeric: tabular-nums;
	}

	.qp-refresh-btn {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56rpx;
		height: 56rpx;
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.08);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.2);
	}

	.qp-refresh-btn:active {
		background: rgba(var(--th-accent-rgb), 0.18);
	}

	.qp-more-row {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 18rpx 0 8rpx;
	}

	.qp-more-text {
		color: rgba(var(--th-accent-rgb), 0.65);
		font-size: 23rpx;
		font-weight: 700;
		text-decoration: underline;
	}

	/* ─── Amount & MP card ───────────────────────────────── */

	.amount-row {
		display: flex;
		align-items: stretch;
		gap: 0;
	}

	/* 两列等宽 */
	.amount-col,
	.mp-col {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14rpx;
		padding: 4rpx 16rpx;
	}

	.mp-col--disabled {
		opacity: 0.35;
		padding: 4rpx 16rpx;
	}

	.amount-col-label {
		display: flex;
		align-items: center;
		height: 44rpx;
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 24rpx;
		font-weight: 800;
		line-height: 1;
	}

	.mp-label-img {
		width: 130rpx;
		height: 44rpx;
		flex-shrink: 0;
	}

	/* Separator */
	.amount-sep {
		width: 1rpx;
		align-self: stretch;
		background: rgba(var(--th-ink-rgb), 0.08);
		flex-shrink: 0;
	}

	.amount-stepper {
		display: flex;
		align-items: center;
		gap: 10rpx;
		width: 100%;
	}

	.stepper-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56rpx;
		height: 56rpx;
		flex-shrink: 0;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.07);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.13);
	}

	.stepper-btn:active {
		background: rgba(var(--th-accent-rgb), 0.15);
		border-color: rgba(var(--th-accent-rgb), 0.4);
	}

	.stepper-sign {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 32rpx;
		font-weight: 300;
		line-height: 1;
	}

	.stepper-val {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 56rpx;
		border-radius: 28rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.4);
	}

	.stepper-val-text {
		color: var(--th-accent);
		font-size: 29rpx;
		font-weight: 900;
	}

	.stepper-input {
		flex: 1;
		width: 100%;
		text-align: center;
		color: var(--th-accent);
		font-size: 29rpx;
		font-weight: 900;
		background: transparent;
		border: none;
		padding: 0;
		line-height: 56rpx;
		appearance: textfield;
		-moz-appearance: textfield;
	}

	.stepper-input::-webkit-outer-spin-button,
	.stepper-input::-webkit-inner-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}

	.prize-preview-card {
		padding: 20rpx 24rpx 22rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 18rpx;
		background:
			radial-gradient(circle at 10% 50%, rgba(var(--th-accent-rgb), 0.09), transparent 38%),
			linear-gradient(145deg, rgba(var(--th-dk-08141e-rgb), 0.96), rgba(var(--th-dk-051018-rgb), 0.98));
		box-shadow: inset 0 0 28rpx rgba(var(--th-accent-rgb), 0.035);
	}

	.prize-preview-card--inside {
		margin-top: 22rpx;
	}

	.prize-preview-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		margin-bottom: 16rpx;
	}

	.prize-preview-title-wrap {
		display: flex;
		align-items: center;
		min-width: 0;
		gap: 8rpx;
	}

	.prize-preview-label {
		color: rgba(var(--th-tx-rgb), 0.68);
		font-size: 24rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.prize-preview-help {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 30rpx;
		height: 30rpx;
		flex-shrink: 0;
	}

	.prize-preview-total {
		flex-shrink: 0;
		color: var(--th-accent);
		font-size: 39rpx;
		font-weight: 950;
		line-height: 1.05;
		letter-spacing: 0;
		text-align: right;
		text-shadow: 0 0 18rpx rgba(var(--th-accent-rgb), 0.26);
	}

	.prize-preview-pills {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 12rpx 20rpx;
	}

	.prize-preview-pill {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		max-width: 100%;
		padding: 9rpx 22rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-dk-06121c-rgb), 0.78);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.34);
		box-sizing: border-box;
	}

	.prize-preview-pill.is-mp {
		border-color: rgba(46, 162, 244, 0.58);
		background: rgba(var(--th-dk-2a2008-rgb), 0.36);
	}

	.prize-preview-pill-label,
	.prize-preview-pill-amount,
	.prize-preview-pill-rate {
		display: block;
		font-size: 22rpx;
		font-weight: 850;
		line-height: 1.15;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.prize-preview-pill-label {
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.72);
		margin-right: 12rpx;
	}

	.prize-preview-pill-amount {
		min-width: 0;
		color: rgba(var(--th-tx-rgb), 0.92);
		margin-right: 8rpx;
	}

	.prize-preview-pill-rate {
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.62);
	}

	.prize-preview-pill.is-base .prize-preview-pill-label {
		color: #43ee86;
	}

	.prize-preview-pill.is-mp .prize-preview-pill-label,
	.prize-preview-pill.is-mp .prize-preview-pill-amount {
		color: #44ABF5;
	}

	.prize-preview-pill.is-mp .prize-preview-pill-rate {
		color: rgba(68, 171, 245, 0.76);
	}

	@media screen and (max-width: 370px) {
		.prize-preview-card {
			padding: 18rpx 20rpx 20rpx;
		}

		.prize-preview-total {
			font-size: 34rpx;
		}

		.prize-preview-pill {
			padding: 8rpx 18rpx;
		}

		.prize-preview-pill-label,
		.prize-preview-pill-amount,
		.prize-preview-pill-rate {
			font-size: 20rpx;
		}
	}

	/* ─── MP label row ──────────────────────────────────── */

	.mp-label-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		height: 44rpx;
	}

	/* ─── MP info sheet ──────────────────────────────────── */

	.mp-info-sheet {
		position: relative;
		width: 100%;
		height: 86vh;
		border-radius: 32rpx 32rpx 0 0;
		background: var(--th-card);
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		display: flex;
		flex-direction: column;
		animation: sheetUp 220ms ease;
	}

	.mp-info-handle {
		width: 64rpx;
		height: 6rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.18);
		margin: 20rpx auto 0;
		flex-shrink: 0;
	}

	.mp-info-close {
		position: absolute;
		top: 20rpx;
		right: 24rpx;
		padding: 8rpx;
	}

	.mp-info-header {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 18rpx;
		padding: 24rpx 32rpx 20rpx;
		flex-shrink: 0;
	}

	.mp-info-hero {
		width: 220rpx;
		height: 72rpx;
	}

	.mp-info-hero-title {
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 30rpx;
		font-weight: 900;
		text-align: center;
		line-height: 1.3;
	}

	.mp-info-hr {
		height: 1rpx;
		background: rgba(var(--th-ink-rgb), 0.07);
		flex-shrink: 0;
	}

	.mp-info-scroll {
		flex: 1;
		height: 0;
	}

	.mp-info-content {
		padding: 0 28rpx;
	}

	.mp-info-box {
		padding: 28rpx 0 4rpx;
	}

	.mp-info-box:last-of-type {
		border-bottom: none;
	}

	.mp-info-box-title {
		display: block;
		color: var(--th-accent);
		font-size: 26rpx;
		font-weight: 800;
		margin-bottom: 14rpx;
		line-height: 1.3;
	}

	.mp-info-box-desc {
		display: block;
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 25rpx;
		line-height: 1.8;
		white-space: pre-line;
    border: 1px solid rgba(var(--th-ink-rgb), 0.08);
    border-radius: 10px;
    padding: 14px;
	}

	.mp-info-rich {
		display: block;
		font-size: 25rpx;
		line-height: 1.8;
	}

	/* 奖项表格 */
	.mp-table {
		margin-top: 6rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 12rpx;
		overflow: hidden;
	}

	.mp-tr {
		display: flex;
		align-items: center;
	}

	.mp-thead {
		background: rgba(var(--th-accent-rgb), 0.1);
	}

	.mp-tr-alt {
		background: rgba(var(--th-ink-rgb), 0.03);
	}

	.mp-td {
		padding: 16rpx 10rpx;
		font-size: 22rpx;
		line-height: 1.4;
		color: rgba(var(--th-tx-rgb), 0.75);
	}

	.mp-thead .mp-td {
		color: var(--th-accent);
		font-weight: 700;
		font-size: 21rpx;
	}

	.mp-td-mode {
		flex: 2;
		padding-left: 18rpx;
	}

	.mp-td-num {
		flex: 1.5;
		text-align: right;
		padding-right: 14rpx;
	}

	.mp-table-legend {
		display: block;
		margin-top: 14rpx;
		color: rgba(var(--th-tx-rgb), 0.6);
		font-size: 21rpx;
		line-height: 1.6;
		margin-bottom: 8rpx;
	}

	.mp-info-footer {
		display: block;
		padding: 24rpx 0 8rpx;
		color: rgba(var(--th-tx-rgb), 0.58);
		font-size: 21rpx;
		line-height: 1.7;
	}

	/* ─── PACKS quantity card ───────────────────────────── */

	.packs-card {}

	.packs-header {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.packs-total-chip {
		flex-shrink: 0;
	}

	.packs-toggle-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: auto;
		padding: 4rpx 8rpx;
	}

	/* ── PACKS 投注方式切换 ── */
	.packs-mode-row {
		display: flex;
		flex-direction: column;
		row-gap: 8rpx;
		padding: 18rpx 0 14rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		margin-top: 12rpx;
	}

	.packs-mode-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		min-width: 0;
	}

	.packs-mode-label {
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 24rpx;
		font-weight: 600;
	}

	.packs-mode-desc {
		display: block;
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 21rpx;
		line-height: 1.5;
	}

	.packs-mode-tabs {
		display: flex;
		align-items: center;
		background: rgba(var(--th-ink-rgb), 0.06);
		border-radius: 10rpx;
		padding: 4rpx;
		gap: 4rpx;
		flex-shrink: 0;
	}

	.packs-mode-tab {
		padding: 8rpx 24rpx;
		border-radius: 8rpx;
		transition: background 0.18s, color 0.18s;
	}

	.packs-mode-tab.active {
		background: rgba(var(--th-accent-rgb), 0.18);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.35);
	}

	.packs-mode-tab-text {
		color: rgba(var(--th-tx-rgb), 0.66);
		font-size: 22rpx;
		font-weight: 600;
	}

	.packs-mode-tab.active .packs-mode-tab-text {
		color: rgba(var(--th-accent-rgb), 0.9);
	}

	/* 两列容器 */
	.packs-qty-cols {
		display: flex;
		flex-direction: row;
		align-items: flex-start;
		margin-top: 16rpx;
	}

	.packs-qty-col {
		flex: 1;
		min-width: 0;
	}

	/* List title */
	.packs-col-title {
		display: block;
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 19rpx;
		font-weight: 600;
		letter-spacing: 1rpx;
		padding-bottom: 6rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		margin-bottom: 2rpx;
	}

	/* Vertical separator */
	.packs-col-divider {
		width: 1rpx;
		background: rgba(var(--th-ink-rgb), 0.08);
		align-self: stretch;
		margin: 0 18rpx;
	}

	.packs-qty-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8rpx;
		padding: 13rpx 0;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.05);
	}

	.packs-qty-row:last-child {
		border-bottom: none;
	}

	.packs-qty-label {
		flex: 1;
		min-width: 0;
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 23rpx;
		font-weight: 700;
	}

	.packs-qty-stepper {
		display: flex;
		align-items: center;
		gap: 6rpx;
		flex-shrink: 0;
	}

	.packs-stepper-val {
		min-width: 52rpx;
	}

	.stepper-btn-disabled {
		opacity: 0.25;
		pointer-events: none;
	}

	.stepper-btn-dim {
		opacity: 0.25;
	}

	/* ─── Add to slip ────────────────────────────────────── */

	.add-slip-wrap {
		margin-top: 20rpx;
	}

	.add-slip-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		height: 86rpx;
		border-radius: 16rpx;
		background: linear-gradient(135deg, var(--th-accent), #08a348);
		box-shadow: 0 8rpx 24rpx rgba(var(--th-accent-rgb), 0.28);
	}

	.add-slip-btn:active {
		opacity: 0.85;
	}

	.add-slip-btn text {
		color: var(--th-tx-strong);
		font-size: 28rpx;
		font-weight: 900;
	}

	.add-slip-btn-text {
		font-size: 28rpx;
		font-weight: 900;
	}

	.add-slip-btn-sep {
		font-size: 26rpx;
		font-weight: 400;
		opacity: 0.8;
	}

	.add-slip-btn-amount {
		font-size: 26rpx;
		font-weight: 900;
		opacity: 0.9;
	}

	.bottom-add-slip-wrap {
		width: 100%;
		animation: bottomAddSlipIn 220ms ease-out;
	}

	.bottom-add-slip-btn {
		height: 78rpx;
		border-radius: 16rpx;
		box-shadow: 0 12rpx 30rpx rgba(var(--th-accent-rgb), 0.22);
	}

	@keyframes bottomAddSlipIn {
		from {
			opacity: 0;
			transform: translateY(30rpx);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	/* ─── Bet slip card ──────────────────────────────────── */

	.betslip-card {
		margin-top: 20rpx;
	}

	.slip-count-chip {
		min-width: 36rpx;
		height: 36rpx;
		padding: 0 10rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.18);
	}

	.slip-count-text {
		color: var(--th-accent);
		font-size: 20rpx;
		font-weight: 900;
	}

	.slip-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 52rpx 0 32rpx;
		gap: 12rpx;
	}

	.slip-empty-icon {
		margin-bottom: 8rpx;
	}

	.slip-empty-title {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 26rpx;
		font-weight: 700;
	}

	.slip-empty-desc {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 22rpx;
		font-weight: 600;
	}

	.slip-list {
		margin-top: 16rpx;
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.slip-item {
		display: flex;
		flex-direction: column;
		padding: 16rpx 16rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.03);
	}

	.slip-left {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.slip-nums {
		display: flex;
		flex-wrap: wrap;
		gap: 8rpx;
		max-width: 100%;
	}

	.slip-prize-wrap {
		display: flex;
		flex-direction: column;
		gap: 3rpx;
	}

	.slip-prize-top {
		display: flex;
		align-items: center;
		gap: 6rpx;
	}

	.slip-prize-hint {
		color: rgba(var(--th-tx-rgb), 0.62);
		font-size: 21rpx;
		font-weight: 700;
	}

	.slip-prize-total {
		color: rgba(var(--th-accent-rgb), 0.85);
		font-size: 24rpx;
		font-weight: 800;
	}

	.slip-prize-detail {
		display: flex;
		align-items: center;
	}

	.slip-prize-detail-text {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 18rpx;
		font-weight: 500;
	}

	.slip-num-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 52rpx;
		height: 52rpx;
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.14);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.35);
	}

	.slip-num-ball.is-placeholder {
		background: rgba(var(--th-slate-rgb), 0.1);
		border-color: rgba(var(--th-slate-rgb), 0.22);
	}

	.slip-num-ball.is-placeholder .slip-num-text {
		color: rgba(var(--th-tx-rgb), 0.68);
		text-transform: uppercase;
	}

	.slip-num-text {
		color: var(--th-accent);
		font-size: 29rpx;
		font-weight: 900;
	}

	.slip-info {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 4rpx;
		flex-shrink: 0;
	}

	.slip-mode-label {
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 22rpx;
		font-weight: 700;
	}

	.slip-price {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 27rpx;
		font-weight: 900;
	}

	.slip-mp {
		color: rgba(var(--th-accent-rgb), 0.75);
		font-size: 19rpx;
		font-weight: 700;
	}

	.slip-main-row {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
	}

	.slip-mode-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex-wrap: wrap;
		justify-content: flex-end;
	}

	/* 鐙敞 / 鍚堟敞 badge */
	.slip-packs-badge {
		padding: 2rpx 10rpx;
		border-radius: 6rpx;
		flex-shrink: 0;
	}

	.badge-split {
		background: rgba(var(--th-accent-rgb), 0.12);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.3);
	}

	.badge-merge {
		background: rgba(var(--th-blue-6-rgb), 0.12);
		border: 1rpx solid rgba(var(--th-blue-6-rgb), 0.3);
	}

	.slip-packs-badge-text {
		font-size: 20rpx;
		font-weight: 900;
	}

	.badge-split .slip-packs-badge-text {
		color: rgba(var(--th-accent-rgb), 0.85);
	}

	.badge-merge .slip-packs-badge-text {
		color: rgba(var(--th-blue-6-rgb), 0.85);
	}

	/* 灞曞紑琛?*/
	.slip-packs-expand-row {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		padding: 10rpx 0 4rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		margin-top: 10rpx;
	}

	.slip-packs-expand-text {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 20rpx;
	}

	/* ─── LOCKS 独注/合注 切换 ──────────────────────────────── */

	.locks-mode-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		padding: 18rpx 0 14rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		margin-top: 12rpx;
	}

	.locks-mode-info {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		flex: 1;
		min-width: 0;
	}

	.locks-mode-label {
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 24rpx;
		font-weight: 600;
	}

	.locks-mode-desc {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 20rpx;
	}

	.locks-mode-tabs {
		display: flex;
		align-items: center;
		background: rgba(var(--th-ink-rgb), 0.06);
		border-radius: 10rpx;
		padding: 4rpx;
		gap: 4rpx;
		flex-shrink: 0;
	}

	.locks-mode-tab {
		padding: 8rpx 24rpx;
		border-radius: 8rpx;
	}

	.locks-mode-tab.active {
		background: rgba(var(--th-blue-3-rgb), 0.18);
		border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.38);
	}

	.locks-mode-tab-text {
		color: rgba(var(--th-tx-rgb), 0.66);
		font-size: 22rpx;
		font-weight: 600;
	}

	.locks-mode-tab.active .locks-mode-tab-text {
		color: rgba(var(--th-blue-3-rgb), 0.95);
	}

	/* LOCKS 鎺掑垪灞曞紑 toggle 琛?*/
	.locks-perm-toggle-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 10rpx 0 6rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		margin-top: 8rpx;
	}

	.locks-perm-toggle-text {
		color: rgba(var(--th-tx-rgb), 0.66);
		font-size: 22rpx;
		flex: 1;
	}

	.locks-perm-count-badge {
		padding: 2rpx 12rpx;
		border-radius: 20rpx;
		background: rgba(var(--th-blue-3-rgb), 0.12);
		border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.3);
	}

	.locks-perm-count-text {
		color: #6397ff;
		font-size: 20rpx;
		font-weight: 700;
	}

	/* LOCKS 排列网格（选号区） */
	.locks-perm-grid {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		padding: 10rpx 0 4rpx;
	}

	.locks-perm-row {
		display: flex;
		flex-direction: row;
		gap: 8rpx;
	}

	.locks-perm-chip {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 3rpx;
		padding: 6rpx 10rpx;
		border-radius: 8rpx;
		background: rgba(var(--th-blue-3-rgb), 0.08);
		border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.22);
	}

	.locks-perm-digit {
		color: rgba(var(--th-tx-rgb), 0.8);
		font-size: 22rpx;
		font-weight: 700;
		font-family: monospace;
		letter-spacing: 1rpx;
	}

	/* LOCKS card permutation list */
	.locks-perms-list {
		margin-top: 14rpx;
		max-height: 520rpx;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.locks-perms-empty {
		padding: 20rpx 0 8rpx;
		text-align: center;
	}

	.locks-perms-empty-text {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 22rpx;
	}

	.locks-perms-grid {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		gap: 10rpx;
		padding-bottom: 4rpx;
	}

	.locks-perm-chip-card {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: 4rpx;
		width: calc((100% - 40rpx) / 5);
		padding: 8rpx 6rpx;
		border-radius: 10rpx;
		background: rgba(var(--th-blue-3-rgb), 0.08);
		border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.2);
		box-sizing: border-box;
	}

	.locks-perm-digit-card {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 24rpx;
		font-weight: 700;
		font-family: monospace;
	}

	/* LOCKS 注单 badge */
	.badge-locks-split {
		background: rgba(var(--th-blue-3-rgb), 0.12);
		border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.3);
	}

	.badge-locks-merge {
		background: rgba(var(--th-blue-6-rgb), 0.12);
		border: 1rpx solid rgba(var(--th-blue-6-rgb), 0.3);
	}

	.badge-locks-split .slip-packs-badge-text {
		color: rgba(var(--th-blue-3-rgb), 0.9);
	}

	.badge-locks-merge .slip-packs-badge-text {
		color: rgba(var(--th-blue-6-rgb), 0.85);
	}

	/* LOCKS 注单展开排列网格 */
	.slip-locks-grid {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		padding: 10rpx 0 4rpx;
		max-height: 420rpx;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.slip-locks-row {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		gap: 8rpx;
	}

	.slip-locks-chip {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: 2rpx;
		width: calc((100% - 32rpx) / 5);
		padding: 5rpx 4rpx;
		border-radius: 8rpx;
		background: rgba(var(--th-blue-3-rgb), 0.07);
		border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.18);
		box-sizing: border-box;
	}

	.slip-locks-digit {
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 20rpx;
		font-weight: 700;
		font-family: monospace;
	}

	/* 玩法明细 */
	.slip-packs-breakdown {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		gap: 10rpx;
		padding: 12rpx 0 6rpx;
	}

	.slip-packs-breakdown-chip {
		display: flex;
		align-items: center;
		padding: 6rpx 16rpx;
		border-radius: 20rpx;
		background: rgba(var(--th-ink-rgb), 0.05);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
	}

	.slip-packs-chip-label {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 20rpx;
	}

	.slip-packs-chip-sep {
		width: 6rpx;
	}

	.slip-packs-chip-qty {
		color: rgba(var(--th-accent-rgb), 0.8);
		font-size: 20rpx;
		font-weight: 700;
	}

	.slip-del-btn {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48rpx;
		height: 48rpx;
		border-radius: 50%;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.15);
		background: rgba(var(--th-ink-rgb), 0.05);
	}

	.slip-del-btn:active {
		background: rgba(239, 68, 68, 0.15);
		border-color: rgba(239, 68, 68, 0.35);
	}

	/* ─── Bottom bar ─────────────────────────────────────── */

	.bottom-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 20;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 14rpx;
		padding: 16rpx 24rpx calc(env(safe-area-inset-bottom) + 16rpx);
		background: rgba(var(--th-dk-050d16-rgb), 0.97);
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		backdrop-filter: blur(16px);
	}

	.bottom-fixed-panels {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
	}

	.bottom-fixed-card {
		padding: 20rpx 22rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
		border-radius: 20rpx;
		background: rgba(var(--th-panel-rgb), 0.96);
		box-shadow: 0 -8rpx 28rpx rgba(var(--th-shadow-rgb), 0.18);
	}

	.bottom-combo-card {
		padding-bottom: 18rpx;
	}

	.bottom-locks-perms-list {
		margin-top: 16rpx;
		max-height: 180rpx;
		overflow: hidden;
	}

	.bottom-amount-card .amount-col,
	.bottom-amount-card .mp-col {
		padding-top: 0;
		padding-bottom: 0;
	}

	.bottom-bar > .bottom-add-slip-wrap,
	.bottom-bar > .bottom-main-row {
		width: 100%;
		max-width: 860rpx;
		margin-left: auto;
		margin-right: auto;
	}

	.bottom-main-row {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
	}

	.bottom-stats {
		display: flex;
		align-items: center;
		flex: 1;
		min-width: 0;
	}

	.stat-col {
		display: flex;
		flex-direction: column;
		gap: 2rpx;
		padding: 0 14rpx;
	}

	.stat-col:first-child {
		padding-left: 0;
	}

	.stat-label {
		color: rgba(var(--th-tx-rgb), 0.62);
		font-size: 20rpx;
		font-weight: 700;
	}

	.stat-val {
		color: rgba(var(--th-tx-rgb), 0.9);
		font-size: 27rpx;
		font-weight: 900;
	}

	.stat-sub-val {
		color: rgba(var(--th-tx-rgb), 0.64);
		font-size: 17rpx;
		font-weight: 700;
		line-height: 1;
		white-space: nowrap;
	}

	.stat-col-mp {
		cursor: pointer;
	}

	.stat-val-row {
		display: flex;
		align-items: center;
		gap: 4rpx;
	}

	.stat-sep {
		width: 1rpx;
		height: 36rpx;
		background: rgba(var(--th-ink-rgb), 0.08);
		flex-shrink: 0;
	}

	.bottom-actions {
		display: flex;
		align-items: center;
		flex-shrink: 0;
	}

	.confirm-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		height: 74rpx;
		min-width: 204rpx;
		padding: 0 28rpx;
		border-radius: 14rpx;
		background: linear-gradient(180deg, #21da70 0%, #0fb85a 100%);
		border: 1rpx solid rgba(49, 236, 126, 0.22);
		color: var(--th-tx-strong);
		font-size: 27rpx;
		font-weight: 900;
		box-shadow: 0 8rpx 18rpx rgba(8, 178, 83, 0.18), inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.16);
	}

	.confirm-btn-text {
		color: var(--th-tx-strong);
		font-size: 27rpx;
		font-weight: 900;
		line-height: 1;
	}

	.confirm-count-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 34rpx;
		height: 34rpx;
		padding: 0 9rpx;
		border-radius: 999rpx;
		background: rgba(4, 112, 51, 0.54);
		color: var(--th-tx-strong);
		font-size: 21rpx;
		font-weight: 900;
		line-height: 1;
	}

	.confirm-btn.confirm-disabled {
		background: rgba(var(--th-ink-rgb), 0.08);
		border-color: rgba(var(--th-ink-rgb), 0.08);
		color: rgba(var(--th-tx-rgb), 0.72);
		box-shadow: none;
	}

	.confirm-btn.confirm-disabled .confirm-btn-text {
		color: rgba(var(--th-tx-rgb), 0.72);
	}

	/* ─── Mode picker sheet ──────────────────────────────── */

	.modal-mask {
		position: fixed;
		inset: 0;
		z-index: 100;
		background: rgba(0, 0, 0, 0.6);
		display: flex;
		align-items: flex-end;
	}

	.position-help-sheet {
		width: 100%;
		box-sizing: border-box;
		padding: 0 28rpx calc(env(safe-area-inset-bottom) + 28rpx);
		border-radius: 30rpx 30rpx 0 0;
		background: linear-gradient(180deg, var(--th-dk-0f2332), var(--th-dk-07131d));
		border-top: 1rpx solid rgba(var(--th-accent-rgb), 0.22);
		box-shadow: 0 -18rpx 46rpx rgba(var(--th-shadow-rgb), 0.38);
		animation: sheetUp 220ms ease;
	}

	.position-help-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 20rpx;
		padding: 22rpx 0 18rpx;
	}

	.position-help-title,
	.position-help-desc {
		display: block;
	}

	.position-help-title {
		color: var(--th-tx-strong);
		font-size: 32rpx;
		font-weight: 950;
		line-height: 1.2;
	}

	.position-help-desc {
		margin-top: 6rpx;
		color: rgba(var(--th-tx-rgb), 0.68);
		font-size: 22rpx;
		font-weight: 650;
		line-height: 1.35;
	}

	.position-help-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 58rpx;
		height: 58rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		flex-shrink: 0;
	}

	.position-help-list {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.position-help-item {
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 18rpx;
		border-radius: 18rpx;
		background: rgba(var(--th-ink-rgb), 0.045);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.position-help-code {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 74rpx;
		height: 58rpx;
		border-radius: 14rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.42);
		flex-shrink: 0;
	}

	.position-help-code-text {
		color: var(--th-accent-10);
		font-size: 25rpx;
		font-weight: 950;
		line-height: 1;
	}

	.position-help-copy {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.position-help-name {
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 25rpx;
		font-weight: 900;
		line-height: 1.25;
	}

	.position-help-text {
		color: rgba(var(--th-tx-rgb), 0.62);
		font-size: 21rpx;
		font-weight: 650;
		line-height: 1.3;
	}

	.position-help-eg {
		display: flex;
		gap: 6rpx;
		margin-top: 10rpx;
	}

	.position-help-eg-digit {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40rpx;
		height: 44rpx;
		border-radius: 8rpx;
		background: rgba(var(--th-ink-rgb), 0.04);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		color: rgba(var(--th-tx-rgb), 0.4);
		font-size: 26rpx;
		font-weight: 800;
	}

	.position-help-eg-digit.hi {
		background: rgba(var(--th-accent-rgb), 0.16);
		border-color: rgba(var(--th-accent-rgb), 0.55);
		color: var(--th-accent);
	}

	.mode-sheet {
		width: 100%;
		border-radius: 32rpx 32rpx 0 0;
		background: var(--th-dk-0d1e2e);
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		animation: sheetUp 220ms ease;
	}

	@keyframes sheetUp {
		from { transform: translateY(100%); opacity: 0; }
		to { transform: translateY(0); opacity: 1; }
	}

	.mode-sheet-handle {
		width: 64rpx;
		height: 6rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.18);
		margin: 20rpx auto 0;
	}

	.mode-sheet-title {
		display: block;
		padding: 20rpx 32rpx 16rpx;
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 26rpx;
		font-weight: 800;
	}

	.mode-sheet-body {
		display: flex;
		height: 480rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}

	.mode-cats {
		width: 220rpx;
		flex-shrink: 0;
		background: rgba(0, 0, 0, 0.2);
		overflow-y: auto;
		padding: 8rpx 0;
	}

	.mode-cat {
		padding: 22rpx 24rpx;
		border-left: 3rpx solid transparent;
	}

	.mode-cat.active {
		border-left-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.08);
	}

	.mode-cat text {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 23rpx;
		font-weight: 700;
	}

	.mode-cat.active text {
		color: var(--th-accent);
	}

	.mode-options {
		flex: 1;
		min-width: 0;
		padding: 8rpx 0 calc(env(safe-area-inset-bottom) + 16rpx);
	}

	.mode-option {
		display: flex;
		align-items: center;
		gap: 14rpx;
		padding: 20rpx 28rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.05);
	}

	.mode-option.active {
		background: rgba(var(--th-accent-rgb), 0.06);
	}

	.mode-check {
		width: 32rpx;
		height: 32rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.mode-option-label {
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 26rpx;
		font-weight: 700;
	}

	.mode-option.active .mode-option-label {
		color: var(--th-accent);
		font-weight: 900;
	}

	.mode-coming {
		padding: 48rpx 28rpx;
		text-align: center;
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 24rpx;
	}

	/* ─── Responsive ─────────────────────────────────────── */

	@media screen and (min-width: 99999px) {
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}
	}
</style>
