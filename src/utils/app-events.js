export const APP_EVENTS = {
	AUTH_CHANGED: 'app:auth-changed',
	AUTH_EXPIRED: 'app:auth-expired',
	USER_INFO_UPDATED: 'app:user-info-updated',
	API_ERROR: 'app:api-error',
	// 某期开奖出结果了（由 win-notice-poller 的开奖轮询发现并广播）。
	// 开奖结果通知靠它驱动，比自己再起一条定频轮询精确得多
	DRAW_COMPLETED: 'app:draw-completed'
}

export function emitAppEvent(name, payload) {
	if (typeof uni === 'undefined' || !name) return
	uni.$emit(name, payload)
}

export function onAppEvent(name, listener) {
	if (typeof uni === 'undefined' || !name || typeof listener !== 'function') {
		return function noop() {}
	}
	uni.$on(name, listener)
	return function off() {
		uni.$off(name, listener)
	}
}
