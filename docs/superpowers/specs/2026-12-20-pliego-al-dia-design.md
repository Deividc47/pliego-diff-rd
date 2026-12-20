# Pliego al Día · Diseño del primer piloto

**20 de diciembre de 2026 · Proyecto 03 del portafolio de IA para República Dominicana · Repositorio local `pliego-diff-rd`**

## Decisión que ayuda a tomar

Una persona que prepara ofertas necesita saber si cambió el cierre de recepción entre un pliego y una enmienda. La demo local compara exclusivamente esos dos PDF con texto seleccionable. Muestra el día y la hora que figuran en cada documento y permite comprobar la fuente antes de actuar. La persona elige las versiones. El resultado se limita a ese par y no establece qué documento está vigente.

**Ejemplo ficticio.** La recepción del proceso DEMO-CP-BS-2026-001 cerraba el 12 de mayo de 2026 a las 14:30. La enmienda la mueve al 14 de mayo a las 11:00. La apertura figura a las 11:30. El proveedor ve el cambio de cierre, localiza ambas filas y comprueba que la nueva hora corresponde a recepción.

## Recorrido en el navegador

1. Elegir **Pliego** y **Enmienda** o probar un par de ejemplo. Identificar los archivos por rol y nombre. Cambiar cualquier archivo invalida el resultado anterior y cancela el trabajo pendiente.
2. Pulsar **Comparar**. Validar los PDF y verificar que el código de proceso sea inequívoco y coincida. El nombre del archivo por sí solo no identifica el proceso.
3. Mostrar el resultado y, debajo, dos lectores con el PDF original y la enmienda. Cada evidencia incluye la página física desde 1, el fragmento literal y un enlace para ir a la página en el lector correspondiente. Indicar el área de la fila cuando se conoce. En pantalla estrecha presentar los lectores en secuencia.
4. Poder revisar páginas vecinas, sustituir un documento o limpiar la sesión. Una duda muestra su motivo y las páginas candidatas que puedan localizarse. La decisión de usar la información le corresponde al proveedor.

## Resultados y reglas

| Estado | Condición | Qué se permite mostrar |
|---|---|---|
| Cambió | Dos cierres completos y distintos para el mismo proceso | Fecha y hora anteriores y propuestas, con ambas fuentes. Un cambio solo de hora cuenta. |
| Sin cambio | Dos cierres completos e iguales tras normalizar | Ambos valores y sus citas. Otras filas pueden cambiar. |
| Revisar | Fila ausente, fechas rivales, hora incompleta, identificador incierto o pérdida de estructura | Motivo y fragmentos disponibles. Sin fecha propuesta ni afirmación de que el cierre se mantuvo. |
| No comparable | Códigos diferentes, archivo inválido, idéntico, protegido, sin capa de texto o fuera de límites | Identificar el problema y pedir otro archivo. Descartar resultados anteriores. |

Un dato válido exige una fila o frase de recepción de ofertas, una fecha de calendario válida, una hora de cierre explícita y evidencia localizable. Admitir fechas en español con mes escrito o día/mes/año de cuatro dígitos, reloj de 24 horas y de 12 con a. m. o p. m. Conservar la hora documental sin conversión de zona. Una equivalencia de formato no constituye un cambio.

Distinguir el límite de entrega de una apertura, visita, consulta o subsanación. Unir renglones por coordenadas dentro de la misma fila hasta la actividad siguiente. Si la fecha y la hora ya están completas en una página, una apertura en la siguiente no las sustituye. Cuando para cerrar la lectura haga falta inferir una asociación entre páginas, pedir revisión. Ante tachaduras o varias fechas que el lector no permita resolver, no escoger automáticamente la última. No deducir continuidad del silencio de una enmienda.

## Implementación propuesta y reutilización

Un servidor Node.js en la interfaz de bucle local sirve archivos estáticos y ejemplos. El navegador procesa los documentos en memoria con PDF.js y su worker local. Sin subir archivos al servidor, usar redes externas ni conservar texto en registros o almacenamiento del navegador. Límites iniciales por PDF de 10 MiB y 100 páginas, con un máximo de 100,000 caracteres por página. Procesar por página y liberar recursos al cambiar de par.

