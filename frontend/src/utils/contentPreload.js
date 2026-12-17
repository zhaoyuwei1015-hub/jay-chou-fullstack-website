import { getAlbums } from '../api/albums'
import { getApiErrorMessage } from '../api/http'
import { getAwards } from '../api/awards'
import { getBooks } from '../api/books'
import { getExternalWorks } from '../api/externalWorks'
import { getMovies } from '../api/movies'
import { getSongs } from '../api/songs'
import { getAlbumDiscArtworkUrl } from './albumCovers'

const PAGE_SIZE = 6
const SONG_PAGE_SIZE = 12
const ALBUM_LIMIT = 100
const CACHE_LIFETIME = 30_000
const IMAGE_WAIT_TIMEOUT = 5_000

const cache = new Map()
const pendingRequests = new Map()

function normalizeParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .sort(([left], [right]) => left.localeCompare(right)),
  )
}

function cacheKey(kind, params) {
  return `${kind}:${JSON.stringify(normalizeParams(params))}`
}

function readPageNumber(route) {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value > 0 ? value : 1
}

function readAlbumId(route) {
  const value = Number(route.query.albumId)
  return Number.isInteger(value) && value > 0 ? value : null
}

function readKeyword(route) {
  return String(route.query.keyword || '').trim()
}

function storeResult(key, result) {
  cache.set(key, {
    ...result,
    storedAt: Date.now(),
  })
}

function loadList(kind, params, request) {
  const key = cacheKey(kind, params)
  const cached = cache.get(key)

  if (cached) {
    const lifetime = cached.error ? 0 : CACHE_LIFETIME
    if (Date.now() - cached.storedAt <= lifetime) {
      return Promise.resolve(cached)
    }
  }

  if (pendingRequests.has(key)) {
    return pendingRequests.get(key)
  }

  const requestPromise = request()
    .then(({ data }) => {
      const result = {
        data: data.data,
        error: null,
      }
      storeResult(key, result)
      return result
    })
    .catch((error) => {
      const result = {
        data: null,
        error,
      }
      storeResult(key, result)
      return result
    })
    .finally(() => {
      pendingRequests.delete(key)
    })

  pendingRequests.set(key, requestPromise)
  return requestPromise
}

export function getPreloadedPage(kind, params = {}) {
  return cache.get(cacheKey(kind, params)) || null
}

export function getPreloadErrorMessage(error, fallback) {
  return error ? getApiErrorMessage(error, fallback) : ''
}

async function waitForImages(urls) {
  if (typeof Image === 'undefined') {
    return
  }

  const uniqueUrls = [...new Set(urls.filter(Boolean))]
  await Promise.allSettled(
    uniqueUrls.map(
      (url) =>
        new Promise((resolve) => {
          const image = new Image()
          let settled = false

          const finish = () => {
            if (settled) {
              return
            }
            settled = true
            window.clearTimeout(timeout)
            resolve()
          }

          const timeout = window.setTimeout(finish, IMAGE_WAIT_TIMEOUT)
          image.onload = finish
          image.onerror = finish
          image.src = url
        }),
    ),
  )
}

async function preloadAlbumOptions() {
  return loadList(
    'album-options',
    { page: 1, size: ALBUM_LIMIT },
    () => getAlbums({ page: 1, size: ALBUM_LIMIT }),
  )
}

async function preloadSongPage(page, albumId, keyword) {
  return loadList(
    'songs-page',
    { page, size: SONG_PAGE_SIZE, albumId, keyword },
    () => getSongs({ page, size: SONG_PAGE_SIZE, albumId, keyword }),
  )
}

async function preloadMoviePage(page) {
  const result = await loadList(
    'movies-page',
    { page, size: PAGE_SIZE },
    () => getMovies({ page, size: PAGE_SIZE }),
  )
  await waitForImages(
    (result.data?.records || []).map((movie) => movie.posterUrl),
  )
  return result
}

async function preloadBookPage(page) {
  const result = await loadList(
    'books-page',
    { page, size: PAGE_SIZE },
    () => getBooks({ page, size: PAGE_SIZE }),
  )
  await waitForImages(
    (result.data?.records || []).map((book) => book.coverUrl),
  )
  return result
}

async function preloadAwardPage(page) {
  return loadList(
    'awards-page',
    { page, size: 8 },
    () => getAwards({ page, size: 8 }),
  )
}

async function preloadExternalWorkPage(page) {
  return loadList(
    'external-works-page',
    { page, size: 8 },
    () => getExternalWorks({ page, size: 8 }),
  )
}

async function preloadAlbumIndex() {
  const [componentReady, albumResult] = await Promise.all([
    import('../views/AlbumListView.vue'),
    loadList(
      'albums-index',
      { page: 1, size: ALBUM_LIMIT },
      () => getAlbums({ page: 1, size: ALBUM_LIMIT }),
    ),
  ])

  const albums = albumResult.data?.records || []
  await waitForImages(albums.map((album) => getAlbumDiscArtworkUrl(album)))

  const songRequests = albums.map(
    (album) => () =>
      loadList(
        'album-songs',
        { page: 1, size: ALBUM_LIMIT, albumId: album.id },
        () =>
          getSongs({
            page: 1,
            size: ALBUM_LIMIT,
            albumId: album.id,
          }),
      ),
  )
  await Promise.allSettled(songRequests.map((request) => request()))

  return componentReady
}

export async function preloadRouteContent(route) {
  switch (route.name) {
    case 'albums':
      await preloadAlbumIndex()
      break
    case 'songs':
      await Promise.all([
        import('../views/SongListView.vue'),
        preloadSongPage(
          readPageNumber(route),
          readAlbumId(route),
          readKeyword(route),
        ),
        preloadAlbumOptions(),
      ])
      break
    case 'movies':
      await Promise.all([
        import('../views/MovieListView.vue'),
        preloadMoviePage(readPageNumber(route)),
      ])
      break
    case 'books':
      await Promise.all([
        import('../views/BookListView.vue'),
        preloadBookPage(readPageNumber(route)),
      ])
      break
    case 'awards':
      await Promise.all([
        import('../views/AwardListView.vue'),
        preloadAwardPage(readPageNumber(route)),
      ])
      break
    case 'external-works':
      await Promise.all([
        import('../views/ExternalWorkListView.vue'),
        preloadExternalWorkPage(readPageNumber(route)),
      ])
      break
    default:
      break
  }
}
