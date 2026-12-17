<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

const props = defineProps({
  logo: {
    type: String,
    default: '',
  },
  logoAlt: {
    type: String,
    default: '周杰伦星球',
  },
  logoHref: {
    type: String,
    default: '/',
  },
  items: {
    type: Array,
    default: () => [],
  },
  activeHref: {
    type: String,
    default: '',
  },
  itemStyle: {
    type: String,
    default: 'pill',
  },
  hoverEffect: {
    type: String,
    default: 'fill',
  },
  indicator: {
    type: String,
    default: 'dot',
  },
  ariaLabel: {
    type: String,
    default: '主导航',
  },
})

const rootRef = ref(null)
const slots = ref([])
const hoveredIndex = ref(-1)
const focusedIndex = ref(-1)
const collapsed = ref(false)
const menuOpen = ref(false)
const ready = ref(false)
const dotOffset = ref(0)

const activeIndex = computed(() => {
  return props.items.findIndex((item) => item.href === props.activeHref)
})

function setItemRef(element, index) {
  slots.value[index] = element
}

function updateLayout() {
  collapsed.value = window.innerWidth < 900
  if (!collapsed.value) {
    menuOpen.value = false
  }
}

function updateDotPosition() {
  if (collapsed.value || activeIndex.value < 0) {
    return
  }

  nextTick(() => {
    const slot = slots.value[activeIndex.value]
    if (!slot) {
      return
    }

    dotOffset.value = slot.offsetLeft + slot.offsetWidth / 2
  })
}

function enterItem(index) {
  hoveredIndex.value = index
}

function leaveTrack() {
  hoveredIndex.value = -1
}

function focusItem(index) {
  focusedIndex.value = index
}

function blurItem() {
  focusedIndex.value = -1
}

function closeMenu() {
  menuOpen.value = false
}

function handleResize() {
  updateLayout()
  updateDotPosition()
}

watch(
  [activeIndex, collapsed, () => props.items.length],
  updateDotPosition,
)

