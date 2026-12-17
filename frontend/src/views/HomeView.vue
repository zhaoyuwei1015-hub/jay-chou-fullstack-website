<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

import SiteShell from '../components/SiteShell.vue'
import DriftWall from '../components/home/DriftWall.vue'
import InfiniteSpiral from '../components/home/InfiniteSpiral.vue'
import JourneyButton from '../components/home/JourneyButton.vue'
import StaggeredMenu from '../components/home/StaggeredMenu.vue'
import VariableProximity from '../components/home/VariableProximity.vue'
import { lyricAlbums } from '../data/homeLyrics'
import { useAuthStore } from '../stores/auth'
import { albumCoverUrls } from '../utils/albumCovers'

const loadAeroShards = () => import('../components/home/AeroShards.vue')
const loadFadeContent = () => import('../components/FadeContent.vue')
const AeroShards = defineAsyncComponent(loadAeroShards)
const FadeContent = defineAsyncComponent(loadFadeContent)
const authStore = useAuthStore()
const introSection = ref(null)
const journeySection = ref(null)
const menuRef = ref(null)
const journeyButtonVisible = ref(false)
const worldRendererMounted = ref(false)
const isScrolling = ref(false)
const viewportWidth = ref(1440)
const homeReady = ref(false)
const returningToJourney = ref(false)

let revealTimer = null
let menuTimer = null
let menuAssistantTimer = null
let scrollTimer = null
let preloadHandle = null
let worldPrepareTimer = null
let worldPrepareHandle = null
let hasAutoOpenedMenu = false
let isUnmounted = false
let intersectionObserver = null
let motionQuery = null
let homeActivated = false
let assistantStage = 'intro'

const albumItems = computed(() => {
  const lyricAlbumOrder = lyricAlbums.map((album) => album.album)
  const remainingAlbums = Object.keys(albumCoverUrls).filter((title) => !lyricAlbumOrder.includes(title))

  return [...lyricAlbumOrder, ...remainingAlbums]
    .filter((title) => albumCoverUrls[title])
    .map((title) => ({
      id: title,
      title,
      image: albumCoverUrls[title],
    }))
})

const lyricItems = computed(() => {
  const albumGroups = lyricAlbums.map((album) => ({
    album: album.album,
    year: String(album.year),
    songs: album.songs.map(([title, excerpt]) => ({ title, excerpt })),
  }))
  const result = []
  let remaining = true

  // 按专辑逐条交错，避免相邻歌词全部来自同一张唱片。
  while (remaining) {
    remaining = false

    albumGroups.forEach((group) => {
      const song = group.songs.shift()
      if (!song) {
        return
      }

      remaining = true
      result.push({
        id: `${group.album}-${song.title}-${result.length}`,
        ...song,
        album: group.album,
        year: group.year,
        image: albumCoverUrls[group.album] || '',
      })
    })
  }

  return result.slice(0, 32)
})

const isCompact = computed(() => viewportWidth.value <= 760)

const driftWallConfig = computed(() => ({
  columns: isCompact.value ? 4 : 5,
  tileWidth: isCompact.value ? 138 : 206,
  tileHeight: isCompact.value ? 138 : 206,
  gap: isCompact.value ? 11 : 14,
  radius: 7,
  tilt: isCompact.value ? 7 : 10,
  turn: isCompact.value ? -7 : -12,
  roll: -1.5,
  perspective: 1400,
  depth: 100,
  speed: isCompact.value ? 13 : 18,
  variance: 0.42,
  parallax: 0.45,
  lift: isCompact.value ? 28 : 42,
  fade: 0.7,
  dim: 0.34,
  overlayColor: '#530b85',
}))

