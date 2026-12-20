<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import FoldText from '../components/FoldText.vue'
import Magnet from '../components/Magnet.vue'
import PillNav from '../components/PillNav.vue'
import SiteShell from '../components/SiteShell.vue'
import SunChildDiscLabel from '../components/SunChildDiscLabel.vue'
import { getAlbums } from '../api/albums'
import { getApiErrorMessage } from '../api/http'
import { getSongs } from '../api/songs'
import { getAlbumDiscArtworkUrl } from '../utils/albumCovers'
import { beginAlbumTransition, cancelAlbumTransition } from '../utils/albumTransition'
import {
  getPreloadedPage,
  getPreloadErrorMessage,
} from '../utils/contentPreload'

const ALBUM_LIMIT = 100
const MAX_PREVIOUS_DISCS = 2
const DISC_BASE_YAW = -24
const SWITCH_DURATION = 180
const WHEEL_THRESHOLD = 72
const WHEEL_RESET_DELAY = 450
const WHEEL_FAST_GAP = 140
const SWIPE_DISTANCE = 44
const SWIPE_QUICK_DISTANCE = 28
const SWIPE_QUICK_DURATION = 320
const SWIPE_AXIS_RATIO = 1.25
const DISC_LAYOUTS = {
  desktop: {
    '-2': { x: 0.015, y: 0.65, scale: 0.62, opacity: 0.52, rotation: 3.4 },
    '-1': { x: 0.235, y: 0.6, scale: 0.82, opacity: 0.76, rotation: 1.2 },
    0: { x: 0.6, y: 0.5, scale: 1, opacity: 1, rotation: 0 },
    1: { x: 0.855, y: 0.36, scale: 1.065, opacity: 0.96, rotation: -1.8 },
  },
  compact: {
    '-2': { x: -0.01, y: 0.72, scale: 0.55, opacity: 0.42, rotation: 4 },
    '-1': { x: 0.24, y: 0.69, scale: 0.76, opacity: 0.7, rotation: 2 },
    0: { x: 0.5, y: 0.6, scale: 1, opacity: 1, rotation: 0 },
    1: { x: 1, y: 0.47, scale: 0.68, opacity: 0.66, rotation: -4 },
  },
}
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

const router = useRouter()
const route = useRoute()

const initialAlbumPage = getPreloadedPage('albums-index', {
  page: 1,
  size: ALBUM_LIMIT,
})
const initialAlbums = mapAlbumRecords(initialAlbumPage?.data?.records)
const initialAlbumIndex = albumIndexFromRoute(initialAlbums)
const initialSelectedAlbum = initialAlbums[initialAlbumIndex]
const initialAlbumSongsPage = initialSelectedAlbum
  ? getPreloadedPage('album-songs', {
      page: 1,
      size: ALBUM_LIMIT,
      albumId: initialSelectedAlbum.id,
    })
  : null

const albums = ref(initialAlbums)
const loading = ref(!initialAlbumPage)
const loadError = ref(
  getPreloadErrorMessage(initialAlbumPage?.error, '专辑列表加载失败'),
)
const currentIndex = ref(initialAlbumIndex)
const currentSongs = ref(sortSongs(initialAlbumSongsPage?.data?.records))
const songsLoading = ref(false)
const songsError = ref(
  getPreloadErrorMessage(initialAlbumSongsPage?.error, '专辑曲目加载失败'),
)
const isSwitching = ref(false)
const isEnteringDetail = ref(false)
const reducedMotion = ref(false)
const viewportWidth = ref(1440)
const viewportHeight = ref(900)
const discRotations = new WeakMap()
const dragState = {
  active: false,
  element: null,
  pointerId: null,
  startX: 0,
  startY: 0,
  startAt: 0,
  startYaw: 0,
  startPitch: 0,
  velocityYaw: 0,
  velocityPitch: 0,
  lastX: 0,
  lastY: 0,
  lastAt: 0,
  moved: false,
}
const swipeState = {
  pointerId: null,
  startX: 0,
  startY: 0,
  startAt: 0,
}

