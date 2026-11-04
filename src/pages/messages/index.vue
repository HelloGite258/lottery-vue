<template>
	<view class="messages-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('messages.title') }}</text>
				<text class="header-desc">{{ $t('messages.desc', { count: safeUnreadCount }) }}</text>
			</view>
			<button v-if="unreadCount > 0" class="read-all-btn" @tap="readAll">
				{{ $t('messages.readAll') }}
			</button>
		</view>

		<scroll-view
			scroll-y
			class="content-scroll"
			lower-threshold="120"
			@scrolltolower="loadMore"
		>
			<view class="page-content">
				<scroll-view scroll-x class="tab-scroll" :show-scrollbar="false">
					<view class="tab-row">
						<view
							v-for="tab in tabs"
							:key="tab.key"
							:class="['tab-chip', { active: activeType === tab.value }]"
							@tap="changeType(tab.value)"
						>
							<text>{{ tab.label }}</text>
						</view>
					</view>
				</scroll-view>

				<view v-if="loading && list.length === 0" class="skeleton-list">
					<view v-for="i in 6" :key="i" class="skeleton-card shimmer"></view>
				</view>

				<view v-else-if="list.length === 0" class="empty-wrap">
					<view class="empty-icon">
						<uni-icons type="notification" size="34" color="var(--th-accent)"></uni-icons>
					</view>
					<text class="empty-title">{{ $t('messages.empty') }}</text>
					<text class="empty-desc">{{ $t('messages.emptyDesc') }}</text>
					<button class="retry-btn" @tap="refreshList">{{ $t('common.retry') }}</button>
				</view>

				<view v-else class="message-list">
					<view
						v-for="(item, index) in displayList"
						:key="item.id || index"
						:class="['message-card', { unread: !item.read }]"
						:style="getEnterStyle(index)"
						@tap="openNotice(item)"
					>
						<view :class="['message-icon', 'is-' + item.typeKey]">
							<uni-icons :type="item.icon" size="19" color="currentColor"></uni-icons>
						</view>
						<view class="message-main">
							<view class="message-top">
								<view class="message-title-wrap">
									<text class="message-title">{{ item.title }}</text>
									<text v-if="!item.read" class="unread-dot"></text>
								</view>
								<text class="message-time">{{ item.timeText }}</text>
							</view>
							<view class="message-meta">
								<text :class="['type-tag', 'is-' + item.typeKey]">{{ item.typeLabel }}</text>
								<text class="read-state">{{ item.read ? $t('messages.read') : $t('messages.unread') }}</text>
							</view>
							<text class="message-preview">{{ item.preview }}</text>
						</view>
					</view>

					<view class="load-state">
						<text v-if="loading">{{ $t('messages.loading') }}</text>
						<text v-else-if="finished">{{ $t('messages.noMore') }}</text>
						<text v-else>{{ $t('messages.pullMore') }}</text>
					</view>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<view v-if="detailVisible" class="detail-mask" @tap.stop="closeDetail">
			<view class="detail-modal" @tap.stop>
				<view class="detail-head">
					<view>
						<text class="detail-title">{{ activeNotice.title }}</text>
						<view class="detail-sub">
							<text :class="['type-tag', 'is-' + activeNotice.typeKey]">{{ activeNotice.typeLabel }}</text>
							<text>{{ activeNotice.timeText }}</text>
						</view>
					</view>
					<button class="detail-close" @tap="closeDetail">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</button>
				</view>
				<scroll-view scroll-y class="detail-body" :show-scrollbar="false">
					<rich-text
						v-if="activeNotice.contentHtml"
						class="detail-content"
						:nodes="activeNotice.contentHtml"
					></rich-text>
					<text v-else class="detail-content is-empty">{{ $t('messages.noContent') }}</text>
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

