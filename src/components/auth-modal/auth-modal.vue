<template>
	<view v-if="visible" :class="['auth-layer', { 'is-page': pageLayout, 'is-doc-open': !!activeDoc }]" @tap="handleMaskTap">
		<view class="auth-dialog" @tap.stop>
			<view v-if="showClose" class="auth-dialog-close" @tap="close">
				<uni-icons type="closeempty" size="18" color="#989BA3"></uni-icons>
			</view>
			<view class="auth-dialog-body">
			<!-- 底部弹层：顶部抓手条（样式同 login.html .drag-pill） -->
			<view class="auth-drag-pill"></view>
			<view class="auth-head">
				<view class="auth-head-bar">
					<text class="auth-brand-name">{{ brandTitle }}</text>
					<text class="auth-brand-pill">{{ $t('auth.brandTag') }}</text>
				</view>
				<text class="auth-head-sub">{{ isLogin ? $t('auth.loginSubtitle') : $t('auth.registerSubtitle') }}</text>
			</view>

			<view :class="['auth-tabs', isLogin ? 'is-login' : 'is-register']">
				<view class="auth-tab-indicator"></view>
				<view :class="['auth-tab', { active: isLogin }]" @tap="setMode('login')">{{ $t('auth.login') }}</view>
				<view :class="['auth-tab', { active: !isLogin }]" @tap="setMode('register')">
					{{ $t('auth.register') }}
					<text v-if="registerBonusVisible" class="auth-tab-badge">+{{ registerBonusAmountText }}</text>
				</view>
			</view>

			<view class="auth-form">
				<!-- 用户名：登录与注册都要。用户名没有国码，所以不带国旗/区号前缀 -->
				<view class="field">
					<text class="field-label">{{ $t('auth.username') }}</text>
					<view class="phone-field">
						<uni-icons class="field-icon" type="person" size="18" color="#989BA3"></uni-icons>
						<c-input
							class="phone-number-input"
							type="text"
							v-model="form.username"
							:maxlength="USERNAME_MAX_LENGTH"
							:has-error="!!errors.username"
							:placeholder="$t('auth.usernamePlaceholder')"
							@input="validateUsername"
							@blur="validateUsername"
						/>
					</view>
					<text v-if="errors.username" class="field-error">{{ errors.username }}</text>
				</view>

				<!-- 手机号：只有注册要，尼日利亚 +234 -->
				<view v-if="!isLogin" class="field">
					<text class="field-label">{{ $t('auth.phone') }}</text>
					<view class="phone-field">
						<view class="phone-country-prefix">
							<image class="phone-country-flag" src="/static/country/ng.png" mode="aspectFit"></image>
							<text class="phone-country-code">+234</text>
						</view>
						<view class="phone-country-divider"></view>
						<c-input
							class="phone-number-input"
							type="number"
							v-model="form.phone"
							:maxlength="PHONE_MAX_LENGTH"
							:has-error="!!errors.phone"
							:placeholder="$t('auth.phonePlaceholder')"
							@input="validatePhone"
							@blur="validatePhone"
						/>
					</view>
					<text v-if="errors.phone" class="field-error">{{ errors.phone }}</text>
				</view>

				<view class="field">
					<text class="field-label">{{ $t('auth.password') }}</text>
					<view class="secret-field">
						<uni-icons class="secret-lock" type="locked" size="18" color="#989BA3"></uni-icons>
						<c-input
							type="password"
							v-model="form.password"
							:maxlength="PASSWORD_MAX_LENGTH"
							:has-error="!!errors.password"
							:placeholder="$t('auth.passwordPlaceholder')"
							@input="validatePassword"
							@blur="validatePassword"
						/>
					</view>
					<text v-if="errors.password" class="field-error">{{ errors.password }}</text>
					<view v-if="!isLogin && form.password" class="password-meter">
						<view class="password-meter-track">
							<view :class="['password-meter-fill', passwordStrengthClass]"></view>
						</view>
						<text :class="['password-meter-text', passwordStrengthClass]">{{ passwordStrengthText }}</text>
					</view>
					<view v-if="!isLogin" class="password-rules">
						<text :class="['password-rule', { pass: passwordRules.length }]">{{ $t('auth.pwdRuleLength') }}</text>
						<!-- <text :class="['password-rule', { pass: passwordRules.upper }]">{{ $t('changePwd.pwdRuleUpper') }}</text>
						<text :class="['password-rule', { pass: passwordRules.lower }]">{{ $t('changePwd.pwdRuleLower') }}</text>
						<text :class="['password-rule', { pass: passwordRules.number }]">{{ $t('changePwd.pwdRuleNumber') }}</text>
						<text :class="['password-rule', { pass: passwordRules.special }]">{{ $t('changePwd.pwdRuleSpecial') }}</text> -->
					</view>
				</view>

				<!-- <view v-if="!isLogin" class="field">
					<text class="field-label">{{ $t('auth.confirmPassword') }}</text>
					<c-input
					type="password"
					v-model="form.confirmPassword"
					:placeholder="$t('auth.confirmPasswordPlaceholder')"
					/>
					<text v-if="form.confirmPassword && !passwordMatched" class="field-error">{{ $t('auth.passwordMismatch') }}</text>
				</view> -->

				<view v-if="!isLogin" class="field promo-field">
					<!-- 勾选后才展开邀请码输入框；链接带 inv 时默认已展开 -->
					<view class="promo-toggle-row" @tap="togglePromoCode">
						<view :class="['agree-checkbox', 'promo-checkbox', { checked: promoCodeExpanded }]">
							<view v-if="promoCodeExpanded" class="agree-check-icon"></view>
						</view>
						<text class="promo-toggle-label">{{ $t('auth.hasPromoCode') }}</text>
					</view>
					<view v-if="promoCodeExpanded" class="promo-input-wrap auth-input-shell">
						<c-input
							type="text"
							v-model="form.promoCode"
							:disabled="promoCodeLocked"
							:clearable="!promoCodeLocked"
							:placeholder="$t('auth.promoCode')"
						/>
						<text v-if="promoCodeLocked" class="field-tip">{{ $t('auth.promoLocked') }}</text>
					</view>
				</view>

				<view v-if="isLogin" class="remember-row">
					<view class="remember-main" @tap="rememberMe = !rememberMe">
						<view :class="['agree-checkbox', { checked: rememberMe }]">
							<view v-if="rememberMe" class="agree-check-icon"></view>
						</view>
					<text class="agree-label">{{ $t('auth.remember') }}</text>
				</view>
			</view>

				<view class="auth-submit-wrap">
					<button class="auth-submit" @tap="submit">
						{{ isLogin ? $t('auth.login') : $t('auth.register') }}
					</button>
				</view>

				<!-- 底部账号切换：登录↔注册（对齐参考图 "No account? Sign Up" 的位置） -->
				<view class="auth-switch-line">
					<text class="auth-switch-text">{{ isLogin ? $t('auth.noAccount') : $t('auth.hasAccount') }}</text>
					<text class="auth-switch-link" @tap.stop="setMode(isLogin ? 'register' : 'login')">{{ isLogin ? $t('auth.register') : $t('auth.login') }}</text>
				</view>

				<!-- 登录态信任行：加密连接 + 年龄提示，同时填住按钮下方的留白 -->
				<view v-if="isLogin" class="auth-secure-line">
					<text class="auth-secure-dot"></text>
					<text class="auth-secure-text">{{ $t('auth.secureNote') }}</text>
				</view>

				<!-- 注册：18+ 勾选 + 条款（login.html .line-reg） -->
				<view v-if="!isLogin" class="auth-agreement">
					<view class="agreement-row" @tap="toggleAgreement">
						<view :class="['agree-checkbox', { checked: agreedToTerms }]">
							<view v-if="agreedToTerms" class="agree-check-icon"></view>
						</view>
						<text class="agree-label">{{ $t('auth.agreementPrefix') }}</text>
					</view>
					<view class="agreement-links">
						<text class="agreement-link" @tap.stop="showDoc('terms')">{{ $t('auth.terms') }}</text>
						<text class="agreement-sep">{{ $t('auth.and') }}</text>
						<text class="agreement-link" @tap.stop="showDoc('privacy')">{{ $t('auth.privacy') }}</text>
					</view>
					<!-- 未勾选协议时的内联提示（参考项目 register_agreement_required） -->
					<text v-if="errors.agreement" class="field-error agreement-error">{{ errors.agreement }}</text>
				</view>
				<!-- 登录：一行法务说明（login.html .legal-footer） -->
				<view v-else class="auth-legal-line">
					<text class="auth-legal-text">{{ $t('auth.legalPrefix') }}</text>
					<text class="agreement-link" @tap.stop="showDoc('terms')">{{ $t('auth.termsFull') }}</text>
					<text class="auth-legal-text">{{ $t('auth.legalAnd') }}</text>
					<text class="agreement-link" @tap.stop="showDoc('privacy')">{{ $t('auth.privacyFull') }}</text>
					<text class="auth-legal-text">.</text>
				</view>
				<view v-if="!isLogin" class="auth-trust">
					<text class="auth-age-warning">{{ $t('auth.ageWarning') }}</text>
				</view>
			</view>
			</view>
		</view>
		<!-- 服务条款 / 隐私政策 弹窗 -->
		<transition name="doc-modal">
			<view v-if="activeDoc" class="doc-overlay" @click.stop>
				<view class="doc-sheet" @click.stop>
				<view class="doc-header">
					<view class="doc-header-spacer"></view>
					<text class="doc-title">{{ activeDoc === 'terms' ? $t('auth.terms') : $t('auth.privacy') }}</text>
					<view class="doc-close-btn" @click.stop="closeDoc">
						<uni-icons type="closeempty" size="20" color="rgba(var(--th-tx-rgb), 0.85)"></uni-icons>
					</view>
				</view>
				<scroll-view scroll-y class="doc-scroll">
					<view class="doc-content">
						<view v-for="(sec, i) in currentDocContent" :key="i" class="doc-section">
							<text class="doc-sec-title">{{ sec.title }}</text>
							<text class="doc-sec-body">{{ sec.body }}</text>
						</view>
						<text class="doc-updated">{{ $t('auth.lastUpdated') }}</text>
					</view>
				</scroll-view>
				<view class="doc-footer">
					<view class="doc-agree-btn" @click.stop="confirmAndClose">
						<text class="doc-agree-text">{{ $t('auth.docAgree') }}</text>
					</view>
				</view>
				</view>
			</view>
		</transition>
	</view>
