# Management, etapa 2: contratación (link del cliente, cotización y contrato)

*   **Autor:** Memo Vargas
*   **Estado:** Revisado. Los pasos 5 a 9 de la revisión Goldfish se aplicaron con la aprobación de Memo (2026-11-28 a 2026-12-02); ver [revision/contratacion/](../../revision/contratacion/). **Bloques 1 y 2 construidos el 2026-12-02** (pruebas pasando y recorrido completo probado en el modo demo). **Cláusulas por tema** (migración 0008) construidas el mismo día; luego **¿Quién pone qué?** (migración 0009).
*   **Fecha:** 2026-11-28
*   **De dónde salen las decisiones:** del [brief de la contratación](../../concepts_brief_contratacion.md), sección "Decisiones de Memo", y de lo que Memo aprobó en la revisión. Lo que diga "propuesta de Claudio" todavía no lo aprueba Memo.
*   **Se apoya en:** el diseño de la etapa 1, [organizacion-ministerio.md](organizacion-ministerio.md), que ya está construido.

--------------------------------------------------------------------------------

## Resumen

La etapa 2 agrega a Management la **contratación**: todo lo que pasa entre que alguien quiere contratar al ministerio y el evento queda confirmado.

1. El equipo del ministerio le manda al cliente **un link propio para esa contratación**.
2. El cliente contesta las preguntas sobre su evento.
3. El equipo arma la **cotización** con ayuda de sus tarifas, que solo ve el equipo. En el mismo momento deja listo el contrato.
4. El cliente acepta la cotización en su link.
5. El equipo manda el **contrato** con un toque.
6. El cliente lo firma en el mismo link: escribe su nombre, pone en nombre de quién firma, dibuja su firma con el dedo y toca "Acepto".
7. Al firmar, el evento pasa de tentativo a confirmado, y sigue lo de la etapa 1: comitiva, link al grupo y rider.

Desde ese momento, el link del cliente muestra dos cosas: **lo firmado**, que no cambia, y **los datos de hoy** del evento, que sí pueden cambiar.

Es para **cualquier ministerio de música católica**. Cada ministerio pone sus tarifas, su plan de pagos y sus cláusulas. La app trae ejemplos, pero todos empiezan apagados.

## Palabras que usa este documento

*   **Management:** la app web de administración del ministerio. Esta etapa le agrega la contratación.
*   **Riders:** la otra app, que ya existe, para armar riders y stage plots. Comparte la base de datos con Management.
*   **Rider:** el documento técnico y de logística de un evento (con sus horarios). Se arma en Riders.
*   **Etapa:** en este documento, una parte del proyecto Management. La etapa 1 es la organización del ministerio, ya construida; la etapa 2 es esta. Los pasos de la revisión Goldfish se llaman "pasos".
*   **Paso de la contratación:** en qué va una contratación (por contestar, por cotizar, cotización enviada…). Lo calcula `paso_contratacion`.
*   **Revisión Goldfish:** la revisión del diseño por lectores que no vieron la conversación (método Elephant Goldfish).
*   **Claudio:** el asistente de código (Claude) que redactó el diseño. "Propuesta de Claudio" quiere decir que Memo todavía no la aprueba.
*   **Equipo:** el líder y los coordinadores de un ministerio. En la contratación pueden hacer exactamente lo mismo.
*   **Cliente:** quien contrata al ministerio: una parroquia, una pareja que se casa, un movimiento, un colegio… No tiene cuenta en la app.
*   **Contratación:** todo el camino de un cliente para un evento, desde el link hasta el contrato firmado. Un evento tiene a lo más una contratación **abierta** (las cerradas no cuentan), y la base lo asegura.
*   **Link del cliente:** el link que el equipo le manda al cliente. Es de esa contratación, no del cliente: si la misma parroquia contrata dos veces, recibe dos links.
*   **Solicitud:** lo que contestó el cliente en su link. Se guarda tal cual. Cuando el cliente la envía y no hay evento, el evento tentativo nace con la fecha y el lugar de la solicitud, copiados **una sola vez**. Después de eso, la solicitud no cambia el evento: si la fecha o el lugar de la solicitud no coinciden con los del evento (por ejemplo, en un evento que ya existía, R8), el equipo pasa cada diferencia con el botón "Pasar al evento".
*   **"Por contestar":** la lista de contrataciones con link creado cuyo cliente todavía no envía sus respuestas. Todavía no son eventos.
*   **Tarifa:** una tabla que llena el ministerio y que solo ve el equipo. Por ejemplo, "Concierto de un día": si van 8, tanto por persona; si van 13, tanto.
*   **Parte del ministerio:** una persona extra que se cobra para los ahorros del ministerio y para reparar instrumentos y aparatos de sonido. Es opcional.
*   **Viáticos:** gastos del viaje, agrupados en los mismos cuatro rubros de "quién cubre": vuelos, hospedaje (hotel), transporte (gasolina, casetas y transporte local) y comidas. En cada evento, cada rubro se marca como "lo cubre el organizador" o "lo cubre el ministerio", y solo los del ministerio llevan monto.
*   **Precio sugerido:** la cuenta que hace la app con la tarifa, cuántos van y los viáticos. Solo lo ve el equipo.
*   **Precio o donativo:** en cada evento el equipo elige cómo se cobra.
    *   Con **precio** hay tarifa, total y plan de pagos.
    *   Con **donativo**, la cotización dice "Donativo sugerido: X" o solo "Donativo voluntario". No hay anticipo ni porcentajes, y se entrega una sola vez, el día del evento o al terminar.
*   **Cotización:** el documento con el precio que recibe el cliente. Muestra un solo total, sin explicar cómo se calculó.
*   **Contrato:** el documento con todas las condiciones. El equipo lo deja listo junto con la cotización y lo manda después de que el cliente la acepta.
*   **Versión:** cada cotización o contrato que se manda se guarda completo y ya no cambia. Si algo cambia, sale una versión nueva.
*   **Firma:** lo que el cliente hace para aceptar el contrato: su nombre, "en nombre de", su firma dibujada con el dedo y el botón "Acepto". La app guarda además la fecha, la hora y la huella del id del navegador (nunca el id tal cual). No es firma electrónica avanzada.
*   **Plan de pagos:** en cuántas partes se paga y cuándo. Por ejemplo, 30 % al firmar y 70 % al terminar. Cada ministerio tiene uno por omisión, que se cambia por evento.
*   **Anticipo:** una cuota del plan de pagos que se paga **al firmar**. Las cuotas "N días antes" no cuentan como anticipo.
*   **"Anticipo sin anotar":** una marca que ve el equipo junto al evento cuando el contrato está firmado, el plan tiene anticipo y todavía no se ha anotado ningún pago. No cambia el estado del evento.
*   **Lo firmado y los datos de hoy:** las dos partes del link del cliente después de firmar.
    *   **Lo firmado:** la cotización y el contrato, que no cambian.
    *   **Los datos de hoy:** fecha, lugar, la hora de llegada del evento, y los horarios, el número y la fecha de la **última versión emitida** del rider (nunca la copia de trabajo, que puede estar a medias). Un cambio de hora le llega al cliente cuando el equipo emite una versión nueva en Riders. No incluye teléfonos del ministerio ni cuántos músicos van: el cliente contrata el servicio del ministerio, no a músicos en específico (Memo, 2026-11-28). Se leen cada vez que se abre el link, y el cliente los ve **solo cuando hay un contrato firmado**. El rider en sí lo sigue compartiendo el ministerio por separado, como hoy.
*   **Cláusula:** un párrafo del contrato. Puede aparecer sola cuando se cumple una condición ("aparece porque hay hospedaje"; la condición `siempre` la pone en todos los contratos) o, si no tiene condiciones, elegirse a mano en cada contrato. Puede llevar variables simples: `{cliente}`, `{fecha}`, `{lugar}`, `{total}`. Tiene la misma forma que las cláusulas de Riders, pero vive en otra lista.
*   **Huella de la versión:** un resumen (SHA-256) del contenido de una cotización o un contrato. Al aceptar o firmar, el servidor revisa que la huella sea la de la versión vigente, así que el cliente acepta exactamente lo que está guardado. La huella impresa al pie del PDF dice a qué versión corresponde; para revisar un PDF que alguien presenta, se compara su texto con la versión guardada en la app. La firma no entra en la huella, pero la base impide cambiarla.
*   **Huella del navegador:** el resumen del id del navegador desde donde se firmó. Se guarda en lugar del id.
*   **"Apagado"** se usa en tres sentidos: una **contratación apagada** en un ministerio (no se muestra nada de contratación); un **ejemplo apagado** (una cláusula de ejemplo que el ministerio todavía no copia a su lista); y una **cláusula apagada en un contrato** (aplicaría por sus condiciones, pero el equipo la quitó de ese contrato).
*   **`fecha_por_revisar`:** una marca que ya existe en los eventos desde la etapa 1: la fecha no se pudo leer como fecha y hay que revisarla.
*   **TdD:** Tiempo de Dios, la organización de Memo. **Kayros:** uno de sus ministerios; sus números sirven de ejemplo.
*   **D-0NN:** una decisión registrada en [`app-riders/DECISIONES.md`](../../../app-riders/DECISIONES.md):
    *   D-020: el tipo de evento es solo una etiqueta y nunca se usa para deducir nada;
    *   D-116: logo y colores del ministerio;
