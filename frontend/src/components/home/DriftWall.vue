<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  columns: {
    type: Number,
    default: 7,
  },
  tileWidth: {
    type: Number,
    default: 196,
  },
  tileHeight: {
    type: Number,
    default: 196,
  },
  gap: {
    type: Number,
    default: 16,
  },
  radius: {
    type: Number,
    default: 8,
  },
  tilt: {
    type: Number,
    default: 10,
  },
  turn: {
    type: Number,
    default: -12,
  },
  roll: {
    type: Number,
    default: -2,
  },
  perspective: {
    type: Number,
    default: 1400,
  },
  depth: {
    type: Number,
    default: 110,
  },
  speed: {
    type: Number,
    default: 18,
  },
  direction: {
    type: String,
    default: 'up',
  },
  variance: {
    type: Number,
    default: 0.42,
  },
  parallax: {
    type: Number,
    default: 0.45,
  },
  lift: {
    type: Number,
    default: 42,
  },
  fade: {
    type: Number,
    default: 0.68,
  },
  dim: {
    type: Number,
    default: 0.38,
  },
  overlayColor: {
    type: String,
    default: '#530b85',
  },
  paused: {
    type: Boolean,
    default: false,
  },
})

const containerRef = ref(null)
const planeRef = ref(null)
const containerHeight = ref(720)
const activeTileKey = ref('')
const activeColumn = ref(-1)
const reducedMotion = ref(false)

const trackRefs = []
let resizeObserver = null
let intersectionObserver = null
let animationFrame = 0
let lastTimestamp = null
let lastPaintTimestamp = -Infinity
let visible = true
let layoutSignature = ''
let offsets = []
let velocities = []
let pointerTarget = { x: 0, y: 0 }
let pointerCurrent = { x: 0, y: 0 }
let motionQuery = null
let pointerEffectsEnabled = false

function handleMotionChange(event) {
  reducedMotion.value = event.matches
}

const columnItems = computed(() => {
  const columns = Array.from({ length: Math.max(1, props.columns) }, () => [])

  props.items.forEach((item, index) => {
    columns[index % columns.length].push(item)
  })

  return columns.map((column) => column.length ? column : props.items.slice(0, 1))
})

const rootStyle = computed(() => ({
  '--dw-tile-w': `${props.tileWidth}px`,
  '--dw-tile-h': `${props.tileHeight}px`,
  '--dw-gap': `${props.gap}px`,
  '--dw-radius': `${props.radius}px`,
  '--dw-perspective': `${props.perspective}px`,
  '--dw-lift': `${props.lift}px`,
  '--dw-dim': props.dim,
  '--dw-overlay': props.overlayColor,
  '--dw-edge': `${Math.max(8, (1 - props.fade) * 100)}%`,
}))

function columnFactor(index) {
  const pseudo = ((index * 0.6180339887 + 0.35) % 1) * 2 - 1
  return 1 + props.variance * pseudo
}

function copyCount(columnIndex) {
  const column = columnItems.value[columnIndex] || []
  const unit = props.tileHeight + props.gap
  const copyHeight = Math.max(unit, column.length * unit)
  return Math.max(2, Math.ceil(containerHeight.value / copyHeight))
}

function setTrackRef(element, columnIndex) {
  if (element) {
    trackRefs[columnIndex] = element
  }
}

function activateTile(key, columnIndex, event) {
  if (!pointerEffectsEnabled || event?.pointerType === 'touch') {
    return
  }
  activeTileKey.value = key
  activeColumn.value = columnIndex
}

function releaseTile() {
  activeTileKey.value = ''
  activeColumn.value = -1
}

function handlePointerMove(event) {
  if (
    !pointerEffectsEnabled
    || event.pointerType === 'touch'
    || !containerRef.value
    || reducedMotion.value
    || props.parallax <= 0
  ) {
    return
  }

  const rect = containerRef.value.getBoundingClientRect()
  pointerTarget = {
    x: (event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5,
    y: (event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5,
  }
}

function handlePointerLeave() {
  pointerTarget = { x: 0, y: 0 }
  releaseTile()
}

function ensureLayout() {
  const signature = [
    props.columns,
    props.items.length,
    props.tileHeight,
    props.gap,
    Math.round(containerHeight.value),
  ].join('-')

  if (signature === layoutSignature) {
    return
  }

  layoutSignature = signature
  offsets = columnItems.value.map((column, columnIndex) => {
    const copyHeight = Math.max(props.tileHeight + props.gap, column.length * (props.tileHeight + props.gap))
    return copyHeight * ((columnIndex * 0.37) % 1)
  })
  velocities = columnItems.value.map(() => 0)
}

function animate(timestamp) {
  animationFrame = requestAnimationFrame(animate)

  if (!visible || props.paused || document.hidden || !planeRef.value) {
    lastTimestamp = null
    lastPaintTimestamp = -Infinity
    return
  }

  if (timestamp - lastPaintTimestamp < 32) {
    return
  }

  ensureLayout()

  const delta = lastTimestamp === null ? 0 : Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000))
  lastTimestamp = timestamp
  lastPaintTimestamp = timestamp
  const damping = 1 - Math.exp(-delta / 0.12)
  pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * damping
  pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * damping

  const parallaxX = reducedMotion.value ? 0 : pointerCurrent.x * props.parallax * 8
  const parallaxY = reducedMotion.value ? 0 : pointerCurrent.y * props.parallax * 8

  planeRef.value.style.transform = [
    'translate(-50%, -50%) scale(1.2)',
    `rotateX(${props.tilt - parallaxY}deg)`,
    `rotateY(${props.turn + parallaxX}deg)`,
    `rotateZ(${props.roll}deg)`,
    `translateZ(${-props.depth}px)`,
  ].join(' ')

  const directionSign = props.direction === 'down' ? -1 : 1

  columnItems.value.forEach((column, columnIndex) => {
    const unit = props.tileHeight + props.gap
    const copyHeight = Math.max(unit, column.length * unit)
    const alternateSign = columnIndex % 2 === 0 ? 1 : -1
    const baseSpeed = props.speed * columnFactor(columnIndex) * directionSign * alternateSign
    const targetSpeed = reducedMotion.value || activeColumn.value === columnIndex ? 0 : baseSpeed
    const easing = 1 - Math.exp(-delta / (targetSpeed === 0 ? 0.16 : 0.3))

    velocities[columnIndex] += (targetSpeed - velocities[columnIndex]) * easing
    let nextOffset = (offsets[columnIndex] || 0) + velocities[columnIndex] * delta
    nextOffset = ((nextOffset % copyHeight) + copyHeight) % copyHeight
    offsets[columnIndex] = nextOffset

    const track = trackRefs[columnIndex]
    if (track) {
      track.style.transform = `translate3d(0, ${-nextOffset}px, 0)`
    }
  })
}

