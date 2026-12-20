# Pliego al Día · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Ayudar a un proveedor dominicano a verificar si cambió el cierre de recepción de ofertas entre dos PDF del mismo proceso, con evidencia directa en ambos documentos.

**Architecture:** Un servidor estático local entrega la aplicación y PDF.js. El navegador abre ambos archivos en memoria, reconstruye filas por posición y presenta las fuentes junto al dictamen. Un proceso independiente de evaluación usa el mismo recorrido del navegador y una clave reservada para detectar regresiones.

**Tech Stack:** Node.js 22.14+, módulos ES, PDF.js 6.5.438, HTML, CSS, Node Test Runner, Playwright 1.58.2 con Chromium y GitHub Actions.

---

[Diseño aprobado](../specs/2026-12-20-pliego-al-dia-design.md) · [Anexo técnico con ejemplos completos por tarea](2026-12-20-pliego-al-dia-anexo.md)

**Estado a 20 de diciembre de 2026.** Piloto técnico ejecutado en local. [Registro de aceptación](../../aceptacion.md) · [Guía de uso](../../../README.md). El presupuesto de horas es una estimación. Las pruebas con proveedores quedan fuera de esta entrega.

El anexo conserva la propuesta inicial. Los archivos del repositorio incorporan los ajustes verificados de columnas, tachados y navegación. La instalación usó Chromium ya disponible en el equipo.

## El primer minuto de la demo

| Tiempo | Lo que hace el proveedor | Qué debe comprobar |
|---|---|---|
| 0–20 s | Elige el ejemplo de cambio y pulsa Comparar. | El cierre pasa del 12 de mayo de 2026 a las 14:30 al 14 de mayo a las 11:00. |
| 20–40 s | Abre la cita de cada PDF. | Ve el encabezado de recepción y la hora en la misma fila. Las 11:30 pertenecen a la apertura. |
| 40–60 s | Selecciona el ejemplo ambiguo. | Desaparece el resultado anterior. Dos fechas rivales provocan una revisión sin plazo propuesto. |

El piloto responde solo sobre las versiones seleccionadas. Una enmienda que omite la recepción obliga a revisar. Incluso si coincide la fecha, cambiar la hora sí cuenta como cambio. Se excluyen OCR, alertas, rastreo, envío de ofertas y determinación de vigencia jurídica. No se necesitan claves ni llamadas a un modelo. Un modelo local se estudiaría después de medir en qué documentos fallan las reglas.

## Secuencia y presupuesto

Estimación para una persona familiarizada con Node. Incluye revisión y correcciones básicas. A 12 horas por semana equivale a dos semanas completas y hasta ocho horas adicionales. El trabajo de campo se agenda aparte.

| Orden | Entrega verificable | Horas | Depende de |
|---|---|---:|---|
| 1 | Aplicación local, límites y lector PDF | 3–4 | Copia fijada de Orbit API |
| 2 | Comparación de fechas y motivos de revisión | 3–4 | Contrato de datos |
| 3 | Asociación de filas, páginas y fragmentos | 4–5 | 1 y 2 |
| 4 | Dos lectores y revisión del usuario | 5–7 | 1–3 |
| 5 | Ejemplos y prueba completa en navegador | 3–4 | 4 |
| 6 | Evaluación reservada y bloqueo automático | 4–5 | 5 |
| 7 | Reproducción, documentación y entrega local | 2–3 | 6 |
| **Total técnico** | **Primera versión local** | **24–32** | |

**Punto de decisión tras 10–13 horas.** Si el extractor confunde apertura y recepción en una tabla simple, detener el trabajo de interfaz. Guardar el caso, ajustar la asociación de filas y repetir los ejemplos de desarrollo. Si una plantilla requiere adivinar, devolver revisión y documentar el límite.

## Mapa de archivos por crear

| Ubicación | Responsabilidad |
|---|---|
| `package.json`, `package-lock.json`, `.gitignore`, `server.mjs` | Versiones, instalación reproducible y lista cerrada de recursos locales. |
| `public/pdf-envelope.mjs`, `public/reader.mjs` | Validación básica, worker, lectura por página y liberación del PDF. |
| `public/decision.mjs`, `public/rows.mjs` | Normalización, resultado conservador y vínculo entre fila y posición física. |
| `public/index.html`, `public/style.css`, `public/app.mjs` | Entrada manual, ejemplos, estado accesible, dos lienzos y navegación. |
| `scripts/samples.mjs`, `public/demo/` | Crear y distribuir solo los ejemplos ficticios de demostración. |
| `tests/reader.test.mjs`, `tests/decision.test.mjs`, `tests/rows.test.mjs`, `tests/browser.mjs`, `tests/exercise.mjs` | Contratos mínimos, casos adversos y recorrido integrado. |
| `tests/reserved.mjs`, `tests/key.mjs`, `tests/gate.test.mjs`, `scripts/gate.mjs` | Casos reservados, clave revisada y veredicto de CI. La clave queda fuera del servidor. |
| `.github/workflows/pliego.yml`, `README.md`, `README.en.md`, `ORIGEN.md`, `docs/aceptacion.md` | Ejecución limpia, procedencia, evidencia y límites. |

