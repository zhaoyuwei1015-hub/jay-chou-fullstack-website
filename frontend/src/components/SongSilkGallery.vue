<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import VariableProximity from './home/VariableProximity.vue'
import HoloImagePreview from './HoloImagePreview.vue'
import { songGalleryImages } from '../utils/galleryImages'

const items = songGalleryImages.map(
  ({ index, cardUrl, previewUrl, originalUrl }, galleryIndex) => ({
    src: cardUrl,
    hdSrc: previewUrl,
    originalSrc: originalUrl,
    index,
    name: `gallery-${galleryIndex + 1}`,
    atlasColumns: 1,
    atlasRows: 1,
    atlasColumn: 0,
    atlasRow: 0,
  }),
)

const TAU = Math.PI * 2
const ringStyle = Object.freeze({
  cardWidth: 140,
  aspectRatio: 1,
  speed: 14,
  gap: 24,
  tilt: -10,
  perspective: 1700,
  momentum: 0.53,
  parallax: 0.25,
  stretch: 0.36,
  innerShade: 0.34,
  cornerRadius: 7,
})
const wallStyle = Object.freeze({
  desktopColumns: 5,
  mobileColumns: 5,
  desktopGap: 24,
  mobileGap: 8,
  desktopWidthFactor: 0.085,
  mobileWidthFactor: 0.17,
  minDesktopWidth: 112,
  maxDesktopWidth: 128,
  minMobileWidth: 52,
  maxMobileWidth: 72,
  aspectRatio: 1.38,
  rotation: -5,
})
const ringMeshColumns = 7
const ringMeshRows = 7
const ringCardSpriteWidth = 320
const ringCardSpriteHeight = 320
const ringCardRenderWidth = 288
const ringCardRenderHeight = 288
const ringCardFaceScaleX = ringCardRenderWidth / ringCardSpriteWidth
const ringCardFaceScaleY = ringCardRenderHeight / ringCardSpriteHeight
const ambientWarmupStartDelay = 0.9
const ambientWarmupCount = 32
const ambientWarmupInterval = 0.12
const ambientWarmupJitter = 0.02
const ambientHandoffInterval = 0.34
const ambientEmissionInterval = 0.65
const ambientCenterSpreadX = 0.035
const ambientCenterSpreadY = 0.03
const ambientIndexes = items
  .map((item) => item.index)
  .sort(
    (left, right) =>
      hash(left, 41) - hash(right, 41) || left - right,
  )
const ambientCount = ambientIndexes.length
const ambientIndexSet = new Set(ambientIndexes)
const ambientOrderMap = new Map(ambientIndexes.map((index, order) => [index, order]))
const ambientCycleDuration = ambientEmissionInterval * ambientCount
const ambientWarmupHandoff =
  ambientWarmupStartDelay +
  ambientWarmupCount * ambientWarmupInterval +
  ambientWarmupJitter
const ambientFirstCycleEnd =
  ambientWarmupHandoff + (ambientCount - ambientWarmupCount) * ambientHandoffInterval
const ringCount = Math.min(10, items.length)
const wallCount = Math.min(40, items.length)
const wallRowCount = 4

function clamp(value, minimum = 0, maximum = 1) {
  return Math.min(maximum, Math.max(minimum, value))
}

function mix(from, to, amount) {
  return from + (to - from) * amount
}

function smoothstep(value) {
  const amount = clamp(value)
  return amount * amount * (3 - 2 * amount)
}

function smootherstep(value) {
  const amount = clamp(value)
  return amount * amount * amount * (amount * (amount * 6 - 15) + 10)
}

function warmupTravel(progress) {
  const amount = clamp(progress)
  const launchPoint = 0.055
  if (amount <= launchPoint) {
    return amount / launchPoint * 0.03
  }
  const launchProgress = (amount - launchPoint) / (1 - launchPoint)
  return 0.03 + launchProgress ** 0.75 * 0.97
}

function hash(index, salt) {
  const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453
  return value - Math.floor(value)
}

function ambientInitialDelay(order, index) {
  if (order < ambientWarmupCount) {
    return (
      ambientWarmupStartDelay +
      order * ambientWarmupInterval +
      (hash(index, 44) - 0.5) * ambientWarmupJitter * 2
    )
  }
  return (
    ambientWarmupHandoff +
    (order - ambientWarmupCount) * ambientHandoffInterval
  )
}

function galleryCardSize(width, mobile) {
  const wallColumns = mobile
    ? wallStyle.mobileColumns
    : wallStyle.desktopColumns
  const wallGap = mobile ? wallStyle.mobileGap : wallStyle.desktopGap
  const wallBoundary = width * (mobile ? 0.96 : 0.94)
  const wallFitSize =
    (wallBoundary - (wallColumns - 1) * wallGap) / wallColumns
  return Math.min(
    wallFitSize,
    mobile ? wallStyle.maxMobileWidth : 136,
    width * (mobile ? wallStyle.mobileWidthFactor : 0.094),
  )
}

function ambientCardSize(width, mobile) {
  return mobile
    ? clamp(width * 0.205, 78, 92)
    : clamp(width * 0.108, 148, 176)
}

const cards = items.map((item) => {
  const index = item.index
  const ambientOrder = ambientOrderMap.get(index) ?? index
  const introDelay = ambientInitialDelay(ambientOrder, index)
  const flightDuration = mix(10, 13.5, hash(index, 2))
  const warmupFlightDuration =
    ambientOrder < ambientWarmupCount
      ? mix(6.8, 9.6, hash(index, 2))
      : null
  const steadyStartBase = Math.max(
    ambientFirstCycleEnd + ambientOrder * ambientEmissionInterval,
    introDelay + (warmupFlightDuration ?? flightDuration),
  )

  return {
    ...item,
    ringAngle: 0,
    ringEnabled: false,
    ringOrder: 0,
    ambientEnabled: ambientIndexSet.has(index),
    ambientOrder,
    wallEnabled: false,
    wallOrder: 0,
    wallPhase: 0,
    introDelay,
    flightAngle: hash(index, 21) * TAU + (hash(index, 42) - 0.5) * 0.36,
    flightRotation: (hash(index, 25) - 0.5) * 34,
    flightStartX: (hash(index, 51) - 0.5) * ambientCenterSpreadX * 2,
    flightStartY: (hash(index, 52) - 0.5) * ambientCenterSpreadY * 2,
    flightDuration,
    warmupFlightDuration,
    steadyStartBase,
    gatherDelay: 0.002 + ambientOrder % 8 * 0.003,
    wallRotation: wallStyle.rotation,
    hoverAmount: 0,
  }
})

let frame = 0
let gallery
let stage
let canvas
let context
let galleryWorker
let wordmark
let leftTitle
let interactionHint
let nextCopy
let pixelRatio = 1
let animationStartedAt = 0
let galleryReady = false
let prefersReducedMotion = false
let wheelHoldEnabled = false
let touchHoldEnabled = false
let inputHoldEnabled = false
let touchHoldStartY = null
let targetProgress = 0
let visualProgress = 0
let progressVelocity = 0
let lastFrameTimestamp = 0
let progressInitialized = false
let pointerActive = false
let interactionWakeUntil = 0
let pointerDownState = null
let ringSnapshotActive = false
let ringReleaseActive = false
let ringReleaseAmount = 0
let ringSnapshotSequence = 0
let previousRawProgress = 0
let wallHoldState = 'idle'
let wallHoldUntil = 0
let wallHoldScrollY = 0
let wallHoldTimer = 0
const ringSnapshotEnterProgress = 0.035
const ringSnapshotResetProgress = 0.025
const ringReleaseStartProgress = 0.5
const ringReleaseEndProgress = 0.08
const wallHoldProgress = 0.84
const wallHoldEnterProgress = 0.835
const wallHoldResetProgress = 0.79
const wallHoldDuration = 1200
const pageSnapshotSeed = Math.floor(Math.random() * 1_000_000)
const previewImage = ref(null)

function scheduleFrame() {
  if (!galleryReady || frame) return
  frame = window.requestAnimationFrame(renderFrame)
}

function prepareGalleryCards(onReady) {
  let remainingImages = 0

  function handleImageReady() {
    remainingImages -= 1
    if (remainingImages === 0) {
      onReady()
    }
  }

  cards.forEach((card) => {
    if (card.imageRequested) {
      return
    }

    card.imageRequested = true
    remainingImages += 1
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      card.image = image
      handleImageReady()
    }
    image.onerror = handleImageReady
    image.src = card.src
  })
}

// 首屏每张图从中央散点区出发，按各自方向移动，直到整张图滑出视口。
function ambientPathAt(
  card,
  life,
  width,
  height,
  mobile,
  travelProgress = life,
  warmupFlight = false,
) {
  const centerX = width * 0.5
  const centerY = height * 0.5
  const startX = centerX + width * card.flightStartX
  const startY = centerY + height * card.flightStartY
  const size = ambientCardSize(width, mobile)
  const direction = card.flightAngle
  const rotation = card.flightRotation * clamp(life)
  const radians = rotation * Math.PI / 180
  const directionX = Math.cos(direction)
  const directionY = Math.sin(direction)
  const halfExtent =
    size * 0.5 * (Math.abs(Math.cos(radians)) + Math.abs(Math.sin(radians)))
  const exitDistance =
    Math.min(
      (width * 0.5 + halfExtent + size * 0.24) /
        Math.max(0.001, Math.abs(directionX)),
      (height * 0.5 + halfExtent + size * 0.24) /
        Math.max(0.001, Math.abs(directionY)),
    ) + size * 0.25
  const endX = centerX + directionX * exitDistance
  const endY = centerY + directionY * exitDistance
  const travel = clamp(travelProgress)

  return {
    x: mix(startX, endX, travel),
    y: mix(startY, endY, travel),
    width: size,
    height: size,
    rotation,
    scale: 1,
    // 首批图片在中央多停留一小段时间显影，之后快速冲出。
    alpha: smoothstep(life / (warmupFlight ? 0.08 : 0.06)),
    // 越新出现的图片绘制层级越高，避免在中央渐入时被旧图片盖住。
    ambientDepth: 1 - clamp(life),
  }
}

