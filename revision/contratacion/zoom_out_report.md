# Etapa 5 · Zoom out y concesiones falsas — diseño de la contratación

**Diseño revisado:** [docs/designs/contratacion.md](../../docs/designs/contratacion.md), las 931 líneas.
**Fecha:** 2026-11-28.
**Revisores:**
- `egm-zoom-out`, con el estándar `zoom-out-standard`;
- `egm-inventive-catalyst`, en modo REVIEW.

Ninguno de los dos había visto la conversación.

**Contexto que leyeron:**
- el brief y las notas;
- el brainstorm;
- el diseño de la etapa 1;
- las migraciones 0001 a 0005;
- `functions/_shared/`;
- `app/src/api.ts`.

**Verificado por Claudio en el código:**
- **M1 es cierto.** `guardar_evento` crea el evento y su bloque del rider juntos (`0003_reglas.sql:198-199`). Si falta el bloque, Riders supone la versión 1 (`servidor.ts:116`) y el `update` del rider no encuentra fila. Así, el cambio se pierde y nadie se entera.
- **C1 es cierto.** La hora de la misa vive en el rider (`horarios.participacion`, `model.ts:273`), no en `eventos`.

## Veredicto

| Revisor | Veredicto |
| --- | --- |
| Zoom out | Pasa con cambios. Sin bloqueantes; 5 mayores y 10 menores, casi todos para quitar o simplificar. |
| Catalizador | Hay concesiones falsas, ninguna bloqueante: 1 mayor y 5 menores. |

**Lo que los dos dejan como está:**
- el evento conserva sus tres estados, y la solicitud se guarda aparte;
- el paso se calcula, no se guarda;
- las versiones son fijas y llevan huella;
- la pantalla y el PDF salen de una sola lista;
- el link del cliente usa una llave de otro tipo;
- no se agrega ningún servicio nuevo;
- Riders no se toca;
- todas las decisiones de Memo (dos documentos, tarifas, firma, D1, precio o donativo, confirmar al firmar).

## Hallazgos

### Mayores

| # | Revisor | Hallazgo | Propuesta |
| --- | --- | --- | --- |
| **M1** | Zoom out | El evento que nace del link no crea su bloque del rider (líneas 299-306 y 610). Si después se edita en Riders, el cambio se pierde sin aviso. | `cliente_enviar` y `marcar_contestada` crean también el bloque del rider vacío, más una prueba. |
| **C1** | Catalizador | "Solo se avisa en el link" no tiene por dónde avisarse: `cliente_abrir` no devuelve nada del evento, y R5 no se puede cumplir (líneas 170-176 y 599-606). El contrato cita "rider versión N", que queda congelada aunque el rider cambie. | Dos zonas en el link: **"Lo firmado"** (fijo) y **"Datos de hoy"** (de solo lectura, armada al abrir: fecha, lugar, horarios, contacto del día). El contrato cita "el rider vigente, que se consulta en este link". Falta decidir qué campos ve el cliente; por ejemplo, si ve nombres de la comitiva. |
| **M2** | Zoom out | `historial_contratacion` repite fechas y autores que ya se guardan en `contrataciones`, `documentos` y `pagos`. Además, lo escribirían 8 funciones distintas, cuando en la etapa 1 lo escribe un solo disparador. | Quitar la tabla. El historial de la pantalla se arma ordenando lo que ya está guardado. |
| **M3** | Zoom out | El "ya descargué" de `borrar_ministerio` es de palabra: el servidor no puede saber si de verdad se descargó. La excepción del disparador para dejar borrar documentos es una pieza más que se puede romper. El botón "Borrar ministerio" en Management salió de una propuesta de Claudio, no de una decisión de Memo. | Quitar `p_confirmo_descarga` y la regla de borrado del disparador, que se queda solo para impedir cambios. Opción más pequeña: pasar "Borrar ministerio con contratos" a la siguiente etapa y quedarse con "Descargar todo". |
| **M4** | Zoom out | La plantilla `{si:hecho}…{/si}` anidada repite lo que ya hacen las condiciones por cláusula. Es difícil de escribir para un ministerio que no programa, y es lo que obliga a copiar Riders a mano (alternativa D). | Pasarla a la siguiente etapa. Por ahora, condiciones por cláusula y variables simples (`{cliente}`, `{fecha}`, `{lugar}`, `{total}`). |
| **M5** | Zoom out | El plan va por capas (base → servidor → app → entrega), así que nada se puede probar hasta el final de los 28 archivos. | Reordenarlo en dos bloques de punta a punta. **Primero:** R1–R4 (link → firma → PDF). **Después:** R5–R9, pagos y borrados. No se descarta nada. |

