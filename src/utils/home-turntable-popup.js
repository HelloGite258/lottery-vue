const HOME_TURNTABLE_DISMISSED_KEY = 'homeTurntablePopupDismissed'

export function markHomeTurntableDismissed(reason = 'close') {
	try {
		uni.setStorageSync(HOME_TURNTABLE_DISMISSED_KEY, {
			reason,
			dismissedAt: Date.now()
		})
	} catch (error) {}
}

export function clearHomeTurntableDismissed() {
	try {
		uni.removeStorageSync(HOME_TURNTABLE_DISMISSED_KEY)
	} catch (error) {}
}
