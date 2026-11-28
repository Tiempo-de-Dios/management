# Etapa 9 — ¿Listo para construir? (ronda 1, reporte anotado)

**Documento:** `docs/designs/organizacion-ministerio.md`, plan de implementación (líneas 586-972) · **Fecha:** 2026-11-28

| Revisor | Estado | Veredicto |
| --- | --- | --- |
| `egm-implementation-readiness` | completado | **No está listo**: 4 bloqueantes |
| `egm-codebase-details` (contra el código de Riders) | completado | **No está listo**: 2 bloqueantes, 8 mayores |
| `egm-style` | completado | Sin bloqueantes |

## La conclusión de fondo (Claudio)

**Casi todos los bloqueantes vienen de lo mismo: cambiar cómo guarda Riders.** El plan pasa Riders de "un documento por usuario en el navegador" a "filas sueltas en el servidor" (ministerio, membresías, eventos, bloque técnico, versiones). Eso obliga a rediseñar:

- **Crear y borrar todo:** eventos, integrantes, equipo y ministerios, además de "Restaurar" y "Cargar ejemplos".
- **Personas:** nada en el plan crea la Persona de una membresía nueva.
- **Orden:** el orden del roster no tiene dónde guardarse, y del orden de los integrantes depende el orden de los canales.
- **Campos:** hay que pasar cada campo de Riders a su columna (por ejemplo, `instrumento_funcion` no existe en Riders).
- **Guardado:**
  - la carga deja de ser inmediata y necesita un estado de "cargando";
  - hay que decidir cómo se lleva el número de versión de cada fila;
  - hay que decidir cómo convive el guardado automático de 400 ms con la pregunta "Se pedirá reconfirmar";
  - la ventana de choque se tendría que hacer evento por evento.
- **Datos viejos:** de qué clave del navegador se leen, porque cambian las cuentas.

Cada uno se puede resolver, pero juntos son **rehacer el corazón de Riders**, la app que Memo ya usa. Por eso esto se **ESCALA** a Memo como decisión de arquitectura (E1) antes de corregir el resto.

---

## E1 (ESCALAR) — ¿Cuánto cambia Riders por dentro?

**A. Riders guarda en piezas (lo que dice hoy el plan)**
- **Cómo funciona:** cada ministerio, persona, evento y versión es una fila aparte en el servidor, y Riders las arma y las desarma.
- **Lo que gana:** es el modelo más ordenado. Management y Riders leen exactamente lo mismo, y los choques entre dos personas se limitan a un evento.
- **Lo que cuesta:** hay que rehacer cómo crea, borra, ordena, carga y guarda Riders. Son los 6 bloqueantes de esta etapa, más rondas de revisión, con más riesgo de romper algo que hoy funciona.

**B. Riders sube su documento tal cual**
- **Cómo funciona:**
  - Cada ministerio de Riders se guarda en el servidor como **un solo documento** (el mismo `Ministerio` de hoy, con sus integrantes, eventos, plot y versiones) y su número de versión.
  - Riders lo carga y lo guarda completo, igual que hoy pero en la nube.
  - Management guarda en sus propias tablas solo lo que es suyo: cuentas, invitaciones e historial, puestos, pendientes, el estado tentativo o cancelado y el link. Lo liga a los ids que ya usa Riders: id del evento e id del integrante.
  - Los datos base del evento (fecha, lugar, hora de llegada) y la lista de integrantes **viven en el documento**. Management los lee y los escribe ahí, con el mismo número de versión.
- **Lo que gana:**
  - Riders casi no cambia: carga y guarda donde guardaba, más las cuentas reales y los avisos.
  - Crear, borrar, ordenar, Restaurar y "Cargar ejemplos" siguen funcionando igual.
  - Subir los datos viejos es copiar el documento.
  - **P13 (sin internet) sale casi gratis:** el navegador puede guardar la última copia como hoy.
- **Lo que cuesta:**
  - **Más choques:** si el líder edita el rider y un coordinador cambia la hora del mismo ministerio al mismo tiempo, choca todo el documento, no solo ese evento. Riders ya tiene la ventana para esto.
  - **Más trabajo en SQL:** la reconfirmación y los avisos leen dentro del documento.
  - **Personas:** la Persona global se liga por (ministerio, id del integrante).

