<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

import VariableProximity from './VariableProximity.vue'

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  position: {
    type: String,
    default: 'right',
  },
  colors: {
    type: Array,
    default: () => ['#b497cf', '#5227ff'],
  },
  displayItemNumbering: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['open', 'close'])

const open = ref(false)
const panelRef = ref(null)
const toggleRef = ref(null)
let pendingNavigationScrollTop = 0

function openMenu() {
  if (open.value) {
    return
  }

  open.value = true
  emit('open')
}

function closeMenu({ restoreFocus = false } = {}) {
  if (!open.value) {
    return
  }

  open.value = false
  emit('close')

  if (restoreFocus) {
    nextTick(() => toggleRef.value?.focus())
  }
}

function toggleMenu() {
  if (open.value) {
    closeMenu()
  } else {
    openMenu()
  }
}

function handleItemPointerDown() {
  pendingNavigationScrollTop = window.scrollY
}

function handleItemClick() {
  const currentScrollTop = pendingNavigationScrollTop || window.scrollY
  document.activeElement?.blur?.()
  window.scrollTo({ top: currentScrollTop, behavior: 'auto' })
  closeMenu()
  const restoreHomeScroll = () => {
    if (window.location.pathname === '/') {
      window.scrollTo({ top: currentScrollTop, behavior: 'auto' })
    }
  }
  window.requestAnimationFrame(restoreHomeScroll)
  window.setTimeout(restoreHomeScroll, 40)
  window.setTimeout(restoreHomeScroll, 90)
}

function handleDocumentPointerDown(event) {
  if (!open.value) {
    return
  }

  if (
    panelRef.value?.contains(event.target)
    || toggleRef.value?.contains(event.target)
  ) {
    return
  }

  closeMenu()
}

function handleKeydown(event) {
  if (event.key === 'Escape' && open.value) {
    closeMenu({ restoreFocus: true })
  }
}

watch(open, (isOpen) => {
  if (isOpen) {
    document.addEventListener('pointerdown', handleDocumentPointerDown)
  } else {
    document.removeEventListener('pointerdown', handleDocumentPointerDown)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
})

defineExpose({
  openMenu,
  closeMenu,
  toggleMenu,
})
</script>

<template>
  <div
    class="staggered-menu"
    :class="{ 'is-open': open }"
    :data-position="position"
    :style="{ '--menu-accent': colors[0] }"
  >
    <button
      class="staggered-menu__backdrop"
      type="button"
      tabindex="-1"
      aria-label="关闭菜单"
      @click="closeMenu()"
    ></button>

    <div class="staggered-menu__prelayers" aria-hidden="true">
      <span
        v-for="(color, index) in colors"
        :key="`${color}-${index}`"
        class="staggered-menu__prelayer"
        :style="{
          background: color,
          '--layer-index': index,
        }"
      ></span>
    </div>

    <header class="staggered-menu__header">
      <button
        ref="toggleRef"
        class="staggered-menu__toggle"
        type="button"
        :aria-label="open ? '关闭菜单' : '打开菜单'"
        :aria-expanded="open"
        aria-controls="staggered-menu-panel"
        @click="toggleMenu"
        @keydown.esc="handleKeydown"
      >
        <span class="staggered-menu__toggle-copy" aria-hidden="true">
          <VariableProximity
            :label="open ? '关闭' : '菜单'"
            :radius="60"
            :scale="1.04"
          />
        </span>
        <span class="staggered-menu__plus" aria-hidden="true">
          <i></i>
          <i></i>
        </span>
      </button>
    </header>

    <aside
      id="staggered-menu-panel"
      ref="panelRef"
      class="staggered-menu__panel"
      :aria-hidden="!open"
      :inert="!open"
      @keydown.esc="handleKeydown"
    >
      <p class="staggered-menu__eyebrow">
        <VariableProximity label="作品宇宙导航" :radius="86" />
      </p>

      <nav aria-label="站点导航">
        <ol
          class="staggered-menu__list"
          :class="{ 'has-numbering': displayItemNumbering }"
        >
          <li
            v-for="(item, index) in items"
            :key="item.label"
            class="staggered-menu__item"
            :style="{ '--item-index': index }"
          >
            <RouterLink
              :to="item.link"
              class="staggered-menu__link"
              @pointerdown="handleItemPointerDown"
              @click="handleItemClick"
            >
              <span>
                <VariableProximity
                  :label="item.label"
                  :radius="132"
                  :scale="1.07"
                  :lift="0.03"
                />
              </span>
              <span class="staggered-menu__index">
                <VariableProximity
                  :label="String(index + 1).padStart(2, '0')"
                  :radius="68"
                  :scale="1.04"
                />
              </span>
            </RouterLink>
          </li>
        </ol>
      </nav>

    </aside>
  </div>
</template>

<style scoped>
.staggered-menu {
  --menu-panel-width: clamp(330px, 38vw, 430px);
  position: absolute;
  inset: 0;
  z-index: 40;
  pointer-events: none;
  font-family: var(--font-smiley);
}

.staggered-menu__backdrop {
  position: absolute;
  inset: 0;
  padding: 0;
  border: 0;
  background: rgba(11, 6, 19, 0.18);
  cursor: default;
  opacity: 0;
  pointer-events: none;
  transition: opacity 550ms ease;
}

