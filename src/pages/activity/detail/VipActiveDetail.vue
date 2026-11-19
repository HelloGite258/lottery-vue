<template>
	<view class="vip-activity-page">
		<view class="page-bg"></view>

		<view class="page-header">
			<button class="back-btn" @tap="goBack">
				<uni-icons type="left" size="18" color="rgba(var(--th-ink-rgb), 0.92)"></uni-icons>
			</button>
			<view class="header-copy">
				<text class="header-title">{{ displayTitle }}</text>
				<text class="header-subtitle">{{ $t('vipActivity.subtitle') }}</text>
			</view>
			<!-- 头部活动切换暂时下线：v-if 保留组件便于恢复，不渲染也不会触发请求 -->
			<activity-switcher v-if="false" class="header-switcher" :current-id="VIP_ACTIVITY_ID"  />
		</view>

		<scroll-view scroll-y class="content-scroll">
			<view class="page-content">
				<view class="hero-card">
					<view class="hero-glow"></view>
					<view class="hero-kicker">
						<svg-icon name="crown" :size="31" class="hero-kicker-crown" />
						<text>{{ $t('vipActivity.kicker') }}</text>
					</view>
					<text class="hero-title">{{ $t('vipActivity.heroTitle') }}</text>
					<text class="hero-desc">{{ $t('vipActivity.heroDesc') }}</text>

					<view class="hero-actions">
						<view class="primary-btn" @tap="goVipCenter">
							<text>{{ $t('vipActivity.viewMyVip') }}</text>
							<uni-icons type="right" size="15" color="#221500"></uni-icons>
						</view>
					</view>

					<image class="hero-art" src="/static/active/vipGift.webp" mode="aspectFit"></image>
				</view>

				<view class="quick-grid">
					<view class="quick-card" v-for="item in highlights" :key="item.key">
						<view class="quick-icon">
							<svg-icon v-if="item.key === 'upgrade'" name="gift" :size="34" class="quick-icon-svg" />
							<svg-icon v-if="item.key === 'daily'" name="calendar" :size="34" class="quick-icon-svg" />
							<svg-icon v-if="item.key === 'withdraw'" name="trend-up" :size="34" class="quick-icon-svg" />
							<svg-icon v-if="item.key === 'fair'" name="shield-check" :size="34" class="quick-icon-svg" />
						</view>
						<view class="quick-copy">
							<text class="quick-title">{{ item.title }}</text>
							<text class="quick-desc">{{ item.desc }}</text>
						</view>
					</view>
				</view>

				<view class="section-card">
					<view class="section-head">
						<view>
							<text class="section-title">{{ $t('vipActivity.tableTitle') }}</text>
							<text class="section-desc">{{ $t('vipActivity.tableDesc') }}</text>
						</view>
					</view>

					<view v-if="loading" class="table-loading">
						<view v-for="i in 6" :key="i" class="loading-line"></view>
					</view>

					<view v-else-if="vipRows.length === 0" class="empty-wrap">
						<uni-icons type="star" size="34" color="rgba(var(--th-gold-rgb), 0.38)"></uni-icons>
						<text>{{ $t('vipActivity.empty') }}</text>
						<view class="retry-btn" @tap="loadVipList">
							<text>{{ $t('promotions.retry') }}</text>
						</view>
					</view>

					<view v-else class="vip-table-wrap">
						<view class="vip-fixed-col">
							<view class="fixed-cell fixed-head">{{ levelColumn.label }}</view>
							<view
								v-for="row in vipRows"
								:key="'fixed-' + (row.id || row.vip_lever)"
								:class="['fixed-cell fixed-body', rowToneClass(row)]"
							>{{ levelColumn.format(row) }}</view>
						</view>
						<scroll-view scroll-x class="vip-table-scroll">
							<view class="vip-table" :style="{ width: scrollTableWidth + 'rpx' }">
								<view class="table-row table-head" :style="{ gridTemplateColumns: scrollTableGridColumns }">
									<text
										v-for="col in scrollTableColumns"
										:key="col.key"
										class="cell"
									>{{ col.label }}</text>
								</view>
								<view
								v-for="row in vipRows"
								:key="row.id || row.vip_lever"
								:class="['table-row', rowToneClass(row)]"
								:style="{ gridTemplateColumns: scrollTableGridColumns }"
							>
									<text
										v-for="col in scrollTableColumns"
										:key="col.key"
										:class="['cell', isRewardColumn(col.key) && 'gold-text']"
									>{{ col.format(row) }}</text>
								</view>
							</view>
						</scroll-view>
					</view>
				</view>

				<view class="section-card claim-card">
					<view class="section-head compact section-head-accent">
						<view class="section-accent"></view>
						<text class="section-title">{{ $t('vipActivity.claimGuideTitle') }}</text>
					</view>
					<view class="claim-list">
						<view v-for="(item, index) in claimGuideList" :key="index" class="claim-item">
							<view class="claim-step">{{ index + 1 }}</view>
							<view class="claim-copy">
								<text class="claim-title">{{ item.title }}</text>
								<text class="claim-desc">{{ item.desc }}</text>
							</view>
						</view>
					</view>
				</view>

				<view class="section-card rules-card">
					<view class="section-head compact">
						<view class="section-icon">
							<uni-icons type="info" size="15" color="var(--th-gold)"></uni-icons>
						</view>
						<text class="section-title">{{ $t('vipActivity.rulesTitle') }}</text>
					</view>
					<view class="rules-list">
						<view v-for="(rule, index) in rulesList" :key="index" class="rule-item">
							<view class="rule-bullet"></view>
							<text class="rule-text">{{ rule }}</text>
						</view>
					</view>
				</view>

				<view class="bottom-pad"></view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import ActivitySwitcher from '@/components/activity-switcher/activity-switcher.vue'
	import { getVipList } from '@/api/promotions.js'
	import { navigateToWithProgress, reLaunchWithProgress, startDualPageSlide } from '@/utils/route-progress.js'

	const VIP_ACTIVITY_ID = 6

	export default {
		name: 'VipActiveDetail',
		components: { ActivitySwitcher },
		data() {
			return {
				loading: true,
				vipRows: [],
				activityTitle: '',
				VIP_ACTIVITY_ID
			}
		},
		computed: {
			displayTitle() {
				return this.activityTitle || this.$t('vipActivity.title')
			},
			highlights() {
				return [
					{
						key: 'upgrade',
						icon: 'gift',
						title: this.$t('vipActivity.highlights.upgrade.title'),
						desc: this.$t('vipActivity.highlights.upgrade.desc')
					},
					{
						key: 'daily',
						icon: 'calendar',
						title: this.$t('vipActivity.highlights.daily.title'),
						desc: this.$t('vipActivity.highlights.daily.desc')
					},
					{
						key: 'withdraw',
						icon: 'home',
						title: this.$t('vipActivity.highlights.withdraw.title'),
						desc: this.$t('vipActivity.highlights.withdraw.desc')
					},
					{
						key: 'fair',
						icon: 'locked',
						title: this.$t('vipActivity.highlights.fair.title'),
						desc: this.$t('vipActivity.highlights.fair.desc')
					}
				]
			},
			rulesList() {
				const rules = this.$t('vipActivity.rules.items')
				return Array.isArray(rules) ? rules : []
			},
			claimGuideList() {
				const list = this.$t('vipActivity.claimGuide.items')
				return Array.isArray(list) ? list : []
			},
			levelColumn() {
				return {
					key: 'level',
					label: this.$t('vipActivity.columns.level'),
					format: (row) => `VIP ${row.vip_lever}`
				}
			},
			scrollTableColumns() {
				const columns = [
				]
				if (this.hasColumnValue('need_deposit')) {
					columns.push({
						key: 'need_deposit',
						label: this.$t('vipActivity.columns.deposit'),
						format: (row) => this.money(row.need_deposit)
					})
				}
				if (this.hasColumnValue('need_game')) {
					columns.push({
						key: 'need_game',
						label: this.$t('vipActivity.columns.turnover'),
						format: (row) => this.money(row.need_game)
					})
				}
				columns.push(
					{
						key: 'up_bouns',
						label: this.$t('vipActivity.columns.upgrade'),
						format: (row) => this.money(row.up_bouns)
					},
					{
						key: 'day_send',
						label: this.$t('vipActivity.columns.day'),
						format: (row) => this.money(row.day_send)
					},
					{
						key: 'week_send',
						label: this.$t('vipActivity.columns.week'),
						format: (row) => this.money(row.week_send)
					},
					{
						key: 'month_send',
						label: this.$t('vipActivity.columns.month'),
						format: (row) => this.money(row.month_send)
					}
				)
				return columns
			},
			scrollTableWidth() {
				// 与 scrollTableGridColumns 保持同一常量：可视区 522rpx（750−56 页边−44 卡内边−128 固定列）
				// 恰好 = 3 × 174rpx，初始视图正好停在列边界，不会露出半列文字
				return this.scrollTableColumns.reduce((sum) => sum + 174, 0)
			},
			scrollTableGridColumns() {
				return this.scrollTableColumns.map(() => '174rpx').join(' ')
			}
		},
		created() {
			this.enterVipActivity((this.$route && this.$route.query) || {})
		},
		onLoad(options = {}) {
			this.enterVipActivity(options)
		},
		methods: {
			enterVipActivity(options = {}) {
				if (this._vipActivityEntered) return
				this._vipActivityEntered = true
				this.activityTitle = decodeURIComponent(options.title || '') || this.$t('vipActivity.title')
				this.loadVipList()
			},
			loadVipList() {
				this.loading = true
				getVipList()
					.then((data) => {
						const rows = Array.isArray(data) ? data : []
						this.vipRows = rows.sort((a, b) => Number(a.vip_lever || 0) - Number(b.vip_lever || 0))
					})
					.catch(() => {
						this.vipRows = []
						uni.showToast({ title: this.$t('vipActivity.loadFail'), icon: 'none' })
					})
					.finally(() => {
						this.loading = false
					})
			},
			goBack() {
				startDualPageSlide('back')
				reLaunchWithProgress({ url: '/home' })
			},
			goVipCenter() {
				// 「查看我的 VIP」进独立等级页，不再回活动页 VIP 分页
				navigateToWithProgress({ url: '/vip-levels' })
			},
			numberValue(value) {
				const num = Number(value)
				return Number.isFinite(num) ? num : 0
			},
			hasColumnValue(key) {
				return this.vipRows.some((row) => this.numberValue(row && row[key]) > 0)
			},
			isRewardColumn(key) {
				return ['up_bouns', 'day_send', 'week_send', 'month_send'].includes(key)
			},
			rowToneClass(row) {
				const index = this.vipRows.findIndex((item) => item === row)
				return index % 2 === 0 ? 'is-even-row' : 'is-odd-row'
			},
			money(value) {
				const num = this.numberValue(value)
				return '$' + num.toLocaleString('en-US', {
					minimumFractionDigits: num % 1 === 0 ? 0 : 2,
					maximumFractionDigits: 2
				})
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
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: normal;
	}
	button::after {
		display: none;
	}

	.vip-activity-page {
		position: relative;
		min-height: var(--real-vh, 100%);
		background: #09090B;
		color: var(--th-tx-strong);
		overflow: hidden;
		/* 局部令牌：与首页一致（近黑底 + 灰白字） */
		--th-bg: #0A0A0B;
		--th-bg-top: #131316;
		--th-bg-rgb: 10, 10, 11;
		--th-panel-rgb: 21, 21, 24;
		--th-tx-rgb: 232, 232, 235;
		--th-tx: #E8E8EB;
		--th-tx-strong: #F2F2F4;
		--th-gold-rgb: 212, 180, 117;
		--th-gold: #D4B475;
		--th-accent-rgb: 212, 180, 117;
		--th-accent: #D4B475;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		/* 与 campaign-detail.css 同步压暗一档：原暖光在真机上像「开了顶灯」 */
		background:
			radial-gradient(120% 52% at 50% -6%, rgba(226, 190, 122, 0.085) 0%, rgba(212, 180, 117, 0.028) 38%, transparent 66%),
			radial-gradient(70% 34% at 96% 18%, rgba(196, 128, 74, 0.055) 0%, transparent 72%),
			radial-gradient(90% 40% at 4% 62%, rgba(160, 118, 62, 0.038) 0%, transparent 74%),
			radial-gradient(110% 34% at 50% 104%, rgba(190, 140, 78, 0.045) 0%, transparent 70%),
			linear-gradient(180deg, #121014 0%, #0B0A0C 34%, #09090A 100%);
		pointer-events: none;
	}

	.page-header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-sizing: border-box;
		height: calc(118rpx + env(safe-area-inset-top));
		padding: calc(22rpx + env(safe-area-inset-top)) 28rpx 18rpx;
		background: linear-gradient(180deg, rgba(10, 10, 11, 0.94), rgba(10, 10, 11, 0.55));
		backdrop-filter: blur(14px);
	}

	.back-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 72rpx;
		height: 72rpx;
		margin: 0;
		padding: 0;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.12);
		border-radius: 50%;
		background: rgba(var(--th-ink-rgb), 0.08);
	}

	.back-btn::after {
		display: none;
	}

	.header-copy {
		display: flex;
		flex-direction: column;
		flex: 1;
		gap: 4rpx;
		min-width: 0;
	}

	.header-title {
		display: block;
		overflow: hidden;
		color: #E8E8EB;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1.15;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.header-subtitle {
		display: block;
		overflow: hidden;
		color: rgba(232, 232, 235, 0.55);
		font-size: 22rpx;
		font-weight: 400;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.header-switcher {
		flex-shrink: 0;
	}

	.content-scroll {
		position: relative;
		z-index: 1;
		height: var(--real-vh, 100%);
		min-height: 0;
	}

	.page-content {
		box-sizing: border-box;
		width: 100%;
		max-width: 860rpx;
		margin: 0 auto;
		padding: calc(132rpx + env(safe-area-inset-top)) 28rpx 0;
	}

	/* 英雄卡：暖棕金面（与首充详情同一套语言），下面功能区保持中性灰形成主次 */
	.hero-card {
		position: relative;
		overflow: hidden;
		padding: 34rpx;
		border: 1rpx solid rgba(226, 190, 122, 0.22);
		border-radius: 18px;
		background:
			radial-gradient(96% 84% at 92% 4%, rgba(233, 186, 96, 0.09) 0%, transparent 62%),
			linear-gradient(158deg, #1E1912 0%, #171415 44%, #111013 100%);
		box-shadow:
			inset 0 1rpx 0 rgba(255, 232, 186, 0.1),
			0 18rpx 44rpx -24rpx rgba(0, 0, 0, 0.9);
	}

	.hero-card::before {
		content: '';
		position: absolute;
		top: 0;
		left: 12%;
		right: 12%;
		height: 2rpx;
		background: linear-gradient(90deg, transparent, rgba(255, 224, 168, 0.4), transparent);
	}

	.hero-glow {
		display: none;
	}

	/* 右侧插图：绝对定位不占位，下移到卡片右下区，让主标题可占满整宽（少一行、卡片更矮） */
	.hero-art {
		position: absolute;
		z-index: 1;
		right: -10rpx;
		bottom: 10rpx;
		width: 290rpx;
		height: 290rpx;
		pointer-events: none;
	}

	.hero-kicker {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-bottom: 20rpx;
		color: var(--th-gold);
		font-size: 23rpx;
		font-weight: 900;
	}

	/* 与活动列表页 VIP 标签的皇冠同款（宽高比 1138:1024，按此换算避免变形） */
	.hero-kicker-crown {
		display: block;
		flex-shrink: 0;
		width: 34rpx;
		height: 31rpx;
	}

	.hero-title {
		position: relative;
		z-index: 2;
		display: block;
		color: var(--th-tx-strong);
		font-size: 42rpx;
		font-weight: 900;
		line-height: 1.24;
	}

	.hero-desc {
		position: relative;
		z-index: 2;
		display: block;
		max-width: 62%;
		margin-top: 14rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 23rpx;
		font-weight: 700;
		line-height: 1.5;
	}

	.hero-actions {
		position: relative;
		z-index: 2;
		display: flex;
		max-width: 62%;
		margin-top: 28rpx;
	}

	.primary-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 76rpx;
		border-radius: 12rpx;
		font-size: 26rpx;
		font-weight: 700;
		gap: 8rpx;
		color: #1F1706;
		background: linear-gradient(180deg, #E3C896 0%, #D4B475 100%);
	}

	.quick-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16rpx;
		margin-top: 20rpx;
	}

	.quick-card {
		display: flex;
		align-items: center;
		gap: 16rpx;
		min-height: 116rpx;
		padding: 20rpx 18rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 20rpx;
		background: linear-gradient(180deg, #151519 0%, #101013 100%);
		box-sizing: border-box;
	}

	/* 四个图标统一浅绿圆角方底 + 深绿描线（对照设计稿） */
	.quick-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 66rpx;
		height: 66rpx;
		border-radius: 18rpx;
		background: rgba(var(--th-accent-rgb), 0.12);
		color: rgba(232, 232, 235, 0.65);
	}

	.quick-icon-svg {
		display: block;
		width: 34rpx;
		height: 34rpx;
	}

	.quick-copy {
		display: flex;
		flex-direction: column;
		gap: 5rpx;
		min-width: 0;
	}

	.quick-title {
		color: var(--th-tx-strong);
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.quick-desc {
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.35;
	}

	.section-card {
		margin-top: 20rpx;
		padding: 22rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 24rpx;
		background: linear-gradient(180deg, #151519 0%, #101013 100%);
		box-sizing: border-box;
	}

	.section-head {
		display: flex;
		gap: 8rpx;
		margin-bottom: 18rpx;
	}

	.section-head.compact {
		margin-bottom: 12rpx;
	}

	.section-head-accent {
		align-items: center;
		justify-content: flex-start;
		gap: 10rpx;
	}

	.section-accent {
		width: 6rpx;
		height: 28rpx;
		border-radius: 999rpx;
		background: var(--th-gold);
		
	}

	.section-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		border-radius: 50%;
		background: rgba(var(--th-gold-rgb), 0.12);
	}

	.section-title {
		display: block;
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.section-desc {
		display: block;
		margin-top: 6rpx;
		color: rgba(var(--th-tx-rgb), 0.85);
		font-size: 22rpx;
		font-weight: 700;
	}

	.table-loading {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.loading-line {
		height: 58rpx;
		border-radius: 14rpx;
		background: linear-gradient(90deg, rgba(var(--th-ink-rgb), 0.04), rgba(var(--th-ink-rgb), 0.1), rgba(var(--th-ink-rgb), 0.04));
		background-size: 800rpx 100%;
		animation: shimmer 1.3s infinite linear;
	}

	@keyframes shimmer {
		0% { background-position: -400rpx 0; }
		100% { background-position: 400rpx 0; }
	}

	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14rpx;
		padding: 54rpx 20rpx;
		color: rgba(var(--th-tx-rgb), 0.8);
		font-size: 24rpx;
		font-weight: 800;
	}

	.retry-btn {
		margin-top: 4rpx;
		padding: 13rpx 30rpx;
		border-radius: 999rpx;
		color: var(--th-accent);
		background: rgba(var(--th-accent-rgb), 0.1);
	}

	.vip-table-wrap {
		--vip-head-height: 72rpx;
		--vip-row-height: 58rpx;
		display: flex;
		width: 100%;
		overflow: hidden;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.08);
		border-radius: 18rpx;
		background: rgba(var(--th-ink-rgb), 0.04);
	}

	.vip-fixed-col {
		position: relative;
		z-index: 2;
		flex-shrink: 0;
		width: 128rpx;
		/* 让固定列右移 1rpx 压住与滚动列的接缝：
		   flex 布局在非整数缩放（125%/150%）下，两个兄弟元素的边界会落到
		   半个物理像素上，中间漏出 1 条深色缝，看起来像表头被掰开。
		   固定列 z-index 更高，负 margin 之后由它盖住这条缝。 */
		margin-right: -1rpx;
		background: linear-gradient(180deg, #151519 0%, #101013 100%);
		/* 这里原本有一条 box-shadow: 8rpx 0 18rpx rgba(var(--th-shadow-rgb), 0.1)，
		   --th-shadow-rgb 是 0,0,0，等于黑色 10% 阴影。在深色的数据行上看不出来，
		   但压在金色表头上会叠出一条暗赭色竖带，位置正好在 Nivel 与第一列之间，
		   看起来像多出一根装饰条。
		   固定列背景本就不透明 + z-index:2，滚动时已足够分层，
		   分隔交给 .fixed-cell 的 border-right，不再用阴影。 */
	}

	.fixed-cell {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: 128rpx;
		padding: 0 14rpx;
		border-right: 1rpx solid rgba(var(--th-accent-rgb), 0.12);
		border-bottom: 1rpx solid rgba(var(--th-accent-rgb), 0.1);
		color: var(--th-gold);
		font-size: 21rpx;
		font-weight: 900;
		line-height: 1.2;
	}

	.fixed-head {
		height: var(--vip-head-height);
		min-height: 0;
		color: var(--th-white);
		background: var(--th-accent);
		/* 原来是白色 1rpx（rgba(255,255,255,0.18)）：在金色底上偏亮，
		   和滚动列表头的白线连在一起，看起来像把表头切成了几块独立卡片。
		   改成本色系深棕极淡线，只留一点列边界，不抢视觉。 */
		border-right-color: rgba(31, 23, 6, 0.1);
	}

	.fixed-body {
		height: var(--vip-row-height);
		min-height: 0;
	}

	.fixed-body.is-even-row {
		background: linear-gradient(180deg, #151519 0%, #101013 100%);
	}

	.fixed-body.is-odd-row {
		background: rgba(var(--th-accent-rgb), 0.05);
	}

	.vip-fixed-col .fixed-cell:last-child {
		border-bottom: 0;
	}

	.vip-table-scroll {
		flex: 1;
		min-width: 0;
		white-space: nowrap;
		box-sizing: border-box;
		/* 不能再加 padding-right：它会吃掉 10rpx，可视宽度变成 512rpx，
		   除不尽 174rpx，右侧又会切出半列 */
	}

	.vip-table {
		overflow: hidden;
	}

	.table-row {
		display: grid;
		box-sizing: border-box;
		height: var(--vip-row-height);
		min-height: 0;
		border-bottom: 1rpx solid rgba(var(--th-steel-rgb), 0.09);
	}

	/* 表体隔行：白 / 极浅绿（对照设计稿） */
	.table-row.is-even-row {
		background: linear-gradient(180deg, #151519 0%, #101013 100%);
	}

	.table-row.is-odd-row {
		background: rgba(var(--th-accent-rgb), 0.05);
	}

	.table-row:last-child {
		border-bottom: 0;
	}

	/* 表头：深绿实底 + 浅金文字（对照设计稿） */
	.table-head {
		height: var(--vip-head-height);
		min-height: 0;
		background: var(--th-accent);
	}

	.cell {
		display: flex;
		align-items: center;
		height: 100%;
		min-width: 0;
		padding: 0 14rpx;
		color: rgba(var(--th-tx-rgb), 0.88);
		font-size: 21rpx;
		font-weight: 800;
		box-sizing: border-box;
		border-right: 1rpx solid rgba(var(--th-accent-rgb), 0.1);
		/* 行高写死 58rpx：单元格一旦换行，第二行会被行高裁掉，看起来就是「错位/变形」 */
		white-space: nowrap;
		overflow: hidden;
		line-height: 1.2;
	}

	.table-head .cell {
		color: var(--th-white);
		/* 列宽收到 174rpx 后，"Dep. requerido" 正好卡在换行临界点：
		   字号降 1rpx，保证表头仍是单行（.cell 已统一 nowrap） */
		font-size: 19rpx;
		font-weight: 900;
		align-items: center;
		/* 同 .fixed-head：白线在金色底上像裂缝，换成深棕极淡线 */
		border-right-color: rgba(31, 23, 6, 0.1);
	}

	.cell:last-child {
		border-right: 0;
	}

	.cell-level {
		color: var(--th-tx-strong);
		font-weight: 900;
		background: rgba(var(--th-gold-rgb), 0.06);
	}

	.level-cell {
		color: var(--th-gold);
	}

	/* 奖励列：深绿强调（对照设计稿） */
	.gold-text {
		color: rgba(232, 232, 235, 0.65);
		font-weight: 900;
	}

	.claim-card {
		background: linear-gradient(180deg, #151519 0%, #101013 100%);
	}

	.claim-list {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.claim-item {
		display: flex;
		align-items: center;
		gap: 14rpx;
		padding: 16rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.06);
		border-radius: 16rpx;
		background: rgba(var(--th-accent-rgb), 0.05);
	}

	/* 步骤序号：浅绿方底 + 深绿数字（对照设计稿） */
	.claim-step {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 44rpx;
		height: 44rpx;
		border-radius: 14rpx;
		color: rgba(232, 232, 235, 0.65);
		background: rgba(var(--th-accent-rgb), 0.14);
		font-size: 22rpx;
		font-weight: 900;
	}

	.claim-copy {
		display: flex;
		flex-direction: column;
		gap: 5rpx;
		min-width: 0;
	}

	.claim-title {
		color: var(--th-tx-strong);
		font-size: 24rpx;
		font-weight: 900;
		line-height: 1.25;
	}

	.claim-desc {
		color: rgba(var(--th-tx-rgb), 0.8);
		font-size: 21rpx;
		font-weight: 700;
		line-height: 1.42;
	}

	.rules-list {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	/* 规则条：白底纯列表（对照设计稿，不再用灰色底条） */
	.rule-item {
		display: flex;
		gap: 14rpx;
		padding: 8rpx 4rpx;
	}

	.rule-bullet {
		flex-shrink: 0;
		width: 8rpx;
		height: 8rpx;
		margin-top: 12rpx;
		border-radius: 50%;
		background: rgba(232, 232, 235, 0.32);
	}

	.rule-text {
		flex: 1;
		color: rgba(232, 232, 235, 0.72);
		font-size: 23rpx;
		font-weight: 400;
		line-height: 1.6;
	}

	.bottom-pad {
		/* 内容延伸到 tabbar 后面：留白顶过 tabbar 高度，末行能完整滚出导航栏 */
		height: calc(143rpx + env(safe-area-inset-bottom) + 88rpx);
	}
</style>
