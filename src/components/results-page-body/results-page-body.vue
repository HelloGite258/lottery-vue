<template>
	<view :class="['results-page', { 'is-pc': variant === 'pc' }]">
		<view class="page-bg"></view>

		<component :is="isPc ? 'view' : 'scroll-view'" class="content-scroll" :class="{ 'content-scroll-pc': isPc }" scroll-y>
			<view class="page-content">
				<view v-if="!isPc" class="tabs-shell">
					<scroll-view scroll-x class="tabs-scroll" :show-scrollbar="false">
						<view class="result-tabs">
							<view
								v-for="tab in tabs"
								:key="tab.key"
								:class="['result-tab', { 'is-active': activeTab === tab.key }]"
								@tap="switchResultTab(tab.key)"
							>
								<text>{{ tab.label }}</text>
							</view>
						</view>
					</scroll-view>
				</view>

				<view v-if="isPc" class="tab-panel pc-unified-page">
					<view class="pc-main-grid">
						<section class="pc-surface pc-schedule-panel">
							<view class="pc-panel-head">
								<text class="pc-panel-title">{{ $t('pc.results.tabs.overviewHint') }}</text>
							</view>

							<view class="pc-date-tabs-rail">
								<view
									:class="['pc-date-tabs-nav', 'prev', { disabled: !pcDateTabsCanScrollPrev }]"
									@click="scrollPcDateTabsByStep(-1)"
								>
									<uni-icons type="left" size="14" color="var(--th-tx-soft)"></uni-icons>
								</view>
								<view
									ref="pcDateTabsScroll"
									class="pc-date-tabs-scroll"
									@scroll="onPcDateTabsScroll"
								>
									<view class="pc-date-tabs">
										<view
											v-for="item in pcDateTabs"
											:id="getPcDateTabDomId(item.value)"
											:key="'pc-date-tab-' + item.value"
											:class="['pc-date-tab', { active: item.value === selectedDate, today: item.value === maxSelectableDate }]"
											@click="onPcDateTabClick(item.value, $event)"
										>
											<text class="pc-date-tab-main">{{ item.tabMain }}</text>
											<text class="pc-date-tab-sub">{{ item.tabSub }}</text>
										</view>
									</view>
								</view>
								<view
									:class="['pc-date-tabs-nav', 'next', { disabled: !pcDateTabsCanScrollNext }]"
									@click="scrollPcDateTabsByStep(1)"
								>
									<uni-icons type="right" size="14" color="var(--th-tx-soft)"></uni-icons>
								</view>
							</view>

							<view class="draw-list pc-draw-list">
								<view
									v-for="draw in draws"
									:key="draw.id"
									:class="['draw-card', { 'is-expanded': isDrawOpen(draw.id) }]"
								>
									<view class="draw-main" @tap="toggleDraw(draw.id)">
										<view class="draw-info">
											<text class="draw-name">{{ draw.name }}</text>
											<text class="draw-issue">#{{ draw.issue }}</text>
										</view>
										<view class="draw-time-wrap">
											<view class="draw-time-top">
												<text class="draw-time">{{ draw.time }}</text>
												<view :class="['status-pill', 'status-' + draw.status]">
													<text class="status-dot"></text>
													<text>{{ getStatusText(draw.status) }}</text>
												</view>
											</view>
											<view v-if="draw.resultNumbers && draw.resultNumbers.length" class="draw-result-inline">
												<text v-for="(num, numIndex) in draw.resultNumbers" :key="`${draw.id}-inline-${numIndex}`" class="draw-result-num">{{ num }}</text>
												<text class="draw-result-mp-label">MP</text>
												<text v-if="draw.resultMp" class="draw-result-mp is-win">&#10003;</text>
												<text v-else class="draw-result-mp is-lose">&#215;</text>
											</view>
										</view>
										<uni-icons :type="isDrawOpen(draw.id) ? 'up' : 'down'" size="16" color="var(--th-tx-muted)"></uni-icons>
									</view>

									<view v-if="isDrawOpen(draw.id)" class="draw-detail">
										<view class="detail-tabs">
											<view
												v-for="item in periodStatTabs"
												:key="item.key"
												:class="['detail-tab', { 'is-active': getDetailView(draw.id) === item.key }]"
												@tap.stop="setDetailView(draw.id, item.key)"
											>
												<text>{{ item.label }}</text>
											</view>
										</view>

										<view v-if="isPeriodStatLoading(draw)" class="period-stat-state">
											<text>{{ $t('pc.results.periodStatLoading') }}</text>
										</view>
										<view v-else-if="!getActivePeriodStatList(draw).length" class="period-stat-state">
											<text>{{ getPeriodStatEmptyText(draw) }}</text>
										</view>
										<view v-else class="period-stat-list">
											<view
												v-for="(item, statIndex) in getActivePeriodStatList(draw)"
												:key="`${draw.id}-${getDetailView(draw.id)}-${item.gameCode}`"
												class="period-stat-row"
												:style="getPeriodStatEnterStyle(statIndex)"
											>
												<view class="period-stat-copy">
													<text class="period-stat-name">{{ getGameCodeText(item.gameCode) }}</text>
												</view>
												<view class="period-stat-values">
													<text class="period-stat-count">{{ $t('pc.results.winCountLabel', { count: Number(item.winCount || 0) }) }}</text>
												</view>
											</view>
										</view>
									</view>
								</view>
								<view v-if="!drawScheduleLoading && !draws.length" class="empty-result">
									<text class="empty-title">{{ $t('resultsPage.emptyTitle') }}</text>
									<text class="empty-desc">{{ $t('resultsPage.emptyDesc') }}</text>
								</view>
							</view>
						</section>

					</view>

					<view class="pc-surface pc-stats-shell">
						<view class="pc-stats-tabs">
							<view
								v-for="tab in pcStatsTabs"
								:key="tab.key"
								:class="['pc-stats-tab', { 'is-active': pcStatsTab === tab.key }]"
								@tap="pcStatsTab = tab.key"
							>
								<text>{{ tab.label }}</text>
							</view>
						</view>

						<section v-if="pcStatsTab === 'analysis'" :class="['pc-analysis-panel', { 'filter-layer-open': pcFilterOpen }]">
							<view class="pc-analysis-head">
								<view class="pc-panel-title-wrap">
									<view class="pc-panel-title-icon" aria-hidden="true">
										<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
											<rect x="4" y="12" width="3.5" height="8" rx="1.2" fill="#10d65e"/>
											<rect x="10.25" y="8" width="3.5" height="12" rx="1.2" fill="#10d65e" fill-opacity="0.82"/>
											<rect x="16.5" y="5" width="3.5" height="15" rx="1.2" fill="#10d65e" fill-opacity="0.64"/>
										</svg>
									</view>
									<text class="pc-panel-title">{{ $t('pc.results.tabs.analysis') }}</text>
								</view>
								<view v-if="pcFilterOpen" class="pc-select-dismiss" @click="closePcFilter"></view>
								<view class="pc-select-filter" :class="{ 'is-open': pcFilterOpen }">
									<view class="pc-select-wrap">
										<view
											:class="['filter-pill', 'pc-select-face', { 'is-open': pcFilterOpen === 'matches' }]"
											@click.stop="togglePcFilter('matches')"
										>
											<text class="pc-select-label">{{ selectedMatchesName }}</text>
											<uni-icons
												:type="pcFilterOpen === 'matches' ? 'up' : 'down'"
												size="13"
												color="var(--th-tx-muted)"
											></uni-icons>
										</view>
										<view v-if="pcFilterOpen === 'matches'" class="pc-select-dropdown">
											<view
												v-for="option in matchesFilterOptions"
												:key="'pc-match-' + option.value"
												:class="['pc-select-option', { active: option.value === selectedProduckIndex }]"
												@click.stop="applyPcFilter('matches', option.value)"
											>
												<text>{{ option.label }}</text>
												<uni-icons
													v-if="option.value === selectedProduckIndex"
													type="checkmarkempty"
													size="14"
													color="var(--th-accent)"
												></uni-icons>
											</view>
										</view>
									</view>
									<view class="pc-select-wrap compact">
										<view
											:class="['filter-pill', 'compact', 'pc-select-face', { 'is-open': pcFilterOpen === 'size' }]"
											@click.stop="togglePcFilter('size')"
										>
											<text class="pc-select-label">{{ $t('pc.results.issuesCount', { count: selectedTrendSize }) }}</text>
											<uni-icons
												:type="pcFilterOpen === 'size' ? 'up' : 'down'"
												size="13"
												color="var(--th-tx-muted)"
											></uni-icons>
										</view>
										<view v-if="pcFilterOpen === 'size'" class="pc-select-dropdown">
											<view
												v-for="option in sizeFilterOptions"
												:key="'pc-size-' + option.value"
												:class="['pc-select-option', { active: option.value === selectedTrendSizeIndex }]"
												@click.stop="applyPcFilter('size', option.value)"
											>
												<text>{{ option.label }}</text>
												<uni-icons
													v-if="option.value === selectedTrendSizeIndex"
													type="checkmarkempty"
													size="14"
													color="var(--th-accent)"
												></uni-icons>
											</view>
										</view>
									</view>
								</view>
							</view>
							<view v-if="numberTrendLoading" class="trend-loading">{{ $t('pc.results.trendLoading') }}</view>
							<template v-else>
							<view class="analysis-summary pc-analysis-summary">
								<view class="analysis-summary-card">
									<text class="summary-label">{{ $t('pc.results.sampleScope') }}</text>
									<text class="summary-value is-green">{{ $t('pc.results.recentIssues', { count: selectedTrendSize }) }}</text>
									<text class="summary-sub block">{{ trendSampleText }}</text>
								</view>
								<view class="analysis-summary-card">
									<text class="summary-label">{{ $t('pc.results.expectedLabel') }}</text>
									<text class="summary-value is-green">{{ $t('pc.results.expectedCount', { count: trendExpectedCount }) }}</text>
									<text class="summary-sub block">{{ $t('pc.results.perNumberShort') }}</text>
								</view>
								<view class="analysis-summary-card">
									<text class="summary-label">{{ $t('pc.results.lastDraw') }}</text>
									<view class="summary-balls">
										<text
											v-for="(num, idx) in latestTrendNumbers"
											:key="`pc-latest-${idx}`"
											:class="['summary-ball', getSummaryBallTone(num)]"
										>{{ num }}</text>
									</view>
								</view>
								<view class="analysis-summary-card">
									<text class="summary-label">{{ $t('pc.results.parityLabel') }}</text>
									<text class="summary-value is-parity">{{ parityRatioText }}</text>
									<text class="summary-sub block">{{ $t('pc.results.paritySub') }}</text>
								</view>
								<view class="analysis-summary-card">
									<text class="summary-label">{{ $t('pc.results.sizeLabel') }}</text>
									<text class="summary-value is-size">{{ sizeRatioText }}</text>
									<text class="summary-sub block">{{ $t('pc.results.sizeSub') }}</text>
								</view>
							</view>
							<view class="analysis-toolbar pc-analysis-toolbar">
								<view class="analysis-sort">
									<view :class="['analysis-sort-btn', { active: analysisSortMode === 'number' }]" @tap="analysisSortMode = 'number'">
										<text class="analysis-sort-icon">#</text>
										<text>{{ $t('pc.results.sortByNumber') }}</text>
									</view>
									<view :class="['analysis-sort-btn', { active: analysisSortMode === 'heat' }]" @tap="analysisSortMode = 'heat'">
										<text class="analysis-sort-icon">🔥</text>
										<text>{{ $t('pc.results.sortByHeat') }}</text>
									</view>
								</view>
								<view class="analysis-legend">
									<view class="analysis-legend-dot"></view>
									<text>{{ $t('pc.results.analysisLegendCold') }}</text>
								</view>
							</view>
							<view class="analysis-grid enhanced pc-analysis-grid">
								<view
									v-for="item in sortedNumberStats"
									:key="item.num"
									:class="['analysis-card', 'pc-analysis-card', item.tone, { expanded: expandedAnalysisDigit === item.num }]"
									@tap="toggleAnalysisDigit(item.num)"
								>
									<view class="analysis-card-head">
										<text class="analysis-num">{{ item.num }}</text>
										<text :class="['heat-badge', item.tone]">{{ formatAnalysisBadge(item) }}</text>
									</view>
									<text class="analysis-meta">{{ $t('pc.results.appearMeta', { count: item.count, percent: item.percent }) }}</text>
									<view class="analysis-track">
										<view :class="['analysis-fill', item.tone]" :style="{ width: item.rate + '%' }"></view>
									</view>
									<view class="analysis-card-foot">
										<text :class="['missing-inline', item.tone, { critical: item.isCritical }]">{{ formatAnalysisMissing(item) }}</text>
										<view class="appearance-dots">
											<view
												v-for="(active, dotIndex) in item.appearanceDots"
												:key="`${item.num}-dot-${dotIndex}`"
												:class="['appearance-dot', item.tone, { active }]"
											></view>
										</view>
									</view>
									<view v-if="expandedAnalysisDigit === item.num" class="position-detail" @tap.stop>
										<text class="position-detail-title">{{ $t('pc.results.positionDetailTitle', { num: item.num, count: item.count }) }}</text>
										<view class="position-bars">
											<view v-for="pos in item.positions" :key="`${item.num}-${pos.label}`" class="position-bar-item">
												<text class="position-label">{{ pos.label }}</text>
												<view class="position-bar-track">
													<view class="position-bar-fill" :style="{ height: `${pos.rate}%` }"></view>
												</view>
												<text class="position-count">{{ pos.count }}</text>
											</view>
										</view>
									</view>
								</view>
							</view>
							</template>
						</section>

					<view v-if="numberTrendLoading" class="trend-loading pc-stats-loading">{{ $t('pc.results.trendLoading') }}</view>

					<template v-else>
						<section v-if="pcStatsTab === 'trend'" class="pc-trend-panel pc-stats-section">
							<view class="pc-panel-head">
								<text class="pc-panel-title">{{ $t('pc.results.tabs.trend') }}</text>
								<view class="trend-position-tabs pc-trend-position-tabs">
									<view
										v-for="item in trendPositionOptions"
										:key="item.key"
										:class="['trend-position-tab', { active: activeTrendPosition === item.key }]"
										@tap="activeTrendPosition = item.key"
									>
										{{ item.label }}
									</view>
								</view>
							</view>
							<view class="trend-table-zone">
								<scroll-view scroll-y class="trend-y-scroll trend-y-scroll-pc" :show-scrollbar="false">
									<view class="trend-scroll trend-scroll-pc">
										<view :class="['trend-table', { 'position-mode': activeTrendPosition !== 'all' }]">
											<view class="trend-head">
												<text class="trend-issue">{{ $t('pc.results.trendIssue') }}</text>
												<view v-for="num in trendColumns" :key="num" :class="['trend-cell', 'head', { 'big-zone': Number(num) >= 5 }]">{{ num }}</view>
											</view>
											<view v-for="row in trendRows" :key="row.key" :class="['trend-row', { latest: row.isLatest }]">
												<text class="trend-issue">{{ row.issue }}</text>
												<view
													v-for="cell in row.cells"
													:key="cell.num"
													:class="['trend-cell', { hit: cell.hit, missing: !cell.hit, critical: cell.critical, 'big-zone': Number(cell.num) >= 5 }]"
												>
													<template v-if="cell.hit">
														<view :class="['trend-point', { 'mp-miss': cell.num === '×' }]">{{ cell.num }}</view>
														<view v-if="cell.lineStyle" class="trend-line-segment" :style="cell.lineStyle"></view>
													</template>
													<text v-else class="trend-missing-text">{{ cell.missing }}</text>
												</view>
											</view>
										</view>
									</view>
								</scroll-view>
								<view class="trend-foot-scroll trend-foot-scroll-pc">
									<view class="trend-foot-table">
										<view v-for="stat in trendColumnStats" :key="stat.key" class="trend-foot-row">
											<text class="trend-issue foot">{{ stat.label }}</text>
											<text v-for="cell in stat.cells" :key="`${stat.key}-${cell.num}`" :class="['trend-cell', 'foot', { critical: cell.critical, 'big-zone': Number(cell.num) >= 5 }]">{{ cell.value }}</text>
										</view>
									</view>
								</view>
							</view>
						</section>

						<view class="pc-dual-grid">
							<section v-if="pcStatsTab === 'hotCold'" class="pc-stats-section">
								<view class="hot-cold-board pc-hot-cold-board">
								<view class="hot-cold-head">
									<view>
										<text class="hot-cold-title">{{ $t('pc.results.hotColdNumbers') }}</text>
										<text class="hot-cold-desc">{{ $t('pc.results.hotColdBoardDesc') }}</text>
									</view>
									<text class="hot-cold-sample">{{ $t('pc.results.hotColdSample', { count: selectedTrendSize, mean: hotColdMeanText }) }}</text>
								</view>
								<view class="hot-cold-list">
									<view v-for="item in hotColdRanking" :key="item.num" :class="['hot-cold-row', item.tone, item.colorClass, { critical: item.isCritical }]">
										<view :class="['hot-cold-chip', item.colorClass]">{{ item.num }}</view>
										<view class="hot-cold-main">
											<view class="hot-cold-meta">
												<view class="hot-cold-count">
													<text>{{ $t('pc.results.timesShort', { count: item.count }) }}</text>
													<text :class="['hot-cold-diff', item.colorClass]">{{ item.diffValue }}</text>
												</view>
												<text :class="['hot-cold-missing', { critical: item.isCritical }]">{{ $t('pc.results.missingIssues', { count: item.missing }) }}{{ item.isCritical ? ` · ${$t('pc.results.criticalTag')}` : '' }}</text>
											</view>
											<view class="hot-cold-track">
												<view class="hot-cold-fill" :style="{ width: item.barRate + '%' }"></view>
												<view class="hot-cold-mean-line" :style="{ left: item.meanRate + '%' }"></view>
											</view>
										</view>
									</view>
								</view>
								</view>
							</section>

							<section v-if="pcStatsTab === 'absence'" class="pc-stats-section">
								<view class="missing-board pc-missing-board">
								<view class="missing-board-head">
									<view>
										<text class="missing-board-title">{{ $t('pc.results.missingTitle') }}</text>
										<text class="missing-board-desc">{{ $t('pc.results.missingBoardDesc') }}</text>
									</view>
									<text class="missing-board-sort">{{ $t('pc.results.missingSort') }}</text>
								</view>
								<view class="missing-rank-list">
									<view v-for="item in missingRanking" :key="item.num" :class="['missing-rank-row', item.state.key]">
										<view :class="['missing-rank-chip', item.state.key]">{{ item.num }}</view>
										<view class="missing-rank-main">
											<view class="missing-rank-meta">
												<text :class="['missing-state', item.state.key]">{{ item.state.label }}</text>
												<text class="missing-rank-values">{{ $t('pc.results.missingValues', { current: item.missing, avg: item.avg, max: item.max }) }}</text>
											</view>
											<view class="missing-rank-track">
												<view :class="['missing-rank-fill', item.state.key]" :style="{ width: item.rate + '%' }"></view>
												<view class="missing-rank-mean-line" :style="{ left: item.avgRate + '%' }"></view>
											</view>
										</view>
									</view>
								</view>
								</view>
							</section>
						</view>
					</template>
						</view>
				</view>

				<view v-else-if="!isPc && activeTab === 'overview'" :class="['tab-panel', tabDirection]">
					<view class="metric-grid">
						<view class="metric-card">
							<text class="metric-label">{{ $t('resultsPage.opened') }}</text>
							<text class="metric-value green">{{ openedCount }}</text>
						</view>
						<view class="metric-card">
							<text class="metric-label">{{ $t('resultsPage.pending') }}</text>
							<text class="metric-value amber">{{ pendingCount }}</text>
						</view>
						<view class="metric-card">
							<text class="metric-label">{{ $t('resultsPage.todayPrize') }}</text>
							<text class="metric-value">$ {{ formatMoney(todayPrizeTotal) }}</text>
						</view>
					</view>

					<view class="section-head">
						<view>
							<text class="section-title">{{ $t('resultsPage.schedule') }}</text>
						</view>
						<view class="date-switcher">
						<view :class="['date-step', { disabled: !canGoPrevDate }]" @tap="changeDrawDate(-1)">
							<uni-icons type="left" size="14" color="#D4AF37"></uni-icons>
						</view>
						<view class="date-picker-trigger" @tap="openDatePanel">
							<text class="section-date">{{ todayText }}</text>
							<uni-icons type="calendar" size="14" color="#D4AF37"></uni-icons>
						</view>
						<view :class="['date-step', { disabled: !canGoNextDate }]" @tap="changeDrawDate(1)">
							<uni-icons type="right" size="14" color="#D4AF37"></uni-icons>
						</view>
						</view>
					</view>

					<view class="draw-list">
						<view v-for="draw in draws" :key="draw.id" class="draw-card">
							<view class="draw-main" @tap="toggleDraw(draw.id)">
								<view class="draw-info">
									<text class="draw-name">{{ draw.name }}</text>
									<text class="draw-issue">#{{ draw.issue }}</text>
								</view>
								<view class="draw-time-wrap">
									<view class="draw-time-top">
										<text class="draw-time">{{ draw.time }}</text>
										<view :class="['status-pill', 'status-' + draw.status]">
											<text class="status-dot"></text>
											<text>{{ getStatusText(draw.status) }}</text>
										</view>
									</view>
									<view v-if="draw.resultNumbers && draw.resultNumbers.length" class="draw-result-inline">
										<text v-for="(num, numIndex) in draw.resultNumbers" :key="`${draw.id}-inline-${numIndex}`" class="draw-result-num">{{ num }}</text>
										<text class="draw-result-mp-label">MP</text>
										<text v-if="draw.resultMp" class="draw-result-mp is-win">&#10003;</text>
										<text v-else class="draw-result-mp is-lose">&#215;</text>
									</view>
								</view>
								<uni-icons :type="isDrawOpen(draw.id) ? 'up' : 'down'" size="16" color="var(--th-tx-muted)"></uni-icons>
							</view>

							<view v-if="isDrawOpen(draw.id)" class="draw-detail">
								<view class="detail-tabs">
									<view
										v-for="item in periodStatTabs"
										:key="item.key"
										:class="['detail-tab', { 'is-active': getDetailView(draw.id) === item.key }]"
										@tap.stop="setDetailView(draw.id, item.key)"
									>
										<text>{{ item.label }}</text>
									</view>
								</view>

								<view v-if="isPeriodStatLoading(draw)" class="period-stat-state">
									<text>{{ $t('resultsPage.loadingStats') }}</text>
								</view>
								<view v-else-if="!getActivePeriodStatList(draw).length" class="period-stat-state">
									<text>{{ getPeriodStatEmptyText(draw) }}</text>
								</view>
								<view v-else class="period-stat-list">
									<view
										v-for="(item, statIndex) in getActivePeriodStatList(draw)"
										:key="`${draw.id}-${getDetailView(draw.id)}-${item.gameCode}`"
										class="period-stat-row"
										:style="getPeriodStatEnterStyle(statIndex)"
									>
										<view class="period-stat-copy">
											<text class="period-stat-name">{{ getGameCodeText(item.gameCode) }}</text>
										</view>
										<view class="period-stat-values">
											<text class="period-stat-count">{{ $t('resultsPage.winCount', { count: Number(item.winCount || 0) }) }}</text>
											<text class="period-stat-amount">$ {{ formatMoney(item.winAmount) }}</text>
										</view>
									</view>
								</view>
							</view>
						</view>
						<view v-if="!drawScheduleLoading && !draws.length" class="empty-result">
							<text class="empty-title">暂无赛程结果</text>
							<text class="empty-desc">当前日期没有返回开奖数据</text>
						</view>
					</view>
				</view>

				<view v-else-if="!isPc && activeTab === 'analysis'" :class="['tab-panel', tabDirection]">
					<trend-filter-bar
						:is-pc="false"
						:selected-matches-name="selectedMatchesName"
						:selected-trend-size="selectedTrendSize"
						:selected-matches-index="selectedProduckIndex"
						:selected-size-index="selectedTrendSizeIndex"
						:selector-visible="trendSelectorVisible"
						:selector-type="trendSelectorType"
						:matches-options="matchesFilterOptions"
						:size-options="sizeFilterOptions"
						@filter-open="openTrendSelector"
						@filter-select="selectTrendOption"
						@filter-close="closeTrendSelector"
					/>
					<view v-if="numberTrendLoading" class="trend-loading">加载走势数据中...</view>
					<view class="analysis-summary">
						<view class="analysis-summary-card">
							<text class="summary-label">统计范围</text>
							<text class="summary-value">近 {{ selectedTrendSize }} 期</text>
							<text class="summary-sub block">{{ trendSampleText }}</text>
						</view>
						<view class="analysis-summary-card">
							<text class="summary-label">理论期望</text>
							<text class="summary-value">≈{{ trendExpectedCount }}次</text>
							<text class="summary-sub">/ 每号</text>
						</view>
						<view class="analysis-summary-card">
							<text class="summary-label">上期开奖</text>
							<view class="summary-balls">
								<text v-for="(num, idx) in latestTrendNumbers" :key="`latest-${idx}`" class="summary-ball">{{ num }}</text>
							</view>
						</view>
						<view class="analysis-summary-card">
							<text class="summary-label">奇偶比</text>
							<text class="summary-value">{{ parityRatioText }}</text>
							<text class="summary-sub block">奇 / 偶</text>
						</view>
						<view class="analysis-summary-card">
							<text class="summary-label">大小比</text>
							<text class="summary-value">{{ sizeRatioText }}</text>
							<text class="summary-sub block">0-4 / 5-9</text>
						</view>
						<view class="analysis-summary-card">
							<view class="summary-label-row">
								<text class="summary-label">特殊排列</text>
								<view class="summary-help" @tap.stop="specialPatternTipVisible = !specialPatternTipVisible">?</view>
							</view>
							<text class="summary-value">{{ specialPatternCount }}次</text>
							<text class="summary-sub block">占比 {{ specialPatternPercent }}%</text>
							<view v-if="specialPatternTipVisible" class="summary-tip" @tap.stop>
								<text>开奖号码中存在两位数相同以上，或任意3位数连贯。</text>
							</view>
						</view>
					</view>
					<view class="analysis-toolbar">
						<view class="analysis-sort">
							<view :class="['analysis-sort-btn', { active: analysisSortMode === 'number' }]" @tap="analysisSortMode = 'number'">按数字</view>
							<view :class="['analysis-sort-btn', { active: analysisSortMode === 'heat' }]" @tap="analysisSortMode = 'heat'">按热度</view>
						</view>
						<text class="analysis-note">竖线=号码均值，超出偏热 / 不足偏冷</text>
					</view>
							<view class="analysis-grid enhanced">
								<view
									v-for="item in sortedNumberStats"
									:key="item.num"
									:class="['analysis-card', item.tone, { expanded: expandedAnalysisDigit === item.num }]"
									@tap="toggleAnalysisDigit(item.num)"
								>
									<view class="analysis-card-head">
										<text class="analysis-num">{{ item.num }}</text>
										<text :class="['heat-badge', item.tone]">{{ item.diffText }}</text>
									</view>
									<text class="analysis-meta">{{ $t('pc.results.appearMeta', { count: item.count, percent: item.percent }) }}</text>
									<view class="analysis-track">
										<view class="analysis-mean-line" :style="{ left: `${item.meanRate}%` }"></view>
										<view :class="['analysis-fill', item.tone]" :style="{ width: item.rate + '%' }"></view>
									</view>
									<view class="analysis-card-foot">
										<text :class="['missing-inline', { critical: item.isCritical }]">{{ $t('pc.results.missingIssues', { count: item.missing }) }}{{ item.isCritical ? ` · ${$t('pc.results.criticalTag')}` : '' }}</text>
										<view class="sparkline">
											<text
												v-for="(bar, barIndex) in item.sparkline"
												:key="`${item.num}-spark-${barIndex}`"
												:class="['spark-bar', { active: bar > 0 }]"
												:style="{ height: `${bar ? Math.min(14, 5 + bar * 3) : 3}px`, animationDelay: `${barIndex * 34}ms` }"
											></text>
										</view>
									</view>
									<view v-if="expandedAnalysisDigit === item.num" class="position-detail" @tap.stop>
										<text class="position-detail-title">{{ $t('pc.results.positionDetailTitle', { num: item.num, count: item.count }) }}</text>
								<view class="position-bars">
									<view v-for="pos in item.positions" :key="`${item.num}-${pos.label}`" class="position-bar-item">
										<text class="position-label">{{ pos.label }}</text>
										<view class="position-bar-track">
											<view class="position-bar-fill" :style="{ height: `${pos.rate}%` }"></view>
										</view>
										<text class="position-count">{{ pos.count }}</text>
									</view>
								</view>
							</view>
						</view>
					</view>
				</view>

				<view v-else-if="!isPc && activeTab === 'trend'" :class="['tab-panel', 'trend-panel', tabDirection]">
					<trend-filter-bar
						:is-pc="false"
						:selected-matches-name="selectedMatchesName"
						:selected-trend-size="selectedTrendSize"
						:selected-matches-index="selectedProduckIndex"
						:selected-size-index="selectedTrendSizeIndex"
						:selector-visible="trendSelectorVisible"
						:selector-type="trendSelectorType"
						:matches-options="matchesFilterOptions"
						:size-options="sizeFilterOptions"
						@filter-open="openTrendSelector"
						@filter-select="selectTrendOption"
						@filter-close="closeTrendSelector"
					/>
					<scroll-view scroll-x class="trend-position-scroll" :show-scrollbar="false">
						<view class="trend-position-tabs">
							<view
								v-for="item in trendPositionOptions"
								:key="item.key"
								:class="['trend-position-tab', { active: activeTrendPosition === item.key }]"
								@tap="activeTrendPosition = item.key"
							>
								{{ item.label }}
							</view>
						</view>
					</scroll-view>
					<view v-if="numberTrendLoading" class="trend-loading">加载走势数据中...</view>
					<view class="trend-table-zone">
						<scroll-view scroll-y class="trend-y-scroll" :show-scrollbar="false">
							<scroll-view scroll-x class="trend-scroll" :show-scrollbar="false">
								<view :class="['trend-table', { 'position-mode': activeTrendPosition !== 'all' }]">
									<view class="trend-head">
										<text class="trend-issue">期号</text>
										<view v-for="num in trendColumns" :key="num" :class="['trend-cell', 'head', { 'big-zone': Number(num) >= 5 }]">{{ num }}</view>
									</view>
									<view v-for="row in trendRows" :key="row.key" :class="['trend-row', { latest: row.isLatest }]">
										<text class="trend-issue">{{ row.issue }}</text>
										<view
											v-for="cell in row.cells"
											:key="cell.num"
											:class="['trend-cell', { hit: cell.hit, missing: !cell.hit, critical: cell.critical, 'big-zone': Number(cell.num) >= 5 }]"
										>
											<template v-if="cell.hit">
												<view :class="['trend-point', { 'mp-miss': cell.num === '×' }]">{{ cell.num }}</view>
												<view v-if="cell.lineStyle" class="trend-line-segment" :style="cell.lineStyle"></view>
											</template>
											<text v-else class="trend-missing-text">{{ cell.missing }}</text>
										</view>
									</view>
								</view>
							</scroll-view>
						</scroll-view>
						<scroll-view scroll-x class="trend-foot-scroll" :show-scrollbar="false">
							<view class="trend-foot-table">
								<view v-for="stat in trendColumnStats" :key="stat.key" class="trend-foot-row">
									<text class="trend-issue foot">{{ stat.label }}</text>
									<text v-for="cell in stat.cells" :key="`${stat.key}-${cell.num}`" :class="['trend-cell', 'foot', { critical: cell.critical, 'big-zone': Number(cell.num) >= 5 }]">{{ cell.value }}</text>
								</view>
							</view>
						</scroll-view>
					</view>
				</view>

				<view v-else-if="!isPc && activeTab === 'hotCold'" :class="['tab-panel', tabDirection]">
					<trend-filter-bar
						:is-pc="false"
						:selected-matches-name="selectedMatchesName"
						:selected-trend-size="selectedTrendSize"
						:selected-matches-index="selectedProduckIndex"
						:selected-size-index="selectedTrendSizeIndex"
						:selector-visible="trendSelectorVisible"
						:selector-type="trendSelectorType"
						:matches-options="matchesFilterOptions"
						:size-options="sizeFilterOptions"
						@filter-open="openTrendSelector"
						@filter-select="selectTrendOption"
						@filter-close="closeTrendSelector"
					/>
					<view v-if="numberTrendLoading" class="trend-loading">加载冷热数据中...</view>
					<view v-else class="hot-cold-board">
						<view class="hot-cold-head">
							<view>
								<text class="hot-cold-title">冷热热力榜</text>
								<text class="hot-cold-desc">竖线=样本平均，超出偏热 / 不足偏冷</text>
							</view>
							<text class="hot-cold-sample">近{{ selectedTrendSize }}期 · 均{{ hotColdMeanText }}</text>
						</view>
						<view class="hot-cold-list">
							<view v-for="item in hotColdRanking" :key="item.num" :class="['hot-cold-row', item.tone, item.colorClass, { critical: item.isCritical }]">
								<view :class="['hot-cold-chip', item.colorClass]">{{ item.num }}</view>
								<view class="hot-cold-main">
									<view class="hot-cold-meta">
										<view class="hot-cold-count">
											<text>{{ item.count }}次</text>
											<text :class="['hot-cold-diff', item.colorClass]">{{ item.diffValue }}</text>
										</view>
										<text :class="['hot-cold-missing', { critical: item.isCritical }]">遗漏 {{ item.missing }}{{ item.isCritical ? ' · 临界' : '' }}</text>
									</view>
									<view class="hot-cold-track">
										<view class="hot-cold-fill" :style="{ width: item.barRate + '%' }"></view>
										<view class="hot-cold-mean-line" :style="{ left: item.meanRate + '%' }"></view>
									</view>
								</view>
							</view>
						</view>
					</view>
				</view>

				<view v-else-if="!isPc" :class="['tab-panel', tabDirection]">
					<trend-filter-bar
						:is-pc="false"
						:selected-matches-name="selectedMatchesName"
						:selected-trend-size="selectedTrendSize"
						:selected-matches-index="selectedProduckIndex"
						:selected-size-index="selectedTrendSizeIndex"
						:selector-visible="trendSelectorVisible"
						:selector-type="trendSelectorType"
						:matches-options="matchesFilterOptions"
						:size-options="sizeFilterOptions"
						@filter-open="openTrendSelector"
						@filter-select="selectTrendOption"
						@filter-close="closeTrendSelector"
					/>
					<view v-if="numberTrendLoading" class="trend-loading">加载遗漏数据中...</view>
					<view v-else class="missing-board">
						<view class="missing-board-head">
							<view>
								<text class="missing-board-title">遗漏分析</text>
								<text class="missing-board-desc">竖线=平均遗漏，条满=逼近历史最长</text>
							</view>
							<text class="missing-board-sort">按遗漏度</text>
						</view>
						<view class="missing-rank-list">
							<view v-for="item in missingRanking" :key="item.num" :class="['missing-rank-row', item.state.key]">
								<view :class="['missing-rank-chip', item.state.key]">{{ item.num }}</view>
								<view class="missing-rank-main">
									<view class="missing-rank-meta">
										<text :class="['missing-state', item.state.key]">{{ item.state.label }}</text>
										<text class="missing-rank-values">当前 {{ item.missing }} · 均 {{ item.avg }} · 最长 {{ item.max }}</text>
									</view>
									<view class="missing-rank-track">
										<view :class="['missing-rank-fill', item.state.key]" :style="{ width: item.rate + '%' }"></view>
										<view class="missing-rank-mean-line" :style="{ left: item.avgRate + '%' }"></view>
									</view>
								</view>
							</view>
						</view>
					</view>
				</view>
			</view>
		</component>

		<view v-if="datePanelVisible && !isPc" class="date-mask" @tap="closeDatePanel">
			<view class="date-panel" @tap.stop>
				<view class="date-panel-head">
					<view>
						<text class="date-panel-title">{{ $t('resultsPage.selectDate') }}</text>
						<text class="date-panel-range">{{ $t('resultsPage.dateRange', { days: dateRangeDays }) }}</text>
					</view>
					<view class="date-close" @tap="closeDatePanel">
						<uni-icons type="closeempty" size="20" color="var(--th-tx-muted)"></uni-icons>
					</view>
				</view>

				<view class="weekday-row">
					<text v-for="item in weekdays" :key="item">{{ item }}</text>
				</view>

				<view class="date-grid">
					<view v-for="item in calendarCells" :key="item.key" class="date-cell-wrap">
						<view
							v-if="!item.empty"
							:class="['date-cell', { 'is-active': item.value === selectedDate, 'is-today': item.value === maxSelectableDate }]"
							@tap="selectDrawDate(item.value)"
						>
							<text class="date-day">{{ item.day }}</text>
							<text v-if="item.label" class="date-day-label">{{ item.label }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<view v-if="trendSelectorVisible && !isPc" class="result-select-mask" @tap="closeTrendSelector">
			<view :class="['result-select-sheet', { 'is-period': trendSelectorType === 'size' }]" @tap.stop>
				<view class="result-select-handle"></view>
				<view class="result-select-head">
					<text class="result-select-title">{{ trendSelectorTitle }}</text>
					<view class="result-select-close" @tap="closeTrendSelector">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.45)"></uni-icons>
					</view>
				</view>
				<scroll-view scroll-y class="result-select-options">
					<view
						v-for="option in trendSelectorOptions"
						:key="option.value"
						:class="['result-select-option', { active: option.value === activeTrendSelectorValue }]"
						@tap="selectTrendOption(option.value)"
					>
						<view class="result-select-check">
							<uni-icons v-if="option.value === activeTrendSelectorValue" type="checkmarkempty" size="16" color="var(--th-accent)"></uni-icons>
						</view>
						<text class="result-select-option-label">{{ option.label }}</text>
					</view>
				</scroll-view>
			</view>
		</view>

	</view>
