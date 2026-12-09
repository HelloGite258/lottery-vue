<template>
	<view v-if="visible" class="pis-mask" @tap="onMaskTap">
		<view class="pis-panel" @tap.stop>
			<view class="pis-close" @tap.stop="close" aria-label="close">
				<svg class="pis-close-svg" viewBox="0 0 24 24" aria-hidden="true">
					<path d="M6.5 6.5 17.5 17.5"></path>
					<path d="M17.5 6.5 6.5 17.5"></path>
				</svg>
			</view>

			<text class="pis-title">{{ $t('home.pwaInstall.guideTitle', { site: siteName }) }}</text>

			<!-- App 内置浏览器装不了，只提示换浏览器 -->
			<template v-if="blocked">
				<view class="pis-blocked">
					<view class="pis-blocked-icon">
						<svg class="pis-blocked-svg" viewBox="0 0 24 24" aria-hidden="true">
							<circle cx="12" cy="12" r="9"></circle>
							<path d="M12 7.6v5.2"></path>
							<path d="M12 16.4h.01"></path>
						</svg>
					</view>
					<text class="pis-blocked-text">{{ blockTip }}</text>
				</view>
				<view class="pis-foot">
					<view class="pis-btn is-primary is-full" @tap.stop="close">
						<text>{{ $t('home.pwaInstall.gotIt') }}</text>
					</view>
				</view>
			</template>

			<template v-else>
				<text class="pis-step-label">{{ $t('home.pwaInstall.stepOf', { n: stepIndex + 1, total: steps.length }) }}</text>

				<!-- 插图：模拟浏览器界面，和右侧文字一一对应 -->
				<view class="pis-stage">
					<!-- ① Safari 底部分享栏：只留地址栏 + 工具栏，把「分享」按钮做成唯一焦点 -->
					<view v-if="current.mock === 'iosShare'" class="mk-safari is-share">
						<view class="mk-url">
							<svg class="mk-lock" viewBox="0 0 24 24" aria-hidden="true">
								<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"></rect>
								<path d="M8.4 10.5V8a3.6 3.6 0 0 1 7.2 0v2.5"></path>
							</svg>
							<text class="mk-url-text">{{ host }}</text>
						</view>
						<view class="mk-toolbar">
							<view class="mk-tool">
								<svg class="mk-tool-svg" viewBox="0 0 24 24" aria-hidden="true">
									<path d="M14.6 5.6 8.2 12l6.4 6.4"></path>
								</svg>
							</view>
							<view class="mk-tool">
								<svg class="mk-tool-svg" viewBox="0 0 24 24" aria-hidden="true">
									<path d="M4.6 5.6h6.2a2.6 2.6 0 0 1 2.6 2.6v10.2a2 2 0 0 0-2-2H4.6z"></path>
									<path d="M19.4 5.6h-6.2a2.6 2.6 0 0 0-2.6 2.6v10.2a2 2 0 0 1 2-2h6.8z"></path>
								</svg>
							</view>
							<view class="mk-tool is-hot">
								<svg class="mk-tool-svg" viewBox="0 0 24 24" aria-hidden="true">
									<path d="M12 3.8v10.4"></path>
									<path d="M7.9 8.4 12 4.3l4.1 4.1"></path>
									<path d="M5.6 12.6v5.2a2 2 0 0 0 2 2h8.8a2 2 0 0 0 2-2v-5.2"></path>
								</svg>
							</view>
							<view class="mk-tool">
								<svg class="mk-tool-svg mk-tool-dots" viewBox="0 0 24 24" aria-hidden="true">
									<circle cx="6" cy="12" r="1.55" fill="#76828B"></circle>
									<circle cx="12" cy="12" r="1.55" fill="#76828B"></circle>
									<circle cx="18" cy="12" r="1.55" fill="#76828B"></circle>
								</svg>
							</view>
						</view>
					</view>

					<!-- ② Android / 桌面：菜单或地址栏入口 -->
					<view v-else-if="current.mock === 'androidMenu'" class="mk-safari">
						<view class="mk-url mk-url--menu">
							<svg class="mk-lock" viewBox="0 0 24 24" aria-hidden="true">
								<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"></rect>
								<path d="M8.4 10.5V8a3.6 3.6 0 0 1 7.2 0v2.5"></path>
							</svg>
							<text class="mk-url-text">{{ host }}</text>
							<view class="mk-dots">
								<text class="mk-dot"></text>
								<text class="mk-dot"></text>
								<text class="mk-dot"></text>
							</view>
						</view>
						<view class="mk-app">
							<image class="mk-app-icon" :src="siteLogo" mode="aspectFit"></image>
							<text class="mk-app-name">{{ siteName }}</text>
						</view>
						<view class="mk-menu">
							<view class="mk-menu-row">
								<view class="mk-menu-sq"></view>
								<view class="mk-menu-bar"></view>
							</view>
							<view class="mk-menu-row">
								<view class="mk-menu-sq"></view>
								<view class="mk-menu-bar"></view>
							</view>
							<view class="mk-menu-row is-hot">
								<view class="mk-plus">
									<svg class="mk-plus-svg" viewBox="0 0 24 24" aria-hidden="true">
										<path d="M12 6.4v11.2"></path>
										<path d="M6.4 12h11.2"></path>
									</svg>
								</view>
								<text class="mk-menu-text">{{ $t('home.pwaInstall.mockAddRow') }}</text>
							</view>
						</view>
					</view>

					<view v-else-if="current.mock === 'desktopInstall'" class="mk-safari">
						<view class="mk-url mk-url--desk">
							<svg class="mk-lock" viewBox="0 0 24 24" aria-hidden="true">
								<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"></rect>
								<path d="M8.4 10.5V8a3.6 3.6 0 0 1 7.2 0v2.5"></path>
							</svg>
							<text class="mk-url-text">{{ host }}</text>
							<view class="mk-install-badge">
								<svg class="mk-install-svg" viewBox="0 0 24 24" aria-hidden="true">
									<path d="M12 4.6v8.6"></path>
									<path d="M8.6 9.8 12 13.2l3.4-3.4"></path>
									<path d="M5.6 15.4v2.2a1.8 1.8 0 0 0 1.8 1.8h9.2a1.8 1.8 0 0 0 1.8-1.8v-2.2"></path>
								</svg>
							</view>
						</view>
						<view class="mk-app">
							<image class="mk-app-icon" :src="siteLogo" mode="aspectFit"></image>
							<text class="mk-app-name">{{ siteName }}</text>
						</view>
					</view>

					<!-- 桌面：安装完成后从开始菜单/桌面启动 -->
					<view v-else-if="current.mock === 'deskLaunch'" class="mk-launch">
						<view class="mk-launch-row">
							<view class="mk-launch-tile is-hot">
								<image class="mk-app-icon mk-app-icon--tile" :src="siteLogo" mode="aspectFit"></image>
								<view class="mk-launch-badge">
									<svg class="mk-launch-check" viewBox="0 0 24 24" aria-hidden="true">
										<path d="M5.6 12.4 9.8 16.6 18.4 8"></path>
									</svg>
								</view>
							</view>
							<view class="mk-launch-tile">
								<svg class="mk-launch-svg" viewBox="0 0 24 24" aria-hidden="true">
									<path d="M3.8 7.6h5.6l1.8 2.2h8.9v8.4a1.6 1.6 0 0 1-1.6 1.6H5.4a1.6 1.6 0 0 1-1.6-1.6z"></path>
								</svg>
							</view>
							<view class="mk-launch-tile">
								<svg class="mk-launch-svg" viewBox="0 0 24 24" aria-hidden="true">
									<circle cx="12" cy="12" r="8.2"></circle>
									<path d="M3.8 12h16.4"></path>
									<path d="M12 3.8c2.3 2.4 2.3 14 0 16.4-2.3-2.4-2.3-14 0-16.4"></path>
								</svg>
							</view>
							<view class="mk-launch-tile">
								<svg class="mk-launch-svg" viewBox="0 0 24 24" aria-hidden="true">
									<path d="M5.4 7 10 12l-4.6 5"></path>
									<path d="M12.4 17h6.2"></path>
								</svg>
							</view>
						</view>
					</view>

					<!-- ③ 选择「添加到主屏幕」 -->
					<view v-else-if="current.mock === 'addHome'" class="mk-addhome">
						<view class="mk-sheet-head">
							<image class="mk-app-icon mk-app-icon--sm" :src="siteLogo" mode="aspectFit"></image>
							<text class="mk-sheet-name">{{ siteName }}</text>
						</view>
						<view class="mk-sheet-icons">
							<view class="mk-round"></view>
							<view class="mk-round"></view>
							<view class="mk-round"></view>
							<view class="mk-round"></view>
						</view>
						<view class="mk-sheet-row">
							<view class="mk-plus is-box">
								<svg class="mk-plus-svg" viewBox="0 0 24 24" aria-hidden="true">
									<path d="M12 6.4v11.2"></path>
									<path d="M6.4 12h11.2"></path>
								</svg>
							</view>
							<text class="mk-menu-text">{{ $t('home.pwaInstall.mockAddRow') }}</text>
						</view>
						<view class="mk-sheet-more"></view>
					</view>

					<!-- ④ 确认弹窗 -->
					<view v-else class="mk-confirm">
						<view class="mk-confirm-head">
							<text class="mk-confirm-title">{{ mockHeader }}</text>
							<text class="mk-confirm-action">{{ mockAction }}</text>
						</view>
						<view class="mk-confirm-body">
							<image class="mk-app-icon mk-app-icon--md" :src="siteLogo" mode="aspectFit"></image>
							<text class="mk-app-name">{{ siteName }}</text>
						</view>
						<view class="mk-confirm-row">
							<text class="mk-confirm-text">{{ $t('home.pwaInstall.mockWebApp') }}</text>
							<view class="mk-switch">
								<view class="mk-switch-knob"></view>
							</view>
						</view>
					</view>
				</view>

				<text class="pis-step-title">{{ current.title }}</text>
				<text class="pis-step-desc">{{ current.desc }}</text>

				<view class="pis-dots">
					<text
						v-for="(item, index) in steps"
						:key="`pwa-dot-${index}`"
						:class="['pis-dot', { 'is-active': index === stepIndex }]"
					></text>
				</view>

				<text class="pis-note">{{ noteText }}</text>

				<view class="pis-foot">
					<view v-if="stepIndex > 0" class="pis-btn is-ghost" @tap.stop="prev">
						<text class="pis-btn-arrow">←</text>
						<text>{{ $t('home.pwaInstall.prevStep') }}</text>
					</view>
					<view :class="['pis-btn', 'is-primary', { 'is-full': stepIndex === 0 }]" @tap.stop="next">
						<text>{{ isLast ? $t('home.pwaInstall.finish') : $t('home.pwaInstall.nextStep') }}</text>
						<text v-if="!isLast" class="pis-btn-arrow">→</text>
					</view>
				</view>
			</template>
		</view>
	</view>
