# App del ministerio: eventos, comitiva y confirmación por link

*   **Autor:** Memo Vargas
*   **Estado:** Borrador
*   **Fecha:** 2026-11-28
*   **Parte de:** [concepts_brief.md](concepts_brief.md) (todas las decisiones de aquí salen de su sección "Decisiones clave")

--------------------------------------------------------------------------------

## Resumen

Una app web pública para cualquier ministerio de música. En la v1, el líder y sus coordinadores ven en un solo lugar:
- sus eventos;
- lo que necesita cada uno;
- quién va a cada uno.

El líder propone la comitiva de cada evento y manda **un solo link al grupo de WhatsApp** del ministerio. Cada músico abre el link, toca su nombre y contesta "Voy" o "No puedo", sin crear cuenta. El líder ve el estado de cada persona, y el rider del evento sale solo con los que confirmaron.

Es hermana de **Riders** (la app de riders y stage plots) y comparte con ella la misma memoria: el ministerio, sus personas y sus eventos viven en un servidor, y las dos apps los leen de ahí.

## El problema

Hoy un líder de ministerio arma cada evento a mano, casi siempre por WhatsApp:

- **No sabe a tiempo quién va.** Pregunta uno por uno quién puede ir, junta las respuestas en su cabeza o en una nota, y persigue a quien no contesta.
- **La lista de quién va no está conectada con nada.** Si alguien se baja, el rider, el plot y la logística siguen contando con esa persona hasta que alguien se acuerda de cambiarlos. En Riders hoy "¿Quiénes van?" es una casilla que marca el líder y nadie confirma.
- **Los cambios no llegan a todos.** Si se mueve la hora de llegada o el lugar, el líder no sabe quién ya se enteró y quién sigue con el dato viejo.
- **Los coordinadores no ven lo mismo que el líder.** Cada quien tiene su versión, y Riders hoy guarda todo en el navegador de una sola persona.
- **Los músicos están en varios ministerios.** El mismo bajista toca con el ministerio A y con el B. Hoy son dos registros sin relación, y nadie puede ver que se le empalman fechas.

**La propuesta:** un tablero del líder conectado a un link por evento. La respuesta de cada músico cae en un registro propio (la Invitación) que alimenta el estado del evento y el rider. Todo vive en un servidor, para que el líder y los coordinadores vean lo mismo desde cualquier teléfono o computadora.

## Objetivos

Cada objetivo corresponde a un criterio de aceptación que Memo aprobó (brief, Pregunta 7).

1. **Armar y avisar rápido.** El líder crea un evento, propone 8 personas y manda un solo link al grupo en menos de 3 minutos.
2. **Contestar sin fricción.** El músico abre el link en su teléfono sin cuenta, toca su nombre y contesta en 2 toques, o en 1 si su navegador ya lo recuerda. El líder ve el cambio al recargar.
3. **Rider exacto.** En el rider salen solo los que confirmaron. Si alguien declina, sale del rider.
4. **Reconfirmar cuando algo importa.** Si cambia la fecha, el lugar o la hora de llegada, los que confirmaron pasan a *por reconfirmar* y siguen en el rider mientras contestan.
5. **Links que no se pueden abusar.** Un link revocado, caducado o inventado dice "Este link ya no sirve" y no cambia nada. Contestar por otra persona requiere tocar "¿No eres Juan?" y queda en el historial.
6. **Roles claros.** Un coordinador arma la comitiva y manda links, pero no puede borrar el ministerio ni manejar coordinadores.
7. **Nada se pierde de Riders.** Un ministerio pasa desde el respaldo de Riders con los mismos integrantes y eventos.
8. **Éxito real.** En 2 eventos reales, el líder no tuvo que preguntar uno por uno y al menos el 80% de los músicos contestó por el link.

## No-objetivos (v1)

*   **Contratación (segunda etapa, en esta misma app):** link para que un cliente pida fecha, cotización, contrato y pagos. **No se corta:** es la siguiente etapa de Management y tendrá su propio documento de diseño. El modelo ya la espera como parte del evento (la solicitud crea un evento *tentativo*).
*   **Choques de fechas entre ministerios.** El modelo ya tiene una Persona única para permitirlos después, pero en la v1 nadie junta personas entre ministerios ni se muestran choques.
*   **Mandar mensajes desde el servidor** (WhatsApp Business, SMS, correo automático, notificaciones). El líder manda el link desde su propio WhatsApp.
*   **Avisos y recordatorios automáticos.**
*   **Fecha límite para contestar** y **"solo puedo un día"** en eventos de varios días.
*   **Varios líderes por ministerio** y **permisos finos** (por ejemplo, coordinadores que no vean teléfonos).
*   **Mostrar a todo el grupo quién ya confirmó.** La página del grupo muestra solo nombres.
*   **Basarse en Monday o Google Calendar.** Son herramientas del ministerio del autor, no del producto.
*   **Sincronizar en automático** el almacenamiento del navegador de Riders con el servidor. Los datos de Riders se importan una sola vez.

## Decisiones tomadas durante el draft

*   **2026-11-28 · "Lo que necesita cada evento" son tres cosas** (decisión del autor):
    *   **Puestos** que hay que cubrir (instrumento o función y cuántos). El tablero muestra "Falta: bajo". **Opcionales:** un evento sin puestos funciona igual.
    *   **El rider** de Riders, calculado solo con los que confirmaron. No es un campo nuevo.
    *   **Pendientes del evento:** una lista de cosas por resolver con palomita y, si se quiere, alguien a cargo. **Empieza vacía.**
*   **2026-11-28 · Estados del evento: tentativo, confirmado y cancelado** (decisión del autor):
    *   **"Tentativo" solo lo ven el líder y los coordinadores.** Sirve para cargar una fecha que les pidieron y armar la comitiva antes de cerrarla.
    *   **El músico no ve "tentativo":** su link solo le pide "Voy" / "No puedo", igual que en un evento confirmado. No existe un "tal vez".
    *   Si un evento tentativo se cae, se cancela y los links dicen "Este evento se canceló".
    *   **Riesgo aceptado:** un músico puede apartar una fecha que luego no se hace.