*   Las palabras de la etapa 1 (comitiva, generación, llave, id del navegador, `ref_riders`…) significan lo mismo. Están en su [diseño](organizacion-ministerio.md#palabras-que-usa-este-documento).

## El problema

Hoy la contratación de un ministerio pasa casi toda por WhatsApp y de palabra:

- **Las preguntas se hacen a pedazos.** El equipo pregunta la fecha, luego el lugar, luego si hay sonido, luego las comidas… Seguido se olvida algo, y ese olvido aparece el día del evento: no hay sonido, nadie pensó en la comida o el hotel no estaba reservado.
- **El cliente no sabe qué está contratando.** No queda claro qué incluye el servicio, qué le toca a él (comidas, hospedaje, vuelos) ni qué no se puede pedir. En un ministerio católico eso incluye algo que un cliente no espera: **el repertorio no lo elige él**. Sale de un discernimiento en oración, con humildad y obediencia a la liturgia y a quien preside.
- **No hay contrato.** El trato se cierra con un "sí" por WhatsApp. Si el cliente cancela, cambia la fecha o no paga, no hay nada escrito a qué volver. Memo: "tener todo por contrato es algo que nos hace mucha falta".
- **La cotización se hace de cabeza.** El precio cambia según cuántos van, el tipo de evento y los viáticos. Cada vez se rehace la cuenta, y no queda registro de cuánto se cobró ni por qué.
- **La presentación es informal.** Memo quiere que el cliente reciba un documento con la marca del ministerio, no un número en un mensaje.

## Objetivos

1. **El cliente contesta todo de una vez y en lenguaje simple**, desde su teléfono, con "no sé" donde haga falta. Así se pregunta todo: fecha, lugar, si hay misa y quién preside, tiempo en el lugar, sonido, quién cubre comidas, hospedaje y transporte, intenciones y peticiones.
2. **El equipo cotiza con ayuda y sin rehacer la cuenta:**
   - con tarifas guardadas una sola vez;
   - con la parte del ministerio, si la usan;
   - con una lista de viáticos para que no se olvide ninguno.

   El número final siempre lo pone el equipo.
3. **La cotización y el contrato se ven formales:** con la marca del ministerio, imprimibles y en el mismo link del cliente.
4. **El contrato le explica al cliente:**
   - qué incluye el servicio;
   - qué le toca a él;
   - el plan de pagos y la cancelación;
   - cómo se elige el repertorio.

   Las cláusulas aparecen según el evento y dicen por qué aparecen.
5. **Queda prueba de lo firmado:**
   - quién firmó, en nombre de quién y cuándo;
   - la versión exacta que leyó;
   - el PDF que descarga el cliente.

   La app guarda además la huella del navegador desde donde se firmó. Nada de lo enviado o firmado se edita, y se conserva aunque se borren los datos del cliente o el evento.
6. **La contratación y la organización se conectan solas.** Al firmar, el evento queda confirmado y el equipo sigue con la comitiva, el link al grupo y el rider sin capturar nada dos veces. Los cambios que no piden firma los ve el cliente en "Datos de hoy".
7. **Lo que ya funciona sigue funcionando.** El código de la etapa 1 y el de Riders no cambian, y sus pruebas tienen que seguir pasando. Lo único distinto que nota Riders: no puede borrar un ministerio que ya mandó documentos (R9). La contratación empieza apagada en cada ministerio.

## Lo que no entra en esta etapa (siguiente etapa; nada se descarta)

*   **Cobrar dentro de la app.** Los pagos solo se anotan.
*   **Saldo y pagos por cuota.** Por ahora, un pago es monto, fecha y nota. Ligar cada pago a su cuota, el saldo, los recordatorios y "el cliente avisa que ya pagó" van juntos en la siguiente etapa.
*   **Borrar desde Management un ministerio que tiene contratos.** Por ahora, el ministerio saca su copia con "Descargar todo".
*   **Cláusulas con partes condicionales por dentro** (`{si:…}…{/si}`). Por ahora, cada cláusula aparece o no según sus condiciones. Si un texto necesita dos versiones, se escriben dos cláusulas.
*   **Cambiar el nombre del documento o la moneda.** Por ahora, "Cotización" y pesos (MXN), fijos.
*   **Firma con más valor legal**, como un código por correo o una constancia NOM-151.
*   **Mandar documentos o copias de datos por correo.** Pide conectar un servicio de correo aparte. Por ahora: link, WhatsApp y descarga.
*   **Cancelación por tramos con cálculo de la penalización.** Por ahora, la cancelación es texto en una cláusula.
*   **Que el cliente proponga cambios o cancele desde su link.** Por ahora se lo dice al equipo, y el equipo saca la versión nueva.
*   **Una ficha de cliente que se reuse entre contrataciones.**
*   **Facturación (CFDI).**
*   **Plantillas con más diseño** para la cotización y el contrato.
*   **Unir Riders con la contratación:** que la Logística del rider muestre quién cubre qué según el contrato, y que avise si no coinciden. Memo lo quiere después.

## Preguntas abiertas

*   **P1 · Valor legal:** si la firma dibujada, con nombre y huella, alcanza como prueba en México. Antes de usar contratos reales, un abogado debe revisar esto y los textos de ejemplo. No bloquea el diseño.
*   **P4 · Hasta cuándo sirve el link del cliente:** propuesta de Claudio: hasta 90 días después del evento. Si la contratación se cierra antes de firmar, deja de servir. Después de firmar no se puede cerrar, así que el cliente puede ver su contrato y las condiciones del pago "al terminar".
*   **P7 · Aviso por debajo del mínimo:** avisar cuando la comitiva confirmada queda por debajo del mínimo de personas de la tarifa. Lo propuso Claudio; Memo no lo ha decidido.
*   **P6 · Cuando el cliente no contesta por el link:** si el cliente da todo por WhatsApp y no quiere llenar nada, ¿el equipo puede llenar la solicitud él mismo y marcarla como contestada? Propuesta de Claudio: sí, con la marca "lo llenó el equipo" (ver R6).

*Resueltas:*
- **P2 (viáticos):** se deciden en cada evento.
- **P3 (moneda):** pesos, con un texto libre de IVA.
- **P5 (nombre del documento):** "Cotización".


## Recorridos clave del usuario

### R1: El equipo manda el link a un cliente nuevo

*   **Antes:** la contratación está encendida en el ministerio. Una parroquia le escribió a Memo por Instagram para pedir un concierto el 14 de marzo.
*   **Qué pasa:**
    1. Memo toca "Nueva contratación" y escribe lo que ya sabe: el nombre de la parroquia, quién lo contactó y la fecha.
    2. Manda el link por WhatsApp.
*   **Resultado:**
    - La contratación aparece en "Por contestar", con la fecha en que se creó. No aparece en el tablero de eventos.
    - Ningún músico la ve.
    - No hay avisos automáticos: el link le llega al cliente porque Memo lo manda.

### R2: El cliente contesta

*   **Antes:** el párroco abre el link desde su teléfono.
*   **Qué pasa:**
    1. Ve los datos que Memo ya llenó y los confirma.
    2. Contesta lo demás.
    3. En "sonido" elige "no sé".
    4. En intenciones escribe por quién quieren orar. Justo debajo lee el texto del ministerio: las canciones se disciernen en oración, sin prometer, sujetas a la liturgia y a quien preside.
    5. Como escribió intenciones, marca la casilla "Acepto que el ministerio guarde estas intenciones para orar por ellas", con el link al aviso de privacidad del ministerio. Si el ministerio no tiene aviso, la casilla sale igual, sin link.
    6. Toca "Enviar".
*   **Resultado:**
    - En el tablero nace un **evento tentativo**, que solo ve el equipo. Se puede abrir en Riders como cualquier otro.
    - El párroco ve "Recibimos tus respuestas. Te mandaremos la cotización por este mismo link".
    - Si cierra el link a medias y vuelve después, sigue donde se quedó.

### R3: El equipo arma la cotización y deja listo el contrato

*   **Antes:** el evento tentativo tiene su solicitud contestada.
*   **Qué pasa:**
    1. Una coordinadora abre la contratación. El evento nació de la solicitud, así que la fecha y el lugar ya coinciden.
    2. Revisa "quién cubre qué": la app lo llenó con lo que contestó el cliente, pero lo decide el equipo. Marca que los vuelos no aplican.
    3. Elige "Precio", la tarifa "Concierto de un día", y pone que van 10.
    4. La app sugiere un monto con la tarifa y la parte del ministerio.
    5. Agrega gasolina y casetas en los viáticos, y marca que el hotel lo cubre la parroquia.
    6. Ajusta el total y escribe por qué.
    7. Revisa el contrato que la app ya preparó: el plan de pagos del ministerio, el texto de "qué incluye" y las cláusulas que aplican. Apaga una que no hace falta.
    8. Toca "Mandar cotización" y después "Mandar por WhatsApp", para avisarle al párroco que ya está.
*   **Resultado:**
    - Se guarda la cotización versión 1, que ya no cambia.
    - El párroco la ve en su link con la marca del ministerio:
      - un solo total;
      - la fecha y el lugar;
      - qué incluye;
      - "El organizador cubre el hospedaje".
    - Queda registrado quién la mandó.
    - El contrato queda guardado en el borrador interno, todavía sin mandar.

### R4: El cliente acepta la cotización y firma el contrato

*   **Antes:** la cotización versión 1 está mandada y el contrato está preparado.
*   **Qué pasa:**
    1. El párroco toca "Acepto la cotización". (Si no le sirve, se lo dice al equipo, y el equipo manda la cotización versión 2.)
    2. Memo ve la etiqueta "Cotización aceptada" en el tablero, revisa la vista previa del contrato, toca "Mandar contrato" y le avisa por WhatsApp. El total es el de la cotización aceptada, y aparecen las cláusulas que aplican:
       - repertorio;
       - hospedaje del organizador;
       - plan de pagos 30/70;
       - cancelación.
    3. El párroco lo lee y escribe su nombre y "en nombre de Parroquia San José".
    4. Dibuja su firma con el dedo y toca "Acepto".
*   **Resultado:**
    - El contrato versión 1 queda firmado, con fecha, hora y huella.
    - El evento pasa a **confirmado**.
    - El párroco descarga su PDF.
    - Memo ve la etiqueta "Firmado" en el tablero y sigue con la comitiva y el link al grupo, como en la etapa 1.
    - Desde ahora, el link del párroco muestra "Lo firmado" y "Datos de hoy".
    - Como el plan pide 30 % al firmar, junto al evento aparece "Anticipo sin anotar" hasta que alguien anota un pago.

### R5: Algo cambia después de firmar

*   **Antes:** el contrato versión 1 está firmado.
*   **Qué pasa:**
    - **El párroco pide mover la misa de las 6 a las 7, el mismo día.** El equipo la cambia en los horarios del rider y emite una versión nueva del rider, como siempre. No pide firma nueva. El párroco abre su link y ve la hora nueva en "Datos de hoy".
    - **El párroco pide mover la fecha.** El equipo la cambia en el evento y saca el contrato versión 2. Como el precio no cambia, no hace falta una cotización nueva.
*   **Resultado:**
    - La versión 2 queda "por firmar". La versión 1 sigue valiendo, y sigue apareciendo en "Lo firmado", hasta que el párroco firme la nueva. La etiqueta del evento dice "Firmado, con cambio por firmar".
    - En el link del párroco, la versión 2 sale arriba con su botón para firmar; debajo siguen "Lo firmado" y "Datos de hoy".
    - El cambio de fecha también pasa por la etapa 1: los músicos que habían dicho que sí quedan "por reconfirmar".
    - Si cambia el rider técnico, el contrato no cambia. El contrato dice que el anexo técnico es el rider vigente, que el ministerio comparte por separado, y "Datos de hoy" muestra el número y la fecha de su versión actual.

### R6: El cliente no quiere llenar nada

*   **Antes:** el cliente le dio todo a Memo por teléfono.
*   **Qué pasa:** desde "Por contestar", Memo toca "Llenar y marcar como contestada", llena la solicitud él mismo y la envía (P6, propuesta de Claudio).
*   **Resultado:** nace el evento tentativo con la marca "lo llenó el equipo". Si Memo escribió intenciones, marca "El cliente aceptó que guardemos sus intenciones". Lo demás sigue igual. *(Depende de P6.)*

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
    - Si la solicitud trae otra fecha u otro lugar, la app los muestra como diferencias, cada una con su botón "Pasar al evento".
    - Si el evento ya tiene una contratación abierta, no se puede agregar otra. Si la anterior se cerró, sí.

### R9: El ministerio quiere una copia de todo

*   **Antes:** el ministerio tiene contratos firmados.
*   **Qué pasa:** el líder toca "Descargar todo" en Ajustes.
*   **Resultado:** baja un PDF con todas sus cotizaciones y contratos, y un archivo con sus datos.
*   **Si intenta borrar el ministerio desde Riders:**
    - Si alguna contratación ya mandó un documento, la base no lo deja: Riders muestra su aviso de "sin permiso" y el ministerio vuelve a aparecer.
    - Si ninguna mandó nada, se borra como hoy.
    - Borrar desde Management un ministerio con contratos queda para la siguiente etapa.

### R10: La contratación ya no sigue

*   **Antes:** el cliente dejó de contestar, o eligió otro ministerio. Todavía no hay contrato firmado.
*   **Qué pasa:** el equipo toca "Cerrar contratación".
*   **Resultado:**
    - Sale de "Por contestar".
    - El link del cliente deja de servir.
    - Si ya había un evento tentativo, se queda como está, y el equipo decide si lo cancela.
    - Si el cliente vuelve más tarde, el equipo abre una contratación nueva para el mismo evento.
    - Con un contrato firmado, "Cerrar contratación" no aparece: el cliente nunca pierde su contrato.
*   **Si se borra el evento** (en Management o en Riders): sin contrato firmado, su contratación se cierra sola. Con contrato firmado, la contratación sigue abierta y el cliente ve lo mismo que con un evento cancelado (R12): "Lo firmado", sin poder aceptar ni firmar nada nuevo, hasta 90 días después de la fecha del evento (P4, propuesta de Claudio). En los dos casos, los documentos se conservan y salen en "Descargar todo".

### R11: El cliente perdió el link, o se reenvió a quien no debía

*   **Antes:** la contratación está abierta y el link ya se mandó.
*   **Qué pasa:** desde la contratación, el equipo toca "Nuevo link" y lo manda por WhatsApp.
*   **Resultado:** el link anterior deja de servir. Todo lo contestado, enviado y firmado sigue igual.

### R12: El evento se cancela o se borra

*   **Antes:** el equipo mandó la cotización o el contrato, y luego canceló el evento o lo borró.
*   **Qué pasa:** el párroco abre su link.
*   **Resultado:**
    - Ve "Este evento se canceló", la misma frase que ven los músicos en la etapa 1, y ya no puede aceptar ni firmar.
    - Si ya había firmado, sigue viendo "Lo firmado".
    - Para el cliente, un evento borrado es igual que uno cancelado.
    - Si el equipo reabre el evento, queda tentativo, como en la etapa 1. Si tenía contrato firmado, el equipo ve el aviso "Tiene contrato firmado: confírmalo".

## Plan técnico (arquitectura)

Esta sección explica las piezas y cómo se conectan. Los nombres exactos de las funciones, los campos y los límites están en el plan de implementación.

### Un solo núcleo para todas las apps

Memo (2026-11-28): todo lo del ministerio vive en **un solo núcleo**, y de ahí lo leen todas las apps del ecosistema (Riders, Management y las que sigan). Así no se duplica nada, y lo que el ministerio define una vez aparece igual en todas partes.

*   **El núcleo es el servidor de la etapa 1** (Supabase). Ahí ya viven:
    *   los ministerios;
    *   las personas y sus membresías;
    *   los eventos y su rider;
    *   las versiones emitidas;
    *   la comitiva.
*   **La marca del ministerio** (logo y colores, D-116) vive en una sola columna del núcleo, `ministerios.marca`. Riders la escribe y la usa en sus riders. La cotización, el contrato y sus PDF la **leen de ahí mismo**, sin copiarla. Si el ministerio cambia su logo en Riders, todos los documentos se dibujan desde ese momento con el logo nuevo. La marca no forma parte de lo firmado: el texto, el total y la firma de un documento enviado no cambian, y la huella cubre solo eso. Así, ningún documento guarda una copia del logo.
*   **La contratación agrega sus tablas al mismo núcleo**, colgadas del ministerio y del evento. No crea otra base ni copia ministerios, personas ni eventos.
*   **Regla para lo que siga:** una app nueva lee y escribe en el núcleo. No guarda su propia copia de ministerios, personas, eventos ni marca. Si necesita algo nuevo del ministerio, se agrega al núcleo, y las demás apps lo pueden usar.
*   **Lo que todavía no está en el núcleo:**
    *   Riders en **modo local** (sin cuenta), que sigue guardando en el navegador. Es la regla de Memo de no romper lo que ya funciona (D-133).
    *   Una **ficha de cliente** que sirva para varias contrataciones, que queda para la siguiente etapa.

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
    "dame el link del cliente")                ├─ contrataciones         ──► eventos y rider (etapa 1, sin cambios)
                                               ├─ documentos             (versiones fijas: cotización y contrato)
                                               └─ pagos                  (solo se agregan)
```

### Lo que se guarda

*   **Ajustes de la contratación**, uno por ministerio:
    *   si está encendida (empieza apagada);
    *   el texto del IVA;
    *   el plan de pagos por omisión;
    *   si cobra la parte del ministerio;
    *   el texto de "qué incluye el servicio" por omisión;
    *   el link al aviso de privacidad del ministerio (opcional);
    *   el texto del repertorio, que el cliente lee debajo de las intenciones y que el contrato repite; sale de una sola fuente.

    No van en `ministerios.datos`, porque Riders reescribe ese bloque completo cada vez que guarda.
*   **Tarifas**, cada una con su nombre y su tabla de "personas → precio por persona". Solo las ve el equipo.
*   **Cláusulas del contrato**, en una lista propia. Cada una tiene su título, su texto y sus condiciones (sin condiciones, se elige a mano). Los ejemplos vienen en el código de la app, y "+ Usar este ejemplo" los copia a esta lista.
*   **Contrataciones**, a lo más una **abierta** por evento (las cerradas no cuentan):
    *   el cliente y su contacto;
    *   la generación de su link, que es propia;
    *   la solicitud;
    *   las intenciones, en su propio campo para poder borrarlas solas, y si el cliente aceptó que se guarden;
    *   cuándo se contestó y si la llenó el equipo;
    *   cuándo se cerró;
    *   el **borrador interno**, que el cliente nunca lee:
        *   precio o donativo, la tarifa, cuántos van, el total y su motivo;
        *   si hay misa y de quién es el sonido (empiezan con lo que contestó el cliente; con "no sé", los decide el equipo);
        *   **quién cubre cada cosa** (comidas, hospedaje, transporte, vuelos) y los viáticos con su monto si los cubre el ministerio. Lo decide el equipo: la respuesta del cliente solo lo llena al principio, y los vuelos solo se marcan aquí;
        *   el texto de "qué incluye" para este evento (empieza con el de los ajustes);
        *   **el contrato preparado**: cuotas y cláusulas elegidas.
*   **Documentos**: cada cotización y cada contrato que se manda, con su número, su contenido ya armado (como datos, no como HTML), su huella, quién lo mandó y cuándo, cuándo se aceptó, la firma si es contrato, y qué versión lo reemplazó. Qué reemplaza a qué está en "Cómo avanza una contratación". **Lo enviado nunca se edita**: la base rechaza cualquier cambio al contenido, a la huella o a una firma ya puesta.
*   **Pagos**: monto, fecha, nota y quién lo anotó. Un pago no se borra; se anula.
*   **El historial de la contratación no tiene tabla propia.** La pantalla lo arma ordenando por fecha lo que ya está guardado: cuándo se creó, se contestó, se mandó, se aceptó o firmó cada documento, y cuándo se anotó cada pago.

### Quién puede ver y cambiar qué

*   **El equipo** (`es_del_ministerio`, el permiso de la etapa 1) lee todo lo de contratación de su ministerio. Lo cambia solo por funciones SQL que revisan el número de versión y responden `ok` o `choque`, igual que en la etapa 1. No hay permisos nuevos.
*   **Los músicos** no leen nada de esto. Las tarifas, los montos y las intenciones nunca salen en el rider ni en el link del grupo.
*   **El cliente** no tiene cuenta. Solo entra por la función `cliente`, que revisa la llave de su link y le devuelve únicamente:
    *   el nombre y la marca del ministerio;
    *   su solicitud y el texto del repertorio;
    *   los documentos **ya enviados** y el paso en que va;
    *   cuando hay un contrato firmado, los **datos de hoy** del evento (ver glosario);
    *   si el evento está cancelado o borrado, el aviso "Este evento se canceló".

    Nunca recibe el borrador, las tarifas, los pagos, los nombres de la comitiva ni teléfonos del ministerio.

### El link del cliente

*   **La llave** se firma con el mismo `LINK_SECRETO` que la etapa 1, pero es de otro tipo (`cliente:`). Así, una llave del grupo o una personal no sirve en lugar de esta, ni al revés.
*   **El equipo pide el link** a la función `link-lider`, que ya existe. La app no conoce el secreto.
*   **Caducidad propia** (P4, propuesta de Claudio): sirve mientras la contratación no esté cerrada y hasta 90 días después del evento. Usa la fecha del evento, o la de la solicitud si todavía no hay evento. Sin ninguna fecha, no caduca; para eso están "Cerrar contratación" y "Nuevo link". Usa la misma cuenta que la etapa 1 (`vigente` en `llaves.ts`), con 90 días de margen en lugar de 2.
*   **Ruta en Management:** `#/c/<token>`, sin cuenta, como la página del músico.

