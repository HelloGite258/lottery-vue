<template>
	<view :class="['invite-page', 'ag-shell', { 'is-embedded': embedded }]">
		<view class="page-bg"></view>

		<!-- 内层 flex 壳：与首页 .app-shell 同构。
		     flex 列不能写在根节点上 —— 根节点同时挂着 index.vue 的 .mobile-tab-surface
		     （display:block），两条规则特异度相同而 index 的样式表后加载，会把 flex 覆盖成 block，
		     .content-scroll 的 height:auto + flex:1 1 auto 随即全部失效。 -->
		<view class="ag-page-shell">
			<!-- Tabs：等分底边高亮，不再用旧圆角 tab -->
			<view class="ag-tabs">
				<view
					v-for="tab in tabList"
					:key="tab.key"
					:class="['ag-tab', { 'is-active': currentTab === tab.key }]"
					@tap="switchTab(tab.key)"
				>
					<text class="ag-tab-text">{{ tab.label }}</text>
				</view>
			</view>

			<scroll-view scroll-y class="content-scroll" :scroll-top="scrollTopTarget" :scroll-with-animation="false" @scroll="onScroll">
				<view class="page-content ag-content">
					<transition :name="tabTransitionName" @after-enter="onTabTransitionEnd">
						<view :key="currentTab" class="tab-slide-pane">

					<template v-if="currentTab === 'overview'">

					<!-- 邀请链接：通栏工具条 -->
					<view :class="['ag-invite', { 'is-flashing': inviteCardFlash }]">
						<text class="ag-kicker">{{ content.inviteLink }}</text>
						<view class="ag-invite-bar">
							<text class="ag-invite-url">{{ inviteLinkText }}</text>
							<button class="ag-invite-copy" @tap="copyInviteLink">
								<text>{{ content.copyLink }}</text>
							</button>
						</view>
						<text v-if="!userId" class="ag-tip">{{ content.loginTip }}</text>
						<view class="ag-share-rail">
							<view
								v-for="ch in shareChannels"
								:key="ch.key"
								class="ag-share-item"
								@tap="shareTo(ch.key)"
							>
								<image class="ag-share-img" :src="ch.icon" mode="aspectFit"></image>
							</view>
						</view>
					</view>

					<!-- 数据：横向指标条，去掉光球卡片 -->
					<view class="ag-metrics">
						<view v-for="(item, index) in stats" :key="item.key" class="ag-metric">
							<view v-if="item.tip" class="ag-metric-help" @tap.stop="onStatTipTap(item)">
								<uni-icons type="help" :size="18" color="rgba(246,217,138,0.7)"></uni-icons>
							</view>
							<text class="ag-metric-value">{{ item.value }}</text>
							<text class="ag-metric-label">{{ item.label }}</text>
							<view v-if="index < stats.length - 1" class="ag-metric-split"></view>
						</view>
					</view>

					<!-- 三级流水佣金：按活动配置展示，不走星级升级 -->
					<view class="ag-program">
						<view class="ag-program-top">
							<view class="ag-program-copy">
								<text class="ag-kicker">{{ tierCopy.title }}</text>
								<text class="ag-program-title">{{ linkJumpTitle }}</text>
								<text class="ag-program-desc">{{ tierCopy.subtitle }}</text>
							</view>
							<image class="ag-program-art" src="/static/invite/rank-3-stars.webp" mode="aspectFit"></image>
						</view>

						<view v-if="!overviewTiers.length" class="ag-tip">{{ tierCopy.empty }}</view>
						<view class="ag-link-rows">
							<view v-for="row in overviewTiers" :key="row.level" class="ag-link-row" @tap="jumpToRules">
								<text class="ag-link-row-text">{{ row.text }}</text>
								<view class="ag-link-row-end">
									<text class="ag-link-row-rate">{{ row.rate }}</text>
									<text class="ag-link-row-go">›</text>
								</view>
							</view>
						</view>
						<text v-if="overviewValidText" class="ag-tip">{{ overviewValidText }}</text>

						<button class="ag-cta" @tap="flashInviteCard">
							<text class="ag-cta-text">{{ agentContent.apply.keepInviting }}</text>
						</button>
					</view>

					<!-- 规则 + 关系树 -->
					<view :class="['ag-block', { 'is-flashing': rulesFlash }]">
						<text v-if="!activityDesc" class="ag-kicker">{{ content.rulesTitle }}</text>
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
							<view v-if="activityDesc.sections.length > 2" class="ag-rules-toggle" @tap="showAllRules = !showAllRules">
								<text class="ag-rules-toggle-text">{{ showAllRules ? agentContent.overview.rulesLess : agentContent.overview.rulesMore }}</text>
								<text class="ag-rules-toggle-arrow">{{ showAllRules ? '▴' : '▾' }}</text>
							</view>
						</template>
						<template v-else>
							<view class="ag-rule-list">
								<view v-for="(rule, ri) in displayRulesShown" :key="ri" class="ag-rule">
									<text class="ag-rule-idx">{{ ri + 1 }}</text>
									<text class="ag-rule-text">{{ rule }}</text>
								</view>
							</view>
							<view v-if="displayRules.length > rulesCollapsedCount" class="ag-rules-toggle" @tap="showAllRules = !showAllRules">
								<text class="ag-rules-toggle-text">{{ showAllRules ? agentContent.overview.rulesLess : agentContent.overview.rulesMore }}</text>
								<text class="ag-rules-toggle-arrow">{{ showAllRules ? '▴' : '▾' }}</text>
							</view>
						</template>
						<view class="ag-tree">
							<view class="ag-tree-rates">
								<view class="ag-tree-pill">{{ treeRatePills[0] }}</view>
								<view class="ag-tree-pill">{{ treeRatePills[1] }}</view>
								<view class="ag-tree-pill">{{ treeRatePills[2] }}</view>
							</view>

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
					return {
						level: n,
						rate: this.rateText(level.commissionRate),
						text: this.fillTpl(tpl, {
							level: n,
							team: level.teamCount,
							valid: level.validCount
						})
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
				return siteConfig.name || 'F78'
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

<style>
	page {
		background: transparent;
	}

	html .invite-page.invite-page,
	html .invite-page.invite-page .page-bg,
	html[data-theme='light'] .invite-page.invite-page,
	html[data-theme='light'] .invite-page.invite-page .page-bg {
		background-color: #0a0a0a !important;
		background-image: url('/static/beijn/wede.jpg') !important;
		background-repeat: no-repeat !important;
		background-position: center bottom !important;
		background-size: cover !important;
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
		background: #0a0a0a url('/static/beijn/wede.jpg') center bottom / cover no-repeat;
		color: var(--th-tx-strong);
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
		background-color: #0a0a0a;
		background-image: url('/static/beijn/wede.jpg');
		background-repeat: no-repeat;
		background-position: center bottom;
		background-size: cover;
		pointer-events: none;
	}

	/* ─── Embedded：无页头，tab 贴顶并吃掉安全区 ─── */
	.invite-page.is-embedded .ag-tabs {
		top: 0;
		padding-top: env(safe-area-inset-top);
	}

	.invite-page.is-embedded .page-content {
		padding-top: 24rpx;
		padding-bottom: calc(208rpx + env(safe-area-inset-bottom));
	}

	/* ─── 新代理壳：等分底边 tab ─── */
	.ag-tabs {
		position: relative;
		flex-shrink: 0;
		left: 0;
		right: 0;
		top: 0;
		z-index: 12;
		display: flex;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		padding: env(safe-area-inset-top) 20rpx 0;
		border-bottom: 1rpx solid rgba(212, 175, 55, 0.22);
		background: rgba(8, 8, 8, 0.92);
		backdrop-filter: blur(12px);
	}

	.ag-tab {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 72rpx;
		border-bottom: 3rpx solid transparent;
	}

	.ag-tab.is-active {
		border-bottom-color: #d4af37;
	}

	.ag-tab-text {
		color: rgba(255, 255, 255, 0.45);
		font-size: 24rpx;
		font-weight: 700;
		white-space: nowrap;
	}

	.ag-tab.is-active .ag-tab-text {
		color: #f6d98a;
		font-weight: 850;
	}

	.ag-content {
		display: flex;
		flex-direction: column;
		gap: 22rpx;
	}

	.ag-kicker {
		display: block;
		margin-bottom: 14rpx;
		color: rgba(246, 217, 138, 0.72);
		font-size: 20rpx;
		font-weight: 700;
		letter-spacing: 2rpx;
		line-height: 1;
		text-transform: uppercase;
	}

	.ag-invite,
	.ag-program,
	.ag-block {
		box-sizing: border-box;
		padding: 28rpx 24rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 14rpx;
		background: rgba(10, 10, 10, 0.88);
	}

	.ag-invite.is-flashing,
	.ag-block.is-flashing {
		animation: agFlash 900ms ease;
	}

	@keyframes agFlash {
		0%, 100% { border-color: rgba(212, 175, 55, 0.28); }
		40% { border-color: #f6d98a; box-shadow: 0 0 0 2rpx rgba(246, 217, 138, 0.25); }
	}

	.ag-invite-bar {
		display: flex;
		align-items: center;
		gap: 12rpx;
		padding: 16rpx 16rpx 16rpx 20rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.35);
		border-radius: 10rpx;
		background: #12100c;
	}

	.ag-invite-url {
		flex: 1;
		min-width: 0;
		color: rgba(255, 255, 255, 0.82);
		font-size: 22rpx;
		font-weight: 650;
		line-height: 1.35;
		word-break: break-all;
	}

	.ag-invite-copy {
		flex-shrink: 0;
		height: 56rpx;
		padding: 0 22rpx;
		border: 0;
		border-radius: 8rpx;
		background: #d4af37;
		color: #1a1408;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 56rpx;
	}

	.ag-tip {
		display: block;
		margin-top: 14rpx;
		color: rgba(246, 217, 138, 0.75);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.4;
	}

	.ag-tip--row {
		margin-top: 16rpx;
	}

	.ag-share-rail {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
		margin-top: 22rpx;
		padding: 14rpx 18rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 999rpx;
		background: rgba(212, 175, 55, 0.06);
	}

	.ag-share-item {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56rpx;
		height: 56rpx;
	}

	.ag-share-img {
		width: 44rpx;
		height: 44rpx;
	}

	.ag-metrics {
		display: flex;
		align-items: stretch;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 14rpx;
		background: rgba(10, 10, 10, 0.88);
		overflow: hidden;
	}

	.ag-metric {
		position: relative;
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		padding: 28rpx 12rpx;
	}

	.ag-metric-help {
		position: absolute;
		top: 10rpx;
		right: 10rpx;
	}

	.ag-metric-value {
		color: #f6d98a;
		font-size: 36rpx;
		font-weight: 900;
		line-height: 1;
	}

	.ag-metric-label {
		color: rgba(255, 255, 255, 0.55);
		font-size: 20rpx;
		font-weight: 650;
		line-height: 1.2;
		text-align: center;
	}

	.ag-metric-split {
		position: absolute;
		top: 22rpx;
		bottom: 22rpx;
		right: 0;
		width: 1rpx;
		background: rgba(212, 175, 55, 0.22);
	}

	.ag-program-top {
		display: flex;
		align-items: flex-start;
		gap: 16rpx;
	}

	.ag-program-copy {
		flex: 1;
		min-width: 0;
	}

	.ag-program-title {
		display: block;
		color: #ffffff;
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.4;
	}

	.ag-program-badge {
		display: inline-block;
		margin-bottom: 8rpx;
		padding: 8rpx 16rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.45);
		border-radius: 8rpx;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 800;
	}

	.ag-program-desc {
		display: block;
		margin-top: 14rpx;
		color: rgba(255, 255, 255, 0.62);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.65;
	}

	.ag-program-art {
		width: 140rpx;
		height: 140rpx;
		flex-shrink: 0;
	}

	.ag-link-rows {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		/* 与卡片内 tip/CTA 的 24rpx 节奏保持一致 */
		margin-top: 24rpx;
	}

	/* 卡片内提示行与上方内容的间距也统一到 24rpx */
	.ag-program .ag-tip {
		margin-top: 24rpx;
	}

	.ag-link-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 18rpx 20rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 10rpx;
		background: #12100c;
	}

	.ag-link-row-text {
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.5;
	}

	.ag-link-row-go {
		color: rgba(246, 217, 138, 0.55);
		font-size: 32rpx;
		line-height: 1;
	}

	.ag-link-row-end {
		display: flex;
		align-items: center;
		gap: 10rpx;
		flex-shrink: 0;
	}

	.ag-link-row-rate {
		color: #f6d98a;
		font-size: 24rpx;
		font-weight: 850;
	}

	.ag-rules-toggle {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		margin-top: 18rpx;
		padding: 14rpx 0;
		border-radius: 10rpx;
		border: 1rpx dashed rgba(212, 175, 55, 0.35);
	}

	.ag-rules-toggle-text {
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 750;
	}

	.ag-rules-toggle-arrow {
		color: rgba(246, 217, 138, 0.7);
		font-size: 20rpx;
		line-height: 1;
	}

	.ag-level-board {
		display: flex;
		gap: 12rpx;
		margin-top: 22rpx;
	}

	.ag-level-cell {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		padding: 18rpx 16rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.28);
		border-radius: 10rpx;
		background: #12100c;
	}

	.ag-level-label {
		color: rgba(255, 255, 255, 0.5);
		font-size: 20rpx;
		font-weight: 650;
	}

	.ag-level-value {
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 850;
	}

	.ag-level-value.is-next {
		color: rgba(246, 217, 138, 0.78);
	}

	.ag-perk-list {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		margin-top: 20rpx;
	}

	.ag-perk-item {
		color: rgba(255, 255, 255, 0.78);
		font-size: 24rpx;
		font-weight: 650;
		line-height: 1.4;
		padding-left: 22rpx;
		border-left: 3rpx solid #d4af37;
	}

	.ag-progress {
		margin-top: 18rpx;
		padding-top: 16rpx;
		border-top: 1rpx solid rgba(255, 255, 255, 0.08);
	}

	.ag-progress-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16rpx;
	}

	.ag-progress-titles {
		flex: 1;
		min-width: 0;
	}

	.ag-progress-nums {
		flex-shrink: 0;
		text-align: right;
	}

	.ag-progress-title {
		display: block;
		color: #ffffff;
		font-size: 24rpx;
		font-weight: 800;
	}

	.ag-progress-sub {
		display: block;
		margin-top: 4rpx;
		color: rgba(255, 255, 255, 0.45);
		font-size: 20rpx;
	}

	.ag-progress-count {
		display: block;
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 850;
		text-align: right;
	}

	.ag-progress-note {
		display: block;
		margin-top: 4rpx;
		color: rgba(255, 255, 255, 0.45);
		font-size: 18rpx;
		text-align: right;
	}

	.ag-progress-track {
		height: 8rpx;
		margin-top: 14rpx;
		border-radius: 999rpx;
		background: rgba(255, 255, 255, 0.1);
		overflow: hidden;
	}

	.ag-progress-fill {
		height: 100%;
		border-radius: 999rpx;
		background: #d4af37;
	}

	.ag-progress.is-pending .ag-progress-fill {
		background: rgba(246, 217, 138, 0.45);
	}

	.ag-cta {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 88rpx;
		margin-top: 24rpx;
		border: 0;
		border-radius: 12rpx;
		background: #d4af37;
	}

	.ag-cta-text {
		color: #1a1408;
		font-size: 28rpx;
		font-weight: 850;
	}

	.ag-rule-list {
		display: flex;
		flex-direction: column;
		gap: 20rpx;
	}

	.ag-rule {
		display: flex;
		align-items: flex-start;
		gap: 14rpx;
	}

	.ag-rule-idx {
		flex-shrink: 0;
		width: 36rpx;
		height: 36rpx;
		border-radius: 8rpx;
		background: rgba(212, 175, 55, 0.18);
		color: #f6d98a;
		font-size: 20rpx;
		font-weight: 850;
		line-height: 36rpx;
		text-align: center;
	}

	.ag-rule-text {
		flex: 1;
		color: rgba(255, 255, 255, 0.78);
		font-size: 22rpx;
		font-weight: 650;
		line-height: 1.65;
	}

	.ag-desc-title,
	.ag-desc-lead {
		display: block;
		color: #f6d98a;
		font-weight: 900;
		line-height: 1.45;
	}

	.ag-desc-title {
		margin-bottom: 12rpx;
		font-size: 28rpx;
	}

	.ag-desc-lead {
		display: block;
		padding-bottom: 16rpx;
		border-bottom: 1rpx solid rgba(246, 217, 138, 0.16);
		color: #f6d98a;
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1.45;
	}

	.ag-desc-section {
		margin-top: 18rpx;
		padding: 18rpx 20rpx;
		box-sizing: border-box;
		border: 1rpx solid rgba(246, 217, 138, 0.14);
		border-radius: 16rpx;
		background: rgba(255, 255, 255, 0.025);
	}

	.ag-desc-head {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.ag-desc-num {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 34rpx;
		height: 34rpx;
		border-radius: 10rpx;
		background: linear-gradient(180deg, rgba(246, 217, 138, 0.24) 0%, rgba(246, 217, 138, 0.1) 100%);
		color: #f6d98a;
		font-size: 21rpx;
		font-weight: 900;
		line-height: 1;
	}

	.ag-desc-head-text {
		color: #f6d98a;
		font-size: 25rpx;
		font-weight: 900;
		line-height: 1.4;
	}

	.ag-desc-section-body {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		margin-top: 12rpx;
	}

	.ag-desc-body {
		display: block;
		color: rgba(255, 255, 255, 0.78);
		font-size: 22rpx;
		font-weight: 600;
		line-height: 1.6;
	}

	/* 有效用户门槛行：弱金底胶囊，突出两个硬性数字条件 */
	.ag-desc-line-chip {
		align-self: flex-start;
		max-width: 100%;
		padding: 10rpx 18rpx;
		box-sizing: border-box;
		border-radius: 12rpx;
		background: rgba(246, 217, 138, 0.08);
	}

	.ag-desc-line-text {
		color: rgba(246, 217, 138, 0.92);
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.5;
	}

	.ag-desc-point {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		padding-left: 20rpx;
		border-left: 3rpx solid rgba(246, 217, 138, 0.22);
	}

	.ag-desc-point.is-plain {
		padding-left: 0;
		border-left: none;
	}

	.ag-desc-label {
		color: rgba(246, 217, 138, 0.95);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1.4;
	}

	.ag-desc-point:not(.is-plain) .ag-desc-body {
		color: rgba(255, 255, 255, 0.66);
	}

	/* 计算公式：整条弱金底高亮 */
	.ag-desc-formula {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 6rpx 12rpx;
		padding: 12rpx 16rpx;
		border-radius: 12rpx;
		background: rgba(246, 217, 138, 0.08);
	}

	.ag-desc-formula-label {
		color: rgba(246, 217, 138, 0.95);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1.4;
	}

	.ag-desc-formula-body {
		color: #fff;
		font-size: 22rpx;
		font-weight: 800;
		line-height: 1.5;
	}

	/* ─── Scroll / content ───────────────────────── */
	/* 注意：不要加 z-index —— position+z-index 会创建层叠上下文，
	   把 tab 组件内部的 fixed 弹窗（z-index 999）困在里面，永远盖不住 z-index 12 的固定头部 */
	.content-scroll {
		position: relative;
		box-sizing: border-box;
		/* 高度交给外层 .ag-page-shell 的 flex 列：吃掉 tabs 之外的剩余空间。
		   不要写死 calc(100dvh - 72rpx)：tabs 高度带安全区且会折叠，写死要么漏一截、
		   要么因为 min-height:auto 缩不回去被根节点裁掉。 */
		flex: 1 1 auto;
		height: auto;
		min-height: 0;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		/* 滚动到底不把滚动链传给 document：否则 Safari 会把它当第二个滚动层，fixed 底栏漂移 */
		overscroll-behavior-y: contain;
	}

	.page-content {
		position: relative;
		overflow: hidden;
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: 24rpx 28rpx calc(208rpx + env(safe-area-inset-bottom));
	}

	.tab-slide-pane {
		width: 100%;
	}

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
		left: 28rpx;
		right: 28rpx;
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

	/*
		关系树布局约束（不缩放、不裁切）：
		- 三列均分宽度
		- 每列二级最多 2 个，头像用 % 限在列宽内
		- 外发光收进内边距，避免视觉上顶破金边
	*/
	.ag-tree {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		margin-top: 10rpx;
		padding: 14rpx 4rpx 8rpx;
		border-top: 1rpx solid rgba(212, 175, 55, 0.18);
		overflow: visible;
	}

	.ag-tree-rates {
		display: flex;
		align-items: stretch;
		justify-content: space-between;
		gap: 8rpx;
		width: 100%;
		margin-bottom: 12rpx;
	}

	.ag-tree-pill {
		flex: 1 1 0;
		min-width: 0;
		padding: 12rpx 6rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(212, 175, 55, 0.55);
		background: rgba(18, 16, 12, 0.92);
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 850;
		text-align: center;
		white-space: nowrap;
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
		padding-top: 28rpx;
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
		top: -26rpx;
		left: 50%;
		z-index: 2;
		transform: translateX(-50%);
		color: #f6d98a;
		font-size: 32rpx;
		line-height: 1;
		text-shadow: 0 0 10rpx rgba(212, 175, 55, 0.55);
	}

	.ag-tree-orb {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		border: 3rpx solid #d4af37;
		background:
			radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.18), transparent 45%),
			#12100c;
		box-shadow:
			0 0 0 3rpx rgba(212, 175, 55, 0.12),
			0 6rpx 14rpx rgba(0, 0, 0, 0.4);
		overflow: hidden;
	}

	.ag-tree-face {
		width: 100%;
		height: 100%;
	}

	.ag-tree-base {
		width: 70%;
		max-width: 100rpx;
		height: 8rpx;
		margin-top: -4rpx;
		border-radius: 999rpx;
		background: linear-gradient(90deg, transparent, #d4af37, transparent);
		opacity: 0.85;
	}

	.ag-tree-person.is-hero {
		width: auto;
	}

	.ag-tree-person.is-hero .ag-tree-orb {
		width: 112rpx;
		height: 112rpx;
		border-width: 4rpx;
		box-shadow:
			0 0 0 5rpx rgba(212, 175, 55, 0.16),
			0 8rpx 20rpx rgba(212, 175, 55, 0.28);
	}

	.ag-tree-person.is-hero .ag-tree-base {
		width: 96rpx;
		max-width: none;
		height: 12rpx;
		background: linear-gradient(90deg, #8a7020, #f6d98a, #8a7020);
	}

	/* 尺寸按「三列 × 每列两下级」算死，保证不顶破边框 */
	.ag-tree-person.is-l1 .ag-tree-orb {
		width: 96rpx;
		height: 96rpx;
	}

	.ag-tree-person.is-l2 .ag-tree-orb {
		width: 78rpx;
		height: 78rpx;
	}

	.ag-tree-person.is-l3 .ag-tree-orb {
		width: 60rpx;
		height: 60rpx;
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
		padding-top: 12rpx;
	}

	.tree-children::before {
		content: '';
		position: absolute;
		top: 0;
		left: 50%;
		width: 3rpx;
		height: 12rpx;
		margin-left: -1.5rpx;
		background: #d4af37;
	}

	.tree-children.is-root {
		justify-content: space-between;
		padding-top: 14rpx;
	}

	.tree-children.is-root::before {
		height: 14rpx;
	}

	.tree-children.is-root > .tree-node {
		flex: 1 1 0;
		width: 0;
		min-width: 0;
		padding: 14rpx 4rpx 0;
	}

	.tree-children.is-l2-row {
		justify-content: space-between;
		padding-top: 12rpx;
	}

	.tree-children.is-l2-row > .tree-node {
		flex: 1 1 0;
		width: 0;
		min-width: 0;
		padding: 12rpx 2rpx 0;
	}

	.tree-children.is-l3-row {
		justify-content: center;
		padding-top: 10rpx;
	}

	.tree-children.is-l3-row > .tree-node {
		flex: 0 1 auto;
		width: 100%;
		padding: 10rpx 0 0;
	}

	.tree-children > .tree-node::before,
	.tree-children > .tree-node::after {
		content: '';
		position: absolute;
		top: 0;
		height: 12rpx;
		border-top: 3rpx solid #d4af37;
	}

	.tree-children.is-root > .tree-node::before,
	.tree-children.is-root > .tree-node::after,
	.tree-children.is-l2-row > .tree-node::before,
	.tree-children.is-l2-row > .tree-node::after {
		height: 14rpx;
	}

	.tree-children.is-l3-row > .tree-node::before,
	.tree-children.is-l3-row > .tree-node::after {
		height: 10rpx;
	}

	.tree-children > .tree-node::before {
		left: 0;
		width: 50%;
	}

	.tree-children > .tree-node::after {
		left: 50%;
		width: calc(50% + 2rpx);
		border-left: 3rpx solid #d4af37;
		transform: translateX(-2rpx);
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
		width: calc(50% + 2rpx);
		border-top: 3rpx solid #d4af37;
		border-right: 3rpx solid #d4af37;
		border-radius: 0 12rpx 0 0;
		transform: translateX(2rpx);
	}

	.tree-children > .tree-node:first-child::after {
		border-radius: 12rpx 0 0 0;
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
		margin-top: 16rpx;
		padding: 0 4rpx;
		color: rgba(255, 255, 255, 0.45);
		font-size: 20rpx;
		line-height: 1.5;
		text-align: center;
	}

	/* ─── Footer ─────────────────────────────────── */
	.bottom-pad {
		height: calc(64rpx + env(safe-area-inset-bottom));
	}
</style>
