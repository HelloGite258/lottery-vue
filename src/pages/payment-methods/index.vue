<template>
	<view class="payment-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('paymentMethods.title') }}</text>
				<text class="header-desc">{{ $t('paymentMethods.desc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll" :show-scrollbar="false">
			<view class="page-content">
				<view v-if="accounts.length" class="account-list">
					<view
						v-for="item in accounts"
						:key="item.id"
						:class="['bank-card', { 'is-default': item.isDefault }]"
					>
						<view class="bank-card-top">
							<view class="bank-icon">
								<uni-icons type="home" size="22" color="currentColor"></uni-icons>
							</view>
							<view class="bank-copy">
								<text class="bank-name">{{ item.bankName }}</text>
								<text class="bank-type bank-account-type">{{ item.accountType === 'CLABE' ? $t('paymentMethods.clabeSpei') : item.accountType }}</text>
								<text class="bank-type">{{ $t('paymentMethods.clabeSpei') }}</text>
							</view>
							<view class="default-selection">
								<text v-if="item.isDefault" class="default-priority-text">{{ $t('paymentMethods.priorityUse') }}</text>
								<button
									:class="['default-radio', { 'is-checked': item.isDefault }]"
									@tap="!item.isDefault && setDefault(item.id)"
								>
									<view class="default-radio-dot"></view>
								</button>
							</view>
						</view>
						<text class="clabe-text">{{ maskClabe(item.clabe) }}</text>
						<view class="card-bottom">
							<text class="holder-name">{{ maskName(item.holderName) }}</text>
<!--							<button class="delete-btn" @tap="deleteAccount(item.id)">-->
<!--								<uni-icons type="trash" size="16" color="rgba(var(--th-red-2-rgb), 0.92)"></uni-icons>-->
<!--							</button>-->
						</view>
					</view>
				</view>

				<view v-else class="empty-card">
					<view class="empty-icon">
						<uni-icons type="home" size="28" color="#8DAEC5"></uni-icons>
					</view>
					<text class="empty-title">{{ $t('paymentMethods.emptyTitle') }}</text>
					<text class="empty-desc">{{ $t('paymentMethods.emptyDesc') }}</text>
				</view>

				<view class="add-card-wrap">
					<button :class="['add-card-btn', { disabled: isCardLimitReached }]" @tap="openAddModal">
						<text class="add-plus">+</text>
						<text>{{ $t('paymentMethods.add') }}</text>
					</button>
					<text :class="['card-count-chip', { 'is-full': isCardLimitReached }]">{{ $t('paymentMethods.boundCount', { count: cardCountText }) }}</text>
				</view>

				<view class="notice-card">
					<uni-icons type="info" size="22" color="#8DAEC5"></uni-icons>
					<text>{{ $t('paymentMethods.tip') }}</text>
				</view>
			</view>
		</scroll-view>

		<view v-if="modalVisible" class="modal-layer" @tap.stop="closeAddModal">
			<view class="modal-sheet" @tap.stop>
				<view class="modal-head">
					<text class="modal-title">{{ $t('paymentMethods.addTitle') }}</text>
					<button class="modal-close" @tap="closeAddModal">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</button>
				</view>
				<view class="form-body">
					<view class="field">
						<text class="field-label">{{ $t('paymentMethods.accountType') }}</text>
						<view class="account-type-tabs">
							<button :class="['account-type-tab', { active: accountType === 'clabe' }]" @tap="switchAccountType('clabe')">CLABE</button>
							<button :class="['account-type-tab', { active: accountType === 'debit' }]" @tap="switchAccountType('debit')">{{ $t('paymentMethods.debitCard') }}</button>
						</view>
					</view>
					<transition :name="accountTypeTransition" mode="out-in">
						<view :key="accountType" class="account-form-panel">
					<view class="field">
						<text class="field-label">{{ $t('paymentMethods.bank') }}</text>
						<view class="bank-select-wrap">
							<button :class="['bank-select', { 'has-value': selectedBankName }]" @tap="toggleBankDropdown">
								<view class="bank-select-copy">
									<text class="bank-select-title">{{ selectedBankName || $t('paymentMethods.selectBank') }}</text>
									<text class="bank-select-desc">{{ selectedBankName ? $t('paymentMethods.bankSelected') : $t('paymentMethods.selectBank') }}</text>
								</view>
								<uni-icons :type="bankDropdownVisible ? 'up' : 'down'" size="15" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
							</button>
							<view v-if="bankDropdownVisible" class="bank-dropdown">
								<view v-for="item in bankList" :key="item.id" :class="['bank-option', { active: selectedBankId === item.id }]" @tap="selectBank(item)">
									<text>{{ item.bankName }}</text>
									<uni-icons v-if="selectedBankId === item.id" type="checkmarkempty" size="16" color="#97CFDA"></uni-icons>
								</view>
								<view v-if="!bankList.length" class="bank-option is-empty"><text>{{ $t('paymentMethods.bankEmpty') }}</text></view>
							</view>
						</view>
					</view>
					<view class="field">
						<text class="field-label">{{ accountType === 'clabe' ? $t('paymentMethods.clabe') : $t('paymentMethods.debitCardNumber') }}</text>
						<c-input
							v-if="accountType === 'clabe'"
							type="text"
							inputmode="numeric"
							:clabe-number="true"
							v-model="clabeInput"
							:maxlength="21"
							:placeholder="$t('paymentMethods.clabePlaceholder')"
							@input="onClabeInput"
							@clear="clearClabeInput"
						/>
						<c-input
							v-else
							type="text"
							inputmode="numeric"
							:card-number="true"
							v-model="debitCard"
							:maxlength="19"
							:placeholder="$t('paymentMethods.debitCardPlaceholder')"
							@input="onDebitCardInput"
							@clear="debitCard = ''"
						/>
						<text v-if="accountTip" :class="['field-tip', { 'is-error': !accountNumberValid }]">{{ accountTip }}</text>
					</view>
					<view class="field">
						<text class="field-label">{{ $t('paymentMethods.name') }}</text>
						<c-input
							type="text"
							v-model="form.holderName"
							:placeholder="$t('paymentMethods.namePlaceholder')"
						/>
					</view>
					<view v-if="hasBoundSafePassword !== false" class="field">
						<text class="field-label">{{ $t('paymentMethods.safePwd') }}</text>
						<view :class="['safe-password-input', { 'is-ready': safePasswordReady, 'is-active': safePwdVisible, 'is-error': safePasswordFieldError }]" @tap="openSafePasswordModal">
							<text :class="['safe-password-value', { 'is-placeholder': !safePasswordReady }]">{{ safePasswordReady ? '••••••' : $t('withdraw.payPwdDesc') }}</text>
						</view>
						<text v-if="safePasswordFieldError" class="field-tip is-error">{{ $t('paymentMethods.safePwdRequired') }}</text>
					</view>
					<view :class="['field', { 'has-security-tip': hasBoundSafePassword === false }]">
						<view class="default-switch-row">
							<view class="default-switch-copy">
								<text class="default-switch-title">{{ $t('paymentMethods.setAsDefault') }}</text>
								<text class="default-switch-desc">{{ $t('paymentMethods.setAsDefaultDesc') }}</text>
							</view>
							<button
								:class="['dark-switch', { 'is-on': form.isDefault }]"
								@tap="form.isDefault = !form.isDefault"
							>
								<view class="dark-switch-dot"></view>
							</button>
						</view>
					</view>
					<view v-if="hasBoundSafePassword === false" class="safe-password-hint-card">
						<view class="safe-password-hint-copy">
							<view class="safe-password-hint-title"><uni-icons type="locked" size="16" color="#97CFDA"></uni-icons><text>{{ $t('paymentMethods.safePwdHintTitle') }}</text></view>
							<text class="safe-password-hint-desc">{{ $t('paymentMethods.safePwdHintDesc') }}</text>
						</view>
						<button class="bind-safe-password-btn" @tap="goBindSafePassword">{{ $t('paymentMethods.safePwdActivate') }}</button>
					</view>
						</view>
					</transition>
				</view>
				<view class="modal-foot">
					<button class="save-btn" :disabled="!canSave" :class="{ disabled: !canSave }" @tap="saveAccount">{{ $t('paymentMethods.save') }}</button>
				</view>
			</view>
		</view>

		<view v-if="safePwdVisible" class="pin-layer" @tap.stop="closeSafePasswordModal">
			<view class="pin-sheet" @tap.stop>
				<view class="pin-handle"></view>
				<view class="pin-head">
					<view class="pin-icon">
						<uni-icons type="locked" size="26" color="#97CFDA"></uni-icons>
					</view>
					<button class="pin-close" @tap="closeSafePasswordModal">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.72)"></uni-icons>
					</button>
				</view>
				<text class="pin-title">{{ $t('withdraw.payPwdTitle') }}</text>
				<text class="pin-desc">{{ $t('withdraw.payPwdDesc') }}</text>
				<view class="pin-row">
					<view
						v-for="i in 6"
						:key="i"
						:class="['pin-cell', { 'is-filled': safePasswordDigits.length >= i, 'is-focus': safePasswordDigits.length === i - 1 && !safePwdError }]"
					>
						<view v-if="safePasswordDigits.length >= i" class="pin-fill"></view>
						<view v-else-if="safePasswordDigits.length === i - 1 && !safePwdError" class="pin-cursor"></view>
					</view>
				</view>
				<view class="pin-error-row">
					<template v-if="safePwdError">
						<uni-icons type="info" size="13" color="var(--th-danger)"></uni-icons>
						<text class="pin-error-text">{{ safePwdError }}</text>
					</template>
				</view>
				<view class="pin-numpad">
					<view
						v-for="(row, rowIndex) in numpadRows"
						:key="rowIndex"
						class="pin-numpad-row"
					>
						<view
							v-for="(key, keyIndex) in row"
							:key="keyIndex"
							:class="['pin-numpad-key', { 'is-blank': key === '', 'is-del': key === 'del' }]"
							@tap="tapSafePwdKey(key)"
						>
							<text v-if="key !== '' && key !== 'del'" class="pin-key-num">{{ key }}</text>
							<text v-else-if="key === 'del'" class="pin-key-del">⌫</text>
						</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { addTakeCard, checkTakePassword, getBankActiveList, getPayPasswordBound, getSelectedTakeCard, getTakeCardList, setTakeCardDefault } from '@/api/profile.js'
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { navigateBackWithProgress, reLaunchWithProgress } from '@/utils/route-progress.js'

	const BANK_LIST_CACHE_KEY = 'payment_methods_bank_list_cache'
	const BANK_LIST_CACHE_TTL = 10 * 60 * 1000

	const BANK_MAP = {
		'002': 'Citibanamex',
		'012': 'BBVA México',
		'014': 'Santander',
		'021': 'HSBC México',
		'030': 'Banco del Bajío',
		'036': 'Inbursa',
		'044': 'Scotiabank',
		'058': 'Banregio',
		'062': 'Afirme',
		'072': 'Banorte',
		'127': 'Azteca',
		'137': 'Bancoppel',
		'646': 'STP'
	}

	const MAX_CARD_COUNT = 3

	export default {
		name: 'PaymentMethodsPage',
		data() {
			return {
				accounts: [],
				modalVisible: false,
				safePwdVisible: false,
				safePasswordDigits: [],
				safePwdError: '',
				safePasswordFieldError: false,
				checkingPlayerState: false,
				hasBoundSafePassword: null,
				bankList: [],
				selectedBankId: null,
				selectedBankName: '',
				bankDropdownVisible: false,
				numpadRows: [
					['1', '2', '3'],
					['4', '5', '6'],
					['7', '8', '9'],
					['', '0', 'del']
				],
				form: {
					clabe: '',
					holderName: '',
					isDefault: false
				},
				clabeFocus: '',
				clabeInputVersion: 0,
				clabeParts: {
					bank: '',
					branch: '',
					account: '',
					check: ''
				},
				accountType: 'clabe',
				clabeInput: '',
				debitCard: '',
				accountTypeTransition: 'account-slide-left'
			}
		},
		computed: {
			normalizedClabe() {
				return `${this.clabeParts.bank}${this.clabeParts.branch}${this.clabeParts.account}${this.clabeParts.check}`.replace(/\D/g, '').slice(0, 18)
			},
			formattedClabe() {
				const clabe = this.normalizedClabe
				return [clabe.slice(0, 3), clabe.slice(3, 6), clabe.slice(6, 17), clabe.slice(17, 18)]
					.filter(Boolean)
					.join(' ')
			},
			clabeValid() {
				return this.normalizedClabe.length === 18
			},
			clabeTip() {
				if (!this.normalizedClabe) return ''
				if (this.normalizedClabe.length < 18) return this.$t('paymentMethods.clabeRemain', { count: 18 - this.normalizedClabe.length })
				if (!this.clabeValid) return this.$t('paymentMethods.clabeInvalid')
				return this.$t('paymentMethods.clabeOkUnknown')
			},
			normalizedDebitCard() {
				return String(this.debitCard || '').replace(/\D/g, '').slice(0, 16)
			},
			accountNumberValid() {
				return this.accountType === 'clabe'
					? this.clabeValid
					: this.isValidDebitCard(this.normalizedDebitCard)
			},
			normalizedAccountNumber() {
				return this.accountType === 'clabe' ? this.normalizedClabe : this.normalizedDebitCard
			},
			accountTip() {
				if (this.accountType === 'clabe') return this.clabeTip
				if (!this.normalizedDebitCard) return ''
				if (!this.accountNumberValid) return this.$t('paymentMethods.debitCardInvalid')
				return this.$t('paymentMethods.debitCardValid')
			},
			canSave() {
				return this.accountNumberValid && !!this.selectedBankId && String(this.form.holderName || '').trim().length >= 2
			},
			safePasswordReady() {
				return this.safePasswordDigits.length === 6
			},
			cardCountText() {
				return `${this.accounts.length}/${MAX_CARD_COUNT}`
			},
			isCardLimitReached() {
				return this.accounts.length >= MAX_CARD_COUNT
			}
		},
		created() {
			this.bootPaymentPage()
		},
		onShow() {
			this.bootPaymentPage()
		},
		methods: {
			bootPaymentPage() {
				// cardList / 银行卡列表没有 @PassToken
				if (!isLoggedIn(getAuthSession())) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						requireLoginOrLeave()
					}
					return
				}
				this._loginGateShown = false
				this.loadAccounts()
			},
			switchAccountType(type) {
				const nextType = type === 'debit' ? 'debit' : 'clabe'
				if (nextType === this.accountType) return
				this.accountTypeTransition = nextType === 'debit' ? 'account-slide-left' : 'account-slide-right'
				this.accountType = nextType
				this.bankDropdownVisible = false
				this.clabeFocus = this.accountType === 'clabe' ? 'bank' : ''
			},
			onDebitCardInput(event) {
				const rawValue = event && event.detail ? event.detail.value : event
				const digits = String(rawValue || '').replace(/\D/g, '').slice(0, 16)
				this.debitCard = digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
			},
			onClabeInput(event) {
				const rawValue = event && event.detail ? event.detail.value : event
				const clabe = String(rawValue || '').replace(/\D/g, '').slice(0, 18)
				this.clabeParts = {
					bank: clabe.slice(0, 3),
					branch: clabe.slice(3, 6),
					account: clabe.slice(6, 17),
					check: clabe.slice(17, 18)
				}
				this.clabeInput = this.formattedClabe
			},
			clearClabeInput() {
				this.clabeInput = ''
				this.clabeParts = {
					bank: '',
					branch: '',
					account: '',
					check: ''
				}
			},
			isValidDebitCard(value) {
				const digits = String(value || '').replace(/\D/g, '')
				return /^\d{16}$/.test(digits)
			},
			readCachedBankList() {
				try {
					const cache = uni.getStorageSync(BANK_LIST_CACHE_KEY)
					if (!cache || !Array.isArray(cache.list)) return null
					if (Date.now() - Number(cache.time || 0) > BANK_LIST_CACHE_TTL) return null
					return cache.list
				} catch (error) {
					return null
				}
			},
			writeCachedBankList(list) {
				try {
					uni.setStorageSync(BANK_LIST_CACHE_KEY, {
						time: Date.now(),
						list
					})
				} catch (error) {}
			},
			async loadBankList() {
				const cached = this.readCachedBankList()
				if (cached) {
					this.bankList = cached
					return cached
				}
				try {
					const list = await getBankActiveList()
					this.bankList = Array.isArray(list) ? list : []
					this.writeCachedBankList(this.bankList)
					return this.bankList
				} catch (error) {
					this.bankList = []
					uni.showToast({
						title: (error && error.message) || this.$t('paymentMethods.bankLoadFail'),
						icon: 'none'
					})
					return []
				}
			},
			toggleBankDropdown() {
				if (!this.bankList.length) {
					this.loadBankList()
				}
				this.bankDropdownVisible = !this.bankDropdownVisible
			},
			selectBank(item) {
				this.selectedBankId = item && item.id
				this.selectedBankName = (item && item.bankName) || ''
				this.bankDropdownVisible = false
			},
			onClabePartInput(key, event, maxLength) {
				const raw = String(event && event.detail ? event.detail.value : '')
				const normalized = raw.replace(/\D/g, '').slice(0, 18)
				const nextValue = normalized.slice(0, maxLength)
				const hasInvalidChars = /\D/.test(raw)
				if (hasInvalidChars) {
					if (event && event.detail) event.detail.value = nextValue
					if (event && event.target) event.target.value = nextValue
				}
				if (normalized.length === 18) {
					this.fillClabeParts(normalized)
					return
				}
				const prevValue = String(this.clabeParts[key] || '')
				if (hasInvalidChars && nextValue === prevValue) {
					this.refreshClabeInputs()
					this.setClabeFocus(key)
					return
				}
				const isDelete = normalized.length < prevValue.length
				if (!isDelete && prevValue.length >= maxLength) {
					this.refreshClabeInputs()
					this.focusNextClabePart(key)
					return
				}
				this.clabeParts = {
					...this.clabeParts,
					[key]: nextValue
				}
				if (normalized.length >= maxLength) {
					this.focusNextClabePart(key)
				}
			},
			onClabePaste(event) {
				const text = String((event && event.clipboardData && event.clipboardData.getData('text')) || '')
				const normalized = text.replace(/\D/g, '').slice(0, 18)
				if (normalized.length === 18) {
					this.fillClabeParts(normalized)
				}
			},
			fillClabeParts(value, focusKey = '') {
				const clabe = String(value || '').replace(/\D/g, '').slice(0, 18)
				this.clabeParts = {
					bank: clabe.slice(0, 3),
					branch: clabe.slice(3, 6),
					account: clabe.slice(6, 17),
					check: clabe.slice(17, 18)
				}
				this.refreshClabeInputs()
				this.setClabeFocus(focusKey)
			},
			clearClabe() {
				this.clabeParts = {
					bank: '',
					branch: '',
					account: '',
					check: ''
				}
				this.refreshClabeInputs()
				this.setClabeFocus('bank')
			},
			focusNextClabePart(key) {
				const nextMap = {
					bank: 'branch',
					branch: 'account',
					account: 'check',
					check: ''
				}
				this.setClabeFocus(nextMap[key] || '')
			},
			setClabeFocus(key) {
				this.clabeFocus = ''
				this.$nextTick(() => {
					this.clabeFocus = key || ''
				})
			},
			refreshClabeInputs() {
				this.clabeInputVersion += 1
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					navigateBackWithProgress({ delta: 1 })
					return
				}
				reLaunchWithProgress({ url: '/account' })
			},
			// 后端「默认卡」以 GET /user/takeCard/1 返回的当前选中卡为准（列表 takeCard/2 的 status 不一定带 1）
			mapTakeCard(item, selected) {
				const card = String(item && item.card ? item.card : '')
				const bankCode = card.slice(0, 3)
				const storedType = String(item && item.type != null ? item.type : '')
				const typeParts = storedType.split('|')
				const hasAccountType = typeParts.length > 1 && (typeParts[0] === 'CLABE' || typeParts[0] === 'DEBIT_CARD')
				const bank = (this.bankList || []).find((b) => String(b && b.id) === storedType)
				return {
					id: item.id,
					bankCode,
					bankName: hasAccountType
						? typeParts.slice(1).join(' · ')
						: ((bank && bank.bankName) || storedType || BANK_MAP[bankCode] || '--'),
					accountType: hasAccountType && typeParts[0] === 'DEBIT_CARD' ? this.$t('paymentMethods.debitCard') : 'CLABE',
					clabe: card,
					holderName: item.name || '',
					isDefault: this.isSelectedCard(item, selected)
				}
			},
			// 当前选中卡判定：优先按 takeCard/1 返回的 id / 卡号匹配，兜底才看列表里的 status === 1
			isSelectedCard(item, selected) {
				if (selected && typeof selected === 'object') {
					if (selected.id != null && item && item.id != null) {
						return String(selected.id) === String(item.id)
					}
					if (selected.card && item && item.card) {
						return String(selected.card) === String(item.card)
					}
				}
				return Number(item && item.status) === 1
			},
			async loadAccounts() {
				if (!isLoggedIn(getAuthSession())) return
				try {
					// 银行名要靠 bankActiveList 映射，先确保列表在手
					if (!this.bankList.length) await this.loadBankList()
					const list = await getTakeCardList()
					// 当前选中卡单独取：列表里 status 未必标记
					let selected = null
					try {
						selected = await getSelectedTakeCard()
					} catch (error) {
						selected = null
					}
					this.accounts = list.map((item) => this.mapTakeCard(item, selected))
				} catch (error) {
					this.accounts = []
				}
			},
			async openAddModal() {
				if (this.isCardLimitReached) {
					uni.showToast({ title: this.$t('paymentMethods.limitTitle', { count: MAX_CARD_COUNT }), icon: 'none' })
					return
				}
				if (this.checkingPlayerState) return
				this.checkingPlayerState = true
				try {
					// 旧接口 /user/getPlayerSate 已 404，改看 gameUser.take_password
					this.hasBoundSafePassword = await getPayPasswordBound()
					if (!this.hasBoundSafePassword) {
						uni.showModal({
							title: this.$t('paymentMethods.bindSafeTitle'),
							content: this.$t('paymentMethods.bindSafeContent'),
							confirmText: this.$t('paymentMethods.goBind'),
							cancelText: this.$t('paymentMethods.later'),
							success: (modalRes) => {
								if (modalRes.confirm) {
									uni.navigateTo({
										url: '/change-pay-pwd?mode=bind'
									})
									return
								}
								this.openBankFormModal()
							}
						})
						return
					}
					this.openBankFormModal()
				} catch (error) {
					uni.showToast({
						title: (error && error.message) || this.$t('profile.saveFail'),
						icon: 'none'
					})
				} finally {
					this.checkingPlayerState = false
				}
			},
			openSafePasswordModal() {
				this.safePwdError = ''
				this.safePasswordFieldError = false
				this.safePwdVisible = true
			},
			goBindSafePassword() {
				this.closeAddModal()
				uni.navigateTo({ url: '/change-pay-pwd?mode=bind' })
			},
			closeSafePasswordModal() {
				this.safePwdVisible = false
				this.safePwdError = ''
				this.safePasswordFieldError = false
			},
			tapSafePwdKey(key) {
				if (key === '') return
				if (key === 'del') {
					this.safePasswordDigits = this.safePasswordDigits.slice(0, -1)
					this.safePwdError = ''
					return
				}
				if (this.safePasswordDigits.length >= 6) return
				this.safePwdError = ''
				this.safePasswordDigits = [...this.safePasswordDigits, key]
				if (this.safePasswordDigits.length === 6) {
					setTimeout(() => this.confirmSafePassword(), 180)
				}
			},
			confirmSafePassword() {
				if (!this.safePasswordReady) {
					this.safePwdError = this.$t('withdraw.pinRequired')
					return
				}
				this.safePwdVisible = false
				this.safePwdError = ''
				this.safePasswordFieldError = false
			},
			openBankFormModal() {
				this.form = {
					clabe: '',
					holderName: '',
					isDefault: this.accounts.length === 0
				}
				this.selectedBankId = null
				this.selectedBankName = ''
				this.bankDropdownVisible = false
				this.accountType = 'clabe'
				this.clabeInput = ''
				this.debitCard = ''
				this.clabeParts = {
					bank: '',
					branch: '',
					account: '',
					check: ''
				}
				this.refreshClabeInputs()
				this.setClabeFocus('bank')
				this.safePasswordDigits = []
				this.safePwdError = ''
				this.safePasswordFieldError = false
				this.modalVisible = true
				this.loadBankList()
			},
			closeAddModal() {
				this.modalVisible = false
				this.safePwdVisible = false
				this.bankDropdownVisible = false
				this.clabeFocus = ''
				this.safePasswordDigits = []
				this.safePwdError = ''
				this.safePasswordFieldError = false
			},
			async saveAccount() {
				if (!this.canSave) return
				if (this.hasBoundSafePassword === true && !this.safePasswordReady) {
					this.safePasswordFieldError = true
					return
				}
				const cardNumber = this.normalizedAccountNumber
				const exists = this.accounts.some((item) => item.clabe === cardNumber)
				if (exists) {
					uni.showToast({ title: this.$t('paymentMethods.clabeInvalid'), icon: 'none' })
					return
				}
				// 后端不再随添加卡一起收支付密码，改为先单独校验（PUT /user/takeCard/1）
				if (this.hasBoundSafePassword === true) {
					let passed = false
					try {
						passed = await checkTakePassword(this.safePasswordDigits.join(''))
					} catch (error) {
						uni.showToast({
							title: (error && error.message) || this.$t('profile.saveFail'),
							icon: 'none'
						})
						return
					}
					if (!passed) {
						this.safePasswordFieldError = true
						this.safePwdError = this.$t('withdraw.pinError')
						this.safePasswordDigits = []
						return
					}
				}
				try {
					await addTakeCard({
						card: cardNumber,
						name: String(this.form.holderName || '').trim(),
						bankId: this.selectedBankId
					})
				} catch (error) {
					uni.showToast({
						title: (error && error.message) || this.$t('profile.saveFail'),
						icon: 'none'
					})
					return
				}
				const wantDefault = this.form.isDefault === true
				this.closeAddModal()
				await this.loadAccounts()
				// 后端添加时不接受 isDefault，勾了「设为默认」就再切一次选中
				if (wantDefault) {
					const added = this.accounts.find((item) => item.clabe === cardNumber)
					if (added && !added.isDefault) {
						try {
							await setTakeCardDefault(added.id)
							await this.loadAccounts()
						} catch (error) {}
					}
				}
				uni.showToast({ title: this.$t('profile.saveSuccess'), icon: 'success' })
			},
			async setDefault(id) {
				try {
					// DELETE /user/takeCard/{id}：切换后端当前选中卡
					await setTakeCardDefault(id)
					await this.loadAccounts()
					uni.showToast({ title: this.$t('paymentMethods.setDefaultSuccess'), icon: 'success' })
				} catch (error) {
					uni.showToast({
						title: (error && error.message) || this.$t('paymentMethods.setDefaultFail'),
						icon: 'none'
					})
				}
			},
			deleteAccount(id) {
				uni.showModal({
					title: this.$t('paymentMethods.deleteTitle'),
					content: this.$t('paymentMethods.deleteContent'),
					confirmText: this.$t('paymentMethods.deleteConfirm'),
					confirmColor: '#ff5a6f',
					success: (res) => {
						if (!res.confirm) return
						const deletedDefault = this.accounts.some((item) => item.id === id && item.isDefault)
						const next = this.accounts.filter((item) => item.id !== id)
						if (deletedDefault && next.length) next[0].isDefault = true
						this.accounts = next
					}
				})
			},
			maskClabe(value) {
				const clabe = String(value || '')
				if (clabe.length !== 18) return clabe
				return `${clabe.slice(0, 4)} ${clabe.slice(4, 8)} **** **** ${clabe.slice(-2)}`
			},
			maskName(value) {
				const text = String(value || '').trim().toUpperCase()
				if (!text) return '--'
				const parts = text.split(/\s+/)
				return parts.map((part, index) => {
					if (part.length <= 2) return part
					const mask = '*'.repeat(Math.min(4, part.length - (index === 0 ? 2 : 1)))
					return index === 0 ? `${part.slice(0, 2)}${mask}` : `${part.slice(0, 1)}${mask}`
				}).join(' ')
			},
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
		color: inherit;
		font: inherit;
		line-height: normal;
	}

	button::after {
		display: none;
	}

	.payment-page {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		background: var(--th-bg);
		color: var(--th-tx);
		overflow: hidden;
	}

	.page-bg {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: var(--th-bg);
	}

	.page-header {
		position: relative;
		z-index: 2;
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 22rpx;
		padding: calc(var(--status-bar-height, 0px) + 28rpx) 32rpx 18rpx;
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 78rpx;
		height: 78rpx;
		border-radius: 50%;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.14);
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.header-copy {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.header-title {
		font-size: 34rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
	}

	.header-desc {
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.52);
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		flex: 1;
		height: 0;
		min-height: 0;
		background: transparent;
	}

	.page-content {
		padding: 24rpx 32rpx 70rpx;
	}

	.account-list {
		display: flex;
		flex-direction: column;
		gap: 22rpx;
	}

	.bank-card,
	.empty-card {
		border-radius: 20rpx;
		border: 1rpx solid rgba(63, 145, 204, 0.28);
		background: rgba(10, 12, 16, 0.96);
		box-shadow: none;
	}

	.bank-card {
		padding: 24rpx;
	}

	.bank-card.is-default {
		border-color: rgba(var(--th-accent-rgb), 0.30);
		background:
			radial-gradient(circle at 90% 0%, rgba(var(--th-accent-rgb), 0.10), transparent 42%),
			rgba(var(--th-dk-091420-rgb), 0.94);
	}

	.bank-card-top,
	.card-bottom {
		display: flex;
		align-items: center;
	}

	.bank-card-top {
		gap: 18rpx;
	}

	.bank-icon,
	.empty-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 16rpx;
		background: rgba(63, 145, 204, 0.14);
		color: #8DAEC5;
	}

	.bank-icon {
		width: 62rpx;
		height: 62rpx;
	}

	.bank-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 4rpx;
	}

	.bank-name {
		font-size: 28rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
	}

	.bank-type,
	.holder-name {
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.55);
	}

	.bank-type:not(.bank-account-type) {
		display: none;
	}

	.default-radio {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 42rpx;
		height: 42rpx;
		padding: 0;
		border: 2rpx solid rgba(var(--th-tx-rgb), 0.36);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.04);
		transition: border-color 180ms ease, background 180ms ease, box-shadow 180ms ease;
	}

	.default-radio.is-checked {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.16);
		box-shadow: 0 0 14rpx rgba(var(--th-accent-rgb), 0.20);
	}

	.default-radio-dot {
		width: 16rpx;
		height: 16rpx;
		border-radius: 50%;
		background: transparent;
		transform: scale(0.5);
		transition: transform 180ms ease, background 180ms ease;
	}

	.default-radio.is-checked .default-radio-dot {
		background: var(--th-accent-glow);
		transform: scale(1);
	}

	.default-selection {
		display: flex;
		align-items: center;
		gap: 10rpx;
		flex-shrink: 0;
	}

	.default-priority-text {
		color: var(--th-accent-glow);
		font-size: 20rpx;
		font-weight: 900;
		white-space: nowrap;
	}

	.clabe-text {
		display: block;
		margin-top: 26rpx;
		font-size: 30rpx;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
		letter-spacing: 2rpx;
		color: rgba(var(--th-ink-rgb), 0.92);
	}

	.card-bottom {
		justify-content: space-between;
		margin-top: 18rpx;
	}

	.delete-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 52rpx;
		height: 52rpx;
		border-radius: 14rpx;
		background: rgba(var(--th-red-2-rgb), 0.08);
	}

	.empty-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 54rpx 24rpx;
		text-align: center;
	}

	.empty-icon {
		width: 76rpx;
		height: 76rpx;
	}

	.empty-title {
		margin-top: 18rpx;
		font-size: 30rpx;
		font-weight: 900;
		color: #8DAEC5;
	}

	.empty-desc {
		margin-top: 8rpx;
		font-size: 24rpx;
		font-weight: 700;
		color: #76828B;
	}

	.add-card-wrap {
		position: relative;
		margin-top: 24rpx;
	}

	.add-card-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		width: 100%;
		height: 96rpx;
		border-radius: 20rpx;
		border: 3rpx dashed rgba(var(--th-accent-rgb), 0.55);
		color: var(--th-tx-strong);
		font-size: 28rpx;
		font-weight: 900;
	}

	.add-card-btn.disabled {
		opacity: 0.48;
	}

	.add-plus {
		font-size: 34rpx;
		color: var(--th-accent);
	}

	.card-count-chip {
		position: absolute;
		right: 18rpx;
		top: 50%;
		padding: 7rpx 14rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: var(--th-accent);
		font-size: 21rpx;
		font-weight: 900;
		transform: translateY(-50%);
	}

	.card-count-chip.is-full {
		background: rgba(var(--th-danger-3-rgb), 0.14);
		color: #ff7a8d;
	}

	.notice-card {
		display: flex;
		align-items: flex-start;
		gap: 14rpx;
		margin-top: 28rpx;
		padding: 22rpx;
		border-radius: 18rpx;
		background: rgba(var(--th-accent-rgb), 0.08);
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 23rpx;
		line-height: 1.55;
	}

	.modal-layer {
		position: fixed;
		inset: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 32rpx;
		background: rgba(0, 0, 0, 0.68);
		backdrop-filter: blur(10rpx);
	}

	.modal-sheet {
		width: 100%;
		max-width: 660rpx;
		box-sizing: border-box;
		/* 对齐首页：去掉  图片花边，原 24rpx border 的内缩改用 padding */
		padding: 24rpx;
		border: 1px solid rgba(120, 171, 207, 0.22);
		border-radius: 20px;
		background-color: #131C2E;
		background-image: radial-gradient(130% 130% at 15% 10%, #1E2C47 0%, #131C2E 100%);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 24rpx 64rpx rgba(0, 0, 0, 0.55);
		overflow: visible;
		animation: safeModalIn 200ms ease-out;
	}

	.modal-head,
	.modal-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 26rpx 30rpx;
	}

	.modal-head {
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.modal-title {
		font-size: 32rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
	}

	.modal-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 60rpx;
		height: 60rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.form-body {
		padding: 26rpx 30rpx 8rpx;
	}

	.field {
		margin-bottom: 24rpx;
	}

	.field.has-security-tip {
		margin-bottom: 0;
	}

	.field-label {
		display: block;
		margin-bottom: 12rpx;
		font-size: 24rpx;
		font-weight: 900;
		color: rgba(var(--th-tx-rgb), 0.74);
	}

	.account-type-tabs {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10rpx;
		padding: 8rpx;
		border: 1rpx solid rgba(var(--th-steel-rgb), 0.2);
		border-radius: 16rpx;
		background: rgba(var(--th-dk-05101b-rgb), 0.68);
	}

	.account-type-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: 64rpx;
		padding: 0;
		border-radius: 11rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 850;
		line-height: 1;
	}

	.account-type-tab.active {
		color: var(--th-white);
		background: var(--th-accent);
		box-shadow: 0 6rpx 14rpx rgba(var(--th-accent-rgb), 0.28);
	}

	.field-tip {
		display: block;
		margin-top: 10rpx;
		font-size: 22rpx;
		font-weight: 800;
		color: var(--th-accent-glow);
	}

	.field-tip.is-error {
		color: var(--th-danger-2);
	}

	.clabe-split-row {
		display: flex;
		align-items: center;
		gap: 10rpx;
		width: 100%;
	}

	.account-form-panel {
		width: 100%;
	}

	.account-slide-left-enter-active,
	.account-slide-left-leave-active,
	.account-slide-right-enter-active,
	.account-slide-right-leave-active {
		transition: opacity 220ms ease, transform 220ms cubic-bezier(0.22, 0.8, 0.28, 1);
	}

	.account-slide-left-enter,
	.account-slide-left-enter-from,
	.account-slide-right-leave-to {
		opacity: 0;
		transform: translateX(38rpx);
	}

	.account-slide-left-leave-to,
	.account-slide-right-enter,
	.account-slide-right-enter-from {
		opacity: 0;
		transform: translateX(-38rpx);
	}

	.clabe-part {
		box-sizing: border-box;
		height: 86rpx;
		padding: 0 16rpx;
		border-radius: 12rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.06);
		color: rgba(var(--th-ink-rgb), 0.94);
		font-size: 26rpx;
		font-weight: 800;
		line-height: 86rpx;
	}

	.clabe-part:focus {
		border-color: rgba(var(--th-accent-rgb), 0.8);
		background: rgba(var(--th-accent-rgb), 0.08);
	}

	.clabe-part.bank-code,
	.clabe-part.branch-code {
		width: 102rpx;
	}

	.clabe-part.account-code {
		flex: 1;
		min-width: 0;
	}

	.clabe-part.check-code {
		width: 72rpx;
		text-align: center;
	}

	.clabe-clear-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 58rpx;
		height: 58rpx;
		padding: 0;
		border-radius: 50%;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		background: rgba(var(--th-ink-rgb), 0.06);
		line-height: 1;
	}

	.clabe-clear-btn::after {
		border: 0;
	}

	.bank-preview {
		display: flex;
		align-items: center;
		min-height: 80rpx;
		padding: 0 20rpx;
		border-radius: 14rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.10);
		background: rgba(var(--th-ink-rgb), 0.05);
		color: rgba(var(--th-tx-rgb), 0.45);
		font-size: 26rpx;
		font-weight: 800;
	}

	.bank-preview.is-known {
		border-color: rgba(var(--th-accent-rgb), 0.22);
		background: rgba(var(--th-accent-rgb), 0.08);
		color: var(--th-accent-glow);
	}

	.bank-select-wrap {
		position: relative;
	}

	.bank-select {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
		width: 100%;
		min-height: 86rpx;
		padding: 0 20rpx;
		border-radius: 14rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.10);
		background: rgba(var(--th-ink-rgb), 0.05);
		text-align: left;
	}

	.bank-select.has-value {
		border-color: rgba(var(--th-accent-rgb), 0.22);
		background: rgba(var(--th-accent-rgb), 0.08);
	}

	.bank-select::after {
		border: 0;
	}

	.bank-select-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 4rpx;
	}

	.bank-select-title {
		overflow: hidden;
		color: rgba(var(--th-tx-rgb), 0.92);
		font-size: 27rpx;
		font-weight: 900;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.bank-select.has-value .bank-select-title {
		color: var(--th-accent);
	}

	.bank-select-desc {
		overflow: hidden;
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: 20rpx;
		font-weight: 800;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.bank-dropdown {
		position: absolute;
		left: 0;
		right: 0;
		top: calc(100% + 10rpx);
		z-index: 20;
		max-height: 360rpx;
		overflow-y: auto;
		border-radius: 16rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.20);
		background: rgba(var(--th-dk-0a1928-rgb), 0.98);
		box-shadow: 0 22rpx 52rpx rgba(var(--th-shadow-rgb), 0.36);
	}

	.bank-option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14rpx;
		min-height: 72rpx;
		padding: 0 20rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		color: rgba(var(--th-tx-rgb), 0.82);
		font-size: 24rpx;
		font-weight: 850;
	}

	.bank-option:last-child {
		border-bottom: 0;
	}

	.bank-option.active {
		background: rgba(var(--th-accent-rgb), 0.10);
		color: var(--th-accent-glow);
	}

	.bank-option.is-empty {
		justify-content: center;
		color: rgba(154, 174, 194, 0.66);
	}

	.default-switch-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18rpx;
		min-height: 88rpx;
		padding: 16rpx 18rpx;
		border-radius: 16rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.10);
		background: rgba(var(--th-ink-rgb), 0.05);
	}

	.default-switch-copy {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 6rpx;
	}

	.default-switch-title {
		font-size: 25rpx;
		font-weight: 900;
		color: rgba(var(--th-ink-rgb), 0.92);
	}

	.default-switch-desc {
		font-size: 22rpx;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.85);
	}

	.dark-switch {
		position: relative;
		width: 86rpx;
		height: 48rpx;
		flex: 0 0 86rpx;
		border-radius: 999rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.12);
		box-shadow: inset 0 0 0 1rpx rgba(var(--th-ink-rgb), 0.04);
		transition: background 180ms ease, border-color 180ms ease;
	}

	.dark-switch.is-on {
		border-color: rgba(var(--th-accent-rgb), 0.38);
		background: var(--th-accent);
		box-shadow: 0 10rpx 26rpx rgba(var(--th-accent-rgb), 0.18);
	}

	.dark-switch-dot {
		position: absolute;
		left: 6rpx;
		top: 50%;
		width: 36rpx;
		height: 36rpx;
		border-radius: 50%;
		background: rgba(var(--th-tx-rgb), 0.92);
		box-shadow: 0 6rpx 14rpx rgba(var(--th-shadow-rgb), 0.28);
		transform: translateY(-50%);
		transition: left 180ms ease, background 180ms ease;
	}

	.dark-switch.is-on .dark-switch-dot {
		left: 44rpx;
		background: var(--th-white);
	}

	.safe-password-input {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		min-height: 80rpx;
		padding: 0 20rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.10);
		border-radius: 14rpx;
		background: rgba(var(--th-ink-rgb), 0.05);
	}

	.safe-password-input.is-active {
		border-color: rgba(var(--th-accent-rgb), 0.64);
		background: rgba(var(--th-accent-rgb), 0.06);
	}

	.safe-password-input.is-error {
		border-color: rgba(255, 91, 111, 0.78);
		background: rgba(255, 91, 111, 0.07);
	}

	.safe-password-hint-card {
		display: flex;
		align-items: center;
		gap: 16rpx;
		min-height: 104rpx;
		margin: 16rpx 0 24rpx;
		padding: 18rpx 20rpx;
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.28);
		border-left: 6rpx solid var(--th-gold);
		border-radius: 16rpx;
		background: rgba(var(--th-gold-rgb), 0.08);
	}

	.safe-password-hint-copy {
		min-width: 0;
		flex: 1;
	}

	.safe-password-hint-title {
		display: flex;
		align-items: center;
		gap: 9rpx;
		color: var(--th-tx-strong);
		font-size: 24rpx;
		font-weight: 900;
	}

	.safe-password-hint-desc {
		display: block;
		margin-top: 7rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 21rpx;
		font-weight: 600;
		line-height: 1.42;
	}

	.bind-safe-password-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
		min-width: 132rpx;
		height: 62rpx;
		padding: 0 18rpx;
		border-radius: 14rpx;
		background: var(--th-accent);
		color: var(--th-white);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
		text-align: center;
		box-shadow: 0 6rpx 16rpx rgba(var(--th-accent-rgb), 0.22);
	}

	.safe-password-value {
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
		letter-spacing: 7rpx;
	}

	.safe-password-value.is-placeholder {
		color: rgba(var(--th-tx-rgb), 0.30);
		font-size: 26rpx;
		font-weight: 400;
		letter-spacing: 0;
	}

	.modal-foot {
		padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.save-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 86rpx;
		line-height: 1;
		border-radius: 18rpx;
		background: var(--th-accent);
		color: var(--th-white);
		font-size: 28rpx;
		font-weight: 900;
		text-align: center;
		box-shadow: 0 14rpx 32rpx rgba(var(--th-accent-rgb), 0.22);
	}

	.save-btn.disabled {
		background: rgba(var(--th-accent-rgb), 0.35);
		color: rgba(255, 255, 255, 0.85);
		box-shadow: none;
		opacity: 1;
	}

	.pin-layer {
		position: fixed;
		inset: 0;
		z-index: 42;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		background: rgba(0, 0, 0, 0.70);
		backdrop-filter: blur(10rpx);
	}

	.pin-sheet {
		position: relative;
		width: 100%;
		box-sizing: border-box;
		padding: 18rpx 34rpx calc(22rpx + env(safe-area-inset-bottom));
		border-radius: 30rpx 30rpx 0 0;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background:
			radial-gradient(circle at 50% 0%, rgba(var(--th-accent-rgb), 0.14), transparent 42%),
			linear-gradient(180deg, rgba(var(--th-dk-0d1f30-rgb), 0.98), rgba(var(--th-dk-050f18-rgb), 0.99));
		box-shadow: 0 -24rpx 80rpx rgba(var(--th-shadow-rgb), 0.50);
		animation: pinSheetIn 220ms ease-out;
	}

	.pin-handle {
		width: 70rpx;
		height: 8rpx;
		margin: 0 auto 20rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-tx-rgb), 0.22);
	}

	.pin-head {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.pin-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 78rpx;
		height: 78rpx;
		border-radius: 22rpx;
		border: 1rpx solid rgba(var(--th-accent-rgb), 0.26);
		background: rgba(var(--th-accent-rgb), 0.12);
		box-shadow: 0 16rpx 42rpx rgba(var(--th-accent-rgb), 0.14);
	}

	.pin-close {
		position: absolute;
		right: 0;
		top: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 58rpx;
		height: 58rpx;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
		transform: translateY(-50%);
	}

	.pin-title {
		display: block;
		margin-top: 20rpx;
		font-size: 34rpx;
		font-weight: 900;
		color: var(--th-tx-strong);
		text-align: center;
	}

	.pin-desc {
		display: block;
		margin-top: 12rpx;
		font-size: 24rpx;
		line-height: 1.55;
		font-weight: 700;
		color: rgba(var(--th-tx-rgb), 0.85);
		text-align: center;
	}

	.pin-row {
		display: flex;
		justify-content: center;
		gap: 16rpx;
		margin-top: 34rpx;
	}

	.pin-cell {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 74rpx;
		height: 78rpx;
		border-radius: 16rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	.pin-cell.is-filled {
		border-color: rgba(var(--th-accent-rgb), 0.5);
		background: rgba(var(--th-accent-rgb), 0.1);
	}

	.pin-cell.is-focus {
		border-color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.07);
		box-shadow: 0 0 0 4rpx rgba(var(--th-accent-rgb), 0.12);
	}

	.pin-fill {
		width: 18rpx;
		height: 18rpx;
		border-radius: 50%;
		background: var(--th-accent);
	}

	.pin-cursor {
		width: 4rpx;
		height: 28rpx;
		border-radius: 999rpx;
		background: var(--th-accent);
		animation: pinCursorBlink 1s infinite;
	}

	.pin-error-row {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		min-height: 46rpx;
		margin-top: 10rpx;
	}

	.pin-error-text {
		font-size: 22rpx;
		font-weight: 800;
		color: var(--th-danger-2);
	}

	.pin-numpad {
		overflow: hidden;
		margin-top: 6rpx;
		border-radius: 22rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.pin-numpad-row {
		display: flex;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.pin-numpad-row:last-child {
		border-bottom: 0;
	}

	.pin-numpad-key {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		height: 92rpx;
		border-right: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
	}

	.pin-numpad-key:last-child {
		border-right: 0;
	}

	.pin-numpad-key:active {
		background: rgba(var(--th-accent-rgb), 0.12);
	}

	.pin-numpad-key.is-blank {
		background: rgba(var(--th-ink-rgb), 0.02);
	}

	.pin-key-num {
		font-size: 36rpx;
		font-weight: 900;
		color: rgba(var(--th-ink-rgb), 0.92);
	}

	.pin-key-del {
		color: rgba(var(--th-tx-rgb), 0.72);
		font-size: 38rpx;
		line-height: 1;
	}

	@keyframes safeModalIn {
		from {
			opacity: 0;
			transform: translateY(18rpx) scale(0.98);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes pinSheetIn {
		from {
			opacity: 0;
			transform: translateY(100%);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes pinCursorBlink {
		0%, 45% {
			opacity: 1;
		}
		46%, 100% {
			opacity: 0;
		}
	}
</style>
