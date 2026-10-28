<template>
  <span
    :class="rootClass"
    :style="iconStyle"
    aria-hidden="true"
  />
</template>

<script>
// 个别业务里用了非官方别名，映射到 uniicons 实有字形
const TYPE_ALIASES = {
  'close-circle': 'close',
  'arrowright': 'arrow-right'
}

export default {
  name: 'UniIcons',
  props: {
    type: { type: String, default: '' },
    size: { type: [Number, String], default: 16 },
    color: { type: String, default: '' },
    // 空 / uni-icons：走 uniicons 字体；iconfont：走项目自定义字体
    customPrefix: { type: String, default: '' }
  },
  computed: {
    resolvedType() {
      const type = String(this.type || '').trim()
      return TYPE_ALIASES[type] || type
    },
    isIconfont() {
      return String(this.customPrefix || '').trim() === 'iconfont'
    },
    rootClass() {
      const prefix = String(this.customPrefix || '').trim()
      // iconfont 不要带 uni-icons：后者 font-family:!important 会盖掉自定义字体
      if (prefix === 'iconfont') return ['iconfont', this.resolvedType]
      if (prefix && prefix !== 'uni-icons') return [prefix, this.resolvedType]
      return ['uni-icons', `uniui-${this.resolvedType}`]
    },
    iconStyle() {
      const raw = this.size
      const size = typeof raw === 'number' || /^\d+(\.\d+)?$/.test(String(raw))
        ? `${raw}px`
        : String(raw || '16px')
      const style = {
        fontSize: size,
        lineHeight: '1',
        fontWeight: 'normal',
        fontStyle: 'normal',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
      if (this.color) style.color = this.color
      return style
    }
  }
}
</script>
