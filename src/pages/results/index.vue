<template>
	<view :class="['results-page', { 'is-hosted': hosted }]">
		<view class="page-bg"></view>

		<scroll-view class="content-scroll app-tab-transition-surface" scroll-y>
			<view class="page-content">
				<!-- 宿主接管模式(开奖历史独立页):tab 栏由宿主渲染,这里不重复出一条 -->
				<view v-if="!hosted" class="tabs-shell">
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

				<view v-if="activeTab === 'overview'" :class="['tab-panel', tabDirection]">
<!--					<view class="metric-grid">-->
<!--						<view class="metric-card">-->
<!--							<text class="metric-label">{{ $t('resultsPage.opened') }}</text>-->
<!--							<text class="metric-value green">{{ openedCount }}</text>-->
<!--						</view>-->
<!--						<view class="metric-card">-->
<!--							<text class="metric-label">{{ $t('resultsPage.pending') }}</text>-->
<!--							<text class="metric-value amber">{{ pendingCount }}</text>-->
<!--						</view>-->
<!--						<view class="metric-card">-->
<!--							<text class="metric-label">{{ $t('resultsPage.todayPrize') }}</text>-->
<!--							<text class="metric-value">$ {{ formatMoney(todayPrizeTotal) }}</text>-->
<!--						</view>-->
<!--					</view>-->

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

					<!--
						与下方的开奖直播卡互斥：有正在开奖的期次时优先显示直播卡，
						两张卡占的是同一个位置，同时出现会挤在一起
					-->
					<view v-if="!shouldShowLiveStream" class="official-source-card" @tap="openOfficialResults">
						<view class="official-source-badge">
							<svg-icon name="shield-check" :size="34" color="#ffffff" />
						</view>
						<view class="official-source-copy">
							<text class="official-source-title">{{ $t('resultsPage.officialSourceTitle') }}</text>
							<text class="official-source-desc">{{ $t('resultsPage.officialSourceDesc') }}</text>
						</view>
						<view class="official-source-btn">
							<text>{{ $t('resultsPage.officialSourceAction') }}</text>
							<svg-icon name="external-link" :size="26" color="var(--th-accent)" />
						</view>
					</view>

					<view v-if="shouldShowLiveStream" class="official-stream-card">
						<view class="official-stream-orbit orbit-one"></view>
						<view class="official-stream-orbit orbit-two"></view>
						<view class="official-stream-main">
							<view class="official-stream-copy">
								<view class="official-stream-label">
									<text class="official-stream-live-dot"></text>
									<text>{{ $t('resultsPage.liveOfficial') }}</text>
								</view>
								<text class="official-stream-title">{{ $t('resultsPage.liveTitle') }}</text>
								<text class="official-stream-desc">{{ $t('resultsPage.liveDesc') }}</text>
							</view>
						</view>

            <view class="official-stream-icon" 	@tap="openLiveStream">
              <view class="official-stream-play"></view>
              <view class="official-stream-pulse"></view>
            </view>
