import axios from 'axios'

const TOKEN_KEY = 'jay_foryou_token'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export function getApiErrorMessage(error, fallback = '操作失败，请稍后再试') {
  if (!error.response) {
    return '暂时连不上网站服务，请稍后再试'
  }

  return error.response.data?.message || fallback
}

export { TOKEN_KEY }
export default http
