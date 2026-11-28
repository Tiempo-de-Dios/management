# App del ministerio: eventos, comitiva y confirmación por link

* **Autor:** Memo Vargas
* **Fecha:** 2026-11-28

## Resumen

Una app web pública para cualquier ministerio de música. El origen son los ministerios de música católicos, pero el producto no se arma alrededor del ministerio del autor. En la v1, el líder y sus coordinadores ven en un solo lugar sus eventos, lo que necesita cada evento y quién va. El líder propone la comitiva y le manda a cada músico un link personal para confirmar o declinar, sin que el músico tenga que crear cuenta. El líder ve en todo momento quién confirmó, quién declinó y quién no ha contestado.

La cotización, el contrato, el link de contratación y los choques de fechas entre ministerios quedan para después, pero el diseño no debe cerrarles la puerta. Sigue abierta la pregunta de si esto es Riders con servidor y agenda, o una app aparte que comparte sus datos.

**Para quién es:** el líder de un ministerio y sus coordinadores, que hoy preguntan uno por uno por WhatsApp quién puede ir. También el músico que recibe el link.

**Qué gana el usuario:** saber sin perseguir a nadie quién va a cada evento, y que esa lista sea la misma que usa el rider.

**Cómo lo leyeron los revisores, en una frase:** la idea se sostiene, pero ni el modelo de Riders ni el borrador `PLAN.md` están listos para ella. Riders no guarda respuestas, no tiene una persona fuera de cada ministerio y guarda todo en el navegador. `PLAN.md` sigue armado alrededor de la contratación, que ya se dejó para después.

## Estado de los revisores

| Revisor (lente) | Estado |
| --- | --- |
| `egm-design` (arquitectura y diseño) | completado |
| `egm-codebase-details` (código de Riders y reuso) | completado |
| `egm-zoom-out` (simplicidad y alcance) | completado |
| `egm-comprehension` (lector nuevo) | completado |
| `egm-implementation-readiness` (listo para construir) | completado |
| `egm-structural` (estructura del plan) | completado |
| `egm-inventive-catalyst` (contradicciones) | completado |

Archivos que leyeron los revisores:
- `/Users/remoreyes/Desktop/Sol/proyectos/app-ministerio/PLAN.md`
- `/Users/remoreyes/Desktop/Sol/proyectos/app-riders/app/src/model.ts`, `store.ts`, `cuentas.ts`, `calc.ts`, `Ficha.tsx` y `App.tsx`
- `/Users/remoreyes/Desktop/Sol/proyectos/app-riders/DECISIONES.md`, solo D-085, D-088, D-093, D-095, D-097, D-103 y D-119

## Análisis

### 🔴 Bloqueante

**B1. `PLAN.md` describe otro producto**
*Lo levantaron las 7 lentes. Lo marcaron como bloqueante `implementation-readiness` y `structural`.*
- La columna del plan es Solicitud → Cotización → Contrato → Confirmado. La comitiva queda en el paso 5 y se le deja a Riders (PLAN.md, líneas 13-20). Las fases 1, 3, 4 y 5 hablan de cotización, contrato, firma y PDF. Ninguna habla de invitaciones, links personales ni estados de respuesta.
- El plan da por hecho Google Calendar ("Eventos Kayros") y Monday como base. Son herramientas del autor, no del producto.
- La P-01 ("¿para quién es?") sigue abierta, pero el autor ya la contestó: es para cualquier ministerio.
- La línea 24 dice que Riders "ya guarda la comitiva" y que la app nueva "parte de esos mismos datos". Hoy la comitiva es una lista sin estados y los datos viven en cada navegador, así que no hay nada compartido (`codebase-details`).
- **Recomendación:**
  - Reescribir el plan con esta columna: Evento → puestos que hay que cubrir → comitiva propuesta → invitación por link → respuesta → vista del líder.
  - Pasar cotización, contrato, solicitud y choques a una sección "Después".
  - Pasar P-01 a decisiones y P-02 a P-06 a "Después".
  - Ver en `structural` el orden propuesto para el documento.

**B2. Primero hay que decidir dónde viven los datos; si son una o dos apps puede esperar**
*Lo levantaron `design`, `codebase-details`, `comprehension`, `implementation-readiness`, `structural`, `inventive-catalyst` y `zoom-out`.*
- Hoy Riders guarda todo como **un solo documento JSON por usuario** en `localStorage` (store.ts:143-161). Si dos pestañas chocan, solo se puede elegir "esta o la otra" (store.ts:218-260). Si el líder, un coordinador y un músico guardan casi al mismo tiempo, el último borra lo de los demás (`design`, `codebase-details`).
- La fase 2 del plan decide "una o dos apps", pero la fase 3 ya dice "extender el `Evento` de Riders". Así se da por hecha la respuesta antes de hacer la pregunta (`structural`).
- Varias lentes llegan a lo mismo por caminos distintos: **una sola fuente de datos en un servidor**, guardada por registro (evento, persona, invitación) y no como un documento entero. Si al final se ve como una app o como dos, se decide después y se puede cambiar.
- `implementation-readiness` agrega que falta elegir servidor y base de datos, y poner un tope de costo al mes. Sugiere una plataforma ya hecha con base de datos, cuentas y hosting en un solo lugar, con plan gratis, y probar una restauración de respaldo antes de meter datos reales.
- `design` estima la carga: unas 20 personas y 50 eventos al año por ministerio. Con 1,000 ministerios son decenas de miles de registros y casi ninguna consulta por segundo. El costo lo mueve la forma de avisar al músico, no el servidor. Esto es una estimación, no una medida.
- **Hay desacuerdo sobre cuánto se sube al servidor.** Ver "Desacuerdos entre lentes".

