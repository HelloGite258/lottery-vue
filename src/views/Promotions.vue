<template>
  <ActivityPage
    class="page-view-inner"
    embedded
    :activity-tab="activityTab"
    @back-home="$router.push('/home')"
  />
</template>

<script>
import ActivityPage from '@/pages/activity/index.vue'

export default {
  name: 'Promotions',
  components: { ActivityPage },
  computed: {
    activityTab() {
      const q = (this.$route && this.$route.query) || {}
      return q.activityTab != null && q.activityTab !== '' ? String(q.activityTab) : ''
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
