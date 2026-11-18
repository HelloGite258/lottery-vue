<template>
	<view class="live-page">
		<view class="page-bg"></view>

		<!-- 顶部导航栏：直播是底部 Tab 页，不需要返回按钮 -->
		<view class="sec-header">
			<view class="sec-copy">
				<text class="sec-title">{{ $t('livePage.title') }}</text>
				<text class="sec-sub">{{ liveKind === 'chispazo' ? $t('livePage.subtitleChispazo') : $t('livePage.subtitle') }}</text>
			</view>
			<view class="live-kind-tabs">
				<view
					v-for="tab in kindTabs"
					:key="tab.key"
					:class="['live-kind-tab', { 'is-active': liveKind === tab.key }]"
					@tap="selectKind(tab.key)"
				>
					<text class="live-kind-text">{{ tab.label }}</text>
				</view>
			</view>
			<view class="live-badge">
				<text class="live-badge-dot"></text>
				<text class="live-badge-text">{{ $t('livePage.badge') }}</text>
			</view>
		</view>

		<scroll-view scroll-y class="live-scroll" @scrolltolower="onHistScrollLower">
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

				<!-- 下一期开奖倒计时：TRIS 按墨西哥城时区本地算；CHISPAZO 走接口三态 -->
				<view class="countdown-card">
					<view class="countdown-head">
						<uni-icons type="clock" size="18" color="#FFFFFF"></uni-icons>
						<text class="countdown-title">{{ $t('livePage.countdownTitle') }}</text>
						<text class="countdown-zone">{{ $t('livePage.scheduleTimezone') }}</text>
					</view>

					<!-- CHISPAZO：倒计时 / 摇奖中 / 已开奖号码（对齐开奖历史页状态机） -->
					<template v-if="liveKind === 'chispazo'">
						<view v-if="chisHasResult" class="chis-result-row">
							<view class="chis-result-copy">
								<text class="chis-result-title">{{ $t('hispazoo.resultTitle') }}</text>
								<text v-if="chisBatchNo" class="chis-result-issue">{{ $t('livePage.chisIssue', { no: chisBatchNo }) }}</text>
							</view>
							<view class="chis-balls">
								<text v-for="(d, di) in chisResultDigits" :key="'chis-ball-' + di" class="chis-ball">{{ d }}</text>
							</view>
						</view>
						<view v-else-if="chisIsDrawing" class="chis-drawing-row">
							<view class="chis-orbit"><text></text><text></text><text></text></view>
							<text class="chis-drawing-text">{{ $t('hispazoo.drawingTitle') }}</text>
						</view>
						<view v-else class="countdown-row">
							<view class="cd-unit">
								<text class="cd-num">{{ chisCountdownDisplay.h }}</text>
								<text class="cd-label">{{ $t('home.hours') }}</text>
							</view>
							<text class="cd-colon">:</text>
							<view class="cd-unit">
								<text class="cd-num">{{ chisCountdownDisplay.m }}</text>
								<text class="cd-label">{{ $t('home.minutes') }}</text>
							</view>
							<text class="cd-colon">:</text>
							<view class="cd-unit">
								<text class="cd-num">{{ chisCountdownDisplay.s }}</text>
								<text class="cd-label">{{ $t('home.seconds') }}</text>
							</view>
						</view>
						<text v-if="chisSessionName" class="countdown-next">{{ chisSessionName }}</text>
					</template>

					<!-- TRIS：本地时区倒计时 -->
					<template v-else>
						<view class="countdown-row">
							<view class="cd-unit">
								<text class="cd-num">{{ nextDrawCountdown.h }}</text>
								<text class="cd-label">{{ $t('home.hours') }}</text>
							</view>
							<text class="cd-colon">:</text>
							<view class="cd-unit">
								<text class="cd-num">{{ nextDrawCountdown.m }}</text>
								<text class="cd-label">{{ $t('home.minutes') }}</text>
							</view>
							<text class="cd-colon">:</text>
							<view class="cd-unit">
								<text class="cd-num">{{ nextDrawCountdown.s }}</text>
								<text class="cd-label">{{ $t('home.seconds') }}</text>
							</view>
						</view>
						<text class="countdown-next">{{ $t('livePage.nextDrawAt', { time: nextDrawCountdown.time }) }}</text>
					</template>
				</view>

				<!-- 去官方查询开奖结果：紧跟倒计时，跳转 Lotería Nacional 官网 -->
				<view class="live-link-card" @tap="openOfficialResults">
					<view class="live-link-badge">
						<uni-icons type="checkbox-filled" size="20" color="#FFFFFF"></uni-icons>
					</view>
					<view class="live-link-copy">
						<text class="live-link-title">{{ liveKind === 'chispazo' ? $t('hispazoo.officialTitle') : $t('resultsPage.officialSourceTitle') }}</text>
						<text class="live-link-desc">{{ $t('resultsPage.officialSourceDesc') }}</text>
					</view>
					<view class="live-link-btn">
						<text>{{ $t('resultsPage.officialSourceAction') }}</text>
					</view>
				</view>

				<!-- 每日开奖时间：TRIS 本地场次表；CHISPAZO 场次由 /chispazo/sessions 动态给 -->
				<view class="schedule-card">
					<view class="schedule-head">
						<uni-icons type="clock" size="18" color="#FFFFFF"></uni-icons>
						<text class="schedule-title">{{ $t('livePage.scheduleTitle') }}</text>
						<text class="schedule-zone">{{ $t('livePage.scheduleTimezone') }}</text>
					</view>
					<view class="schedule-times">
						<text
							v-for="(time, index) in activeDrawTimes"
							:key="`draw-time-${index}`"
							class="schedule-time"
						>{{ time }}</text>
					</view>
					<text class="schedule-tip">{{ $t('livePage.tip') }}</text>
				</view>

				<!-- 历史开奖结果：直接内嵌本站开奖历史，与开奖历史页同一套行样式 -->
				<view class="hist-card">
				<view class="hist-head">
					<uni-icons type="calendar" size="18" color="#FFFFFF"></uni-icons>
					<text class="hist-title">{{ $t('livePage.historyTitle') }} · {{ liveKind === 'chispazo' ? 'CHISPAZO' : 'TRIS' }}</text>
				</view>
					<template v-for="(row, index) in histRows">
						<view v-if="row.dateLabel" :key="'d' + row.dateLabel + index" class="hist-date-sep">
							<view class="hist-date-icon">
								<uni-icons type="calendar" size="14" color="#9CA3AF"></uni-icons>
							</view>
							<text class="hist-date-text">{{ row.dateLabel }}</text>
							<view class="hist-date-line"></view>
						</view>
						<view v-else :key="'r' + row.periodNo" class="hist-row">
							<view class="hist-row-icon">
								<uni-icons custom-prefix="iconfont" type="icon-jilu" size="18" color="#9CA3AF"></uni-icons>
							</view>
							<view class="hist-row-main">
								<text class="hist-row-name">{{ row.name }}</text>
								<view class="hist-row-meta">
									<text class="hist-row-time">{{ row.time }}</text>
									<text class="hist-row-period">#{{ row.periodNo }}</text>
								</view>
							</view>
							<view class="hist-row-balls">
								<text v-for="(d, di) in row.digits" :key="'b' + di" class="hist-ball">{{ d }}</text>
								<!-- MP 标记是 TRIS 专有玩法（是否有倍数），CHISPAZO 没有，别显示 ✕ -->
								<text v-if="liveKind === 'tris'" :class="['hist-mp', { on: row.mp }]">{{ row.mp ? '✓' : '✕' }}</text>
							</view>
						</view>
					</template>
					<view class="hist-state">
						<text v-if="histLoading">{{ $t('common.loading') }}</text>
						<text v-else-if="!histRows.length">{{ $t('balanceRecords.noMore') }}</text>
						<text v-else-if="!histHasMore">{{ $t('balanceRecords.noMore') }}</text>
					</view>
					<!-- 历史区官方核对入口：与倒计时下方的官方卡同链接 -->
					<view class="hist-official-link" @tap="openOfficialResults">
						<text>{{ $t('resultsPage.officialSourceDesc') }}</text>
						<text class="hist-official-arrow">›</text>
					</view>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'
	import { queryDrawResultsHistory } from '@/api/draw-schedule.js'
	import { queryChispazoCountdown, queryChispazoDraws, getChispazoSessions } from '@/api/chispazo.js'

	const HISTORY_PAGE_SIZE = 20
	const CHISPAZO_OFFICIAL_URL = 'https://www.loterianacional.gob.mx/Chispazo/Resultados'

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

	// 把 watch 链接转成可嵌入的 embed 链接
	function buildEmbedUrl(raw) {
		const text = String(raw || '').trim()
		if (!text) return DEFAULT_EMBED_URL
		const id = extractYouTubeId(text)
		if (id) return `https://www.youtube-nocookie.com/embed/${id}?${YT_PARAMS}`
		if (/^https?:\/\//i.test(text)) return text.replace(/^http:/i, 'https:')
		if (text.startsWith('//')) return `https:${text}`
		return DEFAULT_EMBED_URL
	}

	// ── 直播视频：官方频道 RSS → 取当前这一场的 videoId ──
	// 前端直连 youtube.com 会被 CORS 拦掉，必须借公开代理转一手。
	// 代理本身经常抽风（522 / 403 / 超时），所以按顺序试多个，谁先成功用谁。
	const RSS_TIMEOUT = 9000
	// 一条视频超过这个年龄就当「历史录像」，不再顶到直播位
	const VIDEO_MAX_AGE_MS = 30 * 60 * 60 * 1000

	// fetch 带超时：代理挂住时不能让页面一直等（之前没有超时，卡住就永远停在旧视频上）
	function fetchWithTimeout(url, ms = RSS_TIMEOUT) {
		if (typeof AbortController === 'undefined') return fetch(url)
		const controller = new AbortController()
		const timer = setTimeout(() => {
			try { controller.abort() } catch (error) {}
		}, ms)
		return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer))
	}

	function isFreshVideo(dateText) {
		const ts = Date.parse(String(dateText || '').replace(' ', 'T'))
		// 解析不了就当新鲜的，别因为格式差异把能用的结果丢掉
		if (!ts) return true
		return Date.now() - ts <= VIDEO_MAX_AGE_MS
	}

	// RSS XML → [{ videoId, title, date }]
	function collectVideoEntriesFromXml(xmlText) {
		const list = []
		try {
			const doc = new DOMParser().parseFromString(String(xmlText || ''), 'text/xml')
			const entries = doc.querySelectorAll('entry')
			for (let i = 0; i < entries.length; i += 1) {
				const entry = entries[i]
				const titleNode = entry.querySelector('title')
				const idNode = entry.getElementsByTagName('yt:videoId')[0] || entry.querySelector('videoId')
				const dateNode = entry.querySelector('published') || entry.querySelector('updated')
				const videoId = idNode ? String(idNode.textContent || '').trim() : ''
				if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) continue
				list.push({
					videoId,
					title: titleNode ? String(titleNode.textContent || '').trim() : '',
					date: dateNode ? String(dateNode.textContent || '').trim() : ''
				})
			}
		} catch (error) {
			console.warn('parse live rss xml failed', error)
		}
		return list
	}

	// rss2json 的 items → [{ videoId, title, date }]
	function collectVideoEntriesFromItems(items) {
		const list = []
		const rows = Array.isArray(items) ? items : []
		for (let i = 0; i < rows.length; i += 1) {
			const row = rows[i] || {}
			const videoId = extractYouTubeId(row.link || row.guid || '')
			if (!videoId) continue
			list.push({
				videoId,
				title: String(row.title || '').trim(),
				date: String(row.pubDate || '').trim()
			})
		}
		return list
	}

	// 优先标题命中彩种关键词的最新一条；全都没命中就用「近期」的最新一条（比写死的旧视频强）
	function pickVideoEntry(list, keyword) {
		const matcher = new RegExp(String(keyword || 'tris'), 'i')
		let newest = null
		for (let i = 0; i < list.length; i += 1) {
			const entry = list[i]
			if (!newest) newest = entry
			if (matcher.test(entry.title)) return entry
		}
		if (newest && isFreshVideo(newest.date)) return newest
		return null
	}

	// 多个直连代理按顺序尝试；返回 { videoId, title } 或 null
	async function fetchLatestVideo(keyword) {
		const target = encodeURIComponent(CHANNEL_RSS_URL)
		const sources = [
			// 1) rss2json：把 RSS 转成 JSON，自带 CORS，最稳
			async () => {
				const res = await fetchWithTimeout(`https://api.rss2json.com/v1/api.json?rss_url=${target}&count=20`)
				if (!res.ok) throw new Error(`rss2json ${res.status}`)
				const json = await res.json()
				if (!json || json.status !== 'ok') throw new Error(`rss2json ${(json && json.status) || 'empty'}`)
				return collectVideoEntriesFromItems(json.items)
			},
			// 2) allorigins：直接吐原始 XML
			async () => {
				const res = await fetchWithTimeout(`https://api.allorigins.win/raw?url=${target}`)
				if (!res.ok) throw new Error(`allorigins ${res.status}`)
				return collectVideoEntriesFromXml(await res.text())
			},
			// 3) corsproxy.io：新版本必须写成 ?url=<encoded>，写 ?<encoded> 会直接 403
			async () => {
				const res = await fetchWithTimeout(`https://corsproxy.io/?url=${target}`)
				if (!res.ok) throw new Error(`corsproxy ${res.status}`)
				return collectVideoEntriesFromXml(await res.text())
			}
		]

		for (let i = 0; i < sources.length; i += 1) {
			try {
				const list = await sources[i]()
				const picked = pickVideoEntry(list, keyword)
				if (picked && picked.videoId) return picked
			} catch (error) {
				console.warn(`fetch live rss source #${i + 1} failed`, error)
			}
		}
		return null
	}

	// 记录每个彩种上次解析成功的 videoId：代理集体抽风时至少还是「最近这一场」，
	// 不会突然跳回写死的老录像
	const LIVE_VIDEO_CACHE_PREFIX = 'live_last_video_'

	function readCachedVideoId(keyword) {
		try {
			const id = String(uni.getStorageSync(LIVE_VIDEO_CACHE_PREFIX + keyword) || '').trim()
			return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : ''
		} catch (error) {
			return ''
		}
	}

	function writeCachedVideoId(keyword, videoId) {
		try {
			uni.setStorageSync(LIVE_VIDEO_CACHE_PREFIX + keyword, String(videoId))
		} catch (error) {}
	}

	// 取墨西哥城时区当下时刻（时/分/秒），用于本地算下一期开奖倒计时
	function mexicoClockParts(ts) {
		try {
			const parts = new Intl.DateTimeFormat('en-GB', {
				timeZone: 'America/Mexico_City',
				hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
			}).formatToParts(new Date(ts))
			const get = (type) => Number((parts.find((p) => p.type === type) || {}).value || 0)
			return { h: get('hour') % 24, m: get('minute'), s: get('second') }
		} catch (error) {
			const d = new Date(ts)
			return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() }
		}
	}

	export default {
		name: 'Live',
		data() {
			return {
				liveKind: 'tris',
				streamUrl: DEFAULT_WATCH_URL,
				frameLoaded: false,
				videoStarted: false,
				currentTime: Date.now(),
				drawTimes: ['13:00', '15:00', '17:00', '19:00', '21:00'],
				// CHISPAZO 每日场次时间由 /chispazo/sessions 动态返回
				chisDrawTimes: [],
				// 本站开奖历史：{dateLabel} 日期分隔行 / {periodNo,name,time,digits,mp} 结果行
				histRows: [],
				histPage: 0,
				histLoading: false,
				histHasMore: true,
				_histSeen: {},
				_histLastDate: '',
				// CHISPAZO 当前期倒计时：服务器时间校准 + 本地走秒
				chisBatchNo: '',
				chisSessionName: '',
				chisRemain: null,
				chisDrawStatus: null,
				chisResultNumbers: '',
				_chisServerOffset: 0,
				_chisDeadline: 0,
				_chisPollAt: 0,
				_chisLoading: false,
				_chisSeen: {},
				_chisLastDate: ''
			}
		},
		computed: {
			kindTabs() {
				return [
					{ key: 'tris', label: 'TRIS' },
					{ key: 'chispazo', label: 'CHISPAZO' }
				]
			},
			// 每日开奖时间：TRIS 用本地固定表，CHISPAZO 用接口场次（接口无数据时回退固定表）
			activeDrawTimes() {
				if (this.liveKind === 'chispazo' && this.chisDrawTimes.length) return this.chisDrawTimes
				return this.drawTimes
			},
			chisResultDigits() {
				return String(this.chisResultNumbers || '')
					.split(/[\s,，|]+/).map((s) => s.trim()).filter(Boolean)
			},
			chisHasResult() {
				return Number(this.chisDrawStatus) === 1 && this.chisResultDigits.length > 0
			},
			chisIsDrawing() {
				return this.chisRemain === 0 && !this.chisHasResult && !!this.chisBatchNo
			},
			chisCountdownDisplay() {
				const total = Math.max(0, Number(this.chisRemain) || 0)
				const pad = (n) => String(n).padStart(2, '0')
				return {
					h: pad(Math.floor(total / 3600)),
					m: pad(Math.floor((total % 3600) / 60)),
					s: pad(total % 60)
				}
			},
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
			},
			// 下一期开奖倒计时：墨西哥城时区，与 drawTimes 同源，跨天自动取次日首场
			nextDrawCountdown() {
				const clock = mexicoClockParts(this.currentTime)
				const nowSec = clock.h * 3600 + clock.m * 60 + clock.s
				const pad = (n) => String(n).padStart(2, '0')
				let remain = Infinity
				let nextTime = this.drawTimes[0]
				for (const time of this.drawTimes) {
					const parts = String(time).split(':')
					const sec = Number(parts[0]) * 3600 + Number(parts[1]) * 60
					let diff = sec - nowSec
					if (diff < 0) diff += 24 * 3600
					if (diff < remain) {
						remain = diff
						nextTime = time
					}
				}
				remain = Math.max(0, Math.floor(remain))
				return {
					h: pad(Math.floor(remain / 3600)),
					m: pad(Math.floor((remain % 3600) / 60)),
					s: pad(remain % 60),
					time: nextTime
				}
			}
		},
		created() {
			this.loadStream()
			this.loadHistPage()
			this.loadChisSessions()
			if (this.liveKind === 'chispazo') this.startChisCountdown()
		},
		mounted() {
			// iframe 在部分 WebView 不触发 load，兜底收起加载态，别让用户一直盯着转圈
			this.frameTimer = setTimeout(() => { this.frameLoaded = true }, 6000)
			this.startStreamAutoRefresh()
			// 倒计时每秒走一次；CHISPAZO 接口倒计时也在这里本地递减
			this.clockTimer = setInterval(() => {
				this.currentTime = Date.now()
				if (this.liveKind === 'chispazo') this.tickChisCountdown()
			}, 1000)
		},
		beforeUnmount() {
			clearTimeout(this.frameTimer)
			clearInterval(this.clockTimer)
			this.stopChisCountdown()
			this.stopStreamAutoRefresh()
		},
		// 直播是底部 Tab 页，切走/切回时暂停与恢复轮询，避免后台空转
		deactivated() {
			clearTimeout(this.frameTimer)
			clearInterval(this.clockTimer)
			this.stopChisCountdown()
			this.stopStreamAutoRefresh()
		},
		activated() {
			this.frameTimer = setTimeout(() => { this.frameLoaded = true }, 6000)
			// 回到这个 Tab 立刻对一次频道，别停留在上次进页面时的那一场
			if (!this.videoStarted) this.loadStream()
			this.startStreamAutoRefresh()
			this.clockTimer = setInterval(() => {
				this.currentTime = Date.now()
				if (this.liveKind === 'chispazo') this.tickChisCountdown()
			}, 1000)
			if (this.liveKind === 'chispazo') {
				this.startChisCountdown()
				this.loadChisSessions()
			}
		},
		methods: {
			// 顶部彩种切换：视频 / 倒计时 / 历史 / 官方链接整页联动
			selectKind(key) {
				if (this.liveKind === key || !['tris', 'chispazo'].includes(key)) return
				this.liveKind = key
				// 切彩种即重置播放器：回到封面，重新拉对应彩种的视频
				this.videoStarted = false
				this.frameLoaded = false
				this.streamUrl = DEFAULT_WATCH_URL
				this.loadStream()

				// 重置历史分页状态，避免两个彩种的数据串在一起
				this.histRows = []
				this.histPage = 0
				this.histHasMore = true
				this.histLoading = false
				this._histSeen = {}
				this._histLastDate = ''
				this.loadHistPage()

				if (key === 'chispazo') {
					this.startChisCountdown()
					this.loadChisSessions()
				} else {
					this.stopChisCountdown()
				}
			},
			// 同一官方频道 RSS，按彩种关键词取最新一期视频；全部源都失败时用上次成功的记录，
			// 再不行才退回写死的兜底视频
			async loadStream() {
				if (this._streamLoading) return
				this._streamLoading = true
				const keyword = this.liveKind === 'chispazo' ? 'chispazo' : 'tris'
				try {
					const latest = await fetchLatestVideo(keyword)
					// 切换过程中用户可能又切了彩种，丢弃过期结果
					const expected = this.liveKind === 'chispazo' ? 'chispazo' : 'tris'
					if (keyword !== expected) return
					let videoId = latest && latest.videoId ? latest.videoId : ''
					if (videoId) writeCachedVideoId(keyword, videoId)
					else videoId = readCachedVideoId(keyword)
					if (!videoId) return
					const finalUrl = `https://www.youtube.com/watch?v=${videoId}`
					// 用户已经开始看了就别中途换片；换片留给下一次进页面 / 切换彩种
					if (finalUrl === this.streamUrl || this.videoStarted) return
					this.streamUrl = finalUrl
					this.frameLoaded = false
				} finally {
					this._streamLoading = false
				}
			},
			// 直播是整点/半点滚动开播的，页面常驻时每 3 分钟对一次频道，开播后能自动跟上
			startStreamAutoRefresh() {
				if (this._streamRefresh) return
				this._streamRefresh = setInterval(() => {
					if (!this.videoStarted) this.loadStream()
				}, 3 * 60 * 1000)
			},
			stopStreamAutoRefresh() {
				if (this._streamRefresh) {
					clearInterval(this._streamRefresh)
					this._streamRefresh = null
				}
			},
			// ── CHISPAZO 倒计时：服务器时间校准，本地走秒，跨期/摇奖时按需回接口 ──
			startChisCountdown() {
				if (this._chisClock) return
				this.loadChisCountdown()
				this._chisClock = setInterval(() => {
					if (Date.now() >= this._chisPollAt) this.loadChisCountdown()
				}, 1000)
			},
			stopChisCountdown() {
				if (this._chisClock) {
					clearInterval(this._chisClock)
					this._chisClock = null
				}
			},
			tickChisCountdown() {
				if (this.chisRemain != null && this.chisRemain > 0 && this._chisDeadline) {
					this.chisRemain = Math.max(0, Math.ceil((this._chisDeadline - Date.now()) / 1000))
					if (this.chisRemain === 0) this._chisPollAt = Date.now()
				}
			},
			loadChisCountdown() {
				if (this._chisLoading) return
				this._chisLoading = true
				queryChispazoCountdown()
					.then((data) => this.applyChisCountdown(data))
					.catch(() => { this._chisPollAt = Date.now() + 5000 })
					.finally(() => { this._chisLoading = false })
			},
			applyChisCountdown(data) {
				if (!data) { this._chisPollAt = Date.now() + 15000; return }
				const nowText = data.nowTime ? String(data.nowTime).trim() : ''
				const parsed = nowText ? new Date(nowText.replace(/-/g, '/')) : null
				if (parsed && !Number.isNaN(parsed.getTime())) this._chisServerOffset = parsed.getTime() - Date.now()
				const batchNo = String(data.batchNo == null ? '' : data.batchNo)
				const rawRemain = data.remainSeconds
				const remain = rawRemain === null || rawRemain === undefined || rawRemain === '' ? null : Math.max(0, Math.floor(Number(rawRemain)))
				const drawStatus = data.drawStatus === null || data.drawStatus === undefined || data.drawStatus === '' ? null : Number(data.drawStatus)
				const resultNumbers = String(data.resultNumbers == null ? '' : data.resultNumbers)

				if (this.chisBatchNo && batchNo && batchNo !== this.chisBatchNo) {
					this.chisResultNumbers = ''
					this.chisDrawStatus = null
				}
				this.chisBatchNo = batchNo
				this.chisSessionName = String(data.sessionName || '')
				this.chisDrawStatus = Number.isFinite(drawStatus) ? drawStatus : null
				this.chisResultNumbers = resultNumbers

				if (remain != null && Number.isFinite(remain) && remain > 0) {
					this.chisRemain = remain
					this._chisDeadline = Date.now() + remain * 1000
					this._chisPollAt = this._chisDeadline
				} else if (remain === 0) {
					this.chisRemain = 0
					this._chisDeadline = 0
					const hasResult = this.chisDrawStatus === 1 && this.chisResultDigits.length > 0
					this._chisPollAt = Date.now() + (hasResult ? 15000 : 3000)
				} else {
					this.chisRemain = null
					this._chisDeadline = 0
					this._chisPollAt = Date.now() + 15000
				}
			},
			// CHISPAZO 每日开奖时间：从场次接口取 drawTime，去重排序后给场次卡展示
			loadChisSessions() {
				if (this.chisDrawTimes.length) return
				getChispazoSessions().then((payload) => {
					const rows = Array.isArray(payload)
						? payload
						: (payload && Array.isArray(payload.sessions) ? payload.sessions : [])
					const seen = {}
					const times = []
					rows.forEach((item) => {
						const time = this.extractHHmm((item && (item.drawTime || item.drawDatetime)) || '')
						if (time && !seen[time]) {
							seen[time] = true
							times.push(time)
						}
					})
					if (times.length) this.chisDrawTimes = times.sort()
				}).catch(() => {})
			},
			startVideo() {
				this.videoStarted = true
			},
			onFrameLoad() {
				this.frameLoaded = true
			},
			// 滚到底自动加载下一页本站开奖历史
			onHistScrollLower() {
				this.loadHistPage()
			},
			loadHistPage() {
				if (this.histLoading || !this.histHasMore) return
				const kind = this.liveKind
				const pageNo = this.histPage + 1
				this.histLoading = true
				const requestPromise = kind === 'chispazo'
					? queryChispazoDraws({ pageNo, pageSize: HISTORY_PAGE_SIZE })
					: queryDrawResultsHistory('TRIS', pageNo, HISTORY_PAGE_SIZE)

				requestPromise
					.then((payload) => {
						// 切换过程中结果过期则丢弃
						if (this.liveKind !== kind) return
						const raw = kind === 'chispazo'
							? (payload && Array.isArray(payload.records) ? payload.records : [])
							: (Array.isArray(payload) ? payload : [])
						raw.forEach((item) => {
							const periodNo = String(kind === 'chispazo' ? (item.batchNo || '') : (item.periodNo || ''))
							const digits = String(item.resultNumbers == null ? '' : item.resultNumbers)
								.split(',').map((s) => s.trim()).filter((s) => s !== '')
							if (!periodNo || !digits.length || this._histSeen[periodNo]) return
							this._histSeen[periodNo] = true
							const date = String(kind === 'chispazo' ? (item.sessionDate || '') : (item.drawDate || ''))
							if (date && date !== this._histLastDate) {
								this._histLastDate = date
								this.histRows.push({ dateLabel: date })
							}
							this.histRows.push({
								periodNo,
								name: kind === 'chispazo' ? 'CHISPAZO' : String(item.matchesName || item.matchesCode || ''),
								time: kind === 'chispazo' ? '' : this.extractHHmm(item.drawTime || item.drawDatetime || ''),
								digits,
								mp: kind === 'chispazo' ? false : !!item.resultMp
							})
						})
						this.histPage = pageNo
						if (kind === 'chispazo') {
							const pages = Number(payload && payload.pages)
							this.histHasMore = Number.isFinite(pages) && pages > 0 ? pageNo < pages : raw.length >= HISTORY_PAGE_SIZE
						} else {
							this.histHasMore = raw.length >= HISTORY_PAGE_SIZE
						}
					})
					.catch(() => { this.histHasMore = false })
					.finally(() => { this.histLoading = false })
			},
			extractHHmm(text) {
				const match = String(text).match(/(\d{1,2}):(\d{2})/)
				return match ? `${match[1].padStart(2, '0')}:${match[2]}` : ''
			},
			openOfficialResults() {
				const url = this.liveKind === 'chispazo'
					? CHISPAZO_OFFICIAL_URL
					: String(siteConfig.officialResultsUrl || '').trim()
				if (!url) return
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
			radial-gradient(ellipse 56% 40% at 50% 0%, rgba(255, 255, 255, 0.14), transparent 72%),
			radial-gradient(ellipse 40% 30% at 90% 70%, rgba(255, 255, 255, 0.025), transparent 76%),
			linear-gradient(180deg, #101012 0%, #070707 52%, #050505 100%);
	}

	/* 顶部导航栏：与首页 topbar 同规格（58px + 安全区、#0B0B0D + 中性分隔线） */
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
		border-bottom: 1px solid rgba(255, 255, 255, 0.12);
		background-color: #0B0B0D;
		background-image:
			radial-gradient(85% 35% at 50% 0%, rgba(255, 255, 255, 0.06) 0%, transparent 100%),
			radial-gradient(100% 70% at 50% 25%, #161514 0%, #0B0B0D 100%);
	}

	.sec-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.sec-title {
		color: #FFFFFF;
		font-size: 16px;
		font-weight: 800;
		line-height: 1.2;
		white-space: nowrap;
	}

	.sec-sub {
		margin-top: 2px;
		color: rgba(235, 243, 251, 0.68);
		font-size: 10px;
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* 彩种切换：TRIS / CHISPAZO 胶囊标签（对齐开奖历史页的 rh-kind-tabs） */
	.live-kind-tabs {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 3px;
		padding: 3px;
		border: 1px solid rgba(255, 255, 255, 0.18);
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.36);
	}

	.live-kind-tab {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 46px;
		height: 26px;
		padding: 0 10px;
		border-radius: 999px;
		transition: background 160ms ease;
	}

	.live-kind-tab.is-active {
		background: linear-gradient(135deg, #ffe9ad 0%, #f0d78c 38%, #D4AF37 78%, #b8922e 100%);
		box-shadow: 0 2px 8px rgba(var(--th-accent-rgb), 0.24);
	}

	.live-kind-text {
		display: block;
		height: 26px;
		line-height: 26px;
		color: rgba(235, 243, 251, 0.78);
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.3px;
		text-align: center;
		white-space: nowrap;
	}

	.live-kind-tab.is-active .live-kind-text {
		color: #3a2405;
	}

	.live-badge {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 999px;
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.04));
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
		color: #FFFFFF;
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
		/* 底部留白要完全越过 tabbar 凸起金币按钮，否则最后一张卡被压住、滑不到底 */
		padding: calc(58px + env(safe-area-inset-top) + 18px) 16px calc(260rpx + env(safe-area-inset-bottom));
	}

	.live-ambient {
		position: absolute;
		left: 50%;
		top: 60px;
		width: 70%;
		height: 300px;
		transform: translateX(-50%);
		pointer-events: none;
		background: radial-gradient(ellipse at 50% 30%, rgba(255, 255, 255, 0.1), transparent 72%);
		filter: blur(12px);
	}

	.player-card {
		position: relative;
		box-sizing: border-box;
		padding: 18rpx;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 24rpx;
		background: linear-gradient(180deg, rgba(23, 23, 25, 0.96), rgba(12, 12, 13, 0.98));
		box-shadow: 0 18rpx 50rpx rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.05);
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
		color: #EBF3FB;
		font-size: 22rpx;
		font-weight: 800;
		letter-spacing: 1rpx;
	}

	.player-head-title {
		color: rgba(255, 255, 255, 0.72);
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
		box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
	}

	.live-iframe {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}

	/* 封面遮罩：深灰渐变兜底，即使缩略图加载不出来也有可点的播放入口 */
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
		background: radial-gradient(ellipse at 50% 40%, #18181A 0%, #0b0b0c 72%);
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
		background: linear-gradient(180deg, rgba(0, 0, 0, 0.32) 0%, rgba(0, 0, 0, 0.72) 100%);
	}

	.cover-play {
		position: relative;
		width: 128rpx;
		height: 128rpx;
		border: 2rpx solid rgba(var(--th-accent-rgb), 0.85);
		border-radius: 50%;
		background: rgba(var(--th-accent-rgb), 0.14);
		box-shadow: 0 0 40rpx rgba(var(--th-accent-rgb), 0.22);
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
		border-left: 34rpx solid var(--th-accent);
	}

	.cover-text {
		position: relative;
		color: #FFFFFF;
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
		background: radial-gradient(ellipse at 50% 50%, #1A1A1D 0%, #080808 72%);
	}

	.placeholder-ring {
		position: absolute;
		width: 100rpx;
		height: 100rpx;
		border: 2rpx solid rgba(255, 255, 255, 0.14);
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
		border-left: 36rpx solid var(--th-accent);
		filter: drop-shadow(0 0 12rpx rgba(255, 255, 255, 0.6));
	}

	.placeholder-text {
		position: relative;
		color: rgba(255, 255, 255, 0.76);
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
		color: rgba(235, 243, 251, 0.72);
		font-size: 21rpx;
	}

	.fallback-link {
		color: #ffd66e;
		font-size: 21rpx;
		font-weight: 800;
		text-decoration: underline;
	}

	.schedule-card {
		position: relative;
		box-sizing: border-box;
		margin-top: 24rpx;
		padding: 24rpx;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 20rpx;
		background: linear-gradient(180deg, rgba(22, 22, 24, 0.92), rgba(12, 12, 13, 0.94));
	}

	.schedule-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.schedule-title {
		color: #FFFFFF;
		font-size: 26rpx;
		font-weight: 800;
	}

	.schedule-zone {
		margin-left: auto;
		color: rgba(235, 243, 251, 0.66);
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
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 10rpx;
		background: rgba(255, 255, 255, 0.06);
		color: #ffd66e;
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

	/* 下一期开奖倒计时 */
	.countdown-card {
		position: relative;
		box-sizing: border-box;
		margin-top: 24rpx;
		padding: 24rpx;
		border: 1px solid rgba(255, 255, 255, 0.28);
		border-radius: 20rpx;
		background: linear-gradient(180deg, rgba(23, 23, 25, 0.96), rgba(12, 12, 13, 0.98));
		box-shadow: 0 12rpx 36rpx rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.05);
	}

	.countdown-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.countdown-title {
		flex: 1;
		min-width: 0;
		color: #FFFFFF;
		font-size: 26rpx;
		font-weight: 800;
		line-height: 1.3;
	}

	.countdown-zone {
		flex-shrink: 0;
		color: rgba(235, 243, 251, 0.66);
		font-size: 20rpx;
		text-align: right;
		white-space: nowrap;
	}

	.countdown-row {
		display: flex;
		align-items: flex-start;
		justify-content: center;
		gap: 16rpx;
		margin-top: 24rpx;
	}

	.cd-unit {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 116rpx;
		padding: 16rpx 0 12rpx;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 14rpx;
		background: rgba(255, 255, 255, 0.07);
	}

	.cd-num {
		color: #ffd66e;
		font-size: 48rpx;
		font-weight: 800;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		text-shadow: none;
	}

	.cd-label {
		margin-top: 12rpx;
		color: rgba(235, 243, 251, 0.7);
		font-size: 20rpx;
	}

	.cd-colon {
		color: rgba(255, 255, 255, 0.5);
		font-size: 40rpx;
		font-weight: 800;
		line-height: 1.4;
	}

	.countdown-next {
		display: block;
		margin-top: 18rpx;
		color: rgba(235, 243, 251, 0.55);
		font-size: 20rpx;
		text-align: center;
	}

	/* CHISPAZO 已开奖号码行 */
	.chis-result-row {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14rpx;
		padding: 6rpx 0 2rpx;
	}

	.chis-result-copy {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.chis-result-title {
		color: #FFFFFF;
		font-size: 26rpx;
		font-weight: 800;
	}

	.chis-result-issue {
		color: rgba(235, 243, 251, 0.7);
		font-size: 20rpx;
	}

	.chis-balls {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 10rpx;
	}

	.chis-ball {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 56rpx;
		height: 56rpx;
		padding: 0 8rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 12rpx;
		background: linear-gradient(180deg, #232326, #121214);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 3px 8px rgba(0, 0, 0, 0.4);
		color: #FFFFFF;
		font-size: 30rpx;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}

	/* CHISPAZO 摇奖中：轨道光点 + 文案 */
	.chis-drawing-row {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
		padding: 6rpx 0;
	}

	.chis-orbit {
		position: relative;
		width: 96rpx;
		height: 96rpx;
		border: 2px solid rgba(255, 255, 255, 0.18);
		border-top-color: #ffd66e;
		border-radius: 50%;
		animation: chis-orbit-spin 1.1s linear infinite;
	}

	.chis-orbit text {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 12rpx;
		height: 12rpx;
		margin: -6rpx 0 0 -6rpx;
		border-radius: 50%;
		background: var(--th-accent);
		box-shadow: 0 0 12px rgba(var(--th-accent-rgb), 0.8);
	}

	.chis-drawing-text {
		color: #ffd66e;
		font-size: 26rpx;
		font-weight: 800;
	}

	@keyframes chis-orbit-spin {
		to { transform: rotate(360deg); }
	}

	/* 历史结果 / 官方查询入口卡，与开奖页官方卡同一视觉语言 */
	.live-link-card {
		display: flex;
		align-items: center;
		gap: 18rpx;
		box-sizing: border-box;
		margin-top: 20rpx;
		padding: 22rpx 20rpx;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 18rpx;
		background: linear-gradient(180deg, rgba(22, 22, 24, 0.92), rgba(12, 12, 13, 0.94));
	}

	.live-link-badge {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 64rpx;
		height: 64rpx;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.12);
	}

	.live-link-copy {
		flex: 1 1 auto;
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		min-width: 0;
	}

	.live-link-title {
		color: rgba(255, 255, 255, 0.95);
		font-size: 25rpx;
		font-weight: 800;
		line-height: 1.2;
	}

	.live-link-desc {
		color: rgba(235, 243, 251, 0.6);
		font-size: 20rpx;
		line-height: 1.3;
	}

	.live-link-btn {
		flex: 0 0 auto;
		padding: 10rpx 26rpx;
		border-radius: 999rpx;
		background: linear-gradient(135deg, #ffe9ad 0%, #f0d78c 38%, #D4AF37 78%, #b8922e 100%);
		color: #3a2405;
		font-size: 22rpx;
		font-weight: 800;
	}

	/* ── 本站开奖历史：与开奖历史页同一套行样式 ── */
	.hist-card {
		position: relative;
		box-sizing: border-box;
		margin-top: 24rpx;
		padding: 24rpx 20rpx;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 20rpx;
		background: linear-gradient(180deg, rgba(22, 22, 24, 0.92), rgba(12, 12, 13, 0.94));
	}

	.hist-head {
		display: flex;
		align-items: center;
		gap: 10rpx;
		padding: 0 2rpx 6rpx;
	}

	.hist-title {
		color: #FFFFFF;
		font-size: 26rpx;
		font-weight: 800;
	}

	.hist-date-sep {
		display: flex;
		align-items: center;
		gap: 8rpx;
		box-sizing: border-box;
		width: 100%;
		margin: 18px 0 8px;
		padding: 0 2px;
	}

	.hist-date-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: #9CA3AF;
	}

	.hist-date-text {
		flex-shrink: 0;
		color: #9CA3AF;
		font-size: 12.5px;
		font-weight: 600;
		letter-spacing: 0.6px;
		line-height: 1;
	}

	.hist-date-line {
		flex: 1;
		height: 1px;
		min-width: 40px;
		background: linear-gradient(90deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.06) 46%, transparent 100%);
	}

	.hist-row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
		padding: 13px 14px;
		border-radius: 14px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		background: radial-gradient(130% 130% at 15% 10%, #2A2A2E 0%, #131315 100%);
		box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.1), 0 6px 16px rgba(0, 0, 0, 0.28);
	}

	.hist-row-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: #9CA3AF;
	}

	.hist-row-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		text-align: left;
	}

	.hist-row-name {
		display: block;
		width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: #FFFFFF;
		font-size: 14.5px;
		font-weight: 700;
		text-align: left;
	}

	.hist-row-meta {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 8px;
		width: 100%;
		overflow: hidden;
	}

	.hist-row-time,
	.hist-row-period {
		text-align: left;
		color: #9CA3AF;
		font-weight: 500;
		white-space: nowrap;
	}

	.hist-row-time { font-size: 12px; }
	.hist-row-period { font-size: 11.5px; font-variant-numeric: tabular-nums; }

	.hist-row-balls {
		display: flex;
		align-items: center;
		gap: 5px;
		flex-shrink: 0;
	}

	.hist-ball,
	.hist-mp {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		border-radius: 50%;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.hist-ball {
		width: 28px;
		height: 28px;
		font-size: 13px;
		font-weight: 800;
		color: #FFFFFF;
		background: radial-gradient(circle at 35% 32%, #3A3A3F 0%, #242428 55%, #121214 100%);
		box-shadow: 0 3px 5px rgba(0, 0, 0, 0.65), inset 0 1px 1px rgba(255, 255, 255, 0.14);
	}

	.hist-mp {
		width: 22px;
		height: 22px;
		margin-left: 2px;
		font-size: 11px;
		font-weight: 800;
		background: rgba(255, 255, 255, 0.06);
		color: #6E7280;
	}

	.hist-mp.on {
		background: rgba(var(--th-accent-rgb), 0.16);
		color: #ffd66e;
	}

	.hist-state {
		padding: 16px 0 4px;
		text-align: center;
		color: #6E7280;
		font-size: 12px;
	}

	/* 历史区底部官方核对入口 */
	.hist-official-link {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		margin-top: 10px;
		padding-top: 16px;
		border-top: 1px solid rgba(255, 255, 255, 0.08);
		color: #ffd66e;
		font-size: 20rpx;
		font-weight: 700;
	}

	.hist-official-arrow {
		font-size: 26rpx;
		line-height: 1;
	}

	@keyframes live-dot-pulse {
		0%, 100% { opacity: 1; transform: scale(1); }
		50% { opacity: 0.45; transform: scale(0.78); }
	}

	@keyframes live-ring-pulse {
		0% { transform: scale(0.8); opacity: 0.9; }
		100% { transform: scale(1.6); opacity: 0; }
	}

	/* 窄屏（<400px）：标题 + 彩种切换 + 直播徽章三段同排会挤，收起徽章文字只留呼吸点 */
	@media (max-width: 400px) {
		.sec-header { gap: 8px; padding-right: 12px; padding-left: 12px; }
		.live-kind-tab { min-width: 40px; padding: 0 8px; }
		.live-kind-text { font-size: 10px; }
		.live-badge { padding: 6px 8px; }
		.live-badge-text { display: none; }
		.sec-sub { font-size: 9px; }
	}
</style>
