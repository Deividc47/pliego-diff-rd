# Pliego al Día

[![GitHub Actions · main](https://github.com/Deividc47/pliego-diff-rd/actions/workflows/pliego.yml/badge.svg?branch=main)](https://github.com/Deividc47/pliego-diff-rd/actions/workflows/pliego.yml)

[Español](README.md) · [Acceptance results (ES)](docs/aceptacion.md) · [Mobile preview](docs/imagenes/movil.png) · [Provenance (ES)](ORIGEN.md)

**Check whether a bid submission deadline changed.** Pliego al Día helps suppliers in the Dominican Republic compare a Spanish tender document with an amendment. It highlights the supporting rows in both PDFs, with page numbers and excerpts. Documents stay in the browser.

In the demo, the closing time moves from May 12 at 14:30 to May 14 at 11:00. The 11:30 time refers to bid opening. Checking both source pages helps a supplier avoid using the wrong time.

![Two synthetic schedules with highlighted submission deadlines](docs/imagenes/comparacion.png)

> **One wrong deadline can block a release.** In [pull request #1](https://github.com/Deividc47/pliego-diff-rd/pull/1), the reader showed 09:40 instead of 09:45. GitHub blocked the merge into `main` despite 19 correct results out of 20. Restoring the timestamp cleared all 20 checks in the evaluation.
>
> [Blocked run](https://github.com/Deividc47/pliego-diff-rd/actions/runs/50677106226/job/156374122970) · [Passing run](https://github.com/Deividc47/pliego-diff-rd/actions/runs/50677221835/job/156374497589)

## Run locally

Use **Node.js 22.14+** and npm. Six example PDFs are included. After installation, the app runs offline without API keys.

```sh
git clone https://github.com/Deividc47/pliego-diff-rd.git
cd pliego-diff-rd
npm ci
npm start
```

Open [the local demo](http://127.0.0.1:4319). It starts with a synthetic comparison. The interface is in Spanish. Choose **Sin cambio** for equivalent timestamps or **Fechas ambiguas** for competing dates, then click **Comparar**. Use **Ver fuente** to return to a cited page.

To try your own files, select **Limpiar**, choose the original and the amendment in that order, and click **Comparar**. **Revisar las fuentes** means the evidence is inconclusive. **No comparable** indicates incompatible inputs. Replacing either file clears the previous result.

## How it works

A schedule can place the deadline above its activity label or split a row across two pages. Flattening the text risks assigning the opening time to the submission deadline.

1. The [reader](public/reader.mjs) uses PDF.js to retain page numbers and text coordinates.
2. The [extractor](public/rows.mjs) groups lines and columns, checks the procurement identifier and separates adjacent activities.
3. The [comparison rules](public/decision.mjs) validate calendar dates and normalize 12- and 24-hour times without converting time zones. Ambiguous rows require human review.
4. The [browser evaluation](tests/reserved.mjs) checks the visible decision, dates, excerpts and page numbers against a fixed key.

## Privacy and limits

The server binds to loopback and serves static assets. Files stay in browser memory. The application has no upload endpoint, persistent document store, model calls or API keys. Clear the session with **Limpiar**. Stop the server with `Ctrl+C`.

Limits per file are 10 MiB, 100 pages and 100,000 characters per page. Use Spanish text PDFs with explicit dates and times. OCR and password entry are outside the pilot. Unusual layouts, split rows and graphical strikeouts can defeat text extraction. Always verify the underlying documents. This comparison cannot establish which amendment is current.

## Results and verification

The [local evaluation](docs/aceptacion.md) identified **10/10 changed deadlines and 10/10 unchanged deadlines** with zero critical errors. These [synthetic pairs](docs/imagenes/filas.png) share a template. Results cannot establish accuracy across procurement documents.

A separate public example helped refine column detection. The reader matched the 14:30 submission deadline across the [tender, pages 6–7](https://ri.gob.do/wp-content/uploads/2025/08/10.Pliego-de-condiciones-006.pdf#page=6) and [amendment 2, page 1](https://ri.gob.do/wp-content/uploads/2025/09/14.Enmienda-No.-2.pdf#page=1), excluding the 15:00 opening time.

Run the same checks as [GitHub Actions](.github/workflows/pliego.yml) from the project directory.

```sh
npx playwright install chromium
npm test
npm run test:ui
npm run check
```

The browser check generates 20 synthetic pairs, reads rendered results and compares them with a fixed key. It requires 9/10 correct results per group and zero critical errors. A passing batch exits with 0. Run `npm run check -- --mutate` to change one minute in C01 and expect exit 1. Run `npm run check -- --omit` to remove a result and expect exit 2. Use `npm run samples` only to rebuild the six bundled sample PDFs.
