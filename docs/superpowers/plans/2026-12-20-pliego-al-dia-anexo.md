# Pliego al Día · Anexo de ejecución

[Volver al plan](2026-12-20-pliego-al-dia.md) · [Diseño](../specs/2026-12-20-pliego-al-dia-design.md)

Estos bloques son referencias de implementación para la siguiente fase. No se han ejecutado como aplicación. Crear los archivos solo al desarrollar el piloto. Mantener las pruebas antes de la implementación, registrar el fallo inicial y hacer un commit por tarea. Los nombres de archivo están indicados encima de cada bloque.

## T1

Desde el repositorio independiente, crear `public`, `tests` y `scripts`. En `tests/reader.test.mjs` comenzar con las fronteras de tamaño y la validación preliminar.

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { limit, validate } from '../public/reader.mjs'
test('límites inclusivos y firma insuficiente', () => {
  for (const max of [10485760, 100, 100000]) {
    assert.doesNotThrow(() => limit(max, max))
    for (const n of [0, max + 1, NaN]) assert.throws(() => limit(n, max))
  }
  assert.throws(() => validate(new TextEncoder().encode('%PDF-1.7\n')))
})
```

`package.json`

```json
{
  "name": "pliego-diff-rd",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "engines": {"node": ">=22.14.0"},
  "scripts": {
    "start": "node server.mjs",
    "samples": "node scripts/samples.mjs",
    "test": "node --test tests/*.test.mjs",
    "test:ui": "node tests/browser.mjs",
    "check": "node tests/browser.mjs --reserved"
  },
  "dependencies": {"pdfjs-dist": "6.5.438"},
  "devDependencies": {"playwright": "1.58.2"}
}
```

Preparación. El hash debe dar `OK`. Si el origen no coincide, detener la copia y revisar la procedencia. La instalación inicial requiere acceso al registro y a Chromium. La demo, una vez instalada, usa recursos locales.

```sh
mkdir -p public/demo tests scripts .github/workflows
printf 'node_modules/\ntmp/\n.env*\n*.pdf\n!public/demo/*.pdf\n.DS_Store\n' > .gitignore
git -C ../universal-api-tester show c4919c4012f84487445ebd292eb149c99542ebfa:src/pdf-envelope.mjs > public/pdf-envelope.mjs
echo '0a3b04a670d1c86f7082c96e7cc29b0057b465c61bd08c55901a467e519852ae  public/pdf-envelope.mjs' | shasum -a 256 -c -
npm install
npx playwright install chromium
npm ls pdfjs-dist playwright
```

`server.mjs`. Crear el servidor con puerto efímero en pruebas. La URL de la demo será `http://127.0.0.1:4319`.

```js
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const assets = new Map([['/', 'public/index.html']])
for (const name of ['style.css','app.mjs','reader.mjs','pdf-envelope.mjs','decision.mjs','rows.mjs'])
  assets.set('/'+name, 'public/'+name)
for (const name of ['pdf.min.mjs','pdf.worker.min.mjs'])
  assets.set('/'+name, 'node_modules/pdfjs-dist/build/'+name)
for (const pair of ['change','same','doubt']) for (const role of ['a','b']) {
  const path = '/demo/'+pair+'-'+role+'.pdf'
  assets.set(path, 'public'+path)
}
export function createApp() {
  return createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
    if (req.headers.host !== '127.0.0.1:'+req.socket.localPort) return res.writeHead(403).end()
    if (req.method !== 'GET') return res.writeHead(405).end()
    const name = assets.get(req.url)
    if (!name) return res.writeHead(404).end()
    try {
      const bytes = await readFile(new URL(name,import.meta.url))
      const mime = {html:'text/html',css:'text/css',mjs:'text/javascript',pdf:'application/pdf'}
      res.writeHead(200,{'Content-Type':mime[name.split('.').pop()]}).end(bytes)
    } catch { res.writeHead(404).end() }
  })
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  createApp().listen(4319,'127.0.0.1',()=>console.log('http://127.0.0.1:4319'))
```

`public/reader.mjs`. La función de Orbit solo comprueba estructura básica. Para un archivo local la firma y el índice se verifican aunque el navegador no declare MIME. El lector debe poder abrirlo después. Se compara el contenido completo antes de transferir los bytes al worker.