**B3. El modelo no tiene dónde guardar la respuesta de cada persona**
*Lo levantaron `codebase-details` e `implementation-readiness` como bloqueante; `design` y `structural` como mayor.*
- `Participacion` (model.ts:174-193) solo dice quién va. No tiene estado ni fecha de respuesta. `quienesVan` (calc.ts:78-83) cuenta como que va a todo el que está en la lista. Si alguien declina y sigue ahí, sus canales salen en el rider.
- El equipo técnico vive aparte, en `logistica.equipo: string[]` (model.ts:328-329, D-103). Es una lista de ids sin lugar para guardar la respuesta.
- `VersionEmitida` guarda una copia de todo el `Evento`. Si la respuesta va dentro del evento, queda congelada en cada rider emitido (`implementation-readiness`).
- "Igual que la última vez" (App.tsx:493-511) clona todo el evento. Con estados, el evento nuevo nacería con gente "confirmada" que nunca contestó (`codebase-details`).
- Hay unos 20 usos directos de `participaciones` que no pasan por `quienesVan`: Evento.tsx, Guiado.tsx, Roster.tsx, App.tsx y Ficha.tsx.
- **Recomendación con consenso:** una entidad propia, la **Invitación**: una por persona y por evento, para músicos y equipo técnico por igual. Guarda el estado, el token, las fechas y un historial al que solo se le agregan cambios. La comitiva de Riders se calcula a partir de las invitaciones y no se guarda aparte. La Invitación vive fuera de `VersionEmitida`.

**B4. Hoy un músico no puede ser la misma persona en dos ministerios, y eso cierra la puerta a los choques**
*Lo levantaron `design`, `structural` e `inventive-catalyst` como bloqueante; `codebase-details`, `comprehension` e `implementation-readiness` como mayor. `zoom-out` no está de acuerdo (ver desacuerdos).*
- `Integrante` y `MiembroEquipo` viven solo dentro de `Ministerio.integrantes` (model.ts:339-345). El mismo bajista en dos ministerios son dos registros sin relación.
- El dolor 3 (fechas que chocan, y el músico decide) necesita saber que es la misma persona. Si la v1 copia el modelo de Riders, después habrá que juntar duplicados a mano.
- **Recomendación de la mayoría:** separar tres cosas.
  - **Persona:** global. El teléfono o el correo sirve como llave, aunque sea débil.
  - **Membresía:** la persona dentro de un ministerio, con su rol, sus partes y su ficha de Riders.
  - **Invitación:** la del punto B3.

  En la v1 nadie junta personas entre ministerios. Basta con que el modelo lo permita.
- **Privacidad (`inventive-catalyst`):** el ministerio A nunca ve los eventos de B. Un choque solo se le muestra al músico, sin exponer los datos del otro ministerio.

**B5. El link sin cuenta es una puerta pública**
> ⚠️ **Actualizado después de la revisión:** el token ya no es por invitación sino **por evento** (link del grupo), y el link personal tiene su propio token. Ver "Link por evento para el grupo" en Decisiones clave. Siguen vigentes de aquí: token aleatorio de 128 bits, solo el hash en el servidor, revocar, caducar, responder siempre con botón, mostrar lo mínimo, límite de intentos.

*Lo levantaron `implementation-readiness` como bloqueante; `design`, `zoom-out`, `inventive-catalyst`, `codebase-details` y `structural` como mayor.*
- `uid()` (model.ts:370-372) usa `Math.random` y la hora, con unos 10 caracteres. Sirve para ids, no para links secretos. Además los ids se repiten entre ministerios: `cl_N` y `cd_1` son fijos (store.ts:41, 109).
- Las vistas previas de WhatsApp abren el link solas. Si abrir el link contara como respuesta, el músico confirmaría sin tocar nada (`design`).
- Los links se reenvían a otras personas.
- **Lo que no se recorta (consenso):**
  - un token aleatorio de 128 bits o más, hecho con el generador seguro del sistema, uno por invitación y nunca el `integrante.id`;
  - en el servidor se guarda solo su hash;
  - el líder puede revocarlo y sacar uno nuevo, y caduca después del evento;
  - el músico responde siempre con un botón, nunca solo por abrir el link;
  - la página muestra lo mínimo: evento, fecha, lugar, hora de llegada y su papel, sin teléfonos de nadie más;
  - límite de intentos por IP.
- **Links reenviados:** se acepta que quien tenga el link puede contestar, como en Doodle. Se muestra "Contestó: Juan, el 3 de dic." y queda en el historial.
- `structural`: estas reglas son de producto y de modelo. Hoy el plan las deja hasta la fase 5 ("Técnica"), y tienen que pasar a las fases 2 y 3.
- `design` e `inventive-catalyst`: el mismo mecanismo (token → recurso → acción → caducidad) sirve después para "Pedir su ficha" (D-085), la cotización, el contrato y el link de contratación. Así se diseña una sola vez.

