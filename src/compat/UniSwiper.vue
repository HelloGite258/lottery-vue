<template>
  <div class="uni-swiper" ref="root">
    <div
      class="uni-swiper-wrapper"
      ref="wrapper"
      @touchstart.passive="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchEnd"
      @mousedown="onMouseDown"
    >
      <div class="uni-swiper-slides">
        <div
          class="uni-swiper-slide-frame"
          ref="frame"
          :style="frameStyle"
          @transitionend="onTransitionEnd"
        >
          <slot />
        </div>
      </div>
      <div
        v-if="showDots"
        class="uni-swiper-dots uni-swiper-dots-horizontal"
      >
        <div
          v-for="index in slideCount"
          :key="`dot-${index}`"
          class="uni-swiper-dot"
          :class="{ 'uni-swiper-dot-active': index - 1 === activeIndex }"
          :style="dotStyle(index - 1 === activeIndex)"
          @click="slideTo(index - 1, true, 'touch')"
        />
      </div>
    </div>
  </div>
</template>

<script>
/**
 * 对齐 uni-app H5 &lt;swiper&gt;：
 * .uni-swiper-wrapper > .uni-swiper-slides > .uni-swiper-slide-frame
 * items 绝对定位 + translate(n*100%)，frame 平移 -current*100%。
 */