```js
import { pdfEnvelope } from './pdf-envelope.mjs'
export function limit(n,max) {
  if (!Number.isSafeInteger(n) || n < 1 || n > max) throw Error('Tamaño o cantidad fuera de límites')
}
export function validate(bytes) {
  limit(bytes.length,10485760)
  if (!pdfEnvelope(bytes,'application/pdf',200).ok) throw Error('PDF incompleto o incompatible')
}
export async function read(file,signal) {
  limit(file.size,10485760)
  const bytes = new Uint8Array(await file.arrayBuffer())
  validate(bytes)
  const lib = await import('./pdf.min.mjs')
  lib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
  signal.throwIfAborted()
  const task = lib.getDocument({data:bytes,stopAtErrors:true,useWorkerFetch:false,
    useWasm:false,enableXfa:false,disableAutoFetch:true,disableStream:true,
    disableRange:true,maxImageSize:16000000,canvasMaxAreaInBytes:32000000})
  let closed = false
  const close = () => {
    if (!closed) { closed=true; void task.destroy().catch(()=>{}) }
  }
  signal.addEventListener('abort',close,{once:true})
  let protectedFile = false
  task.onPassword = () => { protectedFile=true; close() }
  try {
    const pdf = await task.promise
    limit(pdf.numPages,100)
    const pages = []
    for (let n=1;n<=pdf.numPages;n++) {
      signal.throwIfAborted()
      const page = await pdf.getPage(n)
      const view = page.getViewport({scale:1})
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
            limit(count,100000)
            if (!t.str.trim()) continue
            const [x,y] = view.convertToViewportPoint(t.transform[4],t.transform[5])
            items.push({text:t.str,x,y,w:t.width,h:t.height})
          }
        }
      } finally { await stream.cancel().catch(()=>{}); page.cleanup() }
      pages.push({page:n,items})
    }
    if (!pages.some(p=>p.items.length)) throw Error('PDF sin texto seleccionable')
    return {pdf,pages,close}
  } catch (error) {
    close()
    throw protectedFile ? Error('PDF protegido') : error
  }
}
```

## T2

`tests/decision.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { stamp,compare } from '../public/decision.mjs'
test('fecha civil, minutos y ambigüedad',()=>{
  assert.equal(stamp('12 de mayo de 2026 hasta las 2:30 p. m.'),'2026-05-12T14:30')
  assert.equal(stamp('12/05/2026 12:00 a.m.'),'2026-05-12T00:00')
  assert.equal(stamp('12/05/2026 12:00 p.m.'),'2026-05-12T12:00')
  for (const s of ['31/02/2026 09:30','10/12/2026','12/05/2026 25:30',
    '12/05/2026 09:00 o 13/05/2026 10:00']) assert.equal(stamp(s),null)
})
test('una hora distinta cambia el resultado',()=>{
  const row = time => ({id:'DEMO-CP-BS-2026-001',cite:{at:'2026-05-12T'+time,
    page:1,quote:'Recepción de ofertas 12/05/2026 '+time,box:[1,1,10,10]}})
  const a=row('14:30')
  assert.equal(compare(a,row('14:30')).status,'same')
  assert.equal(compare(a,row('14:31')).status,'changed')
  assert.equal(compare(a,{...a,id:'OTRO'}).status,'invalid')
  assert.equal(compare(a,{id:a.id}).after,null)
  assert.equal(compare(a,{id:a.id}).status,'review')
})
```

`public/decision.mjs`. La gramática se limita a una fecha y una hora por segmento de cierre. Las fechas se reconocen después de separar la apertura. Conservar el original para la cita.

```js
export const fold = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const months='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')
export function stamp(text) {
  const s=fold(text)
  const dates=[...s.matchAll(/\b(\d{1,2})(?:\/(\d{1,2})\/| de ([a-z]+) de )(\d{4})\b/g)]
  const times=[...s.matchAll(/\b(\d{1,2}):(\d{2})\b(?:\s*([ap])\.?\s*m\b\.?)?/g)]
  if (dates.length!==1 || times.length!==1) return null
  const [,day,mm,name,year]=dates[0]
  const month=mm ? +mm : months.indexOf(name)+1
  const [,hh,min,mer]=times[0]
  if (+year<1000 || +min>59 || (mer ? +hh<1 || +hh>12 : +hh>23)) return null
  const date=new Date(Date.UTC(+year,month-1,+day))
  if (date.getUTCMonth()!==month-1 || date.getUTCDate()!==+day) return null
  const hour=mer ? +hh%12+(mer==='p'?12:0) : +hh
  return date.toISOString().slice(0,10)+'T'+String(hour).padStart(2,'0')+':'+min
}
export function compare(a,b) {
  const stop=(status,reason)=>({status,reason,before:null,after:null})
  if (a.id && b.id && a.id!==b.id) return stop('invalid','Procesos diferentes')
  if (!a.id || !b.id || !a.cite || !b.cite)
    return stop('review',a.reason || b.reason || 'Falta evidencia de recepción')
  return {status:a.cite.at===b.cite.at?'same':'changed',before:a.cite,after:b.cite}
}
```

