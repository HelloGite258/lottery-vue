const FIRST_DEPOSIT_POPUP_PENDING_KEY = 'first_deposit_popup_after_auth'
const FIRST_DEPOSIT_POPUP_DISMISSED_KEY = 'first_deposit_popup_dismissed'

export function markFirstDepositPopupAfterAuth() {
	uni.setStorageSync(FIRST_DEPOSIT_POPUP_PENDING_KEY, '1')
}

export function hasPendingFirstDepositPopup() {
	return uni.getStorageSync(FIRST_DEPOSIT_POPUP_PENDING_KEY) === '1'
}

export function clearPendingFirstDepositPopup() {
	uni.removeStorageSync(FIRST_DEPOSIT_POPUP_PENDING_KEY)
}

export function markFirstDepositPopupDismissed() {
	try {
		uni.setStorageSync(FIRST_DEPOSIT_POPUP_DISMISSED_KEY, '1')
	} catch (e) {}
}

export function hasDismissedFirstDepositPopup() {
	try {
		return uni.getStorageSync(FIRST_DEPOSIT_POPUP_DISMISSED_KEY) === '1'
	} catch (e) {
		return false
	}
}
