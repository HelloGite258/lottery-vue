export const TAKE_CARD_BANK_MAP = {
	'002': 'Citibanamex',
	'012': 'BBVA México',
	'014': 'Santander',
	'021': 'HSBC México',
	'030': 'Banco del Bajío',
	'036': 'Inbursa',
	'044': 'Scotiabank',
	'058': 'Banregio',
	'062': 'Afirme',
	'072': 'Banorte',
	'127': 'Azteca',
	'137': 'Bancoppel',
	'646': 'STP'
}

export const MAX_TAKE_CARD_COUNT = 3

export function normalizeClabe(value) {
	return String(value || '').replace(/\D/g, '').slice(0, 18)
}

export function detectBankName(clabe) {
	return TAKE_CARD_BANK_MAP[normalizeClabe(clabe).slice(0, 3)] || ''
}

export function isValidClabe(value) {
	const clabe = normalizeClabe(value)
	if (!/^\d{18}$/.test(clabe)) return false
	const weights = [3, 7, 1]
	let sum = 0
	for (let i = 0; i < 17; i += 1) {
		sum += (Number(clabe.charAt(i)) * weights[i % 3]) % 10
	}
	const checkDigit = (10 - (sum % 10)) % 10
	return checkDigit === Number(clabe.charAt(17))
}

export function maskClabe(value) {
	const clabe = String(value || '')
	if (clabe.length !== 18) return clabe
	return `${clabe.slice(0, 4)} ${clabe.slice(4, 8)} •••• •••• ${clabe.slice(-2)}`
}

export function maskHolderName(value) {
	const text = String(value || '').trim().toUpperCase()
	if (!text) return '--'
	const parts = text.split(/\s+/)
	return parts.map((part, index) => {
		if (part.length <= 2) return part
		if (index === 0) return `${part.slice(0, 2)}${'•'.repeat(Math.min(4, part.length - 2))}`
		return `${part.slice(0, 1)}${'•'.repeat(Math.min(4, part.length - 1))}`
	}).join(' ')
}

export function mapTakeCard(item) {
	const card = String(item && item.card ? item.card : '')
	const bankCode = card.slice(0, 3)
	const storedType = String(item && item.type ? item.type : '')
	const typeParts = storedType.split('|')
	const hasAccountType = typeParts.length > 1 && (typeParts[0] === 'CLABE' || typeParts[0] === 'DEBIT_CARD')
	return {
		id: item.id,
		bankCode,
		bankName: hasAccountType ? typeParts.slice(1).join(' · ') : (storedType || TAKE_CARD_BANK_MAP[bankCode] || '--'),
		accountType: hasAccountType && typeParts[0] === 'DEBIT_CARD' ? 'Tarjeta de débito' : 'CLABE',
		clabe: card,
		holderName: item.name || '',
		isDefault: item.isDefault === true
	}
}
