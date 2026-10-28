export const MEXICO_TIMEZONE = 'America/Mexico_City'

/** 赛程日切换：墨西哥时间 21:00 后才开放下一日历日 */
export const SCHEDULE_DAY_ROLLOVER_HOUR = 21

export function getMexicoDateTimeParts(date = new Date()) {
	const dateFormatter = new Intl.DateTimeFormat('en-US', {
		timeZone: MEXICO_TIMEZONE,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	})
	const hourFormatter = new Intl.DateTimeFormat('en-US', {
		timeZone: MEXICO_TIMEZONE,
		hour: 'numeric',
		hourCycle: 'h23'
	})
	const dateParts = dateFormatter.formatToParts(date)
	const get = (parts, type) => parts.find((part) => part.type === type)?.value || '0'
	const hour = Number(hourFormatter.format(date))
	return {
		year: Number(get(dateParts, 'year')),
		month: Number(get(dateParts, 'month')),
		day: Number(get(dateParts, 'day')),
		hour: Number.isFinite(hour) ? hour : 0,
		minute: 0,
		second: 0
	}
}

export function formatMexicoDate(date = new Date()) {
	const parts = getMexicoDateTimeParts(date)
	return formatCalendarYmd(parts.year, parts.month, parts.day)
}

function formatCalendarYmd(year, month, day) {
	return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function addCalendarDays(dateText, delta) {
	const [year, month, day] = String(dateText || '').split('-').map(Number)
	const shifted = new Date(Date.UTC(year, month - 1, day + delta))
	return formatCalendarYmd(
		shifted.getUTCFullYear(),
		shifted.getUTCMonth() + 1,
		shifted.getUTCDate()
	)
}

export function diffCalendarDays(fromDateText, toDateText) {
	const toUtcDay = (dateText) => {
		const [year, month, day] = String(dateText || '').split('-').map(Number)
		return Date.UTC(year, month - 1, day)
	}
	return Math.round((toUtcDay(toDateText) - toUtcDay(fromDateText)) / 86400000)
}

export function getCalendarWeekday(dateText) {
	const [year, month, day] = String(dateText || '').split('-').map(Number)
	return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

/**
 * PC 结果页赛程最大可选日：
 * - 以墨西哥日历日为准
 * - 当日 21:00 前仅可选到当日；21:00 后才开放下一日历日
 */
export function getMexicoScheduleMaxDate(now = new Date()) {
	const parts = getMexicoDateTimeParts(now)
	const mexicoDate = formatCalendarYmd(parts.year, parts.month, parts.day)
	if (parts.hour >= SCHEDULE_DAY_ROLLOVER_HOUR) {
		return addCalendarDays(mexicoDate, 1)
	}
	return mexicoDate
}

export function splitCalendarYmd(dateText) {
	const [year, month, day] = String(dateText || '').split('-').map(Number)
	return { year, month, day }
}
