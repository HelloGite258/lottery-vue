<template>
	<view class="chat-page">
		<view class="ct-bg"></view>

		<!-- 页头：用 ct-* 命名空间，避开 theme.css 里 html .page-header 会套的金框（带 !important，scoped 压不过） -->
		<view class="ct-header">
			<button class="ct-icon-btn" aria-label="back" @tap="goBack">
				<uni-icons type="left" size="18" color="#E5B84B"></uni-icons>
			</button>
			<view class="ct-head-copy">
				<text class="ct-title">{{ $t('chat.title') }}</text>
				<view class="ct-status">
					<text class="ct-status-dot"></text>
					<text class="ct-status-text">{{ $t('chat.online', { count: onlineCount }) }}</text>
				</view>
			</view>
			<!-- 右侧同宽占位：标题保持视觉居中（原消息提醒铃铛已移除） -->
			<view class="ct-icon-ph"></view>
		</view>

		<!-- 分段：大厅 / 群组 -->
		<view class="ct-tabs">
			<view :class="['ct-tab', { 'is-on': tab === 'lobby' }]" @tap="switchTab('lobby')">
				<text class="ct-tab-text">{{ $t('chat.tabLobby') }}</text>
				<text v-if="lobbyUnread" class="ct-tab-badge is-unread">{{ formatUnread(lobbyUnread) }}</text>
			</view>
			<view :class="['ct-tab', { 'is-on': tab === 'groups' }]" @tap="switchTab('groups')">
				<text class="ct-tab-text">{{ $t('chat.tabGroups') }}</text>
				<text v-if="groupUnread" class="ct-tab-badge is-unread">{{ formatUnread(groupUnread) }}</text>
				<text v-else-if="joinedCount" class="ct-tab-badge">{{ joinedCount }}</text>
			</view>
		</view>

		<!-- ── 群组列表：没进群时展示 ── -->
		<scroll-view v-if="showGroupsList" scroll-y class="ct-scroll" :show-scrollbar="false">
			<view class="ct-groups">
				<view class="ct-groups-hero">
					<view class="ct-groups-ico">
						<uni-icons type="staff" size="19" color="#241A05"></uni-icons>
					</view>
					<view class="ct-groups-hero-copy">
						<text class="ct-groups-title">{{ $t('chat.groupsTitle') }}</text>
						<text class="ct-groups-desc">{{ $t('chat.groupsDesc') }}</text>
					</view>
				</view>

				<view class="ct-group-search">
					<input
						v-model="searchKeyword"
						class="ct-group-search-input"
						type="tel"
						maxlength="9"
						:placeholder="$t('chat.searchGroupPlaceholder')"
						confirm-type="search"
						@input="onGroupNoInput"
						@confirm="searchGroups"
					/>
					<view class="ct-group-search-btn" @tap="searchGroups">
						<text class="ct-group-search-btn-text">{{ searchLoading ? $t('chat.searching') : $t('chat.searchGroup') }}</text>
					</view>
				</view>
				<text v-if="searchMode" class="ct-search-hint" @tap="clearSearch">{{ $t('chat.cancelSearch') }}</text>
				<text v-if="searchMode && !searchLoading && sortedGroups.length === 0" class="ct-groups-empty">{{ $t('chat.noGroup') }}</text>

				<view
					v-for="group in sortedGroups"
					:key="group.id"
					class="ct-group-card"
					@tap="onGroupCardTap(group)"
				>
					<view class="ct-group-top">
						<view class="ct-ava is-lg" :style="avatarStyle(group.name)">
							<text class="ct-ava-text">{{ initial(group.name) }}</text>
							<view v-if="group.online" class="ct-online-dot"></view>
						</view>
						<view class="ct-group-copy">
							<view class="ct-group-name-row">
								<text class="ct-group-name">{{ group.name }}</text>
								<text v-if="group.joined" class="ct-group-joined">✓</text>
								<text v-if="unreadOf(group.id)" class="ct-group-unread">{{ formatUnread(unreadOf(group.id)) }}</text>
							</view>
							<view class="ct-group-meta">
								<text class="ct-group-host">{{ $t('chat.officialGroup') }}</text>
								<text class="ct-group-sep">·</text>
								<text class="ct-group-members">{{ $t('chat.members', { n: group.members }) }}</text>
								<template v-if="group.no">
									<text class="ct-group-sep">·</text>
									<text class="ct-group-members">#{{ group.no }}</text>
								</template>
							</view>
						</view>
						<view :class="['ct-join', { 'is-joined': group.joined }]" @tap.stop="joinGroup(group)">
							<text class="ct-join-text">{{ group.joined ? $t('chat.enter') : $t('chat.join') }}</text>
						</view>
					</view>
					<text class="ct-group-desc">{{ group.desc }}</text>
				</view>

				<text class="ct-groups-foot">{{ $t('chat.groupsFoot') }}</text>
				<view class="ct-pad"></view>
			</view>
		</scroll-view>

		<!-- ── 消息流：大厅 or 已进入的群 ── -->
		<template v-else>
			<view v-if="activeGroup" class="ct-room-bar">
				<view class="ct-room-back" @tap="backToGroups">
					<uni-icons type="left" size="14" color="#E5B84B"></uni-icons>
					<text class="ct-room-back-text">{{ $t('chat.tabGroups') }}</text>
				</view>
				<text class="ct-room-name">{{ activeGroup.name }}</text>
				<text class="ct-room-meta">{{ activeGroup.no ? '#' + activeGroup.no + ' · ' : '' }}{{ $t('chat.members', { n: activeGroup.members }) }}</text>
			</view>

			<!-- 大厅公告：固定在滚动区外面，不随消息滚走 -->
			<view v-if="tab === 'lobby'" class="ct-notice is-fixed">
				<uni-icons type="info" size="13" color="#E5B84B"></uni-icons>
				<text class="ct-notice-text">{{ $t('chat.notice') }}</text>
			</view>

			<scroll-view
				scroll-y
				class="ct-scroll"
				:scroll-into-view="scrollInto"
				scroll-with-animation
				:show-scrollbar="false"
			>
				<view class="ct-thread">
					<view v-for="msg in activeMessages" :key="msg.id" class="ct-msg-row">
						<view v-if="msg.kind === 'time'" class="ct-time-pill">
							<text class="ct-time-text">{{ msg.text }}</text>
						</view>

						<view v-else-if="msg.kind === 'system'" class="ct-sys">
							<uni-icons type="sound" size="12" color="#E5B84B"></uni-icons>
							<text class="ct-sys-text">{{ msg.text }}</text>
						</view>

						<view v-else :class="['ct-msg', { 'is-self': msg.self }]">
							<view :class="['ct-ava', { 'is-admin': msg.role === 'admin' && !msg.self }]" :style="avatarStyle(msg.self ? myName : msg.name)">
								<text class="ct-ava-text">{{ initial(msg.self ? myName : msg.name) }}</text>
							</view>
							<view class="ct-msg-main">
								<view v-if="!msg.self" class="ct-msg-top">
									<text class="ct-msg-name">{{ msg.name }}</text>
									<text v-if="msg.role === 'admin'" class="ct-role is-admin">{{ $t('chat.adminTag') }}</text>
									<text v-if="msg.vip" class="ct-role is-vip">VIP {{ msg.vip }}</text>
								</view>
								<view v-if="msg.kind === 'redpack'" class="ct-redpack" @tap="grabRedpack(msg)">
									<view class="ct-redpack-main">
										<view class="ct-redpack-ico">
											<view class="ct-redpack-seal">
												<text class="ct-redpack-fu">{{ $t('chat.redpackSeal') }}</text>
											</view>
										</view>
										<text class="ct-redpack-greet">{{ msg.redpack.greeting || $t('chat.redpackDefaultGreet') }}</text>
									</view>
									<text class="ct-redpack-tip">{{ $t('chat.tapToGrab') }}</text>
								</view>
								<view v-else-if="msg.kind === 'redpackGrab'" class="ct-redpack-grab">
									<uni-icons type="gift" size="14" color="#E5B84B"></uni-icons>
									<text class="ct-redpack-grab-text">{{ $t('chat.someoneGrabbed', { name: msg.grab.playerId, amount: msg.grab.amount }) }}</text>
								</view>
								<view v-else-if="msg.kind === 'win'" class="ct-win-msg">
									<text class="ct-win-ico">🎉</text>
									<text class="ct-win-text">{{ $t('chat.winBroadcast', { name: msg.win.user || msg.win.playerId, amount: winAmountText(msg.win.winAmount), game: msg.win.matchesName || msg.win.produkCode, period: msg.win.periodNo }) }}</text>
								</view>
								<view v-else-if="msg.kind === 'bet'" class="ct-bet-card" @tap="openFollow(msg.bet)">
									<view class="ct-bet-head">
										<text class="ct-bet-ico">📋</text>
										<text class="ct-bet-title">{{ $t('chat.betShareTitle') }}</text>
									</view>
									<text class="ct-bet-summary">{{ betSummary(msg.bet) }}</text>
									<view class="ct-bet-foot">
										<text class="ct-bet-period">{{ betMetaText(msg.bet) }}</text>
										<text class="ct-bet-follow">{{ $t('chat.followBet') }} →</text>
									</view>
								</view>
								<view v-else :class="['ct-bubble', { 'is-self': msg.self, 'is-admin': msg.role === 'admin' && !msg.self, 'is-image': msg.kind === 'image' }]">
									<image
										v-if="msg.kind === 'image' && msg.imageUrl"
										class="ct-bubble-img"
										:src="msg.imageUrl"
										mode="widthFix"
										@tap="previewImage(msg.imageUrl)"
									></image>
									<text v-else class="ct-bubble-text">{{ msg.text }}</text>
								</view>
								<text class="ct-msg-time">{{ msg.time }}</text>
							</view>
						</view>
					</view>

					<view v-if="!activeMessages.length" class="ct-empty">
						<view class="ct-empty-ico">
							<uni-icons type="chatbubble" size="22" color="#E5B84B"></uni-icons>
						</view>
						<text class="ct-empty-title">{{ $t('chat.empty') }}</text>
						<text class="ct-empty-desc">{{ $t('chat.emptyDesc') }}</text>
					</view>

					<view id="ct-bottom" class="ct-pad"></view>
				</view>
			</scroll-view>
		</template>

		<!-- ── 输入区 ── -->
		<view v-if="showComposer" class="ct-composer">
			<scroll-view scroll-x class="ct-quick" :show-scrollbar="false">
				<view class="ct-quick-row">
					<view v-for="(item, i) in quickPhrases" :key="i" class="ct-quick-chip" @tap="useQuick(item)">
						<text class="ct-quick-text">{{ item }}</text>
					</view>
				</view>
			</scroll-view>

			<view v-if="emojiOpen" class="ct-emoji">
				<text v-for="(emo, i) in emojis" :key="i" class="ct-emoji-item" @tap="useEmoji(emo)">{{ emo }}</text>
			</view>

			<view class="ct-input-row">
				<view :class="['ct-emoji-btn', { 'is-on': emojiOpen }]" @tap="toggleEmoji">
					<uni-icons type="chatbubble" size="18" :color="emojiOpen ? '#241A05' : '#C8B08A'"></uni-icons>
				</view>
				<view class="ct-emoji-btn" @tap="chooseImage">
					<uni-icons type="image" size="18" color="#C8B08A"></uni-icons>
				</view>
				<view class="ct-emoji-btn" @tap="shareBetOrder">
					<uni-icons type="paperclip" size="18" color="#C8B08A"></uni-icons>
				</view>
				<input
					v-model="draft"
					class="ct-input"
					type="text"
					:placeholder="$t('chat.placeholder')"
					placeholder-class="ct-input-ph"
					confirm-type="send"
					:cursor-spacing="24"
					@confirm="send"
				/>
				<view :class="['ct-send', { 'is-on': canSend }]" @tap="send">
					<uni-icons type="paperplane" size="16" :color="canSend ? '#241A05' : '#9C9282'"></uni-icons>
				</view>
			</view>
			<view class="ct-safe"></view>
		</view>

		<!-- ── 红包打开浮层（仿微信红包） ── -->
		<view v-if="redpackView.open" class="ct-rp-mask" @tap="closeRedpack" @touchmove.stop.prevent>
			<view class="ct-rp-panel" @tap.stop>
				<view class="ct-rp-head">
					<view class="ct-rp-ava" :style="avatarStyle(redpackView.sender)">
						<text class="ct-rp-ava-text">{{ initial(redpackView.sender) }}</text>
					</view>
					<text class="ct-rp-from">{{ $t('chat.redpackFrom', { name: redpackView.sender }) }}</text>
				</view>

				<text class="ct-rp-greet">{{ redpackView.greeting }}</text>

				<view class="ct-rp-state">
					<text v-if="redpackView.loading" class="ct-rp-tip">{{ $t('chat.grabbing') }}</text>
					<template v-else-if="redpackView.state === 'success'">
						<view class="ct-rp-amount-row">
							<text class="ct-rp-cur">{{ currencySymbol }}</text>
							<text class="ct-rp-amount">{{ redpackView.amount }}</text>
						</view>
						<text class="ct-rp-tip is-foot">{{ redpackView.already ? $t('chat.redpackGrabbed') : $t('chat.redpackSaved') }}</text>
					</template>
					<text v-else class="ct-rp-empty">{{ redpackView.message }}</text>
				</view>
			</view>

			<view class="ct-rp-close" @tap.stop="closeRedpack">
				<uni-icons type="closeempty" size="20" color="#F7D9A8"></uni-icons>
			</view>
		</view>

		<!-- ── 跟投弹层：在聊天页内直接确认下注，不再跳转到投注页 ── -->
		<view v-if="followView.open" class="ct-fo-mask" @tap="closeFollow" @touchmove.stop.prevent>
			<view class="ct-fo-panel" @tap.stop>
				<view class="ct-fo-head">
					<text class="ct-fo-title">{{ $t('chat.betFollowTitle') }}</text>
					<view class="ct-fo-x" @tap="closeFollow">
						<uni-icons type="closeempty" size="18" color="#9C9282"></uni-icons>
					</view>
				</view>

				<view class="ct-fo-mode">
					<view class="ct-fo-mode-head">
						<text class="ct-fo-mode-name">{{ followView.playName }}</text>
						<text class="ct-fo-qty">{{ $t('chat.betFollowQty', { n: followView.quantity }) }}</text>
					</view>
					<text v-if="followView.numbersText" class="ct-fo-nums">{{ followView.numbersText }}</text>
				</view>

				<view class="ct-fo-row">
					<text class="ct-fo-label">{{ $t('chat.betFollowPeriod') }}</text>
					<text :class="['ct-fo-value', { 'is-warn': !followView.periodNo }]">
						{{ followView.periodNo ? '#' + followView.periodNo : $t('chat.betFollowNoPeriod') }}
					</text>
				</view>

				<view class="ct-fo-amount-row">
					<view class="ct-fo-amount-head">
						<text class="ct-fo-label">{{ $t('chat.betFollowUnit') }}</text>
					</view>
					<view class="ct-fo-stepper">
						<view class="ct-fo-step" @tap="stepFollowAmount(-1)">−</view>
						<input
							class="ct-fo-input"
							type="tel"
							:value="followView.amountStr"
							@input="onFollowAmountInput"
						/>
						<view class="ct-fo-step" @tap="stepFollowAmount(1)">+</view>
					</view>
				</view>

				<view class="ct-fo-total">
					<text class="ct-fo-label">{{ $t('chat.betFollowTotal') }}</text>
					<text class="ct-fo-total-val">{{ currencySymbol }}{{ followTotalText }}</text>
				</view>

				<view :class="['ct-fo-submit', { 'is-off': !followView.periodNo || followView.submitting }]" @tap="confirmFollow">
					{{ followView.submitting ? $t('chat.betFollowSubmitting') : $t('chat.betFollowConfirm') }}
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import { navigateBackWithProgress } from '@/utils/route-progress.js'
import { wsClient } from '@/utils/ws-client.js'
import { getAuthSession, isLoggedIn, CURRENCY_SYMBOL } from '@/utils/auth-storage.js'
import { uploadChatImage } from '@/api/chat-upload.js'
import { grabChatRedpack } from '@/api/chat-redpack.js'
import { queryBetList, queryBetDetailList, playerLotteryBet } from '@/api/bet.js'
import { queryOpenDrawSchedule } from '@/api/draw-schedule.js'
import {
	hasDrawScheduleCache,
	getDrawScheduleCache,
	setDrawScheduleCache,
	isDrawScheduleCacheStale
} from '@/store/draw-schedule-cache.js'
import { refreshGlobalUserInfo } from '@/store/global-state.js'
import {
	bindUnread,
	clearUnread as clearUnreadGlobal,
	setActiveChatSession,
	refreshChatGroups,
	markChatReadFromList
} from '@/utils/chat-notification.js'