**B6. Cuentas del líder y de los coordinadores, y qué puede hacer cada uno**
*Lo levantaron `implementation-readiness` como bloqueante; `comprehension` como mayor; `structural` lo marca como pregunta que falta; `zoom-out` lo marca bloqueante para la v1, pero en sentido contrario (ver desacuerdos).*
- Hoy las cuentas de Riders son de mentira (D-093).
- El concepto no dice si el coordinador puede proponer la comitiva, mandar links o solo ver. Tampoco cuántos líderes puede tener un ministerio, ni quién invita a los coordinadores.
- **Propuesta de `implementation-readiness`:** usar un proveedor ya hecho (link mágico por correo o entrar con Google) y no hacer contraseñas propias. Dos roles: **líder**, que hace todo y nombra coordinadores, y **coordinador**, que ve y manda links pero no puede borrar el ministerio.

**B7. Palabras que hacen que dos personas construyan productos distintos**
> ⚠️ **Actualizado:** "link personal" ya no es el mecanismo principal; ver "Link por evento para el grupo".

*Lo levantó `comprehension` como bloqueante.*
- **"Comitiva" y "quién va":** en Riders, "¿Quiénes van?" es una casilla que marca el líder y nadie confirma. Aquí es una propuesta que espera respuesta.
  - Definición propuesta: "Comitiva = las personas que el líder propone para un evento, cada una con su estado. 'Quién va' = solo las que confirmaron."
  - Falta decidir si el rider usa solo a los confirmados o también a los propuestos (`codebase-details`).
- **"Link personal":** puede ser un link por persona y evento, o uno por persona donde ve todas sus invitaciones. El segundo ya parece una cuenta.
  - Propuesta: un link por persona y por evento.

### 🟡 Mayor

**M1. No están pensados los estados ni lo que pasa cuando algo cambia** (`comprehension`, `structural`, `design`, `inventive-catalyst`)
- Faltan respuestas para estos casos:
  - cambia la fecha, el lugar o el horario;
  - el líder saca a alguien que ya confirmó;
  - el músico cambia de opinión;
  - el evento se cancela;
  - hay que mandar el link otra vez;
  - existe o no una fecha límite;
  - en un evento de varios días (`fin`, D-088), alguien solo puede ir un día;
  - se puede contestar "tal vez" o dejar una nota.
- Propuesta (`design`, `comprehension`): guardar en la invitación la fecha y el lugar que la persona confirmó. Si el evento cambia, esa invitación pasa a "por reconfirmar". Quien sale de la comitiva ve en su link "ya no estás en este evento". El músico puede cambiar su respuesta hasta que el evento pase o el líder cierre la comitiva.
- Escribir los estados y las transiciones antes de cualquier maqueta (`structural`).

**M2. "No ha contestado" no es seguro si la app no manda el mensaje** (`design`, `comprehension`, `codebase-details`)
- Si el líder comparte el link desde su WhatsApp, la app no sabe si de verdad se mandó.
- Propuesta (`design`): mostrar estados honestos: "sin enviar" → "link compartido" → respuesta.
- "En todo momento" no tiene que ser tiempo real. Basta con ver el estado actual al abrir la app, sin avisos ni recordatorios en la v1 (`comprehension`).
- Para saber a quién insistirle: una lista de "sin respuesta" ordenada por la fecha del evento, con un botón para reenviar (`inventive-catalyst`, `codebase-details`).

**M3. Cómo le llega el link al músico** (`implementation-readiness` y `design` lo ven mayor; `zoom-out` e `inventive-catalyst` lo ven menor; todos recomiendan lo mismo)
- La API de WhatsApp Business cobra por conversación, pide plantillas aprobadas y verificar el negocio. Los SMS también cuestan.
- **Recomendación con consenso para la v1:**
  - un botón "Mandar por WhatsApp" que abre WhatsApp con el mensaje ya escrito (`wa.me`), que el líder todavía puede editar;
  - un botón "Copiar link" para cualquier otro canal.

  El servidor no manda mensajes, y el costo por mensaje es cero.
- Esto obliga a tener un contacto: hoy `Integrante` no tiene teléfono ni correo (model.ts:140-163). Solo `MiembroEquipo.telefono` lo tiene (model.ts:315). Hay que agregar un contacto opcional.

**M4. Ya existen herramientas que hacen parte de esto** (`zoom-out`; `design` lo plantea como "alternativa nula")
- Planning Center Services hace casi esto para equipos de alabanza: el líder programa a la gente y cada uno acepta o rechaza. Una encuesta de WhatsApp o un Google Form con el nombre ya puesto cubre lo más simple.
- Los revisores no revisaron esas apps en vivo. Lo que dicen de ellas es de memoria.
- **Lo que distingue al producto:** la confirmación vive junto al rider y la comitiva, con estado por persona, reconfirmación cuando algo cambia y privacidad entre ministerios. Si eso no se mantiene, la app compite con algo gratis o ya instalado.
- `zoom-out` propone un **paso 0 sin código**: 1 o 2 eventos reales con encuesta de WhatsApp o Google Form. Lo que falle se anota, y eso se vuelve la especificación.

**M5. "No cerrar la puerta" no se puede comprobar y deja entrar alcance de más** (`comprehension`, `zoom-out`, `inventive-catalyst`)
- La frase tal cual no se puede revisar. Además suele volverse campos y pantallas vacías que luego hay que mantener. Riders juntó más de 120 decisiones en pocos días.
- **Propuesta:** escribir solo estas puertas y nada más.
  1. Ids estables y globales para evento y persona.
  2. La respuesta como registro propio: persona + evento + estado.
  3. Fechas como fechas reales con zona horaria, no como texto (ver m1).
  4. Un campo opcional de organizador o cliente en el evento, en lugar del texto libre `contactoDia` (`design`).
  5. Un solo mecanismo de link con token (B5).

  Cero campos de cotización, contrato o choques en la v1.

