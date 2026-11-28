# Etapa 5 — Revisión "alejarse" (zoom-out + catalizador)

**Documento:** `docs/designs/organizacion-ministerio.md` (líneas 1-673) · **Fecha:** 2026-11-28

| Revisor | Estado |
| --- | --- |
| `egm-zoom-out` (estándar zoom-out) | completado |
| `egm-inventive-catalyst` | completado: **sí detectó falsos compromisos** |

**Contexto que leyeron:**
- el brief;
- `model.ts`, `store.ts`, `calc.ts` y `cuentas.ts` de Riders;
- partes de `Evento.tsx`.

`App.tsx`, `Roster.tsx` y `DECISIONES.md` casi no los revisaron.

## 🔴 Bloqueantes

### B1. Quien confirma en Management no llega al rider: hay dos fuentes de "quién va" (ambos revisores)
- **Dónde:** líneas 258-263; archivos 26 y 27.
- **El problema con la regla que propone el diseño:** `quienesVan` = participación de Riders **y además** `comitiva_rider`.
  - Hoy la participación solo la crea la casilla "¿Quiénes van?", y el diseño la quita. Nadie más la crea. Quien confirma en Management no sale en el rider, y eso rompe el criterio 3.
  - "Sin invitaciones funciona como hoy" deja dos reglas para el mismo evento, sin decir cuándo se pasa de una a otra.
- **Ubicación equivocada:** la casilla vive en `Evento.tsx:413` y en `Guiado.tsx`, no en `Roster.tsx` (el archivo 27 está mal ubicado).
- **Recomendación de los dos:** una sola fuente.
  - `quienesVan` = `comitiva_rider`.
  - La participación se vuelve solo datos técnicos (monitoreo, variante), que se crean con valores de entrada la primera vez que hacen falta.
  - En Riders, la casilla escribe una invitación `confirmo` con canal `lider`.

### B2. El link no se puede volver a mandar (catalizador)
- **Dónde:** líneas 121, 226, 240, 485 y 561.
- **El problema:** la llave sale una sola vez y el servidor guarda solo su huella. Por eso:
  - no se puede "reenviar el link al grupo" (R4) ni "Copiar link" otra vez;
  - un coordinador en otro teléfono nunca tiene la llave.

  Lo único que queda es "Sacar link nuevo", y eso tumba el link que ya está en el grupo.
- **Recomendación:** que la llave no se guarde, sino que se calcule.
  - La llave es `HMAC(secreto_del_servidor, evento_id + generación)`. El servidor guarda solo la generación.
  - Una función con sesión la vuelve a calcular para el líder o un coordinador.
  - Revocar es subir la generación. Lo mismo para el link personal.
- **Costo:** el secreto se vuelve crítico. Si se filtra, sirven todos los links; si se cambia, se caen todos. Hay que documentarlo en `DESPLIEGUE.md`.

## 🟡 Mayores

### M1. El equipo técnico no pasa por las invitaciones (ambos)
- **El problema:** `equipoDelEvento` y la comitiva de Riders leen `logistica.equipo`, una lista que marca el líder (calc.ts:422 y 568; Evento.tsx:436).
- **Consecuencia:** un técnico que declina sigue saliendo en la comitiva, el hospedaje y los pedidos al lugar.
- **Recomendación:** que el equipo también salga de `comitiva_rider` (membresías de tipo `equipo`), y que `logistica.equipo` pase a invitaciones al importar.

### M2. El historial se escribe dos veces y sin canal (ambos)
- **Dónde:** líneas 233-239 contra 438-439.
- **El problema:** `contestar` y la reconfirmación agregan su línea, y el disparador genérico agrega otra. Además, el disparador no sabe el canal ni el aviso de otro dispositivo, y de eso depende el criterio 5.
- **Recomendación:** un solo responsable. Lo escribe el disparador y lee el canal y el aviso de columnas de la invitación (`ultimo_canal`, `ultimo_aviso`).

### M3. La vista `comitiva_rider` se salta las reglas por fila (catalizador)
- **El problema:** en Postgres, una vista corre por defecto con los permisos de quien la creó. Así podría dejar ver comitivas de otros ministerios.
- **Recomendación:**
  - crearla con `WITH (security_invoker = true)`;
  - agregar un caso en `acceso.test.ts`;
  - confirmar que el Supabase de la organización tiene Postgres 15 o más nuevo.

### M4. Management y Riders escriben la misma fila del evento (ambos)
- **Dónde:** archivo 24; líneas 403-409.
- **Choque en cada edición:** con una sola marca `actualizado_en`, cualquier edición en el tablero hace que Riders vea un choque aunque nadie haya tocado lo técnico.
- **La fecha y el lugar:** Riders edita fecha, lugar y hora de llegada como texto. De ida y vuelta se pierde información, y puede pedir reconfirmar sin que nada haya cambiado.
- **Recomendación:**
  - el rider va en su propia tabla (`evento_rider`) con su propia marca;
  - en Riders, la fecha, el lugar y la hora de llegada son solo de lectura, y se editan en Management.

### M5. Copiar `migrar()` al servidor arrastra media app de Riders (zoom-out)
- **Dónde:** líneas 263, 507-515 y 542.
- **El problema:** `migrar()` depende de `catalog`, `plotAuto` y `clausulasLP`. Copiarla al servidor arrastra todo eso y se va a desincronizar.
- **Recomendación:** importar desde Riders.
  - Riders ya tiene `leerRespaldo` y `migrar`, y tiene los datos en el navegador.
  - Riders manda el `AppData` ya migrado a una función SQL que lo guarda todo en una transacción.
  - Se quita "importar" de Management.

### M6. La cookie con dominio propio es complejidad que la v1 no necesita (zoom-out)
- **Dónde:** líneas 244-249, 497-500; P9.
- **El problema:** pide dominio propio en Supabase (posiblemente de pago, sin verificar) o un reenvío desde el hosting.
- **Recomendación:** en la v1, un id guardado en el navegador y mandado en la petición.
  - En el peor caso son 2 toques, y eso ya cumple el criterio 2.
  - El aviso de "contestó otro" funciona igual.
  - P9 sale del despliegue.

## 🟢 Menores

- **m1. Límite de intentos:** la limpieza horaria agrega un trabajo programado en el panel. **Recomendación:** que `limite.ts` borre lo que tenga más de una hora al registrar un intento (ambos).
- **m2. Un solo link vigente:** si dos coordinadores tocan "Mandar" a la vez, puede haber dos llaves. Con B2 se resuelve con la generación (catalizador). `links_evento` como tabla aparte guarda un historial que nadie lee (zoom-out).
- **m3. Estados que no cuadran:**
  - `retirada` aparece en la línea 415 y no en la 204;
  - el objetivo 4 dice "fecha", y el plan dice `inicio`.

  **Recomendación:** listar los 5 estados y decir si cambiar `fin` pide reconfirmar.
- **m4. "Misma cuenta" no es "misma sesión":** con dos apps en dominios distintos, "Ver rider" pide entrar otra vez. **Recomendación:** decirlo, o publicar las dos apps bajo el mismo dominio.
- **m5. El conteo de usos de `participaciones` está mal:** son 32 en 8 archivos (fuera de pruebas y seed), no "unos 20", más los usos de `logistica.equipo`. **Recomendación:** dar la cifra y la lista exactas.

## Lo que no se revisó

- `calc.ts` después de la línea 920.
- La ruta `#/evento/<id>` y "Igual que la última vez" en `App.tsx`.
- `DECISIONES.md`.
- El costo del dominio propio y la versión de Postgres son de memoria.
