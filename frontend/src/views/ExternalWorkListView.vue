<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import ContentPagination from '../components/ContentPagination.vue'
import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getExternalWorks } from '../api/externalWorks'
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
const initialWorkPage = getPreloadedPage('external-works-page', {
  page: Number.isInteger(initialQueryPage) && initialQueryPage > 0
    ? initialQueryPage
    : 1,
  size: PAGE_SIZE,
})
const works = ref(initialWorkPage?.data?.records || [])
const loading = ref(!initialWorkPage)
const loadError = ref(
  getPreloadErrorMessage(initialWorkPage?.error, '合作创作记录加载失败'),
)
const pagination = ref(initialWorkPage?.data || {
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
    const preloadedPage = getPreloadedPage('external-works-page', {
      page: currentPage.value,
      size: PAGE_SIZE,
    })
    if (preloadedPage) {
      works.value = preloadedPage.data?.records || []
      pagination.value = preloadedPage.data || {
        page: currentPage.value,
        size: PAGE_SIZE,
        total: 0,
        pages: 0,
      }
      loadError.value = getPreloadErrorMessage(
        preloadedPage.error,
        '合作创作记录加载失败',
      )
      loading.value = false
      return
    }

    loadWorkPage()
  },
  { immediate: true },
)

async function loadWorkPage() {
  loading.value = true
  loadError.value = ''

  try {
    const { data } = await getExternalWorks({ page: currentPage.value, size: PAGE_SIZE })
    works.value = data.data.records
    pagination.value = data.data
  } catch (error) {
    works.value = []
    pagination.value = { page: currentPage.value, size: PAGE_SIZE, total: 0, pages: 0 }
    loadError.value = getApiErrorMessage(error, '合作创作记录加载失败')
  } finally {
    loading.value = false
  }
}

function changePage(page) {
  router.push({
    name: 'external-works',
    query: { page: page > 1 ? String(page) : undefined },
  })
}
</script>

<template>
  <SiteShell tone="archive">
    <div class="special-collection">
      <header class="special-collection__hero special-collection__hero--works">
        <div>
          <p>为他人创作</p>
          <h1>写给别人的歌，<br />也带着他的坐标。</h1>
          <span>收录周杰伦为其他歌手作词、作曲或参与制作的代表作品。</span>
        </div>
        <div class="special-collection__count" aria-label="合作创作总数">
          <strong>{{ loading ? '—' : pagination.total }}</strong>
          <span>首合作歌曲</span>
        </div>
      </header>

      <section aria-labelledby="works-list-title">
        <div class="special-collection__heading">
          <div>
            <p>旋律的另一种去向</p>
            <h2 id="works-list-title">为他人创作</h2>
          </div>
          <span>作词、作曲与制作记录</span>
        </div>

        <ContentState
          :loading="loading"
          :error="loadError"
          :empty="!loading && !loadError && works.length === 0"
          loading-text="正在整理合作作品…"
          empty-title="还没有合作创作记录"
          @retry="loadWorkPage"
        >
          <div class="special-ledger">
            <button
              v-for="work in works"
              :key="work.id"
              type="button"
              class="special-row special-row--work"
              :aria-label="`${work.title}，${work.artist}，还在开发中`"
              @click="showDevelopmentNotice"
            >
              <span class="special-row__year">{{ work.releaseYear || '年份待补' }}</span>
              <span class="special-row__copy">
                <small>{{ work.artist }}</small>
                <strong>{{ work.title }}</strong>
                <span>{{ work.roles }}</span>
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
          unit="首"
          @change="changePage"
        />
      </section>
    </div>
  </SiteShell>
</template>