function offscreenAmbientSource(card, width, height, mobile) {
  const size = ambientCardSize(width, mobile)
  const reach = Math.max(width, height) * 0.62 + size
  return {
    x: width * 0.5 + Math.cos(card.flightAngle) * reach,
    y: height * 0.5 + Math.sin(card.flightAngle) * reach,
    width: size,
    height: size,
    rotation: card.flightRotation * 0.35,
    scale: 1,
    alpha: 1,
  }
}

function ambientSteadyRoundAt(card, time) {
  const elapsed = time - card.steadyStartBase
  return elapsed < 0 ? -1 : Math.floor(elapsed / ambientCycleDuration)
}

function ambientSteadyStart(card, steadyRound) {
  return card.steadyStartBase + steadyRound * ambientCycleDuration
}

function ambientLocalTime(card, time) {
  const initialAge = time - card.introDelay
  if (time < ambientFirstCycleEnd) return initialAge
  const steadyRound = ambientSteadyRoundAt(card, time)
  return steadyRound < 0
    ? initialAge
    : time - ambientSteadyStart(card, steadyRound)
}

function ambientUsesWarmupFlight(card, time) {
  if (!card.warmupFlightDuration) return false
  if (time < ambientFirstCycleEnd) return true
  return ambientSteadyRoundAt(card, time) < 0
}

function ambientAt(card, time, width, height, mobile) {
  if (!card.ambientEnabled) {
    return {
      x: width * 0.5,
      y: height * 0.5,
      width: galleryCardSize(width, mobile),
      height: galleryCardSize(width, mobile),
      rotation: 0,
      scale: 1,
      alpha: 0,
      ambientDepth: 0,
    }
  }

  const warmupFlight = ambientUsesWarmupFlight(card, time)
  const localTime = ambientLocalTime(card, time)
  const flightDuration = warmupFlight
    ? card.warmupFlightDuration
    : card.flightDuration
  if (localTime < 0 || localTime >= flightDuration) {
    return {
      ...ambientPathAt(card, 0, width, height, mobile),
      alpha: 0,
      ambientDepth: 0,
    }
  }
  const life = localTime / flightDuration
  return ambientPathAt(
    card,
    life,
    width,
    height,
    mobile,
    warmupFlight ? warmupTravel(life) : life,
    warmupFlight,
  )
}

function ambientIntersectsViewport(ambient, width, height) {
  const horizontalMargin = ambient.width * 0.24
  const verticalMargin = ambient.height * 0.24
  return (
    ambient.x + horizontalMargin > 0 &&
    ambient.x - horizontalMargin < width &&
    ambient.y + verticalMargin > 0 &&
    ambient.y - verticalMargin < height
  )
}

function createRingSnapshot(time, width, height, mobile) {
  const snapshotSeed =
    pageSnapshotSeed +
    (ringSnapshotSequence + 1) * 7919 +
    Math.floor(time * 1000)
  const cardStates = cards.map((card) => {
    const ambient = ambientAt(card, time, width, height, mobile)
    const localTime = ambientLocalTime(card, time)
    const visible =
      ambient.alpha > 0.06 &&
      ambientIntersectsViewport(ambient, width, height)
    const prominence =
      ambient.alpha * 0.55 +
      (ambient.ambientDepth ?? 0) * 0.45 +
      hash(card.index, snapshotSeed % 997) * 0.2
    return { card, ambient, localTime, visible, prominence }
  })

  const visibleStates = cardStates
    .filter((state) => state.visible)
    .sort((left, right) => right.prominence - left.prominence)
    .slice(0, 6)
  const selected = visibleStates.map((state) => state.card.index)
  const selectedSet = new Set(selected)

  const upcomingStates = cardStates
    .filter(
      (state) =>
        !selectedSet.has(state.card.index) &&
        state.localTime < 0,
    )
    .sort((left, right) => right.localTime - left.localTime)

  for (const state of upcomingStates) {
    if (selected.length >= ringCount) break
    selected.push(state.card.index)
    selectedSet.add(state.card.index)
  }

  if (selected.length < ringCount) {
    const fallbackStates = cardStates
      .filter((state) => !selectedSet.has(state.card.index))
      .sort(
        (left, right) =>
          hash(left.card.index, snapshotSeed % 883) -
          hash(right.card.index, snapshotSeed % 883),
      )
    for (const state of fallbackStates) {
      if (selected.length >= ringCount) break
      selected.push(state.card.index)
      selectedSet.add(state.card.index)
    }
  }

  const ringIndexes = selected.slice(0, ringCount)
  const remainingIndexes = items
    .map((item) => item.index)
    .filter((index) => !selectedSet.has(index))
    .sort(
      (left, right) =>
        hash(left, snapshotSeed % 769) -
        hash(right, snapshotSeed % 769),
    )
  const wallIndexes = []
  let ringSlot = 0
  let remainingSlot = 0
  for (let order = 0; order < wallCount; order += 1) {
    if (order % 3 === 0 && ringSlot < ringIndexes.length) {
      wallIndexes.push(ringIndexes[ringSlot])
      ringSlot += 1
    } else {
      wallIndexes.push(remainingIndexes[remainingSlot])
      remainingSlot += 1
    }
  }

  ringSnapshotSequence += 1
  return {
    id: ringSnapshotSequence,
    ringIndexes,
    wallIndexes,
    ringOffset: hash(snapshotSeed % 991, 83) * TAU,
    wallPhase: hash(snapshotSeed % 937, 89),
  }
}

function applyRingSnapshot(selection) {
  const ringOrderMap = new Map(
    selection.ringIndexes.map((index, order) => [index, order]),
  )
  const wallOrderMap = new Map(
    selection.wallIndexes.map((index, order) => [index, order]),
  )
  cards.forEach((card) => {
    const ringOrder = ringOrderMap.get(card.index)
    const wallOrder = wallOrderMap.get(card.index)
    const ringEnabled = ringOrder !== undefined
    card.ringEnabled = ringEnabled
    card.ringOrder = ringOrder ?? 0
    card.ringAngle = ringEnabled
      ? selection.ringOffset + ringOrder / ringCount * TAU
      : 0
    card.gatherDelay = ringEnabled
      ? 0.002 + ringOrder % 8 * 0.003
      : 0.002 + card.ambientOrder % 8 * 0.003
    card.wallEnabled = wallOrder !== undefined
    card.wallOrder = wallOrder ?? 0
    card.wallPhase = selection.wallPhase ?? 0
    card.gatherSource = null
  })
}

function clearRingSnapshot() {
  cards.forEach((card) => {
    card.ringEnabled = false
    card.ringOrder = 0
    card.ringAngle = 0
    card.wallEnabled = false
    card.wallOrder = 0
    card.wallPhase = 0
    card.gatherSource = null
  })
  galleryWorker?.postMessage({ type: 'ring-clear' })
}

function reanchorRingSources(time, width, height, mobile) {
  cards.forEach((card) => {
    if (!card.ringEnabled) return
    const ambient = ambientAt(card, time, width, height, mobile)
    card.gatherSource =
      ambient.alpha > 0.01
        ? {
            x: ambient.x,
            y: ambient.y,
            width: ambient.width,
            height: ambient.height,
            rotation: ambient.rotation,
            scale: 1,
            alpha: 1,
          }
        : offscreenAmbientSource(card, width, height, mobile)
  })
  galleryWorker?.postMessage({
    type: 'ring-reanchor',
    time,
    width,
    height,
    mobile,
  })
}

function updateRingSnapshot(
  progress,
  time,
  width,
  height,
  mobile,
  rawScrollDelta,
) {
  if (progress < ringSnapshotResetProgress && ringSnapshotActive) {
    ringSnapshotActive = false
    ringReleaseActive = false
    ringReleaseAmount = 0
    clearRingSnapshot()
    return
  }
  if (
    ringSnapshotActive &&
    progress < ringReleaseStartProgress &&
    rawScrollDelta < -0.00012
  ) {
    ringReleaseActive = true
  } else if (ringSnapshotActive && ringReleaseActive && rawScrollDelta > 0.00012) {
    reanchorRingSources(time, width, height, mobile)
    ringReleaseActive = false
    ringReleaseAmount = 0
  }
  ringReleaseAmount = ringReleaseActive
    ? smoothstep(
      (ringReleaseStartProgress - progress) /
        (ringReleaseStartProgress - ringReleaseEndProgress),
    )
    : 0
  if (progress < ringSnapshotEnterProgress || ringSnapshotActive) return

  const selection = createRingSnapshot(time, width, height, mobile)
  applyRingSnapshot(selection)
  ringSnapshotActive = true
  ringReleaseActive = false
  ringReleaseAmount = 0
  galleryWorker?.postMessage({ type: 'ring-selection', ...selection })
}

