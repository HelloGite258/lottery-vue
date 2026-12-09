<template>
	<view class="panel quick-pick-card">
		<view class="quick-pick-head">
			<view class="quick-pick-title-wrap">
				<text class="quick-pick-title">{{ $t('home.quickPick.title') }}</text>
			</view>
		</view>

		<!-- 玩法选择行 + 玩法信息卡（复刻投注页 mobileBetStep2 的编辑区头部） -->
		<view class="mode-select-wrap">
			<view class="mode-select-row" @tap="openModeSheet">
				<view class="mode-select-icon">
					<svg-icon name="game-mode" :size="40" color="var(--th-accent)" />
				</view>
				<view class="mode-select-text">
					<text class="mode-select-label">{{ $t('bet.mobileStep.gameMode') }}</text>
					<text class="mode-select-hint">{{ $t('home.quickPick.switchModeHint') }}</text>
				</view>
				<view class="mode-select-action">
					<text>{{ $t('bet.mobileStep.change') }}</text>
					<view class="mode-select-arrow">
							<uni-icons type="right" size="14" color="var(--th-accent)"></uni-icons>
						</view>
				</view>
			</view>
		</view>

		<view class="mode-info-card">
			<view class="mode-info-head">
				<text class="mode-info-title">{{ currentMode ? currentMode.label : '-' }}</text>
				<!-- 金币图标 + 最高倍率：与快捷投注区同一套样式 -->
				<view v-if="displayRateText" class="mode-info-rate">
					<svg-icon name="coins" :size="26" color="var(--th-gold-deep)" class="mode-info-rate-icon" />
					<text>{{ displayRateText }}</text>
				</view>
			</view>
			<text v-if="currentMode && currentMode.desc" class="mode-info-description">{{ currentMode.desc }}</text>
		</view>

		<!-- 定位胆选号：机选/清空 + 位置列 × 数字 -->
		<view class="quick-pick-panel">
			<view class="adv-head">
				<view class="adv-hint-wrap adv-hint-wrap--grow" @tap.stop="openPositionHelp">
					<uni-icons type="help" size="22" color="var(--th-accent)"></uni-icons>
					<text class="adv-hint">{{ $t('bet.danPosHint', { max: danMaxN }) }}</text>
				</view>
				<view class="clear-number-btn" @tap="clearSelectedDigits">
					<uni-icons type="trash" size="19" color="var(--th-accent)"></uni-icons>
					<text>{{ $t('bet.clear') }}</text>
				</view>
			</view>
			<view class="adv-head adv-head--roomy">
				<text v-if="danActiveBetItem" class="adv-badge">{{ formatCifras(danPositions.length) }} ×{{ danActiveBetItem.prizeRate }}</text>
				<text v-else class="adv-hint"></text>
				<view class="random-fill-btn" @tap="onRandomFillTap">
					<view :class="['random-fill-icon', { spinning: randomSpinning }]">
						<uni-icons type="loop" size="18" color="var(--th-accent)"></uni-icons>
					</view>
					<text>{{ $t('bet.mobileStep.automatic') }}</text>
				</view>
			</view>
			<view class="dan-columns">
				<view v-for="column in danColumns" :key="'qp-dan-col-' + column.idx" class="dan-col">
					<view :class="['dan-col-label', { active: column.active }]" @tap="danTogglePosition(column.idx)">
						<text>{{ column.label }}</text>
					</view>
					<view
						v-for="digit in digits"
						:key="'qp-dan-key-' + column.idx + '-' + digit"
						:class="['dan-col-key', { active: column.active && column.digits.indexOf(digit) !== -1, disabled: !column.active }]"
						@tap="danToggleDigit(column.idx, digit)"
					>
						<text>{{ digit }}</text>
					</view>
				</view>
			</view>
		</view>

		<view class="quick-combo-section">
			<view class="quick-combo-header" @tap="comboExpanded = !comboExpanded">
				<view class="combo-count-wrap">
					<uni-icons custom-prefix="iconfont" type="icon-pailie" size="16" color="var(--th-accent)"></uni-icons>
					<text class="combo-count-label">{{ $t('bet.mobileStep.combinations') }}</text>
					<view class="combo-count-badge"><text>{{ comboCount }}</text></view>
				</view>
				<uni-icons :type="comboExpanded ? 'top' : 'bottom'" size="18" color="var(--th-accent)"></uni-icons>
			</view>

			<view
				v-if="!comboExpanded && comboPreview.shown.length"
				class="quick-combo-preview"
				@tap.stop="comboExpanded = true"
			>
				<view
					v-for="(combination, combinationIndex) in comboPreview.shown"
					:key="'qp-combo-preview-' + combinationIndex"
					class="quick-combo-chip quick-combo-preview-chip"
				>
					<text>{{ combination }}</text>
				</view>
				<text v-if="comboPreview.rest > 0" class="quick-combo-more">
					{{ $t('bet.mobileStep2.comboMore', { count: comboPreview.rest }) }}
				</text>
			</view>

			<view v-if="comboExpanded" class="quick-combo-body">
				<scroll-view v-if="comboPermutationList.length" scroll-y class="quick-combo-scroll">
					<view class="quick-combo-grid">
						<view
							v-for="(combination, combinationIndex) in comboPermutationList"
							:key="'qp-combo-' + combinationIndex"
							class="quick-combo-chip"
						>
							<text>{{ combination }}</text>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>

		<view :class="['quick-play-btn', { disabled: !canSubmit }]" @tap="submitQuickPick">
			<text>{{ $t('home.quickPick.betNow') }}</text>
		</view>

		<!-- 玩法选择弹窗（结构与投注页一致） -->
		<view
			v-if="modeSheetVisible"
			:class="['sheet-mask', { 'is-closing': modeSheetClosing }]"
			@tap="closeModeSheet"
		>
			<view class="mode-sheet" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="mode-sheet-close" @tap.stop="closeModeSheet">
					<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
				</view>
				<view class="sheet-title-row">
					<view></view>
					<text class="sheet-title">{{ $t('bet.mobileStep.modesTitle') }}</text>
					<view class="sheet-rule-btn" @tap.stop="goPlayRules">
						<uni-icons type="help" size="18" color="var(--th-accent)"></uni-icons>
						<text>{{ $t('bet.mobileStep.rules') }}</text>
					</view>
				</view>
				<view v-if="hasAdvancedModes" class="sheet-tabs">
					<view :class="['sheet-tab', { active: modeTab === 'basic' }]" @tap="switchSheetTab('basic')">
						<text>{{ $t('bet.mobileStep.basic') }}</text>
					</view>
					<view :class="['sheet-tab', { active: modeTab === 'advanced' }]" @tap="switchSheetTab('advanced')">
						<text>{{ $t('bet.mobileStep.plus') }}</text>
						<view class="mode-top-hot">
							<svg-icon name="flame" :size="20" color="#fff" class="mode-top-hot-icon" />
							<text class="mode-top-hot-text">{{ $t('bet.mobileStep.hot') }}</text>
						</view>
					</view>
				</view>
				<scroll-view scroll-y class="mode-list">
					<template v-for="entry in sheetModeEntries">
						<view v-if="entry.isSection" :key="'qp-sheet-section-' + entry.key" class="mode-section">
							<text>{{ entry.title }}</text>
						</view>
						<view v-else :key="'qp-sheet-mode-' + entry.key" class="mode-option" @tap="selectSheetEntry(entry)">
							<view class="mode-text">
								<view class="mode-title-row">
									<text class="mode-title">{{ entry.label }}</text>
									<view v-if="isRecommendedMode(entry)" class="mode-reco-tag">
										<svg-icon name="thumb-up" :size="26" color="#fff" class="mode-reco-icon" />
										<text class="mode-reco-text">{{ $t('bet.mobileStep.recommended') }}</text>
									</view>
								</view>
								<text v-if="entry.desc" class="mode-desc">{{ entry.desc }}</text>
							</view>
							<view :class="['mode-radio', { active: isSheetEntryActive(entry) }]">
								<uni-icons v-if="isSheetEntryActive(entry)" type="checkmarkempty" size="16" color="#04130c"></uni-icons>
							</view>
						</view>
					</template>
					<view style="height: calc(env(safe-area-inset-bottom) + 20rpx)"></view>
				</scroll-view>
			</view>
		</view>

		<!-- 位置说明弹层（与投注页 step2 一致） -->
		<view v-if="positionHelpVisible" :class="['sheet-mask', { 'is-closing': positionHelpClosing }]" @tap="closePositionHelp">
			<view class="position-help-sheet" @tap.stop>
				<view class="sheet-handle"></view>
				<view class="position-help-head">
					<view>
						<text class="position-help-title">{{ $t('bet.positionHelpTitle') }}</text>
						<text class="position-help-desc">{{ $t('bet.positionHelpDesc') }}</text>
					</view>
					<view class="position-help-close" @tap="closePositionHelp">
						<uni-icons type="closeempty" size="22" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</view>
				</view>
				<view class="position-help-tip">
					<view class="position-help-tip-icon">
						<text class="position-help-tip-emoji">💡</text>
					</view>
					<view class="position-help-tip-copy">
						<text class="position-help-tip-title">{{ $t('bet.mobileStep.positionTipTitle') }}</text>
						<text class="position-help-tip-text">{{ $t('bet.mobileStep.positionTipText') }}</text>
					</view>
				</view>
				<scroll-view scroll-y class="position-help-scroll">
					<view class="position-help-list">
						<view v-for="item in positionHelpItems" :key="item.key" class="position-help-item">
							<view class="position-help-code">
								<text class="position-help-code-text">{{ item.code }}</text>
							</view>
							<view class="position-help-copy">
								<text class="position-help-name">{{ item.name }}</text>
								<text class="position-help-text">{{ item.desc }}</text>
								<view class="position-help-eg">
									<text
										v-for="(digit, digitIndex) in item.digits"
										:key="item.key + '-' + digitIndex"
										:class="['position-help-eg-digit', { hi: digitIndex === item.hi }]"
									>{{ digit }}</text>
								</view>
							</view>
						</view>
					</view>
					<view style="height: calc(env(safe-area-inset-bottom) + 12rpx)"></view>
				</scroll-view>
			</view>
		</view>
	</view>
