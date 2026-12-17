import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { getCurrentUser, login as loginRequest } from '../api/auth'
import { TOKEN_KEY } from '../api/http'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const user = ref(null)
  const loading = ref(false)

  const isLoggedIn = computed(() => Boolean(token.value))

  function saveSession(sessionToken, sessionUser) {
    token.value = sessionToken
    user.value = sessionUser
    localStorage.setItem(TOKEN_KEY, sessionToken)
  }

  function clearSession() {
    token.value = ''
    user.value = null
    localStorage.removeItem(TOKEN_KEY)
  }

  async function login(credentials) {
    loading.value = true

    try {
      const { data } = await loginRequest(credentials)
      const session = data.data || {}
      const sessionToken = session.token || session.accessToken || ''
      const sessionUser = session.user || session
      saveSession(sessionToken, sessionUser)
      return sessionUser
    } finally {
      loading.value = false
    }
  }

  async function fetchCurrentUser() {
    if (!token.value) {
      return null
    }

    loading.value = true

    try {
      const { data } = await getCurrentUser()
      user.value = data.data
      return user.value
    } catch (error) {
      clearSession()
      throw error
    } finally {
      loading.value = false
    }
  }

  function logout() {
    clearSession()
  }

  return {
    token,
    user,
    loading,
    isLoggedIn,
    login,
    fetchCurrentUser,
    logout,
  }
})
