# App del ministerio: eventos, comitiva y confirmación por link

*   **Autor:** Memo Vargas
*   **Estado:** Revisado (la revisión se cerró el 2026-11-28; ver [revision/](../../revision/)). Pendiente del autor: P13.
*   **Fecha:** 2026-11-28
*   **De dónde salen las decisiones:** parte viene del [brief](../../concepts_brief.md) (su sección "Decisiones clave"). Las demás se tomaron al escribir este documento o en la revisión, y están en "Decisiones tomadas en el borrador y en la revisión".

--------------------------------------------------------------------------------

## Resumen

**Management** es una app web pública para cualquier ministerio de música. En la v1, el líder y sus coordinadores ven en un solo lugar:
- sus eventos;
- lo que necesita cada uno;
- quién va a cada uno.

El líder propone la comitiva de cada evento y manda **un solo link al grupo de WhatsApp** del ministerio. Cada músico abre el link, toca su nombre y contesta "Voy" o "No puedo", sin crear cuenta. El líder ve el estado de cada persona, y Riders le avisa si el rider no coincide con las respuestas.

Es hermana de **Riders** (la app de riders y stage plots) y usa los mismos datos: el ministerio, sus personas y sus eventos viven en un servidor, y las dos apps los leen de ahí.

## Palabras que usa este documento

*   **Ministerio:** el grupo que usa la app. En Riders también se llama así a una banda o a un solista.
*   **Comitiva:** las personas que el líder propone para un evento, cada una con su estado.
*   **Rider / plot:** el documento técnico que se le manda al lugar del evento. El plot (stage plot) es el dibujo del escenario.
*   **Aviso del rider:** lo que Riders muestra cuando su lista "¿Quiénes van?" no coincide con las respuestas. Por ejemplo: "Juan declinó y sigue en el rider".
*   **"Contestó otro":** la señal que ve el líder (y la persona) cuando alguien contestó por otra persona.
*   **Aviso de privacidad:** el texto legal que exige la LFPDPPP (Ley Federal de Protección de Datos Personales en Posesión de los Particulares, México).
*   **Link mágico:** un link que llega al correo y sirve para entrar sin contraseña.
*   **Llave:** la parte secreta del link del músico.
*   **Generación:** un número por link. Sacar un link nuevo lo sube y el anterior deja de servir.
*   **Huella:** un resumen de un dato (SHA-256) que sirve para compararlo sin guardar el dato.
*   **Canal:** por dónde llegó una respuesta. Valores: `grupo` (link del grupo), `personal` (link personal), `lider` (lo marcó el líder) y `sistema` (lo cambió la app).
*   **Bloque técnico:** `evento_rider.datos`, todo lo técnico de Riders de un evento, guardado tal cual.
*   **Número de versión (`version`):** un número por fila que sube con cada cambio; sirve para no pisar el cambio de otra persona.
*   **Id del navegador:** el número aleatorio que la página del músico guarda en el navegador.
*   **Clave de administrador (`service_role`):** la clave de Supabase que se salta las reglas; solo la usan las funciones. No confundir con la **llave** del link.
*   **`ref_riders`:** el id que Riders usa para una persona dentro de su ministerio.
*   **Invitado de un evento:** un músico que no es del ministerio y existe solo en ese evento. No es lo mismo que `Integrante.invitado` de Riders, que quiere decir "voz invitada".
*   **TdD:** Tiempo de Dios, la organización del autor. Su diseño visual es el de Riders.
*   **Kayros:** uno de los ministerios del autor. Sus datos sirven de prueba.
*   **D-0NN:** una decisión registrada en [`app-riders/DECISIONES.md`](../../../app-riders/DECISIONES.md):
    *   D-021: quien hace riders tiene cuenta;
    *   D-066: link exacto de Google Maps;
    *   D-093: cuentas de mentira;
    *   D-097: los datos de cada navegador se separan;
    *   D-106: notas para quien organiza y notas internas;
    *   D-116: logo y colores del ministerio;
    *   D-119: aviso cuando no se pudo guardar.
*   **"Igual que la última vez":** el botón de Riders que crea un evento copiando el anterior.
*   **Los 3 casos de prueba fijos:** las pruebas automáticas de Riders (`calc.test.ts`): Kayros, un ministerio chico y un solista.
*   **Decisión mecánica:** una decisión técnica con una sola respuesta razonable, que tomó el asistente de código (Claude, "Claudio") sin preguntarle al autor.

## El problema

Hoy un líder de ministerio arma cada evento a mano, casi siempre por WhatsApp:

- **No sabe a tiempo quién va.** Pregunta uno por uno quién puede ir, junta las respuestas en su cabeza o en una nota, y persigue a quien no contesta.
- **La lista de quién va no está conectada con nada.** Si alguien se baja, el rider, el plot y la logística siguen contando con esa persona hasta que alguien se acuerda de cambiarlos. En Riders hoy "¿Quiénes van?" es una casilla que marca el líder y nadie confirma.
- **Los cambios no llegan a todos.** Si se mueve la hora de llegada o el lugar, el líder no sabe quién ya se enteró y quién sigue con el dato viejo.
- **Los coordinadores no ven lo mismo que el líder.** Cada quien tiene su versión, y Riders hoy guarda todo en el navegador de una sola persona.
- **Los músicos están en varios ministerios.** El mismo bajista toca con el ministerio A y con el B. Hoy son dos registros sin relación, y nadie puede ver que se le empalman fechas.

**La propuesta:** un tablero del líder conectado a un link por evento.
- **La respuesta de cada músico** cae en un registro propio (la Invitación), que alimenta el estado del evento.
- **El rider no cambia solo:** Riders avisa cuando no coincide con las respuestas, y el líder lo corrige con un toque.
- **Todo vive en un servidor,** para que el líder y los coordinadores vean lo mismo desde cualquier teléfono o computadora.

## Objetivos

Cada objetivo es un criterio de aceptación aprobado por el autor (la pregunta 7 del brief). El 3 cambió en la revisión, y el 8 se aclaró para poder medirlo.

1. **Armar y avisar rápido.** El líder crea un evento, propone 8 personas y manda un solo link al grupo en menos de 3 minutos.
2. **Contestar sin fricción.** El músico abre el link en su teléfono sin cuenta, toca su nombre y contesta en 2 toques, o en 1 si su navegador ya lo recuerda. En iPhone, el navegador puede olvidarlo después de unos días sin visitas. El líder ve el cambio al recargar.
3. **El rider avisa, no cambia solo.** Si alguien declina, confirma o sale de la comitiva y el rider no coincide, el líder ve el aviso en Riders con un botón para corregirlo en un toque. Management marca el evento con "El rider no coincide con la comitiva" mientras haya avisos.
4. **Reconfirmar cuando algo importa.** Si cambia la fecha, la fecha final, el lugar o la hora de llegada, los que confirmaron pasan a *por reconfirmar*. Eso no genera aviso del rider.
5. **Links revocables y difíciles de adivinar.**
   - Un link revocado, caducado o inventado dice "Este link ya no sirve" y no cambia nada.
   - Contestar por otra persona desde un navegador ya ligado a alguien deja la marca "contestó otro" en el historial.
6. **Permisos por rol.** Un coordinador arma la comitiva y manda links. No puede borrar el ministerio, manejar coordinadores ni escribir el historial.
7. **Nada se pierde de Riders.** Un ministerio sube desde Riders con los mismos integrantes y eventos, y sus canales, plot y versiones quedan idénticos.
8. **Uso en eventos reales.** En 2 eventos reales, el líder no manda mensajes individuales para pedir respuesta (salvo los links personales) y al menos el 80% de los músicos contesta por el link.

## No-objetivos (v1)

*   **Contratación** (link del cliente, cotización, contrato y pagos). No se corta: es la segunda etapa de esta misma app y tendrá su propio documento de diseño. El modelo ya la espera como parte del evento: la solicitud creará un evento *tentativo*.
*   **Choques de fechas entre ministerios.** El modelo ya tiene una Persona única para permitirlos después. En la v1 nadie junta personas entre ministerios y no se muestran choques.
*   **Mandar mensajes desde el servidor** (WhatsApp Business, SMS, correo automático, notificaciones). El líder manda el link desde su propio WhatsApp.
*   **Recordatorios automáticos.**
*   **Fecha límite para contestar** y **"solo puedo un día"** en eventos de varios días.
*   **Varios líderes por ministerio** y **permisos finos** (por ejemplo, coordinadores que no vean teléfonos).
*   **Mostrar a todo el grupo quién ya confirmó.** La página del grupo muestra solo nombres.
*   **Basarse en Monday o Google Calendar.** Son herramientas del ministerio del autor, no del producto.
*   **Sincronizar en automático** el almacenamiento del navegador de Riders con el servidor. Los datos de Riders se suben una sola vez, desde Riders.
*   **Que una respuesta cambie el rider por su cuenta.** El rider solo cambia cuando el líder toca el botón del aviso.

## Decisiones tomadas en el borrador y en la revisión

*   **2026-11-28 · "Lo que necesita cada evento" son tres cosas** (decisión del autor):
    *   **Puestos** que hay que cubrir (instrumento o función y cuántos). El tablero muestra "Falta: bajo". **Son opcionales:** un evento sin puestos funciona igual.
    *   **El rider** de Riders, que el líder ajusta con los avisos.
    *   **Pendientes del evento:** una lista de cosas por resolver con palomita y, si se quiere, alguien a cargo. **Empieza vacía.**
*   **2026-11-28 · Estados del evento: tentativo, confirmado y cancelado** (decisión del autor):
    *   **"Tentativo" solo lo ven el líder y los coordinadores.** Sirve para cargar una fecha que les pidieron y armar la comitiva antes de cerrarla.
    *   **El músico no ve "tentativo":** su link solo le pide "Voy" / "No puedo", igual que en un evento confirmado. No existe un "tal vez".
    *   Si un evento tentativo se cae, se cancela y los links dicen "Este evento se canceló".
*   **2026-11-28 · Dos apps con el mismo servidor** (decisión del autor):
    *   **Riders** sigue siendo la app de riders, para cualquier músico.
    *   **Management** es una app aparte para los ministerios.
    *   Las dos usan la misma cuenta y los mismos datos.
*   **2026-11-28 · Supabase de la organización, y el código se entrega listo para subir** (decisión del autor):
    *   El servidor es el **Supabase que la organización ya tiene**.
    *   Memo no lo despliega: **todo el código se hace aquí** y se entrega listo para que la persona encargada lo despliegue y publique las dos apps.
    *   Por eso todo lo del servidor vive **como archivos**: tablas, reglas de acceso, funciones y configuración, más una guía de despliegue.
*   **2026-11-28 · Orden de las etapas de Management** (decisión del autor): **1)** organización del ministerio (este documento) → **2)** contratación, con su propio documento de diseño → **3)** lo que siga. "Después" no quiere decir "fuera del proyecto".
*   **2026-11-28 · Pruebas sin Docker, con PGlite** (decisión del autor):
    *   **Cómo se prueba:** con una base Postgres que corre dentro de las pruebas (`@electric-sql/pglite`, por npm), imitando lo de Supabase (`auth.uid()`, roles `anon` y `authenticated`).
    *   **Probado el 2026-11-28** con un script en la carpeta temporal de la sesión (no se conservó): un usuario ve solo su ministerio, otro usuario no ve nada y `anon` queda bloqueado. La prueba que queda es el archivo 7 del plan.
    *   **Lo que no cubre:** las funciones tal como corren en Supabase, las cuentas y los correos. Eso va en la lista de revisión de `DESPLIEGUE.md`.
*   **2026-11-28 · El músico invitado existe solo en ese evento** (decisión del autor):
    *   Se agrega dentro del evento con nombre, instrumento, contacto opcional y su ficha técnica, y recibe un link personal.
    *   No aparece en la lista del ministerio. Si se le vuelve a llamar, se captura otra vez.
    *   Se guarda como una membresía con `solo_evento_id` (decisión mecánica).
