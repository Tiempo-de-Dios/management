# Etapa 7 — Crítica, ronda 2 (reporte anotado)

**Documento:** `docs/designs/organizacion-ministerio.md` (líneas 1-569) · **Fecha:** 2026-11-28

| Revisor | Estado | Bloqueantes |
| --- | --- | --- |
| `egm-design` | completado | 0 |
| `egm-structural` | completado | 0 |
| `egm-style` | completado | 0 |

**¿Ronda limpia?** No. No hay bloqueantes, pero hay mayores sin resolver. Faltan dos rondas limpias seguidas.

---

## Mayores

### 1. Guardar desde Riders tiene cuatro huecos (design 1) — L404-416
- **Los huecos:**
  - **Al cerrar la página:** Riders escribe de golpe al cerrar (`pagehide`, store.ts:184-216), y una escritura por red en ese momento se puede perder.
  - **Guardado a medias:** un evento se guarda en dos filas, y si una choca y la otra pasa, queda la mitad guardada.
  - **Después del choque:** no se dice qué hace el usuario después del aviso de que otra persona guardó.
  - **Reconfirmar desde Riders:** cambiar la fecha o la hora desde Riders pide reconfirmar sin avisar, y volver al valor original deja a todos en *por reconfirmar*.
- **Sugerencia:** PROPONER CORRECCIÓN.
  - Guardar un evento con una sola función SQL (`guardar_evento`) que revisa las dos versiones y escribe todo o nada.
  - Al cerrar con cambios sin guardar, el navegador pregunta antes de salir (`beforeunload`).
  - Si alguien guardó antes, se usa la misma ventana que Riders ya tiene para "otra pestaña": [Ver lo de la otra persona] / [Quedarme con lo mío].
  - **"Por reconfirmar" se calcula comparando** la copia de lo que confirmó cada quien con el evento actual. Si el valor regresa a lo confirmado, la invitación regresa a *confirmó*.
  - Riders muestra el mismo aviso "Se pedirá reconfirmar a N personas" antes de guardar esos campos.

### 2. Las versiones emitidas hacen crecer el bloque técnico (design 2) — L291, L314
- **El problema:** cada versión copia el evento y el ministerio completos, con el logo, y Riders reenvía todo en cada guardado.
- **Sugerencia:** PROPONER CORRECCIÓN.
  - `versiones` va a su propia tabla, `evento_versiones`, a la que solo se le agregan filas.
  - El logo no se repite: cada versión apunta a la marca del ministerio que se usó.
  - `borrar_datos_persona` limpia esa tabla.

### 3. La Persona no ayuda a juntar duplicados como dice la alternativa H (design 3) — L86, L272, L497-500
- **Sugerencia:** PROPONER CORRECCIÓN. Hay que decirlo honesto: en la v1, la Persona solo reserva el lugar en el modelo. Juntar personas de distintos ministerios va a ser trabajo de la etapa de choques (por ejemplo, con teléfono verificado o con cuenta). La decisión del autor no cambia, solo su porqué.

### 4. Falta `archivado` en `eventos` (structural 1) — L284-290
- **Sugerencia:** PROPONER CORRECCIÓN: agregarlo.

### 5. La carga está mal calculada (style) — L561-562
- **El problema:** con 1,000 ministerios, 50 eventos al año y de 8 a 20 personas por evento, salen cientos de miles de invitaciones al año, no "decenas de miles".
- **Sugerencia:** PROPONER CORRECCIÓN: corregir la cifra y quitar "es poco" sin dato.

### 6. "Marca", "subir" y "llave" tienen varios sentidos (style) — varias líneas
- **Sugerencia:** PROPONER CORRECCIÓN.
  - **Marca:** "número de versión" para `version`, "id del navegador" para el navegador, y "marca" solo para el logo y los colores.
  - **Subir:** "desplegar" para publicar, "aumentar" para la generación, y "subir" solo para los datos de Riders.
  - **Llave:** "clave de administrador (`service_role`)" para la de Supabase, y "llave" solo para la parte secreta del link.