let switchTimer = null
let wheelTimer = null
let wheelDelta = 0
let wheelLastEventAt = 0
let wheelBurstSwitched = false
let motionQuery = null
let inertiaFrame = null
let suppressClick = false
let suppressClickTimer = null
let songsRequestId = 0
const pendingAlbumSteps = []

const isCompact = computed(() => viewportWidth.value <= 760)
const currentAlbum = computed(() => albums.value[currentIndex.value] || null)

const discSize = computed(() => {
  if (isCompact.value) {
    return Math.min(viewportWidth.value * 0.87, 350)
  }

  return Math.min(
    viewportWidth.value * 0.62,
    viewportHeight.value * 0.72,
    650,
  )
})

const discItems = computed(() => {
  const count = albums.value.length
  if (!count) {
    return []
  }

  const visiblePreviousCount = Math.min(MAX_PREVIOUS_DISCS, currentIndex.value)

  return albums.value.map((album, index) => {
    const distance = index - currentIndex.value

    return {
      ...album,
      index,
      distance,
      absoluteDistance: Math.abs(distance),
      visible:
        distance === 0
        || distance === 1
        || (distance < 0 && distance >= -visiblePreviousCount),
    }
  })
})

watch(currentAlbum, (album) => {
  loadAlbumSongs(album)
}, { immediate: true })

function mapAlbumRecords(records = []) {
  return records.map((album) => ({
    ...album,
    year: album.releaseDate ? String(album.releaseDate).slice(0, 4) : '年份待补',
    artworkUrl: getAlbumDiscArtworkUrl(album),
  }))
}

function albumIndexFromRoute(records = []) {
  const requestedId = Number(route.query.albumId)
  if (!Number.isInteger(requestedId) || requestedId <= 0) {
    return 0
  }

  const index = records.findIndex((album) => album.id === requestedId)
  return index >= 0 ? index : 0
}

function sortSongs(records = []) {
  return [...records].sort(
    (left, right) => Number(left.id) - Number(right.id),
  )
}

async function loadAlbums() {
  loading.value = true
  loadError.value = ''

  try {
    const { data } = await getAlbums({ page: 1, size: ALBUM_LIMIT })
    const nextAlbums = mapAlbumRecords(data.data.records)
    albums.value = nextAlbums
    currentIndex.value = albumIndexFromRoute(nextAlbums)
  } catch (error) {
    albums.value = []
    loadError.value = getApiErrorMessage(error, '专辑列表加载失败')
  } finally {
    loading.value = false
  }
}

async function loadAlbumSongs(album) {
  songsRequestId += 1
  const requestId = songsRequestId

  if (!album) {
    currentSongs.value = []
    songsLoading.value = false
    songsError.value = ''
    return
  }

  const preloadedSongs = getPreloadedPage('album-songs', {
    page: 1,
    size: ALBUM_LIMIT,
    albumId: album.id,
  })
  if (preloadedSongs) {
    currentSongs.value = sortSongs(preloadedSongs.data?.records)
    songsLoading.value = false
    songsError.value = getPreloadErrorMessage(
      preloadedSongs.error,
      '专辑曲目加载失败',
    )
    return
  }

  songsLoading.value = true
  songsError.value = ''
  currentSongs.value = []

  try {
    const { data } = await getSongs({
      page: 1,
      size: 100,
      albumId: album.id,
    })

    if (requestId !== songsRequestId) {
      return
    }

    // 接口默认按编号倒序返回；这里恢复为歌曲加入专辑时的先后顺序。
    currentSongs.value = sortSongs(data.data.records)
  } catch (error) {
    if (requestId !== songsRequestId) {
      return
    }

    currentSongs.value = []
    songsError.value = getApiErrorMessage(error, '专辑曲目加载失败')
  } finally {
    if (requestId === songsRequestId) {
      songsLoading.value = false
    }
  }
}

function activateAlbum(index) {
  if (index === currentIndex.value) {
    return
  }

  currentIndex.value = index
}

function moveAlbum(step) {
  if (albums.value.length < 2) {
    return
  }

  if (isSwitching.value) {
    pendingAlbumSteps.push(step)
    return
  }

  startAlbumSwitch(step)
}

