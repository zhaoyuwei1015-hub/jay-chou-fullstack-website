<script setup>
defineProps({
  loading: {
    type: Boolean,
    default: false,
  },
  error: {
    type: String,
    default: '',
  },
  empty: {
    type: Boolean,
    default: false,
  },
  loadingText: {
    type: String,
    default: '正在加载内容…',
  },
  emptyTitle: {
    type: String,
    default: '这里暂时没有内容',
  },
  emptyDescription: {
    type: String,
    default: '换个条件试试，新的内容正在赶来。',
  },
})

defineEmits(['retry'])
</script>

<template>
  <div v-if="loading" class="content-state content-state--loading" aria-live="polite">
    <p class="content-state__loading-text">{{ loadingText }}</p>
  </div>

  <div v-else-if="error" class="content-state content-state--error" role="alert">
    <span class="content-state__icon">!</span>
    <h2>内容没有抵达</h2>
    <p>{{ error }}</p>
    <el-button class="ghost-action" @click="$emit('retry')">重新加载</el-button>
  </div>

  <div v-else-if="empty" class="content-state">
    <span class="content-state__icon">∅</span>
    <h2>{{ emptyTitle }}</h2>
    <p>{{ emptyDescription }}</p>
  </div>

  <slot v-else />
</template>
