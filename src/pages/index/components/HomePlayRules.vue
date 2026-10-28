<template>
	<view class="panel how-card home-rules-card">
		<view class="section-heading home-rules-heading">
			<view class="home-rules-title">
				<text class="side-title">{{ content.title }}</text>
				<text class="home-rules-sub">{{ content.desc }}</text>
			</view>
			<text class="home-rules-count">{{ fmtCount(playRuleItems.length) }}</text>
		</view>

		<view class="home-rules-selector">
			<swiper
				class="home-rules-swiper"
				:current="activeRuleIndex"
				:duration="460"
				@change="handleRuleSwiperChange"
			>
				<swiper-item v-for="(item, index) in playRuleItems" :key="item.key" class="home-rule-slide">
					<view
						:class="['rule-selector-card', { active: index === activeRuleIndex }]"
						@tap="selectRuleIndex(index)"
					>
						<view class="selector-card-head">
							<text class="selector-card-title">{{ getSelectorTitle(item) }}</text>
							<text class="selector-card-badge">{{ item.catLabel }}</text>
						</view>
					</view>
				</swiper-item>
			</swiper>
			<view class="home-rules-dots">
				<view
					v-for="(item, index) in playRuleItems"
					:key="`dot-${item.key}`"
					:class="['home-rule-dot', { active: index === activeRuleIndex }]"
					@tap="selectRuleIndex(index)"
				></view>
			</view>
		</view>

		<view class="home-rules-content">
			<view
				v-if="activeItem"
				:key="activeItem.key"
				class="rule-card is-open"
				:style="{ '--cc': ruleColor }"
			>
				<view class="rule-body">
					<view class="win-box">
						<text class="win-box-label">{{ content.winLabel }}</text>
						<text class="win-box-text">{{ activeItem.win }}</text>
					</view>

					<view class="sub-bar">
						<view
							v-for="st in subtabs"
							:key="st"
							:class="['sub-chip', { active: activeSub === st }]"
							:style="activeSub === st ? { borderColor: ruleColor, background: ruleColor } : {}"
							@tap="activeSub = st"
						>
							<uni-icons :type="subIcon[st]" size="13" :color="activeSub === st ? '#ffffff' : 'rgba(var(--th-tx-rgb), 0.6)'"></uni-icons>
							<text class="sub-chip-text">{{ content.subtabLabels[st] }}</text>
						</view>
					</view>

					<view v-if="activeSub === 'how'" class="sub-content">
						<text class="sub-sec-title">{{ content.sectionLabels.what }}</text>
						<text class="sub-desc">{{ activeItem.what }}</text>
						<template v-if="activeItem.steps && activeItem.steps.length">
							<text class="sub-sec-title sub-sec-gap">{{ content.sectionLabels.how }}</text>
							<view class="steps">
								<view v-for="(s, i) in activeItem.steps" :key="i" class="step">
									<view class="step-num"><text class="step-num-text">{{ i + 1 }}</text></view>
									<text class="step-text">{{ s }}</text>
								</view>
							</view>
						</template>
					</view>

					<view v-else-if="activeSub === 'odds'" class="sub-content">
						<text class="sub-desc">{{ activeItem.odds }}</text>
						<template v-if="activeOdds && activeOdds.blocks && activeOdds.blocks.length">
							<view v-for="(blk, bi) in activeOdds.blocks" :key="bi" class="odds-block">
								<text v-if="blk.title" class="odds-block-title">{{ blk.title }}</text>
								<view v-if="blk.type === 'digit'" class="odds-digits">
									<view
										v-for="d in blk.digits"
										:key="d"
										:class="['odds-digit-chip', { active: curDigit(blk) === d }]"
										:style="curDigit(blk) === d ? { borderColor: ruleColor, color: ruleColor } : {}"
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
								<text class="odds-max-label">{{ content.oddsLabels.maxLabel }}</text>
								<text class="odds-max-num">{{ activeOdds.maxPrize }}</text>
							</view>
						</template>
						<text v-else class="sub-desc odds-empty">{{ content.oddsEmpty }}</text>
					</view>

					<view v-else-if="activeSub === 'example'" class="sub-content">
						<view v-if="activeItem.example && activeItem.example.ndCases" class="eg-cases">
							<view v-for="(cs, ci) in activeItem.example.ndCases" :key="ci" class="eg-case">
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
						<view v-else-if="activeItem.example && activeItem.example.dan" class="eg-case">
							<view v-if="activeItem.example.posPick" class="eg-hm">
								<text class="eg-hm-label cover">{{ content.egLabels.posPick }}</text>
								<view class="eg-hm-tags">
									<text
										v-for="(label, pi) in positionLabels"
										:key="pi"
										:class="['eg-hm-tag', activeItem.example.posPick.indexOf(pi) !== -1 ? 'cover' : 'eg-pos-muted']"
									>{{ label }}</text>
								</view>
							</view>
							<view class="eg-case-row">
								<text class="eg-case-label">{{ content.egLabels.dan }}</text>
								<view class="eg-tiles">
									<text v-for="(t, ti) in activeItem.example.dan" :key="ti" class="eg-tile eg-miss">{{ t }}</text>
								</view>
							</view>
							<view class="eg-case-row">
								<text class="eg-case-label">{{ content.egLabels.tuo }}</text>
								<view class="eg-tiles">
									<text v-for="(t, ti) in activeItem.example.tuo" :key="ti" class="eg-tile eg-bet">{{ t }}</text>
								</view>
							</view>
							<view class="eg-hm">
								<text class="eg-hm-label cover">{{ content.egLabels.perms }}</text>
								<view class="eg-hm-tags">
									<text v-for="(p, pi) in permChips(activeItem.example.perms, activeItem.example.permsTotal).shown" :key="pi" class="eg-hm-tag cover">{{ p }}</text>
									<text v-if="permChips(activeItem.example.perms, activeItem.example.permsTotal).rest > 0" class="eg-hm-tag eg-pos-muted">… +{{ permChips(activeItem.example.perms, activeItem.example.permsTotal).rest }}</text>
								</view>
							</view>
							<view class="eg-case-row">
								<text class="eg-case-label">{{ content.egLabels.draw }}</text>
								<view class="eg-tiles">
									<text v-for="(t, ti) in activeItem.example.draw" :key="ti" :class="'eg-tile ' + (activeItem.example.win ? 'eg-hl' : 'eg-plain')">{{ t }}</text>
								</view>
							</view>
							<text :class="['eg-case-result', activeItem.example.win ? 'win' : 'lose']">{{ content.egLabels.result }}{{ activeItem.example.result }}</text>
							<text v-if="activeItem.example.note" class="eg-note">{{ activeItem.example.note }}</text>
						</view>
						<view v-else-if="activeItem.example && activeItem.example.posPick" class="eg-case">
							<view class="eg-hm">
								<text class="eg-hm-label cover">{{ content.egLabels.posPick }}</text>
								<view class="eg-hm-tags">
									<!-- 完整展示 5 个定位（DM/UM/C/D/U，与投注页一致），未选中的置灰 -->
									<text
										v-for="(label, pi) in positionLabels"
										:key="pi"
										:class="['eg-hm-tag', activeItem.example.posPick.indexOf(pi) !== -1 ? 'cover' : 'eg-pos-muted']"
									>{{ label }}</text>
								</view>
							</view>
							<view v-for="(pb, bi) in activeItem.example.posBets" :key="'b' + bi" class="eg-case-row">
								<text class="eg-case-label">{{ posLabel(pb.pos) }}</text>
								<view class="eg-tiles">
									<text v-for="(d, di) in pb.digits" :key="di" class="eg-tile eg-bet">{{ d }}</text>
								</view>
							</view>
							<view class="eg-case-row">
								<text class="eg-case-label">{{ content.egLabels.draw }}</text>
								<view class="eg-tiles">
									<text v-for="(t, ti) in activeItem.example.draw" :key="ti" :class="'eg-tile ' + (activeItem.example.drawHl.indexOf(ti) !== -1 ? 'eg-hl' : 'eg-plain')">{{ t }}</text>
								</view>
							</view>
							<view class="eg-hm">
								<text class="eg-hm-label win">{{ content.egLabels.hitResult }}</text>
								<view class="eg-hm-tags">
									<text v-for="(h, hi) in activeItem.example.hits" :key="hi" class="eg-hm-tag win">{{ h }}</text>
								</view>
							</view>
							<text v-if="activeItem.example.note" class="eg-note">{{ activeItem.example.note }}</text>
						</view>
						<view v-else-if="activeItem.example && activeItem.example.perms" class="eg-case">
							<view class="eg-case-row">
								<text class="eg-case-label">{{ content.egLabels.pick }}</text>
								<view class="eg-tiles">
									<text v-for="(t, ti) in activeItem.example.pick" :key="ti" class="eg-tile eg-bet">{{ t }}</text>
								</view>
							</view>
							<view class="eg-hm">
								<text class="eg-hm-label cover">{{ activeItem.example.permsLabel === 'gen' ? content.egLabels.genPerms : content.egLabels.perms }}</text>
								<view class="eg-hm-tags">
									<text v-for="(p, pi) in permChips(activeItem.example.perms, activeItem.example.permsTotal).shown" :key="pi" class="eg-hm-tag cover">{{ p }}</text>
									<text v-if="permChips(activeItem.example.perms, activeItem.example.permsTotal).rest > 0" class="eg-hm-tag eg-pos-muted">… +{{ permChips(activeItem.example.perms, activeItem.example.permsTotal).rest }}</text>
								</view>
							</view>
							<view class="eg-case-row">
								<text class="eg-case-label">{{ content.egLabels.draw }}</text>
								<view class="eg-tiles">
									<text v-for="(t, ti) in activeItem.example.draw" :key="ti" :class="'eg-tile ' + (activeItem.example.win ? 'eg-hl' : 'eg-plain')">{{ t }}</text>
								</view>
							</view>
							<text :class="['eg-case-result', activeItem.example.win ? 'win' : 'lose']">{{ content.egLabels.result }}{{ activeItem.example.result }}</text>
							<text v-if="activeItem.example.note" class="eg-note">{{ activeItem.example.note }}</text>
						</view>
						<view v-else-if="activeItem.example && activeItem.example.hit" class="eg-case">
							<view class="eg-case-row">
								<text class="eg-case-label">{{ content.egLabels.bet }}</text>
								<view class="eg-tiles">
									<text v-for="(t, ti) in activeItem.example.bet" :key="ti" class="eg-tile eg-bet">{{ t }}</text>
								</view>
							</view>
							<view class="eg-case-row">
								<text class="eg-case-label">{{ content.egLabels.draw }}</text>
								<view class="eg-tiles">
									<text v-for="(t, ti) in activeItem.example.draw" :key="ti" :class="drawTileCls(activeItem.example, ti)">{{ t }}</text>
								</view>
							</view>
							<view class="eg-hm">
								<text class="eg-hm-label win">{{ content.egLabels.hit }}</text>
								<view class="eg-hm-tags">
									<text v-for="(p, pi) in activeItem.example.hit" :key="pi" class="eg-hm-tag win">{{ p }}</text>
								</view>
							</view>
							<view class="eg-hm">
								<text class="eg-hm-label lose">{{ content.egLabels.miss }}</text>
								<view class="eg-hm-tags">
									<text v-for="(p, pi) in activeItem.example.miss" :key="pi" class="eg-hm-tag lose">{{ p }}</text>
								</view>
							</view>
							<text v-if="activeItem.example.note" class="eg-note">{{ activeItem.example.note }}</text>
						</view>
						<view v-else-if="activeItem.example && activeItem.example.cases" class="eg-cases">
							<view v-for="(cs, ci) in activeItem.example.cases" :key="ci" class="eg-case">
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
						<view v-else-if="activeItem.example" class="eg">
							<view v-for="(r, ri) in activeItem.example.rows" :key="ri" class="eg-row-wrap">
								<view class="eg-row">
									<!-- 行标签优先用投注项 key 翻译（与投注页选号区文本一致），无 key 用静态 label -->
									<text v-if="r.key || r.label" :class="['eg-label', 'eg-' + (r.color || 'def')]">{{ r.key ? $t('bet.betItem.' + r.key) : r.label }}</text>
									<view class="eg-tiles">
										<text v-for="(t, ti) in r.tiles" :key="ti" :class="tileCls(r, ti, t)">{{ t }}</text>
									</view>
								</view>
								<text v-if="r.note" class="eg-row-note">{{ r.note }}</text>
							</view>
							<text v-if="activeItem.example.note" class="eg-note">{{ activeItem.example.note }}</text>
						</view>
					</view>

					<view v-else class="sub-content">
						<view class="tips">
							<view v-for="(tp, i) in tipList(activeItem)" :key="i" class="tip-item">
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
</template>

