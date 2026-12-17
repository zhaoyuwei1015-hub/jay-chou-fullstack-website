const PAPER = [243, 242, 238]

function clamp(value, minimum = 0, maximum = 1) {
  return Math.min(maximum, Math.max(minimum, value))
}

function smoothstep(start, end, value) {
  const progress = clamp((value - start) / Math.max(end - start, 0.0001))
  return progress * progress * (3 - 2 * progress)
}

function cellNoise(column, row) {
  let value =
    Math.imul(column + 17, 374761393)
    ^ Math.imul(row + 31, 668265263)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295
}

/**
 * 在正文纸面前沿绘制一层细密点阵。
 * 视频离开转场区前始终保持清晰，纸色只从下方正文边缘逐格生长。
 */
export function drawDissolveGrid(
  context,
  {
    width,
    height,
    progress,
    front,
    gridSize = 6,
  },
) {
  context.clearRect(0, 0, width, height)

  if (progress <= 0.002) {
    return
  }

  if (progress >= 0.995) {
    context.fillStyle = 'rgb(243, 242, 238)'
    context.fillRect(0, 0, width, height)
    return
  }

  const paperFront = clamp(
    Number.isFinite(front) ? front : height * (1 - progress),
    0,
    height,
  )
  const bandHeight = Math.max(
    gridSize * 14,
    Math.min(height * 0.2, width < 720 ? 132 : 210),
  )
  const top = Math.max(0, paperFront - bandHeight)
  const columns = Math.ceil(width / gridSize)
  const startRow = Math.max(0, Math.floor(top / gridSize) - 2)
  const endRow = Math.min(
    Math.ceil(height / gridSize),
    Math.ceil(paperFront / gridSize) + 2,
  )

  context.fillStyle = `rgb(${PAPER[0]}, ${PAPER[1]}, ${PAPER[2]})`
  context.beginPath()

  for (let row = startRow; row < endRow; row += 1) {
    const cellY = row * gridSize
    const centerY = cellY + gridSize / 2

    for (let column = 0; column < columns; column += 1) {
      const centerX = column * gridSize + gridSize / 2
      const wave =
        Math.sin(centerX * 0.014 + progress * 7.2) * 0.055
        + Math.sin(centerX * 0.041 - progress * 5.4) * 0.032
      const noise = (cellNoise(column, row) - 0.5) * 0.2
      const localFront = paperFront + (wave + noise) * bandHeight
      const distance = smoothstep(top, localFront, centerY)
      const coverage = smoothstep(0.02, 0.98, distance)

      if (coverage <= 0.015) {
        continue
      }

      const size = coverage >= 0.985
        ? gridSize
        : Math.max(1, Math.round(coverage * (gridSize - 1)))
      const inset = Math.floor((gridSize - size) / 2)
      context.rect(
        column * gridSize + inset,
        cellY + inset,
        size,
        size,
      )
    }
  }

  context.fill()
}