*   **2026-11-28 · La página del músico sale en el idioma de su teléfono** (decisión del autor): inglés si el teléfono está en inglés, español en cualquier otro caso, con un botón para cambiarlo.
*   **2026-11-28 · Cotejo con el brief** (decisión del autor: se queda lo del borrador):
    *   **Persona:**
        *   el brief decía que el teléfono o el correo servía para identificar a la persona;
        *   ahora la Persona es solo un id, y el contacto vive en la membresía.
    *   **Borrar:**
        *   el brief decía que borrar a una persona borra su contacto;
        *   ahora las membresías se archivan y, si la persona lo pide, se borran sus datos (ver "Borrar sus datos").
*   **2026-11-28 · Avisos en vez de cambios automáticos en el rider** (decisión del autor, en la revisión). **Reemplaza la regla anterior** "en el rider salen solo los confirmados" (Pregunta 4 del brief) y el criterio 3 anterior.
    *   El rider de Riders conserva su propia lista "¿Quiénes van?", que maneja el líder. Una respuesta en Management **nunca** agrega ni quita a nadie del rider por su cuenta.
    *   Riders avisa arriba del evento, y el texto exacto está en "Avisos del rider".
    *   Management marca el evento con "El rider no coincide con la comitiva" mientras haya avisos sin atender.
*   **2026-11-28 · Sin cookie en la v1** (decisión del autor, en la revisión):
    *   La página del músico guarda en el navegador un id aleatorio y lo manda en cada respuesta.
    *   Quien despliega no necesita dominio propio en Supabase.
    *   Si en la práctica molesta que iPhone lo olvide, se agrega una cookie en otra etapa.
*   **2026-11-28 · Correcciones técnicas de la revisión** (aprobadas por el autor): ya están en el plan técnico; el detalle de cada una está en [revision/](../../revision/).

*   **2026-11-28 · Modo de Riders por sesión, con "Usar sin cuenta"** (cierre de la revisión, aprobado por el autor): el modo local de hoy sigue disponible siempre, y Riders nunca cambia sus ids.
*   **2026-11-28 · "Borrar" igual en las dos apps** (cierre de la revisión, aprobado por el autor): solo marca como borrado; se quita "archivar" de las membresías en Management.
*   **2026-11-28 · Riders guarda en piezas, sin romper nada** (decisión del autor, en la etapa 9 de la revisión): se queda el modelo en filas (opción A), con la regla de no romper nada de lo que hoy funciona en Riders. Por eso existe el modo local intacto y la capa `servidor.ts` (ver "Riders con el servidor").

## Preguntas abiertas

Ninguna detiene el código: son de quien despliega, se necesitan antes de publicar o las decide el autor. Las preguntas que ya se cerraron se convirtieron en decisiones (arriba). La numeración salta porque se conservan los números de las preguntas abiertas del borrador (P1-P13).

*   **P7 · Nombre y dominio del producto público.** Riders hoy vive en `riders.tiempodedios.mx`.
*   **P8 · Aviso de privacidad** (LFPDPPP) antes de publicar, porque se guardan teléfonos de personas sin cuenta.
*   **P11 · Las dos apps bajo el mismo dominio** (para quien despliega). Si Riders y Management se publican en dominios distintos, "Ver rider" pide volver a entrar. Se recomienda publicarlas bajo el mismo dominio (por ejemplo `/riders` y `/management`).
*   **P12 · Postgres 15 o más nuevo** (para quien despliega). Hace falta para `security_invoker`. Hay que confirmarlo en el Supabase de la organización.
*   **P13 · Riders sin internet** (la decide el autor). Hoy Riders abre sin señal. Con el servidor, no.
    *   **Si no importa:** se acepta como riesgo.
    *   **Si importa:** se agrega una copia de solo lectura del último estado, guardada en el navegador.
*   **P14 · Reabrir un evento cancelado.** Decisión mecánica: un evento cancelado se puede reabrir (pasa a tentativo) y sus invitaciones se quedan como estaban. Se anota aquí por si el autor lo quiere distinto.

## Recorridos clave del usuario

### R1: El líder arma un evento y avisa al grupo

*   **Dado:** el líder tiene cuenta y un ministerio con 12 integrantes.
*   **Cuando:** crea el evento con fecha, lugar y hora de llegada; propone a 8 personas, y toca "Mandar por WhatsApp".
*   **Entonces:**
    *   se abre su WhatsApp con un mensaje ya escrito que trae el link del evento;
    *   él elige el grupo y lo manda;
    *   en la app, el evento dice "Marcado como enviado al grupo" (la app no puede saber si el mensaje de verdad salió), y las 8 personas aparecen como *sin contestar*.

### R2: El músico contesta desde el grupo

*   **Dado:** Juan está en la comitiva propuesta y en el grupo de WhatsApp.
*   **Cuando:** abre el link, toca "Juan R. · Bajo" y toca "Voy". Opcionalmente escribe "llego tarde a la prueba".
*   **Entonces:**
    *   el líder ve a Juan como *confirmó*, con su nota, que solo ven el líder y los coordinadores;
    *   si Juan no estaba marcado en el rider, Riders avisa "Juan confirmó y no está en el rider" con [Agregar];
    *   la próxima vez que Juan abra un link de ese ministerio desde ese navegador, su nombre ya está elegido y ve su respuesta anterior.

### R3: Un músico invitado que no está en el grupo

*   **Dado:** el líder agregó a Ana al evento como invitada; ella no está en el grupo de WhatsApp.
*   **Cuando:** el líder toca "Link personal" junto a Ana y se lo manda en privado.
*   **Entonces:** Ana abre el link con su nombre ya elegido y contesta. Ese link tiene su propia llave: si el líder saca un link nuevo del grupo, el de Ana sigue sirviendo.

### R4: Cambia la hora de llegada

*   **Dado:** 6 personas confirmaron.
*   **Cuando:** el líder cambia la hora de llegada. Antes de guardar, la app avisa "Se pedirá reconfirmar a 6 personas".
*   **Entonces:**
    *   las 6 pasan a *por reconfirmar*, y el rider no cambia;
    *   quien abra el link ve "La hora de llegada cambió: antes 5:00, ahora 6:00" y vuelve a contestar;
    *   el líder reenvía el mismo link al grupo si quiere avisar.

### R5: Alguien contesta por otra persona

*   **Dado:** el navegador de Pedro ya está ligado a Pedro.
*   **Cuando:** desde ese navegador alguien toca "¿No eres Pedro?", elige a Juan y toca "No puedo".
*   **Entonces:**
    *   Juan queda como *declinó*, y Riders avisa "Juan declinó y sigue en el rider";
    *   el líder ve la señal "Contestó otro";
    *   Juan ve "Contestó otro" la próxima vez que abra su link personal, o el link del grupo desde un navegador ya ligado a él, y puede corregir su respuesta.

### R6: El link del grupo se filtra

*   **Dado:** el link del evento llegó a gente de fuera.
*   **Cuando:** el líder o un coordinador toca "Sacar link nuevo".
*   **Entonces:** el link anterior dice "Este link ya no sirve" y no cambia nada. Los links personales siguen sirviendo. El líder manda el link nuevo al grupo.

### R7: Un coordinador entra

*   **Dado:** el líder invitó a Sofía por correo como coordinadora.
*   **Cuando:** Sofía entra con el link mágico de su correo.
*   **Entonces:** ve todos los eventos y estados, crea eventos, arma comitivas y manda links. No ve las opciones de borrar el ministerio ni de manejar coordinadores.

### R8: Memo trae sus datos de Riders

*   **Dado:** Memo tiene sus dos ministerios en Riders, en su navegador (o en su respaldo JSON, que Riders ya sabe abrir).
*   **Cuando:** entra a Riders con su cuenta y toca "Subir mis datos al servidor".
*   **Entonces:**
    *   cada ministerio aparece en el servidor con los mismos integrantes y eventos, y su plot y sus versiones quedan idénticos;
    *   quienes estaban marcados en cada evento quedan como *confirmó* ("lo marcó el líder"), así que no sale ningún aviso;
    *   los datos de su navegador no se borran;
    *   si la subida falla, no queda nada a medias y Memo puede volver a intentarlo;
    *   si la repite, no se duplica nada.

--------------------------------------------------------------------------------

## Plan técnico (arquitectura)

### Las piezas

```text
                 ┌─────────────────────── Supabase (de la organización) ───────────────────────┐
                 │  Auth: link mágico al correo + Google                                       │
 Líder /         │  Base de datos (Postgres) con reglas por fila y permisos por operación      │
 coordinador ───►│  Funciones SQL: subir_riders, marcar_respuesta, borrar_datos_persona        │
 (con cuenta)    │  Funciones del servidor: link, link-lider, coordinadores                    │
                 └────────▲───────────────────────▲──────────────────────────▲─────────────────┘
                          │ lee y escribe         │ lee y escribe            │ solo por la
                          │ (con su sesión)       │ (con su sesión)          │ función `link`
                 ┌────────┴────────┐     ┌────────┴────────┐        ┌────────┴──────────────┐
                 │   Management    │◄───►│     Riders      │        │  Página del músico    │
                 │  (app nueva)    │"Ver │ (app que existe)│        │ #/r/<id>.<llave>      │
                 │                 │rider│ + avisos        │        │ #/p/<id>.<llave>      │
                 └─────────────────┘     └─────────────────┘        └───────────────────────┘
```

- **Management y Riders** son páginas web estáticas (React + Vite, igual que Riders hoy). Se recomienda publicarlas bajo el mismo dominio, para que la sesión sea la misma (P11).
- **La página del músico** es una ruta pública de Management: no pide cuenta y nunca toca la base de datos directo, solo habla con la función `link`.
- **Supabase** guarda todo y decide quién ve qué. Las funciones del servidor son las únicas que usan la clave de administrador (`service_role`) y el secreto de los links, y ninguno de los dos llega al navegador.

### El modelo de datos

Cada caja es una tabla. Los ids de las tablas son uuid aleatorios. Riders conserva sus propios ids dentro de su bloque técnico, ligados por `ref_riders`.

```text
personas ──< membresias >── ministerios ──< cuentas_ministerio >── usuario de Auth
                 │                │  │                              (rol: lider | coordinador)
                 │                │  └──< dispositivos
                 │                └──< eventos ──1:1── evento_rider  (lo técnico de Riders)
                 │                        │   └──< puestos
                 │                        │   └──< pendientes
                 └───────────< invitaciones >┘
                                   └──< historial_invitacion (solo se agrega)
```

- **ministerios:** nombre, contacto, descripción, alcance, `marca` (logo y 2 colores, D-116), cláusulas y cláusulas anteriores (jsonb), archivado, `ref_riders` (el id que Riders usa para el ministerio; único junto con el usuario que lo creó o lo subió) y su número de versión. Se crea con la función SQL `crear_ministerio`, que recibe el id de Riders y que también escribe la primera fila de líder en `cuentas_ministerio`.
- **personas:** solo un id. En la v1 no guarda nombre ni contacto, para que ningún ministerio vea datos de otro a través de ella. Existe para detectar choques en otra etapa.
- **membresias:** la persona dentro de un ministerio.
  - Nombre que se muestra, instrumento o función y tipo (músico o equipo técnico).
  - Contacto opcional.
  - La ficha técnica de Riders (jsonb).
  - `ref_riders`, único por ministerio.
  - `solo_evento_id` (solo para invitados de un evento).
  - `orden` (su lugar en la lista de Riders; de él depende el orden de los canales).
  - `borrado_en`: "Borrar" (en Riders o en Management) solo lo marca. La fila y su historial se conservan, sus invitaciones pasan a `retirada` y no genera avisos.
  - Su número de versión.
  - Se crea con la función SQL `crear_membresia`, que recibe el id de Riders y también crea su Persona (y, si es invitado de un evento, su invitación).
  - Si se crea en Management (incluidos los invitados de un evento), `ref_riders` = el uuid de la membresía.
  - Es lo que hoy son `Integrante` y `MiembroEquipo`.
