const FIRST_DEPOSIT_POPUP_PENDING_KEY = 'first_deposit_popup_after_auth'

export function markFirstDepositPopupAfterAuth() {
	uni.setStorageSync(FIRST_DEPOSIT_POPUP_PENDING_KEY, '1')
}

export function hasPendingFirstDepositPopup() {
	return uni.getStorageSync(FIRST_DEPOSIT_POPUP_PENDING_KEY) === '1'
}

export function clearPendingFirstDepositPopup() {
	uni.removeStorageSync(FIRST_DEPOSIT_POPUP_PENDING_KEY)
}