function startAlbumSwitch(step) {
  const nextIndex = Math.min(
    albums.value.length - 1,
    Math.max(0, currentIndex.value + step),
  )
  if (nextIndex === currentIndex.value) {
    return
  }

  isSwitching.value = true
  activateAlbum(nextIndex)

  window.clearTimeout(switchTimer)
  switchTimer = window.setTimeout(
    () => {
      isSwitching.value = false
      drainAlbumQueue()
    },
    reducedMotion.value ? 40 : SWITCH_DURATION,
  )
}

function drainAlbumQueue() {
  while (!isSwitching.value && pendingAlbumSteps.length) {
    startAlbumSwitch(pendingAlbumSteps.shift())
  }
}

function handleStagePointerDown(event) {
  if (
    event.pointerType !== 'touch'
    || !event.isPrimary
    || swipeState.pointerId !== null
  ) {
    return
  }

  swipeState.pointerId = event.pointerId
  swipeState.startX = event.clientX
  swipeState.startY = event.clientY
  swipeState.startAt = performance.now()
}

function resetStageSwipe(event) {
  if (
    event
    && swipeState.pointerId !== null
    && swipeState.pointerId !== event.pointerId
  ) {
    return
  }

  swipeState.pointerId = null
}

function handleStagePointerUp(event) {
  if (swipeState.pointerId !== event.pointerId) {
    return
  }

  const deltaX = event.clientX - swipeState.startX
  const deltaY = event.clientY - swipeState.startY
  const absoluteX = Math.abs(deltaX)
  const absoluteY = Math.abs(deltaY)
  const elapsed = performance.now() - swipeState.startAt
  resetStageSwipe(event)

  const isHorizontal = absoluteX > absoluteY * SWIPE_AXIS_RATIO
  const reachedDistance = absoluteX >= SWIPE_DISTANCE
  const isQuickFlick = (
    absoluteX >= SWIPE_QUICK_DISTANCE
    && elapsed <= SWIPE_QUICK_DURATION
  )
  if (!isHorizontal || (!reachedDistance && !isQuickFlick)) {
    return
  }

  suppressClick = true
  window.clearTimeout(suppressClickTimer)
  suppressClickTimer = window.setTimeout(() => {
    suppressClick = false
  }, 0)
  moveAlbum(deltaX < 0 ? 1 : -1)
}

async function handleDiscClick(event, index) {
  if (suppressClick) {
    suppressClick = false
    return
  }

  if (index !== currentIndex.value) {
    activateAlbum(index)
    return
  }

  if (isEnteringDetail.value) {
    return
  }

  isEnteringDetail.value = true
  const transitionBounds = event.currentTarget.getBoundingClientRect()

  try {
    await router.replace({
      name: 'albums',
      query: {
        ...route.query,
        albumId: String(albums.value[index].id),
      },
    })
    await beginAlbumTransition(
      albums.value[index],
      transitionBounds,
    )
    await router.push({
      name: 'album-detail',
      params: { id: albums.value[index].id },
    })
  } catch {
    cancelAlbumTransition()
  } finally {
    isEnteringDetail.value = false
  }
}

function handleWheel(event) {
  if (!albums.value.length) {
    return
  }

  event.preventDefault()

  const now = performance.now()
  const eventGap = wheelLastEventAt ? now - wheelLastEventAt : Number.POSITIVE_INFINITY
  wheelLastEventAt = now
  if (eventGap > WHEEL_FAST_GAP) {
    wheelBurstSwitched = false
  }

  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
  if (wheelDelta && Math.sign(delta) !== Math.sign(wheelDelta)) {
    wheelDelta = 0
    wheelBurstSwitched = false
  }
  wheelDelta += delta
  window.clearTimeout(wheelTimer)
  wheelTimer = window.setTimeout(() => {
    wheelDelta = 0
    wheelLastEventAt = 0
    wheelBurstSwitched = false
  }, WHEEL_RESET_DELAY)

  if (Math.abs(wheelDelta) < WHEEL_THRESHOLD) {
    return
  }

  if (wheelBurstSwitched && eventGap <= WHEEL_FAST_GAP) {
    wheelDelta = 0
    return
  }

  const direction = wheelDelta > 0 ? 1 : -1
  wheelDelta -= direction * WHEEL_THRESHOLD
  wheelBurstSwitched = true
  moveAlbum(direction)
}

