<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'

const props = defineProps({
  busy: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  padColor: {
    type: String,
    default: '#ffffff',
  },
  iconColor: {
    type: String,
    default: '#18181b',
  },
  accentColor: {
    type: String,
    default: '#dfe6d3',
  },
  wellColor: {
    type: String,
    default: '#27272a',
  },
  bandColor: {
    type: String,
    default: '#52525b',
  },
  size: {
    type: Number,
    default: 56,
  },
  strokeWidth: {
    type: Number,
    default: 3,
  },
  armAt: {
    type: Number,
    default: 48,
  },
  maxPull: {
    type: Number,
    default: 160,
  },
  launchSpeed: {
    type: Number,
    default: 2600,
  },
  recoil: {
    type: Number,
    default: 0.2,
  },
  flight: {
    type: Number,
    default: 120,
  },
  particles: {
    type: Number,
    default: 14,
  },
  spread: {
    type: Number,
    default: 60,
  },
  axis: {
    type: String,
    default: 'any',
  },
  tapSends: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['send', 'stop'])

const buttonRef = ref(null)
const dragging = ref(false)
const dragX = ref(0)
const dragY = ref(0)
const burstKey = ref(0)
const bursting = ref(false)
const pressed = ref(false)

let pointerId = null
let startX = 0
let startY = 0
let suppressClick = false
let burstTimer = null

const pullDistance = computed(() => Math.hypot(dragX.value, dragY.value))
const pullRatio = computed(() => Math.min(1, pullDistance.value / Math.max(props.maxPull, 1)))
const canSend = computed(() => !props.disabled && !props.busy)

const rootStyle = computed(() => ({
  '--sling-size': `${props.size}px`,
  '--sling-pad': props.padColor,
  '--sling-icon': props.iconColor,
  '--sling-accent': props.accentColor,
  '--sling-well': props.wellColor,
  '--sling-band': props.bandColor,
  '--sling-x': `${dragX.value}px`,
  '--sling-y': `${dragY.value}px`,
  '--sling-pull': pullRatio.value,
  '--sling-glow-scale': `${1 + pullRatio.value * 0.55}`,
}))

const particleStyle = Array.from({ length: 14 }, (_, index) => ({
  '--particle-angle': `${(360 / 14) * index}deg`,
  '--particle-distance': `${28 + (index % 4) * 11}px`,
  '--particle-delay': `${(index % 3) * 18}ms`,
}))

function triggerBurst() {
  burstKey.value += 1
  bursting.value = true
  window.clearTimeout(burstTimer)
  burstTimer = window.setTimeout(() => {
    bursting.value = false
  }, 520)
}

function resetPull() {
  dragging.value = false
  dragX.value = 0
  dragY.value = 0
  pointerId = null
}

function onPointerDown(event) {
  if (props.disabled || props.busy || event.button > 0) {
    return
  }

  pressed.value = true
  dragging.value = true
  pointerId = event.pointerId
  startX = event.clientX
  startY = event.clientY
  buttonRef.value?.setPointerCapture?.(event.pointerId)
}

function constrainPull(dx, dy) {
  let nextX = dx * 0.32
  let nextY = dy * 0.32

  if (props.axis === 'x') {
    nextY = 0
  } else if (props.axis === 'y') {
    nextX = 0
  }

  const distance = Math.hypot(nextX, nextY)
  const visualLimit = Math.min(58, Math.max(34, props.maxPull * 0.34))

  if (distance > visualLimit) {
    const ratio = visualLimit / distance
    nextX *= ratio
    nextY *= ratio
  }

  dragX.value = nextX
  dragY.value = nextY
}

function onPointerMove(event) {
  if (!dragging.value || event.pointerId !== pointerId) {
    return
  }

  constrainPull(event.clientX - startX, event.clientY - startY)
}

function onPointerUp(event) {
  if (!dragging.value || event.pointerId !== pointerId) {
    return
  }

  const shouldSendByDrag = pullDistance.value > 22 && canSend.value
  pressed.value = false
  resetPull()

  if (shouldSendByDrag) {
    suppressClick = true
    send()
    window.setTimeout(() => {
      suppressClick = false
    }, 80)
  }
}

function onPointerCancel() {
  pressed.value = false
  resetPull()
}

function send() {
  if (!canSend.value) {
    return
  }

  triggerBurst()
  emit('send')
}

function onClick() {
  if (suppressClick) {
    suppressClick = false
    return
  }

  if (props.busy) {
    emit('stop')
    return
  }

  if (props.tapSends) {
    send()
  }
}

onBeforeUnmount(() => {
  window.clearTimeout(burstTimer)
})
</script>

<template>
  <div
    class="sling"
    :class="{
      'is-busy': busy,
      'is-dragging': dragging,
      'is-pressed': pressed,
      'is-disabled': disabled,
      'is-bursting': bursting,
    }"
    :style="rootStyle"
  >
    <span class="sling__glow" aria-hidden="true"></span>

    <button
      ref="buttonRef"
      type="button"
      class="sling__button"
      :disabled="disabled"
      :aria-label="busy ? '停止回答' : '发送问题'"
      :title="busy ? '停止回答' : '发送'"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @click="onClick"
    >
      <span class="sling__band" aria-hidden="true"></span>
      <span class="sling__well" aria-hidden="true">
        <svg
          v-if="!busy"
          viewBox="0 0 24 24"
          class="sling__icon"
          :stroke-width="strokeWidth"
          aria-hidden="true"
        >
          <path d="M5 12 19 5l-5.2 14-2.5-5.6L5 12Z" />
          <path d="m11.3 13.4 3.6-4.2" />
        </svg>
        <svg
          v-else
          viewBox="0 0 24 24"
          class="sling__icon sling__icon--stop"
          aria-hidden="true"
        >
          <rect x="7" y="7" width="10" height="10" rx="2" />
        </svg>
      </span>
    </button>

    <span :key="burstKey" class="sling__particles" aria-hidden="true">
      <i v-for="(style, index) in particleStyle" :key="index" :style="style"></i>
    </span>
  </div>
