// Kept self-contained for export to Postman collections. Works with Uint8Array and Buffer.
export function pdfEnvelope(bytes, mime, status, interval) {
  const fail = (actual) => ({ ok: false, actual })
  if (
    String(mime || '')
      .split(';')[0]
      .trim()
      .toLowerCase() !== 'application/pdf'
  )
    return fail('El servidor no indicó application/pdf.')
  if (!bytes?.length) return fail('Faltan los bytes del PDF.')
  if (status === 206) {
    const m = /^bytes 0-(\d+)\/(\d+)$/i.exec(String(interval || '').trim())
    if (!m || Number(m[1]) + 1 !== bytes.length || Number(m[2]) !== bytes.length)
      return fail('HTTP 206 · Respuesta parcial. Revisa Range y Content-Range para obtener el PDF completo.')
  }
  const read = (a, n) => {
    let str = ''
    for (let i = a; i < Math.min(a + n, bytes.length); i++) str += String.fromCharCode(bytes[i])
    return str
  }
  const start = /^%PDF-(1\.[0-7]|2\.0)(?:\r|\n)/.exec(read(0, 12))
  if (!start)
    return fail('Falta la firma de un PDF compatible. Revisa si la API devolvió un error en otro formato.')
  const offset = Math.max(0, bytes.length - 1024)
  const end = /startxref[\r\n\t ]+(\d{1,16})[\r\n\t ]+%%EOF[\r\n\t \0]*$/.exec(read(offset, 1024))
  if (!end) return fail('Falta el cierre del PDF. La descarga podría estar incompleta.')
  const at = Number(end[1])
  const ref = read(at, 1024)
  if (
    at < 8 ||
    at >= offset + end.index ||
    !(
      /^xref\s/.test(ref) ||
      (/^\d+\s+\d+\s+obj\s*<</.test(ref) && /\/Type\s*\/XRef\b/.test(ref.split('stream')[0]))
    )
  )
    return fail('La posición del índice del PDF no es válida.')
  return {
    ok: true,
    actual: 'PDF ' + start[1] + ' · firma, índice y cierre presentes',
  }
}