function handleKeydown(event) {
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown') {
    event.preventDefault()
    moveAlbum(1)
    return
  }

  if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') {
    event.preventDefault()
    moveAlbum(-1)
    return
  }

  if (event.key === 'Home' && albums.value.length) {
    event.preventDefault()
    currentIndex.value = 0
    return
  }

  if (event.key === 'End' && albums.value.length) {
    event.preventDefault()
    currentIndex.value = albums.value.length - 1
  }
}

function handleMotionChange(event) {
  reducedMotion.value = event.matches
}

function updateViewportWidth() {
  viewportWidth.value = window.innerWidth
  viewportHeight.value = window.innerHeight
}

function discItemStyle(disc) {
  const distance = disc.distance
  const layouts = isCompact.value ? DISC_LAYOUTS.compact : DISC_LAYOUTS.desktop
  const layout = layouts[distance] ?? layouts[distance > 1 ? 1 : -2]
  const offsetX = (layout.x - 0.5) * viewportWidth.value
  const offsetY = (layout.y - 0.5) * viewportHeight.value

  return {
    '--disc-size': `${discSize.value}px`,
    '--item-rotation': `${layout.rotation}deg`,
    opacity: String(disc.visible ? layout.opacity : 0),
    pointerEvents: disc.visible ? 'auto' : 'none',
    transform: `translate3d(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px), 0) scale(${layout.scale})`,
    zIndex: String(
      distance === 0
        ? 200
        : Math.max(80, 188 - Math.abs(distance) * 16),
    ),
  }
}

function handleDiscPointerMove(event) {
  const rect = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX - rect.left) / Math.max(rect.width, 1)
  const y = (event.clientY - rect.top) / Math.max(rect.height, 1)
  const deltaX = x - 0.5
  const deltaY = y - 0.5
  const radius = Math.min(1, Math.hypot(deltaX, deltaY) / 0.5)
  const edgeEnergy = Math.min(1, Math.max(0, (radius - 0.32) / 0.68))
  const pointerSpeed = Math.min(1, Math.hypot(event.movementX || 0, event.movementY || 0) / 24)
  const angle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI
  const progress = ((angle + 90 + 360) % 360) / 360
  const trailOne = (progress + 0.965) % 1
  const trailTwo = (progress + 0.925) % 1
  const orbitSlow = Math.max(2.6, 5.2 - edgeEnergy * 1.5 - pointerSpeed * 1.1)
  const orbitFast = Math.max(1.8, 3.6 - edgeEnergy * 1.05 - pointerSpeed * 0.75)

  event.currentTarget.style.setProperty('--ink-progress', progress.toFixed(4))
  event.currentTarget.style.setProperty('--ink-offset', (-progress).toFixed(4))
  event.currentTarget.style.setProperty('--ink-trail-offset-1', (-trailOne).toFixed(4))
  event.currentTarget.style.setProperty('--ink-trail-offset-2', (-trailTwo).toFixed(4))
  event.currentTarget.style.setProperty('--ink-orbit-slow', `${orbitSlow.toFixed(2)}s`)
  event.currentTarget.style.setProperty('--ink-orbit-fast', `${orbitFast.toFixed(2)}s`)
  event.currentTarget.style.setProperty(
    '--ink-energy',
    (0.24 + edgeEnergy * 0.56 + pointerSpeed * 0.2).toFixed(3),
  )

  if (reducedMotion.value) {
    return
  }

  if (dragState.active && dragState.element === event.currentTarget) {
    const now = performance.now()
    const deltaX = event.clientX - dragState.lastX
    const deltaY = event.clientY - dragState.lastY
    const elapsed = Math.max(now - dragState.lastAt, 16)
    let yaw = dragState.startYaw + (event.clientX - dragState.startX) * 0.5
    if (yaw > 180) yaw -= 360
    if (yaw < -180) yaw += 360
    const pitch = Math.max(
      -55,
      Math.min(55, dragState.startPitch - (event.clientY - dragState.startY) * 0.24),
    )

    dragState.velocityYaw = (deltaX * 0.5) / (elapsed / 1000)
    dragState.velocityPitch = (-deltaY * 0.24) / (elapsed / 1000)
    dragState.lastX = event.clientX
    dragState.lastY = event.clientY
    dragState.lastAt = now
    dragState.moved =
      dragState.moved
      || Math.abs(event.clientX - dragState.startX) > 4
      || Math.abs(event.clientY - dragState.startY) > 4

    event.currentTarget.style.setProperty('--manual-yaw', `${yaw.toFixed(2)}deg`)
    event.currentTarget.style.setProperty('--manual-pitch', `${pitch.toFixed(2)}deg`)
    discRotations.set(event.currentTarget, { yaw, pitch })
    updateDiscFacing(event.currentTarget, yaw)
    return
  }

  event.currentTarget.style.setProperty('--look-x', `${((0.5 - y) * 4).toFixed(2)}deg`)
  event.currentTarget.style.setProperty('--look-y', `${((x - 0.5) * 7).toFixed(2)}deg`)
  updateDiscFacing(
    event.currentTarget,
    discRotations.get(event.currentTarget)?.yaw ?? 0,
  )
}

