<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import AChouPanel from './AChouPanel.vue'

const POSITION_KEY = 'jay_foryou_achou_position_v1'
const FIRST_WORLD_KEY = 'jay_foryou_achou_first_world_v1'
const SEEN_MODULES_KEY = 'jay_foryou_achou_seen_modules_v1'
const DEFAULT_ANCHOR = { xRatio: 1, yRatio: 0.52, edge: 'right' }
const LEFT_ANCHOR = { xRatio: 0, yRatio: 0.78, edge: 'left' }

const route = useRoute()
const open = ref(false)
const ready = ref(false)
const homeStage = ref('intro')
const triggerRef = ref(null)
const panelRef = ref(null)
const peeking = ref(false)
const dragging = ref(false)
const position = ref({ x: 0, y: 0 })
const positionAnchor = ref(readStoredAnchor())
const viewport = ref({ width: 1440, height: 900 })
const edge = ref(null)

let previousFocus = null
let previousBodyOverflow = ''
let previousBodyPaddingRight = ''
let autoPeekTimer = null
let modulePeekTimer = null
let suppressClick = false
let dragState = null
let openedByPointer = false
let lastExternalFocus = null
const seenModules = new Set(readSeenModules())

function readStoredAnchor() {
  try {
    const value = JSON.parse(localStorage.getItem(POSITION_KEY) || 'null')
    if (
      value &&
      Number.isFinite(value.xRatio) &&
      Number.isFinite(value.yRatio)
    ) {
      return {
        xRatio: Math.min(1, Math.max(0, value.xRatio)),
        yRatio: Math.min(1, Math.max(0, value.yRatio)),
        edge: ['left', 'right', 'top', 'bottom'].includes(value.edge) ? value.edge : null,
      }
    }
  } catch {
    return null
  }

  return null
}

function writeStoredAnchor(anchor) {
  positionAnchor.value = anchor
  try {
    localStorage.setItem(POSITION_KEY, JSON.stringify(anchor))
  } catch {
    // 存储不可用时，位置仍在当前页面内保留。
  }
}

function readSeenModules() {
  try {
    const values = JSON.parse(localStorage.getItem(SEEN_MODULES_KEY) || '[]')
    return Array.isArray(values) ? values : []
  } catch {
    return []
  }
}

function rememberModule(key) {
  if (!key || seenModules.has(key)) {
    return
  }

  seenModules.add(key)
  try {
    localStorage.setItem(SEEN_MODULES_KEY, JSON.stringify([...seenModules]))
  } catch {
    // 存储不可用时仅失去跨会话去重。
  }
}

function getDockSize() {
  const rect = triggerRef.value?.getBoundingClientRect()
  return {
    width: rect?.width || (viewport.value.width <= 760 ? 52 : 58),
    height: rect?.height || (viewport.value.width <= 760 ? 52 : 58),
  }
}

function clampDockPosition(x, y) {
  const size = getDockSize()
  return {
    x: Math.min(Math.max(0, x), Math.max(0, viewport.value.width - size.width)),
    y: Math.min(Math.max(0, y), Math.max(0, viewport.value.height - size.height)),
  }
}

function detectDockEdge(current) {
  const size = getDockSize()
  const maxX = Math.max(0, viewport.value.width - size.width)
  const maxY = Math.max(0, viewport.value.height - size.height)
  const threshold = Math.min(32, size.width * 0.55)
  const candidates = [
    { edge: 'left', distance: current.x },
    { edge: 'right', distance: maxX - current.x },
    { edge: 'top', distance: current.y },
    { edge: 'bottom', distance: maxY - current.y },
  ].sort((left, right) => left.distance - right.distance)

  return candidates[0].distance <= threshold ? candidates[0].edge : null
}

function snapDockToEdge(current, dockEdge) {
  const size = getDockSize()
  const maxX = Math.max(0, viewport.value.width - size.width)
  const maxY = Math.max(0, viewport.value.height - size.height)
  const next = { ...current }

  if (dockEdge === 'left') next.x = 0
  if (dockEdge === 'right') next.x = maxX
  if (dockEdge === 'top') next.y = 0
  if (dockEdge === 'bottom') next.y = maxY
  return next
}

