<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  status: {
    type: String,
    default: 'working',
  },
  label: {
    type: String,
    default: '正在翻资料',
  },
  doneLabel: {
    type: String,
    default: '找到线索',
  },
  errorLabel: {
    type: String,
    default: '回答失败',
  },
  pattern: {
    type: String,
    default: 'orbit',
  },
  grid: {
    type: Number,
    default: 3,
  },
  shape: {
    type: String,
    default: 'round',
  },
  doneColor: {
    type: String,
    default: '#22c55e',
  },
  errorColor: {
    type: String,
    default: '#ef6a6a',
  },
  cellSize: {
    type: Number,
    default: 6,
  },
  gap: {
    type: Number,
    default: 2,
  },
  fontSize: {
    type: Number,
    default: 14,
  },
  step: {
    type: Number,
    default: 90,
  },
  idleOpacity: {
    type: Number,
    default: 0.15,
  },
  glow: {
    type: Boolean,
    default: false,
  },
  glowColor: {
    type: String,
    default: '',
  },
  showTimer: {
    type: Boolean,
    default: true,
  },
  color: {
    type: String,
    default: '#8b5cf6',
  },
})

const elapsed = ref(0)
let timer = null

const cells = computed(() => Array.from({ length: Math.pow(props.grid, 2) }, (_, index) => index))
const activeColor = computed(() =>
  props.status === 'done' ? props.doneColor : props.status === 'error' ? props.errorColor : props.color,
)
const displayLabel = computed(() =>
  props.status === 'done' ? props.doneLabel : props.status === 'error' ? props.errorLabel : props.label,
)
const rootStyle = computed(() => ({
  '--lattice-color': activeColor.value,
  '--lattice-error': props.errorColor,
  '--lattice-cell': `${props.cellSize}px`,
  '--lattice-gap': `${props.gap}px`,
  '--lattice-font': `${props.fontSize}px`,
  '--lattice-step': `${props.step}ms`,
  '--lattice-idle': props.idleOpacity,
  '--lattice-glow': props.glow ? `0 0 18px ${props.glowColor || activeColor.value}` : 'none',
}))

function startTimer() {
  window.clearInterval(timer)
  elapsed.value = 0
  if (props.status !== 'working') {
    return
  }

  timer = window.setInterval(() => {
    elapsed.value += 1
  }, 1000)
}

watch(() => props.status, startTimer)
onMounted(startTimer)
onBeforeUnmount(() => window.clearInterval(timer))
</script>

<template>
  <div
    class="lattice"
    :class="[`is-${status}`, `is-${shape}`]"
    :style="rootStyle"
    role="status"
    aria-live="polite"
  >
    <span class="lattice__grid" aria-hidden="true">
      <i
        v-for="cell in cells"
        :key="cell"
        :style="{ '--cell-index': cell }"
      ></i>
    </span>
    <span class="lattice__copy">
      <span>{{ displayLabel }}</span>
      <small v-if="showTimer && status !== 'error'">{{ elapsed }}s</small>
    </span>
  </div>
</template>

<style scoped>
.lattice {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  color: rgba(244, 241, 232, 0.72);
  font: 500 var(--lattice-font) / 1.2 var(--font-body);
}

.lattice__grid {
  display: grid;
  grid-template-columns: repeat(3, var(--lattice-cell));
  gap: var(--lattice-gap);
  filter: drop-shadow(var(--lattice-glow));
}

.lattice__grid i {
  width: var(--lattice-cell);
  height: var(--lattice-cell);
  border-radius: 50%;
  background: var(--lattice-color);
  opacity: var(--lattice-idle);
  animation: lattice-orbit 1.15s var(--lattice-step) linear infinite;
  animation-delay: calc(var(--cell-index) * var(--lattice-step) * 0.16);
}

.lattice.is-done .lattice__grid i,
.lattice.is-error .lattice__grid i {
  animation: none;
  opacity: 0.86;
}

.lattice.is-error .lattice__grid i:nth-child(3n + 1) {
  opacity: 1;
}

.lattice__copy {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
}

.lattice__copy small {
  color: rgba(244, 241, 232, 0.38);
  font: 500 11px/1 var(--font-body);
  font-variant-numeric: tabular-nums;
}

@keyframes lattice-orbit {
  0%,
  100% {
    opacity: var(--lattice-idle);
    transform: scale(0.72);
  }

  36% {
    opacity: 1;
    transform: scale(1.18);
  }

  56% {
    opacity: 0.62;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .lattice__grid i {
    animation: none;
    opacity: 0.62;
  }
}
</style>

