<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getBook } from '../api/books'
import { getApiErrorMessage } from '../api/http'

const route = useRoute()
const book = ref(null)
const loading = ref(false)
const loadError = ref('')

const publishDate = computed(() => {
  if (!book.value?.publishDate) {
    return '出版时间待补'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${book.value.publishDate}T00:00:00`))
})

watch(
  () => route.params.id,
  () => {
    loadBookDetail()
  },
  { immediate: true },
)

async function loadBookDetail() {
  loading.value = true
  loadError.value = ''
  book.value = null

  try {
    const { data } = await getBook(route.params.id)
    book.value = data.data
  } catch (error) {
    loadError.value = getApiErrorMessage(error, '书籍详情加载失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <SiteShell content-class="book-detail-content">
    <ContentState
      :loading="loading"
      :error="loadError"
      :empty="!loading && !loadError && !book"
      loading-text="正在翻开这本书…"
      empty-title="没有找到这本书"
      @retry="loadBookDetail"
    >
      <template v-if="book">
        <RouterLink class="back-link" to="/books">← 返回书籍列表</RouterLink>

        <section class="book-detail-hero">
          <div class="book-detail-cover">
            <img
              v-if="book.coverUrl"
              :src="book.coverUrl"
              :alt="`《${book.title}》封面`"
            />
            <div v-else class="book-cover__placeholder" aria-hidden="true">
              <i></i>
              <span>{{ book.title.slice(0, 1) }}</span>
              <small>JAY FORYOU · BOOK</small>
            </div>
          </div>

          <div class="book-detail-hero__copy">
            <p class="eyebrow">JAY LIBRARY · {{ String(book.id).padStart(3, '0') }}</p>
            <h1>{{ book.title }}</h1>
            <p>作者 · {{ book.author }}</p>

            <dl class="book-facts">
              <div>
                <dt>出版</dt>
                <dd>{{ publishDate }}</dd>
              </div>
              <div>
                <dt>类型</dt>
                <dd>书籍档案</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>已收录</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="book-description">
          <p class="eyebrow">ABOUT THIS BOOK</p>
          <p>{{ book.description || '这本书的简介还没有补全。' }}</p>
        </section>

        <section class="detail-placeholder">
          <span>DETAIL PAGE · IN PROGRESS</span>
          <h2>书籍详情正在建设</h2>
          <p>
            书籍数据、封面占位和路由已经接通。完整简介、目录、相关唱片和收藏功能会在视觉风格确定后继续补充。
          </p>
        </section>
      </template>
    </ContentState>
  </SiteShell>
</template>
