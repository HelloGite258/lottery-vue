<template>
	<view class="step-page">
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
				<view class="pick-mode-switch">
					<view class="pick-mode-opt" @tap="openManualBetStep">
						<text>{{ $t('bet.mobileStep.manual') }}</text>
					</view>
					<view class="pick-mode-opt active">
						<view class="pick-mode-dot"></view>
						<text>{{ $t('bet.mobileStep.automatic') }}</text>
					</view>
				</view>
			</view>
		</view>

		<scroll-view
			scroll-y
			scroll-with-animation
			class="step-scroll"
			:scroll-top="stepScrollTop"
			@scroll="handleStepScroll"
		>
			<view class="header-spacer"></view>
			<view class="session-bar">
				<view class="section-title-line session-title-line">
					<view class="line"></view>
					<text class="section-title">{{ $t('bet.mobileStep.selectDraws') }}</text>
					<view class="line"></view>
				</view>
				<scroll-view scroll-x enhanced :show-scrollbar="false" class="session-scroll" :scroll-left="tabScrollLeft" :scroll-with-animation="tabScrollAnimate" @scroll="onTabBarScroll">
					<view class="session-tabs">
						<view
							v-for="s in sessions"
							:key="s.key"
							:id="'stab-' + s.key"
							:class="['session-tab', { active: selectedKeys.indexOf(s.key) !== -1, closed: isSessionClosed(s) }]"
							@tap="selectSession(s)"
						>
							<view v-if="selectedKeys.indexOf(s.key) !== -1 && !isSessionClosed(s)" class="session-check-corner">
								<uni-icons type="checkmarkempty" size="11" color="#062213"></uni-icons>
							</view>
							<text v-if="isSessionClosed(s)" class="session-closed-label">{{ $t('bet.mobileStep.closed') }}</text>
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
<!--				<view class="session-hint-row">-->
<!--					<uni-icons type="info" size="16" color="rgba(174, 213, 196, 0.9)"></uni-icons>-->
<!--					<text class="session-hint-text">Permite seleccionar varios periodos para realizar apuestas.</text>-->
<!--				</view>-->
			</view>

			<!-- 机选/手选切换已移到头部右上角，原内容区切换块停用
			<view class="choice-block">
				<view class="section-title-line">
					<view class="line"></view>
					<text class="section-title">{{ $t('bet.mobileStep.chooseNumbers') }}</text>
					<view class="line"></view>
				</view>
				<view class="choice-row">
					<view class="choice-info" @tap="choiceInfoOpen = !choiceInfoOpen">
						<uni-icons type="info" size="20" color="rgba(200,200,200,0.84)"></uni-icons>
					</view>
					<view :class="['choice-btn', { active: pickMode === 'auto' }]" @tap="setPickMode('auto')">
						<text>{{ $t('bet.mobileStep.automatic') }}</text>
					</view>
					<text class="choice-or">{{ $t('bet.mobileStep.or') }}</text>
					<view :class="['choice-btn', { active: pickMode === 'manual' }]" @tap="setPickMode('manual')">
						<text>{{ $t('bet.mobileStep.manual') }}</text>
					</view>
				</view>
				<view v-if="choiceInfoOpen" class="choice-desc">
					<text>
						{{ $t('bet.mobileStep.selectPrefix') }} <text class="choice-desc-tuchu">{{ $t('bet.mobileStep.automatic') }}</text> {{ $t('bet.mobileStep.automaticDescription') }}
					</text>
					<text>
						{{ $t('bet.mobileStep.selectPrefix') }} <text class="choice-desc-tuchu">{{ $t('bet.mobileStep.manual') }}</text> {{ $t('bet.mobileStep.manualDescription') }}
					</text>
				</view>
			</view>
			-->


			<view v-if="pickMode !== 'manual'" class="form-card">
				<view class="mode-select-row" @tap="openModeSheet">
					<view class="mode-select-icon">
						<svg-icon name="game-mode" :size="40" color="var(--th-accent)" />
					</view>
					<view class="mode-select-text">
						<text class="mode-select-label">{{ $t('bet.mobileStep.gameMode') }}</text>
						<text class="mode-select-hint">{{ $t('home.quickPick.switchModeHint') }}</text>
					</view>
					<view class="mode-select-action">
						<text>{{ $t('bet.mobileStep.change') }}</text>
						<view class="mode-select-arrow">
							<uni-icons type="right" size="14" color="var(--th-accent)"></uni-icons>
						</view>
					</view>
				</view>

				<!-- 提交成功后：隐藏玩法选号区，只显示是否继续生成 -->
				<view v-if="postSubmitPrompt" class="continue-prompt">
					<view class="continue-prompt-badge">
						<uni-icons type="checkmarkempty" size="22" color="#0a8f46"></uni-icons>
					</view>
					<text class="continue-prompt-title">{{ $t('bet.mobileStep.continuePromptTitle') }}</text>
					<text class="continue-prompt-desc">{{ $t('bet.mobileStep.continuePromptDesc') }}</text>
					<view class="continue-prompt-btn" @tap="continueGenerate">
						<uni-icons type="loop" size="17" color="var(--th-tx-strong)"></uni-icons>
						<text>{{ $t('bet.mobileStep.continueGenerate') }}</text>
					</view>
				</view>

				<template v-if="!postSubmitPrompt">
				<view v-if="isAdvancedMode" class="advanced-pick-area">
					<view :class="['advanced-recommend-card', { empty: !hasAdvancedRecommendation }]">
						<view class="advanced-recommend-head">
							<view class="advanced-recommend-title">
<!--								<uni-icons type="loop" size="18" color="var(--th-accent)"></uni-icons>-->
								<text>{{ $t('bet.mobileStep.randomRecommendation') }}</text>
							</view>
							<view class="advanced-change-btn" @tap.stop="changeAdvancedRecommendation">
								<view :class="['advanced-change-icon', { spinning: advancedRecommendationChanging }]">
									<uni-icons type="loop" size="17" color="var(--th-accent)"></uni-icons>
								</view>
								<text>{{ $t('bet.mobileStep.change') }}</text>
							</view>
						</view>
						<template v-if="hasAdvancedRecommendation && isPositionDanRecommendation">
							<view class="advanced-dan-summary">
								<text>{{ $t('bet.positionDanRecommendationSummary', {
									positions: positionDanRecommendationRows.length,
									digits: positionDanRecommendationDigitCount
								}) }}</text>
							</view>
							<view class="advanced-dan-rows">
								<view
									v-for="row in positionDanRecommendationRows"
									:key="'position-dan-row-' + row.position"
									:class="['advanced-dan-row', 'is-position-' + row.position]"
								>
									<text class="advanced-dan-position">{{ row.label }}</text>
									<view class="advanced-dan-digits">
										<text v-for="digit in row.digits" :key="row.position + '-' + digit" class="advanced-dan-digit">{{ digit }}</text>
									</view>
								</view>
							</view>
							<text class="advanced-recommend-desc">{{ advancedRecommendation.description }}</text>
						</template>
						<template v-else-if="hasAdvancedRecommendation && isNoPositionDanRecommendation">
							<view class="advanced-unpos-prompt-row">
								<text class="advanced-unpos-question">{{ $t(
									noPositionDanRecommendationN === 1
										? 'bet.unposGuessPromptOne'
										: 'bet.unposGuessPrompt',
									{ tier: noPositionDanRecommendationN }
								) }}</text>
							</view>
							<view class="advanced-unpos-selection-line">
								<text class="advanced-unpos-selected-count">{{ $t('bet.unposRecommendationSummary', { digits: noPositionDanRecommendationDigits.length }) }}</text>
								<view class="advanced-unpos-digits">
									<text v-for="digit in noPositionDanRecommendationDigits" :key="'unpos-' + digit" class="advanced-unpos-digit">{{ digit }}</text>
								</view>
							</view>
							<text class="advanced-recommend-desc">{{ advancedRecommendation.description }}</text>
						</template>
						<template v-else-if="hasAdvancedRecommendation && isDanTuoRecommendation">
							<view class="advanced-dan-summary">
								<text class="advanced-dtuo-title">{{ $t('bet.dtuoRecommendationTitle', { count: danTuoRecommendationDigitCount }) }}</text>
							</view>
							<view class="advanced-recommend-position-row advanced-dtuo-position-row">
								<view
									v-for="position in [0, 1, 2, 3, 4]"
									:key="'dtuo-position-' + position"
									:class="['advanced-recommend-position-box', { inactive: advancedRecommendationPositions.indexOf(position) === -1 }]"
								>
									<text>{{ getPositionLabel(position) }}</text>
								</view>
							</view>
							<view class="advanced-dtuo-selection-row is-dan">
								<text class="advanced-dtuo-selection-label">{{ $t('bet.dtuoRequiredDigits') }}</text>
								<view class="advanced-dtuo-digits">
									<text v-for="(digit, index) in danTuoRecommendationDanDigits" :key="'dtuo-dan-' + index" class="advanced-dtuo-digit">{{ digit }}</text>
								</view>
							</view>
							<view class="advanced-dtuo-selection-row is-tuo">
								<text class="advanced-dtuo-selection-label">{{ $t('bet.dtuoPossibleDigits') }}</text>
								<view class="advanced-dtuo-digits">
									<text v-for="digit in danTuoRecommendationTuoDigits" :key="'dtuo-tuo-' + digit" class="advanced-dtuo-digit">{{ digit }}</text>
								</view>
							</view>
							<text class="advanced-recommend-desc">{{ advancedRecommendation.description }}</text>
						</template>
						<template v-else-if="hasAdvancedRecommendation && isCompoundRecommendation">
							<view class="advanced-recommend-position-row advanced-compound-position-row">
								<view
									v-for="position in [0, 1, 2, 3, 4]"
									:key="'compound-position-' + position"
									:class="['advanced-recommend-position-box', { inactive: advancedRecommendationPositions.indexOf(position) === -1 }]"
								>
									<text>{{ getPositionLabel(position) }}</text>
								</view>
							</view>
							<text class="advanced-compound-title">{{ $t('bet.compoundRecommendationTitle', { count: compoundRecommendationDigitCount }) }}</text>
							<view class="advanced-compound-selection">
								<text class="advanced-compound-selection-label">{{ $t('bet.compoundRecommendedDigits', { count: compoundRecommendationDigits.length }) }}</text>
								<view class="advanced-unpos-digits">
									<text v-for="digit in compoundRecommendationDigits" :key="'compound-digit-' + digit" class="advanced-unpos-digit">{{ digit }}</text>
								</view>
							</view>
<!--							<view class="advanced-compound-count">-->
<!--								<text>{{ $t('bet.compoundGeneratedBets', {-->
<!--									digits: compoundRecommendationDigits.length,-->
<!--									positions: compoundRecommendationDigitCount,-->
<!--									count: compoundRecommendationBetCount-->
<!--								}) }}</text>-->
<!--							</view>-->
							<text class="advanced-recommend-desc">{{ advancedRecommendation.description }}</text>
						</template>
						<template v-else-if="hasAdvancedRecommendation && isBsoeRecommendation">
							<view class="advanced-recommend-position-row">
								<view
									v-for="position in [0, 1, 2, 3, 4]"
									:key="'advanced-bsoe-position-' + position"
									:class="['advanced-recommend-position-box', { inactive: advancedRecommendationPositions.indexOf(position) === -1 }]"
								>
									<text>{{ getPositionLabel(position) }}</text>
								</view>
							</view>
							<text class="advanced-recommend-value advanced-bsoe-result">{{ advancedRecommendationDisplayLabel }}</text>
							<text class="advanced-recommend-desc">{{ advancedRecommendation.description }}</text>
							<view v-if="advancedBsoeRuleItems.length" class="advanced-bsoe-rules">
								<view v-for="rule in advancedBsoeRuleItems" :key="rule.key" class="advanced-bsoe-rule">
									<view class="advanced-bsoe-rule-dot"></view>
									<text>{{ rule.label }}</text>
								</view>
							</view>
						</template>
						<template v-else-if="hasAdvancedRecommendation && isDragonTigerRecommendation">
							<view :class="['advanced-dt-position-row', { compact: advancedDragonTigerCells.length <= 3 }]">
								<view
									v-for="cell in advancedDragonTigerCells"
									:key="cell.key"
									:class="['advanced-dt-position-box', cell.side ? ('is-' + cell.side) : '', { 'is-vs': cell.vs, 'is-empty': cell.empty }]"
								>
									<text>{{ cell.vs ? 'VS' : (cell.empty ? '×' : cell.label) }}</text>
								</view>
							</view>
							<view :class="['advanced-dt-top-guides', { compact: advancedDragonTigerCells.length <= 3 }]">
								<view
									v-for="guide in advancedDragonTigerTopGuides"
									:key="guide.key"
									:class="['advanced-dt-side-guide', 'is-' + guide.side]"
									:style="guide.style"
								>
									<view v-if="guide.span > 1" class="advanced-dt-pair-connector">
										<view class="advanced-dt-pair-bracket"></view>
										<view class="advanced-dt-pair-stem"></view>
									</view>
									<view v-else class="advanced-dt-single-connector"></view>
									<text>{{ guide.label }}</text>
								</view>
							</view>
							<text :class="['advanced-recommend-value', 'advanced-dt-result', 'is-' + advancedRecommendation.outcome]">{{ advancedDragonTigerOutcomeLabel }}</text>
							<text class="advanced-recommend-desc">{{ advancedRecommendation.description }}</text>
						</template>
						<template v-else-if="hasAdvancedRecommendation">
							<view v-if="isPairRecommendation || isRepeatedPatternRecommendation || isStraightRecommendation || isSpanRecommendation" class="advanced-recommend-position-row">
								<view
									v-for="position in [0, 1, 2, 3, 4]"
									:key="'advanced-pair-position-' + position"
									:class="['advanced-recommend-position-box', { inactive: advancedRecommendationPositions.indexOf(position) === -1 }]"
								>
									<text>{{ getPositionLabel(position) }}</text>
								</view>
							</view>
							<view v-else-if="isSumRecommendation" class="advanced-recommend-position-row">
								<template v-for="(position, index) in advancedRecommendationPositions" :key="'advanced-recommend-position-' + position">
									<view class="advanced-recommend-position-box">
										<text>{{ getPositionLabel(position) }}</text>
									</view>
									<text v-if="isSumRecommendation && index < advancedRecommendationPositions.length - 1" class="advanced-recommend-position-plus">+</text>
								</template>
							</view>
							<text v-else class="advanced-recommend-summary">{{ advancedRecommendation.summary }}</text>
							<text :class="['advanced-recommend-value', { compact: isPairRecommendation || advancedRecommendationDisplayLabel.length > 10 }]">
								<text v-if="isSumRecommendation" class="advanced-recommend-value-equals">=</text>
								<text>{{ advancedRecommendationDisplayLabel }}</text>
							</text>
							<text class="advanced-recommend-desc">{{ advancedRecommendation.description }}</text>
						</template>
					</view>

					<view v-if="hasAdvancedRecommendation && isCompoundRecommendation" class="advanced-dan-combination-card">
						<view class="advanced-dan-combination-head" @tap="toggleCombination">
							<view class="advanced-dan-combination-title">
								<uni-icons :type="combinationOpen ? 'eye' : 'eye-slash'" size="18" color="var(--th-accent)"></uni-icons>
								<text>{{ combinationOpen
									? $t('bet.positionDanHideCombinations', { count: compoundRecommendationBetCount })
									: $t('bet.positionDanViewCombinations', { count: compoundRecommendationBetCount }) }}</text>
							</view>
							<uni-icons :type="combinationOpen ? 'top' : 'bottom'" size="16" color="var(--th-accent)"></uni-icons>
						</view>
						<scroll-view v-if="combinationOpen" scroll-y class="advanced-dan-combination-scroll">
							<view class="advanced-dan-combination-grid">
								<text v-for="(permutation, index) in compoundRecommendationPermutations" :key="index" class="advanced-dan-combination-item">{{ permutation.join('') }}</text>
							</view>
						</scroll-view>
					</view>

					<view v-if="hasAdvancedRecommendation && isDanTuoRecommendation" class="advanced-dan-combination-card">
						<view class="advanced-dan-combination-head" @tap="toggleCombination">
							<view class="advanced-dan-combination-title">
								<uni-icons :type="combinationOpen ? 'eye' : 'eye-slash'" size="18" color="var(--th-accent)"></uni-icons>
								<text>{{ combinationOpen
									? $t('bet.positionDanHideCombinations', { count: danTuoRecommendationBetCount })
									: $t('bet.positionDanViewCombinations', { count: danTuoRecommendationBetCount }) }}</text>
							</view>
							<uni-icons :type="combinationOpen ? 'top' : 'bottom'" size="16" color="var(--th-accent)"></uni-icons>
						</view>
						<scroll-view v-if="combinationOpen" scroll-y class="advanced-dan-combination-scroll">
							<view class="advanced-dan-combination-grid">
								<text v-for="(permutation, index) in danTuoRecommendationPermutations" :key="index" class="advanced-dan-combination-item">{{ permutation.join('') }}</text>
							</view>
						</scroll-view>
					</view>

					<view v-if="hasAdvancedRecommendation && isPositionDanRecommendation" class="advanced-dan-combination-card">
						<view class="advanced-dan-combination-head" @tap="toggleCombination">
							<view class="advanced-dan-combination-title">
								<uni-icons :type="combinationOpen ? 'eye' : 'eye-slash'" size="18" color="var(--th-accent)"></uni-icons>
								<text>{{ combinationOpen
									? $t('bet.positionDanHideCombinations', { count: positionDanRecommendationBetCount })
									: $t('bet.positionDanViewCombinations', { count: positionDanRecommendationBetCount }) }}</text>
							</view>
							<uni-icons :type="combinationOpen ? 'top' : 'bottom'" size="16" color="var(--th-accent)"></uni-icons>
						</view>
						<scroll-view v-if="combinationOpen" scroll-y class="advanced-dan-combination-scroll">
							<view class="advanced-dan-combination-grid">
								<text v-for="(permutation, index) in positionDanRecommendationPermutations" :key="index" class="advanced-dan-combination-item">{{ permutation }}</text>
							</view>
						</scroll-view>
					</view>

					<view v-if="hasAdvancedRecommendation && isCompoundRecommendation" class="advanced-example-card advanced-compound-example-card">
						<view class="advanced-example-title">
							<uni-icons type="star-filled" size="19" color="#f8c83d"></uni-icons>
							<text>{{ $t('bet.mobileStep.prizeExample') }}</text>
						</view>
						<text class="advanced-example-caption">{{ $t('bet.mobileStep.drawResultExample') }}</text>
						<view class="advanced-example-digits">
							<view
								v-for="(digit, index) in advancedRecommendation.exampleDigits"
								:key="'compound-example-digit-' + index"
								:class="['advanced-example-digit-wrap', { active: advancedRecommendationPositions.indexOf(index) !== -1 }]"
							>
								<view class="advanced-example-digit">
									<text :class="['advanced-example-position', { inactive: advancedRecommendationPositions.indexOf(index) === -1 }]">{{ getPositionLabel(index) }}</text>
									<text>{{ digit }}</text>
								</view>
							</view>
						</view>
						<view class="advanced-win-row">
							<uni-icons type="checkbox-filled" size="20" color="var(--th-accent)"></uni-icons>
							<text>{{ $t('bet.compoundExampleWin') }}</text>
						</view>
					</view>

					<view v-if="hasAdvancedRecommendation && isPositionDanRecommendation" class="advanced-example-card advanced-position-dan-example-card">
						<view class="advanced-example-title">
							<uni-icons type="star-filled" size="19" color="#f8c83d"></uni-icons>
							<text>{{ $t('bet.mobileStep.prizeExample') }}</text>
						</view>
						<text class="advanced-example-caption">{{ $t('bet.mobileStep.drawResultExample') }}</text>
						<view class="advanced-example-digits">
							<view
								v-for="(digit, index) in advancedRecommendation.exampleDigits"
								:key="'position-dan-example-digit-' + index"
								:class="['advanced-example-digit-wrap', { active: positionDanRecommendationRows.some(row => row.position === index) }]"
							>
								<view class="advanced-example-digit">
									<text :class="['advanced-example-position', { inactive: !positionDanRecommendationRows.some(row => row.position === index) }]">{{ getPositionLabel(index) }}</text>
									<text>{{ digit }}</text>
								</view>
							</view>
						</view>
						<view class="advanced-win-row">
							<uni-icons type="checkbox-filled" size="20" color="var(--th-accent)"></uni-icons>
							<text>{{ $t('bet.positionDanExampleWin') }}</text>
						</view>
					</view>

					<view v-if="hasAdvancedRecommendation && isNoPositionDanRecommendation" class="advanced-dan-combination-card">
						<view class="advanced-dan-combination-head" @tap="toggleCombination">
							<view class="advanced-dan-combination-title">
								<uni-icons :type="combinationOpen ? 'eye' : 'eye-slash'" size="18" color="var(--th-accent)"></uni-icons>
								<text>{{ combinationOpen
									? $t('bet.positionDanHideCombinations', { count: noPositionDanRecommendationBetCount })
									: $t('bet.positionDanViewCombinations', { count: noPositionDanRecommendationBetCount }) }}</text>
							</view>
							<uni-icons :type="combinationOpen ? 'top' : 'bottom'" size="16" color="var(--th-accent)"></uni-icons>
						</view>
						<scroll-view v-if="combinationOpen" scroll-y class="advanced-dan-combination-scroll">
							<view class="advanced-unpos-combination-grid">
								<text v-for="(combination, index) in noPositionDanRecommendationCombinations" :key="index" class="advanced-unpos-combination-item">{{ formatUnposCombination(combination) }}</text>
							</view>
						</scroll-view>
					</view>

					<view v-if="hasAdvancedRecommendation && isNoPositionDanRecommendation" class="advanced-example-card advanced-unpos-example-card">
						<view class="advanced-example-title">
							<uni-icons type="star-filled" size="19" color="#f8c83d"></uni-icons>
							<text>{{ $t('bet.mobileStep.prizeExample') }}</text>
						</view>
						<text class="advanced-example-caption">{{ $t('bet.mobileStep.drawResultExample') }}</text>
						<view class="advanced-example-digits">
							<view
								v-for="(digit, index) in advancedRecommendation.exampleDigits"
								:key="'unpos-example-digit-' + index"
								:class="['advanced-example-digit-wrap', { active: noPositionDanExampleMatchValues.indexOf(Number(digit)) !== -1 }]"
							>
								<view class="advanced-example-digit">
									<text class="advanced-example-position">{{ getPositionLabel(index) }}</text>
									<text>{{ digit }}</text>
								</view>
							</view>
						</view>
						<view class="advanced-unpos-example-equation">
							<template v-for="(digit, index) in noPositionDanExampleMatchValues" :key="'unpos-match-' + digit">
								<text class="advanced-unpos-example-value">{{ digit }}</text>
								<text v-if="index < noPositionDanExampleMatchValues.length - 1" class="advanced-unpos-example-separator">·</text>
							</template>
							<text class="advanced-unpos-example-arrow">→</text>
							<text class="advanced-unpos-example-result">{{ $t(
								noPositionDanExampleWinningCount === 1
									? 'bet.unposExampleWinningBet'
									: 'bet.unposExampleWinningBets',
								{ count: noPositionDanExampleWinningCount }
							) }}</text>
						</view>
						<view v-if="noPositionDanExampleWinningCombinations.length" class="advanced-unpos-winning-detail">
							<text class="advanced-unpos-winning-title">{{ $t('bet.unposExampleWinningCombinations') }}</text>
							<view class="advanced-unpos-winning-grid">
								<text
									v-for="(combination, index) in noPositionDanExampleWinningCombinations"
									:key="'unpos-winning-' + index"
									class="advanced-unpos-winning-item"
								>{{ formatUnposCombination(combination) }}</text>
							</view>
						</view>
						<view class="advanced-win-row">
							<uni-icons type="checkbox-filled" size="20" color="var(--th-accent)"></uni-icons>
							<text>{{ $t(
								noPositionDanExampleWinningCount === 1
									? 'bet.unposExampleWinBet'
									: 'bet.unposExampleWinBets', {
								count: noPositionDanExampleWinningCount
							}) }}</text>
						</view>
					</view>

					<view v-if="hasAdvancedRecommendation && !isPositionDanRecommendation && !isNoPositionDanRecommendation && !isCompoundRecommendation" class="advanced-example-card">
						<view class="advanced-example-title">
							<uni-icons type="star-filled" size="19" color="#f8c83d"></uni-icons>
							<text>{{ $t('bet.mobileStep.prizeExample') }}</text>
						</view>
						<text class="advanced-example-caption">{{ $t('bet.mobileStep.drawResultExample') }}</text>
						<view class="advanced-example-digits">
							<view
								v-for="(digit, index) in advancedRecommendation.exampleDigits"
								:key="'advanced-digit-' + index"
								:class="['advanced-example-digit-wrap', getAdvancedDragonTigerSide(index), getAdvancedPairColor(index), getAdvancedRepeatedColor(index), getAdvancedStraightColor(index), { active: isAdvancedExamplePositionActive(index), 'is-dtuo-dan': isDanTuoExampleDan(index) }]"
							>
								<view class="advanced-example-digit">
									<text :class="['advanced-example-position', { inactive: !isAdvancedExamplePositionActive(index) }]">{{ getPositionLabel(index) }}</text>
									<text>{{ digit }}</text>
								</view>
							</view>
						</view>
						<view v-if="isDragonTigerRecommendation" class="advanced-dt-side-guides">
							<view
								v-for="guide in advancedDragonTigerGuides"
								:key="guide.key"
								:class="['advanced-dt-side-guide', 'is-' + guide.side]"
								:style="guide.style"
							>
								<view v-if="guide.span > 1" class="advanced-dt-pair-connector">
									<view class="advanced-dt-pair-bracket"></view>
									<view class="advanced-dt-pair-stem"></view>
								</view>
								<view v-else class="advanced-dt-single-connector"></view>
								<text>{{ guide.label }}</text>
							</view>
						</view>
						<view v-if="isPatternExampleRecommendation" class="advanced-pattern-result">
							<view class="advanced-pattern-relations">
								<template v-for="(group, groupIndex) in advancedPatternResultGroups" :key="group.key">
									<text v-if="groupIndex" class="advanced-pattern-group-divider">·</text>
									<view :class="['advanced-pattern-relation', group.colorClass]">
										<template v-if="group.showDigits">
											<template v-for="(position, positionIndex) in group.positions" :key="group.key + '-' + position">
												<view class="advanced-straight-node">
													<text class="advanced-straight-position">{{ getPositionLabel(position) }}</text>
													<text class="advanced-straight-digit">{{ advancedRecommendation.exampleDigits[position] }}</text>
												</view>
												<text v-if="positionIndex < group.positions.length - 1" class="advanced-pattern-operator advanced-straight-operator">{{ group.operator }}</text>
											</template>
										</template>
										<template v-else v-for="(position, positionIndex) in group.positions" :key="group.key + '-' + position">
											<text class="advanced-pattern-position">{{ getPositionLabel(position) }}</text>
											<text v-if="positionIndex < group.positions.length - 1" class="advanced-pattern-operator">{{ group.operator }}</text>
										</template>
									</view>
								</template>
							</view>
							<text class="advanced-pattern-arrow">{{ advancedPatternResultArrow }}</text>
							<text :class="['advanced-pattern-label', advancedPatternResultClass]">{{ advancedPatternResultLabel }}</text>
						</view>
						<view v-if="isBsoeRecommendation" class="advanced-equation advanced-bsoe-equation">
							<text
								v-for="line in advancedBsoeEquationLines"
								:key="line"
								class="advanced-equation-result"
							>{{ line }}</text>
						</view>
						<view v-else-if="isDragonTigerRecommendation" class="advanced-equation advanced-dt-equation">
							<text class="advanced-dt-total is-dragon">{{ advancedRecommendation.dragonTotal }}</text>
							<text class="advanced-equation-symbol">VS</text>
							<text class="advanced-dt-total is-tiger">{{ advancedRecommendation.tigerTotal }}</text>
							<text class="advanced-equation-symbol">=</text>
							<text :class="['advanced-equation-result', 'is-' + advancedRecommendation.outcome]">{{ advancedDragonTigerEquationOutcomeLabel }}</text>
						</view>
						<view v-else-if="advancedRecommendation.equationValues.length" class="advanced-equation">
							<template v-for="(value, index) in advancedRecommendation.equationValues" :key="'advanced-equation-' + index">
								<text class="advanced-equation-value">{{ value }}</text>
								<text v-if="index < advancedRecommendation.equationValues.length - 1" class="advanced-equation-symbol">{{ isSpanRecommendation ? '−' : '+' }}</text>
							</template>
							<text class="advanced-equation-symbol">=</text>
							<text class="advanced-equation-result">{{ advancedRecommendation.valueLabel }}</text>
						</view>
						<view :class="['advanced-win-row', { 'is-left-aligned': isSumBsoeRecommendation }]">
							<uni-icons type="checkbox-filled" size="20" color="var(--th-accent)"></uni-icons>
							<text>{{ $t('bet.mobileStep.congratulationsWith', { mode: advancedWinModeLabel }) }}</text>
						</view>
					</view>

<!--					<view class="advanced-note">-->
<!--						<uni-icons type="info" size="19" color="rgba(var(--th-tx-rgb), 0.68)"></uni-icons>-->
<!--						<text>Puedes cambiar la recomendación. Cada opción tiene sus propias probabilidades.</text>-->
<!--					</view>-->
				</view>

				<template v-else>
				<view v-if="pickMode === 'auto'" class="form-row">
					<text class="form-label">{{ $t('bet.mobileStep.betCount') }}</text>
					<view class="stepper">
						<view :class="['mini-btn', { disabled: betCount <= 1 }]" @tap="changeBetCount(-1)">
							<text>-</text>
						</view>
						<input
							:key="'bet-count-' + betCountInputKey"
							class="stepper-value stepper-input bet-count-input"
							v-model="betCountStr"
							type="digit"
							min="1"
							inputmode="numeric"
							@input="onBetCountInput"
							@change="onBetCountChange"
							@blur="onBetCountBlur"
							@confirm="onBetCountBlur"
						/>
						<view :class="['mini-btn', 'strong', { disabled: betCount >= 100 }]" @tap="changeBetCount(1)">
							<text>+</text>
						</view>
					</view>
				</view>

				<view v-if="pickMode === 'auto' && showNumberPositionSelect" class="position-row">
					<view class="position-row-left" @tap.stop="positionHelpVisible = true">
						<uni-icons type="help" size="20" color="rgba(var(--th-tx-rgb), 0.68)"></uni-icons>
						<text>{{ $t('bet.mobileStep.position') }}</text>
					</view>
					<view class="position-boxes">
						<view
							v-for="b in positionBoxes"
							:key="'step-pos-' + b.idx"
							:class="['position-box', { active: activeNumberPositions.indexOf(b.idx) !== -1, locked: numberPositionLocked }]"
							@tap.stop="toggleNumberPosition(b.idx)"
						>
							<text>{{ b.label }}</text>
						</view>
					</view>
				</view>
				<view
					v-if="pickMode === 'auto' && showNumberPositionSelect && !isNumberPositionReady"
					class="position-required-warning"
				>
					<view :class="['position-required-warning-content', { 'is-shaking': positionWarningShake }]">
						<uni-icons type="info-filled" size="16" color="#ff5f68"></uni-icons>
						<text>{{ positionRequiredWarningText }}</text>
					</view>
				</view>
				<view v-if="pickMode === 'auto' && isPacksMode && packsComponentRows.length" class="packs-combo-section">
					<view class="packs-combo-toggle" @tap="packsComboOpen = !packsComboOpen">
						<view class="packs-combo-title">
							<view class="packs-combo-info" @tap.stop="packsComboInfoOpen = !packsComboInfoOpen">
								<uni-icons type="info" size="20" color="rgba(var(--th-tx-rgb), 0.68)"></uni-icons>
							</view>
							<text>{{ $t('bet.mobileStep.combinations') }}</text>
							<view class="packs-combo-count">
								<text>{{ packsTotal }}</text>
							</view>
						</view>
						<uni-icons :type="packsComboOpen ? 'top' : 'bottom'" size="18" color="var(--th-accent)"></uni-icons>
					</view>
					<view v-if="packsComboInfoOpen" class="packs-combo-info-panel">
						<view>{{ $t('bet.mobileStep.packsConfigDescription') }}</view>
						<view>{{ $t('bet.mobileStep.packsAutoTotal') }}</view>
					</view>
					<view v-if="packsComboOpen" class="packs-combo-body">
						<view v-for="row in packsComponentRows" :key="'pack-comp-' + row.configKey" class="packs-combo-row">
							<view class="packs-combo-name">
								<text>{{ row.label }}</text>
							</view>
							<view class="packs-combo-stepper">
								<view :class="['packs-combo-btn', { disabled: getPacksQuantity(row.configKey) <= 1 }]" @tap.stop="changePacksQuantity(row.configKey, -1)">
									<text>-</text>
								</view>
								<text class="packs-combo-value">{{ getPacksQuantity(row.configKey) }}</text>
								<view :class="['packs-combo-btn', 'strong', { disabled: getPacksQuantity(row.configKey) >= 10 }]" @tap.stop="changePacksQuantity(row.configKey, 1)">
									<text>+</text>
								</view>
							</view>
						</view>
					</view>
				</view>
