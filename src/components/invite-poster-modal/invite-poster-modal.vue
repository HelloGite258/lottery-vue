<template>
	<view v-if="visible" class="poster-modal-mask" @tap="close">
		<view class="poster-modal-panel" @tap.stop>
			<view class="poster-modal-head">
				<view>
					<text class="poster-modal-title">{{ labels.posterTitle }}</text>
					<text class="poster-modal-subtitle">{{ labels.posterSubtitle }}</text>
				</view>
				<text class="poster-count">{{ activeIndex + 1 }}/{{ templates.length }}</text>
			</view>

			<swiper
				class="poster-swiper"
				:current="activeIndex"
				:circular="templates.length > 1"
				@change="handleSwiperChange"
			>
				<swiper-item v-for="(template, index) in templates" :key="template.key">
					<view class="poster-slide">
						<view class="poster-canvas-shell">
							<canvas
								:id="canvasId(index)"
								:canvas-id="canvasId(index)"
								class="poster-render-canvas"
								:width="canvasWidth"
								:height="canvasHeight"
								:style="{ transform: `scale(${previewScale})` }"
							></canvas>
							<image
								v-if="posterPaths[index]"
								class="poster-preview-image"
								:src="posterPaths[index]"
								mode="aspectFit"
							></image>
							<view v-if="generating[index]" class="poster-loading">
								<view class="poster-spinner"></view>
								<text>{{ labels.generating }}</text>
							</view>
							<view v-else-if="errors[index]" class="poster-error">
								<uni-icons type="info" size="25" color="var(--th-gold-deep-2)"></uni-icons>
								<text>{{ errors[index] }}</text>
								<button class="poster-retry-btn" @tap="generatePoster(index, true)">
									{{ labels.retry }}
								</button>
							</view>
						</view>
					</view>
				</swiper-item>
			</swiper>

			<view v-if="templates.length > 1" class="poster-dots">
				<view
					v-for="(_, index) in templates"
					:key="index"
					:class="['poster-dot', { active: activeIndex === index }]"
				></view>
			</view>

			<view class="poster-actions">
				<button
					class="poster-action-btn primary"
					:disabled="actionLoading || !activePosterPath"
					@tap="savePoster"
				>
					<uni-icons type="download" size="18" color="#07140d"></uni-icons>
					<text>{{ labels.save }}</text>
				</button>
				<button
					class="poster-action-btn secondary"
					:disabled="actionLoading || !activePosterPath"
					@tap="sharePoster"
				>
					<uni-icons type="redo" size="22" color="var(--th-gold-deep-2)"></uni-icons>
<!--					<text>{{ labels.share }}</text>-->
				</button>
			</view>
		</view>

		<button class="poster-floating-close" @tap.stop="close">
			<uni-icons type="closeempty" size="26" color="var(--th-tx-strong)"></uni-icons>
		</button>
	</view>
</template>

