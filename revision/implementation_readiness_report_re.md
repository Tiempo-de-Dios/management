# Etapa 9 — Re-revisión del plan (reporte anotado)

**Documento:** `docs/designs/organizacion-ministerio.md`, líneas 618-1060 · **Fecha:** 2026-11-28 · **Es la única re-revisión que permite el método en esta etapa.**

| Revisor | Estado | Resultado |
| --- | --- | --- |
| `egm-implementation-readiness` | completado | Todavía no está listo: 3 bloqueantes nuevos y 7 mayores |
| `egm-codebase-details` | completado | Todavía no está listo: 3 bloqueantes, 6 mayores y 6 menores |
| `egm-style` | completado | Sin bloqueantes; 6 mayores de redacción |

**Lo que ya quedó resuelto de la ronda anterior** (según los revisores):
- **E1:** se eligió la opción A, con el modo local intacto.
- **Crear, borrar y ordenar** desde Riders.
- **Mapeo de campos:** cada campo de Riders ya tiene su lugar.
- **Carga y choques:** "Cargando…" y choques por cosa.
- **Datos locales:** la clave del navegador de donde salen los datos viejos.
- **Contestar:** `contestar_link` hace todo o nada.
- **Contratos y dependencias:** los contratos, las variables de entorno y las dependencias ya están escritos.
- **Pruebas:** el respaldo de prueba sin datos reales.
- **Lo demás:** `Ctx` propio, textos, filtro de invitados, "Ver rider" y `.env.example`.

Lo que queda son **huecos más finos en el mismo lugar**: cómo convive el modo local con el modo servidor, y qué hace la capa de Riders cuando algo falla.

## Bloqueantes y su corrección propuesta (todas PROPONER CORRECCIÓN)

### B1. No está decidido cuándo se usa cada modo (ambos revisores)
- **El problema:** el plan técnico dice "por ministerio" y el plan de implementación, "por sesión". Además, `App` hoy depende de la cuenta de mentira, y un usuario con datos locales que entra por primera vez vería la pantalla de empezar, como si sus datos se hubieran ido.
- **Corrección:** el modo es **por sesión**, y quien elige es el usuario.
  - **Sin Supabase configurado** (pruebas, `prueba.localhost`): modo local, como hoy.
  - **Con Supabase:** la pantalla de entrar ofrece entrar con cuenta, o "Usar sin cuenta (en este navegador)", que es el modo local de hoy, con sus cuentas de mentira.
  - **Si entras con cuenta, el servidor está vacío y hay datos en el navegador:** Riders lo dice ("Tienes datos en este navegador") y ofrece [Subir al servidor] o [Seguir sin cuenta]. Nunca muestra "empezar" como si no hubiera nada.
  - **La elección se recuerda** en el navegador (`riders-modo`).
  - Se escribe el flujo de `App()` y `Entrar` (con `useSesion()`, que avisa mientras carga).

### B2. Qué pasa cuando falla un guardado (preparación)
- **Corrección:**
  - **El "antes":** es lo último que el servidor confirmó, y avanza con cada llamada que funciona.
  - **Si una llamada falla por red:**
    - las siguientes esperan;
    - `fallo = true` y no sale "Guardado";
    - se reintenta con el siguiente cambio o cada 10 segundos.
  - **Si falla por permiso** (por ejemplo, un coordinador que intenta borrar un ministerio): ese cambio se regresa en pantalla y se explica por qué.
  - **Los ids:** la capa lleva un mapa id de Riders → uuid, que se llena con lo que regresan las funciones de crear antes de mandar las llamadas que dependen de ellas.

### B3. El aviso de reconfirmar saltaría a cada tecla (preparación)
- **El problema:** el lugar es texto libre y Riders guarda cada 400 ms.
- **Corrección:**
  - se pregunta **al salir del campo** o al elegir una sugerencia, no con cada tecla;
  - mientras se espera la respuesta, se detiene el guardado de **ese** evento (los demás siguen);
  - si el líder cancela, el campo regresa a su valor anterior y no se guarda nada.

### B4. Los ids de lo que se crea desde Riders (ambos revisores)
- **El problema:** `crear_membresia` no recibía el id de Riders, y el ministerio no tenía dónde guardarlo. Al recargar, el id cambiaría y se romperían la casilla "¿Quiénes van?", los avisos y la ida y vuelta.
- **Corrección:**
  - **Riders nunca cambia sus ids.** `crear_ministerio` y `crear_membresia` reciben el id de Riders y lo guardan (`ministerios.ref_riders`, `membresias.ref_riders`).
  - Solo lo que nace en Management usa su uuid como `ref_riders`.
  - `origen_riders` se junta con `ministerios.ref_riders`.

### B5. "Completar con los mismos valores" no tiene una sola respuesta (código)
- **El problema:** Riders tiene varias formas de crear cosas nuevas, y `eventoListo` marca a todos en el evento, lo que daría avisos falsos.
- **Corrección:** se nombra la función de cada uno.
  - **Evento:** `eventoVacio(nombre)` (nunca `eventoListo`).
  - **Ministerio:** `ministerioVacio(nombre, 'es')`.
  - **Integrante:** `{ id, nombre, partes: [] }`.
  - **Equipo:** `{ id, nombre, funcion }`.

