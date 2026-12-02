# Etapa 2 · Contratación: lluvia de ideas con 7 lentes

**Fecha:** 2026-11-28
**Modo:** lluvia de ideas (BRAINSTORM)
**Hipótesis revisada:** la que estaba en `notas_contratacion.md`, sección "Hipótesis para la revisión Goldfish" (archivo borrado el 2026-12-02; la versión corregida es "El flujo" de `concepts_brief_contratacion.md`).

## Revisores

| Lente | Qué mira | Estado |
| --- | --- | --- |
| `egm-design` | Arquitectura y modelo de datos | completó |
| `egm-codebase-details` | Lo que de verdad hay en el código | completó |
| `egm-zoom-out` | Simplicidad y alcance | completó |
| `egm-comprehension` | Lector que no conoce la app | completó |
| `egm-implementation-readiness` | Si ya se puede construir | completó |
| `egm-structural` | Orden de las piezas y del contrato | completó |
| `egm-inventive-catalyst` | Contradicciones y cómo eliminarlas | completó |

**Límite común:** ningún revisor leyó completo el plan de implementación de la etapa 1 (`organizacion-ministerio.md`, líneas 605 a 1119). Solo buscaron palabras ahí, y no encontraron nada de contratación. Revisé en el código tres afirmaciones clave y son ciertas:
- el evento nace `confirmado` (`0001_modelo.sql:41`);
- borrar el ministerio borra en cascada sus eventos (`0001_modelo.sql:33`);
- el diseño prohíbe guardar la IP (`organizacion-ministerio.md:377` y `:506`).

---

## 1. Riesgos y objeciones más fuertes

Primero van los más graves. Entre paréntesis, los lentes que los levantaron.

### Alta 1. El estado del evento tendría dos dueños
*(design, codebase-details, implementation-readiness, structural)*
- Hoy el evento tiene tres estados: tentativo, confirmado y cancelado. Cualquier coordinador los cambia con `guardar_evento` (`0003_reglas.sql:219`), y Riders crea los eventos ya confirmados.
- Si se agregan al evento estados como "cotizado" o "contrato enviado", se rompen la regla de la base, la etapa 1 (`link_abrir`, `contestar_link`, las etiquetas de `Evento.tsx`) y Riders.
- **Solución:** el evento se queda con sus 3 estados. La contratación va en su propia tabla, colgada del evento. Es la regla de la etapa 1, "facetas, no estados obligatorios" (`concepts_brief.md:243`). Una sola función del servidor pasa el evento a confirmado, y solo si sigue tentativo. Nunca lo saca de cancelado.

### Alta 2. El cliente no debe escribir directo en el evento ni en el rider
*(los 7 lentes)*
- Si el cliente cambia la fecha o el lugar desde su link, el disparador de `0003_reglas.sql:45-48` pasa a *por reconfirmar* a los músicos que ya dijeron que sí, sin que el líder lo vea.
- Si escribe en la logística del rider, choca con el guardado automático de Riders. Además, el rider diría lo que pidió el cliente sin que nadie lo revise. Es el mismo error que ya se corrigió en "Llena tu ficha" (M10).
- **Solución:** lo que contesta el cliente se guarda aparte, como **solicitud**. El líder lo pasa al evento o al rider con un botón, igual que los avisos del rider. La app sugiere y nunca cambia sola.

### Alta 3. Las cláusulas del contrato no caben donde viven las del rider
*(codebase-details, implementation-readiness, design, structural)*
- Las cláusulas de Riders viven dentro de `ministerios.datos`, y Riders reescribe ese bloque completo cada vez que guarda. Si ahí entran las cláusulas de pago y cancelación, pasa una de dos cosas: salen impresas en el rider que recibe el ingeniero de sonido, o Riders las borra al guardar.
- **Solución:** se reusan la forma de la cláusula (`titulo`, `texto`, `aplica`) y la plantilla `{si:…}` de D-105, pero en una **lista aparte** con su propio vocabulario de condiciones: anticipo, comidas del cliente, hospedaje del cliente, celebración litúrgica. Riders no se toca.

