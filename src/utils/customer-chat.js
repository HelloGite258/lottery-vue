export const CUSTOMER_CHAT_OPEN = 'customer-chat:open'
export const CUSTOMER_CHAT_UNREAD = 'customer-chat:unread'

const UNREAD_KEY = 'customer_chat_unread'

export function openCustomerChat() {
	if (typeof uni === 'undefined' || !uni.$emit) return
	uni.$emit(CUSTOMER_CHAT_OPEN)
}

export function hasCustomerChatUnread() {
	try {
		return Number(uni.getStorageSync(UNREAD_KEY)) === 1
	} catch (error) {
		return false
	}
}

export function setCustomerChatUnread(unread) {
	const next = !!unread
	try {
		uni.setStorageSync(UNREAD_KEY, next ? 1 : 0)
	} catch (error) {}
	if (typeof uni !== 'undefined' && uni.$emit) uni.$emit(CUSTOMER_CHAT_UNREAD, next)
}

export function bindCustomerChatUnread(handler) {
	const sync = (value) => handler(typeof value === 'boolean' ? value : hasCustomerChatUnread())
	sync()
	if (typeof uni === 'undefined' || !uni.$on) return () => {}
	uni.$on(CUSTOMER_CHAT_UNREAD, sync)
	return () => uni.$off(CUSTOMER_CHAT_UNREAD, sync)
}
