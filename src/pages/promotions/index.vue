<template>
	<view :class="['promo-page', { 'is-embedded': embedded }]">
		<view v-if="!embedded" class="page-bg"></view>

		<scroll-view
			scroll-y
			class="content-scroll"
		>
			<view class="page-content">

				<!-- 分类胶囊（参考 huodong.html .cat-scroll）：按活动标题关键词归类，只显示有内容的分类 -->
				<view v-if="!loading && list.length" class="cat-row">
					<view
						v-for="c in catFilters"
						:key="c.key"
						:class="['cat-pill', { 'is-active': activeCat === c.key }]"
						@tap="activeCat = c.key"
					>
						<text class="cat-text">{{ c.label }}</text>
						<text v-if="c.count" class="cat-count">{{ c.count }}</text>
					</view>
				</view>

				<!-- 加载中骨架 -->
				<view v-if="loading" class="skeleton-list">
					<view v-for="i in 3" :key="i" class="skeleton-card">
						<view class="skeleton-img shimmer"></view>
						<view class="skeleton-body">
							<view class="skeleton-line shimmer" style="width: 70%;"></view>
							<view class="skeleton-line shimmer" style="width: 45%; margin-top: 10px;"></view>
						</view>
					</view>
				</view>

				<!-- 空状态 -->
				<view v-else-if="list.length === 0" class="empty-wrap">
					<view class="empty-icon-wrap">
						<uni-icons type="gift" size="64" color="rgba(212, 180, 117, 0.28)"></uni-icons>
					</view>
					<text class="empty-title">{{ $t('promotions.empty') }}</text>
					<text class="empty-desc">{{ $t('promotions.emptyDesc') }}</text>
					<view class="retry-btn" @tap="loadList">
						<text>{{ $t('promotions.retry') }}</text>
					</view>
				</view>

				<template v-else>
					<!-- ① 首推焦点横幅：只在「全部」出现。切到具体分类后直接进列表，
					     否则每个分类都会把第一张图放大成"精选推荐"，看着像没切过去 -->
					<view v-if="heroItem" class="hero-banner" @tap="goDetail(heroItem)">
						<image
							class="hero-img"
							:src="buildImageUrl(heroItem.image)"
							mode="aspectFill"
							lazy-load
						></image>
						<view class="hero-shade"></view>
						<text class="hero-badge">{{ heroBadge }}</text>
						<view class="hero-cta">
							<text class="hero-cta-text">{{ $t('promotions.joinNow') }}</text>
							<text class="hero-cta-arrow">›</text>
						</view>
					</view>

					<!-- ② 按分类分区（对齐 huodong.html 的分区标题）：
					     「全部」按 每日福利 / 新人专享 / VIP与代理 分组，空分组不渲染；
					     选具体分类时不再有多余标题，直接铺列表 -->
					<view v-if="listRows.length" class="promo-list">
						<template v-for="row in listRows" :key="row.key">
							<view v-if="row.type === 'head'" class="sec-head">
								<text class="sec-title">{{ row.title }}</text>
								<text class="sec-meta">{{ row.count }}</text>
							</view>
							<view v-else class="promo-card" @tap="goDetail(row.item)">
								<view v-if="hasCardImage(row.item)" class="card-img-wrap" :style="cardImageStyle(row.item)">
									<image
										class="card-img"
										:src="buildImageUrl(row.item.image)"
										mode="widthFix"
										lazy-load
										@load="onCardImageLoad(row.item, $event)"
									></image>
									<!-- 分类标只在「全部」有意义：已经选中某个分类时，每张卡都重复同一个标签 -->
									<view v-if="activeCat === 'all' && categoryKey(row.item)" class="cat-chip">
										<text class="cat-chip-text">{{ categoryLabel(row.item) }}</text>
									</view>
									<view v-if="row.item.isHot" class="hot-badge">
										<text class="hot-text">{{ $t('promotions.hot') }}</text>
									</view>
								</view>
								<!-- 后台没配图的活动：不再留一块空白占位，改成紧凑标题行 -->
								<view v-else class="card-plain">
									<view class="card-plain-ico">
										<svg-icon name="gift" :size="18" color="#D4B475" />
									</view>
								</view>
								<view class="card-footer">
									<text class="card-title">{{ row.item.title }}</text>
									<view class="card-arrow">
										<svg-icon
											v-if="isJumpActivity(row.item)"
											name="link"
											:size="16"
											color="#D4B475"
											class="card-link-icon"
										/>
										<uni-icons v-else type="right" size="15" color="#D4B475"></uni-icons>
									</view>
								</view>
							</view>
						</template>
					</view>
				</template>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<app-tabbar v-if="!embedded" :items="navItems" current="promotions" />
	</view>
