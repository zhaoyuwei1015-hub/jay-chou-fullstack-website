<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AlbumTransitionOverlay from './components/AlbumTransitionOverlay.vue'
import AChouAssistant from './components/achou/AChouAssistant.vue'
import RouteCurtain from './components/RouteCurtain.vue'

const route = useRoute()
const router = useRouter()
const pageTransitionName = computed(() => route.meta.transition || 'page-dissolve')

let bootFallbackTimer = null
let bootDismissTimer = null
let bootDismissed = false

function waitForWindowLoad() {
  if (document.readyState === 'complete') {
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    window.addEventListener('load', resolve, { once: true })
  })
}

function dismissBootLoader() {
  if (bootDismissed) {
    return
  }

  bootDismissed = true
  window.clearTimeout(bootFallbackTimer)

  const loader = document.getElementById('boot-loader')
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const exitDelay = reduceMotion ? 20 : 800

  document.body.classList.add('boot-ready')
  window.requestAnimationFrame(() => {
    loader?.classList.add('is-leaving')
  })

  bootDismissTimer = window.setTimeout(() => {
    loader?.remove()
    document.body.classList.remove('is-booting', 'boot-ready')
    window.__jayBootComplete = true
  }, exitDelay)
}

function preparePageEnter() {
  if (route.name !== 'home') {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }
}

onMounted(async () => {
  window.addEventListener('jay:boot-ready', dismissBootLoader)
  bootFallbackTimer = window.setTimeout(dismissBootLoader, 12000)

  await router.isReady()

  if (route.name !== 'home') {
    const fontReady = document.fonts?.ready ?? Promise.resolve()
    await Promise.allSettled([fontReady, waitForWindowLoad()])
    window.setTimeout(dismissBootLoader, 280)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('jay:boot-ready', dismissBootLoader)
  window.clearTimeout(bootFallbackTimer)
  window.clearTimeout(bootDismissTimer)
})
</script>

<template>
  <RouterView v-slot="{ Component, route: currentRoute }">
    <Transition
      :name="pageTransitionName"
      mode="out-in"
      @before-enter="preparePageEnter"
    >
      <component :is="Component" :key="currentRoute.path" />
    </Transition>
  </RouterView>
  <RouteCurtain />
  <AlbumTransitionOverlay />
  <AChouAssistant />
</template>