const spiralConfig = computed(() => ({
  speed: 0.16,
  radius: isCompact.value ? 138 : 226,
  cardWidth: isCompact.value ? 164 : 218,
  cardHeight: isCompact.value ? 104 : 128,
  verticalSpacing: isCompact.value ? 32 : 44,
  perspective: 1050,
  cardsPerTurn: 9,
  rotation: 18,
  cardTilt: -1.2,
  cardRadius: 7,
  centerScale: isCompact.value ? 1.1 : 1.13,
  edgeFade: 0.22,
  edgeBlur: isCompact.value ? 3.2 : 4.5,
}))

const menuItems = computed(() => {
  const items = [
    { label: '歌曲档案', link: '/songs' },
    { label: '专辑唱片', link: '/albums' },
    { label: '电影作品', link: '/movies' },
    { label: '文字书籍', link: '/books' },
    { label: '奖项记录', link: '/awards' },
    { label: '合作创作', link: '/external-works' },
  ]

  items.push(authStore.isLoggedIn
    ? { label: '我的星球', link: '/profile' }
    : { label: '领取通行证', link: '/register' })

  items.push(authStore.isLoggedIn
    ? { label: '返回首页', link: '/' }
    : { label: '登录', link: '/login' })

  return items
})

function updateViewportWidth() {
  viewportWidth.value = window.innerWidth
}

function preloadImage(url) {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = resolve
    image.onerror = resolve
    image.src = url
  })
}

async function prepareHomeAssets() {
  if (window.__jayHomeAssetsReady) {
    return
  }

  const minimumLoaderTime = new Promise((resolve) => {
    window.setTimeout(resolve, 1900)
  })
  const maximumWait = new Promise((resolve) => {
    window.setTimeout(resolve, 6500)
  })
  const fontReady = document.fonts?.load('16px "Smiley Sans"')?.catch(() => undefined)
    ?? Promise.resolve()
  const coverImages = Object.values(albumCoverUrls).map(preloadImage)

  await Promise.race([
    Promise.allSettled([
      minimumLoaderTime,
      fontReady,
      loadFadeContent(),
      ...coverImages,
    ]),
    maximumWait,
  ])

  window.__jayHomeAssetsReady = true
}

function activateHome() {
  if (homeActivated) {
    return
  }

  homeActivated = true
  publishAssistantStage('intro')
  window.addEventListener('scroll', handlePageScroll, { passive: true })

  revealTimer = window.setTimeout(() => {
    journeyButtonVisible.value = true
  }, 1000)

  intersectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.56) {
        return
      }

      if (entry.target === introSection.value) {
        publishAssistantStage('intro')
      }

      if (entry.target === journeySection.value) {
        publishAssistantStage('world')
        scheduleMenuOpen(850)
      }
    })
  }, { threshold: [0.56] })

  if (introSection.value) {
    intersectionObserver.observe(introSection.value)
  }

  if (journeySection.value) {
    intersectionObserver.observe(journeySection.value)
  }

  if ('requestIdleCallback' in window) {
    preloadHandle = window.requestIdleCallback(preloadWorldRenderer, { timeout: 2200 })
  } else {
    preloadHandle = window.setTimeout(preloadWorldRenderer, 1400)
  }
}

async function revealHome() {
  const isInitialBoot = !window.__jayBootComplete
  const returnToJourney = Boolean(window.__jayReturnToHomeJourney)
  window.__jayReturnToHomeJourney = false
  returningToJourney.value = returnToJourney

  if (returnToJourney) {
    homeReady.value = true
    await nextTick()
    mountWorldRenderer()
    scrollHomeToJourney()
    activateHome()
    window.dispatchEvent(new CustomEvent('jay:boot-ready'))
    prepareHomeAssets().catch(() => undefined)
    return
  }

  if (!isInitialBoot && window.__jayHomeAssetsReady) {
    homeReady.value = true
    await nextTick()
    activateHome()
    return
  }

  await prepareHomeAssets()
  if (isUnmounted) {
    return
  }

  homeReady.value = true
  await nextTick()
  await new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(resolve)
    })
  })

  if (isUnmounted) {
    return
  }

  if (returnToJourney) {
    scrollHomeToJourney()
  }

  if (isInitialBoot) {
    window.dispatchEvent(new CustomEvent('jay:boot-ready'))
  }

  activateHome()
}

