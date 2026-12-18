let canvas
let context
let cards = []
let pointer = { inside: false, x: 0, y: 0, pressed: false }
let hoveredIndex = -1
let lastAnimationTime = 0
let ambientCount = 1
let ambientCycleDuration = 1
let ambientEmissionInterval = 1
let ambientFirstCycleEnd = 0
let ringCount = 1
let wallCount = 1
let pressedCardIndex = -1
const wallRowCount = 4

const meshColumns = 9
const meshRows = 9
const meshCellColumns = meshColumns - 1
const meshCellRows = meshRows - 1
const meshCount = meshColumns * meshRows
const elasticStates = new Map()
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
const maximumDisplayBitmapSize = 1024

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

async function loadCardImage({ index, src }) {
  const card = cards.find((item) => item.index === index)
  if (!card) {
    return
  }

  try {
    const response = await fetch(src)
    if (!response.ok) {
      return
    }

    const blob = await response.blob()
    const source = await createImageBitmap(blob)
    const largestEdge = Math.max(source.width, source.height)
    const scale = Math.min(1, maximumDisplayBitmapSize / largestEdge)
    const displayBitmap = scale < 1
      ? await createImageBitmap(blob, {
          resizeWidth: Math.max(1, Math.round(source.width * scale)),
          resizeHeight: Math.max(1, Math.round(source.height * scale)),
          resizeQuality: 'high',
        })
      : source

    if (displayBitmap !== source) {
      source.close()
    }

    card.image = displayBitmap
  } catch {
    // 单张原图加载失败时保留纸白背景，页面其他部分仍可正常使用。
  }
}

async function loadCardImages(imageSources) {
  const cardsByIndex = new Map(cards.map((card) => [card.index, card]))
  const orderedSources = [...imageSources].sort(
    (left, right) =>
      (cardsByIndex.get(left.index)?.ambientOrder ?? left.index) -
      (cardsByIndex.get(right.index)?.ambientOrder ?? right.index),
  )
  let nextSource = 0
  const loaderCount = Math.min(4, orderedSources.length)
  const readyTarget = Math.min(4, orderedSources.length)
  let completedCount = 0
  let readySent = false

  async function loadNext() {
    while (nextSource < orderedSources.length) {
      const source = orderedSources[nextSource]
      nextSource += 1
      await loadCardImage(source)
      completedCount += 1
      if (!readySent && completedCount >= readyTarget) {
        readySent = true
        self.postMessage({ type: 'gallery-ready' })
      }
    }
  }

  await Promise.all(
    Array.from({ length: loaderCount }, () => loadNext()),
  )
}

function applyRingSelection(selection) {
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
      ? selection.ringOffset + ringOrder / ringCount * Math.PI * 2
      : 0
    card.gatherDelay = ringEnabled
      ? 0.002 + ringOrder % 8 * 0.003
      : 0.002 + card.ambientOrder % 8 * 0.003
    card.wallEnabled = wallOrder !== undefined
    card.wallOrder = wallOrder ?? 0
    card.wallPhase = selection.wallPhase ?? 0
    card.gatherSource = null
  })
  elasticStates.clear()
  hoveredIndex = -1
  pressedCardIndex = -1
}

function clearRingSelection() {
  cards.forEach((card) => {
    card.ringEnabled = false
    card.ringOrder = 0
    card.ringAngle = 0
    card.wallEnabled = false
    card.wallOrder = 0
    card.wallPhase = 0
    card.gatherSource = null
  })
  elasticStates.clear()
  hoveredIndex = -1
  pressedCardIndex = -1
}

function reanchorRingSources(message) {
  const { time, width, height, mobile } = message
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
}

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

function layoutCard(card, progress, time, width, height, mobile, ringRelease) {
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
    ringRelease <= 0
      ? 0
      : smoothstep(
        (ringRelease - releaseStagger) /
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
  const ringRadius = ringCount * (ringCardWidth + ringGap) / (Math.PI * 2)
  const ringSpin = progress * 0.62 + time * Math.PI * 2 / ringStyle.speed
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
    fringeStrength: 0,
    sortDepth: mix(
      mix(
        mix(
          ambient.ambientDepth ?? 0,
          0.12 + (ringCos + 1) * 0.44,
          ringAmount,
        ),
        rowProgress,
        unfoldAmount,
      ),
      rowProgress,
      wallAmount,
    ),
  }
}