<!--				<view v-if="pickMode === 'auto' && showPositionAdjustHint" class="position-hint">-->
<!--					<text>Puedes ajustar las posiciones de los digitos para hacer tu apuesta.</text>-->
<!--				</view>-->

				<view class="combo-row" @tap="toggleCombination">
					<view class="combo-left">
						<uni-icons :type="combinationOpen?'eye':'eye-slash'" size="19" color="var(--th-accent)"></uni-icons>
						<text>{{ $t(combinationOpen ? 'bet.mobileStep.hideCombination' : 'bet.mobileStep.showCombination') }}</text>
					</view>
					<uni-icons :type="combinationOpen ? 'top' : 'bottom'" size="18" color="var(--th-accent)"></uni-icons>
				</view>
				<view v-if="combinationOpen" class="combo-preview">
					<scroll-view v-if="pickMode === 'auto'" scroll-y class="quick-combo-scroll">
						<view :class="['quick-combo-grid', 'quick-combo-grid--count-' + Math.min(quickPickList.length, 3)]">
							<view
								v-for="(combo, index) in quickPickList"
								:key="'qp-' + index"
								:class="['quick-combo-item', { 'is-expanded': quickComboExpandedMap[index] }]"
							>
								<view class="quick-combo-main" @tap.stop="toggleQuickComboDetail(index, combo)">
									<view v-if="canExpandQuickCombo(combo)" class="quick-combo-expand">
										<uni-icons :type="quickComboExpandedMap[index] ? 'top' : 'bottom'" size="14" color="var(--th-accent)"></uni-icons>
									</view>
									<text class="quick-combo-code">{{ combo.join('') }}</text>
									<view class="quick-combo-refresh" @tap.stop="refreshQuickPickItem(index)">
										<uni-icons type="loop" size="15" color="var(--th-accent)"></uni-icons>
									</view>
								</view>
								<view v-if="quickComboExpandedMap[index] && getQuickComboPacksRows().length" class="quick-combo-detail quick-combo-packs-detail">
									<view v-for="row in getQuickComboPacksRows()" :key="'qpack-' + row.configKey" class="quick-combo-pack-chip">
										<view class="quick-combo-pack-head">
											<text class="quick-combo-pack-label">{{ row.label }}</text>
											<text class="quick-combo-pack-qty">x{{ row.qty }}</text>
										</view>
										<text class="quick-combo-pack-number">{{ getPacksComponentNumberDisplay({ numbers: combo }, row.configKey) }}</text>
									</view>
								</view>
								<scroll-view v-if="quickComboExpandedMap[index] && getQuickComboPermutationRows(combo).length" scroll-y class="quick-combo-detail quick-combo-perm-scroll">
									<view v-for="(row, ri) in getQuickComboPermutationRows(combo)" :key="'qperm-row-' + ri" class="quick-combo-perm-row">
										<view v-for="(perm, pi) in row" :key="'qperm-' + ri + '-' + pi" class="quick-combo-perm-chip">
											<text v-for="(d, di) in perm" :key="'qperm-d-' + di" class="quick-combo-perm-digit">{{ d }}</text>
										</view>
									</view>
								</scroll-view>
							</view>
						</view>
					</scroll-view>
					<text v-else>{{ $t('bet.mobileStep.chooseNumbersNext') }}</text>
				</view>
				</template>

				<view class="form-row">
					<text class="form-label">{{ $t('bet.mobileStep.baseAmount') }}</text>
					<view class="stepper amount-stepper">
						<view :class="['mini-btn', { disabled: !canDecreaseUnitAmount }]" @tap="changeUnitAmount(-1)">
							<text>-</text>
						</view>
						<input
							:key="'unit-amount-' + unitAmountInputKey"
							class="stepper-value stepper-input amount-stepper-input"
							v-model="unitAmountStr"
							type="number"
							min="0"
							inputmode="decimal"
							@input="onUnitAmountInput"
							@change="onUnitAmountChange"
							@blur="onUnitAmountBlur"
							@confirm="onUnitAmountBlur"
						/>
						<view :class="['mini-btn', 'strong', { disabled: !canIncreaseUnitAmount }]" @tap="changeUnitAmount(1)">
							<text>+</text>
						</view>
					</view>
				</view>

				<view class="form-row">
					<view class="mp-label-wrap">
						<image class="mp-img" src="/static/game/multiplier-simple.png" mode="aspectFit"></image>
						<text>{{ $t('bet.mobileStep.mpPerBet') }}</text>
						<view class="small-help" @tap.stop="mpInfoVisible = true">
							<uni-icons type="help" size="21" color="rgba(var(--th-tx-rgb), 0.68)"></uni-icons>
						</view>
					</view>
					<view class="stepper amount-stepper">
						<view :class="['mini-btn', { disabled: !canDecreaseMpAmount }]" @tap="changeMpAmount(-1)">
							<text>-</text>
						</view>
						<input
							:key="'mp-amount-' + mpAmountInputKey"
							:class="['stepper-value', 'stepper-input', 'amount-stepper-input', { muted: !mpEnabled }]"
							v-model="mpAmountStr"
							type="number"
							min="0"
							inputmode="decimal"
							:disabled="!mpEnabled"
							@input="onMpAmountInput"
							@change="onMpAmountChange"
							@blur="onMpAmountBlur"
							@confirm="onMpAmountBlur"
						/>
						<view :class="['mini-btn', 'strong', { disabled: !canIncreaseMpAmount }]" @tap="changeMpAmount(1)">
							<text>+</text>
						</view>
					</view>
				</view>

				<view class="prize-row">
					<view class="prize-cell">
						<text class="prize-title">{{ $t('bet.mobileStep.basePrize') }}</text>
						<text class="prize-money">{{ showCurrentPrizeValues ? '$' + basePrizeText : '-' }}</text>
					</view>
					<text class="prize-symbol">+</text>
					<view class="prize-cell">
						<text class="prize-title">{{ $t('bet.mobileStep.mpPrize') }}</text>
						<text class="prize-money">{{ showCurrentPrizeValues ? mpPrizeText : '-' }}</text>
					</view>
					<text class="prize-symbol">=</text>
					<view class="prize-cell strong">
						<text class="prize-title">{{ $t('bet.mobileStep.winUpTo') }}</text>
						<text class="prize-money">{{ showCurrentPrizeValues ? '$' + totalPrizeText : '-' }}</text>
					</view>
				</view>
				</template>
			</view>

			<!-- 注单篮已下线：底部改为直接投注当前选择（v-if=false 保留代码以备回退） -->
			<view v-if="false" id="bet-slip-section" class="slip-card">
				<view class="slip-head">
					<text class="slip-title">{{ $t('bet.mobileStep.slipTitle') }}</text>
					<view :key="'slip-count-' + betSlip.length" class="slip-count-chip slip-count-pop">
						<text class="slip-count-text">×{{ betSlip.length }}</text>
					</view>

					<text v-if="betSlip.length" class="slip-clear" @tap="clearSlip"><uni-icons type="trash" size="16" color="var(--th-accent)"></uni-icons>{{ $t('bet.clearAllSlip') }}</text>
				</view>
				<view v-if="betSlip.length === 0" class="slip-empty">
					<uni-icons type="list" size="40" color="rgba(32,185,112,0.24)"></uni-icons>
					<text>{{ $t('bet.mobileStep.slipEmpty') }}</text>
				</view>
				<view v-else class="slip-list">
					<view v-for="bet in reversedBetSlip" :key="bet._id" :class="['slip-item', { 'slip-item--new': recentSlipIds[bet._id] }]">
						<view class="slip-del-btn" @tap="deleteBet(bet._id)">
							<uni-icons type="closeempty" size="16" color="rgba(var(--th-tx-rgb), 0.86)"></uni-icons>
						</view>
						<view class="slip-head-row">
							<view class="slip-head-left">
								<text class="slip-mode-label">{{ bet.mode }}</text>
								<view class="slip-body">
								<view v-if="!bet.isTypeBet" class="slip-nums">
									<view
										v-for="(n, j) in getSlipNumberDisplay(bet)"
										:key="j"
										:class="['slip-num-ball', { 'is-placeholder': n === 'x' }]"
									>
										<text class="slip-num-text">{{ n }}</text>
									</view>
								</view>
								<view v-else class="slip-type-badge-wrap">
									<template v-if="bet.isDanTuo">
										<view class="slip-type-bet-items">
											<text v-if="bet.positionLabels && bet.positionLabels.length" class="slip-type-bet-item slip-pos-tag">{{ bet.positionLabels.join('/') }}</text>
											<text class="slip-type-bet-item slip-dtuo-dan">{{ $t('bet.dtuoDanShort') }} {{ formatDanTuoDigits(bet.dtuoDanText) }}</text>
											<text class="slip-type-bet-item slip-dtuo-tuo">{{ $t('bet.dtuoTuoShort') }} {{ formatDanTuoDigits(bet.dtuoTuoText) }}</text>
											<text class="slip-type-bet-item slip-all-tag">×{{ bet.danBetCount }}</text>
										</view>
									</template>
									<template v-else-if="bet.isCompound">
										<view class="slip-type-bet-items">
											<text v-if="bet.positionLabels && bet.positionLabels.length" class="slip-type-bet-item slip-pos-tag">{{ bet.positionLabels.join('/') }}</text>
											<text class="slip-type-bet-item slip-compound-digits">{{ $t('bet.compoundSlipDigits') }}: {{ (bet.compoundDigits || []).join(' · ') }}</text>
											<text class="slip-type-bet-item slip-all-tag">×{{ bet.locksPermCount }}</text>
										</view>
									</template>
									<template v-else-if="bet.isNoPosDan">
										<view class="slip-type-bet-items">
											<text class="slip-type-bet-item slip-sum-item-key">{{ $t(
												Number(bet.unposN) === 1
													? 'bet.unposGuessPromptOne'
													: 'bet.unposGuessPrompt',
												{ tier: bet.unposN }
											) }}</text>
											<text class="slip-type-bet-item slip-pos-tag">{{ formatUnposCombination(bet.unposDigits) }}</text>
											<text class="slip-type-bet-item slip-all-tag">×{{ bet.danBetCount }}</text>
										</view>
									</template>
									<template v-else-if="bet.isDan">
										<view class="slip-type-bet-items">
											<text
												v-for="row in bet.danRows"
												:key="row.position"
												:class="['slip-type-bet-item', 'slip-dan-tag', 'is-position-' + row.position]"
											>{{ row.label }}:{{ row.digits.join('/') }}</text>
											<text class="slip-type-bet-item slip-all-tag">×{{ bet.danBetCount }}</text>
										</view>
									</template>
									<template v-else-if="bet.isSumBet">
										<view class="slip-type-bet-items">
											<text v-if="bet.positionLabels && bet.positionLabels.length" class="slip-type-bet-item slip-pos-tag">{{ bet.positionLabels.join(bet.isSpanBet ? '/' : '+') }}</text>
											<text class="slip-type-bet-item slip-sum-item-key">{{ bet.isSpanBet
												? $t('bet.mobileStep.spanLabel')
												: $t((bet.isSumBsoeBet ? 'bet.bsoeDigit.' : 'bet.sumDigit.') + bet.sumItemKey) }}</text>
											<!-- 和值单双大小：属性项收进 Ver desglose，主行只显示注数 -->
											<text v-if="bet.isSumBsoeBet" class="slip-type-bet-item">×{{ bet.sumSelectedKeys.length }}</text>
											<text v-else v-for="value in bet.sumSelectedKeys" :key="value" class="slip-type-bet-item">{{ /^(SUM|SPAN)_/.test(value)
												? String(value).replace(/^(SUM|SPAN)_/, '')
												: $t('bet.betItem.' + value) }}</text>
										</view>
									</template>
					<template v-else-if="bet.betItemKeys && bet.betItemKeys.length">
						<view class="slip-type-bet-items">
							<text v-if="bet.isDragonTiger && bet.dtDragonLabels && bet.dtDragonLabels.length" class="slip-type-bet-item slip-dt-dragon">{{ $t('bet.dt.dragon') }}:{{ bet.dtDragonLabels.join('+') }}</text>
							<text v-if="bet.isDragonTiger" :class="['slip-dt-operator', 'is-' + (bet.dtOutcome || '')]">{{ getDragonTigerSlipOperator(bet) }}</text>
							<text v-if="bet.isDragonTiger && bet.dtTigerLabels && bet.dtTigerLabels.length" class="slip-type-bet-item slip-dt-tiger">{{ $t('bet.dt.tiger') }}:{{ bet.dtTigerLabels.join('+') }}</text>
										<text v-if="!bet.isDragonTiger && !isCombinationSlipBet(bet) && bet.positionLabels && bet.positionLabels.length" class="slip-type-bet-item slip-pos-tag">{{ bet.positionLabels.join(',') }}</text>
										<template v-if="!bet.isDragonTiger">
											<!-- 投注项收进 Ver desglose，主行显示位数覆盖摘要 + 注数 -->
											<template v-if="bet.isTypeItemsDetail">
												<text v-if="getTypeItemsSummary(bet)" class="slip-type-bet-item">{{ getTypeItemsSummary(bet) }}</text>
												<text class="slip-type-bet-item">×{{ getBetItemQuantity(bet) }}</text>
											</template>
											<template v-else>
												<text v-for="key in bet.betItemKeys" :key="key" class="slip-type-bet-item">{{ $t('bet.betItem.' + key) }}</text>
											</template>
										</template>
										</view>
									</template>
									<template v-else>
										<text class="slip-type-bet-item">{{ bet.mode }}</text>
									</template>
								</view>
						</view>
							</view>
							<view class="slip-amounts">
								<text class="slip-price">${{ getBetBaseAmount(bet).toFixed(2) }}</text>
								<text v-if="getBetMpAmount(bet) > 0" class="slip-mp">MP +${{ getBetMpAmount(bet).toFixed(2) }}</text>
							</view>
						</view>
						<view v-if="getBetPrize(bet)" class="slip-prize-row">
							<view class="slip-prize-top">
								<text class="slip-prize-hint">{{ $t('bet.mobileStep.maxPrize') }}</text>
								<text class="slip-prize-total">${{ getBetPrize(bet).total }}</text>
							</view>
							<text v-if="getBetPrize(bet).tris" class="slip-prize-detail-text">Base ${{ getBetPrize(bet).tris }} / MP ${{ getBetPrize(bet).mp }}</text>
						</view>

						<view v-if="bet.isPacks && slipExpandedMap[bet._id]" class="slip-packs-breakdown">
							<view
								v-for="row in getPacksBreakdown(bet)"
								:key="row.configKey"
								class="slip-packs-breakdown-item"
							>
								<view class="slip-packs-breakdown-head">
									<text class="slip-packs-chip-label">{{ row.label }}</text>
									<text class="slip-packs-chip-qty">x{{ row.qty }}</text>
								</view>
								<text class="slip-packs-chip-number">{{ getPacksComponentNumberDisplay(bet, row.configKey) }}</text>
							</view>
						</view>
						<view v-if="bet.isPacks" class="slip-packs-expand-row" @tap="toggleSlipExpand(bet._id)">
							<text class="slip-packs-expand-text">{{ $t('bet.mobileStep.breakdownPlays') }}</text>
							<uni-icons :type="slipExpandedMap[bet._id] ? 'top' : 'bottom'" size="12" color="rgba(var(--th-tx-rgb), 0.56)"></uni-icons>
						</view>

						<scroll-view v-if="bet.hasPermutationDetail && slipExpandedMap[bet._id]" scroll-y class="slip-locks-grid">
							<view v-for="(row, ri) in getLocksPermRows(bet)" :key="ri" :class="['slip-locks-row', { 'is-unpos': bet.isNoPosDan || bet.isTypeItemsDetail }]">
								<view v-for="(perm, pi) in row" :key="pi" class="slip-locks-chip">
									<text v-if="bet.isNoPosDan" class="slip-locks-unpos-text">{{ formatUnposCombination(perm) }}</text>
									<text v-else-if="bet.isTypeItemsDetail" class="slip-locks-unpos-text">{{ $t('bet.betItem.' + perm) }}</text>
									<template v-else>
										<text v-for="(d, di) in perm" :key="di" class="slip-locks-digit">{{ d }}</text>
									</template>
								</view>
							</view>
						</scroll-view>
						<view v-if="bet.hasPermutationDetail" class="slip-packs-expand-row" @tap="toggleSlipExpand(bet._id)">
							<text class="slip-packs-expand-text">{{ $t('bet.mobileStep.breakdownCount', { count: bet.locksPermCount }) }}</text>
							<uni-icons :type="slipExpandedMap[bet._id] ? 'top' : 'bottom'" size="12" color="rgba(var(--th-tx-rgb), 0.56)"></uni-icons>
						</view>
					</view>
				</view>
			</view>

			<view class="bottom-space"></view>
		</scroll-view>

		<!-- 提交成功轻反馈：顶部提示（2s） -->
		<view v-if="successToastVisible" class="success-toast">
			<view class="success-toast-badge">
				<uni-icons type="checkmarkempty" size="16" color="#0a8f46"></uni-icons>
			</view>
			<view class="success-toast-copy">
				<text class="success-toast-title">{{ $t('bet.betSuccess') }}</text>
				<text class="success-toast-sub">{{ successToastDetail }}</text>
			</view>
		</view>

		<!-- 提交成功轻反馈：底部临时查看注单按钮（倒计时边框，约 4s） -->
		<view v-if="viewBetsVisible" class="view-bets-float" @tap="goViewBets">
			<view class="view-bets-inner">
				<uni-icons type="calendar" size="16" color="#2ee27f"></uni-icons>
				<text>{{ $t('bet.mobileStep2.viewBets') }}</text>
			</view>
		</view>

		<view class="bottom-bar">
			<!-- 加入注单条已随注单篮一起下线 -->
			<view v-if="false" class="bottom-add-slip-wrap">
				<view class="add-slip-btn" @tap="addSlip">
					<uni-icons type="plusempty" size="18" color="var(--th-tx-strong)"></uni-icons>
					<text class="add-slip-btn-text">{{ addSlipText }}</text>
					<text class="add-slip-btn-sep">·</text>
					<text class="add-slip-btn-amount">${{ currentSelectionAmountText }}</text>
				</view>
			</view>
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
				<view :class="['play-btn', { disabled: submitting || !canAddCurrentSelection }]" @tap="confirmBet">
					<text>{{ $t('bet.mobileStep.play') }}</text>
				</view>
			</view>
		</view>

		<view
			v-show="modeSheetVisible"
			:class="['sheet-mask', 'bottom-sheet-mask', { 'is-closing': modeSheetClosing }]"
			@tap="closeModeSheet"
		>
				<view class="mode-sheet bottom-sheet-panel" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="mode-sheet-close" @tap.stop="closeModeSheet">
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
				<view class="sheet-tabs">
					<view :class="['sheet-tab', { active: modeLevel === 'basic' }]" @tap="switchModeLevel('basic')">
						<text>{{ $t('bet.mobileStep.basic') }}</text>
					</view>
					<view :class="['sheet-tab', { active: modeLevel === 'advanced' }]" @tap="switchModeLevel('advanced')">
						<text>{{ $t('bet.mobileStep.plus') }}</text>
						<view class="mode-top-hot"><text class="mode-top-hot-text">{{ $t('bet.mobileStep.hot') }}</text></view>
					</view>
				</view>
				<scroll-view
					scroll-y
					scroll-with-animation
					class="mode-list"
					:scroll-top="modeScrollTop"
					@scroll="handleModeListScroll"
				>
					<view :key="modeLevel" :class="['mode-list-content', modeListTransitionClass]">
						<view id="mode-list-top" class="mode-list-top-anchor"></view>
						<template v-for="group in visibleModeGroups">
							<view v-if="group.title" :key="group.key + '-title'" class="mode-section">
								<text>{{ group.title }}</text>
							</view>
							<view
								v-for="mode in group.modes"
								:key="mode.key"
								:id="getModeOptionId(mode)"
								class="mode-option"
								@tap="selectMode(mode)"
							>
								<view class="mode-text">
									<text class="mode-title">{{ mode.label }}</text>
									<text class="mode-desc">{{ mode.desc }}</text>
								</view>
								<view :class="['mode-radio', { active: activeMode && activeMode.key === mode.key }]">
									<uni-icons v-if="activeMode && activeMode.key === mode.key" type="checkmarkempty" size="16" color="#04130c"></uni-icons>
								</view>
							</view>
						</template>
					</view>
				</scroll-view>
			</view>
		</view>

		<view v-if="positionHelpVisible" :class="['modal-mask', 'bottom-sheet-mask', { 'is-closing': positionHelpClosing }]" @tap="closePositionHelp">
			<view class="position-help-sheet bottom-sheet-panel" @tap.stop>
				<view class="mp-info-handle"></view>
				<view class="position-help-head">
					<view>
						<text class="position-help-title">{{ $t('bet.positionHelpTitle') }}</text>
						<text class="position-help-desc">{{ $t('bet.positionHelpDesc') }}</text>
					</view>
					<view class="position-help-close" @tap="closePositionHelp">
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
									v-for="(digit, di) in item.digits"
									:key="item.key + '-' + di"
									:class="['position-help-eg-digit', { hi: di === item.hi }]"
								>{{ digit }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>

    <!-- MP 说明底部弹窗 -->
      <view
        v-if="mpInfoVisible"
        :class="['modal-mask', 'bottom-sheet-mask', { 'is-closing': mpInfoClosing }]"
        @tap="closeMpInfo"
      >
        <view class="mp-info-sheet bottom-sheet-panel" @tap.stop>
        <view class="mp-info-handle"></view>
        <view class="mp-info-close" @tap="closeMpInfo">
          <uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.7)"></uni-icons>
        </view>

        <!-- 顶部标题区 -->
        <view class="mp-info-header">
          <image class="mp-info-hero" src="/static/game/multiplier-simple.png" mode="aspectFit"></image>
          <text class="mp-info-hero-title">{{ $t('bet.mpInfoTitle') }}</text>
        </view>
        <view class="mp-info-hr"></view>

        <scroll-view scroll-y class="mp-info-scroll">
          <view class="mp-info-content">

            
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

		<view v-if="showPageInfo" :class="['sheet-mask', 'bottom-sheet-mask', { 'is-closing': pageInfoClosing }]" @tap="closePageInfo">
			<view class="info-sheet bottom-sheet-panel" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="info-head">
					<text>Tri$</text>
					<view @tap="closePageInfo">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</view>
				</view>
				<text class="info-text">{{ $t('bet.mobileStep.infoText') }}</text>
			</view>
		</view>
	</view>
</template>

<script>
import { queryOpenDrawSchedule } from '@/api/draw-schedule.js'
import { playerLotteryBet } from '@/api/bet.js'
import { refreshGameBetConfig, subscribeGameBetConfig } from '@/store/app-store.js'
import { refreshGlobalUserInfo, setGlobalAuthSession, subscribeGlobalState } from '@/store/global-state.js'
import fallbackBetConfig from './betJson.json'

