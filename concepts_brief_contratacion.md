# Etapa 2 · Contratación

* **Autor:** Memo (Guillermo Vargas Reyes)
* **Fecha:** 2026-11-28
* **Estado:** brief cerrado con las 8 preguntas contestadas por Memo. Todavía no hay diseño ni código.
* **Viene de:** las notas del brainstorm (pasadas a "Lo que dijo Memo, con sus palabras" y borradas el 2026-12-02) y [revision/contratacion_brainstorm.md](revision/contratacion_brainstorm.md) (revisión Goldfish de 7 lentes).

## De qué se trata

- La app de management también sirve para **quien contrata al ministerio**: cotizar y contratar más fácil, y que todo quede por contrato.
- Es para **cualquier ministerio de música católica**, no solo el de Memo.

**El flujo:**

1. El cliente contacta al ministerio por cualquier medio.
2. El líder o un coordinador le manda **un link propio para esa contratación**. Puede llenar de antemano lo que ya sabe.
3. El cliente contesta preguntas claras sobre el evento. Mientras no termina, la solicitud está en una lista aparte, **"Por contestar"**.
4. Cuando termina de contestar, nace el **evento tentativo** en el tablero.
5. Por dentro, la app **sugiere un precio** con las tarifas del ministerio. El equipo decide cuántos van y pone el número final.
6. El equipo manda la **cotización formal**. Muestra un solo total, sin explicar cómo se calculó. El cliente la acepta en su link.
7. El equipo manda el **contrato**, que trae el total de la cotización aceptada. El cliente escribe su nombre y en nombre de quién firma, dibuja su firma con el dedo y toca "Acepto".
8. Al aceptar el contrato, el evento pasa a **confirmado**. De ahí sigue la etapa 1: comitiva, link al grupo y rider.
9. Los anticipos y pagos los revisa el equipo por dentro. No cambian el estado del evento.

## Análisis (lo que encontró la revisión y cómo quedó)

**No mezclar la contratación con lo que ya funciona:**

- **El evento conserva sus tres estados** (tentativo, confirmado y cancelado).
  - La contratación vive en sus propias tablas, colgadas del evento.
  - Una sola función pasa el evento a confirmado al aceptar el contrato, y solo si el evento sigue tentativo.
- **Lo que contesta el cliente se guarda como solicitud.** El equipo lo pasa al evento con un botón. Si el cliente cambiara la fecha directo, los músicos que ya confirmaron pasarían a "por reconfirmar" sin que nadie lo decida.
- **Las cláusulas del contrato van en su propia lista.**
  - Tienen la misma forma que las de Riders: título, texto y "cuándo aplica".
  - No pueden vivir en el mismo lugar que las de Riders, porque Riders reescribe ese bloque completo cada vez que guarda.
- **Cada versión de la cotización y del contrato se guarda completa y fija:** el texto ya armado, los montos, el plan de pagos, la firma y su huella.
  - No se borra en cascada.
  - Nunca se vuelve a armar desde las reglas del ministerio, porque esas cambian.

**Contradicciones resueltas:**

- **Cláusulas por tipo de evento contra D-020 de Riders**, donde el tipo es solo una etiqueta.
  - Las cláusulas se encienden con **hechos** que contesta el cliente: "¿hay misa?", "¿quién preside?", "¿hay hospedaje?".
  - Las tarifas también se eligen a mano, no se deducen del tipo.
- **"Nada se supone" contra "le sirve a cualquiera".**
  - Hay un catálogo de cláusulas de ejemplo que empiezan apagadas, con "+ Usar este ejemplo".
  - Lo que se enciende solo dice por qué: "aparece porque hay hospedaje".
- **Repertorio:**
  - El link pregunta por intenciones, peticiones y quién preside, nunca por canciones.
  - Justo debajo aparece el texto del ministerio: "lo llevamos a la oración, sin prometerlo, sujeto a la liturgia y a quien preside".
  - El contrato lo repite.
- **El precio que el cliente no ve:** las tarifas, cuántos van y la sugerencia viven solo en la vista interna. El link solo puede leer la cotización ya emitida, y eso lo garantiza el servidor.

**Riesgos que quedan a la vista (aceptados por Memo):**

- **Fecha apartada sin pago:**
  - Si el cliente firma y nunca paga el anticipo, el evento ya está confirmado y los músicos ya apartaron la fecha.
  - Lo resuelve el equipo a mano.