export default {
  name: 'UniSwiper',
  provide() {
    return {
      uniSwiper: this
    }
  },
  props: {
    current: { type: [Number, String], default: 0 },
    autoplay: { type: [Boolean, String], default: false },
    circular: { type: [Boolean, String], default: false },
    interval: { type: [Number, String], default: 5000 },
    duration: { type: [Number, String], default: 500 },
    indicatorDots: { type: [Boolean, String], default: false },
    indicatorColor: { type: String, default: 'rgba(0, 0, 0, .3)' },
    indicatorActiveColor: { type: String, default: '#000000' },
    vertical: { type: [Boolean, String], default: false },
    disableTouch: { type: [Boolean, String], default: false }
  },
  emits: ['change', 'update:current', 'animationfinish', 'transition'],
  data() {
    return {
      items: [],
      activeIndex: Number(this.current) || 0,
      /** 连续位置（可小数），circular 时可超出 [0, n) */
      position: Number(this.current) || 0,
      dragStartPos: 0,
      dragging: false,
      withTransition: false,
      /** circular 越界归位目标 + 设置时间：transitionend 丢失时用于自愈 */
      pendingSnap: null,
      pendingSnapAt: 0,
      touchStartX: 0,
      touchStartY: 0,
      touchDeltaX: 0,
      touchDeltaY: 0,
      axisLocked: '',
      timer: null,
      resizeObserver: null,
      layoutTimer: null
    }
  },
  computed: {
    slideCount() {
      return this.items.length
    },
    isAutoplay() {
      return this.toBool(this.autoplay)
    },
    isCircular() {
      return this.toBool(this.circular) && this.slideCount > 1
    },
    isVertical() {
      return this.toBool(this.vertical)
    },
    isTouchDisabled() {
      return this.toBool(this.disableTouch)
    },
    showDots() {
      return this.toBool(this.indicatorDots) && this.slideCount > 1
    },
    durationMs() {
      const n = Number(this.duration)
      return Number.isFinite(n) && n >= 0 ? n : 500
    },
    intervalMs() {
      const n = Number(this.interval)
      return Number.isFinite(n) && n > 0 ? n : 5000
    },
    frameStyle() {
      const p = this.position
      const x = this.isVertical ? '0' : `${-100 * p}%`
      const y = this.isVertical ? `${-100 * p}%` : '0'
      return {
        transform: `translate(${x}, ${y}) translateZ(0)`,
        webkitTransform: `translate(${x}, ${y}) translateZ(0)`,
        transition: this.withTransition && !this.dragging
          ? `transform ${this.durationMs}ms ease`
          : 'none',
        webkitTransition: this.withTransition && !this.dragging
          ? `-webkit-transform ${this.durationMs}ms ease`
          : 'none'
      }
    }
  },
  watch: {
    current(value) {
      const next = Number(value)
      if (!Number.isFinite(next) || next === this.activeIndex) return
      this.slideTo(next, true, 'autoplay')
    },
    isAutoplay() {
      this.resetAutoplay()
    },
    interval() {
      this.resetAutoplay()
    },
    circular() {
      this.scheduleLayout()
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.layoutItems()
      this.jumpTo(this.activeIndex)
      this.resetAutoplay()
    })
    if (typeof ResizeObserver !== 'undefined' && this.$refs.root) {
      this.resizeObserver = new ResizeObserver(() => {
        this.layoutItems()
      })
      this.resizeObserver.observe(this.$refs.root)
    }
    document.addEventListener('visibilitychange', this.onVisibilityChange)
  },
  beforeUnmount() {
    this.clearAutoplay()
    if (this.layoutTimer) clearTimeout(this.layoutTimer)
    if (this.resizeObserver) {
      this.resizeObserver.disconnect()
      this.resizeObserver = null
    }
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
    window.removeEventListener('mousemove', this.onMouseMove)
    window.removeEventListener('mouseup', this.onMouseUp)
  },
  methods: {
    toBool(value) {
      if (value === '' || value === true || value === 'true') return true
      if (value === false || value === 'false' || value == null) return false
      return Boolean(value)
    },
    addItem(item) {
      if (this.items.indexOf(item) >= 0) return
      this.items.push(item)
      this.scheduleLayout()
    },
    removeItem(item) {
      const idx = this.items.indexOf(item)
      if (idx < 0) return
      this.items.splice(idx, 1)
      this.scheduleLayout()
    },
    scheduleLayout() {
      if (this.layoutTimer) clearTimeout(this.layoutTimer)
      this.layoutTimer = setTimeout(() => {
        this.layoutTimer = null
        this.layoutItems()
        if (this.activeIndex >= this.slideCount) {
          this.jumpTo(Math.max(0, this.slideCount - 1))
        } else {
          this.syncItemPositions(this.position)
        }
        this.resetAutoplay()
      }, 0)
    },
    layoutItems() {
      // 按 DOM 顺序排列，避免 v-for 增删后 inject 顺序错乱
      const frame = this.$refs.frame
      if (frame && this.items.length > 1) {
        const nodes = Array.from(frame.querySelectorAll(':scope > .uni-swiper-item'))
        this.items.sort((a, b) => {
          const ea = a.$refs && a.$refs.root
          const eb = b.$refs && b.$refs.root
          return nodes.indexOf(ea) - nodes.indexOf(eb)
        })
      }
      this.syncItemPositions(this.position)
    },
    /**
     * circular：把每张图摆到距当前视口最近的周期位置（对齐 uni updatePosition）
     */
    syncItemPositions(pos) {
      const list = this.items
      const n = list.length
      if (!n) return
      const vertical = this.isVertical
      if (!this.isCircular) {
        for (let i = 0; i < n; i++) {
          list[i].updatePosition(i, vertical)
        }
        return
      }
      const viewportEnd = pos + 1
      for (let i = 0; i < n; i++) {
        const base = Math.floor(pos / n) * n + i
        const candidates = [base, base + n, base - n]
        let best = candidates[0]
        let bestDist = Infinity
        for (let c = 0; c < candidates.length; c++) {
          const slot = candidates[c]
          const dist = Math.max(pos - (slot + 1), slot - viewportEnd, 0)
          if (dist < bestDist) {
            bestDist = dist
            best = slot
          }
        }
        list[i].updatePosition(best, vertical)
      }
    },
    normalizeIndex(index) {
      const n = this.slideCount
      if (!n) return 0
      if (this.isCircular) return ((index % n) + n) % n
      return Math.max(0, Math.min(n - 1, index))
    },
    jumpTo(index) {
      const safe = this.normalizeIndex(index)
      this.withTransition = false
      this.pendingSnap = null
      this.pendingSnapAt = 0
      this.activeIndex = safe
      this.position = safe
      this.syncItemPositions(safe)
    },
    dotStyle(active) {
      return { background: active ? this.indicatorActiveColor : this.indicatorColor }
    },
    clearAutoplay() {
      if (this.timer) {
        clearInterval(this.timer)
        this.timer = null
      }
    },
    /** 浏览器切回前台：立即归位残留的越界状态并重启自动播放 */
    onVisibilityChange() {
      if (document.visibilityState !== 'visible') return
      if (this.pendingSnap != null) this.jumpTo(this.pendingSnap)
      this.resetAutoplay()
    },
    resetAutoplay() {
      this.clearAutoplay()
      if (!this.isAutoplay || this.slideCount <= 1) return
      this.timer = setInterval(() => {
        if (this.dragging) return
        if (this.pendingSnap != null) {
          // 自愈：transitionend 可能丢失（动画期间切页 keep-alive 摘除 DOM /
          // 浏览器切后台 / 动画被跳过），pendingSnap 残留会让 autoplay 永久停摆。
          // 超过动画时长仍未归位 → 强制归位。
          if (Date.now() - this.pendingSnapAt > this.durationMs + 400) {
            this.jumpTo(this.pendingSnap)
          }
          return
        }
        this.slideTo(this.activeIndex + 1, true, 'autoplay')
      }, this.intervalMs)
    },
    emitChange(source) {
      const item = this.items[this.activeIndex]
      const currentItemId = item && item.getItemId ? item.getItemId() : ''
      this.$emit('change', {
        detail: {
          current: this.activeIndex,
          currentItemId,
          source: source || 'touch'
        }
      })
      this.$emit('update:current', this.activeIndex)
    },
    onTransitionEnd(e) {
      if (e && e.target !== this.$refs.frame) return
      if (this.pendingSnap == null) {
        const item = this.items[this.activeIndex]
        this.$emit('animationfinish', {
          detail: {
            current: this.activeIndex,
            currentItemId: item && item.getItemId ? item.getItemId() : '',
            source: 'autoplay'
          }
        })
        return
      }
      const realIndex = this.pendingSnap
      this.pendingSnap = null
      this.jumpTo(realIndex)
    },
    /**
     * circular 边界：先滑到周期外再瞬移回 [0,n)
     */
    slideTo(index, animate = true, source = 'touch') {
      if (this.slideCount <= 0) return
      const raw = Number(index)
      if (!Number.isFinite(raw)) return

      if (this.isCircular && animate) {
        // 向右越过末尾 → 滑到 n，再 snap 到 0
        if (raw >= this.slideCount && this.activeIndex === this.slideCount - 1) {
          this.withTransition = true
          this.pendingSnap = 0
          this.pendingSnapAt = Date.now()
          this.position = this.slideCount
          this.syncItemPositions(this.slideCount - 0.001)
          this.activeIndex = 0
          this.emitChange(source)
          this.resetAutoplay()
          return
        }
        // 向左越过开头 → 滑到 -1，再 snap 到 n-1
        if (raw < 0 && this.activeIndex === 0) {
          this.withTransition = true
          this.pendingSnap = this.slideCount - 1
          this.pendingSnapAt = Date.now()
          this.position = -1
          this.syncItemPositions(-0.001)
          this.activeIndex = this.slideCount - 1
          this.emitChange(source)
          this.resetAutoplay()
          return
        }
      }

      const target = this.normalizeIndex(raw)
      if (target === this.activeIndex && !this.dragging) {
        this.withTransition = !!animate
        this.position = target
        this.syncItemPositions(target)
        return
      }

      // circular 选最短路径
      let moveTo = target
      if (this.isCircular && animate) {
        const n = this.slideCount
        const forward = (target - this.activeIndex + n) % n
        const backward = (this.activeIndex - target + n) % n
        if (backward < forward) moveTo = this.activeIndex - backward
        else if (forward < backward) moveTo = this.activeIndex + forward
        else moveTo = target
      }

      this.withTransition = !!animate
      const snap = this.isCircular && moveTo !== target ? target : null
      this.pendingSnap = snap
      this.pendingSnapAt = snap == null ? 0 : Date.now()
      this.activeIndex = target
      this.position = moveTo
      this.syncItemPositions(moveTo)
      this.emitChange(source)
      this.resetAutoplay()
    },
    wrapperSize() {
      const el = this.$refs.wrapper || this.$refs.root
      if (!el) return 1
      return this.isVertical
        ? (el.offsetHeight || 1)
        : (el.offsetWidth || 1)
    },
    onTouchStart(e) {
      if (this.isTouchDisabled || this.slideCount <= 1) return
      const touch = e.touches && e.touches[0]
      if (!touch) return
      if (this.pendingSnap != null) this.jumpTo(this.pendingSnap)
      this.dragging = true
      this.withTransition = false
      this.axisLocked = ''
      this.touchStartX = touch.clientX
      this.touchStartY = touch.clientY
      this.touchDeltaX = 0
      this.touchDeltaY = 0
      this.dragStartPos = this.position
      this.clearAutoplay()
    },
    onTouchMove(e) {
      if (!this.dragging) return
      const touch = e.touches && e.touches[0]
      if (!touch) return
      const dx = touch.clientX - this.touchStartX
      const dy = touch.clientY - this.touchStartY
      this.touchDeltaX = dx
      this.touchDeltaY = dy
      if (!this.axisLocked) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
        if (this.isVertical) {
          this.axisLocked = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x'
        } else {
          this.axisLocked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
        }
        if (
          (this.isVertical && this.axisLocked !== 'y')
          || (!this.isVertical && this.axisLocked !== 'x')
        ) {
          this.dragging = false
          this.resetAutoplay()
          return
        }
      }
      if (e.cancelable) e.preventDefault()
      const size = this.wrapperSize()
      const delta = this.isVertical ? -dy / size : -dx / size
      let next = this.dragStartPos + delta
      if (!this.isCircular) {
        const max = Math.max(0, this.slideCount - 1)
        if (next < 0) next = -this.rubber(-next)
        else if (next > max) next = max + this.rubber(next - max)
      }
      this.position = next
      this.syncItemPositions(next)
    },
    rubber(over) {
      return 0.5 - 0.25 / (over + 0.5)
    },
    onTouchEnd() {
      if (!this.dragging && !this.touchDeltaX && !this.touchDeltaY) {
        this.resetAutoplay()
        return
      }
      const size = this.wrapperSize()
      const deltaPx = this.isVertical ? this.touchDeltaY : this.touchDeltaX
      const deltaRatio = this.isVertical ? -this.touchDeltaY / size : -this.touchDeltaX / size
      this.dragging = false
      this.axisLocked = ''

      let offset = 0
      if (Math.abs(deltaRatio) > 0.2) {
        offset = deltaRatio > 0 ? 1 : -1
      }
      // 像素阈值兜底
      const threshold = Math.min(50, Math.max(24, size * 0.18))
      if (!offset && Math.abs(deltaPx) > threshold) {
        offset = this.isVertical
          ? (deltaPx < 0 ? 1 : -1)
          : (deltaPx < 0 ? 1 : -1)
      }

      const target = Math.round(this.dragStartPos + (offset || 0))
      this.touchDeltaX = 0
      this.touchDeltaY = 0

      if (this.isCircular) {
        if (target >= this.slideCount) {
          this.slideTo(this.slideCount, true, 'touch')
          return
        }
        if (target < 0) {
          this.slideTo(-1, true, 'touch')
          return
        }
      }
      this.slideTo(this.normalizeIndex(target), true, 'touch')
    },
    onMouseDown(e) {
      if (this.isTouchDisabled || this.slideCount <= 1 || e.button !== 0) return
      e.preventDefault()
      if (this.pendingSnap != null) this.jumpTo(this.pendingSnap)
      this.dragging = true
      this.withTransition = false
      this.axisLocked = this.isVertical ? 'y' : 'x'
      this.touchStartX = e.clientX
      this.touchStartY = e.clientY
      this.touchDeltaX = 0
      this.touchDeltaY = 0
      this.dragStartPos = this.position
      this.clearAutoplay()
      window.addEventListener('mousemove', this.onMouseMove)
      window.addEventListener('mouseup', this.onMouseUp)
    },
    onMouseMove(e) {
      if (!this.dragging) return
      const dx = e.clientX - this.touchStartX
      const dy = e.clientY - this.touchStartY
      this.touchDeltaX = dx
      this.touchDeltaY = dy
      const size = this.wrapperSize()
      const delta = this.isVertical ? -dy / size : -dx / size
      let next = this.dragStartPos + delta
      if (!this.isCircular) {
        const max = Math.max(0, this.slideCount - 1)
        if (next < 0) next = -this.rubber(-next)
        else if (next > max) next = max + this.rubber(next - max)
      }
      this.position = next
      this.syncItemPositions(next)
    },
    onMouseUp() {
      window.removeEventListener('mousemove', this.onMouseMove)
      window.removeEventListener('mouseup', this.onMouseUp)
      this.onTouchEnd()
    }
  }
}
</script>

<style>
.uni-swiper {
  display: block;
  height: 150px;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
}

.uni-swiper-wrapper {
  overflow: hidden;
  position: relative;
  width: 100%;
  height: 100%;
  transform: translateZ(0);
  touch-action: pan-y;
}

.uni-swiper-slides {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
}

.uni-swiper-slide-frame {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  will-change: transform;
}

.uni-swiper-dots {
  position: absolute;
  font-size: 0;
  z-index: 2;
}

.uni-swiper-dots-horizontal {
  left: 50%;
  bottom: 10px;
  text-align: center;
  white-space: nowrap;
  transform: translate(-50%);
}

.uni-swiper-dots-horizontal .uni-swiper-dot {
  margin-right: 8px;
}

.uni-swiper-dots-horizontal .uni-swiper-dot:last-child {
  margin-right: 0;
}

.uni-swiper-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  cursor: pointer;
  transition-property: background-color;
  transition-timing-function: ease;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 50%;
}

.uni-swiper-dot-active {
  background-color: #000;
}
</style>
