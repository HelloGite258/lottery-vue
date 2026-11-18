<!--
	全部游戏(Todos los juegos)—— 版面参考 games.html:
	  顶部返回 + 标题/副标题 · 扁平搜索框 · 厂商胶囊标签(横向可滑) ·
	  分类胶囊(该厂商有分类时才出现) · 3 列方块卡网格(封面 + 星标 + 名称 + 在线人数) · 底部 1 / N 翻页。

	数据:GET /image/blist 取厂商 → GET /image/ng2?brandId=&categoryId= 取该厂商(某分类)的游戏;
	「热门」页签 = 所有厂商游戏合并去重(按热度人数降序),首次点开才拉,之后走缓存。
	游戏封面比例 1:1;在线人数是纯前端稳定散列(按游戏 key),只为版面服务,不代表真实在线。
-->
<template>
	<view class="sg-page">
		<!-- ① 头部:返回 + 标题/副标题 -->
		<view class="sg-header">
			<view class="sg-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#E5CFA4"></uni-icons>
			</view>
			<view class="sg-header-copy">
				<text class="sg-title">{{ $t('home.lobby.allGames') }}</text>
				<text class="sg-desc">{{ $t('home.lobby.allGamesDesc') }}</text>
			</view>
		</view>

		<!-- ② 搜索 -->
		<view class="sg-search">
			<uni-icons type="search" size="16" color="rgba(232, 232, 235, 0.45)"></uni-icons>
			<input
				class="sg-search-input"
				type="text"
				confirm-type="search"
				:value="searchKeyword"
				:placeholder="$t('home.lobby.search')"
				placeholder-class="sg-search-ph"
				@input="onSearchInput"
			/>
			<view v-if="searchKeyword" class="sg-search-clear" @tap="clearSearch">
				<uni-icons type="clear" size="16" color="rgba(232, 232, 235, 0.45)"></uni-icons>
			</view>
		</view>

		<!-- ③ 厂商胶囊 -->
		<scroll-view scroll-x class="sg-pills" :show-scrollbar="false">
			<view class="sg-pill-row">
				<view :class="['sg-pill', 'is-hot', { 'is-active': hotMode }]" @tap="selectHot">
					<text class="sg-pill-flame">🔥</text>
					<text class="sg-pill-label">{{ $t('home.lobby.hotTab') }}</text>
				</view>
				<view
					v-for="brand in brands"
					:key="brand.key"
					:class="['sg-pill', { 'is-active': !hotMode && brand.title === activeBrand }]"
					@tap="selectBrand(brand.title)"
				>
					<image
						v-if="brand.imageUrl && !brand.logoFailed"
						class="sg-pill-logo"
						:src="brand.imageUrl"
						mode="aspectFit"
						@error="onBrandLogoError(brand)"
					></image>
					<text class="sg-pill-label">{{ brand.title }}</text>
				</view>
			</view>
		</scroll-view>

		<!-- ④ 分类胶囊:当前厂商有分类时才出现 -->
		<scroll-view v-if="showCategories" scroll-x class="sg-cats" :show-scrollbar="false">
			<view class="sg-pill-row">
				<view :class="['sg-pill', 'is-cat', { 'is-active': activeCategory == null }]" @tap="selectCategory(null)">
					<text class="sg-pill-label">{{ $t('home.lobby.allCats') }}</text>
				</view>
				<view
					v-for="cat in categories"
					:key="cat.key"
					:class="['sg-pill', 'is-cat', { 'is-active': cat.id === activeCategory }]"
					@tap="selectCategory(cat.id)"
				>
					<text class="sg-pill-label">{{ cat.title }}</text>
				</view>
			</view>
		</scroll-view>

		<!-- ⑤ 游戏网格（左右滑动 / 鼠标拖拽翻页） -->
		<view
			class="sg-stage"
			@touchstart="onSwipeStart"
			@touchmove="onSwipeMove"
			@touchend="onSwipeEnd"
			@touchcancel="onSwipeCancel"
			@mousedown="onSwipeStart"
			@mousemove="onSwipeMove"
			@mouseup="onSwipeEnd"
			@mouseleave="onSwipeCancel"
		>
			<scroll-view scroll-y class="sg-scroll" :show-scrollbar="false" :scroll-top="scrollTop">
				<view v-if="loading && !games.length" class="sg-state">
					<text>{{ $t('common.loading') }}</text>
				</view>
				<view v-else-if="!filteredGames.length" class="sg-state">
					<text>{{ $t('home.lobby.empty') }}</text>
				</view>
				<view v-else :class="['sg-grid', pageFx]">
					<view v-for="card in visibleGames" :key="card.key" class="sg-card" @tap="launchGame(card)">
						<view class="sg-thumb">
							<!-- 封面按素材原始宽高显示，格子高度由图片自己撑开 -->
							<image
								v-if="card.imageUrl && !coverErrors[card.key]"
								class="sg-cover"
								:src="card.imageUrl"
								mode="aspectFill"
								@error="onCoverError(card)"
							></image>
							<text v-else class="sg-cover-fallback">{{ card.title }}</text>
						</view>
						<view class="sg-info">
							<text class="sg-name">{{ card.title }}</text>
							<view class="sg-players">
								<view class="sg-dot"></view>
								<text class="sg-players-text">{{ formatPlayers(card.players) }} {{ $t('home.lobby.trendingPlaying') }}</text>
							</view>
						</view>
					</view>
				</view>
			</scroll-view>
		</view>

		<!-- ⑥ 翻页 -->
		<view v-if="pageCount > 1" class="sg-pager">
			<view :class="['sg-page-btn', { 'is-disabled': page <= 1 }]" @tap="changePage(-1)">
				<view class="sg-page-arrow is-prev"></view>
			</view>
			<text class="sg-page-status">{{ page }} / {{ pageCount }}</text>
			<view :class="['sg-page-btn', { 'is-disabled': page >= pageCount }]" @tap="changePage(1)">
				<view class="sg-page-arrow is-next"></view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { openLoginPage } from '@/utils/auth-navigation.js'
	import { getBrandGameList, getGameBrandList, getGameLaunchUrl, getHomePopularGames } from '@/api/promotions.js'
	import { normalizeBannerImageUrl } from '@/utils/pc-home-banners.js'
	import { attachPcHScroll } from '@/utils/pc-hscroll.js'
	import { openLobbyGameFrame } from '@/utils/lobby-game-launch.js'

	// 每页默认 4 列 × 3 行；实际值在 mounted 后按可视高度算（见 computePageSize），
	// 免得大屏底部空出大半屏、显得游戏很少
	const DEFAULT_PAGE_SIZE = 12
	const GRID_COLUMNS = 4
	const MIN_ROWS = 3
	const MAX_PAGE_SIZE = 40

	export default {
		data() {
			return {
				brands: [],
				activeBrand: '',
				activeCategory: null,
				hotMode: false,
				hotGames: [],
				hotLoaded: false,
				hotLoading: false,
				games: [],
				searchKeyword: '',
				page: 1,
				pageSize: DEFAULT_PAGE_SIZE,
				pageFx: '',
				scrollTop: 0,
				loading: false,
				requestSerial: 0,
				brandRequestSerial: 0,
				initialBrand: '',
				initialCategoryId: null,
				playersTimer: null,
				// 封面 CDN 缺图（当前 tada/31102~31104 返回 403）时记下来，改用文字兜底，
				// 否则 0 高度的图会把卡片撑成一条、同排高度全乱
				coverErrors: {}
			}
		},
		computed: {
			activeBrandCard() {
				return (this.brands || []).find((item) => item.title === this.activeBrand) || null
			},
			categories() {
				return (this.activeBrandCard && this.activeBrandCard.gameCategoryList) || []
			},
			// 热门态 / 只有 0~1 个分类时不显示分类行,版面保持干净
			showCategories() {
				return !this.hotMode && this.categories.length > 1
			},
			filteredGames() {
				const keyword = String(this.searchKeyword || '').trim().toLowerCase()
				const list = Array.isArray(this.games) ? this.games : []
				if (!keyword) return list
				return list.filter((card) => String((card && card.title) || '').toLowerCase().indexOf(keyword) !== -1)
			},
			pageCount() {
				return Math.max(1, Math.ceil(this.filteredGames.length / this.pageSize))
			},
			visibleGames() {
				const page = Math.min(this.page, this.pageCount)
				const start = (page - 1) * this.pageSize
				return this.filteredGames.slice(start, start + this.pageSize)
			}
		},
		watch: {
			searchKeyword() {
				this.page = 1
				this.resetScroll()
			},
			games() {
				// 列表到位后卡片才存在，这时才量得到卡片高度；图片随后陆续加载还会变，交给 schedule 兜住
				this.$nextTick(() => this.scheduleFitPageSize())
			}
		},
		created() {
			// Vue Router + KeepAlive/Transition 时 onLoad 可能晚于首屏；created 先吃路由 query 并拉品牌
			this.applyRouteQuery((this.$route && this.$route.query) || {})
			this.loadBrands()
		},
		onLoad(query) {
			this.applyRouteQuery(query)
			this.loadBrands()
		},
		mounted() {
			this._unbindPillsHScroll = attachPcHScroll(this, '.sg-pills')
			this._unbindCatsHScroll = attachPcHScroll(this, '.sg-cats')
			this.startPlayersTicker()
			this.bindPageSize()
		},
		beforeDestroy() {
			this.unbindHScroll()
			this.stopPlayersTicker()
			this.unbindPageSize()
		},
		beforeUnmount() {
			this.unbindHScroll()
			this.stopPlayersTicker()
			this.unbindPageSize()
		},
		methods: {
			unbindHScroll() {
				if (this._unbindPillsHScroll) this._unbindPillsHScroll()
				if (this._unbindCatsHScroll) this._unbindCatsHScroll()
				this._unbindPillsHScroll = null
				this._unbindCatsHScroll = null
			},
			bindPageSize() {
				this.computePageSize()
				// 首屏卡片 / 封面 / 字体陆续到位，容器与卡片高度都会变，多补几次
				this._pageSizeTimers = [120, 400, 1000, 2000, 3500].map((ms) =>
					setTimeout(() => this.computePageSize(), ms)
				)
				if (typeof window !== 'undefined') {
					this._onResizePageSize = () => this.scheduleFitPageSize()
					window.addEventListener('resize', this._onResizePageSize)

					// 封面按素材比例撑高 → 图加载完后卡片高度才定型，这里监听所有图片 load（捕获阶段）
					this._onImgLoadPageSize = (e) => {
						const t = e && e.target
						if (!t || t.tagName !== 'IMG') return
						if (!t.closest || !t.closest('.sg-grid')) return
						this.scheduleFitPageSize()
					}
					window.addEventListener('load', this._onImgLoadPageSize, true)

					// 关键：可用高度是「布局完之后」才准的。首帧量到的可能是 0 或一个半成品高度，
					// 用 ResizeObserver 盯着滚动容器与网格：容器一稳定、或图片加载把卡片撑高，
					// 就重算一次，避免停在一个过小的 pageSize 上（那样底部会空出一大块）
					if (typeof ResizeObserver !== 'undefined') {
						this._pageSizeObserver = new ResizeObserver(() => this.scheduleFitPageSize())
						this._observedEls = []
						this.$nextTick(() => this.ensurePageSizeObservers())
					}
				}
			},
			unbindPageSize() {
				(this._pageSizeTimers || []).forEach((t) => clearTimeout(t))
				this._pageSizeTimers = null
				if (this._fitTimer) {
					clearTimeout(this._fitTimer)
					this._fitTimer = null
				}
				if (this._pageSizeObserver) {
					this._pageSizeObserver.disconnect()
					this._pageSizeObserver = null
				}
				this._observedEls = null
				if (typeof window !== 'undefined') {
					if (this._onResizePageSize) window.removeEventListener('resize', this._onResizePageSize)
					if (this._onImgLoadPageSize) window.removeEventListener('load', this._onImgLoadPageSize, true)
				}
				this._onResizePageSize = null
				this._onImgLoadPageSize = null
			},
			// 合并短时间内的多次触发（图片批量 load 时会有十几个）
			scheduleFitPageSize() {
				if (typeof window === 'undefined') return
				if (this._fitTimer) clearTimeout(this._fitTimer)
				this._fitTimer = setTimeout(() => {
					this._fitTimer = null
					this.computePageSize()
				}, 120)
			},
			// 网格/滚动容器可能在「加载中 → 列表」切换时被整块重建，所以每次重算都补挂一次观察
			ensurePageSizeObservers() {
				const observer = this._pageSizeObserver
				if (!observer) return
				if (!this._observedEls) this._observedEls = []
				const targets = [document.querySelector('.sg-scroll'), document.querySelector('.sg-grid')]
				targets.forEach((el) => {
					if (!el || this._observedEls.indexOf(el) !== -1) return
					this._observedEls.push(el)
					observer.observe(el)
				})
			},
			/**
			 * 一屏能排几行就排几行：可用高度 ÷ 卡片高度算行数，再乘 4 列。
			 * 行数向上取整：宁可最后一行露出半截（网格本身可纵滚），也不在底部留一块空白。
			 */
			computePageSize() {
				if (typeof document === 'undefined') return
				this.ensurePageSizeObservers()
				const scroller = document.querySelector('.sg-scroll')
				const grid = document.querySelector('.sg-grid')
				const card = grid && grid.querySelector('.sg-card')
				if (!scroller || !grid || !card) return
				const avail = scroller.clientHeight
				// offsetHeight 不受翻页动画的 scale 影响（getBoundingClientRect 会量到缩放后的值）
				const cardH = card.offsetHeight || card.getBoundingClientRect().height
				// 布局还没稳定时量到的值（0 / 一条卡片）不可信，等下一次触发
				if (!avail || !cardH || avail < cardH) return
				const cs = window.getComputedStyle(grid)
				const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)
				const gap = parseFloat(cs.rowGap) || 0
				const rows = Math.max(MIN_ROWS, Math.ceil((avail - padY + gap) / (cardH + gap)))
				const next = Math.min(rows * GRID_COLUMNS, MAX_PAGE_SIZE)
				if (next === this.pageSize) return
				this.pageSize = next
				// 页数变少时把当前页收回来，避免出现「7 / 5」
				this.$nextTick(() => {
					if (this.page > this.pageCount) this.page = this.pageCount
				})
			},
			// 在玩人数要"活":与首页热门游戏同一节奏(2.6s),小幅上下浮动
			startPlayersTicker() {
				this.stopPlayersTicker()
				this.playersTimer = setInterval(() => this.tickPlayers(), 2600)
			},
			stopPlayersTicker() {
				if (!this.playersTimer) return
				clearInterval(this.playersTimer)
				this.playersTimer = null
			},
			tickPlayers() {
				const bump = (card) => {
					if (!card) return
					const base = Number(card.playersBase || card.players) || 0
					if (!base) return
					// 记一次基准,之后围绕基准 ±6% 抖动,不会越漂越远
					card.playersBase = base
					const swing = Math.max(3, Math.round(base * 0.012))
					const delta = Math.round((Math.random() * 2 - 1) * swing)
					const next = Math.max(Math.round(base * 0.94), Math.min(Math.round(base * 1.06), (Number(card.players) || base) + delta))
					card.players = Math.max(300, next)
				}
				;(this.games || []).forEach(bump)
				;(this.hotGames || []).forEach(bump)
			},
			applyRouteQuery(query) {
				this.initialBrand = decodeURIComponent(String((query && query.brand) || ''))
				const rawCategory = query && (query.categoryId != null ? query.categoryId : query.category)
				const parsedCategory = Number(rawCategory)
				this.initialCategoryId = Number.isFinite(parsedCategory) && parsedCategory > 0 ? parsedCategory : null
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
					return
				}
				uni.reLaunch({ url: '/home' })
			},
			// 品牌图标 403/404 时退回纯文字胶囊,不留破图
			onBrandLogoError(brand) {
				if (!brand) return
				brand.logoFailed = true
			},
			onSearchInput(event) {
				const detail = event && event.detail
				const raw = detail && detail.value != null
					? detail.value
					: (event && event.target ? event.target.value : '')
				this.searchKeyword = String(raw == null ? '' : raw)
			},
			clearSearch() {
				this.searchKeyword = ''
			},
			resetScroll() {
				this.scrollTop = this.scrollTop === 0 ? 1 : 0
			},
			loadBrands() {
				const serial = this.brandRequestSerial + 1
				this.brandRequestSerial = serial
				this.loading = true
				getGameBrandList()
					.then((data) => {
						if (serial !== this.brandRequestSerial) return
						const brands = this.extractList(data)
							.map((item, index) => this.normalizeBrand(item, index))
							.filter(Boolean)
						this.brands = brands
						const titles = brands.map((item) => item.title)
						const preferred = titles.indexOf(this.initialBrand) !== -1 ? this.initialBrand : (titles[0] || '')
						if (preferred) this.selectBrand(preferred, true)
						else this.loading = false
					})
					.catch(() => {
						if (serial !== this.brandRequestSerial) return
						this.brands = []
						this.games = []
						this.loading = false
					})
			},
			// 热门:与首页热门区同一个接口(GET /image/pg2),首次点开才拉,之后复用缓存
			selectHot() {
				if (this.hotMode && this.games.length) return
				this.hotMode = true
				this.activeBrand = ''
				this.activeCategory = null
				this.page = 1
				this.resetScroll()
				if (this.hotLoaded) {
					this.games = this.hotGames
					return
				}
				if (this.hotLoading) return
				const serial = this.requestSerial + 1
				this.requestSerial = serial
				this.hotLoading = true
				this.loading = true
				getHomePopularGames()
					.then((data) => {
						if (serial !== this.requestSerial) return
						const list = this.extractList(data)
							.map((item, index) => this.normalizePopularGame(item, index))
							.filter(Boolean)
						this.hotGames = list
						this.hotLoaded = true
						if (this.hotMode) this.games = list
					})
					.catch(() => {
						if (serial !== this.requestSerial) return
						this.hotGames = []
						if (this.hotMode) this.games = []
					})
					.finally(() => {
						if (serial !== this.requestSerial) return
						this.hotLoading = false
						this.loading = false
					})
			},
			selectBrand(brand, force = false) {
				if (!brand) return
				if (!force && !this.hotMode && brand === this.activeBrand && this.games.length) return
				const brandCard = (this.brands || []).find((item) => item.title === brand)
				const brandId = brandCard && brandCard.brandId
				this.hotMode = false
				this.activeBrand = brand
				this.page = 1
				this.resetScroll()
				if (brandId == null) {
					this.activeCategory = null
					this.games = []
					this.loading = false
					return
				}
				this.activeCategory = this.resolveCategoryId(brandCard)
				this.fetchBrandGames(brandCard, brand)
			},
			// 分类:null = 全部(不传 categoryId)
			selectCategory(id) {
				const nextId = id == null ? null : Number(id)
				if (nextId === this.activeCategory) return
				this.activeCategory = Number.isFinite(nextId) && nextId > 0 ? nextId : null
				this.page = 1
				this.resetScroll()
				if (this.activeBrandCard) this.fetchBrandGames(this.activeBrandCard, this.activeBrand)
			},
			// 路由带进来的 categoryId 只有属于该厂商时才生效,否则默认「全部」
			resolveCategoryId(brandCard) {
				const list = (brandCard && brandCard.gameCategoryList) || []
				if (!list.length) return null
				const ids = list.map((item) => item.id)
				if (this.initialCategoryId != null && ids.indexOf(this.initialCategoryId) !== -1) {
					return this.initialCategoryId
				}
				return null
			},
			fetchBrandGames(brandCard, brand) {
				const brandId = brandCard && brandCard.brandId
				if (brandId == null) return
				const serial = this.requestSerial + 1
				this.requestSerial = serial
				this.loading = true
				this.games = []
				getBrandGameList(brandId, this.activeCategory)
					.then((data) => {
						if (serial !== this.requestSerial) return
						this.games = this.extractList(data)
							.map((item, index) => this.normalizeGame(item, index, brand))
							.filter(Boolean)
					})
					.catch(() => {
						if (serial !== this.requestSerial) return
						this.games = []
					})
					.finally(() => {
						if (serial === this.requestSerial) this.loading = false
					})
			},
			changePage(step) {
				const next = this.page + step
				if (next < 1 || next > this.pageCount) return
				this.page = next
				this.markPageFx(step)
				this.resetScroll()
			},
			// 翻页入场动画只给网格一次,340ms 后清掉,避免类名常驻导致重播
			markPageFx(step) {
				this.pageFx = step > 0 ? 'is-page-next' : 'is-page-prev'
				if (this._pageFxTimer) clearTimeout(this._pageFxTimer)
				this._pageFxTimer = setTimeout(() => {
					this.pageFx = ''
				}, 340)
			},
			// 左右滑动翻页(与首页 lobby 同一套手势):先判主轴,横向位移要明显大于纵向才翻页,
			// 否则把手势留给上下滚动;翻页后 400ms 内的点击忽略,防止抬手误开游戏
			onSwipeStart(event) {
				const point = this.touchPoint(event)
				if (!point) return
				this._swipe = { x: point.x, y: point.y, dx: 0, dy: 0 }
			},
			onSwipeMove(event) {
				const swipe = this._swipe
				const point = this.touchPoint(event)
				if (!swipe || !point) return
				swipe.dx = point.x - swipe.x
				swipe.dy = point.y - swipe.y
			},
			onSwipeEnd(event) {
				const swipe = this._swipe
				this._swipe = null
				if (!swipe) return
				const point = this.touchPoint(event)
				const dx = point ? point.x - swipe.x : swipe.dx
				const dy = point ? point.y - swipe.y : swipe.dy
				// 44px:约一个游戏格的 1/4,太灵敏会点着点着就翻页
				if (Math.abs(dx) < 44) return
				if (Math.abs(dx) <= Math.abs(dy) * 1.2) return
				this._swipedAt = Date.now()
				this.changePage(dx < 0 ? 1 : -1)
			},
			onSwipeCancel() {
				this._swipe = null
			},
			touchPoint(event) {
				if (!event) return null
				const list = event.touches && event.touches.length
					? event.touches
					: (event.changedTouches || null)
				const touch = list && list.length ? list[0] : null
				// 触摸走 touch 列表，PC 上鼠标拖拽走事件本身的 clientX/clientY
				const x = touch
					? (touch.clientX != null ? touch.clientX : touch.pageX)
					: event.clientX
				const y = touch
					? (touch.clientY != null ? touch.clientY : touch.pageY)
					: event.clientY
				if (!Number.isFinite(x) || !Number.isFinite(y)) return null
				return { x, y }
			},
			isSwipeTap() {
				return Date.now() - (this._swipedAt || 0) < 400
			},
			normalizeBrand(item, index) {
				if (typeof item === 'string') {
					const title = item.trim()
					return title ? { key: `${title}-${index}`, title, imageUrl: '', brandId: null, gameCategoryList: [] } : null
				}
				if (!item || typeof item !== 'object') return null
				const title = String(item.brandName || item.name || item.title || '').trim()
				const imageUrl = normalizeBannerImageUrl(item.brandImg || item.image || item.img)
					|| normalizeBannerImageUrl(item.brandIcon || item.icon)
				const brandId = item.brandId != null ? item.brandId : (item.id != null ? item.id : null)
				const gameCategoryList = this.normalizeGameCategoryList(item.gameCategoryList || item.game_category_list)
				if (!title && !imageUrl) return null
				return { key: `${title || index}-${index}`, title, imageUrl, brandId, gameCategoryList }
			},
			normalizeGameCategoryList(raw) {
				if (!Array.isArray(raw)) return []
				const seen = {}
				const list = []
				raw.forEach((value, index) => {
					let id = null
					let title = ''
					let imageUrl = ''
					if (value != null && typeof value === 'object') {
						id = Number(value.categoryId != null ? value.categoryId : value.id)
						title = String(value.name || value.categoryName || value.title || '').trim()
						imageUrl = normalizeBannerImageUrl(value.icon || value.categoryImg || value.img || value.image)
					} else {
						id = Number(value)
					}
					if (!Number.isFinite(id) || id <= 0 || seen[id]) return
					seen[id] = true
					list.push({
						key: `cat-${id}-${index}`,
						id,
						title: title || String(id),
						imageUrl
					})
				})
				return list
			},
			extractList(data) {
				if (Array.isArray(data)) return data
				if (!data || typeof data !== 'object') return []
				if (Array.isArray(data.data)) return data.data
				if (Array.isArray(data.records)) return data.records
				if (Array.isArray(data.list)) return data.list
				if (data.page && Array.isArray(data.page.records)) return data.page.records
				return []
			},
			normalizeGame(item, index, brand) {
				if (!item || typeof item !== 'object') return null
				const title = this.pickField(item, ['name', 'gameName', 'game_name', 'title'])
				const image = this.pickField(item, ['image', 'img', 'gameImg', 'game_img', 'cover', 'icon', 'gameImage', 'imgUrl', 'imageUrl'])
				if (!title && !image) return null
				const gameCode = item.game_code || item.gameCode || ''
				const id = item.id != null ? item.id : index
				const key = `${brand}-${gameCode || id}-${index}`
				return {
					key,
					gameCode: String(gameCode || id),
					title,
					imageUrl: normalizeBannerImageUrl(image),
					// 版面用的稳定人气数(纯前端散列,同一游戏每次一致)
					players: this.seedPlayers(key + title),
					raw: item
				}
			},
			// 热门卡:与首页 normalizePopularGame 对齐 —— pg2 是推荐位数据,字段比 ng2 少;
			// 有 url 可直接进 iframe,有 game_code 才走 /user/gameUrl 换链
			normalizePopularGame(item, index) {
				if (!item || typeof item !== 'object') return null
				const title = this.pickField(item, ['title', 'name', 'gameName', 'produkName', 'matchesName'])
				const image = this.pickField(item, ['image', 'img', 'gameImg', 'game_img', 'cover', 'icon', 'gameImage', 'imgUrl', 'imageUrl'])
				const url = this.pickField(item, ['url', 'link', 'linkUrl', 'gameUrl', 'jumpUrl'])
				if (!title && !image) return null
				const id = item.id != null ? item.id : (item.gameId || item.gameCode || item.code || index)
				const key = `hot-${index}-${id}`
				const gameCode = item.game_code || item.gameCode || ''
				return {
					key,
					gameCode: String(gameCode || id),
					title,
					imageUrl: normalizeBannerImageUrl(image),
					url,
					players: this.seedPlayers(key + title),
					raw: item
				}
			},
			// FNV-1a 稳定散列 → 800~5200,只为版面
			seedPlayers(salt) {
				let hash = 2166136261
				const text = String(salt || '')
				for (let i = 0; i < text.length; i += 1) {
					hash ^= text.charCodeAt(i)
					hash = Math.imul(hash, 16777619)
				}
				return 800 + (Math.abs(hash) % 4401)
			},
			formatPlayers(count) {
				const n = Math.max(0, Math.round(Number(count) || 0))
				return n.toLocaleString('en-US')
			},
			pickField(item, keys) {
				for (let i = 0; i < keys.length; i += 1) {
					const value = item[keys[i]]
					if (value != null && String(value).trim()) return String(value).trim()
				}
				return ''
			},
			onCoverError(card) {
				if (!card || !card.key) return
				this.coverErrors = { ...this.coverErrors, [card.key]: true }
			},
			launchGame(card) {
				if (this.isSwipeTap()) return
				const raw = card && card.raw
				const directUrl = String((card && card.url) || '').trim()
				if (!raw) {
					if (directUrl) openLobbyGameFrame(directUrl)
					return
				}
				if (raw.isMaintain === true || raw.is_maintain === true) return
				const gameCode = raw.game_code || raw.gameCode || ''
				const gameCode2 = raw.game_code2 || raw.gameCode2 || ''
				if (!isLoggedIn(getAuthSession())) {
					openLoginPage({ mode: 'login' })
					return
				}
				// 热门(pg2)的推荐位只有直达链接,没有 game_code,直接进 iframe
				if (!gameCode) {
					if (directUrl) openLobbyGameFrame(directUrl)
					return
				}
				getGameLaunchUrl({
					id: raw.id,
					game_code: gameCode,
					game_code2: gameCode2,
					game_type: raw.game_type != null ? raw.game_type : raw.gameType,
					image: raw.image || '',
					name: raw.name || card.title || '',
					weigh: raw.weigh,
					isHot: raw.isHot,
					isMaintain: raw.isMaintain,
					lang: raw.lang || 'en',
					what: 'money'
				}).then((url) => {
					const link = typeof url === 'string'
						? url.trim()
						: String((url && (url.url || url.gameUrl || url.data)) || '').trim()
					if (link) openLobbyGameFrame(link)
				}).catch(() => {})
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
		background: transparent;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	.sg-page {
		/* 与首页 --lobby-noise-card 同一张噪点：胶囊的“磨砂”颗粒感来源 */
		--sg-noise: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E");
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		height: 100vh;
		height: var(--real-vh, 100lvh);
		min-height: 0;
		overflow: hidden;
		background: var(--th-bg);
		color: var(--th-tx-strong);
	}

	/* ① 头部 */
	.sg-header {
		display: flex;
		align-items: center;
		gap: 20rpx;
		flex: 0 0 auto;
		box-sizing: border-box;
		padding: calc(env(safe-area-inset-top) + 20rpx) 28rpx 16rpx;
	}

	.sg-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		border-radius: 50%;
		background: #17171A;
	}

	.sg-back:active {
		background: rgba(255, 255, 255, 0.06);
	}

	.sg-header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.sg-title {
		color: #F2F2F4;
		font-size: 34rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.sg-desc {
		color: rgba(232, 232, 235, 0.55);
		font-size: 23rpx;
		font-weight: 500;
		line-height: 1.3;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* ② 搜索 */
	.sg-search {
		display: flex;
		align-items: center;
		gap: 14rpx;
		flex: 0 0 auto;
		box-sizing: border-box;
		height: 84rpx;
		margin: 8rpx 28rpx 18rpx;
		padding: 0 24rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.07);
		border-radius: 24rpx;
		background: #131316;
	}

	.sg-search-input {
		flex: 1 1 auto;
		min-width: 0;
		height: 84rpx;
		color: #F2F2F4;
		font-size: 26rpx;
		font-weight: 500;
		background: transparent;
		border: 0;
		outline: none;
		box-shadow: none;
		-webkit-appearance: none;
		appearance: none;
	}

	.sg-search-ph {
		color: rgba(232, 232, 235, 0.4);
	}

	.sg-search-clear {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36rpx;
		height: 36rpx;
	}

	/* ③④ 胶囊行 */
	.sg-pills,
	.sg-cats {
		flex: 0 0 auto;
		box-sizing: border-box;
		width: 100%;
		max-width: 100%;
		min-width: 0;
		white-space: nowrap;
		cursor: grab;
	}

	.sg-pills {
		margin-bottom: 16rpx;
	}

	.sg-cats {
		margin-bottom: 10rpx;
	}

	.sg-pills :deep(.uni-scroll-view),
	.sg-cats :deep(.uni-scroll-view) {
		overflow-x: auto !important;
		overflow-y: hidden !important;
	}

	.sg-pills :deep(.uni-scroll-view-content),
	.sg-cats :deep(.uni-scroll-view-content) {
		width: max-content !important;
		min-width: 100%;
	}

	.sg-pill-row {
		display: inline-flex;
		align-items: center;
		width: max-content;
		min-width: 100%;
		gap: 14rpx;
		padding: 0 28rpx;
		box-sizing: border-box;
	}

	/* 胶囊 = 首页 .lobby-brand-badge 的磨砂材质：
	   噪点颗粒 + 左上亮/右下暗的径向渐变 + 1px 渐变描边 + 内高光 & 外投影。
	   ⚠️ 不加 backdrop-filter：面本身不透明，blur 无视觉效果，只会在 iOS 上多建合成层。 */
	.sg-pill {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		flex-shrink: 0;
		box-sizing: border-box;
		height: 72rpx;
		padding: 0 20rpx 0 16rpx;
		border: 0;
		border-radius: 16rpx;
		background-color: #131315;
		background-image:
			var(--sg-noise),
			radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%);
		background-repeat: repeat, no-repeat;
		background-size: 200px 200px, 100% 100%;
		box-shadow:
			inset 0 1px 1px rgba(255, 255, 255, 0.12),
			0 4px 10px rgba(0, 0, 0, 0.35);
		color: #E1C8A3;
		font-size: 25rpx;
		font-weight: 600;
		line-height: 1;
		transition: color 0.2s ease, box-shadow 0.2s ease;
	}

	/* 1px 渐变描边（135° 白 → 透明 → 黑），只保留边、不填面 */
	.sg-pill::after {
		content: '';
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		border-radius: inherit;
		padding: 1px;
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.03) 50%, rgba(0, 0, 0, 0.5) 100%);
		-webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
		-webkit-mask-composite: xor;
		mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
		mask-composite: exclude;
		pointer-events: none;
	}

	.sg-pill:active {
		box-shadow:
			inset 0 1px 1px rgba(255, 255, 255, 0.06),
			0 2px 6px rgba(0, 0, 0, 0.3);
	}

	/* 选中 = 首页 .is-active：面压得更暗（凹陷感），文字挑亮 */
	.sg-pill.is-active {
		background-image:
			var(--sg-noise),
			radial-gradient(130% 130% at 15% 10%, #121214 0%, #060607 100%);
		background-repeat: repeat, no-repeat;
		background-size: 200px 200px, 100% 100%;
		color: #F3D78A;
	}

	.sg-pill.is-active::after {
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.30) 0%, rgba(255, 255, 255, 0.06) 50%, rgba(0, 0, 0, 0.55) 100%);
	}

	.sg-pill-flame {
		display: inline-flex;
		align-items: center;
		font-size: 24rpx;
		line-height: 1;
	}

	/* 厂商图标：品牌图都是 2:1 横版 logo，容器按 2:1 给，等比缩放不压扁 */
	.sg-pill-logo {
		flex-shrink: 0;
		width: 72rpx;
		height: 36rpx;
		border-radius: 6rpx;
		overflow: hidden;
	}

	.sg-pill-logo :deep(.uni-image-img) {
		object-fit: contain;
	}

	.sg-pill-label {
		white-space: nowrap;
	}

	/* 分类胶囊：同一套磨砂面，只是更矮、更轻，不与厂商胶囊抢层级 */
	.sg-pill.is-cat {
		height: 56rpx;
		padding: 0 22rpx;
		color: rgba(225, 200, 163, 0.55);
		font-size: 23rpx;
		font-weight: 500;
	}

	.sg-pill.is-cat.is-active {
		color: #F3D78A;
	}

	/* 分类选中：在凹陷面上补一圈极淡的香槟内描边，深底上才分得出来 */
	.sg-pill.is-cat.is-active::after {
		background: linear-gradient(135deg, rgba(229, 207, 164, 0.42) 0%, rgba(229, 207, 164, 0.10) 50%, rgba(0, 0, 0, 0.5) 100%);
	}

	/* ⑤ 网格 */
	.sg-stage {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-height: 0;
		/* 鼠标拖拽翻页时不选中卡片文字 */
		user-select: none;
		-webkit-user-select: none;
	}

	.sg-scroll {
		flex: 1 1 auto;
		min-height: 0;
		box-sizing: border-box;
	}

	/* 翻页入场：方向跟随手势，340ms 后类名被清掉（见 markPageFx） */
	.sg-grid.is-page-next {
		animation: sgPageNext 0.34s cubic-bezier(0.22, 0.61, 0.36, 1) both;
	}

	.sg-grid.is-page-prev {
		animation: sgPagePrev 0.34s cubic-bezier(0.22, 0.61, 0.36, 1) both;
	}

	@keyframes sgPageNext {
		from {
			opacity: 0.35;
			transform: translate3d(7%, 0, 0);
		}

		to {
			opacity: 1;
			transform: translate3d(0, 0, 0);
		}
	}

	@keyframes sgPagePrev {
		from {
			opacity: 0.35;
			transform: translate3d(-7%, 0, 0);
		}

		to {
			opacity: 1;
			transform: translate3d(0, 0, 0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sg-grid.is-page-next,
		.sg-grid.is-page-prev {
			animation: none;
		}
	}

	.sg-scroll :deep(.uni-scroll-view-content) {
		min-height: 100%;
	}

	.sg-grid {
		display: grid;
		/* 与首页一致：一行 4 张（3 列时封面 111×149 也是放大显示，4 列更清晰）；
		   每页 12 张 = 4 列 × 3 行，翻页仍整齐。 */
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 20rpx;
		box-sizing: border-box;
		padding: 8rpx 28rpx 28rpx;
		align-content: start;
	}

	.sg-card {
		display: flex;
		flex-direction: column;
		min-width: 0;
		/* 封面高度随素材比例变化（方形/横图混排），卡片贴自身内容高度，不拉满整行，
		   否则矮卡的卡面会在底部留一条空底色 */
		align-self: start;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 24rpx;
		background: #17171A;
		overflow: hidden;
	}

	.sg-card:active {
		transform: scale(0.97);
	}

	.sg-thumb {
		position: relative;
		width: 100%;
		/* 不设固定比例：封面多宽多高就显示多大，格子高度由图片自身撑开，
		   300×200 显示 3:2、方形图显示方形，一律不裁、不留补边；
		   min-height 只兜住图片加载前的那一下，避免卡片先塌再弹 */
		overflow: hidden;
		min-height: 90rpx;
		background: #252528;
	}

	.sg-cover {
		display: block;
		width: 100%;
		height: auto;
		max-height: 240rpx;
	}

	/* 宽 100%、高 auto：高度随图片比例走，contain 只是兜底（盒子与图同比例时零裁切零补边）。
	   max-height 是安全阀：竖长素材最多 240rpx，不会把整行卡片顶得很高，超出时等比缩进、不裁不拉伸 */
	.sg-thumb :deep(.sg-cover),
	.sg-thumb :deep(.sg-cover .uni-image),
	.sg-thumb :deep(.sg-cover .uni-image-img) {
		position: static !important;
		display: block !important;
		width: 100% !important;
		height: auto !important;
		max-height: 240rpx !important;
		min-height: 0 !important;
		object-fit: contain !important;
		object-position: center center;
	}

	/* 游戏卡右上角不再放收藏星标（已按需求去掉），此处不保留任何星标覆盖样式。 */

	/* 兜底占位：只在封面缺失 / 加载失败时出现，用一个 3:2 的深色块占住位置，
	   保证这一行的卡片高度不被拉垮（这里用比例是给「没有图」的情况定个盒子，不是裁图） */
	.sg-cover-fallback {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		aspect-ratio: 3 / 2;
		padding: 0 10rpx;
		box-sizing: border-box;
		color: rgba(232, 232, 235, 0.72);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
		background: linear-gradient(135deg, #2a2a2f 0%, #1b1b1f 100%);
	}

	.sg-info {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		/* 4 列后卡片只有 ~82px（390 屏），内边距收到 10/8rpx 才能给文字留出宽度 */
		padding: 10rpx 8rpx 12rpx;
		min-width: 0;
	}

	.sg-name {
		color: #F2F2F4;
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.25;
		/* 名称只占一行，超出用省略号：两行会让同排卡片高低不齐，长名也会把玩家数挤下去 */
		display: block;
		width: 100%;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		word-break: normal;
		text-overflow: ellipsis;
	}

	.sg-players {
		display: flex;
		align-items: center;
		gap: 5rpx;
		min-width: 0;
	}

	.sg-dot {
		flex-shrink: 0;
		width: 8rpx;
		height: 8rpx;
		border-radius: 50%;
		background: #34C759;
	}

	.sg-players-text {
		color: rgba(232, 232, 235, 0.45);
		font-size: 18rpx;
		font-weight: 500;
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* 空/加载态 */
	.sg-state {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-height: 40vh;
		padding: 40rpx 28rpx;
		color: rgba(232, 232, 235, 0.45);
		font-size: 25rpx;
		font-weight: 500;
		text-align: center;
	}

	/* ⑥ 翻页 */
	.sg-pager {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 34rpx;
		flex: 0 0 auto;
		box-sizing: border-box;
		padding: 16rpx 28rpx calc(18rpx + env(safe-area-inset-bottom));
	}

	.sg-page-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 60rpx;
		height: 60rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		border-radius: 50%;
		background: #17171A;
		color: #E5CFA4;
	}

	.sg-page-btn.is-disabled {
		opacity: 0.35;
	}

	.sg-page-arrow {
		width: 14rpx;
		height: 14rpx;
		box-sizing: border-box;
		border-top: 3rpx solid currentColor;
		border-right: 3rpx solid currentColor;
	}

	.sg-page-arrow.is-prev {
		transform: translateX(3rpx) rotate(-135deg);
	}

	.sg-page-arrow.is-next {
		transform: translateX(-3rpx) rotate(45deg);
	}

	.sg-page-status {
		min-width: 96rpx;
		color: #E8E8EB;
		font-size: 24rpx;
		font-weight: 600;
		letter-spacing: 1rpx;
		text-align: center;
	}
</style>