*   **2026-11-28 · Dos apps con el mismo servidor** (decisión del autor):
    *   **Riders** sigue siendo la app de riders, para cualquier músico.
    *   **Management** es una app aparte para los ministerios.
    *   Las dos usan la misma cuenta y los mismos datos: lo que se confirma en Management aparece en el rider.
*   **2026-11-28 · Supabase de la organización, y el código se entrega listo para subir** (decisión del autor):
    *   El servidor es el **Supabase que la organización ya tiene**.
    *   Memo no lo sube. **Todo el código se hace aquí** y se entrega listo para que la persona encargada lo suba a Supabase y publique las dos apps.
    *   Por eso todo lo del servidor tiene que vivir **como archivos**: tablas, reglas de acceso, funciones y configuración, más una guía de despliegue. Nada se configura a mano en el panel sin que quede escrito.
*   **2026-11-28 · Orden de las etapas de Management** (decisión del autor): "después" no quiere decir "fuera del proyecto". La app crece por etapas: **1)** organización del ministerio (este documento) → **2)** contratación (link del cliente, cotización, contrato, pagos), con su propio documento de diseño → **3)** lo que siga.
*   **2026-11-28 · Pruebas sin Docker, con PGlite** (decisión del autor): el servidor se prueba con una base Postgres que corre dentro de las pruebas (`@electric-sql/pglite`, por npm), imitando lo de Supabase (`auth.uid()`, roles `anon` y `authenticated`). **Verificado ese mismo día** con una prueba chica: las reglas por fila funcionan (un usuario ve solo su ministerio, otro no ve nada y `anon` queda bloqueado). **No cubre:** las funciones tal como corren en Supabase, las cuentas ni los correos. Eso va en la lista de revisión de `DESPLIEGUE.md`.
*   **2026-11-28 · El músico invitado existe solo en ese evento** (decisión del autor):
    *   Se agrega dentro del evento con nombre, instrumento, contacto opcional y su ficha técnica, y recibe un link personal.
    *   No aparece en la lista del ministerio. Si se le vuelve a llamar, se captura otra vez.
    *   **Cómo se guarda** (decisión mecánica): como una membresía oculta, ligada a ese evento (`solo_evento_id`), con su propia Persona. Así la invitación, el rider y la ficha funcionan igual que con cualquier integrante.
*   **2026-11-28 · La página del músico sale en el idioma de su teléfono** (decisión del autor): inglés si el teléfono está en inglés, español en cualquier otro caso, con un botón para cambiarlo.
*   **2026-11-28 · Cotejo con el brief** (decisión del autor: se queda lo del draft):
    *   la Persona es solo un id, y el contacto vive en la membresía;
    *   las membresías se archivan y, si la persona lo pide, se borran su nombre y su contacto y el historial queda anónimo;
    *   Riders conserva sus participaciones como datos técnicos por persona, y quién va sale solo de las invitaciones.

## Preguntas abiertas

Lo que falta cerrar. **Ninguna detiene el código**: son de quien despliega o se necesitan antes de publicar.

*   **P9 · Dominio de la página del músico** (para quien despliega): ver "La marca del dispositivo" en el plan técnico.
*   **P7 · Nombre y dominio del producto público.** Riders hoy vive en `riders.tiempodedios.mx`.
*   **P8 · Aviso de privacidad** (LFPDPPP) antes de publicar, porque se guardan teléfonos de personas sin cuenta.

## Recorridos clave del usuario

### R1: El líder arma un evento y avisa al grupo

*   **Dado:** el líder tiene cuenta y un ministerio con 12 integrantes.
*   **Cuando:** crea el evento con fecha, lugar y hora de llegada; propone a 8 personas, y toca "Mandar por WhatsApp".
*   **Entonces:** se abre su WhatsApp con un mensaje ya escrito que trae el link del evento. Él elige el grupo y lo manda. En la app, el evento dice "Link enviado al grupo" y las 8 personas aparecen como *sin contestar*.

### R2: El músico contesta desde el grupo

*   **Dado:** Juan está en la comitiva propuesta y en el grupo de WhatsApp.
*   **Cuando:** abre el link, toca "Juan R. · Bajo" y toca "Voy". Opcionalmente escribe "llego tarde a la prueba".
*   **Entonces:** el líder ve a Juan como *confirmó*, con su nota, que solo ven el líder y los coordinadores. Juan entra al rider. La próxima vez que Juan abra un link de ese ministerio desde ese navegador, su nombre ya está elegido.

### R3: Un músico invitado que no está en el grupo

*   **Dado:** el líder agregó a Ana, que no está en el grupo de WhatsApp.
*   **Cuando:** el líder toca "Link personal" junto a Ana y se lo manda en privado.
*   **Entonces:** Ana abre el link con su nombre ya elegido y contesta. Ese link tiene su propia llave: si el líder regenera el link del grupo, el de Ana sigue sirviendo.

### R4: Cambia la hora de llegada

*   **Dado:** 6 personas confirmaron.
*   **Cuando:** el líder cambia la hora de llegada.
*   **Entonces:** las 6 pasan a *por reconfirmar* y siguen en el rider. Cuando abren el link ven qué cambió y vuelven a contestar. El líder reenvía el link al grupo si quiere avisar.

### R5: Alguien contesta por otra persona

*   **Dado:** el navegador de Pedro ya está ligado a Pedro.
*   **Cuando:** desde ese navegador alguien toca "¿No eres Pedro?", elige a Juan y toca "No puedo".
*   **Entonces:** Juan queda como *declinó* y sale del rider. El líder ve el aviso "contestó desde otro dispositivo". Juan ve "contestó otro" la próxima vez que abra el link, y puede corregir su respuesta.

### R6: El link del grupo se filtra

*   **Dado:** el link del evento llegó a gente de fuera.
*   **Cuando:** el líder o un coordinador toca "Sacar link nuevo".
*   **Entonces:** el link anterior dice "Este link ya no sirve" y no cambia nada. Los links personales siguen sirviendo. El líder manda el link nuevo al grupo.

### R7: Un coordinador entra