- **cuentas_ministerio:** qué usuario con cuenta es líder o coordinador de qué ministerio.
- **eventos:** los datos base, que comparten las dos apps.
  - Nombre, lugar y link exacto de Google Maps (D-066).
  - **`fecha` y `fecha_fin` (fechas), `hora_llegada` (hora)**: los mismos campos que Riders ya tiene (`fecha`, `fin`, `horarios.llegada`), así que pasar las fechas de Riders al servidor y de regreso no las cambia.
  - Estado: tentativo, confirmado o cancelado. Un evento creado en Riders nace `confirmado` (decisión mecánica: si se hace su rider, el evento va); el líder lo cambia en Management.
  - Notas para quien organiza y notas internas (D-106).
  - Archivado (el de Riders, D-111), `orden` y `borrado_en`.
  - `ref_riders`: el id que Riders usa para el evento (para un evento creado en Management, su uuid).
  - **La generación del link del grupo** y cuándo se marcó como enviado.
  - Su número de versión.
- **evento_rider:** el bloque técnico (jsonb), con **su propio número de versión**. Incluye los otros horarios, escenario, sonido, viaje, participaciones, plot, `logistica.equipo` y `equipoLleva`. Así, editar el tablero en Management no choca con editar el rider.
- **evento_versiones:** las versiones emitidas del rider (D-075), una fila por versión, a la que solo se le agregan filas. Cada una guarda su copia del evento y del ministerio tal como Riders la emite hoy (sin el logo, por D-119; Riders usa el logo actual al mostrarla). Se escribe una sola vez, así que el bloque técnico no crece con cada versión.
- **puestos:** instrumento o función y cuántos, por evento. Opcionales.
- **pendientes:** texto, hecho o no, y a cargo (una membresía, opcional).
- **invitaciones:** una por membresía y por evento, para músicos y equipo técnico por igual.
  - **Estados (5):** `sin_contestar`, `confirmo`, `declino`, `por_reconfirmar` y `retirada` (la sacaron de la comitiva).
  - **Lo que contestó:** la nota del músico.
  - **Del link personal:** `personal_generacion`, que está vacía si nunca se mandó uno.
  - **Copia de lo que confirmó:** fecha, fecha final, lugar y hora de llegada.
  - **Señales:**
    *   `contesto_otro`: la última respuesta la dio otra persona. Se apaga cuando la persona vuelve a contestar desde su propio navegador o su link personal.
    *   `ultimo_canal` (`grupo`, `personal`, `lider` o `sistema`).
- **historial_invitacion:** cada cambio de estado, con el canal, la hora y si "contestó otro". Nunca se borra ni se edita. **Lo escribe un solo lugar:** un disparador de `invitaciones`, que copia `ultimo_canal` y `contesto_otro`.
- **dispositivos:** por ministerio, la huella del id del navegador y la última membresía que eligió.

### Cada dato de Riders y a dónde va

**Regla general:** cada objeto de Riders se guarda **completo y tal cual** en el jsonb de su fila. Las columnas son solo copias de los campos que el servidor necesita leer (para reglas, avisos y Management). Al armar el `AppData`, Riders toma el jsonb y le pone encima las columnas. Así ningún campo de Riders se pierde aunque no tenga columna.

| En Riders (`AppData`) | Fila | Columnas (copia) | jsonb (todo lo demás, tal cual) |
| --- | --- | --- | --- |
| `Ministerio` sin `integrantes`, `equipo` ni `eventos` | `ministerios` | `ref_riders` = `id`, nombre, contacto, descripción, alcance, `marca`, archivado | cláusulas, cláusulas anteriores y lo demás |
| `Integrante` | `membresias` (tipo músico) | `ref_riders` = `id`, `nombre_mostrar` = `nombre`, `orden` = su posición, `instrumento_funcion` (calculado con `rolDe(integrante, 'es')` de Riders, solo para mostrar) | `ficha` = el `Integrante` completo |
| `MiembroEquipo` | `membresias` (tipo equipo) | `ref_riders` = `id`, `nombre_mostrar` = `nombre`, `instrumento_funcion` = `funcion`, `contacto` = `telefono`, `orden` | `ficha` = el `MiembroEquipo` completo |
| `Evento` sin `versiones` | `eventos` + `evento_rider` | `ref_riders` = `id`, nombre, `fecha`, `fecha_fin` = `fin`, lugar, `lugar_maps_url`, `hora_llegada` = `horarios.llegada`, notas, notas internas, archivado, `orden` | `evento_rider.datos` = el `Evento` completo |
| `Evento.versiones[]` | `evento_versiones` | número, fecha de emisión | la `VersionEmitida` completa |
| Participaciones y `logistica.equipo` de cada evento | `invitaciones` (solo al subir) | una `confirmo` con canal `lider` por persona | — |
| `idioma`, `modo`, `favoritos`, `migraciones`, `actualId` | — | — | se quedan en el navegador, como hoy |

- **`migrar()`** corre en Riders solo antes de `subir_riders`. No se copia al servidor.
- **Al armar el `AppData`, una columna vacía no se pone encima del jsonb.** Así, el texto original de una fecha u hora que no se entendió se conserva. La hora regresa como `HH:MM`. Vacío en el servidor es `''` en Riders para `fecha` y `horarios.llegada`, y `undefined` para `fin` y los demás opcionales.
- **Lo que nace en Management y no tiene ficha** se completa así, siempre igual:
  - evento: con `eventoVacio(nombre)` (nunca `eventoListo`, que marca a todos);
  - ministerio: con `ministerioVacio(nombre, 'es')`;
  - integrante: `{ id, nombre, partes: [] }`;
  - equipo: `{ id, nombre, funcion }`.
- **Los invitados de un evento,** Riders los carga como integrantes (o equipo) con `soloEventoId`. Solo aparecen en ese evento.

### Quién puede ver y cambiar qué

- **Líder y coordinador** leen todas las filas de sus ministerios y nada de otros. Esto lo hacen cumplir las reglas por fila de Postgres, no la app.
- **Permisos por operación:**
  - **ministerios, membresías, eventos, evento_rider, puestos y pendientes:** los editan el líder y el coordinador. Crear ministerios y membresías va por `crear_ministerio` y `crear_membresia` (porque crean también otras filas). "Borrar" membresías y eventos es marcar `borrado_en`; `puestos` y `pendientes` sí se borran.
  - **`cuentas_ministerio`:** solo la escribe el líder, a través de la función `coordinadores`.
  - **`eventos.link_generacion` e `invitaciones.personal_generacion`:** nadie los escribe desde el navegador. Solo las funciones los cambian, y solo para aumentarlos.
  - **Estado, canal y marcas de `invitaciones`:** nadie los escribe directo.
    - El líder o el coordinador agregan y quitan personas de la comitiva y usan "Marcar respuesta" con la función SQL `marcar_respuesta`, que pone el canal `lider`.
    - Lo demás lo escribe la función `link`.
  - **`historial_invitacion`:** solo lo escribe el disparador.
  - **Borrar el ministerio y `borrar_datos_persona`:** solo el líder.
- **Las vistas** se crean con `security_invoker = true`, para que respeten las mismas reglas.
- **El músico sin cuenta** no tiene acceso a ninguna tabla.

### El link del grupo y el link personal

- **El formato del link:**
  - grupo: `https://<dominio de Management>/#/r/<evento_id>.<llave>`;
  - personal: `https://<dominio de Management>/#/p/<invitacion_id>.<llave>`.

  El id es el uuid completo de la fila. No es secreto: solo sirve para encontrarla. La llave sí es secreta.
- **La llave no se guarda, se calcula.** Es `HMAC(secreto, "grupo" + evento_id + generación)`, en base64url y de 128 bits.
  - Sin el secreto, fabricar una llave no es posible en la práctica.
  - El líder o un coordinador pueden volver a ver el link cuando quieran, desde cualquier teléfono, para copiarlo o reenviarlo.
  - El link personal funciona igual, con `"personal" + invitacion_id + personal_generacion`.
- **Mandar:** "Mandar por WhatsApp" pide el link vigente a `link-lider`, abre `wa.me` con el mensaje y marca el evento como "enviado al grupo". Volver a mandarlo es pedir el mismo link otra vez.
- **Abrir (no escribe nada):** la página manda el id y la llave a `link`, que regresa lo que el link del grupo ya hace público:
  - el ministerio;
  - el evento, la fecha, el lugar y la hora de llegada;
  - **qué cambió** desde la última versión (por ejemplo, "La hora de llegada cambió: antes 5:00, ahora 6:00");
  - la lista de la comitiva propuesta, con nombre e instrumento o función.

  Si la llave no sirve, responde "Este link ya no sirve". Si el evento se canceló, responde "Este evento se canceló".
- **Mi invitación (no escribe nada):** la respuesta anterior de una persona y "Contestó otro" **solo** se regresan en dos casos:
  - con el link personal;
  - con el link del grupo, si el navegador que pregunta ya está ligado a esa misma persona.

  En cualquier otro caso, al tocar un nombre solo aparecen "Voy" y "No puedo". **La nota nunca se regresa a la página:** solo el estado. Límite: si alguien contesta como Juan desde un navegador nuevo, ese navegador queda ligado a Juan y ve su estado después (riesgo aceptado en "Riesgos y mitigaciones").
- **Contestar (siempre con botón):** la página manda el id y la llave, la membresía elegida, "Voy" o "No puedo", la nota, el id de su navegador y si se usó "¿No eres Juan?". La función:
  - revisa que la membresía esté en la comitiva y no esté `retirada`;
  - actualiza la invitación con su canal y su marca de aviso (el disparador escribe el historial);
  - liga el dispositivo;
  - marca "contestó otro" si el navegador ya estaba ligado a otra persona o si se usó "¿No eres Juan?".

  Si algo falla, la página dice "No se pudo guardar, intenta otra vez" y no queda nada a medias.
- **Sacar link nuevo:** sube la generación. El link anterior deja de servir y los personales no se tocan. Un link personal también se puede revocar por separado ("Sacar link personal nuevo"). Como la generación es un solo número que solo sube, nunca hay dos links del grupo vigentes.
- **Caducidad:** las llaves dejan de servir 2 días después de `fecha_fin` (o de `fecha`, si no hay fecha final). El margen evita depender de la zona horaria.
- **Sin límite de intentos:** con llaves de 128 bits, adivinar no es posible en la práctica. No se guarda nada de la IP.
- **El secreto de los links:**
  - si se filtra, todos los links sirven a quien lo tenga;
  - si se cambia, todos los links dejan de servir.

  Va como secreto de las funciones y está explicado en `DESPLIEGUE.md`.

### El id del navegador

- La página guarda en el navegador (`localStorage`, por ministerio) un id aleatorio y lo manda con cada respuesta.
- El servidor guarda solo su huella en `dispositivos`.
- **Lo que no cubre:**
  - **iPhone puede borrar el id** después de unos días sin visitas. Entonces el músico vuelve a tocar su nombre (2 toques), y no sale aviso, porque es un navegador "nuevo".
  - **Contestar desde otro teléfono o una ventana privada** no deja la señal de "contestó otro". Es un riesgo aceptado (ver "Riesgos y mitigaciones").
  - **Cuándo agregar una cookie:** si el líder ve respuestas repetidas de navegadores nuevos.

### Cuando el evento cambia

- **Si cambian `fecha`, `fecha_fin`, `lugar` o `hora_llegada`** (en eventos tentativos o confirmados), "por reconfirmar" **se calcula comparando** la copia de lo que confirmó cada quien con el evento actual:
  - una invitación en `confirmo` cuya copia ya no coincide pasa a `por_reconfirmar`, con canal `sistema`;
  - una en `por_reconfirmar` cuya copia vuelve a coincidir (el valor regresó) vuelve a `confirmo`;
  - las que están en `declino` o `sin_contestar` no cambian.
- **Antes de guardar** esos campos, Management **y Riders** preguntan a la función SQL `reconfirmarian(evento_id, nuevos_valores)` a cuántos se les pediría reconfirmar, y avisan "Se pedirá reconfirmar a N personas". La regla de qué campos cuentan vive solo en el servidor.
- **Cualquier otro cambio** no toca las invitaciones, y eso incluye los otros horarios, que viven en el bloque técnico.
- **Si se saca a alguien de la comitiva:** su invitación pasa a `retirada`. Su link dice "Ya no estás en este evento". Si se le vuelve a agregar, pasa a `sin_contestar` y el historial se conserva.
- **Si el evento se cancela:** los links dicen "Este evento se canceló". Se puede reabrir (pasa a tentativo), y sus invitaciones se quedan como estaban (P14).

