export function formatResultDate(date) {
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

export function parseResultDate(dateText) {
	return new Date(`${dateText}T00:00:00`)
}

export function mapDrawStatus(status) {
	if (status === 1) return 'selling'
	if (status === 2) return 'closed'
	if (status === 3) return 'drawing'
	if (status === 4) return 'opened'
	if (status === 5) return 'cancelled'
	return 'pending'
}

export function parseResultNumbers(value) {
	if (Array.isArray(value)) return value.map((item) => `${item}`)
	const text = String(value || '').trim()
	if (!text) return []
	const parts = text.split(/[\s,，、/-]+/).filter(Boolean)
	if (parts.length > 1) return parts
	return text.split('')
}

export function formatDrawTime(value) {
	const text = String(value || '').trim()
	if (!text) return ''
	const normalized = text.replace('T', ' ')
	const time = normalized.includes(' ') ? normalized.split(' ')[1] : normalized
	const parts = time.split(':')
	return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : time
}

export function mapDrawScheduleResults(list, fallbackDate = '') {
	if (!Array.isArray(list)) return []

	return list.map((item, index) => {
		const numbers = parseResultNumbers(item.resultNumbers)
		const drawStatus = Number(item.drawStatus)
		const drawDate = item.drawDate || fallbackDate || ''
		const drawDatetime = item.drawDatetime || ''
		return {
			id: `${item.periodNo || drawDatetime || item.drawTime || `${drawDate}-${index}`}`,
			name: item.produkName || '',
			time: formatDrawTime(item.drawTime || item.drawDatetime),
			status: mapDrawStatus(drawStatus),
			drawStatus,
			issue: item.periodNo || '',
			drawDate,
			drawDatetime,
			resultNumbers: numbers,
			resultMp: Boolean(item.resultMp),
			plays: [
				{
					name: '开奖结果',
					desc: item.periodNo ? `#${item.periodNo}` : '',
					numbers: numbers.length ? numbers : ['-', '-', '-', '-', '-'],
					mpResult: Boolean(item.resultMp),
					winners: 0,
					prize: 0
				}
			]
		}
	})
}

export function getDrawSortValue(draw) {
	if (draw.drawDatetime) {
		const ts = new Date(draw.drawDatetime).getTime()
		if (!Number.isNaN(ts)) return ts
	}
	const [hour, minute] = String(draw.time || '00:00').split(':').map((item) => Number(item) || 0)
	const base = draw.drawDate ? parseResultDate(draw.drawDate).getTime() : 0
	return base + hour * 60000 + minute * 1000
}

export function sortDrawsDesc(draws) {
	return [...draws].sort((a, b) => getDrawSortValue(b) - getDrawSortValue(a))
}

export function dedupeDraws(draws) {
	const map = new Map()
	draws.forEach((draw) => {
		const key = draw.issue || draw.id
		if (!map.has(key)) {
			map.set(key, draw)
			return
		}
		const existing = map.get(key)
		if (getDrawSortValue(draw) > getDrawSortValue(existing)) {
			map.set(key, draw)
		}
	})
	return sortDrawsDesc(Array.from(map.values()))
}

export function getOpenedDraws(draws) {
	return sortDrawsDesc(
		draws.filter((draw) => draw.status === 'opened' && draw.resultNumbers.length >= 5)
	)
}

export function buildDateRange(days, endDate = new Date()) {
	const dates = []
	for (let index = 0; index < days; index += 1) {
		const date = new Date(endDate)
		date.setDate(endDate.getDate() - index)
		dates.push(formatResultDate(date))
	}
	return dates
}

export function buildAnalytics(draws, options = {}) {
	const sampleSize = options.sampleSize || 30
	const trendLimit = options.trendLimit || 12
	const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
	const opened = getOpenedDraws(draws).slice(0, sampleSize)

	const digitCounts = Object.fromEntries(digits.map((num) => [num, 0]))
	const positionCounts = Array.from({ length: 5 }, () => Object.fromEntries(digits.map((num) => [num, 0])))
	let mpHits = 0
	let oddCount = 0
	let evenCount = 0
	const sumBuckets = {
		low: 0,
		mid: 0,
		high: 0
	}

	opened.forEach((draw) => {
		if (draw.resultMp) mpHits += 1
		draw.resultNumbers.slice(0, 5).forEach((num, index) => {
			if (digitCounts[num] === undefined) return
			digitCounts[num] += 1
			positionCounts[index][num] += 1
			const value = Number(num)
			if (value % 2 === 0) evenCount += 1
			else oddCount += 1
		})
		const sum = draw.resultNumbers.slice(0, 5).reduce((total, num) => total + (Number(num) || 0), 0)
		if (sum <= 15) sumBuckets.low += 1
		else if (sum <= 25) sumBuckets.mid += 1
		else sumBuckets.high += 1
	})

	const maxDigitCount = Math.max(...Object.values(digitCounts), 1)
	const numberStats = digits
		.map((num) => ({
			num,
			count: digitCounts[num],
			rate: Math.round((digitCounts[num] / maxDigitCount) * 100)
		}))
		.sort((a, b) => b.count - a.count)

	const trendRows = opened.slice(0, trendLimit).map((draw) => ({
		issue: String(draw.issue || '').slice(-5) || draw.issue,
		fullIssue: draw.issue,
		name: draw.name,
		time: draw.time,
		date: draw.drawDate,
		numbers: draw.resultNumbers.slice(0, 5),
		mp: draw.resultMp
	}))

	const missingRows = digits.map((num) => {
		let missing = 0
		for (let index = 0; index < opened.length; index += 1) {
			if (opened[index].resultNumbers.includes(num)) break
			missing += 1
		}

		let maxMissing = 0
		let streak = 0
		opened.forEach((draw) => {
			if (draw.resultNumbers.includes(num)) {
				maxMissing = Math.max(maxMissing, streak)
				streak = 0
			} else {
				streak += 1
			}
		})
		maxMissing = Math.max(maxMissing, streak)

		return {
			num,
			missing,
			max: maxMissing,
			rate: opened.length ? Math.round((missing / opened.length) * 100) : 0
		}
	}).sort((a, b) => b.missing - a.missing)

	const positionHeatmap = positionCounts.map((column, index) => ({
		position: index + 1,
		label: `P${index + 1}`,
		cells: digits.map((num) => {
			const count = column[num]
			const max = Math.max(...Object.values(column), 1)
			return {
				num,
				count,
				intensity: Math.round((count / max) * 100)
			}
		})
	}))

	const parityTotal = oddCount + evenCount || 1

	return {
		sampleCount: opened.length,
		mpHitRate: opened.length ? Math.round((mpHits / opened.length) * 100) : 0,
		mpHits,
		numberStats,
		trendRows,
		missingRows,
		hotNumbers: numberStats.slice(0, 5),
		coldNumbers: [...numberStats].reverse().slice(0, 5),
		positionHeatmap,
		parity: {
			odd: oddCount,
			even: evenCount,
			oddRate: Math.round((oddCount / parityTotal) * 100),
			evenRate: Math.round((evenCount / parityTotal) * 100)
		},
		sumBuckets
	}
}
