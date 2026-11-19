<template>
	<view :class="['page', 'lobby-page', { 'is-embedded': embedded, 'is-page-hidden': !pageVisible, 'is-decor-beat': decorBeat }]">
		<view class="app-shell app-tab-transition-surface">
			<!-- 安装引导横幅：最顶部一条，可关闭；已从主屏幕启动/静默期内不显示 -->
			<pwa-install-banner />

			<view class="topbar lobby-topbar">
				<view class="lobby-header-left">
					<view class="lobby-menu" @tap="openDrawer">
						<svg class="lobby-menu-svg" viewBox="0 0 24 24" aria-hidden="true">
							<line x1="4" y1="6" x2="20" y2="6"></line>
							<line x1="4" y1="12" x2="20" y2="12"></line>
							<line x1="4" y1="18" x2="14" y2="18"></line>
						</svg>
					</view>
					<view class="lobby-brand" :aria-label="siteName">
						<!-- 品牌标识改为文字字标（衬线 + 香槟金渐变）；原图片 logo 保留注释便于恢复 -->
						<!-- <image class="lobby-mark-logo" :src="siteLogo" mode="heightFix"></image> -->
						<text class="lobby-mark-word">{{ siteName }}</text>
					</view>
				</view>

				<view v-if="isUserLoggedIn" class="lobby-header-right">
					<view :class="['lobby-wallet', { 'is-compact': walletCompact }]">
						<view class="lobby-balance" @tap="handleTopWalletNavigate('deposit')">
							<text class="lobby-balance-currency">{{ userBalanceParts.symbol }}</text>
							<text class="lobby-balance-int">{{ userBalanceParts.int }}</text>
							<text class="lobby-balance-dec">{{ userBalanceParts.dec }}</text>
						</view>
						<view class="lobby-plus" @tap="handleTopWalletNavigate('deposit')">
							<text class="lobby-plus-sign">+</text>
							<text class="lobby-plus-text">{{ $t('nav.recharge') }}</text>
						</view>
					</view>
					<view class="lobby-bell" @tap="goMessages">
						<svg class="lobby-header-svg" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
							<path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
						</svg>
						<view v-if="unreadMessageCount > 0" class="lobby-bell-dot"></view>
					</view>
					<view class="lobby-bell" :aria-label="$t('customerService.chatTitle')" @tap="goCustomerService">
						<svg class="lobby-header-svg" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
							<path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
						</svg>
						<view v-if="customerChatUnread" class="lobby-bell-dot"></view>
					</view>
				</view>
				<view v-else class="lobby-auth">
					<button class="lobby-auth-btn ghost" @tap="goAuth('login')">{{ $t('auth.login') }}</button>
					<button class="lobby-auth-btn solid" @tap="goAuth('register')">{{ $t('auth.register') }}</button>
					<!-- 注册就送活动开启（礼物列表含 id=12 且 rewardAmount>0）且未登录时，注册按钮下方悬浮奖励胶囊 -->
					<view v-if="registerBonusVisible" class="lobby-register-bonus" @tap="goAuth('register')">
						<text class="lobby-register-bonus-flame">🔥</text>
						<text class="lobby-register-bonus-text">{{ $t('auth.registerBonusCta', { amount: registerBonusAmountText }) }}</text>
					</view>
				</view>
			</view>

			<scroll-view scroll-y enhanced :bounces="true" :enable-flex="true" :scroll-into-view="lobbyScrollInto" scroll-with-animation :class="['content-scroll', { 'is-sheet-open': quickSheetOpen }]" @scroll="handleHomeScroll">
				<!-- 首页轮播图按需求临时注释下线；恢复时把下面 v-if="false" 改回 v-if="lobbyHeroSlides.length" 即可，代码与 Telegram/WhatsApp 入口均保留 -->
				<view v-if="false" class="lobby-hero-wrap">
					<swiper
						class="lobby-hero-swiper"
						:style="{ height: lobbyHeroHeight }"
						circular
						autoplay
						:interval="4200"
						:duration="450"
						:indicator-dots="false"
						@change="onLobbyHeroChange"
					>
						<swiper-item v-for="slide in lobbyHeroSlides" :key="slide.id">
							<view class="lobby-hero lobby-hero-image" @tap="handleLobbyHero(slide)">
								<!-- 黑金氛围光：把透明底抠图人物从死黑背景里托出来 -->
								<view class="hero-atmosphere"></view>
								<!-- 前景虚化金币粒子：制造镜头纵深 -->
								<view class="hero-coin hero-coin-a"></view>
								<view class="hero-coin hero-coin-b"></view>
								<view class="hero-coin hero-coin-c"></view>
								<image class="lobby-hero-img" :src="slide.imageUrl" mode="widthFix" @load="onLobbyHeroImageLoad"></image>
								<!-- 手指汇合点标题：给视线明确落点，同时遮住生硬的底部裁切 -->
								<view class="hero-headline">
									<text class="hero-headline-join">{{ $t('home.lobby.heroJoin') }}</text>
									<text class="hero-headline-bonus">{{ $t('home.lobby.heroBonus') }}</text>
								</view>
							</view>
						</swiper-item>
					</swiper>
					<view class="lobby-dots">
						<text
							v-for="(slide, index) in lobbyHeroSlides"
							:key="`hero-dot-${slide.id}`"
							:class="['lobby-dot', { active: index === lobbyHeroIndex }]"
						></text>
					</view>
					<!-- 轮播图左下角的 Telegram 入口：只在后台配了 telegram_server 时显示 -->
					<view
						v-if="heroTelegramLink"
						class="lobby-hero-telegram"
						@tap="openHomeSupportLink(heroTelegramLink)"
					>
						<image class="lobby-hero-telegram-img" src="/static/banner/telegram.png" mode="aspectFit"></image>
					</view>
					<!-- 轮播图右下角的 WhatsApp 入口：只在后台配了 whatsapp_server 时显示 -->
					<view
						v-if="heroWhatsappLink"
						class="lobby-hero-whatsapp"
						@tap="openHomeSupportLink(heroWhatsappLink)"
					>
						<image class="lobby-hero-whatsapp-img" src="/static/banner/whatsapp.png" mode="aspectFit"></image>
					</view>
				</view>
				<view class="layout-grid">
					<view class="main-column lobby-main">
						<!-- 公告栏移到快捷入口（活动）之上 -->
						<home-notice-bar :beat="decorBeat" />

						<!-- 活动横幅：直接展示 static/home/huodong 下的运营图（图上自带标题与文案，
						     这里不再叠标题/倒计时角标）。横滑一张半：每张 82% 宽，右侧留出下一张的一角。 -->
						<view class="lobby-act-card">
							<view
								v-for="banner in lobbyActivityBanners"
								:key="banner.id"
								:class="['lobby-act-item', { 'is-static': !banner.to }]"
								@tap="openActivityBanner(banner)"
							>
								<image class="lobby-act-img" :src="banner.src" mode="aspectFill"></image>
							</view>
						</view>

						<view class="lobby-brand-wrap">
							<scroll-view scroll-x :show-scrollbar="false" class="lobby-brand-scroll">
								<view class="lobby-brand-row">
									<view id="lobby-brand-btn-hot" class="lobby-brand-item" @tap="scrollToHotGames">
										<view :class="['lobby-brand-badge', { 'is-active': activeLobbyBrand === 'hot' }]">
											<svg-icon class="lobby-brand-hot-ico" name="flame" :size="34" color="#ff4b1a" />
											<text class="lobby-brand-name">Hot</text>
										</view>
									</view>
									<view
										v-for="brand in lobbyBrandCards"
										:id="`lobby-brand-btn-${lobbyBrandActiveKey(brand)}`"
										:key="`lobby-recent-brand-${brand.key}`"
										class="lobby-brand-item"
										@tap="scrollToBrandSection(brand)"
									>
										<view :class="['lobby-brand-badge', { 'is-active': activeLobbyBrand === lobbyBrandActiveKey(brand) }]">
											<image
												v-if="brand.imageUrl"
												class="lobby-brand-logo"
												:src="brand.imageUrl"
												mode="aspectFit"
											></image>
											<text v-else class="lobby-brand-fallback">{{ brand.title }}</text>
											<text v-if="brand.imageUrl" class="lobby-brand-name">{{ brand.title }}</text>
										</view>
									</view>
								</view>
							</scroll-view>
						</view>

						<view class="lobby-actions">
							<view class="lobby-action lobby-action-tris" @tap="navigateToBet()">
								<image class="lobby-action-art" src="/static/home/tris.png" mode="aspectFit"></image>
								<view class="lobby-action-copy">
									<text class="lobby-action-title">{{ $t('home.lobby.playTris') }}</text>
									<text v-if="trisCountdownText" class="lobby-action-count">{{ trisCountdownText }}</text>
									<text class="lobby-action-sub">{{ $t('home.lobby.playTrisSub') }}</text>
									<view class="lobby-action-cta">
										<text>{{ $t('home.lobby.playTrisCta') }}</text>
										<text class="lobby-action-cta-arrow">›</text>
									</view>
								</view>
							</view>
							<view class="lobby-action lobby-action-results" @tap="openHispazoo">
								<image class="lobby-action-art is-chip" src="/static/home/chispazo.png" mode="aspectFit"></image>
								<view class="lobby-action-copy">
									<text class="lobby-action-title">{{ $t('home.lobby.playHispazoo') }}</text>
									<text v-if="chisHomeCountdownText" class="lobby-action-count">{{ chisHomeCountdownText }}</text>
									<text class="lobby-action-sub">{{ $t('home.lobby.playHispazooSub') }}</text>
									<view class="lobby-action-cta">
										<text>{{ $t('home.lobby.playHispazooCta') }}</text>
										<text class="lobby-action-cta-arrow">›</text>
									</view>
								</view>
							</view>
						</view>

						<view v-if="lobbyPopularCards.length" class="lobby-trend">
							<view class="lobby-trend-head">
								<svg-icon class="lobby-trend-ico" name="coins" :size="28" color="#f0c14b" />
								<text class="lobby-trend-title">{{ $t('home.lobby.trending') }}</text>
							</view>
							<view class="lobby-trend-viewport">
								<view class="lobby-trend-track" :style="{ animationDuration: trendScrollDuration }">
									<view v-for="copy in [0, 1]" :key="'trend-copy-' + copy" class="lobby-trend-group">
										<view
											v-for="card in lobbyPopularCards"
											:key="`trend-${copy}-${card.key}`"
											class="lobby-trend-card"
											@tap="openPopularGame(card)"
										>
											<!-- 封面：竖版图收在卡面内部（不探出），文字排在右侧（横卡） -->
											<view v-if="card.imageUrl" class="lobby-trend-thumb">
												<image class="lobby-trend-thumb-art" :src="card.imageUrl" mode="aspectFill"></image>
											</view>
											<view v-else class="lobby-trend-thumb is-empty"></view>
											<view class="lobby-trend-copy">
												<text class="lobby-trend-name">{{ card.title }}</text>
												<view class="lobby-trend-meta">
													<!-- 自绘「代理/人群」图标：内联 svg，零请求、任意分辨率不糊 -->
													<svg
														class="lobby-trend-agent"
														viewBox="0 0 168 160"
														xmlns="http://www.w3.org/2000/svg"
														aria-hidden="true"
													>
														<defs>
															<linearGradient id="beAgentBody" x1="0" y1="0" x2="0" y2="1">
																<stop offset="0" stop-color="#96F887" />
																<stop offset="1" stop-color="#18843A" />
															</linearGradient>
															<linearGradient id="beAgentHead" x1="0" y1="0" x2="0" y2="1">
																<stop offset="0" stop-color="#96F887" />
																<stop offset="1" stop-color="#48CD5C" />
															</linearGradient>
															<linearGradient id="beAgentBodyBack" x1="0" y1="0" x2="0" y2="1">
																<stop offset="0" stop-color="#4D914E" />
																<stop offset="1" stop-color="#0F5829" />
															</linearGradient>
															<linearGradient id="beAgentHeadBack" x1="0" y1="0" x2="0" y2="1">
																<stop offset="0" stop-color="#4D914E" />
																<stop offset="1" stop-color="#267B39" />
															</linearGradient>
															<linearGradient id="beAgentBase" x1="0" y1="0" x2="0" y2="1">
																<stop offset="0" stop-color="#78EB6E" />
																<stop offset="1" stop-color="#0E5A28" />
															</linearGradient>
															<linearGradient id="beAgentBaseTop" x1="0" y1="0" x2="0" y2="1">
																<stop offset="0" stop-color="#AFFA9B" stop-opacity="0.92" />
																<stop offset="1" stop-color="#3CB455" stop-opacity="0.92" />
															</linearGradient>
															<radialGradient id="beAgentShadow">
																<stop offset="0" stop-color="#00280F" stop-opacity="0.45" />
																<stop offset="1" stop-color="#00280F" stop-opacity="0" />
															</radialGradient>
															<radialGradient id="beAgentGloss">
																<stop offset="0" stop-color="#E1FFD2" stop-opacity="0.85" />
																<stop offset="1" stop-color="#E1FFD2" stop-opacity="0" />
															</radialGradient>
														</defs>
														<!-- 落影 -->
														<ellipse cx="84" cy="148" rx="64" ry="16" fill="url(#beAgentShadow)" />
														<!-- 椭圆底座 -->
														<ellipse cx="84" cy="138" rx="64" ry="17" fill="#0A4220" />
														<ellipse cx="84" cy="138" rx="62" ry="15" fill="url(#beAgentBase)" />
														<ellipse cx="84" cy="135" rx="48" ry="8" fill="url(#beAgentBaseTop)" />
														<!-- 左右两人（后层，压暗） -->
														<ellipse cx="46" cy="95" rx="26" ry="21" fill="#0A4220" />
														<ellipse cx="46" cy="95" rx="24" ry="19" fill="url(#beAgentBodyBack)" />
														<circle cx="46" cy="58" r="17" fill="#0A4220" />
														<circle cx="46" cy="58" r="15" fill="url(#beAgentHeadBack)" />
														<ellipse cx="40" cy="53" rx="6" ry="4.5" fill="url(#beAgentGloss)" opacity="0.4" />
														<ellipse cx="122" cy="95" rx="26" ry="21" fill="#0A4220" />
														<ellipse cx="122" cy="95" rx="24" ry="19" fill="url(#beAgentBodyBack)" />
														<circle cx="122" cy="58" r="17" fill="#0A4220" />
														<circle cx="122" cy="58" r="15" fill="url(#beAgentHeadBack)" />
														<ellipse cx="116" cy="53" rx="6" ry="4.5" fill="url(#beAgentGloss)" opacity="0.4" />
														<!-- 中间一人（前层） -->
														<ellipse cx="84" cy="90" rx="35" ry="32" fill="#0A4220" />
														<ellipse cx="84" cy="90" rx="33" ry="30" fill="url(#beAgentBody)" />
														<circle cx="84" cy="40" r="22" fill="#0A4220" />
														<circle cx="84" cy="40" r="20" fill="url(#beAgentHead)" />
														<ellipse cx="76" cy="33" rx="8" ry="6" fill="url(#beAgentGloss)" />
													</svg>
													<text class="lobby-trend-play">{{ formatTrendPlayers(card.onlineCount) }} {{ $t('home.lobby.trendingPlaying') }}</text>
												</view>
												<text class="lobby-trend-amount">{{ trendAmountText(card) }}</text>
											</view>
										</view>
									</view>
								</view>
							</view>
						</view>

						<view v-if="lobbyPopularCards.length" id="lobby-hot-games" class="lobby-section">
							<view class="lobby-section-head">
								<view class="lobby-section-title">
									<view class="lobby-section-bar"></view>
									<svg-icon class="lobby-section-ico is-flame-red" name="flame" :size="34" color="#ff2a2a" />
									<text>{{ $t('home.lobby.popular') }}</text>
								</view>
								<view class="lobby-section-tools">
									<view v-if="lobbyPageCount(lobbyPopularCards) > 1" class="lobby-pager">
										<view
											:class="['lobby-pager-btn', { disabled: lobbyPage('popular') <= 1 }]"
											@tap="changeLobbyPage('popular', lobbyPopularCards, -1)"
										>
											<view class="lobby-pager-arrow is-prev"></view>
										</view>
										<view
											:class="['lobby-pager-btn', { disabled: lobbyPage('popular') >= lobbyPageCount(lobbyPopularCards) }]"
											@tap="changeLobbyPage('popular', lobbyPopularCards, 1)"
										>
											<view class="lobby-pager-arrow is-next"></view>
										</view>
									</view>
									<!-- 热门区的 Ver todos：带 hot=1 进全部游戏页并直接落在「热门」标签，
									     之前不传参 → 全部游戏页默认选中第一个厂商，看起来像「跳到某品牌」 -->
									<view class="lobby-more is-pill" @tap="openAllSlotGames(null, { hot: true })">
										<text>{{ $t('home.lobby.viewAll') }}</text>
										<svg class="lobby-more-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<polyline points="9 18 15 12 9 6"></polyline>
										</svg>
									</view>
								</view>
							</view>
							<view
								:class="['lobby-grid', lobbyPageFxClass('popular')]"
								:key="'popular-page-' + popularPage"
							@touchstart="onLobbyTouchStart"
							@touchmove="onLobbyTouchMove"
							@touchend="onLobbyTouchEnd($event, 'popular', lobbyPopularCards)"
							@touchcancel="onLobbyTouchCancel"
							@mousedown="onLobbyTouchStart"
							@mousemove="onLobbyTouchMove"
							@mouseup="onLobbyTouchEnd($event, 'popular', lobbyPopularCards)"
							@mouseleave="onLobbyTouchCancel"
						>
								<view
									v-for="card in visiblePopularCards"
									:key="card.key"
									class="lobby-tile"
									@tap="openPopularGame(card)"
								>
									<view class="lobby-tile-thumb is-cover">
										<!-- 素材统一 256×350，框固定同比例：图未到也占满整格，中间转圈等图 -->
										<view v-if="isLobbyCoverLoading(card)" class="lobby-tile-spinner" aria-hidden="true"></view>
										<image
											v-if="card.imageUrl && !lobbyCoverErrors[card.key]"
											class="lobby-tile-cover"
											:src="card.imageUrl"
											mode="aspectFill"
											@load="onLobbyCoverLoad(card)"
											@error="onLobbyCoverError(card)"
										></image>
										<text v-else class="lobby-tile-variant">{{ card.title }}</text>
										<!-- 左上角在线人数角标已按要求去掉（封面自带游戏名，角标会压住画面）；
										     要恢复就把 .lobby-online 这段节点加回来，样式块还在 -->
									</view>
									<!-- 封面图自带游戏名，这里不再重复显示标题（要恢复就把下面这行节点加回来） -->
								</view>
							</view>
							<view v-if="lobbyBrandSections.length" class="lobby-divider" aria-hidden="true"><view class="lobby-divider-gem"></view></view>
						</view>

						<!-- TRIS 中奖播报：夹在「热门游戏」与第一个品牌游戏分区之间，竖向无缝滚动。
						     两份数据首尾相接（v-for copy 0/1 + translateY -50%），滚到底不会露白 -->
						<view v-if="trisWinFeed.length" class="tw-card">
							<view class="tw-head">
								<view class="tw-head-left">
									<view class="tw-live-dot"></view>
									<text class="tw-title">{{ $t('home.lobby.trisWinTitle') }}</text>
								</view>
								<text class="tw-sub">{{ $t('home.lobby.trisWinSub') }}</text>
							</view>
							<view class="tw-viewport">
								<!-- 中奖播报恢复常驻匀速滚动（节拍式「一跳一跳」观感太差）：
								     CSS transform 动画走合成层，两份数据首尾相接，走到 -50% 无痕回到 0 -->
								<view class="tw-track" :style="{ animationDuration: trisWinScrollDuration }">
									<view v-for="copy in [0, 1]" :key="'tw-copy-' + copy" class="tw-group">
										<view
											v-for="row in trisWinFeed"
											:key="`tw-${copy}-${row.id}`"
											class="tw-row"
										>
											<image class="tw-avatar" :src="row.avatar" mode="aspectFill"></image>
											<view class="tw-copy">
												<text class="tw-user">{{ row.user }}</text>
												<text class="tw-meta">{{ $t('bet.chip.' + row.chipKey) }} · {{ row.period }}</text>
											</view>
											<text class="tw-amount">{{ row.amountText }}</text>
										</view>
									</view>
								</view>
							</view>
						</view>

						<!-- 游戏分类先隐藏，代码保留。优先用品牌接口的 gameCategoryList，无数据时退回固定五项
						<view class="lobby-section">
							<view class="lobby-section-head">
								<view class="lobby-section-title">
									<svg-icon class="lobby-section-ico is-gold" name="game-mode" :size="34" color="#D4AF37" />
									<text>{{ $t('home.lobby.gameCategories') }}</text>
								</view>
								<text class="lobby-more is-link" @tap="openAllSlotGames()">{{ $t('home.lobby.viewAll') }}</text>
							</view>
							<view class="lobby-category-row">
								<view
									v-for="cat in lobbyCategoryRow"
									:key="`lobby-cat-${cat.key}`"
									class="lobby-category-item"
									@tap="openCategory(cat)"
								>
									<view class="lobby-category-badge">
										<image
											v-if="cat.icon"
											class="lobby-category-ico"
											:src="cat.icon"
											mode="aspectFit"
										></image>
										<svg v-else class="lobby-category-ico-svg" viewBox="0 0 24 24" aria-hidden="true">
											<path fill="currentColor" d="M12 2.6 21.4 12 12 21.4 2.6 12 12 2.6Zm0 3.4L6 12l6 6 6-6-6-6Zm0 3.4 2.6 2.6L12 14.6 9.4 12 12 9.4Z"/>
										</svg>
									</view>
									<text class="lobby-category-name">{{ cat.name }}</text>
								</view>
							</view>
						</view>
						-->

						<template v-for="(section, sectionIndex) in lobbyBrandSections" :key="`lobby-brand-${section.key}`">
						<view
							:id="lobbyBrandAnchorId(section)"
							class="lobby-section"
						>
							<view class="lobby-section-head">
								<view class="lobby-section-title">
									<view class="lobby-section-bar"></view>
									<image
										v-if="lobbyBrandImage(section.title)"
										class="lobby-brand-mark"
										:src="lobbyBrandImage(section.title)"
										mode="aspectFit"
									></image>
									<svg v-else viewBox="0 0 24 24" class="lobby-section-ico is-purple">
										<path fill="currentColor" d="M7.2 8.2h9.6a3.6 3.6 0 0 1 3.6 3.6v1.4a3.6 3.6 0 0 1-3.2 3.6l-.8 1.4h-1.3l-1.1-1.5a1.6 1.6 0 0 0-1.3-.7h-2.2a1.6 1.6 0 0 0-1.3.7L8.1 18.2H6.8l-.8-1.4A3.6 3.6 0 0 1 2.8 13.2v-1.4a3.6 3.6 0 0 1 3.6-3.6h.8z"/>
									</svg>
									<text>{{ section.title }}</text>
								</view>
								<view class="lobby-section-tools">
									<view v-if="lobbyPageCount(section.games) > 1" class="lobby-pager">
										<view
											:class="['lobby-pager-btn', { disabled: lobbyPage(section.key) <= 1 }]"
											@tap="changeLobbyPage(section.key, section.games, -1)"
										>
											<view class="lobby-pager-arrow is-prev"></view>
										</view>
										<view
											:class="['lobby-pager-btn', { disabled: lobbyPage(section.key) >= lobbyPageCount(section.games) }]"
											@tap="changeLobbyPage(section.key, section.games, 1)"
										>
											<view class="lobby-pager-arrow is-next"></view>
										</view>
									</view>
									<view class="lobby-more is-pill" @tap="openAllSlotGames(section.title)">
										<text>{{ $t('home.lobby.viewAll') }}</text>
										<svg class="lobby-more-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<polyline points="9 18 15 12 9 6"></polyline>
										</svg>
									</view>
								</view>
							</view>
							<view
								:class="['lobby-grid', lobbyPageFxClass(section.key)]"
								:key="'brand-page-' + section.key + '-' + lobbyPage(section.key)"
								@touchstart="onLobbyTouchStart"
								@touchmove="onLobbyTouchMove"
								@touchend="onLobbyTouchEnd($event, section.key, section.games)"
								@touchcancel="onLobbyTouchCancel"
								@mousedown="onLobbyTouchStart"
								@mousemove="onLobbyTouchMove"
								@mouseup="onLobbyTouchEnd($event, section.key, section.games)"
								@mouseleave="onLobbyTouchCancel"
							>
								<view
									v-for="card in visibleLobbyCards(section.games, section.key)"
									:key="card.key"
									class="lobby-tile"
									@tap="openBrandGame(card)"
								>
									<view class="lobby-tile-thumb is-cover">
										<view v-if="isLobbyCoverLoading(card)" class="lobby-tile-spinner" aria-hidden="true"></view>
										<image
											v-if="card.imageUrl && !lobbyCoverErrors[card.key]"
											class="lobby-tile-cover"
											:src="card.imageUrl"
											mode="aspectFill"
											@load="onLobbyCoverLoad(card)"
											@error="onLobbyCoverError(card)"
										></image>
										<text v-else class="lobby-tile-variant">{{ card.title }}</text>
									</view>
									<!-- 封面图自带游戏名，这里不再重复显示标题（要恢复就把下面这行节点加回来） -->
								</view>
							</view>
							<view v-if="sectionIndex < lobbyBrandSections.length - 1" class="lobby-divider" aria-hidden="true"><view class="lobby-divider-gem"></view></view>
						</view>
						</template>

						<view class="lobby-brand-board">
							<view class="lobby-divider" aria-hidden="true"></view>
							<view class="lobby-brand-board-grid">
								<view
									v-for="brand in lobbyBrandPosters"
									:key="`lobby-board-${brand.key}`"
									class="lobby-brand-board-item"
									@tap="scrollToBrandSection(brand)"
								>
									<image
										class="lobby-brand-board-logo"
										:src="brand.src"
										mode="aspectFit"
									></image>
								</view>
							</view>
							<view class="lobby-divider" aria-hidden="true"></view>
						</view>
						<home-community :base="gameBaseSet && gameBaseSet.base" />
						<view v-if="homeSocialFloats.length" class="lobby-divider" aria-hidden="true"></view>
					</view>

					<view class="lobby-legacy">
					<view class="main-column">

						<!-- 信任卖点：支付、客服、安全和大奖背书 -->
<!--						<view class="feature-bar">-->
<!--							<view v-for="(feature, featureIndex) in homeData.features" :key="feature.title" class="feature-item">-->
<!--								<view :class="['feature-svg', `feature-svg-${feature.icon.toLowerCase()}`]">-->
<!--                  <svg v-if="featureIndex === 0" t="1779212462857" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="5021" width="200" height="200"><path d="M928 160H96c-17.7 0-32 14.3-32 32v640c0 17.7 14.3 32 32 32h832c17.7 0 32-14.3 32-32V192c0-17.7-14.3-32-32-32z m-792 72h752v120H136V232z m752 560H136V440h752v352z" p-id="5022"></path><path d="M651 728h165c4.4 0 8-3.6 8-8v-72c0-4.4-3.6-8-8-8H651c-4.4 0-8 3.6-8 8v72c0 4.4 3.6 8 8 8z" p-id="5023"></path></svg>-->
<!--                  <svg  v-if="featureIndex === 1" t="1779213681379" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="22947" width="200" height="200"><path d="M864.2048 406.1696a352.6144 352.6144 0 0 0-704.4096 0 127.1808 127.1808 0 0 0-96.6656 123.2384v88.32a126.9248 126.9248 0 1 0 253.8496 0V529.408a127.1808 127.1808 0 0 0-95.6416-122.88 291.1744 291.1744 0 0 1 581.3248 0 127.1808 127.1808 0 0 0-95.6416 122.88v88.32A127.1808 127.1808 0 0 0 788.48 736.2048c-21.8624 32.2048-70.8608 80.7424-174.08 102.4a66.56 66.56 0 0 0-53.0944-26.4192h-51.2a66.56 66.56 0 1 0 0 133.4784h51.2a66.56 66.56 0 0 0 63.3344-46.5408c153.6-31.2832 211.5072-116.6336 230.656-156.3136a127.1296 127.1296 0 0 0 105.5744-125.0816V529.408a127.1808 127.1808 0 0 0-96.6656-123.2384zM255.5392 529.408v88.32a65.5872 65.5872 0 0 1-65.4848 65.4848 65.5872 65.5872 0 0 1-65.4848-65.4848V529.408a65.4848 65.4848 0 0 1 130.9696 0z m643.8912 88.32a65.536 65.536 0 0 1-63.6416 65.3824h-3.584a65.4848 65.4848 0 0 1-63.744-65.3824V529.408a65.4848 65.4848 0 1 1 130.9696 0z" fill="#555555" p-id="22948"></path></svg>-->
<!--                  <svg style="width: 80%" v-if="featureIndex === 2"  t="1779213264238" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="14275" width="100" height="100"><path d="M945.152 174.592c0-19.456-15.872-35.328-35.328-35.84L870.4 138.24c-2.56 0-83.968-2.56-166.912-36.352-87.552-35.84-144.384-76.288-146.432-77.312l-23.552-17.408c-12.8-9.216-29.696-9.216-41.984 0l-23.552 16.896c-0.512 0.512-58.368 41.984-146.432 77.824C238.592 135.68 156.672 138.24 154.624 138.24h-40.448c-19.456 0.512-35.328 16.384-35.328 35.84v400.384c0 100.352 57.344 212.48 157.696 308.224C327.68 969.728 433.152 1024 512 1024c78.848 0 184.32-54.272 275.456-141.312 100.352-95.744 157.696-207.872 157.696-308.224V174.592z m-207.36 656.384C662.016 903.168 570.88 952.32 512 952.32s-150.016-48.64-225.792-121.344c-86.016-81.92-135.168-175.616-135.168-256V209.92h4.096c8.192 0 99.328-3.584 193.024-41.472C443.904 129.024 506.88 83.968 509.44 81.92l2.56-2.048 2.56 2.048c7.68 5.632 68.608 48.128 161.792 86.016 93.696 37.888 184.832 41.472 193.024 41.472h4.096v365.056c0 80.896-49.664 174.08-135.68 256.512z" fill="#040000" p-id="14276"></path><path d="M669.184 352.256l-204.8 204.8L377.856 471.04c-17.92-17.92-46.592-17.92-64.512 0s-17.92 46.592 0 64.512l118.272 118.272c8.704 8.704 19.968 13.312 32.256 13.312s23.552-4.608 32.256-13.312l237.056-237.056c17.92-17.92 17.92-46.592 0-64.512-17.408-17.92-46.08-17.92-64 0z" fill="#040000" p-id="14277"></path></svg>-->
<!--                  <svg style="width: 85%" v-if="featureIndex === 3" t="1779212838837" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="9806" width="200" height="200"><path d="M706.206897 812.137931a88.275862 88.275862 0 0 1 88.275862 88.275862v88.275862H229.517241v-88.275862a88.275862 88.275862 0 0 1 88.275862-88.275862h388.413794z m0 70.62069H317.793103a17.655172 17.655172 0 0 0-17.655172 17.655172v17.655173h423.724138v-17.655173a17.655172 17.655172 0 0 0-15.589517-17.531586L706.206897 882.758621zM141.241379 158.896552v70.620689H88.275862v167.724138a167.494621 167.494621 0 0 0 69.384828 135.874207 369.063724 369.063724 0 0 0 46.11531 96.73269C97.262345 606.013793 17.655172 510.923034 17.655172 397.241379V229.517241a70.62069 70.62069 0 0 1 70.62069-70.620689h52.965517z m794.482759 0a70.62069 70.62069 0 0 1 70.62069 70.620689v167.724138c0 113.69931-79.607172 208.790069-186.103173 232.606897a369.399172 369.399172 0 0 0 46.115311-96.750345A167.476966 167.476966 0 0 0 935.724138 397.241379V229.517241h-52.965517V158.896552h52.965517z" fill="#2C335F" p-id="9807"></path><path d="M794.482759 35.310345a88.275862 88.275862 0 0 1 88.275862 88.275862v300.137931c0 204.76469-165.993931 370.758621-370.758621 370.758621S141.241379 628.488828 141.241379 423.724138V123.586207a88.275862 88.275862 0 0 1 88.275862-88.275862h564.965518z m0 70.620689H229.517241a17.655172 17.655172 0 0 0-17.655172 17.655173v300.137931c0 165.764414 134.373517 300.137931 300.137931 300.137931s300.137931-134.373517 300.137931-300.137931V123.586207a17.655172 17.655172 0 0 0-17.655172-17.655173z" fill="#2C335F" p-id="9808"></path><path d="M516.555034 492.844138l-50.740965 28.018759a8.827586 8.827586 0 0 1-12.976552-9.14538l9.886897-60.645517a8.827586 8.827586 0 0 0-2.383448-7.591724l-42.266483-43.255173a8.827586 8.827586 0 0 1 4.978758-14.900965l57.644138-8.809931a8.827586 8.827586 0 0 0 6.673655-4.978759l25.458759-54.34262a8.827586 8.827586 0 0 1 15.995586 0l25.458759 54.34262a8.827586 8.827586 0 0 0 6.673655 4.978759l57.644138 8.809931a8.827586 8.827586 0 0 1 4.978759 14.88331l-42.266483 43.272828a8.827586 8.827586 0 0 0-2.383448 7.591724l9.886896 60.645517a8.827586 8.827586 0 0 1-12.976552 9.14538l-50.740965-28.018759a8.827586 8.827586 0 0 0-8.545104 0z" fill="#FF6B56" p-id="9809"></path><path d="M476.689655 759.172414h70.62069v123.586207h-70.62069z" fill="#2C335F" p-id="9810"></path></svg>-->
<!--                </view>-->
<!--								<text class="feature-title">{{ feature.title }}</text>-->
<!--							</view>-->
<!--						</view>-->
					</view>

					<view class="side-column">
						<view class="copyright">
							<!-- 【仅第 1 小节临时下线，代码保留勿删除】
							     Operador y Licencias（SAFEPLAY TECHNOLOGY LTD / Anjouan / ALSI-152496042-F14）
							     恢复时取消这一处注释即可；下面三节保持正常显示。
							<view class="copyright-block">
								<text class="copyright-title">Operador y Licencias</text>
								<text class="copyright-p">Este sitio web es operado por SAFEPLAY TECHNOLOGY LTD, una empresa constituida en Belice con número de registro 000041280 y domicilio social registrado en Sea Urchin Street, San Pedro, Ambergris Caye, Belice (la “Empresa”). La Empresa cuenta con la debida licencia y está sujeta a la regulación del Estado de Anjouan, de conformidad con la Ley de Licencias de Juegos por Computadora de 2005 (Computer Gaming Licensing Act 007 of 2005). La Empresa es titular de la Licencia N.° ALSI-152496042-F14, que la autoriza a prestar servicios de juegos en línea.</text>
							</view>
							-->
							<view class="copyright-block">
								<text class="copyright-title">Elegibilidad y Jurisdicción</text>
								<text class="copyright-p">El acceso a este sitio web y su uso están restringidos a personas de 18 años de edad o más, o a quienes tengan la edad legal mínima exigida en su jurisdicción, si esta fuera superior.</text>
								<text class="copyright-p">Es responsabilidad del usuario asegurarse de que su participación en actividades de juegos en línea sea legal en la jurisdicción donde se encuentre.</text>
								<text class="copyright-p">La Empresa no acepta jugadores de jurisdicciones en las que los juegos en línea estén prohibidos o sujetos a restricciones conforme a la legislación aplicable.</text>
							</view>
							<view class="copyright-block">
								<text class="copyright-title">Juego Responsable</text>
								<text class="copyright-p">La Empresa está comprometida con la promoción del juego responsable e invita a los usuarios a jugar de manera responsable.</text>
								<text class="copyright-p">Los juegos deben realizarse exclusivamente con fines de entretenimiento y no como un medio para generar ingresos.</text>
							</view>
							<view class="copyright-block">
								<text class="copyright-title">Divulgación de Riesgos</text>
								<text class="copyright-p">Si considera que podría tener un problema relacionado con el juego, busque ayuda en organizaciones de apoyo especializadas.</text>
								<text class="copyright-p">La participación en juegos en línea implica riesgos financieros.</text>
								<text class="copyright-p">Los jugadores pueden perder los fondos que utilicen para jugar. Los resultados dependen del azar o de la habilidad, según la naturaleza del juego.</text>
								<text class="copyright-p">No se garantiza la obtención de ganancias.</text>
							</view>
						</view>
					</view>
					</view>
				</view>
			</scroll-view>

			<!-- 回到顶部：滚过首屏才淡入；出现时右侧红包雨挂件整体上移，两者不叠 -->
			<view
				:class="['home-back-top', { 'is-visible': homeBackTopVisible }]"
				aria-label="Back to top"
				@tap="scrollHomeToTop"
			>
				<svg class="home-back-top-svg" viewBox="0 0 24 24" aria-hidden="true">
					<line x1="6.4" y1="5.2" x2="17.6" y2="5.2"></line>
					<path d="M12 19.4V9.4"></path>
					<path d="M7.4 13.3 12 8.7l4.6 4.6"></path>
				</svg>
			</view>
		</view>

		<!-- PWA「添加到主屏幕」引导已改为页面顶部横幅（pwa-install-banner），
		     原 12s 自动弹出的底部引导层已下线，避免两处重复提示 -->

		<!-- 左下角首充悬浮 GIF 已下线：改为未充值玩家登录后首次进入弹窗提示（firstDepositPopupVisible），
		     保留结构备用，如需恢复取消注释即可
		<view v-if="showFirstDepositFloat" :class="['home-side-ad', 'home-side-ad--left', { 'is-collapsed': homeSideAdsCollapsed }]">
			<view class="home-side-ad-card" @tap="openFirstDepositActivity">
				<image class="home-side-ad-image" src="/static/homeAd/firstDeposit.gif" mode="aspectFit"></image>
			</view>
			<button class="home-side-ad-close" @tap.stop="dismissHomeSideAd('firstDeposit')">
				<uni-icons type="closeempty" size="15" color="#1c2a35"></uni-icons>
			</button>
		</view>
		-->

		<!--
			右侧悬浮的社交入口已改为页面内的 home-community 区块（banner 下方那张卡）。
			样式和 JS（homeSocialFloats / openHomeSocialFloat / dismissSocialFloat）都还在，
			需要恢复悬浮时取消下面的注释即可。

		<view
			v-if="homeSocialFloats.length"
			:class="['home-social-floats', { 'is-collapsed': homeSideAdsCollapsed }]"
		>
			<view
				v-for="item in homeSocialFloats"
				:key="item.key"
				class="home-social-float"
				@tap="openHomeSocialFloat(item)"
			>
				<image
					:class="['home-social-float-icon', { 'is-square': item.square }]"
					:src="item.icon"
					mode="aspectFit"
				></image>
				<button class="home-social-float-close" @tap.stop="dismissSocialFloat(item.key)">
					<uni-icons type="closeempty" size="11" color="#1c2a35"></uni-icons>
				</button>
			</view>
		</view>
		-->

		<view v-if="firstDepositPopupVisible" class="first-deposit-popup-mask" @tap="closeFirstDepositPopup">
			<view class="first-deposit-popup-wrap" @tap.stop>
				<view class="first-deposit-popup">
					<view class="first-deposit-popup-hero">
						<view class="first-deposit-popup-copy">
							<view class="first-deposit-popup-badge-row">
								<text class="first-deposit-popup-badge">{{ $t('home.firstDepositPopup.badge') }}</text>
								<button class="first-deposit-popup-detail" @tap="goFirstDepositDetail">
									{{ $t('home.firstDepositPopup.detail') }}
									<uni-icons type="right" size="13" color="currentColor"></uni-icons>
								</button>
							</view>
							<view class="first-deposit-popup-title-row">
								<text class="first-deposit-popup-title">{{ $t('home.firstDepositPopup.title') }}</text>
							</view>
							<text class="first-deposit-popup-desc">{{ $t('home.firstDepositPopup.desc') }}</text>
						</view>
						<image class="first-deposit-popup-image" src="/static/active/activity-gift-chest-transparent.webp" mode="aspectFit"></image>
					</view>
					<scroll-view
						v-if="firstDepositPopupTiers.length"
						scroll-y
						:show-scrollbar="false"
						class="first-deposit-tier-grid"
						:style="{ '--tier-viewport': firstDepositTierViewportHeight }"
					>
						<view class="first-deposit-tier-list">
							<view
								v-for="(tier, index) in firstDepositPopupTiers"
								:key="tier.deposit"
								:class="['first-deposit-tier-card', { 'is-even': index % 2 === 1, recommended: isFirstDepositTierSelected(tier), selected: isFirstDepositTierSelected(tier) }]"
								@tap="selectFirstDepositTier(tier)"
							>
								<text class="first-deposit-tier-label">{{ $t('home.firstDepositPopup.deposit') }}</text>
								<text class="first-deposit-tier-deposit">${{ formatFirstDepositAmount(tier.deposit) }}</text>
								<text class="first-deposit-tier-bonus">+ ${{ formatFirstDepositAmount(tier.bonus) }} {{ $t('home.firstDepositPopup.bonus') }}</text>
								<text v-if="tier.isRecommended" class="first-deposit-tier-recommended">{{ $t('home.firstDepositPopup.recommended') }}</text>
							</view>
						</view>
					</scroll-view>
					<button class="first-deposit-popup-action" @tap="goSelectedRecharge">
						{{ $t('home.firstDepositPopup.mobileAction', { bonus: formatFirstDepositAmount(selectedFirstDepositTier && selectedFirstDepositTier.bonus) }) }}
						<uni-icons type="arrow-right" size="17" color="currentColor"></uni-icons>
					</button>
				</view>
				<button class="first-deposit-popup-close" @tap="closeFirstDepositPopup">
					<uni-icons type="closeempty" size="25" color="var(--th-tx-strong)"></uni-icons>
				</button>
			</view>
		</view>

		<!-- 注册摇奖转盘：未登录 + 注册就送开启时自动弹一次，摇奖后缓存不再弹 -->
		<register-bonus-wheel
			v-if="showRegisterWheel"
			:reward-amount="registerBonusAmount"
			:head-amount="registerBonusHeadAmount"
			@claim="onRegisterWheelClaim"
			@close="onRegisterWheelClose"
		/>

		<home-drawer
			:visible="drawerVisible"
			:auth-session="authSession"
			:user-info="(authSession && authSession.userInfo) || {}"
			:route-enabled="!embedded"
			@close="closeDrawer"
			@tab-change="handleDrawerTabChange"
			@wallet-action="handleTopWalletNavigate"
			@session-updated="$emit('session-updated')"
		/>

		<!-- 红包雨活动弹层已移到活动页（点活动卡 id=15 触发），首页不再自动弹；
		     右下角那个悬浮挂件也收掉了，改成快捷入口里的第一格（倒计时挂在卡片上沿） -->

		<app-tabbar v-if="!embedded" :class="{ 'tab-nav-faded': quickSheetOpen }" :items="homeData.navItems" :current="activeTab" />
	</view>
</template>

<script>
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import HomeDrawer from '@/components/home-drawer/home-drawer.vue'
	import PwaInstallBanner from '@/components/pwa-install-banner/pwa-install-banner.vue'
	import siteConfig from '@/config/site.js'
	import { CURRENCY_SYMBOL, formatUserBalance, formatUserBalanceParts, isLoggedIn } from '@/utils/auth-storage.js'
	import { openLoginPage } from '@/utils/auth-navigation.js'
	import { refreshGlobalUserInfo } from '@/store/global-state.js'
	import { getPlayNotReadEmailNum } from '@/api/announcement.js'
	import { getBrandGameList, getGameBrandList, getGameLaunchUrl, getHomePopularGames, getGiftList } from '@/api/promotions.js'
	import { openLobbyGameFrame } from '@/utils/lobby-game-launch.js'
	import { loadHomeActivities as loadSharedHomeActivities } from '@/utils/home-activities.js'
	import { getLiveStream, queryPeriodWinSummary } from '@/api/draw-schedule.js'
	import { navigateAppTab, takeHomeActiveTab } from '@/utils/tab-navigation.js'
	import { requireLoginForTab } from '@/utils/auth-gate.js'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { openRecharge } from '@/utils/recharge-sheet.js'
	import { openCustomerChat, bindCustomerChatUnread } from '@/utils/customer-chat.js'
	import { buildFirstDepositPopupTiers, findEnabledFirstDepositActivity, saveActivityDetailContext, saveRechargePrefillAmount } from '@/utils/activity-detail-context.js'
	import { queryRedMoneyTime } from '@/api/red-money.js'
	import { queryChispazoCountdown } from '@/api/chispazo.js'
	import { formatHangCountdown, parseRedMoneyConfig, RED_MONEY_ACTIVITY_ID, resolveRedMoneySchedule } from '@/utils/money-rain.js'
	import { clearPendingFirstDepositPopup, hasDismissedFirstDepositPopup, hasPendingFirstDepositPopup, markFirstDepositPopupDismissed } from '@/utils/first-deposit-popup.js'
	import { appStore, subscribeGameBaseSet, subscribeGameBetConfig, getGameBetConfig as getCachedGameBetConfig, refreshGameBetConfig } from '@/store/app-store.js'
	import { buildSocialChannels, normalizeSocialUrl } from '@/utils/social-channels.js'
	import { attachPcHScroll } from '@/utils/pc-hscroll.js'
	import HomeNoticeBar from '@/components/home-notice-bar/home-notice-bar.vue'
	import HomeCommunity from '@/components/home-community/home-community.vue'
	import RegisterBonusWheel from './RegisterBonusWheel.vue'
	import { buildTrisWinFeed } from '@/mock/tris-win-feed.js'
	const LOBBY_BRAND_POSTERS = [
		{ key: 'jili', title: 'JILI', src: '/static/pipai/jili.avif' },
		{ key: 'fc', title: 'FC', src: '/static/pipai/fc.avif' },
		{ key: 'spribe', title: 'SPRIBE', src: '/static/pipai/spribe.png' },
		{ key: 'inout', title: 'INOUT', src: '/static/pipai/inout.png' },
		{ key: 'jdb', title: 'JDB', src: '/static/pipai/jdb.avif' },
		{ key: 'tada', title: 'TADA', src: '/static/pipai/tada.avif' },
		{ key: 'pg', title: 'PG', src: '/static/pipai/pg.png' },
		{ key: 'pp', title: 'PP', src: '/static/pipai/pp.avif' },
		{ key: 'hacksaw', title: 'HACKSAW', src: '/static/pipai/hacksaw.png' },
		{ key: 'wg', title: 'WG', src: '/static/pipai/wg.png' }
	]
	// 首页活动横幅：直接铺 static/home/huodong 下的运营图（888×390，图上已带文案/标题）。
	// 不额外叠标题和角标，换素材只需替换同名文件；新增一档往数组里加一项即可，顺序即展示顺序。
	// to 为空表示暂无对应落地页（点击无反应，靠 .is-static 关掉按压反馈）。
	const LOBBY_ACTIVITY_BANNERS = [
		// 首充（PRIMER DEPÓSITO）：转化优先级最高，放第一张
		{ id: 'first-deposit', src: '/static/home/huodong/c4fcbe43e56242d88bbf3dcd29751906.avif', to: '/activity/first-deposit' },
		{ id: 'check-in', src: '/static/home/huodong/11f2b84f0b354993a9ca011c289449db.avif', to: '/activity/sign-in?id=5' },
		{ id: 'vip-ascenso', src: '/static/home/huodong/51a0330faac04c63a06ade0a901e333c.avif', to: '/activity/vip' },
		{ id: 'vip-mensual', src: '/static/home/huodong/823cf991bcae4192bb42c56ec3108ff1.avif', to: '/activity/vip' },
		{ id: 'betting-wheel', src: '/static/home/huodong/6e26466a03974f1ba83bf9458f66a3a3.avif', to: '/activity/betting-wheel?id=19' },
		{ id: 'rescate', src: '/static/home/huodong/f09002412f5246718b0838743d635bb8.avif', to: '/activity/loss-relief' }
	]
	import {
		createInitialLiveBets,
		createRandomLiveBet,
		findLiveBetConfig,
		getNextLiveBetDelay,
		getRandomLiveBetUserName,
		normalizeLiveBetAmounts
	} from '@/utils/live-bet-generator.js'
	import {
		createNextJackpotAmount,
		fetchMockJackpotPool,
		formatJackpotAmount,
		getNextJackpotDelay
	} from '../jackpot-pool.js'

	const WIN_NOTICE_CACHE_KEY = 'homeWinNoticeMessages'
	const WIN_NOTICE_CACHE_TTL = 10 * 60 * 1000
	const HOME_ACTIVITY_CACHE_KEY = 'mobileHomeActivityList'
	// 注册就送活动固定 id（与 RegisterGiftActiveDetail / activity-switcher 保持一致）
	const REGISTER_BONUS_ACTIVITY_ID = 12
	// 注册摇奖转盘本地缓存：弹过/摇过就不再自动弹
	const REGISTER_BONUS_WHEEL_KEY = 'registerBonusWheelShown'
	/* 注册摇奖弹窗顶部「Hasta $X MXN」的展示口径（营销上限），与后台下发的真实奖励解耦：
	   只影响标题这一行；卷轴真奖格与「¡Ganaste! $X」仍按 rewardAmount，真实到账以后台为准。
	   100 更贴近真实奖励区间（后台当前 10），设 0 则回退成「头 = 真实奖励」。 */
	const REGISTER_BONUS_HEAD_AMOUNT = 100
	const HOME_ACTIVITY_CACHE_TTL = 10 * 60 * 1000
	const LOBBY_PAGE_SIZE = 12
	/* 首充弹窗总开关：false = 暂时下线（不自动弹、点入口也不弹），弹窗模板 / 样式 / 接口全部保留，
	   要恢复上线把这里改回 true 即可，别处不用动。 */
	const FIRST_DEPOSIT_POPUP_ENABLED = false
	/* 首页装饰动效节奏：每 7s 集中动 1.3s，其余 5.7s 所有装饰动画停摆。
	   常驻 infinite 动画会让浏览器一直以满刷新率合成（实测首页常驻占满约 44% CPU 单核），
	   这是「首页亮屏久了发烫」的主因；改成间歇后静止期实测回到 0%。 */
	const DECOR_BEAT_ON = 1300

	export default {
		name: 'MobileHome',
		components: {
			AppTabbar,
			HomeDrawer,
			PwaInstallBanner,
			HomeNoticeBar,
			HomeCommunity,
			RegisterBonusWheel
		},
		props: {
			homeData: {
				type: Object,
				required: true
			},
			authSession: {
				type: Object,
				default: () => ({
					token: '',
					userInfo: null
				})
			},
			embedded: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				activeTab: 'home',
				lobbyHeroIndex: 0,
				lobbyHeroHeight: '360rpx',
				lobbyHeroHeightReady: false,
				lobbyScrollInto: '',
				popularGameList: [],
				popularGamesLoading: false,
				// 封面加载失败（按 card.key 记）→ 退回文字占位
				lobbyCoverErrors: {},
				// 封面已加载的（按 card.key 记）→ 收掉转圈。图未到之前格子里转圈，不塌陷也不空着
				lobbyCoverLoaded: {},
				brandGameSections: [],
				brandGamesLoading: false,
				lobbyBrandCards: [],
				lobbyBrandPosters: LOBBY_BRAND_POSTERS,
				lobbyActivityBanners: LOBBY_ACTIVITY_BANNERS,
				lobbyBrandsLoading: false,
				activeLobbyBrand: 'hot',
				// 游戏分类行数据：取自品牌接口 blist 的 gameCategoryList（首个非空品牌）
				lobbyCategories: [],
				popularPage: 1,
				lobbyPages: {},
				// 每个分区独立记录「刚翻页的方向」，只让被翻的那一栏播入场动画
				lobbyPageFx: {},
				quickSheetOpen: false,
				// 页面可见性：锁屏/切后台时暂停所有定时器与动画，避免长时间空转发烫
				pageVisible: true,
				// 装饰动效「呼吸节奏」：每 7s（主时钟 tick % 7）只集中动 DECOR_BEAT_ON 毫秒，
				// 其余时间首页所有装饰动画都停摆（实测静止期 CPU 为 0），亮屏常亮不再发烫
				decorBeat: true,
				currentTime: Date.now(),
				// 首页 CHISPAZO 入口卡倒计时：复用 /chispazo/countdown，状态机同开奖历史页
				chisHomeBatchNo: '',
				chisHomeRemain: null,
				chisHomeDrawStatus: null,
				chisHomeResultNumbers: '',
				_chisHomeDeadline: 0,
				_chisHomeLoading: false,
				liveBetTimeNow: Date.now(),
				previousCountdownDisplay: [],
				liveBetTimer: null,
				liveBets: [],
				liveBetDetailVisible: false,
				activeLiveBet: null,
				winNoticeMessages: [],
				liveGameBetConfig: null,
				luckyNumbers: [],
				luckyMpResult: false,
				luckyRolling: false,
				luckyRollTimer: null,
				luckyRollStopTimer: null,
				resultRolling: false,
				resultRollNumbers: [],
				resultRollMp: false,
				resultRollTimer: null,
				resultRollStopTimer: null,
				jackpotTitle: '',
				jackpotAmountCents: 0,
				jackpotDisplayChars: [],
				jackpotDisplayText: '$0',
				jackpotChangingIndexes: [],
				jackpotTrend: 'up',
				jackpotDisplayRaw: null,
				jackpotAmountBump: false,
				jackpotAmountBumpTimer: null,
				jackpotParticipants: 38216,
				participantDisplayText: '0',
				participantChangingIndexes: [],
				participantTrend: 'up',
				participantDisplayRaw: null,
				participantAmountFade: false,
				participantAmountFadeTimer: null,
				participantDigitRollTimers: [],
				jackpotTimer: null,
				jackpotDigitRollTimers: [],
				drawerVisible: false,
				balanceRefreshing: false,
				topWalletOpen: false,
				firstDepositActivity: null,
				redMoneyOpen: false,				redMoneyRemain: null,
				redMoneyDeadline: 0,
				// 进行中：本场剩余秒数 + 起止时段（queryRedMoneyTime 的 endRemainSeconds/startTime/endTime）
				redMoneySessionRemain: null,
				redMoneySessionDeadline: 0,
				redMoneyStartTime: '',
				redMoneyEndTime: '',
				redMoneyTimeList: [],
				redMoneyServerOffset: 0,
				redMoneyTimer: null,
				redMoneyPollTimer: null,
				// 红包走秒：交给主时钟，只存截止时间与模式（session=进行中场 / next=下一场）
				redMoneyDeadline: 0,
				redMoneyTickMode: '',
				// 首页唯一的主时钟（1s），其余周期任务都挂在它上面
				homeClockTimer: null,
				homeSideAdDismissed: {
					firstDeposit: false
				},
				// 被单独关掉的社交渠道 key，见 homeSocialFloats
				dismissedSocialKeys: [],
				homeSideAdsCollapsed: false,
				homeSideAdRestoreTimer: null,
				// 回到顶部按钮：滚过首屏才显示
				homeBackTopVisible: false,
				// TRIS 中奖播报（热门游戏与品牌分区之间的滚动条）
				trisWinFeed: buildTrisWinFeed(12),
				firstDepositPopupVisible: false,
				firstDepositPopupDismissed: false,
				selectedFirstDepositDeposit: null,
				gameBaseSet: appStore.gameBaseSet,
				unsubscribeGameBaseSet: null,
				unsubscribeGameBetConfig: null,
				activeDrawName: '',
				drawStableStateMap: {},
				drawTabTouched: false,
				drawHubTabScrollLeft: 0,
				drawHubTabScrollIntoView: '',
				drawSlideDirection: 'next',
				currentResultExpanded: false,
				previousResultExpanded: false,
				periodWinSummaryMap: {},
				periodWinSummaryLoadingMap: {},
				periodWinSummaryRequestedMap: {},
				liveStreamUrl: '',
				unreadMessageCount: 0,
				customerChatUnread: false,
				registerBonusAmount: 0,
				showRegisterWheel: false
			}
		},
		watch: {
			authSession: {
				deep: true,
				handler(session, prev) {
					const nextToken = session && session.token
					const prevToken = prev && prev.token
					// 切页会换一份会话对象，未读数不用跟着重拉；只有登录态变了才查
					if (nextToken !== prevToken) {
						this.refreshUnreadMessageCount()
						if (nextToken) this.firstDepositPopupDismissed = false
					}
					if (hasPendingFirstDepositPopup() && !hasDismissedFirstDepositPopup() && nextToken && !this.firstDepositActivity) {
						this.loadHomeActivities({ forceRefresh: true })
						return
					}
					this.tryOpenFirstDepositPopupAfterAuth()
				}
			},
			'homeData.todayDraws': {
				immediate: true,
				handler(draws) {
					if (!Array.isArray(draws) || !draws.length) return
					this.rememberDrawStableStates(draws)
					const defaultDraw = this.getDefaultDrawSchedule(draws)
					if (!defaultDraw) return
					if (!this.drawTabTouched) {
						this.setActiveDrawName(defaultDraw.name, false)
						return
					}
					const exists = draws.some((draw) => draw.name === this.activeDrawName)
					if (!exists) {
						this.drawTabTouched = false
						this.setActiveDrawName(defaultDraw.name, false)
					}
				}
			},
			activeDrawResultKey: {
				immediate: true,
				handler(key) {
					if (!key) return
					this.handleActiveDrawResultSeen(key)
				}
			},
			activeJackpotAmountRaw: {
				immediate: true,
				handler(value, oldValue) {
					this.syncJackpotDisplay(value, oldValue)
				}
			},
			activeJoinCountRaw: {
				immediate: true,
				handler(value, oldValue) {
					this.syncParticipantDisplay(value, oldValue)
				}
			}
		},
		computed: {
			siteName() {
				return siteConfig.name
			},
			siteLogo() {
				return siteConfig.logo
			},
			isUserLoggedIn() {
				return isLoggedIn(this.authSession)
			},
			registerBonusVisible() {
				return !this.isUserLoggedIn && this.registerBonusAmount > 0
			},
			// 弹窗标题行的展示上限（见 REGISTER_BONUS_HEAD_AMOUNT）
			registerBonusHeadAmount() {
				return REGISTER_BONUS_HEAD_AMOUNT
			},
			registerBonusAmountText() {
				const amount = Number(this.registerBonusAmount) || 0
				return '$' + amount.toLocaleString('en-US', { maximumFractionDigits: 2 })
			},
			// 「游戏分类」行：优先用 blist 的 gameCategoryList，没有则退回固定五项（跳全部游戏）
			lobbyCategoryRow() {
				if (this.lobbyCategories && this.lobbyCategories.items && this.lobbyCategories.items.length) {
					return this.lobbyCategories.items
				}
				return [
					{ key: 'cat-slot', name: this.$t('home.lobby.catSlot'), categoryId: null, icon: '' },
					{ key: 'cat-live', name: this.$t('home.lobby.catLive'), categoryId: null, icon: '' },
					{ key: 'cat-lottery', name: this.$t('home.lobby.catLottery'), categoryId: null, icon: '' },
					{ key: 'cat-fishing', name: this.$t('home.lobby.catFishing'), categoryId: null, icon: '' },
					{ key: 'cat-other', name: this.$t('home.lobby.catOther'), categoryId: null, icon: '' }
				]
			},
			userBalanceText() {
				if (this.isUserLoggedIn) {
					return formatUserBalance(this.authSession.userInfo, CURRENCY_SYMBOL)
				}
				return this.homeData.user.balance
			},
			userBalanceParts() {
				return formatUserBalanceParts(this.authSession && this.authSession.userInfo)
			},
			/* 余额位数多（七位以上）时顶栏右侧会吃掉字标的宽度：把「+ Recargar」收成纯加号，
			   保证品牌字标不被压裁。常见五/六位余额仍显示完整 CTA。 */
			walletCompact() {
				const intPart = String((this.userBalanceParts && this.userBalanceParts.int) || '')
				return intPart.replace(/[^0-9]/g, '').length > 6
			},
			lobbyHeroSlides() {
				return (this.heroBanners || []).map((banner) => ({
					id: banner.id,
					kind: 'image',
					imageUrl: banner.imageUrl,
					linkUrl: banner.linkUrl,
					action: 'link'
				}))
			},
			heroBanners() {
				return [
					{
						id: 'static-banner-1',
						imageUrl: '/static/banner/mote.png',
						linkUrl: ''
					}
				]
			},
			lobbyPopularCards() {
				return this.popularGameList
			},
			trendScrollDuration() {
				const count = Math.max((this.popularGameList || []).length, 1)
				// 横卡比原来的竖版卡宽（396rpx/张 → 226rpx/张），系数同步放大，滚动速度观感不变
				return `${(count * 6.2).toFixed(1)}s`
			},
			// 中奖播报轨道：常驻匀速滚动的时长，按行数线性放大（每行约 3.2s），
			// 行数变化时速度观感不变。轨道里放两份数据，滚完一整份正好 -50%，循环无痕。
			trisWinScrollDuration() {
				const count = Math.max((this.trisWinFeed || []).length, 1)
				return `${(count * 3.2).toFixed(1)}s`
			},
			visiblePopularCards() {
				const cards = this.popularGameList || []
				const total = Math.max(1, Math.ceil(cards.length / LOBBY_PAGE_SIZE))
				const page = Math.min(Math.max(this.popularPage, 1), total)
				const start = (page - 1) * LOBBY_PAGE_SIZE
				return cards.slice(start, start + LOBBY_PAGE_SIZE)
			},
			lobbyBrandSections() {
				return this.brandGameSections
			},
			homeNoticeText() {
				const baseText = this.gameBaseSet && this.gameBaseSet.base && this.gameBaseSet.base.scroll_text
				const GAP = '\u3000\u3000\u3000\u3000'
				return [
					...(this.winNoticeMessages || []),
					String(baseText || '').trim()
				].filter(Boolean).join(GAP)
			},
			// 把标题里品牌名 TRIS 的末尾 S 拆出来，单独渲染成货币符号（呼应 TRIS logo 的 $ 造型）。
			// 按 TRIS 拆而不是按最后一个字符：三种语言的标题位置不同（西语在结尾、中文在开头）
			drawHubTitleParts() {
				const raw = String(this.$t('home.todayDraws') || '')
				const index = raw.lastIndexOf('TRIS')
				if (index === -1) return { before: raw, after: '', hasBrand: false }
				return { before: raw.slice(0, index + 3), after: raw.slice(index + 4), hasBrand: true }
			},
			// 开奖横幅上的赔率：取 gameBetConfig 里 Directa 5 的 prizeRate。
			// 用 findLiveBetConfig 而不是自己 find()，因为配置里有分组嵌套，它会递归找
			directa5RateText() {
				const config = findLiveBetConfig(this.liveGameBetConfig, 'DIRECTA_5')
				const rate = Number(config && config.prizeRate) || 0
				if (!rate) return ''
				return `$${rate.toLocaleString('en-US')} x $1`
			},
			drawHubPrizeText() {
				const config = findLiveBetConfig(this.liveGameBetConfig, 'DIRECTA_5')
				const rate = Number(config && config.prizeRate) || 0
				if (!rate) return ''
				return `$${rate.toLocaleString('en-US')}`
			},
			drawHubCountdownText() {
				if (this.activeDrawIsDrawing) return this.$t('home.drawHub.drawingLabel')
				if (this.activeDrawHasResult) return this.nextDrawClockText || '--:--'
				const parts = this.countdownDisplay || []
				if (!parts.length) return '--:--:--'
				return parts.map((item) => item.value).join(':')
			},
			drawBoardClockLabel() {
				if (this.activeDrawHasResult) return this.$t('home.drawHub.currentDraw')
				if (this.activeDrawIsDrawing) return this.$t('home.drawHub.drawingLabel')
				return this.$t('home.drawHub.nextIn')
			},
			drawHubBoard() {
				if (this.activeDrawHasResult && this.activeDrawDisplayNumbers.length) {
					return {
						kind: 'current',
						numbers: this.activeDrawDisplayNumbers,
						mp: this.activeDrawDisplayMp,
						rolling: this.resultRolling
					}
				}
				const previous = this.activePreviousResult && this.activePreviousResult.numbers
				if (Array.isArray(previous) && previous.length) {
					return {
						kind: 'previous',
						numbers: previous,
						mp: this.activePreviousResult.mpResult,
						rolling: false
					}
				}
				if (Array.isArray(this.luckyNumbers) && this.luckyNumbers.length) {
					return {
						kind: 'lucky',
						numbers: this.luckyNumbers,
						mp: this.luckyMpResult,
						rolling: this.luckyRolling
					}
				}
				return { kind: 'empty', numbers: ['-', '-', '-', '-', '-'], mp: null, rolling: false }
			},
			telegramSupportUrl() {
				return String(this.gameBaseSet && this.gameBaseSet.base && this.gameBaseSet.base.telegram_server || '').trim()
			},
			// 轮播图左下角的 Telegram 入口：后台配了 telegram_server 才显示，链接补全成 t.me
			heroTelegramLink() {
				return this.telegramSupportUrl ? normalizeSocialUrl('telegram', this.telegramSupportUrl) : ''
			},
			whatsappSupportUrl() {
				return String(this.gameBaseSet && this.gameBaseSet.base && this.gameBaseSet.base.whatsapp_server || '').trim()
			},
			// 轮播图右下角的 WhatsApp 入口：后台配了 whatsapp_server 才显示，链接补全成 wa.me
			heroWhatsappLink() {
				return this.whatsappSupportUrl ? normalizeSocialUrl('whatsapp', this.whatsappSupportUrl) : ''
			},
			showFirstDepositFloat() {
				return !!this.firstDepositActivity && !this.homeSideAdDismissed.firstDeposit
			},
			// queryRedMoneyTime：remainSeconds > 0 = 距下一场开始；= 0 = 当前场次进行中；null = 无场次
			redMoneyRunning() {
				return this.redMoneyOpen && this.redMoneyRemain === 0
			},
			redMoneyLiveText() {
				if (!this.redMoneyRunning) return ''
				const label = this.$t('redMoneyActivity.runningTag')
				const left = Number(this.redMoneySessionRemain)
				if (!Number.isFinite(left) || left <= 0) return label
				return `${label} ${formatHangCountdown(left)}`
			},
			redMoneyCountdownText() {
				if (!this.redMoneyOpen || this.redMoneyRunning || this.redMoneyRemain == null) return ''
				return formatHangCountdown(this.redMoneyRemain)
			},
			homeSocialFloats() {
				// 每个渠道能被单独关掉，所以用一个 key 列表记，不走 homeSideAdDismissed
				// 那种固定字段 —— 渠道表是可扩展的，写死字段名以后加渠道又得改这里
				return buildSocialChannels(this.gameBaseSet && this.gameBaseSet.base)
					.filter((item) => this.dismissedSocialKeys.indexOf(item.key) === -1)
			},
			firstDepositPopupTiers() {
				return buildFirstDepositPopupTiers(this.firstDepositActivity).map((tier, index) => ({
					...tier,
					isRecommended: index === 0
				}))
			},
			firstDepositTierViewportHeight() {
				const visibleCount = Math.min(5, this.firstDepositPopupTiers.length)
				if (!visibleCount) return '0px'
				const cardHeight = 78
				const gap = 8
				const topInset = 14
				const bottomInset = 8
				const total = visibleCount * cardHeight + Math.max(0, visibleCount - 1) * gap + topInset + bottomInset
				// 内联 style 不走构建期的 rpx→vw 转换，直接写 "Nrpx" 是非法值会让 max-height 整条失效（列表无法滚动），
				// 这里用 calc + vw 等价换算（1rpx = 100vw / 750）
				return `calc(${total} * 100vw / 750)`
			},
			recommendedFirstDepositTier() {
				return this.firstDepositPopupTiers.find((item) => item.isRecommended) || null
			},
			selectedFirstDepositTier() {
				const selected = Number(this.selectedFirstDepositDeposit)
				return this.firstDepositPopupTiers.find((item) => Number(item.deposit) === selected) || this.recommendedFirstDepositTier
			},
			drawHubSchedules() {
				return Array.isArray(this.homeData.todayDraws) ? this.homeData.todayDraws : []
			},
			activeDrawSchedule() {
				const draws = this.drawHubSchedules
				const found = draws.find((draw) => draw.name === this.activeDrawName)
				const nextDraw = this.homeData.nextDraw || {}
				return found || draws.find((draw) => draw.name === nextDraw.name) || nextDraw
			},
			activeJackpotAmountRaw() {
				const raw = this.activeDrawSchedule && this.activeDrawSchedule.jackpotAmount != null
					? this.activeDrawSchedule.jackpotAmount
					: (this.homeData.jackpot && this.homeData.jackpot.rawAmount)
				const amount = Number(raw)
				return Number.isFinite(amount) ? amount : null
			},
			activeJoinCountRaw() {
				const raw = this.activeDrawSchedule && this.activeDrawSchedule.todayJoinCount != null
					? this.activeDrawSchedule.todayJoinCount
					: ((this.homeData.jackpot && this.homeData.jackpot.todayJoinCount) || this.jackpotParticipants)
				const count = Number(raw)
				return Number.isFinite(count) ? count : 0
			},
			activePreviousResult() {
				return {
					numbers: [],
					...(this.homeData.previousResult || {}),
					...(this.activeDrawSchedule.previousResult || {})
				}
			},
			activeDrawCurrentNumbers() {
				const numbers = this.activeDrawSchedule && this.activeDrawSchedule.resultNumbers
				if (Array.isArray(numbers) && numbers.length) return numbers
				const cached = this.getDrawStableState(this.activeDrawSchedule)
				return cached && Array.isArray(cached.resultNumbers) ? cached.resultNumbers : []
			},
			activeDrawCurrentMp() {
				const draw = this.activeDrawSchedule || {}
				if (Array.isArray(draw.resultNumbers) && draw.resultNumbers.length) {
					return Boolean(draw.resultMp)
				}
				const cached = this.getDrawStableState(draw)
				return cached && cached.hasResult ? Boolean(cached.resultMp) : Boolean(draw.resultMp)
			},
			activeCurrentResultStats() {
				const draw = this.activeDrawSchedule || {}
				const summary = this.getCachedPeriodWinSummary(draw.issueNo)
				return {
					winCount: summary ? summary.winnerCount : draw.winCount,
					winAmount: summary ? summary.winAmount : draw.winAmount
				}
			},
			activePreviousResultStats() {
				const previous = this.activePreviousResult || {}
				const summary = this.getCachedPeriodWinSummary(previous.issueNo)
				return {
					winCount: summary ? summary.winnerCount : previous.winCount,
					winAmount: summary ? summary.winAmount : previous.winAmount
				}
			},
			activeDrawDisplayNumbers() {
				return this.resultRolling ? this.resultRollNumbers : this.activeDrawCurrentNumbers
			},
			activeDrawDisplayMp() {
				return this.resultRolling ? this.resultRollMp : this.activeDrawCurrentMp
			},
			activeDrawHasResult() {
				const cached = this.getDrawStableState(this.activeDrawSchedule)
				return this.activeDrawCurrentNumbers.length > 0 ||
					!!(this.activeDrawSchedule && this.activeDrawSchedule.hasCurrentResult) ||
					!!(cached && cached.hasResult)
			},
			activeDrawStatusTitle() {
				if (this.activeDrawHasResult) return this.$t('home.currentDraw')
				if (this.activeDrawIsDrawing) return this.$t('home.drawingNow')
				return this.$t('home.nextDrawShort')
			},
			activeDrawResultKey() {
				if (!this.activeDrawHasResult) return ''
				const draw = this.activeDrawSchedule || {}
				const issue = draw.issueNo || draw.periodNo || ''
				const name = draw.name || ''
				return [name, issue, this.activeDrawCurrentNumbers.join(''), this.activeDrawCurrentMp ? '1' : '0']
					.filter(Boolean)
					.join(':')
			},
			activeDrawIsDrawing() {
				if (this.activeDrawHasResult) return false
				const draw = this.activeDrawSchedule || {}
				const cached = this.getDrawStableState(draw)
				return this.isDrawDrawingState(draw) || !!(cached && cached.isDrawing)
			},
			countdownDisplay() {
				const nextDraw = this.activeDrawSchedule
				if (!nextDraw || !nextDraw.nextDrawTime) return []

				const diff = nextDraw.nextDrawTime - this.currentTime
				if (diff <= 0) {
					return [
						{ label: this.$t('home.hours') || 'HORAS', value: '00' },
						{ label: this.$t('home.minutes') || 'MIN', value: '00' },
						{ label: this.$t('home.seconds') || 'SEG', value: '00' }
					]
				}

				const hours = Math.floor(diff / (1000 * 60 * 60))
				const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
				const seconds = Math.floor((diff % (1000 * 60)) / 1000)

				return [
					{ label: this.$t('home.hours') || 'HORAS', value: hours.toString().padStart(2, '0') },
					{ label: this.$t('home.minutes') || 'MIN', value: minutes.toString().padStart(2, '0') },
					{ label: this.$t('home.seconds') || 'SEG', value: seconds.toString().padStart(2, '0') }
				]
			},
			trisCountdownText() {
				const parts = this.countdownDisplay || []
				if (!parts.length) return ''
				if (this.activeDrawIsDrawing || parts.every((item) => item.value === '00')) {
					return this.$t('home.drawingNow')
				}
				return parts.map((item) => item.value).join(':')
			},
			// CHISPAZO 入口卡：倒计时 → 摇奖中 → 开奖号码，和开奖历史页同一套状态机
			chisHomeHasResult() {
				return Number(this.chisHomeDrawStatus) === 1 && String(this.chisHomeResultNumbers || '').trim().length > 0
			},
			chisHomeIsDrawing() {
				return this.chisHomeRemain === 0 && !this.chisHomeHasResult && !!this.chisHomeBatchNo
			},
			chisHomeCountdownText() {
				if (this.chisHomeIsDrawing) return this.$t('hispazoo.drawingTitle')
				if (this.chisHomeHasResult) return this.$t('hispazoo.resultTitle')
				if (this.chisHomeRemain == null || this.chisHomeRemain <= 0) return ''
				const total = Math.max(0, Math.floor(Number(this.chisHomeRemain) || 0))
				const pad = (n) => String(n).padStart(2, '0')
				return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`
			},
			drawStatusText() {
				const status = Number(this.activeDrawSchedule.drawStatus)
				if (status === 0) return this.$t('home.waitDraw')
				if (status === 1) return this.$t('home.selling')
				if (status === 2) return this.$t('home.closed')
				if (status === 3) return this.$t('home.drawing')
				return ''
			},
			isLiveDrawing() {
				return Number(this.activeDrawSchedule.drawStatus) === 3
			},
			todayDrawCount() {
				return this.drawHubSchedules.length
			},
			drawHubTabs() {
				return this.drawHubSchedules
			},
			drawSlideClass() {
				return this.drawSlideDirection === 'prev' ? 'is-slide-prev' : 'is-slide-next'
			},
			nextDrawClockText() {
				if (this.activeDrawSchedule && this.activeDrawSchedule.time) return this.activeDrawSchedule.time
				const text = this.nextDrawTimeText || ''
				return text.split(/\s+/).pop() || ''
			},
			nextDrawTimeText() {
				const nextDraw = this.activeDrawSchedule
				if (!nextDraw || !nextDraw.nextDrawTime) return ''

				const date = new Date(nextDraw.nextDrawTime)
				const hours = date.getHours()
				const minutes = date.getMinutes().toString().padStart(2, '0')
				const timeStr = `${hours.toString().padStart(2, '0')}:${minutes}`

				let periodKey = ''
				if (hours >= 0 && hours < 6) periodKey = 'earlyMorning'
				else if (hours >= 6 && hours < 12) periodKey = 'morning'
				else if (hours >= 12 && hours < 14) periodKey = 'noon'
				else if (hours >= 14 && hours < 18) periodKey = 'afternoon'
				else periodKey = 'tonight'

				const period = this.$t(`home.timePeriods.${periodKey}`)
				return `${period} ${timeStr}`
			},
			howToPlaySteps() {
				this.__localeVersion
				return [
					{
						key: 'mode',
						step: '1',
						title: this.$t('home.howToPlaySteps.mode.title'),
						desc: this.$t('home.howToPlaySteps.mode.desc')
					},
					{
						key: 'numbers',
						step: '2',
						title: this.$t('home.howToPlaySteps.numbers.title'),
						desc: this.$t('home.howToPlaySteps.numbers.desc')
					},
					{
						key: 'bet',
						step: '3',
						title: this.$t('home.howToPlaySteps.bet.title'),
						desc: this.$t('home.howToPlaySteps.bet.desc')
					},
					{
						key: 'win',
						step: '4',
						title: this.$t('home.howToPlaySteps.win.title'),
						desc: this.$t('home.howToPlaySteps.win.desc')
					}
				]
			},
			liveBetItems() {
				return this.liveBets.map((bet, index) => {
					const userName = bet.userName || ''
					return {
						...bet,
						maskedUserName: this.maskUserName(userName),
						avatar: userName.slice(0, 1).toUpperCase() || `${index + 1}`,
						timeAgo: this.formatLiveBetTime(bet.createdAt)
					}
				})
			},
			jackpotParticipantsText() {
				const count = this.activeDrawSchedule && this.activeDrawSchedule.todayJoinCount != null
					? this.activeDrawSchedule.todayJoinCount
					: ((this.homeData.jackpot && this.homeData.jackpot.todayJoinCount) || this.jackpotParticipants || 0)
				return Number(count || 0).toLocaleString('en-US')
			},
			jackpotAmountText() {
				return this.jackpotDisplayChars.length
					? this.jackpotDisplayChars.join('')
					: this.getActiveJackpotAmountText()
			},

		},
		mounted() {
			this._homeActive = true
			this.startGameBaseSetSubscription()
			this.startGameBetConfigSubscription()
			this.applyPendingActiveTab()
			this.loadLiveGameBetConfig()
			this.loadHomeLiveStream()
			this.loadHomeActivities()
			this.loadRegisterBonusActivity()

			this.initWinNoticeMessages()
			this.initLuckyNumbers()
			uni.$on('messages:updated', this.refreshUnreadMessageCount)
			this.offCustomerUnread = bindCustomerChatUnread((unread) => { this.customerChatUnread = unread })
			this.previousCountdownDisplay = this.cloneCountdownDisplay()
			// 首页只留一个 1s 主时钟：TRIS/CHISPAZO 倒计时、红包场次、热门在线人数、
			// 下注时长、装饰节拍全部由它按整秒分频驱动，不再各起一个 setInterval
			this.startHomeClock()
			this.loadPopularGames()
			this.loadBrandGames()
			this.loadLobbyBrands()
			this.$nextTick(() => this.bindLobbyBrandSpy())
			this.loadRedMoneyTime()
			// 品牌分类栏 + 快捷入口都要支持 PC 滚轮/拖拽横滑
			this._unbindBrandHScroll = attachPcHScroll(this, '.lobby-brand-scroll, .lobby-quick-card, .lobby-act-card')
			this.bindActCardSettle()
			// 锁屏/切后台时 document.hidden 置真：暂停定时器与动画，回来再恢复
			// （keep-alive 的 deactivated 只在切 tab 时触发，锁屏不会走，必须单独监听）
			this._onVisibilityChange = this.handleVisibilityChange.bind(this)
			if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this._onVisibilityChange)
			// keep-alive 组件首次挂载后 activated 会紧跟着触发一次，数据在上面已经拉过，
			// 标记一下让首次 activated 跳过，避免同一批接口（pg2/ng2/drawSchedule 等）连发两遍
			this._skipFirstActivate = true
		},
		activated() {
			this._homeActive = true
			this.pageVisible = true
			this.$nextTick(() => this.bindLobbyBrandSpy())
			this.refreshUnreadMessageCount()
			// keep-alive 切走时 stopHomeClock 已清掉，切回必须重新拉起，否则倒计时不走秒
			this.startHomeClock()
			this.tryOpenFirstDepositPopupAfterAuth()
			if (this._skipFirstActivate) {
				this._skipFirstActivate = false
				return
			}
			this.loadRedMoneyTime()
			this.loadPopularGames()
			this.loadBrandGames()
			this.loadLobbyBrands()
			if (!this._unbindBrandHScroll) this._unbindBrandHScroll = attachPcHScroll(this, '.lobby-brand-scroll, .lobby-quick-card, .lobby-act-card')
			this.bindActCardSettle()
		},
		deactivated() {
			this._homeActive = false
			this.pauseHomeRuntime()
		},
		beforeDestroy() {
			this.unbindLobbyBrandSpy()
			this.unbindActCardSettle()
			if (this._unbindBrandHScroll) this._unbindBrandHScroll()
			this._unbindBrandHScroll = null
			this.stopHomeSideAdRestoreTimer()
			this.stopHomeClock()
			this.stopLiveBetFeed()
			this.stopLuckyRoll()
			this.stopResultRoll()
			this.stopMetricDigitRoll('jackpotDigitRollTimers')
			this.stopMetricDigitRoll('participantDigitRollTimers')
			this.stopMetricTextEffects()
			// this.stopJackpotPool()
			this.stopGameBaseSetSubscription()
			this.stopGameBetConfigSubscription()
			if (this._onVisibilityChange && typeof document !== 'undefined') document.removeEventListener('visibilitychange', this._onVisibilityChange)
			uni.$off('messages:updated', this.refreshUnreadMessageCount)
			if (this.offCustomerUnread) this.offCustomerUnread()
		},
		beforeUnmount() {
			this.unbindLobbyBrandSpy()
			this.unbindActCardSettle()
			if (this._unbindBrandHScroll) this._unbindBrandHScroll()
			this._unbindBrandHScroll = null
			this.stopHomeSideAdRestoreTimer()
			this.stopHomeClock()
			this.stopLiveBetFeed()
			this.stopLuckyRoll()
			this.stopResultRoll()
			this.stopMetricDigitRoll('jackpotDigitRollTimers')
			this.stopMetricDigitRoll('participantDigitRollTimers')
			this.stopMetricTextEffects()
			// this.stopJackpotPool()
			this.stopGameBaseSetSubscription()
			this.stopGameBetConfigSubscription()
			if (this._onVisibilityChange && typeof document !== 'undefined') document.removeEventListener('visibilitychange', this._onVisibilityChange)
			if (this.offCustomerUnread) this.offCustomerUnread()
		},
		methods: {
			/* ── 后台/锁屏性能保护 ──
			   keep-alive 的 deactivated 只在切 tab 时触发；锁屏、切到别的 App 不会触发，
			   此时若无差别跑 2 个 1s 定时器 + 在线轮询 + 20 个 infinite 动画，长时间就会发烫。
			   统一在这里暂停/恢复，并用 .is-page-hidden 让 CSS 动画同步停摆。 */
			handleVisibilityChange() {
				if (typeof document === 'undefined') return
				// 首页不在前台 tab（已 deactivated）时交给 activated 统一恢复，别在这里抢跑
				if (!this._homeActive) return
				if (document.hidden) this.pauseHomeRuntime()
				else this.resumeHomeRuntime()
			},
			pauseHomeRuntime() {
				if (!this.pageVisible) return
				this.pageVisible = false
				this.stopHomeClock()
			},
			resumeHomeRuntime() {
				if (this.pageVisible || !this._homeActive) return
				this.pageVisible = true
				this.startHomeClock()
				this.loadRedMoneyTime()
			},
			/* ── 装饰动效「呼吸节奏」 ──
			   .is-decor-beat 存在时：轮盘/签到角标/红点光圈/声波各自动一次；
			   其余时间这些装饰动画同时停摆（公告栏跑马灯、中奖播报是常驻滚动，不参与节拍）。
			   拍子由主时钟 tick % 7 触发，这里只负责「这一拍持续多久」。 */
			runDecorBeat() {
				if (!this.pageVisible) return
				this.decorBeat = true
				clearTimeout(this._decorBeatOffTimer)
				this._decorBeatOffTimer = setTimeout(() => { this.decorBeat = false }, DECOR_BEAT_ON)
			},
			stopDecorBeat() {
				clearTimeout(this._decorBeatOffTimer)
				this._decorBeatOffTimer = null
				this.decorBeat = false
			},
			// 快捷选号的玩法弹层开合：隐藏底部导航防遮挡（embedded 场景转发给 index.vue 的 tabbar）
			onQuickSheetChange(open) {
				this.quickSheetOpen = !!open
				this.$emit('quick-sheet-change', this.quickSheetOpen)
			},
			loadHomeLiveStream() {
				getLiveStream()
					.then((data) => {
						this.liveStreamUrl = String(data || '').trim()
					})
					.catch(() => {
						this.liveStreamUrl = ''
					})
			},
			openOfficialLiveStream() {
				const target = String(this.liveStreamUrl || '').trim()
				if (!target) return

				// #ifdef H5
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(target, '_blank', 'noopener,noreferrer')
					return
				}
				// #endif

				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(target)
					return
				}
				// #endif

				uni.setClipboardData({ data: target })
			},
			handleHomeScroll(event) {
				// scroll-view 的 scroll 事件带 detail.scrollTop（H5 落在内层 .uni-scroll-view 上）
				const scrollTop = Number(event && event.detail && event.detail.scrollTop)
				if (Number.isFinite(scrollTop)) {
					// 520 约等于首屏（顶栏 + 轮播 + 快捷入口）；刚进页面别让按钮悬在那儿
					const visible = scrollTop > 520
					if (visible !== this.homeBackTopVisible) this.homeBackTopVisible = visible
				}
				this.homeSideAdsCollapsed = true
				this.stopHomeSideAdRestoreTimer()
				this.homeSideAdRestoreTimer = setTimeout(() => {
					this.homeSideAdsCollapsed = false
					this.homeSideAdRestoreTimer = null
				}, 1000)
			},
			// 回到顶部：直接滚真正溢出的那一层，和 scrollHomeToAnchor 同一套找法
			scrollHomeToTop() {
				if (typeof document === 'undefined') return
				const host = this.$el && this.$el.querySelector ? this.$el.querySelector('.content-scroll') : null
				if (!host) return
				const candidates = [host].concat(Array.from(host.querySelectorAll('.uni-scroll-view')))
				let scroller = null
				candidates.forEach((node) => {
					if (node.scrollHeight > node.clientHeight + 2) scroller = node
				})
				if (!scroller) return
				scroller.scrollTo({ top: 0, behavior: 'smooth' })
				this.homeBackTopVisible = false
			},
			stopHomeSideAdRestoreTimer() {
				if (this.homeSideAdRestoreTimer) {
					clearTimeout(this.homeSideAdRestoreTimer)
					this.homeSideAdRestoreTimer = null
				}
			},
			readCachedHomeActivities() {
				try {
					const cached = uni.getStorageSync(HOME_ACTIVITY_CACHE_KEY)
					if (!cached || !Array.isArray(cached.list)) return null
					return Date.now() - Number(cached.createdAt || 0) < HOME_ACTIVITY_CACHE_TTL ? cached.list : null
				} catch (error) {
					return null
				}
			},
			cacheHomeActivities(list) {
				try {
					uni.setStorageSync(HOME_ACTIVITY_CACHE_KEY, {
						createdAt: Date.now(),
						list
					})
				} catch (error) {}
			},
			extractActivityList(data) {
				if (Array.isArray(data)) return data
				if (!data || typeof data !== 'object') return []
				if (Array.isArray(data.data)) return data.data
				if (Array.isArray(data.records)) return data.records
				if (Array.isArray(data.list)) return data.list
				return []
			},
			applyHomeActivities(list) {
				this.firstDepositActivity = findEnabledFirstDepositActivity(list)
				// 红包雨场次配置跟首充活动同一份列表，顺手取出来算「进行中」的本场剩余时间
				const redMoneyRow = this.extractActivityList(list).find((row) => (
					Number(row && row.id) === Number(RED_MONEY_ACTIVITY_ID)
				))
				this.redMoneyTimeList = parseRedMoneyConfig(redMoneyRow && redMoneyRow.params).timeList
				this.syncRedMoneySession()
				this.$nextTick(() => this.tryOpenFirstDepositPopupAfterAuth())
			},
			loadHomeActivities(options = {}) {
				const requestOptions = hasPendingFirstDepositPopup()
					? { ...options, forceRefresh: true }
					: options
				loadSharedHomeActivities(requestOptions)
					.then((list) => {
						this.applyHomeActivities(list)
					})
					.catch(() => {
						this.firstDepositActivity = null
					})
			},
			dismissHomeSideAd(key) {
				if (Object.prototype.hasOwnProperty.call(this.homeSideAdDismissed, key)) {
					this.homeSideAdDismissed[key] = true
				}
			},
			loadRedMoneyTime() {
				if (this._redMoneyLoading) return
				this._redMoneyLoading = true
				queryRedMoneyTime()
					.then((data) => {
						this.applyRedMoneyTime(data)
					})
					.catch(() => {
						this.redMoneyOpen = false
						this.redMoneyRemain = null
						this.redMoneySessionRemain = null
						this.redMoneySessionDeadline = 0
						this.stopRedMoneyClock()
					})
					.finally(() => {
						this._redMoneyLoading = false
					})
			},
			applyRedMoneyTime(data) {
				// 场次时间以服务器时钟为准，手机时间不准时也能算对场次
				const nowText = data && data.nowTime ? String(data.nowTime).trim() : ''
				const parsed = nowText ? new Date(nowText.replace(/-/g, '/')) : null
				if (parsed && !Number.isNaN(parsed.getTime())) {
					this.redMoneyServerOffset = parsed.getTime() - Date.now()
				}
				// 进行中场次的剩余秒数 / 时段由后端直接给（不在进行中时均为空）
				const endRaw = data && data.endRemainSeconds
				const endRemain = endRaw === null || endRaw === undefined || endRaw === '' ? null : Number(endRaw)
				this.redMoneyStartTime = String((data && data.startTime) || '')
				this.redMoneyEndTime = String((data && data.endTime) || '')

				const raw = data && data.remainSeconds
				const seconds = raw === null || raw === undefined || raw === '' ? null : Number(raw)
				if (!Number.isFinite(seconds) || seconds < 0) {
					// 没有场次：remainSeconds 为空
					this.redMoneyOpen = false
					this.redMoneyRemain = null
					this.redMoneySessionRemain = null
					this.redMoneySessionDeadline = 0
					this.redMoneyStartTime = ''
					this.redMoneyEndTime = ''
					this.stopRedMoneyClock()
					return
				}
				this.redMoneyOpen = true
				this.redMoneyRemain = Math.floor(seconds)
				this.stopRedMoneyClock()
				const running = seconds <= 0
				if (running) {
					// 进行中：优先用接口 endRemainSeconds；后端没给时回退活动配置反算
					let left = Number.isFinite(endRemain) && endRemain >= 0 ? Math.floor(endRemain) : null
					if (left == null) {
						this.syncRedMoneySession()
						left = this.redMoneySessionRemain
					}
					if (!Number.isFinite(left)) {
						// 两端都拿不到本场剩余：只显示「进行中」，定时回接口
						this.redMoneySessionRemain = null
						this.redMoneySessionDeadline = 0
						this.scheduleRedMoneyRefresh(15000)
						return
					}
					this.redMoneySessionRemain = left
					this.redMoneySessionDeadline = Date.now() + left * 1000
					// 走秒交给首页主时钟（tickRedMoneyClock），这里只记截止时间与模式
					this.redMoneyDeadline = this.redMoneySessionDeadline
					this.redMoneyTickMode = 'session'
					return
				}
				// 非进行中：倒数到下一场开始，归零后回接口切到「进行中」
				this.redMoneySessionRemain = null
				this.redMoneySessionDeadline = 0
				this.redMoneyDeadline = Date.now() + seconds * 1000
				this.redMoneyTickMode = 'next'
			},
			// 用首页已有的活动配置 + 服务器时钟，算出当前场（若有）还剩多少秒。
			// 只在接口没给本场剩余（deadline 为 0）时兜底，避免覆盖 queryRedMoneyTime 的 endRemainSeconds
			syncRedMoneySession() {
				if (this.redMoneySessionDeadline) return
				const schedule = resolveRedMoneySchedule(this.redMoneyTimeList, Date.now() + this.redMoneyServerOffset)
				const period = schedule.period
				if (!period || !this.redMoneyOpen || this.redMoneyRemain !== 0) {
					this.redMoneySessionRemain = null
					this.redMoneySessionDeadline = 0
					return
				}
				this.redMoneySessionRemain = period.remainSeconds
				this.redMoneySessionDeadline = Date.now() + period.remainSeconds * 1000
			},
			// 红包场次走秒：主时钟每秒调一次，归零后立刻回接口拿下一场状态
			tickRedMoneyClock() {
				if (!this.redMoneyDeadline || !this.redMoneyTickMode) return
				const left = Math.max(0, Math.ceil((this.redMoneyDeadline - Date.now()) / 1000))
				if (this.redMoneyTickMode === 'session') this.redMoneySessionRemain = left
				else this.redMoneyRemain = left
				if (left > 0) return
				this.stopRedMoneyClock()
				this.loadRedMoneyTime()
			},
			scheduleRedMoneyRefresh(delay) {
				if (this.redMoneyPollTimer) clearTimeout(this.redMoneyPollTimer)
				this.redMoneyPollTimer = setTimeout(() => {
					this.redMoneyPollTimer = null
					this.loadRedMoneyTime()
				}, delay)
			},
			stopRedMoneyClock() {
				if (this.redMoneyTimer) {
					clearInterval(this.redMoneyTimer)
					this.redMoneyTimer = null
				}
				if (this.redMoneyPollTimer) {
					clearTimeout(this.redMoneyPollTimer)
					this.redMoneyPollTimer = null
				}
				this.redMoneyDeadline = 0
				this.redMoneyTickMode = ''
			},
			openRedMoneyActivity() {
				navigateToWithProgress({ url: '/activity/red-money' })
			},
			openFirstDepositActivity() {
				if (!FIRST_DEPOSIT_POPUP_ENABLED) return
				if (!this.firstDepositActivity) return
				this.selectedFirstDepositDeposit = Number(this.recommendedFirstDepositTier && this.recommendedFirstDepositTier.deposit) || null
				this.firstDepositPopupVisible = true
			},
			tryOpenFirstDepositPopupAfterAuth() {
				if (!FIRST_DEPOSIT_POPUP_ENABLED) {
					// 开关关着时顺手清掉「登录后待弹」标记，免得下次开回来立刻对老用户补弹
					clearPendingFirstDepositPopup()
					return
				}
				if (hasDismissedFirstDepositPopup()) {
					clearPendingFirstDepositPopup()
					return
				}
				if (this.firstDepositPopupDismissed || this.firstDepositPopupVisible) return
				const session = this.authSession || {}
				if (!session.token) return
				const userInfo = session.userInfo || {}
				const rawDepositNum = userInfo.deposit_num != null ? userInfo.deposit_num : userInfo.depositNum
				// 充值次数还没到，先留着，等用户信息回来再弹，不要把待弹标记清掉
				if (rawDepositNum === null || rawDepositNum === undefined || rawDepositNum === '') return
				const depositNum = Number(rawDepositNum)
				if (!Number.isFinite(depositNum) || depositNum !== 0) {
					clearPendingFirstDepositPopup()
					return
				}
				if (!this.firstDepositActivity) return
				clearPendingFirstDepositPopup()
				this.selectedFirstDepositDeposit = Number(this.recommendedFirstDepositTier && this.recommendedFirstDepositTier.deposit) || null
				this.firstDepositPopupVisible = true
			},
			closeFirstDepositPopup() {
				markFirstDepositPopupDismissed()
				clearPendingFirstDepositPopup()
				this.firstDepositPopupDismissed = true
				this.firstDepositPopupVisible = false
			},
			goFirstDepositDetail() {
				if (!this.firstDepositActivity) return
				this.firstDepositPopupVisible = false
				saveActivityDetailContext('first-deposit', this.firstDepositActivity)
				navigateToWithProgress({ url: '/activity/first-deposit' })
			},
			selectFirstDepositTier(tier) {
				if (!tier) return
				this.selectedFirstDepositDeposit = Number(tier.deposit)
			},
			isFirstDepositTierSelected(tier) {
				return !!tier && !!this.selectedFirstDepositTier && Number(tier.deposit) === Number(this.selectedFirstDepositTier.deposit)
			},
			goSelectedRecharge() {
				const tier = this.selectedFirstDepositTier
				if (!tier) {
					this.goFirstDepositDetail()
					return
				}
				this.firstDepositPopupVisible = false
				saveRechargePrefillAmount(tier.deposit)
				openRecharge()
			},
			formatFirstDepositAmount(value) {
				const amount = Number(value || 0)
				return amount.toLocaleString('en-US', {
					minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
			},
			openTelegramSupport() {
				const rawUrl = this.telegramSupportUrl
				if (!rawUrl) return
				const url = /^https?:\/\//i.test(rawUrl)
					? rawUrl
					: `https://t.me/${rawUrl.replace(/^@/, '')}`
				this.openHomeSupportLink(url)
			},
			openWhatsappSupport() {
				const rawUrl = this.whatsappSupportUrl
				if (!rawUrl) return
				const phone = rawUrl.replace(/\D/g, '')
				const url = /^https?:\/\//i.test(rawUrl)
					? rawUrl
					: (phone ? `https://wa.me/${phone}` : rawUrl)
				this.openHomeSupportLink(url)
			},
			dismissSocialFloat(key) {
				if (!key || this.dismissedSocialKeys.indexOf(key) !== -1) return
				this.dismissedSocialKeys = this.dismissedSocialKeys.concat(key)
			},
			openHomeSocialFloat(item) {
				if (!item) return
				// 后台可能只填手机号或 @用户名，补全交给 normalizeSocialUrl 统一处理
				const url = normalizeSocialUrl(item.key, item.url)
				if (url) this.openHomeSupportLink(url)
			},
			openHomeSupportLink(url) {
				if (!url) return
				// #ifdef H5
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
					return
				}
				// #endif
				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
					return
				}
				// #endif
				uni.setClipboardData({ data: url })
			},
			getDrawStableKey(draw) {
				if (!draw) return ''
				const name = draw.name || draw.matchesName || ''
				const issue = draw.issueNo || draw.periodNo || ''
				const time = draw.time || draw.drawTime || draw.nextDrawTime || ''
				return [name, issue || time].filter(Boolean).join(':')
			},
			hasDrawResultState(draw) {
				if (!draw) return false
				const numbers = Array.isArray(draw.resultNumbers) ? draw.resultNumbers : []
				return numbers.length > 0 || !!draw.hasCurrentResult
			},
			isDrawDrawingState(draw) {
				if (!draw) return false
				const status = Number(draw.drawStatus)
				const nextDrawTime = Number(draw.nextDrawTime)
				return status === 3 || (Number.isFinite(nextDrawTime) && nextDrawTime > 0 && nextDrawTime <= this.currentTime)
			},
			getDrawStableState(draw) {
				const key = this.getDrawStableKey(draw)
				return key ? this.drawStableStateMap[key] : null
			},
			rememberDrawStableStates(draws) {
				const nextMap = {}
				draws.forEach((draw) => {
					const key = this.getDrawStableKey(draw)
					if (!key) return
					const previous = this.drawStableStateMap[key] || {}
					const numbers = Array.isArray(draw.resultNumbers) ? draw.resultNumbers : []
					const hasResult = this.hasDrawResultState(draw) || !!previous.hasResult
					nextMap[key] = {
						hasResult,
						isDrawing: hasResult ? false : (this.isDrawDrawingState(draw) || !!previous.isDrawing),
						resultNumbers: numbers.length ? numbers : (Array.isArray(previous.resultNumbers) ? previous.resultNumbers : []),
						resultMp: numbers.length ? Boolean(draw.resultMp) : Boolean(previous.resultMp)
					}
				})
				this.drawStableStateMap = nextMap
			},
			loadLiveGameBetConfig() {
				const cached = getCachedGameBetConfig()
				if (cached !== null) {
					this.liveGameBetConfig = cached
					this.liveBets = this.liveBets.map((bet) => normalizeLiveBetAmounts(bet, this.liveGameBetConfig))
					return
				}
				// 走 store 的并发去重，跟首页父级 loadGameBetConfig 共用同一个在途请求
				refreshGameBetConfig()
					.then((config) => {
						this.liveGameBetConfig = config
						this.liveBets = this.liveBets.map((bet) => normalizeLiveBetAmounts(bet, this.liveGameBetConfig))
					})
					.catch(() => {
						this.liveGameBetConfig = null
					})
			},
			startGameBaseSetSubscription() {
				this.stopGameBaseSetSubscription()
				this.unsubscribeGameBaseSet = subscribeGameBaseSet((data) => {
					this.gameBaseSet = data || {}
				})
			},
			startGameBetConfigSubscription() {
				this.stopGameBetConfigSubscription()
				this.unsubscribeGameBetConfig = subscribeGameBetConfig((config) => {
					this.liveGameBetConfig = config || null
					if (this.liveGameBetConfig) {
						this.liveBets = this.liveBets.map((bet) => normalizeLiveBetAmounts(bet, this.liveGameBetConfig))
					}
				})
			},
			stopGameBaseSetSubscription() {
				if (typeof this.unsubscribeGameBaseSet === 'function') {
					this.unsubscribeGameBaseSet()
					this.unsubscribeGameBaseSet = null
				}
			},
			stopGameBetConfigSubscription() {
				if (typeof this.unsubscribeGameBetConfig === 'function') {
					this.unsubscribeGameBetConfig()
					this.unsubscribeGameBetConfig = null
				}
			},
			normalizeBannerImageUrl(value) {
				const url = String(value || '').trim()
				if (!url) return ''
				if (/^(https?:)?\/\//.test(url) || url.startsWith('/')) return url
				const baseUrl = String(siteConfig.imageBaseUrl || '').replace(/\/+$/, '')
				const path = url.replace(/^\/+/, '')
				return baseUrl ? `${baseUrl}/${path}` : `/${path}`
			},
			openDrawer() {
				this.topWalletOpen = false
				this.drawerVisible = true
			},
			closeDrawer() {
				this.drawerVisible = false
			},
			toggleTopWalletMenu() {
				this.topWalletOpen = !this.topWalletOpen
			},
			handleTopWalletAction(type) {
				this.topWalletOpen = false
				const title = type === 'deposit' ? this.$t('drawer.user.deposit') : this.$t('drawer.user.withdraw')
				uni.showToast({ title, icon: 'none' })
			},
			handleTopWalletNavigate(type) {
				this.topWalletOpen = false
				// 抽屉点充值时先把抽屉收掉，否则弹层会被 400 层级的抽屉压住
				this.drawerVisible = false
				if (type === 'deposit') {
					openRecharge()
					return
				}
				navigateToWithProgress({ url: '/withdraw' })
			},
			selectDrawHubTab(draw) {
				if (!draw || !draw.name) return
				const draws = this.drawHubTabs
				const currentIndex = draws.findIndex((item) => item.name === this.activeDrawName)
				const nextIndex = draws.findIndex((item) => item.name === draw.name)
				if (nextIndex !== -1 && currentIndex !== -1 && nextIndex !== currentIndex) {
					this.drawSlideDirection = nextIndex > currentIndex ? 'next' : 'prev'
				}
				this.drawTabTouched = true
				this.setActiveDrawName(draw.name, true)
			},
			getDefaultDrawSchedule(draws) {
				const list = Array.isArray(draws) ? draws : []
				if (!list.length) return null

				// 按接口顺序优先选中“可投注(status < 2)”或“开奖中”且尚无开奖结果的场次。
				const actionable = list.find((draw) => {
					const status = Number(draw && draw.drawStatus)
					return !this.hasDrawResultState(draw) &&
						(this.isDrawDrawingState(draw) || (Number.isFinite(status) && status < 2))
				})
				if (actionable) return actionable

				// 尚未全部开奖时，避免默认落到已有结果的场次。
				const pending = list.find((draw) => {
					const status = Number(draw && draw.drawStatus)
					return !this.hasDrawResultState(draw) && status !== 4 && status !== 5
				})
				if (pending) return pending

				// 当前数据集均已开奖时，默认展示第一条已开奖数据。
				return list.find((draw) => this.hasDrawResultState(draw) || Number(draw && draw.drawStatus) === 4) || list[0]
			},
			setActiveDrawName(name, touched) {
				if (!name) return
				if (typeof touched === 'boolean') this.drawTabTouched = touched
				this.activeDrawName = name
				this.previousResultExpanded = false
				this.previousCountdownDisplay = this.cloneCountdownDisplay()
				this.syncDrawHubTabScroll()
			},
			getDrawTabId(index) {
				return `draw-hub-tab-${index}`
			},
			syncDrawHubTabScroll() {
				this.$nextTick(() => {
					const index = this.drawHubTabs.findIndex((draw) => draw.name === this.activeDrawName)
					if (index <= 1) {
						this.drawHubTabScrollIntoView = ''
						this.drawHubTabScrollLeft = 1
						this.$nextTick(() => {
							this.drawHubTabScrollLeft = 0
						})
						return
					}

					this.drawHubTabScrollLeft = 0
					this.drawHubTabScrollIntoView = this.getDrawTabId(index - 1)
				})
			},
			togglePreviousResultStats() {
				this.previousResultExpanded = !this.previousResultExpanded
				if (this.previousResultExpanded) {
					this.loadPeriodWinSummary(this.activePreviousResult && this.activePreviousResult.issueNo)
				}
			},
			toggleCurrentResultStats() {
				this.currentResultExpanded = !this.currentResultExpanded
				if (this.currentResultExpanded) {
					this.loadPeriodWinSummary(this.activeDrawSchedule && this.activeDrawSchedule.issueNo)
				}
			},
			getCachedPeriodWinSummary(periodNo) {
				const key = String(periodNo || '')
				return key ? this.periodWinSummaryMap[key] : null
			},
			loadPeriodWinSummary(periodNo) {
				const key = String(periodNo || '')
				if (!key) return
				if (this.periodWinSummaryMap[key] || this.periodWinSummaryLoadingMap[key] || this.periodWinSummaryRequestedMap[key]) return
				this.$set(this.periodWinSummaryLoadingMap, key, true)
				this.$set(this.periodWinSummaryRequestedMap, key, true)
				queryPeriodWinSummary(key)
					.then((data) => {
						this.$set(this.periodWinSummaryMap, key, {
							winnerCount: data && data.winnerCount,
							winAmount: data && data.winAmount
						})
					})
					.catch(() => {
						this.$delete(this.periodWinSummaryRequestedMap, key)
					})
					.finally(() => {
						this.$delete(this.periodWinSummaryLoadingMap, key)
					})
			},
			applyPendingActiveTab() {
				const pendingTab = takeHomeActiveTab()
				if (pendingTab) {
					this.activeTab = pendingTab
				}
			},
			goAuth(mode) {
				openLoginPage({ mode })
			},
			loadRegisterBonusActivity() {
				// 已登录不显示也不拉列表，省一个请求
				if (this.isUserLoggedIn) return
				getGiftList()
					.then((data) => {
						const list = Array.isArray(data)
							? data
							: (data && (data.data || data.records || data.list)) || []
						const target = list.find((item) => Number(item && item.id) === REGISTER_BONUS_ACTIVITY_ID)
						if (!target) {
							this.registerBonusAmount = 0
							return
						}
						this.applyRegisterBonusParams(target.params)
						// 活动开启且本会话周期内没弹过摇奖转盘 → 延迟弹出让页面先渲染完
						if (this.registerBonusAmount > 0 && !this.isRegisterWheelShown()) {
							setTimeout(() => {
								if (!this.isUserLoggedIn && !this.isRegisterWheelShown()) {
									this.showRegisterWheel = true
								}
							}, 900)
						}
					})
					.catch(() => {})
			},
			isRegisterWheelShown() {
				try {
					return !!uni.getStorageSync(REGISTER_BONUS_WHEEL_KEY)
				} catch (e) {
					return false
				}
			},
			markRegisterWheelShown() {
				try {
					uni.setStorageSync(REGISTER_BONUS_WHEEL_KEY, '1')
				} catch (e) {}
			},
			onRegisterWheelClaim() {
				this.markRegisterWheelShown()
				this.showRegisterWheel = false
				this.goAuth('register')
			},
			onRegisterWheelClose() {
				this.markRegisterWheelShown()
				this.showRegisterWheel = false
			},
			applyRegisterBonusParams(rawParams) {
				if (!rawParams) return
				try {
					const parsed = typeof rawParams === 'string' ? JSON.parse(rawParams) : rawParams
					const params = Array.isArray(parsed) ? parsed[0] : parsed
					const reward = Number(params && params.rewardAmount)
					this.registerBonusAmount = Number.isFinite(reward) && reward > 0 ? reward : 0
				} catch (e) {}
			},
			goMessages() {
				navigateToWithProgress('/messages')
			},
			onLobbyHeroChange(event) {
				const current = event && event.detail ? event.detail.current : 0
				this.lobbyHeroIndex = Number(current) || 0
			},
			onLobbyHeroImageLoad(event) {
				if (this.lobbyHeroHeightReady) return
				const detail = event && event.detail ? event.detail : {}
				const naturalWidth = Number(detail.width) || 0
				const naturalHeight = Number(detail.height) || 0
				if (!naturalWidth || !naturalHeight) return
				const ratio = naturalHeight / naturalWidth
				this.lobbyHeroHeightReady = true
				uni.createSelectorQuery().in(this).select('.lobby-hero-swiper').boundingClientRect((rect) => {
					if (!rect || !rect.width) {
						this.lobbyHeroHeightReady = false
						return
					}
					const next = Math.round(rect.width * ratio)
					if (next > 0) this.lobbyHeroHeight = `${next}px`
				}).exec()
			},
			handleLobbyHero(slide) {
				if (!slide) return
				if (slide.action === 'results') {
					this.handleViewAllResults()
					return
				}
				if (slide.action === 'promos') {
					this.handleDrawerTabChange('promotions')
					return
				}
				if (slide.action === 'link') {
					this.openLobbyLink(slide.linkUrl)
					return
				}
				this.navigateToBet()
			},
			openLobbyLink(linkUrl) {
				const url = String(linkUrl || '').trim()
				if (!url) return
				if (/^https?:\/\//.test(url)) {
					// #ifdef H5
					window.open(url, '_blank')
					// #endif
					return
				}
				if (url.indexOf('/') === -1) return
				uni.navigateTo({ url })
			},
			handleLobbyCategory(key) {
				if (key === 'tris') {
					this.navigateToBet()
					return
				}
				if (key === 'slots') {
					this.handleDrawerTabChange('tris')
					return
				}
				if (key === 'live') {
					navigateToWithProgress('/racing')
					return
				}
				if (key === 'more') this.openDrawer()
			},
			loadPopularGames() {
				// pg2 一次返回全部热门游戏，翻页只切本地列表，不再打接口
				if (this.popularGameList.length || this.popularGamesLoading) return
				this.popularGamesLoading = true
				getHomePopularGames()
					.then((data) => {
						const list = this.extractPopularGameList(data)
						this.popularGameList = list.map((item, index) => this.normalizePopularGame(item, index)).filter(Boolean)
						this.startPopularOnlineTicker()
					})
					.catch(() => {
						this.popularGameList = []
					})
					.finally(() => {
						this.popularGamesLoading = false
						this.$nextTick(() => this.bindLobbyBrandSpy())
					})
			},
			extractPopularGameList(data) {
				if (Array.isArray(data)) return data
				if (!data || typeof data !== 'object') return []
				if (Array.isArray(data.data)) return data.data
				if (Array.isArray(data.records)) return data.records
				if (Array.isArray(data.list)) return data.list
				if (data.page && Array.isArray(data.page.records)) return data.page.records
				return []
			},
			normalizePopularGame(item, index) {
				if (!item || typeof item !== 'object') return null
				const title = this.pickPopularGameField(item, ['title', 'name', 'gameName', 'produkName', 'matchesName'])
				const image = this.pickPopularGameField(item, ['image', 'img', 'gameImg', 'game_img', 'cover', 'icon', 'gameImage', 'imgUrl', 'imageUrl'])
				const url = this.pickPopularGameField(item, ['url', 'link', 'linkUrl', 'gameUrl', 'jumpUrl'])
				if (!title && !image) return null
				const id = item.id != null ? item.id : (item.gameId || item.gameCode || item.code || index)
				const key = `popular-${index}-${id}`
				return {
					key,
					title,
					imageUrl: this.normalizeBannerImageUrl(image),
					url,
					onlineCount: this.seedOnlineCount(key, title),
					raw: item
				}
			},
			/** 展示用热度人数（纯前端模拟）：按卡稳定散列到 1k~5k，避免全员同数 */
			seedOnlineCount(key, salt = '') {
				let hash = 2166136261
				const text = String(key || '') + '\0' + String(salt || '')
				for (let i = 0; i < text.length; i += 1) {
					hash ^= text.charCodeAt(i)
					hash = Math.imul(hash, 16777619)
				}
				return 1000 + (Math.abs(hash) % 4001)
			},
			// 热门网格的「在线人数」用 K 缩写（空间窄，如 3.7k）
			formatOnlineCount(count) {
				const n = Math.max(0, Math.round(Number(count) || 0))
				if (n >= 1000) {
					const rounded = Math.round((n / 1000) * 10) / 10
					return (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)) + 'k'
				}
				return String(n)
			},
			// 趋势卡「x jugando」显示完整数字（3,720），不用 K 缩写
			formatTrendPlayers(count) {
				const n = Math.max(0, Math.round(Number(count) || 0))
				return n.toLocaleString('en-US')
			},
			trendAmountText(card) {
				let hash = 2166136261
				const text = String((card && card.key) || '')
				for (let i = 0; i < text.length; i += 1) {
					hash ^= text.charCodeAt(i)
					hash = Math.imul(hash, 16777619)
				}
				const cents = 80000 + (Math.abs(hash) % 420000)
				return '$' + (cents / 100).toLocaleString('en-US', {
					minimumFractionDigits: 2,
					maximumFractionDigits: 2
				})
			},
			// 数据异步回来后调一次：确保主时钟在跑（幂等），在线人数的抖动由 tick % 3 驱动
			startPopularOnlineTicker() {
				if (!this.homeClockTimer && this.pageVisible) this.startHomeClock()
			},
			tickPopularOnlineCounts() {
				const bump = (card) => {
					if (!card) return card
					const base = Number(card.onlineCount) || this.seedOnlineCount(card.key, card.title)
					const delta = Math.floor(Math.random() * 81) - 40
					const next = Math.max(1000, Math.min(5000, base + delta))
					return { ...card, onlineCount: next }
				}
				const list = this.popularGameList || []
				list.forEach((card, index) => {
					if (!card) return
					const next = bump(card)
					this.$set(this.popularGameList[index], 'onlineCount', next.onlineCount)
				})
			},
			pickPopularGameField(item, keys) {
				for (let i = 0; i < keys.length; i += 1) {
					const value = item[keys[i]]
					if (value != null && String(value).trim()) return String(value).trim()
				}
				return ''
			},
			lobbyPage(key) {
				if (key === 'popular') {
					const page = Number(this.popularPage) || 1
					return page > 0 ? page : 1
				}
				const page = Number(this.lobbyPages[key]) || 1
				return page > 0 ? page : 1
			},
			lobbyPageCount(list) {
				const size = Array.isArray(list) ? list.length : 0
				return Math.max(1, Math.ceil(size / LOBBY_PAGE_SIZE))
			},
			visibleLobbyCards(list, key) {
				const cards = Array.isArray(list) ? list : []
				const page = Math.min(this.lobbyPage(key), this.lobbyPageCount(cards))
				const start = (page - 1) * LOBBY_PAGE_SIZE
				return cards.slice(start, start + LOBBY_PAGE_SIZE)
			},
			changeLobbyPage(key, list, step) {
				const total = this.lobbyPageCount(list)
				const next = this.lobbyPage(key) + step
				if (!key || next < 1 || next > total) return
				this.markLobbyPageFx(key, step > 0 ? 1 : -1)
				if (key === 'popular') {
					this.popularPage = next
					return
				}
				// 只改这一个分区的页码：整体替换会让所有分区的 visibleLobbyCards 一起重算，
				// 顺带把别的栏的图片重新 patch 一遍，肉眼就是"整片在闪"
				this.lobbyPages[key] = next
			},
			/**
			 * 翻页入场动画只给"这一次被翻的那一栏"。
			 * 早期实现用一个全局方向值给所有 .lobby-grid 挂 is-page-next/is-page-prev，
			 * 结果翻 TADA 时 PG 那栏的类名跟着变，animation-name 一变浏览器就重放动画，
			 * 看起来像整页都在闪。这里按分区 key 记录方向，260ms 动画结束后立刻清掉，
			 * 其它栏的 class 始终稳定，不会被牵连。
			 */
			lobbyPageFxClass(key) {
				const dir = this.lobbyPageFx[key] || 0
				if (dir > 0) return 'is-page-next'
				if (dir < 0) return 'is-page-prev'
				return ''
			},
			markLobbyPageFx(key, dir) {
				if (!key) return
				if (!this._lobbyFxTimers) this._lobbyFxTimers = {}
				const timer = this._lobbyFxTimers[key]
				if (timer) clearTimeout(timer)
				this.$set(this.lobbyPageFx, key, dir > 0 ? 1 : -1)
				this._lobbyFxTimers[key] = setTimeout(() => {
					this._lobbyFxTimers[key] = null
					if (this.lobbyPageFx[key]) this.$set(this.lobbyPageFx, key, 0)
				}, 340)
			},
			/**
			 * 游戏网格左右滑动翻页。
			 * 页面本身是纵向滚动，所以先判断主轴：横向位移要明显大于纵向才翻页，
			 * 否则把手势留给页面上下滚动，避免「想滚页面却翻页」。
			 * 翻页后 400ms 内的点击忽略，防止滑完手指抬起时误开游戏。
			 */
			onLobbyTouchStart(e) {
				const point = this.lobbyTouchPoint(e)
				if (!point) return
				this._lobbySwipe = { x: point.x, y: point.y, dx: 0, dy: 0 }
			},
			onLobbyTouchMove(e) {
				const swipe = this._lobbySwipe
				const point = this.lobbyTouchPoint(e)
				if (!swipe || !point) return
				// 鼠标没按住按键时不参与（mouseup 落在 grid 外会留下 mousemove 残留）
				if (e && e.type === 'mousemove' && e.buttons === 0) {
					this._lobbySwipe = null
					return
				}
				swipe.dx = point.x - swipe.x
				swipe.dy = point.y - swipe.y
				// 鼠标拖拽时抑制文字选中/图片原生拖拽，否则会打断 mousemove 导致翻页失败
				if (e && e.type === 'mousemove' && e.preventDefault) e.preventDefault()
			},
			onLobbyTouchEnd(e, key, list) {
				const swipe = this._lobbySwipe
				this._lobbySwipe = null
				if (!swipe || !key) return
				const point = this.lobbyTouchPoint(e)
				const dx = point ? point.x - swipe.x : swipe.dx
				const dy = point ? point.y - swipe.y : swipe.dy
				// 44px：约一个游戏格的 1/4，太灵敏会点着点着就翻页
				if (Math.abs(dx) < 44) return
				if (Math.abs(dx) <= Math.abs(dy) * 1.2) return
				this._lobbySwipedAt = Date.now()
				this.changeLobbyPage(key, list, dx < 0 ? 1 : -1)
			},
			onLobbyTouchCancel() {
				this._lobbySwipe = null
			},
			lobbyTouchPoint(e) {
				// PC 鼠标事件没有 touches，直接读 clientX/Y；移动端仍走 touches/changedTouches
				let x, y
				if (e && e.touches && e.touches.length) {
					x = e.touches[0].clientX != null ? e.touches[0].clientX : e.touches[0].pageX
					y = e.touches[0].clientY != null ? e.touches[0].clientY : e.touches[0].pageY
				} else if (e && e.changedTouches && e.changedTouches.length) {
					x = e.changedTouches[0].clientX != null ? e.changedTouches[0].clientX : e.changedTouches[0].pageX
					y = e.changedTouches[0].clientY != null ? e.changedTouches[0].clientY : e.changedTouches[0].pageY
				} else if (e && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
					x = e.clientX
					y = e.clientY
				}
				if (!Number.isFinite(x) || !Number.isFinite(y)) return null
				return { x, y }
			},
			isLobbySwipeTap() {
				return Date.now() - (this._lobbySwipedAt || 0) < 400
			},
			// 进「全部游戏」页。brand 有值 → 定位到该厂商；options.hot → 落在「热门」标签
			openAllSlotGames(brand, options) {
				const name = String(brand || '').trim()
				const hot = !!(options && options.hot)
				const params = []
				if (name) params.push(`brand=${encodeURIComponent(name)}`)
				if (hot) params.push('hot=1')
				const query = params.length ? `?${params.join('&')}` : ''
				navigateToWithProgress(`/slot-games${query}`)
			},
			// 顶部 Hot：滚到本页火热游戏（热门游戏），不进全部游戏页。
			scrollToHotGames() {
				this.lockLobbyBrandSpy('hot')
				this.$nextTick(() => {
					this.scrollHomeToAnchor('lobby-hot-games')
				})
			},
			scrollToBrandSection(brand) {
				const title = String((brand && brand.title) || '').trim().toLowerCase()
				const brandId = brand && brand.brandId
				const section = (this.lobbyBrandSections || []).find((item) => {
					if (brandId != null && item.brandId != null && String(item.brandId) === String(brandId)) return true
					return title && String(item.title || '').trim().toLowerCase() === title
				})
				if (!section) return
				const id = this.lobbyBrandAnchorId(section)
				this.lockLobbyBrandSpy(this.lobbyBrandActiveKey(section))
				this.$nextTick(() => {
					if (this.scrollHomeToAnchor(id)) return
					this.lobbyScrollInto = ''
					this.$nextTick(() => {
						this.lobbyScrollInto = id
					})
				})
			},
			lobbyBrandAnchorId(section) {
				const raw = section && section.brandId != null ? section.brandId : (section && section.key)
				return `lobby-brand-sec-${String(raw == null ? '' : raw).replace(/[^A-Za-z0-9_-]/g, '')}`
			},
			lobbyBrandActiveKey(brand) {
				if (!brand) return ''
				if (brand.brandId != null && brand.brandId !== '') return `id-${brand.brandId}`
				return `title-${String(brand.title || '').trim().toLowerCase()}`
			},
			bindLobbyBrandSpy() {
				if (typeof document === 'undefined') return
				this.unbindLobbyBrandSpy()
				const root = this.$el
				const start = (root && root.querySelector && (root.querySelector('#lobby-hot-games') || root.querySelector('.lobby-section'))) || root
				const scroller = this.findHomeScroller(start)
				if (!scroller) return
				this._lobbyBrandScroller = scroller
				this._onLobbyBrandScroll = () => {
					if (this._lobbyBrandSpyLock) {
						this.armLobbyBrandSpyUnlock()
						return
					}
					if (this._lobbyBrandSpyRaf) return
					this._lobbyBrandSpyRaf = requestAnimationFrame(() => {
						this._lobbyBrandSpyRaf = 0
						this.syncActiveLobbyBrand()
					})
				}
				scroller.addEventListener('scroll', this._onLobbyBrandScroll, { passive: true })
				this.syncActiveLobbyBrand()
			},
			unbindLobbyBrandSpy() {
				if (this._lobbyBrandSpyUnlockTimer) {
					clearTimeout(this._lobbyBrandSpyUnlockTimer)
					this._lobbyBrandSpyUnlockTimer = 0
				}
				this._lobbyBrandSpyLock = false
				if (this._lobbyBrandSpyRaf) {
					cancelAnimationFrame(this._lobbyBrandSpyRaf)
					this._lobbyBrandSpyRaf = 0
				}
				if (this._lobbyBrandScroller && this._onLobbyBrandScroll) {
					this._lobbyBrandScroller.removeEventListener('scroll', this._onLobbyBrandScroll)
				}
				this._lobbyBrandScroller = null
				this._onLobbyBrandScroll = null
			},
			// ── 活动横幅横滑：原生惯性照旧，松手停下后再「柔顺对位」到最近一张 ──
			// 不用 CSS scroll-snap: mandatory —— WebKit 会把目标点算成「相邻的下一张」，
			// 手指只划一小段也会硬跳一整格、中途的惯性全被吃掉，这就是"滑一下切一个"的来源。
			bindActCardSettle() {
				if (typeof window === 'undefined') return
				// 只给触摸设备做：PC 滚轮横滑后再自动对位会像"抢滚动"
				if (!('ontouchstart' in window)) return
				const root = this.$el
				const el = root && root.querySelector ? root.querySelector('.lobby-act-card') : null
				if (!el || this._actCardEl === el) return
				this.unbindActCardSettle()
				this._actCardEl = el
				this._actCardSettleTimer = 0
				this._actCardTween = 0
				this._actCardAnimating = false
				this._onActCardScroll = () => {
					if (this._actCardAnimating) return
					if (this._actCardSettleTimer) clearTimeout(this._actCardSettleTimer)
					// 100ms 没有新的滚动事件 = 惯性已停，这时才对位（再长会有明显的"顿一下"）
					this._actCardSettleTimer = setTimeout(this.settleActCard, 100)
				}
				// 缓动途中用户又上手，立刻把手交还给手指
				this._onActCardTouchStart = () => {
					this.stopActCardTween()
				}
				el.addEventListener('scroll', this._onActCardScroll, { passive: true })
				el.addEventListener('touchstart', this._onActCardTouchStart, { passive: true })
			},
			/* 松手后缓动对到最近一张。
			   不用 el.scrollTo({behavior:'smooth'})：老 WebView（iOS 15.4 以前）不支持 smooth，
			   会退化成瞬移，又变成"啪一下切一格"；rAF 手动补间在任何内核上都一样顺。 */
			settleActCard() {
				const el = this._actCardEl
				this._actCardSettleTimer = 0
				if (!el) return
				const card = el.firstElementChild
				if (!card) return
				const gap = parseFloat(window.getComputedStyle(el).columnGap) || 0
				const step = card.getBoundingClientRect().width + gap
				if (!step) return
				const max = Math.max(0, el.scrollWidth - el.clientWidth)
				const target = Math.min(max, Math.max(0, Math.round(el.scrollLeft / step) * step))
				const from = el.scrollLeft
				const delta = target - from
				if (Math.abs(delta) < 0.5) return
				// 位移越大补间越长，但夹在 180~420ms 之间，长距离也不会显得拖沓
				const duration = Math.min(420, Math.max(180, Math.abs(delta) * 1.1))
				const startAt = (window.performance && window.performance.now) ? window.performance.now() : Date.now()
				const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3)
				this._actCardAnimating = true
				const stepFrame = (now) => {
					if (this._actCardEl !== el) return
					const p = Math.min(1, (now - startAt) / duration)
					el.scrollLeft = from + delta * easeOutCubic(p)
					if (p < 1) {
						this._actCardTween = requestAnimationFrame(stepFrame)
					} else {
						el.scrollLeft = target
						this._actCardTween = 0
						this._actCardAnimating = false
					}
				}
				this._actCardTween = requestAnimationFrame(stepFrame)
			},
			stopActCardTween() {
				if (this._actCardTween) {
					cancelAnimationFrame(this._actCardTween)
					this._actCardTween = 0
				}
				if (this._actCardSettleTimer) {
					clearTimeout(this._actCardSettleTimer)
					this._actCardSettleTimer = 0
				}
				this._actCardAnimating = false
			},
			unbindActCardSettle() {
				this.stopActCardTween()
				if (this._actCardEl && this._onActCardScroll) {
					this._actCardEl.removeEventListener('scroll', this._onActCardScroll)
				}
				if (this._actCardEl && this._onActCardTouchStart) {
					this._actCardEl.removeEventListener('touchstart', this._onActCardTouchStart)
				}
				this._actCardEl = null
				this._onActCardScroll = null
				this._onActCardTouchStart = null
			},
			findHomeScroller(start) {
				let scroller = start && start.parentElement
				while (scroller) {
					const style = window.getComputedStyle(scroller)
					const canScroll = /(auto|scroll)/.test(style.overflowY) && scroller.scrollHeight > scroller.clientHeight + 1
					if (canScroll) return scroller
					scroller = scroller.parentElement
				}
				return null
			},
			lockLobbyBrandSpy(key) {
				this._lobbyBrandSpyLock = true
				if (key && key !== this.activeLobbyBrand) this.activeLobbyBrand = key
				this.armLobbyBrandSpyUnlock()
			},
			armLobbyBrandSpyUnlock() {
				if (this._lobbyBrandSpyUnlockTimer) clearTimeout(this._lobbyBrandSpyUnlockTimer)
				this._lobbyBrandSpyUnlockTimer = setTimeout(() => {
					this._lobbyBrandSpyUnlockTimer = 0
					this._lobbyBrandSpyLock = false
					this.syncActiveLobbyBrand()
				}, 160)
			},
			syncActiveLobbyBrand() {
				const scroller = this._lobbyBrandScroller
				if (!scroller || typeof document === 'undefined') return
				const bar = scroller.querySelector('.lobby-brand-wrap')
				const anchor = bar ? bar.getBoundingClientRect().bottom : scroller.getBoundingClientRect().top
				// 标题贴到品牌条下方就该切过去。只加 8px 时，PG 已经在眼前仍会停在上一个品牌。
				const line = anchor + Math.min(140, Math.max(64, scroller.clientHeight * 0.2))
				const marks = []
				const hot = document.getElementById('lobby-hot-games')
				if (hot) marks.push({ key: 'hot', top: hot.getBoundingClientRect().top })
				;(this.lobbyBrandSections || []).forEach((section) => {
					const el = document.getElementById(this.lobbyBrandAnchorId(section))
					if (!el) return
					marks.push({ key: this.lobbyBrandActiveKey(section), top: el.getBoundingClientRect().top })
				})
				const firstKey = marks.length ? marks[0].key : 'hot'
				const lastKey = marks.length ? marks[marks.length - 1].key : firstKey
				let current = firstKey
				marks.forEach((mark) => {
					if (mark.top <= line) current = mark.key
				})
				const atBottom = scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
				if (atBottom) current = lastKey
				if (current === this.activeLobbyBrand) return
				this.activeLobbyBrand = current
				this.$nextTick(() => this.revealActiveBrandButton())
			},
			revealActiveBrandButton() {
				if (!this.activeLobbyBrand || typeof document === 'undefined') return
				const btn = document.getElementById(`lobby-brand-btn-${this.activeLobbyBrand}`)
				if (!btn) return
				const host = btn.closest && btn.closest('.lobby-brand-scroll')
				if (!host) return
				const nodes = [host].concat(Array.from(host.querySelectorAll('.uni-scroll-view')))
				let scroller = host
				let best = 0
				nodes.forEach((node) => {
					const overflow = node.scrollWidth - node.clientWidth
					if (overflow > best + 1) {
						best = overflow
						scroller = node
					}
				})
				const btnRect = btn.getBoundingClientRect()
				const box = scroller.getBoundingClientRect()
				const delta = btnRect.left - box.left - (box.width - btnRect.width) / 2
				if (Math.abs(delta) < 8) return
				scroller.scrollTo({ left: scroller.scrollLeft + delta, behavior: 'smooth' })
			},
			scrollHomeToAnchor(id) {
				if (typeof document === 'undefined') return false
				const target = document.getElementById(id)
				if (!target) return false
				let scroller = target.parentElement
				while (scroller) {
					const style = window.getComputedStyle(scroller)
					const canScroll = /(auto|scroll)/.test(style.overflowY) && scroller.scrollHeight > scroller.clientHeight + 1
					if (canScroll) break
					scroller = scroller.parentElement
				}
				if (!scroller || scroller === document.body || scroller === document.documentElement) return false
				const bar = scroller.querySelector('.lobby-brand-wrap')
				const barHeight = bar ? bar.getBoundingClientRect().height : 0
				const top = scroller.scrollTop + target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - barHeight - 8
				scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
				return true
			},
			// 快捷入口：签到有礼 / 邀请有礼 / 幸运转盘 / 救济金
			openQuickPage(url) {
				navigateToWithProgress({ url })
			},
			// 首页活动横幅：to 为空的是「暂无落地页」的档位，不跳也不给按压反馈
			openActivityBanner(banner) {
				if (!banner || !banner.to) return
				this.openQuickPage(banner.to)
			},
			// 游戏分类：带 categoryId（及来源品牌）进 slot-games；无分类数据则进全部游戏
			openCategory(cat) {
				const id = Number(cat && cat.categoryId)
				if (Number.isFinite(id) && id > 0) {
					const brand = this.lobbyCategories && this.lobbyCategories.title
					const brandQuery = brand ? `&brand=${encodeURIComponent(brand)}` : ''
					navigateToWithProgress(`/slot-games?categoryId=${id}${brandQuery}`)
					return
				}
				this.openAllSlotGames()
			},
			openPopularGame(card) {
				if (this.isLobbySwipeTap()) return
				this.launchLobbyGame(card)
			},
			// 破图退回文字兜底
			onLobbyCoverError(card) {
				const key = card && card.key
				if (!key) return
				this.lobbyCoverErrors = { ...this.lobbyCoverErrors, [key]: true }
			},
			// 图到了：收掉格子里的转圈
			onLobbyCoverLoad(card) {
				const key = card && card.key
				if (!key || this.lobbyCoverLoaded[key]) return
				this.lobbyCoverLoaded = { ...this.lobbyCoverLoaded, [key]: true }
			},
			// 有图、还没加载完、也没破图 → 显示转圈
			isLobbyCoverLoading(card) {
				const key = card && card.key
				if (!key || !card.imageUrl) return false
				return !this.lobbyCoverLoaded[key] && !this.lobbyCoverErrors[key]
			},
			// 品牌列表 /image/blist 在首页有两个消费者：顶部品牌条（lobbyBrandCards）
			// 和品牌游戏分组（brandGameSections）。两边共用同一个请求，避免一次进首页
			// 打两遍 blist（mounted 与 activated 还会各触发一轮，叠加后更浪费）。
			fetchBrandList() {
				if (!this._brandListPromise) {
					this._brandListPromise = getGameBrandList().catch((error) => {
						// 失败不缓存，下次调用可以重试
						this._brandListPromise = null
						throw error
					})
				}
				return this._brandListPromise
			},
			loadLobbyBrands() {
				if (this.lobbyBrandsLoading) return
				this.lobbyBrandsLoading = true
				this.fetchBrandList()
					.then((data) => {
						const list = this.extractPopularGameList(data)
					this.lobbyBrandCards = list
						.map((item, index) => this.normalizeBlistBrand(item, index))
						.filter(Boolean)
					// 游戏分类：取首个带 gameCategoryList 的品牌，最多 5 项
					const brandWithCats = this.lobbyBrandCards.find(
						(brand) => Array.isArray(brand.gameCategoryList) && brand.gameCategoryList.length
					)
					this.lobbyCategories = brandWithCats
						? { title: brandWithCats.title, items: brandWithCats.gameCategoryList.slice(0, 5) }
						: null
				})
					.catch(() => {
						this.lobbyBrandCards = []
						this.lobbyCategories = null
					})
					.finally(() => {
						this.lobbyBrandsLoading = false
					})
			},
			normalizeBlistBrand(item, index) {
				if (typeof item === 'string') {
					const title = item.trim()
					return title ? { key: `${title}-${index}`, title, imageUrl: '', brandId: null } : null
				}
				if (!item || typeof item !== 'object') return null
				const title = this.pickPopularGameField(item, ['brandName', 'name', 'title'])
				const imageUrl = this.normalizeBannerImageUrl(item.brandImg || item.image || item.img)
					|| this.normalizeBannerImageUrl(item.brandIcon || item.icon)
				const brandId = item.brandId != null ? item.brandId : (item.id != null ? item.id : null)
				if (!title && !imageUrl) return null
				// 品牌自带的游戏分类（categoryId/name/icon），供首页「游戏分类」行使用
				const rawCategories = Array.isArray(item.gameCategoryList) ? item.gameCategoryList : []
				const gameCategoryList = rawCategories
					.map((cat, catIndex) => {
						if (!cat || typeof cat !== 'object') return null
						const catId = Number(cat.categoryId != null ? cat.categoryId : cat.id)
						const catName = this.pickPopularGameField(cat, ['name', 'title'])
						const catIcon = this.normalizeBannerImageUrl(cat.icon) || this.normalizeBannerImageUrl(cat.image || cat.img)
						if (!Number.isFinite(catId) && !catName) return null
						return {
							key: `${catName || catId}-${catIndex}`,
							categoryId: Number.isFinite(catId) && catId > 0 ? catId : null,
							name: catName || '',
							icon: catIcon || ''
						}
					})
					.filter(Boolean)
				return { key: `${title || index}-${index}`, title, imageUrl, brandId, gameCategoryList }
			},
			lobbyBrandImage(name) {
				const title = String(name || '').trim()
				if (!title) return ''
				const card = (this.lobbyBrandCards || []).find((item) => item.title === title)
				return card && card.imageUrl ? card.imageUrl : ''
			},
			loadBrandGames() {
				if (this.brandGamesLoading) return
				this.brandGamesLoading = true
				this.fetchBrandList()
					.then((data) => {
						const brands = this.extractPopularGameList(data)
							.map((item, index) => this.normalizeBlistBrand(item, index))
							.filter((item) => item && item.brandId != null && item.title)
						if (!brands.length) {
							this.brandGameSections = []
							return null
						}
						// 首页 ng2 只按品牌查，不传 categoryId
						return Promise.all(brands.map((brand) => (
							getBrandGameList(brand.brandId)
								.then((games) => ({
									brand: brand.title,
									brandId: brand.brandId,
									games: this.extractPopularGameList(games)
								}))
								.catch(() => ({ brand: brand.title, brandId: brand.brandId, games: [] }))
						)))
					})
					.then((sections) => {
						if (!sections) return
						this.brandGameSections = sections
							.map((section, sectionIndex) => {
								const games = section.games
									.map((item, index) => this.normalizeBrandGame(item, index, section.brand))
									.filter(Boolean)
								if (!games.length) return null
								return {
									key: `${sectionIndex}-${section.brandId || section.brand}`,
									title: section.brand,
									brandId: section.brandId,
									games
								}
							})
							.filter(Boolean)
					})
					.catch(() => {
						this.brandGameSections = []
					})
					.finally(() => {
						this.brandGamesLoading = false
						this.startPopularOnlineTicker()
						this.$nextTick(() => this.bindLobbyBrandSpy())
					})
			},
			normalizeBrandGame(item, index, brand) {
				if (!item || typeof item !== 'object') return null
				const title = this.pickPopularGameField(item, ['name', 'gameName', 'game_name', 'title'])
				const image = this.pickPopularGameField(item, ['image', 'img', 'gameImg', 'game_img', 'cover', 'icon', 'imageUrl'])
				if (!title && !image) return null
				const gameCode = item.game_code || item.gameCode || ''
				const id = item.id != null ? item.id : index
				const key = `${brand}-${gameCode || id}-${index}`
				return {
					key,
					title,
					imageUrl: this.normalizeBannerImageUrl(image),
					raw: item
				}
			},
			openBrandGame(card) {
				if (this.isLobbySwipeTap()) return
				this.launchLobbyGame(card)
			},
			launchLobbyGame(card) {
				const raw = card && card.raw
				if (!raw) {
					if (card && card.url) openLobbyGameFrame(card.url)
					return
				}
				if (raw.isMaintain === true || raw.is_maintain === true) return
				const gameCode = raw.game_code || raw.gameCode || ''
				const gameCode2 = raw.game_code2 || raw.gameCode2 || ''
				if (!gameCode) {
					if (card.url) openLobbyGameFrame(card.url)
					return
				}
				if (!this.isUserLoggedIn) {
					this.goAuth('login')
					return
				}
				// 对齐 brazil-f-f：POST /user/gameUrl 后进全屏 iframe，不 window.open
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
			},
			goCustomerService() {
				openCustomerChat()
			},
			refreshUnreadMessageCount() {
				if (!this.isUserLoggedIn) {
					this.unreadMessageCount = 0
					return
				}
				getPlayNotReadEmailNum()
					.then((count) => {
						this.unreadMessageCount = Number(count || 0)
					})
					.catch(() => {
						this.unreadMessageCount = 0
					})
			},
			handleDrawerTabChange(key) {
				if (this.embedded) {
					this.$emit('switch-tab', key)
					return
				}
				const result = navigateAppTab(key, this.activeTab)
				if (result.type === 'noop' || result.type === 'unknown') this.activeTab = key
			},
			normalizePopularGameId(mode) {
				const id = mode && mode.id
				return id === '3d' ? 'extend' : id
			},
			getPopularGameTitle(mode) {
				const id = this.normalizePopularGameId(mode)
				if (id === 'tris') return this.$t('home.popularGameCards.trisTitle')
				if (id === 'extend') return this.$t('home.popularGameCards.extendTitle')
				if (id === 'packs') return this.$t('home.popularGameCards.packsTitle')
				if (id === 'gran-lock') return this.$t('home.popularGameCards.granLockTitle')
				if (id === 'position-dan') return this.$t('home.popularGameCards.positionDanTitle')
				return (mode && mode.title) || ''
			},
			getPopularGameTone(mode) {
				const tones = {
					tris: 'green',
					extend: 'red',
					packs: 'purple',
					'gran-lock': 'gold',
					'position-dan': 'blue'
				}
				return tones[this.normalizePopularGameId(mode)] || ((mode && mode.tone) || 'green')
			},
			getPopularGameSubtitle(mode) {
				const subtitles = {
					tris: this.$t('home.popularGameCards.trisSubtitle'),
					extend: this.$t('home.popularGameCards.extendSubtitle'),
					packs: this.$t('home.popularGameCards.packsSubtitle'),
					'gran-lock': this.$t('home.popularGameCards.granLockSubtitle'),
					'position-dan': this.$t('home.popularGameCards.positionDanSubtitle')
				}
				return subtitles[this.normalizePopularGameId(mode)] || ((mode && mode.desc) || '')
			},
			getPopularGameDesc(mode) {
				const id = this.normalizePopularGameId(mode)
				if (id === 'extend') return this.$t('home.popularGameCards.extendDesc')
				if (id === 'tris') return this.$t('home.popularGameCards.trisDesc')
				if (id === 'packs') return this.$t('home.popularGameCards.packsDesc')
				if (id === 'gran-lock') return this.$t('home.popularGameCards.granLockDesc')
				if (id === 'position-dan') return this.$t('home.popularGameCards.positionDanDesc')
				return (mode && mode.desc) || ''
			},
			getPopularGameBadge(mode) {
				const badges = {
					tris: 'EN VIVO',
					extend: 'NUEVO',
					packs: 'POPULAR',
					'gran-lock': 'ESPECIAL',
					'position-dan': 'ESTRATEGIA'
				}
				return badges[this.normalizePopularGameId(mode)] || 'HOT'
			},
			getPopularGamePlayers(mode) {
				const id = this.normalizePopularGameId(mode)
				const counts = (this.homeData && this.homeData.hotGamePlayCounts) || {}
				const value = counts[id] != null ? counts[id] : counts[mode && mode.id]
				if (value != null) return this.formatPopularPlayerCount(value)
				const players = {
					tris: '2.4k',
					extend: '1.1k',
					packs: '876',
					'gran-lock': '543',
					'position-dan': '1.6k'
				}
				return players[id] || '1k'
			},
			formatPopularPlayerCount(value) {
				const count = Number(value)
				if (!Number.isFinite(count)) return `${value || 0}`
				if (count >= 1000) {
					const fixed = count >= 10000 ? Math.round(count / 1000) : Math.round(count / 100) / 10
					return `${fixed}k`
				}
				return Math.max(0, Math.floor(count)).toLocaleString('en-US')
			},
			initLuckyNumbers() {
				this.luckyNumbers = this.createLuckyNumbers()
				this.luckyMpResult = this.createLuckyMpResult()
			},
			createLuckyNumbers() {
				return Array.from({ length: 5 }, () => `${Math.floor(Math.random() * 10)}`)
			},
			createLuckyMpResult() {
				return Math.random() >= 0.5
			},
			refreshLuckyNumbers() {
				if (this.luckyRolling) return

				const finalNumbers = this.createLuckyNumbers()
				const finalMpResult = this.createLuckyMpResult()
				this.luckyRolling = true

				this.luckyRollTimer = setInterval(() => {
					this.luckyNumbers = this.createLuckyNumbers()
					this.luckyMpResult = this.createLuckyMpResult()
				}, 70)

				this.luckyRollStopTimer = setTimeout(() => {
					this.stopLuckyRoll()
					this.luckyNumbers = finalNumbers
					this.luckyMpResult = finalMpResult
				}, 780)
			},
			stopLuckyRoll() {
				if (this.luckyRollTimer) {
					clearInterval(this.luckyRollTimer)
					this.luckyRollTimer = null
				}

				if (this.luckyRollStopTimer) {
					clearTimeout(this.luckyRollStopTimer)
					this.luckyRollStopTimer = null
				}

				this.luckyRolling = false
			},
			getResultRollCacheKey(key) {
				return `HOME_DRAW_RESULT_ROLL:${key}`
			},
			hasResultRollPlayed(key) {
				if (!key) return true
				try {
					return !!uni.getStorageSync(this.getResultRollCacheKey(key))
				} catch (error) {
					return false
				}
			},
			markResultRollPlayed(key) {
				if (!key) return
				try {
					uni.setStorageSync(this.getResultRollCacheKey(key), Date.now())
				} catch (error) {
					// Storage failure should not block result rendering.
				}
			},
			handleActiveDrawResultSeen(key) {
				if (!this.activeDrawHasResult || this.hasResultRollPlayed(key)) return
				this.startResultRoll(key)
			},
			startResultRoll(key) {
				const finalNumbers = [...this.activeDrawCurrentNumbers]
				const finalMp = this.activeDrawCurrentMp
				if (!finalNumbers.length) return
				this.markResultRollPlayed(key)
				this.stopResultRoll()
				this.resultRolling = true
				this.resultRollNumbers = this.createLuckyNumbers()
				this.resultRollMp = this.createLuckyMpResult()
				this.resultRollTimer = setInterval(() => {
					this.resultRollNumbers = this.createLuckyNumbers()
					this.resultRollMp = this.createLuckyMpResult()
				}, 70)
				this.resultRollStopTimer = setTimeout(() => {
					this.stopResultRoll()
					this.resultRollNumbers = finalNumbers
					this.resultRollMp = finalMp
				}, 2000)
			},
			stopResultRoll() {
				if (this.resultRollTimer) {
					clearInterval(this.resultRollTimer)
					this.resultRollTimer = null
				}
				if (this.resultRollStopTimer) {
					clearTimeout(this.resultRollStopTimer)
					this.resultRollStopTimer = null
				}
				this.resultRolling = false
			},
			getActiveJackpotAmountText() {
				if (this.activeJackpotAmountRaw != null) {
					return this.formatJackpotRawAmount(this.activeJackpotAmountRaw)
				}
				return (this.homeData.jackpot && this.homeData.jackpot.amount) || '$0'
			},
			formatJackpotRawAmount(value) {
				const amount = Number(value)
				if (!Number.isFinite(amount)) return '$0'
				return `$${Math.max(0, Math.floor(amount)).toLocaleString('en-US')}`
			},
			syncJackpotDisplay(value) {
				const nextText = this.formatJackpotRawAmount(value)
				const previousRaw = this.jackpotDisplayRaw
				const nextRaw = Number(value)
				const animate = previousRaw !== null && Number.isFinite(nextRaw) && nextRaw !== Number(previousRaw)
				this.jackpotTrend = animate && nextRaw < Number(previousRaw) ? 'down' : 'up'
				this.jackpotDisplayRaw = Number.isFinite(nextRaw) ? nextRaw : null
				this.setRollingMetricChars({
					nextChars: nextText.split(''),
					animate,
					direction: this.jackpotTrend,
					charsProp: 'jackpotDisplayChars',
					changingProp: 'jackpotChangingIndexes',
					timersProp: 'jackpotDigitRollTimers',
					minDuration: 1000
				})
			},
			syncParticipantDisplay(value) {
				const nextRaw = Number(value || 0)
				const nextText = Math.max(0, Math.floor(Number.isFinite(nextRaw) ? nextRaw : 0)).toLocaleString('en-US')
				const previousRaw = this.participantDisplayRaw
				const animate = previousRaw !== null && Number.isFinite(nextRaw) && nextRaw !== Number(previousRaw)
				this.participantTrend = animate && nextRaw < Number(previousRaw) ? 'down' : 'up'
				this.participantDisplayRaw = Number.isFinite(nextRaw) ? nextRaw : 0
				this.participantDisplayText = nextText
				this.triggerParticipantAmountFade(animate)
			},
			triggerJackpotAmountBump(animate) {
				clearTimeout(this.jackpotAmountBumpTimer)
				this.jackpotAmountBump = false
				if (!animate) return
				this.$nextTick(() => {
					this.jackpotAmountBump = true
					this.jackpotAmountBumpTimer = setTimeout(() => {
						this.jackpotAmountBump = false
					}, 460)
				})
			},
			triggerParticipantAmountFade(animate) {
				clearTimeout(this.participantAmountFadeTimer)
				this.participantAmountFade = false
				if (!animate) return
				this.$nextTick(() => {
					this.participantAmountFade = true
					this.participantAmountFadeTimer = setTimeout(() => {
						this.participantAmountFade = false
					}, 380)
				})
			},
			stopMetricTextEffects() {
				clearTimeout(this.jackpotAmountBumpTimer)
				clearTimeout(this.participantAmountFadeTimer)
				this.jackpotAmountBumpTimer = null
				this.participantAmountFadeTimer = null
				this.jackpotAmountBump = false
				this.participantAmountFade = false
			},
			setRollingMetricChars({ nextChars, animate, direction, charsProp, changingProp, timersProp, minDuration = 0 }) {
				const previousChars = this[charsProp] || []
				if (!animate || previousChars.length !== nextChars.length) {
					this.stopMetricDigitRoll(timersProp)
					this[charsProp] = nextChars
					this[changingProp] = []
					return
				}

				const rollPlans = this.createMetricRollPlans(previousChars, nextChars, direction)
				if (!rollPlans.length) {
					this.stopMetricDigitRoll(timersProp)
					this[charsProp] = nextChars
					this[changingProp] = []
					return
				}

				this.startMetricDigitRoll({
					rollPlans,
					nextChars,
					charsProp,
					changingProp,
					timersProp,
					minDuration
				})
			},
			createMetricRollPlans(previousChars, nextChars, direction) {
				return nextChars.reduce((plans, targetChar, index) => {
					const startChar = previousChars[index]
					if (!this.isJackpotNumberChar(startChar) || !this.isJackpotNumberChar(targetChar) || startChar === targetChar) {
						return plans
					}
					plans.push({
						index,
						sequence: this.createMetricDigitSequence(Number(startChar), Number(targetChar), direction)
					})
					return plans
				}, [])
			},
			createMetricDigitSequence(startDigit, targetDigit, direction) {
				const sequence = []
				const stepDirection = direction === 'down' ? -1 : 1
				let current = startDigit
				do {
					current = (current + stepDirection + 10) % 10
					sequence.push(`${current}`)
				} while (current !== targetDigit)
				return sequence
			},
			startMetricDigitRoll({ rollPlans, nextChars, charsProp, changingProp, timersProp, minDuration = 0 }) {
				this.stopMetricDigitRoll(timersProp)
				this[charsProp] = [...this[charsProp]]
				this[changingProp] = rollPlans.map((plan) => plan.index)
				const maxSteps = Math.max(...rollPlans.map((plan) => plan.sequence.length), 1)
				const intervalMs = Math.max(70, Math.ceil(minDuration / maxSteps))

				let finishedCount = 0
				rollPlans.forEach((plan) => {
					let step = 0
					const timer = setInterval(() => {
						this.$set
							? this.$set(this[charsProp], plan.index, plan.sequence[step])
							: this[charsProp].splice(plan.index, 1, plan.sequence[step])
						step += 1

						if (step >= plan.sequence.length) {
							clearInterval(timer)
							finishedCount += 1
							if (finishedCount === rollPlans.length) {
								this[charsProp] = nextChars
								this[changingProp] = []
								this[timersProp] = []
							}
						}
					}, intervalMs)
					this[timersProp].push(timer)
				})
			},
			stopMetricDigitRoll(timersProp) {
				;(this[timersProp] || []).forEach((timer) => clearInterval(timer))
				this[timersProp] = []
			},
			initJackpotPool() {
				const mockJackpot = fetchMockJackpotPool()
				this.setJackpotAmount(mockJackpot.amountCents, false)
				this.scheduleNextJackpotChange()
			},
			scheduleNextJackpotChange() {
				this.stopJackpotTimer()
				const delay = getNextJackpotDelay()
				this.jackpotTimer = setTimeout(() => {
					this.updateJackpotAmount()
					this.scheduleNextJackpotChange()
				}, delay)
			},
			updateJackpotAmount() {
				const nextJackpot = createNextJackpotAmount(this.jackpotAmountCents)

				this.jackpotTrend = nextJackpot.trend
				this.setJackpotAmount(nextJackpot.amountCents, true)
			},
			setJackpotAmount(amountCents, animate) {
				const previousChars = this.jackpotDisplayChars
				const nextChars = formatJackpotAmount(amountCents).split('')

				this.jackpotAmountCents = amountCents

				if (!animate || previousChars.length !== nextChars.length) {
					this.stopJackpotDigitRoll()
					this.jackpotDisplayChars = nextChars
					this.jackpotChangingIndexes = []
					return
				}

				const rollPlans = this.createJackpotRollPlans(previousChars, nextChars)
				if (!rollPlans.length) {
					this.stopJackpotDigitRoll()
					this.jackpotDisplayChars = nextChars
					this.jackpotChangingIndexes = []
					return
				}

				this.startJackpotDigitRoll(rollPlans, nextChars)
			},
			createJackpotRollPlans(previousChars, nextChars) {
				return nextChars.reduce((plans, targetChar, index) => {
					const startChar = previousChars[index]
					if (!this.isJackpotNumberChar(startChar) || !this.isJackpotNumberChar(targetChar) || startChar === targetChar) {
						return plans
					}

					plans.push({
						index,
						sequence: this.createJackpotDigitSequence(Number(startChar), Number(targetChar))
					})
					return plans
				}, [])
			},
			createJackpotDigitSequence(startDigit, targetDigit) {
				const sequence = []
				const direction = this.jackpotTrend === 'down' ? -1 : 1
				let current = startDigit

				do {
					current = (current + direction + 10) % 10
					sequence.push(`${current}`)
				} while (current !== targetDigit)

				return sequence
			},
			startJackpotDigitRoll(rollPlans, nextChars) {
				this.stopJackpotDigitRoll()
				this.jackpotDisplayChars = [...this.jackpotDisplayChars]
				this.jackpotChangingIndexes = rollPlans.map((plan) => plan.index)

				let finishedCount = 0
				rollPlans.forEach((plan) => {
					let step = 0
					const timer = setInterval(() => {
						this.$set
							? this.$set(this.jackpotDisplayChars, plan.index, plan.sequence[step])
							: this.jackpotDisplayChars.splice(plan.index, 1, plan.sequence[step])
						step += 1

						if (step >= plan.sequence.length) {
							clearInterval(timer)
							finishedCount += 1

							if (finishedCount === rollPlans.length) {
								this.jackpotDisplayChars = nextChars
								this.jackpotChangingIndexes = []
								this.jackpotDigitRollTimers = []
							}
						}
					}, 70)
					this.jackpotDigitRollTimers.push(timer)
				})
			},
			isJackpotNumberChar(char) {
				return /\d/.test(char)
			},
			stopJackpotTimer() {
				if (!this.jackpotTimer) return
				clearTimeout(this.jackpotTimer)
				this.jackpotTimer = null
			},
			stopJackpotPool() {
				this.stopJackpotTimer()
				this.stopJackpotDigitRoll()
				this.jackpotChangingIndexes = []
			},
			stopJackpotDigitRoll() {
				this.jackpotDigitRollTimers.forEach((timer) => clearInterval(timer))
				this.jackpotDigitRollTimers = []
			},
			handleAddDrawReminder() {
				const event = this.buildDrawReminderEvent()
				if (!event) return

				if (typeof uni.addPhoneCalendar === 'function') {
					uni.addPhoneCalendar({
						title: event.title,
						startTime: Math.floor(event.startTime / 1000),
						endTime: Math.floor(event.endTime / 1000),
						alarm: true,
						alarmOffset: 600,
						notes: event.notes,
						success: () => {
							uni.showToast({
								title: this.$t('home.reminderAdded') || 'Reminder added',
								icon: 'success'
							})
						},
						fail: () => {
							this.saveFallbackReminder(event)
						}
					})
					return
				}

				this.saveFallbackReminder(event)
			},
			handleNextDrawAction() {
				this.navigateToBet()
			},
			onDrawBoardNumbersTap() {
				const kind = this.drawHubBoard && this.drawHubBoard.kind
				if (kind === 'current') {
					this.toggleCurrentResultStats()
					return
				}
				if (kind === 'previous') {
					this.togglePreviousResultStats()
					return
				}
				if (kind === 'lucky') this.handleLuckyBetAction()
			},
			handleLuckyBetAction() {
				if (this.luckyRolling) return
				const nextDraw = this.activeDrawSchedule || {}
				const numbers = this.luckyNumbers.map((num) => Number(num)).filter((num) => Number.isFinite(num))
				if (numbers.length !== 5) return
				uni.setStorageSync('LIVE_BET_FOLLOW_PREFILL', {
					createdAt: Date.now(),
					source: 'lucky',
					bet: {
						playName: this.$t('home.luckyNumbers'),
						summary: numbers.join(''),
						tokens: numbers.map((num) => ({ text: `${num}` })),
						detailLines: [
							{ label: this.$t('home.betNumber'), value: numbers.join('') },
							{ label: 'MP', value: this.luckyMpResult ? '✓' : '×' }
						],
						source: 'lucky',
						submitItem: {
							playCode: 'PACKS',
							modeKey: 'packs',
							numbers,
							positions: [],
							selectedKeys: [],
							sumItemKey: '',
							dragonPositions: [],
							tigerPositions: [],
							danRows: [],
							unposN: null,
							unposDigits: [],
							danDigits: [],
							tuoDigits: [],
							mergeMode: false,
							packsQuantities: {
								DIRECTA_5: 1,
								DIRECTA_4: 1,
								DIRECTA_3: 1,
								PAR_INICIAL: 1,
								PAR_FINAL: 1,
								INICIAL: 1,
								FINAL: 1
							},
							basePrizeRef: '',
							unitAmount: 1,
							mpAmount: 0,
							mpAuto: !!this.luckyMpResult,
							quantity: 1
						}
					}
				})
				const params = []
				if (nextDraw.issueNo) params.push(`session=${encodeURIComponent(nextDraw.issueNo)}`)
				params.push('liveFollow=1')
				params.push('source=lucky')
				params.push('mode=PACKS')
				uni.navigateTo({
					url: `/tris?${params.join('&')}`
				})
			},
			navigateToBet(extraParams = {}) {
				const nextDraw = this.activeDrawSchedule || {}
				const params = []
				if (nextDraw.issueNo) params.push(`session=${encodeURIComponent(nextDraw.issueNo)}`)
				Object.keys(extraParams).forEach((key) => {
					const value = extraParams[key]
					if (value !== undefined && value !== null && value !== '') {
						params.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
					}
				})
				uni.navigateTo({
					url: `/tris${params.length ? '?' + params.join('&') : ''}`
				})
			},
			openLiveDraw() {
				const url = 'https://www.loterianacional.gob.mx/Home/Resultados'
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank')
					return
				}
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
					return
				}
				uni.setClipboardData({
					data: url,
					success: () => {
						uni.showToast({
							title: this.$t('common.copySuccess'),
							icon: 'success'
						})
					}
				})
			},
			buildDrawReminderEvent() {
				const nextDraw = this.activeDrawSchedule || {}
				const startTime = Number(nextDraw.nextDrawTime)
				if (!startTime || startTime <= Date.now()) {
					uni.showToast({
						title: this.$t('home.reminderUnavailable') || 'No upcoming draw',
						icon: 'none'
					})
					return null
				}

				const drawName = nextDraw.name || this.$t('home.nextDraw')
				const issueText = nextDraw.issueNo ? this.$t('home.issueNo', { issue: nextDraw.issueNo }) : ''
				const title = `${drawName} ${this.$t('home.nextDraw')}`
				const notes = [issueText, this.$t('home.reminderNote')].filter(Boolean).join(' ')

				return {
					title,
					notes,
					startTime,
					endTime: startTime + 15 * 60 * 1000
				}
			},
			saveFallbackReminder(event) {
				try {
					uni.setStorageSync('nextDrawReminder', event)
				} catch (error) {
					// Storage failure should not block the user-facing calendar fallback.
				}

				if (this.tryDownloadCalendarFile(event)) {
					uni.showToast({
						title: this.$t('home.calendarFileReady') || 'Calendar file ready',
						icon: 'none'
					})
					return
				}

				uni.showModal({
					title: this.$t('home.addReminder') || 'Add reminder',
					content: this.$t('home.reminderSavedInApp') || 'Reminder saved in app.',
					showCancel: false
				})
			},
			tryDownloadCalendarFile(event) {
				if (typeof window === 'undefined' || typeof document === 'undefined' || typeof Blob === 'undefined') {
					return false
				}

				const icsContent = this.createCalendarFileContent(event)
				const objectUrlApi = window.URL || window.webkitURL
				if (!objectUrlApi) {
					return false
				}

				const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
				const link = document.createElement('a')
				const url = objectUrlApi.createObjectURL(blob)
				link.href = url
				link.download = 'tris-next-draw.ics'
				link.style.display = 'none'
				document.body.appendChild(link)
				link.click()
				document.body.removeChild(link)
				objectUrlApi.revokeObjectURL(url)
				return true
			},
			createCalendarFileContent(event) {
				const now = this.formatIcsDate(Date.now())
				const start = this.formatIcsDate(event.startTime)
				const end = this.formatIcsDate(event.endTime)
				const uid = `tris-${event.startTime}@lottery`
				return [
					'BEGIN:VCALENDAR',
					'VERSION:2.0',
					'PRODID:-//TRIS//Next Draw//EN',
					'BEGIN:VEVENT',
					`UID:${uid}`,
					`DTSTAMP:${now}`,
					`DTSTART:${start}`,
					`DTEND:${end}`,
					`SUMMARY:${this.escapeIcsText(event.title)}`,
					`DESCRIPTION:${this.escapeIcsText(event.notes)}`,
					'BEGIN:VALARM',
					'ACTION:DISPLAY',
					'TRIGGER:-PT10M',
					`DESCRIPTION:${this.escapeIcsText(event.title)}`,
					'END:VALARM',
					'END:VEVENT',
					'END:VCALENDAR'
				].join('\r\n')
			},
			formatIcsDate(timestamp) {
				return new Date(timestamp).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
			},
			escapeIcsText(text) {
				return String(text || '')
					.replace(/\\/g, '\\\\')
					.replace(/;/g, '\\;')
					.replace(/,/g, '\\,')
					.replace(/\n/g, '\\n')
			},
			/* ── 首页统一主时钟 ──
			   之前首页同时跑着 5 个常驻定时器（TRIS 1s、CHISPAZO 1s、红包 1s、
			   在线人数 2.6s、下注时长 10s）+ 1 个 7s 节拍器，浏览器每秒要醒 4~5 次。
			   现在只保留 1 个 1s 心跳，其余按整秒取模分频，唤醒次数降到 1 次/秒。 */
			startHomeClock() {
				this.stopHomeClock()
				this._clockTick = 0
				// 进场先对齐 CHISPAZO 剩余秒数（只发一次请求，之后本地走秒）
				this.startChisHomeCountdown()
				this.runDecorBeat()
				this.onHomeClockTick()
				this.homeClockTimer = setInterval(() => this.onHomeClockTick(), 1000)
			},
			stopHomeClock() {
				if (this.homeClockTimer) {
					clearInterval(this.homeClockTimer)
					this.homeClockTimer = null
				}
				this.stopRedMoneyClock()
				this.stopDecorBeat()
			},
			onHomeClockTick() {
				if (!this.pageVisible) return
				const tick = (this._clockTick = (this._clockTick || 0) + 1)
				this.previousCountdownDisplay = this.cloneCountdownDisplay()
				this.currentTime = Date.now()
				this.tickChisHomeRemain()
				this.tickRedMoneyClock()
				// 热门在线人数：3s 抖动一次（原来的 2.6s 不是整秒，无法并入同一时钟）
				if (tick % 3 === 0) this.tickPopularOnlineCounts()
				// 下注时长文案：10s 刷新一次
				if (tick % 10 === 0) this.liveBetTimeNow = Date.now()
				// 装饰节拍：每 7s 一拍（转盘 / 签到角标 / 红点光圈 / 中奖播报推进）
				if (tick % 7 === 0) this.runDecorBeat()
			},
			tickChisHomeRemain() {
				if (this.chisHomeRemain == null || this.chisHomeRemain <= 0 || !this._chisHomeDeadline) return
				this.chisHomeRemain = Math.max(0, Math.ceil((this._chisHomeDeadline - Date.now()) / 1000))
			},

			/* ── 首页 CHISPAZO 入口卡倒计时 ──
			   进入 / 切回首页时用服务器 remainSeconds 校准一次，之后本地每秒走秒；
			   不再按状态定时轮询接口，停留期间的跨期更新交给下次进入/切回。 */
			// 只做一次性对齐（拉接口 + 记 deadline），走秒由主时钟的 tickChisHomeRemain 负责
			startChisHomeCountdown() {
				this.loadChisHomeCountdown()
			},
			loadChisHomeCountdown() {
				if (this._chisHomeLoading) return
				this._chisHomeLoading = true
				queryChispazoCountdown()
					.then((data) => this.applyChisHomeCountdown(data))
					.catch(() => { /* 静默失败，下次进入/切回首页再拉 */ })
					.finally(() => { this._chisHomeLoading = false })
			},
			applyChisHomeCountdown(data) {
				if (!data) return
				// remainSeconds 已由后端按服务器时钟算好，本地只做递减，无需解析 nowTime
				const batchNo = String(data.batchNo == null ? '' : data.batchNo)
				const rawRemain = data.remainSeconds
				const remain = rawRemain === null || rawRemain === undefined || rawRemain === '' ? null : Math.max(0, Math.floor(Number(rawRemain)))
				const drawStatus = data.drawStatus === null || data.drawStatus === undefined || data.drawStatus === '' ? null : Number(data.drawStatus)
				const resultNumbers = String(data.resultNumbers == null ? '' : data.resultNumbers)

				if (this.chisHomeBatchNo && batchNo && batchNo !== this.chisHomeBatchNo) {
					this.chisHomeResultNumbers = ''
					this.chisHomeDrawStatus = null
				}
				this.chisHomeBatchNo = batchNo
				this.chisHomeDrawStatus = Number.isFinite(drawStatus) ? drawStatus : null
				this.chisHomeResultNumbers = resultNumbers

				if (remain != null && Number.isFinite(remain) && remain > 0) {
					this.chisHomeRemain = remain
					this._chisHomeDeadline = Date.now() + remain * 1000
				} else if (remain === 0) {
					this.chisHomeRemain = 0
					this._chisHomeDeadline = 0
				} else {
					this.chisHomeRemain = null
					this._chisHomeDeadline = 0
				}
			},
			cloneCountdownDisplay() {
				return this.countdownDisplay.map((item) => ({ ...item }))
			},
			getCountdownDigits(value) {
				return String(value || '00').padStart(2, '0').slice(-2).split('')
			},
			getPreviousCountdownValue(unitIndex) {
				const previousItem = this.previousCountdownDisplay[unitIndex]
				const currentItem = this.countdownDisplay[unitIndex]
				return (previousItem && previousItem.value) || (currentItem && currentItem.value) || '00'
			},
			getPreviousCountdownDigit(unitIndex, digitIndex, fallback) {
				return this.getCountdownDigits(this.getPreviousCountdownValue(unitIndex))[digitIndex] || fallback
			},
			shouldFlipDigit(unitIndex, digitIndex, digit) {
				return this.getPreviousCountdownDigit(unitIndex, digitIndex, digit) !== digit
			},
			getCountdownUnitLabel(index) {
				return [this.$t('home.hourShort'), this.$t('home.minuteShort'), this.$t('home.secondShort')][index] || ''
			},
			initLiveBets() {
				this.liveBets = createInitialLiveBets(5, this.liveGameBetConfig, this.getLiveBetI18nOptions())
			},
			initWinNoticeMessages() {
				const cached = this.getCachedWinNoticeMessages()
				if (cached.length) {
					this.winNoticeMessages = cached
					return
				}
				const count = 2 + Math.floor(Math.random() * 4)
				const used = new Set()
				this.winNoticeMessages = Array.from({ length: count }, () => {
					let userName = getRandomLiveBetUserName()
					let guard = 0
					while (used.has(userName) && guard < 8) {
						userName = getRandomLiveBetUserName()
						guard += 1
					}
					used.add(userName)
					return this.$t('home.winNotice', {
						name: this.maskNoticeUserName(userName),
						amount: this.formatNoticePrize(this.createRandomWinPrize())
					})
				})
				this.cacheWinNoticeMessages(this.winNoticeMessages)
			},
			getCachedWinNoticeMessages() {
				try {
					const cached = uni.getStorageSync(this.getWinNoticeCacheKey())
					if (!cached || typeof cached !== 'object') return []
					const expired = Date.now() - Number(cached.createdAt || 0) >= WIN_NOTICE_CACHE_TTL
					const messages = Array.isArray(cached.messages)
						? cached.messages.filter((item) => {
							const text = String(item || '')
							return text && !text.includes('{name}') && !text.includes('{user}') && !text.includes('$$')
						})
						: []
					return expired ? [] : messages
				} catch (error) {
					return []
				}
			},
			cacheWinNoticeMessages(messages) {
				try {
					uni.setStorageSync(this.getWinNoticeCacheKey(), {
						createdAt: Date.now(),
						messages: Array.isArray(messages) ? messages : []
					})
				} catch (error) {}
			},
			createRandomWinPrize() {
				const rate = Math.random() * 100
				if (rate < 80) return this.randomPrizeAmount(500, 5000)
				if (rate < 95) return this.randomPrizeAmount(5000, 10000)
				if (rate < 99) return this.randomPrizeAmount(10000, 50000)
				if (rate < 99.95) return this.randomPrizeAmount(50000, 200000)
				return this.randomPrizeAmount(200000, 1000000)
			},
			randomPrizeAmount(min, max) {
				return Math.floor(min + Math.random() * (max - min + 1))
			},
			formatNoticePrize(amount) {
				const value = Number(amount)
				return Math.max(0, Math.floor(Number.isFinite(value) ? value : 0)).toLocaleString('en-US')
			},
			maskNoticeUserName(userName) {
				const text = String(userName || '').trim()
				if (!text) return '***'
				const chars = Array.from(text)
				return `${chars.slice(0, Math.min(4, chars.length)).join('')}***`
			},
			startLiveBetFeed() {
				this.stopLiveBetFeed()
				// 下注时长文案立即刷一次，之后由主时钟每 10s 更新
				this.liveBetTimeNow = Date.now()
				this.scheduleNextLiveBet()
			},
			stopLiveBetFeed() {
				if (this.liveBetTimer) {
					clearTimeout(this.liveBetTimer)
					this.liveBetTimer = null
				}
			},
			scheduleNextLiveBet() {
				if (this.liveBetDetailVisible) return
				const delay = getNextLiveBetDelay()
				this.liveBetTimer = setTimeout(() => {
					this.replaceLiveBet()
					this.scheduleNextLiveBet()
				}, delay)
			},
			replaceLiveBet() {
				const maxItems = 100
				const nextBet = this.createLiveBet()
				this.liveBets = [
					nextBet,
					...this.liveBets.map((bet) => ({ ...bet, isFresh: false }))
				].slice(0, maxItems)
			},
			createLiveBet() {
				return createRandomLiveBet(this.liveGameBetConfig, this.getLiveBetI18nOptions())
			},
			getLiveBetI18nOptions() {
				return {
					locale: typeof this.$getLocale === 'function' ? this.$getLocale() : 'es-MX'
				}
			},
			getWinNoticeCacheKey() {
				const locale = typeof this.$getLocale === 'function' ? this.$getLocale() : 'es-MX'
				return `${WIN_NOTICE_CACHE_KEY}:${locale}`
			},
			openLiveBetDetail(bet) {
				this.stopLiveBetFeed()
				const normalized = normalizeLiveBetAmounts(bet, this.liveGameBetConfig)
				this.activeLiveBet = {
					...normalized,
					maskedUserName: this.maskUserName(normalized.userName || '')
				}
				this.liveBetDetailVisible = true
			},
			closeLiveBetDetail() {
				this.liveBetDetailVisible = false
				this.activeLiveBet = null
				this.startLiveBetFeed()
			},
			getFollowBetPeriodNos() {
				const draw = this.activeDrawSchedule || {}
				const periodNo = draw.issueNo || draw.periodNo || draw.session || draw.sublabel
				return periodNo ? [String(periodNo)] : []
			},
			isAdvancedLiveBetPlay(item) {
				const code = String((item && item.playCode) || '').toUpperCase()
				const advancedCodes = [
					'SUM',
					'SPAN',
					'POSITION_BSOE',
					'SUM_BSOE',
					'PAIR',
					'PATTERN_COMBO',
					'STRAIGHT',
					'DRAGON_TIGER',
					'COMPOUND',
					'POSITION_DAN',
					'NO_POSITION_DAN',
					'DAN_TUO'
				]
				return advancedCodes.indexOf(code) !== -1
			},
			getLiveBetModeParam(item) {
				const playCode = String((item && item.playCode) || '')
				const modeKey = String((item && item.modeKey) || '')
				const configCodeMap = {
					positionBsoe: 'POSITION_BSOE',
					sumBsoe: 'SUM_BSOE',
					positionDan: 'POSITION_DAN',
					noPositionDan: 'NO_POSITION_DAN',
					danTuo: 'DAN_TUO'
				}
				if (configCodeMap[modeKey]) return configCodeMap[modeKey]
				if (playCode === 'POSITION_DAN') return playCode
				if (playCode === 'NO_POSITION_DAN') return playCode
				if (modeKey.indexOf('_') !== -1) return modeKey
				if (playCode.indexOf('_') !== -1) return playCode
				return modeKey || playCode || (item && item.basePrizeRef) || ''
			},
			goBetWithLiveBet() {
				if (!this.activeLiveBet) return
				if (!isLoggedIn(this.authSession)) {
					this.liveBetDetailVisible = false
					this.activeLiveBet = null
					this.startLiveBetFeed()
					this.goAuth('login')
					return
				}
				const periodNos = this.getFollowBetPeriodNos()
				const item = this.activeLiveBet.submitItem
				if (!item || !item.playCode) {
					uni.showToast({
						title: this.$t('home.liveBetInvalid'),
						icon: 'none'
					})
					return
				}
				const payload = {
					createdAt: Date.now(),
					bet: {
						playName: this.activeLiveBet.playName,
						summary: this.activeLiveBet.summary,
						tokens: this.activeLiveBet.tokens || [],
						detailLines: this.activeLiveBet.detailLines || [],
						submitItem: { ...item }
					}
				}
				uni.setStorageSync('LIVE_BET_FOLLOW_PREFILL', payload)
				this.liveBetDetailVisible = false
				this.activeLiveBet = null
				this.startLiveBetFeed()
				const params = []
				if (periodNos[0]) params.push(`session=${encodeURIComponent(periodNos[0])}`)
				params.push(`liveFollow=1`)
				if (this.isAdvancedLiveBetPlay(item)) params.push(`tab=advanced`)
				params.push(`mode=${encodeURIComponent(this.getLiveBetModeParam(item))}`)
				uni.navigateTo({
					url: `/tris?${params.join('&')}`
				})
			},
			drawStatusLabel(status) {
				const normalizedStatus = Number(status)
				if (normalizedStatus === 0) return this.$t('home.waitDraw')
				if (normalizedStatus === 1) return this.$t('home.selling')
				if (normalizedStatus === 2) return this.$t('home.closed')
				if (normalizedStatus === 3) return this.$t('home.drawing')
				if (normalizedStatus === 4) return this.$t('home.done')
				if (normalizedStatus === 5) return this.$t('home.cancelled')
				return ''
			},
			formatIssueNo(issueNo) {
				const value = String(issueNo || '').trim()
				return value ? `#${value}` : ''
			},
			formatWinnerCount(value) {
				const count = Number(value)
				const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)).toLocaleString() : '0'
				return this.$t('home.peopleCount', { count: safeCount })
			},
			formatPrizeAmount(value) {
				const amount = Number(value)
				if (!Number.isFinite(amount)) return '$0.00'
				return `$${amount.toLocaleString('en-US', {
					minimumFractionDigits: 2,
					maximumFractionDigits: 2
				})}`
			},
			drawStatusClass(status) {
				const normalizedStatus = Number(status)
				return {
					upcoming: normalizedStatus === 0,
					selling: normalizedStatus === 1,
					closed: normalizedStatus === 2,
					drawing: normalizedStatus === 3,
					done: normalizedStatus === 4,
					cancelled: normalizedStatus === 5
				}
			},
			maskUserName(userName) {
				if (!userName) return '***'
				return `${userName.slice(0, 3)}***`
			},
			formatLiveBetTime(createdAt) {
				const seconds = Math.max(0, Math.floor((this.liveBetTimeNow - (createdAt || this.liveBetTimeNow)) / 1000))
				return this.$t('home.secondsAgo', { seconds })
			},
			handleViewAllResults() {
				uni.navigateTo({
					url: '/results-history'
				})
			},
			openHispazoo() {
				uni.navigateTo({
					url: '/hispazoo'
				})
			},
			refreshUserInfo() {
				if (this.balanceRefreshing) return
				this.balanceRefreshing = true
				const minDelay = new Promise(resolve => setTimeout(resolve, 500))
				Promise.all([refreshGlobalUserInfo({ force: true }), minDelay])
					.then(() => {
						this.$emit('session-updated')
					})
					.catch(() => {})
					.finally(() => {
						this.balanceRefreshing = false
					})
			},
		}
	}
</script>

<style>
	page {
		background: #0A0A0A;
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

	.page {
		/* 不能给底部加 margin：会把 document 撑得比视口高，让文档变成第二个滚动层
		   （滑到底/顶要滑两次、fixed 底栏错位露出黑边）；底部留白由滚动内容内部的 padding 承担 */
		height: 100%;
		min-height: 0;
		color: var(--th-tx-strong);
		background: transparent;
	}

	/* 锁屏/切后台时一次性停掉本页所有无限动画，避免持续合成耗电发烫；切回自动恢复 */
	.lobby-page.is-page-hidden *,
	.lobby-page.is-page-hidden *::before,
	.lobby-page.is-page-hidden *::after {
		animation-play-state: paused !important;
	}

	.app-shell {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		min-height: 0;
		/* 底部固定导航高 112rpx + 安全区，留白必须放在滚动内容内部（原来加在 .page 的
		   margin-bottom 会撑高 document 造成双滚动层 bug），这里给足间距防止内容被遮挡 */
		padding-bottom: calc(200rpx + env(safe-area-inset-bottom));
	}

	.topbar {
		position: sticky;
		top: 0;
		z-index: 10;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		padding: 20rpx 30rpx 16rpx;
		background: var(--th-home-header-bg);
		backdrop-filter: blur(18px);
	}

	.topbar-left {
		display: flex;
		align-items: center;
		gap: 22rpx;
		min-width: 0;
	}

	.icon-btn,
	.bell-btn,
	.support-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 52rpx;
		height: 52rpx;
		border-radius: 12rpx;
	}

	.menu-btn {
		flex-direction: column;
		gap: 8rpx;
	}

	.menu-btn text {
		width: 34rpx;
		height: 4rpx;
		border-radius: 999rpx;
		background: var(--th-home-header-text);
	}

	.brand-mark {
		display: block;
		color: var(--th-home-header-text);
		font-size: 38rpx;
		font-weight: 900;
		font-style: italic;
		line-height: 1;
		text-shadow: 0 0 4rpx #0ed85d, 0 0 14rpx rgba(13, 216, 93, 0.8);
	}

	.brand-logo {
		display: block;
		height: 66rpx;
		max-width: 320rpx;
	}

	.account-actions {
		display: flex;
		align-items: center;
		gap: 12rpx;
		flex-shrink: 0;
	}

	.account-actions.is-guest {
		gap: 10rpx;
		margin-left: auto;
		transform: translateX(10rpx);
	}

	.bell-btn,
	.support-btn {
		position: relative;
		background: rgba(var(--th-home-header-ink-rgb), 0.1);
	}

	.bell-dot {
		position: absolute;
		top: 8rpx;
		right: 8rpx;
		width: 14rpx;
		height: 14rpx;
		border: 3rpx solid var(--th-dk-07101a);
		border-radius: 50%;
		background: #ff284f;
	}

	.fund-menu {
		position: relative;
		flex-shrink: 0;
	}

	.fund-btn {
		display: flex;
		align-items: center;
		height: 52rpx;
		overflow: hidden;
		border-radius: 14rpx;
		background: var(--th-home-header-fund-bg);
		box-shadow: 0 10rpx 22rpx rgba(var(--th-accent-rgb), 0.22);
		color: var(--th-home-header-fund-text);
	}

	.fund-action {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		height: 100%;
		padding: 0 14rpx 0 16rpx;
	}

	.fund-plus {
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1;
	}

	.fund-label {
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
	}

	.fund-arrow {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 42rpx;
		height: 100%;
		border-left: 1rpx solid rgba(var(--th-home-header-fund-divider-rgb), 0.18);
		background: var(--th-home-header-fund-arrow-bg);
	}

	.fund-dropdown {
		position: absolute;
		top: calc(100% + 10rpx);
		right: 0;
		z-index: 20;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-width: 132rpx;
		height: 54rpx;
		padding: 0 16rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		border-radius: 14rpx;
		background: rgba(var(--th-dk-09141f-rgb), 0.96);
		box-shadow: 0 18rpx 38rpx rgba(var(--th-shadow-rgb), 0.34);
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 22rpx;
		font-weight: 700;
		white-space: nowrap;
	}

	.fund-dropdown-icon {
		font-size: 28rpx;
		font-weight: 900;
		color: #ff6f82;
	}

	.top-auth-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 64rpx;
		padding: 0 14rpx;
		margin: 0;
		border: 0;
		border-radius: 14rpx;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
	}

	.top-auth-btn::after {
		border: 0;
	}

	.top-auth-btn.ghost {
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.42);
		background: rgba(var(--th-accent-rgb), 0.08);
		color: var(--th-accent);
	}

	.top-auth-btn.solid {
		background: var(--th-home-header-primary-bg);
		color: var(--th-home-header-primary-text);
		box-shadow: 0 8rpx 18rpx rgba(var(--th-accent-rgb), 0.18);
	}

	.content-scroll {
		box-sizing: border-box;
		height: calc(var(--real-vh, 100lvh) - 94rpx);
		overflow-y: auto;
		overscroll-behavior: none;
	}

	/* 玩法弹窗在 content-scroll 内部，而 content-scroll 自带 position:relative;z-index:1，
	   形成层叠上下文把弹窗锁死在 z:1——无论弹窗自己写多高都盖不过 topbar(z:10) 和悬浮广告(z:18)。
	   弹窗打开时整体抬到最上层（此时遮罩铺满全屏，顶栏被盖住正是预期） */
	.content-scroll.is-sheet-open {
		z-index: 100000;
	}

	.layout-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		/* 轮播图注释下线后，补回原轮播 margin-top 撑出的顶部空间，避免角标被顶栏切掉 */
		padding: 32rpx 28rpx 0;
		gap: 28rpx;
	}

	.home-notice-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin: 8rpx 0 0rpx;
		padding: 0 14rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 12rpx;
		background: rgba(var(--th-dk-07131e-rgb), 0.86) !important;
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.05);
		overflow: hidden;
	}

	.notice-sound {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 56rpx;
		height: 44rpx;
		border-radius: 10rpx;
	}

	/* viewBox 1490×1024，宽高比约 1.45，按比例设置 */
	.notice-svg {
		display: block;
		width: 54rpx;
		height: 40rpx;
		color: var(--th-accent);
	}

	.sv-w1 { animation: svWavePulse 0.8s ease-in-out 0s   infinite both; }
	.sv-w2 { animation: svWavePulse 0.8s ease-in-out 0.2s infinite both; }

	@keyframes svWavePulse {
		0%, 100% { opacity: 0; }
		50%      { opacity: 1; }
	}

	.home-notice {
		flex: 1;
		min-width: 0;
		margin: 0;
    background: transparent !important;
    padding-left: 0 !important;
	}

	.home-notice ::v-deep .uni-noticebar,
	.home-notice ::v-deep .uni-noticebar__content {
		background: transparent !important;
	}

	.home-notice ::v-deep .uni-noticebar {
		margin: 0 !important;
		padding: 0 !important;
		height: 64rpx;
		border-radius: 12rpx;
	}

	.home-notice ::v-deep .uni-noticebar__content-text,
	.home-notice ::v-deep .uni-noticebar__content-wrapper {
		color: rgba(var(--th-tx-rgb), 0.92) !important;
		font-size: 22rpx;
		font-weight: 700;
	}

	.main-column,
	.side-column {
		display: flex;
		flex-direction: column;
		gap: 28rpx;
		min-width: 0;
	}

	.panel,
	.feature-bar {
		box-sizing: border-box;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		border-radius: 16rpx;
		background: linear-gradient(145deg, rgba(var(--th-dk-0c1927-rgb), 0.95), rgba(var(--th-dk-050f18-rgb), 0.96));
		box-shadow: 0 18rpx 44rpx rgba(var(--th-shadow-rgb), 0.22);
	}

	.jackpot-copy {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		width: 100%;
		height: 100%;
		text-align: center;
	}

	.section-label,
	.promo-label {
		color: rgba(var(--th-ink-rgb), 0.78);
		font-size: 24rpx;
		font-weight: 700;
		letter-spacing: 0;
	}

	.primary-btn,
	.secondary-btn,
	.wide-btn,
	.lucky-bet-btn,
	.small-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 8rpx;
		background: linear-gradient(180deg, var(--th-accent-bright), var(--th-accent));
		color: var(--th-on-accent);
		font-size: 22rpx;
		font-weight: 800;
	}

	.primary-btn {
		min-width: 170rpx;
		height: 62rpx;
		margin-top: 36rpx;
		padding: 0 22rpx;
	}

	.primary-btn.compact {
		min-width: 160rpx;
		height: 56rpx;
		margin-top: 20rpx;
	}

	.secondary-btn {
		min-width: 250rpx;
		height: 62rpx;
		margin-top: 30rpx;
		background: linear-gradient(180deg, #8b42d6, #4c1c83);
	}

	.mode-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18rpx;
	}

	.game-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-width: 0;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 16rpx;
		background: rgba(var(--th-dk-0b1a28-rgb), 0.9);
	}

	.mode-icon {
		width: 92rpx;
		height: 92rpx;
	}

	.mode-icon.large {
		width: 92rpx;
		height: 92rpx;
	}

	.green {
		background: linear-gradient(145deg, rgba(7, 80, 45, 0.95), rgba(var(--th-dk-06181a-rgb), 0.95));
	}

	.blue {
		background: linear-gradient(145deg, rgba(9, 70, 137, 0.92), rgba(var(--th-dk-041226-rgb), 0.95));
	}

	.purple {
		background: linear-gradient(145deg, rgba(104, 28, 130, 0.92), rgba(var(--th-dk-190f2a-rgb), 0.96));
	}

	.gold {
		background: linear-gradient(145deg, rgba(126, 76, 16, 0.92), rgba(var(--th-dk-201308-rgb), 0.96));
	}

	.mode-title {
		display: block;
		margin-top: 0;
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.15;
		text-align: left;
	}

	.next-draw-card {
		position: relative;
		padding: 28rpx;
	}

	.draw-hub-card {
		position: relative;
		padding: 0;
		overflow: visible;
		border: 1rpx solid rgba(212, 175, 55, 0.4);
		border-radius: 20rpx;
		background-color: #0a0a0a;
		background-image: none;
		box-shadow: none;
	}

	/* 卡片底部的官方结算说明 */
	.draw-hub-note-icon {
		flex-shrink: 0;
	}

	.draw-hub-note {
		display: flex;
		align-items: center;
		gap: 10rpx;
		/* 横向 28rpx 与 .draw-hub-body 的 padding 对齐，否则会比上面各块宽出一截 */
		margin: 0 28rpx 18rpx;
		padding-top: 14rpx;
		border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		color: var(--th-accent);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.35;
	}

	/* 水印：原图 1774×887（2:1），压在内容下层，卡片的 overflow:hidden 负责裁掉出血部分 */
	.draw-hub-watermark {
		position: absolute;
		top: 44rpx;
		left: 26rpx;
		z-index: 0;
		width: 640rpx;
		height: 320rpx;
		/*
			水印描边是 rgb(122,200,142) 的中浅绿，同一个透明度在两个主题下差别极大：
			压在深色卡底(12,30,46)上对比度够，压在浅色卡底(250,252,254)上几乎隐形。
			所以按主题分开给值，而不是取一个折中值两边都不讨好。
		*/
		opacity: 0.22;
		/* 绕自身中心倾斜：用 transform-origin:0 0 会把右端甩出卡片，大半被裁掉 */
		transform: rotate(-14deg);
		pointer-events: none;
	}

	html[data-theme='light'] .draw-hub-watermark {
		opacity: 0.5;
	}

	/* 内容整体抬到水印之上 */
	.draw-hub-card > .draw-hub-head,
	.draw-hub-card > .draw-hub-tabs,
	.draw-hub-card > .draw-hub-body,
	.draw-hub-card > .draw-hub-note {
		position: relative;
		z-index: 1;
	}


	.draw-hub-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
		padding: 24rpx 28rpx 18rpx;
		margin-bottom: 0;
	}

	.draw-hub-title-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	/* 品牌名末尾的货币符号：比正文大一号、用主题强调色，呼应 logo 里的 $ */
	.draw-hub-title-currency {
		color: var(--th-accent);
		font-size: 33rpx;
		font-weight: 900;
	}

	.draw-hub-title {
		color: rgba(var(--th-tx-bright-rgb), 0.96);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1;
	}

	.draw-hub-badge {
		padding: 5rpx 12rpx;
		border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.5);
		border-radius: 8rpx;
		background: rgba(var(--th-gold-deep-rgb), 0.1);
		color: var(--th-gold-deep);
		font-size: 19rpx;
		font-weight: 900;
		line-height: 1;
	}

	.draw-hub-history {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 800;
	}

	.draw-hub-tabs {
		width: 100%;
		white-space: nowrap;
		background: transparent;
		border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.1);
	}

	/*
		theme.css 里有 html[data-theme='light'] .app-shell .draw-hub-tabs 带 !important
		刷浅色底(0,3,1)，光在上面写 transparent 压不住。
		这里多带一级 .app-shell 提到 (0,4,1)，再加 !important 才盖得过去。
	*/
	html[data-theme='light'] .app-shell .draw-hub-tabs {
		background: transparent !important;
	}

	.draw-hub-tab-row {
		display: inline-flex;
		min-width: 100%;
	}

	.draw-hub-tab {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-width: 210rpx;
		max-width: 270rpx;
		height: 74rpx;
		padding: 0 28rpx;
		color: rgba(var(--th-tx-rgb), 0.8);
		font-size: 23rpx;
		font-weight: 900;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.draw-hub-tab text {
		position: relative;
		z-index: 1;
		display: block;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.draw-hub-tab.active {
		color: var(--th-accent);
	}

	.draw-hub-tab.active::after {
		content: '';
		position: absolute;
		left: 50%;
		right: auto;
		bottom: 2rpx;
		z-index: 0;
		width: 86%;
		height: 4rpx;
		border-radius: 4rpx;
		background: linear-gradient(90deg, rgba(212, 175, 55, 0.15), #D4AF37, rgba(212, 175, 55, 0.15));
		transform: translateX(-50%);
		pointer-events: none;
	}

	.draw-hub-body {
		padding: 28rpx;
	}

	.draw-hub-body.is-slide-next {
		animation: drawHubSlideNext 420ms cubic-bezier(0.36, 1, 0.3, 1) both;
	}

	.draw-hub-body.is-slide-prev {
		animation: drawHubSlidePrev 420ms cubic-bezier(0.36, 1, 0.3, 1) both;
	}

	/* 底色刻意用低透明度而非实色：实色会像倒计时那块一样把下层水印整片吃掉，
	   半透明既给出区块感，又让水印透过来（只是变淡）。
	   浓度对齐 HomeQuickPick 的 .mode-info-card（0.055） */
	.draw-hub-main {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		min-height: 112rpx;
		/* 不加横向 margin：同级的 .draw-hub-countdown / .draw-hub-prev 都是直接
		   填满 .draw-hub-body 的内容区（那层有 28rpx padding），加了就对不齐 */
		padding: 12rpx 16rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.16);
		border-radius: 16rpx;
		background: rgba(var(--th-accent-rgb), 0.1);
		box-sizing: border-box;
	}

	/* 场次 + 赔率横幅：左 TRIS 标 · 中场次与赔率 · 右 MULTIPLICADOR 标 */
	.draw-promo {
		display: flex;
		align-items: center;
		gap: 14rpx;
		flex: 1 1 auto;
		min-width: 0;
	}

	.draw-promo-logo {
		flex: 0 0 auto;
		width: 64rpx;
		height: 64rpx;
	}

	.draw-promo-copy {
		display: flex;
		flex-direction: column;
		gap: 2rpx;
		flex: 1 1 auto;
		min-width: 0;
	}

	.draw-promo-name {
		color: rgba(var(--th-tx-rgb), 0.95);
		font-size: 25rpx;
		font-weight: 800;
		line-height: 1.15;
		text-transform: uppercase;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.draw-promo-rate {
		color: var(--th-accent);
		font-size: 31rpx;
		font-weight: 900;
		line-height: 1.15;
		white-space: nowrap;
	}

	.draw-promo-mp {
		flex: 0 0 auto;
		width: 116rpx;
		height: 52rpx;
	}

	.draw-hub-jackpot-lite {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.draw-hub-kicker {
		color: rgba(var(--th-tx-rgb), 0.82);
		font-size: 20rpx;
		font-weight: 800;
		letter-spacing: 1rpx;
	}

	.draw-hub-amount {
		display: flex;
		align-items: baseline;
		margin-top: 10rpx;
		color: var(--th-home-jackpot-amount);
		font-size: 42rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
		text-shadow: 0 6rpx 20rpx rgba(var(--th-home-jackpot-amount-rgb), 0.16);
	}

	.draw-hub-amount-text,
	.draw-hub-digit,
	.draw-hub-participant-digit {
		display: inline-block;
		transform-origin: center;
	}

	.draw-hub-digit,
	.draw-hub-participant-digit {
		min-width: 0.56em;
		text-align: center;
	}

	.draw-hub-digit.is-changing {
		animation: jackpotDigitUp 300ms cubic-bezier(0.2, 0.72, 0.18, 1);
	}

	.draw-hub-digit.is-changing.is-down {
		animation-name: jackpotDigitDown;
	}

	.draw-hub-digit:not(.is-number) {
		min-width: auto;
	}

	.draw-hub-people {
		display: flex;
		align-items: center;
		gap: 6rpx;
		margin-top: 10rpx;
		color: var(--th-accent);
		font-size: 22rpx;
		font-weight: 800;
	}

	.draw-hub-participant-text {
		display: inline-block;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.draw-hub-participant-text.is-fade {
		animation: drawHubParticipantFade 360ms ease-out;
	}

	.draw-hub-cta {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 136rpx;
		height: 72rpx;
		border: 0;
		border-radius: 999rpx;
		background: linear-gradient(180deg, var(--th-accent-bright), var(--th-accent));
		box-shadow: 0 3rpx 26rpx rgba(var(--th-accent-rgb), 0.35);
		color: var(--th-on-accent);
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1;
	}

	.draw-hub-countdown {
		margin-top: 26rpx;
		padding: 24rpx;
		border-radius: 18rpx;
		background: rgba(var(--th-dk-030d19-rgb), 0.48);
	}

	.draw-hub-countdown.is-drawing {
		border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.2);
		background:
			linear-gradient(135deg, rgba(var(--th-gold-deep-rgb), 0.1), transparent 52%),
			rgba(var(--th-dk-030d19-rgb), 0.58);
	}

	.draw-hub-countdown.is-result {
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		background:
			linear-gradient(135deg, rgba(var(--th-accent-rgb), 0.1), transparent 54%),
			rgba(var(--th-dk-030d19-rgb), 0.58);
	}

	.draw-hub-count-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-bottom: 18rpx;
	}

	.draw-hub-count-title {
		display: flex;
		align-items: center;
		gap: 8rpx;
		color: rgba(var(--th-tx-rgb), 0.82);
		font-size: 22rpx;
		font-weight: 800;
	}

	.draw-hub-issue {
		padding: 4rpx 10rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.1);
		color: var(--th-accent);
		font-size: 18rpx;
		font-weight: 900;
	}

	.draw-hub-time {
		color: rgba(var(--th-tx-rgb), 0.82);
		font-size: 21rpx;
		font-weight: 800;
	}

	.draw-hub-count-row {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		padding-bottom: 34rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
	}

	.draw-hub-time-unit {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
	}

	.draw-hub-time-num {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 72rpx;
		height: 68rpx;
		border: 3rpx solid var(--th-accent-14) !important;
		border-radius: 10rpx;
		background: rgba(var(--th-dk-061623-rgb), 0.9);
		color: var(--th-accent-14);
		font-size: 34rpx;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
	}

	.draw-hub-colon {
		align-self: flex-start;
		color: rgba(var(--th-steel-2-rgb), 0.7);
		font-size: 36rpx;
		font-weight: 900;
		line-height: 68rpx;
	}

	.draw-hub-time-label {
		display: block;
		width: 100%;
		color: var(--th-accent-14, rgba(var(--th-steel-2-rgb), 0.8));
		font-size: var(--draw-hub-time-label-size, 28rpx);
		font-weight: var(--draw-hub-time-label-weight, 600);
		line-height: 1;
		text-align: center;
	}

	.draw-hub-drawing-row,
	.draw-hub-result-row {
		display: flex;
		align-items: center;
		gap: 18rpx;
		min-height: 104rpx;
		padding: 8rpx 0 26rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
	}

	.draw-hub-drawing-orbit {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 76rpx;
		width: 76rpx;
		height: 76rpx;
		border-radius: 50%;
		background: rgba(var(--th-gold-deep-rgb), 0.1);
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-gold-deep-rgb), 0.24);
	}

	.draw-hub-drawing-orbit::before {
		content: '';
		position: absolute;
		inset: 10rpx;
		border: 4rpx solid rgba(var(--th-gold-deep-rgb), 0.18);
		border-top-color: var(--th-gold-deep);
		border-radius: 50%;
		animation: drawHubSpin 900ms linear infinite;
	}

	.draw-hub-drawing-orbit text {
		position: relative;
		z-index: 1;
		width: 8rpx;
		height: 8rpx;
		margin: 0 4rpx;
		border-radius: 50%;
		background: var(--th-gold-deep);
		animation: drawHubDotPulse 900ms ease-in-out infinite;
	}

	.draw-hub-drawing-orbit text:nth-child(2) {
		animation-delay: 120ms;
	}

	.draw-hub-drawing-orbit text:nth-child(3) {
		animation-delay: 240ms;
	}

	.draw-hub-drawing-copy,
	.draw-hub-result-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 8rpx;
	}

	.draw-hub-drawing-title,
	.draw-hub-result-title {
		color: rgba(var(--th-tx-rgb), 0.94);
		font-size: 28rpx;
		font-weight: 950;
	}

	.draw-hub-drawing-sub,
	.draw-hub-result-sub {
		color: rgba(var(--th-tx-rgb), 0.56);
		font-size: 21rpx;
		font-weight: 750;
	}

	.draw-hub-live-entry {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: 8rpx;
		min-height: 44rpx;
		margin-top: 4rpx;
		padding: 0 14rpx;
		border: 1rpx solid rgba(255, 72, 93, 0.4);
		border-radius: 999rpx;
		background: linear-gradient(90deg, rgba(255, 56, 79, 0.15), rgba(255, 56, 79, 0.07));
		color: #ff7182;
		font-size: 19rpx;
		font-weight: 900;
		line-height: 1;
		box-shadow:
			inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.05),
			0 0 18rpx rgba(255, 48, 74, 0.08);
		transition: transform 150ms ease, background 150ms ease;
	}

	.draw-hub-live-entry:active {
		transform: scale(0.96);
		background: rgba(255, 56, 79, 0.22);
	}

	.draw-hub-live-dot {
		flex: 0 0 auto;
		width: 9rpx;
		height: 9rpx;
		border-radius: 50%;
		background: #ff465c;
		/* 静态光晕 + 只动 transform/opacity：box-shadow 无法进合成层，
		   放在 keyframes 里会每帧重绘，常亮时持续耗电 */
		box-shadow: 0 0 6rpx rgba(255, 70, 92, 0.75);
		animation: drawHubLiveDotPulse 1.35s ease-in-out infinite;
	}

	.draw-hub-current-balls {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8rpx;
		margin-left: auto;
	}

	.draw-hub-result-block {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.draw-hub-current-stats {
		padding-top: 14rpx;
	}

	.draw-hub-lucky-row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 12rpx;
		margin-top: 18rpx;
	}

	.draw-hub-lucky-label {
		display: flex;
		align-items: center;
		gap: 8rpx;
		width: 100%;
		line-height: 1;
	}

	.draw-hub-lucky-label > svg {
		display: block;
		flex: 0 0 auto;
		width: 32rpx;
		height: 32rpx;
	}

	.draw-hub-lucky-label-text {
		display: block;
		color: inherit;
		font: inherit;
		line-height: 1.2;
	}

	.draw-hub-muted {
		color: rgba(var(--th-steel-2-rgb));
		font-size: 22rpx;
		font-weight: 800;
	}

	.draw-hub-lucky-balls,
	.draw-hub-prev-balls {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.draw-hub-lucky-balls {
		flex: 1 1 auto;
		min-width: 0;
		gap: 7rpx;
	}

	.draw-hub-small-btn {
		margin-left: auto;
		padding: 0 20rpx;
		height: 54rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.28);
		border-radius: 9rpx;
		background: rgba(var(--th-accent-rgb), 0.08);
		color: var(--th-accent);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 54rpx;
	}

	.draw-hub-lucky-btn {
		flex: 0 0 auto;
		min-width: 86rpx;
		max-width: 116rpx;
		padding: 0 14rpx;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.draw-hub-prev {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 12rpx;
		margin-top: 22rpx;
		padding: 18rpx 22rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.1);
		border-radius: 14rpx;
		background: rgba(var(--th-dk-07131e-rgb), 0.7);
	}

	.draw-hub-prev-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.draw-hub-prev-copy {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
	}

	.draw-hub-prev-issue {
		padding: 4rpx 10rpx;
		border-radius: 7rpx;
		background: rgba(var(--th-steel-2-rgb), 0.12);
		color: rgba(var(--th-steel-2-rgb), 0.82);
		font-size: 18rpx;
		font-weight: 900;
		white-space: nowrap;
	}

	.draw-hub-prev-balls {
		margin-left: auto;
	}

	.draw-hub-prev-arrow {
		flex-shrink: 0;
		transition: transform 220ms ease;
	}

	.draw-hub-prev-arrow.is-open {
		transform: rotate(180deg);
	}

	.draw-hub-prev-stats {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12rpx;
		padding-top: 14rpx;
		border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.08);
		animation: drawPrevStatsIn 220ms ease both;
	}

	.draw-hub-prev-stat {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
		padding: 14rpx 16rpx;
		border-radius: 12rpx;
		background: rgba(var(--th-dk-030d19-rgb), 0.46);
	}

	.draw-hub-prev-stat-label {
		color: rgba(var(--th-steel-2-rgb), 0.76);
		font-size: 19rpx;
		font-weight: 800;
		line-height: 1;
	}

	.draw-hub-prev-stat-value {
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
	}

	.draw-hub-prev-stat-value.amount {
		color: var(--th-gold-deep);
	}

	.draw-header {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.status-tag {
		padding: 4rpx 12rpx;
		margin-top: 12rpx;
		border-radius: 6rpx;
		background: rgba(255, 187, 0, 0.2);
		color: #ffbb00;
		font-size: 20rpx;
		font-weight: bold;
	}

	.draw-issue {
		display: block;
		margin-top: 8rpx;
		color: rgba(var(--th-ink-rgb), 0.52);
		font-size: 20rpx;
		font-weight: 700;
	}

	.draw-issue.compact {
		margin-top: 4rpx;
		font-size: 18rpx;
    padding-bottom: 5rpx;
	}

	.draw-title,
	.result-name,
	.side-title,
	.step-title {
		display: block;
		margin-top: 12rpx;
		font-size: 30rpx;
		font-weight: 800;
	}
  .result-name{
    font-size: 24rpx;
    line-height: 1.5;
  }

	.muted,
	.game-desc,
	.step-desc {
		display: block;
		color: rgba(var(--th-tx-rgb), 0.68);
		font-size: 22rpx;
		line-height: 1.7;
	}

	.game-desc {
		width: 100%;
		padding-top: 8rpx;
		color: rgba(var(--th-steel-2-rgb), 0.92);
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1.25;
		text-align: left;
		overflow: hidden;
		text-overflow: ellipsis;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
	}

	.countdown {
		display: flex;
		align-items: flex-start;
		gap: 8rpx;
		margin-top: 24rpx;
	}

	.flip-unit {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}

	.flip-unit-row {
		display: flex;
		align-items: center;
	}

	.flip-digits {
		display: flex;
		gap: 8rpx;
	}

	.flip-card {
		position: relative;
		width: 42rpx;
		height: 62rpx;
		border-radius: 8rpx;
		background: var(--th-dk-1b2634);
		box-shadow:
			0 10rpx 20rpx rgba(var(--th-shadow-rgb), 0.28),
			inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.08);
		perspective: 180rpx;
		perspective-origin: 50% 50%;
		transform-style: preserve-3d;
		transform: translateZ(0);
	}

	.flip-item {
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		height: 100%;
	}

	.flip-item.before {
		z-index: auto;
	}

	.flip-item.active {
		z-index: auto;
	}

	.flip-card .before .up {
		z-index: 4;
	}

	.flip-card .before .down {
		z-index: 1;
	}

	.flip-card .active .up {
		z-index: 2;
	}

	.flip-card .active .down {
		z-index: 3;
	}

	.flip-card.play .flip-item.before .up {
		animation: turn-up 360ms cubic-bezier(0.42, 0, 0.58, 1) forwards;
	}

	.flip-card.play .flip-item.active .down {
		transform: rotateX(90deg) translateZ(0);
		animation: turn-down 360ms cubic-bezier(0.2, 0.72, 0.18, 1) 170ms forwards;
	}

	.flip-card .up,
	.flip-card .down {
		position: absolute;
		left: 0;
		width: 100%;
		height: 50%;
		overflow: hidden;
		backface-visibility: hidden;
		transform-style: preserve-3d;
		will-change: transform;
	}

	.flip-card .up {
		top: 0;
		border-radius: 8rpx 8rpx 0 0;
		transform-origin: 50% 100%;
	}

	.flip-card .down {
		bottom: 0;
		border-radius: 0 0 8rpx 8rpx;
		transform-origin: 50% 0;
	}

	.flip-card .up::after {
		content: '';
		position: absolute;
		left: 0;
		bottom: 0;
		z-index: 4;
		width: 100%;
		height: 2rpx;
		background: rgba(0, 0, 0, 0.5);
	}

	.flip-card .inn {
		position: absolute;
		left: 0;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 200%;
		border-radius: 8rpx;
		background: linear-gradient(180deg, #2b3544 0%, var(--th-dk-172230) 100%);
		color: var(--th-tx-bright);
		font-size: 48rpx;
		font-weight: 900;
		line-height: 1;
		text-align: center;
		text-shadow: 0 2rpx 3rpx rgba(var(--th-shadow-rgb), 0.55);
	}

	.flip-card .up .inn {
		top: 0;
	}

	.flip-card .down .inn {
		bottom: 0;
	}

	.flip-card .shadow {
		position: absolute;
		left: 0;
		z-index: 2;
		width: 100%;
		height: 100%;
		opacity: 0;
	}

	.flip-card .up .shadow {
		bottom: 0;
		background: linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.32));
	}

	.flip-card .down .shadow {
		top: 0;
		background: linear-gradient(180deg, rgba(var(--th-ink-rgb), 0.16), transparent);
	}

	.flip-card.play .before .up .shadow {
		animation: shadow-up 360ms ease-in forwards;
	}

	.flip-card.play .active .down .shadow {
		animation: shadow-down 320ms ease-out 170ms forwards;
	}

	.flip-colon {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 12rpx;
		width: 14rpx;
		height: 62rpx;
		margin: 0 8rpx;
	}

	.flip-colon::before,
	.flip-colon::after {
		content: '';
		display: block;
		width: 8rpx;
		height: 8rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.72);
		box-shadow: 0 0 8rpx rgba(15, 212, 97, 0.34);
	}

	.flip-label {
		margin-top: 10rpx;
		color: rgba(var(--th-ink-rgb), 0.58);
		font-size: 18rpx;
		font-weight: 700;
	}

	@keyframes turn-up {
		0% {
			transform: rotateX(0) translateZ(0);
		}

		100% {
			transform: rotateX(-90deg) translateZ(0);
		}
	}

	@keyframes turn-down {
		0% {
			transform: rotateX(90deg) translateZ(0);
		}

		100% {
			transform: rotateX(0) translateZ(0);
		}
	}

	@keyframes shadow-up {
		0% {
			opacity: 0;
		}

		100% {
			opacity: 1;
		}
	}

	@keyframes shadow-down {
		0% {
			opacity: 1;
		}

		100% {
			opacity: 0;
		}
	}

	.calendar-btn {
		position: absolute;
		right: 28rpx;
		top: 28rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		min-width: 166rpx;
		height: 58rpx;
		padding: 0 18rpx;
		margin: 0;
		border: 0;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.14);
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-accent-rgb), 0.42);
		color: var(--th-accent);
		line-height: 1;
	}

	.calendar-btn.is-live {
		background: linear-gradient(180deg, #26a8ff, #086fc9);
		box-shadow: 0 0 24rpx rgba(38, 168, 255, 0.42), inset 0 0 0 1rpx rgba(var(--th-ink-rgb), 0.22);
		color: var(--th-tx-strong);
		animation: liveBtnPulse 1.25s ease-in-out infinite;
		overflow: visible;
	}

	.calendar-btn.is-live::before {
		content: '';
		position: absolute;
		inset: -8rpx;
		border-radius: inherit;
		background: rgba(38, 168, 255, 0.32);
		animation: liveBtnHalo 1.6s ease-out infinite;
		pointer-events: none;
		z-index: -1;
	}

	.live-btn-icon {
		width: 30rpx;
		height: 30rpx;
		fill: currentColor;
		flex-shrink: 0;
	}

	.calendar-btn-icon {
		width: 30rpx;
		height: 30rpx;
		fill: currentColor;
		flex-shrink: 0;
	}

	.calendar-btn::after {
		border: 0;
	}

	@keyframes liveBtnPulse {
		0%, 100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.07);
		}
	}

	@keyframes liveBtnHalo {
		0% {
			opacity: 0.72;
			transform: scale(0.96);
		}
		100% {
			opacity: 0;
			transform: scale(1.24);
		}
	}

	.calendar-btn-text {
		font-size: 22rpx;
		font-weight: 900;
		white-space: nowrap;
	}

	.lucky-bet-panel {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: end;
		gap: 14rpx;
		margin-top: 28rpx;
		padding-top: 18rpx;
		border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
	}

	.lucky-copy {
		min-width: 0;
	}

	.lucky-title-row {
		display: flex;
		align-items: center;
		gap: 14rpx;
		min-width: 0;
	}

	.lucky-label {
		display: block;
		flex-shrink: 0;
		color: rgba(148, 164, 184, 0.9);
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1;
		text-transform: uppercase;
	}

	.lucky-refresh-btn {
		flex-shrink: 0;
		height: 38rpx;
		padding: 0 14rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.42);
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.1);
		color: var(--th-accent);
		font-size: 20rpx;
		font-weight: 900;
		line-height: 38rpx;
		white-space: nowrap;
	}

	.lucky-refresh-btn.is-rolling {
		opacity: 0.62;
	}

	.lucky-numbers {
		display: flex;
		align-items: center;
		gap: 6rpx;
		margin-top: 18rpx;
		min-width: 0;
	}

	.lucky-number {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 50rpx;
		height: 50rpx;
		flex: 0 0 50rpx;
		border: 1rpx solid rgba(var(--th-blue-5-rgb), 0.32);
		border-radius: 8rpx;
		background: rgba(var(--th-dk-081c2c-rgb), 0.78);
		color: rgba(var(--th-ink-rgb), 0.9);
		font-size: 21rpx;
		font-weight: 900;
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.08), 0 0 10rpx rgba(var(--th-blue-5-rgb), 0.1);
	}

	.lucky-number.is-rolling {
		animation: luckyNumberRoll 140ms linear infinite;
		border-color: var(--th-accent);
		background: rgba(var(--th-dk-0c3224-rgb), 0.82);
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.08), 0 0 14rpx rgb(var(--th-accent-rgb));
		color: #eafff2;
	}

	.lucky-mp-label {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48rpx;
		height: 40rpx;
		margin-left: 2rpx;
		border: 1rpx solid rgba(125, 148, 171, 0.42);
		border-radius: 8rpx;
		color: rgba(200, 209, 219, 0.95);
		font-size: 18rpx;
		font-weight: 900;
	}

	.lucky-mp {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 44rpx;
		margin-left: 2rpx;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1;
	}

	.lucky-mp.is-rolling {
		animation: luckyNumberRoll 140ms linear infinite;
		box-shadow: 0 0 14rpx rgba(var(--th-accent-rgb), 0.32);
	}

	.lucky-mp.is-win {
		background: linear-gradient(180deg, #17c85a, #087934);
		color: #ffffff;
	}

	.lucky-mp.is-lose {
		background: rgba(var(--th-ink-rgb), 0.3);
		color: rgba(var(--th-ink-rgb), 0.9);
		line-height: 44rpx;
		text-align: center;
	}

	.lucky-bet-btn {
		width: 178rpx;
		height: 64rpx;
		padding: 0 20rpx;
		border: 1rpx solid rgba(var(--th-dk-111827-rgb), 0.22);
		border-radius: 12rpx;
    background: linear-gradient(180deg, var(--th-accent-bright), var(--th-accent));
		color: var(--th-on-accent);
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1;
		box-shadow: 0 8rpx 18rpx rgba(var(--th-shadow-rgb), 0.18);
		transform-origin: 50% 50%;
		animation: ctaHeartbeat 2.4s ease-in-out infinite;
		white-space: nowrap;
	}

	.jackpot-label {
		display: block;
		color: #ffef9a;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1;
		letter-spacing: 0;
		text-shadow:
			0 2rpx 0 #8d4b06,
			0 5rpx 10rpx rgba(var(--th-shadow-rgb), 0.48);
	}

	.jackpot-amount {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 92rpx;
		margin-top: 18rpx;
		color: #ffd43d;
		font-size: 66rpx;
		font-weight: 900;
		line-height: 1;
		text-shadow:
			0 2rpx 0 #fff7b8,
			0 5rpx 0 #9f5706,
			0 9rpx 0 #5b2604,
			0 14rpx 18rpx rgba(var(--th-shadow-rgb), 0.62),
			0 0 18rpx rgba(255, 203, 45, 0.72);
		white-space: nowrap;
	}

	.jackpot-digit {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 90rpx;
		line-height: 90rpx;
	}

	.jackpot-digit.is-number {
		min-width: 45rpx;
		font-variant-numeric: tabular-nums;
	}

	.jackpot-digit.is-separator {
		min-width: 24rpx;
		color: #fff1a6;
	}

	.jackpot-digit.is-changing {
		animation: jackpotDigitUp 320ms cubic-bezier(0.2, 0.72, 0.18, 1);
		color: var(--th-tx-strong);
	}

	.jackpot-digit.is-changing.is-down {
		animation-name: jackpotDigitDown;
	}

	.jackpot-participants {
		display: block;
		margin-top: 14rpx;
		color: rgba(235, 207, 109, 0.85);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1;
		text-shadow: 0 3rpx 8rpx rgba(var(--th-shadow-rgb), 0.42);
	}

	.section-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 26rpx;
		font-weight: 900;
	}

	.link-text {
		color: var(--th-accent);
		font-size: 24rpx;
		font-weight: 700;
	}

	.bet-play-scroll {
		margin: 8rpx -22rpx 0 0;
		padding: 0 22rpx 8rpx 0;
		width: 100%;
		white-space: nowrap;
	}

	.bet-play-scroll::-webkit-scrollbar {
		display: none;
	}

	.bet-play-row {
		display: inline-flex;
		gap: 20rpx;
		padding-right: 22rpx;
	}

	.game-card {
		position: relative;
		align-items: stretch;
		justify-content: flex-start;
		min-height: 220rpx;
		padding: 26rpx 26rpx 22rpx;
		overflow: hidden;
	}

	.bet-play-card {
		flex: 0 0 292rpx;
		min-height: 276rpx;
		border: 5rpx solid rgba(0, 213, 255, 0.14);
		border-radius: 22rpx;
		background:
			linear-gradient(135deg, rgba(var(--th-accent-rgb), 0.12), rgba(var(--th-dk-061322-rgb), 0.96) 54%),
			rgba(var(--th-dk-061322-rgb), 0.96);
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.05);
	}

	.bet-play-card.blue {
		background:
			radial-gradient(circle at 0% 0%, rgba(0, 188, 255, 0.26), transparent 56%),
			linear-gradient(135deg, rgba(var(--th-dk-071729-rgb), 0.98), rgba(var(--th-dk-050e1b-rgb), 0.98));
		border-color: rgba(0, 188, 255, 0.26);
	}

	.bet-play-card.red {
		background:
			radial-gradient(circle at 0% 0%, rgba(255, 76, 76, 0.3), transparent 56%),
			linear-gradient(135deg, rgba(var(--th-dk-26090e-rgb), 0.98), rgba(var(--th-dk-070f1c-rgb), 0.98));
		border-color: rgba(var(--th-red-3-rgb), 0.3);
	}

	.bet-play-card.purple {
		background:
			radial-gradient(circle at 0% 0%, rgba(184, 70, 255, 0.28), transparent 56%),
			linear-gradient(135deg, rgba(var(--th-dk-100f23-rgb), 0.98), rgba(var(--th-dk-060e1d-rgb), 0.98));
		border-color: rgba(184, 70, 255, 0.28);
	}

	.bet-play-card.gold {
		background:
			linear-gradient(135deg, rgba(var(--th-amber-6-rgb), 0.13), rgba(var(--th-dk-08121f-rgb), 0.96) 58%),
			rgba(var(--th-dk-08121f-rgb), 0.96);
		border-color: rgba(var(--th-amber-6-rgb), 0.22);
	}

	.bet-play-card.green .bet-play-badge {
		border-color: rgba(var(--th-accent-rgb), 0.5);
		color: var(--th-accent);
	}

	.bet-play-badge {
		align-self: flex-start;
		height: 34rpx;
		padding: 0 14rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.36);
		border-radius: 6rpx;
		color: var(--th-accent);
		font-size: 17rpx;
		font-weight: 950;
		line-height: 32rpx;
		letter-spacing: 0.6rpx;
	}

	.bet-play-card.blue .bet-play-badge {
		border-color: rgba(0, 213, 255, 0.5);
		color: #42d8ff;
	}

	.bet-play-card.red .bet-play-badge {
		border-color: rgba(255, 99, 99, 0.58);
		color: var(--th-red-4);
	}

	.bet-play-card.purple .bet-play-badge {
		border-color: rgba(190, 102, 255, 0.58);
		color: #c77dff;
	}

	.bet-play-card.gold .bet-play-badge {
		border-color: rgba(255, 210, 76, 0.55);
		color: #ffd24c;
	}

	.bet-play-title-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-top: 30rpx;
	}

	.bet-play-icon {
		width: 42rpx;
		height: 42rpx;
	}

	.bet-play-title {
		color: rgba(var(--th-tx-rgb), 0.94);
		font-size: 30rpx;
		font-weight: 950;
	}

	.bet-play-subtitle {
		margin-top: 18rpx;
		color: rgba(var(--th-steel-2-rgb), 0.92);
		font-size: 21rpx;
		font-weight: 700;
	}

	.bet-play-desc {
		margin-top: 12rpx;
		min-height: 62rpx;
		color: rgba(var(--th-steel-2-rgb), 0.74);
		font-size: 21rpx;
		line-height: 1.48;
	}

	.bet-play-card.blue .bet-play-subtitle,
	.bet-play-card.blue .game-players {
		color: rgba(111, 205, 255, 0.9);
	}

	.bet-play-card.blue .bet-play-desc {
		color: rgba(137, 187, 221, 0.78);
	}

	.bet-play-card.green .bet-play-subtitle,
	.bet-play-card.green .game-players {
		color: rgba(78, 232, 139, 0.9);
	}

	.bet-play-card.green .bet-play-desc {
		color: rgba(118, 191, 158, 0.78);
	}

	.bet-play-card.red .bet-play-subtitle,
	.bet-play-card.red .game-players {
		color: rgba(255, 154, 154, 0.92);
	}

	.bet-play-card.red .bet-play-desc {
		color: rgba(231, 145, 151, 0.8);
	}

	.bet-play-card.purple .bet-play-subtitle,
	.bet-play-card.purple .game-players {
		color: rgba(205, 150, 255, 0.9);
	}

	.bet-play-card.purple .bet-play-desc {
		color: rgba(177, 150, 221, 0.78);
	}

	.bet-play-card.gold .bet-play-subtitle,
	.bet-play-card.gold .game-players {
		color: rgba(255, 205, 100, 0.92);
	}

	.bet-play-card.gold .bet-play-desc {
		color: rgba(223, 184, 113, 0.78);
	}

	.bet-play-foot {
		margin-top: auto;
		padding-top: 20rpx;
	}

	.small-btn {
		width: 116rpx;
		height: 44rpx;
		margin-top: 18rpx;
		font-size: 20rpx;
	}

	.game-card-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 14rpx;
		min-width: 0;
	}

	.game-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 72rpx;
		height: 30rpx;
		padding: 0 12rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.18);
		color: var(--th-accent);
		font-size: 18rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
	}

	.game-card.blue .game-badge {
		background: rgba(var(--th-blue-5-rgb), 0.18);
		color: #52a8ff;
	}

	.game-card.purple .game-badge {
		background: rgba(137, 104, 255, 0.2);
		color: #9c86ff;
	}

	.game-card.gold .game-badge {
		background: rgba(255, 174, 38, 0.18);
		color: #ffae26;
	}

	.game-card-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		margin-top: 22rpx;
	}

	.game-card-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		margin-top: 22rpx;
	}

	.game-enter-link {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 2rpx;
		min-width: 84rpx;
		color: rgba(var(--th-accent-rgb), 0.92);
		font-size: 23rpx;
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
		transform: translateX(0);
	}

	.game-card.blue .game-enter-link {
		color: rgba(66, 216, 255, 0.96);
	}

	.game-card.red .game-enter-link {
		color: rgba(255, 112, 112, 0.96);
	}

	.game-card.purple .game-enter-link {
		color: rgba(199, 125, 255, 0.96);
	}

	.game-card.gold .game-enter-link {
		color: rgba(var(--th-amber-6-rgb), 0.94);
	}

	.game-enter-link.is-active {
		animation: gameEnterNudge 680ms ease-in-out both;
	}

	.game-players {
		display: flex;
		align-items: center;
		gap: 6rpx;
		color: rgba(var(--th-steel-2-rgb), 0.82);
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1;
	}

	.result-card,
	.draws-card,
	.live-bets-card,
	.how-card,
	.faq-card,
	.payments-card {
		padding: 28rpx;
	}

	.result-card-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
		margin-bottom: 18rpx;
	}

	.result-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
	}

	.number-list {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.number-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		background: linear-gradient(180deg, #17c85a, #087934);
		color: #ffffff;
		font-size: 22rpx;
		font-weight: 900;
	}

	/*
		浅色主题下换成品牌深绿，与顶栏（--th-chrome → --th-chrome-deep）和
		Apostar ahora 主按钮（theme.css 里的 .quick-play-btn）用的是同一对 token。
		这两个变量只在 light 块里定义，深色主题拿不到，所以按主题分开写而不是直接替换上面那条。
	*/
	html[data-theme='light'] .number-ball,
	html[data-theme='light'] .mp-ball.is-win {
		background: linear-gradient(180deg, var(--th-accent), var(--th-chrome-deep));
		color: #ffffff;
	}

	.number-ball.is-rolling {
		animation: luckyNumberRoll 110ms linear infinite;
		box-shadow: 0 0 18rpx rgba(var(--th-accent-rgb), 0.42);
	}

	.mp-separator,
	.mp-label {
		color: rgba(var(--th-ink-rgb), 0.72);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1;
	}

	.mp-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.mp-ball.is-win {
		background: linear-gradient(180deg, #17c85a, #087934);
		color: #ffffff;
	}

	.mp-ball.is-lose {
    background: rgba(var(--th-ink-rgb), 0.3);
    color: rgba(var(--th-ink-rgb), 0.9);
		line-height: 44rpx;
		text-align: center;
	}

	.mp-ball.is-rolling {
		animation: luckyNumberRoll 110ms linear infinite;
		box-shadow: 0 0 18rpx rgba(var(--th-gold-deep-rgb), 0.36);
	}

	.draw-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 100rpx 120rpx;
		align-items: center;
		min-height: 56rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		font-size: 24rpx;
    margin-top: 10rpx;
	}

	.draw-row:last-child {
		border-bottom: 0;
	}

	.draw-name,
	.draw-time {
		font-weight: 700;
	}

	.draw-name-wrap {
		min-width: 0;
	}

	.draw-status {
		color: rgba(var(--th-ink-rgb), 0.72);
		text-align: right;
	}

	.draw-status.upcoming {
		color: #ffbb00;
	}

	.draw-status.selling {
		color: #12d65e;
	}

	.draw-status.closed {
		color: #ff8b3d;
	}

	.draw-status.drawing {
		color: #52a8ff;
	}

	.draw-status.done {
		color: #12d65e;
	}

	.draw-status.cancelled {
		color: rgba(var(--th-ink-rgb), 0.48);
	}

	.live-bets-card {
		position: relative;
		overflow: hidden;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.16);
		background:
			linear-gradient(90deg, rgba(43, 125, 76, 0.12), transparent 42%),
			linear-gradient(135deg, rgba(var(--th-blue-5-rgb), 0.1), transparent 46%),
			linear-gradient(145deg, rgba(var(--th-dk-0c1927-rgb), 0.95), rgba(var(--th-dk-050f18-rgb), 0.96));
	}

	.live-bets-card::before {
		content: '';
		position: absolute;
		z-index: 0;
		left: 50%;
		top: 50%;
		width: 135%;
		aspect-ratio: 1 / 1;
		background: conic-gradient(
			from 0deg,
			transparent 0deg,
			transparent 248deg,
			rgba(var(--th-accent-rgb), 0.08) 278deg,
			rgba(var(--th-accent-rgb), 0.95) 305deg,
			rgba(var(--th-blue-5-rgb), 0.88) 326deg,
			transparent 356deg,
			transparent 360deg
		);
		transform: translate(-50%, -50%);
		transform-origin: center;
		animation: livePanelBorderSpin 3.8s linear infinite;
		pointer-events: none;
	}

	.live-bets-card::after {
		content: '';
		position: absolute;
		z-index: 0;
		inset: 2rpx;
		border-radius: 18rpx;
		background-image:
			linear-gradient(145deg, rgba(var(--th-dk-0c1927-rgb), 0.96), rgba(var(--th-dk-050f18-rgb), 0.98)),
			linear-gradient(rgba(var(--th-ink-rgb), 0.035) 1rpx, transparent 1rpx),
			linear-gradient(90deg, rgba(var(--th-ink-rgb), 0.025) 1rpx, transparent 1rpx);
		background-size: 100% 100%, 100% 28rpx, 36rpx 100%;
		opacity: 0.96;
		pointer-events: none;
	}

	.live-bets-heading {
		position: relative;
		z-index: 1;
		margin-bottom: 18rpx;
	}

	.live-bets-scroll {
		position: relative;
		z-index: 1;
		height: 380rpx;
		overflow: hidden;
	}

	.live-bets-scroll ::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.live-title {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	/*
		发光画在 ::before 上，而不是给 SVG 加 drop-shadow。
		LIVE 四个字母在图标里是「挖空」的，drop-shadow 按 alpha 投影会连着这些孔一起发光，
		光从字缝里透出来，字就糊了。::before 是个纯空盒子，box-shadow 只往边框外画，
		完全落在徽标外沿，碰不到里面的字。

		盒子按原 SVG 的几何对齐：viewBox 1024 里徽标占 x 64~960、y 128~896，圆角 85.32，
		换算成百分比就是下面这几个值，改 :size 也不用跟着调。
	*/
	.live-title-badge {
		position: relative;
		display: flex;
		flex: none;
	}

	.live-title-badge::before {
		content: '';
		position: absolute;
		left: 6.25%;
		right: 6.25%;
		top: 12.5%;
		bottom: 12.5%;
		border-radius: 9.52% / 11.11%;
		/* 静态光晕 + 只动 opacity：box-shadow 动画每帧重绘，常亮耗电 */
		box-shadow: 0 0 14rpx 2rpx rgba(var(--th-accent-rgb), 0.55);
		animation: liveIconPulse 2.2s ease-in-out infinite;
	}

	/* 颜色由 color prop 传（svg-icon 把 color 写成内联样式，class 里的 color 压不过它） */
	.live-title-icon {
		position: relative;
		z-index: 1;
		flex: none;
	}

	.live-title .section-label {
		color: var(--th-accent);
	}

	.live-bet-row {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: minmax(112rpx, 0.9fr) minmax(0, 1.35fr) auto;
		align-items: center;
		gap: 12rpx;
		min-height: 76rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		background: linear-gradient(90deg, rgba(var(--th-ink-rgb), 0.018), transparent);
		overflow: hidden;
	}

	.live-bet-row:last-child {
		border-bottom: 0;
	}

	.live-bet-row.is-fresh {
		animation: liveBetIn 280ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.live-bet-row.is-fresh::before {
		content: '';
		position: absolute;
		inset: 6rpx 0;
		border-radius: 10rpx;
		background: linear-gradient(90deg, rgba(var(--th-accent-rgb), 0.03), rgba(255, 207, 74, 0.01), transparent);
		animation: liveBetGlow 400ms ease-out forwards;
		pointer-events: none;
	}

	.live-user {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
	}

	.live-user-copy {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
	}

	.live-avatar {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 42rpx;
		height: 42rpx;
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.16);
		color: var(--th-accent);
		font-size: 20rpx;
		font-weight: 900;
	}

	.live-username {
		overflow: hidden;
		color: rgba(var(--th-ink-rgb), 0.84);
		font-size: 22rpx;
		font-weight: 800;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.live-time {
		margin-top: 3rpx;
		color: rgba(var(--th-ink-rgb), 0.42);
		font-size: 18rpx;
		font-weight: 700;
		line-height: 1;
	}

	.live-bet-main {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		gap: 5rpx;
	}

	.live-bet-title-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		min-width: 0;
	}

	.live-play-name {
		overflow: hidden;
		color: var(--th-tx-6);
		font-size: 21rpx;
		font-weight: 900;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.live-merge-tag {
		flex-shrink: 0;
		padding: 2rpx 8rpx;
		border-radius: 999rpx;
		background: rgba(255, 196, 69, 0.14);
		color: #ffc44b;
		font-size: 17rpx;
		font-weight: 950;
	}

	.live-bet-summary {
		overflow: hidden;
		color: rgba(var(--th-steel-7-rgb), 0.72);
		font-size: 18rpx;
		font-weight: 750;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.live-follow-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 46rpx;
		padding: 0 18rpx;
		border: 0;
		border-radius: 999rpx;
		/* 跟注改成实心动作按钮（原来是 15% 透明底 + 描边的弱化样式） */
		background: linear-gradient(180deg, #17c85a, #087934);
		color: #ffffff;
		font-size: 20rpx;
		font-weight: 950;
		line-height: 1;
		box-shadow: 0 4rpx 12rpx rgba(var(--th-accent-rgb), 0.28);
	}

	/* 与开奖号码球、顶栏、Apostar ahora 同一对品牌深绿 token */
	html[data-theme='light'] .live-follow-btn {
		background: linear-gradient(180deg, var(--th-accent), var(--th-chrome-deep));
		color: #ffffff;
	}

	.live-numbers {
		display: flex;
		align-items: center;
		gap: 5rpx;
	}

	.live-number {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32rpx;
		height: 32rpx;
		border: 1rpx solid rgba(var(--th-blue-5-rgb), 0.32);
		border-radius: 8rpx;
		background: rgba(var(--th-dk-081c2c-rgb), 0.78);
		color: rgba(var(--th-ink-rgb), 0.9);
		font-size: 18rpx;
		font-weight: 900;
		box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.08), 0 0 10rpx rgba(var(--th-blue-5-rgb), 0.1);
	}

	.live-mp-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32rpx;
		height: 32rpx;
		margin-left: 4rpx;
		border-radius: 50%;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	.live-mp-ball.is-win {
		background: linear-gradient(180deg, var(--th-accent-4), #078a38);
		color: var(--th-tx-strong);
	}

	.live-mp-ball.is-lose {
    background: rgba(var(--th-ink-rgb), 0.3);
    color: rgba(var(--th-ink-rgb), 0.9);
	}

	.live-amount {
		display: block;
		color: #ffcf4a;
		font-size: 22rpx;
		font-weight: 900;
		text-align: right;
		text-shadow: 0 0 10rpx rgba(255, 207, 74, 0.38);
		transform-origin: 50% 50%;
		animation: amountTick 1.8s ease-in-out infinite;
	}

	.live-detail-mask {
		position: fixed;
		z-index: 80;
		inset: 0;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		padding: 32rpx 24rpx calc(32rpx + env(safe-area-inset-bottom));
		background: rgba(0, 0, 0, 0.58);
		backdrop-filter: blur(8px);
	}

	.live-detail-sheet {
		box-sizing: border-box;
		width: 100%;
		max-width: 720rpx;
		padding: 24rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.18);
		border-radius: 24rpx;
		background: linear-gradient(180deg, rgba(var(--th-dk-0d1f30-rgb), 0.98), rgba(var(--th-dk-050f18-rgb), 0.99));
		box-shadow: 0 -18rpx 60rpx rgba(var(--th-shadow-rgb), 0.38);
		animation: liveDetailIn 220ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.live-detail-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 18rpx;
	}

	.live-detail-title,
	.live-detail-sub {
		display: block;
	}

	.live-detail-title {
		color: var(--th-paper);
		font-size: 30rpx;
		font-weight: 950;
	}

	.live-detail-sub {
		margin-top: 8rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 21rpx;
		font-weight: 800;
	}

	.live-detail-close {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 54rpx;
		height: 54rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.live-detail-token-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10rpx;
		margin-top: 22rpx;
	}

	.live-detail-token {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 46rpx;
		height: 42rpx;
		padding: 0 12rpx;
		border: 1rpx solid rgba(var(--th-blue-5-rgb), 0.28);
		border-radius: 10rpx;
		background: rgba(var(--th-dk-081c2c-rgb), 0.8);
		color: #edf5ff;
		font-size: 20rpx;
		font-weight: 950;
	}

	.live-detail-token.tone-red {
		border-color: rgba(255, 87, 98, 0.4);
		color: #ff6f7d;
	}

	.live-detail-token.tone-blue {
		border-color: rgba(var(--th-blue-5-rgb), 0.42);
		color: #78bfff;
	}

	.live-detail-token.tone-gold {
		border-color: rgba(255, 196, 69, 0.42);
		color: #ffc44b;
	}

	.live-detail-token.tone-green {
		border-color: rgba(49, 231, 127, 0.42);
		color: var(--th-accent-3);
	}

	.live-detail-token.tone-purple {
		border-color: rgba(173, 119, 255, 0.42);
		color: #bd91ff;
	}

	.live-detail-lines {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		margin-top: 22rpx;
	}

	.live-detail-line {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 18rpx;
		padding: 14rpx 16rpx;
		border-radius: 12rpx;
		background: rgba(var(--th-accent-rgb), 0.07);
		color: var(--th-tx-strong);
		font-size: 22rpx;
		font-weight: 800;
	}

	.live-detail-line text:first-child {
		flex-shrink: 0;
		color: rgba(var(--th-tx-rgb), 0.85);
	}

	.live-detail-line text:last-child {
		text-align: right;
	}

	.live-detail-action {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 18rpx;
		height: 72rpx;
		margin-top: 22rpx;
		padding: 0 24rpx;
		border-radius: 16rpx;
		/* 绿底白字，与全局确认按钮一致（原写死的亮绿在浅色主题下会和 accent 撞成双色渐变） */
		background: linear-gradient(135deg, var(--th-accent), var(--th-accent-4));
		color: var(--th-white);
		font-size: 25rpx;
		font-weight: 950;
		box-shadow: 0 16rpx 34rpx rgba(var(--th-accent-rgb), 0.2);
	}

	@keyframes liveDetailIn {
		from {
			opacity: 0;
			transform: translateY(36rpx);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	/*
		LIVE 徽标的呼吸：只有光在变，图标本身不缩放也不改透明度。
		徽标是带 LIVE 字样的实心块，scale 会带着整行文字位移，读起来像在抖；
		改图标透明度则会连字一起变淡。所以只动 ::before 的 box-shadow。
	*/
	@keyframes liveIconPulse {
		0%,
		100% {
			opacity: 0.36;
		}

		50% {
			opacity: 1;
		}
	}

	@keyframes livePanelBorderSpin {
		0% {
			transform: translate(-50%, -50%) rotate(0deg);
		}

		100% {
			transform: translate(-50%, -50%) rotate(360deg);
		}
	}

	@keyframes drawHubSlideNext {
		0% {
			opacity: 0;
			transform: translateX(88rpx);
		}

		50% {
			opacity: 1;
		}

		100% {
			opacity: 1;
			transform: translateX(0);
		}
	}

	@keyframes drawHubSlidePrev {
		0% {
			opacity: 0;
			transform: translateX(-88rpx);
		}

		50% {
			opacity: 1;
		}

		100% {
			opacity: 1;
			transform: translateX(0);
		}
	}

	@keyframes drawPrevStatsIn {
		0% {
			opacity: 0;
			transform: translateY(-8rpx);
		}

		100% {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes drawHubSpin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes drawHubDotPulse {
		0%,
		100% {
			opacity: 0.42;
			transform: translateY(0);
		}

		50% {
			opacity: 1;
			transform: translateY(-4rpx);
		}
	}

	@keyframes drawHubLiveDotPulse {
		0%,
		100% {
			opacity: 0.68;
			transform: scale(0.82);
		}

		50% {
			opacity: 1;
			transform: scale(1.12);
		}
	}

	@keyframes ctaHeartbeat {
		0%,
		42%,
		100% {
			transform: scale(1);
		}

		12% {
			transform: scale(1.045);
		}

		22% {
			transform: scale(0.985);
		}

		32% {
			transform: scale(1.025);
		}
	}

	@keyframes luckyNumberRoll {
		0% {
			transform: translateY(-8rpx) scale(0.94);
			opacity: 0.62;
		}

		50% {
			transform: translateY(0) scale(1.04);
			opacity: 1;
		}

		100% {
			transform: translateY(8rpx) scale(0.94);
			opacity: 0.62;
		}
	}

	@keyframes jackpotDigitUp {
		0% {
			transform: translateY(22rpx);
			opacity: 0.18;
		}

		58% {
			transform: translateY(-6rpx);
			opacity: 1;
		}

		100% {
			transform: translateY(0);
			opacity: 1;
		}
	}

	@keyframes drawHubAmountBump {
		0% {
			transform: translateY(4rpx) scale(0.992);
			filter: brightness(1);
		}

		44% {
			transform: translateY(-3rpx) scale(1.018);
			filter: brightness(1.18);
		}

		100% {
			transform: translateY(0) scale(1);
			filter: brightness(1);
		}
	}

	@keyframes drawHubAmountBumpDown {
		0% {
			transform: translateY(-4rpx) scale(0.992);
			filter: brightness(1);
		}

		44% {
			transform: translateY(3rpx) scale(1.014);
			filter: brightness(1.12);
		}

		100% {
			transform: translateY(0) scale(1);
			filter: brightness(1);
		}
	}

	@keyframes drawHubAmountShine {
		0% {
			left: -34%;
			opacity: 0;
		}

		18% {
			opacity: 0.34;
		}

		100% {
			left: 108%;
			opacity: 0;
		}
	}

	@keyframes drawHubParticipantFade {
		0% {
			transform: translateY(5rpx);
			opacity: 0.42;
		}

		100% {
			transform: translateY(0);
			opacity: 1;
		}
	}

	@keyframes jackpotDigitDown {
		0% {
			transform: translateY(-22rpx);
			opacity: 0.18;
		}

		58% {
			transform: translateY(6rpx);
			opacity: 1;
		}

		100% {
			transform: translateY(0);
			opacity: 1;
		}
	}

	@keyframes gameEnterNudge {
		0%,
		100% {
			transform: translateX(0);
		}

		22% {
			transform: translateX(8rpx);
		}

		44% {
			transform: translateX(-3rpx);
		}

		66% {
			transform: translateX(6rpx);
		}
	}

	@keyframes amountTick {
		0%,
		100% {
			transform: translateY(0) scale(1);
		}

		50% {
			transform: translateY(-2rpx) scale(1.035);
		}
	}

	@keyframes liveBetIn {
		0% {
			opacity: 0;
			transform: translateY(-18rpx) scale(0.985);
		}

		68% {
			opacity: 1;
			transform: translateY(3rpx) scale(1);
		}

		100% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes liveBetGlow {
		0% {
			opacity: 0;
			transform: translateX(-35%);
		}

		28% {
			opacity: 1;
		}

		100% {
			opacity: 0;
			transform: translateX(35%);
		}
	}

	.feature-bar {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0;
		padding: 26rpx 8rpx 28rpx;
		border: 0;
		border-radius: 0;
		background: var(--th-dk-06131d);
		box-shadow: none;
	}

	.feature-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14rpx;
		min-width: 0;
		color: rgba(var(--th-ink-rgb), 0.84);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.35;
		text-align: center;
	}

	.feature-title {
		display: block;
		width: 112rpx;
		min-height: 60rpx;
		text-align: center;
	}

	.feature-svg {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 74rpx;
		height: 60rpx;
		color: var(--th-accent);
	}

	.feature-svg .icon {
		display: block;
		width: 64rpx;
		height: 64rpx;
		overflow: visible;
	}

	.feature-svg-card {
		color: #8f9aa5;
	}

	.feature-svg-help .icon path,
	.feature-svg-safe .icon path {
		fill: currentColor;
	}

	.feature-svg-card .icon path:first-child {
		fill: #bac3cd;
	}

	.feature-svg-card .icon path:last-child {
		fill: #19bd5a;
	}

	.feature-svg-help,
	.feature-svg-safe {
		color: #19bd5a;
	}

	.feature-svg-cup .icon {
		width: 68rpx;
		height: 68rpx;
	}

	.feature-svg-cup .icon path:nth-child(1) {
		fill: #e2a907;
	}

	.feature-svg-cup .icon path:nth-child(2) {
		fill: #e2a907;
	}

	.feature-svg-cup .icon path:nth-child(3) {
		fill: #ffeb02;
	}

	.how-card {
		gap: 0;
	}

	.how-heading {
		margin-bottom: 16rpx;
	}

	.how-heading .side-title {
		margin-bottom: 0;
	}

	.side-title {
		margin-top: 0;
		margin-bottom: 18rpx;
		font-size: 26rpx;
	}

	.step-row {
		position: relative;
		display: flex;
		gap: 22rpx;
		padding: 22rpx 0 24rpx;
	}

	.step-row::after {
		content: '';
		position: absolute;
		left: 35rpx;
		top: 92rpx;
		bottom: -22rpx;
		width: 2rpx;
		border-radius: 2rpx;
		background: linear-gradient(180deg, rgba(var(--th-accent-rgb), 0.72), rgba(var(--th-blue-5-rgb), 0.2));
	}

	.step-row:last-child::after {
		display: none;
	}

	.step-marker {
		position: relative;
		z-index: 1;
		flex-shrink: 0;
		width: 70rpx;
	}

	.step-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 70rpx;
		height: 70rpx;
		border: 2rpx solid rgba(18, 214, 94, 0.55);
		border-radius: 50%;
		background: linear-gradient(180deg, rgba(var(--th-accent-rgb), 0.22), rgba(var(--th-dk-071a28-rgb), 0.96));
		color: var(--th-accent);
		font-size: 30rpx;
		font-weight: 900;
		box-shadow: 0 0 0 8rpx rgba(6, 19, 29, 0.96), 0 0 18rpx rgba(var(--th-accent-rgb), 0.16);
	}

	.step-copy {
		min-width: 0;
		padding-bottom: 18rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
	}

	.step-row:last-child .step-copy {
		padding-bottom: 0;
		border-bottom: 0;
	}

	.step-title {
		margin-top: 0;
		font-size: 24rpx;
	}


	.faq-card {
		display: flex;
		flex-direction: column;
		gap: 0;
	}

  .faq-heading {
    margin-bottom: 18rpx;
  }

	.faq-row {
		display: flex;
		gap: 18rpx;
		padding: 22rpx 0;
		border-bottom: 1rpx solid rgba(var(--th-accent-rgb), 0.08);
	}

	.faq-row:first-child {
		padding-top: 0;
	}

	.faq-row:last-child {
		padding-bottom: 0;
		border-bottom: 0;
	}

	.faq-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 42rpx;
		height: 42rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.32);
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent);
		font-size: 24rpx;
		font-weight: 900;
		box-shadow: 0 0 12rpx rgba(var(--th-accent-rgb), 0.12);
	}

	.faq-copy {
		min-width: 0;
	}

	.faq-question {
		display: block;
		color: rgba(var(--th-tx-bright-rgb), 0.92);
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1.35;
	}

	.faq-answer {
		display: block;
		margin-top: 8rpx;
		color: rgba(var(--th-tx-rgb), 0.66);
		font-size: 21rpx;
		font-weight: 600;
		line-height: 1.45;
	}

	.payments-card {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.trust-logo {
		width: 100%;
		max-width: 640rpx;
	}

	.copyright {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		box-sizing: border-box;
		width: 100%;
		margin-top: 12rpx;
		/* 仅第 1 小节（Operador y Licencias）注释下线，其余三节正常显示。
		   tabbar 留白统一挂在父容器 .lobby-legacy，注释/恢复都不用再动样式。 */
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent !important;
		background-color: transparent !important;
		background-image: none !important;
		/* 4 个法律小节之间要明显大于小节内的段落间距，否则整片读成一坨 */
		gap: 26rpx;
	}

	.copyright-p {
		display: block;
		width: 100%;
		color: #8C8275;
		font-size: 22rpx;
		/* 650 太粗：这么长一段法律文案用粗体整片压下来像广告语。
		   降到 500 + 1.6 行高，读起来安静。 */
		font-weight: 500;
		line-height: 1.6;
		text-align: left;
		white-space: normal;
		word-break: break-word;
	}

	/* 各法律小节：小标题 + 若干段。段落间距 12rpx，比整段正文的行高留白更紧一点，
	   靠小标题本身分隔，不加卡片不加底色，保持页脚干净。 */
	.copyright-block {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	/* 小节之间一条细线：纯黑底上 4% 白等于看不见，提到 6% 才有个"这一节结束了"的锚点 */
	.copyright-block + .copyright-block {
		padding-top: 22rpx;
		border-top: 1px solid rgba(255, 255, 255, 0.06);
	}

	.copyright-title {
		display: block;
		color: #8C7E6A;
		font-size: 19rpx;
		font-weight: 700;
		letter-spacing: 1.2px;
		line-height: 1.3;
		text-transform: uppercase;
		/* 标题到首段 12+4=16rpx，比段落之间（12rpx）稍松，标题才像"罩着下面这段" */
		margin-bottom: 4rpx;
	}

	.home-back-top {
		position: fixed;
		right: 24rpx;
		bottom: calc(124rpx + env(safe-area-inset-bottom));
		z-index: 20;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 76rpx;
		height: 76rpx;
		/* 暗色底 + 白描边，跟站内中性控件一致；不再用暖棕渐变和金边 */
		border: 1px solid rgba(255, 255, 255, 0.16);
		border-radius: 26rpx;
		background: rgba(20, 20, 22, 0.92);
		box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.55);
		opacity: 0;
		visibility: hidden;
		transform: translateY(12rpx) scale(0.92);
		transition: opacity 200ms ease, transform 200ms ease, visibility 200ms ease;
		pointer-events: none;
	}

	.home-back-top.is-visible {
		opacity: 1;
		visibility: visible;
		transform: none;
		pointer-events: auto;
	}

	.home-back-top.is-visible:active {
		transform: scale(0.94);
	}

	.home-back-top-svg {
		width: 38rpx;
		height: 38rpx;
		fill: none;
		stroke: #EFE9DD;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.home-side-ad {
		position: fixed;
		bottom: calc(260rpx + env(safe-area-inset-bottom));
		z-index: 18;
		/*
			宽度跟着卡片走，不写死。写死过（148rpx）：卡片被调小后外层仍是 148，
			而外层锚在 left/right，卡片默认靠左排，另一边就空出一截，看着离屏幕边缘很远。
		*/
		width: fit-content;
		transition: transform 260ms cubic-bezier(0.22, 0.72, 0.22, 1);
	}

	.home-side-ad--left {
		left: 18rpx;
	}

	.home-side-ad--left.is-collapsed {
		transform: translateX(calc(-100% - 16rpx));
	}

	/*
		社交入口竖排（右下角），取代原来那个两张图轮播的右侧浮标。

		不给每个图标写固定坐标：容器锚在右下角，flex-direction: column-reverse 让
		数组第一项落在最底下那个老位置、后面的往上叠。所以后台少配几个，剩下的会自动
		沉回角落；多配几个就往上长，两边都不用改样式。

		宽度 fit-content 的理由同上面 .home-side-ad。
	*/
	.home-social-floats {
		position: fixed;
		/*
			尽量贴边，少压住正文。right 不能再小了：图标右上角的叉外扩 6rpx，
			10rpx 时叉离屏幕边还剩 4rpx，再往右叉就出界了。
		*/
		right: 10rpx;
		bottom: calc(300rpx + env(safe-area-inset-bottom));
		z-index: 18;
		display: flex;
		flex-direction: column-reverse;
		align-items: center;
		/* 20rpx 不是随手写的：图标右上角的叉外扩 6rpx，间距小于 12rpx 就会压到上一个图标 */
		gap: 20rpx;
		width: fit-content;
		transition: transform 260ms cubic-bezier(0.22, 0.72, 0.22, 1);
	}

	/* 位移量要大于 自身宽度 + right 偏移，否则收起后右边还留一条 */
	.home-social-floats.is-collapsed {
		transform: translateX(calc(100% + 40rpx));
	}

	/* relative + 不能 overflow:hidden：右上角那个叉是要探出图标边界的 */
	.home-social-float {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 84rpx;
		height: 84rpx;
		border-radius: 50%;
		box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.22);
	}

	/*
		每个图标右上角一个独立的叉。
		外扩 6rpx，而列间距是 20rpx，所以叉的顶边离上一个图标的底边还留 14rpx，不会打架 ——
		调 gap 或这里的 top 时记得一起算。
	*/
	.home-social-float-close {
		position: absolute;
		top: -6rpx;
		right: -6rpx;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		padding: 0;
		border: 1rpx solid rgba(0, 0, 0, 0.08);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.94);
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.2);
		line-height: 1;
	}

	.home-social-float-close::after {
		display: none;
	}

	/* 图标 SVG 自带圆形底色，这里不再垫白底 */
	.home-social-float-icon {
		width: 84rpx;
		height: 84rpx;
		border-radius: 50%;
	}

	/* Instagram 图标本身是圆角方形，不做圆形裁切（同 invite 页） */
	.home-social-float-icon.is-square {
		border-radius: 20rpx;
	}


	.home-side-ad-card {
		overflow: hidden;
		width: 120rpx;
		height: 120rpx;
		border-radius: 16rpx;
		background: transparent;
	}

	.home-side-ad-image {
		display: block;
		width: 100%;
		height: 100%;
    border-radius: 50%;
	}

	.home-side-ad-close {
		position: absolute;
		top: -13rpx;
		right: -5rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40rpx;
		height: 40rpx;
		padding: 0;
		border: none;
		border-radius: 50%;
		background: rgba(241, 247, 250, 0.76);
		box-shadow: 0 4rpx 12rpx rgba(var(--th-shadow-rgb), 0.36);
	}

	.first-deposit-popup-mask {
		position: fixed;
		inset: 0;
		z-index: 80;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 42rpx;
		background: rgba(0, 0, 0, 0.68);
		backdrop-filter: blur(10rpx);
	}

	.first-deposit-popup {
		position: relative;
		display: flex;
		flex-direction: column;
		overflow: hidden !important;
		box-sizing: border-box;
		width: 100%;
		max-width: 620rpx;
		max-height: calc(var(--real-vh, 100lvh) - 210rpx);
		padding: calc(16px + 12px) calc(12px + 12px) calc(12px + 12px);
		border: 1px solid rgba(212, 175, 115, 0.22) !important;
		border-radius: 20px !important;
		background-color: #131315 !important;
		background-image: radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%) !important;
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 24rpx 64rpx rgba(0, 0, 0, 0.55) !important;
	}

	.first-deposit-popup-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		max-width: 620rpx;
	}

	.first-deposit-popup-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 66rpx;
		height: 66rpx;
		margin-top: 26rpx;
		padding: 0;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.7);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.12);
		box-shadow: 0 8rpx 18rpx rgba(var(--th-shadow-rgb), 0.22);
	}

	.first-deposit-popup-close::after,
	.first-deposit-popup-action::after {
		border: none;
	}

	.first-deposit-popup-hero {
		position: relative;
		flex-shrink: 0;
		min-height: 218rpx;
		padding-right: 0;
	}

	.first-deposit-popup-copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		flex: 1;
		min-width: 0;
	}

	.first-deposit-popup-image {
		position: absolute;
		right: -8rpx;
		bottom: -6rpx;
		width: 172rpx;
		height: 158rpx;
		margin: 0;
		filter: drop-shadow(0 12rpx 14rpx rgba(var(--th-shadow-rgb), 0.26));
	}

	.first-deposit-popup-badge {
		padding: 7rpx 14rpx;
		border-radius: 999rpx;
		background: rgba(255, 210, 102, 0.16);
		color: #ffd66e;
		font-size: 20rpx;
		font-weight: 900;
	}

	.first-deposit-popup-badge-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		padding-right: 2rpx;
	}

	.first-deposit-popup-title {
		display: block;
		flex: 1;
		min-width: 0;
		color: #fff2c6;
		font-size: 30rpx;
		font-weight: 950;
		line-height: 1.18;
		white-space: nowrap;
	}

	.first-deposit-popup-title-row {
		display: flex;
		align-items: center;
		width: 100%;
		margin-top: 14rpx;
	}

	.first-deposit-popup-detail {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		margin-left: auto;
		gap: 1rpx;
		min-width: 96rpx;
		height: 42rpx;
		padding: 0 8rpx;
		border: 1rpx solid rgba(255, 214, 106, 0.52);
		border-radius: 999rpx;
		background: rgba(255, 215, 113, 0.1);
		color: #ffd66e;
		font-size: 17rpx;
		font-weight: 900;
	}

	.first-deposit-popup-detail::after {
		border: none;
	}

	.first-deposit-popup-desc {
		display: block;
		width: calc(100% - 178rpx);
		margin-top: 14rpx;
		color: rgba(var(--th-tx-rgb), 0.74);
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1.45;
	}

	.first-deposit-tier-grid {
		flex: 1 1 auto;
		box-sizing: border-box;
		width: 100%;
		height: auto !important;
		min-height: 0;
		max-height: var(--tier-viewport, 430rpx);
		margin-top: 22rpx;
		overflow-x: hidden !important;
		overflow-y: auto !important;
		-webkit-overflow-scrolling: touch;
	}

	.first-deposit-tier-list {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		gap: 8rpx;
		padding-top: 14rpx;
		padding-bottom: 6rpx;
	}

	.first-deposit-tier-card {
		position: relative;
		display: flex;
		align-items: center;
		box-sizing: border-box;
		flex: 0 0 78rpx;
		height: 78rpx;
		padding: 12rpx 18rpx;
		border: 1rpx solid rgba(255, 215, 113, 0.18);
		border-radius: 12rpx;
		background: rgba(255, 220, 126, 0.11);
		transition: border-color 150ms ease, background 150ms ease, box-shadow 150ms ease;
	}

	.first-deposit-tier-card.is-even {
		background: rgba(var(--th-ink-rgb), 0.045);
	}

	.first-deposit-tier-card.recommended {
		border-color: rgba(255, 215, 113, 0.72);
		background: linear-gradient(90deg, rgba(255, 218, 118, 0.18), rgba(var(--th-ink-rgb), 0.06));
		box-shadow: inset 3rpx 0 0 #f2b83e;
	}

	.first-deposit-tier-card.selected,
	.first-deposit-tier-card.selected.is-even {
		border-color: rgba(255, 215, 113, 0.72);
		background: linear-gradient(90deg, rgba(255, 218, 118, 0.18), rgba(var(--th-ink-rgb), 0.06));
		box-shadow: inset 3rpx 0 0 #f2b83e;
	}

	.first-deposit-tier-label {
		color: rgba(var(--th-tx-rgb), 0.58);
		font-size: 18rpx;
		font-weight: 800;
		width: 116rpx;
	}

	.first-deposit-tier-deposit {
		flex: 1;
		color: var(--th-tx-strong);
		font-size: 27rpx;
		font-weight: 950;
	}

	.first-deposit-tier-bonus {
		margin-left: 16rpx;
		color: #ffd66e;
		font-size: 19rpx;
		font-weight: 900;
	}

	.first-deposit-tier-recommended {
		position: absolute;
		top: -10rpx;
		right: 12rpx;
		padding: 3rpx 10rpx;
		border-radius: 999rpx;
		background: #f2b83e;
		color: #3a2605;
		font-size: 16rpx;
		font-weight: 950;
	}

	.first-deposit-popup-action {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		gap: 6rpx;
		width: 100%;
		height: 88rpx;
		margin-top: 26rpx;
		border: none;
		border-radius: 16rpx;
		background: linear-gradient(135deg, #fff0a3, #e7a52d);
		color: #18220f;
		font-size: 27rpx;
		font-weight: 950;
		box-shadow: 0 4rpx 12rpx rgba(var(--th-shadow-rgb), 0.28);
	}

	.home-side-ad-close::after {
		border: none;
	}

	.lobby-page {
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.lobby-page .app-shell {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		padding-bottom: 0;
	}

	.lobby-page .content-scroll {
		/* 基准高度为 0，只吃顶栏剩下的空间；height:auto 会按内容撑满，把顶栏挤没 */
		flex: 1 1 0%;
		height: 0 !important;
		min-height: 0;
		background: transparent;
	}

	.lobby-topbar {
		position: relative;
		z-index: 100;
		flex: 0 0 58px;
		height: 58px;
		min-height: 58px;
		padding: 0 16px;
		border: 0;
		border-bottom: 1px solid rgba(212, 175, 115, 0.12);
		border-radius: 0;
		border-image: none;
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(212, 175, 115, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #161514 0%, #0B0B0D 100%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		background-attachment: scroll;
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
		box-shadow: none;
	}

	.lobby-brand,
	.lobby-header-left,
	.lobby-header-right,
	.lobby-auth,
	.lobby-balance,
	.lobby-hero-copy,
	.lobby-action-copy,
	.lobby-section-title,
	.lobby-action-results {
		display: flex;
	}

	.lobby-brand,
	.lobby-header-left,
	.lobby-header-right,
	.lobby-auth,
	.lobby-section-title {
		align-items: center;
	}

	/* 顶栏三块的高度压缩规则：
	   左块（汉堡 + 字标）允许被压窄，右块（余额胶囊 / 铃铛 / 客服）不缩；
	   左块加 overflow:hidden 兜底 —— 空间真不够时裁掉字标尾部，而不是让 26px 的字标
	   溢出到余额胶囊底下（360/320 宽实测就是这么被盖住的）。 */
	.lobby-header-left {
		flex: 1 1 auto;
		gap: 12px;
		min-width: 0;
		overflow: hidden;
	}

	.lobby-brand {
		flex: 0 1 auto;
		gap: 14rpx;
		min-width: 0;
		overflow: hidden;
	}

	.lobby-plus,
	.lobby-bell,
	.lobby-menu,
	.lobby-action-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.lobby-mark-logo {
		display: block;
		height: 24px;
		max-width: 160px;
	}

	/* 品牌字标：衬线体 + 香槟金上下渐变，替代图片 logo。
	   Georgia 的数字是旧式（oldstyle）字形，7/8 略低于大写字母高度，与参考图一致；
	   Android 无 Georgia 时回退 serif，观感接近。 */
	.lobby-mark-word {
		display: block;
		font-family: Georgia, 'Times New Roman', 'Nimbus Roman', serif;
		/* 窄屏按视口缩放（26px 在 360 宽会和余额胶囊抢位置），上限保持设计值 26px */
		font-size: clamp(20px, 6.6vw, 26px);
		font-weight: 700;
		line-height: 1;
		letter-spacing: -0.5px;
		padding-right: 1px;
		overflow: hidden;
		text-overflow: ellipsis;
		background-image: linear-gradient(180deg, #F2E2C4 0%, #CFB183 45%, #A5854F 100%);
		-webkit-background-clip: text;
		background-clip: text;
		-webkit-text-fill-color: transparent;
		color: #CFB183;
		white-space: nowrap;
	}

	.lobby-section-ico {
		width: 34rpx;
		height: 34rpx;
	}

	.lobby-header-right,
	.lobby-auth {
		flex: 0 0 auto;
		gap: 8px;
	}

	.lobby-wallet {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		height: 34px;
		padding: 3px 3px 3px 10px;
		gap: 8px;
		border-radius: 10px;
		background: radial-gradient(120% 120% at 20% 15%, #242428 0%, #141416 100%);
		border: 1px solid rgba(212, 175, 115, 0.22);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
		box-sizing: border-box;
	}

	.lobby-auth {
		position: relative;
	}

	/* 长余额态：充值按钮收成纯加号（点选区域不变），把宽度让给品牌字标 */
	.lobby-wallet.is-compact .lobby-plus {
		padding: 0 11px;
	}

	.lobby-wallet.is-compact .lobby-plus-text {
		display: none;
	}

	/* 注册就送：悬在注册按钮下方，暗底细金边，上沿尖角指向注册按钮 */
	.lobby-register-bonus {
		position: absolute;
		right: 0;
		top: 100%;
		z-index: 30;
		display: flex;
		align-items: center;
		margin-top: 9px;
		padding: 5px 12px 5px 8px;
		gap: 4px;
		border-radius: 10px;
		background: radial-gradient(120% 120% at 20% 15%, #26262A 0%, #141416 100%);
		border: 1px solid rgba(212, 175, 115, 0.28);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
		white-space: nowrap;
		transform-origin: calc(100% - 29px) 0;
		animation: registerBonusSway 5.2s ease-in-out infinite;
	}

	.lobby-register-bonus::before,
	.lobby-register-bonus::after {
		content: '';
		position: absolute;
		width: 0;
		height: 0;
		background: transparent;
		pointer-events: none;
	}

	.lobby-register-bonus::before {
		top: -7px;
		right: 22px;
		border-left: 7px solid transparent;
		border-right: 7px solid transparent;
		border-bottom: 7px solid rgba(212, 175, 115, 0.45);
	}

	.lobby-register-bonus::after {
		top: -5px;
		right: 23px;
		border-left: 6px solid transparent;
		border-right: 6px solid transparent;
		border-bottom: 6px solid #1a1a1c;
	}

	.lobby-register-bonus-flame {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: auto;
		height: auto;
		border-radius: 0;
		background: transparent;
		font-size: 14px;
		line-height: 1;
		transform-origin: center bottom;
		animation: registerBonusFlame 5.2s ease-in-out infinite;
	}

	.lobby-register-bonus-text {
		color: #C8B08A;
		font-size: 13px;
		font-weight: 600;
		font-style: normal;
		line-height: 1.2;
		text-shadow: none;
		animation: none;
		transform: none;
	}

	@keyframes registerBonusSway {
		0%, 62%, 100% { transform: rotate(0deg); }
		70% { transform: rotate(-8deg); }
		78% { transform: rotate(7deg); }
		86% { transform: rotate(-3deg); }
		94% { transform: rotate(0deg); }
	}

	@keyframes registerBonusFlame {
		0%, 58%, 100% { transform: scale(1) rotate(0deg); }
		66% { transform: scale(1.25) rotate(-12deg); }
		72% { transform: scale(1.45) rotate(10deg); }
		78% { transform: scale(1.28) rotate(-8deg); }
		84% { transform: scale(1.08) rotate(4deg); }
		90% { transform: scale(1) rotate(0deg); }
	}

	.lobby-balance {
		display: flex;
		flex-direction: row;
		align-items: baseline;
		margin-right: 0;
		height: auto;
		padding: 0;
		border: 0;
		background: transparent;
		box-shadow: none;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.2px;
	}

	.lobby-balance-currency {
		margin-right: 2px;
		color: #9E8E76;
		font-size: 9px;
		font-weight: 600;
		line-height: 1;
	}

	.lobby-balance-int {
		color: #F3E5D0;
		font-size: 14px;
		font-weight: 700;
		line-height: 1;
	}

	.lobby-balance-dec {
		color: #C8B08A;
		font-size: 11px;
		font-weight: 600;
		line-height: 1;
	}

	.lobby-plus,
	.lobby-bell,
	.lobby-menu {
		width: 32px;
		height: 32px;
	}

	.lobby-wallet .lobby-plus {
		width: auto;
		height: 26px;
		/* 左右各 8px：es-MX 的「+ Depósito」比 en 的「+ Deposit」略宽，
		   10px 时 390 宽会把左侧 F78 字标挤到只剩 48.4px（差 0.5px 就出省略号） */
		padding: 0 8px;
		gap: 2px;
		border-radius: 7px;
		border: 1px solid rgba(255, 240, 210, 0.35);
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
	}

	.lobby-wallet .lobby-plus-sign,
	.lobby-wallet .lobby-plus-text {
		color: #141311;
		font-size: 12px;
		font-weight: 700;
		line-height: 1;
	}

	.lobby-menu {
		width: auto;
		height: auto;
		padding: 4px;
		border: 0;
		background: transparent;
		color: #C8B08A;
	}

	.lobby-menu-svg {
		display: block;
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
	}

	.lobby-plus {
		display: flex;
		align-items: center;
		gap: 4px;
		width: auto;
		height: 32px;
		padding: 0 16px;
		border: 1px solid rgba(243, 229, 208, 0.35);
		border-radius: 10px;
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		box-shadow: 0 2px 10px rgba(168, 139, 91, 0.25);
	}

	.lobby-plus-sign {
		color: #141311;
		font-size: 16px;
		font-weight: 700;
		line-height: 1;
	}

	.lobby-plus-text {
		color: #141311;
		font-size: 13px;
		font-weight: 700;
		line-height: 1;
		white-space: nowrap;
	}

	.lobby-header-right .lobby-bell {
		position: relative;
		width: 32px;
		height: 32px;
		border-radius: 9px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		background: rgba(255, 255, 255, 0.03);
		box-shadow: none;
		color: #C8B08A;
	}

	.lobby-header-svg {
		display: block;
		width: 17px;
		height: 17px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.lobby-header-right .lobby-bell-dot {
		position: absolute;
		top: 6px;
		right: 7px;
		width: 6px;
		height: 6px;
		border: 0;
		border-radius: 50%;
		background: #E05A47;
		box-shadow: 0 0 0 1.5px #141416;
	}

	.lobby-auth-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: 32px;
		margin: 0;
		padding: 0 14px;
		border: 0;
		border-radius: 10px;
		font-size: 13px;
		font-weight: 400;
		line-height: 32px;
		white-space: nowrap;
	}

	.lobby-auth-btn::after {
		border: 0;
	}

	.lobby-auth-btn.ghost {
		overflow: visible;
		height: 32px;
		padding: 0 14px;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.04);
		color: #D6C5A9;
		box-shadow: none;
	}

	.lobby-auth-btn.solid {
		overflow: visible;
		height: 32px;
		padding: 0 16px;
		border: 1px solid rgba(243, 229, 208, 0.35);
		border-radius: 10px;
		background: linear-gradient(135deg, #DFC79E 0%, #A88B5B 100%);
		color: #141311;
		font-weight: 700;
		box-shadow: 0 2px 10px rgba(168, 139, 91, 0.25);
	}

	.lobby-main {
		gap: 28rpx;
	}

	.lobby-divider {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		margin: 0;
		padding: 28rpx 0 0;
		overflow: visible;
	}

	.lobby-divider::before,
	.lobby-divider::after {
		content: '';
		flex: 1;
		height: 1px;
	}

	.lobby-divider::before {
		background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.06) 18%, rgba(255, 255, 255, 0.28));
	}

	.lobby-divider::after {
		background: linear-gradient(90deg, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0.06) 82%, transparent);
	}

	.lobby-divider-gem {
		flex-shrink: 0;
		width: 7px;
		height: 7px;
		margin: 0 8px;
		background: rgba(255, 255, 255, 0.55);
		transform: rotate(45deg);
		box-shadow: 0 0 6px rgba(255, 255, 255, 0.16);
	}

	.lobby-brand-board {
		display: flex;
		flex-direction: column;
		gap: 28rpx;
		width: 100%;
		margin-top: 20rpx;
	}

	.lobby-brand-board .lobby-divider,
	.lobby-main > .lobby-divider {
		padding: 0;
	}

	.lobby-brand-board-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 28rpx 16rpx;
		width: 100%;
	}

	.lobby-brand-board-item {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		min-height: 56rpx;
		background: none;
	}

	.lobby-brand-board-logo {
		width: 100%;
		height: 52rpx;
		background: none;
		filter: brightness(0.78);
		transition: filter 0.2s ease;
	}

	.lobby-brand-board-item:hover .lobby-brand-board-logo {
		filter: none;
	}

	.lobby-hero-wrap {
		position: relative;
		width: auto;
		/* test.html .main-content：顶 14px、左右 16px，和下一栏间距 20px */
		margin: 14px 16px 20px;
	}

	.lobby-hero-swiper {
		position: relative;
		height: 360rpx;
		overflow: hidden;
		border: 0;
		border-radius: 16px;
		box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5);
	}

	.lobby-hero-swiper::after {
		content: none;
	}

	.lobby-hero-swiper :deep(.uni-swiper),
	.lobby-hero-swiper :deep(.uni-swiper-wrapper),
	.lobby-hero-swiper :deep(.uni-swiper-item) {
		width: 100%;
		height: 100%;
	}

	.lobby-hero {
		position: relative;
		box-sizing: border-box;
		height: 100%;
		overflow: hidden;
		display: flex;
		align-items: flex-start;
	}

	.lobby-hero-image {
		padding: 0;
	}

	/* 黑金氛围光：透明底抠图人物像剪纸贴黑板，靠一层暗金径向光把轮廓从死黑里托出来 */
	.hero-atmosphere {
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		background:
			radial-gradient(ellipse 52% 60% at 54% 46%, rgba(212, 175, 90, 0.3) 0%, rgba(176, 108, 40, 0.17) 40%, rgba(120, 62, 22, 0.06) 66%, transparent 82%);
	}

	/* 前景虚化金币：径向渐变画出立体金币 + 轻微高斯模糊，撒在边缘制造镜头纵深 */
	.hero-coin {
		position: absolute;
		z-index: 2;
		pointer-events: none;
		border-radius: 50%;
		background: radial-gradient(circle at 34% 28%, #fff0bd 0%, #e8c063 28%, #b9862c 60%, #7a5314 88%);
		box-shadow: inset -2rpx -3rpx 8rpx rgba(90, 55, 8, 0.55), 0 0 18rpx rgba(212, 175, 90, 0.32);
	}

	.hero-coin-a {
		left: 8%;
		top: 30%;
		width: 44rpx;
		height: 44rpx;
		filter: blur(2.5rpx);
		opacity: 0.72;
	}

	.hero-coin-b {
		right: 10%;
		top: 20%;
		width: 30rpx;
		height: 30rpx;
		filter: blur(2rpx);
		opacity: 0.6;
	}

	.hero-coin-c {
		right: 16%;
		bottom: 26%;
		width: 56rpx;
		height: 56rpx;
		filter: blur(4rpx);
		opacity: 0.5;
	}

	/* 手指汇合点标题：香槟金大字压在深色渐变遮罩上，给视线落点并遮住底部生硬裁切 */
	.hero-headline {
		position: absolute;
		left: 50%;
		top: 77%;
		transform: translate(-50%, -50%);
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		padding: 16rpx 20rpx;
		pointer-events: none;
		background: radial-gradient(ellipse 82% 130% at 50% 50%, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.32) 58%, transparent 100%);
	}

	.hero-headline-join {
		color: #f0d99b;
		font-size: 22rpx;
		font-weight: 800;
		letter-spacing: 1rpx;
		white-space: nowrap;
		text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.9);
	}

	.hero-headline-bonus {
		margin-top: 4rpx;
		color: #ffd76a;
		font-size: 42rpx;
		font-weight: 900;
		letter-spacing: 0;
		white-space: nowrap;
		text-shadow: 0 0 18rpx rgba(212, 175, 90, 0.5), 0 3rpx 10rpx rgba(0, 0, 0, 0.9);
	}

	.lobby-dots {
		position: absolute;
		top: 16rpx;
		left: 16rpx;
		z-index: 2;
		display: flex;
		justify-content: flex-start;
		gap: 8rpx;
		pointer-events: none;
	}

	.lobby-dot {
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.45);
	}

	.lobby-dot.active {
		width: 22rpx;
		border-radius: 999rpx;
		background: #D4AF37;
	}

	/* 社交入口：一大一小、一左倾一右倾，落在腰部两侧靠拢视觉中心；
	   去掉塑料方块底和油腻高光，用投影 + 降饱和融入黑金氛围 */
	.lobby-hero-telegram {
		position: absolute;
		left: 5%;
		top: 38%;
		z-index: 3;
		width: 150rpx;
		height: 150rpx;
		transform: rotate(-12deg);
		transition: transform 180ms ease;
	}

	.lobby-hero-telegram:active {
		transform: rotate(-12deg) scale(0.92);
	}

	.lobby-hero-telegram-img {
		width: 150rpx;
		height: 150rpx;
		filter: saturate(0.78) drop-shadow(0 8rpx 14rpx rgba(0, 0, 0, 0.6));
	}

	.lobby-hero-whatsapp {
		position: absolute;
		right: 5%;
		top: 34%;
		z-index: 3;
		width: 114rpx;
		height: 114rpx;
		transform: rotate(15deg);
		transition: transform 180ms ease;
	}

	.lobby-hero-whatsapp:active {
		transform: rotate(15deg) scale(0.92);
	}

	.lobby-hero-whatsapp-img {
		width: 114rpx;
		height: 114rpx;
		filter: saturate(0.78) drop-shadow(0 8rpx 14rpx rgba(0, 0, 0, 0.6));
	}

	.lobby-hero-img {
		display: block;
		width: 100%;
		height: auto;
		vertical-align: top;
		object-fit: fill;
		object-position: top center;
		pointer-events: none;
		-webkit-user-drag: none;
		/* 人物缩小 10% 略偏右下，给左侧图标和中间标题腾出呼吸空间，形成三角视觉重心 */
		transform: scale(0.9) translate(4%, 3%);
		transform-origin: 50% 42%;
	}

	.lobby-hero-copy {
		position: relative;
		z-index: 1;
		flex-direction: column;
		align-items: flex-start;
		max-width: 68%;
	}

	.lobby-hero-kicker {
		color: #ffe56a;
		font-size: 22rpx;
		font-weight: 800;
	}

	.lobby-hero-title {
		margin-top: 8rpx;
		color: #fff;
		font-size: 44rpx;
		font-weight: 800;
		line-height: 1.12;
	}

	.lobby-hero-sub {
		margin-top: 8rpx;
		color: rgba(255, 255, 255, 0.9);
		font-size: 22rpx;
		line-height: 1.35;
	}

	.lobby-hero-cta {
		display: flex;
		align-items: center;
		gap: 8rpx;
		height: 58rpx;
		margin-top: 22rpx;
		padding: 0 22rpx;
		border-radius: 999rpx;
		background: #D4AF37;
		color: #3a2a10;
		font-size: 24rpx;
		font-weight: 800;
	}

	.lobby-hero-cta-arrow {
		font-size: 30rpx;
		line-height: 1;
	}

	.lobby-orb {
		position: absolute;
		top: 50%;
		right: -36rpx;
		width: 250rpx;
		height: 250rpx;
		border-radius: 50%;
		background: radial-gradient(circle at 32% 30%, #fff4c8 0%, #ffd36a 12%, #ff8a3d 32%, #ff4d78 52%, #c43cff 74%, #5a22c8 100%);
		box-shadow: inset -16rpx -20rpx 40rpx rgba(70, 10, 90, 0.25);
		transform: translateY(-52%);
	}

	.lobby-orb::after {
		content: '';
		position: absolute;
		top: 16%;
		left: 22%;
		width: 34%;
		height: 22%;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.72);
		filter: blur(2px);
	}

	.lobby-dots {
		position: absolute;
		top: 16rpx;
		left: 16rpx;
		z-index: 2;
		display: flex;
		justify-content: flex-start;
		gap: 8rpx;
		pointer-events: none;
	}

	.lobby-dot {
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.45);
	}

	.lobby-dot.active {
		width: 22rpx;
		border-radius: 999rpx;
		background: #D4AF37;
	}

	.lobby-tile-name {
		color: #ffffff;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.65);
	}

	/* 双彩票入口：左 TRIS / 右 CHISPAZO 各占一半（DOM 顺序即左右顺序）。
	   原来的 2048/682 横幅比例与右侧 48% 插画留白是「全宽单卡」专用，
	   并排后必须去掉，否则卡片会被压成 100rpx 高且文字只剩一半可用宽度。
	   边框用 transparent 占位，让 theme.css 首页玻璃面的 border-color 生效。 */
	.lobby-actions {
		display: flex;
		flex-direction: row;
		align-items: stretch;
		gap: 16rpx;
		width: 100%;
	}

	.lobby-action-tris,
	.lobby-action-results {
		position: relative;
		display: flex;
		align-items: center;
		box-sizing: border-box;
		flex: 1 1 0;
		min-width: 0;
		width: auto;
		min-height: 240rpx;
		aspect-ratio: auto;
		padding: 20rpx 18rpx;
		overflow: visible;
		border: 1rpx solid transparent;
		border-radius: 20rpx;
	}

	.lobby-action-art {
		position: absolute;
		z-index: 2;
		pointer-events: none;
	}

	.lobby-action-tris .lobby-action-art {
		top: -20rpx;
		right: -18rpx;
		width: 136rpx;
		height: 136rpx;
	}

	.lobby-action-art :deep(.uni-image-img) {
		object-fit: contain;
		object-position: right top;
	}

	.lobby-action-results .lobby-action-art {
		top: -20rpx;
		right: -26rpx;
		width: 168rpx;
		height: 156rpx;
	}

	.lobby-action-tris,
	.lobby-action-results {
		align-items: stretch;
	}

	.lobby-action-tris .lobby-action-copy,
	.lobby-action-results .lobby-action-copy {
		position: relative;
		z-index: 1;
		align-self: stretch;
		justify-content: flex-end;
		align-items: flex-start;
	}

	.lobby-action-tris .lobby-action-copy {
		padding-right: 48rpx;
	}

	.lobby-action-results .lobby-action-copy {
		padding-right: 52rpx;
	}

	.lobby-action-copy {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		width: 100%;
		max-width: 100%;
	}

	.lobby-action-kicker {
		color: #e3c56a;
		font-size: 18rpx;
		font-weight: 800;
		letter-spacing: 2rpx;
		line-height: 1.2;
	}

	.lobby-action-title {
		margin-top: 2rpx;
		color: #ffffff;
		font-size: 34rpx;
		font-weight: 800;
		font-style: italic;
		line-height: 1.12;
		overflow-wrap: anywhere;
	}

	.lobby-action-count {
		margin-top: 6rpx;
		color: #fff8e8;
		font-size: 24rpx;
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: 1rpx;
		font-variant-numeric: tabular-nums;
	}

	.lobby-action-sub {
		margin-top: 4rpx;
		color: rgba(255, 255, 255, 0.78);
		font-size: 20rpx;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}

	.lobby-action-cta {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: 6rpx;
		margin-top: 10rpx;
		padding: 6rpx 20rpx;
		/* 参考「JUGAR」主按钮：实心金渐变小胶囊 */
		border: 1rpx solid rgba(255, 244, 214, 0.6);
		border-radius: 999rpx;
		background: linear-gradient(135deg, #ffe9ad 0%, #f0d78c 38%, #D4AF37 78%, #b8922e 100%);
		color: #3a2405;
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1.4;
		box-shadow: 0 4rpx 10rpx rgba(0, 0, 0, 0.35), inset 0 1rpx 0 rgba(255, 255, 255, 0.4);
	}

	.lobby-action-cta-arrow {
		font-size: 24rpx;
		line-height: 1;
	}

	/* ── 活动横幅：直接铺运营图（888×390），横滑一张半 ── */
	/* 卡片宽度占比放在变量里，改宽度只动 --act-w 一处，高度靠 aspect-ratio 自己跟着走 */
	.lobby-act-card {
		--act-w: 82%;
		display: flex;
		flex-wrap: nowrap;
		align-items: flex-start;
		gap: 12rpx;
		overflow-x: auto;
		overflow-y: hidden;
		-webkit-overflow-scrolling: touch;
		scrollbar-width: none;
		/* 这里刻意不用 scroll-snap：
		   mandatory 在 WebKit 里会把目标点算成「相邻的下一张」，手指只划一小段也啪地跳满一格、
		   中途的惯性全被吃掉（"滑一下切一个"）；proximity 又会停在两张各一半的位置。
		   改成完全交给原生惯性，松手停稳后由 settleActCard() 用 rAF 缓动对到最近一张。 */
		overscroll-behavior-x: contain;
	}

	.lobby-act-card::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.lobby-act-item {
		position: relative;
		flex: 0 0 var(--act-w);
		/* 原图 888×390：按原比例出高度，object-fit: cover 就不会裁掉图上左右两端的字 */
		aspect-ratio: 888 / 390;
		box-sizing: border-box;
		overflow: hidden;
		border-radius: 20rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.12);
		/* 图比卡片稍暗的深绿兜底：图没加载出来时不会闪白块 */
		background: #07210f;
		box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.45);
	}

	/* 这里刻意不做 :active 缩放：卡片在可横滑的行里，一按下去就缩一下，
	   滑动起步时整张图跟着抖一次，观感像"被点中"而不是"被拖动"。 */

	/* 无落地页的档位：不做按压反馈，避免「按了却没反应」的错觉 */
	.lobby-act-item.is-static {
		pointer-events: none;
	}

	.lobby-act-img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}

	/* ── 快捷入口：4 张独立深色卡（参考版式），金色图标点缀 ── */
	/* 不再 5 格塞满一行：卡片加宽成约 4 格可见，剩下的一排横滑 */
	.lobby-quick-card {
		display: flex;
		align-items: stretch;
		flex-wrap: nowrap;
		gap: 12rpx;
		/* 顶部留 18rpx 给跨卡的倒计时牌；公告栏已移到本卡上方，
		   .lobby-main 的 28rpx 列间距 + 这里再上提 10rpx，压到约 9px 的紧凑间距 */
		padding: 18rpx 0 6rpx;
		margin: -10rpx 0 -6rpx;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
		overflow-x: auto;
		overflow-y: hidden;
		-webkit-overflow-scrolling: touch;
		scrollbar-width: none;
	}

	.lobby-quick-card::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.lobby-quick-item.is-checkin {
		position: relative;
		z-index: 1;
		overflow: visible;
	}

	.checkin-tag {
		position: absolute;
		top: -8rpx;
		right: -12rpx;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 28rpx;
		padding: 0 10rpx;
		box-sizing: border-box;
		border-radius: 14rpx;
		background: linear-gradient(180deg, #ff5a5a 0%, #d01212 100%);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
		pointer-events: none;
		transform-origin: 16rpx calc(100% + 8rpx);
		/* 抖动跟随首页呼吸节奏：只在 .is-decor-beat 那一拍抖一轮 */
		animation: none;
	}

	.lobby-page.is-decor-beat .checkin-tag {
		animation: checkin-tag-wobble 1.2s ease-in-out 1;
	}

	.checkin-tag-tail {
		position: absolute;
		left: 8rpx;
		bottom: -8rpx;
		width: 0;
		height: 0;
		border-left: 6rpx solid transparent;
		border-right: 6rpx solid transparent;
		border-top: 8rpx solid #d01212;
	}

	.checkin-tag-text {
		color: #fff8e8;
		font-size: 18rpx;
		font-weight: 600;
		line-height: 28rpx;
		letter-spacing: 0;
		white-space: nowrap;
		background: transparent;
		border: 0;
	}

	.lobby-quick-item.is-wheel {
		position: relative;
		z-index: 2;
		overflow: visible;
	}

	/* 几何仍是 62px 稿的 0.58 倍，单位改成 rpx，跟卡片一起随屏宽缩放。 */
	.ribbon-badge {
		position: absolute;
		top: 0;
		right: 0;
		width: 124rpx;
		height: 124rpx;
		overflow: hidden;
		pointer-events: none;
		z-index: 10;
		transform: scale(0.58);
		transform-origin: top right;
	}

	.ribbon-badge::before {
		content: '';
		position: absolute;
		top: 0;
		left: 12rpx;
		width: 12rpx;
		height: 10rpx;
		background: #6e1212;
		border-radius: 4rpx 0 0 0;
	}

	.ribbon-badge::after {
		content: '';
		position: absolute;
		bottom: 12rpx;
		right: 0;
		width: 10rpx;
		height: 12rpx;
		background: #6e1212;
		border-radius: 0 0 4rpx 0;
	}

	.ribbon-badge-band {
		position: absolute;
		top: 22rpx;
		right: -38rpx;
		width: 164rpx;
		padding: 4rpx 0;
		transform: rotate(45deg);
		background: linear-gradient(90deg, #8b1515 0%, #d92626 50%, #7a1010 100%);
		border-top: 2rpx solid #ffd57e;
		border-bottom: 2rpx solid #ffd57e;
		box-shadow: 0 4rpx 16rpx rgba(255, 180, 60, 0.45), 0 6rpx 12rpx rgba(0, 0, 0, 0.6);
		line-height: 1;
		text-align: center;
	}

	.ribbon-badge-text {
		color: #fff3d1;
		font-size: 20rpx;
		font-weight: 800;
		line-height: 1;
		letter-spacing: 1.6rpx;
		white-space: nowrap;
		text-shadow: 0 2rpx 4rpx rgba(90, 10, 10, 0.9);
		background: transparent;
		border: 0;
	}

	.lobby-quick-item {
		flex: 0 0 240rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		gap: 2rpx;
		min-width: 0;
		height: 200rpx;
		box-sizing: border-box;
		padding: 12rpx 6rpx 8rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.16);
		border-radius: 20rpx;
		background: linear-gradient(180deg, #241c0e 0%, #171106 100%);
		box-shadow:
			inset 0 1rpx 0 rgba(255, 232, 168, 0.1),
			0 8rpx 20rpx rgba(0, 0, 0, 0.4);
	}

	/* 红包雨：从右下角悬浮挂件改成快捷入口第一格 */
	.lobby-quick-item.is-redrain {
		position: relative;
		z-index: 1;
		overflow: visible;
	}

	/* 红包图是竖版的（不像其它 4 个是方图），按高度给尺寸，视觉重量才齐平 */
	.lobby-quick-item.is-redrain .lobby-quick-ico {
		overflow: visible;
	}

	.lobby-quick-item.is-redrain .lobby-quick-ico-img {
		width: 90rpx;
		height: 116rpx;
	}

	/*
		倒计时跨在卡片上沿：不占卡片内部高度，5 张卡片的图标/文字基线就还是一排齐的。
		沿用签到卡那个红色促销签的语言（红底 + 米白字），一眼看得出这是限时的。
	*/
	.quick-timer {
		position: absolute;
		top: -16rpx;
		left: 50%;
		z-index: 2;
		height: 26rpx;
		padding: 0 8rpx;
		box-sizing: border-box;
		border-radius: 13rpx;
		background: linear-gradient(180deg, #EF5A3C 0%, #B31F0E 100%);
		box-shadow: 0 2rpx 8rpx rgba(120, 16, 6, 0.55);
		color: #FFF6E4;
		font-size: 17rpx;
		font-weight: 800;
		line-height: 26rpx;
		letter-spacing: 0.2rpx;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
		transform: translateX(-50%);
		pointer-events: none;
	}

	/* 进行中：红牌改成跳动的绿点 + EN CURSO / 进行中，避免跟开场倒计时的红牌混淆 */
	.quick-timer.is-live {
		display: inline-flex;
		align-items: center;
		gap: 6rpx;
		font-size: 15rpx;
		letter-spacing: 0;
	}

	.quick-timer.is-live::before {
		content: '';
		width: 8rpx;
		height: 8rpx;
		flex: 0 0 auto;
		border-radius: 50%;
		background: #8CF2A8;
		box-shadow: 0 0 6rpx rgba(140, 242, 168, 0.8);
		animation: quick-live-pulse 1.4s ease-in-out infinite;
	}

	@keyframes quick-live-pulse {
		0%, 100% { opacity: 1; transform: scale(1); }
		50% { opacity: 0.45; transform: scale(0.72); }
	}

	.lobby-quick-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 120rpx;
		width: 120rpx;
		height: 120rpx;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
	}

	.lobby-quick-ico-img {
		width: 120rpx;
		height: 120rpx;
	}

	/*
		5 格之后每格只剩 67px，「Regalo de asistencia」「Ruleta de la suerte」这类西语标签
		一行必然被省略号吃掉。改成最多两行、不截断；min-height 锁两行高度，
		五张卡片的图标和首行文字仍在同一水平线上。
	*/
	.lobby-quick-name {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		box-sizing: border-box;
		flex: 0 0 auto;
		min-width: 0;
		max-width: 100%;
		min-height: 52rpx;
		padding: 0;
		overflow: hidden;
		color: #E4D5B7;
		font-size: 21rpx;
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
		white-space: normal;
		word-break: break-word;
	}

	.lobby-section-ico.is-flame {
		color: #ff4b1a;
		background: none;
	}

	.lobby-section-ico.is-flame-red {
		color: #ff2a2a;
		background: none;
	}

	.lobby-section-ico.is-gold {
		color: #D4AF37;
	}

	/* ── 游戏分类行（参考新版首页） ── */
	.lobby-category-row {
		display: flex;
		gap: 16rpx;
	}

	.lobby-category-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
	}

	.lobby-category-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 112rpx;
		border-radius: 20rpx;
		background: linear-gradient(180deg, #241c0e 0%, #171106 100%);
		border: 1rpx solid rgba(212, 175, 55, 0.16);
		box-shadow:
			inset 0 1rpx 0 rgba(255, 232, 168, 0.1),
			0 8rpx 20rpx rgba(0, 0, 0, 0.4);
	}

	.lobby-category-ico {
		width: 62rpx;
		height: 62rpx;
	}

	.lobby-category-ico-svg {
		width: 56rpx;
		height: 56rpx;
		color: #D4AF37;
	}

	.lobby-category-name {
		max-width: 100%;
		color: #f3d78a;
		font-size: 22rpx;
		font-weight: 700;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.lobby-section-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		margin-bottom: 16rpx;
	}

	.lobby-section-tools {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		gap: 6px;
	}

	.lobby-section-title {
		gap: 10rpx;
		color: #D4AF37;
		font-size: 30rpx;
		font-weight: 800;
		letter-spacing: 1rpx;
		text-shadow: 0 0 12rpx rgba(212, 175, 55, 0.28);
	}

	.lobby-section-bar {
		flex-shrink: 0;
		width: 3px;
		height: 14px;
		border-radius: 2px;
		background-color: #E1C8A3;
		background-image: none;
	}

	.lobby-section-ico.is-pink {
		color: #D4AF37;
	}

	.lobby-section-ico.is-purple {
		color: #7b5cff;
	}

	.lobby-brand-mark {
		width: 56rpx;
		height: 56rpx;
		flex-shrink: 0;
	}

	/* 热门厂商 / 分类：test.html .section-more，浅褐文字 + > */
	.lobby-more.is-link {
		display: inline-flex;
		align-items: center;
		box-sizing: border-box;
		height: auto;
		padding: 0;
		border: 0;
		background: none;
		color: #8C7E6A;
		font-size: 12px;
		font-weight: 400;
		line-height: 1;
		text-shadow: none;
	}

	.lobby-more.is-link::after {
		content: '>';
		margin-left: 4px;
		font-size: 12px;
		font-weight: 400;
		line-height: 1;
	}

	/* 游戏栏目：test.html .view-all-pill，26px 暗黑磨砂胶囊 */
	.lobby-more.is-pill {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		box-sizing: border-box;
		height: 26px;
		padding: 0 10px;
		border: 1px solid rgba(212, 175, 115, 0.22);
		border-radius: 8px;
		background: radial-gradient(120% 120% at 20% 15%, #26262A 0%, #141416 100%);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
		color: #C8B08A;
		font-size: 12px;
		font-weight: 500;
		line-height: 1;
		text-shadow: none;
	}

	.lobby-more.is-pill:active {
		background: rgba(212, 175, 115, 0.12);
		color: #F3E5D0;
	}

	.lobby-more-chevron {
		width: 12px;
		height: 12px;
		flex-shrink: 0;
		opacity: 0.8;
	}

	.lobby-row-scroll {
		width: 100%;
		white-space: nowrap;
	}

	.lobby-row {
		display: inline-flex;
		gap: 20rpx;
		padding: 4rpx 4rpx 8rpx;
	}

	.lobby-brand-scroll {
		width: 100%;
		max-width: 100%;
		min-width: 0;
		white-space: nowrap;
		overflow-x: auto;
		overflow-y: hidden;
		cursor: grab;
		scrollbar-width: none; /* Firefox */
		-ms-overflow-style: none; /* IE/Edge */
	}

	.lobby-brand-scroll::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.lobby-brand-scroll.is-dragging {
		cursor: grabbing;
		user-select: none;
	}

	.lobby-brand-scroll :deep(.uni-scroll-view) {
		overflow-x: auto !important;
		overflow-y: hidden !important;
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	.lobby-brand-scroll :deep(.uni-scroll-view)::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	.lobby-brand-scroll :deep(.uni-scroll-view-content) {
		width: max-content !important;
		min-width: 100%;
	}

	.lobby-brand-row {
		display: inline-flex;
		flex-wrap: nowrap;
		align-items: center;
		width: max-content;
		min-width: 100%;
		gap: 22rpx;
		padding: 0 4rpx;
	}

	.lobby-brand-item {
		display: inline-flex;
		flex-shrink: 0;
	}

	.lobby-brand-badge {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: flex-start;
		gap: 10rpx;
		flex-shrink: 0;
		width: auto;
		height: 72rpx;
		padding: 0 18rpx 0 14rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.18);
		border-radius: 16rpx;
		box-shadow:
			inset 0 1rpx 0 rgba(255, 232, 168, 0.08),
			0 6rpx 16rpx rgba(0, 0, 0, 0.45);
		background: linear-gradient(180deg, #241c0e 0%, #171106 100%);
		box-sizing: border-box;
		overflow: hidden;
	}

	.lobby-brand-wrap {
		position: sticky;
		top: 0;
		z-index: 6;
		width: auto;
		margin-left: -28rpx;
		margin-right: -28rpx;
		padding: 12rpx 28rpx;
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(212, 175, 115, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #161514 0%, #0B0B0D 100%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		background-attachment: scroll;
		border-bottom: 1px solid rgba(212, 175, 115, 0.12);
	}

	.lobby-brand-logo {
		width: 56rpx;
		height: 40rpx;
		flex-shrink: 0;
	}

	.lobby-brand-hot-ico {
		width: 34rpx;
		height: 34rpx;
		flex-shrink: 0;
		background: none;
		color: #ff4b1a;
	}

	.lobby-brand-fallback {
		padding: 0 12rpx;
		color: #ffffff;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.2;
		text-align: center;
		white-space: normal;
	}

	.lobby-brand-name {
		width: auto;
		max-width: 180rpx;
		margin-top: 0;
		color: #D4AF37;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.25;
		text-align: left;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		text-shadow: none;
	}

	.lobby-trend {
		width: 100%;
		margin: 8rpx 0 20rpx;
	}

	.lobby-trend-head {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-bottom: 20rpx;
	}

	.lobby-trend-title {
		color: #f3d78a;
		font-size: 28rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	/* 跑马灯视口只负责裁掉「横向」溢出的卡片。封面已收进卡面内部，
	   所以这里不需要再为探出的封面预留高度（之前那套 padding-top + 负 margin 已回退）。
	   底部留 12rpx + 负 margin 抵消：给卡片的投影留出落点，
	   否则视口高度刚好等于卡高，阴影被裁光，卡片下边界就"糊"进背景里看不见了 */
	.lobby-trend-viewport {
		overflow: hidden;
		padding-bottom: 12rpx;
		margin-bottom: -12rpx;
	}

	.lobby-trend-track {
		display: flex;
		width: max-content;
		animation: lobby-trend-marquee linear infinite;
	}

	.lobby-trend-group {
		display: flex;
		gap: 16rpx;
		padding-right: 16rpx;
	}

	/* 横卡：左封面 + 右文案。380rpx ≈ 一屏 1.9 张，
	   名称不再被挤成省略号（两行内完整显示），比竖版海报卡信息更全 */
	.lobby-trend-card {
		position: relative;
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 14rpx;
		flex: 0 0 auto;
		box-sizing: border-box;
		width: 380rpx;
		/* 卡高 190rpx − 上下 padding 14rpx×2 = 162rpx，正好等于封面高度，
		   封面完整待在卡面里，不再上下探出 */
		height: 190rpx;
		padding: 14rpx 16rpx;
		overflow: hidden;
		border-radius: 20rpx;
		background: linear-gradient(180deg, #1C180F 0%, #141416 72%);
		/* 描边 2rpx 而不是 1rpx：1rpx 在半透明下只有 0.5 个物理像素，
		   叠加跑马灯的 transform 亚像素位移，边框会被抗锯齿抹掉——
		   表现就是「有的卡有下边线、有的没有」。2rpx + 提到 26% 不透明度后就稳定了 */
		border: 2rpx solid rgba(212, 175, 115, 0.26);
		box-shadow: 0 8rpx 18rpx rgba(0, 0, 0, 0.4), inset 0 1rpx 0 rgba(255, 255, 255, 0.05);
	}

	/* 封面：素材统一 256×350（竖版），宽度按「卡内高 162rpx × 256/350」取 118rpx，
	   高度正好顶满 162rpx，左右不留空。
	   容器本身不参与任何绘制：无描边、无底色、无阴影、不裁圆角，
	   圆角和裁切都交给图片自己 —— 这样图片后面不会再看出一个"框"来 */
	.lobby-trend-thumb {
		position: relative;
		display: block;
		flex: 0 0 auto;
		width: 118rpx;
		aspect-ratio: 256 / 350;
		max-height: 162rpx;
		border: 0;
		background: none;
		box-shadow: none;
		border-radius: 0;
		overflow: visible;
	}

	.lobby-trend-thumb-art {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		border-radius: 14rpx;
		overflow: hidden;
	}

	.lobby-trend-thumb :deep(.lobby-trend-thumb-art),
	.lobby-trend-thumb :deep(.lobby-trend-thumb-art .uni-image),
	.lobby-trend-thumb :deep(.lobby-trend-thumb-art .uni-image-img) {
		position: absolute !important;
		inset: 0 !important;
		display: block !important;
		width: 100% !important;
		height: 100% !important;
		max-height: none !important;
		object-fit: cover !important;
		border-radius: 14rpx !important;
		overflow: hidden !important;
	}

	.lobby-trend-thumb.is-empty {
		background: linear-gradient(180deg, #1B1811, #121214);
	}

	.lobby-trend-copy {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
		padding: 0;
	}

	/* 名称严格一行：超宽截断出省略号，不再折成两行把卡面撑高 */
	.lobby-trend-name {
		display: block;
		overflow: hidden;
		color: #F3EBDA;
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1.22;
		letter-spacing: 0.2rpx;
		/* white-space:nowrap + text-overflow:ellipsis 才会画「…」；
		   配合 min-width:0 的父级，长名（Ways of the Qilin）才能被正常压缩 */
		white-space: nowrap;
		text-overflow: ellipsis;
		word-break: normal;
	}

	.lobby-trend-meta {
		display: flex;
		align-items: center;
		gap: 6rpx;
		margin-top: 10rpx;
	}

	.lobby-trend-agent {
		display: block;
		width: 26rpx;
		height: 26rpx;
		flex: 0 0 auto;
	}

	.lobby-trend-play {
		color: #A99D88;
		font-size: 20rpx;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
		background: transparent;
		border: 0;
	}

	.lobby-trend-amount {
		margin-top: 6rpx;
		color: #E9C87E;
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1.2;
		white-space: nowrap;
		background: transparent;
		border: 0;
		font-variant-numeric: tabular-nums;
	}

	@keyframes lobby-trend-marquee {
		from { transform: translateX(0); }
		to { transform: translateX(-50%); }
	}

	/* ─── TRIS 中奖播报（竖向无缝滚动）────────────────────────
	   高度 = 3 行 × 96rpx，轨道里放两份相同列表，滚到 -50% 正好接回第一份，
	   所以永远看不到断点；上下用 mask 淡出，条目进出不留硬边 */
	.tw-card {
		width: 100%;
		margin: 8rpx 0 20rpx;
		padding: 20rpx 20rpx 10rpx;
		border-radius: 24rpx;
		border: 1px solid rgba(255, 255, 255, 0.06);
		background: #131315;
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
	}

	.tw-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin-bottom: 10rpx;
	}

	.tw-head-left {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
	}

	/* 只做一个金点 + 呼吸光圈，不加「LIVE」字样：这里不是真直播，别过度承诺 */
	.tw-live-dot {
		position: relative;
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
		flex: 0 0 auto;
		background: #CFA346;
	}

	/* 光圈用伪元素做 scale+opacity 扩散，走合成层；不用 box-shadow 动画（每帧重绘）。
	   只在 .is-decor-beat 那一拍跑一次，静止期 opacity:0 完全不渲染 */
	.tw-live-dot::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		border: 2rpx solid rgba(207, 163, 70, 0.6);
		opacity: 0;
	}

	.lobby-page.is-decor-beat .tw-live-dot::after {
		animation: tw-live-pulse 1.2s ease-out 1 both;
	}

	.tw-title {
		color: #E2D4BC;
		font-size: 28rpx;
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: 0.2rpx;
	}

	.tw-sub {
		color: #8C8275;
		font-size: 20rpx;
		font-weight: 600;
		line-height: 1.2;
		white-space: nowrap;
	}

	.tw-viewport {
		height: 288rpx;
		overflow: hidden;
		-webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0) 0, #000 18rpx, #000 calc(100% - 18rpx), rgba(0, 0, 0, 0) 100%);
		mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0) 0, #000 18rpx, #000 calc(100% - 18rpx), rgba(0, 0, 0, 0) 100%);
	}

	.tw-track {
		display: flex;
		flex-direction: column;
		/* 常驻匀速滚动：只动 transform，走合成层，不触发 layout/paint */
		animation: tw-roll linear infinite;
		will-change: transform;
	}

	@keyframes tw-roll {
		from { transform: translate3d(0, 0, 0); }
		to { transform: translate3d(0, -50%, 0); }
	}

	.tw-group {
		display: flex;
		flex-direction: column;
	}

	.tw-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
		height: 96rpx;
	}

	.tw-avatar {
		width: 64rpx;
		height: 64rpx;
		flex: 0 0 auto;
		border-radius: 50%;
		border: 1px solid rgba(207, 163, 70, 0.3);
		background: #1A1A1E;
	}

	.tw-copy {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 0;
		gap: 4rpx;
	}

	.tw-user {
		color: #EDE3D2;
		font-size: 26rpx;
		font-weight: 700;
		line-height: 1.1;
	}

	.tw-meta {
		color: #8C8275;
		font-size: 20rpx;
		font-weight: 500;
		line-height: 1.2;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.tw-amount {
		flex: 0 0 auto;
		color: #E9C87E;
		font-size: 28rpx;
		font-weight: 800;
		letter-spacing: 0.3rpx;
		line-height: 1.2;
		font-variant-numeric: tabular-nums;
	}

	@keyframes tw-live-pulse {
		0% {
			transform: scale(1);
			opacity: 0.75;
		}
		70%,
		100% {
			transform: scale(2.6);
			opacity: 0;
		}
	}

	.lobby-section {
		width: 100%;
		min-width: 0;
	}

	/* 四列：热门游戏与各品牌栏共用这套栅格，封面是 256×350 竖版。
	   LOBBY_PAGE_SIZE=12 正好是 4×3 的整屏，不会出现半截空行。 */
	.lobby-grid {
		display: grid;
		/* 一行 4 张：390 屏下封面约 85.5×117，正好是 256:350，素材原样满格不裁 */
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 12rpx;
		width: 100%;
	}

	/* 入场动画只挂在"这次被翻的那一栏"（由 lobbyPageFxClass 动态加类）。
	   默认不带动画，其它栏的 class 保持稳定，不会因为全局方向变化被牵连重放。 */
	.lobby-grid.is-page-next {
		animation: lobbyPageInNext 0.26s cubic-bezier(0.22, 0.61, 0.36, 1);
	}

	.lobby-grid.is-page-prev {
		animation: lobbyPageInPrev 0.26s cubic-bezier(0.22, 0.61, 0.36, 1);
	}

	@keyframes lobbyPageInNext {
		from {
			opacity: 0.4;
			transform: translateX(16px);
		}

		to {
			opacity: 1;
			transform: translateX(0);
		}
	}

	@keyframes lobbyPageInPrev {
		from {
			opacity: 0.4;
			transform: translateX(-16px);
		}

		to {
			opacity: 1;
			transform: translateX(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lobby-grid.is-page-next,
		.lobby-grid.is-page-prev {
			animation: none;
		}
		/* 系统要求减弱动效时，中奖播报停在第一屏，不自动滚 */
		.tw-track {
			animation: none;
		}
		.tw-live-dot {
			animation: none;
		}
	}

	.lobby-grid .lobby-tile {
		width: auto;
		min-width: 0;
		display: flex;
	}

	.lobby-grid .lobby-tile-name,
	.lobby-grid .lobby-tile-thumb {
		width: 100%;
	}

	.lobby-grid .lobby-tile-thumb {
		width: 100%;
		height: auto;
	}

	.lobby-tile {
		display: inline-flex;
		flex-direction: column;
		width: 148rpx;
	}

	/* 按压反馈：与「全部游戏」.sg-card:active 完全一致（0.97 + 无 transition，
	   按下瞬间缩一下、松手立刻弹回）。点封面、点收藏星标都会触发：
	   :active 会沿祖先链生效，星标在 .lobby-tile 内，所以整块一起缩。 */
	.lobby-tile:active {
		transform: scale(0.97);
	}

	.lobby-tile-thumb {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 148rpx;
		/* 无固定高：高度由里面的封面图按自身比例撑开（方形图就方、横图就扁）。
		   min-height 只用于图片尚未加载完的那一下，避免卡片先塌成 0 再弹开 */
		height: auto;
		min-height: 90rpx;
		overflow: hidden;
		border: 1rpx solid rgba(212, 175, 55, 0.18);
		border-radius: 16rpx;
		background: linear-gradient(180deg, #241c0e 0%, #171106 100%);
		box-shadow: 0 6rpx 16rpx rgba(0, 0, 0, 0.4);
	}

	.lobby-pager {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 6px;
		margin-top: 0;
	}

	.lobby-pager-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 26px;
		height: 26px;
		padding: 0;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 8px;
		background: radial-gradient(120% 120% at 20% 15%, #26262A 0%, #141416 100%);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
		color: #DFC79E;
		line-height: 0;
	}

	.lobby-pager-arrow {
		width: 7px;
		height: 7px;
		border-top: 1.5px solid #DFC79E;
		border-right: 1.5px solid #DFC79E;
		box-sizing: border-box;
	}

	.lobby-pager-arrow.is-prev {
		transform: translateX(1px) rotate(-135deg);
	}

	.lobby-pager-arrow.is-next {
		transform: translateX(-1px) rotate(45deg);
	}

	.lobby-pager-btn.disabled {
		color: #544E45;
		border-color: rgba(255, 255, 255, 0.04);
		opacity: 1;
	}

	.lobby-pager-btn.disabled .lobby-pager-arrow {
		border-color: #544E45;
	}

	.lobby-pager-status {
		min-width: 72rpx;
		color: #ffffff;
		font-size: 22rpx;
		font-weight: 800;
		text-align: center;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.65);
	}

	/* 格子锁定素材原比例 256:350：cover 就是原样满格，既不裁切也不变形；
	   图未到也先占住整格，不会塌陷（不需要骨架） */
	.lobby-tile-thumb.is-cover {
		/* flex + 居中：图没到之前，格子中间那个转圈要正好在正中 */
		display: flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		aspect-ratio: 256 / 350;
	}

	/* 图未加载完时的转圈：放在图片下面一层（图片绝对定位盖上来就看不见了），
	   只在「有图 + 没加载完 + 没破图」时渲染，破图会换成文字占位 */
	.lobby-tile-spinner {
		box-sizing: border-box;
		width: 40rpx;
		height: 40rpx;
		border: 3rpx solid rgba(212, 175, 55, 0.24);
		border-top-color: #D4AF37;
		border-radius: 50%;
		animation: lobbyCoverSpin 0.75s linear infinite;
		pointer-events: none;
	}

	@keyframes lobbyCoverSpin {
		to {
			transform: rotate(360deg);
		}
	}

	/* 封面沿用原有比例补丁：不额外加伪元素占位 */
	.lobby-tile-thumb.is-cover::before {
		content: none;
	}

	/* 左上角在线人数：.lobby-tile-thumb 有 overflow:hidden + 圆角，
	   角标必须用正偏移留在卡片内部，负偏移会被裁掉（曾只剩 63% 可见） */
	.lobby-online {
		position: absolute;
		z-index: 2;
		left: 6rpx;
		top: 6rpx;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 4rpx;
		/* 封面改成 3:2 横版后卡高只有 ~57px，角标跟着收一号，别压住游戏名 */
		max-width: calc(100% - 36rpx);
		padding: 3rpx 9rpx 3rpx 7rpx;
		border: 1rpx solid rgba(246, 217, 138, 0.32);
		border-radius: 999rpx;
		background: rgba(4, 14, 8, 0.72);
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.45);
		pointer-events: none;
	}

	.lobby-online-dot {
		width: 8rpx;
		height: 8rpx;
		flex-shrink: 0;
		border-radius: 50%;
		background: #3DDC84;
		box-shadow: 0 0 8rpx rgba(61, 220, 132, 0.9);
		animation: lobby-online-pulse 1.6s ease-in-out infinite;
	}

	.lobby-online-num {
		color: #f6d98a;
		font-size: 18rpx;
		font-weight: 800;
		line-height: 1;
		letter-spacing: 0.5rpx;
		white-space: nowrap;
	}

	@keyframes lobby-online-pulse {
		0%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
		50% {
			opacity: 0.55;
			transform: scale(0.85);
		}
	}

	/* 游戏卡右上角不再放收藏星标（已按需求去掉），此处不保留任何星标定位样式。 */

	/* 素材统一 256×350，格子同比例：cover 就是原样满格，不裁不留边；
	   万一混进别的比例，也是裁掉边而不是留白条 */
	.lobby-tile-cover {
		position: absolute;
		inset: 0;
		z-index: 0;
		display: block;
		width: 100%;
		height: 100%;
		border-radius: 0;
		overflow: hidden;
	}

	.lobby-tile-thumb ::v-deep .lobby-tile-cover,
	.lobby-tile-thumb ::v-deep .lobby-tile-cover .uni-image,
	.lobby-tile-thumb ::v-deep .lobby-tile-cover img,
	.lobby-tile-thumb ::v-deep .lobby-tile-cover .uni-image-img {
		position: absolute !important;
		inset: 0 !important;
		display: block !important;
		width: 100% !important;
		height: 100% !important;
		max-height: none !important;
		min-height: 0 !important;
		object-fit: cover !important;
		object-position: center center;
		border-radius: 0;
	}

	.lobby-tile-img {
		width: 104rpx;
		height: 104rpx;
	}

	.lobby-tile-variant {
		padding: 0 10rpx;
		color: #fff;
		font-size: 26rpx;
		font-weight: 800;
		text-align: center;
		white-space: normal;
	}

	.lobby-tile-name {
		width: 100%;
		min-width: 0;
		box-sizing: border-box;
		margin-top: 10rpx;
		padding: 0 4rpx;
		color: #D4AF37;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.25;
		text-align: center;
		white-space: normal;
		overflow-wrap: anywhere;
		word-break: break-word;
		text-shadow: none;
	}

	.lobby-legacy {
		display: flex;
		flex-direction: column;
		gap: 28rpx;
		margin: 8rpx -28rpx 0;
		/* 页面末尾的 tabbar 留白统一挂在这一层：法务区目前显示三节，
		   留白仍要留着，否则最后一屏内容会被底部导航压住。恢复/注释小节都无需改这里。 */
		padding: 32rpx 28rpx calc(143rpx + env(safe-area-inset-bottom) + 88rpx);
		border-radius: 36rpx 36rpx 0 0;
		background: transparent;
		color: #ffffff;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9);
	}

	/* 品牌墙下分隔线到版权的距离，对齐线到标志的 28rpx，去掉网格间距和空栏撑出的空白。 */
	.layout-grid > .lobby-main + .lobby-legacy {
		margin-top: -28rpx;
		padding-top: 28rpx;
		gap: 0;
	}

	.layout-grid > .lobby-main + .lobby-legacy > .main-column {
		display: none;
	}

	.layout-grid > .lobby-main + .lobby-legacy .copyright {
		margin-top: 0;
	}

	.lobby-page .draw-hub-card {
		border: 1rpx solid rgba(212, 175, 55, 0.4) !important;
		border-radius: 20rpx !important;
		background-color: #0a0a0a !important;
		background-image: none !important;
		box-shadow: none !important;
		backdrop-filter: none;
		overflow: visible !important;
	}

	.draw-board {
		box-sizing: border-box;
		padding: 16rpx 12rpx 12rpx;
	}

	.draw-board-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
	}

	.draw-board-brand {
		display: flex;
		align-items: center;
		gap: 14rpx;
		min-width: 0;
		flex: 1;
	}

	.draw-board-logo {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		border: 2rpx solid #D4AF37;
		background: #0A0A0A;
		box-shadow: inset 0 0 12rpx rgba(212, 175, 55, 0.28);
	}

	.draw-board-logo-img {
		width: 52rpx;
		height: 52rpx;
	}

	.draw-board-copy {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.draw-board-name {
		overflow: hidden;
		color: #D4AF37;
		font-size: 28rpx;
		font-weight: 800;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
		text-shadow: 0 0 12rpx rgba(212, 175, 55, 0.3);
	}

	.draw-board-hint {
		margin-top: 4rpx;
		color: rgba(255, 255, 255, 0.72);
		font-size: 20rpx;
		line-height: 1.2;
	}

	.draw-board-side {
		display: flex;
		align-items: center;
		gap: 18rpx;
		flex-shrink: 0;
	}

	.draw-board-prize {
		color: #D4AF37;
		font-size: 32rpx;
		font-weight: 800;
		line-height: 1.1;
	}

	.draw-board-clock {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
	}

	.draw-board-clock-label {
		color: rgba(255, 255, 255, 0.68);
		font-size: 18rpx;
		line-height: 1.2;
	}

	.draw-board-clock-value {
		color: #D4AF37;
		font-size: 30rpx;
		font-weight: 800;
		line-height: 1.15;
		font-variant-numeric: tabular-nums;
	}

	.draw-board-tabs {
		width: 100%;
		margin-top: 8rpx;
		overflow: hidden;
	}

	.draw-board-tabs .draw-hub-tab-row {
		display: inline-flex;
		width: max-content;
		min-width: 100%;
	}

	.draw-board-tabs .draw-hub-tab {
		flex: 0 0 auto;
		min-width: 0;
		max-width: none;
		height: 64rpx;
		padding: 0 20rpx 12rpx;
	}

	.draw-board-tabs .draw-hub-tab text {
		white-space: nowrap;
		text-align: center;
		line-height: 1;
		overflow: visible;
		text-overflow: clip;
		font-size: 22rpx;
	}

	.draw-board-live {
		margin-top: 12rpx;
	}

	.draw-board-numbers {
		display: flex;
		align-items: flex-end;
		gap: 10rpx;
		margin-top: 18rpx;
	}

	.draw-board-slot {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
		flex: 1;
		min-width: 0;
	}

	.draw-board-slot-label {
		color: #e3c56a;
		font-size: 18rpx;
		font-weight: 700;
		letter-spacing: 1rpx;
		line-height: 1.1;
	}

	.draw-board-slot-num {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 92rpx;
		border: 2rpx solid #D4AF37;
		border-radius: 16rpx;
		background:
			linear-gradient(180deg, rgba(212, 175, 55, 0.16), transparent 55%),
			#0A0A0A;
		box-shadow:
			inset 0 0 0 1rpx rgba(212, 175, 55, 0.28),
			inset 0 0 18rpx rgba(212, 175, 55, 0.12);
		color: #D4AF37;
		font-size: 44rpx;
		font-weight: 800;
		text-shadow: 0 0 12rpx rgba(212, 175, 55, 0.45);
	}

	.draw-board-detail {
		flex-shrink: 0;
		align-self: center;
		margin-left: 4rpx;
		color: rgba(255, 255, 255, 0.86);
		font-size: 22rpx;
		font-weight: 700;
	}

	.draw-board-count {
		display: flex;
		align-items: flex-start;
		justify-content: center;
		gap: 36rpx;
		margin-top: 12rpx;
		padding: 0;
	}

	.draw-board-count-unit {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
		flex: 1;
		width: auto;
		min-width: 0;
	}

	.draw-board-count-line {
		position: relative;
		display: flex;
		align-items: center;
		width: 100%;
	}

	.draw-board-count-unit .draw-board-slot-num {
		flex: 1;
		height: 88rpx;
		padding: 0 8rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 12rpx;
		background: rgba(212, 175, 55, 0.08);
		box-shadow: none;
		color: #D4AF37;
		font-size: 40rpx;
	}

	.draw-board-count-colon {
		position: absolute;
		left: 100%;
		top: 50%;
		z-index: 1;
		width: 36rpx;
		margin: 0;
		color: #D4AF37;
		font-size: 40rpx;
		font-weight: 800;
		line-height: 1;
		text-align: center;
		transform: translateY(-50%);
		text-shadow: 0 0 10rpx rgba(212, 175, 55, 0.45);
	}

	.draw-board-wait {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6rpx;
		margin-top: 22rpx;
		padding: 18rpx 0 8rpx;
	}

	.draw-board-wait-title {
		color: #D4AF37;
		font-size: 32rpx;
		font-weight: 800;
	}

	.draw-board-wait-sub {
		color: rgba(255, 255, 255, 0.72);
		font-size: 22rpx;
	}

	.draw-board-stats {
		margin-top: 12rpx;
	}

	.draw-board .draw-hub-note {
		margin: 16rpx 0 10rpx;
	}

	.lobby-page .draw-hub-watermark {
		opacity: 0.12;
	}

	.lobby-page .draw-hub-title,
	.lobby-page .draw-hub-promo-name,
	.lobby-page .draw-promo-name,
	.lobby-page .draw-hub-count-title,
	.lobby-page .draw-hub-time,
	.lobby-page .draw-hub-drawing-title,
	.lobby-page .draw-hub-result-title {
		color: #ffffff;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.65);
	}

	.lobby-page .draw-hub-title-currency,
	.lobby-page .draw-hub-tab.active,
	.lobby-page .draw-promo-rate,
	.lobby-page .draw-hub-issue,
	.lobby-page .draw-hub-history,
	.lobby-page .draw-hub-note {
		color: #D4AF37;
	}

	.lobby-page .draw-hub-badge,
	.lobby-page .draw-hub-issue {
		border-color: transparent;
		background: rgba(4, 22, 12, 0.36);
		color: #D4AF37;
	}

	.lobby-page .draw-hub-tab,
	.lobby-page .draw-hub-tab text {
		color: #D4AF37;
		text-shadow: none;
	}

	.lobby-page .draw-hub-tab.active::after {
		height: 4rpx;
		border-radius: 4rpx;
		background: linear-gradient(90deg, rgba(212, 175, 55, 0.15), #D4AF37, rgba(212, 175, 55, 0.15));
	}

	.lobby-page .draw-hub-tabs,
	html[data-theme='light'] .lobby-page .draw-hub-tabs {
		border-bottom-color: rgba(255, 75, 125, 0.12);
		background: transparent !important;
	}

	.lobby-page .draw-hub-main {
		border-color: transparent;
		background: transparent;
	}

	.lobby-page .draw-hub-cta {
		background: #D4AF37;
		box-shadow: none;
		color: #3a2a10;
	}

	.lobby-page .draw-hub-countdown,
	.lobby-page .draw-hub-countdown.is-drawing,
	.lobby-page .draw-hub-countdown.is-result,
	.lobby-page .draw-hub-prev,
	html[data-theme='light'] .lobby-page .draw-hub-countdown,
	html[data-theme='light'] .lobby-page .draw-hub-prev {
		border-color: transparent !important;
		background: transparent !important;
		box-shadow: none;
	}

	.lobby-page .draw-hub-time-num,
	html[data-theme='light'] .lobby-page .draw-hub-time-num {
		border-color: #D4AF37 !important;
		background: rgba(4, 22, 12, 0.48) !important;
		color: #ffffff !important;
	}

	.lobby-page .draw-hub-colon,
	.lobby-page .draw-hub-time-label,
	.lobby-page .draw-hub-muted,
	.lobby-page .draw-hub-drawing-sub,
	.lobby-page .draw-hub-result-sub {
		color: #ffffff !important;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.65);
	}

	.lobby-page .draw-hub-small-btn {
		border-color: transparent;
		background: rgba(4, 22, 12, 0.36);
		color: #D4AF37;
	}

	.lobby-page .lucky-number,
	html[data-theme='light'] .lobby-page .lucky-number {
		border-color: rgba(255, 75, 125, 0.28);
		background: rgba(4, 22, 12, 0.48);
		color: #ffffff;
		box-shadow: none;
	}

	.lobby-page .lucky-mp.is-win {
		background: linear-gradient(180deg, #ff6d93, #ff3d78);
		color: #ffffff;
	}

	.lobby-page .lucky-mp.is-lose {
		background: rgba(4, 22, 12, 0.36);
		color: #D4AF37;
	}

	.lobby-page .number-ball,
	html[data-theme='light'] .lobby-page .number-ball,
	html[data-theme='light'] .lobby-page .mp-ball.is-win {
		background: linear-gradient(180deg, #ff6d93, #ff3d78);
		color: #ffffff;
	}

	.lobby-page .draw-hub-note {
		border-top-color: rgba(255, 75, 125, 0.12);
	}

	.lobby-page .home-notice-wrap,
	html[data-theme='light'] .lobby-page .home-notice-wrap {
		border-color: transparent !important;
		border-radius: 20rpx;
		background-color: #131315 !important;
		background-image: radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%) !important;
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 8px 20px rgba(0, 0, 0, 0.5);
	}

	.lobby-page .notice-svg {
		color: #D4AF37;
	}

	.lobby-page .home-notice ::v-deep .uni-noticebar__content-text,
	.lobby-page .home-notice ::v-deep .uni-noticebar__content-wrapper {
		color: #ffffff !important;
	}

	@media screen and (max-width: 380px) {
		.top-auth-btn {
			height: 58rpx;
			padding: 0 10rpx;
			font-size: 20rpx;
		}

		.mode-grid {
			gap: 12rpx;
		}

		.mode-title,
		.game-desc {
			font-size: 20rpx;
		}
	}
</style>
