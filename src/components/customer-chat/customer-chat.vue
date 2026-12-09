<template>
	<view v-show="visible" class="chat-mask" @tap="close">
		<view class="chat-sheet" :style="sheetStyle" @tap.stop>
			<view class="chat-head">
				<view class="chat-grab"></view>
				<view class="chat-head-row">
					<view class="chat-agent">
						<view class="chat-head-avatar">
							<svg class="chat-headset" viewBox="0 0 24 24" aria-hidden="true">
								<path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
								<path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
							</svg>
						</view>
						<view class="chat-head-copy">
							<view class="chat-title-row">
								<text class="chat-title">{{ $t('customerService.chatTitle') }}</text>
								<text class="chat-vip">{{ $t('customerService.chatVip') }}</text>
							</view>
							<view class="chat-status">
								<view class="chat-status-dot"></view>
								<text class="chat-status-text">{{ $t('customerService.chatOnline') }}</text>
							</view>
						</view>
					</view>
					<view class="chat-close" @tap.stop="close">
						<svg class="chat-close-svg" viewBox="0 0 24 24" aria-hidden="true">
							<line x1="18" y1="6" x2="6" y2="18"></line>
							<line x1="6" y1="6" x2="18" y2="18"></line>
						</svg>
					</view>
				</view>
			</view>

			<scroll-view scroll-y class="chat-log" :scroll-into-view="scrollInto" scroll-with-animation :show-scrollbar="false">
				<view class="chat-log-inner">
					<text class="chat-time-divider">{{ $t('customerService.chatToday') }}</text>

					<view class="msg msg-agent">
						<view class="msg-avatar">
							<svg class="chat-headset is-mini" viewBox="0 0 24 24" aria-hidden="true">
								<path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
								<path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
							</svg>
						</view>
						<view class="msg-bubble">
							<text class="msg-text">{{ $t('customerService.chatWelcome') }}</text>
						</view>
					</view>

					<view class="chat-faq">
						<view
							v-for="item in quickFaqs"
							:key="item"
							class="chat-faq-chip"
							@tap.stop="sendQuick(item)"
						>
							<text class="chat-faq-text">{{ item }}</text>
						</view>
					</view>

					<view
						v-for="item in messages"
						:key="item.id"
						:class="['msg', item.from === 'agent' ? 'msg-agent' : 'msg-user']"
					>
						<view v-if="item.from === 'agent'" class="msg-avatar">
							<svg class="chat-headset is-mini" viewBox="0 0 24 24" aria-hidden="true">
								<path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
								<path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
							</svg>
						</view>
						<view class="msg-bubble">
							<text class="msg-text">{{ item.text }}</text>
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
			quickFaqs() {
				return [
					this.$t('customerService.chatFaqDeposit'),
					this.$t('customerService.chatFaqWithdraw'),
					this.$t('customerService.chatFaqBonus')
				]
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
			sendQuick(text) {
				this.draft = String(text || '')
				this.send()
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
		z-index: 1200;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		background: rgba(0, 0, 0, 0.78);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
		animation: chatMaskIn 250ms ease both;
	}

	.chat-sheet {
		display: flex;
		flex-direction: column;
		width: 100%;
		/* 贴底弹层不限宽，PC 手机框内铺满整屏 */
		max-width: 100%;
		height: 82vh;
		box-sizing: border-box;
		border-radius: 22px 22px 0 0;
		background: linear-gradient(180deg, #161619 0%, #0B0B0D 100%);
		border-top: 1px solid rgba(151, 207, 218, 0.28);
		box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.85);
		overflow: hidden;
		animation: chatSheetUp 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.chat-head {
		flex-shrink: 0;
		padding: 10px 16px 14px;
		background: rgba(20, 20, 23, 0.9);
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
	}

	.chat-grab {
		width: 36px;
		height: 4px;
		margin: 0 auto 12px;
		border-radius: 2px;
		background: linear-gradient(90deg, #5F87A4 0%, #97CFDA 100%);
		opacity: 0.7;
	}

	.chat-head-row,
	.chat-agent,
	.chat-title-row,
	.chat-status {
		display: flex;
		align-items: center;
	}

	.chat-head-row {
		justify-content: space-between;
	}

	.chat-agent {
		gap: 12px;
		min-width: 0;
	}

	.chat-head-avatar,
	.msg-avatar {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: #97CFDA;
	}

	.chat-head-avatar {
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: radial-gradient(120% 120% at 20% 15%, #27292B 0%, #141416 100%);
		border: 1px solid rgba(151, 207, 218, 0.35);
	}

	.chat-headset {
		display: block;
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.chat-headset.is-mini {
		width: 15px;
		height: 15px;
	}

	.chat-head-copy {
		min-width: 0;
	}

	.chat-title-row {
		gap: 6px;
		margin-bottom: 3px;
	}

	.chat-title {
		color: #C6E8EF;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.2;
	}

	.chat-vip {
		padding: 1px 6px;
		border-radius: 5px;
		background: rgba(120, 171, 207, 0.15);
		border: 1px solid rgba(120, 171, 207, 0.35);
		color: #97CFDA;
		font-size: 10px;
		font-weight: 700;
		line-height: 1.4;
	}

	.chat-status {
		gap: 5px;
	}

	.chat-status-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: #34D399;
		box-shadow: 0 0 6px rgba(52, 211, 153, 0.6);
	}

	.chat-status-text {
		color: #82929D;
		font-size: 12px;
		line-height: 1.2;
	}

	.chat-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32px;
		height: 32px;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: #8DAEC5;
	}

	.chat-close-svg {
		display: block;
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	.chat-log {
		flex: 1;
		min-height: 0;
		height: 0;
	}

	.chat-log-inner {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 18px 16px;
	}

	.chat-time-divider {
		display: block;
		text-align: center;
		color: #5A656D;
		font-size: 11px;
		line-height: 1.2;
	}

	.msg {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		max-width: 86%;
	}

	.msg-user {
		align-self: flex-end;
		justify-content: flex-end;
		max-width: 80%;
	}

	.msg-avatar {
		width: 30px;
		height: 30px;
		border-radius: 9px;
		background: #1C1C1D;
		border: 1px solid rgba(120, 171, 207, 0.28);
	}

	.msg-bubble {
		padding: 12px 14px;
		border-radius: 4px 14px 14px 14px;
		background: radial-gradient(130% 130% at 15% 10%, #28282C 0%, #151518 100%);
		border: 1px solid rgba(255, 255, 255, 0.08);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 4px 12px rgba(0, 0, 0, 0.35);
	}

	.msg-user .msg-bubble {
		padding: 11px 14px;
		border-radius: 14px 4px 14px 14px;
		background: linear-gradient(135deg, #97CFDA 0%, #628DAC 100%);
		border: 0;
		box-shadow: 0 4px 12px rgba(98, 141, 172, 0.2);
	}

	.msg-text {
		display: block;
		color: #CFE6EA;
		font-size: 14px;
		font-weight: 400;
		line-height: 1.55;
		word-break: break-word;
	}

	.msg-user .msg-text {
		color: #121213;
		font-weight: 500;
		line-height: 1.5;
	}

	.chat-faq {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding-left: 40px;
	}

	.chat-faq-chip {
		padding: 6px 12px;
		border-radius: 9px;
		background: rgba(120, 171, 207, 0.06);
		border: 1px solid rgba(120, 171, 207, 0.24);
	}

	.chat-faq-text {
		color: #97CFDA;
		font-size: 12px;
		line-height: 1.3;
	}

	.chat-bottom {
		height: 1px;
	}

	.chat-composer {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-shrink: 0;
		padding: 12px 16px calc(14px + env(safe-area-inset-bottom));
		background: rgba(16, 16, 19, 0.95);
		border-top: 1px solid rgba(255, 255, 255, 0.06);
	}

	.chat-input {
		flex: 1;
		min-width: 0;
		height: 40px;
		margin: 0;
		padding: 0 14px;
		border: 1px solid rgba(255, 255, 255, 0.09);
		border-radius: 11px;
		outline: none;
		background: #0D0D0F;
		box-shadow: none;
		color: #C6E8EF;
		font-size: 14px;
		font-weight: 400;
		line-height: 40px;
		-webkit-appearance: none;
		appearance: none;
	}

	.chat-input-placeholder,
	.chat-input::placeholder {
		color: #5A656D;
		opacity: 1;
	}

	.chat-send {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		height: 40px;
		padding: 0 18px;
		border-radius: 11px;
		border: 1px solid rgba(120, 171, 207, 0.25);
		background: rgba(120, 171, 207, 0.12);
	}

	.chat-send.is-ready {
		background: linear-gradient(135deg, #97CFDA 0%, #5F87A4 100%);
		border-color: rgba(198, 244, 254, 0.35);
	}

	.chat-send-text {
		color: #8DAEC5;
		font-size: 13px;
		font-weight: 700;
		line-height: 1;
	}

	.chat-send.is-ready .chat-send-text {
		color: #121213;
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