### 7. Juan ve "Contestó otro" solo en ciertos casos, y el texto promete más (style, design 4) — L204, L356-360, L449
- **Sugerencia:** PROPONER CORRECCIÓN.
  - Precisar: "desde un navegador ya ligado a él o con su link personal".
  - Agregar a los riesgos aceptados que alguien en un navegador nuevo puede contestar como Juan y quedar ligado a él.
  - Aclarar que la nota **no** se regresa en la página: solo el estado.

### 8. El criterio 8 no se puede medir tal como está (style) — L81
- **Sugerencia:** PROPONER CORRECCIÓN, aclarando el texto que aprobó el autor sin cambiar su intención: "el líder no manda mensajes individuales para pedir respuesta, salvo los links personales".

### 9. "Ya verificado" no dice dónde está la prueba (style) — L117
- **Sugerencia:** PROPONER CORRECCIÓN, con honestidad: el script corrió el 2026-11-28 en la carpeta temporal de la sesión y no se conservó. La prueba que queda es el archivo 7 del plan.

---

## Menores (todos PROPONER CORRECCIÓN, salvo lo indicado)

- **Caducidad:** usar `fecha_fin` o, si no hay, `fecha` (design 5).
- **`ref_riders`:** en las membresías creadas en Management, incluidos los invitados, vale el uuid de la membresía (design 6).
- **Crear un ministerio:**
  - **El ministerio nuevo:** la función SQL `crear_ministerio` escribe el ministerio y la primera fila de líder.
  - **`origen_riders`:** es único **por usuario**; si dos personas suben el mismo respaldo, cada una tiene su copia y ninguna se entera de la otra (design 7).
- **`persona_id` no se lee desde el navegador:** las membresías se leen por una vista sin esa columna (design 8).
- **Un evento cancelado se puede reabrir** (pasa a tentativo); sus invitaciones se conservan como estaban (design 9).
- **`zona_horaria` es un campo nuevo:** al subir de Riders recibe `America/Mexico_City` (structural 2).
- **Se quita `idioma` de `ministerios`:** Riders no lo tiene, y el idioma es del usuario (structural 3).
- **Las P vienen de las preguntas abiertas del borrador:** se dice así, y "Pregunta 7 del brief" queda como "la pregunta 7 del brief" (structural 4).
- **Referencias con el título exacto,** "Riesgos y mitigaciones" (structural 5).
- **Se quita la regla de mayúsculas del glosario:** las tablas se nombran por su nombre en código (structural 6).
- **Valores de `ultimo_canal`:** `grupo`, `personal`, `lider` y `sistema` (structural 7).
- **La columna "¿Aceptado?" en blanco** pasa a "No aplica: queda cubierto" (structural 8, style).
- **Correcciones técnicas:** "(aprobadas por el autor)" (structural 9).
- **"Requisitos no funcionales"** se mueve antes de "Riesgos y mitigaciones" (structural 10).
- **Una línea en blanco después de cada título** de las alternativas (structural 11).
- **Frases:**
  - "no es posible en la práctica" en los tres lugares;
  - "Claudio" se define como el asistente de código;
  - se quita "método Elephant Goldfish" del encabezado;
  - "token" pasa a "id y llave";
  - "bloque técnico" entra al glosario;
  - "ir y volver es exacto" se reescribe;
  - la señal para agregar la cookie: "si el líder ve respuestas repetidas de navegadores nuevos";
  - las frases exageradas de las alternativas A, G y H se cambian (style).
- **"unos días" de iPhone:** DECLINAR el número exacto (7 días), porque el revisor lo citó de memoria y nadie lo verificó. Se queda "unos días".

---

**Cierre de la etapa 7 (2026-11-28):** el autor decidió pasar a la etapa 8 después de la ronda 2, sin dos rondas limpias seguidas. La ronda 2 no tuvo bloqueantes, y sus mayores ya se aplicaron. Los detalles que queden se aceptan para que los revise la etapa 8.