function pointerInCard(card, x, y) {
  const deltaX = x - card.x
  const deltaY = y - card.y
  const radians = -card.rotation * Math.PI / 180
  const cosine = Math.cos(radians)
  const sine = Math.sin(radians)
  const localX = deltaX * cosine - deltaY * sine
  const localY = deltaX * sine + deltaY * cosine
  const shearX = card.ringShearX ?? 0
  const unshearedX = localX - shearX * localY
  const displayWidth = card.width * (card.scaleX ?? card.scale)
  const displayHeight = card.height * (card.scaleY ?? card.scale)
  const inside =
    Math.abs(unshearedX) <= displayWidth * 0.5 &&
    Math.abs(localY) <= displayHeight * 0.5
  return {
    inside,
    x: clamp(unshearedX / Math.max(1, displayWidth * 0.5), -1, 1),
    y: clamp(localY / Math.max(1, displayHeight * 0.5), -1, 1),
  }
}

function imageSourceRect(card) {
  const sourceWidth = card.image.width / card.atlasColumns
  const sourceHeight = card.image.height / card.atlasRows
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

function roundedRectPath(x, y, width, height, radius) {
  const right = x + width
  const bottom = y + height
  context.beginPath()
  context.moveTo(x + radius, y)
  context.lineTo(right - radius, y)
  context.quadraticCurveTo(right, y, right, y + radius)
  context.lineTo(right, bottom - radius)
  context.quadraticCurveTo(right, bottom, right - radius, bottom)
  context.lineTo(x + radius, bottom)
  context.quadraticCurveTo(x, bottom, x, bottom - radius)
  context.lineTo(x, y + radius)
  context.quadraticCurveTo(x, y, x + radius, y)
  context.closePath()
}

function createElasticState() {
  const count = meshCount
  const restX = new Float32Array(count)
  const restY = new Float32Array(count)
  const x = new Float32Array(count)
  const y = new Float32Array(count)
  const vx = new Float32Array(count)
  const vy = new Float32Array(count)
  const dent = new Float32Array(count)
  const dentV = new Float32Array(count)
  const grip = new Float32Array(count)
  const gripX = new Float32Array(count)
  const gripY = new Float32Array(count)
  const neighbors = new Int16Array(count * 8)
  const neighborWeights = new Float32Array(count * 8)

  for (let row = 0; row < meshRows; row += 1) {
    for (let column = 0; column < meshColumns; column += 1) {
      const index = row * meshColumns + column
      const restPositionX = column / meshCellColumns - 0.5
      const restPositionY = row / meshCellRows - 0.5
      restX[index] = restPositionX
      restY[index] = restPositionY
      x[index] = restPositionX
      y[index] = restPositionY
      gripX[index] = restPositionX
      gripY[index] = restPositionY

      let neighborSlot = 0
      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) continue
          const neighborColumn = column + offsetX
          const neighborRow = row + offsetY
          const valid =
            neighborColumn >= 0 &&
            neighborColumn < meshColumns &&
            neighborRow >= 0 &&
            neighborRow < meshRows
          neighbors[index * 8 + neighborSlot] = valid
            ? neighborRow * meshColumns + neighborColumn
            : -1
          neighborWeights[index * 8 + neighborSlot] =
            offsetX === 0 || offsetY === 0 ? 1 : 0.5
          neighborSlot += 1
        }
      }
    }
  }

  return {
    active: false,
    dragging: false,
    power: 0,
    energy: 0,
    hoverX: 0,
    hoverY: 0,
    hoverVX: 0,
    hoverVY: 0,
    downX: 0,
    downY: 0,
    downAt: 0,
    dragX: 0,
    dragY: 0,
    restX,
    restY,
    x,
    y,
    vx,
    vy,
    dent,
    dentV,
    grip,
    gripX,
    gripY,
    neighbors,
    neighborWeights,
  }
}

