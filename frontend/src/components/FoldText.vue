<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const HINGES = {
  top: { origin: '50% 0%', axis: 'rotateX', sign: -1 },
  bottom: { origin: '50% 100%', axis: 'rotateX', sign: 1 },
  left: { origin: '0% 50%', axis: 'rotateY', sign: 1 },
  right: { origin: '100% 50%', axis: 'rotateY', sign: -1 },
}

const SLATS = {
  rotateX: {
    origins: ['50% 25%', '50% 75%'],
    clips: ['inset(-40% -20% 50% -20%)', 'inset(50% -20% -40% -20%)'],
  },
  rotateY: {
    origins: ['25% 50%', '75% 50%'],
    clips: ['inset(-40% 50% -40% -20%)', 'inset(-40% -20% -40% 50%)'],
  },
}

const FOLD_STYLES = ['paper', 'blinds', 'flip']
const SLAT_DELAY = 0.24

const props = defineProps({
  text: {
    type: String,
    default: '',
  },
  splitBy: {
    type: String,
    default: 'char',
    validator: (value) => ['char', 'word', 'line'].includes(value),
  },
  hinge: {
    type: String,
    default: 'top',
    validator: (value) => ['top', 'bottom', 'left', 'right'].includes(value),
  },
  foldStyle: {
    type: String,
    default: 'paper',
    validator: (value) => ['paper', 'blinds', 'flip'].includes(value),
  },
  duration: {
    type: Number,
    default: 0.65,
  },
  stagger: {
    type: Number,
    default: 0.045,
  },
  staggerFrom: {
    type: String,
    default: 'start',
  },
  foldAngle: {
    type: Number,
    default: 92,
  },
  ease: {
    type: String,
    default: 'power3.out',
  },
  perspective: {
    type: Number,
    default: 700,
  },
  creaseShading: {
    type: Number,
    default: 0.55,
  },
  trigger: {
    type: String,
    default: 'mount',
    validator: (value) => ['mount', 'scroll', 'loop', 'hover'].includes(value),
  },
  loopDelay: {
    type: Number,
    default: 1.4,
  },
  delay: {
    type: Number,
    default: 0,
  },
})

const rootRef = ref(null)
const startsFolded = computed(() => props.trigger !== 'hover')
const safeFoldStyle = computed(() => (
  FOLD_STYLES.includes(props.foldStyle) ? props.foldStyle : 'paper'
))
const safeFoldAngle = computed(() => clamp(props.foldAngle, 0, 180))
const safeDuration = computed(() => Math.max(0.05, props.duration))
const safeStagger = computed(() => Math.max(0, props.stagger))

const segments = computed(() => tokenizeText(props.text, props.splitBy))
const rootStyle = computed(() => ({
  '--fold-perspective': `${Math.max(120, props.perspective)}px`,
}))

let timeline = null
let scrollTrigger = null
let mountFrame = null
let animatedPieces = []
let hoverTarget = null
let hoverHandler = null

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function tokenizeText(text, splitBy) {
  if (!text) {
    return []
  }

  if (splitBy === 'line') {
    return text.split('\n').map((line, index) => ({
      type: 'piece',
      content: line || '\u00A0',
      key: `line-${index}`,
      line: true,
    }))
  }

  return text.split(/(\s+)/).flatMap((part, partIndex) => {
    if (!part) {
      return []
    }

    if (/^\s+$/.test(part)) {
      return part.split('\n').flatMap((spaces, lineIndex) => {
        const tokens = lineIndex > 0
          ? [{ type: 'break', key: `break-${partIndex}-${lineIndex}` }]
          : []
        if (spaces) {
          tokens.push({
            type: 'text',
            content: spaces,
            key: `space-${partIndex}-${lineIndex}`,
          })
        }
        return tokens
      })
    }

    if (splitBy === 'word') {
      return [{
        type: 'piece',
        content: part,
        key: `word-${partIndex}`,
      }]
    }

    return Array.from(part).map((char, charIndex) => ({
      type: 'piece',
      content: char,
      key: `char-${partIndex}-${charIndex}`,
    }))
  })
}

function cleanupAnimation() {
  window.cancelAnimationFrame(mountFrame)
  mountFrame = null
  timeline?.kill()
  timeline = null
  scrollTrigger?.kill()
  scrollTrigger = null
  gsap.killTweensOf(animatedPieces)
  animatedPieces = []

  if (hoverTarget && hoverHandler) {
    hoverTarget.removeEventListener('mouseenter', hoverHandler)
    hoverTarget = null
    hoverHandler = null
  }
}

