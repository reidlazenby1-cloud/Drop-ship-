'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronRight, Lightbulb, PencilLine, RefreshCw, Shuffle, X } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/input'
import type { PromptDraft } from '@/components/profile/prompt-editor'
import type { PromptOption } from '@/lib/data/catalog'
import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { coachAnswer, promptMixTip } from './prompt-coach'

const CATEGORY_LABEL: Record<string, string> = { about: 'About me', dating: 'Dating', fun: 'Just for fun' }
const MAX_ANSWER = 200
/** The coach waits for a pause in typing, so it reads finished thoughts rather than half-words. */
const COACH_DELAY_MS = 650

function useSettled<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return settled
}

/**
 * Three prompt slots, each with a coach underneath that reads the answer as it's typed. Choosing a prompt
 * works like the profile editor (a sheet grouped by category); the coach never blocks continuing.
 */
export function PromptComposer({
  prompts,
  value,
  onChange,
}: {
  prompts: PromptOption[]
  value: (PromptDraft | null)[]
  onChange: (value: (PromptDraft | null)[]) => void
}) {
  const [pickerSlot, setPickerSlot] = useState<number | null>(null)
  const byId = useMemo(() => new Map(prompts.map((p) => [p.id, p])), [prompts])
  const used = new Set(value.filter(Boolean).map((d) => d!.prompt_id))
  const grouped = useMemo(() => {
    const groups = new Map<string, PromptOption[]>()
    for (const p of prompts) groups.set(p.category, [...(groups.get(p.category) ?? []), p])
    return [...groups.entries()]
  }, [prompts])
  const mixTip = promptMixTip(value.map((d) => (d ? byId.get(d.prompt_id)?.category : null)))

  const setSlot = (index: number, draft: PromptDraft | null) => {
    const next = [0, 1, 2].map((i) => value[i] ?? null)
    next[index] = draft
    onChange(next)
  }

  /** "Surprise me": steps through the unused prompts in a scattered order, a different one each tap. */
  const [surprises, setSurprises] = useState(0)
  const surprise = (index: number) => {
    const open = prompts.filter((p) => !used.has(p.id))
    if (!open.length) return
    const pick = open[(surprises * 7 + index * 5 + 3) % open.length]!
    setSurprises((n) => n + 1)
    setSlot(index, { prompt_id: pick.id, answer: value[index]?.answer ?? '' })
  }

  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((index) => {
        const draft = value[index]
        const prompt = draft ? byId.get(draft.prompt_id) : null
        if (!draft || !prompt) {
          return (
            <div key={index} className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => setPickerSlot(index)}
                className="border-foreground/20 hover:border-primary flex flex-1 items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-5 text-left transition"
              >
                <span>
                  <span className="text-muted-foreground block text-xs font-bold tracking-wider uppercase">
                    Prompt {index + 1}
                  </span>
                  <span className="mt-1 block text-base font-bold">Pick a prompt</span>
                </span>
                <ChevronRight className="text-muted-foreground size-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => surprise(index)}
                aria-label={`Surprise me with a prompt for slot ${index + 1}`}
                title="Surprise me"
                className="border-foreground/20 hover:border-primary text-muted-foreground hover:text-foreground flex w-14 items-center justify-center rounded-2xl border-2 border-dashed transition"
              >
                <Shuffle className="size-5" aria-hidden />
              </button>
            </div>
          )
        }
        return (
          <PromptCard
            key={index}
            index={index}
            prompt={prompt}
            draft={draft}
            onPick={() => setPickerSlot(index)}
            onRemove={() => setSlot(index, null)}
            onAnswer={(answer) => setSlot(index, { ...draft, answer })}
          />
        )
      })}

      <AnimatePresence initial={false}>
        {mixTip ? (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-muted-foreground flex gap-2 text-sm"
          >
            <Lightbulb className="text-gold mt-0.5 size-4 shrink-0" aria-hidden /> {mixTip}
          </motion.p>
        ) : null}
      </AnimatePresence>

      <Sheet open={pickerSlot !== null} onOpenChange={(o) => (!o ? setPickerSlot(null) : undefined)}>
        <SheetContent>
          <SheetTitle>Pick a prompt</SheetTitle>
          <SheetDescription>Answer like you&apos;d talk on a first date. Specific beats clever.</SheetDescription>
          <div className="mt-4 flex flex-col gap-6">
            {grouped.map(([category, items]) => (
              <section key={category} aria-label={CATEGORY_LABEL[category] ?? category}>
                <h3 className="text-muted-foreground mb-2 text-xs font-black tracking-widest uppercase">
                  {CATEGORY_LABEL[category] ?? category}
                </h3>
                <ul className="flex flex-col gap-1.5">
                  {items.map((p) => {
                    const takenElsewhere = used.has(p.id) && value[pickerSlot ?? -1]?.prompt_id !== p.id
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          disabled={takenElsewhere}
                          onClick={() => {
                            if (pickerSlot === null) return
                            setSlot(pickerSlot, { prompt_id: p.id, answer: value[pickerSlot]?.answer ?? '' })
                            setPickerSlot(null)
                          }}
                          className="hover:bg-foreground/8 w-full rounded-xl px-3 py-3 text-left text-base font-semibold transition disabled:opacity-35"
                        >
                          {p.body}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function PromptCard({
  index,
  prompt,
  draft,
  onPick,
  onRemove,
  onAnswer,
}: {
  index: number
  prompt: PromptOption
  draft: PromptDraft
  onPick: () => void
  onRemove: () => void
  onAnswer: (answer: string) => void
}) {
  const coachId = useId()
  const [seed, setSeed] = useState(index)
  const settled = useSettled(draft.answer, COACH_DELAY_MS)
  const result = coachAnswer(prompt.id, settled, seed)
  const length = draft.answer.length

  return (
    <div className="border-border bg-card focus-within:border-ring rounded-2xl border-2 p-4 transition">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onPick}
          aria-label={`${prompt.body} (change prompt)`}
          className="group text-link flex items-center gap-1.5 text-left text-sm font-bold"
        >
          {prompt.body}
          <PencilLine className="size-3.5 opacity-60 group-hover:opacity-100" aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`Remove prompt ${index + 1}`}
          onClick={onRemove}
          className="text-muted-foreground hover:bg-foreground/10 hover:text-foreground rounded-full p-1"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <Textarea
        aria-label={prompt.body}
        aria-describedby={coachId}
        value={draft.answer}
        maxLength={MAX_ANSWER}
        placeholder={prompt.placeholder}
        onChange={(e) => onAnswer(e.target.value)}
        className="mt-2 min-h-20 border-0 bg-transparent px-0 text-lg font-semibold focus-visible:border-0"
      />
      <div className="flex items-start justify-between gap-3">
        <div id={coachId} className="min-w-0 flex-1" aria-live="polite" aria-atomic="true">
          <AnimatePresence mode="wait" initial={false}>
            {result.state === 'tip' ? (
              <motion.div
                key={`${result.tip.id}-${result.tip.idea}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={springs.smooth}
                className="bg-muted/70 rounded-xl p-3 text-sm"
                data-testid="prompt-coach"
              >
                <p className="flex gap-2">
                  <Lightbulb className="text-gold mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <span className="font-extrabold">{result.tip.title}.</span>{' '}
                    <span className="text-muted-foreground">{result.tip.body}</span>
                  </span>
                </p>
                <p className="text-muted-foreground mt-2 pl-6">
                  <span className="text-foreground font-bold">Idea:</span> {result.tip.idea}
                </p>
                <button
                  type="button"
                  onClick={() => setSeed((s) => s + 1)}
                  className="text-link mt-1.5 ml-6 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                >
                  <RefreshCw className="size-3" aria-hidden /> Another idea
                </button>
              </motion.div>
            ) : result.state === 'strong' ? (
              <motion.p
                key="strong"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={springs.smooth}
                className="text-success flex items-center gap-1.5 text-sm font-bold"
                data-testid="prompt-coach"
              >
                <Check className="size-4" aria-hidden strokeWidth={3} /> {result.message}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
        <span
          className={cn(
            'text-muted-foreground shrink-0 pt-0.5 text-xs tabular-nums',
            length > MAX_ANSWER - 20 && 'text-accent',
          )}
        >
          {length}/{MAX_ANSWER}
        </span>
      </div>
    </div>
  )
}
