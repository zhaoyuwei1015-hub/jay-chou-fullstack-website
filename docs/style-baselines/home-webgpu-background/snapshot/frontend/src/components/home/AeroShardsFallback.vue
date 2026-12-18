<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  shardColor: { type: String, default: '#896ABD' },
  accentColor: { type: String, default: '#A855F7' },
  count: { type: Number, default: 1300 },
  depthOfField: { type: Number, default: 0.75 },
  vignette: { type: Number, default: 0.3 },
  speed: { type: Number, default: 1 },
  parallax: { type: Number, default: 0.5 },
  glow: { type: Number, default: 0.35 },
  mouseStrength: { type: Number, default: 0.6 },
  pulseOnClick: { type: Boolean, default: true },
  holdToGather: { type: Boolean, default: true },
})

const containerRef = ref(null)
const canvasRef = ref(null)

const ROUTES = [
  { y: 0.43, slope: -0.12, width: 0.11, blur: 0.75 },
  { y: -0.04, slope: -0.18, width: 0.17, blur: 0.25 },
  { y: -0.47, slope: -0.09, width: 0.1, blur: 0.85 },
  { y: -0.1, slope: -0.22, width: 0.075, blur: 0.4 },
]

let context = null
let frameId = 0
let resizeObserver = null
let visibilityObserver = null
let motionQuery = null
let reducedMotion = false
let visible = true
let lastFrame = 0
let elapsed = 0
let width = 0
let height = 0
let pixelRatio = 1
let pointer = { x: 0, y: 0, targetX: 0, targetY: 0, inside: false }
let pressStart = 0
let pressPosition = null
let hold = 0
let pulses = []
let particles = []
let markers = []

function makeRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function buildScene() {
  const random = makeRandom(1337)
  particles = Array.from({ length: Math.max(100, Math.min(6000, props.count)) }, () => {
    const route = Math.floor(random() * ROUTES.length)
    const angle = random() * Math.PI * 2
    const sides = 3 + Math.floor(random() * 3)
    const shape = Array.from({ length: sides }, (_, index) => {
      const corner = angle + (index / sides) * Math.PI * 2
      const radius = 0.48 + random() * 0.52
      return [Math.cos(corner) * radius, Math.sin(corner) * radius]
    })

    return {
      route,
      phase: random(),
      lane: (random() + random() + random() - 1.5) * ROUTES[route].width * 2.6,
      depth: 0.42 + random() * 0.98,
      size: 0.48 + random() * random() * 1.65,
      shape,
      rotation: random() * Math.PI,
      spin: (random() - 0.5) * 0.9,
      tint: random(),
      alpha: 0.28 + random() * 0.64,
      drift: random() * Math.PI * 2,
    }
  })
  particles.sort((a, b) => b.depth - a.depth)

  markers = Array.from({ length: 86 }, () => ({
    x: random(),
    y: random(),
    size: 1.3 + random() * 2.2,
    alpha: 0.12 + random() * 0.3,
    phase: random() * Math.PI * 2,
  }))
}

function readColor(value) {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value)
  if (!match) return [137, 106, 189]
  return match.slice(1).map((channel) => Number.parseInt(channel, 16))
}