function cardPosition(card, progress, time, width, height, mobile) {
  const ringAmount = card.ringEnabled
    ? smootherstep((progress - card.gatherDelay) / 0.4)
    : 0
  const unfoldDelay =
    (card.wallOrder % 5) * 0.006 +
    Math.floor(card.wallOrder / 5) * 0.005
  const unfoldAmount = card.wallEnabled
    ? smootherstep((progress - 0.605 - unfoldDelay) / 0.17)
    : 0
  const wallAmount = card.wallEnabled
    ? smootherstep((progress - 0.79) / 0.05)
    : 0
  const centerX = width * 0.5
  const centerY = height * (mobile ? 0.5 : 0.49)

  const ambient = ambientAt(card, time, width, height, mobile)
  const ambientAlpha = ambient.alpha
  if (progress <= 0.001) {
    card.gatherSource = null
  } else if (card.ringEnabled && !card.gatherSource) {
    card.gatherSource = ambientAlpha > 0.01
      ? {
          x: ambient.x,
          y: ambient.y,
          width: ambient.width,
          height: ambient.height,
          rotation: ambient.rotation,
          scale: 1,
          alpha: 1,
        }
      : offscreenAmbientSource(card, width, height, mobile)
  }
  const releaseStagger =
    (card.ringEnabled ? card.ringOrder : card.ambientOrder) % 8 * 0.035
  const cardReleaseAmount =
    ringReleaseAmount <= 0
      ? 0
      : smoothstep(
        (ringReleaseAmount - releaseStagger) /
          Math.max(0.01, 1 - releaseStagger),
      )
  const releaseSource =
    ambientAlpha > 0.01
      ? ambient
      : offscreenAmbientSource(card, width, height, mobile)
  const frozenSource = card.gatherSource ?? ambient
  const ringSource =
    cardReleaseAmount > 0 && card.ringEnabled
      ? {
          x: mix(frozenSource.x, releaseSource.x, cardReleaseAmount),
          y: mix(frozenSource.y, releaseSource.y, cardReleaseAmount),
          width: mix(
            frozenSource.width,
            releaseSource.width,
            cardReleaseAmount,
          ),
          height: mix(
            frozenSource.height,
            releaseSource.height,
            cardReleaseAmount,
          ),
          rotation: mix(
            frozenSource.rotation,
            releaseSource.rotation,
            cardReleaseAmount,
          ),
          scale: 1,
        }
      : frozenSource

  const ringScale = mobile ? 0.58 : 1
  const ringCardWidth = ringStyle.cardWidth * ringScale
  const ringGap = ringStyle.gap * ringScale
  const ringRadius = ringCount * (ringCardWidth + ringGap) / TAU
  const ringSpin = progress * 0.62 + time * TAU / ringStyle.speed
  const ringAngle = card.ringAngle + ringSpin
  const ringSin = Math.sin(ringAngle)
  const ringCos = Math.cos(ringAngle)
  const ringFace = Math.abs(ringCos)
  const perspective =
    ringStyle.perspective /
    Math.max(1, ringStyle.perspective - ringCos * ringRadius)
  const depth = ringCos
  const wallVisibleColumns = mobile
    ? wallStyle.mobileColumns
    : wallStyle.desktopColumns
  const wallStripColumns = Math.ceil(wallCount / wallRowCount)
  const wallGap = mobile ? wallStyle.mobileGap : wallStyle.desktopGap
  const cardSize = galleryCardSize(width, mobile)
  const ringWidth = ringCardWidth
  const ringHeight = ringCardWidth / ringStyle.aspectRatio
  const ringX = centerX + ringSin * ringRadius * perspective
  const ringY =
    centerY +
    ringCos *
      ringRadius *
      Math.sin(-ringStyle.tilt * Math.PI / 180) *
      (1 + ringStyle.stretch) *
      perspective
  const ringRotation = 0
  const ringWidthScale =
    mix(0.55, 1, ringFace) * perspective
  const ringHeightScale = perspective
  const ringShearX = 0
  const curveStrength = 0
  const ringAlpha =
    1 - ringStyle.innerShade * (1 - (ringCos + 1) * 0.5)

  // 先落成一张倾斜纸面，再整体滑到最终图墙。
  const wallRow = Math.floor(card.wallOrder / wallStripColumns)
  const wallSlot = card.wallOrder % wallStripColumns
  const rowProgress = wallRow / Math.max(1, wallRowCount - 1)
  const wallBaseWidth = mobile
    ? clamp(
      width * wallStyle.mobileWidthFactor,
      wallStyle.minMobileWidth,
      wallStyle.maxMobileWidth,
    )
    : clamp(
      width * wallStyle.desktopWidthFactor,
      wallStyle.minDesktopWidth,
      wallStyle.maxDesktopWidth,
    )
  const wallRowScale = 1 + (rowProgress - 0.5) * 0.06
  const wallWidth = wallBaseWidth * wallRowScale
  const wallHeight =
    wallBaseWidth * wallStyle.aspectRatio * wallRowScale
  const wallStep = wallWidth + wallGap
  const movesRight = wallRow % 2 === 1
  const stripColumn =
    movesRight && wallSlot >= wallVisibleColumns
      ? wallSlot - wallStripColumns
      : wallSlot
  const finalTravel = smootherstep((progress - 0.845) / 0.15)
  const rowTravel =
    finalTravel * wallStep * 2 * (movesRight ? 1 : -1)
  const wallColumnOffset =
    (stripColumn - (wallVisibleColumns - 1) * 0.5) * wallStep +
    rowTravel
  const wallRowOffset =
    (wallRow - (wallRowCount - 1) * 0.5) * (wallHeight + wallGap) +
    (hash(
      card.index,
      71 + Math.round((card.wallPhase ?? 0) * 997),
    ) - 0.5) * wallHeight * 0.05
  const wallCardRotation =
    card.wallRotation +
    ((card.wallPhase ?? 0) - 0.5) * 1.2 +
    (hash(card.index, 73) - 0.5) * 1.8
  const wallGridRotation =
    (wallStyle.rotation + ((card.wallPhase ?? 0) - 0.5) * 1.2) *
    Math.PI / 180
  const wallGridCos = Math.cos(wallGridRotation)
  const wallGridSin = Math.sin(wallGridRotation)
  const wallReserveAlpha =
    wallSlot < wallVisibleColumns
      ? 1
      : smootherstep((finalTravel - 0.08) / 0.34)
  const wallAreaWidth = width * (mobile ? 0.99 : 0.54)
  const wallCenterX = wallAreaWidth * 0.5
  const wallCenterY = height * (mobile ? 0.42 : 0.54)
  const wallX =
    wallCenterX +
    wallColumnOffset * wallGridCos -
    wallRowOffset * wallGridSin
  const wallY =
    wallCenterY +
    wallColumnOffset * wallGridSin +
    wallRowOffset * wallGridCos

  const sheetColumns = mobile ? 4 : 6
  const sheetRows = Math.ceil(wallCount / sheetColumns)
  const sheetRow = Math.floor(card.wallOrder / sheetColumns)
  const sheetColumn = card.wallOrder % sheetColumns
  const sheetGap = mobile ? 7 : 14
  const sheetCell = cardSize
  const sheetStep = sheetCell + sheetGap
  const sheetCardWidth = cardSize
  const sheetCenterX = width * (mobile ? 0.45 : 0.45)
  const sheetCenterY = height * (mobile ? 0.47 : 0.52)
  const sheetLocalX =
    (sheetColumn - (sheetColumns - 1) * 0.5) * sheetStep +
    (sheetRow - (sheetRows - 1) * 0.5) * sheetStep * 0.11
  const sheetLocalY =
    (sheetRow - (sheetRows - 1) * 0.5) * sheetStep * 0.82
  const sheetX =
    sheetCenterX +
    sheetLocalX +
    sheetLocalY * (mobile ? 0.06 : 0.16)
  const sheetY =
    sheetCenterY +
    sheetLocalY * (mobile ? 0.82 : 0.76)

  const gatherArc = Math.sin(Math.PI * ringAmount) * (1 - unfoldAmount)
  const gatherArcX =
    Math.cos(card.ringAngle * 2.1) * width * (mobile ? 0.007 : 0.011) * gatherArc
  const gatherArcY =
    Math.sin(card.ringAngle * 1.7) * height * (mobile ? 0.005 : 0.007) * gatherArc
  const ringXNow = mix(ringSource.x, ringX, ringAmount) + gatherArcX
  const ringYNow = mix(ringSource.y, ringY, ringAmount) + gatherArcY
  const ringSourceAlpha =
    card.ringEnabled
      ? mix(
        card.gatherSource ? 1 : ambientAlpha,
        ambientAlpha,
        cardReleaseAmount,
      )
      : ambientAlpha
  const ringAlphaNow = mix(ringSourceAlpha, ringAlpha, ringAmount)
  const exitAlpha = 1 - smoothstep((progress - 0.035) / 0.27)
  const flipWave = Math.sin(Math.PI * unfoldAmount)
  const pagePhase = Math.sin(card.ringAngle * 1.55 + card.wallOrder * 0.61)
  const unfoldStartX = card.ringEnabled ? ringXNow : ambient.x
  const unfoldStartY = card.ringEnabled ? ringYNow : ambient.y
  const unfoldedX =
    mix(unfoldStartX, sheetX, unfoldAmount) +
    pagePhase * width * (mobile ? 0.018 : 0.036) * flipWave
  const unfoldedY =
    mix(unfoldStartY, sheetY, unfoldAmount) +
    pagePhase * height * (mobile ? 0.025 : 0.042) * flipWave
  const ringAwareWidth = card.ringEnabled
    ? mix(ringSource.width, ringWidth, ringAmount)
    : ambient.width
  const ringAwareHeight = card.ringEnabled
    ? mix(ringSource.height, ringHeight, ringAmount)
    : ambient.height
  const unfoldedWidth = mix(
    ringAwareWidth,
    cardSize,
    smoothstep(unfoldAmount),
  )
  const unfoldedHeight = mix(
    ringAwareHeight,
    cardSize,
    smoothstep(unfoldAmount),
  )
  const sheetRotation =
    card.wallRotation - 2 + pagePhase * (mobile ? 7 : 12) * flipWave
  const wallEntry = card.wallEnabled
    ? smootherstep(
      (progress - (card.ringEnabled ? 0.55 : 0.61 + unfoldDelay)) / 0.12,
    )
    : 0
  const earlyScatterAlpha =
    ambientAlpha * (1 - smootherstep((progress - 0.04) / 0.1))
  const releasedAmbientAlpha = ambientAlpha * cardReleaseAmount
  const baseWallAlpha = card.ringEnabled
    ? ringAlphaNow
    : Math.max(earlyScatterAlpha, wallEntry, releasedAmbientAlpha)
  const unfoldedAlpha = mix(baseWallAlpha, 1, smoothstep(unfoldAmount))
  const ringSort = mix(
    1 - card.ambientOrder / Math.max(1, ambientCount - 1),
    0.12 + (ringCos + 1) * 0.44,
    ringAmount,
  )
  return {
    ...card,
    x: mix(unfoldedX, wallX, wallAmount),
    y: mix(unfoldedY, wallY, wallAmount),
    width: mix(unfoldedWidth, wallWidth, wallAmount),
    height: mix(unfoldedHeight, wallHeight, wallAmount),
    rotation: mix(
      mix(ringSource.rotation, ringRotation, ringAmount),
      mix(sheetRotation, wallCardRotation, wallAmount),
      unfoldAmount,
    ),
    scale: 1,
    scaleX: card.ringEnabled
      ? mix(mix(1, ringWidthScale, ringAmount), 1, unfoldAmount)
      : 1,
    scaleY: card.ringEnabled
      ? mix(mix(1, ringHeightScale, ringAmount), 1, unfoldAmount)
      : 1,
    ringShearX,
    ringEdgeX: card.ringEnabled
      ? -ringSin * ringWidth * 0.055 * ringAmount * (1 - unfoldAmount)
      : 0,
    ringEdgeY: card.ringEnabled
      ? depth * ringHeight * 0.012 * ringAmount * (1 - unfoldAmount)
      : 0,
    curveStrength,
    ringSideBow: 0,
    ringEdgeLift: 0,
    alpha: card.wallEnabled
      ? mix(unfoldedAlpha, wallReserveAlpha, wallAmount)
      : ambientAlpha * mix(exitAlpha, 1, cardReleaseAmount),
    ambientAmount: (1 - ringAmount) * (1 - unfoldAmount),
    ringAmount,
    unfoldAmount,
    wallAmount,
    hoverAmount: card.hoverAmount,
    sortDepth: mix(
      mix(
        mix(ambient.ambientDepth ?? 0, ringSort, ringAmount),
        rowProgress,
        unfoldAmount,
      ),
      rowProgress,
      wallAmount,
    ),
    fringeStrength: 0,
  }
}

