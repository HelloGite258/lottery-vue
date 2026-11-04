<template>
	<view :class="['play-rules-panel', 'play-rules-panel--' + mode, { 'play-rules-panel--pc': uiVariant === 'pc' }]">
		<!-- 移动端页头 -->
		<view v-if="mode === 'page'" class="page-header">
			<view class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</view>
			<view class="header-copy">
				<text class="header-title">{{ content.title }}</text>
				<text class="header-sub">{{ content.desc }}</text>
			</view>
			<view class="guide-badge">
				<text class="guide-badge-text">{{ fmtCount(content.items.length) }}</text>
			</view>
		</view>

		<!-- PC 弹窗头 -->
		<view v-else class="modal-panel-header">
			<view class="header-copy">
				<text v-if="uiVariant === 'pc'" class="header-kicker">{{ content.desc }}</text>
				<text class="header-title">{{ content.title }}</text>
				<text v-if="uiVariant !== 'pc'" class="header-sub">{{ content.desc }}</text>
			</view>
			<view class="guide-badge">
				<text class="guide-badge-text">{{ fmtCount(content.items.length) }}</text>
			</view>
			<view v-if="uiVariant !== 'pc'" class="modal-close-btn" @tap="$emit('close')">
				<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.55)"></uni-icons>
			</view>
		</view>

		<scroll-view scroll-y :show-scrollbar="showScrollbar" :scroll-top="scrollTop" :scroll-into-view="scrollTarget" :scroll-with-animation="true" class="play-rules-panel-scroll" @scroll="onScroll">
			<view id="rules-top" style="height: 1rpx;"></view>
			<view class="rules-shell">

				<!-- 搜索 -->
				<view class="search-box">
					<uni-icons type="search" size="16" color="rgba(var(--th-tx-rgb), 0.4)"></uni-icons>
					<input class="search-input" :value="query" :placeholder="content.searchPlaceholder" placeholder-class="search-ph" @input="onSearch" />
				</view>

				<!-- 分类 tab -->
				<scroll-view scroll-x :show-scrollbar="showScrollbar" class="cat-bar">
					<view class="cat-row">
						<view
							v-for="c in content.cats"
							:key="c.key"
							:class="['cat-chip', { active: activeCat === c.key }]"
							:style="activeCat === c.key ? { borderColor: c.color || 'var(--th-accent)', background: c.color || 'var(--th-accent)' } : {}"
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
							<!-- 左侧 icon 槽已按需求隐藏（保留结构备用）
							 左侧 icon 槽（预留，后续替换为自定义 icon 图） 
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
										:style="activeSub === st ? { borderColor: item.catColor, background: item.catColor } : {}"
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
													:style="curDigit(blk) === d ? { borderColor: item.catColor, color: item.catColor } : {}"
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
		name: 'PlayRulesPanel',
		props: {
			mode: { type: String, default: 'page' },
			focus: { type: String, default: '' },
			uiVariant: { type: String, default: '' }
		},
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
			},
			showScrollbar() {
				return this.mode === 'modal' && this.uiVariant !== 'pc'
			}
		},
		watch: {
			focus: {
				immediate: true,
				handler(val) { this.applyFocus(val) }
			}
		},
		created() {
			this.offLocaleChange = onLocaleChange((locale) => { this.currentLocale = locale })
			this.offGpc = subscribeGamePrizeConfig((cfg) => { this.gpc = cfg })
		},
		beforeDestroy() { this.removeLocaleListener() },
		beforeUnmount() { this.removeLocaleListener() },
		methods: {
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
			applyFocus(rawFocus) {
				const ALIASES = {
					bsoe: 'positionBsoe',
					direct5: 'directa',
					direct4: 'directa',
					direct3: 'directa',
					front2: 'directa',
					back2: 'directa',
					first1: 'directa',
					last1: 'directa',
					triplet: 'baozi',
					patternCombo: 'baozi',
					pair: 'duizi',
					straight: 'shunzi',
					position_bsoe: 'positionBsoe',
					sum_bsoe: 'sumBsoe'
				}
				const focus = ALIASES[rawFocus] || (rawFocus || '')
				const items = this.content.items
				const found = focus ? items.find(i => i.key === focus) : items[0]
				if (found) {
					this.activeKey = found.key
					if (focus) this.activeCat = found.cat || 'all'
					this.activeSub = 'how'
					this.oddsDigit = ''
					if (focus) this.$nextTick(() => this.scrollToRule(found.key))
				}
			},
			curDigit(blk) {
				return (this.oddsDigit && blk.digits.indexOf(this.oddsDigit) !== -1) ? this.oddsDigit : blk.digits[0]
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
			onSearch(e) { this.query = e.detail.value },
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
						q.select('.play-rules-panel-scroll').boundingClientRect()
						if (this.mode === 'page') q.select('.page-header').boundingClientRect()
						q.select('#rule-' + key).boundingClientRect()
						q.exec((res) => {
							const scrollRect = res && res[0]
							const headerRect = this.mode === 'page' ? res && res[1] : null
							const ruleRect = this.mode === 'page' ? res && res[2] : res && res[1]
							if (!scrollRect || !ruleRect) {
								this.scrollTarget = 'rule-' + key
								return
							}
							const anchorBottom = this.mode === 'page'
								? (headerRect ? headerRect.bottom : 0)
								: scrollRect.top
							const gap = this.mode === 'modal' ? 12 : uni.upx2px(12)
							const target = this.lastScrollTop + ruleRect.top - anchorBottom - gap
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

<style scoped>
	.play-rules-panel { position: relative; color: var(--th-tx-strong); overflow: hidden; }
	.play-rules-panel--page { min-height: 100vh; min-height: var(--real-vh, 100lvh); background: var(--th-bg); }
	.play-rules-panel--modal {
		display: flex; flex-direction: column; flex: 1; min-height: 0;
		background: var(--th-card);
	}

	/* 顶部导航栏 */
	.page-header {
		position: fixed; left: 0; right: 0; top: 0; z-index: 13;
		display: flex; align-items: center; gap: 18rpx;
		box-sizing: border-box; width: 100%; max-width: 760rpx;
		height: calc(110rpx + env(safe-area-inset-top));
		margin: 0 auto;
		padding: calc(20rpx + env(safe-area-inset-top)) 28rpx 16rpx;
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.96), rgba(var(--th-bg-rgb), 0));
	}
	.back-btn {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 72rpx; height: 72rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12); border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}
	.header-copy { display: flex; flex: 1; flex-direction: column; gap: 4rpx; min-width: 0; }
	.header-title { color: var(--th-tx-strong); font-size: 32rpx; font-weight: 900; line-height: 1.1; }
	.header-sub { color: rgba(var(--th-tx-rgb), 0.4); font-size: 17rpx; font-weight: 700; letter-spacing: 1rpx; }
	.guide-badge { flex-shrink: 0; padding: 8rpx 18rpx; border-radius: 999rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.4); background: rgba(var(--th-accent-rgb), 0.1); }
	.guide-badge-text { color: var(--th-accent); font-size: 21rpx; font-weight: 800; }

	.modal-panel-header {
		display: flex; align-items: center; gap: 14px; flex-shrink: 0;
		padding: 16px 20px;
		border-bottom: 1px solid rgba(var(--th-ink-rgb), 0.08);
		background: rgba(var(--th-dk-07131f-rgb), 0.98);
	}
	.modal-close-btn {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 36px; height: 36px; margin-left: 8px;
		border: 1px solid rgba(var(--th-ink-rgb), 0.12); border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.06);
		cursor: pointer;
	}
	.play-rules-panel--modal .header-title { font-size: 18px; }
	.play-rules-panel--modal .header-sub { font-size: 12px; }
	.play-rules-panel--modal .guide-badge { padding: 4px 12px; }
	.play-rules-panel--modal .guide-badge-text { font-size: 12px; }

	.play-rules-panel-scroll { position: relative; z-index: 1; height: 100vh; height: var(--real-vh, 100lvh); }
	.play-rules-panel--modal .play-rules-panel-scroll {
		flex: 1;
		min-height: 0;
		height: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(var(--th-accent-rgb), 0.45) rgba(var(--th-ink-rgb), 0.06);
	}
	.play-rules-panel--modal .play-rules-panel-scroll::-webkit-scrollbar {
		width: 6px;
	}
	.play-rules-panel--modal .play-rules-panel-scroll::-webkit-scrollbar-thumb {
		background: rgba(var(--th-accent-rgb), 0.45);
		border-radius: 4px;
	}
	.play-rules-panel--modal .play-rules-panel-scroll::-webkit-scrollbar-track {
		background: rgba(var(--th-ink-rgb), 0.06);
		border-radius: 4px;
	}
	.play-rules-panel--modal .play-rules-panel-scroll ::v-deep .uni-scroll-view {
		scrollbar-width: thin;
		scrollbar-color: rgba(var(--th-accent-rgb), 0.45) rgba(var(--th-ink-rgb), 0.06);
	}
	.play-rules-panel--modal .play-rules-panel-scroll ::v-deep .uni-scroll-view::-webkit-scrollbar {
		width: 6px;
	}
	.play-rules-panel--modal .play-rules-panel-scroll ::v-deep .uni-scroll-view::-webkit-scrollbar-thumb {
		background: rgba(var(--th-accent-rgb), 0.45);
		border-radius: 4px;
	}
	.play-rules-panel--modal .play-rules-panel-scroll ::v-deep .uni-scroll-view::-webkit-scrollbar-track {
		background: rgba(var(--th-ink-rgb), 0.06);
		border-radius: 4px;
	}
	.play-rules-panel--modal .cat-bar ::v-deep .uni-scroll-view {
		scrollbar-width: thin;
		scrollbar-color: rgba(var(--th-accent-rgb), 0.35) transparent;
	}
	.play-rules-panel--modal .cat-bar ::v-deep .uni-scroll-view::-webkit-scrollbar {
		height: 4px;
	}
	.play-rules-panel--modal .cat-bar ::v-deep .uni-scroll-view::-webkit-scrollbar-thumb {
		background: rgba(var(--th-accent-rgb), 0.35);
		border-radius: 4px;
	}
	.play-rules-panel--modal .cat-bar ::v-deep .uni-scroll-view::-webkit-scrollbar-track {
		background: transparent;
	}
	.rules-shell {
		box-sizing: border-box; width: 100%; max-width: 760rpx; margin: 0 auto;
		padding: calc(132rpx + env(safe-area-inset-top)) 28rpx 0;
	}
	.play-rules-panel--modal .rules-shell {
		max-width: none;
		padding: 16px 12px 0 20px;
		box-sizing: border-box;
	}

	/* 搜索 */
	.search-box {
		display: flex; align-items: center; gap: 12rpx;
		padding: 0 24rpx; height: 76rpx;
		border-radius: 16rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		background: rgba(var(--th-ink-rgb), 0.04);
		margin-bottom: 20rpx;
	}
	.search-input { flex: 1; height: 76rpx; font-size: 25rpx; color: var(--th-tx-strong); }
	.search-ph { color: rgba(var(--th-tx-rgb), 0.35); font-size: 25rpx; }

	/* 分类 tab */
	.cat-bar { width: 100%; white-space: nowrap; margin-bottom: 16rpx; }
	.cat-row { display: inline-flex; gap: 12rpx; padding: 2rpx; }
	.cat-chip {
		display: flex; align-items: center; gap: 8rpx; flex-shrink: 0;
		padding: 10rpx 22rpx; border-radius: 999rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.03);
	}
	.cat-chip-text { font-size: 24rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.8); }
	.cat-chip-num {
		min-width: 28rpx; height: 28rpx; line-height: 28rpx; text-align: center;
		padding: 0 6rpx; border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.08);
		font-size: 18rpx; font-weight: 800; color: rgba(var(--th-tx-rgb), 0.7);
	}

	/* 选中态：分类色实心（背景由模板内联）+ 白字，计数徽章转半透明白底 */
	.cat-chip.active .cat-chip-text { color: #ffffff; font-weight: 800; }
	.cat-chip.active .cat-chip-num {
		background: rgba(255, 255, 255, 0.24);
		color: #ffffff;
	}

	.count-line { display: flex; align-items: center; gap: 8rpx; margin: 4rpx 0 18rpx; }
	.count-text { font-size: 21rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.5); }

	/* 卡片 */
	.rule-list { display: flex; flex-direction: column; gap: 16rpx; }
	.rule-card {
		box-sizing: border-box;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		border-radius: 18rpx;
		background: linear-gradient(145deg, rgba(var(--th-dk-0c1927-rgb), 0.92), rgba(var(--th-dk-050f18-rgb), 0.94));
		overflow: hidden;
		transition: border-color 200ms ease;
	}
	.rule-card.is-open { border-color: var(--cc); }

	.rule-top { display: flex; align-items: center; gap: 16rpx; padding: 24rpx; }

	/* 左侧 icon 槽 */
	.rule-ico {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 64rpx; height: 64rpx; border-radius: 16rpx;
		border: 1rpx solid var(--cc);
		background: rgba(var(--th-ink-rgb), 0.05);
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
		color: var(--cc);
		background: color-mix(in srgb, var(--cc) 16%, transparent);
	}
	.rule-cat-badge { background: rgba(var(--th-ink-rgb), 0.06); }
	.rule-name { color: rgba(var(--th-tx-bright-rgb), 0.95); font-size: 28rpx; font-weight: 900; }
	.rule-tagline { color: rgba(var(--th-tx-rgb), 0.5); font-size: 22rpx; font-weight: 600; line-height: 1.3; }

	.rule-body-wrap { max-height: 0; overflow: hidden; opacity: 0; transition: max-height 320ms ease, opacity 220ms ease; }
	.rule-body-wrap.is-open { max-height: 1800rpx; opacity: 1; }
	.rule-body { padding: 0 24rpx 24rpx; }

	/* 中奖条件 */
	.win-box {
		display: flex; align-items: center; gap: 16rpx;
		padding: 18rpx 20rpx; border-radius: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.03);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
		border-left: 6rpx solid var(--cc);
		margin-bottom: 18rpx;
	}
	.win-box-ico {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 72rpx; height: 72rpx; border-radius: 20rpx;
		background: rgba(var(--th-ink-rgb), 0.05);
		color: var(--cc);
	}
	.win-box-copy { display: flex; flex-direction: column; gap: 8rpx; min-width: 0; }
	.win-box-label { font-size: 20rpx; font-weight: 800; color: var(--cc); }
	.win-box-text { font-size: 25rpx; font-weight: 800; color: rgba(var(--th-tx-bright-rgb), 0.92); line-height: 1.5; }

	/* 子 tab */
	.sub-bar { display: flex; gap: 10rpx; margin-bottom: 18rpx; flex-wrap: wrap; }
	.sub-chip {
		display: flex; align-items: center; gap: 6rpx;
		padding: 8rpx 18rpx; border-radius: 999rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		background: rgba(var(--th-ink-rgb), 0.04);
	}
	.sub-chip-text { font-size: 22rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.55); }
	/* 选中态：分类色实心 + 白字（背景色由模板按 catColor 内联） */
	.sub-chip.active .sub-chip-text { color: #ffffff; font-weight: 800; }

	.sub-content { display: flex; flex-direction: column; gap: 10rpx; }
	.sub-sec-title { font-size: 22rpx; font-weight: 900; color: var(--cc); }
	.sub-sec-gap { margin-top: 10rpx; }
	.sub-desc { font-size: 25rpx; font-weight: 500; color: rgba(var(--th-tx-rgb), 0.72); line-height: 1.7; white-space: pre-line; }

	.steps { display: flex; flex-direction: column; gap: 14rpx; margin-top: 4rpx; }
	.step { display: flex; align-items: center; gap: 14rpx; }
	.step-num {
		display: flex; align-items: center; justify-content: center; flex-shrink: 0;
		width: 38rpx; height: 38rpx; border-radius: 50%;
		border: 1rpx solid var(--cc); background: rgba(var(--th-ink-rgb), 0.05);
	}
	.step-num-text { font-size: 21rpx; font-weight: 900; color: var(--cc); }
	.step-text { flex: 1; min-width: 0; font-size: 24rpx; font-weight: 600; color: rgba(var(--th-tx-rgb), 0.78); line-height: 1.5; }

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
	.odds-block-title { font-size: 22rpx; font-weight: 900; color: var(--cc); }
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
	.odds-td.col-1 { color: #4e94ff; font-weight: 800; }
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
	.play-rules-panel--modal .bottom-spacer { height: 24px; }

	/* 回顶 */
	.back-top {
		position: fixed; right: 32rpx; bottom: calc(48rpx + env(safe-area-inset-bottom)); z-index: 20;
		display: flex; align-items: center; justify-content: center;
		width: 84rpx; height: 84rpx; border-radius: 50%;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.4);
		background: rgba(var(--th-dk-08140e-rgb), 0.92);
		box-shadow: 0 8rpx 24rpx rgba(var(--th-shadow-rgb), 0.5);
	}
	.play-rules-panel--modal .back-top {
		position: absolute; right: 16px; bottom: 16px;
		width: 42px; height: 42px;
	}

	/* PC 弹窗：px 排版，避免 rpx 在宽屏上像手机页 */
	.play-rules-panel--modal .search-box {
		height: 44px;
		padding: 0 14px;
		border-radius: 10px;
		margin-bottom: 14px;
		gap: 8px;
		align-items: center;
	}
	.play-rules-panel--modal .search-input {
		flex: 1;
		height: 44px;
		line-height: 44px;
		font-size: 14px;
		padding: 0;
		margin: 0;
		border: none;
		background: transparent;
		box-sizing: border-box;
	}
	.play-rules-panel--modal .search-ph {
		line-height: 44px;
		font-size: 14px;
	}
	.play-rules-panel--modal .search-input ::v-deep .uni-input-input {
		height: 44px;
		line-height: 44px;
		padding: 0;
	}
	.play-rules-panel--modal .cat-chip {
		padding: 6px 14px;
	}
	.play-rules-panel--modal .cat-chip-text {
		font-size: 13px;
	}
	.play-rules-panel--modal .cat-chip-num {
		min-width: 18px;
		height: 18px;
		line-height: 18px;
		font-size: 11px;
	}
	.play-rules-panel--modal .rule-top {
		padding: 14px 16px;
	}
	.play-rules-panel--modal .rule-ico {
		width: 40px;
		height: 40px;
		border-radius: 10px;
	}
	.play-rules-panel--modal .rule-name {
		font-size: 15px;
	}
	.play-rules-panel--modal .rule-tagline {
		font-size: 12px;
	}
	.play-rules-panel--modal .rule-cat-badge {
		font-size: 11px;
		padding: 2px 8px;
	}
	.play-rules-panel--modal .rule-body {
		padding: 0 16px 16px;
	}
	.play-rules-panel--modal .win-box {
		padding: 12px 14px;
		margin-bottom: 12px;
	}
	.play-rules-panel--modal .win-box-label {
		font-size: 11px;
	}
	.play-rules-panel--modal .win-box-text {
		font-size: 14px;
	}
	.play-rules-panel--modal .sub-chip {
		padding: 5px 12px;
	}
	.play-rules-panel--modal .sub-chip-text {
		font-size: 12px;
	}
	.play-rules-panel--modal .sub-desc {
		font-size: 13px;
		line-height: 1.6;
	}
	.play-rules-panel--modal .sub-sec-title {
		font-size: 12px;
	}
	.play-rules-panel--modal .odds-th,
	.play-rules-panel--modal .odds-td {
		padding: 8px 12px;
		font-size: 12px;
	}
	.play-rules-panel--modal .eg-tile {
		width: 32px;
		height: 32px;
		font-size: 14px;
		border-radius: 8px;
	}

	/* PC 高端弹窗：仅 uiVariant=pc 时生效，不影响移动端 */
	.play-rules-panel--pc.play-rules-panel--modal {
		background: transparent;
	}

	.play-rules-panel--pc .modal-panel-header {
		padding: 20px 56px 18px 24px;
		border-bottom: 1px solid rgba(var(--th-ink-rgb), 0.07);
		background: transparent;
	}

	.play-rules-panel--pc .header-kicker {
		display: block;
		margin-bottom: 4px;
		color: rgba(var(--th-accent-rgb), 0.82);
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.play-rules-panel--pc .header-title {
		font-size: 22px;
		font-weight: 950;
		line-height: 1.25;
		color: rgba(var(--th-tx-bright-rgb), 0.96);
	}

	.play-rules-panel--pc .header-sub {
		margin-top: 4px;
		font-size: 13px;
		font-weight: 600;
		color: rgba(var(--th-tx-rgb), 0.48);
		letter-spacing: 0;
	}

	.play-rules-panel--pc .guide-badge {
		padding: 6px 14px;
		border-color: rgba(var(--th-accent-rgb), 0.35);
		background: rgba(var(--th-accent-rgb), 0.1);
	}

	.play-rules-panel--pc .guide-badge-text {
		font-size: 12px;
		font-weight: 900;
	}

	.play-rules-panel--pc .rules-shell {
		padding: 18px 24px 0;
	}

	.play-rules-panel--pc .search-box {
		height: 46px;
		padding: 0 16px;
		border-radius: 12px;
		border-color: rgba(var(--th-steel-3-rgb), 0.2);
		background: rgba(var(--th-ink-rgb), 0.04);
		box-shadow: inset 0 1px 0 rgba(var(--th-ink-rgb), 0.04);
	}

	.play-rules-panel--pc .search-input {
		font-size: 14px;
	}

	.play-rules-panel--pc .cat-bar {
		margin-bottom: 18px;
	}

	.play-rules-panel--pc .cat-row {
		gap: 8px;
	}

	.play-rules-panel--pc .cat-chip {
		padding: 7px 16px;
		border-color: rgba(var(--th-steel-3-rgb), 0.16);
		background: rgba(var(--th-ink-rgb), 0.03);
		transition: border-color 160ms ease, background 160ms ease;
	}

	.play-rules-panel--pc .cat-chip.active {
		box-shadow: 0 0 0 1px rgba(var(--th-accent-rgb), 0.12);
	}

	.play-rules-panel--pc .cat-chip-text {
		font-size: 13px;
		font-weight: 800;
	}

	.play-rules-panel--pc .cat-chip-num {
		min-width: 20px;
		height: 20px;
		line-height: 20px;
		font-size: 11px;
		font-weight: 900;
	}

	.play-rules-panel--pc .rule-list {
		gap: 12px;
	}

	.play-rules-panel--pc .rule-card {
		border-color: rgba(var(--th-steel-3-rgb), 0.14);
		border-radius: 14px;
		background:
			linear-gradient(145deg, rgba(var(--th-ink-rgb), 0.03), rgba(var(--th-ink-rgb), 0.01)),
			rgba(var(--th-dk-08121c-rgb), 0.72);
		box-shadow: 0 8px 24px rgba(var(--th-shadow-rgb), 0.12);
	}

	.play-rules-panel--pc .rule-card.is-open {
		border-color: color-mix(in srgb, var(--cc) 55%, rgba(var(--th-steel-3-rgb), 0.2));
		box-shadow:
			0 12px 32px rgba(var(--th-shadow-rgb), 0.18),
			0 0 0 1px color-mix(in srgb, var(--cc) 18%, transparent);
	}

	.play-rules-panel--pc .rule-top {
		padding: 16px 18px;
	}

	.play-rules-panel--pc .rule-ico {
		width: 44px;
		height: 44px;
		border-radius: 12px;
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.play-rules-panel--pc .rule-name {
		font-size: 16px;
		font-weight: 950;
	}

	.play-rules-panel--pc .rule-tagline {
		font-size: 12px;
		line-height: 1.45;
	}

	.play-rules-panel--pc .rule-cat-badge {
		font-size: 11px;
		font-weight: 900;
		padding: 4px 10px;
		border-radius: 999px;
	}

	.play-rules-panel--pc .rule-body {
		padding: 0 18px 18px;
	}

	.play-rules-panel--pc .win-box {
		padding: 14px 16px;
		border-radius: 12px;
		border-color: rgba(var(--th-ink-rgb), 0.08);
		background: rgba(var(--th-ink-rgb), 0.03);
	}

	.play-rules-panel--pc .win-box-label {
		font-size: 11px;
		font-weight: 900;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.play-rules-panel--pc .win-box-text {
		font-size: 14px;
		line-height: 1.6;
	}

	.play-rules-panel--pc .sub-bar {
		gap: 8px;
		margin-bottom: 16px;
	}

	.play-rules-panel--pc .sub-chip {
		padding: 7px 14px;
		border-color: rgba(var(--th-steel-3-rgb), 0.16);
		background: rgba(var(--th-ink-rgb), 0.03);
	}

	.play-rules-panel--pc .sub-chip.active {
		background: rgba(var(--th-ink-rgb), 0.06);
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--cc) 20%, transparent);
	}

	.play-rules-panel--pc .sub-chip-text {
		font-size: 12px;
		font-weight: 800;
	}

	.play-rules-panel--pc .sub-desc,
	.play-rules-panel--pc .sub-sec-title {
		font-size: 13px;
		line-height: 1.7;
	}

	.play-rules-panel--pc .sub-sec-title {
		font-weight: 900;
		color: rgba(var(--th-tx-bright-rgb), 0.88);
	}

	.play-rules-panel--pc .odds-table {
		border-color: rgba(var(--th-ink-rgb), 0.08);
		border-radius: 12px;
		overflow: hidden;
	}

	.play-rules-panel--pc .odds-thead {
		background: rgba(var(--th-accent-rgb), 0.1);
	}

	.play-rules-panel--pc .odds-th {
		color: var(--th-accent);
		font-size: 11px;
		font-weight: 900;
	}

	.play-rules-panel--pc .odds-td {
		font-size: 12px;
	}

	.play-rules-panel--pc .odds-td.col-1 {
		color: #4e94ff;
	}

	.play-rules-panel--pc .odds-td.col-2 {
		color: #ffcf4a;
	}

	.play-rules-panel--pc .odds-max {
		border-color: rgba(255, 207, 74, 0.35);
		background: rgba(255, 207, 74, 0.08);
		border-radius: 12px;
	}

	.play-rules-panel--pc .back-top {
		right: 20px;
		bottom: 20px;
		width: 44px;
		height: 44px;
		border-radius: 12px;
		border-color: rgba(var(--th-steel-3-rgb), 0.2);
		background: rgba(var(--th-dk-08141c-rgb), 0.92);
		box-shadow: 0 10px 28px rgba(var(--th-shadow-rgb), 0.35);
	}

	.play-rules-panel--pc .bottom-spacer {
		height: 28px;
	}

	.play-rules-panel--pc .play-rules-panel-scroll,
	.play-rules-panel--pc .play-rules-panel-scroll ::v-deep .uni-scroll-view,
	.play-rules-panel--pc .cat-bar ::v-deep .uni-scroll-view {
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	.play-rules-panel--pc .play-rules-panel-scroll::-webkit-scrollbar,
	.play-rules-panel--pc .play-rules-panel-scroll ::v-deep .uni-scroll-view::-webkit-scrollbar,
	.play-rules-panel--pc .cat-bar ::v-deep .uni-scroll-view::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}
</style>
