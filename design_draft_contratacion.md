# Management, etapa 2: contratación (link del cliente, cotización y contrato)

*   **Autor:** Memo Vargas
*   **Estado:** Borrador terminado (las 5 secciones aprobadas por Memo el 2026-11-28)
*   **Fecha:** 2026-11-28
*   **De dónde salen las decisiones:** del [brief de la contratación](concepts_brief_contratacion.md), sección "Decisiones de Memo". Lo que diga "propuesta de Claudio" todavía no lo aprueba Memo.
*   **Se apoya en:** el diseño de la etapa 1, [organizacion-ministerio.md](docs/designs/organizacion-ministerio.md), que ya está construido.

--------------------------------------------------------------------------------

## Resumen

La etapa 2 agrega a Management la **contratación**: todo lo que pasa entre que alguien quiere contratar al ministerio y el evento queda confirmado.

1. El equipo del ministerio le manda al cliente **un link propio para esa contratación**.
2. El cliente contesta unas preguntas claras sobre su evento.
3. El equipo arma la **cotización** con ayuda de sus tarifas, que solo ve el equipo.
4. El cliente acepta la cotización en su link.
5. El equipo manda el **contrato**.
6. El cliente lo firma en el mismo link: escribe su nombre, pone en nombre de quién firma, dibuja su firma con el dedo y toca "Acepto".
7. Al firmar, el evento pasa de tentativo a confirmado, y sigue lo de la etapa 1: comitiva, link al grupo y rider.

Es para **cualquier ministerio de música católica**. Cada ministerio pone sus tarifas, su plan de pagos y sus cláusulas. La app trae ejemplos, pero todos empiezan apagados.

## Palabras que usa este documento