function imageSourceRect(card, imageWidth, imageHeight) {
  const sourceWidth = imageWidth / card.atlasColumns
  const sourceHeight = imageHeight / card.atlasRows
  const sourceX = card.atlasColumn * sourceWidth
  const sourceY = card.atlasRow * sourceHeight
  const targetAspect = card.width / Math.max(1, card.height)
  const sourceAspect = sourceWidth / sourceHeight
  if (targetAspect < sourceAspect) {
    const cropWidth = sourceHeight * targetAspect
    return {
      x: sourceX + (sourceWidth - cropWidth) * 0.5,
      y: sourceY,
      width: cropWidth,
      height: sourceHeight,
    }
  }
  const cropHeight = sourceWidth / targetAspect
  return {
    x: sourceX,
    y: sourceY + (sourceHeight - cropHeight) * 0.5,
    width: sourceWidth,
    height: cropHeight,
  }
}

function ringMeshPoint(card, column, row) {
  const u = column / (ringMeshColumns - 1) - 0.5
  const v = row / (ringMeshRows - 1) - 0.5
  const curve = clamp(card.curveStrength ?? 0)
  if (curve < 0.001) {
    return {
      x: u * card.width,
      y: v * card.height,
    }
  }

  const bend = curve * 1.15
  const sweep = u * bend
  const edgeDepth = (
    (1 - Math.cos(sweep)) /
    Math.max(1e-4, 1 - Math.cos(bend * 0.5))
  )
  const sideBow = (1 - v * v * 4) * (card.ringSideBow ?? 0)
  return {
    x: card.width * (u * (1 - edgeDepth * 0.09) + sideBow),
    y: card.height * (v + edgeDepth * (card.ringEdgeLift ?? 0)),
  }
}

function ringMeshPoints(card) {
  const points = []
  for (let row = 0; row < ringMeshRows; row += 1) {
    for (let column = 0; column < ringMeshColumns; column += 1) {
      points.push(ringMeshPoint(card, column, row))
    }
  }
  return points
}

function curvedCardPath(
  points,
  offsetX = 0,
  offsetY = 0,
  targetContext = context,
) {
  const lastColumn = ringMeshColumns - 1
  const lastRow = ringMeshRows - 1
  const at = (column, row) => points[row * ringMeshColumns + column]
  const boundary = []
  for (let column = 0; column < ringMeshColumns; column += 1) {
    boundary.push(at(column, 0))
  }
  for (let row = 1; row < ringMeshRows; row += 1) {
    boundary.push(at(lastColumn, row))
  }
  for (let column = lastColumn - 1; column >= 0; column -= 1) {
    boundary.push(at(column, lastRow))
  }
  for (let row = lastRow - 1; row > 0; row -= 1) {
    boundary.push(at(0, row))
  }

  targetContext.beginPath()
  const first = boundary[0]
  const previous = boundary[boundary.length - 1]
  targetContext.moveTo(
    (previous.x + first.x) * 0.5 + offsetX,
    (previous.y + first.y) * 0.5 + offsetY,
  )
  for (let index = 0; index < boundary.length; index += 1) {
    const point = boundary[index]
    const next = boundary[(index + 1) % boundary.length]
    targetContext.quadraticCurveTo(
      point.x + offsetX,
      point.y + offsetY,
      (point.x + next.x) * 0.5 + offsetX,
      (point.y + next.y) * 0.5 + offsetY,
    )
  }
  targetContext.closePath()
}

function drawWarpedTriangle(
  image,
  source,
  destination,
  targetContext = context,
) {
  const [
    sourceX0,
    sourceY0,
    sourceX1,
    sourceY1,
    sourceX2,
    sourceY2,
  ] = source
  const [
    destinationX0,
    destinationY0,
    destinationX1,
    destinationY1,
    destinationX2,
    destinationY2,
  ] = destination
  const sourceVectorX1 = sourceX1 - sourceX0
  const sourceVectorY1 = sourceY1 - sourceY0
  const sourceVectorX2 = sourceX2 - sourceX0
  const sourceVectorY2 = sourceY2 - sourceY0
  const determinant =
    sourceVectorX1 * sourceVectorY2 - sourceVectorX2 * sourceVectorY1
  if (Math.abs(determinant) < 0.0001) return
  const destinationVectorX1 = destinationX1 - destinationX0
  const destinationVectorY1 = destinationY1 - destinationY0
  const destinationVectorX2 = destinationX2 - destinationX0
  const destinationVectorY2 = destinationY2 - destinationY0
  const scaleX =
    (destinationVectorX1 * sourceVectorY2 -
      destinationVectorX2 * sourceVectorY1) / determinant
  const shearY =
    (destinationVectorX2 * sourceVectorX1 -
      destinationVectorX1 * sourceVectorX2) / determinant
  const shearX =
    (destinationVectorY1 * sourceVectorY2 -
      destinationVectorY2 * sourceVectorY1) / determinant
  const scaleY =
    (destinationVectorY2 * sourceVectorX1 -
      destinationVectorY1 * sourceVectorX2) / determinant
  const offsetX =
    destinationX0 - scaleX * sourceX0 - shearY * sourceY0
  const offsetY =
    destinationY0 - shearX * sourceX0 - scaleY * sourceY0

  targetContext.save()
  targetContext.beginPath()
  targetContext.moveTo(destinationX0, destinationY0)
  targetContext.lineTo(destinationX1, destinationY1)
  targetContext.lineTo(destinationX2, destinationY2)
  targetContext.closePath()
  targetContext.clip()
  targetContext.transform(scaleX, shearX, shearY, scaleY, offsetX, offsetY)
  targetContext.drawImage(image, 0, 0)
  targetContext.restore()
}

function drawCurvedRingFace(card, points, targetContext = context) {
  const image = card.image
  const imageWidth = image.naturalWidth || image.width
  const imageHeight = image.naturalHeight || image.height
  const source = imageSourceRect(card, imageWidth, imageHeight)
  const sourceWidth = source.width / (ringMeshColumns - 1)
  const sourceHeight = source.height / (ringMeshRows - 1)

  for (let row = 0; row < ringMeshRows - 1; row += 1) {
    for (let column = 0; column < ringMeshColumns - 1; column += 1) {
      const topLeft = points[row * ringMeshColumns + column]
      const topRight = points[row * ringMeshColumns + column + 1]
      const bottomLeft = points[(row + 1) * ringMeshColumns + column]
      const bottomRight = points[(row + 1) * ringMeshColumns + column + 1]
      const sourceLeft = source.x + column * sourceWidth
      const sourceTop = source.y + row * sourceHeight
      const sourceRight = sourceLeft + sourceWidth
      const sourceBottom = sourceTop + sourceHeight

      drawWarpedTriangle(
        image,
        [sourceLeft, sourceTop, sourceRight, sourceTop, sourceRight, sourceBottom],
        [topLeft.x, topLeft.y, topRight.x, topRight.y, bottomRight.x, bottomRight.y],
        targetContext,
      )
      drawWarpedTriangle(
        image,
        [sourceLeft, sourceTop, sourceRight, sourceBottom, sourceLeft, sourceBottom],
        [topLeft.x, topLeft.y, bottomRight.x, bottomRight.y, bottomLeft.x, bottomLeft.y],
        targetContext,
      )
    }
  }
}

