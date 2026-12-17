<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { distanceToRect, registerProximityInstance } from '../../utils/proximityEngine'

const props = defineProps({
  label: {
    type: String,
    default: '',
  },
  fromFontVariationSettings: {
    type: String,
    default: "'wght' 400",
  },
  toFontVariationSettings: {
    type: String,
    default: "'wght' 700",
  },
  radius: {
    type: Number,
    default: 110,
  },
  falloff: {
    type: String,
    default: 'gaussian',
  },
  smoothing: {
    type: Number,
    default: 0.22,
  },
  fromColor: {
    type: String,
    default: '',
  },
  toColor: {
    type: String,
    default: '',
  },
  scale: {
    type: Number,
    default: 1.045,
  },
  lift: {
    type: Number,
    default: 0.025,
  },
  idleWave: {
    type: Boolean,
    default: false,
  },
  fontSize: {
    type: [Number, String],
    default: undefined,
  },
  fromWeight: {
    type: Number,
    default: 400,
  },
  toWeight: {
    type: Number,
    default: 720,
  },
})

const GAUSSIAN_EDGE = Math.exp(-2)
const WAVE_PERIOD = 3.2
const WAVE_PEAK = 0.65

const rootRef = ref(null)
const letterRefs = []
const characters = computed(() => Array.from(props.label))
const axes = computed(() => {
  const fromSettings = parseSettings(props.fromFontVariationSettings)
  const toSettings = parseSettings(props.toFontVariationSettings)

  return Array.from(fromSettings.entries()).map(([axis, fromValue]) => ({
    axis,
    fromValue,
    toValue: toSettings.get(axis) ?? fromValue,
  }))
})

const rootStyle = computed(() => ({
  ...(props.fontSize !== undefined
    ? { fontSize: typeof props.fontSize === 'number' ? `${props.fontSize}px` : props.fontSize }
    : {}),
}))

let unregister = null
let levels = []
let targets = []
let lastNear = -Infinity
let waveMix = 0
let anchors = []
let anchorSpan = 1
let lastAnchorMeasure = -Infinity
let cachedRootRect = null
let lastRootMeasure = -Infinity

function parseSettings(settings) {
  return new Map(
    settings
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, value] = part.split(/\s+/)
        return [name.replace(/['"]/g, ''), Number.parseFloat(value)]
      }),
  )
}

function strengthAt(distance) {
  if (distance >= props.radius) {
    return 0
  }

  const normalized = 1 - distance / props.radius

  if (props.falloff === 'exponential') {
    return normalized * normalized
  }

  if (props.falloff === 'gaussian') {
    return (
      Math.exp(-2 * (distance / props.radius) ** 2) - GAUSSIAN_EDGE
    ) / (1 - GAUSSIAN_EDGE)
  }

  return normalized
}

function settingsAt(level) {
  return axes.value
    .map(({ axis, fromValue, toValue }) => {
      return `'${axis}' ${fromValue + (toValue - fromValue) * level}`
    })
    .join(', ')
}

function measureAnchors(timestamp) {
  if (timestamp - lastAnchorMeasure < 260) {
    return
  }

  lastAnchorMeasure = timestamp
  let left = Infinity
  let top = Infinity
  let right = -Infinity

  anchors = letterRefs.map((letter) => {
    if (!letter) {
      return null
    }

    const rect = letter.getBoundingClientRect()
    left = Math.min(left, rect.left)
    top = Math.min(top, rect.top)
    right = Math.max(right, rect.right)

    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    }
  })

  anchors = anchors.map((anchor) => anchor
    ? { x: anchor.x - left, y: anchor.y - top }
    : null)
  anchorSpan = Math.max(220, (right - left) * 0.85)
}

function waveAt(index, time) {
  const anchor = anchors[index]
  if (!anchor) {
    return 0
  }

  const phase = ((anchor.x + anchor.y * 0.6) / anchorSpan - time / WAVE_PERIOD) * Math.PI * 2
  return WAVE_PEAK * ((1 + Math.cos(phase)) / 2) ** 2.2
}

function applyLetter(letter, level) {
  if (!letter) {
    return
  }

  letter.style.fontVariationSettings = level === 0
    ? props.fromFontVariationSettings
    : settingsAt(level)
  letter.style.fontWeight = String(
    props.fromWeight + (props.toWeight - props.fromWeight) * level,
  )

  if (props.fromColor || props.toColor) {
    const restColor = props.fromColor || 'currentColor'
    const nearColor = props.toColor || 'currentColor'
    letter.style.color = level === 0
      ? restColor
      : `color-mix(in oklab, ${restColor} ${((1 - level) * 100).toFixed(1)}%, ${nearColor})`
  } else {
    letter.style.color = ''
  }

  const growth = props.scale - 1
  letter.style.transform = level === 0
    ? ''
    : `translateY(${(-props.lift * level).toFixed(4)}em) scale(${(1 + growth * level).toFixed(4)})`
}