*   **Dado:** el líder invitó a Sofía como coordinadora.
*   **Cuando:** Sofía entra con el link mágico de su correo.
*   **Entonces:** ve todos los eventos y estados, crea eventos, arma comitivas y manda links. No ve las opciones de borrar el ministerio ni de manejar coordinadores.

### R8: Memo trae sus datos de Riders

*   **Dado:** Memo tiene el respaldo JSON de Riders con sus dos ministerios.
*   **Cuando:** lo importa a su cuenta.
*   **Entonces:** cada ministerio aparece con los mismos integrantes y eventos. Los datos de su navegador no se borran. Si la importación sale mal, se borra lo importado en el servidor y se intenta otra vez.


--------------------------------------------------------------------------------

## Plan técnico (arquitectura)

### Las piezas

```text
                 ┌──────────────────────── Supabase (de la organización) ───────────────────────┐
                 │                                                                              │
 Líder /         │  Auth: link mágico al correo + Google                                        │
 coordinador ───►│  Base de datos (Postgres) con reglas de acceso por fila                      │
 (con cuenta)    │  Funciones del servidor: contestar link, sacar link nuevo, importar respaldo │
                 │                                                                              │
                 └────────▲───────────────────────▲─────────────────────────▲───────────────────┘
                          │ lee y escribe         │ lee y escribe           │ solo por funciones
                          │ (con su sesión)       │ (con su sesión)         │ (sin cuenta)
                 ┌────────┴────────┐     ┌────────┴────────┐       ┌────────┴──────────────┐
                 │   Management    │◄───►│     Riders      │       │  Página del músico    │
                 │  (app nueva)    │"Ver │ (app que existe)│       │ /r/<llave> (parte del │
                 │                 │rider│                 │       │  build de Management) │
                 └─────────────────┘     └─────────────────┘       └───────────────────────┘
```

- **Management** y **Riders** son páginas web estáticas (React + Vite, igual que Riders hoy). Las publica quien despliega, en el hosting que elija.
- **La página del músico** es una ruta pública de Management: no pide cuenta y nunca toca la base de datos directo, solo habla con las funciones del servidor.
- **Supabase** guarda todo y decide quién ve qué. Las funciones del servidor son las únicas que usan la llave de administrador, y esa llave nunca llega al navegador.

### El modelo de datos

Cada caja es una tabla. Todos los ids son aleatorios y globales (uuid), no `cl_1` como en Riders.

```text
personas ──< membresias >── ministerios ──< cuentas_ministerio >── usuario de Auth
                 │                │                                 (rol: lider | coordinador)
                 │                └──< eventos ──< puestos
                 │                        │   └──< pendientes
                 │                        │   └──< links_evento   (llave del grupo)
                 └───────────< invitaciones >┘
                                   └──< historial_invitacion (solo se agrega)
ministerios ──< dispositivos (qué membresía eligió por última vez cada navegador)
```

- **personas:** solo un id. En la v1 no guarda nombre ni contacto, para que ningún ministerio vea datos de otro a través de ella. Existe para que después se puedan detectar choques.
- **membresias:** la persona dentro de un ministerio. Lleva el nombre que se muestra, el instrumento o la función, el tipo (músico o equipo técnico), un contacto opcional y la ficha técnica de Riders. Es lo que hoy son `Integrante` y `MiembroEquipo`.
- **cuentas_ministerio:** qué usuario con cuenta es líder o coordinador de qué ministerio.
- **eventos:**
  - nombre y lugar;
  - **inicio y fin como fecha y hora reales, con la zona horaria del lugar** (hoy son texto);
  - hora de llegada;
  - estado: tentativo, confirmado o cancelado;
  - notas;
  - la parte técnica de Riders (escenario, sonido, viaje) en un solo bloque, que solo edita Riders.
- **puestos:** instrumento o función y cuántos, por evento. Opcionales.
- **pendientes:** texto, hecho o no, y a cargo (una membresía, opcional).
- **links_evento:** la llave del link del grupo. Solo se guarda su huella (hash), cuándo se creó y si se revocó. Un evento tiene un solo link vigente.
- **invitaciones:** una por membresía y por evento.
  - **Estado:** sin contestar, confirmó, declinó o por reconfirmar.
  - **Nota** del músico.
  - **Huella de la llave personal**, si se mandó un link personal.
  - **Copia de lo que confirmó:** fecha, lugar y hora de llegada, para detectar cambios.
  - **Marca "contestó otro".**
- **historial_invitacion:** cada cambio de estado, con:
  - el canal: link del grupo, link personal o "lo marcó el líder";
  - la hora;
  - si salió el aviso de otro dispositivo.

  Nunca se borra ni se edita.
- **dispositivos:** por ministerio, la huella del id del navegador y la última membresía que eligió.

### Quién puede ver y cambiar qué

- **Líder y coordinador:** ven y editan todas las filas de sus ministerios, y nada de otros ministerios. Esto lo hacen cumplir las reglas por fila de Postgres, no la app.
- **Solo el líder:** puede borrar el ministerio y agregar o quitar coordinadores.
- **El músico sin cuenta:** no tiene acceso a ninguna tabla. Todo pasa por las funciones, que revisan la llave antes de leer o escribir.
- **Nunca salen al navegador del músico:** el id de la persona, los teléfonos, las notas de otros ni los estados de otros.

### El link del grupo y el link personal

1. **Mandar:** al tocar "Mandar por WhatsApp", la app crea la llave del evento si no existe. Es aleatoria, de 128 bits. La app guarda solo su huella y abre `wa.me` con el mensaje y el link. El evento queda marcado como "Link enviado al grupo".
2. **Abrir (no escribe nada):** la página manda la llave a la función, que regresa lo mínimo:
   - el ministerio;
   - el evento, la fecha, el lugar y la hora de llegada;
   - la lista de la comitiva propuesta con nombre e instrumento.

   Si la llave no sirve, responde "Este link ya no sirve". Si el evento se canceló, responde "Este evento se canceló".