---

## Lo que se corrige igual, sin importar E1 (PROPONER CORRECCIÓN)

- **Contestar en el servidor:** contestar pasa a una función SQL `contestar_link` que solo puede usar la clave `service_role`. Así se hace todo o nada.
- **Cómo hablan las funciones con la base:** hay que nombrar el cliente que usan (`Db.query(sql, params)` con el driver de Postgres para Deno y `SUPABASE_DB_URL`). Es lo que hace posible probarlas en PGlite.
- **Contratos escritos:**
  - las columnas de `avisos_rider`;
  - el JSON de entrada y salida de `link` y `link-lider`;
  - las variables de entorno (dominio de Management para CORS y links, `LINK_SECRETO`).
- **Dependencias:**
  - `app-ministerio/supabase/package.json`, con su configuración de Vitest;
  - PGlite 0.2.17 en Riders;
  - las rutas de import entre los dos repos.
- **Pruebas con un respaldo sin datos reales:** el de Memo está protegido y no va a existir en la máquina de quien despliega.
- **Riders necesita textos nuevos en `app-riders/app/src/i18n.ts` (Modificar):**
  - los avisos;
  - "Subir mis datos";
  - "Se pedirá reconfirmar";
  - los botones de choque;
  - quitar "Todavía no hay cuentas en línea".
- **`ui.tsx` no compila si se copia tal cual a Management:** importa el modelo de Riders. Hay que decir qué se recorta (un `Ctx` propio).
- **"Se pedirá reconfirmar" en Riders:** se pregunta al cambiar uno de los 4 campos. Si el líder cancela, el campo regresa a su valor anterior.
- **"¿Quiénes van?" y el botón "Todos"** (Evento.tsx:430-435, 467) filtran a los invitados de otros eventos.
- **Borrar datos de una persona** también limpia `plot[].etiqueta` y dice qué rutas del JSON toca. `Integrante` no tiene teléfono; solo el equipo.
- **El instrumento** se calcula con `comitiva()` de Riders, no con un campo que no existe.
- **"Ver rider":** la ruta `#/evento/<id>` ya existe. Lo que falta es cambiar al ministerio de ese evento (`actualId`).
- **"Igual que la última vez"** ya no copia invitaciones, así que esa línea se quita.
- **`app-riders/app/.env.example`** no existe: se marca como Crear.
- **De qué clave del navegador se leen los datos viejos:** se recorren `riders-usuarios` y `claveDatos(u.id)`, más `riders-v0`, y se elige por correo o con un selector.
- **Faltan unos detalles más:**
  - que `dispositivos` sea único por `(ministerio_id, huella)`;
  - que `abrir` regrese el id del ministerio;
  - que `abrirPersonal` de una invitación `retirada` responda `ya_no_estas`;
  - que crear una invitación deje su línea de historial.
- **Estilo:**
  - un solo término para "id del navegador";
  - "aviso" solo para los avisos del rider;
  - escribir la condición de `contesto_otro` en el archivo 9;
  - comparaciones explícitas;
  - nombrar los botones;
  - las versiones exactas;
  - "en local" en vez de "en esta Mac";
  - nombres cortos para los criterios.
- **`reconfirmarian` no es "la única copia":** el disparador también la usa. Se reescribe como "el disparador llama a la misma función".

## Lo que depende de E1

- **Si es A:**
  - especificar crear y borrar de cada pieza (`crear_membresia`, `guardar_evento` que también cree, borrar = archivar);
  - el orden (`membresias.orden`);
  - el mapeo campo por campo;
  - `eventos.ref_riders`;
  - el estado de carga, las versiones en `AppData` y el choque por evento;
  - los valores por omisión de `subir_riders`.
- **Si es B:**
  - reescribir el modelo de datos, la vista de avisos, la reconfirmación y `subir_riders` para que trabajen sobre el documento;
  - quitar `guardar_evento`, `evento_rider`, `evento_versiones` y `cambiosParaGuardar`.
