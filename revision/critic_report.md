# Etapa 7 — Crítica, ronda 1 (reporte anotado)

**Documento:** `docs/designs/organizacion-ministerio.md` (líneas 1-427, parte de producto) · **Fecha:** 2026-11-28

| Revisor | Estado |
| --- | --- |
| `egm-design` (feature-spec-standard) | completado |
| `egm-structural` (feature-spec-standard) | completado |
| `egm-style` | completado |

**Clasificación** (la hace Claudio, que escribió el documento):
- **PROPONER CORRECCIÓN:** el hallazgo es válido y propongo el cambio.
- **ESCALAR:** necesita lo que solo sabe Memo.
- **DECLINAR:** es menor y no vale el cambio.
- **CONTESTAR:** el revisor se equivocó. En esta ronda no hubo ninguno.

---

## Escalado a Memo (necesita lo que solo él sabe)

### E1. Riders hoy funciona sin internet; con el servidor, no (design 10) — Mayor
- **Contexto:** hoy Riders guarda en el navegador y abre aunque no haya señal (por ejemplo, en un salón o una iglesia sin cobertura). Con el servidor, sin internet no carga.
- **Por qué se escala:** depende de si Memo o los ministerios abren Riders sin señal el día del evento. Eso no está en ningún archivo.
- **Si no importa:** queda como riesgo aceptado ("Riders necesita internet").
- **Si importa:** se agrega una copia de solo lectura de la última versión, guardada en el navegador.

---

## Bloqueantes

### 1. El Resumen y la decisión de "necesidades" todavía dicen "el rider sale solo con los confirmados" (design 3, structural 1, style) — L17, L63
- **Sugerencia:** PROPONER CORRECCIÓN. La decisión de avisos (L90) reemplazó esa regla.
- **Cambios:**
  - L17: "El líder ve el estado de cada persona, y Riders le avisa si el rider no coincide con las respuestas."
  - L63: "El rider de Riders, que el líder ajusta con los avisos."
  - En el "En contra" de la alternativa C: "el líder no se entera de quién confirmó".

### 2. La página del músico necesita saber el estado de la persona, y eso puede exponer respuestas (design 1) — L119, L131, L137, L253, L267-277
- **El problema:** R2 (nombre ya elegido), R4 (qué cambió) y R5 ("contestó otro") necesitan datos que "Abrir" no regresa. Si se agregan, cualquiera con el link del grupo podría ver la respuesta de otro.
- **Sugerencia:** PROPONER CORRECCIÓN.
  - **Qué cambió** es del evento, no de la persona: se muestra a todos ("La hora de llegada cambió: antes 5:00, ahora 6:00"), porque los datos del evento ya son públicos en el link.
  - **La respuesta y "contestó otro" de una persona** solo se muestran con el link personal, o en el navegador que esa misma persona ya usó para contestar (el id del navegador está ligado a esa membresía).
  - Con el link del grupo, desde otro navegador, al tocar un nombre solo aparecen "Voy" y "No puedo", sin la respuesta anterior.
  - Se agrega la llamada `miInvitacion(token, membresiaId, dispositivo)` con esa regla.

### 3. Cambiar los ids de Riders al subir no alcanza todos los lugares donde viven (design 2) — L309-313
- **El problema:** además de `participaciones` y `logistica.equipo`, los ids de integrante están en:
  - `plot[].integranteId`;
  - `plot[].clave` (`${integrante.id}:${k}`, plotAuto.ts:459);
  - las claves de `equipoLleva`;
  - las copias dentro de `versiones`.

  Si falta uno, el plot o las versiones emitidas se rompen sin error.
- **Sugerencia:** PROPONER CORRECCIÓN, con un cambio de enfoque que es más simple: **no se cambian los ids de Riders.**
  - Cada membresía guarda `ref_riders`, el id que Riders usa para esa persona dentro de su ministerio.
  - Las membresías que nacen en Management usan su uuid como `ref_riders`.
  - Las invitaciones siguen apuntando a la membresía, y los avisos cruzan por `ref_riders`.
  - Así el bloque técnico de Riders se sube tal cual.