<!--						<view class="official-stream-actions">-->
<!--							<view-->
<!--								class="official-stream-action"-->
<!--								@tap="openLiveStream"-->
<!--							>-->
<!--								<text>{{ $t('resultsPage.liveWatch') }}</text>-->
<!--								<uni-icons type="right" size="15" color="#06140d"></uni-icons>-->
<!--							</view>-->
<!--						</view>-->
					</view>

					<view class="draw-list">
						<view v-for="draw in draws" :key="draw.id" class="draw-card">
							<view class="draw-main" @tap="toggleDraw(draw.id)">
								<view class="draw-info">
									<text class="draw-name">{{ draw.name }}</text>
									<text class="draw-issue">{{ $t('resultsPage.issueNo', { issue: draw.issue }) }}</text>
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
				</view>

				<view v-else-if="activeTab === 'analysis'" :class="['tab-panel', tabDirection]">
					<view class="trend-filter">
						<view class="filter-pill" @tap="openTrendSelector('matches')">
							<text>{{ selectedMatchesName }}</text>
							<uni-icons type="down" size="13" color="var(--th-tx-muted)"></uni-icons>
						</view>
						<view class="filter-pill compact" @tap="openTrendSelector('size')">
							<text>{{ $t('resultsPage.periodsShort', { count: selectedTrendSize }) }}</text>
							<uni-icons type="down" size="13" color="var(--th-tx-muted)"></uni-icons>
						</view>
					</view>
					<view v-if="numberTrendLoading" class="trend-loading">{{ $t('resultsPage.trendLoading') }}</view>
					<view class="analysis-summary">
						<view class="analysis-summary-card">
							<text class="summary-label">{{ $t('resultsPage.sample') }}</text>
							<text class="summary-value">{{ $t('resultsPage.recentPeriods', { count: selectedTrendSize }) }}</text>
							<text class="summary-sub block">{{ trendSampleText }}</text>
						</view>
						<view class="analysis-summary-card">
							<text class="summary-label">{{ $t('resultsPage.expected') }}</text>
							<text class="summary-value">{{ $t('resultsPage.expectedValue', { count: trendExpectedCount }) }}</text>
							<text class="summary-sub">{{ $t('resultsPage.perNumber') }}</text>
						</view>
						<view class="analysis-summary-card">
							<text class="summary-label">{{ $t('resultsPage.lastDraw') }}</text>
							<view class="summary-balls">
								<text v-for="(num, idx) in latestTrendNumbers" :key="`latest-${idx}`" class="summary-ball">{{ num }}</text>
							</view>
						</view>
						<view class="analysis-summary-card">
							<text class="summary-label">{{ $t('resultsPage.parityRatio') }}</text>
							<text class="summary-value">{{ parityRatioText }}</text>
							<text class="summary-sub block">{{ $t('resultsPage.oddEven') }}</text>
						</view>
						<view class="analysis-summary-card">
							<text class="summary-label">{{ $t('resultsPage.sizeRatio') }}</text>
							<text class="summary-value">{{ sizeRatioText }}</text>
							<text class="summary-sub block">0-4 / 5-9</text>
						</view>
						<view class="analysis-summary-card">
							<view class="summary-label-row">
								<text class="summary-label">{{ $t('resultsPage.specialPattern') }}</text>
								<view class="summary-help" @tap.stop="specialPatternTipVisible = !specialPatternTipVisible">?</view>
							</view>
							<text class="summary-value">{{ $t('resultsPage.times', { count: specialPatternCount }) }}</text>
							<text class="summary-sub block">{{ $t('resultsPage.percent', { value: specialPatternPercent }) }}</text>
							<view v-if="specialPatternTipVisible" class="summary-tip" @tap.stop>
								<text>{{ $t('resultsPage.specialPatternTip') }}</text>
							</view>
						</view>
					</view>
					<view class="analysis-toolbar">
						<view class="analysis-sort">
							<view :class="['analysis-sort-btn', { active: analysisSortMode === 'number' }]" @tap="analysisSortMode = 'number'">{{ $t('resultsPage.sortNumber') }}</view>
							<view :class="['analysis-sort-btn', { active: analysisSortMode === 'heat' }]" @tap="analysisSortMode = 'heat'">{{ $t('resultsPage.sortHeat') }}</view>
						</view>
						<text class="analysis-note">{{ $t('resultsPage.meanNote') }}</text>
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
							<text class="analysis-meta">{{ $t('resultsPage.appearPercent', { count: item.count, percent: item.percent }) }}</text>
							<view class="analysis-track">
								<view class="analysis-mean-line" :style="{ left: `${item.meanRate}%` }"></view>
								<view :class="['analysis-fill', item.tone]" :style="{ width: item.rate + '%' }"></view>
							</view>
							<view class="analysis-card-foot">
								<text :class="['missing-inline', { critical: item.isCritical }]">{{ $t('resultsPage.missingInline', { count: item.missing, critical: item.isCritical ? $t('resultsPage.criticalSuffix') : '' }) }}</text>
								<view class="sparkline">
									<text
										v-for="(bar, barIndex) in item.sparkline"
										:key="`${item.num}-spark-${barIndex}`"
										:class="['spark-bar', { active: bar > 0 }]"
										:style="{ height: `${bar ? Math.min(28, 10 + bar * 6) : 6}rpx`, animationDelay: `${barIndex * 34}ms` }"
									></text>
								</view>
							</view>
							<view v-if="expandedAnalysisDigit === item.num" class="position-detail" @tap.stop>
								<text class="position-detail-title">{{ $t('resultsPage.positionDetailTitle', { num: item.num, count: item.count }) }}</text>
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

				<view v-else-if="activeTab === 'trend'" :class="['tab-panel', 'trend-panel', tabDirection]">
					<view class="trend-filter">
						<view class="filter-pill" @tap="openTrendSelector('matches')">
							<text>{{ selectedMatchesName }}</text>
							<uni-icons type="down" size="13" color="var(--th-tx-muted)"></uni-icons>
						</view>
						<view class="filter-pill compact" @tap="openTrendSelector('size')">
							<text>{{ $t('resultsPage.periodsShort', { count: selectedTrendSize }) }}</text>
							<uni-icons type="down" size="13" color="var(--th-tx-muted)"></uni-icons>
						</view>
					</view>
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
					<view v-if="numberTrendLoading" class="trend-loading">{{ $t('resultsPage.trendLoading') }}</view>
					<view class="trend-table-zone">
						<scroll-view scroll-x scroll-y class="trend-y-scroll" :show-scrollbar="false">
								<view :class="['trend-table', { 'position-mode': activeTrendPosition !== 'all' }]">
									<view class="trend-head">
										<text class="trend-issue">{{ $t('resultsPage.issueColumn') }}</text>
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

				<view v-else-if="activeTab === 'hotCold'" :class="['tab-panel', tabDirection]">
					<view class="trend-filter">
						<view class="filter-pill" @tap="openTrendSelector('matches')">
							<text>{{ selectedMatchesName }}</text>
							<uni-icons type="down" size="13" color="var(--th-tx-muted)"></uni-icons>
						</view>
						<view class="filter-pill compact" @tap="openTrendSelector('size')">
							<text>{{ $t('resultsPage.periodsShort', { count: selectedTrendSize }) }}</text>
							<uni-icons type="down" size="13" color="var(--th-tx-muted)"></uni-icons>
						</view>
					</view>
					<view v-if="numberTrendLoading" class="trend-loading">{{ $t('resultsPage.trendLoading') }}</view>
					<view v-else class="hot-cold-board">
						<view class="hot-cold-head">
							<view>
								<text class="hot-cold-title">{{ $t('resultsPage.hotColdTitle') }}</text>
								<text class="hot-cold-desc">{{ $t('resultsPage.hotColdDesc') }}</text>
							</view>
							<text class="hot-cold-sample">{{ $t('resultsPage.hotColdSample', { count: selectedTrendSize, mean: hotColdMeanText }) }}</text>
						</view>
						<view class="hot-cold-list">
							<view v-for="item in hotColdRanking" :key="item.num" :class="['hot-cold-row', item.tone, item.colorClass, { critical: item.isCritical }]">
								<view :class="['hot-cold-chip', item.colorClass]">{{ item.num }}</view>
								<view class="hot-cold-main">
									<view class="hot-cold-meta">
										<view class="hot-cold-count">
											<text>{{ $t('resultsPage.times', { count: item.count }) }}</text>
											<text :class="['hot-cold-diff', item.colorClass]">{{ item.diffValue }}</text>
										</view>
										<text :class="['hot-cold-missing', { critical: item.isCritical }]">{{ $t('resultsPage.missingInline', { count: item.missing, critical: item.isCritical ? $t('resultsPage.criticalSuffix') : '' }) }}</text>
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

				<view v-else :class="['tab-panel', tabDirection]">
					<view class="trend-filter">
						<view class="filter-pill" @tap="openTrendSelector('matches')">
							<text>{{ selectedMatchesName }}</text>
							<uni-icons type="down" size="13" color="var(--th-tx-muted)"></uni-icons>
						</view>
						<view class="filter-pill compact" @tap="openTrendSelector('size')">
							<text>{{ $t('resultsPage.periodsShort', { count: selectedTrendSize }) }}</text>
							<uni-icons type="down" size="13" color="var(--th-tx-muted)"></uni-icons>
						</view>
					</view>
					<view v-if="numberTrendLoading" class="trend-loading">{{ $t('resultsPage.trendLoading') }}</view>
					<view v-else class="missing-board">
						<view class="missing-board-head">
							<view>
								<text class="missing-board-title">{{ $t('resultsPage.missingTitle') }}</text>
								<text class="missing-board-desc">{{ $t('resultsPage.missingDesc') }}</text>
							</view>
							<text class="missing-board-sort">{{ $t('resultsPage.missingSort') }}</text>
						</view>
						<view class="missing-rank-list">
							<view v-for="item in missingRanking" :key="item.num" :class="['missing-rank-row', item.state.key]">
								<view :class="['missing-rank-chip', item.state.key]">{{ item.num }}</view>
								<view class="missing-rank-main">
									<view class="missing-rank-meta">
										<text :class="['missing-state', item.state.key]">{{ item.state.label }}</text>
										<text class="missing-rank-values">{{ $t('resultsPage.missingValues', { current: item.missing, avg: item.avg, max: item.max }) }}</text>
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
		</scroll-view>

		<view v-if="datePanelVisible" class="date-mask" @tap="closeDatePanel">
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

		<view v-if="trendSelectorVisible" class="result-select-mask" @tap="closeTrendSelector">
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

		<app-tabbar v-if="!embedded" :items="navItems" current="results" />
	</view>
