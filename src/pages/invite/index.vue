<template>
	<view :class="['invite-page', 'ag-shell', { 'is-embedded': embedded }]">
		<view class="page-bg">
			<text class="ag-watermark">OROV</text>
		</view>

		<!-- 内层 flex 壳：与首页 .app-shell 同构。
		     flex 列不能写在根节点上 —— 根节点同时挂着 index.vue 的 .mobile-tab-surface
		     （display:block），两条规则特异度相同而 index 的样式表后加载，会把 flex 覆盖成 block，
		     .content-scroll 的 height:auto + flex:1 1 auto 随即全部失效。 -->
		<view class="ag-page-shell">
			<!-- 顶部磨砂 tab（agent.html .top-tabs）：三等分 + 香槟底边 -->
			<view class="ag-tabs">
				<view class="ag-tabs-inner">
					<view
						v-for="tab in tabList"
						:key="tab.key"
						:class="['ag-tab', { 'is-active': currentTab === tab.key }]"
						@tap="switchTab(tab.key)"
					>
						<text class="ag-tab-text">{{ tab.label }}</text>
					</view>
				</view>
			</view>

			<scroll-view scroll-y class="content-scroll" :scroll-top="scrollTopTarget" :scroll-with-animation="false" @scroll="onScroll">
				<view class="page-content ag-content">
					<transition :name="tabTransitionName" @after-enter="onTabTransitionEnd">
						<view :key="currentTab" class="tab-slide-pane">

					<template v-if="currentTab === 'overview'">

					<!-- ① 邀请链接：磨砂卡 + 暗色链接框 + 单色社交栏 -->
					<view :class="['ag-card', { 'is-flashing': inviteCardFlash }]">
						<view class="ag-card-label">
							<text>{{ content.inviteLinkFull || content.inviteLink }}</text>
						</view>

						<view class="ag-link-box">
							<text class="ag-link-url">{{ inviteLinkText }}</text>
							<button class="ag-copy" @tap="copyInviteLink">
								<view class="ag-copy-ico" v-html="ICONS.copy"></view>
								<text class="ag-copy-text">{{ content.copyLink }}</text>
							</button>
						</view>

						<text v-if="!userId" class="ag-note">{{ content.loginTip }}</text>

						<view class="ag-social-row">
							<view
								v-for="ch in shareChannels"
								:key="ch.key"
								class="ag-social-btn"
								@tap="shareTo(ch.key)"
							>
								<image class="ag-social-ico" :src="ch.icon" mode="aspectFit"></image>
							</view>
						</view>
					</view>

					<!-- ② 数据：三格并列，去掉分割线 -->
					<view class="ag-card">
						<view class="ag-stats">
							<view v-for="item in stats" :key="item.key" class="ag-stat">
								<text :class="['ag-stat-num', { 'is-gold': item.key === 'reward' }]">{{ item.value }}</text>
								<text class="ag-stat-label">{{ item.label }}</text>
								<view v-if="item.tip" class="ag-stat-help" @tap.stop="onStatTipTap(item)" v-html="ICONS.help"></view>
							</view>
						</view>
					</view>

					<!-- ③ 三级流水佣金 -->
					<view class="ag-card">
						<view class="ag-promo-head">
							<view class="ag-promo-copy">
								<text class="ag-eyebrow">{{ tierCopy.title }}</text>
								<text class="ag-promo-title">{{ linkJumpTitle }}</text>
								<text class="ag-promo-desc">{{ tierCopy.subtitle }}</text>
							</view>
							<image class="ag-medal" src="/static/invite/rank-3-stars.webp" mode="aspectFit"></image>
						</view>

						<view v-if="!overviewTiers.length" class="ag-tier-empty">{{ tierCopy.empty }}</view>
						<view v-else class="ag-tier-list">
							<view v-for="row in overviewTiers" :key="row.level" class="ag-tier-row" @tap="jumpToRules">
								<text class="ag-tier-text">
									<text class="ag-tier-lv">{{ row.lv }}</text>
									<text v-if="row.rest" class="ag-tier-dot">·</text>
									<text v-if="row.rest" class="ag-tier-rest">{{ row.rest }}</text>
								</text>
								<view class="ag-tier-end">
									<text class="ag-rate-pill">{{ row.rate }}</text>
									<text class="ag-tier-go">›</text>
								</view>
							</view>
						</view>

						<text v-if="overviewValidText" class="ag-footnote">{{ overviewValidText }}</text>

						<button class="ag-cta" @tap="flashInviteCard">
							<text class="ag-cta-text">{{ agentContent.apply.keepInviting }}</text>
						</button>
					</view>

					<!-- ④ 规则 + 关系树 -->
					<view :class="['ag-card', { 'is-flashing': rulesFlash }]">
						<view class="ag-card-label">
							<text>{{ content.rulesTitle }}</text>
						</view>

						<template v-if="activityDesc">
							<text class="ag-desc-lead">{{ activityDesc.lead }}</text>
							<view v-for="(section, si) in activityDescShown" :key="'sec-' + si" class="ag-desc-section">
								<view class="ag-desc-head">
									<text class="ag-desc-num">{{ si + 1 }}</text>
									<text class="ag-desc-head-text">{{ stripTitleNumber(section.title) }}</text>
								</view>
								<view class="ag-desc-section-body">
									<text v-if="section.intro" class="ag-desc-body">{{ section.intro }}</text>
									<view v-if="section.line" class="ag-desc-line-chip">
										<text class="ag-desc-line-text">{{ section.line }}</text>
									</view>
									<view
										v-for="(point, pi) in section.points"
										:key="'p-' + pi"
										:class="['ag-desc-point', { 'is-plain': !point.title }]"
									>
										<template v-if="point.title">
											<text class="ag-desc-label">{{ point.title }}</text>
											<text class="ag-desc-body">{{ point.body }}</text>
										</template>
										<text v-else class="ag-desc-body">{{ point.body }}</text>
									</view>
									<view v-if="section.formula" class="ag-desc-formula">
										<text class="ag-desc-formula-label">{{ section.formulaTitle }}</text>
										<text class="ag-desc-formula-body">{{ section.formula }}</text>
									</view>
								</view>
							</view>
							<view v-if="activityDesc.sections.length > 2" class="ag-more" @tap="showAllRules = !showAllRules">
								<text class="ag-more-text">{{ showAllRules ? agentContent.overview.rulesLess : agentContent.overview.rulesMore }}</text>
								<text class="ag-more-arrow">{{ showAllRules ? '▴' : '▾' }}</text>
							</view>
						</template>
						<template v-else>
							<view class="ag-rule-list">
								<view v-for="(rule, ri) in displayRulesShown" :key="ri" class="ag-rule">
									<text class="ag-rule-idx">{{ ri + 1 }}</text>
									<text class="ag-rule-text">{{ rule }}</text>
								</view>
							</view>
							<view v-if="displayRules.length > rulesCollapsedCount" class="ag-more" @tap="showAllRules = !showAllRules">
								<text class="ag-more-text">{{ showAllRules ? agentContent.overview.rulesLess : agentContent.overview.rulesMore }}</text>
								<text class="ag-more-arrow">{{ showAllRules ? '▴' : '▾' }}</text>
							</view>
						</template>

						<view class="ag-tier-list ag-tree-rates">
							<view class="ag-tree-pill">{{ treeRatePills[0] }}</view>
							<view class="ag-tree-pill">{{ treeRatePills[1] }}</view>
							<view class="ag-tree-pill">{{ treeRatePills[2] }}</view>
						</view>

						<view class="ag-tree">
							<view class="ag-tree-board">
								<view class="ag-tree-board-inner">
									<view class="ag-tree-hero">
										<view class="ag-tree-person is-hero">
											<text class="ag-tree-crown">♛</text>
											<view class="ag-tree-orb">
												<image class="ag-tree-face" :src="treeHeroAvatar" mode="aspectFill"></image>
											</view>
											<view class="ag-tree-base"></view>
										</view>
									</view>

									<view class="tree-children is-root">
										<view class="tree-node" v-for="(group, gi) in treeGroups" :key="'g' + gi">
											<view class="ag-tree-person is-l1">
												<view class="ag-tree-orb">
													<image class="ag-tree-face" :src="group.parent" mode="aspectFill"></image>
												</view>
												<view class="ag-tree-base"></view>
											</view>
											<view v-if="group.children.length" class="tree-children is-l2-row">
												<view class="tree-node" v-for="(child, ci) in group.children" :key="'c' + ci">
													<view class="ag-tree-person is-l2">
														<view class="ag-tree-orb">
															<image class="ag-tree-face" :src="child.avatar" mode="aspectFill"></image>
														</view>
														<view class="ag-tree-base"></view>
													</view>
													<view v-if="child.children.length" class="tree-children is-l3-row">
														<view class="tree-node" v-for="(leaf, si) in child.children" :key="'s' + si">
															<view class="ag-tree-person is-l3">
																<view class="ag-tree-orb">
																	<image class="ag-tree-face" :src="leaf" mode="aspectFill"></image>
																</view>
																<view class="ag-tree-base"></view>
															</view>
														</view>
													</view>
												</view>
											</view>
										</view>
									</view>
								</view>
							</view>
							<text class="tree-rate-note">{{ treeRateNote }}</text>
						</view>
					</view>

					</template>

					<agent-tab-team v-else-if="currentTab === 'team'" :agent-data="agentData" />
					<agent-tab-commission v-else-if="currentTab === 'commission'" />

					<view class="bottom-pad"></view>
						</view>
					</transition>
				</view>
			</scroll-view>
		</view>

		<invite-poster-modal
			:visible="qrModalVisible"
			:invite-link="inviteLink"
			:labels="posterLabels"
			@close="closeQrModal"
		/>

		<app-tabbar v-if="!embedded" :items="navItems" current="agent" />
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import { getLocale } from '@/i18n/index.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { showLoginRequiredConfirm } from '@/utils/auth-navigation.js'
	import { APP_EVENTS, onAppEvent } from '@/utils/app-events.js'
	import { getInvitePageContent } from '@/utils/invite-page-content.js'
	import { getGameBaseSet as getCachedGameBaseSet } from '@/store/app-store.js'
	import { getAgentCenterContent } from '@/utils/agent-center-content.js'
	import { getAgentConfig, getAgentBenefit, applyAgent } from '@/api/invite.js'
	import { queryLinkJump } from '@/api/campaigns.js'
	import AgentTabTeam from './components/agent-tab-team.vue'
	import AgentTabCommission from './components/agent-tab-commission.vue'
	import InvitePosterModal from '@/components/invite-poster-modal/invite-poster-modal.vue'
	import AppTabbar from '@/components/app-tabbar/app-tabbar.vue'
	import { homeMock } from '@/mock/home.js'

	const TAB_KEYS = ['overview', 'team', 'commission']

	// 分享图标沿用项目原有品牌彩色位图（/static/platform/*.svg），不再改单色
	const ICONS = {
		copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
		help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.3 9.4a2.8 2.8 0 1 1 3.7 2.6c-.7.3-1 .9-1 1.6v.3"/><circle cx="12" cy="17.3" r="0.9" fill="currentColor" stroke="none"/></svg>'
	}

	const AGENT_RANK_ICON_PATHS = [1, 2, 3, 4, 5].map((level) => (
		`/static/invite/rank-${level}-${level === 1 ? 'star' : 'stars'}.webp`
	))
	const agentRankImagePreloadCache = []

	function preloadAgentRankIcons() {
		if (agentRankImagePreloadCache.length) return
		if (typeof Image === 'function') {
			AGENT_RANK_ICON_PATHS.forEach((src) => {
				const image = new Image()
				image.decoding = 'async'
				image.src = src
				agentRankImagePreloadCache.push(image)
			})
			return
		}
		if (typeof uni !== 'undefined' && typeof uni.getImageInfo === 'function') {
			AGENT_RANK_ICON_PATHS.forEach((src) => {
				uni.getImageInfo({ src, success() {}, fail() {} })
			})
		}
	}

	export default {
		name: 'InvitePage',
		components: {
			AgentTabTeam,
			AgentTabCommission,
			InvitePosterModal,
			AppTabbar
		},
		props: {
			embedded: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				ICONS,
				navItems: homeMock.navItems,
				userInfo: null,
				pageUrl: '',
				agentData: null,
				agentConfig: null,
				linkJump: null,
				applyingAgent: false,
				currentTab: 'overview',
				tabTransitionName: 'tab-slide-forward',
				tabScrollPending: false,
				lastScrollTop: 0,
				inviteCardFlash: false,
				scrollTopTarget: 0,
				qrModalVisible: false,
				showAllRules: false,
				rulesCollapsedCount: 4,
				rulesFlash: false
			}
		},
		computed: {
			content() {
				return getInvitePageContent(getLocale())
			},
			agentContent() {
				return getAgentCenterContent(getLocale())
			},
			tabList() {
				const tabs = this.agentContent.tabs
				return TAB_KEYS.map((key) => ({ key, label: tabs[key] }))
			},
			userId() {
				const user = this.userInfo || {}
				return user.id || user.userId || user.playerId || ''
			},
			inviteLinkText() {
				return this.userId ? this.inviteLink : '--'
			},
			inviteLink() {
				return this.buildInviteLink()
			},
			// 代理等级：以 /user/agent/benefit 返回为准
			//（登录缓存 userInfo 的 agent_lever 刷新时机在外部，可能滞后，本页不使用）
			myAgentLevel() {
				const a = this.agentData || {}
				const n = Number(a.agentLevel)
				return Number.isFinite(n) && n > 0 ? n : 0
			},
			isAgent() {
				const a = this.agentData || {}
				const n = Number(a.agentLevel)
				return Number.isFinite(n) && n >= 0
			},
			// 有效邀请门槛：优先用链接跳转活动配置，没有活动时退回站点基础配置
			validRuleParams() {
				const cfg = this.linkJump
				if (cfg && (cfg.validDepositAmount != null || cfg.validBetAmount != null)) {
					return {
						deposit: this.fmtAmount(cfg.validDepositAmount),
						bet: this.fmtAmount(cfg.validBetAmount)
					}
				}
				const base = (getCachedGameBaseSet() || {}).base || {}
				return {
					deposit: this.fmtAmount(base.agent_activation_deposit_amount),
					bet: this.fmtAmount(base.agent_effective_turnover)
				}
			},
			linkJumpLevels() {
				const levels = this.linkJump && Array.isArray(this.linkJump.levels) ? this.linkJump.levels : []
				return levels.slice().sort((a, b) => Number(a.level) - Number(b.level))
			},
			tierCopy() {
				return this.agentContent.commissionTiers || {}
			},
			linkJumpTitle() {
				// 不用后端 activityName：那是运营配置的单语言字符串，多语言站点会穿帮
				return this.tierCopy.programTitle || this.tierCopy.title
			},
			overviewTiers() {
				const copy = this.tierCopy
				return this.linkJumpLevels.map((level) => {
					const n = Number(level.level)
					const tpl = n === 1 ? copy.row1 : n === 2 ? copy.row2 : copy.row3
					const text = this.fillTpl(tpl, {
						level: n,
						team: level.teamCount,
						valid: level.validCount
					})
					// 拆成「N1」金色粗体 + 其余白字，和 agent.html 的 tier-row 一致
					const cut = text.indexOf('·')
					return {
						level: n,
						rate: this.rateText(level.commissionRate),
						text,
						lv: cut > -1 ? text.slice(0, cut).trim() : text,
						rest: cut > -1 ? text.slice(cut + 1).trim() : ''
					}
				})
			},
			overviewValidText() {
				if (!this.linkJumpLevels.length) return ''
				return this.fillTpl(this.tierCopy.validUser, {
					deposit: this.fmtAmount(this.linkJump && this.linkJump.validDepositAmount),
					bet: this.fmtAmount(this.linkJump && this.linkJump.validBetAmount)
				})
			},
			activityDesc() {
				const levels = this.linkJumpLevels
				const copy = this.content.linkJump
				if (!levels.length || !copy || !copy.descLead) return null
				const cfg = this.linkJump || {}
				const byLevel = {}
				levels.forEach((level) => {
					byLevel[Number(level.level)] = level
				})
				const maxRate = this.rateText(levels.reduce((sum, level) => sum + (Number(level.commissionRate) || 0), 0))
				const levelLine = (n) => {
					const level = byLevel[n]
					const tpl = copy['descLevel' + n]
					if (!level || !tpl) return ''
					return this.fillTpl(tpl, {
						team: level.teamCount,
						valid: level.validCount,
						rate: this.rateText(level.commissionRate)
					})
				}
				const sections = [
					{
						title: copy.descValidTitle,
						intro: copy.descValidIntro,
						line: this.fillTpl(copy.descValidLine, {
							deposit: this.fmtAmount(cfg.validDepositAmount),
							bet: this.fmtAmount(cfg.validBetAmount)
						}),
						points: []
					},
					{
						title: copy.descRateTitle,
						points: [1, 2, 3].map((n) => levelLine(n)).filter(Boolean).map((body) => ({ body })),
						formulaTitle: copy.descFormulaTitle,
						formula: copy.descFormulaBody
					}
				]
				const riskPoints = []
				if (cfg.excludeSameDevice !== false && copy.descDevice) {
					riskPoints.push({ title: copy.descDeviceTitle, body: copy.descDevice })
				}
				if (cfg.excludeSameIp !== false && copy.descNet) {
					riskPoints.push({ title: copy.descNetTitle, body: copy.descNet })
				}
				if (riskPoints.length) {
					sections.push({ title: copy.descRiskTitle, points: riskPoints })
				}
				const payPoints = [{ title: copy.descStepTitle, body: copy.descStep }]
				if (cfg.requirePositiveNgr !== false && copy.descNgr) {
					payPoints.push({ title: copy.descNgrTitle, body: copy.descNgr })
				}
				payPoints.push({ title: copy.descSettleTitle, body: copy.descSettle })
				sections.push({ title: copy.descPayTitle, points: payPoints })
				return {
					title: copy.descTitle,
					lead: this.fillTpl(copy.descLead, { maxRate }),
					sections
				}
			},
			displayRules() {
				const levels = this.linkJumpLevels
				const copy = this.content.linkJump
				if (!levels.length || !copy) return this.content.hierarchyRules
				const cfg = this.linkJump
				const rules = levels.map((level) => {
					const n = Number(level.level)
					const tpl = n === 2 ? copy.level2 : n === 3 ? copy.level3 : copy.level1
					return this.fillTpl(tpl, {
						team: level.teamCount,
						valid: level.validCount,
						rate: this.rateText(level.commissionRate)
					})
				})
				rules.push(this.fillTpl(copy.validUser, {
					deposit: this.fmtAmount(cfg.validDepositAmount),
					bet: this.fmtAmount(cfg.validBetAmount)
				}))
				if (cfg.excludeSameDevice !== false) rules.push(copy.sameDevice)
				if (cfg.excludeSameIp !== false) rules.push(copy.sameIp)
				rules.push(copy.stop)
				if (cfg.requirePositiveNgr !== false) rules.push(copy.ngr)
				rules.push(copy.settle)
				return rules
			},
			activityDescShown() {
				const sections = (this.activityDesc && this.activityDesc.sections) || []
				if (this.showAllRules) return sections
				return sections.slice(0, 2)
			},
			// 规则默认收起，避免 9 条文字墙淹没概览
			displayRulesShown() {
				if (this.showAllRules) return this.displayRules
				return this.displayRules.slice(0, this.rulesCollapsedCount)
			},
			// 尚未激活分销（玩家表 agent_level 默认 -1）：此时投注只计入激活要求、不产生佣金
			notActivated() {
				const a = this.agentData || {}
				const n = Number(a.agentLevel)
				return !Number.isFinite(n) || n < 0
			},
			agentCardArt() {
				// 0 级（普通会员）与未激活：没有对应徽章素材，身份卡用皇冠占位
				if (!this.isAgent || this.myAgentLevel === 0) return ''
				const suffix = this.myAgentLevel === 1 ? 'star' : 'stars'
				return `/static/invite/rank-${this.myAgentLevel}-${suffix}.webp`
			},
			isMaxAgent() {
				if (!this.isAgent) return false
				const a = this.agentData || {}
				//levelNames 下标即星级(0=普通会员)，最高星级为长度-1
				const maxLevel = Math.max(0, (this.agentContent.benefits.levelNames || []).length - 1)
				return this.myAgentLevel >= maxLevel || a.nextLevel == null
			},
			// 星级名称（代理/队长/总监...），避免 "Nivel N" 与下方邀请层级 Nivel 1/2/3 混淆
			agentLevelName() {
				const names = this.agentContent.benefits.levelNames || []
				return names[this.myAgentLevel] || '--'
			},
			//当前等级展示：星级 + 名称，0 级（普通会员）没有星就只剩名称
			agentLevelDisplay() {
				return [this.starsFor(this.myAgentLevel), this.agentLevelName].filter(Boolean).join(' ')
			},
			//下一等级展示：与当前等级同一套星级规则
			agentNextLevelDisplay() {
				const name = this.agentNextLevelName
				if (!name) return ''
				return [this.starsFor((this.agentData || {}).nextLevel), name].filter(Boolean).join(' ')
			},
			//下一等级名称：与"当前等级"同处一个格子展示，条件卡里不再重复
			agentNextLevelName() {
				if (!this.isAgent || this.isMaxAgent) return ''
				const next = Number((this.agentData || {}).nextLevel)
				if (!Number.isFinite(next) || next < 1) return ''
				const names = this.agentContent.benefits.levelNames || []
				return names[next] || String(next)
			},
			// 未成为代理(agentLevel = -1)时，读取 level 0 的激活门槛。
			agentNeedTeam() {
				const cfg = this.agentConfig
				const a = this.agentData || {}
				const levels = (cfg && Array.isArray(cfg.levels) && cfg.levels.length)
					? cfg.levels
					: (Array.isArray(a.levels) ? a.levels : [])
				const level0 = levels.find((lv) => Number(lv.level) === 0)
				return level0 && level0.team != null ? Number(level0.team) : null
			},
			// 进度条数据：0级=解锁进度；>=1级=升下一级进度；满级=100%
			agentProgress() {
				const ap = this.agentContent.apply
				//标题统一用 benefits.progressTeam（有效团队），与下方"团队有效投注"卡成对
				const teamLabel = this.agentContent.benefits.progressTeam
				const a = this.agentData || {}
				//升级条件已改为「有效团队人数」，直属人数只做展示不再参与判定
				const team = Number.isFinite(Number(a.teamCount)) ? Number(a.teamCount) : null
				if (!this.isAgent) {
					const need = this.agentNeedTeam
					const ok = team != null && need != null && need > 0
					const percent = ok ? Math.min(100, Math.round((team / need) * 100)) : 0
					const done = ok && team >= need
					return {
						key: 'team',
						icon: 'people',
						label: teamLabel,
						//门槛副标题：要求多少人
						reqText: need != null ? ap.reqPeople.replace('{n}', need) : '',
						//右上角永远是数值，达成与否由下方说明行表达
						countText: ok ? ap.validProgress.replace('{valid}', team).replace('{need}', need).trim() : '--',
						noteText: !ok ? '' : (done ? ap.reqMet : ap.reqRemaining.replace('{n}', Math.max(0, need - team))),
						//进度条内统一显示百分比
						barText: ok ? this.pctText(team, need) : '',
						percent,
						done
					}
				}
				const next = Number(a.nextLevel)
				if (!Number.isFinite(next) || next < 1) {
					return {
						key: 'team',
						icon: 'people',
						label: ap.maxLevel,
						reqText: '',
						countText: '',
						noteText: '',
						barText: '100%',
						percent: 100,
						done: true
					}
				}
				const levels = Array.isArray(a.levels) ? a.levels : []
				const nextCfg = levels.find((lv) => Number(lv.level) === next) || {}
				const need = Number(nextCfg.team)
				const ok = team != null && Number.isFinite(need) && need > 0
				const percent = ok ? Math.min(100, Math.round((team / need) * 100)) : 0
				const done = ok && team >= need
				return {
					key: 'team',
					icon: 'people',
					//标题与"团队有效投注"卡对齐，下一等级名称已上移到当前等级格子
					label: teamLabel,
					reqText: ok ? ap.reqPeople.replace('{n}', need) : '',
					countText: ok ? ap.validProgress.replace('{valid}', team).replace('{need}', need).trim() : '--',
					noteText: !ok ? '' : (done ? ap.reqMet : ap.reqRemaining.replace('{n}', Math.max(0, need - team))),
					barText: ok ? this.pctText(team, need) : '',
					percent,
					done
				}
			},
			agentTeamProgress() {
				const ap = this.agentContent.apply
				const benefits = this.agentContent.benefits
				const a = this.agentData || {}
				const targetLevel = this.isAgent ? Number(a.nextLevel) : 0
				if (!Number.isFinite(targetLevel) || targetLevel < 0) return null

				const configLevels = this.agentConfig && Array.isArray(this.agentConfig.levels)
					? this.agentConfig.levels
					: []
				const benefitLevels = Array.isArray(a.levels) ? a.levels : []
				const levels = configLevels.length ? configLevels : benefitLevels
				const cfg = levels.find((lv) => Number(lv.level) === targetLevel) || {}
				//第一条进度条已经是团队人数，这条改成另一个门槛：团队有效投注
				const need = Number(cfg.bet)
				if (!Number.isFinite(need) || need <= 0) return null

				const betAmount = Number(a.teamBetAmount)
				const ok = Number.isFinite(betAmount)
				const percent = ok ? Math.min(100, Math.round((betAmount / need) * 100)) : 0
				const done = ok && betAmount >= need
				return {
					key: 'bet',
					icon: 'coin-dollar',
					label: benefits.progressBet,
					reqText: ap.reqAmount.replace('{n}', this.fmtAmount(need)),
					countText: !ok ? '--' : benefits.progressOf
						.replace('{now}', this.fmtAmount(betAmount))
						.replace('{target}', this.fmtAmount(need)),
					noteText: !ok ? '' : (done
						? ap.reqMet
						: ap.reqRemaining.replace('{n}', this.fmtAmount(Math.max(0, need - betAmount)))),
					barText: ok ? this.pctText(betAmount, need) : '',
					percent,
					done,
					isTeam: true
				}
			},
			agentProgressRows() {
				return [this.agentProgress, this.agentTeamProgress].filter(Boolean)
			},
			// 按钮文本：达标=成为代理；其余(已是代理/未达标)=继续邀请
			// 差多少由上方两条进度条呈现，按钮不再重复缺口信息
			agentCtaText() {
				const ap = this.agentContent.apply
				if (!this.isAgent) {
					const check = this.agentUnlockCheck
					if (check && check.ok) {
						return ap.cta
					}
				}
				return ap.keepInviting
			},
			// 点击前预判：未成为代理时校验 level 0 门槛，缺数据返回 null 交给后端判定。
			agentUnlockCheck() {
				const a = this.agentData
				const cfg = this.agentConfig
				const levels = cfg && Array.isArray(cfg.levels) ? cfg.levels
					: (a && Array.isArray(a.levels) ? a.levels : [])
				const level0 = levels.find((lv) => Number(lv.level) === 0)
				if (!a || !level0 || a.teamCount == null || level0.team == null) return null
				const teamCount = Number(a.teamCount) || 0
				const teamBetAmount = Number(a.teamBetAmount) || 0
				const needTeam = Number(level0.team) || 0
				const needBet = Number(level0.bet) || 0
				return {
					ok: teamCount >= needTeam && teamBetAmount >= needBet,
					teamCount,
					needTeam
				}
			},
			posterLabels() {
				return {
					posterTitle: this.content.posterTitle,
					posterSubtitle: this.content.posterSubtitle,
					generating: this.content.posterGenerating,
					retry: this.content.retry,
					save: this.content.saveQrImage,
					share: this.content.sharePoster,
					shareMessage: this.content.sharePromo,
					saved: this.content.qrSaved,
					saveFail: this.content.qrSaveFail,
					saveFailTitle: this.content.posterSaveFailTitle,
					saveFallback: this.content.posterSaveFallback,
					saveFallbackConfirm: this.content.posterSaveFallbackConfirm,
					shareFail: this.content.posterShareFail,
					shareUnsupported: this.content.posterShareUnsupported,
					imageLoadFail: this.content.posterImageLoadFail,
					qrGenerateFail: this.content.posterQrGenerateFail,
					exportFail: this.content.posterExportFail,
					generateFail: this.content.posterGenerateFail
				}
			},
			stats() {
				// 取 /user/agent/benefit，整个团队（1~3级）口径：totalTeamCount=累计邀请、teamCount=有效好友、reward=累计奖励
				const a = this.agentData || {}
				const reward = parseFloat(a.reward)
				const rewardText = '$' + (Number.isFinite(reward) ? reward : 0).toLocaleString('en-US', {
					minimumFractionDigits: 2,
					maximumFractionDigits: 2
				})
				return [
					{ key: 'invited', label: this.content.stats[0], value: String(a.totalTeamCount ?? '--'), icon: 'staff', iconSize: 24, theme: 'purple' },
					{ key: 'valid',   label: this.content.stats[1], value: String(a.teamCount ?? '--'), icon: 'checkbox-filled', iconSize: 25, theme: 'green', tip: 'validRule', tipColor: 'var(--th-accent)' },
					{ key: 'reward',  label: this.content.stats[2], value: rewardText, icon: 'icon-meiyuan', customPrefix: 'iconfont', iconSize: 24, theme: 'gold', tip: 'rewardSettlement', tipColor: 'var(--th-home-jackpot-amount)' }
				]
			},
			shareText() {
				return `${this.content.heroTitle} ${this.inviteLinkText}`
			},
			treeHeroAvatar() {
				return '/static/userAvatar/avatar14.webp'
			},
			treeRatePills() {
				const labels = this.content.treeLevels || []
				const live = this.linkJumpLevels
				const fallback = this.content.treeRates || ['8%', '6%', '3%']
				return [0, 1, 2].map((i) => {
					const rate = live[i] ? this.rateText(live[i].commissionRate) : (fallback[i] || '')
					return `${labels[i] || ''} · ${rate}`
				})
			},
			treeRateNote() {
				if (this.linkJumpLevels.length && this.content.linkJump) {
					return this.content.linkJump.treeRateNote
				}
				return this.content.treeRateNote
			},
			treeGroups() {
				// 示意树：每支最多 2 个下级，保证三列宽度内不撑破边框
				const a = (n) => `/static/userAvatar/avatar${n}.webp`
				return [
					{
						parent: a(15),
						children: [
							{ avatar: a(18), children: [a(24)] },
							{ avatar: a(19), children: [a(25)] }
						]
					},
					{
						parent: a(16),
						children: [
							{ avatar: a(20), children: [a(26)] },
							{ avatar: a(21), children: [a(27)] }
						]
					},
					{
						parent: a(17),
						children: [
							{ avatar: a(22), children: [a(28)] },
							{ avatar: a(23), children: [] }
						]
					}
				]
			},
			shareChannels() {
				// 保留原有品牌彩色图标（自带圆底），只换外层容器为玻璃圆
				return [
					{ key: 'more', icon: '/static/platform/all.svg', label: this.content.shareMore },
					{ key: 'whatsapp', icon: '/static/platform/whatsapp.svg', label: 'WhatsApp' },
					{ key: 'telegram', icon: '/static/platform/telegram.svg', label: 'Telegram' },
					{ key: 'facebook', icon: '/static/platform/facebook.svg', label: 'Facebook' },
					{ key: 'x', icon: '/static/platform/x.svg', label: 'X' },
					{ key: 'instagram', icon: '/static/platform/ins.svg', label: 'Instagram' }
				]
			}
		},
		onLoad(options) {
			this.bootstrapInvite(options)
		},
		onShow() {
			this.syncInviteSession()
		},
		mounted() {
			this.bindInviteAuth()
			if (!this.embedded) return
			this.bootstrapInvite()
		},
		beforeUnmount() {
			this.unbindInviteAuth()
		},
		beforeDestroy() {
			this.unbindInviteAuth()
		},
		activated() {
			if (!this.embedded) return
			this.syncInviteSession()
		},
		methods: {
			bootstrapInvite(options) {
				preloadAgentRankIcons()
				if (options && TAB_KEYS.indexOf(options.tab) > -1) {
					this.currentTab = options.tab
				}
				this.userInfo = getAuthSession().userInfo || null
				this.pageUrl = this.getCurrentPageUrl()
				this.loadLinkJump()
				if (!isLoggedIn(getAuthSession())) {
					this.$nextTick(() => showLoginRequiredConfirm({
						mode: 'login',
						content: this.content.needLogin
					}))
					return
				}
				if (this.userId) this.loadAgentData()
			},
			//进度条内文案：未达标显示"还差N"，达标后显示 100%
			//星级 = 等级数：1 级 1 颗，依次递增；0 级（普通会员）不给星
			starsFor(level) {
				const n = Number(level)
				if (!Number.isFinite(n) || n < 1) return ''
				return '⭐'.repeat(n)
			},
			//进度条内的百分比：整数不带小数，非整数保留一位（65.1%）
			pctText(now, need) {
				const n = Number(now)
				const d = Number(need)
				if (!Number.isFinite(n) || !Number.isFinite(d) || d <= 0) return ''
				const p = Math.min(100, Math.max(0, (n / d) * 100))
				const rounded = Math.round(p * 10) / 10
				return (Number.isInteger(rounded) ? rounded : rounded.toFixed(1)) + '%'
			},
			//金额展示：$ + 千分位，去掉无意义小数
			fmtAmount(value) {
				const n = Number(value)
				if (!Number.isFinite(n)) return '--'
				return '$' + Math.round(n).toLocaleString('en-US')
			},
			onStatTipTap(item) {
				if (!item || !item.tip) return
				if (item.tip === 'validRule') {
					this.showStatTip(this.content.validRule, this.validRuleParams)
					return
				}
				this.showStatTip(this.content[item.tip])
			},
			showStatTip(copy, params) {
				if (!copy) return
				let content = String(copy.content || '')
				if (params) {
					Object.keys(params).forEach((key) => {
						content = content.split('{' + key + '}').join(params[key])
					})
				}
				uni.showModal({
					title: copy.title,
					content,
					showCancel: false,
					confirmText: copy.confirm
				})
			},
			bindInviteAuth() {
				this.unbindInviteAuth()
				this._offInviteAuth = onAppEvent(APP_EVENTS.AUTH_CHANGED, () => {
					this.syncInviteSession()
				})
			},
			unbindInviteAuth() {
				if (this._offInviteAuth) this._offInviteAuth()
				this._offInviteAuth = null
			},
			syncInviteSession() {
				this.userInfo = getAuthSession().userInfo || null
				if (this.userId) this.loadAgentData()
			},
			loadLinkJump() {
				queryLinkJump().then((data) => {
					this.linkJump = data || null
				}).catch(() => {})
			},
			fillTpl(tpl, map) {
				return String(tpl || '').replace(/\{(\w+)\}/g, (matched, name) => {
					return map[name] != null ? map[name] : matched
				})
			},
			// 文案里的编号（1、/ 2、/ 三、/ 3.）写法不统一，编号统一由渲染层徽章生成
			stripTitleNumber(title) {
				return String(title || '').replace(/^\s*[0-9０-９一二三四五六七八九十]+\s*[、.．:：]\s*/, '')
			},
			rateText(value) {
				const n = Number(value)
				if (!Number.isFinite(n)) return '--'
				const text = Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100)
				return text + '%'
			},
			loadAgentData() {
				// /user/agent/benefit 和 /user/agent/config 都没有 @PassToken
				if (!isLoggedIn(getAuthSession())) return
				getAgentBenefit().then((data) => {
					this.agentData = data || {}
				}).catch(() => {
					// 静默失败，保持 '--' 占位
				})
				getAgentConfig().then((data) => {
					this.agentConfig = data || {}
				}).catch(() => {
					// 静默失败，CTA 下方提示不展示
				})
			},
			onAgentCtaTap() {
				if (!this.ensureInviteReady()) return
				//已是代理（继续邀请）或未达标（还差N人）：闪烁上方邀请链接卡引导分享
				const check = this.agentUnlockCheck
				if (this.isAgent || !check || !check.ok) {
					this.flashInviteCard()
					return
				}
				if (this.applyingAgent) return
				this.applyingAgent = true
				applyAgent().then((data) => {
					const d = data || {}
					if (d.success) {
						uni.showToast({ title: this.agentContent.apply.success, icon: 'success' })
						this.loadAgentData()
						this.scrollPageToTop()
					} else {
						const msg = this.agentContent.apply.notEnough
							.replace('{valid}', d.teamCount != null ? d.teamCount : 0)
							.replace('{need}', d.needTeam != null ? d.needTeam : 0)
						uni.showToast({ title: msg, icon: 'none' })
					}
				}).catch(() => {
					// request 层已统一 toast
			}).finally(() => {
				this.applyingAgent = false
			})
		},
		// 滚回顶部并闪烁邀请链接卡片，提示用户继续邀请
			flashInviteCard() {
				if (this.lastScrollTop > 0) {
					this.scrollTopTarget = this.lastScrollTop
					this.$nextTick(() => {
						this.scrollTopTarget = 0
					})
				}
				this.inviteCardFlash = false
				this.$nextTick(() => {
					this.inviteCardFlash = true
				})
				clearTimeout(this._flashTimer)
				this._flashTimer = setTimeout(() => {
					this.inviteCardFlash = false
				}, 2600)
			},
			// 概览费率行 → 展开规则、闪烁并滚动到规则卡（原「佣金层级」tab 已并入概览）
			jumpToRules() {
				this.showAllRules = true
				this.rulesFlash = false
				this.$nextTick(() => {
					this.rulesFlash = true
				})
				clearTimeout(this._rulesFlashTimer)
				this._rulesFlashTimer = setTimeout(() => {
					this.rulesFlash = false
				}, 2600)
				this.$nextTick(() => {
					try {
						const container = document.querySelector('.content-scroll')
						const target = document.querySelector('.ag-block')
						if (!container || !target || typeof container.scrollTo !== 'function') return
						const top = target.getBoundingClientRect().top
							- container.getBoundingClientRect().top
							+ container.scrollTop
							- 12
						container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
					} catch (e) {}
				})
			},
			switchTab(key) {
				const nextIndex = TAB_KEYS.indexOf(key)
				if (nextIndex < 0) return

				const currentIndex = TAB_KEYS.indexOf(this.currentTab)
				if (this.currentTab === key) {
					this.scrollPageToTop()
					return
				}

				clearTimeout(this._scrollTopTimer)
				this.tabTransitionName = nextIndex > currentIndex
					? 'tab-slide-forward'
					: 'tab-slide-backward'
				this.tabScrollPending = true
				this.currentTab = key
			},
			onTabTransitionEnd() {
				if (!this.tabScrollPending) return
				this.tabScrollPending = false
				this.scrollPageToTop()
			},
			scrollPageToTop() {
				clearTimeout(this._scrollTopTimer)

				const startTop = Math.max(0, Number(this.lastScrollTop) || 0)
				if (startTop <= 1) {
					this.scrollTopTarget = 0
					return
				}

				const duration = 480
				const startTime = Date.now()
				const scrollFrame = () => {
					const progress = Math.min(1, (Date.now() - startTime) / duration)
					// 三次 ease-out：开始快速跟手，接近顶部时柔和减速。
					const eased = 1 - Math.pow(1 - progress, 3)
					this.scrollTopTarget = Math.round(startTop * (1 - eased))

					if (progress < 1) {
						this._scrollTopTimer = setTimeout(scrollFrame, 16)
					} else {
						this.scrollTopTarget = 0
					}
				}
				scrollFrame()
			},
			// tab 栏固定在滚动容器外常驻，这里只记录位置供 tab 切换恢复/回顶动画使用
			onScroll(e) {
				const top = (e && e.detail && e.detail.scrollTop) || 0
				this.lastScrollTop = top
			},
			getCurrentPageUrl() {
				// #ifdef H5
				if (typeof window !== 'undefined' && window.location && window.location.href) {
					return window.location.href
				}
				// #endif
				return siteConfig.name || 'OROV'
			},
			buildInviteLink() {
				if (!this.userId) return ''
				const source = String(this.pageUrl || '')
				if (/^https?:\/\//.test(source)) {
					try {
						const url = new URL(source)
						return `${url.origin}?inv=${encodeURIComponent(this.userId)}`
					} catch (error) {
						const origin = source.split('#')[0].split('?')[0].replace(/\/[^/]*$/, '')
						return `${origin}?inv=${encodeURIComponent(this.userId)}`
					}
				}
				return `${source}?inv=${encodeURIComponent(this.userId)}`
			},
			ensureInviteReady() {
				if (this.userId) return true
				uni.showToast({ title: this.content.needLogin, icon: 'none' })
				return false
			},
			copyInviteLink() {
				if (!this.ensureInviteReady()) return
				this.copyText(this.inviteLink)
			},
			copyText(text) {
				uni.setClipboardData({
					data: text,
					success: () => {
						uni.showToast({ title: this.content.copied, icon: 'success' })
					}
				})
			},
			openQrModal() {
				if (!this.ensureInviteReady()) return
				this.qrModalVisible = true
			},
			closeQrModal() {
				this.qrModalVisible = false
			},
			shareNative() {
				if (!this.ensureInviteReady()) return

				// #ifdef H5
				if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
					navigator.share({
						title: this.content.heroTitle,
						text: this.content.heroDesc,
						url: this.inviteLink
					}).catch(() => {
						// user cancelled — silently ignore
					})
					return
				}
				// #endif

				// #ifdef APP-PLUS
				uni.share({
					provider: 'system',
					type: 0,
					title: this.content.heroTitle,
					summary: this.shareText,
					href: this.inviteLink,
					fail: () => {
						this.copyInviteLink()
					}
				})
				return
				// #endif

				// Fallback: copy link
				this.copyInviteLink()
			},
			shareTo(key) {
				if (key === 'more') {
					this.openQrModal()
					return
				}
				if (!this.ensureInviteReady()) return
				const url = encodeURIComponent(this.inviteLink)
				const text = encodeURIComponent(this.content.sharePromo)
				let target = ''
				if (key === 'whatsapp') {
					target = `https://wa.me/?text=${text}%0A%0A${url}`
				} else if (key === 'telegram') {
					target = `https://telegram.me/share/url?url=${url}&text=${text}`
				} else if (key === 'facebook') {
					target = `https://www.facebook.com/sharer/sharer.php?u=${url}&t=${text}`
				} else if (key === 'x') {
					target = `https://x.com/intent/tweet?text=${text}&url=${url}`
				} else if (key === 'instagram') {
					// Instagram 无网页快捷发帖入口：复制“文案+链接”后打开 IG，用户粘贴发帖
					this.copyText(this.content.sharePromo + '\n' + this.inviteLink)
					target = 'https://www.instagram.com/'
				}
				if (target) this.openExternal(target)
			},
			openExternal(url) {
				// #ifdef H5
				window.open(url, '_blank')
				return
				// #endif
				// #ifdef APP-PLUS
				plus.runtime.openURL(url)
				// #endif
			}
		}
	}