function elasticStateFor(cardIndex) {
  if (!elasticStates.has(cardIndex)) {
    elasticStates.set(cardIndex, createElasticState())
  }
  return elasticStates.get(cardIndex)
}

function settleElasticState(state) {
  state.active = false
  state.dragging = false
  state.power = 0
  state.energy = 0
  state.hoverVX = 0
  state.hoverVY = 0
  state.dragX = 0
  state.dragY = 0
  state.vx.fill(0)
  state.vy.fill(0)
  state.dent.fill(0)
  state.dentV.fill(0)
  state.grip.fill(0)
  state.x.set(state.restX)
  state.y.set(state.restY)
}

function grabElasticState(state, pointerState, at) {
  const pointerX = pointerState.x * 0.5
  const pointerY = pointerState.y * 0.5
  const grabRadius = 0.2
  const inverseRadius = 1 / (2 * grabRadius * grabRadius)
  let total = 0

  state.active = true
  state.dragging = true
  state.downX = pointerX
  state.downY = pointerY
  state.downAt = at
  state.dragX = 0
  state.dragY = 0
  state.hoverX = pointerX
  state.hoverY = pointerY

  for (let index = 0; index < meshCount; index += 1) {
    const deltaX = state.x[index] - pointerX
    const deltaY = state.y[index] - pointerY
    const weight = Math.exp(
      -(deltaX * deltaX + deltaY * deltaY) * inverseRadius,
    )
    state.grip[index] = weight > 0.035 ? weight : 0
    state.gripX[index] = state.x[index]
    state.gripY[index] = state.y[index]
    total += state.grip[index]
  }
  state.dragging = total > 0
}

function releaseElasticState(state, pointerState, at) {
  if (!state.dragging) {
    state.dragging = false
    return
  }

  const moved = Math.hypot(
    pointerState.x * 0.5 - state.downX,
    pointerState.y * 0.5 - state.downY,
  )
  const quick = at - state.downAt < 0.26
  state.grip.fill(0)
  state.dragging = false
  state.dragX = 0
  state.dragY = 0

  if (quick && moved < 0.055) {
    const pointerX = pointerState.x * 0.5
    const pointerY = pointerState.y * 0.5
    const pokeRadius = 0.24
    const inverseRadius = 1 / (2 * pokeRadius * pokeRadius)
    for (let index = 0; index < meshCount; index += 1) {
      const deltaX = state.x[index] - pointerX
      const deltaY = state.y[index] - pointerY
      const falloff = Math.exp(
        -(deltaX * deltaX + deltaY * deltaY) * inverseRadius,
      )
      state.dentV[index] += 11 * falloff
      state.vx[index] += deltaX * 5.5 * falloff
      state.vy[index] += deltaY * 5.5 * falloff
    }
  }
}

