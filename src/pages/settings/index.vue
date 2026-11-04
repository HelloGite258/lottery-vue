<template>
	<view class="settings-page">
		<view class="page-bg"></view>

		<!-- 顶部导航（与 faq / responsible-gaming 一致） -->
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('account.settings') }}</text>
				<text class="header-desc">{{ $t('settings.pageDesc') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">

				<!-- ── 账户安全 ── -->
<!--				<view class="menu-section">
					<text class="section-title">{{ $t('settings.security') }}</text>
					<view class="menu-card">
						<view
							v-for="(item, index) in securityItems"
							:key="item.key"
							:class="['menu-row', { 'is-last': index === securityItems.length - 1 }]"
							@tap="handleTap(item)"
						>
							<view :class="['row-icon', 'is-' + item.tone]">
								<uni-icons
									v-if="item.customPrefix"
									:custom-prefix="item.customPrefix"
									:type="item.icon"
									size="20"
									color="currentColor"
								></uni-icons>
								<uni-icons
									v-else-if="item.icon"
									:type="item.icon"
									size="20"
									color="currentColor"
								></uni-icons>
								<text v-else class="row-mark">{{ item.mark }}</text>
							</view>
							<view class="row-copy">
								<text class="row-title">{{ item.label }}</text>
								<text v-if="item.desc" class="row-desc">{{ item.desc }}</text>
							</view>
							<view class="row-arrow"></view>
						</view>
					</view>
				</view>-->

				<!-- ── 帮助与支持 ── -->
				<view class="menu-section">
					<text class="section-title">{{ $t('settings.support') }}</text>
					<view class="menu-card">
						<view
							v-for="(item, index) in supportItems"
							:key="item.key"
							:class="['menu-row', { 'is-last': index === supportItems.length - 1 }]"
							@tap="handleTap(item)"
						>
							<view :class="['row-icon', 'is-' + item.tone]">
								<uni-icons
									v-if="item.iconClass"
									custom-prefix="iconfont"
									:type="item.iconClass"
									:size="item.key === 'responsible' ? 22 : 18"
									color="currentColor"
								></uni-icons>
								<uni-icons
									v-else-if="item.uniIcon"
									:type="item.uniIcon"
									size="20"
									color="currentColor"
								></uni-icons>
								<text v-else class="row-mark">{{ item.mark }}</text>
							</view>
							<view class="row-copy">
								<text class="row-title">{{ item.label }}</text>
								<text v-if="item.desc" class="row-desc">{{ item.desc }}</text>
							</view>
							<view class="row-arrow"></view>
						</view>
					</view>
				</view>

				<!-- ── 偏好设置 ── -->
				<view class="menu-section">
					<text class="section-title">{{ $t('drawer.sections.more') }}</text>
					<view class="menu-card">
						<!-- 语言 -->
						<view class="menu-row" @tap="langModalVisible = true">
							<view class="row-icon is-blue">
								<uni-icons custom-prefix="iconfont" type="icon-yuyanqiehuan" size="18" color="currentColor"></uni-icons>
							</view>
							<view class="row-copy">
								<text class="row-title">{{ $t('drawer.items.language') }}</text>
							</view>
							<view class="row-meta-wrap">
								<image class="row-meta-flag" :src="getLocaleFlag(currentLocale)" mode="aspectFit"></image>
								<text class="row-meta">{{ currentLocaleLabel }}</text>
							</view>
							<view class="row-arrow"></view>
						</view>
						<view class="menu-row is-last" @tap="handleTap({ label: $t('drawer.items.about'), url: '/about' })">
							<view class="row-icon is-cyan">
								<uni-icons type="info" size="20" color="currentColor"></uni-icons>
							</view>
							<view class="row-copy">
								<text class="row-title">{{ $t('drawer.items.about') }}</text>
							</view>
							<view class="row-arrow"></view>
						</view>
					</view>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<!-- 语言选择弹窗 -->
		<view v-if="langModalVisible" class="modal-mask" @tap.stop="langModalVisible = false">
			<view class="modal-box lang-modal" @tap.stop>
				<text class="modal-title">{{ $t('drawer.items.language') }}</text>
				<view class="lang-list">
					<view
						v-for="option in $getLocaleOptions()"
						:key="option.code"
						:class="['lang-item', { 'is-active': currentLocale === option.code }]"
						@tap="selectLanguage(option.code)"
					>
						<view class="lang-item-copy">
							<image class="lang-item-flag" :src="getLocaleFlag(option.code)" mode="aspectFit"></image>
							<text class="lang-item-label">{{ option.label }}</text>
						</view>
						<uni-icons
							v-if="currentLocale === option.code"
							type="checkmarkempty"
							size="20"
							color="var(--th-accent)"
						></uni-icons>
					</view>
				</view>
				<button class="modal-btn is-cancel" @tap="langModalVisible = false">
					{{ $t('common.cancel') }}
				</button>
			</view>
		</view>
	</view>
</template>

<script>
	import { getLocaleFlag } from '@/utils/locale-flag.js'

	export default {
		name: 'SettingsPage',
		data() {
			return {
				currentLocale: '',
				langModalVisible: false
			}
		},
		computed: {
			currentLocaleLabel() {
				void this.__localeVersion
				const options = this.$getLocaleOptions()
				const match = options.find((o) => o.code === this.currentLocale)
				return match ? match.label : ''
			},
			securityItems() {
				void this.__localeVersion
				return [
					{
						key: 'change-login-pwd',
						mark: '🔑',
						tone: 'blue',
						label: this.$t('settings.changeLoginPwd'),
						desc: this.$t('settings.changeLoginPwdDesc'),
						url: '/security'
					},
					{
						key: 'change-pay-pwd',
						mark: '🔒',
						tone: 'gold',
						label: this.$t('settings.changePayPwd'),
						desc: this.$t('settings.changePayPwdDesc'),
						url: '/security'
					}
				]
			},
			supportItems() {
				void this.__localeVersion
				return [
					{
						key: 'faq',
            uniIcon: 'help',
						tone: 'cyan',
						label: this.$t('drawer.items.faq'),
						desc: this.$t('account.faqDesc'),
						url: '/faq'
					},
					{
						key: 'contact',
						uniIcon: 'headphones',
						tone: 'purple',
						label: this.$t('drawer.items.contact'),
						desc: this.$t('account.contactDesc'),
						url: '/customer-service'
					},
					{
						key: 'responsible',
						iconClass: 'icon-shuzi18',
						tone: 'green',
						label: this.$t('drawer.items.responsibleGaming'),
						desc: this.$t('account.responsibleDesc'),
						url: '/responsible-gaming'
					}
				]
			}
		},
		created() {
			this.syncLocale()
		},
		onLoad() {
			this.syncLocale()
		},
		onShow() {
			this.syncLocale()
		},
		watch: {
			__localeVersion() {
				this.syncLocale()
			}
		},
		methods: {
			getLocaleFlag,
			syncLocale() {
				this.currentLocale = this.$getLocale()
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					uni.reLaunch({ url: '/account' })
				}
			},
			handleTap(item) {
				if (item.url) {
					uni.navigateTo({ url: item.url })
					return
				}
				uni.showToast({ title: item.label, icon: 'none' })
			},
			selectLanguage(code) {
				if (code === this.currentLocale) {
					this.langModalVisible = false
					return
				}
				this.$setLocale(code)
				this.syncLocale()
				this.langModalVisible = false
			}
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

	.settings-page {
		position: relative;
		min-height: 100vh;
		min-height: var(--real-vh, 100lvh);
		background: var(--th-bg);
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
		background:
			radial-gradient(circle at 18% 8%, rgba(var(--th-accent-rgb), 0.2), transparent 28%),
			radial-gradient(circle at 90% 26%, rgba(var(--th-blue-rgb), 0.16), transparent 24%),
			linear-gradient(180deg, var(--th-bg-top) 0%, var(--th-bg) 48%, var(--th-bg) 100%);
		pointer-events: none;
	}

	/* ── 顶部导航（与 faq 完全一致） ───────────── */

	.page-header {
		position: fixed;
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
		color: rgba(var(--th-tx-rgb), 0.52);
		font-size: 22rpx;
		font-weight: 700;
		line-height: 1.2;
	}

	/* ── 内容区域 ─────────────────────────────── */

	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100vh;
		height: var(--real-vh, 100lvh);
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

	/* ── 分区 ────────────────────────────────── */

	.menu-section {
		margin-bottom: 28rpx;
	}

	.section-title {
		display: block;
		margin-bottom: 14rpx;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 900;
		line-height: 1;
		padding-left: 4rpx;
	}

	/* ── 菜单卡片：每行铺 zhanghu.webp ──────── */

	.menu-card {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
		overflow: visible;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
	}

	.menu-row {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14rpx;
		min-height: 132rpx;
		padding: 22rpx 48rpx 22rpx 28rpx;
		border: 0;
		border-radius: 0;
		background-color: transparent;
		background-image: url('/static/beijn/zhanghu.webp');
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		box-sizing: border-box;
	}

	.menu-row:active {
		opacity: 0.88;
	}

	.menu-row.is-last {
		border-bottom: 0;
	}

	.row-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 52rpx;
		height: 52rpx;
		border: 3rpx solid rgba(212, 175, 55, 0.9);
		border-radius: 50%;
		background: radial-gradient(circle at 50% 42%, rgba(72, 56, 22, 0.72), rgba(8, 8, 8, 0.88));
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 500;
		line-height: 1;
	}

	.row-mark {
		font-size: 24rpx;
		font-weight: 700;
	}

	.row-iconfont {
		font-size: 24rpx;
		font-weight: 400;
		line-height: 1;
	}

	.row-iconfont.is-large {
		font-size: 32rpx;
	}

	.row-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 7rpx;
		min-width: 0;
	}

	.row-title {
		color: #f6d98a;
		font-size: 30rpx;
		font-weight: 800;
		line-height: 1.15;
	}

	.row-desc {
		color: rgba(246, 217, 138, 0.72);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.32;
	}

	.row-meta {
		flex-shrink: 0;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 800;
	}

	.row-meta-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
		min-width: 0;
		margin-left: auto;
	}

	.row-meta-flag {
		flex-shrink: 0;
		width: 32rpx;
		height: 22rpx;
		border-radius: 3rpx;
	}

	.row-arrow {
		position: relative;
		flex-shrink: 0;
		width: 14rpx;
		height: 14rpx;
		margin-left: 12rpx;
		border-top: 3rpx solid #f6d98a;
		border-right: 3rpx solid #f6d98a;
		transform: rotate(45deg);
	}

	.row-icon.is-green,
	.row-icon.is-blue,
	.row-icon.is-gold,
	.row-icon.is-cyan,
	.row-icon.is-purple {
		background: radial-gradient(circle at 50% 42%, rgba(72, 56, 22, 0.72), rgba(8, 8, 8, 0.88));
		color: #f6d98a;
	}

	/* ── 语言弹窗（与 account 页完全一致） ─────── */

	.modal-mask {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		background: rgba(0, 0, 0, 0.6);
		backdrop-filter: blur(6px);
	}

	.modal-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		padding: 40rpx 36rpx calc(48rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid rgba(var(--th-ink-rgb), 0.1);
		border-radius: 28rpx 28rpx 0 0;
		background: linear-gradient(180deg, rgba(var(--th-dk-0e1c2a-rgb), 0.99), rgba(var(--th-dk-050c14-rgb), 1));
		animation: slideUp 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@keyframes slideUp {
		from { transform: translateY(100%); opacity: 0.6; }
		to   { transform: translateY(0);    opacity: 1;   }
	}

	.modal-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.lang-list {
		width: 100%;
		margin-top: 28rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 16rpx;
		overflow: hidden;
	}

	.lang-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 96rpx;
		padding: 0 28rpx;
		border-bottom: 1rpx solid rgba(var(--th-ink-rgb), 0.06);
		color: rgba(var(--th-ink-rgb), 0.72);
	}

	.lang-item:last-child {
		border-bottom: 0;
	}

	.lang-item:active {
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.lang-item.is-active {
		color: var(--th-accent);
	}

	.lang-item-copy {
		display: flex;
		align-items: center;
		gap: 16rpx;
		min-width: 0;
	}

	.lang-item-flag {
		flex-shrink: 0;
		width: 40rpx;
		height: 28rpx;
		border-radius: 4rpx;
	}

	.lang-item-label {
		font-size: 28rpx;
		font-weight: 700;
	}

	.modal-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 88rpx;
		margin-top: 20rpx;
		border-radius: 16rpx;
		font-size: 28rpx;
		font-weight: 900;
		line-height: 1;
	}

	.modal-btn.is-cancel {
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		background: rgba(var(--th-ink-rgb), 0.07);
		color: rgba(var(--th-ink-rgb), 0.72);
	}

	@media screen and (min-width: 99999px) {
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}
	}
</style>
