<template>
	<view class="chat-page">
		<view class="ct-bg"></view>

		<!-- 页头：用 ct-* 命名空间，避开 theme.css 里 html .page-header 会套的金框（带 !important，scoped 压不过） -->
		<view class="ct-header">
			<button v-if="!isTabEntry" class="ct-icon-btn" aria-label="back" @tap="goBack">
				<uni-icons type="left" size="18" color="#57D6FF"></uni-icons>
			</button>
			<view v-else class="ct-icon-ph"></view>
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
						<uni-icons type="staff" size="19" color="#0B131E"></uni-icons>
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
					<uni-icons type="left" size="14" color="#53A4DD"></uni-icons>
					<text class="ct-room-back-text">{{ $t('chat.tabGroups') }}</text>
				</view>
				<text class="ct-room-name">{{ activeGroup.name }}</text>
				<text class="ct-room-meta">{{ activeGroup.no ? '#' + activeGroup.no + ' · ' : '' }}{{ $t('chat.members', { n: activeGroup.members }) }}</text>
			</view>

			<!-- 大厅公告：固定在滚动区外面，不随消息滚走 -->
			<view v-if="tab === 'lobby'" class="ct-notice is-fixed">
				<uni-icons type="info" size="13" color="#53A4DD"></uni-icons>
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
							<uni-icons type="sound" size="12" color="#53A4DD"></uni-icons>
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
								<view v-if="msg.kind === 'redpack'" class="ct-redpack" :class="{ 'is-locked': !isMyRedpack(msg.redpack) || !!redpackGoneState(msg.redpack) }" @tap="grabRedpack(msg)">
									<view class="ct-redpack-main">
										<view class="ct-redpack-ico">
											<view class="ct-redpack-seal">
												<text class="ct-redpack-fu">{{ $t('chat.redpackSeal') }}</text>
											</view>
										</view>
										<view class="ct-redpack-text">
											<text class="ct-redpack-greet">{{ msg.redpack.greeting || $t('chat.redpackDefaultGreet') }}</text>
											<!-- 专属红包：直接写清发给谁，别人看到也知道跟自己无关 -->
											<text v-if="msg.redpack.onlyTarget === 1" class="ct-redpack-only">{{ redpackTargetLabel(msg.redpack) }}</text>
										</view>
									</view>
									<text class="ct-redpack-tip">{{ redpackTip(msg.redpack) }}</text>
								</view>
								<view v-else-if="msg.kind === 'redpackGrab'" class="ct-redpack-grab">
									<uni-icons type="gift" size="14" color="#53A4DD"></uni-icons>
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
									<!-- 图片带一句话：和微信一致，文字显示在图片下方（同一条消息） -->
									<text v-if="msg.kind === 'image' && msg.imageCaption" class="ct-bubble-caption">{{ msg.imageCaption }}</text>
									<text v-if="msg.kind !== 'image'" class="ct-bubble-text">{{ msg.text }}</text>
								</view>
								<text class="ct-msg-time">{{ msg.time }}</text>
							</view>
						</view>
					</view>

					<view v-if="!activeMessages.length" class="ct-empty">
						<view class="ct-empty-card">
							<view class="ct-empty-glow"></view>
							<view class="ct-empty-ico">
								<uni-icons type="chatbubble" size="22" color="#57D6FF"></uni-icons>
							</view>
							<text class="ct-empty-title">{{ $t('chat.empty') }}</text>
							<text class="ct-empty-desc">{{ $t('chat.emptyDesc') }}</text>
							<view class="ct-empty-cta" @tap="greetLobby">
								<text class="ct-empty-cta-text">{{ $t('chat.quick1') }}</text>
								<uni-icons type="right" size="11" color="#04101C"></uni-icons>
							</view>
						</view>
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

			<!-- 已选图片：先预览再发送（对齐微信——图片和文字合成一条消息） -->
			<view v-if="pendingImage" class="ct-pending">
				<view class="ct-pending-thumb">
					<image class="ct-pending-img" :src="pendingImage.local" mode="aspectFill"></image>
					<view v-if="pendingImage.uploading" class="ct-pending-mask">
						<text class="ct-pending-mask-text">{{ $t('chat.uploading') }}</text>
					</view>
					<view class="ct-pending-remove" @tap.stop="removePendingImage">
						<text class="ct-pending-remove-icon">✕</text>
					</view>
				</view>
				<text class="ct-pending-tip">{{ pendingImage.uploading ? $t('chat.uploading') : $t('chat.imageReadyTip') }}</text>
			</view>

			<view class="ct-input-row">
				<view :class="['ct-emoji-btn', { 'is-on': emojiOpen }]" @tap="toggleEmoji">
					<uni-icons type="chatbubble" size="18" :color="emojiOpen ? '#0B131E' : '#8DAEC5'"></uni-icons>
				</view>
				<view v-if="canSendImage" class="ct-emoji-btn" @tap="chooseImage">
					<uni-icons type="image" size="18" color="#8DAEC5"></uni-icons>
				</view>
				<view class="ct-emoji-btn" @tap="shareBetOrder">
					<uni-icons type="paperclip" size="18" color="#8DAEC5"></uni-icons>
				</view>
				<input
					ref="chatInput"
					v-model="draft"
					class="ct-input"
					type="text"
					:placeholder="pendingImage ? $t('chat.imageCaptionPlaceholder') : $t('chat.placeholder')"
					placeholder-class="ct-input-ph"
					confirm-type="send"
					:cursor-spacing="24"
					@confirm="send"
				/>
				<view :class="['ct-send', { 'is-on': canSend }]" @tap="send">
					<uni-icons type="paperplane" size="16" :color="canSend ? '#0B131E' : '#83919B'"></uni-icons>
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
				<uni-icons type="closeempty" size="20" color="#9FE6F4"></uni-icons>
			</view>
		</view>

		<!-- ── 跟投弹层：在聊天页内直接确认下注，不再跳转到投注页 ── -->
		<view v-if="followView.open" class="ct-fo-mask" @tap="closeFollow" @touchmove.stop.prevent>
			<view class="ct-fo-panel" @tap.stop>
				<view class="ct-fo-head">
					<text class="ct-fo-title">{{ $t('chat.betFollowTitle') }}</text>
					<view class="ct-fo-x" @tap="closeFollow">
						<uni-icons type="closeempty" size="18" color="#83919B"></uni-icons>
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
import { resolveServerAsset } from '@/utils/server-asset.js'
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
	readThreadCache,
	writeThreadCache,
	removeCachedMessage,
	latestScore
} from '@/utils/chat-message-cache.js'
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