</template>

<script>
	import TrendFilterBar from './TrendFilterBar.vue'
	import { queryDrawScheduleResults, queryNumberTrend, queryPeriodWinStat, queryProduckList } from '@/api/draw-schedule.js'
	import {
		addCalendarDays,
		diffCalendarDays,
		getCalendarWeekday,
		getMexicoScheduleMaxDate,
		splitCalendarYmd
	} from '@/utils/mexico-time.js'

	const PRODUCK_CACHE_KEY = 'RESULTS_PRODUCK_LIST_CACHE'
	const NUMBER_TREND_CACHE_TTL = 10 * 60 * 1000

	// 自营赛车/飞机场次不进 TRIS 结果页(结果是车号排列不是 0-9 数字,"Todas"会对列表逐场扇出走势查询):
	// 后端 queryProduckList 已按 play_mode 过滤,这里再按已知 code 兜底,防旧后端/旧缓存把它们混进来
	const RACE_MATCHES_BLOCKLIST = ['PLANE', 'RACE_PLANE', 'RACE_CAR', 'TRIS_FAST']
	function excludeRaceMatches(list) {
		return (Array.isArray(list) ? list : []).filter((item) => {
			const code = String((item && (item.matchesCode || item.produkCode)) || '').toUpperCase()
			return RACE_MATCHES_BLOCKLIST.indexOf(code) === -1
		})
	}

	function formatDate(date) {
		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		return `${year}-${month}-${day}`
	}

	function parseDate(dateText) {
		return new Date(`${dateText}T00:00:00`)
	}

	function resolveScheduleDate(variant) {
		if (variant === 'pc') return getMexicoScheduleMaxDate()
		return formatDate(new Date())
	}

	export default {
		name: 'ResultsPageBody',
		components: { TrendFilterBar },
		props: {
			variant: {
				type: String,
				default: 'mobile'
			}
		},
		data() {
			return {
				activeTab: 'overview',
				tabDirection: '',
				selectedDate: resolveScheduleDate(this.variant),
				drawScheduleLoading: false,
				drawScheduleRequestId: 0,
				datePanelVisible: false,
				weekdays: ['日', '一', '二', '三', '四', '五', '六'],
				openDrawIds: [],
				detailViewMap: {},
				periodWinStatMap: {},
				produckList: [],
				selectedProduckIndex: 0,
				trendSizeOptions: [50, 100, 300],
				selectedTrendSizeIndex: 0,
				specialPatternTipVisible: false,
				trendSelectorVisible: false,
				trendSelectorType: 'matches',
				pcFilterOpen: '',
				pcDateTabsCanScrollPrev: false,
				pcDateTabsCanScrollNext: false,
				numberTrendLoading: false,
				numberTrendRequestId: 0,
				numberTrendCache: {},
				numberTrendList: [],
				analysisSortMode: 'number',
				pcStatsTab: 'analysis',
				pcTrendCellWidth: 0,
				pcTrendRowHeight: 0,
				expandedAnalysisDigit: '',
				activeTrendPosition: 'all',
				tabs: [
					{ key: 'overview', label: '概览' },
					{ key: 'analysis', label: '号码分析' },
					{ key: 'trend', label: '走势图' },
					{ key: 'hotCold', label: '冷热号码' },
					{ key: 'missing', label: '遗漏分析' }
				],
				draws: [
					{
						id: 'mediodia',
						name: 'TRIS Mediodía',
						time: '13:00',
						status: 'opened',
						issue: '20260528-01',
						plays: [
							{ name: 'Directo', desc: '直选', numbers: ['4', '8', '2', '1', '7'], mpResult: true, winners: 128, prize: 18640 },
							{ name: 'Par Inicial', desc: '前二', numbers: ['4', '8'], mpResult: true, winners: 76, prize: 6840 },
							{ name: 'Par Final', desc: '任二', numbers: ['1', '7'], mpResult: false, winners: 61, prize: 5490 },
							{ name: 'Combinado', desc: '组合', numbers: ['4', '8', '2'], mpResult: true, winners: 39, prize: 3510 }
						]
					},
					{
						id: 'tres',
						name: 'TRIS de las Tres',
						time: '15:00',
						status: 'opened',
						issue: '20260528-02',
						plays: [
							{ name: 'Directo', desc: '直选', numbers: ['0', '6', '9', '3', '5'], mpResult: false, winners: 94, prize: 14200 },
							{ name: 'Par Inicial', desc: '前二', numbers: ['0', '6'], mpResult: true, winners: 52, prize: 4680 },
							{ name: 'Par Final', desc: '任二', numbers: ['3', '5'], mpResult: false, winners: 48, prize: 4320 },
							{ name: 'Combinado', desc: '组合', numbers: ['6', '9', '3'], mpResult: true, winners: 31, prize: 2790 }
						]
					},
					{
						id: 'extra',
						name: 'TRIS Extra',
						time: '17:00',
						status: 'pending',
						issue: '20260528-03',
						plays: [
							{ name: 'Directo', desc: '直选', numbers: ['-', '-', '-', '-', '-'], mpResult: false, winners: 0, prize: 0 },
							{ name: 'Par Inicial', desc: '前二', numbers: ['-', '-'], mpResult: false, winners: 0, prize: 0 },
							{ name: 'Par Final', desc: '任二', numbers: ['-', '-'], mpResult: false, winners: 0, prize: 0 }
						]
					},
					{
						id: 'siete',
						name: 'TRIS de las Siete',
						time: '19:00',
						status: 'pending',
						issue: '20260528-04',
						plays: [
							{ name: 'Directo', desc: '直选', numbers: ['-', '-', '-', '-', '-'], mpResult: false, winners: 0, prize: 0 },
							{ name: 'Par Inicial', desc: '前二', numbers: ['-', '-'], mpResult: false, winners: 0, prize: 0 },
							{ name: 'Par Final', desc: '任二', numbers: ['-', '-'], mpResult: false, winners: 0, prize: 0 }
						]
					},
					{
						id: 'clasico',
						name: 'TRIS Clásico',
						time: '21:15',
						status: 'pending',
						issue: '20260528-05',
						plays: [
							{ name: 'Directo', desc: '直选', numbers: ['-', '-', '-', '-', '-'], mpResult: false, winners: 0, prize: 0 },
							{ name: 'Par Inicial', desc: '前二', numbers: ['-', '-'], mpResult: false, winners: 0, prize: 0 },
							{ name: 'Par Final', desc: '任二', numbers: ['-', '-'], mpResult: false, winners: 0, prize: 0 }
						]
					}
				],
				trendNumbers: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
			}
		},
		mounted() {
			if (this.isPc) {
				this.syncPcScheduleDate()
			}
			this.loadDrawScheduleResults()
			this.loadProduckList()
			this.$nextTick(() => {
				this.bindPcDateTabsScroll()
				this.updatePcDateTabsScrollState()
				this.scrollPcDateTabIntoView(this.selectedDate, false)
			})
			this.schedulePcTrendMeasure()
			// #ifdef H5
			if (typeof window !== 'undefined') {
				this.onTrendResize = () => this.schedulePcTrendMeasure()
				window.addEventListener('resize', this.onTrendResize)
			}
			// #endif
		},
		beforeDestroy() {
			this.unbindPcDateTabsScroll()
			// #ifdef H5
			if (typeof window !== 'undefined' && this.onTrendResize) {
				window.removeEventListener('resize', this.onTrendResize)
				this.onTrendResize = null
			}
			// #endif
		},
		watch: {
			pcStatsTab() {
				if (this.pcStatsTab === 'trend') this.schedulePcTrendMeasure()
			},
			activeTrendPosition() {
				this.schedulePcTrendMeasure()
			},
			trendRows() {
				this.schedulePcTrendMeasure()
			}
		},
		computed: {
			// PC 的统计区改成单 tab 显示：Análisis / Tendencia / 冷热 / 遗漏，模块内容本身不变
			pcStatsTabs() {
				return [
					{ key: 'analysis', label: this.$t('pc.results.tabs.analysis') },
					{ key: 'trend', label: this.$t('pc.results.tabs.trend') },
					{ key: 'hotCold', label: this.$t('pc.results.hotColdNumbers') },
					{ key: 'absence', label: this.$t('pc.results.missingTitle') }
				]
			},
			isPc() {
				return this.variant === 'pc'
			},
			periodStatTabs() {
				return [
					{ key: 'base', label: this.$t('pc.results.periodStat.base') },
					{ key: 'extended', label: this.$t('pc.results.periodStat.extended') }
				]
			},
			trendPositionOptions() {
				return [
					{ key: 'all', label: this.$t('pc.results.trendPos.all') },
					{ key: '0', label: this.$t('bet.posLabels.p1') },
					{ key: '1', label: this.$t('bet.posLabels.p2') },
					{ key: '2', label: this.$t('bet.posLabels.p3') },
					{ key: '3', label: this.$t('bet.posLabels.p4') },
					{ key: '4', label: this.$t('bet.posLabels.p5') },
					// MP(Multiplicador)是二值结果:✓ 中 / × 不中,产品名各语言通用,不走 i18n
					{ key: 'mp', label: 'MP' }
				]
			},
			// 走势表列集:数字/定位模式是 0-9 十列;MP 模式两列(✓/×),命中、连线、遗漏、底部统计全部复用同一套机制
			trendColumns() {
				return this.activeTrendPosition === 'mp' ? ['✓', '×'] : this.trendNumbers
			},
			matchesFilterOptions() {
				return this.produckPickerRange.map((label, index) => ({
					label,
					value: index
				}))
			},
			sizeFilterOptions() {
				return this.trendSizeOptions.map((item, index) => ({
					label: this.$t('pc.results.issuesCount', { count: item }),
					value: index
				}))
			},
			pcDateTabs() {
				return [...this.selectableDates].reverse().map((item) => {
					const { month, day } = splitCalendarYmd(item.value)
					return {
						...item,
						tabMain: item.label || this.$t('pc.results.dateTabDay', { day }),
						tabSub: this.$t('pc.results.dateTabMonthDay', { month, day })
					}
				})
			},
			todayText() {
				return this.selectedDate
			},
			maxSelectableDate() {
				if (this.isPc) return getMexicoScheduleMaxDate()
				return formatDate(new Date())
			},
			dateRangeDays() {
				return 31
			},
			minSelectableDate() {
				if (this.isPc) return addCalendarDays(this.maxSelectableDate, -this.dateRangeDays)
				const date = new Date()
				date.setDate(date.getDate() - this.dateRangeDays)
				return formatDate(date)
			},
			canGoPrevDate() {
				return this.selectedDate > this.minSelectableDate
			},
			canGoNextDate() {
				return this.selectedDate < this.maxSelectableDate
			},
			selectableDates() {
				const dates = []
				for (let index = 0; index <= this.dateRangeDays; index += 1) {
					const value = this.isPc
						? addCalendarDays(this.minSelectableDate, index)
						: formatDate((() => {
							const date = parseDate(this.minSelectableDate)
							date.setDate(date.getDate() + index)
							return date
						})())
					const diff = this.getDateDiffFromToday(value)
					const day = this.isPc ? splitCalendarYmd(value).day : parseDate(value).getDate()
					dates.push({
						value,
						day,
						label: diff === 0 ? this.$t('pc.results.today') : diff === 1 ? this.$t('pc.results.yesterday') : ''
					})
				}
				return dates
			},
			calendarCells() {
				const firstDate = this.selectableDates[0]
				const firstWeekday = this.isPc
					? getCalendarWeekday(firstDate.value)
					: parseDate(firstDate.value).getDay()
				const blanks = Array.from({ length: firstWeekday }, (_, index) => ({
					key: `empty-${index}`,
					empty: true
				}))
				return [
					...blanks,
					...this.selectableDates.map((item) => ({
						...item,
						key: item.value,
						empty: false
					}))
				]
			},
			openedCount() {
				return this.draws.filter((item) => item.status === 'opened').length
			},
			pendingCount() {
				return this.draws.filter((item) => ['pending', 'selling', 'closed', 'drawing'].includes(item.status)).length
			},
			todayPrizeTotal() {
				return this.draws.reduce((sum, draw) => {
					return sum + draw.plays.reduce((inner, play) => inner + Number(play.prize || 0), 0)
				}, 0)
			},
			selectedProduck() {
				if (this.selectedProduckIndex <= 0) return null
				return this.produckList[this.selectedProduckIndex - 1] || null
			},
			isAllMatchesSelected() {
				return this.selectedProduckIndex <= 0
			},
			selectedMatchesCode() {
				return this.selectedProduck ? (this.selectedProduck.matchesCode || this.selectedProduck.produkCode || '') : ''
			},
			selectedMatchesName() {
				if (this.isAllMatchesSelected) return this.$t('pc.results.allMatches')
				return this.selectedProduck ? (this.selectedProduck.matchesName || this.selectedProduck.produkName || this.$t('pc.results.selectMatch')) : this.$t('pc.results.selectMatch')
			},
			selectedTrendSize() {
				return this.trendSizeOptions[this.selectedTrendSizeIndex] || 50
			},
			produckPickerRange() {
				return [
					this.$t('pc.results.allMatches'),
					...this.produckList.map((item) => item.matchesName || item.produkName || item.matchesCode || item.produkCode || '--')
				]
			},
			trendSizePickerRange() {
				return this.trendSizeOptions.map((item) => this.$t('pc.results.issuesCount', { count: item }))
			},
			trendSelectorTitle() {
				return this.trendSelectorType === 'size' ? this.$t('pc.results.selectIssues') : this.$t('pc.results.selectMatchTitle')
			},
			trendSelectorOptions() {
				if (this.trendSelectorType === 'size') {
					return this.trendSizeOptions.map((item, index) => ({
						label: this.$t('pc.results.issuesCount', { count: item }),
						value: index
					}))
				}
				return this.produckPickerRange.map((label, index) => ({
					label,
					value: index
				}))
			},
			activeTrendSelectorValue() {
				return this.trendSelectorType === 'size' ? this.selectedTrendSizeIndex : this.selectedProduckIndex
			},
			parsedTrendRows() {
				return this.numberTrendList
					.map((item, index) => ({
						key: `${item.matchesCode || 'MATCH'}-${item.periodNo || item.drawDatetime || index}`,
						issue: item.periodNo || '',
						matchesCode: item.matchesCode || '',
						numbers: this.parseResultNumbers(item.resultNumbers),
						drawDatetime: item.drawDatetime || '',
						resultMp: Boolean(item.resultMp)
					}))
					.filter((item) => item.numbers.length)
					.sort((a, b) => this.getDateTimeValue(b.drawDatetime) - this.getDateTimeValue(a.drawDatetime))
			},
			trendSampleCount() {
				return this.parsedTrendRows.length
			},
			trendSampleText() {
				const issues = this.$t('pc.results.issuesCount', { count: this.trendSampleCount })
				if (this.isAllMatchesSelected) {
					return `${this.$t('pc.results.allMatches')} · ${issues}`
				}
				return `${this.selectedMatchesName} · ${issues}`
			},
			trendExpectedCount() {
				return Math.round(this.trendSampleCount * (1 - Math.pow(0.9, 5)))
			},
			latestTrendNumbers() {
				const latest = this.parsedTrendRows[0]
				return latest && latest.numbers.length ? latest.numbers : ['-', '-', '-', '-', '-']
			},
			parityRatioText() {
				const ratio = this.buildDigitRatio((num) => Number(num) % 2 === 1)
				return this.$t('pc.results.parityRatio', { odd: ratio.hitPercent, even: ratio.missPercent })
			},
			sizeRatioText() {
				const ratio = this.buildDigitRatio((num) => Number(num) <= 4)
				return this.$t('pc.results.sizeRatio', { small: ratio.hitPercent, big: ratio.missPercent })
			},
			specialPatternCount() {
				return this.parsedTrendRows.filter((row) => this.isSpecialPattern(row.numbers)).length
			},
			specialPatternPercent() {
				return this.trendSampleCount ? Math.round((this.specialPatternCount / this.trendSampleCount) * 100) : 0
			},
			numberStats() {
				const counts = this.buildNumberCounts(this.parsedTrendRows)
				const missingMap = this.buildMissingMap(this.parsedTrendRows)
				const max = Math.max(...counts.map((item) => item.count), 1)
				const sample = Math.max(this.trendSampleCount, 1)
				const expected = this.trendExpectedCount
				const meanRate = Math.max(0, Math.min(100, (expected / sample) * 100))
				return counts.map((item) => {
					const diff = item.count - expected
					let tone = 'normal'
					if (diff > 1) tone = 'hot'
					else if (diff < -1) tone = 'cold'
					return {
						...item,
						percent: Math.round((item.count / sample) * 100),
						rate: Math.min(100, Math.round((item.count / sample) * 100)),
						meanRate,
						diff,
						diffText: this.formatHeatDiff(diff),
						tone,
						missing: missingMap[item.num] ? missingMap[item.num].missing : 0,
						maxMissing: missingMap[item.num] ? missingMap[item.num].max : 0,
						isCritical: this.isMissingCritical(missingMap[item.num]),
						sparkline: this.buildSparkline(this.parsedTrendRows, item.num),
						appearanceDots: this.buildAppearanceDots(this.parsedTrendRows, item.num),
						positions: this.buildPositionDistribution(this.parsedTrendRows, item.num)
					}
				})
			},
			hotColdMean() {
				if (!this.numberStats.length) return 0
				const total = this.numberStats.reduce((sum, item) => sum + Number(item.count || 0), 0)
				return total / this.numberStats.length
			},
			hotColdMeanText() {
				return this.hotColdMean.toFixed(1)
			},
			hotColdRanking() {
				const max = Math.max(...this.numberStats.map((item) => item.count), 1)
				const meanRate = Math.max(0, Math.min(100, (this.hotColdMean / max) * 100))
				return [...this.numberStats]
					.sort((a, b) => b.count - a.count || Number(a.num) - Number(b.num))
					.map((item, index) => {
						const diff = Number(item.count || 0) - this.hotColdMean
						const colorClass = `rank-${index}`
						const tone = index <= 3 ? 'hot' : index >= 6 ? 'cold' : 'neutral'
						return {
							...item,
							tone,
							colorClass,
							diffValue: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}`,
							barRate: Math.max(4, Math.min(100, Math.round((Number(item.count || 0) / max) * 100))),
							meanRate
						}
					})
			},
			sortedNumberStats() {
				const list = [...this.numberStats]
				if (this.analysisSortMode === 'heat') {
					return list.sort((a, b) => b.diff - a.diff || b.count - a.count || Number(a.num) - Number(b.num))
				}
				return list.sort((a, b) => Number(a.num) - Number(b.num))
			},
			trendRows() {
				const mode = this.activeTrendPosition
				const hitList = this.parsedTrendRows.map((row) => this.getTrendRowHitNum(row, mode))
				const missingMap = this.buildTrendMissingMap(this.parsedTrendRows, mode)
				return this.parsedTrendRows.map((item, index) => ({
					key: item.key,
					issue: item.issue,
					matchesCode: item.matchesCode,
					numbers: item.numbers,
					isLatest: index === 0,
					cells: this.buildTrendCells(item, index, hitList, missingMap, mode)
				}))
			},
			trendColumnStats() {
				const mode = this.activeTrendPosition
				const missingMap = this.buildTrendMissingMap(this.parsedTrendRows, mode)
				const rows = this.parsedTrendRows
				const statDefs = [
					{ key: 'count', label: this.$t('pc.results.trendFoot.count') },
					{ key: 'current', label: this.$t('pc.results.trendFoot.current') },
					{ key: 'max', label: this.$t('pc.results.trendFoot.max') },
					{ key: 'avg', label: this.$t('pc.results.trendFoot.avg') }
				]
				return statDefs.map((def) => ({
					...def,
					cells: this.trendColumns.map((num) => {
						const info = missingMap[num] || { current: rows.length, max: rows.length, avg: rows.length, count: 0 }
						const valueMap = {
							count: info.count,
							current: info.current,
							max: info.max,
							avg: info.avg
						}
						return {
							num,
							value: valueMap[def.key],
							critical: def.key === 'current' && this.isTrendMissingCritical(info)
						}
					})
				}))
			},
			hotNumbers() {
				return [...this.numberStats].sort((a, b) => b.count - a.count || Number(a.num) - Number(b.num)).slice(0, 5)
			},
			coldNumbers() {
				return [...this.numberStats].sort((a, b) => a.count - b.count || Number(a.num) - Number(b.num)).slice(0, 5)
			},
			missingRows() {
				return this.buildMissingRows(this.parsedTrendRows)
			},
			missingRanking() {
				const stateWeight = {
					critical: 0,
					over: 1,
					normal: 2,
					fresh: 3
				}
				return this.missingRows
					.map((item) => {
						const itemMax = Math.max(Number(item.max || 0), 1)
						const avgRate = Math.max(0, Math.min(100, Math.round((Number(item.avg || 0) / itemMax) * 100)))
						const rate = Math.max(item.missing > 0 ? 4 : 0, Math.min(100, Math.round((Number(item.missing || 0) / itemMax) * 100)))
						const state = this.getMissingState(item)
						return {
							...item,
							state,
							rate,
							avgRate
						}
					})
					.sort((a, b) => {
						const aWeight = stateWeight[a.state.key] !== undefined ? stateWeight[a.state.key] : 9
						const bWeight = stateWeight[b.state.key] !== undefined ? stateWeight[b.state.key] : 9
						const stateDiff = aWeight - bWeight
						if (stateDiff !== 0) return stateDiff
						return b.missing - a.missing || b.max - a.max || Number(a.num) - Number(b.num)
					})
			}
		},
		methods: {
			switchResultTab(key) {
				if (!key || key === this.activeTab) return

				const currentIndex = this.tabs.findIndex((item) => item.key === this.activeTab)
				const nextIndex = this.tabs.findIndex((item) => item.key === key)
				this.tabDirection = nextIndex > currentIndex ? 'slide-left' : 'slide-right'
				this.activeTab = key
				this.closeTrendSelector()
			},
			loadProduckList() {
				// 场次缓存带 TTL(同走势缓存 10 分钟):旧版存裸数组过不了校验,自动视为过期重拉 ——
				// 借此清掉历史缓存里混入的自营场次(PLANE/RACE_CAR),后端 queryProduckList 已把它们滤掉;
				// 也让管理端上/下架场次能在 10 分钟内被前端感知,而不是永远用第一次的列表
				const cached = excludeRaceMatches(this.getValidTrendCacheData(this.getStorageSafe(PRODUCK_CACHE_KEY)))
				if (cached.length) {
					this.produckList = cached
					this.selectedProduckIndex = 1
					this.loadNumberTrend()
					return
				}

				queryProduckList()
					.then((data) => {
						const list = excludeRaceMatches(data).filter((item) => item && (item.matchesCode || item.produkCode))
						this.produckList = list
						this.selectedProduckIndex = list.length ? 1 : 0
						if (list.length) {
							this.setStorageSafe(PRODUCK_CACHE_KEY, this.buildTrendCacheValue(list))
							this.loadNumberTrend()
						}
					})
					.catch((error) => {
						console.warn('load produck list failed', error)
					})
			},
			getNumberTrendCacheKey(matchesCode, size) {
				return `RESULTS_NUMBER_TREND_CACHE_${matchesCode}_${size}`
			},
			loadNumberTrend() {
				const size = this.selectedTrendSize
				const matchesCode = this.isAllMatchesSelected ? 'ALL' : this.selectedMatchesCode
				if (!matchesCode) return
				if (this.isAllMatchesSelected && !this.produckList.length) return

				const cacheKey = this.getNumberTrendCacheKey(matchesCode, size)
				const memoryCache = this.numberTrendCache[cacheKey]
				const memoryData = this.getValidTrendCacheData(memoryCache)
				if (memoryData) {
					this.numberTrendList = memoryData
					return
				}

				const storageCache = this.getStorageSafe(cacheKey)
				const storageData = this.getValidTrendCacheData(storageCache)
				if (storageData) {
					this.$set(this.numberTrendCache, cacheKey, storageCache)
					this.numberTrendList = storageData
					return
				}

				const requestId = this.numberTrendRequestId + 1
				this.numberTrendRequestId = requestId
				this.numberTrendLoading = true
				const request = this.isAllMatchesSelected
					? Promise.all(this.produckList.map((item) => queryNumberTrend(item.matchesCode || item.produkCode, size)))
						.then((groups) => groups.reduce((list, group) => list.concat(Array.isArray(group) ? group : []), []))
					: queryNumberTrend(matchesCode, size)

				request
					.then((data) => {
						if (requestId !== this.numberTrendRequestId) return
						const list = Array.isArray(data) ? data : []
						const cacheValue = this.buildTrendCacheValue(list)
						this.$set(this.numberTrendCache, cacheKey, cacheValue)
						this.setStorageSafe(cacheKey, cacheValue)
						this.numberTrendList = list
					})
					.catch((error) => {
						console.warn('load number trend failed', error)
						if (requestId === this.numberTrendRequestId) {
							this.numberTrendList = []
						}
					})
					.finally(() => {
						if (requestId === this.numberTrendRequestId) {
							this.numberTrendLoading = false
						}
					})
			},
			onProduckChange(event) {
				const index = Number(event.detail.value)
				if (Number.isNaN(index) || index === this.selectedProduckIndex) return
				this.selectedProduckIndex = index
				this.loadNumberTrend()
			},
			onTrendSizeChange(event) {
				const index = Number(event.detail.value)
				if (Number.isNaN(index) || index === this.selectedTrendSizeIndex) return
				this.selectedTrendSizeIndex = index
				this.loadNumberTrend()
			},
			openTrendSelector(type) {
				const nextType = type === 'size' ? 'size' : 'matches'
				if (this.isPc) {
					if (this.trendSelectorVisible && this.trendSelectorType === nextType) {
						this.closeTrendSelector()
						return
					}
					this.trendSelectorType = nextType
					this.trendSelectorVisible = true
					return
				}
				if (this.trendSelectorVisible && this.trendSelectorType === nextType) {
					this.closeTrendSelector()
					return
				}
				this.trendSelectorType = nextType
				this.trendSelectorVisible = true
			},
			closeTrendSelector() {
				this.trendSelectorVisible = false
				this.pcFilterOpen = ''
			},
			togglePcFilter(type) {
				const nextType = type === 'size' ? 'size' : 'matches'
				this.pcFilterOpen = this.pcFilterOpen === nextType ? '' : nextType
			},
			closePcFilter() {
				this.pcFilterOpen = ''
			},
			applyPcFilter(type, value) {
				const index = Number(value)
				if (Number.isNaN(index)) return
				if (type === 'size') {
					if (index !== this.selectedTrendSizeIndex) {
						this.selectedTrendSizeIndex = index
						this.loadNumberTrend()
					}
				} else if (index !== this.selectedProduckIndex) {
					this.selectedProduckIndex = index
					this.loadNumberTrend()
				}
				this.closePcFilter()
			},
			selectTrendOption(value) {
				const index = Number(value)
				if (Number.isNaN(index)) return
				const selectorType = this.trendSelectorType
				if (selectorType === 'size') {
					if (index !== this.selectedTrendSizeIndex) {
						this.selectedTrendSizeIndex = index
						this.closeTrendSelector()
						this.loadNumberTrend()
					} else {
						this.closeTrendSelector()
					}
					return
				}
				if (index !== this.selectedProduckIndex) {
					this.selectedProduckIndex = index
					this.closeTrendSelector()
					this.loadNumberTrend()
				} else {
					this.closeTrendSelector()
				}
			},
			getStorageSafe(key) {
				try {
					return uni.getStorageSync(key)
				} catch (error) {
					return null
				}
			},
			setStorageSafe(key, value) {
				try {
					uni.setStorageSync(key, value)
				} catch (error) {
					console.warn('set storage failed', error)
				}
			},
			buildTrendCacheValue(data) {
				return {
					expireAt: Date.now() + NUMBER_TREND_CACHE_TTL,
					data: Array.isArray(data) ? data : []
				}
			},
			getValidTrendCacheData(cache) {
				if (!cache || typeof cache !== 'object') return null
				if (!Array.isArray(cache.data)) return null
				if (Number(cache.expireAt || 0) <= Date.now()) return null
				return cache.data
			},
			syncPcScheduleDate() {
				this.selectedDate = getMexicoScheduleMaxDate()
			},
			loadDrawScheduleResults() {
				const requestId = this.drawScheduleRequestId + 1
				const requestDate = this.selectedDate
				this.drawScheduleRequestId = requestId
				this.drawScheduleLoading = true
				queryDrawScheduleResults(requestDate)
					.then((data) => {
						if (requestId !== this.drawScheduleRequestId) return
						this.draws = this.mapDrawScheduleResults(data)
						this.detailViewMap = {}
						this.periodWinStatMap = {}
						this.openLatestDraw()
					})
					.catch((error) => {
						console.warn('load draw schedule results failed', error)
					})
					.finally(() => {
						if (requestId !== this.drawScheduleRequestId) return
						this.drawScheduleLoading = false
					})
			},
			mapDrawScheduleResults(list) {
				if (!Array.isArray(list)) return []

				return list.map((item, index) => {
					const numbers = this.parseResultNumbers(item.resultNumbers)
					const drawStatus = Number(item.drawStatus)
					return {
						id: `${item.periodNo || item.drawDatetime || item.drawTime || index}`,
						name: item.matchesName || item.produkName || '',
						time: this.formatDrawTime(item.drawTime || item.drawDatetime),
						status: this.mapDrawStatus(drawStatus),
						drawStatus,
						issue: item.periodNo || '',
						drawDate: item.drawDate || '',
						drawDatetime: item.drawDatetime || '',
						resultNumbers: numbers,
						resultMp: Boolean(item.resultMp),
						plays: [
							{
								name: this.$t('pc.results.pageTitle'),
								desc: item.periodNo ? `#${item.periodNo}` : '',
								numbers: numbers.length ? numbers : ['-', '-', '-', '-', '-'],
								mpResult: Boolean(item.resultMp),
								winners: 0,
								prize: 0
							}
						]
					}
				})
			},
			mapDrawStatus(status) {
				if (status === 1) return 'selling'
				if (status === 2) return 'closed'
				if (status === 3) return 'drawing'
				if (status === 4) return 'opened'
				if (status === 5) return 'cancelled'
				return 'pending'
			},
			parseResultNumbers(value) {
				if (Array.isArray(value)) return value.map((item) => `${item}`)
				const text = String(value || '').trim()
				if (!text) return []
				const parts = text.split(/[\s,，、/-]+/).filter(Boolean)
				if (parts.length > 1) return parts
				return text.split('')
			},
			buildNumberCounts(rows) {
				const countMap = this.trendNumbers.reduce((map, num) => {
					map[num] = 0
					return map
				}, {})
				rows.forEach((row) => {
					this.trendNumbers.forEach((num) => {
						if (row.numbers.includes(num)) {
							countMap[num] += 1
						}
					})
				})
				return this.trendNumbers.map((num) => ({
					num,
					count: countMap[num] || 0
				}))
			},
			buildDigitRatio(predicate) {
				let hit = 0
				let miss = 0
				this.parsedTrendRows.forEach((row) => {
					row.numbers.slice(0, 5).forEach((num) => {
						if (predicate(num)) {
							hit += 1
						} else {
							miss += 1
						}
					})
				})
				const total = hit + miss
				const hitPercent = total ? Math.round((hit / total) * 100) : 0
				return {
					hit,
					miss,
					hitPercent,
					missPercent: total ? 100 - hitPercent : 0
				}
			},
			getTrendRowHitNum(row, mode) {
				if (!row || !Array.isArray(row.numbers)) return null
				if (mode === 'all') return null
				if (mode === 'mp') return row.resultMp ? '✓' : '×'
				const index = Number(mode)
				const value = row.numbers[index]
				return value === undefined || value === null || value === '' ? null : String(value)
			},
			isTrendCellHit(row, num, mode) {
				if (mode === 'all') return row.numbers.includes(num)
				return this.getTrendRowHitNum(row, mode) === num
			},
			buildTrendCells(row, rowIndex, hitList, missingMap, mode) {
				const nextHit = mode === 'all' ? null : hitList[rowIndex + 1]
				const cols = this.trendColumns
				return cols.map((num) => {
					const hit = this.isTrendCellHit(row, num, mode)
					const info = missingMap[num] || { timeline: [] }
					const missing = info.timeline && info.timeline[rowIndex] !== undefined ? info.timeline[rowIndex] : rowIndex + 1
					const critical = !hit && this.isTrendMissingCritical({ current: missing, max: info.max || 0 })
					// 连线位移按列下标算(数字模式下标=数值,MP 模式 ✓/× 转数值是 NaN,必须用下标)
					const lineStyle = hit && mode !== 'all' && nextHit !== null
						? this.getTrendLineStyle(cols.indexOf(num), cols.indexOf(nextHit))
						: null
					return { num, hit, missing, critical, lineStyle }
				})
			},
			buildTrendMissingMap(rows, mode) {
				return this.trendColumns.reduce((map, num) => {
					let max = 0
					let gap = 0
					let count = 0
					let missSum = 0
					const timelineAsc = []
					const ascRows = [...rows].reverse()

					ascRows.forEach((row) => {
						const hit = this.isTrendCellHit(row, num, mode)
						if (hit) {
							count += 1
							if (gap > max) max = gap
							gap = 0
							timelineAsc.push(0)
						} else {
							gap += 1
							missSum += gap
							timelineAsc.push(gap)
						}
					})

					if (gap > max) max = gap
					const timeline = timelineAsc.reverse()
					const current = timeline[0] || 0
					map[num] = {
						count,
						current,
						max,
						avg: rows.length ? Math.round(missSum / rows.length) : 0,
						timeline
					}
					return map
				}, {})
			},
			isTrendMissingCritical(info) {
				if (!info || !info.max) return false
				return info.current > 0 && info.current >= Math.max(3, Math.ceil(info.max * 0.8))
			},
			// 连线的列宽/行高以前是按视口宽度估算的，表格被塞进 tab 面板后（多了一层内边距）
			// 估算值和真实列宽对不上，线就会歪出表格。改成从 DOM 量一次真实几何，
			// 量不到时才退回旧的估算逻辑。
			measurePcTrendMetrics() {
				// #ifdef H5
				if (!this.isPc || typeof document === 'undefined') return
				const row = document.querySelector('.pc-trend-panel .trend-row')
				if (!row) return
				const cells = row.querySelectorAll('.trend-cell')
				if (cells.length < 2) return
				const first = cells[0].getBoundingClientRect()
				const second = cells[1].getBoundingClientRect()
				const width = Math.round((second.left - first.left) * 100) / 100
				const height = Math.round(row.getBoundingClientRect().height * 100) / 100
				if (width > 0) this.pcTrendCellWidth = width
				if (height > 0) this.pcTrendRowHeight = height
				// #endif
			},
			schedulePcTrendMeasure() {
				this.$nextTick(() => {
					this.measurePcTrendMetrics()
					// 表格首次渲染后布局还会再稳定一次，补量一遍
					setTimeout(() => this.measurePcTrendMetrics(), 60)
				})
			},
			getPcTrendCellWidth() {
				if (this.pcTrendCellWidth > 0) return this.pcTrendCellWidth
				let viewportWidth = 1320
				try {
					const info = uni.getSystemInfoSync()
					viewportWidth = Number(info.windowWidth || info.screenWidth || 1320)
				} catch (error) {
					// ignore
				}
				const contentWidth = Math.min(viewportWidth, 1360) - 56
				return Math.max(44, Math.floor((contentWidth - 108) / 10))
			},
			getTrendLineStyle(currentNum, nextNum) {
				const cellWidth = this.isPc ? this.getPcTrendCellWidth() : 58
				const rowHeight = this.isPc ? (this.pcTrendRowHeight > 0 ? this.pcTrendRowHeight : 38) : 60
				const unit = this.isPc ? 'px' : 'rpx'
				const dx = (nextNum - currentNum) * cellWidth
				const dy = rowHeight
				const length = Math.sqrt(dx * dx + dy * dy)
				const angle = Math.atan2(dy, dx) * 180 / Math.PI
				return {
					width: `${length}${unit}`,
					transform: `rotate(${angle}deg)`
				}
			},
			isSpecialPattern(numbers) {
				const digits = numbers.slice(0, 5).map((num) => Number(num)).filter((num) => Number.isInteger(num))
				const countMap = digits.reduce((map, num) => {
					map[num] = (map[num] || 0) + 1
					return map
				}, {})
				const hasRepeat = Object.keys(countMap).some((key) => countMap[key] >= 2)
				if (hasRepeat) return true

				const uniqueSorted = Array.from(new Set(digits)).sort((a, b) => a - b)
				for (let index = 0; index <= uniqueSorted.length - 3; index += 1) {
					const a = uniqueSorted[index]
					const b = uniqueSorted[index + 1]
					const c = uniqueSorted[index + 2]
					if (b === a + 1 && c === b + 1) return true
				}
				return false
			},
			buildMissingRows(rows) {
				const total = rows.length
				const result = this.trendNumbers.map((num) => {
					let current = 0
					let max = 0
					let gap = 0
					let hasHit = false
					let missSum = 0

					rows.forEach((row, index) => {
						const hit = row.numbers.includes(num)
						if (hit) {
							if (!hasHit) {
								current = index
								hasHit = true
							}
							if (gap > max) max = gap
							gap = 0
						} else {
							gap += 1
						}
						missSum += gap
					})

					if (!hasHit) current = total
					if (gap > max) max = gap
					return {
						num,
						missing: current,
						avg: total ? Math.round(missSum / total) : 0,
						max,
						rate: total ? Math.round((current / total) * 100) : 0
					}
				})

				return result.sort((a, b) => b.missing - a.missing || Number(a.num) - Number(b.num))
			},
			buildMissingMap(rows) {
				return this.buildMissingRows(rows).reduce((map, item) => {
					map[item.num] = item
					return map
				}, {})
			},
			formatHeatDiff(diff) {
				if (diff > 0) return this.$t('pc.results.heatDiff.hot', { diff })
				if (diff < 0) return this.$t('pc.results.heatDiff.cold', { diff })
				return this.$t('pc.results.heatDiff.mean')
			},
			formatAnalysisBadge(item) {
				if (!item) return ''
				if (item.tone === 'normal') return this.$t('pc.results.badgeNormal')
				if (item.tone === 'hot') {
					return item.diff > 1
						? this.$t('pc.results.badgeHotDiff', { diff: item.diff })
						: this.$t('pc.results.badgeHot')
				}
				const suffix = item.missing > 0 ? item.missing : Math.abs(item.diff)
				return this.$t('pc.results.badgeColdDiff', { diff: suffix })
			},
			formatAnalysisMissing(item) {
				if (!item) return ''
				let text = this.$t('pc.results.missingIssues', { count: item.missing })
				if (item.isCritical) {
					text += ` · ${this.$t('pc.results.criticalTag')}`
				} else if (item.tone === 'cold' && item.missing > 0) {
					text += ` · ${this.$t('pc.results.tendCold')}`
				}
				return text
			},
			getSummaryBallTone(num) {
				const value = Number(num)
				if (Number.isNaN(value)) return 'neutral'
				return value % 2 === 1 ? 'warm' : 'cool'
			},
			getMissingState(item) {
				if (!item) return { key: 'normal', label: this.$t('pc.results.missingState.normal') }
				if (this.isMissingCritical(item)) return { key: 'critical', label: this.$t('pc.results.missingState.critical') }
				if (Number(item.missing || 0) === 0) return { key: 'fresh', label: this.$t('pc.results.missingState.fresh') }
				if (Number(item.missing || 0) > Number(item.avg || 0)) return { key: 'over', label: this.$t('pc.results.missingState.over') }
				return { key: 'normal', label: this.$t('pc.results.missingState.normal') }
			},
			isMissingCritical(item) {
				if (!item || !item.max) return false
				return item.missing > 0 && item.missing >= Math.max(3, Math.ceil(item.max * 0.8))
			},
			buildSparkline(rows, num) {
				return rows.slice(0, 12).reverse().map((row) => {
					return row.numbers.includes(num) ? 1 : 0
				})
			},
			buildAppearanceDots(rows, num) {
				const target = String(num)
				const dots = rows.slice(0, 5).map((row) => {
					return Array.isArray(row.numbers) && row.numbers.map(String).includes(target)
				})
				while (dots.length < 5) dots.push(false)
				return dots
			},
			buildPositionDistribution(rows, num) {
				const labels = [
					this.$t('bet.posLabels.p1'),
					this.$t('bet.posLabels.p2'),
					this.$t('bet.posLabels.p3'),
					this.$t('bet.posLabels.p4'),
					this.$t('bet.posLabels.p5')
				]
				const counts = labels.map(() => 0)
				rows.forEach((row) => {
					row.numbers.slice(0, 5).forEach((value, index) => {
						if (value === num && counts[index] !== undefined) {
							counts[index] += 1
						}
					})
				})
				const max = Math.max(...counts, 1)
				return counts.map((count, index) => ({
					label: labels[index],
					count,
					rate: Math.max(8, Math.round((count / max) * 100))
				}))
			},
			toggleAnalysisDigit(num) {
				this.expandedAnalysisDigit = this.expandedAnalysisDigit === num ? '' : num
			},
			formatDrawTime(value) {
				const text = String(value || '').trim()
				if (!text) return ''
				const normalized = text.replace('T', ' ')
				const time = normalized.includes(' ') ? normalized.split(' ')[1] : normalized
				const parts = time.split(':')
				return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : time
			},
			openLatestDraw() {
				this.openDrawIds = []
			},
			getDrawTimeValue(timeText) {
				const [hour, minute] = String(timeText || '00:00').split(':').map((item) => Number(item) || 0)
				return hour * 60 + minute
			},
			getDateTimeValue(dateTimeText) {
				const text = String(dateTimeText || '').replace('T', ' ')
				const value = new Date(text.replace(/-/g, '/')).getTime()
				return Number.isNaN(value) ? 0 : value
			},
			openDatePanel() {
				this.datePanelVisible = true
			},
			closeDatePanel() {
				this.datePanelVisible = false
			},
			selectDrawDate(dateText) {
				this.setSelectedDate(this.clampDate(dateText))
				this.closeDatePanel()
			},
			changeDrawDate(step) {
				if (step < 0 && !this.canGoPrevDate) return
				if (step > 0 && !this.canGoNextDate) return

				const nextDate = this.isPc
					? addCalendarDays(this.selectedDate, step)
					: formatDate((() => {
						const date = parseDate(this.selectedDate)
						date.setDate(date.getDate() + step)
						return date
					})())
				this.setSelectedDate(this.clampDate(nextDate))
			},
			setSelectedDate(dateText) {
				if (!dateText || dateText === this.selectedDate) return
				this.selectedDate = dateText
				this.scrollPcDateTabIntoView(dateText)
				this.loadDrawScheduleResults()
			},
			onPcDateTabClick(dateText, event) {
				if (this._pcDateTabsDragging) {
					if (event && event.preventDefault) event.preventDefault()
					if (event && event.stopPropagation) event.stopPropagation()
					return
				}
				this.selectDrawDate(dateText)
			},
			getPcDateTabDomId(dateText) {
				return `pdate-${String(dateText || '').replace(/-/g, '')}`
			},
			getPcDateTabsScrollEl() {
				const ref = this.$refs.pcDateTabsScroll
				if (!ref) return null
				return ref.$el || ref
			},
			bindPcDateTabsScroll() {
				if (!this.isPc) return
				const el = this.getPcDateTabsScrollEl()
				if (!el || this._pcDateTabsWheelBound) return
				this._pcDateTabsOnWheel = (event) => this.onPcDateTabsWheelNative(event)
				this._pcDateTabsOnMouseDown = (event) => this.onPcDateTabsMouseDown(event)
				el.addEventListener('wheel', this._pcDateTabsOnWheel, { passive: false })
				el.addEventListener('mousedown', this._pcDateTabsOnMouseDown)
				this._pcDateTabsWheelBound = true
			},
			unbindPcDateTabsScroll() {
				const el = this.getPcDateTabsScrollEl()
				if (el && this._pcDateTabsOnWheel) {
					el.removeEventListener('wheel', this._pcDateTabsOnWheel)
				}
				if (el && this._pcDateTabsOnMouseDown) {
					el.removeEventListener('mousedown', this._pcDateTabsOnMouseDown)
				}
				if (this._pcDateTabsOnMouseMove) {
					document.removeEventListener('mousemove', this._pcDateTabsOnMouseMove)
				}
				if (this._pcDateTabsOnMouseUp) {
					document.removeEventListener('mouseup', this._pcDateTabsOnMouseUp)
				}
				this._pcDateTabsWheelBound = false
				this._pcDateTabsDrag = null
				this._pcDateTabsDragging = false
			},
			onPcDateTabsScroll(event) {
				const target = (event && (event.target || event.currentTarget)) || this.getPcDateTabsScrollEl()
				this._pcDateTabsScrollLeft = (target && target.scrollLeft) || 0
				this.updatePcDateTabsScrollState()
			},
			onPcDateTabsWheelNative(event) {
				const el = this.getPcDateTabsScrollEl()
				if (!el || el.scrollWidth <= el.clientWidth) return
				if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
				event.preventDefault()
				el.scrollLeft += event.deltaY
				this._pcDateTabsScrollLeft = el.scrollLeft
				this.updatePcDateTabsScrollState()
			},
			onPcDateTabsMouseDown(event) {
				if (!this.isPc || event.button !== 0) return
				const el = this.getPcDateTabsScrollEl()
				if (!el) return
				this._pcDateTabsDragging = false
				this._pcDateTabsDrag = {
					startX: event.clientX,
					startLeft: el.scrollLeft
				}
				this._pcDateTabsOnMouseMove = (moveEvent) => {
					if (!this._pcDateTabsDrag) return
					const deltaX = moveEvent.clientX - this._pcDateTabsDrag.startX
					if (Math.abs(deltaX) > 4) {
						this._pcDateTabsDragging = true
					}
					el.scrollLeft = this._pcDateTabsDrag.startLeft - deltaX
					this._pcDateTabsScrollLeft = el.scrollLeft
					this.updatePcDateTabsScrollState()
				}
				this._pcDateTabsOnMouseUp = () => {
					document.removeEventListener('mousemove', this._pcDateTabsOnMouseMove)
					document.removeEventListener('mouseup', this._pcDateTabsOnMouseUp)
					this._pcDateTabsDrag = null
					setTimeout(() => {
						this._pcDateTabsDragging = false
					}, 0)
				}
				document.addEventListener('mousemove', this._pcDateTabsOnMouseMove)
				document.addEventListener('mouseup', this._pcDateTabsOnMouseUp)
			},
			updatePcDateTabsScrollState() {
				const el = this.getPcDateTabsScrollEl()
				if (!el) {
					this.pcDateTabsCanScrollPrev = false
					this.pcDateTabsCanScrollNext = false
					return
				}
				const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
				const current = el.scrollLeft
				this._pcDateTabsScrollLeft = current
				this.pcDateTabsCanScrollPrev = current > 2
				this.pcDateTabsCanScrollNext = maxScroll > 2 && current < maxScroll - 2
			},
			scrollPcDateTabsByStep(direction) {
				const el = this.getPcDateTabsScrollEl()
				if (!el || !direction) return
				const step = Math.max(168, Math.floor(el.clientWidth * 0.72))
				const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
				const next = Math.max(0, Math.min(maxScroll, el.scrollLeft + direction * step))
				if (el.scrollTo) {
					el.scrollTo({ left: next, behavior: 'smooth' })
				} else {
					el.scrollLeft = next
				}
				this._pcDateTabsScrollLeft = next
				this.$nextTick(() => this.updatePcDateTabsScrollState())
			},
			scrollPcDateTabIntoView(dateText, animate = true) {
				if (!this.isPc || !dateText) return
				this.$nextTick(() => {
					const query = uni.createSelectorQuery().in(this)
					query.select('.pc-date-tabs-scroll').boundingClientRect()
					query.select(`#${this.getPcDateTabDomId(dateText)}`).boundingClientRect()
					query.exec((res) => {
						const container = res[0]
						const tab = res[1]
						const scrollEl = this.getPcDateTabsScrollEl()
						if (!container || !tab || !scrollEl) return

						const current = scrollEl.scrollLeft || this._pcDateTabsScrollLeft || 0
						const relLeft = tab.left - container.left
						const relRight = relLeft + tab.width
						const padding = 16
						let next = current

						if (relRight > container.width - padding) {
							next = current + (relRight - container.width) + padding
						} else if (relLeft < padding) {
							next = current + relLeft - padding
						} else {
							this.updatePcDateTabsScrollState()
							return
						}

						next = Math.max(0, Math.min(Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth), next))
						if (animate && scrollEl.scrollTo) {
							scrollEl.scrollTo({ left: next, behavior: 'smooth' })
						} else {
							scrollEl.scrollLeft = next
						}
						this._pcDateTabsScrollLeft = next
						this.$nextTick(() => this.updatePcDateTabsScrollState())
					})
				})
			},
			clampDate(dateText) {
				if (dateText < this.minSelectableDate) return this.minSelectableDate
				if (dateText > this.maxSelectableDate) return this.maxSelectableDate
				return dateText
			},
			getDateDiffFromToday(dateText) {
				if (this.isPc) return diffCalendarDays(dateText, this.maxSelectableDate)
				const today = parseDate(this.maxSelectableDate)
				const date = parseDate(dateText)
				return Math.round((today.getTime() - date.getTime()) / 86400000)
			},
			toggleDraw(id) {
				if (this.isDrawOpen(id)) {
					this.openDrawIds = []
					return
				}
				this.openDrawIds = [id]
				const draw = this.draws.find((item) => item.id === id)
				if (draw) {
					this.loadPeriodWinStat(draw)
				}
			},
			isDrawOpen(id) {
				return this.openDrawIds.includes(id)
			},
			getDetailView(id) {
				return this.detailViewMap[id] || 'base'
			},
			setDetailView(id, key) {
				this.$set(this.detailViewMap, id, key)
			},
			getPeriodStatEnterStyle(index) {
				const delay = Math.min(index, 10) * 46
				return {
					animationDelay: `${delay}ms`
				}
			},
			getPeriodStatKey(draw) {
				return draw && draw.issue ? draw.issue : ''
			},
			getPeriodStatState(draw) {
				const key = this.getPeriodStatKey(draw)
				return key ? this.periodWinStatMap[key] : null
			},
			loadPeriodWinStat(draw) {
				const periodNo = this.getPeriodStatKey(draw)
				if (!periodNo) return

				const current = this.periodWinStatMap[periodNo]
				if (current && (current.loading || current.loaded)) return

				this.$set(this.periodWinStatMap, periodNo, {
					loading: true,
					loaded: false,
					data: null,
					error: ''
				})

				queryPeriodWinStat(periodNo)
					.then((data) => {
						this.$set(this.periodWinStatMap, periodNo, {
							loading: false,
							loaded: true,
							data: data || null,
							error: ''
						})
					})
					.catch((error) => {
						console.warn('load period win stat failed', error)
						this.$set(this.periodWinStatMap, periodNo, {
							loading: false,
							loaded: true,
							data: null,
							error: 'load_failed'
						})
					})
			},
			isPeriodStatLoading(draw) {
				const state = this.getPeriodStatState(draw)
				return Boolean(state && state.loading)
			},
			getActivePeriodStatList(draw) {
				const state = this.getPeriodStatState(draw)
				const type = this.getDetailView(draw.id)
				if (!state || !state.data || !Array.isArray(state.data[type])) return []
				return state.data[type]
			},
			getPeriodStatEmptyText(draw) {
				const state = this.getPeriodStatState(draw)
				if (state && state.error) return this.$t('pc.results.periodStatEmpty.loadFailed')
				if (!state || !state.loaded) return this.$t('pc.results.periodStatEmpty.noData')
				if (!state.data) return this.$t('pc.results.periodStatEmpty.notDrawn')
				return this.getDetailView(draw.id) === 'extended'
					? this.$t('pc.results.periodStatEmpty.noExtended')
					: this.$t('pc.results.periodStatEmpty.noBase')
			},
			getGameCodeText(code) {
				const key = `bet.betItem.${code}`
				const translated = this.$t(key)
				return translated !== key ? translated : (code || '--')
			},
			getStatusText(status) {
				const key = `drawStatus.${status}`
				const translated = this.$t(key)
				return translated !== key ? translated : this.$t('drawStatus.pending')
			},
			formatMoney(value) {
				const amount = Number(value || 0)
				return amount.toLocaleString('en-US', {
					minimumFractionDigits: 2,
					maximumFractionDigits: 2
				})
			}
		}
	}
