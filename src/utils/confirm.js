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
			background: rgba(0, 0, 0, 0.54);
			backdrop-filter: blur(10px);
			-webkit-backdrop-filter: blur(10px);
			transform: translateZ(0);
		}
		.app-confirm-card {
			width: min(82vw, 330px);
			box-sizing: border-box;
			overflow: visible;
			border-style: solid;
			border-width: 12px;
			border-color: transparent;
			border-radius: 0;
			border-image-source: url('/static/beijn/tanchuang.webp');
			border-image-slice: 12 fill;
			border-image-width: 12px;
			border-image-outset: 0;
			border-image-repeat: stretch;
			background-color: transparent;
			background-image: none;
			background-clip: padding-box;
			box-shadow: none;
			animation: appConfirmIn 220ms cubic-bezier(0.2, 0.92, 0.32, 1.12) both;
		}
		.app-confirm-card.is-leaving {
			animation: appConfirmOut 170ms ease-in both;
		}
		.app-confirm-body {
			padding: 24px 22px 20px;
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
			font-weight: 900;
			line-height: 1;
		}
		.app-confirm-icon.is-error {
			border: 1px solid rgba(var(--th-red-2-rgb), 0.45);
			background: rgba(var(--th-red-2-rgb), 0.16);
			color: var(--th-danger);
		}
		.app-confirm-title {
			color: rgba(var(--th-tx-bright-2-rgb), 0.96);
			font-size: 18px;
			font-weight: 900;
			line-height: 1.25;
			word-break: break-word;
		}
		.app-confirm-content {
			margin-top: 12px;
			color: rgba(var(--th-tx-rgb), 0.88);
			font-size: 14px;
			font-weight: 700;
			line-height: 1.55;
			word-break: break-word;
		}
		.app-confirm-actions {
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 10px;
			padding: 0 16px 16px;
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
			padding-left: 2px;
			padding-right: 2px;
			overflow: visible;
			border-style: solid;
			border-width: 8px 11px;
			border-color: transparent;
			border-radius: 0;
			border-image-source: url('/static/beijn/biankuang2.webp');
			border-image-slice: 8 fill;
			border-image-width: 8px 11px;
			border-image-outset: 0;
			border-image-repeat: stretch;
			background-color: #0a0a0a;
			background-image: none;
			background-clip: padding-box;
			box-shadow: none;
			color: #f6d98a;
			font-size: 15px;
			font-weight: 900;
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
		}
		.app-confirm-cancel,
		.app-confirm-confirm {
			color: #f6d98a;
			background: transparent;
			border-color: transparent;
			box-shadow: none;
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
