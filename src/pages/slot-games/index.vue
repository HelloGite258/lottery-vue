<!--
	全部游戏(Todos los juegos)—— 版面参考 games.html:
	  顶部返回 + 标题/副标题 · 扁平搜索框 · 厂商胶囊标签(横向可滑) ·
	  分类胶囊(该厂商有分类时才出现) · 3 列方块卡网格(封面 + 星标 + 名称 + 在线人数) · 底部 1 / N 翻页。

	数据:GET /image/blist2 取厂商 → GET /image/ng2?brandId= 取该厂商的游戏（brandId 必须是整数）;
	「热门」页签 = 所有厂商游戏合并去重(按热度人数降序),首次点开才拉,之后走缓存。
	游戏封面比例 1:1;在线人数是纯前端稳定散列(按游戏 key),只为版面服务,不代表真实在线。
-->
<template>
	<view class="sg-page">
		<!-- ① 头部:返回 + 标题/副标题 -->
		<view class="sg-header">
			<view class="sg-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#9BA7BA"></uni-icons>
			</view>
			<view class="sg-header-copy">
				<text class="sg-title">{{ $t('home.lobby.allGames') }}</text>
				<text class="sg-desc">{{ $t('home.lobby.allGamesDesc') }}</text>
			</view>
			<!-- 历史 / 收藏：各自是独立界面（/game-library），这里只做入口 -->
			<view class="sg-actions">
				<view class="sg-action" @tap="goGameLibrary('history')">
					<svg class="sg-action-icon" viewBox="0 0 24 24" aria-hidden="true">
						<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 7.2v5.1l3.2 1.9M3.7 8.6A9 9 0 1 1 3 13.4M3 4.2v4.6h4.6"/>
					</svg>
					<text v-if="historyCount" class="sg-action-badge">{{ historyCount > 99 ? '99+' : historyCount }}</text>
				</view>
				<view class="sg-action" @tap="goGameLibrary('favorite')">
					<svg class="sg-action-icon" viewBox="0 0 24 24" aria-hidden="true">
						<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M12 3.2l2.35 4.76 5.25.76-3.8 3.7.9 5.22L12 15.2l-4.7 2.44.9-5.22-3.8-3.7 5.25-.76L12 3.2z"/>
					</svg>
					<text v-if="favCount" class="sg-action-badge">{{ favCount > 99 ? '99+' : favCount }}</text>
				</view>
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
					<!-- 卡片只保留封面图：名称与「在玩人数」已按需求去掉 -->
					<view v-for="card in visibleGames" :key="card.key" class="sg-card" @tap="launchGame(card)">
						<view class="sg-thumb">
							<!-- 素材统一 256×350，格子固定同比例：图未到也占满整格，中间转圈等图 -->
							<view v-if="isCoverLoading(card)" class="sg-spinner" aria-hidden="true"></view>
							<image
								v-if="card.imageUrl && !coverErrors[card.key]"
								class="sg-cover"
								:src="card.imageUrl"
								mode="aspectFill"
								@load="onCoverLoad(card)"
								@error="onCoverError(card)"
							></image>
							<text v-else class="sg-cover-fallback">{{ card.title }}</text>
							<!-- 收藏星标：点它只切收藏，不冒泡进游戏 -->
							<game-fav-btn :game="card" />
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
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import GameFavBtn from '@/components/game-fav-btn/game-fav-btn.vue'
	import { getPlayedGames, HISTORY_CHANGED_EVENT } from '@/utils/game-history.js'
	import { getFavoriteGames, FAVORITE_CHANGED_EVENT } from '@/utils/game-favorites.js'

	// 每页固定 20 个（4 列 × 5 行）
	const PAGE_SIZE = 20

	export default {
		components: { GameFavBtn },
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
				pageFx: '',
				scrollTop: 0,
				loading: false,
				requestSerial: 0,
				brandRequestSerial: 0,
				initialBrand: '',
				initialCategoryId: null,
				// 首页「热门游戏」的 Ver todos 带 ?hot=1 进来：首屏直接落在热门，不要先闪一下第一个厂商
				initialHot: false,
				// 封面 CDN 缺图（当前 tada/31102~31104 返回 403）时记下来，改用文字兜底，
				// 否则 0 高度的图会把卡片撑成一条、同排高度全乱
				coverErrors: {},
				// 封面已加载的（按 card.key 记）→ 收掉转圈
				coverLoaded: {},
				// 头部历史 / 收藏入口的角标条数（数据在 /game-library，本页只显示数量）
				historyCount: 0,
				favCount: 0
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
				return Math.max(1, Math.ceil(this.filteredGames.length / PAGE_SIZE))
			},
			visibleGames() {
				const page = Math.min(this.page, this.pageCount)
				const start = (page - 1) * PAGE_SIZE
				return this.filteredGames.slice(start, start + PAGE_SIZE)
			}
		},
		watch: {
			searchKeyword() {
				this.page = 1
				this.resetScroll()
			}
		},
		created() {
			// Vue Router + KeepAlive/Transition 时 onLoad 可能晚于首屏；created 先吃路由 query 并拉品牌
			this.applyRouteQuery((this.$route && this.$route.query) || {})
			// 热门不依赖厂商列表（/image/blist2 挂了也要能进），先起热门请求
			if (this.initialHot) this.selectHot()
			this.loadBrands()
			// 历史 / 收藏全部读本地缓存；在别处玩了游戏、或面板里切了收藏，本页要跟着变
			this.refreshLocalGames()
			this._onLocalGameChanged = () => this.refreshLocalGames()
			try {
				uni.$on(HISTORY_CHANGED_EVENT, this._onLocalGameChanged)
				uni.$on(FAVORITE_CHANGED_EVENT, this._onLocalGameChanged)
			} catch (error) {}
		},
		onLoad(query) {
			this.applyRouteQuery(query)
			if (this.initialHot && !this.hotMode && !this.hotLoading) this.selectHot()
			this.loadBrands()
		},
		mounted() {
			this._unbindPillsHScroll = attachPcHScroll(this, '.sg-pills')
			this._unbindCatsHScroll = attachPcHScroll(this, '.sg-cats')
		},
		beforeDestroy() {
			this.unbindHScroll()
		},
		beforeUnmount() {
			this.unbindHScroll()
			try {
				uni.$off(HISTORY_CHANGED_EVENT, this._onLocalGameChanged)
				uni.$off(FAVORITE_CHANGED_EVENT, this._onLocalGameChanged)
			} catch (error) {}
		},
		methods: {
			unbindHScroll() {
				if (this._unbindPillsHScroll) this._unbindPillsHScroll()
				if (this._unbindCatsHScroll) this._unbindCatsHScroll()
				this._unbindPillsHScroll = null
				this._unbindCatsHScroll = null
			},
			/* ── 历史 / 收藏：数据在 /game-library，本页只维护头部角标 ── */
			refreshLocalGames() {
				this.historyCount = getPlayedGames().length
				this.favCount = getFavoriteGames().length
			},
			goGameLibrary(tab) {
				navigateToWithProgress({
					url: `/game-library?tab=${tab === 'favorite' ? 'favorite' : 'history'}`
				})
			},
			applyRouteQuery(query) {
				this.initialBrand = decodeURIComponent(String((query && query.brand) || ''))
				const rawCategory = query && (query.categoryId != null ? query.categoryId : query.category)
				const parsedCategory = Number(rawCategory)
				this.initialCategoryId = Number.isFinite(parsedCategory) && parsedCategory > 0 ? parsedCategory : null
				// hot=1 / hot=true 都认；首页热门区「Ver todos」走这条
				const rawHot = query && query.hot
				this.initialHot = rawHot === true || rawHot === '1' || rawHot === 'true'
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
						// ?hot=1：热门优先，别再默认选中第一个厂商
						if (this.hotMode || this.initialHot) {
							this.loading = false
							this.selectHot()
							return
						}
						const titles = brands.map((item) => item.title)
						const preferred = titles.indexOf(this.initialBrand) !== -1 ? this.initialBrand : (titles[0] || '')
						if (preferred) this.selectBrand(preferred, true)
						else this.loading = false
					})
					.catch(() => {
						if (serial !== this.brandRequestSerial) return
						this.brands = []
						// 热门模式下别把已拿到的热门游戏清掉（厂商列表挂了不影响热门）
						if (!this.hotMode) this.games = []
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
				// ng2 只认整数 brandId
				const brandId = Number(brandCard && brandCard.brandId)
				this.hotMode = false
				this.activeBrand = brand
				this.page = 1
				this.resetScroll()
				if (!Number.isInteger(brandId)) {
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
				// ng2 只认整数 brandId：拿不到 id 就不发请求，避免必然 500
				const brandId = Number(brandCard && brandCard.brandId)
				if (!Number.isInteger(brandId)) return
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
					raw: item
				}
			},
			// 热门卡:与首页 normalizePopularGame 对齐 —— pg2 是推荐位数据,字段比 ng 少;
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
					raw: item
				}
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
			// 图到了：收掉格子里的转圈
			onCoverLoad(card) {
				if (!card || !card.key || this.coverLoaded[card.key]) return
				this.coverLoaded = { ...this.coverLoaded, [card.key]: true }
			},
			// 有图、还没加载完、也没破图 → 显示转圈
			isCoverLoading(card) {
				if (!card || !card.key || !card.imageUrl) return false
				return !this.coverLoaded[card.key] && !this.coverErrors[card.key]
			},
			launchGame(card) {
				if (this.isSwipeTap()) return
				const raw = card && card.raw
				const directUrl = String((card && card.url) || '').trim()
				if (!raw) {
					if (directUrl) openLobbyGameFrame(directUrl, card)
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
					if (directUrl) openLobbyGameFrame(directUrl, card)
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
					if (link) openLobbyGameFrame(link, card)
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
		background: #191818;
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
		background: #151414;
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
		/* 与首页品牌条同一个毛病：横滑视口是 overflow-y: hidden，高度由这一行撑出，
		   正好等于胶囊高 72rpx → 裁剪线压在胶囊底边，描边、内高光和投影全被切掉，
		   看着就是「胶囊下边没了」。行内补 4rpx 下留白，让内容比胶囊高 2px。 */
		padding: 4rpx 28rpx 4rpx;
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
		background-color: #0F1C32;
		background-image:
			var(--sg-noise),
			radial-gradient(130% 130% at 15% 10%, #182C4D 0%, #0F1C32 100%);
		background-repeat: repeat, no-repeat;
		background-size: 200px 200px, 100% 100%;
		/* 外投影 0 4px 10px 在这个深底上本来就看不出，反而在下沿露出 2px 后被横滑视口
		   齐齐切一刀，变成一条突兀的暗带 —— 去掉，只留 inset 内高光与 1px 渐变描边 */
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12);
		color: #97A4B8;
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
			radial-gradient(130% 130% at 15% 10%, #121214 0%, #070606 100%);
		background-repeat: repeat, no-repeat;
		background-size: 200px 200px, 100% 100%;
		color: #8D9FBB;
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
		color: rgba(151, 164, 184, 0.55);
		font-size: 23rpx;
		font-weight: 500;
	}

	.sg-pill.is-cat.is-active {
		color: #8D9FBB;
	}

	/* 分类选中：在凹陷面上补一圈极淡的香槟内描边，深底上才分得出来 */
	.sg-pill.is-cat.is-active::after {
		background: linear-gradient(135deg, rgba(155, 167, 186, 0.42) 0%, rgba(155, 167, 186, 0.10) 50%, rgba(0, 0, 0, 0.5) 100%);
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

	/* 内容层撑满滚动区 */
	.sg-scroll :deep(.uni-scroll-view-content) {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		min-height: 100%;
	}

	.sg-grid {
		display: grid;
		/* 一行 4 张：封面 256×350 竖版，390 屏下单张约 85.5×117 */
		grid-template-columns: repeat(4, minmax(0, 1fr));
		/* 行距与首页 .lobby-grid 完全一致（12rpx）。
		   不能再用 align-content: space-between 把富余高度摊进行距——那样卡片只有 55px 高、
		   行距却被拉到 76px，上下都是大空隙；这里按内容自然堆叠，行距就是这 12rpx */
		gap: 12rpx;
		box-sizing: border-box;
		padding: 8rpx 28rpx 28rpx;
		flex: 0 0 auto;
		align-content: start;
	}

	.sg-card {
		display: flex;
		flex-direction: column;
		min-width: 0;
		/* 封面高度随素材比例变化（方形/横图混排），卡片贴自身内容高度，不拉满整行，
		   否则矮卡的卡面会在底部留一条空底色 */
		align-self: start;
		/* 卡片里只剩封面图：不再描边、不再垫底色，圆角直接由图片自己带，
		   避免图片外圈再出现一圈「容器边」 */
		border: 0;
		border-radius: 24rpx;
		background: transparent;
		overflow: hidden;
	}

	.sg-card:active {
		transform: scale(0.97);
	}

	/* 格子锁定素材原比例 256:350，图未到也占满整格，所以不需要骨架、
	   也不会出现"翻页先塌再弹"；图没到之前在正中转圈 */
	.sg-thumb {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		/* 与素材 256×350 完全同比例：cover 即原样满格，零裁切零变形 */
		aspect-ratio: 256 / 350;
		overflow: hidden;
		background: #1F1D1D;
	}

	/* 图未加载完时的转圈：图片绝对定位铺满后会盖在上面 */
	.sg-spinner {
		box-sizing: border-box;
		width: 40rpx;
		height: 40rpx;
		border: 3rpx solid rgba(217, 42, 48, 0.24);
		border-top-color: #D92A30;
		border-radius: 50%;
		animation: sgCoverSpin 0.75s linear infinite;
		pointer-events: none;
	}

	@keyframes sgCoverSpin {
		to {
			transform: rotate(360deg);
		}
	}

	.sg-cover {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* cover 铺满整格：比例不一致时裁掉溢出的边（不是把图压扁/拉长），
	   所以图片本身绝不会变形，只是取景会多一点裁切 */
	.sg-thumb :deep(.sg-cover),
	.sg-thumb :deep(.sg-cover .uni-image),
	.sg-thumb :deep(.sg-cover .uni-image-img) {
		position: absolute !important;
		inset: 0 !important;
		display: block !important;
		width: 100% !important;
		height: 100% !important;
		max-height: none !important;
		min-height: 0 !important;
		object-fit: cover !important;
		object-position: center center;
	}

	/* 游戏卡右上角不再放收藏星标（已按需求去掉），此处不保留任何星标覆盖样式。 */

	/* 兜底占位：只在封面缺失 / 加载失败时出现，铺满整格（4:5），
	   和正常卡片同高，不会把这一行拉垮 */
	.sg-cover-fallback {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		padding: 0 10rpx;
		box-sizing: border-box;
		color: rgba(232, 232, 235, 0.72);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
		background: linear-gradient(135deg, #2a2a2f 0%, #1E1C1C 100%);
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
		background: #191818;
		color: #9BA7BA;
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

	/* ⑧ 头部右侧：历史 / 收藏入口 */
	.sg-actions {
		display: flex;
		flex-shrink: 0;
		gap: 12rpx;
	}

	.sg-action {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 68rpx;
		height: 68rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.08);
		border-radius: 50%;
		background: #191818;
		color: rgba(232, 232, 235, 0.72);
		transition: color 160ms ease, background-color 160ms ease, border-color 160ms ease;
	}

	.sg-action:active {
		transform: scale(0.94);
	}

	.sg-action-icon {
		display: block;
		width: 34rpx;
		height: 34rpx;
	}

	.sg-action-badge {
		position: absolute;
		top: -6rpx;
		right: -6rpx;
		box-sizing: border-box;
		min-width: 30rpx;
		height: 30rpx;
		padding: 0 6rpx;
		border-radius: 15rpx;
		background: #F25A5F;
		color: #FFFFFF;
		font-size: 18rpx;
		font-weight: 700;
		line-height: 30rpx;
		text-align: center;
	}
</style>