function mountWorldRenderer() {
  worldRendererMounted.value = true
}

function preloadWorldRenderer() {
  loadAeroShards()
    .then(() => {
      if (isUnmounted || worldRendererMounted.value) {
        return
      }

      worldPrepareTimer = window.setTimeout(() => {
        if (isUnmounted) {
          return
        }

        if ('requestIdleCallback' in window) {
          worldPrepareHandle = window.requestIdleCallback(mountWorldRenderer, { timeout: 1200 })
        } else {
          mountWorldRenderer()
        }
      }, 1600)
    })
    .catch(() => {
      // 真正的加载失败会在组件挂载时由 AeroShards 自己处理。
    })
}

function handlePageScroll() {
  if (!worldRendererMounted.value && window.scrollY > Math.min(160, window.innerHeight * 0.12)) {
    mountWorldRenderer()
  }

  const worldTop = journeySection.value?.offsetTop
  if (Number.isFinite(worldTop)) {
    const inWorld = worldTop <= window.scrollY + window.innerHeight * 0.44
    publishAssistantStage(inWorld ? 'world' : 'intro')

    if (inWorld) {
      scheduleMenuOpen(850)
    }
  }

  isScrolling.value = true
  window.clearTimeout(scrollTimer)
  scrollTimer = window.setTimeout(() => {
    isScrolling.value = false
  }, 140)
}

function scheduleMenuOpen(delay = 900) {
  if (hasAutoOpenedMenu) {
    return
  }

  hasAutoOpenedMenu = true
  window.clearTimeout(menuTimer)
  menuTimer = window.setTimeout(() => {
    menuRef.value?.openMenu()
    window.clearTimeout(menuAssistantTimer)
    menuAssistantTimer = window.setTimeout(() => {
      if (document.querySelector('.staggered-menu')?.classList.contains('is-open')) {
        window.dispatchEvent(new CustomEvent('jay:home-menu-opened'))
      }
    }, 1050)
  }, delay)
}

function publishAssistantStage(stage) {
  if (assistantStage === stage) {
    return
  }

  assistantStage = stage
  window.dispatchEvent(
    new CustomEvent('jay:achou-home-stage', {
      detail: { stage },
    }),
  )
}

function scrollHomeToJourney() {
  const applyScroll = () => {
    const targetTop = journeySection.value?.offsetTop
    if (Number.isFinite(targetTop)) {
      window.scrollTo({ top: targetTop, behavior: 'auto' })
    }
  }

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(applyScroll)
  })
  window.setTimeout(applyScroll, 80)
  window.setTimeout(applyScroll, 180)
}

function startJourney() {
  const prefersReducedMotion = motionQuery?.matches

  mountWorldRenderer()
  publishAssistantStage('world')
  journeySection.value?.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
    block: 'start',
  })

  scheduleMenuOpen(prefersReducedMotion ? 250 : 1050)
}

onMounted(() => {
  updateViewportWidth()
  window.addEventListener('resize', updateViewportWidth, { passive: true })
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  revealHome()
})

onBeforeUnmount(() => {
  isUnmounted = true
  window.removeEventListener('resize', updateViewportWidth)
  window.removeEventListener('scroll', handlePageScroll)
  window.clearTimeout(revealTimer)
  window.clearTimeout(menuTimer)
  window.clearTimeout(menuAssistantTimer)
  window.clearTimeout(scrollTimer)
  window.clearTimeout(worldPrepareTimer)
  if ('cancelIdleCallback' in window) {
    window.cancelIdleCallback(worldPrepareHandle)
  }
  if ('cancelIdleCallback' in window) {
    window.cancelIdleCallback(preloadHandle)
  } else {
    window.clearTimeout(preloadHandle)
  }
  intersectionObserver?.disconnect()
})
</script>

