<template>
  <div class="star-field" aria-hidden="true">
    <span v-for="index in 36" :key="index" :style="starStyle(index)"></span>
  </div>
</template>

<script setup>
function starStyle(index) {
  const pseudoRandom = (index * 47) % 101
  const horizontal = (index * 29) % 101
  const top = (index * 61) % 96
  const size = pseudoRandom > 85 ? 3 : pseudoRandom > 58 ? 2 : 1

  return {
    left: `${horizontal}%`,
    top: `${top}%`,
    width: `${size}px`,
    height: `${size}px`,
    animationDelay: `${(index % 12) * 0.28}s`,
    animationDuration: `${3.8 + (index % 7) * 0.55}s`,
  }
}
</script>
