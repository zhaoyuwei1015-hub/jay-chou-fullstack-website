<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import ContentPagination from '../components/ContentPagination.vue'
import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getBooks } from '../api/books'
import { getApiErrorMessage } from '../api/http'
import {
  getPreloadedPage,
  getPreloadErrorMessage,
} from '../utils/contentPreload'

const PAGE_SIZE = 6

const route = useRoute()
const router = useRouter()
const initialQueryPage = Number(route.query.page)
const initialBookPage = getPreloadedPage('books-page', {
  page: Number.isInteger(initialQueryPage) && initialQueryPage > 0
    ? initialQueryPage
    : 1,
  size: PAGE_SIZE,
})

const books = ref(initialBookPage?.data?.records || [])
const loading = ref(!initialBookPage)
const loadError = ref(
  getPreloadErrorMessage(initialBookPage?.error, '书籍列表加载失败'),
)
const pagination = ref(initialBookPage?.data || {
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
    const preloadedPage = getPreloadedPage('books-page', {
      page: currentPage.value,
      size: PAGE_SIZE,
    })
    if (preloadedPage) {
      books.value = preloadedPage.data?.records || []
      pagination.value = preloadedPage.data || {
        page: currentPage.value,
        size: PAGE_SIZE,
        total: 0,
        pages: 0,
      }
      loadError.value = getPreloadErrorMessage(
        preloadedPage.error,
        '书籍列表加载失败',
      )
      loading.value = false
      return
    }

    loadBookPage()
  },
  { immediate: true },
)

async function loadBookPage() {
  loading.value = true
  loadError.value = ''

  try {
    const { data } = await getBooks({
      page: currentPage.value,
      size: PAGE_SIZE,
    })

    books.value = data.data.records
    pagination.value = data.data
  } catch (error) {
    books.value = []
    pagination.value = {
      page: currentPage.value,
      size: PAGE_SIZE,
      total: 0,
      pages: 0,
    }
    loadError.value = getApiErrorMessage(error, '书籍列表加载失败')
  } finally {
    loading.value = false
  }
}

function changePage(page) {
  router.push({
    name: 'books',
    query: {
      page: page > 1 ? String(page) : undefined,
    },
  })
}

function formatDate(date) {
  if (!date) {
    return '出版时间待补'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
  }).format(new Date(`${date}T00:00:00`))
}

function bookNumber(index) {
  const number = (pagination.value.page - 1) * pagination.value.size + index + 1
  return String(number).padStart(2, '0')
}

function showDevelopmentNotice() {
  ElMessage({
    message: '该模块开发中',
    type: 'info',
    grouping: true,
  })
}
</script>

<template>
  <SiteShell content-class="books-content">
    <section class="books-hero">
      <div>
        <p class="eyebrow">JAY · READING ROOM</p>
        <h1>把故事<br /><em>装订成册</em>。</h1>
        <p>
          当旋律停下来，文字继续讲述。这里收纳与周杰伦星球有关的书、影像文字和那些值得翻到最后一页的故事。
        </p>
      </div>

      <div class="books-hero__mark" aria-label="书籍总数">
        <span>{{ String(pagination.total).padStart(2, '0') }}</span>
        <small>BOOKS ON THE SHELF</small>
      </div>
    </section>

    <section class="books-library" aria-labelledby="books-heading">
      <div class="section-heading">
        <div>
          <p class="eyebrow">THE BOOKSHELF</p>
          <h2 id="books-heading">星球书架</h2>
        </div>
        <p>纸页之间，故事继续</p>
      </div>

      <ContentState
        :loading="loading"
        :error="loadError"
        :empty="!loading && !loadError && books.length === 0"
        loading-text="正在整理书页…"
        empty-title="书架还没有书"
        empty-description="第一本书正在落笔，稍后再来看看。"
        @retry="loadBookPage"
      >
        <div class="book-grid">
          <article
            v-for="(book, index) in books"
            :key="book.id"
            class="book-card"
          >
            <div class="book-cover">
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
              <b>BOOK {{ bookNumber(index) }}</b>
            </div>

            <div class="book-card__body">
              <p>{{ formatDate(book.publishDate) }}</p>
              <div class="book-card__title-row">
                <h3>{{ book.title }}</h3>
                <span aria-hidden="true">开发中</span>
              </div>
              <p class="book-card__author">作者 · {{ book.author }}</p>
              <p class="book-card__description">
                {{ book.description || '这本书的故事简介正在整理中。' }}
              </p>
              <span class="book-card__id">SHELF · {{ String(book.id).padStart(3, '0') }}</span>
            </div>
            <button
              type="button"
              class="book-card__action"
              :aria-label="`${book.title}，该模块开发中`"
              @click="showDevelopmentNotice"
            ></button>
          </article>
        </div>
      </ContentState>

      <ContentPagination
        :page="pagination.page"
        :pages="pagination.pages"
        :size="pagination.size"
        :total="pagination.total"
        unit="本"
        @change="changePage"
      />
    </section>
  </SiteShell>
</template>
