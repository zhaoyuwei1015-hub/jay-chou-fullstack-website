import { songGalleryImages } from './galleryImages'

const ALBUM_STILL_COUNT = songGalleryImages.length

function hashText(value) {
  return Array.from(String(value || '')).reduce(
    (hash, character, index) =>
      (hash * 31 + character.codePointAt(0) + index * 17) >>> 0,
    7,
  )
}

export function getAlbumStills(title, count = 6) {
  const safeCount = Math.min(ALBUM_STILL_COUNT, Math.max(1, count))
  const seed = hashText(title)
  const step = 7 + seed % 11
  const selected = []
  const used = new Set()

  for (let offset = 0; selected.length < safeCount && offset < ALBUM_STILL_COUNT; offset += 1) {
    const index = (seed + offset * step) % ALBUM_STILL_COUNT
    if (used.has(index)) continue
    used.add(index)
    selected.push({
      ...songGalleryImages[index],
      url: songGalleryImages[index].previewUrl,
      slot: selected.length,
      alt: `《${title}》影像画面 ${selected.length + 1}`,
    })
  }

  for (let index = 0; selected.length < safeCount && index < ALBUM_STILL_COUNT; index += 1) {
    if (used.has(index)) continue
    used.add(index)
    selected.push({
      ...songGalleryImages[index],
      url: songGalleryImages[index].previewUrl,
      slot: selected.length,
      alt: `《${title}》影像画面 ${selected.length + 1}`,
    })
  }

  return selected
}
