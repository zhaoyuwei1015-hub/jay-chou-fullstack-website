<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

import VariableProximity from './VariableProximity.vue'

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  speed: {
    type: Number,
    default: 0.22,
  },
  radius: {
    type: Number,
    default: 255,
  },
  cardWidth: {
    type: Number,
    default: 264,
  },
  cardHeight: {
    type: Number,
    default: 154,
  },
  verticalSpacing: {
    type: Number,
    default: 54,
  },
  perspective: {
    type: Number,
    default: 1100,
  },
  cardsPerTurn: {
    type: Number,
    default: 9,
  },
  rotation: {
    type: Number,
    default: 18,
  },
  cardTilt: {
    type: Number,
    default: -1.5,
  },
  cardRadius: {
    type: Number,
    default: 7,
  },
  centerScale: {
    type: Number,
    default: 1.22,
  },
  edgeFade: {
    type: Number,
    default: 0.24,
  },
  edgeBlur: {
    type: Number,
    default: 4.5,
  },
  paused: {
    type: Boolean,
    default: false,
  },
})

const rootRef = ref(null)
const cardRefs = []
let animationFrame = 0
let previousTimestamp = null
let lastPaintTimestamp = -Infinity
let bounds = { width: 1, height: 1 }
let progress = 0
let visible = true
let reducedMotion = false
let resizeObserver = null
let intersectionObserver = null
let motionQuery = null

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function modulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor
}

function smoothstep(min, max, value) {
  const ratio = clamp((value - min) / (max - min || 1), 0, 1)
  return ratio * ratio * (3 - 2 * ratio)
}

function setCardRef(element, index) {
  if (element) {
    cardRefs[index] = element
  }
}

function resizeStage() {
  if (!rootRef.value) {
    return
  }

  const rect = rootRef.value.getBoundingClientRect()
  bounds = {
    width: Math.max(rect.width, 1),
    height: Math.max(rect.height, 1),
  }
}

function handleMotionChange(event) {
  reducedMotion = event.matches
}

function render(timestamp) {
  animationFrame = requestAnimationFrame(render)

  if (!rootRef.value || !visible || props.paused || document.hidden || props.items.length === 0) {
    previousTimestamp = null
    lastPaintTimestamp = -Infinity
    return
  }

  if (timestamp - lastPaintTimestamp < 23) {
    return
  }

  const delta = previousTimestamp === null
    ? 0
    : Math.min(0.05, Math.max(0, (timestamp - previousTimestamp) / 1000))
  previousTimestamp = timestamp
  lastPaintTimestamp = timestamp

  if (!reducedMotion) {
    progress += props.speed * delta
  }

  const count = props.items.length
  const half = count / 2
  const fit = Math.min(
    1,
    bounds.width / (props.cardWidth * 2.75),
    bounds.height / (props.cardHeight * 2.35),
  )
  const responsiveRadius = Math.min(
    props.radius,
    Math.max(86, bounds.width * 0.36),
  ) * fit
  const turnSize = Math.max(props.cardsPerTurn, 1)
  const fadeStart = clamp(1 - props.edgeFade, 0, 0.98)

  cardRefs.forEach((card, index) => {
    if (!card) {
      return
    }

    let offset = index - progress
    offset = modulo(offset + half, count) - half

    const edge = Math.min(Math.abs(offset) / Math.max(half, 1), 1)
    const opacity = 1 - smoothstep(fadeStart, 1, edge)
    const focus = 1 - Math.min(Math.abs(offset) / Math.max(turnSize * 0.65, 1), 1)
    const scale = (1 + (props.centerScale - 1) * focus) * fit
    const angle = offset * (360 / turnSize) + props.rotation
    const angleRadians = (angle * Math.PI) / 180
    const x = Math.sin(angleRadians) * responsiveRadius
    const z = Math.cos(angleRadians) * responsiveRadius
    const depthScale = clamp(
      props.perspective / Math.max(props.perspective - z, 1),
      0.72,
      1.45,
    )
    const visualScale = scale * depthScale
    const depth = (z / Math.max(responsiveRadius, 1) + 1) / 2

    card.style.transform = [
      'translate(-50%, -50%)',
      `translate3d(${x}px, ${offset * props.verticalSpacing * fit}px, 0)`,
      `rotateZ(${props.cardTilt}deg)`,
      `scale(${visualScale})`,
    ].join(' ')
    card.style.opacity = opacity.toFixed(3)
    card.style.zIndex = String(Math.round(depth * 100000) + index)
    card.classList.toggle('is-focused', focus > 0.82)
  })
}

