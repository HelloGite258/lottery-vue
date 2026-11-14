export const TOAST_EVENT = '__app_toast_show__'

let domToastTimer = null
let domToastLeaveTimer = null

function normalizeToastOptions(options, type) {
	if (typeof options === 'string') {
		return {
			message: options,
			type
		}
	}
	return {
		...(options || {}),
		message: (options && (options.message || options.title)) || '',
		type: options && options.type ? options.type : type
	}
}

function canUseDomToast() {
	return typeof document !== 'undefined' && typeof window !== 'undefined'
}

function getToastIcon(type) {
	if (type === 'success') return '✓'
	if (type === 'error') return '×'
	return 'i'
}

function ensureDomToastStyle() {
	if (!canUseDomToast() || document.getElementById('app-global-toast-style')) return
	const style = document.createElement('style')
	style.id = 'app-global-toast-style'
	style.textContent = `
		#app-global-toast {
			position: fixed;
			left: 0;
			right: 0;
			top: calc(env(safe-area-inset-top, 0px) + 56px);
			z-index: 2147483647;
			display: flex;
			justify-content: center;
			pointer-events: none;
			transform: translateZ(0);
		}
		/* 配色对齐首页/抽屉：实心磨砂面 #131315 + 香槟金描边，不用 backdrop-filter */
		.app-global-toast-box {
			position: relative;
			display: flex;
			align-items: center;
			gap: 9px;
			max-width: 82vw;
			min-height: 40px;
			padding: 9px 15px 9px 13px;
			border: 1px solid rgba(212, 175, 115, 0.22);
			border-radius: 14px;
			background-color: #131315;
			background-image: radial-gradient(130% 130% at 15% 10%, #2B2B2F 0%, #131315 100%);
			box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 8px 20px rgba(0, 0, 0, 0.45);
			color: #F2EAD8;
			overflow: hidden;
			animation: appToastIn 260ms cubic-bezier(0.21,1.02,0.73,1) both;
		}
		.app-global-toast-box::before {
			content: '';
			position: absolute;
			left: 0;
			top: 9px;
			bottom: 9px;
			width: 3px;
			border-radius: 0 3px 3px 0;
			background: linear-gradient(180deg, #A88B5B, rgba(168, 139, 91, 0.35));
		}
		.app-global-toast-box.is-success::before {
			background: linear-gradient(180deg, #F3D78A, #A88B5B);
		}
		.app-global-toast-box.is-error::before {
			background: linear-gradient(180deg, #E88A8A, rgba(200, 90, 90, 0.45));
		}
		.app-global-toast-box.is-leaving { animation: appToastOut 220ms ease-in both; }
		.app-global-toast-icon {
			display: flex;
			align-items: center;
			justify-content: center;
			width: 21px;
			height: 21px;
			flex: 0 0 21px;
			border-radius: 50%;
			background: rgba(214, 197, 169, 0.12);
			color: #D6C5A9;
			font-size: 12px;
			font-weight: 800;
			line-height: 1;
		}
		.app-global-toast-box.is-success .app-global-toast-icon {
			background: rgba(232, 201, 106, 0.14);
			color: #F3D78A;
		}
		.app-global-toast-box.is-error .app-global-toast-icon {
			background: rgba(232, 106, 106, 0.14);
			color: #E88A8A;
		}
		.app-global-toast-text {
			font-size: 13px;
			font-weight: 600;
			line-height: 1.4;
			letter-spacing: 0.1px;
			word-break: break-word;
		}
		@keyframes appToastIn {
			0% { opacity: 0; transform: translateY(-14px) scale(0.94); }
			100% { opacity: 1; transform: translateY(0) scale(1); }
		}
		@keyframes appToastOut {
			0% { opacity: 1; transform: translateY(0) scale(1); }
			100% { opacity: 0; transform: translateY(-11px) scale(0.96); }
		}
	`
	document.head.appendChild(style)
}

function showDomToast(payload) {
	if (!canUseDomToast()) return false
	ensureDomToastStyle()
	if (domToastTimer) clearTimeout(domToastTimer)
	if (domToastLeaveTimer) clearTimeout(domToastLeaveTimer)

	let host = document.getElementById('app-global-toast')
	if (!host) {
		host = document.createElement('div')
		host.id = 'app-global-toast'
		document.body.appendChild(host)
	}

	const type = payload.type || 'info'
	host.innerHTML = `
		<div class="app-global-toast-box is-${type}">
			<div class="app-global-toast-icon">${getToastIcon(type)}</div>
			<div class="app-global-toast-text"></div>
		</div>
	`
	host.querySelector('.app-global-toast-text').textContent = payload.message || ''

	const duration = Number(payload.duration || 1600)
	domToastTimer = setTimeout(() => {
		const box = host.querySelector('.app-global-toast-box')
		if (box) box.classList.add('is-leaving')
		domToastLeaveTimer = setTimeout(() => {
			if (host && host.parentNode) host.parentNode.removeChild(host)
		}, 230)
	}, duration)
	return true
}

export function showToast(options = {}) {
	const payload = normalizeToastOptions(options, 'info')
	if (showDomToast(payload)) return
	uni.$emit(TOAST_EVENT, payload)
	if (uni.$nativeShowToast) {
		uni.$nativeShowToast({
			title: payload.message || '',
			icon: payload.type === 'success' ? 'success' : 'none',
			duration: payload.duration || 1600
		})
	}
}

showToast.success = function success(options) {
	showToast(normalizeToastOptions(options, 'success'))
}

showToast.error = function error(options) {
	showToast(normalizeToastOptions(options, 'error'))
}

showToast.info = function info(options) {
	showToast(normalizeToastOptions(options, 'info'))
}

export function installToast(VueOrApp) {
	if (!VueOrApp) return
	if (VueOrApp.prototype) {
		VueOrApp.prototype.$toast = showToast
	} else if (VueOrApp.config && VueOrApp.config.globalProperties) {
		VueOrApp.config.globalProperties.$toast = showToast
	}

	if (typeof uni !== 'undefined' && !uni.__appToastPatched) {
		const nativeShowToast = uni.showToast
		uni.__appToastPatched = true
		uni.$nativeShowToast = nativeShowToast
		uni.showToast = function appShowToast(options = {}) {
			if (options && options.native === true && typeof nativeShowToast === 'function') {
				return nativeShowToast.call(uni, options)
			}
			const icon = options && options.icon
			const type = icon === 'success' ? 'success' : icon === 'error' || icon === 'fail' ? 'error' : 'info'
			showToast({
				message: (options && (options.title || options.message)) || '',
				type,
				duration: (options && options.duration) || 1600
			})
			if (options && typeof options.success === 'function') options.success({})
			if (options && typeof options.complete === 'function') options.complete({})
		}
	}
}
