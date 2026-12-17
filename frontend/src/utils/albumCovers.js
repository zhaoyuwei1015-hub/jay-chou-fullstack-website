const albumCoverModules = import.meta.glob('../../../媒体素材/albums/covers/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const albumDiscModules = import.meta.glob('../assets/discs/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const albumCoverUrls = Object.fromEntries(
  Object.entries(albumCoverModules).map(([path, url]) => {
    const filename = path.split('/').pop() || ''
    return [filename.replace(/\.[^.]+$/, ''), url]
  }),
)

export const albumDiscUrls = Object.fromEntries(
  Object.entries(albumDiscModules).map(([path, url]) => {
    const filename = path.split('/').pop() || ''
    return [filename.replace(/\.[^.]+$/, ''), url]
  }),
)

export function getAlbumCoverUrl(album) {
  return album?.coverUrl || albumCoverUrls[album?.title] || ''
}

export function getAlbumDiscArtworkUrl(album) {
  return album?.discImageUrl || albumDiscUrls[album?.title] || getAlbumCoverUrl(album)
}
