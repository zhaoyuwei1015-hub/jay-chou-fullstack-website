<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getAward } from '../api/awards'
import { getApiErrorMessage } from '../api/http'

const route = useRoute()
const award = ref(null)
const loading = ref(false)
const loadError = ref('')

watch(
  () => route.params.id,
  loadAwardDetail,
  { immediate: true },
)

async function loadAwardDetail() {
  loading.value = true
  loadError.value = ''
  award.value = null

  try {
    const { data } = await getAward(route.params.id)
    award.value = data.data
  } catch (error) {
    loadError.value = getApiErrorMessage(error, '奖项详情加载失败')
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
        :empty="!loading && !loadError && !award"
        loading-text="正在查找这条获奖记录…"
        empty-title="没有找到这条记录"
        @retry="loadAwardDetail"
      >
        <template v-if="award">
          <RouterLink class="special-detail__back" to="/awards">← 返回奖项列表</RouterLink>
          <article class="special-detail__hero">
            <span class="special-detail__year">{{ award.awardYear }}</span>
            <p>{{ award.ceremony }}</p>
            <h1>{{ award.category }}</h1>
            <strong>{{ award.workTitle || '个人荣誉' }}</strong>
          </article>
          <section class="special-detail__body">
            <p>获奖说明</p>
            <h2>{{ award.description || '这条奖项记录的说明还在整理中。' }}</h2>
          </section>
        </template>
      </ContentState>
    </div>
  </SiteShell>
</template>
