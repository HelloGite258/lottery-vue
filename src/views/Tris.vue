<template>
  <MobileBetStep2
    class="page-view-inner"
    embedded
    @back-home="$router.push('/home')"
  />
</template>

<script>
import MobileBetStep2 from '@/pages/bet/mobileBetStep2.vue'

export default {
  name: 'Tris',
  components: { MobileBetStep2 }
}
</script>

<style scoped>
.page-view-inner {
  height: 100%;
  min-height: 0;
}
</style>
