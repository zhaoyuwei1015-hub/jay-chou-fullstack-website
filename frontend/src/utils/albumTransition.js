import { reactive } from 'vue'

export const albumTransitionState = reactive({
  visible: false,
  phase: 'idle',
  album: null,
  offsetX: 0,
  offsetY: 0,
  startScale: 0.2,
  targetScale: 2.4,
})

let coverTimer = null
let hideTimer = null
let releaseCover = null

const reducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

export function beginAlbumTransition(album, sourceRect) {
  clearAlbumTransitionTimers()

  if (reducedMotion()) {
    return Promise.resolve()
  }

  const discBaseSize = Math.min(window.innerWidth * 0.46, window.innerHeight * 0.52, 620)
  albumTransitionState.album = {
    title: album.title,
    artworkUrl: album.artworkUrl,
  }
  albumTransitionState.offsetX =
    sourceRect.left + sourceRect.width / 2 - window.innerWidth / 2
  albumTransitionState.offsetY =
    sourceRect.top + sourceRect.height / 2 - window.innerHeight / 2
  albumTransitionState.startScale = Math.min(
    1.15,
    Math.max(0.12, sourceRect.width / discBaseSize),
  )
  albumTransitionState.targetScale =
    (Math.max(window.innerWidth, window.innerHeight) / discBaseSize) * 1.22
  albumTransitionState.phase = 'cover'
  albumTransitionState.visible = true

  return new Promise((resolve) => {
    releaseCover = resolve
    coverTimer = window.setTimeout(() => {
      albumTransitionState.phase = 'covered'
      releaseCover?.()
      releaseCover = null
    }, 900)
  })
}

export function uncoverAlbumTransition() {
  if (!albumTransitionState.visible || albumTransitionState.phase === 'idle') {
    return
  }

  if (reducedMotion()) {
    albumTransitionState.visible = false
    albumTransitionState.phase = 'idle'
    return
  }

  window.clearTimeout(hideTimer)
  albumTransitionState.phase = 'uncover'
  hideTimer = window.setTimeout(() => {
    albumTransitionState.visible = false
    albumTransitionState.phase = 'idle'
    albumTransitionState.album = null
  }, 1180)
}

export function cancelAlbumTransition() {
  clearAlbumTransitionTimers()
  releaseCover?.()
  releaseCover = null
  albumTransitionState.visible = false
  albumTransitionState.phase = 'idle'
  albumTransitionState.album = null
}

function clearAlbumTransitionTimers() {
  window.clearTimeout(coverTimer)
  window.clearTimeout(hideTimer)
}