<script>
	import { getPlayRulesContent, buildPlayOdds } from '@/mock/play-rules.js'
	import { getLocale, onLocaleChange } from '@/i18n/index.js'
	import { getGamePrizeConfig, subscribeGamePrizeConfig } from '@/store/app-store.js'

	export default {
		name: 'HomePlayRules',
		data() {
			return {
				activeKey: '',
				activeRuleIndex: 0,
				activeSub: 'how',
				oddsDigit: '',
				currentLocale: getLocale(),
				gpc: getGamePrizeConfig(),
				offLocaleChange: null,
				offGpc: null,
				subtabs: ['how', 'odds', 'example', 'tips'],
				subIcon: { how: 'help', odds: 'wallet', example: 'paperplane', tips: 'star' }
			}
		},
		computed: {
			ruleColor() {
				// 走主题 Token：浅色主题深绿、深色主题亮绿
				return 'var(--th-accent)'
			},
			// 定位标签与投注页同源：DM / UM / C / D / U
			positionLabels() {
				return [1, 2, 3, 4, 5].map(n => this.$t('bet.posLabels.p' + n))
			},
			content() {
				return getPlayRulesContent(this.currentLocale)
			},
			playRuleItems() {
				const items = this.content.items || []
				return items.slice().sort((a, b) => {
					const aw = a && a.level === 'advanced' ? 0 : 1
					const bw = b && b.level === 'advanced' ? 0 : 1
					return aw - bw
				})
			},
			activeItem() {
				return this.playRuleItems.find(item => item.key === this.activeKey) || this.playRuleItems[0] || null
			},
			activeOdds() {
				if (!this.activeItem) return null
				return buildPlayOdds(this.gpc, this.activeItem.key, (k, p) => this.$t(k, p), this.content.oddsLabels)
			}
		},
		watch: {
			playRuleItems: {
				immediate: true,
				handler() {
					this.ensureActiveRule()
				}
			}
		},
		created() {
			this.offLocaleChange = onLocaleChange((locale) => {
				this.currentLocale = locale
			})
			this.offGpc = subscribeGamePrizeConfig((cfg) => {
				this.gpc = cfg
			})
		},
		beforeDestroy() {
			this.removeListeners()
		},
		beforeUnmount() {
			this.removeListeners()
		},
		methods: {
			ensureActiveRule() {
				const existingIndex = this.playRuleItems.findIndex(item => item.key === this.activeKey)
				if (existingIndex !== -1) {
					this.activeRuleIndex = existingIndex
					return
				}
				this.activeRuleIndex = 0
				this.activeKey = this.playRuleItems[0] ? this.playRuleItems[0].key : ''
				this.activeSub = 'how'
				this.oddsDigit = ''
			},
			selectRuleIndex(index) {
				if (index === this.activeRuleIndex) return
				this.activeRuleIndex = index
				this.applyRuleIndex(index)
			},
			handleRuleSwiperChange(event) {
				const index = Number(event && event.detail && event.detail.current)
				if (!Number.isFinite(index) || index === this.activeRuleIndex) return
				this.applyRuleIndex(index)
			},
			applyRuleIndex(index) {
				const item = this.playRuleItems[index]
				if (!item || item.key === this.activeKey) return
				this.activeRuleIndex = index
				this.activeKey = item.key
				this.activeSub = 'how'
				this.oddsDigit = ''
			},
			getSelectorTitle(item) {
				// 标题与投注页玩法选择弹窗同名（超长由 CSS 缩略处理）
				return String((item && item.title) || '')
			},
			posLabel(pos) {
				// 位置下标 → DM/UM/C/D/U；兼容旧数据里直接给字符串的情况
				const index = Number(pos)
				if (Number.isFinite(index) && index >= 0 && index <= 4) {
					return this.$t('bet.posLabels.p' + (index + 1))
				}
				return String(pos || '')
			},
			// 统一的组合展示：最多 8 个 + 「… +N」剩余数（total 缺省 = 列表长度，rest 为 0 时不显示省略）
			permChips(list, total) {
				const items = (Array.isArray(list) ? list : []).filter(p => p !== '…')
				const LIMIT = 8
				const totalCount = Math.max(Number(total) || items.length, items.length)
				const shown = items.slice(0, LIMIT)
				return { shown, rest: totalCount - shown.length }
			},
			fmtCount(n) {
				return (this.content.countTpl || '{n}').replace('{n}', n)
			},
			curDigit(blk) {
				return (this.oddsDigit && blk.digits.indexOf(this.oddsDigit) !== -1) ? this.oddsDigit : blk.digits[0]
			},
			tipList(item) {
				const tips = item && item.tips
				if (Array.isArray(tips) && tips.length) return tips
				if (tips) return [tips]
				return [this.content.emptyTips]
			},
			tileCls(r, ti, t) {
				if (t === 'X') return 'eg-tile eg-x'
				if (r.color) return 'eg-tile eg-' + r.color
				if (r.hl) return 'eg-tile ' + (r.hl.indexOf(ti) !== -1 ? 'eg-hl' : 'eg-plain')
				return 'eg-tile eg-def'
			},
			drawTileCls(cs, ti) {
				if (cs.drawColors && cs.drawColors[ti]) return 'eg-tile eg-' + cs.drawColors[ti]
				const b = cs.bet[ti]
				if (b == null) return 'eg-tile eg-plain'
				return 'eg-tile ' + (b === cs.draw[ti] ? 'eg-hl' : 'eg-miss')
			},
			betTileCls(cs, ti) {
				if (cs.betColors && cs.betColors[ti]) return 'eg-tile eg-' + cs.betColors[ti]
				const t = cs.bet && cs.bet[ti]
				if (t === 'Dragon') return 'eg-tile eg-red'
				if (t === 'Tiger') return 'eg-tile eg-blue'
				if (t === 'Tie') return 'eg-tile eg-gold'
				return 'eg-tile eg-bet'
			},
			removeListeners() {
				if (this.offLocaleChange) {
					this.offLocaleChange()
					this.offLocaleChange = null
				}
				if (this.offGpc) {
					this.offGpc()
					this.offGpc = null
				}
			}
		}
	}
