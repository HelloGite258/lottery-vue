const JACKPOT_MOCK_AMOUNT_CENTS = 52619876245

export function fetchMockJackpotPool() {
	return {
		amountCents: JACKPOT_MOCK_AMOUNT_CENTS
	}
}

export function getNextJackpotDelay() {
	return 1200 + Math.floor(Math.random() * 2800)
}

export function createNextJackpotAmount(currentAmountCents) {
	const shouldDecrease = Math.random() < 0.1
	const deltaCents = shouldDecrease
		? 1000 + Math.floor(Math.random() * 18000)
		: 1000 + Math.floor(Math.random() * 68000)

	return {
		amountCents: Math.max(0, currentAmountCents + (shouldDecrease ? -deltaCents : deltaCents)),
		trend: shouldDecrease ? 'down' : 'up'
	}
}

export function formatJackpotAmount(amountCents) {
	const amount = Math.floor(Number(amountCents || 0) / 100)
	return `R$ ${amount.toLocaleString('en-US', {
		maximumFractionDigits: 0
	})}`
}
