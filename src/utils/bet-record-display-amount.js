export function getBetRecordDisplayAmount(item = {}) {
	const winAmount = Number(item.totalWinAmount || 0)
	if (winAmount > 0) return winAmount
	const betAmount = Number(item.totalAmount || 0)
	return betAmount > 0 ? -betAmount : 0
}