function tick({ pointer, timestamp, delta, reduced, scrolling }) {
  const root = rootRef.value
  if (!root || !props.label) {
    return false
  }

  const hasActiveLevels = levels.some((level) => level > 0.002)
  if (!pointer.active && !props.idleWave && !hasActiveLevels) {
    return false
  }

  if (scrolling) {
    const easing = props.smoothing > 0
      ? 1 - Math.exp(-delta / (props.smoothing * 400))
      : 1
    let settling = false

    targets.fill(0)
    levels.forEach((current, index) => {
      let next = current + (0 - current) * easing
      if (Math.abs(next) < 0.002) {
        next = 0
      } else {
        settling = true
      }
      levels[index] = next
      applyLetter(letterRefs[index], next)
    })
    waveMix += (0 - waveMix) * (1 - Math.exp(-delta / 600))
    return settling || waveMix > 0.002
  }

  if (!cachedRootRect || timestamp - lastRootMeasure > 80) {
    cachedRootRect = root.getBoundingClientRect()
    lastRootMeasure = timestamp
  }

  const rootRect = cachedRootRect
  const onScreen = (
    rootRect.bottom > 0
    && rootRect.top < window.innerHeight
    && rootRect.right > 0
    && rootRect.left < window.innerWidth
  )

  if (!onScreen) {
    return hasActiveLevels
  }

  const cursorNearRoot = pointer.active
    && distanceToRect(pointer.x, pointer.y, rootRect) < props.radius
  let nearAny = false

  targets.length = letterRefs.length
  targets.fill(0)

  if (!reduced && cursorNearRoot) {
    letterRefs.forEach((letter, index) => {
      if (!letter) {
        return
      }

      const rect = letter.getBoundingClientRect()
      const distance = Math.hypot(
        pointer.x - (rect.left + rect.width / 2),
        pointer.y - (rect.top + rect.height / 2),
      )
      targets[index] = strengthAt(distance)
      nearAny = nearAny || targets[index] > 0
    })
  }

  if (nearAny) {
    lastNear = timestamp
  }

  const waveAvailable = props.idleWave && !reduced
  const waveGoal = waveAvailable && !nearAny && timestamp - lastNear > 500 ? 1 : 0
  waveMix += (waveGoal - waveMix) * (1 - Math.exp(-delta / 600))

  if (waveAvailable) {
    measureAnchors(timestamp)
  }

  const easing = props.smoothing > 0
    ? 1 - Math.exp(-delta / (props.smoothing * 400))
    : 1
  let settling = false

  letterRefs.forEach((letter, index) => {
    let target = targets[index] || 0
    if (waveMix > 0.002) {
      target = Math.max(target, waveMix * waveAt(index, timestamp / 1000))
    }

    const current = levels[index] || 0
    let next = current + (target - current) * easing

    if (Math.abs(target - next) < 0.002) {
      next = target
    } else {
      settling = true
    }

    levels[index] = next
    applyLetter(letter, next)
  })

  return (
    settling
    || waveMix > 0.002
    || (waveAvailable && !nearAny)
    || levels.some((level) => level > 0.002)
  )
}

onMounted(() => {
  levels = Array.from({ length: characters.value.length }, () => 0)
  targets = Array.from({ length: characters.value.length }, () => 0)
  unregister = registerProximityInstance({ tick })
})

onBeforeUnmount(() => {
  unregister?.()
})
</script>

<template>
  <span ref="rootRef" class="variable-proximity" :style="rootStyle">
    <span
      v-for="(character, index) in characters"
      :key="index"
      :ref="(element) => { if (element) letterRefs[index] = element }"
      class="variable-proximity__letter"
      aria-hidden="true"
      :style="{
        fontVariationSettings: fromFontVariationSettings,
        fontWeight: fromWeight,
        color: fromColor || undefined,
      }"
    >{{ character === ' ' ? '\u00a0' : character }}</span>
    <span class="variable-proximity__sr">{{ label }}</span>
  </span>
</template>

<style scoped>
.variable-proximity {
  display: inline;
  font-family: var(--font-smiley);
  font-synthesis: weight;
  white-space: normal;
}

.variable-proximity__letter {
  display: inline-block;
  font-family: inherit;
  line-height: inherit;
  transform-origin: 50% 82%;
}

.variable-proximity__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (prefers-reduced-motion: reduce) {
  .variable-proximity__letter {
    transform: none !important;
  }
}
</style>
