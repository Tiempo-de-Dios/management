// Consultas de lectura de la demo. En Supabase se piden las mismas columnas con supabase-js (api-supabase.ts).
// Las reglas por fila ya filtran a los ministerios del usuario.

export const CONSULTAS = {
  ministerios: `select m.id, m.nombre, m.marca, c.rol from ministerios m join cuentas_ministerio c on c.ministerio_id = m.id
                 where c.user_id = $1 order by m.nombre`,
  eventos: `select id, ref_riders, nombre, lugar, fecha::text, fecha_fin::text, to_char(hora_llegada, 'HH24:MI') hora_llegada,
                   estado, notas, notas_internas, version, enviado_al_grupo_en::text, cambio_anterior, fecha_por_revisar
              from eventos where ministerio_id = $1 order by fecha nulls last, orden`,
  membresias: `select id, tipo, ref_riders, nombre_mostrar, instrumento_funcion, contacto, orden, solo_evento_id, version
                 from membresias where ministerio_id = $1 order by tipo desc, orden`,
  invitaciones: `select i.id, i.evento_id, i.membresia_id, i.estado, i.nota, i.contesto_otro, i.ultimo_canal, i.actualizado_en::text
                   from invitaciones i join eventos e on e.id = i.evento_id where e.ministerio_id = $1`,
  puestos: `select p.* from puestos p join eventos e on e.id = p.evento_id where e.ministerio_id = $1 order by p.instrumento_funcion`,
  pendientes: `select p.* from pendientes p join eventos e on e.id = p.evento_id where e.ministerio_id = $1 order by p.hecho, p.texto`,
  avisos: `select * from avisos_rider where ministerio_id = $1`,
  historial: `select h.invitacion_id, h.estado, h.canal, h.contesto_otro, h.en::text
                from historial_invitacion h join invitaciones i on i.id = h.invitacion_id
               where i.evento_id = $1 order by h.id desc`,
  cuentas: `select user_id, rol, correo from cuentas_ministerio where ministerio_id = $1 order by rol desc, correo`,
  // Contratación
  ajustes: `select encendida, texto_iva, texto_incluye, url_aviso_privacidad, plan_pagos, parte_ministerio, texto_repertorio, quien_pone, version
              from contratacion_ajustes where ministerio_id = $1`,
  // Solo lee del rider quién pone el sonido (Riders no se toca).
  riderQuienPone: `select datos->'quienPone' qp from evento_rider where evento_id = $1`,
  tarifas: `select id, nombre, filas, version from tarifas where ministerio_id = $1 order by nombre`,
  clausulas: `select id, titulo, texto, aplica, version from clausulas_contrato where ministerio_id = $1 order by titulo`,
  contrataciones: `select c.id, c.evento_id, c.cliente_nombre, c.cliente_contacto, c.solicitud, c.intenciones, c.acepta_intenciones,
                          c.contestada_en::text, c.lleno_equipo, c.borrador, c.cerrada_en::text, c.creada_en::text, c.version,
                          paso_contratacion(c) paso, anticipo_sin_anotar(c)
                     from contrataciones c where c.ministerio_id = $1 order by c.creada_en desc`,
  contratacion: `select c.id, c.evento_id, c.cliente_nombre, c.cliente_contacto, c.solicitud, c.intenciones, c.acepta_intenciones,
                        c.contestada_en::text, c.lleno_equipo, c.borrador, c.cerrada_en::text, c.creada_en::text, c.version,
                        paso_contratacion(c) paso, anticipo_sin_anotar(c)
                   from contrataciones c where c.id = $1`,
  documentos: `select tipo, numero, contenido, huella, enviado_en::text, aceptado_en::text, reemplazado_por is not null reemplazado,
                      firma - 'dispositivo' firma
                 from documentos where contratacion_id = $1 order by enviado_en`,
  pagos: `select id, monto::float8 monto, recibido_el::text, nota, anotado_en::text, anulado
            from pagos where contratacion_id = $1 order by recibido_el, anotado_en`,
};