</template>

<script>
	import { replaceBrandName } from '@/utils/site-brand.js'
	import { getInviteReferralCode } from '@/utils/invite-referral.js'
	import { readAuthCredentials, removeAuthCredentials, saveAuthCredentials } from '@/utils/saved-auth-credentials.js'
	import { getLocale, onLocaleChange } from '@/i18n/index.js'
	import { getAuthLegalContent } from '@/utils/auth-legal-content.js'
	import siteConfig from '@/config/site.js'
	import { getGiftList } from '@/api/promotions.js'

	// ── 校验限制：照搬 brazil-f-f LoginRegister.vue ──
	// 用户名：4-16 位，只判长度、不限字符（changeUsername / changeLoginUsername）
	const USERNAME_MIN_LENGTH = 4
	const USERNAME_MAX_LENGTH = 16
	// 密码：至少 6 位，无上限（changePassword / changeLoginPassword 只判 < 6；
	// 输入框 maxlength=16 只是 UI 限制，不是校验规则）
	const PASSWORD_MIN_LENGTH = 6
	const PASSWORD_MAX_LENGTH = 16
	// 注册手机号：10-11 位（尼日利亚 +234：本地 0803… 11 位，去掉前导 0 为 10 位）
	const PHONE_MIN_LENGTH = 10
	const PHONE_MAX_LENGTH = 11
	// 注册就送活动固定 id（与 MobileHome / RegisterGiftActiveDetail / activity-switcher 一致）
	const REGISTER_BONUS_ACTIVITY_ID = 12
	const NICKNAME_LETTERS = 'abcdefghijklmnopqrstuvwxyz'
	const NICKNAME_CHARS = `${NICKNAME_LETTERS}0123456789`

	function randomNickname() {
		let text = NICKNAME_LETTERS.charAt(Math.floor(Math.random() * NICKNAME_LETTERS.length))
		for (let index = 0; index < 7; index++) {
			text += NICKNAME_CHARS.charAt(Math.floor(Math.random() * NICKNAME_CHARS.length))
		}
		return text
	}

	export default {
		name: 'AuthModal',
		props: {
			visible: {
				type: Boolean,
				default: false
			},
			mode: {
				type: String,
				default: 'login'
			},
			closeOnMask: {
				type: Boolean,
				default: true
			},
			// 卡片右上角 × 关闭按钮(弹窗式嵌入用,如下注页快捷拉新;登录页保持无按钮)
			showClose: {
				type: Boolean,
				default: false
			},
			// 登录页整页使用：卡片跟内容一样高，不用视口把边框裁短
			pageLayout: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				currentMode: this.mode,
				form: {
					phone: '',
					username: '',
					nickname: '',
					password: '',
					confirmPassword: '',
					promoCode: ''
				},
				// 字段级内联错误（对齐参考项目：全部字段下方提示，不弹 toast）
				errors: {
					username: '',
					phone: '',
					password: '',
					agreement: ''
				},
			promoCodeLocked: false,
			promoCodeExpanded: false,
			registerBonusAmount: 0,
			rememberMe: false,
			// 注册必须手动勾选协议：默认不勾，未勾选时拦截提交（参考项目 submitRegister）
			agreedToTerms: false,
			activeDoc: null,
			currentLocale: getLocale(),
			offLocaleChange: null,
				termsContent: [
					{
						title: '一、服务协议概述',
						body: '欢迎使用 TuLotero 彩票平台（以下简称"本平台"）。本服务条款是您与 TuLotero 之间关于使用本平台所提供服务的法律协议。请在使用本平台服务之前仔细阅读本条款。一旦您注册账户或使用本平台的任何服务，即表示您已完整阅读、理解并同意接受本条款的全部约束。'
					},
					{
						title: '二、用户资格与年龄限制',
						body: '使用本平台服务须满足以下条件：（1）年满18周岁（或您所在地区法律规定的法定博彩年龄）；（2）具有完全民事行为能力；（3）非墨西哥法律或您所在地区法律明确禁止参与彩票游戏的人员。我们有权要求您在任何时候提供年龄及身份证明文件。未成年人严禁使用本平台，一经发现将立即封禁账户并没收相关资金。'
					},
					{
						title: '三、账户注册与安全责任',
						body: '每位用户只能注册一个账户，禁止使用虚假信息注册。您有责任妥善保管账户密码，禁止向任何第三方透露。账户下发生的所有活动均由账户持有人承担责任。如发现账户被盗用，应立即联系客服并修改密码。本平台有权对涉嫌欺诈、刷单或异常操作的账户采取封号、资金冻结等措施。'
					},
					{
						title: '四、游戏规则与投注限制',
						body: '本平台提供的彩票游戏均依据墨西哥彩票相关法规运营，开奖结果以官方公告为准。每笔投注须在截止时间前完成，逾期投注无效。单笔投注金额及单日投注上限依账户等级设定，具体限额以平台规则页面公示为准。本平台保留因系统故障、网络问题导致投注异常时取消相关注单的权利，并将全额退款至用户账户余额。'
					},
					{
						title: '五、资金充值、结算与提款',
						body: '用户充值须使用经本平台认证的支付方式，充值金额实时到账。中奖金额将在开奖后24小时内结算至账户余额。提款须完成身份验证（KYC），提款金额不得低于平台规定的最低金额。提款申请将在1-3个工作日内处理，实际到账时间因银行或支付渠道不同而有所差异。平台不收取充值手续费，提款手续费依具体支付渠道收费标准执行。'
					},
					{
						title: '六、禁止行为',
						body: '以下行为被严格禁止：使用作弊软件或技术手段干预游戏结果；洗钱、欺诈或任何违法金融操作；冒充他人或使用虚假身份信息；利用系统漏洞进行套利；通过非法途径获取其他用户信息；在平台传播违法内容。一经发现上述行为，本平台将立即封禁账户、没收余额，并保留向相关执法机构举报的权利。'
					},
					{
						title: '七、知识产权',
						body: '本平台的所有内容，包括但不限于文字、图片、Logo、界面设计、游戏规则及软件代码，均受版权法及其他知识产权法律保护，归 TuLotero 所有。未经书面授权，禁止任何形式的复制、传播、修改或商业使用。'
					},
					{
						title: '八、免责声明与责任限制',
						body: '本平台不对因不可抗力（包括但不限于网络故障、服务器宕机、自然灾害、政府政策变化）导致的服务中断承担责任。彩票游戏具有偶然性，本平台不对游戏结果作任何形式的担保。在法律允许的最大范围内，本平台对用户因使用服务所遭受的间接损失、利润损失不承担赔偿责任。'
					},
					{
						title: '九、条款修改',
						body: '本平台有权随时修改本服务条款，修改后的条款将在平台内公告，并于公告之日起生效。如您在条款更新后继续使用本平台服务，视为您接受修改后的条款。建议您定期查看本条款以了解最新版本。'
					},
					{
						title: '十、适用法律与争议解决',
						body: '本条款受墨西哥联邦法律管辖。因本条款引起或与之相关的任何争议，双方应首先协商解决；协商不成的，提交墨西哥城有管辖权的法院进行诉讼解决。如本条款任何条款被认定为无效或不可执行，其余条款仍然有效。'
					}
				],
				privacyContent: [
					{
						title: '一、信息收集范围',
						body: '我们收集以下类型的信息：（1）您主动提供的注册信息，包括手机号、用户名、密码；（2）实名认证信息，包括姓名、证件号码及证件图片；（3）交易信息，包括充值、提款、投注记录；（4）设备信息，包括设备型号、操作系统、IP地址、浏览器类型；（5）使用行为数据，包括登录时间、页面浏览、游戏偏好等。'
					},
					{
						title: '二、信息使用目的',
						body: '我们使用收集的信息用于：提供和改进平台服务；验证用户身份及年龄合规；处理充值、提款及中奖结算；向您推送与您相关的活动及优惠信息（您可随时退订）；防范欺诈行为及保障平台安全；遵守适用法律法规的要求；分析用户行为以优化产品体验。'
					},
					{
						title: '三、信息共享与披露',
						body: '我们不会将您的个人信息出售给第三方。我们可能在以下情况下共享您的信息：与协助提供服务的合作伙伴（支付处理商、身份验证服务商）共享必要数据，这些合作方须遵守严格的保密协议；在法律要求或监管机构指示的情况下披露；在合并、收购等企业重组情形下向新实体转让，届时我们将提前通知您。'
					},
					{
						title: '四、数据安全措施',
						body: '我们采用行业标准的安全技术保护您的个人信息，包括SSL/TLS加密传输、AES-256数据库加密、双因素认证及定期安全审计。我们的数据中心符合ISO 27001信息安全管理标准。尽管我们竭尽全力保护您的数据，但互联网传输本身存在风险，我们无法保证数据传输的绝对安全。'
					},
					{
						title: '五、Cookie 与追踪技术',
						body: '我们使用 Cookie 及类似技术来维持您的登录状态、记录您的偏好设置、分析平台使用情况及投放相关广告。您可在浏览器设置中禁用 Cookie，但这可能导致部分功能无法正常使用。我们使用的分析工具可能由第三方提供，这些第三方有各自独立的隐私政策。'
					},
					{
						title: '六、未成年人保护',
						body: '本平台的服务严禁18周岁以下未成年人使用。我们不会故意收集未成年人的个人信息。如果我们发现误收集了未成年人的个人信息，将立即删除相关数据并关闭其账户。如您认为某账户属于未成年人，请联系我们的客服进行举报。'
					},
					{
						title: '七、您的权利',
						body: '您对您的个人信息享有以下权利：查阅权（请求获取我们持有的您的个人信息副本）；更正权（要求更正不准确的个人信息）；删除权（在特定条件下要求删除您的个人信息）；限制处理权；数据携带权；反对权（反对将您的数据用于直接营销）。如需行使上述权利，请通过客服渠道联系我们。'
					},
					{
						title: '八、跨境数据传输',
						body: '由于本平台在多个国家和地区运营，您的个人信息可能被传输至墨西哥境外进行处理和存储。我们将确保此类跨境传输符合适用的数据保护法律，并采取适当的保护措施，例如签订标准合同条款或确认目标国家具有充分的数据保护水平。'
					},
					{
						title: '九、隐私政策更新',
						body: '我们可能会不定期更新本隐私政策以反映服务变化或法律要求的变更。重大更新将通过平台通知或电子邮件提前告知您。更新后的隐私政策将在平台上公布，并注明生效日期。如您在政策更新后继续使用本平台，视为您接受更新后的隐私政策。'
					},
					{
						title: '十、联系我们',
						body: '如您对本隐私政策有任何疑问、意见或投诉，请通过平台内客服中心联系我们（7×24小时在线）。我们承诺在收到您的请求后15个工作日内给予回复。'
					}
				]
			}
		},
		computed: {
			// 模板里用到的长度上限（模块级常量模板访问不到）
			USERNAME_MAX_LENGTH() {
				return USERNAME_MAX_LENGTH
			},
			PHONE_MAX_LENGTH() {
				return PHONE_MAX_LENGTH
			},
			PASSWORD_MAX_LENGTH() {
				return PASSWORD_MAX_LENGTH
			},
			siteName() {
				return siteConfig.name || 'christmas'
			},
			brandTitle() {
				// login.html 品牌标记就是站点名本身，不再自动补 .MX
				return String(this.siteName || 'christmas').trim().toUpperCase()
			},
			isLogin() {
				return this.currentMode === 'login'
			},
			registerBonusVisible() {
				return !this.isLogin && this.registerBonusAmount > 0
			},
			registerBonusAmountText() {
				const amount = Number(this.registerBonusAmount) || 0
				return '$' + amount.toLocaleString('en-US', { maximumFractionDigits: 2 })
			},
			phoneValid() {
				const phone = String(this.form.phone || '')
				return new RegExp(`^\\d{${PHONE_MIN_LENGTH},${PHONE_MAX_LENGTH}}$`).test(phone)
			},
			// 用户名：参考项目 LoginRegister.vue 的 changeUsername / changeLoginUsername
			// 只判长度 4-16 位，**不限制字符**（annd_mq 这种带下划线的完全合法）
			usernameFormatValid() {
				const username = String(this.form.username || '')
				return username.length >= USERNAME_MIN_LENGTH && username.length <= USERNAME_MAX_LENGTH
			},
			// 与后端 UserLeverServiceImpl.checkNickname 保持一致：
			// 2-50 位，仅英文字母/数字/拉美重音字母，且不能是纯数字
			nicknameValid() {
				const nickname = String(this.form.nickname || '').trim()
				if (/^\d+$/.test(nickname)) return false
				return /^[A-Za-z0-9áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ]{2,50}$/.test(nickname)
			},
			passwordRules() {
				const password = String(this.form.password || '')
				return {
					// 至少 6 位，无上限（参考项目 changePassword 只判 length < 6）
					length: password.length >= PASSWORD_MIN_LENGTH,
					upper: /[A-ZÁÉÍÓÚÜÑ]/.test(password),
					lower: /[a-záéíóúüñ]/.test(password),
					number: /\d/.test(password),
					special: /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/.test(password)
				}
			},
			// 强度算法照搬参考项目 strengthScore：
			// 纯重复字符（111111 / aaaaaa）与连续数字（123456 / 654321）一律判最弱
			passwordScore() {
				const pwd = String(this.form.password || '').trim()
				if (!pwd) return 0
				const isRepeated = /^([a-zA-Z0-9\W_])\1*$/.test(pwd)
				const isSequential = pwd.length >= 3 && (
					'0123456789'.includes(pwd) || '9876543210'.includes(pwd)
				)
				if (isRepeated || isSequential) return 1

				let score = 0
				if (pwd.length >= PASSWORD_MIN_LENGTH) score++
				if (/[a-z]/.test(pwd)) score++
				if (/[A-Z]/.test(pwd)) score++
				if (/\d/.test(pwd)) score++
				if (/[^a-zA-Z0-9]/.test(pwd)) score++
				return Math.min(score, 4)
			},
			passwordStrongValid() {
				return this.passwordRules.length
			},
			passwordStrengthText() {
				const score = this.passwordScore
				if (score <= 1) return this.$t('changePwd.pwdStrengthWeak')
				if (score <= 3) return this.$t('changePwd.pwdStrengthMedium')
				return this.$t('changePwd.pwdStrengthStrong')
			},
			passwordStrengthClass() {
				const score = this.passwordScore
				if (score <= 1) return 'weak'
				if (score <= 3) return 'medium'
				return 'strong'
			},
			passwordMatched() {
				return this.form.password && this.form.password === this.form.confirmPassword
			},
			currentDocContent() {
				if (this.currentLocale === 'zh-CN') {
					return this.withSiteName(this.activeDoc === 'terms' ? this.termsContent : this.privacyContent)
				}
				const document = getAuthLegalContent(this.currentLocale, siteConfig.name)
				return this.activeDoc === 'terms' ? document.terms : document.privacy
			}
		},
		watch: {
			mode(value) {
				this.currentMode = value
				this.clearErrors()
				if (value === 'register') {
					this.applyInviteReferralCode()
				}
			}
		},
		mounted() {
			this.loadSavedCredentials()
			this.applyInviteReferralCode()
			this.loadRegisterBonusActivity()
			this.offLocaleChange = onLocaleChange((locale) => {
				this.currentLocale = locale
			})
		},
		beforeDestroy() {
			this.releaseLocaleListener()
		},
		beforeUnmount() {
			this.releaseLocaleListener()
		},
		methods: {
			withSiteName(sections) {
				const brandName = String(siteConfig.name || 'christmas')
				return sections.map((section) => ({
					...section,
					title: replaceBrandName(section.title, brandName),
					body: replaceBrandName(section.body, brandName)
				}))
			},
			releaseLocaleListener() {
				const off = this.offLocaleChange
				this.offLocaleChange = null
				if (off) off()
			},
			loadRegisterBonusActivity() {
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
					})
					.catch(() => {})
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
			setMode(mode) {
				this.currentMode = mode
				this.$emit('update:mode', mode)
				this.clearErrors()
				if (mode === 'register') {
					this.applyInviteReferralCode()
					// 切换到注册时清掉从"记住密码"带过来的密码，避免污染注册表单
					this.form.password = ''
					this.form.confirmPassword = ''
				} else {
					// 切回登录时重新加载已保存凭证
					this.loadSavedCredentials()
				}
			},
			applyInviteReferralCode() {
				const inviteCode = getInviteReferralCode()
				this.promoCodeLocked = Boolean(inviteCode)
				if (inviteCode) {
					this.form.promoCode = inviteCode
					// 地址栏带了 inv：直接展开，让用户看到已自动填入的邀请码
					this.promoCodeExpanded = true
				}
			},
			togglePromoCode() {
				// 邀请码由链接带入并锁定时，不允许收起，避免用户以为可以取消
				if (this.promoCodeLocked) return
				this.promoCodeExpanded = !this.promoCodeExpanded
				// 收起即视为放弃填写，清掉已输入的值，避免提交到看不见的内容
				if (!this.promoCodeExpanded) {
					this.form.promoCode = ''
				}
			},
			close() {
				this.$emit('close')
			},
			handleMaskTap() {
				if (this.closeOnMask) this.close()
			},
			showDoc(type) {
				this.activeDoc = type
			},
			closeDoc() {
				this.activeDoc = null
			},
			confirmAndClose() {
				this.agreedToTerms = true
				this.errors.agreement = ''
				this.activeDoc = null
			},
			loadSavedCredentials() {
				// 仅登录模式回填账号（用户名）。密码不落本地，也不从本地填回。
				if (!this.isLogin) return
				try {
					const saved = readAuthCredentials()
					if (!saved || !saved.phone) return
					this.form.username = saved.phone
					this.rememberMe = true
				} catch (e) {}
			},
			// ── 字段级校验：照搬参考项目 changeUsername / changePhone / changePassword ──
			validateUsername() {
				const value = String(this.form.username || '').trim()
				if (!value) {
					this.errors.username = this.$t('auth.usernameRequired')
					return false
				}
				if (!this.usernameFormatValid) {
					this.errors.username = this.$t('auth.usernameError')
					return false
				}
				this.errors.username = ''
				return true
			},
			// 手机号只在注册时校验
			validatePhone() {
				if (this.isLogin) {
					this.errors.phone = ''
					return true
				}
				const value = String(this.form.phone || '').trim()
				if (!value) {
					this.errors.phone = this.$t('auth.phoneRequired')
					return false
				}
				if (!this.phoneValid) {
					this.errors.phone = this.$t('auth.phoneError')
					return false
				}
				this.errors.phone = ''
				return true
			},
			validatePassword() {
				const password = String(this.form.password || '')
				if (!password) {
					this.errors.password = this.$t('auth.passwordRequired')
					return false
				}
				// 参考项目 changePassword / changeLoginPassword：只判 < 6 位
				if (password.length < PASSWORD_MIN_LENGTH) {
					this.errors.password = this.$t('auth.passwordLengthError')
					return false
				}
				this.errors.password = ''
				return true
			},
			validateAgreement() {
				if (this.isLogin) {
					this.errors.agreement = ''
					return true
				}
				if (!this.agreedToTerms) {
					this.errors.agreement = this.$t('auth.agreementRequired')
					return false
				}
				this.errors.agreement = ''
				return true
			},
			clearErrors() {
				this.errors.username = ''
				this.errors.phone = ''
				this.errors.password = ''
				this.errors.agreement = ''
			},
			toggleAgreement() {
				this.agreedToTerms = !this.agreedToTerms
				if (this.agreedToTerms) this.errors.agreement = ''
			},
			submit() {
				// 逐项校验：参考项目 submitLogin / submitRegister 的做法，
				// 任何一项不通过就停在字段下方提示，不提交
				const usernameOk = this.validateUsername()
				const phoneOk = this.validatePhone()
				const passwordOk = this.validatePassword()
				const agreementOk = this.validateAgreement()
				if (!usernameOk || !phoneOk || !passwordOk || !agreementOk) return

				const username = String(this.form.username || '').trim()

				if (this.isLogin) {
					try {
						if (this.rememberMe) {
							saveAuthCredentials({ account: username })
						} else {
							removeAuthCredentials()
						}
					} catch (e) {}
				}

				const payload = {
					user_name: username,
					password: this.form.password
				}

				if (!this.isLogin) {
					payload.phone = String(this.form.phone || '').trim()
					payload.password2 = this.form.password
					payload.nickname = randomNickname()
					payload.inviteCode = this.form.promoCode
				}

				this.$emit(this.isLogin ? 'login' : 'register', payload)
			}
		}
	}