</template>

<script>
	import fallbackBetConfig from '@/pages/bet/betJson.json'
	import { navigateToWithProgress } from '@/utils/route-progress.js'
	import { isKeptBasicPlay, keptBasicPlayOrder } from '@/utils/tris-bet-core.js'

	const POSITION_LABELS = ['DM', 'UM', 'C', 'D', 'U']
	const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
	// 玩法弹窗里带「推荐」标的玩法：直选3(direct3) / 后2(back2)，两种 key 写法都兜住
	const RECOMMENDED_MODE_CONFIG_KEYS = ['DIRECT3', 'BACK2', 'DIRECTA_3', 'PAR_FINAL']
	const AGGREGATED_GROUP_KEYS = ['dantuo', 'dragonTiger', 'compound']
	const COMBINATION_DISPLAY_LIMIT = 200

	export default {
		name: 'HomeQuickPick',
		props: {
			// 由首页传入的玩法配置（store 订阅保持最新），结构同投注页 gameBetConfig
			gameBetConfig: {
				type: [Object, Array],
				default: null
			},
			// 下一期期号，跳转投注页时作为 session 参数
			sessionNo: {
				type: [String, Number],
				default: ''
			}
		},
		data() {
			return {
				selectedModeKey: '',
				// 与投注页 applyAdvancedDefaults 一致：默认激活个位（U）
				danPositions: [4],
				danDigits: [[], [], [], [], []],
				modeSheetVisible: false,
				modeSheetClosing: false,
				positionHelpVisible: false,
				positionHelpClosing: false,
				modeTab: 'advanced',
				comboExpanded: false,
				randomSpinning: false,
				randomSpinTimer: null
			}
		},
		computed: {
			digits() {
				return DIGITS
			},
			normalizedGameBetConfig() {
				const config = this.gameBetConfig
				if (Array.isArray(config) && config.length) return config
				if (config && Array.isArray(config.data) && config.data.length) return config.data
				return Array.isArray(fallbackBetConfig.data) ? fallbackBetConfig.data : []
			},
			modeList() {
				const result = []
				this.normalizedGameBetConfig.forEach((item) => {
					if (!item) return
					if (item.type === 'standalone') result.push(this.normalizeMode(item, null))
					if (item.type === 'group' && Array.isArray(item.children)) {
						item.children.forEach((child) => result.push(this.normalizeMode(child, item)))
					}
				})
				return result
			},
			basicModes() {
				return this.modeList
					.filter(mode => mode.level !== 'advanced' && isKeptBasicPlay(mode))
					.sort((a, b) => keptBasicPlayOrder(a) - keptBasicPlayOrder(b))
			},
			advancedModes() {
				return this.modeList.filter(mode => mode.level === 'advanced')
			},
			hasAdvancedModes() {
				return this.advancedModes.length > 0
			},
			visibleModes() {
				return this.modeTab === 'advanced' ? this.advancedModes : this.basicModes
			},
			currentMode() {
				const list = this.modeList
				if (!list.length) return null
				if (this.selectedModeKey) {
					const found = list.find(mode => mode.key === this.selectedModeKey)
					if (found) return found
				}
				// 默认选中定位胆
				return list.find(mode => String(mode.configKey || '').toUpperCase() === 'POSITION_DAN')
					|| this.advancedModes[0]
					|| list[0]
			},
			currentModeBetItems() {
				return Array.isArray(this.currentMode && this.currentMode.betItems) ? this.currentMode.betItems : []
			},
			displayRateText() {
				if (!this.currentMode) return ''
				// 定位胆的倍数是按位数分档的（1D~5D）：选中档位后胶囊要显示该档的倍数，
				// 否则一直取嵌套最大值（5D 的 85000），和下方「4 cifras ×8500」自相矛盾。
				// 其它玩法没有分档 betItems，走原来的最大值兜底。
				const isPositionDan = String(this.currentMode.configKey || '').toUpperCase() === 'POSITION_DAN'
				if (isPositionDan && this.danActiveBetItem) {
					return this.formatRate(Number(this.danActiveBetItem.prizeRate || 0))
				}
				return this.formatRate(this.getMaxNestedRate(this.currentMode, 'prizeRate'))
			},
			danMaxN() {
				return Math.max(1, this.currentModeBetItems.length || 4)
			},
			danDigitMax() {
				const mode = this.currentMode || {}
				const configuredMax = mode.maxSelectCouns != null
					? mode.maxSelectCouns
					: mode.maxSelectCount
				return Math.min(Number(configuredMax || 5) || 5, 10)
			},
			danActiveBetItem() {
				const count = this.danPositions.length
				if (!count) return null
				return this.currentModeBetItems.find(item => String(item.configKey || '').indexOf(count + 'D') !== -1) || null
			},
			danColumns() {
				return POSITION_LABELS.map((label, idx) => ({
					idx,
					label,
					active: this.danPositions.indexOf(idx) !== -1,
					digits: this.danDigits[idx] || []
				}))
			},
			comboCount() {
				if (!this.danPositions.length) return 0
				return this.danPositions.reduce((product, position) => product * ((this.danDigits[position] || []).length), 1)
			},
			comboPermutationList() {
				const positions = [...this.danPositions].sort((a, b) => a - b)
				const rows = positions.map(position => [...(this.danDigits[position] || [])].sort((a, b) => a - b))
				return this.buildCartesianCombos(rows).map(combination => {
					return this.mapDigitsToSlots(combination, positions).join('')
				})
			},
			comboPreview() {
				// 折叠态预览自适应：定位胆组合固定 5 字符宽，一行约放 4 个；放不下时「+N más」占一位
				const list = this.comboPermutationList
				const perRow = 4
				const needMore = this.comboCount > perRow || list.length > perRow
				const shown = needMore ? list.slice(0, perRow - 1) : list.slice(0, perRow)
				return {
					shown,
					rest: Math.max(0, this.comboCount - shown.length)
				}
			},
			canSubmit() {
				return !!this.currentMode && this.comboCount > 0
			},
			sheetModeEntries() {
				const entries = []
				const groupsSeen = {}
				let lastSectionKey = ''
				this.visibleModes.forEach(mode => {
					const groupKey = String(mode.groupKey || '')
					if (AGGREGATED_GROUP_KEYS.indexOf(groupKey) !== -1) {
						if (groupsSeen[groupKey]) {
							groupsSeen[groupKey].children.push(mode)
							return
						}
						const entry = {
							key: 'group-' + groupKey,
							isGroup: true,
							groupKey,
							label: this.getGroupLabel(groupKey),
							desc: this.getAggregateDesc(groupKey),
							children: [mode]
						}
						groupsSeen[groupKey] = entry
						entries.push(entry)
						return
					}
					if (this.modeTab === 'basic' && groupKey && groupKey !== mode.key) {
						if (groupKey !== lastSectionKey) {
							const title = this.getGroupLabel(groupKey)
							if (title) entries.push({ key: 'section-' + groupKey, isSection: true, title })
							lastSectionKey = groupKey
						}
					} else {
						lastSectionKey = ''
					}
					entries.push({ key: mode.key, isGroup: false, label: mode.label, desc: mode.desc, mode })
				})
				return entries
			},
			positionHelpItems() {
				return [
					{ key: 'p1', code: 'DM', hi: 0 },
					{ key: 'p2', code: 'UM', hi: 1 },
					{ key: 'p3', code: 'C', hi: 2 },
					{ key: 'p4', code: 'D', hi: 3 },
					{ key: 'p5', code: 'U', hi: 4 }
				].map(item => ({
					...item,
					name: this.$t(`bet.positionHelp.${item.key}.name`),
					desc: this.$t(`bet.positionHelp.${item.key}.desc`),
					digits: ['1', '2', '3', '4', '5']
				}))
			}
		},
		beforeDestroy() {
			this.clearRandomSpinTimer()
			this.$emit('mode-sheet-change', false)
		},
		beforeUnmount() {
			this.clearRandomSpinTimer()
			this.$emit('mode-sheet-change', false)
		},
		methods: {
			normalizeMode(item, parent) {
				const key = item.key || item.configKey
				return {
					...item,
					key,
					configKey: item.configKey || key,
					label: this.getModeLabel(key, item.configKey),
					desc: this.getModeDesc(key, item.configKey),
					level: item.level || (parent && parent.level) || 'basic',
					groupKey: parent && parent.key ? parent.key : key
				}
			},
			getMaxNestedRate(node, field) {
				let max = Number(node && node[field] || 0)
				const visit = (value) => {
					if (!value) return
					if (Array.isArray(value)) {
						value.forEach(visit)
						return
					}
					if (typeof value !== 'object') return
					max = Math.max(max, Number(value[field] || 0))
					Object.keys(value).forEach(key => {
						if (['children', 'components', 'betItems'].indexOf(key) === -1) return
						const nested = value[key]
						if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
							Object.keys(nested).forEach(nestedKey => visit(nested[nestedKey]))
							return
						}
						visit(nested)
					})
				}
				visit(node)
				return max
			},
			getModeTranslationKey(key, configKey) {
				const code = String(configKey || key || '').toUpperCase()
				const map = {
					DIRECTA_5: 'direct5', DIRECTA_4: 'direct4', DIRECTA_3: 'direct3',
					PAR_INICIAL: 'front2', PAR_FINAL: 'back2', INICIAL: 'first1', FINAL: 'last1',
					PACK: 'packs', PACKS: 'packs', LOCK_120: 'lock120', LOCK_24: 'lock24',
					LOCK_12: 'lock12', LOCK_6: 'lock6', LOCK_4: 'lock4', GRAN_3: 'gran3', GRAN_6: 'gran6'
				}
				return map[code] || String(key || code)
			},
			getTranslatedText(path) {
				const value = this.$t(path)
				return value && value !== path ? String(value) : ''
			},
			getModeLabel(key, configKey) {
				const translationKey = this.getModeTranslationKey(key, configKey)
				return this.getTranslatedText(`bet.modes.${translationKey}`)
					|| this.getTranslatedText(`bet.betItem.${String(configKey || key || '').toUpperCase()}`)
					|| String(configKey || key || '').replace(/_/g, '-')
			},
			getModeDesc(key, configKey) {
				const translationKey = this.getModeTranslationKey(key, configKey)
				return this.getTranslatedText(`bet.modeBrief.${translationKey}`)
					|| this.getModeLabel(key, configKey)
			},
			getGroupLabel(key) {
				if (key === 'directa') return ''
				const translated = this.getTranslatedText(`bet.groups.${key}`)
				if (translated) return translated
				return String(key || '')
			},
			getAggregateDesc(groupKey) {
				const map = {
					dantuo: 'bet.mobileStep.aggregateDantuo',
					dragonTiger: 'bet.mobileStep.aggregateDragonTiger',
					compound: 'bet.mobileStep.aggregateCompound'
				}
				return map[groupKey] ? this.getTranslatedText(map[groupKey]) : ''
			},
			// 和投注页 formatRate 保持一致：倍数原值显示。
			// 以前 ≥1000 缩写成 Math.round(amount/1000)+'K'，8500 会显示成「9K」多报 500。
			formatRate(value) {
				const amount = Number(value || 0)
				if (!amount) return ''
				const shown = Number.isInteger(amount) ? amount : Math.round(amount * 100) / 100
				return `Máx. x${shown}`
			},
			formatCifras(count) {
				const total = Number(count) || 0
				return this.$t(total === 1 ? 'bet.mobileStep2.cifraOne' : 'bet.mobileStep2.cifrasMany', { n: total })
			},
			openPositionHelp() {
				this.positionHelpClosing = false
				this.positionHelpVisible = true
				this.$emit('mode-sheet-change', true)
			},
			closePositionHelp() {
				if (!this.positionHelpVisible || this.positionHelpClosing) return
				this.positionHelpClosing = true
				setTimeout(() => {
					this.positionHelpVisible = false
					this.positionHelpClosing = false
					this.$emit('mode-sheet-change', false)
				}, 240)
			},
			openModeSheet() {
				// 固定从「基础玩法」这一页打开，不再跟着当前玩法跳到高级页：
				// 首页是新手入口，进阶玩法先不要糊在脸上
				this.modeTab = 'basic'
				this.modeSheetClosing = false
				this.modeSheetVisible = true
				this.$emit('mode-sheet-change', true)
			},
			closeModeSheet() {
				if (!this.modeSheetVisible || this.modeSheetClosing) return
				this.modeSheetClosing = true
				setTimeout(() => {
					this.modeSheetVisible = false
					this.modeSheetClosing = false
					this.$emit('mode-sheet-change', false)
				}, 240)
			},
			switchSheetTab(tab) {
				this.modeTab = tab
			},
			// 弹窗里给「直选3 / 后2」打推荐标（口径与 RECOMMENDED_MODE_CONFIG_KEYS 一致）
			isRecommendedMode(entry) {
				if (!entry || entry.isGroup || entry.isSection) return false
				const key = String(entry.configKey || entry.key || '').toUpperCase()
				return RECOMMENDED_MODE_CONFIG_KEYS.indexOf(key) !== -1
			},
			isSheetEntryActive(entry) {
				if (!this.currentMode) return false
				if (entry.isGroup) return String(this.currentMode.groupKey || '') === entry.groupKey
				return this.currentMode.key === entry.key
			},
			selectSheetEntry(entry) {
				const target = entry.isGroup ? (entry.children && entry.children[0]) : entry.mode
				if (!target) return
				this.closeModeSheet()
				if (String(target.configKey || '').toUpperCase() === 'POSITION_DAN') {
					if (!this.currentMode || this.currentMode.key !== target.key) {
						this.selectedModeKey = target.key
						this.clearSelection()
					}
					return
				}
				// 卡片内只做定位胆选号；选择其他玩法时带参进投注页继续
				this.goBetPage({
					mode: target.configKey || target.key,
					tab: target.level === 'advanced' ? 'advanced' : ''
				})
			},
			goPlayRules() {
				navigateToWithProgress('/play-rules')
			},
			danTogglePosition(index) {
				const at = this.danPositions.indexOf(index)
				if (at !== -1) {
					this.danPositions.splice(at, 1)
					this.danDigits.splice(index, 1, [])
					return
				}
				if (this.danPositions.length >= this.danMaxN) return
				this.danPositions.push(index)
				this.danPositions.sort((a, b) => a - b)
			},
			danToggleDigit(index, digit) {
				if (this.danPositions.indexOf(index) === -1) return
				const digits = this.danDigits[index]
				const at = digits.indexOf(digit)
				if (at !== -1) {
					digits.splice(at, 1)
					return
				}
				if (digits.length >= this.danDigitMax) {
					uni.showToast({
						title: this.$t('home.quickPick.maxDigitsPerPosition', { count: this.danDigitMax }),
						icon: 'none',
						duration: 1800
					})
					return
				}
				digits.push(digit)
				digits.sort((a, b) => a - b)
			},
			shuffleValues(values) {
				const result = [...values]
				for (let index = result.length - 1; index > 0; index--) {
					const swap = Math.floor(Math.random() * (index + 1))
					const holder = result[index]
					result[index] = result[swap]
					result[swap] = holder
				}
				return result
			},
			clearRandomSpinTimer() {
				if (this.randomSpinTimer) {
					clearTimeout(this.randomSpinTimer)
					this.randomSpinTimer = null
				}
			},
			onRandomFillTap() {
				this.clearRandomSpinTimer()
				this.randomSpinning = false
				this.$nextTick(() => {
					this.randomSpinning = true
					this.randomSpinTimer = setTimeout(() => {
						this.randomSpinning = false
						this.randomSpinTimer = null
					}, 420)
				})
				this.fillRandomly()
			},
			// 与投注页 fillAdvancedRandomly 的定位胆分支一致：保留已选位置，只随机号码
			fillRandomly() {
				const previousPositions = [...this.danPositions]
				const positions = previousPositions.length
					? previousPositions.sort((a, b) => a - b)
					: this.shuffleValues([0, 1, 2, 3, 4])
						.slice(0, 1 + Math.floor(Math.random() * Math.min(2, this.danMaxN)))
						.sort((a, b) => a - b)
				this.danPositions = positions
				this.danDigits = [[], [], [], [], []]
				positions.forEach((position) => {
					const digitCount = 1 + Math.floor(Math.random() * 2)
					this.danDigits.splice(position, 1, this.shuffleValues(DIGITS).slice(0, digitCount).sort((a, b) => a - b))
				})
			},
			clearSelection() {
				this.danPositions = [4]
				this.clearSelectedDigits()
			},
			clearSelectedDigits() {
				this.danDigits = [[], [], [], [], []]
				this.comboExpanded = false
			},
			buildCartesianCombos(rows) {
				let combinations = [[]]
				for (const row of rows) {
					if (!row.length) return []
					const next = []
					for (const combination of combinations) {
						for (const digit of row) {
							next.push([...combination, digit])
							if (next.length >= COMBINATION_DISPLAY_LIMIT) break
						}
						if (next.length >= COMBINATION_DISPLAY_LIMIT) break
					}
					combinations = next
				}
				return combinations
			},
			mapDigitsToSlots(digits, positions) {
				const slots = ['X', 'X', 'X', 'X', 'X']
				positions.forEach((position, index) => {
					if (digits[index] != null) slots[position] = digits[index]
				})
				return slots
			},
			goBetPage(extraParams = {}) {
				const params = []
				if (this.sessionNo) params.push(`session=${encodeURIComponent(this.sessionNo)}`)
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
			// 立即投注：把玩法+号码通过跟投预填通道带进投注页
			submitQuickPick() {
				if (!this.canSubmit) return
				const mode = this.currentMode
				const positions = [...this.danPositions].sort((a, b) => a - b)
				const danRows = positions.map((position) => ({
					position,
					label: POSITION_LABELS[position],
					digits: [...(this.danDigits[position] || [])].sort((a, b) => a - b)
				}))
				uni.setStorageSync('LIVE_BET_FOLLOW_PREFILL', {
					createdAt: Date.now(),
					source: 'quickPick',
					bet: {
						playName: mode.label,
						summary: danRows.map((row) => `${row.label}:${row.digits.join('')}`).join(' '),
						source: 'quickPick',
						submitItem: {
							playCode: 'POSITION_DAN',
							modeKey: mode.key,
							numbers: [],
							positions,
							selectedKeys: [],
							sumItemKey: '',
							dragonPositions: [],
							tigerPositions: [],
							danRows,
							unposN: null,
							unposDigits: [],
							danDigits: [],
							tuoDigits: [],
							mergeMode: false,
							packsQuantities: {},
							basePrizeRef: '',
							unitAmount: 1,
							mpAmount: 0,
							quantity: this.comboCount
						}
					}
				})
				this.goBetPage({
					liveFollow: '1',
					source: 'quickPick',
					tab: 'advanced',
					mode: 'POSITION_DAN'
				})
			}
		}
	}
