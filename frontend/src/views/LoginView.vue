<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import AuthShell from '../components/AuthShell.vue'
import { getApiErrorMessage } from '../api/http'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const formRef = ref()
const serverError = ref('')

const form = reactive({
  username: '',
  password: '',
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

onMounted(() => {
  if (route.query.registered === '1') {
    form.username = String(route.query.username || '')
    ElMessage.success('注册成功，请登录')
  }
})

async function handleSubmit() {
  serverError.value = ''

  const isValid = await formRef.value.validate().catch(() => false)
  if (!isValid) {
    return
  }

  try {
    await authStore.login({
      username: form.username.trim(),
      password: form.password,
    })

    ElMessage.success('欢迎回到周杰伦星球')
    const redirect = typeof route.query.redirect === 'string'
      ? route.query.redirect
      : '/profile'
    router.replace(redirect)
  } catch (error) {
    if (error !== false) {
      serverError.value = getApiErrorMessage(error, '登录失败，请稍后再试')
    }
  }
}
</script>

<template>
  <AuthShell
    eyebrow="WELCOME BACK"
    title="登录星球"
    description="输入通行证，继续你的音乐旅程。"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      class="auth-form"
      @submit.prevent="handleSubmit"
    >
      <el-form-item label="用户名" prop="username">
        <el-input
          v-model="form.username"
          size="large"
          autocomplete="username"
          placeholder="你的用户名"
          autofocus
        />
      </el-form-item>

      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          size="large"
          autocomplete="current-password"
          placeholder="至少 6 位"
          show-password
          @keyup.enter="handleSubmit"
        />
      </el-form-item>

      <p v-if="serverError" class="form-error" role="alert">{{ serverError }}</p>

      <el-button
        class="primary-action"
        type="primary"
        size="large"
        native-type="submit"
        :loading="authStore.loading"
      >
        进入周杰伦星球
      </el-button>
    </el-form>

    <div class="auth-switch">
      <span>第一次来到这里？</span>
      <RouterLink to="/register">创建账号</RouterLink>
    </div>
  </AuthShell>
</template>
