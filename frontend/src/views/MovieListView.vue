<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import ContentPagination from '../components/ContentPagination.vue'
import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getApiErrorMessage } from '../api/http'
import { getMovies } from '../api/movies'
import {
  getPreloadedPage,
  getPreloadErrorMessage,
} from '../utils/contentPreload'

const PAGE_SIZE = 6

const route = useRoute()
const router = useRouter()
const initialQueryPage = Number(route.query.page)
const initialMoviePage = getPreloadedPage('movies-page', {
  page: Number.isInteger(initialQueryPage) && initialQueryPage > 0
    ? initialQueryPage
    : 1,
  size: PAGE_SIZE,
})

const movies = ref(initialMoviePage?.data?.records || [])
const loading = ref(!initialMoviePage)
const loadError = ref(
  getPreloadErrorMessage(initialMoviePage?.error, '电影列表加载失败'),
)
const pagination = ref(initialMoviePage?.data || {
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
    const preloadedPage = getPreloadedPage('movies-page', {
      page: currentPage.value,
      size: PAGE_SIZE,
    })
    if (preloadedPage) {
      movies.value = preloadedPage.data?.records || []
      pagination.value = preloadedPage.data || {
        page: currentPage.value,
        size: PAGE_SIZE,
        total: 0,
        pages: 0,
      }
      loadError.value = getPreloadErrorMessage(
        preloadedPage.error,
        '电影列表加载失败',
      )
      loading.value = false
      return
    }

    loadMoviePage()
  },
  { immediate: true },
)

async function loadMoviePage() {
  loading.value = true
  loadError.value = ''

  try {
    const { data } = await getMovies({
      page: currentPage.value,
      size: PAGE_SIZE,
    })

    movies.value = data.data.records
    pagination.value = data.data
  } catch (error) {
    movies.value = []
    pagination.value = {
      page: currentPage.value,
      size: PAGE_SIZE,
      total: 0,
      pages: 0,
    }
    loadError.value = getApiErrorMessage(error, '电影列表加载失败')
  } finally {
    loading.value = false
  }
}

function changePage(page) {
  router.push({
    name: 'movies',
    query: {
      page: page > 1 ? String(page) : undefined,
    },
  })
}

function formatDate(date) {
  if (!date) {
    return '上映日期待补'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
  }).format(new Date(`${date}T00:00:00`))
}

function formatDuration(minutes) {
  if (!minutes) {
    return '片长待补'
  }

  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (!hours) {
    return `${minutes} 分钟`
  }

  return rest ? `${hours} 小时 ${rest} 分` : `${hours} 小时`
}

function movieNumber(index) {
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
  <SiteShell content-class="movies-content">
    <section class="movies-hero">
      <div>
        <p class="eyebrow">JAY · CINEMA</p>
        <h1>故事散场之后，<br /><em>镜头还在继续</em>。</h1>
        <p>
          从琴房里的秘密，到天台上的浪漫。电影把旋律变成画面，也让另一个周杰伦宇宙留下来。
        </p>
      </div>

      <div class="movies-hero__reel" aria-label="电影总数">
        <span>{{ String(pagination.total).padStart(2, '0') }}</span>
        <small>FILMS IN ORBIT</small>
      </div>
    </section>

    <section class="movies-library" aria-labelledby="movies-heading">
      <div class="section-heading">
        <div>
          <p class="eyebrow">SCREENING ROOM</p>
          <h2 id="movies-heading">星球放映室</h2>
        </div>
        <p>胶片持续转动中</p>
      </div>

      <ContentState
        :loading="loading"
        :error="loadError"
        :empty="!loading && !loadError && movies.length === 0"
        loading-text="正在装片，灯光即将暗下…"
        empty-title="放映室暂时没有影片"
        empty-description="下一场电影还在赶来的路上。"
        @retry="loadMoviePage"
      >
        <div class="movie-grid">
          <article
            v-for="(movie, index) in movies"
            :key="movie.id"
            class="movie-card"
          >
            <div class="movie-poster">
              <img
                v-if="movie.posterUrl"
                :src="movie.posterUrl"
                :alt="`《${movie.title}》海报`"
              />
              <div v-else class="movie-poster__placeholder" aria-hidden="true">
                <span>{{ movie.title.slice(0, 1) }}</span>
                <i></i>
                <i></i>
              </div>
              <small>FILM {{ movieNumber(index) }}</small>
            </div>

            <div class="movie-card__body">
              <p class="movie-card__date">{{ formatDate(movie.releaseDate) }}</p>
              <div class="movie-card__title-row">
                <h3>{{ movie.title }}</h3>
                <span aria-hidden="true">开发中</span>
              </div>
              <p class="movie-card__director">导演 · {{ movie.director || '待补充' }}</p>
              <div class="movie-card__footer">
                <span>{{ formatDuration(movie.durationMinutes) }}</span>
                <small>NO. {{ String(movie.id).padStart(3, '0') }}</small>
              </div>
            </div>
            <button
              type="button"
              class="movie-card__action"
              :aria-label="`${movie.title}，该模块开发中`"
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
        unit="部"
        @change="changePage"
      />
    </section>
  </SiteShell>
</template>