</script>

<style scoped>
	.quick-pick-card {
		padding: 20rpx 0 24rpx;
		overflow: hidden;
	}

	.quick-pick-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 24rpx 4rpx;
	}

	.quick-pick-title-wrap {
		display: flex;
		align-items: center;
		gap: 12rpx;
		min-width: 0;
	}

	.quick-pick-title {
		color: var(--th-tx);
		font-size: 30rpx;
		font-weight: 900;
	}

	/* ===== 以下样式与投注页 mobileBetStep2 保持一致 ===== */
	/* 玩法切换卡：左侧圆形图标 + 中间标题/小字 + 右侧「Cambiar」胶囊 */
	.mode-select-wrap { position: relative; }
	.mode-select-row { display: flex; align-items: center; gap: 20rpx; min-height: 112rpx; margin: 18rpx 18rpx 24rpx; padding: 20rpx 22rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.22); border-radius: 20rpx; background: rgba(var(--th-accent-rgb), 0.06); box-sizing: border-box; }
	.mode-select-icon { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 72rpx; height: 72rpx; border-radius: 50%; background: rgba(var(--th-accent-rgb), 0.14); }
	.mode-select-text { flex: 1 1 auto; display: flex; flex-direction: column; gap: 4rpx; min-width: 0; }
	.mode-select-label { color: rgba(var(--th-tx-rgb), 0.95); font-size: 30rpx; font-weight: 700; line-height: 1.25; }
	.mode-select-hint { color: var(--th-accent); font-size: 27rpx; font-weight: 400; line-height: 1.2; }
	/* 箭头提示：每 3s 左右轻推两下，其余时间静止 —— 一直动会变成视觉噪音 */
	.mode-select-arrow { display: flex; align-items: center; animation: modeArrowNudge 3s ease-in-out infinite; }
	@keyframes modeArrowNudge {
		0%, 24%, 100% { transform: translateX(0); }
		6% { transform: translateX(8rpx); }
		12% { transform: translateX(0); }
		18% { transform: translateX(8rpx); }
	}
	.mode-select-action { flex: 0 0 auto; display: flex; align-items: center; gap: 4rpx; height: 60rpx; padding: 0 20rpx; border: 1rpx solid rgba(var(--th-accent-rgb), 0.6); border-radius: 999rpx; color: var(--th-accent); font-size: 26rpx; font-weight: 700; }

	.mode-info-card { margin: 14rpx 18rpx; padding: 18rpx; border: 1px solid rgba(var(--th-accent-rgb), 0.2); border-radius: 10rpx; background: rgba(var(--th-accent-rgb), 0.055); }
	.mode-info-head { display: flex; align-items: center; justify-content: space-between; gap: 14rpx; }
	.mode-info-title { min-width: 0; color: var(--th-tx-strong); font-size: 26rpx; font-weight: 900; }
	/* 从 <text> 换成带图标的 <view> 了，得自己撑起横向排布 */
	.mode-info-rate { display: inline-flex; align-items: center; justify-content: center; gap: 6rpx; flex-shrink: 0; padding: 6rpx 15rpx; border-radius: 999rpx; border: 1rpx solid rgba(var(--th-gold-deep-rgb), 0.45); background: rgba(var(--th-gold-rgb), 0.16); color: var(--th-gold); font-size: 21rpx; font-weight: 900; line-height: 1.3; white-space: nowrap; box-shadow: 0 3rpx 10rpx rgba(var(--th-gold-deep-rgb), 0.12); }
	/* 颜色由 color prop 传（svg-icon 把 color 写成内联样式，class 里的 color 压不过它） */
	.mode-info-rate-icon { flex: none; }
	.mode-info-description { display: block; margin-top: 13rpx; padding-left: 15rpx; border-left: 4rpx solid rgba(var(--th-accent-rgb), 0.72); color: rgba(var(--th-tx-rgb), 0.9); font-size: 23rpx; font-weight: 600; line-height: 1.55; text-align: left; }

	.quick-pick-panel { margin: 0 18rpx; padding: 16rpx; border: 1px solid rgba(148,179,194,0.18); border-radius: 10rpx; background: rgba(var(--th-dk-020b12-rgb), 0.28); }

	.adv-clear-row { display: flex; margin: 0 0 2rpx; }
	.adv-clear-row .panel-tools { width: 100%; justify-content: space-between; }
	.panel-tools { display: flex; align-items: center; gap: 26rpx; flex-shrink: 0; padding: 5rpx 0; }
	.random-fill-btn { display: flex; align-items: center; gap: 8rpx; border-radius: 5rpx; color: var(--th-accent); font-size: 26rpx; font-weight: 600; }
	.random-fill-btn:active { opacity: 0.72; }
	.clear-number-btn { display: flex; align-items: center; gap: 7rpx; color: var(--th-accent); font-size: 26rpx; font-weight: 600; }
	.clear-number-btn:active { opacity: 0.72; }
	.random-fill-icon { display: flex; align-items: center; justify-content: center; line-height: 1; }
	.random-fill-icon.spinning { animation: qpRandomSpin 380ms linear; }

	@keyframes qpRandomSpin {
		from { transform: rotate(0deg); }
		to { transform: rotate(360deg); }
	}

	.adv-head { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; margin: 10rpx 0 14rpx; }
	.adv-hint-wrap { display: flex; align-items: center; gap: 8rpx; min-width: 0; }
	/* 长提示占满剩余宽度并允许换行（右侧放按钮时） */
	.adv-hint-wrap--grow { flex: 1; }
	.adv-hint-wrap--grow .adv-hint { white-space: normal; line-height: 1.35; }
	/* 信息行加大上下间距 */
	.adv-head--roomy { margin: 20rpx 0 22rpx; }
	.adv-hint { color: rgba(var(--th-tx-rgb), 0.8); font-size: 25rpx; }
	.adv-badge { color: var(--th-accent-14); font-size: 25rpx; font-weight: 800; white-space: nowrap; }

	.dan-columns { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10rpx; }
	.dan-col { display: flex; flex-direction: column; gap: 8rpx; }
	.dan-col-label { height: 58rpx; display: flex; align-items: center; justify-content: center; border-radius: 10rpx; border: 2rpx solid rgba(var(--th-ink-rgb), 0.14); background: rgba(var(--th-ink-rgb), 0.05); box-sizing: border-box; }
	.dan-col-label text { color: rgba(var(--th-tx-rgb), 0.78); font-size: 23rpx; font-weight: 800; }
	.dan-col-label.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.12); }
	.dan-col-label.active text { color: var(--th-accent-9); }
	.dan-col-key { height: 56rpx; display: flex; align-items: center; justify-content: center; border-radius: 10rpx; border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); background: rgba(var(--th-ink-rgb), 0.04); box-sizing: border-box; }
	.dan-col-key text { color: var(--th-accent); font-size: 27rpx; font-weight: 800; }
	.dan-col-key.active { border-color: var(--th-accent); background: rgba(var(--th-accent-rgb), 0.16); }
	.dan-col-key.disabled { opacity: 0.24; }

	.quick-combo-section { margin: 12rpx 18rpx 0; padding: 12rpx 2rpx 14rpx; border-top: 1px solid rgba(var(--th-tx-rgb), 0.08); }
	.quick-combo-header { min-height: 54rpx; display: flex; align-items: center; justify-content: space-between; gap: 14rpx; }
	.combo-count-wrap { display: flex; align-items: center; gap: 12rpx; min-width: 0; }
	.combo-count-label { color: rgba(var(--th-tx-rgb), 0.82); font-size: 25rpx; }
	.combo-count-badge { display: flex; align-items: center; justify-content: center; min-width: 38rpx; height: 28rpx; padding: 0 10rpx; border-radius: 999rpx; background: rgba(var(--th-accent-rgb), 0.16); }
	.combo-count-badge text { color: var(--th-accent); font-size: 22rpx; font-weight: 900; line-height: 1; }
	.quick-combo-preview { display: flex; align-items: center; flex-wrap: wrap; gap: 12rpx; padding: 2rpx 0 10rpx; }
	.quick-combo-preview-chip { flex: 0 0 auto !important; padding: 0 20rpx; }
	.quick-combo-more { flex-shrink: 0; display: flex; align-items: center; height: 56rpx; padding: 0 18rpx; border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.22); border-radius: 8rpx; background: rgba(var(--th-blue-3-rgb), 0.12); color: var(--th-blue-2); font-size: 24rpx; font-weight: 800; box-sizing: border-box; }
	.quick-combo-body { padding: 10rpx 0 2rpx; }
	.quick-combo-scroll { max-height: 440rpx; }
	.quick-combo-grid { display: flex; flex-wrap: wrap; gap: 12rpx; padding: 2rpx; }
	.quick-combo-chip { display: flex; align-items: center; justify-content: center; flex: 0 0 calc((100% - 48rpx) / 5); min-width: 0; height: 56rpx; border: 1rpx solid rgba(var(--th-blue-3-rgb), 0.18); border-radius: 8rpx; background: rgba(var(--th-blue-3-rgb), 0.1); box-sizing: border-box; }
	.quick-combo-chip text { color: rgba(var(--th-tx-rgb), 0.82); font-size: 26rpx; font-weight: 800; line-height: 1; }

	.quick-play-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: auto;
		height: 76rpx;
		margin: 0 18rpx;
		padding: 0 32rpx;
		border-radius: 14rpx;
		background: linear-gradient(180deg, #18df72 0%, #0eb85a 100%);
		box-shadow: 0 8rpx 22rpx rgba(var(--th-accent-rgb), 0.24);
		box-sizing: border-box;
	}
	.quick-play-btn text { color: var(--th-tx-strong); font-size: 28rpx; font-weight: 900; }
	.quick-play-btn:active { opacity: 0.86; }
	.quick-play-btn.disabled { background: rgba(var(--th-tx-rgb), 0.1); box-shadow: none; }
	.quick-play-btn.disabled text { color: rgba(var(--th-tx-rgb), 0.54); }

	/* 玩法选择弹窗（与投注页一致） */
	/* 真正的层级由外层 .content-scroll.is-sheet-open 抬升（见 MobileHome），这里只需压过卡片内部元素 */
	.sheet-mask { position: fixed; z-index: 1000; inset: 0; display: flex; align-items: flex-end; background: rgba(0,0,0,0.72); animation: qpSheetMaskIn 200ms ease both; touch-action: none; }
	.sheet-mask.is-closing { pointer-events: none; animation: qpSheetMaskOut 240ms ease both; }
	.sheet-mask.is-closing .mode-sheet,
	.sheet-mask.is-closing .position-help-sheet { animation: qpSheetDown 240ms cubic-bezier(0.4, 0, 1, 1) both; }

	/* ===== 位置说明弹层（复刻 mobileBetStep2） ===== */
	.position-help-sheet { width: 100%; max-height: 88vh; display: flex; flex-direction: column; padding: 0 28rpx calc(env(safe-area-inset-bottom) + 28rpx); box-sizing: border-box; border-radius: 30rpx 30rpx 0 0; background: linear-gradient(180deg, var(--th-dk-0f2332), var(--th-dk-07131d)); border-top: 1rpx solid rgba(var(--th-accent-rgb), 0.22); box-shadow: 0 -18rpx 46rpx rgba(var(--th-shadow-rgb), 0.38); animation: qpSheetUp 220ms ease both; }
	.position-help-sheet .sheet-handle { margin: 20rpx auto 0; flex-shrink: 0; }
	.position-help-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 20rpx; padding: 22rpx 0 18rpx; flex-shrink: 0; }
	.position-help-title, .position-help-desc { display: block; }
	.position-help-title { color: var(--th-tx-strong); font-size: 32rpx; font-weight: 950; line-height: 1.2; }
	.position-help-desc { margin-top: 6rpx; color: rgba(var(--th-tx-rgb), 0.68); font-size: 22rpx; font-weight: 650; line-height: 1.35; }
	.position-help-close { display: flex; align-items: center; justify-content: center; width: 58rpx; height: 58rpx; border-radius: 50%; background: rgba(var(--th-ink-rgb), 0.08); border: 1rpx solid rgba(var(--th-ink-rgb), 0.1); flex-shrink: 0; }
	.position-help-tip { display: flex; align-items: center; gap: 16rpx; margin: 0 0 16rpx; padding: 18rpx 20rpx; border-radius: 16rpx; background: linear-gradient(90deg, rgba(var(--th-accent-rgb), 0.11), rgba(var(--th-dk-07181e-rgb), 0.72)); border: 1rpx solid rgba(var(--th-accent-rgb), 0.26); box-shadow: inset 0 1rpx 0 rgba(var(--th-ink-rgb), 0.04); flex-shrink: 0; }
	.position-help-tip-icon { display: flex; align-items: center; justify-content: center; width: 42rpx; height: 42rpx; border-radius: 50%; flex-shrink: 0; }
	.position-help-tip-emoji { font-size: 35rpx; line-height: 1; }
	.position-help-tip-copy { display: flex; flex-direction: column; gap: 2rpx; min-width: 0; }
	.position-help-tip-title { color: var(--th-accent); font-size: 22rpx; font-weight: 850; line-height: 1.25; }
	.position-help-tip-text { color: rgba(var(--th-tx-rgb), 0.84); font-size: 22rpx; font-weight: 650; line-height: 1.35; }
	.position-help-scroll { min-height: 0; flex: 1; }
	.position-help-list { display: flex; flex-direction: column; gap: 12rpx; }
	.position-help-item { display: flex; align-items: center; gap: 16rpx; padding: 18rpx; border-radius: 18rpx; background: rgba(var(--th-ink-rgb), 0.045); border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); }
	.position-help-code { display: flex; align-items: center; justify-content: center; width: 74rpx; height: 58rpx; border-radius: 14rpx; background: rgba(var(--th-accent-rgb), 0.12); border: 1rpx solid rgba(var(--th-accent-rgb), 0.42); flex-shrink: 0; }
	.position-help-code-text { color: var(--th-accent-10); font-size: 25rpx; font-weight: 950; line-height: 1; }
	.position-help-copy { display: flex; flex-direction: column; gap: 4rpx; min-width: 0; }
	.position-help-name { color: rgba(var(--th-tx-rgb), 0.92); font-size: 25rpx; font-weight: 900; line-height: 1.25; }
	.position-help-text { color: rgba(var(--th-tx-rgb), 0.62); font-size: 21rpx; font-weight: 650; line-height: 1.3; }
	.position-help-eg { display: flex; gap: 6rpx; margin-top: 10rpx; }
	.position-help-eg-digit { display: flex; align-items: center; justify-content: center; width: 40rpx; height: 44rpx; border-radius: 8rpx; background: rgba(var(--th-ink-rgb), 0.04); border: 1rpx solid rgba(var(--th-ink-rgb), 0.08); color: rgba(var(--th-tx-rgb), 0.4); font-size: 26rpx; font-weight: 800; }
	.position-help-eg-digit.hi { background: rgba(var(--th-accent-rgb), 0.16); border-color: rgba(var(--th-accent-rgb), 0.55); color: var(--th-accent); }

	@keyframes qpSheetMaskIn {
		from { background: rgba(0,0,0,0); }
		to { background: rgba(0,0,0,0.72); }
	}
	@keyframes qpSheetMaskOut {
		from { opacity: 1; }
		to { opacity: 0; }
	}
	@keyframes qpSheetUp {
		from { transform: translate3d(0, 100%, 0); }
		to { transform: translate3d(0, 0, 0); }
	}
	@keyframes qpSheetDown {
		from { transform: translate3d(0, 0, 0); }
		to { transform: translate3d(0, 100%, 0); }
	}

	.mode-sheet { position: relative; width: 100%; max-height: 86vh; background: var(--th-card); border: 1rpx solid rgba(var(--th-steel-rgb), 0.18); border-bottom: none; border-radius: 24rpx 24rpx 0 0; overflow: hidden; animation: qpSheetUp 220ms ease both; }
	.sheet-handle { width: 72rpx; height: 7rpx; margin: 18rpx auto 62rpx; border-radius: 8rpx; background: rgba(var(--th-tx-rgb), 0.25); }
	.mode-sheet-close { position: absolute; top: 8rpx; right: 24rpx; z-index: 3; padding: 8rpx; }
	.sheet-title-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10rpx; padding: 0 20rpx; margin-bottom: 28rpx; }
	.sheet-title { display: block; text-align: center; color: var(--th-tx); font-size: 28rpx; font-weight: 900; }
	.sheet-rule-btn { display: flex; align-items: center; justify-content: center; justify-self: end; gap: 6rpx; min-width: 116rpx; height: 42rpx; padding: 0 14rpx; border-radius: 999rpx; box-sizing: border-box; }
	.sheet-rule-btn text { color: var(--th-accent); font-size: 24rpx; }
	.sheet-tabs { display: flex; gap: 4rpx; margin: 0 28rpx 20rpx; padding: 6rpx; border: 1rpx solid rgba(var(--th-ink-rgb), 0.1); border-radius: 16rpx; background: rgba(var(--th-ink-rgb), 0.045); }
	.sheet-tab { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; height: 58rpx; border: 1rpx solid transparent; border-radius: 11rpx; background: transparent; color: rgba(var(--th-tx-rgb), 0.62); font-size: 25rpx; font-weight: 800; }
	.sheet-tab.active { background: rgba(var(--th-accent-rgb), 0.2); border-color: rgba(var(--th-accent-rgb), 0.48); color: var(--th-accent); }
	.mode-top-hot { position: absolute; top: -10rpx; right: 10rpx; display: flex; align-items: center; justify-content: center; gap: 3rpx; height: 34rpx; padding: 0 13rpx 0 9rpx; border-radius: 999rpx; background: linear-gradient(135deg, #36A5F4, #e8302c); box-shadow: 0 3rpx 10rpx rgba(232, 48, 44, 0.35); }
	.mode-top-hot-icon { flex-shrink: 0; }
	.mode-top-hot-text { color: #fff; font-size: 19rpx; font-weight: 950; letter-spacing: 0.04em; line-height: 1; }
	.mode-list { max-height: 62vh; border-top: 1rpx solid rgba(var(--th-steel-rgb), 0.12); }
	.mode-section { display: flex; align-items: center; justify-content: space-between; height: 82rpx; padding: 0 36rpx; color: var(--th-tx-strong); font-size: 29rpx; font-weight: 900; }
	.mode-option { display: flex; align-items: center; justify-content: space-between; gap: 20rpx; min-height: 94rpx; padding: 14rpx 36rpx; background: rgba(var(--th-ink-rgb), 0.03); border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.12); box-sizing: border-box; }
	.mode-text { display: flex; flex-direction: column; gap: 6rpx; min-width: 0; }
	.mode-title { color: var(--th-tx-soft-2); font-size: 27rpx; font-weight: 600; }
	.mode-desc { color: var(--th-tx); font-size: 25rpx; font-weight: 600; line-height: 1.4; }
	.mode-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10rpx; }
	.mode-reco-tag { display: inline-flex; align-items: center; gap: 6rpx; height: 38rpx; padding: 0 16rpx 0 11rpx; border-radius: 999rpx; background: linear-gradient(135deg, var(--th-accent), var(--th-accent-2)); box-shadow: 0 3rpx 10rpx rgba(var(--th-accent-rgb), 0.32); }
	.mode-reco-icon { flex-shrink: 0; }
	.mode-reco-text { color: #fff; font-size: 23rpx; font-weight: 950; letter-spacing: 0.04em; line-height: 1; }
	.mode-radio { flex: 0 0 38rpx; display: flex; align-items: center; justify-content: center; width: 38rpx; height: 38rpx; padding: 0; border: 5rpx solid #11c657; border-radius: 50%; box-sizing: border-box; line-height: 0; overflow: hidden; }
	.mode-radio.active { background: var(--th-accent); }
</style>
