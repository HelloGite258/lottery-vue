<template>
	<view v-show="visible" class="chat-mask" @tap="close">
		<view class="chat-sheet" :style="sheetStyle" @tap.stop>
			<view class="chat-grab"></view>
			<view class="chat-head">
				<view class="chat-head-avatar">
					<uni-icons type="headphones" size="18" color="#f6d98a"></uni-icons>
				</view>
				<view class="chat-head-copy">
					<text class="chat-title">{{ $t('customerService.chatTitle') }}</text>
					<view class="chat-status">
						<view class="chat-status-dot"></view>
						<text class="chat-status-text">{{ $t('customerService.chatOnline') }}</text>
					</view>
				</view>
				<view class="chat-close" @tap.stop="close">
					<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.8)"></uni-icons>
				</view>
			</view>

			<scroll-view scroll-y class="chat-log" :scroll-into-view="scrollInto" scroll-with-animation :show-scrollbar="false">
				<view class="chat-log-inner">
					<view class="msg msg-agent">
						<view class="msg-avatar">
							<uni-icons type="headphones" size="16" color="#f6d98a"></uni-icons>
						</view>
						<view class="msg-bubble">
							<text class="msg-text">{{ $t('customerService.chatWelcome') }}</text>
						</view>
					</view>

					<view
						v-for="item in messages"
						:key="item.id"
						:class="['msg', item.from === 'agent' ? 'msg-agent' : 'msg-user']"
					>
						<view v-if="item.from === 'agent'" class="msg-avatar">
							<uni-icons type="headphones" size="16" color="#f6d98a"></uni-icons>
						</view>
						<view class="msg-bubble">
							<text class="msg-text">{{ item.text }}</text>
							<text class="msg-time">{{ item.time }}</text>
						</view>
					</view>
					<view id="chat-bottom" class="chat-bottom"></view>
				</view>
			</scroll-view>

			<view class="chat-composer">
				<input
					class="chat-input"
					type="text"
					confirm-type="send"
					:maxlength="500"
					:value="draft"
					:placeholder="$t('customerService.chatPlaceholder')"
					placeholder-class="chat-input-placeholder"
					@input="onDraft"
					@confirm="send"
				/>
				<view :class="['chat-send', { 'is-ready': canSend }]" @tap.stop="send">
					<text class="chat-send-text">{{ $t('customerService.chatSend') }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { CUSTOMER_CHAT_OPEN, setCustomerChatUnread } from '@/utils/customer-chat.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { showLoginRequiredConfirm } from '@/utils/auth-navigation.js'
	import { wsClient } from '@/utils/ws-client.js'

	const CUSTOMER_SEND = '/app/customer/send'
	const CUSTOMER_QUEUE = '/user/queue/customer'

	const CHAT_CACHE_KEY = 'customer_chat_messages'
	const CHAT_CACHE_LIMIT = 200

	function readCachedMessages() {
		try {
			const cached = uni.getStorageSync(CHAT_CACHE_KEY)
			if (!Array.isArray(cached)) return []
			return cached
				.filter((item) => item && String(item.text || '').trim())
				.slice(-CHAT_CACHE_LIMIT)
				.map((item, index) => ({
					id: String(item.id || `cached-${index}`),
					text: String(item.text),
					time: String(item.time || ''),
					from: item.from === 'agent' ? 'agent' : 'user',
					sent: item.from === 'agent' ? true : item.sent !== false
				}))
		} catch (error) {
			return []
		}
	}

	function writeCachedMessages(messages) {
		try {
			const rows = (messages || []).slice(-CHAT_CACHE_LIMIT).map((item) => ({
				id: item.id,
				text: item.text,
				time: item.time,
				from: item.from === 'agent' ? 'agent' : 'user',
				sent: item.from === 'agent' ? true : !!item.sent
			}))
			uni.setStorageSync(CHAT_CACHE_KEY, rows)
		} catch (error) {}
	}

	export default {
		name: 'CustomerChat',
		data() {
			return {
				visible: false,
				draft: '',
				messages: readCachedMessages(),
				scrollInto: '',
				keyboardInset: 0
			}
		},
		computed: {
			canSend() {
				return this.draft.trim().length > 0
			},
			sheetStyle() {
				const inset = this.keyboardInset
				if (!inset) return {}
				return {
					marginBottom: `${inset}px`,
					height: `calc(var(--real-vh, 100lvh) - ${inset + 24}px)`
				}
			}
		},
		mounted() {
			this.offOpen = this.bindOpen()
			this.offCustomer = wsClient.subscribe(CUSTOMER_QUEUE, (msg) => this.onCustomerMessage(msg))
			this.offWsStatus = wsClient.onStatus(() => this.flushPending())
			this.onViewport = () => this.syncKeyboardInset()
			window.visualViewport?.addEventListener('resize', this.onViewport)
			window.visualViewport?.addEventListener('scroll', this.onViewport)
		},
		beforeDestroy() {
			this.teardown()
		},
		beforeUnmount() {
			this.teardown()
		},
		methods: {
			bindOpen() {
				if (typeof uni === 'undefined' || !uni.$on) return null
				const open = () => this.open()
				uni.$on(CUSTOMER_CHAT_OPEN, open)
				return () => uni.$off(CUSTOMER_CHAT_OPEN, open)
			},
			syncKeyboardInset() {
				const vv = window.visualViewport
				if (!vv) {
					this.keyboardInset = 0
					return
				}
				const covered = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop))
				this.keyboardInset = covered > 80 ? Math.round(covered) : 0
				if (this.visible && this.keyboardInset) this.scrollToEnd()
			},
			open() {
				this.syncKeyboardInset()
				this.visible = true
				setCustomerChatUnread(false)
				wsClient.ensure()
				this.flushPending()
				this.scrollToEnd()
			},
			close() {
				this.visible = false
				this.keyboardInset = 0
			},
			onDraft(event) {
				if (event && event.detail && event.detail.value != null) {
					this.draft = String(event.detail.value)
					return
				}
				const targetValue = event && event.target ? event.target.value : ''
				this.draft = String(targetValue == null ? '' : targetValue)
			},
			send() {
				const text = this.draft.trim().slice(0, 500)
				if (!text) return
				if (!isLoggedIn(getAuthSession())) {
					showLoginRequiredConfirm({ mode: 'login' })
					return
				}
				const item = {
					id: `user-${Date.now()}-${this.messages.length}`,
					text,
					time: this.formatClock(Date.now()),
					from: 'user',
					sent: false
				}
				this.messages.push(item)
				this.draft = ''
				this.flushOne(item)
				writeCachedMessages(this.messages)
				this.scrollToEnd()
			},
			flushPending() {
				if (!isLoggedIn(getAuthSession())) return
				this.messages.forEach((item) => this.flushOne(item))
				writeCachedMessages(this.messages)
			},
			flushOne(item) {
				if (!item || item.from === 'agent' || item.sent || item.sending) return
				if (!isLoggedIn(getAuthSession())) return
				item.sending = true
				const ok = wsClient.send(CUSTOMER_SEND, { content: item.text })
				item.sending = false
				if (ok) item.sent = true
			},
			onCustomerMessage(msg) {
				if (msg && msg.type && msg.type !== 'CUSTOMER') return
				const data = msg && msg.data
				const text = (typeof data === 'string'
					? data
					: String((data && (data.content || data.text)) || '')
				).trim().slice(0, 500)
				if (!text) return
				const rawTime = data && typeof data === 'object' && data.time != null ? data.time : msg && msg.timestamp
				const timeMs = Number(rawTime)
				const stamp = Number.isFinite(timeMs) && timeMs > 0 ? timeMs : Date.now()
				const id = `agent-${stamp}-${text}`
				if (this.messages.some((item) => item.id === id)) return
				this.messages.push({
					id,
					text,
					time: this.formatClock(stamp),
					from: 'agent',
					sent: true
				})
				if (this.messages.length > CHAT_CACHE_LIMIT) {
					this.messages.splice(0, this.messages.length - CHAT_CACHE_LIMIT)
				}
				writeCachedMessages(this.messages)
				if (this.visible) this.scrollToEnd()
				else setCustomerChatUnread(true)
			},
			formatClock(value) {
				const date = new Date(Number(value) || Date.now())
				const hours = String(date.getHours()).padStart(2, '0')
				const minutes = String(date.getMinutes()).padStart(2, '0')
				return `${hours}:${minutes}`
			},
			scrollToEnd() {
				this.scrollInto = ''
				this.$nextTick(() => {
					this.scrollInto = 'chat-bottom'
				})
			},
			teardown() {
				if (this.offOpen) {
					this.offOpen()
					this.offOpen = null
				}
				if (this.offCustomer) {
					this.offCustomer()
					this.offCustomer = null
				}
				if (this.offWsStatus) {
					this.offWsStatus()
					this.offWsStatus = null
				}
				window.visualViewport?.removeEventListener('resize', this.onViewport)
				window.visualViewport?.removeEventListener('scroll', this.onViewport)
			}
		}
	}
