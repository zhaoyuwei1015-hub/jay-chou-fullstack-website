<script setup>
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'

import AuthShell from '../components/AuthShell.vue'
import { register } from '../api/auth'
import { getApiErrorMessage } from '../api/http'

const router = useRouter()
const formRef = ref()
const submitting = ref(false)
const serverError = ref('')

const form = reactive({
  username: '',
  nickname: '',
  password: '',
  confirmPassword: '',
})

function validatePasswordLength(_rule, value, callback) {
  const byteLength = new TextEncoder().encode(value || '').length

  if (byteLength > 72) {
    callback(new Error('密码太长，请控制在 72 个字节以内'))
    return
  }

  callback()
}

function validateConfirmPassword(_rule, value, callback) {
  if (value !== form.password) {
    callback(new Error('两次输入的密码不一致'))
    return
  }

  callback()
}

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 50, message: '用户名长度要在 3 到 50 个字符之间', trigger: 'blur' },
    {
      pattern: /^[A-Za-z0-9_]+$/,
      message: '用户名只能包含字母、数字和下划线',
      trigger: 'blur',
    },
  ],
  nickname: [
    { max: 50, message: '昵称最多 50 个字', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 64, message: '密码长度要在 6 到 64 个字符之间', trigger: 'blur' },
    { validator: validatePasswordLength, trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' },
  ],
}

async function handleSubmit() {
  serverError.value = ''

  const isValid = await formRef.value.validate().catch(() => false)
  if (!isValid) {
    return
  }

  try {
    submitting.value = true

    const username = form.username.trim()
    await register({
      username,
      password: form.password,
      nickname: form.nickname.trim() || null,
    })

    ElMessage.success('账号创建成功')
    router.push({
      name: 'login',
      query: {
        registered: '1',
        username,
      },
    })
  } catch (error) {
    if (error !== false) {
      serverError.value = getApiErrorMessage(error, '注册失败，请稍后再试')
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthShell
    eyebrow="JOIN THE PLANET"
    title="领取星球通行证"
    description="创建账号，开始收藏你的 Jay 时光。"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      class="auth-form auth-form--register"
      @submit.prevent="handleSubmit"
    >
      <div class="form-row">
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="form.username"
            size="large"
            autocomplete="username"
            placeholder="字母、数字或下划线"
            autofocus
          />
        </el-form-item>

        <el-form-item label="昵称（选填）" prop="nickname">
          <el-input
            v-model="form.nickname"
            size="large"
            autocomplete="nickname"
            placeholder="大家怎么称呼你"
          />
        </el-form-item>
      </div>

      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          size="large"
          autocomplete="new-password"
          placeholder="至少 6 位"
          show-password
        />
      </el-form-item>

      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input
          v-model="form.confirmPassword"
          type="password"
          size="large"
          autocomplete="new-password"
          placeholder="再输入一次密码"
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
        :loading="submitting"
      >
        创建我的通行证
      </el-button>
    </el-form>

    <div class="auth-switch">
      <span>已经有通行证？</span>
      <RouterLink to="/login">直接登录</RouterLink>
    </div>
  </AuthShell>
</template>
