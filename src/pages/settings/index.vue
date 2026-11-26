<template>
	<view class="settings-page">
		<view class="page-bg"></view>

		<!-- 顶部导航（与 faq 一致） -->
		<view class="sec-header">
			<button class="sec-back" @tap="goBack">
				<uni-icons type="left" size="20" color="#C8B08A"></uni-icons>
			</button>
			<view class="sec-copy">
				<text class="sec-title">{{ $t('account.settings') }}</text>
				<text class="sec-sub">{{ $t('settings.pageDesc') }}</text>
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
					<!-- 聊天消息提醒开关 -->
					<view class="menu-row" @tap="toggleChatReminder">
						<view class="row-icon is-gold">
							<uni-icons type="chatbubble" size="18" color="currentColor"></uni-icons>
						</view>
						<view class="row-copy">
							<text class="row-title">{{ $t('chat.chatReminder') }}</text>
							<text class="row-desc">{{ $t('chat.chatReminderDesc') }}</text>
						</view>
						<view :class="['toggle-switch', { 'is-on': chatReminderEnabled }]">
							<view class="toggle-knob"></view>
						</view>
					</view>
					<!-- 语言 -->
					<view class="menu-row is-last" @tap="langModalVisible = true">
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
					</view>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>

		<!-- 语言选择：与首页抽屉共用同一个弹窗组件 -->
		<language-modal
			:visible="langModalVisible"
			@close="langModalVisible = false"
			@select="selectLanguage"
		/>
	</view>
</template>

<script>
	import { getLocaleFlag } from '@/utils/locale-flag.js'
	import LanguageModal from '@/components/language-modal/language-modal.vue'
	import { bindReminder, setReminderEnabled } from '@/utils/chat-notification.js'

	export default {
		name: 'SettingsPage',
		components: {
			LanguageModal
		},
		data() {
			return {
				currentLocale: '',
				langModalVisible: false,
				chatReminderEnabled: true,
				offChatReminder: null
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
				// 常见问题已并入「客服与帮助」页，这里只保留一个入口
				return [
					{
						key: 'support',
						uniIcon: 'headphones',
						tone: 'purple',
						label: this.$t('customerService.title'),
						desc: this.$t('account.contactDesc'),
						url: '/customer-service'
					}
				]
			}
		},
		created() {
			this.syncLocale()
			this.offChatReminder = bindReminder((enabled) => { this.chatReminderEnabled = enabled })
		},
		beforeUnmount() {
			if (this.offChatReminder) this.offChatReminder()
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
			toggleChatReminder() {
				const next = !this.chatReminderEnabled
				setReminderEnabled(next)
				uni.showToast({ title: next ? this.$t('chat.reminderOn') : this.$t('chat.reminderOff'), icon: 'none' })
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

	/* ── 顶部导航：与首页 topbar 同规格（58px + 安全区、#0B0B0D + 金线） ───────────── */

	.sec-header {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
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
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		box-sizing: border-box;
		width: 28px;
		height: 28px;
		padding: 4px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: #C8B08A;
	}
	.sec-back:active { background: rgba(255, 255, 255, 0.06); }

	.sec-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.sec-title {
		display: block;
		color: #E2D4BC;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.15;
		letter-spacing: 0.2px;
	}

	.sec-sub {
		display: block;
		overflow: hidden;
		color: #8C8275;
		font-size: 11px;
		font-weight: 500;
		line-height: 1.2;
		white-space: nowrap;
		text-overflow: ellipsis;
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
		padding: calc(58px + env(safe-area-inset-top) + 14px) 16px 0;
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

	/* ── 菜单卡片：纯 CSS 卡面，颜色走主题变量 ──────── */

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
		border: 1rpx solid rgba(var(--th-gold-rgb), 0.26);
		border-radius: 20rpx;
		background-color: rgba(var(--th-panel-rgb), 0.94);
		background-image:
			radial-gradient(120% 170% at 0% 0%, rgba(var(--th-gold-rgb), 0.1), transparent 46%),
			linear-gradient(180deg, rgba(var(--th-ink-rgb), 0.035), rgba(var(--th-ink-rgb), 0) 45%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		box-shadow: 0 12rpx 32rpx rgba(var(--th-shadow-rgb), 0.34);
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

	/* 聊天提醒开关 */
	.toggle-switch {
		flex-shrink: 0;
		box-sizing: border-box;
		width: 76rpx;
		height: 42rpx;
		margin-left: auto;
		padding: 4rpx;
		border-radius: 21rpx;
		background: rgba(255, 255, 255, 0.12);
		transition: background 0.2s ease;
	}

	.toggle-switch.is-on {
		background: #d9a23c;
	}

	.toggle-knob {
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: #f6efdf;
		box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.25);
		transition: transform 0.2s ease;
	}

	.toggle-switch.is-on .toggle-knob {
		transform: translateX(34rpx);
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

	@media screen and (min-width: 99999px) {
		.page-content {
			padding-left: 40rpx;
			padding-right: 40rpx;
		}
	}
</style>