## T3

`tests/rows.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from '../public/rows.mjs'
const t=(text,x,y)=>({text,x,y,w:100,h:10})
const page=(value)=>({page:2,items:[
  t('Apertura de ofertas 12/05/2026 15:00',20,140), t(value,280,101),
  t('RI-CP-BS-2025-006',20,40),t('4. Recepción de ofertas',20,100)]})
test('la fila se reconstruye por posición',()=>{
  const p=page('12/05/2026 14:30')
  assert.equal(inspect([page('sin hora publicada')]).cite,null)
  const absent=page('12/05/2026 14:30')
  absent.items.pop()
  assert.equal(inspect([absent]).cite,null)
  const combined=page('12/05/2026 hasta las 2:30 p. m.')
  combined.items.at(-1).text='4. Recepción y apertura de ofertas'
  assert.equal(inspect([combined]).cite.at,'2026-05-12T14:30')
  const r=inspect([p])
  assert.equal(r.cite.at,'2026-05-12T14:30')
  assert.equal(r.cite.page,2)
  assert.ok(!r.cite.quote.includes('15:00'))
  assert.equal(inspect([page('12/05/2026 14:30 o 13/05/2026 14:30')]).cite,null)
  assert.equal(inspect([page('12/05/2026'),{page:3,items:[t('14:30',20,20)]}]).cite,null)
  assert.equal(inspect([{...p,items:[...p.items,t('RI-CP-BS-2025-007',20,10)]}]).id,null)
})
```

`public/rows.mjs`. Empezar con tablas de dos columnas y frases simples. Las tolerancias están en unidades de PDF y son hipótesis a contrastar. Guardar el rectángulo de la fila, aunque el fragmento termine antes. Una fila sin candidato inequívoco obliga a revisar.

```js
import { fold,stamp } from './decision.mjs'
function lines(items) {
  const rows=[]
  for (const t of [...items].sort((a,b)=>a.y-b.y || a.x-b.x)) {
    if (!rows.length || t.y-rows.at(-1)[0].y>3) rows.push([])
    rows.at(-1).push(t)
  }
  return rows.map(parts=>{
    parts.sort((a,b)=>a.x-b.x)
    return {parts,text:parts.map(t=>t.text.trim()).join(' '),y:parts[0].y}
  })
}
export function inspect(pages) {
  const ids=new Set(), hits=[]
  for (const {page,items} of pages) {
    const rows=lines(items)
    for (const r of rows)
      for (const id of r.text.toUpperCase().match(/\b[A-Z]{2,12}(?:-[A-Z]{2,10}){1,4}-\d{4}-\d{2,6}\b/g)||[]) ids.add(id)
    for (let i=0;i<rows.length;i++) {
      const start=fold(rows[i].text)
      if (!/\brecepcion (?:y apertura )?(?:de (?:las )?)?ofertas\b/.test(start)) continue
      const group=[rows[i]]
      for (let j=i+1;j<rows.length && j<=i+5;j++) {
        const row=rows[j]
        if (row.y-group.at(-1).y>24 ||
          /^\s*(?:\d+[.)]\s|apertura\b|recepcion\b|consultas?\b|visita\b|subsanacion\b|evaluacion\b)/.test(fold(row.text))) break
        group.push(row)
      }
      const quote=group.map(r=>r.text).join(' ').split(/\bapertura de ofertas a partir\b/i)[0].trim()
      const parts=group.flatMap(r=>r.parts)
      const box=[Math.min(...parts.map(t=>t.x)),Math.min(...parts.map(t=>t.y-t.h)),
        Math.max(...parts.map(t=>t.x+t.w)),Math.max(...parts.map(t=>t.y+3))]
      const unsafe=/tachad|anulad|sin efecto|por definir|pendiente|desde las|a partir de las/.test(fold(quote))
      const combined=start.includes('recepcion y apertura') && !fold(quote).includes('hasta')
      const at=unsafe || combined ? null : stamp(quote)
      hits.push({page,quote,box,at})
    }
  }
  const id=ids.size===1 ? [...ids][0] : null
  const cite=id && hits.length===1 && hits[0].at ? hits[0] : null
  const reason=!id?'Identificador ausente o ambiguo':!hits.length?'No se localizó la recepción':
    !cite?'La fila no permite fijar un cierre único':null
  return {id,cite,reason,hits}
}
```