const MANUAL_TICKETS_STORAGE_KEY = 'manualBetStep2Tickets'
import {
	setDrawScheduleCache,
	getDrawScheduleCache,
	getDrawScheduleCacheFetchedAt,
	hasDrawScheduleCache,
	isDrawScheduleCacheStale
} from '@/store/draw-schedule-cache.js'
import { navigateToWithProgress, redirectToWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
import { openLoginPage } from '@/utils/auth-navigation.js'
import { saveAppActiveTab } from '@/utils/tab-navigation.js'
import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
import { readLiveFollowPrefill, getLiveFollowModeParam } from '@/utils/live-bet-follow.js'
import { isKeptBasicPlay, keptBasicPlayOrder, isFlexiblePositionPlay, isSelectablePositionPlay, isDirect5Play, isLock120Play, isPositionScaledPrizePlay, direct5PrizeRateForPositions } from '@/utils/tris-bet-core.js'

export default {
	name: 'MobileBetStep1',
	props: {
		embedded: {
			type: Boolean,
			default: false
		}
	},
	data() {
		return {
			sessions: this.getFallbackSessions(),
			selectedKeys: ['noon'],
			activeSession: null,
			countdownNow: Date.now(),
			countdownTimer: null,
			cutoffHandledKey: '',
			cutoffRefreshing: false,
			closedSessionKeys: [],
			ignoreOptionSessionOnce: false,
			pickMode: 'auto',
			manualPickerOpening: false,
			submitting: false,
			// 提交成功轻反馈：顶部提示 + 底部临时查看注单按钮（与 Step2 同款）
			successToastVisible: false,
			successToastDetail: '',
			viewBetsVisible: false,
			// 提交成功后隐藏玩法选号区，只显示"是否继续生成"
			postSubmitPrompt: false,
			choiceInfoOpen: false,
			combinationOpen: false,
			packsComboOpen: false,
			packsComboInfoOpen: false,
			modeSheetVisible: false,
			modeSheetClosing: false,
			modeScrollTop: 0,
			modeListCurrentScrollTop: 0,
			modeListTransitionClass: '',
			stepScrollTop: 0,
			stepScrollCurrentTop: 0,
			mpInfoVisible: false,
			mpInfoClosing: false,
			showPageInfo: false,
			pageInfoClosing: false,
			positionHelpVisible: false,
			positionHelpClosing: false,
			positionWarningShake: false,
			modeLevel: 'basic',
			modeUserSelected: false,
			gameBetConfig: null,
			activeMode: null,
			advancedRecommendation: {
				summary: '',
				valueLabel: '',
				description: '',
				positions: [],
				straightPositions: [],
				danRows: [],
				danPermutations: [],
				dtuoDigitCount: 0,
				dtuoDanDigits: [],
				dtuoTuoDigits: [],
				dtuoPermutations: [],
				unposN: 0,
				unposDigits: [],
				unposCombinations: [],
				unposMatchedDigits: [],
				compoundDigitCount: 0,
				compoundDigits: [],
				compoundPermutations: [],
				bsoeRawSum: 0,
				bsoeDigitalRoot: 0,
				exampleDigits: [0, 0, 0, 0, 0],
				equationValues: [],
				dragonPositions: [],
				tigerPositions: [],
				dragonTotal: 0,
				tigerTotal: 0,
				outcome: '',
				betItemKey: '',
				valueKey: '',
				childModeKey: '',
				childConfigKey: '',
				childModeLabel: ''
			},
			advancedRecommendationChanging: false,
			selectedPositions: [0, 1, 2, 3, 4],
			tabScrollLeft: 0,
			tabScrollAnimate: false,
			betCount: 1,
			betCountStr: '1',
			betCountInputKey: 0,
			quickPickList: [],
			quickComboExpandedMap: {},
			unitAmount: 1,
			unitAmountStr: '1',
			unitAmountInputKey: 0,
			mpAmount: 0,
			mpAmountStr: '0',
			mpAmountInputKey: 0,
			authUserInfo: getAuthSession().userInfo || null,
			betSlip: [],
			recentSlipIds: {},
			slipExpandedMap: {},
			packsQuantities: {
				DIRECTA_5: 1,
				DIRECTA_4: 1,
				DIRECTA_3: 1,
				PAR_INICIAL: 1,
				PAR_FINAL: 1,
				INICIAL: 1,
				FINAL: 1
			}
		}
	},
	computed: {
		positionBoxes() {
			return [
				{ idx: 0, label: 'DM' },
				{ idx: 1, label: 'UM' },
				{ idx: 2, label: 'C' },
				{ idx: 3, label: 'D' },
				{ idx: 4, label: 'U' }
			]
		},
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
		},
		numberPositionCount() {
			return Math.max(1, Math.min(5, Number(this.effectiveActiveMode && this.effectiveActiveMode.count) || this.inferModeCount(this.effectiveActiveMode) || 1))
		},
		showNumberPositionSelect() {
			return this.isNumberPositionSelectMode(this.effectiveActiveMode)
		},
		numberPositionEditable() {
			return this.isNumberPositionEditableMode(this.effectiveActiveMode)
		},
		numberPositionLocked() {
			return !this.showNumberPositionSelect || !this.numberPositionEditable
		},
		showPositionAdjustHint() {
			return this.showNumberPositionSelect && this.numberPositionCount > 0 && this.numberPositionCount < 5
		},
		activeNumberPositions() {
			if (this.showNumberPositionSelect) {
				if (this.numberPositionLocked) return this.getFixedNumberPositions(this.effectiveActiveMode)
				return [...this.selectedPositions]
					.map(n => Number(n))
					.filter(n => Number.isFinite(n) && n >= 0 && n < 5)
					.filter((n, index, arr) => arr.indexOf(n) === index)
					.sort((a, b) => a - b)
			}
			const startIdx = Math.max(0, Number(this.effectiveActiveMode && this.effectiveActiveMode.startPos || 1) - 1)
			const positions = []
			for (let i = 0; i < this.numberPositionCount; i++) {
				const pos = startIdx + i
				if (pos >= 0 && pos < 5) positions.push(pos)
			}
			return positions
		},
		isNumberPositionReady() {
			if (!this.showNumberPositionSelect) return true
			if (isFlexiblePositionPlay(this.effectiveActiveMode)) return this.activeNumberPositions.length >= 1
			return this.activeNumberPositions.length === this.numberPositionCount
		},
		missingNumberPositionCount() {
			if (!this.showNumberPositionSelect) return 0
			if (isFlexiblePositionPlay(this.effectiveActiveMode)) return this.activeNumberPositions.length >= 1 ? 0 : 1
			return Math.max(0, this.numberPositionCount - this.activeNumberPositions.length)
		},
		positionRequiredWarningText() {
			const missing = this.missingNumberPositionCount
			if (missing <= 1) return this.$t('bet.positionMissingOne')
			return this.$t('bet.positionMissingMany', { count: missing })
		},
		currentBasicPermutationCount() {
			if (this.isAdvancedMode || !this.quickPickList.length || !this.isNumberPositionReady) return 1
			const type = this.getPermutationModeType(this.effectiveActiveMode || this.activeMode)
			if (type !== 'LOCK' && type !== 'GRAN') return 1
			return Math.max(1, this.getQuickComboPositionedPermutations(this.quickPickList[0]).length)
		},
		selectedCountdownSession() {
			const selected = new Set(this.selectedKeys || [])
			const timed = (this.sessions || [])
				.filter(session => selected.has(session.key) && Number(session.drawTimeMs || 0) > 0)
				.sort((a, b) => Number(a.drawTimeMs || 0) - Number(b.drawTimeMs || 0))
			if (timed.length) return timed[0]
			return this.activeSession || null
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
			return 'TRIS'
		},
		headerSubtitle() {
			if (this.headerClosedVisible) return this.$t('bet.mobileStep.closedPeriod')
			if (this.headerCountdownVisible) {
				const session = this.selectedCountdownSession || {}
				return `${session.label || 'TRIS'} #${session.sublabel || session.key || ''}`
			}
			return this.$t('bet.mobileStep.headerSubtitle')
		},
		normalizedGameBetConfig() {
			const cfg = this.gameBetConfig
			if (Array.isArray(cfg) && cfg.length) return cfg
			if (cfg && Array.isArray(cfg.data) && cfg.data.length) return cfg.data
			return Array.isArray(fallbackBetConfig.data) ? fallbackBetConfig.data : []
		},
		modeList() {
			const cfg = this.normalizedGameBetConfig
			if (!cfg.length) return this.getFallbackModes()
			const list = []
			cfg.forEach((item) => {
				if (item.type === 'standalone') {
					list.push(this.normalizeMode(item, null))
				}
				if (item.type === 'group' && Array.isArray(item.children)) {
					if (this.shouldAggregateAdvancedGroup(item)) {
						list.push(this.normalizeAggregateMode(item))
					} else {
						item.children.forEach((child) => list.push(this.normalizeMode(child, item)))
					}
				}
			})
			return list
		},
		visibleModeGroups() {
			if (this.modeLevel === 'advanced') {
				return this.modeList
					.filter(mode => mode.level === 'advanced')
					.map(mode => ({ key: mode.key, title: '', modes: [mode] }))
			}
			const cfg = this.normalizedGameBetConfig
			const groups = []
			if (!cfg.length) {
				groups.push(...this.buildFallbackGroups(this.modeLevel))
			}
			cfg.filter((item) => item.level === this.modeLevel).forEach((item) => {
				if (item.type === 'standalone') {
					const mode = this.modeList.find((m) => m.key === item.key)
					if (mode) groups.push({ key: item.key, title: '', modes: [mode] })
					return
				}
				if (item.type === 'group') {
					const modes = (item.children || [])
						.map((child) => this.modeList.find((m) => m.key === child.key))
						.filter(Boolean)
					if (modes.length) {
						groups.push({
							key: item.key,
							title: this.getGroupLabel(item.key),
							help: item.key === 'packs' || item.key === 'locks',
							modes
						})
					}
				}
			})
			const kept = groups
				.map((group) => ({
					...group,
					modes: (group.modes || []).filter((mode) => isKeptBasicPlay(mode))
				}))
				.filter((group) => group.modes.length)
			kept.sort((a, b) => keptBasicPlayOrder(a.modes[0]) - keptBasicPlayOrder(b.modes[0]))
			return kept
		},
		activeModeLabel() {
			return this.activeMode ? this.activeMode.label : this.$t('bet.modes.direct5')
		},
		advancedWinModeLabel() {
			const label = this.isDragonTigerRecommendation
				? this.advancedDragonTigerShortOutcomeLabel
				: this.activeModeLabel
			if (!this.isSumBsoeRecommendation) return label
			return String(label)
				.replace(/:/g, ':\u200B')
				.replace(/\//g, '/\u200B')
				.replace(/\s*·\s*/g, ' ·\u200B ')
		},
		effectiveActiveMode() {
			const mode = this.activeMode
			if (!mode || !mode.isAggregate) return mode
			const childKey = String(this.advancedRecommendation.childModeKey || '')
			return (mode.childrenModes || []).find(child => String(child.key) === childKey)
				|| mode.childrenModes[0]
				|| mode
		},
		isAdvancedMode() {
			return !!(this.activeMode && this.activeMode.level === 'advanced')
		},
		mpEnabled() {
			return !this.effectiveActiveMode || this.effectiveActiveMode.mpStatus !== false
		},
		activeLimits() {
			return this.limitsFrom(this.effectiveActiveMode || {})
		},
		mpAmountConfig() {
			const lim = this.activeLimits
			let max = this.unitAmount
			if (lim.maxMp != null) max = Math.min(max, lim.maxMp)
			return {
				min: lim.minMp || 0,
				max,
				step: lim.stepMp || 1
			}
		},
		canDecreaseUnitAmount() {
			return Number(this.unitAmount || 0) > Number(this.activeLimits.minBet || 0)
		},
		canIncreaseUnitAmount() {
			const max = this.activeLimits.maxBet
			return max == null || Number(this.unitAmount || 0) < Number(max)
		},
		canDecreaseMpAmount() {
			return this.mpEnabled && Number(this.mpAmount || 0) > 0
		},
		canIncreaseMpAmount() {
			if (!this.mpEnabled) return false
			const max = this.mpAmountConfig.max
			return max > 0 && Number(this.mpAmount || 0) < Number(max)
		},
		currentPrizeRates() {
			return this.getCurrentPrizeRates()
		},
		basePrize() {
			return Number(this.unitAmount || 0) * this.direct5AdjustedRate(this.currentPrizeRates.baseRate)
		},
		mpPrize() {
			if (!this.mpEnabled || Number(this.mpAmount || 0) <= 0) return 0
			return Number(this.mpAmount || 0) * this.direct5AdjustedRate(this.currentPrizeRates.mpRate)
		},
		totalPrize() {
			return this.basePrize + this.mpPrize
		},
		basePrizeText() {
			return this.formatMoney(this.basePrize)
		},
		mpPrizeText() {
			return this.mpPrize > 0 ? '$' + this.formatMoney(this.mpPrize) : '-'
		},
		totalPrizeText() {
			return this.formatMoney(this.totalPrize)
		},
		showCurrentPrizeValues() {
			return !this.isAdvancedMode || this.hasAdvancedRecommendation
		},
		isPacksMode() {
			return this.getPermutationModeType(this.activeMode) === 'PACK'
		},
		packsComponentRows() {
			if (!this.isPacksMode || !this.activeMode || !this.activeMode.components) return []
			const components = this.activeMode.components || {}
			return this.getPacksOrderedKeys(components)
				.map((configKey) => ({
					configKey,
					label: this.getPacksComponentLabel(configKey),
					defaultQty: this.normalizePacksQuantity(components[configKey])
				}))
		},
		packsTotal() {
			return this.getPacksOrderedKeys(this.packsQuantities).reduce((sum, key) => {
				return sum + this.normalizePacksQuantity(this.packsQuantities[key])
			}, 0)
		},
		hasClosedSelectedSession() {
			return this.selectedKeys.some((key) => {
				const session = this.sessions.find((item) => item.key === key)
				return this.isSessionClosed(session)
			})
		},
		hasAdvancedRecommendation() {
			if (!this.isAdvancedMode) return false
			const recommendation = this.advancedRecommendation || {}
			return !!String(recommendation.valueKey || recommendation.valueLabel || '').trim()
				&& Array.isArray(recommendation.exampleDigits)
				&& recommendation.exampleDigits.length > 0
		},
		isSumSpanRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			const configKey = String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase()
			return configKey === 'SUM' || configKey === 'SPAN'
		},
		isSumRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			return String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase() === 'SUM'
		},
		isSpanRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			return String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase() === 'SPAN'
		},
		isPositionBsoeRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			return String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase() === 'POSITION_BSOE'
		},
		isSumBsoeRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			return String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase() === 'SUM_BSOE'
		},
		isBsoeRecommendation() {
			return this.isPositionBsoeRecommendation || this.isSumBsoeRecommendation
		},
		advancedBsoeRuleItems() {
			if (!this.isBsoeRecommendation) return []
			const valueKey = String(this.advancedRecommendation.valueKey || '').toUpperCase()
			const attributes = []
			if (valueKey.indexOf('BIG') !== -1) attributes.push('BIG')
			else if (valueKey.indexOf('SMALL') !== -1) attributes.push('SMALL')
			if (valueKey.indexOf('ODD') !== -1) attributes.push('ODD')
			else if (valueKey.indexOf('EVEN') !== -1) attributes.push('EVEN')
			const ruleType = this.isSumBsoeRecommendation ? 'sum' : 'position'
			return attributes.map(attribute => ({
				key: `${ruleType}-${attribute}`,
				label: this.$t(`bet.bsoeRule.${ruleType}.${attribute}`)
			}))
		},
		advancedBsoeEquationLines() {
			if (!this.isBsoeRecommendation) return []
			const positions = this.advancedRecommendationPositions
			const digits = this.advancedRecommendation.exampleDigits || []
			const values = positions.map(position => Number(digits[position]))
			const result = this.advancedRecommendationDisplayLabel
			if (this.isPositionBsoeRecommendation) {
				const position = positions[0]
				return [`${this.getPositionLabel(position)}(${values[0]}) → ${result}`]
			}
			const sum = Number(this.advancedRecommendation.bsoeRawSum || 0)
			const root = Number(this.advancedRecommendation.bsoeDigitalRoot || 0)
			const sumFormula = `${values.join(' + ')} = ${sum}`
			const parityKey = Math.abs(sum) % 2 === 0 ? 'EVEN' : 'ODD'
			const sizeKey = root >= 5 ? 'BIG' : 'SMALL'
			const parityLabel = this.getTranslatedText(`bet.betItem.${parityKey}`)
			const sizeLabel = this.getTranslatedText(`bet.betItem.${sizeKey}`)
			const rootFormula = sum >= 10 ? `${String(sum).split('').join(' + ')} = ${root}` : String(root)
			return [
				`${this.$t('bet.bsoeSumLabel')}: ${sumFormula} → ${parityLabel}`,
				`${this.$t('bet.bsoeDigitalRootLabel')}: ${rootFormula} → ${sizeLabel}`
			]
		},
		isPositionDanRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			return String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase() === 'POSITION_DAN'
		},
		isNoPositionDanRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			return String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase() === 'NO_POSITION_DAN'
		},
		isDanTuoRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			return String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase() === 'DAN_TUO'
		},
		isCompoundRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			const mode = this.effectiveActiveMode || {}
			const code = `${mode.configKey || ''} ${mode.key || ''}`.toUpperCase()
			return code.indexOf('COMPOUND') !== -1
		},
		compoundRecommendationDigitCount() {
			if (!this.isCompoundRecommendation) return 0
			return Math.max(0, Math.min(5, Number(this.advancedRecommendation.compoundDigitCount || 0)))
		},
		compoundRecommendationDigits() {
			if (!this.isCompoundRecommendation) return []
			return [...(this.advancedRecommendation.compoundDigits || [])]
				.map(Number)
				.filter(Number.isFinite)
				.sort((a, b) => a - b)
		},
		compoundRecommendationPermutations() {
			if (!this.isCompoundRecommendation) return []
			return (this.advancedRecommendation.compoundPermutations || []).map(permutation => [...permutation])
		},
		compoundRecommendationBetCount() {
			return this.compoundRecommendationPermutations.length
		},
		danTuoRecommendationDigitCount() {
			if (!this.isDanTuoRecommendation) return 0
			return Math.max(0, Math.min(5, Number(this.advancedRecommendation.dtuoDigitCount || 0)))
		},
		danTuoRecommendationDanDigits() {
			if (!this.isDanTuoRecommendation) return []
			return [...(this.advancedRecommendation.dtuoDanDigits || [])].map(Number).filter(Number.isFinite)
		},
		danTuoRecommendationTuoDigits() {
			if (!this.isDanTuoRecommendation) return []
			return [...(this.advancedRecommendation.dtuoTuoDigits || [])].map(Number).filter(Number.isFinite).sort((a, b) => a - b)
		},
		danTuoRecommendationPermutations() {
			if (!this.isDanTuoRecommendation) return []
			return (this.advancedRecommendation.dtuoPermutations || []).map(permutation => [...permutation])
		},
		danTuoRecommendationBetCount() {
			return this.danTuoRecommendationPermutations.length
		},
		noPositionDanRecommendationN() {
			if (!this.isNoPositionDanRecommendation) return 0
			return Math.max(0, Math.min(5, Number(this.advancedRecommendation.unposN || 0)))
		},
		noPositionDanRecommendationDigits() {
			if (!this.isNoPositionDanRecommendation) return []
			return [...(this.advancedRecommendation.unposDigits || [])]
				.map(Number)
				.filter(Number.isFinite)
				.sort((a, b) => a - b)
		},
		noPositionDanRecommendationCombinations() {
			if (!this.isNoPositionDanRecommendation) return []
			return (this.advancedRecommendation.unposCombinations || []).map(combination => [...combination])
		},
		noPositionDanRecommendationBetCount() {
			return this.noPositionDanRecommendationCombinations.length
		},
		noPositionDanExampleMatchValues() {
			if (!this.isNoPositionDanRecommendation) return []
			return [...(this.advancedRecommendation.unposMatchedDigits || [])]
				.map(Number)
				.filter(Number.isFinite)
				.sort((a, b) => a - b)
		},
		noPositionDanExampleWinningCombinations() {
			if (!this.isNoPositionDanRecommendation) return []
			return this.buildUnpositionedCombinations(
				this.noPositionDanExampleMatchValues,
				this.noPositionDanRecommendationN
			)
		},
		noPositionDanExampleWinningCount() {
			return this.noPositionDanExampleWinningCombinations.length
		},
		noPositionDanActiveBetItem() {
			if (!this.isNoPositionDanRecommendation) return null
			const mode = this.effectiveActiveMode || {}
			const expectedKey = `UNPOS_${this.noPositionDanRecommendationN}D`
			return (mode.betItems || []).find(item => String(item.configKey || item.key || '').toUpperCase() === expectedKey) || null
		},
		positionDanRecommendationRows() {
			if (!this.isPositionDanRecommendation) return []
			return (this.advancedRecommendation.danRows || [])
				.map(row => ({
					position: Number(row.position),
					label: row.label || this.getPositionLabel(Number(row.position)),
					digits: [...(row.digits || [])].map(Number).filter(Number.isFinite).sort((a, b) => a - b)
				}))
				.filter(row => Number.isFinite(row.position) && row.digits.length)
				.sort((a, b) => a.position - b.position)
		},
		positionDanRecommendationBetCount() {
			if (!this.positionDanRecommendationRows.length) return 0
			return this.positionDanRecommendationRows.reduce((total, row) => total * row.digits.length, 1)
		},
		positionDanRecommendationDigitCount() {
			return this.positionDanRecommendationRows.reduce((total, row) => total + row.digits.length, 0)
		},
		positionDanRecommendationPermutations() {
			if (!this.isPositionDanRecommendation) return []
			const stored = this.advancedRecommendation.danPermutations || []
			return stored.map(permutation => Array.isArray(permutation) ? permutation.join('') : String(permutation))
		},
		positionDanMaxPositions() {
			const mode = this.effectiveActiveMode || {}
			const configured = Array.isArray(mode.betItems) && mode.betItems.length ? mode.betItems.length : 5
			return Math.max(1, Math.min(5, configured))
		},
		positionDanDigitMax() {
			const configured = Number(this.effectiveActiveMode && this.effectiveActiveMode.maxSelectCount)
			return Number.isFinite(configured) && configured > 0 ? Math.min(10, configured) : 5
		},
		positionDanActiveBetItem() {
			if (!this.isPositionDanRecommendation) return null
			const mode = this.effectiveActiveMode || {}
			const count = this.positionDanRecommendationRows.length
			return (mode.betItems || []).find(item => String(item.configKey || item.key || '').toUpperCase().endsWith(`_${count}D`)) || null
		},
		isPairRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			const code = String(this.advancedRecommendation.betItemKey || this.advancedRecommendation.valueKey || '').toUpperCase()
			return /^(PAIR_[2-5]D|TWO_PAIR_[45]D)$/.test(code)
		},
		isTwoPairRecommendation() {
			if (!this.isPairRecommendation) return false
			const code = String(this.advancedRecommendation.betItemKey || this.advancedRecommendation.valueKey || '').toUpperCase()
			return /^TWO_PAIR_[45]D$/.test(code)
		},
		isRepeatedPatternRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			const code = String(this.advancedRecommendation.betItemKey || this.advancedRecommendation.valueKey || '').toUpperCase()
			return /^(BAO_ZI_[3-5]D|SAN_TIAO_[45]D|SAN_TIAO_PAIR_5D|SI_TIAO_5D)$/.test(code)
		},
		isStraightRecommendation() {
			if (!this.hasAdvancedRecommendation) return false
			const code = String(this.advancedRecommendation.betItemKey || this.advancedRecommendation.valueKey || '').toUpperCase()
			return /^STRAIGHT_[3-5]D$/.test(code)
		},
		advancedPairGroups() {
			if (!this.isPairRecommendation) return []
			const positions = this.advancedRecommendationPositions
			const digits = this.advancedRecommendation.exampleDigits || []
			const groups = new Map()
			positions.forEach((position) => {
				const digit = String(digits[position])
				if (!groups.has(digit)) groups.set(digit, [])
				groups.get(digit).push(position)
			})
			return [...groups.values()]
				.filter(group => group.length === 2)
				.sort((left, right) => left[0] - right[0])
		},
		advancedRepeatedGroups() {
			if (!this.isRepeatedPatternRecommendation) return []
			const positions = this.advancedRecommendationPositions
			const digits = this.advancedRecommendation.exampleDigits || []
			const groups = new Map()
			positions.forEach((position) => {
				const digit = String(digits[position])
				if (!groups.has(digit)) groups.set(digit, [])
				groups.get(digit).push(position)
			})
			return [...groups.values()]
				.filter(group => group.length >= 2)
				.sort((left, right) => right.length - left.length || left[0] - right[0])
		},
		isPatternExampleRecommendation() {
			return this.isPairRecommendation || this.isRepeatedPatternRecommendation || this.isStraightRecommendation
		},
		advancedPatternResultGroups() {
			if (this.isPairRecommendation) {
				return this.advancedPairGroups.map((positions, index) => ({
					key: `pair-result-${index}`,
					positions,
					operator: '=',
					colorClass: index === 0 ? 'is-pair-a' : 'is-pair-b'
				}))
			}
			if (this.isRepeatedPatternRecommendation) {
				return this.advancedRepeatedGroups.map((positions, index) => ({
					key: `repeat-result-${index}`,
					positions,
					operator: '=',
					colorClass: index === 0 ? 'is-repeat-a' : 'is-repeat-b'
				}))
			}
			if (this.isStraightRecommendation) {
				return [{
					key: 'straight-result',
					positions: this.advancedStraightMatchPositions,
					operator: '→',
					showDigits: true,
					colorClass: 'is-straight'
				}]
			}
			return []
		},
		advancedPatternResultLabel() {
			if (this.isPairRecommendation) {
				return this.getTranslatedText(this.isTwoPairRecommendation ? 'bet.pairExampleTwo' : 'bet.pairExampleOne')
			}
			if (this.isStraightRecommendation) {
				const code = String(this.advancedRecommendation.betItemKey || this.advancedRecommendation.valueKey || '').toUpperCase()
				return this.getTranslatedText(`bet.straightExample.${code}`)
					|| this.getTranslatedText('bet.straightExampleLabel')
			}
			return String(this.advancedRecommendation.valueLabel || this.activeModeLabel || '')
		},
		advancedRecommendationDisplayLabel() {
			if (this.isPairRecommendation) {
				return this.getTranslatedText(this.isTwoPairRecommendation ? 'bet.pairRecommendationTwo' : 'bet.pairRecommendationOne')
			}
			if (this.isStraightRecommendation) {
				const code = String(this.advancedRecommendation.betItemKey || this.advancedRecommendation.valueKey || '').toUpperCase()
				return this.getTranslatedText(`bet.straightRecommendation.${code}`)
					|| this.getTranslatedText('bet.straightRecommendationLabel')
			}
			return String(this.advancedRecommendation.valueLabel || '')
		},
		advancedPatternResultArrow() {
			return this.isStraightRecommendation ? '=' : '→'
		},
		advancedPatternResultClass() {
			if (this.isPairRecommendation) return 'is-pair-a'
			if (this.isRepeatedPatternRecommendation) return 'is-repeat-a'
			if (this.isStraightRecommendation) return 'is-straight'
			return ''
		},
		advancedRecommendationPositions() {
			return [...(this.advancedRecommendation.positions || [])].sort((a, b) => a - b)
		},
		advancedStraightMatchPositions() {
			return [...(this.advancedRecommendation.straightPositions || [])]
		},
		currentSelectionAmount() {
			const lineCount = this.isAdvancedMode
				? (this.isPositionDanRecommendation
					? this.positionDanRecommendationBetCount
					: (this.isNoPositionDanRecommendation
						? this.noPositionDanRecommendationBetCount
						: (this.isDanTuoRecommendation
							? this.danTuoRecommendationBetCount
							: (this.isCompoundRecommendation ? this.compoundRecommendationBetCount : (this.hasAdvancedRecommendation ? 1 : 0)))))
				: (this.pickMode === 'auto' ? Math.max(this.quickPickList.length, 0) : 0)
			const sessions = Math.max(this.selectedKeys.length, 1)
			const itemQty = !this.isAdvancedMode
				? (this.isPacksMode ? Math.max(1, Number(this.packsTotal || 1)) : this.currentBasicPermutationCount)
				: 1
			return (Number(this.unitAmount || 0) + Number(this.mpAmount || 0)) * lineCount * itemQty * sessions
		},
		currentSelectionAmountText() {
			return this.formatMoney(this.currentSelectionAmount)
		},
		canAddCurrentSelection() {
			if (this.isAdvancedMode) {
				return !this.hasClosedSelectedSession && this.pickMode === 'auto' && this.hasAdvancedRecommendation && this.currentSelectionAmount > 0
			}
			return !this.hasClosedSelectedSession && this.pickMode === 'auto' && this.isNumberPositionReady && this.quickPickList.length > 0 && this.currentSelectionAmount > 0
		},
		addSlipText() {
			const count = this.pickMode === 'auto' ? this.quickPickList.length : 1
			return count > 1
				? this.$t('bet.mobileStep.addAllBets', { count })
				: this.$t('bet.mobileStep.addToSlip')
		},
		totalAmount() {
			return this.betSlip.reduce((sum, bet) => {
				const qty = this.getBetItemQuantity(bet)
				return sum + (Number(bet.price || 0) + Number(bet.mpAmount || 0)) * qty
			}, 0).toFixed(2)
		},
		grandTotalAmount() {
			const sessions = Math.max(this.selectedKeys.length, 1)
			return (Number(this.totalAmount || 0) * sessions).toFixed(2)
		},
		slipTotalAmount() {
			return Number(this.grandTotalAmount || 0)
		},
		payable() {
			// 注单篮已下线：底栏金额 = 当前选择总额（含场次倍数）
			return Number(this.currentSelectionAmount || 0)
		},
		payableText() {
			return this.formatMoney(this.payable)
		},
		balanceText() {
			return this.formatMoney(this.getCurrentBalanceAmount())
		},
		reversedBetSlip() {
			return [...this.betSlip].reverse()
		},
		isDragonTigerRecommendation() {
			return String(this.effectiveActiveMode && this.effectiveActiveMode.configKey || '').toUpperCase() === 'DRAGON_TIGER'
		},
		advancedDragonTigerOutcomeLabel() {
			const labels = {
				dragon: this.$t('bet.dt.dragonWins'),
				tiger: this.$t('bet.dt.tigerWins'),
				tie: this.$t('bet.dt.valuesEqual')
			}
			return labels[this.advancedRecommendation.outcome] || labels.dragon
		},
		advancedDragonTigerShortOutcomeLabel() {
			const labels = {
				dragon: this.$t('bet.dt.dragon'),
				tiger: this.$t('bet.dt.tiger'),
				tie: this.$t('bet.betItems.TIE')
			}
			return labels[this.advancedRecommendation.outcome] || labels.dragon
		},
		advancedDragonTigerEquationOutcomeLabel() {
			if (this.advancedRecommendation.outcome === 'dragon') {
				return this.$t('bet.dt.dragonWon')
			}
			if (this.advancedRecommendation.outcome === 'tiger') {
				return this.$t('bet.dt.tigerWon')
			}
			return this.advancedDragonTigerShortOutcomeLabel
		},
		advancedDragonTigerGuides() {
			if (!this.isDragonTigerRecommendation) return []
			const createGuide = (side, positions, label) => {
				const sorted = [...(positions || [])].sort((a, b) => a - b)
				if (!sorted.length) return null
				const start = sorted[0]
				const span = sorted[sorted.length - 1] - start + 1
				return {
					key: `guide-${side}`,
					side,
					label,
					span,
					style: { gridColumn: `${start + 1} / span ${span}` }
				}
			}
			return [
				createGuide('dragon', this.advancedRecommendation.dragonPositions, this.$t('bet.dt.dragon')),
				createGuide('tiger', this.advancedRecommendation.tigerPositions, this.$t('bet.dt.tiger'))
			].filter(Boolean)
		},
		advancedDragonTigerTopGuides() {
			if (!this.isDragonTigerRecommendation) return []
			const doublePosition = (this.advancedRecommendation.dragonPositions || []).length > 1
			const guides = doublePosition
				? [
					{ key: 'top-guide-dragon', side: 'dragon', label: this.$t('bet.dt.dragon'), start: 0, span: 2 },
					{ key: 'top-guide-tiger', side: 'tiger', label: this.$t('bet.dt.tiger'), start: 3, span: 2 }
				]
				: [
					{ key: 'top-guide-dragon', side: 'dragon', label: this.$t('bet.dt.dragon'), start: 0, span: 1 },
					{ key: 'top-guide-tiger', side: 'tiger', label: this.$t('bet.dt.tiger'), start: 2, span: 1 }
				]
			return guides.map(guide => ({
				...guide,
				style: { gridColumn: `${guide.start + 1} / span ${guide.span}` }
			}))
		},
		advancedDragonTigerCells() {
			if (!this.isDragonTigerRecommendation) return []
			const dragon = this.advancedRecommendation.dragonPositions || []
			const tiger = this.advancedRecommendation.tigerPositions || []
			if (dragon.length === 1 && tiger.length === 1) {
				return [
					{ key: 'dragon-custom', label: this.getPositionLabel(dragon[0]), side: 'dragon' },
					{ key: 'custom-vs', vs: true },
					{ key: 'tiger-custom', label: this.getPositionLabel(tiger[0]), side: 'tiger' }
				]
			}
			return [0, 1, 2, 3, 4].map((index) => {
				if (index === 2) return { key: 'fixed-vs', vs: true }
				const side = dragon.indexOf(index) !== -1 ? 'dragon' : (tiger.indexOf(index) !== -1 ? 'tiger' : '')
				return {
					key: `fixed-${index}`,
					label: this.getPositionLabel(index),
					side,
					empty: !side
				}
			})
		}
	},
	onLoad(options) {
		this.applyStep1Entry(options || {})
	},
	onShow() {
		// #ifdef H5
		// 从 Step2 返回时 iOS 键盘可能遗留 window 滚动偏移，会让 fixed 头部/底栏整体错位，显示前归零
		try {
			if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
				window.scrollTo(0, 0)
				if (document.scrollingElement) document.scrollingElement.scrollTop = 0
			}
		} catch (error) {}
		// #endif
	},
	created() {
		if (!this.embedded) this.applyStep1Entry((this.$route && this.$route.query) || {})
		this.activeSession = this.sessions[0] || null
		this.activeMode = this.modeList[0] || this.getFallbackModes()[0]
		this.normalizeNumberPositions()
		this.syncPacksQuantities()
		this.generateQuickPick()
		this.generateAdvancedRecommendation()
		this._unsubBetConfig = subscribeGameBetConfig((cfg) => {
			this.gameBetConfig = cfg
			this.ensureActiveMode()
			this.normalizeNumberPositions()
			this.syncPacksQuantities()
			this.generateQuickPick()
			this.generateAdvancedRecommendation()
			// 入口指定的玩法可能要等配置就绪才找得到，这里重试一次
			this.applyEntryModeIntent()
		})
		refreshGameBetConfig().catch(() => {})
		// 订阅全局登录态：登录/登出/余额刷新时同步本页余额显示（keep-alive 内嵌后组件常驻，快照会过期）
		this._unsubGlobalState = subscribeGlobalState((state) => {
			this.authUserInfo = state.userInfo || null
		})
		this.loadSchedule()
		this.startCountdownTimer()
	},
	beforeDestroy() {
		if (this._unsubBetConfig) this._unsubBetConfig()
		if (this._unsubGlobalState) this._unsubGlobalState()
		this.stopCountdownTimer()
		if (this._successToastTimer) clearTimeout(this._successToastTimer)
		if (this._viewBetsTimer) clearTimeout(this._viewBetsTimer)
		clearTimeout(this._modeSheetCloseTimer)
		clearTimeout(this._mpInfoCloseTimer)
		clearTimeout(this._positionHelpCloseTimer)
		clearTimeout(this._pageInfoCloseTimer)
		clearTimeout(this._recentSlipTimer)
		clearTimeout(this._modeListTransitionTimer)
		clearTimeout(this._modeFocusTimer)
		clearTimeout(this._modeLevelScrollTimer)
		clearTimeout(this._advancedRecommendationTimer)
		clearTimeout(this._scrollToSlipTimer)
		clearTimeout(this._positionWarningTimer)
	},
	methods: {
		applyStep1Entry(options) {
			if (this._step1EntryApplied) return
			this._step1EntryApplied = true
			this._entryOptions = options || {}
			this._entryPrefill = readLiveFollowPrefill(options)
			this._entrySessionKey = String((options && options.session) || '')
			this._entryModePending = !!((options && (options.mode || options.tab)) || this._entryPrefill)
			this._entryPrefillDeadline = Date.now() + 8000
			this.applyEntrySessionIntent()
			this.applyEntryModeIntent()
		},
		moveBasicTailGroups(groups) {
			const tailOrder = (group) => {
				const keys = [group && group.key]
				;(group.modes || []).forEach((mode) => {
					keys.push(mode && mode.key, mode && mode.configKey)
				})
				const codes = keys.map((value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''))
				if (codes.some((key) => key === 'PACK' || key === 'PACKS')) return 0
				if (codes.some((key) => key === 'DIRECTA5' || key === 'DIRECT5')) return 1
				if (codes.some((key) => key === 'DIRECTA4' || key === 'DIRECT4')) return 2
				if (codes.some((key) => key === 'DIRECTA3' || key === 'DIRECT3')) return 3
				return -1
			}
			const head = []
			const tail = []
			;(groups || []).forEach((group) => {
				if (tailOrder(group) >= 0) tail.push(group)
				else head.push(group)
			})
			tail.sort((a, b) => tailOrder(a) - tailOrder(b))
			return head.concat(tail)
		},
		getFallbackSessions() {
			return [
				{ key: 'noon', date: '07-10', time: '13:00', label: this.$t('bet.mobileStep.drawNoon'), sublabel: '36293' },
				{ key: 'three', date: '07-10', time: '15:00', label: this.$t('bet.mobileStep.drawThree'), sublabel: '36294' },
				{ key: 'extra', date: '07-10', time: '17:00', label: this.$t('bet.mobileStep.drawExtra'), sublabel: '36295' },
				{ key: 'seven', date: '07-10', time: '19:00', label: this.$t('bet.mobileStep.drawSeven'), sublabel: '36296' },
				{ key: 'classic', date: '07-10', time: '21:00', label: this.$t('bet.mobileStep.drawClassic'), sublabel: '36297' }
			]
		},
		getFallbackModes() {
			return [
				{ key: 'direct5', configKey: 'DIRECTA_5', label: this.$t('bet.modes.direct5'), desc: this.$t('bet.modeBrief.direct5'), count: 5, startPos: 1, level: 'basic', groupKey: 'directa', prizeRate: 50000, mpPrizeRate: 200000, mpStatus: false, minBetAmount: 1, maxBetAmount: null, stepAmount: 1, minMpAmount: 0, maxMpAmount: null, stepMpAmount: 1 },
				{ key: 'direct4', configKey: 'DIRECTA_4', label: this.$t('bet.modes.direct4'), desc: this.$t('bet.modeBrief.direct4'), count: 4, startPos: 2, level: 'basic', groupKey: 'directa', prizeRate: 5000, mpPrizeRate: 20000, mpStatus: true, minBetAmount: 1, maxBetAmount: null, stepAmount: 1, minMpAmount: 0, maxMpAmount: null, stepMpAmount: 1 },
				{ key: 'direct3', configKey: 'DIRECTA_3', label: this.$t('bet.modes.direct3'), desc: this.$t('bet.modeBrief.direct3'), count: 3, startPos: 3, level: 'basic', groupKey: 'directa', prizeRate: 500, mpPrizeRate: 2000, mpStatus: true, minBetAmount: 1, maxBetAmount: null, stepAmount: 1, minMpAmount: 0, maxMpAmount: null, stepMpAmount: 1 },
				{ key: 'front2', configKey: 'PAR_INICIAL', label: this.$t('bet.modes.front2'), desc: this.$t('bet.modeBrief.front2'), count: 2, startPos: 1, level: 'basic', groupKey: 'positional', prizeRate: 50, mpPrizeRate: 200, mpStatus: false, minBetAmount: 1, maxBetAmount: null, stepAmount: 1, minMpAmount: 0, maxMpAmount: null, stepMpAmount: 1 },
				{ key: 'packs', configKey: 'PACK', label: this.$t('bet.modes.packs'), desc: this.$t('bet.modeBrief.packs'), level: 'advanced', groupKey: 'packs', prizeRate: 50000, mpPrizeRate: 0, mpStatus: true, minBetAmount: 1, maxBetAmount: null, stepAmount: 1, minMpAmount: 0, maxMpAmount: null, stepMpAmount: 1 },
				{ key: 'lock24', configKey: 'LOCK_24', label: this.$t('bet.modes.lock24'), desc: this.$t('bet.modeBrief.lock24'), level: 'advanced', groupKey: 'locks', prizeRate: 5000, mpPrizeRate: 0, mpStatus: true, minBetAmount: 1, maxBetAmount: null, stepAmount: 1, minMpAmount: 0, maxMpAmount: null, stepMpAmount: 1 }
			]
		},
		buildFallbackGroups(level) {
			const modes = this.getFallbackModes().filter((m) => m.level === level)
			const groupKeys = []
			modes.forEach((m) => {
				if (groupKeys.indexOf(m.groupKey) === -1) groupKeys.push(m.groupKey)
			})
			return groupKeys.map((key) => ({
				key,
				title: this.getGroupLabel(key),
				help: key === 'packs' || key === 'locks',
				modes: modes.filter((m) => m.groupKey === key)
			}))
		},
		inferModeCount(mode) {
			const key = String((mode && (mode.configKey || mode.key)) || '').toUpperCase()
			const map = {
				DIRECTA_5: 5,
				DIRECTA_4: 4,
				DIRECTA_3: 3,
				PAR_INICIAL: 2,
				PAR_FINAL: 2,
				INICIAL: 1,
				FINAL: 1,
				LOCK_120: 5,
				LOCK_24: 4,
				LOCK_12: 4,
				LOCK_6: 4,
				LOCK_4: 4,
				GRAN_6: 3,
				GRAN_3: 3
			}
			return map[key] || 1
		},
		inferModeStartPos(mode) {
			const key = String((mode && (mode.configKey || mode.key)) || '').toUpperCase()
			const map = {
				DIRECTA_5: 1,
				DIRECTA_4: 2,
				DIRECTA_3: 3,
				PAR_INICIAL: 1,
				PAR_FINAL: 4,
				INICIAL: 1,
				FINAL: 5
			}
			return map[key] || Math.max(1, 6 - this.inferModeCount(mode))
		},
		shouldAggregateAdvancedGroup(item) {
			if (!item || item.level !== 'advanced' || item.type !== 'group') return false
			return ['dantuo', 'dragonTiger', 'compound'].indexOf(String(item.key || '')) !== -1
		},
		normalizeAggregateMode(item) {
			const childrenModes = (item.children || []).map(child => this.normalizeMode(child, item))
			const descriptions = {
				dantuo: this.$t('bet.mobileStep.aggregateDantuo'),
				dragonTiger: this.$t('bet.mobileStep.aggregateDragonTiger'),
				compound: this.$t('bet.mobileStep.aggregateCompound')
			}
			const base = this.normalizeMode({ ...item, type: 'standalone', betItems: null }, null)
			return {
				...base,
				label: this.getGroupLabel(item.key),
				desc: descriptions[item.key] || this.getGroupLabel(item.key),
				level: 'advanced',
				groupKey: item.key,
				isAggregate: true,
				childrenModes,
				prizeRate: this.getMaxNestedRate(item, 'prizeRate'),
				mpPrizeRate: this.getMaxNestedRate(item, 'mpPrizeRate'),
				mpStatus: childrenModes.some(child => child.mpStatus !== false)
			}
		},
		normalizeMode(item, parent) {
			const key = item.key || item.configKey
			const groupKey = parent && parent.key ? parent.key : key
			return {
				key,
				configKey: item.configKey || key,
				label: this.getModeLabel(key, item.configKey),
				desc: this.getModeDesc(key, item.configKey),
				count: Number(item.count || this.inferModeCount(item) || 1),
				startPos: Number(item.startPos || this.inferModeStartPos(item) || 1),
				minBetAmount: item.minBetAmount != null ? Number(item.minBetAmount) : 1,
				maxBetAmount: item.maxBetAmount != null ? Number(item.maxBetAmount) : null,
				stepAmount: item.stepAmount != null ? Number(item.stepAmount) : 1,
				minMpAmount: item.minMpAmount != null ? Number(item.minMpAmount) : 0,
				maxMpAmount: item.maxMpAmount != null ? Number(item.maxMpAmount) : null,
				stepMpAmount: item.stepMpAmount != null ? Number(item.stepMpAmount) : 1,
				level: item.level || (parent && parent.level) || 'basic',
				groupKey,
				basePrizeRef: item.basePrizeRef || null,
				children: item.children || null,
				components: item.components || null,
				betItems: item.betItems || null,
				minSelectCount: item.minSelectCount != null ? Number(item.minSelectCount) : null,
				maxSelectCount: item.maxSelectCount != null ? Number(item.maxSelectCount) : null,
				digitCount: item.digitCount != null ? Number(item.digitCount) : null,
				minDanCount: item.minDanCount != null ? Number(item.minDanCount) : null,
				maxDanCount: item.maxDanCount != null ? Number(item.maxDanCount) : null,
				minTuoCount: item.minTuoCount != null ? Number(item.minTuoCount) : null,
				maxTuoCount: item.maxTuoCount != null ? Number(item.maxTuoCount) : null,
				danRepeatable: item.danRepeatable !== false,
				allowBetModeSwitch: item.allowBetModeSwitch === true,
				supportPosition: item.supportPosition === true,
				prizeRate: Number(item.prizeRate != null ? item.prizeRate : (this.getMaxNestedRate(item, 'prizeRate') || 0)),
				mpPrizeRate: Number(item.mpPrizeRate != null ? item.mpPrizeRate : (this.getMaxNestedRate(item, 'mpPrizeRate') || 0)),
				mpStatus: item.mpStatus !== false
			}
		},
		getMaxNestedRate(node, field) {
			const seen = new Set()
			const visit = (target) => {
				if (!target || typeof target !== 'object') return 0
				if (seen.has(target)) return 0
				seen.add(target)
				let max = Number(target[field] || 0)
				const scan = (value) => {
					if (!value) return
					if (Array.isArray(value)) {
						value.forEach((child) => { max = Math.max(max, visit(child)) })
						return
					}
					if (typeof value === 'object') {
						Object.keys(value).forEach((key) => { max = Math.max(max, visit(value[key])) })
					}
				}
				scan(target.children)
				scan(target.components)
				scan(target.betItems)
				return max
			}
			return visit(node)
		},
		getModeMaxPrizeRate(mode) {
			let max = this.getMaxNestedRate(mode, 'prizeRate')
			const configKey = mode && (mode.configKey || mode.key)
			max = Math.max(max, this.getMaxNestedRate(this.findBetConfigNodeByKey(configKey), 'prizeRate'))
			return max
		},
		getModeMaxMpPrizeRate(mode) {
			let max = this.getMaxNestedRate(mode, 'mpPrizeRate')
			const configKey = mode && (mode.configKey || mode.key)
			max = Math.max(max, this.getMaxNestedRate(this.findBetConfigNodeByKey(configKey), 'mpPrizeRate'))
			return max
		},
		flattenPrizeItems(source) {
			const items = []
			const scan = (node, inherited = {}) => {
				if (!node) return
				if (Array.isArray(node)) {
					node.forEach((item) => scan(item, inherited))
					return
				}
				if (typeof node !== 'object') return
				const isContainer = node.prizeRate == null &&
					node.mpPrizeRate == null &&
					node.configKey == null &&
					node.key == null &&
					node.playCode == null &&
					node.type == null &&
					!node.children &&
					!node.components &&
					!node.betItems
				if (isContainer) {
					Object.keys(node).forEach((itemKey) => scan(node[itemKey], inherited))
					return
				}
				const current = {
					configKey: node.configKey || node.key || inherited.configKey,
					prizeRate: node.prizeRate != null ? node.prizeRate : inherited.prizeRate,
					mpPrizeRate: node.mpPrizeRate != null ? node.mpPrizeRate : inherited.mpPrizeRate
				}
				if (current.prizeRate != null || current.mpPrizeRate != null) {
					items.push(current)
				}
				if (node.children) scan(node.children, current)
				if (node.components) scan(node.components, current)
				if (node.betItems) scan(node.betItems, current)
			}
			scan(source)
			return items
		},
		getConfigKeyVariants(key) {
			const target = String(key || '')
			const variants = [target]
			if (target === 'PACK') variants.push('PACKS', 'packs')
			if (target === 'PACKS') variants.push('PACK', 'packs')
			return variants.filter(Boolean)
		},
		pickBestPrizeRateItem(items, field = 'prizeRate') {
			if (!Array.isArray(items) || !items.length) return null
			return items.reduce((best, item) => {
				const itemRate = Number(item && item[field] || 0)
				const bestRate = Number(best && best[field] || 0)
				return itemRate > bestRate ? item : best
			}, items[0])
		},
		findBetConfigNodeByKey(key) {
			const targets = this.getConfigKeyVariants(key)
			if (!targets.length) return null
			const matches = (value) => targets.indexOf(String(value || '')) !== -1
			const walk = (node) => {
				if (!node) return null
				if (matches(node.configKey) || matches(node.key) || matches(node.playCode)) {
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
						if (matches(keys[i]) || matches(child && child.configKey) || matches(child && child.key)) {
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
		getModePrizeRateByKey(key) {
			const node = this.findBetConfigNodeByKey(key)
			if (node) {
				return {
					baseRate: Number(node.prizeRate != null ? node.prizeRate : this.getMaxNestedRate(node, 'prizeRate')),
					mpRate: Number(node.mpPrizeRate != null ? node.mpPrizeRate : this.getMaxNestedRate(node, 'mpPrizeRate'))
				}
			}
			const mode = this.modeList.find(m => m && this.getConfigKeyVariants(key).some(k => m.configKey === k || m.key === k || m.playCode === k))
			if (!mode) return null
			return {
				baseRate: Number(mode.prizeRate || this.getModeMaxPrizeRate(mode) || 0),
				mpRate: Number(mode.mpPrizeRate || this.getModeMaxMpPrizeRate(mode) || 0)
			}
		},
		direct5AdjustedRate(rate) {
			const mode = this.effectiveActiveMode || this.activeMode
			if (!isPositionScaledPrizePlay(mode)) return Number(rate) || 0
			return direct5PrizeRateForPositions(rate, this.activeNumberPositions)
		},
		getCurrentPrizeRates(mode = this.effectiveActiveMode || this.activeMode || {}) {
			const configKey = mode.configKey || mode.key
			const configNode = this.findBetConfigNodeByKey(configKey)
			const advancedRates = this.getAdvancedRecommendationPrizeRates(mode)
			if (advancedRates && !mode.basePrizeRef) return advancedRates

			if (mode.basePrizeRef) {
				const refRates = this.getModePrizeRateByKey(mode.basePrizeRef)
				if (refRates) return refRates
			}
			if (advancedRates) return advancedRates

			const source = configNode || mode
			const flatItems = this.flattenPrizeItems(source)
			if (flatItems.length) {
				const bestBase = this.pickBestPrizeRateItem(flatItems, 'prizeRate')
				const bestMp = this.pickBestPrizeRateItem(flatItems, 'mpPrizeRate')
				return {
					baseRate: Number(bestBase && bestBase.prizeRate || this.getModeMaxPrizeRate(mode) || 0),
					mpRate: Number(bestMp && bestMp.mpPrizeRate || bestBase && bestBase.mpPrizeRate || this.getModeMaxMpPrizeRate(mode) || 0)
				}
			}

			const fallback = this.getModePrizeRateByKey(configKey)
			return {
				baseRate: Number(mode.prizeRate || this.getModeMaxPrizeRate(mode) || (fallback && fallback.baseRate) || 0),
				mpRate: Number(mode.mpPrizeRate || this.getModeMaxMpPrizeRate(mode) || (fallback && fallback.mpRate) || 0)
			}
		},
		getAdvancedRecommendationPrizeRates(mode = this.activeMode) {
			if (!mode || mode.level !== 'advanced' || !this.advancedRecommendation) return null
			const recommendation = this.advancedRecommendation
			const betItems = Array.isArray(mode.betItems) ? mode.betItems.filter(Boolean) : []
			if (!betItems.length) return null

			const itemKey = String(recommendation.betItemKey || '')
			const valueKey = String(recommendation.valueKey || '')
			const selectedItem = betItems.find(item => String(item.configKey || item.key || '') === itemKey)
				|| betItems.find(item => item.children && Object.prototype.hasOwnProperty.call(item.children, valueKey))
				|| null
			if (!selectedItem) return null

			if (selectedItem.children && valueKey && Object.prototype.hasOwnProperty.call(selectedItem.children, valueKey)) {
				const child = selectedItem.children[valueKey] || {}
				return {
					baseRate: Number(child.prizeRate != null ? child.prizeRate : (selectedItem.prizeRate || 0)),
					mpRate: Number(child.mpPrizeRate != null ? child.mpPrizeRate : (selectedItem.mpPrizeRate || 0))
				}
			}

			return {
				baseRate: Number(selectedItem.prizeRate || 0),
				mpRate: Number(selectedItem.mpPrizeRate || 0)
			}
		},
		getModeLabel(key, configKey) {
			const modeKey = this.getModeTranslationKey(key, configKey)
			const modeLabel = this.getTranslatedText(`bet.modes.${modeKey}`)
			if (modeLabel) return this.normalizeDirectaLabel(modeLabel)

			const configCode = String(configKey || key || '').toUpperCase()
			const configLabel = this.getTranslatedText(`bet.betItem.${configCode}`)
			return this.normalizeDirectaLabel(configLabel || String(configKey || key || '').replace(/_/g, '-'))
		},
		getModeDesc(key, configKey) {
			const modeKey = this.getModeTranslationKey(key, configKey)
			return this.getTranslatedText(`bet.modeBrief.${modeKey}`)
				|| this.getTranslatedText(`bet.betItem.${String(configKey || key || '').toUpperCase()}`)
				|| String(configKey || key || '').replace(/_/g, ' ')
		},
		getModeTranslationKey(key, configKey) {
			const rawKey = String(key || '')
			const configCode = String(configKey || key || '').toUpperCase()
			const keyMap = {
				DIRECTA_5: 'direct5',
				DIRECTA_4: 'direct4',
				DIRECTA_3: 'direct3',
				PAR_INICIAL: 'front2',
				PAR_FINAL: 'back2',
				INICIAL: 'first1',
				FINAL: 'last1',
				PACK: 'packs',
				PACKS: 'packs',
				LOCK_120: 'lock120',
				LOCK_24: 'lock24',
				LOCK_12: 'lock12',
				LOCK_6: 'lock6',
				LOCK_4: 'lock4',
				GRAN_3: 'gran3',
				GRAN_6: 'gran6',
				SUM: 'sum',
				SPAN: 'span',
				POSITION_BSOE: 'position_bsoe',
				SUM_BSOE: 'sum_bsoe',
				PAIR: 'pair',
				PATTERN_COMBO: 'patternCombo',
				STRAIGHT: 'straight',
				POSITION_DAN: 'positionDan',
				NO_POSITION_DAN: 'noPositionDan'
			}
			return keyMap[configCode] || rawKey || configCode
		},
		getTranslatedText(path) {
			if (!this.$t || !path) return ''
			const value = this.$t(path)
			return value && value !== path ? String(value) : ''
		},
		getGroupLabel(key) {
			if (key === 'directa') return ''
			const translated = this.getTranslatedText(`bet.groups.${key}`)
			if (translated) return translated
			return String(key || '')
		},
		ensureActiveMode() {
			const found = this.modeList.find((m) => this.activeMode && m.key === this.activeMode.key)
			const firstVisible = this.getFirstVisibleMode()
			this.activeMode = this.modeUserSelected
				? (found || firstVisible || this.modeList[0] || this.getFallbackModes()[0])
				: (firstVisible || found || this.modeList[0] || this.getFallbackModes()[0])
			const { minBet, maxBet, stepBet } = this.activeLimits
			this.setUnitAmount(this.unitAmount, minBet, maxBet, stepBet)
			if (!this.mpEnabled) this.setMpAmount(0)
			else this.setMpAmount(Math.min(this.mpAmount, this.unitAmount))
			this.normalizeNumberPositions()
			this.syncPacksQuantities()
		},
		getFirstVisibleMode() {
			const groups = this.visibleModeGroups || []
			for (let i = 0; i < groups.length; i++) {
				const group = groups[i]
				if (group && Array.isArray(group.modes) && group.modes.length) return group.modes[0]
			}
			return null
		},
		applyEntrySessionIntent() {
			// created() 里若命中场次缓存，sessions 在 onLoad 前就绪，直接应用；否则由 applyScheduleData 接手
			if (!this._entrySessionKey || !this.sessions || !this.sessions.length) return
			const target = this.sessions.find(s => s.key === this._entrySessionKey)
			this._entrySessionKey = ''
			if (!target) return
			this.selectedKeys = [target.key]
			this.activeSession = target
			this.scrollTabIntoView(target.key, false)
		},
		applyEntryModeIntent() {
			const opts = this._entryOptions || {}
			const prefillItem = this._entryPrefill && this._entryPrefill.submitItem
			if (this._entryModePending) {
				let target = null
				if (opts.mode) target = this.findModeByEntryParam(opts.mode)
				if (!target && prefillItem) target = this.findModeByEntryParam(getLiveFollowModeParam(prefillItem))
				if (!target && String(opts.tab || '') === 'advanced') {
					// 扩展玩法入口：默认选中第一个进阶玩法
					target = (this.modeList || []).find(m => m && m.level === 'advanced') || null
				}
				if (target && (!this.activeMode || this.activeMode.key !== target.key)) {
					this.selectMode(target)
				}
				// 配置就绪后玩法选择定稿；未就绪则等 subscribeGameBetConfig 回调重试
				if (this.normalizedGameBetConfig.length || !(opts.mode || String(opts.tab || '') === 'advanced')) {
					this._entryModePending = false
				}
			}
			this.applyEntryPrefill()
		},
		findModeByEntryParam(param) {
			const norm = (value) => String(value || '').replace(/[^a-z0-9]/gi, '').toLowerCase()
			const wanted = norm(param)
			if (!wanted) return null
			const matches = (mode) => {
				if (!mode) return false
				if (norm(mode.key) === wanted || norm(mode.configKey) === wanted) return true
				// 聚合玩法（胆拖/龙虎/复式）：参数命中子玩法也算命中聚合项
				if (Array.isArray(mode.childrenModes)) {
					return mode.childrenModes.some(child => child && (norm(child.key) === wanted || norm(child.configKey) === wanted))
				}
				return false
			}
			return (this.modeList || []).find(matches) || null
		},
		applyEntryPrefill() {
			const prefill = this._entryPrefill
			if (!prefill || !prefill.submitItem) return
			// 宽限期内保留 prefill：配置刷新触发的随机重生成之后再套一次入口号码
			if (Date.now() > (this._entryPrefillDeadline || 0)) {
				this._entryPrefill = null
				return
			}
			const item = prefill.submitItem
			const { minBet, maxBet, stepBet } = this.activeLimits
			if (Number(item.unitAmount) > 0) this.setUnitAmount(Number(item.unitAmount), minBet, maxBet, stepBet)
			if (this.mpEnabled) {
				if (item.mpAuto) {
					const { max, step } = this.mpAmountConfig
					const nextMp = Math.min(max, step)
					this.setMpAmount(nextMp > 0 ? nextMp : 0)
				} else if (Number(item.mpAmount) > 0) {
					this.setMpAmount(Number(item.mpAmount))
				}
			}
			this.applyEntryNumbers(item)
			if (!this._entryPrefillToastShown) {
				this._entryPrefillToastShown = true
				this.showTip(this.$t('pc.tris.followFilled'), 'success', 1200)
			}
		},
		applyEntryNumbers(item) {
			// 进阶玩法由智能推荐生成注单，不注入具体号码；基础/排列/组合包按位填入传来的号码
			if (this.isAdvancedMode) return
			const nums = Array.isArray(item.numbers)
				? item.numbers.map(n => Number(n)).filter(n => Number.isFinite(n))
				: []
			if (!nums.length) return
			if (this.showNumberPositionSelect && !this.numberPositionLocked
				&& Array.isArray(item.positions) && item.positions.length) {
				this.selectedPositions = item.positions
					.map(n => Number(n))
					.filter(n => Number.isFinite(n) && n >= 0 && n < 5)
				this.normalizeNumberPositions()
			}
			if (!this.isNumberPositionReady) return
			this.pickMode = 'auto'
			this.betCount = 1
			this.betCountStr = '1'
			this.quickPickList = [this.renderQuickPickCombo(nums.slice(0, this.numberPositionCount), this.activeNumberPositions)]
			this.quickComboExpandedMap = {}
		},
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
					scheduleFetchedAt: fetchedAt,
					drawStatus: item.drawStatus
				}
			}).filter(session => !closedKeys.has(session.key))

			this.sessions = sessions
			const kept = this.selectedKeys.filter(k => sessions.some(s => s.key === k))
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
				this.ignoreOptionSessionOnce = false
			} else {
				this.selectedKeys = kept.length > 0 ? kept : (sessions[0] ? [sessions[0].key] : [])
			}
			// 入口参数指定场次：命中则单选该场次（一次性）
			if (this._entrySessionKey) {
				const entrySession = sessions.find(s => s.key === this._entrySessionKey)
				if (entrySession) this.selectedKeys = [entrySession.key]
				this._entrySessionKey = ''
			}
			const primary = sessions.find(s => s.key === this.selectedKeys[0]) || sessions[0]
			if (primary) {
				this.activeSession = primary
				this.cutoffHandledKey = ''
				this.scrollTabIntoView(primary.key, false)
			}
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
			const minutes = String(Math.floor(safe / 60)).padStart(2, '0')
			const secs = String(safe % 60).padStart(2, '0')
			return `${minutes}:${secs}`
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
			this.cutoffHandledKey = session.key
			this.cutoffRefreshing = true
			if (this.closedSessionKeys.indexOf(session.key) === -1) {
				this.closedSessionKeys = [...this.closedSessionKeys, session.key]
			}
			this.showTip(this.$t('bet.sessionClosed'), 'info', 1200)
			setTimeout(() => {
				this.removeClosedSessionLocally(session)
				queryOpenDrawSchedule()
					.then((list) => {
						setDrawScheduleCache(list)
						this.ignoreOptionSessionOnce = true
						this.applyScheduleData(list, Date.now(), {
							expiredKey: session.key,
							preferNext: true
						})
						const changed = this.selectedKeys.indexOf(session.key) === -1
						const messageKey = changed ? 'bet.sessionClosedSwitched' : 'bet.sessionClosedRetry'
						this.showTip(this.$t(messageKey), changed ? 'success' : 'info', 1800)
					})
					.catch(() => {
						this.showTip(this.$t('bet.sessionClosedRefresh'), 'info', 1800)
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
			const nextActive = this.sessions.find(item => item.key === (this.activeSession && this.activeSession.key))
				|| this.sessions.find(item => this.selectedKeys.indexOf(item.key) !== -1)
				|| this.sessions[0]
				|| null
			this.activeSession = nextActive
			if (nextActive) this.scrollTabIntoView(nextActive.key, true)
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
		onTabBarScroll(e) {
			this._tabScrollCurrentLeft = (e.detail && e.detail.scrollLeft) || 0
		},
		scrollTabIntoView(key, animate = true) {
			if (!key) return
			this.$nextTick(() => {
				const query = uni.createSelectorQuery().in(this)
				query.select('.session-scroll').boundingClientRect()
				query.select('#stab-' + key).boundingClientRect()
				query.exec((res) => {
					const container = res && res[0]
					const tab = res && res[1]
					if (!container || !tab) return
					const current = this._tabScrollCurrentLeft || 0
					const relLeft = tab.left - container.left
					const relRight = relLeft + tab.width
					const padding = 16
					let next = current
					if (relRight > container.width) {
						next = current + (relRight - container.width) + padding
					} else if (relLeft < 0) {
						next = current + relLeft - padding
					}
					next = Math.max(0, next)
					if (next !== current) {
						this.tabScrollAnimate = animate
						this.tabScrollLeft = next
					}
				})
			})
		},
		isSessionClosed(session) {
			if (session && this.closedSessionKeys.indexOf(session.key) !== -1) return true
			if (session && session.lastDrawTime != null && Number(session.lastDrawTime) <= 0) return true
			const drawTimeMs = Number(session && session.drawTimeMs || 0)
			return drawTimeMs > 0 && drawTimeMs <= this.countdownNow
		},
		selectSession(session) {
			if (this.isSessionClosed(session)) {
				this.showTip(this.$t('bet.sessionClosed'), 'info', 1500)
				return
			}
			const idx = this.selectedKeys.indexOf(session.key)
			if (idx >= 0 && this.selectedKeys.length > 1) {
				this.selectedKeys.splice(idx, 1)
				const next = this.sessions.find(s => s.key === this.selectedKeys[0]) || this.sessions[0] || null
				this.activeSession = next
				this.cutoffHandledKey = ''
				this.scrollTabIntoView(this.selectedKeys[0] || session.key)
				return
			}
			if (idx === -1) this.selectedKeys.push(session.key)
			this.activeSession = session
			this.cutoffHandledKey = ''
			this.scrollTabIntoView(session.key)
		},
		toggleSession(session) {
			this.selectSession(session)
		},
		isNumberPositionSelectMode(mode = this.activeMode) {
			if (!mode) return false
			const permutationType = this.getPermutationModeType(mode)
			return mode.level === 'basic' || mode.supportPosition === true || permutationType === 'LOCK' || permutationType === 'GRAN'
		},
		isNumberPositionEditableMode(mode = this.activeMode) {
			if (!mode) return false
			if (isFlexiblePositionPlay(mode) || isSelectablePositionPlay(mode)) return true
			const key = String(mode.configKey || mode.key || '').toUpperCase()
			if (key === 'DIRECTA_4' || key === 'DIRECTA_3' || key === 'PAR_INICIAL') return true
			const permutationType = this.getPermutationModeType(mode)
			return (permutationType === 'LOCK' || permutationType === 'GRAN') && key !== 'LOCK_120'
		},
		getFixedNumberPositions(mode = this.effectiveActiveMode) {
			if (!mode) return []
			const count = Math.max(1, Math.min(5, Number(mode.count) || this.inferModeCount(mode) || 1))
			const start = Math.max(0, Math.min(4, (Number(mode.startPos) || this.inferModeStartPos(mode) || 1) - 1))
			const positions = []
			for (let offset = 0; offset < count; offset++) {
				const position = start + offset
				if (position >= 0 && position < 5) positions.push(position)
			}
			return positions.length === count ? positions : this.defaultPositionsFor(count)
		},
		defaultPositionsFor(count) {
			const n = Math.max(0, Math.min(5, Number(count) || 0))
			const arr = []
			for (let i = 5 - n; i <= 4; i++) {
				if (i >= 0) arr.push(i)
			}
			return arr
		},
		normalizeNumberPositions() {
			if (!this.showNumberPositionSelect) return
			const count = this.numberPositionCount
			let positions = [...this.selectedPositions]
				.map(n => Number(n))
				.filter(n => Number.isFinite(n) && n >= 0 && n < 5)
				.filter((n, index, arr) => arr.indexOf(n) === index)
				.sort((a, b) => a - b)
			const flexible = isFlexiblePositionPlay(this.effectiveActiveMode)
			if (flexible) {
				if (!positions.length) positions = this.getFixedNumberPositions(this.effectiveActiveMode)
			} else if (this.numberPositionLocked || positions.length !== count) {
				positions = this.numberPositionLocked
					? this.getFixedNumberPositions(this.effectiveActiveMode)
					: this.defaultPositionsFor(count)
			}
			this.selectedPositions = positions
		},
		toggleNumberPosition(idx) {
			if (!this.showNumberPositionSelect || this.numberPositionLocked) return
			const current = [...this.selectedPositions]
			const existing = current.indexOf(idx)
			if (existing !== -1) {
				if (isFlexiblePositionPlay(this.effectiveActiveMode) && current.length <= 1) {
					this.showTip(this.$t('bet.posSelectAtLeast', { n: 1 }))
					return
				}
				current.splice(existing, 1)
				this.selectedPositions = current
				this.quickPickList = []
				this.quickComboExpandedMap = {}
				this.combinationOpen = false
				this.positionWarningShake = false
				return
			}
			if (current.length >= this.numberPositionCount) {
				this.showTip(this.$t('bet.mobileStep.maxPositions', { count: this.numberPositionCount }))
				return
			}
			current.push(idx)
			this.selectedPositions = current.sort((a, b) => a - b)
			if (this.isNumberPositionReady) {
				this.positionWarningShake = false
				this.generateQuickPick()
			}
		},
		triggerPositionWarning() {
			clearTimeout(this._positionWarningTimer)
			this.positionWarningShake = false
			this.$nextTick(() => {
				this.positionWarningShake = true
				this._positionWarningTimer = setTimeout(() => {
					this.positionWarningShake = false
				}, 460)
			})
		},
		showNumberPositionRequiredTip() {
			this.showTip(this.$t('bet.mobileStep.selectPositions', { count: this.numberPositionCount }))
		},
		showTip(message, type = 'info', duration = 1600) {
			if (!message) return
			uni.showToast({
				title: message,
				icon: type === 'success' ? 'success' : 'none',
				duration
			})
		},
		toggleCombination() {
			if (this.pickMode === 'auto' && !this.isNumberPositionReady) {
				this.combinationOpen = false
				this.quickPickList = []
				this.quickComboExpandedMap = {}
				this.triggerPositionWarning()
				return
			}
			if (this.pickMode === 'auto' && !this.quickPickList.length) {
				this.generateQuickPick()
			}
			this.combinationOpen = !this.combinationOpen
		},
		selectMode(mode) {
			this.modeUserSelected = true
			this.postSubmitPrompt = false
			this.activeMode = mode
			const { minBet, maxBet, stepBet } = this.activeLimits
			this.setUnitAmount(minBet, minBet, maxBet, stepBet)
			if (!this.mpEnabled) this.setMpAmount(0)
			else this.setMpAmount(Math.min(this.mpAmount, this.unitAmount))
			this.normalizeNumberPositions()
			this.syncPacksQuantities()
			this.generateQuickPick()
			this.generateAdvancedRecommendation()
			this.closeModeSheet()
		},
		openModeSheet() {
			const active = this.activeMode
			if (active && active.level) {
				this.modeLevel = active.level === 'advanced' ? 'advanced' : 'basic'
			}
			clearTimeout(this._modeSheetCloseTimer)
			this.modeSheetClosing = false
			this.modeSheetVisible = true
			this.scrollModeIntoFocus(active, 100)
		},
		closeModeSheet(afterClose) {
			if (!this.modeSheetVisible) {
				if (typeof afterClose === 'function') afterClose()
				return
			}
			if (this.modeSheetClosing) return
			this.modeSheetClosing = true
			clearTimeout(this._modeSheetCloseTimer)
			this._modeSheetCloseTimer = setTimeout(() => {
				this.modeSheetVisible = false
				this.modeSheetClosing = false
				if (typeof afterClose === 'function') afterClose()
			}, 240)
		},
		closeMpInfo() {
			if (!this.mpInfoVisible || this.mpInfoClosing) return
			this.mpInfoClosing = true
			clearTimeout(this._mpInfoCloseTimer)
			this._mpInfoCloseTimer = setTimeout(() => {
				this.mpInfoVisible = false
				this.mpInfoClosing = false
			}, 240)
		},
		closePositionHelp() {
			if (!this.positionHelpVisible || this.positionHelpClosing) return
			this.positionHelpClosing = true
			clearTimeout(this._positionHelpCloseTimer)
			this._positionHelpCloseTimer = setTimeout(() => {
				this.positionHelpVisible = false
				this.positionHelpClosing = false
			}, 240)
		},
		closePageInfo() {
			if (!this.showPageInfo || this.pageInfoClosing) return
			this.pageInfoClosing = true
			clearTimeout(this._pageInfoCloseTimer)
			this._pageInfoCloseTimer = setTimeout(() => {
				this.showPageInfo = false
				this.pageInfoClosing = false
			}, 240)
		},
		switchModeLevel(level) {
			const nextLevel = level === 'advanced' ? 'advanced' : 'basic'
			if (nextLevel === this.modeLevel) return
			const previousLevel = this.modeLevel
			this.modeListTransitionClass = nextLevel === 'advanced' ? 'slide-from-right' : 'slide-from-left'
			this.modeLevel = nextLevel
			const active = this.activeMode
			const activeLevel = active && active.level === 'advanced' ? 'advanced' : 'basic'
			this._modeFocusRequestId = Number(this._modeFocusRequestId || 0) + 1
			const focusRequestId = this._modeFocusRequestId
			clearTimeout(this._modeLevelScrollTimer)
			this._modeLevelScrollTimer = setTimeout(() => {
				if (this.modeLevel !== nextLevel || !this.modeSheetVisible) return
				if (active && activeLevel === nextLevel) {
					this.scrollModeIntoFocus(active, 0, 0, focusRequestId)
				} else {
					this.setModeScrollTop(0)
				}
			}, 300)
			clearTimeout(this._modeListTransitionTimer)
			this._modeListTransitionTimer = setTimeout(() => {
				if (this.modeLevel === nextLevel && previousLevel !== nextLevel) {
					this.modeListTransitionClass = ''
				}
			}, 360)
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
		scrollModeIntoFocus(mode, delay = 80, attempt = 0, requestId = 0) {
			if (!requestId) {
				this._modeFocusRequestId = Number(this._modeFocusRequestId || 0) + 1
				requestId = this._modeFocusRequestId
			}
			if (!mode) {
				this.setModeScrollTop(0)
				return
			}
			clearTimeout(this._modeFocusTimer)
			this._modeFocusTimer = setTimeout(() => {
				if (requestId !== this._modeFocusRequestId || !this.modeSheetVisible) return
				this.$nextTick(() => {
					const query = uni.createSelectorQuery().in(this)
					query.select('.mode-list').boundingClientRect()
					query.select(`#${this.getModeOptionId(mode)}`).boundingClientRect()
					query.select('.mode-list-content').boundingClientRect()
					query.select('.mode-list').scrollOffset()
					query.exec((result) => {
						if (requestId !== this._modeFocusRequestId || !this.modeSheetVisible) return
						const listRect = result && result[0]
						const targetRect = result && result[1]
						const contentRect = result && result[2]
						const scrollOffset = result && result[3]
						const layoutReady = listRect && targetRect && contentRect &&
							Number(listRect.height) > 0 && Number(targetRect.height) > 0 && Number(contentRect.height) > 0
						if (!layoutReady) {
							if (attempt < 4) this.scrollModeIntoFocus(mode, 70, attempt + 1, requestId)
							return
						}
						const currentTop = Number(scrollOffset && scrollOffset.scrollTop)
						const baseTop = Number.isFinite(currentTop) ? currentTop : this.modeListCurrentScrollTop
						const targetCenter = targetRect.top - listRect.top + targetRect.height / 2
						const centeredTop = baseTop + targetCenter - listRect.height * 0.45
						const maxScrollTop = Math.max(0, Number(contentRect && contentRect.height || 0) - listRect.height)
						this.setModeScrollTop(Math.min(centeredTop, maxScrollTop))
					})
				})
			}, delay)
		},
		getModeOptionId(mode) {
			const key = String((mode && mode.key) || 'unknown')
				.replace(/[^a-zA-Z0-9_-]/g, '-')
			return `mode-option-${key}`
		},
		generateAdvancedRecommendation() {
			if (!this.isAdvancedMode || !this.activeMode) return
			const displayMode = this.activeMode
			const aggregateChildren = displayMode.isAggregate && Array.isArray(displayMode.childrenModes)
				? displayMode.childrenModes.filter(Boolean)
				: []
			const mode = aggregateChildren.length
				? aggregateChildren[Math.floor(Math.random() * aggregateChildren.length)]
				: displayMode
			const configCode = String(mode.configKey || mode.key || '').toUpperCase()
			const betItems = Array.isArray(mode.betItems) ? mode.betItems.filter(Boolean) : []
			let betItem = betItems.length ? betItems[Math.floor(Math.random() * betItems.length)] : null
			const childEntries = betItem && betItem.children && typeof betItem.children === 'object'
				? Object.keys(betItem.children).map(key => ({ key, value: betItem.children[key] })).filter(entry => entry.value)
				: []
			const childEntry = childEntries.length ? childEntries[Math.floor(Math.random() * childEntries.length)] : null
			let valueKey = childEntry
				? String((childEntry.value && (childEntry.value.value || childEntry.value.configKey)) || childEntry.key)
				: String((betItem && betItem.configKey) || mode.key || mode.configKey || '')
			if (configCode === 'DRAGON_TIGER') {
				const dtOptions = this.getDragonTigerRecommendationOptions(mode)
				if (dtOptions.length) {
					const dtOption = dtOptions[Math.floor(Math.random() * dtOptions.length)]
					betItem = dtOption.betItem
					valueKey = dtOption.valueKey
				}
			}
			const numericMatch = valueKey.match(/(?:^|_)(\d+)$/)
			const numericValue = numericMatch ? Number(numericMatch[1]) : null
			const count = this.getAdvancedRecommendationCount(betItem, mode)
			let positions = this.pickAdvancedPositions(count)
			const exampleDigits = Array.from({ length: 5 }, () => Math.floor(Math.random() * 10))
			let equationValues = []
			let valueLabel = this.getAdvancedRecommendationValueLabel(valueKey, mode)
			let description = mode.desc || ''
			let dragonPositions = []
			let tigerPositions = []
			let straightPositions = []
			let danRows = []
			let danPermutations = []
			let dtuoDigitCount = 0
			let dtuoDanDigits = []
			let dtuoTuoDigits = []
			let dtuoPermutations = []
			let unposN = 0
			let unposDigits = []
			let unposCombinations = []
			let unposMatchedDigits = []
			let compoundDigitCount = 0
			let compoundDigits = []
			let compoundPermutations = []
			let bsoeRawSum = 0
			let bsoeDigitalRoot = 0
			let dragonTotal = 0
			let tigerTotal = 0
			let outcome = ''
			const recommendationCode = String((betItem && betItem.configKey) || valueKey || '').toUpperCase()

			if (configCode === 'POSITION_DAN') {
				const maxPositions = Math.max(1, Math.min(5, betItems.length || 5))
				const positionCount = 1 + Math.floor(Math.random() * maxPositions)
				positions = this.pickAdvancedPositions(positionCount)
				const configuredDigitMax = Number(mode.maxSelectCount)
				const digitMax = Number.isFinite(configuredDigitMax) && configuredDigitMax > 0
					? Math.min(10, configuredDigitMax)
					: 5
				danRows = positions.map((position) => {
					const digitCount = 1 + Math.floor(Math.random() * digitMax)
					return {
						position,
						label: this.getPositionLabel(position),
						digits: this.shuffleDigits([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
							.slice(0, digitCount)
							.sort((a, b) => a - b)
					}
				})
				betItem = betItems.find(item => String(item.configKey || item.key || '').toUpperCase().endsWith(`_${positionCount}D`))
					|| betItems[positionCount - 1]
					|| betItems[0]
				valueKey = String((betItem && (betItem.configKey || betItem.key)) || 'POSITION_DAN')
				danRows.forEach((row) => {
					const winningDigits = Array.isArray(row.digits) ? row.digits : []
					if (!winningDigits.length) return
					exampleDigits[row.position] = winningDigits[Math.floor(Math.random() * winningDigits.length)]
				})
				danPermutations = this.buildPositionDanPermutations(danRows)
				valueLabel = `${positionCount}D ×${danPermutations.length}`
				description = this.$t('bet.positionDanRecommendationHint', { positions: maxPositions, digits: digitMax })
			} else if (configCode === 'NO_POSITION_DAN') {
				const tiers = betItems
					.map(item => {
						const match = String(item.configKey || item.key || '').toUpperCase().match(/^UNPOS_([1-5])D$/)
						return match ? { item, n: Number(match[1]) } : null
					})
					.filter(Boolean)
				if (tiers.length) {
					const tier = tiers[Math.floor(Math.random() * tiers.length)]
					betItem = tier.item
					unposN = tier.n
				} else {
					unposN = Math.max(1, Math.min(5, count || 1))
				}
				const configuredMax = Number(mode.maxSelectCount)
				const digitMax = Math.max(unposN, Math.min(10,
					Number.isFinite(configuredMax) && configuredMax > 0 ? configuredMax : 6))
				const digitCount = unposN + Math.floor(Math.random() * (digitMax - unposN + 1))
				unposDigits = this.shuffleDigits([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
					.slice(0, digitCount)
					.sort((a, b) => a - b)
				unposCombinations = this.buildUnpositionedCombinations(unposDigits, unposN)
				const maxMatchedCount = Math.min(5, unposDigits.length)
				const minMatchedCount = Math.min(maxMatchedCount, unposN)
				const multiWinMin = unposN < 5 && maxMatchedCount > unposN
					? unposN + 1
					: minMatchedCount
				const matchedCount = multiWinMin + Math.floor(Math.random() * Math.max(1, maxMatchedCount - multiWinMin + 1))
				unposMatchedDigits = this.shuffleDigits(unposDigits)
					.slice(0, matchedCount)
					.sort((a, b) => a - b)
				const nonSelectedDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
					.filter(digit => unposDigits.indexOf(digit) === -1)
				const winningDraw = [...unposMatchedDigits]
				while (winningDraw.length < 5) {
					if (nonSelectedDigits.length) {
						winningDraw.push(nonSelectedDigits.shift())
					} else {
						winningDraw.push(unposMatchedDigits[winningDraw.length % Math.max(1, unposMatchedDigits.length)] || 0)
					}
				}
				this.shuffleDigits(winningDraw).slice(0, 5).forEach((digit, index) => {
					exampleDigits[index] = digit
				})
				positions = [0, 1, 2, 3, 4]
				valueKey = String((betItem && (betItem.configKey || betItem.key)) || `UNPOS_${unposN}D`)
				valueLabel = `${unposN}D ×${unposCombinations.length}`
				description = this.$t(unposN === 1 ? 'bet.unposRecommendationHintOne' : 'bet.unposRecommendationHint', { tier: unposN })
			} else if (configCode === 'DAN_TUO') {
				dtuoDigitCount = Math.max(1, Math.min(5,
					Number(mode.digitCount) || this.getAdvancedRecommendationCount(null, mode) || 3))
				positions = dtuoDigitCount === 5
					? [0, 1, 2, 3, 4]
					: this.pickAdvancedPositions(dtuoDigitCount)
				const minDan = Math.max(1, Number(mode.minDanCount) || 1)
				const maxDan = Math.max(minDan, Math.min(dtuoDigitCount - 1, Number(mode.maxDanCount) || minDan))
				const danCount = minDan + Math.floor(Math.random() * Math.max(1, maxDan - minDan + 1))
				const digitPool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
				if (mode.danRepeatable !== false) {
					for (let index = 0; index < danCount; index += 1) {
						dtuoDanDigits.push(digitPool[Math.floor(Math.random() * digitPool.length)])
					}
				} else {
					dtuoDanDigits = this.shuffleDigits(digitPool).slice(0, danCount)
				}
				const blockedDanDigits = new Set(dtuoDanDigits)
				const availableTuoDigits = digitPool.filter(digit => !blockedDanDigits.has(digit))
				const needTuo = dtuoDigitCount - dtuoDanDigits.length
				const minTuo = Math.max(needTuo, Number(mode.minTuoCount) || 1)
				const maxTuo = Math.max(minTuo, Math.min(availableTuoDigits.length, Number(mode.maxTuoCount) || availableTuoDigits.length))
				const tuoCount = minTuo + Math.floor(Math.random() * Math.max(1, maxTuo - minTuo + 1))
				dtuoTuoDigits = this.shuffleDigits(availableTuoDigits).slice(0, tuoCount).sort((a, b) => a - b)
				dtuoPermutations = this.buildDanTuoPermutations(
					dtuoDanDigits,
					dtuoTuoDigits,
					dtuoDigitCount,
					positions
				)
				const winningPermutation = dtuoPermutations.length
					? dtuoPermutations[Math.floor(Math.random() * dtuoPermutations.length)]
					: []
				winningPermutation.forEach((digit, index) => {
					if (digit !== 'X') exampleDigits[index] = Number(digit)
				})
				valueKey = String(mode.key || mode.configKey || `DAN_TUO_${dtuoDigitCount}D`)
				valueLabel = this.$t('bet.dtuoRecommendationTitle', { count: dtuoDigitCount })
				description = this.$t('bet.dtuoRecommendationHint', {
						fixedNums: dtuoDanDigits.join(', '),
						dragNums: dtuoTuoDigits.join(', '),
						count: dtuoPermutations.length,
						digitCount: dtuoDigitCount
					})
			} else if (configCode === 'COMPOUND') {
				const compoundMatch = String(mode.key || mode.configKey || '').toUpperCase().match(/COMPOUND_([3-5])D/)
				compoundDigitCount = compoundMatch
					? Number(compoundMatch[1])
					: Math.max(3, Math.min(5, Number(mode.digitCount) || count || 3))
				positions = compoundDigitCount === 5
					? [0, 1, 2, 3, 4]
					: this.pickAdvancedPositions(compoundDigitCount)
				const minDigits = Math.max(1, Math.min(10, Number(mode.minSelectCount) || compoundDigitCount))
				const maxDigits = Math.max(minDigits, Math.min(10, Number(mode.maxSelectCount) || minDigits))
				const digitPoolSize = minDigits + Math.floor(Math.random() * (maxDigits - minDigits + 1))
				compoundDigits = this.shuffleDigits([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
					.slice(0, digitPoolSize)
					.sort((a, b) => a - b)
				compoundPermutations = this.buildCompoundCartesianPermutations(compoundDigits, positions)
				positions.forEach((position) => {
					exampleDigits[position] = compoundDigits[Math.floor(Math.random() * compoundDigits.length)]
				})
				valueKey = String(mode.key || `COMPOUND_${compoundDigitCount}D`)
				valueLabel = this.$t('bet.compoundRecommendationTitle', { count: compoundDigitCount })
				description = this.$t('bet.compoundRecommendationHint')
			} else if (configCode === 'POSITION_BSOE') {
				positions = this.pickAdvancedPositions(1)
				valueKey = recommendationCode
				const values = this.buildAdvancedBsoeDigits(1, valueKey, false)
				exampleDigits[positions[0]] = values[0]
				equationValues = values
				bsoeRawSum = values[0]
				bsoeDigitalRoot = values[0]
				valueLabel = this.getAdvancedRecommendationValueLabel(valueKey, mode)
				description = this.$t('bet.positionBsoeRecommendationHint', {

					value: values[0],
					result: valueLabel
				})
			} else if (configCode === 'SUM_BSOE') {
				positions = this.pickAdvancedPositions(count)
				const values = this.buildAdvancedBsoeDigits(positions.length, valueKey, true)
				positions.forEach((position, index) => { exampleDigits[position] = values[index] })
				equationValues = values
				bsoeRawSum = values.reduce((sum, value) => sum + Number(value || 0), 0)
				bsoeDigitalRoot = this.getDigitalRoot(bsoeRawSum)
				valueLabel = this.getAdvancedRecommendationValueLabel(valueKey, mode)
				description = this.$t('bet.sumBsoeRecommendationHint', {
					positions: positions.map(position => this.getPositionLabel(position)).join(' + ')
				})
			} else if (configCode === 'SUM' && numericValue != null) {
				equationValues = this.buildAdvancedSumDigits(numericValue, positions.length)
				positions.forEach((position, index) => { exampleDigits[position] = equationValues[index] })
				valueLabel = String(numericValue)
				description = this.$t('bet.mobileStep.sumWinHint', { value: valueLabel })
			} else if (configCode === 'SPAN' && numericValue != null) {
				const spanDigits = this.buildAdvancedSpanDigits(numericValue, positions.length)
				positions.forEach((position, index) => { exampleDigits[position] = spanDigits[index] })
				equationValues = [Math.max(...spanDigits), Math.min(...spanDigits)]
				valueLabel = String(numericValue)
				description = this.$t('bet.mobileStep.spanFormula', { value: valueLabel })
			} else if (configCode === 'DRAGON_TIGER') {
				const dtPositions = this.getDragonTigerRecommendationPositions(mode)
				dragonPositions = dtPositions.dragon
				tigerPositions = dtPositions.tiger
				positions = [...dragonPositions, ...tigerPositions].sort((a, b) => a - b)
				outcome = this.normalizeDragonTigerOutcome(valueKey)
				const dtExample = this.buildDragonTigerExample(dragonPositions, tigerPositions, outcome, exampleDigits)
				dragonTotal = dtExample.dragonTotal
				tigerTotal = dtExample.tigerTotal
				valueLabel = outcome === 'tie'
					? this.$t('bet.dt.valuesEqual')
					: (outcome === 'tiger' ? this.$t('bet.dt.tiger') : this.$t('bet.dt.dragon'))
				description = this.getDragonTigerRecommendationDescription(mode, dragonPositions, tigerPositions, outcome)
			} else if (/^PAIR_[2-5]D$/.test(recommendationCode)) {
				const pairCount = Number(recommendationCode.match(/^PAIR_([2-5])D$/)[1])
				positions = this.getTrailingPositions(pairCount)
				const pairDigits = this.buildAdvancedPairDigits(pairCount)
				positions.forEach((position, index) => { exampleDigits[position] = pairDigits[index] })
				valueLabel = this.getAdvancedRecommendationValueLabel(recommendationCode, mode)
				description = this.getTranslatedText(`bet.betItemHint.${recommendationCode}`) || description
			} else if (/^TWO_PAIR_[45]D$/.test(recommendationCode)) {
				const pairCount = Number(recommendationCode.match(/^TWO_PAIR_([45])D$/)[1])
				positions = this.getTrailingPositions(pairCount)
				const pairDigits = this.buildAdvancedTwoPairDigits(pairCount)
				positions.forEach((position, index) => { exampleDigits[position] = pairDigits[index] })
				valueLabel = this.getAdvancedRecommendationValueLabel(recommendationCode, mode)
				description = this.getTranslatedText(`bet.betItemHint.${recommendationCode}`) || description
			} else if (/^(BAO_ZI_[3-5]D|SAN_TIAO_[45]D|SAN_TIAO_PAIR_5D|SI_TIAO_5D)$/.test(recommendationCode)) {
				const repeatCount = Number(recommendationCode.match(/_([3-5])D$/)[1])
				positions = this.getTrailingPositions(repeatCount)
				const repeatDigits = this.buildAdvancedRepeatedDigits(recommendationCode)
				positions.forEach((position, index) => { exampleDigits[position] = repeatDigits[index] })
				valueLabel = this.getAdvancedRecommendationValueLabel(recommendationCode, mode)
				description = this.getTranslatedText(`bet.betItemHint.${recommendationCode}`) || description
			} else if (/^STRAIGHT_[3-5]D$/.test(recommendationCode)) {
				const straightCount = Number(recommendationCode.match(/^STRAIGHT_([3-5])D$/)[1])
				const straightExample = this.buildAdvancedStraightExample(straightCount)
				positions = [0, 1, 2, 3, 4]
				straightPositions = straightExample.positions
				straightExample.digits.forEach((digit, index) => { exampleDigits[index] = digit })
				valueLabel = this.getAdvancedRecommendationValueLabel(recommendationCode, mode)
				description = this.getTranslatedText(`bet.betItemHint.${recommendationCode}`) || description
			}

			this.advancedRecommendation = {
				summary: this.$t('bet.mobileStep.recommendationSummary', { count: positions.length, mode: mode.label }),
				valueLabel: valueLabel || mode.label,
				description,
				positions,
				straightPositions,
				danRows,
				danPermutations,
				dtuoDigitCount,
				dtuoDanDigits,
				dtuoTuoDigits,
				dtuoPermutations,
				unposN,
				unposDigits,
				unposCombinations,
				unposMatchedDigits,
				compoundDigitCount,
				compoundDigits,
				compoundPermutations,
				bsoeRawSum,
				bsoeDigitalRoot,
				exampleDigits,
				equationValues,
				dragonPositions,
				tigerPositions,
				dragonTotal,
				tigerTotal,
				outcome,
				betItemKey: String((betItem && betItem.configKey) || ''),
				valueKey,
				childModeKey: String(mode.key || ''),
				childConfigKey: String(mode.configKey || ''),
				childModeLabel: mode.label || ''
			}
			if (configCode === 'POSITION_DAN' || configCode === 'NO_POSITION_DAN' || configCode === 'DAN_TUO' || configCode === 'COMPOUND') {
				this.combinationOpen = false
			}
			if (displayMode.isAggregate) {
				const { minBet, maxBet, stepBet } = this.activeLimits
				this.setUnitAmount(this.unitAmount, minBet, maxBet, stepBet)
				if (!this.mpEnabled) this.setMpAmount(0)
				else this.setMpAmount(Math.min(this.mpAmount, this.unitAmount))
				this.normalizeNumberPositions()
				this.generateQuickPick()
			}
		},
		getDragonTigerRecommendationPositions(mode) {
			const modeKey = String(mode && mode.key || '').toUpperCase()
			if (modeKey === 'HEAD_TAIL') return { dragon: [0], tiger: [4] }
			if (modeKey === 'FRONT2_BACK2') return { dragon: [0, 1], tiger: [3, 4] }
			const randomPositions = this.shuffleDigits([0, 1, 2, 3, 4]).slice(0, 2).sort((a, b) => a - b)
			return { dragon: [randomPositions[0]], tiger: [randomPositions[1]] }
		},
		getDragonTigerRecommendationOptions(mode) {
			const options = []
			const addOption = (betItem, valueKey) => {
				const key = String(valueKey || '').toUpperCase()
				const recognized = key.indexOf('DRAGON') !== -1 || key.indexOf('TIGER') !== -1 ||
					key.indexOf('TIE') !== -1 || key.indexOf('DRAW') !== -1 || key.indexOf('EMPATE') !== -1
				if (!recognized) return
				options.push({ betItem, valueKey: String(valueKey) })
			}
			const betItems = Array.isArray(mode && mode.betItems) ? mode.betItems.filter(Boolean) : []
			betItems.forEach((item) => {
				addOption(item, item.configKey || item.key)
				if (item.children && typeof item.children === 'object') {
					Object.keys(item.children).forEach((childKey) => {
						const child = item.children[childKey] || {}
						addOption(item, child.value || child.configKey || child.key || childKey)
					})
				}
			})
			const unique = []
			const seen = new Set()
			options.forEach((option) => {
				const outcome = this.normalizeDragonTigerOutcome(option.valueKey)
				if (seen.has(outcome)) return
				seen.add(outcome)
				unique.push(option)
			})
			return unique
		},
		normalizeDragonTigerOutcome(valueKey) {
			const key = String(valueKey || '').toUpperCase()
			if (key.indexOf('TIGER') !== -1 || key.indexOf('TIGRE') !== -1) return 'tiger'
			if (key.indexOf('TIE') !== -1 || key.indexOf('DRAW') !== -1 || key.indexOf('EMPATE') !== -1) return 'tie'
			return 'dragon'
		},
		buildDragonTigerExample(dragonPositions, tigerPositions, outcome, sourceDigits) {
			const digits = Array.isArray(sourceDigits) ? sourceDigits : Array.from({ length: 5 }, () => 0)
			let dragonValues = []
			let tigerValues = []
			if (outcome === 'tie') {
				dragonValues = dragonPositions.map(() => 2 + Math.floor(Math.random() * 6))
				tigerValues = [...dragonValues]
			} else if (outcome === 'tiger') {
				dragonValues = dragonPositions.map(() => Math.floor(Math.random() * 3))
				tigerValues = tigerPositions.map(() => 7 + Math.floor(Math.random() * 3))
			} else {
				dragonValues = dragonPositions.map(() => 7 + Math.floor(Math.random() * 3))
				tigerValues = tigerPositions.map(() => Math.floor(Math.random() * 3))
			}
			dragonPositions.forEach((position, index) => { digits[position] = dragonValues[index] })
			tigerPositions.forEach((position, index) => { digits[position] = tigerValues[index] })
			return {
				dragonTotal: Number(dragonValues.join('')),
				tigerTotal: Number(tigerValues.join(''))
			}
		},
		getDragonTigerRecommendationDescription(mode, dragonPositions, tigerPositions, outcome) {
			const dragonLabel = dragonPositions.map(index => this.getPositionLabel(index)).join('-')
			const tigerLabel = tigerPositions.map(index => this.getPositionLabel(index)).join('-')
			const outcomeKey = outcome === 'tie'
				? 'dragonTigerEqual'
				: (outcome === 'tiger' ? 'dragonTigerTiger' : 'dragonTigerDragon')
			return this.$t('bet.mobileStep.dragonTigerCompare', {
				dragon: dragonLabel,
				tiger: tigerLabel,
				outcome: this.$t(`bet.mobileStep.${outcomeKey}`)
			})
		},
		getAdvancedDragonTigerSide(index) {
			if (!this.isDragonTigerRecommendation) return ''
			if ((this.advancedRecommendation.dragonPositions || []).indexOf(index) !== -1) return 'is-dragon'
			if ((this.advancedRecommendation.tigerPositions || []).indexOf(index) !== -1) return 'is-tiger'
			return ''
		},
		getAdvancedPairColor(index) {
			if (!this.isPairRecommendation) return ''
			const groupIndex = this.advancedPairGroups.findIndex(group => group.indexOf(index) !== -1)
			if (groupIndex === 0) return 'is-pair-a'
			if (groupIndex === 1) return 'is-pair-b'
			return ''
		},
		getAdvancedRepeatedColor(index) {
			if (!this.isRepeatedPatternRecommendation) return ''
			const groupIndex = this.advancedRepeatedGroups.findIndex(group => group.indexOf(index) !== -1)
			if (groupIndex === 0) return 'is-repeat-a'
			if (groupIndex === 1) return 'is-repeat-b'
			return ''
		},
		getAdvancedStraightColor(index) {
			if (!this.isStraightRecommendation) return ''
			return this.advancedStraightMatchPositions.indexOf(index) !== -1 ? 'is-straight' : ''
		},
		isAdvancedExamplePositionActive(index) {
			if (this.isStraightRecommendation) return this.advancedStraightMatchPositions.indexOf(index) !== -1
			return this.advancedRecommendationPositions.indexOf(index) !== -1
		},
		isDanTuoExampleDan(index) {
			if (!this.isDanTuoRecommendation || !this.isAdvancedExamplePositionActive(index)) return false
			const digit = Number(this.advancedRecommendation.exampleDigits[index])
			return Number.isFinite(digit) && this.danTuoRecommendationDanDigits.indexOf(digit) !== -1
		},
		changeAdvancedRecommendation() {
			if (this.advancedRecommendationChanging) return
			this.advancedRecommendationChanging = true
			this.generateAdvancedRecommendation()
			clearTimeout(this._advancedRecommendationTimer)
			this._advancedRecommendationTimer = setTimeout(() => {
				this.advancedRecommendationChanging = false
			}, 360)
		},
		clearAdvancedRecommendation() {
			clearTimeout(this._advancedRecommendationTimer)
			this.advancedRecommendationChanging = false
			this.advancedRecommendation = {
				summary: '',
				valueLabel: '',
				description: '',
				positions: [],
				straightPositions: [],
				danRows: [],
				danPermutations: [],
				dtuoDigitCount: 0,
				dtuoDanDigits: [],
				dtuoTuoDigits: [],
				dtuoPermutations: [],
				unposN: 0,
				unposDigits: [],
				unposCombinations: [],
				unposMatchedDigits: [],
				compoundDigitCount: 0,
				compoundDigits: [],
				compoundPermutations: [],
				bsoeRawSum: 0,
				bsoeDigitalRoot: 0,
				exampleDigits: [],
				equationValues: [],
				dragonPositions: [],
				tigerPositions: [],
				dragonTotal: 0,
				tigerTotal: 0,
				outcome: '',
				betItemKey: '',
				valueKey: '',
				childModeKey: '',
				childConfigKey: '',
				childModeLabel: ''
			}
		},
		getAdvancedRecommendationCount(betItem, mode) {
			const itemKey = String((betItem && betItem.configKey) || '')
			const modeKey = String((mode && (mode.key || mode.configKey)) || '')
			const digitMatch = `${itemKey} ${modeKey}`.match(/([1-5])D/i)
			if (digitMatch) return Number(digitMatch[1])
			const configured = Number(mode && mode.count)
			if (Number.isFinite(configured) && configured > 1) return Math.min(5, configured)
			const configCode = String((mode && mode.configKey) || '').toUpperCase()
			if (configCode === 'SUM' || configCode === 'SPAN') return 2
			if (configCode === 'DRAGON_TIGER') return 2
			return 3
		},
		getDigitalRoot(value) {
			const number = Math.abs(Math.trunc(Number(value) || 0))
			return number === 0 ? 0 : 1 + ((number - 1) % 9)
		},
		matchesBsoeResult(valueKey, sizeValue, parityValue) {
			const key = String(valueKey || '').toUpperCase()
			const bigMatch = Number(sizeValue) >= 5
			const evenMatch = Math.abs(Number(parityValue) || 0) % 2 === 0
			if (key.indexOf('BIG') !== -1 && !bigMatch) return false
			if (key.indexOf('SMALL') !== -1 && bigMatch) return false
			if (key.indexOf('EVEN') !== -1 && !evenMatch) return false
			if (key.indexOf('ODD') !== -1 && evenMatch) return false
			return /^(BIG|SMALL|ODD|EVEN|BIG_ODD|BIG_EVEN|SMALL_ODD|SMALL_EVEN)$/.test(key)
		},
		buildAdvancedBsoeDigits(count, valueKey, useSumRules) {
			const total = Math.max(1, Math.min(5, Number(count) || 1))
			if (!useSumRules) {
				const candidates = Array.from({ length: 10 }, (_, digit) => digit)
					.filter(digit => this.matchesBsoeResult(valueKey, digit, digit))
				const digit = candidates[Math.floor(Math.random() * candidates.length)]
				return [Number.isFinite(digit) ? digit : 0]
			}

			const sums = Array.from({ length: total * 9 + 1 }, (_, sum) => sum)
				.filter(sum => this.matchesBsoeResult(valueKey, this.getDigitalRoot(sum), sum))
			const target = sums[Math.floor(Math.random() * sums.length)]
			let remaining = Number.isFinite(target) ? target : 0
			const values = []
			for (let index = 0; index < total; index += 1) {
				const slotsLeft = total - index - 1
				const min = Math.max(0, remaining - slotsLeft * 9)
				const max = Math.min(9, remaining)
				const digit = index === total - 1
					? remaining
					: min + Math.floor(Math.random() * (max - min + 1))
				values.push(digit)
				remaining -= digit
			}
			return this.shuffleDigits(values)
		},
		pickAdvancedPositions(count) {
			const total = Math.max(1, Math.min(5, Number(count) || 1))
			return this.shuffleDigits([0, 1, 2, 3, 4]).slice(0, total).sort((a, b) => a - b)
		},
		buildPositionDanPermutations(rows) {
			const normalizedRows = (rows || [])
				.map(row => ({
					position: Number(row.position),
					digits: [...(row.digits || [])].map(Number).filter(Number.isFinite).sort((a, b) => a - b)
				}))
				.filter(row => row.position >= 0 && row.position < 5 && row.digits.length)
				.sort((a, b) => a.position - b.position)
			if (!normalizedRows.length) return []
			const result = []
			const current = ['X', 'X', 'X', 'X', 'X']
			const append = (rowIndex) => {
				if (rowIndex >= normalizedRows.length) {
					result.push([...current])
					return
				}
				const row = normalizedRows[rowIndex]
				row.digits.forEach((digit) => {
					current[row.position] = digit
					append(rowIndex + 1)
					current[row.position] = 'X'
				})
			}
			append(0)
			return result
		},
		buildCompoundCartesianPermutations(digits, positions) {
			const source = [...new Set((digits || []).map(Number).filter(Number.isFinite))].sort((a, b) => a - b)
			const activePositions = [...new Set((positions || []).map(Number).filter(position => position >= 0 && position < 5))]
				.sort((a, b) => a - b)
			if (!source.length || !activePositions.length) return []
			const result = []
			const current = ['X', 'X', 'X', 'X', 'X']
			const append = (positionIndex) => {
				if (positionIndex >= activePositions.length) {
					result.push([...current])
					return
				}
				const position = activePositions[positionIndex]
				source.forEach((digit) => {
					current[position] = digit
					append(positionIndex + 1)
				})
				current[position] = 'X'
			}
			append(0)
			return result
		},
		buildUnpositionedCombinations(digits, size) {
			const source = [...new Set((digits || []).map(Number).filter(Number.isFinite))].sort((a, b) => a - b)
			const count = Math.max(1, Math.min(source.length, Number(size) || 1))
			if (source.length < count) return []
			const result = []
			const current = []
			const append = (start) => {
				if (current.length === count) {
					result.push([...current])
					return
				}
				for (let index = start; index <= source.length - (count - current.length); index += 1) {
					current.push(source[index])
					append(index + 1)
					current.pop()
				}
			}
			append(0)
			return result
		},
		buildDanTuoPermutations(danDigits, tuoDigits, digitCount, positions) {
			const dan = (danDigits || []).map(Number).filter(Number.isFinite)
			const tuo = [...new Set((tuoDigits || []).map(Number).filter(Number.isFinite))]
			const targetCount = Math.max(1, Math.min(5, Number(digitCount) || 1))
			const need = targetCount - dan.length
			if (!dan.length || need < 1 || tuo.length < need) return []
			const activePositions = [...(positions || [])].map(Number).filter(Number.isFinite).sort((a, b) => a - b)
			if (activePositions.length !== targetCount) return []
			const result = []
			this.buildUnpositionedCombinations(tuo, need).forEach((combination) => {
				this._generatePermutations([...dan, ...combination]).forEach((permutation) => {
					const display = ['X', 'X', 'X', 'X', 'X']
					activePositions.forEach((position, index) => { display[position] = permutation[index] })
					result.push(display)
				})
			})
			return result
		},
		formatUnposCombination(combination) {
			return (combination || []).map(value => String(value)).join(' · ')
		},
		getTrailingPositions(count) {
			const total = Math.max(1, Math.min(5, Number(count) || 1))
			return Array.from({ length: total }, (_, index) => 5 - total + index)
		},
		buildAdvancedPairDigits(count) {
			const total = Math.max(2, Math.min(5, Number(count) || 2))
			const pairDigit = Math.floor(Math.random() * 10)
			const singleDigits = this.shuffleDigits(
				Array.from({ length: 10 }, (_, digit) => digit).filter(digit => digit !== pairDigit)
			).slice(0, total - 2)
			return this.shuffleDigits([pairDigit, pairDigit, ...singleDigits])
		},
		buildAdvancedTwoPairDigits(count) {
			const total = Math.max(4, Math.min(5, Number(count) || 4))
			const digits = this.shuffleDigits(Array.from({ length: 10 }, (_, digit) => digit))
			const result = [digits[0], digits[0], digits[1], digits[1]]
			if (total === 5) result.push(digits[2])
			return this.shuffleDigits(result)
		},
		buildAdvancedRepeatedDigits(configCode) {
			const code = String(configCode || '').toUpperCase()
			const digits = this.shuffleDigits(Array.from({ length: 10 }, (_, digit) => digit))
			if (/^BAO_ZI_[3-5]D$/.test(code)) {
				const count = Number(code.match(/^BAO_ZI_([3-5])D$/)[1])
				return Array.from({ length: count }, () => digits[0])
			}
			if (code === 'SAN_TIAO_PAIR_5D') {
				return this.shuffleDigits([digits[0], digits[0], digits[0], digits[1], digits[1]])
			}
			if (code === 'SI_TIAO_5D') {
				return this.shuffleDigits([digits[0], digits[0], digits[0], digits[0], digits[1]])
			}
			const count = code === 'SAN_TIAO_4D' ? 4 : 5
			const result = [digits[0], digits[0], digits[0]]
			for (let index = 1; result.length < count; index++) result.push(digits[index])
			return this.shuffleDigits(result)
		},
		getLongestConsecutiveRun(digits) {
			const values = [...new Set((digits || [])
				.map(value => Number(value))
				.filter(value => Number.isInteger(value) && value >= 0 && value <= 9))]
				.sort((a, b) => a - b)
			let longest = []
			let current = []
			values.forEach((value) => {
				if (!current.length || value === current[current.length - 1] + 1) {
					current.push(value)
				} else {
					if (current.length > longest.length) longest = [...current]
					current = [value]
				}
			})
			if (current.length > longest.length) longest = [...current]
			return longest
		},
		buildAdvancedStraightExample(count) {
			const total = Math.max(3, Math.min(5, Number(count) || 3))
			const start = Math.floor(Math.random() * (11 - total))
			const sequence = Array.from({ length: total }, (_, index) => start + index)
			const fillers = Array.from({ length: 5 - total }, () => sequence[Math.floor(Math.random() * sequence.length)])
			const digits = this.shuffleDigits([...sequence, ...fillers])
			const longestRun = this.getLongestConsecutiveRun(digits)
			const positions = longestRun.map(value => digits.indexOf(value))
			return { digits, positions }
		},
		getAdvancedRecommendationValueLabel(valueKey, mode) {
			const raw = String(valueKey || '')
			const numericMatch = raw.match(/(?:^|_)(\d+)$/)
			if (numericMatch) return numericMatch[1]
			return this.getTranslatedText(`bet.betItem.${raw.toUpperCase()}`) || (mode && mode.label) || raw.replace(/_/g, ' ')
		},
		buildAdvancedSumDigits(target, count) {
			let remaining = Math.max(0, Number(target) || 0)
			const total = Math.max(1, Number(count) || 1)
			const values = []
			for (let index = 0; index < total; index++) {
				const slotsLeft = total - index - 1
				const min = Math.max(0, remaining - slotsLeft * 9)
				const max = Math.min(9, remaining)
				const value = index === total - 1 ? remaining : min + Math.floor(Math.random() * (max - min + 1))
				values.push(value)
				remaining -= value
			}
			return this.shuffleDigits(values)
		},
		buildAdvancedSpanDigits(target, count) {
			const span = Math.max(0, Math.min(9, Number(target) || 0))
			const total = Math.max(2, Number(count) || 2)
			const low = Math.floor(Math.random() * (10 - span))
			const high = low + span
			const values = [low, high]
			while (values.length < total) {
				values.push(low + Math.floor(Math.random() * (span + 1)))
			}
			return this.shuffleDigits(values)
		},
		setPickMode(mode) {
			this.pickMode = mode
			if (mode === 'manual') {
				this.openManualBetStep()
				return
			}
			if (mode === 'auto' && this.quickPickList.length !== this.betCount) {
				this.generateQuickPick()
			}
		},
		openManualBetStep() {
			if (this.manualPickerOpening) return
			this.manualPickerOpening = true
			// 切换器中手动在左侧，切换动画从左滑入
			startDualPageSlide('back')
			// 切手动一律 redirectTo 替换当前页：页面栈不增长，全站不使用返回上一页
			const sessions = (this.selectedKeys || []).map(key => String(key)).join(',')
			redirectToWithProgress({
				url: '/tris' + (sessions ? '?sessions=' + sessions : ''),
				complete: () => {
					this.manualPickerOpening = false
				}
			})
		},
		mergeManualBets(payload) {
			const bets = Array.isArray(payload)
				? payload
				: (payload && Array.isArray(payload.bets) ? payload.bets : null)
			if (!bets) return
			// 手动注单以 Step2 最新结果为准：先移除旧的手动注单再合并，机选注单不受影响；
			// 空集表示 Step2 已清空，仅移除旧手动注单
			this.betSlip = this.betSlip.filter(item => !(item && item.manualSource))
			if (!bets.length) return
			const sessionTime = this.activeSession ? this.activeSession.time : ''
			const addedSlipIds = []
			bets.forEach((source, index) => {
				if (!source || typeof source !== 'object') return
				const id = `manual_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 8)}`
				this.betSlip.push({
					...source,
					_id: id,
					id,
					session: sessionTime,
					manualSource: true
				})
				addedSlipIds.push(id)
			})
			this.markRecentSlipItems(addedSlipIds)
			this.pickMode = 'manual'
			this.$nextTick(() => this.scrollToBetSlip())
		},
		changeBetCount(delta) {
			this.setBetCount(Number(this.betCount || 1) + delta)
		},
		setBetCount(value, regenerate = true) {
			let next = parseInt(String(value == null ? '' : value).replace(/\D/g, ''), 10)
			if (!Number.isFinite(next) || next < 1) next = 1
			next = Math.max(1, Math.min(100, next))
			this.betCount = next
			this.betCountStr = String(next)
			if (regenerate && this.pickMode === 'auto') this.generateQuickPick()
		},
		onBetCountInput(e) {
			const original = String(this.getInputValue(e, this.betCountStr) || '')
			const raw = original.replace(/\D/g, '')
			if (!raw) {
				this.betCountStr = ''
				if (original) this.betCountInputKey += 1
				return ''
			}
			const next = Math.min(100, parseInt(raw, 10) || 1)
			this.betCountStr = String(next)
			if (original !== this.betCountStr) {
				this.betCountInputKey += 1
			}
			return this.betCountStr
		},
		onBetCountChange(e) {
			const value = this.getInputValue(e, this.betCountStr)
			this.setBetCount(value)
			this.betCountInputKey += 1
		},
		onBetCountBlur() {
			this.setBetCount(this.betCountStr)
			this.betCountInputKey += 1
		},
		generateQuickPick() {
			if (!this.isNumberPositionReady) {
				this.quickPickList = []
				this.quickComboExpandedMap = {}
				return
			}
			const count = Math.max(1, Math.min(100, Number(this.betCount || 1)))
			this.betCount = count
			this.betCountStr = String(count)
			const list = []
			for (let i = 0; i < count; i++) {
				list.push(this.generateQuickPickCombo())
			}
			this.quickPickList = list
			this.quickComboExpandedMap = {}
		},
		refreshQuickPickItem(index) {
			const list = [...this.quickPickList]
			list[index] = this.generateQuickPickCombo()
			this.quickPickList = list
			if (this.quickComboExpandedMap[index]) {
				this.$delete(this.quickComboExpandedMap, index)
			}
		},
		canExpandQuickCombo(combo) {
			const type = this.getPermutationModeType(this.activeMode)
			if (type === 'PACK') return this.getQuickComboPacksRows().length > 0
			if (type === 'LOCK' || type === 'GRAN') return this.getQuickComboPermutationRows(combo).length > 0
			return false
		},
		toggleQuickComboDetail(index, combo) {
			if (!this.canExpandQuickCombo(combo)) return
			this.$set(this.quickComboExpandedMap, index, !this.quickComboExpandedMap[index])
		},
		getQuickComboPacksRows() {
			if (this.getPermutationModeType(this.activeMode) !== 'PACK') return []
			return this.getPacksBreakdown({
				packsQuantities: this.getPacksQuantitySnapshot()
			})
		},
		getQuickComboPermutationRows(combo) {
			const type = this.getPermutationModeType(this.activeMode)
			if (type !== 'LOCK' && type !== 'GRAN') return []
			const perms = this.getQuickComboPositionedPermutations(combo)
			const rows = []
			for (let i = 0; i < perms.length; i += 5) {
				rows.push(perms.slice(i, i + 5))
			}
			return rows
		},
		getQuickComboPositionedPermutations(combo) {
			if (!this.isNumberPositionReady) return []
			const nums = this.getQuickPickSubmitNumbers(combo)
			const positions = this.activeNumberPositions
			if (!nums.length || !positions.length) return []
			if (!isFlexiblePositionPlay(this.effectiveActiveMode) && positions.length !== this.numberPositionCount) return []
			return this._generatePermutations(nums)
				.map(permutation => this.renderQuickPickCombo(permutation, positions))
		},
		generateQuickPickCombo() {
			const positions = this.activeNumberPositions
			const pattern = this.quickPickPatternForMode()
			const mode = this.effectiveActiveMode || this.activeMode
			let digits = []
			if (pattern) {
				const used = []
				pattern.forEach((repeat) => {
					const digit = this.randomUniqueDigits(1, used)[0]
					used.push(digit)
					for (let i = 0; i < repeat; i++) digits.push(digit)
				})
				digits = this.shuffleDigits(digits)
			} else {
				const count = Number(mode && mode.count) || 1
				const positionCount = positions.length || count
				for (let i = 0; i < positionCount; i++) {
					digits.push(Math.floor(Math.random() * 10))
				}
			}
			return this.renderQuickPickCombo(digits, positions)
		},
		renderQuickPickCombo(digits, positions) {
			const combo = ['x', 'x', 'x', 'x', 'x']
			const usablePositions = positions && positions.length ? positions : this.defaultPositionsFor(digits.length)
			usablePositions.forEach((pos, index) => {
				if (pos >= 0 && pos < combo.length && index < digits.length) {
					combo[pos] = digits[index]
				}
			})
			return combo
		},
		quickPickPatternForMode() {
			const mode = this.effectiveActiveMode || this.activeMode
			const key = String((mode && (mode.configKey || mode.key)) || '').toUpperCase()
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
		changeUnitAmount(delta) {
			if (delta < 0 && !this.canDecreaseUnitAmount) return
			if (delta > 0 && !this.canIncreaseUnitAmount) return
			const { minBet: min, maxBet: max, stepBet: step } = this.activeLimits
			this.setUnitAmount(this.unitAmount + delta * step, min, max, step)
		},
		changeMpAmount(delta) {
			if (!this.mpEnabled) return
			if (delta < 0 && !this.canDecreaseMpAmount) return
			if (delta > 0 && !this.canIncreaseMpAmount) return
			const { min, max, step } = this.mpAmountConfig
			if (delta > 0 && this.mpAmount === 0) {
				this.setMpAmount(Math.max(min || step, step), min, max, step)
				return
			}
			this.setMpAmount(this.mpAmount + delta * step, 0, max, step)
		},
		decimalPlaces(value) {
			const text = String(value || 0)
			return text.includes('.') ? text.split('.')[1].length : 0
		},
		limitsFrom(mode) {
			const src = mode || {}
			const num = (value, fallback) => (value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : fallback)
			return {
				minBet: num(src.minBetAmount, 1),
				maxBet: src.maxBetAmount != null ? num(src.maxBetAmount, null) : null,
				stepBet: num(src.stepAmount, 1),
				minMp: num(src.minMpAmount, 0),
				maxMp: src.maxMpAmount != null ? num(src.maxMpAmount, null) : null,
				stepMp: num(src.stepMpAmount, 1)
			}
		},
		snapToStep(value, min, max, step) {
			const safeStep = Number(step || 1)
			let next = Math.max(Number(min || 0), Number(value || 0))
			if (max != null) next = Math.min(Number(max), next)
			const snapped = Math.round((next - Number(min || 0)) / safeStep) * safeStep + Number(min || 0)
			const decimals = this.decimalPlaces(safeStep)
			return Number(snapped.toFixed(decimals))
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
			const num = parseFloat(String(value || '').replace(/-/g, '').replace(/[^0-9.]/g, ''))
			return Number.isFinite(num) ? num : fallback
		},
		formatAmountInput(value) {
			const num = Number(value || 0)
			return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)))
		},
		getInputValue(e, fallback = '') {
			if (e && e.detail && e.detail.value != null) return e.detail.value
			if (e && e.target && e.target.value != null) return e.target.value
			return fallback
		},
		setUnitAmount(value, min = this.activeLimits.minBet, max = this.activeLimits.maxBet, step = this.activeLimits.stepBet) {
			const next = this.snapToStep(this.parseMoneyInput(value, min), min, max, step)
			this.unitAmount = next
			this.unitAmountStr = this.formatAmountInput(this.unitAmount)
			if (this.mpAmount > this.mpAmountConfig.max) {
				this.setMpAmount(this.mpAmountConfig.max)
			}
		},
		setMpAmount(value, min = this.mpAmountConfig.min, max = this.mpAmountConfig.max, step = this.mpAmountConfig.step) {
			if (!this.mpEnabled) {
				this.mpAmount = 0
				this.mpAmountStr = '0'
				return
			}
			const raw = this.parseMoneyInput(value, 0)
			if (!Number.isFinite(raw) || raw <= 0) {
				this.mpAmount = 0
				this.mpAmountStr = '0'
				return
			}
			const next = this.snapToStep(raw, min, max, step)
			if (next <= 0 || next < (min || 0)) {
				this.mpAmount = 0
				this.mpAmountStr = '0'
				return
			}
			this.mpAmount = next
			this.mpAmountStr = this.formatAmountInput(this.mpAmount)
		},
		onUnitAmountInput(e) {
			const raw = String(this.getInputValue(e, this.unitAmountStr) || '')
			this.unitAmountStr = this.normalizeMoneyInput(raw, this.activeLimits.stepBet)
			if (raw !== this.unitAmountStr) this.unitAmountInputKey += 1
			return this.unitAmountStr
		},
		onUnitAmountChange(e) {
			const raw = String(this.getInputValue(e, this.unitAmountStr) || '')
			this.unitAmountStr = this.normalizeMoneyInput(raw, this.activeLimits.stepBet)
			this.onUnitAmountBlur()
			this.unitAmountInputKey += 1
		},
		onUnitAmountBlur() {
			const { minBet: min, maxBet: max, stepBet: step } = this.activeLimits
			this.setUnitAmount(this.unitAmountStr, min, max, step)
			this.unitAmountInputKey += 1
		},
		onMpAmountInput(e) {
			if (!this.mpEnabled) return '0'
			const raw = String(this.getInputValue(e, this.mpAmountStr) || '')
			this.mpAmountStr = this.normalizeMoneyInput(raw, this.mpAmountConfig.step)
			if (raw !== this.mpAmountStr) this.mpAmountInputKey += 1
			return this.mpAmountStr
		},
		onMpAmountChange(e) {
			if (!this.mpEnabled) return '0'
			const raw = String(this.getInputValue(e, this.mpAmountStr) || '')
			this.mpAmountStr = this.normalizeMoneyInput(raw, this.mpAmountConfig.step)
			this.onMpAmountBlur()
			this.mpAmountInputKey += 1
		},
		onMpAmountBlur() {
			const { min, max, step } = this.mpAmountConfig
			this.setMpAmount(this.mpAmountStr, min, max, step)
			this.mpAmountInputKey += 1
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
		ensureBalanceEnough() {
			const balance = this.getCurrentBalanceAmount()
			const needAmount = Number(this.currentSelectionAmount || 0)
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
						navigateToWithProgress({ url: '/recharge' })
					}
				}
			})
			return false
		},
		getQuickPickSubmitNumbers(combo) {
			const positions = this.activeNumberPositions
			if (!Array.isArray(combo)) return []
			if (!positions.length) {
				return combo.map(n => Number(n)).filter(n => Number.isFinite(n))
			}
			return positions
				.map(pos => Number(combo[pos]))
				.filter(n => Number.isFinite(n))
		},
		getSlipAmountValue(item) {
			return (Number(item.price || 0) + Number(item.mpAmount || 0)) * this.getBetItemQuantity(item)
		},
		addSlip() {
			// 注单篮已下线（底部改为直接投注），保留方法以备回退
			if (this.hasClosedSelectedSession) {
				this.showTip(this.$t('bet.sessionClosed'), 'info', 1500)
				return
			}
			if (!this.canAddCurrentSelection) return
			if (!this.ensureBetLogin()) return
			const addedSlipIds = []
			this.buildCurrentSelectionBets().forEach((item) => {
				this.betSlip.push(item)
				addedSlipIds.push(item._id)
			})
			this.markRecentSlipItems(addedSlipIds)
			this.afterSelectionConsumed()
			const addedTip = this.isAdvancedMode
				? this.$t('bet.recommendationAddedTip')
				: this.$t('bet.mobileStep.basicAddedTip')
			this.showTip(addedTip, 'success', this.isAdvancedMode ? 3000 : 2600)
		},
		// 把当前机选/智能推荐选择构建为注单条目数组（纯构建，不动注单篮和选号面板）
		buildCurrentSelectionBets() {
			const selectedMode = this.effectiveActiveMode || this.activeMode
			const mode = selectedMode ? selectedMode.label : this.activeModeLabel
			const configKey = selectedMode && selectedMode.configKey
			const selectionRates = this.currentPrizeRates
			const numberPositions = this.showNumberPositionSelect
				? [...this.activeNumberPositions].sort((a, b) => a - b)
				: []
			const recommendationPositions = [...(this.advancedRecommendation.positions || [])].sort((a, b) => a - b)
			const recommendationDigits = [...(this.advancedRecommendation.exampleDigits || [])]
			const selectionsToAdd = this.isAdvancedMode ? [recommendationDigits] : this.quickPickList
			const builtItems = []

			selectionsToAdd.forEach((combo, i) => {
				const submittedNumbers = this.isAdvancedMode
					? recommendationPositions
						.map(pos => Number(recommendationDigits[pos]))
						.filter(number => Number.isFinite(number))
					: this.getQuickPickSubmitNumbers(combo)
				const item = {
					_id: Date.now() + '_' + i + '_' + Math.random(),
					id: Date.now() + '_' + i + '_' + Math.random(),
					numbers: submittedNumbers,
					displayNumbers: Array.isArray(combo) ? combo.join('') : '',
					mode,
					modeKey: selectedMode.key,
					configKey,
					allowBetModeSwitch: !!selectedMode.allowBetModeSwitch,
					basePrizeRef: selectedMode.basePrizeRef || '',
					prizeRate: Number(selectionRates.baseRate || 0),
					mpPrizeRate: Number(selectionRates.mpRate || 0),
					mpStatus: selectedMode.mpStatus !== false,
					price: Number(this.unitAmount || 0),
					mpAmount: Number(this.mpAmount || 0),
					session: this.activeSession ? this.activeSession.time : '',
					amount: this.formatMoney(Number(this.unitAmount || 0) + Number(this.mpAmount || 0))
				}
				if (numberPositions.length) {
					item.positions = [...numberPositions]
					item.positionLabels = numberPositions.map(pos => this.getPositionLabel(pos))
				}
				if (this.isDragonTigerRecommendation) {
					const dragon = [...(this.advancedRecommendation.dragonPositions || [])]
					const tiger = [...(this.advancedRecommendation.tigerPositions || [])]
					item.isTypeBet = true
					item.isRecommendedTypeBet = true
					item.isDragonTiger = true
					item.dtOutcome = this.advancedRecommendation.outcome
					item.betItemKeys = [String(this.advancedRecommendation.valueKey || '').toUpperCase()].filter(Boolean)
					item.dtDragonPositions = dragon
					item.dtTigerPositions = tiger
					item.dtDragonLabels = dragon.map(pos => this.getPositionLabel(pos))
					item.dtTigerLabels = tiger.map(pos => this.getPositionLabel(pos))
					item.positions = [...dragon, ...tiger].sort((a, b) => a - b)
				} else if (this.isAdvancedMode) {
					const valueKey = String(this.advancedRecommendation.valueKey || '')
					const betItemKey = String(this.advancedRecommendation.betItemKey || '')
					const advancedConfigKey = String(configKey || '').toUpperCase()
					item.isTypeBet = true
					item.isRecommendedTypeBet = true
					if (advancedConfigKey === 'DAN_TUO') {
						const positions = [...recommendationPositions]
						const permutations = this.danTuoRecommendationPermutations.map(permutation => [...permutation])
						item.isDan = true
						item.isDanTuo = true
						item.mergeMode = false
						item.danBetCount = permutations.length
						item.dtuoDanText = this.danTuoRecommendationDanDigits.slice().sort((a, b) => a - b).join('')
						item.dtuoTuoText = this.danTuoRecommendationTuoDigits.join('')
						item.positions = positions
						item.positionLabels = positions.map(pos => this.getPositionLabel(pos))
						item.hasPermutationDetail = permutations.length > 0
						item.locksPermutations = permutations
						item.locksPermCount = permutations.length
						item.permutationModeType = 'DAN_TUO'
						item.numbers = positions
							.map(pos => Number(recommendationDigits[pos]))
							.filter(Number.isFinite)
					} else if (advancedConfigKey === 'POSITION_DAN') {
						const activeItem = this.positionDanActiveBetItem
						const danRows = this.positionDanRecommendationRows.map(row => ({
							position: row.position,
							label: row.label,
							digits: [...row.digits]
						}))
						const permutations = this.buildPositionDanPermutations(danRows)
						item.isDan = true
						item.isPositionDan = true
						item.mergeMode = false
						item.danRows = danRows
						item.danBetCount = this.positionDanRecommendationBetCount
						item.hasPermutationDetail = permutations.length > 0
						item.locksPermutations = permutations
						item.locksPermCount = permutations.length
						item.positions = danRows.map(row => row.position)
						if (activeItem) {
							item.betItemPrizeMap = {
								[activeItem.configKey]: {
									prizeRate: Number(activeItem.prizeRate || 0),
									mpPrizeRate: Number(activeItem.mpPrizeRate || 0)
								}
							}
						}
					} else if (advancedConfigKey === 'NO_POSITION_DAN') {
						const activeItem = this.noPositionDanActiveBetItem
						const digits = [...this.noPositionDanRecommendationDigits]
						const combinations = this.noPositionDanRecommendationCombinations.map(combination => [...combination])
						item.isDan = true
						item.isNoPosDan = true
						item.mergeMode = false
						item.unposN = this.noPositionDanRecommendationN
						item.unposDigits = digits
						item.danBetCount = combinations.length
						item.numbers = digits
						item.displayNumbers = this.formatUnposCombination(digits)
						item.positions = []
						item.hasPermutationDetail = combinations.length > 0
						item.locksPermutations = combinations
						item.locksPermCount = combinations.length
						if (activeItem) {
							item.betItemPrizeMap = {
								[activeItem.configKey]: {
									prizeRate: Number(activeItem.prizeRate || 0),
									mpPrizeRate: Number(activeItem.mpPrizeRate || 0)
								}
							}
						}
					} else if (advancedConfigKey === 'COMPOUND') {
						const positions = [...recommendationPositions]
						const digits = [...this.compoundRecommendationDigits]
						const permutations = this.compoundRecommendationPermutations.map(permutation => [...permutation])
						item.isCompound = true
						item.isLocks = true
						item.mergeMode = false
						item.compoundDigits = digits
						item.numbers = digits
						item.displayNumbers = digits.join(' · ')
						item.positions = positions
						item.positionLabels = positions.map(pos => this.getPositionLabel(pos))
						item.hasPermutationDetail = permutations.length > 0
						item.locksPermutations = permutations
						item.locksPermCount = permutations.length
						item.permutationModeType = 'COMPOUND'
					} else if (advancedConfigKey === 'SUM' || advancedConfigKey === 'SPAN' || advancedConfigKey === 'SUM_BSOE') {
						item.isSumBet = true
						item.isSpanBet = advancedConfigKey === 'SPAN'
						item.isSumBsoeBet = advancedConfigKey === 'SUM_BSOE'
						item.sumItemKey = betItemKey
						item.sumSelectedKeys = valueKey ? [valueKey] : []
						item.sumAll = false
						item.positions = [...(this.advancedRecommendation.positions || [])].sort((a, b) => a - b)
						item.positionLabels = item.positions.map(pos => this.getPositionLabel(pos))
						// 和值单双大小：属性项收进 Ver desglose（与手动注单展示统一）
						if (item.isSumBsoeBet && item.sumSelectedKeys.length) {
							item.isTypeItemsDetail = true
							item.hasPermutationDetail = true
							item.locksPermutations = [...item.sumSelectedKeys]
							item.locksPermCount = item.sumSelectedKeys.length
						}
					} else if (advancedConfigKey === 'POSITION_BSOE') {
						item.isBsoeBet = true
						item.betItemKeys = valueKey ? [valueKey] : []
						item.positions = [...recommendationPositions]
						item.positionLabels = recommendationPositions.map(pos => this.getPositionLabel(pos))
					} else {
						if (valueKey) item.betItemKeys = [valueKey]
						if (betItemKey) item.sumItemKey = betItemKey
						if (this.isPairRecommendation) {
							item.isPairBet = true
							item.positions = [...recommendationPositions]
							item.positionLabels = recommendationPositions.map(pos => this.getPositionLabel(pos))
						} else if (this.isStraightRecommendation) {
							item.isStraightBet = true
							item.positions = [...recommendationPositions]
							item.positionLabels = recommendationPositions.map(pos => this.getPositionLabel(pos))
						}
					}
				}
				// type 类玩法（对子/豹子/顺子/定位大小单双）统一展示：主行 ×注数，具体投注项收进 Ver desglose
				if (item.betItemKeys && item.betItemKeys.length && !item.isDragonTiger && !item.isSumBet) {
					item.isTypeItemsDetail = true
					item.hasPermutationDetail = true
					item.locksPermutations = [...item.betItemKeys]
					item.locksPermCount = item.betItemKeys.length
				}
				const permutationType = this.getPermutationModeType(selectedMode)
				if (permutationType === 'PACK') {
					item.isPacks = true
					item.mergeMode = false
					item.packsQuantities = this.getPacksQuantitySnapshot()
					item.packsTotalQty = this.packsTotal || 1
					item.packsPrizeMap = this.getPacksPrizeMap()
				}
				if (['LOCK', 'GRAN'].indexOf(permutationType) !== -1) {
					const perms = this._generatePermutations(item.numbers)
						.map(permutation => this.renderQuickPickCombo(permutation, item.positions || []))
					item.isLocks = true
					item.mergeMode = false
					item.permutationModeType = permutationType
					item.hasPermutationDetail = perms.length > 0
					item.locksPermutations = perms
					item.locksPermCount = perms.length || (selectedMode.betCount || 1)
				}
				item.amountValue = this.getSlipAmountValue(item)
				builtItems.push(item)
			})
			return builtItems
		},
		showBetSuccessFeedback(count, amountText) {
			this.successToastDetail = this.$t('bet.mobileStep2.successSummary', { count, amount: amountText })
			this.successToastVisible = true
			clearTimeout(this._successToastTimer)
			this._successToastTimer = setTimeout(() => {
				this.successToastVisible = false
			}, 2000)
			this.viewBetsVisible = true
			clearTimeout(this._viewBetsTimer)
			this._viewBetsTimer = setTimeout(() => {
				this.viewBetsVisible = false
			}, 4200)
		},
		goViewBets() {
			this.viewBetsVisible = false
			clearTimeout(this._viewBetsTimer)
			navigateToWithProgress({ url: '/bet-records' })
		},
		// 选择被消费（加入注单）后重置选号面板并生成下一注候选
		afterSelectionConsumed() {
			this.quickPickList = []
			if (this.isAdvancedMode) this.clearAdvancedRecommendation()
			this.betCount = 1
			this.betCountStr = '1'
			this.combinationOpen = false
			// 基础玩法：立即生成新一组随机号，面板始终持有“下一注候选”
			if (!this.isAdvancedMode) this.generateQuickPick()
			// 进阶玩法：重新生成智能推荐
			if (this.isAdvancedMode) this.generateAdvancedRecommendation()
		},
		// 提交投注成功后：清空选择但不自动生成，玩法区收起为"是否继续生成"提示
		afterSubmitConsumed() {
			this.quickPickList = []
			if (this.isAdvancedMode) this.clearAdvancedRecommendation()
			this.betCount = 1
			this.betCountStr = '1'
			this.combinationOpen = false
			this.postSubmitPrompt = true
		},
		continueGenerate() {
			this.postSubmitPrompt = false
			if (this.isAdvancedMode) this.generateAdvancedRecommendation()
			else this.generateQuickPick()
		},
		markRecentSlipItems(ids) {
			if (!Array.isArray(ids) || !ids.length) return
			ids.forEach(id => { this.recentSlipIds[id] = true })
			if (this._recentSlipTimer) clearTimeout(this._recentSlipTimer)
			this._recentSlipTimer = setTimeout(() => {
				this.recentSlipIds = {}
			}, 1100)
		},
		scrollToBetSlip() {
			clearTimeout(this._scrollToSlipTimer)
			this._scrollToSlipTimer = setTimeout(() => {
				this.$nextTick(() => {
					const query = uni.createSelectorQuery().in(this)
					query.select('.step-scroll').boundingClientRect()
					query.select('#bet-slip-section').boundingClientRect()
					query.select('.step-scroll').scrollOffset()
					query.exec((result) => {
						const scrollRect = result && result[0]
						const slipRect = result && result[1]
						const scrollOffset = result && result[2]
						if (!scrollRect || !slipRect) return
						const offsetTop = Number(scrollOffset && scrollOffset.scrollTop)
						const currentTop = Number.isFinite(offsetTop) ? offsetTop : this.stepScrollCurrentTop
						this.setStepScrollTop(currentTop + slipRect.top - scrollRect.top - 12)
					})
				})
			}, 80)
		},
		handleStepScroll(event) {
			const scrollTop = Number(event && event.detail && event.detail.scrollTop)
			if (Number.isFinite(scrollTop)) this.stepScrollCurrentTop = scrollTop
		},
		setStepScrollTop(value) {
			const next = Math.max(0, Number(value) || 0)
			if (Math.abs(next - this.stepScrollTop) < 1) {
				this.stepScrollTop = next + 0.5
				this.$nextTick(() => { this.stepScrollTop = next })
				return
			}
			this.stepScrollTop = next
		},
		deleteBet(id) {
			const bet = this.betSlip.find(b => b._id === id)
			if (!bet) return
			uni.showModal({
				title: this.$t('bet.deleteBetTitle'),
				content: this.$t('bet.deleteBetContent', { mode: bet.mode || '' }),
				confirmText: this.$t('bet.clear'),
				cancelText: this.$t('common.cancel'),
				confirmColor: '#f05252',
				success: (res) => {
					if (!res.confirm) return
					const idx = this.betSlip.findIndex(b => b._id === id)
					if (idx !== -1) {
						this.betSlip.splice(idx, 1)
						this.$delete(this.slipExpandedMap, id)
					}
				}
			})
		},
		toggleSlipExpand(id) {
			this.$set(this.slipExpandedMap, id, !this.slipExpandedMap[id])
		},
		clearSlip() {
			uni.showModal({
				title: this.$t('bet.clearSlipTitle'),
				content: this.$t('bet.clearSlipContent'),
				confirmText: this.$t('bet.clear'),
				cancelText: this.$t('common.cancel'),
				confirmColor: '#f05252',
				success: (res) => {
					if (res.confirm) {
						this.betSlip = []
						this.slipExpandedMap = {}
						try {
							uni.removeStorageSync(MANUAL_TICKETS_STORAGE_KEY)
						} catch (error) {}
					}
				}
			})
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
		getDragonTigerSlipOperator(bet) {
			let outcome = String(bet && bet.dtOutcome || '').toLowerCase()
			if (!outcome) {
				const key = (bet && bet.betItemKeys || []).join(' ').toUpperCase()
				if (key.indexOf('TIGER') !== -1 || key.indexOf('TIGRE') !== -1) outcome = 'tiger'
				else if (key.indexOf('TIE') !== -1 || key.indexOf('DRAW') !== -1 || key.indexOf('EMPATE') !== -1) outcome = 'tie'
				else outcome = 'dragon'
			}
			if (outcome === 'tiger') return '<'
			if (outcome === 'tie') return '='
			return '>'
		},
		isCombinationSlipBet(bet) {
			return ['PAIR', 'PATTERN_COMBO', 'STRAIGHT'].indexOf(String(bet && bet.configKey || '').toUpperCase()) !== -1
		},
		getTypeItemsSummary(bet) {
			// 从投注项 key 提取位数覆盖，如 PAIR_2D/PAIR_3D → "2/3 cifras"
			const digits = [...new Set((bet.betItemKeys || [])
				.map(key => {
					const match = String(key).match(/(\d)D\b/)
					return match ? match[1] : ''
				})
				.filter(Boolean))].sort()
			if (!digits.length) return ''
			return this.$t('bet.mobileStep2.cifrasMany', { n: digits.join('/') })
		},
		getPairSlipResultLabel(bet) {
			const key = String((bet && bet.betItemKeys && bet.betItemKeys[0]) || '').toUpperCase()
			return this.getTranslatedText(/^TWO_PAIR_[45]D$/.test(key) ? 'bet.pairRecommendationTwo' : 'bet.pairRecommendationOne')
		},
		getStraightSlipResultLabel(bet) {
			const key = String((bet && bet.betItemKeys && bet.betItemKeys[0]) || '').toUpperCase()
			const match = key.match(/^STRAIGHT_([3-5])D$/)
			const count = match ? Number(match[1]) : 3
			return this.$t('bet.straightSlipLabel', { count })
		},
		getSlipDisplayPositions(bet, count) {
			if (Array.isArray(bet && bet.positions) && bet.positions.length) {
				return bet.positions.map(n => Number(n)).filter(n => Number.isFinite(n))
			}
			const key = String((bet && bet.configKey) || '').toUpperCase()
			const fallback = this.getPacksComponentPositions(key)
			if (fallback && fallback.length === count) return fallback
			return []
		},
		getLocksPermRows(bet) {
			const perms = bet.locksPermutations || []
			const columns = (bet.isNoPosDan || bet.isTypeItemsDetail) ? 3 : 5
			const rows = []
			for (let i = 0; i < perms.length; i += columns) {
				rows.push(perms.slice(i, i + columns))
			}
			return rows
		},
		getPacksBreakdown(bet) {
			const qtys = bet.packsQuantities || {}
			return this.getPacksOrderedKeys(qtys)
				.filter(configKey => (qtys[configKey] || 0) > 0)
				.map(configKey => ({
					configKey,
					label: this.getPacksComponentLabel(configKey),
					qty: qtys[configKey] || 0
				}))
		},
		getPacksComponentNumberDisplay(bet, configKey) {
			const source = Array.isArray(bet && bet.numbers) ? bet.numbers : []
			const digits = ['x', 'x', 'x', 'x', 'x']
			for (let i = 0; i < Math.min(5, source.length); i++) {
				digits[i] = String(source[i])
			}
			const positions = this.getPacksComponentPositions(configKey)
			if (!positions.length || positions.length >= 5) return digits.join('')
			return digits.map((digit, index) => positions.indexOf(index) !== -1 ? digit : 'x').join('')
		},
		getPacksComponentPositions(configKey) {
			const map = {
				DIRECTA_5: [0, 1, 2, 3, 4],
				DIRECTA_4: [1, 2, 3, 4],
				DIRECTA_3: [2, 3, 4],
				PAR_INICIAL: [0, 1],
				PAR_FINAL: [3, 4],
				INICIAL: [0],
				FINAL: [4]
			}
			const key = String(configKey || '').toUpperCase()
			return map[key] ? [...map[key]] : []
		},
		getPacksOrderedKeys(source = {}) {
			const order = ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3', 'PAR_INICIAL', 'PAR_FINAL', 'INICIAL', 'FINAL']
			const keys = Object.keys(source)
			return [
				...order.filter(key => keys.indexOf(key) !== -1),
				...keys.filter(key => order.indexOf(key) === -1)
			]
		},
		getPacksComponentLabel(configKey) {
			const modeKeyMap = {
				DIRECTA_5: 'direct5',
				DIRECTA_4: 'direct4',
				DIRECTA_3: 'direct3',
				PAR_INICIAL: 'front2',
				PAR_FINAL: 'back2',
				INICIAL: 'first1',
				FINAL: 'last1'
			}
			const label = modeKeyMap[configKey] ? this.$t('bet.modes.' + modeKeyMap[configKey]) : configKey
			return this.normalizeDirectaLabel(label)
		},
		normalizeDirectaLabel(label) {
			return String(label || '')
				.replace(/\bDirecta\s+([345])\b/gi, 'Directa-$1')
				.replace(/\bDIRECTA\s+([345])\b/g, 'DIRECTA-$1')
		},
		syncPacksQuantities() {
			if (!this.isPacksMode || !this.activeMode || !this.activeMode.components) {
				this.packsComboOpen = false
				this.packsComboInfoOpen = false
				return
			}
			const next = {}
			this.getPacksOrderedKeys(this.activeMode.components).forEach((key) => {
				const current = this.packsQuantities[key]
				const fallback = this.normalizePacksQuantity(this.activeMode.components[key])
				next[key] = current != null ? this.normalizePacksQuantity(current) : fallback
			})
			this.packsQuantities = next
		},
		normalizePacksQuantity(value) {
			return Math.max(1, Math.min(10, Number(value) || 1))
		},
		getPacksQuantity(configKey) {
			return this.normalizePacksQuantity(this.packsQuantities[configKey])
		},
		changePacksQuantity(configKey, delta) {
			const next = this.normalizePacksQuantity(this.getPacksQuantity(configKey) + delta)
			this.$set(this.packsQuantities, configKey, next)
			this.quickComboExpandedMap = {}
		},
		getPacksPrizeMap() {
			const keys = ['DIRECTA_5', 'DIRECTA_4', 'DIRECTA_3', 'PAR_INICIAL', 'PAR_FINAL', 'INICIAL', 'FINAL']
			const map = {}
			keys.forEach((key) => {
				const rates = this.getModePrizeRateByKey(key)
				map[key] = {
					prizeRate: rates ? Number(rates.baseRate || 0) : 0,
					mpPrizeRate: rates ? Number(rates.mpRate || 0) : 0
				}
			})
			return map
		},
		getPacksQuantitySnapshot() {
			const snapshot = {}
			this.getPacksOrderedKeys(this.packsQuantities).forEach((key) => {
				snapshot[key] = this.normalizePacksQuantity(this.packsQuantities[key])
			})
			return snapshot
		},
		getBetBaseAmount(bet) {
			// 与底部总额同源：统一按 getBetItemQuantity 计注数（覆盖和值/大小单双等多选玩法）
			return Number(bet.price || 0) * Math.max(1, this.getBetItemQuantity(bet))
		},
		getBetMpAmount(bet) {
			return Number(bet.mpAmount || 0) * Math.max(1, this.getBetItemQuantity(bet))
		},
		getBetPrize(bet) {
			const cut2 = (n) => Math.trunc((Number(n) || 0) * 100) / 100
			const fmt = (n) => cut2(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
			if (bet.isLocks) {
				const rawBaseRate = Number(bet.prizeRate || 0)
				const baseRate = isLock120Play(bet)
					? direct5PrizeRateForPositions(rawBaseRate, bet.positions)
					: rawBaseRate
				if (!baseRate) return null
				const count = Math.max(1, Number(bet.locksPermCount || 1))
				const totalBaseAmount = bet.mergeMode ? Number(bet.price || 0) : Number(bet.price || 0) * count
				const totalMpAmount = bet.mergeMode ? Number(bet.mpAmount || 0) : Number(bet.mpAmount || 0) * count
				const trisPrize = cut2((totalBaseAmount / count) * baseRate)
				if (bet.mpAmount > 0 && bet.mpStatus !== false) {
					const rawMpRate = Number(bet.mpPrizeRate || 0)
					const mpRate = isLock120Play(bet)
						? direct5PrizeRateForPositions(rawMpRate, bet.positions)
						: rawMpRate
					const mpPrize = cut2((totalMpAmount / count) * mpRate)
					if (mpPrize > 0) return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
				}
				return { total: fmt(trisPrize), tris: null, mp: null }
			}
			if (bet.isPacks) {
				const qtys = bet.packsQuantities || {}
				const prizeMap = bet.packsPrizeMap || this.getPacksPrizeMap()
				const keys = Object.keys(qtys).filter(key => prizeMap[key])
				if (!keys.length) return null
				const totalQty = keys.reduce((sum, key) => sum + (Number(qtys[key]) || 0), 0) || 1
				const totalBaseAmount = bet.mergeMode ? Number(bet.price || 0) : Number(bet.price || 0) * totalQty
				const totalMpAmount = bet.mergeMode ? Number(bet.mpAmount || 0) : Number(bet.mpAmount || 0) * totalQty
				const unitBase = totalBaseAmount / totalQty
				const unitMp = totalMpAmount / totalQty
				let trisPrize = 0
				let mpPrize = 0
				keys.forEach((key) => {
					const qty = Number(qtys[key]) || 0
					if (!qty) return
					const cfg = prizeMap[key] || {}
					trisPrize += qty * unitBase * Number(cfg.prizeRate || 0)
					if (totalMpAmount > 0 && bet.mpStatus !== false && Number(cfg.mpPrizeRate || 0) > 0) {
						mpPrize += qty * unitMp * Number(cfg.mpPrizeRate || 0)
					}
				})
				trisPrize = cut2(trisPrize)
				mpPrize = cut2(mpPrize)
				if (!trisPrize && !mpPrize) return null
				if (mpPrize > 0) return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
				return { total: fmt(trisPrize), tris: null, mp: null }
			}
			if ((bet.isPositionDan || bet.isNoPosDan) && bet.betItemPrizeMap && Object.keys(bet.betItemPrizeMap).length) {
				const entries = Object.values(bet.betItemPrizeMap)
				const best = entries.reduce((current, value) =>
					Number(value.prizeRate || 0) > Number(current.prizeRate || 0) ? value : current, entries[0])
				const baseRate = Number(best.prizeRate || 0)
				if (!baseRate) return null
				const trisPrize = cut2(Number(bet.price || 0) * baseRate)
				const mpRate = Number(best.mpPrizeRate || 0)
				if (bet.mpAmount > 0 && bet.mpStatus !== false && mpRate > 0) {
					const mpPrize = cut2(Number(bet.mpAmount || 0) * mpRate)
					return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
				}
				return { total: fmt(trisPrize), tris: null, mp: null }
			}
			const positions = isPositionScaledPrizePlay(bet) ? bet.positions : null
			const baseRate = direct5PrizeRateForPositions(bet.prizeRate, positions)
			if (!baseRate) return null
			const trisPrize = cut2(Number(bet.price || 0) * baseRate)
			if (bet.mpAmount > 0 && bet.mpStatus !== false) {
				const mpPrize = cut2(Number(bet.mpAmount || 0) * direct5PrizeRateForPositions(bet.mpPrizeRate, positions))
				if (mpPrize > 0) return { total: fmt(trisPrize + mpPrize), tris: fmt(trisPrize), mp: fmt(mpPrize) }
			}
			return { total: fmt(trisPrize), tris: null, mp: null }
		},
		getPositionLabel(pos) {
			const labels = ['DM', 'UM', 'C', 'D', 'U']
			return labels[pos] || ''
		},
		formatDanTuoDigits(value) {
			return String(value == null ? '' : value)
				.split('')
				.filter(char => /^\d$/.test(char))
				.join(' · ')
		},
		getPermutationModeType(mode) {
			const key = String((mode && (mode.configKey || mode.key)) || '').toUpperCase()
			if (key === 'DAN_TUO') return 'DAN_TUO'
			if (key === 'COMPOUND' || key.indexOf('COMPOUND_') === 0) return 'COMPOUND'
			if (key.indexOf('LOCK') === 0) return 'LOCK'
			if (key.indexOf('GRAN') === 0) return 'GRAN'
			if (key.indexOf('PACK') === 0) return 'PACK'
			return ''
		},
		getBetItemQuantity(bet) {
			if (bet.isPacks && !bet.mergeMode) return bet.packsTotalQty || 1
			if (bet.isLocks) return bet.mergeMode ? 1 : (bet.locksPermCount || 1)
			if (bet.isDan && bet.danBetCount) return bet.mergeMode ? 1 : bet.danBetCount
			if (bet.isSumBet && bet.sumSelectedKeys && bet.sumSelectedKeys.length) return bet.sumSelectedKeys.length
			if (bet.isRecommendedTypeBet) return 1
			if (bet.isTypeBet && bet.betItemKeys && bet.betItemKeys.length) {
				return bet.betItemKeys.length * (bet.positions && bet.positions.length ? bet.positions.length : 1)
			}
			return 1
		},
		buildBetSubmitPayload(bets = this.betSlip) {
			const periodNos = this.selectedKeys.map((key) => String(key))
			const items = bets.map((bet) => ({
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
			}))

			return {
				gameCode: 'TRIS',
				periodNos,
				source: 'H5',
				items
			}
		},
		confirmBet() {
			// 直接投注当前机选/推荐选择（注单篮已下线）
			if (this.submitting) return
			if (this.hasClosedSelectedSession) {
				this.showTip(this.$t('bet.sessionClosed'), 'info', 1500)
				return
			}
			if (!this.canAddCurrentSelection) return
			if (!this.ensureBetLogin()) return
			if (!this.ensureBalanceEnough()) return
			const bets = this.buildCurrentSelectionBets()
			if (!bets.length) return
			// 注数 = 各条目组合数之和 × 场次数（无组合的玩法组合数为 1）
			const sessions = Math.max(1, this.selectedKeys.length)
			const betCount = bets.reduce((sum, bet) => sum + Math.max(1, this.getBetItemQuantity(bet)), 0) * sessions
			const totalAmountText = this.formatMoney(this.currentSelectionAmount)
			this.submitting = true
			let requestStarted = false
			uni.showModal({
				title: this.$t('bet.confirmBet'),
				content: this.$t('bet.confirmBetContent', { count: betCount, amount: totalAmountText }),
				confirmText: this.$t('bet.confirm'),
				cancelText: this.$t('common.cancel'),
				success: (res) => {
					if (!res || !res.confirm) return
					requestStarted = true
					const payload = this.buildBetSubmitPayload(bets)
					const submittedAmount = Number(this.currentSelectionAmount || 0)
					playerLotteryBet(payload)
						.then(() => {
							this.refreshBalanceAfterBet(submittedAmount)
							// 提交后不自动生成：隐藏玩法区，只显示"是否继续生成"
							this.afterSubmitConsumed()
							// 轻打断反馈：顶部成功提示 + 底部临时查看注单按钮（与 Step2 一致）
							this.showBetSuccessFeedback(betCount, totalAmountText)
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
		refreshBalanceAfterBet(submittedAmount) {
			const session = getAuthSession()
			const currentUser = session.userInfo || this.authUserInfo || {}
			const currentBalance = Number(String(currentUser.money == null ? 0 : currentUser.money).replace(/,/g, ''))
			const paidAmount = Math.max(0, Number(submittedAmount || 0))
			const optimisticUser = {
				...currentUser,
				money: Math.max(0, (Number.isFinite(currentBalance) ? currentBalance : 0) - paidAmount)
			}
			this.authUserInfo = optimisticUser
			setGlobalAuthSession({
				token: session.token,
				userInfo: optimisticUser
			})

			refreshGlobalUserInfo({ force: true })
				.then((userInfo) => {
					if (userInfo) this.authUserInfo = userInfo
				})
				.catch(() => {})
		},
		getCurrentBalanceAmount() {
			const raw = this.authUserInfo ? this.authUserInfo.money : 0
			const amount = Number(String(raw == null ? 0 : raw).replace(/,/g, ''))
			return Number.isFinite(amount) ? amount : 0
		},
		formatMoney(value) {
			return Number(value || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
		},
		goBack() {
			if (this.embedded) {
				// 作为首页 tab 内嵌时，返回即切回首页 tab
				this.$emit('back-home')
				return
			}
			// 强制只回首页并清空页面栈。
			// 关键：index 挂载时会从 appActiveTab 恢复上次的底部 tab（如 tris=内嵌投注页），
			// 必须先把 tab 写回 home，否则 URL 到了首页、视图仍是投注 tab
			saveAppActiveTab('home')
			uni.reLaunch({ url: '/home' })
		},
		goBetRecords() {
			uni.navigateTo({ url: '/bet-records' })
		},
		goPlayRules() {
			this.closeModeSheet(() => {
				navigateToWithProgress({ url: '/play-rules' })
			})
		},
	}
}
</script>

<style scoped>
.step-page {
	min-height: 100vh;
	/* iOS 上 100vh 大于可视高度，会让文档本身变成第二个滚动容器（滑动顿挫）；dvh 跟随动态视口 */
	min-height: 100dvh;
	background:
		radial-gradient(circle at 10% 6%, rgba(var(--th-accent-rgb), 0.18), transparent 26%),
		radial-gradient(circle at 88% 22%, rgba(var(--th-blue-rgb), 0.14), transparent 22%),
		linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 50%, var(--th-bg) 100%);
	color: var(--th-tx);
}

.step-scroll {
	height: 100vh;
	height: 100dvh;
}

/* 内层滚到边界后不再把手势传给文档，避免 iOS 双滚动容器抢手势 */
.step-scroll :deep(.uni-scroll-view) {
	overscroll-behavior-y: contain;
}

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
	padding: 0;
	margin: 0;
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
	color: var(--th-gold-deep);
	font-size: 28rpx;
	font-weight: 950;
	letter-spacing: 1rpx;
}

.game-name--urgent {
	color: var(--th-danger-2);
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

/* 机选 / 手动 分段切换（右上角，与 Step2 同款） */
.pick-mode-switch {
	display: flex;
	align-items: center;
	flex-shrink: 0;
	padding: 4rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
	border-radius: 999rpx;
	background: rgba(var(--th-dk-06131c-rgb), 0.9);
}

.pick-mode-opt {
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 9rpx 16rpx;
	border-radius: 999rpx;
}

.pick-mode-opt text {
	color: rgba(var(--th-tx-rgb), 0.62);
	font-size: 20rpx;
	font-weight: 850;
	line-height: 1;
	white-space: nowrap;
}

.pick-mode-opt.active {
	background: rgba(var(--th-accent-rgb), 0.18);
}

.pick-mode-opt.active text {
	color: var(--th-accent);
}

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

.header-spacer {
	height: calc(env(safe-area-inset-top) + 100rpx);
}

.session-bar {
	padding-top: 10rpx;
	border-bottom: 1rpx solid rgba(var(--th-accent-rgb), 0.1);
	box-shadow: inset 0 -18rpx 34rpx rgba(var(--th-shadow-rgb), 0.18);
}

.session-hint-row {
	display: flex;
	align-items: center;
	gap: 8rpx;
	padding: 12rpx 6rpx;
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

.session-title-line {
	padding-bottom: 8rpx;
}

.session-scroll {
	width: 100%;
	white-space: nowrap;
}

.session-tabs {
	display: flex;
	align-items: center;
	padding: 0 16rpx 14rpx;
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

.session-tab.closed,
.session-tab.active.closed {
	background: rgba(var(--th-dk-141b22-rgb), 0.72);
	border-color: rgba(var(--th-tx-rgb), 0.08);
	box-shadow: none;
	opacity: 0.5;
}

.session-tab.closed::after {
	display: none;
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

.session-block,
.choice-block,
.form-card,
.slip-card {
	margin: 16rpx 18rpx 0;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
	border-radius: 20rpx;
	background: rgba(var(--th-panel-rgb), 0.9);
	box-shadow: 0 12rpx 34rpx rgba(var(--th-shadow-rgb), 0.22);
	overflow: hidden;
}

.session-block {
	padding: 24rpx 0 12rpx;
}

.section-title-line {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 16rpx;
	padding: 0 44rpx 14rpx;
}

.line {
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

.session-scroll {
	white-space: nowrap;
}

.session-list {
	display: inline-flex;
	gap: 14rpx;
	padding: 0 18rpx;
}

.session-card {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 86rpx;
	height: 118rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
	border-radius: 12rpx;
	background: rgba(var(--th-dk-101c2a-rgb), 0.88);
	box-sizing: border-box;
	color: rgba(var(--th-tx-rgb), 0.66);
}

.session-card.active {
	border-color: rgba(var(--th-accent-rgb), 0.86);
	color: var(--th-accent);
	background: rgba(var(--th-accent-rgb), 0.14);
	box-shadow: 0 0 22rpx rgba(var(--th-accent-rgb), 0.16);
}

.session-day {
	font-size: 34rpx;
	font-weight: 900;
	line-height: 1;
}

.session-month,
.session-name,
.session-time {
	font-size: 18rpx;
	line-height: 1.25;
}

.session-time {
	margin-top: 10rpx;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 22rpx;
}

.choice-block {
	padding: 20rpx 0;
}

.choice-row {
	display: grid;
	grid-template-columns: 44rpx minmax(0, 1fr) 28rpx minmax(0, 1fr);
	align-items: center;
	gap: 12rpx;
	padding: 0 44rpx;
}

.choice-info {
	display: flex;
	align-items: center;
	justify-content: center;
}

.choice-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 58rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.22);
	border-radius: 10rpx;
	color: rgba(var(--th-tx-rgb), 0.62);
	background: rgba(var(--th-ink-rgb), 0.03);
	font-size: 26rpx;
}

.choice-btn.active {
	border-color: rgba(var(--th-accent-rgb), 0.78);
	color: var(--th-accent);
	background: rgba(var(--th-accent-rgb), 0.12);
}

.choice-or {
	text-align: center;
	color: rgba(var(--th-tx-rgb), 0.52);
	font-size: 24rpx;
}

.choice-desc {
	display: flex;
	flex-direction: column;
	gap: 26rpx;
	margin: 18rpx 70rpx 0;
	padding-top: 22rpx;
	border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	color: rgba(var(--th-tx-rgb), 0.7);
	font-size: 26rpx;
	line-height: 1.5;
}
.choice-desc-tuchu{
  font-weight: 800;
  color: rgba(var(--th-ink-rgb), 0.9);
}

.form-card {
	margin-top: 12rpx;
}

/* 玩法切换卡：左侧圆形图标 + 中间标题/小字 + 右侧「Cambiar」胶囊。
   与首页 HomeQuickPick、投注第二步 mobileBetStep2 保持一致 */
.mode-select-row { display: flex; align-items: center; gap: 20rpx; min-height: 112rpx; margin: 18rpx 0 8rpx; padding: 20rpx 22rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.22); border-radius: 20rpx; background: rgba(var(--th-accent-rgb), 0.06); box-sizing: border-box; }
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

.form-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	min-height: 88rpx;
	padding: 0 18rpx;
	border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	box-sizing: border-box;
}

.form-label {
	flex: 0 0 auto;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 27rpx;
}

.mode-value {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 0 1 auto;
	min-width: 320rpx;
	max-width: 70%;
	min-height: 58rpx;
	padding: 7rpx 18rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.72);
	border-radius: 10rpx;
	color: var(--th-accent);
	background: rgba(var(--th-accent-rgb), 0.08);
	font-size: 25rpx;
	line-height: 1.2;
	text-align: center;
	box-sizing: border-box;
}

.advanced-pick-area {
	display: flex;
	flex-direction: column;
	gap: 14rpx;
	padding: 18rpx;
	border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
}

.advanced-recommend-card,
.advanced-example-card,
.advanced-note {
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.18);
	border-radius: 14rpx;
	background: rgba(var(--th-dk-07141f-rgb), 0.82);
	box-sizing: border-box;
}

.advanced-recommend-card {
	padding: 20rpx 20rpx 18rpx;
	text-align: center;
	box-shadow: inset 0 1rpx 0 rgba(var(--th-accent-rgb), 0.08);
}

.advanced-recommend-head,
.advanced-recommend-title,
.advanced-change-btn,
.advanced-example-title,
.advanced-win-row,
.advanced-note {
	display: flex;
	align-items: center;
}

.advanced-recommend-head {
	justify-content: space-between;
	gap: 16rpx;
	margin-bottom: 20rpx;
}

.advanced-recommend-card.empty .advanced-recommend-head {
	margin-bottom: 0;
}

.advanced-recommend-title,
.advanced-change-btn {
	gap: 7rpx;
	color: var(--th-accent);
	font-size: 25rpx;
}

.advanced-change-btn {
	flex-shrink: 0;
	min-height: 42rpx;
	padding: 0 6rpx;
}

.advanced-change-icon {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 32rpx;
	height: 32rpx;
	transform: rotate(0deg);
}

.advanced-change-icon.spinning {
	animation: advancedRecommendationSpin 360ms linear both;
}

@keyframes advancedRecommendationSpin {
	from { transform: rotate(0deg); }
	to { transform: rotate(360deg); }
}

.advanced-recommend-summary,
.advanced-recommend-value,
.advanced-recommend-desc,
.advanced-example-caption,
.advanced-example-position {
	display: block;
}

.advanced-recommend-summary {
	color: rgba(var(--th-tx-rgb), 0.86);
	font-size: 25rpx;
	line-height: 1.35;
}

.advanced-recommend-position-row {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-wrap: nowrap;
	gap: 10rpx;
	min-height: 58rpx;
}

.advanced-recommend-position-box {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 92rpx;
	height: 52rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.72);
	border-radius: 9rpx;
	background: rgba(var(--th-accent-rgb), 0.1);
	color: var(--th-accent);
	font-size: 22rpx;
	font-weight: 850;
	box-sizing: border-box;
}

.advanced-recommend-position-box.inactive {
	border-color: rgba(var(--th-steel-rgb), 0.4);
	background: rgba(var(--th-dk-101c2a-rgb), 0.72);
	color: rgba(var(--th-tx-rgb), 0.48);
}

.advanced-recommend-position-plus {
	flex-shrink: 0;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 25rpx;
	font-weight: 850;
	line-height: 1;
}

.advanced-recommend-value {
	margin: 10rpx 0 12rpx;
	color: var(--th-accent);
	font-size: 58rpx;
	font-weight: 950;
	line-height: 1;
}

.advanced-recommend-value.compact {
	font-size: 36rpx;
	line-height: 1.15;
	word-break: break-word;
}

.advanced-bsoe-result {
	font-size: 38rpx;
	line-height: 1.15;
}

.advanced-bsoe-rules {
	display: flex;
	flex-direction: row;
	align-items: center;
	justify-content: center;
	flex-wrap: nowrap;
	gap: 24rpx;
	width: 100%;
	margin-top: 14rpx;
	padding-top: 13rpx;
	border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
	box-sizing: border-box;
}

.advanced-bsoe-rule {
	display: flex;
	align-items: center;
	gap: 9rpx;
	color: rgba(var(--th-tx-rgb), 0.82);
	font-size: 22rpx;
	font-weight: 650;
	line-height: 1.35;
	text-align: left;
	white-space: nowrap;
}

.advanced-bsoe-rule-dot {
	flex: 0 0 auto;
	width: 8rpx;
	height: 8rpx;
	border-radius: 50%;
	background: var(--th-accent);
}

.advanced-recommend-value-equals {
	display: inline-block;
	margin-right: 12rpx;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 34rpx;
	font-weight: 850;
	vertical-align: middle;
}

.advanced-dt-position-row {
	display: grid;
	grid-template-columns: repeat(5, minmax(0, 1fr));
	align-items: center;
	gap: 10rpx;
	margin: 4rpx 0 0;
}

.advanced-dt-position-row.compact {
	grid-template-columns: repeat(3, minmax(0, 1fr));
	width: 66%;
	margin-right: auto;
	margin-left: auto;
}

.advanced-dt-top-guides {
	display: grid;
	grid-template-columns: repeat(5, minmax(0, 1fr));
	gap: 10rpx;
	min-height: 50rpx;
	margin-bottom: 8rpx;
}

.advanced-dt-top-guides.compact {
	grid-template-columns: repeat(3, minmax(0, 1fr));
	width: 66%;
	margin-right: auto;
	margin-left: auto;
}

.advanced-dt-position-box {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 58rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.2);
	border-radius: 9rpx;
	background: rgba(var(--th-dk-101c2a-rgb), 0.7);
	color: rgba(var(--th-tx-rgb), 0.8);
	font-size: 24rpx;
	font-weight: 850;
	box-sizing: border-box;
}

.advanced-dt-position-box.is-dragon {
	border-color: rgba(var(--th-red-rgb), 0.72);
	background: rgba(var(--th-red-rgb), 0.14);
	color: var(--th-danger);
}

.advanced-dt-position-box.is-tiger {
	border-color: rgba(var(--th-blue-4-rgb), 0.72);
	background: rgba(var(--th-blue-4-rgb), 0.14);
	color: var(--th-blue-2);
}

.advanced-dt-position-box.is-vs {
	border-color: transparent;
	background: transparent;
	color: rgb(248 250 251 / 0.9);
}

.advanced-dt-position-box.is-empty {
	color: rgba(var(--th-tx-rgb), 0.28);
}

.advanced-dt-result {
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: 52rpx;
	margin: 6rpx 0 8rpx;
	font-size: 42rpx;
	line-height: 1.1;
	white-space: nowrap;
}

.advanced-example-position.inactive {
	color: rgba(var(--th-tx-rgb), 0.38);
}

.advanced-dt-result.is-dragon,
.advanced-equation-result.is-dragon,
.advanced-win-dragon {
	color: var(--th-danger);
}

.advanced-dt-result.is-tiger,
.advanced-equation-result.is-tiger,
.advanced-win-tiger {
	color: var(--th-blue-2);
}

.advanced-dt-result.is-tie,
.advanced-equation-result.is-tie,
.advanced-win-tie {
	color: var(--th-gold-deep);
}

.advanced-recommend-desc {
	color: rgba(var(--th-tx-rgb), 0.82);
	font-size: 21rpx;
	line-height: 1.45;
}

.advanced-dan-summary {
	align-items: center;
	flex-wrap: wrap;
	margin: 0 0 16rpx;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 23rpx;
	font-weight: 700;
}

.advanced-dan-summary-count {
	display: inline-flex;
	align-items: center;
	min-height: 34rpx;
	padding: 0 12rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
	border-radius: 17rpx;
	background: rgba(var(--th-accent-rgb), 0.1);
	color: var(--th-accent-6);
	font-size: 19rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-dtuo-title {
	color: var(--th-tx-3);
	font-size: 30rpx;
	font-weight: 650;
}

.advanced-dtuo-position-row {
	margin-bottom: 16rpx;
}

.advanced-compound-position-row {
	margin-bottom: 12rpx;
}

.advanced-compound-title {
	display: block;
	margin-bottom: 14rpx;
	color: var(--th-tx-3);
	font-size: 29rpx;
	font-weight: 850;
	line-height: 1.25;
	text-align: center;
}

.advanced-compound-selection {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-wrap: wrap;
	gap: 12rpx;
	margin-bottom: 12rpx;
}

.advanced-compound-selection-label {
	color: rgba(var(--th-tx-rgb), 0.88);
	font-size: 22rpx;
	font-weight: 700;
}

.advanced-compound-count {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-height: 38rpx;
	margin-bottom: 12rpx;
	padding: 0 14rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.3);
	border-radius: 19rpx;
	background: rgba(var(--th-accent-rgb), 0.1);
	color: var(--th-accent-6);
	font-size: 20rpx;
	font-weight: 850;
	box-sizing: border-box;
}

.advanced-compound-example-card .advanced-example-digit-wrap:not(.active) .advanced-example-digit {
	border-color: rgba(var(--th-steel-rgb), 0.2);
	background: rgba(var(--th-dk-101c2a-rgb), 0.56);
	color: rgba(var(--th-tx-rgb), 0.42);
}

.advanced-dtuo-selection-row {
	--dtuo-color: var(--th-danger);
	display: flex;
	align-items: flex-start;
	gap: 14rpx;
	width: 500rpx;
	max-width: 100%;
	margin: 0 auto 13rpx;
	box-sizing: border-box;
}

.advanced-dtuo-selection-row.is-tuo {
	--dtuo-color: var(--th-accent-6);
}

.advanced-dtuo-selection-label {
	display: flex;
	align-items: center;
	flex: 0 0 164rpx;
	min-height: 46rpx;
	color: var(--dtuo-color);
	font-size: 21rpx;
	font-weight: 850;
	line-height: 1.25;
}

.advanced-dtuo-digits {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8rpx;
	min-width: 0;
}

.advanced-dtuo-digit {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 46rpx;
	height: 46rpx;
	border: 1rpx solid var(--dtuo-color);
	border-radius: 8rpx;
	background: rgba(var(--th-dk-12222f-rgb), 0.92);
	color: var(--dtuo-color);
	font-size: 22rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-dan-rows {
	display: flex;
	flex-direction: column;
	gap: 12rpx;
	margin: 2rpx 0 16rpx;
}

.advanced-dan-row {
	--dan-color: var(--th-accent);
	--dan-bg: rgba(var(--th-accent-rgb), 0.1);
	display: flex;
	align-items: center;
	gap: 12rpx;
	min-height: 54rpx;
}

.advanced-dan-row.is-position-1,
.slip-dan-tag.is-position-1 { --dan-color: #ae79ff; --dan-bg: rgba(174, 121, 255, 0.12); }
.advanced-dan-row.is-position-2,
.slip-dan-tag.is-position-2 { --dan-color: #f4c34e; --dan-bg: rgba(244, 195, 78, 0.12); }
.advanced-dan-row.is-position-3,
.slip-dan-tag.is-position-3 { --dan-color: #35c8df; --dan-bg: rgba(53, 200, 223, 0.12); }
.advanced-dan-row.is-position-4,
.slip-dan-tag.is-position-4 { --dan-color: #65a9ff; --dan-bg: rgba(101, 169, 255, 0.12); }

.advanced-dan-position {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 0 0 72rpx;
	height: 50rpx;
	border: 1rpx solid var(--dan-color);
	border-radius: 9rpx;
	background: var(--dan-bg);
	color: var(--dan-color);
	font-size: 22rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-dan-digits {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8rpx;
	min-width: 0;
}

.advanced-dan-digit {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 48rpx;
	height: 48rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.25);
	border-radius: 9rpx;
	background: rgba(var(--th-dk-12222f-rgb), 0.92);
	box-shadow: inset 3rpx 0 0 var(--dan-color);
	color: var(--th-tx-3);
	font-size: 22rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-unpos-selection {
	display: flex;
	align-items: center;
	gap: 12rpx;
	margin: 2rpx 0 16rpx;
}

.advanced-unpos-question {
	color: var(--th-tx-3);
	font-size: 34rpx;
	font-weight: 850;
}

.advanced-unpos-prompt-row {
	align-items: center;
	margin-bottom: 13rpx;
}

.advanced-unpos-selection-line {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-wrap: wrap;
	gap: 9rpx;
	margin-bottom: 15rpx;
}

.advanced-unpos-selected-count {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-height: 46rpx;
	padding: 0 11rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.4);
	border-radius: 8rpx;
	background: rgba(var(--th-accent-rgb), 0.08);
	color: var(--th-tx-3);
	font-size: 22rpx;
	font-weight: 850;
	white-space: nowrap;
	box-sizing: border-box;
}

.advanced-unpos-tier {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 0 0 68rpx;
	height: 50rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.72);
	border-radius: 9rpx;
	background: rgba(var(--th-accent-rgb), 0.12);
	color: var(--th-accent-6);
	font-size: 22rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-unpos-digits {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-wrap: wrap;
	gap: 8rpx;
	min-width: 0;
}

.advanced-unpos-digit {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 48rpx;
	height: 48rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.72);
	border-radius: 9rpx;
	background: rgba(var(--th-accent-rgb), 0.1);
	color: var(--th-accent-6);
	font-size: 22rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-dan-combination-card {
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	border-radius: 14rpx;
	background: rgba(var(--th-dk-040e17-rgb), 0.76);
	overflow: hidden;
}

.advanced-dan-combination-head,
.advanced-dan-combination-title {
	display: flex;
	align-items: center;
}

.advanced-dan-combination-head {
	justify-content: space-between;
	min-height: 72rpx;
	padding: 0 18rpx;
	color: var(--th-accent);
}

.advanced-dan-combination-title {
	gap: 8rpx;
	font-size: 23rpx;
}

.advanced-dan-combination-scroll {
	max-height: 300rpx;
	padding: 0 18rpx 18rpx;
	box-sizing: border-box;
}

.advanced-dan-combination-grid {
	display: grid;
	grid-template-columns: repeat(5, minmax(0, 1fr));
	gap: 8rpx;
}

.advanced-dan-combination-item {
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 0;
	height: 42rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
	border-radius: 7rpx;
	background: rgba(var(--th-dk-142433-rgb), 0.62);
	color: rgba(var(--th-tx-rgb), 0.84);
	font-size: 22rpx;
	font-weight: 900;
	letter-spacing: 1rpx;
	box-sizing: border-box;
}

.advanced-unpos-combination-grid {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 9rpx;
}

.advanced-unpos-combination-item {
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 0;
	height: 48rpx;
	padding: 0 8rpx;
	border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.2);
	border-radius: 8rpx;
	background: rgba(var(--th-blue-3-rgb), 0.09);
	color: rgba(var(--th-tx-rgb), 0.88);
	font-size: 21rpx;
	font-weight: 900;
	white-space: nowrap;
	box-sizing: border-box;
}

.advanced-unpos-example-card {
	margin-top: 0;
}

.advanced-unpos-example-equation {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-wrap: wrap;
	gap: 7rpx;
	margin-top: 18rpx;
}

.advanced-unpos-example-value {
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 42rpx;
	height: 42rpx;
	padding: 0 8rpx;
	border-radius: 21rpx;
	background: rgba(var(--th-accent-rgb), 0.14);
	color: var(--th-accent-6);
	font-size: 23rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-position-example-value {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-height: 42rpx;
	padding: 0 12rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.34);
	border-radius: 21rpx;
	background: rgba(var(--th-accent-rgb), 0.11);
	color: var(--th-accent-6);
	font-size: 21rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-unpos-example-separator,
.advanced-unpos-example-arrow {
	color: rgba(var(--th-tx-rgb), 0.58);
	font-size: 22rpx;
	font-weight: 900;
}

.advanced-unpos-example-result {
	color: #55b7ff;
	font-size: 22rpx;
	font-weight: 900;
}

.advanced-unpos-winning-detail {
	display: flex;
	flex-direction: column;
	gap: 10rpx;
	margin-top: 14rpx;
	padding: 12rpx;
	border: 1rpx solid rgba(85, 183, 255, 0.18);
	border-radius: 10rpx;
	background: rgba(85, 183, 255, 0.05);
}

.advanced-unpos-winning-title {
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 24rpx;
	font-weight: 700;
	text-align: center;
}

.advanced-unpos-winning-grid {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 7rpx;
}

.advanced-unpos-winning-item {
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 0;
	height: 38rpx;
	padding: 0 7rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.26);
	border-radius: 7rpx;
	background: rgba(var(--th-accent-rgb), 0.08);
	color: rgba(var(--th-tx-rgb), 0.88);
	font-size: 20rpx;
	font-weight: 800;
	white-space: nowrap;
	box-sizing: border-box;
}

.advanced-example-card {
	padding: 18rpx 16rpx 20rpx;
}

.advanced-example-title {
	gap: 8rpx;
	margin-bottom: 20rpx;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 26rpx;
	font-weight: 650;
}

.advanced-example-caption {
	margin-bottom: 12rpx;
	text-align: center;
	color: rgba(var(--th-tx-rgb), 0.84);
	font-size: 22rpx;
}

.advanced-example-digits {
	display: grid;
	grid-template-columns: repeat(5, minmax(0, 1fr));
	gap: 9rpx;
	padding-top: 8rpx;
}

.advanced-example-digit-wrap {
	min-width: 0;
	text-align: center;
}

.advanced-example-digit {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	height: 66rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.2);
	border-radius: 10rpx;
	background: rgba(var(--th-dk-101c2a-rgb), 0.72);
	color: rgba(var(--th-tx-rgb), 0.78);
	font-size: 34rpx;
	font-weight: 850;
	box-sizing: border-box;
}

.advanced-example-digit-wrap.active .advanced-example-digit {
	border-color: rgba(var(--th-accent-rgb), 0.85);
	background: rgba(var(--th-accent-rgb), 0.1);
	color: var(--th-accent);
}

.advanced-example-digit-wrap.is-dtuo-dan .advanced-example-digit {
	border-color: rgba(var(--th-red-rgb), 0.84);
	background: rgba(var(--th-red-rgb), 0.12);
	color: var(--th-danger);
}

.advanced-example-digit-wrap.is-dtuo-dan .advanced-example-position {
	color: var(--th-danger);
}

.advanced-example-digit-wrap.is-dragon .advanced-example-digit {
	border-color: rgba(var(--th-red-rgb), 0.8);
	background: rgba(var(--th-red-rgb), 0.12);
	color: var(--th-danger);
}

.advanced-example-digit-wrap.is-tiger .advanced-example-digit {
	border-color: rgba(var(--th-blue-4-rgb), 0.8);
	background: rgba(var(--th-blue-4-rgb), 0.12);
	color: var(--th-blue-2);
}

.advanced-example-digit-wrap.is-dragon .advanced-example-position {
	color: var(--th-danger);
}

.advanced-example-digit-wrap.is-tiger .advanced-example-position {
	color: var(--th-blue-2);
}

.advanced-example-digit-wrap.is-pair-a .advanced-example-digit {
	border-color: rgba(174, 105, 255, 0.84);
	background: rgba(174, 105, 255, 0.13);
	color: #c18cff;
}

.advanced-example-digit-wrap.is-pair-b .advanced-example-digit {
	border-color: rgba(var(--th-gold-deep-rgb), 0.84);
	background: rgba(var(--th-gold-deep-rgb), 0.12);
	color: var(--th-gold-deep);
}

.advanced-example-digit-wrap.is-pair-a .advanced-example-position {
	color: #c18cff;
}

.advanced-example-digit-wrap.is-pair-b .advanced-example-position {
	color: var(--th-gold-deep);
}

.advanced-example-digit-wrap.is-repeat-a .advanced-example-digit {
	border-color: rgba(255, 91, 130, 0.84);
	background: rgba(255, 91, 130, 0.13);
	color: #ff6b91;
}

.advanced-example-digit-wrap.is-repeat-b .advanced-example-digit {
	border-color: rgba(var(--th-gold-deep-rgb), 0.84);
	background: rgba(var(--th-gold-deep-rgb), 0.12);
	color: var(--th-gold-deep);
}

.advanced-example-digit-wrap.is-straight .advanced-example-digit {
	border-color: rgba(73, 182, 255, 0.84);
	background: rgba(73, 182, 255, 0.12);
	color: #58bdff;
}

.advanced-example-digit-wrap.is-repeat-a .advanced-example-position {
	color: #ff6b91;
}

.advanced-example-digit-wrap.is-repeat-b .advanced-example-position {
	color: var(--th-gold-deep);
}

.advanced-example-digit-wrap.is-straight .advanced-example-position {
	color: #58bdff;
}

.advanced-dt-side-guides {
	display: grid;
	grid-template-columns: repeat(5, minmax(0, 1fr));
	gap: 9rpx;
	min-height: 54rpx;
}

.advanced-dt-side-guide {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: flex-start;
	min-width: 0;
	font-size: 19rpx;
	font-weight: 800;
	line-height: 1;
}

.advanced-dt-side-guide.is-dragon {
	color: var(--th-danger);
}

.advanced-dt-side-guide.is-tiger {
	color: var(--th-blue-2);
}

.advanced-pattern-result {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 12rpx;
	min-height: 48rpx;
	margin-top: 12rpx;
	padding: 0 8rpx;
	font-weight: 850;
	line-height: 1.2;
}

.advanced-pattern-relations,
.advanced-pattern-relation {
	display: flex;
	align-items: center;
	justify-content: center;
}

.advanced-pattern-relations {
	gap: 10rpx;
	min-width: 0;
}

.advanced-pattern-relation {
	gap: 7rpx;
	white-space: nowrap;
}

.advanced-pattern-relation.is-pair-a,
.advanced-pattern-label.is-pair-a {
	color: #c18cff;
}

.advanced-pattern-relation.is-pair-b {
	color: var(--th-gold-deep);
}

.advanced-pattern-relation.is-repeat-a,
.advanced-pattern-label.is-repeat-a {
	color: #ff6b91;
}

.advanced-pattern-relation.is-repeat-b {
	color: var(--th-gold-deep);
}

.advanced-pattern-relation.is-straight,
.advanced-pattern-label.is-straight {
	color: #58bdff;
}

.advanced-pattern-relation.is-straight {
	gap: 4rpx;
}

.advanced-straight-node {
	display: flex;
	flex: 0 0 38rpx;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	min-width: 0;
	line-height: 1;
}

.advanced-straight-position,
.advanced-straight-digit {
	display: block;
	text-align: center;
}

.advanced-straight-position {
	min-height: 22rpx;
	font-size: 19rpx;
	opacity: 0.82;
}

.advanced-straight-digit {
	margin-top: 4rpx;
	font-size: 25rpx;
	font-weight: 900;
}

.advanced-straight-operator {
	align-self: flex-end;
	margin-bottom: 1rpx;
	font-size: 19rpx;
}

.advanced-pattern-position,
.advanced-pattern-operator,
.advanced-pattern-group-divider,
.advanced-pattern-arrow,
.advanced-pattern-label {
	display: block;
}

.advanced-pattern-position {
	font-size: 24rpx;
}

.advanced-pattern-operator {
	color: currentColor;
	font-size: 22rpx;
	opacity: 0.7;
}

.advanced-pattern-group-divider {
	color: rgba(221, 231, 240, 0.9);
	font-size: 24rpx;
}

.advanced-pattern-arrow {
	flex: 0 0 auto;
	color: rgba(221, 231, 240, 0.9);
	font-size: 26rpx;
}

.advanced-pattern-label {
	min-width: 0;
	font-size: 25rpx;
	text-align: center;
}

.advanced-dt-single-connector {
	width: 2rpx;
	height: 18rpx;
	margin-bottom: 5rpx;
	background: currentColor;
}

.advanced-dt-pair-connector {
	display: flex;
	flex-direction: column;
	align-items: center;
	width: calc(100% - 16rpx);
	height: 21rpx;
	margin-bottom: 3rpx;
}

.advanced-dt-pair-bracket {
	width: 60%;
	height: 15rpx;
	border-right: 2rpx solid currentColor;
	border-bottom: 2rpx solid currentColor;
	border-left: 2rpx solid currentColor;
	border-radius: 0 0 4rpx 4rpx;
	box-sizing: border-box;
}

.advanced-dt-pair-stem {
	width: 2rpx;
	height: 12rpx;
	background: currentColor;
}

.advanced-example-position {
	position: absolute;
	top: -12rpx;
	left: 50%;
	z-index: 1;
	min-width: 30rpx;
	padding: 0 2rpx;
	transform: translateX(-50%);
	background: var(--th-dk-07141f);
	color: var(--th-accent);
	font-size: 22rpx;
	font-weight: 850;
	line-height: 22rpx;
	text-align: center;
	white-space: nowrap;
}

.advanced-equation {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 14rpx;
	min-height: 58rpx;
	margin-top: 10rpx;
}

.advanced-equation-value {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 48rpx;
	height: 48rpx;
	border-radius: 50%;
	background: rgba(var(--th-accent-rgb), 0.08);
	color: var(--th-accent);
	font-size: 30rpx;
	font-weight: 900;
}

.advanced-equation-symbol {
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 26rpx;
	font-weight: 800;
}

.advanced-equation-result {
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 30rpx;
	font-weight: 900;
}

.advanced-bsoe-equation {
	flex-direction: column;
	gap: 6rpx;
	padding: 0 10rpx;
	text-align: center;
}

.advanced-bsoe-equation .advanced-equation-result {
	font-size: 24rpx;
	line-height: 1.45;
	white-space: normal;
}

.advanced-dt-equation {
	gap: 12rpx;
}

.advanced-dt-total {
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 48rpx;
	height: 48rpx;
	padding: 0 10rpx;
	border-radius: 999rpx;
	font-size: 29rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.advanced-dt-total.is-dragon {
	background: rgba(var(--th-red-rgb), 0.12);
	color: var(--th-danger);
}

.advanced-dt-total.is-tiger {
	background: rgba(var(--th-blue-4-rgb), 0.12);
	color: var(--th-blue-2);
}

.advanced-win-row {
	justify-content: center;
	gap: 8rpx;
	margin-top: 12rpx;
	color: var(--th-accent);
	font-size: 23rpx;
	text-align: center;
}

.advanced-win-row.is-left-aligned {
	display: grid;
	grid-template-columns: 36rpx minmax(0, 1fr);
	align-items: flex-start;
	justify-content: stretch;
	width: 100%;
	padding: 0 10rpx;
	text-align: left;
	box-sizing: border-box;
}

.advanced-win-row.is-left-aligned uni-icons {
	display: block;
	width: 36rpx;
	margin-top: 3rpx;
}

.advanced-win-row.is-left-aligned text {
	min-width: 0;
	width: 100%;
	line-height: 1.4;
	text-align: left;
	word-break: normal;
	overflow-wrap: anywhere;
}

.advanced-note {
	align-items: flex-start;
	gap: 10rpx;
	padding: 14rpx 16rpx;
	color: rgba(var(--th-tx-rgb), 0.58);
	font-size: 20rpx;
	line-height: 1.4;
}

.advanced-note uni-icons {
	flex-shrink: 0;
}

.stepper {
	display: flex;
	align-items: center;
	gap: 28rpx;
}

.amount-stepper {
	gap: 12rpx;
}

.mini-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 50rpx;
	height: 50rpx;
	border-radius: 10rpx;
	background: rgba(var(--th-tx-rgb), 0.1);
	border: 1rpx solid rgba(var(--th-tx-rgb), 0.14);
	color: rgba(var(--th-tx-rgb), 0.86);
	font-size: 34rpx;
	font-weight: 800;
}

.mini-btn.strong {
	background: var(--th-accent);
	color: #04130c;
}

.mini-btn.disabled {
	opacity: 0.35;
}

.stepper-value {
	min-width: 34rpx;
	text-align: center;
	color: var(--th-accent);
	font-size: 34rpx;
	line-height: 1;
}

.stepper-input {
	width: 72rpx;
	height: 52rpx;
	padding: 0;
	background: transparent;
	border: 0;
	font-weight: 800;
	box-sizing: border-box;
	appearance: textfield;
	-moz-appearance: textfield;
}

.stepper-input::-webkit-outer-spin-button,
.stepper-input::-webkit-inner-spin-button {
	-webkit-appearance: none;
	margin: 0;
}

.amount-stepper-input {
	width: 112rpx;
	min-width: 112rpx;
}

.bet-count-input {
	width: 78rpx;
}

.stepper-value.muted {
	color: rgba(var(--th-tx-rgb), 0.38);
}

.position-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 14rpx;
	min-height: 82rpx;
	padding: 12rpx 18rpx;
	border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	box-sizing: border-box;
}

.position-row-left {
	display: flex;
	align-items: center;
	gap: 8rpx;
	flex: 1;
	min-width: 0;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 27rpx;
	font-weight: 400;
}

.position-boxes {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 8rpx;
	flex-shrink: 0;
}

.position-box {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 68rpx;
	height: 50rpx;
	border-radius: 8rpx;
	border: 1rpx solid rgba(var(--th-tx-rgb), 0.16);
	background: rgba(var(--th-tx-rgb), 0.1);
	color: rgba(var(--th-tx-rgb), 0.62);
	font-size: 22rpx;
	font-weight: 900;
	box-sizing: border-box;
}

.position-box.active {
	border-color: rgba(var(--th-accent-rgb), 0.95);
	background: rgba(var(--th-accent-rgb), 0.16);
	color: var(--th-accent);
}

.position-box.locked {
	opacity: 0.95;
}

.position-required-warning {
	min-height: 50rpx;
	padding: 4rpx 20rpx 10rpx;
	box-sizing: border-box;
	animation: position-warning-fade-in 180ms ease-out both;
}

.position-required-warning-content {
	display: flex;
	align-items: center;
	gap: 8rpx;
	color: #ff6b73;
	font-size: 24rpx;
	line-height: 1.35;
}

.position-required-warning-content.is-shaking {
	animation: position-warning-shake 420ms ease-in-out;
}

@keyframes position-warning-fade-in {
	from { opacity: 0; transform: translateY(-6rpx); }
	to { opacity: 1; transform: translateY(0); }
}

@keyframes position-warning-shake {
	0%, 100% { transform: translateX(0); }
	18% { transform: translateX(-12rpx); }
	36% { transform: translateX(12rpx); }
	54% { transform: translateX(-8rpx); }
	72% { transform: translateX(8rpx); }
	88% { transform: translateX(-4rpx); }
}

.packs-combo-section {
	padding: 12rpx 18rpx;
	border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
}

.packs-combo-toggle {
	display: flex;
	align-items: center;
	justify-content: space-between;
	min-height: 54rpx;
}

.packs-combo-title {
	display: flex;
	align-items: center;
	gap: 10rpx;
	color: rgba(var(--th-tx-rgb), 0.82);
	font-size: 25rpx;
}

.packs-combo-info {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 32rpx;
	height: 32rpx;
	border-radius: 50%;
	background: rgba(var(--th-tx-rgb), 0.07);
	flex-shrink: 0;
}

.packs-combo-info-panel {
	margin: 4rpx 0 10rpx;
	padding: 14rpx 16rpx;
	border-radius: 10rpx;
	border: 1rpx solid rgb(11 161 70 / 0.24);
	background: rgb(8 97 43 / 0.08);
	color: rgba(210, 232, 222, 0.78);
	font-size: 22rpx;
	line-height: 1.45;

}

.packs-combo-count {
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 38rpx;
	height: 28rpx;
	padding: 0 10rpx;
	border-radius: 999rpx;
	background: rgba(var(--th-accent-rgb), 0.16);
}

.packs-combo-count text {
	color: var(--th-accent);
	font-size: 20rpx;
	font-weight: 900;
	line-height: 1;
}

.packs-combo-body {
	display: flex;
	flex-direction: column;
	gap: 10rpx;
	padding: 8rpx 0 4rpx;
}

.packs-combo-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	min-height: 58rpx;
	padding: 0 12rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	border-radius: 10rpx;
	background: rgba(var(--th-dk-091622-rgb), 0.72);
}

.packs-combo-name {
	min-width: 0;
	color: rgba(var(--th-tx-rgb), 0.76);
	font-size: 23rpx;
	font-weight: 800;
}

.packs-combo-stepper {
	display: flex;
	align-items: center;
	gap: 14rpx;
	flex-shrink: 0;
}

.packs-combo-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 42rpx;
	height: 42rpx;
	border-radius: 8rpx;
	background: rgba(var(--th-tx-rgb), 0.1);
	color: rgba(var(--th-tx-rgb), 0.86);
	font-size: 26rpx;
	font-weight: 900;
}

.packs-combo-btn.strong {
	background: var(--th-accent);
	color: #03130b;
}

.packs-combo-btn.disabled {
	opacity: 0.35;
}

.packs-combo-value {
	min-width: 34rpx;
	text-align: center;
	color: var(--th-accent);
	font-size: 26rpx;
	font-weight: 900;
}

.position-hint {
	padding: 0 18rpx 14rpx 52rpx;
	margin-top: -4rpx;
	border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	color: rgba(174, 213, 196, 0.72);
	font-size: 21rpx;
	line-height: 1.35;
	box-sizing: border-box;
}

.combo-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 76rpx;
	padding: 0 18rpx;
	border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	color: var(--th-accent);
}

.combo-left {
	display: flex;
	align-items: center;
	gap: 10rpx;
	font-size: 26rpx;
}

.combo-preview {
	padding: 16rpx 18rpx 18rpx;
	border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	color: rgba(var(--th-tx-rgb), 0.68);
	font-size: 24rpx;
	line-height: 1.45;
}

.quick-combo-scroll {
	max-height: 304rpx;
}

.quick-combo-grid {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 12rpx;
}

.quick-combo-grid--count-1 {
	grid-template-columns: 1fr;
}

.quick-combo-grid--count-2 {
	grid-template-columns: repeat(2, minmax(0, 1fr));
}

.quick-combo-grid--count-3 {
	grid-template-columns: repeat(3, minmax(0, 1fr));
}

.quick-combo-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	min-width: 0;
	min-height: 56rpx;
	padding: 0 12rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.18);
	border-radius: 10rpx;
	background: rgba(var(--th-dk-091622-rgb), 0.86);
	box-sizing: border-box;
}

.quick-combo-item.is-expanded {
	grid-column: 1 / -1;
	align-items: stretch;
	padding: 10rpx 12rpx 12rpx;
}

.quick-combo-main {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10rpx;
	width: 100%;
	min-height: 54rpx;
}

.quick-combo-expand {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	width: 32rpx;
	height: 32rpx;
	border-radius: 50%;
	background: rgba(var(--th-accent-rgb), 0.08);
}

.quick-combo-code {
	min-width: 0;
	color: rgba(var(--th-tx-rgb), 0.92);
	font-size: 24rpx;
	font-weight: 850;
	letter-spacing: 4rpx;
	line-height: 1;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.quick-combo-refresh {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	width: 34rpx;
	height: 34rpx;
	border-radius: 50%;
	background: rgba(var(--th-accent-rgb), 0.08);
}

.quick-combo-detail {
	width: 100%;
	margin-top: 10rpx;
	padding-top: 10rpx;
	border-top: 1rpx solid rgba(var(--th-tx-rgb), 0.08);
}

.quick-combo-packs-detail {
	display: flex;
	flex-wrap: wrap;
	gap: 8rpx;
}

.quick-combo-pack-chip {
	display: flex;
	flex-direction: column;
	gap: 4rpx;
	min-width: 122rpx;
	max-width: calc(50% - 4rpx);
	padding: 6rpx 10rpx;
	border-radius: 8rpx;
	background: rgba(var(--th-blue-3-rgb), 0.1);
	border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.2);
}

.quick-combo-pack-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8rpx;
	width: 100%;
}

.quick-combo-pack-label,
.quick-combo-pack-qty {
	color: rgba(var(--th-tx-rgb), 0.78);
	font-size: 19rpx;
	font-weight: 850;
	line-height: 1.15;
}

.quick-combo-pack-qty {
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: 22rpx;
	white-space: nowrap;
}

.quick-combo-pack-number {
	color: #d9e6f3;
	font-size: 19rpx;
	font-weight: 900;
	letter-spacing: 2rpx;
	line-height: 1.2;
	word-break: break-all;
}

.quick-combo-perm-scroll {
	max-height: 260rpx;
}

.quick-combo-perm-row {
	display: flex;
	gap: 8rpx;
	width: 100%;
	margin-bottom: 8rpx;
}

.quick-combo-perm-chip {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 1;
	min-width: 0;
	height: 34rpx;
	border-radius: 8rpx;
	background: rgba(var(--th-blue-3-rgb), 0.1);
	border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.18);
	box-sizing: border-box;
}

.quick-combo-perm-digit {
	color: rgba(var(--th-tx-rgb), 0.78);
	font-size: 19rpx;
	font-weight: 900;
}

.mp-label-wrap {
	display: flex;
	align-items: center;
	gap: 8rpx;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 27rpx;
}

.mp-img {
	width: 154rpx;
	height: 45rpx;
}

.small-help {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 34rpx;
	height: 34rpx;
	background: transparent;
}

.prize-row {
	display: grid;
	grid-template-columns: 1fr 30rpx 1fr 30rpx 1.1fr;
	align-items: center;
	padding: 18rpx 18rpx 22rpx;
	background: rgba(var(--th-dk-050d16-rgb), 0.62);
}

.prize-cell {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8rpx;
	min-width: 0;
}

.prize-cell.strong {
	font-weight: 600;
}

.prize-title {
	color: rgba(var(--th-tx-rgb), 0.8);
	font-size: 22rpx;
}

.prize-money {
	color: rgba(var(--th-tx-rgb), 0.82);
	font-size: 24rpx;
	font-weight: 800;
}

.prize-symbol {
	color: rgba(var(--th-tx-rgb), 0.55);
	text-align: center;
}

.slip-card {
	margin-top: 12rpx;
	padding: 22rpx 18rpx;
}

.slip-head {
	display: flex;
	align-items: center;
	gap: 10rpx;
	margin-bottom: 18rpx;
}

.slip-title {
	font-size: 28rpx;
	color: var(--th-tx);
	font-weight: 900;
}

.slip-count-chip {
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 44rpx;
	height: 30rpx;
	padding: 0 10rpx;
	border-radius: 999rpx;
	background: rgba(var(--th-accent-rgb), 0.18);
}

.slip-count-text {
	color: var(--th-accent);
	font-size: 21rpx;
	font-weight: 900;
}

.slip-clear {
	display: inline-flex;
	align-items: center;
	gap: 5rpx;
	margin-left: auto;
	color: var(--th-accent);
	font-size: 24rpx;
}

.slip-empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 12rpx;
	min-height: 180rpx;
	color: rgba(var(--th-tx-rgb), 0.58);
	font-size: 25rpx;
}

.slip-list {
	display: flex;
	flex-direction: column;
	/* 略大的间距，同时给悬浮在卡片右上角的删除按钮留出溢出空间 */
	gap: 26rpx;
	padding-top: 6rpx;
}

.slip-item {
	position: relative;
	display: flex;
	flex-direction: column;
	padding: 18rpx 16rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
	border-radius: 12rpx;
	background: rgba(var(--th-dk-101c2a-rgb), 0.68);
}

/* 新加入的注单：轻微下滑淡入 + 绿色描边微光渐隐 */
.slip-item--new {
	animation:
		slipItemIn 320ms cubic-bezier(0.22, 0.72, 0.22, 1) both,
		slipItemGlow 1000ms ease-out both;
}

@keyframes slipItemIn {
	from {
		opacity: 0;
		transform: translate3d(0, -16rpx, 0) scale(0.985);
	}
	to {
		opacity: 1;
		transform: translate3d(0, 0, 0) scale(1);
	}
}

@keyframes slipItemGlow {
	0% {
		border-color: rgba(var(--th-accent-rgb), 0.66);
		box-shadow: 0 0 0 2rpx rgba(var(--th-accent-rgb), 0.34), 0 0 18rpx rgba(var(--th-accent-rgb), 0.2);
	}
	100% {
		border-color: rgba(var(--th-steel-rgb), 0.14);
		box-shadow: 0 0 0 0 rgba(var(--th-accent-rgb), 0);
	}
}

.slip-count-pop {
	animation: slipCountPop 280ms cubic-bezier(0.34, 1.4, 0.5, 1);
}

@keyframes slipCountPop {
	0% { transform: scale(1); }
	45% { transform: scale(1.22); }
	100% { transform: scale(1); }
}

.slip-head-row {
	display: flex;
	align-items: flex-start;
	gap: 12rpx;
	width: 100%;
}

.slip-head-left {
	flex: 1;
	min-width: 0;
}

.slip-amounts {
	display: flex;
	flex-direction: column;
	align-items: flex-end;
	gap: 2rpx;
	flex-shrink: 0;
	/* 给右上角悬浮的删除按钮留出空间 */
	padding-right: 26rpx;
}

.slip-body {
	width: 100%;
	margin-top: 8rpx;
}

.slip-prize-row {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 6rpx 16rpx;
	margin-top: 4rpx;
}

.slip-nums {
	display: flex;
	flex-wrap: wrap;
	gap: 8rpx;
	margin-bottom: 8rpx;
}

.slip-num-ball {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 42rpx;
	height: 42rpx;
	border-radius: 50%;
	background: rgba(var(--th-accent-rgb), 0.18);
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.42);
}

.slip-num-ball.is-placeholder {
	background: rgba(var(--th-tx-rgb), 0.08);
	border-color: rgba(var(--th-tx-rgb), 0.14);
}

.slip-num-text {
	color: var(--th-accent);
	font-size: 24rpx;
	font-weight: 900;
	line-height: 1;
}

.slip-num-ball.is-placeholder .slip-num-text {
	color: rgba(var(--th-tx-rgb), 0.45);
}

.slip-type-badge-wrap {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	margin-bottom: 8rpx;
	row-gap: 6rpx;
}

.slip-type-bet-items {
	display: flex;
	flex-wrap: wrap;
	gap: 6rpx;
}

.slip-type-bet-item {
	display: inline-flex;
	align-items: center;
	min-height: 32rpx;
	max-width: 100%;
	padding: 2rpx 10rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.25);
	border-radius: 6rpx;
	background: rgba(var(--th-accent-rgb), 0.08);
	color: rgba(var(--th-accent-rgb), 0.9);
	font-size: 19rpx;
	font-weight: 800;
	line-height: 1.3;
	box-sizing: border-box;
	white-space: normal;
	word-break: break-word;
}

.slip-pos-tag {
	border-color: rgba(var(--th-blue-7-rgb), 0.36);
	background: rgba(var(--th-blue-7-rgb), 0.18);
	color: var(--th-blue-2);
}

.slip-dtuo-dan {
	border-color: rgba(var(--th-danger-rgb), 0.42);
	background: rgba(var(--th-danger-rgb), 0.14);
	color: #ff7b7b;
}

.slip-dtuo-tuo {
	border-color: rgba(var(--th-accent-rgb), 0.38);
	background: rgba(var(--th-accent-rgb), 0.12);
	color: var(--th-accent-6);
}

.slip-dan-tag {
	--dan-color: var(--th-accent);
	--dan-bg: rgba(var(--th-accent-rgb), 0.1);
	border-color: var(--dan-color);
	background: var(--dan-bg);
	color: var(--dan-color);
}

.slip-pair-summary {
	border-color: rgba(174, 105, 255, 0.42);
	background: rgba(174, 105, 255, 0.14);
	color: #c18cff;
}

.slip-straight-summary {
	border-color: rgba(73, 182, 255, 0.42);
	background: rgba(73, 182, 255, 0.14);
	color: #58bdff;
}

.slip-sum-item-key {
	background: rgba(var(--th-accent-rgb), 0.18);
	color: var(--th-accent);
}

.slip-dt-dragon {
	border-color: rgba(var(--th-red-rgb), 0.38);
	background: rgba(var(--th-red-rgb), 0.18);
	color: var(--th-danger);
}

.slip-dt-tiger {
	border-color: rgba(var(--th-blue-4-rgb), 0.38);
	background: rgba(var(--th-blue-4-rgb), 0.18);
	color: var(--th-blue-2);
}

.slip-dt-operator {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 26rpx;
	height: 32rpx;
	color: rgba(var(--th-tx-rgb), 0.76);
	font-size: 25rpx;
	font-weight: 950;
	line-height: 1;
}

.slip-dt-operator.is-dragon {
	color: var(--th-danger);
}

.slip-dt-operator.is-tiger {
	color: var(--th-blue-2);
}

.slip-dt-operator.is-tie {
	color: var(--th-gold-deep);
}

.slip-prize-wrap {
	display: flex;
	flex-direction: column;
	gap: 4rpx;
}

.slip-prize-top {
	display: flex;
	align-items: center;
	gap: 8rpx;
}

.slip-prize-hint,
.slip-prize-detail-text {
	color: rgba(var(--th-tx-rgb), 0.64);
	font-size: 20rpx;
	font-weight: 800;
}

.slip-prize-total {
	color: var(--th-accent);
	font-size: 23rpx;
	font-weight: 900;
}

.slip-mode-label {
	display: block;
	color: rgba(var(--th-tx-rgb), 0.9);
	font-size: 24rpx;
	font-weight: 900;
	line-height: 1.3;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.slip-price {
	color: var(--th-tx);
	font-size: 28rpx;
	font-weight: 900;
}

.slip-mp {
	color: var(--th-accent);
	font-size: 20rpx;
	font-weight: 900;
}

.slip-packs-badge {
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: 34rpx;
	padding: 0 10rpx;
	border-radius: 8rpx;
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.38);
	background: rgba(var(--th-accent-rgb), 0.12);
}

.slip-packs-badge-text {
	color: var(--th-accent);
	font-size: 19rpx;
	font-weight: 900;
}

.badge-locks-split,
.badge-split {
	border-color: rgba(var(--th-accent-rgb), 0.45);
}

.badge-locks-merge,
.badge-merge {
	border-color: rgba(var(--th-blue-3-rgb), 0.38);
	background: rgba(var(--th-blue-3-rgb), 0.12);
}

.badge-locks-merge .slip-packs-badge-text,
.badge-merge .slip-packs-badge-text {
	color: #8fb6ff;
}

.slip-del-btn {
	/* 悬浮在注单卡右上角，允许溢出卡片边界 */
	position: absolute;
	top: -12rpx;
	right: -12rpx;
	z-index: 3;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 38rpx;
	height: 38rpx;
	border-radius: 50%;
	background: #22303e;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.3);
	box-shadow: 0 4rpx 12rpx rgba(var(--th-shadow-rgb), 0.35);
}

.slip-packs-expand-row {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 8rpx;
	width: 100%;
	margin-top: 14rpx;
	padding-top: 12rpx;
	border-top: 1rpx solid rgba(var(--th-tx-rgb), 0.08);
}

.slip-packs-expand-text {
	color: rgba(var(--th-tx-rgb), 0.62);
	font-size: 21rpx;
	font-weight: 800;
}

.slip-packs-breakdown {
	display: flex;
	flex-wrap: wrap;
	gap: 8rpx;
	width: 100%;
	margin-top: 14rpx;
}

.slip-packs-breakdown-item {
	display: flex;
	flex-direction: column;
	gap: 4rpx;
	min-width: 122rpx;
	max-width: calc(50% - 4rpx);
	padding: 7rpx 10rpx;
	border-radius: 8rpx;
	background: rgba(var(--th-blue-3-rgb), 0.1);
	border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.18);
}

