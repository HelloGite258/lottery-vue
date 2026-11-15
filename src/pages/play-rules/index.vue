<template>
	<view class="rules-page">
		<view class="page-bg"></view>

		<!-- 顶部导航栏 -->
		<view class="sec-header">
			<view class="sec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#C8B08A"></uni-icons>
			</view>
			<view class="sec-copy">
				<text class="sec-title">{{ content.title }}</text>
				<text class="sec-sub">{{ content.desc }}</text>
			</view>
			<view class="guide-badge">
				<text class="guide-badge-text">{{ fmtCount(content.items.length) }}</text>
			</view>
		</view>

		<scroll-view scroll-y :scroll-top="scrollTop" :scroll-into-view="scrollTarget" :scroll-with-animation="true" class="rules-scroll" @scroll="onScroll">
			<view id="rules-top" style="height: 1rpx;"></view>
			<view class="rules-shell">

				<!-- 搜索 -->
				<view class="search-box">
					<uni-icons type="search" size="16" color="rgba(var(--th-tx-rgb), 0.4)"></uni-icons>
					<input class="search-input" :value="query" :placeholder="content.searchPlaceholder" placeholder-class="search-ph" @input="onSearch" />
				</view>

				<!-- 分类 tab -->
				<scroll-view scroll-x :show-scrollbar="false" class="cat-bar">
					<view class="cat-row">
						<view
							v-for="c in content.cats"
							:key="c.key"
							:class="['cat-chip', { active: activeCat === c.key }]"
							:style="activeCat === c.key ? { borderColor: '#d4af37', background: '#d4af37' } : {}"
							@tap="activeCat = c.key"
						>
							<text class="cat-chip-text">{{ c.label }}</text>
							<text class="cat-chip-num">{{ c.count }}</text>
						</view>
					</view>
				</scroll-view>

				<!-- 列表 -->
				<view class="rule-list">
					<view
						v-for="item in filteredItems"
						:id="'rule-' + item.key"
						:key="item.key"
						:class="['rule-card', { 'is-open': activeKey === item.key }]"
						:style="{ '--cc': item.catColor }"
					>
						<!-- 折叠行 -->
						<view class="rule-top" @tap="toggle(item.key)">
							<!-- 左侧 icon 槽（预留，后续替换为自定义 icon 图） -->
							<!-- 左侧 icon 槽已按需求隐藏（保留结构备用）
							<view class="rule-ico">
								<image v-if="item.icon" :src="item.icon" class="rule-ico-img" mode="aspectFit"></image>
								<view v-else-if="item.cards" class="rule-cards">
									<view
										v-for="(cd, ci) in item.cards"
										:key="ci"
										:class="['rule-card-mini', { red: cd === 'A' }]"
										:style="cardStyle(ci, item.cards.length)"
									>
										<text class="rule-card-rank">{{ cd }}</text>
									</view>
								</view>
								<text v-else class="rule-ico-emoji">{{ item.emoji }}</text>
							</view>
							-->
							<view class="rule-mid">
								<view class="rule-name-row">
									<text class="rule-cat-badge">{{ item.catLabel }}</text>
									<text class="rule-name">{{ item.title }}</text>
								</view>
								<text class="rule-tagline">{{ item.tagline }}</text>
							</view>
							<uni-icons :type="activeKey === item.key ? 'top' : 'bottom'" size="16" color="rgba(var(--th-tx-rgb), 0.4)"></uni-icons>
						</view>

						<!-- 展开内容 -->
						<view :class="['rule-body-wrap', { 'is-open': activeKey === item.key }]">
							<view class="rule-body">
								<!-- 中奖条件 -->
								<view class="win-box">
									<view class="win-box-ico">
										<svg-icon name="gift" :size="40" />
									</view>
									<view class="win-box-copy">
										<text class="win-box-label">{{ content.winLabel }}</text>
										<text class="win-box-text">{{ item.win }}</text>
									</view>
								</view>

								<!-- 子 tab -->
								<view class="sub-bar">
									<view
										v-for="st in subtabs"
										:key="st"
										:class="['sub-chip', { active: activeSub === st }]"
										:style="activeSub === st ? { borderColor: '#d4af37', background: '#d4af37' } : {}"
										@tap="activeSub = st"
									>
										<uni-icons :type="subIcon[st]" size="13" :color="activeSub === st ? '#ffffff' : 'rgba(var(--th-tx-rgb), 0.55)'"></uni-icons>
										<text class="sub-chip-text">{{ content.subtabLabels[st] }}</text>
									</view>
								</view>

								<!-- 怎么玩 -->
								<view v-if="activeSub === 'how'" class="sub-content">
									<text class="sub-sec-title">{{ content.sectionLabels.what }}</text>
									<text class="sub-desc">{{ item.what }}</text>
									<template v-if="item.steps && item.steps.length">
										<text class="sub-sec-title sub-sec-gap">{{ content.sectionLabels.how }}</text>
										<view class="steps">
											<view v-for="(s, i) in item.steps" :key="i" class="step">
												<view class="step-num"><text class="step-num-text">{{ i + 1 }}</text></view>
												<text class="step-text">{{ s }}</text>
											</view>
										</view>
									</template>
								</view>

								<!-- 赔率表（实时读取 gamePrizeConfig） -->
								<view v-else-if="activeSub === 'odds'" class="sub-content">
									<text class="sub-desc">{{ item.odds }}</text>
									<template v-if="activeOdds && activeOdds.blocks && activeOdds.blocks.length">
										<view v-for="(blk, bi) in activeOdds.blocks" :key="bi" class="odds-block">
											<text v-if="blk.title" class="odds-block-title">{{ blk.title }}</text>
											<view v-if="blk.type === 'digit'" class="odds-digits">
												<view
													v-for="d in blk.digits"
													:key="d"
													:class="['odds-digit-chip', { active: curDigit(blk) === d }]"
													:style="curDigit(blk) === d ? { borderColor: '#d4af37', color: '#f6d98a' } : {}"
													@tap="oddsDigit = d"
												>
													<text class="odds-digit-text">{{ d }}</text>
												</view>
											</view>
											<view class="odds-table">
												<view class="odds-tr odds-thead">
													<text v-for="(c, ci) in blk.columns" :key="ci" :class="['odds-th', 'col-' + ci]">{{ c }}</text>
												</view>
												<view
													v-for="(row, ri) in (blk.type === 'digit' ? blk.byDigit[curDigit(blk)] : blk.rows)"
													:key="ri"
													:class="['odds-tr', { alt: ri % 2 === 1 }]"
												>
													<text v-for="(cell, ci) in row" :key="ci" :class="['odds-td', 'col-' + ci]">{{ cell }}</text>
												</view>
											</view>
										</view>
										<view v-if="activeOdds.maxPrize" class="odds-max">
											<text class="odds-max-label">🎉 {{ content.oddsLabels.maxLabel }}</text>
											<text class="odds-max-num">{{ activeOdds.maxPrize }}</text>
										</view>
									</template>
									<text v-else class="sub-desc odds-empty">{{ content.oddsEmpty }}</text>
								</view>

								<!-- 示例 -->
								<view v-else-if="activeSub === 'example'" class="sub-content">
									<view v-if="item.example && item.example.ndCases" class="eg-cases">
										<view v-for="(cs, ci) in item.example.ndCases" :key="ci" class="eg-case">
											<view class="eg-case-head">
												<text class="eg-case-title">{{ content.egLabels.mode }} {{ cs.mode }}</text>
												<text :class="['eg-case-tag', cs.win ? 'win' : 'lose']">{{ cs.win ? content.egLabels.win : content.egLabels.lose }}</text>
											</view>
											<view class="eg-case-row">
												<text class="eg-case-label">{{ content.egLabels.sel }}</text>
												<view class="eg-tiles">
													<text v-for="(t, ti) in cs.pick" :key="ti" class="eg-tile eg-bet">{{ t }}</text>
												</view>
											</view>
											<view class="eg-hm">
												<text class="eg-hm-label cover">{{ content.egLabels.gen }}</text>
												<view class="eg-hm-tags">
													<text v-for="(p, pi) in permChips(cs.perms, cs.permsTotal).shown" :key="pi" class="eg-hm-tag cover">{{ p }}</text>
													<text v-if="permChips(cs.perms, cs.permsTotal).rest > 0" class="eg-hm-tag eg-pos-muted">… +{{ permChips(cs.perms, cs.permsTotal).rest }}</text>
												</view>
											</view>
											<view class="eg-case-row">
												<text class="eg-case-label">{{ content.egLabels.draw }}</text>
												<view class="eg-tiles">
													<text v-for="(t, ti) in cs.draw" :key="ti" :class="'eg-tile ' + ((cs.hl && cs.hl.indexOf(ti) !== -1) ? 'eg-hl' : 'eg-plain')">{{ t }}</text>
												</view>
											</view>
											<text :class="['eg-case-result', cs.win ? 'win' : 'lose']">{{ cs.result }}</text>
											<text v-if="cs.note" class="eg-note">{{ cs.note }}</text>
										</view>
									</view>
									<view v-else-if="item.example && item.example.dan" class="eg-case">
										<view v-if="item.example.posPick" class="eg-hm">
											<text class="eg-hm-label cover">{{ content.egLabels.posPick }}</text>
											<view class="eg-hm-tags">
												<text
													v-for="(label, pi) in positionLabels()"
													:key="pi"
													:class="['eg-hm-tag', item.example.posPick.indexOf(pi) !== -1 ? 'cover' : 'eg-pos-muted']"
												>{{ label }}</text>
											</view>
										</view>
										<view class="eg-case-row">
											<text class="eg-case-label">{{ content.egLabels.dan }}</text>
											<view class="eg-tiles">
												<text v-for="(t, ti) in item.example.dan" :key="ti" class="eg-tile eg-miss">{{ t }}</text>
											</view>
										</view>
										<view class="eg-case-row">
											<text class="eg-case-label">{{ content.egLabels.tuo }}</text>
											<view class="eg-tiles">
												<text v-for="(t, ti) in item.example.tuo" :key="ti" class="eg-tile eg-bet">{{ t }}</text>
											</view>
										</view>
										<view class="eg-hm">
											<text class="eg-hm-label cover">{{ content.egLabels.perms }}</text>
											<view class="eg-hm-tags">
												<text v-for="(p, pi) in permChips(item.example.perms, item.example.permsTotal).shown" :key="pi" class="eg-hm-tag cover">{{ p }}</text>
												<text v-if="permChips(item.example.perms, item.example.permsTotal).rest > 0" class="eg-hm-tag eg-pos-muted">… +{{ permChips(item.example.perms, item.example.permsTotal).rest }}</text>
											</view>
										</view>
										<view class="eg-case-row">
											<text class="eg-case-label">{{ content.egLabels.draw }}</text>
											<view class="eg-tiles">
												<text v-for="(t, ti) in item.example.draw" :key="ti" :class="'eg-tile ' + (item.example.win ? 'eg-hl' : 'eg-plain')">{{ t }}</text>
											</view>
										</view>
										<text :class="['eg-case-result', item.example.win ? 'win' : 'lose']">{{ content.egLabels.result }}{{ item.example.result }}</text>
										<text v-if="item.example.note" class="eg-note">{{ item.example.note }}</text>
									</view>
									<view v-else-if="item.example && item.example.posPick" class="eg-case">
										<view class="eg-hm">
											<text class="eg-hm-label cover">{{ content.egLabels.posPick }}</text>
											<view class="eg-hm-tags">
												<text
													v-for="(label, pi) in positionLabels()"
													:key="pi"
													:class="['eg-hm-tag', item.example.posPick.indexOf(pi) !== -1 ? 'cover' : 'eg-pos-muted']"
												>{{ label }}</text>
											</view>
										</view>
										<view v-for="(pb, bi) in item.example.posBets" :key="'b' + bi" class="eg-case-row">
											<text class="eg-case-label">{{ posLabel(pb.pos) }}</text>
											<view class="eg-tiles">
												<text v-for="(d, di) in pb.digits" :key="di" class="eg-tile eg-bet">{{ d }}</text>
											</view>
										</view>
										<view class="eg-case-row">
											<text class="eg-case-label">{{ content.egLabels.draw }}</text>
											<view class="eg-tiles">
												<text v-for="(t, ti) in item.example.draw" :key="ti" :class="'eg-tile ' + (item.example.drawHl.indexOf(ti) !== -1 ? 'eg-hl' : 'eg-plain')">{{ t }}</text>
											</view>
										</view>
										<view class="eg-hm">
											<text class="eg-hm-label win">{{ content.egLabels.hitResult }}</text>
											<view class="eg-hm-tags">
												<text v-for="(h, hi) in item.example.hits" :key="hi" class="eg-hm-tag win">{{ h }}</text>
											</view>
										</view>
										<text v-if="item.example.note" class="eg-note">{{ item.example.note }}</text>
									</view>
									<view v-else-if="item.example && item.example.perms" class="eg-case">
										<view class="eg-case-row">
											<text class="eg-case-label">{{ content.egLabels.pick }}</text>
											<view class="eg-tiles">
												<text v-for="(t, ti) in item.example.pick" :key="ti" class="eg-tile eg-bet">{{ t }}</text>
											</view>
										</view>
										<view class="eg-hm">
											<text class="eg-hm-label cover">{{ item.example.permsLabel === 'gen' ? content.egLabels.genPerms : content.egLabels.perms }}</text>
											<view class="eg-hm-tags">
												<text v-for="(p, pi) in permChips(item.example.perms, item.example.permsTotal).shown" :key="pi" class="eg-hm-tag cover">{{ p }}</text>
												<text v-if="permChips(item.example.perms, item.example.permsTotal).rest > 0" class="eg-hm-tag eg-pos-muted">… +{{ permChips(item.example.perms, item.example.permsTotal).rest }}</text>
											</view>
										</view>
										<view class="eg-case-row">
											<text class="eg-case-label">{{ content.egLabels.draw }}</text>
											<view class="eg-tiles">
												<text v-for="(t, ti) in item.example.draw" :key="ti" :class="'eg-tile ' + (item.example.win ? 'eg-hl' : 'eg-plain')">{{ t }}</text>
											</view>
										</view>
										<text :class="['eg-case-result', item.example.win ? 'win' : 'lose']">{{ content.egLabels.result }}{{ item.example.result }}</text>
										<text v-if="item.example.note" class="eg-note">{{ item.example.note }}</text>
									</view>
									<view v-else-if="item.example && item.example.hit" class="eg-case">
										<view class="eg-case-row">
											<text class="eg-case-label">{{ content.egLabels.bet }}</text>
											<view class="eg-tiles">
												<text v-for="(t, ti) in item.example.bet" :key="ti" class="eg-tile eg-bet">{{ t }}</text>
											</view>
										</view>
										<view class="eg-case-row">
											<text class="eg-case-label">{{ content.egLabels.draw }}</text>
											<view class="eg-tiles">
												<text v-for="(t, ti) in item.example.draw" :key="ti" :class="drawTileCls(item.example, ti)">{{ t }}</text>
											</view>
										</view>
										<view class="eg-hm">
											<text class="eg-hm-label win">{{ content.egLabels.hit }}</text>
											<view class="eg-hm-tags">
												<text v-for="(p, pi) in item.example.hit" :key="pi" class="eg-hm-tag win">{{ p }}</text>
											</view>
										</view>
										<view class="eg-hm">
											<text class="eg-hm-label lose">{{ content.egLabels.miss }}</text>
											<view class="eg-hm-tags">
												<text v-for="(p, pi) in item.example.miss" :key="pi" class="eg-hm-tag lose">{{ p }}</text>
											</view>
										</view>
										<text v-if="item.example.note" class="eg-note">{{ item.example.note }}</text>
									</view>
									<view v-else-if="item.example && item.example.cases" class="eg-cases">
										<view v-for="(cs, ci) in item.example.cases" :key="ci" class="eg-case">
											<view class="eg-case-head">
												<text class="eg-case-title">{{ cs.title }}</text>
												<text :class="['eg-case-tag', cs.win ? 'win' : 'lose']">{{ cs.win ? content.egLabels.win : content.egLabels.lose }}</text>
											</view>
											<view class="eg-case-row">
												<text class="eg-case-label">{{ content.egLabels.bet }}</text>
												<view class="eg-tiles">
													<text v-for="(t, ti) in cs.bet" :key="ti" :class="betTileCls(cs, ti)">{{ t }}</text>
												</view>
											</view>
											<view class="eg-case-row">
												<text class="eg-case-label">{{ content.egLabels.draw }}</text>
												<view class="eg-tiles">
													<text v-for="(t, ti) in cs.draw" :key="ti" :class="drawTileCls(cs, ti)">{{ t }}</text>
												</view>
											</view>
											<text :class="['eg-case-result', cs.win ? 'win' : 'lose']">{{ cs.result }}</text>
										</view>
									</view>
									<view v-else-if="item.example" class="eg">
										<view v-for="(r, ri) in item.example.rows" :key="ri" class="eg-row-wrap">
											<view class="eg-row">
												<text v-if="r.key || r.label" :class="['eg-label', 'eg-' + (r.color || 'def')]">{{ r.key ? $t('bet.betItem.' + r.key) : r.label }}</text>
												<view class="eg-tiles">
													<text v-for="(t, ti) in r.tiles" :key="ti" :class="tileCls(r, ti, t)">{{ t }}</text>
												</view>
											</view>
											<text v-if="r.note" class="eg-row-note">{{ r.note }}</text>
										</view>
										<text v-if="item.example.note" class="eg-note">{{ item.example.note }}</text>
									</view>
								</view>

								<!-- 技巧 -->
								<view v-else class="sub-content">
									<view class="tips">
										<view v-for="(tp, i) in tipList(item)" :key="i" class="tip-item">
											<view class="tip-num"><text class="tip-num-text">{{ (i + 1 < 10 ? '0' : '') + (i + 1) }}</text></view>
											<view v-if="tp && tp.t" class="tip-body">
												<text class="tip-title">{{ tp.t }}</text>
												<text class="tip-desc">{{ tp.d }}</text>
											</view>
											<text v-else class="tip-text">{{ tp }}</text>
										</view>
									</view>
								</view>
							</view>
						</view>
					</view>
				</view>

				<view class="bottom-spacer"></view>
			</view>
		</scroll-view>

		<view v-if="showBackTop" class="back-top" @tap="backToTop">
			<uni-icons type="top" size="22" color="var(--th-accent)"></uni-icons>
		</view>
	</view>
