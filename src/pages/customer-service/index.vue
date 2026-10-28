<template>
	<view class="customer-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('customerService.title') }}</text>
				<text class="header-desc">{{ $t('customerService.desc') }}</text>
			</view>
			<!-- 实时聊天入口：本页是「无实时客服」时的兜底页，所以未配置 Tawk 时直接隐藏（不像首页那样回退） -->
			<view v-if="tawkReady" class="support-btn" :aria-label="$t('customerService.title')" @tap="openLiveChat">
				<uni-icons type="headphones" size="22" color="#f6d98a"></uni-icons>
				<view v-if="supportUnreadCount > 0" class="support-badge">{{ supportUnreadCount > 99 ? '99+' : supportUnreadCount }}</view>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll" :show-scrollbar="false">
			<view class="page-content">
				<view class="faq-entry" @tap="goFaq">
					<view class="faq-icon">
						<uni-icons type="help" size="32" color="#f6d98a"></uni-icons>
					</view>
					<view class="faq-copy">
						<text class="faq-title">{{ $t('customerService.faqTitle') }}</text>
						<text class="faq-desc">{{ $t('customerService.faqDesc') }}</text>
					</view>
					<uni-icons type="right" size="16" color="rgba(var(--th-tx-rgb), 0.7)"></uni-icons>
				</view>

				<view v-if="loading" class="skeleton-list">
					<view v-for="i in 3" :key="i" class="skeleton-card shimmer"></view>
				</view>

				<view v-else-if="visibleSections.length" class="service-list">
					<view
						v-for="section in visibleSections"
						:key="section.type"
						:class="['service-card', { 'is-open': expandedType === section.type }]"
					>
						<view class="service-head" @tap="toggleSection(section.type)">
							<view :class="['service-icon', 'is-' + section.typeKey]">
								<image class="service-icon-img" :src="section.icon" mode="aspectFit"></image>
							</view>
							<view class="service-title-wrap">
								<text class="service-title">{{ section.title }}</text>
								<text v-if="section.subtitle" class="service-subtitle">{{ section.subtitle }}</text>
							</view>
							<text v-if="section.items.length > 1" class="service-count">{{ $t('customerService.count', { count: section.items.length }) }}</text>
							<uni-icons
								:class="['service-arrow', { 'is-open': expandedType === section.type }]"
								type="bottom"
								size="15"
								color="rgba(var(--th-tx-rgb), 0.72)"
							></uni-icons>
						</view>

						<view v-if="expandedType === section.type" class="contact-list">
							<view
								v-for="(item, index) in section.items"
								:key="`${section.type}-${index}-${item.customerName || item.customerLink}`"
								class="contact-row"
							>
								<view class="contact-copy">
									<text class="contact-name">{{ item.customerName || section.title }}</text>
									<text v-if="item.customerLink" class="contact-link">{{ formatLink(item.customerLink) }}</text>
								</view>
								<button :class="['contact-btn', 'is-' + section.typeKey]" @tap.stop="openContact(item)">
									{{ section.actionText }}
								</button>
							</view>
						</view>
					</view>
				</view>

				<view v-else class="empty-wrap">
					<view class="empty-icon">
						<uni-icons type="headphones" size="32" color="rgba(var(--th-tx-rgb), 0.7)"></uni-icons>
					</view>
					<text class="empty-title">{{ $t('customerService.emptyTitle') }}</text>
					<text class="empty-desc">{{ $t('customerService.emptyDesc') }}</text>
					<button class="retry-btn" @tap="loadContacts">{{ $t('customerService.reload') }}</button>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { queryCustomerServiceList } from '@/api/customer-service.js'
	import { navigateToWithProgress, reLaunchWithProgress } from '@/utils/route-progress.js'
	import { isTawkAvailable, openTawkChat, getTawkUnreadCount, onTawkUnreadChange } from '@/utils/tawk.js'
	import { subscribeGameBaseSet } from '@/store/app-store.js'

	const TYPE_ORDER = ['TELEGRAM', 'WHATSAPP', 'INS']
	const TYPE_ALIAS = {
		TELEGRAM: 'TELEGRAM',
		TG: 'TELEGRAM',
		WHATSAPP: 'WHATSAPP',
		WA: 'WHATSAPP',
		INS: 'INS',
		INSTAGRAM: 'INS'
	}
	const TYPE_META = {
		TELEGRAM: {
			title: 'Telegram',
			subtitleKey: '',
			icon: '/static/kf/telegram.png',
			typeKey: 'telegram',
			actionKey: 'customerService.contact'
		},
		WHATSAPP: {
			title: 'WhatsApp',
			subtitleKey: 'customerService.hotLine',
			icon: '/static/kf/whatsapp.png',
			typeKey: 'whatsapp',
			actionKey: 'customerService.contact'
		},
		INS: {
			title: 'Instagram',
			subtitleKey: 'customerService.official',
			icon: '/static/kf/insgram.webp',
			typeKey: 'instagram',
			actionKey: 'customerService.follow'
		}
	}

	export default {
		name: 'CustomerServicePage',
		data() {
			return {
				loading: false,
				groupedContacts: {},
				expandedType: '',
				tawkReady: false,
				supportUnreadCount: 0,
				offTawkUnread: null,
				unsubscribeGameBaseSet: null
			}
		},
		computed: {
			visibleSections() {
				return TYPE_ORDER
					.map(type => {
						const meta = TYPE_META[type]
						const items = Array.isArray(this.groupedContacts[type])
							? this.groupedContacts[type].filter(item => item && (item.customerName || item.customerLink))
							: []
						return {
							type,
							...meta,
							subtitle: meta.subtitleKey ? this.$t(meta.subtitleKey) : '',
							actionText: this.$t(meta.actionKey),
							items
						}
					})
					.filter(section => section.items.length > 0)
			}
		},
		created() {
			// Vue Router 下 onLoad 可能不触发，客服列表要在创建时就拉
			this.loadContacts()
		},
		onLoad() {
			this.loadContacts()
		},
		mounted() {
			// tawk_config 随 gameBaseSet 异步到达，订阅后可用性变化时入口自动出现
			this.unsubscribeGameBaseSet = subscribeGameBaseSet(() => {
				this.tawkReady = isTawkAvailable()
			})
			this.supportUnreadCount = getTawkUnreadCount()
			this.offTawkUnread = onTawkUnreadChange((count) => {
				this.supportUnreadCount = Number(count) || 0
			})
		},
		beforeDestroy() {
			this.teardownTawkWatchers()
		},
		beforeUnmount() {
			this.teardownTawkWatchers()
		},
		methods: {
			teardownTawkWatchers() {
				if (this.unsubscribeGameBaseSet) {
					this.unsubscribeGameBaseSet()
					this.unsubscribeGameBaseSet = null
				}
				if (this.offTawkUnread) {
					this.offTawkUnread()
					this.offTawkUnread = null
				}
			},
			openLiveChat() {
				openTawkChat()
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/home' })
				}
			},
			goFaq() {
				navigateToWithProgress({ url: '/faq' })
			},
			loadContacts() {
				if (this.loading) return
				this.loading = true
				queryCustomerServiceList()
					.then(data => {
						this.groupedContacts = this.normalizeContacts(data)
						this.$nextTick(() => {
							this.ensureExpandedSection()
						})
					})
					.catch(() => {
						this.groupedContacts = {}
						uni.showToast({ title: this.$t('customerService.openFail'), icon: 'none' })
					})
					.finally(() => {
						this.loading = false
					})
			},
			normalizeContacts(data) {
				const grouped = {}
				TYPE_ORDER.forEach(type => { grouped[type] = [] })

				const pushItem = (raw, fallbackType) => {
					if (!raw) return
					const type = this.normalizeType(raw.customerType || fallbackType)
					if (!type || !grouped[type]) return
					grouped[type].push({
						customerType: type,
						customerName: raw.customerName || '',
						customerLink: raw.customerLink || ''
					})
				}

				if (Array.isArray(data)) {
					data.forEach(item => pushItem(item, item && item.customerType))
					return grouped
				}

				if (data && typeof data === 'object') {
					Object.keys(data).forEach(key => {
						const list = data[key]
						if (Array.isArray(list)) {
							list.forEach(item => pushItem(item, key))
						}
					})
				}
				return grouped
			},
			normalizeType(type) {
				const key = String(type || '').trim().toUpperCase()
				return TYPE_ALIAS[key] || ''
			},
			ensureExpandedSection() {
				const exists = this.visibleSections.some(section => section.type === this.expandedType)
				if (exists) return
				this.expandedType = this.visibleSections.length ? this.visibleSections[0].type : ''
			},
			toggleSection(type) {
				this.expandedType = this.expandedType === type ? '' : type
			},
			formatLink(link) {
				const value = String(link || '').trim()
				if (!value) return ''
				return value.replace(/^https?:\/\//, '').replace(/^t\.me\//, '@')
			},
			openContact(item) {
				const link = String(item && item.customerLink || '').trim()
				if (!link) {
					uni.showToast({ title: this.$t('customerService.emptyContact'), icon: 'none' })
					return
				}

				// #ifdef H5
				if (typeof window !== 'undefined') {
					window.open(link, '_blank')
					return
				}
				// #endif

				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && plus.runtime.openURL) {
					plus.runtime.openURL(link)
					return
				}
				// #endif

				uni.setClipboardData({
					data: link,
					success: () => {
						uni.showToast({ title: this.$t('customerService.linkCopied'), icon: 'none' })
					}
				})
			}
		}
	}