### Avisos del rider

- **Una sola vista SQL, `avisos_rider`** (con `security_invoker`), compara la casilla "¿Quiénes van?" del bloque técnico con las invitaciones del evento, cruzando por `ref_riders`. Las dos apps la leen; ninguna recalcula.
- **Los tres avisos** (el texto es el mismo en las dos apps):
  - "Juan declinó y sigue en el rider" → [Quitar del rider];
  - "Ana confirmó y no está en el rider" → [Agregar];
  - "Pedro ya no está en la comitiva y sigue en el rider" → [Quitar del rider].
- **Para quién:** músicos (participaciones) y equipo técnico (`logistica.equipo`).
- **El botón** cambia solo la casilla, con la misma acción de hoy.
- **Sin invitaciones** en el evento, no hay avisos y Riders funciona como hoy.
- **`por_reconfirmar` no genera aviso.**

### Riders con el servidor

**Regla de seguridad (decisión del autor): no romper nada de lo que hoy funciona en Riders.** Por eso:

- **Dos modos, elegidos por sesión, y el de hoy no se toca:**
  - **Modo local:** Riders exactamente como hoy, con cuentas de mentira y `localStorage`.
  - **Modo servidor:** con la cuenta de Supabase.
- **Cómo se elige:**
  - **Sin Supabase configurado** (pruebas automáticas, `prueba.localhost`): siempre modo local.
  - **Con Supabase:** la pantalla de entrar ofrece entrar con cuenta, o "Usar sin cuenta (en este navegador)", que es el modo local de hoy.
  - **La elección se recuerda** en el navegador (`riders-modo`).
- **Nunca parece que se perdieron los datos.** Si alguien entra con cuenta, el servidor está vacío y hay datos en el navegador, Riders dice "Tienes datos en este navegador" y ofrece [Subir al servidor] o [Seguir sin cuenta]. No muestra "empezar".
- **Los datos del navegador nunca se borran.** Si algo sale mal en el modo servidor, el modo local sigue intacto con lo de antes.
- **Riders nunca cambia sus ids.** El servidor guarda el id de Riders (`ref_riders`) de cada ministerio, persona y evento. Solo lo que nace en Management usa su uuid como `ref_riders`.
- **El `AppData` no cambia de forma.** Las pantallas siguen trabajando con el mismo objeto. Lo nuevo vive en una capa aparte (`servidor.ts`), que arma el `AppData` desde las filas y convierte cada cambio en llamadas al servidor.
- **Cómo carga:** mientras llegan los datos, Riders muestra "Cargando…" (y no la pantalla de empezar). Si no hay red, muestra el error y "Reintentar".
- **Cómo guarda:** igual que hoy, un momento después del último cambio (400 ms). La capa compara el antes y el después **por id** y manda solo lo que cambió:

| Lo que hace el líder en Riders | Lo que se manda al servidor |
| --- | --- |
| Crea un ministerio, o "Cargar ejemplos" | `crear_ministerio` (+ sus membresías y eventos) |
| Edita el ministerio | actualizar `ministerios`, con su número de versión |
| Agrega un integrante o alguien del equipo | `crear_membresia` |
| Lo edita o lo mueve de lugar | actualizar su membresía (`ficha`, `orden`), con su número de versión |
| Lo borra | marcar `borrado_en` |
| Crea, edita o duplica un evento ("Igual que la última vez") | `guardar_evento` (crea o actualiza los datos base y el bloque técnico, los dos o ninguno) |
| Borra un evento | marcar `borrado_en` |
| Emite una versión del rider | insertar en `evento_versiones` |
| Borra un ministerio (solo el líder) | borrar el ministerio |
| "Restaurar respaldo" | en modo servidor, el respaldo se sube **como ministerios nuevos** con `subir_riders`; nunca reemplaza lo que hay |

- **Números de versión:** la capa los guarda aparte (por id), no dentro del `AppData`. Las actualizaciones y los borrados van por funciones SQL que revisan el número y regresan `ok` o `choque`.
- **Un cambio técnico no choca con uno del tablero:** si en un evento solo cambió lo técnico, `guardar_evento` recibe `base = null` y no revisa la versión de los datos base.
- **Si un guardado falla:**
  - **El "antes"** es lo último que el servidor confirmó, y avanza con cada llamada que funciona.
  - **Si falla por red:**
    - las llamadas siguientes esperan;
    - `fallo = true` y no sale "Guardado";
    - se reintenta con el siguiente cambio o cada 10 segundos.
  - **Si falla por permiso** (por ejemplo, un coordinador que intenta borrar el ministerio), ese cambio se regresa en pantalla y se explica por qué.
  - **Los ids:** la capa lleva un mapa id de Riders → uuid, que llena con lo que regresan las funciones de crear antes de mandar las llamadas que dependen de ellas.
- **Si otra persona guardó antes** (choque en una fila), sale la ventana que Riders ya tiene, pero para **esa** cosa: "Este evento lo cambió otra persona: [Ver lo de la otra persona] / [Quedarme con lo mío]". [Quedarme con lo mío] vuelve a guardar sobre la versión nueva.
- **Al cerrar o esconder la página** con cambios pendientes, intenta guardar en ese momento y, si no alcanza, el navegador pregunta antes de salir. Entre pestañas, al volver a una pestaña se recargan los datos si no hay cambios pendientes; reemplaza al aviso de "otra pestaña" del modo local.
- **"Se pedirá reconfirmar":** cuando el líder cambia la fecha, la fecha final, el lugar o la hora de llegada de un evento con confirmados, Riders pregunta **al salir del campo** o al elegir una sugerencia (no con cada tecla), con `reconfirmarian`. Mientras espera la respuesta, detiene el guardado de ese evento. Si el líder cancela, el campo regresa a su valor anterior y no se guarda nada.
- **Las fechas se guardan como Riders ya las tiene** (`fecha`, `fin`, `horarios.llegada`).
- **"¿Quiénes van?" sigue siendo la casilla del líder,** y el cálculo del rider (`quienesVan`, `equipoDelEvento`) no cambia. La casilla, las listas del evento (músicos y equipo) y el botón "Todos" solo muestran a los invitados de **ese** evento. Los conteos del ministerio no cuentan a los invitados de un evento.
- **El rol en Riders:** la capa carga el rol de `cuentas_ministerio`, y Riders esconde "Eliminar ministerio" a quien no es líder.
- **"Ver rider"** desde Management abre `#/evento/<ref_riders>` y cambia al ministerio de ese evento.
- **Riders para quien no es ministerio:** una banda o un solista ya se guardan como "ministerio" en Riders, y Riders ya pedía cuenta (D-021). Quien solo hace riders nunca necesita abrir Management.
- **Subir los datos:** en "Mi perfil", "Subir mis datos al servidor":
  - busca los datos de este navegador (las cuentas de mentira de `riders-usuarios` y `riders-v0`) y deja elegir cuáles subir; el correo de la cuenta nueva sale marcado si coincide;
  - también acepta un respaldo (con `leerRespaldo`, que ya corre `migrar()`);
  - manda todo a `subir_riders`, en una transacción, según la tabla de arriba;
  - **no cambia ningún id de Riders;**
  - una fecha que no se entiende queda marcada para que el líder la corrija;
  - si un ministerio ya se había subido (mismo `ref_riders` para ese usuario), se salta y se reporta "ya estaba en el servidor".

### Borrar sus datos

- Cuando una persona lo pide, el líder usa "Borrar sus datos" (`borrar_datos_persona`). Eso:
  - borra el nombre, el contacto y la ficha de la membresía;
  - borra sus notas en las invitaciones;
  - en `evento_rider.datos` y en `evento_versiones` de ese ministerio, reemplaza su nombre en `plot[].etiqueta` (donde `integranteId` = su `ref_riders`) y su nombre y su teléfono en las copias del ministerio (`integrantes[]` y `equipo[]` con ese id).
- El historial queda como "Persona borrada".

### Lo que se entrega a quien despliega

- **La carpeta `supabase/`,** con todo como archivos:
  - tablas, permisos y reglas, en orden;
  - funciones SQL y del servidor;
  - datos de prueba;
  - pruebas automáticas.
- **Una guía de despliegue (`DESPLIEGUE.md`)** con lo que hay que hacer en el panel de Supabase y en el hosting:
  - entradas: link mágico y Google;
  - direcciones de regreso;
  - el secreto de los links;
  - Postgres 15 (P12);
  - publicar las dos apps bajo el mismo dominio (P11);
  - variables de cada app;
  - cómo probar que quedó bien.
- **Las dos apps listas para publicar,** con la dirección del servidor tomada de la configuración.

## Requisitos no funcionales

*   **Seguridad y privacidad:**
    *   **Llaves de los links:** se calculan con HMAC y un secreto que solo conocen las funciones. No se guardan.
    *   **Acceso:** reglas por fila en todas las tablas, permisos por operación, vistas con `security_invoker` y el rol `anon` sin acceso a ninguna tabla.
    *   **El id de la Persona** no sale a ningún navegador.
    *   **Los teléfonos** nunca salen en la página del músico. Solo los ven el líder y los coordinadores.
    *   **Las notas de una persona** solo las ven el líder y los coordinadores.
    *   **No se guarda nada de la IP.**
    *   **Aviso de privacidad** antes de publicar (P8).
*   **Carga:**
    *   **Estimación:** sale de la lluvia de ideas, no de una medición.
    *   **Por ministerio:** unas 20 personas y 50 eventos al año, con 8 a 20 invitaciones por evento. Con 1,000 ministerios son de 400 mil a 1 millón de invitaciones al año, más su historial.
    *   **El pico:** cuando se manda un link, unas 20 lecturas casi al mismo tiempo por evento.
    *   **Índices:** por `ministerio_id` y `evento_id` en todas las tablas que los tienen.
*   **Despliegue y regreso:**
    *   Subir los datos de Riders no borra el navegador ni el respaldo. Si la subida falla, no queda nada a medias.
    *   Riders conserva "Descargar respaldo".
    *   Postgres 15 o más nuevo (P12).

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación | ¿Aceptado? |
| --- | --- | --- | --- |
| Se filtra el secreto de los links | Cualquiera podría armar links válidos | Solo vive en los secretos de las funciones; cambiarlo invalida todos los links (hay que reenviarlos) | Sí, con el procedimiento en `DESPLIEGUE.md` |
| El líder no atiende un aviso del rider | El rider sigue con alguien que dijo "No puedo" | El aviso está arriba del evento en Riders y marcado en el tablero de Management | Sí (decisión del autor) |
| Alguien contesta por otro desde otro teléfono o una ventana privada | Respuesta falsa sin la señal "contestó otro", y ese navegador queda ligado a Juan | Juan la ve si abre su link personal o desde un navegador ya ligado a él, y la corrige; el líder ve el historial | Sí: el link del grupo confía en que nadie conteste por otro |
| iPhone olvida el id del navegador | Un toque más (2 en vez de 1) | Ninguna en la v1; la cookie queda para otra etapa | Sí (decisión del autor) |
| Un evento tentativo se cae | Músicos apartaron una fecha | Se cancela y su link lo dice | Sí (decisión del autor) |
| La función `link` falla al contestar | El músico no sabe si quedó | "No se pudo guardar, intenta otra vez"; nada queda a medias | Sí |
| Riders sin internet (P13) | Riders no abre sin señal | Por decidir: aceptarlo o una copia de solo lectura | **Pendiente del autor** |
| El plan gratis de Supabase pausa los proyectos sin uso | La app no responde | Usar un plan de pago para algo público | Lo decide quien despliega |
| Postgres menor a 15 (P12) | Las vistas no respetarían las reglas | Revisarlo antes de desplegar; si es menor, cambiar las vistas por funciones con `security definer` que filtren por ministerio | Se revisa en el despliegue |
| Una subida de Riders a medias | Datos incompletos en el servidor | Una sola transacción; repetirla no duplica nada | No aplica: queda cubierto |
| Cerrar Riders con cambios sin guardar | Se pierde lo último | El navegador pregunta antes de salir; cada evento se guarda completo o nada | Sí |