## Qué reutilizar y qué adaptar

- **Orbit API.** Fijar `c4919c4012f84487445ebd292eb149c99542ebfa` de `../universal-api-tester`. Usar `src/pdf-envelope.mjs` y comprobar la huella del anexo. Tomar de `src/pdf-preview.jsx` la lectura por flujo y de `build.mjs` la pareja biblioteca/worker. Conservar posición y página de cada palabra antes de unir texto. No importar el espacio de trabajo de Orbit.
- **Alcance Voz.** Referencia `f3ede9d482e514fb8052d7dd5adcea5399796f48`, `server.mjs`, `public/review.mjs` y `tests/browser.mjs`. Adaptar lista de archivos permitidos, advertencia ante evidencia débil, limpieza de la propuesta y comprobación de peticiones en el navegador. Excluir micrófono, transcripción y reglas de precios.
- **Orbit Eval.** Referencia `fbc97ebe501975391696e79549ec91f49fd5b32a`, `src/voz.mjs`, `scripts/check.mjs` y `tests/gate.test.mjs`. Adaptar la clave por ID, el rechazo de duplicados y los códigos 0, 1 y 2. Las cotizaciones y sus 40 variantes no sirven como clave de documentos.
- **Independencia.** Consultar los tres proyectos en modo lectura. No depender de ramas activas, rutas absolutas ni enlaces a sus `node_modules`. Registrar en `ORIGEN.md` los fragmentos copiados y verificar autorización y licencias antes de una publicación futura.

## Contrato común

`read(file)` abre un documento y produce `{pdf, pages, close}`. Cada página lleva número físico desde 1 y elementos `{text,x,y,w,h}` en unidades del visor a escala 1, con origen superior izquierdo. `inspect(pages)` identifica el proceso y devuelve una única evidencia o una duda. `compare(a,b)` acepta los dos resultados de inspección. La interfaz traduce cuatro estados.

| Estado interno | Interfaz | Contrato |
|---|---|---|
| `changed` | Cambió | Dos citas de recepción inequívocas y valores distintos. |
| `same` | Sin cambio | Dos citas inequívocas y valores iguales. |
| `review` | Revisar | Motivo y, si existen, páginas candidatas. `before` y `after` nulos. |
| `invalid` | No comparable | Mostrar el documento o la incompatibilidad. Borrar la propuesta. |

Una cita resuelta lleva `{page,quote,box,at}`. `at` representa una hora civil local `YYYY-MM-DDTHH:mm`. El fragmento conserva el texto fuente, con espacios recompuestos. Nunca se deriva la página del pie impreso. El documento de ejemplo se distingue de una oferta real en cada página.

## Tareas de implementación

Cada casilla representa una acción concreta. Trabajar en una rama `codex/pliego-piloto` creada al empezar la ejecución. En cada ciclo conservar el primer fallo, el comando y el resultado posterior en `docs/aceptacion.md`. Los bloques de código referidos por número están en el anexo y se aplican solo durante el desarrollo.

### 1. Entrada local y límites

