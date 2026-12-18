<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

import ContentPagination from '../components/ContentPagination.vue'
import ContentState from '../components/ContentState.vue'
import PillNav from '../components/PillNav.vue'
import SiteShell from '../components/SiteShell.vue'
import SongSilkGallery from '../components/SongSilkGallery.vue'
import { getAlbums } from '../api/albums'
import { getApiErrorMessage } from '../api/http'
import { getSongs } from '../api/songs'
import {
  getPreloadedPage,
  getPreloadErrorMessage,
} from '../utils/contentPreload'

const PAGE_SIZE = 12
const navItems = [
  { label: '首页', href: '/' },
  { label: '歌曲', href: '/songs' },
  { label: '专辑', href: '/albums' },
  { label: '电影', href: '/movies' },
  { label: '书籍', href: '/books' },
  { label: '奖项', href: '/awards' },
  { label: '合作', href: '/external-works' },
  { label: '我的星球', href: '/profile' },
]

const route = useRoute()
const router = useRouter()
const pageFromRoute = () => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value > 0 ? value : 1
}
const albumFromRoute = () => {
  const value = Number(route.query.albumId)
  return Number.isInteger(value) && value > 0 ? value : null
}
const keywordFromRoute = () => String(route.query.keyword || '').trim()
const initialSongPage = getPreloadedPage('songs-page', {
  page: pageFromRoute(),
  size: PAGE_SIZE,
  albumId: albumFromRoute(),
  keyword: keywordFromRoute(),
})
const initialAlbumOptions = getPreloadedPage('album-options', {
  page: 1,
  size: 100,
})

const songs = ref(initialSongPage?.data?.records || [])
const albums = ref(initialAlbumOptions?.data?.records || [])
const indexSection = ref(null)
const loading = ref(!initialSongPage)
const albumsLoading = ref(!initialAlbumOptions)
const loadError = ref(getPreloadErrorMessage(initialSongPage?.error, '歌曲列表加载失败'))
const albumsError = ref(getPreloadErrorMessage(initialAlbumOptions?.error, '专辑筛选暂时不可用'))
const pagination = ref(initialSongPage?.data || {
  page: 1,
  size: PAGE_SIZE,
  total: 0,
  pages: 0,
})
const searchInput = ref(keywordFromRoute())
let parallaxFrame = 0
let reducedMotion = false
let parallaxY = 88
let indexDocumentTop = 0
let lastParallaxTimestamp = 0

const albumFilter = computed({
  get: () => albumFromRoute() ? String(albumFromRoute()) : '',
  set: (value) => router.push({
    name: 'songs',
    query: {
      albumId: value || undefined,
      keyword: keywordFromRoute() || undefined,
      page: undefined,
    },
  }),
})
const resultTitle = computed(() => {
  const album = albums.value.find((item) => item.id === albumFromRoute())
  const keyword = keywordFromRoute()
  const albumTitleText = album ? `《${album.title}》` : ''
  if (keyword && albumTitleText) {
    return `${albumTitleText}中包含“${keyword}”的歌曲`
  }
  if (keyword) return `包含“${keyword}”的歌曲`
  return albumTitleText ? `${albumTitleText}收录曲目` : '全部歌曲'
})
const currentAlbumFilterLabel = computed(() => {
  const album = albums.value.find((item) => item.id === albumFromRoute())
  return album?.title || '全部专辑'
})

watch(
  () => [route.query.page, route.query.albumId, route.query.keyword],
  () => {
    searchInput.value = keywordFromRoute()
    const cached = getPreloadedPage('songs-page', {
      page: pageFromRoute(),
      size: PAGE_SIZE,
      albumId: albumFromRoute(),
      keyword: keywordFromRoute(),
    })
    if (cached) {
      songs.value = cached.data?.records || []
      pagination.value = cached.data || { page: pageFromRoute(), size: PAGE_SIZE, total: 0, pages: 0 }
      loadError.value = getPreloadErrorMessage(cached.error, '歌曲列表加载失败')
      loading.value = false
      return
    }
    loadSongPage()
  },
  { immediate: true },
)

onMounted(() => {
  if (!initialAlbumOptions) loadAlbumOptions()
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  measureIndexPosition()
  window.addEventListener('scroll', scheduleParallaxUpdate, { passive: true })
  window.addEventListener('resize', handleParallaxResize, { passive: true })
  scheduleParallaxUpdate()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', scheduleParallaxUpdate)
  window.removeEventListener('resize', handleParallaxResize)
  if (parallaxFrame) window.cancelAnimationFrame(parallaxFrame)
})

function measureIndexPosition() {
  const section = indexSection.value
  if (!section) return
  let top = 0
  let element = section
  while (element) {
    top += element.offsetTop
    element = element.offsetParent
  }
  indexDocumentTop = top
}

