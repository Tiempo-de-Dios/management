// Consultas de lectura de la demo. En Supabase se piden las mismas columnas con supabase-js (api-supabase.ts).
// Las reglas por fila ya filtran a los ministerios del usuario.

export const CONSULTAS = {
  ministerios: `select m.id, m.nombre, c.rol from ministerios m join cuentas_ministerio c on c.ministerio_id = m.id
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
};
