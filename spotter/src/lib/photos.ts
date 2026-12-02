import { publicEnv } from '@/lib/env'

export type PhotoStatus = 'pending' | 'approved' | 'rejected'

/** Approved photos live in the public CDN bucket. Pending ones need a signed URL (owner/staff only). */
export function publicPhotoUrl(path: string | null | undefined): string | null {
  if (!path) return null
  return `${publicEnv.supabaseUrl}/storage/v1/object/public/photos/${path}`
}

export const PHOTO_SIZE = { width: 1080, height: 1350, thumbWidth: 360, thumbHeight: 450 } as const
export const MIN_PHOTOS = 3
export const MAX_PHOTOS = 6
