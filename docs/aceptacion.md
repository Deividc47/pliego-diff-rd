# Registro de aceptación · Pliego al Día 0.1.0

**20 de diciembre de 2026.** Código `d041fcd`, clave de referencia `49c7919`. Node.js 22.23.4, npm 10.9.9, Playwright 1.58.2, Chromium 145.0.7632.6 y PDF.js 6.5.438 en macOS 27.2.1, Apple M1 Max arm64.

## Resultado reproducible

Exportamos los archivos versionados con `git archive HEAD` a un directorio temporal sin proyectos hermanos. Instalamos desde el archivo de bloqueo con `npm ci --offline` y caché local, usando Chromium ya instalado. Los [comandos para un equipo nuevo](../README.md#resultados-y-pruebas) incluyen la instalación del navegador.

- `npm test` pasó 17/17 pruebas de límites, fechas, tablas y política de aceptación.
- `npm run test:ui` pasó en 1360 × 900 y 390 × 900. Se probaron los tres ejemplos, archivos propios, navegación, lupa, vuelta a la fuente, filas rivales, reemplazo durante una lectura y limpieza. Se rechazaron archivos idénticos, truncados, sin texto, ausentes y procesos distintos. No se detectaron peticiones externas de la aplicación. Las rutas de prueba dieron 404 y el método POST dio 405.
- Comprobación adicional local con un PDF de ejemplo protegido mediante PDFKit. El lector mostró «No comparable» y señaló que el PDF estaba protegido. El archivo de esta prueba no está incluido en Git.

| Ensayo en copia limpia | Cambios | Iguales | Críticos | Revisiones | Mediana | p95 | Salida |
|---|---:|---:|---|---:|---:|---:|---:|
| [Normal](resultados/normal.json) | 10/10 | 10/10 | 0 | 0 | 195,6 ms | 201,1 ms | 0 |
| [Minuto alterado](resultados/mutate.json) | 9/10 | 10/10 | C01 | 0 | 196,7 ms | 207,4 ms | 1 |
| [Falta S10](resultados/omit.json) | — | — | — | — | 196,0 ms | 203,5 ms | 2 |
| [Repetición íntegra](resultados/final.json) | 10/10 | 10/10 | 0 | 0 | 197,1 ms | 203,1 ms | 0 |

Cada ejecución crea los 20 pares desde las entradas de prueba. El control recoge el estado, las fechas, los textos y las páginas del navegador antes de evaluar la salida. En los dictámenes concluyentes se comprueba que las dos fechas, las citas y los lienzos sean visibles. La clave manual usa día y hora de junio de 2026. Las pruebas negativas alteran el lote **después** del recorrido del navegador. En C01 se sustituye 08:00 por 08:01. En el otro ensayo se descarta la última respuesta. El control debe rechazar ambos lotes aunque lleguen a producirse todas las lecturas.

![Cotejo de las 40 filas de recepción de los 20 pares sintéticos](imagenes/filas.png)

El tiempo va desde el accionamiento de Comparar hasta el estado de resultado, tras dibujar ambas páginas. Incluye la interacción y la espera de Playwright. Excluye la generación de PDF, la selección de archivos y la revisión humana. Con 20 tiempos, la mediana promedia las posiciones 10 y 11 y el p95 toma la 19. No hubo llamadas a modelos ni gasto en API. No se midió el costo total del trabajo.

## Contraste documental independiente

Se consultaron el [pliego RI-CP-BS-2025-006, páginas físicas 6 y 7](https://ri.gob.do/wp-content/uploads/2025/08/10.Pliego-de-condiciones-006.pdf#page=6) y la [enmienda 2, página 1](https://ri.gob.do/wp-content/uploads/2025/09/14.Enmienda-No.-2.pdf#page=1). La demo devolvió **Sin cambio en el cierre** con dos citas, en las páginas 6 de 23 y 1 de 2, para el 2 de septiembre de 2025 a las 14:30. Se comprobó visualmente que las 15:00 correspondían a la apertura. PDF.js emitió un aviso de fuente TrueType en este expediente. Los horarios resultaron legibles.

| Archivo consultado | SHA-256 |
|---|---|
| Pliego | `2853af93e7e0679b01a4d7e54da78a8bb01f189082869642fc74a71e504f10de` |
| Enmienda | `e433f61732e56ee78fa4f8546944573323ba948b93d504bde9f7d939baaa2b7e` |

## Registro del desarrollo con pruebas

| Etapa | Primer fallo observado | Comprobación posterior |
|---|---|---|
| Lectura | `node --test tests/reader.test.mjs` no encontró el lector | Acepta los máximos y rechaza el exceso o una firma incompleta. |
| Decisión | `node --test tests/decision.test.mjs` no encontró el módulo. La primera regla truncaba los segundos. | Hora civil válida, sin segundos truncados ni fechas rivales aceptadas como únicas. |
| Filas | `node --test tests/rows.test.mjs` no encontró el extractor. Se reprodujeron cruces de actividad, hora de inicio, códigos parciales y columnas desfasadas. | Se separan actividades, se conservan los identificadores completos y las dudas probadas se remiten a revisión. |
| Lectores | `node tests/browser.mjs --shell` recibió 404 antes de existir la página. | La ruta inicial abre ambos controles. |
| Navegador | `npm run test:ui` no encontró el generador de PDF. Luego el paquete moderno de PDF.js dio errores de `Math.sumPrecise` en Chromium 145. | Se sirve la distribución compatible de la misma versión. Se verifican navegación y archivos no comparables. |
| Evaluación | `node --test tests/gate.test.mjs` no encontró el control. | Se comprobaron los códigos 0, 1 y 2, el umbral por grupo y una respuesta sin evidencia. |
| Revisión final | Una hora de apertura próxima, un intervalo incompleto y una página marcada con tachado podían producir un cierre. La interfaz omitía filas alternativas. | Pruebas de regresión para los tres casos y acceso a cada fila por página. |

## Límites

Los 20 pares son sintéticos y comparten una familia de plantillas. El expediente del Registro Inmobiliario se utilizó para ajustar la lectura de columnas y comprobarla. No es una prueba ciega. El conjunto no mide precisión en todos los procesos dominicanos. La detección de tachaduras se limita a anotaciones PDF identificables como `StrikeOut` y señales de texto. Verificar siempre la fuente original.

La validación siguiente requiere a dos proveedores y dos revisores, 20 pares reales etiquetados de forma independiente y mediciones de búsqueda manual frente a revisión asistida. Estas entrevistas y mediciones de campo siguen pendientes.

## Validación de GitHub Actions

El 20 de diciembre de 2026 se activó la protección de `main` con el control obligatorio **Pliego / Fechas y fuentes** de GitHub Actions, también para administradores. La [primera ejecución de referencia](https://github.com/Deividc47/pliego-diff-rd/actions/runs/50677002619/job/156373781412) superó los 20 casos.

En la [solicitud #1](https://github.com/Deividc47/pliego-diff-rd/pull/1), el [cambio de prueba](https://github.com/Deividc47/pliego-diff-rd/pull/1/commits/00bf09f5c563bec77763f4c202bb82213372e28c) alteró una sola línea del normalizador de horas. La aplicación perdió el último dígito de los minutos al leer horas de un dígito. Se conservaron intactos los PDF de entrada, la clave, el evaluador y el flujo de CI.

La [ejecución con la regresión](https://github.com/Deividc47/pliego-diff-rd/actions/runs/50677106226/job/156374122970) pasó las 17 pruebas unitarias y las pruebas de interfaz. En C10, Chromium mostró las 09:40 para el 23 de junio de 2026, cinco minutos antes del cierre de la enmienda. Se cumplieron ambos mínimos con 9/10 cambios y 10/10 igualdades, pero `npm run check` devolvió 1 por ese único error crítico. La solicitud estaba lista para revisión y sin conflictos. GitHub devolvió `mergeStateStatus=BLOCKED` y el único control obligatorio figuraba como `FAILURE`.

La [ejecución corregida](https://github.com/Deividc47/pliego-diff-rd/actions/runs/50677221835/job/156374497589) conservó las 09:45, reconoció 10/10 cambios y 10/10 igualdades y terminó con cero críticos. GitHub informó `SUCCESS` y `mergeStateStatus=CLEAN` con la misma protección. La prueba de la solicitud modificó el lector de la aplicación. El comando local `--mutate` descrito arriba se limita a alterar un resultado después de la lectura.