/**
 * 聊天图片上限，必须和服务端 ChatUploadController.MAX_BYTES（500KB）保持一致。
 * 这里先量一遍本地文件：手机原图动辄 2~8MB，传上去也一定被拒，
 * 还白白耗玩家流量、等半天才弹提示。
 */
const CHAT_IMAGE_MAX_BYTES = 500 * 1024

/**
 * 图片发送总开关（2026-11-30 按要求先关闭）。
 * 关掉后大厅（Sala general）和群聊的输入区都不再出现图片按钮，
 * 选图 → 上传 → 待发预览整条链路都进不去；别人发来的历史图片消息仍照常渲染和预览。
 * 要恢复只需把这里改回 true，其余逻辑一行都不用动。
 */
const CHAT_IMAGE_ENABLED = false

// 头像配色：按名字做哈希取色，保证同一个人每次进页面颜色一致
const AVATAR_GRADIENTS = [
	'linear-gradient(135deg, #6FB6E9, #3486C1)',
	'linear-gradient(135deg, #6FC3A8, #2C7A62)',
	'linear-gradient(135deg, #7FA8E8, #3C5E9E)',
	'linear-gradient(135deg, #E8907F, #B04C3C)',
	'linear-gradient(135deg, #B48EE0, #6B4A9C)',
	'linear-gradient(135deg, #63A9DB, #2C6C9A)'
]

// WebSocket 目的地（与 game-websocket WsConstant 一致）
const DEST = {
	CHAT_SEND: '/app/chat/send',
	CHAT_ACTION: '/app/chat/action',
	HALL_TOPIC: '/topic/chat/hall/',
	GROUP_TOPIC: '/topic/chat/group/',
	CHAT_ACK: '/user/queue/chat/ack'
}

/**
 * 发言被拒的错误码 → 语言包 key。
 * 服务端只回机器码（CHAT_RATE_TOO_FAST 等），文案全部由前端按当前语言渲染，
 * 避免西语站点被中文/英文兜底文案污染。
 */
const SEND_ERROR_I18N = {
	CHAT_CONTENT_EMPTY: 'chat.errContentEmpty',
	CHAT_PARAM_INVALID: 'chat.errParamInvalid',
	CHAT_GROUP_NOT_FOUND: 'chat.errGroupNotFound',
	CHAT_NOT_IN_GROUP: 'chat.errNotInGroup',
	CHAT_GROUP_ADMIN_ONLY: 'chat.errAdminOnly',
	CHAT_MUTED: 'chat.errMuted',
	CHAT_GUARD_FAILED: 'chat.errGuardFailed',
	CHAT_RATE_TOO_FAST: 'chat.errRateTooFast',
	CHAT_RATE_TOO_MANY: 'chat.errRateTooMany',
	CHAT_RATE_DUPLICATE: 'chat.errRateDuplicate',
	CHAT_GROUP_JOIN_FAILED: 'chat.errJoinFailed',
	CHAT_UNSUPPORTED: 'chat.errFailed',
	CHAT_SEND_FAILED: 'chat.errFailed'
}

