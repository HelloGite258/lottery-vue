<!--
	游戏大厅(Juegos)—— 底部导航中间「Juegos」tab 的落地页。
	绿色头部(左汉堡开侧边栏 · 居中标题 · 右站点圆标)+ 大横幅游戏卡列表。

	卡片(static/game/type 下的横幅图都是"左留白放文案、主体在右"的构图):
	  - TRIS:柠檬绿渐变 + TRIS 标 + 空心字水印 + 赔率 + MULTIPLICADOR → 进 TRIS 投注页
	  - 飞机(RACE_PLANE):plane.webp 整卡背景 → 进 racing
	  - 赛车 car.webp / 幸运数字 10ball.webp:即将上线占位卡(不可点),游戏做好后把
	    coming 换成 JUGAR + 跳转即可
	加游戏 = 加一张卡,规则同上。

	双模式:既是独立路由,也被 index.vue 当嵌入组件挂在「Juegos」tab 下
	(嵌入时宿主传 embedded/home-data/auth-session,页面级 onLoad 不触发,统一用 created)。
-->
<template>
	<view class="games-page">
		<!-- 头部:同首页 topbar 结构(汉堡 + 居中标题 + 右圆标),绿色横幅由主题令牌决定 -->
		<view class="games-header">
			<button class="games-menu-btn" aria-label="Menu" @tap="drawerVisible = true">
				<text></text>
				<text></text>
				<text></text>
			</button>
			<view class="games-header-copy">
				<text class="games-title">{{ $t('games.title') }}</text>
				<text class="games-subtitle">{{ $t('games.subtitle') }}</text>
			</view>
			<view class="games-header-logo-wrap">
				<image v-if="siteLogoIcon" class="games-header-logo" :src="siteLogoIcon" mode="aspectFit"></image>
			</view>
		</view>

		<scroll-view scroll-y class="games-scroll" :show-scrollbar="false">
			<view class="games-list">
				<!-- 大厅卡片严格按接口 getPlayableProdukList 返回的站点渲染(顺序同接口):没返回的就不显示,不再放"即将上线"占位 -->
				<template v-for="g in hallGames">
					<!-- TRIS:深绿横幅,布局与艺术卡一致(logo 在文字左侧,白字);标题=下一场场次名(与首页同源) -->
					<view v-if="g.code === 'TRIS'" :key="g.code" class="game-card tris" @tap="goTris">
						<!-- TRIS logo 当背景底图(右侧,同艺术卡"主体在右"的构图) -->
						<image class="tris-bg-logo" src="/static/tris_no_borde.png" mode="aspectFit"></image>
						<view class="card-accent" style="background: #a6e23c;"></view>
						<view class="art-body">
							<view class="card-copy">
								<text class="art-name">{{ trisCardTitle }}</text>
								<text class="art-tag">{{ trisRateText || $t('games.trisTag') }}</text>
							</view>
							<view class="card-play tris-play" @tap.stop="goTris">{{ $t('games.play') }}</view>
						</view>
					</view>
					<!-- 自营/其他站点:艺术卡;皮肤按 CARD_ART 注册表取(飞机/赛车/幸运数字),未注册的站点用通用渐变卡 + 接口里的名称 -->
					<view v-else :key="g.code" class="game-card art" :style="g.bg ? {} : { background: g.gradient }" @tap="goCard(g)">
						<image v-if="g.bg" class="card-bg" :src="g.bg" mode="aspectFill"></image>
						<view class="card-shade"></view>
						<view class="card-accent" :style="{ background: g.accent }"></view>
						<view class="art-body">
							<view class="card-copy">
								<text class="art-name">{{ g.name }}</text>
								<text class="art-tag">{{ g.tag }}</text>
							</view>
							<view class="card-play art-play" :style="{ borderColor: g.accent, color: g.playColor || g.accent }" @tap.stop="goCard(g)">{{ $t('games.play') }}</view>
						</view>
					</view>
				</template>
			</view>
		</scroll-view>

		<app-tabbar v-if="!embedded" :items="navItems" current="tris" />

		<!-- 侧边栏:同首页那份,嵌入模式下切 tab 走宿主(switch-tab),独立模式自己路由 -->
		<home-drawer
			:visible="drawerVisible"
			:game-modes="drawerGameModes"
			:auth-session="drawerAuthSession"
			:user-info="(drawerAuthSession && drawerAuthSession.userInfo) || {}"
			:route-enabled="!embedded"
			@close="drawerVisible = false"
			@tab-change="handleDrawerTabChange"
			@wallet-action="handleWalletAction"
			@session-updated="$emit('session-updated')"
		/>
	</view>
</template>