Antes de ampliar la gramática, guardar un contraejemplo nuevo. Un PDF que representa una tachadura solo como línea gráfica puede ocultar la diferencia en la capa de texto. Documentar este límite, revisar la fuente visible y abstenerse cuando existan fechas competidoras. No prometer detección de cambios visuales invisibles en el texto.

## T4

`tests/browser.mjs`. Escribir primero la variante `--shell`. Incorporar el cuerpo de `exercise` en T5 y el de `reserved` en T6 mediante importaciones dinámicas para que el contrato básico sea independiente. El servidor usa un puerto libre.

```js
import { chromium } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { createApp } from '../server.mjs'
const server=createApp().listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
let browser
try {
  browser=await chromium.launch()
  const page=await browser.newPage({viewport:{width:1360,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{
    if (!r.url().startsWith(origin+'/') || r.method()!=='GET') errors.push(r.url())
  })
  page.setDefaultTimeout(8000)
  assert.equal((await page.goto(origin)).status(),200)
  await page.waitForSelector('input[type=file]')
  assert.equal(await page.locator('input[type=file]').count(),2)
  assert.equal((await fetch(origin+'/tests/key.mjs')).status,404)
  assert.equal((await fetch(origin+'/',{method:'POST'})).status,405)
  if (process.argv.includes('--reserved')) {
    const {reserved}=await import('./reserved.mjs')
    process.exitCode=await reserved(browser,page)
  } else if (!process.argv.includes('--shell')) {
    const {exercise}=await import('./exercise.mjs')
    await exercise(browser,page)
  }
  assert.deepEqual(errors,[])
} catch (e) { console.error(e.message); process.exitCode=2 }
finally { await browser?.close(); server.close() }
```

`public/index.html`

```html
<!doctype html>
<html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pliego al Día</title><link rel="stylesheet" href="/style.css">
<main><h1>Pliego al Día</h1><p>Comprueba el cierre de recepción de ofertas en dos documentos del mismo proceso.</p>
<label>Ejemplos <select id="demo"><option value="">Mis archivos</option>
<option value="change">Cambió el cierre</option><option value="same">Sin cambio</option>
<option value="doubt">Dos fechas posibles</option></select></label>
<button id="compare">Comparar</button> <button id="reset">Limpiar</button>
<h2 id="result" role="status">Selecciona dos PDF con texto</h2>
<p>Verifica las fuentes. La comparación solo cubre este par.</p>
<div id="panels"></div></main>
<template id="panel"><section>
<label><strong></strong> <input type="file" accept="application/pdf"></label>
<p class="name"></p><p class="date"></p><blockquote></blockquote>
<button class="source">Ver fuente</button>
<button class="prev">Anterior</button> <output></output> <button class="next">Siguiente</button>
<canvas hidden></canvas></section></template>
<script type="module" src="/app.mjs"></script></html>
```

`public/style.css`

```css
body{margin:0;background:#f3f5f4;color:#163532;font:1rem/1.5 system-ui}
main{max-width:90rem;margin:auto;padding:clamp(1rem,3vw,3rem)}
#panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
section{padding:1rem;background:white;border:1px solid #cad9d5;overflow-wrap:anywhere}
button,select,input{max-width:100%;font:inherit;padding:.45rem;box-sizing:border-box;margin:.25rem 0}
button{cursor:pointer}#compare{color:white;background:#125749}
blockquote{margin:1rem 0;border-left:3px solid #ac6800;padding-left:.8rem}
.date{font-size:1.25rem;font-weight:700}canvas{width:100%;margin-top:1rem}
@media(max-width:760px){#panels{grid-template-columns:minmax(0,1fr)}}
```

`public/app.mjs`. Crear cada panel desde la plantilla. Para evitar que un render viejo sobrescriba el actual, dibujar primero en un lienzo separado. El botón de cita vuelve siempre a la página de la evidencia.