function handleParallaxResize() {
  measureIndexPosition()
  scheduleParallaxUpdate()
}

function scheduleParallaxUpdate() {
  if (parallaxFrame) return
  lastParallaxTimestamp = 0
  parallaxFrame = window.requestAnimationFrame(updateSongsParallax)
}

function updateSongsParallax(timestamp) {
  parallaxFrame = 0
  const section = indexSection.value
  if (!section) return

  if (reducedMotion) {
    section.style.setProperty('--index-parallax-y', '0px')
    parallaxY = 0
    return
  }

  if (!lastParallaxTimestamp) lastParallaxTimestamp = timestamp
  const elapsed = Math.min(
    0.05,
    Math.max(1 / 120, (timestamp - lastParallaxTimestamp) / 1000),
  )
  lastParallaxTimestamp = timestamp
  const layoutTop = indexDocumentTop - window.scrollY
  const revealDistance = Math.max(1, window.innerHeight * 1.05)
  const reveal = Math.min(
    1,
    Math.max(0, (window.innerHeight - layoutTop) / revealDistance),
  )
  const targetY = (1 - reveal) * 88
  parallaxY += (targetY - parallaxY) * (1 - Math.exp(-elapsed * 14))
  if (Math.abs(targetY - parallaxY) < 0.05) parallaxY = targetY

  section.style.setProperty(
    '--index-parallax-y',
    `${parallaxY.toFixed(2)}px`,
  )

  if (Math.abs(targetY - parallaxY) >= 0.05) {
    parallaxFrame = window.requestAnimationFrame(updateSongsParallax)
  }
}

async function loadSongPage() {
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await getSongs({
      page: pageFromRoute(),
      size: PAGE_SIZE,
      albumId: albumFromRoute(),
      keyword: keywordFromRoute(),
    })
    songs.value = data.data.records
    pagination.value = data.data
  } catch (error) {
    songs.value = []
    pagination.value = { page: pageFromRoute(), size: PAGE_SIZE, total: 0, pages: 0 }
    loadError.value = getApiErrorMessage(error, '歌曲列表加载失败')
  } finally {
    loading.value = false
  }
}

async function loadAlbumOptions() {
  albumsLoading.value = true
  albumsError.value = ''
  try {
    const { data } = await getAlbums()
    albums.value = data.data.records
  } catch (error) {
    albumsError.value = getApiErrorMessage(error, '专辑筛选暂时不可用')
  } finally {
    albumsLoading.value = false
  }
}

function changePage(page) {
  router.push({
    name: 'songs',
    query: {
      ...route.query,
      keyword: keywordFromRoute() || undefined,
      page: page > 1 ? String(page) : undefined,
    },
  })
}

function applySearch() {
  const keyword = searchInput.value.trim()
  router.push({
    name: 'songs',
    query: {
      ...route.query,
      keyword: keyword || undefined,
      page: undefined,
    },
  })
}

function clearSearch() {
  searchInput.value = ''
  applySearch()
}

function albumTitle(albumId) {
  return albums.value.find((album) => album.id === albumId)?.title || '专辑 #' + albumId
}

