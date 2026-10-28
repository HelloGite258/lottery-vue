/**
 * 把 uni-app 页生命周期映射到 Vue Router。
 * 页面包在 Transition / KeepAlive 里时 $parent 不是 MainShell；
 * Vue Router 4 的 matched.instances 也经常为空。
 */
function isPageRoot(vm) {
  if (!vm || !vm.$route || !vm.$route.matched || !vm.$route.matched.length) return false
  const matched = vm.$route.matched[vm.$route.matched.length - 1]
  if (!matched) return false

  if (matched.instances && matched.instances.default) {
    return matched.instances.default === vm
  }

  const file = String(
    (vm.$options && vm.$options.__file) ||
    (vm.$ && vm.$.type && vm.$.type.__file) ||
    ''
  ).replace(/\\/g, '/')

  // 只认路由页本体（pages/* 或 views/*），避免子组件误触发 onLoad
  if (!/\/(pages|views)\//.test(file)) return false

  let parent = vm.$parent
  while (parent) {
    if (parent.$options && parent.$options.name === 'MainShell') return true
    const parentFile = String(
      (parent.$options && parent.$options.__file) ||
      (parent.$ && parent.$.type && parent.$.type.__file) ||
      ''
    ).replace(/\\/g, '/')
    // 已嵌在另一个路由页里（如 Home 内的 MobileHome）→ 不是页根
    if (/\/(pages|views)\//.test(parentFile)) return false
    parent = parent.$parent
  }
  return false
}

export default {
  mounted() {
    this.__runPageEnter(false)
  },
  beforeUnmount() {
    if (!isPageRoot(this)) return
    if (typeof this.onHide === 'function') this.onHide()
    if (typeof this.onUnload === 'function') this.onUnload()
  },
  activated() {
    if (!isPageRoot(this)) return
    if (typeof this.onShow === 'function') this.onShow()
  },
  deactivated() {
    if (!isPageRoot(this)) return
    if (typeof this.onHide === 'function') this.onHide()
  },
  watch: {
    '$route.fullPath'(value, oldValue) {
      if (!isPageRoot(this)) return
      if (!oldValue || value === oldValue) return
      this.__runPageEnter(true)
    }
  },
  methods: {
    __runPageEnter(fromRouteChange) {
      if (!isPageRoot(this)) return
      if (typeof this.onLoad === 'function') this.onLoad((this.$route && this.$route.query) || {})
      if (typeof this.onShow === 'function') this.onShow()
      if (!fromRouteChange && typeof this.onReady === 'function') this.onReady()
    }
  }
}