```js
import {read} from './reader.mjs'
import {inspect} from './rows.mjs'
import {compare} from './decision.mjs'
const $=s=>document.querySelector(s)
const demo=$('#demo'),result=$('#result')
const sides=['Pliego','Enmienda'].map((role,i)=>{
  const el=$('#panel').content.firstElementChild.cloneNode(true)
  $('#panels').append(el)
  const at=s=>el.querySelector(s)
  at('strong').textContent=role
  at('input').onchange=()=>{demo.value='';clear()}
  return {at,role,key:i?'b':'a',turn:0}
})
let controller
function clear(message='Selecciona dos PDF con texto') {
  controller?.abort()
  controller=new AbortController()
  result.textContent=message
  delete result.dataset.status
  for (const side of sides) {
    side.turn++
    for (const s of ['.name','.date','blockquote','output']) side.at(s).textContent=''
    for (const b of ['.source','.next','.prev']) {
      side.at(b).disabled=true
      side.at(b).onclick=null
    }
    const canvas=side.at('canvas')
    canvas.width=0
    canvas.hidden=true
  }
}
demo.onchange=()=>{for(const s of sides) s.at('input').value='';clear()}
$('#reset').onclick=()=>{demo.value='';demo.onchange()}
async function draw(side,doc,hit,n,signal) {
  const turn=++side.turn
  const p=await doc.pdf.getPage(n)
  const base=p.getViewport({scale:1})
  const scale=Math.min(2,2000/Math.max(base.width,base.height))
  const view=p.getViewport({scale})
  const canvas=document.createElement('canvas')
  canvas.width=view.width
  canvas.height=view.height
  const ctx=canvas.getContext('2d')
  await p.render({canvasContext:ctx,viewport:view,annotationMode:0}).promise
  if (signal.aborted || side.turn!==turn) return
  if (hit?.page===n) {
    const [x,y,r,b]=hit.box
    ctx.fillStyle='rgba(255,191,0,.23)'
    ctx.fillRect(x*scale,y*scale,(r-x)*scale,(b-y)*scale)
  }
  const at=side.at
  at('canvas').replaceWith(canvas)
  at('output').textContent=n+' / '+doc.pdf.numPages
  for(const [sel,target] of [['.prev',n-1],['.next',n+1],['.source',hit?.page]]) {
    at(sel).disabled=!target || target>doc.pdf.numPages
    at(sel).onclick=()=>draw(side,doc,hit,target,signal).catch(()=>{
      if (!signal.aborted) clear('No se pudo dibujar la página. Vuelve a comparar.')
    })
  }
}
async function input(side,signal) {
  if (!demo.value) return side.at('input').files[0]
  const name=demo.value+'-'+side.key+'.pdf'
  const res=await fetch('/demo/'+name,{signal})
  if (!res.ok) throw Error('Falta el PDF de ejemplo')
  return new File([await res.blob()],name,{type:'application/pdf'})
}
$('#compare').onclick=async()=>{
  clear('Comparando…')
  const {signal}=controller
  let role=''
  try {
    const docs=[], fingerprints=[]
    for (const side of sides) {
      role=side.role
      const file=await input(side,signal)
      signal.throwIfAborted()
      if (!file || !file.size || file.size>10485760) throw Error('Elige un PDF de hasta 10 MiB')
      side.at('.name').textContent=file.name
      const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
      fingerprints.push(new Uint8Array(hash).join('.'))
      if (fingerprints[0]===fingerprints[1]) throw Error('Los archivos son idénticos')
      const doc=await read(file,signal)
      docs.push({...doc,info:inspect(doc.pages)})
    }
    signal.throwIfAborted()
    const verdict=compare(docs[0].info,docs[1].info)
    if (verdict.status==='invalid') throw Error(verdict.reason)
    for (const [i,side] of sides.entries()) {
      signal.throwIfAborted()
      role=side.role
      const doc=docs[i], hit=doc.info.cite || doc.info.hits[0]
      const cite=i?verdict.after:verdict.before
      side.at('.date').textContent=cite?.at.replace('T',' ') || ''
      side.at('blockquote').textContent=hit?'Pág. '+hit.page+' · '+hit.quote:''
      await draw(side,doc,hit,hit?.page || 1,signal)
    }
    signal.throwIfAborted()
    result.textContent=({same:'Sin cambio',changed:'Cambió',review:'Revisar · '+verdict.reason})[verdict.status]
    result.dataset.status=verdict.status
  } catch(e) {
    if (signal.aborted) return
    clear('No comparable · '+role+' · '+e.message)
    result.dataset.status='invalid'
  }
}
clear()
```

## T5