<script>
	import QRCode from 'qrcode'
	import siteConfig from '@/config/site.js'

	const DESIGN_WIDTH = 250
	const DESIGN_HEIGHT = 450
	const EXPORT_SCALE = 3
	const POSTER_ASSET_CACHE_KEY = Date.now()

	export default {
		name: 'InvitePosterModal',
		props: {
			visible: {
				type: Boolean,
				default: false
			},
			inviteLink: {
				type: String,
				default: ''
			},
			labels: {
				type: Object,
				default: () => ({})
			}
		},
		emits: ['close'],
		data() {
			return {
				canvasWidth: DESIGN_WIDTH * EXPORT_SCALE,
				canvasHeight: DESIGN_HEIGHT * EXPORT_SCALE,
				previewScale: 1 / EXPORT_SCALE,
				activeIndex: 0,
				generating: {},
				errors: {},
				posterPaths: {},
				actionLoading: false,
				renderVersion: 0,
				templates: [
					{
						key: 'poster-1',
						background: '/static/invite/invitePoster6.webp',
						copy: {
							titleLines: [
								{ text: '¡TU SUERTE', color: '#ffffff', y: 30, size: 22 },
								{ text: 'EMPIEZA AQUÍ!', color: '#f5c451', y: 52, size: 22 }
							],
							subtitleLines: [
								{ text: 'Juega TRIS y gana en grande', y: 74 }
							],
							subtitleSize: 10,
							subtitleMinSize: 8,
							qrHint: 'ESCANEA Y JUEGA AHORA',
							qrHintY: 258,
							qrHintSize: 12,
							qrHintMinSize: 10,
							accentColor: '#f5c451'
						},
						// 画布 250×450：大二维码居中落在光台上方
						qr: { backgroundX: 76, backgroundY: 274, backgroundSize: 98, x: 81, y: 279, size: 88 },
						bottomLogo: { x: 70, y: 388, width: 110, height: 20 }
					}
				]
			}
		},
		computed: {
			activePosterPath() {
				return this.posterPaths[this.activeIndex] || ''
			}
		},
		watch: {
			visible(value) {
				if (!value) return
				this.setPosterPath(this.activeIndex, '')
				this.$nextTick(() => {
					setTimeout(() => this.generatePoster(this.activeIndex, true), 60)
				})
			},
			inviteLink(value, previous) {
				if (!value || value === previous) return
				this.posterPaths = {}
				this.errors = {}
				this.renderVersion += 1
				if (this.visible) {
					this.$nextTick(() => this.generatePoster(this.activeIndex, true))
				}
			}
		},
		methods: {
			canvasId(index) {
				return `invite-poster-canvas-${index}`
			},
			posterFileName(index = this.activeIndex) {
				const template = this.templates[index] || {}
				const titleLines = template.copy && Array.isArray(template.copy.titleLines)
					? template.copy.titleLines
					: []
				const title = titleLines
					.map((line) => line && line.text)
					.filter(Boolean)
					.join(' ')
					.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
					.replace(/\s+/g, ' ')
					.trim()
					.slice(0, 80)
				return `${title || `invite-poster-${index + 1}`}.png`
			},
			sx(value) {
				return value * (this.canvasWidth / DESIGN_WIDTH)
			},
			sy(value) {
				return value * (this.canvasHeight / DESIGN_HEIGHT)
			},
			setGenerating(index, value) {
				this.generating = { ...this.generating, [index]: value }
			},
			setError(index, value) {
				this.errors = { ...this.errors, [index]: value }
			},
			setPosterPath(index, value) {
				this.posterPaths = { ...this.posterPaths, [index]: value }
			},
			resolvePosterBackground(src) {
				if (!src) return src
				// #ifdef H5
				const separator = src.includes('?') ? '&' : '?'
				return `${src}${separator}poster_v=${POSTER_ASSET_CACHE_KEY}`
				// #endif
				// #ifndef H5
				return src
				// #endif
			},
			loadImage(src, required = true) {
				return new Promise((resolve, reject) => {
					if (!src) {
						if (required) reject(new Error(this.labels.imageLoadFail))
						else resolve(null)
						return
					}
					uni.getImageInfo({
						src,
						success: (image) => resolve({
							path: image.path || src,
							width: Number(image.width) || 0,
							height: Number(image.height) || 0
						}),
						fail: () => {
							if (required) reject(new Error(this.labels.imageLoadFail))
							else resolve(null)
						}
					})
				})
			},
			createQrMatrix() {
				return Promise.resolve().then(() => {
					if (!this.inviteLink) throw new Error(this.labels.qrGenerateFail)
					return QRCode.create(this.inviteLink, {
						errorCorrectionLevel: 'Q'
					}).modules
				})
			},
			async generatePoster(index, force = false) {
				if (!this.visible || this.generating[index]) return
				if (!force && this.posterPaths[index]) return
				const template = this.templates[index]
				if (!template) return

				const version = this.renderVersion
				this.setGenerating(index, true)
				this.setError(index, '')

				try {
					const [background, horizontalLogo, iconLogo, qrModules] = await Promise.all([
						this.loadImage(this.resolvePosterBackground(template.background), true),
						this.loadImage(siteConfig.logo, false),
						this.loadImage(siteConfig.logo_icon, false),
						this.createQrMatrix()
					])
					if (version !== this.renderVersion) return

					const context = uni.createCanvasContext(this.canvasId(index), this)
					this.drawBackground(context, background)
					this.drawTopCopy(context, template.copy)
					if (iconLogo && template.iconLogo) this.drawConfiguredImage(context, iconLogo, template.iconLogo)
					this.drawQrHint(context, template.copy)
					this.drawQrCode(context, qrModules, template.qr)
					if (horizontalLogo) this.drawConfiguredImage(context, horizontalLogo, template.bottomLogo)

					await this.commitCanvas(context)
					const filePath = await this.exportCanvas(index)
					if (version === this.renderVersion) this.setPosterPath(index, filePath)
				} catch (error) {
					this.setError(index, (error && error.message) || this.labels.generateFail)
				} finally {
					this.setGenerating(index, false)
				}
			},
			drawBackground(context, image) {
				const canvasW = this.canvasWidth
				const canvasH = this.canvasHeight
				const imgW = Number(image.width) || canvasW
				const imgH = Number(image.height) || canvasH
				// cover：等比铺满画布，居中裁切，避免拉伸变形
				const scale = Math.max(canvasW / imgW, canvasH / imgH)
				const drawW = imgW * scale
				const drawH = imgH * scale
				const drawX = (canvasW - drawW) / 2
				const drawY = (canvasH - drawH) / 2
				context.drawImage(image.path, drawX, drawY, drawW, drawH)
			},
			drawTopCopy(context, copy = {}) {
				const titleLines = Array.isArray(copy.titleLines) ? copy.titleLines : []
				const titleSize = Number(copy.titleSize) || 20
				const titleMinSize = Number(copy.titleMinSize) || 14
				const titleMaxWidth = Number(copy.titleMaxWidth) || 220
				titleLines.forEach((line) => {
					this.applyTextStyle(context, {
						size: this.fitFontSize(
							context,
							line.text,
							Number(line.size) || titleSize,
							Number(line.minSize) || titleMinSize,
							Number(line.maxWidth) || titleMaxWidth
						),
						color: line.color || '#ffffff',
						weight: '900',
						shadow: true
					})
					this.drawCenteredText(context, line.text, 125, line.y)
				})

				const subtitleLines = Array.isArray(copy.subtitleLines)
					? copy.subtitleLines
					: [{ text: copy.subtitle || '', y: 64 }]
				subtitleLines.forEach((line) => {
					this.applyTextStyle(context, {
						size: this.fitFontSize(
							context,
							line.text,
							Number(copy.subtitleSize) || 9,
							Number(copy.subtitleMinSize) || 7,
							Number(copy.subtitleMaxWidth) || 220
						),
						color: copy.subtitleColor || 'rgba(255,255,255,0.82)',
						weight: '800',
						shadow: true
					})
					this.drawCenteredText(context, line.text, 125, line.y)
				})
			},
			drawQrHint(context, copy = {}) {
				const text = copy.qrHint || 'ESCANEA Y JUEGA AHORA'
				const centerX = Number(copy.qrHintX) || 125
				const maxWidth = Number(copy.qrHintMaxWidth) || 220
				this.applyTextStyle(context, {
					size: this.fitFontSize(
						context,
						text,
						Number(copy.qrHintSize) || 10,
						Number(copy.qrHintMinSize) || 7,
						maxWidth
					),
					color: copy.accentColor || '#f5c451',
					weight: '900',
					shadow: !copy.qrHintGlow,
					glow: Boolean(copy.qrHintGlow)
				})
				if (Array.isArray(copy.qrHintGradient) && copy.qrHintGradient.length > 1) {
					const gradient = context.createLinearGradient(
						this.sx(centerX - maxWidth / 2),
						this.sy(copy.qrHintY || 310),
						this.sx(centerX + maxWidth / 2),
						this.sy(copy.qrHintY || 310)
					)
					const lastIndex = copy.qrHintGradient.length - 1
					copy.qrHintGradient.forEach((color, index) => {
						gradient.addColorStop(index / lastIndex, color)
					})
					context.setFillStyle(gradient)
				}
				this.drawCenteredText(context, text, centerX, copy.qrHintY || 310)
			},
			drawQrCode(context, modules, layout = {}) {
				if (typeof context.setShadow === 'function') {
					context.setShadow(0, 0, 0, 'transparent')
				}
				const backgroundX = this.sx(layout.backgroundX || 84)
				const backgroundY = this.sy(layout.backgroundY || 320)
				const backgroundWidth = this.sx(layout.backgroundSize || 83)
				const backgroundHeight = this.sy(layout.backgroundSize || 83)
				context.setFillStyle('#ffffff')
				context.fillRect(backgroundX, backgroundY, backgroundWidth, backgroundHeight)

				const qrX = this.sx(layout.x || 88)
				const qrY = this.sy(layout.y || 324)
				const qrSize = this.sx(layout.size || 75)
				const moduleCount = modules.size
				const cellSize = qrSize / moduleCount
				context.setFillStyle('#000000')

				for (let row = 0; row < moduleCount; row += 1) {
					for (let column = 0; column < moduleCount; column += 1) {
						if (!modules.get(row, column)) continue
						const left = Math.floor(qrX + column * cellSize)
						const top = Math.floor(qrY + row * cellSize)
						const right = Math.ceil(qrX + (column + 1) * cellSize)
						const bottom = Math.ceil(qrY + (row + 1) * cellSize)
						context.fillRect(left, top, right - left, bottom - top)
					}
				}
			},
			drawConfiguredImage(context, image, layout = {}) {
				this.drawContainedImage(
					context,
					image,
					layout.x || 0,
					layout.y || 0,
					layout.width || 0,
					layout.height || 0
				)
			},
			drawContainedImage(context, image, x, y, width, height) {
				if (!image.width || !image.height) return
				const boxWidth = this.sx(width)
				const boxHeight = this.sy(height)
				const ratio = Math.min(boxWidth / image.width, boxHeight / image.height)
				const drawWidth = image.width * ratio
				const drawHeight = image.height * ratio
				const drawX = this.sx(x) + (boxWidth - drawWidth) / 2
				const drawY = this.sy(y) + (boxHeight - drawHeight) / 2
				context.drawImage(image.path, drawX, drawY, drawWidth, drawHeight)
			},
			applyTextStyle(context, options = {}) {
				const size = this.sy(options.size || 10)
				context.setFontSize(size)
				context.setTextAlign('center')
				context.setTextBaseline('middle')
				context.setFillStyle(options.color || '#ffffff')
				context.font = `${options.weight || '700'} ${size}px Arial, sans-serif`
				if (typeof context.setShadow === 'function') {
					if (options.glow) context.setShadow(0, 0, this.sx(4), 'rgba(16,214,94,0.58)')
					else if (options.shadow) context.setShadow(0, this.sy(1), this.sx(2), 'rgba(0,0,0,0.78)')
					else context.setShadow(0, 0, 0, 'transparent')
				}
			},
			drawCenteredText(context, text, centerX, centerY) {
				context.fillText(text, this.sx(centerX), this.sy(centerY))
			},
			fitFontSize(context, text, preferred, minimum, maxWidth) {
				let size = preferred
				while (size > minimum) {
					context.setFontSize(this.sy(size))
					const measured = typeof context.measureText === 'function'
						? context.measureText(text).width
						: text.length * this.sx(size * 0.58)
					if (measured <= this.sx(maxWidth)) break
					size -= 0.5
				}
				return size
			},
			wrapText(context, text, maxWidth) {
				const words = String(text || '').split(/\s+/)
				const lines = []
				let line = ''
				words.forEach((word) => {
					const next = line ? `${line} ${word}` : word
					const width = context.measureText(next).width
					if (line && width > this.sx(maxWidth)) {
						lines.push(line)
						line = word
					} else {
						line = next
					}
				})
				if (line) lines.push(line)
				return lines
			},
			commitCanvas(context) {
				return new Promise((resolve) => {
					context.draw(false, () => setTimeout(resolve, 80))
				})
			},
			exportCanvas(index) {
				return new Promise((resolve, reject) => {
					uni.canvasToTempFilePath({
						canvasId: this.canvasId(index),
						x: 0,
						y: 0,
						width: this.canvasWidth,
						height: this.canvasHeight,
						destWidth: this.canvasWidth,
						destHeight: this.canvasHeight,
						fileType: 'png',
						quality: 1,
						success: (result) => resolve(result.tempFilePath),
						fail: () => reject(new Error(this.labels.exportFail))
					}, this)
				})
			},
			handleSwiperChange(event) {
				const index = Number(event.detail && event.detail.current) || 0
				this.activeIndex = index
				this.generatePoster(index)
			},
			async ensureActivePoster() {
				if (this.activePosterPath) return this.activePosterPath
				await this.generatePoster(this.activeIndex, true)
				return this.posterPaths[this.activeIndex] || ''
			},
			async savePoster() {
				this.actionLoading = true
				try {
					const filePath = await this.ensureActivePoster()
					if (!filePath) throw new Error(this.labels.generateFail)
					// #ifdef H5
					const anchor = document.createElement('a')
					anchor.href = filePath
					anchor.download = this.posterFileName()
					document.body.appendChild(anchor)
					anchor.click()
					document.body.removeChild(anchor)
					uni.showToast({ title: this.labels.saved, icon: 'success' })
					return
					// #endif
					await new Promise((resolve, reject) => {
						uni.saveImageToPhotosAlbum({
							filePath,
							success: resolve,
							fail: reject
						})
					})
					uni.showToast({ title: this.labels.saved, icon: 'success' })
				} catch (error) {
					this.showSaveFallback()
				} finally {
					this.actionLoading = false
				}
			},
			showSaveFallback() {
				uni.showModal({
					title: this.labels.saveFailTitle || this.labels.saveFail,
					content: this.labels.saveFallback || this.labels.saveFail,
					showCancel: false,
					confirmText: this.labels.saveFallbackConfirm,
					confirmColor: '#10d66b'
				})
			},
			async sharePoster() {
				this.actionLoading = true
				try {
					const filePath = await this.ensureActivePoster()
					if (!filePath) throw new Error(this.labels.generateFail)
					const shareText = [this.labels.shareMessage, this.inviteLink]
						.filter(Boolean)
						.join('\n\n')
					// #ifdef H5
					if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
						const response = await fetch(filePath)
						const blob = await response.blob()
						const file = new File([blob], this.posterFileName(), {
							type: 'image/png'
						})
						const shareData = {
								title: this.labels.posterTitle,
								text: shareText,
								url: this.inviteLink,
								files: [file]
							}
						if (!navigator.canShare || navigator.canShare(shareData)) {
							await navigator.share(shareData)
							return
						}
					}
					throw new Error(this.labels.shareUnsupported)
					// #endif
					await new Promise((resolve, reject) => {
						uni.share({
							provider: 'system',
							type: 0,
							title: this.labels.posterTitle,
							summary: shareText,
							href: this.inviteLink,
							imageUrl: filePath,
							success: resolve,
							fail: reject
						})
					})
				} catch (error) {
					uni.showToast({ title: (error && error.message) || this.labels.shareFail, icon: 'none' })
				} finally {
					this.actionLoading = false
				}
			},
			close() {
				if (this.actionLoading) return
				this.$emit('close')
			}
		}
	}
