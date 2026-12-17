const instances = new Set()
const reducedMotionQuery = typeof window !== 'undefined'
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null

let pointer = { x: 0, y: 0, active: false }
let animationFrame = 0
let lastTimestamp = 0
let listening = false
let scrollingUntil = 0

function requestFrame() {
  if (!animationFrame) {
    animationFrame = requestAnimationFrame(tick)
  }
}

function tick(timestamp) {
  animationFrame = 0
  const delta = lastTimestamp
    ? Math.min(64, Math.max(8, timestamp - lastTimestamp))
    : 16
  lastTimestamp = timestamp
  let keepAnimating = false
  const reduced = reducedMotionQuery?.matches || false

  instances.forEach((instance) => {
    if (instance.tick({
      pointer,
      timestamp,
      delta,
      reduced,
      scrolling: timestamp < scrollingUntil,
    })) {
      keepAnimating = true
    }
  })

  if (keepAnimating) {
    requestFrame()
  } else {
    lastTimestamp = 0
  }
}

function handlePointerMove(event) {
  pointer = {
    x: event.clientX,
    y: event.clientY,
    active: true,
  }
  requestFrame()
}

function handleTouchMove(event) {
  const touch = event.touches[0]
  if (!touch) {
    return
  }

  pointer = {
    x: touch.clientX,
    y: touch.clientY,
    active: true,
  }
  requestFrame()
}

function handlePointerLeave() {
  pointer = { ...pointer, active: false }
  requestFrame()
}

function handleLayoutChange() {
  scrollingUntil = performance.now() + 140
  requestFrame()
}

function ensureListeners() {
  if (listening || typeof window === 'undefined') {
    return
  }

  listening = true
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('touchmove', handleTouchMove, { passive: true })
  window.addEventListener('touchend', handlePointerLeave, { passive: true })
  window.addEventListener('touchcancel', handlePointerLeave, { passive: true })
  window.addEventListener('scroll', handleLayoutChange, { capture: true, passive: true })
  window.addEventListener('resize', handleLayoutChange, { passive: true })
  document.documentElement.addEventListener('pointerleave', handlePointerLeave)
  document.fonts?.ready.then(requestFrame)
}

export function registerProximityInstance(instance) {
  instances.add(instance)
  ensureListeners()
  requestFrame()

  return () => {
    instances.delete(instance)
  }
}

export function distanceToRect(x, y, rect) {
  const dx = Math.max(rect.left - x, 0, x - rect.right)
  const dy = Math.max(rect.top - y, 0, y - rect.bottom)
  return Math.hypot(dx, dy)
}