.slip-packs-breakdown-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8rpx;
	width: 100%;
}

.slip-packs-chip-label,
.slip-packs-chip-qty {
	color: rgba(var(--th-tx-rgb), 0.74);
	font-size: 19rpx;
	font-weight: 800;
	line-height: 1.15;
}

.slip-packs-chip-qty {
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: 22rpx;
	text-align: center;
	color: rgba(var(--th-tx-rgb), 0.82);
}

.slip-packs-chip-number {
	color: #d9e6f3;
	font-size: 19rpx;
	font-weight: 900;
	letter-spacing: 2rpx;
	line-height: 1.2;
	word-break: break-all;
}

.slip-locks-grid {
	width: 100%;
	max-height: 260rpx;
	overflow: hidden;
	margin-top: 14rpx;
}

.slip-locks-row {
	display: flex;
	gap: 8rpx;
	width: 100%;
	margin-bottom: 8rpx;
}

.slip-locks-row.is-unpos .slip-locks-chip {
	flex-basis: calc((100% - 16rpx) / 3);
	min-height: 42rpx;
	height: auto;
	padding: 5rpx 7rpx;
}

.slip-locks-chip {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 0 0 calc((100% - 32rpx) / 5);
	min-width: 0;
	height: 44rpx;
	border-radius: 8rpx;
	background: rgba(var(--th-blue-3-rgb), 0.1);
	border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.18);
	box-sizing: border-box;
}

