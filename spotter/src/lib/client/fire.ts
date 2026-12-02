/**
 * supabase-js query builders are lazy: they only send the request when awaited or `.then`-ed.
 * Use this for fire-and-forget calls so they actually run (and never surface unhandled rejections).
 */
export function fire(request: PromiseLike<unknown>): void {
  request.then(
    () => undefined,
    (error: unknown) => console.warn('[spotter] background request failed', error),
  )
}