### Menores

| # | Revisor | Hallazgo | Propuesta |
| --- | --- | --- | --- |
| C2 | Catalizador | Borrar desde Riders falla con **cualquier** contratación, aunque no tenga nada enviado. Además, no se dice si los ajustes, las tarifas y las cláusulas se borran en cascada. | Que la base solo rechace el borrado si hay documentos enviados; si no, limpia y deja borrar. Ajustes, tarifas y cláusulas en cascada. |
| C3 | Catalizador | El contrato no se puede preparar hasta que el cliente acepta la cotización, y el cliente espera. | El equipo deja listas las cuotas y las cláusulas junto con la cotización. Al aceptar, el contrato se manda con un toque. Siguen siendo dos documentos. |
| C4 | Catalizador | El riesgo de "fecha apartada sin pago" se resuelve a mano, pero sin ninguna señal. | Una marca calculada, "Anticipo sin anotar", junto al paso. No cambia el estado del evento. |
| C5 | Catalizador | Dos reglas solo las cumple la pantalla: que la cotización no lleve desglose, y que el total del contrato sea igual al de la cotización aceptada. | Dos revisiones dentro de `emitir_documento`. |
| C6 | Catalizador | "No hay Deno" y "Supabase solo sube `functions/`" se usan como razones, y no lo son: la lógica se prueba en Node, y `contratacion.ts` vive en la app. | Corregir esas dos razones en el texto. Las decisiones no cambian. |
| m1 | Zoom out | `nombre_documento` y `moneda` se vuelven ajustes, sin que Memo lo haya pedido. | Dejar "Cotización" y MXN como constantes en el código. |
| m2 | Zoom out | Ligar cada pago a una cuota es frágil: si sale una versión 2 del contrato, la liga apunta mal. Además, el saldo va en la siguiente etapa. Objeción a una línea del brief. | Por ahora, un pago es monto, fecha y nota. La liga con la cuota entra junto con el saldo. |
| m3 | Zoom out | Las tarifas se archivan y las cláusulas se borran, sin una razón para la diferencia. | Borrar las tarifas igual que las cláusulas, ordenadas por nombre. |
| m4 | Zoom out | "Una contratación por evento" no está asegurado en la base. | `unique (evento_id)`. |
| m5 | Zoom out | El plan técnico repite el plan de implementación, y ya no coinciden: el disparador, `clausulasQueAplican`, el hecho `donativo` y `sugerir`. | El plan técnico se queda en piezas y flujo, y los detalles van solo en la implementación. |
| m6 | Zoom out | Helvetica no puede dibujar emojis ni letras de otros idiomas, así que el PDF truena. El logo tiene que ser PNG o JPG. | Cambiar esos caracteres por otros parecidos, con una prueba que lleve un emoji. Revisar el formato del logo. |
| m7 | Zoom out | "Cualquiera puede comprobar" la huella no es cierto: hace falta acceso a la base. | Escribir "el equipo puede comprobar". |
| m8 | Zoom out | `cerrar_contratacion` no tiene recorrido. | Explicarlo en una línea: la contratación sale de "Por contestar" y el link deja de servir. |
| m9 | Zoom out | Hay palabras sin explicar: TdD, D-020, D-105, D-116, D-119, Kayros. | Agregarlas al glosario. |
| m10 | Zoom out | El archivo 28 es este mismo documento. | Dejar solo "borrar `notas_contratacion.md`". |

**Lo que los revisores no revisaron:**
- No corrieron pruebas.
- No comprobaron `sha256` en PGlite.
- No leyeron completo el diseño de la etapa 1.
