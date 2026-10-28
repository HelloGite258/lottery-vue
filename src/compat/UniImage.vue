<template>
  <!--
    对齐 uni-app H5 &lt;image&gt;：
    外层 .uni-image 吃页面上的 class 宽高；内层 img 再 100% 填满。
    切勿把 width/height:100% 写在带 class 的根节点上，否则会盖掉 24rpx 国旗等尺寸。
  -->
  <div
    class="uni-image"
    :class="{
      'is-width-fix': mode === 'widthFix',
      'is-height-fix': mode === 'heightFix'
    }"
  >
    <img
      class="uni-image-img"
      :src="src"
      :alt="alt"
      :style="imgStyle"
      draggable="false"
      @dragstart.prevent
      @error="$emit('error', $event)"
      @load="onLoad"
    />
  </div>
</template>

<script>
export default {
  name: 'UniImage',
  props: {
    src: { type: String, default: '' },
    mode: { type: String, default: 'scaleToFill' },
    alt: { type: String, default: '' }
  },
  emits: ['error', 'load'],
  computed: {
    imgStyle() {
      if (this.mode === 'widthFix' || this.mode === 'heightFix') {
        return {}
      }
      const fit = {
        aspectFit: 'contain',
        aspectFill: 'cover',
        scaleToFill: 'fill',
        widthFix: 'contain',
        heightFix: 'contain'
      }[this.mode] || 'fill'
      return { objectFit: fit }
    }
  },
  methods: {
    onLoad(event) {
      const img = event && event.target
      const width = img && (img.naturalWidth || img.width)
      const height = img && (img.naturalHeight || img.height)
      this.$emit('load', {
        ...event,
        detail: { width, height },
        target: img
      })
    }
  }
}
</script>

<style>
/*
  默认宽高用 :where() 零权重，避免和页面 class（如 .featured-icon 72×48rpx）
  同权时后加载的 100% 把图标撑满父级。内层 img 仍 100% 填满外层盒子。
*/
:where(.uni-image) {
  display: inline-block;
  overflow: hidden;
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
}

.uni-image-img {
  display: block;
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  -webkit-user-drag: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  pointer-events: none;
}

/* widthFix：宽由页面 class / 父级决定，高随图；勿写死 height:auto 抢权重 */
:where(.uni-image.is-width-fix) {
  width: 100%;
  height: auto;
  display: block;
}

.uni-image.is-width-fix > .uni-image-img {
  position: relative;
  width: 100%;
  height: auto;
  max-width: 100%;
}

/* heightFix：高由页面 class 决定（如 64rpx），宽随图；勿写 height:100% 盖掉 */
:where(.uni-image.is-height-fix) {
  width: auto;
  display: block;
}

.uni-image.is-height-fix > .uni-image-img {
  position: relative;
  height: 100%;
  width: auto;
}
</style>