function prepareCurvedCardSprite(card) {
  const spriteWidth = ringCardSpriteWidth
  const spriteHeight = ringCardSpriteHeight
  const renderWidth = ringCardRenderWidth
  const renderHeight = ringCardRenderHeight
  const sprite = document.createElement('canvas')
  sprite.width = spriteWidth
  sprite.height = spriteHeight
  const spriteContext = sprite.getContext('2d')
  spriteContext.imageSmoothingEnabled = true
  spriteContext.imageSmoothingQuality = 'high'
  spriteContext.translate(spriteWidth * 0.5, spriteHeight * 0.5)

  const shapedCard = {
    ...card,
    width: renderWidth,
    height: renderHeight,
    curveStrength: 1,
    ringSideBow: Math.sin(card.ringAngle) * 0.05,
    ringEdgeLift: Math.cos(card.ringAngle) * 0.03,
  }
  const points = ringMeshPoints(shapedCard)

  spriteContext.save()
  spriteContext.globalAlpha = 0.78
  curvedCardPath(points, 10, 7, spriteContext)
  spriteContext.fillStyle = 'rgba(38, 34, 30, 0.62)'
  spriteContext.fill()
  spriteContext.restore()

  spriteContext.save()
  spriteContext.shadowColor = 'rgba(20, 18, 16, 0.28)'
  spriteContext.shadowBlur = 14
  spriteContext.shadowOffsetX = 2
  spriteContext.shadowOffsetY = 9
  curvedCardPath(points, 0, 0, spriteContext)
  spriteContext.fillStyle = 'rgba(245, 245, 247, 0.98)'
  spriteContext.fill()
  spriteContext.restore()

  spriteContext.save()
  curvedCardPath(points, 0, 0, spriteContext)
  spriteContext.clip()
  spriteContext.globalAlpha = 1
  drawCurvedRingFace(shapedCard, points, spriteContext)
  drawCurvedRingShade(shapedCard, spriteContext)
  spriteContext.restore()

  spriteContext.save()
  curvedCardPath(points, 0, 0, spriteContext)
  spriteContext.strokeStyle = 'rgba(255, 255, 255, 0.72)'
  spriteContext.lineWidth = 1.2
  spriteContext.stroke()
  spriteContext.restore()

  card.curvedImage = sprite
}

function drawCurvedRingShade(card, targetContext = context) {
  const strength = clamp(card.curveStrength ?? 0)
  if (strength < 0.01) return

  const direction = Math.sign(card.ringSideBow) || 1
  const shadow = targetContext.createLinearGradient(
    -card.width * 0.5 * direction,
    0,
    card.width * 0.5 * direction,
    0,
  )
  shadow.addColorStop(0, `rgba(23, 19, 17, ${0.17 * strength})`)
  shadow.addColorStop(0.42, `rgba(23, 19, 17, ${0.035 * strength})`)
  shadow.addColorStop(1, 'rgba(23, 19, 17, 0)')
  targetContext.save()
  targetContext.globalCompositeOperation = 'multiply'
  targetContext.fillStyle = shadow
  targetContext.fillRect(
    -card.width * 0.5,
    -card.height * 0.5,
    card.width,
    card.height,
  )
  targetContext.restore()
}

function drawSilkCard(card) {
  if (card.alpha < 0.008) return
  const image = card.image
  const imageWidth = image.naturalWidth || image.width
  const imageHeight = image.naturalHeight || image.height
  if (!imageWidth) return

  const source = imageSourceRect(card, imageWidth, imageHeight)

  context.save()
  context.translate(card.x, card.y)
  context.rotate(card.rotation * Math.PI / 180)
  context.scale(
    card.scaleX ?? card.scale,
    card.scaleY ?? card.scale,
  )
  context.transform(1, 0, card.ringShearX ?? 0, 1, 0, 0)
  const baseRadius = Math.max(
    1,
    Math.min(7, card.height * 0.045, card.width * 0.22),
  )
  const wallRadius = Math.min(
    4,
    card.height * 0.022,
    card.width * 0.04,
  )
  const radius = mix(baseRadius, wallRadius, card.wallAmount ?? 0)
  const curveStrength = clamp(card.curveStrength ?? 0)
  if (curveStrength > 0.01 && card.curvedImage) {
    const ringLift = card.ringAmount * (1 - card.unfoldAmount)
    if (ringLift > 0.01) {
      const scaleX = card.scaleX ?? card.scale
      const edgeDirection =
        Math.sign(card.ringEdgeX ?? card.ringSideBow ?? 1) || 1
      const edgeDistance =
        Math.min(6, Math.max(2, card.width * 0.025)) /
        Math.max(0.01, scaleX)
      context.save()
      context.globalAlpha = card.alpha * ringLift * 0.92
      context.scale(ringCardFaceScaleX, ringCardFaceScaleY)
      context.translate(
        edgeDirection * edgeDistance / ringCardFaceScaleX,
        0,
      )
      curvedCardPath(ringMeshPoints(card))
      context.fillStyle = 'rgba(16, 14, 12, 0.96)'
      context.fill()
      context.restore()
    }
    context.globalAlpha = card.alpha * curveStrength
    context.drawImage(
      card.curvedImage,
      -card.width * 0.5,
      -card.height * 0.5,
      card.width,
      card.height,
    )
    if (curveStrength < 0.995) {
      context.save()
      roundedRectPath(
        -card.width * 0.5,
        -card.height * 0.5,
        card.width,
        card.height,
        radius,
      )
      context.clip()
      context.globalAlpha = card.alpha * (1 - curveStrength)
      context.drawImage(
        image,
        source.x,
        source.y,
        source.width,
        source.height,
        -card.width * 0.5,
        -card.height * 0.5,
        card.width,
        card.height,
      )
      context.restore()
    }
    context.restore()
    return
  }
  if (card.wallAmount > 0.01) {
    context.save()
    context.globalAlpha = card.alpha * card.wallAmount * 0.55
    context.translate(6, 12)
    context.shadowColor = 'rgba(20, 18, 16, 0.3)'
    context.shadowBlur = 14
    context.shadowOffsetY = 4
    context.fillStyle = 'rgba(20, 18, 16, 0.14)'
    roundedRectPath(
      -card.width * 0.5,
      -card.height * 0.5,
      card.width,
      card.height,
      radius,
    )
    context.fill()
    context.restore()
  }
  const ringLift = card.ringAmount * (1 - card.unfoldAmount)
  if (ringLift > 0.01) {
    context.save()
    context.globalAlpha = card.alpha * ringLift
    context.translate(card.ringEdgeX ?? 0, card.ringEdgeY ?? 0)
    context.fillStyle = 'rgba(20, 18, 16, 0.21)'
    roundedRectPath(
      -card.width * 0.5,
      -card.height * 0.5,
      card.width,
      card.height,
      radius,
    )
    context.fill()
    context.restore()

    context.save()
    context.globalAlpha = card.alpha * ringLift * 0.55
    context.translate(
      (card.ringEdgeX ?? 0) * 0.35 + 1,
      3 + card.height * 0.006,
    )
    context.fillStyle = 'rgba(24, 20, 18, 0.18)'
    roundedRectPath(
      -card.width * 0.5,
      -card.height * 0.5,
      card.width,
      card.height,
      radius,
    )
    context.fill()
    context.restore()
  }
  context.globalAlpha = card.alpha
  roundedRectPath(
    -card.width * 0.5,
    -card.height * 0.5,
    card.width,
    card.height,
    radius,
  )
  context.clip()
  context.drawImage(
    image,
    source.x,
    source.y,
    source.width,
    source.height,
    -card.width * 0.5,
    -card.height * 0.5,
    card.width,
    card.height,
  )
  context.restore()
}

function layoutCards(progress, time, width, height, mobile) {
  return cards
    .map((card) => cardPosition(card, progress, time, width, height, mobile))
    .sort((left, right) => left.sortDepth - right.sortDepth || left.index - right.index)
}

function updateOverlay(progress) {
  const wallCopy = smootherstep((progress - 0.775) / 0.05)
  const copyExit = smootherstep((progress - 0.87) / 0.125)
  const wordmarkExit = smootherstep((progress - 0.62) / 0.1)
  stage.dataset.phase =
    progress < 0.055
      ? 'scatter'
      : progress < 0.61
        ? 'ring'
        : progress < 0.79
          ? 'unfold'
          : 'wall'
  stage.dataset.progress = clamp(progress).toFixed(4)
  stage.dataset.hold = wallHoldState
  wordmark.style.opacity = String(1 - wordmarkExit)
  leftTitle.style.opacity = String(1 - wordmarkExit)
  interactionHint.style.opacity = String(1 - wordmarkExit)
  nextCopy.style.setProperty('--copy-progress', wallCopy.toFixed(4))
  nextCopy.style.setProperty('--copy-exit', copyExit.toFixed(4))
  nextCopy.style.opacity = String(wallCopy * (1 - copyExit))
  nextCopy.style.transform =
    `translate3d(0, ${(1 - wallCopy) * 32 - copyExit * 118}px, 0)`
}