</script>

<style scoped>
	.home-rules-card {
		box-sizing: border-box;
		padding: 24rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.16);
		border-radius: 16rpx;
		background: linear-gradient(145deg, rgba(var(--th-dk-0c1927-rgb), 0.95), rgba(var(--th-dk-050f18-rgb), 0.96));
		box-shadow: 0 18rpx 44rpx rgba(var(--th-shadow-rgb), 0.22);
		overflow: hidden;
		gap: 0;
	}

	.home-rules-heading {
		position: relative;
		display: flex;
		justify-content: space-between;
		gap: 18rpx;
		align-items: center;
		box-sizing: border-box;
		min-height: 72rpx;
		margin-bottom: 18rpx;
		padding-left: 18rpx;
	}

	.home-rules-heading::before {
		content: '';
		position: absolute;
		left: 0;
		top: 7rpx;
		bottom: 7rpx;
		width: 6rpx;
		border-radius: 999rpx;
		background: linear-gradient(180deg, var(--th-accent), rgba(var(--th-accent-rgb), 0.32));
		box-shadow: 0 0 14rpx rgba(var(--th-accent-rgb), 0.28);
	}

	.home-rules-title {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 4rpx;
	}

	.side-title {
		margin: 0;
		font-size: 31rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
		line-height: 1.12;
	}

	.home-rules-sub {
		display: block;
		height: 23rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 18rpx;
		font-weight: 800;
		line-height: 1.25;
		text-transform: uppercase;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.home-rules-count {
		flex-shrink: 0;
		padding: 6rpx 14rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.14);
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.3);
		color: var(--th-accent);
		font-size: 20rpx;
		font-weight: 900;
	}

	.home-rules-selector {
		width: 100%;
		margin: 2rpx 0 20rpx;
		overflow: visible;
	}

	.home-rules-swiper {
		height: 128rpx;
		overflow: visible;
	}

	.home-rule-slide {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
	}

	.rule-selector-card {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: 100%;
		height: 98rpx;
		padding: 0 22rpx;
		border-radius: 22rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.18);
		background:
			radial-gradient(circle at 18% 0%, rgba(var(--th-accent-rgb), 0.08), transparent 52%),
			linear-gradient(145deg, rgba(var(--th-dk-0c1b2a-rgb), 0.88), rgba(var(--th-dk-06101b-rgb), 0.96));
		box-shadow: 0 10rpx 26rpx rgba(var(--th-shadow-rgb), 0.24);
		box-sizing: border-box;
		transform: scale(0.9);
		opacity: 0.55;
		transition: transform 360ms cubic-bezier(0.22, 0.61, 0.36, 1),
			opacity 260ms ease,
			border-color 260ms ease,
			box-shadow 260ms ease;
	}

	.rule-selector-card.active {
		border-color: rgba(var(--th-accent-rgb), 0.72);
		background:
			radial-gradient(circle at 18% 0%, rgba(var(--th-accent-rgb), 0.22), transparent 58%),
			linear-gradient(145deg, rgba(var(--th-dk-0c2723-rgb), 0.96), rgba(var(--th-dk-071420-rgb), 0.98));
		box-shadow:
			0 18rpx 40rpx rgba(var(--th-shadow-rgb), 0.34),
			0 0 28rpx rgba(var(--th-accent-rgb), 0.2),
			inset 0 0 0 1rpx rgba(var(--th-accent-rgb), 0.14);
		opacity: 1;
		transform: scale(1);
	}

	.selector-card-head {
		display: flex;
		align-items: center;
		width: 100%;
		min-width: 0;
	}

	.selector-card-title {
		flex: 1;
		min-width: 0;
		/* 徽章贴顶角、标题垂直居中，纵向互不重叠，无需大幅避让 */
		padding: 0 10rpx;
		text-align: center;
		color: rgba(var(--th-tx-bright-rgb), 0.95);
		font-size: 32rpx;
		font-weight: 900;
		line-height: 1.15;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* 分类徽章：卡片右上角（缩小并贴角，避免压到标题） */
	.selector-card-badge {
		position: absolute;
		top: 5rpx;
		right: 8rpx;
		flex-shrink: 0;
		padding: 2rpx 9rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.3);
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent);
		font-size: 15rpx;
		font-weight: 900;
		line-height: 1.25;
	}

	.home-rules-dots {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		margin-top: 2rpx;
	}

	.home-rule-dot {
		width: 9rpx;
		height: 9rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-tx-rgb), 0.24);
		transition: width 240ms ease, background 240ms ease, box-shadow 240ms ease;
	}

	.home-rule-dot.active {
		width: 30rpx;
		background: var(--th-accent);
		box-shadow: 0 0 14rpx rgba(var(--th-accent-rgb), 0.5);
	}

	.home-rules-content {
		position: relative;
		display: block;
		overflow: hidden;
	}

	.rule-card {
		box-sizing: border-box;
		padding: 18rpx;
		border-radius: 22rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.32);
		background:
			radial-gradient(circle at 12% 0%, rgba(var(--th-accent-rgb), 0.12), transparent 50%),
			linear-gradient(145deg, rgba(var(--th-dk-0c1b2a-rgb), 0.9), rgba(var(--th-dk-06101b-rgb), 0.98));
		box-shadow:
			0 16rpx 38rpx rgba(var(--th-shadow-rgb), 0.28),
			0 0 20rpx rgba(var(--th-accent-rgb), 0.11),
			inset 0 0 0 1rpx rgba(var(--th-ink-rgb), 0.03);
		overflow: hidden;
	}

	.rule-body { padding: 0; }

	.win-box {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		padding: 16rpx 18rpx;
		border-radius: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.025);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.065);
		border-left: 6rpx solid var(--cc);
		margin-bottom: 16rpx;
	}

	.win-box-label { font-size: 20rpx; font-weight: 800; color: var(--cc); }
	.win-box-text { font-size: 25rpx; font-weight: 800; color: rgba(var(--th-tx-bright-rgb), 0.92); line-height: 1.5; }

	/* 四个子 tab 等分一行，收窄内边距不换行 */
	.sub-bar {
		display: flex;
		gap: 8rpx;
		margin-bottom: 18rpx;
	}

	.sub-chip {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		min-width: 0;
		gap: 5rpx;
		padding: 7rpx 6rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		background: rgba(var(--th-ink-rgb), 0.04);
		box-sizing: border-box;
	}

	.sub-chip-text {
		font-size: 21rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.85);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	/* 选中态：深绿实心（背景由模板内联）+ 白字 */
	.sub-chip.active .sub-chip-text { color: #ffffff; font-weight: 800; }

	.sub-content {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.sub-sec-title { font-size: 22rpx; font-weight: 900; color: var(--cc); }
	.sub-sec-gap { margin-top: 10rpx; }
	.sub-desc { font-size: 25rpx; font-weight: 500; color: rgba(var(--th-tx-rgb), 0.88); line-height: 1.7; white-space: pre-line; }

	.steps { display: flex; flex-direction: column; gap: 14rpx; margin-top: 4rpx; }
	.step { display: flex; align-items: center; gap: 14rpx; }
	.step-num {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 38rpx;
		height: 38rpx;
		border-radius: 50%;
		border: 1rpx solid var(--cc);
		background: rgba(var(--th-ink-rgb), 0.05);
	}
	.step-num-text { font-size: 21rpx; font-weight: 900; color: var(--cc); }
	.step-text { flex: 1; min-width: 0; font-size: 24rpx; font-weight: 600; color: rgba(var(--th-tx-rgb), 0.88); line-height: 1.5; }

	.tips { display: flex; flex-direction: column; gap: 14rpx; }
	.tip-item {
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 16rpx 18rpx;
		border-radius: 12rpx;
		background: rgba(var(--th-ink-rgb), 0.03);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
	}
	.tip-num {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 46rpx;
		height: 46rpx;
		border-radius: 10rpx;
		background: var(--th-gold);
	}
	.tip-num-text { font-size: 21rpx; font-weight: 900; color: #ffffff; }
	.tip-text { flex: 1; min-width: 0; font-size: 24rpx; font-weight: 600; color: rgba(var(--th-tx-rgb), 0.82); line-height: 1.55; }
	.tip-body { display: flex; flex-direction: column; gap: 6rpx; flex: 1; min-width: 0; }
	.tip-title { font-size: 24rpx; font-weight: 900; color: rgba(var(--th-tx-bright-rgb), 0.92); line-height: 1.4; }
	.tip-desc { font-size: 22rpx; font-weight: 600; color: rgba(var(--th-tx-rgb), 0.85); line-height: 1.5; }

	.eg,
	.eg-case {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		padding: 18rpx;
		border-radius: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.03);
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.07);
	}
	.eg-cases { display: flex; flex-direction: column; gap: 14rpx; }
	.eg-row-wrap { display: flex; flex-direction: column; gap: 8rpx; }
	.eg-row,
	.eg-case-row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		flex-wrap: wrap;
	}
	.eg-label {
		flex-shrink: 0;
		padding: 4rpx 14rpx;
		border-radius: 8rpx;
		font-size: 21rpx;
		font-weight: 800;
	}
	.eg-tiles { display: flex; gap: 8rpx; flex-wrap: wrap; }
	.eg-tile {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 50rpx;
		height: 50rpx;
		border-radius: 12rpx;
		font-size: 28rpx;
		font-weight: 800;
	}
	.eg-row-note { padding-left: 0; font-size: 22rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.85); line-height: 1.5; }
	.eg-note { font-size: 23rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.85); margin-top: 4rpx; line-height: 1.5; }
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
	.eg-tile.eg-plain { background: rgba(var(--th-ink-rgb), 0.04); color: rgba(var(--th-tx-rgb), 0.85); border: 1rpx solid rgba(var(--th-ink-rgb), 0.1); }
	.eg-tile.eg-hl { background: rgba(var(--th-accent-rgb), 0.2); color: var(--th-accent); border: 1rpx solid rgba(var(--th-accent-rgb), 0.6); }
	.eg-tile.eg-miss { background: rgba(var(--th-danger-rgb), 0.16); color: var(--th-danger); border: 1rpx solid rgba(var(--th-danger-rgb), 0.5); }
	.eg-tile.eg-bet { background: rgba(var(--th-ink-rgb), 0.06); color: rgba(var(--th-tx-bright-rgb), 0.92); border: 1rpx solid rgba(var(--th-ink-rgb), 0.14); }

	.eg-case-head { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; }
	.eg-case-title { font-size: 24rpx; font-weight: 900; color: rgba(var(--th-tx-bright-rgb), 0.92); }
	.eg-case-tag { flex-shrink: 0; padding: 4rpx 16rpx; border-radius: 999rpx; font-size: 21rpx; font-weight: 900; }
	.eg-case-tag.win { background: rgba(var(--th-accent-rgb), 0.16); color: var(--th-accent); border: 1rpx solid rgba(var(--th-accent-rgb), 0.45); }
	.eg-case-tag.lose { background: rgba(var(--th-danger-rgb), 0.16); color: var(--th-danger); border: 1rpx solid rgba(var(--th-danger-rgb), 0.45); }
	.eg-case-label { flex-shrink: 0; width: 120rpx; font-size: 22rpx; font-weight: 700; color: rgba(var(--th-tx-rgb), 0.5); }
	.eg-case-result { font-size: 22rpx; font-weight: 700; line-height: 1.5; margin-top: 2rpx; }
	.eg-case-result.win { color: var(--th-accent); }
	.eg-case-result.lose { color: var(--th-danger); }
	.eg-hm { display: flex; align-items: flex-start; gap: 14rpx; flex-wrap: wrap; }
	/* 宽度自适应（最小 120rpx），长标签不再溢出压住右侧徽章 */
	.eg-hm-label { flex-shrink: 0; min-width: 120rpx; max-width: 100%; font-size: 22rpx; font-weight: 800; padding-top: 4rpx; }
	.eg-hm-label.win { color: var(--th-accent); }
	.eg-hm-label.lose { color: var(--th-danger); }
	.eg-hm-label.cover { color: var(--th-blue-2); }
	.eg-hm-tags { display: flex; gap: 10rpx; flex-wrap: wrap; flex: 1; min-width: 0; }
	.eg-hm-tag { padding: 5rpx 16rpx; border-radius: 8rpx; font-size: 22rpx; font-weight: 800; }
	.eg-hm-tag.win { background: rgba(var(--th-accent-rgb), 0.14); color: var(--th-accent); border: 1rpx solid rgba(var(--th-accent-rgb), 0.4); }
	.eg-hm-tag.lose { background: rgba(var(--th-danger-rgb), 0.14); color: var(--th-danger); border: 1rpx solid rgba(var(--th-danger-rgb), 0.4); }
	.eg-hm-tag.cover { background: rgba(var(--th-blue-2-rgb), 0.14); color: var(--th-blue-2); border: 1rpx solid rgba(var(--th-blue-2-rgb), 0.4); }
	/* 未选中的定位：置灰 */
	.eg-hm-tag.eg-pos-muted { background: rgba(var(--th-tx-rgb), 0.05); color: rgba(var(--th-tx-rgb), 0.35); border: 1rpx solid rgba(var(--th-tx-rgb), 0.12); }

	.odds-block { display: flex; flex-direction: column; gap: 10rpx; margin-top: 12rpx; }
	.odds-block-title { font-size: 22rpx; font-weight: 900; color: var(--cc); }
	.odds-digits { display: flex; gap: 10rpx; flex-wrap: wrap; }
	.odds-digit-chip {
		padding: 6rpx 18rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.04);
	}
	.odds-digit-text { font-size: 21rpx; font-weight: 800; color: rgba(var(--th-tx-rgb), 0.85); }
	.odds-digit-chip.active .odds-digit-text { color: inherit; }
	.odds-table {
		border-radius: 12rpx;
		overflow: hidden;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}
	.odds-tr { display: flex; align-items: center; }
	.odds-tr.alt { background: rgba(var(--th-ink-rgb), 0.02); }
	.odds-thead { background: rgba(var(--th-ink-rgb), 0.05); }
	.odds-th,
	.odds-td {
		padding: 12rpx 16rpx;
		font-size: 23rpx;
		line-height: 1.3;
	}
	.odds-th { font-weight: 800; color: rgba(var(--th-tx-rgb), 0.7); }
	.odds-td { font-weight: 600; color: rgba(var(--th-tx-rgb), 0.78); }
	.col-0 { flex: 1.5; }
	.col-1 { flex: 1; text-align: right; }
	.col-2 { flex: 1; text-align: right; }
	.odds-td.col-1 { color: var(--th-blue); font-weight: 800; }
	.odds-td.col-2 { color: var(--th-gold-deep); font-weight: 800; }
	.odds-empty { color: rgba(var(--th-tx-rgb), 0.4); }
	.odds-max {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 12rpx;
		padding: 16rpx 20rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.35);
		background: rgba(var(--th-gold-deep-rgb), 0.1);
	}
	.odds-max-label { font-size: 23rpx; font-weight: 800; color: rgba(var(--th-tx-rgb), 0.85); }
	.odds-max-num { font-size: 28rpx; font-weight: 900; color: var(--th-gold-deep); }
</style>
