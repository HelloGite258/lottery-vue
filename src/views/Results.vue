<template>
  <ResultsPage
    class="page-view-inner"
    embedded
    @back-home="$router.push('/home')"
  />
</template>

<script>
import ResultsPage from '@/pages/results/index.vue'

export default {
  name: 'Results',
  components: { ResultsPage }
}
</script>

<style scoped>
.page-view-inner {
  height: 100%;
  min-height: 0;
}
</style>