</script>

<style>
	/*
	 * 登录/注册弹层：OROV 冷调磨砂玻璃底部弹窗（样式基准 login.html .frosted-sheet）
	 * 遮罩淡入 + 面板自底部上滑；登录整页模式（.is-page）走自己的布局覆盖
	 */
	.auth-layer {
		/* 局部 rpx 基准：窄屏等价原生 rpx（100vw/750）；
		   宽屏（≥481px）在文件末尾改回 0.5px，避免 rpx 随视口膨胀把弹窗撑出屏幕 */
		--u-rpx: calc(100vw / 750);
		position: fixed;
		inset: 0;
		/* 登录/注册是全站最高优先级的模态：必须压过所有业务弹层
		   （活动详情 300、充值 110、PWA 安装条 101），否则从活动弹窗里
		   点「充值」拉起的登录会垫在活动弹窗底下露出一半 */
		z-index: 1000;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		box-sizing: border-box;
		height: 100vh;
		height: var(--real-vh, 100lvh);
		padding: 0;
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		/* 背景模糊只在这一层做一次：卡片自身保持半透明即可透出磨砂底，
		   避免「页面 + 卡片」两层 backdrop-filter 叠在 iOS 上合成黑屏 */
		background: rgba(5, 5, 5, 0.30);
		backdrop-filter: blur(24px) saturate(135%);
		-webkit-backdrop-filter: blur(24px) saturate(135%);
		animation: authLayerFade 220ms ease both;
	}

	@keyframes authLayerFade {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	.auth-dialog {
		/* 纵向留白抽成变量：视口高度不足时由文件末尾的高度媒体查询统一收窄，
		   字号与控件尺寸保持不变，避免出现「法务行被切掉半行」 */
		--pad-y-top: calc(28 * var(--u-rpx));
		--pad-y-bottom: calc(calc(26 * var(--u-rpx)) + env(safe-area-inset-bottom));
		position: relative;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 100%;
		/* 底部弹窗不做限宽：PC 端跑在手机框 iframe 里，iframe 的宽度就是"屏幕宽度"，
		   再压一个 430px 上限就会两侧露出页面、看起来只有一半。 */
		max-width: 100%;
		/* 占屏 88vh（条款弹层 .doc-sheet 同款高度）：定高后内容用弹性间距铺开，
		   不再挤成贴底一小条、上面留一大片空 */
		height: calc(var(--real-vh, 100lvh) * 0.88);
		max-height: calc(var(--real-vh, 100lvh) * 0.88);
		padding: var(--pad-y-top) calc(44 * var(--u-rpx)) var(--pad-y-bottom);
		overflow: hidden;
		-webkit-overflow-scrolling: touch;
		border-style: solid !important;
		border-width: 1px 1px 0 1px !important;
		/* 半透明磨砂：透出遮罩模糊后的页面光影，金色描边点亮轮廓（对齐首页卡片语言） */
		border-color: rgba(217, 42, 48, 0.30) !important;
		border-radius: calc(52 * var(--u-rpx)) calc(52 * var(--u-rpx)) 0 0 !important;
		border-image: none !important;
		/* 顶部透、底部实：上缘透出被模糊的页面光影（玻璃感），
		   内容密集的下半段保持足够不透明度保证可读性 */
		background-color: transparent !important;
		background-image:
			radial-gradient(120% 58% at 50% -12%, rgba(217, 42, 48, 0.085) 0%, rgba(217, 42, 48, 0) 60%),
			linear-gradient(180deg, rgba(27, 25, 25, 0.50) 0%, rgba(10, 9, 9, 0.76) 55%, rgba(7, 6, 6, 0.88) 100%) !important;
		/* 模糊在 .auth-layer 上做了一层，这里不再叠 backdrop-filter（iOS 双层会黑屏） */
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
		box-shadow:
			0 -24px 60px rgba(0, 0, 0, 0.5),
			inset 0 1px 0 rgba(255, 255, 255, 0.14),
			inset 0 0 0 1px rgba(217, 42, 48, 0.05) !important;
		animation: authSheetUp 280ms cubic-bezier(0.2, 0.82, 0.25, 1) both;
	}

	/* 内容容器：撑满定高卡片，内部用弹性间距分配留白，内容多时可内部滚动 */
	.auth-dialog-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
		scrollbar-width: none;
	}
	.auth-dialog-body::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	@keyframes authSheetUp {
		from { transform: translateY(100%); }
		to { transform: translateY(0); }
	}

	/* 抓手条（login.html .drag-pill） */
	.auth-drag-pill {
		display: block;
		width: calc(72 * var(--u-rpx));
		height: calc(8 * var(--u-rpx));
		margin: 0 auto calc(36 * var(--u-rpx));
		border-radius: calc(4 * var(--u-rpx));
		background: rgba(255, 255, 255, 0.22);
	}

	/* 圆形玻璃关闭按钮（login.html .btn-dismiss） */
	.auth-dialog-close {
		position: absolute;
		top: calc(28 * var(--u-rpx));
		right: calc(28 * var(--u-rpx));
		z-index: 5;
		display: flex;
		align-items: center;
		justify-content: center;
		width: calc(60 * var(--u-rpx));
		height: calc(60 * var(--u-rpx));
		border-radius: 50%;
		border: 1px solid rgba(255, 255, 255, 0.11);
		background: rgba(255, 255, 255, 0.06);
	}
	.auth-dialog-close:active {
		background: rgba(255, 255, 255, 0.1);
		opacity: 0.8;
	}

	/* 头部：居中品牌主视觉 + 欢迎副标题（参考图式「logo + 欢迎语」结构） */
	.auth-head {
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding-top: calc(30 * var(--u-rpx));
		margin-bottom: calc(54 * var(--u-rpx));
		text-align: center;
	}

	.auth-head-bar {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(18 * var(--u-rpx));
	}

	.auth-brand-name {
		color: #E3D9C7;
		font-size: calc(72 * var(--u-rpx));
		font-weight: 900;
		letter-spacing: calc(2 * var(--u-rpx));
		line-height: 1.05;
		text-shadow: 0 0 calc(24 * var(--u-rpx)) rgba(217, 42, 48, 0.28);
		background-image: none;
		-webkit-background-clip: initial;
		background-clip: initial;
		-webkit-text-fill-color: initial;
	}

	.auth-head-sub {
		display: block;
		margin-top: calc(18 * var(--u-rpx));
		color: rgba(255, 255, 255, 0.55);
		font-size: calc(26 * var(--u-rpx));
		font-weight: 500;
		line-height: 1.4;
		letter-spacing: calc(0.2 * var(--u-rpx));
	}

	.auth-brand-pill {
		padding: calc(6 * var(--u-rpx)) calc(16 * var(--u-rpx));
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: calc(12 * var(--u-rpx));
		background: rgba(255, 255, 255, 0.07);
		color: #A5AEBD;
		font-size: calc(20 * var(--u-rpx));
		font-weight: 700;
		letter-spacing: calc(2 * var(--u-rpx));
		line-height: 1.3;
		text-transform: uppercase;
	}

	.field-label {
		display: none;
	}

	.auth-submit::after,
	/* 磨砂分段控制器（login.html .segment-box / .seg-btn） */
	.auth-tabs {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 !important;
		height: auto;
		margin-top: 0;
		margin-bottom: calc(34 * var(--u-rpx));
		padding: calc(8 * var(--u-rpx)) !important;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.09) !important;
		border-radius: calc(24 * var(--u-rpx)) !important;
		background: rgba(0, 0, 0, 0.28) !important;
	}

	/* active 态由 .auth-tab 自身背景呈现，滑动指示条不再使用 */
	.auth-tab-indicator {
		display: none !important;
	}

	.auth-tabs.is-login .auth-tab-indicator {
		left: 0;
	}

	.auth-tabs.is-register .auth-tab-indicator {
		right: 0;
		left: auto;
	}

	.auth-tab {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: calc(82 * var(--u-rpx));
		padding: 0;
		overflow: visible !important;
		border: 1px solid transparent !important;
		border-radius: calc(18 * var(--u-rpx)) !important;
		border-image: none !important;
		background: transparent !important;
		background-image: none !important;
		box-shadow: none !important;
		color: #989BA3 !important;
		font-size: calc(27 * var(--u-rpx));
		font-weight: 600;
		transition: all 0.25s ease;
		clip-path: none !important;
	}

	.auth-tab.active {
		border-color: rgba(255, 255, 255, 0.14) !important;
		background: rgba(255, 255, 255, 0.11) !important;
		background-image: none !important;
		color: #F5F6F8 !important;
		box-shadow: 0 calc(4 * var(--u-rpx)) calc(20 * var(--u-rpx)) rgba(0, 0, 0, 0.2) !important;
	}

	.auth-form {
		display: flex;
		flex: 1;
		flex-direction: column;
		/* 间距按视口高度弹性放大：卡片定高 88vh 后，字段之间要跟着呼吸才不会显得空 */
		gap: max(calc(26 * var(--u-rpx)), 2.7vh);
		margin-top: 0;
		min-height: 0;
	}

	.field-label {
		display: none;
	}

	/* 玻璃输入框（login.html .glass-input） */
	.auth-input-shell,
	.phone-field,
	.secret-field {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		min-height: calc(106 * var(--u-rpx));
		padding: 0 calc(30 * var(--u-rpx));
		overflow: visible !important;
		border: 1px solid rgba(255, 255, 255, 0.11) !important;
		border-radius: calc(24 * var(--u-rpx)) !important;
		border-image: none !important;
		background: rgba(255, 255, 255, 0.06) !important;
		background-image: none !important;
		box-shadow: none !important;
		transition: all 0.2s ease;
	}

	.phone-field:focus-within,
	.secret-field:focus-within,
	.auth-input-shell:focus-within {
		border-color: rgba(255, 255, 255, 0.32) !important;
		background: rgba(255, 255, 255, 0.09) !important;
		box-shadow: 0 0 0 calc(6 * var(--u-rpx)) rgba(255, 255, 255, 0.05) !important;
	}

	.secret-lock,
	.field-icon {
		flex-shrink: 0;
		margin-right: calc(22 * var(--u-rpx));
		color: #989BA3;
	}

	.auth-dialog .ci-wrap,
	.auth-dialog .ci-wrap.ci--focused,
	.auth-dialog .ci-wrap.ci--error,
	.phone-field .ci-wrap,
	.phone-field .ci-wrap.ci--focused,
	.phone-field .ci-wrap.ci--error {
		min-width: 0;
		flex: 1;
		min-height: calc(76 * var(--u-rpx));
		padding: 0 !important;
		border: 0 !important;
		border-radius: 0 !important;
		border-image: none !important;
		background: transparent !important;
		background-image: none !important;
		box-shadow: none !important;
	}

	.auth-dialog .ci-native {
		height: calc(64 * var(--u-rpx));
		line-height: calc(64 * var(--u-rpx));
		color: #F5F6F8;
		font-size: calc(29 * var(--u-rpx));
	}

	.auth-dialog .ci-native::placeholder {
		color: rgba(255, 255, 255, 0.32);
	}

	.phone-country-prefix {
		display: flex;
		align-items: center;
		gap: calc(10 * var(--u-rpx));
		padding-left: calc(22 * var(--u-rpx));
		white-space: nowrap;
	}

	.phone-country-flag {
		width: calc(30 * var(--u-rpx));
		height: calc(22 * var(--u-rpx));
		border-radius: calc(3 * var(--u-rpx));
	}

	.phone-country-code {
		color: #F5F6F8;
		font-size: calc(26 * var(--u-rpx));
		font-weight: 600;
	}

	.phone-country-divider {
		width: 1px;
		height: calc(30 * var(--u-rpx));
		margin: 0 calc(24 * var(--u-rpx)) 0 calc(20 * var(--u-rpx));
		background: rgba(255, 255, 255, 0.12);
	}

	.phone-field .ci-wrap,
	.phone-field .ci-wrap.ci--focused,
	.phone-field .ci-wrap.ci--error {
		min-width: 0;
		flex: 1;
		min-height: calc(76 * var(--u-rpx));
		padding: 0 calc(6 * var(--u-rpx)) 0 0;
		border: 0 !important;
		border-radius: 0 !important;
		background-color: transparent !important;
		background-image: none !important;
		box-shadow: none !important;
	}

	/*
	  浏览器 autofill 强制覆盖背景色修复。
	  用 inset box-shadow 填充背景，-webkit-text-fill-color 还原文字颜色。
	*/
	.auth-dialog .ci-native:-webkit-autofill,
	.auth-dialog .ci-native:-webkit-autofill:hover,
	.auth-dialog .ci-native:-webkit-autofill:focus,
	.auth-dialog .ci-native:-webkit-autofill:active {
		-webkit-box-shadow: 0 0 0 1000px rgba(41, 37, 38, 1) inset !important;
		-webkit-text-fill-color: #F5F6F8 !important;
		caret-color: #F5F6F8;
		transition: background-color 99999s ease-in-out 0s;
	}
	.remember-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: calc(14 * var(--u-rpx));
		margin-top: calc(-6 * var(--u-rpx));
	}

	.remember-main {
		display: flex;
		align-items: center;
		gap: calc(14 * var(--u-rpx));
	}

	/* login.html .soft-link：右侧忘记密码 */
	.forgot-link {
		flex: 0 0 auto;
		color: rgba(255, 255, 255, 0.85);
		font-size: calc(24 * var(--u-rpx));
		font-weight: 500;
		text-decoration: underline;
	}

	/* login.html .legal-footer：登录态单独一行法务说明 */
	.auth-legal-line {
		/* 贴到卡片底部：剩余高度由这里吸收，底部不会留出一大块死白 */
		margin-top: auto;
		padding-top: calc(20 * var(--u-rpx));
		color: rgba(255, 255, 255, 0.38);
		font-size: calc(23 * var(--u-rpx));
		font-weight: 500;
		line-height: 1.5;
		text-align: center;
	}

	.auth-legal-text {
		color: rgba(255, 255, 255, 0.38);
		font-size: calc(23 * var(--u-rpx));
		line-height: 1.5;
	}

	/* ── 邀请码：勾选后展开 ── */
	.promo-toggle-row {
		display: flex;
		align-items: center;
		gap: calc(16 * var(--u-rpx));
		padding: calc(4 * var(--u-rpx)) 0;
	}

	.promo-checkbox {
		width: calc(34 * var(--u-rpx));
		height: calc(34 * var(--u-rpx));
		border-radius: calc(6 * var(--u-rpx));
		border-color: rgba(255, 255, 255, 0.4);
		background: transparent;
	}

	.promo-checkbox.checked {
		border-color: #E5E7EB;
		background: #E5E7EB;
	}

	.promo-toggle-label {
		color: #989BA3;
		font-size: calc(24 * var(--u-rpx));
		font-weight: 700;
		line-height: 1.4;
	}

	.promo-input-wrap {
		margin-top: calc(14 * var(--u-rpx));
		animation: promo-expand 200ms ease-out both;
	}

	@keyframes promo-expand {
		0% {
			opacity: 0;
			transform: translateY(calc(-6 * var(--u-rpx)));
		}
		100% {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.field-placeholder {
		color: rgba(var(--th-tx-rgb), 0.38);
	}

	.field-error,
	.field-tip {
		display: block;
		margin-top: calc(8 * var(--u-rpx));
		color: var(--th-orange);
		font-size: calc(20 * var(--u-rpx));
		font-weight: 700;
		line-height: 1.35;
	}

	.field-tip {
		color: var(--th-accent);
	}

	.field-tip.error {
		color: var(--th-orange);
	}

	.password-meter {
		display: flex;
		align-items: center;
		gap: calc(14 * var(--u-rpx));
		margin-top: calc(12 * var(--u-rpx));
	}

	.password-meter-track {
		flex: 1;
		height: calc(8 * var(--u-rpx));
		border-radius: calc(999 * var(--u-rpx));
		background: rgba(var(--th-ink-rgb), 0.1);
		overflow: hidden;
	}

	.password-meter-fill {
		height: 100%;
		border-radius: calc(999 * var(--u-rpx));
		transition: width 180ms ease, background 180ms ease;
	}

	.password-meter-fill.weak {
		width: 34%;
		background: var(--th-orange-2);
	}

	.password-meter-fill.medium {
		width: 68%;
		background: var(--th-gold-amber);
	}

	.password-meter-fill.strong {
		width: 100%;
		background: var(--th-accent);
	}

	.password-meter-text {
		flex-shrink: 0;
		font-size: calc(20 * var(--u-rpx));
		font-weight: 900;
	}

	.password-meter-text.weak {
		color: var(--th-orange);
	}

	.password-meter-text.medium {
		color: var(--th-gold-amber);
	}

	.password-meter-text.strong {
		color: var(--th-accent);
	}

	.password-rules {
		display: flex;
		flex-wrap: wrap;
		gap: calc(10 * var(--u-rpx));
		margin-top: calc(12 * var(--u-rpx));
	}

	.password-rule {
		padding: calc(7 * var(--u-rpx)) calc(11 * var(--u-rpx));
		border-radius: calc(999 * var(--u-rpx));
		background: rgba(var(--th-ink-rgb), 0.075);
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: calc(19 * var(--u-rpx));
		font-weight: 800;
		line-height: 1;
	}

	.password-rule.pass {
		background: rgba(var(--th-accent-rgb), 0.14);
		color: var(--th-accent);
	}

	/* 丝绸冷白主按钮（login.html .btn-primary-frosted） */
	.auth-submit {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: calc(106 * var(--u-rpx));
		margin: calc(16 * var(--u-rpx)) 0 0;
		padding: 0;
		overflow: visible !important;
		border: 1px solid rgba(255, 255, 255, 0.6) !important;
		border-radius: calc(24 * var(--u-rpx)) !important;
		border-image: none !important;
		background: linear-gradient(180deg, #FFFFFF 0%, #E6E8EC 100%) !important;
		background-image: linear-gradient(180deg, #FFFFFF 0%, #E6E8EC 100%) !important;
		color: #191717 !important;
		font-size: calc(30 * var(--u-rpx));
		font-weight: 700;
		letter-spacing: calc(0.4 * var(--u-rpx));
		line-height: 1;
		text-align: center;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28) !important;
	}

	.auth-submit.disabled {
		opacity: 0.48;
		box-shadow: none;
	}

	.auth-submit-wrap {
		position: relative;
		width: 100%;
	}

	.auth-submit-wrap .auth-submit {
		width: 100%;
	}

	/* 底部账号切换行：次级文案 + 强调色动作 */
	.auth-switch-line {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(8 * var(--u-rpx));
		margin-top: calc(20 * var(--u-rpx));
	}

	.auth-switch-text {
		color: rgba(255, 255, 255, 0.44);
		font-size: calc(24 * var(--u-rpx));
		font-weight: 500;
		line-height: 1.4;
	}

	.auth-switch-link {
		color: #8196B8;
		font-size: calc(24 * var(--u-rpx));
		font-weight: 700;
		line-height: 1.4;
	}

	/* 信任行：绿色安全点 + 极淡说明，压住底部大面积空白 */
	.auth-secure-line {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(12 * var(--u-rpx));
		margin-top: calc(30 * var(--u-rpx));
		/* 与法务行的 auto 平分剩余高度：空白拆成上下两段，不会全堆在最底部 */
		margin-bottom: auto;
	}

	.auth-secure-dot {
		width: calc(12 * var(--u-rpx));
		height: calc(12 * var(--u-rpx));
		border-radius: 50%;
		background: rgba(135, 154, 185, 0.85);
		box-shadow: 0 0 calc(12 * var(--u-rpx)) rgba(135, 154, 185, 0.45);
	}

	.auth-secure-text {
		color: rgba(255, 255, 255, 0.32);
		font-size: calc(22 * var(--u-rpx));
		font-weight: 500;
		line-height: 1.4;
		letter-spacing: calc(0.3 * var(--u-rpx));
	}

	/* 注册 tab 内的 +$10 徽章（login.html .bonus-badge） */
	.auth-tab-badge {
		margin-left: calc(10 * var(--u-rpx));
		padding: calc(2 * var(--u-rpx)) calc(10 * var(--u-rpx));
		border-radius: calc(8 * var(--u-rpx));
		background: #A5AEBD;
		color: #1D1B1B;
		font-size: calc(22 * var(--u-rpx));
		font-weight: 700;
		line-height: 1.35;
	}

	/* ─── 勾选 + 条款区域 ──────────────────── */

	.auth-agreement {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: calc(10 * var(--u-rpx));
		margin-top: auto;
		padding-top: calc(18 * var(--u-rpx));
	}

	.remember-row,
	.agreement-row {
		display: flex;
		align-items: center;
		gap: calc(14 * var(--u-rpx));
	}

	.agree-checkbox {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: calc(30 * var(--u-rpx));
		height: calc(30 * var(--u-rpx));
		border: 1px solid rgba(255, 255, 255, 0.4);
		border-radius: calc(6 * var(--u-rpx));
		background: transparent;
	}

	.agree-checkbox.checked {
		border-color: #E5E7EB;
		background: #E5E7EB;
	}

	.agree-check-icon {
		width: calc(14 * var(--u-rpx));
		height: calc(8 * var(--u-rpx));
		border-left: calc(3 * var(--u-rpx)) solid #191717;
		border-bottom: calc(3 * var(--u-rpx)) solid #191717;
		transform: rotate(-45deg) translate(calc(1 * var(--u-rpx)), calc(-2 * var(--u-rpx)));
	}

	/* meta-line 文案（login.html .meta-line：次级灰 + 白色软链接） */
	.agree-label {
		color: #989BA3;
		font-size: calc(24 * var(--u-rpx));
		font-weight: 500;
		line-height: 1.4;
	}

	.agreement-link {
		color: rgba(255, 255, 255, 0.85);
		font-size: calc(24 * var(--u-rpx));
		font-weight: 500;
		text-decoration: underline;
	}

	.agreement-sep {
		color: #989BA3;
		font-size: calc(24 * var(--u-rpx));
		font-weight: 500;
	}

	.agreement-links {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(8 * var(--u-rpx));
	}

	/* ─── 文档弹窗 ──────────────────────────── */

	.doc-overlay {
		position: fixed;
		inset: 0;
		z-index: 160;
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		padding: calc(28 * var(--u-rpx));
		background: rgba(0, 0, 0, 0.65);
	}

	.doc-modal-enter-active,
	.doc-modal-leave-active {
		transition: opacity 240ms ease;
	}

	.doc-modal-enter-active .doc-sheet,
	.doc-modal-leave-active .doc-sheet {
		transition: transform 260ms cubic-bezier(0.2, 0.82, 0.25, 1);
	}

	.doc-modal-enter,
	.doc-modal-enter-from,
	.doc-modal-leave-to {
		opacity: 0;
	}

	.doc-modal-enter .doc-sheet,
	.doc-modal-enter-from .doc-sheet,
	.doc-modal-leave-to .doc-sheet {
		transform: translateY(100%);
	}

	.doc-sheet {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		direction: ltr;
		width: 100%;
		height: 88vh;
		overflow: hidden;
		/* 与登录卡同一套玻璃皮肤：半透明磨砂面 + 香槟金描边，去掉  图片花边。
		   原来 24rpx 的 border 兼作内缩，改用等量 padding 保持内容位置不变 */
		padding: calc(24 * var(--u-rpx));
		border: 1px solid rgba(217, 42, 48, 0.30);
		border-top-left-radius: 20px;
		border-top-right-radius: 20px;
		background-color: transparent;
		background-image:
			radial-gradient(120% 58% at 50% -12%, rgba(217, 42, 48, 0.085) 0%, rgba(217, 42, 48, 0) 60%),
			linear-gradient(180deg, rgba(25, 23, 23, 0.72) 0%, rgba(9, 8, 8, 0.90) 60%, rgba(5, 5, 5, 0.95) 100%);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 -24px 60px rgba(0, 0, 0, 0.5);
	}

	.doc-header {
		position: relative;
		z-index: 3;
		display: flex;
		flex-direction: row;
		align-items: center;
		flex: 0 0 auto;
		min-height: calc(88 * var(--u-rpx));
		padding: calc(20 * var(--u-rpx)) calc(20 * var(--u-rpx)) calc(16 * var(--u-rpx)) calc(32 * var(--u-rpx));
		border-bottom: calc(1 * var(--u-rpx)) solid rgba(var(--th-ink-rgb), 0.07);
	}

	.doc-header-spacer {
		flex: 0 0 calc(64 * var(--u-rpx));
		width: calc(64 * var(--u-rpx));
		height: calc(64 * var(--u-rpx));
	}

	.doc-title {
		flex: 1 1 auto;
		min-width: 0;
		color: var(--th-tx-strong);
		font-size: calc(30 * var(--u-rpx));
		font-weight: 900;
		line-height: 1.3;
		text-align: center;
	}

	.doc-close-btn {
		position: relative;
		z-index: 4;
		flex: 0 0 calc(64 * var(--u-rpx));
		width: calc(64 * var(--u-rpx));
		height: calc(64 * var(--u-rpx));
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.12);
		cursor: pointer;
		pointer-events: auto;
	}

	.doc-scroll {
		position: relative;
		flex: 1 1 auto;
		min-height: 0;
		height: auto;
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.doc-content {
		padding: calc(24 * var(--u-rpx)) calc(32 * var(--u-rpx)) calc(28 * var(--u-rpx));
	}

	.doc-section {
		margin-bottom: calc(28 * var(--u-rpx));
	}

	.doc-sec-title {
		display: block;
		margin-bottom: calc(10 * var(--u-rpx));
		color: var(--th-tx-strong);
		font-size: calc(24 * var(--u-rpx));
		font-weight: 900;
		line-height: 1.4;
	}

	.doc-sec-body {
		display: block;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: calc(22 * var(--u-rpx));
		font-weight: 600;
		line-height: 1.7;
	}

	.doc-updated {
		display: block;
		margin-top: calc(8 * var(--u-rpx));
		color: rgba(var(--th-tx-rgb), 0.75);
		font-size: calc(20 * var(--u-rpx));
		font-weight: 600;
		text-align: right;
	}

	.doc-footer {
		position: relative;
		z-index: 3;
		flex: 0 0 auto;
		background: transparent;
		padding: calc(16 * var(--u-rpx)) calc(32 * var(--u-rpx)) calc(env(safe-area-inset-bottom) + calc(20 * var(--u-rpx)));
		border-top: calc(1 * var(--u-rpx)) solid rgba(var(--th-ink-rgb), 0.07);
	}

	.doc-agree-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: calc(84 * var(--u-rpx));
		border-radius: calc(16 * var(--u-rpx));
		background: var(--th-accent);
		box-shadow: 0 calc(8 * var(--u-rpx)) calc(24 * var(--u-rpx)) rgba(var(--th-accent-rgb), 0.28);
	}

	.doc-agree-btn:active {
		opacity: 0.88;
	}

	.doc-agree-text {
		color: var(--th-white);
		font-size: calc(28 * var(--u-rpx));
		font-weight: 900;
	}

	.auth-trust {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0;
		margin-top: calc(8 * var(--u-rpx));
		padding-top: calc(8 * var(--u-rpx));
		border-top: 0;
	}


	.auth-age-warning {
		display: block;
		color: rgba(255, 255, 255, 0.38);
		font-size: calc(23 * var(--u-rpx));
		font-weight: 500;
		line-height: 1.5;
		text-align: center;
	}

	/* 登录整页（/auth）：与弹窗模式同款贴底 sheet，仅无遮罩、由页面提供深色光影背景 */
	.auth-layer.is-page {
		position: relative;
		inset: auto;
		align-items: flex-end;
		height: auto;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		padding: 0;
		overflow: hidden;
		background: transparent;
		/* 整页背景本身是静态渐变光斑，无需再模糊（省一次全屏合成） */
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
		animation: none;
	}

	.auth-layer.is-page .auth-dialog {
		/* 整页登录同样保持 88vh 定高，内部 .auth-dialog-body 负责滚动 */
		height: calc(var(--real-vh, 100lvh) * 0.88);
		max-height: calc(var(--real-vh, 100lvh) * 0.88) !important;
		overflow: hidden;
		-webkit-overflow-scrolling: touch;
	}

	/* 条款弹层在登录页里，要盖过固定的标题栏（同时保持高于 .auth-layer 的 1000） */
	.auth-layer.is-doc-open {
		z-index: 1010 !important;
	}

	@media screen and (min-width: 768px) {
		.auth-layer {
			padding: 0;
		}

		.auth-dialog {
			max-width: 100%;
			border-radius: 26px 26px 0 0 !important;
			--pad-y-top: 12px;
			--pad-y-bottom: 32px;
			padding: var(--pad-y-top) 24px var(--pad-y-bottom);
		}

		.auth-layer.is-page {
			padding: 0;
		}
	}

	/* 宽视口（桌面窗口/平板）：rpx 会按 100vw/750 无限放大，而弹层宽度上限只有 430px，
	   两者一叠加内容就撑破屏幕（登录法务行被切）。这里把基准锁回 375 设计稿，弹层始终完整可见。 */
	@media screen and (min-width: 481px) {
		.auth-layer {
			/* 0.5px ≈ 375 设计稿基准；视口变宽时极缓慢跟涨（0.092vw），上限 0.58px，
			   既不会像原生 rpx 那样放大 1.5 倍撑破屏幕，也不会比页面明显小一号 */
			--u-rpx: clamp(0.5px, 0.092vw, 0.58px);
		}

		.auth-dialog {
			max-height: calc(100vh - 24px);
			max-height: calc(var(--real-vh, 100lvh) - 24px);
		}
	}

	/* ── 高度自适应：PC 小窗 / 手机横屏 ────────────────────────────
	   弹层贴底且 max-height 有限，窗口一矮（如 535×445）内容就超出，
	   法务行被切掉半行。这里只压纵向留白（间距/内边距/控件高度），
	   字号和宽度不变，保证「主按钮 + 法务行」在一屏内完整可见。 */
	@media screen and (max-height: 660px) {
		.auth-dialog {
			--pad-y-bottom: calc(max(20px, calc(40 * var(--u-rpx))) + env(safe-area-inset-bottom));
		}

		.auth-drag-pill {
			margin-bottom: calc(22 * var(--u-rpx));
		}

		.auth-head {
			/* 定高 88vh 后矮屏空间更紧，品牌区收紧，保证法务行整行可见 */
			padding-top: calc(6 * var(--u-rpx));
			margin-bottom: calc(24 * var(--u-rpx));
		}

		.auth-brand-name {
			font-size: calc(56 * var(--u-rpx));
		}

		.auth-head-sub {
			margin-top: calc(12 * var(--u-rpx));
			font-size: calc(24 * var(--u-rpx));
		}

		.auth-tabs {
			margin-bottom: calc(22 * var(--u-rpx));
		}

		.auth-form {
			gap: calc(18 * var(--u-rpx));
		}

		.auth-secure-line {
			margin-top: calc(14 * var(--u-rpx));
		}

		.auth-legal-line {
			margin-top: calc(12 * var(--u-rpx));
		}
	}

	@media screen and (max-height: 540px) {
		.auth-dialog {
			--pad-y-bottom: calc(max(16px, calc(26 * var(--u-rpx))) + env(safe-area-inset-bottom));
		}

		.auth-drag-pill {
			margin-bottom: calc(14 * var(--u-rpx));
		}

		.auth-head {
			margin-bottom: calc(16 * var(--u-rpx));
		}

		.auth-tabs {
			margin-bottom: calc(16 * var(--u-rpx));
		}

		.auth-form {
			gap: calc(14 * var(--u-rpx));
		}

		.auth-input-shell,
		.phone-field,
		.secret-field {
			min-height: calc(84 * var(--u-rpx));
		}

		.auth-submit {
			height: calc(84 * var(--u-rpx));
			margin-top: calc(12 * var(--u-rpx));
		}

		.auth-legal-line {
			margin-top: calc(8 * var(--u-rpx));
		}
	}

	/* 极矮窗口（手机横屏 390 高）：再压一档，登录态仍能一屏装下；
	   注册态字段多，允许弹层内部滚动，但主按钮不会被挤出可视区 */
	@media screen and (max-height: 440px) {
		.auth-dialog {
			--pad-y-top: calc(14 * var(--u-rpx));
			--pad-y-bottom: calc(calc(14 * var(--u-rpx)) + env(safe-area-inset-bottom));
		}

		/* 抓手条在极矮窗口里只是装饰，直接隐去换出 10px 可视空间 */
		.auth-drag-pill {
			display: none;
		}

		.auth-head {
			margin-bottom: calc(12 * var(--u-rpx));
		}

		.auth-tabs {
			margin-bottom: calc(12 * var(--u-rpx));
		}

		.auth-form {
			gap: calc(12 * var(--u-rpx));
		}

		.auth-input-shell,
		.phone-field,
		.secret-field {
			min-height: calc(76 * var(--u-rpx));
		}

		.auth-submit {
			height: calc(76 * var(--u-rpx));
		}
	}
</style>