<script>
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import HomeDrawer from '@/components/home-drawer/home-drawer.vue'
	import siteConfig from '@/config/site.js'
	import { homeMock } from '@/mock/home.js'
	import { getAuthSession } from '@/utils/auth-storage.js'
	import { getHomeLotteryDrawSchedule, getPlayableProdukList } from '@/api/draw-schedule.js'

	// 站点卡片皮肤注册表(按 produk_code):图/主色/文案 key/落地页。不在表里的站点仍会显示(通用渐变卡,名称取接口字段)
	const CARD_ART = {
		RACE_PLANE: { bg: '/static/game/type/plane.webp', accent: '#1668c9', nameKey: 'games.planeName', tagKey: 'games.planeTag', url: '/racing' },
		RACE_CAR: { bg: '/static/game/type/car.webp', accent: '#c9351b', playColor: '#b32e17', nameKey: 'games.carName', tagKey: 'games.carTag', url: '/racing?game=car' },
		TRIS_FAST: { bg: '/static/game/type/5ball.webp', accent: '#0e8a5a', nameKey: 'games.fastName', tagKey: 'games.fastTag', url: '/tris?game=TRIS_FAST' },
		NUM_10: { bg: '/static/game/type/10ball.webp', accent: '#7a2bd0', nameKey: 'games.ballName', tagKey: 'games.ballTag', url: '' }
	}
	const GENERIC_CARD_GRADIENT = 'linear-gradient(135deg, #3b2f7a 0%, #1e5b8f 100%)'
	import { getHomeDrawScheduleCache, setHomeDrawScheduleCache } from '@/store/home-draw-cache.js'
	import { getGameBetConfig, refreshGameBetConfig } from '@/store/app-store.js'
	import { findLiveBetConfig } from '@/utils/live-bet-generator.js'
	import { navigateToWithProgress, redirectTabWithProgress } from '@/utils/route-progress.js'

	export default {
		name: 'GamesPage',
		components: { AppTabbar, HomeDrawer },
		props: {
			embedded: {
				type: Boolean,
				default: false
			},
			// 嵌入模式下宿主(index.vue)传入;独立路由时为空,用本地兜底
			homeData: {
				type: Object,
				default: null
			},
			authSession: {
				type: Object,
				default: null
			}
		},
		data() {
			return {
				navItems: homeMock.navItems,
				gameBetConfig: getGameBetConfig(null),
				drawerVisible: false,
				localAuthSession: null,
				// 可玩站点列表(queryPlayableProdukList):null=未加载/失败(走乐观兜底),数组=以接口为准
				playableProduks: null,   // 接口返回的可玩站点列表;null=未返回
				playableFailed: false,   // 接口失败:大厅退回只显示 TRIS(避免网络抖动把大厅清空)
				// 下一场 TRIS 场次名(与首页同源),空则回退显示 "TRIS"
				nextTrisName: ''
			}
		},
		computed: {
			// 大厅卡片:严格按接口返回的站点列表(顺序同接口,按 produkCode 去重);未返回前为空,失败时退回只剩 TRIS
			hallGames() {
				let list = []
				if (Array.isArray(this.playableProduks)) list = this.playableProduks
				else if (this.playableFailed) list = [{ produkCode: 'TRIS' }]
				const seen = {}
				const out = []
				list.forEach((p) => {
					const code = String((p && p.produkCode) || '').toUpperCase()
					if (!code || seen[code]) return
					seen[code] = true
					if (code === 'TRIS') { out.push({ code, raw: p }); return }
					const art = CARD_ART[code] || {}
					out.push({
						code,
						raw: p,
						bg: art.bg || '',
						gradient: GENERIC_CARD_GRADIENT,
						accent: art.accent || '#2f7d5a',
						playColor: art.playColor || '',
						// 主标题:后台配置的站点名优先(后台可随时改),i18n 只兜底;副标:注册表有 tagKey 就用固定文案,
						// 没有的站点才显示接口 intervalSeconds 推出的"Cada N min"
						name: String((p && (p.produkName || p.matchesName)) || '').trim() || (art.nameKey ? this.$t(art.nameKey) : code),
						tag: art.tagKey ? this.$t(art.tagKey) : this.produkTag(code, ''),
						url: art.url || ''
					})
				})
				return out
			},
			siteLogoIcon() {
				return siteConfig.logo_icon || siteConfig.logo || ''
			},
			drawerGameModes() {
				return (this.homeData && this.homeData.gameModes) || homeMock.gameModes
			},
			drawerAuthSession() {
				return this.authSession || this.localAuthSession || { token: '', userInfo: null }
			},
			trisCardTitle() {
				return this.nextTrisName || this.$t('games.trisName')
			},
			// 与首页 draw-promo 同源:Directa 5 赔率 → "$50,000 x $1"
			trisRateText() {
				const config = findLiveBetConfig(this.gameBetConfig, 'DIRECTA_5')
				const rate = Number(config && config.prizeRate) || 0
				if (!rate) return ''
				return `$${rate.toLocaleString('en-US')} x $1`
			}
		},
		created() {
			if (!this.authSession) this.localAuthSession = getAuthSession()
			refreshGameBetConfig()
				.then((data) => { if (data) this.gameBetConfig = data })
				.catch(() => {})
			this.loadPlayableGames()
			this.loadNextTrisDraw()
		},
		// keep-alive 嵌入模式下每次切回本 tab 重拉,管理端上/下架能实时反映(接口侧有 60s 缓存)
		activated() {
			this.loadPlayableGames()
			this.loadNextTrisDraw()
		},
		methods: {
			// 下一场 TRIS 场次名:与首页同源同规则(homeDrawScheduleCache 60s 内直接用,过期才请求)
			loadNextTrisDraw() {
				const fresh = getHomeDrawScheduleCache({ allowExpired: false })
				if (fresh) {
					this.applyNextTrisName(fresh)
					return
				}
				const stale = getHomeDrawScheduleCache()
				if (stale) this.applyNextTrisName(stale)
				getHomeLotteryDrawSchedule()
					.then((data) => {
						setHomeDrawScheduleCache(data)
						this.applyNextTrisName(data)
					})
					.catch(() => {})
			},
			// 同首页 pickNextDrawSchedule:去掉已开奖(status>=2),按剩余秒数升序取最近一场
			applyNextTrisName(data) {
				const schedules = data && data.todayDrawSchedules
				if (!Array.isArray(schedules) || !schedules.length) return
				const all = schedules.map((item, index) => ({ item, index, t: Number(item.lastDrawTime) }))
				const candidates = all.filter((x) => Number(x.item.status) < 2)
				const upcoming = candidates.filter((x) => Number.isFinite(x.t) && x.t > 0)
				const pool = upcoming.length ? upcoming : (candidates.length ? candidates : all)
				pool.sort((a, b) => {
					const at = Number.isFinite(a.t) ? a.t : Number.MAX_SAFE_INTEGER
					const bt = Number.isFinite(b.t) ? b.t : Number.MAX_SAFE_INTEGER
					if (at !== bt) return at - bt
					return a.index - b.index
				})
				const name = String((pool[0] && pool[0].item && pool[0].item.matchesName) || '').trim()
				if (name) this.nextTrisName = name
			},
			loadPlayableGames() {
				getPlayableProdukList()
					.then((list) => { this.playableProduks = Array.isArray(list) ? list : []; this.playableFailed = false })
					.catch(() => { if (!Array.isArray(this.playableProduks)) this.playableFailed = true })
			},
			// 卡片副标:站点有 intervalSeconds(整分钟)就显示"Cada N min · …",否则用 i18n 默认文案(没有 key 则为空)
			produkTag(code, fallbackKey) {
				const p = Array.isArray(this.playableProduks)
					? this.playableProduks.find((x) => String(x && x.produkCode || '').toUpperCase() === code)
					: null
				const s = Number(p && p.intervalSeconds) || 0
				if (s > 0 && s % 60 === 0) return this.$t('games.everyMinTag', { n: s / 60 })
				return fallbackKey ? this.$t(fallbackKey) : ''
			},
			// 站点是否可玩 = 在大厅列表里(接口失败时只认 TRIS)
			isPlayable(code) {
				return this.hallGames.some((g) => g.code === code)
			},
			// 进游戏页:与底部导航同款跳转(进度条 + 双页平移 + 预加载 + redirect 不增栈);
			// 游戏页的返回统一 reLaunch 回大厅,所以这里不需要保留页面栈
			goGame(url) {
				redirectTabWithProgress({ url }, { direction: 'from-right' })
			},
			goTris() {
				if (!this.isPlayable('TRIS')) return
				this.goGame('/tris')
			},
			// 艺术卡点击:按注册表落地页跳转;后端已上架但前端还没页面的站点(url 为空)只提示
			goCard(g) {
				if (!g) return
				if (!g.url) { uni.showToast({ title: this.$t('games.comingSoon'), icon: 'none' }); return }
				this.goGame(g.url)
			},
			// 侧边栏切 tab:嵌入时交给宿主 SPA 切换;独立路由时 drawer 自己已 navigateAppTab
			handleDrawerTabChange(key) {
				this.drawerVisible = false
				if (this.embedded) this.$emit('switch-tab', key)
			},
			handleWalletAction(type) {
				this.drawerVisible = false
				navigateToWithProgress({ url: type === 'deposit' ? '/recharge' : '/withdraw' })
			}
		}
	}
