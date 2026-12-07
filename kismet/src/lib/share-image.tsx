import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { brand } from '@/config/brand'
import { SHOWCASE_PEOPLE, SHOWCASE_YOU, showcaseScore } from '@/config/showcase'
import { GOALS, scoreTier } from '@/lib/compat'
import { SHARE_IMAGE_ALT } from '@/lib/seo'

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 }
export { SHARE_IMAGE_ALT }

const ROSE = '#e11d52'
const ROSE_SOFT = '#fb7190'
const INK = '#120e0f'
const CREAM = '#faf7f6'
const MUTED = '#c8bfbc'

// Fonts ship with the repo (SIL Open Font License, see src/assets/fonts) so the image never depends on a network fetch.
const fontDir = join(process.cwd(), 'src/assets/fonts')
const fonts = Promise.all([
  readFile(join(fontDir, 'Fraunces-SemiBold.woff')),
  readFile(join(fontDir, 'Manrope-SemiBold.ttf')),
  readFile(join(fontDir, 'Manrope-ExtraBold.ttf')),
])

const HEART =
  'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z'

/** The three faces every share card uses, ready for ImageResponse's `fonts` option. */
export async function shareImageFonts() {
  const [display, semibold, extrabold] = await fonts
  return [
    { name: 'Fraunces', data: display, weight: 600 as const, style: 'normal' as const },
    { name: 'Manrope', data: semibold, weight: 600 as const, style: 'normal' as const },
    { name: 'Manrope', data: extrabold, weight: 800 as const, style: 'normal' as const },
  ]
}

export function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="9" fill={ROSE} />
      <circle cx="12.5" cy="16" r="7" fill="none" stroke="#fff" strokeWidth="2.25" />
      <circle cx="19.5" cy="16" r="7" fill="none" stroke="#fff" strokeWidth="2.25" />
      <path d="M16 9.94A7 7 0 0 1 16 22.06A7 7 0 0 1 16 9.94Z" fill="#fff" />
    </svg>
  )
}

function Avatar({ initial, tint, overlap }: { initial: string; tint: string; overlap?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 64,
        height: 64,
        marginLeft: overlap ? -18 : 0,
        borderRadius: 999,
        border: `5px solid #221b1c`,
        backgroundImage: tint,
        color: '#fff',
        fontFamily: 'Fraunces',
        fontSize: 30,
      }}
    >
      {initial}
    </div>
  )
}

function Dial({ value }: { value: number }) {
  const r = 46
  const c = 2 * Math.PI * r
  return (
    <div style={{ display: 'flex', position: 'relative', width: 116, height: 116 }}>
      <svg width="116" height="116" viewBox="0 0 116 116">
        <circle cx="58" cy="58" r={r} stroke="rgba(255,255,255,0.12)" strokeWidth="11" fill="none" />
        <circle
          cx="58"
          cy="58"
          r={r}
          stroke={ROSE_SOFT}
          strokeWidth="11"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - value / 100)}
          transform="rotate(-90 58 58)"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 116,
          height: 116,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ fontFamily: 'Fraunces', fontSize: 44, lineHeight: 1 }}>{String(value)}</div>
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, color: '#fda4b4' }}>MATCH</div>
      </div>
    </div>
  )
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 17 }}>
      <div style={{ display: 'flex', width: 120, color: MUTED }}>{label}</div>
      <div
        style={{
          display: 'flex',
          flex: 1,
          height: 10,
          borderRadius: 999,
          backgroundColor: 'rgba(255,255,255,0.1)',
        }}
      >
        <div
          style={{ display: 'flex', width: `${value}%`, height: 10, borderRadius: 999, backgroundColor: ROSE_SOFT }}
        />
      </div>
      <div style={{ display: 'flex', width: 36, justifyContent: 'flex-end', fontWeight: 800 }}>{String(value)}</div>
    </div>
  )
}

/** The 1200×630 card used for Open Graph and X previews of every public page. */
export async function renderShareImage() {
  const maya = SHOWCASE_PEOPLE[0]!
  const { score, reasons } = showcaseScore(SHOWCASE_YOU, maya)
  const tier = scoreTier(score.total)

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
      {/* Glows as SVG gradients: resvg renders these smoothly, CSS radial gradients band in Satori. */}
      <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: 'absolute', top: 0, left: 0 }}>
        <defs>
          <radialGradient id="rose" cx="980" cy="80" r="600" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={ROSE} stopOpacity="0.42" />
            <stop offset="1" stopColor={ROSE} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="iris" cx="40" cy="660" r="500" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.22" />
            <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="630" fill="url(#rose)" />
        <rect width="1200" height="630" fill="url(#iris)" />
      </svg>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: 640,
          padding: '60px 0 60px 72px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Mark size={56} />
          <div style={{ fontFamily: 'Fraunces', fontSize: 46 }}>{brand.name}</div>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'Fraunces',
            fontSize: 92,
            lineHeight: 1.02,
            letterSpacing: -2,
          }}
        >
          <div>Dating without</div>
          <div style={{ display: 'flex' }}>
            <span>the&nbsp;</span>
            <span style={{ color: ROSE_SOFT }}>guesswork.</span>
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, fontWeight: 600, color: MUTED }}>{brand.shortPitch}</div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, paddingRight: 56 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: 452,
            padding: 30,
            borderRadius: 36,
            border: '2px solid rgba(255,255,255,0.12)',
            backgroundColor: 'rgba(255,255,255,0.06)',
            transform: 'rotate(2deg)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex' }}>
                <Avatar initial={SHOWCASE_YOU.initial} tint={SHOWCASE_YOU.tint} />
                <Avatar initial={maya.initial} tint={maya.tint} overlap />
              </div>
              <div
                style={{
                  display: 'flex',
                  marginTop: 16,
                  fontSize: 14,
                  fontWeight: 800,
                  letterSpacing: 3,
                  color: '#fda4b4',
                }}
              >
                {brand.signatureFeature.toUpperCase()}
              </div>
              <div style={{ display: 'flex', marginTop: 4, fontFamily: 'Fraunces', fontSize: 42, lineHeight: 1 }}>
                {tier.label}
              </div>
              <div style={{ display: 'flex', marginTop: 8, fontSize: 16, color: MUTED }}>
                {`${maya.name}, ${maya.age} · ${maya.city} · ${GOALS[maya.looking_for].short}`}
              </div>
            </div>
            <Dial value={score.total} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 24 }}>
            <Bar label="Looking for" value={score.goal} />
            <Bar label="Lifestyle" value={score.lifestyle} />
            <Bar label="Interests" value={score.interests} />
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              marginTop: 22,
              padding: '14px 18px',
              borderRadius: 18,
              backgroundColor: 'rgba(255,255,255,0.07)',
              fontSize: 17,
              fontWeight: 600,
            }}
          >
            {reasons.slice(0, 3).map((reason) => (
              <div key={reason} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path d={HEART} fill={ROSE_SOFT} />
                </svg>
                <div style={{ display: 'flex' }}>{reason}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>,
    {
      ...SHARE_IMAGE_SIZE,
      fonts: await shareImageFonts(),
    },
  )
}
