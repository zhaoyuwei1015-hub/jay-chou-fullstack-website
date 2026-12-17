import http from './http'

export function getSongs({
  page = 1,
  size = 6,
  albumId = null,
  keyword = '',
} = {}) {
  const params = { page, size }

  if (albumId) {
    params.albumId = albumId
  }
  if (String(keyword || '').trim()) {
    params.keyword = String(keyword).trim()
  }

  return http.get('/api/songs', { params })
}

export function getSong(id) {
  return http.get(`/api/songs/${id}`)
}