async function setupAnimation() {
  cleanupAnimation()
  await nextTick()

  const root = rootRef.value
  if (!root) {
    return
  }

  const elements = Array.from(root.querySelectorAll('.fold-text-piece'))
  if (!elements.length) {
    return
  }

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const hinge = HINGES[props.hinge] || HINGES.top
  const slats = SLATS[hinge.axis]
  const unfoldEase = gsap.parseEase(reduceMotion ? 'power1.out' : props.ease) || gsap.parseEase('power3.out')
  const foldEase = gsap.parseEase(reduceMotion ? 'power1.in' : 'power2.in')
  const angle = reduceMotion ? 0 : safeFoldStyle.value === 'flip' ? 180 : safeFoldAngle.value
  const crease = reduceMotion ? 0 : clamp(props.creaseShading, 0, 1)
  const unfoldDuration = reduceMotion ? Math.min(safeDuration.value, 0.22) : safeDuration.value
  const staggerVars = {
    each: reduceMotion ? Math.min(safeStagger.value, 0.02) : safeStagger.value,
    from: props.staggerFrom,
  }

  animatedPieces = elements.map((element) => {
    const parts = safeFoldStyle.value === 'blinds'
      ? Array.from(element.children)
      : [element]

    if (safeFoldStyle.value === 'blinds') {
      element.style.opacity = '1'
      parts.forEach((part, index) => {
        part.style.transformOrigin = slats.origins[index]
        if (index > 0) {
          part.style.clipPath = slats.clips[index]
        }
      })
    } else {
      element.style.transformOrigin = safeFoldStyle.value === 'flip' ? '50% 50%' : hinge.origin
      element.style.backfaceVisibility = safeFoldStyle.value === 'flip' ? 'visible' : ''
    }

    return {
      element,
      parts,
      t: startsFolded.value ? 0 : 1,
      f: 0,
    }
  })

  const render = () => {
    animatedPieces.forEach((piece) => {
      if (safeFoldStyle.value === 'blinds') {
        let resting = true
        piece.parts.forEach((part, index) => {
          const offset = index * SLAT_DELAY
          const open = unfoldEase(clamp((piece.t - offset) / (1 - SLAT_DELAY), 0, 1))
          const close = foldEase(clamp((piece.f - offset) / (1 - SLAT_DELAY), 0, 1))
          const progress = open * (1 - close)
          if (Math.abs(1 - progress) > 0.002) {
            resting = false
          }
          part.style.transform = `${hinge.axis}(${hinge.sign * (1 - progress) * angle}deg)`
          part.style.opacity = String(clamp(progress, 0, 1))
          part.style.setProperty(
            '--fold-crease',
            String(crease * clamp(1 - progress, 0, 1)),
          )
        })
        piece.parts[0].style.clipPath = resting ? 'none' : slats.clips[0]
        piece.parts[1].style.visibility = resting ? 'hidden' : 'visible'
        return
      }

      const progress = unfoldEase(piece.t) * (1 - foldEase(piece.f))
      const lift = safeFoldStyle.value === 'flip' && !reduceMotion
        ? 0.45 * Math.sin(Math.PI * clamp(progress, 0, 1))
        : 0
      const turn = `${hinge.axis}(${hinge.sign * (1 - progress) * angle}deg)`

      piece.element.style.transform = lift > 0.001
        ? `translateZ(${lift}em) ${turn}`
        : turn
      piece.element.style.opacity = String(clamp(progress, 0, 1))
      piece.element.style.setProperty(
        '--fold-crease',
        String(crease * clamp(1 - progress, 0, 1)),
      )
    })
  }

  const play = (loop = false) => {
    timeline?.kill()
    timeline = gsap.timeline({
      delay: Math.max(0, props.delay),
      onUpdate: render,
      ...(loop ? { repeat: -1, repeatDelay: 0.35 } : {}),
    })

    timeline.fromTo(
      animatedPieces,
      { t: 0, f: 0 },
      {
        t: 1,
        duration: unfoldDuration,
        ease: 'none',
        stagger: staggerVars,
      },
    )

    if (loop) {
      timeline.to(
        animatedPieces,
        {
          f: 1,
          duration: unfoldDuration * 0.75,
          ease: 'none',
          stagger: staggerVars,
        },
        `+=${Math.max(0, props.loopDelay)}`,
      )
    }

    render()
  }

  if (props.trigger === 'hover') {
    render()
    hoverTarget = root
    hoverHandler = () => play(false)
    root.addEventListener('mouseenter', hoverHandler)
    return
  }

  if (props.trigger === 'scroll') {
    render()
    scrollTrigger = ScrollTrigger.create({
      trigger: root,
      start: 'top 82%',
      once: true,
      onEnter: () => play(false),
    })
    return
  }

  play(props.trigger === 'loop')
}

function scheduleSetup() {
  window.cancelAnimationFrame(mountFrame)
  mountFrame = window.requestAnimationFrame(() => {
    setupAnimation()
  })
}

