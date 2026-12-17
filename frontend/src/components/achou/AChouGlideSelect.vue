<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  options: {
    type: Array,
    default: () => [],
  },
  modelValue: {
    type: String,
    default: '',
  },
  defaultValue: {
    type: String,
    default: '',
  },
  ariaLabel: {
    type: String,
    default: '选择选项',
  },
  showTags: {
    type: Boolean,
    default: false,
  },
  accentColor: {
    type: String,
    default: '#8b5cf6',
  },
  surfaceColor: {
    type: String,
    default: '#f4f1e8',
  },
  highlightColor: {
    type: String,
    default: '#25232a',
  },
  textColor: {
    type: String,
    default: '#25232a',
  },
  size: {
    type: String,
    default: 'sm',
  },
  radius: {
    type: Number,
    default: 12,
  },
  menuWidth: {
    type: Number,
    default: 188,
  },
  placement: {
    type: String,
    default: 'top',
  },
  align: {
    type: String,
    default: 'left',
  },
  popDuration: {
    type: Number,
    default: 180,
  },
  glideDuration: {
    type: Number,
    default: 220,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const rootRef = ref(null)
const triggerRef = ref(null)
const open = ref(false)
const activeIndex = ref(0)
const selectedValue = ref(props.modelValue || props.defaultValue || props.options[0]?.value || '')

const selected = computed(
  () => props.options.find((option) => option.value === selectedValue.value) || props.options[0],
)

const rootStyle = computed(() => ({
  '--glide-accent': props.accentColor,
  '--glide-surface': props.surfaceColor,
  '--glide-highlight': props.highlightColor,
  '--glide-text': props.textColor,
  '--glide-radius': `${props.radius}px`,
  '--glide-menu-width': `${props.menuWidth}px`,
  '--glide-pop': `${props.popDuration}ms`,
  '--glide-move': `${props.glideDuration}ms`,
}))

watch(
  () => props.modelValue,
  (value) => {
    if (value) {
      selectedValue.value = value
    }
  },
)

function openMenu(index) {
  const current = props.options.findIndex((option) => option.value === selectedValue.value)
  activeIndex.value = index ?? Math.max(0, current)
  open.value = true
}

function closeMenu({ restoreFocus = false } = {}) {
  open.value = false
  if (restoreFocus) {
    nextTick(() => triggerRef.value?.focus())
  }
}

function choose(option) {
  selectedValue.value = option.value
  emit('update:modelValue', option.value)
  emit('change', option.value, option)
  closeMenu({ restoreFocus: true })
}

function toggle() {
  if (open.value) {
    closeMenu()
  } else {
    openMenu()
  }
}

function move(offset) {
  if (!props.options.length) {
    return
  }

  if (!open.value) {
    openMenu()
    return
  }

  activeIndex.value = (activeIndex.value + offset + props.options.length) % props.options.length
}

function onKeydown(event) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    move(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    move(-1)
  } else if (event.key === 'Home') {
    event.preventDefault()
    activeIndex.value = 0
  } else if (event.key === 'End') {
    event.preventDefault()
    activeIndex.value = props.options.length - 1
  } else if ((event.key === 'Enter' || event.key === ' ') && open.value) {
    event.preventDefault()
    choose(props.options[activeIndex.value])
  } else if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    closeMenu({ restoreFocus: true })
  } else if (event.key === 'Tab') {
    closeMenu()
  }
}

function onDocumentPointerDown(event) {
  if (open.value && !rootRef.value?.contains(event.target)) {
    closeMenu()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})
</script>

<template>
  <div
    ref="rootRef"
    class="glide-select"
    :class="[`glide-select--${size}`, `glide-select--${placement}`, `glide-select--${align}`]"
    :style="rootStyle"
    @keydown="onKeydown"
  >
    <button
      ref="triggerRef"
      type="button"
      class="glide-select__trigger"
      :aria-label="ariaLabel"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="toggle"
    >
      <span class="glide-select__value">{{ selected?.label }}</span>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="m4 6 4 4 4-4" />
      </svg>
    </button>

    <Transition name="glide-pop">
      <div
        v-if="open"
        class="glide-select__menu"
        role="listbox"
        :aria-label="ariaLabel"
        :style="{ '--active-index': activeIndex }"
      >
        <span
          class="glide-select__highlight"
          :style="{ top: `${5 + activeIndex * 48}px` }"
          aria-hidden="true"
        ></span>
        <button
          v-for="(option, index) in options"
          :key="option.value"
          type="button"
          class="glide-select__option"
          :class="{ 'is-active': activeIndex === index, 'is-selected': selectedValue === option.value }"
          role="option"
          :aria-selected="selectedValue === option.value"
          @pointerenter="activeIndex = index"
          @focus="activeIndex = index"
          @click="choose(option)"
        >
          <span>
            <strong>{{ option.label }}</strong>
            <small v-if="showTags && option.tag">{{ option.tag }}</small>
          </span>
          <svg v-if="selectedValue === option.value" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.glide-select {
  position: relative;
  display: inline-flex;
  z-index: 8;
}