function resetDiscLook(event) {
  event.currentTarget.style.setProperty('--look-x', '0deg')
  event.currentTarget.style.setProperty('--look-y', '0deg')
  event.currentTarget.style.setProperty('--ink-energy', '0.35')
  updateDiscFacing(
    event.currentTarget,
    discRotations.get(event.currentTarget)?.yaw ?? 0,
  )
}

function updateDiscFacing(element, manualYaw) {
  const lookYaw = Number.parseFloat(element.style.getPropertyValue('--look-y')) || 0
  const pitch = Number.parseFloat(element.style.getPropertyValue('--manual-pitch')) || 0
  let totalYaw = (DISC_BASE_YAW + lookYaw + manualYaw) % 360

  if (totalYaw > 180) {
    totalYaw -= 360
  } else if (totalYaw < -180) {
    totalYaw += 360
  }

  element.classList.toggle('is-back-facing', Math.abs(totalYaw) > 90)
  applyDiscSheen(element, totalYaw, pitch)
}

function applyDiscSheen(element, totalYaw, pitch) {
  const yawRatio = Math.max(-1, Math.min(1, totalYaw / 180))
  const pitchRatio = Math.max(-1, Math.min(1, pitch / 55))
  const sheenX = 50 + yawRatio * 42
  const sheenAngle = 112 + yawRatio * 18 - pitchRatio * 8
  const dragBoost = element.classList.contains('is-dragging') ? 0.2 : 0
  const sheenOpacity = Math.min(
    1,
    0.14 + Math.abs(yawRatio) * 0.95 + Math.abs(pitchRatio) * 0.18 + dragBoost,
  )

  element.style.setProperty('--sheen-x', `${sheenX.toFixed(2)}%`)
  element.style.setProperty('--sheen-angle', `${sheenAngle.toFixed(2)}deg`)
  element.style.setProperty('--sheen-opacity', sheenOpacity.toFixed(3))
}

function handleDiscPointerDown(event, index) {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  window.cancelAnimationFrame(inertiaFrame)
  const rotation = discRotations.get(event.currentTarget) ?? { yaw: 0, pitch: 0 }
  dragState.active = true
  dragState.element = event.currentTarget
  dragState.pointerId = event.pointerId
  dragState.startX = event.clientX
  dragState.startY = event.clientY
  dragState.startAt = performance.now()
  dragState.startYaw = rotation.yaw
  dragState.startPitch = rotation.pitch
  dragState.velocityYaw = 0
  dragState.velocityPitch = 0
  dragState.lastX = event.clientX
  dragState.lastY = event.clientY
  dragState.lastAt = performance.now()
  dragState.moved = false
  event.currentTarget.dataset.discIndex = String(index)
  event.currentTarget.classList.add('is-dragging')
  event.currentTarget.setPointerCapture?.(event.pointerId)
}

