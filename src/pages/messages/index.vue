<template>
	<view class="messages-page">
		<!-- 参考 messages.html：深灰平卡 / 6% 细白边 / 圆角 / 柔金 #e5b84b。
		     类名统一用 ms-* 命名空间：theme.css 里 html .page-header 会套 tanchuang.webp
		     金框、.back-btn 会刷金环，.retry-btn / .read-all-btn 会命中全站按钮皮肤，
		     那些规则带 !important，scoped 样式压不过。 -->
		<view class="ms-header">
			<button class="ms-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#e5b84b"></uni-icons>
			</button>
			<view class="ms-header-copy">
				<text class="ms-title">{{ $t('messages.title') }}</text>
				<text class="ms-sub">{{ $t('messages.desc', { count: safeUnreadCount }) }}</text>
			</view>
			<button v-if="unreadCount > 0" class="ms-read-all" @tap="readAll">{{ $t('messages.readAll') }}</button>
		</view>

		<scroll-view
			scroll-y
			class="ms-scroll"
			lower-threshold="120"
			@scrolltolower="loadMore"
		>
			<view class="ms-content">
				<!-- 分类筛选：设计稿为 4 等分胶囊栅格 -->
				<view class="ms-tabs">
					<view
						v-for="tab in tabs"
						:key="tab.key"
						:class="['ms-tab', { active: activeType === tab.value }]"
						@tap="changeType(tab.value)"
					>
						<text>{{ tab.label }}</text>
					</view>
				</view>

				<view v-if="loading && list.length === 0" class="ms-skeleton-list">
					<view v-for="i in 6" :key="i" class="ms-skeleton-card shimmer"></view>
				</view>

				<view v-else-if="list.length === 0" class="ms-empty">
					<view class="ms-bell">
						<uni-icons type="notification" size="26" color="#e5b84b"></uni-icons>
					</view>
					<text class="ms-empty-title">{{ $t('messages.empty') }}</text>
					<text class="ms-empty-desc">{{ $t('messages.emptyDesc') }}</text>
					<button class="ms-retry" @tap="refreshList">{{ $t('common.retry') }}</button>
				</view>

				<view v-else class="ms-list">
					<view
						v-for="(item, index) in displayList"
						:key="item.id || index"
						:class="['ms-card', { 'is-read': item.read }]"
						:style="getEnterStyle(index)"
						@tap="openNotice(item)"
					>
						<view class="ms-card-icon">
							<uni-icons :type="item.icon" size="17" color="#e5b84b"></uni-icons>
						</view>
						<view class="ms-card-main">
							<view class="ms-card-top">
								<view class="ms-card-title-wrap">
									<text v-if="!item.read" class="ms-dot"></text>
									<text class="ms-card-title">{{ item.title }}</text>
								</view>
								<text class="ms-time">{{ item.timeText }}</text>
							</view>
							<text class="ms-preview">{{ item.preview }}</text>
						</view>
					</view>

					<view class="ms-load-state">
						<text v-if="loading">{{ $t('messages.loading') }}</text>
						<text v-else-if="finished">{{ $t('messages.noMore') }}</text>
						<text v-else>{{ $t('messages.pullMore') }}</text>
					</view>
				</view>

				<view class="ms-bottom-pad"></view>
			</view>
		</scroll-view>

		<!-- 详情弹窗沿用同一套深灰平卡语言 -->
		<view v-if="detailVisible" class="ms-mask" @tap.stop="closeDetail">
			<view class="ms-modal" @tap.stop>
				<view class="ms-modal-head">
					<view class="ms-modal-head-copy">
						<text class="ms-modal-title">{{ activeNotice.title }}</text>
						<view class="ms-modal-sub">
							<text class="ms-modal-type">{{ activeNotice.typeLabel }}</text>
							<text class="ms-modal-sep">·</text>
							<text>{{ activeNotice.timeText }}</text>
						</view>
					</view>
					<button class="ms-modal-close" @tap="closeDetail">
						<uni-icons type="closeempty" size="18" color="#8e8e93"></uni-icons>
					</button>
				</view>
				<scroll-view scroll-y class="ms-modal-body" :show-scrollbar="false">
					<rich-text
						v-if="activeNotice.contentHtml"
						class="ms-modal-content"
						:nodes="activeNotice.contentHtml"
					></rich-text>
					<text v-else class="ms-modal-content is-empty">{{ $t('messages.noContent') }}</text>
				</scroll-view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getPlayEmailList, getPlayNotReadEmailNum, editAll, editById } from '@/api/announcement.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { navigateBackWithProgress } from '@/utils/route-progress.js'
	import { sanitizeRichText } from '@/utils/safe-content.js'

	const NOTICE_TYPES = {
		1: { key: 'announcement', labelKey: 'messages.types.announcement', icon: 'sound' },
		2: { key: 'system', labelKey: 'messages.types.system', icon: 'gear-filled' },
		3: { key: 'mail', labelKey: 'messages.types.mail', icon: 'email-filled' }
	}

	export default {
		name: 'MessagesPage',
		data() {
			return {
				activeType: null,
				pageNo: 1,
				pageSize: 10,
				total: 0,
				list: [],
				loading: false,
				finished: false,
				unreadCount: 0,
				detailVisible: false,
				activeNotice: {}
			}
		},
		computed: {
			tabs() {
				return [
					{ key: 'all', value: null, label: this.$t('messages.tabs.all') },
					{ key: 'announcement', value: 1, label: this.$t('messages.tabs.announcement') },
					{ key: 'system', value: 2, label: this.$t('messages.tabs.system') },
					{ key: 'mail', value: 3, label: this.$t('messages.tabs.mail') }
				]
			},
			displayList() {
				return this.list.map((item) => this.normalizeNotice(item))
			},
			safeUnreadCount() {
				const count = Number(this.unreadCount)
				return Number.isFinite(count) ? count : 0
			}
		},
		created() {
			this.bootMessages()
		},
		onLoad() {
			this.bootMessages()
		},
		onShow() {
			this.bootMessages()
		},
		methods: {
			goBack() {
				navigateBackWithProgress({ fallbackUrl: '/home' })
			},
			changeType(type) {
				if (this.activeType === type) return
				this.activeType = type
				this.refreshList()
			},
			bootMessages() {
				// announcementSend 全部接口都没有 @PassToken
				if (!isLoggedIn(getAuthSession())) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						requireLoginOrLeave()
					}
					return
				}
				this._loginGateShown = false
				this.refreshUnreadCount()
				this.refreshList()
			},
			async refreshUnreadCount() {
				if (!isLoggedIn(getAuthSession())) return
				try {
					this.unreadCount = await getPlayNotReadEmailNum()
				} catch (error) {
					this.unreadCount = 0
				}
			},
			refreshList() {
				if (!isLoggedIn(getAuthSession())) return
				this.pageNo = 1
				this.finished = false
				return this.loadList(true)
			},
			loadMore() {
				if (this.loading || this.finished) return
				this.pageNo += 1
				this.loadList(false)
			},
			async loadList(reset) {
				if (this.loading) return
				this.loading = true
				try {
					const page = await getPlayEmailList({
						pageNo: this.pageNo,
						pageSize: this.pageSize,
						type: this.activeType
					})
					const records = page.records || []
					this.total = Number(page.total || 0)
					this.list = reset ? records : this.list.concat(records)
					const pages = Number(page.pages || 0)
					this.finished = pages > 0 ? this.pageNo >= pages : this.list.length >= this.total
				} catch (error) {
					if (!reset && this.pageNo > 1) this.pageNo -= 1
					uni.showToast({
						title: (error && error.message) || this.$t('messages.loadFail'),
						icon: 'none'
					})
				} finally {
					this.loading = false
				}
			},
			async readAll() {
				try {
					await editAll()
					this.list = this.list.map((item) => ({ ...item, read: true, isRead: true, readStatus: 1 }))
					this.unreadCount = 0
					uni.$emit('messages:updated')
					uni.showToast({ title: this.$t('messages.readAllDone'), icon: 'none' })
				} catch (error) {
					uni.showToast({
						title: (error && error.message) || this.$t('messages.readFail'),
						icon: 'none'
					})
				}
			},
			async openNotice(item) {
				const normalized = this.normalizeNotice(item)
				this.activeNotice = normalized
				this.detailVisible = true
				if (normalized.read || !normalized.id) return
				try {
					await editById(normalized.id)
					this.list = this.list.map((notice) => {
						const noticeId = this.getNoticeId(notice)
						return noticeId === normalized.id ? { ...notice, read: true, isRead: true, readStatus: 1 } : notice
					})
					this.unreadCount = Math.max(0, Number(this.unreadCount || 0) - 1)
					uni.$emit('messages:updated')
				} catch (error) {}
			},
			closeDetail() {
				this.detailVisible = false
				this.activeNotice = {}
			},
			normalizeNotice(item) {
				const type = Number(item && (item.type || item.noticeType || item.emailType || item.announcementType))
				const meta = NOTICE_TYPES[type] || NOTICE_TYPES[3]
				const title = this.pickText(item, [
					'title',
					'noticeTitle',
					'emailTitle',
					'announcementTitle',
					'noticeName',
					'emailName',
					'name',
					'subject'
				]) || this.$t('messages.defaultTitle')
				const content = this.pickText(item, [
					'content',
					'summary',
					'noticeContent',
					'emailContent',
					'announcementContent',
					'message',
					'noticeMessage',
					'emailMessage',
					'msg',
					'text',
					'body',
					'html',
					'remark',
					'remarks',
					'description',
					'desc'
				]) || this.pickFallbackContent(item, title)
				const read = this.isNoticeRead(item)
				const time = this.pickText(item, ['time', 'createTime', 'create_time', 'sendTime', 'send_time', 'updateTime'])
				return {
					...(item || {}),
					id: this.getNoticeId(item),
					type,
					typeKey: meta.key,
					typeLabel: this.$t(meta.labelKey),
					icon: meta.icon,
					title,
					content,
					contentHtml: this.buildContentHtml(content),
					preview: this.stripHtml(content) || this.$t('messages.noContent'),
					read,
					timeText: this.formatTime(time)
				}
			},
			getNoticeId(item) {
				return item && (item.id || item.noticeId || item.emailId)
			},
			pickText(item, keys) {
				for (const key of keys) {
					const value = item && item[key]
					if (value != null && String(value).trim()) return String(value).trim()
				}
				return ''
			},
			pickFallbackContent(item, title) {
				if (!item || typeof item !== 'object') return ''
				const skipKeys = new Set(['id', 'type', 'noticeType', 'emailType', 'announcementType', 'isRead', 'readStatus', 'status'])
				return Object.keys(item)
					.filter((key) => !skipKeys.has(key))
					.map((key) => item[key])
					.filter((value) => typeof value === 'string' && value.trim() && value.trim() !== title)
					.sort((a, b) => String(b).length - String(a).length)[0] || ''
			},
			isNoticeRead(item) {
				const value = item && (
					item.read != null
						? item.read
						: (item.isRead != null ? item.isRead : (item.readStatus != null ? item.readStatus : item.status))
				)
				if (typeof value === 'boolean') return value
				const number = Number(value)
				if (Number.isFinite(number)) return number === 1
				return String(value || '').toLowerCase() === 'read'
			},
			stripHtml(value) {
				return String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
			},
			buildContentHtml(value) {
				return sanitizeRichText(value)
			},
			formatTime(value) {
				const text = String(value || '').trim()
				if (!text) return ''
				const normalized = text.replace('T', ' ')
				return normalized.length > 16 ? normalized.slice(0, 16) : normalized
			},
			getEnterStyle(index) {
				const delay = Math.min(index, 12) * 34
				return `animation-delay:${delay}ms`
			}
		}
	}
