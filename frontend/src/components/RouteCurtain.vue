<script setup>
import { routeCurtainState } from '../utils/routeCurtain'
</script>

<template>
  <Transition name="route-curtain">
    <div
      v-if="routeCurtainState.visible"
      class="route-curtain"
      :class="`route-curtain--${routeCurtainState.tone}`"
      aria-hidden="true"
    >
      <span class="route-curtain__line"></span>
    </div>
  </Transition>
</template>

<style scoped>
.route-curtain {
  position: fixed;
  z-index: 4500;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}

.route-curtain--night {
  background:
    radial-gradient(circle at 52% 50%, rgba(91, 32, 152, 0.22), transparent 36%),
    #080512;
}

.route-curtain--paper {
  background: #f3f2ee;
}

.route-curtain__line {
  width: min(180px, 24vw);
  height: 1px;
  overflow: hidden;
  background: rgba(243, 242, 238, 0.18);
}

.route-curtain--paper .route-curtain__line {
  background: rgba(17, 17, 16, 0.16);
}

.route-curtain__line::after {
  display: block;
  width: 46%;
  height: 100%;
  background: #b497cf;
  content: "";
  animation: route-curtain-line 620ms cubic-bezier(0.22, 1, 0.36, 1) infinite;
}

.route-curtain--paper .route-curtain__line::after {
  background: #111110;
}

.route-curtain-leave-active {
  transition: opacity 300ms ease;
}

.route-curtain-leave-to {
  opacity: 0;
}

@keyframes route-curtain-line {
  from {
    transform: translateX(-120%);
  }
  to {
    transform: translateX(330%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .route-curtain__line::after {
    animation: none;
  }
}
</style>