.slip-locks-digit {
	color: rgba(var(--th-tx-rgb), 0.78);
	font-size: 21rpx;
	font-weight: 900;
}

.slip-locks-unpos-text {
	color: rgba(var(--th-tx-rgb), 0.84);
	font-size: 20rpx;
	font-weight: 900;
	white-space: nowrap;
}

.bottom-space {
	height: calc(env(safe-area-inset-bottom) + 220rpx);
}

/* ===== 提交成功后的继续生成提示 ===== */
.continue-prompt {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 10rpx;
	padding: 44rpx 24rpx 40rpx;
	animation: continuePromptIn 260ms cubic-bezier(0.22, 0.78, 0.3, 1) both;
}

.continue-prompt-badge {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 84rpx;
	height: 84rpx;
	margin-bottom: 6rpx;
	border-radius: 50%;
	background: var(--th-white);
	box-shadow: 0 8rpx 22rpx rgba(var(--th-shadow-rgb), 0.28), 0 0 24rpx rgba(var(--th-accent-rgb), 0.3);
}

.continue-prompt-title {
	color: var(--th-tx);
	font-size: 30rpx;
	font-weight: 900;
	line-height: 1.2;
}

.continue-prompt-desc {
	color: rgba(var(--th-tx-rgb), 0.66);
	font-size: 23rpx;
	font-weight: 700;
	line-height: 1.3;
}

