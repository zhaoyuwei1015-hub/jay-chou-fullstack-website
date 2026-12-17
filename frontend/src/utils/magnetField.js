const registry = new Set()

let pointer = null
let owner = null
let detachWindowListeners = null

function arbitrate() {
  let winner = null
  let nearestOutside = Number.POSITIVE_INFINITY
  let nearestCenter = Number.POSITIVE_INFINITY

  for (const entry of registry) {
    const settings = entry.getSettings()
    const near = pointer && !settings.disabled && !entry.isReducedMotion()
      ? entry.measure(pointer)
      : null

    if (!settings.exclusive) {
      entry.isOwner = false
      if (near || entry.isActive()) {
        entry.wake()
      }
      continue
    }

    if (!near) {
      continue
    }

    const centerDistance = Math.hypot(near.dx, near.dy)
    if (
      near.outside < nearestOutside
      || (near.outside === nearestOutside && centerDistance < nearestCenter)
    ) {
      winner = entry
      nearestOutside = near.outside
      nearestCenter = centerDistance
    }
  }

  for (const entry of registry) {
    entry.isOwner = entry === winner
  }

  if (owner && owner !== winner) {
    owner.wake()
  }
  owner = winner
  winner?.wake()
}

function attachWindowListeners() {
  if (detachWindowListeners) {
    return
  }

  function handlePointerMove(event) {
    if (event.pointerType === 'touch') {
      return
    }

    pointer = { x: event.clientX, y: event.clientY }
    arbitrate()
  }

  function handlePointerLeave() {
    pointer = null
    arbitrate()
  }

  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('scroll', arbitrate, { passive: true, capture: true })
  window.addEventListener('blur', handlePointerLeave)
  document.documentElement.addEventListener('pointerleave', handlePointerLeave)

  detachWindowListeners = () => {
    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('scroll', arbitrate, { capture: true })
    window.removeEventListener('blur', handlePointerLeave)
    document.documentElement.removeEventListener('pointerleave', handlePointerLeave)
  }
}

export function measureMagnetReach(rect, currentPointer) {
  const dx = currentPointer.x - (rect.left + rect.width / 2)
  const dy = currentPointer.y - (rect.top + rect.height / 2)
  const outside = Math.hypot(
    Math.max(0, Math.abs(dx) - rect.width / 2),
    Math.max(0, Math.abs(dy) - rect.height / 2),
  )

  return { dx, dy, outside }
}

export function smoothstep(edge0, edge1, value) {
  const progress = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return progress * progress * (3 - 2 * progress)
}

export function registerMagnet(entry) {
  registry.add(entry)
  attachWindowListeners()
  arbitrate()
}

export function unregisterMagnet(entry) {
  registry.delete(entry)

  if (owner === entry) {
    owner = null
  }

  if (!registry.size && detachWindowListeners) {
    detachWindowListeners()
    detachWindowListeners = null
    pointer = null
  } else {
    arbitrate()
  }
}

export function refreshMagnetField() {
  arbitrate()
}

export function getMagnetPointer() {
  return pointer
}
