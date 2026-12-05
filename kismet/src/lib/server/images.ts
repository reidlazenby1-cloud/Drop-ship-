import 'server-only'
import sharp from 'sharp'

const ACCEPTED_FORMATS = new Set(['jpeg', 'png', 'webp', 'heif', 'avif', 'tiff'])

export type ProcessedPhoto = {
  full: Buffer
  thumb: Buffer
  blurDataUrl: string
  width: number
  height: number
}

/**
 * Normalizes an upload: honors EXIF orientation, then strips ALL metadata (EXIF, GPS, camera serials)
 * by re-encoding. Output is a 4:5 JPEG, a thumbnail and a tiny blurred placeholder.
 */
export async function processProfilePhoto(input: Buffer): Promise<ProcessedPhoto> {
  const base = sharp(input, { failOn: 'error', limitInputPixels: 50_000_000 }).rotate()
  const meta = await base.metadata()
  if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) throw new Error('unsupported_format')
  if ((meta.width ?? 0) < 320 || (meta.height ?? 0) < 320) throw new Error('image_too_small')

  const [full, thumb, blur] = await Promise.all([
    base
      .clone()
      .resize(1080, 1350, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer(),
    base
      .clone()
      .resize(360, 450, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 74, mozjpeg: true })
      .toBuffer(),
    base.clone().resize(16, 20, { fit: 'cover' }).blur(1.2).jpeg({ quality: 45 }).toBuffer(),
  ])
  return { full, thumb, blurDataUrl: `data:image/jpeg;base64,${blur.toString('base64')}`, width: 1080, height: 1350 }
}

/** Chat images keep their aspect ratio (max 1600px on the long edge), metadata stripped. */
export async function processChatImage(input: Buffer): Promise<{ data: Buffer; width: number; height: number }> {
  const base = sharp(input, { failOn: 'error', limitInputPixels: 50_000_000 }).rotate()
  const meta = await base.metadata()
  if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) throw new Error('unsupported_format')
  const { data, info } = await base
    .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

/** Verification selfies: upright, metadata stripped, max 1280px on the long edge. Never public. */
export async function processSelfie(input: Buffer): Promise<Buffer> {
  const base = sharp(input, { failOn: 'error', limitInputPixels: 50_000_000 }).rotate()
  const meta = await base.metadata()
  if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) throw new Error('unsupported_format')
  if ((meta.width ?? 0) < 320 || (meta.height ?? 0) < 320) throw new Error('image_too_small')
  return base.resize(1280, 1280, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 84 }).toBuffer()
}
