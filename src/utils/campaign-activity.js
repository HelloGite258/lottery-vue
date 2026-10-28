/** gift 列表 id = 后台 activityType */
export const CAMPAIGN_ACTIVITY_ID = {
	SIGN_IN: 5,
	BETTING_WHEEL: 19,
	LOSS_RELIEF: 24
}

export function campaignDetailUrl(item) {
	const id = Number(item && item.id)
	if (id === CAMPAIGN_ACTIVITY_ID.LOSS_RELIEF) {
		return '/activity/loss-relief?id=24'
	}
	if (id === CAMPAIGN_ACTIVITY_ID.SIGN_IN) {
		return '/activity/sign-in?id=5'
	}
	if (id === CAMPAIGN_ACTIVITY_ID.BETTING_WHEEL) {
		return '/activity/betting-wheel?id=19'
	}
	return ''
}