</template>

<script>
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import siteConfig from '@/config/site.js'
	import { homeMock } from '@/mock/home.js'
	import { getHomeLotteryDrawSchedule, getLiveStream, queryDrawScheduleResults, queryNumberTrend, queryPeriodWinStat, queryProduckList } from '@/api/draw-schedule.js'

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

	export default {
		components: { AppTabbar },
		props: {
			embedded: {
				type: Boolean,
				default: false
			},
			// 宿主接管模式(开奖历史独立页嵌入):隐藏自带 tab 栏、尺寸随宿主容器,当前 tab 由 forcedTab 受控
			hosted: {
				type: Boolean,
				default: false
			},
			forcedTab: {
				type: String,
				default: ''
			}
		},
		watch: {
			forcedTab: {
				immediate: true,
				handler(value) {
					if (value && this.tabs.some((tab) => tab.key === value)) this.activeTab = value
				}
			}
		},
		data() {
			return {
				navItems: homeMock.navItems,
				activeTab: 'overview',
				tabDirection: '',
				selectedDate: formatDate(new Date()),
				drawScheduleLoading: false,
				drawScheduleRequestId: 0,
				liveStreamUrl: '',
				datePanelVisible: false,
				weekdays: [this.$t('resultsPage.weekdays.sun'), this.$t('resultsPage.weekdays.mon'), this.$t('resultsPage.weekdays.tue'), this.$t('resultsPage.weekdays.wed'), this.$t('resultsPage.weekdays.thu'), this.$t('resultsPage.weekdays.fri'), this.$t('resultsPage.weekdays.sat')],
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
				numberTrendLoading: false,
				numberTrendRequestId: 0,
				numberTrendCache: {},
				numberTrendList: [],
				analysisSortMode: 'number',
				expandedAnalysisDigit: '',
				activeTrendPosition: 'all',
				tabs: [
					{ key: 'overview', label: this.$t('resultsPage.tabs.overview') },
					{ key: 'analysis', label: this.$t('resultsPage.tabs.analysis') },
					{ key: 'trend', label: this.$t('resultsPage.tabs.trend') },
					{ key: 'hotCold', label: this.$t('resultsPage.tabs.hotCold') },
					{ key: 'missing', label: this.$t('resultsPage.tabs.missing') }
				],
				periodStatTabs: [
					{ key: 'base', label: this.$t('resultsPage.statTabs.base') },
					{ key: 'extended', label: this.$t('resultsPage.statTabs.extended') }
				],
				draws: [],
				trendNumbers: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
				trendPositionOptions: [
					{ key: 'all', label: this.$t('common.all') },
					{ key: '0', label: this.$t('bet.posLabels.p1') },
					{ key: '1', label: this.$t('bet.posLabels.p2') },
					{ key: '2', label: this.$t('bet.posLabels.p3') },
					{ key: '3', label: this.$t('bet.posLabels.p4') },
					{ key: '4', label: this.$t('bet.posLabels.p5') },
					// MP(Multiplicador)是二值结果:✓ 中 / × 不中,产品名各语言通用,不走 i18n
					{ key: 'mp', label: 'MP' }
				]
			}
		},
		mounted() {
			this.resolveInitialDate()
			this.loadLiveStream()
			this.loadProduckList()
		},
		computed: {
			shouldShowLiveStream() {
				return Boolean(this.liveStreamUrl) && this.draws.some((item) => item.status === 'drawing')
			},
			todayText() {
				return this.selectedDate
			},
			maxSelectableDate() {
				return formatDate(new Date())
			},
			dateRangeDays() {
				return 31
			},
			minSelectableDate() {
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
				const minDate = parseDate(this.minSelectableDate)
				const dates = []
				for (let index = 0; index <= 31; index += 1) {
					const date = new Date(minDate)
					date.setDate(minDate.getDate() + index)
					const value = formatDate(date)
					const diff = this.getDateDiffFromToday(value)
					dates.push({
						value,
						day: date.getDate(),
						label: diff === 0 ? this.$t('resultsPage.today') : diff === 1 ? this.$t('resultsPage.yesterday') : ''
					})
				}
				return dates
			},
			calendarCells() {
				const firstDate = this.selectableDates[0]
				const firstWeekday = parseDate(firstDate.value).getDay()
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
				if (this.isAllMatchesSelected) return this.$t('resultsPage.allMatches')
				return this.selectedProduck ? (this.selectedProduck.matchesName || this.selectedProduck.produkName || this.$t('resultsPage.selectMatch')) : this.$t('resultsPage.selectMatch')
			},
			selectedTrendSize() {
				return this.trendSizeOptions[this.selectedTrendSizeIndex] || 50
			},
			produckPickerRange() {
				return [
					this.$t('resultsPage.allMatches'),
					...this.produckList.map((item) => item.matchesName || item.produkName || item.matchesCode || item.produkCode || '--')
				]
			},
			trendSizePickerRange() {
				return this.trendSizeOptions.map((item) => this.$t('resultsPage.periodsShort', { count: item }))
			},
			trendSelectorTitle() {
				return this.trendSelectorType === 'size' ? this.$t('resultsPage.selectPeriods') : this.$t('resultsPage.selectMatch')
			},
			trendSelectorOptions() {
				if (this.trendSelectorType === 'size') {
					return this.trendSizeOptions.map((item, index) => ({
						label: this.$t('resultsPage.periodsShort', { count: item }),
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
				return this.isAllMatchesSelected ? this.$t('resultsPage.sampleTextAll', { count: this.trendSampleCount }) : this.$t('resultsPage.sampleTextOne', { match: this.selectedMatchesName, count: this.trendSampleCount })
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
				return this.$t('resultsPage.parityValue', { odd: ratio.hitPercent, even: ratio.missPercent })
			},
			sizeRatioText() {
				const ratio = this.buildDigitRatio((num) => Number(num) <= 4)
				return this.$t('resultsPage.sizeValue', { small: ratio.hitPercent, big: ratio.missPercent })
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
				return counts.map((item) => ({
					...item,
					percent: Math.round((item.count / sample) * 100),
					rate: Math.min(100, Math.round((item.count / sample) * 100)),
					meanRate,
					diff: item.count - expected,
					diffText: this.formatHeatDiff(item.count - expected),
					tone: item.count >= expected ? 'hot' : 'cold',
					missing: missingMap[item.num] ? missingMap[item.num].missing : 0,
					maxMissing: missingMap[item.num] ? missingMap[item.num].max : 0,
					isCritical: this.isMissingCritical(missingMap[item.num]),
					sparkline: this.buildSparkline(this.parsedTrendRows, item.num),
					positions: this.buildPositionDistribution(this.parsedTrendRows, item.num)
				}))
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
			// 走势表列集:数字/定位模式是 0-9 十列;MP 模式两列(✓/×),命中、连线、遗漏、底部统计全部复用同一套机制
			trendColumns() {
				return this.activeTrendPosition === 'mp' ? ['✓', '×'] : this.trendNumbers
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
					{ key: 'count', label: this.$t('resultsPage.trendStats.count') },
					{ key: 'current', label: this.$t('resultsPage.trendStats.current') },
					{ key: 'max', label: this.$t('resultsPage.trendStats.max') },
					{ key: 'avg', label: this.$t('resultsPage.trendStats.avg') }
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
			loadLiveStream() {
				getLiveStream()
					.then((data) => {
						this.liveStreamUrl = String(data || '').trim()
					})
					.catch((error) => {
						console.warn('load live stream failed', error)
						this.liveStreamUrl = ''
					})
			},
			openOfficialResults() {
				this.openExternal(siteConfig.officialResultsUrl)
			},
			openLiveStream() {
				this.openExternal(this.liveStreamUrl)
			},
			// 从 openLiveStream 里提出来的多端外链打开逻辑，两处共用
			openExternal(url) {
				const target = String(url || '').trim()
				if (!target) return

				// #ifdef H5
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(target, '_blank', 'noopener,noreferrer')
					return
				}
				// #endif

				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(target)
					return
				}
				// #endif

				uni.setClipboardData({ data: target })
			},
			switchResultTab(key) {
				if (!key || key === this.activeTab) return

				const currentIndex = this.tabs.findIndex((item) => item.key === this.activeTab)
				const nextIndex = this.tabs.findIndex((item) => item.key === key)
				this.tabDirection = nextIndex > currentIndex ? 'slide-left' : 'slide-right'
				this.activeTab = key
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
				this.trendSelectorType = type === 'size' ? 'size' : 'matches'
				this.trendSelectorVisible = true
			},
			closeTrendSelector() {
				this.trendSelectorVisible = false
			},
			selectTrendOption(value) {
				const index = Number(value)
				if (Number.isNaN(index)) return
				if (this.trendSelectorType === 'size') {
					if (index !== this.selectedTrendSizeIndex) {
						this.selectedTrendSizeIndex = index
						this.loadNumberTrend()
					}
				} else if (index !== this.selectedProduckIndex) {
					this.selectedProduckIndex = index
					this.loadNumberTrend()
				}
				this.closeTrendSelector()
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
			/*
				决定首次展示哪一天。

				默认停在今天有个坑：白天第一场开奖前，今日所有场次都还没结果，
				用户进来看到的是一片空白，而他不会主动去点日期筛选（录屏里就是这样）。
				所以先查今日场次，只要有「开奖中(3)」或「已开奖(4)」就照常显示今天，
				否则退回昨天 —— 昨天必定是有完整结果的。

				接口失败时保持今天，宁可空一次也不要把用户莫名其妙带到昨天。
			*/
			resolveInitialDate() {
				getHomeLotteryDrawSchedule()
					.then((data) => {
						const list = (data && data.todayDrawSchedules) || []
						const hasResultToday = list.some((item) => {
							const status = Number(item && item.status)
							return status === 3 || status === 4 || Boolean(item && item.resultNumbers)
						})
						if (!hasResultToday) {
							const yesterday = new Date()
							yesterday.setDate(yesterday.getDate() - 1)
							this.selectedDate = formatDate(yesterday)
						}
					})
					.catch((error) => {
						console.warn('resolve initial results date failed', error)
					})
					.finally(() => {
						this.loadDrawScheduleResults()
					})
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
								name: this.$t('resultsPage.drawResult'),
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
				const parts = text.split(/[\s,\-]+/)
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
			getTrendLineStyle(currentNum, nextNum) {
				const dx = (nextNum - currentNum) * 58
				const dy = 60
				const length = Math.sqrt(dx * dx + dy * dy)
				const angle = Math.atan2(dy, dx) * 180 / Math.PI
				return {
					width: `${length}rpx`,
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
				if (diff > 0) return this.$t('resultsPage.hotDiff', { diff: `+${diff}` })
				if (diff < 0) return this.$t('resultsPage.coldDiff', { diff })
				return this.$t('resultsPage.mean')
			},
			getMissingState(item) {
				if (!item) return { key: 'normal', label: this.$t('resultsPage.missingState.normal') }
				if (this.isMissingCritical(item)) return { key: 'critical', label: this.$t('resultsPage.missingState.critical') }
				if (Number(item.missing || 0) === 0) return { key: 'fresh', label: this.$t('resultsPage.missingState.fresh') }
				if (Number(item.missing || 0) > Number(item.avg || 0)) return { key: 'over', label: this.$t('resultsPage.missingState.over') }
				return { key: 'normal', label: this.$t('resultsPage.missingState.normal') }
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
			buildPositionDistribution(rows, num) {
				const labels = [this.$t('bet.posLabels.p1'), this.$t('bet.posLabels.p2'), this.$t('bet.posLabels.p3'), this.$t('bet.posLabels.p4'), this.$t('bet.posLabels.p5')]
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

				const date = parseDate(this.selectedDate)
				date.setDate(date.getDate() + step)
				this.setSelectedDate(this.clampDate(formatDate(date)))
			},
			setSelectedDate(dateText) {
				if (!dateText || dateText === this.selectedDate) return
				this.selectedDate = dateText
				this.loadDrawScheduleResults()
			},
			clampDate(dateText) {
				if (dateText < this.minSelectableDate) return this.minSelectableDate
				if (dateText > this.maxSelectableDate) return this.maxSelectableDate
				return dateText
			},
			getDateDiffFromToday(dateText) {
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
				if (state && state.error) return this.$t('resultsPage.statLoadFail')
				if (!state || !state.loaded) return this.$t('resultsPage.statEmpty')
				if (!state.data) return this.$t('resultsPage.notDrawnYet')
				return this.getDetailView(draw.id) === 'extended' ? this.$t('resultsPage.noExtendedWin') : this.$t('resultsPage.noBaseWin')
			},
			getGameCodeText(code) {
				const text = this.$t(`bet.betItem.${code}`)
				return text && text !== `bet.betItem.${code}` ? text : code || '--'
			},
			getStatusText(status) {
				const keyMap = {
					opened: 'opened',
					pending: 'pending',
					selling: 'selling',
					closed: 'closed',
					drawing: 'drawing',
					cancelled: 'cancelled'
				}
				return this.$t(`resultsPage.status.${keyMap[status] || 'pending'}`)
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
		height: 100%;
		min-height: 0;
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
		height: 100%;
	}

	/* 宿主接管模式:尺寸随宿主容器(宿主自己扣掉头部/tab 栏的高度),不再按整屏排 */
	.results-page.is-hosted {
		min-height: 100%;
		height: 100%;
	}

	.results-page.is-hosted .content-scroll {
		height: 100%;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 960rpx;
		margin: 0 auto;
		/* 底部留白需盖过固定导航（112rpx）+ 中央凸起 Logo（44rpx）+ 呼吸空间 */
		padding: 28rpx 24rpx calc(208rpx + env(safe-area-inset-bottom));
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
		height: 56rpx;
		white-space: nowrap;
	}

	.result-tabs {
		display: flex;
		align-items: center;
		flex-wrap: nowrap;
		gap: 14rpx;
		width: max-content;
		min-width: max-content;
		height: 56rpx;
		padding-right: 8rpx;
	}

	.result-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		height: 52rpx;
		padding: 0 22rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 10rpx;
		background: rgba(var(--th-ink-rgb), 0.05);
		color: var(--th-tx-muted-4);
		font-size: 24rpx;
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

	/* 官方结果来源卡：绿色盾牌徽标 + 文案 + 外链按钮 */
	.official-source-card {
		display: flex;
		align-items: center;
		gap: 18rpx;
		box-sizing: border-box;
		margin: 0 0 8rpx;
		padding: 22rpx 20rpx;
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

	.official-source-badge {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 64rpx;
		height: 64rpx;
		border-radius: 50%;
		background: var(--th-accent);
	}

	.official-source-copy {
		flex: 1 1 auto;
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.official-source-title {
		color: rgba(var(--th-tx-rgb), 0.95);
		font-size: 25rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.official-source-desc {
		color: rgba(var(--th-tx-rgb));
		font-size: 25rpx;
		line-height: 1.25;
	}

	.official-source-btn {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 6rpx;
		height: 56rpx;
		padding: 0 10rpx;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 700;
	}

	.official-stream-card {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24rpx;
		min-height: 142rpx;
		padding: 22rpx 22rpx 22rpx 24rpx;
		border: var(--results-live-card-border, 1rpx solid rgba(49, 232, 132, 0.5));
		border-radius: 18rpx;
		background: var(--results-live-card-background,
			linear-gradient(110deg, rgba(var(--th-dk-0b3a2b-rgb), 0.96), rgba(var(--th-dk-071b22-rgb), 0.96) 58%, rgba(var(--th-dk-07131d-rgb), 0.98)),
			rgba(var(--th-dk-07181f-rgb), 0.96));
		box-shadow:
			0 16rpx 34rpx rgba(var(--th-shadow-rgb), 0.22),
			inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.06);
		box-sizing: border-box;
		overflow: hidden;
	}

	.official-stream-card::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		width: 150rpx;
		height: 2rpx;
		background: var(--results-live-scan-background, linear-gradient(90deg, #32ed8b, transparent));
		box-shadow: var(--results-live-scan-shadow, 0 0 16rpx rgba(50, 237, 139, 0.85));
		animation: officialStreamScan 3.2s ease-in-out infinite;
	}

	.official-stream-orbit {
		position: absolute;
		border: 1rpx solid var(--results-live-orbit-color, rgba(53, 230, 138, 0.09));
		border-radius: 50%;
		pointer-events: none;
	}

	.official-stream-orbit.orbit-one {
		top: -128rpx;
		right: 86rpx;
		width: 250rpx;
		height: 250rpx;
	}

	.official-stream-orbit.orbit-two {
		right: -64rpx;
		bottom: -130rpx;
		width: 286rpx;
		height: 286rpx;
	}

	.official-stream-main {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 18rpx;
		min-width: 0;
	}

	.official-stream-icon {
		position: relative;
		z-index: 1;
		isolation: isolate;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 86rpx;
		height: 86rpx;
		border: 1rpx solid rgba(255, 78, 91, 0.56);
		border-radius: 22rpx;
		background: linear-gradient(145deg, #ff4658, #cf1e36);
		box-shadow:
			0 0 18rpx rgba(255, 61, 82, 0.38),
			0 0 42rpx rgba(226, 27, 54, 0.2),
			0 12rpx 26rpx rgba(224, 34, 58, 0.34),
			inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.2);
		transition: transform 160ms ease, filter 160ms ease;
	}

	.official-stream-icon::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -28rpx;
		border-radius: 38rpx;
		background: radial-gradient(circle, rgba(255, 56, 79, 0.42) 0%, rgba(255, 44, 70, 0.13) 42%, transparent 72%);
		filter: blur(8rpx);
		pointer-events: none;
		animation: officialStreamGlow 2.2s ease-in-out infinite;
	}

	.official-stream-icon:active {
		transform: scale(0.94);
		filter: brightness(1.08);
	}

	.official-stream-play {
		position: relative;
		z-index: 2;
		width: 0;
		height: 0;
		margin-left: 5rpx;
		border-top: 13rpx solid transparent;
		border-bottom: 13rpx solid transparent;
		border-left: 20rpx solid var(--th-white);
	}

	.official-stream-pulse {
		position: absolute;
		z-index: 1;
		inset: -1rpx;
		border: 2rpx solid rgba(255, 91, 105, 0.75);
		border-radius: 22rpx;
		animation: officialStreamPulse 2s ease-out infinite;
	}

	.official-stream-copy {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.official-stream-label {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-bottom: 4rpx;
		color: var(--results-live-label-color, #6df0a5);
		font-size: 18rpx;
		font-weight: 900;
		letter-spacing: 1.6rpx;
		text-transform: uppercase;
	}

	.official-stream-live-dot {
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
		background: #ff4658;
		transform-origin: center;
		animation: officialLiveDotBreath 1.4s ease-in-out infinite;
	}

	.official-stream-title {
		color: var(--results-live-title-color, var(--th-tx-bright));
		font-size: 28rpx;
		font-weight: 950;
		line-height: 1.25;
	}

	.official-stream-desc {
		margin-top: 4rpx;
		color: var(--results-live-desc-color, #91a6ad);
		font-size: 20rpx;
		font-weight: 700;
		line-height: 1.35;
	}

	.official-stream-actions {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 8rpx;
		flex-shrink: 0;
	}

	.official-stream-action {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		min-width: 142rpx;
		height: 54rpx;
		padding: 0 16rpx;
		border-radius: 999rpx;
		background: linear-gradient(90deg, #2bea83, #58eda1);
		color: #06140d;
		font-size: 20rpx;
		font-weight: 950;
		box-shadow: 0 8rpx 18rpx rgba(30, 224, 117, 0.18);
		box-sizing: border-box;
	}

	@keyframes officialStreamPulse {
		0% {
			opacity: 0.7;
			transform: scale(1);
		}
		70%,
		100% {
			opacity: 0;
			transform: scale(1.25);
		}
	}

	@keyframes officialStreamScan {
		0%,
		12% {
			opacity: 0;
			transform: translateX(-20rpx);
		}
		28% {
			opacity: 1;
		}
		72% {
			opacity: 0.78;
		}
		88%,
		100% {
			opacity: 0;
			transform: translateX(620rpx);
		}
	}

	@keyframes officialLiveDotBreath {
		0%,
		100% {
			opacity: 0.68;
			transform: scale(0.82);
			box-shadow:
				0 0 0 0 rgba(255, 70, 88, 0.45),
				0 0 7rpx rgba(255, 70, 88, 0.65);
		}
		50% {
			opacity: 1;
			transform: scale(1.16);
			box-shadow:
				0 0 0 8rpx rgba(255, 70, 88, 0),
				0 0 16rpx rgba(255, 70, 88, 1);
		}
	}

	@keyframes officialStreamGlow {
		0%,
		100% {
			opacity: 0.56;
			transform: scale(0.92);
		}
		50% {
			opacity: 0.95;
			transform: scale(1.08);
		}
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
		color: rgba(255, 255, 255, 0.72);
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
		border-radius: 28rpx;
		font-size: 20rpx;
    font-weight: 600;
    padding: 0 10rpx;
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
		background: rgba(255, 55, 78, 0.17);
		color: #ff5268;
		animation: statusPulse 1.2s ease-in-out infinite;
	}

	.status-drawing .status-dot {
		box-shadow: 0 0 10rpx rgba(255, 67, 88, 0.9);
	}

	.status-cancelled {
		background: rgba(149, 160, 174, 0.16);
		color: #9da8b5;
	}

	@keyframes statusPulse {
		0%, 100% {
			box-shadow: 0 0 0 rgba(255, 55, 78, 0);
		}
		50% {
			box-shadow: 0 0 18rpx rgba(255, 55, 78, 0.38);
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
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		min-width: 180rpx;
		text-align: center;
	}

	.period-stat-name {
		color: var(--th-tx-2);
		font-size: 23rpx;
		font-weight: 900;
	}

	.period-stat-count {
		color: var(--th-accent-3);
		font-size: 25rpx;
		font-weight: 950;
		line-height: 1.25;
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
		border: 3rpx solid rgba(var(--th-tx-muted-rgb), 0.38);
		border-radius: 50%;
		color: var(--th-tx-muted);
		font-size: 22rpx;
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
		color: rgba(255, 255, 255, 0.72);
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
		color: rgba(255, 255, 255, 0.82);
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
</style>
