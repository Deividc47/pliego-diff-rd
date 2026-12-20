# Pliego al Día

[Español](README.md) · [Acceptance results (ES)](docs/aceptacion.md) · [Mobile preview](docs/imagenes/movil.png) · [Provenance (ES)](ORIGEN.md)

**Did the bid submission deadline change?** Compare a Spanish tender document with an amendment for the same procurement process. See the two deadlines, quoted text, page numbers and highlighted rows side by side.

In the demo, the closing time moves from May 12 at 14:30 to May 14 at 11:00. The 11:30 time refers to bid opening. Checking both source pages helps a supplier avoid using the wrong time.

![Two synthetic schedules with highlighted submission deadlines](docs/imagenes/comparacion.png)

## Run locally

Use Node.js 22.14+ and npm. From the project directory, run the following commands.

```sh
npm ci
npm start
```

Open [the local demo](http://127.0.0.1:4319). It starts with a synthetic comparison. The interface is in Spanish. Choose **Sin cambio** for equivalent timestamps or **Fechas ambiguas** for competing dates, then click **Comparar**. Use **Ver fuente** to return to a cited page.

To try your own files, select **Limpiar**, choose the original and the amendment in that order, and click **Comparar**. **Revisar las fuentes** means the evidence is inconclusive. **No comparable** indicates incompatible inputs. Replacing either file clears the previous result.

## How it works

PDF.js reads selectable text and page coordinates in the browser. Rules identify the process, group rows and compare local dates and times. The server binds to loopback and serves static assets. Files stay in browser memory. The application has no upload endpoint, persistent document store, model calls or API keys. Clear the session with **Limpiar**. Stop the server with `Ctrl+C`.

Limits per file are 10 MiB, 100 pages and 100,000 characters per page. Use Spanish text PDFs with explicit dates and times. OCR and password entry are outside the pilot. Unusual layouts, split rows and graphical strikeouts can defeat text extraction. Always verify the underlying documents. This comparison cannot establish which amendment is current.

## Verify

```sh
npx playwright install chromium
npm test
npm run test:ui
npm run check
```

The browser check generates 20 synthetic pairs, reads rendered results and compares them with a fixed key. It requires 9/10 correct results per group and zero critical errors. A passing batch exits with 0. Run `npm run check -- --mutate` to change one minute in C01 and expect exit 1. Run `npm run check -- --omit` to remove a result and expect exit 2. Use `npm run samples` only to rebuild the six bundled sample PDFs.

The [local evaluation](docs/aceptacion.md) covers one family of synthetic templates and a separate public example. It does not establish accuracy across procurement documents.