function updateElasticState(state, pointerState, elapsed) {
  if (!state.active) return

  const pointerX = pointerState ? pointerState.x * 0.5 : state.hoverX
  const pointerY = pointerState ? pointerState.y * 0.5 : state.hoverY
  if (pointerState) {
    const nextVelocityX = (pointerX - state.hoverX) / Math.max(elapsed, 0.001)
    const nextVelocityY = (pointerY - state.hoverY) / Math.max(elapsed, 0.001)
    const velocityBlend = 1 - Math.exp(-elapsed / 0.045)
    state.hoverVX += (nextVelocityX - state.hoverVX) * velocityBlend
    state.hoverVY += (nextVelocityY - state.hoverVY) * velocityBlend
    state.hoverX = pointerX
    state.hoverY = pointerY
  }

  const goal = pointerState || state.dragging ? 1 : 0
  const response = pointerState || state.dragging ? 0.075 : 0.2
  state.power += (goal - state.power) * (1 - Math.exp(-elapsed / response))

  if (state.dragging && pointerState) {
    state.dragX = pointerX - state.downX
    state.dragY = pointerY - state.downY
    const length = Math.hypot(state.dragX, state.dragY)
    const limit = 0.16
    const eased = length > 0
      ? limit * Math.tanh(length / limit) / length
      : 0
    state.dragX *= eased
    state.dragY *= eased
    for (let index = 0; index < meshCount; index += 1) {
      state.gripX[index] = state.restX[index] + state.dragX
      state.gripY[index] = state.restY[index] + state.dragY
    }
  }

  const anchor = 118
  const anchorDamping = 9.2
  const coupling = 54
  const dentAnchor = 108
  const dentDamping = 10.5
  const dentCoupling = 32
  const pressPower = state.power * (state.dragging ? 1.75 : 1.25)
  const pressRadius = state.dragging ? 0.22 : 0.205
  const inversePressRadius = 1 / (2 * pressRadius * pressRadius)
  const brush = state.dragging ? 0 : 0.0065
  let energy = 0

  for (let index = 0; index < meshCount; index += 1) {
    const displacementX = state.x[index] - state.restX[index]
    const displacementY = state.y[index] - state.restY[index]
    let accelerationX =
      -anchor * displacementX - anchorDamping * state.vx[index]
    let accelerationY =
      -anchor * displacementY - anchorDamping * state.vy[index]
    let dentAcceleration =
      -dentAnchor * state.dent[index] - dentDamping * state.dentV[index]
    const neighborBase = index * 8

    for (let slot = 0; slot < 8; slot += 1) {
      const neighbor = state.neighbors[neighborBase + slot]
      if (neighbor < 0) continue
      const weight = state.neighborWeights[neighborBase + slot]
      accelerationX += coupling * weight * (
        state.x[neighbor] - state.restX[neighbor] - displacementX
      )
      accelerationY += coupling * weight * (
        state.y[neighbor] - state.restY[neighbor] - displacementY
      )
      dentAcceleration += dentCoupling * weight * (
        state.dent[neighbor] - state.dent[index]
      )
    }

    if (pressPower > 0.001) {
      const deltaX = state.x[index] - state.hoverX
      const deltaY = state.y[index] - state.hoverY
      const falloff = Math.exp(
        -(deltaX * deltaX + deltaY * deltaY) * inversePressRadius,
      )
      dentAcceleration += dentAnchor * 4.8 * pressPower * falloff
      accelerationX += (
        anchor * 0.46 * deltaX + brush * state.hoverVX
      ) * pressPower * falloff
      accelerationY += (
        anchor * 0.46 * deltaY + brush * state.hoverVY
      ) * pressPower * falloff
    }

    if (state.grip[index] > 0) {
      accelerationX += state.grip[index] * (
        620 * (state.gripX[index] - state.x[index]) -
        34 * state.vx[index]
      )
      accelerationY += state.grip[index] * (
        620 * (state.gripY[index] - state.y[index]) -
        34 * state.vy[index]
      )
    }

    state.vx[index] += accelerationX * elapsed
    state.vy[index] += accelerationY * elapsed
    state.dentV[index] += dentAcceleration * elapsed
    state.x[index] += state.vx[index] * elapsed
    state.y[index] += state.vy[index] * elapsed
    state.dent[index] = clamp(
      state.dent[index] + state.dentV[index] * elapsed,
      -0.6,
      0.85,
    )
    energy +=
      Math.abs(state.vx[index]) +
      Math.abs(state.vy[index]) +
      Math.abs(state.dentV[index]) * 0.045
  }

  state.energy = energy / meshCount
  if (state.power < 0.002 && state.energy < 0.0018 && !state.dragging) {
    settleElasticState(state)
  }
}