.staggered-menu.is-open .staggered-menu__backdrop {
  opacity: 1;
  pointer-events: auto;
}

.staggered-menu__prelayers {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: calc(var(--menu-panel-width) + 90px);
  pointer-events: none;
}

[data-position="left"] .staggered-menu__prelayers {
  right: auto;
  left: 0;
}

.staggered-menu__prelayer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: calc(var(--menu-panel-width) + 54px - var(--layer-index) * 26px);
  transform: translateX(110%);
  transition: transform 900ms cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: calc(var(--layer-index) * 95ms);
}

[data-position="left"] .staggered-menu__prelayer {
  right: auto;
  left: 0;
  transform: translateX(-110%);
}

.staggered-menu.is-open .staggered-menu__prelayer {
  transform: translateX(0);
}

.staggered-menu__header {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  min-height: 82px;
  padding: 20px clamp(24px, 4vw, 58px);
  z-index: 60;
  pointer-events: none;
}

.staggered-menu__toggle {
  pointer-events: auto;
}

.staggered-menu__toggle {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  gap: 13px;
  padding: 0 8px 0 16px;
  border: 1px solid rgba(180, 151, 207, 0.36);
  border-radius: 999px;
  background: rgba(11, 6, 19, 0.34);
  color: #f4f1fa;
  cursor: pointer;
  font: inherit;
  font-size: 10px;
  backdrop-filter: blur(10px);
  transition:
    color 400ms ease,
    border-color 400ms ease,
    background 400ms ease;
}

.staggered-menu__toggle:focus-visible {
  outline: 2px solid #a855f7;
  outline-offset: 4px;
}

.staggered-menu__toggle-copy {
  position: relative;
  display: inline-flex;
  min-width: 2.25em;
  align-items: center;
  justify-content: center;
  overflow: visible;
  text-align: center;
  white-space: nowrap;
}

.staggered-menu__plus {
  position: relative;
  width: 27px;
  height: 27px;
  border-radius: 50%;
  background: #ff6b6b;
  color: #ffffff;
  transition: transform 600ms cubic-bezier(0.16, 1, 0.3, 1);
}

.staggered-menu__plus i {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 10px;
  height: 1px;
  background: currentColor;
  transform: translate(-50%, -50%);
}

.staggered-menu__plus i:last-child {
  transform: translate(-50%, -50%) rotate(90deg);
}

.staggered-menu.is-open .staggered-menu__plus {
  transform: rotate(225deg);
}

.staggered-menu__panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  width: var(--menu-panel-width);
  flex-direction: column;
  padding: 112px clamp(34px, 4vw, 55px) 38px;
  overflow-y: auto;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.18), transparent 32%),
    #f5f2fa;
  color: #111111;
  box-shadow: -32px 0 80px rgba(0, 0, 0, 0.28);
  pointer-events: auto;
  transform: translateX(108%);
  transition: transform 900ms cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: 80ms;
}

[data-position="left"] .staggered-menu__panel {
  right: auto;
  left: 0;
  transform: translateX(-108%);
}

.staggered-menu.is-open .staggered-menu__panel {
  transform: translateX(0);
}

.staggered-menu.is-open .staggered-menu__toggle {
  border-color: rgba(17, 18, 20, 0.22);
  background: rgba(245, 242, 250, 0.9);
  color: #111111;
}

.staggered-menu__eyebrow {
  margin: 0 0 32px;
  color: #5227ff;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.13em;
}

.staggered-menu__list {
  display: grid;
  margin: 0;
  padding: 0;
  gap: 8px;
  list-style: none;
}

.staggered-menu__item {
  overflow: hidden;
  opacity: 0;
  transform: translateY(34px) rotate(2deg);
  transition:
    opacity 450ms ease,
    transform 850ms cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: calc(220ms + var(--item-index) * 65ms);
}

.staggered-menu.is-open .staggered-menu__item {
  opacity: 1;
  transform: translateY(0) rotate(0);
}

.staggered-menu__link {
  position: relative;
  display: block;
  padding: 4px 0;
  color: #111111;
  font-family: var(--font-smiley);
  font-size: clamp(33px, 3.2vw, 48px);
  line-height: 1.08;
  letter-spacing: -0.045em;
  transition: color 220ms ease, transform 350ms ease;
}

.staggered-menu__link:hover,
.staggered-menu__link:focus-visible {
  color: #5227ff;
  transform: translateX(7px);
}

.staggered-menu__link:focus-visible {
  outline: 2px solid #5227ff;
  outline-offset: 4px;
}

.staggered-menu__index {
  position: absolute;
  top: 10px;
  right: 0;
  color: #ff6b6b;
  font-family: var(--font-smiley);
  font-size: 10px;
  letter-spacing: 0;
}

@media (max-width: 760px) {
  .staggered-menu {
    --menu-panel-width: 100%;
  }

  .staggered-menu__header {
    min-height: 72px;
    padding: 15px 18px;
  }

  .staggered-menu__prelayer {
    width: calc(100% - var(--layer-index) * 20px);
  }

  .staggered-menu__panel {
    padding: 98px 25px 26px;
  }

  .staggered-menu__link {
    font-size: clamp(36px, 12vw, 52px);
  }
}
</style>