watch(
  () => [
    props.text,
    props.splitBy,
    props.hinge,
    props.foldStyle,
    props.duration,
    props.stagger,
    props.staggerFrom,
    props.foldAngle,
    props.ease,
    props.perspective,
    props.creaseShading,
    props.trigger,
    props.delay,
  ],
  scheduleSetup,
)

onMounted(scheduleSetup)
onBeforeUnmount(cleanupAnimation)
</script>

<template>
  <span ref="rootRef" class="fold-text" :style="rootStyle">
    <span class="fold-text-sr-only">{{ text }}</span>
    <span class="fold-text-visual" aria-hidden="true">
      <template v-for="segment in segments" :key="segment.key">
        <br v-if="segment.type === 'break'" />
        <span v-else-if="segment.type === 'text'">{{ segment.content }}</span>
        <span
          v-else
          class="fold-text-segment"
          :data-fold-split="segment.line ? 'line' : undefined"
        >
          <span
            v-if="safeFoldStyle === 'blinds'"
            class="fold-text-piece"
            :data-fold-hinge="hinge"
            data-fold-style="blinds"
            :style="startsFolded ? { opacity: 0 } : undefined"
          >
            <span class="fold-text-slat" :data-fold-text="segment.content">
              {{ segment.content }}
            </span>
            <span
              class="fold-text-slat"
              data-fold-slat="b"
              :data-fold-text="segment.content"
            >
              {{ segment.content }}
            </span>
          </span>
          <span
            v-else
            class="fold-text-piece"
            :data-fold-hinge="hinge"
            :data-fold-style="safeFoldStyle"
            :data-fold-text="segment.content"
            :style="startsFolded ? { opacity: 0 } : undefined"
          >
            {{ segment.content }}
          </span>
        </span>
      </template>
    </span>
  </span>
</template>

<style scoped>
:where(.fold-text) {
  display: inline-block;
  color: inherit;
  font: inherit;
  line-height: inherit;
  letter-spacing: inherit;
  white-space: pre-wrap;
}

:where(.fold-text-sr-only) {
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

:where(.fold-text-visual) {
  display: inline;
}

:where(.fold-text-segment) {
  display: inline-block;
  perspective: var(--fold-perspective, 700px);
  vertical-align: baseline;
}

:where(.fold-text-segment[data-fold-split="line"]) {
  display: block;
}

:where(.fold-text-piece) {
  --fold-shade: linear-gradient(
    180deg,
    rgba(0, 0, 0, 0.58) 0%,
    rgba(0, 0, 0, 0.22) 42%,
    rgba(255, 255, 255, 0.26) 100%
  );
  position: relative;
  display: inline-block;
  backface-visibility: hidden;
  transform-origin: 50% 0%;
}

:where(.fold-text-piece[data-fold-hinge="bottom"]) {
  --fold-shade: linear-gradient(
    0deg,
    rgba(0, 0, 0, 0.58) 0%,
    rgba(0, 0, 0, 0.22) 42%,
    rgba(255, 255, 255, 0.26) 100%
  );
}

:where(.fold-text-piece[data-fold-hinge="left"]) {
  --fold-shade: linear-gradient(
    90deg,
    rgba(0, 0, 0, 0.58) 0%,
    rgba(0, 0, 0, 0.22) 42%,
    rgba(255, 255, 255, 0.26) 100%
  );
}

:where(.fold-text-piece[data-fold-hinge="right"]) {
  --fold-shade: linear-gradient(
    270deg,
    rgba(0, 0, 0, 0.58) 0%,
    rgba(0, 0, 0, 0.22) 42%,
    rgba(255, 255, 255, 0.26) 100%
  );
}

:where(.fold-text-piece[data-fold-style="blinds"]) {
  perspective: var(--fold-perspective, 700px);
}

:where(.fold-text-slat) {
  position: relative;
  display: inline-block;
  backface-visibility: hidden;
}

:where(.fold-text-slat[data-fold-slat="b"]) {
  position: absolute;
  inset: 0;
  visibility: hidden;
}

:where(.fold-text-piece::after),
:where(.fold-text-slat::after) {
  position: absolute;
  inset: 0;
  color: transparent;
  content: attr(data-fold-text);
  pointer-events: none;
  -webkit-text-fill-color: transparent;
  background-image: var(--fold-shade);
  -webkit-background-clip: text;
  background-clip: text;
  opacity: var(--fold-crease, 0);
}

@media (prefers-reduced-motion: reduce) {
  :where(.fold-text-piece),
  :where(.fold-text-slat) {
    transform: none !important;
  }

  :where(.fold-text-piece::after),
  :where(.fold-text-slat::after) {
    opacity: 0 !important;
  }
}
</style>