.continue-prompt-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10rpx;
	min-width: 300rpx;
	height: 76rpx;
	margin-top: 18rpx;
	padding: 0 44rpx;
	border-radius: 999rpx;
	background: linear-gradient(180deg, #19d96e 0%, #0eb75a 100%);
	box-shadow: 0 10rpx 26rpx rgba(var(--th-accent-rgb), 0.22);
}

.continue-prompt-btn text {
	color: var(--th-tx-strong);
	font-size: 27rpx;
	font-weight: 900;
	line-height: 1;
}

.continue-prompt-btn:active {
	opacity: 0.82;
}

@keyframes continuePromptIn {
	from { opacity: 0; transform: translateY(14rpx) scale(0.98); }
	to { opacity: 1; transform: translateY(0) scale(1); }
}

/* ===== 提交成功轻反馈（与 Step2 同款）===== */
.success-toast {
	position: fixed;
	z-index: 220;
	top: calc(128rpx + env(safe-area-inset-top));
	left: 50%;
	display: flex;
	align-items: center;
	gap: 16rpx;
	max-width: 82vw;
	padding: 16rpx 30rpx 16rpx 16rpx;
	border: 1rpx solid rgba(255, 255, 255, 0.22);
	border-radius: 999rpx;
	background: linear-gradient(160deg, #17d06c, #0c9c4e);
	box-shadow:
		0 14rpx 34rpx rgba(var(--th-shadow-rgb), 0.42),
		0 0 26rpx rgba(var(--th-accent-rgb), 0.35),
		inset 0 1rpx 0 rgba(255, 255, 255, 0.28);
	pointer-events: none;
	animation: successToastLife 2000ms ease both;
	transform: translateX(-50%);
}

.success-toast-badge {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	width: 52rpx;
	height: 52rpx;
	border-radius: 50%;
	background: var(--th-white);
	box-shadow: 0 4rpx 12rpx rgba(var(--th-shadow-rgb), 0.18);
}

.success-toast-copy {
	display: flex;
	flex-direction: column;
	gap: 4rpx;
	min-width: 0;
}

/* 底色是写死的绿色渐变，文字不能用跟随主题的变量：浅色主题下会变成深色字压在绿底上 */
.success-toast-title {
	color: #ffffff;
	font-size: 26rpx;
	font-weight: 900;
	line-height: 1.15;
	white-space: nowrap;
}

.success-toast-sub {
	color: rgba(255, 255, 255, 0.92);
	font-size: 21rpx;
	font-weight: 700;
	line-height: 1.15;
	white-space: nowrap;
}

@keyframes successToastLife {
	0% { opacity: 0; transform: translateX(-50%) translateY(-14rpx) scale(0.96); }
	9% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
	86% { opacity: 1; }
	100% { opacity: 0; }
}

/* 倒计时边框：conic 扫掠角度从满圈匀速消减到 0 */
@property --vb-sweep {
	syntax: '<angle>';
	inherits: false;
	initial-value: 360deg;
}

.view-bets-float {
	position: fixed;
	z-index: 219;
	left: 50%;
	bottom: calc(146rpx + env(safe-area-inset-bottom));
	padding: 4rpx;
	border-radius: 999rpx;
	background: conic-gradient(from 0deg, var(--th-accent) var(--vb-sweep), rgba(var(--th-accent-rgb), 0.1) 0deg);
	box-shadow: 0 12rpx 30rpx rgba(var(--th-shadow-rgb), 0.5), 0 0 20rpx rgba(var(--th-accent-rgb), 0.24);
	transform: translateX(-50%);
	animation:
		viewBetsLife 4200ms ease both,
		viewBetsSweep 3600ms linear 300ms both;
}

.view-bets-inner {
	display: flex;
	align-items: center;
	gap: 10rpx;
	padding: 17rpx 40rpx;
	border-radius: 999rpx;
	background: linear-gradient(180deg, var(--th-dk-0e2b1c) 0%, var(--th-dk-081810) 100%);
	box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.07);
}