function drawElasticTriangle(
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

function drawElasticMesh(card, state) {
  const image = card.image
  const source = imageSourceRect(card)
  const sourceWidth = source.width / meshCellColumns
  const sourceHeight = source.height / meshCellRows

  for (let row = 0; row < meshCellRows; row += 1) {
    for (let column = 0; column < meshCellColumns; column += 1) {
      const topLeft = row * meshColumns + column
      const topRight = topLeft + 1
      const bottomLeft = topLeft + meshColumns
      const bottomRight = bottomLeft + 1
      const topLeftX = state.x[topLeft] * card.width
      const topLeftY = state.y[topLeft] * card.height
      const topRightX = state.x[topRight] * card.width
      const topRightY = state.y[topRight] * card.height
      const bottomLeftX = state.x[bottomLeft] * card.width
      const bottomLeftY = state.y[bottomLeft] * card.height
      const bottomRightX = state.x[bottomRight] * card.width
      const bottomRightY = state.y[bottomRight] * card.height
      const sourceLeft = source.x + column * sourceWidth
      const sourceTop = source.y + row * sourceHeight
      const sourceRight = sourceLeft + sourceWidth
      const sourceBottom = sourceTop + sourceHeight

      drawElasticTriangle(
        image,
        [sourceLeft, sourceTop, sourceRight, sourceTop, sourceRight, sourceBottom],
        [topLeftX, topLeftY, topRightX, topRightY, bottomRightX, bottomRightY],
      )
      drawElasticTriangle(
        image,
        [sourceLeft, sourceTop, sourceRight, sourceBottom, sourceLeft, sourceBottom],
        [topLeftX, topLeftY, bottomRightX, bottomRightY, bottomLeftX, bottomLeftY],
      )
    }
  }
}

function drawElasticShade(card, state) {
  const x = state.hoverX * card.width
  const y = state.hoverY * card.height
  const pressDepth = clamp(
    state.power * (state.dragging ? 1.5 : 1.12) + state.energy * 3,
  )
  const radius = card.width * mix(0.2, 0.52, pressDepth)
  const dent = context.createRadialGradient(x, y, 0, x, y, radius)
  dent.addColorStop(0, `rgba(18, 14, 12, ${0.27 * pressDepth})`)
  dent.addColorStop(0.34, `rgba(18, 14, 12, ${0.1 * pressDepth})`)
  dent.addColorStop(1, 'rgba(18, 14, 12, 0)')
  context.globalCompositeOperation = 'multiply'
  context.globalAlpha = card.alpha
  context.fillStyle = dent
  context.fillRect(
    -card.width * 0.5,
    -card.height * 0.5,
    card.width,
    card.height,
  )

  const lift = clamp(state.energy * 15)
  if (lift > 0.01) {
    const highlight = context.createRadialGradient(
      x - card.width * 0.035,
      y - card.height * 0.025,
      0,
      x,
      y,
      radius * 1.15,
    )
    highlight.addColorStop(0, `rgba(255, 255, 255, ${0.26 * lift})`)
    highlight.addColorStop(0.52, `rgba(255, 255, 255, ${0.08 * lift})`)
    highlight.addColorStop(1, 'rgba(255, 255, 255, 0)')
    context.globalCompositeOperation = 'screen'
    context.fillStyle = highlight
    context.fillRect(
      -card.width * 0.5,
      -card.height * 0.5,
      card.width,
      card.height,
    )
  }
  context.globalCompositeOperation = 'source-over'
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

function drawCurvedRingLift(card, points) {
  const amount = card.ringAmount * (1 - card.unfoldAmount)
  if (amount < 0.01) return

  context.save()
  context.globalAlpha = card.alpha * amount
  curvedCardPath(points, card.ringEdgeX ?? 0, card.ringEdgeY ?? 0)
  context.fillStyle = 'rgba(20, 18, 16, 0.22)'
  context.fill()
  context.restore()

  context.save()
  context.globalAlpha = card.alpha * amount * 0.58
  curvedCardPath(
    points,
    (card.ringEdgeX ?? 0) * 0.35 + 1,
    3 + card.height * 0.006,
  )
  context.fillStyle = 'rgba(24, 20, 18, 0.18)'
  context.fill()
  context.restore()
}

function drawCurvedRingFace(card, points, targetContext = context) {
  const source = imageSourceRect(card)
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

      drawElasticTriangle(
        card.image,
        [sourceLeft, sourceTop, sourceRight, sourceTop, sourceRight, sourceBottom],
        [topLeft.x, topLeft.y, topRight.x, topRight.y, bottomRight.x, bottomRight.y],
        targetContext,
      )
      drawElasticTriangle(
        card.image,
        [sourceLeft, sourceTop, sourceRight, sourceBottom, sourceLeft, sourceBottom],
        [topLeft.x, topLeft.y, bottomRight.x, bottomRight.y, bottomLeft.x, bottomLeft.y],
        targetContext,
      )
    }
  }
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

function prepareCurvedCard(card) {
  const spriteWidth = ringCardSpriteWidth
  const spriteHeight = ringCardSpriteHeight
  const renderWidth = ringCardRenderWidth
  const renderHeight = ringCardRenderHeight
  const sprite = new OffscreenCanvas(spriteWidth, spriteHeight)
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

function drawRingLift(card, radius) {
  const amount = card.ringAmount * (1 - card.unfoldAmount)
  if (amount < 0.01) return

  context.save()
  context.globalAlpha = card.alpha * amount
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
  context.globalAlpha = card.alpha * amount * 0.55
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

function drawCard(card, pointerState) {
  if (card.alpha < 0.008 || !card.image) return

  const elasticState = elasticStates.get(card.index)
  const interactive = Boolean(elasticState?.active)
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
  const pointerTilt = pointerState && elasticState
    ? (
      elasticState.hoverX * 4.8 +
      elasticState.hoverY * 2.2
    ) * elasticState.power
    : 0
  const pressAmount = elasticState?.power ?? 0
  const magneticX = pointerState && elasticState
    ? elasticState.hoverX * 8 * elasticState.power
    : 0
  const magneticY = pointerState && elasticState
    ? elasticState.hoverY * 6 * elasticState.power
    : 0
  const hoverScaleX = 1 + pressAmount * 0.07
  const hoverScaleY = 1 + pressAmount * 0.045

  context.save()
  context.translate(card.x + magneticX, card.y + magneticY)
  context.rotate((card.rotation + pointerTilt) * Math.PI / 180)
  context.scale(
    (card.scaleX ?? card.scale) * hoverScaleX,
    (card.scaleY ?? card.scale) * hoverScaleY,
  )
  context.transform(1, 0, card.ringShearX ?? 0, 1, 0, 0)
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
      const source = imageSourceRect(card)
      context.drawImage(
        card.image,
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
    context.save()
    const points = ringMeshPoints(card)
    curvedCardPath(points)
    context.clip()
    if (interactive) {
      context.globalAlpha = card.alpha
      drawElasticShade(card, elasticState)
    }
    context.restore()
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
  drawRingLift(card, radius)
  roundedRectPath(
    -card.width * 0.5,
    -card.height * 0.5,
    card.width,
    card.height,
    radius,
  )
  context.clip()

  if (interactive) {
    context.globalAlpha = card.alpha
    drawElasticMesh(card, elasticState)
    drawElasticShade(card, elasticState)
  } else {
    context.globalAlpha = card.alpha
    const source = imageSourceRect(card)
    context.drawImage(
      card.image,
      source.x,
      source.y,
      source.width,
      source.height,
      -card.width * 0.5,
      -card.height * 0.5,
      card.width,
      card.height,
    )
  }
  context.restore()
}

// 每帧从最上层卡片开始检测指针，新生图片在中央渐入时拥有最高绘制层级。
function updateHover(positionedCards, time) {
  const elapsed = clamp(time - lastAnimationTime, 0, 0.05)
  lastAnimationTime = time
  let nextHoveredIndex = -1
  let nextPointerState = null

  if (pointer.pressed && pressedCardIndex >= 0) {
    const activeCard = positionedCards.find(
      (card) => card.index === pressedCardIndex,
    )
    if (activeCard) {
      nextHoveredIndex = pressedCardIndex
      nextPointerState = pointerInCard(activeCard, pointer.x, pointer.y)
    }
  } else if (pointer.inside) {
    for (const card of positionedCards) {
      const state = pointerInCard(card, pointer.x, pointer.y)
      if (state.inside) {
        nextHoveredIndex = card.index
        nextPointerState = state
      }
    }
  }
  if (nextPointerState) nextPointerState.pressed = pointer.pressed

  if (pointer.justPressed && nextHoveredIndex >= 0 && nextPointerState) {
    pressedCardIndex = nextHoveredIndex
    const state = elasticStateFor(pressedCardIndex)
    grabElasticState(state, nextPointerState, pointer.at)
  }

  if (pointer.justReleased && pressedCardIndex >= 0) {
    const pressedCard = positionedCards.find(
      (card) => card.index === pressedCardIndex,
    )
    if (pressedCard) {
      const releasePointer =
        nextPointerState ??
        pointerInCard(pressedCard, pointer.x, pointer.y)
      releaseElasticState(
        elasticStateFor(pressedCardIndex),
        releasePointer,
        pointer.at,
      )
    }
    pressedCardIndex = -1
  }

  positionedCards.forEach((card) => {
    const isHovered = card.index === nextHoveredIndex
    let state = elasticStates.get(card.index)
    if (!state && isHovered) {
      state = elasticStateFor(card.index)
    }
    if (state) {
      if (isHovered && nextPointerState) state.active = true
      updateElasticState(
        state,
        isHovered ? nextPointerState : null,
        elapsed,
      )
    }
  })

  const blend = 1 - Math.exp(-elapsed * 18)
  cards.forEach((card) => {
    const target = card.index === nextHoveredIndex ? 1 : 0
    card.hoverAmount = mix(card.hoverAmount, target, blend)
  })
  hoveredIndex = nextHoveredIndex
  pointer.justPressed = false
  pointer.justReleased = false
  return nextPointerState
}

function render(message) {
  const {
    width,
    height,
    pixelRatio,
    progress,
    animationTime,
    mobile,
    ringRelease,
  } = message
  const pixelWidth = Math.round(width * pixelRatio)
  const pixelHeight = Math.round(height * pixelRatio)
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
  const positionedCards = cards
    .map((card) =>
      layoutCard(
        card,
        progress,
        animationTime,
        width,
        height,
        mobile,
        ringRelease,
      ))
    .sort(
      (left, right) =>
        left.sortDepth + left.hoverAmount * 2 -
          (right.sortDepth + right.hoverAmount * 2) ||
        left.index - right.index,
    )
  const pointerState = updateHover(positionedCards, animationTime)
  positionedCards.forEach((card) => {
    drawCard(
      card,
      card.index === hoveredIndex ? pointerState : null,
    )
  })
  context.restore()
}

self.onmessage = (event) => {
  const message = event.data
  if (message.type === 'init') {
    canvas = message.canvas
    context = canvas.getContext('2d', { alpha: true, desynchronized: true })
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    cards = message.cards.map((card) => ({
      ...card,
      atlasColumns: card.atlasColumns ?? 1,
      atlasRows: card.atlasRows ?? 1,
      atlasColumn: card.atlasColumn ?? 0,
      atlasRow: card.atlasRow ?? 0,
    }))
    ambientCount = Math.max(1, message.ambientCount)
    ringCount = Math.max(1, message.ringCount)
    ambientCycleDuration = Math.max(0.1, message.ambientCycleDuration)
    ambientEmissionInterval = Math.max(0.01, message.ambientEmissionInterval)
    ambientFirstCycleEnd = Math.max(0, message.ambientFirstCycleEnd)
    wallCount = Math.max(1, message.wallCount)
    void loadCardImages(message.imageSources)
  } else if (message.type === 'ring-selection') {
    applyRingSelection(message)
  } else if (message.type === 'ring-clear') {
    clearRingSelection()
  } else if (message.type === 'ring-reanchor') {
    reanchorRingSources(message)
  } else if (message.type === 'pointer') {
    const wasPressed = pointer.pressed
    const pressed = Boolean(message.pressed)
    pointer = {
      inside: Boolean(message.inside),
      x: Number(message.x) || 0,
      y: Number(message.y) || 0,
      pressed,
      justPressed: Boolean(message.click) && !wasPressed,
      justReleased: wasPressed && !pressed,
      at: Number(message.at) || 0,
    }
  } else if (message.type === 'frame' && context) {
    render(message)
  }
}
