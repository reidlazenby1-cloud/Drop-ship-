'use client'

import { motion } from 'motion/react'
import { CHAPTERS, chapterPosition, chapterStates } from './flow-steps'
import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

/**
 * Five chapters, each a segment that fills as its steps are passed. The label names the chapter and, for
 * chapters with several steps, where you are inside it. Screen readers get the same as a list with the
 * current chapter marked.
 */
export function ChapterProgress({ current }: { current: number }) {
  const states = chapterStates(current)
  const position = chapterPosition(current)
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate text-sm font-extrabold">
          {position ? (
            <>
              <span className="text-muted-foreground text-[11px] font-black tracking-widest uppercase">
                Chapter {position.number} of {CHAPTERS.length}
              </span>
              <span className="text-muted-foreground mx-1.5" aria-hidden>
                ·
              </span>
              {position.chapter.title}
            </>
          ) : (
            <span className="text-muted-foreground text-[11px] font-black tracking-widest uppercase">Last step</span>
          )}
        </p>
        {position && position.steps > 1 ? (
          <p className="text-muted-foreground shrink-0 text-xs font-bold tabular-nums" aria-hidden>
            {position.step} of {position.steps}
          </p>
        ) : null}
      </div>
      <ol className="mt-2 flex gap-1.5" aria-label="Your profile, chapter by chapter">
        {states.map((chapter) => (
          <li
            key={chapter.id}
            aria-current={chapter.status === 'current' ? 'step' : undefined}
            className={cn(
              'bg-foreground/10 relative h-1.5 flex-1 overflow-hidden rounded-full',
              chapter.status === 'current' && 'bg-primary/25',
            )}
          >
            <span className="sr-only">
              {chapter.title}:{' '}
              {chapter.status === 'done'
                ? 'done'
                : chapter.status === 'current'
                  ? position && position.steps > 1
                    ? `in progress, step ${position.step} of ${position.steps}`
                    : 'in progress'
                  : 'not started'}
            </span>
            <motion.span
              aria-hidden
              className="bg-primary absolute inset-y-0 left-0 rounded-full"
              initial={false}
              animate={{ width: `${chapter.done * 100}%` }}
              transition={springs.smooth}
            />
          </li>
        ))}
      </ol>
    </div>
  )
}
