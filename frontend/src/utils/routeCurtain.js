import { reactive } from 'vue'

export const routeCurtainState = reactive({
  visible: false,
  tone: 'night',
})

let revealTimer = null

export function startRouteCurtain(to, from) {
  if (
    !from?.name
    || to?.name === 'album-detail'
    || (to?.name === from.name && to?.path === from.path)
  ) {
    return
  }

  window.clearTimeout(revealTimer)
  routeCurtainState.tone = from.name === 'home' ? 'night' : 'paper'
  routeCurtainState.visible = true
}

export function finishRouteCurtain() {
  window.clearTimeout(revealTimer)
  revealTimer = window.setTimeout(() => {
    routeCurtainState.visible = false
  }, 180)
}
