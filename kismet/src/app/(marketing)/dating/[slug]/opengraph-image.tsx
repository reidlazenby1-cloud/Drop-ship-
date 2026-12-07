import { datingShareAlt, renderDatingShareImage } from '@/components/marketing/dating/share-image'
import { DATING_PAGES } from '@/config/dating'
import { SHARE_IMAGE_SIZE } from '@/lib/share-image'

export const contentType = 'image/png'

export function generateStaticParams() {
  return DATING_PAGES.map((p) => ({ slug: p.slug }))
}

/** One card per page, with alt text that names the city or topic. */
export async function generateImageMetadata({ params }: { params: Promise<{ slug: string }> | { slug: string } }) {
  const { slug } = await params
  return [{ id: 'card', alt: datingShareAlt(slug), size: SHARE_IMAGE_SIZE, contentType }]
}

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  return renderDatingShareImage((await params).slug)
}