**M6. "Evento" y "lo que necesita" no están definidos** (`comprehension`, `structural`, `inventive-catalyst`)
- En Riders, el evento es un objeto técnico grande (plot, `pro`, versiones, `quienPone`). Aquí parece una fecha en la agenda. Muchos eventos no nacen de una contratación, por ejemplo una misa o un evento propio (`inventive-catalyst`).
- Definición propuesta: "Evento = un compromiso con fecha o fechas, lugar y horarios. Su estado es tentativo, confirmado o cancelado. El rider es opcional."
- "Lo que necesita cada uno" puede leerse como lo que necesita cada evento o lo que necesita cada persona. Además ya existe `Necesidad` en Riders, que quiere decir bases, sillas y contactos.
- Propuesta: llamarlos **puestos**, es decir, instrumento o función y cuántos hacen falta. Así se puede ver "falta un bajista".

**M7. Atar la gestión al `Evento` técnico de Riders** (`structural`, `inventive-catalyst`, `design`)
- Si la gestión extiende el `Evento` completo, cada cambio del rider afecta a la gestión, y `migrar()` tiene que cuidar a las dos.
- Propuesta: un núcleo chico con Ministerio, Persona, Membresía, Evento base (id, fechas, lugar, estado) e Invitación. Lo técnico del rider se cuelga del evento como una "faceta". Puede seguir siendo un bloque JSON, porque lo edita una persona a la vez (`design`). Después la contratación se agrega como otra faceta.

**M8. Pasar los datos que ya existen en Riders** (`implementation-readiness`, `design`, `codebase-details`, `inventive-catalyst`)
- Los datos viven en `riders-v0:u:<id>` con `version: 1`. D-097 mostró que dos navegadores pueden tener datos distintos.
- Los ids `cl_N` y `cd_1` se repiten en cada ministerio y van a chocar en un servidor compartido.
- Propuesta:
  - importar una sola vez por ministerio desde el respaldo JSON que ya existe, usando `valido()`, `migrar()` y `leerRespaldo()`;
  - volver a sacar los ids al importar, o usar `ministerio_id + id` como llave;
  - nunca borrar los datos del navegador;
  - si la importación sale mal, se borra en el servidor y se vuelve a intentar;
  - las imágenes, como el logo (D-119), fuera del JSON.

  Esto puede ir después de la primera versión que se ve en pantalla, pero antes de usar datos reales.

**M9. Teléfonos de personas que no tienen cuenta** (`implementation-readiness`, `design`)
- Es un producto público que guarda teléfonos de terceros, y en México aplica la LFPDPPP.
- Propuesta:
  - el contacto es opcional y solo lo ven el líder y los coordinadores de ese ministerio;
  - no se comparte entre ministerios en la v1;
  - borrar a una persona borra su contacto;
  - en la página del link, una opción de "no quiero recibir más";
  - un aviso de privacidad corto antes de publicar.

**M10. "Pedir su ficha" es una maqueta: solo se puede reusar la pantalla** (`codebase-details`)
- Ficha.tsx:510 tiene escrito a mano `https://riders.tiempodedios.mx/ficha/${id}`. Es el dominio de TdD, en un producto público. Además usa una ruta normal, cuando la app usa `#/ficha/<id>` (App.tsx:46, 54).
- App.tsx:204 busca al integrante solo en el navegador del líder.
- `LlenaTuFicha` escribe directo en el `Integrante`. Si se reusa tal cual, el músico podría cambiar cualquier dato sin que nadie lo revise.
- Propuesta: reusar solo la ventana de copiar link y la página sin barra lateral. La página del músico solo puede escribir su respuesta a esa invitación. El dominio sale de la configuración.

**M11. No hay criterios de aceptación ni forma de medir si funcionó** (`implementation-readiness`). Criterios propuestos, para que el autor los apruebe:
1. El líder crea un evento, propone 8 personas y manda los 8 links en menos de 3 minutos.
2. El músico abre el link en su teléfono sin cuenta y contesta en 2 toques o menos. El líder ve el cambio al recargar.
3. Un link revocado o caducado dice "Este link ya no sirve" y no cambia nada.
4. Un token inventado o con un carácter cambiado no da acceso. Esto lleva una prueba automática.
5. Un coordinador ve los estados pero no puede borrar el ministerio.
6. Un ministerio importado desde su respaldo muestra los mismos integrantes y eventos que en Riders.
7. **Éxito:** en 2 eventos reales, el líder no tuvo que preguntar uno por uno, y al menos el 80% contestó por el link.

### 🟢 Menor

