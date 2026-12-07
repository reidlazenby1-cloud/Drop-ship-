'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/auth/viewer'
import { friendlyError } from '@/lib/errors'

type Result = { ok: true } | { ok: false; error: string }
export type ExperimentFormState = { ok: boolean; error: string | null; saved: string | null }

// Codes raised by the experiment RPCs (supabase/migrations/20261206000300_analytics.sql). Admin-only copy.
const COPY: Record<string, string> = {
  invalid_experiment_name: 'Names are 2 to 40 lowercase letters, digits or underscores, starting with a letter.',
  invalid_variants:
    'List 2 to 6 different variants, each up to 24 lowercase letters, digits or underscores, starting with a letter.',
  notes_too_long: 'Keep notes under 1,000 characters.',
  experiment_started:
    'Members have already been assigned, so the variants are locked. Start a new experiment instead (for example name_v2).',
  experiment_not_found: 'That experiment no longer exists. Refresh the page.',
}

function experimentError(error: unknown) {
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : ''
  const code = Object.keys(COPY).find((key) => message.includes(key))
  return code ? COPY[code]! : friendlyError(error)
}

/** "control, treatment" or one per line → ['control', 'treatment']. */
function parseVariants(raw: FormDataEntryValue | null) {
  return String(raw ?? '')
    .split(/[\s,]+/)
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean)
}

export async function saveExperimentAction(
  _previous: ExperimentFormState,
  form: FormData,
): Promise<ExperimentFormState> {
  await requireAdmin()
  const name = String(form.get('name') ?? '')
    .trim()
    .toLowerCase()
  const supabase = await createClient()
  if (form.get('mode') === 'create') {
    // Saving is an upsert; creating must not silently overwrite an experiment with the same name.
    const { data: existing, error } = await supabase.rpc('admin_experiments')
    if (error) return { ok: false, error: experimentError(error), saved: null }
    if ((existing as { name: string }[]).some((e) => e.name === name)) {
      return {
        ok: false,
        error: 'An experiment with that name already exists. Edit it below, or pick a new name.',
        saved: null,
      }
    }
  }
  const { error } = await supabase.rpc('admin_save_experiment', {
    p_name: name,
    p_variants: parseVariants(form.get('variants')),
    p_notes: String(form.get('notes') ?? ''),
    p_active: form.get('active') === 'on',
  })
  if (error) return { ok: false, error: experimentError(error), saved: null }
  revalidatePath('/admin/experiments')
  return { ok: true, error: null, saved: name }
}

export async function setExperimentActiveAction(name: string, active: boolean): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_set_experiment_active', { p_name: name, p_active: active })
  if (error) return { ok: false, error: experimentError(error) }
  revalidatePath('/admin/experiments')
  return { ok: true }
}

export async function deleteExperimentAction(name: string): Promise<Result> {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_delete_experiment', { p_name: name })
  if (error) return { ok: false, error: experimentError(error) }
  revalidatePath('/admin/experiments')
  return { ok: true }
}