*   **Equipo:** el líder y los coordinadores de un ministerio. En la contratación pueden hacer exactamente lo mismo.
*   **Cliente:** quien contrata al ministerio: una parroquia, una pareja que se casa, un movimiento, un colegio… No tiene cuenta en la app.
*   **Contratación:** todo el camino de un cliente para un evento, desde el link hasta el contrato firmado. Hay una por evento.
*   **Link del cliente:** el link que el equipo le manda al cliente. Es de esa contratación, no del cliente: si la misma parroquia contrata dos veces, recibe dos links.
*   **Solicitud:** lo que contestó el cliente en su link. Se guarda tal cual y no cambia el evento hasta que el equipo lo pasa con un botón.
*   **"Por contestar":** la lista de links que ya se mandaron y que el cliente no ha terminado de llenar. Todavía no son eventos.
*   **Tarifa:** una tabla que llena el ministerio y que solo ve el equipo. Por ejemplo, "Concierto de un día": si van 8, tanto por persona; si van 13, tanto.
*   **Parte del ministerio:** una persona extra que se cobra para ahorros del ministerio y para reparar el equipo. Es opcional.
*   **Viáticos:** gastos del viaje: vuelos, hotel, gasolina, casetas, comidas y transporte local. En cada uno se marca quién lo cubre.
*   **Precio sugerido:** la cuenta que hace la app con la tarifa, cuántos van y los viáticos. Solo lo ve el equipo.
*   **Cotización:** el documento con el precio que recibe el cliente. Muestra un solo total, sin explicar cómo se calculó.
*   **Contrato:** el documento con todas las condiciones. Sale después de que el cliente acepta la cotización.
*   **Versión:** cada cotización o contrato que se manda se guarda completo y ya no cambia. Si algo cambia, sale una versión nueva.
*   **Firma:** lo que el cliente hace para aceptar el contrato: su nombre, "en nombre de", su firma dibujada con el dedo y el botón "Acepto". No es firma electrónica avanzada.
*   **Plan de pagos:** en cuántas partes se paga y cuándo. Por ejemplo, 30 % al firmar y 70 % al terminar. Cada ministerio tiene uno por omisión, que se cambia por evento.
*   **Precio o donativo:** en cada evento el equipo elige cómo se cobra. Con **precio** hay tarifa, total y plan de pagos. Con **donativo** la cotización dice "Donativo sugerido: X" o solo "Donativo voluntario", sin anticipo ni porcentajes, y se entrega una sola vez (el día del evento o al terminar). Memo lo aprobó el 2026-11-28.
*   **Cláusula:** un párrafo del contrato. Puede aparecer sola cuando se cumple una condición ("aparece porque hay hospedaje") o elegirse a mano. Tiene la misma forma que las cláusulas de Riders, pero vive en otra lista.
*   **Huella:** un resumen (SHA-256) del texto de una versión. Sirve para comprobar que lo que firmó el cliente es exactamente lo que se guardó.
*   Las palabras de la etapa 1 (comitiva, generación, llave, id del navegador, `ref_riders`…) significan lo mismo. Están en su [diseño](docs/designs/organizacion-ministerio.md#palabras-que-usa-este-documento).

## El problema

Hoy la contratación de un ministerio pasa casi toda por WhatsApp y de palabra:

- **Las preguntas se hacen a pedazos.** El equipo pregunta la fecha, luego el lugar, luego si hay sonido, luego las comidas… Siempre se olvida algo, y ese olvido aparece el día del evento: no hay sonido, nadie pensó en la comida o el hotel no estaba reservado.
- **El cliente no sabe qué está contratando.** No queda claro qué incluye el servicio, qué le toca a él (comidas, hospedaje, vuelos) ni qué no se puede pedir. En un ministerio católico eso incluye algo que un cliente no espera: **el repertorio no lo elige él**. Sale de un discernimiento en oración, con humildad y obediencia a la liturgia y a quien preside.
- **No hay contrato.** El trato se cierra con un "sí" por WhatsApp. Si el cliente cancela, cambia la fecha o no paga, no hay nada escrito a qué volver. Memo: "tener todo por contrato es algo que nos hace mucha falta".
- **La cotización se hace de cabeza.** El precio cambia según cuántos van, el tipo de evento y los viáticos. Cada vez se rehace la cuenta, y no queda registro de cuánto se cobró ni por qué.
- **La presentación es informal.** Un número en un mensaje no se ve como el trabajo serio de un ministerio.

## Objetivos

1. **El cliente contesta todo de una vez y en lenguaje simple**, desde su teléfono, con "no sé" donde haga falta. Así nada se queda en el aire: fecha, lugar, si hay misa y quién preside, tiempo en el lugar, sonido, quién cubre comidas, hospedaje y transporte, intenciones y peticiones.
2. **El equipo cotiza con ayuda y sin rehacer la cuenta:**
   - con tarifas guardadas una sola vez;
   - con la parte del ministerio, si la usan;
   - con una lista de viáticos para que no se olvide ninguno.
   
   El número final siempre lo pone el equipo.
3. **La cotización y el contrato se ven formales:** con la marca del ministerio, imprimibles y en el mismo link del cliente.
4. **El contrato educa al cliente:**
   - qué incluye el servicio;
   - qué le toca a él;
   - el plan de pagos y la cancelación;
   - cómo se elige el repertorio.
   
   Las cláusulas aparecen según el evento y dicen por qué aparecen.
5. **Queda prueba de lo firmado:**
   - quién firmó, en nombre de quién y cuándo;
   - la versión exacta que leyó;
   - el PDF que descarga el cliente.
   
   Nada firmado se edita ni se borra con el resto.
6. **La contratación y la organización se conectan solas.** Al firmar, el evento queda confirmado y el equipo sigue con la comitiva, el link al grupo y el rider sin capturar nada dos veces.
7. **No se rompe nada de lo que ya funciona.** La etapa 1 y Riders siguen igual, y la contratación empieza apagada en cada ministerio.

## Lo que no entra en esta etapa (siguiente etapa; nada se descarta)

*   **Cobrar dentro de la app.** Los pagos solo se anotan. Saldo, recordatorios y "el cliente avisa que ya pagó" van en la siguiente etapa.
*   **Firma con más valor legal**, como un código por correo o una constancia NOM-151.
*   **Mandar documentos o copias de datos por correo.** Pide conectar un servicio de correo aparte. Por ahora: link, WhatsApp y descarga.
*   **Cancelación por tramos con cálculo de la penalización.** Por ahora, la cancelación es texto en una cláusula.
*   **Que el cliente proponga cambios o cancele desde su link.** Por ahora se lo dice al equipo, y el equipo saca la versión nueva.
*   **Una ficha de cliente que se reuse entre contrataciones.**
*   **Facturación (CFDI)** y varias monedas por ministerio.
*   **Plantillas con más diseño** para la cotización y el contrato.
*   **Aviso cuando la comitiva confirmada queda por debajo del mínimo de la tarifa.** Lo propuso Claudio y Memo no lo ha decidido.

## Preguntas abiertas

*   **P1 · Valor legal:** si la firma dibujada, con nombre y huella, alcanza como prueba en México. Antes de usar contratos reales, un abogado debe revisar esto y los textos de ejemplo. No bloquea el diseño.
*   ~~**P2 · Viáticos**~~ **Resuelta (Memo, 2026-11-28):** no hay regla general; se decide **en cada evento**. A veces el cliente paga absolutamente todo y el ministerio no cotiza viáticos; otras veces el ministerio los cotiza. En cada evento, cada viático se marca como "lo cubre el organizador" (sin monto, va al contrato como obligación del cliente) o "lo cubre el ministerio" (con monto, se suma al total que ve el cliente). Si el organizador cubre todo, la lista queda sin montos.
*   **P3 · Moneda e IVA:** propuesta de Claudio: una moneda por ministerio (pesos por omisión) y un texto libre "incluye / no incluye IVA" en la cotización.
*   **P4 · Hasta cuándo sirve el link del cliente:** propuesta de Claudio: hasta 90 días después del evento, o hasta que el equipo lo cierre. Así el cliente puede ver su contrato y el pago "al terminar".
*   **P5 · ¿"Cotización" también para un donativo?** Para un párroco, "cotización" puede sonar a negocio. Memo usa "cotización". Propuesta de Claudio: que cada ministerio elija cómo se llama el documento ("Cotización" o "Propuesta"), con "Cotización" por omisión.
*   **P6 · Cuando el cliente no contesta por el link:** si el cliente da todo por WhatsApp y no quiere llenar nada, ¿el equipo puede llenar la solicitud él mismo y marcarla como contestada? Propuesta de Claudio: sí, con la marca "lo llenó el equipo" (ver R6).

## Recorridos clave del usuario

### R1: El equipo manda el link a un cliente nuevo

*   **Antes:** la contratación está encendida en el ministerio. Una parroquia le escribió a Memo por Instagram para pedir un concierto el 14 de marzo.
*   **Qué pasa:**
    1. Memo toca "Nueva contratación" y escribe lo que ya sabe: el nombre de la parroquia, quién lo contactó y la fecha.
    2. Manda el link por WhatsApp.
*   **Resultado:**
    - La contratación aparece en "Por contestar", no en el tablero de eventos.
    - Ningún músico la ve.

### R2: El cliente contesta

*   **Antes:** el párroco abre el link desde su teléfono.
*   **Qué pasa:**
    1. Ve los datos que Memo ya llenó y los confirma.
    2. Contesta lo demás.
    3. En "sonido" elige "no sé".
    4. En intenciones escribe por quién quieren orar. Justo debajo lee el texto del ministerio: las canciones se disciernen en oración, sin prometer, sujetas a la liturgia y a quien preside.
    5. Toca "Enviar".
*   **Resultado:**
    - En el tablero nace un **evento tentativo**, que solo ve el equipo.
    - El párroco ve "Recibimos tus respuestas. Te mandaremos la cotización por este mismo link".
    - Si cierra el link a medias y vuelve después, sigue donde se quedó.

### R3: El equipo arma y manda la cotización

*   **Antes:** el evento tentativo tiene su solicitud contestada.
*   **Qué pasa:**
    1. Una coordinadora abre la contratación.
    2. Pasa al evento la fecha y el lugar de la solicitud con un botón.
    3. Elige la tarifa "Concierto de un día" y pone que van 10.
    4. La app sugiere un monto con la tarifa y la parte del ministerio.
    5. La coordinadora agrega gasolina y casetas en los viáticos y marca que el hotel lo cubre la parroquia.
    6. Ajusta el total, escribe por qué y toca "Mandar cotización".
*   **Resultado:**
    - Se guarda la cotización versión 1, que ya no cambia.
    - El párroco la ve en su link con la marca del ministerio:
      - un solo total;
      - la fecha y el lugar;
      - qué incluye;
      - "El organizador cubre el hospedaje".
    - Queda registrado quién la mandó.

### R4: El cliente acepta la cotización y firma el contrato

*   **Antes:** la cotización versión 1 está mandada.
*   **Qué pasa:**
    1. El párroco toca "Acepto la cotización".
    2. Memo arma el contrato. El total sale de la cotización aceptada, y aparecen las cláusulas que aplican:
       - repertorio;
       - hospedaje del organizador;
       - plan de pagos 30/70;
       - cancelación.
    3. Memo lo manda.
    4. El párroco lo lee y escribe su nombre y "en nombre de Parroquia San José".
    5. Dibuja su firma con el dedo y toca "Acepto".
*   **Resultado:**
    - El contrato versión 1 queda firmado, con fecha, hora y huella.
    - El evento pasa a **confirmado**.
    - El párroco descarga su PDF.
    - Memo ve "Contrato firmado" y sigue con la comitiva y el link al grupo, como en la etapa 1.

### R5: Algo cambia después de firmar

*   **Antes:** el contrato versión 1 está firmado.
*   **Qué pasa:**
    - **Si el párroco pide mover la misa de las 6 a las 7 el mismo día:** el equipo la cambia en el evento. No pide firma nueva, y el párroco ve el cambio en su link.
    - **Si el párroco pide mover la fecha:** el equipo saca el contrato versión 2.
*   **Resultado:**
    - La versión 2 queda "por firmar" y la versión 1 sigue valiendo hasta que el párroco firme la nueva.
    - El cambio de fecha también pasa por la etapa 1: los músicos que habían dicho que sí quedan "por reconfirmar".

### R6: El cliente no quiere llenar nada

*   **Antes:** el cliente le dio todo a Memo por teléfono.
*   **Qué pasa:** Memo llena la solicitud él mismo y toca "Marcar como contestada".
*   **Resultado:** nace el evento tentativo con la marca "lo llenó el equipo". Lo demás sigue igual. *(Depende de P6.)*

### R7: Dos personas del equipo mandan a la vez

*   **Antes:** Memo y una coordinadora tienen abierta la misma cotización.
*   **Qué pasa:** los dos tocan "Mandar".
*   **Resultado:**
    - Sale la del primero.
    - El segundo ve "Alguien más mandó una cotización mientras la editabas", con el botón "Ver la que se mandó".
    - Nunca salen dos versiones con el mismo número. Es el mismo choque de la etapa 1.

### R8: Un evento que ya existía

*   **Antes:** Memo creó el evento en Riders hace un mes, confirmado, y ahora quiere hacerle contrato.
*   **Qué pasa:** desde el evento toca "Agregar contratación" y manda el link.
*   **Resultado:**
    - El evento **sigue confirmado**: la contratación nunca lo regresa a tentativo.
    - El cliente sigue los mismos pasos, y firmar no cambia el estado.

### R9: El ministerio cierra su cuenta

*   **Antes:** el ministerio tiene contratos firmados.
*   **Qué pasa:** el líder toca "Borrar ministerio".
*   **Resultado:**
    - Antes de borrar, la app ofrece **"Descargar todo"**: sus cotizaciones y contratos en PDF y sus datos.
    - Lo firmado no se borra en cascada sin ese paso.

## Plan técnico (arquitectura)

### Las piezas

Se usa lo mismo que en la etapa 1: Supabase (base de datos Postgres con reglas por fila, funciones SQL y funciones Edge), la app Management (React) y las pruebas en PGlite. **No hay servicios nuevos**: ni correo, ni cobro, ni almacenamiento de archivos.

```text
   Cliente (sin cuenta)                     Equipo (líder y coordinadores, con cuenta)
   ─────────────────────                    ──────────────────────────────────────────
   Management  #/c/<token>                  Management: Ajustes · Por contestar · Evento › Contratación
        │                                           │
        │ GET / POST                                │ funciones SQL (con sesión)
        ▼                                           ▼
   Función Edge `cliente`  ──(clave admin)──►  Postgres  ◄── reglas por fila: es_del_ministerio()
   revisa la llave del link                    │
                                               ├─ contratacion_ajustes   (uno por ministerio)
   Función Edge `link-lider`                   ├─ tarifas                (solo el equipo)
   (ya existe; se le agrega                    ├─ clausulas_contrato     (lista propia, no la de Riders)
    "dame el link del cliente")                ├─ contrataciones         ──► eventos (etapa 1, sin cambios)
                                               ├─ documentos             (versiones fijas: cotización y contrato)
                                               ├─ pagos                  (solo se agregan)
                                               └─ historial_contratacion (quién hizo qué)
```

### El modelo de datos (migración nueva `0006_contratacion.sql`; solo agrega)

*   **`contratacion_ajustes`**: una fila por ministerio. Es lo que el ministerio configura una vez.
    *   `encendida`: empieza en falso. Mientras esté apagada, la app no muestra nada de contratación.
    *   `moneda`: `MXN` por omisión (P3). `texto_iva`.
    *   `nombre_documento`: "Cotización" por omisión (P5).
    *   `plan_pagos`: lista de cuotas, cada una con su porcentaje y cuándo se paga. El "cuándo" puede ser al firmar, N días antes del evento, el día del evento o al terminar. Los porcentajes tienen que sumar 100.
    *   `parte_ministerio`: empieza en falso.
    *   `texto_repertorio`: el párrafo que el cliente lee debajo de las intenciones y que el contrato repite. Sale de una sola fuente.
    *   `version`.
    *   No va en `ministerios.datos`, porque Riders reescribe ese bloque completo cada vez que guarda.
*   **`tarifas`**: `id`, `ministerio_id`, `nombre`, `filas` (lista de "personas → precio por persona"), `orden`, `archivada` y `version`.
*   **`clausulas_contrato`**: `id`, `ministerio_id`, `titulo`, `texto`, `aplica` (lista de condiciones; vacía = se elige a mano), `orden` y `version`.
    *   Tiene la misma forma que la `Clausula` de Riders, pero es otra tabla.
    *   Los ejemplos no viven en la base: vienen en el código de la app, y "+ Usar este ejemplo" los copia a esta tabla.
*   **`contrataciones`**: una por cliente y evento.
    *   `id`, `ministerio_id`, `evento_id` (vacío hasta que el cliente contesta, o puesto desde el principio si el evento ya existía, como en R8).
    *   `cliente_nombre` y `cliente_contacto`.
    *   `link_generacion`: es propia, así que sacar un link nuevo del grupo no tumba el del cliente.
    *   `solicitud`: las respuestas del cliente, tal cual, sin las intenciones.
    *   `intenciones`: en su propia columna, para poder borrarlas sola si el cliente lo pide.
    *   `contestada_en` y `lleno_equipo` (R6).
    *   `borrador`: el trabajo interno. Guarda el modo (`precio` | `donativo`), la tarifa elegida, cuántos van, los viáticos con quién cubre cada uno, el total final (con donativo, el monto sugerido o nada) y el motivo. **La función del cliente nunca lo lee.**
    *   `cerrada_en`, `creada_por`, `creada_en` y `version`.
*   **`documentos`**: cada cotización y cada contrato que se manda. **Solo se agregan; lo enviado nunca se edita.**
    *   `id`, `contratacion_id`, `tipo` (`cotizacion` | `contrato`) y `numero` (1, 2, 3… por tipo).
    *   `contenido`: el documento ya armado, como datos con secciones, párrafos, total, quién cubre qué, cuotas y cláusulas con su razón. No se guarda como HTML, para que la página del cliente lo dibuje sin meter código ajeno.
    *   `huella`: SHA-256 del contenido, calculada en la base con la función `sha256` que trae Postgres (no hace falta pgcrypto).
    *   `enviado_por` y `enviado_en`.
    *   `aceptado_en` y `firma`. La firma solo existe en contratos y guarda el nombre, "en nombre de", el trazo del dedo como lista de puntos y la huella del id del navegador.
    *   `reemplazado_por`: se llena cuando sale una versión nueva.
    *   Un disparador impide cambiar `contenido`, `huella`, `firma` o `aceptado_en` una vez escritos. Solo se puede aceptar una vez.
*   **`pagos`**: `id`, `contratacion_id`, `cuota` (a cuál cuota corresponde), `monto`, `recibido_el`, `nota`, `anotado_por` y `anulado`. Un pago no se borra: se anula, y queda el registro.
*   **`historial_contratacion`**: qué pasó, quién (cliente, equipo o sistema) y cuándo. Igual que `historial_invitacion`.

**Lo firmado no se borra en cascada.** `documentos` y `pagos` apuntan a `contrataciones`, y `contrataciones` apunta a `ministerios` **sin cascada**. Por eso, borrar un ministerio con contrataciones no se puede hacer directo: pasa por una función que pide antes haber descargado todo (ver "Borrar").

### Quién puede ver y cambiar qué

*   **El equipo** (`es_del_ministerio`, el permiso de la etapa 1) lee y cambia todo lo de contratación de su ministerio. Los cambios van por funciones SQL que revisan el número de versión y responden `ok` o `choque`, igual que en la etapa 1. No hay permisos nuevos.
*   **Los músicos** no leen ninguna de estas tablas. Las tarifas, los montos y las intenciones nunca salen en el rider ni en el link del grupo.
*   **El cliente** no tiene cuenta. Solo entra por la función `cliente`, que revisa la llave de su link y le devuelve únicamente:
    *   el nombre y la marca del ministerio;
    *   su solicitud;
    *   el texto del repertorio;
    *   los documentos **ya enviados** y el paso en que va.

### El link del cliente

*   **La llave** es `cliente:<id de la contratación>:<generación>`, firmada con el mismo `LINK_SECRETO`. Es de otro tipo que las del grupo y las personales, así que una no sirve en lugar de otra. Se agrega `llaveCliente` en `llaves.ts`.
*   **El equipo pide el link** a la función `link-lider`, que ya existe, con una acción nueva: "link del cliente" o "link nuevo del cliente". La app no conoce el secreto, igual que en la etapa 1.
*   **Caducidad propia** (P4): el link sirve mientras la contratación no esté cerrada y hasta 90 días después del evento. Mientras no hay evento, no caduca.
*   **Ruta en Management:** `#/c/<token>`, sin cuenta, como la página del músico (`#/r/…`).

### Lo que hace el cliente (función `cliente`)

| Petición | Qué hace | Qué escribe |
| --- | --- | --- |
| `GET ?t=…` | Abre: datos públicos y el paso en que va. | Nada. |
| `POST guardar` | Guarda respuestas a medias, para seguir después. | `solicitud`, `intenciones`. |
| `POST enviar` | Termina las respuestas. Si no hay evento, crea el **evento tentativo**. | `contestada_en`, un evento nuevo, historial. |
| `POST aceptar_cotizacion { numero, huella }` | Acepta la última cotización. | `aceptado_en` de esa versión. |
| `POST firmar { numero, huella, nombre, en_nombre_de, trazo, dispositivo }` | Firma el último contrato y, si el evento sigue tentativo, lo **confirma**. Todo en una sola transacción. | `firma`, `aceptado_en`, `eventos.estado`, historial. |

*   **Si la huella no coincide,** o esa versión ya fue reemplazada, la función responde `cambio` y no escribe nada. El cliente ve "Esta propuesta cambió" y la versión nueva.
*   **Después de `enviar`, el cliente ya no cambia la solicitud.** Si quiere corregir algo, se lo dice al equipo.
*   **El evento nace con lo mínimo:**
    *   un nombre armado con el cliente y la fecha;
    *   la fecha;
    *   el lugar;
    *   el estado `tentativo`;
    *   un `ref_riders` nuevo.

    Como todavía no tiene comitiva, nadie pasa a "por reconfirmar".
*   **Confirmar** solo cambia `tentativo` a `confirmado`. Si el evento ya estaba confirmado (R8) o cancelado, no lo toca.
*   **Los límites de tamaño:**
    *   textos libres: hasta 2,000 caracteres;
    *   intenciones: hasta 2,000;
    *   trazo de la firma: hasta 20 KB.

    Si la petición trae algo de más, se rechaza.

### Lo que hace el equipo (funciones SQL, con sesión)

*   **Ajustes:**
    *   `guardar_ajustes_contratacion`.
    *   `guardar_tarifa` y `archivar_tarifa`.
    *   `guardar_clausula` y `borrar_clausula`.
*   **La contratación:**
    *   `crear_contratacion(ministerio, evento o nada, datos que ya sabe)`.
    *   `marcar_contestada` (R6): hace lo mismo que `enviar`, pero desde el equipo.
    *   `cerrar_contratacion`.
*   **Pasar al evento:** `pasar_al_evento(contratación, campos)` copia la fecha, el lugar o el nombre de la solicitud al evento. Usa la misma lógica de `guardar_evento`, así que si cambia la fecha de un evento con músicos confirmados, la etapa 1 los pasa a "por reconfirmar" como siempre (R5).
*   **Cotizar:** `guardar_borrador(contratación, versión, borrador)`.
*   **Mandar un documento:** `emitir_documento(contratación, tipo, número esperado, contenido)`. Calcula la huella, marca la versión anterior como reemplazada y deja la nueva "por aceptar".
    *   Si otra persona ya emitió ese número, responde `choque` (R7).
    *   Un contrato solo se puede emitir si hay una cotización aceptada.
*   **Pagos:** `anotar_pago` y `anular_pago`.
*   **Datos:** `borrar_datos_cliente(contratación)` y `borrar_ministerio(id, confirmo_descarga)`.

### Cómo se arma cada documento (en la app, código nuevo `app/src/contratacion.ts`)

*   **Precio sugerido:** `sugerir(tarifa, personas, parteMinisterio, viaticos)`.
    *   Busca la fila con ese número exacto de personas. Si no está, regresa "no hay precio para N" y no inventa nada.
    *   La cuenta es: `(personas + 1 si hay parte del ministerio) × precio por persona + viáticos que cubre el ministerio`.
*   **Cuotas:** `cuotas(total, plan)` reparte el total según los porcentajes. La última cuota absorbe el redondeo, así que siempre suman exacto.
*   **Donativo:** no usa tarifa ni porcentajes. La cotización y el contrato dicen "Donativo sugerido: X" (si el equipo puso monto) o "Donativo voluntario", y una sola entrega con su momento (el día del evento o al terminar). El precio sugerido no se calcula.
*   **Cláusulas que aplican:** `clausulasQueAplican(clausulas, hechos)`.
    *   Los **hechos** salen de la solicitud y del borrador: hay misa; hospedaje, vuelos, comidas o transporte del cliente; sonido del lugar o del ministerio; varios días; hay anticipo (alguna cuota es al firmar).
    *   Cada cláusula que aparece lleva su razón ("aparece porque el organizador cubre el hospedaje").
    *   Nunca se usa el tipo de evento (regla D-020 de Riders).
*   **Plantilla:** se copia la idea de las cláusulas de Riders: variables como `{cliente}`, `{fecha}` o `{total}`, y partes `{si:hecho}…{/si}`. Se escribe de nuevo en `contratacion.ts`, sin importar código de Riders: Supabase solo sube `supabase/functions/` y `calc.ts` depende del resto de Riders.
*   **Lo que ve el cliente en la cotización:** un solo total, la fecha, el lugar, qué incluye y qué le toca a él (sin montos). Nada de tarifas, personas, parte del ministerio ni viáticos.
*   **El contrato** junta:
    *   las partes;
    *   la fecha y el lugar;
    *   el alcance;
    *   la tabla de quién cubre qué;
    *   el total de la cotización aceptada;
    *   las cuotas;
    *   el texto del repertorio;
    *   las cláusulas que aplican;
    *   "un cambio en lo escrito pide firma nueva";
    *   el rider como anexo, con el número de la versión emitida si existe.
*   **La hoja formal** es un componente nuevo, `app/src/Documento.tsx`, que dibuja `contenido` con la marca del ministerio (logo y colores, igual que D-116 de Riders). Lo usan las dos vistas: la vista previa del equipo y el link del cliente.

### El PDF · D1 (Memo eligió armarlo en el navegador, 2026-11-28)

**La decisión:**
- **El PDF se arma en el teléfono o la compu de quien descarga,** con la librería `pdf-lib` (1.17.1).
- **Se arma desde el mismo `contenido` guardado** que dibuja `Documento.tsx`, nunca desde una foto de la pantalla. Así el texto del PDF es texto de verdad y se puede buscar y copiar.
- **Se carga solo al tocar "Descargar PDF".** Mientras nadie descarga, la app no pesa más.

**Qué lleva cada PDF:**
- la marca del ministerio (logo, nombre y color);
- las secciones del documento;
- si es un contrato firmado, la firma dibujada en líneas a partir del trazo guardado, junto con el nombre, "en nombre de", la fecha y la hora;
- al pie, el número de versión y la huella. Con eso cualquiera puede comprobar que el PDF corresponde a lo guardado.

**Las letras:** se usa Helvetica, que viene dentro de `pdf-lib` y cubre acentos, ñ, ¿ y ¡. No hay emojis.

**"Descargar todo"** baja dos archivos:
- un solo PDF con todas las cotizaciones y contratos del ministerio, cada uno en sus propias páginas;
- un `.json` con los datos del ministerio (ajustes, tarifas, cláusulas, contrataciones y pagos).

No hace falta ninguna otra librería.

**El riesgo:** el PDF y la pantalla se dibujan por separado. Para que no digan cosas distintas, los dos leen la misma lista de secciones que arma `contratacion.ts`, y una prueba compara que el texto del PDF y el de `contenido` sean el mismo.

**Rechazado por el autor:**
- **imprimir desde el navegador:** son muchos toques en el teléfono, y "Descargar todo" serían muchas hojas impresas una por una;
- **armarlo en el servidor:** es lo más pesado para quien despliega, y no se puede probar aquí porque en esta Mac no hay Deno.

### Pantallas nuevas en Management

*   **Ajustes › Contratación:**
    *   el interruptor para encenderla;
    *   la moneda, el IVA y el nombre del documento;
    *   el plan de pagos por omisión;
    *   la parte del ministerio, con su explicación;
    *   el texto del repertorio;
    *   las tarifas;
    *   las cláusulas, con los ejemplos apagados.
*   **Tablero:** el botón "Nueva contratación" y la lista **"Por contestar"**, con cada link enviado, cuándo se mandó y los botones "Copiar link" y "Mandar por WhatsApp".
*   **Evento › Contratación:**
    *   la solicitud, con las diferencias contra el evento y su botón "Pasar al evento";
    *   la cotización: tarifa, personas, viáticos, sugerido, total final, motivo, vista previa y "Mandar";
    *   el contrato: cuotas, cláusulas con su razón, vista previa y "Mandar";
    *   los pagos;
    *   el historial.
*   **Página del cliente `#/c/…`:** cuatro pasos.
    1. Preguntas.
    2. "Te mandaremos la cotización".
    3. La cotización, con su botón "Aceptar".
    4. El contrato, con la firma en un cuadro para el dedo.

    Al final: "Firmado" y "Descargar PDF". En todo momento el cliente ve en qué paso va y a quién le toca moverse.

### Modo demo

Igual que en la etapa 1: sin variables de Supabase, la app corre las mismas migraciones en PGlite dentro del navegador y llama al manejador de `cliente` directo, sin red. Así se puede probar todo el recorrido (R1 a R9) sin servidor.

### Borrar

*   **Cuando el cliente pide borrar sus datos:** `borrar_datos_cliente` vacía `solicitud`, `intenciones` y `cliente_contacto`. Los documentos enviados y firmados se conservan como prueba, con el nombre que aparece en ellos (pendiente de que lo revise un abogado, P1).
*   **Cuando se borra un ministerio con contrataciones:** la app primero ofrece "Descargar todo". `borrar_ministerio` solo borra si se le confirma que ya se descargó, y entonces borra en orden: pagos, documentos, contrataciones y ministerio.
*   **Un ministerio sin contrataciones** se sigue borrando como hoy.

### Lo que no cambia

*   **En la base de datos:**
    *   `eventos.estado` y su regla;
    *   `guardar_evento`;
    *   `ministerios.datos` y `evento_rider.datos`;
    *   `link_abrir`, `contestar_link` y `link_generacion`;
    *   las migraciones `0001` a `0005`.
*   **En Riders,** esta etapa no cambia nada. Agregar "quién cubre" a comidas y transporte terrestre, y avisar cuando el rider y el contrato no dicen lo mismo, queda para la siguiente etapa.
*   **En las pruebas,** las 39 de la base, las 8 de la app y las 118 de Riders siguen pasando sin tocarlas.

## Alternativas consideradas

Salen de la sección "Alternativas que se pesaron" del [brief](concepts_brief_contratacion.md) y de la decisión D1 de este borrador.

### A. Agregar estados de contratación al evento ("cotizado", "contrato enviado"…)

*   **A favor:** todo se ve en una sola columna del tablero.
*   **En contra:**
    *   Rompe la regla de la base de datos sobre `eventos.estado`.
    *   También rompe la página del músico y las etiquetas de la etapa 1.
    *   Riders crea eventos que ya están confirmados.
    *   El estado tendría dos dueños: el equipo y la contratación.
*   **Por qué se rechazó:** lo propuso la revisión Goldfish y el autor lo aprobó en el brief. El evento conserva sus tres estados, y la contratación va en su propia tabla.

### B. Que lo que contesta el cliente se escriba directo en el evento o en el rider

*   **A favor:** el equipo no tiene que pasar nada a mano.
*   **En contra:**
    *   Si el cliente cambia la fecha, los músicos que ya confirmaron pasan a "por reconfirmar" sin que nadie lo decida.
    *   El rider diría lo que pidió el cliente sin revisión.
    *   Choca con el guardado de Riders.
*   **Por qué se rechazó:** lo propuso la revisión. La solicitud se guarda aparte y el equipo la pasa al evento con un botón. La app sugiere y nunca cambia sola.

### C. Las cláusulas del contrato en la misma lista que las de Riders

*   **A favor:** una sola lista de cláusulas por ministerio.
*   **En contra:**
    *   Riders reescribe `ministerios.datos` completo al guardar, así que borraría las cláusulas del contrato.
    *   Además, esas cláusulas saldrían impresas en el rider que recibe el ingeniero de sonido.
*   **Por qué se rechazó:** se usa una tabla propia con la misma forma, y Riders no se toca.

### D. Compartir el código de cláusulas de Riders (`calc.ts`)

*   **A favor:** la plantilla `{si:…}` se escribiría una sola vez.
*   **En contra:**
    *   Supabase solo sube `supabase/functions/`.
    *   `calc.ts` depende de `catalog` y de `i18n` de Riders.
    *   Un cambio en Riders podría romper los contratos.
*   **Por qué se rechazó:** se reusa el patrón, no el código, y se escribe de nuevo en `contratacion.ts`.

### E. Guardar la IP como prueba de que el cliente aceptó

*   **A favor:** es una prueba técnica más.
*   **En contra:** contradice la regla de privacidad de la etapa 1, que prohíbe guardar la IP.
*   **Por qué se rechazó:** la prueba es la firma dibujada, el nombre, "en nombre de", la fecha y hora, la huella del id del navegador y la huella de la versión.

### F. Un link fijo y público para cualquier cliente

*   **A favor:** el ministerio lo pone en su Instagram y le llegan solicitudes solas.
*   **En contra:**
    *   Llegarían solicitudes de cualquiera.
    *   Un link compartido no puede llevar la cotización y el contrato de un cliente en particular.
*   **Por qué se rechazó:** el autor manda un link por contratación, después del primer contacto.

### G. Que el cliente vea un precio automático

*   **A favor:** el cliente sabe al instante cuánto cuesta.
*   **En contra:** el precio depende de condiciones que solo el equipo puede valorar.
*   **Por qué se rechazó:** el precio lo pone el equipo, y la sugerencia de la app solo existe por dentro.

### H. Una fórmula de precio (mínimo y máximo por persona, con una cuenta en medio)

*   **A favor:** se configura con tres números.
*   **En contra:** con los números reales de Kayros, la cuenta daba totales raros. Por ejemplo, cobrar más con 10 personas que con 13.
*   **Por qué se rechazó:** se usa una tabla que llena el ministerio. Si no hay fila para un número de personas, la app no inventa el precio.

### I. Que la app diga a cuántas personas se puede llevar según el precio

*   **A favor:** ayuda a ajustar la comitiva a un presupuesto.
*   **En contra:** le quita al equipo la decisión de quién va.
*   **Por qué se rechazó:** el equipo decide cuántos van, y la app sugiere cuánto cobrar.

### J. Desglosar el precio al cliente (personas, parte del ministerio, viáticos)

*   **A favor:** el cliente ve en qué se va su dinero.
*   **En contra:** el ministerio no explica cómo cobra.
*   **Por qué se rechazó:** el autor lo dijo así: "al cliente solo se le dice cuánto". La cotización muestra un solo total.

### K. Cotización y contrato en un solo documento, con una sola aceptación

*   **A favor:** el cliente da menos pasos y la etapa queda a la mitad.
*   **En contra:** el cliente tendría que leer todas las cláusulas antes de saber si el precio le sirve.
*   **Por qué se rechazó:** son dos documentos. Primero la cotización y, cuando el cliente la acepta, el contrato.

### L. Confirmar el evento cuando se anota el anticipo

*   **A favor:** la fecha solo se aparta cuando hay dinero de por medio.
*   **En contra:** el estado del evento dependería de que alguien anote el pago a tiempo.
*   **Por qué se rechazó:** el evento se confirma al firmar el contrato. Los anticipos los revisa el equipo por dentro.

### M. Dejar la calculadora de precio para la siguiente etapa (el equipo escribe el total a mano)

*   **A favor:** es lo más barato de construir. La revisión lo propuso porque un motor de precios para cualquier ministerio es caro y el cliente nunca ve su resultado.
*   **En contra:** el autor pidió que la app ayude a calcular.
*   **Por qué se rechazó:** entra la tabla de tarifas como borrador. Es más simple que un motor de reglas y sí ayuda.

### N. Crear el evento tentativo en cuanto se manda el link

*   **A favor:** la fecha se ve en el tablero desde el primer día.
*   **En contra:**
    *   Los links que nadie contesta llenan el tablero de eventos fantasma.
    *   Un músico podría apartar una fecha que nunca se contrata.
*   **Por qué se rechazó:** el evento nace cuando el cliente contesta todo. Antes, el link está en "Por contestar". Si el cliente no quiere llenar nada, el equipo puede llenar la solicitud él mismo (R6, P6).

### O. PDF imprimiendo desde el navegador (D1)

*   **A favor:** no suma ninguna librería, y el PDF es exactamente lo que se ve.
*   **En contra:**
    *   En el teléfono son varios toques, y algunos navegadores de Android imprimen mal.
    *   "Descargar todo" serían muchas hojas impresas una por una.
*   **Por qué se rechazó:** el autor eligió armar el PDF en el navegador con `pdf-lib`.

### P. PDF armado en el servidor (D1)

*   **A favor:** hay un solo archivo oficial, guardado junto a su huella.
*   **En contra:**
    *   Hace falta una librería de PDF para Deno dentro de las funciones.
    *   Es más pesado para quien despliega.
    *   No se puede probar en esta Mac porque no hay Deno.
*   **Por qué se rechazó:** el autor eligió armar el PDF en el navegador.

--------------------------------------------------------------------------------

## Plan de implementación detallado

Se construye por etapas, como la etapa 1. Cada etapa termina con sus pruebas pasando. Las rutas son relativas a `proyectos/app-ministerio/`.

**Lo que se toma por omisión mientras Memo no diga otra cosa.** Cada punto es una sola constante o un solo valor por omisión, así que cambiarlo después es barato:
*   P3: la moneda es MXN, con un texto de IVA libre.
*   P4: el link del cliente sirve hasta 90 días después del evento.
*   P5: el documento se llama "Cotización".
*   P6: el equipo puede marcar una solicitud como contestada.

### Etapa A — Base de datos

#### 1. `supabase/migrations/0006_contratacion.sql` (Crear)

*   **Qué:** las tablas de "El modelo de datos": `contratacion_ajustes`, `tarifas`, `clausulas_contrato`, `contrataciones`, `documentos`, `pagos` e `historial_contratacion`. También sus índices, sus reglas por fila y sus permisos.
*   **Reglas por fila y permisos:**
    *   El equipo (`es_del_ministerio`) solo puede **leer**. Todo lo que escribe pasa por funciones `security definer`.
    *   Ni `anon` ni `authenticated` reciben permisos directos de escritura.
*   **Llaves foráneas:**
    *   `contrataciones.ministerio_id` sin cascada.
    *   `documentos` y `pagos` apuntan a `contrataciones` sin cascada.
    *   `contrataciones.evento_id` acepta vacío y tampoco tiene cascada. Los eventos de la etapa 1 se borran de forma suave (`borrado_en`), así que esto no estorba.
*   **Disparador `documento_fijo`:** antes de actualizar un documento, rechaza cualquier cambio a `contenido`, `huella`, `numero` y `tipo`. También rechaza cambiar `firma` o `aceptado_en` cuando ya tienen valor. Solo deja llenar una vez `aceptado_en`, `firma` y `reemplazado_por`. Los borrados de documentos se rechazan, salvo los de `borrar_ministerio` (ver más abajo).
*   **Huella:** `encode(sha256(convert_to(contenido::text, 'UTF8')), 'hex')`. El texto de un `jsonb` sale siempre igual en Postgres, así que la huella no depende de quién la calcule.
*   **Funciones del equipo** (`security definer`; cada una revisa `es_del_ministerio` y responde `ok` o `choque` con su número de versión):
    *   **Ajustes:**
        *   `guardar_ajustes_contratacion(p_ministerio, p_version, p jsonb)` crea la fila si no existe. Valida que el plan de pagos sume 100.
        *   `guardar_tarifa(p_ministerio, p_id, p_version, p jsonb)` valida que haya personas > 0, precios ≥ 0 y personas sin repetir. `archivar_tarifa(p_id)`.
        *   `guardar_clausula(p_ministerio, p_id, p_version, p jsonb)` valida que las condiciones de `aplica` sean del vocabulario. `borrar_clausula(p_id)`: solo borra la plantilla; los documentos ya enviados guardan su propia copia.
    *   **La contratación:**
        *   `crear_contratacion(p_ministerio, p_evento uuid, p jsonb) → { ok, id }` revisa que la contratación esté encendida y que el evento, si viene, sea del mismo ministerio.
        *   `marcar_contestada(p_id)` hace lo mismo que `cliente_enviar` (ver abajo), con `lleno_equipo = true`.
        *   `cerrar_contratacion(p_id)`.
        *   `pasar_al_evento(p_id, p_campos text[])` copia `nombre`, `fecha`, `fecha_fin` y `lugar` de la solicitud al evento, llamando a `guardar_evento` con `p_rider = null`. Así la etapa 1 sigue decidiendo "por reconfirmar".
        *   `guardar_borrador(p_id, p_version, p jsonb)`.
    *   **Documentos:** `emitir_documento(p_id, p_tipo, p_numero, p_contenido jsonb) → { ok, numero, huella } | choque`.
        *   `p_numero` tiene que ser el último número de ese tipo más 1.
        *   Un contrato solo se emite si hay una cotización aceptada y vigente.
        *   Marca la versión anterior (`reemplazado_por`) y escribe el historial.
    *   **Pagos:** `anotar_pago(p_id, p jsonb)` y `anular_pago(p_pago)`.
    *   **Borrar:**
        *   `borrar_datos_cliente(p_id)` vacía `solicitud`, `intenciones` y `cliente_contacto`, y escribe el historial.
        *   `borrar_ministerio(p_id, p_confirmo_descarga boolean)`: solo el líder, y solo si `p_confirmo_descarga` es verdadero. Borra en orden: pagos, documentos (el disparador lo permite dentro de esta función), historial, contrataciones, el resto de lo de contratación y el ministerio.
*   **Funciones del cliente** (`security definer`, sin permiso para `anon` ni `authenticated`; solo las llama la función Edge `cliente`, que entra como dueño):
    *   `cliente_abrir(p_id) → jsonb` devuelve:
        *   el nombre y la marca del ministerio;
        *   el texto del repertorio;
        *   la solicitud, las intenciones y si ya se envió;
        *   los documentos enviados (contenido, número, huella, si fueron aceptados o reemplazados);
        *   el paso en que va.

        **Nunca** devuelve `borrador`, tarifas, pagos ni nada de la comitiva.
    *   `cliente_guardar(p_id, p_solicitud jsonb, p_intenciones text)` solo funciona si la solicitud no se ha enviado.
    *   `cliente_enviar(p_id)`:
        1. Marca `contestada_en`.
        2. Si no hay evento, crea uno con `estado = 'tentativo'`, `ref_riders = gen_random_uuid()::text`, el nombre `"<cliente> · <fecha>"`, y la fecha y el lugar de la solicitud (si la fecha no es válida, la deja vacía con `fecha_por_revisar`).
        3. Escribe el historial.
    *   `cliente_aceptar_cotizacion(p_id, p_numero, p_huella) → ok | cambio` revisa que sea la última cotización, que no esté reemplazada y que la huella coincida.
    *   `cliente_firmar(p_id, p_numero, p_huella, p_firma jsonb) → ok | cambio`. Hace lo mismo que la anterior, pero con el último contrato. En la misma transacción:
        1. guarda la firma y `aceptado_en`;
        2. si el evento está `tentativo`, lo pasa a `confirmado` (nunca toca `confirmado` ni `cancelado`);
        3. escribe el historial.
*   **`paso_contratacion(c contrataciones) → text`:** el paso se calcula, no se guarda. Valores:
    *   `por_contestar`;
    *   `por_cotizar`;
    *   `cotizacion_enviada`;
    *   `cotizacion_aceptada`;
    *   `contrato_enviado`;
    *   `firmado`;
    *   `cerrada`.
*   **Por qué:** es todo el servidor de la etapa, y solo agrega. Las migraciones `0001` a `0005` no cambian.

#### 2. `supabase/seed-contratacion.sql` (Crear)

*   **Qué:** datos de prueba para el Ministerio A del `seed.sql`:
    *   la contratación encendida;
    *   una tarifa ("Concierto de un día": 8 → 8,000; 10 → 6,800; 13 → 5,000);
    *   dos cláusulas (hospedaje del organizador y repertorio);
    *   una contratación "por contestar";
    *   una contestada con su evento tentativo.
*   **Por qué:** el modo demo y las pruebas nuevas lo necesitan. Va en un archivo aparte para no cambiar `seed.sql`, porque las pruebas de la etapa 1 cuentan sus filas.

#### 3. `supabase/pruebas/contratacion.test.ts` (Crear)

*   **Qué:** pruebas en PGlite de las funciones SQL, con `como()` para entrar como cada usuario del `seed`. Revisan que:
    *   un ministerio sin contratación encendida no pueda crear contrataciones;
    *   el Líder B no vea ni toque nada de las contrataciones del Ministerio A, y `anon` no lea ninguna tabla nueva;
    *   `cliente_abrir` nunca devuelva `borrador`, tarifas ni pagos;
    *   `cliente_enviar` cree un evento tentativo una sola vez, y que con un evento ya existente (R8) no cree otro;
    *   `cliente_guardar` falle después de enviar;
    *   emitir dos veces el mismo número dé `choque` (R7), y que un contrato sin cotización aceptada se rechace;
    *   aceptar o firmar con una huella vieja o una versión reemplazada responda `cambio` y no escriba nada;
    *   firmar confirme el evento tentativo, deje igual uno confirmado (R8) y no toque uno cancelado; y que el historial quede en la misma transacción;
    *   un documento enviado no se pueda editar ni borrar, y una firma no se pueda reemplazar;
    *   borrar el ministerio directo (como hace Riders) falle si tiene contrataciones, y `borrar_ministerio` sin confirmar la descarga también falle;
    *   `borrar_datos_cliente` vacíe los datos del cliente y conserve los documentos;
    *   `pasar_al_evento` con una fecha nueva pase a "por reconfirmar" a los músicos que ya confirmaron (R5);
    *   el plan de pagos que no suma 100 y las tarifas con personas repetidas se rechacen.
*   **Por qué:** los criterios de esta etapa en forma de prueba. Las pruebas actuales (`acceso`, `funciones`, `riders-ida-y-vuelta`) no se tocan.

### Etapa B — Funciones del servidor

#### 4. `supabase/functions/_shared/llaves.ts` (Modificar)

*   **Qué:**
    *   `llaveCliente(secreto, contratacionId, generacion)` firma `cliente:<id>:<generación>`.
    *   `vigenteCliente(fecha, fechaFin, cerrada, hoy)`: sirve si la contratación no está cerrada y no han pasado más de 90 días del último día del evento. Sin fecha, siempre sirve.
*   **Por qué:** una llave de otro tipo no sirve en lugar de las del grupo o personales. La caducidad propia permite ver el contrato después del evento.

#### 5. `supabase/functions/_shared/cliente.ts` (Crear)

*   **Qué:** `manejarCliente(req, env)`, con la misma forma que `link.ts` (CORS, `link_no_sirve`, `peticion_no_valida`):
    *   **`GET ?t=`** → `cliente_abrir`.
    *   **`POST { t, accion, … }`** con las acciones:
        *   `guardar`: solicitud de hasta 20 campos, cada texto de hasta 2,000 caracteres; intenciones de hasta 2,000.
        *   `enviar`.
        *   `aceptar_cotizacion { numero, huella }`.
        *   `firmar { numero, huella, nombre (1–120), en_nombre_de (1–200), trazo, dispositivo }`.
    *   **El `trazo`** es una lista de líneas, cada una con puntos `[x, y]` entre 0 y 1. Lleva al menos 2 puntos y a lo más 3,000 en total, y mide 20 KB o menos. Si no cumple, la respuesta es `peticion_no_valida`. El `dispositivo` se guarda solo como huella.
*   **Por qué:** es la única puerta del cliente. Valida todo lo que llega antes de tocar la base.

#### 6. `supabase/functions/cliente/index.ts` (Crear)

*   **Qué:** una línea, igual que `link/index.ts`: `Deno.serve((req) => manejarCliente(req, entorno))`.
*   **Por qué:** es lo que Supabase despliega. La lógica vive en `_shared` y tiene pruebas.

#### 7. `supabase/functions/_shared/lider.ts` (Modificar)

*   **Qué:** dos acciones nuevas en `manejarLinkLider`:
    *   `cliente { contratacionId }` devuelve `{ url }`.
    *   `cliente-nuevo { contratacionId }` sube `link_generacion` y devuelve la URL nueva.

    Las dos revisan que el usuario sea del ministerio de esa contratación. La URL es `${urlManagement}/#/c/<id>.<llave>`.
*   **Por qué:** la app no conoce el secreto, igual que con el link del grupo.

#### 8. `supabase/pruebas/cliente-funcion.test.ts` (Crear)

*   **Qué:** pruebas de `manejarCliente` y de las acciones nuevas de `link-lider`, con `dbPglite` y un `hoy` fijo. Revisan que:
    *   una llave de grupo no abra un link de cliente, ni al revés;
    *   el link viejo deje de servir después de `cliente-nuevo`;
    *   el link caduque a los 91 días y siga sirviendo a los 90;
    *   los trazos inválidos, los textos demasiado largos y los cuerpos que no son JSON se rechacen;
    *   el recorrido completo funcione: guardar → enviar → emitir cotización (como el equipo) → aceptar → emitir contrato → firmar → evento confirmado.
*   **Por qué:** cubre la puerta pública sin necesidad de Deno.

### Etapa C — La app Management

#### 9. `app/package.json` (Modificar)

*   **Qué:** agrega `pdf-lib` 1.17.1 a `dependencies`.
*   **Por qué:** es la decisión D1. Se carga con `import()` solo al descargar.

#### 10. `app/src/contratacion.ts` (Crear)

*   **Qué:** la lógica pura de la etapa, sin React y sin red:
    *   **Tipos:** `Ajustes`, `Cuota`, `Tarifa`, `ClausulaContrato`, `Hecho`, `Solicitud`, `Borrador` (con sus viáticos) y `Contenido` (secciones → párrafos, total, moneda, cuotas, quién cubre, cláusulas con su razón).
    *   **`PREGUNTAS`:** las preguntas del link, en orden, cada una con su texto, su tipo y sus opciones:
        *   quién contacta (nombre, cargo, teléfono);
        *   en nombre de quién (parroquia, movimiento…);
        *   tipo de evento (solo etiqueta);
        *   fecha y, si son varios días, fecha final;
        *   lugar y ciudad;
        *   ¿hay misa? (sí / no / no sé) y quién preside;
        *   tiempo total del ministerio en el lugar;
        *   ¿el lugar tiene sonido para un grupo con instrumentos? (sí / no / no sé);
        *   quién cubre las comidas, el hospedaje y el transporte (el organizador / el ministerio / no sé);
        *   cuántas personas asistirán, más o menos;
        *   intenciones y peticiones;
        *   algo más que debamos saber.
    *   **`HECHOS`:** el vocabulario de condiciones:
        *   `siempre`;
        *   `misa`;
        *   `hospedaje_organizador`, `vuelos_organizador`, `comidas_organizador`, `transporte_organizador`;
        *   `sonido_lugar`, `sonido_ministerio`;
        *   `varios_dias`;
        *   `anticipo`;
        *   `donativo`.

        Se calculan con `hechosDe(solicitud, borrador, ajustes)`. Nunca a partir del tipo de evento (D-020 de Riders).
    *   **`sugerir(tarifa, personas, parteMinisterio, viaticos)`:** devuelve `{ total }` o `{ falta: personas }` cuando no hay fila para ese número.
    *   **`cuotas(total, plan)`:** reparte en centavos, y la última cuota absorbe el redondeo.
    *   **`entregaDonativo(borrador)`:** con modo `donativo`, una sola entrega con monto sugerido o sin monto, y su momento. `sugerir` no se llama.
    *   **`clausulasQueAplican(clausulas, hechos, elegidasAMano)`:** devuelve cada cláusula con su razón.
    *   **`llenar(plantilla, valores, hechos)`:** sustituye `{cliente}`, `{fecha}`, `{lugar}`, `{total}` y `{organizador}`, y resuelve `{si:hecho}…{/si}`. Es el mismo patrón de Riders (D-105), escrito de nuevo aquí.
    *   **`armarCotizacion(…)` y `armarContrato(…) → Contenido`:** arman cada documento en el orden de "Cómo se arma cada documento". La cotización nunca lleva tarifa, personas, parte del ministerio ni viáticos.
    *   **`lineasDe(contenido)`:** la lista única de líneas que dibujan `Documento.tsx` y `pdf.ts`.
    *   **`EJEMPLOS`:** las cláusulas de ejemplo, todas apagadas:
        *   repertorio;
        *   hospedaje del organizador;
        *   comidas;
        *   sonido del lugar;
        *   anticipo;
        *   cancelación del cliente;
        *   cancelación del ministerio;
        *   fuerza mayor;
        *   donativo (con palabras de ministerio, no de negocio);
        *   cambios.

        Cada una dice "Revísalo con tu ministerio" y ninguna usa las frases que TdD evita.
*   **Por qué:** "una regla, un lugar". Las pantallas y el PDF leen de aquí.

#### 11. `app/src/contratacion.test.ts` (Crear)

*   **Qué:** revisa que:
    *   `sugerir` dé 74,800 con 10 personas a 6,800 y la parte del ministerio, y `{ falta: 11 }` cuando no hay fila para 11;
    *   con donativo, la cotización diga "Donativo voluntario" sin monto (o "Donativo sugerido" con monto), sin cuotas en porcentaje ni anticipo, y que el hecho `anticipo` no se encienda;
    *   los viáticos que cubre el organizador no sumen;
    *   `cuotas` sumen exacto con totales que no se dividen parejo (100,001 en 30/70);
    *   una boda sin misa no saque la cláusula litúrgica, aunque el tipo diga "boda";
    *   la cotización no contenga el precio por persona ni la palabra de la tarifa;
    *   `llenar` resuelva los `{si:}` anidados y deje intactas las variables que no conoce.
*   **Por qué:** es la lógica nueva que no es trivial.

#### 12. `app/src/pdf.ts` (Crear)

*   **Qué:**
    *   `pdfDeDocumento(contenido, marca, firma?) → Blob` y `pdfDeTodo(ministerio, documentos) → Blob`. Cargan `pdf-lib` con `import()` y dibujan exactamente `lineasDe(contenido)`, con Helvetica, el logo si existe y la firma como líneas a partir del trazo.
    *   Al pie de cada página: el número de versión y la huella.
    *   `datosDeTodo(…) → Blob` arma el `.json` de "Descargar todo".
*   **Por qué:** D1.

#### 13. `app/src/pdf.test.ts` (Crear)

*   **Qué:** genera un PDF de un contrato firmado y revisa:
    *   que el texto que se mandó a dibujar sea igual a `lineasDe(contenido)`;
    *   que la huella esté al pie;
    *   que el PDF tenga páginas;
    *   que los acentos y la ñ no rompan la generación.
*   **Por qué:** es el riesgo de D1, que la pantalla y el PDF digan cosas distintas.

#### 14. `app/src/Documento.tsx` (Crear)

*   **Qué:** la hoja formal. Dibuja `lineasDe(contenido)` con la marca del ministerio, en el estilo de las hojas de Riders. Si el contrato ya está firmado, muestra la firma (SVG del trazo), el nombre, "en nombre de" y la fecha. No usa `dangerouslySetInnerHTML`.
*   **Por qué:** la usan la vista previa del equipo y el link del cliente.

#### 15. `app/src/Firma.tsx` (Crear)

*   **Qué:** un cuadro para firmar con el dedo o el mouse.
    *   Usa eventos de puntero sobre un `<canvas>`, con `touch-action: none` para que la página no se mueva mientras se firma.
    *   Normaliza los puntos de 0 a 1.
    *   Tiene "Borrar y volver a firmar".
    *   Muestra la indicación "Firma dentro del cuadro" y deshabilita "Acepto" mientras no haya firma.
*   **Por qué:** es la decisión de Memo sobre la firma. Él pidió que esta pantalla esté bien diseñada.

#### 16. `app/src/Cliente.tsx` (Crear)

*   **Qué:** la página `#/c/<token>`, sin cuenta, con cuatro pasos y un indicador de en qué paso va y a quién le toca moverse:
    1. **Preguntas.** Se guardan solas al salir de cada campo y llevan "Enviar" al final. El texto del repertorio va justo debajo de las intenciones.
    2. **Espera:** "Recibimos tus respuestas…".
    3. **Cotización:** `Documento` y "Acepto la cotización".
    4. **Contrato:** `Documento`, nombre, "en nombre de", `Firma` y "Acepto".

    Al final: "Firmado" y "Descargar PDF".
*   **Respuestas del servidor:**
    *   Con `cambio`: "Esta propuesta cambió", y vuelve a cargar.
    *   Con `link_no_sirve`: "Este link ya no sirve. Pídele uno nuevo al ministerio".
*   **Id del navegador:** el mismo de la etapa 1 (`localStorage`).
*   **Por qué:** es todo lo que ve el cliente.

#### 17. `app/src/Contratacion.tsx` (Crear)

*   **Qué:** la sección "Contratación" dentro del evento. Tiene:
    *   **Solicitud:** las respuestas, las diferencias contra el evento con su "Pasar al evento", y las intenciones con la marca "privado".
    *   **Cotización:** "Precio" o "Donativo"; con precio: tarifa, personas, sugerido (o "no hay precio para N") y total final; con donativo: monto sugerido opcional y cuándo se entrega. En los dos: viáticos con quién cubre, motivo, vista previa y "Mandar". Después de mandar: "Copiar link" y "Mandar por WhatsApp".
    *   **Contrato:** solo aparece con una cotización aceptada. Muestra las cuotas (editables, con el plan del ministerio por omisión), las cláusulas con su razón y apagables, la vista previa y "Mandar".
    *   **Pagos:** cuota, monto, fecha, nota, "Anular".
    *   **Historial.**

    Con `choque`, muestra "Alguien más mandó una cotización…" (R7).
*   **Por qué:** es el trabajo del equipo (R3, R4 y R5).

#### 18. `app/src/AjustesContratacion.tsx` (Crear)

*   **Qué:**
    *   el interruptor "Contratación";
    *   la moneda, el IVA y el nombre del documento;
    *   el plan de pagos por omisión, con su suma visible;
    *   "Cobrar una parte para el ministerio", con su explicación;
    *   el texto del repertorio;
    *   las tarifas, en una tabla editable;
    *   las cláusulas, con "+ Usar este ejemplo" y su "cuándo aplica";
    *   "Descargar todo" y "Borrar ministerio" (solo el líder; R9).
*   **Por qué:** es lo que cada ministerio configura una vez.

#### 19. `app/src/Tablero.tsx` (Modificar)

*   **Qué:** si la contratación está encendida, agrega:
    *   el botón "Nueva contratación";
    *   la lista "Por contestar", con el cliente, cuándo se mandó, "Copiar link", "Mandar por WhatsApp" y "Marcar como contestada" (R6).
*   **Por qué:** R1. Los eventos tentativos que nacen de una contratación se ven en el tablero como cualquier tentativo.

#### 20. `app/src/Evento.tsx` (Modificar)

*   **Qué:**
    *   La entrada a `Contratacion.tsx`.
    *   El botón "Agregar contratación" cuando el evento no tiene una (R8).
    *   Una etiqueta del paso junto al estado ("Cotización enviada", "Firmado"…).
*   **Por qué:** la contratación vive colgada del evento.

#### 21. `app/src/App.tsx` (Modificar)

*   **Qué:**
    *   La ruta `#/c/…`, que lleva a `Cliente`, sin cuenta, igual que `#/r/…`.
    *   La sección "Ajustes", que lleva a `AjustesContratacion`.
*   **Por qué:** para entrar a las pantallas nuevas.

#### 22. `app/src/api.ts` (Modificar)

*   **Qué:** los tipos de las filas nuevas y los métodos de la interfaz `Api`:
    *   ajustes, tarifas y cláusulas: leer y guardar;
    *   contrataciones: crear, listar, abrir, `pasarAlEvento`, `guardarBorrador`, `emitirDocumento`, pagos, `cerrar`, `marcarContestada`;
    *   links: `linkCliente(id, nuevo)`;
    *   datos: `borrarDatosCliente` y `borrarMinisterio`;
    *   cliente: `clienteAbrir`, `clienteGuardar`, `clienteEnviar`, `clienteAceptar`, `clienteFirmar`.
*   **Por qué:** las pantallas solo conocen esta interfaz, como en la etapa 1.

#### 23. `app/src/api-supabase.ts` y `app/src/api-demo.ts` (Modificar)

*   **Qué:**
    *   **Supabase:** los métodos nuevos llaman `rpc(...)` para las funciones SQL y `functions.invoke('cliente' | 'link-lider')`.
    *   **Demo:** corre la migración `0006` (ya entra por el `glob` de migraciones) y carga `seed-contratacion.sql`. Llama a `manejarCliente` directo, con el mismo `entorno()` del demo.
*   **Por qué:** el modo demo permite probar R1–R9 sin servidor.

#### 24. `app/src/consultas.ts` (Modificar)

*   **Qué:** las consultas de lectura de las tablas nuevas, con `paso_contratacion` para el tablero.
*   **Por qué:** las dos API comparten las consultas.

#### 25. `app/src/i18n.ts` y `app/src/mg.css` (Modificar)

*   **Qué:**
    *   todos los textos nuevos, en español;
    *   estilos para los pasos del cliente, el cuadro de firma, la hoja formal y la tabla de tarifas.

    Respeta el tamaño mínimo de toque y se ve bien en un teléfono de 375 px de ancho.
*   **Por qué:** pantallas nuevas.

### Etapa D — Entrega y documentos

#### 26. `DESPLIEGUE.md` (Crear, junto con la etapa 5 de la organización)

*   **Qué:** agrega la migración `0006` y la función `cliente` a los pasos de despliegue. No hay variables nuevas: reusa `LINK_SECRETO` y `URL_MANAGEMENT`.
*   **Por qué:** quien despliega necesita saberlo. El archivo todavía no existe; se escribe en la etapa 5 de la organización, ya con esto incluido.

#### 27. `PLAN.md` (Modificar)

*   **Qué:** el estado de la etapa 2 y el orden de sus etapas A–D.
*   **Por qué:** `PLAN.md` dice qué sigue.

#### 28. `docs/designs/contratacion.md` (Crear al cerrar este borrador) y `notas_contratacion.md` (Borrar)

*   **Qué:** el diseño final. Las notas de trabajo se borran una vez que todo quede en el diseño y en el brief.
*   **Por qué:** es el paso final de EGM.

#### Riders (`app-riders/`): sin cambios

*   **Qué:** no se toca ningún archivo de Riders.
*   **Comportamiento conocido:** si alguien borra desde Riders un ministerio que tiene contrataciones, la base lo rechaza y Riders muestra su aviso de siempre: "no se pudo guardar" (D-119). El ministerio se borra desde Management, con "Descargar todo".
*   **Por qué:** es la regla de Memo de no romper nada de Riders. Lo opcional (quién cubre comidas y transporte, y el aviso cuando el rider no coincide con el contrato) va en la siguiente etapa.

### Plan de verificación

*   **Pruebas de la base y las funciones:** en `supabase/`, `npm test`. Pasan las 39 de antes y las nuevas.
*   **Pruebas de la app:** en `app/`, `npx tsc --noEmit` y `npm test`. Pasan las 8 de antes y las nuevas.
*   **Riders sin tocar:** en `app-riders/app/`, `npx tsc --noEmit -p .` y `npx vitest run`. Siguen pasando las 118.
*   **En el navegador:** modo demo, con `preview_start` llamado `management` y puerto 5179. Se recorren R1 a R9 como Líder A y Coordinadora A, más el link del cliente en otra pestaña. Además:
    *   a 375 px de ancho: firmar con el puntero, descargar el PDF y abrirlo;
    *   revisar que la cotización del cliente no muestre ni la tarifa ni el desglose;
    *   revisar que el Líder B no vea nada.
*   **Lo que no se puede verificar aquí:**
    *   Supabase real y las funciones en Deno, porque esta Mac no tiene Deno; se revisa al desplegar, con `DESPLIEGUE.md`;
    *   el valor legal de la firma (P1).

--------------------------------------------------------------------------------

*Borrador hecho con EGM*
