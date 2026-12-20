<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'

import AlbumDetailNav from '../components/AlbumDetailNav.vue'
import { getAlbum } from '../api/albums'
import { getApiErrorMessage } from '../api/http'
import { getSongs } from '../api/songs'
import { getAlbumExperience } from '../data/albumEditorial'
import { getAlbumCoverUrl } from '../utils/albumCovers'
import { uncoverAlbumTransition } from '../utils/albumTransition'
import { drawDissolveGrid } from '../utils/dissolveGrid'
import {
  DEFAULT_ALBUM_THEME,
  extractAlbumTheme,
  extractAlbumThemeFromVideo,
} from '../utils/albumTheme'

const INITIAL_NAV_MESSAGE = '看看小视频，看完滑动鼠标滚轮试试'
const VIDEO_CROSSFADE_SECONDS = 0.92
const VIDEO_CROSSFADE_MS = 920
const DISSOLVE_GRID_SIZE = 6

const route = useRoute()
const experienceRoot = ref(null)
const album = ref(null)
const songs = ref([])
const loading = ref(true)
const loadError = ref('')
const isDenseNav = ref(false)
const showAlbumTitle = ref(false)
const activeModule = ref('story')
const navMessage = ref(INITIAL_NAV_MESSAGE)
const filmTrack = ref(null)
const dissolveCanvas = ref(null)
const readingShell = ref(null)
const filmProgress = ref(0)
const showNavVeil = ref(false)
const videoRefs = ref([])
const playingVideoIndex = ref(0)
const incomingVideoIndex = ref(-1)
const crossfading = ref(false)
const filmInView = ref(true)
const themePalette = ref(DEFAULT_ALBUM_THEME)

let loopFrame = null
let crossfadeTimer = null
let scrollFrame = null
let revealObserver = null
let motionQuery = null
let lastDissolveAt = 0
let themeRequestId = 0