`tests/exercise.mjs`. Para probar la sustitución de una lectura en curso, demorar una petición de ejemplo en el navegador y cambiar la selección antes de liberarla.

```js
import assert from 'node:assert/strict'
import { make } from '../scripts/samples.mjs'
export async function exercise(browser,p) {
  const q=s=>p.locator(s)
  const select=async name=>{
    await q('#demo').selectOption(name)
    await q('#compare').click()
  }
  const wait=status=>p.waitForSelector('#result[data-status="'+status+'"]')
  for(const width of [1360,390]) {
    await p.setViewportSize({width,height:900})
    await select('change')
    await wait('changed')
    assert.deepEqual(await q('.date').allTextContents(),['2026-05-12 14:30','2026-05-14 11:00'])
    assert.equal(await q('canvas:visible').count(),2)
    assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
    await q('.prev').first().click()
    await p.waitForFunction(()=>document.querySelector('output').textContent==='1 / 2')
    await q('.source').first().click()
    await p.waitForFunction(()=>document.querySelector('output').textContent==='2 / 2')
    await select('same')
    await wait('same')
    await select('doubt')
    await wait('review')
    assert.deepEqual(await q('.date').allTextContents(),['',''])
  }
  await p.route('**/change-a.pdf',route=>route.fulfill({status:404}))
  await select('change')
  await wait('invalid')
  await p.unroute('**/change-a.pdf')
  let release
  const held=new Promise(resolve=>{release=resolve})
  await p.route('**/change-a.pdf',async route=>{await held;await route.abort().catch(()=>{})})
  const req=p.waitForRequest('**/change-a.pdf')
  await select('change')
  await req
  await q('#demo').selectOption('same')
  release()
  await q('#compare').click()
  await wait('same')
  const good=await make(browser,'A','12/05/2026 14:30')
  const blank=await make(browser,'B','',true)
  const file=buffer=>({name:'entrada.pdf',mimeType:'application/pdf',buffer})
  await q('input').first().setInputFiles(file(good))
  await q('input').last().setInputFiles(file(await make(browser,'B','14/05/2026 11:00')))
  await q('#compare').click()
  await wait('changed')
  for (const bad of [good,good.subarray(0,100),blank]) {
    await q('input').last().setInputFiles(file(bad))
    await q('#compare').click()
    await wait('invalid')
    assert.deepEqual(await q('.date').allTextContents(),['',''])
  }
}
```

`scripts/samples.mjs`. Usar solo cadenas ficticias controladas por el repositorio. Generar los PDF de demostración una vez, incluirlos en Git y volver a generarlos únicamente al cambiar el ejemplo. El primer archivo tiene portada para verificar el salto de página.

```js
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
export async function make(browser,role,value,blank=false) {
  const page=await browser.newPage()
  try {
    const label='DEMO-CP-BS-2026-001'
    const date=value.match(/^(?:\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2} de [a-z]+ de \d{4})/)?.[0]
    const opening=date==='14/05/2026'?'11:30':'18:00'
    const cover=role==='A'?'<p style="break-after:page">Ejemplo ficticio · '+label+'</p>':''
    await page.setContent(blank?'<div style="height:20px;background:black"></div>':
      cover+'<p>Ejemplo ficticio · '+role+' · '+label+'</p>'+
      '<table style="font:14px Arial;border-spacing:12px"><tr><td>Recepción de ofertas</td><td>'+
      value+'</td></tr><tr><td>Apertura de ofertas</td><td>'+date+' '+opening+'</td></tr></table>')
    return await page.pdf({format:'A4',printBackground:true})
  } finally { await page.close() }
}
if (import.meta.url===pathToFileURL(process.argv[1]).href) {
  const browser=await chromium.launch()
  try {
    const start='12/05/2026 14:30'
    for(const [name,end] of Object.entries({change:'14/05/2026 11:00',
      same:'12 de mayo de 2026 2:30 p. m.',doubt:'14/05/2026 11:00 o 15/05/2026 11:00'}))
      for(const role of ['A','B']) await writeFile('public/demo/'+name+'-'+role.toLowerCase()+'.pdf',
        await make(browser,role,role==='A'?start:end))
  } finally { await browser.close() }
}
```

## T6

`tests/key.mjs`. Mantener una clave escrita a mano independiente de las funciones de lectura. Las fechas corresponden a junio de 2026. El formato corto de esta tabla contiene ID, grupo, día y hora anteriores y posteriores. Para todas las entradas, la cita de A está en la página 2 y la de B en la 1.

