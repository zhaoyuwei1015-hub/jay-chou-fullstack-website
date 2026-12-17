<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import ContentState from '../components/ContentState.vue'
import SiteShell from '../components/SiteShell.vue'
import { getApiErrorMessage } from '../api/http'
import { getMovie } from '../api/movies'

const route = useRoute()
const movie = ref(null)
const loading = ref(false)
const loadError = ref('')

const releaseDate = computed(() => {
  if (!movie.value?.releaseDate) {
    return '上映日期待补'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${movie.value.releaseDate}T00:00:00`))
})

const formattedDuration = computed(() => {
  const minutes = movie.value?.durationMinutes

  if (!minutes) {
    return '片长待补'
  }

  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return hours
    ? `${hours} 小时${rest ? ` ${rest} 分` : ''}`
    : `${minutes} 分钟`
})

watch(
  () => route.params.id,
  () => {
    loadMovieDetail()
  },
  { immediate: true },
)

async function loadMovieDetail() {
  loading.value = true
  loadError.value = ''
  movie.value = null

  try {
    const { data } = await getMovie(route.params.id)
    movie.value = data.data
  } catch (error) {
    loadError.value = getApiErrorMessage(error, '电影详情加载失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <SiteShell content-class="movie-detail-content">
    <ContentState
      :loading="loading"
      :error="loadError"
      :empty="!loading && !loadError && !movie"
      loading-text="正在放映这部电影…"
      empty-title="没有找到这部电影"
      @retry="loadMovieDetail"
    >
      <template v-if="movie">
        <RouterLink class="back-link" to="/movies">← 返回电影列表</RouterLink>

        <section class="movie-detail-hero">
          <div class="movie-detail-poster">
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
          </div>

          <div class="movie-detail-hero__copy">
            <p class="eyebrow">JAY CINEMA · {{ String(movie.id).padStart(3, '0') }}</p>
            <h1>{{ movie.title }}</h1>
            <p>{{ releaseDate }}</p>

            <dl class="movie-facts">
              <div>
                <dt>导演</dt>
                <dd>{{ movie.director || '待补充' }}</dd>
              </div>
              <div>
                <dt>片长</dt>
                <dd>{{ formattedDuration }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>已收录</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="movie-description">
          <p class="eyebrow">ABOUT THIS FILM</p>
          <p>{{ movie.description || '这部电影的简介还没有补全。' }}</p>
        </section>

        <section class="detail-placeholder">
          <span>DETAIL PAGE · IN PROGRESS</span>
          <h2>电影详情正在建设</h2>
          <p>
            电影数据、海报占位和路由已经接通。演员表、剧照、幕后故事和关联音乐会等视觉风格确定后再补充。
          </p>
        </section>
      </template>
    </ContentState>
  </SiteShell>
</template>
