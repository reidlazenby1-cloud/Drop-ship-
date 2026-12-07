'use client'

import { useActionState, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, FlaskConical, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  deleteExperimentAction,
  saveExperimentAction,
  setExperimentActiveAction,
  type ExperimentFormState,
} from '@/app/admin/experiments/actions'
import { compareProportions, percent, sampleRatioMismatch, type Experiment } from '@/lib/analytics/growth'
import { cn } from '@/lib/utils'

const INITIAL: ExperimentFormState = { ok: false, error: null, saved: null }

export function ExperimentsManager({ experiments }: { experiments: Experiment[] }) {
  return (
    <div className="grid gap-6">
      <ExperimentForm />
      {experiments.length ? (
        <ul className="grid gap-4" aria-label="Experiments">
          {experiments.map((e) => (
            <li key={e.name}>
              <ExperimentCard experiment={e} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-border text-muted-foreground flex flex-col items-center gap-2 rounded-3xl border p-10 text-center text-sm">
          <FlaskConical className="size-6" aria-hidden />
          No experiments yet. Create one above, ship the code that reads it, then start it.
        </div>
      )}
    </div>
  )
}

function ExperimentForm({ experiment }: { experiment?: Experiment }) {
  const editing = Boolean(experiment)
  const locked = Boolean(experiment?.first_exposure_at)
  const [state, action, pending] = useActionState(saveExperimentAction, INITIAL)
  const id = experiment ? `exp-${experiment.name}` : 'exp-new'
  return (
    <form
      action={action}
      // A new experiment clears after saving; an edit keeps its values.
      key={!editing && state.saved ? state.saved : undefined}
      className={cn('grid gap-4', !editing && 'border-border bg-card rounded-3xl border p-5')}
      aria-label={editing ? `Edit ${experiment!.name}` : 'New experiment'}
    >
      {!editing ? <p className="font-bold">New experiment</p> : null}
      <input type="hidden" name="mode" value={editing ? 'edit' : 'create'} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-name`}>Name</Label>
          {editing ? <input type="hidden" name="name" value={experiment!.name} /> : null}
          <Input
            id={`${id}-name`}
            name={editing ? undefined : 'name'}
            defaultValue={experiment?.name}
            disabled={editing}
            required
            pattern="[a-z][a-z0-9_]{1,39}"
            maxLength={40}
            placeholder="paywall_copy"
            autoComplete="off"
            spellCheck={false}
            className="font-mono"
            aria-describedby={`${id}-name-hint`}
          />
          <p id={`${id}-name-hint`} className="text-muted-foreground text-xs">
            Lowercase letters, digits and underscores. Members are bucketed by this name.
          </p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-variants`}>Variants</Label>
          {locked ? <input type="hidden" name="variants" value={experiment!.variants.join(',')} /> : null}
          <Input
            id={`${id}-variants`}
            name={locked ? undefined : 'variants'}
            defaultValue={experiment?.variants.join(', ') ?? 'control, treatment'}
            disabled={locked}
            required
            autoComplete="off"
            spellCheck={false}
            className="font-mono"
            aria-describedby={`${id}-variants-hint`}
          />
          <p id={`${id}-variants-hint`} className="text-muted-foreground text-xs">
            {locked
              ? 'Locked: members have already been assigned.'
              : '2 to 6, separated by commas. The first is the control; the split is even.'}
          </p>
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-notes`}>Hypothesis and notes</Label>
        <Textarea
          id={`${id}-notes`}
          name="notes"
          defaultValue={experiment?.notes ?? ''}
          maxLength={1000}
          placeholder="What changes, what you expect, and what result would make you ship it."
          className="min-h-20"
        />
      </div>
      {editing ? (
        experiment!.active ? (
          <input type="hidden" name="active" value="on" />
        ) : null
      ) : (
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="active" className="accent-primary size-4" />
          Start right away (otherwise it is saved as a draft)
        </label>
      )}
      {state.error ? (
        <p role="alert" className="text-destructive text-sm font-medium">
          {state.error}
        </p>
      ) : state.ok ? (
        <p role="status" className="text-muted-foreground text-sm">
          Saved {state.saved}.
        </p>
      ) : null}
      <div>
        <Button type="submit" size="sm" loading={pending}>
          {editing ? 'Save changes' : 'Create experiment'}
        </Button>
      </div>
    </form>
  )
}

function ExperimentCard({ experiment: e }: { experiment: Experiment }) {
  const [pending, start] = useTransition()
  const [editing, setEditing] = useState(false)
  const started = Boolean(e.first_exposure_at)
  const status = e.active ? 'Running' : started ? 'Paused' : 'Draft'
  const control = e.results[0]
  const srm = sampleRatioMismatch(e.results.map((r) => r.exposed))
  const total = e.results.reduce((s, r) => s + r.exposed, 0)

  const run = (task: () => Promise<{ ok: true } | { ok: false; error: string }>, success: string) =>
    start(async () => {
      const result = await task()
      if (result.ok) toast.success(success)
      else toast.error(result.error)
    })

  return (
    <article className="border-border bg-card rounded-3xl border p-5" aria-labelledby={`exp-${e.name}-title`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`exp-${e.name}-title`} className="font-mono text-lg font-bold break-all">
            {e.name}
          </h2>
          <p className="text-muted-foreground mt-0.5 text-xs">
            <span
              className={cn(
                'mr-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-bold',
                e.active ? 'bg-success/15 text-foreground' : 'bg-muted text-foreground',
              )}
            >
              <span
                className={cn('size-1.5 rounded-full', e.active ? 'bg-success' : 'bg-muted-foreground')}
                aria-hidden
              />
              {status}
            </span>
            Created {formatDate(e.created_at)}
            {e.first_exposure_at ? ` · first exposure ${formatDate(e.first_exposure_at)}` : ''} ·{' '}
            {total.toLocaleString('en-US')} {total === 1 ? 'member' : 'members'} exposed
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-bold">
            {e.active ? 'Running' : 'Start'}
            <Switch
              checked={e.active}
              disabled={pending}
              aria-label={`${e.active ? 'Pause' : 'Start'} ${e.name}`}
              onCheckedChange={(on) =>
                run(() => setExperimentActiveAction(e.name, on), on ? `${e.name} is running.` : `${e.name} is paused.`)
              }
            />
          </label>
        </div>
      </header>

      {e.notes ? <p className="mt-3 max-w-3xl text-sm whitespace-pre-line">{e.notes}</p> : null}

      {srm?.mismatch ? (
        <p className="border-gold/60 mt-4 flex gap-2 rounded-2xl border p-3 text-sm" role="note">
          <AlertTriangle className="text-gold mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <span className="font-bold">Sample ratio mismatch.</span> Exposures are not splitting evenly (χ² ={' '}
            {srm.chiSquare.toFixed(1)}, p &lt; 0.001), so something is assigning or logging one variant more than
            another. Fix that before trusting these results.
          </span>
        </p>
      ) : null}

      <div className="border-border mt-4 overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <caption className="sr-only">
            Results for {e.name}, outcomes counted after each member&apos;s first exposure
          </caption>
          <thead className="bg-muted text-muted-foreground text-left text-xs tracking-wider uppercase">
            <tr>
              <th scope="col" className="px-3 py-2 font-bold">
                Variant
              </th>
              <th scope="col" className="px-3 py-2 text-right font-bold">
                Exposed
              </th>
              <th scope="col" className="px-3 py-2 text-right font-bold">
                Matched
              </th>
              <th scope="col" className="px-3 py-2 text-right font-bold">
                vs control
              </th>
              <th scope="col" className="px-3 py-2 text-right font-bold">
                Purchased
              </th>
              <th scope="col" className="px-3 py-2 text-right font-bold">
                vs control
              </th>
            </tr>
          </thead>
          <tbody>
            {e.results.map((r, i) => (
              <tr key={r.variant} className="border-border border-t">
                <th scope="row" className="px-3 py-2 text-left font-mono font-semibold">
                  {r.variant}
                  {i === 0 ? <span className="text-muted-foreground ml-2 font-sans text-xs">control</span> : null}
                </th>
                <td className="px-3 py-2 text-right tabular-nums">{r.exposed.toLocaleString('en-US')}</td>
                <Outcome successes={r.matched} trials={r.exposed} />
                <Lift
                  control={control && i > 0 ? { successes: control.matched, trials: control.exposed } : null}
                  variant={{ successes: r.matched, trials: r.exposed }}
                />
                <Outcome successes={r.purchased} trials={r.exposed} />
                <Lift
                  control={control && i > 0 ? { successes: control.purchased, trials: control.exposed } : null}
                  variant={{ successes: r.purchased, trials: r.exposed }}
                />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mt-2 text-xs">
        Outcomes count members who matched or bought (a plan or a pack) after their first exposure. Lift is in
        percentage points; p is a two-sided two-proportion z-test against control. Decide the sample size before you
        start, and don&apos;t stop the moment p dips under 0.05.
      </p>

      <details className="group mt-4" open={editing} onToggle={(ev) => setEditing(ev.currentTarget.open)}>
        <summary className="text-link cursor-pointer text-sm font-bold">Use it in code, or edit</summary>
        <pre className="bg-muted mt-3 overflow-x-auto rounded-2xl p-3 text-xs leading-relaxed">
          <code>{`import { getVariant } from '@/lib/analytics/experiments'

const variant = await getVariant(supabase, '${e.name}', [${e.variants.map((v) => `'${v}'`).join(', ')}] as const)
// null while the experiment is paused or a draft: show the current experience`}</code>
        </pre>
        <div className="mt-4">{editing ? <ExperimentForm experiment={e} /> : null}</div>
        {!started ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive mt-3"
            disabled={pending}
            onClick={() => {
              if (!window.confirm(`Delete the draft ${e.name}?`)) return
              run(() => deleteExperimentAction(e.name), `${e.name} deleted.`)
            }}
          >
            <Trash2 /> Delete draft
          </Button>
        ) : null}
      </details>
    </article>
  )
}

function Outcome({ successes, trials }: { successes: number; trials: number }) {
  return (
    <td className="px-3 py-2 text-right tabular-nums">
      {percent(trials ? successes / trials : null)}
      <span className="text-muted-foreground ml-1.5 text-xs">{successes.toLocaleString('en-US')}</span>
    </td>
  )
}

function Lift({
  control,
  variant,
}: {
  control: { successes: number; trials: number } | null
  variant: { successes: number; trials: number }
}) {
  if (!control) return <td className="text-muted-foreground px-3 py-2 text-right">–</td>
  const result = compareProportions(control, variant)
  if (!result) return <td className="text-muted-foreground px-3 py-2 text-right">Not enough data</td>
  const points = result.lift * 100
  return (
    <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
      <span className={cn(result.p < 0.05 && 'font-bold')}>
        {points >= 0 ? '+' : '−'}
        {Math.abs(points).toFixed(1)} pts
      </span>
      <span className="text-muted-foreground ml-1.5 text-xs">
        p = {result.p < 0.001 ? '<0.001' : result.p.toFixed(3)}
        {result.p < 0.05 ? ' · significant' : ''}
      </span>
    </td>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}