function currentScrollProgress() {
  if (!gallery) return 0
  const range = gallery.offsetHeight - window.innerHeight
  if (range <= 0) return 1
  return clamp(-gallery.getBoundingClientRect().top / range)
}

function wallHoldScrollPosition() {
  const range = Math.max(0, gallery.offsetHeight - window.innerHeight)
  const galleryTop = gallery.getBoundingClientRect().top + window.scrollY
  return galleryTop + range * wallHoldProgress
}

function setWallHoldState(nextState) {
  wallHoldState = nextState
  stage.dataset.hold = nextState
}

function clearWallHoldTimer() {
  window.clearTimeout(wallHoldTimer)
  wallHoldTimer = 0
}

function beginWallHold() {
  if (wallHoldState !== 'idle' || !inputHoldEnabled) return
  setWallHoldState('holding')
  wallHoldUntil = 0
  wallHoldScrollY = wallHoldScrollPosition()
  window.scrollTo(0, wallHoldScrollY)
  scheduleFrame()
}

function cancelWallHold() {
  clearWallHoldTimer()
  wallHoldUntil = 0
  setWallHoldState('idle')
}

function startWallHoldClock(timestamp) {
  if (
    wallHoldState !== 'holding' ||
    wallHoldUntil > 0 ||
    Math.abs(visualProgress - wallHoldProgress) > 0.004
  ) {
    return
  }
  wallHoldUntil = timestamp + wallHoldDuration
  clearWallHoldTimer()
  wallHoldTimer = window.setTimeout(() => {
    wallHoldTimer = 0
    if (wallHoldState === 'holding') setWallHoldState('armed')
  }, wallHoldDuration)
}

function resolveWallHold(rawProgress) {
  if (!inputHoldEnabled) return rawProgress

  if (wallHoldState === 'idle' && rawProgress >= wallHoldEnterProgress) {
    beginWallHold()
  }

  if (wallHoldState === 'holding') {
    if (rawProgress < wallHoldResetProgress) {
      cancelWallHold()
      return rawProgress
    }
    if (window.scrollY > wallHoldScrollY + 2) {
      window.scrollTo(0, wallHoldScrollY)
    }
    return Math.min(rawProgress, wallHoldProgress)
  }

  if (wallHoldState === 'armed') {
    if (rawProgress < wallHoldResetProgress) {
      cancelWallHold()
      return rawProgress
    }
    return Math.min(rawProgress, wallHoldProgress)
  }

  if (wallHoldState === 'released' && rawProgress < wallHoldResetProgress) {
    cancelWallHold()
  }
  return rawProgress
}

function renderFrame(timestamp = performance.now()) {
  frame = 0
  if (!gallery || (!context && !galleryWorker)) return

  const bounds = gallery.getBoundingClientRect()
  const width = window.innerWidth
  const height = window.innerHeight
  const range = gallery.offsetHeight - height
  const measuredProgress = range > 0 ? clamp(-bounds.top / range) : 1
  const rawProgress = resolveWallHold(measuredProgress)
  const rawScrollDelta = rawProgress - previousRawProgress
  previousRawProgress = rawProgress

  if (!progressInitialized || prefersReducedMotion) {
    targetProgress = rawProgress
    visualProgress = rawProgress
    progressVelocity = 0
    progressInitialized = true
    lastFrameTimestamp = timestamp
  } else {
    const elapsed = clamp((timestamp - lastFrameTimestamp) / 1000, 1 / 120, 1 / 30)
    lastFrameTimestamp = timestamp
    targetProgress = rawProgress
    const springAcceleration =
      (targetProgress - visualProgress) * 92 - progressVelocity * 13.5
    progressVelocity += springAcceleration * elapsed
    visualProgress = clamp(visualProgress + progressVelocity * elapsed)
    if (
      Math.abs(targetProgress - visualProgress) < 0.00015 &&
      Math.abs(progressVelocity) < 0.0007
    ) {
      visualProgress = targetProgress
      progressVelocity = 0
    }
  }

  const progress = visualProgress
  const progressSettled =
    Math.abs(targetProgress - visualProgress) < 0.00015 &&
    Math.abs(progressVelocity) < 0.0007

  startWallHoldClock(timestamp)

  const animationTime = prefersReducedMotion
    ? 3.6
    : Math.max(0, (timestamp - animationStartedAt) / 1000)
  const mobile = width <= 700
  updateRingSnapshot(
    progress,
    animationTime,
    width,
    height,
    mobile,
    rawScrollDelta,
  )
  const pixelWidth = Math.round(width * pixelRatio)
  const pixelHeight = Math.round(height * pixelRatio)

  updateOverlay(progress)
  if (galleryWorker) {
    galleryWorker.postMessage({
      type: 'frame',
      width,
      height,
      pixelRatio,
      progress,
      animationTime,
      mobile,
      ringRelease: ringReleaseAmount,
    })
    if (
      !progressSettled ||
      pointerActive ||
      performance.now() < interactionWakeUntil ||
      (progress < 0.7 && !prefersReducedMotion)
    ) {
      scheduleFrame()
    }
    return
  }

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.clearRect(0, 0, width, height)
  const wallClipAmount = smootherstep((progress - 0.72) / 0.14)
  context.save()
  if (wallClipAmount > 0.01) {
    context.beginPath()
      context.rect(0, 0, width * (mobile ? 0.99 : 0.54), height)
    context.clip()
  }
  layoutCards(progress, animationTime, width, height, mobile)
    .forEach((card) => drawSilkCard(card))
  context.restore()

  if (
    !progressSettled ||
    pointerActive ||
    performance.now() < interactionWakeUntil ||
    (progress < 0.7 && !prefersReducedMotion)
  ) {
    scheduleFrame()
  }
}

function resizeCanvas() {
  pixelRatio = Math.min(window.devicePixelRatio || 1, 3)
  scheduleFrame()
}

function handleScroll() {
  if (
    (wallHoldState === 'holding' || wallHoldState === 'armed') &&
    wallHoldScrollY > 0 &&
    window.scrollY > wallHoldScrollY + 2
  ) {
    window.scrollTo(0, wallHoldScrollY)
  }
  scheduleFrame()
  window.clearTimeout(handleScroll.tailTimer)
  handleScroll.tailTimer = window.setTimeout(() => {
    scheduleFrame()
  }, 80)
}

function handleWheel(event) {
  if (!wheelHoldEnabled || !gallery || event.deltaY === 0) return

  if (event.deltaY < 0) {
    if (wallHoldState === 'holding' || wallHoldState === 'armed') {
      cancelWallHold()
    }
    return
  }

  if (wallHoldState === 'holding') {
    event.preventDefault()
    return
  }

  if (wallHoldState === 'armed') {
    setWallHoldState('released')
    return
  }

  if (wallHoldState === 'released') return

  const range = Math.max(1, gallery.offsetHeight - window.innerHeight)
  const deltaScale =
    event.deltaMode === WheelEvent.DOM_DELTA_LINE
      ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
        ? window.innerHeight
        : 1
  const predictedProgress =
    currentScrollProgress() + event.deltaY * deltaScale / range
  if (predictedProgress >= wallHoldEnterProgress) {
    event.preventDefault()
    beginWallHold()
  }
}

function handleTouchStart(event) {
  if (!touchHoldEnabled || event.touches.length !== 1) return
  touchHoldStartY = event.touches[0].clientY
}

function handleTouchMove(event) {
  if (
    !touchHoldEnabled
    || !gallery
    || event.touches.length !== 1
    || touchHoldStartY === null
  ) {
    return
  }

  const nextY = event.touches[0].clientY
  const downwardScrollDistance = touchHoldStartY - nextY

  if (downwardScrollDistance < -8) {
    if (wallHoldState === 'holding' || wallHoldState === 'armed') {
      cancelWallHold()
    }
    return
  }

  if (wallHoldState === 'holding') {
    event.preventDefault()
    return
  }

  if (wallHoldState === 'armed' && downwardScrollDistance > 8) {
    setWallHoldState('released')
    touchHoldStartY = nextY
  }
}

function handleTouchEnd() {
  touchHoldStartY = null
}

function pointInsidePositionedCard(card, x, y) {
  const deltaX = x - card.x
  const deltaY = y - card.y
  const radians = -card.rotation * Math.PI / 180
  const cosine = Math.cos(radians)
  const sine = Math.sin(radians)
  const localX = deltaX * cosine - deltaY * sine
  const localY = deltaX * sine + deltaY * cosine
  const unshearedX = localX - (card.ringShearX ?? 0) * localY
  const displayWidth = card.width * (card.scaleX ?? card.scale ?? 1)
  const displayHeight = card.height * (card.scaleY ?? card.scale ?? 1)
  return (
    Math.abs(unshearedX) <= displayWidth * 0.5 &&
    Math.abs(localY) <= displayHeight * 0.5
  )
}

function openPreviewAt(clientX, clientY) {
  if (!canvas || previewImage.value) return
  const bounds = canvas.getBoundingClientRect()
  const x = clientX - bounds.left
  const y = clientY - bounds.top
  const width = window.innerWidth
  const height = window.innerHeight
  const mobile = width <= 700
  const wallClipAmount = smootherstep((visualProgress - 0.72) / 0.14)
  if (wallClipAmount > 0.01 && x > width * (mobile ? 0.99 : 0.54)) return

  const animationTime = prefersReducedMotion
    ? 3.6
    : Math.max(0, (performance.now() - animationStartedAt) / 1000)
  const positionedCards = layoutCards(
    visualProgress,
    animationTime,
    width,
    height,
    mobile,
  )

  for (let index = positionedCards.length - 1; index >= 0; index -= 1) {
    const card = positionedCards[index]
    if (card.alpha < 0.18) continue
    if (!pointInsidePositionedCard(card, x, y)) continue
    previewImage.value = {
      src: card.hdSrc,
      originalSrc: card.originalSrc,
      alt: `周杰伦歌曲影像 ${card.index + 1}`,
      originX: clientX,
      originY: clientY,
      key: `${card.index}-${performance.now()}`,
    }
    return
  }
}