3. **Contestar (siempre con botón):** la página manda la llave, la membresía elegida, "Voy" o "No puedo" y la nota. La función hace esto:
   - revisa que la membresía esté en la comitiva;
   - actualiza la invitación;
   - agrega una línea al historial;
   - liga el dispositivo a esa membresía.

   Si el dispositivo ya estaba ligado a otra persona, o se usó "¿No eres Juan?", marca "contestó otro" y avisa al líder.
4. **Sacar link nuevo:** se revoca la llave anterior y se crea otra. Los links personales tienen su propia llave y no se tocan.
5. **Caducidad:** las llaves dejan de servir al día siguiente del fin del evento, en la zona horaria del lugar.
6. **Límite de intentos:** solo contra llaves inválidas, para frenar a quien intente adivinar. La IP no se guarda en el historial.

### La marca del dispositivo

- Para que la página recuerde quién eres, el servidor pone una cookie con un id aleatorio, una por ministerio, que dura un año y que el código de la página no puede leer (HttpOnly).
- **Requisito para quien despliega:** esa cookie solo funciona en iPhone si la página del músico y la función que la pone están **en el mismo dominio**. Por ejemplo, la página en `app.<dominio>` y las funciones en `api.<dominio>`, con dominio propio en Supabase o un reenvío desde el hosting.
- **Si no se puede:** la marca se guarda en el navegador desde la página. Funciona igual, pero iPhone la puede borrar después de unos días sin visitas, y entonces el músico vuelve a tocar su nombre (2 toques en vez de 1).
- Queda como pregunta P9. Lo que dije de iPhone es de memoria y se verifica antes de construir.

### Cuando el evento cambia

- **Si cambian el inicio, el lugar o la hora de llegada:** cada invitación que confirmó pasa a *por reconfirmar*, porque su copia de lo confirmado ya no coincide. **Sigue contando en el rider.**
- **Cualquier otro cambio** no toca las invitaciones.
- **Si se saca a alguien de la comitiva:** su invitación se marca como retirada. Su link dice "Ya no estás en este evento".
- **Si el evento se cancela:** los links dicen "Este evento se canceló".

### Riders con el servidor

- **Riders deja de guardar en el navegador y lee y escribe en Supabase**, con la misma cuenta que Management.
- **"¿Quiénes van?" deja de ser una casilla:** Riders calcula la comitiva a partir de las invitaciones confirmadas y por reconfirmar. Lo de cada evento (sonido, escenario, viaje) sigue siendo de Riders.
- **Riders sigue siendo una app para cualquier músico:** quien solo hace riders tiene un ministerio sin invitaciones, y Riders funciona igual.
- **Importar:** una función recibe el respaldo JSON de Riders y crea el ministerio, las personas, las membresías y los eventos con ids nuevos. Los eventos viejos tienen la fecha en texto, así que la importación intenta leerla, y lo que no entiende lo marca para que el líder lo corrija. Si sale mal, se borra lo importado y se intenta otra vez. El respaldo y el navegador no se tocan.

### Lo que se entrega a quien despliega

- Una carpeta `supabase/` con todo como archivos:
  - las tablas y reglas de acceso, en orden;
  - las funciones del servidor;
  - datos de prueba;
  - las pruebas automáticas de las reglas de acceso.
- **Una guía de despliegue (`DESPLIEGUE.md`)** con lo que hay que hacer en el panel de Supabase y en el hosting:
  - entradas: link mágico y Google;
  - direcciones de regreso de cada app;
  - secretos de las funciones;
  - dominio propio para la cookie (P9);
  - variables de cada app;
  - cómo probar que quedó bien.
- **Las dos apps listas para publicar,** con la dirección del servidor tomada de la configuración, nunca escrita en el código.

## Alternativas consideradas

Cada una se pesó en el brainstorm o en este draft. Se escribe por qué se descartó, para no volver a discutirla.

### A. Hacerla solo para el ministerio del autor
*   **A favor:** más rápida de hacer, sin pensar en otros ministerios.
*   **En contra:** no sirve para el público, y las reglas de Kayros terminarían metidas en el producto.
*   **Por qué se descartó:** Rechazada por el autor: es un producto público y debe servir a cualquier ministerio.

### B. V1 armada alrededor de la contratación (solicitud → cotización → contrato)
*   **A favor:** ataca el dolor más visible, el contrato que hoy no existe.
*   **En contra:** sin saber quién va, la cotización y el contrato se hacen a ciegas. Además es lo más grande de construir.
*   **Por qué se descartó:** Rechazada por el autor **como punto de partida, no como función**. La v1 empieza por organizar eventos y comitiva. La contratación es la **segunda etapa de esta misma app**, con su propio documento de diseño.

### C. Que el líder solo marque quién va, sin confirmación (como hoy en Riders)
*   **A favor:** cero trabajo para el músico y nada nuevo que construir.
*   **En contra:** el líder sigue preguntando por WhatsApp, y el rider cuenta a gente que no confirmó.
*   **Por qué se descartó:** Rechazada por el autor: el líder propone y cada músico confirma o declina.

### D. Un link por persona y por evento
*   **A favor:** la identidad es el link: nadie contesta por otro y cada link se puede cancelar por separado.
*   **En contra:** hay que mandar 8 mensajes a 8 números por cada evento.
*   **Por qué se descartó:** Rechazada por el autor: un solo link al grupo quita esa fricción. El link personal queda solo para quien no está en el grupo, con su propia llave.

### E. Un link permanente del ministerio
*   **A favor:** se fija una vez en el grupo y cada quien ve todos sus eventos pendientes.
*   **En contra:** quien tenga el link vería todos los eventos del ministerio. Además, cada evento nuevo igual necesita un aviso al grupo.
*   **Por qué se descartó:** Rechazada por el autor: el aviso por evento ya lleva su link, y así se expone un solo evento.

### F. Mostrar al grupo quién ya confirmó (como Doodle)
*   **A favor:** puede animar a los que faltan a contestar.
*   **En contra:** quien reciba un link reenviado ve las respuestas de todos.
*   **Por qué se descartó:** Rechazada por el autor: la página del grupo muestra solo nombres.

### G. Servidor mínimo: solo una tabla de respuestas, sin cuentas
*   **A favor:** es lo menos que hay que construir para probar la idea.
*   **En contra:** el líder pierde el acceso si borra su navegador, los coordinadores no ven lo mismo y los datos de Riders siguen sueltos en cada navegador.
*   **Por qué se descartó:** Rechazada por el autor: todo el ministerio vive en el servidor.