</script>

<style>
	page { background: transparent; }

	/* 参考 messages.html：纯 #111111 页面底，去掉旧的黑金径向光晕。
	   theme.css 的 html .page-bg.page-bg / html[data-theme='light'] .messages-page
	   会用 !important 给页面铺金色渐变，这里用双写类名把特异性抬上去。 */
	html .messages-page.messages-page,
	html[data-theme='light'] .messages-page.messages-page {
		background-color: #111111 !important;
		background-image: none !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
	}

	/* rich-text 渲染出的子节点不带 scoped 属性，正文颜色只能在这里兜底 */
	html .ms-modal-content,
	html .ms-modal-content p,
	html .ms-modal-content div,
	html .ms-modal-content span {
		color: #d1d1d6;
	}
</style>

<style scoped>
	/* =====================================================================
	 * 参考 messages.html：#111111 底 / #1c1c1e 平卡 / 6% 细白边 / 圆角 / 柔金 #e5b84b
	 * 尺寸直接沿用设计稿 px，不用 rpx，避免在 390 屏上整体放大走形。
	 * ms-* 命名空间绕开 theme.css 中 .page-header 金框、.back-btn 金环、
	 * .retry-btn / .read-all-btn 全站按钮皮肤等 !important 规则。
	 * ===================================================================== */
	.messages-page {
		position: relative;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background-color: #111111;
		color: #ffffff;
	}

	/* uni-app H5 的 button 自带 UA 样式与 ::after 边框，先清干净 */
	button {
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}
	button::after { display: none; }

	/* ─── 固定顶部 header：36px 圆键 + 18px 白标题 + 12px 灰副标题 ─── */
	.ms-header {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		padding: calc(env(safe-area-inset-top) + 16px) 14px 14px;
		background-color: #111111;
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
	}

	.ms-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 50%;
		background-color: #1c1c1e;
		color: #e5b84b;
		transition: transform 0.15s ease;
	}

	.ms-back:active { transform: scale(0.92); }

	.ms-header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.ms-title {
		display: block;
		color: #ffffff;
		font-size: 18px;
		font-weight: 700;
		line-height: 1.25;
	}

	.ms-sub {
		display: block;
		margin-top: 2px;
		color: #8e8e93;
		font-size: 12px;
		font-weight: 400;
		line-height: 1.3;
	}

	.ms-read-all {
		flex-shrink: 0;
		padding: 6px 8px;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: #8e8e93;
		font-size: 12px;
		font-weight: 400;
	}

	.ms-read-all:active { color: #e5b84b; }

	/* ─── 滚动区域 ─── */
	.ms-scroll {
		position: relative;
		z-index: 1;
		height: 100%;
		background: transparent;
	}

	.ms-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 430px;
		margin: 0 auto;
		padding: calc(env(safe-area-inset-top) + 78px) 14px 32px;
	}

	/* ─── 分类胶囊：4 等分栅格 ─── */
	.ms-tabs {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 8px;
		margin-bottom: 16px;
	}

	.ms-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: 34px;
		padding: 0 4px;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 17px;
		background-color: #1c1c1e;
		color: #8e8e93;
		font-size: 13px;
		font-weight: 600;
		text-align: center;
		white-space: nowrap;
		text-overflow: ellipsis;
		transition: all 0.2s ease;
	}

	.ms-tab text,
	.ms-tab span {
		overflow: hidden;
		color: inherit;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ms-tab.active {
		border-color: #e5b84b;
		background: linear-gradient(180deg, #2b2518 0%, #1d1a14 100%);
		color: #e5b84b;
		box-shadow: 0 0 10px rgba(229, 184, 75, 0.14);
	}

	/* ─── 骨架屏 ─── */
	.ms-skeleton-list,
	.ms-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.ms-skeleton-card {
		box-sizing: border-box;
		height: 76px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background-color: #1c1c1e;
	}

	.shimmer { position: relative; overflow: hidden; }

	.shimmer::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.04), transparent);
		transform: translateX(-100%);
		animation: msShimmer 1.35s infinite;
	}

	/* ─── 空状态 ─── */
	.ms-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 64px 20px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 16px;
		background-color: #1c1c1e;
		text-align: center;
	}

	.ms-bell {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 60px;
		height: 60px;
		margin-bottom: 16px;
		border-radius: 50%;
		background-color: rgba(229, 184, 75, 0.14);
		color: #e5b84b;
	}

	.ms-empty-title {
		margin-bottom: 6px;
		color: #ffffff;
		font-size: 15.5px;
		font-weight: 700;
	}

	.ms-empty-desc {
		margin-bottom: 22px;
		color: #8e8e93;
		font-size: 12.5px;
	}

	.ms-retry {
		padding: 9px 28px;
		border: 0;
		border-radius: 20px;
		background: linear-gradient(135deg, #f3ce6c 0%, #d49e2a 100%);
		color: #16130c;
		font-size: 13.5px;
		font-weight: 700;
		box-shadow: 0 4px 12px rgba(229, 184, 75, 0.22);
		transition: transform 0.15s ease;
	}

	.ms-retry:active { transform: scale(0.95); }

	/* ─── 消息卡片 ─── */
	.ms-card {
		display: flex;
		gap: 12px;
		box-sizing: border-box;
		padding: 14px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background-color: #1c1c1e;
		transition: opacity 0.2s;
		animation: msCardIn 320ms cubic-bezier(.2, .9, .2, 1) both;
	}

	.ms-card.is-read { opacity: 0.72; }
	.ms-card:active { transform: scale(0.99); }

	.ms-card-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background-color: rgba(229, 184, 75, 0.14);
		color: #e5b84b;
	}

	.ms-card-main { flex: 1; min-width: 0; }

	.ms-card-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 5px;
	}

	.ms-card-title-wrap {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	.ms-dot {
		display: block;
		flex-shrink: 0;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background-color: #e5b84b;
	}

	.ms-card-title {
		min-width: 0;
		overflow: hidden;
		color: #ffffff;
		font-size: 14px;
		font-weight: 700;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.ms-time {
		flex-shrink: 0;
		color: #8e8e93;
		font-size: 11px;
	}

	.ms-preview {
		display: block;
		color: #8e8e93;
		font-size: 12.5px;
		line-height: 1.45;
		word-break: break-word;
	}

	.ms-load-state {
		padding: 14px 0 4px;
		color: #8e8e93;
		font-size: 12px;
		text-align: center;
	}

	.ms-bottom-pad { height: 16px; }

	/* ─── 详情弹窗 ─── */
	.ms-mask {
		position: fixed;
		z-index: 50;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24px;
		background: rgba(0, 0, 0, 0.72);
		backdrop-filter: blur(8px);
	}

	.ms-modal {
		box-sizing: border-box;
		width: 100%;
		max-width: 400px;
		max-height: 76vh;
		padding: 20px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		background-color: #1c1c1e;
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
		animation: msModalIn 220ms ease-out;
	}

	.ms-modal-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}

	.ms-modal-head-copy { flex: 1; min-width: 0; }

	.ms-modal-title {
		display: block;
		color: #ffffff;
		font-size: 16px;
		font-weight: 700;
		line-height: 1.35;
	}

	.ms-modal-sub {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 6px;
		color: #8e8e93;
		font-size: 12px;
	}

	.ms-modal-type { color: #e5b84b; }

	.ms-modal-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background-color: rgba(255, 255, 255, 0.05);
	}

	.ms-modal-body {
		display: block;
		box-sizing: border-box;
		max-height: 52vh;
		min-height: 120px;
		margin-top: 16px;
		padding-top: 16px;
		border-top: 1px solid rgba(255, 255, 255, 0.06);
	}

	.ms-modal-content {
		display: block;
		color: #d1d1d6;
		font-size: 13.5px;
		line-height: 1.65;
		white-space: pre-wrap;
	}

	.ms-modal-content.is-empty {
		color: #8e8e93;
		text-align: center;
	}

	@keyframes msCardIn {
		from { transform: translateY(8px) scale(0.99); }
		to { transform: translateY(0) scale(1); }
	}

	@keyframes msModalIn {
		from { opacity: 0; transform: translateY(12px) scale(0.98); }
		to { opacity: 1; transform: translateY(0) scale(1); }
	}

	@keyframes msShimmer {
		to { transform: translateX(100%); }
	}
</style>