### Cómo avanza una contratación

```text
 por_contestar ──enviar──► por_cotizar ──mandar cotización──► cotización enviada ──aceptar──► cotización aceptada
                    │                                                                              │
                    └─ crea el evento tentativo (con su rider vacío)                     mandar contrato
                                                                                                   ▼
                                                     firmado ◄──firmar (confirma el evento)── contrato enviado
 Otros casos:
 - antes de firmar, cerrar → cerrada (el link deja de servir);
 - al borrar el evento sin firmar → cerrada; con firma, el cliente lo ve como cancelado (R12);
 - firmado + contrato nuevo, o cotización nueva, mandados → firmado_con_cambio;
 - contrato enviado (sin firmar) + cotización nueva → cotizacion_enviada (el contrato sin firmar queda reemplazado).
```

*   **El paso se calcula** a partir de lo guardado. No es una columna.
*   **Cuando el cliente envía sus respuestas** (o el equipo marca la solicitud como contestada), si la contratación no tiene evento, se crea uno tentativo **junto con su bloque del rider vacío**, igual que cuando se crea un evento en la etapa 1. Así, Riders lo puede abrir y guardar como cualquier otro.
*   **Firmar confirma el evento** solo si está tentativo, y sube su número de versión como cualquier cambio de la etapa 1. Nunca toca uno confirmado (R8). La firma y la confirmación pasan en una sola transacción.
*   **Con el evento cancelado o borrado, el cliente no puede aceptar ni firmar** (R12): la respuesta es `evento_cancelado` y no se escribe nada.
*   **Un documento nuevo reemplaza a los que nadie ha aceptado.** Mandar una cotización reemplaza a la cotización anterior y a cualquier contrato **sin firmar**. Mandar un contrato reemplaza al contrato anterior sin firmar. Al contrato **firmado** solo lo reemplaza la firma del nuevo. Así, el cliente nunca puede firmar un precio que el equipo ya cambió. Esta es la regla completa; los demás lugares remiten aquí.
*   **`firmado_con_cambio`:** hay un contrato firmado vigente y, después de él, se mandó otro documento que no está reemplazado (una cotización, aceptada o no, o un contrato sin firmar). Si el cambio no mueve el precio, basta con un contrato nuevo.
*   **Una contratación a la vez:** cada escritura sobre una contratación primero la bloquea, para que una firma y un envío al mismo tiempo no se crucen.
*   **Si la huella no coincide,** o la versión ya fue reemplazada, aceptar o firmar responden `cambio` y no escriben nada. El cliente ve "Esta propuesta cambió" y la versión nueva.
*   **Después de enviar, el cliente ya no cambia la solicitud.** Si quiere corregir algo, se lo dice al equipo.
*   **No hay avisos automáticos.** Después de mandar una cotización o un contrato, el equipo avisa con "Mandar por WhatsApp". El equipo se entera de lo que hizo el cliente por la etiqueta del paso en el tablero y en el evento.
*   **Si se borra el evento,** su contratación sin firmar se cierra sola; la firmada sigue abierta y el cliente la ve como cancelada. Lo enviado se conserva (R10).
*   **Pasar al evento** usa la misma lógica de la etapa 1 para guardar el evento. Si cambia la fecha de un evento con músicos confirmados, pasan a "por reconfirmar" como siempre.

### Lo que el servidor revisa al mandar un documento

El documento se arma en la app, y antes de guardarlo el servidor revisa:
*   El número tiene que ser el siguiente. Si otra persona ya lo mandó, responde `choque` (R7).
*   Un contrato solo se manda si hay una cotización aceptada y vigente, y su total tiene que ser **igual** al de esa cotización. Con donativo, la forma de pago también tiene que coincidir.
*   Las cuotas del contrato suman exactamente su total, en centavos.
*   Una cotización solo acepta las secciones permitidas, así que el desglose (tarifa, personas, parte del ministerio, viáticos con monto) no se puede colar aunque la app tenga un error.

### Cómo se arma cada documento (en la app)

La lógica vive en un solo archivo nuevo, `app/src/contratacion.ts`, que no usa red ni React. Las pantallas van aparte.

*   **Precio sugerido:** busca en la tarifa la fila con ese número exacto de personas. Si no está, dice "no hay precio para N" y no inventa nada. La cuenta es: (personas + 1 si hay parte del ministerio) × precio por persona + viáticos que cubre el ministerio.
*   **Cuotas:** reparten el total según los porcentajes, y la última absorbe el redondeo. Siempre suman exacto.
*   **Donativo:** no usa tarifa ni porcentajes. Dice "Donativo sugerido: X" o "Donativo voluntario", con una sola entrega y su momento.
*   **Cláusulas que aplican** *(actualizado el 2026-12-02, ver "Cláusulas por tema" al final)*: se deciden por **hechos**. "Son varios días" sale del evento (si tiene fecha final). Todos los demás salen del borrador, que es lo que decide el equipo: "hay misa", "el sonido es del lugar o del ministerio", "el organizador cubre hospedaje, vuelos, comidas o transporte", "hay anticipo" (una cuota al firmar) y "es donativo". La solicitud solo llena el borrador al principio; si el cliente contestó "no sé", el equipo lo decide. Así, borrar los datos del cliente no cambia los contratos que vengan después.
    *   Cada cláusula que aparece lleva su razón ("aparece porque el organizador cubre el hospedaje").
    *   Nunca se usa el tipo de evento (D-020).
*   **Variables:** el texto de una cláusula puede usar `{cliente}`, `{fecha}`, `{lugar}` y `{total}`. Se sigue la idea de Riders, pero se escribe de nuevo aquí: Riders no se toca, y su `calc.ts` depende de otras partes de Riders.
*   **La cotización** muestra un solo total, la fecha, el lugar, qué incluye, qué le toca al cliente (sin montos) y, en sus notas, el texto del IVA.
*   **El contrato** junta:
    *   las partes, la fecha y el lugar;
    *   el alcance y la tabla de quién cubre qué;
    *   el total de la cotización aceptada y las cuotas (o el donativo);
    *   el texto del repertorio;
    *   las cláusulas que aplican;
    *   "un cambio en lo escrito pide firma nueva";
    *   el anexo técnico: "el rider vigente del ministerio, que el ministerio comparte por separado; su versión actual aparece en este link";
    *   en sus notas, el texto del IVA.
*   **Una sola lista de líneas** sale de cada documento. La hoja formal en pantalla (`Documento.tsx`, con la marca del ministerio como en D-116) y el PDF dibujan esa misma lista.

### El PDF (decisión D1 de Memo, 2026-11-28)

**La decisión:**
- **El PDF se arma en el teléfono o la compu de quien descarga,** con la librería `pdf-lib`.
- **Se arma desde el mismo contenido guardado**, nunca desde una foto de la pantalla. Así el texto del PDF es texto de verdad y se puede buscar y copiar.
- **Se carga solo al tocar "Descargar PDF".** La librería no se baja hasta entonces.

**Qué lleva cada PDF:**
- la marca del ministerio (logo, nombre y color);
- las secciones del documento;
- si es un contrato firmado, la firma dibujada en líneas a partir del trazo guardado, junto con el nombre, "en nombre de", la fecha y la hora;
- al pie, el número de versión y la huella, para encontrar en la app la versión guardada que le corresponde.

**Letras y logo:**
- Se usa Helvetica, que viene en `pdf-lib` y cubre acentos, ñ, ¿ y ¡. Un carácter que no puede dibujar (un emoji, letras de otros idiomas) se cambia por uno parecido o por "?", así que la descarga nunca falla por un nombre.
- Riders acepta logos en PNG, JPG, WEBP y SVG, pero `pdf-lib` solo dibuja PNG y JPG. Antes de dibujar, el logo se pasa a PNG en el navegador, una sola vez por descarga. Si esa conversión falla, el PDF sale sin logo y no se detiene.

**"Descargar todo"** baja dos archivos:
- un solo PDF con todas las cotizaciones y contratos del ministerio, cada uno en sus propias páginas;
- un `.json` con los datos del ministerio (ajustes, tarifas, cláusulas, contrataciones y pagos).

No hace falta ninguna otra librería.

**El riesgo:** el PDF y la pantalla se dibujan por separado. Para que no digan cosas distintas, los dos leen la misma lista de líneas, y una prueba lo compara.

**Lo que se descartó** está en las alternativas O y P.

### Pantallas nuevas en Management

*   **Ajustes › Contratación:**
    *   el interruptor para encenderla;
    *   el texto del IVA;
    *   el plan de pagos por omisión;
    *   la parte del ministerio, con su explicación;
    *   el texto de "qué incluye" por omisión;
    *   el texto del repertorio;
    *   el link al aviso de privacidad del ministerio (opcional);
    *   las tarifas;
    *   las cláusulas, con los ejemplos apagados;
    *   "Descargar todo".
*   **Tablero:**
    *   el botón "Nueva contratación";
    *   la lista **"Por contestar"**, con cada link y cuándo se creó, más los botones "Copiar link", "Mandar por WhatsApp", "Llenar y marcar como contestada" y "Cerrar contratación";
    *   la marca "Anticipo sin anotar" en los eventos que la tengan.
*   **Evento › Contratación:**
    *   la solicitud, con las diferencias contra el evento y su botón "Pasar al evento";
    *   la cotización: precio o donativo, quién cubre qué, tarifa, personas, viáticos, sugerido, total final, "qué incluye", motivo, vista previa y "Mandar";
    *   el contrato preparado: cuotas, cláusulas con su razón, vista previa y "Mandar", que se activa cuando el cliente acepta la cotización;
    *   los pagos;
    *   "Nuevo link" (R11) y "Cerrar contratación" (solo antes de firmar);
    *   el historial.
*   **Página del cliente `#/c/…`:** cuatro pasos.
    1. Preguntas.
    2. "Te mandaremos la cotización".
    3. La cotización, con su botón "Aceptar".
    4. El contrato, con la firma en un cuadro para el dedo.

    Después de firmar: "Lo firmado" (con "Descargar PDF") y "Datos de hoy". En todo momento el cliente ve en qué paso va y a quién le toca moverse.

### Modo demo

Igual que en la etapa 1: sin variables de Supabase, la app corre las mismas migraciones en PGlite dentro del navegador y llama directo al manejador de `cliente`, sin red. Así se puede probar todo el recorrido sin servidor.

### Borrar

*   **Cuando el cliente pide borrar sus datos:** se vacían su solicitud, sus intenciones y su contacto. Los documentos enviados y firmados se conservan como prueba, con el nombre que aparece en ellos (pendiente de que lo revise un abogado, P1).
*   **Cuando se borra un ministerio** (hoy solo desde Riders):
    *   Los ajustes, las tarifas y las cláusulas se borran con él.
    *   Si ninguna contratación mandó nunca un documento, las contrataciones también se borran y todo sigue como hoy.
    *   Si alguna mandó un documento, la base rechaza el borrado. Lo enviado y lo firmado no se pierde.
*   **Cuando se borra un evento** (en Management o en Riders, que lo marcan como borrado): si no tiene contrato firmado, su contratación se cierra sola; si lo tiene, sigue abierta y el cliente la ve como un evento cancelado. Los documentos se conservan (R10).
*   **Nadie, ni desde la app ni desde el navegador, tiene permiso de borrar documentos.**

### Lo que no cambia

*   **En la base de datos:**
    *   `eventos.estado` y su regla (a `eventos` solo se le agrega un disparador que cierra la contratación sin firmar cuando el evento se borra);
    *   `guardar_evento` y `borrar_evento`;
    *   `ministerios.datos` y `evento_rider.datos`, que solo se leen;
    *   `link_abrir`, `contestar_link` y `link_generacion`;
    *   las migraciones `0001` a `0005`.
*   **En Riders** no cambia el código. Lo único distinto es que la base rechaza borrar un ministerio que ya mandó documentos, y Riders muestra su aviso de "sin permiso" (R9).
*   **En las pruebas,** las que ya existen (38 de la base más 1 que solo corre con el respaldo real, 8 de la app y 118 de Riders) tienen que seguir pasando sin tocarlas; el plan lo comprueba al final.

## Requisitos no funcionales