</template>

<script>
	import { getPlayRulesContent, buildPlayOdds } from '@/mock/play-rules.js'
	import { getLocale, onLocaleChange } from '@/i18n/index.js'
	import { getGamePrizeConfig, subscribeGamePrizeConfig } from '@/store/app-store.js'

	export default {
		data() {
			return {
				activeKey: '',
				activeCat: 'all',
				activeSub: 'how',
				oddsDigit: '',
				query: '',
				scrollTarget: '',
				scrollTop: 0,
				lastScrollTop: 0,
				showBackTop: false,
				gpc: getGamePrizeConfig(),
				currentLocale: getLocale(),
				offLocaleChange: null,
				offGpc: null,
				subtabs: ['how', 'odds', 'example', 'tips'],
				subIcon: { how: 'help', odds: 'wallet', example: 'paperplane', tips: 'star' }
			}
		},
		computed: {
			content() { return getPlayRulesContent(this.currentLocale) },
			activeOdds() {
				return buildPlayOdds(this.gpc, this.activeKey, (k, p) => this.$t(k, p), this.content.oddsLabels)
			},
			filteredItems() {
				const q = this.query.trim().toLowerCase()
				return this.content.items.filter(it => {
					if (this.activeCat !== 'all' && it.cat !== this.activeCat) return false
					if (q && it.title.toLowerCase().indexOf(q) === -1) return false
					return true
				})
			}
		},
		created() {
			this.offLocaleChange = onLocaleChange((locale) => { this.currentLocale = locale })
			this.offGpc = subscribeGamePrizeConfig((cfg) => { this.gpc = cfg })
			// Vue Router 下 onLoad 可能不触发，进页要在这里展开玩法
			this.applyEntryFocus((this.$route && this.$route.query) || {})
		},
		onLoad(options) {
			this.applyEntryFocus(options || {})
		},
		beforeDestroy() { this.removeLocaleListener() },
		beforeUnmount() { this.removeLocaleListener() },
		methods: {
			curDigit(blk) {
				return (this.oddsDigit && blk.digits.indexOf(this.oddsDigit) !== -1) ? this.oddsDigit : blk.digits[0]
			},
			// 位置下标 → DM/UM/C/D/U（与投注页同源）；兼容旧数据直接给字符串
			posLabel(pos) {
				const index = Number(pos)
				if (Number.isFinite(index) && index >= 0 && index <= 4) {
					return this.$t('bet.posLabels.p' + (index + 1))
				}
				return String(pos || '')
			},
			positionLabels() {
				return [1, 2, 3, 4, 5].map(n => this.$t('bet.posLabels.p' + n))
			},
			// 统一的组合展示：最多 8 个 + 「… +N」剩余数
			permChips(list, total) {
				const items = (Array.isArray(list) ? list : []).filter(p => p !== '…')
				const LIMIT = 8
				const totalCount = Math.max(Number(total) || items.length, items.length)
				const shown = items.slice(0, LIMIT)
				return { shown, rest: totalCount - shown.length }
			},
			// 技巧：统一成数组（字符串→单项，空→默认）
			tipList(item) {
				const t = item.tips
				if (Array.isArray(t) && t.length) return t
				if (t) return [t]
				return [this.content.emptyTips]
			},
			// 示例号码块配色：× 占位 / 指定色 / 高亮命中 / 普通
			tileCls(r, ti, t) {
				if (t === '×' || t === 'X') return 'eg-tile eg-x'
				if (r.color) return 'eg-tile eg-' + r.color
				if (r.hl) return 'eg-tile ' + (r.hl.indexOf(ti) !== -1 ? 'eg-hl' : 'eg-plain')
				return 'eg-tile eg-def'
			},
			// 直选示例 开奖号码逐位对照：投注位匹配=绿，不匹配=红，超出投注长度=中性
			drawTileCls(cs, ti) {
				if (cs.drawColors && cs.drawColors[ti]) return 'eg-tile eg-' + cs.drawColors[ti]
				const b = cs.bet[ti]
				if (b == null) return 'eg-tile eg-plain'
				return 'eg-tile ' + (b === cs.draw[ti] ? 'eg-hl' : 'eg-miss')
			},
			betTileCls(cs, ti) {
				if (cs.betColors && cs.betColors[ti]) return 'eg-tile eg-' + cs.betColors[ti]
				const t = cs.bet && cs.bet[ti]
				if (t === '龙') return 'eg-tile eg-red'
				if (t === '虎') return 'eg-tile eg-blue'
				if (t === '和') return 'eg-tile eg-gold'
				return 'eg-tile eg-bet'
			},
			// 扑克牌扇形：横向错开 + 旋转，露出每张左上角牌面
			cardStyle(i, n) {
				const mid = (n - 1) / 2
				const ml = -14 + (i - mid) * 12   // 半张牌宽(-14) + 每张横向错开 15rpx
				const ang = (i - mid) * 8
				return { marginLeft: ml + 'rpx', transform: 'rotate(' + ang + 'deg)', zIndex: String(i) }
			},
			goBack() {
				if (getCurrentPages().length > 1) uni.navigateBack({ delta: 1 })
				else uni.reLaunch({ url: '/home' })
			},
			fmtCount(n) { return (this.content.countTpl || '{n}').replace('{n}', n) },
			applyEntryFocus(options) {
				const rawFocus = options && options.focus ? String(options.focus) : ''
				const focus = rawFocus === 'bsoe' ? 'positionBsoe' : rawFocus
				const items = this.content.items
				const found = focus ? items.find(i => i.key === focus) : items[0]
				if (!found) return
				this.activeKey = found.key
				this.activeSub = 'how'
				if (focus) this.scrollToRule(found.key)
			},
			onSearch(e) {
				const detail = e && e.detail
				const raw = detail && detail.value != null ? detail.value : (e && e.target ? e.target.value : '')
				this.query = String(raw == null ? '' : raw)
			},
			toggle(key) {
				if (this.activeKey === key) { this.activeKey = ''; return }
				this.activeKey = key
				this.activeSub = 'how'
				this.oddsDigit = ''
				this.scrollToRule(key)
			},
			scrollToRule(key) {
				if (!key) return
				this.scrollTarget = ''
				this.$nextTick(() => {
					this.$nextTick(() => {
						const q = uni.createSelectorQuery().in(this)
						q.select('.rules-scroll').boundingClientRect()
						q.select('.sec-header').boundingClientRect()
						q.select('#rule-' + key).boundingClientRect()
						q.exec((res) => {
							const scrollRect = res && res[0]
							const headerRect = res && res[1]
							const ruleRect = res && res[2]
							if (!scrollRect || !ruleRect) {
								this.scrollTarget = 'rule-' + key
								return
							}
							const headerBottom = headerRect ? headerRect.bottom : 0
							const gap = uni.upx2px(12)
							const target = this.lastScrollTop + ruleRect.top - headerBottom - gap
							this.scrollTop = Math.max(0, target)
						})
					})
				})
			},
			onScroll(e) {
				this.lastScrollTop = e.detail.scrollTop || 0
				this.showBackTop = this.lastScrollTop > 320
			},
			backToTop() {
				this.scrollTarget = ''
				this.scrollTop = 0
				this.$nextTick(() => { this.scrollTarget = 'rules-top' })
			},
			removeLocaleListener() {
				if (this.offLocaleChange) { this.offLocaleChange(); this.offLocaleChange = null }
				if (this.offGpc) { this.offGpc(); this.offGpc = null }
			}
		}
	}
