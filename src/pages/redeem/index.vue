<template>
	<view class="redeem-page">
		<view class="page-bg"></view>

		<!-- ── 固定顶部 header ──
		     类名用 rd-* 命名空间：theme.css 的 html .page-header 会给所有同名页头套
		     tanchuang.webp 金框，html .page-header .back-btn 还会把返回键刷成金环，
		     和设计稿的 36px 深灰圆键冲突。 -->
		<view class="rd-header">
			<button class="rd-back" @tap="goBack">
				<uni-icons type="left" size="18" color="#e5b84b"></uni-icons>
			</button>
			<view class="rd-header-copy">
				<text class="rd-title">{{ $t('redeem.title') }}</text>
				<text class="rd-sub">{{ $t('redeem.subtitle') }}</text>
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
						<view class="gift-badge"><text class="card-icon">🎁</text></view>
						<text class="card-title">{{ $t('redeem.cardTitle') }}</text>
					</view>
					<text class="card-desc">{{ $t('redeem.cardDesc') }}</text>

					<view class="input-wrap">
						<input
							class="code-input"
							v-model="code"
							:placeholder="$t('redeem.placeholder')"
							placeholder-style="color: #636366; font-size: 14.5px; font-weight: 400;"
							:maxlength="32"
							@confirm="submitCode"
							@keydown.enter="submitCode"
						/>
						<button class="paste-btn" @tap="pasteCode">{{ $t('redeem.paste') }}</button>
					</view>

					<button
						:class="['rd-submit', submitting && 'is-loading']"
						:disabled="submitting"
						@tap="submitCode"
					>
						<text class="rd-submit-text">{{ submitting ? $t('redeem.submitting') : $t('redeem.submitBtn') }}</text>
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
						<view class="ticket-circle"><text class="empty-icon">🎫</text></view>
						<text class="empty-text">{{ $t('redeem.empty') }}</text>
						<text class="empty-sub">{{ $t('redeem.emptySub') }}</text>
					</view>

					<!-- 记录列表 -->
					<template v-else>
						<view class="record-list">
							<view
								v-for="item in records"
								:key="item.recordKey"
								class="record-card"
							>
								<view class="record-left">
									<text class="record-code">{{ item.code }}</text>
									<view class="record-meta">
										<view :class="['status-dot', 'dot-' + item.statusColor]"></view>
										<text :class="['record-status', 'status-' + item.statusColor]">{{ item.statusText }}</text>
										<text class="record-sep">·</text>
										<text class="record-time">{{ item.createTime }}</text>
									</view>
								</view>
								<text class="record-amount">{{ item.rewardDesc }}</text>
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

			/* ── 粘贴兑换码（redeem.html 的 paste-btn） ── */
			pasteCode() {
				const apply = (text) => {
					const value = String(text || '').trim()
					if (!value) return false
					this.code = value.slice(0, 32)
					uni.showToast({ title: this.$t('redeem.pasteSuccess'), icon: 'none' })
					return true
				}
				const fallback = () => {
					uni.showToast({ title: this.$t('redeem.pasteTip'), icon: 'none' })
				}
				if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
					navigator.clipboard.readText().then(apply).catch(fallback)
					return
				}
				uni.getClipboardData({
					success: (res) => { if (!apply(res && res.data)) fallback() },
					fail: fallback
				})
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
				// 后端可能回数字状态码（1 / -1），不能直接当状态文字渲染，否则记录里会显示「1」。
				const statusLabel = (typeof status === 'string' && status.trim() && Number.isNaN(Number(status)))
					? status
					: (item.statusText || '')
				if (status === 1 || normalizedStatus === 'success' || normalizedStatus === 'done' || normalizedStatus.indexOf('成功') !== -1 || normalizedStatus.indexOf('已领取') !== -1) {
					statusText  = statusLabel || this.$t('redeem.statusDone')
					statusColor = 'green'
				} else if (status === -1 || normalizedStatus === 'failed' || normalizedStatus === 'fail' || normalizedStatus.indexOf('失败') !== -1 || normalizedStatus.indexOf('无效') !== -1) {
					statusText  = statusLabel || this.$t('redeem.statusFail')
					statusColor = 'red'
				} else {
					statusText  = statusLabel || this.$t('redeem.statusPending')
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
	/* 参考 redeem.html：纯 #111111 页面底，去掉旧的金色径向光晕 */
	html .redeem-page.redeem-page,
	html .redeem-page.redeem-page .page-bg,
	html[data-theme='light'] .redeem-page.redeem-page,
	html[data-theme='light'] .redeem-page.redeem-page .page-bg {
		background-color: #111111 !important;
		background-image: none !important;
		background-repeat: no-repeat !important;
		background-position: center center !important;
		background-size: 100% 100% !important;
	}
</style>

<style scoped>
	/* =====================================================================
	 * 参考 redeem.html：深灰平卡 / 6% 细白边 / 圆角 / 柔金 #e5b84b
	 * 尺寸直接沿用设计稿 px，不用 rpx，避免在 390 屏上整体放大走形。
	 * header 用 rd-* 命名空间，绕开 theme.css 里 html .page-header 的
	 * tanchuang.webp 金框和 .back-btn 金环（那两条带 !important，scoped 压不过）。
	 * ===================================================================== */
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
		background-color: #111111;
		color: #ffffff;
		overflow: hidden;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		background-color: #111111;
		pointer-events: none;
	}

	/* ─── 固定顶部 header（设计稿：36px 圆键 + 18px 白标题 + 12px 灰副标题） ── */
	.rd-header {
		position: absolute;
		left: 0; right: 0; top: 0;
		z-index: 12;
		display: flex;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		padding: calc(env(safe-area-inset-top) + 16px) 14px 14px;
		background-color: #111111;
		border-bottom: 1px solid rgba(255, 255, 255, 0.06);
	}

	.rd-back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 50%;
		background-color: #1c1c1e;
		color: #e5b84b;
	}

	.rd-header-copy {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.rd-title {
		display: block;
		color: #ffffff;
		font-size: 18px;
		font-weight: 700;
		line-height: 1.25;
	}

	.rd-sub {
		display: block;
		color: #8e8e93;
		font-size: 12px;
		font-weight: 400;
		line-height: 1.3;
		margin-top: 2px;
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
		max-width: 430px;
		margin: 0 auto;
		padding: calc(env(safe-area-inset-top) + 78px) 14px 32px;
	}

	/* ─── 兑换卡片 ── */
	.redeem-card {
		box-sizing: border-box;
		padding: 18px 16px;
		margin-bottom: 18px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 16px;
		background-color: #1c1c1e;
	}

	.card-head {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 8px;
	}

	.gift-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background-color: rgba(229, 184, 75, 0.14);
		color: #e5b84b;
	}

	.card-icon {
		font-size: 17px;
		line-height: 1;
	}

	.card-title {
		color: #ffffff;
		font-size: 16px;
		font-weight: 700;
		line-height: 1.3;
	}

	.card-desc {
		display: block;
		color: #8e8e93;
		font-size: 12.5px;
		font-weight: 400;
		line-height: 1.45;
		margin-bottom: 14px;
	}

	/* ─── 输入框 + 粘贴按钮 ── */
	.input-wrap {
		position: relative;
		margin-bottom: 14px;
	}

	.code-input {
		box-sizing: border-box;
		width: 100%;
		height: 46px;
		padding: 0 64px 0 14px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 12px;
		background-color: #131315;
		color: #ffffff;
		font-size: 14.5px;
		font-weight: 600;
		outline: none;
		-webkit-appearance: none;
		appearance: none;
	}

	.code-input::placeholder {
		color: #636366;
		font-size: 14.5px;
		font-weight: 400;
		opacity: 1;
	}

	.code-input:focus {
		border-color: rgba(229, 184, 75, 0.55);
	}

	.paste-btn {
		position: absolute;
		right: 10px;
		top: 50%;
		transform: translateY(-50%);
		padding: 5px 10px;
		border: 0;
		border-radius: 8px;
		background-color: rgba(229, 184, 75, 0.12);
		color: #e5b84b;
		font-size: 12px;
		font-weight: 600;
		line-height: 1.3;
	}

	.paste-btn:active {
		background-color: rgba(229, 184, 75, 0.22);
	}

	/* ─── 提交按钮（全圆角渐变金 + 柔光阴影） ── */
	.rd-submit {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 100%;
		height: 44px;
		border: 0;
		border-radius: 22px;
		background: linear-gradient(135deg, #f3ce6c 0%, #d49e2a 100%);
		box-shadow: 0 4px 14px rgba(229, 184, 75, 0.24);
		transition: opacity 180ms, transform 180ms;
	}

	.rd-submit.is-loading,
	.rd-submit[disabled] {
		opacity: 0.6;
	}

	.rd-submit:active:not([disabled]) {
		opacity: 0.9;
		transform: scale(0.99);
	}

	.rd-submit-text {
		color: #16130c;
		font-size: 15px;
		font-weight: 700;
		line-height: 1;
	}

	/* ─── 区块标题 / 兑换说明 ── */
	.section-block {
		margin-bottom: 18px;
	}

	.section-title {
		display: block;
		padding-left: 2px;
		margin-bottom: 10px;
		color: #ffffff;
		font-size: 13.5px;
		font-weight: 700;
		line-height: 1.3;
	}

	.rules-card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 14px 16px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background-color: #1c1c1e;
	}

	.rule-row {
		display: flex;
		align-items: flex-start;
		gap: 9px;
	}

	.rule-dot {
		flex-shrink: 0;
		width: 5px;
		height: 5px;
		margin-top: 6px;
		border-radius: 50%;
		background-color: #e5b84b;
	}

	.rule-text {
		flex: 1;
		min-width: 0;
		color: #8e8e93;
		font-size: 12.5px;
		font-weight: 400;
		line-height: 1.45;
	}

	/* ─── 骨架屏 ── */
	@keyframes shimmer {
		0%   { background-position: -300px 0; }
		100% { background-position:  300px 0; }
	}

	.shimmer {
		background-image: linear-gradient(
			90deg,
			rgba(255, 255, 255, 0.03) 0%,
			rgba(255, 255, 255, 0.07) 50%,
			rgba(255, 255, 255, 0.03) 100%
		);
		background-size: 600px 100%;
		animation: shimmer 1.4s infinite;
	}

	.skeleton-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.skeleton-card {
		height: 64px;
		border-radius: 14px;
		background-color: #1c1c1e;
	}

	/* ─── 空状态 ── */
	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		padding: 36px 20px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background-color: #1c1c1e;
		text-align: center;
	}

	.ticket-circle {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 52px;
		height: 52px;
		margin-bottom: 12px;
		border-radius: 50%;
		background-color: rgba(229, 184, 75, 0.14);
		color: #e5b84b;
	}

	.empty-icon {
		font-size: 26px;
		line-height: 1;
	}

	.empty-text {
		color: #ffffff;
		font-size: 14px;
		font-weight: 700;
		margin-bottom: 4px;
	}

	.empty-sub {
		color: #8e8e93;
		font-size: 12px;
		font-weight: 400;
		line-height: 1.45;
	}

	/* ─── 兑换记录：设计稿的左列两行 + 右侧金色奖励 ── */
	.record-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.record-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		box-sizing: border-box;
		padding: 14px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 14px;
		background-color: #1c1c1e;
	}

	.record-left {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.record-code {
		color: #ffffff;
		font-size: 14px;
		font-weight: 700;
		line-height: 1.3;
		letter-spacing: 0.02em;
		font-family: monospace, sans-serif;
	}

	.record-meta {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	.status-dot {
		flex-shrink: 0;
		width: 6px;
		height: 6px;
		border-radius: 50%;
	}
	.dot-green { background-color: #4CAF7D; }
	.dot-gold  { background-color: #e5b84b; }
	.dot-red   { background-color: #E06C6C; }

	.record-status {
		font-size: 11.5px;
		font-weight: 600;
		line-height: 1.3;
	}
	.status-green { color: #6FBF94; }
	.status-gold  { color: #e5b84b; }
	.status-red   { color: #E08A8A; }

	.record-sep {
		color: #636366;
		font-size: 11.5px;
	}

	.record-time {
		color: #8e8e93;
		font-size: 11.5px;
		font-weight: 400;
		line-height: 1.3;
	}

	.record-amount {
		flex-shrink: 0;
		color: #e5b84b;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
	}

	/* ─── 分页底部 / 安全距离 ── */
	.records-footer {
		display: flex;
		justify-content: center;
		padding: 18px 0;
	}

	.footer-text {
		color: #8e8e93;
		font-size: 12px;
		font-weight: 400;
	}

	.bottom-pad {
		height: calc(16px + env(safe-area-inset-bottom));
	}
</style>
