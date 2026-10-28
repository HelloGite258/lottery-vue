import { queryDrawLast5DaysResults } from '@/api/draw-schedule.js'
import {
	formatDrawTime,
	formatResultDate,
	getDrawSortValue,
	mapDrawStatus,
	parseResultNumbers
} from '@/utils/pc-results-analytics.js'

let last5DaysInflight = null

/** 合并同一时刻的并发请求，不做定时缓存 */
function fetchLast5DaysResultsDeduped() {
	if (last5DaysInflight) return last5DaysInflight
	last5DaysInflight = queryDrawLast5DaysResults()
		.then((data) => {
			last5DaysInflight = null
			return data
		})
		.catch((error) => {
			last5DaysInflight = null
			throw error
		})
	return last5DaysInflight
}

function formatDrawDate(drawDate, drawDatetime) {
	const direct = String(drawDate || '').trim()
	if (/^\d{4}-\d{2}-\d{2}$/.test(direct)) return direct

	const datetime = String(drawDatetime || '').trim()
	if (!datetime) return ''

	const normalized = datetime.replace('T', ' ')
	if (normalized.includes(' ')) {
		const datePart = normalized.split(' ')[0]
		if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return datePart
	}

	const ts = new Date(datetime)
	if (!Number.isNaN(ts.getTime())) return formatResultDate(ts)
	return ''
}

function pickString(...values) {
	for (const value of values) {
		const text = String(value == null ? '' : value).trim()
		if (text) return text
	}
	return ''
}

function pickNumber(...values) {
	for (const value of values) {
		const num = Number(value)
		if (Number.isFinite(num) && num > 0) return num
	}
	return 0
}

/**
 * 统一解析 queryDrawPhase5Results 返回值。
 * 字段结构与 queryDrawScheduleResults / 结果页 mapDrawScheduleResults 一致。
 */
export function normalizeDrawScheduleResultsList(data) {
	if (Array.isArray(data)) return data
	if (!data || typeof data !== 'object') return []
	if (Array.isArray(data.list)) return data.list
	if (Array.isArray(data.records)) return data.records
	return []
}

export function mapDrawScheduleResultItem(item, index = 0, fallbackDate = '') {
	if (!item || typeof item !== 'object') return null

	const numbers = parseResultNumbers(item.resultNumbers)
	const drawStatus = Number(item.drawStatus != null ? item.drawStatus : item.status)
	const time = formatDrawTime(item.drawTime || item.drawDatetime)
	const drawDate = item.drawDate || fallbackDate || ''
	const drawDatetime = item.drawDatetime || ''
	const issueNo = String(item.periodNo || item.issueNo || '').trim()
	const gameCode = pickString(item.gameCode, item.playCode, item.betGameCode)
	const winnerName = pickString(
		item.winUserName,
		item.winnerName,
		item.topWinUserName,
		item.topWinNickName,
		item.nickName,
		item.userName
	)
	const winAmount = pickNumber(item.winAmount, item.topWinAmount, item.maxWinAmount)
	const hotNumbers = parseResultNumbers(item.hotNumbers || item.hotNumList || item.resultHotNumbers)

	return {
		key: String(issueNo || drawDatetime || item.drawTime || index),
		name: String(item.matchesName || item.produkName || item.name || '').trim(),
		time,
		issueNo,
		numbers,
		mpResult: Boolean(item.resultMp),
		drawStatus,
		status: mapDrawStatus(drawStatus),
		drawDate: formatDrawDate(drawDate, drawDatetime),
		drawDatetime,
		gameCode,
		winnerName,
		winAmount,
		hotNumbers,
		sortValue: getDrawSortValue({ drawDatetime, drawDate, time })
	}
}

export function buildRecentDrawResults(list, options = {}) {
	const limit = Number(options.limit) || 5
	const requireOpened = options.requireOpened !== false
	const minNumbers = Number(options.minNumbers) || 1
	const fallbackDate = options.fallbackDate || ''

	return normalizeDrawScheduleResultsList(list)
		.map((item, index) => mapDrawScheduleResultItem(item, index, fallbackDate))
		.filter((item) => {
			if (!item || !item.numbers.length) return false
			if (item.numbers.length < minNumbers) return false
			if (requireOpened && item.drawStatus !== 4) return false
			return true
		})
		.sort((a, b) => Number(b.sortValue || 0) - Number(a.sortValue || 0))
		.slice(0, limit)
		.map(({
			key,
			name,
			time,
			issueNo,
			numbers,
			mpResult,
			drawDate,
			gameCode,
			winnerName,
			winAmount,
			hotNumbers
		}) => ({
			key,
			name,
			time,
			issueNo,
			numbers: numbers.slice(0, 5),
			mpResult,
			drawDate,
			gameCode,
			winnerName,
			winAmount,
			hotNumbers: hotNumbers.slice(0, 5)
		}))
}

export function buildRecentDrawRowsCompact(list, options = {}) {
	return buildRecentDrawResults(list, {
		...options,
		limit: options.limit || 6
	}).map(({ key, time, numbers }) => ({
		key,
		time,
		numbers
	}))
}

export function normalizeLast5DaysResultGroups(data) {
	if (!data || typeof data !== 'object') return []

	if (Array.isArray(data)) {
		return data
			.map((group) => ({
				date: String((group && (group.date || group.drawDate || group.key)) || '').trim(),
				list: (group && (group.list || group.records || group.items)) || []
			}))
			.filter((group) => group.date && Array.isArray(group.list))
	}

	const source = data.results && typeof data.results === 'object' && !Array.isArray(data.results)
		? data.results
		: data

	return Object.keys(source)
		.filter((date) => Array.isArray(source[date]))
		.map((date) => ({ date, list: source[date] }))
}

export function buildRecentDrawResultGroups(data, options = {}) {
	const dayLimit = Number(options.dayLimit) || 5
	const perDayLimit = Number(options.perDayLimit) || 5

	return normalizeLast5DaysResultGroups(data)
		.sort((a, b) => String(b.date).localeCompare(String(a.date)))
		.slice(0, dayLimit)
		.map((group) => {
			const items = buildRecentDrawResults(group.list, {
				limit: perDayLimit,
				fallbackDate: group.date
			}).sort((a, b) => String(a.time).localeCompare(String(b.time)))

			return {
				key: group.date,
				date: group.date,
				items
			}
		})
		.filter((group) => group.items.length)
}

export function fetchRecentDrawResultGroups(options = {}) {
	return fetchLast5DaysResultsDeduped().then((data) => buildRecentDrawResultGroups(data, options))
}
