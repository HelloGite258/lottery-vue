<template>
	<view class="slot-games-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="#ffffff"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('home.lobby.allGames') }}</text>
				<text class="header-desc">{{ $t('home.lobby.allGamesDesc') }}</text>
			</view>
		</view>

		<view class="search-box">
			<uni-icons type="search" size="16" color="rgba(212, 175, 55, 0.7)"></uni-icons>
			<input
				class="search-input"
				type="text"
				confirm-type="search"
				:value="searchKeyword"
				:placeholder="$t('home.lobby.search')"
				placeholder-class="search-ph"
				@input="onSearchInput"
			/>
			<view v-if="searchKeyword" class="search-clear" @tap="clearSearch">
				<uni-icons type="clear" size="16" color="rgba(255, 255, 255, 0.55)"></uni-icons>
			</view>
		</view>

		<scroll-view scroll-x class="brand-bar" :show-scrollbar="false">
			<view class="brand-row">
				<view
					v-for="brand in brands"
					:key="brand.key"
					:class="['brand-chip', { active: brand.title === activeBrand }]"
					@tap="selectBrand(brand.title)"
				>
					<view class="brand-badge">
						<image v-if="brand.imageUrl" class="brand-logo" :src="brand.imageUrl" mode="aspectFit"></image>
						<text v-else class="brand-fallback">{{ brand.title }}</text>
					</view>
					<text class="brand-name">{{ brand.title }}</text>
				</view>
			</view>
		</scroll-view>

		<view class="main-body">
			<scroll-view v-if="categories.length" scroll-y class="category-side" :show-scrollbar="false">
				<view class="category-col">
					<view
						v-for="cat in categories"
						:key="cat.key"
						:class="['category-item', { active: cat.id === categoryId }]"
						@tap="selectCategory(cat.id)"
					>
						<view class="category-icon-wrap">
							<image
								v-if="cat.imageUrl"
								class="category-icon"
								:src="cat.imageUrl"
								mode="aspectFit"
							></image>
						</view>
						<text class="category-name">{{ cat.title }}</text>
					</view>
				</view>
			</scroll-view>

			<scroll-view scroll-y class="content-scroll" :scroll-top="scrollTop">
				<view v-if="loading && !games.length" class="state-text">
					<text>{{ $t('common.loading') }}</text>
				</view>
				<view v-else-if="!filteredGames.length" class="empty-wrap">
					<view class="empty-icon"></view>
					<text class="empty-title">{{ $t('home.lobby.empty') }}</text>
				</view>
				<view v-else class="game-grid">
					<view
						v-for="card in visibleGames"
						:key="card.key"
						class="game-tile"
						@tap="launchGame(card)"
					>
						<view class="game-thumb is-cover">
							<image
								v-if="card.imageUrl"
								class="game-cover"
								:src="card.imageUrl"
								mode="aspectFill"
							></image>
							<text v-else class="game-fallback">{{ card.title }}</text>
							<game-fav-btn :game-key="gameFavKey(card)" @tap.stop></game-fav-btn>
						</view>
						<text class="game-name">{{ card.title }}</text>
					</view>
				</view>
			</scroll-view>
		</view>

		<view v-if="pageCount > 1" class="pager">
			<view class="pager-inner">
				<view :class="['pager-btn', { disabled: page <= 1 }]" @tap="changePage(-1)">
					<view class="pager-arrow is-prev"></view>
				</view>
				<text class="pager-status">{{ page }} / {{ pageCount }}</text>
				<view :class="['pager-btn', { disabled: page >= pageCount }]" @tap="changePage(1)">
					<view class="pager-arrow is-next"></view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { openLoginPage } from '@/utils/auth-navigation.js'
	import { getBrandGameList, getGameBrandList, getGameLaunchUrl } from '@/api/promotions.js'
	import { normalizeBannerImageUrl } from '@/utils/pc-home-banners.js'
	import GameFavBtn from '@/components/game-fav-btn/game-fav-btn.vue'
	import { attachPcHScroll } from '@/utils/pc-hscroll.js'
	import { openLobbyGameFrame } from '@/utils/lobby-game-launch.js'

	const PAGE_SIZE = 24

	export default {
		components: { GameFavBtn },
		data() {
			return {
				brands: [],
				activeBrand: '',
				categoryId: null,
				games: [],
				searchKeyword: '',
				page: 1,
				scrollTop: 0,
				loading: false,
				requestSerial: 0,
				brandRequestSerial: 0,
				initialBrand: '',
				initialCategoryId: null
			}
		},
		computed: {
			// 左侧分类：当前品牌 blist.gameCategoryList（含 name / icon）
			categories() {
				const brand = (this.brands || []).find((item) => item.title === this.activeBrand)
				return (brand && brand.gameCategoryList) || []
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
				this.scrollTop = this.scrollTop === 0 ? 1 : 0
			}
		},
		created() {
			// Vue Router + KeepAlive/Transition 时 onLoad 可能晚于首屏；created 先吃路由 query 并拉品牌
			this.applyRouteQuery((this.$route && this.$route.query) || {})
			this.loadBrands()
		},
		onLoad(query) {
			this.applyRouteQuery(query)
			// created 已拉过则复用；强制按新 query 再刷（同页换 brand 参数）
			this.loadBrands()
		},
		mounted() {
			this._unbindBrandHScroll = attachPcHScroll(this, '.brand-bar')
		},
		beforeDestroy() {
			if (this._unbindBrandHScroll) this._unbindBrandHScroll()
			this._unbindBrandHScroll = null
		},
		beforeUnmount() {
			if (this._unbindBrandHScroll) this._unbindBrandHScroll()
			this._unbindBrandHScroll = null
		},
		methods: {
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
			resolveBrandCategoryId(brandCard) {
				const list = (brandCard && brandCard.gameCategoryList) || []
				if (!list.length) return null
				const ids = list.map((item) => item.id)
				if (this.initialCategoryId != null && ids.indexOf(this.initialCategoryId) !== -1) {
					return this.initialCategoryId
				}
				if (this.categoryId != null && ids.indexOf(this.categoryId) !== -1) {
					return this.categoryId
				}
				return list[0].id
			},
			selectCategory(id) {
				const nextId = Number(id)
				if (!Number.isFinite(nextId) || nextId <= 0 || nextId === this.categoryId) return
				// 品牌栏固定不动，切分类只刷新当前品牌下的游戏
				this.categoryId = nextId
				this.page = 1
				this.scrollTop = 0
				this.games = []
				if (this.activeBrand) this.selectBrand(this.activeBrand, true)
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
			selectBrand(brand, force = false) {
				if (!brand || (!force && brand === this.activeBrand && this.games.length)) return
				const brandCard = (this.brands || []).find((item) => item.title === brand)
				const brandId = brandCard && brandCard.brandId
				if (brandId == null) {
					this.activeBrand = brand
					this.categoryId = null
					this.games = []
					this.loading = false
					return
				}
				this.activeBrand = brand
				this.categoryId = this.resolveBrandCategoryId(brandCard)
				this.page = 1
				this.scrollTop = 0
				this.games = []
				const serial = this.requestSerial + 1
				this.requestSerial = serial
				this.loading = true
				getBrandGameList(brandId, this.categoryId)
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
				this.scrollTop = this.scrollTop === 0 ? 1 : 0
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
				return {
					key: `${brand}-${gameCode || id}-${index}`,
					title,
					imageUrl: normalizeBannerImageUrl(image),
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
			gameFavKey(card) {
				const raw = card && card.raw
				if (raw) {
					const code = raw.game_code || raw.gameCode
					if (code) return String(code)
					if (raw.id != null) return String(raw.id)
				}
				return String((card && card.key) || '')
			},
			launchGame(card) {
				const raw = card && card.raw
				if (!raw) return
				if (raw.isMaintain === true || raw.is_maintain === true) return
				const gameCode = raw.game_code || raw.gameCode || ''
				const gameCode2 = raw.game_code2 || raw.gameCode2 || ''
				if (!gameCode) return
				if (!isLoggedIn(getAuthSession())) {
					openLoginPage({ mode: 'login' })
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
		background: transparent;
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

	.slot-games-page {
		display: flex;
		flex-direction: column;
		height: 100vh;
		height: var(--real-vh, 100lvh);
		min-height: 0;
		overflow: hidden;
		background: transparent;
		color: #ffffff;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: transparent;
		pointer-events: none;
	}

	.page-header {
		position: relative;
		z-index: 2;
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		width: 100%;
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
		background: transparent;
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.35);
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.5);
	}

	.header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.header-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.header-desc {
		color: rgba(255, 255, 255, 0.78);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.35;
		white-space: normal;
	}

	.search-box {
		position: relative;
		z-index: 2;
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin: 8rpx 28rpx 4rpx;
		padding: 0 22rpx;
		height: 72rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.35);
		border-radius: 999rpx;
		background: rgba(0, 0, 0, 0.55);
		box-sizing: border-box;
	}

	.search-input {
		flex: 1 1 auto;
		min-width: 0;
		height: 72rpx;
		color: #ebf3fb;
		font-size: 26rpx;
		font-weight: 600;
		background: transparent;
		border: 0;
		outline: none;
		box-shadow: none;
		-webkit-appearance: none;
		appearance: none;
	}

	.search-input::placeholder {
		color: rgba(235, 243, 251, 0.55);
	}

	.search-ph {
		color: rgba(235, 243, 251, 0.6);
	}

	.search-clear {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 40rpx;
		height: 40rpx;
	}

	.brand-bar {
		position: relative;
		z-index: 1;
		flex: 0 0 auto;
		box-sizing: border-box;
		width: 100%;
		max-width: 100%;
		min-width: 0;
		height: 210rpx;
		background: transparent;
		white-space: nowrap;
		cursor: grab;
	}

	.brand-bar :deep(.uni-scroll-view) {
		overflow-x: auto !important;
		overflow-y: hidden !important;
	}

	.brand-bar :deep(.uni-scroll-view-content) {
		width: max-content !important;
		min-width: 100%;
	}

	.brand-row {
		display: inline-flex;
		flex-wrap: nowrap;
		align-items: flex-start;
		width: max-content;
		min-width: 100%;
		gap: 22rpx;
		padding: 12rpx 28rpx 8rpx;
	}

	.brand-chip {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		width: 128rpx;
		flex-shrink: 0;
		background: transparent;
		color: #ffffff;
	}

	.brand-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 128rpx;
		height: 128rpx;
		border: 0;
		border-radius: 0;
		background: url('/static/beijn/pingpai.webp') center / 100% 100% no-repeat;
		box-sizing: border-box;
		overflow: visible;
	}

	.brand-chip.active .brand-badge {
		filter: drop-shadow(0 0 10rpx rgba(246, 217, 138, 0.9));
	}

	.brand-logo {
		width: 62%;
		height: 62%;
	}

	.brand-fallback,
	.brand-name {
		color: #D4AF37;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.25;
		text-align: center;
	}

	.brand-fallback {
		padding: 0 12rpx;
		color: #ffffff;
		font-weight: 800;
	}

	.brand-name {
		width: 128rpx;
		margin-top: 10rpx;
		white-space: normal;
	}

	.brand-chip.active .brand-name {
		color: #f6d98a;
	}

	.main-body {
		position: relative;
		z-index: 1;
		display: flex;
		flex: 1 1 auto;
		min-height: 0;
		overflow: hidden;
	}

	.category-side {
		flex: 0 0 128rpx;
		width: 128rpx;
		height: 100%;
		box-sizing: border-box;
		background: transparent;
		border-right: 1rpx solid rgba(212, 175, 55, 0.18);
	}

	.category-col {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
		padding: 12rpx 8rpx 24rpx;
	}

	.category-item {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-height: 0;
		padding: 4rpx 4rpx 10rpx;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-sizing: border-box;
		opacity: 0.72;
	}

	.category-item.active {
		opacity: 1;
	}

	.category-item.active::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 0;
		width: 36rpx;
		height: 4rpx;
		border-radius: 999rpx;
		background: linear-gradient(90deg, rgba(212, 175, 55, 0.2), #f6d98a, rgba(212, 175, 55, 0.2));
		box-shadow: 0 0 10rpx rgba(246, 217, 138, 0.55);
		transform: translateX(-50%);
	}

	.category-icon-wrap {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 76rpx;
		height: 76rpx;
		overflow: hidden;
	}

	.category-item.active .category-icon-wrap {
		filter: drop-shadow(0 0 10rpx rgba(246, 217, 138, 0.75));
	}

	.category-icon {
		width: 76rpx;
		height: 76rpx;
		display: block;
	}

	/* 防止 uni-image 内部把图标拉扁 */
	.category-icon-wrap ::v-deep .uni-image,
	.category-icon-wrap ::v-deep img {
		width: 100% !important;
		height: 100% !important;
		object-fit: contain !important;
	}

	.category-name {
		width: 100%;
		color: rgba(212, 175, 55, 0.7);
		font-size: 20rpx;
		font-weight: 700;
		line-height: 1.15;
		text-align: center;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.category-item.active .category-name {
		color: #f6d98a;
	}

	.content-scroll {
		position: relative;
		flex: 1 1 auto;
		box-sizing: border-box;
		width: 0;
		min-width: 0;
		height: 100%;
		padding-top: 8rpx;
	}

	.game-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		padding: 8rpx 16rpx 24rpx;
	}

	.game-tile {
		width: calc((100% - 36rpx) / 4);
		min-width: 0;
		box-sizing: border-box;
	}

	.game-thumb {
		position: relative;
		display: block;
		box-sizing: border-box;
		width: 100%;
		/* 有左侧分类时列宽变窄，写死 156rpx 会变成竖长条；跟宽走保证正方形 */
		height: auto;
		aspect-ratio: 1 / 1;
		overflow: hidden;
		border-style: solid;
		border-width: 22rpx;
		border-color: transparent;
		border-radius: 0;
		border-image: url('/static/beijn/youxi.webp') 20 / 22rpx / 0 stretch;
		background: #0a0a0a;
		box-shadow: none;
	}

	.game-thumb.is-cover {
		background: transparent;
	}

	.game-thumb.is-cover::before {
		content: '';
		display: block;
		width: 100%;
		padding-top: 100%;
	}

	.game-cover {
		position: absolute;
		z-index: 0;
		left: 0;
		top: 0;
		right: 0;
		bottom: 0;
		width: auto;
		height: auto;
		border-radius: 0;
		overflow: hidden;
	}

	/* 收藏按钮位置由 game-fav-btn.vue 统一管理；.game-thumb 带 overflow:hidden，
	   负偏移会把星星裁到边框外，这里不再覆盖。 */

	.game-thumb ::v-deep .game-cover,
	.game-thumb ::v-deep .game-cover img,
	.game-thumb ::v-deep .game-cover .uni-image-img {
		position: absolute;
		inset: 0;
		width: 100% !important;
		height: 100% !important;
		object-fit: cover !important;
		object-position: center center;
		border-radius: 0;
	}

	.game-fallback,
	.game-name {
		display: block;
		color: #D4AF37;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.25;
		text-align: center;
	}

	.game-fallback {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0 8rpx;
		box-sizing: border-box;
	}

	.game-name {
		width: 100%;
		min-width: 0;
		margin-top: 10rpx;
		box-sizing: border-box;
		padding: 0 4rpx;
		white-space: normal;
		overflow-wrap: anywhere;
		word-break: break-word;
	}

	.state-text {
		padding: 28rpx;
		color: rgba(255, 255, 255, 0.82);
		font-size: 26rpx;
		font-weight: 700;
		text-align: center;
	}

	.content-scroll ::v-deep .uni-scroll-view-content {
		min-height: 100%;
	}

	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-height: 100%;
		padding: 48rpx 24rpx;
		text-align: center;
	}

	.empty-icon {
		width: 176rpx;
		height: 176rpx;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Cdefs%3E%3CradialGradient id='g' cx='50%25' cy='42%25' r='62%25'%3E%3Cstop offset='0%25' stop-color='%233a2f14'/%3E%3Cstop offset='100%25' stop-color='%23141208'/%3E%3C/radialGradient%3E%3C/defs%3E%3Ccircle cx='60' cy='60' r='54' fill='url(%23g)' stroke='%23d4af37' stroke-opacity='.55' stroke-width='1.5'/%3E%3Ccircle cx='60' cy='60' r='46' fill='none' stroke='%23d4af37' stroke-opacity='.28' stroke-width='1' stroke-dasharray='3 6' stroke-linecap='round'/%3E%3Ccircle cx='53' cy='50' r='17' fill='none' stroke='%23f6d98a' stroke-width='4'/%3E%3Cline x1='66' y1='64' x2='82' y2='80' stroke='%23f6d98a' stroke-width='6' stroke-linecap='round'/%3E%3Cpath d='M53 42 L59 50 L53 58 L47 50 Z' fill='%23d4af37'/%3E%3Cpath d='M24 30 L26 36 L32 38 L26 40 L24 46 L22 40 L16 38 L22 36 Z' fill='%23f6d98a' opacity='.9'/%3E%3Cpath d='M92 26 L93.5 30 L97.5 31.5 L93.5 33 L92 37 L90.5 33 L86.5 31.5 L90.5 30 Z' fill='%23d4af37' opacity='.8'/%3E%3Ccircle cx='88' cy='92' r='2.5' fill='%23f6d98a' opacity='.6'/%3E%3Ccircle cx='30' cy='88' r='2' fill='%23d4af37' opacity='.7'/%3E%3C/svg%3E") center / 100% 100% no-repeat;
		filter: drop-shadow(0 0 18rpx rgba(212, 175, 55, 0.35));
		animation: empty-icon-float 3s ease-in-out infinite;
	}

	@keyframes empty-icon-float {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-10rpx);
		}
	}

	.empty-title {
		margin-top: 24rpx;
		color: rgba(255, 255, 255, 0.82);
		font-size: 26rpx;
		font-weight: 700;
	}

	.pager {
		position: relative;
		z-index: 2;
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 10rpx 28rpx calc(14rpx + env(safe-area-inset-bottom));
		background: transparent;
	}

	.pager-inner {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 18rpx;
		min-width: 280rpx;
		padding: 10rpx 22rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.42);
		border-radius: 999rpx;
		background: rgba(0, 0, 0, 0.72);
		box-shadow: 0 0 16rpx rgba(212, 175, 55, 0.18);
	}

	.pager-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 52rpx;
		height: 52rpx;
		padding: 0;
		border: 1rpx solid rgba(212, 175, 55, 0.55);
		border-radius: 50%;
		background: rgba(212, 175, 55, 0.12);
		color: #f6d98a;
		line-height: 0;
	}

	.pager-arrow {
		width: 14rpx;
		height: 14rpx;
		border-top: 3rpx solid currentColor;
		border-right: 3rpx solid currentColor;
		box-sizing: border-box;
	}

	.pager-arrow.is-prev {
		transform: translateX(3rpx) rotate(-135deg);
	}

	.pager-arrow.is-next {
		transform: translateX(-3rpx) rotate(45deg);
	}

	.pager-btn.disabled {
		opacity: 0.35;
		border-color: rgba(212, 175, 55, 0.28);
		background: rgba(255, 255, 255, 0.04);
	}

	.pager-status {
		min-width: 88rpx;
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 800;
		letter-spacing: 2rpx;
		text-align: center;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.65);
	}
</style>