| Origen fijado | Qué se aprovecha | Trabajo específico del piloto |
|---|---|---|
| Orbit API · `universal-api-tester` · `c4919c4` | Validación estructural de `src/pdf-envelope.mjs`, lectura acotada y representación de `src/pdf-preview.jsx`, distribución local de PDF.js en `build.mjs` | Adaptar la validación a archivos locales. Conservar coordenadas, página y texto original antes de normalizar. El buscador lineal existente pierde columnas. |
| Alcance Voz · `f3ede9d` | Servidor local de `server.mjs` y separación entre propuesta, advertencia y revisión de `public/review.mjs` | Aplicar el patrón a fechas y citas. Evitar que siga visible una propuesta al cambiar el archivo. |
| Orbit Eval · `fbc97eb` | Clave independiente por ID de `src/voz.mjs`, pruebas del control y códigos de salida de `scripts/check.mjs` | Evaluar las salidas nuevas del lector de PDF. Un adaptador propio compara estado, fechas y fuentes. El comparador de cotizaciones no acepta pliegos directamente. |

Registrar origen, versiones y permisos de las piezas que se incorporen. Los repositorios originales permanecen intactos y la demo debe funcionar sin ellos. En esta etapa la extracción usa reglas y geometría documental. No requiere un modelo generativo. Una futura prueba con un modelo deberá demostrar mejoras frente a esta referencia sin añadir fechas erróneas.

## Evidencia y aceptación

**Demostración técnica.** Preparar ejemplos sintéticos de cambio, igualdad y duda. Reservar aparte 20 pares sintéticos con clave manual congelada por ID, diez con cambio y diez sin cambio. Exigir al menos 9/10 respuestas exactas en cada grupo y cero afirmaciones equivocadas. Una revisión segura resta cobertura. Una respuesta que afirma un resultado sin su evidencia correcta es crítica. Los casos ambiguos y archivos inválidos se ensayan aparte y deben quedar bloqueados en su totalidad.

Probar desde los PDF hasta el resultado visible, incluidos enlaces a páginas, horarios de apertura como distracción, fecha imposible, cambio solo de hora, tabla ambigua, archivos cruzados y sustitución durante una lectura. El control automático debe devolver 0 al pasar, 1 al incumplir la política y 2 ante una ejecución incompleta o una clave inválida. Demostrar con una alteración deliberada que un solo error crítico detiene el control. Preparar el flujo de CI localmente.

**Contraste público.** En el proceso RI-CP-BS-2025-006, la recepción cierra el 2 de septiembre de 2025 a las 14:30 y la apertura empieza a las 15:00. La fila del pliego continúa en la página siguiente. Usar el caso para detectar falsas alarmas. Solo corresponde indicar igualdad con ambas citas correctas. Si la extracción falla, registrar revisión como pérdida de cobertura. [Pliego, páginas 6–7](https://ri.gob.do/wp-content/uploads/2025/08/10.Pliego-de-condiciones-006.pdf#page=6) · [Enmienda 2, página 1](https://ri.gob.do/wp-content/uploads/2025/09/14.Enmienda-No.-2.pdf#page=1).

**Validación con proveedores.** Mostrar dos ejemplos a dos proveedores y pedir diez pares públicos entre ambos para una segunda sesión. Ampliar hasta 20 pares reales, diez por grupo, etiquetados por dos revisores antes de ejecutar la prueba. Resolver discrepancias y documentar exclusiones. Aplicar los mismos umbrales, medir revisiones innecesarias y comparar la mediana y el percentil 95 del tiempo hasta verificar ambas fuentes contra buscar «recepción» manualmente. Alternar el orden de los métodos. Separar estos resultados de los sintéticos. Quedan pendientes la validación comercial y las mediciones de campo.

## Alcance de entrega

Repositorio independiente, instrucciones en español e inglés, ejemplos propios, pruebas reproducibles y documentación de límites. Fuera del piloto quedan escaneos con OCR, rastreo del portal, análisis jurídico, búsqueda de la última versión, alertas, calendario, cuentas y envío de ofertas. La publicación en GitHub es una decisión posterior.
