<script setup>
import { computed } from 'vue'

import { albumTransitionState } from '../utils/albumTransition'

const rootStyle = computed(() => {
  const artworkUrl = albumTransitionState.album?.artworkUrl

  return {
    '--transition-x': `${albumTransitionState.offsetX}px`,
    '--transition-y': `${albumTransitionState.offsetY}px`,
    '--transition-start-scale': albumTransitionState.startScale,
    '--transition-target-scale': albumTransitionState.targetScale,
    '--transition-artwork': artworkUrl ? `url("${artworkUrl}")` : 'none',
  }
})
</script>

<template>
  <div
    v-if="albumTransitionState.visible && albumTransitionState.album"
    class="album-transition"
    :class="`album-transition--${albumTransitionState.phase}`"
    :style="rootStyle"
    aria-hidden="true"
  >
    <div class="album-transition__veil"></div>

    <div class="album-transition__disc">
      <span class="album-transition__edge"></span>
      <span class="album-transition__face album-transition__face--front">
        <span class="album-transition__artwork"></span>
        <span class="album-transition__grooves"></span>
        <span class="album-transition__shine"></span>
        <span class="album-transition__hub"><i></i></span>
      </span>
      <span class="album-transition__face album-transition__face--back">
        <span class="album-transition__back-grooves"></span>
        <span class="album-transition__back-glint"></span>
        <span class="album-transition__back-hub"><i></i></span>
      </span>
    </div>

    <p class="album-transition__title">{{ albumTransitionState.album.title }}</p>
  </div>
</template>

<style scoped>
.album-transition {
  position: fixed;
  z-index: 5000;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  perspective: 1180px;
}

.album-transition__veil {
  position: absolute;
  inset: 0;
  background: #111110;
  opacity: 0;
}

.album-transition__disc {
  --disc-size: min(46vw, 52vh, 620px);
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--disc-size);
  aspect-ratio: 1;
  border-radius: 50%;
  transform:
    translate(-50%, -50%)
    translate3d(var(--transition-x), var(--transition-y), 0)
    scale(var(--transition-start-scale))
    rotateY(0deg);
  transform-style: preserve-3d;
  will-change: transform, opacity;
}

.album-transition__face {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 50%;
  backface-visibility: hidden;
}

.album-transition__face--front {
  background: #0b0b0c;
  box-shadow:
    0 36px 84px rgba(0, 0, 0, 0.38),
    inset 0 0 0 2px rgba(255, 255, 255, 0.45),
    inset 0 0 0 9px rgba(17, 17, 16, 0.7);
  transform: translateZ(2px);
}

.album-transition__face--back {
  background:
    radial-gradient(circle at 39% 31%, rgba(252, 219, 161, 0.25), transparent 24%),
    radial-gradient(circle at 62% 68%, rgba(91, 208, 175, 0.16), transparent 31%),
    linear-gradient(135deg, #11140f, #030504 58%, #101712);
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, 0.32),
    inset 0 0 0 9px rgba(4, 5, 4, 0.86);
  transform: rotateY(180deg) translateZ(2px);
}

.album-transition__edge {
  position: absolute;
  inset: 1.8%;
  border: 5px solid rgba(216, 217, 212, 0.86);
  border-radius: 50%;
  box-shadow:
    inset 0 0 0 1px rgba(17, 17, 16, 0.72),
    0 0 0 1px rgba(255, 255, 255, 0.6);
}

.album-transition__artwork {
  position: absolute;
  inset: 11%;
  border-radius: 50%;
  background: var(--transition-artwork) center / cover no-repeat;
  filter: saturate(0.9) contrast(1.06);
}

.album-transition__artwork::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background:
    linear-gradient(125deg, rgba(255, 255, 255, 0.3), transparent 32%, rgba(0, 0, 0, 0.24) 73%),
    radial-gradient(circle, transparent 48%, rgba(0, 0, 0, 0.24));
  content: "";
}

.album-transition__grooves {
  position: absolute;
  inset: 9%;
  border-radius: 50%;
  background: repeating-radial-gradient(
    circle,
    transparent 0 6px,
    rgba(255, 255, 255, 0.1) 7px,
    transparent 8px
  );
  opacity: 0.58;
}

.album-transition__shine {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background:
    linear-gradient(36deg, transparent 27%, rgba(255, 255, 255, 0.22) 43%, transparent 58%),
    radial-gradient(circle at 68% 24%, rgba(255, 255, 255, 0.28), transparent 25%);
}