</script>

<style scoped>
	button {
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
	}

	button::after { display: none; }

	.poster-modal-mask {
		position: fixed;
		inset: 0;
		z-index: 120;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 20rpx 28rpx calc(env(safe-area-inset-bottom) + 20rpx);
		/* 不用主题绿 dk token：light 下会映成深绿；海报遮罩固定黑色半透明 */
		background: rgba(0, 0, 0, 0.72);
		backdrop-filter: blur(14rpx);
		animation: poster-mask-in 0.22s ease both;
	}

	.poster-modal-panel {
		--poster-w: min(68vw, calc((100vh - 280rpx) * 5 / 9), 320px);
		box-sizing: border-box;
		width: fit-content;
		max-width: calc(100vw - 56rpx);
		padding: 22rpx 20rpx 20rpx;
		border-style: solid;
		border-width: 12px;
		border-color: transparent;
		border-radius: 0;
		border-image-source: url('/static/beijn/chouti.webp');
		border-image-slice: 12 fill;
		border-image-width: 12px;
		border-image-outset: 0;
		border-image-repeat: stretch;
		background-color: transparent;
		background-image: none;
		background-clip: padding-box;
		box-shadow: none;
		animation: poster-panel-in 0.28s cubic-bezier(0.2, 0.8, 0.25, 1) both;
	}

	.poster-modal-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 20rpx;
		margin-bottom: 20rpx;
		padding: 0 4rpx;
	}

	.poster-modal-title,
	.poster-modal-subtitle {
		display: block;
	}

	.poster-modal-title {
		color: var(--th-tx-strong);
		font-size: 30rpx;
		font-weight: 950;
		line-height: 1.2;
	}

	.poster-modal-subtitle {
		margin-top: 5rpx;
		color: rgba(var(--th-tx-rgb), 0.5);
		font-size: 20rpx;
		font-weight: 700;
	}

	.poster-count {
		flex-shrink: 0;
		padding: 7rpx 14rpx;
		border: 1rpx solid rgba(var(--th-gold-deep-2-rgb), 0.26);
		border-radius: 999rpx;
		background: rgba(var(--th-gold-deep-2-rgb), 0.08);
		color: var(--th-gold-deep-2);
		font-size: 20rpx;
		font-weight: 900;
	}

	.poster-swiper {
		width: var(--poster-w);
		height: calc(var(--poster-w) * 9 / 5);
		max-width: 100%;
	}

	.poster-slide {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
	}

	.poster-canvas-shell {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		border-radius: 16rpx;
		background: rgba(0, 0, 0, 0.55);
		box-shadow: 0 18rpx 50rpx rgba(0, 0, 0, 0.46);
	}

	.poster-render-canvas {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 0;
		display: block;
		width: 750px;
		height: 1350px;
		max-width: none;
		max-height: none;
		transform-origin: left top;
		opacity: 0;
	}

	.poster-preview-image {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: block;
		width: 100%;
		height: 100%;
	}

	.poster-loading,
	.poster-error {
		position: absolute;
		inset: 0;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16rpx;
		padding: 32rpx;
		box-sizing: border-box;
		background: rgba(0, 0, 0, 0.72);
		color: rgba(255, 255, 255, 0.78);
		font-size: 22rpx;
		font-weight: 800;
		text-align: center;
	}

	.poster-spinner {
		width: 48rpx;
		height: 48rpx;
		border: 5rpx solid rgba(var(--th-accent-rgb), 0.16);
		border-top-color: var(--th-accent);
		border-radius: 50%;
		animation: poster-spin 0.7s linear infinite;
	}

	.poster-retry-btn {
		padding: 12rpx 24rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-gold-deep-2-rgb), 0.12);
		color: var(--th-gold-deep-2);
		font-size: 21rpx;
		font-weight: 900;
	}

	.poster-dots {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		margin-top: 18rpx;
	}

	.poster-dot {
		width: 10rpx;
		height: 10rpx;
		border-radius: 999rpx;
		background: rgba(var(--th-ink-rgb), 0.2);
		transition: width 0.2s ease, background 0.2s ease;
	}

	.poster-dot.active {
		width: 34rpx;
		background: var(--th-gold-deep-2);
	}

	.poster-actions {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.35fr);
		gap: 14rpx;
		margin-top: 22rpx;
	}

	.poster-action-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		height: 82rpx;
		border-radius: 17rpx;
		font-size: 25rpx;
		font-weight: 950;
	}

	.poster-action-btn.primary {
		background: linear-gradient(135deg, #f9df82, #e8ad28);
		color: #07140d;
		box-shadow: 0 10rpx 28rpx rgba(232, 173, 40, 0.24);
	}

	.poster-action-btn.secondary {
		border: 1rpx solid rgba(var(--th-gold-deep-2-rgb), 0.3);
		background: rgba(var(--th-gold-deep-2-rgb), 0.08);
		color: var(--th-gold-deep-2);
	}

	.poster-action-btn[disabled] {
		opacity: 0.42;
	}

	.poster-floating-close {
		position: static;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 76rpx;
		height: 76rpx;
		border: 1rpx solid rgba(var(--th-ink-rgb), 0.66);
		border-radius: 50%;
		background: rgba(var(--th-dk-0d1919-rgb), 0.88);
		box-shadow: 0 0 30rpx rgba(var(--th-accent-rgb), 0.24);
		flex-shrink: 0;
		margin-top: 22rpx;
	}

	@keyframes poster-spin {
		to { transform: rotate(360deg); }
	}

	@keyframes poster-mask-in {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	@keyframes poster-panel-in {
		from { opacity: 0; transform: translateY(24rpx) scale(0.97); }
		to { opacity: 1; transform: translateY(0) scale(1); }
	}

	@media (max-height: 760px) {
		.poster-modal-mask { padding-top: 12rpx; padding-bottom: calc(env(safe-area-inset-bottom) + 12rpx); }
		.poster-modal-panel {
			--poster-w: min(64vw, calc((100vh - 240rpx) * 5 / 9), 280px);
			padding-top: 16rpx;
		}
		.poster-modal-head { margin-bottom: 10rpx; }
		.poster-actions { margin-top: 12rpx; }
		.poster-floating-close { margin-top: 12rpx; }
	}

	@media (max-height: 640px) {
		.poster-modal-panel {
			--poster-w: min(58vw, calc((100vh - 210rpx) * 5 / 9), 240px);
		}
	}
</style>
