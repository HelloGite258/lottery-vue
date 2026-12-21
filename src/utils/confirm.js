let activeConfirm = null

function canUseDomConfirm() {
	return typeof document !== 'undefined' && typeof window !== 'undefined'
}

function ensureConfirmStyle() {
	if (!canUseDomConfirm() || document.getElementById('app-global-confirm-style')) return
	const style = document.createElement('style')
	style.id = 'app-global-confirm-style'
	style.textContent = `
		#app-global-confirm {
			position: fixed;
			inset: 0;
			z-index: 2147483646;
			display: flex;
			align-items: center;
			justify-content: center;
			padding: 24px;
			background: rgba(0, 0, 0, 0.66);
			backdrop-filter: blur(10px);
			-webkit-backdrop-filter: blur(10px);
			transform: translateZ(0);
		}
		/* 与首页/抽屉同材质：实心磨砂面 + 香槟金描边 + inset 顶部高光，不用图片花边 */
		.app-confirm-card {
			position: relative;
			width: min(84vw, 336px);
			box-sizing: border-box;
			overflow: hidden;
			border: 1px solid rgba(122, 138, 164, 0.22);
			border-radius: 20px;
			background-color: #0F1C32;
			background-image: radial-gradient(130% 130% at 15% 10%, #182C4D 0%, #0F1C32 100%);
			box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 24px 64px rgba(0, 0, 0, 0.55);
			animation: appConfirmIn 220ms cubic-bezier(0.2, 0.92, 0.32, 1.12) both;
		}
		/* 顶部金色高光线，和首页卡片同一种收边方式 */
		.app-confirm-card::before {
			content: '';
			position: absolute;
			top: 0;
			left: 14%;
			right: 14%;
			height: 1px;
			background: linear-gradient(90deg, transparent, rgba(233, 226, 210, 0.35), transparent);
		}
		.app-confirm-card.is-leaving {
			animation: appConfirmOut 170ms ease-in both;
		}
		.app-confirm-body {
			padding: 28px 22px 22px;
			text-align: center;
		}
		.app-confirm-title-row {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 8px;
		}
		.app-confirm-icon {
			display: flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			width: 22px;
			height: 22px;
			border-radius: 50%;
			font-size: 12px;
			font-weight: 800;
			line-height: 1;
		}
		.app-confirm-icon.is-error {
			border: 1px solid rgba(223, 115, 119, 0.42);
			background: rgba(223, 115, 119, 0.14);
			color: #DB9799;
		}
		.app-confirm-title {
			color: #E9E2D2;
			font-size: 17px;
			font-weight: 800;
			line-height: 1.3;
			letter-spacing: 0.2px;
			word-break: break-word;
		}
		.app-confirm-content {
			margin-top: 10px;
			color: rgba(232, 232, 235, 0.68);
			font-size: 13.5px;
			font-weight: 500;
			line-height: 1.6;
			word-break: break-word;
		}
		.app-confirm-actions {
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 10px;
			padding: 0 18px 18px;
		}
		.app-confirm-actions.is-single {
			grid-template-columns: 1fr;
		}
		.app-confirm-btn {
			display: flex;
			align-items: center;
			justify-content: center;
			text-align: center;
			line-height: 1.2;
			box-sizing: border-box;
			min-height: 44px;
			padding: 0 6px;
			overflow: visible;
			border: 1px solid rgba(255, 255, 255, 0.12);
			border-radius: 10px;
			background: rgba(255, 255, 255, 0.04);
			background-clip: padding-box;
			color: #94A1B6;
			font-size: 14px;
			font-weight: 600;
			cursor: pointer;
			user-select: none;
			transition: transform 140ms ease, opacity 140ms ease;
		}
		.app-confirm-btn span {
			display: block;
			width: 100%;
			text-align: center;
			line-height: 1.2;
		}
		.app-confirm-btn:active {
			transform: scale(0.98);
			opacity: 0.9;
		}
		/* 主按钮 = 首页登录/注册那颗金渐变；次按钮 = 玻璃底香槟字 */
		.app-confirm-confirm {
			border-color: rgba(233, 226, 210, 0.35);
			background: linear-gradient(135deg, #93A0B5 0%, #5B697F 100%);
			color: #121213;
			font-weight: 700;
			box-shadow: 0 2px 10px rgba(91, 105, 127, 0.25);
		}
		@keyframes appConfirmIn {
			0% { opacity: 0; transform: translateY(18px) scale(0.94); }
			100% { opacity: 1; transform: translateY(0) scale(1); }
		}
		@keyframes appConfirmOut {
			0% { opacity: 1; transform: translateY(0) scale(1); }
			100% { opacity: 0; transform: translateY(10px) scale(0.96); }
		}
	`
	document.head.appendChild(style)
}