function returnDiscToFront(element) {
  const rotation = discRotations.get(element) ?? { yaw: 0, pitch: 0 }
  let yaw = rotation.yaw
  let pitch = rotation.pitch
  let velocityYaw = dragState.velocityYaw * 0.18
  let velocityPitch = dragState.velocityPitch * 0.16
  let last = performance.now()

  if (reducedMotion.value) {
    element.style.setProperty('--manual-yaw', '0deg')
    element.style.setProperty('--manual-pitch', '0deg')
    element.classList.remove('is-back-facing')
    discRotations.set(element, { yaw: 0, pitch: 0 })
    updateDiscFacing(element, 0)
    return
  }

  const step = (now) => {
    const delta = Math.min((now - last) / 1000, 0.04)
    last = now
    velocityYaw += (-128 * yaw - 21 * velocityYaw) * delta
    velocityPitch += (-128 * pitch - 21 * velocityPitch) * delta
    yaw += velocityYaw * delta
    pitch += velocityPitch * delta
    element.style.setProperty('--manual-yaw', `${yaw.toFixed(2)}deg`)
    element.style.setProperty('--manual-pitch', `${pitch.toFixed(2)}deg`)
    updateDiscFacing(element, yaw)
    discRotations.set(element, { yaw, pitch })

    const moving =
      Math.abs(yaw) > 0.08
      || Math.abs(pitch) > 0.08
      || Math.abs(velocityYaw) > 0.5
      || Math.abs(velocityPitch) > 0.5

    if (moving) {
      inertiaFrame = window.requestAnimationFrame(step)
    } else {
      element.style.setProperty('--manual-yaw', '0deg')
      element.style.setProperty('--manual-pitch', '0deg')
      element.classList.remove('is-back-facing')
      discRotations.set(element, { yaw: 0, pitch: 0 })
      updateDiscFacing(element, 0)
    }
  }

  inertiaFrame = window.requestAnimationFrame(step)
}

function handleDiscPointerUp(event) {
  if (!dragState.active || dragState.element !== event.currentTarget) {
    return
  }

  const heldFor = performance.now() - dragState.startAt
  const shouldSuppressClick = dragState.moved || heldFor > 320
  const element = dragState.element
  dragState.active = false
  dragState.element = null
  dragState.pointerId = null
  element.classList.remove('is-dragging')
  element.style.setProperty('--ink-energy', '0.5')
  event.currentTarget.releasePointerCapture?.(event.pointerId)
  returnDiscToFront(element)

  if (shouldSuppressClick) {
    suppressClick = true
    window.clearTimeout(suppressClickTimer)
    suppressClickTimer = window.setTimeout(() => {
      suppressClick = false
    }, 0)
  }
}

onMounted(() => {
  updateViewportWidth()
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery.matches
  motionQuery.addEventListener?.('change', handleMotionChange)
  window.addEventListener('resize', updateViewportWidth, { passive: true })
  window.addEventListener('keydown', handleKeydown)
  if (!initialAlbumPage) {
    loadAlbums()
  }
})

