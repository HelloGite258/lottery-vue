<template>
	<view class="profile-page">
		<view class="page-bg"></view>

		<!-- 顶部导航（与其他子页面保持一致） -->
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('drawer.items.profile') }}</text>
				<text class="header-desc">{{ $t('profile.pageDesc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- 头像 + 用户名展示卡 -->
				<view class="avatar-card">
					<view class="avatar-ring">
						<image
							v-if="userAvatar"
							class="avatar-img"
							:src="userAvatar"
							mode="aspectFill"
							@error="avatarLoadFailed = true"
						></image>
						<view v-else class="avatar-fallback">
							<text class="avatar-letter">{{ avatarInitial }}</text>
						</view>
					</view>
					<view class="avatar-info">
						<text class="avatar-name">{{ displayName }}</text>
						<view class="locked-row">
              <uni-icons type="locked" size="20" color="rgba(var(--th-tx-rgb), 0.8)"></uni-icons>
							<text class="locked-hint">{{ $t('profile.mobileLockedHint') }}</text>
						</view>
					</view>
				</view>

				<!-- ── 联系方式 ── -->
				<view class="form-section">
					<text class="section-label">{{ $t('profile.contactInfo') }}</text>
					<view class="form-card">

						<!-- 手机号 -->
						<view class="form-field">
							<view class="field-head">
								<view class="field-icon is-blue">
									<uni-icons type="phone-filled" size="20" color="var(--th-blue)"></uni-icons>
								</view>
								<text class="field-name">{{ $t('profile.mobile') }}</text>
								<text class="required-mark">*</text>
							</view>
							<c-input
								type="number"
								v-model="form.mobile"
								:placeholder="$t('profile.mobilePlaceholder')"
								:maxlength="10"
								:disabled="mobileLocked"
								:has-error="mobileHasError"
							/>
							<view v-if="mobileLocked" class="locked-row">
								<uni-icons type="locked" size="13" color="rgba(var(--th-tx-rgb), 0.7)"></uni-icons>
								<text class="locked-hint">{{ $t('profile.mobileLockedHint') }}</text>
							</view>
							<!-- 格式错误 -->
							<text v-if="mobileRequiredError" class="field-error">
								{{ $t('profile.mobileRequired') }}
							</text>
							<text v-else-if="form.mobile && !phoneValid" class="field-error">
								{{ $t('profile.mobileError') }}
							</text>
						</view>

						<view class="field-sep"></view>

						<!-- 邮箱 -->
						<view class="form-field">
							<view class="field-head">
								<view class="field-icon is-gold">
									<uni-icons type="email-filled" size="20" color="var(--th-gold)"></uni-icons>
								</view>
								<text class="field-name">{{ $t('profile.email') }}</text>
							</view>
							<c-input
								v-model="form.email"
								:placeholder="$t('profile.emailPlaceholder')"
								:has-error="!!form.email && !emailValid"
							/>
							<text v-if="!!form.email && !emailValid" class="field-error">
								{{ $t('profile.emailError') }}
							</text>
						</view>

					</view>
				</view>

				<!-- ── 社交账号 ── -->
				<view class="form-section">
					<text class="section-label">{{ $t('profile.socialAccounts') }}</text>
					<view class="form-card">

						<view v-for="(item, idx) in socialFields" :key="item.key">
							<view class="form-field">
								<view class="field-head">
									<view :class="['field-icon', 'is-' + item.tone]">
									<view class="svg-icon" v-html="coloredMark(item)"></view>
								</view>
									<text class="field-name">{{ item.label }}</text>
								</view>
								<c-input
									v-model="form[item.key]"
									:placeholder="item.placeholder"
								/>
							</view>
							<view v-if="idx < socialFields.length - 1" class="field-sep"></view>
						</view>

					</view>
				</view>

				<!-- 保存按钮 -->
				<button
					:class="['save-btn', { 'is-saving': saving, 'is-disabled': !canSave && !saving }]"
					:disabled="saving || !canSave"
					@tap="handleSave"
				>
					<view v-if="saving" class="save-spinner"></view>
					<text>{{ saving ? $t('profile.saving') : $t('profile.saveBtn') }}</text>
				</button>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { getAuthSession, isLoggedIn } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { ensureUserAvatarIndex, getUserAvatarPath } from '@/utils/user-avatar.js'
	import { reLaunchWithProgress } from '@/utils/route-progress.js'
	import { bindingPlayerInfo, getPlayerInfo } from '@/api/profile.js'

	export default {
		name: 'ProfilePage',
		data() {
			return {
				avatarIndex: 1,
				avatarLoadFailed: false,
				userInfo: null,
				saving: false,
				// 记录服务端返回的原始手机号，号码未变化时跳过远程校验
				originalMobile: '',
				saveAttempted: false,
				form: {
					mobile: '',
					email: '',
					facebook: '',
					instagram: '',
					telegram: '',
					whatsApp: ''
				}
			}
		},
		computed: {
			// 注册时已绑定手机号的账号不允许再修改（与用户名同规则）
			mobileLocked() {
				return !!String(this.originalMobile || '').trim()
			},
			userAvatar() {
				if (this.avatarLoadFailed) return ''
				return getUserAvatarPath(this.avatarIndex)
			},
			// 与注册页保持一致：恰好 10 位数字
			phoneValid() {
				return /^\d{10}$/.test(String(this.form.mobile || ''))
			},
			emailValid() {
				return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(this.form.email || ''))
			},
			mobileRequiredError() {
				return this.saveAttempted && !String(this.form.mobile || '').trim()
			},
			// 输入框红框标记
			mobileHasError() {
				if (this.mobileRequiredError) return true
				if (!this.form.mobile) return false
				if (!this.phoneValid) return true
				return false
			},
			// 保存按钮是否可点
			canSave() {
				if (!String(this.form.mobile || '').trim()) return false
				if (!this.phoneValid) return false
				if (this.form.email  && !this.emailValid) return false
				return true
			},
			displayName() {
				const u = this.userInfo || {}
				const candidates = [u.phone, u.mobile, u.user_name, u.username, this.originalMobile, this.form.mobile]
				const phone = candidates
					.map((value) => String(value || '').trim())
					.find((value) => /^\d{10,}$/.test(value))
				if (phone) return phone
				return String(u.user_name || u.username || '').trim() || '--'
			},
			avatarInitial() {
				const name = String(this.displayName || '').trim()
				return name && name !== '--' ? name.charAt(0).toUpperCase() : 'U'
			},
			socialFields() {
				void this.__localeVersion
				const optional = ` (${this.$t('profile.optional')})`
				return [
					{
						key: 'facebook',
						mark: '<svg t="1779641383332" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="5472" width="200" height="200"><path d="M725.333333 85.333333 725.333333 85.333333 725.333333 85.333333 725.333333 256 640 256C610.56 256 597.333333 290.56 597.333333 320L597.333333 426.666667 597.333333 426.666667 725.333333 426.666667 725.333333 597.333333 597.333333 597.333333 597.333333 938.666667 426.666667 938.666667 426.666667 597.333333 298.666667 597.333333 298.666667 426.666667 426.666667 426.666667 426.666667 256C426.666667 161.706667 503.04 85.333333 597.333333 85.333333L725.333333 85.333333Z" p-id="5473"></path></svg>',
						tone: 'facebook',
						label: this.$t('profile.facebook'),
						placeholder: `${this.$t('profile.facebookPlaceholder')}${optional}`
					},
					{
						key: 'instagram',
						mark: '<svg t="1779641443533" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="8108" width="200" height="200"><path d="M512 378.7c-73.4 0-133.3 59.9-133.3 133.3S438.6 645.3 512 645.3 645.3 585.4 645.3 512 585.4 378.7 512 378.7z" p-id="8109"></path><path d="M911.8 512c0-55.2 0.5-109.9-2.6-165-3.1-64-17.7-120.8-64.5-167.6-46.9-46.9-103.6-61.4-167.6-64.5-55.2-3.1-109.9-2.6-165-2.6-55.2 0-109.9-0.5-165 2.6-64 3.1-120.8 17.7-167.6 64.5C132.6 226.3 118.1 283 115 347c-3.1 55.2-2.6 109.9-2.6 165s-0.5 109.9 2.6 165c3.1 64 17.7 120.8 64.5 167.6 46.9 46.9 103.6 61.4 167.6 64.5 55.2 3.1 109.9 2.6 165 2.6 55.2 0 109.9 0.5 165-2.6 64-3.1 120.8-17.7 167.6-64.5 46.9-46.9 61.4-103.6 64.5-167.6 3.2-55.1 2.6-109.8 2.6-165zM512 717.1c-113.5 0-205.1-91.6-205.1-205.1S398.5 306.9 512 306.9 717.1 398.5 717.1 512 625.5 717.1 512 717.1z m213.5-370.7c-26.5 0-47.9-21.4-47.9-47.9s21.4-47.9 47.9-47.9 47.9 21.4 47.9 47.9c-0.1 26.6-21.4 47.9-47.9 47.9z" p-id="8110"></path></svg>',
						tone: 'instagram',
						label: this.$t('profile.instagram'),
						placeholder: `${this.$t('profile.instagramPlaceholder')}${optional}`
					},
					{
						key: 'telegram',
						mark: '<svg t="1779641462641" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="9096" width="200" height="200"><path d="M834.24 127.872a95.168 95.168 0 0 0-29.856 7.136h-0.128c-9.12 3.616-52.48 21.856-118.4 49.504l-236.224 99.488c-169.504 71.36-336.128 141.632-336.128 141.632l1.984-0.768s-11.488 3.776-23.488 12a64.96 64.96 0 0 0-18.752 18.144c-5.888 8.64-10.624 21.856-8.864 35.52 2.88 23.104 17.856 36.96 28.608 44.608 10.88 7.744 21.248 11.36 21.248 11.36h0.256l156.256 52.64c7.008 22.496 47.616 156 57.376 186.752 5.76 18.368 11.36 29.856 18.368 38.624 3.392 4.48 7.36 8.224 12.128 11.232a35.808 35.808 0 0 0 7.872 3.392l-1.6-0.384c0.48 0.128 0.864 0.512 1.216 0.64 1.28 0.352 2.144 0.48 3.776 0.736 24.736 7.488 44.608-7.872 44.608-7.872l1.12-0.896 92.256-84 154.624 118.624 3.52 1.504c32.224 14.144 64.864 6.272 82.112-7.616 17.376-13.984 24.128-31.872 24.128-31.872l1.12-2.88 119.488-612.128c3.392-15.104 4.256-29.248 0.512-42.976a57.824 57.824 0 0 0-24.992-33.504 59.904 59.904 0 0 0-34.144-8.64z m-3.232 65.6c-0.128 2.016 0.256 1.792-0.64 5.664v0.352l-118.368 605.76c-0.512 0.864-1.376 2.752-3.744 4.64-2.496 1.984-4.48 3.232-14.88-0.896l-189.12-144.992-114.24 104.128 24-153.28 308.992-288c12.736-11.84 8.48-14.336 8.48-14.336 0.896-14.528-19.232-4.256-19.232-4.256l-389.632 241.376-0.128-0.64-186.752-62.88v-0.128l-0.48-0.096a8.64 8.64 0 0 0 0.96-0.384l1.024-0.512 0.992-0.352s166.752-70.272 336.256-141.632c84.864-35.744 170.368-71.744 236.128-99.52 65.76-27.616 114.368-47.872 117.12-48.96 2.624-1.024 1.376-1.024 3.264-1.024z" p-id="9097"></path></svg>',
						tone: 'telegram',
						label: this.$t('profile.telegram'),
						placeholder: `${this.$t('profile.telegramPlaceholder')}${optional}`
					},
					{
						key: 'whatsApp',
						mark: '<svg t="1779641475992" class="icon" viewBox="0 0 1025 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="10075" width="200" height="200"><path d="M513.43328 32C228.63328 32 1.43328 243.2 1.43328 505.6c0 83.2 22.4 160 60.8 230.4 6.4 9.6 9.6 22.4 3.2 38.4L1.43328 955.2c-6.4 16 9.6 32 28.8 28.8l182.4-70.4c9.6-3.2 22.4-3.2 35.2 3.2 76.8 44.8 169.6 70.4 265.6 70.4 284.8-3.2 512-214.4 512-476.8C1022.23328 243.2 795.03328 32 513.43328 32z m233.6 654.4c-12.8 28.8-60.8 54.4-83.2 54.4-22.4 0-22.4 16-144-35.2-121.6-54.4-195.2-185.6-201.6-192-6.4-9.6-48-67.2-44.8-128s35.2-89.6 48-99.2c12.8-12.8 25.6-12.8 32-12.8h22.4c6.4 0 19.2 0 25.6 22.4 9.6 25.6 32 86.4 35.2 92.8 3.2 6.4 3.2 12.8 0 22.4-3.2 9.6-6.4 12.8-12.8 19.2-6.4 6.4-12.8 16-19.2 22.4-6.4 6.4-12.8 12.8-6.4 25.6s28.8 54.4 64 86.4c44.8 44.8 83.2 57.6 96 64 12.8 6.4 19.2 6.4 25.6-3.2 6.4-6.4 32-35.2 41.6-48s16-9.6 28.8-6.4c9.6 3.2 70.4 35.2 83.2 41.6 12.8 6.4 19.2 9.6 22.4 16-3.2 6.4-3.2 32-12.8 57.6z" fill="#888888" p-id="10076"></path></svg>',
						tone: 'whatsapp',
						label: this.$t('profile.whatsApp'),
						placeholder: `${this.$t('profile.whatsAppPlaceholder')}${optional}`
					}
				]
			}
		},
		created() {
			this.bootProfile()
		},
		onLoad() {
			this.bootProfile()
		},
		onShow() {
			this.bootProfile()
		},
		methods: {
			bootProfile() {
				// getPlayerInfoBinding 没有 @PassToken
				if (!isLoggedIn(getAuthSession())) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						requireLoginOrLeave()
					}
					return
				}
				this._loginGateShown = false
				if (this._profileBooted) return
				this._profileBooted = true
				this.avatarIndex = ensureUserAvatarIndex()
				const session = getAuthSession()
				this.userInfo = session.userInfo || null
				if (this.userInfo) {
					const mobile = this.userInfo.mobile || this.userInfo.phone || ''
					this.form.mobile = mobile
					this.originalMobile = mobile
					this.form.email = this.userInfo.email || ''
				}
				this.loadProfileData()
			},
			/**
			 * 给 SVG 字符串注入品牌色并固定尺寸为 26×26
			 * 原理：
			 *  1. 把 <svg 开头的标签整体提取出来
			 *  2. 在标签内替换/注入 width height fill 三个属性
			 *  3. 拼回其余内容（path 等）
			 */
			coloredMark(item) {
				const colorMap = {
					facebook:  '#6ba4ff',
					instagram: '#f47aaa',
					telegram:  '#62ccf0',
					whatsapp:  '#4dda88'
				}
				const color = colorMap[item.tone] || '#ffffff'
				const svg = item.mark
				// 提取 <svg ...> 开标签（含属性，不含内容）
				const tagEnd = svg.indexOf('>')
				if (tagEnd === -1) return svg
				let tag = svg.slice(0, tagEnd + 1)      // "<svg ...>"
				const rest = svg.slice(tagEnd + 1)       // "<path .../></svg>"

				// 替换或注入 width / height / fill 在 tag 内
				const setAttr = (str, attr, val) => {
					const re = new RegExp(`\\b${attr}="[^"]*"`)
					return re.test(str)
						? str.replace(re, `${attr}="${val}"`)
						: str.replace('<svg ', `<svg ${attr}="${val}" `)
				}
				tag = setAttr(tag, 'width',  '26')
				tag = setAttr(tag, 'height', '26')
				tag = setAttr(tag, 'fill',   color)

				// 同时移除 path 上的硬编码 fill（WhatsApp 有 fill="#888888"）
				const cleanRest = rest.replace(/\s+fill="[^"]*"/g, '')

				return tag + cleanRest
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/account' })
				}
			},
			loadProfileData() {
				getPlayerInfo()
					.then((res) => {
						const data = (res && res.data) ? res.data : res
						if (!data) return
						if (data.mobile) {
							this.form.mobile    = data.mobile
							this.originalMobile = data.mobile  // 服务端优先
						}
						if (data.email)    this.form.email    = data.email
						if (data.facebook) this.form.facebook = data.facebook
						if (data.instagram)this.form.instagram= data.instagram
						if (data.telegram) this.form.telegram = data.telegram
						if (data.whatsApp) this.form.whatsApp = data.whatsApp
					})
					.catch(() => {
						// 静默失败：保留本地预填值
					})
			},
			handleSave() {
				if (!isLoggedIn(getAuthSession())) {
					requireLoginOrLeave()
					return
				}
				if (this.saving) return
				this.saveAttempted = true
				if (!String(this.form.mobile || '').trim()) {
					uni.showToast({ title: this.$t('profile.mobileRequired'), icon: 'none' })
					return
				}
				if (!this.phoneValid) {
					uni.showToast({ title: this.$t('profile.mobileError'), icon: 'none' })
					return
				}
				if (this.form.email && !this.emailValid) {
					uni.showToast({ title: this.$t('profile.emailError'), icon: 'none' })
					return
				}
				this.saving = true
				bindingPlayerInfo(this.form)
					.then(() => {
						uni.showToast({ title: this.$t('profile.saveSuccess'), icon: 'success' })
					})
					.catch(() => {
						uni.showToast({ title: this.$t('profile.saveFail'), icon: 'none' })
					})
					.finally(() => {
						this.saving = false
					})
			}
		}
	}