function removeActiveConfirm() {
	if (activeConfirm && activeConfirm.parentNode) {
		activeConfirm.parentNode.removeChild(activeConfirm)
	}
	activeConfirm = null
}

function callModalCallback(options, result) {
	if (options && typeof options.success === 'function') options.success(result)
	if (options && typeof options.complete === 'function') options.complete(result)
}

export function showConfirm(options = {}) {
	if (!canUseDomConfirm()) {
		if (typeof uni !== 'undefined' && uni.$nativeShowModal) {
			return uni.$nativeShowModal(options)
		}
		return null
	}
	ensureConfirmStyle()
	removeActiveConfirm()

	const host = document.createElement('div')
	host.id = 'app-global-confirm'
	const card = document.createElement('div')
	card.className = 'app-confirm-card'
	// 不传 confirmColor 时走 CSS 默认 var(--th-accent)（浅色主题=深绿），不再写死旧亮绿
	if (options.confirmColor) {
		card.style.setProperty('--app-confirm-color', options.confirmColor)
	}

	const body = document.createElement('div')
	body.className = 'app-confirm-body'
	const title = document.createElement('div')
	title.className = 'app-confirm-title'
	title.textContent = options.title || ''
	// 可选状态图标（如余额不足的红叉），显示在标题左侧
	const titleRow = document.createElement('div')
	titleRow.className = 'app-confirm-title-row'
	if (options.icon === 'error') {
		const icon = document.createElement('div')
		icon.className = 'app-confirm-icon is-error'
		icon.textContent = '✕'
		titleRow.appendChild(icon)
	}
	titleRow.appendChild(title)
	const content = document.createElement('div')
	content.className = 'app-confirm-content'
	content.textContent = options.content || ''
	body.appendChild(titleRow)
	if (options.content) body.appendChild(content)

	const actions = document.createElement('div')
	actions.className = 'app-confirm-actions'
	const cancel = document.createElement('div')
	cancel.className = 'app-confirm-btn app-confirm-cancel'
	const cancelLabel = document.createElement('span')
	cancelLabel.textContent = options.cancelText || 'Cancel'
	cancel.appendChild(cancelLabel)
	const confirm = document.createElement('div')
	confirm.className = 'app-confirm-btn app-confirm-confirm'
	const confirmLabel = document.createElement('span')
	confirmLabel.textContent = options.confirmText || 'OK'
	confirm.appendChild(confirmLabel)

	function close(result) {
		card.classList.add('is-leaving')
		setTimeout(removeActiveConfirm, 180)
		callModalCallback(options, result)
	}

	cancel.addEventListener('click', () => close({ confirm: false, cancel: true }))
	confirm.addEventListener('click', () => close({ confirm: true, cancel: false }))
	if (options.showCancel !== false) {
		actions.appendChild(cancel)
	} else {
		actions.classList.add('is-single')
	}
	actions.appendChild(confirm)
	card.appendChild(body)
	card.appendChild(actions)
	host.appendChild(card)
	document.body.appendChild(host)
	activeConfirm = host
	return host
}

export function installConfirm(VueOrApp) {
	if (!VueOrApp) return
	if (VueOrApp.prototype) {
		VueOrApp.prototype.$confirm = showConfirm
	} else if (VueOrApp.config && VueOrApp.config.globalProperties) {
		VueOrApp.config.globalProperties.$confirm = showConfirm
	}

	if (typeof uni !== 'undefined' && !uni.__appConfirmPatched) {
		const nativeShowModal = uni.showModal
		uni.__appConfirmPatched = true
		uni.$nativeShowModal = nativeShowModal
		uni.showModal = function appShowModal(options = {}) {
			if (options && options.native === true && typeof nativeShowModal === 'function') {
				return nativeShowModal.call(uni, options)
			}
			return showConfirm(options)
		}
	}
}
