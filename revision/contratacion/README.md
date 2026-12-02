# Revisión del diseño de la contratación (Elephant Goldfish)

**Diseño revisado:** [docs/designs/contratacion.md](../../docs/designs/contratacion.md)
**Brainstorm:** [contratacion_brainstorm.md](../contratacion_brainstorm.md)

| Etapa | Reporte | Resultado |
| --- | --- | --- |
| 5 · Alejarse (zoom-out + catalizador) | [zoom_out_report.md](zoom_out_report.md) | Sin bloqueantes. Memo aprobó aplicar todo (2026-11-28). |
| 6 · Comprensión | [comprehension_report.md](comprehension_report.md) | Sin bloqueantes; las dos paráfrasis salieron completas. 10 mayores y 16 menores de claridad, todos aplicados con la aprobación de Memo (2026-11-28). |
| 7 · Crítica (diseño, estructura, estilo) | [critic_report.md](critic_report.md) | 1 bloqueante de forma: faltaban las secciones de riesgos y de requisitos. Además, dos huecos reales: firmar con el evento cancelado y firmar un precio viejo. Todo aplicado con la aprobación de Memo (2026-11-28). |
| 8 · Alejarse otra vez | [intermediate_zoom_out_report.md](intermediate_zoom_out_report.md) | Sin bloqueantes. Tres cosas inflaban el diseño; todo aplicado con la aprobación de Memo (2026-11-28 y 2026-11-30). |
| 9 · Listo para construir | [implementation_readiness_report.md](implementation_readiness_report.md) | 4 bloqueantes y 18 mayores, todos técnicos. Todo aplicado con la aprobación de Memo (2026-12-02). Revisión cerrada. |

## Lo que se aplicó en la etapa 5

- **M1:** el evento que nace del link se crea junto con su bloque del rider, y una prueba revisa que Riders lo pueda guardar.
- **C1:** el link del cliente tiene dos partes, "Lo firmado" y "Datos de hoy". "Datos de hoy" muestra los horarios del rider y cuántas personas confirmaron, sin nombres. El contrato cita "el rider vigente".
- **M2:** se quitó `historial_contratacion`; el historial se arma con lo que ya está guardado.
- **M3, S:** se quitaron `p_confirmo_descarga` y la excepción para borrar documentos. Borrar desde Management un ministerio con contratos pasa a la siguiente etapa.
- **M4:** las plantillas `{si:}` pasan a la siguiente etapa. Por ahora, solo variables simples.
- **M5:** el plan de implementación ahora tiene dos bloques de punta a punta. El bloque 1 cubre R1 a R4 y R6 a R8; el bloque 2, R5, R9 y R10.
- **C2:** borrar desde Riders solo se rechaza si hay documentos enviados. Los ajustes, las tarifas y las cláusulas se borran en cascada.
- **C3:** el contrato se prepara junto con la cotización y se manda con un toque.
- **C4:** la marca "Anticipo sin anotar".
- **C5:** `emitir_documento` revisa que el contrato tenga el mismo total que la cotización, y que la cotización solo traiga las secciones permitidas.
- **C6:** se corrigieron las razones de "no hay Deno" y de "Supabase solo sube functions".
- **Menores:**
  - m1: moneda y nombre del documento como constantes;
  - m2: los pagos sin cuota;
  - m3: `borrar_tarifa`;
  - m4: `unique (evento_id)`;
  - m5: el plan técnico quedó sin firmas de funciones;
  - m6: caracteres que el PDF no puede dibujar y logo a PNG;
  - m7: el texto de la huella;
  - m8: R10, "Cerrar contratación";
  - m9: glosario;
  - m10: archivo 28.

## Lo que se aplicó en la etapa 6

- **Datos de hoy:** solo con un contrato firmado.
- **Rider:** el contrato dice que el ministerio lo comparte por separado. En el link solo se ve el número y la fecha de su versión.
- **Evento borrado:** su contratación se cierra sola. Lo firmado sigue para leer hasta 90 días después del evento.
- **Cerrar:** después de firmar, "Cerrar" ya no se puede.
- **Versiones del contrato:** el contrato firmado sigue valiendo hasta que se firma el nuevo. El paso intermedio es `firmado_con_cambio`.
- **Contrataciones por evento:** una abierta por evento (con un índice único parcial). Si el cliente vuelve, se abre otra.
- **Quién cubre qué:** lo decide el borrador. La solicitud solo lo llena al principio. Los vuelos se marcan solo en el borrador.
- **"Qué incluye":** un texto en los ajustes, que se puede editar en cada evento.
- **Avisos:** no hay automáticos. El equipo avisa por WhatsApp y ve el paso en la etiqueta.
- **R11:** el botón "Nuevo link".
- **Glosario:** Management, Riders, rider, etapa, revisión Goldfish, Claudio, anticipo, "apagado" y `fecha_por_revisar`.
- **Menores:** m4 a m16.

