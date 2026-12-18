const galleryImageModules = import.meta.glob(
  '../../../媒体素材/albums/高清图片/*.{jpg,jpeg,png,webp}',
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

export const songGalleryImages = Object.freeze(
  Object.entries(galleryImageModules)
    .sort(compareSourceNames)
    .map(([path, url], index) => ({
      index,
      url,
      sourceName: sourceFileName(path),
    })),
)