[Archivos y pruebas de la tarea 1](2026-12-20-pliego-al-dia-anexo.md#t1)

- [x] Crear la rama con `git switch -c codex/pliego-piloto`. Comprobar con `git status -sb` que solo contiene documentación.
- [x] Crear las carpetas indicadas en T1 y `tests/reader.test.mjs`. Ejecutar `node --test tests/reader.test.mjs` y confirmar que falta el módulo del lector.
- [x] Fijar las dependencias, generar el archivo de bloqueo e instalar Chromium. Verificar que la biblioteca y el worker vienen de la misma versión.
- [x] Importar el validador fijado por commit, verificar su huella y completar el lector con límites de 10 MiB, 100 páginas y 100,000 caracteres por página.
- [x] Servir exclusivamente los recursos enumerados. Rechazar métodos de carga y rutas privadas, incluidos los archivos de pruebas.
- [x] Repetir `node --test tests/reader.test.mjs`. Exigir éxito en los límites y rechazo del exceso. Guardar con `git add .gitignore package*.json server.mjs public tests/reader.test.mjs && git commit -m "feat: abrir documentos con recursos locales y límites"`.

### 2. Definir el veredicto antes de interpretar tablas

[Archivos y pruebas de la tarea 2](2026-12-20-pliego-al-dia-anexo.md#t2)

- [x] Crear `tests/decision.test.mjs` con un cambio solo de hora, igualdad, fechas imposibles, evidencia ausente y procesos cruzados.
- [x] Ejecutar `node --test tests/decision.test.mjs`. Confirmar fallo por la ausencia de `decision.mjs`.
- [x] Crear `public/decision.mjs`. Parsear mes escrito, día/mes/año, mediodía y medianoche. Comprobar el calendario sin permitir que JavaScript corrija días imposibles.
- [x] Devolver revisión si falta información y descartar resultados de códigos distintos. Separar una duda de contenido de un error de archivo.
- [x] Repetir `node --test tests/decision.test.mjs` hasta que todas las aserciones se cumplan. Ejecutar `git add public/decision.mjs tests/decision.test.mjs && git commit -m "feat: comparar cierres documentados sin inferir plazos"`.

### 3. Reconstruir la fila correcta

[Archivos y pruebas de la tarea 3](2026-12-20-pliego-al-dia-anexo.md#t3)

- [x] Crear `tests/rows.test.mjs` con el contenido deliberadamente desordenado. Ejecutar `node --test tests/rows.test.mjs` y comprobar el fallo inicial.
- [x] Crear `public/rows.mjs`. Agrupar por línea visual, ordenar por posición y asociar la celda del plazo con el rótulo de recepción.
- [x] Delimitar la actividad siguiente. Comprobar el corte antes de apertura y la negativa a saltar entre páginas para completar una hora.
- [x] Rechazar dos valores rivales, una fila sin hora y una identificación de proceso ambigua. Observar que en los tres casos siga disponible la pista para revisión.
- [x] Ejecutar `npm test`. Solo continuar si la apertura de las 15:00 jamás se propone como cierre de las 14:30. Guardar con `git add public/rows.mjs tests/rows.test.mjs && git commit -m "feat: vincular cada plazo a su fila y página"`.

### 4. Revisar las dos fuentes en pantalla

[Archivos y pruebas de la tarea 4](2026-12-20-pliego-al-dia-anexo.md#t4)

- [x] Crear la prueba de navegación de `tests/browser.mjs` en modo básico. Ejecutar `node tests/browser.mjs --shell` y observar que la página aún no ofrece ambos campos.
- [x] Crear `public/index.html` y `public/style.css`. Reservar dos lectores con nombres de archivo, cita, controles anterior y siguiente y acceso a la fuente. Apilar a 390 px.
- [x] Crear `public/app.mjs`. Al cambiar un archivo, invalidar el turno en curso, cerrar lectores y borrar citas y lienzos anteriores. Ignorar respuestas tardías.
- [x] Al comparar, dibujar cada página física y resaltar su área. Insertar texto con `textContent`. Si una entrada falla, señalar el rol y no mostrar una fecha.
- [x] Repetir `node tests/browser.mjs --shell`. Verificar dos entradas, servidor local, rutas privadas inaccesibles y cero peticiones externas. Guardar con `git add public tests/browser.mjs && git commit -m "feat: cotejar las dos páginas en el navegador"`.

### 5. Recorrido reproducible con PDF

[Archivos y pruebas de la tarea 5](2026-12-20-pliego-al-dia-anexo.md#t5)

- [x] Crear `tests/exercise.mjs` y ejecutar `npm run test:ui`. Verificar el fallo inicial por ausencia del generador de PDF.
- [x] Crear `scripts/samples.mjs` y generar los tres pares de desarrollo con `npm run samples`. Inspeccionar visualmente la página y las horas de cada ejemplo.
- [x] Probar ambas rutas de entrada, la navegación y el reemplazo durante la lectura. Confirmar que el caso ambiguo no hereda la propuesta anterior.
- [x] Ejecutar `npm run test:ui` a 1360 y 390 px. Confirmar lienzos visibles, texto legible y ausencia de desbordamiento de página. Probar un archivo truncado, bytes idénticos y ausencia de capa de texto.
- [x] Ejecutar `git add scripts/samples.mjs public/demo tests/browser.mjs tests/exercise.mjs && git commit -m "test: cubrir cambio igualdad y duda con PDF reproducibles"`.

### 6. Control de calidad y regresiones

[Archivos y pruebas de la tarea 6](2026-12-20-pliego-al-dia-anexo.md#t6)

- [x] Congelar `tests/key.mjs` antes de leer resultados. Verificar manualmente las 20 respuestas y ambas citas en los PDF generados por `tests/reserved.mjs`. Mantener ejemplos de desarrollo y evaluación separados.
- [x] Escribir `tests/gate.test.mjs` y ejecutar `node --test tests/gate.test.mjs`. Observar el fallo por ausencia del evaluador.
- [x] Crear `scripts/gate.mjs`. Usar exclusivamente las salidas recién obtenidas en el navegador. Rechazar ID desconocido, repetido o ausente con código 2.
- [x] Ejecutar `npm run check` con los casos reservados del anexo. Exigir al menos 9/10 aciertos de cambio y 9/10 de igualdad. La revisión resta cobertura. Una afirmación equivocada, sin cita o con página falsa exige código 1 aunque se alcance el mínimo.
- [x] Ejecutar `npm run check -- --mutate`. Exigir que un único dato incorrecto dé código 1. Verificar `npm run check -- --omit` con código 2 y repetir el control íntegro.
- [x] Preparar `.github/workflows/pliego.yml`. Repetir los comandos en una copia limpia. Configurar protección de rama únicamente en una futura publicación autorizada.
- [x] Guardar con `git add tests scripts/gate.mjs .github/workflows/pliego.yml && git commit -m "ci: bloquear resultados sin respaldo en los PDF"`.

### 7. Cierre técnico y transferencia a proveedores

- [x] Escribir `README.md` y `README.en.md` con objetivo, requisitos, comandos del anexo, ejemplo con hora de apertura engañosa, límites, códigos de salida y política local de datos.
- [x] Registrar en `ORIGEN.md` los tres commits, licencia de PDF.js, autoría de los PDF ficticios y diferencia entre extracción con reglas y evaluación de un modelo.
- [x] Completar `docs/aceptacion.md` con versión de Node, navegador, equipo, método, número de aciertos por grupo, revisiones, críticos, p50 y p95 del procesamiento. Registrar costo de API nulo al no llamar a modelos. No declarar que el costo total del trabajo es cero.
- [x] Hacer una comprobación manual del [pliego de referencia, páginas 6–7](https://ri.gob.do/wp-content/uploads/2025/08/10.Pliego-de-condiciones-006.pdf#page=6) y la [enmienda 2, página 1](https://ri.gob.do/wp-content/uploads/2025/09/14.Enmienda-No.-2.pdf#page=1). El cierre esperado de recepción es 02/09/2025 a las 14:30 en ambos. Registrar revisión como cobertura perdida y una confusión con las 15:00 como fallo crítico. Mantener los PDF oficiales fuera de Git.
- [x] Ejecutar `git add README.md README.en.md ORIGEN.md docs/aceptacion.md && git diff --cached --check && git commit -m "docs: documentar reproducción fuentes y resultados del piloto"`.
- [x] Ejecutar la [verificación aislada](2026-12-20-pliego-al-dia-anexo.md#t7). Confirmar que no usa archivos hermanos y que el historial excluye documentos de proveedores. Finalizar localmente sin remoto.

## Prueba comercial posterior

Pedir a dos proveedores que aporten entre ambos diez pares públicos y vuelvan para una segunda prueba. Si no hay repetición, conservar la demo como evidencia técnica y revisar la prioridad comercial antes de ampliar funciones. Al completar 20 pares reales, dos personas deben etiquetar de forma independiente diez cambios y diez controles. Resolver diferencias revisando el documento y registrar exclusiones antes de ejecutar el extractor.

| Dato por par | Cómo obtenerlo |
|---|---|
| Referencia humana | Proceso, roles, páginas, fragmentos, fecha y hora de cada lado, acuerdo de revisores. |
| Tiempo manual y asistido | Alternar qué método se usa primero y repartir los pares para que una persona no memorice dos veces el mismo caso. Incluir corrección y lectura de fuentes. |
| Resultado | Acierto completo, revisión innecesaria, revisión justificada, error crítico o entrada no comparable. |
| Resumen por método | Mediana, p95 por rango superior, aciertos por grupo y errores críticos. Si se mide gasto, dividirlo entre tareas aceptadas solo cuando el denominador sea positivo. |

Los 20 casos sintéticos verifican la implementación. La muestra de campo evalúa utilidad en documentos de proveedores. No sumar ambas muestras ni atribuir a una plantilla repetida el valor de expedientes independientes. Si escaneos quedan fuera, contar cuántos y priorizar OCR solo cuando al menos dos proveedores pidan esa cobertura.
