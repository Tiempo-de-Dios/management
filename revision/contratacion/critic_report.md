# Paso 7 · Crítica — diseño de la contratación

**Diseño revisado:** [docs/designs/contratacion.md](../../docs/designs/contratacion.md), líneas 1 a 621: lo que se construye, sin el plan de implementación. Ya tiene aplicados los pasos 5 y 6.
**Fecha:** 2026-11-28.

**Revisores** (ninguno había visto la conversación; se lanzaron en paralelo):
- `egm-design`, con el estándar `feature-spec-standard`;
- `egm-structural`, con `feature-spec-standard`;
- `egm-style`, sin estándar y con reglas en español.

**Verificado por Claudio en el código:**
- **D-M1 es cierto.** Con el evento cancelado, el link del músico ya responde `evento_cancelado` (`0003_reglas.sql:375`). En la etapa 1, reabrir un evento cancelado lo pasa a tentativo (P14 de `organizacion-ministerio.md`).

## Veredicto

| Revisor | Veredicto |
| --- | --- |
| Diseño | Pasa con cambios. 1 bloqueante, que es de forma (faltan las secciones de riesgos y de requisitos no funcionales); 4 mayores y 9 menores. |
| Estructura | Todavía no pasa por el mismo bloqueante. 3 mayores y 9 menores. |
| Estilo | Pasa con cambios. 4 mayores y 17 menores. |

## Bloqueante (lo encontraron diseño y estructura)

**B1. Faltan las secciones "Riesgos y mitigaciones" y "Requisitos no funcionales".**
- La etapa 1 sí las tiene (`organizacion-ministerio.md:498` y `:518`). Aquí los riesgos están sueltos por el documento, y los tres que Memo aceptó en el brief no aparecen juntos.
- **Arreglo:** una tabla de riesgos con las mismas columnas que la de la etapa 1, más tres líneas de requisitos (carga, privacidad, despliegue). La tabla lleva estos riesgos:
  - fecha apartada sin pago;
  - cotización equivocada sin revisión;
  - poco valor legal de la firma;
  - link reenviado;
  - **`LINK_SECRETO` filtrado o cambiado**, que tumba también los links de los clientes. Es una consecuencia nueva de reusar el mismo secreto;
  - el PDF distinto de la pantalla;
  - emojis y logos SVG en el PDF;
  - un link sin fecha que nunca caduca;
  - un administrador de la base que quita el disparador;
  - Supabase gratis que pausa el proyecto;
  - el nombre del cliente que se queda en el contrato.

## Mayores

| # | Revisor | Hallazgo | Arreglo propuesto |
| --- | --- | --- | --- |
| D-M1 | Diseño | Con el evento cancelado, el cliente **sí puede** aceptar y firmar, y no ve que se canceló. Además, si se reabre un evento cancelado con contrato firmado, queda tentativo y nada lo vuelve a confirmar. | Con el evento cancelado, aceptar y firmar responden `evento_cancelado`, y el link dice "Este evento se canceló", la misma frase de la etapa 1. Para el evento reabierto: confirmarlo o avisarle al equipo. |
| D-M2 | Diseño | Una cotización nueva no anula el contrato mandado sin firmar, así que el cliente podría firmar el precio viejo. Tampoco está definido el paso en esas combinaciones. | Mandar una cotización reemplaza cualquier contrato sin firmar. Un contrato nuevo reemplaza al anterior sin firmar en cuanto se manda. El diagrama dice qué paso toca en cada caso, y cada caso lleva su prueba. |
| D-M3 | Diseño | `misa` y `sonido` salen de la solicitud, que ya no cambia: si el cliente contestó "no sé", la cláusula nunca aparece. `varios_dias` debería salir del evento. | La misma regla que "quién cubre qué": la solicitud llena el borrador y el equipo decide. `varios_dias` sale de la `fecha_fin` del evento. |
| D-M4 | Diseño | Las intenciones de oración pueden ser datos sensibles (creencias, salud), y no hay aviso de privacidad para el cliente. No es asesoría legal. | Ampliar P1 para que el abogado revise también el aviso. Agregar un link al aviso del ministerio y una casilla de aceptación antes de enviar las intenciones. |
| E-M2 | Estructura | Las razones de rechazo de las alternativas dicen quién decidió, pero no la razón, y "la revisión" no lleva link. | Poner primero la razón y después quién decidió, y enlazar el brainstorm, el paso 5 y el brief. |
| E-M3 / S-m8 | Estructura y estilo | P4 (los 90 días) y P6 (marcar como contestada) aparecen como si ya estuvieran decididas. | Marcar "(propuesta de Claudio, P4/P6)" donde se usan. |
| S-M1 | Estilo | El glosario dice "una contratación por evento"; el resto dice "una abierta". | Cambiar el glosario. |
| S-M2 | Estilo | "Reparar el equipo" se confunde con el equipo de personas. | "Reparar instrumentos y aparatos de sonido". |
| S-M3 / D-m3 | Estilo y diseño | La huella del PDF promete más de lo que comprueba: solo dice a qué versión corresponde, y no cubre la firma. | Explicar que el servidor revisa la huella al aceptar y al firmar, y que la huella del PDF sirve para encontrar la versión guardada. |
| S-M4 | Estilo | "Riders sigue igual" va más allá de lo que el documento sostiene: hay un caso donde Riders se comporta distinto (borrar un ministerio con documentos). | "El código de Riders no cambia; lo único distinto es…". |

## Menores (resumen)

**Diseño:**
- m1: firmar sube `eventos.version`.
- m2: el servidor revisa que las cuotas sumen el total.
- m4: faltan dos alternativas: "firma dibujada o solo nombre" y "documento armado en la app o en el servidor".
- m5: el "contacto del día" le enseñaría un teléfono al cliente.
- m6: `select … for update` en las escrituras de una contratación.
- m7: al diagrama le falta el caso de cerrar porque se borró el evento.
- m8: el logo se mete una sola vez y, si falla, el PDF sale sin logo.
- m9: falta una coma.

**Estructura:**
- m1: en la línea de las alternativas, "etapa 5" va como "paso 5" y "este borrador" como "este diseño".
- m2: el PDF se explica dos veces (sección D1 y alternativas O y P).
- m3: el aviso de mínimo de la tarifa pasa a preguntas abiertas como P7.
- m4: una línea repetida.
- m5: D-105 no se usa.
- m6: "huella" tiene dos sentidos.
- m7: "borrador" tiene tres sentidos.
- m8: "Datos de hoy" se define dos veces.
- m9: formato: R11 no tiene "Antes", el diagrama mezcla estilos y las viñetas no son parejas.

**Estilo:**
- m1 a m17: "autor" se cambia por "Memo"; "links que ya se mandaron"; los nombres de la versión del rider; "si son distintos"; "con el resto"; dónde se cambia la hora; las cifras de pruebas como requisito; "lo propuso"; adjetivos y relleno.
