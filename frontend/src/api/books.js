import http from './http'

export function getBooks({ page = 1, size = 6 } = {}) {
  return http.get('/api/books', {
    params: { page, size },
  })
}

export function getBook(id) {
  return http.get(`/api/books/${id}`)
}