- **m1. Fechas en texto** (`design`): `fecha`, `fin` y `horarios` son texto libre. Para los choques de después hacen falta fecha y hora reales con la zona horaria del lugar. Es poco trabajo si se hace ahora.
- **m2. `Integrante.invitado`** (`codebase-details`): ahí quiere decir "voz invitada", no "le mandamos una invitación". En el modelo nuevo conviene usar otra palabra para la entidad, por ejemplo `invitacion` o `convocatoria`.
- **m3. Palabras de casa** (`comprehension`): para un público general, "ministerio" y "comitiva" pueden no ser claras. Conviene definirlas en la bienvenida.
- **m4. Gente que no es del ministerio** (`comprehension`): falta decir si se le puede mandar link a alguien que no está en la lista, y cómo se agrega.
- **m5. Idioma de la página del músico** (`comprehension`): Riders maneja español e inglés, y no se dice en qué idioma ve el link el músico.
- **m6. Abuso** (`implementation-readiness`): para la v1 basta con límite de intentos en el link y en el inicio de sesión, y un límite de ministerios por cuenta.
- **m7. La investigación de la fase 1 busca lo de antes** (`structural`): busca booking, cotización y firma. Hay que buscar apps que arman equipos y piden aceptar o declinar, como Planning Center Services. La primera pregunta al autor debe ser "cómo armas hoy la comitiva".
- **m8. Registro de errores** (`codebase-details`): registrar los errores del servidor por token, sin datos personales.

### Desacuerdos entre lentes (los decide el autor)

1. **¿Persona global desde la v1?**
   - **Sí:** `design`, `structural`, `inventive-catalyst`, `codebase-details`, `comprehension` e `implementation-readiness`. Sin ella, los choques de después obligan a juntar duplicados a mano.
   - **No:** `zoom-out`. Para identificar al músico entre ministerios hace falta una cuenta o un teléfono verificado, y eso mete cuentas "por la puerta trasera". Hoy el músico ya resuelve sus choques solo. En la v1 el músico sería un registro dentro de cada ministerio más un link, y la identidad entre ministerios quedaría como pregunta abierta.
   - **Punto medio que proponen varias lentes:** que exista un `personaId` aparte, pero que en la v1 nadie lo junte entre ministerios.
2. **¿Cuentas y coordinadores en la v1?**
   - **Sí:** `implementation-readiness`, `inventive-catalyst` y `design`. Cuentas solo para el líder y los coordinadores, con un proveedor ya hecho.
   - **No:** `zoom-out`. Las cuentas, los roles y separar datos de varios ministerios son "el 80% del trabajo y no prueban el dolor". Propone que los coordinadores esperen o que vean un link de solo lectura.
   - `zoom-out` reconoce el riesgo de su propia propuesta: un token secreto de líder sin cuenta se pierde si el líder borra su navegador. Sirve para probar la idea, no para un producto público.
3. **¿Cuánto se sube al servidor?**
   - **Todo:** la mayoría. Ministerio, personas, eventos e invitaciones en el servidor, y Riders deja de ser solo local.
   - **Solo las respuestas:** `zoom-out`. Una sola tabla `respuestas` en el servidor, y todo lo demás en el navegador, como hoy.
4. **¿Sirve como señal que el músico abrió el link?**
   - **Sí:** `inventive-catalyst` y `codebase-details` proponen guardar "lo vio y no contestó".
   - **No:** `design` advierte que las vistas previas de WhatsApp abren el link solas, así que esa señal no es confiable.

### Contradicciones de fondo y resultado ideal (`inventive-catalyst`, con aportes de `design`)

- **Sin cuenta, pero con una respuesta que se pueda atribuir.** Se resuelve con un link de capacidad: el link es la identidad, y queda un historial de cambios con el canal ("por link" o "lo marcó el líder") y la hora. Más adelante, el músico puede hacer una cuenta opcional que "reclama" sus links por su contacto, sin migrar nada.
- **El ministerio es dueño de su gente, pero el músico es compartido y decide él.** Se resuelve separando Persona, Membresía e Invitación. La disponibilidad es del músico; cada ministerio solo es dueño de su invitación. Detectar un choque se vuelve una sola consulta: "invitaciones confirmadas de esta persona en esta fecha".
- **Riders solo en el navegador, pero los links necesitan servidor.** Aquí no hay contradicción que resolver. Que el líder y los coordinadores vean lo mismo "en un solo lugar" ya obliga a tener datos compartidos. El servidor viene de ese requisito, no de los links. Las cuentas solo las necesitan el líder y los coordinadores.
- **Una app o dos.** Se decide por la interfaz, no por los datos. Con un solo servidor y un solo modelo, la pregunta deja de bloquear y se puede cambiar después.
- **Perseguir a quien no contesta, sin sistema de avisos.** La app no manda nada. Arma el mensaje y una lista de pendientes, y el líder envía desde su teléfono.
- **Etapas en fila contra eventos que no nacen de una contratación.** El evento es la columna. Solicitud, cotización y contrato son facetas opcionales, no estados obligatorios.

**Resultado ideal:** el músico recibe un WhatsApp, toca el link y ve la fecha, el lugar y su papel sin crear cuenta. Toca "Voy" o "No puedo". El líder y los coordinadores ven el estado. Si cambia la fecha, se pide reconfirmar solo a quien hace falta. La misma persona sirve para el rider, y después para los choques, la cotización y el contrato, sin volver a capturar nada. El costo por mensaje es cero.

## Objetivos vs. No-objetivos

* **Objetivos de la v1:**
  - El líder y los coordinadores ven sus eventos en un solo lugar.
  - Cada evento tiene sus puestos que hay que cubrir. El nombre está por confirmar, ver M6.
  - El líder propone la comitiva, músicos y equipo técnico, para cada evento.
  - Un link por evento para el grupo de WhatsApp: cada quien toca su nombre y confirma o declina, sin cuenta. Link personal opcional para quien no está en el grupo.
  - Un estado visible por persona: sin contestar, confirmó, declinó o por reconfirmar (ver Pregunta 5). "Link enviado al grupo" es estado del evento, no de cada persona.
  - Que el modelo no cierre las puertas concretas que lista M5.
