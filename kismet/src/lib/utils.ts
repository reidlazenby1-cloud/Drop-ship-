import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Rounded, human distance. Input is already rounded to 5 km server-side; we never show exact distance. */
export function formatDistance(km: number | null | undefined, unit: 'mi' | 'km' = 'mi'): string | null {
  if (km === null || km === undefined) return null
  if (km <= 2) return 'In your city'
  if (unit === 'km') return `~${Math.max(5, Math.round(km / 5) * 5)} km away`
  const miles = km * 0.621371
  return `~${Math.max(5, Math.round(miles / 5) * 5)} mi away`
}

export function formatHeight(cm: number | null | undefined, unit: 'mi' | 'km' = 'mi'): string | null {
  if (!cm) return null
  if (unit === 'km') return `${cm} cm`
  const totalInches = Math.round(cm / 2.54)
  return `${Math.floor(totalInches / 12)}'${totalInches % 12}"`
}

export function timeAgo(iso: string | Date, now: Date = new Date()): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso
  const seconds = Math.max(0, Math.round((now.getTime() - date.getTime()) / 1000))
  if (seconds < 45) return 'now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d`
  const weeks = Math.round(days / 7)
  if (weeks < 5) return `${weeks}w`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function formatCountdown(target: string | Date, now: Date = new Date()): string {
  const ms = new Date(target).getTime() - now.getTime()
  if (ms <= 0) return 'now'
  const minutes = Math.ceil(ms / 60000)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours < 24) return rest ? `${hours}h ${rest}m` : `${hours}h`
  const days = Math.floor(hours / 24)
  return `${days}d ${hours % 24}h`
}

export function ageFromBirthdate(birthdate: string | Date, today: Date = new Date()): number {
  const dob = typeof birthdate === 'string' ? new Date(`${birthdate}T00:00:00`) : birthdate
  let age = today.getFullYear() - dob.getFullYear()
  const m = today.getMonth() - dob.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--
  return age
}

export function initials(name: string | null | undefined): string {
  return (name ?? '?').trim().charAt(0).toUpperCase() || '?'
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}
