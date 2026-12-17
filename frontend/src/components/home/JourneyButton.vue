<script setup>
import VariableProximity from './VariableProximity.vue'

defineProps({
  text: {
    type: String,
    default: '开启jay之旅',
  },
})

defineEmits(['click'])
</script>

<template>
  <button class="journey-button" type="button" @click="$emit('click', $event)">
    <svg
      class="journey-button__arrow journey-button__arrow--left"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>

    <span class="journey-button__label">
      <VariableProximity :label="text" :radius="86" :scale="1.06" :lift="0.02" />
    </span>
    <span class="journey-button__disc" aria-hidden="true"></span>

    <svg
      class="journey-button__arrow journey-button__arrow--right"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  </button>
</template>

<style scoped>
.journey-button {
  position: relative;
  display: inline-flex;
  min-width: 156px;
  min-height: 47px;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid rgba(244, 241, 250, 0.88);
  border-radius: 999px;
  background: #f4f1fa;
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.24);
  color: #111111;
  cursor: pointer;
  font: inherit;
  font-family: var(--font-smiley);
  font-size: 12px;
  backdrop-filter: none;
  transition:
    border-color 600ms cubic-bezier(0.23, 1, 0.32, 1),
    border-radius 600ms cubic-bezier(0.23, 1, 0.32, 1),
    color 600ms cubic-bezier(0.23, 1, 0.32, 1),
    transform 180ms ease;
}

.journey-button:hover {
  border-color: transparent;
  border-radius: 12px;
  color: #ffffff;
}

.journey-button:active {
  transform: scale(0.95);
}

.journey-button:focus-visible {
  outline: 2px solid #a855f7;
  outline-offset: 5px;
}

.journey-button__label {
  position: relative;
  z-index: 2;
  transform: translateX(-5px);
  transition: transform 650ms ease;
}

.journey-button:hover .journey-button__label {
  transform: translateX(5px);
}

.journey-button__disc {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #5227ff;
  opacity: 0;
  transform: translate(-50%, -50%);
  transition:
    width 780ms cubic-bezier(0.19, 1, 0.22, 1),
    height 780ms cubic-bezier(0.19, 1, 0.22, 1),
    opacity 400ms ease;
}

.journey-button:hover .journey-button__disc {
  width: 240px;
  height: 240px;
  opacity: 1;
}

.journey-button__arrow {
  position: absolute;
  z-index: 3;
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
  transition:
    left 650ms cubic-bezier(0.34, 1.56, 0.64, 1),
    right 650ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.journey-button__arrow--left {
  left: -25%;
}

.journey-button__arrow--right {
  right: 16px;
}

.journey-button:hover .journey-button__arrow--left {
  left: 15px;
}

.journey-button:hover .journey-button__arrow--right {
  right: -25%;
}

@media (prefers-reduced-motion: reduce) {
  .journey-button,
  .journey-button * {
    transition-duration: 0.01ms !important;
  }
}
</style>