- **Prueba:** con Kayros, los canales, el plot y las versiones deben ser idénticos antes y después de subir.

---

## Mayores

### 4. Fechas: Riders no tiene "inicio" con hora (design 4) — L230, L302
- **Sugerencia:** PROPONER CORRECCIÓN.
  - `eventos` guarda `fecha` y `fecha_fin` como fechas (sin hora), `hora_llegada` como hora y `zona_horaria`, que el líder elige; si no elige, se usa `America/Mexico_City`.
  - Esto es exactamente lo que Riders ya tiene (`fecha`, `fin`, `horarios.llegada`), así que ir y volver es exacto.
  - Los otros horarios (montaje, prueba, participación) se quedan en el bloque técnico y no piden reconfirmar.
  - La caducidad se calcula con `fecha_fin` y la zona horaria.

### 5. Las reglas por fila dejan que un coordinador haga cosas de más (design 5) — L244, L249-250, L278
- **Sugerencia:** PROPONER CORRECCIÓN, con permisos por tabla y por operación:
  - **`cuentas_ministerio`:** solo la escribe el líder.
  - **`eventos.link_generacion`:** no se puede escribir desde el navegador; solo la cambian las funciones, y solo hacia arriba.
  - **Estado, canal, avisos y "contestó otro" de `invitaciones`:** no se escriben directo. "Marcar respuesta" del líder usa la función SQL `marcar_respuesta`, que pone el canal `lider`. Lo demás lo escriben las funciones.

### 6. El límite de intentos puede bloquear a gente válida (design 6) — L280
- **El problema:** después de "Sacar link nuevo", el link viejo que sigue en el grupo cuenta como inválido y puede bloquear a todos los que comparten el WiFi de la iglesia o la red del celular.
- **Por qué sobra:** con llaves de 128 bits, adivinar no es un riesgo real.
- **Sugerencia:** PROPONER CORRECCIÓN: **quitar el límite** y la tabla `intentos_fallidos`. Así ya no se guarda nada de la IP. El criterio 5 no lo pedía.

### 7. Los avisos no cubren a alguien `retirada` y se calculan en dos apps (design 7) — L304-308
- **Sugerencia:** PROPONER CORRECCIÓN.
  - Una sola vista SQL, `avisos_rider` (`security_invoker`), que compara el bloque técnico con las invitaciones y regresa los avisos.
  - Incluye "X ya no está en la comitiva y sigue en el rider".
  - Las dos apps la leen; ninguna recalcula.

### 8. No se dice a dónde va cada dato de Riders (design 8, structural 3) — L207-245
- **Sugerencia:** PROPONER CORRECCIÓN.
  - **Tabla "Cada dato de Riders y a dónde va":**
    - del ministerio: contacto, descripción, alcance, cláusulas, cláusulas anteriores, marca, archivado y equipo;
    - del usuario: idioma, modo, favoritos y migraciones, que van a `preferencias_usuario`;
    - `actualId`, que se queda en el navegador;
    - lo técnico del evento, que va al bloque.
  - **Descripciones que faltan:** `ministerios`, `solo_evento_id` y `personal_generacion`, bien clasificadas.
  - **Invitados de un solo evento:** Riders los carga como integrantes con `soloEventoId` y los esconde fuera de ese evento.
  - **Para no confundir:** `Integrante.invitado` de Riders quiere decir "voz invitada" y no tiene que ver con el invitado de un solo evento. Va al glosario.

### 9. "Borrar sus datos" no alcanza las copias en versiones ni las notas (design 9) — L87, L250
- **Sugerencia:** PROPONER CORRECCIÓN. El borrado también reemplaza el nombre y el teléfono de esa persona dentro de las versiones emitidas, y borra su nota en las invitaciones.

