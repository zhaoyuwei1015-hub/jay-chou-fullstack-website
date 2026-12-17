import http from './http'

export function getExternalWorks({ page = 1, size = 8 } = {}) {
  return http.get('/api/external-works', {
    params: { page, size },
  })
}

export function getExternalWork(id) {
  return http.get(`/api/external-works/${id}`)
}