### H. El músico existe solo dentro de cada ministerio
*   **A favor:** es más simple y es como funciona Riders hoy.
*   **En contra:** el mismo músico en dos ministerios son dos registros sin relación. Cuando lleguen los choques de fechas habría que juntarlos a mano.
*   **Por qué se descartó:** Rechazada por el autor: existe una Persona aparte desde la v1, aunque nadie la junte todavía.

### I. Probar antes sin código (Google Form o encuesta de WhatsApp)
*   **A favor:** cuesta cero y prueba si los músicos de otro ministerio contestan.
*   **En contra:** no prueba lo que distingue a la app: la confirmación ligada al rider, la reconfirmación y la privacidad entre ministerios.
*   **Por qué se descartó:** Rechazada por el autor: se sigue directo al diseño.

### J. Una sola app (Riders crece)
*   **A favor:** el evento, la comitiva y el rider en una sola pantalla. Una sola app que mantener.
*   **En contra:** el músico o la banda que solo quiere un rider carga con media app que no usa.
*   **Por qué se descartó:** Rechazada por el autor: dos apps con el mismo servidor y la misma cuenta.

### K. Firebase o un servidor propio
*   **A favor:** Firebase pone el hosting en el mismo lugar. Un servidor propio da control total y un costo fijo bajo.
*   **En contra:**
    *   Firebase guarda documentos sueltos, y Persona → Membresía → Invitación es un modelo de relaciones.
    *   Un servidor propio obliga a mantener respaldos, seguridad y actualizaciones.
*   **Por qué se descartó:** Rechazada por el autor: la organización ya tiene Supabase.

### L. Mandar los mensajes desde la app (API de WhatsApp Business o SMS)
*   **A favor:** la app sabría si el mensaje llegó, y podría mandar recordatorios.
*   **En contra:** cobra por conversación, pide plantillas aprobadas y verificar el negocio.
*   **Por qué se descartó:** Pesada por los revisores y aceptada en los no-objetivos: el líder manda desde su WhatsApp con un mensaje ya escrito, sin costo por mensaje.

### M. Copiar o sincronizar el almacenamiento del navegador de Riders con el servidor
*   **A favor:** Riders cambiaría menos por dentro.
*   **En contra:** quedan dos fuentes de verdad que se separan, como ya pasó entre el navegador de Memo y el panel (D-097).
*   **Por qué se descartó:** Pesada por los revisores y aceptada en los no-objetivos: Riders lee y escribe en el servidor, y los datos viejos se importan una sola vez.

### N. Usar el id del integrante como link del músico
*   **A favor:** ya existe, no hay que crear nada.
*   **En contra:** es fijo, se puede adivinar, sale en los respaldos y no se puede cancelar.
*   **Por qué se descartó:** Pesada por los revisores: las llaves son aleatorias de 128 bits y solo se guarda su huella.

--------------------------------------------------------------------------------

## Requisitos no funcionales

*   **Seguridad y privacidad:**
    *   **Llaves de los links:** aleatorias de 128 bits; solo se guarda su huella (SHA-256).
    *   **Reglas por fila** en todas las tablas; el rol `anon` no tiene acceso a ninguna.
    *   **Nada personal sale del ministerio:** el id de la persona nunca sale al navegador, los teléfonos nunca salen en la página del músico y las notas solo las ven el líder y los coordinadores.
    *   **Aviso de privacidad** antes de publicar (P8).
*   **Carga:** decenas de miles de filas con 1,000 ministerios; casi ninguna consulta por segundo. No hace falta nada especial.
*   **Despliegue y regreso:** los datos de Riders se importan sin borrar el navegador ni el respaldo. Si la importación sale mal, se borra lo importado y se repite. Riders conserva "Descargar respaldo".

--------------------------------------------------------------------------------

## Plan de implementación

Se construye por etapas. Cada etapa termina con sus pruebas pasando y con Memo revisando. Las rutas son relativas a `proyectos/`.

### Decisiones mecánicas de este plan

*   **Management** vive en `app-ministerio/` con su propio git. La carpeta `supabase/` va ahí, y Riders la usa sin copiarla.
*   **Riders** sigue en `app-riders/` con su git y su GitHub privado.
*   **Mismas versiones que Riders:** React 18.3.1, Vite 5.4.10, TypeScript 5.6.3, Vitest 2.1.4.
*   **Cliente de Supabase:** `@supabase/supabase-js` (v2, versión fija al instalar).
*   **Pruebas de base de datos:** `@electric-sql/pglite` 0.2.17, la versión que se probó.
*   **Funciones del servidor:**
    *   la lógica va en módulos de TypeScript sin nada propio de Deno (`supabase/functions/_shared/`), así se prueba con Vitest en Node;
    *   cada función de Supabase es una envoltura delgada que llama a esos módulos.
*   **Diseño visual:** Management toma el diseño TdD de Riders (`styles.css` y los componentes de `ui.tsx`).
    *   `shortcut:` se copian los dos archivos y se mantienen a mano iguales.
    *   **Cuándo cambiar:** si se separan más de una vez, se pasan a un paquete compartido.
*   **Idioma:** Management usa el mismo sistema de Riders (`i18n.ts`, español e inglés) para el líder. La página del músico usa el idioma del teléfono.

### Etapa 1 — La base de datos (`app-ministerio/supabase/`)