## Lo que se aplicó en el paso 7

- **Secciones nuevas:** "Requisitos no funcionales" y "Riesgos y mitigaciones". La tabla de riesgos incluye `LINK_SECRETO`.
- **R12, evento cancelado:** el cliente no puede aceptar ni firmar. Si el evento se reabre teniendo contrato, queda tentativo, con el aviso "Tiene contrato firmado: confírmalo".
- **Cotización nueva:** anula cualquier contrato sin firmar. Un contrato nuevo anula al anterior sin firmar. El diagrama ya muestra todos los casos.
- **Hechos:** "misa" y "sonido" pasan al borrador, y "varios días" sale del evento.
- **Intenciones:** hay una casilla de aceptación con el link al aviso de privacidad del ministerio. P1 se amplió para cubrir también el aviso.
- **"Datos de hoy":** ya no muestra el contacto del día ni ningún teléfono.
- **Firmar:** sube la versión del evento, y el servidor revisa que las cuotas sumen el total. Cada escritura bloquea la contratación con `for update`.
- **Huella:** el texto ya no promete más de lo que comprueba. Ahora hay "huella de la versión" y "huella del navegador".
- **Alternativas:** la razón va primero, con links a sus fuentes. Se agregaron T (firma dibujada) y U (armar el documento en el servidor).
- **Correcciones de forma:**
  - P7 (aviso por debajo del mínimo);
  - P4 y P6 marcadas como propuestas;
  - "Riders sigue igual" acotado a lo que sí es cierto;
  - glosario y redacción.

## Lo que se aplicó en el paso 8

- **Antes del paso 8 (Memo, 2026-11-28):** el cliente contrata el servicio, no a músicos en específico. "Datos de hoy" ya no dice cuántos van. El diseño tiene la sección "Un solo núcleo para todas las apps".
- **M1:** se quitó `solo_leer`. Borrar el evento cierra solo la contratación sin firmar. Para el cliente, un evento borrado es igual que uno cancelado (R12).
- **M2:** una sola definición de `firmado_con_cambio`. El documento pendiente sale arriba en la página del cliente. Si el precio no cambia, basta con el contrato nuevo.
- **M3b:** los horarios de "Datos de hoy" salen de la última versión emitida del rider. Para que el cliente vea un cambio de hora, el equipo emite una versión en Riders.
- **N1:** sin función `firmado_sin_confirmar`; la pantalla lo saca del paso y del estado del evento.
- **N2:** la regla de reemplazos está escrita completa una sola vez, en "Cómo avanza una contratación".
- **N3:** la tabla de riesgos bajó de 12 a 9 filas, sin perder ninguno.
- **N4:** "Despliegue" remite a "Lo que no cambia".
- **N5:** se reusan `vigente()` (con un margen de días) y `huella()` de `llaves.ts`.
- **N6:** el aviso de privacidad es opcional; sin él, la casilla sale igual, sin link.

## Lo que se aplicó en el paso 9

- **Formas de los datos:** una sección nueva con los tipos exactos que comparten la app y el SQL. El dinero va en centavos enteros. Viáticos y "quién cubre" usan los mismos cuatro rubros.
- **Respuestas:** una sola convención (`ok`, `choque`, `sin permiso`, `{ error }`), y solo las ediciones del equipo suben `contrataciones.version`.
- **Permisos:** `revoke` y `grant` explícitos por tabla y por función, sin repetir el `revoke` en bloque de la etapa 1, con pruebas de `permission denied`.
- **Riders:** el borrado rechazado lleva el texto "sin permiso" y el código `42501`, que Riders ya sabe mostrar; el disparador es `security definer`. Riders sigue sin tocarse.
- **R6:** `guardar_solicitud_equipo` y un formulario compartido, `Preguntas.tsx`.
- **R12:** evento borrado o cancelado se ve igual para el cliente, aunque la contratación esté cerrada.
- **`paso_contratacion`:** escrito como algoritmo, paso por paso.
- **Fechas:** se reusa `campo_fecha` y la regla de `fecha_por_revisar`.
- **Demo:** una demo ya abierta recibe las tablas nuevas sin reiniciarla.
- **Archivos que faltaban:** `pglite.ts`, `Musico.tsx` (exporta `idNavegador`) y `Preguntas.tsx`. El plan pasó de 28 a 30 puntos.
- **Otros:** métodos de `Api` con nombre, textos en español e inglés, `pdf.ts` con una parte pura que se prueba en Node, `borrar_datos_cliente` solo para el líder, `--no-verify-jwt`, y unos 40 ajustes de redacción.

`design_draft_contratacion.md` es el borrador de antes de la revisión. El diseño vigente es `docs/designs/contratacion.md`.