function colorWithAlpha(color, alpha) {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`
}

const shardRgb = () => readColor(props.shardColor)
const accentRgb = () => readColor(props.accentColor)

function resizeCanvas() {
  const canvas = canvasRef.value
  const box = containerRef.value?.getBoundingClientRect()
  if (!canvas || !box) return

  width = Math.max(1, box.width)
  height = Math.max(1, box.height)
  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)
  canvas.width = Math.round(width * pixelRatio)
  canvas.height = Math.round(height * pixelRatio)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  context = canvas.getContext('2d', { alpha: true })
  context?.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
}

function routePoint(route, x, time) {
  const wave = Math.sin(x * 5.2 + time * 0.32 + route * 1.7) * 0.035
    + Math.sin(x * 10.5 - time * 0.19 + route) * 0.012
  return ROUTES[route].y + ROUTES[route].slope * (x - 0.5) + wave
}

function drawAmbientMist() {
  const base = shardRgb()
  context.save()
  context.lineCap = 'round'
  context.globalCompositeOperation = 'screen'

  ROUTES.forEach((route, index) => {
    const path = new Path2D()
    for (let step = 0; step <= 36; step += 1) {
      const x = step / 36
      const y = routePoint(index, x, elapsed) + Math.sin(x * 8 + index * 2) * route.width * 0.16
      const px = x * width
      const py = height * (0.5 - y * 0.5)
      if (step === 0) path.moveTo(px, py)
      else path.lineTo(px, py)
    }
    const strength = index === 1 ? 1 : 0.52
    context.shadowBlur = 0
    context.lineWidth = Math.max(12, height * 0.055)
    context.strokeStyle = colorWithAlpha(base, 0.012 * strength)
    context.stroke(path)
    context.lineWidth = Math.max(7, height * 0.027)
    context.strokeStyle = colorWithAlpha(base, 0.026 * strength)
    context.stroke(path)
    context.lineWidth = Math.max(2, height * 0.004)
    context.strokeStyle = colorWithAlpha(base, 0.04 * strength)
    context.stroke(path)
  })

  context.restore()
}

function drawParticles() {
  const baseScale = Math.min(width, height) * 0.014
  const spreadX = width * 1.22
  const originX = -width * 0.11
  const depthGroups = 4
  const tintGroups = 3
  const groupCount = depthGroups * tintGroups
  const shapes = Array.from({ length: groupCount }, () => new Path2D())
  const highlights = Array.from({ length: groupCount }, () => new Path2D())
  const base = shardRgb()
  const accent = accentRgb()

  particles.forEach((particle) => {
    const route = ROUTES[particle.route]
    const phase = (particle.phase + (reducedMotion ? 0 : elapsed * props.speed * 0.018)) % 1
    const worldX = phase * 1.22 - 0.11
    const wave = routePoint(particle.route, phase, elapsed) + particle.lane
      + Math.sin(elapsed * 0.45 + particle.drift) * 0.006
    const perspective = 1 / (0.62 + particle.depth * 0.32)
    let x = originX + worldX * spreadX
    let y = height * (0.5 - wave * 0.5)
    const scale = baseScale * particle.size * perspective

    if (pointer.inside) {
      const dx = x - pointer.x
      const dy = y - pointer.y
      const distance = Math.hypot(dx, dy)
      const influence = Math.exp(-(distance * distance) / (height * height * 0.022)) * props.mouseStrength
      x += (pointer.x - x) * influence * 0.13 + (pointer.targetX - width / 2) * props.parallax * influence * 0.018
      y += (pointer.y - y) * influence * 0.11 + (pointer.targetY - height / 2) * props.parallax * influence * 0.012
      if (hold > 0.02) {
        const gather = Math.min(0.72, hold * influence)
        x += (pointer.x - x) * gather
        y += (pointer.y - y) * gather
      }
    }

    if (x < -scale * 3 || x > width + scale * 3 || y < -scale * 3 || y > height + scale * 3) return
    const depthGroup = Math.min(depthGroups - 1, Math.floor(((particle.depth - 0.42) / 0.98) * depthGroups))
    const tintGroup = Math.min(tintGroups - 1, Math.floor(particle.tint * tintGroups))
    const group = depthGroup * tintGroups + tintGroup
    const path = shapes[group]
    const highlight = highlights[group]
    const rotation = particle.rotation + (reducedMotion ? 0 : elapsed * particle.spin * 0.12)
    const cos = Math.cos(rotation)
    const sin = Math.sin(rotation)

    particle.shape.forEach(([sx, sy], index) => {
      const px = x + (sx * cos - sy * sin) * scale
      const py = y + (sx * sin + sy * cos) * scale * 0.72
      if (index === 0) path.moveTo(px, py)
      else path.lineTo(px, py)
      if (index < 2) {
        if (index === 0) highlight.moveTo(px, py)
        else highlight.lineTo(px, py)
      }
    })
    path.closePath()
  })

  // 把 1300 片分别绘制改成少量分组绘制，保留切面轮廓并省去逐片滤镜。
  for (let depthGroup = depthGroups - 1; depthGroup >= 0; depthGroup -= 1) {
    const depthAlpha = Math.max(0.28, 1 - depthGroup * 0.16 * props.depthOfField)
    const sizeScale = 1 / (0.83 + depthGroup * 0.11)
    for (let tintGroup = 0; tintGroup < tintGroups; tintGroup += 1) {
      const group = depthGroup * tintGroups + tintGroup
      const tint = 0.12 + ((tintGroup + 0.5) / tintGroups) * 0.4
      const face = base.map((channel, index) => Math.round(channel * (1 - tint) + accent[index] * tint))
      context.fillStyle = colorWithAlpha(face, depthAlpha * (0.022 + tint * 0.025))
      context.strokeStyle = colorWithAlpha(face, depthAlpha * (0.3 + tint * 0.32))
      context.lineWidth = Math.max(0.5, baseScale * sizeScale * 0.055)
      context.fill(shapes[group])
      context.stroke(shapes[group])
      context.strokeStyle = colorWithAlpha([218, 198, 255], depthAlpha * 0.16)
      context.lineWidth = Math.max(0.4, baseScale * sizeScale * 0.035)
      context.stroke(highlights[group])
    }
  }
}

function drawMarkers() {
  const color = shardRgb()
  context.beginPath()
  markers.forEach((marker) => {
    const x = marker.x * width
    const y = marker.y * height
    context.moveTo(x - marker.size, y)
    context.lineTo(x + marker.size, y)
    context.moveTo(x, y - marker.size)
    context.lineTo(x, y + marker.size)
  })
  context.strokeStyle = colorWithAlpha(color, 0.22)
  context.lineWidth = 0.8
  context.stroke()

  if (pointer.inside) {
    const x = pointer.x
    const y = pointer.y
    const size = 8 + hold * 8
    const gap = size * 0.65
    context.strokeStyle = colorWithAlpha(color, 0.62)
    context.lineWidth = 1
    ;[
      [x - gap, y - gap, 1, 1], [x + gap, y - gap, -1, 1],
      [x - gap, y + gap, 1, -1], [x + gap, y + gap, -1, -1],
    ].forEach(([cx, cy, dx, dy]) => {
      context.beginPath()
      context.moveTo(cx, cy + dy * size)
      context.lineTo(cx, cy)
      context.lineTo(cx + dx * size, cy)
      context.stroke()
    })
  }
}

function drawPulses(delta) {
  pulses = pulses.filter((pulse) => pulse.age < 2.6)
  pulses.forEach((pulse) => {
    pulse.age += delta
    const progress = pulse.age / 2.6
    const radius = progress * Math.max(width, height) * 0.72
    context.beginPath()
    context.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2)
    context.strokeStyle = colorWithAlpha(accentRgb(), (1 - progress) * 0.45)
    context.lineWidth = 1.5 + (1 - progress) * 2
    context.shadowColor = props.accentColor
    context.shadowBlur = 12 * (1 - progress)
    context.stroke()
  })
}

function drawVignette() {
  if (props.vignette <= 0) return
  const radius = Math.max(width, height) * 0.76
  const gradient = context.createRadialGradient(width * 0.5, height * 0.5, radius * 0.18, width * 0.5, height * 0.5, radius)
  gradient.addColorStop(0, 'rgba(5, 3, 10, 0)')
  gradient.addColorStop(1, `rgba(5, 3, 10, ${Math.min(0.48, props.vignette * 0.62)})`)
  context.fillStyle = gradient
  context.fillRect(0, 0, width, height)
}

function render(timestamp) {
  frameId = requestAnimationFrame(render)
  if (!context || !visible || document.hidden) {
    lastFrame = timestamp
    return
  }
  if (timestamp - lastFrame < 30) return

  const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.05) : 0
  lastFrame = timestamp
  if (!reducedMotion) elapsed += delta
  const pointerEase = 1 - Math.exp(-delta * 10)
  pointer.x += (pointer.targetX - pointer.x) * pointerEase
  pointer.y += (pointer.targetY - pointer.y) * pointerEase
  const gathering = pressStart > 0 && props.holdToGather && !reducedMotion && performance.now() - pressStart > 180
  hold += ((gathering ? 1 : 0) - hold) * (1 - Math.exp(-delta * (gathering ? 7 : 9)))

  context.clearRect(0, 0, width, height)
  drawAmbientMist()
  drawParticles()
  drawMarkers()
  drawPulses(delta)
  drawVignette()
}

function updatePointer(event) {
  const rect = containerRef.value?.getBoundingClientRect()
  if (!rect) return
  pointer.inside = event.clientX >= rect.left && event.clientX <= rect.right
    && event.clientY >= rect.top && event.clientY <= rect.bottom
  if (!pointer.inside) return
  pointer.targetX = event.clientX - rect.left
  pointer.targetY = event.clientY - rect.top
}

function handlePointerDown(event) {
  if (event.button !== 0 || reducedMotion || !pointer.inside) return
  if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select, label, [role="button"]')) return
  pressStart = performance.now()
  pressPosition = { x: pointer.targetX, y: pointer.targetY }
}

function handlePointerUp() {
  if (!pressStart || !pressPosition) return
  const duration = performance.now() - pressStart
  if (duration < 180 && props.pulseOnClick) {
    pulses.push({ ...pressPosition, age: 0 })
    if (pulses.length > 4) pulses.shift()
  }
  pressStart = 0
  pressPosition = null
}

function handlePointerLeave() {
  pointer.inside = false
  pressStart = 0
  pressPosition = null
}

function handleMotionChange(event) {
  reducedMotion = event.matches
}

onMounted(() => {
  buildScene()
  resizeCanvas()
  resizeObserver = new ResizeObserver(resizeCanvas)
  resizeObserver.observe(containerRef.value)
  visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
  }, { threshold: 0.02 })
  visibilityObserver.observe(containerRef.value)
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion = motionQuery.matches
  motionQuery.addEventListener('change', handleMotionChange)
  window.addEventListener('pointermove', updatePointer, { passive: true })
  window.addEventListener('pointerdown', handlePointerDown)
  window.addEventListener('pointerup', handlePointerUp)
  window.addEventListener('pointercancel', handlePointerUp)
  window.addEventListener('blur', handlePointerLeave)
  document.documentElement.addEventListener('pointerleave', handlePointerLeave)
  frameId = requestAnimationFrame(render)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  motionQuery?.removeEventListener('change', handleMotionChange)
  window.removeEventListener('pointermove', updatePointer)
  window.removeEventListener('pointerdown', handlePointerDown)
  window.removeEventListener('pointerup', handlePointerUp)
  window.removeEventListener('pointercancel', handlePointerUp)
  window.removeEventListener('blur', handlePointerLeave)
  document.documentElement.removeEventListener('pointerleave', handlePointerLeave)
})
</script>

<template>
  <div ref="containerRef" class="aero-shards-fallback" aria-hidden="true">
    <canvas ref="canvasRef" class="aero-shards-fallback__canvas"></canvas>
  </div>
</template>

<style scoped>
.aero-shards-fallback {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.aero-shards-fallback__canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
</style>