- **Sin revisión entre coordinadores:**
  - Un coordinador puede mandar una cotización equivocada sin que nadie la revise.
  - Para que se note, la app guarda quién mandó cada documento.
- **Firma sin valor legal fuerte:**
  - La firma dibujada no es firma electrónica avanzada.
  - Antes de usar contratos reales, conviene que un abogado revise los textos de ejemplo y el valor de la aceptación.

## Lo que entra y lo que va en la siguiente etapa

**Entra en esta etapa:**

1. **Solicitud y link:**
   - Un link por contratación, que se manda por WhatsApp o se copia.
   - Lista "Por contestar" para los links que el cliente no ha terminado.
   - El evento tentativo nace hasta que el cliente contesta todo.
2. **Preguntas al cliente** (hechos, en lenguaje simple, con "no sé" donde haga falta):
   - fecha y lugar;
   - si hay misa y quién preside;
   - tiempo total en el lugar;
   - sonido;
   - quién cubre comidas, hospedaje y transporte;
   - intenciones y peticiones.

   El cliente ve en qué paso va.
3. **Tarifas** (solo internas):
   - Cada ministerio guarda las suyas con nombre, por ejemplo "Concierto de un día" o "Retiro".
   - Cada una es una tabla de "cuántos van → precio por persona". Si no hay fila para ese número, la app no inventa: lo dice.
   - Opción **"Cobrar una parte para el ministerio"**: apagada al inicio y con su explicación (ahorros y reparación del equipo). Cuenta como una persona más.
4. **Viáticos:** una lista para que no se olvide nada (vuelos, hotel, gasolina, casetas, comidas, transporte local).
   - En cada uno se marca quién lo cubre.
   - Si lo cubre el ministerio, el equipo escribe el monto y se suma.
   - Si lo cubre el cliente, va sin monto y pasa al contrato como obligación suya.
5. **Precio sugerido y final:** el equipo elige la tarifa y cuántos van, y la app sugiere el total. El número final lo pone el equipo, con un motivo si cambia el sugerido.
6. **Cotización formal:**
   - Una hoja imprimible con la marca del ministerio: un solo total, fecha, lugar, qué incluye y qué cubre el cliente.
   - El cliente la acepta con un botón en su link.
   - Si pide cambios, sale una cotización nueva.
7. **Contrato:**
   - Lo que lleva: el total de la cotización aceptada, el alcance, una tabla de quién cubre qué, el plan de pagos, la cancelación, el repertorio y la liturgia, el rider como anexo y las cláusulas encendidas con su razón.
   - El plan de pagos lo tiene el ministerio por omisión y se cambia por evento (30/70, 50/50, todo antes o donativo).
   - Para aceptarlo, el cliente escribe su nombre y en nombre de quién firma, dibuja su firma con el dedo y toca "Acepto". La app guarda la fecha, la hora y la versión exacta.
   - El cliente descarga su contrato en PDF.
8. **Cambios después de firmar:**
   - Si cambia algo que está en el contrato, sale una versión nueva y el cliente la firma otra vez. Eso incluye la fecha, el lugar, el total, la duración o el alcance, quién cubre qué, el plan de pagos, la cancelación y las cláusulas.
   - Lo demás solo se avisa en el link: horarios de llegada y prueba, contacto del día, notas, rider, quiénes van y la hora del evento dentro del mismo día.
   - Mientras el cliente no firma la versión nueva, vale la anterior.
9. **Pagos:** el equipo anota lo que recibe (monto, fecha y nota). Es solo un registro interno. *(Revisión, 2026-11-28: ligar cada pago a su cuota pasa a la siguiente etapa, junto con el saldo; se agrega la marca "Anticipo sin anotar".)*
10. **Permisos:** el líder y los coordinadores pueden todo esto, con el permiso que ya existe. Los músicos no ven nada de dinero ni de contratación.
11. **Datos:**
    - El ministerio puede **descargar todo**, con los contratos en PDF. *(Revisión, 2026-11-28: borrar desde Management un ministerio con contratos pasa a la siguiente etapa; la base no deja borrar si hay algo enviado.)*
    - Si un cliente pide borrar sus datos, se borran sus respuestas e intenciones, y el contrato firmado se conserva como prueba (por confirmar con un abogado).
    - Las intenciones de oración solo las ven el líder y los coordinadores, y nunca salen en el rider.

**No se toca:**