### 10. Falta una sección de "Riesgos y mitigaciones" (structural 2, design 11)
- **Sugerencia:** PROPONER CORRECCIÓN. Una tabla de riesgo, impacto, mitigación y si se acepta. Los riesgos:
  - **El secreto:** si se filtra o se cambia.
  - **Sin red:** según E1.
  - **El plan gratis de Supabase:** pausa los proyectos sin uso.
  - **Postgres menor a 15.**
  - **La función `link` falla al contestar:** el músico ve "no se pudo guardar, intenta otra vez" y no se pierde nada.
  - **El aviso del rider que nadie atiende.**
  - **iPhone olvida el id del navegador.**
  - **Un tentativo que se cae.**

### 11. Rechazos sin enlace y "por qué" que solo repiten la decisión (structural 4) — L337-409
- **Sugerencia:** PROPONER CORRECCIÓN.
  - Enlazar la sección "Decisiones clave" del brief y `revision/zoom_out_report.md`.
  - En cada "Por qué", dar la razón concreta.
  - Cambiar "Pesada" por "Evaluada" (style).

### 12. El glosario está a la mitad y le faltan términos (style, structural 7) — L160-179
- **Sugerencia:** PROPONER CORRECCIÓN.
  - Moverlo después del Resumen.
  - Agregar: plot, link mágico, huella, generación, canal, LFPDPPP, `ref_riders` y la diferencia entre "Persona" (la tabla) y "persona" (la palabra común).

### 13. Detalles de redacción que confunden (style) — L6, L85-88, L97, L113, L418, L420
- **Sugerencia:** PROPONER CORRECCIÓN.
  - **L6:** "parte de las decisiones salen del brief; las demás están aquí".
  - **L85-88:** decir qué decía el brief y qué se quedó.
  - **L97:** media línea por corrección.
  - **"Link enviado al grupo" → "Marcado como enviado"** (la app no sabe si el mensaje se mandó).
  - **L418:** separar en tres viñetas, cada una con su alcance.
  - **L420:** decir que la carga es una estimación del brainstorm.

---

## Menores

| # | Hallazgo | Sugerencia |
| --- | --- | --- |
| 14 | Objetivo 5: "requiere ¿No eres Juan?" es absoluto; otro teléfono o una ventana privada contestan sin marca (design 12, style) | PROPONER CORRECCIÓN: "Links revocables y difíciles de adivinar"; contestar por otro desde un navegador ya ligado deja marca. |
| 15 | Las membresías no tienen marca de versión (design 13) | PROPONER CORRECCIÓN: agregar `version`. |
| 16 | "Se intenta otra vez" no dice quién (design 14, style) | PROPONER CORRECCIÓN: "el líder puede volver a intentarlo". |
| 17 | Preguntas abiertas fuera de orden y numeración con huecos (structural 5, style) | PROPONER CORRECCIÓN: ordenarlas, agregar Postgres 15 y decir a dónde fueron las cerradas. |
| 18 | Rutas sin enlace (structural 6) | PROPONER CORRECCIÓN. |
| 19 | El diagrama no muestra `#/p/` (structural 9) | PROPONER CORRECCIÓN. |
| 20 | "draft", "brainstorm", "Goldfish" (style) | PROPONER CORRECCIÓN: "borrador" y "lluvia de ideas"; explicar Goldfish en el glosario. |
| 21 | Varios verbos para el mismo botón (regenera, cancelar, revocar) (style) | PROPONER CORRECCIÓN: usar "Sacar link nuevo" y "revocar". |
| 22 | Títulos subjetivos ("Roles claros", "Éxito real", "El secreto es crítico") (style) | PROPONER CORRECCIÓN. |
| 23 | Dos textos distintos para el mismo aviso (style) | PROPONER CORRECCIÓN: uno solo. |
| 24 | Viñetas `-` y `*` mezcladas (structural 8) | DECLINAR: se ven igual. |
| 25 | "2026-11-28 · (decisión del autor)" repetido en cada decisión (style) | DECLINAR: es un registro, y la fecha y el autor por línea sirven. |
| 26 | Contratación y criterio 3 repetidos en varios lugares (style) | DECLINAR: cada mención está en su sección. |
| 27 | "decisión mecánica" y "una prueba chica" sin definir (style) | PROPONER CORRECCIÓN: definir y nombrar la prueba. |
