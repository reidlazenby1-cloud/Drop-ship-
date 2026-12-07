import { describe, expect, it } from 'vitest'
import { BODY_TOO_LARGE, readBody, readJsonBody, readUploadForm } from './body'

/** A body that arrives in chunks with no Content-Length, the way a chunked upload does. */
function chunked(chunks: Uint8Array[], onPull?: () => void) {
  let i = 0
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      onPull?.()
      if (i < chunks.length) controller.enqueue(chunks[i++]!)
      else controller.close()
    },
  })
}

function post(body: BodyInit | ReadableStream<Uint8Array>, headers: Record<string, string> = {}) {
  return new Request('http://localhost/api/upload', { method: 'POST', body, headers, duplex: 'half' } as RequestInit)
}

describe('readBody', () => {
  it('returns bodies within the limit unchanged', async () => {
    const body = await readBody(post('hello'), 5)
    expect(body).not.toBe(BODY_TOO_LARGE)
    expect(new TextDecoder().decode(body as Uint8Array)).toBe('hello')
  })

  it('refuses a declared Content-Length over the limit without reading the body', async () => {
    let pulls = 0
    const stream = chunked([new Uint8Array(4)], () => pulls++)
    expect(await readBody(post(stream, { 'content-length': '1000' }), 100)).toBe(BODY_TOO_LARGE)
    expect(pulls).toBe(0)
  })

  it('stops reading a chunked body as soon as it passes the limit', async () => {
    let pulls = 0
    const chunks = Array.from({ length: 50 }, () => new Uint8Array(1024))
    expect(await readBody(post(chunked(chunks, () => pulls++)), 4096)).toBe(BODY_TOO_LARGE)
    expect(pulls).toBeLessThan(10)
  })

  it('refuses a body cut short of its declared length (truncated by the proxy)', async () => {
    const stream = chunked([new Uint8Array(600)])
    expect(await readBody(post(stream, { 'content-length': '900' }), 1000)).toBe(BODY_TOO_LARGE)
  })
})

describe('readUploadForm', () => {
  const form = () => {
    const f = new FormData()
    f.set('id', 'abc')
    f.set('file', new Blob([new Uint8Array(2048)], { type: 'image/jpeg' }), 'photo.jpg')
    return f
  }

  it('parses a multipart upload within the limit', async () => {
    const parsed = await readUploadForm(post(form()), 4096)
    expect(parsed).toBeInstanceOf(FormData)
    const file = (parsed as FormData).get('file')
    expect(file).toBeInstanceOf(File)
    expect((file as File).size).toBe(2048)
    expect((parsed as FormData).get('id')).toBe('abc')
  })

  it('refuses a file over the limit before parsing it', async () => {
    const big = new FormData()
    big.set('file', new Blob([new Uint8Array(200 * 1024)]), 'big.jpg')
    expect(await readUploadForm(post(big), 1024)).toBe(BODY_TOO_LARGE)
  })

  it('returns null for bodies that are not forms', async () => {
    expect(await readUploadForm(post('{"file":1}', { 'content-type': 'application/json' }), 4096)).toBeNull()
    expect(
      await readUploadForm(post('not a form', { 'content-type': 'multipart/form-data; boundary=x' }), 4096),
    ).toBeNull()
  })
})

describe('readJsonBody', () => {
  it('parses small JSON, refuses large bodies and returns null for junk', async () => {
    expect(await readJsonBody(post('{"endpoint":"https://push.example"}'), 1024)).toEqual({
      endpoint: 'https://push.example',
    })
    expect(await readJsonBody(post(JSON.stringify({ pad: 'x'.repeat(5000) })), 1024)).toBe(BODY_TOO_LARGE)
    expect(await readJsonBody(post('{nope'), 1024)).toBeNull()
  })
})