*   **Carga:** por ministerio, unas decenas de contrataciones al año, cada una con 2 o 3 documentos de pocos KB y un trazo de firma de 20 KB o menos. No cambia lo que la etapa 1 ya aguanta. "Descargar todo" arma un PDF en el teléfono o la compu; con cientos de documentos puede tardar, y el logo se mete una sola vez.
*   **Seguridad y privacidad:**
    *   el cliente solo entra por la función `cliente`, y `anon` no lee ninguna tabla;
    *   las intenciones solo las ve el equipo, y solo se guardan si el cliente marca la casilla de aceptación, con el link al aviso de privacidad del ministerio si lo tiene;
    *   no se guarda la IP, y el id del navegador se guarda solo como huella;
    *   el cliente nunca ve tarifas, pagos, nombres de la comitiva ni teléfonos del ministerio;
    *   lo enviado no se puede cambiar.
*   **Despliegue:** no hay servicios nuevos y la contratación empieza apagada en cada ministerio. Lo demás está en "Lo que no cambia".

## Riesgos y mitigaciones

| Riesgo | Qué pasa | Cómo se cubre | ¿Aceptado? |
| --- | --- | --- | --- |
| Fecha apartada sin pago | El cliente firma, el evento queda confirmado y el anticipo no llega. | La marca "Anticipo sin anotar". El equipo lo resuelve a mano. | Sí, Memo (brief) |
| Cotización equivocada sin revisión | Un coordinador manda un número equivocado y nadie lo frena. | Queda guardado quién la mandó. Se corrige con una versión nueva, y si el contrato no está firmado, queda reemplazado. | Sí, Memo (brief) |
| Poco valor legal de la firma | La firma dibujada no es firma electrónica avanzada. | Un abogado revisa la firma, los textos de ejemplo y el aviso de privacidad antes de usar contratos reales (P1). La constancia NOM-151 queda para la siguiente etapa. | Pendiente (P1) |
| Link reenviado, o sin fecha y sin caducar | Otra persona acepta o firma, o el link de una contratación sin fecha queda abierto para siempre. | Se pide el nombre escrito y "en nombre de". "Nuevo link" (R11) y "Cerrar contratación". La llave es de otro tipo que las de la etapa 1. | Sí |
| Se filtra o se cambia `LINK_SECRETO` | Dejan de servir **todos** los links, también los de clientes con contrato firmado. | Se reenvían con "Nuevo link", y el cliente conserva su PDF. Es una consecuencia nueva de reusar el secreto de la etapa 1. | Sí |
| El PDF dice algo distinto de la pantalla | El cliente lee una cosa y descarga otra. | Una sola lista de líneas y una prueba que las compara. | Cubierto |
| Emojis, otros idiomas o logo SVG en el PDF | La descarga podría fallar. | El carácter se cambia por uno parecido. El logo se pasa a PNG, y si falla, el PDF sale sin logo. | Cubierto |
| Riesgos del servidor de la etapa 1 | Alguien con acceso de administrador quita la protección y edita un documento enviado; o Supabase en plan gratis pausa el proyecto y el link del cliente deja de responder. | Hay que confiar en quien despliega, y el cliente tiene su PDF (que lo vea el abogado, P1). La pausa se ve en el despliegue de la etapa 1. | Sí, igual que la etapa 1 |
| Datos personales | El nombre del cliente queda en el contrato aunque pida borrar sus datos; y las intenciones pueden traer datos de salud o de fe de alguien de fuera del ministerio. | Se borran su solicitud, sus intenciones y su contacto; el contrato se conserva como prueba. Casilla de aceptación, aviso de privacidad del ministerio, y las intenciones solo las ve el equipo. | Pendiente del abogado (P1) |


## Alternativas consideradas

Salen de cuatro fuentes: la sección "Alternativas que se pesaron" del [brief](../../concepts_brief_contratacion.md), el [brainstorm](../../revision/contratacion_brainstorm.md), la decisión D1 de este diseño y los pasos [5](../../revision/contratacion/zoom_out_report.md) y [7](../../revision/contratacion/critic_report.md) de la revisión Goldfish. En cada una, primero va la razón y después quién la decidió.

### A. Agregar estados de contratación al evento ("cotizado", "contrato enviado"…)

*   **A favor:** todo se ve en una sola columna del tablero.
*   **En contra:**
    *   Rompe la regla de la base de datos sobre `eventos.estado`.
    *   También rompe la página del músico y las etiquetas de la etapa 1.
    *   Riders crea eventos ya confirmados, así que se saltarían los estados de contratación.
    *   El estado tendría dos dueños: el equipo y la contratación.
*   **Por qué se rechazó:** rompe la regla de `eventos.estado`, la página del músico y Riders. El evento conserva sus tres estados, y la contratación va en su propia tabla. (El brainstorm propuso rechazarla y Memo lo aprobó en el brief.)

### B. Que lo que contesta el cliente se escriba directo en el evento o en el rider

*   **A favor:** el equipo no tiene que pasar nada a mano.
*   **En contra:**
    *   Si el cliente cambia la fecha, los músicos que ya confirmaron pasan a "por reconfirmar" sin que nadie lo decida.
    *   El rider diría lo que pidió el cliente sin revisión.
    *   Choca con el guardado de Riders.
*   **Por qué se rechazó:** el cliente movería a los músicos sin que nadie lo decida. La solicitud se guarda aparte y el equipo la pasa al evento con un botón. La app sugiere y nunca cambia sola. (Brainstorm, aprobado por Memo.)

### C. Las cláusulas del contrato en la misma lista que las de Riders

*   **A favor:** una sola lista de cláusulas por ministerio.
*   **En contra:**
    *   Riders reescribe `ministerios.datos` completo al guardar, así que borraría las cláusulas del contrato.
    *   Además, esas cláusulas saldrían impresas en el rider que recibe el ingeniero de sonido.
*   **Por qué se rechazó:** se usa una tabla propia con la misma forma, y Riders no se toca.

### D. Compartir el código de cláusulas de Riders (`calc.ts`)

*   **A favor:** la lógica de cláusulas se escribiría una sola vez.
*   **En contra:**
    *   La regla de Memo es no tocar Riders en esta etapa.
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
*   **Por qué se rechazó:** un link compartido no puede llevar los documentos de un cliente, y llegarían solicitudes de cualquiera. Memo manda un link por contratación, después del primer contacto.

### G. Que el cliente vea un precio automático

*   **A favor:** el cliente sabe al instante cuánto cuesta.
*   **En contra:** el precio depende de condiciones que solo el equipo puede valorar.
*   **Por qué se rechazó:** el precio lo pone el equipo, y la sugerencia de la app solo existe por dentro.

### H. Una fórmula de precio (mínimo y máximo por persona, con una cuenta en medio)

*   **A favor:** se configura con tres números.
*   **En contra:** con los números reales de Kayros, la cuenta daba totales que no crecían con las personas: cobraba más con 10 que con 13.
*   **Por qué se rechazó:** se usa una tabla que llena el ministerio. Si no hay fila para un número de personas, la app no inventa el precio.

### I. Que la app diga a cuántas personas se puede llevar según el precio

*   **A favor:** ayuda a ajustar la comitiva a un presupuesto.
*   **En contra:** le quita al equipo la decisión de quién va.
*   **Por qué se rechazó:** el equipo decide cuántos van, y la app sugiere cuánto cobrar.

### J. Desglosar el precio al cliente (personas, parte del ministerio, viáticos)

*   **A favor:** el cliente ve en qué se va su dinero.
*   **En contra:** el ministerio no explica cómo cobra.
*   **Por qué se rechazó:** el ministerio no explica cómo cobra. Memo lo dijo así: "al cliente solo se le dice cuánto". La cotización muestra un solo total.

### K. Cotización y contrato en un solo documento, con una sola aceptación

*   **A favor:** el cliente da menos pasos y hay menos pantallas que construir.
*   **En contra:** el cliente tendría que leer todas las cláusulas antes de saber si el precio le sirve.
*   **Por qué se rechazó:** son dos documentos. Primero la cotización y, cuando el cliente la acepta, el contrato.

### L. Confirmar el evento cuando se anota el anticipo

*   **A favor:** la fecha solo se aparta cuando hay dinero de por medio.
*   **En contra:** el estado del evento dependería de que alguien anote el pago a tiempo.
*   **Por qué se rechazó:** el evento se confirma al firmar el contrato. Los anticipos los revisa el equipo por dentro.

### M. Dejar la calculadora de precio para la siguiente etapa (el equipo escribe el total a mano)

*   **A favor:** es lo más barato de construir. La revisión lo propuso porque un motor de precios para cualquier ministerio es caro y el cliente nunca ve su resultado.
*   **En contra:** Memo pidió que la app ayude a calcular.
*   **Por qué se rechazó:** entra la tabla de tarifas, que solo sugiere un precio. Es más simple que un motor de reglas y sí ayuda.

### N. Crear el evento tentativo en cuanto se manda el link

*   **A favor:** la fecha se ve en el tablero desde el primer día.
*   **En contra:**
    *   Los links que nadie contesta llenan el tablero de eventos fantasma.
    *   El equipo vería fechas que todavía nadie ha pedido en serio.
*   **Por qué se rechazó:** el evento nace cuando el cliente contesta todo. Antes, el link está en "Por contestar". Si el cliente no quiere llenar nada, el equipo puede llenar la solicitud él mismo (R6, P6).

### O. PDF imprimiendo desde el navegador (D1)

*   **A favor:** no suma ninguna librería, y el PDF es exactamente lo que se ve.
*   **En contra:**
    *   En el teléfono son varios toques.
    *   "Descargar todo" serían muchas hojas impresas una por una.
*   **Por qué se rechazó:** en el teléfono es incómodo, y "Descargar todo" no se puede imprimir de una vez. Memo eligió armar el PDF en el navegador con `pdf-lib` (D1).

### P. PDF armado en el servidor (D1)

*   **A favor:** hay un solo archivo oficial, guardado junto a su huella.
*   **En contra:**
    *   Hace falta una librería de PDF para Deno dentro de las funciones.
    *   Es más pesado para quien despliega.
*   **Por qué se rechazó:** es más pesado para quien despliega. Memo eligió armar el PDF en el navegador (D1).

### Q. Plantillas con partes condicionales (`{si:hecho}…{/si}`) dentro de cada cláusula

*   **A favor:** una sola cláusula puede tener dos versiones de texto.
*   **En contra:**
    *   Repite lo que ya hacen las condiciones por cláusula.
    *   Es difícil de escribir para un ministerio que no programa.
    *   Obliga a escribir y probar un intérprete con anidamiento.
*   **Por qué se pospuso (paso 5 de la revisión, aprobado por Memo):** pasa a la siguiente etapa. Por ahora, condiciones por cláusula y variables simples.

### R. Una tabla de historial escrita por cada función

*   **A favor:** un solo lugar para consultar qué pasó.
*   **En contra:**
    *   Repite fechas y autores que ya se guardan.
    *   La escribirían muchas funciones, y en cualquiera se puede olvidar.
*   **Por qué se rechazó (paso 5 de la revisión, aprobado por Memo):** el historial se arma con lo que ya está guardado.

### S. Pedir "ya descargué" para poder borrar un ministerio con contratos

*   **A favor:** recuerda sacar la copia antes de borrar.
*   **En contra:** el servidor no puede saber si de verdad se descargó, y obliga a abrir una excepción en la protección de los documentos.
*   **Por qué se pospuso (paso 5 de la revisión, aprobado por Memo):** borrar desde Management un ministerio con contratos pasa a la siguiente etapa. Por ahora, "Descargar todo", y la base no deja borrar si hay algo enviado.


### T. Aceptar el contrato solo con nombre y "Acepto", sin firma dibujada

*   **A favor:** no hace falta el cuadro para el dedo, ni guardar el trazo, ni dibujarlo en el PDF.
*   **En contra:** se siente menos como firmar, y Memo quiere que el cliente firme.
*   **Por qué se rechazó:** Memo eligió nombre, "en nombre de", firma con el dedo y "Acepto" (brief).

### U. Armar los documentos en el servidor y no en la app

*   **A favor:** el servidor garantizaría todas las reglas del documento.
*   **En contra:** la lógica (tarifas, cláusulas, cuotas) ya vive en la app, y habría que escribirla dos veces o mudarla a las funciones.
*   **Por qué se rechazó:** se arma en la app, y el servidor revisa lo que importa al guardar: número, total igual a la cotización, cuotas que suman el total y secciones permitidas en la cotización (paso 5 de la revisión, aprobado por Memo).

--------------------------------------------------------------------------------

## Plan de implementación detallado

Se construye en **dos bloques de punta a punta**. Al terminar el primero, Memo ya puede probar el recorrido completo, de la solicitud a la firma, en el modo demo. Cada bloque termina con sus pruebas pasando. Las rutas son relativas a `proyectos/app-ministerio/`.

*   **Bloque 1 · De la solicitud a la firma (R1–R4, R6–R8, R11 y R12 con el evento cancelado):** link, preguntas, evento tentativo, tarifas, cotización, contrato preparado, firma y PDF del cliente.
*   **Bloque 2 · Después de firmar (R5, R9, R10 y R12 con el evento borrado):** "Datos de hoy"; pagos; "Anticipo sin anotar"; cerrar la contratación; borrar el evento; borrar los datos del cliente; borrar el ministerio desde Riders; "Descargar todo".

**Lo que el plan da por hecho mientras Memo no decida otra cosa:**
*   la moneda es MXN (constante `MONEDA` en `contratacion.ts`);
*   el documento con el precio se llama "Cotización" (constante `NOMBRE_DOCUMENTO`);
*   el link del cliente sirve hasta 90 días después del evento (P4, propuesta de Claudio; constante `DIAS_LINK_CLIENTE` en `llaves.ts`);
*   el equipo puede llenar la solicitud y marcarla como contestada (P6, propuesta de Claudio);
*   P7 (aviso cuando el precio queda por debajo del mínimo) no se construye; si Memo lo aprueba, va en la siguiente etapa.

### Formas de los datos (las comparten la app y el SQL)

Estos tipos viven en `app/src/contratacion.ts`. El SQL lee exactamente las mismas llaves. **Todo el dinero va en centavos enteros** (`7480000` son $74,800.00); la pantalla convierte al mostrar y al leer lo que escribe el equipo.

