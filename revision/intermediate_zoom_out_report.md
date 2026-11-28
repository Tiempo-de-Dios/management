# Etapa 8 — "Alejarse otra vez" (zoom-out intermedio)

**Documento:** `docs/designs/organizacion-ministerio.md` (líneas 1-998) · **Fecha:** 2026-11-28

| Revisor | Estado |
| --- | --- |
| `egm-zoom-out` (estándar zoom-out) | completado |

**Qué revisó:** si las correcciones de las etapas 5 a 7 hicieron el diseño más pesado de lo necesario.

**Lo que ya se había quitado:** el límite de intentos, la cookie con dominio propio, `links_evento` y la copia de `migrar()` en el servidor.

**Lo que se agregó:** 3 vistas, 7 funciones SQL, 3 disparadores y 4 tablas. Casi todo se justifica, pero algunas piezas protegen casos que no pasan en la v1 o repiten una regla en varios lugares.

## 🔴 Bloqueantes
Ninguno.

## 🟡 Mayores

### M1. Quitar el logo de las versiones emitidas no se puede cumplir (L301, L649, L949)
- **El problema:** el logo vive dentro del ministerio y no hay un lugar fijo al que apuntar.
- **Qué rompe:** si el ministerio cambia su logo, las versiones viejas se quedan con el nuevo. Eso rompe el criterio 7 ("versiones idénticas").
- **Lo que ya resolvía el problema real:** el crecimiento del bloque ya se arregló con la tabla aparte, porque cada versión se escribe una sola vez.
- **Recomendación:** guardar cada versión completa, con su logo, y quitar `marca_usada` y la restitución del logo.

### M2. `membresias_ver` y el permiso por columna protegen un caso que no existe en la v1 (L335, L670, L698, L718, L733, L741)
- **El problema:** en la v1, cada membresía tiene su propia Persona, y dos ministerios nunca comparten un `persona_id`.
- **Recomendación:**
  - quitar la vista y el permiso por columna, y leer `membresias` directo;
  - esconder `persona_id` en la etapa de choques;
  - la tabla `personas` se queda, porque es decisión del autor.

### M3. Dos señales para el mismo hecho (L27, L310-312, L657, L812-813)
- **El problema:** `contesto_otro` y `aviso_otro_dispositivo` se prenden con la misma condición.
- **Recomendación:** dejar solo `contesto_otro`, que el disparador lo copie al historial, y unir las dos entradas del glosario.

### M4. La regla de qué cambios piden reconfirmar vive en 3 lugares (L403, L679, L860, L910, L917)
- **Dónde está repetida:** en el disparador SQL, en `pideReconfirmar` (Riders) y en `Evento.tsx` (Management).
- **Recomendación:** una sola función SQL, `reconfirmarian(evento_id, nuevos_valores)`, que regrese a cuántos se les pediría reconfirmar. Las dos apps la llaman.

## 🟢 Menores

- **m1. Disparador de generación de más:** las columnas ya no se pueden escribir desde el navegador. **Recomendación:** quitarlo.
- **m2. La acción `enviado` y su candado:** no es de seguridad. **Recomendación:** que el líder o el coordinador escriban directo `enviado_al_grupo_en`.
- **m3. La vista `estado_comitiva`:** el tablero puede leer las tablas con las mismas reglas. **Recomendación:** quitarla.
- **m4. `zona_horaria` por evento, con selector y prueba al segundo:** solo se usa para la caducidad. **Recomendación:** quitarla y caducar 2 días después de `coalesce(fecha_fin, fecha)`.
- **m5. `preferencias_usuario.migraciones`:** son por usuario, pero los datos son del ministerio, así que un coordinador las volvería a correr. **Recomendación:**
  - correr `migrar()` solo antes de `subir_riders`;
  - dejar `idioma` y `modo` en el navegador;
  - quitar `preferencias_usuario` si ya no queda nada en ella.
- **m6. El documento pesa más que el diseño:** **Recomendación:**
  - dejar en el glosario solo los términos del producto;
  - cambiar "Correcciones técnicas" por un enlace a `revision/`.

## No revisó
- `store.ts` y `calc.ts`.
- Si la vista `avisos_rider` se puede escribir en SQL sobre el jsonb.

## Nota de Claudio
- **Todo es quitar o juntar.** No hay hallazgos que agreguen piezas.
- **m5 deja un hueco:** `favoritos` (las imágenes favoritas del plot) también es del usuario. Si se quita `preferencias_usuario`, se quedan en el navegador como `idioma` y `modo`, y no se comparten entre aparatos. Hoy tampoco se comparten.
