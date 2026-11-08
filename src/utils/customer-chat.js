export const CUSTOMER_CHAT_OPEN = 'customer-chat:open'

export function openCustomerChat() {
	if (typeof uni === 'undefined' || !uni.$emit) return
	uni.$emit(CUSTOMER_CHAT_OPEN)
}
