<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { useRouter } from 'vue-router'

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
  albumId: {
    type: [String, Number],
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
const router = useRouter()
const menuOpen = ref(false)
const messageViewport = ref(null)
const messageTrack = ref(null)
const messageOverflow = ref(0)
let messageMeasureFrame = null
let messageMeasureTimer = null
let messageResizeObserver = null
let messageTrackResizeObserver = null
let messageAnimation = null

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

function returnToPreviousPage() {
  const historyBack = window.history.state?.back
  if (typeof historyBack === 'string' && historyBack) {
    router.back()
    return
  }

  router.push({
    name: 'albums',
    query: props.albumId
      ? { albumId: String(props.albumId) }
      : undefined,
  })
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    closeMenu()
  }
}

const messageAnimationDuration = computed(() => {
  const duration = Math.min(8.2, Math.max(5.2, 4.2 + messageOverflow.value / 42))
  return Math.round(duration * 1000)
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
  const nextOverflow = contentWidth > availableWidth + 1
    ? Math.ceil(contentWidth - availableWidth + 24)
    : 0
  if (nextOverflow === messageOverflow.value && messageAnimation) {
    return
  }
  messageOverflow.value = nextOverflow
  restartMessageAnimation()
}

function restartMessageAnimation() {
  messageAnimation?.cancel()
  messageAnimation = null
  const track = messageTrack.value
  const overflow = messageOverflow.value
  if (
    !track
    || overflow <= 0
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return
  }

  const initialDelay = 760
  const holdAtEnd = 600
  const fadeOutDuration = 180
  const fadeInDuration = 220
  const moveDuration = messageAnimationDuration.value
  const resetAtMs =
    initialDelay
    + moveDuration
    + holdAtEnd
    + fadeOutDuration
  const resetEndMs = resetAtMs + 1
  const totalDuration = resetEndMs + fadeInDuration
  const movementStart = initialDelay / totalDuration
  const movementEnd = (initialDelay + moveDuration) / totalDuration
  const holdEnd = (initialDelay + moveDuration + holdAtEnd) / totalDuration
  const resetAt = resetAtMs / totalDuration
  const resetEnd = resetEndMs / totalDuration
  const fadeInEnd = 1

  messageAnimation = track.animate(
    [
      {
        offset: 0,
        transform: 'translateX(0)',
        opacity: 1,
      },
      {
        offset: movementStart,
        transform: 'translateX(0)',
        opacity: 1,
        easing: 'cubic-bezier(0.45, 0, 0.2, 1)',
      },
      {
        offset: movementEnd,
        transform: `translateX(-${overflow}px)`,
        opacity: 1,
      },
      {
        offset: holdEnd,
        transform: `translateX(-${overflow}px)`,
        opacity: 1,
      },
      {
        offset: resetAt,
        transform: `translateX(-${overflow}px)`,
        opacity: 0,
      },
      {
        offset: resetEnd,
        transform: 'translateX(0)',
        opacity: 0,
      },
      {
        offset: fadeInEnd,
        transform: 'translateX(0)',
        opacity: 1,
      },
    ],
    {
      duration: totalDuration,
      iterations: Number.POSITIVE_INFINITY,
    },
  )
}

function pauseMessageAnimation() {
  messageAnimation?.pause()
}

function resumeMessageAnimation() {
  if (messageAnimation?.playState === 'paused') {
    messageAnimation.play()
  }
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
    messageAnimation?.cancel()
    messageAnimation = null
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
      messageAnimation?.cancel()
      messageAnimation = null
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
  messageAnimation?.cancel()
  messageAnimation = null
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

    <button
      class="album-detail-nav__back"
      type="button"
      aria-label="返回上一页"
      @click="returnToPreviousPage"
    >
      <span class="album-detail-nav__back-sign" aria-hidden="true">
        <svg viewBox="0 0 512 512">
          <path d="M217.9 105.9L340.7 228.7c7.2 7.2 11.3 17.1 11.3 27.3s-4.1 20.1-11.3 27.3L217.9 406.1c-6.4 6.4-15 9.9-24 9.9c-18.7 0-33.9-15.2-33.9-33.9l0-62.1L32 320c-17.7 0-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32l128 0 0-62.1c0-18.7 15.2-33.9 33.9-33.9c9 0 17.6 3.6 24 9.9zM352 416l64 0c17.7 0 32-14.3 32-32l0-256c0-17.7-14.3-32-32-32l-64 0c-17.7 0-32-14.3-32-32s14.3-32 32-32l64 0c53 0 96 43 96 96l0 256c0 53-43 96-96 96l-64 0c-17.7 0-32-14.3-32-32s14.3-32 32-32z"></path>
        </svg>
      </span>
      <span class="album-detail-nav__back-text" aria-hidden="true">返回上一页</span>
    </button>

    <div
      ref="messageViewport"
      class="album-detail-nav__message"
      :class="{ 'has-overflow': messageOverflow > 0 }"
      aria-live="polite"
      @pointerenter="pauseMessageAnimation"
      @pointerleave="resumeMessageAnimation"
      @focusin="pauseMessageAnimation"
      @focusout="resumeMessageAnimation"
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
              <small v-if="item.active">正在浏览</small>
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
  --nav-back-size: 32px;
  --nav-back-expanded-width: 116px;
  --nav-back-surface: rgba(17, 17, 16, 0.075);
  --nav-back-surface-hover: rgba(17, 17, 16, 0.12);
  --nav-back-border: rgba(17, 17, 16, 0.2);
  --nav-back-ink: #111110;
  --nav-back-focus: #111110;
  position: fixed;
  z-index: 5200;
  top: 16px;
  left: 50%;
  display: grid;
  width: min(460px, calc(100vw - 40px));
  height: 42px;
  grid-template-columns: auto auto minmax(0, 1fr) auto;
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
  --nav-back-size: 27px;
  top: 9px;
  width: min(410px, calc(100vw - 24px));
  height: 38px;
  background: rgba(243, 242, 238, 0.94);
}

.album-detail-nav.is-on-paper {
  --nav-paper: #191918;
  --nav-ink: #f3f2ee;
  --nav-muted: #a3a29c;
  --nav-line: rgba(243, 242, 238, 0.18);
  --nav-back-surface: rgba(0, 0, 0, 0.34);
  --nav-back-surface-hover: rgba(0, 0, 0, 0.5);
  --nav-back-border: rgba(243, 242, 238, 0.22);
  --nav-back-ink: #f3f2ee;
  --nav-back-focus: #f3f2ee;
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

/*
 * 返回按钮的展开动效改编自 Uiverse.io 的 hard-panther-43：
 * https://uiverse.io/vinodjangid07/hard-panther-43
 *
 * MIT License
 * Copyright (c) 2023 Uiverse.io
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
.album-detail-nav__back {
  position: relative;
  display: flex;
  width: var(--nav-back-size);
  height: var(--nav-back-size);
  flex: none;
  align-items: center;
  justify-content: flex-start;
  margin: 0 4px 0 2px;
  overflow: hidden;
  border: 1px solid var(--nav-back-border);
  border-radius: 4px;
  background: var(--nav-back-surface);
  color: var(--nav-back-ink);
  cursor: pointer;
  transition:
    width 300ms ease,
    background-color 300ms ease,
    border-color 300ms ease;
}

.album-detail-nav__back:hover {
  width: var(--nav-back-expanded-width);
  background: var(--nav-back-surface-hover);
}

.album-detail-nav__back-sign {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  transition-duration: 0.3s;
}

.album-detail-nav__back-sign svg {
  width: 16px;
  flex: none;
  transform: scaleX(-1);
}

.album-detail-nav__back-sign svg path {
  fill: currentColor;
}

.album-detail-nav__back-text {
  position: absolute;
  right: 0;
  width: 0;
  padding-right: 0;
  color: var(--nav-back-ink);
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  font-size: 10px;
  font-weight: 600;
  opacity: 0;
  line-height: 1;
  text-align: center;
  transition-duration: 0.3s;
  white-space: nowrap;
}

.album-detail-nav__back:hover .album-detail-nav__back-sign,
.album-detail-nav__back:focus-visible .album-detail-nav__back-sign {
  width: 34%;
  padding-left: 10px;
}

.album-detail-nav__back:hover .album-detail-nav__back-text,
.album-detail-nav__back:focus-visible .album-detail-nav__back-text {
  width: 66%;
  padding-right: 7px;
  opacity: 1;
}

.album-detail-nav__back:focus-visible {
  width: var(--nav-back-expanded-width);
  outline: 2px solid var(--nav-back-focus);
  outline-offset: 2px;
}

.album-detail-nav__back:active {
  transform: translate(2px, 2px);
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
  justify-content: flex-start;
  will-change: transform;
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
  top: 58px;
  left: 50%;
  display: grid;
  width: min(460px, calc(100vw - 40px));
  max-height: min(52svh, calc(100svh - 74px));
  grid-template-rows: minmax(0, 1fr);
  overflow-x: hidden;
  overflow-y: auto;
  border: 0;
  border-radius: 0 0 6px 6px;
  background: #101010;
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.42);
  transform: translateX(-50%);
}

.album-detail-menu__panel.is-dense {
  top: 47px;
  width: min(410px, calc(100vw - 24px));
  max-height: min(52svh, calc(100svh - 63px));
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
    --nav-back-expanded-width: 108px;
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
    max-width: 56px;
    padding-right: 6px;
  }

  .album-detail-nav__mark {
    width: 30px;
    height: 30px;
  }

  .album-detail-nav__album {
    display: none;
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
    top: 50px;
    left: 50%;
    width: calc(100vw - 16px);
    max-height: min(52svh, calc(100svh - 66px));
    border-radius: 0 0 6px 6px;
    transform: translateX(-50%);
  }

  .album-detail-menu__panel.is-dense {
    top: 42px;
    width: calc(100vw - 12px);
    max-height: min(52svh, calc(100svh - 58px));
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