- los estados del evento;
- los datos del ministerio y del rider que usa Riders;
- los links de la etapa 1;
- Riders: nada en esta etapa (Memo, 2026-11-28). Unir Riders con la contratación (quién cubre, avisos) queda para después.

Las migraciones nuevas solo agregan, a partir de la `0006`. La contratación empieza **apagada** en cada ministerio.

**Siguiente etapa (nada se descarta):**

- mandar la copia de datos por correo (pide un servicio de correo aparte);
- firma con más valor legal (código por correo, constancia NOM-151);
- saldo, recordatorios de pago y "el cliente avisa que ya pagó";
- cancelación por tramos con cálculo de la penalización;
- que el cliente proponga cambios o cancele desde su link;
- ficha de cliente que se reusa entre contrataciones;
- facturación;
- plantillas con más diseño;
- aviso cuando la comitiva confirmada quede por debajo del mínimo de una tarifa (propuesto, Memo no lo ha decidido).

## Alternativas que se pesaron

- **Agregar estados de contratación al evento:** rechazado, porque rompe la etapa 1 y Riders.
- **Que el cliente escriba directo en el evento o el rider:** rechazado, porque mueve a los músicos a "por reconfirmar" sin que nadie lo decida.
- **Cláusulas del contrato en la lista de Riders:** rechazado, porque Riders reescribe esa lista al guardar.
- **Compartir el código de Riders en el servidor:** rechazado, porque Supabase solo sube `supabase/functions/`. Se reusa el patrón, no el código.
- **Guardar la IP como prueba:** rechazado, porque choca con la regla de privacidad de la etapa 1.
- **Link fijo y público para cualquier cliente:** rechazado por Memo. El link se manda después del primer contacto.
- **Precio automático visible para el cliente:** rechazado por Memo. El precio lo pone el equipo.
- **Fórmula de precio (mínimo y máximo por persona con una cuenta en medio):** rechazada. Con números reales la cuenta daba totales raros, por ejemplo cobrar más con 10 personas que con 13. Se cambió por una tabla que llena el ministerio.
- **Que la app diga a cuántos se puede llevar según el precio:** rechazado por Memo. El equipo decide cuántos van y la app sugiere cuánto cobrar.
- **Desglosar el precio al cliente:** rechazado por Memo: "al cliente solo se le dice cuánto".
- **Un solo documento (cotización y contrato juntos):** rechazado por Memo. Son dos documentos.
- **Confirmar el evento al anotar el anticipo:** rechazado por Memo. Se confirma al firmar el contrato.
- **Dejar la calculadora para la siguiente etapa** (la propuso la revisión): rechazado. Entra la tabla de tarifas como borrador.
- **Que el evento tentativo nazca al mandar el link:** rechazado por Memo. Llenaría el tablero de eventos fantasma.

## Lo que dijo Memo, con sus palabras (2026-11-28)

Pasado de las notas del brainstorm, que se borraron el 2026-12-02. Las decisiones que salieron de aquí están en la sección siguiente.

- **Para qué:** que la app también le sirva a quien contrata, que cotizar y contratar sea más fácil y que todo quede por contrato: "es algo que nos hace mucha falta".
- **Cómo cotiza su ministerio** (es un ejemplo, no la regla; tiene que servirle a cualquier músico católico):
  - Por persona y escalonado: si van menos, cada persona cuesta un poco más.
  - Siempre incluye el transporte, y los vuelos si es fuera.
  - La comida casi siempre la pone el cliente.
  - Cambia si es retiro o concierto.
  - Kayros, evento de un día: si van los 13, unos 5,000 por persona; si van 8, el mínimo para ir como Kayros, unos 8,000 por persona. Memo corrigió que el ejemplo no estaba bien calculado: la diferencia según cuántos van es más grande. Por eso se dejó la fórmula y se usa una tabla.
  - Los viáticos van aparte. El equipo los calcula a mano porque son muy volátiles, y muchas veces el cliente paga vuelos y hotel directo.
  - Dirección: el líder decide cuántos van y la app sugiere cuánto cobrar. Nunca al revés: no le gustó que la app diga a cuántos puede llevar.
