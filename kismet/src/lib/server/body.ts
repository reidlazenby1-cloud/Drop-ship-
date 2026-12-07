import 'server-only'

/** Returned instead of a body that is over the limit (or was cut short on the way in). */
export const BODY_TOO_LARGE: unique symbol = Symbol('body_too_large')

/** Room for the multipart framing and small fields that travel with one uploaded file. */
const MULTIPART_OVERHEAD_BYTES = 64 * 1024

/**
 * Reads a request body into memory without ever holding more than `maxBytes`: a declared Content-Length
 * over the limit is refused before reading, and bytes are counted as they stream in, so a chunked body
 * can't run past it either. A body shorter than its declared length was cut off on the way in (the proxy
 * only buffers up to its own limit) and is refused the same way rather than parsed as if it were complete.
 */
export async function readBody(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array<ArrayBuffer> | typeof BODY_TOO_LARGE> {
  const header = request.headers.get('content-length')
  const declared = header === null ? null : Number(header)
  if (declared !== null && Number.isFinite(declared) && declared > maxBytes) {
    await request.body?.cancel().catch(() => undefined)
    return BODY_TOO_LARGE
  }
  if (!request.body) return new Uint8Array(0)

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    received += value.byteLength
    if (received > maxBytes) {
      await reader.cancel().catch(() => undefined)
      return BODY_TOO_LARGE
    }
    chunks.push(value)
  }
  if (declared !== null && Number.isFinite(declared) && received < declared) return BODY_TOO_LARGE

  const body = new Uint8Array(received)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return body
}

/**
 * Parses a multipart upload carrying one file of at most `maxFileBytes`. Returns BODY_TOO_LARGE for
 * anything bigger, and null when the body isn't a form at all.
 */
export async function readUploadForm(
  request: Request,
  maxFileBytes: number,
): Promise<FormData | typeof BODY_TOO_LARGE | null> {
  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.toLowerCase().startsWith('multipart/form-data')) return null
  const body = await readBody(request, maxFileBytes + MULTIPART_OVERHEAD_BYTES)
  if (body === BODY_TOO_LARGE) return body
  try {
    return await new Response(body, { headers: { 'content-type': contentType } }).formData()
  } catch {
    return null
  }
}

/** Parses a small JSON body. Returns BODY_TOO_LARGE past `maxBytes`, and null when it isn't JSON. */
export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  const body = await readBody(request, maxBytes)
  if (body === BODY_TOO_LARGE) return body
  try {
    return JSON.parse(new TextDecoder().decode(body))
  } catch {
    return null
  }
}