.glide-select__trigger {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: 9px;
  padding: 0 12px;
  border: 1px solid rgba(244, 241, 232, 0.15);
  border-radius: var(--glide-radius);
  background: rgba(244, 241, 232, 0.06);
  color: rgba(244, 241, 232, 0.78);
  cursor: pointer;
  font: 500 12px/1 var(--font-body);
  letter-spacing: 0.02em;
  transition:
    border-color 160ms ease,
    background 160ms ease,
    color 160ms ease;
}

.glide-select__trigger:hover,
.glide-select__trigger[aria-expanded="true"] {
  border-color: color-mix(in srgb, var(--glide-accent) 55%, transparent);
  background: rgba(244, 241, 232, 0.1);
  color: #f4f1e8;
}

.glide-select__trigger:focus-visible {
  outline: 2px solid var(--glide-accent);
  outline-offset: 2px;
}

.glide-select__trigger svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.6;
  transition: transform 180ms ease;
}

.glide-select__trigger[aria-expanded="true"] svg {
  transform: rotate(180deg);
}

.glide-select__menu {
  position: absolute;
  left: 0;
  display: grid;
  width: var(--glide-menu-width);
  padding: 5px;
  overflow: hidden;
  border: 1px solid rgba(37, 35, 42, 0.12);
  border-radius: calc(var(--glide-radius) + 3px);
  background: var(--glide-surface);
  box-shadow:
    0 18px 42px rgba(0, 0, 0, 0.26),
    0 2px 8px rgba(0, 0, 0, 0.16);
  color: var(--glide-text);
  transform-origin: 20% 100%;
}

.glide-select--bottom .glide-select__menu {
  top: calc(100% + 8px);
  transform-origin: 20% 0;
}

.glide-select--top .glide-select__menu {
  bottom: calc(100% + 8px);
}

.glide-select--right .glide-select__menu {
  right: 0;
  left: auto;
  transform-origin: 80% 100%;
}

.glide-select__highlight {
  position: absolute;
  right: 5px;
  left: 5px;
  height: 42px;
  border-radius: calc(var(--glide-radius) - 2px);
  background: var(--glide-highlight);
  opacity: 0.11;
  transform: translateY(0);
  transition:
    top var(--glide-move) cubic-bezier(0.2, 0.8, 0.2, 1),
    height var(--glide-move) ease;
}

.glide-select__option {
  position: relative;
  z-index: 1;
  display: flex;
  min-height: 48px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 10px;
  border: 0;
  border-radius: calc(var(--glide-radius) - 2px);
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
}

.glide-select__option:focus-visible {
  outline: 2px solid var(--glide-accent);
  outline-offset: -2px;
}

.glide-select__option > span {
  display: grid;
  gap: 2px;
}

.glide-select__option strong {
  font: 600 13px/1.25 var(--font-body);
}

.glide-select__option small {
  color: color-mix(in srgb, var(--glide-text) 56%, transparent);
  font: 500 10px/1.2 var(--font-body);
}

.glide-select__option > svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: var(--glide-accent);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

.glide-pop-enter-active,
.glide-pop-leave-active {
  transition:
    opacity var(--glide-pop) ease,
    transform var(--glide-pop) cubic-bezier(0.2, 0.8, 0.2, 1);
}

.glide-pop-enter-from,
.glide-pop-leave-to {
  opacity: 0;
  transform: translateY(6px) scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
  .glide-select__menu,
  .glide-select__highlight,
  .glide-select__trigger,
  .glide-pop-enter-active,
  .glide-pop-leave-active {
    transition-duration: 1ms !important;
  }
}
</style>

