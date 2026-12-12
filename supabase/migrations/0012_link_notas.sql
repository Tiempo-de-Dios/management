-- 0012 · La página del músico muestra las notas del evento (las que van al rider; nunca las internas).
-- Igual que en 0003, más 'notas'. "create or replace" conserva los permisos que 0003 le dio a link_abrir.
create or replace function link_abrir(p_evento uuid, p_invitacion uuid default null) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare e eventos; mi ministerios; i invitaciones;
begin
  select * into e from eventos where id = p_evento and borrado_en is null;
  if e.id is null then return '{"error": "link_no_sirve"}'; end if;
  if e.estado = 'cancelado' then return '{"error": "evento_cancelado"}'; end if;
  if p_invitacion is not null then
    select * into i from invitaciones where id = p_invitacion and evento_id = p_evento;
    if i.id is null then return '{"error": "link_no_sirve"}'; end if;
    if i.estado = 'retirada' then return '{"error": "ya_no_estas"}'; end if;
  end if;
  select * into mi from ministerios where id = e.ministerio_id;
  return jsonb_build_object(
    'ministerio', jsonb_build_object('id', mi.id, 'nombre', mi.nombre),
    'evento', jsonb_build_object('nombre', e.nombre, 'fecha', e.fecha, 'fechaFin', e.fecha_fin, 'lugar', e.lugar,
                                 'horaLlegada', to_char(e.hora_llegada, 'HH24:MI'), 'notas', nullif(trim(e.notas), '')),
    'cambioAnterior', e.cambio_anterior,
    'comitiva', comitiva_publica(e.id),
    'elegido', i.membresia_id);
end $$;