onMounted(() => {
  resizeStage()

  resizeObserver = new ResizeObserver(resizeStage)
  if (rootRef.value) {
    resizeObserver.observe(rootRef.value)
  }

  intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
  }, { threshold: 0.02 })

  if (rootRef.value) {
    intersectionObserver.observe(rootRef.value)
  }

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion = motionQuery.matches
  motionQuery.addEventListener('change', handleMotionChange)
  animationFrame = requestAnimationFrame(render)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrame)
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  motionQuery?.removeEventListener('change', handleMotionChange)
})
</script>

<template>
  <div
    ref="rootRef"
    class="infinite-spiral"
    :style="{
      perspective: `${perspective}px`,
      '--spiral-card-width': `${cardWidth}px`,
      '--spiral-card-height': `${cardHeight}px`,
      '--spiral-card-radius': `${cardRadius}px`,
    }"
    role="list"
    aria-label="周杰伦歌词螺旋展示"
  >
    <div class="infinite-spiral__stage">
      <article
        v-for="(item, index) in items"
        :key="item.id || `${item.title}-${index}`"
        :ref="(element) => setCardRef(element, index)"
        class="infinite-spiral__card"
        role="listitem"
      >
        <img :src="item.image" alt="" aria-hidden="true" draggable="false" />
        <span class="infinite-spiral__veil"></span>
        <div class="infinite-spiral__copy">
          <blockquote>
            <VariableProximity
              :label="`“${item.excerpt}”`"
              :radius="86"
              :scale="1.035"
              :lift="0.02"
            />
          </blockquote>
          <p class="infinite-spiral__meta">
            <VariableProximity
              :label="`${item.title} · ${item.album}`"
              :radius="62"
              :scale="1.025"
            />
          </p>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.infinite-spiral {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 420px;
  overflow: hidden;
  isolation: isolate;
  font-family: var(--font-smiley);
}

.infinite-spiral__stage {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}

.infinite-spiral__card {
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--spiral-card-width);
  height: var(--spiral-card-height);
  overflow: hidden;
  border: 1px solid rgba(180, 151, 207, 0.58);
  border-radius: var(--spiral-card-radius);
  background: #140922;
  box-shadow:
    0 18px 50px rgba(0, 0, 0, 0.45),
    inset 0 0 0 1px rgba(244, 241, 250, 0.1);
  backface-visibility: hidden;
  transform-origin: 50% 50%;
  will-change: transform, opacity;
  transition: transform 34ms linear;
  contain: layout paint style;
}

.infinite-spiral__card img {
  position: absolute;
  inset: -32px;
  width: calc(100% + 64px);
  height: calc(100% + 64px);
  object-fit: cover;
  opacity: 0.6;
  transform: scale(1.04);
}

.infinite-spiral__veil {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(105deg, rgba(11, 6, 19, 0.8), rgba(83, 11, 133, 0.3)),
    linear-gradient(0deg, rgba(168, 85, 247, 0.22), transparent 72%);
}

.infinite-spiral__copy {
  position: relative;
  z-index: 1;
  display: flex;
  height: 100%;
  flex-direction: column;
  justify-content: space-between;
  padding: 15px 16px 12px;
  color: #f4f1fa;
}

.infinite-spiral__copy blockquote {
  display: block;
  max-height: 4.25em;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-family: var(--font-smiley);
  font-size: 17px;
  line-height: 1.42;
  letter-spacing: 0.02em;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}

.infinite-spiral__copy blockquote :deep(.variable-proximity) {
  display: block;
}

.infinite-spiral__copy p {
  margin: 0;
  overflow: hidden;
  color: #b497cf;
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.infinite-spiral__card.is-focused {
  border-color: rgba(168, 85, 247, 0.9);
  box-shadow:
    0 27px 68px rgba(0, 0, 0, 0.52),
    0 0 42px rgba(168, 85, 247, 0.18);
}

@media (max-width: 720px) {
  .infinite-spiral {
    min-height: 360px;
  }

  .infinite-spiral__copy {
    padding: 12px 13px 10px;
  }

  .infinite-spiral__copy blockquote {
    font-size: 14px;
  }

  .infinite-spiral__copy p {
    font-size: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .infinite-spiral__card {
    transition: none;
  }
}
</style>