### B6. La firma de `useStore` (código)
- **Corrección:** **la firma de hoy se queda igual.**
  - `useStore(KEY)`, `choque: boolean` y `resolverChoque(usarLaOtra: boolean)`.
  - Se agregan `choqueDe?: string` (qué chocó, para el texto del aviso), `cargando` y `errorCarga`.
  - El aviso de choque de `App.tsx` (355-366) usa `choqueDe` si existe.
  - El modo sale de un `useSesion()` aparte.

## Mayores (PROPONER CORRECCIÓN)

- **Poner las columnas encima borraba datos:** una columna vacía ya no se pone encima del jsonb. La hora regresa como `HH:MM`, y la conversión entre vacío, `''` y `undefined` se escribe campo por campo. Los eventos de ejemplo sin fecha no se marcan "por revisar" (solo un texto que no es fecha).
- **`guardar_evento` hacía chocar al rider con el tablero:** con `base = null` no revisa la versión de los datos base, así que un cambio técnico no choca con uno del tablero.
- **El borrado suave y las actualizaciones con versión** van por funciones SQL (`guardar_ministerio`, `guardar_membresia`, `borrar_membresia`, `borrar_evento`), que regresan `ok` o `choque`. Así no chocan con las reglas por fila.
- **El instrumento:** se exporta `rolDe(integrante, lang)` desde `calc.ts`, y `comitiva()` lo usa. Es el único cambio en `calc.ts`, y es solo sacar código a una función; las pruebas fijas lo vigilan. Se usa con el idioma `es`.
- **Una sola regla para borrar,** en las dos apps: "Borrar" marca `borrado_en`, el historial se conserva, sus invitaciones pasan a `retirada` y no generan avisos. Se quita "archivar" de las membresías en Management.
- **Los invitados de un evento** también se filtran en:
  - la lista del equipo y el "Todos" del equipo (`Evento.tsx`);
  - los conteos de `App.tsx` y `Perfil.tsx`.
- **El respaldo de prueba** agrega lo que falta para que la prueba sirva:
  - versiones emitidas;
  - equipo técnico;
  - fechas reales y una que no se entiende;
  - `logistica.equipo`;
  - `marca`;
  - un integrante que se mueve de lugar.
- **La prueba de ida y vuelta** se pasa a `app-ministerio/supabase/pruebas/`, que importa `servidor.ts` de Riders. Así Riders no necesita PGlite ni `@types/node`, y su `npm run build` no depende del otro repo. Riders se queda con una prueba de `cambiosParaGuardar` sin base de datos.
- **Las preferencias en modo servidor** (`idioma`, `modo`, `favoritos` y `actualId`) se guardan en `riders-prefs:<id de la cuenta>`.
- **El rol en Riders:** la capa carga el rol desde `cuentas_ministerio`, y Riders esconde "Eliminar ministerio" a quien no es líder.
- **Las versiones emitidas no llevan logo** desde D-119. Se corrige el plan técnico, que decía "con su logo".

## Menores y estilo (PROPONER CORRECCIÓN)

- **`perfilMaqueta` y `entrarMaqueta`** salen solo en modo local, y la condición va en `Perfil.tsx` y `Entrar.tsx`.
- **Cambiar el nombre** en modo servidor actualiza el `user_metadata`.
- **El texto de "Restaurar"** en modo servidor pasa a "se agregan como ministerios nuevos".
- **`BotonTema` no se copia** a Management.
- **Datos locales:** `riders-v0` se muestra como "Datos sin cuenta", sin fecha. Se exportan `leer` y `valido`.
- **Un invitado creado en Management** va al final del orden.
- **El texto de "qué cambió"** lo arma el cliente a partir de `cambio_anterior`, que es lo que regresa el contrato.
- **`'voy'` → `confirmo` y `'no_puedo'` → `declino`.** El canal sale del tipo de link.
- **La prueba de "Borrar sus datos"** nombra cada campo borrado.
- **Las pruebas de `contesto_otro`** enumeran sus 4 casos.
- **Los criterios** repiten sus umbrales: menos de 3 minutos y 2 toques.
- **"Solo se agregan filas"** pasa a "salvo `borrar_datos_persona`".
- **Lo que se actualiza directo** se aclara con roles y columnas.
- **Las referencias van por nombre de componente,** no por número de línea.
- **Detalles de redacción** que señaló el revisor de estilo.

## Cierre propuesto

- **Con esto se agota la re-revisión** que permite esta etapa.
- **La propuesta es aplicar todo y cerrar la revisión.**
- **Lo que no se pudo volver a revisar** queda cubierto por las pruebas automáticas del plan: la ida y vuelta con el respaldo de prueba y con el de Memo, las pruebas actuales de Riders sin tocar y el modo local con `/probar-riders`. Esas pruebas tienen que pasar en cada etapa de construcción.
