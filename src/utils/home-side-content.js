export function buildHowToPlaySteps($t) {
	return [
		{
			key: 'mode',
			step: '1',
			title: $t('home.howToPlaySteps.mode.title'),
			desc: $t('home.howToPlaySteps.mode.desc')
		},
		{
			key: 'numbers',
			step: '2',
			title: $t('home.howToPlaySteps.numbers.title'),
			desc: $t('home.howToPlaySteps.numbers.desc')
		},
		{
			key: 'bet',
			step: '3',
			title: $t('home.howToPlaySteps.bet.title'),
			desc: $t('home.howToPlaySteps.bet.desc')
		},
		{
			key: 'win',
			step: '4',
			title: $t('home.howToPlaySteps.win.title'),
			desc: $t('home.howToPlaySteps.win.desc')
		}
	]
}

export function buildFaqItems($t, siteName) {
	const params = { siteName }
	return [
		{
			key: 'who',
			question: $t('home.faq.who.question', params),
			answer: $t('home.faq.who.answer', params)
		},
		{
			key: 'safe',
			question: $t('home.faq.safe.question', params),
			answer: $t('home.faq.safe.answer', params)
		},
		{
			key: 'fee',
			question: $t('home.faq.fee.question', params),
			answer: $t('home.faq.fee.answer', params)
		}
	]
}