```ts
type Centavos = number;                                   // entero
type Cuando = 'al_firmar' | 'dias_antes' | 'dia_evento' | 'al_terminar';
type Cuota = { porcentaje: number; cuando: Cuando; dias?: number };   // plan de pagos; `dias` solo con 'dias_antes'
type CuotaContrato = Cuota & { monto: Centavos };

type Rubro = 'comidas' | 'hospedaje' | 'transporte' | 'vuelos';
type Quien = 'organizador' | 'ministerio' | null;         // null = sin marcar
type Responde = 'si' | 'no' | 'no_se';

type Solicitud = {                                        // todo texto; máximo 20 campos
  contacto_nombre: string; contacto_cargo: string; contacto_telefono: string;
  en_nombre_de: string; tipo_evento: string;
  fecha: string; fecha_fin: string; lugar: string; ciudad: string;
  misa: Responde | ''; preside: string; tiempo_total: string;
  sonido_lugar: Responde | ''; asistentes: string; algo_mas: string;
  cubre_comidas: Cubre; cubre_hospedaje: Cubre; cubre_transporte: Cubre;   // Cubre = 'organizador' | 'ministerio' | 'no_se' | ''
};                                                        // las intenciones van aparte, en `contrataciones.intenciones`

type Donativo = { sugerido: Centavos | null; cuando: 'dia_evento' | 'al_terminar' };

type Borrador = {
  modo: 'precio' | 'donativo';
  tarifa_id: string | null; personas: number | null;
  total: Centavos | null; motivo: string;                 // con precio
  donativo: Donativo | null;                              // con donativo
  misa: boolean | null; sonido: 'lugar' | 'ministerio' | null;
  cubre: Record<Rubro, Quien>;
  viaticos: Partial<Record<Rubro, Centavos>>;             // solo cuentan los rubros que cubre el ministerio
  incluye: string;
  contrato: { cuotas: CuotaContrato[]; apagadas: string[]; a_mano: string[] };  // ids de cláusulas
};

type Linea = { tipo: 'titulo' | 'texto' | 'dato'; texto: string; valor?: string };
type Contenido = {                                        // llaves de primer nivel
  partes: { ministerio: string; cliente: string; en_nombre_de: string };
  evento: { nombre: string; fecha: string; fecha_fin: string | null; lugar: string };
  incluye: string;
  cubre_cliente: Rubro[];                                 // lo que cubre el organizador
  total?: Centavos;                                       // con precio
  donativo?: Donativo;                                    // con donativo
  notas: string;                                          // aquí va el texto del IVA
  cuotas?: CuotaContrato[];                               // solo contrato
  clausulas?: { titulo: string; texto: string; razon: string }[];  // solo contrato, ya llenas
};

type Firma = {                                            // la arma el servidor con lo que manda el cliente
  nombre: string; en_nombre_de: string;
  trazo: [number, number][][];                            // líneas de puntos entre 0 y 1
  dispositivo: string;                                    // huella, nunca el id
  en: string;                                             // fecha y hora del servidor
};
```

*   **Viáticos y "quién cubre"** usan los mismos cuatro rubros. Hotel es hospedaje; gasolina, casetas y transporte local son transporte. El monto de un rubro solo suma si ese rubro lo cubre el ministerio.
*   **Una cotización** solo puede traer `partes`, `evento`, `incluye`, `cubre_cliente`, `total` o `donativo`, y `notas`. **Un contrato** trae lo mismo más `cuotas` (con precio) y `clausulas`.

### Respuestas de las funciones

Siguen la convención de la etapa 1:
*   **Bien:** `{ ok: true, … }`.
*   **Choque de versión:** `choque(actual)` (`0003_reglas.sql:101`).
*   **Sin permiso:** `raise exception 'sin permiso'`, como en la etapa 1.
*   **Lo demás:** `{ error: '<código>' }`, con estos códigos: `apagada`, `ya_tiene`, `ya_enviada`, `falta_aceptar`, `no_valido` (con `motivo`), `cambio`, `evento_cancelado`, `cerrada`, `firmada`, `fecha_no_valida`.

**`contrataciones.version`** solo protege lo que edita el equipo: la suben `guardar_borrador` y `guardar_solicitud_equipo`. Las escrituras del cliente no la suben, así que el cliente nunca le provoca un choque al equipo. `emitir_documento` se protege con el número de versión del documento, y aceptar y firmar con la huella.

### Bloque 1 — De la solicitud a la firma

**Notas de la construcción (2026-12-02):**
*   La solicitud guarda "quién cubre qué" en llaves planas (`cubre_comidas`, `cubre_hospedaje`, `cubre_transporte`), como las demás respuestas: así cada una es un campo de texto más de la solicitud.
*   El componente del evento se llama `ContratacionEvento.tsx`, porque `Contratacion.tsx` choca con `contratacion.ts` en el disco de la Mac, que no distingue mayúsculas.
*   Atajo: los textos fijos de los documentos (cuándo se paga, quién cubre qué, la razón de cada cláusula) salen en español aunque la pantalla esté en inglés. Se traducen cuando un ministerio lo necesite.
*   La cláusula de ejemplo de la misa se llama "Repertorio de la misa", para no repetir el título de la cláusula fija "Repertorio".

#### 1. `supabase/migrations/0006_contratacion.sql` (Crear)

*   **Tablas:**
    *   **`contratacion_ajustes`:** `ministerio_id uuid` (llave; `references ministerios on delete cascade`), `encendida boolean` (empieza en falso), `texto_iva text`, `texto_incluye text`, `url_aviso_privacidad text` (puede quedar vacío), `plan_pagos jsonb` (`Cuota[]`), `parte_ministerio boolean` (empieza en falso), `texto_repertorio text` y `version int` (empieza en 1).
    *   **`tarifas`:** `id uuid`, `ministerio_id` (`on delete cascade`), `nombre text`, `filas jsonb` (`{ personas: number, por_persona: Centavos }[]`) y `version int`.
    *   **`clausulas_contrato`:** `id uuid`, `ministerio_id` (`on delete cascade`), `titulo text`, `texto text`, `aplica text[]` y `version int`.
    *   **`contrataciones`:** `id uuid`, `ministerio_id` (`references ministerios`, **sin cascada**), `evento_id uuid` (`references eventos on delete set null`; puede quedar vacío), `cliente_nombre text`, `cliente_contacto text`, `link_generacion int` (empieza en 1), `solicitud jsonb`, `intenciones text`, `acepta_intenciones boolean`, `contestada_en timestamptz`, `lleno_equipo boolean` (empieza en falso), `borrador jsonb`, `cerrada_en timestamptz`, `creada_por uuid` (el `auth.uid()` de quien la creó), `creada_en timestamptz` y `version int` (empieza en 1). Un índice único parcial, `unique (evento_id) where cerrada_en is null`, permite a lo más una abierta por evento.
    *   **`documentos`:** `id uuid`, `contratacion_id` (`references contrataciones`, **sin cascada**), `tipo text` (`cotizacion` | `contrato`), `numero int` (con `unique (contratacion_id, tipo, numero)`), `contenido jsonb` (`Contenido`), `huella text`, `enviado_por uuid`, `enviado_en timestamptz`, `aceptado_en timestamptz`, `firma jsonb` (`Firma`) y `reemplazado_por uuid` (`references documentos`).
*   **`ministerio_de_contratacion(c uuid) → uuid`:** `security definer`, como `ministerio_del_evento` (`0002_acceso.sql:16`). Lo usan las reglas por fila de `documentos`.
*   **Reglas por fila:** el equipo (`es_del_ministerio`) solo **lee** las cinco tablas. Todo se escribe por las funciones de abajo.
*   **Permisos, escritos uno por uno.** Supabase da todos los permisos a `anon` y `authenticated` sobre cada tabla y función nueva (`supabase/local/supabase-local.sql:17-18` hace lo mismo en las pruebas). El `revoke` de la etapa 1 solo alcanzó lo que ya existía. Por eso:
    *   `revoke all on contratacion_ajustes, tarifas, clausulas_contrato, contrataciones, documentos from anon, authenticated;` y `grant select on … to authenticated;`
    *   `revoke all on function <cada función nueva> from public, anon, authenticated;`
    *   `grant execute` a `authenticated` solo para las funciones del equipo, `paso_contratacion` y `ministerio_de_contratacion`;
    *   `grant execute` a `service_role` solo para las funciones `cliente_*`, igual que `link_abrir` (`0003_reglas.sql:446-449`);
    *   **no** se repite el `revoke all on all functions` en bloque de `0003_reglas.sql:437`: le quitaría los permisos a la etapa 1 y rompería Management y Riders.
*   **Disparador `documento_fijo`** (antes de actualizar `documentos`):
    *   rechaza cambios a `contenido`, `huella`, `numero`, `tipo`, `enviado_por` y `enviado_en`;
    *   rechaza cambiar `aceptado_en`, `firma` o `reemplazado_por` cuando ya tienen valor.
*   **Huella:** `encode(sha256(convert_to(contenido::text, 'UTF8')), 'hex')`. La primera prueba comprueba que `sha256` existe en PGlite.
*   **Funciones del equipo** (`security definer set search_path = public`; empiezan revisando `es_del_ministerio`):
    *   `guardar_ajustes_contratacion(p_ministerio, p_version, p jsonb)`: crea la fila si no existe (con `p_version` vacío) y valida que el plan sume 100 y que `dias` venga solo con `dias_antes`.
    *   `guardar_tarifa(p_ministerio, p_id, p_version, p jsonb)`: personas mayores que 0, precios de 0 o más, y personas sin repetir. `borrar_tarifa(p_id)`: la borra.
    *   `guardar_clausula(p_ministerio, p_id, p_version, p jsonb)`: `aplica` solo acepta los hechos de la lista `HECHOS`, escrita igual en el SQL. `borrar_clausula(p_id)`: la borra.
    *   `crear_contratacion(p_ministerio, p_evento uuid, p jsonb) → { ok, id }`. `p` trae `cliente_nombre`, `cliente_contacto` y, si se conoce, `fecha` (se guarda en la solicitud). Revisa:
        *   que la contratación esté encendida (si no, `apagada`);
        *   que el evento, si viene, sea del mismo ministerio;
        *   que el evento no tenga ya una contratación abierta (si la tiene, `ya_tiene`).
    *   `guardar_solicitud_equipo(p_id, p_version, p_solicitud jsonb, p_intenciones text, p_acepta boolean)`: lo que llena el equipo por el cliente (R6). Solo antes de marcarla contestada (si no, `ya_enviada`). Sube la versión.
    *   `marcar_contestada(p_id)`: hace lo mismo que `cliente_enviar` (pasos 1 a 4, incluido `falta_aceptar`) y además marca `lleno_equipo = true`.
    *   `pasar_al_evento(p_id, p_campos text[])`: dentro del `for update`, lee `ref_riders` y `version` del evento, y copia al evento **solo** los campos de `p_campos` (`fecha`, `fecha_fin` o `lugar`), llamando a `guardar_evento(…, p_rider => null)`. Las fechas pasan por `campo_fecha` (`0003_reglas.sql:87`); si no se entienden, responde `fecha_no_valida` y no copia nada.
    *   `guardar_borrador(p_id, p_version, p jsonb)`: guarda el borrador interno; con otra versión responde `choque`.
    *   `emitir_documento(p_id, p_tipo, p_numero, p_contenido jsonb) → { ok, numero, huella }`:
        *   rechaza si la contratación está cerrada (`cerrada`), si la solicitud no está contestada (`no_valido`) o si el evento está cancelado o borrado (`evento_cancelado`);
        *   `p_numero` tiene que ser el último más 1; si no, responde `choque` (R7);
        *   una **cotización** solo acepta sus llaves permitidas (ver "Formas de los datos");
        *   un **contrato** exige una cotización aceptada y no reemplazada. Su `total` es igual al de esa cotización; con donativo, `donativo` es igual. Sus `cuotas` suman el `total`, en centavos;
        *   reemplazos: aplica la regla de "Cómo avanza una contratación" y marca con `reemplazado_por` lo que el documento nuevo reemplaza. Al contrato **firmado** no lo marca: lo marca `cliente_firmar` cuando se firma el nuevo.
*   **Funciones del cliente** (`security definer set search_path = public`; solo las llama la función Edge `cliente`, que entra con la clave admin, `service_role`):
    *   `cliente_abrir(p_id) → jsonb`. Devuelve:
        *   del ministerio: `id` (para el id del navegador), nombre, marca, `texto_repertorio` y `url_aviso_privacidad`;
        *   de la contratación: `solicitud`, `intenciones`, `acepta_intenciones`, si ya se envió (`contestada_en`) y el `paso`;
        *   de cada documento enviado: `tipo`, `numero`, `contenido`, `huella`, `enviado_en`, `aceptado_en`, si está reemplazado, y la `firma` sin `dispositivo`;
        *   `evento_cancelado: true` si el evento está cancelado o borrado.

        **Nunca** devuelve `borrador`, tarifas ni pagos.
    *   `cliente_guardar(p_id, p_solicitud jsonb, p_intenciones text, p_acepta boolean)`: solo antes de enviar (si no, `ya_enviada`).
    *   `cliente_enviar(p_id)`:
        1. si hay intenciones y `acepta_intenciones` no es verdadero, responde `falta_aceptar` y no envía;
        2. marca `contestada_en`;
        3. si no hay evento, crea uno:
            *   `estado = 'tentativo'`;
            *   `ref_riders = gen_random_uuid()::text`;
            *   nombre `"<cliente_nombre> · <fecha>"`, o solo `<cliente_nombre>` si no hay fecha;
            *   `fecha` y `fecha_fin` con `campo_fecha`; si el texto no se entiende, la fecha va vacía y `fecha_por_revisar` se marca (la misma regla de `0004_subir_riders.sql:47`);
            *   `lugar`: el lugar y la ciudad de la solicitud, separados por coma;
        4. en la misma transacción, crea su fila de `evento_rider` con `datos = '{}'`, igual que `guardar_evento`.
    *   `cliente_aceptar_cotizacion(p_id, p_numero, p_huella) → ok | cambio | evento_cancelado`.
    *   `cliente_firmar(p_id, p_numero, p_huella, p_firma jsonb) → ok | cambio | evento_cancelado`: firma solo el último contrato que no esté reemplazado. Guarda la firma (con `en = now()`) y `aceptado_en`, marca con `reemplazado_por` al contrato firmado anterior si lo hay, y si el evento está `tentativo`, lo pasa a `confirmado` y sube `eventos.version`. Todo en la misma transacción.
*   **Reglas comunes:**
    *   **todas** las funciones que escriben en una contratación (del equipo y del cliente) empiezan con `select … from contrataciones where id = p_id for update`;
    *   `cliente_aceptar_cotizacion`, `cliente_firmar` y `emitir_documento` revisan el evento: si está `cancelado` o borrado (`borrado_en` con valor), responden `evento_cancelado` y no escriben nada.