function applyAnchor(anchor) {
  const size = getDockSize()
  const availableX = Math.max(0, viewport.value.width - size.width)
  const availableY = Math.max(0, viewport.value.height - size.height)
  position.value = {
    x: anchor.xRatio * availableX,
    y: anchor.yRatio * availableY,
  }
  edge.value = anchor.edge || detectDockEdge(position.value)
}

function updateViewport() {
  viewport.value = {
    width: window.innerWidth,
    height: window.innerHeight,
  }
  applyAnchor(positionAnchor.value || DEFAULT_ANCHOR)
}

const expandsLeft = computed(
  () => position.value.x + (viewport.value.width <= 760 ? 26 : 29) > viewport.value.width / 2,
)

const hiddenOnRoute = computed(() => {
  const path = String(route.path || '/')
  if (path === '/login' || path === '/register') {
    return true
  }

  return path === '/' && homeStage.value !== 'world'
})

const context = computed(() => {
  const path = String(route.path || '/')

  if (path === '/') {
    return {
      key: 'home',
      hint: '我是阿 chou，不懂问我。',
    }
  }

  if (path === '/songs' || path.startsWith('/songs/')) {
    return {
      key: 'songs',
      hint: '歌曲多多，你喜欢什么类型？我帮你选一下。',
    }
  }

  if (path === '/albums' || path.startsWith('/albums/')) {
    return {
      key: 'albums',
      hint: '那么多张专辑别看花眼啦，需要帮忙叫我。',
    }
  }

  if (path === '/movies' || path.startsWith('/movies/')) {
    return {
      key: 'movies',
      hint: '电影看完想找首配歌？哎呦，不错哦，问我。',
    }
  }

  if (path === '/books' || path.startsWith('/books/')) {
    return {
      key: 'books',
      hint: '书翻累了？想听点什么都行，我帮你挑。',
    }
  }

  if (path === '/awards' || path.startsWith('/awards/')) {
    return {
      key: 'awards',
      hint: '奖项看得眼花？先听首歌缓缓，我帮你选。',
    }
  }

  if (path === '/external-works' || path.startsWith('/external-works/')) {
    return {
      key: 'external-works',
      hint: '合作作品看完，想找周杰伦的歌？叫我。',
    }
  }

  if (path === '/profile') {
    return {
      key: 'profile',
      hint: '回到自己的星球了，想听哪一首？',
    }
  }

  return {
    key: 'default',
    hint: '阿 chou 在线，想听什么尽管问。',
  }
})

const dockStyle = computed(() => {
  const tuck = viewport.value.width <= 760 ? 27 : 31
  let tuckX = 0
  let tuckY = 0

  if (edge.value === 'left') tuckX = -tuck
  if (edge.value === 'right') tuckX = tuck
  if (edge.value === 'top') tuckY = -tuck
  if (edge.value === 'bottom') tuckY = tuck

  return {
    transform: `translate3d(${position.value.x}px, ${position.value.y}px, 0)`,
    '--tuck-x': `${tuckX}px`,
    '--tuck-y': `${tuckY}px`,
  }
})

const dockVisible = computed(() => ready.value && !hiddenOnRoute.value && !open.value)