#### 1. `app-ministerio/supabase/migrations/0001_modelo.sql` (Crear)
*   **Qué es:** las tablas del modelo, sin reglas de acceso todavía.
*   **Tablas:**
    *   `personas`, `ministerios` (nombre, idioma, marca) y `cuentas_ministerio` (`user_id`, `ministerio_id`, `rol`: lider | coordinador);
    *   `membresias`:
        *   `persona_id`, `ministerio_id`;
        *   `nombre_mostrar`, `instrumento_funcion`, `tipo` (músico | equipo);
        *   `contacto` opcional;
        *   `ficha` (jsonb con lo de `Integrante` o `MiembroEquipo` de Riders);
        *   `solo_evento_id` (null salvo invitados);
        *   `archivada`;
    *   `eventos`:
        *   `ministerio_id`, `nombre`, `lugar`, `lugar_maps_url`;
        *   `inicio` y `fin` (timestamptz), `zona_horaria` (texto IANA), `hora_llegada` (timestamptz);
        *   `estado` (tentativo | confirmado | cancelado);
        *   `notas`, `notas_internas`;
        *   `rider` (jsonb con lo técnico del `Evento` de Riders);
        *   `actualizado_en`, `fecha_por_revisar` (bool, para importados con fecha ilegible);
    *   `puestos` (`evento_id`, `instrumento_funcion`, `cantidad`);
    *   `pendientes` (`evento_id`, `texto`, `hecho`, `a_cargo` → membresía, opcional);
    *   `links_evento` (`evento_id`, `huella`, `creado_en`, `revocado_en`, `enviado_al_grupo_en`);
    *   `invitaciones`:
        *   `evento_id`, `membresia_id` (único por par);
        *   `estado` (sin_contestar | confirmo | declino | por_reconfirmar | retirada);
        *   `nota`, `huella_personal`;
        *   `confirmado_inicio`, `confirmado_lugar`, `confirmado_llegada`;
        *   `contesto_otro`, `actualizado_en`;
    *   `historial_invitacion` (`invitacion_id`, `estado`, `canal`: grupo | personal | lider | sistema, `aviso_otro_dispositivo`, `en`);
    *   `dispositivos` (`ministerio_id`, `huella_dispositivo`, `membresia_id`, `en`);
    *   `intentos_fallidos` (`huella_ip`, `en`), que se limpia cada hora.
*   **Por qué:** es el modelo aprobado en el plan técnico, con fechas reales.

#### 2. `app-ministerio/supabase/migrations/0002_acceso.sql` (Crear)
*   **Qué es:** las reglas por fila y los permisos.
*   **Funciones de apoyo:**
    *   `es_del_ministerio(ministerio_id)`: el usuario es líder o coordinador de ese ministerio;
    *   `es_lider(ministerio_id)`.
*   **Reglas:**
    *   **Líder y coordinador:** leen y escriben todo lo de sus ministerios.
    *   **Solo el líder:** borra `ministerios` y escribe en `cuentas_ministerio`.
    *   **`historial_invitacion`:** solo se le pueden agregar filas, nadie la edita ni la borra.
    *   **`personas`, `dispositivos`, `intentos_fallidos` y las huellas:** no se leen desde el navegador.
    *   **`anon`:** sin permisos.
*   **Por qué:** el criterio 6 y la privacidad entre ministerios.

#### 3. `app-ministerio/supabase/migrations/0003_reglas.sql` (Crear)
*   **Disparador al cambiar el evento:** si cambian `inicio`, `lugar` o `hora_llegada`, cada invitación en `confirmo` pasa a `por_reconfirmar` y se agrega una línea al historial con canal `sistema` (criterio 4).
*   **Disparador de historial:** cada cambio de `estado` en `invitaciones` agrega su línea al historial.
*   **Vista `comitiva_rider`:** membresías con invitación en `confirmo` o `por_reconfirmar`. Es lo que Riders cuenta (criterio 3).

#### 4. `app-ministerio/supabase/seed.sql` (Crear)
*   **Qué es:** datos de prueba.
*   **Contenido:**
    *   dos ministerios de ejemplo que comparten a una persona;
    *   un líder y una coordinadora;
    *   un evento tentativo y uno confirmado, con puestos, pendientes e invitaciones en cada estado.
*   **Sin datos reales.**

#### 5. `app-ministerio/supabase/pruebas/acceso.test.ts` (Crear)
*   **Qué es:** prueba Vitest sobre PGlite. Carga las migraciones y el seed, imita `auth.uid()` y los roles `anon` y `authenticated`.
*   **Casos:**
    *   un líder ve solo su ministerio;
    *   el ministerio A no ve a la persona compartida con B ni nada de B;
    *   una coordinadora no puede borrar el ministerio ni tocar cuentas;
    *   `anon` no lee ninguna tabla;
    *   el historial no se puede editar ni borrar;
    *   cambiar la hora de llegada pasa a `por_reconfirmar` a los confirmados y no toca a los demás;
    *   `comitiva_rider` excluye a quien declinó y a quien no ha contestado.

#### 6. `app-ministerio/supabase/pruebas/pglite.ts` (Crear)
*   **Qué es:** prepara la base de prueba: crea el esquema `auth`, `auth.uid()` leyendo `request.jwt.claim.sub`, los roles, y aplica las migraciones en orden.
*   **Por qué:** sin Docker, esto imita a Supabase (decisión P10).

### Etapa 2 — Las funciones del servidor

#### 7. `app-ministerio/supabase/functions/_shared/llaves.ts` (Crear)
*   `nuevaLlave()`: 16 bytes de `crypto.getRandomValues`, en base64url.
*   `huella(llave)`: SHA-256 en hex.
*   `vigente(link, evento, ahora)`: falso si el link está revocado o si `ahora` ya pasó el día siguiente a `fin` en `zona_horaria`.

#### 8. `app-ministerio/supabase/functions/_shared/link.ts` (Crear)
*   **Lógica de la página del músico,** que recibe un cliente de base de datos de administrador.
*   **`abrir(llave)`:**
    *   regresa el ministerio, el evento (nombre, fecha, lugar, hora de llegada) y la comitiva propuesta: nombre de pila, inicial si se repite, instrumento o función, e id de membresía;
    *   **no escribe nada**;
    *   errores: `link_no_sirve`, `evento_cancelado`.
*   **`abrirPersonal(llave)`:** lo mismo, con la membresía ya elegida.
*   **`contestar(llave, membresiaId, respuesta, nota, dispositivo, noEsYo)`:**
    *   valida que la membresía esté en la comitiva y no esté `retirada`;
    *   actualiza la invitación: estado y copia de lo confirmado;
    *   liga el dispositivo;
    *   marca `contesto_otro` y el aviso cuando el dispositivo estaba ligado a otra membresía o cuando `noEsYo` viene encendido;
    *   errores: `ya_no_estas`, `no_estas_en_la_comitiva`.
