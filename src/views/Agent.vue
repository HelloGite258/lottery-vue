<template>
  <InvitePage
    class="page-view-inner"
    embedded
    @back-home="$router.push('/home')"
  />
</template>

<script>
import InvitePage from '@/pages/invite/index.vue'

export default {
  name: 'Agent',
  components: { InvitePage }
}
</script>

<style scoped>
.page-view-inner {
  height: 100%;
  min-height: 0;
}
</style>