* **No-objetivos de la v1:**
  - Cotización, contrato, link de contratación y pagos (decisión del autor).
  - Detectar o resolver choques entre ministerios (decisión del autor; solo se deja la puerta abierta).
  - Usar Monday o Google Calendar como base del producto (decisión del autor).
  - Mandar mensajes desde el servidor, sea WhatsApp Business, SMS, correo automático o notificaciones (recomendación con consenso, por aprobar).
  - Avisos y recordatorios automáticos (propuesta de `comprehension` y `zoom-out`, por aprobar).
  - Sincronizar en automático el `localStorage` de Riders con el servidor (lo rechazan los revisores, por aprobar).

## Alternativas consideradas

| Alternativa | Estado | Razón |
| --- | --- | --- |
| Hacerla solo para el ministerio del autor | Rechazada por el autor | Es un producto público para cualquier ministerio de música. |
| V1 armada alrededor de solicitud → cotización → contrato (como en `PLAN.md`) | Rechazada por el autor | La prioridad de la v1 es organizar eventos y comitiva. Lo comercial va después. |
| Google Calendar y Monday como base | Rechazada por el autor | Son herramientas de su organización, no supuestos del producto. |
| Que el líder solo marque quién va, sin confirmación (como hoy en Riders) | Rechazada por el autor | El autor eligió una combinación: el líder decide y cada músico confirma o declina por link. |
| App aparte que copia o sincroniza el `localStorage` de Riders | Pesada por los revisores; sin decisión del autor | Quedan dos fuentes de verdad que se separan (`design`, `implementation-readiness`, `comprehension`). |
| A. Riders con servidor, una app con dos secciones | Abierta | Es la más simple (`design`, `zoom-out`). |
| B. Dos interfaces con un mismo servidor y un mismo modelo | Abierta | Sirve si las audiencias son muy distintas (`design`, `inventive-catalyst`). |
| Servidor mínimo: solo una tabla de respuestas y un token secreto de líder, sin cuentas | Abierta | Propuesta de `zoom-out` para probar la idea. Riesgo: el líder pierde el acceso si borra su navegador. |
| No construir todavía: encuesta de WhatsApp, Google Form o Planning Center Services | Abierta | `zoom-out` propone un paso 0 con 1 o 2 eventos reales. Lo que falle se vuelve la especificación. |
| Mandar mensajes desde la app (API de WhatsApp Business o SMS) | Pesada por los revisores; sin decisión del autor | Cobra por conversación, pide plantillas aprobadas y verificar el negocio (`design`, `implementation-readiness`). |
| Usar `integrante.id` como el link del músico | Pesada por los revisores; sin decisión del autor | Es fijo, se puede adivinar, sale en los respaldos y no se puede revocar (`codebase-details`, `design`). |

## Decisiones clave y siguientes pasos

**Decidido por el autor (antes de la revisión):**
- Es un producto público para cualquier ministerio de música.
- La v1 es la gestión del líder y los coordinadores: eventos, lo que necesita cada uno y quién va.
- El líder propone la comitiva y cada músico confirma o declina con un link personal, sin cuenta.
- Cotización, contrato, link de contratación y choques entre ministerios van después, sin cerrarles la puerta.
- Monday y Google Calendar no son supuestos del producto.

**Decidido por el autor (después de la revisión):**
- 2026-11-28 · **Pregunta 1:** en la v1 se sube **todo el ministerio** al servidor (ministerio, personas, eventos e invitaciones), no solo las respuestas. Se descarta el servidor mínimo de `zoom-out`.
- 2026-11-28 · **Pregunta 2:** existe una **Persona** aparte del ministerio desde la v1 (Persona → Membresía → Invitación). En la v1 nadie junta personas entre ministerios; el modelo solo lo permite.
- 2026-11-28 · **Pregunta 3:** cuentas reales solo para líder y coordinadores, con link mágico al correo o Google (sin contraseñas propias). **Líder:** todo, incluido manejar coordinadores y borrar el ministerio. **Coordinador:** ve todo, crea y edita eventos, arma la comitiva y manda links; no borra el ministerio ni maneja coordinadores. Los músicos no tienen cuenta. Quedan para después: varios líderes por ministerio y permisos finos.
- 2026-11-28 · **Pregunta 4:** en el rider salen **solo los que confirmaron**. Quien no ha contestado o declinó no sale (hoy Riders cuenta a todos los de la lista). Si alguien confirma por otro canal, el líder lo puede marcar y queda en el historial como "lo marcó el líder".
- 2026-11-28 · **Pregunta 5:** cambios después de confirmar:
  - si cambia la fecha, el lugar o la hora de llegada, los confirmados pasan a *por reconfirmar*, su link muestra qué cambió y **siguen en el rider** mientras reconfirman;
  - otros cambios no piden reconfirmar;
  - el músico puede cambiar su respuesta desde su link hasta que pase el evento, y queda en el historial;
  - a quien sacan de la comitiva, su link le dice "Ya no estás en este evento";
  - si el evento se cancela, todos los links dicen "Este evento se canceló";
  - no hay "tal vez";
  - nota opcional del músico junto con su respuesta.
  - Quedan para después: fecha límite para contestar y "solo puedo un día" en eventos de varios días.