</template>

<script>
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import { getGiftList } from '@/api/promotions.js'
	import { RED_MONEY_ACTIVITY_ID } from '@/utils/money-rain.js'
	import { homeMock } from '@/mock/home.js'
	import siteConfig from '@/config/site.js'
	import { reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'
	import { navigateAppTab } from '@/utils/tab-navigation.js'
	import { isFirstDepositActivity, saveActivityDetailContext } from '@/utils/activity-detail-context.js'
	import { campaignDetailUrl } from '@/utils/campaign-activity.js'

	/**
	 * 活动分类表：关键词覆盖中文 / 西语 / 英语，顺序即优先级。
	 * 「邀请/佣金/代理」归到 VIP与代理，和 huodong.html 的 data-cat 一致。
	 */
	const PROMO_CATEGORIES = [
		{
			key: 'vip',
			labelKey: 'promotions.catVip',
			keywords: ['vip', '代理', '佣金', '邀请', 'socio', 'agente', 'comisi', 'invitaci', 'sueldo', 'salary', 'partner', 'invite', 'referral', 'affiliate', 'embajador']
		},
		{
			key: 'daily',
			labelKey: 'promotions.catDaily',
			keywords: ['签到', '转盘', '红包', '救济', '每日', 'check', 'diario', 'ruleta', 'sobre', 'alivio', 'daily', 'spin', 'wheel', 'relief', 'rain', 'red packet', 'cashback']
		},
		{
			key: 'newbie',
			labelKey: 'promotions.catNewbie',
			keywords: ['注册', '首充', '新人', '新手', 'bienvenida', 'registro', 'primer dep', 'new player', 'welcome', 'first deposit', 'sign up', 'signup', 'novato']
		}
	]

	export default {
		name: 'PromotionsPage',
		components: { AppTabbar },
		props: {
			active: { type: Boolean, default: true },
			embedded: { type: Boolean, default: false }
		},
		data() {
			return {
				navItems: homeMock.navItems,
				list: [],
				loading: true,
				loaded: false,
				activeCat: 'all',
				imageRatios: {}
			}
		},
		computed: {
			/**
			 * 活动分类（对齐 huodong.html 的「全部 / 每日福利 / 新人专享 / VIP与代理」）。
			 * 后端 /image/gift 只给 title / image / isHot，没有分类字段，
			 * 所以按标题（含图片名、跳转链接）里的中/西/英关键词归类；
			 * 归类不到的活动只在「全部」里出现，不会凭空造一个空分类。
			 */
			catFilters() {
				const list = Array.isArray(this.list) ? this.list : []
				const counts = {}
				list.forEach((item) => {
					const key = this.categoryKey(item)
					if (key) counts[key] = (counts[key] || 0) + 1
				})
				const filters = [{ key: 'all', label: this.$t('promotions.catAll'), count: list.length }]
				PROMO_CATEGORIES.forEach((cat) => {
					if (counts[cat.key]) {
						filters.push({ key: cat.key, label: this.$t(cat.labelKey), count: counts[cat.key] })
					}
				})
				return filters
			},
			filteredList() {
				const list = Array.isArray(this.list) ? this.list : []
				if (this.activeCat === 'all') return list
				return list.filter((item) => this.categoryKey(item) === this.activeCat)
			},
			// 焦点横幅只在「全部」展示；选了具体分类就直接进列表，
			// 否则每个分类都把第一张图放大成"精选推荐"，看起来像没切过去
			heroItem() {
				if (this.activeCat !== 'all') return null
				return this.filteredList[0] || null
			},
			/**
			 * 列表行：把「分区标题」和「卡片」拍平成一个数组，模板只渲染一层。
			 * - 全部：按 每日福利 → 新人专享 → VIP与代理 分组（对齐 huodong.html 的分区标题），
			 *   分不出来的活动落到"其他活动"，空分组不出现
			 * - 具体分类：不插标题，直接铺该分类的卡片（胶囊高亮本身已表明当前分组）
			 */
			listRows() {
				const rows = []
				if (this.activeCat !== 'all') {
					this.filteredList.forEach((item, index) => {
						rows.push({ type: 'card', key: this.promoItemKey(item, index), item })
					})
					return rows
				}
				const hero = this.heroItem
				const rest = this.filteredList.filter((item) => item !== hero)
				const pushGroup = (key, title, list) => {
					if (!list.length) return
					rows.push({ type: 'head', key: `head-${key}`, title, count: list.length })
					list.forEach((item, index) => {
						rows.push({ type: 'card', key: `${key}-${this.promoItemKey(item, index)}`, item })
					})
				}
				const GROUP_ORDER = ['daily', 'newbie', 'vip']
				GROUP_ORDER.forEach((key) => {
					const cat = PROMO_CATEGORIES.find((entry) => entry.key === key)
					if (!cat) return
					pushGroup(key, this.$t(cat.labelKey), rest.filter((item) => this.categoryKey(item) === key))
				})
				pushGroup('other', this.$t('promotions.otherTitle'), rest.filter((item) => !this.categoryKey(item)))
				return rows
			},
			heroBadge() {
				return this.heroItem && this.heroItem.isHot
					? this.$t('promotions.hot')
					: this.$t('promotions.featured')
			}
		},
		onLoad() {
			if (!this.embedded) this.loadList()
		},
		watch: {
			active: {
				immediate: true,
				handler(value) {
					if (value && this.embedded && !this.loaded) {
						this.loaded = true
						this.loadList()
					}
				}
			}
		},
		methods: {
			hasCardImage(item) {
				return Boolean(this.buildImageUrl(item && item.image))
			},
			categoryKey(item) {
				if (!item) return ''
				const text = `${item.title || ''} ${item.image || ''} ${item.url || ''}`.toLowerCase()
				if (!text.trim()) return ''
				const hit = PROMO_CATEGORIES.find((cat) => cat.keywords.some((word) => text.indexOf(word) !== -1))
				return hit ? hit.key : ''
			},
			categoryLabel(item) {
				const key = this.categoryKey(item)
				const hit = PROMO_CATEGORIES.find((cat) => cat.key === key)
				return hit ? this.$t(hit.labelKey) : ''
			},
			isJumpActivity(item) {
				return [998, 999].includes(Number(item && item.id))
			},
			promoItemKey(item, index) {
				return `${item && item.id != null ? item.id : 'promo'}-${index}-${item && item.image ? item.image : ''}`
			},
			imageRatioKey(item) {
				if (item && item.id != null) return String(item.id)
				return String((item && item.image) || '')
			},
			cardImageStyle(item) {
				const ratio = this.imageRatios[this.imageRatioKey(item)]
				return ratio ? { aspectRatio: ratio } : {}
			},
			onCardImageLoad(item, event) {
				const detail = event && event.detail
				const width = Number(detail && detail.width)
				const height = Number(detail && detail.height)
				if (!(width > 0) || !(height > 0)) return
				const key = this.imageRatioKey(item)
				const ratio = `${width} / ${height}`
				if (this.imageRatios[key] === ratio) return
				this.imageRatios = { ...this.imageRatios, [key]: ratio }
			},
			loadList() {
				this.loading = true
				getGiftList()
					.then((data) => {
						this.list = this.extractGiftList(data)
					})
					.catch(() => {
						this.list = []
						uni.showToast({ title: this.$t('promotions.loadFail'), icon: 'none' })
					})
					.finally(() => {
						this.loading = false
					})
			},
			extractGiftList(data) {
				if (Array.isArray(data)) return data
				if (!data || typeof data !== 'object') return []
				if (Array.isArray(data.data)) return data.data
				if (Array.isArray(data.records)) return data.records
				if (Array.isArray(data.list)) return data.list
				if (data.page && Array.isArray(data.page.records)) return data.page.records
				return []
			},
			buildImageUrl(path) {
				if (!path) return ''
				if (/^https?:\/\//.test(path)) return path
				const base = String(siteConfig.imageBaseUrl || '').replace(/\/$/, '')
				const cleanPath = path.startsWith('/') ? path : '/' + path
				return base + cleanPath
			},
			goDetail(item) {
				if (this.isJumpActivity(item)) {
					this.openJumpActivity(item)
					return
				}
				if (isFirstDepositActivity(item)) {
					saveActivityDetailContext('first-deposit', item)
					this.navigateToDetail('/activity/first-deposit')
					return
				}
				if (Number(item && item.id) === 1) {
					this.navigateToDetail(`/activity/invite-chest?id=${item.id}&title=${encodeURIComponent(item.title || '')}`)
					return
				}
				// VIP 活动切到活动页 VIP 页签
				if (Number(item && item.id) === 6) {
					this.openVipTab()
					return
				}
				if (Number(item && item.id) === 12) {
					saveActivityDetailContext('register-gift', item)
					this.navigateToDetail('/activity/register-gift')
					return
				}
				// 红包雨活动：进活动详情页（场次/规则在详情页，场次时间直接取列表的 params.timeList，详情页不再请求接口）
				if (Number(item && item.id) === RED_MONEY_ACTIVITY_ID) {
					saveActivityDetailContext('red-money', item)
					this.navigateToDetail(`/activity/red-money?title=${encodeURIComponent(item.title || '')}`)
					return
				}
				const campaignUrl = campaignDetailUrl(item)
				if (campaignUrl) {
					this.navigateToDetail(campaignUrl)
					return
				}
				this.navigateToDetail(`/promotions/detail?id=${item.id}&title=${encodeURIComponent(item.title || '')}&url=${encodeURIComponent(item.url || '')}&image=${encodeURIComponent(this.buildImageUrl(item.image) || '')}&isHot=${item.isHot ? 'true' : 'false'}`)
			},
			extractJumpTarget(richText) {
				const source = String(richText || '').trim()
				if (!source) return ''

				const paragraphMatch = source.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)
				const paragraph = paragraphMatch ? paragraphMatch[1] : source
				const hrefMatch = paragraph.match(/<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\1/i)
				const rawTarget = hrefMatch
					? hrefMatch[2]
					: paragraph.replace(/<br\s*\/?>/gi, '').replace(/<[^>]+>/g, '').trim()

				return this.decodeHtmlEntities(rawTarget).trim()
			},
			decodeHtmlEntities(value) {
				return String(value || '')
					.replace(/&amp;/gi, '&')
					.replace(/&quot;/gi, '"')
					.replace(/&#39;|&apos;/gi, "'")
					.replace(/&lt;/gi, '<')
					.replace(/&gt;/gi, '>')
					.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
					.replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
			},
			openJumpActivity(item) {
				const target = this.extractJumpTarget(item && item.url)
				if (/^https?:\/\//i.test(target)) {
					this.openExternalLink(target)
					return
				}
				// 邀请好友 / 代理跳转活动：切到代理界面
				if (this.isAgentJumpTarget(item, target)) {
					this.openAgentTab()
					return
				}
				if (target.startsWith('/') && !target.startsWith('//')) {
					this.navigateToDetail(target)
					return
				}
				// 跳转类活动没有有效外链时，默认进代理（邀请好友）
				this.openAgentTab()
			},
			isAgentJumpTarget(item, target) {
				const path = String(target || '').split('?')[0].toLowerCase()
				if (path.indexOf('/invite') !== -1 || path.indexOf('invite/index') !== -1) return true
				const title = String((item && item.title) || '').toLowerCase()
				const rawUrl = String((item && item.url) || '').toLowerCase()
				const blob = `${title} ${path} ${rawUrl}`
				return /invite|agent|socio|partner|referral|代理|邀请/.test(blob)
			},
			openAgentTab() {
				startDualPageSlide('forward')
				navigateAppTab('agent')
			},
			openExternalLink(url) {
				// #ifdef H5
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
				}
				// #endif

				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
				}
				// #endif
			},
			openVipTab() {
				if (this.embedded) {
					let parent = this.$parent
					while (parent && typeof parent.switchTab !== 'function') {
						parent = parent.$parent
					}
					if (parent && typeof parent.switchTab === 'function') {
						parent.switchTab(1)
						return
					}
				}
				startDualPageSlide('forward')
				reLaunchWithProgress({ url: '/promotions?activityTab=1' })
			},
			navigateToDetail(url) {
				startDualPageSlide('forward')
				uni.navigateTo({ url })
			},
			normalizeParams(params) {
				if (!params) return ''
				return typeof params === 'string' ? params : JSON.stringify(params)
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
	/* ─── 页面结构 ───────────────────────────────────────── */

	.promo-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: var(--th-bg);
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.promo-page.is-embedded {
		height: 100%;
		min-height: 0;
		background: transparent;
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		/* 参考 huodong.html .app-shell：顶部香槟光晕 + 纵向深黑渐变 */
		background:
			radial-gradient(circle at 50% 0%, rgba(212, 180, 117, 0.12), transparent 45%),
			linear-gradient(180deg, #151518 0%, #09090B 35%);
		pointer-events: none;
	}

	/* ─── 滚动区域 ──────────────────────────────────────── */

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: var(--real-vh, 100lvh);
	}

	.promo-page.is-embedded .content-scroll {
		height: 100%;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		margin: 0 auto;
		padding: calc(env(safe-area-inset-top) + 16px) 16px 0;
	}

	.promo-page.is-embedded .page-content {
		padding: 14px 16px 0;
	}

	.bottom-pad {
		height: calc(74px + env(safe-area-inset-bottom) + 44px);
	}

	/* ─── 分类胶囊 ──────────────────────────────────────── */

	.cat-row {
		/* 分类只有 4 个，不再做横向滚动：H5 手机能滑，但 PC 手机框里鼠标拖不动、
		   滚轮是纵向的，最后一枚永远"滑不到"，右侧渐隐还会把它压暗。
		   改成两列等宽，任何宽度都完整可见，也不会出现 3+1 的孤行。 */
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		width: 100%;
		min-width: 0;
		gap: 8px;
		padding: 2px 0 12px;
	}

	@media screen and (max-width: 380px) {
		.cat-row {
			gap: 6px;
		}

		.cat-pill {
			padding: 5px 8px;
		}

		.cat-text {
			font-size: 11.5px;
		}
	}

	.cat-pill {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 5px;
		min-width: 0;
		padding: 6px 10px;
		border-radius: 99px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		background: rgba(255, 255, 255, 0.05);
		transition: all 0.2s;
	}

	.cat-count {
		flex: 0 0 auto;
		color: rgba(142, 142, 147, 0.8);
		font-size: 10px;
		font-weight: 700;
		line-height: 1;
	}

	.cat-pill.is-active .cat-count {
		color: rgba(212, 180, 117, 0.85);
	}

	.cat-pill.is-active {
		border-color: rgba(212, 180, 117, 0.4);
		background: rgba(212, 180, 117, 0.15);
	}

	.cat-text {
		color: #8E8E93;
		font-size: 12px;
		font-weight: 600;
		white-space: nowrap;
		/* 两列等宽时给长分类名兜底，不换行、超出省略 */
		display: block;
		min-width: 0;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.cat-pill.is-active .cat-text {
		color: #F3DFB3;
		font-weight: 700;
	}

	/* ─── 首推焦点横幅 ──────────────────────────────────── */

	.hero-banner {
		position: relative;
		display: block;
		width: 100%;
		height: 172px;
		border-radius: 18px;
		overflow: hidden;
		border: 1px solid rgba(212, 180, 117, 0.32);
		background: linear-gradient(135deg, #2B261D 0%, #18181B 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 244, 214, 0.22),
			0 10px 26px rgba(0, 0, 0, 0.55);
	}

	.hero-banner:active {
		transform: scale(0.995);
	}

	.hero-img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.hero-shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			180deg,
			rgba(10, 10, 12, 0.06) 0%,
			rgba(10, 10, 12, 0.18) 52%,
			rgba(10, 10, 12, 0.78) 100%
		);
		pointer-events: none;
	}

	.hero-badge {
		position: absolute;
		top: 12px;
		left: 12px;
		padding: 3px 9px;
		border-radius: 6px;
		background: linear-gradient(180deg, #F3DFB3 0%, #D4B475 100%);
		color: #16130D;
		font-size: 10.5px;
		font-weight: 800;
		letter-spacing: 0.3px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
	}

	.hero-cta {
		position: absolute;
		right: 12px;
		bottom: 12px;
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 7px 14px;
		border-radius: 99px;
		border: 1px solid rgba(255, 244, 214, 0.28);
		background: rgba(20, 18, 14, 0.62);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.hero-cta-text {
		color: #F3DFB3;
		font-size: 12.5px;
		font-weight: 700;
	}

	.hero-cta-arrow {
		color: #F3DFB3;
		font-size: 14px;
		font-weight: 700;
		line-height: 1;
	}

	/* ─── 分区标题 ──────────────────────────────────────── */

	.sec-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		padding: 20px 2px 10px;
	}

	.sec-title {
		color: #F5F5F7;
		font-size: 15px;
		font-weight: 800;
		letter-spacing: 0.2px;
	}

	.sec-title::before {
		content: '';
		display: inline-block;
		width: 3px;
		height: 12px;
		margin-right: 7px;
		border-radius: 2px;
		background: linear-gradient(180deg, #F3DFB3, #D4B475);
		vertical-align: -1px;
	}

	.sec-meta {
		color: #5C5C62;
		font-size: 11.5px;
		font-weight: 600;
	}

	/* ─── 页内标题 ──────────────────────────────────────── */

	.page-title-area {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		margin-bottom: 18rpx;
	}

	.page-main-title {
		color: var(--th-tx-strong);
		font-size: 44rpx;
		font-weight: 900;
		line-height: 1.15;
	}

	.page-sub-title {
		color: rgba(var(--th-tx-rgb), 0.48);
		font-size: 24rpx;
		font-weight: 700;
	}

	/* ─── 骨架屏 ────────────────────────────────────────── */

	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.skeleton-card {
		border-radius: 16px;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.07);
		background: linear-gradient(180deg, #222226 0%, #19191C 100%);
	}

	.skeleton-img {
		width: 100%;
		height: 150px;
	}

	.skeleton-body {
		padding: 14px;
	}

	.skeleton-line {
		height: 12px;
		border-radius: 6px;
	}

	@keyframes shimmer {
		0% { background-position: -300px 0; }
		100% { background-position: 300px 0; }
	}

	.shimmer {
		background: linear-gradient(
			90deg,
			rgba(255, 255, 255, 0.03) 0%,
			rgba(255, 255, 255, 0.08) 50%,
			rgba(255, 255, 255, 0.03) 100%
		);
		background-size: 600px 100%;
		animation: shimmer 1.4s infinite;
	}

	/* ─── 空状态 ────────────────────────────────────────── */

	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 56px 32px;
		gap: 8px;
	}

	.empty-icon-wrap {
		margin-bottom: 6px;
	}

	.empty-title {
		color: rgba(245, 245, 247, 0.62);
		font-size: 14px;
		font-weight: 800;
	}

	.empty-desc {
		color: rgba(245, 245, 247, 0.32);
		font-size: 12px;
		font-weight: 600;
		text-align: center;
	}

	.retry-btn {
		margin-top: 8px;
		padding: 8px 20px;
		border: 1px solid rgba(212, 180, 117, 0.35);
		border-radius: 99px;
		background: rgba(212, 180, 117, 0.08);
	}

	.retry-btn text {
		color: #F3DFB3;
		font-size: 12px;
		font-weight: 700;
	}

	/* ─── 活动卡片列表（huodong.html .frosted-block 材质）──── */

	.promo-list {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.promo-card {
		border-radius: 16px;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.07);
		background-color: #19191C;
		background-image: linear-gradient(180deg, #26262A 0%, #19191C 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.14),
			0 8px 20px rgba(0, 0, 0, 0.52);
	}

	.promo-card:active {
		opacity: 0.9;
		transform: scale(0.995);
	}

	.card-img-wrap {
		position: relative;
		width: 100%;
		/* 图还没到时先按常见横幅比例占位，加载后再换成原图宽高比 */
		aspect-ratio: 750 / 340;
		overflow: hidden;
		background-color: #131316;
	}

	.card-img,
	.card-img-wrap ::v-deep uni-image,
	.card-img-wrap ::v-deep img,
	.card-img-wrap ::v-deep div {
		background-color: transparent !important;
	}

	.card-img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.hot-badge {
		position: absolute;
		top: 10px;
		right: 10px;
		padding: 3px 9px;
		border-radius: 6px;
		background: linear-gradient(180deg, #F3DFB3 0%, #D4B475 100%);
		box-shadow: 0 3px 10px rgba(0, 0, 0, 0.4);
	}

	/* 分类标：叠在图上左上角，磨砂底 + 香槟描边，和 huodong 的 .tag-pill 同观感 */
	/* 无图活动：矮条 + 图标，避免 img 空 src 撑出一大块空白 */
	.card-plain {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 74px;
		background:
			radial-gradient(ellipse at 20% 0%, rgba(212, 180, 117, 0.16), transparent 60%),
			linear-gradient(135deg, #232323 0%, #161618 100%);
	}

	.card-plain-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		border: 1px solid rgba(212, 180, 117, 0.3);
		border-radius: 10px;
		background: rgba(212, 180, 117, 0.1);
	}

	.cat-chip {
		position: absolute;
		top: 10px;
		left: 10px;
		padding: 3px 9px;
		border: 1px solid rgba(212, 180, 117, 0.34);
		border-radius: 6px;
		background: rgba(12, 12, 14, 0.62);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.cat-chip-text {
		color: #E8D1A3;
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.2px;
		white-space: nowrap;
	}

	.hot-text {
		color: #16130D;
		font-size: 10px;
		font-weight: 800;
		letter-spacing: 0.4px;
	}

	.card-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 12px 14px;
		gap: 10px;
	}

	.card-title {
		flex: 1;
		min-width: 0;
		color: #F5F5F7;
		font-size: 14.5px;
		font-weight: 700;
		line-height: 1.35;
	}

	.card-arrow {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.card-link-icon {
		display: block;
		width: 16px;
		height: 16px;
	}
</style>