.view-bets-inner text {
	color: #2ee27f;
	font-size: 24rpx;
	font-weight: 900;
	line-height: 1;
	letter-spacing: 0.5rpx;
	white-space: nowrap;
}

@keyframes viewBetsSweep {
	from { --vb-sweep: 360deg; }
	to { --vb-sweep: 0deg; }
}

@keyframes viewBetsLife {
	0% { opacity: 0; transform: translateX(-50%) translateY(16rpx) scale(0.94); }
	6% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
	93% { opacity: 1; }
	100% { opacity: 0; transform: translateX(-50%) translateY(8rpx) scale(0.97); }
}

.bottom-bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 12;
	display: flex;
	flex-direction: column;
	gap: 12rpx;
	padding: 16rpx 20rpx calc(env(safe-area-inset-bottom) + 16rpx);
	background: #0a0a0a;
	border-top: 1rpx solid rgba(212, 175, 55, 0.28);
}

.bottom-add-slip-wrap {
	width: 100%;
}

.add-slip-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 12rpx;
	width: 100%;
	height: 66rpx;
	border-radius: 14rpx;
	background: linear-gradient(180deg, #19d96e 0%, #0eb75a 100%);
	color: var(--th-tx-strong);
	font-size: 27rpx;
	font-weight: 900;
	box-shadow: 0 10rpx 24rpx rgba(var(--th-accent-rgb), 0.18);
}