- 2026-11-28 · **Link por evento para el grupo** (lo propuso el autor; **reemplaza** "un link por persona y por evento" de B5 y B7):
  - **Un link por evento** que se manda una vez al grupo de WhatsApp. La persona toca su nombre y contesta "Voy" / "No puedo", con nota opcional.
  - **Qué muestra:** solo los nombres de la comitiva propuesta (nombre de pila e instrumento), sin teléfonos.
  - **El teléfono recuerda quién eres** para los links de ese ministerio. Contestar por otro requiere tocar "¿No eres Juan?".
  - **El historial guarda desde qué teléfono se contestó.** Si cambia, hay un aviso discreto para el líder que no bloquea.
  - **El link personal** es el mismo link con el nombre ya elegido (invitados fuera del grupo, insistir en privado). Es un solo mecanismo.
  - **Si se filtra,** el líder saca uno nuevo y el anterior deja de servir. Caduca después del evento.
  - **Riesgo aceptado:** en un grupo de confianza, alguien puede contestar por otro, como en Doodle.
  - **Descartado:** un link permanente del ministerio. Cada evento igual necesita su aviso al grupo, y ese link expondría todos los eventos.
  - **Revisión Goldfish corta (2026-11-28, lentes design, implementation-readiness e inventive-catalyst; las 3 completaron).** Ninguna decisión cerrada queda imposible. Correcciones aplicadas (técnicas, con consenso o con la opción más segura):
    - **"Teléfono" es en realidad "dispositivo":** una cookie que pone el servidor (HttpOnly, SameSite=Lax, id aleatorio de 128 bits, 1 año), **una por ministerio**. Recuerda la Membresía, nunca el `personaId`, para que dos ministerios no puedan ligar a la misma persona. No se usan IP, user-agent ni huella del aparato.
    - **Aviso al líder** solo cuando un dispositivo que ya está ligado a otra persona contesta, o cuando se usa "¿No eres Juan?". Un dispositivo nuevo (cookies borradas, navegador de WhatsApp) no dispara aviso. El texto dice "contestó desde otro dispositivo", no "alguien más".
    - **Contestar por otro** queda marcado "contestó otro" para el líder, y Juan lo ve la próxima vez que abra el link. Gana la última respuesta.
    - **El link personal tiene su propio token** por invitación (solo el hash) y abre la misma página. Así, regenerar el link del grupo no tumba los links personales.
    - **El líder y el coordinador** pueden regenerar el link del grupo.
    - **Página del grupo:** solo nombres (nombre de pila + inicial del apellido si se repite) e instrumento, o la función para el equipo técnico. **Las notas solo las ven el líder y los coordinadores.**
    - **Quien está en el grupo pero no en la comitiva** ve "No estás en la comitiva de este evento". A quien sacaron de la comitiva le sale "Ya no estás en este evento".
    - **Vista previa de WhatsApp** genérica (ministerio, evento y fecha), sin nombres. Abrir la página no escribe nada.
    - **Límite de intentos** solo para tokens inválidos (el grupo suele estar en la misma red). La IP no se guarda en el historial.
    - **Caducidad:** el día siguiente a `fin`, en la zona horaria del lugar. Por eso **m1 (fechas reales con zona horaria) es obligatorio en la v1**.
    - **Mensajes:** "Este link ya no sirve" si el link fue revocado o caducó; "Este evento se canceló" si se canceló el evento.
    - **"No quiero recibir más" (M9)** solo en el link personal.
    - **Decidido por el autor (2026-11-28):** la página del grupo muestra **solo nombres**, sin quién ya confirmó o declinó.
    - **Riesgo aceptado, por escrito:** el link vale lo que vale la confianza del grupo de WhatsApp. Cualquiera ahí puede contestar por otro; lo frena el aviso al líder, no lo impide.
- 2026-11-28 · **Pregunta 6:** **no** se hace la prueba sin código (Google Form o encuesta de WhatsApp). Se sigue directo al diseño.
- 2026-11-28 · **Durante el draft:** "lo que necesita cada evento" son tres cosas: puestos opcionales ("Falta: bajo"), el rider con solo confirmados y una lista de pendientes que empieza vacía. Ver `design_draft.md`.
- 2026-11-28 · **Durante el draft:** el evento puede estar tentativo, confirmado o cancelado. "Tentativo" solo lo ven el líder y los coordinadores; el músico solo contesta Voy / No puedo.
- 2026-11-28 · **Durante el draft:** dos apps (Riders y Management) con el mismo servidor, la misma cuenta y los mismos datos.
- 2026-11-28 · **Durante el draft:** el servidor es el Supabase de la organización. El código se hace aquí y se entrega listo para que otra persona lo suba.
- 2026-11-28 · **Aclaración del autor:** la contratación **no se corta**: es la segunda etapa de la misma app Management, con su propio diseño. "Después" = orden de construcción.
- 2026-11-28 · **Cotejo del draft:** se quedan las tres diferencias del draft (Persona sin contacto, archivar + borrar a petición, participaciones técnicas en Riders). Ver `design_draft.md`.
- 2026-11-28 · **Avisos en vez de cambios automáticos en el rider** (decisión del autor, en la revisión; **reemplaza la Pregunta 4 y el criterio 3**):
  - El rider de Riders conserva su propia lista "¿Quiénes van?", que maneja el líder. Una respuesta en Management **nunca** agrega ni quita a nadie del rider por su cuenta.
  - **Riders avisa** arriba del evento: "Juan declinó en Management y sigue en el rider" con [Quitar del rider], y "Ana confirmó y no está en el rider" con [Agregar]. Igual para el equipo técnico.
  - **Management** marca el evento con "El rider no coincide con la comitiva" mientras haya avisos sin atender.
  - **Nuevo criterio 3:** si alguien declina o confirma y el rider no coincide, el líder ve el aviso con un botón para corregirlo en un toque.
  - **Riesgo aceptado:** si el líder no atiende el aviso, el rider sigue con alguien que dijo "No puedo".
