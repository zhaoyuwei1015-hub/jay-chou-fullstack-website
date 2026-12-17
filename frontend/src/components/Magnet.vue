<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import {
  getMagnetPointer,
  measureMagnetReach,
  refreshMagnetField,
  registerMagnet,
  smoothstep,
  unregisterMagnet,
} from '../utils/magnetField'

const props = defineProps({
  padding: {
    type: Number,
    default: 100,
  },
  magnetStrength: {
    type: Number,
    default: 2,
  },
  maxOffset: {
    type: Number,
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  exclusive: {
    type: Boolean,
    default: true,
  },
  axis: {
    type: String,
    default: 'both',
    validator: (value) => ['both', 'x', 'y'].includes(value),
  },
  tilt: {
    type: Number,
    default: 0,
  },
  scale: {
    type: Number,
    default: 1,
  },
  spring: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['active-change'])

const wrapper = ref(null)
const inner = ref(null)
const isActive = ref(false)
const reducedMotion = ref(false)

const settings = computed(() => ({
  padding: Math.max(0, props.padding),
  disabled: props.disabled,
  strength: Math.max(0.1, props.magnetStrength),
  maxOffset: props.maxOffset,
  exclusive: props.exclusive,
  axis: props.axis,
  tilt: props.tilt,
  scale: Math.max(0.01, props.scale),
  stiffness: Math.max(1, props.spring?.stiffness ?? 170),
  damping: Math.max(0, props.spring?.damping ?? 16),
  mass: Math.max(0.01, props.spring?.mass ?? 1),
}))

let motionQuery = null
let entry = null
let animationFrame = 0
let lastFrameAt = 0

const current = {
  x: 0,
  y: 0,
  tiltX: 0,
  tiltY: 0,
  scale: 1,
}

const velocity = {
  x: 0,
  y: 0,
  tiltX: 0,
  tiltY: 0,
  scale: 0,
}

function getTarget(pointer) {
  const target = { x: 0, y: 0, tiltX: 0, tiltY: 0, scale: 1 }
  const activeSettings = settings.value

  if (
    activeSettings.disabled
    || reducedMotion.value
    || !pointer
    || (activeSettings.exclusive && !entry?.isOwner)
    || !wrapper.value
  ) {
    return { target, engaged: false }
  }

  const rect = wrapper.value.getBoundingClientRect()
  const reach = measureMagnetReach(rect, pointer)

  if (reach.outside > activeSettings.padding) {
    return { target, engaged: false }
  }

  const pull = activeSettings.padding > 0
    ? 1 - smoothstep(activeSettings.padding * 0.5, activeSettings.padding, reach.outside)
    : 1

  let x = activeSettings.axis === 'y' ? 0 : (reach.dx / activeSettings.strength) * pull
  let y = activeSettings.axis === 'x' ? 0 : (reach.dy / activeSettings.strength) * pull

  if (activeSettings.maxOffset !== undefined && activeSettings.maxOffset !== null) {
    const offsetLength = Math.hypot(x, y)
    if (offsetLength > activeSettings.maxOffset) {
      x *= activeSettings.maxOffset / offsetLength
      y *= activeSettings.maxOffset / offsetLength
    }
  }

  const normalizedX = Math.max(-1, Math.min(1, reach.dx / Math.max(rect.width / 2, 1)))
  const normalizedY = Math.max(-1, Math.min(1, reach.dy / Math.max(rect.height / 2, 1)))

  target.x = x
  target.y = y
  target.tiltX = -normalizedY * activeSettings.tilt * pull
  target.tiltY = normalizedX * activeSettings.tilt * pull
  target.scale = 1 + (activeSettings.scale - 1) * pull

  return { target, engaged: true }
}

function measureMagneticReach(pointer) {
  const activeSettings = settings.value
  if (
    activeSettings.disabled
    || reducedMotion.value
    || !pointer
    || !wrapper.value
  ) {
    return null
  }

  const reach = measureMagnetReach(wrapper.value.getBoundingClientRect(), pointer)
  return reach.outside <= activeSettings.padding ? reach : null
}

function solveSpring(target, deltaSeconds) {
  const activeSettings = settings.value
  let resting = true

  for (const key of Object.keys(current)) {
    const force =
      activeSettings.stiffness * (target[key] - current[key])
      - activeSettings.damping * velocity[key]

    velocity[key] += (force / activeSettings.mass) * deltaSeconds
    current[key] += velocity[key] * deltaSeconds

    const epsilon = key === 'scale' ? 0.001 : 0.05
    if (
      Math.abs(target[key] - current[key]) > epsilon
      || Math.abs(velocity[key]) > epsilon
    ) {
      resting = false
    }
  }

  return resting
}

function applyTransform() {
  if (!inner.value) {
    return
  }

  const turned = Math.abs(current.tiltX) > 0.01 || Math.abs(current.tiltY) > 0.01
  const scaled = Math.abs(current.scale - 1) > 0.0005

  inner.value.style.transform = [
    `translate3d(${current.x.toFixed(2)}px, ${current.y.toFixed(2)}px, 0)`,
    turned
      ? `perspective(800px) rotateX(${current.tiltX.toFixed(2)}deg) rotateY(${current.tiltY.toFixed(2)}deg)`
      : '',
    scaled ? `scale(${current.scale.toFixed(4)})` : '',
  ].filter(Boolean).join(' ')
}

function frame(timestamp) {
  animationFrame = 0
  const deltaSeconds = lastFrameAt
    ? Math.min((timestamp - lastFrameAt) / 1000, 1 / 30)
    : 1 / 60
  lastFrameAt = timestamp

  const { target, engaged } = getTarget(getMagnetPointer())

  if (engaged !== isActive.value) {
    isActive.value = engaged
    entry.active = engaged
    emit('active-change', engaged)
  }

  const steps = Math.ceil(deltaSeconds / (1 / 120))
  let resting = true

  for (let index = 0; index < steps; index += 1) {
    resting = solveSpring(target, deltaSeconds / steps) && resting
  }

  if (resting) {
    for (const key of Object.keys(current)) {
      current[key] = target[key]
      velocity[key] = 0
    }
  }

  applyTransform()

  if (!resting) {
    animationFrame = window.requestAnimationFrame(frame)
  } else {
    lastFrameAt = 0
  }
}

function wake() {
  if (!entry) {
    return
  }

  if (!animationFrame) {
    animationFrame = window.requestAnimationFrame(frame)
  }
}

function handleMotionChange(event) {
  reducedMotion.value = event.matches
  refreshMagnetField()
  wake()
}

watch(settings, () => {
  refreshMagnetField()
  wake()
})

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery.matches
  motionQuery.addEventListener?.('change', handleMotionChange)

  entry = {
    wrapper: wrapper.value,
    active: false,
    isOwner: false,
    getSettings: () => settings.value,
    isReducedMotion: () => reducedMotion.value,
    isActive: () => isActive.value,
    measure: (pointer) => measureMagneticReach(pointer),
    wake,
  }

  registerMagnet(entry)
  wake()
})

onBeforeUnmount(() => {
  window.cancelAnimationFrame(animationFrame)
  animationFrame = 0
  motionQuery?.removeEventListener?.('change', handleMotionChange)

  if (entry) {
    unregisterMagnet(entry)
  }
})
</script>

<template>
  <div
    ref="wrapper"
    class="magnet"
    :data-magnet-active="isActive ? '' : undefined"
  >
    <div ref="inner" class="magnet__inner">
      <slot></slot>
    </div>
  </div>
</template>

<style scoped>
:where(.magnet) {
  position: relative;
  display: inline-block;
}

:where(.magnet__inner) {
  will-change: transform;
}
</style>