*   **`sacarLinkNuevo(eventoId)`:** revoca el link vigente y crea otro. Regresa la llave una sola vez.

#### 9. `app-ministerio/supabase/functions/_shared/limite.ts` (Crear)
*   **Qué es:** el límite de intentos.
*   Cuenta las llaves inválidas por huella de IP en el último minuto (más de 20 → rechazo).
*   Guarda solo la huella de la IP en `intentos_fallidos`, nunca en el historial.

#### 10. `app-ministerio/supabase/functions/link/index.ts` (Crear)
*   **Qué es:** la función de Supabase que envuelve a `link.ts`.
*   **Rutas:**
    *   `GET ?llave=` abre;
    *   `POST` contesta.
*   **La cookie del dispositivo:**
    *   el nombre es `disp_<ministerio>`;
    *   HttpOnly, SameSite=Lax, Secure, de un año;
    *   si no existe, se crea con un id aleatorio.
*   **CORS** solo para el dominio de Management, que sale de una variable.

#### 11. `app-ministerio/supabase/functions/link-nuevo/index.ts` (Crear)
*   **Qué es:** la función que saca un link nuevo, para usuarios con sesión.
*   Revisa que el usuario sea líder o coordinador del ministerio del evento y luego llama a `sacarLinkNuevo`.

#### 12. `app-ministerio/supabase/functions/importar/index.ts` y `_shared/importar.ts` (Crear)
*   **Qué es:** recibe el JSON de un respaldo de Riders.
*   **Lo que hace:**
    *   lo valida con las mismas reglas de `valido()` y `migrar()` de Riders, copiadas a `_shared`;
    *   crea, por cada ministerio, sus personas, membresías y eventos con ids nuevos;
    *   las participaciones se vuelven invitaciones en `confirmo` con canal `lider`;
    *   lee las fechas de texto con `fecha.ts` de Riders; las que no entiende quedan con `fecha_por_revisar`.
*   **Todo en una transacción:** si algo falla, no queda nada.
*   **Por qué:** criterio 7.

#### 13. `app-ministerio/supabase/pruebas/funciones.test.ts` (Crear)
*   **Qué es:** prueba Vitest sobre PGlite de los módulos de `_shared`.
*   **Casos:**
    *   abrir no escribe;
    *   llave inventada, con un carácter cambiado, revocada o caducada → `link_no_sirve` sin cambios;
    *   contestar → confirmó, con historial;
    *   "¿No eres Juan?" → `contesto_otro` y aviso;
    *   un dispositivo nuevo no da aviso, uno ligado a otra persona sí;
    *   una membresía fuera de la comitiva no tiene acceso;
    *   el link personal sigue sirviendo después de sacar un link nuevo del grupo;
    *   el intento 21 en un minuto se rechaza;
    *   importar el respaldo real de Memo (`app-riders/respaldos/riders-memo-2026-11-27.json`) da los mismos integrantes y eventos.

### Etapa 3 — La app Management (`app-ministerio/app/`)

#### 14. `app-ministerio/app/package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.env.example` (Crear)
*   **Qué es:** el proyecto, igual que Riders (puerto 5179).
*   **`.env.example`** con `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_URL_RIDERS`. Ningún valor real.

#### 15. `app-ministerio/app/src/supabase.ts` (Crear)
*   **Qué es:** un solo cliente de Supabase, leído de las variables.

#### 16. `app-ministerio/app/src/Entrar.tsx` (Crear)
*   **Qué es:** la pantalla para entrar.
*   **Opciones:** link mágico al correo y "Entrar con Google".
*   **Después de entrar:** si el usuario no tiene ministerio, ofrece crear uno o importar un respaldo de Riders.

#### 17. `app-ministerio/app/src/Tablero.tsx` (Crear)
*   **Qué es:** la lista de eventos por fecha, con filtro tentativo / confirmado / cancelado.
*   **Lo que muestra cada evento:**
    *   confirmados sobre propuestos;
    *   "Falta: bajo" si hay puestos sin cubrir;
    *   pendientes abiertos;
    *   avisos de "contestó otro".
*   **"Sin respuesta":** una lista aparte, ordenada por fecha del evento.

#### 18. `app-ministerio/app/src/Evento.tsx` (Crear)
*   **Datos del evento:** nombre, inicio, fin y zona horaria, lugar, hora de llegada y estado.
*   **Puestos.**
*   **Comitiva:**
    *   elegir integrantes;
    *   agregar un invitado solo para ese evento;
    *   el estado de cada quien con su historial.
*   **Pendientes.**
*   **Botones:** "Mandar por WhatsApp" (`wa.me` con el mensaje armado), "Copiar link", "Sacar link nuevo", "Link personal" por persona y "Marcar respuesta" (canal `lider`).
*   **Ver rider:** "Ver rider" abre el evento en Riders (`VITE_URL_RIDERS/#/evento/<id>`).
*   **Si el evento está confirmado:** antes de guardar un cambio de fecha, lugar u hora de llegada, avisa "Se pedirá reconfirmar a N personas".

#### 19. `app-ministerio/app/src/Integrantes.tsx` (Crear)
*   **Qué es:** las membresías del ministerio (músicos y equipo), con contacto opcional.
*   Se pueden archivar, nunca borrar mientras tengan historial.
*   **"Borrar sus datos" (cuando la persona lo pide):** se borran su nombre, su contacto y su ficha. El historial queda anónimo ("Persona borrada"). Solo lo puede hacer el líder.

#### 20. `app-ministerio/app/src/Coordinadores.tsx` (Crear)
*   **Qué es:** la pantalla para invitar a un coordinador por correo y quitarlo.
*   Solo la ve el líder.

#### 21. `app-ministerio/app/src/Musico.tsx` (Crear)
*   **Qué es:** la página pública `#/r/<llave>` y `#/p/<llave>`.
*   **Lo que muestra:**
    *   el evento;
    *   la lista de nombres, o el nombre ya elegido;
    *   "Voy" / "No puedo" y la nota opcional.