</script>

<style>
	page {
		background: transparent;
	}

	html .profile-page.profile-page,
	html .profile-page.profile-page .page-bg,
	html[data-theme='light'] .profile-page.profile-page,
	html[data-theme='light'] .profile-page.profile-page .page-bg {
		background-color: #0a0a0a !important;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%) !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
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

	/* ── 页面结构 ─────────────────────────────── */

	.profile-page {
		position: relative;
		height: 100%;
		min-height: 0;
		background: transparent;
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		background-color: #0a0a0a;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		pointer-events: none;
	}

	/* ── 顶部导航 ─────────────────────────────── */

	.page-header {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		height: calc(116rpx + env(safe-area-inset-top));
		margin: 0 auto;
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.96), rgba(var(--th-bg-rgb), 0));
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.header-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.header-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.1;
	}

	.header-desc {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	/* ── 内容区域 ─────────────────────────────── */

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100%;
		background: transparent;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		padding: calc(140rpx + env(safe-area-inset-top)) 28rpx 0;
	}

	.bottom-pad {
		height: calc(60rpx + env(safe-area-inset-bottom));
	}

	/* ── 头像卡 ──────────────────────────────── */

	.avatar-card {
		display: flex;
		align-items: center;
		gap: 28rpx;
		padding: 32rpx 28rpx;
		margin-bottom: 28rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 26rpx;
		background:
			linear-gradient(135deg, rgba(var(--th-accent-rgb), 0.14), rgba(var(--th-blue-rgb), 0.06) 50%, rgba(var(--th-ink-rgb), 0.03)),
			rgba(var(--th-panel-rgb), 0.92);
	}

	.avatar-ring {
		flex-shrink: 0;
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		padding: 4rpx;
		background: linear-gradient(135deg, var(--th-accent), rgba(var(--th-ink-rgb), 0.18));
	}

	.avatar-img,
	.avatar-fallback {
		width: 100%;
		height: 100%;
		border-radius: 50%;
		overflow: hidden;
	}

	.avatar-fallback {
		display: flex;
		align-items: center;
		justify-content: center;
		background: linear-gradient(135deg, var(--th-dk-0e273a), var(--th-dk-103f33));
	}

	.avatar-letter {
		color: var(--th-tx-strong);
		font-size: 44rpx;
		font-weight: 900;
		line-height: 1;
	}

	.avatar-info {
		flex: 1;
		min-width: 0;
	}

	.avatar-name {
		display: block;
		color: var(--th-tx-strong);
		font-size: 36rpx;
		font-weight: 900;
		line-height: 1.2;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.locked-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-top: 10rpx;
	}

	.locked-hint {
		color: rgba(var(--th-tx-rgb), 0.8);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.3;
	}

	/* ── 表单分区 ─────────────────────────────── */

	.form-section {
		margin-bottom: 28rpx;
	}

	.section-label {
		display: block;
		margin-bottom: 14rpx;
		padding-left: 4rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	/* ── 表单卡片 ─────────────────────────────── */

	.form-card {
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 22rpx;
		background: rgba(var(--th-panel-rgb), 0.9);
		overflow: hidden;
	}

	.form-field {
		padding: 22rpx 22rpx 18rpx;
	}

	.field-sep {
		height: 1rpx;
		margin: 0 22rpx;
		background: rgba(var(--th-ink-rgb), 0.06);
	}

	/* ── 字段头部（图标 + 标签 + 可选标记） ──── */

	.field-head {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-bottom: 14rpx;
	}

	.field-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 52rpx;
		height: 52rpx;
		border-radius: 14rpx;
	}

	.field-mark {
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
	}

	/* v-html SVG 图标容器 */
	.svg-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		line-height: 1;
	}

	/* 穿透 scoped，让注入的 SVG 自适应 */
	.svg-icon :deep(svg) {
		display: block;
		flex-shrink: 0;
	}

	.field-name {
		color: rgba(var(--th-ink-rgb), 0.78);
		font-size: 26rpx;
		font-weight: 850;
		line-height: 1;
	}

	.required-mark {
		margin-left: -8rpx;
		color: var(--th-danger-2);
		font-size: 26rpx;
		font-weight: 900;
		line-height: 1;
	}

	.field-error {
		display: block;
		margin-top: 10rpx;
		padding-left: 4rpx;
		color: var(--th-orange);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.35;
	}

	/* 远程校验提示：默认绿色（可用），is-error 变橙红 */
	.field-tip {
		display: block;
		margin-top: 10rpx;
		padding-left: 4rpx;
		color: var(--th-accent);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.35;
	}

	.field-tip.is-error {
		color: var(--th-orange);
	}

	/* ── 色调 ─────────────────────────────────── */

	.is-blue      { background: rgba(var(--th-blue-rgb), 0.16); color: var(--th-blue); }
	.is-gold      { background: rgba(var(--th-amber-rgb), 0.16);  color: var(--th-gold); }
	.is-facebook  { background: rgba(24, 119, 242, 0.18);  color: #6ba4ff; }
	.is-instagram { background: rgba(225, 48, 108, 0.16);  color: #f47aaa; }
	.is-telegram  { background: rgba(38, 166, 222, 0.18);  color: #62ccf0; }
	.is-whatsapp  { background: rgba(37, 211, 102, 0.16);  color: #4dda88; }

	/* ── 保存按钮 ─────────────────────────────── */

	.save-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 14rpx;
		width: 100%;
		height: 96rpx;
		margin-top: 8rpx;
		border-radius: 22rpx;
		background: var(--th-accent);
		color: var(--th-white);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1;
		box-shadow: 0 14rpx 36rpx rgba(var(--th-accent-rgb), 0.28);
		transition: opacity 200ms ease;
	}

	.save-btn:active {
		opacity: 0.82;
	}

	.save-btn.is-saving,
	.save-btn.is-disabled {
		opacity: 0.45;
		box-shadow: none;
	}

	.save-spinner {
		width: 36rpx;
		height: 36rpx;
		border: 4rpx solid rgba(var(--th-dk-03130a-rgb), 0.22);
		border-top-color: rgba(var(--th-dk-03130a-rgb), 0.82);
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}

	@media screen and (min-width: 99999px) {
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}
	}
</style>