.album-transition__hub,
.album-transition__back-hub {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  width: 16%;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid rgba(17, 17, 16, 0.7);
  border-radius: 50%;
  background: radial-gradient(circle, #f2f0e7 0 15%, #cfcfc9 16% 47%, #f0efe8 48% 65%, #9b9c98 66%);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.34);
  transform: translate(-50%, -50%);
}

.album-transition__hub i,
.album-transition__back-hub i {
  width: 20%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #111110;
}

.album-transition__back-grooves,
.album-transition__back-glint {
  position: absolute;
  inset: 8%;
  border-radius: 50%;
}

.album-transition__back-grooves {
  background: repeating-radial-gradient(
    circle,
    transparent 0 5px,
    rgba(255, 255, 255, 0.075) 6px,
    rgba(80, 160, 130, 0.05) 7px,
    transparent 8px
  );
}

.album-transition__back-glint {
  background:
    conic-gradient(
      from 218deg,
      transparent 0deg 38deg,
      rgba(223, 131, 81, 0.3) 69deg,
      transparent 112deg 198deg,
      rgba(91, 210, 177, 0.22) 232deg,
      transparent 275deg
    );
  mix-blend-mode: screen;
}

.album-transition__back-hub {
  top: 50%;
  left: 50%;
}

.album-transition__title {
  position: absolute;
  right: 0;
  bottom: 8vh;
  left: 0;
  margin: 0;
  color: rgba(243, 242, 238, 0.74);
  font-family: "Songti SC", "STSong", serif;
  font-size: clamp(20px, 2.1vw, 32px);
  letter-spacing: 0.18em;
  opacity: 0;
  text-align: center;
}

.album-transition--cover .album-transition__disc {
  animation: album-disc-arrive 900ms cubic-bezier(0.18, 0.74, 0.16, 1) both;
}

.album-transition--cover .album-transition__face--front {
  animation: album-transition-front-out 900ms linear both;
}

.album-transition--cover .album-transition__face--back {
  animation: album-transition-back-in 900ms linear both;
}

.album-transition--cover .album-transition__veil {
  animation: album-transition-veil-in 900ms ease-in both;
}

.album-transition--covered .album-transition__face--front,
.album-transition--uncover .album-transition__face--front {
  opacity: 0;
}

.album-transition--covered .album-transition__face--back,
.album-transition--uncover .album-transition__face--back {
  opacity: 1;
}

.album-transition--covered .album-transition__disc {
  transform:
    translate(-50%, -50%)
    scale(var(--transition-target-scale))
    rotateX(0deg)
    rotateY(540deg);
}

.album-transition--covered .album-transition__veil {
  opacity: 1;
}

.album-transition--covered .album-transition__title {
  opacity: 1;
  transition: opacity 240ms ease;
}

.album-transition--uncover .album-transition__disc {
  animation: album-disc-depart 1180ms cubic-bezier(0.42, 0, 0.18, 1) both;
}

.album-transition--uncover .album-transition__veil {
  animation: album-transition-veil-out 980ms ease-out both;
}

.album-transition--uncover .album-transition__title {
  opacity: 0;
  transition: opacity 260ms ease;
}

@keyframes album-disc-arrive {
  from {
    opacity: 1;
    transform:
      translate(-50%, -50%)
      translate3d(var(--transition-x), var(--transition-y), 0)
      scale(var(--transition-start-scale))
      rotateX(9deg)
      rotateY(0deg);
  }
  42% {
    transform:
      translate(-50%, -50%)
      rotateX(24deg)
      rotateY(250deg);
  }
  72% {
    transform:
      translate(-50%, -50%)
      rotateX(-8deg)
      rotateY(470deg);
  }
  to {
    transform:
      translate(-50%, -50%)
      scale(var(--transition-target-scale))
      rotateX(0deg)
      rotateY(540deg);
  }
}

@keyframes album-disc-depart {
  from {
    opacity: 1;
    transform:
      translate(-50%, -50%)
      scale(var(--transition-target-scale))
      rotateX(0deg)
      rotateY(540deg);
  }
  to {
    opacity: 0;
    transform:
      translate(-50%, -50%)
      translate3d(0, -42vh, 0)
      scale(0.18)
      rotateX(-12deg)
      rotateY(720deg);
  }
}

@keyframes album-transition-veil-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes album-transition-front-out {
  0%,
  82% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}

@keyframes album-transition-back-in {
  0%,
  82% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

@keyframes album-transition-veil-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

@media (max-width: 760px) {
  .album-transition__disc {
    --disc-size: min(48vw, 40vh, 330px);
  }

  .album-transition__edge {
    border-width: 3px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .album-transition {
    display: none;
  }
}
</style>