*   **Recordar quién eres:** si la cookie ya lo trae, el nombre sale elegido, con "¿No eres Juan?" para cambiarlo.
*   **Mensajes:** "Este link ya no sirve", "Este evento se canceló", "Ya no estás en este evento", "No estás en la comitiva de este evento" y "Contestó otro".
*   **Idioma:** el del teléfono, con un botón para cambiarlo.

#### 22. `app-ministerio/app/src/i18n.ts`, `ui.tsx`, `styles.css` (Crear)
*   **Qué es:** los textos en español e inglés, con el mismo formato que Riders.
*   `ui.tsx` y `styles.css` se copian de Riders (ver `shortcut:` arriba).

#### 23. `app-ministerio/app/src/estado.test.ts` (Crear)
*   **Qué es:** prueba de las funciones puras de la app.
*   **Casos:**
    *   cálculo de "Falta: …" con puestos;
    *   el texto del mensaje de WhatsApp;
    *   elegir idioma desde `navigator.language`;
    *   nombre de pila con la inicial cuando se repite.

### Etapa 4 — Riders con el servidor (`app-riders/app/`)

#### 24. `app-riders/app/src/store.ts` (Modificar)
*   **Cómo carga:** `useStore` deja de leer y escribir `localStorage`. Carga los ministerios del usuario desde Supabase y los arma en la misma forma `AppData` que usa hoy toda la app. Así casi ninguna pantalla cambia.
*   **Cómo guarda:**
    *   compara lo que cambió y escribe solo esas filas: el ministerio, cada membresía y el bloque `rider` de cada evento;
    *   antes de escribir revisa `actualizado_en`, y si otra persona guardó antes, avisa en vez de pisar el cambio. Esto reemplaza el aviso de "otra pestaña".
*   **Lo que se queda igual:** el aviso `fallo` de D-119 se mantiene, y `descargarRespaldo` también.

#### 25. `app-riders/app/src/cuentas.ts`, `Entrar.tsx`, `Perfil.tsx` (Modificar)
*   **Cuentas reales:** las cuentas de mentira (D-093) se cambian por la sesión de Supabase, la misma de Management.
*   **Perfil:** dice "entraste como…" y deja de explicar que es maqueta.
*   **Datos del navegador:** lo que ya estaba guardado en el navegador no se borra.

#### 26. `app-riders/app/src/calc.ts` (Modificar)
*   **`quienesVan`:** cuenta solo las participaciones cuyo integrante está en `comitiva_rider` del evento.
*   **Los otros usos de `participaciones`:** hay unos 20 en `Evento.tsx`, `Guiado.tsx`, `Roster.tsx`, `App.tsx` y `Ficha.tsx` que no pasan por `quienesVan`. Se revisan uno por uno y se cambian a `quienesVan` donde lo que importa es quién va.
*   **Por qué:** criterio 3.

#### 27. `app-riders/app/src/Roster.tsx` (Modificar)
*   **"¿Quiénes van?"** deja de ser casilla. Muestra el estado de cada quien y un botón "Armar comitiva en Management".
*   **En un ministerio sin invitaciones** (quien solo hace riders), sigue funcionando como hoy.

#### 28. `app-riders/app/src/App.tsx` (Modificar)
*   **Ruta `#/evento/<id>`:** abre ese evento. Es la que usa "Ver rider".
*   **"Igual que la última vez":** clona el `rider`, pero no las invitaciones.

#### 29. `app-riders/app/.env.example`, `package.json` (Modificar)
*   `.env.example` con las mismas variables de Supabase.
*   `package.json` agrega `@supabase/supabase-js`.

#### 30. `app-riders/app/src/calc.test.ts` (Modificar)
*   **Los 3 casos de prueba fijos** siguen pasando cuando todos están confirmados.
*   **Casos nuevos:**
    *   quien declinó no sale en canales ni plot;
    *   quien está `por_reconfirmar` sí sale.

#### 31. `app-riders/DECISIONES.md` (Modificar)
*   **Qué es:** se registra la decisión de pasar Riders al servidor, con referencia a este diseño.

### Etapa 5 — Entrega

#### 32. `app-ministerio/DESPLIEGUE.md` (Crear)
*   **Para quién:** la persona que sube todo.
*   **Supabase:**
    *   aplicar las migraciones en orden;
    *   activar link mágico y Google;
    *   direcciones de regreso de las dos apps;
    *   subir las 3 funciones y sus secretos;
    *   dominio propio y cookie (P9);
    *   limpieza horaria de `intentos_fallidos`.
*   **Las dos apps:** dónde publicarlas, con qué variables, y el dominio de cada una (P7).
*   **Lista de revisión de lo que PGlite no cubre:**
    *   entrar con correo y con Google;
    *   abrir el link desde WhatsApp en iPhone y en Android;
    *   la cookie;
    *   CORS;
    *   llamar a cada función real.
*   **Antes de publicar:** el aviso de privacidad (P8).

#### 33. `app-ministerio/README.md` (Crear)
*   **Qué es:** cómo correr Management y las pruebas en esta Mac (`npm test`), qué es cada carpeta y dónde está el diseño.

### Plan de verificación

*   **Compilar:** `npm run build` en `app-ministerio/app` y en `app-riders/app`, sin errores de TypeScript.
*   **Pruebas:** `npm test` en las dos apps y en `app-ministerio/supabase`, que corre las pruebas de base de datos y de funciones sobre PGlite.
*   **Criterios de aceptación:**
    *   los criterios 3, 4, 5 y 6 se prueban en automático (archivos 5, 13 y 30);
    *   el 7 se prueba con el respaldo real;
    *   el 1 y el 2 se revisan a mano en el navegador, en celular y en escritorio;
    *   el 8 se mide en 2 eventos reales, después de desplegar.
*   **Riders sin romperse:** se prueba con `/probar-riders` en `prueba.localhost`, sin tocar los datos de Memo, y pasa por `revisor-decisiones`.
*   **Lo que solo se puede probar desplegado:** la lista de revisión de `DESPLIEGUE.md`.

--------------------------------------------------------------------------------

*Drafted with EGM*