onMounted(() => {
  updateLayout()
  window.addEventListener('resize', handleResize, { passive: true })
  document.fonts?.ready?.then(updateDotPosition).catch(() => undefined)

  nextTick(() => {
    window.requestAnimationFrame(() => {
      ready.value = true
      updateDotPosition()
    })
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <nav
    ref="rootRef"
    class="pill-nav"
    :class="{ 'is-ready': ready }"
    :data-items="itemStyle"
    :data-collapsed="collapsed ? '' : undefined"
    :data-indicator="indicator"
    :aria-label="ariaLabel"
  >
    <span class="pill-nav__logo">
      <RouterLink
        class="pill-nav__logo-link"
        :to="logoHref"
        :aria-label="logoAlt"
        @click="closeMenu"
      >
        <span class="pill-nav__mark">
          <img v-if="logo" :src="logo" alt="" draggable="false" />
          <span v-else aria-hidden="true">J</span>
        </span>
      </RouterLink>
      <span class="pill-nav__rim" aria-hidden="true"></span>
    </span>

    <div v-if="!collapsed" class="pill-nav__bar">
      <div class="pill-nav__track" @pointerleave="leaveTrack">
        <ul class="pill-nav__list">
          <li
            v-for="(item, index) in items"
            :key="item.href"
            :ref="(element) => setItemRef(element, index)"
            class="pill-nav__slot"
            :data-hover="hoverEffect === 'fill' && hoveredIndex === index ? '' : undefined"
            :data-lit="hoveredIndex === index || focusedIndex === index ? '' : undefined"
            @pointerenter="enterItem(index)"
            @focusin="focusItem(index)"
            @focusout="blurItem"
          >
            <RouterLink
              class="pill-nav__item"
              :to="item.href"
              :aria-current="index === activeIndex ? 'page' : undefined"
            >
              <span class="pill-nav__fill" aria-hidden="true"></span>
              <span class="pill-nav__face">{{ item.label }}</span>
              <span class="pill-nav__face-alt" aria-hidden="true">{{ item.label }}</span>
            </RouterLink>
          </li>
        </ul>

        <span
          v-if="indicator === 'dot' && activeIndex >= 0"
          class="pill-nav__dot"
          :style="{ left: `${dotOffset}px` }"
          aria-hidden="true"
        ></span>
      </div>
      <span class="pill-nav__rim" aria-hidden="true"></span>
    </div>

    <button
      v-else
      class="pill-nav__toggle"
      type="button"
      :aria-expanded="menuOpen"
      aria-controls="album-pill-menu"
      :aria-label="menuOpen ? '关闭菜单' : '打开菜单'"
      @click="menuOpen = !menuOpen"
    >
      <span class="pill-nav__burger" aria-hidden="true">
        <span class="pill-nav__line pill-nav__line--top"></span>
        <span class="pill-nav__line pill-nav__line--bottom"></span>
      </span>
      <span class="pill-nav__rim" aria-hidden="true"></span>
    </button>

    <Transition name="pill-menu">
      <div
        v-if="collapsed && menuOpen"
        id="album-pill-menu"
        class="pill-nav__panel"
      >
        <RouterLink
          v-for="item in items"
          :key="item.href"
          class="pill-nav__row"
          :to="item.href"
          :aria-current="item.href === activeHref ? 'page' : undefined"
          @click="closeMenu"
        >
          {{ item.label }}
        </RouterLink>
        <span class="pill-nav__rim" aria-hidden="true"></span>
      </div>
    </Transition>
  </nav>
</template>

<style scoped>
.pill-nav {
  --pn-h: 44px;
  --pn-pad: 4px;
  --pn-inner: 36px;
  --pn-x: 14px;
  --pn-font: 12px;
  --pn-gap: 8px;
  --pn-mark: 22px;
  --pn-roll: calc(var(--pn-inner) / 2 + 0.7em);
  --pn-surface: rgba(240, 240, 243, 0.78);
  --pn-edge: rgba(24, 24, 27, 0.08);
  --pn-rim: rgba(255, 255, 255, 0.96);
  --pn-shadow:
    0 18px 38px -24px rgba(24, 24, 27, 0.3),
    0 5px 14px -10px rgba(24, 24, 27, 0.17);
  --pn-text: rgba(24, 24, 27, 0.62);
  --pn-strong: #18181b;
  --pn-pill: linear-gradient(180deg, #2c2c31 0%, #18181b 100%);
  --pn-pill-ink: #ffffff;
  --pn-dot: #18181b;
  --pn-ring: rgba(24, 24, 27, 0.45);
  --pn-tile: linear-gradient(180deg, #ffffff 0%, #f5f5f7 100%);
  --pn-tile-rim:
    inset 0 0 0 1px rgba(24, 24, 27, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 1),
    0 4px 10px -5px rgba(24, 24, 27, 0.25);
  position: relative;
  z-index: 12;
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: var(--pn-gap);
  color: var(--pn-strong);
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  font-size: var(--pn-font);
  line-height: 1;
  -webkit-tap-highlight-color: transparent;
}

.pill-nav[data-collapsed] {
  width: min(100%, 430px);
  justify-content: space-between;
}

.pill-nav__logo,
.pill-nav__bar,
.pill-nav__toggle,
.pill-nav__panel {
  background: var(--pn-surface);
  box-shadow: var(--pn-shadow);
  -webkit-backdrop-filter: blur(20px) saturate(1.55);
  backdrop-filter: blur(20px) saturate(1.55);
}

.pill-nav__logo,
.pill-nav__toggle {
  position: relative;
  display: grid;
  flex: none;
  width: var(--pn-h);
  height: var(--pn-h);
  place-items: center;
  border-radius: 999px;
}

.pill-nav__logo {
  opacity: 0;
  transform: scale(0.62);
}

.pill-nav.is-ready .pill-nav__logo {
  opacity: 1;
  transform: scale(1);
  transition:
    opacity 420ms ease,
    transform 700ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.pill-nav__logo-link,
.pill-nav__toggle {
  border: 0;
  color: var(--pn-strong);
  text-decoration: none;
  cursor: pointer;
  outline: none;
}

.pill-nav__logo-link {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: inherit;
}

.pill-nav__mark {
  display: grid;
  width: var(--pn-mark);
  height: var(--pn-mark);
  place-items: center;
  color: #ffffff;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 12px;
  transition: transform 900ms cubic-bezier(0.65, 0, 0.25, 1);
}

.pill-nav__mark::before {
  position: absolute;
  width: var(--pn-mark);
  height: var(--pn-mark);
  border-radius: 50%;
  background: #18181b;
  content: "";
}

.pill-nav__mark > * {
  position: relative;
  z-index: 1;
}

.pill-nav__logo:hover .pill-nav__mark {
  transform: rotate(360deg);
}

.pill-nav__mark img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.pill-nav__bar {
  position: relative;
  display: flex;
  min-width: 0;
  height: var(--pn-h);
  align-items: center;
  padding: var(--pn-pad);
  border-radius: 999px;
  box-sizing: border-box;
  clip-path: inset(0 100% 0 0 round 999px);
}

.pill-nav.is-ready .pill-nav__bar {
  clip-path: inset(0 0 0 0 round 999px);
  transition: clip-path 760ms cubic-bezier(0.22, 1, 0.36, 1) 70ms;
}

.pill-nav__track {
  position: relative;
  height: 100%;
}

.pill-nav__list {
  display: flex;
  height: 100%;
  align-items: stretch;
  gap: 3px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pill-nav__slot {
  display: flex;
  opacity: 0;
  transform: translateX(-9px);
}

.pill-nav.is-ready .pill-nav__slot {
  opacity: 1;
  transform: translateX(0);
  transition:
    opacity 380ms ease,
    transform 560ms cubic-bezier(0.22, 1, 0.36, 1);
}

.pill-nav.is-ready .pill-nav__slot:nth-child(2) {
  transition-delay: 50ms;
}

.pill-nav.is-ready .pill-nav__slot:nth-child(3) {
  transition-delay: 100ms;
}

.pill-nav.is-ready .pill-nav__slot:nth-child(4) {
  transition-delay: 150ms;
}

.pill-nav.is-ready .pill-nav__slot:nth-child(5) {
  transition-delay: 200ms;
}

.pill-nav.is-ready .pill-nav__slot:nth-child(6) {
  transition-delay: 250ms;
}

.pill-nav.is-ready .pill-nav__slot:nth-child(7) {
  transition-delay: 300ms;
}

.pill-nav__item {
  position: relative;
  display: inline-flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  padding: 0 var(--pn-x);
  overflow: hidden;
  border-radius: 999px;
  background: var(--pn-tile);
  box-shadow: var(--pn-tile-rim);
  color: var(--pn-strong);
  font-size: inherit;
  font-weight: 500;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  isolation: isolate;
  outline: none;
}

.pill-nav__face,
.pill-nav__face-alt {
  display: inline-flex;
  align-items: center;
  transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
}

.pill-nav__face-alt {
  position: absolute;
  inset: 0;
  justify-content: center;
  color: var(--pn-pill-ink);
  transform: translateY(var(--pn-roll));
}

.pill-nav__slot[data-hover] .pill-nav__face {
  transform: translateY(calc(var(--pn-roll) * -1));
  transition-duration: 500ms;
}

.pill-nav__slot[data-hover] .pill-nav__face-alt {
  transform: translateY(0);
  transition-duration: 500ms;
}

.pill-nav__fill {
  position: absolute;
  top: 100%;
  left: 50%;
  z-index: -1;
  width: 320%;
  aspect-ratio: 1;
  margin: -160% 0 0 -160%;
  border-radius: 50%;
  background: var(--pn-pill);
  pointer-events: none;
  transform: scale(0);
  transition: transform 360ms cubic-bezier(0.4, 0, 0.2, 1);
}

.pill-nav__slot[data-hover] .pill-nav__fill {
  transform: scale(1);
  transition: transform 550ms cubic-bezier(0.22, 1, 0.36, 1);
}

.pill-nav__item:focus-visible {
  outline: 2px solid var(--pn-ring);
  outline-offset: -2px;
}

.pill-nav__dot {
  position: absolute;
  bottom: 4px;
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: var(--pn-dot);
  pointer-events: none;
  transform: translateX(-50%);
  transition: left 420ms cubic-bezier(0.34, 1.3, 0.64, 1);
}

.pill-nav__rim {
  position: absolute;
  z-index: 4;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    inset 0 0 0 1px var(--pn-edge),
    inset 0 1px 0 var(--pn-rim);
  pointer-events: none;
}

.pill-nav__toggle {
  padding: 0;
}

.pill-nav__toggle:focus-visible,
.pill-nav__row:focus-visible {
  outline: 2px solid var(--pn-ring);
  outline-offset: 2px;
}

.pill-nav__burger {
  position: relative;
  width: 16px;
  height: 10px;
}

.pill-nav__line {
  position: absolute;
  left: 0;
  width: 100%;
  height: 1.5px;
  border-radius: 2px;
  background: currentColor;
  transition: transform 360ms ease, top 360ms ease;
}

.pill-nav__line--top {
  top: 1.5px;
}

.pill-nav__line--bottom {
  top: 7px;
}

.pill-nav__toggle[aria-expanded="true"] .pill-nav__line--top {
  top: 4.25px;
  transform: rotate(45deg);
}

.pill-nav__toggle[aria-expanded="true"] .pill-nav__line--bottom {
  top: 4.25px;
  transform: rotate(-45deg);
}

.pill-nav__panel {
  position: absolute;
  z-index: -1;
  top: 0;
  right: 0;
  left: 0;
  display: grid;
  gap: 3px;
  padding: calc(var(--pn-h) + 10px) 5px 5px;
  border-radius: 24px;
}

.pill-nav__row {
  display: flex;
  min-height: calc(var(--pn-h) + 2px);
  align-items: center;
  padding: 0 16px;
  border-radius: 18px;
  color: var(--pn-strong);
  font-size: calc(var(--pn-font) + 1px);
  text-decoration: none;
  outline: none;
  transition: background 180ms ease, color 180ms ease;
}

.pill-nav__row:hover {
  background: rgba(24, 24, 27, 0.055);
}

.pill-nav__row[aria-current] {
  background: var(--pn-pill);
  box-shadow: var(--pn-tile-rim);
  color: var(--pn-pill-ink);
}

.pill-menu-enter-active,
.pill-menu-leave-active {
  transition:
    opacity 220ms ease,
    transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
  transform-origin: top right;
}

.pill-menu-enter-from,
.pill-menu-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.94);
}

@media (prefers-reduced-motion: reduce) {
  .pill-nav *,
  .pill-nav *::before,
  .pill-nav *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
