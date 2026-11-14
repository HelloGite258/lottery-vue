<template>
  <InvitePage
    class="page-view-inner"
    embedded
    @back-home="$router.push('/home')"
  />
</template>

<script>
import InvitePage from '@/pages/invite/index.vue'
import { requireLoginForTab } from '@/utils/auth-gate.js'

export default {
  name: 'Agent',
  components: { InvitePage },
  mounted() {
    this.guardLogin()
  },
  activated() {
    // keep-alive 缓存页：退出登录后按浏览器后退回来不会重新 mounted
    this.guardLogin()
  },
  methods: {
    /**
     * 兜底：手输地址 / 外部链接 / 浏览器后退直接进 /agent 时，
     * 不给未登录用户看代理页 —— 弹登录/注册并退回首页。
     * 延后到下一个宏任务，等 Main 壳里的 AuthSheetHost 完成注册，
     * 否则宿主还没就绪，会退化成跳 /auth 整页而不是就地弹窗。
     */
    guardLogin() {
      if (this._gatePending) return
      this._gatePending = true
      setTimeout(() => {
        this._gatePending = false
        if (requireLoginForTab('agent')) return
        if (this.$router) this.$router.replace('/home').catch(() => {})
      }, 0)
    }
  }
}
</script>

<style scoped>
.page-view-inner {
  height: 100%;
  min-height: 0;
}
</style>
