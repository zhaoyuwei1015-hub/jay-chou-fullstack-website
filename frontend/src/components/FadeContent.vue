<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const props = defineProps({
  effect: {
    type: String,
    default: 'fade',
  },
  duration: {
    type: Number,
    default: 1,
  },
  ease: {
    type: String,
    default: 'power2.out',
  },
  delay: {
    type: Number,
    default: 0,
  },
  threshold: {
    type: Number,
    default: 0.1,
  },
  initialOpacity: {
    type: Number,
    default: 0,
  },
  stagger: {
    type: Number,
    default: 0,
  },
  staggerFrom: {
    type: String,
    default: 'start',
  },
  trigger: {
    type: String,
    default: 'scroll',
  },
  targetSelector: {
    type: String,
    default: '',
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  tag: {
    type: String,
    default: 'div',
  },
})

const emit = defineEmits(['start', 'complete'])
const rootRef = ref(null)
const ready = ref(false)

const SVG_NS = 'http://www.w3.org/2000/svg'
const NOISE_EFFECTS = ['dissolve', 'mist', 'pixel']
const LEVELS = Array.from({ length: 33 }, (_, index) => {
  return 1 / (1 + Math.exp(-10.8 * (index / 32 - 0.5)))
})

let maskCount = 0
let animationContext = null
let scrollTrigger = null
let masks = []
let mountFrame = null

const clamp01 = (value) => Math.min(Math.max(value, 0), 1)

const smoothstep = (from, to, value) => {
  const ratio = clamp01((value - from) / (to - from))
  return ratio * ratio * (3 - 2 * ratio)
}

const noiseFor = (effect, size) => {
  if (effect === 'mist') {
    return {
      frequency: Math.min(Math.max(4 / size, 0.004), 0.02),
      octaves: 3,
      edge: 0.35,
      blur: 10,
      block: 0,
    }
  }

  if (effect === 'pixel') {
    const block = 2 * Math.round(Math.min(Math.max(size / 32, 6), 24) / 2)
    return { frequency: 0.5 / block, octaves: 1, edge: 0.06, blur: 0, block }
  }

  return { frequency: 0.6, octaves: 1, edge: 0.15, blur: 0, block: 0 }
}

function createSvgNode(name, attributes, parent) {
  const child = document.createElementNS(SVG_NS, name)
  Object.entries(attributes).forEach(([key, value]) => {
    child.setAttribute(key, String(value))
  })
  parent.appendChild(child)
  return child
}

function createNoiseMask(target, effect, floor) {
  const box = target.getBoundingClientRect()
  const size = Math.sqrt(Math.max(box.width * box.height, 1))
  const { frequency, octaves, edge, blur, block } = noiseFor(effect, size)

  const svg = createSvgNode('svg', { width: 0, height: 0, 'aria-hidden': 'true' }, document.body)
  svg.style.cssText =
    'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'

  const id = `route-fade-mask-${(maskCount += 1)}`
  const filter = createSvgNode(
    'filter',
    {
      id,
      x: '-10%',
      y: '-10%',
      width: '120%',
      height: '120%',
      'color-interpolation-filters': 'sRGB',
    },
    svg,
  )

  createSvgNode(
    'feTurbulence',
    {
      type: 'fractalNoise',
      baseFrequency: frequency,
      numOctaves: octaves,
      seed: Math.floor(Math.random() * 1000),
      result: 'noise',
    },
    filter,
  )

  let source = 'noise'
  if (block > 0) {
    const dot = block / 2 - 1
    createSvgNode(
      'feColorMatrix',
      {
        in: 'noise',
        type: 'matrix',
        values: '1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1',
        result: 'gray',
      },
      filter,
    )
    createSvgNode(
      'feFlood',
      {
        x: dot,
        y: dot,
        width: 2,
        height: 2,
        'flood-color': '#000',
        result: 'dot',
      },
      filter,
    )
    createSvgNode(
      'feComposite',
      { in: 'dot', in2: 'dot', width: block, height: block, result: 'cell' },
      filter,
    )
    createSvgNode('feTile', { in: 'cell', result: 'grid' }, filter)
    createSvgNode(
      'feComposite',
      { in: 'gray', in2: 'grid', operator: 'in', result: 'samples' },
      filter,
    )
    createSvgNode(
      'feMorphology',
      { in: 'samples', operator: 'dilate', radius: dot, result: 'blocks' },
      filter,
    )
    source = 'blocks'
  }

  createSvgNode(
    'feColorMatrix',
    {
      in: source,
      type: 'matrix',
      values: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.43 0 0 0 -0.21',
    },
    filter,
  )

  const curve = createSvgNode(
    'feFuncA',
    { type: 'table' },
    createSvgNode('feComponentTransfer', { result: 'mask' }, filter),
  )
  createSvgNode(
    'feComposite',
    { in: 'SourceGraphic', in2: 'mask', operator: 'in' },
    filter,
  )

  const filterUrl = `url(#${id})`
  const state = { progress: 0 }
  let drawnProgress = -1

  const render = () => {
    if (state.progress === drawnProgress) {
      return
    }

    drawnProgress = state.progress
    if (state.progress >= 1) {
      target.style.filter = ''
      target.style.visibility = 'inherit'
      return
    }

    const front = state.progress * (1 + 2 * edge) - edge
    curve.setAttribute(
      'tableValues',
      LEVELS.map((level) => {
        return (floor + (1 - floor) * (1 - smoothstep(front - edge, front + edge, level))).toFixed(3)
      }).join(' '),
    )
    target.style.filter = `${filterUrl} blur(${(blur * (1 - state.progress)).toFixed(2)}px)`
    target.style.visibility = 'inherit'
  }

  render()

  return {
    state,
    render,
    remove() {
      svg.remove()
      target.style.filter = ''
      target.style.visibility = ''
    },
  }
}

function collectTargets(element) {
  if (props.targetSelector) {
    const selected = Array.from(element.querySelectorAll(props.targetSelector))
    if (selected.length) {
      return selected
    }
  }

  if (props.stagger > 0 && element.children.length) {
    return Array.from(element.children)
  }

  return [element]
}

async function startAnimation() {
  const element = rootRef.value
  if (!element) {
    return
  }

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  ready.value = true
  await nextTick()

  if (!props.enabled || reduceMotion) {
    emit('start')
    emit('complete')
    return
  }

  animationContext = gsap.context(() => {
    const targets = collectTargets(element)
    const noisy = NOISE_EFFECTS.includes(props.effect)
    const staggerVars =
      props.stagger > 0
        ? { stagger: { each: props.stagger, from: props.staggerFrom } }
        : {}
    const timeline = gsap.timeline({
      paused: true,
      onStart: () => emit('start'),
      onComplete: () => {
        emit('complete')
        masks.forEach((mask) => mask.remove())
        masks = []
      },
    })

    if (noisy) {
      masks = targets.map((target) => createNoiseMask(target, props.effect, props.initialOpacity))
      const progressStates = masks.map((mask) => mask.state)
      const drawMasks = () => masks.forEach((mask) => mask.render())

      timeline.fromTo(
        progressStates,
        { progress: 0 },
        {
          progress: 1,
          duration: Math.max(props.duration, 0.01),
          delay: Math.max(props.delay, 0),
          ease: props.ease,
          ...staggerVars,
          onUpdate: drawMasks,
        },
      )
    } else {
      timeline.fromTo(
        targets,
        { autoAlpha: clamp01(props.initialOpacity) },
        {
          autoAlpha: 1,
          duration: Math.max(props.duration, 0.01),
          delay: Math.max(props.delay, 0),
          ease: props.ease,
          ...staggerVars,
        },
      )
    }

    if (props.trigger === 'mount') {
      timeline.play()
      return
    }

    scrollTrigger = ScrollTrigger.create({
      trigger: element,
      start: () => `top ${(1 - props.threshold) * 100}%`,
      once: true,
      onEnter: () => timeline.play(),
    })

    ScrollTrigger.refresh()
  }, element)
}

onMounted(async () => {
  await nextTick()
  mountFrame = window.requestAnimationFrame(startAnimation)
})

onBeforeUnmount(() => {
  window.cancelAnimationFrame(mountFrame)
  scrollTrigger?.kill()
  animationContext?.revert()
  masks.forEach((mask) => mask.remove())
  masks = []
})
</script>

<template>
  <component
    :is="tag"
    ref="rootRef"
    :style="{ visibility: ready ? 'visible' : 'hidden' }"
  >
    <slot />
  </component>
</template>
