<template>
  <div
    ref="scroller"
    class="uni-scroll-view"
    :class="{ 'hide-scrollbar': !showScrollbar }"
    :style="scrollerStyle"
    @scroll="handleScroll"
  >
    <div class="uni-scroll-view-content">
      <slot />
    </div>
  </div>
</template>

<script>
export default {
  name: 'UniScrollView',
  props: {
    scrollY: { type: Boolean, default: false },
    scrollX: { type: Boolean, default: false },
    scrollTop: { type: [Number, String], default: 0 },
    scrollIntoView: { type: String, default: '' },
    showScrollbar: { type: Boolean, default: false },
    lowerThreshold: { type: [Number, String], default: 50 }
  },
  emits: ['scroll', 'scrolltolower', 'scrolltoupper'],
  data() {
    return {
      lowerEmitted: false,
      upperEmitted: false
    }
  },
  computed: {
    scrollerStyle() {
      return {
        overflowY: this.scrollY ? 'auto' : 'hidden',
        overflowX: this.scrollX ? 'auto' : 'hidden',
        height: this.scrollX && !this.scrollY ? 'auto' : '100%',
        WebkitOverflowScrolling: 'touch'
      }
    },
    thresholdPx() {
      const n = Number(this.lowerThreshold)
      return Number.isFinite(n) && n >= 0 ? n : 50
    }
  },
  watch: {
    scrollTop(value) {
      const top = Number(value)
      if (!Number.isFinite(top) || !this.$refs.scroller) return
      this.$refs.scroller.scrollTop = top
    },
    scrollIntoView(id) {
      const scroller = this.$refs.scroller
      const targetId = String(id || '').trim()
      if (!targetId || !scroller) return
      const target = scroller.querySelector('[id="' + targetId.replace(/"/g, '') + '"]')
      if (!target) return
      const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
      scroller.scrollTop = Math.max(0, top)
    }
  },
  methods: {
    handleScroll(event) {
      const target = event.target
      const detail = {
        scrollTop: target.scrollTop,
        scrollLeft: target.scrollLeft,
        scrollHeight: target.scrollHeight,
        scrollWidth: target.scrollWidth
      }
      this.$emit('scroll', { detail })

      if (this.scrollY) {
        const remain = target.scrollHeight - target.scrollTop - target.clientHeight
        if (remain <= this.thresholdPx) {
          if (!this.lowerEmitted) {
            this.lowerEmitted = true
            this.$emit('scrolltolower', { detail })
          }
        } else {
          this.lowerEmitted = false
        }
        if (target.scrollTop <= this.thresholdPx) {
          if (!this.upperEmitted) {
            this.upperEmitted = true
            this.$emit('scrolltoupper', { detail })
          }
        } else {
          this.upperEmitted = false
        }
      }
    }
  }
}
</script>

<style>
.uni-scroll-view,
.uni-scroll-view.hide-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.uni-scroll-view::-webkit-scrollbar,
.uni-scroll-view.hide-scrollbar::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}
</style>