### Alta 4. Un contrato aceptado hoy se podría borrar o reescribir
*(design, implementation-readiness)*
- Borrar el ministerio borra en cascada sus eventos y versiones. Además, `borrar_datos_persona` reescribe las versiones del rider.
- **Solución:** una tabla de versiones del contrato que solo crece y que no se borra en cascada. Cada versión guarda:
  - el texto ya armado;
  - los montos;
  - el plan de pagos y la cancelación copiados, no referenciados;
  - su huella (SHA-256).

  Nunca se vuelve a armar desde las reglas del ministerio, porque esas cambian.

### Alta 5. "Aceptar" no tiene prueba ni dice quién se obligó
*(comprehension, implementation-readiness, inventive-catalyst, design)*
- Los links se reenvían. Si la secretaria parroquial toca "Acepto", no queda claro quién se comprometió.
- La etapa 1 prohíbe guardar la IP, así que guardarla como prueba choca con esa regla.
- **Solución:** aceptar siempre se hace con un botón, nunca con solo abrir el link. Al aceptar se guardan:
  - el nombre escrito;
  - "acepto en nombre de";
  - la fecha y hora;
  - el identificador del navegador;
  - la huella de la versión exacta que vio el cliente.

  Si esa versión ya cambió, la app responde "Esta propuesta cambió". Mandar el PDF por WhatsApp deja otro registro, fuera de la app y con fecha. Hay que decir con claridad que esto no es firma electrónica avanzada.

### Alta 6. Demasiado para una sola etapa
*(zoom-out, implementation-readiness)*
- Son cinco cosas en fila, cada una con sus propios estados y reglas: cuestionario, motor de precios, cotización con marca, contrato y pagos.
- Lo que de verdad le hace falta a Memo es que **el cliente acepte por su link un documento con lo acordado, y que esa versión quede fija**.
- El motor de precios configurable "para cualquier ministerio" es lo más caro de construir y lo menos probado, y el cliente nunca ve su resultado.

### Media 7. El link del cliente necesita reglas propias
*(design, codebase-details, implementation-readiness)*
- **Una llave de otro tipo** (`cliente:<id>:<generación>`) en `llaves.ts`, para que no sirva en los links del grupo o personales.
- **Una función de lectura propia.** Si se reusa `link_abrir`, el cliente vería los nombres de la comitiva.
- **Su propia generación.** Así, sacar un link nuevo del grupo no tumba el del cliente.
- **Su propia caducidad.** Hoy un link caduca 2 días después del evento, y si el evento no tiene fecha nunca caduca. El cliente necesita el link después del evento para ver el contrato y el pago "al terminar".
- **Un link por solicitud, no por cliente.** Si una parroquia contrata dos veces, no debe ver todo su historial.

### Media 8. Precio por persona sin comitiva todavía
*(comprehension, inventive-catalyst, design, implementation-readiness)*
- Al cotizar todavía no se sabe quién va.
- **Solución:** cotizar sobre los **puestos** de la etapa 1 (qué instrumentos y cuántos). El contrato fija cuántas personas se cotizaron y qué pasa si van menos.

### Media 9. Las preguntas del link piden cosas que el cliente no sabe
*(comprehension)*
- **"Sonido":** el párroco no sabe si la bocina de la parroquia cuenta. Conviene preguntar en lenguaje simple y dar la opción "no sé".
- **"Duración":** no se sabe si es la misa o todo el tiempo en el lugar.
- **"Quién cubre hospedaje":** el cliente no sabe cuántas personas van. Primero hay que decirle "suelen ir de 6 a 10".
- **Al volver días después:** el cliente necesita ver en qué paso va y a quién le toca moverse.

### Media 10. "Tentativo" cambia de significado
*(comprehension)*
- En la etapa 1 quiere decir "fecha pedida, armando comitiva". Con la contratación serían también "un cliente llenó un formulario". Las solicitudes que nadie contesta llenarían el tablero, y algún músico podría apartar una fecha que nunca se contrata.

### Media 11. Falta todo lo de dinero
*(implementation-readiness, design, codebase-details)*
- Hoy no hay ninguna columna de montos. Falta definir:
  - los montos con su moneda;
  - el plan de pagos como cuotas que suman exactamente el total (la última absorbe el redondeo);
  - un texto que diga si el precio "incluye o no incluye IVA";
  - los pagos anotados en una tabla que solo crece, ligados a una cuota, para poder responder "¿cuánto falta?".

