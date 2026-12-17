<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

import { useAuthStore } from '../stores/auth'
import SplitFlapText from './SplitFlapText.vue'

const props = defineProps({
  albumTitle: {
    type: String,
    default: '',
  },
  albumYear: {
    type: String,
    default: '',
  },
  centerText: {
    type: String,
    default: '',
  },
  dense: {
    type: Boolean,
    default: false,
  },
  showAlbumTitle: {
    type: Boolean,
    default: false,
  },
  onPaper: {
    type: Boolean,
    default: false,
  },
})

const authStore = useAuthStore()
const menuOpen = ref(false)
const messageViewport = ref(null)
const messageTrack = ref(null)
const messageOverflow = ref(0)
let messageMeasureFrame = null
let messageMeasureTimer = null
let messageResizeObserver = null
let messageTrackResizeObserver = null

const navItems = computed(() => [
  { label: '首页', href: '/' },
  { label: '歌曲', href: '/songs' },
  { label: '专辑', href: '/albums', active: true },
  { label: '电影', href: '/movies' },
  { label: '书籍', href: '/books' },
  { label: '奖项', href: '/awards' },
  { label: '合作创作', href: '/external-works' },
  authStore.isLoggedIn
    ? { label: '我的星球', href: '/profile' }
    : { label: '登录星球', href: '/login' },
])

function closeMenu() {
  menuOpen.value = false
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    closeMenu()
  }
}

const messageAnimationDuration = computed(() => {
  const duration = Math.min(8.2, Math.max(5.2, 4.2 + messageOverflow.value / 42))
  return `${duration.toFixed(2)}s`
})

function measureMessageOverflow() {
  const viewport = messageViewport.value
  const track = messageTrack.value
  if (!viewport || !track || !track.offsetWidth) {
    return
  }

  const style = window.getComputedStyle(viewport)
  const availableWidth =
    viewport.clientWidth
    - Number.parseFloat(style.paddingLeft || '0')
    - Number.parseFloat(style.paddingRight || '0')
  const contentWidth = Math.ceil(track.scrollWidth)
  messageOverflow.value = contentWidth > availableWidth + 1
    ? Math.ceil(contentWidth - availableWidth + 24)
    : 0
}

function scheduleMessageMeasure(delay = 0) {
  window.cancelAnimationFrame(messageMeasureFrame)
  window.clearTimeout(messageMeasureTimer)
  const run = () => {
    messageMeasureFrame = window.requestAnimationFrame(measureMessageOverflow)
  }

  if (delay > 0) {
    messageMeasureTimer = window.setTimeout(run, delay)
  } else {
    run()
  }
}

watch(menuOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
  document.removeEventListener('keydown', handleKeydown)
  if (open) {
    document.addEventListener('keydown', handleKeydown)
  }
})

watch(
  () => props.centerText,
  async () => {
    messageOverflow.value = 0
    await nextTick()
    scheduleMessageMeasure()
    scheduleMessageMeasure(650)
  },
  { immediate: true },
)

watch(
  messageTrack,
  (track, previousTrack) => {
    if (previousTrack) {
      messageTrackResizeObserver?.unobserve(previousTrack)
    }
    if (track) {
      messageTrackResizeObserver?.observe(track)
      scheduleMessageMeasure()
      scheduleMessageMeasure(650)
    }
  },
  { flush: 'post' },
)

onMounted(() => {
  messageResizeObserver = new ResizeObserver(() => {
    scheduleMessageMeasure()
  })
  messageTrackResizeObserver = new ResizeObserver(() => {
    scheduleMessageMeasure()
  })
  if (messageViewport.value) {
    messageResizeObserver.observe(messageViewport.value)
  }
  if (messageTrack.value) {
    messageTrackResizeObserver.observe(messageTrack.value)
  }
  document.fonts?.ready.then(() => {
    scheduleMessageMeasure()
  })
  scheduleMessageMeasure(80)
})

