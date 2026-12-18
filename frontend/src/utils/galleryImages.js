const galleryImageModules = import.meta.glob(
  '../../../媒体素材/albums/高清图片/*.{jpg,jpeg,png,webp}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)

const cardImageModules = import.meta.glob(
  '../assets/song-gallery-card/*.webp',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)

const previewImageModules = import.meta.glob(
  '../assets/song-gallery-preview/*.webp',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)

function sourceFileName(path) {
  return path.split('/').pop() || ''
}

function compareSourceNames([leftPath], [rightPath]) {
  return sourceFileName(leftPath).localeCompare(
    sourceFileName(rightPath),
    'zh-CN',
    {
      numeric: true,
      sensitivity: 'base',
    },
  )
}

function sortedModuleUrls(modules) {
  return Object.entries(modules)
    .sort(([leftPath], [rightPath]) =>
      sourceFileName(leftPath).localeCompare(sourceFileName(rightPath), 'en', {
        numeric: true,
      }),
    )
    .map(([, url]) => url)
}

const cardImageUrls = sortedModuleUrls(cardImageModules)
const previewImageUrls = sortedModuleUrls(previewImageModules)

export const songGalleryImages = Object.freeze(
  Object.entries(galleryImageModules)
    .sort(compareSourceNames)
    .map(([path, url], index) => ({
      index,
      url,
      cardUrl: cardImageUrls[index] || url,
      previewUrl: previewImageUrls[index] || url,
      originalUrl: url,
      sourceName: sourceFileName(path),
    })),
)
