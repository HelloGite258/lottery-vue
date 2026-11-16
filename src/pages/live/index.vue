<template>
	<view class="live-page">
		<view class="page-bg"></view>

		<!-- 顶部导航栏：直播是底部 Tab 页，不需要返回按钮 -->
		<view class="sec-header">
			<view class="sec-copy">
				<text class="sec-title">{{ $t('livePage.title') }}</text>
				<text class="sec-sub">{{ $t('livePage.subtitle') }}</text>
			</view>
			<view class="live-badge">
				<text class="live-badge-dot"></text>
				<text class="live-badge-text">{{ $t('livePage.badge') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="live-scroll">
			<view class="live-shell">
				<view class="live-ambient"></view>

				<!-- 16:9 自适应播放区，结构对齐 zhibo.html -->
				<view class="player-card">
					<view class="player-head">
						<view class="player-head-label">
							<text class="player-head-dot"></text>
							<text>{{ $t('resultsPage.liveOfficial') }}</text>
						</view>
						<text class="player-head-title">{{ $t('resultsPage.liveTitle') }}</text>
					</view>

					<view class="video-container">
						<!-- 封面遮罩：点击才开始加载 iframe，避免一进页面就暴露 YouTube 的机器人验证页 -->
						<view v-if="!videoStarted" class="video-cover" @tap="startVideo">
							<image
								v-if="posterUrl"
								class="video-cover-img"
								:src="posterUrl"
								mode="aspectFill"
							></image>
							<view class="video-cover-mask"></view>
							<view class="cover-play"></view>
							<text class="cover-text">{{ $t('livePage.tapToPlay') }}</text>
						</view>
						<iframe
							v-if="videoStarted && embedUrl"
							:key="embedUrl"
							class="live-iframe"
							:src="embedUrl"
							frameborder="0"
							allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
							allowfullscreen="true"
							@load="onFrameLoad"
						></iframe>
						<view v-if="videoStarted && !frameLoaded" class="video-placeholder">
							<view class="placeholder-ring"></view>
							<view class="placeholder-play"></view>
							<text class="placeholder-text">{{ $t('livePage.loading') }}</text>
						</view>
					</view>

				<view class="fallback-tip">
						<text class="fallback-text">{{ $t('livePage.fallbackText') }}</text>
						<text class="fallback-link" @tap="openYouTube">{{ $t('livePage.fallbackLink') }}</text>
					</view>
				</view>

				<!-- 每日开奖时间：墨西哥城时区 -->
				<view class="schedule-card">
					<view class="schedule-head">
						<uni-icons type="clock" size="18" color="#D4AF37"></uni-icons>
						<text class="schedule-title">{{ $t('livePage.scheduleTitle') }}</text>
						<text class="schedule-zone">{{ $t('livePage.scheduleTimezone') }}</text>
					</view>
					<view class="schedule-times">
						<text
							v-for="(time, index) in drawTimes"
							:key="`draw-time-${index}`"
							class="schedule-time"
						>{{ time }}</text>
					</view>
					<text class="schedule-tip">{{ $t('livePage.tip') }}</text>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { getLiveStream } from '@/api/draw-schedule.js'

	const CHANNEL_ID = 'UC6-6XViUQcrxykChuQ5gbUw'
	const DEFAULT_VIDEO_ID = 'wBT-5OXw-LY'
	const YT_PARAMS = 'rel=0&modestbranding=1&playsinline=1'
	const DEFAULT_EMBED_URL = `https://www.youtube-nocookie.com/embed/${DEFAULT_VIDEO_ID}?${YT_PARAMS}`
	const DEFAULT_WATCH_URL = `https://www.youtube.com/watch?v=${DEFAULT_VIDEO_ID}`
	const CHANNEL_RSS_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`

	function extractYouTubeId(input) {
		const text = String(input || '').trim()
		if (!text) return ''
		if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text
		let id = ''
		try {
			const url = new URL(text)
			const host = url.hostname.replace(/^www\./i, '').toLowerCase()
			if (host === 'youtu.be') {
				id = url.pathname.split('/').filter(Boolean)[0] || ''
			} else if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
				id = url.searchParams.get('v') || ''
				if (!id) {
					const parts = url.pathname.split('/').filter(Boolean)
					if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') id = parts[1] || ''
				}
			}
		} catch (error) {
			const match = text.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/)
			id = match ? match[1] : ''
		}
		id = String(id).split(/[^A-Za-z0-9_-]/)[0]
		return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : ''
	}

	// YouTube 频道主页不允许被 iframe 嵌入，这类链接只做外链兜底，播放区用默认开奖视频
	function isYouTubeChannelUrl(text) {
		try {
			const url = new URL(String(text))
			const host = url.hostname.replace(/^www\./i, '').toLowerCase()
			if (host !== 'youtube.com' && !host.endsWith('.youtube.com')) return false
			const first = url.pathname.split('/').filter(Boolean)[0] || ''
			return first === 'c' || first === 'channel' || first === 'user' || first.startsWith('@')
		} catch (error) {
			return false
		}
	}

	// 后台给的是 watch 链接时转成可嵌入的 embed 链接；非 YouTube 链接原样嵌入
	function buildEmbedUrl(raw) {
		const text = String(raw || '').trim()
		if (!text || isYouTubeChannelUrl(text)) return DEFAULT_EMBED_URL
		const id = extractYouTubeId(text)
		if (id) return `https://www.youtube-nocookie.com/embed/${id}?${YT_PARAMS}`
		if (/^https?:\/\//i.test(text)) return text.replace(/^http:/i, 'https:')
		if (text.startsWith('//')) return `https:${text}`
		return DEFAULT_EMBED_URL
	}

	// 从频道 RSS 中取最新一条标题含 Tris 的视频（对齐 zhibo.html）
	function parseLatestTrisFromXml(xmlText) {
		try {
			const doc = new DOMParser().parseFromString(String(xmlText || ''), 'text/xml')
			const entries = doc.querySelectorAll('entry')
			for (const entry of entries) {
				const titleNode = entry.querySelector('title')
				const title = titleNode ? String(titleNode.textContent || '').trim() : ''
				const idNode = entry.getElementsByTagName('yt:videoId')[0] || entry.querySelector('videoId')
				const videoId = idNode ? String(idNode.textContent || '').trim() : ''
				if (videoId && /tris/i.test(title)) return { videoId, title }
			}
		} catch (error) {
			console.warn('parse live rss failed', error)
		}
		return null
	}

	// 两个公开跨域代理轮询，提高前端直连成功率（对齐 zhibo.html）
	function fetchLatestTrisVideo() {
		const target = encodeURIComponent(CHANNEL_RSS_URL)
		const fetchers = [
			async () => {
				const res = await fetch(`https://api.allorigins.win/get?url=${target}`)
				const json = await res.json()
				return json && json.contents
			},
			async () => {
				const res = await fetch(`https://corsproxy.io/?${target}`)
				return await res.text()
			}
		]
		return fetchers.reduce(async (previous, fetcher) => {
			const found = await previous
			if (found) return found
			try {
				const xmlText = await fetcher()
				if (!xmlText) return null
				const latest = parseLatestTrisFromXml(xmlText)
				return latest && /^[A-Za-z0-9_-]{11}$/.test(latest.videoId) ? latest : null
			} catch (error) {
				console.warn('fetch live rss via proxy failed', error)
				return null
			}
		}, Promise.resolve(null))
	}

	export default {
		name: 'Live',
		data() {
			return {
				streamUrl: DEFAULT_WATCH_URL,
				frameLoaded: false,
				videoStarted: false,
				drawTimes: ['13:00', '15:00', '17:00', '19:00', '21:00']
			}
		},
		computed: {
			embedUrl() {
				return buildEmbedUrl(this.streamUrl)
			},
			// YouTube 视频封面做点击前的遮罩，加载不出来时用 CSS 渐变兜底
			posterUrl() {
				const id = extractYouTubeId(this.streamUrl) || DEFAULT_VIDEO_ID
				return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
			},
			// 兜底外链保留后台原始地址（含频道主页），比固定视频更贴近运营配置
			externalUrl() {
				const text = String(this.streamUrl || '').trim()
				if (/^https?:\/\//i.test(text)) return text.replace(/^http:/i, 'https:')
				if (text.startsWith('//')) return `https:${text}`
				return DEFAULT_WATCH_URL
			}
		},
		created() {
			this.loadStream()
		},
		mounted() {
			// iframe 在部分 WebView 不触发 load，兜底收起加载态，别让用户一直盯着转圈
			this.frameTimer = setTimeout(() => { this.frameLoaded = true }, 6000)
		},
		beforeUnmount() {
			clearTimeout(this.frameTimer)
		},
		methods: {
			// 对齐 zhibo.html：后台地址可用则直接用；频道主页/空地址改为拉频道 RSS 取最新一期 TRIS
			async loadStream() {
				let backendUrl = ''
				try {
					const data = await getLiveStream()
					if (typeof data === 'string') {
						backendUrl = data
					} else if (data && typeof data === 'object') {
						backendUrl = data.url || data.liveUrl || data.streamUrl || data.link || ''
					}
					backendUrl = String(backendUrl || '').trim()
				} catch (error) {
					console.warn('load live stream failed', error)
				}

				let finalUrl = ''
				if (backendUrl && !isYouTubeChannelUrl(backendUrl) && extractYouTubeId(backendUrl)) {
					finalUrl = backendUrl
				} else {
					const latest = await fetchLatestTrisVideo()
					finalUrl = latest
						? `https://www.youtube.com/watch?v=${latest.videoId}`
						: DEFAULT_WATCH_URL
				}

				if (finalUrl && finalUrl !== this.streamUrl) {
					this.streamUrl = finalUrl
					this.frameLoaded = false
				}
			},
			startVideo() {
				this.videoStarted = true
			},
			onFrameLoad() {
				this.frameLoaded = true
			},
			openYouTube() {
				const url = this.externalUrl
				// #ifdef H5
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(url, '_blank', 'noopener,noreferrer')
					return
				}
				// #endif
				// #ifdef APP-PLUS
				if (typeof plus !== 'undefined' && plus.runtime && typeof plus.runtime.openURL === 'function') {
					plus.runtime.openURL(url)
					return
				}
				// #endif
				uni.setClipboardData({ data: url })
			},
		}
	}
</script>

<style>
	page { background: #070707; }
</style>

<style scoped>
	.live-page {
		position: relative;
		height: 100%;
		min-height: 0;
		background: #070707;
		color: var(--th-tx-strong);
		overflow: hidden;
	}

	.page-bg {
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		background:
			radial-gradient(ellipse 56% 40% at 50% 0%, rgba(212, 175, 90, 0.14), transparent 72%),
			radial-gradient(ellipse 40% 30% at 90% 70%, rgba(176, 108, 40, 0.1), transparent 76%),
			linear-gradient(180deg, #12100c 0%, #070707 52%, #050505 100%);
	}

	/* 顶部导航栏：与首页 topbar 同规格（58px + 安全区、#0B0B0D + 金线） */
	.sec-header {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		z-index: 13;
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
	}

	.sec-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.sec-title {
		color: #F3E4C0;
		font-size: 16px;
		font-weight: 800;
		line-height: 1.2;
		white-space: nowrap;
	}

	.sec-sub {
		margin-top: 2px;
		color: rgba(200, 176, 138, 0.68);
		font-size: 10px;
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.live-badge {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border: 1px solid rgba(212, 175, 90, 0.42);
		border-radius: 999px;
		background: linear-gradient(135deg, rgba(212, 175, 90, 0.16), rgba(212, 175, 90, 0.04));
	}

	.live-badge-dot,
	.player-head-dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: #ff4d4f;
		box-shadow: 0 0 8px rgba(255, 77, 79, 0.8);
		animation: live-dot-pulse 1.6s ease-in-out infinite;
	}

	.live-badge-text {
		color: #F3E4C0;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.5px;
	}

	.live-scroll {
		position: relative;
		z-index: 1;
		height: 100%;
		background: transparent;
	}

	.live-shell {
		box-sizing: border-box;
		width: 100%;
		max-width: 1180px;
		margin: 0 auto;
		padding: calc(58px + env(safe-area-inset-top) + 18px) 16px 48px;
	}

	.live-ambient {
		position: absolute;
		left: 50%;
		top: 60px;
		width: 70%;
		height: 300px;
		transform: translateX(-50%);
		pointer-events: none;
		background: radial-gradient(ellipse at 50% 30%, rgba(212, 175, 90, 0.1), transparent 72%);
		filter: blur(12px);
	}

	.player-card {
		position: relative;
		box-sizing: border-box;
		padding: 18rpx;
		border: 1px solid rgba(212, 175, 90, 0.28);
		border-radius: 24rpx;
		background: linear-gradient(180deg, rgba(26, 23, 17, 0.96), rgba(9, 8, 7, 0.98));
		box-shadow: 0 18rpx 50rpx rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 226, 160, 0.08);
	}

	.player-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		padding: 4rpx 6rpx 18rpx;
	}

	.player-head-label {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.player-head-label text {
		color: #D8B78A;
		font-size: 22rpx;
		font-weight: 800;
		letter-spacing: 1rpx;
	}

	.player-head-title {
		color: rgba(243, 228, 192, 0.72);
		font-size: 22rpx;
		white-space: nowrap;
	}

	/* 16:9 响应式视频容器：与 zhibo.html 一致，任何屏宽都不溢出卡片 */
	.video-container {
		position: relative;
		width: 100%;
		padding-bottom: 56.25%;
		height: 0;
		overflow: hidden;
		border-radius: 14rpx;
		background: #000;
		box-shadow: inset 0 0 0 1px rgba(212, 175, 90, 0.16);
	}

	.live-iframe {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}

	/* 封面遮罩：黑金渐变兜底，即使缩略图加载不出来也有可点的播放入口 */
	.video-cover {
		position: absolute;
		inset: 0;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 18rpx;
		overflow: hidden;
		background: radial-gradient(ellipse at 50% 40%, #241c0f 0%, #0b0906 72%);
	}

	.video-cover-img {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
	}

	.video-cover-mask {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgba(5, 4, 3, 0.32) 0%, rgba(5, 4, 3, 0.72) 100%);
	}

	.cover-play {
		position: relative;
		width: 128rpx;
		height: 128rpx;
		border: 2rpx solid rgba(212, 175, 90, 0.72);
		border-radius: 50%;
		background: rgba(212, 175, 90, 0.16);
		box-shadow: 0 0 40rpx rgba(212, 175, 90, 0.28);
	}

	.cover-play::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 50%;
		width: 0;
		height: 0;
		margin-top: -20rpx;
		margin-left: -8rpx;
		border-top: 20rpx solid transparent;
		border-bottom: 20rpx solid transparent;
		border-left: 34rpx solid #ffd76a;
	}

	.cover-text {
		position: relative;
		color: #F3E4C0;
		font-size: 24rpx;
		font-weight: 700;
		letter-spacing: 2rpx;
	}

	.video-placeholder {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		pointer-events: none;
		background: radial-gradient(ellipse at 50% 50%, rgba(212, 175, 90, 0.1), rgba(0, 0, 0, 0.94) 72%);
	}

	.placeholder-ring {
		position: absolute;
		width: 100rpx;
		height: 100rpx;
		border: 2rpx solid rgba(212, 175, 90, 0.28);
		border-radius: 50%;
		animation: live-ring-pulse 1.8s ease-out infinite;
	}

	.placeholder-play {
		position: relative;
		width: 0;
		height: 0;
		margin-left: 10rpx;
		border-top: 22rpx solid transparent;
		border-bottom: 22rpx solid transparent;
		border-left: 36rpx solid #ffd76a;
		filter: drop-shadow(0 0 12rpx rgba(212, 175, 90, 0.6));
	}

	.placeholder-text {
		position: relative;
		color: rgba(243, 228, 192, 0.76);
		font-size: 22rpx;
	}

	.fallback-tip {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		padding: 18rpx 6rpx 4rpx;
	}

	.fallback-text {
		color: rgba(216, 183, 138, 0.72);
		font-size: 21rpx;
	}

	.fallback-link {
		color: #ffd76a;
		font-size: 21rpx;
		font-weight: 800;
		text-decoration: underline;
	}

	.schedule-card {
		position: relative;
		box-sizing: border-box;
		margin-top: 24rpx;
		padding: 24rpx;
		border: 1px solid rgba(212, 175, 90, 0.2);
		border-radius: 20rpx;
		background: linear-gradient(180deg, rgba(22, 19, 14, 0.92), rgba(9, 8, 7, 0.94));
	}

	.schedule-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.schedule-title {
		color: #F3E4C0;
		font-size: 26rpx;
		font-weight: 800;
	}

	.schedule-zone {
		margin-left: auto;
		color: rgba(216, 183, 138, 0.66);
		font-size: 20rpx;
	}

	.schedule-times {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		margin-top: 18rpx;
	}

	.schedule-time {
		min-width: 116rpx;
		padding: 10rpx 0;
		border: 1px solid rgba(212, 175, 90, 0.22);
		border-radius: 10rpx;
		background: rgba(212, 175, 90, 0.06);
		color: #ffd76a;
		font-size: 24rpx;
		font-weight: 700;
		text-align: center;
	}

	.schedule-tip {
		display: block;
		margin-top: 18rpx;
		color: rgba(235, 243, 251, 0.5);
		font-size: 20rpx;
		line-height: 1.5;
	}

	@keyframes live-dot-pulse {
		0%, 100% { opacity: 1; transform: scale(1); }
		50% { opacity: 0.45; transform: scale(0.78); }
	}

	@keyframes live-ring-pulse {
		0% { transform: scale(0.8); opacity: 0.9; }
		100% { transform: scale(1.6); opacity: 0; }
	}
</style>
