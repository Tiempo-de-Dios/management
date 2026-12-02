# Paso 9 · Listo para construir — diseño de la contratación

**Diseño revisado:** [docs/designs/contratacion.md](../../docs/designs/contratacion.md), líneas 700 a 1087 ("Plan de implementación detallado" hasta el final). Ya tiene aplicados los pasos 5 a 8.
**Fecha:** 2026-11-30.

**Revisores** (sin ver la conversación; en paralelo):
- `egm-implementation-readiness`, con `implementation-readiness-standard`;
- `egm-codebase-details`, con `implementation-readiness-standard`, contra el código de Management y de Riders;
- `egm-style`, sin estándar y con reglas en español.

**Verificado por Claudio en el código:**
- **Funciones abiertas:** `supabase/local/supabase-local.sql:17-18` da permisos por omisión a `anon` y `authenticated` sobre todo lo nuevo. Los `revoke` de `0002:4-5` y `0003:437` solo alcanzaron lo que ya existía; `0004:79` y `0005:20` cierran cada función nueva a mano.
- **Riders y el borrado rechazado:** `app-riders/app/src/nube.ts:117-121` solo trata un error como de permiso si dice "sin permiso" o trae el código `42501`. Cualquier otro error cae en la rama "sin red" de `store.ts:412-420`, que reintenta cada 10 segundos sin fin.
- **Demo existente:** `app/src/api-demo.ts:23-28` corre las migraciones solo si no existe `public.ministerios`. Una demo ya abierta no recibe `0006` ni `0007`.
- **Prueba imposible:** la línea 837 pide "una contratación cerrada y firmada", un estado que el paso 8 eliminó.

## Veredicto

| Revisor | Veredicto |
| --- | --- |
| Preparación | Todavía no. 3 bloqueantes, 12 mayores, 16 menores. |
| Código | Todavía no. 2 bloqueantes, 9 mayores, 8 menores. |
| Estilo | Con cambios. 1 bloqueante, 15 mayores, 36 menores. |

Varios hallazgos se repiten entre revisores; abajo van una sola vez. Casi todo es **técnico**: el plan deja al constructor decisiones que debe tomar el diseño. Ninguno cambia lo que Memo decidió.

## Bloqueantes

| # | Hallazgo | Propuesta |
| --- | --- | --- |
| B1 | Las funciones `cliente_*` y las tablas nuevas quedarían abiertas a `anon` y `authenticated`. Cualquiera podría firmar o leer intenciones con el uuid del link, sin la llave. | En `0006` y `0007`, `revoke` explícito por tabla y por función, `grant` solo lo necesario, y pruebas de `permission denied`. No repetir el `revoke` en bloque de `0003` (rompería la etapa 1). |
| B2 | Si la base rechaza borrar un ministerio con documentos, Riders entra en un ciclo de reintentos sin fin, y el ministerio desaparece de su pantalla. El plan decía que Riders muestra su aviso. | Sin tocar Riders: el disparador lanza el error con el texto "sin permiso" y el código `42501`. Riders ya muestra ese aviso y recarga. Una prueba revisa el código. |
| B3 | No está definida la forma exacta de los JSON que comparten la app y el SQL (`Contenido`, `Solicitud`, `Borrador`, `Cuota`, `Firma`) ni la unidad del dinero. | Un bloque de tipos exactos en el plan. Dinero en **centavos enteros** (`bigint` en `pagos.monto`). |
| B4 | La prueba de la línea 837 pide un estado que ya no existe. | "Una contratación firmada con el evento borrado deja leer y responde `evento_cancelado` al escribir; una cerrada antes de firmar responde `link_no_sirve`". |

## Mayores