<template>
  <SiteShell content-class="home-journey-content">
    <div v-if="!homeReady" class="home-inline-loader" aria-hidden="true"></div>

    <FadeContent
      v-else
      tag="div"
      class="home-journey-reveal"
      effect="mist"
      :duration="1.3"
      :delay="0.7"
      ease="power2.out"
      :stagger="0.24"
      :threshold="0.15"
      :enabled="!returningToJourney"
      trigger="mount"
      target-selector=":scope > :only-child > *"
    >
      <div class="home-journey">
      <section ref="introSection" class="journey-intro" aria-labelledby="journey-title">
        <div class="journey-intro__wall">
          <DriftWall :items="albumItems" :paused="isScrolling" v-bind="driftWallConfig" />
        </div>

        <div class="journey-intro__veil" aria-hidden="true"></div>
        <div class="journey-intro__halo" aria-hidden="true"></div>

        <div class="journey-intro__stage">
          <h1 id="journey-title" class="visually-hidden">周杰伦星球歌词档案</h1>
          <InfiniteSpiral :items="lyricItems" :paused="isScrolling" v-bind="spiralConfig" />
        </div>

        <div
          class="journey-intro__entry"
          :class="{ 'is-visible': journeyButtonVisible }"
          :aria-hidden="!journeyButtonVisible"
          :inert="!journeyButtonVisible"
        >
          <JourneyButton @click="startJourney" />
        </div>

      </section>

      <section
        ref="journeySection"
        class="journey-world"
        aria-labelledby="journey-world-title"
      >
        <AeroShards
          v-if="worldRendererMounted"
          shard-color="#896ABD"
          accent-color="#A855F7"
          placement="full"
          material="glass"
          markers="plus"
          :count="isCompact ? 800 : 1300"
          :depth-of-field="0.75"
          :vignette="0.3"
          :dpr="isCompact ? 1.2 : 1.5"
          mouse-interaction
          pulse-on-click
          hold-to-gather
        />
        <div v-else class="journey-world__atmosphere" aria-hidden="true"></div>

        <div class="journey-world__copy">
          <h2 id="journey-world-title">
            <VariableProximity
              class="journey-world__lead"
              label="旅程已经开始，"
              :radius="185"
              :scale="1.075"
              :lift="0.035"
              idle-wave
            />
            <br />
            <VariableProximity
              class="journey-world__accent"
              label="选择一个模块进入。"
              :radius="185"
              :scale="1.075"
              :lift="0.035"
              idle-wave
            />
          </h2>
        </div>

        <StaggeredMenu
          ref="menuRef"
          :items="menuItems"
          :colors="['#b497cf', '#5227ff']"
          position="right"
        />
      </section>
      </div>
    </FadeContent>
  </SiteShell>
</template>

<style scoped>
:global(.site-page--home .site-content.home-journey-content) {
  width: 100%;
  max-width: none;
  padding: 0;
}

.home-journey-reveal {
  width: 100%;
}

.home-inline-loader {
  display: grid;
  min-height: 100svh;
  place-items: center;
  align-content: center;
  background:
    radial-gradient(circle at 50% 46%, rgba(94, 20, 228, 0.18), transparent 28%),
    #0b0613;
}

.home-journey {
  --jay-ink: #111111;
  --jay-night: #0b0613;
  --jay-plum: #530b85;
  --jay-paper: #f4f1fa;
  --jay-violet: #5227ff;
  --jay-purple: #a855f7;
  --jay-lilac: #b497cf;
  --jay-coral: #ff6b6b;
  position: relative;
  color: var(--jay-paper);
  font-family: var(--font-smiley);
}

:global(.site-page--home) {
  background:
    radial-gradient(circle at 78% 4%, rgba(168, 85, 247, 0.2), transparent 26%),
    #0b0613;
}

