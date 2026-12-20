import { pdfEnvelope } from './pdf-envelope.mjs'
export function limit(n, max) {
  if (!Number.isSafeInteger(n) || n < 1 || n > max) throw Error('Tamaño o cantidad fuera de límites')
}
export function validate(bytes) {
  limit(bytes.length, 10485760)
  if (!pdfEnvelope(bytes, 'application/pdf', 200).ok) throw Error('PDF incompleto o incompatible')
}
export async function read(file, signal) {
  limit(file.size, 10485760)
  const bytes = new Uint8Array(await file.arrayBuffer())
  validate(bytes)
  const lib = await import('./pdf.min.mjs')
  lib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
  signal.throwIfAborted()
  const task = lib.getDocument({
    data: bytes,
    stopAtErrors: true,
    useWorkerFetch: false,
    useWasm: false,
    enableXfa: false,
    disableAutoFetch: true,
    disableStream: true,
    disableRange: true,
    maxImageSize: 16000000,
    canvasMaxAreaInBytes: 32000000,
  })
  let closed = false
  const close = () => {
    if (!closed) {
      closed = true
      void task.destroy().catch(() => {})
    }
  }
  signal.addEventListener('abort', close, { once: true })
  let protectedFile = false
  task.onPassword = () => {
    protectedFile = true
    close()
  }
  try {
    const pdf = await task.promise
    limit(pdf.numPages, 100)
    const pages = []
    for (let n = 1; n <= pdf.numPages; n++) {
      signal.throwIfAborted()
      const page = await pdf.getPage(n)
      const view = page.getViewport({ scale: 1 })
      const struck = (await page.getAnnotations()).some((a) => a.subtype === 'StrikeOut')
      const stream = page.streamTextContent().getReader()
      const items = []
      let count = 0
      try {
        for (;;) {
          const part = await stream.read()
          if (part.done) break
          for (const t of part.value.items) {
            if (!t.str) continue
            count += t.str.length
            limit(count, 100000)
            if (!t.str.trim()) continue
            const [x, y] = view.convertToViewportPoint(t.transform[4], t.transform[5])
            items.push({ text: t.str, x, y, w: t.width, h: t.height })
          }
        }
      } finally {
        await stream.cancel().catch(() => {})
        page.cleanup()
      }
      pages.push({ page: n, items, struck })
    }
    if (!pages.some((p) => p.items.length)) throw Error('PDF sin texto seleccionable')
    return { pdf, pages, close }
  } catch (error) {
    close()
    throw protectedFile ? Error('PDF protegido') : error
  }
}