</script>

<style>
	page { background: var(--th-bg); }
</style>

<style scoped>
	.games-page {
		box-sizing: border-box;
		min-height: 100vh;
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		background: var(--th-bg);
		color: var(--th-tx-strong);
	}

	/* ── 头部:同首页 topbar 的排布(左汉堡 · 居中标题 · 右圆标) ── */
	/* 高度对齐 mobileBetStep2 的 manual-header:上 18rpx / 下 14rpx + 68rpx 控件行 */
	.games-header {
		display: flex;
		align-items: center;
		gap: 16rpx;
		box-sizing: border-box;
		padding: calc(env(safe-area-inset-top) + 18rpx) 24rpx 14rpx;
		background: var(--th-home-header-bg);
	}

	.games-menu-btn {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 12rpx;
		background: transparent;
	}

	.games-menu-btn::after { border: 0; }

	.games-menu-btn text {
		width: 34rpx;
		height: 4rpx;
		border-radius: 999rpx;
		background: var(--th-home-header-text);
	}

	.games-header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2rpx;
		min-width: 0;
		min-height: 68rpx;
	}

	.games-title {
		color: var(--th-home-header-text);
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.games-subtitle {
		color: var(--th-home-header-text);
		opacity: 0.82;
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 100%;
	}

	/* 右侧站点圆标:与左侧汉堡等宽,保证标题绝对居中 */
	.games-header-logo-wrap {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 68rpx;
		height: 68rpx;
	}

	.games-header-logo {
		width: 60rpx;
		height: 60rpx;
		border-radius: 50%;
		background: #ffffff;
	}

	.games-scroll {
		flex: 1;
		min-height: 0;
	}

	.games-list {
		display: flex;
		flex-direction: column;
		gap: 22rpx;
		box-sizing: border-box;
		max-width: 480px;
		margin: 0 auto;
		width: 100%;
		padding: 24rpx 24rpx calc(140rpx + env(safe-area-inset-bottom));
	}

	/* ── 通用卡壳:大横幅,统一高度形成节奏 ── */
	.game-card {
		position: relative;
		box-sizing: border-box;
		min-height: 220rpx;
		border-radius: 22rpx;
		overflow: hidden;
		box-shadow: 0 10rpx 28rpx rgba(var(--th-shadow-rgb, 4, 12, 20), 0.16);
	}

	.game-card:active { opacity: 0.88; }
	.game-card.is-soon:active { opacity: 1; }

	.card-accent {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		width: 8rpx;
		z-index: 2;
	}

	.card-copy {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		flex: 1 1 auto;
		min-width: 0;
	}

	/* JUGAR:白底描边(截图同款) */
	.card-play {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16rpx 30rpx;
		border-radius: 12rpx;
		border: 2rpx solid transparent;
		background: #ffffff;
		font-size: 25rpx;
		font-weight: 900;
		letter-spacing: 1rpx;
	}

	/* ── TRIS 卡:深绿横幅(白字可读),布局同艺术卡 ── */
	.game-card.tris {
		background: linear-gradient(105deg, #0a5c33 0%, #12854a 48%, #2aa562 100%);
	}

	/* TRIS logo 当背景底图:占位同原水印(右侧偏出血 + 微旋转),JUGAR 浮在其上层 */
	.tris-bg-logo {
		position: absolute;
		left: 45%;
		top: 50%;
		transform: translateY(-50%) rotate(-8deg);
		width: 190rpx;
		height: 130rpx;
		opacity: 0.92;
		pointer-events: none;
	}

	.tris-play {
		border-color: #17903f;
		color: #0e7a33;
	}

	/* ── 艺术横幅卡(飞机/赛车/数字球):整卡背景图 + 左暗渐变保文字可读 ── */
	.card-bg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.card-shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgba(6, 14, 34, 0.62) 0%, rgba(6, 14, 34, 0.28) 42%, rgba(6, 14, 34, 0) 68%);
	}

	.art-body {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 18rpx;
		box-sizing: border-box;
		min-height: 220rpx;
		padding: 26rpx 24rpx 26rpx 30rpx;
	}

	.art-name {
		color: #ffffff;
		font-size: 31rpx;
		font-weight: 950;
		line-height: 1.2;
		text-transform: uppercase;
		text-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.55);
	}

	.art-tag {
		color: rgba(255, 255, 255, 0.9);
		font-size: 32rpx;
		font-weight: 600;
		line-height: 1.3;
		text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.5);
	}

	.art-play {
		border-color: #1668c9;
		color: #1257a8;
	}

	/* 即将上线:玻璃感胶囊,替代 JUGAR */
	.coming-chip {
		flex: 0 0 auto;
		padding: 14rpx 24rpx;
		border-radius: 999rpx;
		border: 2rpx solid rgba(255, 255, 255, 0.6);
		background: rgba(255, 255, 255, 0.16);
		backdrop-filter: blur(6rpx);
		color: #ffffff;
		font-size: 21rpx;
		font-weight: 900;
		letter-spacing: 1.5rpx;
		text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.45);
	}
</style>
