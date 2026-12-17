import http from './http'

export function getAlbums({ page = 1, size = 100 } = {}) {
  return http.get('/api/albums', {
    params: { page, size },
  })
}

export function getAlbum(id) {
  return http.get(`/api/albums/${id}`)
}