### Media 12. Permisos
*(implementation-readiness, comprehension, design)*
- Hoy el líder y el coordinador tienen los mismos permisos (`es_del_ministerio`). No está decidido si el coordinador ve precios o aprueba una cotización.

### Baja 13. Intenciones de oración
*(structural, comprehension, inventive-catalyst)*
- Son datos sensibles. Deben verlas solo el líder y los coordinadores. Nunca salen en el rider, y el contrato solo dice que se recibieron.

### Baja 14. "Cotización" choca con el donativo u ofrenda
*(comprehension)*
- Para un párroco, que una misa tenga "cotización" suena a negocio. Con donativo hace falta otra palabra, como "propuesta".

---

## 2. Contradicciones de fondo y cómo resolverlas

| # | Contradicción | Resolución propuesta |
| --- | --- | --- |
| 1 | **Cláusulas según el tipo de evento** contra **D-020**: `Evento.tipo` es "solo etiqueta; nunca se usa para deducir nada" (`model.ts:250`). | El tipo se queda como etiqueta. Las cláusulas se encienden con **hechos** que contesta el cliente: "¿hay celebración litúrgica?", "¿quién preside?", "¿hay hospedaje?". Así una boda sin misa no saca la cláusula litúrgica, y D-020 sigue igual. *(inventive-catalyst, implementation-readiness, codebase-details)* |
| 2 | **"Nada se supone"** contra **"cláusulas que se encienden solas"** y contra **"sirve a cualquier ministerio"**: un ministerio nuevo arrancaría con el contrato vacío. | Se adopta por escrito la regla que D-100 ya usa: se encienden solas por una condición explícita, a la vista y apagables. Hay un catálogo de **ejemplos apagados** con "+ Usar este ejemplo", el patrón de D-105. Cada ejemplo dice "Revísalo con tu ministerio". El plan de pagos y la cancelación sí se eligen siempre. *(inventive-catalyst, design)* |
| 3 | **Una sola lista de cláusulas** contra **no ensuciar el rider**. | Una lista aparte para el contrato con la misma forma (ver Alta 3). El contrato no copia las cláusulas técnicas: cita el rider como **anexo técnico, versión N**. El lente inventive-catalyst propuso un campo `destino` en la misma lista, pero se descarta porque Riders reescribe `ministerios.datos` completo. *(structural, codebase-details, implementation-readiness)* |
| 4 | **Versión fija del contrato** contra **cambios legítimos** (fecha, número de músicos). | La versión aceptada nunca se edita. Un cambio importante crea la versión N+1 y la marca "por reaceptar". Es la misma idea de "por reconfirmar", pero hacia el cliente. Mientras el cliente no la acepta, sigue valiendo la versión N. *(inventive-catalyst, structural, zoom-out)* |
| 5 | **"El cliente nunca ve precio automático"** contra **cotizar rápido**. | La sugerencia vive solo en la vista interna, con un botón "Usar sugerido" y un motivo si se ajusta. La función del link solo lee la cotización **emitida**. Así la regla la cumple el servidor y no depende de la pantalla. *(inventive-catalyst, design, structural)* |
| 6 | **Confirmar al aceptar** contra **confirmar al pagar el anticipo**. | No se guarda como una opción aparte: se calcula. El evento queda confirmado cuando el contrato está aceptado **y** además el plan no pide anticipo **o** ya se anotó. Mientras tanto sigue tentativo, y la etapa 1 ya deja armar la comitiva. *(inventive-catalyst, structural)* |
| 7 | **"El cliente comparte intenciones"** contra **"el cliente no elige repertorio"**. | El link nunca pregunta por canciones. Pregunta por intenciones, peticiones y quién preside. **Justo debajo** aparece el texto del ministerio: "lo llevamos a la oración, sin prometerlo, sujeto a la liturgia y a quien preside". Así el cliente se entera **antes** y como una invitación, no en el contrato como un "no". El contrato solo lo repite, y el texto sale de una sola fuente. *(comprehension, inventive-catalyst)* |
| 8 | **Contrato que no cambia** contra **borrar datos a petición** (LFPDPPP). | Hay que decidirlo (pregunta 6). Mientras tanto, el contrato no se borra en cascada. |
| 9 | **Lo que dijo el cliente** contra **lo acordado**. | Son dos datos distintos. La respuesta del cliente es una foto que no cambia. "Quién cubre qué" se acuerda una sola vez, por evento, y de ahí leen el contrato y el rider. Riders solo lo usa para llenar campos de antemano. *(structural)* |

