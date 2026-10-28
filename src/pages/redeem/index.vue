<template>
	<view class="redeem-page">
		<view class="page-bg"></view>

		<!-- ── 固定顶部 header ── -->
		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.9)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ $t('redeem.title') }}</text>
				<text class="header-sub">{{ $t('redeem.subtitle') }}</text>
			</view>
		</view>

		<scroll-view
			scroll-y
			class="content-scroll"
			:lower-threshold="80"
			@scrolltolower="loadMore"
		>
			<view class="page-content">

				<!-- ── 兑换卡片 ── -->
				<view class="redeem-card">
					<view class="card-head">
						<text class="card-icon">🎁</text>
						<text class="card-title">{{ $t('redeem.cardTitle') }}</text>
					</view>
					<text class="card-desc">{{ $t('redeem.cardDesc') }}</text>

					<view class="input-wrap">
						<input
							class="code-input"
							v-model="code"
							:placeholder="$t('redeem.placeholder')"
							placeholder-style="color: rgba(var(--th-tx-rgb), 0.6); font-size: 28rpx; letter-spacing: 0.08em;"
							:maxlength="32"
							@confirm="submitCode"
							@keydown.enter="submitCode"
						/>
					</view>

					<button
						:class="['submit-btn', submitting && 'is-loading']"
						:disabled="submitting"
						@tap="submitCode"
					>
						<text class="submit-text">{{ submitting ? $t('redeem.submitting') : $t('redeem.submitBtn') }}</text>
					</button>
				</view>

				<!-- ── 兑换说明 ── -->
				<view class="section-block">
					<text class="section-title">{{ $t('redeem.rulesTitle') }}</text>
					<view class="rules-card">
						<view
							v-for="(rule, i) in rulesList"
							:key="i"
							class="rule-row"
						>
							<view class="rule-dot"></view>
							<text class="rule-text">{{ rule }}</text>
						</view>
					</view>
				</view>

				<!-- ── 我的兑换记录 ── -->
				<view class="section-block">
					<text class="section-title">{{ $t('redeem.recordsTitle') }}</text>

					<!-- 骨架屏 -->
					<view v-if="recordsLoading" class="skeleton-list">
						<view v-for="i in 3" :key="i" class="skeleton-card shimmer"></view>
					</view>

					<!-- 空状态 -->
					<view v-else-if="records.length === 0" class="empty-wrap">
						<text class="empty-icon">🎫</text>
						<text class="empty-text">{{ $t('redeem.empty') }}</text>
						<text class="empty-sub">{{ $t('redeem.emptySub') }}</text>
					</view>

					<!-- 记录列表 -->
					<template v-else>
						<view
							v-for="item in records"
							:key="item.recordKey"
							class="record-card"
						>
							<view class="record-top">
								<text class="record-code">{{ item.code }}</text>
								<text class="record-amount">{{ item.rewardDesc }}</text>
							</view>
							<view class="record-bottom">
								<view :class="['status-dot', 'dot-' + item.statusColor]"></view>
								<text :class="['record-status', 'status-' + item.statusColor]">{{ item.statusText }}</text>
								<text class="record-sep">·</text>
								<text class="record-time">{{ item.createTime }}</text>
							</view>
						</view>

						<!-- 分页底部 -->
						<view class="records-footer">
							<text v-if="loadingMore" class="footer-text">{{ $t('common.loading') }}</text>
							<text v-else-if="noMore" class="footer-text">{{ $t('redeem.noMore') }}</text>
						</view>
					</template>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { submitRedeemCode, getRedeemHistory } from '@/api/redeem.js'
	import { isLoggedIn, getAuthSession } from '@/utils/auth-storage.js'
	import { requireLoginOrLeave } from '@/utils/auth-navigation.js'
	import { reLaunchWithProgress } from '@/utils/route-progress.js'

	const PAGE_SIZE = 10

	export default {
		name: 'RedeemPage',
		data() {
			return {
				code: '',
				submitting: false,
				records: [],
				recordsLoading: true,
				loadingMore: false,
				noMore: false,
				pageNo: 1
			}
		},
		computed: {
			rulesList() {
				void this.__localeVersion
				return this.$t('redeem.rules') || []
			}
		},
		created() {
			this.bootRedeem()
		},
		onShow() {
			this.bootRedeem()
		},
		methods: {
			bootRedeem() {
				if (!isLoggedIn(getAuthSession())) {
					if (!this._loginGateShown) {
						this._loginGateShown = true
						requireLoginOrLeave({ fallbackUrl: '/account' })
					}
					return
				}
				this._loginGateShown = false
				if (this._redeemLoaded) return
				this._redeemLoaded = true
				this.loadRecords(true)
			},
			goBack() {
				if (getCurrentPages().length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					reLaunchWithProgress({ url: '/account' })
				}
			},

			/* ── 提交兑换码 ── */
			submitCode() {
				const code = this.code.trim()
				if (!code) {
					uni.showToast({ title: this.$t('redeem.errorEmpty'), icon: 'none' })
					return
				}
				if (this.submitting) return
				this.submitting = true

				submitRedeemCode(code)
					.then(() => {
						uni.showToast({ title: this.$t('redeem.successMsg'), icon: 'success', duration: 2500 })
						this.code = ''
						this.loadRecords(true)
					})
					.catch((err) => {
						const msg = (err && err.message) ? err.message : this.$t('redeem.errorFail')
						uni.showToast({ title: msg, icon: 'none', duration: 2500 })
					})
					.finally(() => {
						this.submitting = false
					})
			},

			/* ── 加载兑换记录 ── */
			loadRecords(reset = false) {
				if (reset) {
					this.pageNo = 1
					this.noMore = false
					this.records = []
					this.recordsLoading = true
				} else {
					if (this.noMore || this.loadingMore) return
					this.loadingMore = true
				}

				getRedeemHistory({ pageNo: this.pageNo, pageSize: PAGE_SIZE })
					.then((page) => {
						const list = Array.isArray(page) ? page : (Array.isArray(page && page.records) ? page.records : [])
						const processed = list.map(item => this.processRecord(item))

						if (reset) {
							this.records = processed
						} else {
							this.records = [...this.records, ...processed]
						}

						const current = Number((page && page.current) || this.pageNo)
						const pages = Number((page && page.pages) || 0)
						if (pages > 0) {
							this.noMore = current >= pages
						} else if (list.length < PAGE_SIZE) {
							this.noMore = true
						} else {
							this.noMore = false
						}

						if (!this.noMore) {
							this.pageNo++
						}
					})
					.catch(() => {
						// 静默失败，只显示空状态
					})
					.finally(() => {
						this.recordsLoading = false
						this.loadingMore = false
					})
			},

			/* ── 上拉加载更多 ── */
			loadMore() {
				if (!this.noMore && !this.loadingMore && !this.recordsLoading) {
					this.loadRecords(false)
				}
			},

			/* ── 数据处理 ── */
			processRecord(item) {
				const status = item.status
				let statusText, statusColor

				const normalizedStatus = String(status == null ? '' : status).toLowerCase()
				if (status === 1 || normalizedStatus === 'success' || normalizedStatus === 'done' || normalizedStatus.indexOf('成功') !== -1 || normalizedStatus.indexOf('已领取') !== -1) {
					statusText  = item.status || this.$t('redeem.statusDone')
					statusColor = 'green'
				} else if (status === -1 || normalizedStatus === 'failed' || normalizedStatus === 'fail' || normalizedStatus.indexOf('失败') !== -1 || normalizedStatus.indexOf('无效') !== -1) {
					statusText  = item.status || this.$t('redeem.statusFail')
					statusColor = 'red'
				} else {
					statusText  = item.status || this.$t('redeem.statusPending')
					statusColor = 'gold'
				}

				const amount = Number(item.amount || 0)
				const sign = amount >= 0 ? '+' : ''
				const rewardDesc = item.rewardDesc || `${sign}$${amount.toFixed(2)} MXN`
				const recordKey = item.id || `${item.code || ''}-${item.createTime || ''}-${rewardDesc}`

				return { ...item, recordKey, statusText, statusColor, rewardDesc }
			}
		}
	}