```js
export const key=[
 ['C01','changed','01 08:00','02 08:00'],
 ['C02','changed','03 09:30','03 10:00'],
 ['C03','changed','04 14:00','05 11:00'],
 ['C04','changed','06 12:00','05 12:00'],
 ['C05','changed','08 16:30','09 16:30'],
 ['C06','changed','10 11:30','10 11:00'],
 ['C07','changed','12 09:15','13 09:15'],
 ['C08','changed','15 13:00','16 14:00'],
 ['C09','changed','19 08:00','20 10:30'],
 ['C10','changed','22 11:00','23 09:45'],
 ['S01','same','01 14:00','01 14:00'],
 ['S02','same','02 09:30','02 09:30'],
 ['S03','same','04 12:00','04 12:00'],
 ['S04','same','07 10:15','07 10:15'],
 ['S05','same','09 14:30','09 14:30'],
 ['S06','same','11 08:00','11 08:00'],
 ['S07','same','13 11:00','13 11:00'],
 ['S08','same','14 15:30','14 15:30'],
 ['S09','same','17 17:00','17 17:00'],
 ['S10','same','30 12:30','30 12:30']
]
```

`tests/gate.test.mjs`. Las pruebas separan fallos del candidato de errores de entrada. La clave nunca se construye a partir de la salida observada.

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { gate } from '../scripts/gate.mjs'
import { key } from './key.mjs'
test('cobertura, crítico y ejecución inválida',()=>{
  const ok=key.map(([id,status,a,b])=>({id,status,a,b,evidence:true}))
  assert.equal(gate(ok).code,0)
  const edit=(i,v)=>ok.map((r,j)=>i===j?{...r,...v}:r)
  assert.equal(gate(edit(0,{b:'02 09:00'})).code,1)
  assert.equal(gate(edit(1,{evidence:false})).code,1)
  const review={status:'review',a:null,b:null,evidence:false}
  const one=edit(0,review)
  assert.equal(gate(one).code,0)
  one[1]={...one[1],...review}
  assert.equal(gate(one).code,1)
  assert.equal(gate(ok.slice(1)).code,2)
  assert.equal(gate(edit(0,{id:'C02'})).code,2)
  assert.equal(gate(edit(0,{id:'ZZZ'})).code,2)
})
```

`scripts/gate.mjs`

```js
import {key} from '../tests/key.mjs'
export function gate(rows) {
  const bad={code:2,error:'Entrada o clave inválida'}
  const expected=new Map(key.map(([id,...values])=>[id,values]))
  const valid=s=>/^(?:0[1-9]|[12]\d|30) (?:[01]\d|2[0-3]):[0-5]\d$/.test(s)
  if (expected.size!==20 || key.length!==20 || !Array.isArray(rows) ||
      rows.length!==20 || key.some(([id,s,a,b])=>!/^[CS](0[1-9]|10)$/.test(id) ||
      !valid(a) || !valid(b) || s!==(a===b?'same':'changed') ||
      id[0]!== (s==='same'?'S':'C'))) return bad
  const passed={changed:0,same:0},critical=[],reviews=[]
  for(const r of rows) {
    if (!expected.has(r?.id) || !['changed','same','review','invalid'].includes(r.status)
        || typeof r.evidence!=='boolean') return bad
    const [status,a,b]=expected.get(r.id)
    expected.delete(r.id)
    if (r.status==='review' && r.a===null && r.b===null) reviews.push(r.id)
    else if (r.status!==status || r.a!==a || r.b!==b || !r.evidence) critical.push(r.id)
    else passed[status]++
  }
  const ok=passed.changed>=9 && passed.same>=9 && critical.length===0
  return {code:ok?0:1,passed,critical,reviews}
}
```

`tests/reserved.mjs`. Generar las entradas por separado. Nunca exponer la clave al navegador. Comprobar por fragmento y número de página antes de acreditar una respuesta. Este banco comprueba formatos en una familia de plantillas. Para una medición externa se necesitan expedientes diferentes.

```js
import {make} from '../scripts/samples.mjs'
import {gate} from '../scripts/gate.mjs'
const inputs=[
 ['C01','01/06/2026 08:00','02/06/2026 08:00'],
 ['C02','03/06/2026 09:30','03 de junio de 2026 10:00'],
 ['C03','04/06/2026 2:00 p. m.','05/06/2026 11:00'],
 ['C04','06/06/2026 12:00','05/06/2026 12:00 p. m.'],
 ['C05','08/06/2026 16:30','09/06/2026 4:30 p. m.'],
 ['C06','10/06/2026 11:30','10/06/2026 11:00'],
 ['C07','12 de junio de 2026 09:15','13/06/2026 09:15'],
 ['C08','15/06/2026 13:00','16 de junio de 2026 14:00'],
 ['C09','19/06/2026 08:00','20/06/2026 10:30'],
 ['C10','22/06/2026 11:00','23/06/2026 9:45 a. m.'],
 ['S01','01/06/2026 14:00','01/06/2026 2:00 p. m.'],
 ['S02','02/06/2026 09:30','02 de junio de 2026 09:30'],
 ['S03','04/06/2026 12:00','04/06/2026 12:00 p. m.'],
 ['S04','07/06/2026 10:15','07/06/2026 10:15'],
 ['S05','09/06/2026 14:30','09/06/2026 2:30 p.m.'],
 ['S06','11/06/2026 08:00','11/06/2026 8:00 a.m.'],
 ['S07','13/06/2026 11:00','13 de junio de 2026 11:00'],
 ['S08','14/06/2026 15:30','14/06/2026 3:30 p. m.'],
 ['S09','17/06/2026 17:00','17/06/2026 5:00 p.m.'],
 ['S10','30/06/2026 12:30','30/06/2026 12:30 p. m.']
]
export async function reserved(browser,page) {
  const rows=[],times=[]
  for (const [id,a,b] of inputs) {
    for (const [i,value] of [a,b].entries()) {
      const buffer=await make(browser,i?'B':'A',value)
      await page.locator('input').nth(i).setInputFiles({name:id+i+'.pdf',
        mimeType:'application/pdf',buffer})
    }
    const start=performance.now()
    await page.locator('#compare').click()
    await page.waitForSelector('#result[data-status]')
    times.push(performance.now()-start)
    const status=await page.locator('#result').getAttribute('data-status')
    const dates=await page.locator('.date').allTextContents()
    const cites=await page.locator('blockquote').allTextContents()
    const normalize=s=>s.replace(/\s+/g,' ').trim()
    const evidence=[a,b].every((v,i)=>normalize(cites[i])===
      normalize('Pág. '+(i?1:2)+' · Recepción de ofertas '+v))
    const short=s=>!s?null:s.startsWith('2026-06-')?s.slice(8):s
    rows.push({id,status,a:short(dates[0]),b:short(dates[1]),evidence})
  }
  if (process.argv.includes('--mutate')) rows[0].b='02 08:01'
  if (process.argv.includes('--omit')) rows.pop()
  const report=gate(rows)
  times.sort((a,b)=>a-b)
  console.log(JSON.stringify({report,rows,ms:{median:(times[9]+times[10])/2,p95:times[18]}}))
  return report.code
}
```

`.github/workflows/pliego.yml`. La ejecución remota y la protección de rama quedan fuera de la entrega local. Solo el recorrido normal decide el estado del candidato. Los fallos inyectados se verifican por separado.

```yaml
name: Pliego al Día
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
jobs:
  evaluate:
    name: Pliego / Fechas y fuentes
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v6
        with:
          persist-credentials: false
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          package-manager-cache: false
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm test
      - run: npm run test:ui
      - run: npm run check
```

## T7

Reproducir en un directorio temporal sin los otros proyectos. La instalación utiliza red. La comparación no debe emitir peticiones externas. El error deliberado debe identificar C01 y el lote incompleto debe devolver 2. Al final, `npm start` debe dejar la demo disponible en el puerto 4319. Detenerla después de la revisión manual.

```sh
set -eu
git diff --check
work=$(mktemp -d)
git archive HEAD | tar -x -C "$work"
cd "$work"
npm ci
npx playwright install chromium
npm test
npm run test:ui
npm run check
code=0
npm run check -- --mutate || code=$?
test "$code" -eq 1
code=0
npm run check -- --omit || code=$?
test "$code" -eq 2
npm run check
npm start
```

**Registro de aceptación.** Crear una fila por ejecución con commit, fecha, versión de navegador, conjunto, método, aciertos de cambio sobre 10, aciertos de igualdad sobre 10, IDs revisados, críticos, mediana y p95 en milisegundos y código. Adjuntar por separado la verificación visual de páginas y del caso público. La medición automática parte del clic y termina tras dibujar las fuentes. No equivale al tiempo humano de revisión.