</template>

<script>
	import siteConfig from '@/config/site.js'

	export default {
		name: 'PwaInstallSteps',
		props: {
			visible: {
				type: Boolean,
				default: false
			},
			mode: {
				type: String,
				default: 'iosSafari'
			}
		},
		data() {
			return {
				stepIndex: 0
			}
		},
		computed: {
			siteName() {
				return siteConfig.name || 'OROV'
			},
			siteLogo() {
				return siteConfig.logo || siteConfig.logo_icon
			},
			host() {
				// 示例地址直接取当前域名：写死品牌域名的话，换站后这里会一直显示旧域名
				// #ifdef H5
				try {
					return window.location.host || ''
				} catch (error) {
					return ''
				}
				// #endif
				return ''
			},
			blocked() {
				return this.mode === 'iosInApp' || this.mode === 'androidInApp'
			},
			blockTip() {
				return this.mode === 'iosInApp'
					? this.$t('home.pwaInstall.openInSafari')
					: this.$t('home.pwaInstall.openInBrowser')
			},
			isDesktop() {
				return this.mode === 'desktop'
			},
			mockHeader() {
				return this.$t('home.pwaInstall.mockAddHeader')
			},
			mockAction() {
				return this.$t('home.pwaInstall.mockAddAction')
			},
			steps() {
				// 三步固定为：底部分享栏 → 添加到主屏幕 → 确认弹窗。
				// 不再按 iOS / 安卓 / 桌面分叉：三端看到的图一致，用户照着点就行；
				// 桌面端真正的入口差异放在 note 里补一句（地址栏安装图标 / 浏览器菜单）。
				const t = (key) => this.$t(`home.pwaInstall.${key}`)
				return [
					{ mock: 'iosShare', title: t('iosS1Title'), desc: t('iosS1Desc') },
					{ mock: 'addHome', title: t('iosS2Title'), desc: t('iosS2Desc') },
					{ mock: 'confirm', title: t('iosS3Title'), desc: t('iosS3Desc') }
				]
			},
			current() {
				return this.steps[this.stepIndex] || { mock: 'iosShare', title: '', desc: '' }
			},
			isLast() {
				return this.stepIndex >= this.steps.length - 1
			},
			noteText() {
				if (this.isDesktop) return this.$t('home.pwaInstall.guideNoteDesk')
				if (this.mode === 'android') return this.$t('home.pwaInstall.guideNoteAndroid')
				// iOS 第三方浏览器可能没有「添加到主屏幕」，补一句换 Safari
				if (this.mode === 'iosOther') {
					return `${this.$t('home.pwaInstall.guideNote')} ${this.$t('home.pwaInstall.guideNoteIos')}`
				}
				return this.$t('home.pwaInstall.guideNote')
			}
		},
		watch: {
			visible(value) {
				if (value) this.stepIndex = 0
			}
		},
		methods: {
			next() {
				if (this.isLast) {
					this.close()
					return
				}
				this.stepIndex = Math.min(this.stepIndex + 1, this.steps.length - 1)
			},
			prev() {
				this.stepIndex = Math.max(this.stepIndex - 1, 0)
			},
			close() {
				this.$emit('close')
			},
			onMaskTap() {
				// 步骤页误触遮罩不关闭，免得用户读到一半被关掉；只在内置浏览器提示页允许点掉
				if (this.blocked) this.close()
			}
		}
	}
