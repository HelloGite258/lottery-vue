export const APP_EVENTS = {
	AUTH_CHANGED: 'app:auth-changed',
	AUTH_EXPIRED: 'app:auth-expired',
	USER_INFO_UPDATED: 'app:user-info-updated',
	API_ERROR: 'app:api-error',
	// 某期开奖出结果了。原来的中奖/未中奖通知弹窗（win-notice-poller）已随投注产品下线，
	// 事件名保留：余额刷新仍用它做派彩到账后的补查触发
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
