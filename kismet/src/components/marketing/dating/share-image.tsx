import { ImageResponse } from 'next/og'
import { radarPoints, radarRings } from '@/components/marketing/dating/radar'
import { brand } from '@/config/brand'
import { DEFAULT_DISTANCE_MI, getDatingPage, type Metro } from '@/config/dating'
import { Mark, SHARE_IMAGE_SIZE, shareImageFonts } from '@/lib/share-image'

const ROSE = '#e11d52'
const ROSE_SOFT = '#fb7190'
const INK = '#120e0f'
const CREAM = '#faf7f6'
const MUTED = '#c8bfbc'

export function datingShareAlt(slug: string) {
  const page = getDatingPage(slug)
  if (!page) return `${brand.name}: ${brand.tagline}`
  return page.kind === 'metro'
    ? `Dating in ${page.label} on ${brand.name}: a map of ${page.name} and the nearby cities within the default ${DEFAULT_DISTANCE_MI}-mile distance.`
    : `${page.name} on ${brand.name}: ${page.title}`
}

function Glows() {
  return (
    <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: 'absolute', top: 0, left: 0 }}>
      <defs>
        <radialGradient id="rose" cx="960" cy="120" r="620" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={ROSE} stopOpacity="0.38" />
          <stop offset="1" stopColor={ROSE} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="iris" cx="40" cy="660" r="520" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.2" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#rose)" />
      <rect width="1200" height="630" fill="url(#iris)" />
    </svg>
  )
}

function Copy({ eyebrow, title, accent, footer }: { eyebrow: string; title: string; accent: string; footer: string }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: 660,
        flexShrink: 0,
        padding: '60px 0 60px 72px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Mark size={52} />
        <div style={{ fontFamily: 'Fraunces', fontSize: 42 }}>{brand.name}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', fontSize: 20, fontWeight: 800, letterSpacing: 4, color: ROSE_SOFT }}>
          {eyebrow.toUpperCase()}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 14,
            fontFamily: 'Fraunces',
            fontSize: title.length <= 10 ? 104 : title.length <= 16 ? 80 : 72,
            lineHeight: 1.02,
            letterSpacing: -2,
          }}
        >
          {title}
        </div>
        <div style={{ display: 'flex', marginTop: 8, fontFamily: 'Fraunces', fontSize: 52, color: ROSE_SOFT }}>
          {accent}
        </div>
      </div>
      <div style={{ display: 'flex', fontSize: 24, fontWeight: 600, color: MUTED }}>{footer}</div>
    </div>
  )
}

function Radar({ metro }: { metro: Metro }) {
  const R = 220
  const size = 500
  const c = size / 2
  const points = radarPoints(metro, R, { fontSize: 17, maxLabels: 4 })
  // The image renderer draws SVG shapes but not SVG <text>, so labels are positioned HTML on top of the drawing.
  const label = (style: React.CSSProperties, text: string, key: string) => (
    <div key={key} style={{ position: 'absolute', display: 'flex', lineHeight: 1, whiteSpace: 'nowrap', ...style }}>
      {text}
    </div>
  )
  return (
    <div style={{ position: 'absolute', top: 65, left: 660, display: 'flex', width: size, height: size }}>
      <div style={{ position: 'relative', display: 'flex', width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ position: 'absolute', top: 0, left: 0 }}
        >
          <defs>
            <radialGradient id="disc" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor={ROSE} stopOpacity="0.22" />
              <stop offset="1" stopColor={ROSE} stopOpacity="0.02" />
            </radialGradient>
          </defs>
          <circle cx={c} cy={c} r={R} fill="url(#disc)" />
          {radarRings(R).map((ring) => (
            <circle
              key={ring.miles}
              cx={c}
              cy={c}
              r={ring.r}
              fill="none"
              stroke={ring.miles === 50 ? ROSE_SOFT : 'rgba(255,255,255,0.18)'}
              strokeOpacity={ring.miles === 50 ? 0.7 : 1}
              strokeWidth={ring.miles === 50 ? 2.5 : 1.5}
              strokeDasharray={ring.miles === 50 ? undefined : '4 6'}
            />
          ))}
          {points.map((p) => (
            <circle key={p.id} cx={c + p.x} cy={c + p.y} r={6} fill={CREAM} fillOpacity={0.9} />
          ))}
          <circle cx={c - 9} cy={c} r={16} fill="none" stroke={CREAM} strokeWidth={3} />
          <circle cx={c + 9} cy={c} r={16} fill="none" stroke={ROSE_SOFT} strokeWidth={3} />
          <path d={`M${c} ${c - 13.3}A16 16 0 0 1 ${c} ${c + 13.3}A16 16 0 0 1 ${c} ${c - 13.3}Z`} fill={ROSE_SOFT} />
        </svg>
        {radarRings(R).map((ring) =>
          label(
            { left: c + 6, top: c - ring.r + 7, color: MUTED, fontSize: 15, fontWeight: 800 },
            `${ring.miles} mi`,
            `ring-${ring.miles}`,
          ),
        )}
        {points
          .filter((p) => p.label)
          .map((p) =>
            label(
              {
                top: c + p.y - 9,
                ...(p.anchor === 'start' ? { left: c + p.x + 12 } : { right: size - (c + p.x - 12) }),
                color: CREAM,
                fontSize: 17,
                fontWeight: 600,
              },
              p.name,
              `place-${p.id}`,
            ),
          )}
        {label(
          { left: 0, width: size, justifyContent: 'center', top: c + 26, color: CREAM, fontSize: 22, fontWeight: 800 },
          metro.name,
          'center',
        )}
      </div>
    </div>
  )
}