function lockPageScroll() {
  const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth)
  previousBodyOverflow = document.body.style.overflow
  previousBodyPaddingRight = document.body.style.paddingRight
  document.body.style.overflow = 'hidden'

  if (scrollbarWidth > 0) {
    const currentPadding = Number.parseFloat(getComputedStyle(document.body).paddingRight) || 0
    document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`
  }
}

function unlockPageScroll() {
  document.body.style.overflow = previousBodyOverflow
  document.body.style.paddingRight = previousBodyPaddingRight
}

function openAssistant(event) {
  if (open.value || hiddenOnRoute.value) {
    return
  }

  openedByPointer = event?.detail !== 0
  peeking.value = false
  previousFocus = openedByPointer
    ? lastExternalFocus
    : triggerRef.value
  open.value = true
}

function closeAssistant({ restoreFocus = true } = {}) {
  if (!open.value) {
    return
  }

  open.value = false
  triggerRef.value?.blur()

  if (restoreFocus) {
    nextTick(() => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true })
      } else if (!openedByPointer) {
        triggerRef.value?.focus({ preventScroll: true })
      } else {
        triggerRef.value?.blur()
      }
    })
  }
}

function rememberExternalFocus(event) {
  const target = event.target
  if (
    !(target instanceof HTMLElement) ||
    target.closest('.achou-dock, .achou-panel, .achou-backdrop')
  ) {
    return
  }

  lastExternalFocus = target
}

function getFocusableElements() {
  const root = panelRef.value?.$el
  if (!root) {
    return []
  }

  return Array.from(
    root.querySelectorAll(
      'button:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => {
    const style = getComputedStyle(element)
    return style.visibility !== 'hidden' && style.display !== 'none' && element.getClientRects().length > 0
  })
}

function onGlobalKeydown(event) {
  if (!open.value) {
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    closeAssistant()
    return
  }

  if (event.key !== 'Tab') {
    return
  }

  const focusable = getFocusableElements()
  if (!focusable.length) {
    event.preventDefault()
    return
  }

  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement

  if (event.shiftKey && (active === first || !focusable.includes(active))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || !focusable.includes(active))) {
    event.preventDefault()
    first.focus()
  }
}

function onPointerDown(event) {
  if (open.value || hiddenOnRoute.value || event.button > 0) {
    return
  }

  dragState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    originX: position.value.x,
    originY: position.value.y,
    moved: false,
  }
  triggerRef.value?.setPointerCapture?.(event.pointerId)
}

function onPointerMove(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) {
    return
  }

  const deltaX = event.clientX - dragState.startX
  const deltaY = event.clientY - dragState.startY
  if (!dragState.moved && Math.hypot(deltaX, deltaY) < 6) {
    return
  }

  dragState.moved = true
  dragging.value = true
  peeking.value = false
  position.value = clampDockPosition(
    dragState.originX + deltaX,
    dragState.originY + deltaY,
  )
}

function finishDrag(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) {
    return
  }

  const moved = dragState.moved
  dragState = null
  dragging.value = false

  if (moved) {
    triggerRef.value?.blur()
    window.setTimeout(() => triggerRef.value?.blur(), 0)

    const snappedEdge = detectDockEdge(position.value)
    if (snappedEdge) {
      position.value = snapDockToEdge(position.value, snappedEdge)
    }
    edge.value = snappedEdge

    const size = getDockSize()
    const availableX = Math.max(1, viewport.value.width - size.width)
    const availableY = Math.max(1, viewport.value.height - size.height)
    writeStoredAnchor({
      xRatio: position.value.x / availableX,
      yRatio: position.value.y / availableY,
      edge: snappedEdge,
    })
    suppressClick = true
    window.setTimeout(() => {
      suppressClick = false
    }, 80)
  }
}

function onDockClick(event) {
  if (suppressClick) {
    suppressClick = false
    return
  }

  openAssistant(event)
}

function showPeek(duration = 2000) {
  window.clearTimeout(autoPeekTimer)
  peeking.value = true
  autoPeekTimer = window.setTimeout(() => {
    peeking.value = false
  }, duration)
}

function scheduleFirstModulePeek(key) {
  if (
    !key ||
    key === 'home' ||
    key === 'default' ||
    seenModules.has(key) ||
    hiddenOnRoute.value
  ) {
    return
  }

  window.clearTimeout(modulePeekTimer)
  modulePeekTimer = window.setTimeout(() => {
    if (context.value.key !== key || hiddenOnRoute.value || open.value) {
      return
    }

    rememberModule(key)
    showPeek(2000)
  }, 900)
}

function onHomeStage(event) {
  if (route.path !== '/') {
    return
  }

  homeStage.value = event.detail?.stage === 'world' ? 'world' : 'intro'
}

function onHomeMenuOpened() {
  if (route.path !== '/' || homeStage.value !== 'world') {
    return
  }

  let firstWorld = false
  try {
    firstWorld = localStorage.getItem(FIRST_WORLD_KEY) !== '1'
  } catch {
    firstWorld = false
  }

  if (!firstWorld) {
    return
  }

  if (!positionAnchor.value) {
    writeStoredAnchor(LEFT_ANCHOR)
    applyAnchor(LEFT_ANCHOR)
  }

  try {
    localStorage.setItem(FIRST_WORLD_KEY, '1')
  } catch {
    // 无法持久化时，本次仍完成首次提示。
  }

  showPeek(2000)
}

watch(open, (isOpen) => {
  if (isOpen) {
    lockPageScroll()
    nextTick(() => panelRef.value?.focusComposer())
  } else {
    unlockPageScroll()
  }
})

watch(
  () => route.path,
  (path) => {
    homeStage.value = 'intro'
    window.clearTimeout(modulePeekTimer)
    window.clearTimeout(autoPeekTimer)
    peeking.value = false
    if (open.value) {
      closeAssistant({ restoreFocus: false })
    }

    if (path === '/login' || path === '/register') {
      return
    }

    window.setTimeout(() => {
      scheduleFirstModulePeek(context.value.key)
    }, 0)
  },
)

onMounted(() => {
  viewport.value = {
    width: window.innerWidth,
    height: window.innerHeight,
  }
  window.addEventListener('resize', updateViewport, { passive: true })
  window.addEventListener('keydown', onGlobalKeydown)
  document.addEventListener('focusin', rememberExternalFocus)
  window.addEventListener('jay:achou-home-stage', onHomeStage)
  window.addEventListener('jay:home-menu-opened', onHomeMenuOpened)
  nextTick(() => {
    applyAnchor(positionAnchor.value || DEFAULT_ANCHOR)
    ready.value = true
    scheduleFirstModulePeek(context.value.key)
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateViewport)
  window.removeEventListener('keydown', onGlobalKeydown)
  document.removeEventListener('focusin', rememberExternalFocus)
  window.removeEventListener('jay:achou-home-stage', onHomeStage)
  window.removeEventListener('jay:home-menu-opened', onHomeMenuOpened)
  window.clearTimeout(autoPeekTimer)
  window.clearTimeout(modulePeekTimer)
  if (open.value) {
    unlockPageScroll()
  }
})
</script>

<template>
  <aside
    class="achou-dock"
    :class="{
      'is-ready': dockVisible,
      'is-hidden': !dockVisible,
      'is-expand-left': expandsLeft,
      'is-expand-right': !expandsLeft,
      'is-tucked': Boolean(edge),
      'is-peeking': peeking,
      'is-dragging': dragging,
    }"
    :style="dockStyle"
    :aria-hidden="!dockVisible"
    :inert="!dockVisible"
    aria-label="阿 chou"
  >
    <button
      ref="triggerRef"
      type="button"
      class="achou-dock__mark-button"
      :aria-expanded="open"
      aria-controls="achou-panel"
      :aria-label="`打开阿 chou，${context.hint}`"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="finishDrag"
      @pointercancel="finishDrag"
      @click="onDockClick"
    >
      <span class="achou-dock__orbit" aria-hidden="true"></span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.4c1 5.9 3.7 8.6 9.6 9.6-5.9 1-8.6 3.7-9.6 9.6-1-5.9-3.7-8.6-9.6-9.6 5.9-1 8.6-3.7 9.6-9.6Z" />
        <circle cx="19" cy="5" r="1.5" />
      </svg>
    </button>

    <button
      type="button"
      class="achou-dock__hint"
      tabindex="-1"
      :aria-label="`让阿 chou 帮我，${context.hint}`"
      @click="openAssistant"
    >
      <span>{{ context.hint }}</span>
    </button>
  </aside>

  <Teleport to="body">
    <Transition name="achou-backdrop">
      <button
        v-if="open"
        type="button"
        class="achou-backdrop"
        tabindex="-1"
        aria-label="关闭阿 chou"
        @click="closeAssistant()"
      ></button>
    </Transition>

    <AChouPanel
      id="achou-panel"
      ref="panelRef"
      :open="open"
      :context-key="context.key"
      @close="closeAssistant()"
    />
  </Teleport>
</template>

<style scoped>
.achou-dock {
  --dock-width: 58px;
  --dock-height: 58px;
  --hint-width: 270px;
  position: fixed;
  z-index: 4290;
  top: 0;
  left: 0;
  width: var(--dock-width);
  height: var(--dock-height);
  pointer-events: none;
  translate: 0 0;
  transition:
    opacity 220ms ease,
    scale 260ms cubic-bezier(0.2, 0.8, 0.2, 1),
    translate 360ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 360ms cubic-bezier(0.16, 1, 0.3, 1);
}

.achou-dock.is-hidden {
  opacity: 0;
  scale: 0.86;
}

.achou-dock.is-tucked:not(:hover):not(:focus-within):not(.is-peeking):not(.is-dragging) {
  translate: var(--tuck-x) var(--tuck-y);
}

.achou-dock.is-dragging {
  transition: none;
}

.achou-dock__mark-button {
  position: relative;
  z-index: 2;
  display: grid;
  width: var(--dock-width);
  height: var(--dock-height);
  padding: 0;
  place-items: center;
  border: 1px solid rgba(244, 241, 232, 0.16);
  border-radius: 24px;
  background:
    radial-gradient(circle at 32% 26%, rgba(197, 176, 255, 0.2), transparent 34%),
    linear-gradient(140deg, rgba(139, 92, 246, 0.28), transparent 58%),
    #17161a;
  box-shadow:
    0 15px 38px rgba(4, 3, 8, 0.38),
    0 0 0 1px rgba(181, 154, 255, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  color: #d5c6ff;
  cursor: grab;
  pointer-events: auto;
  touch-action: none;
  transition:
    border-radius 280ms cubic-bezier(0.2, 0.8, 0.2, 1),
    box-shadow 220ms ease,
    color 180ms ease,
    scale 260ms cubic-bezier(0.16, 1.45, 0.3, 1),
    background 180ms ease;
}

.achou-dock__mark-button:hover,
.achou-dock__mark-button:focus-visible {
  color: #fff;
  box-shadow:
    0 18px 44px rgba(4, 3, 8, 0.42),
    inset 0 1px 0 rgba(255, 255, 255, 0.09);
  background:
    linear-gradient(140deg, rgba(139, 92, 246, 0.34), transparent 54%),
    #17161a;
}

.achou-dock.is-ready:not(:hover):not(:focus-within):not(.is-peeking):not(.is-dragging)
  .achou-dock__mark-button {
  scale: 0.88;
  opacity: 0.86;
  box-shadow:
    0 10px 26px rgba(4, 3, 8, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.achou-dock__mark-button:active,
.achou-dock.is-dragging .achou-dock__mark-button {
  cursor: grabbing;
  scale: 0.94;
}

.achou-dock__mark-button:focus-visible {
  outline: 2px solid #b89cff;
  outline-offset: 3px;
}

.achou-dock__mark-button > svg {
  position: relative;
  z-index: 1;
  width: 27px;
  height: 27px;
  fill: currentColor;
  transition: rotate 320ms cubic-bezier(0.16, 1.45, 0.3, 1);
}

.achou-dock__mark-button:hover > svg {
  rotate: 18deg;
}

.achou-dock__orbit {
  position: absolute;
  inset: 7px;
  border: 1px solid rgba(203, 184, 255, 0.2);
  border-radius: 50%;
  opacity: 0;
  scale: 0.72;
  transition:
    opacity 240ms ease,
    scale 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.achou-dock:hover .achou-dock__orbit,
.achou-dock:focus-within .achou-dock__orbit,
.achou-dock.is-peeking .achou-dock__orbit {
  opacity: 1;
  scale: 1;
}

.achou-dock__hint {
  position: absolute;
  top: 0;
  display: flex;
  width: 0;
  height: var(--dock-height);
  align-items: center;
  overflow: hidden;
  border: 1px solid rgba(244, 241, 232, 0.14);
  background:
    linear-gradient(135deg, rgba(139, 92, 246, 0.2), transparent 55%),
    #17161a;
  box-shadow: 0 15px 38px rgba(4, 3, 8, 0.34);
  color: rgba(244, 241, 232, 0.88);
  cursor: pointer;
  font: 500 12px/1.45 var(--font-body);
  opacity: 0;
  pointer-events: none;
  text-align: left;
  transform: scaleX(0.92);
  transition:
    width 420ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 360ms cubic-bezier(0.16, 1, 0.3, 1);
}

.achou-dock__hint > span {
  flex: 0 0 var(--hint-width);
  width: var(--hint-width);
  padding: 0 17px;
  white-space: nowrap;
}

.achou-dock.is-expand-left .achou-dock__hint {
  right: calc(100% - 1px);
  justify-content: flex-end;
  border-radius: 24px 10px 10px 24px;
  transform-origin: right center;
}

.achou-dock.is-expand-right .achou-dock__hint {
  left: calc(100% - 1px);
  border-radius: 10px 24px 24px 10px;
  transform-origin: left center;
}

.achou-dock:hover .achou-dock__hint,
.achou-dock:focus-within .achou-dock__hint,
.achou-dock.is-peeking .achou-dock__hint {
  width: var(--hint-width);
  opacity: 1;
  pointer-events: auto;
  transform: scaleX(1);
  transition:
    width 420ms cubic-bezier(0.16, 1, 0.3, 1),
    opacity 140ms ease 110ms,
    transform 360ms cubic-bezier(0.16, 1, 0.3, 1);
}

.achou-dock:hover .achou-dock__mark-button,
.achou-dock:focus-within .achou-dock__mark-button,
.achou-dock.is-peeking .achou-dock__mark-button {
  border-color: rgba(190, 166, 255, 0.35);
}

.achou-dock.is-expand-left:hover .achou-dock__mark-button,
.achou-dock.is-expand-left:focus-within .achou-dock__mark-button,
.achou-dock.is-expand-left.is-peeking .achou-dock__mark-button {
  border-radius: 10px 24px 24px 10px;
}

.achou-dock.is-expand-right:hover .achou-dock__mark-button,
.achou-dock.is-expand-right:focus-within .achou-dock__mark-button,
.achou-dock.is-expand-right.is-peeking .achou-dock__mark-button {
  border-radius: 24px 10px 10px 24px;
}

.achou-backdrop {
  position: fixed;
  z-index: 4270;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background:
    radial-gradient(circle at 72% 48%, rgba(139, 92, 246, 0.12), transparent 34%),
    rgba(6, 5, 10, 0.5);
  cursor: default;
  backdrop-filter: blur(5px) saturate(0.82);
}

.achou-backdrop-enter-active,
.achou-backdrop-leave-active {
  transition:
    opacity 360ms ease,
    backdrop-filter 420ms ease;
}

.achou-backdrop-enter-from,
.achou-backdrop-leave-to {
  opacity: 0;
  backdrop-filter: blur(0) saturate(1);
}

@media (max-width: 760px) {
  .achou-dock {
    --dock-width: 52px;
    --dock-height: 52px;
    --hint-width: min(236px, calc(100vw - 64px));
  }

  .achou-dock__mark-button {
    border-radius: 22px;
  }

  .achou-dock__mark-button > svg {
    width: 25px;
    height: 25px;
  }

  .achou-dock__hint {
    font-size: 11px;
  }

  .achou-dock__hint > span {
    padding: 0 14px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .achou-dock,
  .achou-dock__mark-button,
  .achou-dock__mark-button > svg,
  .achou-dock__orbit,
  .achou-dock__hint,
  .achou-backdrop-enter-active,
  .achou-backdrop-leave-active {
    transition-duration: 1ms;
  }
}
</style>
