<template>
	<view class="customer-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="#E2D4BC"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('customerService.title') }}</text>
				<text class="header-desc">{{ $t('customerService.desc') }}</text>
			</view>
			<view class="support-btn" :aria-label="$t('customerService.chatTitle')" @tap="openLiveChat">
				<uni-icons type="headphones" size="22" color="#C8B08A"></uni-icons>
				<view v-if="customerChatUnread" class="support-dot"></view>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll" :show-scrollbar="false">
			<view class="page-content">
				<!-- ── 在线客服：主入口 ─────────────────────────── -->
				<view class="help-hero">
					<view class="hero-head">
						<view class="hero-badge">
							<uni-icons type="headphones" size="19" color="#141311"></uni-icons>
						</view>
						<view class="hero-copy">
							<text class="hero-title">{{ $t('customerService.chatTitle') }}</text>
							<text class="hero-desc">{{ $t('customerService.heroDesc') }}</text>
						</view>
						<view class="hero-live">
							<text class="hero-live-dot"></text>
							<text class="hero-live-text">{{ $t('customerService.heroOnline') }}</text>
						</view>
					</view>
					<button class="hero-btn" @tap="openLiveChat">
						<text class="hero-btn-text">{{ $t('customerService.heroCta') }}</text>
						<uni-icons type="right" size="12" color="#DFC79E"></uni-icons>
					</button>
				</view>

				<!-- ── 联系方式 ─────────────────────────────────── -->
				<view class="section-head">
					<text class="section-title">{{ $t('customerService.sectionContact') }}</text>
					<text v-if="!loading && contactTotal" class="section-note">{{ $t('customerService.count', { count: contactTotal }) }}</text>
				</view>

				<view v-if="loading" class="skeleton-list">
					<view v-for="i in 2" :key="i" class="skeleton-card shimmer"></view>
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
								color="#6E6559"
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

				<view v-else class="empty-inline">
					<uni-icons type="headphones" size="15" color="#C8B08A"></uni-icons>
					<text class="empty-inline-text">{{ $t('customerService.emptyDesc') }}</text>
					<button class="empty-inline-btn" @tap="loadContacts">{{ $t('customerService.reload') }}</button>
				</view>

				<!-- ── 常见问题（含原「常见安全问题」问答组） ────── -->
				<view class="section-head is-faq">
					<text class="section-title">{{ $t('customerService.sectionFaq') }}</text>
					<text v-if="faqHitCount" class="section-note">{{ $t('customerService.count', { count: faqHitCount }) }}</text>
				</view>

				<view class="qa-search">
					<uni-icons class="qa-search-ico" type="search" size="14" color="#8C7E6A"></uni-icons>
					<input
						class="qa-search-input"
						v-model="faqQuery"
						type="text"
						:placeholder="$t('customerService.faqSearch')"
						placeholder-class="qa-search-ph"
						confirm-type="search"
					/>
					<view v-if="faqQuery" class="qa-search-clear" @tap="clearFaqQuery">
						<uni-icons type="closeempty" size="11" color="#8C7E6A"></uni-icons>
					</view>
				</view>

				<view v-if="faqGroups.length" class="qa-card">
					<template v-for="group in faqGroups" :key="group.key">
						<view v-if="group.key === 'security'" class="qa-split">
							<text class="qa-split-text">{{ $t('customerService.faqSecurityGroup') }}</text>
							<text class="qa-split-rule"></text>
							<text class="qa-split-note">{{ group.items.length }}</text>
						</view>
						<view
							v-for="item in group.items"
							:key="item.key"
							:class="['qa-row', { 'is-open': activeKey === item.key }]"
							@tap="toggleFaq(item.key)"
						>
							<view class="qa-top">
								<text class="qa-badge">?</text>
								<text class="qa-question">{{ item.question }}</text>
								<view class="qa-toggle" aria-hidden="true">
									<text class="qa-toggle-line"></text>
									<text class="qa-toggle-line is-vertical"></text>
								</view>
							</view>
							<view :class="['qa-answer-wrap', { 'is-open': activeKey === item.key }]">
								<rich-text class="qa-answer" :nodes="item.answerHtml || emptyAnswerText"></rich-text>
							</view>
						</view>
					</template>
				</view>

				<view v-else class="qa-empty">
					<text class="qa-empty-title">{{ $t('customerService.faqEmpty') }}</text>
					<text class="qa-empty-desc">{{ $t('customerService.faqEmptyHint') }}</text>
					<button class="qa-empty-btn" @tap="openLiveChat">{{ $t('customerService.heroCta') }}</button>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import { queryCustomerServiceList } from '@/api/customer-service.js'
	import { getFaqPageContent, getFaqSecurityContent } from '@/mock/faq-page.js'
	import { getLocale, onLocaleChange } from '@/i18n/index.js'
	import { reLaunchWithProgress } from '@/utils/route-progress.js'
	import { openCustomerChat, bindCustomerChatUnread } from '@/utils/customer-chat.js'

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
				customerChatUnread: false,
				// ── 常见问题（原 /faq 页并入本页）──
				faqQuery: '',
				activeKey: '',
				currentLocale: getLocale(),
				offLocaleChange: null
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
			},
			contactTotal() {
				return this.visibleSections.reduce((sum, section) => sum + section.items.length, 0)
			},
			faqContent() {
				return getFaqPageContent(this.currentLocale, siteConfig.name)
			},
			filteredFaqs() {
				return this.filterFaqItems(this.faqContent.items || [])
			},
			securityFaqs() {
				return getFaqSecurityContent(this.currentLocale, siteConfig.name)
			},
			filteredSecurityFaqs() {
				return this.filterFaqItems(this.securityFaqs)
			},
			// 卡片内分两组渲染：先运营指定的常见问题，再接账户与安全问答组；
			// 搜索时某一组被过滤空就不再占位，也不显示分组标题。
			faqGroups() {
				return [
					{ key: 'general', items: this.filteredFaqs },
					{ key: 'security', items: this.filteredSecurityFaqs }
				].filter(group => group.items.length > 0)
			},
			faqHitCount() {
				return this.filteredFaqs.length + this.filteredSecurityFaqs.length
			},
			emptyAnswerText() {
				if (this.currentLocale === 'es-MX') return 'Respuesta pendiente.'
				if (this.currentLocale === 'en-US') return 'Answer pending.'
				return this.$t('common.empty')
			}
		},
		watch: {
			faqQuery(value) {
				// 清空搜索回到默认展开第一条；只命中一条时直接展开，省一次点击
				if (!String(value || '').trim()) {
					this.openFirstFaq()
					return
				}
				if (this.faqHitCount === 1) {
					const only = this.faqGroups[0]
					this.activeKey = only && only.items[0] ? only.items[0].key : ''
				}
			}
		},
		created() {
			// Vue Router 下 onLoad 可能不触发，客服列表要在创建时就拉
			this.loadContacts()
			this.openFirstFaq()
			this.offLocaleChange = onLocaleChange((locale) => {
				this.currentLocale = locale
				this.$nextTick(() => {
					this.openFirstFaq()
				})
			})
		},
		mounted() {
			this.offCustomerUnread = bindCustomerChatUnread((unread) => { this.customerChatUnread = unread })
		},
		beforeDestroy() {
			this.removeLocaleListener()
		},
		beforeUnmount() {
			this.removeLocaleListener()
			if (this.offCustomerUnread) this.offCustomerUnread()
		},
		onLoad() {
			this.loadContacts()
		},
		methods: {
			openLiveChat() {
				openCustomerChat()
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/home' })
				}
			},
			removeLocaleListener() {
				if (this.offLocaleChange) {
					this.offLocaleChange()
					this.offLocaleChange = null
				}
			},
			openFirstFaq() {
				const firstGroup = this.faqGroups[0]
				const firstItem = firstGroup && firstGroup.items[0]
				this.activeKey = firstItem ? firstItem.key : ''
			},
			filterFaqItems(items) {
				const keyword = String(this.faqQuery || '').trim().toLowerCase()
				if (!keyword) return items
				return items.filter(item => {
					const haystack = `${item.question || ''} ${item.answer || ''}`.toLowerCase()
					return haystack.indexOf(keyword) !== -1
				})
			},
			toggleFaq(key) {
				this.activeKey = this.activeKey === key ? '' : key
			},
			clearFaqQuery() {
				this.faqQuery = ''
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

	/* 底：只留一层极淡的暖光，不再叠青蓝紫多色径向 */
	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background:
			radial-gradient(85% 32% at 50% 0%, rgba(212, 175, 115, 0.05), transparent 100%),
			linear-gradient(180deg, #161514 0%, #0B0B0D 55%, #0B0B0D 100%);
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

	/* 右上角在线客服入口：白系幽灵圆，不再金框发光 */
	.support-btn {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.12);
		color: #A08D6F;
	}

	.support-dot {
		position: absolute;
		top: 6rpx;
		right: 6rpx;
		width: 14rpx;
		height: 14rpx;
		border: 3rpx solid #141414;
		border-radius: 50%;
		background: #ff284f;
	}

	.support-btn :deep(uni-icons),
	.support-btn :deep(.uni-icons),
	.support-btn :deep([class*='uniui-']),
	.support-btn :deep(text) {
		color: #A08D6F !important;
	}

	.support-btn :deep(svg),
	.support-btn :deep(path) {
		fill: #A08D6F !important;
		color: #A08D6F !important;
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
		font-weight: 700;
		color: #C0B199;
		line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.header-desc {
		font-size: 22rpx;
		font-weight: 500;
		color: #83796B;
		line-height: 1.3;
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

	/* ── 在线客服主卡：与安全页同一张平卡，金只留在小徽标上 ───── */

	.help-hero {
		box-sizing: border-box;
		padding: 24rpx;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 32rpx;
		background-color: #131315;
		background-image:
			radial-gradient(120% 130% at 8% 0%, rgba(212, 175, 115, 0.07), transparent 52%),
			radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.10);
	}

	.hero-head {
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	/* 全页唯一的金色实心元素：小圆徽标 */
	.hero-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 64rpx;
		height: 64rpx;
		border-radius: 50%;
		background: linear-gradient(135deg, #BFA478 0%, #8A7148 100%);
		box-shadow: inset 0 1rpx 0 rgba(255, 255, 255, 0.26);
	}

	.hero-badge :deep(svg),
	.hero-badge :deep(path) {
		fill: #141311 !important;
		color: #141311 !important;
	}

	.hero-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.hero-title {
		color: #C0B199;
		font-size: 28rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	.hero-desc {
		color: #83796B;
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1.35;
	}

	.hero-live {
		display: flex;
		align-items: center;
		gap: 8rpx;
		flex-shrink: 0;
		height: 40rpx;
		padding: 0 14rpx;
		border-radius: 999rpx;
		border: 1px solid rgba(255, 255, 255, 0.08);
		background: rgba(255, 255, 255, 0.04);
	}

	.hero-live-dot {
		width: 8rpx;
		height: 8rpx;
		border-radius: 50%;
		background: #4E9C79;
		box-shadow: 0 0 0 3rpx rgba(78, 156, 121, 0.12);
	}

	.hero-live-text {
		color: #A08D6F;
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1;
	}

	/* 主按钮从「满gold渐变块」降级为「金线 + 10% 金底」的安静主按钮 */
	.hero-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		width: 100%;
		height: 72rpx;
		margin-top: 22rpx;
		border: 1px solid rgba(212, 175, 115, 0.22);
		border-radius: 20rpx;
		background: rgba(212, 175, 115, 0.08);
		box-shadow: none;
	}

	.hero-btn:active {
		background: rgba(212, 175, 115, 0.14);
	}

	.hero-btn-text {
		color: #BFA478;
		font-size: 26rpx;
		font-weight: 700;
		letter-spacing: 0.2px;
	}

	.hero-btn :deep(svg),
	.hero-btn :deep(path) {
		fill: #BFA478 !important;
		color: #BFA478 !important;
	}

	/* ── 分组小标题 ───────────────────────────────────────── */

	.section-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16rpx;
		margin: 40rpx 4rpx 18rpx;
	}

	.section-head.is-faq {
		margin-top: 44rpx;
	}

	.section-title {
		color: #8C7E6A;
		font-size: 22rpx;
		font-weight: 600;
		letter-spacing: 1rpx;
		line-height: 1;
		text-transform: uppercase;
	}

	.section-note {
		color: #6E6559;
		font-size: 21rpx;
		font-weight: 500;
	}

	/* ── 联系方式 ─────────────────────────────────────────── */

	.service-card,
	.empty-inline {
		border: 1px solid rgba(255, 255, 255, 0.06);
		background-color: #131315;
		background-image: radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.08);
	}

	.skeleton-list,
	.service-list {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	.skeleton-card {
		height: 132rpx;
		border-radius: 28rpx;
		background: linear-gradient(90deg, rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.03));
		background-size: 220% 100%;
	}

	.shimmer {
		animation: shimmer 1.2s ease-in-out infinite;
	}

	.service-card {
		overflow: hidden;
		border-radius: 28rpx;
		transition: border-color 180ms ease, background 180ms ease;
	}

	/* 展开只提亮 6% 白线，不再用金色描边 + 金色底 */
	.service-card.is-open {
		border-color: rgba(255, 255, 255, 0.12);
	}

	.service-head {
		display: flex;
		align-items: center;
		gap: 20rpx;
		padding: 26rpx 26rpx 24rpx;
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

	/* 品牌图标退到中性底片里，彩色只保留在 32rpx 的图形本身 */
	.service-icon,
	.service-icon.is-telegram,
	.service-icon.is-whatsapp,
	.service-icon.is-instagram {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
		width: 56rpx;
		height: 56rpx;
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.04);
	}

	.service-icon-img {
		display: block;
		width: 34rpx;
		height: 34rpx;
		opacity: 0.82;
		filter: saturate(0.72) brightness(0.9);
	}

	.service-title-wrap,
	.contact-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.service-title,
	.contact-name {
		font-size: 28rpx;
		font-weight: 600;
		color: #A2957F;
	}

	.service-subtitle,
	.contact-link {
		font-size: 21rpx;
		font-weight: 500;
		color: #83796B;
		line-height: 1.35;
	}

	.service-count {
		font-size: 21rpx;
		font-weight: 500;
		color: #6E6559;
	}

	.contact-list {
		border-top: 1px solid rgba(255, 255, 255, 0.05);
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
		padding: 20rpx 26rpx;
	}

	.contact-row + .contact-row {
		border-top: 1px solid rgba(255, 255, 255, 0.04);
	}

	/* 三个渠道统一幽灵按钮，靠文字区分渠道，不再蓝/绿/粉各一色 */
	.contact-btn,
	.contact-btn.is-telegram,
	.contact-btn.is-whatsapp,
	.contact-btn.is-instagram {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		height: 48rpx;
		padding: 0 22rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 14rpx;
		background: rgba(255, 255, 255, 0.04);
		color: #A2957F;
		font-size: 21rpx;
		font-weight: 600;
	}

	.contact-btn:active {
		background: rgba(255, 255, 255, 0.08);
	}

	/* 没有可用渠道时的紧凑提示条 */
	.empty-inline {
		display: flex;
		align-items: center;
		gap: 14rpx;
		padding: 22rpx 26rpx;
		border-radius: 28rpx;
	}

	.empty-inline-text {
		flex: 1;
		min-width: 0;
		color: #83796B;
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1.4;
	}

	.empty-inline-btn {
		flex-shrink: 0;
		height: 48rpx;
		padding: 0 20rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 14rpx;
		background: rgba(255, 255, 255, 0.04);
		color: #A2957F;
		font-size: 21rpx;
		font-weight: 600;
	}

	/* ── 常见问题：搜索 ───────────────────────────────────── */

	.qa-search {
		display: flex;
		align-items: center;
		gap: 14rpx;
		box-sizing: border-box;
		height: 76rpx;
		padding: 0 22rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 22rpx;
		background: rgba(255, 255, 255, 0.04);
	}

	.qa-search-ico {
		flex-shrink: 0;
	}

	.qa-search-input {
		flex: 1;
		min-width: 0;
		height: 100%;
		padding: 0;
		border: 0;
		outline: none;
		background: transparent;
		color: #B3A78E;
		font-size: 24rpx;
		font-weight: 500;
		caret-color: #BFA478;
		-webkit-appearance: none;
		appearance: none;
	}

	.qa-search-input::placeholder {
		color: #655D52;
		font-size: 24rpx;
		font-weight: 500;
	}

	.qa-search-clear {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.06);
	}

	/* ── 常见问题：手风琴 ─────────────────────────────────── */

	.qa-card {
		box-sizing: border-box;
		margin-top: 20rpx;
		padding: 4rpx 28rpx;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 28rpx;
		background-color: #131315;
		background-image: radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.08);
	}

	.qa-row {
		padding: 28rpx 0;
		border-bottom: 1rpx solid rgba(255, 255, 255, 0.05);
	}

	.qa-row:last-child {
		border-bottom: 0;
	}

	/* 卡片内的第二组标题（账户与安全）：小字 + 细线 + 条数，
	   不再另起一张卡片，保持「一条问题清单」的阅读节奏。 */
	.qa-split {
		display: flex;
		align-items: center;
		gap: 14rpx;
		padding: 26rpx 0 20rpx;
	}

	.qa-split-text {
		flex-shrink: 0;
		color: #8A7E6C;
		font-size: 22rpx;
		font-weight: 700;
		letter-spacing: 0.6rpx;
	}

	.qa-split-rule {
		flex: 1;
		height: 1rpx;
		background: rgba(255, 255, 255, 0.07);
	}

	.qa-split-note {
		flex-shrink: 0;
		color: #6B6256;
		font-size: 20rpx;
		font-weight: 600;
	}

	.qa-top {
		display: flex;
		align-items: center;
		gap: 18rpx;
	}

	.qa-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 44rpx;
		height: 44rpx;
		border: 0;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		color: #756B5E;
		font-size: 24rpx;
		font-weight: 700;
		line-height: 1;
	}

	.qa-question {
		flex: 1;
		min-width: 0;
		color: #A2957F;
		font-size: 26rpx;
		font-weight: 600;
		line-height: 1.45;
	}

	.qa-toggle {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.04);
		color: #756B5E;
		transition: background-color 220ms ease, color 220ms ease;
	}

	.qa-row.is-open .qa-toggle {
		background: rgba(255, 255, 255, 0.07);
		color: #BFA478;
	}

	.qa-toggle-line {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 18rpx;
		height: 3rpx;
		border-radius: 999rpx;
		background: currentColor;
		transform: translate(-50%, -50%);
		transition: opacity 180ms ease, transform 220ms ease;
	}

	.qa-toggle-line.is-vertical {
		transform: translate(-50%, -50%) rotate(90deg);
	}

	.qa-row.is-open .qa-toggle-line.is-vertical {
		opacity: 0;
		transform: translate(-50%, -50%) rotate(90deg) scaleX(0.2);
	}

	.qa-answer-wrap {
		max-height: 0;
		overflow: hidden;
		opacity: 0;
		transform: translateY(-8rpx);
		transition: max-height 280ms ease, opacity 220ms ease, transform 260ms ease;
	}

	.qa-answer-wrap.is-open {
		max-height: 2600rpx;
		opacity: 1;
		transform: translateY(0);
	}

	.qa-answer {
		display: block;
		margin: 18rpx 0 0 62rpx;
		color: rgba(206, 194, 174, 0.58);
		font-size: 24rpx;
		font-weight: 500;
		line-height: 1.7;
	}

	.qa-answer :deep(b),
	.qa-answer :deep(strong) {
		color: #B5A78D;
		font-weight: 700;
	}

	.qa-answer :deep(li) {
		display: list-item;
		margin-left: 1.2em;
	}

	.qa-empty {
		display: flex;
		align-items: center;
		flex-direction: column;
		box-sizing: border-box;
		margin-top: 20rpx;
		padding: 48rpx 28rpx;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 28rpx;
		background-color: #131315;
		background-image: radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%);
		text-align: center;
	}

	.qa-empty-title {
		color: #C0B199;
		font-size: 26rpx;
		font-weight: 700;
	}

	.qa-empty-desc {
		margin-top: 10rpx;
		color: #83796B;
		font-size: 22rpx;
		font-weight: 500;
		line-height: 1.4;
	}

	.qa-empty-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 64rpx;
		margin-top: 24rpx;
		padding: 0 32rpx;
		border: 1px solid rgba(212, 175, 115, 0.22);
		border-radius: 18rpx;
		background: rgba(212, 175, 115, 0.08);
		color: #BFA478;
		font-size: 23rpx;
		font-weight: 700;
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