</script>

<style>
	page { background: var(--th-bg); }
</style>

<style scoped>
	.rules-page { position: relative; height: 100%; min-height: 0; background: var(--th-bg); color: var(--th-tx-strong); overflow: hidden; }
	.page-bg {
		position: absolute; left: 0; right: 0; top: 0; bottom: 0; z-index: 0;
		background:
			radial-gradient(circle at 18% 6%, rgba(var(--th-accent-rgb), 0.2), transparent 26%),
			radial-gradient(circle at 92% 22%, rgba(var(--th-blue-rgb), 0.16), transparent 22%),
			linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 46%, var(--th-bg) 100%);
		pointer-events: none;
	}

	/* 顶部导航栏：与首页 topbar 同规格（58px + 安全区、#0B0B0D + 金线） */
	.sec-header {
		position: absolute; left: 0; right: 0; top: 0; z-index: 13;
		display: flex; align-items: center; gap: 12px;
		box-sizing: border-box; width: 100%; max-width: 1180px;
		height: calc(58px + env(safe-area-inset-top));
		margin: 0 auto;
		padding: env(safe-area-inset-top) 16px 0;
		border-bottom: 1px solid rgba(212, 175, 115, 0.12);
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(212, 175, 115, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #161514 0%, #0B0B0D 100%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
	}
	.sec-back {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		box-sizing: border-box;
		width: 28px; height: 28px; padding: 4px;
		border: 0; border-radius: 10px;
		background: transparent;
		color: #C8B08A;
	}
	.sec-back:active { background: rgba(255, 255, 255, 0.06); }
	.sec-copy { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
	.sec-title { display: block; color: #E2D4BC; font-size: 17px; font-weight: 700; line-height: 1.15; letter-spacing: 0.2px; }
	.sec-sub { display: block; overflow: hidden; color: #8C8275; font-size: 11px; font-weight: 500; line-height: 1.2; letter-spacing: 0; white-space: nowrap; text-overflow: ellipsis; }
	.guide-badge { display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-sizing: border-box; height: 24px; padding: 0 9px; border-radius: 999rpx; border: 1px solid rgba(212, 175, 115, 0.28); background: #09090B; }
	.guide-badge-text { color: #C8B08A; font-size: 11px; font-weight: 700; line-height: 1; }

	.rules-scroll { position: relative; z-index: 1; height: 100%; background: transparent; }
	.rules-shell {
		box-sizing: border-box; width: 100%; max-width: 1180px; margin: 0 auto;
		padding: calc(58px + env(safe-area-inset-top) + 14px) 16px 0;
	}

	/* 搜索 */
	.search-box {
		display: flex; align-items: center; gap: 12rpx;
		padding: 0 24rpx; height: 76rpx;
		border-radius: 16rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
		margin-bottom: 20rpx;
	}
	.search-input {
		flex: 1; height: 76rpx; margin: 0; padding: 0;
		border: 0; outline: none; background: transparent;
		font-size: 25rpx; color: var(--th-tx-strong);
		-webkit-appearance: none; appearance: none;
	}
	.search-input::placeholder { color: rgba(var(--th-tx-rgb), 0.6); font-size: 25rpx; opacity: 1; }
	.search-ph { color: rgba(var(--th-tx-rgb), 0.6); font-size: 25rpx; }

	/* 分类 tab */
	.cat-bar { width: 100%; white-space: nowrap; margin-bottom: 16rpx; }
	.cat-row { display: inline-flex; gap: 12rpx; padding: 2rpx; }
	.cat-chip {
		display: flex; align-items: center; gap: 8rpx; flex-shrink: 0;
		padding: 10rpx 22rpx; border-radius: 999rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}
	.cat-chip-text { font-size: 24rpx; font-weight: 700; color: #f6d98a; }
	.cat-chip-num {
		min-width: 28rpx; height: 28rpx; line-height: 28rpx; text-align: center;
		padding: 0 6rpx; border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.08);
		font-size: 18rpx; font-weight: 800; color: #f6d98a;
	}

	/* 选中态：分类色实心（背景由模板内联）+ 白字 */
	.cat-chip.active .cat-chip-text { color: #1a1408; font-weight: 800; }
	.cat-chip.active .cat-chip-num { background: rgba(26, 20, 8, 0.16); color: #1a1408; }

	.count-line { display: flex; align-items: center; gap: 8rpx; margin: 4rpx 0 18rpx; }
	.count-text { font-size: 21rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.5); }

	/* 卡片 */
	.rule-list { display: flex; flex-direction: column; gap: 16rpx; }
	.rule-card {
		box-sizing: border-box;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		overflow: hidden;
		transition: border-color 200ms ease;
	}
	.rule-card.is-open { border-color: rgba(212, 175, 55, 0.75); }

	.rule-top { display: flex; align-items: center; gap: 16rpx; padding: 24rpx; }

	/* 左侧 icon 槽 */
	.rule-ico {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 64rpx; height: 64rpx; border-radius: 16rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #111111;
	}
	.rule-ico-img { width: 44rpx; height: 44rpx; }
	.rule-ico-emoji { font-size: 32rpx; }

	/* 迷你扑克牌 icon：横向错开 + 旋转扇开，露出左上角牌面 */
	.rule-cards { position: relative; width: 68rpx; height: 50rpx; }
	.rule-card-mini {
		position: absolute;
		bottom: 10%; left: 55%;
		width: 20rpx; height: 35rpx;
		border-radius: 5rpx;
		background: var(--th-white);
		border: 1rpx solid rgba(0, 0, 0, 0.12);
		box-shadow: 0 2rpx 5rpx rgba(var(--th-shadow-rgb), 0.4);
		transform-origin: bottom center;
	}
	.rule-card-rank {
		position: absolute; top: 2rpx; left: 3rpx;
		font-size: 17rpx; font-weight: 900; color: #1a1a1a; line-height: 1;
	}
	.rule-card-mini.red .rule-card-rank { color: #e23b3b; }

	.rule-mid { flex: 1; display: flex; flex-direction: column; gap: 6rpx; min-width: 0; }
	.rule-name-row { display: flex; align-items: center; gap: 12rpx; }
	.rule-cat-badge {
		flex-shrink: 0; padding: 3rpx 12rpx; border-radius: 8rpx;
		font-size: 18rpx; font-weight: 800;
		color: #f6d98a;
		background: #111111;
		border: 1px solid rgba(212, 175, 55, 0.45);
	}
	.rule-name { color: #ffffff; font-size: 28rpx; font-weight: 900; }
	.rule-tagline { color: rgba(255, 255, 255, 0.78); font-size: 22rpx; font-weight: 700; line-height: 1.3; }

	.rule-body-wrap { max-height: 0; overflow: hidden; opacity: 0; transition: max-height 320ms ease, opacity 220ms ease; }
	.rule-body-wrap.is-open { max-height: 1800rpx; opacity: 1; }
	.rule-body { padding: 0 24rpx 24rpx; }

	/* 中奖条件 */
	.win-box {
		display: flex; align-items: center; gap: 16rpx;
		padding: 18rpx 20rpx; border-radius: 0;
		background: #111111;
		border: 1px solid rgba(212, 175, 55, 0.45);
		margin-bottom: 18rpx;
	}
	.win-box-ico {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 72rpx; height: 72rpx; border-radius: 20rpx;
		background: #0a0a0a;
		color: #f6d98a;
	}
	.win-box-copy { display: flex; flex-direction: column; gap: 8rpx; min-width: 0; }
	.win-box-label { font-size: 20rpx; font-weight: 800; color: #f6d98a; }
	.win-box-text { font-size: 25rpx; font-weight: 800; color: #ffffff; line-height: 1.5; }

	/* 子 tab */
	.sub-bar { display: flex; gap: 10rpx; margin-bottom: 18rpx; flex-wrap: wrap; }
	.sub-chip {
		display: flex; align-items: center; gap: 6rpx;
		padding: 8rpx 18rpx; border-radius: 999rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		background: #0a0a0a;
	}
	.sub-chip-text { font-size: 22rpx; font-weight: 800; color: #f6d98a; }
	.sub-chip.active .sub-chip-text { color: #1a1408; font-weight: 800; }

	.sub-content { display: flex; flex-direction: column; gap: 10rpx; }
	.sub-sec-title { font-size: 22rpx; font-weight: 900; color: #f6d98a; }
	.sub-sec-gap { margin-top: 10rpx; }
	.sub-desc { font-size: 25rpx; font-weight: 600; color: #ffffff; line-height: 1.7; white-space: pre-line; }

	.steps { display: flex; flex-direction: column; gap: 14rpx; margin-top: 4rpx; }
	.step { display: flex; align-items: center; gap: 14rpx; }
	.step-num {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 38rpx; height: 38rpx; border-radius: 50%;
		border: 1px solid rgba(212, 175, 55, 0.45); background: #0a0a0a;
	}
	.step-num-text { font-size: 21rpx; font-weight: 900; color: #f6d98a; }
	.step-text { flex: 1; min-width: 0; font-size: 24rpx; font-weight: 600; color: #ffffff; line-height: 1.5; }

	/* 技巧：序号徽章列表 */
	.tips { display: flex; flex-direction: column; gap: 14rpx; }
	.tip-item {
		display: flex; align-items: center; gap: 16rpx;
		padding: 16rpx 18rpx; border-radius: 12rpx;
		background: rgba(var(--th-ink-rgb), 0.03);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
	}
	.tip-num {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 46rpx; height: 46rpx; border-radius: 10rpx;
		background: linear-gradient(135deg, #f5b13c, #f59023);
	}
	.tip-num-text { font-size: 21rpx; font-weight: 900; color: #1a120a; }
	.tip-text { flex: 1; min-width: 0; font-size: 24rpx; font-weight: 600; color: rgba(var(--th-tx-rgb), 0.82); line-height: 1.55; }
	.tip-body { display: flex; flex-direction: column; gap: 6rpx; flex: 1; min-width: 0; }
	.tip-title { font-size: 24rpx; font-weight: 900; color: rgba(var(--th-tx-bright-rgb), 0.92); line-height: 1.4; }
	.tip-desc { font-size: 22rpx; font-weight: 600; color: rgba(var(--th-tx-rgb), 0.6); line-height: 1.5; }

	/* 示例 */
	.eg { display: flex; flex-direction: column; gap: 12rpx; padding: 18rpx; border-radius: 12rpx; background: rgba(var(--th-ink-rgb), 0.03); border: 1rpx solid rgba(var(--th-ink-rgb), 0.06); }
	.eg-row-wrap { display: flex; flex-direction: column; gap: 8rpx; }
	.eg-row { display: flex; align-items: center; gap: 12rpx; flex-wrap: wrap; }
	.eg-label { flex-shrink: 0; padding: 4rpx 14rpx; border-radius: 8rpx; font-size: 21rpx; font-weight: 800; }
	.eg-tiles { display: flex; gap: 8rpx; }
	.eg-tile { display: flex; align-items: center; justify-content: center; width: 50rpx; height: 50rpx; border-radius: 12rpx; font-size: 28rpx; font-weight: 800; }
	.eg-row-note { padding-left: 134rpx; font-size: 22rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.55); line-height: 1.5; }
	.eg-note { font-size: 23rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.55); margin-top: 4rpx; line-height: 1.5; }
	.eg-tile.eg-def { background: rgba(var(--th-accent-rgb), 0.14); color: var(--th-accent); border: 1rpx solid rgba(var(--th-accent-rgb), 0.4); }
	.eg-label.eg-def { background: rgba(var(--th-accent-rgb), 0.16); color: var(--th-accent); }
	.eg-tile.eg-red { background: rgba(var(--th-danger-rgb), 0.16); color: var(--th-danger); border: 1rpx solid rgba(var(--th-danger-rgb), 0.45); }
	.eg-label.eg-red { background: rgba(var(--th-danger-rgb), 0.18); color: var(--th-danger); }
	.eg-tile.eg-blue { background: rgba(var(--th-blue-2-rgb), 0.16); color: var(--th-blue-2); border: 1rpx solid rgba(var(--th-blue-2-rgb), 0.45); }
	.eg-label.eg-blue { background: rgba(var(--th-blue-2-rgb), 0.18); color: var(--th-blue-2); }
	.eg-tile.eg-gold { background: rgba(var(--th-gold-deep-rgb), 0.12); color: rgba(var(--th-gold-deep-rgb), 0.6); border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.6); }
	.eg-label.eg-gold { background: rgba(var(--th-gold-deep-rgb), 0.12); color: rgba(var(--th-gold-deep-rgb), 0.6); }
	.eg-tile.eg-green { background: rgba(var(--th-accent-rgb), 0.16); color: var(--th-accent); border: 1rpx solid rgba(var(--th-accent-rgb), 0.45); }
	.eg-label.eg-green { background: rgba(var(--th-accent-rgb), 0.18); color: var(--th-accent); }
	.eg-tile.eg-x { background: rgba(var(--th-ink-rgb), 0.04); color: rgba(var(--th-tx-rgb), 0.28); border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); }
	.eg-tile.eg-plain { background: rgba(var(--th-ink-rgb), 0.04); color: rgba(var(--th-tx-rgb), 0.55); border: 1rpx solid rgba(var(--th-ink-rgb), 0.1); }
	.eg-tile.eg-hl { background: rgba(var(--th-accent-rgb), 0.2); color: var(--th-accent); border: 1rpx solid rgba(var(--th-accent-rgb), 0.6); }
	.eg-tile.eg-miss { background: rgba(var(--th-danger-rgb), 0.16); color: var(--th-danger); border: 1rpx solid rgba(var(--th-danger-rgb), 0.5); }
	.eg-tile.eg-bet { background: rgba(var(--th-ink-rgb), 0.06); color: rgba(var(--th-tx-bright-rgb), 0.92); border: 1rpx solid rgba(var(--th-ink-rgb), 0.14); }

	/* 示例 多场景对照 */
	.eg-cases { display: flex; flex-direction: column; gap: 14rpx; }
	.eg-case { display: flex; flex-direction: column; gap: 12rpx; padding: 18rpx; border-radius: 14rpx; background: rgba(var(--th-ink-rgb), 0.03); border: 1rpx solid rgba(var(--th-ink-rgb), 0.07); }
	.eg-case-head { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; }
	.eg-case-title { font-size: 24rpx; font-weight: 900; color: rgba(var(--th-tx-bright-rgb), 0.92); }
	.eg-case-tag { flex-shrink: 0; padding: 4rpx 16rpx; border-radius: 999rpx; font-size: 21rpx; font-weight: 900; }
	.eg-case-tag.win { background: rgba(var(--th-accent-rgb), 0.16); color: var(--th-accent); border: 1rpx solid rgba(var(--th-accent-rgb), 0.45); }
	.eg-case-tag.lose { background: rgba(var(--th-danger-rgb), 0.16); color: var(--th-danger); border: 1rpx solid rgba(var(--th-danger-rgb), 0.45); }
	.eg-case-row { display: flex; align-items: center; gap: 14rpx; flex-wrap: wrap; }
	.eg-case-label { flex-shrink: 0; width: 120rpx; font-size: 22rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.5); }
	.eg-case-result { font-size: 22rpx; font-weight: 700; line-height: 1.5; margin-top: 2rpx; }
	.eg-case-result.win { color: var(--th-accent); }
	.eg-case-result.lose { color: var(--th-danger); }
	.eg-hm { display: flex; align-items: flex-start; gap: 14rpx; flex-wrap: wrap; }
	.eg-hm-label { flex-shrink: 0; min-width: 120rpx; font-size: 22rpx; font-weight: 800; padding-top: 4rpx; }
	.eg-hm-label.win { color: var(--th-accent); }
	.eg-hm-label.lose { color: var(--th-danger); }
	.eg-hm-tags { display: flex; gap: 10rpx; flex-wrap: wrap; flex: 1; min-width: 0; }
	.eg-hm-tag { padding: 5rpx 16rpx; border-radius: 8rpx; font-size: 22rpx; font-weight: 800; }
	.eg-hm-tag.win { background: rgba(var(--th-accent-rgb), 0.14); color: var(--th-accent); border: 1rpx solid rgba(var(--th-accent-rgb), 0.4); }
	.eg-hm-tag.lose { background: rgba(var(--th-danger-rgb), 0.14); color: var(--th-danger); border: 1rpx solid rgba(var(--th-danger-rgb), 0.4); }
	.eg-hm-label.cover { color: var(--th-blue-2); }
	.eg-hm-tag.cover { background: rgba(var(--th-blue-2-rgb), 0.14); color: var(--th-blue-2); border: 1rpx solid rgba(var(--th-blue-2-rgb), 0.4); }
	/* 未选中的定位：置灰 */
	.eg-hm-tag.eg-pos-muted { background: rgba(var(--th-tx-rgb), 0.05); color: rgba(var(--th-tx-rgb), 0.35); border: 1rpx solid rgba(var(--th-tx-rgb), 0.12); }

	/* 赔率表 */
	.odds-block { display: flex; flex-direction: column; gap: 10rpx; margin-top: 12rpx; }
	.odds-block-title { font-size: 22rpx; font-weight: 900; color: #f6d98a; }
	.odds-digits { display: flex; gap: 10rpx; flex-wrap: wrap; }
	.odds-digit-chip {
		padding: 6rpx 18rpx; border-radius: 999rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.04);
	}
	.odds-digit-text { font-size: 21rpx; font-weight: 800; color: rgba(var(--th-tx-rgb), 0.55); }
	.odds-digit-chip.active .odds-digit-text { color: inherit; }

	.odds-table {
		border-radius: 12rpx; overflow: hidden;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}
	.odds-tr { display: flex; align-items: center; }
	.odds-tr.alt { background: rgba(var(--th-ink-rgb), 0.02); }
	.odds-thead { background: rgba(var(--th-ink-rgb), 0.05); }
	.odds-th, .odds-td {
		padding: 12rpx 16rpx; font-size: 23rpx; line-height: 1.3;
	}
	.odds-th { font-weight: 800; color: rgba(var(--th-tx-rgb), 0.7); }
	.odds-td { font-weight: 600; color: rgba(var(--th-tx-rgb), 0.78); }
	/* 三列：玩法类型 / 赔率 / 单注奖金 */
	.col-0 { flex: 1.5; }
	.col-1 { flex: 1; text-align: right; }
	.col-2 { flex: 1; text-align: right; }
	.odds-td.col-1 { color: #f6d98a; font-weight: 800; }
	.odds-td.col-2 { color: var(--th-gold-deep); font-weight: 800; }
	.odds-empty { color: rgba(var(--th-tx-rgb), 0.4); }

	/* 全部命中最高可中 */
	.odds-max {
		display: flex; align-items: center; justify-content: space-between;
		margin-top: 12rpx; padding: 16rpx 20rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.35);
		background: rgba(var(--th-gold-deep-rgb), 0.1);
	}
	.odds-max-label { font-size: 23rpx; font-weight: 800; color: rgba(var(--th-tx-rgb), 0.85); }
	.odds-max-num { font-size: 28rpx; font-weight: 900; color: var(--th-gold-deep); }

	.bottom-spacer { height: calc(90rpx + env(safe-area-inset-bottom)); }

	/* 回顶 */
	.back-top {
		position: fixed; right: 32rpx; bottom: calc(48rpx + env(safe-area-inset-bottom)); z-index: 20;
		display: flex; align-items: center; justify-content: center;
		width: 84rpx; height: 84rpx; border-radius: 50%;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.4);
		background: rgba(var(--th-dk-08140e-rgb), 0.92);
		box-shadow: 0 8rpx 24rpx rgba(var(--th-shadow-rgb), 0.5);
	}
</style>