onBeforeUnmount(() => {
  messageResizeObserver?.disconnect()
  messageTrackResizeObserver?.disconnect()
  window.cancelAnimationFrame(messageMeasureFrame)
  window.clearTimeout(messageMeasureTimer)
  document.body.style.overflow = ''
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <header
    class="album-detail-nav"
    :class="{
      'is-dense': dense,
      'is-menu-open': menuOpen,
      'is-on-paper': onPaper,
    }"
  >
    <RouterLink class="album-detail-nav__brand" to="/" aria-label="返回周杰伦星球首页">
      <span class="album-detail-nav__mark">J</span>
      <Transition name="album-nav-title">
        <span v-if="showAlbumTitle" class="album-detail-nav__album">
          <strong>{{ albumTitle }}</strong>
          <small>{{ albumYear }}</small>
        </span>
      </Transition>
    </RouterLink>

    <div
      ref="messageViewport"
      class="album-detail-nav__message"
      :class="{ 'has-overflow': messageOverflow > 0 }"
      aria-live="polite"
    >
      <Transition
        name="album-nav-message"
        @after-enter="scheduleMessageMeasure"
      >
        <div
          :key="centerText"
          ref="messageTrack"
          class="album-detail-nav__message-track"
          :class="{ 'is-overflowing': messageOverflow > 0 }"
          :style="{
            '--nav-message-distance': `${messageOverflow}px`,
            '--nav-message-duration': messageAnimationDuration,
          }"
          :title="messageOverflow > 0 ? centerText : undefined"
        >
          <SplitFlapText
            :text="centerText"
            :flip-duration="0.08"
            :stagger="0.018"
            :flips-per-char="6"
            charset="alphanumeric"
          />
        </div>
      </Transition>
    </div>

    <button
      class="album-detail-nav__toggle"
      type="button"
      :aria-expanded="menuOpen"
      aria-controls="album-detail-menu"
      :aria-label="menuOpen ? '关闭专辑导航' : '打开专辑导航'"
      @click="toggleMenu"
    >
      <span></span>
      <span></span>
      <span></span>
    </button>
  </header>

  <Teleport to="body">
    <Transition name="album-menu">
      <div v-if="menuOpen" class="album-detail-menu" id="album-detail-menu">
        <button
          class="album-detail-menu__backdrop"
          type="button"
          aria-label="关闭导航"
          @click="closeMenu"
        ></button>

        <section
          class="album-detail-menu__panel"
          :class="{ 'is-dense': dense }"
          aria-label="专辑导航"
        >
          <header class="album-detail-menu__header">
            <span class="album-detail-menu__mark" aria-hidden="true">J</span>
            <div class="album-detail-menu__heading">
              <span>ALBUM MENU</span>
              <strong>{{ albumTitle }}</strong>
            </div>
            <button type="button" aria-label="关闭导航" @click="closeMenu">
              <i></i>
            </button>
          </header>

          <nav class="album-detail-menu__routes" aria-label="全站模块">
            <RouterLink
              v-for="item in navItems"
              :key="item.href"
              class="album-detail-menu__route"
              :to="item.href"
              :aria-current="item.active ? 'page' : undefined"
              @click="closeMenu"
            >
              <span>{{ item.label }}</span>
              <small>{{ item.active ? '正在浏览' : '进入模块' }}</small>
            </RouterLink>
          </nav>

        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.album-detail-nav {
  --nav-paper: rgba(243, 242, 238, 0.88);
  --nav-ink: #111110;
  --nav-muted: #73736f;
  --nav-line: rgba(17, 17, 16, 0.14);
  position: fixed;
  z-index: 80;
  top: 16px;
  left: 50%;
  display: grid;
  width: min(360px, calc(100vw - 40px));
  height: 42px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  padding: 4px 5px 4px 4px;
  border: 1px solid rgba(17, 17, 16, 0.1);
  border-radius: 6px;
  background: var(--nav-paper);
  box-shadow:
    0 22px 60px -32px rgba(17, 17, 16, 0.34),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  color: var(--nav-ink);
  -webkit-backdrop-filter: blur(20px) saturate(1.2);
  backdrop-filter: blur(20px) saturate(1.2);
  transform: translateX(-50%);
  transition:
    top 420ms cubic-bezier(0.22, 1, 0.36, 1),
    height 420ms cubic-bezier(0.22, 1, 0.36, 1),
    width 420ms cubic-bezier(0.22, 1, 0.36, 1),
    background 220ms ease;
}

.album-detail-nav.is-dense {
  top: 9px;
  width: min(300px, calc(100vw - 24px));
  height: 38px;
  background: rgba(243, 242, 238, 0.94);
}