function formatDuration(seconds) {
  if (!seconds) return '时长待补'
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

function trackNumber(index) {
  return String((pagination.value.page - 1) * pagination.value.size + index + 1).padStart(2, '0')
}

function showUnderConstruction() {
  ElMessage({
    message: '正在建设中，敬请期待。',
    type: 'info',
    grouping: true,
  })
}
</script>

<template>
  <SiteShell content-class="songs-stage-content" tone="archive" minimal :content-reveal="false">
    <header class="songs-page-header">
      <PillNav
        :items="navItems"
        active-href="/songs"
        item-style="pill"
        hover-effect="fill"
        indicator="dot"
        logo-alt="返回周杰伦星球首页"
        aria-label="歌曲页主导航"
      />
    </header>

    <main class="songs-page">
      <SongSilkGallery />

      <section
        ref="indexSection"
        class="songs-index"
        aria-labelledby="songs-index-title"
      >
        <header class="songs-index__header">
          <div>
            <p class="songs-index__eyebrow">JAY CHOU · SONG INDEX</p>
            <h1 id="songs-index-title">旋律目录</h1>
          </div>
          <div class="songs-index__tools">
            <span>{{ loading ? '—' : pagination.total }} TRACKS</span>
            <form
              class="songs-index__search"
              role="search"
              @submit.prevent="applySearch"
            >
              <el-input
                v-model="searchInput"
                class="songs-index__search-input"
                clearable
                aria-label="搜索歌曲"
                placeholder="歌名、专辑或年份"
                @clear="clearSearch"
              />
              <button type="submit">搜索</button>
            </form>
            <el-select
              v-model="albumFilter"
              class="songs-index__filter"
              popper-class="archive-select-popper"
              :fit-input-width="false"
              placeholder="全部专辑"
              :loading="albumsLoading"
              aria-label="按专辑筛选歌曲"
            >
              <template #header>
                <div class="archive-album-menu__header">
                  <span class="archive-album-menu__mark" aria-hidden="true">J</span>
                  <div class="archive-album-menu__heading">
                    <span>ALBUM MENU</span>
                    <strong>{{ currentAlbumFilterLabel }}</strong>
                  </div>
                  <i aria-hidden="true"></i>
                </div>
              </template>
              <el-option label="全部专辑" value="">
                <span class="archive-option__title">全部专辑</span>
                <small class="archive-option__meta">
                  {{ albumFilter === '' ? '正在浏览' : '查看曲目' }}
                </small>
              </el-option>
              <el-option
                v-for="album in albums"
                :key="album.id"
                :label="album.title"
                :value="String(album.id)"
              >
                <span class="archive-option__title">{{ album.title }}</span>
                <small class="archive-option__meta">
                  {{ albumFilter === String(album.id) ? '正在浏览' : '查看曲目' }}
                </small>
              </el-option>
            </el-select>
          </div>
        </header>

        <p class="songs-index__current">{{ resultTitle }}</p>
        <p v-if="albumsError" class="songs-index__notice" role="status">{{ albumsError }}</p>
        <ContentState
          :loading="loading"
          :error="loadError"
          :empty="!loading && !loadError && songs.length === 0"
          loading-text="正在整理歌曲…"
          empty-title="这里还没有曲目"
          empty-description="可以切换专辑，或回到全部歌曲继续浏览。"
          @retry="loadSongPage"
        >
          <div class="songs-index__list">
            <button
              v-for="(song, index) in songs"
              :key="song.id"
              type="button"
              class="song-index-row"
              @click="showUnderConstruction"
            >
              <span class="song-index-row__number">{{ trackNumber(index) }}</span>
              <span class="song-index-row__title">{{ song.title }}</span>
              <span class="song-index-row__album">{{ albumTitle(song.albumId) }}</span>
              <span class="song-index-row__duration">{{ formatDuration(song.durationSeconds) }}</span>
              <span class="song-index-row__arrow" aria-hidden="true">↗</span>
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
    </main>
  </SiteShell>
</template>

<style scoped>
.songs-page-header { position: fixed; z-index: 20; top: 22px; left: 0; display: flex; width: 100%; justify-content: center; pointer-events: none; }
.songs-page-header :deep(.pill-nav) { pointer-events: auto; }
.songs-page { width: 100%; overflow: visible; background: #f5f5f7; color: #1d1d1f; }
.songs-index { --index-parallax-y: 88px; position: relative; z-index: 4; width: 100%; margin: -34vh 0 0; padding: 124px max(32px, calc((100% - 1180px) / 2)) 96px; background: #f5f5f7; transform: translate3d(0,var(--index-parallax-y),0); will-change: transform; mask-image: linear-gradient(to bottom,transparent 0,#000 72px); -webkit-mask-image: linear-gradient(to bottom,transparent 0,#000 72px); }
.songs-index__header { display: flex; align-items: end; justify-content: space-between; gap: 32px; padding-bottom: 20px; border-bottom: 1px solid rgba(29,29,31,.18); }
.songs-index__eyebrow { margin: 0 0 10px; font: 600 9px/1.4 Arial,sans-serif; letter-spacing: .18em; color: #77777c; }
.songs-index h1 { margin: 0; font-size: clamp(38px, 4vw, 56px); line-height: .94; font-weight: 500; letter-spacing: -.06em; }
.songs-index__tools { display: flex; align-items: center; justify-content: flex-end; gap: 14px; padding-bottom: 2px; font: 600 9px/1 Arial,sans-serif; letter-spacing: .12em; }
.songs-index__search { display: flex; width: min(340px, 33vw); gap: 7px; }
.songs-index__search-input { min-width: 0; flex: 1; }
.songs-index__search :deep(.el-input__wrapper) { min-height: 36px; padding: 0 13px; border-radius: 999px; background: rgba(255,255,255,.72); box-shadow: 0 0 0 1px rgba(29,29,31,.12) inset; }
.songs-index__search :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px rgba(29,29,31,.48) inset; }
.songs-index__search :deep(.el-input__inner) { font-size: 11px; letter-spacing: 0; }
.songs-index__search button { min-height: 36px; padding: 0 15px; border: 1px solid #1d1d1f; border-radius: 999px; background: #1d1d1f; color: #fff; font: 500 10px/1 Arial,sans-serif; cursor: pointer; transition: background-color 180ms ease, color 180ms ease; }
.songs-index__search button:hover { background: transparent; color: #1d1d1f; }
.songs-index__search button:focus-visible { outline: 2px solid #1d1d1f; outline-offset: 3px; }
.songs-index__filter { width: 180px; }
.songs-index__filter :deep(.el-select__wrapper) { min-height: 36px; padding: 0 13px; border-radius: 999px; background: rgba(255,255,255,.72); box-shadow: 0 0 0 1px rgba(29,29,31,.12) inset; }
.songs-index__filter :deep(.el-select__wrapper.is-focused) { box-shadow: 0 0 0 1px rgba(29,29,31,.48) inset; }
.songs-index__filter :deep(.el-select__selected-item) { color: #1d1d1f; font-size: 11px; }
.songs-index__filter :deep(.el-select__placeholder) { color: #8d8d92; font-size: 11px; }
.songs-index__filter :deep(.el-select__caret) { color: #1d1d1f; }
.songs-index__current { min-height: 18px; margin: 22px 0 10px; color: #77777c; font-size: 12px; }
.songs-index__notice { color: #9d3128; font-size: 12px; }
.songs-index__list { border-top: 1px solid rgba(29,29,31,.12); }
.song-index-row { display: grid; grid-template-columns: 52px minmax(0,1fr) minmax(160px, .45fr) 58px 18px; width: 100%; gap: 16px; align-items: center; min-height: 54px; padding: 0; border: 0; border-bottom: 1px solid rgba(29,29,31,.1); appearance: none; background: transparent; color: inherit; font: inherit; text-align: left; text-decoration: none; cursor: pointer; transition: padding 180ms ease, background-color 180ms ease; }
.song-index-row:hover,.song-index-row:focus-visible { padding-inline: 12px; background: #fff; }
.song-index-row__number,.song-index-row__album,.song-index-row__duration { color: #77777c; font: 500 11px/1.2 Arial,sans-serif; font-variant-numeric: tabular-nums; }
.song-index-row__title { overflow: hidden; font-size: clamp(16px, 1.4vw, 20px); line-height: 1.2; letter-spacing: -.02em; text-overflow: ellipsis; white-space: nowrap; }
.song-index-row__arrow { font-size: 14px; opacity: 0; transform: translate(-4px,4px); transition: opacity 180ms ease,transform 180ms ease; }
.song-index-row:hover .song-index-row__arrow,.song-index-row:focus-visible .song-index-row__arrow { opacity: 1; transform: none; }
.songs-index :deep(.content-state) { min-height: 220px; border: 0; border-bottom: 1px solid rgba(29,29,31,.12); border-radius: 0; background: transparent; color: #1d1d1f; }
.songs-index :deep(.content-state h2) { font-size: 28px; }
.songs-index :deep(.content-state__icon) { color: #a33b32; }
.songs-index :deep(.ghost-action.el-button) { border-radius: 999px; }
.songs-index :deep(.content-pagination) { margin-top: 20px; }
.songs-index :deep(.content-pagination p) { color: #77777c; }
.songs-index :deep(.content-pagination .el-pagination) { --el-pagination-bg-color: transparent; --el-pagination-button-color: #1d1d1f; --el-pagination-hover-color: #a33b32; }
.songs-index :deep(.content-pagination .el-pagination.is-background .btn-next),
.songs-index :deep(.content-pagination .el-pagination.is-background .btn-prev),
.songs-index :deep(.content-pagination .el-pagination.is-background .el-pager li) { border: 1px solid rgba(29,29,31,.15); border-radius: 999px; background: transparent; }
.songs-index :deep(.content-pagination .el-pagination.is-background .el-pager li.is-active) { border-color: #1d1d1f; background: #1d1d1f; color: #fff; }
@media (max-width: 1080px) {
  .songs-index__header { align-items: start; flex-direction: column; gap: 22px; }
  .songs-index__tools { width: 100%; }
  .songs-index__search { flex: 1; width: auto; }
}
@media (max-width: 720px) {
  .songs-index { margin-top: -20vh; padding: 90px 20px 80px; }
  .songs-index__header { align-items: start; flex-direction: column; gap: 24px; }
  .songs-index h1 { font-size: clamp(36px, 11vw, 48px); }
  .songs-index__tools { width: 100%; justify-content: space-between; }
  .songs-index__tools > span { display: none; }
  .songs-index__search { width: auto; flex: 1; }
  .songs-index__filter { width: min(180px, 58vw); }
  .song-index-row { grid-template-columns: 30px minmax(0,1fr) auto 16px; gap: 10px; min-height: 50px; }
  .song-index-row__album { display: none; }
  .song-index-row__title { font-size: 17px; }
  .song-index-row__duration { font-size: 10px; }
}
@media (prefers-reduced-motion: reduce) { .song-index-row,.song-index-row__arrow { transition: none; } }
</style>
