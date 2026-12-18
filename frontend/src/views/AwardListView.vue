<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import ContentPagination from '../components/ContentPagination.vue'
import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getAwards } from '../api/awards'
import { getApiErrorMessage } from '../api/http'
import {
  getPreloadedPage,
  getPreloadErrorMessage,
} from '../utils/contentPreload'

const PAGE_SIZE = 8

function showDevelopmentNotice() {
  ElMessage({
    message: '还在开发中',
    type: 'info',
    grouping: true,
  })
}

const route = useRoute()
const router = useRouter()
const initialQueryPage = Number(route.query.page)
const initialAwardPage = getPreloadedPage('awards-page', {
  page: Number.isInteger(initialQueryPage) && initialQueryPage > 0
    ? initialQueryPage
    : 1,
  size: PAGE_SIZE,
})
const awards = ref(initialAwardPage?.data?.records || [])
const loading = ref(!initialAwardPage)
const loadError = ref(
  getPreloadErrorMessage(initialAwardPage?.error, '奖项记录加载失败'),
)
const pagination = ref(initialAwardPage?.data || {
  page: 1,
  size: PAGE_SIZE,
  total: 0,
  pages: 0,
})

const currentPage = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value > 0 ? value : 1
})

watch(
  () => route.query.page,
  () => {
    const preloadedPage = getPreloadedPage('awards-page', {
      page: currentPage.value,
      size: PAGE_SIZE,
    })
    if (preloadedPage) {
      awards.value = preloadedPage.data?.records || []
      pagination.value = preloadedPage.data || {
        page: currentPage.value,
        size: PAGE_SIZE,
        total: 0,
        pages: 0,
      }
      loadError.value = getPreloadErrorMessage(
        preloadedPage.error,
        '奖项记录加载失败',
      )
      loading.value = false
      return
    }

    loadAwardPage()
  },
  { immediate: true },
)

async function loadAwardPage() {
  loading.value = true
  loadError.value = ''

  try {
    const { data } = await getAwards({ page: currentPage.value, size: PAGE_SIZE })
    awards.value = data.data.records
    pagination.value = data.data
  } catch (error) {
    awards.value = []
    pagination.value = { page: currentPage.value, size: PAGE_SIZE, total: 0, pages: 0 }
    loadError.value = getApiErrorMessage(error, '奖项记录加载失败')
  } finally {
    loading.value = false
  }
}

function changePage(page) {
  router.push({
    name: 'awards',
    query: { page: page > 1 ? String(page) : undefined },
  })
}
</script>

<template>
  <SiteShell tone="archive">
    <div class="special-collection">
      <header class="special-collection__hero">
        <div>
          <p>周杰伦代表奖项</p>
          <h1>灯光暗下之后，<br />荣誉留在唱片上。</h1>
          <span>这里收录金曲奖、世界音乐大奖与重要行业荣誉中的代表记录。</span>
        </div>
        <div class="special-collection__count" aria-label="奖项总数">
          <strong>{{ loading ? '—' : pagination.total }}</strong>
          <span>条代表奖项</span>
        </div>
      </header>

      <section aria-labelledby="awards-list-title">
        <div class="special-collection__heading">
          <div>
            <p>按年份回看</p>
            <h2 id="awards-list-title">获奖记录</h2>
          </div>
          <span>从首张专辑到全球销量冠军</span>
        </div>

        <ContentState
          :loading="loading"
          :error="loadError"
          :empty="!loading && !loadError && awards.length === 0"
          loading-text="正在整理奖项档案…"
          empty-title="还没有奖项记录"
          @retry="loadAwardPage"
        >
          <div class="special-ledger">
            <button
              v-for="award in awards"
              :key="award.id"
              type="button"
              class="special-row"
              :aria-label="`${award.category}，${award.workTitle || '个人荣誉'}，还在开发中`"
              @click="showDevelopmentNotice"
            >
              <span class="special-row__year">{{ award.awardYear }}</span>
              <span class="special-row__copy">
                <small>{{ award.ceremony }}</small>
                <strong>{{ award.category }}</strong>
                <span>{{ award.workTitle || '个人荣誉' }}</span>
              </span>
              <span class="special-row__open">开发中</span>
            </button>
          </div>
        </ContentState>

        <ContentPagination
          :page="pagination.page"
          :pages="pagination.pages"
          :size="pagination.size"
          :total="pagination.total"
          unit="条"
          @change="changePage"
        />
      </section>
    </div>
  </SiteShell>
</template>