.add-slip-btn-sep {
	color: rgba(var(--th-ink-rgb), 0.68);
}

.add-slip-btn-amount {
	color: var(--th-tx-strong);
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
	color: rgba(246, 217, 138, 0.62);
	font-size: 20rpx;
	font-weight: 700;
	line-height: 1;
}

.bottom-num {
	color: #f6d98a;
	font-size: 32rpx;
	font-weight: 800;
	line-height: 1.1;
}

.bottom-num.is-amount {
	color: #fff6d8;
}

.play-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 0 0 220rpx;
	border-radius: 16rpx;
	background: linear-gradient(180deg, #f0d27a 0%, #d4af37 52%, #b8922b 100%);
	color: #1a1408;
	font-size: 32rpx;
	font-weight: 900;
	box-shadow: 0 8rpx 20rpx rgba(212, 175, 55, 0.22);
}

.play-btn.disabled {
	border: 1rpx solid rgba(212, 175, 55, 0.28);
	background: linear-gradient(180deg, rgba(240, 210, 122, 0.22), rgba(184, 146, 43, 0.16));
	color: rgba(246, 217, 138, 0.55);
	box-shadow: none;
}

.play-count {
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

.sheet-mask {
	position: fixed;
	inset: 0;
	z-index: 100;
	display: flex;
	align-items: flex-end;
	background: rgba(0, 0, 0, 0.68);
}

.modal-mask {
	position: fixed;
	inset: 0;
	z-index: 100;
	background: rgba(0, 0, 0, 0.6);
	display: flex;
	align-items: flex-end;
}

.bottom-sheet-mask {
	animation: bottomSheetMaskIn 280ms ease both;
	/* 弹层打开时，遮罩/面板非滚动区域的滑动手势不再传导给底下的页面滚动；
	   面板内的 scroll-view 是独立滚动容器，不受此限制 */
	touch-action: none;
}

.bottom-sheet-mask .bottom-sheet-panel :deep(.uni-scroll-view) {
	overscroll-behavior-y: contain;
}

.bottom-sheet-mask .bottom-sheet-panel {
	animation: bottomSheetIn 280ms cubic-bezier(0.22, 0.78, 0.3, 1) both;
	will-change: transform;
}

.bottom-sheet-mask.is-closing {
	pointer-events: none;
	animation: bottomSheetMaskOut 240ms ease both;
}

.bottom-sheet-mask.is-closing .bottom-sheet-panel {
	animation: bottomSheetOut 240ms cubic-bezier(0.4, 0, 1, 1) both;
}

@keyframes bottomSheetMaskIn {
	from { opacity: 0; }
	to { opacity: 1; }
}

@keyframes bottomSheetMaskOut {
	from { opacity: 1; }
	to { opacity: 0; }
}

@keyframes bottomSheetIn {
	from { transform: translate3d(0, 100%, 0); }
	to { transform: translate3d(0, 0, 0); }
}

@keyframes bottomSheetOut {
	from { transform: translate3d(0, 0, 0); }
	to { transform: translate3d(0, 100%, 0); }
}

.mode-sheet,
.info-sheet {
	position: relative;
	width: 100%;
	max-height: 86vh;
	background: var(--th-card);
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.18);
	border-bottom: none;
	border-radius: 24rpx 24rpx 0 0;
	overflow: hidden;
}

.sheet-handle {
	width: 88rpx;
	height: 6rpx;
	margin: 18rpx auto 26rpx;
	border-radius: 999rpx;
	background: rgba(var(--th-tx-rgb), 0.18);
}

.mp-info-handle {
	width: 64rpx;
	height: 6rpx;
	border-radius: 999rpx;
	background: rgba(var(--th-ink-rgb), 0.18);
	margin: 20rpx auto 0;
	flex-shrink: 0;
}

.sheet-title-row {
	display: grid;
	grid-template-columns: 1fr auto 1fr;
	align-items: center;
	gap: 10rpx;
	padding: 0 20rpx;
	margin-bottom: 28rpx;
}

.mode-sheet-close {
	position: absolute;
	top: 8rpx;
	right: 24rpx;
	z-index: 3;
	padding: 8rpx;
}

.mode-sheet .sheet-handle {
	margin-bottom: 62rpx;
}

.sheet-title {
	display: block;
	text-align: center;
	color: var(--th-tx);
	font-size: 28rpx;
	font-weight: 900;
}

.sheet-rule-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	justify-self: end;
	gap: 6rpx;
	min-width: 116rpx;
	height: 42rpx;
	padding: 0 14rpx;
	border-radius: 999rpx;
	box-sizing: border-box;
  font-weight: 0;
}

.sheet-rule-btn text {
	color: var(--th-accent);
	font-size: 24rpx;
}

.sheet-tabs {
	display: flex;
	gap: 4rpx;
	margin: 0 28rpx 20rpx;
	padding: 6rpx;
	border: 1rpx solid rgba(var(--th-steel-rgb), 0.18);
	border-radius: 16rpx;
	background: rgba(var(--th-dk-040d15-rgb), 0.48);
}

.sheet-tab {
	position: relative;
	flex: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	height: 58rpx;
	border: 1rpx solid transparent;
	border-radius: 11rpx;
	background: transparent;
	color: rgba(var(--th-tx-rgb), 0.62);
	font-size: 25rpx;
	font-weight: 800;
}

.sheet-tab.active {
	background: rgba(var(--th-accent-rgb), 0.2);
	border-color: rgba(var(--th-accent-rgb), 0.48);
	color: var(--th-accent);
}

.mode-top-hot {
	position: absolute;
	top: -8rpx;
	right: 12rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	height: 32rpx;
	padding: 0 18rpx;
	border-radius: 999rpx;
	background: linear-gradient(135deg, #ff7a4d, #ff3f6d);
}

.mode-top-hot-text {
	color: var(--th-tx-strong);
	font-size: 18rpx;
	font-weight: 950;
	line-height: 1;
}

.mode-list {
	max-height: 68vh;
	border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	overflow: hidden;
}

.mode-list-content {
	width: 100%;
}

.mode-list-content.slide-from-right {
	animation: modeListFromRight 340ms cubic-bezier(0.22, 0.72, 0.26, 1) both;
}

.mode-list-content.slide-from-left {
	animation: modeListFromLeft 340ms cubic-bezier(0.22, 0.72, 0.26, 1) both;
}

@keyframes modeListFromRight {
	from { transform: translate3d(12%, 0, 0); opacity: 0.2; }
	to { transform: translate3d(0, 0, 0); opacity: 1; }
}

@keyframes modeListFromLeft {
	from { transform: translate3d(-12%, 0, 0); opacity: 0.2; }
	to { transform: translate3d(0, 0, 0); opacity: 1; }
}

.mode-list-top-anchor {
	width: 100%;
	height: 1rpx;
}

.mode-section {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 76rpx;
	padding: 0 36rpx;
	color: rgba(var(--th-tx-rgb), 0.74);
	font-size: 25rpx;
}

.section-help {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 40rpx;
	height: 40rpx;
	border-radius: 50%;
	border: 3rpx solid var(--th-accent);
	color: var(--th-accent);
	font-weight: 900;
}

.mode-option {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 20rpx;
	min-height: 94rpx;
	padding: 14rpx 36rpx;
  background: rgba(var(--th-ink-rgb), 0.03);
	border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12);
	box-sizing: border-box;
}

.mode-text {
	display: flex;
	flex-direction: column;
	gap: 6rpx;
	min-width: 0;
}

.mode-title {
	color: var(--th-tx-soft-2);
	font-size: 27rpx;
	font-weight: 600;
}

.mode-desc {
	color: rgba(var(--th-tx-rgb), 0.68);
	font-size: 22rpx;
	line-height: 1.3;
}

.mode-radio {
	flex: 0 0 38rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 38rpx;
	height: 38rpx;
	min-width: 38rpx;
	min-height: 38rpx;
	max-width: 38rpx;
	max-height: 38rpx;
	padding: 0;
	border: 5rpx solid #11c657;
	border-radius: 50%;
	box-sizing: border-box;
	line-height: 0;
	overflow: hidden;
}

.mode-radio.active {
	background: var(--th-accent);
}

.position-help-sheet {
	width: 100%;
	padding: 0 28rpx calc(env(safe-area-inset-bottom) + 28rpx);
	box-sizing: border-box;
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

.position-help-tip {
	display: flex;
	align-items: center;
	gap: 16rpx;
	margin: 0 0 16rpx;
	padding: 18rpx 20rpx;
	border-radius: 16rpx;
	background: linear-gradient(90deg, rgba(var(--th-accent-rgb), 0.11), rgba(var(--th-dk-07181e-rgb), 0.72));
	border: 1rpx solid rgba(var(--th-accent-rgb), 0.26);
	box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.04);
}

.position-help-tip-icon {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 42rpx;
	height: 42rpx;
	border-radius: 50%;
	flex-shrink: 0;
}

.position-help-tip-emoji {
	font-size: 35rpx;
	line-height: 1;
}

.position-help-tip-copy {
	display: flex;
	flex-direction: column;
	gap: 2rpx;
	min-width: 0;
}

.position-help-tip-title {
	color: rgba(45, 241, 132, 0.96);
	font-size: 22rpx;
	font-weight: 850;
	line-height: 1.25;
}

.position-help-tip-text {
	color: rgb(242 245 248 / 0.84);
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

.mp-info-sheet {
	position: relative;
	width: 100%;
	height: 86vh;
	border-radius: 32rpx 32rpx 0 0;
	background: var(--th-card);
	border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
	display: flex;
	flex-direction: column;
}

@keyframes sheetUp {
	from {
		transform: translateY(100%);
		opacity: 0;
	}
	to {
		transform: translateY(0);
		opacity: 1;
	}
}

@keyframes mpSheetUp {
	from {
		transform: translateY(100%);
		opacity: 0.72;
	}
	to {
		transform: translateY(0);
		opacity: 1;
	}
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
	border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	border-radius: 20rpx;
	padding: 28rpx;
}

.info-sheet {
	padding: 0 30rpx calc(env(safe-area-inset-bottom) + 32rpx);
	box-sizing: border-box;
}

.info-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	color: var(--th-tx);
	font-size: 30rpx;
	font-weight: 900;
	margin-bottom: 24rpx;
}

.info-text {
	display: block;
	color: rgba(var(--th-tx-rgb), 0.7);
	font-size: 27rpx;
	line-height: 1.55;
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

</style>
