# Etapa 6 · Prueba de comprensión — diseño de la contratación

**Diseño revisado:** [docs/designs/contratacion.md](../../docs/designs/contratacion.md), con la etapa 5 ya aplicada (958 líneas).
**Revisor:** `egm-comprehension`. Leyó solo el documento, sin estándar y sin ningún otro archivo.
**Fecha:** 2026-11-28.

## Paráfrasis: qué se construye y por qué (FeatureRange)

La etapa 2 agrega "contratación" a la app Management. Hoy los ministerios de música católica cierran sus eventos por WhatsApp: las preguntas se hacen a pedazos, no hay contrato y el precio se calcula de memoria.

Con esta etapa, el equipo (líder y coordinadores) crea una contratación y le manda al cliente un link que solo sirve para esa contratación. El cliente no tiene cuenta. En ese link contesta un cuestionario sobre su evento. Cuando lo envía, nace un evento "tentativo" que solo ve el equipo.

Para cotizar, el equipo usa:
- tarifas privadas, una tabla de "cuántas personas → precio por persona";
- la "parte del ministerio", si la cobra;
- una lista de viáticos.

La app sugiere un precio, pero el número final lo pone el equipo. Al mismo tiempo se prepara el contrato: el plan de pagos y las cláusulas que aparecen según los datos del evento, cada una con su razón.

El cliente ve un solo total, sin desglose, y lo acepta. Después el equipo manda el contrato. El cliente lo firma: escribe su nombre, en nombre de quién firma, y dibuja su firma con el dedo. Al firmar, el evento pasa a "confirmado".

Cada documento enviado se guarda como una versión que ya no cambia, con su huella (SHA-256). Si cambia algo de lo escrito, sale una versión nueva que hay que volver a firmar. Desde la firma, el link muestra "lo firmado" y los "datos de hoy" del evento.

Además:
- los pagos solo se anotan;
- el PDF se arma en el navegador con pdf-lib;
- todo empieza apagado, y no cambia nada de la etapa 1 ni de Riders.

## Paráfrasis: cómo se construye (DetailedRange)

Se construye en dos bloques.

**El bloque 1 va de la solicitud a la firma.**
- **Base de datos:** una migración nueva (0006) con cinco tablas: ajustes, tarifas, cláusulas, contrataciones y documentos. El equipo solo las puede leer. Todo se escribe por funciones SQL que revisan versiones y responden "ok", "choque" o "cambio". Un disparador impide editar lo que ya se envió.
- **Puerta del cliente:** una función Edge nueva, `cliente`, que revisa una llave firmada de tipo "cliente:". El link lo genera `link-lider`, que ya existe.
- **App:** un archivo de lógica pura, `contratacion.ts`, con las preguntas, los "hechos", el precio sugerido, las cuotas, las cláusulas y el armado de documentos. También las pantallas nuevas: el documento formal, el cuadro de firma, la página del cliente, la sección del evento y los ajustes.
- **Pruebas:** cada pieza tiene las suyas.

**El bloque 2 va después de la firma.**
- **Base de datos:** la migración 0007, con pagos, cerrar, borrar los datos del cliente y los "datos de hoy" en `cliente_abrir`.
- **Lo demás:**
  - la marca "anticipo sin anotar";
  - un disparador que impide borrar un ministerio con documentos;
  - "Descargar todo";
  - las pantallas que faltan.

Al final se escribe `DESPLIEGUE.md` y se corren las pruebas de la base, de la app y de Riders.

Las dos paráfrasis salieron completas, así que el documento se entiende solo. Lo que falla son contradicciones internas y huecos.

## Hallazgos

### Bloqueantes

Ninguno.

### Mayores