/**
 * 图片上传错误码 → 语言包 key。
 * 服务端多语站点只回机器码（IMAGE_TOO_LARGE 等），不返回任何自然语言，
 * 弹给玩家的提示必须由这里按当前语言翻译，否则西语/英语站点会冒出中文。
 */
const UPLOAD_ERROR_I18N = {
	IMAGE_TOO_LARGE: 'chat.uploadTooLarge',
	IMAGE_EMPTY: 'chat.uploadEmpty',
	IMAGE_TYPE_UNSUPPORTED: 'chat.uploadInvalidType',
	IMAGE_INVALID: 'chat.uploadInvalidType',
	IMAGE_LOGIN_REQUIRED: 'chat.uploadLoginRequired',
	IMAGE_READ_FAILED: 'chat.uploadFailed',
	IMAGE_PROCESS_FAILED: 'chat.uploadFailed',
	IMAGE_SAVE_FAILED: 'chat.uploadFailed',
	IMAGE_UPLOAD_FAILED: 'chat.uploadFailed'
}

// 头像配色：按名字做哈希取色，保证同一个人每次进页面颜色一致
const AVATAR_GRADIENTS = [
	'linear-gradient(135deg, #F0C868, #C9922C)',
	'linear-gradient(135deg, #6FC3A8, #2C7A62)',
	'linear-gradient(135deg, #7FA8E8, #3C5E9E)',
	'linear-gradient(135deg, #E8907F, #B04C3C)',
	'linear-gradient(135deg, #B48EE0, #6B4A9C)',
	'linear-gradient(135deg, #E2A25C, #A05F26)'
]

// WebSocket 目的地（与 game-websocket WsConstant 一致）
const DEST = {
	CHAT_SEND: '/app/chat/send',
	CHAT_ACTION: '/app/chat/action',
	HALL_TOPIC: '/topic/chat/hall/',
	GROUP_TOPIC: '/topic/chat/group/',
	CHAT_ACK: '/user/queue/chat/ack'
}