## Alternativas consideradas

Cada una se evaluó en la lluvia de ideas, en el borrador o en la revisión. Las decisiones del autor están en la sección "Decisiones clave" del [brief](../../concepts_brief.md) y en "Decisiones tomadas en el borrador y en la revisión". Las evaluaciones de los revisores están en [revision/](../../revision/).

### A. Hacerla solo para el ministerio del autor

*   **A favor:** más rápida de hacer, sin pensar en otros ministerios.
*   **En contra:** no sirve para el público, y las reglas de Kayros terminarían metidas en el producto.
*   **Por qué se descartó (autor):** el producto es público; diseñado alrededor de un ministerio, no le sirve a otros sin rehacerlo.

### B. V1 armada alrededor de la contratación (solicitud → cotización → contrato)

*   **A favor:** ataca el dolor más visible, el contrato que hoy no existe.
*   **En contra:** sin saber quién va, la cotización y el contrato se hacen a ciegas. Además, es lo más grande de construir.
*   **Por qué no es el punto de partida (autor):** primero hay que saber quién va. La contratación es la segunda etapa de esta misma app.

### C. Que el líder solo marque quién va, sin confirmación (como hoy en Riders)

*   **A favor:** cero trabajo para el músico y nada nuevo que construir.
*   **En contra:** el líder sigue preguntando por WhatsApp y no se entera a tiempo de quién confirmó.
*   **Por qué se descartó (autor):** no quita el dolor principal, que es perseguir respuestas.

### D. Un link por persona y por evento

*   **A favor:** la identidad es el link: nadie contesta por otro y cada link se revoca por separado.
*   **En contra:** hay que mandar 8 mensajes a 8 números por cada evento.
*   **Por qué se descartó (autor):** esa fricción es justo la que la app debe quitar. El link personal queda para quien no está en el grupo.

### E. Un link permanente del ministerio

*   **A favor:** se fija una vez en el grupo y cada quien ve todos sus eventos pendientes.
*   **En contra:** quien tenga el link vería todos los eventos del ministerio, y cada evento nuevo igual necesita un aviso al grupo.
*   **Por qué se descartó (autor):** el aviso de cada evento ya lleva su link, y así se expone un solo evento.

### F. Mostrar al grupo quién ya confirmó (como Doodle)

*   **A favor:** puede animar a los que faltan a contestar.
*   **En contra:** quien reciba un link reenviado ve las respuestas de todos.
*   **Por qué se descartó (autor):** la privacidad de cada respuesta pesa más que el empujón.

### G. Servidor mínimo: solo una tabla de respuestas, sin cuentas

*   **A favor:** es lo menos que hay que construir para probar la idea.
*   **En contra:** el líder pierde el acceso si borra su navegador, los coordinadores no ven lo mismo y los datos de Riders siguen sueltos en cada navegador.
*   **Por qué se descartó (autor):** para un producto público, perder el acceso o tener datos sueltos es difícil de recuperar.

### H. El músico existe solo dentro de cada ministerio

*   **A favor:** es más simple y es como funciona Riders hoy.
*   **En contra:** el mismo músico en dos ministerios son dos registros sin relación.
*   **Por qué se descartó (autor):** deja el lugar listo en el modelo por una tabla con solo un id. **Ojo:** en la v1 la Persona no junta a nadie; juntar a la misma persona entre ministerios será trabajo de la etapa de choques (por ejemplo, con teléfono verificado o con cuenta).

### I. Probar antes sin código (Google Form o encuesta de WhatsApp)

*   **A favor:** cuesta cero y prueba si los músicos de otro ministerio contestan.
*   **En contra:** no prueba lo que distingue a la app: los avisos del rider, la reconfirmación y la privacidad entre ministerios.
*   **Por qué se descartó (autor):** el dolor ya es conocido, y la prueba no cubriría lo que distingue al producto.

### J. Una sola app (Riders crece)

*   **A favor:** el evento, la comitiva y el rider en una sola pantalla. Una sola app que mantener.
*   **En contra:** el músico o la banda que solo quiere un rider carga con media app que no usa.
*   **Por qué se descartó (autor):** Riders es para cualquier músico, y Management, para ministerios. Mezclarlas complica a los dos públicos.

### K. Firebase o un servidor propio

*   **A favor:** Firebase pone el hosting en el mismo lugar. Un servidor propio da control total y un costo fijo bajo.
*   **En contra:**
    *   Firebase guarda documentos sueltos, y Persona → Membresía → Invitación es un modelo de relaciones.
    *   Un servidor propio obliga a mantener respaldos, seguridad y actualizaciones.
*   **Por qué se descartó (autor):** la organización ya tiene Supabase.

### L. Mandar los mensajes desde la app (API de WhatsApp Business o SMS)

*   **A favor:** la app sabría si el mensaje llegó y podría mandar recordatorios.
*   **En contra:** cobra por conversación, pide plantillas aprobadas y verificar el negocio.
*   **Por qué se descartó (evaluada por los revisores, aceptada en los no-objetivos):** el líder ya tiene WhatsApp, y un mensaje ya escrito no cuesta nada.

### M. Copiar o sincronizar el almacenamiento del navegador de Riders con el servidor

*   **A favor:** Riders cambiaría menos por dentro.
*   **En contra:** quedan dos fuentes de verdad que se separan, como ya pasó entre el navegador de Memo y el panel (D-097).
*   **Por qué se descartó (evaluada por los revisores, aceptada en los no-objetivos):** una sola fuente de verdad evita perder cambios.

### N. Usar el id del integrante como link del músico

*   **A favor:** ya existe, no hay que crear nada.
*   **En contra:** es fijo, se puede adivinar, sale en los respaldos y no se puede revocar.
*   **Por qué se descartó (evaluada por los revisores):** un link tiene que poder revocarse y no adivinarse.

### O. Que una respuesta cambie el rider por su cuenta

*   **A favor:** el rider siempre coincide con las respuestas, sin que el líder haga nada.
*   **En contra:**
    *   el rider cambia sin que el líder lo vea;
    *   Riders tendría que cambiar su cálculo en 32 lugares;
    *   habría dos fuentes de "quién va".
*   **Por qué se descartó (autor, en la revisión):** el rider tiene que ser predecible. Un aviso con un botón le da al líder el control.

### P. Límite de intentos por IP

*   **A favor:** frena a quien intente adivinar llaves.
*   **En contra:** con el link del grupo, un link viejo puede bloquear a todos los que comparten el WiFi de la iglesia. Con 128 bits, adivinar no es posible en la práctica.
*   **Por qué se descartó (evaluada por los revisores):** adivinar no es posible en la práctica, y el límite sí puede bloquear a gente válida.

--------------------------------------------------------------------------------

## Plan de implementación

Se construye por etapas. Cada etapa termina con sus pruebas pasando y con Memo revisando. Las rutas son relativas a `proyectos/`. **Regla que manda sobre todo:** ningún cambio puede romper lo que hoy funciona en Riders. Los 3 casos de prueba fijos y el modo local se prueban en cada etapa.

### Decisiones mecánicas de este plan

*   **Dónde vive cada cosa:**
    *   **Management** vive en `app-ministerio/`, con su propio git. La carpeta `supabase/` va ahí, con su propio `package.json`.
    *   **Riders** sigue en `app-riders/`, con su git y su GitHub privado.
    *   **Los dos repos viven lado a lado en `proyectos/`.** La prueba de ida y vuelta vive en `app-ministerio/supabase/pruebas/` e importa `servidor.ts` de `../../app-riders/app/src/`. Así Riders no depende del otro repo para compilar ni para sus pruebas. Antes de esa prueba hay que correr `npm install` en `app-ministerio/supabase` y en `app-riders/app`.
*   **Versiones exactas:**
    *   React 18.3.1, Vite 5.4.10, TypeScript 5.6.3 y Vitest 2.1.4, igual que Riders;
    *   `@supabase/supabase-js` 2.45.4;
    *   `@electric-sql/pglite` 0.2.17 (la que se probó);
    *   `postgres` (driver de Postgres para Deno) 3.4.4.
*   **Funciones del servidor:**
    *   la lógica vive en funciones **SQL** (se prueban en PGlite);
    *   las funciones de Supabase (Deno) son envolturas delgadas que validan la entrada y llaman a esas funciones SQL con el tipo `Db` (`query(sql, params)`).
    *   **El driver:** en Supabase, `Db` usa `postgres` con `SUPABASE_DB_URL`; en las pruebas, PGlite.
    *   **Lo que va en TypeScript:** solo el HMAC de las llaves (`_shared/llaves.ts`) y Auth para invitar coordinadores.
*   **Diseño visual:** Management toma el diseño TdD de Riders: copia `styles.css` tal cual, y de `ui.tsx` solo los componentes visuales (`Desplegable`, `ConSugerencias`, botones y tarjetas). Management tiene su propio `Ctx`, porque el de Riders importa `AppData`.
    *   `shortcut:` los archivos copiados se mantienen iguales a mano.
    *   **Cuándo cambiar:** si `styles.css` o los componentes copiados difieren de Riders más de una vez, se pasan a un paquete compartido.
*   **Idioma:**
    *   el líder usa el mismo sistema de Riders (`i18n.ts`, español e inglés);
    *   la página del músico sale en el idioma del teléfono.
