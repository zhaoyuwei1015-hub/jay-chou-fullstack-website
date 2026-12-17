import http from './http'

export function getMovies({ page = 1, size = 6 } = {}) {
  return http.get('/api/movies', {
    params: { page, size },
  })
}

export function getMovie(id) {
  return http.get(`/api/movies/${id}`)
}
