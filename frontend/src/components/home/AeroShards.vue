<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

import AeroShardsFallback from './AeroShardsFallback.vue'
import { mountAeroShards } from './aeroShardsEngine'

const props = defineProps({
  shardColor: {
    type: String,
    default: '#896ABD',
  },
  accentColor: {
    type: String,
    default: '#A855F7',
  },
  backgroundColor: {
    type: String,
    default: 'transparent',
  },
  lightMode: {
    type: Boolean,
    default: false,
  },
  placement: {
    type: String,
    default: 'full',
  },
  material: {
    type: String,
    default: 'glass',
  },
  markers: {
    type: String,
    default: 'plus',
  },
  count: {
    type: Number,
    default: 1300,
  },
  shardSize: {
    type: Number,
    default: 1,
  },
  spread: {
    type: Number,
    default: 1,
  },
  twist: {
    type: Number,
    default: 1,
  },
  billow: {
    type: Number,
    default: 1,
  },
  speed: {
    type: Number,
    default: 1,
  },
  scale: {
    type: Number,
    default: 1,
  },
  depthOfField: {
    type: Number,
    default: 0.75,
  },
  glow: {
    type: Number,
    default: 0.35,
  },
  grain: {
    type: Number,
    default: 0.06,
  },
  vignette: {
    type: Number,
    default: 0.3,
  },
  intro: {
    type: Boolean,
    default: true,
  },
  mouseInteraction: {
    type: Boolean,
    default: true,
  },
  mouseStrength: {
    type: Number,
    default: 0.6,
  },
  pulseOnClick: {
    type: Boolean,
    default: true,
  },
  holdToGather: {
    type: Boolean,
    default: true,
  },
  parallax: {
    type: Number,
    default: 0.5,
  },
  paused: {
    type: Boolean,
    default: false,
  },
  dpr: {
    type: Number,
    default: 2,
  },
  className: {
    type: String,
    default: '',
  },
})

const containerRef = ref(null)
const usingFallback = ref(false)
const rendererMode = ref('starting')
const rendererError = ref('')
let cleanup = null

onMounted(() => {
  if (typeof navigator === 'undefined' || !('gpu' in navigator)) {
    usingFallback.value = true
    rendererMode.value = 'canvas-fallback'
    rendererError.value = '当前浏览器没有 navigator.gpu'
    console.warn('AeroShards 使用兼容渲染：当前浏览器没有 navigator.gpu。')
    return
  }

  cleanup = mountAeroShards(containerRef.value, {
    ...props,
    onReady: () => {
      rendererMode.value = 'webgpu'
      rendererError.value = ''
      console.info('AeroShards 正在使用 WebGPU 原生渲染。')
    },
    onError: (error) => {
      rendererMode.value = 'canvas-fallback'
      rendererError.value = error?.message || String(error)
      console.error('AeroShards WebGPU 启动失败，已切换到兼容渲染。', error)
      usingFallback.value = true
    },
  })
})

onBeforeUnmount(() => {
  cleanup?.()
})
</script>

<template>
  <div
    class="aero-shards-host"
    :data-renderer="rendererMode"
    :data-renderer-error="rendererError || undefined"
  >
    <div ref="containerRef" class="aero-shards"></div>
    <AeroShardsFallback
      v-if="usingFallback"
      :shard-color="props.shardColor"
      :accent-color="props.accentColor"
      :count="props.count"
      :depth-of-field="props.depthOfField"
      :vignette="props.vignette"
      :speed="props.speed"
      :parallax="props.parallax"
      :glow="props.glow"
      :mouse-strength="props.mouseStrength"
      :pulse-on-click="props.pulseOnClick"
      :hold-to-gather="props.holdToGather"
    />
  </div>
</template>

<style scoped>
.aero-shards-host {
  position: absolute;
  inset: 0;
  overflow: hidden;
  contain: strict;
  transform: translateZ(0);
  will-change: transform;
}

.aero-shards {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  transform: translateZ(0);
}

.aero-shards :deep(.aero-shards-canvas) {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
</style>
