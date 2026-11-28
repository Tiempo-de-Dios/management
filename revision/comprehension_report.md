# Etapa 6 — Prueba de comprensión

**Documento:** `docs/designs/organizacion-ministerio.md` · **Fecha:** 2026-11-28

**Cómo se hizo:** el revisor (`egm-comprehension`) leyó **solo** el documento, sin otros archivos ni estándar. Estado: completado.

## Paráfrasis de la parte de producto (líneas 1-396)

**Qué se construye:** **Management**, una app web pública para cualquier ministerio de música. Es hermana de **Riders** y usa el mismo Supabase de la organización.

**El problema que resuelve:** hoy el líder pregunta uno por uno por WhatsApp quién va.

**Cómo funciona:**
- El líder crea el evento (tentativo, confirmado o cancelado), propone la comitiva y manda un solo link al grupo.
- Cada músico abre el link sin cuenta, toca su nombre y contesta "Voy" o "No puedo".
- Quien no está en el grupo recibe un link personal con su propia llave.
- Las respuestas quedan en Invitaciones, con un historial al que solo se le agregan líneas.

**El rider nunca cambia solo:**
- Riders compara su casilla "¿Quiénes van?" con las invitaciones y propone "Quitar" o "Agregar".
- Management marca los eventos donde el rider no coincide.
- Si cambia la fecha, el lugar o la hora de llegada, los que confirmaron pasan a "por reconfirmar".

**Los links:**
- Las llaves se calculan con HMAC y un secreto, así que no se guardan.
- Se revocan subiendo un número de generación y caducan después del evento.

**Lo demás:**
- El líder y los coordinadores ven lo mismo, y las reglas por fila separan a los ministerios.
- Riders deja de guardar en el navegador y sube sus datos viejos una sola vez.
- La contratación queda para la etapa 2.

## Paráfrasis del plan de implementación (líneas 397-671)

Son cinco etapas:

1. **Base de datos:** migraciones SQL con el modelo, las reglas por fila, los disparadores de reconfirmación e historial, la vista `estado_comitiva` y la función `subir_riders`. Se prueban con PGlite.
2. **Funciones del servidor:**
   - la lógica va en TypeScript compartido (llaves, link y límite de intentos) y se prueba con Vitest;
   - dos funciones delgadas la envuelven: `link`, pública, y `link-lider`, con sesión.
3. **App Management:** pantallas de entrada, tablero, evento, integrantes, coordinadores y página del músico. Copia el diseño y el i18n de Riders.
4. **Riders con el servidor:** el store pasa a Supabase, con control de versión y conversión de fechas. Se agregan la banda de avisos y el botón para subir datos.
5. **Entrega:** `DESPLIEGUE.md`, con lo que PGlite no cubre, y el README.

## Hallazgos

### 🔴 Bloqueante
- Ninguno. Pudo parafrasear las dos partes.

### 🟡 Mayor

**C1. El formato del link no es uno solo** (L175, L186, L495, L576)
- Aparece como `/r/<llave>`, como `/r/<eventoId>.<llave>` y como `#/r/<token>`.
- "Id corto" no está definido, y los ids son uuid.
- **Recomendación:** definir un solo formato y decir cómo se encuentra la fila.

**C2. No se explica cómo se invita a un coordinador** (L145-149, L572-573)
- `cuentas_ministerio` necesita un `user_id`, y Sofía quizá todavía no tiene cuenta.
- Ninguna función del servidor hace la invitación.
- **Recomendación:** describir el flujo y nombrar la pieza del servidor que lo hace.

**C3. No se dice cómo se ligan la casilla de Riders y las invitaciones** (L272-280, L597, L613)
- Las participaciones viven en el jsonb de `evento_rider`, y las invitaciones apuntan a `membresia_id`.
- **Recomendación:** decir si el jsonb guarda ids de membresía y si `subir_riders` los reescribe.

**C4. No se dice qué pasa si la subida se repite** (L155, L281-286, L463-469)
- Una segunda subida podría duplicar los ministerios.
- **Recomendación:** definir si se bloquea, se ignora o se fusiona.

**C5. Riders para quien no es ministerio** (L71, L271, L355)
- No se sabe si una banda sin ministerio crea uno, ni si Riders sigue funcionando sin cuenta.
- **Recomendación:** aclararlo.

**C6. "Aviso" se usa para tres cosas** (L137, L220, L245, L459)
- Aviso de rider, aviso de otro dispositivo y aviso de privacidad.
- No se definen los valores de `ultimo_aviso` ni cuándo se limpia `contesto_otro`.
- **Recomendación:** renombrar y definir.

**C7. No hay forma de revocar un link personal** (L323-326, L499-500, L516-523)
- Ninguna acción sube `personal_generacion`.
- **Recomendación:** agregar la acción o declarar que no se puede revocar.

### 🟢 Menor
- **c1. Referencias sin explicar:** P10, P9, "Pregunta 4" y "Pregunta 7" remiten al brief sin explicarse.
- **c2. Términos del proyecto sin definir:** Kayros, D-097, D-119, D-093, TdD, "Igual que la última vez", "los 3 casos de prueba fijos", `/probar-riders`, `prueba.localhost` y `revisor-decisiones`.
- **c3. La hora exacta de caducidad:** no queda claro si es al empezar o al terminar el día siguiente al fin del evento.
- **c4. El límite de intentos:** no se dice si bloquea también las llaves válidas desde esa IP, ni cómo se calcula la huella de la IP.
- **c5. La reconfirmación en eventos tentativos:** el disparador no revisa el estado del evento, pero la advertencia solo sale en los confirmados.
- **c6. Faltan transiciones:** qué pasa con los que declinaron cuando cambia la fecha, y qué pasa si se vuelve a agregar a alguien `retirada`.
- **c7. Campos sin definir:** `marca`, `notas` contra `notas_internas` y `lugar_maps_url`.
- **c8. "Management" se usa antes de definirse:** hay que nombrarlo en el Resumen.