function sendErrorKey(code) {
	return SEND_ERROR_I18N[String(code || '')] || 'chat.errFailed'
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
			// 上次成功发出消息的时间：与服务端 1 秒间隔对齐，连点直接忽略（不弹「发言太快」）
			lastSendAt: 0,
			// 在途文本：被服务端拒绝（禁言/太快）时回填输入框，成功则 3 秒后自然过期
			pendingText: '',
			pendingTimer: null,
			// 待发送图片：{ local: 本地预览地址, url: 上传后的 /temp/... , uploading, token }
			// 先预览、下方输入文字，点发送时合成一条「图片+文字」消息（和微信一致）
			pendingImage: null,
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
			// 本地缓存落盘防抖定时器：按会话 key 存，消息密集时不每条都写 storage
			cacheTimers: {},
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
			// 本机已经点过、确定抢完/过期的红包（redpackId → 'empty'|'expired'）。
			// 单独放一份而不是写回消息体：历史增量会整段替换列表，写回消息体会被冲掉。
			gonePacks: {},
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
		// 作为底栏主 tab 进入时不显示返回键；从首页/抽屉 push 进来时保留返回键
		isTabEntry() {
			const meta = (this.$route && this.$route.meta) || {}
			return meta.tab === 'chat'
		},
		activeGroup() {
			if (!this.activeGroupId) return null
			return this.groups.find((item) => String(item.id) === String(this.activeGroupId)) || null
		},
		showGroupsList() {
			return this.tab === 'groups' && !this.activeGroupId
		},
		// 大厅已开放玩家发言（2026-11 起），搜索群列表时不显示输入区
		showComposer() {
			if (this.tab === 'lobby') return !this.searchMode
			return !!this.activeGroupId
		},
		/**
		 * 图片发送权限：总开关 CHAT_IMAGE_ENABLED 关闭时一律不给入口（大厅 + 群聊）。
		 * 开关打开时，大厅和群聊都放开；违规图靠后台删消息 + 禁言兜底。
		 */
		canSendImage() {
			return CHAT_IMAGE_ENABLED && !!this.composerTarget()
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
			return !!this.draft.trim() || !!(this.pendingImage && !this.pendingImage.uploading)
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
		// 离开时把当前会话落盘，下次进来先渲染缓存再增量拉取
		this.saveThreadCache('lobby')
		if (this.activeGroupId) this.saveThreadCache(String(this.activeGroupId))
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
		Object.keys(this.cacheTimers).forEach((k) => clearTimeout(this.cacheTimers[k]))
		if (this.pendingTimer) clearTimeout(this.pendingTimer)
		this.releasePendingLocal()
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
			if (!msg || !msg.type) return
			// 后台删消息：把已经在屏幕上的那条移除，并同步清掉本地缓存
			if (msg.type === 'CHAT_DELETE') {
				this.onMessageDeleted(msg.data || {})
				return
			}
			if (msg.type !== 'CHAT_MESSAGE') return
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
			this.scheduleCacheSave(key)
		},
		onMessageDeleted(d) {
			const id = String(d.id || '')
			if (!id) return
			const key = Number(d.chatType) === 1 ? 'lobby' : String(d.groupId || '')
			const list = this.threads[key]
			if (list && list.length) {
				const idx = list.findIndex((m) => String(m.id) === id)
				if (idx >= 0) list.splice(idx, 1)
			}
			removeCachedMessage(key, id)
		},
		/** 缓存落盘防抖：消息密集时不必每条都写 storage */
		scheduleCacheSave(key) {
			if (!key) return
			if (this.cacheTimers[key]) clearTimeout(this.cacheTimers[key])
			this.cacheTimers[key] = setTimeout(() => {
				delete this.cacheTimers[key]
				this.saveThreadCache(key)
			}, 3000)
		},
		saveThreadCache(key) {
			const list = this.threads[key]
			if (!list || !list.length) return
			// 只存服务端原始对象：名称/时间由页面按当前语言重新渲染
			writeThreadCache(key, list.map((m) => m.raw).filter(Boolean))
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
			if (!msg || !msg.type) return
			const data = msg.data || {}
			// 发言被拒：服务端只回错误码，这里按当前语言弹提示
			if (msg.type === 'CHAT_ERROR') {
				// 被禁言/发太快时把刚才那句放回输入框，别让玩家白打一遍
				if (this.pendingText && !this.draft) this.draft = this.pendingText
				this.pendingText = ''
				uni.showToast({ title: this.$t(sendErrorKey(data.message)), icon: 'none' })
				return
			}
			if (msg.type !== 'CHAT_ACK') return
			const rid = data.requestId
			if (!rid || !this.pending[rid]) return
			const p = this.pending[rid]
			clearTimeout(p.timer)
			delete this.pending[rid]
			if (data.success) p.resolve(data.result)
			else p.reject(new Error(data.message || this.$t('chat.requestFailed')))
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
			const key = 'lobby'
			// 1) 先铺本地缓存：0 请求、秒开，看得见历史
			this.renderCachedThread(key)
			const since = latestScore(readThreadCache(key))
			const params = { limit: 200 }
			// 2) 有缓存就只拉增量（sinceScore 之后的），正常只有 0~几条
			if (since > 0) params.sinceScore = since
			this.request('hallHistory', params).then((list) => {
				this.applyHistory(key, list, !since)
				// 正在看大厅才算读过：按列表里最大的消息 id 推水位（不依赖排序与字段名）
				if (this.tab === 'lobby' && !this.activeGroupId) {
					if (list && list.length) markChatReadFromList('lobby', list)
					this.clearUnread('lobby')
				}
			}).catch(() => {})
		},
		/** 用本地缓存铺满屏幕（不请求服务端），没有缓存返回 false */
		renderCachedThread(key) {
			const cached = readThreadCache(key)
			if (!cached || !cached.length) return false
			const thread = this.ensureThread(key)
			thread.splice(0, thread.length)
			cached.forEach((d) => thread.push(this.toMessage(d, d.id)))
			this.scrollToBottom()
			return true
		},
		/**
		 * 合并服务端历史：replace=true 整段替换（首次无缓存），否则按 id 增量追加去重。
		 * 服务端一律"最新在前"，这里翻成旧→新再 push，保证气泡顺序正确。
		 */
		applyHistory(key, list, replace) {
			if (!list || !list.length) return
			const thread = this.ensureThread(key)
			if (replace) thread.splice(0, thread.length)
			list.slice().reverse().forEach((d) => {
				const mid = d.id || `${Date.now()}-${Math.random()}`
				if (thread.some((x) => String(x.id) === String(mid))) return
				thread.push(this.toMessage(d, mid))
			})
			this.trimThread(key)
			this.scrollToBottom()
			this.saveThreadCache(key)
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
			this.loadedGroups[key] = true
			this.renderCachedThread(key)
			const since = latestScore(readThreadCache(key))
			const params = { groupId, limit: 200 }
			if (since > 0) params.sinceScore = since
			this.request('history', params).then((list) => {
				this.applyHistory(key, list, !since)
				// 正在看这个群：按列表里最大的消息 id 推水位
				if (list && list.length) markChatReadFromList(key, list)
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
			let kind = ['image', 'redpack', 'redpackGrab', 'win', 'bet'].indexOf(richKind) >= 0 ? richKind : 'msg'
			// 服务端只存 /temp/... 相对路径，渲染前补上 API 前缀，否则图片一定 404
			const imageUrl = kind === 'image' ? resolveServerAsset(rich.url || rich.imageUrl || '') : ''
			// 地址缺失的图片消息（被清理的老图）退化成文字，避免渲染出一个空气泡
			if (kind === 'image' && !imageUrl) kind = 'msg'
			return {
				id: forceId || d.id || `${Date.now()}-${Math.random()}`,
				kind,
				self: !!senderId && senderId === myId,
				// 系统播报、管理员一律用前端多语标签，绝不透传服务端文案（服务端可能带中文）
				name: isSystem ? this.$t('chat.systemTag') : (isAdmin ? this.$t('chat.adminTag') : (senderId || d.senderName || '?')),
				role: isSystem ? 'system' : (isAdmin ? 'admin' : 'user'),
				text: typeof content === 'string' ? content : (kind === 'msg' && rich ? (rich.text || '') : ''),
				imageUrl,
				// 图片附带的文字（后台"图片+文字"一条消息发出）
				imageCaption: kind === 'image' ? (rich.text || '') : '',
				redpack: kind === 'redpack' ? rich : null,
				grab: kind === 'redpackGrab' ? rich : null,
				win: kind === 'win' ? rich : null,
				bet: kind === 'bet' ? rich : null,
				rich: rich,
				// 原始服务端消息，落本地缓存时原样存回去（名称/时间在渲染期重新算）
				raw: d,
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
			// 切会话就把待发图片丢掉：否则大厅选的图会被发到群、或发到另一个群
			this.clearPendingImage()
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
			// 换群时丢弃上一个会话里选好的图，避免误发到别的群
			this.clearPendingImage()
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
		greetLobby() {
			this.useQuick(this.quickPhrases[0])
			this.$nextTick(() => {
				const input = this.$refs.chatInput
				if (input && typeof input.focus === 'function') input.focus()
			})
		},
		send() {
			const text = this.draft.trim()
			const image = this.pendingImage
			if (!text && !image) return
			if (!this.ensureLogin()) return
			const target = this.composerTarget()
			if (!target) return

			// 图片模式：图片和文字合成一条消息发出（文字可为空）
			if (image) {
				if (image.uploading || !image.url) {
					uni.showToast({ title: this.$t('chat.uploading'), icon: 'none' })
					return
				}
				if (Date.now() - this.lastSendAt < 1000) return
				const rich = { kind: 'image', url: image.url }
				if (text) rich.text = text
				if (!this.sendRich(rich)) return
				this.clearPendingImage()
				this.draft = ''
				return
			}

			// 服务端限制 1 秒 1 条，这里同步挡一下连点：直接忽略，不给玩家弹「发言太快」
			if (Date.now() - this.lastSendAt < 1000) return
			const ok = wsClient.send(DEST.CHAT_SEND, { chatType: target.chatType, groupId: target.groupId, content: text })
			if (!ok) {
				uni.showToast({ title: this.$t('chat.wsOffline'), icon: 'none' })
				return
			}
			this.lastSendAt = Date.now()
			// 记在途文本：服务端拒绝时回填（正常发出去 3 秒后自然失效）
			this.pendingText = text
			if (this.pendingTimer) clearTimeout(this.pendingTimer)
			this.pendingTimer = setTimeout(() => {
				this.pendingTimer = null
				this.pendingText = ''
			}, 3000)
			this.draft = ''
			this.emojiOpen = false
			// 消息经服务端广播回显，不在此处本地插入，避免重复
		},
		/** 当前会话的发送目标：大厅 chatType=1/groupId=0；群 chatType=2 */
		composerTarget() {
			if (this.tab === 'lobby') return { chatType: 1, groupId: 0 }
			if (!this.activeGroupId) return null
			return { chatType: 2, groupId: this.activeGroupId }
		},
		// ── 图片 ──
		/**
		 * 选图：不直接发出去，先放进输入区预览（这一点和微信一致）。
		 * 选中就开始后台上传（玩家可以在上传期间先打字），点发送时才把
		 * {kind:'image', url, text} 作为一条消息发出去，所以"图片+文字"是同一条。
		 */
		chooseImage() {
			if (!this.canSendImage || !this.composerTarget()) {
				uni.showToast({ title: this.$t('chat.loginRequired'), icon: 'none' })
				return
			}
			if (!this.ensureLogin()) return
			const choose = () => new Promise((resolve, reject) => {
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success: resolve,
					fail: reject
				})
			})
			choose().then((res) => {
				const first = res && res.tempFiles && res.tempFiles[0]
				const paths = (res && res.tempFilePaths) || []
				const path = first ? (first.path || paths[0]) : paths[0]
				if (!path) return
				// 先量大小：超上限当场告诉玩家，别传上去再被拒（H5 的 blob: 预览地址顺手释放）
				const size = first ? Number(first.size || (first.file && first.file.size) || 0) : 0
				if (size > CHAT_IMAGE_MAX_BYTES) {
					if (String(path).indexOf('blob:') === 0 && typeof URL !== 'undefined' && URL.revokeObjectURL) {
						URL.revokeObjectURL(path)
					}
					uni.showToast({ title: this.$t('chat.uploadTooLarge'), icon: 'none' })
					return
				}
				// H5 适配层返回原始 File，上传要用 File；小程序端只有临时路径，保持原行为
				const uploadSource = first && first.file ? first.file : path
				this.setPendingImage(path, uploadSource)
			}).catch((e) => {
				const message = e && e.message
				// 用户取消选图不提示；其余错误按 code 查语言包，绝不直接弹服务端字符串
				if (!message || message === 'chooseImage:cancel') return
				const i18nKey = UPLOAD_ERROR_I18N[e.code] || 'chat.uploadFailed'
				uni.showToast({ title: this.$t(i18nKey), icon: 'none' })
			})
		},
		setPendingImage(localPath, uploadSource) {
			const token = (this.pendingImage ? this.pendingImage.token : 0) + 1
			this.releasePendingLocal()
			this.pendingImage = { local: localPath, url: '', uploading: true, token }
			uploadChatImage(uploadSource).then((data) => {
				// 上传期间玩家可能已经删掉/换了一张，旧结果直接丢弃
				if (!this.pendingImage || this.pendingImage.token !== token) return
				this.pendingImage.uploading = false
				this.pendingImage.url = data && data.url ? data.url : ''
				if (!this.pendingImage.url) this.removePendingImage()
			}).catch((e) => {
				if (!this.pendingImage || this.pendingImage.token !== token) return
				this.removePendingImage()
				const i18nKey = UPLOAD_ERROR_I18N[e && e.code] || 'chat.uploadFailed'
				uni.showToast({ title: this.$t(i18nKey), icon: 'none' })
			})
		},
		removePendingImage() {
			this.clearPendingImage()
		},
		clearPendingImage() {
			this.releasePendingLocal()
			this.pendingImage = null
		},
		/** H5 的 blob: 预览地址要显式释放，否则每选一次图就漏一份内存 */
		releasePendingLocal() {
			const local = this.pendingImage && this.pendingImage.local
			if (local && String(local).indexOf('blob:') === 0 && typeof URL !== 'undefined' && URL.revokeObjectURL) {
				URL.revokeObjectURL(local)
			}
		},
		sendRich(rich) {
			if (!wsClient.isConnected()) {
				uni.showToast({ title: this.$t('chat.wsOffline'), icon: 'none' })
				return false
			}
			const target = this.composerTarget()
			if (!target) {
				uni.showToast({ title: this.$t('chat.loginRequired'), icon: 'none' })
				return false
			}
			wsClient.send(DEST.CHAT_SEND, { chatType: target.chatType, groupId: target.groupId, content: rich })
			// 富消息服务端不占最小间隔，但这条也算"刚说过话"，同步一下本地节流窗口
			this.lastSendAt = Date.now()
			this.emojiOpen = false
			return true
		},
		previewImage(url) {
			if (!url) return
			const urls = this.activeMessages.filter((m) => m.kind === 'image' && m.imageUrl).map((m) => m.imageUrl)
			uni.previewImage({ current: url, urls: urls.length ? urls : [url] })
		},
		// ── 红包 ──
		/**
		 * 专属红包的定向名单（服务端只下发 playerId 数组）。
		 * 老消息没有这个字段：按"公开包"处理，交给抢包接口兜底拒绝，不要凭空锁住。
		 */
		redpackTargets(rp) {
			if (!rp || Number(rp.onlyTarget) !== 1) return []
			const list = rp.targetPlayers || rp.targetPlayerIds || []
			return Array.isArray(list) ? list.map((x) => String(x)) : []
		},
		/** 这个专属红包是不是发给我的：公开包 / 无名单一律放行 */
		isMyRedpack(rp) {
			const list = this.redpackTargets(rp)
			if (!list.length) return true
			const me = this.myPlayerId()
			return !!me && list.indexOf(me) >= 0
		},
		/** 角标文案：专属给 12345 / 专属给 12345 等 3 人 */
		redpackTargetLabel(rp) {
			const list = this.redpackTargets(rp)
			if (!list.length) return this.$t('chat.redpackOnly')
			if (list.length === 1) return this.$t('chat.redpackOnlyTo', { name: list[0] })
			return this.$t('chat.redpackOnlyToMulti', { name: list[0], count: list.length })
		},
		/** 本机记录过终态（抢完/过期）就返回那个状态，否则空串 */
		redpackGoneState(rp) {
			const id = rp && rp.redpackId
			if (!id) return ''
			return this.gonePacks[String(id)] || ''
		},
		/** 底部提示：不能点的卡片就不要再写"点击抢红包"，否则点一下必然弹失败 */
		redpackTip(rp) {
			// 自己点过、已经确定抢完/过期：卡片就地改成终态，不用再点一次才知道
			const gone = this.redpackGoneState(rp)
			if (gone === 'expired') return this.$t('chat.redpackExpired')
			if (gone) return this.$t('chat.redpackFinished')
			if (Number(rp && rp.onlyTarget) === 1 && !this.isMyRedpack(rp)) return this.$t('chat.redpackOnly')
			return this.$t('chat.tapToGrab')
		},
		/** 抢完/过期后就地记住，避免同一张卡反复点、反复弹提示 */
		markRedpackGone(rp, state) {
			const id = rp && rp.redpackId
			if (!id) return
			// 整体替换而不是直接加 key：老版 Vue 对新增属性不做响应
			this.gonePacks = Object.assign({}, this.gonePacks, { [String(id)]: state || 'empty' })
		},
		/**
		 * 取服务端原始错误串。
		 * 请求层会把业务 message 按错误码换成本地化文案（999 → "系统繁忙"），
		 * 机器码只留在 result/response 里，所以必须优先读那两处，否则永远判不出 REDPACK_ONLY_TARGET。
		 */
		rawErrorMessage(e) {
			if (!e) return ''
			const body = e.result || (e.response && e.response.data) || null
			return String((body && body.message) || e.message || '')
		},
		/**
		 * 打开红包（仿微信）：先弹出红色浮层，再请求领取结果。
		 * 成功显示金额，抢光显示"手慢了"，过期/其他错误显示对应文案。
		 */
		grabRedpack(msg) {
			if (!msg || !msg.redpack) return
			if (!this.ensureLogin()) return
			const rp = msg.redpack
			// 专属红包但不是发给我：不开浮层、不发请求，只说明一句
			if (!this.isMyRedpack(rp)) {
				const first = this.redpackTargets(rp)[0] || ''
				uni.showToast({ title: this.$t('chat.redpackNotYours', { name: first }), icon: 'none' })
				return
			}
			// 已经点过并且确定抢完/过期：这张卡不再发请求
			const gone = this.redpackGoneState(rp)
			if (gone) {
				uni.showToast({
					title: this.$t(gone === 'expired' ? 'chat.redpackExpired' : 'chat.redpackFinished'),
					icon: 'none'
				})
				return
			}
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
				// 必须读原始串：请求层已经把业务 message 换成本地化文案了
				const raw = this.rawErrorMessage(e)
				const code = String(raw || '').toUpperCase()
				// 服务端回机器码优先判断；后面的英文长句正则只是兼容旧版 game-business
				if (code.indexOf('REDPACK_ONLY_TARGET') >= 0 || /exclusive/i.test(raw)) {
					// 专属红包：名单外的玩家点开只提示，不给"手慢了"这种误导文案
					v.state = 'error'
					v.message = this.$t('chat.redpackOnlyTarget')
				} else if (code.indexOf('REDPACK_EXPIRED') >= 0 || /过期|expire/i.test(raw)) {
					v.state = 'expired'
					v.message = this.$t('chat.redpackExpired')
					this.markRedpackGone(rp, 'expired')
				} else if (code.indexOf('REDPACK_EMPTY') >= 0 || /抢完|派完|已结束|claimed|ended|exhaust|gone|agotado/i.test(raw)) {
					// 抢完了 / 已被撤下：这是"手慢了"，不是系统故障，绝不能说成失败
					v.state = 'empty'
					v.message = this.$t('chat.redpackEmpty')
					this.markRedpackGone(rp, 'empty')
				} else if (code.indexOf('REDPACK_ALREADY') >= 0 || /already/i.test(raw)) {
					// 并发下唯一键兜底：其实这个人已经领过，只是幂等查询没赶上
					v.state = 'empty'
					v.message = this.$t('chat.redpackGrabbed')
				} else {
					// 其余错误（断线、超时等）统一用本地化文案，避免多语言界面里冒中文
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
		// 大厅也支持晒单（开放大厅发言的初衷之一就是别太冷清）；
		// 跟投走页内弹层确认下注，与群/大厅无关，所以两种会话都能用。
		shareBetOrder() {
			if (!this.composerTarget()) {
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
		/* 聊天大厅已提升为底栏主 tab：输入栏要抬高，避开固定导航 + 中央凸起 */
		padding-bottom: calc(200rpx + env(safe-area-inset-bottom));
		background: #080B14;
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
			radial-gradient(120% 40% at 50% -6%, rgba(87, 214, 255, 0.16) 0%, rgba(87, 214, 255, 0.05) 38%, rgba(8, 11, 20, 0) 72%),
			linear-gradient(180deg, #101A2E 0%, #080B14 42%, #05070D 100%);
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
		border: 1rpx solid rgba(83, 164, 221, 0.24);
		border-radius: 50%;
		background: rgba(83, 164, 221, 0.1);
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
		color: #D5EDF2;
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
		color: #8FB4C8;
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
		border: 1rpx solid rgba(125, 221, 255, 0.16);
		border-radius: 20rpx;
		background: rgba(16, 26, 46, 0.78);
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.04);
	}

	.ct-tab {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		height: 68rpx;
		border: 1rpx solid transparent;
		border-radius: 15rpx;
	}

	.ct-tab.is-on {
		border-color: rgba(125, 221, 255, 0.42);
		background: linear-gradient(135deg, rgba(87, 214, 255, 0.24), rgba(76, 125, 255, 0.2));
		box-shadow: 0 4rpx 14rpx rgba(87, 214, 255, 0.14);
	}

	.ct-tab-text {
		color: #8296B2;
		font-size: 25rpx;
		font-weight: 600;
		line-height: 1;
	}

	.ct-tab.is-on .ct-tab-text {
		color: #CFF3FF;
		font-weight: 800;
	}

	.ct-tab-badge {
		min-width: 30rpx;
		margin-left: 8rpx;
		padding: 0 8rpx;
		border-radius: 15rpx;
		color: #53A4DD;
		font-size: 19rpx;
		font-weight: 800;
		line-height: 30rpx;
		text-align: center;
		background: rgba(83, 164, 221, 0.16);
	}

	.ct-tab.is-on .ct-tab-badge {
		color: #CFF3FF;
		background: rgba(125, 221, 255, 0.18);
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
		border: 1rpx solid rgba(125, 221, 255, 0.18);
		border-left: 4rpx solid #57D6FF;
		border-radius: 14rpx;
		background: linear-gradient(90deg, rgba(87, 214, 255, 0.1), rgba(87, 214, 255, 0.03));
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
		color: #AFCBDD;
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
		color: #6D767D;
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
		background: rgba(83, 164, 221, 0.1);
	}

	.ct-sys-text {
		margin-left: 10rpx;
		color: #8FA9BC;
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
		box-shadow: 0 0 0 2rpx rgba(83, 164, 221, 0.85);
	}

	.ct-ava.is-lg {
		width: 92rpx;
		height: 92rpx;
	}

	.ct-ava-text {
		color: rgba(10, 13, 18, 0.92);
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
		color: #96A4AE;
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
		color: #0B131E;
		background: linear-gradient(180deg, #6BDBF1, #4496D1);
	}

	.ct-role.is-vip {
		color: #6FB6E9;
		background: rgba(83, 164, 221, 0.14);
	}

	.ct-bubble {
		max-width: 100%;
		padding: 16rpx 22rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		border-radius: 6rpx 20rpx 20rpx 20rpx;
		background: rgba(255, 255, 255, 0.062);
	}

	.ct-bubble.is-admin {
		border-color: rgba(83, 164, 221, 0.3);
		background: rgba(83, 164, 221, 0.1);
	}

	.ct-bubble.is-self {
		border-color: rgba(113, 215, 236, 0.4);
		border-radius: 20rpx 6rpx 20rpx 20rpx;
		background: linear-gradient(180deg, #6AD8EE, #4699D4);
	}

	.ct-bubble-text {
		color: #D1E4E8;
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

	/* 图片下方的说明文字：跟气泡文字同字号，图片和文字组成一条消息 */
	.ct-bubble-caption {
		display: block;
		margin-top: 8rpx;
		padding: 0 4rpx;
		color: #D1E4E8;
		font-size: 26rpx;
		line-height: 1.48;
		word-break: break-word;
	}

	.ct-bubble.is-self .ct-bubble-caption {
		color: #0C131C;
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
		background: linear-gradient(180deg, #45A5E9 0%, #369AE2 100%);
		box-shadow: 0 4rpx 12rpx rgba(17, 90, 143, 0.2);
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
		background: #51ADEE;
		box-shadow: 0 0 0 2rpx rgba(255, 255, 255, 0.25);
	}
	.ct-redpack-fu {
		color: #B3261E;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1;
	}
	.ct-redpack-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}
	.ct-redpack-greet {
		flex: 1;
		min-width: 0;
		color: #FFFFFF;
		font-size: 27rpx;
		font-weight: 600;
		line-height: 1.35;
	}
	/* 专属红包角标：和信封同色系的小胶囊，不抢祝福语的视觉焦点 */
	.ct-redpack-only {
		align-self: flex-start;
		max-width: 100%;
		padding: 2rpx 12rpx;
		border-radius: 20rpx;
		background: rgba(150, 32, 18, 0.32);
		color: #C9F5FE;
		font-size: 19rpx;
		line-height: 1.5;
	}
	.ct-redpack-tip {
		color: rgba(255, 255, 255, 0.82);
		font-size: 20rpx;
		line-height: 1.2;
	}
	/* 不是发给我的专属红包：压暗并去掉"可点"的手感，但仍然看得见（大厅里别人也知道发生了什么事） */
	.ct-redpack.is-locked {
		opacity: 0.55;
		box-shadow: none;
		border: 1rpx solid rgba(255, 255, 255, 0.12);
	}
	.ct-redpack.is-locked .ct-redpack-greet {
		color: rgba(255, 255, 255, 0.85);
	}
	.ct-redpack-grab {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 10rpx 16rpx;
		border-radius: 20rpx;
		background: rgba(83, 164, 221, 0.12);
	}
	.ct-redpack-grab-text {
		color: #53A4DD;
		font-size: 22rpx;
	}

	/* 中奖播报 */
	.ct-win-msg {
		display: flex;
		align-items: center;
		gap: 10rpx;
		padding: 12rpx 18rpx;
		border: 1rpx solid rgba(83, 164, 221, 0.35);
		border-radius: 12rpx;
		background: linear-gradient(90deg, rgba(83, 164, 221, 0.18), rgba(83, 164, 221, 0.05));
	}
	.ct-win-ico {
		font-size: 30rpx;
	}
	.ct-win-text {
		color: #83DAEC;
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	/* 注单分享卡片 */
	.ct-bet-card {
		width: 380rpx;
		max-width: 100%;
		padding: 18rpx 20rpx;
		border: 1rpx solid rgba(113, 215, 236, 0.35);
		border-radius: 12rpx;
		background: linear-gradient(160deg, rgba(113, 215, 236, 0.16), rgba(7, 8, 11, 0.4));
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
		color: #71D7EC;
		font-size: 24rpx;
		font-weight: 700;
	}
	.ct-bet-summary {
		display: block;
		margin: 12rpx 0;
		color: #D1E4E8;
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
		color: #83919B;
		font-size: 20rpx;
		line-height: 1.4;
	}
	.ct-bet-follow {
		flex-shrink: 0;
		color: #0B131E;
		background: #53A4DD;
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
		border: 1rpx solid rgba(113, 215, 236, 0.28);
		border-radius: 20rpx;
		background: linear-gradient(180deg, #1C1C20 0%, #131C2E 100%);
		box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.5);
	}

	.ct-fo-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.ct-fo-title {
		color: #71D7EC;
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
		border: 1rpx solid rgba(113, 215, 236, 0.2);
		border-radius: 14rpx;
		background: rgba(113, 215, 236, 0.08);
	}

	.ct-fo-mode-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.ct-fo-mode-name {
		color: #71D7EC;
		font-size: 26rpx;
		font-weight: 700;
	}

	.ct-fo-nums {
		color: #D1E4E8;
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
		color: #83919B;
		font-size: 24rpx;
	}

	.ct-fo-value {
		color: #D1E4E8;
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
		color: #83919B;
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
		color: #71D7EC;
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
		color: #71D7EC;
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
		color: #0B131E;
		font-size: 30rpx;
		font-weight: 800;
		background: linear-gradient(180deg, #7EDEF1, #479CD8);
	}

	.ct-fo-submit.is-off {
		opacity: 0.45;
	}

	.ct-bubble.is-self .ct-bubble-text {
		color: #0C131C;
		font-weight: 500;
	}

	.ct-msg-time {
		margin-top: 6rpx;
		color: #545C61;
		font-size: 18rpx;
		line-height: 1.2;
	}

	/* 空态：做成一张有呼吸感的引导卡，而不是孤零零一个图标 */
	.ct-empty {
		display: flex;
		justify-content: center;
		padding: 110rpx 0 40rpx;
	}

	.ct-empty-card {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 76%;
		padding: 46rpx 30rpx 40rpx;
		overflow: hidden;
		border: 1rpx solid rgba(125, 221, 255, 0.18);
		border-radius: 28rpx;
		background: linear-gradient(180deg, rgba(27, 44, 73, 0.72), rgba(16, 26, 46, 0.5));
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.06), 0 18rpx 40rpx rgba(2, 8, 20, 0.35);
	}

	.ct-empty-glow {
		position: absolute;
		top: -120rpx;
		left: 50%;
		width: 320rpx;
		height: 320rpx;
		transform: translateX(-50%);
		border-radius: 50%;
		background: radial-gradient(circle, rgba(87, 214, 255, 0.18), transparent 70%);
		pointer-events: none;
	}

	.ct-empty-ico {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 96rpx;
		height: 96rpx;
		margin-bottom: 22rpx;
		border: 1rpx solid rgba(125, 221, 255, 0.38);
		border-radius: 50%;
		background: rgba(87, 214, 255, 0.12);
		box-shadow: 0 0 28rpx rgba(87, 214, 255, 0.18);
	}

	.ct-empty-title {
		position: relative;
		color: #E8F4FF;
		font-size: 28rpx;
		font-weight: 700;
	}

	.ct-empty-desc {
		position: relative;
		margin-top: 10rpx;
		color: #8FB4C8;
		font-size: 22rpx;
	}

	.ct-empty-cta {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		height: 60rpx;
		margin-top: 30rpx;
		padding: 0 26rpx;
		border: 1rpx solid rgba(125, 221, 255, 0.38);
		border-radius: 30rpx;
		background: linear-gradient(135deg, #7DE3FF, #4C7DFF);
		box-shadow: 0 6rpx 16rpx rgba(76, 125, 255, 0.22);
	}

	.ct-empty-cta-text {
		color: #04101C;
		font-size: 22rpx;
		font-weight: 800;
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
		border: 1rpx solid rgba(83, 164, 221, 0.16);
		border-radius: 20rpx;
		background: linear-gradient(135deg, rgba(83, 164, 221, 0.13), rgba(83, 164, 221, 0.03));
	}

	.ct-groups-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 76rpx;
		height: 76rpx;
		border-radius: 22rpx;
		background: linear-gradient(180deg, #6BDBF1, #4496D1);
	}

	.ct-groups-hero-copy {
		display: flex;
		flex-direction: column;
		flex: 1;
		margin-left: 18rpx;
	}

	.ct-groups-title {
		color: #C2E5EC;
		font-size: 27rpx;
		font-weight: 700;
		line-height: 1.3;
	}

	.ct-groups-desc {
		margin-top: 6rpx;
		color: #7F8E99;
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
		border: 1rpx solid rgba(83, 164, 221, 0.16);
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
		color: #C2E5EC;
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
		background: linear-gradient(135deg, #6BDBF1, #4496D1);
		border-radius: 30rpx;
	}

	.ct-group-search-btn-text {
		color: #0B131E;
		font-size: 21rpx;
		font-weight: 700;
	}

	.ct-search-hint {
		display: block;
		margin: -8rpx 0 16rpx;
		color: #53A4DD;
		font-size: 20rpx;
		text-align: right;
	}

	.ct-groups-empty {
		display: block;
		margin: 24rpx 0 12rpx;
		color: #83919B;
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
		color: #CCE7ED;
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
		color: #839EB1;
		font-size: 21rpx;
	}

	.ct-group-sep {
		margin: 0 6rpx;
		color: #4D555B;
		font-size: 21rpx;
	}

	.ct-group-members {
		color: #6D767D;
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
		background: linear-gradient(180deg, #6BDBF1, #4496D1);
		box-shadow: 0 6rpx 14rpx rgba(68, 150, 209, 0.24);
	}

	.ct-join.is-joined {
		border: 1rpx solid rgba(83, 164, 221, 0.34);
		background: rgba(83, 164, 221, 0.12);
		box-shadow: none;
	}

	.ct-join-text {
		color: #0B131E;
		font-size: 23rpx;
		font-weight: 800;
		line-height: 1;
	}

	.ct-join.is-joined .ct-join-text {
		color: #53A4DD;
	}

	.ct-group-desc {
		margin-top: 14rpx;
		color: #78828A;
		font-size: 22rpx;
		line-height: 1.5;
	}

	.ct-groups-foot {
		display: block;
		padding: 6rpx 4rpx 0;
		color: #545C61;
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
		color: #53A4DD;
		font-size: 21rpx;
	}

	.ct-room-name {
		flex: 1;
		overflow: hidden;
		color: #C9E5EB;
		font-size: 24rpx;
		font-weight: 600;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.ct-room-meta {
		flex: none;
		margin-left: 10rpx;
		color: #6D767D;
		font-size: 20rpx;
	}

	/* ── 输入区 ── */
	.ct-composer {
		position: relative;
		z-index: 4;
		flex: none;
		box-sizing: border-box;
		padding: 12rpx 20rpx 0;
		border-top: 1rpx solid rgba(125, 221, 255, 0.14);
		background: rgba(11, 20, 37, 0.94);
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
		border: 1rpx solid rgba(125, 221, 255, 0.18);
		border-radius: 26rpx;
		background: rgba(125, 221, 255, 0.08);
	}

	.ct-quick-text {
		color: #A9C7D9;
		font-size: 21rpx;
		line-height: 1.2;
	}

	/* 已选图片预览条：缩略图 + 右上角删除，文案提示可在下方补文字 */
	.ct-pending {
		display: flex;
		align-items: center;
		gap: 16rpx;
		margin-bottom: 12rpx;
		padding: 10rpx 12rpx;
		border: 1rpx solid rgba(83, 164, 221, 0.22);
		border-radius: 16rpx;
		background: rgba(83, 164, 221, 0.08);
	}

	.ct-pending-thumb {
		position: relative;
		flex: none;
		width: 96rpx;
		height: 96rpx;
		border-radius: 12rpx;
		overflow: hidden;
		background: rgba(0, 0, 0, 0.35);
	}

	.ct-pending-img {
		display: block;
		width: 96rpx;
		height: 96rpx;
	}

	.ct-pending-mask {
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(0, 0, 0, 0.55);
	}

	.ct-pending-mask-text {
		color: #C8EAF0;
		font-size: 17rpx;
		line-height: 1.2;
		text-align: center;
	}

	.ct-pending-remove {
		position: absolute;
		top: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		border-bottom-left-radius: 12rpx;
		background: rgba(0, 0, 0, 0.62);
	}

	.ct-pending-remove-icon {
		color: #FFFFFF;
		font-size: 20rpx;
		line-height: 1;
	}

	.ct-pending-tip {
		flex: 1;
		color: #8DAEC5;
		font-size: 21rpx;
		line-height: 1.4;
	}

	.ct-emoji {
		display: flex;
		flex-wrap: wrap;
		box-sizing: border-box;
		margin-bottom: 10rpx;
		padding: 14rpx 10rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.035);	}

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
		border: 1rpx solid rgba(125, 221, 255, 0.18);
		border-radius: 50%;
		background: rgba(125, 221, 255, 0.06);
	}

	.ct-emoji-btn.is-on {
		border-color: rgba(125, 221, 255, 0.4);
		background: rgba(87, 214, 255, 0.2);
	}

	.ct-input {
		flex: 1;
		box-sizing: border-box;
		height: 76rpx;
		min-width: 0;
		padding: 0 24rpx;
		border: 1rpx solid rgba(125, 221, 255, 0.18);
		outline: none;
		border-radius: 38rpx;
		color: #E8F4FF;
		font-size: 26rpx;
		line-height: 76rpx;
		background: rgba(16, 26, 46, 0.86);
	}

	.ct-input ::v-deep .uni-input-wrapper,
	.ct-input ::v-deep .uni-input-input {
		border: none;
		outline: none;
		background: transparent;
	}

	.ct-input-ph {
		color: #7791AE;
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
		border: 1rpx solid rgba(125, 221, 255, 0.22);
		border-radius: 50%;
		background: rgba(125, 221, 255, 0.08);
	}

	.ct-send.is-on {
		border-color: transparent;
		background: linear-gradient(135deg, #7DE3FF, #4C7DFF);
		box-shadow: 0 6rpx 16rpx rgba(76, 125, 255, 0.26);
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
		color: #0B131E;
		font-size: 24rpx;
		font-weight: 700;
	}

	.ct-rp-from {
		flex: 1;
		min-width: 0;
		margin-left: 14rpx;
		color: rgba(215, 247, 254, 0.88);
		font-size: 22rpx;
		line-height: 1.4;
	}

	.ct-rp-greet {
		margin-top: 26rpx;
		color: #DBF8FE;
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
		color: #DBF8FE;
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
		color: rgba(215, 247, 254, 0.82);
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
		color: #CFF6FE;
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
		border: 2rpx solid rgba(159, 230, 244, 0.55);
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
