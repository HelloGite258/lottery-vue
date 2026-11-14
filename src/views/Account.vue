<template>
  <AccountPage
    class="page-view-inner"
    embedded
    @back-home="$router.push('/home')"
    @switch-tab="onSwitchTab"
  />
</template>

<script>
import AccountPage from '@/pages/account/index.vue'
import { navigateAppTab } from '@/utils/tab-navigation.js'
import { requireLoginForTab } from '@/utils/auth-gate.js'

export default {
  name: 'Account',
  components: { AccountPage },
  methods: {
    onSwitchTab(key) {
      if (!requireLoginForTab(key)) return
      navigateAppTab(key, 'account')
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