<style scoped>
	.messages-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		color: var(--th-tx-strong);
		background: var(--th-bg);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		background:
			radial-gradient(circle at 14% 7%, rgba(var(--th-accent-rgb), 0.16), transparent 30%),
			radial-gradient(circle at 92% 1%, rgba(var(--th-blue-rgb), 0.13), transparent 28%),
			var(--th-bg);
		pointer-events: none;
	}

	.page-header {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 22rpx;
		padding: 30rpx 30rpx 18rpx;
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.14);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.header-copy {
		flex: 1;
		min-width: 0;
	}

	.header-title,
	.header-desc {
		display: block;
	}

	.header-title {
		color: var(--th-tx-strong);
		font-size: 36rpx;
		font-weight: 950;
		line-height: 1.2;
	}

	.header-desc {
		margin-top: 5rpx;
		color: rgba(var(--th-steel-7-rgb), 0.72);
		font-size: 22rpx;
		font-weight: 800;
	}

	.read-all-btn {
		height: 58rpx;
		padding: 0 22rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.5);
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 58rpx;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: calc(100vh - 120rpx);
		height: calc(var(--real-vh, 100lvh) - 120rpx);
	}

	.page-content {
		box-sizing: border-box;
		padding: 0 28rpx 28rpx;
	}

	.tab-scroll {
		width: 100%;
		white-space: nowrap;
	}

	.tab-row {
		display: inline-flex;
		gap: 14rpx;
		padding: 10rpx 0 18rpx;
	}

	.tab-chip {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 132rpx;
		height: 58rpx;
		padding: 0 12rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.22);
		border-radius: 999rpx;
		background: rgba(var(--th-dk-0e1c2a-rgb), 0.9);
		color: rgba(var(--th-steel-7-rgb), 0.82);
		font-size: 24rpx;
		font-weight: 900;
	}

	.tab-chip.active {
		border-color: rgba(var(--th-accent-rgb), 0.75);
		background: rgba(var(--th-accent-rgb), 0.22);
		color: var(--th-accent);
	}

	.skeleton-list,
	.message-list {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
	}

	.skeleton-card {
		height: 148rpx;
		border-radius: 22rpx;
		background: rgba(var(--th-dk-122333-rgb), 0.9);
	}

	.shimmer {
		position: relative;
		overflow: hidden;
	}

	.shimmer::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, transparent, rgba(var(--th-ink-rgb), 0.08), transparent);
		transform: translateX(-100%);
		animation: shimmer 1.35s infinite;
	}

	.message-card {
		display: flex;
		gap: 18rpx;
		padding: 22rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.14);
		border-radius: 22rpx;
		background: linear-gradient(135deg, rgba(var(--th-dk-0e1f2f-rgb), 0.95), rgba(var(--th-dk-07111b-rgb), 0.96));
		box-shadow: 0 14rpx 32rpx rgba(var(--th-shadow-rgb), 0.18);
		opacity: 0;
		transform: translateY(18rpx);
		animation: cardIn 360ms cubic-bezier(.2,.9,.2,1) forwards;
	}

	.message-card.unread {
		border-color: rgba(var(--th-accent-rgb), 0.42);
		background:
			linear-gradient(90deg, rgba(var(--th-accent-rgb), 0.08), transparent 34%),
			linear-gradient(135deg, rgba(var(--th-dk-0e1f2f-rgb), 0.96), rgba(var(--th-dk-07111b-rgb), 0.96));
	}

	.message-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 62rpx;
		height: 62rpx;
		border-radius: 18rpx;
	}

	.message-icon.is-announcement {
		background: rgba(var(--th-gold-deep-rgb), 0.13);
		color: var(--th-gold-deep);
	}

	.message-icon.is-system {
		background: rgba(var(--th-blue-5-rgb), 0.13);
		color: var(--th-blue);
	}

	.message-icon.is-mail {
		background: rgba(var(--th-purple-rgb), 0.14);
		color: var(--th-purple);
	}

	.message-main {
		flex: 1;
		min-width: 0;
	}

	.message-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16rpx;
	}

	.message-title-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
	}

	.message-title {
		overflow: hidden;
		color: var(--th-tx-bright);
		font-size: 27rpx;
		font-weight: 950;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.unread-dot {
		flex-shrink: 0;
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
		background: var(--th-accent);
		box-shadow: 0 0 12rpx rgba(var(--th-accent-rgb), 0.72);
	}

	.message-time {
		flex-shrink: 0;
		color: rgba(var(--th-steel-5-rgb), 0.68);
		font-size: 20rpx;
		font-weight: 800;
	}

	.message-meta {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-top: 12rpx;
	}

	.type-tag,
	.read-state {
		padding: 4rpx 10rpx;
		border-radius: 999rpx;
		font-size: 18rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.type-tag.is-announcement {
		background: rgba(var(--th-gold-deep-rgb), 0.14);
		color: var(--th-gold-deep);
	}

	.type-tag.is-system {
		background: rgba(var(--th-blue-5-rgb), 0.14);
		color: var(--th-blue);
	}

	.type-tag.is-mail {
		background: rgba(var(--th-purple-rgb), 0.14);
		color: var(--th-purple);
	}

	.read-state {
		background: rgba(var(--th-ink-rgb), 0.06);
		color: rgba(var(--th-steel-7-rgb), 0.74);
	}

	.message-preview {
		display: -webkit-box;
		margin-top: 12rpx;
		overflow: hidden;
		color: rgba(var(--th-steel-7-rgb), 0.74);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.45;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
	}

	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 480rpx;
		margin-top: 8rpx;
		padding: 50rpx 40rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 26rpx;
		/* 暗色玻璃面板：保证标题/描述压在任何背景上都可读 */
		background: linear-gradient(180deg, rgba(var(--th-accent-rgb), 0.05), rgba(var(--th-accent-rgb), 0.01)), rgba(0, 0, 0, 0.4);
		text-align: center;
	}

	.empty-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 96rpx;
		height: 96rpx;
		border-radius: 28rpx;
		background: rgba(var(--th-accent-rgb), 0.14);
	}

	.empty-title {
		margin-top: 22rpx;
		color: var(--th-tx-strong);
		font-size: 28rpx;
		font-weight: 950;
	}

	.empty-desc {
		margin-top: 8rpx;
		color: rgba(var(--th-tx-rgb), 0.62);
		font-size: 22rpx;
		font-weight: 750;
	}

	.retry-btn {
		margin-top: 24rpx;
		height: 62rpx;
		padding: 0 32rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.18);
		color: var(--th-accent);
		font-size: 23rpx;
		font-weight: 900;
		line-height: 62rpx;
	}

	.load-state {
		padding: 22rpx 0 4rpx;
		color: rgba(var(--th-steel-5-rgb), 0.62);
		font-size: 22rpx;
		font-weight: 850;
		text-align: center;
	}

	.bottom-pad {
		height: 52rpx;
	}

	.detail-mask {
		position: fixed;
		z-index: 50;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24rpx;
		background: rgba(0, 0, 0, 0.64);
		backdrop-filter: blur(10rpx);
	}

	.detail-modal {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		max-width: 720rpx;
		min-height: 520rpx;
		max-height: 76vh;
		padding: 30rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.18);
		border-radius: 28rpx;
		background: linear-gradient(180deg, rgba(var(--th-dk-0e2333-rgb), 0.98), rgba(var(--th-dk-08121c-rgb), 0.99));
		box-shadow: 0 26rpx 70rpx rgba(var(--th-shadow-rgb), 0.42);
		animation: modalIn 220ms ease-out;
	}

	.detail-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 18rpx;
		padding-right: 74rpx;
	}

	.detail-title {
		display: block;
		color: var(--th-tx-strong);
		font-size: 31rpx;
		font-weight: 950;
		line-height: 1.25;
	}

	.detail-sub {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-top: 12rpx;
		color: rgba(var(--th-steel-5-rgb), 0.72);
		font-size: 21rpx;
		font-weight: 800;
	}

	.detail-close {
		position: absolute;
		top: 24rpx;
		right: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 58rpx;
		height: 58rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.detail-body {
		box-sizing: border-box;
		display: block;
		max-height: 52vh;
		min-height: 300rpx;
		margin-top: 24rpx;
		padding: 22rpx 18rpx;
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 16rpx;
		background: rgba(var(--th-ink-rgb), 0.035);
	}

	.detail-content {
		display: block;
		color: rgba(var(--th-tx-rgb), 0.86);
		font-size: 25rpx;
		font-weight: 700;
		line-height: 1.65;
		white-space: pre-wrap;
	}

	.detail-content.is-empty {
		color: rgba(var(--th-steel-5-rgb), 0.65);
		text-align: center;
		line-height: 126rpx;
	}

	@keyframes cardIn {
		0% {
			opacity: 0;
			transform: translateY(18rpx) scale(0.99);
		}
		70% {
			opacity: 1;
			transform: translateY(-3rpx) scale(1);
		}
		100% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes modalIn {
		from {
			opacity: 0;
			transform: translateY(24rpx) scale(0.98);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes shimmer {
		to {
			transform: translateX(100%);
		}
	}
</style>
