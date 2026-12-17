<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  text: {
    type: String,
    default: '',
  },
  flipDuration: {
    type: Number,
    default: 0.08,
  },
  stagger: {
    type: Number,
    default: 0.018,
  },
  flipsPerChar: {
    type: Number,
    default: 6,
  },
  charset: {
    type: String,
    default: 'alphanumeric',
  },
})

const visibleCharacters = ref([])
let timers = []

const randomPool =
  props.charset === 'alphanumeric'
    ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789光之歌声电影书记'

function clearTimers() {
  timers.forEach((timer) => {
    window.clearTimeout(timer)
    window.clearInterval(timer)
  })
  timers = []
}

function randomCharacter() {
  return randomPool[Math.floor(Math.random() * randomPool.length)]
}

function finishImmediately() {
  clearTimers()
  visibleCharacters.value = [...props.text]
}

function startFlip() {
  clearTimers()

  const characters = [...props.text]
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion || !characters.length) {
    visibleCharacters.value = characters
    return
  }

  visibleCharacters.value = characters.map((character) =>
    character.trim() ? randomCharacter() : character,
  )

  characters.forEach((character, index) => {
    if (!character.trim()) {
      return
    }

    const delay = index * props.stagger * 1000
    const interval = window.setTimeout(() => {
      let flips = 0
      const flipTimer = window.setInterval(() => {
        flips += 1
        if (flips >= props.flipsPerChar) {
          visibleCharacters.value[index] = character
          window.clearInterval(flipTimer)
          return
        }

        visibleCharacters.value[index] = randomCharacter()
      }, props.flipDuration * 1000)
      timers.push(flipTimer)
    }, delay)

    timers.push(interval)
  })
}

watch(
  () => props.text,
  startFlip,
  { immediate: true },
)

onBeforeUnmount(clearTimers)

defineExpose({ finishImmediately })
</script>

<template>
  <span
    class="split-flap-text"
    :aria-label="text"
  >
    <span
      v-for="(character, index) in visibleCharacters"
      :key="index"
      class="split-flap-text__cell"
      :class="{ 'is-space': !character.trim() }"
      aria-hidden="true"
    >
      <span
        v-if="character.trim()"
        :key="character"
        class="split-flap-text__face"
      >
        {{ character }}
      </span>
    </span>
  </span>
</template>

<style scoped>
.split-flap-text {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: var(--split-flap-gap, 1px);
  overflow: hidden;
  white-space: nowrap;
}

.split-flap-text__cell {
  display: inline-grid;
  min-width: 0.72em;
  height: 1.35em;
  flex: none;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
  font-size: var(--split-flap-font-size, 10px);
  line-height: 1;
  perspective: 160px;
}

.split-flap-text__cell.is-space {
  min-width: 0.34em;
}

.split-flap-text__face {
  display: block;
  animation: split-flap-face var(--split-flap-flip-duration, 80ms) ease-out both;
  backface-visibility: hidden;
}

@keyframes split-flap-face {
  0% {
    opacity: 0.35;
    transform: rotateX(-82deg);
    transform-origin: center top;
  }
  58% {
    opacity: 1;
    transform: rotateX(12deg);
    transform-origin: center top;
  }
  100% {
    opacity: 1;
    transform: rotateX(0);
    transform-origin: center top;
  }
}

@media (prefers-reduced-motion: reduce) {
  .split-flap-text__face {
    animation: none;
  }
}
</style>