export default {
	name: 'ChatPage',
	data() {
		return {
			tab: 'lobby',
			activeGroupId: '',
			// 上次停留的群：切到大厅再切回来时直接恢复，不必重新在列表里点一次
			lastGroupId: '',
			draft: '',
			emojiOpen: false,
			scrollInto: '',
			onlineCount: 0,
			myName: 'Tú',
			emojis: ['🍀', '🔥', '💰', '🎉', '😄', '👏', '🙏', '😱', '👍', '💎', '🚀', '🎰'],
			groups: [],
			joinedGroupMap: {},
			unread: {},
			threads: { lobby: [] },
			searchKeyword: '',
			searchMode: false,
			searchLoading: false,
			pending: {},
			reqSeq: 0,
			offSubs: [],
			groupSubs: {},
			loadedGroups: {},
			onlineTimer: null,
			offUnread: null,
			mySiteId: 0,
			offHall: null,
			// 红包打开浮层（仿微信）：loading → success / empty / expired / error
			redpackView: {
				open: false,
				loading: false,
				state: '',
				amount: '',
				already: false,
				greeting: '',
				sender: '',
				redpackId: null,
				message: ''
			},
			// 跟投弹层：留在聊天页内确认下注，不再跳投注页
			followView: {
				open: false,
				bet: null,
				playName: '',
				numbersText: '',
				quantity: 1,
				periodNo: '',
				amountStr: '',
				submitting: false
			}
		}
	},
	computed: {
		activeGroup() {
			if (!this.activeGroupId) return null
			return this.groups.find((item) => String(item.id) === String(this.activeGroupId)) || null
		},
		showGroupsList() {
			return this.tab === 'groups' && !this.activeGroupId
		},
		// 大厅消息玩家只读（仅管理员可发），输入区只在进入群聊时显示
		showComposer() {
			return !!this.activeGroupId
		},
		threadKey() {
			if (this.tab === 'lobby') return 'lobby'
			return this.activeGroupId ? String(this.activeGroupId) : ''
		},
		activeMessages() {
			if (!this.threadKey) return []
			return this.threads[this.threadKey] || []
		},
		joinedCount() {
			return this.groups.filter((item) => item.joined).length
		},
		lobbyUnread() {
			return Number(this.unread.lobby || 0)
		},
		groupUnread() {
			let n = 0
			Object.keys(this.unread).forEach((k) => {
				if (k !== 'lobby') n += Number(this.unread[k] || 0)
			})
			return n
		},
		sortedGroups() {
			return this.groups.slice().sort((a, b) => Number(b.joined) - Number(a.joined))
		},
		canSend() {
			return !!this.draft.trim()
		},
		quickPhrases() {
			return [this.$t('chat.quick1'), this.$t('chat.quick2'), this.$t('chat.quick3')]
		},
		currencySymbol() {
			return CURRENCY_SYMBOL
		},
		// 跟投合计 = 单注金额 × 注数（注数来自原注单结构，一份 packs 可能含多注）
		followTotalText() {
			const unit = Number(this.followView.amountStr)
			const qty = Number(this.followView.quantity) || 1
			if (!Number.isFinite(unit) || unit <= 0) return '0.00'
			return (unit * qty).toFixed(2)
		}
	},
	mounted() {
		this.myName = this.resolveMyName()
		wsClient.ensure()
		// 未读改为读全局状态（首页红点与聊天页角标同源）
		this.offUnread = bindUnread((map) => { this.unread = map || {} })
		setActiveChatSession(this.threadKey)
		// 进入聊天页默认停在大厅：先清掉大厅未读，否则从首页进来会残留红点，
		// 要点一下群组再点回大厅（触发 switchTab）才消失
		this.clearUnread(this.threadKey)
		this.initWs()
		this.loadMySiteId()
		this.loadMyGroups()
		this.loadOnlineCount()
		this.onlineTimer = setInterval(() => this.loadOnlineCount(), 15000)
	},
	onShow() {
		// 回到聊天页：恢复「正在看当前会话」，同会话消息不再计未读
		if (isLoggedIn(getAuthSession())) {
			setActiveChatSession(this.threadKey)
			this.clearUnread(this.threadKey)
		}
	},
	onHide() {
		// 关键：离开聊天页（回首页/切后台/跳别的页）必须立刻解除标记。
		// 之前只在 beforeUnmount 里清，而页面被缓存不卸载时标记会一直留着，
		// 之后 2 分钟内到达的消息都被当成"玩家正在看"而不计未读，首页角标永远不出现。
		setActiveChatSession('')
	},
	onUnload() {
		setActiveChatSession('')
	},
	beforeUnmount() {
		if (this.onlineTimer) clearInterval(this.onlineTimer)
		if (this.offUnread) this.offUnread()
		if (this.offHall) this.offHall()
		setActiveChatSession('')
		this.offSubs.forEach((fn) => fn && fn())
		Object.keys(this.groupSubs).forEach((k) => this.groupSubs[k] && this.groupSubs[k]())
		Object.keys(this.pending).forEach((k) => clearTimeout(this.pending[k].timer))
	},
	methods: {
		// ── 基础 ──
		resolveMyName() {
			const info = getAuthSession().userInfo || {}
			return info.nickname || info.nickName || info.accountId || info.account || 'Tú'
		},
		myPlayerId() {
			const info = getAuthSession().userInfo || {}
			return String(info.playerId || info.id || '')
		},
		ensureLogin() {
			if (!isLoggedIn(getAuthSession())) {
				uni.showToast({ title: this.$t('chat.loginRequired'), icon: 'none' })
				return false
			}
			return true
		},
		goBack() {
			navigateBackWithProgress({ fallbackUrl: '/home' })
		},

		// ── WebSocket ──
		initWs() {
			this.offSubs.push(wsClient.subscribe(DEST.CHAT_ACK, (msg) => this.onAck(msg)))
		},
		// 大厅按站点隔离：先取本站 siteId，再订阅对应大厅 + 拉历史
		loadMySiteId() {
			this.request('mySiteId', {}, 5000).then((sid) => {
				const n = Number(sid)
				this.mySiteId = !isNaN(n) && n > 0 ? n : 0
				if (this.offHall) this.offHall()
				this.offHall = wsClient.subscribe(DEST.HALL_TOPIC + this.mySiteId, (msg) => this.onChatMessage(msg))
				this.loadHallHistory()
			}).catch(() => {
				// 取不到站点时仍订阅默认大厅 0
				this.mySiteId = 0
				this.offHall = wsClient.subscribe(DEST.HALL_TOPIC + '0', (msg) => this.onChatMessage(msg))
				this.loadHallHistory()
			})
		},
		subscribeGroup(groupId) {
			const key = String(groupId)
			if (this.groupSubs[key]) return
			this.groupSubs[key] = wsClient.subscribe(DEST.GROUP_TOPIC + key, (msg) => this.onChatMessage(msg))
		},
		unsubscribeGroup(groupId) {
			const key = String(groupId)
			if (this.groupSubs[key]) {
				this.groupSubs[key]()
				delete this.groupSubs[key]
			}
		},
		onChatMessage(msg) {
			if (msg && msg.type && msg.type !== 'CHAT_MESSAGE') return
			const d = msg.data || {}
			const chatType = Number(d.chatType || 0)
			const key = chatType === 1 ? 'lobby' : String(d.groupId)
			const mid = d.id || `${Date.now()}-${Math.random()}`
			const thread = this.ensureThread(key)
			if (thread.some((x) => String(x.id) === String(mid))) return
			thread.push(this.toMessage(d, mid))
			this.trimThread(key)
			// 未读由 App 级常驻监听统一累计（首页也要用），此处只负责展示与滚动
			if (key === this.threadKey) this.scrollToBottom()
		},
		unreadOf(groupId) {
			return Number(this.unread[String(groupId)] || 0)
		},
		formatUnread(n) {
			return n > 99 ? '99+' : String(n)
		},
		clearUnread(key) {
			clearUnreadGlobal(key)
		},
		onAck(msg) {
			if (msg && msg.type && msg.type !== 'CHAT_ACK') return
			const d = msg.data || {}
			const rid = d.requestId
			if (!rid || !this.pending[rid]) return
			const p = this.pending[rid]
			clearTimeout(p.timer)
			delete this.pending[rid]
			if (d.success) p.resolve(d.result)
			else p.reject(new Error(d.message || this.$t('chat.requestFailed')))
		},
		request(action, params, timeoutMs) {
			return new Promise((resolve, reject) => {
				if (!wsClient.isConnected()) {
					reject(new Error(this.$t('chat.wsOffline')))
					return
				}
				const rid = `r${++this.reqSeq}-${Date.now()}`
				const timer = setTimeout(() => {
					delete this.pending[rid]
					reject(new Error(this.$t('chat.requestTimeout')))
				}, timeoutMs || 8000)
				this.pending[rid] = { resolve, reject, timer }
				const ok = wsClient.send(DEST.CHAT_ACTION, { action, params: params || {}, requestId: rid })
				if (!ok) {
					clearTimeout(timer)
					delete this.pending[rid]
					reject(new Error(this.$t('chat.wsOffline')))
				}
			})
		},

		// ── 数据加载 ──
		loadOnlineCount() {
			this.request('onlineCount', {}, 5000).then((count) => {
				const n = Number(count)
				if (!isNaN(n) && n >= 0) this.onlineCount = n
			}).catch(() => {})
		},
		loadHallHistory() {
			this.request('hallHistory', { limit: 200 }).then((list) => {
				const thread = this.ensureThread('lobby')
				thread.splice(0, thread.length)
				;(list || []).slice().reverse().forEach((d) => thread.push(this.toMessage(d)))
				this.scrollToBottom()
				// 正在看大厅才算读过：按列表里最大的消息 id 推水位（不依赖排序与字段名）
				if (this.tab === 'lobby' && !this.activeGroupId) {
					markChatReadFromList('lobby', list)
					this.clearUnread('lobby')
				}
			}).catch(() => {})
		},
		loadMyGroups() {
			return this.request('myGroups', {}).then((list) => {
				const joinedMap = {}
				;(list || []).forEach((g) => { joinedMap[String(g.id)] = true })
				this.joinedGroupMap = joinedMap
				this.groups = (list || []).map((g) => this.mapGroup(g, true))
				this.groups.forEach((g) => this.subscribeGroup(g.id))
			}).catch(() => {})
		},
		loadGroupHistory(groupId) {
			const key = String(groupId)
			if (this.loadedGroups[key]) return
			this.request('history', { groupId, limit: 200 }).then((list) => {
				const thread = this.ensureThread(key)
				thread.splice(0, thread.length)
				;(list || []).slice().reverse().forEach((d) => thread.push(this.toMessage(d)))
				this.loadedGroups[key] = true
				this.scrollToBottom()
				// 正在看这个群：按列表里最大的消息 id 推水位
				markChatReadFromList(key, list)
				this.clearUnread(key)
			}).catch(() => {})
		},
		// 群编号只允许数字、最多 9 位：顺手挡掉 e / - / . 这些小键盘能敲出来的字符
		onGroupNoInput(e) {
			const raw = e && e.detail ? e.detail.value : this.searchKeyword
			const clean = String(raw == null ? '' : raw).replace(/\D/g, '').slice(0, 9)
			if (clean !== raw) this.searchKeyword = clean
		},
		searchGroups() {
			const kw = (this.searchKeyword || '').trim()
			if (!kw) {
				this.searchMode = false
				this.loadMyGroups()
				return
			}
			// 只按 9 位群编号搜：群名可能重名，用编号才能唯一定位到某个群
			if (!/^\d{9}$/.test(kw)) {
				uni.showToast({ title: this.$t('chat.groupNoOnly'), icon: 'none' })
				return
			}
			if (this.searchLoading) return
			this.searchLoading = true
			this.request('searchGroups', { keyword: kw, limit: 50 }).then((list) => {
				this.searchLoading = false
				this.groups = (list || []).map((g) => {
					const mapped = this.mapGroup(g, false)
					if (this.joinedGroupMap[String(mapped.id)]) mapped.joined = true
					return mapped
				})
				this.searchMode = true
				if (!this.groups.length) {
					uni.showToast({ title: this.$t('chat.noGroup'), icon: 'none' })
				}
			}).catch((e) => {
				this.searchLoading = false
				uni.showToast({ title: (e && e.message) || this.$t('chat.requestFailed'), icon: 'none' })
			})
		},
		clearSearch() {
			this.searchKeyword = ''
			this.searchMode = false
			this.loadMyGroups()
		},

		// ── 映射 ──
		mapGroup(g, joined) {
			return {
				id: g.id,
				no: g.groupNo || g.group_no || '',
				name: g.groupName || g.name || '',
				members: g.memberNum != null ? g.memberNum : 0,
				desc: g.notice || g.desc || '',
				joined: joined != null ? joined : !!g.joined,
				online: true
			}
		},
		toMessage(d, forceId) {
			const senderId = String(d.senderId || '')
			const myId = this.myPlayerId()
			const isAdmin = Number(d.senderType) === 2
			const isSystem = Number(d.senderType) === 3
			// content 可能是纯文本（历史/文本消息），也可能是富对象 {kind,url,...}
			let content = d.content
			let rich = null
			if (content && typeof content === 'object') {
				rich = content
				content = ''
			} else if (typeof content === 'string') {
				// 兼容服务端把富对象序列化成 JSON 字符串的情况
				try {
					const parsed = JSON.parse(content)
					if (parsed && parsed.kind) {
						rich = parsed
						content = ''
					}
				} catch (e) {}
			}
			const richKind = rich ? String(rich.kind || '') : ''
			const kind = ['image', 'redpack', 'redpackGrab', 'win', 'bet'].indexOf(richKind) >= 0 ? richKind : 'msg'
			return {
				id: forceId || d.id || `${Date.now()}-${Math.random()}`,
				kind,
				self: !!senderId && senderId === myId,
				// 系统播报显示"系统"；管理员显示角色名；玩家显示ID
				name: isSystem ? (d.senderName || this.$t('chat.systemTag')) : (isAdmin ? this.$t('chat.adminTag') : (senderId || d.senderName || '?')),
				role: isSystem ? 'system' : (isAdmin ? 'admin' : 'user'),
				text: typeof content === 'string' ? content : '',
				imageUrl: kind === 'image' ? (rich.url || rich.imageUrl || '') : '',
				redpack: kind === 'redpack' ? rich : null,
				grab: kind === 'redpackGrab' ? rich : null,
				win: kind === 'win' ? rich : null,
				bet: kind === 'bet' ? rich : null,
				rich: rich,
				time: this.timeFrom(d.sendTime || d.time)
			}
		},
		ensureThread(key) {
			if (!this.threads[key]) this.threads[key] = []
			return this.threads[key]
		},
		trimThread(key) {
			const list = this.threads[key] || []
			if (list.length > 200) list.splice(0, list.length - 200)
		},

		// ── 交互 ──
		switchTab(next) {
			if (this.tab === next) {
				if (next === 'groups' && this.activeGroupId) this.backToGroups()
				return
			}
			this.tab = next
			if (next === 'groups') {
				// 之前在某个群里（切换去大厅时只是临时退出）→ 直接回到那个群，
				// 不再把玩家丢回群列表要求重新点一次
				const back = this.groups.find((g) => String(g.id) === String(this.lastGroupId))
				if (back) {
					this.enterGroup(back)
				} else {
					this.activeGroupId = ''
					setActiveChatSession('')
					if (this.groups.length === 0) {
						// 列表还没回来（刚登录/断网重连）：加载完再看要不要恢复上次的群
						this.loadMyGroups().then(() => {
							if (this.tab !== 'groups' || this.activeGroupId) return
							const again = this.groups.find((g) => String(g.id) === String(this.lastGroupId))
							if (again) this.enterGroup(again)
						})
					}
				}
			} else {
				// 从群聊切回大厅：必须清掉 activeGroupId，
				// 否则群标题条和底部输入区会跟着残留在大厅里
				this.activeGroupId = ''
				setActiveChatSession('lobby')
				this.clearUnread('lobby')
				this.loadHallHistory()
			}
			this.emojiOpen = false
			this.scrollToBottom()
		},
		onGroupCardTap(group) {
			if (group.joined) this.enterGroup(group)
		},
		joinGroup(group) {
			if (group.joined || this.joinedGroupMap[String(group.id)]) {
				group.joined = true
				this.enterGroup(group)
				return
			}
			if (!this.ensureLogin()) return
			this.request('joinGroup', { groupId: group.id }).then(() => {
				this.markGroupJoined(group, true)
				uni.showToast({ title: this.$t('chat.joinedToast'), icon: 'none' })
				this.enterGroup(group)
			}).catch((e) => {
				const msg = (e && e.message) || ''
				if (/已在群中|already.*group|joined.*group/i.test(msg)) {
					// 后端/旧版本认为已在群里：直接按已加入处理并进入
					this.markGroupJoined(group, false)
					this.enterGroup(group)
					return
				}
				uni.showToast({ title: msg || this.$t('chat.joinFailed'), icon: 'none' })
			})
		},
		markGroupJoined(group, addMember) {
			group.joined = true
			this.joinedGroupMap[String(group.id)] = true
			if (addMember && !Number(group.members)) group.members = 1
			else if (addMember) group.members += 1
			refreshChatGroups()
			this.subscribeGroup(group.id)
			this.ensureThread(String(group.id)).push({
				id: `sys-${Date.now()}`,
				kind: 'system',
				text: this.$t('chat.joinedSystem', { name: group.name })
			})
		},
		enterGroup(group) {
			this.activeGroupId = group.id
			this.lastGroupId = group.id
			setActiveChatSession(String(group.id))
			this.clearUnread(String(group.id))
			this.emojiOpen = false
			this.subscribeGroup(group.id)
			this.loadGroupHistory(group.id)
			this.scrollToBottom()
		},
		backToGroups() {
			this.activeGroupId = ''
			// 玩家主动退回列表：不再自动恢复，下次切到群组停在列表
			this.lastGroupId = ''
			setActiveChatSession('')
		},
		toggleEmoji() {
			this.emojiOpen = !this.emojiOpen
		},
		useEmoji(emo) {
			this.draft = `${this.draft}${emo}`
		},
		useQuick(text) {
			this.draft = this.draft ? `${this.draft} ${text}` : text
		},
		send() {
			const text = this.draft.trim()
			// 大厅只读：仅群聊可发
			if (!text || !this.activeGroupId) return
			if (!this.ensureLogin()) return
			const groupId = this.activeGroupId
			const ok = wsClient.send(DEST.CHAT_SEND, { chatType: 2, groupId, content: text })
			if (!ok) {
				uni.showToast({ title: this.$t('chat.wsOffline'), icon: 'none' })
				return
			}
			this.draft = ''
			this.emojiOpen = false
			// 消息经服务端广播回显，不在此处本地插入，避免重复
		},
		// ── 图片 ──
		chooseImage() {
			if (!this.activeGroupId) {
				uni.showToast({ title: this.$t('chat.groupOnlyTip'), icon: 'none' })
				return
			}
			if (!this.ensureLogin()) return
			const choose = (count) => new Promise((resolve, reject) => {
				uni.chooseImage({
					count,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success: resolve,
					fail: reject
				})
			})
			choose(1).then((res) => {
				const first = res && res.tempFiles && res.tempFiles[0]
				const paths = (res && res.tempFilePaths) || []
				const path = first ? (first.path || paths[0]) : paths[0]
				if (!path) return
				const blobUrl = String(path).indexOf('blob:') === 0 ? path : ''
				// H5 适配层返回原始 File，上传要用 File；小程序端只有临时路径，保持原行为
				const uploadSource = first && first.file ? first.file : path
				uni.showLoading({ title: this.$t('chat.uploading') })
				return uploadChatImage(uploadSource).then((data) => {
					uni.hideLoading()
					if (blobUrl && URL && URL.revokeObjectURL) URL.revokeObjectURL(blobUrl)
					this.sendRich({ kind: 'image', url: data.url })
				}).catch((e) => {
					uni.hideLoading()
					if (blobUrl && URL && URL.revokeObjectURL) URL.revokeObjectURL(blobUrl)
					throw e
				})
			}).catch((e) => {
				uni.hideLoading()
				const message = e && e.message
				// 用户取消选图不提示；其余错误按 code 查语言包，绝不直接弹服务端字符串
				if (!message || message === 'chooseImage:cancel') return
				const i18nKey = UPLOAD_ERROR_I18N[e.code] || 'chat.uploadFailed'
				uni.showToast({ title: this.$t(i18nKey), icon: 'none' })
			})
		},
		sendRich(rich) {
			if (!this.activeGroupId || !wsClient.isConnected()) {
				uni.showToast({ title: this.$t('chat.wsOffline'), icon: 'none' })
				return
			}
			wsClient.send(DEST.CHAT_SEND, { chatType: 2, groupId: this.activeGroupId, content: rich })
			this.emojiOpen = false
		},
		previewImage(url) {
			if (!url) return
			const urls = this.activeMessages.filter((m) => m.kind === 'image' && m.imageUrl).map((m) => m.imageUrl)
			uni.previewImage({ current: url, urls: urls.length ? urls : [url] })
		},
		// ── 红包 ──
		/**
		 * 打开红包（仿微信）：先弹出红色浮层，再请求领取结果。
		 * 成功显示金额，抢光显示"手慢了"，过期/其他错误显示对应文案。
		 */
		grabRedpack(msg) {
			if (!msg || !msg.redpack) return
			if (!this.ensureLogin()) return
			const rp = msg.redpack
			const redpackId = rp.redpackId
			// msg.name 对管理员/系统是本地化后的角色名（管理员/Admin），优先用它，
			// 避免多语言界面里冒出后端硬编码的中文发送人
			const sender = msg.name || rp.senderName || this.$t('chat.redpackSender')
			this.redpackView = {
				open: true,
				loading: true,
				state: '',
				amount: '',
				already: false,
				greeting: rp.greeting || this.$t('chat.redpackDefaultGreet'),
				sender,
				redpackId,
				message: ''
			}
			if (!redpackId) {
				this.redpackView.loading = false
				this.redpackView.message = this.$t('chat.grabFailed')
				return
			}
			// 抢红包走 game-business 的 HTTP 接口（表同库、钱包也在那边），不再经 WS 转 game-b-b
			grabChatRedpack(redpackId).then((res) => {
				const v = this.redpackView
				v.loading = false
				v.state = 'success'
				v.amount = this.formatMoney(res && res.amount)
				// justGrabbed=false 说明之前已经领过（后端幂等返回原金额）
				v.already = !!(res && res.justGrabbed === false)
			}).catch((e) => {
				const v = this.redpackView
				v.loading = false
				const raw = (e && e.message) || ''
				if (/过期|expire/i.test(raw)) {
					v.state = 'expired'
					v.message = this.$t('chat.redpackExpired')
				} else if (/抢完|派完|已结束|gone|agotado|exhaust/i.test(raw)) {
					v.state = 'empty'
					v.message = this.$t('chat.redpackEmpty')
				} else {
					// 其余错误（断线、超时、红包不存在等）统一用本地化文案，避免多语言界面里冒中文
					v.state = 'error'
					v.message = this.$t('chat.grabFailed')
				}
			})
		},
		closeRedpack() {
			this.redpackView.open = false
		},
		formatMoney(v) {
			const n = Number(v)
			return Number.isFinite(n) ? n.toFixed(2) : '0.00'
		},
		// 大厅中奖播报的金额：后端来的是 BigDecimal（可能带 4 位小数），带币种、保留 2 位
		winAmountText(v) {
			return CURRENCY_SYMBOL + this.formatMoney(v)
		},
		// ── 注单分享 / 跟投 ──
		shareBetOrder() {
			if (!this.activeGroupId) {
				uni.showToast({ title: this.$t('chat.groupOnlyTip'), icon: 'none' })
				return
			}
			if (!this.ensureLogin()) return
			uni.showLoading({ title: this.$t('chat.loadingBets') })
			queryBetList({ pageNo: 1, pageSize: 10 }).then((res) => {
				uni.hideLoading()
				const list = this.extractBetRecords(res)
				if (!list.length) {
					uni.showToast({ title: this.$t('chat.noBetToShare'), icon: 'none' })
					return
				}
				const items = list.map((o, i) => `${i + 1}. ${o.orderNo || o.batchNo || o.id} · ${o.periodNo || ''} · ${o.totalAmount || ''}`)
				uni.showActionSheet({
					itemList: items.slice(0, 6),
					cancelText: this.$t('common.cancel'),
					success: (r) => this.pickBetToShare(list[r.tapIndex])
				})
			}).catch((e) => {
				uni.hideLoading()
				// 不要把真实原因吞掉：接口失败和动态处理出错都会走到这里，直接显示 message 才定位得到
				uni.showToast({ title: (e && e.message) || this.$t('chat.requestFailed'), icon: 'none' })
			})
		},
		extractBetRecords(res) {
			if (!res) return []
			if (Array.isArray(res)) return res
			if (Array.isArray(res.records)) return res.records
			if (res.result) return this.extractBetRecords(res.result)
			return []
		},
		pickBetToShare(order) {
			if (!order) return
			uni.showLoading({ title: this.$t('chat.loadingBets') })
			queryBetDetailList({ mainId: order.id, pageNo: 1, pageSize: 1 }).then((res) => {
				uni.hideLoading()
				const details = this.extractBetRecords(res)
				const detail = details[0]
				if (!detail) {
					uni.showToast({ title: this.$t('chat.noBetToShare'), icon: 'none' })
					return
				}
				let submitItem = null
				try {
					submitItem = typeof detail.betNumberJson === 'string'
						? JSON.parse(detail.betNumberJson) : detail.betNumberJson
				} catch (e) {}
				if (!submitItem || !submitItem.playCode) {
					uni.showToast({ title: this.$t('chat.betShareUnsupported'), icon: 'none' })
					return
				}
				// 补齐金额字段（betNumberJson 里可能没有），供跟投预填
				if (submitItem.unitAmount == null) submitItem.unitAmount = detail.unitAmount || 1
				if (submitItem.mpAmount == null) submitItem.mpAmount = detail.mpAmount || 0
				const playName = this.playLabel(submitItem.playCode)
				const summary = this.describeBet(submitItem)
				this.sendRich({
					kind: 'bet',
					orderNo: order.orderNo || '',
					periodNo: order.periodNo || '',
					produkCode: order.produkCode || '',
					playCode: submitItem.playCode,
					playName,
					summary,
					// 注数/金额都用本条明细的值：一张单可能拆成多个玩法，主单金额是累加值
					betCount: Number(detail.betCount) || 0,
					totalAmount: detail.totalAmount || order.totalAmount || '',
					submitItem
				})
			}).catch((e) => {
				uni.hideLoading()
				uni.showToast({ title: (e && e.message) || this.$t('chat.requestFailed'), icon: 'none' })
			})
		},
		// 玩法编码 → 显示名。
		// 排列系(LOCK24/LOCK120/GRAN6)在投注页显示的是「任选4/5/3」，不能在这里叫「4位排列」，
		// 否则同一个玩法两处不同名 —— 映射与 bet/mobileBetStep2.vue 的 currentPlayTitle 保持一致。
		playLabel(playCode) {
			const raw = String(playCode || '')
			if (!raw) return ''
			const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
			const byConfig = {
				LOCK120: 'bet.modes.anyPick5',
				LOCK24: 'bet.modes.anyPick4',
				GRAN6: 'bet.modes.anyPick3',
				POSITIONDAN: 'bet.modes.positionDan',
				NOPOSITIONDAN: 'bet.modes.noPositionDan',
				SUM: 'bet.modes.sum',
				FRONT2: 'bet.modes.front2',
				PARINICIAL: 'bet.modes.front2'
			}[code]
			if (byConfig) return this.$t(byConfig)
			const key = `bet.betItem.${raw}`
			const label = this.$t(key)
			return label && label !== key ? label : raw
		},
		betNumbersText(item) {
			if (!item) return ''
			const join = (arr) => arr
				.filter((n) => n !== null && n !== undefined)
				.map((n) => String(n))
				.join(' ')
			if (Array.isArray(item.numbers) && item.numbers.length) return join(item.numbers)
			// 定位胆：每个定位的选号分开写，如 "012 / 0123"
			if (Array.isArray(item.danRows) && item.danRows.length) {
				return item.danRows
					.map((row) => (row && Array.isArray(row.digits) ? row.digits.join('') : ''))
					.filter(Boolean)
					.join(' / ')
			}
			// 不定位胆：选中的号码
			if (Array.isArray(item.unposDigits) && item.unposDigits.length) return join(item.unposDigits)
			// 和值 / 跨度：selectedKeys 形如 SUM_4、SPAN_3，只显示数值部分
			if (Array.isArray(item.selectedKeys) && item.selectedKeys.length) {
				return item.selectedKeys
					.map((key) => String(key).replace(/^(SUM|SPAN)_/, ''))
					.join(' ')
			}
			return ''
		},
		buildBetText(item) {
			if (!item) return ''
			const parts = [this.playLabel(item.playCode)]
			const nums = this.betNumbersText(item)
			if (nums) parts.push(nums)
			if (item.packsQuantities && typeof item.packsQuantities === 'object') {
				const packs = Object.keys(item.packsQuantities).filter((k) => item.packsQuantities[k]).length
				if (packs) parts.push(this.$t('chat.betSharePacks', { n: packs }))
			}
			return parts.filter(Boolean).join(' · ')
		},
		// 卡片正文重渲染时才算：历史消息里的旧 summary（PAR_INICIAL 05）也能显示成可读文案，并跟随语言切换
		// 定位胆/不定位胆/和值的档位（1D/2D/5D）：同一批号码，档位不同注数完全不同
		playTierSuffix(item) {
			const code = String((item && item.playCode) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			if (code === 'NOPOSITIONDAN') return ` ${Number(item.unposN) || 1}D`
			if (code === 'POSITIONDAN') return ` ${(item.danRows || []).length}D`
			if (code === 'SUM' && item.sumItemKey) return ` ${item.sumItemKey}`
			return ''
		},
		betSummary(bet) {
			if (!bet) return ''
			const item = bet.submitItem || {}
			const text = this.buildBetText(item)
			return text || bet.summary || ''
		},
		betQuantity(bet) {
			return this.followQuantity(bet && bet.submitItem, bet && bet.betCount)
		},
		// 卡片底部：期号 · 注数 · 原单金额（注数决定跟投合计，必须对玩家可见）
		betMetaText(bet) {
			if (!bet) return ''
			const parts = []
			if (bet.periodNo) parts.push(`#${bet.periodNo}`)
			const qty = this.betQuantity(bet)
			if (qty > 0) parts.push(this.$t('chat.betFollowQty', { n: qty }))
			const amount = Number(bet.totalAmount)
			if (Number.isFinite(amount) && amount > 0) parts.push(`${CURRENCY_SYMBOL}${amount.toFixed(2)}`)
			return parts.join(' · ')
		},
		describeBet(item) {
			return this.buildBetText(item)
		},
		// 一份 submitItem 对应几注。
		// 新消息直接用后端记录的 betCount；老消息没有 betCount，按投注页 getTicketQuantity 的规则兜底
		// （不同玩法注数规则完全不同，不能一律按 1 注算）。
		followQuantity(item, betCount) {
			const saved = Number(betCount)
			if (Number.isFinite(saved) && saved > 0) return saved
			if (!item) return 1
			const code = String(item.playCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
			// 组合包：各子玩法份数之和
			if (item.packsQuantities && typeof item.packsQuantities === 'object') {
				const total = Object.keys(item.packsQuantities)
					.reduce((sum, key) => sum + (Number(item.packsQuantities[key]) || 0), 0)
				if (total > 0) return total
			}
			// 排列系（LOCK_24 / GRAN_6 …）：号码的多重集全排列
			if (code.indexOf('LOCK') === 0 || code.indexOf('GRAN') === 0) {
				return this.permutationCount(item.numbers)
			}
			// 定位胆：各定位选号数连乘（3 个 × 4 个 = 12 注）
			if (code === 'POSITION_DAN') {
				return (item.danRows || []).reduce(
					(n, row) => n * (Array.isArray(row && row.digits) ? row.digits.length : 1), 1)
			}
			// 不定位胆：从 n 个号里取 k 个的组合数 C(n,k)，k = unposN（1D/3D/5D 档位）
			if (code === 'NO_POSITION_DAN') {
				return this.combinationCount(
					Array.isArray(item.unposDigits) ? item.unposDigits.length : 0,
					Number(item.unposN) || 1) || 1
			}
			// 胆拖：先定胆码，再从拖码里补齐剩余位数
			if (code === 'DAN_TUO') {
				const dan = Array.isArray(item.danDigits) ? item.danDigits : []
				const allTuo = Array.isArray(item.tuoDigits) ? item.tuoDigits : []
				const tuo = allTuo.filter((d) => dan.indexOf(d) === -1)
				const digitCount = Array.isArray(item.positions) ? item.positions.length : 0
				const need = digitCount - dan.length
				if (!digitCount || need < 1 || tuo.length < need) return 1
				const counts = {}
				dan.forEach((d) => { counts[d] = (counts[d] || 0) + 1 })
				const denom = Object.keys(counts).reduce((r, k) => r * this.factorial(counts[k]), 1)
				return Math.round(this.combinationCount(tuo.length, need) * this.factorial(digitCount) / denom)
			}
			// 复式：每个定位都能从号码组任选（可重复）
			if (code === 'COMPOUND') {
				const pool = Array.isArray(item.numbers) ? item.numbers.length : 0
				const pick = Array.isArray(item.positions) && item.positions.length ? item.positions.length : 1
				return pool ? Math.pow(pool, pick) : 1
			}
			// 和值 / 大小单双 / 龙虎 / 形态：选中项数
			if (Array.isArray(item.selectedKeys) && item.selectedKeys.length) return item.selectedKeys.length
			return 1
		},
		factorial(n) {
			let r = 1
			for (let i = 2; i <= n; i += 1) r *= i
			return r
		},
		// 多重集全排列数：4 个不同号 → 24，一对号 → 12，两对 → 6，三个相同 → 4
		permutationCount(numbers) {
			const nums = (numbers || []).filter((n) => n !== null && n !== undefined).map(String)
			if (!nums.length) return 1
			const freq = {}
			nums.forEach((x) => { freq[x] = (freq[x] || 0) + 1 })
			const denom = Object.keys(freq).reduce((r, k) => r * this.factorial(freq[k]), 1)
			return Math.round(this.factorial(nums.length) / denom)
		},
		combinationCount(total, pick) {
			if (!Number.isFinite(total) || !Number.isFinite(pick) || pick < 0 || pick > total) return 0
			let r = 1
			for (let i = 0; i < pick; i += 1) r = (r * (total - i)) / (i + 1)
			return Math.round(r)
		},
		// 跟投：留在聊天页内确认下注，不再跳投注页
		openFollow(bet) {
			if (!bet || !bet.submitItem) {
				uni.showToast({ title: this.$t('chat.betShareUnsupported'), icon: 'none' })
				return
			}
			if (!this.ensureLogin()) return
			const item = bet.submitItem
			const unit = Number(item.unitAmount)
			this.followView = {
				open: true,
				bet,
				playName: this.playLabel(item.playCode || bet.playCode) + this.playTierSuffix(item),
				numbersText: this.betNumbersText(item),
				quantity: this.followQuantity(item, bet.betCount),
				periodNo: '',
				amountStr: (Number.isFinite(unit) && unit > 0 ? unit : 1).toFixed(2),
				submitting: false
			}
			this.loadFollowPeriod()
		},
		closeFollow() {
			if (this.followView.submitting) return
			this.followView.open = false
		},
		// 只能投当前还没封盘的期次：取最近一期 lastDrawTime>0 的赛程
		loadFollowPeriod() {
			const apply = (list) => {
				if (!Array.isArray(list) || !this.followView.open) return
				const open = list
					.filter((item) => Number(item && item.lastDrawTime) > 0)
					.slice()
					.sort((a, b) => Number(a.lastDrawTime) - Number(b.lastDrawTime))
				if (open.length) this.followView.periodNo = String(open[0].periodNo)
			}
			if (hasDrawScheduleCache() && !isDrawScheduleCacheStale()) {
				apply(getDrawScheduleCache())
				return
			}
			queryOpenDrawSchedule()
				.then((list) => {
					setDrawScheduleCache(list)
					apply(list)
				})
				.catch(() => apply(getDrawScheduleCache()))
		},
		onFollowAmountInput(e) {
			const raw = String((e && e.detail && e.detail.value) || '').replace(/[^\d.]/g, '')
			this.followView.amountStr = raw
		},
		stepFollowAmount(delta) {
			const current = Number(this.followView.amountStr) || 0
			this.followView.amountStr = Math.max(0, current + delta).toFixed(2)
		},
		confirmFollow() {
			const view = this.followView
			if (!view.open || view.submitting) return
			const item = view.bet && view.bet.submitItem
			if (!item) return
			if (!view.periodNo) {
				uni.showToast({ title: this.$t('chat.betFollowNoPeriod'), icon: 'none' })
				return
			}
			const unitAmount = Number(view.amountStr)
			if (!Number.isFinite(unitAmount) || unitAmount < 0.01) {
				uni.showToast({ title: this.$t('chat.betFollowAmountInvalid'), icon: 'none' })
				return
			}
			view.submitting = true
			playerLotteryBet({
				gameCode: 'TRIS',
				periodNos: [String(view.periodNo)],
				source: 'H5',
				items: [{
					playCode: item.playCode,
					modeKey: item.modeKey || '',
					numbers: Array.isArray(item.numbers) ? item.numbers.map((n) => Number(n)) : [],
					positions: Array.isArray(item.positions) ? item.positions.map((n) => Number(n)) : [],
					selectedKeys: Array.isArray(item.selectedKeys) ? item.selectedKeys : [],
					sumItemKey: item.sumItemKey || '',
					dragonPositions: item.dragonPositions || [],
					tigerPositions: item.tigerPositions || [],
					danRows: item.danRows || [],
					unposN: item.unposN || null,
					unposDigits: item.unposDigits || [],
					danDigits: item.danDigits || [],
					tuoDigits: item.tuoDigits || [],
					mergeMode: !!item.mergeMode,
					packsQuantities: item.packsQuantities || {},
					basePrizeRef: item.basePrizeRef || '',
					unitAmount,
					mpAmount: Number(item.mpAmount || 0),
					quantity: Number(view.quantity) || 1
				}]
			}).then(() => {
				view.submitting = false
				view.open = false
				uni.showToast({ title: this.$t('chat.betFollowSuccess'), icon: 'none' })
				refreshGlobalUserInfo({ force: true }).catch(() => {})
			}).catch((e) => {
				view.submitting = false
				uni.showToast({ title: (e && e.message) || this.$t('chat.followFailed'), icon: 'none' })
			})
		},
		scrollToBottom() {
			this.scrollInto = ''
			this.$nextTick(() => {
				this.scrollInto = 'ct-bottom'
			})
		},
		timeFrom(ms) {
			if (!ms) return ''
			const d = new Date(Number(ms))
			if (isNaN(d.getTime())) return ''
			const pad = (n) => String(n).padStart(2, '0')
			return `${pad(d.getHours())}:${pad(d.getMinutes())}`
		},
		initial(name) {
			if (!name) return '?'
			const parts = String(name).trim().split(/\s+/).slice(0, 2)
			return parts.map((part) => part.charAt(0).toUpperCase()).join('')
		},
		avatarStyle(name) {
			const text = String(name || '?')
			let hash = 0
			for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) % 997
			return { backgroundImage: AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length] }
		}
	}
}
</script>