</script>

<style scoped>
	.chat-mask {
		position: fixed;
		inset: 0;
		z-index: 240;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		background: rgba(0, 0, 0, 0.62);
		animation: chatMaskIn 200ms ease both;
	}

	.chat-sheet {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 78%;
		max-height: calc(var(--real-vh, 100lvh) - 80px);
		box-sizing: border-box;
		padding-bottom: env(safe-area-inset-bottom);
		border-radius: 28rpx 28rpx 0 0;
		background: #141414;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-bottom: 0;
		overflow: hidden;
		animation: chatSheetUp 240ms cubic-bezier(0.22, 0.72, 0.22, 1) both;
	}

	.chat-grab {
		width: 72rpx;
		height: 8rpx;
		margin: 16rpx auto 0;
		border-radius: 999rpx;
		background: rgba(246, 217, 138, 0.72);
		flex-shrink: 0;
	}

	.chat-head {
		display: flex;
		align-items: center;
		gap: 16rpx;
		flex-shrink: 0;
		height: 108rpx;
		padding: 0 8rpx 0 28rpx;
		border-bottom: 1rpx solid rgba(212, 175, 55, 0.22);
	}

	.chat-head-avatar,
	.msg-avatar {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		border-radius: 50%;
		background: rgba(212, 175, 55, 0.14);
		border: 1rpx solid rgba(212, 175, 55, 0.5);
	}

	.chat-head-avatar {
		width: 68rpx;
		height: 68rpx;
	}

	.chat-head-copy {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.chat-title {
		color: #f6d98a;
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.chat-status {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.chat-status-dot {
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
		background: #3dd68c;
	}

	.chat-status-text {
		color: rgba(235, 243, 251, 0.72);
		font-size: 22rpx;
		font-weight: 700;
	}

	.chat-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
	}

	.chat-log {
		flex: 1;
		min-height: 0;
		height: 0;
	}

	.chat-log-inner {
		padding: 28rpx 24rpx 12rpx;
	}

	.msg {
		display: flex;
		align-items: flex-end;
		gap: 14rpx;
		margin-bottom: 24rpx;
	}

	.msg-user {
		justify-content: flex-end;
	}

	.msg-avatar {
		width: 56rpx;
		height: 56rpx;
	}

	.msg-bubble {
		max-width: 74%;
		padding: 18rpx 22rpx;
		border-radius: 8rpx 22rpx 22rpx 22rpx;
		background: rgba(255, 255, 255, 0.06);
	}

	.msg-user .msg-bubble {
		border-radius: 22rpx 8rpx 22rpx 22rpx;
		background: #f6d98a;
	}

	.msg-text {
		display: block;
		color: #ebf3fb;
		font-size: 28rpx;
		font-weight: 600;
		line-height: 1.45;
		word-break: break-word;
	}

	.msg-user .msg-text {
		color: #1a1408;
		font-weight: 700;
	}

	.msg-time {
		display: block;
		margin-top: 8rpx;
		color: rgba(26, 20, 8, 0.55);
		font-size: 20rpx;
		font-weight: 700;
		text-align: right;
	}

	.msg-agent .msg-time {
		color: rgba(235, 243, 251, 0.45);
		text-align: left;
	}

	.chat-bottom {
		height: 2rpx;
	}

	.chat-composer {
		display: flex;
		align-items: center;
		gap: 16rpx;
		flex-shrink: 0;
		padding: 16rpx 20rpx 20rpx;
		border-top: 1rpx solid rgba(212, 175, 55, 0.18);
		background: #101010;
	}

	.chat-input {
		flex: 1;
		min-width: 0;
		height: 76rpx;
		margin: 0;
		padding: 0 24rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 999rpx;
		outline: none;
		background: rgba(255, 255, 255, 0.04);
		box-shadow: none;
		color: #ebf3fb;
		font-size: 28rpx;
		font-weight: 600;
		line-height: 76rpx;
		-webkit-appearance: none;
		appearance: none;
	}

	.chat-input-placeholder,
	.chat-input::placeholder {
		color: rgba(235, 243, 251, 0.38);
		opacity: 1;
	}

	.chat-send {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		height: 76rpx;
		padding: 0 28rpx;
		border-radius: 999rpx;
		background: rgba(246, 217, 138, 0.28);
	}

	.chat-send.is-ready {
		background: #f6d98a;
	}

	.chat-send-text {
		color: rgba(26, 20, 8, 0.45);
		font-size: 26rpx;
		font-weight: 900;
	}

	.chat-send.is-ready .chat-send-text {
		color: #1a1408;
	}

	@keyframes chatMaskIn {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	@keyframes chatSheetUp {
		from { transform: translate3d(0, 100%, 0); }
		to { transform: translate3d(0, 0, 0); }
	}
</style>