.album-detail-nav.is-on-paper {
  --nav-paper: #191918;
  --nav-ink: #f3f2ee;
  --nav-muted: #a3a29c;
  --nav-line: rgba(243, 242, 238, 0.18);
  border-color: rgba(243, 242, 238, 0.12);
  background: var(--nav-paper);
  box-shadow:
    0 22px 60px -34px rgba(17, 17, 16, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.album-detail-nav.is-on-paper.is-dense {
  background: var(--nav-paper);
}

.album-detail-nav.is-menu-open {
  background: rgba(243, 242, 238, 0.96);
}

.album-detail-nav__brand {
  display: flex;
  height: 100%;
  min-width: 0;
  align-items: center;
  gap: 8px;
  padding-right: 10px;
  border-right: 1px solid var(--nav-line);
}

.album-detail-nav__mark {
  display: grid;
  flex: none;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
  background: var(--nav-ink);
  color: var(--nav-paper);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 13px;
  transition:
    width 360ms ease,
    height 360ms ease,
    transform 600ms cubic-bezier(0.34, 1.4, 0.64, 1);
}

.album-detail-nav.is-dense .album-detail-nav__mark {
  width: 26px;
  height: 26px;
  font-size: 11px;
}

.album-detail-nav.is-dense .album-detail-nav__album {
  display: none;
}

.album-detail-nav__brand:hover .album-detail-nav__mark {
  transform: rotate(360deg);
}

.album-detail-nav__album {
  display: grid;
  max-width: 116px;
  gap: 1px;
  overflow: hidden;
  white-space: nowrap;
}

.album-detail-nav__album strong {
  overflow: hidden;
  font-family: "Songti SC", "STSong", "SimSun", serif;
  font-size: 11px;
  font-weight: 500;
  text-overflow: ellipsis;
}

.album-detail-nav__album small {
  color: var(--nav-muted);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 7px;
  letter-spacing: 0.08em;
}

.album-detail-nav__message {
  position: relative;
  display: flex;
  min-width: 0;
  height: 100%;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  overflow: hidden;
  text-align: center;
}

.album-detail-nav__message.has-overflow {
  justify-content: flex-start;
}

.album-detail-nav__message.has-overflow::after {
  position: absolute;
  z-index: 1;
  top: 0;
  right: 0;
  bottom: 0;
  width: 18px;
  background: linear-gradient(90deg, rgba(243, 242, 238, 0), var(--nav-paper));
  content: "";
  pointer-events: none;
}

.album-detail-nav__message-track {
  display: flex;
  width: max-content;
  min-width: 100%;
  flex: none;
  align-items: center;
  justify-content: center;
}

.album-detail-nav__message-track.is-overflowing {
  animation: album-nav-message-drift var(--nav-message-duration, 6s) cubic-bezier(0.45, 0, 0.2, 1) 760ms 1 forwards;
  justify-content: flex-start;
  will-change: transform;
}

.album-detail-nav__message:hover .album-detail-nav__message-track,
.album-detail-nav__message:focus-within .album-detail-nav__message-track {
  animation-play-state: paused;
}

.album-detail-nav__message-track :deep(.split-flap-text) {
  --split-flap-flip-duration: 80ms;
  --split-flap-font-size: 10.5px;
  --split-flap-gap: 1px;
  --split-flap-tile-radius: 2px;
  max-width: none;
  flex: none;
  overflow: visible;
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

@keyframes album-nav-message-drift {
  0%,
  14% {
    transform: translateX(0);
  }

  60%,
  100% {
    transform: translateX(calc(-1 * var(--nav-message-distance, 0px)));
  }
}

.album-detail-nav__toggle {
  position: relative;
  display: grid;
  width: 32px;
  height: 32px;
  place-content: center;
  gap: 4px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--nav-ink);
  cursor: pointer;
  transition:
    width 360ms ease,
    height 360ms ease,
    background 180ms ease;
}

.album-detail-nav.is-dense .album-detail-nav__toggle {
  width: 27px;
  height: 27px;
}

.album-detail-nav__toggle:hover,
.album-detail-nav__toggle:focus-visible {
  background: rgba(17, 17, 16, 0.06);
  outline: none;
}

.album-detail-nav__toggle span {
  width: 15px;
  height: 1px;
  border-radius: 999px;
  background: currentColor;
  transition:
    transform 260ms ease,
    opacity 180ms ease;
}

.album-detail-nav__toggle[aria-expanded="true"] span:first-child {
  transform: translateY(5px) rotate(45deg);
}

.album-detail-nav__toggle[aria-expanded="true"] span:nth-child(2) {
  opacity: 0;
}

.album-detail-nav__toggle[aria-expanded="true"] span:last-child {
  transform: translateY(-5px) rotate(-45deg);
}

.album-nav-message-enter-active,
.album-nav-message-leave-active {
  transition:
    opacity 180ms ease,
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.album-nav-message-leave-active {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.album-nav-message-enter-from {
  opacity: 0;
  transform: translateY(9px);
}

.album-nav-message-leave-to {
  opacity: 0;
  transform: translateY(-9px);
}

.album-nav-title-enter-active,
.album-nav-title-leave-active {
  transition:
    opacity 220ms ease,
    transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.album-nav-title-enter-from,
.album-nav-title-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}

.album-detail-menu {
  position: fixed;
  z-index: 5100;
  inset: 0;
  color: #f3f2ee;
}

.album-detail-menu__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: rgba(8, 8, 8, 0.72);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
  cursor: default;
}

.album-detail-menu__panel {
  position: absolute;
  top: 16px;
  left: 50%;
  display: grid;
  width: min(360px, calc(100vw - 40px));
  max-height: min(34svh, calc(100svh - 32px));
  grid-template-rows: auto minmax(0, 1fr) auto;
  overflow-x: hidden;
  overflow-y: auto;
  border: 0;
  border-radius: 6px;
  background: #101010;
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.42);
  transform: translateX(-50%);
}

.album-detail-menu__panel.is-dense {
  top: 9px;
  width: min(300px, calc(100vw - 24px));
}

.album-detail-menu__header {
  display: grid;
  min-height: 38px;
  grid-template-columns: 38px minmax(0, 1fr) 34px;
  align-items: center;
  gap: 10px;
  padding: 3px 7px;
  border-bottom: 1px solid rgba(243, 242, 238, 0.14);
}

.album-detail-menu__mark {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: #f3f2ee;
  color: #111110;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 13px;
}

.album-detail-menu__heading {
  display: grid;
  justify-items: center;
  gap: 3px;
  text-align: center;
}

.album-detail-menu__heading span {
  color: rgba(243, 242, 238, 0.48);
  font-size: 6px;
  letter-spacing: 0.15em;
}

.album-detail-menu__heading strong {
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0.02em;
}

.album-detail-menu__header button {
  position: relative;
  width: 42px;
  height: 30px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.album-detail-menu__header button i {
  position: absolute;
  top: 14px;
  left: 10px;
  width: 22px;
  height: 2px;
  background: currentColor;
}

.album-detail-menu__routes {
  display: grid;
  align-content: start;
}

.album-detail-menu__route {
  display: grid;
  min-height: 40px;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 20px;
  padding: 5px 20px;
  border-bottom: 1px solid rgba(243, 242, 238, 0.28);
  transition:
    padding 220ms ease,
    background 180ms ease;
}

.album-detail-menu__route:hover,
.album-detail-menu__route:focus-visible {
  padding-right: 24px;
  padding-left: 24px;
  background: rgba(243, 242, 238, 0.055);
  outline: none;
}

.album-detail-menu__route span {
  font-size: 16px;
  font-weight: 500;
  line-height: 1;
}

.album-detail-menu__route small {
  color: rgba(243, 242, 238, 0.42);
  font-size: 7px;
  letter-spacing: 0.08em;
}

.album-detail-menu__route[aria-current="page"] span::after {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-left: 12px;
  border-radius: 50%;
  background: #bd3028;
  content: "";
  vertical-align: 0.2em;
}

.album-menu-enter-active,
.album-menu-leave-active {
  transition: opacity 260ms ease;
}

.album-menu-enter-active .album-detail-menu__panel,
.album-menu-leave-active .album-detail-menu__panel {
  transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1);
}

.album-menu-enter-from,
.album-menu-leave-to {
  opacity: 0;
}

.album-menu-enter-from .album-detail-menu__panel,
.album-menu-leave-to .album-detail-menu__panel {
  transform: translate(-50%, -14px) scale(0.985);
}

@media (max-width: 760px) {
  .album-detail-nav {
    top: 8px;
    width: calc(100vw - 16px);
    height: 42px;
  }

  .album-detail-nav.is-dense {
    top: 6px;
    width: calc(100vw - 12px);
    height: 36px;
  }

  .album-detail-nav__brand {
    max-width: 94px;
    padding-right: 6px;
  }

  .album-detail-nav__mark {
    width: 30px;
    height: 30px;
  }

  .album-detail-nav__album {
    max-width: 50px;
  }

  .album-detail-nav__album small {
    display: none;
  }

  .album-detail-nav__message {
    justify-content: flex-start;
    padding: 0 8px;
    text-align: left;
  }

  .album-detail-nav__message-track :deep(.split-flap-text) {
    --split-flap-font-size: 9.5px;
    font-size: 9.5px;
  }

  .album-detail-menu__panel {
    top: 8px;
    left: 50%;
    width: calc(100vw - 16px);
    max-height: 34svh;
    border-radius: 6px;
    transform: translateX(-50%);
  }

  .album-detail-menu__panel.is-dense {
    top: 6px;
    width: calc(100vw - 16px);
  }

  .album-detail-menu__header {
    min-height: 38px;
    grid-template-columns: 38px minmax(0, 1fr) 30px;
    gap: 8px;
    padding: 3px 6px;
  }

  .album-detail-menu__mark {
    width: 28px;
    height: 28px;
    font-size: 11px;
  }

  .album-detail-menu__heading strong {
    font-size: 13px;
  }

  .album-detail-menu__route {
    min-height: 40px;
    padding: 5px 14px;
  }

  .album-detail-menu__route:hover,
  .album-detail-menu__route:focus-visible {
    padding-right: 18px;
    padding-left: 18px;
  }

  .album-detail-menu__route span {
    font-size: 16px;
  }

}

@media (prefers-reduced-motion: reduce) {
  .album-detail-nav *,
  .album-detail-menu * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }

  .album-detail-nav__message-track.is-overflowing {
    animation: none;
  }
}
</style>