---

## 3. Qué se puede reutilizar de lo ya construido

**Del servidor de la etapa 1 (`app-ministerio/supabase/`):**
- `functions/_shared/llaves.ts`: la llave HMAC, `compara`, `leerToken` y `huella`. Solo se agrega el tipo `cliente:`.
- `functions/_shared/link.ts`: cómo está armado `resolver`, los errores tipo `link_no_sirve`, el corte de textos libres y CORS. Se copia el patrón para una función nueva, `cliente`.
- La **generación** del link, que permite revocarlo.
- `evento_versiones` (`0002_acceso.sql:61-64`): el patrón de tabla que solo crece, para las versiones del contrato.
- El disparador de historial (`0003_reglas.sql:69-77`): sirve de modelo para registrar quién movió la contratación y por dónde (cliente, líder o sistema).
- Las funciones con respuesta `ok`/`choque` y número de versión, junto con `es_del_ministerio` y `es_lider`.
- Los estados `tentativo` y `cancelado` del evento, ya existentes.
- Las pruebas: `pglite.ts` y `como()`.

**De Riders (`app-riders/`), como patrón y no como código compartido:**
- La forma de `Clausula` y la lógica "aplica + apagada + manual" (`calc.ts:889-898`).
- La plantilla `{si:condición}` (`calc.ts:1062-1100`, D-105).
- "Cláusulas anteriores / + Volver a agregar" (D-105), para los ejemplos apagados.
- `marca` y la hoja imprimible desde el navegador: la propuesta formal se hace en HTML y se imprime, sin generar PDF en el servidor.
- Mandar por `wa.me`.

**Compartir el código de Riders en el servidor no es realista.** Supabase solo sube `supabase/functions/`, y `calc.ts` depende de `catalog` e `i18n`. Management arma el texto del contrato y guarda la versión, igual que Riders "emite" sus versiones del rider.

**Cambio opcional en Riders:** agregar `cubre` a `comidas` y `terrestre` en `Logistica`. No rompe nada, pero Riders no lo mostraría hasta que se decida.

---

## 4. Qué falta definir: preguntas para Memo

1. **¿La cotización y el contrato pueden ser un solo documento, la "propuesta", con una sola aceptación?**
   *Por qué importa:* con dos documentos hay dos aceptaciones, el doble de estados y más pasos para el cliente. Con uno, la etapa queda a la mitad. Si el cliente pide cambios, sale una versión nueva.

2. **¿Qué confirma el evento: que el cliente acepte, o que el equipo anote el anticipo?**
   *Por qué importa:* define cuándo los músicos tratan la fecha como real. La propuesta es que salga del plan de pagos: si pide anticipo, se confirma al anotarlo; si no, al aceptar.

3. **¿Qué basta como aceptación: botón con nombre y cargo escritos, o hace falta algo más (firma dibujada, código por correo, IP)?**
   *Por qué importa:* la etapa 1 prohíbe guardar la IP, y un link reenviado deja que cualquiera acepte. Pedir más prueba cambia la regla de privacidad.

4. **¿Quién aprueba el precio y manda la propuesta: solo el líder, o también los coordinadores? ¿Los coordinadores ven el dinero?**
   *Por qué importa:* hoy los dos tienen los mismos permisos. Si solo el líder aprueba, hacen falta permisos nuevos y pruebas.

5. **Si cambian la fecha, el lugar o el número de músicos después de aceptar, ¿el cliente vuelve a aceptar una versión nueva?**
   *Por qué importa:* sin esta regla, la "versión fija" no protege a nadie, o se edita en silencio.

6. **Si el cliente pide borrar sus datos, o se borra el ministerio, ¿el contrato aceptado se conserva? ¿Por cuánto tiempo?**
   *Por qué importa:* hoy todo se borra en cascada. Un contrato puede ser prueba legal, y la ley de datos personales pide poder borrar.

7. **¿El evento tentativo nace cuando el líder crea la solicitud, o hasta que el cliente contesta?**
   *Por qué importa:* si nace al crearla, se ve en el tablero desde el primer día, pero las solicitudes sin respuesta lo llenan y los músicos pueden apartar fechas falsas. Si nace después, hay solicitudes sueltas fuera del tablero.

