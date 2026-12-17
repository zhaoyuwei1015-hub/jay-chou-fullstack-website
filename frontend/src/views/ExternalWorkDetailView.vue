<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getExternalWork } from '../api/externalWorks'
import { getApiErrorMessage } from '../api/http'

const route = useRoute()
const work = ref(null)
const loading = ref(false)
const loadError = ref('')

watch(
  () => route.params.id,
  loadWorkDetail,
  { immediate: true },
)

async function loadWorkDetail() {
  loading.value = true
  loadError.value = ''
  work.value = null

  try {
    const { data } = await getExternalWork(route.params.id)
    work.value = data.data
  } catch (error) {
    loadError.value = getApiErrorMessage(error, '合作创作详情加载失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <SiteShell tone="archive">
    <div class="special-detail">
      <ContentState
        :loading="loading"
        :error="loadError"
        :empty="!loading && !loadError && !work"
        loading-text="正在查找这首合作作品…"
        empty-title="没有找到这首合作作品"
        @retry="loadWorkDetail"
      >
        <template v-if="work">
          <RouterLink class="special-detail__back" to="/external-works">← 返回合作创作列表</RouterLink>
          <article class="special-detail__hero special-detail__hero--work">
            <span class="special-detail__year">{{ work.releaseYear || '年份待补' }}</span>
            <p>{{ work.artist }}</p>
            <h1>{{ work.title }}</h1>
            <strong>周杰伦参与：{{ work.roles }}</strong>
          </article>
          <section class="special-detail__body">
            <p>作品说明</p>
            <h2>{{ work.description || '这首合作作品的说明还在整理中。' }}</h2>
          </section>
        </template>
      </ContentState>
    </div>
  </SiteShell>
</template>