| # | Líneas | Qué no se entiende o se contradice | Arreglo propuesto por el revisor |
| --- | --- | --- | --- |
| M1 | 23, 48, 305, 419, 881, 914 | No queda claro desde cuándo ve el cliente los "datos de hoy". Unas líneas dicen que después de firmar; otras, que desde que envía la solicitud. | Elegir un solo momento y decirlo igual en todas partes. |
| M2 | 50, 203, 305, 360, 885 | El contrato dice que el rider "se consulta en este link", pero el link solo muestra su número y su fecha, no el contenido. | Mostrar el rider completo, o escribir que el ministerio lo comparte por separado. |
| M3 | 170, 352, 355, 633 | No se dice de dónde salen el "qué incluye" de la cotización ni el "alcance" del contrato. | Un texto por omisión en los ajustes, editable en cada evento. |
| M4 | 201, 293, 330, 635, 645 | "La versión 1 sigue valiendo" choca con marcarla como reemplazada en cuanto se manda la 2. Tampoco se sabe qué paso se muestra en ese momento. | Marcar la versión 1 como reemplazada solo cuando se firma la 2. Mientras tanto, el paso es "firmado, con cambio por firmar". |
| M5 | 31, 227, 246, 610, 627 | La regla de una contratación por evento cuenta también las cerradas, así que si el cliente vuelve no se puede abrir otra. | Que la regla cuente solo las contrataciones sin cerrar. |
| M6 | 425-432, 610 | No se dice qué pasa si se borra el evento. | Explicar qué hace la base y agregar el caso a "Borrar". |
| M7 | 37, 161, 348, 740, 744 | Quién cubre cada cosa: ¿manda la respuesta del cliente o el borrador del equipo? Además, el cuestionario nunca pregunta por los vuelos. | Manda el borrador. La respuesta del cliente solo sirve para llenarlo al principio. Los vuelos se marcan solo en el borrador. |
| M8 | 150, 180, 191, 832 | Nadie se entera de que le toca moverse, porque no hay avisos automáticos. | Escribirlo: el equipo avisa por "Mandar por WhatsApp", y se entera de lo que hizo el cliente por la etiqueta del paso en el tablero. |
| M9 | 33, 158, 466, 641 | Dice que la solicitud "no cambia el evento", pero la solicitud crea el evento con su fecha y su lugar. `fecha_por_revisar` no está definido. | Al crear el evento, la fecha y el lugar se copian una sola vez; después, todo pasa por el botón. Definir `fecha_por_revisar`. |
| M10 | 1, 51, 59, 149, 254 | No se definen Management, Riders y rider. | Agregarlos al glosario. |

### Menores

| # | Líneas | Hallazgo |
| --- | --- | --- |
| m1 | 4, 13, 447, 927 | "Etapa" tiene tres sentidos: las etapas del proyecto, las de la revisión y la de la organización. |
| m2 | 6, 112, 117, 118, 457 | No se explica qué son "Claudio" ni la "revisión Goldfish". |
| m3 | 25, 163, 284, 401, 609, 744, 753 | "Apagado" tiene tres sentidos. Tampoco se distingue entre una cláusula con condición `siempre` y una que se elige a mano. |
| m4 | 52, 374 | No se dice cómo se comprueba la huella. |
| m5 | 546 | La alternativa N dice que "un músico podría apartar la fecha", pero los músicos no ven los eventos tentativos. |
| m6 | 706, 715, 861 | Pedir un link nuevo no aparece en ningún recorrido ni en ninguna pantalla. |
| m7 | 348, 744, 888 | No está definido qué cuenta como "hay anticipo". |
| m8 | 277, 633 | No se dice dónde aparece el texto del IVA. |
| m9 | 753, 773 | Hay referencias vagas: "las frases que TdD evita" y "la cláusula litúrgica". |
| m10 | 405 | La app no puede saber "cuándo se mandó" un link. |
| m11 | 117 | P4 dice que el cliente ve "el pago al terminar", pero el cliente nunca ve los pagos. |
| m12 | 245, 313, 324, 681 | Si se cierra la contratación después de firmar, el cliente se queda sin su contrato. |
| m13 | 629, 731-743 | `pasar_al_evento` copia un `nombre` que la solicitud no tiene. |
| m14 | 18, 179 | No se dice qué hace el cliente si no acepta la cotización. |
| m15 | 489 | La huella del id del navegador solo aparece en la alternativa E. |
| m16 | 927, 949 | No se explica qué es `preview_start` ni quién escribe `DESPLIEGUE.md`. |

**El revisor no comprobó:** si `confirmo`, `evento_versiones`, `fecha_por_revisar` y `hora_llegada` ya están definidos en la etapa 1. Ya lo están: `fecha_por_revisar` es una columna de `eventos` desde `0001_modelo.sql`, así que la parte de definirla en M9 se resuelve con una línea en el glosario.