</template>

<style scoped>
.sling {
  position: relative;
  display: grid;
  flex: 0 0 auto;
  width: var(--sling-size);
  height: var(--sling-size);
  place-items: center;
  isolation: isolate;
  touch-action: none;
}

.sling__glow {
  position: absolute;
  z-index: -1;
  width: 84%;
  height: 84%;
  border-radius: 50%;
  background: color-mix(in srgb, var(--sling-pad) 42%, transparent);
  opacity: calc(0.22 + var(--sling-pull) * 0.58);
  filter: blur(9px);
  transform: scale(var(--sling-glow-scale));
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.sling__button {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  padding: 5px;
  border: 0;
  border-radius: 50%;
  background: var(--sling-pad);
  box-shadow:
    0 9px 22px rgba(0, 0, 0, 0.34),
    inset 0 1px 0 rgba(255, 255, 255, 0.24);
  color: var(--sling-icon);
  cursor: pointer;
  transform: translate3d(var(--sling-x), var(--sling-y), 0) scale(calc(1 - var(--sling-pull) * 0.08));
  transform-origin: 50% 50%;
  transition:
    transform 380ms cubic-bezier(0.16, 1.42, 0.3, 1),
    box-shadow 180ms ease,
    filter 180ms ease;
  -webkit-tap-highlight-color: transparent;
}

.sling.is-dragging .sling__button {
  cursor: grabbing;
  transition:
    box-shadow 160ms ease,
    filter 160ms ease;
}

.sling.is-pressed .sling__button {
  box-shadow:
    0 5px 12px rgba(0, 0, 0, 0.36),
    inset 0 2px 4px rgba(0, 0, 0, 0.25);
}

.sling__button:focus-visible {
  outline: 3px solid var(--sling-accent);
  outline-offset: 3px;
}

.sling__button:disabled {
  cursor: not-allowed;
  filter: saturate(0.55);
  opacity: 0.48;
}

.sling__band {
  position: absolute;
  inset: 3px;
  border: 1px solid color-mix(in srgb, var(--sling-band) 72%, transparent);
  border-radius: inherit;
  pointer-events: none;
}

.sling__well {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(circle at 35% 28%, color-mix(in srgb, var(--sling-band) 48%, transparent), transparent 35%),
    var(--sling-well);
  box-shadow: inset 0 2px 7px rgba(0, 0, 0, 0.5);
}

.sling__icon {
  width: 47%;
  height: 47%;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  transform: translate(-1px, 1px);
  transition: transform 180ms ease;
}

.sling__icon--stop {
  fill: currentColor;
  stroke: none;
}

.sling.is-busy .sling__icon--stop {
  animation: sling-stop-pulse 1.1s ease-in-out infinite;
}

.sling__particles {
  position: absolute;
  inset: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
}

.sling__particles i {
  position: absolute;
  width: 4px;
  height: 4px;
  margin: -2px;
  border-radius: 50%;
  background: var(--sling-accent);
  opacity: 0;
}

.sling.is-bursting .sling__particles i {
  animation: sling-particle 480ms cubic-bezier(0.13, 0.72, 0.25, 1) var(--particle-delay) both;
}

@keyframes sling-particle {
  0% {
    opacity: 0.9;
    transform: rotate(var(--particle-angle)) translateX(2px) scale(1);
  }

  100% {
    opacity: 0;
    transform: rotate(var(--particle-angle)) translateX(var(--particle-distance)) scale(0.2);
  }
}

@keyframes sling-stop-pulse {
  50% {
    transform: scale(0.78);
  }
}

@media (prefers-reduced-motion: reduce) {
  .sling__button,
  .sling__glow {
    transition-duration: 1ms;
  }

  .sling.is-bursting .sling__particles i {
    display: none;
  }
}
</style>