:global(.site-page--home :focus-visible) {
  outline-color: var(--jay-purple, #a855f7);
}

:global(html:has(.site-page--home)) {
  scrollbar-color: rgba(168, 85, 247, 0.78) rgba(11, 6, 19, 0.82);
}

:global(html:has(.site-page--home)::-webkit-scrollbar-track) {
  background: rgba(11, 6, 19, 0.82);
}

:global(html:has(.site-page--home)::-webkit-scrollbar-thumb) {
  background: linear-gradient(180deg, #b497cf, #5227ff);
}

.journey-intro {
  position: relative;
  height: 100svh;
  min-height: 680px;
  overflow: hidden;
  isolation: isolate;
  background: var(--jay-night);
}

.journey-intro__wall {
  position: absolute;
  inset: -45px;
  z-index: 0;
  opacity: 0.86;
  transform: scale(1.03);
}

.journey-intro__veil {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    linear-gradient(90deg, rgba(11, 6, 19, 0.94), rgba(83, 11, 133, 0.24) 42%, rgba(11, 6, 19, 0.82)),
    linear-gradient(180deg, rgba(11, 6, 19, 0.56), transparent 26%, transparent 65%, rgba(11, 6, 19, 0.88));
  pointer-events: none;
}

.journey-intro__halo {
  position: absolute;
  top: 48%;
  left: 50%;
  z-index: 2;
  width: min(72vw, 900px);
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    radial-gradient(circle, rgba(168, 85, 247, 0.27), rgba(83, 11, 133, 0.07) 38%, transparent 69%);
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.journey-intro__stage {
  position: absolute;
  inset: 11% 4% 13%;
  z-index: 3;
}

.journey-intro__entry {
  position: absolute;
  bottom: clamp(42px, 6.5vh, 64px);
  left: 50%;
  z-index: 7;
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, 18px);
  transition:
    opacity 300ms ease,
    transform 300ms cubic-bezier(0.16, 1, 0.3, 1);
}

.journey-intro__entry.is-visible {
  opacity: 1;
  pointer-events: auto;
  transform: translate(-50%, 0);
}

.journey-world {
  position: relative;
  height: 100svh;
  min-height: 650px;
  overflow: hidden;
  background: var(--jay-night);
  isolation: isolate;
}

.journey-world__atmosphere {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 76% 30%, rgba(168, 85, 247, 0.26), transparent 34%),
    radial-gradient(circle at 28% 72%, rgba(137, 106, 189, 0.2), transparent 38%),
    linear-gradient(120deg, #12071e, #0b0613 58%, #1b0a2c);
}

.journey-world__copy {
  position: absolute;
  top: 50%;
  left: clamp(26px, 8vw, 124px);
  z-index: 5;
  width: min(680px, 58vw);
  transform: translateY(-50%);
}

.journey-world h2 {
  margin: 0;
  font-family: var(--font-smiley);
  font-size: clamp(50px, 5vw, 78px);
  font-weight: 400;
  line-height: 1.02;
  letter-spacing: -0.055em;
}

.journey-world__lead {
  white-space: nowrap;
}

.journey-world__accent {
  color: var(--jay-purple);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 760px) {
  .journey-intro {
    min-height: 610px;
  }

  .journey-intro__wall {
    inset: -28px;
  }

  .journey-intro__veil {
    background:
      linear-gradient(180deg, rgba(11, 6, 19, 0.52), transparent 24%, transparent 66%, rgba(11, 6, 19, 0.92)),
      linear-gradient(90deg, rgba(11, 6, 19, 0.8), rgba(83, 11, 133, 0.18) 58%, rgba(11, 6, 19, 0.5));
  }

  .journey-intro__stage {
    inset: 15% 0 16%;
  }

  .journey-intro__entry {
    bottom: 38px;
  }

  .journey-world {
    min-height: 620px;
  }

  .journey-world__copy {
    top: 43%;
    left: 21px;
    width: calc(100% - 42px);
  }

  .journey-world h2 {
    font-size: clamp(40px, 10.6vw, 48px);
  }

}

@media (prefers-reduced-motion: reduce) {
  .journey-intro__entry {
    transition-duration: 0.01ms;
  }
}
</style>
