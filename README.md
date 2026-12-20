# Pliego al Día

[![GitHub Actions · main](https://github.com/Deividc47/pliego-diff-rd/actions/workflows/pliego.yml/badge.svg?branch=main)](https://github.com/Deividc47/pliego-diff-rd/actions/workflows/pliego.yml)

[English](README.en.md) · [Pruebas y resultados](docs/aceptacion.md) · [Vista móvil](docs/imagenes/movil.png) · [Procedencia](ORIGEN.md)

**Compara el cierre de recepción de ofertas entre un pliego y una enmienda.** Esta aplicación web ayuda a proveedores del Estado dominicano a verificar los cambios de fecha y hora sin subir los PDF a un servidor. Cada resultado enlaza con la página y el fragmento que lo respaldan.

En la demo, la entrega pasa del **12 de mayo a las 14:30** al **14 de mayo a las 11:00**. La apertura comienza a las 11:30. Confundir ambas horas dejaría al proveedor media hora tarde.

![Comparación de dos PDF ficticios con sus fechas y filas de recepción resaltadas](docs/imagenes/comparacion.png)

> **Un solo error puede bloquear una actualización.** En la [solicitud #1](https://github.com/Deividc47/pliego-diff-rd/pull/1), el lector mostró 09:40 en lugar de 09:45. Aunque acertó 19 de 20 casos, GitHub bloqueó la fusión en `main`. Al recuperar los cinco minutos, los 20 casos pasaron.
>
> [Ver el bloqueo](https://github.com/Deividc47/pliego-diff-rd/actions/runs/50677106226/job/156374122970) · [Ver la corrección aprobada](https://github.com/Deividc47/pliego-diff-rd/actions/runs/50677221835/job/156374497589)

## Del PDF a una respuesta verificable

Una tabla puede colocar la hora encima del rótulo de su actividad o dividir una fila entre dos páginas. Leer el texto de corrido puede mezclar la entrega con la apertura. Pliego al Día conserva las posiciones de los fragmentos y deja la decisión en manos del proveedor cuando hay varias interpretaciones.

| Etapa | Decisión técnica |
|---|---|
| [Leer](public/reader.mjs) | PDF.js procesa el archivo en el navegador y conserva cada fragmento con sus coordenadas y página física. |
| [Reconstruir](public/rows.mjs) | Las reglas agrupan líneas y columnas, identifican el proceso y separan la recepción de las actividades vecinas. |
| [Comparar](public/decision.mjs) | Se valida el calendario y se normalizan los relojes de 12 y 24 horas sin convertir la zona horaria. |
| [Comprobar](tests/reserved.mjs) | Playwright contrasta las fechas, el resultado visible, las citas y las páginas con una clave independiente. |

## Probar la demo

Necesitas **Node.js 22.14 o posterior** y npm. Los seis PDF de ejemplo vienen incluidos. Tras instalar las dependencias, la aplicación funciona sin conexión y sin claves de API.

```sh
git clone https://github.com/Deividc47/pliego-diff-rd.git
cd pliego-diff-rd
npm ci
npm start
```

Abre [Pliego al Día](http://127.0.0.1:4319). La demo empieza con una comparación ficticia. Pulsa **Ver fuente** para volver a la fila resaltada después de navegar. La lupa amplía el documento.

| Ejemplo | Qué comprobar |
|---|---|
| Cambio de fecha | La fecha y hora cambian. La cita original está en la página 2 y la enmienda en la 1. |
| Sin cambio | Las 14:30 y las 2:30 p. m. representan la misma hora. |
| Fechas ambiguas | El lector solicita revisión y deja el plazo sin determinar. |

Para tus documentos, pulsa **Limpiar**, elige un PDF en cada casilla y pulsa **Comparar**. Elige tú el orden de las versiones. Si el identificador de proceso difiere, los archivos son idénticos o alguno no puede leerse, verás **No comparable**. Una fila ambigua, ausente o incompleta produce **Revisar las fuentes**. Cambiar de archivo elimina el dictamen anterior.

## Privacidad y límites

El servidor escucha en `127.0.0.1`. El navegador lee los PDF seleccionados en memoria con PDF.js. El servidor entrega recursos locales, sin una ruta para subir archivos. El piloto no guarda los textos en almacenamiento persistente ni llama a modelos externos. Pulsa **Limpiar** para cerrar los lectores. Usa `Ctrl+C` en la terminal para detener el servidor.

- PDF con texto seleccionable en español, de hasta 10 MiB, 100 páginas y 100 000 caracteres por página. Los archivos protegidos que requieren contraseña y los escaneos sin texto quedan fuera.
- Se admiten meses escritos en español, día/mes/año de cuatro dígitos y horarios de 12 o 24 horas con minutos. El lector usa reglas para frases y tablas sencillas. Algunos formatos, códigos partidos, contenidos rotados o filas divididas entre páginas pueden perderse.
- Una anotación PDF de tachado en una página candidata exige revisión. Las líneas dibujadas, imágenes superpuestas y otros cambios visuales podrían pasar inadvertidos. Comprueba siempre las citas en los originales. La comparación se limita a los dos documentos elegidos y no determina la versión vigente.

## Resultados y pruebas

En la [evaluación local](docs/aceptacion.md), el piloto identificó **10/10 cambios y 10/10 plazos equivalentes**, con cero errores críticos. Los [20 pares sintéticos](docs/imagenes/filas.png) comparten una plantilla. Este resultado mide el comportamiento en esos ejemplos.

En un expediente público del Registro Inmobiliario, el lector identificó el mismo cierre en ambas versiones, el 2 de septiembre de 2025 a las 14:30. La apertura figuraba a las 15:00. Puedes cotejarlo en el [pliego, páginas 6 y 7](https://ri.gob.do/wp-content/uploads/2025/08/10.Pliego-de-condiciones-006.pdf#page=6) y la [enmienda 2, página 1](https://ri.gob.do/wp-content/uploads/2025/09/14.Enmienda-No.-2.pdf#page=1). Este expediente se usó para ajustar la lectura de columnas.

Para repetir las pruebas, ejecuta desde la raíz del proyecto en otra terminal. `npm run samples` permite regenerar los ejemplos si lo necesitas.

```sh
npx playwright install chromium
npm test
npm run test:ui
npm run check
```

El último comando genera 20 pares de PDF ficticios y compara los resultados de pantalla con una [clave independiente](tests/key.mjs). Se necesitan al menos 9/10 cambios y 9/10 igualdades correctas. Un error crítico bloquea el lote aunque se alcance ese mínimo. El [flujo de GitHub Actions](.github/workflows/pliego.yml) ejecuta las pruebas unitarias, el recorrido de navegador y el control de los 20 pares. Las dos últimas filas de esta tabla muestran cómo provocar fallos deliberados en local.

| Comando | Código | Motivo |
|---|---:|---|
| `npm run check` | 0 | Se cumplen los criterios |
| `npm run check -- --mutate` | 1 | Se altera un minuto del resultado C01 |
| `npm run check -- --omit` | 2 | Falta una respuesta obligatoria |

[Registro de aceptación](docs/aceptacion.md) · [Diseño](docs/superpowers/specs/2026-12-20-pliego-al-dia-design.md) · [Plan](docs/superpowers/plans/2026-12-20-pliego-al-dia.md) · [Flujo de CI](.github/workflows/pliego.yml)