</script>

<style scoped>
	/* ──────────────────────────────────────────────────────────────
	   agent.html 磨砂玻璃版式
	   设计令牌：card rgba(30,31,35,.72) + blur24 + 1px 白 .08
	   香槟 #86CCDA / 正文 #F4F5F7 / 次级 #8E929B / 弱化 #5E626B
	   尺寸统一用 px（不随视口 rpx 膨胀），页面最宽 480px
	   ────────────────────────────────────────────────────────────── */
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

	/* ─── Page shell ─────────────────────────────── */
	/*
		根节点只做「满视口 + 裁切」，不写 display:flex。
		嵌入式场景下根节点会同时命中 index.vue 的 .mobile-tab-surface（display:block），
		二者特异度相同(0,2,0)，而 index 的 chunk 样式表排在 invite 之后加载（vite 预加载
		顺序 27 vs 54），block 会赢：.content-scroll 的 flex:1 1 auto / height:auto 全部失效，
		scroll-view 被内容撑高、再被根节点 overflow:hidden 裁掉 —— 表现就是整页滚不动。
		flex 列统一放进内层 .ag-page-shell（首页同理放在 .app-shell 上）。
	*/
	.invite-page {
		position: relative;
		box-sizing: border-box;
		height: 100%;
		min-height: 0;
		background-color: #111214;
		background-image:
			radial-gradient(circle at 75% 82%, rgba(134, 204, 218, 0.18) 0%, transparent 45%),
			radial-gradient(circle at 20% 25%, rgba(120, 130, 150, 0.12) 0%, transparent 50%),
			linear-gradient(180deg, #16171A 0%, #0E0F11 100%);
		color: #F4F5F7;
		overflow: hidden;
	}

	/*
		页面壳高度是 --real-vh。这里压过旧的 min-height:100vh，
		避免文档被撑得比可视区域高、fixed 底栏漂移。
	*/
	html .invite-page.invite-page {
		height: 100%;
		min-height: 0;
	}

	/* 与首页 .app-shell 同构：flex 列 + 滚动容器吃剩余高度 */
	.ag-page-shell {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.page-bg {
		position: absolute;
		inset: 0;
		z-index: 0;
		background-color: #111214;
		background-image:
			radial-gradient(circle at 75% 82%, rgba(134, 204, 218, 0.18) 0%, transparent 45%),
			radial-gradient(circle at 20% 25%, rgba(120, 130, 150, 0.12) 0%, transparent 50%),
			linear-gradient(180deg, #16171A 0%, #0E0F11 100%);
		pointer-events: none;
		overflow: hidden;
	}

	/* 背景水印：右下角 OROV 雕塑感字样（agent.html .bg-watermark） */
	.ag-watermark {
		position: absolute;
		right: 10px;
		bottom: 78px;
		color: rgba(134, 204, 218, 0.07);
		font-size: 88px;
		font-weight: 900;
		font-style: italic;
		line-height: 1;
		letter-spacing: -4px;
		user-select: none;
	}

	/* ─── 顶部 tab：磨砂条 + 香槟底边 ─────────────── */
	.ag-tabs {
		position: relative;
		z-index: 12;
		flex-shrink: 0;
		box-sizing: border-box;
		width: 100%;
		padding: env(safe-area-inset-top) 8px 0;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
		background: rgba(17, 18, 20, 0.82);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
	}

	.ag-tabs-inner {
		display: flex;
		width: 100%;
		margin: 0 auto;
	}

	.ag-tab {
		position: relative;
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 46px;
	}

	.ag-tab.is-active::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: 22%;
		right: 22%;
		height: 2px;
		border-radius: 2px;
		background: #86CCDA;
		box-shadow: 0 0 8px rgba(134, 204, 218, 0.6);
	}

	.ag-tab-text {
		color: #8E929B;
		font-size: 14px;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
	}

	.ag-tab.is-active .ag-tab-text {
		color: #F4F5F7;
		font-weight: 700;
	}

	/* ─── 滚动区 / 卡片节奏 ─────────────────────── */
	/* 注意：不要加 z-index —— position+z-index 会创建层叠上下文，
	   把 tab 组件内部的 fixed 弹窗（z-index 999）困在里面，永远盖不住 z-index 12 的固定头部 */
	.content-scroll {
		position: relative;
		box-sizing: border-box;
		/* 高度交给外层 .ag-page-shell 的 flex 列：吃掉 tabs 之外的剩余空间。 */
		flex: 1 1 auto;
		height: auto;
		min-height: 0;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		overscroll-behavior-y: contain;
	}

	.page-content {
		position: relative;
		overflow: hidden;
		box-sizing: border-box;
		width: 100%;
		margin: 0 auto;
		padding: 16px 16px calc(96px + env(safe-area-inset-bottom));
	}

	.ag-content {
		display: flex;
		flex-direction: column;
	}

	.tab-slide-pane {
		display: flex;
		flex-direction: column;
		gap: 14px;
		width: 100%;
	}

	.bottom-pad {
		height: calc(12px + env(safe-area-inset-bottom));
	}

	/* ─── 通用磨砂卡（agent.html .glass-card） ───── */
	.ag-card {
		box-sizing: border-box;
		padding: 16px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 16px;
		background: rgba(30, 31, 35, 0.72);
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
		backdrop-filter: blur(24px) saturate(130%);
		-webkit-backdrop-filter: blur(24px) saturate(130%);
	}

	.ag-card.is-flashing {
		animation: agFlash 900ms ease;
	}

	@keyframes agFlash {
		0%, 100% { border-color: rgba(255, 255, 255, 0.08); }
		40% { border-color: rgba(134, 204, 218, 0.85); box-shadow: 0 0 0 2px rgba(134, 204, 218, 0.16); }
	}

	/* 卡片小标题：11px 大写字距（agent.html .card-label） */
	.ag-card-label {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 10px;
		color: #8E929B;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.8px;
		line-height: 1.2;
		text-transform: uppercase;
	}

	/* ─── ① 邀请链接 ─────────────────────────────── */
	.ag-link-box {
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		padding: 5px 5px 5px 12px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 11px;
		background: rgba(0, 0, 0, 0.25);
	}

	.ag-link-url {
		flex: 1;
		min-width: 0;
		margin-right: 10px;
		color: rgba(244, 245, 247, 0.9);
		font-size: 13px;
		font-weight: 500;
		line-height: 1.3;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.ag-copy {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		gap: 5px;
		height: 34px;
		padding: 0 14px;
		border-radius: 8px;
		background: linear-gradient(180deg, #9ED8E4 0%, #77A7CA 100%);
	}

	.ag-copy-ico {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 13px;
		height: 13px;
		color: #111315;
	}

	.ag-copy-ico :deep(svg) {
		display: block;
		width: 13px;
		height: 13px;
	}

	.ag-copy-text {
		color: #111315;
		font-size: 12.5px;
		font-weight: 700;
		line-height: 1;
		white-space: nowrap;
	}

	.ag-note {
		display: block;
		margin-top: 10px;
		color: #8E929B;
		font-size: 11.5px;
		line-height: 1.4;
	}

	/* 单色社交按钮：40px 玻璃圆 + 白色线性图标 */
	.ag-social-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 6px;
		max-width: 360px;
		margin-top: 14px;
	}

	.ag-social-btn {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border: 0 none;
		border-radius: 50%;
		background: transparent;
		transition: transform 0.18s ease, opacity 0.18s ease;
	}

	.ag-social-btn:active {
		transform: scale(0.9);
		opacity: 0.82;
	}

	.ag-social-ico {
		display: block;
		width: 38px;
		height: 38px;
		border-radius: 50%;
	}

	/* ─── ② 数据三格 ─────────────────────────────── */
	.ag-stats {
		display: flex;
		gap: 8px;
	}

	.ag-stat {
		position: relative;
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		padding: 12px 6px;
		border-radius: 11px;
		background: rgba(255, 255, 255, 0.03);
	}

	.ag-stat-num {
		max-width: 100%;
		color: #F4F5F7;
		font-size: 19px;
		font-weight: 800;
		line-height: 1.1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.ag-stat-num.is-gold {
		color: #86CCDA;
	}

	.ag-stat-label {
		color: #8E929B;
		font-size: 11.5px;
		font-weight: 500;
		line-height: 1.3;
		text-align: center;
	}

	/* 规则说明入口：右上角弱化问号，不抢主视觉 */
	.ag-stat-help {
		position: absolute;
		top: 4px;
		right: 4px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 14px;
		height: 14px;
		color: rgba(130, 224, 242, 0.7);
	}

	.ag-stat-help :deep(svg) {
		display: block;
		width: 13px;
		height: 13px;
	}

	/* ─── ③ 佣金层级 ─────────────────────────────── */
	.ag-promo-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 14px;
	}

	.ag-promo-copy {
		flex: 1;
		min-width: 0;
	}

	.ag-eyebrow {
		display: block;
		margin-bottom: 4px;
		color: #86CCDA;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.6px;
		line-height: 1.3;
		text-transform: uppercase;
	}

	.ag-promo-title {
		display: block;
		margin-bottom: 6px;
		color: #F4F5F7;
		font-size: 18px;
		font-weight: 800;
		line-height: 1.25;
	}

	.ag-promo-desc {
		display: block;
		color: #8E929B;
		font-size: 12.5px;
		line-height: 1.45;
	}

	.ag-medal {
		flex-shrink: 0;
		display: block;
		width: 54px;
		height: 54px;
	}

	.ag-tier-list {
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 12px;
		background: rgba(0, 0, 0, 0.22);
		overflow: hidden;
	}

	.ag-tier-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 13px 14px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
	}

	.ag-tier-row:last-child {
		border-bottom: 0 none;
	}

	.ag-tier-text {
		flex: 1;
		min-width: 0;
		color: #F4F5F7;
		font-size: 13px;
		font-weight: 500;
		line-height: 1.35;
	}

	.ag-tier-lv {
		color: #86CCDA;
		font-weight: 700;
	}

	.ag-tier-dot {
		margin: 0 4px;
		color: rgba(142, 146, 155, 0.9);
	}

	.ag-tier-end {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.ag-rate-pill {
		padding: 4px 9px;
		border: 1px solid rgba(134, 204, 218, 0.28);
		border-radius: 6px;
		background: rgba(134, 204, 218, 0.14);
		color: #86CCDA;
		font-size: 12px;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
	}

	.ag-tier-go {
		color: rgba(142, 146, 155, 0.8);
		font-size: 15px;
		line-height: 1;
	}

	.ag-tier-empty {
		padding: 18px 0;
		color: #5E626B;
		font-size: 12.5px;
		text-align: center;
	}

	.ag-footnote {
		display: block;
		margin-top: 12px;
		color: #5E626B;
		font-size: 11.5px;
		line-height: 1.4;
	}

	/* 次要操作：玻璃描边按钮，不与上方金色复制按钮抢主次 */
	.ag-cta {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 40px;
		margin-top: 12px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.05);
	}

	.ag-cta-text {
		color: #F4F5F7;
		font-size: 13px;
		font-weight: 700;
		line-height: 1;
	}

	/* ─── ④ 规则 ─────────────────────────────────── */
	.ag-rule-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.ag-rule {
		display: flex;
		align-items: flex-start;
		gap: 8px;
	}

	.ag-rule-idx {
		flex-shrink: 0;
		width: 6px;
		height: 6px;
		margin-top: 7px;
		border-radius: 50%;
		background: rgba(134, 204, 218, 0.55);
		font-size: 0;
		line-height: 0;
		overflow: hidden;
	}

	.ag-rule-text {
		flex: 1;
		color: rgba(244, 245, 247, 0.78);
		font-size: 12.5px;
		font-weight: 500;
		line-height: 1.5;
	}

	.ag-more {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		margin-top: 12px;
		padding: 10px 0;
		border: 1px dashed rgba(255, 255, 255, 0.1);
		border-radius: 10px;
	}

	.ag-more-text {
		color: #86CCDA;
		font-size: 12px;
		font-weight: 600;
	}

	.ag-more-arrow {
		color: rgba(134, 204, 218, 0.7);
		font-size: 10px;
		line-height: 1;
	}

	/* 活动规则描述（有活动配置时替换规则列表） */
	.ag-desc-lead {
		display: block;
		margin-bottom: 12px;
		color: #86CCDA;
		font-size: 13px;
		font-weight: 700;
		line-height: 1.45;
	}

	.ag-desc-section {
		margin-top: 10px;
		padding: 12px 14px;
		box-sizing: border-box;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 12px;
		background: rgba(0, 0, 0, 0.22);
	}

	.ag-desc-head {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.ag-desc-num {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 17px;
		height: 17px;
		border-radius: 6px;
		background: rgba(134, 204, 218, 0.14);
		color: #86CCDA;
		font-size: 11px;
		font-weight: 700;
		line-height: 1;
	}

	.ag-desc-head-text {
		color: #F4F5F7;
		font-size: 13px;
		font-weight: 700;
		line-height: 1.4;
	}

	.ag-desc-section-body {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-top: 8px;
	}

	.ag-desc-body {
		display: block;
		color: rgba(244, 245, 247, 0.72);
		font-size: 12.5px;
		font-weight: 500;
		line-height: 1.5;
	}

	/* 有效用户门槛行：香槟弱底，突出两个硬性数字 */
	.ag-desc-line-chip {
		align-self: flex-start;
		max-width: 100%;
		padding: 7px 10px;
		box-sizing: border-box;
		border-radius: 8px;
		background: rgba(134, 204, 218, 0.1);
	}

	.ag-desc-line-text {
		color: #86CCDA;
		font-size: 12px;
		font-weight: 700;
		line-height: 1.4;
	}

	.ag-desc-point {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding-left: 10px;
		border-left: 2px solid rgba(134, 204, 218, 0.2);
	}

	.ag-desc-point.is-plain {
		padding-left: 0;
		border-left: none;
	}

	.ag-desc-label {
		color: rgba(134, 204, 218, 0.95);
		font-size: 12px;
		font-weight: 700;
		line-height: 1.4;
	}

	.ag-desc-point:not(.is-plain) .ag-desc-body {
		color: rgba(244, 245, 247, 0.6);
	}

	.ag-desc-formula {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 8px;
		padding: 8px 10px;
		border-radius: 8px;
		background: rgba(134, 204, 218, 0.1);
	}

	.ag-desc-formula-label {
		color: #86CCDA;
		font-size: 12px;
		font-weight: 700;
		line-height: 1.4;
	}

	.ag-desc-formula-body {
		color: #F4F5F7;
		font-size: 12px;
		font-weight: 700;
		line-height: 1.4;
	}

	/* ─── 关系树 ─────────────────────────────────── */
	.ag-tree-rates {
		display: flex;
		gap: 6px;
		margin-top: 14px;
		padding: 4px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		background: rgba(0, 0, 0, 0.22);
	}

	.ag-tree-pill {
		flex: 1 1 0;
		min-width: 0;
		padding: 7px 4px;
		border-radius: 8px;
		background: rgba(134, 204, 218, 0.08);
		color: #86CCDA;
		font-size: 11.5px;
		font-weight: 700;
		line-height: 1.2;
		text-align: center;
		white-space: nowrap;
	}

	/*
		关系树布局约束（不缩放、不裁切）：
		- 三列均分宽度
		- 每列二级最多 2 个，头像用 % 限在列宽内
	*/
	.ag-tree {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		margin-top: 14px;
		padding-top: 4px;
		overflow: visible;
	}

	.ag-tree-board {
		width: 100%;
		overflow: visible;
	}

	.ag-tree-board-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}

	.ag-tree-hero {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: center;
		padding-top: 14px;
	}

	.ag-tree-person {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}

	.ag-tree-crown {
		position: absolute;
		top: -14px;
		left: 50%;
		z-index: 2;
		transform: translateX(-50%);
		color: #86CCDA;
		font-size: 16px;
		line-height: 1;
	}

	.ag-tree-orb {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1.5px solid rgba(134, 204, 218, 0.5);
		border-radius: 50%;
		background:
			radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.16), transparent 45%),
			#14151a;
		box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45);
		overflow: hidden;
	}

	.ag-tree-face {
		width: 100%;
		height: 100%;
	}

	.ag-tree-base {
		width: 70%;
		max-width: 50px;
		height: 2px;
		margin-top: -1px;
		border-radius: 999px;
		background: linear-gradient(90deg, transparent, rgba(134, 204, 218, 0.75), transparent);
	}

	.ag-tree-person.is-hero {
		width: auto;
	}

	.ag-tree-person.is-hero .ag-tree-orb {
		width: 56px;
		height: 56px;
		border-color: rgba(134, 204, 218, 0.75);
		box-shadow:
			0 0 0 3px rgba(134, 204, 218, 0.12),
			0 6px 16px rgba(134, 204, 218, 0.2);
	}

	.ag-tree-person.is-hero .ag-tree-base {
		width: 48px;
		max-width: none;
		height: 3px;
		background: linear-gradient(90deg, rgba(134, 204, 218, 0.15), #86CCDA, rgba(134, 204, 218, 0.15));
	}

	/* 尺寸按「三列 × 每列两下级」算死，保证不顶破边框 */
	.ag-tree-person.is-l1 .ag-tree-orb {
		width: 48px;
		height: 48px;
	}

	.ag-tree-person.is-l2 .ag-tree-orb {
		width: 39px;
		height: 39px;
	}

	.ag-tree-person.is-l3 .ag-tree-orb {
		width: 30px;
		height: 30px;
	}

	.tree-node {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
	}

	.tree-children {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		width: 100%;
		padding-top: 6px;
	}

	.tree-children::before {
		content: '';
		position: absolute;
		top: 0;
		left: 50%;
		width: 1.5px;
		height: 6px;
		margin-left: -0.75px;
		background: rgba(134, 204, 218, 0.45);
	}

	.tree-children.is-root {
		justify-content: space-between;
		padding-top: 7px;
	}

	.tree-children.is-root::before {
		height: 7px;
	}

	.tree-children.is-root > .tree-node {
		flex: 1 1 0;
		width: 0;
		min-width: 0;
		padding: 7px 2px 0;
	}

	.tree-children.is-l2-row {
		justify-content: space-between;
		padding-top: 6px;
	}

	.tree-children.is-l2-row > .tree-node {
		flex: 1 1 0;
		width: 0;
		min-width: 0;
		padding: 6px 1px 0;
	}

	.tree-children.is-l3-row {
		justify-content: center;
		padding-top: 5px;
	}

	.tree-children.is-l3-row > .tree-node {
		flex: 0 1 auto;
		width: 100%;
		padding: 5px 0 0;
	}

	.tree-children > .tree-node::before,
	.tree-children > .tree-node::after {
		content: '';
		position: absolute;
		top: 0;
		height: 6px;
		border-top: 1.5px solid rgba(134, 204, 218, 0.45);
	}

	.tree-children.is-root > .tree-node::before,
	.tree-children.is-root > .tree-node::after,
	.tree-children.is-l2-row > .tree-node::before,
	.tree-children.is-l2-row > .tree-node::after {
		height: 7px;
	}

	.tree-children.is-l3-row > .tree-node::before,
	.tree-children.is-l3-row > .tree-node::after {
		height: 5px;
	}

	.tree-children > .tree-node::before {
		left: 0;
		width: 50%;
	}

	.tree-children > .tree-node::after {
		left: 50%;
		width: calc(50% + 1px);
		border-left: 1.5px solid rgba(134, 204, 218, 0.45);
		transform: translateX(-1px);
	}

	.tree-children > .tree-node:first-child::before {
		border: 0 none;
	}

	.tree-children > .tree-node:last-child::after {
		border: 0 none;
	}

	.tree-children > .tree-node:last-child::before {
		left: auto;
		right: 50%;
		width: calc(50% + 1px);
		border-top: 1.5px solid rgba(134, 204, 218, 0.45);
		border-right: 1.5px solid rgba(134, 204, 218, 0.45);
		border-radius: 0 6px 0 0;
		transform: translateX(1px);
	}

	.tree-children > .tree-node:first-child::after {
		border-radius: 6px 0 0 0;
	}

	.tree-children > .tree-node:only-child {
		padding-top: 0;
	}

	.tree-children > .tree-node:only-child::before,
	.tree-children > .tree-node:only-child::after {
		display: none;
	}

	.tree-rate-note {
		position: relative;
		z-index: 1;
		margin-top: 12px;
		padding: 0 2px;
		color: #5E626B;
		font-size: 11px;
		line-height: 1.5;
		text-align: center;
	}

	/* ─── tab 切换动画 ───────────────────────────── */
	.tab-slide-forward-enter-active,
	.tab-slide-forward-leave-active,
	.tab-slide-backward-enter-active,
	.tab-slide-backward-leave-active {
		transition:
			transform 320ms cubic-bezier(0.22, 0.72, 0.22, 1),
			opacity 220ms ease;
	}

	.tab-slide-forward-leave-active,
	.tab-slide-backward-leave-active {
		position: absolute;
		left: 16px;
		right: 16px;
		width: auto;
	}

	.tab-slide-forward-enter,
	.tab-slide-forward-enter-from {
		opacity: 0;
		transform: translate3d(22%, 0, 0);
	}

	.tab-slide-forward-leave-to {
		opacity: 0;
		transform: translate3d(-22%, 0, 0);
	}

	.tab-slide-backward-enter,
	.tab-slide-backward-enter-from {
		opacity: 0;
		transform: translate3d(-22%, 0, 0);
	}

	.tab-slide-backward-leave-to {
		opacity: 0;
		transform: translate3d(22%, 0, 0);
	}

	/* 嵌入式：无页头，tab 贴顶并吃掉安全区 */
	.invite-page.is-embedded .ag-tabs {
		padding-top: env(safe-area-inset-top);
	}

	/* 窄屏（≤360px）：缩小社交按钮与外边距，保证 6 个图标一行 */
	@media screen and (max-width: 360px) {
		.page-content {
			padding-left: 12px;
			padding-right: 12px;
		}

		.ag-social-btn {
			width: 36px;
			height: 36px;
		}

		.ag-social-ico {
			width: 15px;
			height: 15px;
		}

		.ag-promo-title {
			font-size: 17px;
		}
	}
</style>
