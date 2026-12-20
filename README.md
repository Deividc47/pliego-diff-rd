# Pliego al Día

[English](README.en.md) · [Pruebas y resultados](docs/aceptacion.md) · [Vista móvil](docs/imagenes/movil.png) · [Procedencia](ORIGEN.md)

**¿Cambió el plazo para entregar la oferta?** Compara un pliego y una enmienda del mismo proceso. Revisa la fecha y hora de cierre junto a las dos páginas que respaldan el resultado.

En el ejemplo, la recepción pasa del **12 de mayo a las 14:30** al **14 de mayo a las 11:00**. Las 11:30 corresponden a la apertura. El visor resalta la fila de recepción para que puedas comprobarlo antes de cambiar tu agenda.

![Comparación de dos PDF ficticios con sus fechas y filas de recepción resaltadas](docs/imagenes/comparacion.png)

## Probar la demo

Con Node.js 22.14 o posterior y npm, ejecuta desde la carpeta del proyecto. El primer comando instala las dependencias. Si ya están instaladas, basta con `npm start`.

```sh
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

## Qué se procesa

El servidor escucha en `127.0.0.1`. El navegador lee los PDF seleccionados en memoria con PDF.js. El servidor entrega recursos locales, sin una ruta para subir archivos. El piloto no guarda los textos en almacenamiento persistente ni llama a modelos externos. Pulsa **Limpiar** para cerrar los lectores. Usa `Ctrl+C` en la terminal para detener el servidor.

El [lector](public/reader.mjs) conserva coordenadas y página. El [extractor](public/rows.mjs) agrupa renglones, identifica el código y separa el cierre de otras actividades. El [comparador](public/decision.mjs) normaliza las fechas y horas sin convertir la zona horaria.

- PDF con texto seleccionable en español, de hasta 10 MiB, 100 páginas y 100 000 caracteres por página. Los archivos protegidos que requieren contraseña y los escaneos sin texto quedan fuera.
- Se admiten meses escritos en español, día/mes/año de cuatro dígitos y horarios de 12 o 24 horas con minutos. El lector usa reglas para frases y tablas sencillas. Algunos formatos, códigos partidos, contenidos rotados o filas divididas entre páginas pueden perderse.
- Una anotación PDF de tachado en una página candidata exige revisión. Las líneas dibujadas, imágenes superpuestas y otros cambios visuales podrían pasar inadvertidos. Comprueba siempre las citas en los originales. La comparación se limita a los dos documentos elegidos y no determina la versión vigente.

## Verificar el piloto

Instala Chromium para las pruebas de navegador. Los seis PDF de la demo ya están incluidos. `npm run samples` los vuelve a generar de forma opcional.

```sh
npx playwright install chromium
npm test
npm run test:ui
npm run check
```

El último comando genera 20 pares de PDF ficticios y compara los resultados de pantalla con una [clave independiente](tests/key.mjs). Se necesitan al menos 9/10 cambios y 9/10 igualdades correctas. Un error crítico bloquea el lote aunque se alcance ese mínimo. Los dos comandos siguientes deben ejecutarse por separado y fallar intencionalmente.

| Comando | Código | Motivo |
|---|---:|---|
| `npm run check` | 0 | Se cumplen los criterios |
| `npm run check -- --mutate` | 1 | Se altera un minuto del resultado C01 |
| `npm run check -- --omit` | 2 | Falta una respuesta obligatoria |

[Registro de aceptación](docs/aceptacion.md) · [Diseño](docs/superpowers/specs/2026-12-20-pliego-al-dia-design.md) · [Plan](docs/superpowers/plans/2026-12-20-pliego-al-dia.md) · [Flujo de CI](.github/workflows/pliego.yml)