</script>

<style scoped>
	.pis-mask {
		position: fixed;
		inset: 0;
		z-index: 500;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 18px;
		background: rgba(6, 6, 8, 0.78);
		animation: pisMaskIn 180ms ease both;
	}

	.pis-panel {
		position: relative;
		width: 100%;
		max-width: 366px;
		max-height: 88vh;
		overflow-y: auto;
		box-sizing: border-box;
		padding: 20px 16px 16px;
		border: 1px solid rgba(120, 171, 207, 0.18);
		border-radius: 20px;
		background-color: #141416;
		background-image: radial-gradient(120% 90% at 50% 0%, #181B1F 0%, #141416 58%);
		box-shadow: 0 24px 60px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.06);
		animation: pisPanelIn 220ms cubic-bezier(0.22, 0.72, 0.22, 1) both;
	}

	.pis-close {
		position: absolute;
		top: 10px;
		right: 10px;
		z-index: 2;
		width: 30px;
		height: 30px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 10px;
		background: rgba(255, 255, 255, 0.06);
	}

	.pis-close:active {
		background: rgba(255, 255, 255, 0.12);
	}

	.pis-close-svg {
		width: 13px;
		height: 13px;
		fill: none;
		stroke: rgba(219, 232, 235, 0.8);
		stroke-width: 2;
		stroke-linecap: round;
	}

	.pis-title {
		display: block;
		padding: 0 34px;
		box-sizing: border-box;
		color: #B4D6DD;
		font-size: 15px;
		font-weight: 800;
		line-height: 1.35;
		text-align: center;
	}

	.pis-step-label {
		display: block;
		margin-top: 6px;
		color: #4F85AB;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.2px;
		text-align: center;
	}

	/* 插图区：模拟浏览器，不用截图，跟随主题换色 */
	.pis-stage {
		margin-top: 12px;
		padding: 12px 12px 10px;
		box-sizing: border-box;
		border: 1px solid rgba(255, 255, 255, 0.05);
		border-radius: 14px;
		background: #0E0E10;
	}

	.mk-safari {
		display: flex;
		flex-direction: column;
		gap: 10px;
		/* 安卓菜单版比 Safari 版高，用最小高度而不是固定高度，否则内容会压到下方文案 */
		min-height: 168px;
		box-sizing: border-box;
		padding: 4px 2px 0;
	}

	.mk-url {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 5px;
		height: 26px;
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.05);
	}

	.mk-url--menu,
	.mk-url--desk {
		justify-content: flex-start;
		padding: 0 10px;
	}

	.mk-lock {
		width: 11px;
		height: 11px;
		fill: none;
		stroke: rgba(201, 227, 232, 0.5);
		stroke-width: 1.6;
		stroke-linejoin: round;
	}

	.mk-url-text {
		color: #76828B;
		font-size: 10.5px;
		line-height: 1;
		max-width: 150px;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.mk-dots {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin-left: auto;
	}

	.mk-dot {
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: rgba(201, 227, 232, 0.55);
	}

	.mk-install-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: auto;
		width: 22px;
		height: 22px;
		border-radius: 7px;
		border: 1px solid rgba(77, 149, 200, 0.5);
		background: rgba(77, 149, 200, 0.14);
	}

	.mk-install-svg {
		width: 13px;
		height: 13px;
		fill: none;
		stroke: #78D2E5;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.mk-app {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 7px;
	}

	.mk-app-icon {
		display: block;
		width: 50px;
		height: 50px;
		border-radius: 13px;
		background: rgba(255, 255, 255, 0.04);
	}

	.mk-app-icon--sm {
		width: 26px;
		height: 26px;
		border-radius: 8px;
	}

	.mk-app-icon--md {
		width: 44px;
		height: 44px;
		border-radius: 12px;
	}

	.mk-app-name {
		color: #C9E3E8;
		font-size: 10.5px;
		font-weight: 600;
		line-height: 1;
	}

	.mk-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-around;
		height: 58px;
		padding: 0 4px;
		box-sizing: border-box;
		border-radius: 13px;
		background: rgba(255, 255, 255, 0.04);
	}

	/* 第 1 步只有地址栏 + 工具栏，垂直居中，别让图上下一半都是空的 */
	.mk-safari.is-share {
		justify-content: center;
		gap: 14px;
	}

	.mk-tool {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 46px;
		height: 42px;
		border-radius: 11px;
	}

	.mk-tool-svg {
		width: 22px;
		height: 22px;
		fill: none;
		stroke: #76828B;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* 三个点用实心圆，不能跟着描边 */
	.mk-tool-svg.mk-tool-dots {
		stroke: none;
	}

	.mk-tool.is-hot {
		border: 1.5px solid rgba(77, 149, 200, 0.7);
		background: rgba(77, 149, 200, 0.16);
		box-shadow: 0 0 0 4px rgba(77, 149, 200, 0.09), 0 6px 14px rgba(0, 0, 0, 0.35);
	}

	.mk-tool.is-hot .mk-tool-svg {
		stroke: #78D2E5;
		stroke-width: 1.9;
	}

	/* 桌面版第 3 步：开始菜单里已经出现应用图标 */
	.mk-launch {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		min-height: 158px;
		box-sizing: border-box;
		padding: 12px 6px;
		border-radius: 11px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		background: rgba(255, 255, 255, 0.03);
	}

	.mk-launch-row {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
	}

	.mk-launch-tile {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 46px;
		height: 46px;
		border-radius: 12px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		background: rgba(255, 255, 255, 0.04);
	}

	.mk-launch-tile.is-hot {
		border-color: rgba(77, 149, 200, 0.55);
		background: rgba(77, 149, 200, 0.14);
		box-shadow: 0 6px 16px rgba(77, 149, 200, 0.14);
	}

	.mk-launch-svg {
		width: 19px;
		height: 19px;
		fill: none;
		stroke: rgba(201, 227, 232, 0.42);
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.mk-app-icon--tile {
		width: 28px;
		height: 28px;
		border-radius: 8px;
		background: transparent;
	}

	/* 已安装角标：压在应用图标右下角 */
	.mk-launch-badge {
		position: absolute;
		right: -4px;
		bottom: -4px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: linear-gradient(135deg, #5BA4D8, #357CAE);
		box-shadow: 0 0 0 2px #0E0E10;
	}

	.mk-launch-check {
		width: 9px;
		height: 9px;
		fill: none;
		stroke: #0D1014;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.mk-menu {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 8px 8px 6px;
		border-radius: 11px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		background: rgba(255, 255, 255, 0.03);
	}

	.mk-menu-row {
		display: flex;
		align-items: center;
		gap: 9px;
		height: 26px;
		padding: 0 8px;
		border-radius: 8px;
	}

	.mk-menu-row.is-hot {
		border: 1px solid rgba(77, 149, 200, 0.42);
		background: rgba(77, 149, 200, 0.1);
	}

	.mk-menu-sq {
		width: 16px;
		height: 16px;
		border-radius: 5px;
		background: rgba(255, 255, 255, 0.07);
	}

	.mk-menu-bar {
		width: 62%;
		height: 5px;
		border-radius: 3px;
		background: rgba(255, 255, 255, 0.07);
	}

	.mk-plus {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 6px;
		border: 1.5px solid rgba(77, 149, 200, 0.66);
		box-sizing: border-box;
	}

	.mk-plus-svg {
		width: 13px;
		height: 13px;
		fill: none;
		stroke: #78D2E5;
		stroke-width: 2;
		stroke-linecap: round;
	}

	.mk-menu-text {
		color: #C9E3E8;
		font-size: 11.5px;
		font-weight: 600;
		line-height: 1;
	}

	.mk-addhome {
		height: 168px;
		box-sizing: border-box;
		padding: 10px;
		display: flex;
		flex-direction: column;
		gap: 9px;
		border-radius: 11px;
		border: 1px solid rgba(255, 255, 255, 0.05);
		background: rgba(255, 255, 255, 0.03);
	}

	.mk-sheet-head {
		display: flex;
		align-items: center;
		gap: 9px;
	}

	.mk-sheet-name {
		color: #C9E3E8;
		font-size: 11.5px;
		font-weight: 600;
		line-height: 1;
	}

	.mk-sheet-icons {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 2px 6px;
	}

	.mk-round {
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.09);
	}

	.mk-sheet-row {
		display: flex;
		align-items: center;
		gap: 10px;
		height: 42px;
		padding: 0 11px;
		border-radius: 11px;
		border: 1.5px solid rgba(77, 149, 200, 0.62);
		background: rgba(77, 149, 200, 0.13);
		box-shadow: 0 4px 12px rgba(77, 149, 200, 0.08);
	}

	.mk-sheet-more {
		height: 6px;
		margin: 2px 6px 0;
		border-radius: 3px;
		background: rgba(255, 255, 255, 0.05);
	}

	.mk-confirm {
		height: 168px;
		box-sizing: border-box;
		padding: 10px 12px;
		display: flex;
		flex-direction: column;
		border-radius: 11px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		background: rgba(255, 255, 255, 0.035);
	}

	.mk-confirm-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: 9px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
	}

	.mk-confirm-title {
		color: #C9E3E8;
		font-size: 11px;
		font-weight: 600;
		line-height: 1;
	}

	.mk-confirm-action {
		padding: 5px 10px;
		border-radius: 8px;
		color: #0D1014;
		font-size: 11.5px;
		font-weight: 800;
		line-height: 1;
		background: linear-gradient(135deg, #5BA4D8, #357CAE);
	}

	.mk-confirm-body {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 7px;
	}

	.mk-confirm-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-top: 8px;
		border-top: 1px solid rgba(255, 255, 255, 0.05);
	}

	.mk-confirm-text {
		color: #9AAAB5;
		font-size: 11px;
		line-height: 1;
	}

	.mk-switch {
		position: relative;
		width: 32px;
		height: 19px;
		border-radius: 99px;
		background: linear-gradient(135deg, #5BA4D8, #357CAE);
	}

	.mk-switch-knob {
		position: absolute;
		top: 2px;
		right: 2px;
		width: 15px;
		height: 15px;
		border-radius: 50%;
		background: #DEF9FE;
	}

	.pis-step-title {
		display: block;
		margin-top: 14px;
		color: #B4D6DD;
		font-size: 14.5px;
		font-weight: 800;
		line-height: 1.35;
		text-align: center;
	}

	.pis-step-desc {
		display: block;
		margin-top: 6px;
		padding: 0 4px;
		color: #839099;
		font-size: 12px;
		line-height: 1.6;
		text-align: center;
	}

	.pis-dots {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		margin-top: 12px;
	}

	.pis-dot {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.16);
		transition: background 180ms ease, width 180ms ease;
	}

	.pis-dot.is-active {
		width: 14px;
		border-radius: 3px;
		background: #4D95C8;
	}

	.pis-note {
		display: block;
		margin-top: 12px;
		padding: 0 2px;
		color: #67747D;
		font-size: 11px;
		line-height: 1.65;
		text-align: center;
	}

	.pis-foot {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 14px;
	}

	.pis-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: 46px;
		padding: 0 14px;
		border-radius: 13px;
		font-size: 14px;
		font-weight: 800;
		box-sizing: border-box;
		white-space: nowrap;
	}

	.pis-btn:active {
		opacity: 0.86;
	}

	.pis-btn.is-primary {
		flex: 1;
		min-width: 0;
		background: linear-gradient(135deg, #5BA4D8 0%, #357CAE 100%);
		box-shadow: 0 10px 24px rgba(91, 164, 216, 0.18);
		color: #0C0E12;
	}

	.pis-btn.is-primary text {
		color: #0C0E12;
	}

	.pis-btn.is-ghost {
		flex: 0 0 auto;
		background: rgba(255, 255, 255, 0.06);
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	.pis-btn.is-ghost text {
		color: #9FBEC4;
	}

	.pis-btn.is-full {
		width: 100%;
	}

	.pis-btn-arrow {
		font-size: 13px;
		font-weight: 700;
	}

	.pis-blocked {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		margin-top: 16px;
		padding: 18px 14px;
		border-radius: 14px;
		border: 1px solid rgba(77, 149, 200, 0.24);
		background: rgba(77, 149, 200, 0.08);
	}

	.pis-blocked-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: rgba(77, 149, 200, 0.14);
	}

	.pis-blocked-svg {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: #78D2E5;
		stroke-width: 1.8;
		stroke-linecap: round;
	}

	.pis-blocked-text {
		color: #A3BEC4;
		font-size: 12.5px;
		line-height: 1.6;
		text-align: center;
	}

	@keyframes pisMaskIn {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	@keyframes pisPanelIn {
		from { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.98); }
		to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
	}
</style>