const coverUrl = computed(() => getAlbumCoverUrl(album.value))
const albumYear = computed(() =>
  album.value?.releaseDate ? String(album.value.releaseDate).slice(0, 4) : '年份待补',
)
const releaseDate = computed(() => {
  if (!album.value?.releaseDate) {
    return '发行日期待补'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${album.value.releaseDate}T00:00:00`))
})
const editorial = computed(() =>
  getAlbumExperience(album.value, songs.value, coverUrl.value),
)
const videoLayerCount = computed(() => (
  editorial.value.isSunChild ? 2 : 1
))
const themeStyle = computed(() => ({
  '--album-cover': coverUrl.value ? `url("${coverUrl.value}")` : 'none',
  '--paper': themePalette.value.paper,
  '--ink': themePalette.value.ink,
  '--muted': themePalette.value.muted,
  '--theme': themePalette.value.accent,
  '--theme-soft': themePalette.value.soft,
  '--theme-deep': themePalette.value.deep,
}))
const staticTitleStyle = computed(() => ({
  '--album-title-count': Math.max([...(album.value?.title || '专辑')].length, 1),
}))
function applyFilmStyles(progress) {
  const root = experienceRoot.value
  if (!root) {
    return
  }

  root.style.setProperty('--film-progress', progress.toFixed(4))
  root.style.setProperty('--film-title-y', `${(-progress * 100).toFixed(2)}vh`)
  root.style.setProperty(
    '--film-title-opacity',
    Math.max(0, 1 - Math.max(0, progress - 0.66) / 0.24).toFixed(3),
  )
}

async function updateAlbumTheme(url) {
  const requestId = ++themeRequestId
  themePalette.value = DEFAULT_ALBUM_THEME
  const palette = await extractAlbumTheme(url)
  if (requestId === themeRequestId) {
    themePalette.value = palette
  }
}

async function updateVideoAlbumTheme(videoUrl, fallbackUrl) {
  const requestId = ++themeRequestId
  themePalette.value = DEFAULT_ALBUM_THEME
  const videoPalette = await extractAlbumThemeFromVideo(videoUrl)
  const palette = videoPalette || await extractAlbumTheme(fallbackUrl)
  if (requestId === themeRequestId) {
    themePalette.value = palette
  }
}

function buildDissolvePayload(progress) {
  const canvas = dissolveCanvas.value
  if (!canvas) {
    return null
  }

  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) {
    return null
  }

  const width = Math.max(1, Math.round(rect.width))
  const height = Math.max(1, Math.round(rect.height))
  const paperTop = readingShell.value?.getBoundingClientRect().top
  return {
    width,
    height,
    progress,
    front: Number.isFinite(paperTop) ? paperTop : height * (1 - progress),
    gridSize: DISSOLVE_GRID_SIZE,
  }
}

function drawDissolveLocally(payload) {
  const canvas = dissolveCanvas.value
  if (!canvas || !payload) {
    return
  }
  const { width, height } = payload
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }

  drawDissolveGrid(canvas.getContext('2d'), payload)
}

function requestDissolveDraw(progress, force = false) {
  const now = performance.now()
  if (!force && now - lastDissolveAt < 24) {
    return
  }

  const payload = buildDissolvePayload(progress)
  if (!payload) {
    return
  }

  drawDissolveLocally(payload)
  lastDissolveAt = now
}

watch(
  () => route.params.id,
  loadAlbumDetail,
  { immediate: true },
)

async function loadAlbumDetail() {
  loading.value = true
  loadError.value = ''
  album.value = null
  songs.value = []
  filmProgress.value = 0
  applyFilmStyles(0)
  stopVideoLoop()
  themeRequestId += 1
  themePalette.value = DEFAULT_ALBUM_THEME

  try {
    const [albumResult, songResult] = await Promise.all([
      getAlbum(route.params.id),
      getSongs({
        page: 1,
        size: 100,
        albumId: route.params.id,
      }),
    ])

    album.value = albumResult.data.data
    songs.value = [...(songResult.data.data.records || [])].sort(
      (left, right) => Number(left.id) - Number(right.id),
    )

    loading.value = false
    if (album.value?.title !== '太阳之子') {
      if (editorial.value.media.mode === 'video') {
        void updateVideoAlbumTheme(
          editorial.value.media.videoUrl,
          coverUrl.value,
        )
      } else {
        void updateAlbumTheme(coverUrl.value)
      }
    }
    await nextTick()
    initializePageMotion()
    uncoverAlbumTransition()
    initializeVideoLoop()
  } catch (error) {
    loadError.value = getApiErrorMessage(error, '专辑详情加载失败')
    uncoverAlbumTransition()
  } finally {
    loading.value = false
  }
}

function initializePageMotion() {
  revealObserver?.disconnect()
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          revealObserver.unobserve(entry.target)
        }
      })
    },
    {
      threshold: 0.08,
      rootMargin: '0px 0px -7% 0px',
    },
  )

  document
    .querySelectorAll('.album-experience .album-reveal')
    .forEach((element) => revealObserver.observe(element))

  updateScrollState()
}

function updateScrollState() {
  scrollFrame = null
  const scrollTop = window.scrollY
  const viewportThreshold = window.innerHeight * 0.42
  const track = filmTrack.value
  const trackScrollDistance = Math.max(
    (track?.offsetHeight || window.innerHeight) - window.innerHeight,
    1,
  )

  filmProgress.value = editorial.value.media
    ? Math.min(1, Math.max(0, scrollTop / trackScrollDistance))
    : 0
  applyFilmStyles(filmProgress.value)
  requestDissolveDraw(
    filmProgress.value,
    filmProgress.value <= 0.004 || filmProgress.value >= 0.996,
  )
  isDenseNav.value = scrollTop > 56
  showNavVeil.value = !editorial.value.media || filmProgress.value >= 0.999
  showAlbumTitle.value = scrollTop > (editorial.value.media ? window.innerHeight * 0.48 : 180)
  const trackHeadingTop =
    document.querySelector('.album-track-two-sticky')?.getBoundingClientRect().top
  const trackHeadingStickTop = window.innerWidth <= 720 ? 102 : 104
  activeModule.value =
    Number.isFinite(trackHeadingTop) && trackHeadingTop <= trackHeadingStickTop + 1
      ? 'tracks'
      : 'story'

  const nextFilmInView = Boolean(
    editorial.value.media
    && filmProgress.value < 0.93
    && track
    && track.getBoundingClientRect().bottom > 0,
  )
  if (nextFilmInView !== filmInView.value) {
    filmInView.value = nextFilmInView
    syncVideoPlayback()
  }

  let nextMessage = editorial.value.media
    ? editorial.value.media.navPrompt || INITIAL_NAV_MESSAGE
    : editorial.value.profile.navPrompt
  const chapters = document.querySelectorAll('.album-experience [data-center-copy]')
  chapters.forEach((chapter) => {
    if (chapter.getBoundingClientRect().top <= viewportThreshold) {
      nextMessage = chapter.dataset.centerCopy || nextMessage
    }
  })
  navMessage.value = nextMessage
  updateModuleLineProgress()
}

function updateModuleLineProgress() {
  const start = window.innerHeight * 0.82
  const end = Math.max(60, window.innerHeight * 0.08)
  const distance = Math.max(start - end, 1)

  document.querySelectorAll('[data-line-progress]').forEach((heading) => {
    const module = document.getElementById(heading.dataset.lineSection)
    const moduleTop = module ? module.getBoundingClientRect().top : start
    const progress = Math.min(
      1,
      Math.max(0, (start - moduleTop) / distance),
    )
    heading.style.setProperty('--module-line-progress', progress.toFixed(3))
  })
}

function handleScroll() {
  if (scrollFrame) {
    return
  }

  scrollFrame = window.requestAnimationFrame(updateScrollState)
}

function setVideoRef(element, index) {
  if (element) {
    videoRefs.value[index] = element
  }
}

function playVideoIfNeeded(video) {
  if (
    !video
    || !filmInView.value
    || document.hidden
    || !video.paused
  ) {
    return
  }

  video.play().catch(() => {
    window.setTimeout(() => {
      if (
        filmInView.value
        && !document.hidden
        && video.paused
      ) {
        video.play().catch(() => undefined)
      }
    }, 240)
  })
}

function handleVideoReady(index) {
  if (index === playingVideoIndex.value) {
    playVideoIfNeeded(videoRefs.value[index])
  }
}

function initializeVideoLoop() {
  stopVideoLoop()
  playingVideoIndex.value = 0
  incomingVideoIndex.value = -1
  crossfading.value = false

  const firstVideo = videoRefs.value[0]
  if (!firstVideo) {
    return
  }

  firstVideo.currentTime = 0
  playVideoIfNeeded(firstVideo)
  loopFrame = window.requestAnimationFrame(monitorVideoLoop)
}

function monitorVideoLoop() {
  const activeVideo = videoRefs.value[playingVideoIndex.value]
  const duration = activeVideo?.duration || 0
  const now = performance.now()

  if (
    filmInView.value
    && !motionQuery?.matches
    && filmProgress.value > 0.004
    && filmProgress.value < 0.996
    && now - lastDissolveAt > 70
  ) {
    requestDissolveDraw(filmProgress.value)
  }

  if (
    filmInView.value
    && !motionQuery?.matches
    && !crossfading.value
    && videoRefs.value.length > 1
    && duration > 1.2
    && activeVideo.currentTime >= duration - VIDEO_CROSSFADE_SECONDS
  ) {
    startVideoCrossfade()
  }

  loopFrame = window.requestAnimationFrame(monitorVideoLoop)
}

function syncVideoPlayback() {
  const activeVideo = videoRefs.value[playingVideoIndex.value]
  const incomingVideo = videoRefs.value[incomingVideoIndex.value]

  if (!filmInView.value) {
    videoRefs.value.forEach((video) => video?.pause())
    return
  }

  playVideoIfNeeded(activeVideo)
  if (incomingVideo && incomingVideo !== activeVideo) {
    playVideoIfNeeded(incomingVideo)
  }
}

async function startVideoCrossfade() {
  if (crossfading.value || videoRefs.value.length < 2) {
    return
  }

  const nextIndex = playingVideoIndex.value === 0 ? 1 : 0
  const nextVideo = videoRefs.value[nextIndex]
  if (!nextVideo) {
    return
  }

  crossfading.value = true
  nextVideo.currentTime = 0

  try {
    await nextVideo.play()
  } catch {
    crossfading.value = false
    return
  }

  incomingVideoIndex.value = nextIndex
  window.clearTimeout(crossfadeTimer)
  crossfadeTimer = window.setTimeout(() => {
    const previousIndex = playingVideoIndex.value
    const previousVideo = videoRefs.value[previousIndex]
    previousVideo?.pause()
    if (previousVideo) {
      previousVideo.currentTime = 0
    }
    playingVideoIndex.value = nextIndex
    incomingVideoIndex.value = -1
    crossfading.value = false
  }, VIDEO_CROSSFADE_MS)
}

function handleVideoEnded(index) {
  if (crossfading.value || index !== playingVideoIndex.value) {
    return
  }

  const video = videoRefs.value[index]
  if (!video) {
    return
  }

  video.currentTime = 0
  video.play().catch(() => undefined)
}

function videoClass(index) {
  return {
    'is-playing': index === playingVideoIndex.value && !crossfading.value,
    'is-fading-out': crossfading.value && index === playingVideoIndex.value,
    'is-fading-in': crossfading.value && index === incomingVideoIndex.value,
  }
}

function stopVideoLoop() {
  window.cancelAnimationFrame(loopFrame)
  window.clearTimeout(crossfadeTimer)
  loopFrame = null
  crossfadeTimer = null
  crossfading.value = false
  incomingVideoIndex.value = -1
}

function formatDuration(seconds) {
  if (!seconds) {
    return '时长待补'
  }

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function trackNumber(index) {
  return String(index + 1).padStart(2, '0')
}

function showUnderConstruction() {
  ElMessage({
    message: '正在建设中，敬请期待。',
    type: 'info',
    grouping: true,
  })
}

function handleDocumentVisibilityChange() {
  if (!document.hidden) {
    syncVideoPlayback()
  }
}

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleScroll, { passive: true })
  document.addEventListener('visibilitychange', handleDocumentVisibilityChange)
})

onBeforeUnmount(() => {
  revealObserver?.disconnect()
  stopVideoLoop()
  window.cancelAnimationFrame(scrollFrame)
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('resize', handleScroll)
  document.removeEventListener('visibilitychange', handleDocumentVisibilityChange)
})
</script>

<template>
  <main
    ref="experienceRoot"
    class="album-experience"
    :style="themeStyle"
    :class="{ 'has-film': editorial.media }"
  >
    <div
      class="album-nav-veil"
      :class="{ 'is-visible': showNavVeil }"
      aria-hidden="true"
    ></div>
    <AlbumDetailNav
      :album-id="album?.id || route.params.id"
      :album-title="album?.title || ''"
      :album-year="albumYear"
      :center-text="navMessage"
      :dense="isDenseNav"
      :on-paper="showNavVeil"
      :show-album-title="showAlbumTitle"
    />

    <p v-if="loading" class="visually-hidden" role="status">正在加载专辑详情</p>

    <section v-else-if="loadError" class="album-experience__status" role="alert">
      <p>{{ loadError }}</p>
      <div>
        <button type="button" @click="loadAlbumDetail">重新加载</button>
        <RouterLink to="/albums">返回专辑</RouterLink>
      </div>
    </section>

    <template v-else-if="album">
      <div
        v-if="editorial.media"
        ref="filmTrack"
        class="album-film-track"
        :data-center-copy="editorial.media.navPrompt"
      >
        <section
          class="album-film"
          :class="{
            'album-film--placeholder': editorial.media.mode === 'placeholder',
            [`album-film--title-${editorial.titleLayout}`]:
              Boolean(editorial.titleLayout),
          }"
          :aria-label="
            editorial.media.mode === 'video'
              ? `《${album.title}》官方 MV 片段`
              : `《${album.title}》影像占位`
          "
        >
          <div
            v-if="editorial.media.mode === 'video'"
            class="album-film__videos"
            aria-hidden="true"
          >
            <video
              v-for="(_, index) in videoLayerCount"
              :key="index"
              :ref="(element) => setVideoRef(element, index)"
              class="album-film__video"
              :class="videoClass(index)"
              :poster="editorial.isSunChild ? editorial.media.posterUrl : undefined"
              :autoplay="!editorial.isSunChild"
              muted
              :loop="!editorial.isSunChild"
              playsinline
              preload="auto"
              @loadeddata="handleVideoReady(index)"
              @canplay="handleVideoReady(index)"
              @ended="handleVideoEnded(index)"
            >
              <source :src="editorial.media.videoUrl" type="video/mp4" />
            </video>
          </div>
          <div
            v-else
            class="album-film__still-field"
            aria-hidden="true"
          >
            <figure
              v-for="image in editorial.media.images"
              :key="image.index"
              class="album-film__still"
              :style="{ '--still-slot': image.slot }"
            >
              <img :src="image.url" alt="" />
            </figure>
          </div>

          <canvas
            ref="dissolveCanvas"
            class="album-film__dissolve-canvas"
            aria-hidden="true"
          ></canvas>
          <div class="album-film__shade" aria-hidden="true"></div>
          <div
            v-if="editorial.media.mode === 'placeholder'"
            class="album-film__placeholder"
          >
            <span>{{ editorial.media.frameLabel }}</span>
            <strong>{{ editorial.media.placeholderTitle }}</strong>
            <p>{{ editorial.media.placeholderNote }}</p>
          </div>

          <div class="album-film__title">
            <div class="album-film__title-inner">
              <h1 :style="staticTitleStyle">{{ album.title }}</h1>
              <span class="album-film__volume">
                Vol. {{ String(editorial.media.volume).padStart(2, '0') }}
              </span>
            </div>
          </div>
        </section>
      </div>

      <section
        v-else
        class="album-static-film"
        :data-center-copy="`《${album.title}》详情信息，往下看看`"
      >
        <div class="album-static-film__cover"></div>
        <div class="album-static-film__copy">
          <p>{{ releaseDate }}</p>
          <h1 :style="staticTitleStyle">{{ album.title }}</h1>
          <span>{{ editorial.headline }}</span>
        </div>
      </section>

      <div ref="readingShell" class="album-reading-shell">
        <div class="album-header-stack">
          <header
            class="album-module__heading"
            :class="{ 'is-active': activeModule === 'story' }"
            :aria-current="activeModule === 'story' ? 'location' : undefined"
            data-line-progress
            data-line-section="album-story"
          >
            <span>{{ editorial.profile.index }}</span>
            <h2>
              {{ editorial.profile.heading }}
              <i>{{ editorial.profile.label }}</i>
            </h2>
            <p>ALBUM NOTES / {{ albumYear }}</p>
          </header>
        </div>

      <section
        id="album-story"
        class="album-module album-module--info"
        :data-center-copy="editorial.profile.navPrompt"
      >
        <article
          id="album-notes"
          class="album-album-notes album-reveal"
          :data-center-copy="editorial.profile.navPrompt"
        >
          <header class="album-album-notes__lead">
            <h3>{{ editorial.profile.title }}</h3>
            <div class="album-album-notes__intro">
              <p>{{ editorial.profile.intro }}</p>
              <blockquote>{{ editorial.profile.quote }}</blockquote>
            </div>
          </header>

          <dl class="album-facts">
            <div
              v-for="fact in editorial.profile.facts"
              :key="fact.label"
            >
              <dt>{{ fact.label }}</dt>
              <dd>{{ fact.value }}</dd>
            </div>
          </dl>

          <div class="album-story-grid">
            <article
              v-for="chapter in editorial.profile.chapters"
              :key="chapter.number"
            >
              <div class="album-story-grid__meta">
                <span>{{ chapter.number }}</span>
                <small>{{ chapter.label }}</small>
              </div>
              <h4>{{ chapter.title }}</h4>
              <p>{{ chapter.body }}</p>
            </article>
          </div>

          <div class="album-album-notes__foot">
            <img
              v-if="coverUrl"
              :src="coverUrl"
              :alt="`《${album.title}》专辑封面`"
            />
            <div>
              <span>JAY CHOU / {{ albumYear }}</span>
              <strong>{{ album.title }}</strong>
            </div>
          </div>
        </article>
      </section>

      <section
        id="album-tracks"
        class="album-module album-module--tracks"
        :data-center-copy="editorial.tracks[0]?.prompt || '从第一首歌开始听吧'"
      >
        <div class="album-track-two-sticky">
          <header
            class="album-module__heading"
            :class="{ 'is-active': activeModule === 'tracks' }"
            :aria-current="activeModule === 'tracks' ? 'location' : undefined"
            data-line-progress
            data-line-section="album-tracks"
          >
            <span>TRACK 02</span>
            <h2>
              歌里的光
              <i>THE FRAMES</i>
            </h2>
            <p>{{ String(songs.length).padStart(2, '0') }} FRAMES / 一首一屏</p>
          </header>
        </div>

        <div class="album-track-list" aria-label="专辑曲目">
          <article
            v-for="(song, index) in editorial.tracks"
            :key="song.id"
            class="album-track album-reveal"
            :data-center-copy="song.prompt"
          >
            <header class="album-track__meta">
              <div>
                <span>SONG {{ trackNumber(index) }}</span>
                <small>{{ song.label }}</small>
              </div>
              <span>{{ formatDuration(song.durationSeconds) }}</span>
            </header>

            <div class="album-track__body">
              <div class="album-track__title">
                <p>{{ song.label }}</p>
                <h3>{{ song.title }}</h3>
                <blockquote v-if="song.lyric">
                  {{ song.lyric }}
                </blockquote>
                <button type="button" @click="showUnderConstruction">
                  打开歌曲档案
                </button>
              </div>
              <div class="album-track__note">
                <span>TRACK NOTE</span>
                <p>{{ song.note }}</p>
              </div>
            </div>
          </article>
        </div>
      </section>
      </div>

      <footer class="album-end album-reveal" :data-center-copy="`《${album.title}》已经听到这里`">
        <p>END OF ALBUM</p>
        <h2>唱片转到这里。<br />下一张，再继续。</h2>
        <RouterLink to="/albums">返回专辑光碟架</RouterLink>
      </footer>
    </template>
  </main>
</template>

<style scoped>
.album-experience {
  --paper: #f3f2ee;
  --ink: #111110;
  --muted: #73736f;
  --theme: #9d3128;
  --theme-soft: #ead9d5;
  --theme-deep: #100503;
  --line: rgba(17, 17, 16, 0.2);
  --soft-line: rgba(17, 17, 16, 0.1);
  --module-stick-top: 54px;
  position: relative;
  min-height: 100svh;
  background: var(--paper);
  color: var(--ink);
  font-family: "Helvetica Neue", "Microsoft YaHei", "PingFang SC", sans-serif;
}

.album-nav-veil {
  position: fixed;
  z-index: 70;
  top: 0;
  right: 0;
  left: 0;
  height: var(--module-stick-top);
  background: var(--paper);
  box-shadow: 0 1px 0 rgba(17, 17, 16, 0.14);
  opacity: 0;
  pointer-events: none;
}

.album-nav-veil.is-visible {
  opacity: 1;
}

.album-experience__status {
  display: grid;
  min-height: 100svh;
  place-content: center;
  justify-items: center;
  gap: 18px;
  padding: 100px 24px;
  text-align: center;
}

.album-experience__status p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.album-experience__status > div {
  display: flex;
  gap: 8px;
}

.album-experience__status button,
.album-experience__status a {
  min-height: 36px;
  padding: 0 16px;
  border: 1px solid var(--ink);
  border-radius: 999px;
  background: transparent;
  color: var(--ink);
  font-size: 10px;
  line-height: 34px;
  cursor: pointer;
}

.album-film-track {
  position: relative;
  z-index: 1;
  height: 200svh;
}

.album-film {
  position: sticky;
  top: 0;
  width: 100%;
  height: 100svh;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 48%, color-mix(in srgb, var(--theme) 24%, transparent), transparent 54%),
    var(--theme-deep);
  color: #f3f2ee;
}

.album-film__videos,
.album-film__video,
.album-film__shade,
.album-film__dissolve-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.album-film__videos {
  contain: strict;
  transform: translateZ(0);
}

.album-film__still-field {
  position: absolute;
  inset: 0;
  overflow: hidden;
  perspective: 1200px;
}

.album-film__still {
  --still-rotation: -6deg;
  --still-x: 0px;
  --still-y: 0px;
  position: absolute;
  width: clamp(180px, 18vw, 330px);
  aspect-ratio: 1;
  margin: 0;
  overflow: hidden;
  border: 2px solid rgba(255, 255, 255, 0.24);
  border-radius: 8px;
  box-shadow: 0 22px 64px rgba(0, 0, 0, 0.36);
  opacity: 0.86;
  transform:
    translate3d(
      calc(var(--still-x) * -1 + var(--film-progress, 0) * var(--still-x) * 0.35),
      calc(var(--still-y) - var(--film-progress, 0) * 90px),
      0
    )
    rotate(var(--still-rotation));
  transition: transform 80ms linear;
}

.album-film__still img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.82) brightness(0.78);
}

.album-film__still:nth-child(1) {
  --still-rotation: -8deg;
  --still-x: 7vw;
  --still-y: 9vh;
  top: 8vh;
  left: 1vw;
}

.album-film__still:nth-child(2) {
  --still-rotation: 7deg;
  --still-x: -6vw;
  --still-y: 7vh;
  top: 10vh;
  right: 1vw;
}

.album-film__still:nth-child(3) {
  --still-rotation: 6deg;
  --still-x: 10vw;
  --still-y: -8vh;
  bottom: 7vh;
  left: 8vw;
  width: clamp(150px, 15vw, 270px);
}

.album-film__still:nth-child(4) {
  --still-rotation: -7deg;
  --still-x: -11vw;
  --still-y: -6vh;
  right: 6vw;
  bottom: 10vh;
  width: clamp(170px, 17vw, 310px);
}

.album-film__still:nth-child(5) {
  --still-rotation: 4deg;
  --still-x: 0vw;
  --still-y: 5vh;
  top: 6vh;
  left: 39vw;
  width: clamp(120px, 12vw, 220px);
  opacity: 0.68;
}

.album-film__still:nth-child(6) {
  --still-rotation: -4deg;
  --still-x: 0vw;
  --still-y: -3vh;
  bottom: 5vh;
  left: 42vw;
  width: clamp(110px, 11vw, 200px);
  opacity: 0.62;
}

.album-film__still:nth-child(7) {
  --still-rotation: 11deg;
  --still-x: -4vw;
  --still-y: 0vh;
  top: 34vh;
  right: 27vw;
  width: clamp(96px, 9vw, 170px);
  opacity: 0.45;
}

.album-film--placeholder .album-film__shade {
  background:
    linear-gradient(180deg, rgba(7, 7, 9, 0.28), transparent 30%, transparent 68%, rgba(7, 7, 9, 0.72)),
    radial-gradient(circle at 50% 45%, transparent 16%, rgba(7, 7, 9, 0.28) 100%);
}

.album-film__video {
  object-fit: cover;
  object-position: center;
  opacity: 0;
  transform: scale(1.045);
  transform-origin: 50% 0;
  will-change: opacity;
}

.album-film__video.is-playing {
  opacity: 1;
}

.album-film__video.is-fading-out {
  animation: album-video-fade-out 920ms linear both;
}

.album-film__video.is-fading-in {
  animation: album-video-fade-in 920ms linear both;
}

.album-film__shade {
  z-index: 1;
  background:
    linear-gradient(180deg, rgba(8, 4, 2, 0.25), transparent 25%, transparent 70%, rgba(8, 4, 2, 0.5)),
    radial-gradient(circle at 50% 45%, transparent 38%, rgba(8, 4, 2, 0.18) 100%);
  pointer-events: none;
}

.album-film__placeholder {
  position: absolute;
  z-index: 3;
  bottom: clamp(26px, 5vh, 54px);
  left: clamp(22px, 4.8vw, 76px);
  display: grid;
  max-width: min(430px, calc(100vw - 44px));
  gap: 6px;
  padding: 16px 18px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  background: rgba(10, 10, 12, 0.48);
  color: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);
}

.album-film__placeholder span {
  color: color-mix(in srgb, var(--theme) 46%, white);
  font: 700 8px/1.3 Georgia, "Times New Roman", serif;
  letter-spacing: 0.14em;
}

.album-film__placeholder strong {
  font: 500 clamp(18px, 1.6vw, 25px)/1.25 "Songti SC", "STSong", serif;
}

.album-film__placeholder p {
  margin: 0;
  color: rgba(255, 255, 255, 0.62);
  font-size: 11px;
  line-height: 1.65;
}

.album-film__dissolve-canvas {
  z-index: 2;
  contain: strict;
  image-rendering: pixelated;
  transform: translateZ(0);
  pointer-events: none;
}

.album-film__title {
  position: absolute;
  z-index: 3;
  inset: 0;
  display: grid;
  place-items: center;
  padding:
    clamp(108px, 13vh, 138px)
    clamp(24px, 5vw, 82px);
  pointer-events: none;
}

.album-film__title-inner {
  display: grid;
  justify-items: center;
  opacity: var(--film-title-opacity);
  transform:
    translate(
      -20px,
      calc(clamp(82px, 12.7vh, 114px) - 24px)
    );
  translate: 0 var(--film-title-y);
  will-change: translate, opacity;
}

.album-film:is(
  .album-film--title-bottom-right,
  .album-film--title-bottom-left,
  .album-film--title-upper-left,
  .album-film--title-upper-right
) .album-film__title {
  display: block;
  padding: 0;
}

.album-film:is(
  .album-film--title-bottom-right,
  .album-film--title-bottom-left,
  .album-film--title-upper-left,
  .album-film--title-upper-right
) .album-film__title-inner {
  position: absolute;
  width: max-content;
  max-width: 92vw;
  transform: translateY(-50%);
}

.album-film:is(
  .album-film--title-bottom-right,
  .album-film--title-bottom-left,
  .album-film--title-upper-left,
  .album-film--title-upper-right
) .album-film__title h1 {
  white-space: nowrap;
}

.album-film--title-bottom-right .album-film__title-inner {
  top: 82%;
  right: 4%;
}

.album-film--title-bottom-left .album-film__title-inner {
  top: 82%;
  left: 4%;
}

.album-film--title-upper-left .album-film__title-inner {
  top: 22%;
  left: 4%;
}

.album-film--title-upper-right .album-film__title-inner {
  top: 17%;
  right: 4%;
}

.album-film__title h1 {
  margin: 0;
  font-family: "Songti SC", "STSong", "SimSun", serif;
  font-size: min(
    clamp(66px, 8.5vw, 132px),
    calc(92vw / var(--album-title-count, 4) * 1.02)
  );
  font-weight: 400;
  line-height: 0.9;
  letter-spacing: -0.065em;
  text-align: center;
  text-shadow: 0 2px 24px rgba(10, 3, 2, 0.28);
}

.album-film__volume {
  display: flex;
  align-items: center;
  justify-self: end;
  gap: 10px;
  margin-top: clamp(14px, 2.2vh, 24px);
  padding-right: clamp(8px, 1vw, 18px);
  color: rgba(243, 242, 238, 0.86);
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(11px, 1vw, 15px);
  letter-spacing: 0.16em;
  text-shadow: 0 1px 10px rgba(10, 3, 2, 0.55);
}

.album-film__volume::before {
  width: clamp(24px, 3vw, 44px);
  height: 1px;
  background: currentColor;
  content: "";
  opacity: 0.5;
}

.album-static-film {
  position: relative;
  display: grid;
  min-height: 100svh;
  grid-template-columns: minmax(300px, 0.85fr) minmax(0, 1.15fr);
  align-items: center;
  gap: 6vw;
  padding: 102px clamp(24px, 5vw, 78px) 56px;
}

.album-static-film__cover {
  width: min(100%, 460px);
  aspect-ratio: 1;
  justify-self: end;
  background:
    linear-gradient(130deg, rgba(255, 255, 255, 0.08), transparent),
    var(--album-cover) center / cover no-repeat,
    #1a1a19;
  box-shadow: 20px 24px 0 rgba(17, 17, 16, 0.08);
}

.album-static-film__copy p,
.album-static-film__copy span {
  color: var(--muted);
  font-size: 10px;
}

.album-static-film__copy h1 {
  margin: 12px 0 18px;
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(64px, 8vw, 120px);
  font-weight: 400;
  line-height: 0.92;
  letter-spacing: -0.065em;
}

.album-static-film__copy span {
  display: block;
  max-width: 520px;
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(19px, 1.7vw, 27px);
  line-height: 1.65;
}

.album-module {
  position: relative;
  z-index: 2;
  background: var(--paper);
  scroll-margin-top: var(--module-stick-top);
}

.album-reading-shell {
  position: relative;
  z-index: 2;
  background: var(--paper);
}

.album-experience.has-film .album-reading-shell {
  margin-top: -100svh;
}

.album-header-stack {
  position: sticky;
  z-index: 30;
  top: var(--module-stick-top);
  background: var(--paper);
}

.album-module__heading {
  position: relative;
  display: grid;
  min-height: 50px;
  grid-template-columns: 94px minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  padding: 0 clamp(20px, 4.4vw, 70px);
  border-bottom: 1px solid var(--soft-line);
}

.album-module__heading::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: rgba(17, 17, 16, 0.18);
  content: "";
  transform: scaleX(var(--module-line-progress, 0));
  transform-origin: left center;
  will-change: transform;
}

.album-module__heading > span {
  color: var(--muted);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 8px;
  letter-spacing: 0.1em;
  transition: color 180ms ease;
}

.album-module__heading h2 {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 0;
  font-family: "Songti SC", "STSong", "SimSun", serif;
  font-size: clamp(18px, 1.45vw, 23px);
  font-weight: 400;
  letter-spacing: -0.035em;
  color: #6f6e68;
  transition:
    color 180ms ease,
    font-weight 180ms ease;
}

.album-module__heading h2::before {
  width: 1px;
  height: 1.1em;
  flex: none;
  background: rgba(17, 17, 16, 0.2);
  content: "";
  transition:
    width 180ms ease,
    background-color 180ms ease;
}

.album-module__heading h2 i {
  color: var(--muted);
  font-family: "Helvetica Neue", "Microsoft YaHei", sans-serif;
  font-size: 7px;
  font-style: normal;
  font-weight: 400;
  letter-spacing: 0.13em;
}

.album-module__heading p {
  margin: 0;
  color: var(--muted);
  font-size: 8px;
  letter-spacing: 0.05em;
}

.album-module__heading.is-active::after {
  background: var(--theme);
}

.album-module--tracks .album-module__heading::after {
  background: var(--theme);
}

.album-module__heading.is-active > span {
  color: var(--theme);
}

.album-module__heading.is-active h2 {
  color: var(--ink);
  font-weight: 700;
}

.album-module__heading.is-active h2::before {
  width: 3px;
  background: var(--theme);
}

.album-module__stack {
  display: grid;
}

.album-module__stack-row {
  display: grid;
  min-height: 32px;
  grid-template-columns: 40px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 0 clamp(20px, 4.4vw, 70px);
  border-top: 1px solid var(--soft-line);
  background: rgba(243, 242, 238, 0.98);
}

.album-module__stack-row span {
  color: var(--muted);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 9px;
}

.album-module__stack-row p {
  margin: 0;
  overflow: hidden;
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.module-stack-enter-active,
.module-stack-leave-active {
  transition:
    opacity 240ms ease,
    transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
}

.module-stack-enter-from,
.module-stack-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.album-info-part {
  position: relative;
  min-height: 112svh;
  padding: 72px clamp(22px, 4.8vw, 76px) 88px;
  border-bottom: 1px solid var(--ink);
  opacity: 0;
  transform: translateY(28px);
  transition:
    opacity 720ms ease,
    transform 860ms cubic-bezier(0.2, 0.78, 0.2, 1);
}

.album-info-part.is-visible,
.album-album-notes.is-visible,
.album-track.is-visible,
.album-end.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.album-info-part__index {
  display: flex;
  align-items: baseline;
  gap: 13px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
}

.album-info-part__index span {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 9px;
}

.album-info-part__index p {
  margin: 0;
  font-size: 9px;
}

.album-info-part__lead {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(280px, 0.66fr);
  gap: clamp(36px, 7vw, 110px);
  align-items: end;
  padding: 10vh 0 9vh;
}

.album-info-part__lead h3 {
  max-width: 930px;
  margin: 0;
  font-family: "Smiley Sans", "Microsoft YaHei", sans-serif;
  font-size: clamp(45px, 5.3vw, 84px);
  font-weight: 400;
  line-height: 0.98;
  letter-spacing: -0.05em;
}

.album-info-part__lead > div > p {
  max-width: 500px;
  margin: 0;
  color: #42423f;
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(17px, 1.35vw, 21px);
  line-height: 1.78;
}

.album-facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 15px;
  margin: 0;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}

.album-facts > div {
  padding-left: 0;
  border-left: 0;
}

.album-facts dt {
  color: var(--muted);
  font-size: 8px;
}

.album-facts dd {
  margin: 5px 0 0;
  color: var(--ink);
  font-family: "Songti SC", "STSong", serif;
  font-size: 13px;
}

.album-album-notes {
  position: relative;
  min-height: 132svh;
  padding: clamp(58px, 8vh, 92px) clamp(22px, 4.8vw, 76px) 82px;
  border-bottom: 1px solid var(--ink);
  background:
    linear-gradient(90deg, transparent 0 49.92%, rgba(17, 17, 16, 0.05) 50%, transparent 50.08%),
    var(--paper);
  opacity: 0;
  transform: translateY(30px);
  transition:
    opacity 720ms ease,
    transform 860ms cubic-bezier(0.2, 0.78, 0.2, 1);
}

.album-album-notes__lead {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(270px, 0.55fr);
  gap: clamp(32px, 7vw, 112px);
  align-items: start;
}

.album-album-notes__lead h3 {
  max-width: 980px;
  margin: 3vh 0 0;
  font-family: "Smiley Sans", "Microsoft YaHei", sans-serif;
  font-size: clamp(48px, 5.5vw, 88px);
  font-weight: 400;
  line-height: 0.98;
  letter-spacing: -0.055em;
  white-space: pre-line;
}

.album-album-notes__intro {
  display: grid;
  gap: 30px;
  padding-top: 3vh;
}

.album-album-notes__intro p {
  margin: 0;
  color: #3e3e3a;
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(16px, 1.25vw, 20px);
  line-height: 1.82;
}

.album-album-notes__intro blockquote {
  margin: 0;
  padding: 18px 0 0 20px;
  border-top: 1px solid var(--line);
  border-left: 2px solid var(--theme);
  color: var(--theme);
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(20px, 1.8vw, 28px);
  line-height: 1.35;
}

.album-album-notes > .album-facts {
  margin-top: clamp(46px, 8vh, 88px);
}

.album-story-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: clamp(46px, 8vh, 86px);
  border-top: 1px solid var(--ink);
  border-bottom: 1px solid var(--line);
}

.album-story-grid article {
  min-height: 280px;
  padding: 24px 28px 34px 0;
  border-right: 1px solid var(--line);
}

.album-story-grid article + article {
  padding-left: 28px;
}

.album-story-grid article:last-child {
  border-right: 0;
}

.album-story-grid__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--muted);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 8px;
  letter-spacing: 0.08em;
}

.album-story-grid__meta span {
  color: var(--theme);
}

.album-story-grid h4 {
  max-width: 340px;
  margin: clamp(28px, 5vh, 54px) 0 16px;
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(24px, 2vw, 34px);
  font-weight: 500;
  line-height: 1.22;
  letter-spacing: -0.03em;
}

.album-story-grid p {
  max-width: 390px;
  margin: 0;
  color: #595954;
  font-size: 13px;
  line-height: 1.82;
}

.album-album-notes__foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-top: clamp(48px, 9vh, 100px);
  padding-top: 18px;
  border-top: 1px solid var(--line);
}

.album-album-notes__foot img {
  width: clamp(74px, 6vw, 96px);
  aspect-ratio: 1;
  object-fit: cover;
  box-shadow: 7px 8px 0 rgba(17, 17, 16, 0.08);
  transform: rotate(-2deg);
}

.album-album-notes__foot div {
  display: grid;
  justify-items: end;
  gap: 5px;
  text-align: right;
}

.album-album-notes__foot span {
  color: var(--muted);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 8px;
  letter-spacing: 0.11em;
}

.album-album-notes__foot strong {
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(20px, 2vw, 30px);
  font-weight: 500;
}

.album-design-notes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
  margin-top: 3vh;
  border-top: 1px solid var(--ink);
}

.album-design-notes article {
  min-height: 250px;
  padding: 22px 25px 30px 0;
  border-right: 1px solid var(--line);
}

.album-design-notes article + article {
  padding-left: 25px;
}

.album-design-notes article:last-child {
  border-right: 0;
}

.album-design-notes span {
  color: var(--muted);
  font-size: 8px;
}

.album-design-notes h4 {
  max-width: 350px;
  margin: 20px 0 14px;
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(20px, 1.7vw, 27px);
  font-weight: 500;
  line-height: 1.25;
}

.album-design-notes p {
  max-width: 380px;
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.75;
}

.album-info-part__cover {
  position: absolute;
  right: clamp(22px, 4.8vw, 76px);
  bottom: 34px;
  width: clamp(82px, 7vw, 112px);
  aspect-ratio: 1;
  object-fit: cover;
  box-shadow: 6px 7px 0 rgba(17, 17, 16, 0.08);
  transform: rotate(2deg);
}

.album-info-part--pending {
  display: grid;
  min-height: 68svh;
  grid-template-rows: auto 1fr;
}

.album-info-part__pending-copy {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(260px, 0.55fr);
  align-items: end;
  gap: 7vw;
  padding: 8vh 0 3vh;
}

.album-info-part__pending-copy h3 {
  margin: 0;
  font-family: "Smiley Sans", "Microsoft YaHei", sans-serif;
  font-size: clamp(52px, 7.2vw, 108px);
  font-weight: 400;
  line-height: 0.9;
  letter-spacing: -0.055em;
}

.album-info-part__pending-copy p {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.75;
}

.album-module--tracks {
  scroll-margin-top: calc(var(--module-stick-top) + 100px);
}

.album-track-two-sticky {
  position: sticky;
  z-index: 29;
  top: calc(var(--module-stick-top) + 50px);
  background: var(--paper);
}

.album-module--info {
  scroll-margin-top: calc(var(--module-stick-top) + 50px);
}

.album-track-list {
  background: var(--paper);
}

.album-track {
  min-height: 56svh;
  padding: 24px clamp(22px, 4.8vw, 76px) 42px;
  border-bottom: 1px solid var(--ink);
  opacity: 0;
  transform: translateY(28px);
  transition:
    opacity 720ms ease,
    transform 860ms cubic-bezier(0.2, 0.78, 0.2, 1),
    background 220ms ease;
}

.album-track:hover {
  background: rgba(17, 17, 16, 0.025);
}

.album-track__meta {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--soft-line);
  color: var(--muted);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 9px;
}

.album-track__meta > div {
  display: flex;
  align-items: center;
  gap: 14px;
}

.album-track__meta small {
  color: var(--theme);
  font-family: "Songti SC", "STSong", serif;
  font-size: 9px;
}

.album-track__body {
  display: grid;
  min-height: calc(56svh - 92px);
  grid-template-columns: minmax(0, 1.35fr) minmax(270px, 0.65fr);
  align-items: center;
  gap: clamp(34px, 7vw, 110px);
}

.album-track__title p {
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 8px;
}

.album-track__title h3 {
  margin: 0;
  font-family: "Smiley Sans", "Microsoft YaHei", sans-serif;
  font-size: clamp(54px, 7.2vw, 112px);
  font-weight: 400;
  line-height: 0.9;
  letter-spacing: -0.06em;
}

.album-track__title blockquote {
  max-width: 690px;
  margin: 22px 0 0;
  padding-left: 17px;
  border-left: 2px solid var(--theme);
  color: #6c4b3f;
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(16px, 1.45vw, 21px);
  line-height: 1.55;
}

.album-track__title button {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  margin-top: 25px;
  padding: 0 14px;
  border: 1px solid var(--ink);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 9px;
  font-family: inherit;
  transition:
    background 180ms ease,
    color 180ms ease,
    transform 220ms ease;
}

.album-track__title button:hover,
.album-track__title button:focus-visible {
  background: var(--ink);
  color: var(--paper);
  outline: none;
  transform: translateY(-2px);
}

.album-track__note {
  max-width: 450px;
  display: grid;
  gap: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}

.album-track__note > span {
  color: var(--theme);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 8px;
  letter-spacing: 0.12em;
}

.album-track__note p {
  margin: 0;
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(18px, 1.55vw, 23px);
  line-height: 1.65;
}

.album-end {
  min-height: 72svh;
  padding: 72px clamp(22px, 4.8vw, 76px);
  opacity: 0;
  transform: translateY(28px);
  transition:
    opacity 720ms ease,
    transform 860ms cubic-bezier(0.2, 0.78, 0.2, 1);
}

.album-end > p {
  margin: 0;
  color: var(--muted);
  font-size: 9px;
  letter-spacing: 0.08em;
}

.album-end h2 {
  margin: 12vh 0 42px;
  font-family: "Smiley Sans", "Microsoft YaHei", sans-serif;
  font-size: clamp(58px, 7.8vw, 126px);
  font-weight: 400;
  line-height: 0.9;
  letter-spacing: -0.06em;
}

.album-end a {
  display: inline-flex;
  min-height: 38px;
  align-items: center;
  padding: 0 17px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--paper);
  font-size: 9px;
}

@keyframes album-video-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes album-video-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

@media (max-width: 960px) {
  .album-album-notes__lead {
    grid-template-columns: 1fr;
  }

  .album-album-notes__intro {
    max-width: 680px;
    margin-left: auto;
  }

  .album-story-grid {
    grid-template-columns: 1fr;
  }

  .album-story-grid article,
  .album-story-grid article + article {
    min-height: auto;
    padding: 24px 0 30px;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }

  .album-story-grid h4 {
    margin-top: 28px;
  }

  .album-info-part__lead {
    grid-template-columns: 1fr;
  }

  .album-info-part__lead > div {
    max-width: 680px;
    margin-left: auto;
  }

  .album-design-notes {
    grid-template-columns: 1fr;
  }

  .album-design-notes article,
  .album-design-notes article + article {
    min-height: auto;
    padding: 22px 0;
    border-right: 0;
    border-bottom: 1px solid var(--soft-line);
  }

  .album-track__body {
    grid-template-columns: 1fr;
    align-content: center;
    gap: 32px;
  }

  .album-track__note {
    max-width: 610px;
    margin-left: auto;
  }
}

@media (max-width: 720px) {
  .album-experience {
    --module-stick-top: 56px;
  }

  .album-track-two-sticky {
    top: calc(var(--module-stick-top) + 46px);
  }

  .album-nav-veil {
    height: var(--module-stick-top);
    background: var(--paper);
  }

  .album-film-track {
    height: 190svh;
  }

  .album-film__title {
    padding: clamp(108px, 13vh, 138px) 20px;
  }

  .album-film__title h1 {
    font-size: min(
      clamp(58px, 19vw, 86px),
      calc((100vw - 40px) / var(--album-title-count, 4) * 1.02)
    );
  }

  .album-film__still {
    width: clamp(118px, 34vw, 180px);
  }

  .album-film__still:nth-child(3),
  .album-film__still:nth-child(5),
  .album-film__still:nth-child(7) {
    display: none;
  }

  .album-film__still:nth-child(4) {
    right: -5vw;
    bottom: 17vh;
    width: clamp(130px, 38vw, 200px);
  }

  .album-film__placeholder {
    right: 20px;
    bottom: 22px;
    left: 20px;
    max-width: none;
    padding: 13px 14px;
  }

  .album-film__volume {
    margin-top: 13px;
    padding-right: 4px;
    font-size: 10px;
    letter-spacing: 0.14em;
  }

  .album-experience.has-film .album-reading-shell {
    margin-top: -90svh;
  }

  .album-static-film {
    grid-template-columns: 1fr;
    gap: 32px;
    padding: 92px 20px 48px;
  }

  .album-static-film__cover {
    width: min(74vw, 310px);
    justify-self: start;
  }

  .album-static-film__copy h1 {
    font-size: min(
      clamp(58px, 18vw, 86px),
      calc((100vw - 40px) / var(--album-title-count) * 1.04)
    );
  }

  .album-module__heading {
    min-height: 46px;
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 10px;
    padding: 0 16px;
  }

  .album-module__heading > span {
    font-size: 7px;
    white-space: nowrap;
  }

  .album-module__heading h2 {
    font-size: 18px;
  }

  .album-module__heading h2 i {
    display: none;
  }

  .album-module__heading p {
    display: none;
  }

  .album-module__stack-row {
    min-height: 30px;
    grid-template-columns: 32px minmax(0, 1fr);
    padding: 0 16px;
  }

  .album-album-notes {
    min-height: 118svh;
    padding: 52px 20px 70px;
  }

  .album-album-notes__lead h3 {
    font-size: clamp(42px, 12.4vw, 64px);
  }

  .album-album-notes__intro p {
    font-size: 17px;
  }

  .album-album-notes > .album-facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-top: 42px;
  }

  .album-story-grid {
    margin-top: 42px;
  }

  .album-story-grid h4 {
    font-size: clamp(24px, 7.4vw, 34px);
  }

  .album-story-grid p {
    font-size: 14px;
  }

  .album-album-notes__foot {
    margin-top: 48px;
  }

  .album-info-part {
    min-height: 100svh;
    padding: 52px 20px 70px;
  }

  .album-info-part__lead {
    gap: 32px;
    padding: 8vh 0 7vh;
  }

  .album-info-part__lead h3 {
    font-size: clamp(40px, 12vw, 64px);
  }

  .album-info-part__lead > div > p {
    font-size: 17px;
  }

  .album-facts {
    gap: 10px;
  }

  .album-info-part__cover {
    right: 20px;
    bottom: 24px;
    width: 72px;
  }

  .album-info-part--pending {
    min-height: 62svh;
  }

  .album-info-part__pending-copy {
    grid-template-columns: 1fr;
    align-content: end;
    gap: 28px;
  }

  .album-info-part__pending-copy h3 {
    font-size: clamp(50px, 16vw, 82px);
  }

  .album-track {
    min-height: 56svh;
    padding: 20px 20px 36px;
  }

  .album-track__body {
    min-height: calc(56svh - 80px);
  }

  .album-track__title h3 {
    font-size: clamp(50px, 15vw, 82px);
  }

  .album-track__note p {
    font-size: 17px;
  }

  .album-end {
    min-height: 66svh;
    padding: 52px 20px;
  }

  .album-end h2 {
    margin-top: 14vh;
    font-size: clamp(50px, 14vw, 82px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .album-experience *,
  .album-experience *::before,
  .album-experience *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }

  .album-film__title-inner {
    filter: none;
    opacity: 1;
    translate: 0 0;
  }

  .album-info-part,
  .album-album-notes,
  .album-track,
  .album-end {
    opacity: 1;
    transform: none;
  }

  .album-film__ash::after,
  .album-experience.has-film .album-reading-shell::after {
    animation: none;
  }
}
</style>
