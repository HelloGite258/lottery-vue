<!--
	TRIS_FAST(自营 DIGITS 快频 5 球)开奖记录弹窗:布局照搬赛车页 Resultados 抽屉(94vh 底部弹层、米白底)。
	tab:Todo=期次列表(期号/5 位号码球/MP/时间) | DM..U=该位置 0-9 走势(命中点+连线+遗漏,底部四行统计) | MP=✓/× 两列走势。
	数据走通用 queryDrawScheduleResults(date, gameCode, 分页 50 滚到底续拉),date 由传入的当前期号 yyyyMMdd-N 转译。
	文案全部复用 racing.* / bet.posLabels.*,无新增 i18n key。
-->
<template>
	<view :class="['frs-mask', { closing: closing }]" @tap="close">
		<view class="frs-sheet" @tap.stop>
			<view class="frs-head">
				<text class="frs-title">{{ $t('racing.resultsRecent') }}</text>
				<view class="frs-close" @tap="close">
					<uni-icons type="closeempty" size="20" color="#1f3d2b"></uni-icons>
				</view>
			</view>
			<scroll-view scroll-x class="frs-tabs-scroll" :show-scrollbar="false">
				<view class="frs-tabs">
					<view :class="['frs-tab', { active: tab === 'all' }]" @tap="tab = 'all'">{{ $t('racing.tabAll') }}</view>
					<view
						v-for="(lbl, pi) in posLabels"
						:key="'frst' + pi"
						:class="['frs-tab', { active: tab === pi }]"
						@tap="tab = pi"
					>{{ lbl }}</view>
					<view :class="['frs-tab', { active: tab === 'mp' }]" @tap="tab = 'mp'">MP</view>
					<text class="frs-count">{{ $t('racing.roundsCount', { n: rows.length }) }}</text>
				</view>
			</scroll-view>

			<!-- Todo:期次列表 -->
			<view v-if="tab === 'all'" class="frs-zone">
				<view class="frs-grid order head-row">
					<text class="frs-issue">{{ $t('racing.colRound') }}</text>
					<text v-for="(lbl, pi) in posLabels" :key="'foh' + pi" class="frs-cell head">{{ lbl }}</text>
					<text class="frs-cell head">MP</text>
				</view>
				<scroll-view scroll-y class="frs-scroll" lower-threshold="120" @scrolltolower="loadPage">
					<view v-if="loading && !rows.length" class="frs-empty">{{ $t('racing.loading') }}</view>
					<view v-else-if="!rows.length" class="frs-empty">{{ $t('racing.noResults') }}</view>
					<view v-for="(row, ri) in rows" :key="row.periodNo" :class="['frs-grid', 'order', { latest: ri === 0 }]">
						<view class="frs-issue col">
							<text class="frs-period">#{{ row.periodNo }}</text>
							<text class="frs-time">{{ row.timeText }}</text>
						</view>
						<view v-for="(d, di) in row.digits" :key="row.periodNo + '-' + di" class="frs-cell">
							<text class="frs-chip">{{ d }}</text>
						</view>
						<view class="frs-cell">
							<text :class="['frs-mp', row.mp ? 'win' : 'lose']">{{ row.mp ? '✓' : '×' }}</text>
						</view>
					</view>
					<view v-if="rows.length" class="frs-foot-line">
						<text v-if="loading">{{ $t('racing.loading') }}</text>
						<text v-else-if="hasMore" @tap="loadPage">{{ $t('racing.more') }}</text>
						<text v-else>{{ $t('racing.noMore') }}</text>
					</view>
				</scroll-view>
			</view>

			<!-- 走势(位置 0-9 / MP ✓×):命中点+连线到下一行,遗漏期数(临界红),底部 Veces/Ausencia/Max/Prom -->
			<view v-else class="frs-zone">
				<scroll-view scroll-y class="frs-scroll" lower-threshold="120" @scrolltolower="loadPage">
					<view :class="['frs-grid', trendGridClass, 'head-row']">
						<text class="frs-issue">{{ $t('racing.colRound') }}</text>
						<view v-for="col in trendCols" :key="'fth' + col" class="frs-cell head">
							<text class="frs-head-num">{{ col }}</text>
						</view>
					</view>
					<view v-if="loading && !rows.length" class="frs-empty">{{ $t('racing.loading') }}</view>
					<view v-else-if="!rows.length" class="frs-empty">{{ $t('racing.noResults') }}</view>
					<view v-for="row in trendRows" :key="row.periodNo" :class="['frs-grid', trendGridClass, 'trend-row', { latest: row.isLatest }]">
						<text class="frs-issue">#{{ row.periodNo }}</text>
						<view
							v-for="cell in row.cells"
							:key="row.periodNo + '-' + cell.col"
							:class="['frs-cell', { critical: cell.critical }]"
						>
							<template v-if="cell.hit">
								<view :class="['frs-point', { miss: cell.col === '×' }]">{{ cell.col }}</view>
								<view v-if="cell.lineStyle" class="frs-line" :style="cell.lineStyle"></view>
							</template>
							<text v-else class="frs-miss">{{ cell.missing }}</text>
						</view>
					</view>
					<view v-if="rows.length" class="frs-foot-line">
						<text v-if="loading">{{ $t('racing.loading') }}</text>
						<text v-else-if="hasMore" @tap="loadPage">{{ $t('racing.more') }}</text>
						<text v-else>{{ $t('racing.noMore') }}</text>
					</view>
				</scroll-view>
				<view class="frs-stats">
					<view v-for="stat in trendStats" :key="stat.key" :class="['frs-grid', trendGridClass, 'stat-row']">
						<text class="frs-issue foot">{{ stat.label }}</text>
						<text
							v-for="cell in stat.cells"
							:key="stat.key + '-' + cell.col"
							:class="['frs-cell', 'foot', { critical: cell.critical }]"
						>{{ cell.value }}</text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import { queryDrawScheduleResults } from '@/api/draw-schedule.js'