*Para confirmar después, ya con una propuesta por omisión:*
- quién ve las intenciones (solo el líder y los coordinadores);
- moneda e IVA (texto libre "incluye/no incluye");
- hasta cuándo sirve el link del cliente (hasta que se salde el último pago);
- si el cliente puede cancelar desde su link (por ahora, solo lo anota el equipo).

---

## 5. Propuesta de alcance mínimo para esta etapa

**Idea central:** un link por solicitud, una propuesta con versión fija, una aceptación con prueba y un estado calculado. Todo lo demás pasa a la siguiente etapa.

### Entra ahora
1. **El líder crea la solicitud y manda el link** por `wa.me` o con "Copiar link". Puede llenar de antemano lo que ya sabe.
2. **El cliente contesta hechos,** no preferencias:
   - fecha, lugar y quién lo contacta;
   - si hay celebración litúrgica y quién preside;
   - tiempo total del ministerio en el lugar;
   - sonido, en lenguaje simple y con "no sé";
   - quién cubre comidas, hospedaje y transporte;
   - intenciones y peticiones, con el texto del repertorio justo debajo.

   Las respuestas se guardan como solicitud. El cliente ve en qué paso va.
3. **El líder pasa las respuestas al evento** con un botón. Desde ahí, el evento y el rider son la fuente, y nada se escribe solo.
4. **El equipo escribe el total a mano,** con su desglose, los puestos que se cotizaron y un motivo. Además elige el plan de pagos: por omisión el del ministerio, como cuotas en porcentaje.
5. **La app arma una propuesta** en HTML imprimible con la marca del ministerio. Lleva:
   - las partes;
   - fecha y lugar;
   - el alcance;
   - una tabla de quién cubre qué;
   - honorarios o donativo;
   - el plan de pagos;
   - la cancelación, en texto;
   - repertorio y liturgia;
   - fuerza mayor;
   - "cambios = versión nueva";
   - el rider como anexo, versión N;
   - las cláusulas propias que se encendieron, con la razón a la vista ("aparece porque hay hospedaje").
6. **El cliente acepta** con un botón, su nombre escrito y "en nombre de". Esa versión queda fija con su huella, y la app guarda quién la aceptó y cuándo.
7. **El evento se confirma** al aceptar, o al anotar el anticipo si el plan lo pide. Desde ahí sigue la etapa 1.
8. **Pagos:** el equipo anota lo que recibe ("recibido el día X"), ligado a su cuota.

### Lo que no se toca
- `eventos.estado` y su regla en la base.
- `ministerios.datos`, `evento_rider.datos`, `link_abrir`, `contestar_link` y `link_generacion`.
- Riders, salvo campos opcionales.
- Las migraciones nuevas solo agregan, a partir de la `0006`.
- La contratación empieza **apagada por ministerio** hasta que el ministerio la activa.

### Pruebas mínimas (PGlite)
- Aceptar una versión vieja responde "cambió" y no escribe nada.
- Una versión aceptada no se puede editar.
- La llave de un tipo de link no sirve en otro.
- Al aceptar, el evento pasa a confirmado y queda su línea de historial, en una sola transacción.
- Guardar el ministerio desde Riders no toca las cláusulas del contrato.
- Las cuotas suman exactamente el total.
- Las pruebas de Riders pasan sin tocarlas.

### Siguiente etapa (no descartado)
- Motor de precios con reglas por ministerio (escalonado por persona, por hora, fijo, donativo) y calculadora que sugiere el precio.
- Cotización y contrato como documentos separados, si la respuesta a la pregunta 1 lo pide.
- Firma con más valor legal: código por correo, conservación tipo NOM-151, PDF con huella.
- Saldo, recordatorios de pago y "pago reportado por el cliente".
- Política de cancelación por tramos, con cálculo de penalización.
- Que el cliente proponga cambios o cancele dentro de la app.
- Una entidad de cliente que se reusa entre contrataciones, la puerta 4 de M5.
- Facturación (CFDI) y varias monedas por ministerio.
- Plantillas de presentación con más diseño.
- Grabar o transmitir el evento como cláusula.

**Advertencia:** nada de esto es asesoría legal. Antes de usar contratos reales, conviene que alguien revise los textos de ejemplo y el valor de la aceptación.
