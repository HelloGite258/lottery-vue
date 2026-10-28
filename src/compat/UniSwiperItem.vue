<template>
  <div class="uni-swiper-item" ref="root">
    <slot />
  </div>
</template>

<script>
export default {
  name: 'UniSwiperItem',
  props: {
    itemId: { type: String, default: '' }
  },
  inject: {
    uniSwiper: { default: null }
  },
  mounted() {
    if (this.uniSwiper && this.uniSwiper.addItem) {
      this.uniSwiper.addItem(this)
    }
  },
  beforeUnmount() {
    if (this.uniSwiper && this.uniSwiper.removeItem) {
      this.uniSwiper.removeItem(this)
    }
  },
  methods: {
    getItemId() {
      return this.itemId || ''
    },
    getBoundingClientRect() {
      const el = this.$refs.root
      return el ? el.getBoundingClientRect() : null
    },
    updatePosition(index, vertical = false) {
      const el = this.$refs.root
      if (!el) return
      const x = vertical ? '0' : `${100 * index}%`
      const y = vertical ? `${100 * index}%` : '0'
      const transform = `translate(${x}, ${y}) translateZ(0)`
      el.style.webkitTransform = transform
      el.style.transform = transform
    }
  }
}
</script>

<style>
.uni-swiper-item {
  display: block;
  overflow: hidden;
  will-change: transform;
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  cursor: grab;
}
</style>