const PAGE_SIZE = 50
const ANIM_MS = 280
// 连线几何(rpx,须与 CSS 的格宽/行高一致):数字走势 58×64,MP 两列 150×64
const CELL_W_DIGIT = 58
const CELL_W_MP = 150
const ROW_H = 64

export default {
	name: 'FastResultsSheet',
	props: {
		gameCode: { type: String, required: true },
		// 当前期号(yyyyMMdd-N):转译查询日期,避免依赖设备时钟
		period: { type: String, default: '' }
	},
	data() {
		return {
			closing: false,
			tab: 'all',        // 'all' | 0..4(位置下标) | 'mp'
			rows: [],          // [{ periodNo, digits:['0'..], mp, timeText }] 新在前
			loading: false,
			page: 0,
			hasMore: true,
			date: ''
		}
	},
	computed: {
		posLabels() {
			return [1, 2, 3, 4, 5].map((n) => this.$t('bet.posLabels.p' + n))
		},
		trendCols() {
			if (this.tab === 'mp') return ['✓', '×']
			return ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
		},
		trendGridClass() {
			return this.tab === 'mp' ? 'mp' : 'digit'
		},
		trendRows() {
			if (this.tab === 'all') return []
			const hitList = this.rows.map((r) => this.hitOf(r))
			const map = this.buildMissingMap()
			return this.rows.map((row, idx) => ({
				periodNo: row.periodNo,
				isLatest: idx === 0,
				cells: this.buildCells(row, idx, hitList, map)
			}))
		},
		trendStats() {
			if (this.tab === 'all') return []
			const map = this.buildMissingMap()
			const defs = [
				{ key: 'count', label: this.$t('racing.statCount') },
				{ key: 'current', label: this.$t('racing.statCurrent') },
				{ key: 'max', label: this.$t('racing.statMax') },
				{ key: 'avg', label: this.$t('racing.statAvg') }
			]
			return defs.map((def) => ({
				...def,
				cells: this.trendCols.map((col) => {
					const info = map[col] || { count: 0, current: this.rows.length, max: this.rows.length, avg: this.rows.length }
					return {
						col,
						value: info[def.key],
						critical: def.key === 'current' && this.isCritical(info)
					}
				})
			}))
		}
	},
	created() {
		const m = /^(\d{4})(\d{2})(\d{2})-/.exec(String(this.period || ''))
		if (m) {
			this.date = `${m[1]}-${m[2]}-${m[3]}`
		} else {
			const d = new Date()
			this.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
		}
		this.loadPage()
	},
	methods: {
		close() {
			if (this.closing) return
			this.closing = true
			setTimeout(() => this.$emit('close'), ANIM_MS)
		},
		loadPage() {
			if (this.loading || !this.hasMore) return
			const pageNo = this.page + 1
			this.loading = true
			queryDrawScheduleResults(this.date, this.gameCode, { pageNo, pageSize: PAGE_SIZE })
				.then((list) => {
					const raw = Array.isArray(list) ? list : []
					// 接口把未开奖的未来期/当前期排最前(resultNumbers=null),过滤掉只留已开奖
					const parsed = raw
						.map((r) => ({
							periodNo: String(r.periodNo || ''),
							digits: String(r.resultNumbers == null ? '' : r.resultNumbers)
								.split(',').map((s) => s.trim()).filter((s) => s !== ''),
							mp: !!r.resultMp,
							timeText: this.extractHHmm(r.drawDatetime || r.drawTime || '')
						}))
						.filter((r) => r.periodNo && r.digits.length)
					const seen = {}
					this.rows.forEach((r) => { seen[r.periodNo] = true })
					this.rows = this.rows.concat(parsed.filter((r) => !seen[r.periodNo]))
					this.page = pageNo
					this.hasMore = raw.length >= PAGE_SIZE
				})
				.catch(() => { this.hasMore = false })
				.finally(() => { this.loading = false })
		},
		extractHHmm(value) {
			const m = /(\d{2}):(\d{2})/.exec(String(value || ''))
			return m ? `${m[1]}:${m[2]}` : ''
		},
		// ---------- 走势算法(结果页 Tendencia 同构:遗漏旧→新累计,临界=当前遗漏≥max(3, 最大遗漏×0.8)) ----------
		hitOf(row) {
			if (this.tab === 'mp') return row.mp ? '✓' : '×'
			const v = row.digits[Number(this.tab)]
			return v === undefined || v === null ? null : String(v)
		},
		buildMissingMap() {
			const map = {}
			const asc = this.rows.slice().reverse()
			this.trendCols.forEach((col) => {
				let max = 0
				let gap = 0
				let count = 0
				const timelineAsc = []
				asc.forEach((row) => {
					if (this.hitOf(row) === col) {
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
				map[col] = {
					count,
					current: timeline[0] || 0,
					max,
					avg: this.rows.length ? Math.round((this.rows.length - count) / (count + 1)) : 0,
					timeline
				}
			})
			return map
		},
		buildCells(row, rowIndex, hitList, map) {
			const cols = this.trendCols
			const hitVal = hitList[rowIndex]
			const nextHit = hitList[rowIndex + 1]
			const nextCol = nextHit === null || nextHit === undefined ? -1 : cols.indexOf(nextHit)
			return cols.map((col, colIdx) => {
				const hit = hitVal === col
				const info = map[col] || { timeline: [] }
				const missing = info.timeline && info.timeline[rowIndex] !== undefined ? info.timeline[rowIndex] : rowIndex + 1
				const critical = !hit && this.isCritical({ current: missing, max: info.max || 0 })
				const lineStyle = hit && nextCol !== -1 ? this.lineStyle(colIdx, nextCol) : null
				return { col, hit, missing, critical, lineStyle }
			})
		},
		isCritical(info) {
			if (!info || !info.max) return false
			return info.current > 0 && info.current >= Math.max(3, Math.ceil(info.max * 0.8))
		},
		lineStyle(curCol, nextCol) {
			const cellW = this.tab === 'mp' ? CELL_W_MP : CELL_W_DIGIT
			const dx = (nextCol - curCol) * cellW
			const dy = ROW_H
			const len = Math.sqrt(dx * dx + dy * dy)
			const angle = Math.atan2(dy, dx) * 180 / Math.PI
			return { width: `${len}rpx`, transform: `rotate(${angle}deg)` }
		}
	}
}
</script>

<style scoped>
/* 弹层骨架:赛车页 Resultados 同款(遮罩淡入 + 94vh 米白抽屉滑上;.closing 反向) */
.frs-mask {
	position: fixed;
	inset: 0;
	z-index: 80;
	display: flex;
	align-items: flex-end;
	background: rgba(6, 10, 20, 0.62);
	animation: frsMaskIn 240ms ease both;
}
.frs-mask.closing { pointer-events: none; animation: frsMaskOut 280ms ease both; }
.frs-mask.closing .frs-sheet { animation: frsDown 280ms cubic-bezier(0.4, 0, 1, 1) both; }
@keyframes frsMaskIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes frsMaskOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes frsUp { from { transform: translate3d(0, 100%, 0); } to { transform: translate3d(0, 0, 0); } }
@keyframes frsDown { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(0, 100%, 0); } }
.frs-sheet {
	width: 100%;
	height: 94vh;
	display: flex;
	flex-direction: column;
	background: #fdfbf3;
	border-radius: 28rpx 28rpx 0 0;
	padding: 24rpx 24rpx calc(24rpx + env(safe-area-inset-bottom));
	box-shadow: 0 -16rpx 48rpx rgba(0, 0, 0, 0.3);
	box-sizing: border-box;
	animation: frsUp 280ms cubic-bezier(0.22, 0.9, 0.3, 1) both;
}
.frs-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding-bottom: 16rpx;
}
.frs-title { font-size: 30rpx; font-weight: 900; color: #1f3d2b; }
.frs-close {
	width: 56rpx;
	height: 56rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: rgba(31, 61, 43, 0.08);
}
.frs-tabs-scroll { flex-shrink: 0; white-space: nowrap; }
.frs-tabs {
	display: flex;
	align-items: center;
	gap: 10rpx;
	padding: 2rpx 0 14rpx;
}
.frs-tab {
	height: 52rpx;
	padding: 0 20rpx;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	border-radius: 10rpx;
	border: 1rpx solid rgba(31, 61, 43, 0.12);
	background: rgba(31, 61, 43, 0.05);
	color: rgba(31, 61, 43, 0.75);
	font-size: 22rpx;
	font-weight: 900;
	flex-shrink: 0;
}
.frs-tab.active { background: #0f7a43; border-color: #0f7a43; color: #ffffff; }
.frs-count { margin-left: auto; padding-left: 14rpx; font-size: 20rpx; font-weight: 700; color: rgba(31, 61, 43, 0.55); }
.frs-zone {
	flex: 1;
	min-height: 0;
	display: flex;
	flex-direction: column;
	border: 1rpx solid rgba(31, 61, 43, 0.1);
	border-radius: 12rpx;
	overflow: hidden;
	background: #fdfbf3;
}
.frs-scroll { flex: 1; min-height: 0; }
/* 三种网格:order=期号+5球+MP;digit=期号+10列;mp=期号+2列。列宽须与 JS 连线常量一致 */
.frs-grid {
	display: grid;
	align-items: center;
	border-bottom: 1rpx solid rgba(31, 61, 43, 0.08);
	position: relative;
	background: #fdfbf3;
}
.frs-grid.order { grid-template-columns: 180rpx repeat(5, 84rpx) 90rpx; min-height: 80rpx; }
.frs-grid.digit { grid-template-columns: 130rpx repeat(10, 58rpx); min-height: 64rpx; }
.frs-grid.mp { grid-template-columns: 130rpx repeat(2, 150rpx); min-height: 64rpx; }
.frs-grid.head-row { min-height: 60rpx; background: #f3f1e6; position: sticky; top: 0; z-index: 8; }
.frs-grid.latest { background: rgba(15, 122, 67, 0.08); }
.frs-grid.stat-row { min-height: 48rpx; background: #f3f1e6; border-bottom: 0; }
.frs-issue {
	display: flex;
	align-items: center;
	height: 100%;
	padding-left: 14rpx;
	color: #1f3d2b;
	font-size: 20rpx;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
}
.frs-issue.col { flex-direction: column; align-items: flex-start; justify-content: center; gap: 2rpx; }
.frs-issue.foot { font-size: 18rpx; line-height: 1.15; color: rgba(31, 61, 43, 0.8); }
.frs-period { font-size: 20rpx; font-weight: 800; color: #1f3d2b; }
.frs-time { font-size: 17rpx; font-weight: 700; color: rgba(31, 61, 43, 0.5); }
.frs-cell {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	height: 64rpx;
	overflow: visible;
}
.frs-grid.order .frs-cell { height: 80rpx; }
.frs-cell.head { height: 60rpx; color: rgba(31, 61, 43, 0.7); font-size: 19rpx; font-weight: 900; }
.frs-cell.foot { height: 48rpx; color: #1f3d2b; font-size: 19rpx; font-weight: 800; }
.frs-cell.foot.critical { color: #e0392f; }
.frs-head-num { font-size: 20rpx; font-weight: 900; color: rgba(31, 61, 43, 0.7); }
.frs-chip {
	width: 44rpx;
	height: 44rpx;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	background: #0f7a43;
	color: #ffffff;
	font-size: 21rpx;
	font-weight: 900;
	line-height: 1;
}
.frs-mp {
	width: 40rpx;
	height: 40rpx;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #ffffff;
	font-size: 22rpx;
	font-weight: 900;
	line-height: 1;
}
.frs-mp.win { background: #0f7a43; }
.frs-mp.lose { background: rgba(31, 61, 43, 0.3); }
.frs-point {
	position: relative;
	z-index: 3;
	width: 42rpx;
	height: 42rpx;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	background: #0f7a43;
	color: #ffffff;
	font-size: 21rpx;
	font-weight: 900;
	line-height: 1;
	box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.18);
}
.frs-point.miss { background: #e0392f; }
.frs-miss {
	position: relative;
	z-index: 2;
	color: rgba(31, 61, 43, 0.45);
	font-size: 19rpx;
	font-weight: 800;
}
.frs-cell.critical .frs-miss { color: #e0392f; }
.frs-line {
	position: absolute;
	left: 50%;
	top: 50%;
	z-index: 1;
	height: 3rpx;
	border-radius: 999rpx;
	background: rgba(15, 122, 67, 0.5);
	transform-origin: left center;
}
.frs-stats { border-top: 2rpx solid rgba(31, 61, 43, 0.14); background: #f3f1e6; }
.frs-empty {
	padding: 60rpx 0;
	text-align: center;
	font-size: 22rpx;
	color: rgba(31, 61, 43, 0.55);
}
.frs-foot-line {
	padding: 18rpx 0 24rpx;
	text-align: center;
	font-size: 21rpx;
	font-weight: 700;
	color: rgba(31, 61, 43, 0.6);
}
</style>