<style scoped>
	/* ── 页面骨架：整页 flex 纵向，中间 scroll-view 吃掉剩余高度，输入区永远贴底。
	   注意高度用 --real-vh（项目里统一处理 H5 地址栏/键盘变化），不要写死 100vh。 ── */
	.chat-page {
		position: relative;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 100%;
		height: var(--real-vh, 100vh);
		overflow: hidden;
		background: #07080b;
	}

	.ct-bg {
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 0;
		pointer-events: none;
		background:
			radial-gradient(120% 40% at 50% -6%, rgba(229, 184, 75, 0.16) 0%, rgba(229, 184, 75, 0.05) 38%, rgba(7, 8, 11, 0) 72%),
			linear-gradient(180deg, #0b0d12 0%, #07080b 42%, #050608 100%);
	}

	/* ── 页头 ── */
	.ct-header {
		position: relative;
		z-index: 3;
		display: flex;
		align-items: center;
		flex: none;
		box-sizing: border-box;
		padding: calc(env(safe-area-inset-top) + 22rpx) 24rpx 16rpx;
	}

	.ct-icon-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 64rpx;
		height: 64rpx;
		margin: 0;
		padding: 0;
		border: 1rpx solid rgba(229, 184, 75, 0.24);
		border-radius: 50%;
		background: rgba(229, 184, 75, 0.1);
	}

	.ct-icon-btn::after {
		display: none;
	}

	/* 与左侧返回按钮等宽的占位，保证中间标题居中 */
	.ct-icon-ph {
		flex: none;
		width: 64rpx;
		height: 64rpx;
	}

	.ct-head-copy {
		display: flex;
		flex-direction: column;
		flex: 1;
		align-items: center;
	}

	.ct-title {
		color: #F6EFDF;
		font-size: 34rpx;
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: 0.5rpx;
	}

	.ct-status {
		display: flex;
		align-items: center;
		margin-top: 4rpx;
	}

	.ct-status-dot {
		width: 10rpx;
		height: 10rpx;
		margin-right: 8rpx;
		border-radius: 50%;
		background: #3ddc84;
		box-shadow: 0 0 10rpx rgba(61, 220, 132, 0.8);
	}

	.ct-status-text {
		color: #8E8578;
		font-size: 21rpx;
		line-height: 1.2;
	}

	/* ── 分段控件 ── */
	.ct-tabs {
		position: relative;
		z-index: 3;
		display: flex;
		flex: none;
		box-sizing: border-box;
		margin: 8rpx 24rpx 0;
		padding: 6rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.045);
	}

	.ct-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		height: 68rpx;
		border-radius: 15rpx;
	}

	.ct-tab.is-on {
		background: linear-gradient(180deg, #F5CE72, #D9A23C);
		box-shadow: 0 6rpx 16rpx rgba(217, 162, 60, 0.28);
	}

	.ct-tab-text {
		color: #9A9184;
		font-size: 25rpx;
		font-weight: 600;
		line-height: 1;
	}

	.ct-tab.is-on .ct-tab-text {
		color: #241A05;
		font-weight: 800;
	}

	.ct-tab-badge {
		min-width: 30rpx;
		margin-left: 8rpx;
		padding: 0 8rpx;
		border-radius: 15rpx;
		color: #E5B84B;
		font-size: 19rpx;
		font-weight: 800;
		line-height: 30rpx;
		text-align: center;
		background: rgba(229, 184, 75, 0.16);
	}

	.ct-tab.is-on .ct-tab-badge {
		color: #241A05;
		background: rgba(36, 26, 5, 0.18);
	}

	/* 未读红点：无论是否选中都用高对比红色，避免被选中态的深色背景吃掉 */
	.ct-tab-badge.is-unread,
	.ct-tab.is-on .ct-tab-badge.is-unread {
		color: #FFF;
		background: #E0453A;
		box-shadow: 0 0 0 2rpx rgba(224, 69, 58, 0.2);
	}

	/* ── 滚动区 ── */
	.ct-scroll {
		position: relative;
		z-index: 2;
		flex: 1;
		min-height: 0;
	}

	.ct-thread {
		box-sizing: border-box;
		padding: 20rpx 24rpx 0;
	}

	.ct-pad {
		height: 40rpx;
	}

	/* 大厅顶部的公告条 */
	.ct-notice {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		margin-bottom: 20rpx;
		padding: 18rpx 20rpx;
		border: 1rpx solid rgba(229, 184, 75, 0.18);
		border-radius: 16rpx;
		background: rgba(229, 184, 75, 0.08);
	}

	/* 固定公告：在滚动区之外，只占一条高度，不随消息滚动 */
	.ct-notice.is-fixed {
		position: relative;
		z-index: 2;
		flex: none;
		margin: 18rpx 24rpx 16rpx;
	}

	.ct-notice .uni-icons {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		line-height: 1;
	}

	.ct-notice-text {
		flex: 1;
		margin-left: 12rpx;
		color: #C4B392;
		font-size: 22rpx;
		line-height: 1.45;
	}

	/* 时间分隔 / 系统消息 */
	.ct-time-pill {
		align-self: center;
		margin: 8rpx auto 22rpx;
		padding: 6rpx 18rpx;
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.06);
	}

	.ct-time-text {
		color: #7E776C;
		font-size: 20rpx;
		line-height: 1.2;
	}

	.ct-sys {
		display: flex;
		align-items: center;
		align-self: center;
		box-sizing: border-box;
		max-width: 86%;
		margin: 0 auto 24rpx;
		padding: 10rpx 20rpx;
		border-radius: 16rpx;
		background: rgba(229, 184, 75, 0.1);
	}

	.ct-sys-text {
		margin-left: 10rpx;
		color: #BFAE8C;
		font-size: 21rpx;
		line-height: 1.45;
		text-align: center;
	}

	/* 消息行 */
	.ct-msg-row {
		display: flex;
		flex-direction: column;
	}

	.ct-msg {
		display: flex;
		align-items: flex-start;
		margin-bottom: 26rpx;
	}

	.ct-msg.is-self {
		flex-direction: row-reverse;
	}

	.ct-ava {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 68rpx;
		height: 68rpx;
		border-radius: 50%;
		background-color: #1b1d24;
		box-shadow: inset 0 0 0 1rpx rgba(255, 255, 255, 0.1);
	}

	.ct-ava.is-admin {
		box-shadow: 0 0 0 2rpx rgba(229, 184, 75, 0.85);
	}

	.ct-ava.is-lg {
		width: 92rpx;
		height: 92rpx;
	}

	.ct-ava-text {
		color: rgba(20, 16, 8, 0.92);
		font-size: 24rpx;
		font-weight: 800;
		line-height: 1;
		letter-spacing: 0.5rpx;
	}

	.ct-ava.is-lg .ct-ava-text {
		font-size: 30rpx;
	}

	.ct-online-dot {
		position: absolute;
		right: -2rpx;
		bottom: 2rpx;
		width: 20rpx;
		height: 20rpx;
		border: 3rpx solid #0a0c10;
		border-radius: 50%;
		background: #3ddc84;
	}

	.ct-msg-main {
		display: flex;
		flex-direction: column;
		/* flex-start 而不是默认 stretch：气泡按内容宽度收缩，
		   否则每条消息都会被撑成整行宽，短句也占满一行 */
		align-items: flex-start;
		flex: 1;
		min-width: 0;
		margin: 0 16rpx;
	}

	.ct-msg.is-self .ct-msg-main {
		align-items: flex-end;
	}

	.ct-msg-top {
		display: flex;
		align-items: center;
		margin-bottom: 8rpx;
	}

	.ct-msg-name {
		max-width: 240rpx;
		overflow: hidden;
		color: #AFA595;
		font-size: 22rpx;
		line-height: 1.2;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.ct-role {
		margin-left: 8rpx;
		padding: 0 8rpx;
		border-radius: 6rpx;
		color: #9FB4C8;
		font-size: 17rpx;
		font-weight: 700;
		line-height: 26rpx;
		background: rgba(127, 168, 232, 0.16);
	}

	.ct-role.is-admin {
		color: #241A05;
		background: linear-gradient(180deg, #F5CE72, #D9A23C);
	}

	.ct-role.is-vip {
		color: #F0C868;
		background: rgba(229, 184, 75, 0.14);
	}

	.ct-bubble {
		max-width: 100%;
		padding: 16rpx 22rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		border-radius: 6rpx 20rpx 20rpx 20rpx;
		background: rgba(255, 255, 255, 0.062);
	}

	.ct-bubble.is-admin {
		border-color: rgba(229, 184, 75, 0.3);
		background: rgba(229, 184, 75, 0.1);
	}

	.ct-bubble.is-self {
		border-color: rgba(240, 205, 120, 0.4);
		border-radius: 20rpx 6rpx 20rpx 20rpx;
		background: linear-gradient(180deg, #F2CB70, #DCA43E);
	}

	.ct-bubble-text {
		color: #EDE6DA;
		font-size: 26rpx;
		line-height: 1.48;
		word-break: break-word;
	}

	/* 图片消息：气泡收紧留白，图片自适应宽度、限制最大尺寸 */
	.ct-bubble.is-image {
		padding: 6rpx;
	}

	.ct-bubble-img {
		display: block;
		width: 320rpx;
		max-width: 100%;
		border-radius: 4rpx 16rpx 16rpx 16rpx;
		background: rgba(0, 0, 0, 0.25);
	}

	/* 红包卡片：对齐微信红包气泡——橙色底、左红包、右祝福语、底部一行小字 */
	.ct-redpack {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		width: 420rpx;
		max-width: 100%;
		padding: 20rpx 22rpx 18rpx;
		border-radius: 10rpx;
		background: linear-gradient(180deg, #F2A63C 0%, #EC982C 100%);
		box-shadow: 0 4rpx 12rpx rgba(150, 70, 10, 0.2);
	}
	.ct-redpack-main {
		display: flex;
		align-items: center;
		gap: 18rpx;
	}
	/* 红包：红色信封 + 顶部金色圆章 */
	.ct-redpack-ico {
		flex: none;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		box-sizing: border-box;
		width: 66rpx;
		height: 84rpx;
		padding-top: 16rpx;
		border-radius: 8rpx;
		background: linear-gradient(180deg, #F55C45 0%, #EE4630 100%);
		box-shadow: inset 0 2rpx 0 rgba(255, 255, 255, 0.28);
	}
	.ct-redpack-seal {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 30rpx;
		height: 30rpx;
		border-radius: 50%;
		background: #F7C948;
		box-shadow: 0 0 0 2rpx rgba(255, 255, 255, 0.25);
	}
	.ct-redpack-fu {
		color: #B3261E;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1;
	}
	.ct-redpack-greet {
		flex: 1;
		min-width: 0;
		color: #FFFFFF;
		font-size: 27rpx;
		font-weight: 600;
		line-height: 1.35;
	}
	.ct-redpack-tip {
		color: rgba(255, 255, 255, 0.82);
		font-size: 20rpx;
		line-height: 1.2;
	}
	.ct-redpack-grab {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 10rpx 16rpx;
		border-radius: 20rpx;
		background: rgba(229, 184, 75, 0.12);
	}
	.ct-redpack-grab-text {
		color: #E5B84B;
		font-size: 22rpx;
	}

	/* 中奖播报 */
	.ct-win-msg {
		display: flex;
		align-items: center;
		gap: 10rpx;
		padding: 12rpx 18rpx;
		border: 1rpx solid rgba(229, 184, 75, 0.35);
		border-radius: 12rpx;
		background: linear-gradient(90deg, rgba(229, 184, 75, 0.18), rgba(229, 184, 75, 0.05));
	}
	.ct-win-ico {
		font-size: 30rpx;
	}
	.ct-win-text {
		color: #F0D68A;
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	/* 注单分享卡片 */
	.ct-bet-card {
		width: 380rpx;
		max-width: 100%;
		padding: 18rpx 20rpx;
		border: 1rpx solid rgba(240, 205, 120, 0.35);
		border-radius: 12rpx;
		background: linear-gradient(160deg, rgba(240, 205, 120, 0.16), rgba(7, 8, 11, 0.4));
	}
	.ct-bet-head {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}
	.ct-bet-ico {
		font-size: 26rpx;
	}
	.ct-bet-title {
		color: #F0CD78;
		font-size: 24rpx;
		font-weight: 700;
	}
	.ct-bet-summary {
		display: block;
		margin: 12rpx 0;
		color: #EDE6DA;
		font-size: 24rpx;
		line-height: 1.4;
		word-break: break-all;
	}
	.ct-bet-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.ct-bet-period {
		flex: 1;
		margin-right: 12rpx;
		color: #9C9282;
		font-size: 20rpx;
		line-height: 1.4;
	}
	.ct-bet-follow {
		flex-shrink: 0;
		color: #241A05;
		background: #E5B84B;
		padding: 6rpx 16rpx;
		border-radius: 20rpx;
		font-size: 20rpx;
		font-weight: 700;
	}

	/* 跟投弹层 */
	.ct-fo-mask {
		position: fixed;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 9998;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 48rpx;
		background: rgba(0, 0, 0, 0.74);
	}

	.ct-fo-panel {
		box-sizing: border-box;
		width: 600rpx;
		max-width: 100%;
		padding: 30rpx 30rpx 34rpx;
		border: 1rpx solid rgba(240, 205, 120, 0.28);
		border-radius: 20rpx;
		background: linear-gradient(180deg, #1C1C20 0%, #131315 100%);
		box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.5);
	}

	.ct-fo-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.ct-fo-title {
		color: #F0CD78;
		font-size: 30rpx;
		font-weight: 700;
	}

	.ct-fo-x {
		display: flex;
		align-items: center;
		padding: 6rpx;
	}

	.ct-fo-mode {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		margin-top: 24rpx;
		padding: 22rpx 24rpx;
		border: 1rpx solid rgba(240, 205, 120, 0.2);
		border-radius: 14rpx;
		background: rgba(240, 205, 120, 0.08);
	}

	.ct-fo-mode-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.ct-fo-mode-name {
		color: #F0CD78;
		font-size: 26rpx;
		font-weight: 700;
	}

	.ct-fo-nums {
		color: #EDE6DA;
		font-size: 34rpx;
		font-weight: 800;
		letter-spacing: 6rpx;
		line-height: 1.4;
		word-break: break-all;
	}

	.ct-fo-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 26rpx;
	}

	.ct-fo-label {
		color: #9C9282;
		font-size: 24rpx;
	}

	.ct-fo-value {
		color: #EDE6DA;
		font-size: 26rpx;
		font-weight: 600;
	}

	.ct-fo-value.is-warn {
		color: #E8907F;
		font-size: 24rpx;
		font-weight: 400;
	}

	.ct-fo-amount-row {
		margin-top: 26rpx;
	}

	.ct-fo-amount-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.ct-fo-qty {
		color: #9C9282;
		font-size: 22rpx;
	}

	.ct-fo-stepper {
		display: flex;
		align-items: center;
		margin-top: 14rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.1);
		border-radius: 14rpx;
		background: rgba(255, 255, 255, 0.04);
		overflow: hidden;
	}

	.ct-fo-step {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 88rpx;
		height: 84rpx;
		color: #F0CD78;
		font-size: 36rpx;
		font-weight: 700;
	}

	.ct-fo-input {
		flex: 1;
		min-width: 0;
		height: 84rpx;
		border: 0;
		outline: none;
		text-align: center;
		color: #FFFFFF;
		font-size: 32rpx;
		font-weight: 700;
		background: transparent;
		appearance: textfield;
	}

	.ct-fo-total {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 24rpx;
		padding-top: 24rpx;
		border-top: 1rpx solid rgba(255, 255, 255, 0.08);
	}

	.ct-fo-total-val {
		color: #F0CD78;
		font-size: 34rpx;
		font-weight: 800;
	}

	.ct-fo-submit {
		display: flex;
		align-items: center;
		justify-content: center;
		margin-top: 30rpx;
		height: 88rpx;
		border-radius: 44rpx;
		color: #241A05;
		font-size: 30rpx;
		font-weight: 800;
		background: linear-gradient(180deg, #F5D585, #E0A93F);
	}

	.ct-fo-submit.is-off {
		opacity: 0.45;
	}

	.ct-bubble.is-self .ct-bubble-text {
		color: #221906;
		font-weight: 500;
	}

	.ct-msg-time {
		margin-top: 6rpx;
		color: #625C53;
		font-size: 18rpx;
		line-height: 1.2;
	}

	/* 空态 */
	.ct-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 90rpx 0 40rpx;
	}

	.ct-empty-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 88rpx;
		height: 88rpx;
		margin-bottom: 18rpx;
		border: 1rpx solid rgba(229, 184, 75, 0.22);
		border-radius: 50%;
		background: rgba(229, 184, 75, 0.08);
	}

	.ct-empty-title {
		color: #C9BEA9;
		font-size: 26rpx;
		font-weight: 600;
	}

	.ct-empty-desc {
		margin-top: 8rpx;
		color: #7C7468;
		font-size: 22rpx;
	}

	/* ── 群列表 ── */
	.ct-groups {
		box-sizing: border-box;
		padding: 20rpx 24rpx 0;
	}

	.ct-groups-hero {
		display: flex;
		align-items: center;
		margin-bottom: 22rpx;
		padding: 22rpx 22rpx;
		border: 1rpx solid rgba(229, 184, 75, 0.16);
		border-radius: 20rpx;
		background: linear-gradient(135deg, rgba(229, 184, 75, 0.13), rgba(229, 184, 75, 0.03));
	}

	.ct-groups-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 76rpx;
		height: 76rpx;
		border-radius: 22rpx;
		background: linear-gradient(180deg, #F5CE72, #D9A23C);
	}

	.ct-groups-hero-copy {
		display: flex;
		flex-direction: column;
		flex: 1;
		margin-left: 18rpx;
	}

	.ct-groups-title {
		color: #F0E4CB;
		font-size: 27rpx;
		font-weight: 700;
		line-height: 1.3;
	}

	.ct-groups-desc {
		margin-top: 6rpx;
		color: #9A8F7E;
		font-size: 21rpx;
		line-height: 1.45;
	}

	.ct-group-search {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin: 8rpx 0 20rpx;
		padding: 8rpx 12rpx;
		background: rgba(255, 255, 255, 0.045);
		border: 1rpx solid rgba(229, 184, 75, 0.16);
		border-radius: 30rpx;
	}

	.ct-group-search-input {
		flex: 1;
		box-sizing: border-box;
		min-width: 0;
		height: 56rpx;
		padding: 0 8rpx;
		border: none;
		outline: none;
		color: #F0E4CB;
		font-size: 23rpx;
		line-height: 56rpx;
		background: transparent;
	}

	.ct-group-search-input ::v-deep .uni-input-wrapper,
	.ct-group-search-input ::v-deep .uni-input-input {
		border: none;
		outline: none;
		background: transparent;
	}

	/* 兜底：万一某些浏览器/老内核把数字输入框渲染成带上下微调箭头的样式，
	   这里一并抹掉（群编号是整串输入，用不到加减 1 的步进键） */
	.ct-group-search-input ::v-deep .uni-input-input {
		-moz-appearance: textfield;
		appearance: textfield;
	}

	.ct-group-search-input ::v-deep .uni-input-input::-webkit-outer-spin-button,
	.ct-group-search-input ::v-deep .uni-input-input::-webkit-inner-spin-button {
		margin: 0;
		-webkit-appearance: none;
		appearance: none;
	}

	.ct-group-search-btn {
		flex: 0 0 auto;
		padding: 10rpx 24rpx;
		background: linear-gradient(135deg, #F5CE72, #D9A23C);
		border-radius: 30rpx;
	}

	.ct-group-search-btn-text {
		color: #241A05;
		font-size: 21rpx;
		font-weight: 700;
	}

	.ct-search-hint {
		display: block;
		margin: -8rpx 0 16rpx;
		color: #E5B84B;
		font-size: 20rpx;
		text-align: right;
	}

	.ct-groups-empty {
		display: block;
		margin: 24rpx 0 12rpx;
		color: #9C9282;
		font-size: 24rpx;
		text-align: center;
	}

	.ct-group-card {
		margin-bottom: 18rpx;
		padding: 22rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.045);
	}

	.ct-group-top {
		display: flex;
		align-items: center;
	}

	.ct-group-copy {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 0;
		margin: 0 16rpx;
	}

	.ct-group-name-row {
		display: flex;
		align-items: center;
	}

	.ct-group-name {
		max-width: 300rpx;
		overflow: hidden;
		color: #F1E7D5;
		font-size: 27rpx;
		font-weight: 700;
		line-height: 1.25;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.ct-group-joined {
		margin-left: 8rpx;
		color: #3ddc84;
		font-size: 22rpx;
		font-weight: 800;
	}

	.ct-group-unread {
		min-width: 30rpx;
		margin-left: 10rpx;
		padding: 0 8rpx;
		border-radius: 15rpx;
		color: #FFF;
		font-size: 18rpx;
		font-weight: 800;
		line-height: 30rpx;
		text-align: center;
		background: #E0453A;
	}

	.ct-group-meta {
		display: flex;
		align-items: center;
		margin-top: 8rpx;
	}

	.ct-group-host {
		color: #B4A480;
		font-size: 21rpx;
	}

	.ct-group-sep {
		margin: 0 6rpx;
		color: #5C564C;
		font-size: 21rpx;
	}

	.ct-group-members {
		color: #7E776C;
		font-size: 21rpx;
	}

	.ct-join {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		min-width: 132rpx;
		height: 60rpx;
		padding: 0 20rpx;
		border-radius: 30rpx;
		background: linear-gradient(180deg, #F5CE72, #D9A23C);
		box-shadow: 0 6rpx 14rpx rgba(217, 162, 60, 0.24);
	}

	.ct-join.is-joined {
		border: 1rpx solid rgba(229, 184, 75, 0.34);
		background: rgba(229, 184, 75, 0.12);
		box-shadow: none;
	}

	.ct-join-text {
		color: #241A05;
		font-size: 23rpx;
		font-weight: 800;
		line-height: 1;
	}

	.ct-join.is-joined .ct-join-text {
		color: #E5B84B;
	}

	.ct-group-desc {
		margin-top: 14rpx;
		color: #8B8377;
		font-size: 22rpx;
		line-height: 1.5;
	}

	.ct-groups-foot {
		display: block;
		padding: 6rpx 4rpx 0;
		color: #625C53;
		font-size: 20rpx;
		line-height: 1.5;
		text-align: center;
	}

	/* 进群后的房间条 */
	.ct-room-bar {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		flex: none;
		box-sizing: border-box;
		margin: 16rpx 24rpx 0;
		padding: 12rpx 18rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.045);
	}

	.ct-room-back {
		display: flex;
		align-items: center;
		flex: none;
		padding-right: 12rpx;
	}

	.ct-room-back-text {
		margin-left: 2rpx;
		color: #E5B84B;
		font-size: 21rpx;
	}

	.ct-room-name {
		flex: 1;
		overflow: hidden;
		color: #EFE5D2;
		font-size: 24rpx;
		font-weight: 600;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.ct-room-meta {
		flex: none;
		margin-left: 10rpx;
		color: #7E776C;
		font-size: 20rpx;
	}

	/* ── 输入区 ── */
	.ct-composer {
		position: relative;
		z-index: 4;
		flex: none;
		box-sizing: border-box;
		padding: 12rpx 20rpx 0;
		border-top: 1rpx solid rgba(255, 255, 255, 0.06);
		background: rgba(10, 12, 17, 0.94);
		backdrop-filter: blur(14rpx);
	}

	.ct-quick {
		width: 100%;
		white-space: nowrap;
	}

	.ct-quick-row {
		display: inline-flex;
		align-items: center;
		padding-bottom: 10rpx;
	}

	.ct-quick-chip {
		margin-right: 12rpx;
		padding: 8rpx 18rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		border-radius: 26rpx;
		background: rgba(255, 255, 255, 0.05);
	}

	.ct-quick-text {
		color: #A79C8B;
		font-size: 21rpx;
		line-height: 1.2;
	}

	.ct-emoji {
		display: flex;
		flex-wrap: wrap;
		box-sizing: border-box;
		margin-bottom: 10rpx;
		padding: 14rpx 10rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.035);
	}

	.ct-emoji-item {
		width: 12.5%;
		padding: 8rpx 0;
		font-size: 38rpx;
		line-height: 1.2;
		text-align: center;
	}

	.ct-input-row {
		display: flex;
		align-items: center;
	}

	.ct-emoji-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 72rpx;
		height: 72rpx;
		margin-right: 12rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.05);
	}

	.ct-emoji-btn.is-on {
		border-color: transparent;
		background: linear-gradient(180deg, #F5CE72, #D9A23C);
	}

	.ct-input {
		flex: 1;
		box-sizing: border-box;
		height: 76rpx;
		min-width: 0;
		padding: 0 24rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		outline: none;
		border-radius: 38rpx;
		color: #EDE6DA;
		font-size: 26rpx;
		line-height: 76rpx;
		background: rgba(255, 255, 255, 0.05);
	}

	.ct-input ::v-deep .uni-input-wrapper,
	.ct-input ::v-deep .uni-input-input {
		border: none;
		outline: none;
		background: transparent;
	}

	.ct-input-ph {
		color: #6C665C;
		font-size: 25rpx;
	}

	.ct-send {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 76rpx;
		height: 76rpx;
		margin-left: 12rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.1);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.08);
	}

	.ct-send.is-on {
		border-color: transparent;
		background: linear-gradient(180deg, #F5CE72, #D9A23C);
		box-shadow: 0 6rpx 16rpx rgba(217, 162, 60, 0.3);
	}

	.ct-safe {
		height: calc(env(safe-area-inset-bottom) + 14rpx);
	}

	/* ── 红包打开浮层（仿微信） ── */
	.ct-rp-mask {
		position: fixed;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 9998;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 48rpx;
		background: rgba(0, 0, 0, 0.74);
	}

	.ct-rp-panel {
		position: relative;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 470rpx;
		max-width: 100%;
		min-height: 740rpx;
		padding: 44rpx 34rpx 44rpx;
		border-radius: 20rpx;
		background: linear-gradient(180deg, #EE5B44 0%, #D8412F 100%);
		box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.45);
	}

	.ct-rp-head {
		display: flex;
		align-items: center;
	}

	.ct-rp-ava {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 56rpx;
		height: 56rpx;
		border-radius: 50%;
	}

	.ct-rp-ava-text {
		color: #241A05;
		font-size: 24rpx;
		font-weight: 700;
	}

	.ct-rp-from {
		flex: 1;
		min-width: 0;
		margin-left: 14rpx;
		color: rgba(255, 242, 228, 0.88);
		font-size: 22rpx;
		line-height: 1.4;
	}

	.ct-rp-greet {
		margin-top: 26rpx;
		color: #FFF6E9;
		font-size: 34rpx;
		font-weight: 600;
		line-height: 1.4;
		text-align: center;
	}

	.ct-rp-state {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 176rpx;
		padding: 24rpx 0;
	}

	.ct-rp-amount-row {
		display: flex;
		align-items: baseline;
		color: #FFF6E9;
	}

	.ct-rp-cur {
		margin-right: 4rpx;
		font-size: 32rpx;
		opacity: 0.9;
	}

	.ct-rp-amount {
		font-size: 78rpx;
		font-weight: 700;
		line-height: 1;
	}

	.ct-rp-tip {
		margin-top: 14rpx;
		color: rgba(255, 242, 228, 0.82);
		font-size: 22rpx;
	}

	/* 领取结果的状态字（已存入余额/你已领取）：放到面板底部往上一点，通栏居中 */
	.ct-rp-tip.is-foot {
		position: absolute;
		right: 0;
		bottom: 84rpx;
		left: 0;
		margin-top: 0;
		text-align: center;
	}

	.ct-rp-empty {
		color: #FFF0DC;
		font-size: 30rpx;
		line-height: 1.5;
		text-align: center;
	}

	.ct-rp-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 72rpx;
		height: 72rpx;
		margin-top: 48rpx;
		border: 2rpx solid rgba(247, 217, 168, 0.55);
		border-radius: 50%;
	}

	/* 宽屏（PC 壳）收一下：聊天流铺满 1900px 会很散，气泡也拉得离谱。
	   只做居中定宽，两侧留给页面底色，不额外加边框。 */
	@media (min-width: 900px) {
		.chat-page {
			max-width: 560px;
			margin: 0 auto;
			box-shadow: 0 0 60px rgba(0, 0, 0, 0.5);
		}

		/* 宽屏下 rpx 会被放大到 1.28 倍，红包浮层又会变回方方正正一大块，
		   这里整块按 px 重定尺寸，比例和手机端保持一致 */
		.ct-rp-panel {
			width: 340px;
			min-height: 490px;
			padding: 24px 20px;
		}

		.ct-rp-ava {
			width: 32px;
			height: 32px;
		}

		.ct-rp-ava-text {
			font-size: 14px;
		}

		.ct-rp-from {
			margin-left: 8px;
			font-size: 13px;
		}

		.ct-rp-greet {
			margin-top: 16px;
			font-size: 19px;
		}

		.ct-rp-state {
			min-height: 110px;
			padding: 14px 0;
		}

		.ct-rp-cur {
			font-size: 18px;
		}

		.ct-rp-amount {
			font-size: 46px;
		}

		.ct-rp-tip {
			margin-top: 8px;
			font-size: 13px;
		}

		.ct-rp-tip.is-foot {
			bottom: 46px;
		}

		.ct-rp-empty {
			font-size: 17px;
		}

		.ct-rp-close {
			width: 40px;
			height: 40px;
			margin-top: 26px;
		}

		/* 跟投面板同理：宽屏按 px 定尺寸，避免 rpx 放大后过大 */
		.ct-fo-panel {
			width: 380px;
			padding: 18px 18px 20px;
		}

		.ct-fo-mode {
			margin-top: 14px;
			padding: 12px 14px;
		}

		.ct-fo-mode-name {
			font-size: 15px;
		}

		.ct-fo-nums {
			font-size: 20px;
			letter-spacing: 4px;
		}

		.ct-fo-row,
		.ct-fo-amount-row {
			margin-top: 15px;
		}

		.ct-fo-stepper {
			margin-top: 8px;
		}

		.ct-fo-step {
			width: 50px;
			height: 48px;
			font-size: 21px;
		}

		.ct-fo-input {
			height: 48px;
			font-size: 18px;
		}

		.ct-fo-total {
			margin-top: 14px;
			padding-top: 14px;
		}

		.ct-fo-total-val {
			font-size: 20px;
		}

		.ct-fo-submit {
			height: 50px;
			margin-top: 18px;
			font-size: 17px;
		}
	}
</style>
