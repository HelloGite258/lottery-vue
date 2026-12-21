/**
 * 扭蛋机玻璃球 —— Canvas 2D 渲染器
 * ==========================================================================
 * 分工：
 *   · 球体本身逐帧画（内壁亮环 / 顶部压暗 / 球底青光 / 外沿紫光），
 *     因为摇奖时整台机器会 rotate，贴一层图片光影会跟着歪。
 *   · 球里的扭蛋用真球贴图（jiqi/6-9.webp），只在这里做落影、旋转、缩放、淡出。
 *     手绘蛋再精细也追不上渲染图的高光和奖品细节，这是"假"的根源。
 *   · 蛋是独立刚体：摇的时候互相挤、贴球壁滚、停下堆成小丘。
 *
 * 坐标系：以球心为原点、球半径为 1 的单位圆。绘制时统一乘 R。
 * 尺寸无关，390 / 320 宽都一样。
 * ==========================================================================
 */

const TAU = Math.PI * 2
/** 球仓里放多少颗：太满就没有"滚"的余地，13 颗刚好铺一层多一点 */
const BALL_COUNT = 13
/** 球壳内壁可占用半径：留 0.1 给玻璃厚度与高光，蛋不会贴到球壁上 */
const SHELL = 0.9
/**
 * 球仓下沿：托碗(jiqi/4)压在球高 63.6% 处，那以下被机身挡住。
 * 蛋堆到这条线就停，视觉上才像"堆在托盘里"，而不是滚进看不到的球底。
 */
const FLOOR = 0.32

/** 贴图没解码完时顶一两帧的纯色，取球体主色 */
const FALLBACK = ['#F23A40', '#D92127', '#ED4147', '#DA141B', '#E8559B', '#C8262C', '#7C5CF6']

/**
 * 真球贴图：static/home/touzhu/jiqi/6-9.webp
 * 240×240，球体正好铺满整幅（alpha 面积 79%，就是一个圆），
 * 所以 drawImage 直接铺到 2r×2r 的方框，球径和碰撞半径天然对齐。
 */
const SPRITES = [
	'/static/home/touzhu/jiqi/6.webp',
	'/static/home/touzhu/jiqi/7.webp',
	'/static/home/touzhu/jiqi/8.webp',
	'/static/home/touzhu/jiqi/9.webp'
]

let spriteImages = null

/** 惰性加载：模块顶层碰 Image 会在打包/SSR 阶段炸掉 */
function ensureSprites() {
	if (spriteImages || typeof Image === 'undefined') return
	spriteImages = SPRITES.map((src) => {
		const img = new Image()
		img.src = src
		return img
	})
}

/** 没解码完就返回 null，调用方画纯色圆兜底，绝不闪白块 */
function spriteReady(index) {
	if (!spriteImages || !spriteImages.length) return null
	const img = spriteImages[index % spriteImages.length]
	return img && img.complete && img.naturalWidth > 0 ? img : null
}