- 2026-11-28 · **Sin cookie en la v1** (decisión del autor, en la revisión): id del navegador en `localStorage`, mandado con cada respuesta. Se quita el dominio propio (P9). Además, por la revisión: el link se calcula con un secreto (se puede volver a mostrar y reenviar) en vez de guardar solo su huella.
- 2026-11-28 · **Etapa 7 de la revisión (crítica, ronda 1):** el autor aprobó aplicar todas las correcciones (ver `revision/critic_report.md`). Queda pendiente del autor P13: Riders sin internet.
- 2026-11-28 · **Etapa 7, ronda 2:** el autor aprobó aplicar todas las correcciones (ver `revision/critic_report_ronda2.md`). El criterio 8 se aclaró: "el líder no manda mensajes individuales para pedir respuesta, salvo los links personales".
- 2026-11-28 · **Etapa 8 de la revisión:** el autor aprobó simplificar (ver `revision/intermediate_zoom_out_report.md`): versiones con su logo, sin `membresias_ver`, una sola señal "contestó otro", regla de reconfirmar solo en el servidor (`reconfirmarian`), sin zona horaria (caducidad a 2 días), preferencias del usuario en el navegador.
- 2026-11-28 · **Etapa 9 de la revisión:** el autor eligió que Riders guarde en piezas (opción A) "siendo muy cuidadosos de no romper nada que ya me funciona en Riders". Por eso: modo local intacto, capa `servidor.ts`, tabla de acciones de Riders → llamadas al servidor, y pruebas de ida y vuelta (ver `revision/implementation_readiness_report.md`).
- 2026-11-28 · **Cierre de la revisión:** el autor aprobó aplicar la re-revisión y cerrar. Riders: modo por sesión con "Usar sin cuenta", ids de Riders intactos, "Borrar" igual en las dos apps. Resumen en `revision/README.md`.
- 2026-11-28 · **Pregunta 7:** criterios de aceptación aprobados (reemplazan la lista de M11):
  1. El líder crea un evento, propone 8 personas y manda un solo link al grupo en menos de 3 minutos.
  2. El músico abre el link en su teléfono sin cuenta, toca su nombre y contesta en 2 toques (1 si su teléfono ya lo recuerda). El líder ve el cambio al recargar.
  3. En el rider salen solo los confirmados; si alguien declina, sale del rider.
  4. Si cambia la fecha, el lugar o la hora de llegada, los confirmados pasan a *por reconfirmar* y siguen en el rider.
  5. Un link cancelado, caducado o inventado dice "Este link ya no sirve" y no cambia nada; contestar por otro requiere "¿No eres Juan?" y queda en el historial. Con prueba automática.
  6. Un coordinador arma la comitiva y manda links, pero no puede borrar el ministerio.
  7. Los ministerios del autor pasan desde el respaldo de Riders con los mismos integrantes y eventos.
  8. **Éxito:** en 2 eventos reales, el líder no preguntó uno por uno y al menos el 80% de los músicos contestó por el link.

**Recomendaciones con consenso de las lentes (falta la aprobación del autor):**
1. Una sola fuente de datos en un servidor, guardada por registro. Nunca copiar ni sincronizar el `localStorage`.
2. Separar dos preguntas. "Dónde viven los datos y de quién es la persona" bloquea el modelo. "Una o dos apps" puede esperar a la fase de flujos.
3. La Invitación como entidad propia: una por persona y por evento, para músicos y equipo, con historial y fuera de `VersionEmitida`.
4. Las reglas del link de B5, con el token por evento (ver "Link por evento para el grupo").
5. Mandar con `wa.me` y "Copiar link". El servidor no manda mensajes.
6. Reescribir `PLAN.md` con la comitiva como v1 y pasar lo comercial a "Después". Lo hace el autor o una sesión que él autorice; esta revisión no lo tocó.

**Preguntas para el autor, en este orden (una a la vez):**
1. ¿Qué se sube al servidor: todo el ministerio, o solo las respuestas para empezar? (B2, desacuerdo 3)
2. ¿Existe una Persona aparte del ministerio desde la v1, aunque nadie la junte todavía? (B4, desacuerdo 1)
3. ¿Hay coordinadores con cuenta en la v1? Si los hay, ¿qué pueden hacer: proponer la comitiva, mandar links, solo ver? (B6, desacuerdo 2)
4. ¿El rider usa solo a los que confirmaron, o también a los propuestos? (B7)
5. Si cambian la fecha, el lugar o el horario, ¿las confirmaciones se vuelven "por reconfirmar"? ¿El músico puede cambiar su respuesta y hasta cuándo? ¿Puede decir "tal vez" o dejar una nota? (M1)
6. ¿Probamos antes un paso 0 sin código, con encuesta de WhatsApp o Google Form, en 1 o 2 eventos? (M4)
7. ¿Aprueba los criterios de aceptación y la medida de éxito de M11, o cuáles cambia?

**Siguiente paso:** contestar estas preguntas y actualizar `PLAN.md`. Después se puede pasar a `/egm:egm-draft`, que toma este archivo como punto de partida.