*   **`paso_contratacion(c contrataciones) → text`:** se calcula cada vez; no es una columna. Se evalúa en este orden:
    1. `cerrada_en` con valor → `cerrada`;
    2. `contestada_en` vacío → `por_contestar`;
    3. hay un contrato con `aceptado_en` y sin `reemplazado_por` (el firmado vigente, F): si existe otro documento sin `reemplazado_por` con `enviado_en` posterior al de F → `firmado_con_cambio`; si no → `firmado`;
    4. hay un contrato sin `reemplazado_por` → `contrato_enviado`;
    5. hay una cotización sin `reemplazado_por`: con `aceptado_en` → `cotizacion_aceptada`; sin él → `cotizacion_enviada`;
    6. si no → `por_cotizar`.
*   **Por qué:** es el servidor del bloque 1. Solo agrega tablas y funciones; no cambia nada de la etapa 1.

#### 2. `supabase/seed-contratacion.sql` (Crear)

*   **Qué:** datos de prueba para el Ministerio A del `seed.sql`, con ids fijos:
    *   la contratación encendida, con el plan de pagos 30/70;
    *   la tarifa "Concierto de un día" (8 personas → $8,000 por persona; 10 → $6,800; 13 → $5,000);
    *   dos cláusulas: hospedaje del organizador y repertorio;
    *   una contratación "por contestar";
    *   una contestada, con su evento tentativo, su rider y una versión emitida del rider con `datos.evento.horarios`.
*   **Por qué:** lo necesitan el modo demo y las pruebas nuevas. Va en un archivo aparte porque las pruebas de la etapa 1 cuentan las filas de `seed.sql`.

#### 3. `supabase/pruebas/pglite.ts` (Modificar)

*   **Qué:** `nuevaBase(semilla = false, contratacion = false)`: con `contratacion`, carga también `seed-contratacion.sql` después de `seed.sql`.
*   **Por qué:** hoy `nuevaBase` solo carga `seed.sql` (`pglite.ts:21-27`). Las pruebas de la etapa 1 lo siguen llamando igual.

#### 4. `supabase/pruebas/contratacion.test.ts` (Crear)

*   **Qué:** pruebas en PGlite, con `como()` para entrar como cada usuario del `seed`. Revisan que:
    *   `sha256` funcione en PGlite y la huella salga igual dos veces;
    *   **permisos:** `anon` y `authenticated` reciban `permission denied` al llamar cada `cliente_*` y al escribir en cualquier tabla nueva; `anon` reciba `permission denied` al leerlas;
    *   el Líder B no vea ni toque nada del Ministerio A: ni `emitir_documento`, ni `pasar_al_evento`, ni `guardar_solicitud_equipo`;
    *   sin la contratación encendida, `crear_contratacion` responda `apagada`;
    *   un evento no acepte dos contrataciones abiertas, y sí una nueva si la anterior está cerrada (se cierra con `update contrataciones set cerrada_en = now()` como dueño; `cerrar_contratacion` llega en el bloque 2);
    *   `cliente_abrir` nunca devuelva `borrador`, tarifas ni el `dispositivo` de la firma;
    *   `cliente_enviar` cree **un** evento tentativo **con su rider**;
    *   con un evento ya existente (R8), `cliente_enviar` no cree otro;
    *   con una fecha en texto libre, el evento nazca sin fecha y con `fecha_por_revisar`;
    *   Riders pueda guardar el rider de ese evento: `guardar_evento` con `p_rider` sube la versión del rider y no se pierde;
    *   `marcar_contestada` cree el evento con `lleno_equipo`, y responda `falta_aceptar` si hay intenciones sin aceptar;
    *   `cliente_guardar` responda `ya_enviada` después de enviar;
    *   con intenciones y sin aceptar, `cliente_enviar` responda `falta_aceptar`;
    *   emitir dos veces el mismo número dé `choque` (R7);
    *   un contrato sin cotización aceptada se rechace;
    *   un contrato con otro total se rechace;
    *   un contrato con cuotas que no suman el total se rechace;
    *   una cotización con una llave no permitida (`tarifa`, `personas`) se rechace;
    *   aceptar o firmar con una huella vieja, o una versión reemplazada, responda `cambio` y no escriba nada;
    *   firmar confirme el evento tentativo y suba su versión, y deje igual uno confirmado;
    *   con el evento cancelado, aceptar y firmar respondan `evento_cancelado` sin escribir;
    *   con un contrato mandado sin firmar, mandar una cotización nueva lo deje reemplazado y el paso sea `cotizacion_enviada`;
    *   un contrato nuevo reemplace al anterior sin firmar;
    *   un documento mandado no se pueda editar y una firma no se pueda reemplazar;
    *   con un contrato v1 firmado y un v2 mandado, el paso sea `firmado_con_cambio` y la v1 no esté reemplazada;
    *   al firmar la v2, la v1 quede reemplazada y el evento siga confirmado;
    *   con un contrato firmado, mandar una cotización nueva también deje el paso en `firmado_con_cambio`;
    *   `pasar_al_evento` con una fecha nueva pase a "por reconfirmar" a los músicos que ya confirmaron, y con una fecha que no se entiende responda `fecha_no_valida`;
    *   un plan que no suma 100 y una tarifa con personas repetidas se rechacen;
    *   `guardar_clausula` rechace un hecho que no existe.
*   **Por qué:** revisan las reglas de los recorridos del bloque 1. Las pruebas actuales no se tocan.

#### 5. `supabase/functions/_shared/llaves.ts` (Modificar)

*   **Qué:**
    *   `DIAS_LINK_CLIENTE = 90` (P4).
    *   `llaveCliente(secreto, contratacionId, generacion)`: firma `cliente:<id>:<generación>`.
    *   `vigente(fecha, fechaFin, hoy, dias = 2)`: se le agrega el margen de días como último parámetro. La etapa 1 la sigue llamando igual.
    *   `huella()` ya existe y se reusa para el `dispositivo` del cliente.
*   **Por qué:** una llave de otro tipo, y una caducidad más larga con la misma cuenta.

#### 6. `supabase/functions/_shared/cliente.ts` (Crear)

*   **Qué:** `manejarCliente(req, env)`, con la misma forma que `link.ts` (CORS, `link_no_sirve`, `peticion_no_valida`).
    *   **Cómo encuentra la contratación:** lee `<id>.<llave>` con `leerToken`, y busca la contratación con un `left join eventos` que **no** filtra los eventos borrados (a diferencia de `link.ts:23`).
    *   **Si el link sirve**, revisa en este orden:
        1. la llave tiene que coincidir con la generación actual; si no, `link_no_sirve`;
        2. `vigente(fecha, fechaFin, hoy, DIAS_LINK_CLIENTE)`, con la fecha del evento, o la de la solicitud si no hay evento; si no hay ninguna fecha, no caduca. Si no está vigente, `link_no_sirve`;
        3. si el evento está cancelado o borrado: el `GET` devuelve `cliente_abrir` (con el aviso) y cualquier `POST` responde `evento_cancelado`, aunque la contratación esté cerrada (R12);
        4. si la contratación está cerrada, `link_no_sirve`.
    *   `GET ?t=` → `cliente_abrir`.
    *   `POST { t, accion, … }`, con estas acciones:
        *   `guardar`: solicitud de hasta 20 campos, cada texto de hasta 2,000 caracteres; intenciones de hasta 2,000; `acepta`;
        *   `enviar`;
        *   `aceptar_cotizacion { numero, huella }`;
        *   `firmar { numero, huella, nombre, en_nombre_de, trazo, dispositivo }`: `nombre` de 1 a 120 caracteres y `en_nombre_de` de 1 a 200.
    *   El `trazo` es una lista de líneas, cada una con puntos `[x, y]` entre 0 y 1. Lleva al menos 2 puntos y como máximo 3,000 en total, y mide 20 KB o menos.
    *   El `dispositivo` se guarda solo como huella, con `huella()`.
*   **Por qué:** es la única puerta del cliente, y revisa todo lo que llega.

#### 7. `supabase/functions/cliente/index.ts` (Crear)

*   **Qué:** una línea, igual que `link/index.ts`. Se despliega con `--no-verify-jwt`, como `link`.
*   **Por qué:** es lo que Supabase despliega. La lógica vive en `_shared` y se prueba en Node.

#### 8. `supabase/functions/_shared/lider.ts` (Modificar)

*   **Qué:** dos acciones en `manejarLinkLider`:
    *   `cliente { contratacionId }` → `{ url }`;
    *   `cliente-nuevo { contratacionId }`: sube `link_generacion` y devuelve el `{ url }` nuevo.

    Las dos revisan que quien pide sea del ministerio de esa contratación, y responden `cerrada` si la contratación está cerrada. La URL es `${urlManagement}/#/c/<id>.<llave>`.
*   **Por qué:** la app no conoce el secreto.

#### 9. `supabase/pruebas/cliente-funcion.test.ts` (Crear)

*   **Qué:** pruebas de `manejarCliente` y de las acciones nuevas de `link-lider`, con `dbPglite` y un `hoy` fijo. Revisan que:
    *   una llave de grupo no abra un link de cliente, ni al revés;
    *   el link viejo deje de servir después de `cliente-nuevo`;
    *   el link sirva a los 90 días del evento y caduque a los 91;
    *   una contratación cerrada antes de firmar responda `link_no_sirve`;
    *   con el evento cancelado, el `GET` muestre el aviso y lo mandado, y `firmar` responda `evento_cancelado`;
    *   se rechacen los trazos inválidos, los textos demasiado largos y los cuerpos que no son JSON;
    *   el recorrido completo funcione: guardar → enviar → mandar cotización (como el equipo) → aceptar → mandar contrato → firmar → evento confirmado.
*   **Por qué:** cubre la puerta pública.

#### 10. `app/package.json` (Modificar)

*   **Qué:** agrega `pdf-lib` 1.17.1.
*   **Por qué:** D1: el PDF se arma en el navegador con `pdf-lib` (ver "El PDF"). Se carga con `import()` solo al descargar.

#### 11. `app/src/contratacion.ts` (Crear)

*   **Qué:** la lógica pura, sin React y sin red.
    *   **Constantes:** `MONEDA = 'MXN'` y `NOMBRE_DOCUMENTO = 'Cotización'`.
    *   **Tipos:** los de "Formas de los datos", más `Ajustes`, `Tarifa`, `ClausulaContrato` y `Hecho`.
    *   **`PREGUNTAS`:** las preguntas del link, en orden. Cada una dice qué llave de `Solicitud` llena:
        *   quién contacta (nombre, cargo, teléfono);
        *   en nombre de quién;
        *   tipo de evento (solo etiqueta);
        *   fecha y fecha final;
        *   lugar y ciudad;
        *   ¿hay misa? (sí / no / no sé) y quién preside;
        *   tiempo total en el lugar;
        *   ¿el lugar tiene sonido para un grupo con instrumentos? (sí / no / no sé);
        *   quién cubre las comidas, el hospedaje y el transporte (el organizador / el ministerio / no sé);
        *   cuántos asistentes, más o menos;
        *   intenciones y peticiones;
        *   algo más.
    *   **`HECHOS`** *(0008 agrega el otro lado de cada tema: `sin_misa`, `*_ministerio`, `un_dia`; ver "Cláusulas por tema")*: `siempre`, `misa`, `hospedaje_organizador`, `vuelos_organizador`, `comidas_organizador`, `transporte_organizador`, `sonido_lugar`, `sonido_ministerio`, `varios_dias`, `anticipo` y `donativo`.
    *   **`hechosDe(evento, borrador)`:** calcula los hechos.
        *   Del evento: `varios_dias`, si tiene `fecha_fin`.
        *   Del borrador: todos los demás. `anticipo` es una cuota `al_firmar`.
        *   Nunca de la solicitud directamente ni del tipo de evento.
    *   **`borradorInicial(solicitud, ajustes)`:**
        *   quién cubre comidas, hospedaje y transporte: lo que contestó el cliente ("no sé" queda sin marcar); los vuelos empiezan sin marcar;
        *   misa y sonido: lo que contestó el cliente ("no sé" queda sin marcar);
        *   "qué incluye": el texto de los ajustes.
    *   **`sugerir(tarifa, personas, parteMinisterio, borrador) → { total } | { falta: personas }`:** la cuenta de "El precio sugerido", con los viáticos de los rubros que cubre el ministerio.
    *   **`cuotas(total, plan)`:** reparte en centavos, y la última cuota absorbe el redondeo.
    *   **`entregaDonativo(borrador)`:** una sola entrega, con o sin monto.
    *   **`clausulasQueAplican(clausulas, hechos, apagadas, aMano) → { clausula, razon }[]`:** una cláusula con varias condiciones aplica solo si se cumplen **todas**, como en Riders (`app-riders/app/src/model.ts:116`).
    *   **`llenar(texto, valores)`:** sustituye `{cliente}`, `{fecha}`, `{lugar}` y `{total}`, y deja intacta cualquier otra cosa entre llaves.
    *   **`prepararContrato(ajustes, borrador, clausulas, hechos)`:** el contrato preparado que se guarda en el borrador.
    *   **`armarCotizacion(…)` y `armarContrato(…) → Contenido`:** la cotización solo con sus llaves permitidas.
    *   **`lineasDe(contenido)`:** la lista única de líneas que dibujan `Documento.tsx` y `pdf.ts`.
    *   **`EJEMPLOS`:** cláusulas apagadas, cada una con "Revísalo con un abogado antes de usarlo" (P1) y sin frases como "ministerio ungido", "teología de la prosperidad" o "adoración poderosa" (las que TdD evita en su voz):
        *   repertorio;
        *   hospedaje del organizador;
        *   comidas;
        *   sonido del lugar;
        *   anticipo;
        *   cancelación del cliente;
        *   cancelación del ministerio;
        *   fuerza mayor;
        *   cambios;
        *   donativo.
*   **Por qué:** toda la lógica de los documentos vive en un archivo que usan la pantalla y el PDF.

#### 12. `app/src/contratacion.test.ts` (Crear)

*   **Qué:** revisa que:
    *   `sugerir` dé $74,800 con 10 personas a $6,800 más la parte del ministerio, y `{ falta: 11 }` cuando no hay fila para 11;
    *   los viáticos de los rubros que cubre el organizador no sumen;
    *   las `cuotas` sumen exacto con un total de 100,001 centavos y un plan 30/70;
    *   con donativo, la cotización diga "Donativo voluntario" o "Donativo sugerido", sin cuotas, y no se encienda `anticipo`;
    *   una boda sin misa no saque la cláusula de repertorio (si su condición es `misa`);
    *   una cláusula con dos condiciones no salga si solo se cumple una;
    *   `borradorInicial` copie lo que contestó el cliente y deje sin marcar el "no sé" y los vuelos;
    *   en `hechosDe` cuente lo que marcó el equipo y no lo que contestó el cliente (por ejemplo: sonido "no sé" → el equipo marca "del lugar" → aparece la cláusula de sonido del lugar);
    *   `varios_dias` salga de la `fecha_fin` del evento, aunque la solicitud diga otra cosa;
    *   la cotización no contenga ni el precio por persona ni el nombre de la tarifa;
    *   `llenar` deje intactas las variables que no conoce;
    *   cada hecho de `HECHOS` esté en la lista del SQL (lee `supabase/migrations/0006_contratacion.sql`).
