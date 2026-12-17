<script setup>
defineProps({
  page: {
    type: Number,
    required: true,
  },
  pages: {
    type: Number,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  total: {
    type: Number,
    required: true,
  },
  unit: {
    type: String,
    default: '项',
  },
})

defineEmits(['change'])
</script>

<template>
  <div v-if="pages > 1" class="content-pagination">
    <p>
      第 {{ page }} / {{ pages }} 页
      <span>共 {{ total }} {{ unit }}</span>
    </p>
    <el-pagination
      background
      layout="prev, pager, next"
      :pager-count="5"
      :current-page="page"
      :page-size="size"
      :total="total"
      @current-change="$emit('change', $event)"
    />
  </div>
</template>