onBeforeUnmount(() => {
  songsRequestId += 1
  pendingAlbumSteps.length = 0
  window.clearTimeout(switchTimer)
  window.clearTimeout(wheelTimer)
  window.clearTimeout(suppressClickTimer)
  window.cancelAnimationFrame(inertiaFrame)
  motionQuery?.removeEventListener?.('change', handleMotionChange)
  window.removeEventListener('resize', updateViewportWidth)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <SiteShell content-class="album-stage-content" tone="album" minimal>
    <section
      class="album-index"
      :class="{
        'is-ready': !loading && !loadError && albums.length,
      }"
      aria-label="周杰伦专辑光盘"
      @wheel="handleWheel"
    >
      <header class="album-index__header">
        <PillNav
          class="album-index__pill-nav"
          :items="navItems"
          active-href="/albums"
          item-style="pill"
          hover-effect="fill"
          indicator="dot"
          logo-alt="返回周杰伦星球首页"
          aria-label="专辑页主导航"
        />

        <span class="album-index__header-spacer" aria-hidden="true"></span>
      </header>

      <div class="album-index__body">
        <p v-if="loading" class="visually-hidden" role="status">正在加载专辑</p>

        <div v-else-if="loadError" class="album-index__status album-index__status--error" role="alert">
          <p>{{ loadError }}</p>
          <button type="button" @click="loadAlbums">重新加载</button>
        </div>

        <div v-else-if="!albums.length" class="album-index__status">
          <p>唱片架暂时是空的</p>
        </div>

        <div
          v-else
          class="album-index__stage"
          @pointerdown="handleStagePointerDown"
          @pointerup="handleStagePointerUp"
          @pointercancel="resetStageSwipe"
        >
        <aside
          v-if="currentAlbum"
          :key="currentAlbum.id"
          class="album-index__info"
          :aria-busy="songsLoading ? 'true' : 'false'"
          aria-live="polite"
        >
          <FoldText
            class="album-index__year"
            :text="currentAlbum.year"
            :stagger="0.018"
            :duration="0.45"
          />
          <h1>
            <FoldText
              :text="currentAlbum.title"
              :stagger="0.028"
              :duration="0.55"
            />
          </h1>

          <ol v-if="currentSongs.length" class="album-index__tracks">
            <li v-for="(song, index) in currentSongs" :key="song.id">
              <FoldText
                :text="song.title"
                split-by="line"
                :duration="0.42"
                :stagger="0"
                :delay="0.12 + index * 0.045"
              />
            </li>
          </ol>
          <p v-else-if="songsLoading" class="album-index__tracks-note">正在读取曲目…</p>
          <p v-else-if="songsError" class="album-index__tracks-note" role="alert">
            {{ songsError }}
          </p>
          <p v-else class="album-index__tracks-note">暂无收录曲目</p>
        </aside>

        <div class="album-disc-carousel" aria-label="专辑光盘列表">
          <Magnet
            v-for="disc in discItems"
            :key="disc.id"
            class="album-disc-item-shell"
            :class="{
              'is-active': disc.absoluteDistance === 0,
              'is-peripheral': disc.absoluteDistance > 0,
              'is-far': disc.absoluteDistance >= 2,
            }"
            :style="discItemStyle(disc)"
            :padding="100"
            :magnet-strength="2"
            :max-offset="isCompact ? 22 : 36"
            :disabled="!disc.visible"
            :aria-hidden="disc.visible ? undefined : 'true'"
          >
            <button
              class="album-disc-item"
              :class="{
                'is-active': disc.absoluteDistance === 0,
                'is-peripheral': disc.absoluteDistance > 0,
                'is-far': disc.absoluteDistance >= 2,
                'is-sun-child': disc.title === '太阳之子',
              }"
              :data-depth="disc.absoluteDistance"
              type="button"
              :tabindex="disc.visible ? 0 : -1"
              :aria-current="disc.absoluteDistance === 0 ? 'true' : undefined"
              :aria-label="disc.absoluteDistance === 0
                ? `《${disc.title}》，点击查看详情`
                : `将《${disc.title}》移到中央`"
              @click="handleDiscClick($event, disc.index)"
              @pointerdown="handleDiscPointerDown($event, disc.index)"
              @pointermove="handleDiscPointerMove"
              @pointerup="handleDiscPointerUp"
              @pointercancel="handleDiscPointerUp"
              @pointerleave="resetDiscLook"
            >
              <span class="album-disc-item__ink" aria-hidden="true">
                <svg viewBox="-20 -20 660 660" preserveAspectRatio="none">
                  <path
                    class="album-disc-item__ink-line"
                    pathLength="1"
                    d="M300 -10C432 -16 551 54 590 168C628 281 609 417 523 513C437 608 295 632 176 578C60 525 -17 406 2 277C21 150 115 29 247 1C265 -3 282 -7 300 -10Z"
                  ></path>
                  <path
                    class="album-disc-item__ink-line"
                    pathLength="1"
                    d="M288 8C415 -1 533 76 570 192C608 309 577 444 478 524C379 605 236 613 139 543C43 474 4 340 30 223C56 107 164 16 288 8Z"
                  ></path>
                  <path
                    class="album-disc-item__ink-line"
                    pathLength="1"
                    d="M305 22C422 25 514 95 548 198C582 301 557 426 476 506C395 585 270 607 174 554C79 501 14 393 22 281C31 171 105 61 213 32C244 23 274 20 305 22Z"
                  ></path>
                  <path
                    class="album-disc-item__ink-line"
                    pathLength="1"
                    d="M258 13C386 -11 519 39 579 133C640 228 638 365 566 471C494 578 369 643 241 618C112 593 18 493 2 369C-14 246 55 112 172 43C199 27 226 18 258 13Z"
                  ></path>
                  <path
                    class="album-disc-item__ink-orbit album-disc-item__ink-orbit--slow"
                    pathLength="1"
                    d="M288 8C415 -1 533 76 570 192C608 309 577 444 478 524C379 605 236 613 139 543C43 474 4 340 30 223C56 107 164 16 288 8Z"
                  ></path>
                  <path
                    class="album-disc-item__ink-orbit album-disc-item__ink-orbit--fast"
                    pathLength="1"
                    d="M305 22C422 25 514 95 548 198C582 301 557 426 476 506C395 585 270 607 174 554C79 501 14 393 22 281C31 171 105 61 213 32C244 23 274 20 305 22Z"
                  ></path>
                  <path
                    class="album-disc-item__ink-cursor"
                    pathLength="1"
                    d="M300 -10C432 -16 551 54 590 168C628 281 609 417 523 513C437 608 295 632 176 578C60 525 -17 406 2 277C21 150 115 29 247 1C265 -3 282 -7 300 -10Z"
                  ></path>
                  <path
                    class="album-disc-item__ink-cursor-trail album-disc-item__ink-cursor-trail--one"
                    pathLength="1"
                    d="M288 8C415 -1 533 76 570 192C608 309 577 444 478 524C379 605 236 613 139 543C43 474 4 340 30 223C56 107 164 16 288 8Z"
                  ></path>
                  <path
                    class="album-disc-item__ink-cursor-trail album-disc-item__ink-cursor-trail--two"
                    pathLength="1"
                    d="M258 13C386 -11 519 39 579 133C640 228 638 365 566 471C494 578 369 643 241 618C112 593 18 493 2 369C-14 246 55 112 172 43C199 27 226 18 258 13Z"
                  ></path>
                </svg>
              </span>

              <span class="album-disc-item__visual" aria-hidden="true">
                <span class="album-disc-tilt">
                  <span class="album-disc">
                    <span class="album-disc__front">
                      <span class="album-disc__edge"></span>
                      <span
                        class="album-disc__surface"
                        :class="{
                          'has-artwork': disc.artworkUrl && disc.title !== '太阳之子',
                          'has-sun-child-label': disc.title === '太阳之子',
                        }"
                      >
                        <span
                          v-if="disc.artworkUrl && disc.title !== '太阳之子'"
                          class="album-disc__artwork"
                          :style="{ backgroundImage: `url(${JSON.stringify(disc.artworkUrl)})` }"
                        ></span>
                        <span class="album-disc__silkscreen"></span>
                        <SunChildDiscLabel v-if="disc.title === '太阳之子'" />
                        <span class="album-disc__reflection"></span>
                        <span class="album-disc__hub">
                          <span></span>
                        </span>
                      </span>
                    </span>
                    <span class="album-disc__back">
                      <span class="album-disc__back-surface"></span>
                      <span class="album-disc__back-hub">
                        <span></span>
                      </span>
                    </span>
                  </span>
                </span>
              </span>

            </button>
          </Magnet>
        </div>
        </div>
      </div>
    </section>
  </SiteShell>
</template>