*   **Por qué:** es la lógica nueva.

#### 13. `app/src/pdf.ts` (Crear)

*   **Qué:**
    *   **`paginasDe(doc) → Linea[][]`:** función pura que acomoda `lineasDe(doc.contenido)` en páginas, con el pie de cada una. Se prueba en Node, sin `<canvas>`.
    *   **`pdfDeDocumento(doc, marca) → Blob`:** `doc` trae `{ tipo, numero, huella, contenido, firma? }`.
        *   Carga `pdf-lib` con `import()`.
        *   Dibuja `paginasDe(doc)` en Helvetica.
        *   Cambia los caracteres que no puede dibujar por uno parecido (sin acento) o por "?".
        *   Dibuja la marca: logo, nombre y color del ministerio. Pasa el logo a PNG con un `<canvas>` antes de dibujarlo; si falla, sigue sin logo.
        *   Si el contrato está firmado, dibuja la firma a partir del trazo, con el nombre, "en nombre de", la fecha y la hora.
        *   Al pie de cada página: el tipo, el número de versión y la huella.
*   **Por qué:** D1. "Descargar todo" llega en el bloque 2.

#### 14. `app/src/pdf.test.ts` (Crear)

*   **Qué:** con un contrato firmado, revisa:
    *   que el texto de `paginasDe` sea igual a `lineasDe(contenido)`, en el mismo orden;
    *   que la huella esté al pie de cada página;
    *   que un nombre con emoji y con ñ no rompa `paginasDe` ni el cambio de caracteres.

    Lo que necesita `<canvas>` (el logo a PNG y el PDF completo) se revisa en el navegador (ver "Plan de verificación").
*   **Por qué:** es el riesgo de D1.

#### 15. `app/src/Documento.tsx` (Crear)

*   **Qué:** la hoja formal.
    *   Dibuja `lineasDe(contenido)` con la marca del ministerio.
    *   Si el contrato está firmado, muestra la firma (como SVG del trazo), el nombre, "en nombre de" y la fecha.
    *   No usa `dangerouslySetInnerHTML`.
*   **Por qué:** la usan la vista previa del equipo y el link del cliente.

#### 16. `app/src/Firma.tsx` (Crear)

*   **Qué:** el cuadro para firmar con el dedo o el mouse.
    *   Funciona con eventos de puntero sobre un `<canvas>`, con `touch-action: none`.
    *   Guarda los puntos de 0 a 1.
    *   Tiene "Borrar y volver a firmar" y la indicación "Firma dentro del cuadro".
    *   "Acepto" queda deshabilitado mientras no haya firma.
*   **Por qué:** Memo eligió la firma dibujada (alternativa T). Tiene que funcionar con el dedo a 375 px de ancho.

#### 17. `app/src/Preguntas.tsx` (Crear)

*   **Qué:** el formulario de `PREGUNTAS`, con las intenciones y la casilla de aceptación (con el link al aviso de privacidad, o sin link si el ministerio no tiene aviso). Lo usan dos pantallas:
    *   el cliente, en su link: la casilla dice "Acepto que el ministerio guarde estas intenciones para orar por ellas";
    *   el equipo, cuando llena la solicitud por el cliente (R6): la casilla dice "El cliente aceptó que guardemos sus intenciones".
*   **Por qué:** un solo formulario para los dos casos.

#### 18. `app/src/Cliente.tsx` (Crear)

*   **Qué:** la página `#/c/<token>`, sin cuenta, con los cuatro pasos y un indicador de en qué paso va y a quién le toca moverse:
    1. **Preguntas:** `Preguntas.tsx`. Se guardan solas al salir de cada campo, y llevan "Enviar" al final. El texto del repertorio va justo debajo de las intenciones. Si hay intenciones, "Enviar" pide marcar la casilla.
    2. **Espera:** "Recibimos tus respuestas. Te mandaremos la cotización por este mismo link" (R2).
    3. **Cotización:** el `Documento` y "Acepto la cotización".
    4. **Contrato:** el `Documento`, el nombre, "en nombre de", la `Firma` y "Acepto".

    Después de firmar: "Lo firmado", con "Descargar PDF". Con un documento nuevo pendiente (`firmado_con_cambio`), ese documento sale arriba con su botón, y debajo "Lo firmado".
    *   Con la respuesta `cambio` muestra "Esta propuesta cambió" y vuelve a cargar.
    *   Con `link_no_sirve` muestra "Este link ya no sirve. Pídele uno nuevo al ministerio".
    *   Con el evento cancelado muestra "Este evento se canceló" (la frase de la etapa 1), oculta los botones de aceptar y firmar, y deja "Lo firmado" si lo hay.
    *   Usa `idNavegador` de la etapa 1 (ver el punto 23) con el `id` del ministerio que trae `cliente_abrir`.
    *   Usa el idioma del teléfono, como la página del músico (`idiomaDelTelefono`).
*   **Por qué:** es lo que ve el cliente.

#### 19. `app/src/ContratacionEvento.tsx` (Crear)

*   **Qué:** la sección "Contratación" dentro del evento.
    *   **Solicitud:** las diferencias contra el evento, con "Pasar al evento" (sobre todo en R8), y las intenciones marcadas como "privado".
    *   **Quién cubre qué:** comidas, hospedaje, transporte y vuelos, que empiezan con lo que contestó el cliente.
    *   **Cotización:**
        *   **Con precio:** la tarifa, las personas, el sugerido (o "no hay precio para N") y el total final.
        *   **Con donativo:** el monto sugerido (opcional) y cuándo se entrega.
        *   **En los dos:** los viáticos por rubro, "qué incluye", el motivo, la vista previa y "Mandar cotización".
        *   **Después de mandar:** "Copiar link" y "Mandar por WhatsApp".
    *   **"Nuevo link"** (R11), con la confirmación "El link anterior dejará de servir" (`useConfirmar`, `ui.tsx:123`).
    *   **Contrato preparado:** se arma junto con la cotización. Muestra las cuotas (editables, con el plan del ministerio por omisión) y las cláusulas con su razón, que se pueden apagar, más la vista previa. "Mandar contrato" se activa cuando el cliente acepta la cotización.
    *   **Historial:** se arma ordenando por fecha lo que ya está guardado.
    *   Con `choque`, muestra "Alguien más mandó una cotización mientras la editabas" y "Ver la que se mandó" (R7).
*   **Por qué:** es el trabajo del equipo (R3, R4, R8 y R11).

#### 20. `app/src/AjustesContratacion.tsx` (Crear)

*   **Qué:** la pantalla "Ajustes › Contratación":
    *   el interruptor;
    *   el texto del IVA;
    *   el texto de "qué incluye" por omisión;
    *   el link al aviso de privacidad (opcional);
    *   el plan de pagos por omisión, con su suma a la vista;
    *   "Cobrar una parte para el ministerio", con su explicación;
    *   el texto del repertorio;
    *   las tarifas, en una tabla editable;
    *   las cláusulas, con "+ Usar este ejemplo" y su "cuándo aplica".
*   **Por qué:** es lo que cada ministerio configura una vez.

#### 21. `app/src/Tablero.tsx`, `app/src/Evento.tsx` y `app/src/App.tsx` (Modificar)

*   **Qué:**
    *   **Tablero:**
        *   la etiqueta del paso en cada evento con contratación;
        *   si la contratación está encendida: el botón "Nueva contratación" y la lista "Por contestar", con "Copiar link", "Mandar por WhatsApp" y "Llenar y marcar como contestada" (abre `Preguntas.tsx` para el equipo, R6).
    *   **Evento:** la entrada a `ContratacionEvento.tsx`, "Agregar contratación" (R8) y la etiqueta del paso. Se exporta `copiar()` (`Evento.tsx:179`) para que lo reuse `ContratacionEvento.tsx`.
    *   **App:** la ruta `#/c/…` hacia `Cliente`, sin cuenta, y una cuarta sección, "Ajustes" (`#/ajustes`), con su ícono y su color, como las otras tres (`App.tsx:117-121`). La ven el líder y los coordinadores.
*   **Por qué:** para llegar a las pantallas nuevas.

#### 22. `app/src/api.ts`, `api-supabase.ts`, `api-demo.ts` y `consultas.ts` (Modificar)

*   **Qué:**
    *   **`api.ts`:** estos métodos de `Api`, con sus tipos:
        *   `ajustesContratacion(m)`, `guardarAjustesContratacion(m, version, a)`;
        *   `tarifas(m)`, `guardarTarifa(m, id, version, t)`, `borrarTarifa(id)`;
        *   `clausulasContrato(m)`, `guardarClausula(m, id, version, c)`, `borrarClausula(id)`;
        *   `contrataciones(m)` (cada una con su paso), `contratacion(id)` (con sus documentos);
        *   `crearContratacion(m, eventoId, p)`, `guardarSolicitudEquipo(id, version, solicitud, intenciones, acepta)`, `marcarContestada(id)`, `pasarAlEvento(id, campos)`, `guardarBorrador(id, version, b)`, `emitirDocumento(id, tipo, numero, contenido)`;
        *   `linkCliente(id, nuevo)`;
        *   los del cliente: `clienteAbrir(t)`, `clienteGuardar(t, solicitud, intenciones, acepta)`, `clienteEnviar(t)`, `clienteAceptar(t, numero, huella)`, `clienteFirmar(t, numero, huella, firma)`.
    *   **`api-supabase.ts`:** `rpc(...)` para las funciones SQL; `funcion('link-lider', …)` (el ayudante que ya existe, `api-supabase.ts:18`) para `linkCliente`; y un ayudante como `link()` para la función `cliente`.
    *   **`api-demo.ts`:** llama directo a `manejarCliente`. Además, una demo que ya existe en el navegador recibe lo nuevo: si `to_regclass('public.contrataciones')` está vacío, corre `0006` y `seed-contratacion.sql` (hoy solo revisa `ministerios`, `api-demo.ts:23-28`).
    *   **`consultas.ts`:** las lecturas, con `paso_contratacion`.
*   **Por qué:** las pantallas solo conocen la interfaz, como en la etapa 1.

#### 23. `app/src/Musico.tsx`, `app/src/i18n.ts` y `app/src/mg.css` (Modificar)

*   **Qué:**
    *   **`Musico.tsx`:** exporta `idNavegador` (`Musico.tsx:26`), sin cambiar lo que hace.
    *   **`i18n.ts`:** cada texto nuevo va en español **y en inglés**; si falta el inglés, `tsc` falla (`i18n.ts:172`).
    *   **`mg.css`:** los estilos de los pasos, el cuadro de firma, la hoja formal y la tabla de tarifas. Botones de al menos 44 × 44 px. A 375 px de ancho nada se corta ni obliga a desplazarse de lado.
*   **Por qué:** son pantallas nuevas.

### Bloque 2 — Después de firmar

**Notas de la construcción (2026-12-02):**
*   `todoDelMinisterio(api, m)` es una función de `api.ts` que junta las lecturas de siempre, no un método más de `Api`: así no se repite en la demo y en Supabase.
*   `MinisterioFila` trae la `marca` del núcleo (`ministerios.marca`), para que la vista previa del equipo y "Descargar todo" salgan con el logo y el color, igual que lo que ve el cliente.
*   Un evento cuya contratación se cerró muestra otra vez "Agregar contratación" (R8 y R10), además de la contratación cerrada con su historial.
*   `notas_contratacion.md`: primero no se borró porque guardaba palabras de Memo que el brief no copiaba. Memo pidió pasarlas al brief ("Lo que dijo Memo, con sus palabras") y el archivo se borró el 2026-12-02.

#### 24. `supabase/migrations/0007_contratacion_despues.sql` (Crear)

*   **Tabla `pagos`:** `id uuid`, `contratacion_id` (`references contrataciones`, sin cascada), `monto bigint` (centavos), `recibido_el date`, `nota text`, `anotado_por uuid`, `anotado_en timestamptz` y `anulado boolean` (empieza en falso). Solo lectura para el equipo, con su regla por fila vía `ministerio_de_contratacion`. Mismos `revoke` y `grant` explícitos que en `0006`.
*   **Funciones:**
    *   **`anotar_pago(p_id, p jsonb)`:** solo con un contrato firmado.
    *   **`anular_pago(p_pago)`:** marca `anulado`; la fila se queda.
    *   **`cerrar_contratacion(p_id)`:** marca `cerrada_en`. Si hay un contrato firmado, responde `firmada` y no cierra.
    *   **`borrar_datos_cliente(p_id)`:** solo el líder, como `borrar_datos_persona` (`0003_reglas.sql:309`). Vacía `solicitud`, `intenciones`, `acepta_intenciones` y `cliente_contacto`.
    *   **`create or replace cliente_abrir`:** devuelve lo mismo que en el bloque 1 y, **solo cuando hay un contrato firmado**, agrega los **datos de hoy**:
        *   del evento: `fecha`, `fecha_fin`, `lugar` y `hora_llegada`;
        *   de la última fila de `evento_versiones` (la de mayor `numero`): su `numero`, `emitida_en` y solo `datos.evento.horarios` (sin `contactoDia` ni teléfonos). Si no hay versión emitida, van sin horarios del rider.
    *   **`anticipo_sin_anotar(c contrataciones) → boolean`:** verdadero cuando hay un contrato firmado, sus cuotas tienen una `al_firmar` y no hay ningún pago sin anular.
*   **Disparador `al_borrar_evento`** (después de actualizar `eventos.borrado_en` de vacío a una fecha): marca `cerrada_en` en su contratación abierta **solo si no tiene contrato firmado**. Con firma no hace nada: la función `cliente` ya trata el evento borrado como cancelado. No toca los documentos.
*   **Disparador `antes_de_borrar_ministerio`** (antes de borrar en `ministerios`; `security definer set search_path = public`, porque Riders borra como `authenticated` y no tiene permiso sobre `contrataciones`):
    *   si alguna contratación del ministerio tiene documentos, rechaza el borrado con `raise exception 'sin permiso: este ministerio ya mandó cotizaciones o contratos, y no se puede borrar' using errcode = '42501'`. Riders reconoce ese error como de permiso (`app-riders/app/src/nube.ts:117-121`): muestra el aviso y vuelve a cargar, y el ministerio regresa a la pantalla;
    *   si no, borra esas contrataciones y deja seguir;
    *   los ajustes, las tarifas y las cláusulas se van en cascada.