</script>

<style>
	.results-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		overflow: hidden;
		background: var(--th-dk-050b10);
		color: var(--th-paper);
	}

	.page-bg {
		position: fixed;
		inset: 0;
		background:
			radial-gradient(circle at 18% 0%, rgba(15, 214, 108, 0.16), transparent 28%),
			linear-gradient(180deg, var(--th-dk-07131e) 0%, var(--th-dk-050b10) 52%, var(--th-dk-04080d) 100%);
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: var(--real-vh, 100lvh);
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 960rpx;
		margin: 0 auto;
		padding: 28rpx 24rpx calc(142rpx + env(safe-area-inset-bottom));
	}

	.tabs-shell {
		position: sticky;
		top: 8px;
		z-index: 4;
		display: flex;
		align-items: center;
		box-sizing: border-box;
		margin: 0 0 18rpx;
		padding: 8px 12px;
		overflow: visible;
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-radius: 0;
		border-image-source: url('/static/beijn/tanchuang.webp');
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
	}

	.tabs-scroll {
		width: 100%;
		white-space: nowrap;
	}

	.result-tabs {
		display: flex;
		flex-wrap: nowrap;
		gap: 14rpx;
		width: max-content;
		min-width: max-content;
		padding-right: 24rpx;
	}

	.result-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		height: 66rpx;
		padding: 0 28rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 10rpx;
		background: rgba(var(--th-ink-rgb), 0.05);
		color: var(--th-tx-muted-4);
		font-size: 25rpx;
		font-weight: 800;
	}

	.result-tab.is-active {
		border-color: rgba(var(--th-accent-rgb), 0.55);
		background: rgba(var(--th-accent-rgb), 0.14);
		color: var(--th-accent-12);
	}

	.tab-panel {
		display: flex;
		flex-direction: column;
		gap: 22rpx;
	}

	.trend-panel {
		min-height: calc(100vh - 260rpx - env(safe-area-inset-bottom));
		min-height: calc(var(--real-vh, 100lvh) - 260rpx - env(safe-area-inset-bottom));
	}

	.tab-panel.slide-left {
		animation: tabPanelSlideLeft 240ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.tab-panel.slide-right {
		animation: tabPanelSlideRight 240ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	@keyframes tabPanelSlideLeft {
		0% {
			opacity: 0;
			transform: translateX(42rpx);
		}
		100% {
			opacity: 1;
			transform: translateX(0);
		}
	}

	@keyframes tabPanelSlideRight {
		0% {
			opacity: 0;
			transform: translateX(-42rpx);
		}
		100% {
			opacity: 1;
			transform: translateX(0);
		}
	}

	.metric-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 14rpx;
	}

	.metric-card {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		min-height: 112rpx;
		padding: 18rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 12rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.metric-label {
		color: #8996a5;
		font-size: 22rpx;
		font-weight: 700;
	}

	.metric-value {
		color: var(--th-tx-4);
		font-size: 34rpx;
		font-weight: 900;
	}

	.metric-value.green {
		color: #25e07a;
	}

	.metric-value.amber {
		color: #ffc84b;
	}

	.section-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 20rpx;
		padding-top: 4rpx;
	}

	.section-head.compact {
		align-items: center;
		padding-top: 0;
	}

	.section-title {
		display: block;
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
	}

	.section-sub {
		display: block;
		margin-top: 8rpx;
		color: #8794a4;
		font-size: 22rpx;
		line-height: 1.45;
	}

	.section-date {
		flex-shrink: 0;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 800;
	}

	.trend-filter {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 142rpx;
		gap: 10rpx;
		padding: 10rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		border-radius: 14rpx;
		background: rgba(var(--th-dk-06141a-rgb), 0.72);
	}

	.filter-pill {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		height: 58rpx;
		padding: 0 16rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.55);
		border-radius: 10rpx;
		background: #0a0a0a;
		color: #f6d98a;
		font-size: 23rpx;
		font-weight: 850;
		box-sizing: border-box;
	}

	.filter-pill text {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.filter-pill.compact {
		justify-content: center;
		background: #0a0a0a;
		color: #f6d98a;
	}

	.trend-loading {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 82rpx;
		border: 1rpx dashed rgba(var(--th-tx-muted-rgb), 0.22);
		border-radius: 12rpx;
		background: rgba(var(--th-ink-rgb), 0.035);
		color: var(--th-tx-muted-2);
		font-size: 22rpx;
		font-weight: 800;
	}

	.date-switcher {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex-shrink: 0;
	}

	.date-step {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 52rpx;
		height: 52rpx;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: url('/static/beijn/biankuang2.webp') center / 100% 100% no-repeat;
	}

	.date-step.disabled {
		opacity: 0.45;
	}

	.date-picker-trigger {
		display: flex;
		align-items: center;
		gap: 10rpx;
		box-sizing: border-box;
		height: 52rpx;
		padding: 0 16rpx;
		border: 0;
		border-radius: 0;
		background: url('/static/beijn/biankuang2.webp') center / 100% 100% no-repeat;
	}

	.date-mask {
		position: fixed;
		inset: 0;
		z-index: 40;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 24rpx 24rpx calc(24rpx + env(safe-area-inset-bottom));
		background: rgba(0, 0, 0, 0.58);
		box-sizing: border-box;
	}

	.date-panel {
		box-sizing: border-box;
		width: 100%;
		max-width: 760rpx;
		overflow: visible;
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-radius: 0;
		border-image-source: url('/static/beijn/tanchuang.webp');
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
	}

	.date-panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20rpx;
		padding: 24rpx 24rpx 18rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.date-panel-title {
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
	}

	.date-panel-range {
		display: block;
		margin-top: 8rpx;
		color: var(--th-tx-muted);
		font-size: 22rpx;
		font-weight: 700;
	}

	.date-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56rpx;
		height: 56rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.weekday-row {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 8rpx;
		padding: 18rpx 20rpx 8rpx;
		color: #71808f;
		font-size: 21rpx;
		font-weight: 900;
		text-align: center;
	}

	.weekday-row text {
		display: block;
		text-align: center;
	}

	.date-grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 8rpx;
		padding: 0 20rpx 24rpx;
	}

	.date-cell-wrap {
		aspect-ratio: 1 / 1;
		min-height: 70rpx;
	}

	.date-cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 12rpx;
		background: rgba(var(--th-ink-rgb), 0.045);
		box-sizing: border-box;
	}

	.date-cell.is-today {
		border-color: rgba(255, 203, 77, 0.45);
	}

	.date-cell.is-active {
		border-color: rgba(var(--th-accent-rgb), 0.8);
		background: linear-gradient(180deg, rgba(44, 236, 132, 0.32), rgba(var(--th-accent-rgb), 0.18));
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-ink-rgb), 0.07);
	}

	.date-day {
		color: var(--th-tx-4);
		font-size: 26rpx;
		font-weight: 900;
	}

	.date-day-label {
		display: block;
		margin-top: 4rpx;
		color: var(--th-tx-muted);
		font-size: 17rpx;
		font-weight: 800;
	}

	.date-cell.is-active .date-day,
	.date-cell.is-active .date-day-label {
		color: var(--th-accent-8);
	}

	.result-select-mask {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		align-items: flex-end;
		background: rgba(0, 0, 0, 0.6);
	}

	.result-select-sheet {
		width: 100%;
		max-height: 70vh;
		box-sizing: border-box;
		border-style: solid;
		border-width: 24rpx;
		border-color: transparent;
		border-radius: 0;
		border-image-source: url('/static/beijn/chouti.webp');
		border-image-slice: 12 fill;
		border-image-width: 24rpx;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
		box-shadow: none;
		animation: resultSheetUp 220ms ease;
		overflow: visible;
	}

	.result-select-sheet.is-period {
		border-image-source: url('/static/beijn/tanchuang.webp');
	}

	@keyframes resultSheetUp {
		from {
			opacity: 0;
			transform: translateY(100%);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.result-select-handle {
		width: 64rpx;
		height: 6rpx;
		margin: 20rpx auto 0;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.18);
	}

	.result-select-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20rpx;
		padding: 20rpx 32rpx 16rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}

	.result-select-title {
		color: rgba(var(--th-tx-rgb), 0.78);
		font-size: 26rpx;
		font-weight: 900;
	}

	.result-select-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48rpx;
		height: 48rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.055);
	}

	.result-select-options {
		max-height: 560rpx;
		padding: 8rpx 0 calc(env(safe-area-inset-bottom) + 16rpx);
		box-sizing: border-box;
	}

	.result-select-option {
		display: flex;
		align-items: center;
		gap: 14rpx;
		min-height: 76rpx;
		padding: 0 28rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.05);
	}

	.result-select-option.active {
		background: rgba(var(--th-accent-rgb), 0.06);
	}

	.result-select-check {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32rpx;
		height: 32rpx;
	}

	.result-select-option-label {
		flex: 1;
		min-width: 0;
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 26rpx;
		font-weight: 750;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.result-select-option.active .result-select-option-label {
		color: var(--th-accent);
		font-weight: 950;
	}

	.draw-list {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	.draw-card {
		box-sizing: border-box;
		overflow: visible;
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-radius: 0;
		border-image-source: url('/static/beijn/tanchuang.webp');
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
	}

	.empty-result {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		min-height: 220rpx;
		padding: 32rpx 24rpx;
		border: 1rpx dashed rgba(var(--th-ink-rgb), 0.1);
		border-radius: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.045);
		text-align: center;
	}

	.empty-title {
		color: var(--th-tx-2);
		font-size: 28rpx;
		font-weight: 900;
	}

	.empty-desc {
		color: var(--th-tx-muted-2);
		font-size: 22rpx;
		font-weight: 700;
	}

	.draw-main {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto 28rpx;
		align-items: center;
		gap: 18rpx;
		padding: 22rpx 20rpx;
	}

	.draw-info {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.draw-name {
		color: var(--th-tx-bright);
		font-size: 29rpx;
		font-weight: 900;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.draw-issue {
		color: #7e8d9d;
		font-size: 21rpx;
		font-weight: 700;
	}

	.draw-time-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12rpx;
	}

	.draw-time-top {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.draw-time {
		color: var(--th-tx-soft);
		font-size: 26rpx;
		font-weight: 900;
	}

	.draw-result-inline {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8rpx;
		width: 100%;
	}

	.draw-result-num {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: linear-gradient(180deg, #17c85a, #087934);
		color: #ffffff;
		font-size: 20rpx;
		font-weight: 900;
	}

	.draw-result-mp-label {
		margin-left: 6rpx;
		color: rgba(var(--th-tx-rgb), 0.6);
		font-size: 18rpx;
		font-weight: 900;
	}

	.draw-result-mp {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36rpx;
		height: 36rpx;
		border-radius: 50%;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1;
	}

	.draw-result-mp.is-win {
		background: linear-gradient(180deg, #17c85a, #087934);
		color: #ffffff;
	}

	.draw-result-mp.is-lose {
		background: rgba(var(--th-ink-rgb), 0.16);
		color: rgba(var(--th-ink-rgb), 0.86);
	}

	.status-pill {
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
		min-width: 104rpx;
		height: 42rpx;
		justify-content: center;
		border-radius: 999rpx;
		font-size: 20rpx;
		font-weight: 900;
	}

	.status-dot {
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
		background: currentColor;
	}

	.status-opened {
		background: rgba(17, 198, 102, 0.14);
		color: var(--th-accent-8);
	}

	.status-pending {
		background: rgba(255, 191, 59, 0.16);
		color: var(--th-gold-5);
	}

	.status-selling {
		background: rgba(var(--th-accent-rgb), 0.14);
		color: var(--th-accent-8);
	}

	.status-closed {
		background: rgba(255, 139, 61, 0.16);
		color: #ff9b55;
	}

	.status-drawing {
		background: rgba(34, 161, 255, 0.16);
		color: #53c6ff;
		animation: statusPulse 1.2s ease-in-out infinite;
	}

	.status-cancelled {
		background: rgba(149, 160, 174, 0.16);
		color: #9da8b5;
	}

	@keyframes statusPulse {
		0%, 100% {
			box-shadow: 0 0 0 rgba(34, 161, 255, 0);
		}
		50% {
			box-shadow: 0 0 18rpx rgba(34, 161, 255, 0.36);
		}
	}

	.draw-detail {
		animation: drawDetailIn 220ms cubic-bezier(0.16, 1, 0.3, 1);
		transform-origin: top center;
		padding: 0 16rpx 16rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}

	@keyframes drawDetailIn {
		0% {
			opacity: 0;
			transform: translateY(-10rpx) scaleY(0.96);
		}
		100% {
			opacity: 1;
			transform: translateY(0) scaleY(1);
		}
	}

	.detail-tabs {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8rpx;
		padding: 12rpx 0;
	}

	.detail-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 50rpx;
		border-radius: 9rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
		color: #91a0ad;
		font-size: 21rpx;
		font-weight: 800;
	}

	.detail-tab.is-active {
		background: rgba(var(--th-accent-rgb), 0.16);
		color: var(--th-accent-3);
	}

	.play-list,
	.detail-table,
	.missing-list {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.play-row,
	.table-row,
	.missing-row,
	.rank-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		min-height: 70rpx;
		padding: 14rpx 16rpx;
		border-radius: 10rpx;
		background: rgba(var(--th-ink-rgb), 0.045);
	}

	.play-copy {
		display: flex;
		flex-direction: column;
		gap: 5rpx;
	}

	.play-name,
	.table-row text:first-child {
		color: var(--th-tx-2);
		font-size: 24rpx;
		font-weight: 900;
	}

	.play-desc {
		color: var(--th-tx-muted-3);
		font-size: 20rpx;
		font-weight: 700;
	}

	.number-group {
		display: flex;
		align-items: center;
		gap: 10rpx;
		flex-wrap: wrap;
		justify-content: flex-end;
	}

	.result-number {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 42rpx;
		height: 42rpx;
		border-radius: 50%;
		background: linear-gradient(180deg, #17c85a, #087934);
		color: var(--th-tx-strong);
		font-size: 22rpx;
		font-weight: 900;
	}

	.result-mp-label {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48rpx;
		height: 40rpx;
		margin-left: 2rpx;
		border: 1rpx solid rgba(125, 148, 171, 0.42);
		border-radius: 8rpx;
		color: rgba(var(--th-tx-rgb), 0.9);
		font-size: 18rpx;
		font-weight: 900;
	}

	.result-mp-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.result-mp-ball.is-win {
		background: linear-gradient(180deg, var(--th-accent-4), #078a38);
		color: var(--th-tx-strong);
	}

	.result-mp-ball.is-lose {
		background: rgba(var(--th-ink-rgb), 0.3);
		color: rgba(var(--th-ink-rgb), 0.9);
		line-height: 44rpx;
		text-align: center;
	}

	.table-row text:last-child {
		color: #30e77f;
		font-size: 24rpx;
		font-weight: 900;
	}

	.period-stat-state {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 92rpx;
		border: 1rpx dashed rgba(var(--th-tx-muted-rgb), 0.24);
		border-radius: 10rpx;
		background: rgba(var(--th-ink-rgb), 0.035);
		color: var(--th-tx-muted-2);
		font-size: 21rpx;
		font-weight: 800;
	}

	.period-stat-list {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.period-stat-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		min-height: 62rpx;
		padding: 12rpx 14rpx;
		border: 1rpx solid rgba(49, 231, 127, 0.12);
		border-radius: 10rpx;
		background: linear-gradient(90deg, rgba(var(--th-dk-0c1f2f-rgb), 0.92), rgba(var(--th-dk-07141f-rgb), 0.86));
		opacity: 0;
		transform: translateY(-18rpx) scale(0.985);
		animation: periodStatEnter 520ms cubic-bezier(0.2, 1.45, 0.34, 1) both;
	}

	.period-stat-copy,
	.period-stat-values {
		display: flex;
		flex-direction: column;
		gap: 3rpx;
		min-width: 0;
	}

	.period-stat-values {
		align-items: flex-end;
		flex-shrink: 0;
	}

	.period-stat-name {
		color: var(--th-tx-2);
		font-size: 23rpx;
		font-weight: 900;
	}

	.period-stat-count {
		color: #ffb14a;
		font-size: 19rpx;
		font-weight: 950;
	}

	.period-stat-amount {
		color: var(--th-accent-3);
		font-size: 23rpx;
		font-weight: 950;
	}

	/* PC 展开的中奖数据只留中奖人数（金额已移除）：字号放大一档，配色换成深绿。
	   accent-14 是「明绿数值」专用令牌，浅色主题下自动压成深绿 #1f6535 */
	.results-page.is-pc .period-stat-count {
		font-size: 25rpx;
		color: var(--th-accent-14);
	}

	@keyframes periodStatEnter {
		0% {
			opacity: 0;
			transform: translateY(-22rpx) scale(0.985);
		}

		68% {
			opacity: 1;
			transform: translateY(5rpx) scale(1.01);
		}

		100% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	.analysis-summary {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12rpx;
	}

	.analysis-summary-card {
		position: relative;
		min-height: 96rpx;
		padding: 16rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 12rpx;
		background: #0a0a0a;
		box-sizing: border-box;
	}

	.summary-label,
	.summary-sub {
		display: block;
		color: #f6d98a;
		font-size: 20rpx;
		font-weight: 800;
	}

	.summary-label-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.summary-help {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28rpx;
		height: 28rpx;
		border: 1rpx solid rgba(var(--th-tx-muted-rgb), 0.38);
		border-radius: 50%;
		color: var(--th-tx-muted);
		font-size: 18rpx;
		font-weight: 950;
		line-height: 1;
	}

	.summary-tip {
		position: absolute;
		left: 12rpx;
		right: 12rpx;
		top: calc(-80% );
		z-index: 5;
		padding: 14rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 10rpx;
		background: rgba(var(--th-dk-08141f-rgb), 0.98);
		box-shadow: 0 12rpx 28rpx rgba(var(--th-shadow-rgb), 0.32);
		color: var(--th-tx-soft);
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.45;
	}

	.summary-value {
		display: inline-block;
		margin-top: 8rpx;
		color: #ffffff;
		font-size: 25rpx;
		font-weight: 950;
	}

	.summary-sub {
		display: inline-block;
		margin-left: 4rpx;
	}

	.summary-sub.block {
		display: block;
		margin-top: 6rpx;
		margin-left: 0;
		font-size: 18rpx;
	}

	.summary-balls {
		display: flex;
		align-items: center;
		gap: 6rpx;
		margin-top: 10rpx;
		flex-wrap: wrap;
	}

	.summary-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 30rpx;
		height: 30rpx;
		border-radius: 50%;
		background: #d4af37;
		color: #1a1408;
		font-size: 18rpx;
		font-weight: 900;
	}

	.analysis-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
	}

	.analysis-sort {
		display: flex;
		gap: 8rpx;
		padding: 6rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 12rpx;
		background: #0a0a0a;
	}

	.analysis-sort-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 50rpx;
		padding: 0 18rpx;
		border-radius: 9rpx;
		color: rgba(246, 217, 138, 0.72);
		font-size: 22rpx;
		font-weight: 900;
	}

	.analysis-sort-btn.active {
		background: #d4af37;
		color: #1a1408;
	}

	.analysis-note {
		flex: 1;
		color: #7e8d9d;
		font-size: 19rpx;
		font-weight: 800;
		text-align: right;
	}

	.analysis-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 14rpx;
	}

	.analysis-card,
	.rank-panel {
		padding: 18rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.4);
		border-radius: 12rpx;
		background: #0a0a0a;
	}

	.analysis-grid.enhanced .analysis-card {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		overflow: hidden;
		transition: border-color 180ms ease, background 180ms ease;
	}

	.analysis-card.hot {
		border-color: rgba(255, 87, 96, 0.24);
	}

	.analysis-card.normal {
		border-color: rgba(var(--th-amber-4-rgb), 0.22);
	}

	.analysis-card.cold {
		border-color: rgba(60, 150, 255, 0.24);
	}

	.analysis-card.expanded {
		grid-column: 1 / -1;
		background: #0a0a0a;
	}

	.analysis-card-head,
	.analysis-card-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
	}

	.analysis-num {
		color: #ffffff;
		font-size: 38rpx;
		font-weight: 950;
	}

	.heat-badge {
		flex-shrink: 0;
		padding: 6rpx 10rpx;
		border-radius: 999rpx;
		font-size: 18rpx;
		font-weight: 950;
	}

	.heat-badge.hot {
		background: rgba(255, 76, 91, 0.12);
		color: #ff6775;
	}

	.heat-badge.normal {
		background: rgba(var(--th-amber-4-rgb), 0.14);
		color: var(--th-amber-solid);
	}

	.heat-badge.cold {
		background: rgba(66, 156, 255, 0.13);
		color: #76b8ff;
	}

	.analysis-track,
	.missing-track {
		position: relative;
		height: 12rpx;
		margin-top: 14rpx;
		overflow: hidden;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.analysis-fill {
		position: relative;
		z-index: 1;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, var(--th-accent-7), #ffcc4d);
		transform-origin: left center;
		animation: analysisBarGrow 680ms cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.analysis-fill.hot {
		background: linear-gradient(90deg, var(--th-red-5), var(--th-gold-4));
	}

	.analysis-fill.normal {
		background: linear-gradient(90deg, var(--th-amber-solid), #ffd166);
	}

	.analysis-fill.cold {
		background: linear-gradient(90deg, #2d8df0, var(--th-sky-bright));
	}

	.analysis-mean-line {
		position: absolute;
		top: -6rpx;
		bottom: -6rpx;
		z-index: 2;
		width: 2rpx;
		background: rgba(var(--th-ink-rgb), 0.72);
		box-shadow: 0 0 0 1rpx rgba(var(--th-shadow-rgb), 0.18);
	}

	@keyframes analysisBarGrow {
		from {
			transform: scaleX(0);
		}
		to {
			transform: scaleX(1);
		}
	}

	.analysis-meta,
	.rank-copy,
	.missing-copy {
		display: block;
		margin-top: 10rpx;
		color: rgba(255, 255, 255, 0.78);
		font-size: 21rpx;
		font-weight: 700;
	}

	.missing-inline {
		color: var(--th-tx-muted-2);
		font-size: 20rpx;
		font-weight: 850;
	}

	.missing-inline.critical {
		color: var(--th-red-6);
	}

	.sparkline {
		display: flex;
		align-items: flex-end;
		justify-content: flex-end;
		gap: 5rpx;
		height: 34rpx;
		min-width: 106rpx;
	}

	.spark-bar {
		width: 5rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.12);
		opacity: 0;
		transform: translateY(8rpx) scaleY(0.7);
		transform-origin: bottom center;
		animation: sparklineFadeIn 420ms cubic-bezier(0.2, 1.35, 0.34, 1) both;
	}

	.spark-bar.active {
		background: var(--th-accent-3);
	}

	.analysis-card.hot .spark-bar.active {
		background: #ff5968;
	}

	.analysis-card.cold .spark-bar.active {
		background: #52aaff;
	}

	@keyframes sparklineFadeIn {
		0% {
			opacity: 0;
			transform: translateY(8rpx) scaleY(0.7);
		}
		100% {
			opacity: 1;
			transform: translateY(0) scaleY(1);
		}
	}

	.position-detail {
		margin-top: 4rpx;
		padding-top: 16rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}

	.position-detail-title {
		display: block;
		color: #9aacba;
		font-size: 21rpx;
		font-weight: 850;
	}

	.position-bars {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 14rpx;
		margin-top: 18rpx;
	}

	.position-bar-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
	}

	.position-label,
	.position-count {
		color: var(--th-tx-muted-2);
		font-size: 19rpx;
		font-weight: 850;
	}

	.position-bar-track {
		display: flex;
		align-items: flex-end;
		width: 100%;
		height: 76rpx;
		border-radius: 8rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
		overflow: hidden;
	}

	.position-bar-fill {
		width: 100%;
		border-radius: 8rpx 8rpx 0 0;
		background: linear-gradient(180deg, #ff6b72, var(--th-gold-4));
	}

	.trend-scroll {
		width: 100%;
	}

	.trend-scroll ::-webkit-scrollbar,
	.trend-y-scroll ::-webkit-scrollbar,
	.trend-foot-scroll ::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.trend-position-scroll {
		width: 100%;
		white-space: nowrap;
	}

	.trend-position-tabs {
		display: flex;
		gap: 10rpx;
		width: max-content;
		min-width: 100%;
		padding: 2rpx 0;
	}

	.trend-position-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		height: 52rpx;
		padding: 0 20rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 10rpx;
		background: #0a0a0a;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 900;
	}

	.trend-position-tab.active {
		border-color: #d4af37;
		background: #d4af37;
		color: #1a1408;
	}

	.trend-table-zone {
		width: 100%;
		margin-bottom: 32rpx;
		overflow: hidden;
	}

	.trend-y-scroll {
		width: 100%;
		height: calc(100vh - 650rpx - env(safe-area-inset-bottom));
		height: calc(var(--real-vh, 100lvh) - 650rpx - env(safe-area-inset-bottom));
		min-height: 520rpx;
		max-height: 900rpx;
		border-radius: 12rpx 12rpx 0 0;
	}

	.trend-foot-scroll {
		width: 100%;
		border: 1rpx solid rgba(212, 175, 55, 0.35);
		border-top: 0;
		border-radius: 0 0 12rpx 12rpx;
		background: #0a0a0a;
	}

	.trend-foot-table {
		min-width: 820rpx;
		overflow: hidden;
		border-radius: 0 0 12rpx 12rpx;
	}

	.trend-table {
		min-width: 820rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.35);
		border-radius: 12rpx 12rpx 0 0;
		overflow: visible;
		background: #0a0a0a;
	}

	.trend-head,
	.trend-row,
	.trend-foot-row {
		display: grid;
		grid-template-columns: 104rpx repeat(10, 58rpx);
		align-items: center;
		min-height: 60rpx;
		border-bottom: 1rpx solid rgba(212, 175, 55, 0.16);
	}

	.trend-head {
		position: sticky;
		top: 0;
		z-index: 8;
		background: #141414;
		backdrop-filter: none;
	}

	.trend-row {
		position: relative;
		background: #0a0a0a;
	}

	.trend-row.latest {
		background: #1a160c;
	}

	.trend-row:last-child {
		border-bottom: 0;
	}

	.trend-issue {
		position: sticky;
		left: 0;
		z-index: 4;
		display: flex;
		align-items: center;
		height: 100%;
		padding-left: 16rpx;
		background: #0a0a0a;
		color: #f6d98a;
		font-size: 20rpx;
		font-weight: 800;
	}

	.trend-head .trend-issue {
		z-index: 9;
		background: #141414;
	}

	.trend-issue.foot {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 18rpx;
	}

	.trend-cell {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 60rpx;
		color: rgba(255, 255, 255, 0.78);
		font-size: 18rpx;
		font-weight: 900;
		overflow: visible;
	}

	.trend-cell.head {
		height: 60rpx;
		color: #f6d98a;
	}

	.trend-cell.big-zone {
		background: #111111;
	}

	.trend-point {
		position: relative;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 38rpx;
		height: 38rpx;
		border-radius: 50%;
		background: #d4af37;
		color: #1a1408;
		font-size: 20rpx;
		font-weight: 950;
		opacity: 0;
		animation: trendPointIn 360ms ease both;
	}

	.trend-cell.critical .trend-point {
		background: #ff4f62;
		color: var(--th-tx-strong);
		box-shadow: 0 0 16rpx rgba(255, 79, 98, 0.45);
	}

	/* MP 走势:× 列的命中点(=该期未中 Multiplicador)用红点区分,✓ 列沿用绿点 */
	.trend-point.mp-miss {
		background: #ff4f62;
		color: #fff;
	}

	.trend-missing-text {
		position: relative;
		z-index: 2;
		color: rgba(255, 255, 255, 0.62);
		font-size: 17rpx;
		font-weight: 850;
	}

	.trend-cell.critical .trend-missing-text {
		color: var(--th-red-6);
	}

	.trend-line-segment {
		position: absolute;
		left: 50%;
		top: 50%;
		z-index: 1;
		height: 3rpx;
		border-radius: 999rpx;
		background: #d4af37;
		transform-origin: left center;
		animation: trendLineDraw 520ms ease both;
	}

	.trend-foot-row {
		min-height: 50rpx;
		background: #0a0a0a;
	}

	.trend-cell.foot {
		height: 50rpx;
		color: rgba(var(--th-tx-rgb), 0.82);
		font-size: 18rpx;
	}

	.trend-cell.foot.critical {
		color: var(--th-red-6);
	}

	@keyframes trendPointIn {
		from {
			opacity: 0;
			transform: scale(0.6);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	@keyframes trendLineDraw {
		from {
			opacity: 0;
			clip-path: inset(0 100% 0 0);
		}
		to {
			opacity: 1;
			clip-path: inset(0 0 0 0);
		}
	}

	.hot-cold-board {
		padding: 22rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 16rpx;
		background: #0a0a0a;
		box-shadow: none;
	}

	.hot-cold-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 18rpx;
		margin-bottom: 16rpx;
	}

	.hot-cold-title,
	.hot-cold-desc {
		display: block;
	}

	.hot-cold-title {
		color: #f6d98a;
		font-size: 30rpx;
		font-weight: 950;
	}

	.hot-cold-desc,
	.hot-cold-sample {
		color: rgba(246, 217, 138, 0.78);
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.45;
	}

	.hot-cold-desc {
		margin-top: 8rpx;
	}

	.hot-cold-sample {
		flex-shrink: 0;
		padding-top: 4rpx;
		text-align: right;
	}

	.hot-cold-list {
		display: flex;
		flex-direction: column;
	}

	.hot-cold-row {
		display: flex;
		align-items: center;
		gap: 18rpx;
		min-height: 78rpx;
		padding: 14rpx 0;
		border-bottom: 1rpx solid rgba(212, 175, 55, 0.16);
	}

	.hot-cold-row:last-child {
		border-bottom: 0;
	}

	.hot-cold-chip {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 56rpx;
		height: 56rpx;
		border-radius: 50%;
		color: #07121d;
		font-size: 26rpx;
		font-weight: 950;
	}

	.hot-cold-main {
		flex: 1;
		min-width: 0;
	}

	.hot-cold-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-bottom: 10rpx;
	}

	.hot-cold-count {
		display: flex;
		align-items: baseline;
		gap: 10rpx;
		color: #ffffff;
		font-size: 24rpx;
		font-weight: 950;
	}

	.hot-cold-diff {
		font-size: 21rpx;
		font-weight: 900;
	}

	.hot-cold-missing {
		flex-shrink: 0;
		color: rgba(255, 255, 255, 0.72);
		font-size: 20rpx;
		font-weight: 850;
	}

	.hot-cold-missing.critical {
		color: #f6d98a;
	}

	.hot-cold-track {
		position: relative;
		height: 12rpx;
		overflow: hidden;
		border-radius: 999rpx;
		background: #1c1c1c;
	}

	.hot-cold-fill {
		position: relative;
		z-index: 1;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, #a7adb4, #d5d9de);
		transform-origin: left center;
		animation: analysisBarGrow 680ms cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.hot-cold-chip.rank-0 { background: #f6d98a; color: #1a1408; }
	.hot-cold-chip.rank-1 { background: #e4c56a; color: #1a1408; }
	.hot-cold-chip.rank-2 { background: #d4af37; color: #1a1408; }
	.hot-cold-chip.rank-3 { background: #c4a04a; color: #1a1408; }
	.hot-cold-chip.rank-4 { background: #a8883d; color: #1a1408; }
	.hot-cold-chip.rank-5 { background: #8c7340; color: #f6d98a; }
	.hot-cold-chip.rank-6 { background: #6f5e3a; color: #f6d98a; }
	.hot-cold-chip.rank-7 { background: #574c36; color: #f6d98a; }
	.hot-cold-chip.rank-8 { background: #433e34; color: #f6d98a; }
	.hot-cold-chip.rank-9 { background: #2f2c28; color: #f6d98a; }

	.hot-cold-diff.rank-0 { color: #f6d98a; }
	.hot-cold-diff.rank-1 { color: #e4c56a; }
	.hot-cold-diff.rank-2 { color: #d4af37; }
	.hot-cold-diff.rank-3 { color: #c4a04a; }
	.hot-cold-diff.rank-4,
	.hot-cold-diff.rank-5 { color: #a8883d; }
	.hot-cold-diff.rank-6 { color: #8c7340; }
	.hot-cold-diff.rank-7 { color: #6f5e3a; }
	.hot-cold-diff.rank-8 { color: #c4b48a; }
	.hot-cold-diff.rank-9 { color: #b7aa90; }

	.hot-cold-row.rank-0 .hot-cold-fill { background: #f6d98a; }
	.hot-cold-row.rank-1 .hot-cold-fill { background: #e4c56a; }
	.hot-cold-row.rank-2 .hot-cold-fill { background: #d4af37; }
	.hot-cold-row.rank-3 .hot-cold-fill { background: #c4a04a; }
	.hot-cold-row.rank-4 .hot-cold-fill { background: #a8883d; }
	.hot-cold-row.rank-5 .hot-cold-fill { background: #8c7340; }
	.hot-cold-row.rank-6 .hot-cold-fill { background: #6f5e3a; }
	.hot-cold-row.rank-7 .hot-cold-fill { background: #574c36; }
	.hot-cold-row.rank-8 .hot-cold-fill { background: #433e34; }
	.hot-cold-row.rank-9 .hot-cold-fill { background: #8a8070; }

	.hot-cold-mean-line {
		position: absolute;
		top: -8rpx;
		bottom: -8rpx;
		z-index: 2;
		width: 2rpx;
		background: #f6d98a;
		box-shadow: none;
	}

	.two-column {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16rpx;
	}

	.rank-panel {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.rank-number,
	.missing-num {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 54rpx;
		height: 54rpx;
		border-radius: 50%;
		color: #05110a;
		font-size: 24rpx;
		font-weight: 900;
	}

	.rank-number.hot {
		background: #2aed83;
	}

	.rank-number.cold {
		background: #5ab7ff;
	}

	.missing-num {
		flex-shrink: 0;
		background: var(--th-gold-5);
	}

	.missing-body {
		flex: 1;
		min-width: 0;
	}

	.missing-track {
		margin-top: 0;
	}

	.missing-fill {
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, var(--th-gold-5), var(--th-orange-2));
	}

	.missing-board {
		padding: 22rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 16rpx;
		background: #0a0a0a;
		box-shadow: none;
	}

	.missing-board-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 18rpx;
		margin-bottom: 16rpx;
	}

	.missing-board-title,
	.missing-board-desc {
		display: block;
	}

	.missing-board-title {
		color: #f6d98a;
		font-size: 30rpx;
		font-weight: 950;
	}

	.missing-board-desc,
	.missing-board-sort {
		color: rgba(246, 217, 138, 0.78);
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.45;
	}

	.missing-board-desc {
		margin-top: 8rpx;
	}

	.missing-board-sort {
		flex-shrink: 0;
		padding-top: 4rpx;
	}

	.missing-rank-list {
		display: flex;
		flex-direction: column;
	}

	.missing-rank-row {
		display: flex;
		align-items: center;
		gap: 18rpx;
		min-height: 78rpx;
		padding: 14rpx 0;
		border-bottom: 1rpx solid rgba(212, 175, 55, 0.16);
	}

	.missing-rank-row:last-child {
		border-bottom: 0;
	}

	.missing-rank-chip {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 56rpx;
		height: 56rpx;
		border-radius: 50%;
		color: #07121d;
		font-size: 26rpx;
		font-weight: 950;
	}

	.missing-rank-chip.critical {
		background: #f6d98a;
		color: #1a1408;
	}

	.missing-rank-chip.over {
		background: #d4af37;
		color: #1a1408;
	}

	.missing-rank-chip.normal {
		background: #8c7340;
		color: #f6d98a;
	}

	.missing-rank-chip.fresh {
		background: #2f2c28;
		color: #f6d98a;
	}

	.missing-rank-main {
		flex: 1;
		min-width: 0;
	}

	.missing-rank-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-bottom: 10rpx;
	}

	.missing-state {
		flex-shrink: 0;
		padding: 5rpx 12rpx;
		border-radius: 999rpx;
		font-size: 19rpx;
		font-weight: 950;
	}

	.missing-state.critical {
		background: rgba(246, 217, 138, 0.16);
		color: #f6d98a;
	}

	.missing-state.over {
		background: rgba(212, 175, 55, 0.16);
		color: #d4af37;
	}

	.missing-state.normal {
		background: rgba(140, 115, 64, 0.22);
		color: #c4b48a;
	}

	.missing-state.fresh {
		background: rgba(255, 255, 255, 0.08);
		color: rgba(246, 217, 138, 0.72);
	}

	.missing-rank-values {
		color: rgba(255, 255, 255, 0.82);
		font-size: 20rpx;
		font-weight: 850;
		text-align: right;
	}

	.missing-rank-track {
		position: relative;
		height: 12rpx;
		overflow: hidden;
		border-radius: 999rpx;
		background: #1c1c1c;
	}

	.missing-rank-fill {
		position: relative;
		z-index: 1;
		height: 100%;
		border-radius: inherit;
		background: #bfc4ca;
		transform-origin: left center;
		animation: analysisBarGrow 680ms cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.missing-rank-fill.critical {
		background: #f6d98a;
	}

	.missing-rank-fill.over {
		background: #d4af37;
	}

	.missing-rank-fill.normal {
		background: #8c7340;
	}

	.missing-rank-fill.fresh {
		background: #8a8070;
	}

	.missing-rank-mean-line {
		position: absolute;
		top: -8rpx;
		bottom: -8rpx;
		z-index: 2;
		width: 2rpx;
		background: #f6d98a;
		box-shadow: none;
	}

	@media screen and (max-width: 420px) {
		.metric-grid,
		.two-column {
			grid-template-columns: 1fr;
		}

		.analysis-grid.enhanced {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.results-page.is-pc {
		min-height: calc(100vh - 64px);
		min-height: calc(var(--real-vh, 100lvh) - 64px);
		background: var(--pc-unified-page-bg, var(--th-bg));
		color: var(--th-tx-strong);
	}

	.results-page.is-pc .page-bg {
		background: var(--pc-unified-page-bg, var(--th-bg));
	}

	.results-page.is-pc .content-scroll {
		height: calc(100vh - 64px);
		height: calc(var(--real-vh, 100lvh) - 64px);
	}

	.results-page.is-pc .page-content {
		max-width: 1280px;
		padding: 24px 14px 48px;
	}

	.results-page.is-pc .pc-unified-page {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.results-page.is-pc .pc-main-grid {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.results-page.is-pc .pc-panel-title {
		color: var(--th-tx-strong);
		font-size: 17px;
		font-weight: 900;
		line-height: 1.2;
	}

	.results-page.is-pc .pc-schedule-panel {
		height: fit-content;
	}

	/* pc-surface 之前没有任何样式，日历/分析两块都是裸的，这里补上卡片底 */
	.results-page.is-pc .pc-surface {
		box-sizing: border-box;
		padding: 18px 20px 20px;
		border: 1px solid rgba(var(--th-ink-rgb), 0.07);
		border-radius: 16px;
		background: var(--th-card);
		box-shadow: 0 8px 26px rgba(var(--th-shadow-rgb), 0.06);
	}

	/* 场次名不再截断：号码换行到第二行左对齐，名称拿回整行宽度 */
	.results-page.is-pc .draw-main {
		grid-template-rows: auto auto;
		align-items: start;
	}

	.results-page.is-pc .draw-info {
		grid-column: 1;
		grid-row: 1;
	}

	.results-page.is-pc .draw-name {
		overflow: visible;
		text-overflow: clip;
		white-space: normal;
		line-height: 1.25;
	}

	/* display: contents 让时间行和号码行直接参与外层网格，各自占一行 */
	.results-page.is-pc .draw-time-wrap {
		display: contents;
	}

	.results-page.is-pc .draw-time-top {
		grid-column: 2;
		grid-row: 1;
		align-self: center;
	}

	.results-page.is-pc .draw-main > .uni-icons,
	.results-page.is-pc .draw-main > uni-icons {
		grid-column: 3;
		grid-row: 1;
		align-self: center;
	}

	.results-page.is-pc .draw-result-inline {
		grid-column: 1 / -1;
		grid-row: 2;
		flex-wrap: wrap;
		justify-content: flex-start;
	}

	.results-page.is-pc .pc-date-tabs-rail {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-width: 0;
		margin-top: 20px;
		margin-bottom: 20px;
	}

	/* 走势表头部（标题 + 位次切换）与表格之间留白 */
	.results-page.is-pc .pc-trend-panel .pc-panel-head {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 20px;
		margin-bottom: 18px;
	}

	.results-page.is-pc .pc-trend-panel .pc-panel-head .pc-panel-title {
		flex-shrink: 0;
	}

	/* 基础样式里的 min-width: 100% 会把位次按钮撑满整行、压到标题上 */
	.results-page.is-pc .pc-trend-position-tabs {
		width: auto;
		min-width: 0;
	}

	.results-page.is-pc .pc-date-tabs-nav {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 52px;
		box-sizing: border-box;
		border: 1px solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 10px;
		background: rgba(var(--th-ink-rgb), 0.05);
		cursor: pointer;
		transition: opacity 0.15s ease, background 0.15s ease;
	}

	.results-page.is-pc .pc-date-tabs-nav:hover:not(.disabled) {
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.results-page.is-pc .pc-date-tabs-nav.disabled {
		opacity: 0.35;
		cursor: default;
		pointer-events: none;
	}

	.results-page.is-pc .pc-date-tabs-scroll {
		flex: 1;
		min-width: 0;
		min-height: 52px;
		overflow-x: auto;
		overflow-y: visible;
		-webkit-overflow-scrolling: touch;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
		cursor: grab;
	}

	.results-page.is-pc .pc-date-tabs-scroll:active {
		cursor: grabbing;
	}

	.results-page.is-pc .pc-date-tabs-scroll::-webkit-scrollbar {
		display: none;
	}

	.results-page.is-pc .pc-date-tabs {
		display: flex;
		align-items: center;
		flex-wrap: nowrap;
		gap: 8px;
		width: max-content;
		min-height: 52px;
	}

	.results-page.is-pc .pc-date-tab {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3px;
		flex: 0 0 auto;
		box-sizing: border-box;
		min-width: 80px;
		height: 54px;
		padding: 0 12px;
		border: 1px solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 10px;
		background: rgba(var(--th-panel-rgb), 0.92);
		cursor: pointer;
		transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
	}

	.results-page.is-pc .pc-date-tab.today:not(.active) {
		border-color: rgba(var(--th-ink-rgb), 0.18);
	}

	.results-page.is-pc .pc-date-tab.active {
		border-color: rgba(var(--th-accent-rgb), 0.45);
		background: rgba(var(--th-accent-rgb), 0.12);
	}

	.results-page.is-pc .pc-date-tab-main {
		color: var(--th-tx-strong);
		font-size: 14px;
		font-weight: 900;
		line-height: 1.2;
	}

	.results-page.is-pc .pc-date-tab-sub {
		color: var(--th-tx-muted);
		font-size: 12px;
		font-weight: 700;
		line-height: 1.2;
	}

	.results-page.is-pc .pc-date-tab.active .pc-date-tab-main,
	.results-page.is-pc .pc-date-tab.active .pc-date-tab-sub {
		color: var(--th-accent-12);
	}

	.results-page.is-pc .pc-draw-list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
		gap: 14px;
	}

	.results-page.is-pc .pc-analysis-panel {
		height: fit-content;
	}

	/* 统计区四个模块合并成 tab，一次只显示一个；tab 栏放在卡片内部顶部 */
	.results-page.is-pc .pc-stats-shell {
		display: flex;
		flex-direction: column;
	}

	.results-page.is-pc .pc-stats-tabs {
		display: inline-flex;
		align-self: flex-start;
		align-items: center;
		gap: 6px;
		margin-bottom: 18px;
		padding: 4px;
		border-radius: 12px;
		background: rgba(var(--th-ink-rgb), 0.05);
	}

	/* 模块自身不再是独立卡片，去掉内边距避免和 shell 叠加 */
	.results-page.is-pc .pc-stats-shell .pc-analysis-panel,
	.results-page.is-pc .pc-stats-shell .pc-stats-section {
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
	}

	.results-page.is-pc .pc-stats-tab {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 104px;
		height: 34px;
		padding: 0 16px;
		border-radius: 9px;
		color: rgba(var(--th-tx-rgb), 0.7);
		font-size: 13px;
		font-weight: 800;
		cursor: pointer;
		transition: background 160ms ease, color 160ms ease;
	}

	.results-page.is-pc .pc-stats-tab.is-active {
		background: var(--th-icon-primary);
		color: #ffffff;
	}

	.results-page.is-pc .pc-analysis-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 36px;
	}

	.results-page.is-pc .pc-panel-title-wrap {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
	}

	.results-page.is-pc .pc-panel-title-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		flex-shrink: 0;
	}

	.results-page.is-pc .pc-panel-title-icon svg {
		width: 100%;
		height: 100%;
	}

	.results-page.is-pc .pc-analysis-panel .pc-select-filter {
		position: relative;
		z-index: 4;
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
		flex-shrink: 0;
	}

	.results-page.is-pc .section-date {
		font-size: 13px;
		font-weight: 700;
	}

	.results-page.is-pc .date-step {
		width: 34px;
		height: 34px;
		border-radius: 0;
	}

	.results-page.is-pc .date-picker-trigger {
		height: 34px;
		padding: 0 12px;
		border-radius: 0;
	}

	.results-page.is-pc .draw-card {
		border-radius: 12px;
	}

	.results-page.is-pc .draw-main {
		grid-template-columns: minmax(0, 1fr) auto 20px;
		gap: 14px;
		padding: 18px 20px;
		align-items: center;
	}

	.results-page.is-pc .draw-time-wrap {
		align-items: flex-end;
	}

	.results-page.is-pc .pc-draw-list .draw-card {
		height: fit-content;
	}

	.results-page.is-pc .pc-draw-list .draw-card.is-expanded {
		grid-column: 1 / -1;
	}

	.results-page.is-pc .pc-draw-list .empty-result {
		grid-column: 1 / -1;
	}

	.results-page.is-pc .draw-name {
		font-size: 16px;
	}

	.results-page.is-pc .draw-issue {
		font-size: 13px;
	}

	.results-page.is-pc .draw-result-inline {
		justify-content: flex-end;
		gap: 6px;
		margin-top: 8px;
	}

	/* 基础样式是按 750 设计稿的 rpx，PC 上换算下来只有十几 px，这里显式放大 */
	.results-page.is-pc .draw-result-num {
		width: 28px;
		height: 28px;
		font-size: 15px;
	}

	.results-page.is-pc .draw-result-mp-label {
		margin-left: 4px;
		font-size: 12px;
	}

	.results-page.is-pc .draw-result-mp {
		width: 28px;
		height: 28px;
		font-size: 16px;
	}

	.results-page.is-pc .draw-time {
		font-size: 15px;
	}

	.results-page.is-pc .status-pill {
		font-size: 12px;
	}

	.results-page.is-pc .empty-result {
		min-height: 160px;
		padding: 24px;
		border-radius: 12px;
	}

	.results-page.is-pc .empty-title {
		font-size: 15px;
	}

	.results-page.is-pc .empty-desc {
		font-size: 13px;
	}

	.results-page.is-pc .analysis-summary,
	.results-page.is-pc .pc-analysis-summary {
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 10px;
	}

	.results-page.is-pc .analysis-summary-card {
		min-height: 78px;
		padding: 12px 14px;
		border-radius: 12px;
		border-color: rgba(var(--th-accent-rgb), 0.1);
		background: linear-gradient(145deg, rgba(var(--th-dk-0c1812-rgb), 0.72), rgba(var(--th-dk-080e14-rgb), 0.92));
	}

	.results-page.is-pc .summary-value.is-green {
		color: var(--th-accent);
	}

	.results-page.is-pc .summary-value.is-parity {
		background: linear-gradient(90deg, #c89cff, #66b3ff);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}

	.results-page.is-pc .summary-value.is-size {
		background: linear-gradient(90deg, var(--th-amber-solid), var(--th-orange-2));
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}

	.results-page.is-pc .summary-ball.warm {
		border: 1.5px solid rgba(var(--th-amber-4-rgb), 0.82);
		background: rgba(var(--th-amber-4-rgb), 0.12);
		color: var(--th-amber-solid);
	}

	.results-page.is-pc .summary-ball.cool {
		border: 1.5px solid rgba(var(--th-accent-rgb), 0.72);
		background: rgba(var(--th-accent-rgb), 0.1);
		color: var(--th-accent);
	}

	.results-page.is-pc .summary-ball.neutral {
		border: 1.5px solid rgba(var(--th-tx-muted-rgb), 0.35);
		background: rgba(var(--th-tx-muted-rgb), 0.1);
		color: #b7c5d3;
	}

	.results-page.is-pc .summary-label,
	.results-page.is-pc .summary-sub {
		font-size: 11px;
	}

	.results-page.is-pc .summary-value {
		font-size: 15px;
	}

	.results-page.is-pc .summary-ball {
		width: 24px;
		height: 24px;
		font-size: 12px;
	}

	.results-page.is-pc .analysis-toolbar,
	.results-page.is-pc .pc-analysis-toolbar {
		gap: 10px;
		margin-top: 14px;
	}

	.results-page.is-pc .analysis-sort {
		padding: 4px;
		border-radius: 999px;
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.results-page.is-pc .analysis-sort-btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 34px;
		padding: 0 16px;
		font-size: 12px;
		border-radius: 999px;
	}

	.results-page.is-pc .analysis-sort-btn.active {
		background: linear-gradient(135deg, #ff8a2a, var(--th-amber-solid));
		color: #1a1208;
		box-shadow: 0 4px 14px rgba(255, 138, 42, 0.24);
	}

	.results-page.is-pc .analysis-sort-icon {
		font-size: 12px;
		line-height: 1;
	}

	.results-page.is-pc .analysis-legend {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: rgba(var(--th-tx-muted-rgb), 0.82);
		font-size: 12px;
		font-weight: 700;
		flex-shrink: 0;
	}

	.results-page.is-pc .analysis-legend-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--th-sky-bright);
		box-shadow: 0 0 8px rgba(98, 198, 255, 0.45);
	}

	.results-page.is-pc .analysis-note {
		font-size: 12px;
	}

	.results-page.is-pc .analysis-grid.enhanced,
	.results-page.is-pc .pc-analysis-grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-top: 14px;
	}

	.results-page.is-pc .analysis-card,
	.results-page.is-pc .pc-analysis-card {
		padding: 14px 16px;
		border-radius: 14px;
		background: linear-gradient(145deg, rgba(var(--th-dk-0a121a-rgb), 0.92), rgba(var(--th-dk-060c12-rgb), 0.98));
	}

	.results-page.is-pc .pc-analysis-card.normal {
		border-color: rgba(var(--th-amber-4-rgb), 0.22);
	}

	.results-page.is-pc .pc-analysis-card.hot {
		border-color: rgba(255, 106, 58, 0.28);
	}

	.results-page.is-pc .pc-analysis-card.cold {
		border-color: rgba(66, 156, 255, 0.28);
	}

	.results-page.is-pc .heat-badge.normal {
		background: rgba(var(--th-amber-4-rgb), 0.14);
		color: var(--th-amber-solid);
	}

	.results-page.is-pc .heat-badge.hot {
		background: rgba(255, 106, 58, 0.14);
		color: #ff8a2a;
	}

	.results-page.is-pc .heat-badge.cold {
		background: rgba(66, 156, 255, 0.14);
		color: var(--th-sky-bright);
	}

	.results-page.is-pc .analysis-fill.normal {
		background: linear-gradient(90deg, var(--th-amber-solid), #ffd166);
	}

	.results-page.is-pc .analysis-fill.hot {
		background: linear-gradient(90deg, var(--th-orange-2), var(--th-amber-solid));
	}

	.results-page.is-pc .analysis-fill.cold {
		background: linear-gradient(90deg, #2d8df0, var(--th-sky-bright));
	}

	.results-page.is-pc .missing-inline.normal {
		color: rgba(var(--th-steel-6-rgb), 0.72);
	}

	.results-page.is-pc .missing-inline.hot {
		color: rgba(var(--th-amber-4-rgb), 0.88);
	}

	.results-page.is-pc .missing-inline.cold {
		color: rgba(98, 198, 255, 0.88);
	}

	.results-page.is-pc .appearance-dots {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.results-page.is-pc .appearance-dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.results-page.is-pc .appearance-dot.active.normal {
		background: var(--th-amber-solid);
		box-shadow: 0 0 10px rgba(var(--th-amber-4-rgb), 0.42);
	}

	.results-page.is-pc .appearance-dot.active.hot {
		background: #ff8a2a;
		box-shadow: 0 0 10px rgba(255, 138, 42, 0.42);
	}

	.results-page.is-pc .appearance-dot.active.cold {
		background: var(--th-sky-bright);
		box-shadow: 0 0 10px rgba(98, 198, 255, 0.42);
	}

	.results-page.is-pc .analysis-num {
		font-size: 22px;
	}

	/* ── 分析区降噪：球统一深绿，冷热三态压深，去掉发光 ── */
	.results-page.is-pc .summary-ball,
	.results-page.is-pc .summary-ball.warm,
	.results-page.is-pc .summary-ball.cool,
	.results-page.is-pc .summary-ball.neutral {
		border: 0;
		background: var(--th-icon-primary);
		color: #ffffff;
	}

	.results-page.is-pc .heat-badge.hot {
		background: rgba(var(--th-danger-rgb), 0.1);
		color: var(--th-dtuo-dan);
	}

	.results-page.is-pc .heat-badge.normal {
		background: rgba(var(--th-ink-rgb), 0.06);
		color: rgba(var(--th-tx-rgb), 0.62);
	}

	.results-page.is-pc .heat-badge.cold {
		background: rgba(var(--th-accent-rgb), 0.1);
		color: var(--th-icon-primary);
	}

	/* 进度条：三条彩色渐变 -> 同一色相的深浅，只靠深浅区分冷热 */
	.results-page.is-pc .analysis-fill,
	.results-page.is-pc .analysis-fill.normal {
		background: rgba(var(--th-tx-rgb), 0.28);
	}

	.results-page.is-pc .analysis-fill.hot {
		background: var(--th-dtuo-dan);
	}

	.results-page.is-pc .analysis-fill.cold {
		background: var(--th-icon-primary);
	}

	.results-page.is-pc .appearance-dot.active.normal {
		background: rgba(var(--th-tx-rgb), 0.42);
		box-shadow: none;
	}

	.results-page.is-pc .appearance-dot.active.hot {
		background: var(--th-dtuo-dan);
		box-shadow: none;
	}

	.results-page.is-pc .appearance-dot.active.cold {
		background: var(--th-icon-primary);
		box-shadow: none;
	}

	.results-page.is-pc .analysis-meta {
		font-size: 12px;
	}

	.results-page.is-pc .spark-bar {
		width: 4px;
		border-radius: 999px;
	}

	.results-page.is-pc .pc-stats-loading {
		min-height: 120px;
		border-radius: 14px;
	}

	.results-page.is-pc .pc-trend-panel {
		gap: 14px;
	}

	.results-page.is-pc .pc-trend-position-tabs {
		display: inline-flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 6px;
		min-width: 0;
		padding: 0;
	}

	.results-page.is-pc .pc-trend-position-tabs .trend-position-tab {
		height: 32px;
		padding: 0 12px;
		border-radius: 8px;
		font-size: 12px;
	}

	.results-page.is-pc .trend-table-zone {
		width: 100%;
		margin-bottom: 0;
		border: 1px solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 12px;
		overflow: hidden;
	}

	.results-page.is-pc .trend-y-scroll,
	.results-page.is-pc .trend-y-scroll-pc {
		height: 380px;
		max-height: 380px;
	}

	.results-page.is-pc .trend-y-scroll-pc ::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.results-page.is-pc .trend-scroll-pc,
	.results-page.is-pc .trend-foot-scroll-pc {
		width: 100%;
		overflow-x: hidden;
	}

	.results-page.is-pc .trend-table,
	.results-page.is-pc .trend-foot-table {
		width: 100%;
		min-width: 100%;
		border: 0;
		border-radius: 0;
	}

	.results-page.is-pc .trend-head,
	.results-page.is-pc .trend-row,
	.results-page.is-pc .trend-foot-row {
		grid-template-columns: 108px repeat(10, minmax(0, 1fr));
		min-height: 38px;
	}

	.results-page.is-pc .trend-issue {
		width: 108px;
		min-width: 108px;
		max-width: 108px;
		padding-left: 12px;
		font-size: 12px;
	}

	.results-page.is-pc .trend-issue.foot {
		font-size: 11px;
	}

	.results-page.is-pc .trend-cell,
	.results-page.is-pc .trend-cell.head,
	.results-page.is-pc .trend-cell.foot {
		height: 38px;
		min-height: 38px;
		font-size: 12px;
	}

	.results-page.is-pc .trend-missing-text {
		font-size: 11px;
	}

	.results-page.is-pc .trend-point {
		width: 26px;
		height: 26px;
		font-size: 11px;
	}

	.results-page.is-pc .trend-line-segment {
		height: 2px;
	}

	/* 「Ausente N」写死的浅灰在白底上偏淡 */
	.results-page.is-pc .hot-cold-missing {
		color: rgba(var(--th-tx-rgb), 0.72);
	}

	.results-page.is-pc .hot-cold-missing.critical {
		color: var(--th-dtuo-dan);
	}

	/* 走势表底部留白，别贴着卡片边 */
	.results-page.is-pc .pc-trend-panel .trend-foot-scroll-pc {
		margin-bottom: 6px;
	}

	.results-page.is-pc .pc-trend-panel {
		padding-bottom: 28px;
	}

	/* 右半区（5-9）整列淡底，和左半区分开 —— 与手机端一致 */
	.results-page.is-pc .trend-cell.big-zone,
	.results-page.is-pc .trend-cell.foot.big-zone,
	.results-page.is-pc .trend-head .trend-cell.big-zone {
		background: rgba(var(--th-accent-rgb), 0.06);
	}

	.results-page.is-pc .pc-dual-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
		align-items: stretch;
	}

	.results-page.is-pc .pc-dual-grid .pc-stats-section {
		height: auto;
		align-self: stretch;
		display: flex;
		flex-direction: column;
		padding: 14px 16px 12px;
		gap: 0;
	}

	.results-page.is-pc .pc-hot-cold-board,
	.results-page.is-pc .pc-missing-board {
		display: flex;
		flex-direction: column;
		gap: 10px;
		flex: 1;
		min-height: 0;
		height: auto;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
	}

	.results-page.is-pc .hot-cold-title,
	.results-page.is-pc .missing-board-title {
		font-size: 16px;
	}

	.results-page.is-pc .hot-cold-desc,
	.results-page.is-pc .missing-board-desc {
		font-size: 12px;
		line-height: 1.4;
	}

	.results-page.is-pc .hot-cold-head,
	.results-page.is-pc .missing-board-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
		min-height: 52px;
		margin-bottom: 0;
	}

	.results-page.is-pc .hot-cold-sample,
	.results-page.is-pc .missing-board-sort {
		flex-shrink: 0;
		padding-top: 2px;
		font-size: 12px;
		font-weight: 800;
		line-height: 1.4;
	}

	.results-page.is-pc .hot-cold-list,
	.results-page.is-pc .missing-rank-list {
		display: flex;
		flex-direction: column;
		gap: 6px;
		flex: 1;
	}

	.results-page.is-pc .hot-cold-row,
	.results-page.is-pc .missing-rank-row {
		display: flex;
		align-items: center;
		gap: 10px;
		box-sizing: border-box;
		height: 48px;
		min-height: 48px;
		max-height: 48px;
		padding: 6px 10px;
		border-radius: 10px;
		border-bottom: 0;
	}

	.results-page.is-pc .hot-cold-chip,
	.results-page.is-pc .missing-rank-chip {
		width: 28px;
		height: 28px;
		font-size: 13px;
	}

	.results-page.is-pc .hot-cold-main,
	.results-page.is-pc .missing-rank-main {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 4px;
		min-width: 0;
	}

	.results-page.is-pc .hot-cold-meta,
	.results-page.is-pc .missing-rank-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 0;
		min-height: 18px;
		height: 18px;
	}

	.results-page.is-pc .hot-cold-count {
		font-size: 12px;
		line-height: 18px;
	}

	.results-page.is-pc .hot-cold-diff {
		font-size: 12px;
		line-height: 18px;
	}

	.results-page.is-pc .hot-cold-missing,
	.results-page.is-pc .missing-rank-values {
		font-size: 11px;
		line-height: 18px;
		white-space: nowrap;
	}

	.results-page.is-pc .missing-state {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 18px;
		padding: 0 8px;
		border-radius: 999px;
		font-size: 11px;
		line-height: 1;
		box-sizing: border-box;
	}

	.results-page.is-pc .hot-cold-track,
	.results-page.is-pc .missing-rank-track {
		height: 6px;
	}

	.results-page.is-pc .content-scroll-pc {
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.results-page.is-pc .pc-select-filter {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 120px;
		gap: 10px;
		padding: 10px;
		border: 1px solid rgba(var(--th-ink-rgb), 0.07);
		border-radius: 12px;
		background: rgba(var(--th-dk-06141a-rgb), 0.72);
		box-sizing: border-box;
	}

	.results-page.is-pc .pc-select-filter.is-open {
		z-index: 102;
	}

	.results-page.is-pc .pc-select-dismiss {
		position: fixed;
		inset: 0;
		z-index: 90;
	}

	.results-page.is-pc .pc-select-wrap {
		position: relative;
		min-width: 0;
	}

	.results-page.is-pc .pc-select-wrap.compact {
		flex-shrink: 0;
	}

	.results-page.is-pc .pc-select-face {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		height: 36px;
		padding: 0 12px;
		border: 1px solid rgba(34, 209, 122, 0.18);
		border-radius: 8px;
		background: rgba(var(--th-ink-rgb), 0.045);
		box-sizing: border-box;
		cursor: pointer;
		transition: border-color 0.15s ease, background 0.15s ease;
	}

	.results-page.is-pc .pc-select-face.compact {
		justify-content: center;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.results-page.is-pc .pc-select-face.is-open {
		border-color: rgba(var(--th-accent-rgb), 0.45);
		background: rgba(var(--th-accent-rgb), 0.08);
	}

	.results-page.is-pc .pc-select-label {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--th-tx-strong);
		font-size: 13px;
		font-weight: 800;
		line-height: 1.2;
	}

	.results-page.is-pc .pc-select-face.compact .pc-select-label {
		flex: 0 1 auto;
		color: var(--th-tx-strong);
		font-weight: 800;
	}

	.results-page.is-pc .pc-select-dropdown {
		position: absolute;
		top: calc(100% + 6px);
		left: 0;
		right: 0;
		z-index: 3;
		overflow: hidden;
		border: 1px solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 10px;
		background: var(--th-dk-0d161f);
		box-shadow: 0 10px 28px rgba(var(--th-shadow-rgb), 0.36);
	}

	.results-page.is-pc .pc-select-wrap:first-child .pc-select-dropdown {
		max-height: 240px;
		overflow-y: auto;
	}

	.results-page.is-pc .pc-select-option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 11px 14px;
		color: var(--th-tx-soft);
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition: background 0.12s ease, color 0.12s ease;
	}

	.results-page.is-pc .pc-select-option + .pc-select-option {
		border-top: 1px solid rgba(var(--th-ink-rgb), 0.06);
	}

	.results-page.is-pc .pc-select-option:hover {
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.results-page.is-pc .pc-select-option.active {
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent-12);
	}

	.results-page.is-pc .pc-analysis-panel.filter-layer-open {
		position: relative;
		z-index: 100;
		overflow: visible;
	}

	.results-page.is-pc .trend-filter.is-pc-filter {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
	}

	.results-page.is-pc .trend-filter.is-pc-filter.is-filter-open {
		position: relative;
		z-index: 1;
	}

	.results-page.is-pc .filter-dropdown-wrap {
		display: flex;
		flex-direction: column;
		gap: 8px;
		position: relative;
		flex: 1;
		min-width: 0;
	}

	.results-page.is-pc .filter-dropdown-wrap.compact-wrap {
		flex: 0 0 120px;
	}

	.results-page.is-pc .filter-pill {
		height: 36px;
		padding: 0 12px;
		border-radius: 8px;
		font-size: 13px;
		cursor: pointer;
	}

	.results-page.is-pc .filter-pill.is-open {
		border-color: rgba(var(--th-accent-rgb), 0.45);
		background: rgba(var(--th-accent-rgb), 0.08);
	}

	.results-page.is-pc .filter-dropdown {
		position: static;
		width: 100%;
		box-sizing: border-box;
		overflow: hidden;
		border: 1px solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 10px;
		background: var(--th-dk-0d161f);
		box-shadow: 0 8px 24px rgba(var(--th-shadow-rgb), 0.28);
	}

	.results-page.is-pc .filter-dropdown-scroll {
		max-height: 220px;
	}

	.results-page.is-pc .filter-dropdown-option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 14px;
		color: var(--th-tx-soft);
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
	}

	.results-page.is-pc .filter-dropdown-option.active {
		background: rgba(var(--th-accent-rgb), 0.1);
		color: var(--th-accent-12);
	}

	@media screen and (max-width: 1180px) {
		.results-page.is-pc .pc-draw-list {
			grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		}

		.results-page.is-pc .analysis-grid.enhanced {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}

		.results-page.is-pc .pc-dual-grid {
			grid-template-columns: 1fr;
		}
	}

	@media screen and (max-width: 860px) {
		.results-page.is-pc .pc-page-header {
			flex-direction: column;
			align-items: flex-start;
		}

		.results-page.is-pc .pc-page-header-meta {
			justify-content: flex-start;
		}

		.results-page.is-pc .analysis-summary {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.results-page.is-pc .analysis-grid.enhanced {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.results-page.is-pc .pc-analysis-head {
			flex-direction: column;
			align-items: flex-start;
		}

		.results-page.is-pc .pc-analysis-panel .pc-select-filter {
			width: 100%;
			justify-content: flex-start;
		}

		.results-page.is-pc .pc-panel-head {
			flex-direction: column;
			align-items: flex-start;
		}

		.results-page.is-pc .pc-trend-position-tabs {
			justify-content: flex-start;
		}
	}
</style>
