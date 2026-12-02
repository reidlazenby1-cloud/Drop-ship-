export type PixelCrop = { x: number; y: number; width: number; height: number }

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('image_load_failed'))
    img.src = src
  })
}

/**
 * Renders the chosen crop to a JPEG (max 1600px tall). Re-encoding in the browser also drops EXIF
 * before upload; the server strips metadata again regardless.
 */
export async function cropToBlob(src: string, crop: PixelCrop, maxHeight = 1600): Promise<Blob> {
  const image = await loadImage(src)
  const scale = Math.min(1, maxHeight / crop.height)
  const width = Math.round(crop.width * scale)
  const height = Math.round(crop.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas_unavailable')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode_failed'))), 'image/jpeg', 0.9)
  })
}

/** Downscale any image (for chat) to at most `maxEdge` on the long side. */
export async function downscaleToBlob(file: File, maxEdge = 1600): Promise<Blob> {
  const src = URL.createObjectURL(file)
  try {
    const image = await loadImage(src)
    const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas_unavailable')
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode_failed'))), 'image/jpeg', 0.88)
    })
  } finally {
    URL.revokeObjectURL(src)
  }
}