/** 固定种子：每次进页面构图一模一样，不会刷一次变一次 */
function seeded(seed) {
	let a = seed
	return () => {
		a |= 0
		a = (a + 0x6d2b79f5) | 0
		let t = Math.imul(a ^ (a >>> 15), 1 | a)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

/* ── 一颗扭蛋 ────────────────────────────────────────────────────────── */

function drawBall(ctx, b, R, ox, oy) {
	if (b.alpha <= 0.01) return
	// 模型坐标是相对球心的，加 ox/oy 才是画布绝对位置
	const px = ox + b.x * R
	const py = oy + b.y * R
	const rad = b.r * R * b.scale

	ctx.save()
	ctx.globalAlpha = b.alpha

	// 落影：压暗身下那颗球，堆叠关系才出来
	const shadow = ctx.createRadialGradient(px, py + rad * 0.32, rad * 0.42, px, py + rad * 0.32, rad * 1.16)
	shadow.addColorStop(0, 'rgba(9, 13, 20,0.5)')
	shadow.addColorStop(1, 'rgba(9, 13, 20,0)')
	ctx.fillStyle = shadow
	ctx.beginPath()
	ctx.arc(px, py + rad * 0.32, rad * 1.16, 0, TAU)
	ctx.fill()

	ctx.translate(px, py)
	ctx.rotate(b.rot)

	const img = spriteReady(b.sprite)
	if (img) {
		// 贴图满幅就是球，铺到 2r×2r 即可，不再叠任何高光（图里都有）
		ctx.drawImage(img, -rad, -rad, rad * 2, rad * 2)
	} else {
		ctx.beginPath()
		ctx.arc(0, 0, rad, 0, TAU)
		ctx.fillStyle = b.color
		ctx.fill()
	}
	ctx.restore()
}

/* ── 球体本身 ────────────────────────────────────────────────────────── */

class GachaGlobe {
	constructor(canvas) {
		this.canvas = canvas
		this.ctx = canvas.getContext('2d')
		this.w = 0
		this.h = 0
		this.R = 0
		this.balls = []
		this.gx = 0
		this.swirl = 0
		this.swirlT = 0
		this.shaking = false
		this.shakeAt = 0
		this.dropT = 0
		this.flying = null
		this.raf = 0
		this.last = 0
		this.lastDraw = 0
		this.still = 0
		this.dpr = 1
		this.dirty = true
	}

	/* ── 初始化 ── */
	mount() {
		ensureSprites()
		this.hookSprites()
		this.layout()
		this.resize()
		this.seed()
		this.relax()
		this.start()
	}

	/**
	 * 贴图是异步解码的：首帧大概率还没好，会先画兜底纯色圆。
	 * 每张图解码完就把画布标脏再重画一次，否则页面会一直停在纯色圆上。
	 */
	hookSprites() {
		if (!spriteImages) return
		for (const img of spriteImages) {
			if (img.complete) continue
			img.addEventListener(
				'load',
				() => {
					this.dirty = true
					this.start()
				},
				{ once: true }
			)
		}
	}

	/** 按固定随机种子撒蛋，再跑一遍物理让它自己落成小山 */
	seed() {
		const rand = seeded(20261122)
		const list = []
		for (let i = 0; i < BALL_COUNT; i++) {
			const r = 0.135 + rand() * 0.035
			// 先撒在球心周围的框里，后面的 relax 会挤成堆
			const a = rand() * TAU
			const d = rand() * 0.45
			list.push({
				x: Math.cos(a) * d,
				y: Math.sin(a) * d - 0.1,
				vx: 0,
				vy: 0,
				r,
				rot: (rand() - 0.5) * 2.2,
				spin: 0,
				color: FALLBACK[i % FALLBACK.length],
				sprite: i % SPRITES.length,
				// 每颗球固定的相位：摇奖时径向"呼吸"各走各的，球才不会挤成同心圆
				jit: rand() * TAU,
				scale: 1,
				alpha: 1
			})
		}
		this.balls = list
	}

	/** 静置收敛：用和运行时同一个物理步进跑 420 帧，落成的形状才和摇完一致 */
	relax() {
		for (let i = 0; i < 420; i++) this.step(1 / 60)
		for (const b of this.balls) {
			b.vx = 0
			b.vy = 0
			b.spin = 0
		}
		this.dirty = true
	}

	/* ── 物理 ── */
	step(dt) {
		const balls = this.balls
		// 摇奖时重力只减半：留点重量，球才会"抛起来再落下"，不会浮在半空
		const G = this.shaking ? 3 : 5.2
		// 速度上限：不夹住的话，一帧的位移会超过整个球径，蛋会直接穿墙飞出去
		const MAXV = this.shaking ? 2.4 : 1.9
		const swirl = this.swirl || 0

		for (const b of balls) {
			if (b.alpha <= 0.01) continue
			b.vy += G * dt
			b.vx += this.gx * dt
			if (swirl) {
				const d = Math.hypot(b.x, b.y) || 1e-6
				const tx = -b.y / d
				const ty = b.x / d
				// 切向推力：整堆球绕着球心环流，这才是"在球里转起来"
				b.vx += tx * swirl * dt
				b.vy += ty * swirl * dt
				// 径向：向内兜 + 每颗球自己的呼吸相位。
				// 只用固定向内力的话，球会整整齐齐贴成一圈，像离心机。
				const pull = 0.62 + Math.sin(this.swirlT * 3.4 + b.jit) * 0.42
				b.vx -= (b.x / d) * swirl * pull * dt
				b.vy -= (b.y / d) * swirl * pull * dt
				// 跟着公转走，贴图才会滚，不是平移
				b.spin += tx * swirl * dt * 1.8
			}
			const v = Math.hypot(b.vx, b.vy)
			if (v > MAXV) {
				const k = MAXV / v
				b.vx *= k
				b.vy *= k
			}
			b.x += b.vx * dt
			b.y += b.vy * dt
			b.rot += b.spin * dt
			b.vx *= 0.996
			b.vy *= 0.996
			b.spin *= 0.97
		}

		// 球壁：椭圆都不行，这里就是圆
		for (const b of balls) {
			if (b.alpha <= 0.01) continue
			const d = Math.hypot(b.x, b.y) || 1e-6
			const lim = SHELL - b.r
			if (d <= lim) continue
			const nx = b.x / d
			const ny = b.y / d
			b.x = nx * lim
			b.y = ny * lim
			const vn = b.vx * nx + b.vy * ny
			if (vn > 0) {
				b.vx -= 1.32 * vn * nx
				b.vy -= 1.32 * vn * ny
			}
			b.vx *= 0.9
			b.vy *= 0.9
			b.spin += (b.vx * 0.6) / Math.max(b.r, 0.1)
		}

		// 托盘：托碗以下被机身挡住，蛋堆到上沿就停（正在飞向洞口的那颗除外）
		for (const b of balls) {
			if (b.alpha <= 0.01) continue
			if (this.flying && this.flying.ball === b) continue
			// 摇奖时放开托盘：球要能绕过球底才转得起来，
			// 球底那一截被机身挡住，本来也看不见
			if (this.shaking) continue
			const lim = FLOOR - b.r
			if (b.y <= lim) continue
			b.y = lim
			if (b.vy > 0) b.vy *= -0.3
			b.vx *= 0.88
			b.spin += (b.vx * 0.4) / Math.max(b.r, 0.1)
		}

		// 两两碰撞：位移分离 + 法向冲量
		for (let i = 0; i < balls.length; i++) {
			const a = balls[i]
			if (a.alpha <= 0.01) continue
			for (let j = i + 1; j < balls.length; j++) {
				const b = balls[j]
				if (b.alpha <= 0.01) continue
				const dx = b.x - a.x
				const dy = b.y - a.y
				const d = Math.hypot(dx, dy) || 1e-6
				const min = a.r + b.r
				if (d >= min) continue
				const nx = dx / d
				const ny = dy / d
				const push = (min - d) * 0.58
				a.x -= nx * push
				a.y -= ny * push
				b.x += nx * push
				b.y += ny * push
				const va = a.vx * nx + a.vy * ny
				const vb = b.vx * nx + b.vy * ny
				if (va - vb > 0) {
					const imp = (va - vb) * 0.52
					a.vx -= imp * nx
					a.vy -= imp * ny
					b.vx += imp * nx
					b.vy += imp * ny
					a.spin -= imp * 0.8
					b.spin += imp * 0.8
				}
			}
		}
	}

	/* ── 摇奖搅动 ──
	 * 试过纯切向涡旋：球会被离心力甩到壁上、排成整齐一圈贴着球壁转，像离心机。
	 * 真实的扭蛋机是搅拌桨一下一下扫过去——球被抛起来、撞、落回去。
	 * 所以这里用"脉冲抛掷"当主力，弱涡旋只负责给一个大致方向。
	 * 抽成独立方法，是为了让离线页面能以固定 dt 复现同一套动作。 */
	stir(dt) {
		this.swirlT += dt
		this.swirl = 2.4 + Math.sin(this.swirlT * 2.6) * 1.4
		this.gx = Math.cos(this.swirlT * 9) * 2.2

		this.stirT = (this.stirT || 0) + dt
		if (this.stirT < 0.075) return
		this.stirT = 0
		const n = this.balls.length
		for (let k = 0; k < 4; k++) {
			const b = this.balls[(Math.random() * n) | 0]
			if (!b || b.alpha <= 0.01) continue
			const ang = Math.random() * TAU
			b.vx += Math.cos(ang) * (0.9 + Math.random() * 0.9)
			b.vy += Math.sin(ang) * (0.9 + Math.random() * 0.9) - 0.6
			b.spin += (Math.random() - 0.5) * 7
		}
	}

	/* ── 尺寸 ── */
	layout() {
		const parent = this.canvas.parentElement
		const w = (parent && parent.clientWidth) || 260
		this.w = w
		this.h = w
		this.R = w * 0.5
	}

	resize() {
		// dpr 存下来：每次 draw 自己重设变换，不依赖上一次留下的 ctx 状态
		this.dpr = Math.min(window.devicePixelRatio || 1, 2.5)
		this.canvas.width = Math.round(this.w * this.dpr)
		this.canvas.height = Math.round(this.h * this.dpr)
		this.dirty = true
	}

	/* ── 循环 ── */
	start() {
		if (this.raf) return
		this.last = 0
		this.raf = requestAnimationFrame((ts) => this.tick(ts))
	}

	stop() {
		if (this.raf) cancelAnimationFrame(this.raf)
		this.raf = 0
	}

	tick(ts) {
		const dt = this.last ? Math.min(0.034, (ts - this.last) / 1000) : 1 / 60
		this.last = ts

		let busy = false

		if (this.shaking) {
			// 摇奖：脉冲抛掷 + 弱涡旋，球在球仓里翻腾（细节见 stir()）
			this.stir(dt)
			busy = true
		} else {
			this.gx *= 0.86
			this.swirl *= 0.86
		}

		// 中奖那颗往洞口滑：位置 + 缩放 + 淡出
		if (this.flying) {
			const f = this.flying
			f.t = Math.min(1, f.t + dt / 0.62)
			const e = f.t * f.t
			const b = f.ball
			b.x = f.x0 + (0 - f.x0) * e
			// 终点落在托盘口上：再往下就被机身挡住了，配合缩放淡出正好是"滚进洞里"
			b.y = f.y0 + (0.46 - f.y0) * e
			b.scale = 1 - 0.55 * e
			b.alpha = f.t < 0.72 ? 1 : 1 - (f.t - 0.72) / 0.28
			if (f.t >= 1) {
				b.alpha = 0
				this.flying = null
				this.dirty = true
			}
			busy = true
		}

		if (busy || this.moving()) {
			this.step(dt)
			// 摇奖时限制到 ~45fps，其余时候满帧也够
			if (ts - this.lastDraw > (this.shaking ? 22 : 14)) {
				this.lastDraw = ts
				this.draw()
			}
			// 重力会一直喂速度，速度永远归不了零，所以用"连续多帧都很慢"判静止
			this.still = this.maxSpeed() < 0.6 ? this.still + 1 : 0
			if (this.still > 10 && !this.shaking && !this.flying) {
				for (const b of this.balls) {
					b.vx = 0
					b.vy = 0
					b.spin = 0
				}
				this.still = 0
				this.dirty = true
				this.raf = 0
				this.last = 0
				this.draw()
				return
			}
			this.raf = requestAnimationFrame((t2) => this.tick(t2))
			return
		}

		if (this.dirty) {
			this.dirty = false
			this.draw()
		}
		// 彻底静止就停掉循环，页面静止时零开销
		this.raf = 0
		this.last = 0
	}

	moving() {
		for (const b of this.balls) {
			if (b.alpha <= 0.01) continue
			if (Math.abs(b.vx) + Math.abs(b.vy) > 0.012) return true
			if (Math.abs(b.spin) > 0.05) return true
		}
		return false
	}

	maxSpeed() {
		let m = 0
		for (const b of this.balls) {
			if (b.alpha <= 0.01) continue
			const v = Math.abs(b.vx) + Math.abs(b.vy)
			if (v > m) m = v
		}
		return m
	}

	/* ── 对外动作 ── */
	shake() {
		this.shaking = true
		this.shakeAt = performance.now()
		// 一上来就给切向初速：球立刻顺着同一个方向转起来，不用等涡旋慢慢加速
		for (const b of this.balls) {
			if (b.alpha <= 0.01) continue
			const d = Math.hypot(b.x, b.y) || 1e-6
			b.vx += (-b.y / d) * 1.5 + (Math.random() - 0.5) * 0.5
			b.vy += (b.x / d) * 1.5 - 0.5 + (Math.random() - 0.5) * 0.5
			b.spin += (Math.random() - 0.5) * 6
		}
		this.dirty = true
		this.start()
	}

	calm() {
		this.shaking = false
		this.gx = 0
		this.start()
	}

	/** 吐出中奖那颗：挑最靠下、最靠近中线的一颗，视觉上才像从洞口滚出去 */
	drop() {
		this.shaking = false
		this.gx = 0
		this.swirl = 0
		let pick = null
		for (const b of this.balls) {
			if (b.alpha <= 0.01) continue
			const score = b.y - Math.abs(b.x) * 0.9
			if (!pick || score > pick.score) pick = { ball: b, score }
		}
		if (!pick) return
		this.flying = {
			ball: pick.ball,
			t: 0,
			x0: pick.ball.x,
			y0: pick.ball.y
		}
		this.start()
	}

	/** 收蛋后回到初始堆形 */
	reset() {
		this.shaking = false
		this.flying = null
		this.gx = 0
		this.swirl = 0
		this.seed()
		this.relax()
		this.start()
	}

	destroy() {
		this.stop()
	}

	/* ── 绘制 ── */
	draw() {
		const ctx = this.ctx
		const { w, h, R } = this
		if (!R) return
		const cx = w / 2
		const cy = h / 2

		// 每帧重置变换：save/restore 之前先把坐标系钉死，避免上一次绘制残留
		ctx.setTransform(this.dpr || 1, 0, 0, this.dpr || 1, 0, 0)
		ctx.globalAlpha = 1
		ctx.clearRect(0, 0, w, h)

		/* 1. 球内 */
		ctx.save()
		ctx.beginPath()
		ctx.arc(cx, cy, R, 0, TAU)
		ctx.clip()

		const inner = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.44, R * 0.06, cx, cy, R * 1.16)
		inner.addColorStop(0, '#1B3F79')
		inner.addColorStop(0.32, '#132E58')
		inner.addColorStop(0.7, '#172F55')
		inner.addColorStop(1, '#0E1B30')
		ctx.fillStyle = inner
		ctx.fillRect(cx - R, cy - R, R * 2, R * 2)

		// 靠上的先画，靠下的盖住它 —— 堆叠关系
		const sorted = this.balls.filter((b) => b.alpha > 0.01).sort((a, b) => a.y - b.y)
		for (const b of sorted) drawBall(ctx, b, R, cx, cy)

		// 球底透上来的青绿光：机器在下面，光是往上打的
		const caustic = ctx.createRadialGradient(cx, cy + R * 0.88, R * 0.04, cx, cy + R * 0.88, R * 0.76)
		caustic.addColorStop(0, 'rgba(134, 154, 185,0.4)')
		caustic.addColorStop(0.5, 'rgba(204, 43, 49,0.15)')
		caustic.addColorStop(1, 'rgba(204, 43, 49,0)')
		ctx.fillStyle = caustic
		ctx.fillRect(cx - R, cy - R, R * 2, R * 2)

		// 顶部压暗 + 整体色调：球壁得有厚度
		const top = ctx.createLinearGradient(0, cy - R, 0, cy)
		top.addColorStop(0, 'rgba(10, 16, 26,0.6)')
		top.addColorStop(1, 'rgba(10, 16, 26,0)')
		ctx.fillStyle = top
		ctx.fillRect(cx - R, cy - R, R * 2, R)

		const tint = ctx.createLinearGradient(0, cy - R, 0, cy + R)
		tint.addColorStop(0, 'rgba(233, 204, 130,0.14)')
		tint.addColorStop(0.5, 'rgba(144, 162, 191,0.05)')
		tint.addColorStop(1, 'rgba(16, 31, 56,0.24)')
		ctx.fillStyle = tint
		ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
		ctx.restore()

		/* 2. 玻璃内壁亮环 + 外发光 */
		ctx.save()
		const ring = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.8, cy + R)
		ring.addColorStop(0, 'rgba(255,255,255,0.95)')
		ring.addColorStop(0.34, 'rgba(222, 210, 188,0.5)')
		ring.addColorStop(0.66, 'rgba(142, 160, 190,0.32)')
		ring.addColorStop(1, 'rgba(225, 214, 195,0.55)')
		ctx.strokeStyle = ring
		ctx.lineWidth = Math.max(1.5, R * 0.022)
		ctx.beginPath()
		ctx.arc(cx, cy, R * 0.985, 0, TAU)
		ctx.stroke()

		ctx.beginPath()
		ctx.arc(cx, cy, R * 0.99, 0, TAU)
		ctx.strokeStyle = 'rgba(236, 194, 87,0.22)'
		ctx.lineWidth = R * 0.03
		ctx.shadowColor = 'rgba(222, 80, 85,0.5)'
		ctx.shadowBlur = R * 0.1
		ctx.stroke()
		ctx.restore()

		/* 3. 外沿一圈紫光（参考图球顶那道紫边） */
		ctx.save()
		ctx.beginPath()
		ctx.arc(cx, cy, R * 1.015, 0, TAU)
		ctx.arc(cx, cy, R * 0.9, 0, TAU, true)
		ctx.clip('evenodd')
		if (ctx.createConicGradient) {
			const conic = ctx.createConicGradient(-Math.PI * 0.78, cx, cy)
			conic.addColorStop(0, 'rgba(170,92,255,0)')
			conic.addColorStop(0.1, 'rgba(170,92,255,0.52)')
			conic.addColorStop(0.28, 'rgba(144, 162, 191,0.1)')
			conic.addColorStop(0.52, 'rgba(144, 162, 191,0.26)')
			conic.addColorStop(0.78, 'rgba(170,92,255,0.24)')
			conic.addColorStop(1, 'rgba(170,92,255,0)')
			ctx.fillStyle = conic
		} else {
			ctx.fillStyle = 'rgba(150,110,255,0.18)'
		}
		ctx.fillRect(cx - R * 1.02, cy - R * 1.02, R * 2.04, R * 2.04)
		ctx.restore()

		/* 4. 主高光 */
		ctx.save()
		ctx.beginPath()
		ctx.arc(cx, cy, R, 0, TAU)
		ctx.clip()

		const spec = ctx.createRadialGradient(cx - R * 0.36, cy - R * 0.54, R * 0.01, cx - R * 0.36, cy - R * 0.54, R * 0.2)
		spec.addColorStop(0, 'rgba(255,255,255,0.3)')
		spec.addColorStop(0.45, 'rgba(255,255,255,0.08)')
		spec.addColorStop(1, 'rgba(255,255,255,0)')
		ctx.fillStyle = spec
		ctx.beginPath()
		ctx.ellipse(cx - R * 0.33, cy - R * 0.54, R * 0.15, R * 0.09, -0.5, 0, TAU)
		ctx.fill()

		// 左上沿球壁一道弧形反光：玻璃球的"经典那道白弧"
		ctx.save()
		ctx.beginPath()
		ctx.arc(cx, cy, R * 0.9, Math.PI * 1.12, Math.PI * 1.44)
		ctx.lineWidth = R * 0.055
		ctx.lineCap = 'round'
		const arcG = ctx.createLinearGradient(cx - R * 0.9, cy - R * 0.4, cx - R * 0.15, cy - R * 0.95)
		arcG.addColorStop(0, 'rgba(255,255,255,0)')
		arcG.addColorStop(0.5, 'rgba(255,255,255,0.16)')
		arcG.addColorStop(0.85, 'rgba(228, 218, 201,0.1)')
		arcG.addColorStop(1, 'rgba(255,255,255,0)')
		ctx.strokeStyle = arcG
		ctx.stroke()
		ctx.restore()

		// 左下一道细反光弧，球才有"圆"的感觉
		ctx.strokeStyle = 'rgba(225, 214, 195,0.34)'
		ctx.lineWidth = R * 0.018
		ctx.beginPath()
		ctx.arc(cx, cy, R * 0.87, Math.PI * 0.6, Math.PI * 0.95)
		ctx.stroke()
		ctx.restore()
	}
}

export function createGachaGlobe(canvas) {
	const globe = new GachaGlobe(canvas)
	return globe
}