onMounted(() => {
  pointerEffectsEnabled = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery.matches
  motionQuery.addEventListener('change', handleMotionChange)

  if (containerRef.value) {
    resizeObserver = new ResizeObserver(([entry]) => {
      containerHeight.value = entry.contentRect.height || 720
    })
    resizeObserver.observe(containerRef.value)
  }

  intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
  }, { threshold: 0.02 })

  if (containerRef.value) {
    intersectionObserver.observe(containerRef.value)
  }

  animationFrame = requestAnimationFrame(animate)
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
    ref="containerRef"
    class="drift-wall"
    :class="{ 'drift-wall--reduced': reducedMotion }"
    :style="rootStyle"
    aria-hidden="true"
    @pointermove="handlePointerMove"
    @pointerleave="handlePointerLeave"
  >
    <div ref="planeRef" class="drift-wall__plane">
      <div
        v-for="(column, columnIndex) in columnItems"
        :key="`column-${columnIndex}`"
        class="drift-wall__column"
      >
        <div
          :ref="(element) => setTrackRef(element, columnIndex)"
          class="drift-wall__track"
        >
          <template
            v-for="copyIndex in copyCount(columnIndex)"
            :key="`copy-${columnIndex}-${copyIndex}`"
          >
            <div
              v-for="(item, itemIndex) in column"
              :key="`${columnIndex}-${copyIndex}-${itemIndex}`"
              class="drift-wall__tile"
              :class="{
                'is-active': activeTileKey === `${columnIndex}-${copyIndex}-${itemIndex}`,
              }"
              @pointerenter="activateTile(`${columnIndex}-${copyIndex}-${itemIndex}`, columnIndex, $event)"
              @pointerleave="releaseTile"
            >
              <span class="drift-wall__inner">
                <img
                  :src="item.image"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable="false"
                />
                <span class="drift-wall__tint"></span>
              </span>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.drift-wall {
  --dw-tile-w: 196px;
  --dw-tile-h: 196px;
  --dw-gap: 16px;
  --dw-radius: 8px;
  --dw-perspective: 1400px;
  --dw-lift: 42px;
  --dw-dim: 0.38;
  --dw-overlay: #530b85;
  --dw-edge: 32%;
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  perspective: var(--dw-perspective);
  perspective-origin: 50% 50%;
  -webkit-mask-image:
    radial-gradient(ellipse 88% 92% at 50% 48%, #000 var(--dw-edge), transparent 100%),
    linear-gradient(to top, #000 var(--dw-edge), transparent 100%);
  mask-image:
    radial-gradient(ellipse 88% 92% at 50% 48%, #000 var(--dw-edge), transparent 100%),
    linear-gradient(to top, #000 var(--dw-edge), transparent 100%);
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
  contain: layout paint;
}

.drift-wall__plane {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: row;
  transform-style: preserve-3d;
  transform-origin: 50% 50%;
  will-change: transform;
}

.drift-wall__column {
  position: relative;
  width: calc(var(--dw-tile-w) + var(--dw-gap));
  transform-style: preserve-3d;
}

.drift-wall__track {
  display: flex;
  flex-direction: column;
  will-change: transform;
  transform-style: preserve-3d;
}

.drift-wall__tile {
  position: relative;
  display: block;
  height: calc(var(--dw-tile-h) + var(--dw-gap));
  flex: 0 0 auto;
  transform-style: preserve-3d;
  contain: layout paint style;
}

.drift-wall__inner {
  position: absolute;
  inset: calc(var(--dw-gap) / 2);
  display: block;
  overflow: hidden;
  border: 1px solid rgba(180, 151, 207, 0.24);
  border-radius: var(--dw-radius);
  background: #14091f;
  box-shadow: 0 20px 46px rgba(0, 0, 0, 0.2);
  opacity: var(--dw-dim);
  transform: translateZ(0);
  transition:
    transform 550ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 550ms ease,
    box-shadow 550ms ease;
}

.drift-wall__tile img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
}

.drift-wall__tint {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(145deg, transparent 35%, rgba(168, 85, 247, 0.2)),
    var(--dw-overlay);
  opacity: 0.56;
  transition: opacity 550ms ease;
}

.drift-wall__tile.is-active .drift-wall__inner {
  opacity: 1;
  transform: translateZ(var(--dw-lift));
  box-shadow: 0 29px 68px -18px rgba(0, 0, 0, 0.82);
}

.drift-wall__tile.is-active .drift-wall__tint {
  opacity: 0.12;
}

@media (prefers-reduced-motion: reduce) {
  .drift-wall__plane,
  .drift-wall__track {
    will-change: auto;
  }
}
</style>
