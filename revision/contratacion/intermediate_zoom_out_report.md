# Paso 8 · Alejarse otra vez — diseño de la contratación

**Diseño revisado:** [docs/designs/contratacion.md](../../docs/designs/contratacion.md), completo (1077 líneas), con los pasos 5, 6 y 7 ya aplicados.
**Revisor:** `egm-zoom-out`, con el estándar `zoom-out-standard`. Revisó si lo que se agregó en los pasos 6 y 7 infló el diseño.
**Fecha:** 2026-11-28.

**Verificado por Claudio en el código:**
- Una versión emitida del rider guarda el evento completo, horarios incluidos: `VersionEmitida.evento` en `app-riders/app/src/model.ts:232-237`. Eso confirma lo que M3 suponía.

## Veredicto

**Pasa con cambios. No hay bloqueantes.**

Casi todo lo que se agregó tapa huecos reales y se queda:
- R11 y R12;
- los reemplazos de documentos;
- la casilla de las intenciones;
- `for update`;
- las secciones de riesgos y requisitos;
- las alternativas T y U.

Hay tres cosas que inflaron el diseño, y algunos recortes de texto.

## Mayores

| # | Hallazgo | Propuesta | ¿Cambia algo que Memo decidió? |
| --- | --- | --- | --- |
| M1 | `solo_leer` (un tercer estado del link) existe solo porque borrar el evento cierra también las contrataciones firmadas. | El disparador cierra solo las contrataciones sin firmar. Un evento borrado se trata igual que uno cancelado (R12). El link vuelve a tener dos estados: sirve o no sirve. | Cambia la forma: la contratación firmada no se cierra, pero el cliente ve exactamente lo mismo. Necesita el sí de Memo. |
| M2 | `firmado_con_cambio` está definido de dos maneras, y la página del cliente no dice dónde ve la cotización o el contrato v2. | Una sola definición: firmado y con un documento nuevo pendiente. El documento pendiente sale arriba, con su botón, y debajo "Lo firmado" y "Datos de hoy". Si un cambio no mueve el precio, basta con el contrato v2. | No. |
| M3 | "Datos de hoy" tiene más de lo necesario. **(a)** Cuántas personas confirmaron: el cliente vería "contraté 10 y solo hay 4" semanas antes del evento. Además, esto toca P7. **(b)** Los horarios salen de la copia de trabajo del rider, y el número de versión sale de la versión emitida, así que pueden no coincidir. | **(a)** Pasar el número de confirmados a la siguiente etapa, junto con P7. **(b)** Que los horarios salgan de la última versión emitida del rider: una sola fuente y siempre oficial. Costo: para que el cliente vea un cambio de hora, el equipo emite una versión del rider en Riders. | **(a)** Sí: quita algo que Memo aprobó. **(b)** Cambia cuándo ve el cliente un cambio de hora. Las dos necesitan el sí de Memo. |

## Menores

| # | Hallazgo | Propuesta |
| --- | --- | --- |
| N1 | `firmado_sin_confirmar` no necesita una función SQL. | La pantalla lo saca de dos datos: paso `firmado` y evento `tentativo`. |
| N2 | La regla de reemplazos está escrita cuatro veces. | Escribirla completa una sola vez, en "Cómo avanza", y que los demás lugares remitan ahí. |
| N3 | La tabla de riesgos se puede comprimir de 12 a 9 filas sin perder ningún riesgo. | Juntar los riesgos de la etapa 1 que siguen igual, los dos riesgos de link y los dos de datos personales (P1). |
| N4 | "Despliegue" repite "Lo que no cambia". | Remitir a esa sección. |
| N5 | `llaves.ts` ya tiene `huella()` y `vigente()`. | Reusarlas. `vigente` recibe el margen de días (2 por omisión, 90 para el cliente). |
| N6 | No se dice qué pasa si el ministerio no tiene aviso de privacidad. | Sin link, la casilla sale igual, con su texto. La otra opción es no dejar encender la contratación sin ese link. Lo decide Memo. |
| N7 | Las alternativas T y U se quedan. | No hay que hacer nada. |

**El revisor no comprobó:** no corrió pruebas y no revisó `api-supabase.ts`, `api-demo.ts`, `consultas.ts` ni Riders.