</script>

<style>
	page {
		background: var(--th-bg);
	}
</style>

<style scoped>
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

	button::after {
		display: none;
	}

	.customer-page {
		position: relative;
		height: 100%;
		min-height: 0;
		background: #0a0a0a;
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background:
			radial-gradient(circle at 18% 6%, rgba(var(--th-accent-rgb), 0.18), transparent 27%),
			radial-gradient(circle at 92% 18%, rgba(var(--th-blue-rgb), 0.13), transparent 28%),
			linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 52%, var(--th-bg) 100%);
		pointer-events: none;
	}

	.page-header {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		height: calc(116rpx + env(safe-area-inset-top));
		margin: 0 auto;
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.96), rgba(var(--th-bg-rgb), 0));
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
    width: 68rpx;
    height: 68rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.09);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
	}

	/* 右上角实时客服入口（含未读角标），尺寸与左侧返回键对齐 */
	.support-btn {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border-radius: 50%;
		background: rgba(212, 175, 55, 0.12);
		border: 1rpx solid rgba(212, 175, 55, 0.55);
		box-shadow: inset 0 0 0 1rpx rgba(246, 217, 138, 0.12);
		color: #f6d98a;
	}

	.support-btn :deep(uni-icons),
	.support-btn :deep(.uni-icons),
	.support-btn :deep([class*='uniui-']),
	.support-btn :deep(text) {
		color: #f6d98a !important;
	}

	.support-btn :deep(svg),
	.support-btn :deep(path) {
		fill: #f6d98a !important;
		color: #f6d98a !important;
	}

	.support-badge {
		position: absolute;
		top: -8rpx;
		right: -8rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-width: 30rpx;
		height: 30rpx;
		padding: 0 8rpx;
		border: 3rpx solid var(--th-bg);
		border-radius: 999rpx;
		background: #ff284f;
		color: #ffffff;
		font-size: 18rpx;
		font-weight: 800;
		line-height: 1;
	}

	.header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.header-title {
		font-size: 34rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
		line-height: 1.1;
	}

	.header-desc {
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.85);
		line-height: 1.2;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		height: 100%;
		background: transparent;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx 0;
	}

	.faq-entry,
	.service-card,
	.empty-wrap {
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		background: var(--th-card);
		box-shadow: 0 18rpx 50rpx rgba(var(--th-shadow-rgb), 0.1);
	}

	.faq-entry {
		display: flex;
		align-items: center;
		gap: 18rpx;
		box-sizing: border-box;
		min-height: 112rpx;
		padding: 20rpx;
		border-radius: 16rpx;
		background: rgba(212, 175, 55, 0.08);
		border-color: rgba(212, 175, 55, 0.45);
	}

	.faq-icon,
	.service-icon,
	.empty-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
	}

	.faq-icon {
		width: 58rpx;
		height: 58rpx;
	}

	.faq-copy,
	.service-title-wrap,
	.contact-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.faq-title,
	.service-title,
	.contact-name {
		font-size: 28rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
	}

	.faq-desc,
	.service-subtitle,
	.contact-link,
	.empty-desc {
		margin-top: 6rpx;
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.85);
		line-height: 1.35;
	}

	.skeleton-list,
	.service-list {
		display: flex;
		flex-direction: column;
		gap: 20rpx;
		margin-top: 24rpx;
	}

	.skeleton-card {
		height: 142rpx;
		border-radius: 16rpx;
		background: linear-gradient(90deg, rgba(var(--th-ink-rgb), 0.04), rgba(var(--th-ink-rgb), 0.08), rgba(var(--th-ink-rgb), 0.04));
		background-size: 220% 100%;
	}

	.shimmer {
		animation: shimmer 1.2s ease-in-out infinite;
	}

	.service-card {
		overflow: hidden;
		border-radius: 16rpx;
		transition: border-color 180ms ease, background 180ms ease;
	}

	.service-card.is-open {
		border-color: rgba(212, 175, 55, 0.55);
		background: rgba(212, 175, 55, 0.08);
	}

	.service-head {
		display: flex;
		align-items: center;
		gap: 18rpx;
		padding: 22rpx 22rpx 18rpx;
	}

	.service-arrow {
		display: flex;
		align-items: center;
		justify-content: center;
		transition: transform 180ms ease;
	}

	.service-arrow.is-open {
		transform: rotate(180deg);
	}

	.service-icon {
		width: 64rpx;
		height: 64rpx;
		border-radius: 18rpx;
	}

	.service-icon-img {
		display: block;
		width: 40rpx;
		height: 40rpx;
	}

	.service-icon.is-telegram {
		color: var(--th-blue);
		background: rgba(31, 111, 208, 0.12);
	}

	.service-icon.is-whatsapp {
		color: #128a5c;
		background: rgba(18, 138, 92, 0.12);
	}

	.service-icon.is-instagram {
		color: #c2185b;
		background: rgba(194, 24, 91, 0.1);
	}

	.service-count {
		font-size: 22rpx;
		font-weight: 800;
		color: rgba(var(--th-tx-rgb), 0.82);
	}

	.contact-list {
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		animation: contactFoldIn 180ms ease both;
		/* 单个渠道展开约 5 条，再多在这一段内部滚动，避免把下面的其它渠道顶出屏幕 */
		max-height: 620rpx;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.contact-row {
		display: flex;
		align-items: center;
		gap: 18rpx;
		box-sizing: border-box;
		min-height: 88rpx;
		padding: 18rpx 22rpx;
	}

	.contact-row + .contact-row {
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
	}

	.contact-btn,
	.retry-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 48rpx;
		padding: 0 22rpx;
		border-radius: 14rpx;
		font-size: 22rpx;
		font-weight: 900;
	}

	.contact-btn.is-telegram {
		color: var(--th-blue);
		border: 1rpx solid rgba(31, 111, 208, 0.5);
		background: rgba(31, 111, 208, 0.08);
	}

	.contact-btn.is-whatsapp {
		color: #128a5c;
		border: 1rpx solid rgba(18, 138, 92, 0.5);
		background: rgba(18, 138, 92, 0.08);
	}

	.contact-btn.is-instagram {
		color: #c2185b;
		border: 1rpx solid rgba(194, 24, 91, 0.45);
		background: rgba(194, 24, 91, 0.07);
	}

	.empty-wrap {
		display: flex;
		align-items: center;
		flex-direction: column;
		box-sizing: border-box;
		margin-top: 24rpx;
		padding: 56rpx 28rpx;
		border-radius: 18rpx;
		text-align: center;
	}

	.empty-icon {
		width: 90rpx;
		height: 90rpx;
		border-radius: 28rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.empty-title {
		margin-top: 20rpx;
		font-size: 30rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
	}

	.retry-btn {
		margin-top: 28rpx;
		color: #f6d98a;
		border: 1rpx solid rgba(212, 175, 55, 0.55);
		background: rgba(212, 175, 55, 0.12);
	}

	.bottom-pad {
		height: calc(60rpx + env(safe-area-inset-bottom));
	}

	@keyframes shimmer {
		0% { background-position: 120% 0; }
		100% { background-position: -120% 0; }
	}

	@keyframes contactFoldIn {
		from {
			opacity: 0;
			transform: translateY(-6rpx);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
