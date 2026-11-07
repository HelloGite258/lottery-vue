// 页面标题右侧「实时客服」入口的公共逻辑（提供 tawkReady / supportUnreadCount / openLiveChat）
//
// 用法：mixins: [tawkEntry]，模板里照抄一段
//   <view v-if="tawkReady" class="support-btn" @tap="openLiveChat">
//     <uni-icons type="headphones" ... />
//     <view v-if="supportUnreadCount > 0" class="support-badge">...</view>
//   </view>
//
// 说明：
// - tawk_config 随 gameBaseSet 异步到达，所以用订阅而不是一次性取值，入口会自己出现；
// - 不做登录校验：Tawk 支持匿名访客，未登录也能直接对话，玩家身份由 utils/tawk.js 的
//   syncTawkVisitor 在登录后补发（未登录时它自己会跳过，不会抛错）；
// - 点入口从底部弹出站内聊天框，不再跳转整页，也不再弹出 Tawk 自带浮层。
import { subscribeGameBaseSet } from '@/store/app-store.js'
import { isTawkAvailable, getTawkUnreadCount, onTawkUnreadChange, openCustomerChat } from '@/utils/tawk.js'

export default {
	data() {
		return {
			tawkReady: false,
			supportUnreadCount: 0
		}
	},
	mounted() {
		this.unsubscribeTawkBaseSet = subscribeGameBaseSet(() => {
			this.tawkReady = isTawkAvailable()
		})
		this.supportUnreadCount = getTawkUnreadCount()
		this.offTawkUnread = onTawkUnreadChange((count) => {
			this.supportUnreadCount = Number(count) || 0
		})
	},
	beforeDestroy() {
		this.teardownTawkEntry()
	},
	beforeUnmount() {
		this.teardownTawkEntry()
	},
	methods: {
		teardownTawkEntry() {
			if (this.unsubscribeTawkBaseSet) {
				this.unsubscribeTawkBaseSet()
				this.unsubscribeTawkBaseSet = null
			}
			if (this.offTawkUnread) {
				this.offTawkUnread()
				this.offTawkUnread = null
			}
		},
		openLiveChat() {
			openCustomerChat()
		}
	}
}