function Venn() {
  // Two circles at a rare-match overlap, the shared middle lit like the in-app orb.
  const r = 150
  const sep = 0.86 * r
  const cx = 250
  const cy = 250
  const l = cx - sep / 2
  const rt = cx + sep / 2
  const half = Math.sqrt(r * r - (sep / 2) ** 2)
  const lens = `M${cx} ${cy - half}A${r} ${r} 0 0 1 ${cx} ${cy + half}A${r} ${r} 0 0 1 ${cx} ${cy - half}Z`
  return (
    <div style={{ position: 'absolute', top: 65, left: 650, display: 'flex', width: 500, height: 500 }}>
      <svg width="500" height="500" viewBox="0 0 500 500">
        <defs>
          <radialGradient id="lens" cx="50%" cy="38%" r="70%">
            <stop offset="0" stopColor="#fda4b4" />
            <stop offset="0.5" stopColor="#f43f68" />
            <stop offset="1" stopColor="#9f123f" />
          </radialGradient>
          <radialGradient id="bloom" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor={ROSE} stopOpacity="0.45" />
            <stop offset="1" stopColor={ROSE} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={230} fill="url(#bloom)" />
        <circle cx={l} cy={cy} r={r} fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.4)" strokeWidth={3} />
        <circle cx={rt} cy={cy} r={r} fill="rgba(244,63,104,0.09)" stroke={ROSE_SOFT} strokeWidth={3} />
        <path d={lens} fill="url(#lens)" stroke="rgba(255,255,255,0.75)" strokeWidth={3} />
      </svg>
    </div>
  )
}

/** The 1200×630 card for a /dating page: the city's map for metros, the logo's circles for intents. */
export async function renderDatingShareImage(slug: string) {
  const page = getDatingPage(slug)
  const content =
    page?.kind === 'metro' ? (
      <>
        <Copy
          eyebrow={`Dating in ${page.state}`}
          title={page.name}
          accent="without the guesswork."
          footer={`${brand.signatureFeature} scores · Verified badges · Daily picks`}
        />
        <Radar metro={page} />
      </>
    ) : (
      <>
        <Copy
          eyebrow="Intention-first dating"
          title={page?.name ?? brand.name}
          accent="without the guesswork."
          footer={`${brand.signatureFeature} scores · Verified badges · Daily picks`}
        />
        <Venn />
      </>
    )

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        backgroundColor: INK,
        color: CREAM,
        fontFamily: 'Manrope',
      }}
    >
      <Glows />
      {content}
    </div>,
    { ...SHARE_IMAGE_SIZE, fonts: await shareImageFonts() },
  )
}