| # | Hallazgo | Propuesta |
| --- | --- | --- |
| M1 | R6 no se puede construir: ninguna función deja al equipo escribir la solicitud. | `guardar_solicitud_equipo` y un formulario para el equipo. Si el equipo escribe intenciones, marca "El cliente aceptó que las guardemos". |
| M2 | Un evento borrado sin firma le mostraría al cliente "Este link ya no sirve", y R12 dice que se ve igual que uno cancelado. | La función `cliente` revisa primero el evento: si está borrado o cancelado, responde `evento_cancelado`, aunque la contratación esté cerrada. |
| M3 | `cliente_abrir` no devuelve todo lo que usa la página: el link del aviso, el id del ministerio (para el id del navegador), el tipo, la fecha y la firma de cada documento. | Agregarlos a la lista. |
| M4 | `antes_de_borrar_ministerio` corre con los permisos de Riders, que no puede borrar contrataciones. | `security definer`, y la prueba corre como Líder A. |
| M5 | No se dice qué funciones suben `contrataciones.version` ni la forma exacta de cada respuesta. | Una tabla: solo las escrituras del equipo suben la versión; respuestas con la convención de la etapa 1. |
| M6 | `paso_contratacion` está en prosa, no como algoritmo. | El orden de evaluación, paso por paso. |
| M7 | "Quién cubre" y los viáticos usan listas distintas (hospedaje ↔ hotel, transporte ↔ gasolina y casetas). | Definir las dos listas y cómo se cruzan. |
| M8 | La demo ya abierta no recibe las tablas nuevas. | `api-demo.ts` aplica lo que falte (revisa si existen `contrataciones` y `pagos`). |
| M9 | Las pruebas nuevas no pueden cargar `seed-contratacion.sql`; `pglite.ts` no está en la lista. | Agregar `pglite.ts (Modificar)` con un parámetro para la semilla. |
| M10 | `pasar_al_evento` y `cliente_enviar` truenan con una fecha en texto libre. | Reusar `campo_fecha` y la regla de `fecha_por_revisar` de `0004`. |
| M11 | La prueba "cancelar y reabrir lo deja tentativo" supone una regla que el código no tiene: el estado se elige libre. | Reescribirla: con el evento en `tentativo`, el paso sigue en `firmado` y sale el aviso. |
| M12 | Los textos nuevos necesitan su versión en inglés, o `tsc` falla (`i18n.ts:172`). | Decirlo: cada texto va en ES y EN. La página del cliente usa el idioma del teléfono, como la del músico. |
| M13 | `idNavegador` no se exporta (`Musico.tsx:26`). | Agregar `Musico.tsx (Modificar)` para exportarlo. |
| M14 | `pdfDeDocumento` no recibe el número, la huella ni el tipo que imprime el pie; y en Node no hay `<canvas>` para probarlo. | `pdfDeDocumento(doc, marca)`, y una función pura `paginasDe(doc)` que se prueba. |
| M15 | Los métodos de `Api` no tienen nombres ni firmas. | Listarlos. Usar el ayudante `funcion()` que ya existe, no `functions.invoke`. |
| M16 | R5 no se puede probar en la demo: Management no emite versiones del rider. | Esa revisión queda en la prueba automática; en la demo se inserta una versión con SQL. |
| M17 | R12 queda repartido entre los dos bloques sin decirlo. | Bloque 1: evento cancelado. Bloque 2: evento borrado. |
| M18 | Varias inconsistencias de nombres: "paso" con cuatro sentidos, "Firmado" vs. "Lo firmado", "dueño" por "clave admin", la constante de 90 días sin crear. | Unificar con el glosario y crear `DIAS_LINK_CLIENTE`. |

## Menores (resumen)

- Tipos y llaves foráneas de las tablas; reglas por fila de `documentos` y `pagos` con un ayudante como `ministerio_del_evento`.
- Varias condiciones en una cláusula: se cumplen todas, como en Riders.
- `borrar_datos_cliente` solo para el líder, como `borrar_datos_persona`.
- La función `cliente` se despliega con `--no-verify-jwt`, como `link`.
- Reusar `copiar()` y `useConfirmar`.
- Firmar sube `eventos.version`: Riders verá un choque en su siguiente guardado. Anotarlo como comportamiento conocido.
- Conteo de pruebas: 38 más 1 que solo corre con el respaldo real.
- Unos 40 ajustes de redacción (frases largas, listas con dos ideas, unidades que faltan).

## No se comprobó

- No se corrieron pruebas ni `tsc`.
- No se confirmó en vivo que PGlite 0.2.17 tenga `sha256()`; la primera prueba del plan lo revisa.
- No se revisó `pdf-lib` ni su peso.
