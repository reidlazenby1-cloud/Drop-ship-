/**
 * Generates every app icon from the two-circle mark (src/components/brand/logo.tsx):
 * PWA and maskable icons, home-screen shortcut icons, the Android notification badge, the Apple touch icon,
 * icon.svg and a multi-size favicon.ico.
 *
 *   npm run icons
 *
 * Re-run after changing the mark or the brand colors, then commit the output.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Heart, MessageCircle, type LucideProps } from 'lucide-react'
import { VennIcon } from '../src/components/brand/venn-icon'
import sharp from 'sharp'

const ROSE = '#e11d52'
const WHITE = '#ffffff'
const root = join(__dirname, '..')
const iconsDir = join(root, 'public/icons')
const appDir = join(root, 'src/app')

const GLYPH = [
  `<circle cx="12.5" cy="16" r="7" fill="none" stroke="${WHITE}" stroke-width="2.25"/>`,
  `<circle cx="19.5" cy="16" r="7" fill="none" stroke="${WHITE}" stroke-width="2.25"/>`,
  `<path d="M16 9.94A7 7 0 0 1 16 22.06A7 7 0 0 1 16 9.94Z" fill="${WHITE}"/>`,
].join('')

const svg32 = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${body}</svg>`

/** The mark as drawn in the app: a rounded rose tile with transparent corners. */
const plate = svg32(`<rect width="32" height="32" rx="9" fill="${ROSE}"/>${GLYPH}`)

/** Full-bleed square for platforms that apply their own mask; the glyph shrinks to sit inside the safe zone. */
const bleed = (scale: number) =>
  svg32(
    `<rect width="32" height="32" fill="${ROSE}"/><g transform="translate(16 16) scale(${scale}) translate(-16 -16)">${GLYPH}</g>`,
  )

/** Android's status-bar badge: the glyph alone, white on transparent (Android tints it). */
const badge = svg32(`<g transform="translate(16 16) scale(1.3) translate(-16 -16)">${GLYPH}</g>`)

/** Shortcut icons reuse the app's tab icons on a rose tile. */
function shortcut(icon: React.ComponentType<LucideProps>) {
  const glyph = renderToStaticMarkup(createElement(icon, { size: 48, color: WHITE, strokeWidth: 2.25, fill: 'none' }))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${ROSE}"/><g transform="translate(24 24)">${glyph}</g></svg>`
}

async function png(svg: string, size: number) {
  const viewBox = Number(/viewBox="0 0 (\d+)/.exec(svg)?.[1] ?? 32)
  return sharp(Buffer.from(svg), { density: Math.ceil((72 * size) / viewBox) })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer()
}

/** A .ico is a tiny directory of PNGs (supported by every browser that matters). */
function ico(images: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  const dir = Buffer.alloc(16 * images.length)
  let offset = header.length + dir.length
  images.forEach(({ size, data }, i) => {
    const o = i * 16
    dir.writeUInt8(size >= 256 ? 0 : size, o)
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1)
    dir.writeUInt16LE(1, o + 4)
    dir.writeUInt16LE(32, o + 6)
    dir.writeUInt32LE(data.length, o + 8)
    dir.writeUInt32LE(offset, o + 12)
    offset += data.length
  })
  return Buffer.concat([header, dir, ...images.map((image) => image.data)])
}

async function main() {
  await mkdir(iconsDir, { recursive: true })
  const outputs: [string, Buffer | string][] = [
    [join(iconsDir, 'icon-192.png'), await png(plate, 192)],
    [join(iconsDir, 'icon-512.png'), await png(plate, 512)],
    [join(iconsDir, 'icon-maskable-192.png'), await png(bleed(0.75), 192)],
    [join(iconsDir, 'icon-maskable-512.png'), await png(bleed(0.75), 512)],
    [join(iconsDir, 'badge-96.png'), await png(badge, 96)],
    [join(iconsDir, 'shortcut-discover.png'), await png(shortcut(VennIcon), 96)],
    [join(iconsDir, 'shortcut-likes.png'), await png(shortcut(Heart), 96)],
    [join(iconsDir, 'shortcut-matches.png'), await png(shortcut(MessageCircle), 96)],
    [join(appDir, 'apple-icon.png'), await png(bleed(0.85), 180)],
    [join(appDir, 'icon.svg'), `${plate}\n`],
    [
      join(appDir, 'favicon.ico'),
      ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(plate, size) })))),
    ],
  ]
  for (const [path, data] of outputs) {
    await writeFile(path, data)
    console.log(`  ${path.replace(`${root}/`, '')}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