function closePreview() {
  previewImage.value = null
}

function sendPointer(event, click = false, pressed = event.buttons > 0) {
  if (!galleryWorker) return
  const bounds = canvas.getBoundingClientRect()
  pointerActive = true
  interactionWakeUntil = performance.now() + 1600
  galleryWorker.postMessage({
    type: 'pointer',
    inside: true,
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
    pressed,
    click,
    at: Math.max(0, (performance.now() - animationStartedAt) / 1000),
  })
  scheduleFrame()
}

function handlePointerMove(event) {
  if (event.pointerType === 'touch') return
  sendPointer(event)
}

function handlePointerDown(event) {
  pointerDownState = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    at: performance.now(),
    pointerType: event.pointerType,
  }
  if (event.pointerType === 'touch') {
    return
  }

  canvas.setPointerCapture?.(event.pointerId)
  sendPointer(event, true, true)
}

function handlePointerUp(event) {
  const down = pointerDownState
  pointerDownState = null
  if (event.pointerType !== 'touch') {
    if (canvas.hasPointerCapture?.(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId)
    }
    sendPointer(event, false, false)
  }
  const distance = down
    ? Math.hypot(event.clientX - down.x, event.clientY - down.y)
    : Number.POSITIVE_INFINITY
  const elapsed = down ? performance.now() - down.at : Number.POSITIVE_INFINITY
  if (down?.id === event.pointerId && distance <= 8 && elapsed <= 650) {
    openPreviewAt(event.clientX, event.clientY)
  }
}

function handlePointerLeave() {
  pointerDownState = null
  pointerActive = false
  interactionWakeUntil = performance.now() + 1400
  if (galleryWorker) {
    galleryWorker.postMessage({
      type: 'pointer',
      inside: false,
      x: 0,
      y: 0,
      pressed: false,
      click: false,
      at: 0,
    })
  }
  scheduleFrame()
}

onMounted(() => {
  gallery = document.querySelector('.song-silk-gallery')
  stage = gallery.querySelector('.song-silk-gallery__stage')
  canvas = stage.querySelector('canvas')
  wordmark = stage.querySelector('.song-silk-gallery__wordmark')
  leftTitle = stage.querySelector('.song-silk-gallery__left-title')
  interactionHint = stage.querySelector('.song-silk-gallery__interaction-hint')
  nextCopy = stage.querySelector('.song-silk-gallery__next-copy')
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  wheelHoldEnabled = finePointer && !prefersReducedMotion
  touchHoldEnabled = !finePointer && !prefersReducedMotion
  inputHoldEnabled = wheelHoldEnabled || touchHoldEnabled
  animationStartedAt = performance.now()
  galleryReady = false

  if (canvas.transferControlToOffscreen) {
    const offscreen = canvas.transferControlToOffscreen()
    galleryWorker = new Worker(
      new URL('../workers/song-gallery.worker.js', import.meta.url),
      { type: 'module' },
    )
    galleryWorker.onmessage = (event) => {
      if (event.data?.type !== 'gallery-ready' || galleryReady) {
        return
      }

      galleryReady = true
      animationStartedAt = performance.now()
      scheduleFrame()
    }
    galleryWorker.postMessage({
      type: 'init',
      canvas: offscreen,
      imageSources: cards.map((card) => ({
        index: card.index,
        src: card.src,
      })),
      ambientCount,
      ringCount,
      ambientCycleDuration,
      ambientEmissionInterval,
      ambientFirstCycleEnd,
      wallCount,
      cards: cards.map((card) => ({
        index: card.index,
        ringAngle: card.ringAngle,
        ringOrder: card.ringOrder,
        ringEnabled: card.ringEnabled,
        ambientEnabled: card.ambientEnabled,
        ambientOrder: card.ambientOrder,
        introDelay: card.introDelay,
        flightAngle: card.flightAngle,
        flightRotation: card.flightRotation,
        flightStartX: card.flightStartX,
        flightStartY: card.flightStartY,
        flightDuration: card.flightDuration,
        warmupFlightDuration: card.warmupFlightDuration,
        steadyStartBase: card.steadyStartBase,
        gatherDelay: card.gatherDelay,
        wallEnabled: card.wallEnabled,
        wallOrder: card.wallOrder,
        wallPhase: card.wallPhase,
        wallRotation: card.wallRotation,
        hoverAmount: card.hoverAmount,
      })),
    }, [offscreen])
  } else {
    context = canvas.getContext('2d', { alpha: true, desynchronized: true })
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
  }

  resizeCanvas()
  if (!galleryWorker) {
    prepareGalleryCards(() => {
      galleryReady = true
      animationStartedAt = performance.now()
      scheduleFrame()
    })
  }
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('wheel', handleWheel, { passive: false })
  window.addEventListener('touchstart', handleTouchStart, { passive: true })
  window.addEventListener('touchmove', handleTouchMove, { passive: false })
  window.addEventListener('touchend', handleTouchEnd, { passive: true })
  window.addEventListener('touchcancel', handleTouchEnd, { passive: true })
  window.addEventListener('resize', resizeCanvas, { passive: true })
  canvas.addEventListener('pointerenter', handlePointerMove)
  canvas.addEventListener('pointermove', handlePointerMove)
  canvas.addEventListener('pointerdown', handlePointerDown)
  canvas.addEventListener('pointerup', handlePointerUp)
  canvas.addEventListener('pointercancel', handlePointerLeave)
  canvas.addEventListener('pointerleave', handlePointerLeave)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('wheel', handleWheel)
  window.removeEventListener('touchstart', handleTouchStart)
  window.removeEventListener('touchmove', handleTouchMove)
  window.removeEventListener('touchend', handleTouchEnd)
  window.removeEventListener('touchcancel', handleTouchEnd)
  window.removeEventListener('resize', resizeCanvas)
  window.clearTimeout(handleScroll.tailTimer)
  clearWallHoldTimer()
  canvas?.removeEventListener('pointerenter', handlePointerMove)
  canvas?.removeEventListener('pointermove', handlePointerMove)
  canvas?.removeEventListener('pointerdown', handlePointerDown)
  canvas?.removeEventListener('pointerup', handlePointerUp)
  canvas?.removeEventListener('pointercancel', handlePointerLeave)
  canvas?.removeEventListener('pointerleave', handlePointerLeave)
  if (frame) window.cancelAnimationFrame(frame)
  galleryWorker?.terminate()
})
</script>

<template>
  <section class="song-silk-gallery" aria-label="歌曲视觉画廊">
    <div class="song-silk-gallery__stage">
      <canvas aria-hidden="true"></canvas>
      <p
        class="song-silk-gallery__left-title"
        aria-label="听见旋律，看见故事"
      >
        <VariableProximity
          class="song-silk-gallery__left-title-line"
          label="听见旋律"
          :radius="210"
          :scale="1.075"
          :lift="0.035"
          idle-wave
          aria-hidden="true"
        />
        <VariableProximity
          class="song-silk-gallery__left-title-line song-silk-gallery__left-title-line--offset"
          label="看见故事"
          :radius="210"
          :scale="1.075"
          :lift="0.035"
          idle-wave
          aria-hidden="true"
        />
      </p>
      <p
        class="song-silk-gallery__interaction-hint"
        aria-label="喜欢哪张，点他。滑动滚轮，下面更精彩。"
      >
        <span class="song-silk-gallery__interaction-line">
          <VariableProximity
            label="喜欢哪张，"
            :radius="110"
            :scale="1.055"
            :lift="0.025"
            idle-wave
            aria-hidden="true"
          />
          <VariableProximity
            class="song-silk-gallery__interaction-highlight"
            label="点他"
            :radius="110"
            :scale="1.055"
            :lift="0.025"
            :from-weight="700"
            :to-weight="700"
            idle-wave
            aria-hidden="true"
          />
          <span aria-hidden="true">！</span>
        </span>
        <span
          class="song-silk-gallery__interaction-line song-silk-gallery__interaction-line--offset"
        >
          <VariableProximity
            class="song-silk-gallery__interaction-highlight"
            label="滑动滚轮"
            :radius="110"
            :scale="1.055"
            :lift="0.025"
            :from-weight="700"
            :to-weight="700"
            idle-wave
            aria-hidden="true"
          />
          <VariableProximity
            label="，下面更精彩"
            :radius="110"
            :scale="1.055"
            :lift="0.025"
            idle-wave
            aria-hidden="true"
          />
        </span>
      </p>
      <p
        class="song-silk-gallery__wordmark"
        aria-label="让旋律带我们重新走进那些发亮的瞬间"
      >
        <VariableProximity
          class="song-silk-gallery__wordmark-line song-silk-gallery__lead-text"
          label="让旋律带我们"
          :radius="210"
          :scale="1.075"
          :lift="0.035"
          idle-wave
          aria-hidden="true"
        />
        <span
          class="song-silk-gallery__wordmark-line song-silk-gallery__bracket"
          aria-hidden="true"
        >
          <span class="song-silk-gallery__parenthesis">（</span>
          <span class="song-silk-gallery__marquee-window">
            <span class="song-silk-gallery__marquee">
              <span>重新走进那些发亮的瞬间</span>
              <span>重新走进那些发亮的瞬间</span>
            </span>
          </span>
          <span class="song-silk-gallery__parenthesis">）</span>
        </span>
      </p>
      <div class="song-silk-gallery__next-copy">
        <strong>
          <i>从旋律里找回</i>
          <i>每一段故事</i>
        </strong>
        <p>沿着周杰伦的作品，重新听见那些熟悉的瞬间。</p>
      </div>
    </div>
    <HoloImagePreview
      v-if="previewImage"
      :key="previewImage.key"
      :src="previewImage.src"
      :original-src="previewImage.originalSrc"
      :alt="previewImage.alt"
      :origin-x="previewImage.originX"
      :origin-y="previewImage.originY"
      @close="closePreview"
    />
  </section>