- **Parte del ministerio:** TdD cobra un integrante extra que es "el ministerio", para ahorros y para reparar lo que se descomponga del equipo que llevan. Lo sugiere a otros ministerios.
- **Repertorio:** "no son mariachi". Las canciones salen de un discernimiento en oración sobre el evento, y del lado del ministerio también hay humildad y obediencia. Va en el contrato.
- **Claridad desde el link:** comidas, alcance y si llevan sonido o no, todo claro desde las preguntas.
- **Pagos:** depende de cada ministerio y hasta de cada evento. En su caso, 30 % de anticipo y 70 % al terminar, o a veces mitad y mitad.
- **Aceptar el contrato:** pidió que la pantalla de aceptar esté bien diseñada.
- **Cambios después de firmar:** su respuesta fue "depende del cambio". Aprobó tal cual la propuesta de los dos lados (qué pide firma y qué solo se avisa) y el caso gris: la hora del evento dentro del mismo día no pide firma.
- **Copia de los datos:** quiere que se pueda mandar una copia de todos los datos, "por email o algo así, si fuera posible". La descarga entró; el correo va en la siguiente etapa.

**Lo que ya tenía Riders** (revisado en su `app/src/model.ts` el 2026-11-28):

- Las cláusulas tienen "cuándo aplica" con condiciones técnicas y de viaje, pero ninguna de contratación (anticipo, cancelación, comidas).
- En logística, el hospedaje y el avión dicen quién los cubre. Las comidas y el transporte terrestre no: solo la cantidad y si hay traslado.

## Decisiones de Memo (2026-11-28)

- **Link:** uno por cliente, que el equipo manda después del primer contacto.
- **Precio:**
  - El equipo pone el precio. La app solo sugiere con una tabla de tarifas, como borrador.
  - El equipo decide cuántos van.
  - Hay una parte opcional para el ministerio.
- **Lo que ve el cliente:** solo el total, sin desglose. Los viáticos se deciden en cada evento: a veces el cliente paga todo, a veces el ministerio los cotiza; los que cotiza el ministerio se suman al total (Memo, 2026-11-28).
- **Documentos:**
  - Son dos: primero la cotización y, cuando el cliente la acepta, el contrato.
  - Hay una presentación formal con la marca del ministerio.
- **Firma:**
  - El evento se confirma al aceptar el contrato. Los anticipos los revisa el equipo por dentro.
  - Para aceptar el contrato: nombre, "en nombre de", firma con el dedo y "Acepto".
- **Quién maneja la contratación:** el líder y los coordinadores, por igual.
- **Cambios después de firmar:** se vuelve a firmar si cambia algo que está en el contrato. Lo demás solo se avisa. La hora del mismo día solo se avisa.
- **Datos:**
  - Se puede sacar una copia de todos los datos: descarga ahora y correo en la siguiente etapa.
  - El contrato firmado se conserva como prueba.
- **Evento tentativo:** nace cuando el cliente contesta todas las preguntas.
- **Plan de pagos:** depende de cada ministerio y de cada evento.
- **Repertorio:** sale del discernimiento en oración, con humildad y obediencia, y el contrato lo dice.

*Nada de esto es asesoría legal.*

## Decisiones de Memo en la revisión del diseño (2026-11-28)

Las aprobó al decir "Aplicar todo" en los pasos 5, 6 y 7. El detalle está en [revision/contratacion/](revision/contratacion/README.md).

- **Cotización y contrato:** el contrato se prepara junto con la cotización y se manda con un toque. Una cotización nueva anula cualquier contrato sin firmar.
- **Lo que ve el cliente:**
  - el link muestra "Lo firmado" y "Datos de hoy";
  - "Datos de hoy" aparece solo con un contrato firmado y nunca lleva nombres de la comitiva ni teléfonos;
  - el rider lo comparte el ministerio por separado.
- **Evento cancelado:** el cliente no puede aceptar ni firmar y ve "Este evento se canceló". Si se reabre un evento con contrato firmado, queda tentativo y el equipo ve "Tiene contrato firmado: confírmalo".
- **Evento borrado:** su contratación se cierra sola, y lo firmado sigue para leer.
- **Cerrar:** después de firmar no se puede cerrar.
- **Hechos:** "hay misa" y "sonido" los decide el equipo, igual que quién cubre qué. "Varios días" sale del evento.
- **Intenciones:** si el cliente escribe intenciones, marca una casilla de aceptación con el link al aviso de privacidad del ministerio.
- **Pasan a la siguiente etapa:**
  - borrar desde Management un ministerio con contratos;
  - ligar pagos a cuotas, junto con el saldo;
  - las cláusulas con partes condicionales;
  - cambiar la moneda o el nombre del documento.
- **Se agrega la marca "Anticipo sin anotar".**