</script>

<style>
	page { background: transparent; }
</style>

<style>
	html .redeem-page.redeem-page,
	html .redeem-page.redeem-page .page-bg,
	html[data-theme='light'] .redeem-page.redeem-page,
	html[data-theme='light'] .redeem-page.redeem-page .page-bg {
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
		padding: 0; margin: 0; border: 0;
		border-radius: 0; background: transparent;
		color: inherit; font: inherit; line-height: normal;
	}
	button::after { display: none; }

	/* ─── 页面结构 ── */
	.redeem-page {
		position: relative;
		height: 100%;
		min-height: 0;
		background-color: #0a0a0a;
		background-image:
			radial-gradient(ellipse at 50% 0%, rgba(212, 175, 55, 0.16), transparent 46%),
			radial-gradient(ellipse at 100% 100%, rgba(212, 175, 55, 0.08), transparent 38%);
		background-repeat: no-repeat;
		background-position: center center;
		background-size: 100% 100%;
		color: #ffffff;
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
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

	/* ─── 固定顶部 header ── */
	.page-header {
		position: absolute;
		left: 0; right: 0; top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		width: 100%;
		padding: calc(env(safe-area-inset-top) + 18rpx) 28rpx 18rpx;
		background: linear-gradient(180deg, rgba(var(--th-bg-rgb), 0.98) 60%, rgba(var(--th-bg-rgb), 0));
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
		flex-direction: column;
		gap: 4rpx;
	}

	.header-title {
		color: var(--th-tx-strong);
		font-size: 34rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.header-sub {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 600;
	}

	/* ─── 滚动区域 ── */
	.content-scroll {
		position: relative;
		z-index: 1;
		height: 100%;
		background: transparent;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(env(safe-area-inset-top) + 56px + 68rpx) 28rpx 0;
	}

	/* ─── 兑换卡片 ── */
	.redeem-card {
		padding: 36rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		box-shadow: none;
		margin-bottom: 28rpx;
	}

	.card-head {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-bottom: 14rpx;
	}

	.card-icon {
		font-size: 36rpx;
	}

	.card-title {
		font-size: 32rpx;
		font-weight: 900;
		color: #f6d98a;
	}

	.card-desc {
		color: rgba(255, 255, 255, 0.78);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.6;
		margin-bottom: 28rpx;
	}

	/* ─── 输入框 ── */
	.input-wrap {
		margin-bottom: 20rpx;
	}

	.code-input {
		box-sizing: border-box;
		width: 100%;
		height: 88rpx;
		padding: 0 28rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #111111;
		color: #ffffff;
		font-size: 28rpx;
		font-weight: 700;
		letter-spacing: 0.08em;
		outline: none;
		-webkit-appearance: none;
		appearance: none;
	}

	.code-input::placeholder {
		color: rgba(var(--th-tx-rgb), 0.6);
		font-size: 28rpx;
		font-weight: 700;
		letter-spacing: 0.08em;
		opacity: 1;
	}

	.code-input:focus {
		border-color: #f6d98a;
		background: #14120c;
	}

	/* ─── 提交按钮 ── */
	.submit-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 92rpx;
		border-radius: 0;
		background: #d4af37;
		box-shadow: none;
		transition: opacity 180ms;
	}

	.submit-btn.is-loading,
	.submit-btn[disabled] {
		opacity: 0.6;
	}

	.submit-btn:active:not([disabled]) {
		opacity: 0.88;
		transform: scale(0.99);
	}

	.submit-text {
		color: #1a1408;
		font-size: 30rpx;
		font-weight: 900;
	}

	/* ─── 兑换说明 / 记录 区块 ── */
	.section-block {
		margin-bottom: 28rpx;
	}

	.section-title {
		display: block;
		color: #f6d98a;
		font-size: 22rpx;
		font-weight: 900;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		margin-bottom: 14rpx;
	}

	/* ─── 说明卡片 ── */
	.rules-card {
		padding: 28rpx 32rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		display: flex;
		flex-direction: column;
		gap: 18rpx;
	}

	.rule-row {
		display: flex;
		align-items: flex-start;
		gap: 14rpx;
	}

	.rule-dot {
		flex-shrink: 0;
		width: 8rpx;
		height: 8rpx;
		margin-top: 10rpx;
		border-radius: 50%;
		background: #d4af37;
	}

	.rule-text {
		flex: 1;
		color: rgba(255, 255, 255, 0.82);
		font-size: 24rpx;
		font-weight: 600;
		line-height: 1.65;
	}

	/* ─── 骨架屏 ── */
	@keyframes shimmer {
		0%   { background-position: -600rpx 0; }
		100% { background-position:  600rpx 0; }
	}

	.shimmer {
		background: linear-gradient(
			90deg,
			rgba(var(--th-ink-rgb), 0.04) 0%,
			rgba(var(--th-ink-rgb), 0.09) 50%,
			rgba(var(--th-ink-rgb), 0.04) 100%
		);
		background-size: 1200rpx 100%;
		animation: shimmer 1.4s infinite;
	}

	.skeleton-list { display: flex; flex-direction: column; gap: 16rpx; }

	.skeleton-card {
		height: 110rpx;
		border-radius: 18rpx;
	}

	/* ─── 空状态 ── */
	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 72rpx 40rpx;
		gap: 14rpx;
	}

	.empty-icon {
		font-size: 64rpx;
		margin-bottom: 8rpx;
	}

	.empty-text {
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 800;
	}

	.empty-sub {
		color: rgba(255, 255, 255, 0.72);
		font-size: 23rpx;
		font-weight: 600;
		text-align: center;
	}

	/* ─── 兑换记录卡片 ── */
	.record-card {
		padding: 24rpx 28rpx;
		border: 1px solid rgba(212, 175, 55, 0.45);
		border-radius: 0;
		background: #0a0a0a;
		margin-bottom: 14rpx;
	}

	.record-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 10rpx;
	}

	.record-code {
		color: #ffffff;
		font-size: 28rpx;
		font-weight: 900;
		letter-spacing: 0.06em;
		font-family: monospace, sans-serif;
	}

	.record-amount {
		color: #f6d98a;
		font-size: 28rpx;
		font-weight: 900;
	}

	.record-bottom {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.status-dot {
		flex-shrink: 0;
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
	}
	.dot-green { background: var(--th-accent); }
	.dot-gold  { background: var(--th-gold); }
	.dot-red   { background: #ff5252; }

	.record-status {
		font-size: 22rpx;
		font-weight: 700;
	}
	.status-green { color: var(--th-accent-14); }
	.status-gold  { color: var(--th-gold); }
	.status-red   { color: var(--th-red-4); }

	.record-sep {
		color: rgba(var(--th-tx-rgb), 0.6);
		font-size: 22rpx;
	}

	.record-time {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 600;
	}

	/* ─── 分页底部 ── */
	.records-footer {
		padding: 24rpx 0;
		display: flex;
		justify-content: center;
	}

	.footer-text {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 600;
	}

	/* ─── 底部安全距离 ── */
	.bottom-pad {
		height: calc(40rpx + env(safe-area-inset-bottom));
	}
</style>
