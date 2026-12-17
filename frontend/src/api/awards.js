import http from './http'

export function getAwards({ page = 1, size = 8 } = {}) {
  return http.get('/api/awards', {
    params: { page, size },
  })
}

export function getAward(id) {
  return http.get(`/api/awards/${id}`)
}