*   **Variables de entorno:**
    *   en las apps: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_URL_RIDERS` / `VITE_URL_MANAGEMENT`;
    *   en las funciones: `LINK_SECRETO`, `SUPABASE_DB_URL` y `URL_MANAGEMENT` (para CORS y para armar los links).
*   **Datos de prueba:**
    *   las pruebas usan un respaldo **sin datos reales**, armado con los 3 casos de prueba fijos de Riders (`ejemplos()` de `seed.ts`) más lo que falta para que la prueba sirva (ver archivo 6);
    *   el respaldo real de Memo se prueba en local y se salta si no existe, porque no sale de su máquina.

### Etapa 1 — La base de datos (`app-ministerio/supabase/`)

#### 1. `app-ministerio/supabase/package.json`, `tsconfig.json` y `vitest.config.ts` (Crear)
*   **Qué es:** el proyecto de pruebas del servidor.
*   **Dependencias:** PGlite 0.2.17, Vitest 2.1.4 y TypeScript 5.6.3.
*   **`npm test`:** corre `pruebas/*.test.ts`.

#### 2. `app-ministerio/supabase/migrations/0001_modelo.sql` (Crear)
*   **Qué es:** las tablas del modelo, sin permisos todavía.
*   **`ministerios`:** `nombre`, `contacto`, `descripcion`, `alcance`, `marca` (jsonb), `archivado`, `datos` (jsonb con el resto del `Ministerio`), `ref_riders` (texto) y `version`.
    *   `ref_riders` es único junto con el usuario que lo creó o lo subió (`creado_por`).
*   **`personas`:** `id`.
*   **`membresias`:**
    *   `persona_id`, `ministerio_id`, `tipo` (musico | equipo);
    *   `ref_riders` (texto, único por ministerio), `nombre_mostrar`, `instrumento_funcion`, `contacto` (opcional), `orden` (int);
    *   `ficha` (jsonb), `solo_evento_id` (opcional);
    *   `borrado_en`, `version`.
*   **`cuentas_ministerio`:** `user_id`, `ministerio_id`, `rol` (lider | coordinador).
*   **`eventos`:**
    *   `ministerio_id`, `ref_riders` (único por ministerio), `nombre`, `lugar`, `lugar_maps_url`;
    *   `fecha` (date, puede ir vacía), `fecha_fin` (date, opcional), `hora_llegada` (time, opcional);
    *   `estado` (tentativo | confirmado | cancelado; de entrada `confirmado`);
    *   `notas`, `notas_internas`, `archivado`, `orden`, `borrado_en`;
    *   `link_generacion` (int, empieza en 1), `enviado_al_grupo_en`;
    *   `cambio_anterior` (jsonb con los valores viejos de `fecha`, `fecha_fin`, `lugar` y `hora_llegada`, y cuándo cambiaron);
    *   `fecha_por_revisar` (bool), `version`.
*   **`evento_rider`:** `evento_id` (llave), `datos` (jsonb, el `Evento` completo sin `versiones`), `version`.
*   **`evento_versiones`:** `evento_id`, `numero`, `emitida_en` (= `VersionEmitida.fecha`), `datos` (jsonb, la `VersionEmitida` completa, incluido su `idioma`). Solo se agregan filas.
*   **`puestos`:** `evento_id`, `instrumento_funcion`, `cantidad`.
*   **`pendientes`:** `evento_id`, `texto`, `hecho`, `a_cargo` (membresía, opcional).
*   **`invitaciones`:**
    *   `evento_id`, `membresia_id` (único por par);
    *   `estado` (sin_contestar | confirmo | declino | por_reconfirmar | retirada);
    *   `nota`, `personal_generacion` (int, opcional);
    *   `confirmado_fecha`, `confirmado_fecha_fin`, `confirmado_lugar`, `confirmado_llegada`;
    *   `contesto_otro`, `ultimo_canal`, `actualizado_en`.
*   **`historial_invitacion`:** `invitacion_id`, `estado`, `canal`, `contesto_otro`, `en`.
*   **`dispositivos`:** `ministerio_id`, `huella_dispositivo` (única junto con `ministerio_id`), `membresia_id`, `en`.
*   **Índices:** por `ministerio_id` y por `evento_id`.

#### 3. `app-ministerio/supabase/migrations/0002_acceso.sql` (Crear)
*   **Qué es:** las reglas por fila y los permisos por operación.
*   **Funciones de apoyo:** `es_del_ministerio(ministerio_id)` y `es_lider(ministerio_id)`.
*   **Reglas por fila:** líder y coordinador leen todo lo de sus ministerios y nada de otros. Las filas con `borrado_en` no se devuelven a las apps.
*   **Permisos por operación:**
    *   **Borrar un ministerio:** solo el líder.
    *   **`ministerios`, `membresias`, `eventos` y `evento_rider`:** crear, actualizar y borrar (marcar `borrado_en`) **solo** con las funciones SQL de abajo, que revisan el número de versión. Ninguna app los escribe directo.
    *   **`evento_versiones`:** insertar, líder y coordinador; nadie actualiza, salvo `borrar_datos_persona`.
    *   **`puestos` y `pendientes`:** insertar, actualizar y borrar, líder y coordinador.
    *   **`eventos.link_generacion` e `invitaciones.personal_generacion`:** nadie los actualiza por columna; solo las funciones los aumentan. `enviado_al_grupo_en` sí lo escriben líder y coordinador.
    *   **`invitaciones`:** nadie inserta ni actualiza directo; se cambian con funciones SQL.
    *   **`cuentas_ministerio`, `historial_invitacion`, `personas` y `dispositivos`:** no se escriben desde el navegador. `personas` y `dispositivos` tampoco se leen.
    *   **`anon`:** sin permisos.

#### 4. `app-ministerio/supabase/migrations/0003_reglas.sql` (Crear)
*   **Número de versión:** lo suben las funciones de abajo en cada actualización (no un disparador, para que marcar "enviado al grupo" no haga chocar a nadie). Actualizan con `WHERE version = $v` y, si no encuentran la fila, regresan `choque` con lo que hay en el servidor.
*   **Disparador al cambiar el evento:** si `fecha`, `fecha_fin`, `lugar` u `hora_llegada` cambian (`IS DISTINCT FROM`), guarda los valores viejos en `cambio_anterior` y llama a `recalcular_reconfirmacion(evento_id)`.
    *   Esa función compara la copia de lo confirmado de cada invitación con el evento.
    *   Una invitación en `confirmo` que ya no coincide pasa a `por_reconfirmar`, y una en `por_reconfirmar` que vuelve a coincidir regresa a `confirmo`, las dos con `ultimo_canal = sistema` (criterio 4).
    *   `reconfirmarian` usa la misma comparación, así que la regla de qué campos cuentan vive en una sola función.
*   **Disparador de historial:** es el único que escribe `historial_invitacion`. Con cada invitación nueva y cada cambio de `estado` agrega una línea con `ultimo_canal` y `contesto_otro`.
*   **Funciones SQL de las apps** (`security definer`; cada una revisa `es_del_ministerio`, salvo donde se indica):
    *   **`crear_ministerio(ref_riders, datos)`:** cualquier usuario con sesión. Crea el ministerio y deja al usuario como líder.
    *   **`guardar_ministerio(id, version, cambios)`, `guardar_membresia(id, version, cambios)`, `borrar_membresia(id)`, `borrar_evento(id)`:** regresan `ok` o `choque`. Borrar marca `borrado_en` y pasa sus invitaciones a `retirada`.
    *   **`crear_membresia(ministerio_id, ref_riders?, tipo, ficha, orden?, solo_evento_id?)`:** sin `ref_riders` (Management), usa el uuid; sin `orden`, va al final. crea la Persona y la membresía. Si es invitado de un evento, crea también su invitación en `sin_contestar`. Regresa el uuid y el `ref_riders`.
    *   **`guardar_evento(ministerio_id, ref_riders, base, version_base?, rider, version_rider?)`:**
        *   sin versiones, crea el evento y su `evento_rider`; con versiones, los actualiza;
        *   con `base = null`, no toca ni revisa los datos base (un cambio técnico no choca con uno del tablero), y lo mismo con `rider = null`;
        *   escribe los dos o ninguno;
        *   si alguna versión no coincide, regresa `choque` con lo que hay en el servidor.
    *   **`reconfirmarian(evento_id, nuevos_valores)`:** cuántos confirmados pasarían a `por_reconfirmar`.
    *   **`comitiva_poner(evento_id, membresia_id)`:** crea la invitación en `sin_contestar`, o pasa una `retirada` a `sin_contestar`.
    *   **`comitiva_quitar(evento_id, membresia_id)`:** la pasa a `retirada`.
    *   **`marcar_respuesta(invitacion_id, 'confirmo' | 'declino')`:** con canal `lider` y la copia de lo confirmado.
    *   **`borrar_datos_persona(membresia_id)`:** solo el líder (`es_lider`). Hace lo que dice "Borrar sus datos" en el plan técnico: membresía, notas, `plot[].etiqueta` y copias en `evento_rider.datos` y `evento_versiones`, con esas rutas del JSON.
*   **Funciones SQL del link** (solo las puede ejecutar `service_role`):
    *   **`link_abrir(evento_id)`:** el ministerio (id y nombre), el evento, `cambio_anterior` y la comitiva propuesta (nombre de pila con inicial si se repite, instrumento o función e id de membresía).
    *   **`link_mi_invitacion(invitacion_o_membresia, huella_dispositivo, es_personal)`:**
        *   regresa el estado y `contesto_otro` (nunca la nota);
        *   solo si es el link personal de esa invitación, o si el dispositivo está ligado a esa membresía.
    *   **`contestar_link(evento_id, membresia_id, respuesta, nota, huella_dispositivo, no_es_yo, canal)`:** todo en una transacción.
        *   valida la comitiva y que la invitación no esté `retirada` (si lo está, regresa `ya_no_estas`);
        *   actualiza la invitación (estado, copia de lo confirmado, `ultimo_canal`);
        *   **`contesto_otro`** tiene 4 casos: se prende si el dispositivo ya estaba ligado a otra membresía, o si `no_es_yo`; se apaga si contesta desde el dispositivo ligado a esa misma membresía, o por su link personal;
        *   `respuesta` `voy` → `confirmo` y `no_puedo` → `declino`; el canal es `grupo` o `personal` según el link;
        *   liga el dispositivo.
*   **Vista `avisos_rider`** (`security_invoker = true`):
    *   **Columnas:** `evento_id`, `ministerio_id`, `ref_riders_persona`, `nombre`, `tipo` (musico | equipo) y `aviso` (`declino_y_sigue` | `confirmo_y_no_esta` | `retirada_y_sigue`).
    *   **Cómo se calcula:** cruza `evento_rider.datos -> participaciones[].integranteId` y `-> logistica.equipo` con las invitaciones, por `ref_riders`.

#### 5. `app-ministerio/supabase/migrations/0004_subir_riders.sql` (Crear)
*   **`subir_riders(p jsonb)`**, con `p = { ministerios, instrumentos: { <id del ministerio>: { <id del integrante>: texto } } }` (el instrumento lo calcula Riders con `rolDe`), en una transacción, según la tabla "Cada dato de Riders y a dónde va":
    *   crea ministerios (`ref_riders` = id de Riders), personas y membresías (`ref_riders` = id de Riders, `orden` = posición, `instrumento_funcion` ya calculado por Riders);
    *   crea eventos (estado `confirmado`, `ref_riders` = id de Riders, `orden` = posición), su `evento_rider` y sus `evento_versiones`;
    *   crea las invitaciones `confirmo` con canal `lider` **y su copia de lo confirmado** (para que la primera edición no las mande a reconfirmar);
    *   deja al usuario como líder;
    *   una `fecha` con texto que no es `AAAA-MM-DD` se guarda vacía con `fecha_por_revisar` (una `fecha` vacía se queda vacía, sin marca); el texto original se conserva en `evento_rider.datos`;
    *   una `horarios.llegada` que no es `HH:MM` se guarda vacía (el texto original se conserva en `evento_rider.datos`);
    *   si ese `ref_riders` ya existe **para ese usuario**, salta ese ministerio y lo reporta como "ya estaba en el servidor".

#### 6. `app-ministerio/supabase/seed.sql` y `pruebas/respaldo-prueba.json` (Crear)
*   **`seed.sql`:**
    *   dos ministerios, un líder y una coordinadora;
    *   un evento tentativo y uno confirmado, con puestos, pendientes e invitaciones en cada estado;
    *   un `evento_rider` que genera cada tipo de aviso.
*   **`respaldo-prueba.json`:** los 3 casos de prueba fijos de Riders (`ejemplos('es')`) más versiones emitidas, equipo técnico, `logistica.equipo`, `marca`, fechas reales, una fecha que no se entiende y un integrante movido de lugar.
*   **Sin datos reales.**

#### 7. `app-ministerio/supabase/pruebas/pglite.ts` (Crear)
*   **Qué es:** prepara la base de prueba.
*   **Lo que hace:**
    *   crea el esquema `auth`, `auth.uid()` leyendo `request.jwt.claim.sub` y los roles `anon`, `authenticated` y `service_role`;
    *   aplica las migraciones en orden;
    *   exporta `nuevaBase()` y `comoUsuario(id)`.

#### 8. `app-ministerio/supabase/pruebas/acceso.test.ts` (Crear)
*   **Ver y no ver:**
    *   un líder ve solo su ministerio;
    *   el ministerio A no ve nada de B, tampoco por `avisos_rider`;
    *   `anon` no lee ninguna tabla ni vista;
    *   lo borrado (`borrado_en`) no se devuelve.
*   **Qué puede hacer una coordinadora:**
    *   **No puede:** borrar el ministerio, escribir `cuentas_ministerio`, cambiar `link_generacion`, escribir una invitación directo, usar `borrar_datos_persona` ni las funciones del link.
    *   **Sí puede:** usar `crear_membresia`, `guardar_evento`, `comitiva_poner`, `comitiva_quitar` y `marcar_respuesta`.
*   **Versiones:** `guardar_membresia` con versión vieja regresa `choque` y no escribe; `guardar_evento` con una versión vieja en cualquiera de las dos partes no escribe ninguna; con `base = null` no choca con un cambio del tablero; borrar marca `borrado_en` y pasa sus invitaciones a `retirada`.
*   **Historial:** cada invitación nueva y cada cambio de estado deja una sola línea, con su canal, y no se puede editar.
*   **Reconfirmar:**
    *   cambiar la hora de llegada pasa a `por_reconfirmar` a los confirmados y guarda `cambio_anterior`;
    *   regresarla los devuelve a `confirmo`;
    *   guardar el mismo valor no hace nada;
    *   `reconfirmarian` da el mismo número.
*   **Avisos:** `avisos_rider` regresa los tres tipos del seed y ninguno para `por_reconfirmar`.
*   **Borrar sus datos:** después de `borrar_datos_persona` no quedan su nombre, contacto, teléfono, ficha ni notas en membresías, invitaciones, `plot[].etiqueta`, `evento_rider.datos` ni `evento_versiones`, y el historial sigue completo.
*   **Subir datos:**
    *   `subir_riders` con `respaldo-prueba.json` da los mismos integrantes, eventos y versiones que trae el respaldo, y ningún aviso;
    *   subirlo dos veces no duplica nada.
*   **Contestar:**
    *   abrir no escribe;
    *   contestar deja una sola línea de historial con canal `grupo`;
    *   `contesto_otro` en sus 4 casos (dispositivo de otra persona, "¿No eres…?", su propio dispositivo, su link personal);
    *   `link_mi_invitacion` regresa vacío desde un dispositivo de otra persona;
    *   una membresía fuera de la comitiva no entra, y una `retirada` recibe `ya_no_estas`.

### Etapa 2 — Las funciones del servidor

#### 9. `app-ministerio/supabase/functions/_shared/llaves.ts` (Crear)
*   **`llaveGrupo(secreto, eventoId, generacion)` y `llavePersonal(secreto, invitacionId, generacion)`:** HMAC-SHA-256 truncado a 16 bytes, en base64url, con el tipo dentro del mensaje.
*   **`leerToken(texto)`:** separa `<uuid>.<llave>`.
*   **`compara(a, b)`:** compara en tiempo constante.
*   **`vigente(fecha, fechaFin, hoy)`:** falso si `hoy` es más de 2 días después de `fechaFin ?? fecha`.

#### 10. `app-ministerio/supabase/functions/_shared/db.ts` (Crear)
*   **Qué es:** el tipo `Db` con `query(sql, params)`.
*   **Implementaciones:** `dbPostgres(url)` (driver `postgres`) y `dbPglite(base)` (para pruebas).

#### 11. `app-ministerio/supabase/functions/link/index.ts` (Crear)
*   **Qué es:** la función pública.
*   **Contrato:**
    *   **`GET ?t=<id>.<llave>&tipo=grupo|personal`** → `{ ministerio: { id, nombre }, evento: { nombre, fecha, fechaFin, lugar, horaLlegada }, cambioAnterior: { fecha?, fechaFin?, lugar?, horaLlegada?, en } | null, comitiva: [{ membresiaId, nombre, instrumento }], elegido?: membresiaId }`.
        *   **Errores:** `{ error: 'link_no_sirve' | 'evento_cancelado' | 'ya_no_estas' }`.
    *   **`GET ?t=…&membresia=<id>&dispositivo=<id>`** → `{ estado, contestoOtro } | {}`.
    *   **`POST { t, tipo, membresiaId, respuesta: 'voy' | 'no_puedo', nota, dispositivo, noEsYo }`** → `{ ok: true } | { error }`.
*   **Lo que hace:** valida la llave con `llaves.ts` y llama a las funciones SQL del link.
*   **CORS:** solo `URL_MANAGEMENT`.

#### 12. `app-ministerio/supabase/functions/link-lider/index.ts` (Crear)
*   **Qué es:** función para usuarios con sesión.
*   **Antes de cada acción:** revisa `es_del_ministerio` del evento.
*   **Contrato:** `POST { accion, eventoId?, invitacionId? }` → `{ url }`.
*   **Acciones:**
    *   `ver`: el link vigente del grupo;
    *   `nuevo`: aumenta `link_generacion`;
    *   `personal`: el link personal; si no tenía, pone `personal_generacion = 1`;
    *   `personal-nuevo`: aumenta `personal_generacion`.

#### 13. `app-ministerio/supabase/functions/coordinadores/index.ts` (Crear)
*   **Cómo quedó al construirse:** la lógica de `link-lider` y de `coordinadores` vive junta en `_shared/lider.ts`; la conexión real (driver `postgres`, Auth de Supabase y variables) vive en `_deno/entorno.ts`. Cada `index.ts` es una línea.
*   **Qué es:** función solo para el líder (`es_lider`).
*   **`POST { accion: 'invitar', ministerioId, correo }`:**
    *   busca la cuenta;
    *   si no existe, la crea con la invitación por correo de Supabase Auth;
    *   agrega la fila `coordinador`.
*   **`POST { accion: 'quitar', ministerioId, userId }`:** borra la fila, no la cuenta.

#### 14. `app-ministerio/supabase/pruebas/funciones.test.ts` (Crear)
*   **Llaves:**
    *   una llave inventada, con un carácter cambiado o de una generación anterior → `link_no_sirve`;
    *   2 días después del fin sirve, y al tercero ya no;
    *   `ver` dos veces da el mismo link;
    *   `nuevo` invalida el anterior y no toca los personales;
    *   `personal-nuevo` invalida el personal y no toca el del grupo.
*   **Coordinadores,** con un Auth de mentira:
    *   invitar a un correo nuevo y a uno existente;
    *   un coordinador no puede invitar;
    *   quitar no borra la cuenta.

### Etapa 3 — La app Management (`app-ministerio/app/`)

**Cómo quedó al construirse (2026-11-28):**
- Las pantallas solo hablan con la interfaz `Api` (`src/api.ts`), que tiene dos formas:
  - **`api-supabase.ts`:** el servidor real. Se usa si existen `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
  - **`api-demo.ts`:** modo demo. Corre en el navegador la misma base (PGlite) con las mismas migraciones, reglas por fila, funciones SQL y funciones del servidor (`_shared`), con los datos de `seed.sql`. Sirve para probar todo sin desplegar.
- Se agregó `0005_correo_cuentas.sql` (el correo de cada cuenta, para mostrar quién es coordinador).
- Un evento nuevo pide elegir su estado (tentativo o confirmado); no se supone.


#### 15. `app-ministerio/app/package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` y `.env.example` (Crear)
*   **Puerto:** 5179 (Riders usa el 5178).
*   **`.env.example`:** con las variables de la app, sin valores reales.

#### 16. `app-ministerio/app/src/supabase.ts` (Crear)
*   Un solo cliente de Supabase.

#### 17. `app-ministerio/app/src/Entrar.tsx` (Crear)
*   Link mágico al correo y "Entrar con Google".
*   Sin ministerio: crear uno (`crear_ministerio`) o ir a Riders a subir sus datos.

#### 18. `app-ministerio/app/src/Tablero.tsx` (Crear)
*   **Eventos por fecha,** con filtro por estado.
*   **Lo que muestra cada evento:**
    *   confirmados sobre propuestos;
    *   lo que falta según los puestos (por ejemplo, "Falta: bajo");
    *   pendientes abiertos;
    *   "Contestó otro";
    *   "El rider no coincide con la comitiva" si hay filas en `avisos_rider`.
*   **"Sin respuesta":** lista aparte, por fecha del evento.

#### 19. `app-ministerio/app/src/Evento.tsx` (Crear)
*   **Datos del evento:** nombre, fecha, fecha final, lugar, hora de llegada y estado.
    *   Un evento nuevo se crea con `guardar_evento` y un bloque técnico vacío.
    *   Antes de guardar un cambio de fecha, fecha final, lugar u hora de llegada, llama a `reconfirmarian`; si regresa más de 0, pregunta "Se pedirá reconfirmar a N personas".
*   **Puestos:** agregar, editar y borrar.
*   **Comitiva:**
    *   `comitiva_poner` y `comitiva_quitar`;
    *   "Agregar invitado" con `crear_membresia(…, solo_evento_id)`;
    *   el estado de cada quien con su historial.
*   **Pendientes:** agregar, palomear, asignar y borrar.
*   **Botones:**
    *   "Mandar por WhatsApp": `link-lider` `ver`, `wa.me` y escribe `enviado_al_grupo_en`;
    *   "Copiar link" y "Sacar link nuevo";
    *   "Link personal" y "Sacar link personal nuevo";
    *   "Marcar respuesta" (`marcar_respuesta`);
    *   "Ver rider", que abre `VITE_URL_RIDERS/#/evento/<ref_riders>`.

#### 20. `app-ministerio/app/src/Integrantes.tsx` (Crear)
*   **Membresías** del ministerio, con contacto opcional.
*   **Crear:** con `crear_membresia`.
*   **Editar:** con `guardar_membresia`. Si alguien guardó antes, sale la ventana "Esto lo cambió otra persona: [Ver lo de la otra persona] / [Quedarme con lo mío]".
*   **Borrar:** con `borrar_membresia` (la misma regla que en Riders).
*   **"Borrar sus datos":** solo el líder.

#### 21. `app-ministerio/app/src/Coordinadores.tsx` (Crear)
*   Invitar y quitar con la función `coordinadores`. Solo la ve el líder.

#### 22. `app-ministerio/app/src/Musico.tsx` (Crear)
*   **Rutas públicas:** `#/r/<evento_id>.<llave>` y `#/p/<invitacion_id>.<llave>`.
*   **Lo que muestra:**
    *   el evento y "qué cambió";
    *   la lista de nombres, o el nombre ya elegido;
    *   "Voy" / "No puedo" y la nota opcional;
    *   la respuesta anterior (sin la nota) y "Contestó otro" solo cuando la función los regresa.
*   **El id del navegador:** se guarda en `localStorage` con la clave `disp:<ministerio.id>`.
*   **Mensajes:**
    *   "Este link ya no sirve";
    *   "Este evento se canceló";
    *   "Ya no estás en este evento";
    *   "No estás en la comitiva de este evento";
    *   "Contestó otro";
    *   "No se pudo guardar, intenta otra vez".
*   **Idioma:** el del teléfono, con un botón para cambiarlo.

#### 23. `app-ministerio/app/src/i18n.ts`, `ui.tsx` y `styles.css` (Crear)
*   **`i18n.ts`:** textos en español e inglés, con el formato de Riders.
*   **`styles.css` y los componentes de `ui.tsx`:** copiados de Riders como dice "Decisiones mecánicas", con un `Ctx` propio. `BotonTema` y `tema.ts` no se copian.

#### 24. `app-ministerio/app/src/estado.test.ts` (Crear)
*   **Lo que falta:** el texto según los puestos (por ejemplo, "Falta: bajo").
*   **El mensaje de WhatsApp.**
*   **El idioma:** desde `navigator.language`.
*   **El nombre de pila:** con inicial cuando se repite.
*   **"Qué cambió":** el texto que arma la página a partir de `cambioAnterior` (el servidor no redacta textos).

### Etapa 4 — Riders con el servidor (`app-riders/app/`)

Cada archivo de esta etapa se prueba con el modo local primero: si el modo local cambia en algo, el cambio está mal.

#### 25. `app-riders/app/src/servidor.ts` (Crear)
*   **Qué es:** la capa del modo servidor. Son funciones puras más un objeto que habla con Supabase.
*   **`armarAppData(filas)`:**
    *   aplica la "Regla general" (jsonb con las columnas no vacías encima) y la conversión de vacíos;
    *   ordena por `orden`;
    *   completa lo que nació en Management como dice "Cada dato de Riders y a dónde va" (`eventoVacio`, `ministerioVacio`, `partes: []`);
    *   los invitados de un evento entran con `soloEventoId`.
*   **`cambiosParaGuardar(antes, despues, versiones)`:**
    *   compara por id contra lo último que el servidor confirmó y regresa, en orden, la lista de llamadas de la tabla de "Riders con el servidor": crear, actualizar, borrar, mover, emitir versión;
    *   manda `base = null` o `rider = null` en `guardar_evento` cuando esa parte no cambió;
    *   calcula `instrumento_funcion` con `rolDe(integrante, 'es')`.
*   **`mapaIds`:** id de Riders → uuid, llenado con lo que regresan las funciones de crear.
*   **`versiones`:** un mapa id → número de versión, fuera del `AppData`.
*   **`buscarDatosLocales()`:** recorre `riders-usuarios` y `claveDatos(u.id)` (con su correo y su fecha) y `riders-v0` (como "Datos sin cuenta", sin fecha). Usa `leer` y `valido` de `store.ts`, que se exportan.

#### 26. `app-riders/app/src/store.ts` (Modificar)
*   **Modo local:** `useStore` actual se queda **igual** y se renombra internamente `useStoreLocal`. Se exportan `leer` y `valido`.
*   **Modo servidor:** `useStoreServidor(sesion)`.
*   **La firma de hoy no cambia:** `useStore(KEY)` regresa `data`, `setData`, `update`, `choque: boolean`, `resolverChoque(usarLaOtra: boolean)`, `guardado` y `fallo`, como hoy. Solo se agregan `choqueDe?: string` (qué chocó), `cargando` y `errorCarga`.
*   **Cómo elige el modo:** con `useSesion()` (archivo 28). Las preferencias del modo servidor (`idioma`, `modo`, `favoritos` y `actualId`) se guardan en `riders-prefs:<id de la cuenta>`.
    *   **Al guardar:** espera 400 ms después del último cambio, llama a `cambiosParaGuardar` y manda las llamadas en orden. Si falla por red o por permiso, hace lo que dice "Si un guardado falla" en el plan técnico.
    *   **Si hay choque:** `choque = true` y `choqueDe` dice qué chocó. `resolverChoque(true)` toma lo de la otra persona; `resolverChoque(false)` vuelve a guardar lo propio sobre la versión nueva.
    *   **Reconfirmar:** puede detener el guardado de un evento mientras se espera la respuesta (archivo 31).
    *   **Al cerrar o esconder la página:** `pagehide` y `visibilitychange` mandan lo pendiente. Si queda algo pendiente, `beforeunload` pregunta.
    *   **Entre pestañas:** en lugar del evento `storage`, al volver a la pestaña (`visibilitychange`) recarga si no hay pendientes.

#### 27. `app-riders/app/src/App.tsx` (Modificar)
*   **Quién es el usuario:** en modo local, `usuarioActual()` como hoy; en modo servidor, la sesión de `useSesion()`. Mientras `useSesion()` carga, muestra "Cargando…".
*   **Mientras carga los datos:** con `cargando`, muestra "Cargando…"; con `errorCarga`, el error y "Reintentar". En los dos casos, no muestra la pantalla de empezar.
*   **Servidor vacío con datos en el navegador:** muestra "Tienes datos en este navegador" con [Subir al servidor] y [Seguir sin cuenta].
*   **El aviso de choque** (el que hoy dice "otra pestaña") usa `choqueDe` cuando existe: "Este evento lo cambió otra persona".
*   **"Eliminar ministerio":** solo si el rol es líder (en modo local, siempre).
*   **Conteos** de integrantes: no cuentan a quienes tienen `soloEventoId`.
*   **`#/evento/<id>`:** si el evento es de otro ministerio, cambia `actualId` a ese ministerio.
*   **"Restaurar respaldo" en modo servidor:** llama a `subir_riders` (agrega, nunca reemplaza). Antes de hacerlo, el aviso de `restaurarSeguro` dice "se agregan como ministerios nuevos".
*   **"Cargar ejemplos" y "empezar":** no cambian; la capa crea lo que haga falta.

#### 28. `app-riders/app/src/sesion.ts` (Crear), `cuentas.ts`, `Entrar.tsx` y `Perfil.tsx` (Modificar)
*   **`useSesion()`** (nuevo): regresa `{ cargando, modo: 'local' | 'servidor', usuario }`.
    *   Sin `VITE_SUPABASE_URL`, siempre `local`.
    *   Con Supabase, lee la elección guardada en `riders-modo` y la sesión.
*   **Modo local:** las cuentas de mentira (D-093) se quedan tal cual.
*   **`Entrar.tsx`:** con Supabase, ofrece entrar con link mágico o Google, o "Usar sin cuenta (en este navegador)", que abre la entrada de hoy. El texto `entrarMaqueta` solo sale en modo local.
*   **`Perfil.tsx`:**
    *   en modo servidor, el nombre y la fecha de alta salen de la sesión (`user_metadata.nombre` y `created_at`), y cambiar el nombre actualiza `user_metadata`;
    *   `perfilMaqueta` solo sale en modo local;
    *   los conteos no cuentan a los invitados de un evento.
*   **"Subir mis datos al servidor"** (en "Mi perfil"):
    *   muestra lo que encuentra `buscarDatosLocales()`, con el que coincide por correo ya marcado;
    *   acepta un respaldo (`leerRespaldo`);
    *   llama a `subir_riders` y muestra lo que subió y lo que "ya estaba en el servidor".

#### 29. `app-riders/app/src/model.ts` (Modificar)
*   `Integrante` y `MiembroEquipo` agregan `soloEventoId?: string`. Nada más cambia.

#### 30. `app-riders/app/src/Roster.tsx` (Modificar)
*   Las listas del ministerio esconden a quienes tienen `soloEventoId`.

#### 31. `app-riders/app/src/Evento.tsx` (Modificar)
*   **Avisos del rider:** arriba del evento, una banda a partir de `avisos_rider` (solo en modo servidor).
    *   Cada aviso tiene su botón: [Quitar del rider] o [Agregar].
    *   El botón hace lo mismo que hoy hace la casilla "¿Quiénes van?" con esa persona.
*   **Invitados de un evento:** el componente `Quien` ("¿Quiénes van?"), la lista del equipo del evento, el botón "Todos" (músicos y equipo) y sus conteos solo toman a quienes no tienen `soloEventoId`, o lo tienen igual al de este evento.
*   **Reconfirmar** (solo en modo servidor): al salir del campo de fecha, fin, lugar u hora de llegada, o al elegir una sugerencia de lugar, llama a `reconfirmarian`. Si regresa más de 0:
    *   detiene el guardado de ese evento;
    *   pregunta "Se pedirá reconfirmar a N personas";
    *   si el líder cancela, el campo regresa a su valor anterior.
*   **Lo que no cambia:** `quienesVan` y `equipoDelEvento`.

#### 31b. `app-riders/app/src/calc.ts` (Modificar, mínimo)
*   **`rolDe(integrante, lang)`:** se exporta, sacando el código que hoy está dentro de `comitiva()`, y `comitiva()` lo usa.
*   **Nada más cambia.** Las pruebas fijas vigilan que el resultado siga igual.

#### 32. `app-riders/app/src/i18n.ts` (Modificar)
*   **Textos nuevos:**
    *   los 3 avisos del rider;
    *   "Subir mis datos al servidor" y sus mensajes;
    *   "Se pedirá reconfirmar a N personas";
    *   la ventana de choque ("Este evento lo cambió otra persona", [Ver lo de la otra persona] / [Quedarme con lo mío]);
    *   "Cargando…" y "Reintentar";
    *   "Usar sin cuenta (en este navegador)" y "Tienes datos en este navegador";
    *   el aviso nuevo de "Restaurar" en modo servidor ("se agregan como ministerios nuevos").

#### 33. `app-riders/app/package.json` y `.env.example` (Modificar / Crear)
*   **`package.json`:** `@supabase/supabase-js` 2.45.4. Nada más.
*   **`.env.example` (Crear):** las variables de la app, sin valores reales.

#### 34. `app-riders/app/src/servidor.test.ts` (Crear) y `app-ministerio/supabase/pruebas/riders-ida-y-vuelta.test.ts` (Crear)
*   **En Riders, sin base de datos** (`servidor.test.ts`), cada fila de la tabla "Lo que hace el líder en Riders" produce la llamada esperada:
    *   crear, editar, mover y borrar un integrante;
    *   crear, duplicar y borrar un evento;
    *   emitir una versión;
    *   crear un ministerio.
*   **Choques:** una versión vieja da `choque` de esa cosa y no toca las demás.
*   **Si falla la red:** las llamadas siguientes esperan, `fallo` sale, y se reintentan.
*   **Invitados de un evento:** salen en ese evento y no en las listas ni en los conteos.
*   **Lo que nace en Management:** una membresía y un evento sin ficha se completan con `eventoVacio` y `partes: []`, sin errores.
*   **En `app-ministerio/supabase/pruebas/`, con PGlite** (`riders-ida-y-vuelta.test.ts`):
    *   `respaldo-prueba.json` → `subir_riders` → `armarAppData` da un `AppData` igual al original, salvo `idioma`, `actualId`, `migraciones` y `favoritos`, que se quedan en el navegador;
    *   los canales (`calc.ts`), el plot y las versiones de cada evento quedan idénticos;
    *   con los datos reales, solo en local: la misma ida y vuelta con `respaldos/riders-memo-2026-11-27.json`, que se salta si el archivo no existe.

#### 35. `app-riders/app/src/calc.test.ts` y las pruebas actuales (sin cambios)
*   Los 3 casos de prueba fijos y todas las pruebas de hoy tienen que pasar sin tocarlas. Corren en modo local.

#### 36. `app-riders/DECISIONES.md` (Modificar)
*   Se registra la decisión de conectar Riders al servidor con modo local intacto, la capa `servidor.ts` y los avisos del rider, con referencia a este diseño.

### Etapa 5 — Entrega

#### 37. `app-ministerio/DESPLIEGUE.md` (Crear)
*   **Supabase:**
    *   confirmar Postgres 15 o más nuevo (P12);
    *   aplicar las migraciones en orden;
    *   activar link mágico y Google, con las direcciones de regreso;
    *   revisar el correo de invitación;
    *   desplegar las funciones `link`, `link-lider` y `coordinadores`;
    *   crear `LINK_SECRETO` y documentar qué pasa si se filtra (todos los links sirven a quien lo tenga) o si se cambia (todos dejan de servir y hay que reenviarlos);
    *   poner `SUPABASE_DB_URL` y `URL_MANAGEMENT`;
    *   usar un plan de pago de Supabase (el gratis pausa los proyectos sin uso).
*   **Las dos apps:** bajo el mismo dominio (P11), con sus variables.
*   **Lista de revisión de lo que PGlite no cubre:**
    *   entrar con correo y con Google;
    *   invitar a un coordinador;
    *   abrir el link desde WhatsApp en iPhone y en Android;
    *   CORS;
    *   cada función real;
    *   "Ver rider" sin volver a entrar;
    *   el modo servidor de Riders con un ministerio de prueba antes de subir datos reales.

#### 38. `app-ministerio/README.md` (Crear)
*   **Cómo correr en local:** Management, el servidor y las pruebas (`npm test`).
*   **Qué es cada carpeta.**
*   **Dónde está el diseño.**

### Plan de verificación

*   **Compilar:** `npm run build` en `app-ministerio/app` y en `app-riders/app`, sin errores de TypeScript.
*   **Pruebas:** `npm test` en `app-ministerio/supabase`, `app-ministerio/app` y `app-riders/app`.
*   **Criterios de aceptación:**
    *   en automático (archivos 8, 14, 24 y 34):
        *   3, el rider avisa y no cambia solo;
        *   4, reconfirmar cuando cambia fecha, lugar u hora de llegada;
        *   5, links revocables y difíciles de adivinar;
        *   6, permisos por rol;
        *   7, nada se pierde de Riders;
    *   a mano en el navegador, en celular y en escritorio:
        *   1, armar el evento y mandar el link en menos de 3 minutos;
        *   2, contestar en 2 toques (1 si el navegador ya recuerda a la persona);
    *   ya desplegado, en 2 eventos reales: 8, uso en eventos reales.
*   **Riders sin romperse:**
    *   todas las pruebas actuales pasan sin tocarlas;
    *   el modo local se prueba con las herramientas del proyecto Riders: `/probar-riders` (prueba en `prueba.localhost` con una copia del respaldo, sin tocar los datos de Memo) y `revisor-decisiones` (revisa el cambio contra `DECISIONES.md`);
    *   el modo servidor se estrena con un ministerio de prueba antes de subir los ministerios reales.
*   **Lo que solo se puede probar desplegado:** la lista de revisión de `DESPLIEGUE.md`.

--------------------------------------------------------------------------------

*Drafted with EGM*
