<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  src: { type: String, required: true },
  alt: { type: String, default: '歌曲影像预览' },
  originX: { type: Number, default: 0 },
  originY: { type: Number, default: 0 },
})

const emit = defineEmits(['close'])

const closeButton = ref(null)
const imageElement = ref(null)
const imageAspect = ref(1)
const hasLoaded = ref(false)
let previousBodyOverflow = ''

const entryOffsetX = Math.round(
  props.originX - (typeof window === 'undefined' ? 0 : window.innerWidth / 2),
)
const entryOffsetY = Math.round(
  props.originY - (typeof window === 'undefined' ? 0 : window.innerHeight / 2),
)

const cardStyle = computed(() => ({
  '--image-aspect': imageAspect.value.toFixed(5),
  '--entry-x': `${entryOffsetX}px`,
  '--entry-y': `${entryOffsetY}px`,
}))

function close() {
  emit('close')
}

function updateImageRatio() {
  const image = imageElement.value
  if (!image?.naturalWidth || !image.naturalHeight) return
  imageAspect.value = image.naturalWidth / image.naturalHeight
  hasLoaded.value = true
}

function handleKeydown(event) {
  if (event.key === 'Escape') close()
}

onMounted(async () => {
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', handleKeydown)
  await nextTick()
  closeButton.value?.focus({ preventScroll: true })
  updateImageRatio()
})

onBeforeUnmount(() => {
  document.body.style.overflow = previousBodyOverflow
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="image-preview" appear>
      <section
        class="image-preview"
        :style="cardStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="alt"
        @click.self="close"
      >
        <button
          ref="closeButton"
          class="image-preview__close"
          type="button"
          aria-label="关闭大图"
          @click="close"
        >
          <span aria-hidden="true"></span>
        </button>

        <div class="image-preview__stage">
          <figure
            class="image-preview__card"
            :class="{ 'is-loaded': hasLoaded }"
            @click.stop
          >
            <img
              ref="imageElement"
              class="image-preview__image"
              :src="src"
              :alt="alt"
              draggable="false"
              @load="updateImageRatio"
            />
          </figure>
        </div>
      </section>
    </Transition>
  </Teleport>
</template>
