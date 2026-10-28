// 用户信息刷新是否可以写回会话。
// 只接受仍在进行的最新一次请求，且当前 Token 必须仍是发出请求时的那个。
export function shouldApplyUserRefresh({ requestSeq, requestToken, currentToken, latestSeq }) {
	if (!requestSeq || requestSeq !== latestSeq) return false
	if (!requestToken || !currentToken) return false
	return requestToken === currentToken
}
