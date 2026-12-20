export const DEFAULT_ALBUM_THEME = Object.freeze({
  paper: '#f3f2ee',
  ink: '#111110',
  muted: '#73736f',
  accent: '#9d3128',
  soft: '#ead9d5',
  deep: '#100503',
  source: 'neutral',
})

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value))
}

function mixHex(from, to, amount) {
  const parse = (hex) => {
    const value = hex.replace('#', '')
    return [
      Number.parseInt(value.slice(0, 2), 16),
      Number.parseInt(value.slice(2, 4), 16),
      Number.parseInt(value.slice(4, 6), 16),
    ]
  }
  const start = parse(from)
  const end = parse(to)
  return `#${start
    .map((channel, index) =>
      Math.round(channel + (end[index] - channel) * amount)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

function rgbToHex(red, green, blue) {
  return `#${[red, green, blue]
    .map((channel) => Math.round(clamp(channel, 0, 255)).toString(16).padStart(2, '0'))
    .join('')}`
}

function rgbToHsl(red, green, blue) {
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const maximum = Math.max(r, g, b)
  const minimum = Math.min(r, g, b)
  const lightness = (maximum + minimum) / 2
  if (maximum === minimum) return [0, 0, lightness]
  const delta = maximum - minimum
  const saturation = lightness > 0.5
    ? delta / (2 - maximum - minimum)
    : delta / (maximum + minimum)
  let hue
  if (maximum === r) hue = (g - b) / delta + (g < b ? 6 : 0)
  else if (maximum === g) hue = (b - r) / delta + 2
  else hue = (r - g) / delta + 4
  return [hue / 6, saturation, lightness]
}

function hslToRgb(hue, saturation, lightness) {
  if (saturation === 0) {
    const value = Math.round(lightness * 255)
    return [value, value, value]
  }
  const q = lightness < 0.5
    ? lightness * (1 + saturation)
    : lightness + saturation - lightness * saturation
  const p = 2 * lightness - q
  const channel = (offset) => {
    let value = hue + offset
    if (value < 0) value += 1
    if (value > 1) value -= 1
    if (value < 1 / 6) return p + (q - p) * 6 * value
    if (value < 1 / 2) return q
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6
    return p
  }
  return [channel(1 / 3), channel(0), channel(-1 / 3)].map((value) =>
    Math.round(value * 255),
  )
}

function paletteFromColor(red, green, blue) {
  const [hue, rawSaturation, rawLightness] = rgbToHsl(red, green, blue)
  const saturation = clamp(rawSaturation * 1.18, 0.48, 0.78)
  const lightness = clamp(rawLightness, 0.34, 0.54)
  const accent = rgbToHex(...hslToRgb(hue, saturation, lightness))
  const paper = mixHex('#f5f5f2', accent, 0.075)
  const ink = mixHex('#0c0c0d', accent, 0.13)
  const muted = mixHex(ink, paper, 0.57)
  const soft = mixHex(paper, accent, 0.2)
  const deep = mixHex('#080809', accent, 0.25)

  return {
    paper,
    ink,
    muted,
    accent,
    soft,
    deep,
    source: 'cover',
  }
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = url
  })
}

function waitForMediaEvent(media, eventName, errorEvent = 'error') {
  return new Promise((resolve, reject) => {
    const handleSuccess = () => {
      media.removeEventListener(errorEvent, handleError)
      resolve()
    }
    const handleError = () => {
      media.removeEventListener(eventName, handleSuccess)
      reject(new Error(`无法读取视频画面：${eventName}`))
    }
    media.addEventListener(eventName, handleSuccess, { once: true })
    media.addEventListener(errorEvent, handleError, { once: true })
  })
}

function paletteFromImage(image, source) {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null
  context.drawImage(image, 0, 0, 32, 32)
  const pixels = context.getImageData(0, 0, 32, 32).data
  let totalWeight = 0
  let red = 0
  let green = 0
  let blue = 0

  for (let index = 0; index < pixels.length; index += 4) {
    const r = pixels[index]
    const g = pixels[index + 1]
    const b = pixels[index + 2]
    const maximum = Math.max(r, g, b)
    const minimum = Math.min(r, g, b)
    const saturation = maximum === 0 ? 0 : (maximum - minimum) / maximum
    const brightness = (r + g + b) / 765
    if (brightness < 0.08 || brightness > 0.94) continue
    const weight = 0.2 + saturation * 1.8 + (1 - Math.abs(brightness - 0.48))
    totalWeight += weight
    red += r * weight
    green += g * weight
    blue += b * weight
  }

  if (totalWeight < 1) return null
  return {
    ...paletteFromColor(
      red / totalWeight,
      green / totalWeight,
      blue / totalWeight,
    ),
    source,
  }
}

export async function extractAlbumTheme(coverUrl, signal) {
  if (!coverUrl || typeof document === 'undefined') return DEFAULT_ALBUM_THEME

  try {
    const image = await loadImage(coverUrl)
    if (signal?.aborted) return DEFAULT_ALBUM_THEME
    return paletteFromImage(image, 'cover') || DEFAULT_ALBUM_THEME
  } catch {
    return DEFAULT_ALBUM_THEME
  }
}

export async function extractAlbumThemeFromVideo(videoUrl, signal) {
  if (!videoUrl || typeof document === 'undefined') return null
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'

  try {
    video.src = videoUrl
    await waitForMediaEvent(video, 'loadeddata')
    if (signal?.aborted) return null
    if (Number.isFinite(video.duration) && video.duration > 0) {
      const targetTime = Math.min(
        1.5,
        Math.max(0.15, video.duration * 0.25),
      )
      const seeked = waitForMediaEvent(video, 'seeked')
      video.currentTime = targetTime
      await seeked
    }
    if (signal?.aborted) return null
    return paletteFromImage(video, 'video')
  } catch {
    return null
  } finally {
    video.removeAttribute('src')
    video.load()
  }
}
