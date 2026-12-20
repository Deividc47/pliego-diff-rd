# Procedencia y reproducción

Los tres proyectos se consultaron en modo lectura. La aplicación se instala desde su propio archivo de bloqueo. Las referencias a otros repositorios indican procedencia y no son dependencias de ejecución.

| Referencia | Uso en este piloto |
|---|---|
| Orbit API · `universal-api-tester` · `c4919c4012f84487445ebd292eb149c99542ebfa` | Copia de `src/pdf-envelope.mjs` en [public/pdf-envelope.mjs](public/pdf-envelope.mjs). Adaptación de la lectura por flujo y el renderizado de `src/pdf-preview.jsx`. Se conservan las coordenadas por fragmento. |
| [Alcance Voz](https://github.com/Deividc47/alcance-voz/tree/f3ede9d482e514fb8052d7dd5adcea5399796f48) · `f3ede9d482e514fb8052d7dd5adcea5399796f48` | Lista de recursos permitidos, revisión ante dudas y pruebas en navegador. [DM Sans](public/dm.woff2) y su [licencia SIL OFL 1.1](public/dm-sans.txt) coinciden con los archivos del proyecto. |
| [Orbit Eval](https://github.com/Deividc47/orbit-eval/tree/fbc97ebe501975391696e79549ec91f49fd5b32a) · `fbc97ebe501975391696e79549ec91f49fd5b32a` | Patrón de evaluación por ID, referencia independiente y códigos de salida de `src/voz.mjs`, `scripts/check.mjs` y `tests/gate.test.mjs`. El evaluador de fechas es específico de este proyecto. |

La huella SHA-256 del validador de Orbit es `0a3b04a670d1c86f7082c96e7cc29b0057b465c61bd08c55901a467e519852ae`. Verifica cabecera, índice y cierre. La interpretación del PDF corresponde a [PDF.js](https://github.com/mozilla/pdf.js), paquete `pdfjs-dist` 6.5.438 bajo Apache-2.0. Se sirven el módulo y el worker de `legacy/build` para conservar compatibilidad con Chromium 145. [Playwright](https://github.com/microsoft/playwright) 1.58.2, bajo Apache-2.0, automatiza Chromium durante las pruebas y la generación de ejemplos.

Los seis PDF de [public/demo](public/demo) son ficticios y proceden de [scripts/samples.mjs](scripts/samples.mjs). Los pares de junio se generan en memoria desde [tests/reserved.mjs](tests/reserved.mjs). No contienen datos de clientes. Las capturas se hicieron con documentos ficticios. Los dos documentos públicos del [contraste externo](docs/aceptacion.md) se consultaron por separado y no se distribuyen con el piloto.

La agrupación de filas, las reglas para fechas y horas, la revisión conservadora y la evaluación son código local. No se entrenó ni se invocó un modelo. Antes de distribuir las piezas propias de Orbit, confirmar permisos de reutilización y conservar los avisos de terceros.
