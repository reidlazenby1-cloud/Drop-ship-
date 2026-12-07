import Link from 'next/link'
import { ArrowRight, Check, Lightbulb, X } from 'lucide-react'
import type { Guide, GuideBlock } from '@/config/guides'

function Block({ block }: { block: GuideBlock }) {
  switch (block.type) {
    case 'p':
      return (
        <p>
          {block.text}
          {block.link ? (
            <>
              {' '}
              <Link href={block.link.href} className="text-link font-semibold underline underline-offset-4">
                {block.link.label}
              </Link>
            </>
          ) : null}
        </p>
      )
    case 'list':
      return (
        <ul className="grid gap-2.5">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3">
              <span aria-hidden className="bg-brand-500 mt-[0.6rem] size-1.5 shrink-0 rounded-full" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )
    case 'steps':
      return (
        <ol className="grid gap-3">
          {block.items.map((item, i) => (
            <li key={item.title} className="border-border bg-card flex gap-4 rounded-3xl border p-5">
              <span className="font-display text-link text-2xl leading-none font-semibold tabular-nums">{i + 1}</span>
              <div>
                <p className="text-foreground font-extrabold">{item.title}</p>
                <p className="text-muted-foreground mt-1">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )
    case 'compare':
      return (
        <figure className="border-border bg-card overflow-hidden rounded-3xl border">
          <div className="grid sm:grid-cols-2">
            <div className="border-border border-b p-5 sm:border-r sm:border-b-0">
              <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-black tracking-widest uppercase">
                <X aria-hidden className="size-3.5" /> Easy to scroll past
              </p>
              <p className="text-muted-foreground mt-2">{block.weak}</p>
            </div>
            <div className="bg-brand-500/[0.07] p-5">
              <p className="text-link flex items-center gap-1.5 text-xs font-black tracking-widest uppercase">
                <Check aria-hidden className="size-3.5" /> Easy to reply to
              </p>
              <p className="text-foreground mt-2 font-semibold">{block.strong}</p>
            </div>
          </div>
          <figcaption className="border-border text-muted-foreground border-t px-5 py-3 text-sm">
            {block.why}
          </figcaption>
        </figure>
      )
    case 'tip':
      return (
        <p className="bg-gold/10 border-gold/40 flex gap-3 rounded-2xl border p-4 text-[15px]">
          <Lightbulb aria-hidden className="text-gold mt-0.5 size-5 shrink-0" />
          <span>{block.text}</span>
        </p>
      )
  }
}

export function GuideBody({ guide }: { guide: Guide }) {
  return (
    <div className="text-foreground/90 text-[17px] leading-relaxed">
      {guide.sections.map((section) => (
        <section key={section.heading} className="mt-12 first:mt-0">
          <h2 className="font-display text-foreground text-[1.9rem] leading-[1.1] font-semibold">{section.heading}</h2>
          <div className="mt-5 grid gap-5">
            {section.blocks.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

export function GuideCard({ guide, minutes }: { guide: Guide; minutes: number }) {
  return (
    <Link
      href={`/guides/${guide.slug}`}
      className="group border-border bg-card hover:border-foreground/25 flex h-full flex-col rounded-[2rem] border p-6 transition"
    >
      <p className="text-link text-xs font-black tracking-[0.18em] uppercase">{guide.category}</p>
      <h3 className="font-display mt-3 text-2xl leading-[1.1] font-semibold text-balance">{guide.title}</h3>
      <p className="text-muted-foreground mt-3 flex-1 text-[15px]">{guide.description}</p>
      <p className="mt-5 flex items-center justify-between text-sm font-bold">
        <span className="text-muted-foreground">{minutes} min read</span>
        <span className="text-link flex items-center gap-1">
          Read <ArrowRight aria-hidden className="size-4 transition group-hover:translate-x-0.5" />
        </span>
      </p>
    </Link>
  )
}
