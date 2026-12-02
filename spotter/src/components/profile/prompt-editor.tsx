'use client'

import { useMemo, useState } from 'react'
import { ChevronRight, PencilLine, X } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/input'
import type { PromptOption } from '@/lib/data/catalog'
import { cn } from '@/lib/utils'

export type PromptDraft = { prompt_id: string; answer: string }

const CATEGORY_LABEL: Record<string, string> = { training: 'In the gym', dating: 'Dating', life: 'Outside the gym' }
const MAX_ANSWER = 200

export function isPromptDraftComplete(drafts: (PromptDraft | null)[]) {
  return drafts.length === 3 && drafts.every((d) => d && d.prompt_id && d.answer.trim().length >= 2)
}

/** Three prompt slots. Pick a prompt from a sheet, then answer it inline. */
export function PromptEditor({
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

  const setSlot = (index: number, draft: PromptDraft | null) => {
    const next = [...value]
    next[index] = draft
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((index) => {
        const draft = value[index]
        const prompt = draft ? byId.get(draft.prompt_id) : null
        if (!draft || !prompt) {
          return (
            <button
              key={index}
              type="button"
              onClick={() => setPickerSlot(index)}
              className="border-foreground/20 hover:border-primary flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-5 text-left transition"
            >
              <span>
                <span className="text-muted-foreground block text-xs font-bold tracking-wider uppercase">
                  Prompt {index + 1}
                </span>
                <span className="mt-1 block text-base font-bold">Pick a prompt</span>
              </span>
              <ChevronRight className="text-muted-foreground size-5" />
            </button>
          )
        }
        const length = draft.answer.length
        return (
          <div key={index} className="border-border bg-card rounded-2xl border-2 p-4">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => setPickerSlot(index)}
                className="group text-link flex items-center gap-1.5 text-left text-sm font-bold"
              >
                {prompt.body}
                <PencilLine className="size-3.5 opacity-60 group-hover:opacity-100" />
              </button>
              <button
                type="button"
                aria-label="Remove prompt"
                onClick={() => setSlot(index, null)}
                className="text-muted-foreground hover:bg-foreground/10 hover:text-foreground rounded-full p-1"
              >
                <X className="size-4" />
              </button>
            </div>
            <Textarea
              aria-label={prompt.body}
              value={draft.answer}
              maxLength={MAX_ANSWER}
              placeholder={prompt.placeholder}
              onChange={(e) => setSlot(index, { ...draft, answer: e.target.value })}
              className="mt-2 min-h-20 border-0 bg-transparent px-0 text-lg font-semibold focus-visible:border-0"
            />
            <div
              className={cn(
                'text-muted-foreground text-right text-xs tabular-nums',
                length > MAX_ANSWER - 20 && 'text-accent',
              )}
            >
              {length}/{MAX_ANSWER}
            </div>
          </div>
        )
      })}

      <Sheet open={pickerSlot !== null} onOpenChange={(o) => (!o ? setPickerSlot(null) : undefined)}>
        <SheetContent>
          <SheetTitle>Pick a prompt</SheetTitle>
          <SheetDescription>Answer like you&apos;d talk between sets. Specific beats clever.</SheetDescription>
          <div className="mt-4 flex flex-col gap-6">
            {grouped.map(([category, items]) => (
              <section key={category}>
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
                            const existing = value[pickerSlot]
                            setSlot(pickerSlot, {
                              prompt_id: p.id,
                              answer: existing?.prompt_id === p.id ? existing.answer : (existing?.answer ?? ''),
                            })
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
