/** 后端通告类型：1 通知公告 | 2 系统消息 | 3 普通邮件 */

export function mapApiTypeToFilter(apiType) {
	const type = String(apiType || '')
	if (type === '2') return 'system'
	if (type === '3') return 'email'
	return 'notice'
}

export function getListTypeByFilter(filterKey) {
	if (filterKey === 'all') return undefined
	if (filterKey === 'system') return 2
	if (filterKey === 'notice') return 1
	if (filterKey === 'email') return 3
	return undefined
}

export function parseNoticeRead(value) {
	if (value === true || value === 1 || value === '1' || value === 'true') return true
	if (value === false || value === 0 || value === '0' || value === 'false') return false
	return !!value
}

export function belongsToFilter(apiType, filterKey) {
	return mapApiTypeToFilter(apiType) === filterKey
}

export function mapPlayerNotice(raw) {
	return {
		id: String(raw.id || ''),
		type: mapApiTypeToFilter(raw.type),
		apiType: String(raw.type || ''),
		title: String(raw.title || ''),
		body: String(raw.summary || ''),
		time: raw.time || '',
		read: parseNoticeRead(raw.read)
	}
}
