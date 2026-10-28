<template>
	<view :class="['draw-hub-card', variant === 'pc' ? 'is-pc' : 'is-mobile', { 'is-single': single }]">
		<view v-if="!single" class="draw-hub-head">
			<view class="draw-hub-title-row">
				<text class="draw-hub-title">{{ $t('home.todayDraws') }}</text>
				<text class="draw-hub-badge">{{ $t('home.drawHub.badgeSessions', { count: todayDrawCount }) }}</text>
			</view>
			<text v-if="showHistory" class="draw-hub-history" @tap="handleViewAllResults">{{ $t('home.drawHub.history') }}</text>
		</view>

		<scroll-view
			v-if="!single && variant === 'mobile'"
			scroll-x
			scroll-with-animation
			:scroll-into-view="activeDrawTabId"
			:show-scrollbar="false"
			class="draw-hub-tabs"
		>
			<view class="draw-hub-tab-row">
				<view
					v-for="(draw, index) in drawHubTabs"
					:key="`hub-tab-${draw.name}-${draw.time}`"
					:id="getDrawTabId(index)"
					:class="['draw-hub-tab', { active: draw.name === activeDrawSchedule.name }]"
					@tap="selectDrawHubTab(draw)"
				>
					<text>{{ draw.name }}</text>
				</view>
			</view>
		</scroll-view>
		<view v-else-if="!single" class="draw-hub-tabs draw-hub-tabs--pc">
			<view class="draw-hub-tab-row">
				<view
					v-for="(draw, index) in drawHubTabs"
					:key="`hub-tab-${draw.name}-${draw.time}`"
					:class="['draw-hub-tab', { active: draw.name === activeDrawSchedule.name }]"
					@tap="selectDrawHubTab(draw)"
				>
					<text>{{ draw.name }}</text>
				</view>
			</view>
		</view>

		<view
			:key="`draw-hub-body-${activeDrawSchedule.name || 'default'}`"
			:class="['draw-hub-body', drawSlideClass]"
		>
			<view v-if="!single" class="draw-hub-main">
				<view class="draw-hub-jackpot-lite">
					<text class="draw-hub-kicker">{{ $t('home.drawHub.jackpotKicker') }}</text>
					<view class="draw-hub-amount" aria-label="Jackpot amount">
						<text
							v-for="(char, index) in jackpotDisplayChars"
							:key="`draw-jackpot-${index}`"
							:class="[
								'draw-hub-digit',
								{
									'is-number': isJackpotNumberChar(char),
									'is-changing': jackpotChangingIndexes.indexOf(index) !== -1,
									'is-down': jackpotTrend === 'down'
								}
							]"
						>{{ char }}</text>
						<text v-if="!jackpotDisplayChars.length">{{ jackpotAmountText }}</text>
					</view>
					<view class="draw-hub-people">
						<uni-icons custom-prefix="iconfont" type="icon-shangzhang" size="13" color="currentColor"></uni-icons>
						<text>{{ $t('home.drawHub.participantsPrefix') }}</text>
						<text
							:class="[
								'draw-hub-participant-text',
								{
									'is-fade': participantAmountFade,
									'is-down': participantTrend === 'down'
								}
							]"
						>{{ participantDisplayText }}</text>
						<text>{{ $t('home.drawHub.participantsSuffix') }}</text>
					</view>
				</view>
				<button v-if="!activeDrawIsDrawing && !activeDrawHasResult" class="draw-hub-cta" @tap="handleNextDrawAction">
					{{ $t('home.betNow') }}
				</button>
			</view>

			<view :class="['draw-hub-countdown', { 'is-drawing': activeDrawIsDrawing, 'is-result': activeDrawHasResult }]">
				<view class="draw-hub-count-head">
					<view class="draw-hub-count-title">
						<uni-icons
							v-if="!single"
							:type="activeDrawHasResult ? 'checkbox-filled' : (activeDrawIsDrawing ? 'spinner-cycle' : 'timer')"
							size="14"
							:color="activeDrawHasResult ? '#10d65e' : (activeDrawIsDrawing ? '#f5c542' : 'rgba(235,243,251,0.42)')"
						></uni-icons>
						<text>{{ activeDrawStatusTitle }}</text>
						<text v-if="activeDrawSchedule.issueNo" class="draw-hub-issue">{{ formatIssueNo(activeDrawSchedule.issueNo) }}</text>
					</view>
					<text class="draw-hub-time">{{ $t('home.drawHub.todayAt', { time: nextDrawClockText }) }}</text>
				</view>

				<view v-if="activeDrawHasResult" class="draw-hub-result-block" @tap="toggleCurrentResultStats">
					<view class="draw-hub-result-row">
						<view class="draw-hub-result-copy">
							<text class="draw-hub-result-title">{{ $t('home.drawHub.resultTitle') }}</text>
							<text class="draw-hub-result-sub">{{ $t('home.drawHub.resultSub') }}</text>
						</view>
						<view class="draw-hub-current-balls">
							<text
								v-for="(num, index) in activeDrawDisplayNumbers"
								:key="`hub-current-${num}-${index}`"
								:class="['number-ball', { 'is-rolling': resultRolling }]"
							>{{ num }}</text>
							<text v-if="activeDrawDisplayMp" :class="['mp-ball', 'is-win', { 'is-rolling': resultRolling }]">&#10003;</text>
							<text v-else :class="['mp-ball', 'is-lose', { 'is-rolling': resultRolling }]">&#215;</text>
						</view>
						<uni-icons
							type="bottom"
							size="15"
							color="rgba(var(--th-tx-rgb), 0.5)"
							:class="['draw-hub-prev-arrow', { 'is-open': currentResultExpanded }]"
						></uni-icons>
					</view>
					<view v-if="currentResultExpanded" class="draw-hub-prev-stats draw-hub-current-stats">
						<view class="draw-hub-prev-stat">
							<text class="draw-hub-prev-stat-label">{{ $t('home.drawHub.winnerCount') }}</text>
							<text class="draw-hub-prev-stat-value">{{ formatWinnerCount(activeCurrentResultStats.winCount) }}</text>
						</view>
						<view class="draw-hub-prev-stat">
							<text class="draw-hub-prev-stat-label">{{ $t('home.drawHub.prizeAmount') }}</text>
							<text class="draw-hub-prev-stat-value amount">{{ formatPrizeAmount(activeCurrentResultStats.winAmount) }}</text>
						</view>
					</view>
				</view>

				<view v-else-if="activeDrawIsDrawing" class="draw-hub-drawing-row">
					<view class="draw-hub-drawing-orbit">
						<text></text>
						<text></text>
						<text></text>
					</view>
					<view class="draw-hub-drawing-copy">
						<text class="draw-hub-drawing-title">{{ $t('home.drawHub.drawingTitle') }}</text>
						<text class="draw-hub-drawing-sub">{{ $t('home.drawHub.drawingSub') }}</text>
						<view
							v-if="liveStreamUrl"
							class="draw-hub-live-entry"
							@tap.stop="openOfficialLiveStream"
						>
							<text class="draw-hub-live-dot"></text>
							<text>{{ $t('home.drawHub.watchOfficialLive') }}</text>
							<uni-icons type="right" size="13" color="currentColor"></uni-icons>
						</view>
					</view>
				</view>

				<view v-else class="draw-hub-count-row">
					<template v-for="(item, index) in countdownDisplay" :key="`hub-${item.label}`">
						<view class="draw-hub-time-unit">
							<text class="draw-hub-time-num">{{ item.value }}</text>
							<text class="draw-hub-time-label">{{ getCountdownUnitLabel(index) }}</text>
						</view>
						<text v-if="index < countdownDisplay.length - 1" class="draw-hub-colon">:</text>
					</template>
				</view>

				<view v-if="!single && !activeDrawIsDrawing && !activeDrawHasResult" class="draw-hub-lucky-row">
					<view class="draw-hub-muted draw-hub-lucky-label">
						<svg class="icon" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" width="20" height="20">
							<path d="M509.110653 468.575015l-18.010922 5.220557C548.003803 900.576112 317.516209 966.616159 317.516209 966.616159a46.985014 46.985014 0 0 0 10.96317 45.418846 50.117348 50.117348 0 0 0 39.415205 11.485226s234.141984-135.212428 141.216069-554.945216z" fill="#43A047"></path>
							<path d="M916.053076 348.76323C839.571915 425.244391 531.036993 466.225764 511.198876 444.560452s19.577089-328.895095 96.841333-405.898312c85.356108-85.356108 173.061467-18.794005 212.476673 96.580306 115.113283 40.198289 180.892302 128.164676 95.536194 213.520784zM106.344676 540.357674C182.825837 463.876513 491.360759 422.89514 511.198876 444.560452s-19.577089 328.895095-96.841334 405.898312c-85.356108 85.356108-173.061467 18.794005-212.476672-96.580306-115.113283-40.198289-180.892302-128.164676-95.536194-213.520784z" fill="#4CAF50"></path>
							<path d="M415.401654 39.706252C491.882815 116.187413 532.864188 424.722335 511.198876 444.560452s-328.895095-19.577089-405.898312-96.841333c-84.311997-84.311997-17.749894-172.017355 97.624417-211.432561 39.154178-116.157395 127.120565-181.936414 212.476673-96.580306zM606.996098 849.414653C530.514937 772.933492 489.533564 464.398569 511.198876 444.560452s328.895095 19.577089 405.898312 96.841334c85.356108 85.356108 18.794005 173.061467-96.580306 212.476672-40.198289 115.113283-128.164676 180.892302-213.520784 95.536195z" fill="#4CAF50"></path>
						</svg>
						<text class="draw-hub-lucky-label-text">{{ $t('home.drawHub.luckyNumbers') }}</text>
					</view>
					<view class="draw-hub-lucky-balls">
						<text
							v-for="(num, index) in luckyNumbers"
							:key="`hub-lucky-${index}-${num}`"
							:class="['lucky-number', { 'is-rolling': luckyRolling }]"
						>{{ num }}</text>
						<text v-if="luckyMpResult" :class="['lucky-mp', 'is-win', { 'is-rolling': luckyRolling }]">&#10003;</text>
						<text v-else :class="['lucky-mp', 'is-lose', { 'is-rolling': luckyRolling }]">&#215;</text>
					</view>
					<button class="draw-hub-small-btn draw-hub-lucky-btn" @tap.stop="handleLuckyBetAction">{{ $t('home.drawHub.tryIt') }}</button>
				</view>
			</view>

			<view v-if="!single" class="draw-hub-prev" @tap="togglePreviousResultStats">
				<view class="draw-hub-prev-row">
					<view class="draw-hub-prev-copy">
						<text class="draw-hub-muted">{{ $t('home.previousResult') }}</text>
						<text v-if="activePreviousResult.issueNo" class="draw-hub-prev-issue">{{ formatIssueNo(activePreviousResult.issueNo) }}</text>
					</view>
					<view class="draw-hub-prev-balls">
						<text
							v-for="(num, index) in activePreviousResult.numbers"
							:key="`hub-prev-${num}-${index}`"
							class="number-ball"
						>{{ num }}</text>
						<text v-if="activePreviousResult.mpResult" class="mp-ball is-win">&#10003;</text>
						<text v-else class="mp-ball is-lose">&#215;</text>
					</view>
					<uni-icons
						type="bottom"
						size="15"
						color="rgba(var(--th-tx-rgb), 0.5)"
						:class="['draw-hub-prev-arrow', { 'is-open': previousResultExpanded }]"
					></uni-icons>
				</view>
				<view v-if="previousResultExpanded" class="draw-hub-prev-stats">
					<view class="draw-hub-prev-stat">
						<text class="draw-hub-prev-stat-label">{{ $t('home.drawHub.winnerCount') }}</text>
						<text class="draw-hub-prev-stat-value">{{ formatWinnerCount(activePreviousResultStats.winCount) }}</text>
					</view>
					<view class="draw-hub-prev-stat">
						<text class="draw-hub-prev-stat-label">{{ $t('home.drawHub.prizeAmount') }}</text>
						<text class="draw-hub-prev-stat-value amount">{{ formatPrizeAmount(activePreviousResultStats.winAmount) }}</text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import drawHubCore from '@/mixins/draw-hub-core.js'

	export default {
		name: 'DrawHubCard',
		mixins: [drawHubCore],
		props: {
			homeData: {
				type: Object,
				required: true
			},
			currentTime: {
				type: Number,
				default: () => Date.now()
			},
			variant: {
				type: String,
				default: 'mobile'
			},
			showHistory: {
				type: Boolean,
				default: true
			},
			single: {
				type: Boolean,
				default: false
			},
			jackpotParticipants: {
				type: Number,
				default: 38216
			}
		},
		computed: {
			activeDrawTabId() {
				const index = this.drawHubTabs.findIndex((draw) => draw.name === this.activeDrawName)
				return index >= 0 ? this.getDrawTabId(index) : ''
			}
		},
		methods: {
			handleNextDrawAction() {
				if (this.isLiveDrawing) {
					this.openOfficialLiveStream()
					return
				}
				this.$emit('bet', {
					session: this.activeDrawSchedule.issueNo || ''
				})
			},
			handleLuckyBetAction() {
				if (this.luckyRolling) return
				this.$emit('bet', {
					session: this.activeDrawSchedule.issueNo || '',
					numbers: this.luckyNumbers.join(''),
					mp: this.luckyMpResult ? '1' : '0'
				})
			},
			handleViewAllResults() {
				this.$emit('view-results')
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
	}

	button::after {
		display: none;
	}

	.draw-hub-card {
		box-sizing: border-box;
		overflow: hidden;
		border: 1px solid rgba(var(--th-steel-rgb), 0.18);
		border-radius: 8px;
		background:
			radial-gradient(circle at 86% 18%, rgba(var(--th-accent-rgb), 0.09), transparent 32%),
			linear-gradient(145deg, rgba(var(--th-dk-0c1e2e-rgb), 0.98), rgba(var(--th-dk-050f18-rgb), 0.98));
		box-shadow: 0 14px 34px rgba(var(--th-shadow-rgb), 0.32);
	}

	.draw-hub-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 18px 20px 14px;
	}

	.draw-hub-title-row {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.draw-hub-title {
		color: rgba(var(--th-tx-bright-rgb), 0.96);
		font-size: 18px;
		font-weight: 900;
		line-height: 1;
	}

	.draw-hub-badge {
		padding: 4px 10px;
		border: 1px solid rgba(var(--th-gold-deep-rgb), 0.5);
		border-radius: 6px;
		background: rgba(var(--th-gold-deep-rgb), 0.1);
		color: var(--th-gold-deep);
		font-size: 12px;
		font-weight: 900;
		line-height: 1;
	}

	.draw-hub-history {
		color: rgba(var(--th-steel-2-rgb), 0.72);
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
	}

	.draw-hub-tabs {
		width: 100%;
		background: rgba(var(--th-dk-05101b-rgb), 0.64);
		border-bottom: 1px solid rgba(var(--th-steel-rgb), 0.1);
	}

	.draw-hub-tabs--pc {
		overflow-x: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(var(--th-accent-rgb), 0.45) rgba(var(--th-ink-rgb), 0.06);
	}

	.draw-hub-tabs--pc::-webkit-scrollbar {
		height: 6px;
	}

	.draw-hub-tabs--pc::-webkit-scrollbar-thumb {
		background: rgba(var(--th-accent-rgb), 0.45);
		border-radius: 4px;
	}

	.draw-hub-tab-row {
		display: inline-flex;
		min-width: 100%;
	}

	.draw-hub-tab {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-width: 120px;
		max-width: 180px;
		height: 44px;
		padding: 0 18px;
		color: rgba(var(--th-steel-2-rgb), 0.78);
		font-size: 13px;
		font-weight: 900;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		cursor: pointer;
	}

	.draw-hub-tab text {
		display: block;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.draw-hub-tab.active {
		color: var(--th-accent);
	}

	.draw-hub-tab.active::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 2px;
		background: var(--th-accent);
	}

	.draw-hub-body {
		padding: 20px;
	}

	.draw-hub-body.is-slide-next {
		animation: drawHubSlideNext 420ms cubic-bezier(0.36, 1, 0.3, 1) both;
	}

	.draw-hub-body.is-slide-prev {
		animation: drawHubSlidePrev 420ms cubic-bezier(0.36, 1, 0.3, 1) both;
	}

	.draw-hub-main {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 72px;
	}

	.draw-hub-jackpot-lite {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.draw-hub-kicker {
		color: rgba(var(--th-tx-rgb), 0.82);
		font-size: 12px;
		font-weight: 800;
		letter-spacing: 0.5px;
	}

	.draw-hub-amount {
		display: flex;
		align-items: baseline;
		margin-top: 8px;
		color: #f8df00;
		font-size: 28px;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
		text-shadow: 0 6px 20px rgba(248, 223, 0, 0.16);
	}

	.draw-hub-digit {
		display: inline-block;
		min-width: 0.56em;
		text-align: center;
		transform-origin: center;
	}

	.draw-hub-digit.is-changing {
		animation: jackpotDigitUp 300ms cubic-bezier(0.2, 0.72, 0.18, 1);
	}

	.draw-hub-digit.is-changing.is-down {
		animation-name: jackpotDigitDown;
	}

	.draw-hub-digit:not(.is-number) {
		min-width: auto;
	}

	.draw-hub-people {
		display: flex;
		align-items: center;
		gap: 4px;
		margin-top: 8px;
		color: var(--th-accent);
		font-size: 13px;
		font-weight: 800;
	}

	.draw-hub-participant-text {
		display: inline-block;
		font-variant-numeric: tabular-nums;
	}

	.draw-hub-participant-text.is-fade {
		animation: drawHubParticipantFade 360ms ease-out;
	}

	.draw-hub-cta {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 96px;
		height: 44px;
		border: 0;
		border-radius: 999px;
		background: linear-gradient(180deg, var(--th-accent-5), #078536);
		box-shadow: 0 8px 20px rgba(var(--th-accent-rgb), 0.2);
		color: #041b10;
		font-size: 14px;
		font-weight: 900;
		line-height: 1;
		cursor: pointer;
	}

	.draw-hub-card.is-pc .draw-hub-amount {
		color: var(--th-accent);
		text-shadow: 0 6px 20px rgba(var(--th-accent-rgb), 0.16);
	}

	.draw-hub-card.is-pc .draw-hub-cta {
		width: 132px;
		padding: 0 18px;
		color: #fff;
		white-space: nowrap;
	}

	.draw-hub-countdown {
		margin-top: 18px;
		padding: 16px;
		border-radius: 10px;
		background: rgba(var(--th-dk-030d19-rgb), 0.48);
	}

	.draw-hub-countdown.is-drawing {
		border: 1px solid rgba(var(--th-gold-deep-rgb), 0.2);
		background:
			linear-gradient(135deg, rgba(var(--th-gold-deep-rgb), 0.1), transparent 52%),
			rgba(var(--th-dk-030d19-rgb), 0.58);
	}

	.draw-hub-countdown.is-result {
		border: 1px solid rgba(var(--th-accent-rgb), 0.18);
		background:
			linear-gradient(135deg, rgba(var(--th-accent-rgb), 0.1), transparent 54%),
			rgba(var(--th-dk-030d19-rgb), 0.58);
	}

	.draw-hub-count-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 14px;
	}

	.draw-hub-count-title {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 13px;
		font-weight: 800;
	}

	.draw-hub-issue {
		padding: 3px 8px;
		border-radius: 999px;
		background: rgba(var(--th-accent-rgb), 0.1);
		color: var(--th-accent);
		font-size: 11px;
		font-weight: 900;
	}

	.draw-hub-time {
		color: rgba(var(--th-steel-2-rgb), 0.78);
		font-size: 13px;
		font-weight: 700;
	}

	.draw-hub-count-row,
	.draw-hub-drawing-row,
	.draw-hub-result-row {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 52px;
		padding: 4px 0 16px;
		border-bottom: 1px solid rgba(var(--th-ink-rgb), 0.06);
	}

	.draw-hub-count-row {
		align-items: flex-start;
		gap: 10px;
	}

	.draw-hub-time-unit {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
	}

	.draw-hub-time-num {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 52px;
		height: 48px;
		border: 1px solid rgba(var(--th-accent-rgb), 0.24);
		border-radius: 8px;
		background: rgba(var(--th-dk-061623-rgb), 0.9);
		color: #21dd76;
		font-size: 24px;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
	}

	.draw-hub-colon {
		align-self: flex-start;
		color: rgba(var(--th-steel-2-rgb), 0.7);
		font-size: 24px;
		font-weight: 900;
		line-height: 48px;
	}

	.draw-hub-time-label {
		display: block;
		width: 100%;
		color: rgba(var(--th-steel-2-rgb), 0.7);
		font-size: 11px;
		font-weight: 800;
		line-height: 1;
		text-align: center;
	}

	.draw-hub-drawing-orbit {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 48px;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		background: rgba(var(--th-gold-deep-rgb), 0.1);
		box-shadow: inset 0 0 0 1px rgba(var(--th-gold-deep-rgb), 0.24);
	}

	.draw-hub-drawing-orbit::before {
		content: '';
		position: absolute;
		inset: 6px;
		border: 3px solid rgba(var(--th-gold-deep-rgb), 0.18);
		border-top-color: var(--th-gold-deep);
		border-radius: 50%;
		animation: drawHubSpin 900ms linear infinite;
	}

	.draw-hub-drawing-orbit text {
		position: relative;
		z-index: 1;
		width: 5px;
		height: 5px;
		margin: 0 2px;
		border-radius: 50%;
		background: var(--th-gold-deep);
		animation: drawHubDotPulse 900ms ease-in-out infinite;
	}

	.draw-hub-drawing-copy,
	.draw-hub-result-copy {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.draw-hub-drawing-title,
	.draw-hub-result-title {
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 14px;
		font-weight: 900;
	}

	.draw-hub-drawing-sub,
	.draw-hub-result-sub {
		color: rgba(var(--th-steel-2-rgb), 0.72);
		font-size: 12px;
		font-weight: 700;
	}

	.draw-hub-live-entry {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: 6px;
		min-height: 28px;
		margin-top: 4px;
		padding: 0 10px;
		border: 1px solid rgba(255, 72, 93, 0.4);
		border-radius: 999px;
		background: linear-gradient(90deg, rgba(255, 56, 79, 0.15), rgba(255, 56, 79, 0.07));
		color: #ff7182;
		font-size: 12px;
		font-weight: 900;
		line-height: 1;
		box-shadow:
			inset 0 1px 0 rgba(var(--th-ink-rgb), 0.05),
			0 0 12px rgba(255, 48, 74, 0.08);
		cursor: pointer;
		transition: transform 150ms ease, background 150ms ease;
	}

	.draw-hub-live-entry:hover {
		background: rgba(255, 56, 79, 0.22);
	}

	.draw-hub-live-entry:active {
		transform: scale(0.96);
	}

	.draw-hub-live-dot {
		flex: 0 0 auto;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: #ff465c;
		animation: drawHubLiveDotPulse 1.35s ease-in-out infinite;
	}

	.draw-hub-current-balls,
	.draw-hub-lucky-balls,
	.draw-hub-prev-balls {
		display: flex;
		align-items: center;
		gap: 6px;
		flex: 1;
		justify-content: flex-end;
	}

	.draw-hub-result-block {
		cursor: pointer;
	}

	.draw-hub-lucky-row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 14px;
		min-height: 34px;
	}

	.draw-hub-lucky-label {
		display: flex;
		align-items: center;
		gap: 6px;
		line-height: 1;
	}

	.draw-hub-lucky-label > svg {
		flex: 0 0 auto;
		width: 18px;
		height: 18px;
	}

	.draw-hub-lucky-label-text {
		color: inherit;
		font-size: inherit;
		font-weight: inherit;
		line-height: 1;
	}

	.draw-hub-muted {
		flex-shrink: 0;
		color: rgba(var(--th-steel-2-rgb), 0.72);
		font-size: 13px;
		font-weight: 800;
		line-height: 1;
	}

	.lucky-number {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border: 1px solid rgba(var(--th-blue-5-rgb), 0.32);
		border-radius: 6px;
		background: rgba(var(--th-dk-081c2c-rgb), 0.78);
		color: rgba(var(--th-ink-rgb), 0.9);
		font-size: 13px;
		font-weight: 900;
	}

	.lucky-number.is-rolling,
	.number-ball.is-rolling {
		animation: luckyNumberRoll 140ms linear infinite;
		border-color: var(--th-accent);
	}

	.lucky-mp {
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: 4px;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		font-size: 18px;
		font-weight: 900;
		line-height: 1;
	}

	.lucky-mp.is-win {
		background: linear-gradient(180deg, var(--th-accent-4), #078a38);
		color: var(--th-tx-strong);
	}

	.lucky-mp.is-lose {
		background: rgba(var(--th-ink-rgb), 0.3);
		color: rgba(var(--th-ink-rgb), 0.9);
	}

	.draw-hub-small-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		margin-left: auto;
		padding: 0 14px;
		height: 34px;
		border: 1px solid rgba(var(--th-accent-rgb), 0.28);
		border-radius: 9px;
		background: rgba(var(--th-accent-rgb), 0.08);
		color: var(--th-accent);
		font-size: 12px;
		font-weight: 900;
		line-height: 1;
		cursor: pointer;
	}

	.draw-hub-prev {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 12px;
		margin-top: 16px;
		padding: 14px 18px;
		border: 1px solid rgba(var(--th-steel-rgb), 0.1);
		border-radius: 14px;
		background: rgba(var(--th-dk-07131e-rgb), 0.7);
		cursor: pointer;
	}

	.draw-hub-prev-row {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.draw-hub-prev-copy {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
	}

	.draw-hub-prev-issue {
		padding: 4px 10px;
		border-radius: 7px;
		background: rgba(var(--th-steel-2-rgb), 0.12);
		color: rgba(var(--th-steel-2-rgb), 0.82);
		font-size: 12px;
		font-weight: 900;
		white-space: nowrap;
	}

	.draw-hub-prev-arrow {
		transition: transform 0.2s ease;
	}

	.draw-hub-prev-arrow.is-open {
		transform: rotate(180deg);
	}

	.draw-hub-prev-stats {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		padding-top: 14px;
		border-top: 1px solid rgba(var(--th-steel-rgb), 0.08);
		animation: drawPrevStatsIn 220ms ease-out both;
	}

	.draw-hub-prev-stat {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
		padding: 12px 14px;
		border-radius: 12px;
		background: rgba(var(--th-dk-030d19-rgb), 0.46);
	}

	.draw-hub-prev-stat-label {
		color: rgba(var(--th-steel-2-rgb), 0.76);
		font-size: 12px;
		font-weight: 800;
		line-height: 1;
	}

	.draw-hub-prev-stat-value {
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 16px;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
	}

	.draw-hub-prev-stat-value.amount {
		color: var(--th-gold-deep);
	}

	.number-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: linear-gradient(180deg, #17c85a, #087934);
		font-size: 13px;
		font-weight: 900;
	}

	.mp-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		font-size: 16px;
		font-weight: 900;
		line-height: 1;
	}

	.mp-ball.is-win {
		background: linear-gradient(180deg, var(--th-accent-4), #078a38);
		color: var(--th-tx-strong);
	}

	.mp-ball.is-lose {
		background: rgba(var(--th-ink-rgb), 0.3);
		color: rgba(var(--th-ink-rgb), 0.9);
	}

	/* PC 上期开奖号码球沿用手机端的高识别度实心样式。 */
	.draw-hub-card.is-pc .draw-hub-prev-balls .number-ball {
		width: 32px;
		height: 32px;
		background: #0b9848;
		color: #ffffff;
		font-size: 14px;
		font-weight: 950;
		line-height: 1;
		box-shadow: none;
	}

	.draw-hub-card.is-pc .draw-hub-prev-balls .mp-ball {
		width: 32px;
		height: 32px;
		font-size: 20px;
		font-weight: 950;
		box-shadow: none;
	}

	.draw-hub-card.is-pc .draw-hub-prev-balls .mp-ball.is-win {
		background: #0b9848;
		color: #ffffff;
	}

	.draw-hub-card.is-pc .draw-hub-prev-balls .mp-ball.is-lose {
		background: #c7ccd1;
		color: #161a1d;
	}

	.draw-hub-card.is-pc .draw-hub-prev .draw-hub-muted,
	.draw-hub-card.is-pc .draw-hub-prev .draw-hub-prev-stat-label {
		color: var(--th-icon-primary);
	}

	.draw-hub-card.is-pc .draw-hub-prev .draw-hub-prev-issue {
		background: rgba(var(--th-icon-primary-rgb), 0.1);
		color: var(--th-icon-primary);
	}

	.draw-hub-card.is-single {
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		box-shadow: none;
	}

	.draw-hub-card.is-single .draw-hub-body {
		padding: 20rpx 22rpx;
	}

	.draw-hub-card.is-single .draw-hub-countdown,
	.draw-hub-card.is-single .draw-hub-countdown.is-drawing,
	.draw-hub-card.is-single .draw-hub-countdown.is-result {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-top: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
	}

	.draw-hub-card.is-single .draw-hub-count-head {
		flex: 1;
		flex-direction: column;
		align-items: flex-start;
		gap: 8rpx;
		min-width: 0;
		margin-bottom: 0;
	}

	.draw-hub-card.is-single .draw-hub-count-title,
	.draw-hub-card.is-single .draw-hub-time,
	.draw-hub-card.is-single .draw-hub-colon,
	.draw-hub-card.is-single .draw-hub-time-label {
		color: #c4a45a;
	}

	.draw-hub-card.is-single .draw-hub-issue {
		background: rgba(212, 175, 55, 0.16);
		color: #ffe7a3;
	}

	.draw-hub-card.is-single .draw-hub-count-row,
	.draw-hub-card.is-single .draw-hub-drawing-row,
	.draw-hub-card.is-single .draw-hub-result-row,
	.draw-hub-card.is-single .draw-hub-result-block {
		flex: 0 0 auto;
		margin-left: auto;
		padding-bottom: 0;
		border-bottom: 0;
		min-height: 0;
	}

	.draw-hub-card.is-single .draw-hub-time-num {
		border-color: rgba(212, 175, 55, 0.7);
		background: #141210;
		color: #ffe7a3;
	}
	.draw-hub-card.is-mobile .draw-hub-head { padding: 24rpx 28rpx 18rpx; gap: 18rpx; }
	.draw-hub-card.is-mobile .draw-hub-badge { padding: 5rpx 12rpx; border-width: 1rpx; border-radius: 8rpx; font-size: 19rpx; }
	.draw-hub-card.is-mobile .draw-hub-history { font-size: 22rpx; }
	.draw-hub-card.is-mobile .draw-hub-tabs { border-bottom-width: 1rpx; }
	.draw-hub-card.is-mobile .draw-hub-tab { min-width: 210rpx; max-width: 270rpx; height: 74rpx; padding: 0 28rpx; font-size: 23rpx; }
	.draw-hub-card.is-mobile .draw-hub-tab.active::after { height: 4rpx; }
	.draw-hub-card.is-mobile .draw-hub-body { padding: 28rpx; }
	.draw-hub-card.is-mobile .draw-hub-main { gap: 18rpx; min-height: 112rpx; }
	.draw-hub-card.is-mobile .draw-hub-kicker { font-size: 20rpx; letter-spacing: 1rpx; }
	.draw-hub-card.is-mobile .draw-hub-amount { margin-top: 10rpx; font-size: 42rpx; }
	.draw-hub-card.is-mobile .draw-hub-people { margin-top: 10rpx; font-size: 22rpx; }
	.draw-hub-card.is-mobile .draw-hub-cta { width: 136rpx; height: 72rpx; font-size: 24rpx; box-shadow: 0 12rpx 26rpx rgba(var(--th-accent-rgb), 0.2); }
	.draw-hub-card.is-mobile .draw-hub-countdown { margin-top: 26rpx; padding: 24rpx; border-radius: 18rpx; }
	.draw-hub-card.is-mobile .draw-hub-count-head { gap: 16rpx; margin-bottom: 18rpx; }
	.draw-hub-card.is-mobile .draw-hub-count-title { font-size: 22rpx; }
	.draw-hub-card.is-mobile .draw-hub-issue { padding: 4rpx 10rpx; font-size: 18rpx; }
	.draw-hub-card.is-mobile .draw-hub-time { font-size: 21rpx; }
	.draw-hub-card.is-mobile .draw-hub-count-row { gap: 12rpx; padding-bottom: 34rpx; border-bottom-width: 1rpx; }
	.draw-hub-card.is-mobile .draw-hub-time-num { min-width: 72rpx; height: 68rpx; border-width: 1rpx; border-radius: 10rpx; font-size: 34rpx; }
	.draw-hub-card.is-mobile .draw-hub-colon { font-size: 36rpx; line-height: 68rpx; }
	.draw-hub-card.is-mobile .draw-hub-time-label { font-size: 18rpx; }
	.draw-hub-card.is-mobile .draw-hub-lucky-row { gap: 12rpx; margin-top: 18rpx; }
	.draw-hub-card.is-mobile .draw-hub-muted { font-size: 22rpx; }
	.draw-hub-card.is-mobile .lucky-number { width: 50rpx; height: 50rpx; border-width: 1rpx; border-radius: 8rpx; font-size: 21rpx; }
	.draw-hub-card.is-mobile .lucky-mp { width: 45rpx; height: 45rpx; font-size: 30rpx; }
	.draw-hub-card.is-mobile .draw-hub-small-btn { display: inline-flex; align-items: center; justify-content: center; padding: 0 20rpx; height: 54rpx; border-width: 1rpx; font-size: 22rpx; line-height: 1; }
	.draw-hub-card.is-mobile .draw-hub-prev { margin-top: 22rpx; padding: 18rpx 22rpx; border-width: 1rpx; border-radius: 14rpx; }
	.draw-hub-card.is-mobile .draw-hub-prev-issue { font-size: 20rpx; }
	.draw-hub-card.is-mobile .number-ball { width: 42rpx; height: 42rpx; font-size: 22rpx; }
	.draw-hub-card.is-mobile .mp-ball { width: 44rpx; height: 44rpx; font-size: 32rpx; }
	.draw-hub-card.is-mobile .draw-hub-prev-stat-label { font-size: 20rpx; }
	.draw-hub-card.is-mobile .draw-hub-prev-stat-value { font-size: 24rpx; }

	@keyframes drawHubSlideNext {
		0% { opacity: 0; transform: translateX(36px); }
		50% { opacity: 1; }
		100% { opacity: 1; transform: translateX(0); }
	}

	@keyframes drawHubSlidePrev {
		0% { opacity: 0; transform: translateX(-36px); }
		50% { opacity: 1; }
		100% { opacity: 1; transform: translateX(0); }
	}

	@keyframes drawPrevStatsIn {
		0% { opacity: 0; transform: translateY(-6px); }
		100% { opacity: 1; transform: translateY(0); }
	}

	@keyframes luckyNumberRoll {
		0%, 100% { transform: translateY(0); }
		50% { transform: translateY(-2px); }
	}

	@keyframes drawHubSpin {
		from { transform: rotate(0deg); }
		to { transform: rotate(360deg); }
	}

	@keyframes drawHubDotPulse {
		0%, 100% { opacity: 0.45; transform: scale(0.85); }
		50% { opacity: 1; transform: scale(1); }
	}

	@keyframes drawHubLiveDotPulse {
		0%, 100% { opacity: 0.45; transform: scale(0.85); box-shadow: 0 0 0 0 rgba(255, 70, 92, 0.35); }
		50% { opacity: 1; transform: scale(1); box-shadow: 0 0 0 5px rgba(255, 70, 92, 0); }
	}

	@keyframes jackpotDigitUp {
		0% { transform: translateY(100%); opacity: 0.2; }
		100% { transform: translateY(0); opacity: 1; }
	}

	@keyframes jackpotDigitDown {
		0% { transform: translateY(-100%); opacity: 0.2; }
		100% { transform: translateY(0); opacity: 1; }
	}

	@keyframes drawHubParticipantFade {
		0% { opacity: 0.35; transform: scale(0.96); }
		100% { opacity: 1; transform: scale(1); }
	}

	.draw-hub-card.is-single.is-mobile .draw-hub-countdown,
	.draw-hub-card.is-single.is-mobile .draw-hub-countdown.is-drawing,
	.draw-hub-card.is-single.is-mobile .draw-hub-countdown.is-result {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin-top: 0;
		padding: 0;
		border-radius: 0;
		background: transparent;
	}

	.draw-hub-card.is-single.is-mobile .draw-hub-count-head {
		flex-direction: column;
		align-items: flex-start;
		margin-bottom: 0;
	}

	.draw-hub-card.is-single.is-mobile .draw-hub-count-row,
	.draw-hub-card.is-single.is-mobile .draw-hub-drawing-row,
	.draw-hub-card.is-single.is-mobile .draw-hub-result-row,
	.draw-hub-card.is-single.is-mobile .draw-hub-result-block {
		margin-left: auto;
		padding-bottom: 0;
		border-bottom: 0;
		min-height: 0;
	}

	.draw-hub-card.is-single.is-mobile .draw-hub-time-num {
		border-color: rgba(212, 175, 55, 0.7);
		background: #141210;
		color: #ffe7a3;
	}
</style>
