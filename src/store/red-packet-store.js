import { reactive } from 'vue'

// 邀请红包弹层状态。本项目没有 pinia，沿用 app-store 的「reactive 对象 + 订阅」写法。
// 对齐 brazil-f-f 的 store.red_packet_show / opened / amount / claiming。
export const redPacketStore = reactive({
	show: false,
	opened: false,
	amount: '',
	claiming: false
})

const listeners = []

function notify() {
	listeners.slice().forEach((listener) => {
		if (typeof listener === 'function') listener(redPacketStore)
	})
}

export function patchRedPacketStore(partial) {
	if (!partial || typeof partial !== 'object') return redPacketStore
	Object.keys(partial).forEach((key) => {
		redPacketStore[key] = partial[key]
	})
	notify()
	return redPacketStore
}

export function subscribeRedPacketStore(listener) {
	if (typeof listener !== 'function') return function noop() {}
	listeners.push(listener)
	listener(redPacketStore)
	return function unsubscribe() {
		const index = listeners.indexOf(listener)
		if (index !== -1) listeners.splice(index, 1)
	}
}