*   **Por qué:** es lo del bloque 2. No cambia `0006`, salvo `cliente_abrir`.

#### 25. `supabase/pruebas/contratacion-despues.test.ts` (Crear)

*   **Qué:** revisa que:
    *   sin contrato firmado no se pueda anotar un pago;
    *   al anular un pago, la fila se quede;
    *   `anticipo_sin_anotar` sea verdadero después de firmar con un plan 30/70, falso al anotar el pago, y falso con donativo;
    *   después de `cerrar_contratacion`, el link responda `link_no_sirve`;
    *   `cerrar_contratacion` no cierre una contratación firmada;
    *   al borrar el evento (`borrar_evento` de la etapa 1), una contratación sin firmar quede cerrada, y el link muestre "Este evento se canceló";
    *   al borrar el evento, una contratación firmada siga abierta, `cliente_abrir` traiga `evento_cancelado: true` y lo firmado, y firmar responda `evento_cancelado`;
    *   en los dos casos, los documentos se conserven;
    *   `borrar_datos_cliente` vacíe los datos, conserve los documentos y no lo pueda usar un coordinador;
    *   "Datos de hoy" no aparezca antes de firmar;
    *   después de firmar, "Datos de hoy" traiga los horarios, el número y la fecha de la última versión emitida del rider (no los de la copia de trabajo), y nunca nada de la comitiva (ni nombres ni cuántos van) ni `contactoDia`;
    *   con el evento pasado a `tentativo` por `guardar_evento` después de firmar, el paso siga en `firmado`;
    *   borrar el ministerio con `delete from ministerios` como Líder A (`como(db, LIDER_A)`, como hace Riders) falle con el código `42501` y el texto "sin permiso" si hay documentos, y funcione si ninguna contratación tiene documentos.
*   **Por qué:** revisan las reglas de los recorridos del bloque 2.

#### 26. `app/src/pdf.ts` (Modificar)

*   **Qué:** `pdfDeTodo(ministerio, docs[]) → Blob` (todos los documentos en un PDF, con el logo cargado una sola vez) y `datosDeTodo(…) → Blob` (el `.json` de "Descargar todo").
*   **Por qué:** R9.

#### 27. `app/src/Cliente.tsx`, `ContratacionEvento.tsx`, `AjustesContratacion.tsx` y `Tablero.tsx` (Modificar)

*   **Qué:**
    *   **`Cliente`:** agrega "Datos de hoy" debajo de "Lo firmado". Si hay un documento pendiente, sale arriba de los dos.
    *   **`Contratacion`:** los pagos (monto, fecha, nota, "Anular"), "Cerrar contratación" (solo antes de firmar) y "Borrar datos del cliente" (solo el líder).
    *   **`AjustesContratacion`:** "Descargar todo".
    *   **`Tablero`:** las marcas "Anticipo sin anotar" y "Tiene contrato firmado: confírmalo" (esta la calcula la pantalla: paso `firmado` o `firmado_con_cambio` y evento `tentativo`), y "Cerrar contratación" en "Por contestar".
*   **Por qué:** R5, R9 y R10.

#### 28. `app/src/api.ts`, `api-supabase.ts`, `api-demo.ts`, `consultas.ts` e `i18n.ts` (Modificar)

*   **Qué:**
    *   **`api.ts`:** `pagos(id)`, `anotarPago(id, p)`, `anularPago(pagoId)`, `cerrarContratacion(id)`, `borrarDatosCliente(id)` y `todoDelMinisterio(m)` (para "Descargar todo");
    *   **`api-demo.ts`:** si `to_regclass('public.pagos')` está vacío, corre `0007`;
    *   las lecturas y los textos (en español y en inglés) del bloque 2.
*   **Por qué:** igual que en el bloque 1.

### Cláusulas por tema (2026-12-02)

Memo: "¿qué tiene que ver el sonido es del lugar con el hospedaje?". Una revisión de 8 agentes propuso el cambio y Memo aprobó lo recomendado en las 9 decisiones.

*   **¿Cuándo sale?** Cada cláusula tiene un modo: *En todos los contratos* (`aplica = {siempre}`), *Solo cuando…* o *Yo la pongo en cada contrato* (`aplica = {}`, lo que trae una cláusula nueva). Se guarda igual que antes, en `aplica text[]`.
*   **Temas:** en "Solo cuando…" hay un renglón por tema con una sola respuesta, o "Da igual": Misa (hay / no hay), Sonido (del lugar / del ministerio), Comidas, Hospedaje, Transporte y Vuelos (organizador / ministerio), Pago (pago al firmar / donativo) y Días (un día / varios días). Entre temas, la regla sigue siendo "todas a la vez", y la frase lo dice. "Todas o cualquiera" va en la siguiente etapa.
*   **0008:** `hechos_contrato()` con el otro lado de cada tema, y `guardar_clausula` rechaza dos respuestas del mismo tema o `siempre` junto con otra. No limpia lo ya guardado: la app marca "Revisa: nunca sale".
*   **Días:** `varios_dias` solo si la fecha final es posterior a la inicial; `un_dia` si hay fecha y no; sin fecha, ninguno.
*   **Pago:** "hay pago al firmar" sale de las cuotas o, si todavía no hay total, del plan del ministerio.
*   **Sonido:** "el lugar no tiene sonido" ya no marca "del ministerio": queda por decidir, con lo que dijo el cliente a la vista.
*   **Vuelos:** se agrega "No aplica" (no da hecho y cuenta como decidido).
*   **En el evento:** "Lo que define el contrato" junta misa, sonido y quién cubre qué. Cada cláusula dice si sale (y por qué), si la quitaste ("Volver a automático"), si no sale (y por qué) o qué falta decidir. Las fijas se listan. Con cosas sin decidir, "Mandar contrato" pide confirmar. Con un contrato firmado se lee "Contrato firmado el…" y mandar otro pasa a botón secundario.
*   **Orden del contrato:** por tema (misa, sonido, comidas, hospedaje, transporte, vuelos, pago, días), luego las de siempre y luego las de a mano; dentro, por título.
*   **Errores corregidos:** el segundo "Usar este ejemplo" no reemplazaba al primero; el ejemplo "Cambios" chocaba con la fija (ahora "Cambios de fecha, lugar u horario"); los montos de las cuotas no se actualizaban al cambiar el total. Ajustes muestra la lista de un vistazo y abre una cláusula a la vez, con Cancelar.
*   **Siguiente etapa:** orden manual, "todas o cualquiera", variables nuevas, insertar variables con botones, más contraste en los botones de opción (el estilo es el de Riders) y llevar este modelo a las cláusulas de Riders.

### Lo que dice el contrato (2026-12-02, simplificación)

Memo: "se me sigue haciendo muy complicado el tema de las cláusulas". Reemplaza la pantalla de "¿Cuándo sale?" de la sección anterior; el modelo, los hechos y la migración 0008 se quedan.

*   **Ajustes › "Lo que dice el contrato":** ya no hay condiciones que armar. La página se lee como el contrato: "En todos los contratos", luego cada tema con sus dos respuestas ("Si hay misa", "Si no hay misa", "Si el organizador cubre el hospedaje"…) y al final "Las pongo yo en cada contrato". Cada cláusula se escribe debajo de la respuesta que la activa: **dónde la escribes es cuándo sale**. Editar es solo título y texto. Los ejemplos aparecen en su lugar ("+ Ejemplo: Hospedaje").
*   **Se guarda igual:** `aplica` = `{siempre}`, `{<hecho>}` o `{}` (`lugarDe` en `contratacion.ts`). Una cláusula vieja con dos condiciones se muestra bajo la primera por tema, con "también pide: …", y sigue funcionando. Crear cláusulas con dos condiciones pasa a la siguiente etapa.
*   **En el evento:** debajo de cada respuesta se lee "Agrega al contrato: …" o "Sin decidir. De esto depende: …". "El contrato lleva" lista lo que sale (con Quitar / Volver a automático) y las de "las pongo yo" como casillas. Las que no van quedan plegadas en "No van en este contrato (n)", con su porqué y "Ponerla".

### ¿Quién pone qué? (2026-12-02, migración 0009)

Memo: "como en Riders, existe una versión donde el ministerio lleva una parte y el proveedor/contratista lleva otra parte del audio/backline… debe de haber una forma más pedagógica… que le sirva a cualquier ministerio". Aprobado con "Sí, lo recomendado". Reemplaza la pantalla de la sección anterior.

*   **Una sola tabla, como en Riders.** Renglones: las cinco partes del sonido de Riders (Bocinas (PA), Consola, Micrófonos, Cajas directas, Backline), la logística (Comidas, Hospedaje, Transporte, Vuelos) y los que cada ministerio agregue (iluminación, pantalla de letras…). Cada renglón: Nosotros / Organizador / No aplica, con una nota opcional ("el organizador pone las bases de teclado").
*   **Ajustes › "¿Quién pone qué? (lo normal)":** lo que normalmente pone el ministerio; "Depende" = cada evento lo decide. Se guarda en `contratacion_ajustes.quien_pone` = `{ normal: {renglón: quién}, extra: [{id: 'x_…', nombre}] }` (validado por `quien_pone_valido`).
*   **En el evento, de dónde arranca cada renglón** (`completarCubre` en `contratacion.ts`): el sonido, del rider del evento (`evento_rider.datos.quienPone`: "lugar" → Organizador; **solo se lee, Riders no se toca**); la logística, de lo que contestó el cliente; y si no, de lo normal del ministerio. Lo que el borrador ya tiene no se toca. Todo se puede cambiar.
*   **El documento lo imprime solo:** `quien_pone = { organizador: [...], ministerio: [...] }` en la cotización y el contrato ("Pone el organizador: …" / "Pone el ministerio: …", con la nota entre paréntesis). "No aplica" y lo sin decidir no salen. Los documentos de antes (`cubre_cliente`) se siguen leyendo igual.
*   **Las cláusulas vuelven a ser solo texto.** Ajustes › "Texto del contrato" es una lista; cada cláusula tiene una línea **"Va en"**: todos los contratos / solo si hay misa / solo si hay anticipo / solo si es donativo / solo si la marco. Se guarda igual que antes (`aplica` = `{siempre}`, `{misa}`, `{anticipo}`, `{donativo}` o `{}`). Una cláusula de antes con otra condición (hospedaje, sonido, días…) se muestra "Como estaba: …", sigue funcionando y se cambia al elegir su "Va en". Las de sonido dejan de salir (el sonido va por partes en la tabla). Los ejemplos de Hospedaje, Comidas y Sonido del lugar se quitaron: ya los dice la tabla.
*   **El contrato se arma a la vista:** "Así va quedando el contrato" (abierto) se rehace con cada cambio de la tabla, el precio y las cláusulas. Va debajo de las cláusulas y no a un lado, porque la sección vive en la columna izquierda del evento, que es angosta.
*   **"Falta decidir"** incluye cada renglón sin marcar; mandar el contrato con pendientes pide confirmación.
*   **Siguiente etapa:** el Asistente para llenar "lo normal" la primera vez, y el mismo modelo en Riders.

### Entrega y documentos

#### 29. `DESPLIEGUE.md` (Crear)

*   **Qué:** cómo subir todo a Supabase: las migraciones `0006` y `0007`, la función `cliente` con `--no-verify-jwt`, y que no hay variables nuevas (reusa `LINK_SECRETO` y `URL_MANAGEMENT`).
*   **Cuándo:** Claudio lo crea en la entrega pendiente de la etapa 1 (el punto 5 de su plan, "Entrega"), ya con la contratación incluida. Si esa entrega todavía no pasó al terminar el bloque 1, lo crea aquí.
*   **Por qué:** quien despliega lo necesita.

#### 30. `PLAN.md` (Modificar) y `notas_contratacion.md` (Borrar)

*   **Qué:** el estado de la etapa 2 y sus dos bloques. Las notas de trabajo se borran, porque todo quedó en el brief y en este diseño.
*   **Por qué:** `PLAN.md` dice qué sigue.

#### Riders (`app-riders/`): sin cambios

*   **Qué:** no se toca ningún archivo.
*   **Comportamiento conocido:**
    *   borrar desde Riders un ministerio con documentos mandados falla: Riders muestra el aviso "sin permiso: …" y el ministerio vuelve a aparecer;
    *   firmar un contrato con el evento tentativo lo confirma y sube `eventos.version`. Si Riders o Management tienen ese evento abierto, su siguiente guardado da un choque y vuelven a cargar, como con cualquier cambio de otra persona.
*   **Por qué:** la regla de Memo de no tocar el código de Riders (objetivo 7).

### Plan de verificación

*   **Al terminar cada bloque:**
    *   en `supabase/`: `npm test` (las 38 pruebas de antes, más 1 que solo corre con el respaldo real, y las nuevas);
    *   en `app/`: `npx tsc --noEmit` y `npm test` (las 8 pruebas de antes y las nuevas);
    *   en `app-riders/app/`: `npx tsc --noEmit -p .` y `npx vitest run` (las 118 pruebas, sin tocarlas).
*   **En el navegador,** en modo demo: Claudio abre la app en el panel de navegador de Claude Code (`preview_start` con la configuración `management`, puerto 5179) y la recorre:
    *   **Bloque 1:** R1–R4, R6–R8, R11 y R12 (cancelar el evento) como Líder A y Coordinadora A, con el link del cliente en otra pestaña. A 375 px: firmar con el puntero, descargar el PDF y abrirlo (con logo). Revisar que la cotización no muestre la tarifa ni el desglose, que el Líder B no vea nada, y que una demo abierta antes reciba las tablas nuevas sin reiniciarla.
    *   **Bloque 2:** R5 con un cambio de fecha (contrato v2), R9, R10 (incluido borrar el evento) y "Anticipo sin anotar". El cambio de hora en "Datos de hoy" lo revisa la prueba automática, porque Management no emite versiones del rider.
*   **Lo que no se puede verificar aquí:**
    *   Supabase real y las funciones corriendo en Deno; se revisa al desplegar, con `DESPLIEGUE.md`;
    *   el valor legal de la firma (P1).

--------------------------------------------------------------------------------

*Hecho con EGM*
