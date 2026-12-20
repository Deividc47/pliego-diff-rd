import { read } from './reader.mjs'
import { inspect } from './rows.mjs'
import { compare } from './decision.mjs'
const $ = (s) => document.querySelector(s)
const demo = $('#demo'),
  result = $('#result')
const sides = ['Pliego original', 'Enmienda'].map((role, i) => {
  const el = $('#panel').content.firstElementChild.cloneNode(true)
  $('#panels').append(el)
  const picker = $('#picker').content.firstElementChild.cloneNode(true)
  $('#compare').before(picker)
  const at = (s) => el.querySelector(s) || picker.querySelector(s)
  picker.querySelector('strong').textContent = role
  at('input').setAttribute('aria-label', role)
  el.setAttribute('aria-label', role)
  const time = document.querySelectorAll('time')[i]
  at('.zoom').onclick = () => {
    const on = at('.paper').classList.toggle('large')
    at('.zoom').setAttribute('aria-pressed', on)
    at('.zoom').setAttribute('aria-label', on ? 'Reducir página' : 'Ampliar página')
    center(at)
  }
  at('strong').textContent = role
  at('input').onchange = () => {
    demo.value = ''
    clear()
  }
  return { at, time, role, key: i ? 'b' : 'a', turn: 0 }
})
let controller
function clear(message = 'Selecciona dos PDF con texto') {
  controller?.abort()
  controller = new AbortController()
  $('#state').textContent = message
  $('#note').textContent = ''
  $('#process').textContent = ''
  $('#evidence').hidden = true
  $('#timeline').hidden = true
  delete result.dataset.status
  for (const side of sides) {
    side.turn++
    side.at('.alternatives').replaceChildren()
    side.time.textContent = ''
    side.time.removeAttribute('datetime')
    side.at('.paper').classList.remove('large')
    side.at('.zoom').setAttribute('aria-label', 'Ampliar página')
    side.at('.zoom').setAttribute('aria-pressed', 'false')
    side.at('.name').textContent = demo.value
      ? side.key === 'a'
        ? 'Pliego de condiciones.pdf'
        : 'Enmienda 01.pdf'
      : side.at('input').files[0]?.name || 'Seleccionar PDF'
    for (const s of ['blockquote', 'output']) side.at(s).textContent = ''
    for (const b of ['.source', '.next', '.prev']) {
      side.at(b).disabled = true
      side.at(b).onclick = null
    }
    const canvas = side.at('canvas')
    canvas.width = 0
    canvas.hidden = true
  }
}
demo.onchange = () => {
  for (const s of sides) s.at('input').value = ''
  clear()
}
$('#reset').onclick = () => {
  demo.value = ''
  demo.onchange()
}
function center(at) {
  const paper = at('.paper')
  const pos = Number(at('canvas').dataset.y || 0)
  paper.scrollTop = pos * at('canvas').offsetHeight - paper.clientHeight / 2
  paper.scrollLeft = 0
}
async function draw(side, doc, hit, n, signal) {
  const turn = ++side.turn
  const p = await doc.pdf.getPage(n)
  const base = p.getViewport({ scale: 1 })
  const scale = Math.min(2, 2000 / Math.max(base.width, base.height))
  const view = p.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = view.width
  canvas.height = view.height
  const ctx = canvas.getContext('2d')
  await p.render({ canvasContext: ctx, viewport: view }).promise
  if (signal.aborted || side.turn !== turn) return
  if (hit?.page === n) {
    const [x, y, r, b] = hit.box
    canvas.dataset.y = String((y + b) / (2 * base.height))
    ctx.fillStyle = 'rgba(255,196,0,.30)'
    ctx.fillRect((x - 4) * scale, (y - 2) * scale, (r - x + 8) * scale, (b - y + 6) * scale)
  }
  const at = side.at
  canvas.setAttribute('aria-label', side.role + ' · Página ' + n)
  at('blockquote').textContent = hit
    ? 'Pág. ' + hit.page + ' · ' + hit.quote
    : 'Sin fila de recepción identificada'
  at('canvas').replaceWith(canvas)
  center(at)
  at('output').textContent = n + ' / ' + doc.pdf.numPages
  for (const [sel, target] of [
    ['.prev', n - 1],
    ['.next', n + 1],
    ['.source', hit?.page],
  ]) {
    at(sel).disabled = !target || target > doc.pdf.numPages
    at(sel).onclick = () =>
      draw(side, doc, hit, target, signal).catch(() => {
        if (!signal.aborted) clear('No se pudo dibujar la página. Vuelve a comparar.')
      })
  }
}
async function input(side, signal) {
  if (!demo.value) return side.at('input').files[0]
  const name = demo.value + '-' + side.key + '.pdf'
  const res = await fetch('/demo/' + name, { signal })
  if (!res.ok) throw Error('Falta el PDF de ejemplo')
  return new File([await res.blob()], name, { type: 'application/pdf' })
}
$('#compare').onclick = async () => {
  clear('Comparando…')
  const { signal } = controller
  let role = ''
  try {
    const docs = [],
      fingerprints = []
    for (const side of sides) {
      role = side.role
      const file = await input(side, signal)
      signal.throwIfAborted()
      if (!file || !file.size || file.size > 10485760) throw Error('Elige un PDF de hasta 10 MiB')

      const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
      fingerprints.push(new Uint8Array(hash).join('.'))
      if (fingerprints[0] === fingerprints[1]) throw Error('Los archivos son idénticos')
      const doc = await read(file, signal)
      docs.push({ ...doc, info: inspect(doc.pages) })
    }
    signal.throwIfAborted()
    const verdict = compare(docs[0].info, docs[1].info)
    if (verdict.status === 'invalid') throw Error(verdict.reason)
    for (const [i, side] of sides.entries()) {
      signal.throwIfAborted()
      role = side.role
      const doc = docs[i],
        hit = doc.info.cite || doc.info.hits[0]
      const cite = i ? verdict.after : verdict.before
      if (cite) {
        const [day, hour] = cite.at.split('T')
        const [year, month, date] = day.split('-')
        const label = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ')[Number(month) - 1]
        side.time.dateTime = cite.at
        side.time.textContent = Number(date) + ' ' + label + ' ' + year + ' · ' + hour
      }
      if (doc.info.hits.length > 1) {
        for (const [k, alternative] of doc.info.hits.entries()) {
          const link = document.createElement('button')
          link.textContent = 'Fila ' + (k + 1) + ' · pág. ' + alternative.page
          link.onclick = () =>
            draw(side, doc, alternative, alternative.page, signal).catch(() => {
              if (!signal.aborted) clear('No se pudo dibujar la página. Vuelve a comparar.')
            })
          side.at('.alternatives').append(link)
        }
      }
      await draw(side, doc, hit, hit?.page || 1, signal)
    }
    signal.throwIfAborted()
    $('#state').textContent = {
      same: 'Sin cambio en el cierre',
      changed: 'Cambió el cierre',
      review: 'Revisar las fuentes',
    }[verdict.status]
    $('#note').textContent = verdict.reason || 'Recepción de ofertas'
    $('#process').textContent = docs[0].info.id || ''
    $('#timeline').hidden = !verdict.before
    $('#evidence').hidden = false
    for (const s of sides) center(s.at)
    result.dataset.status = verdict.status
  } catch (e) {
    if (signal.aborted) return
    clear('No comparable')
    $('#note').textContent = role + ' · ' + e.message
    result.dataset.status = 'invalid'
  }
}
clear()
$('#compare').click()