</template>

<style scoped>
.song-silk-gallery {
  position: relative;
  width: 100vw;
  height: 460vh;
  margin-left: calc((100% - 100vw) / 2);
  background: #f5f5f7;
  color: #1d1d1f;
}

.song-silk-gallery__stage {
  position: sticky;
  top: 0;
  height: 100svh;
  overflow: hidden;
  isolation: isolate;
}

.song-silk-gallery__stage::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  background:
    radial-gradient(circle at 50% 48%, rgba(255, 255, 255, 0.86), transparent 42%),
    #f5f5f7;
  content: "";
}

.song-silk-gallery__stage canvas {
  position: absolute;
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: grab;
  pointer-events: auto;
  touch-action: pan-y;
}

.song-silk-gallery__stage canvas:active {
  cursor: grabbing;
}

.song-silk-gallery__left-title {
  position: absolute;
  z-index: 4;
  bottom: 9vh;
  left: 5vw;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.16em;
  margin: 0;
  color: #ffffff;
  font: 400 clamp(64px, 7.2vw, 138px)/0.84 var(--font-smiley);
  letter-spacing: -0.08em;
  mix-blend-mode: difference;
  pointer-events: none;
  white-space: nowrap;
  will-change: opacity;
}

.song-silk-gallery__left-title-line {
  display: block;
}

.song-silk-gallery__left-title-line--offset {
  transform: translateX(0.72em);
}

.song-silk-gallery__interaction-hint {
  position: absolute;
  z-index: 4;
  right: 5vw;
  bottom: 7vh;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.08em;
  margin: 0;
  color: #1d1d1f;
  font: 400 clamp(22px, 1.85vw, 34px)/0.96 var(--font-smiley);
  letter-spacing: -0.045em;
  mix-blend-mode: normal;
  pointer-events: none;
  text-shadow: 0 1px 6px rgba(255, 255, 255, 0.72);
  white-space: nowrap;
  will-change: opacity;
}

.song-silk-gallery__interaction-line {
  display: block;
}

.song-silk-gallery__interaction-line--offset {
  transform: translate(-1.1em, 0.58em);
}

.song-silk-gallery__interaction-highlight {
  color: #7c3aed;
  font-weight: 700;
  text-shadow: 0 1px 8px rgba(124, 58, 237, 0.22);
}

.song-silk-gallery__wordmark {
  position: absolute;
  z-index: 4;
  top: clamp(118px, 16vh, 188px);
  right: 5vw;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.34em;
  margin: 0;
  color: #ffffff;
  font: 400 clamp(64px, 7.2vw, 138px)/0.84 var(--font-smiley);
  letter-spacing: -0.08em;
  mix-blend-mode: difference;
  pointer-events: none;
  text-shadow: none;
  white-space: nowrap;
  will-change: opacity;
}

.song-silk-gallery__wordmark-line {
  display: block;
  white-space: nowrap;
}

.song-silk-gallery__lead-text {
  display: block;
}

.song-silk-gallery__bracket {
  display: flex;
  justify-content: flex-end;
  align-items: baseline;
  gap: 0.035em;
  color: rgba(255, 255, 255, 0.68);
  font-family: var(--font-smiley);
  font-weight: 400;
  font-size: 0.64em;
  letter-spacing: -0.055em;
  transform: translateX(0.72em);
}

.song-silk-gallery__parenthesis {
  font-size: 1.02em;
}

.song-silk-gallery__marquee-window {
  display: inline-block;
  width: clamp(260px, 25vw, 470px);
  overflow: hidden;
  vertical-align: bottom;
}

.song-silk-gallery__marquee {
  display: inline-flex;
  min-width: max-content;
  animation: song-silk-wordmark-scroll 8.5s linear infinite;
}

.song-silk-gallery__marquee > span {
  padding-right: 0.95em;
  white-space: nowrap;
}

.song-silk-gallery__next-copy {
  --copy-progress: 0;
  --copy-exit: 0;
  position: absolute;
  z-index: 2;
  top: 21.5%;
  right: 2.5vw;
  width: min(42vw, 640px);
  opacity: 0;
  pointer-events: none;
  filter: blur(calc(var(--copy-exit) * 1.2px));
  will-change: opacity, transform;
}

.song-silk-gallery__next-copy strong {
  display: block;
  margin: 0 0 32px;
  font: 500 clamp(64px, 6.4vw, 112px)/0.94 Arial, "Microsoft YaHei", sans-serif;
  letter-spacing: -0.072em;
}

.song-silk-gallery__next-copy i {
  display: block;
  font-style: normal;
  white-space: nowrap;
}

.song-silk-gallery__next-copy p {
  max-width: 390px;
  margin: 0;
  color: #6e6e73;
  font-size: 14px;
  line-height: 1.7;
}

.song-silk-gallery__next-copy::before {
  display: none;
}

@media (max-width: 900px) {
  .song-silk-gallery__wordmark {
    top: clamp(108px, 15vh, 150px);
    right: 4.5vw;
    font-size: clamp(52px, 7vw, 88px);
  }

  .song-silk-gallery__left-title {
    bottom: 12vh;
    left: 4.5vw;
    font-size: clamp(42px, 7vw, 72px);
  }

  .song-silk-gallery__interaction-hint {
    right: 4.5vw;
    bottom: 12vh;
    font-size: clamp(18px, 2.4vw, 25px);
  }

  .song-silk-gallery__marquee-window {
    width: clamp(220px, 27vw, 340px);
  }

  .song-silk-gallery__next-copy {
    right: 2.5vw;
    width: 47vw;
  }

  .song-silk-gallery__next-copy strong {
    font-size: clamp(46px, 6.8vw, 68px);
  }
}

@media (max-width: 700px) {
  .song-silk-gallery {
    height: 400vh;
  }

  .song-silk-gallery__wordmark {
    top: 88px;
    right: 20px;
    max-width: calc(100vw - 40px);
    font-size: clamp(32px, 8.8vw, 42px);
    line-height: 0.88;
    letter-spacing: -0.065em;
  }

  .song-silk-gallery__marquee-window {
    width: clamp(142px, 42vw, 184px);
  }

  .song-silk-gallery__bracket {
    transform: translateX(0.45em);
  }

  .song-silk-gallery__left-title {
    bottom: 17vh;
    left: 20px;
    max-width: calc(100vw - 40px);
    font-size: clamp(30px, 8.8vw, 42px);
    line-height: 0.88;
    letter-spacing: -0.065em;
  }

  .song-silk-gallery__interaction-hint {
    right: 20px;
    bottom: 8vh;
    max-width: calc(100vw - 40px);
    font-size: 16px;
    white-space: normal;
  }

  .song-silk-gallery__interaction-line--offset {
    transform: translate(-0.7em, 0.5em);
  }

  .song-silk-gallery__next-copy {
    color: #1d1d1f;
    top: auto;
    right: 20px;
    left: 20px;
    bottom: 10vh;
    width: auto;
    padding-left: 0;
    text-align: left;
  }

  .song-silk-gallery__next-copy::before {
    display: none;
  }

  .song-silk-gallery__next-copy strong {
    margin: 18px 0 22px;
    font-size: clamp(34px, 9.4vw, 46px);
    line-height: 0.96;
  }

  .song-silk-gallery__next-copy p {
    max-width: 310px;
    margin-left: 0;
    font-size: 12px;
    line-height: 1.55;
  }

}

@media (max-width: 420px) {
  .song-silk-gallery__stage::after {
    position: absolute;
    z-index: 3;
    inset: 0;
    background:
      linear-gradient(
        to bottom,
        rgba(245, 245, 247, 0.98) 0,
        rgba(245, 245, 247, 0.88) 10%,
        rgba(245, 245, 247, 0.26) 21%,
        transparent 31%
      );
    content: "";
    pointer-events: none;
  }

  .song-silk-gallery__wordmark,
  .song-silk-gallery__left-title,
  .song-silk-gallery__interaction-hint {
    color: #1d1d1f;
    mix-blend-mode: normal;
    text-shadow: none;
  }

  .song-silk-gallery__bracket {
    color: rgba(29, 29, 31, 0.62);
  }

  .song-silk-gallery__wordmark {
    top: 78px;
    right: 18px;
    max-width: calc(100vw - 36px);
  }

  .song-silk-gallery__left-title {
    bottom: 16vh;
    left: 18px;
    max-width: calc(100vw - 36px);
  }

  .song-silk-gallery__interaction-hint {
    right: 18px;
    bottom: 7vh;
    max-width: calc(100vw - 36px);
  }
}

@keyframes song-silk-wordmark-scroll {
  to {
    transform: translate3d(-50%, 0, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .song-silk-gallery {
    height: auto;
  }

  .song-silk-gallery__stage {
    position: relative;
    height: 100svh;
  }

  .song-silk-gallery__marquee {
    animation: none;
  }
}
</style>
