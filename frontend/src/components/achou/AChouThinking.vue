<script setup>
import { computed } from 'vue'

import AChouLatticeLoader from './AChouLatticeLoader.vue'
import AChouThoughtLine from './AChouThoughtLine.vue'

const props = defineProps({
  status: {
    type: String,
    default: 'working',
  },
  steps: {
    type: Array,
    default: () => [],
  },
  seconds: {
    type: Number,
    default: 0,
  },
})

const honestSteps = computed(() =>
  props.steps.filter((step) => typeof step === 'string' && step.trim()).slice(0, 8),
)
</script>

<template>
  <div class="achou-thinking">
    <AChouThoughtLine
      v-if="honestSteps.length"
      :working="status === 'working'"
      :steps="honestSteps"
      :seconds="seconds"
      label="正在按资料找线索"
      done-label="资料核对"
      collapsible
    />
    <AChouLatticeLoader
      v-else
      :status="status"
      label="阿 chou 正在翻资料"
      done-label="找到线索"
      error-label="这次没找到答案"
      pattern="orbit"
      :grid="3"
      :cell-size="6"
      :gap="2"
      :font-size="14"
      :step="90"
      :idle-opacity="0.15"
      :show-timer="true"
      color="#8b5cf6"
      done-color="#22c55e"
      error-color="#ef6a6a"
    />
  </div>
</template>

<style scoped>
.achou-thinking {
  min-height: 42px;
  display: flex;
  align-items: center;
  padding: 3px 2px 1px;
}
</style>

