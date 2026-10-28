// PC 端把 Tawk 展开后的聊天窗改成右下角浮层。
//
// 背景：Tawk v4 的聊天窗被写死成 width:280px / height:100%（贴死右边、无圆角），
// 且后台没有任何选项能改展开后的尺寸，只能在前端覆盖。有三个坑：
// 1. 它的 iframe 没有 title、没有 src（用 srcdoc）、id 是随机串，靠属性选择器一个都匹配不到，
//    只能进 iframe 内部按 .tawk-max-container / .tawk-min-container 区分气泡和聊天窗
//    （srcdoc 同源，contentDocument 可读）；
// 2. 它每条尺寸都是内联 !important，外部样式表压不过，必须用 style.setProperty(..., 'important')；
// 3. 它每次 minimize/maximize 都整体重写 style 属性，一次性设置会被抹掉，必须挂 MutationObserver 复写。
//
// 注意：气泡、问候语和聊天窗共用同一个父容器，绝对不能动那个容器，否则会把气泡一起裁掉。
// 本工具只由 PC 入口调用，不影响移动端。
const PC_TAWK_FRAME_CLASS = 'pc-tawk-chat-frame'
const PC_TAWK_MAX_MARKER = '.tawk-max-container'
const PC_TAWK_MIN_MARKER = '.tawk-min-container'
const observedFrames = new WeakSet()
const observedContainers = new WeakSet()

function getPcTawkFrameMetrics() {
	return {
		width: Math.max(320, Math.min(400, window.innerWidth - 40)),
		height: Math.max(320, Math.min(620, window.innerHeight - 40))
	}
}

function setImportantStyle(frame, property, value) {
	if (
		frame.style.getPropertyValue(property) === value &&
		frame.style.getPropertyPriority(property) === 'important'
	) return
	frame.style.setProperty(property, value, 'important')
}

function enforcePcTawkFrame(frame) {
	const metrics = getPcTawkFrameMetrics()
	setImportantStyle(frame, 'position', 'fixed')
	setImportantStyle(frame, 'top', 'auto')
	setImportantStyle(frame, 'left', 'auto')
	setImportantStyle(frame, 'right', '20px')
	setImportantStyle(frame, 'bottom', '20px')
	setImportantStyle(frame, 'width', `${metrics.width}px`)
	setImportantStyle(frame, 'height', `${metrics.height}px`)
	setImportantStyle(frame, 'min-width', '0px')
	setImportantStyle(frame, 'min-height', '0px')
	setImportantStyle(frame, 'max-width', `${metrics.width}px`)
	setImportantStyle(frame, 'max-height', `${metrics.height}px`)
	setImportantStyle(frame, 'border-radius', '16px')
	// Tawk 自己写死了 box-shadow:none，想要投影只能一起覆盖
	setImportantStyle(frame, 'box-shadow', '0 12px 40px rgba(0, 0, 0, 0.18)')
	setImportantStyle(frame, 'transform', 'none')
}

function getFrameDocument(frame) {
	try {
		return frame.contentDocument || null
	} catch (error) {
		return null
	}
}

// Tawk 的容器是 body 下一个无 class 的 div，唯一稳定标记是里面那个 div#chat-bubble；
// 兜底：body 直接子 div 中装了两个以上 position:fixed iframe 的那个
function findPcTawkContainer() {
	const bubble = document.getElementById('chat-bubble')
	if (bubble && bubble.parentElement) return bubble.parentElement
	const candidates = Array.from(document.querySelectorAll('body > div'))
	for (let i = candidates.length - 1; i >= 0; i -= 1) {
		const div = candidates[i]
		const frames = div.querySelectorAll(':scope > iframe')
		if (frames.length >= 2) return div
	}
	return null
}

function findPcTawkChatFrame(container) {
	const frames = Array.from(container.querySelectorAll('iframe'))
	if (!frames.length) return null

	// 主判据：聊天窗内部有 .tawk-max-container，气泡内部是 .tawk-min-container
	const marked = frames.filter((frame) => {
		const doc = getFrameDocument(frame)
		return !!(doc && doc.querySelector(PC_TAWK_MAX_MARKER))
	})
	if (marked.length) return marked[0]

	// 兜底：内部还没渲染完时按内联样式 height:100% 挑，再不行取面积最大的
	const rest = frames.filter((frame) => {
		const doc = getFrameDocument(frame)
		return !(doc && doc.querySelector(PC_TAWK_MIN_MARKER))
	})
	const pool = rest.length ? rest : frames
	const byFullHeight = pool.find((frame) => /height:\s*100%/i.test(frame.getAttribute('style') || ''))
	if (byFullHeight) return byFullHeight
	return pool
		.slice()
		.sort((a, b) => {
			const aRect = a.getBoundingClientRect()
			const bRect = b.getBoundingClientRect()
			return (bRect.width * bRect.height) - (aRect.width * aRect.height)
		})[0] || null
}

function observePcTawkFrame(frame) {
	if (observedFrames.has(frame)) return
	observedFrames.add(frame)

	let scheduled = false
	// 这里刻意用宏任务而不是 requestAnimationFrame：标签页不在前台合成帧时 rAF 不触发，
	// Tawk 重写完样式后我们就补不回去了
	const scheduleEnforce = () => {
		if (scheduled) return
		scheduled = true
		window.setTimeout(() => {
			scheduled = false
			enforcePcTawkFrame(frame)
		}, 0)
	}

	const styleObserver = new MutationObserver(scheduleEnforce)
	styleObserver.observe(frame, { attributes: true, attributeFilter: ['style'] })
	window.addEventListener('resize', scheduleEnforce)
}

// Tawk 会在 switchWidget 之类的场景重建 iframe，容器上再挂一层监听重新绑定
function observePcTawkContainer(container) {
	if (observedContainers.has(container)) return
	observedContainers.add(container)
	const containerObserver = new MutationObserver(() => {
		window.setTimeout(markPcTawkChatFrame, 0)
	})
	containerObserver.observe(container, { childList: true })
}

function markPcTawkChatFrame() {
	if (typeof document === 'undefined') return false
	const container = findPcTawkContainer()
	if (!container) return false
	observePcTawkContainer(container)

	const frame = findPcTawkChatFrame(container)
	if (!frame) return false
	frame.classList.add(PC_TAWK_FRAME_CLASS)
	enforcePcTawkFrame(frame)
	observePcTawkFrame(frame)
	return true
}

// Tawk 的 iframe 是异步创建的，内部 UI 又要再晚一步才渲染出 .tawk-max-container，
// 所以先轮询一段时间兜住冷启动窗口期；命中后由 MutationObserver 长期维持。
// 可重复安全调用（observedFrames / observedContainers 去重）。
export function fitPcTawkWindow() {
	if (typeof window === 'undefined' || typeof document === 'undefined') return

	let attempts = 0
	const apply = () => {
		attempts += 1
		markPcTawkChatFrame()
		if (attempts >= 40) window.clearInterval(timer)
	}
	const timer = window.setInterval(apply, 100)
	apply()
}
