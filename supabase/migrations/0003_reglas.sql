-- 0003 · Disparadores, funciones SQL y vista de avisos (diseño: "Cuando el evento cambia", "Avisos del rider",
-- "Riders con el servidor", "Borrar sus datos" y archivo 4 del plan).

-- ───────────── Reconfirmar ─────────────

-- La única copia de la regla: ¿lo que confirmó esta invitación ya no coincide con estos valores del evento?
create function difiere(i invitaciones, f date, ff date, l text, h time) returns boolean
  language sql immutable as $$
  select i.confirmado_fecha is distinct from f
      or i.confirmado_fecha_fin is distinct from ff
      or i.confirmado_lugar is distinct from l
      or i.confirmado_llegada is distinct from h
$$;

create function recalcular_reconfirmacion(e uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare ev eventos;
begin
  select * into ev from eventos where id = e;
  update invitaciones i set estado = 'por_reconfirmar', ultimo_canal = 'sistema', actualizado_en = now()
   where i.evento_id = e and i.estado = 'confirmo'
     and difiere(i, ev.fecha, ev.fecha_fin, ev.lugar, ev.hora_llegada);
  update invitaciones i set estado = 'confirmo', ultimo_canal = 'sistema', actualizado_en = now()
   where i.evento_id = e and i.estado = 'por_reconfirmar'
     and not difiere(i, ev.fecha, ev.fecha_fin, ev.lugar, ev.hora_llegada);
end $$;

create function antes_de_cambiar_evento() returns trigger language plpgsql as $$
begin
  if new.fecha is distinct from old.fecha or new.fecha_fin is distinct from old.fecha_fin
     or new.lugar is distinct from old.lugar or new.hora_llegada is distinct from old.hora_llegada then
    new.cambio_anterior := jsonb_build_object(
      'fecha', old.fecha, 'fecha_fin', old.fecha_fin, 'lugar', old.lugar,
      'hora_llegada', to_char(old.hora_llegada, 'HH24:MI'), 'en', now());
  end if;
  return new;
end $$;
create trigger antes_de_cambiar before update on eventos for each row execute function antes_de_cambiar_evento();

create function despues_de_cambiar_evento() returns trigger language plpgsql as $$
begin
  perform recalcular_reconfirmacion(new.id);
  return null;
end $$;
create trigger despues_de_cambiar after update of fecha, fecha_fin, lugar, hora_llegada on eventos
  for each row when (old.fecha is distinct from new.fecha or old.fecha_fin is distinct from new.fecha_fin
                     or old.lugar is distinct from new.lugar or old.hora_llegada is distinct from new.hora_llegada)
  execute function despues_de_cambiar_evento();

-- Antes de guardar: ¿a cuántos se les pediría reconfirmar con estos valores? (`nuevos`: fecha, fecha_fin, lugar, hora_llegada)
create function reconfirmarian(e uuid, nuevos jsonb) returns int
  language plpgsql stable security definer set search_path = public as $$
declare ev eventos; n int;
begin
  select * into ev from eventos where id = e and borrado_en is null;
  if ev.id is null or not es_del_ministerio(ev.ministerio_id) then raise exception 'sin permiso'; end if;
  select count(*) into n from invitaciones i
   where i.evento_id = e and i.estado = 'confirmo'
     and difiere(i,
       case when nuevos ? 'fecha' then (nuevos->>'fecha')::date else ev.fecha end,
       case when nuevos ? 'fecha_fin' then (nuevos->>'fecha_fin')::date else ev.fecha_fin end,
       case when nuevos ? 'lugar' then nuevos->>'lugar' else ev.lugar end,
       case when nuevos ? 'hora_llegada' then (nuevos->>'hora_llegada')::time else ev.hora_llegada end);
  return n;
end $$;

-- ───────────── Historial: lo escribe solo este disparador ─────────────

create function escribir_historial() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.estado is distinct from old.estado then
    insert into historial_invitacion (invitacion_id, estado, canal, contesto_otro)
    values (new.id, new.estado, new.ultimo_canal, new.contesto_otro);
  end if;
  return null;
end $$;
create trigger historial after insert or update on invitaciones for each row execute function escribir_historial();

-- ───────────── Ayudas ─────────────

create function copia_confirmada(i_id uuid) returns void language sql security definer set search_path = public as $$
  update invitaciones i set confirmado_fecha = e.fecha, confirmado_fecha_fin = e.fecha_fin,
         confirmado_lugar = e.lugar, confirmado_llegada = e.hora_llegada
    from eventos e where i.id = i_id and e.id = i.evento_id
$$;

create function campo_fecha(t text) returns date language plpgsql immutable as $$
begin
  if t ~ '^\d{4}-\d{2}-\d{2}$' then return t::date; end if;
  return null;
exception when others then return null;
end $$;

create function campo_hora(t text) returns time language plpgsql immutable as $$
begin
  if t ~ '^\d{1,2}:\d{2}$' then return t::time; end if;
  return null;
exception when others then return null;
end $$;

create function choque(actual jsonb) returns jsonb language sql immutable as
  $$ select jsonb_build_object('choque', true, 'actual', actual) $$;

-- ───────────── Ministerios ─────────────

create function crear_ministerio(p_ref text, p jsonb) returns uuid
  language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  insert into ministerios (ref_riders, creado_por, nombre, contacto, descripcion, alcance, marca, archivado, datos)
  values (p_ref, auth.uid(), coalesce(p->>'nombre', ''), coalesce(p->>'contacto', ''), coalesce(p->>'descripcion', ''),
          coalesce(p->>'alcance', ''), p->'marca', coalesce((p->>'archivado')::boolean, false), coalesce(p->'datos', '{}'))
  returning id into m;
  insert into cuentas_ministerio (user_id, ministerio_id, rol) values (auth.uid(), m, 'lider');
  return m;
end $$;

create function guardar_ministerio(p_id uuid, p_version int, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if not es_del_ministerio(p_id) then raise exception 'sin permiso'; end if;
  update ministerios set
    nombre = coalesce(p->>'nombre', nombre), contacto = coalesce(p->>'contacto', contacto),
    descripcion = coalesce(p->>'descripcion', descripcion), alcance = coalesce(p->>'alcance', alcance),
    marca = case when p ? 'marca' then p->'marca' else marca end,
    archivado = coalesce((p->>'archivado')::boolean, archivado), datos = coalesce(p->'datos', datos),
    version = version + 1
  where id = p_id and version = p_version returning version into v;
  if v is null then return choque((select to_jsonb(m) from ministerios m where id = p_id)); end if;
  return jsonb_build_object('ok', true, 'version', v);
end $$;

-- ───────────── Membresías ─────────────

-- p: ref_riders?, tipo, nombre_mostrar, instrumento_funcion?, contacto?, orden?, ficha, solo_evento_id?
create function crear_membresia(p_ministerio uuid, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare per uuid; mem uuid; ref text; ord int; solo uuid := (p->>'solo_evento_id')::uuid;
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  mem := gen_random_uuid();
  ref := coalesce(p->>'ref_riders', mem::text);  -- lo que nace en Management usa su uuid
  ord := coalesce((p->>'orden')::int,             -- sin orden, va al final
                  (select coalesce(max(orden), -1) + 1 from membresias where ministerio_id = p_ministerio));
  insert into personas default values returning id into per;
  insert into membresias (id, persona_id, ministerio_id, tipo, ref_riders, nombre_mostrar, instrumento_funcion,
                          contacto, orden, ficha, solo_evento_id)
  values (mem, per, p_ministerio, p->>'tipo', ref, coalesce(p->>'nombre_mostrar', ''),
          coalesce(p->>'instrumento_funcion', ''), p->>'contacto', ord, coalesce(p->'ficha', '{}'), solo);
  if solo is not null then
    insert into invitaciones (evento_id, membresia_id) values (solo, mem);
  end if;
  return jsonb_build_object('id', mem, 'ref_riders', ref);
end $$;

create function guardar_membresia(p_id uuid, p_version int, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if not es_del_ministerio((select ministerio_id from membresias where id = p_id)) then raise exception 'sin permiso'; end if;
  update membresias set
    nombre_mostrar = coalesce(p->>'nombre_mostrar', nombre_mostrar),
    instrumento_funcion = coalesce(p->>'instrumento_funcion', instrumento_funcion),
    contacto = case when p ? 'contacto' then p->>'contacto' else contacto end,
    orden = coalesce((p->>'orden')::int, orden), ficha = coalesce(p->'ficha', ficha),
    version = version + 1
  where id = p_id and version = p_version and borrado_en is null returning version into v;
  if v is null then return choque((select to_jsonb(m) from membresias m where id = p_id)); end if;
  return jsonb_build_object('ok', true, 'version', v);
end $$;

-- "Borrar" (en las dos apps): solo marca; la fila y su historial se conservan y sus invitaciones pasan a retirada.
create function borrar_membresia(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not es_del_ministerio((select ministerio_id from membresias where id = p_id)) then raise exception 'sin permiso'; end if;
  update membresias set borrado_en = now(), version = version + 1 where id = p_id and borrado_en is null;
  update invitaciones set estado = 'retirada', ultimo_canal = 'lider', actualizado_en = now()
   where membresia_id = p_id and estado <> 'retirada';
  return jsonb_build_object('ok', true);
end $$;

-- ───────────── Eventos ─────────────

-- p_base: nombre, lugar, lugar_maps_url, fecha, fecha_fin, hora_llegada, estado, notas, notas_internas, archivado,
-- orden, fecha_por_revisar. Sin versiones crea; con versiones actualiza. `null` en base o rider = esa parte no cambia.
create function guardar_evento(p_ministerio uuid, p_ref text, p_base jsonb, p_version_base int,
                               p_rider jsonb, p_version_rider int) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare ev eventos; r evento_rider; vb int; vr int;
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  select * into ev from eventos where ministerio_id = p_ministerio and ref_riders = p_ref;

  if ev.id is null then
    insert into eventos (ministerio_id, ref_riders) values (p_ministerio, p_ref) returning * into ev;
    insert into evento_rider (evento_id, datos) values (ev.id, coalesce(p_rider, '{}'));
    p_rider := null;
    p_version_base := ev.version;
    if p_base is null then p_base := '{}'; end if;
  else
    select * into r from evento_rider where evento_id = ev.id;
    -- Se revisan las dos versiones antes de escribir: o se escriben las dos partes o ninguna.
    if (p_base is not null and p_version_base is distinct from ev.version)
       or (p_rider is not null and p_version_rider is distinct from r.version) then
      return choque(jsonb_build_object('evento', to_jsonb(ev), 'rider', to_jsonb(r)));
    end if;
  end if;

  if p_base is not null then
    update eventos set
      nombre = coalesce(p_base->>'nombre', nombre), lugar = coalesce(p_base->>'lugar', lugar),
      lugar_maps_url = case when p_base ? 'lugar_maps_url' then p_base->>'lugar_maps_url' else lugar_maps_url end,
      fecha = case when p_base ? 'fecha' then (p_base->>'fecha')::date else fecha end,
      fecha_fin = case when p_base ? 'fecha_fin' then (p_base->>'fecha_fin')::date else fecha_fin end,
      hora_llegada = case when p_base ? 'hora_llegada' then (p_base->>'hora_llegada')::time else hora_llegada end,
      estado = coalesce(p_base->>'estado', estado), notas = coalesce(p_base->>'notas', notas),
      notas_internas = coalesce(p_base->>'notas_internas', notas_internas),
      archivado = coalesce((p_base->>'archivado')::boolean, archivado), orden = coalesce((p_base->>'orden')::int, orden),
      fecha_por_revisar = coalesce((p_base->>'fecha_por_revisar')::boolean, fecha_por_revisar),
      version = version + 1
    where id = ev.id returning version into vb;
  end if;
  if p_rider is not null then
    update evento_rider set datos = p_rider, version = version + 1 where evento_id = ev.id returning version into vr;
  end if;

  return jsonb_build_object('ok', true, 'id', ev.id,
    'version_base', coalesce(vb, (select version from eventos where id = ev.id)),
    'version_rider', coalesce(vr, (select version from evento_rider where evento_id = ev.id)));
end $$;

create function borrar_evento(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not es_del_ministerio((select ministerio_id from eventos where id = p_id)) then raise exception 'sin permiso'; end if;
  update eventos set borrado_en = now(), version = version + 1 where id = p_id and borrado_en is null;
  return jsonb_build_object('ok', true);
end $$;

-- ───────────── Comitiva ─────────────

create function comitiva_poner(p_evento uuid, p_membresia uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not es_del_ministerio(ministerio_del_evento(p_evento))
     or (select ministerio_id from membresias where id = p_membresia and borrado_en is null)
        is distinct from ministerio_del_evento(p_evento) then
    raise exception 'sin permiso';
  end if;
  insert into invitaciones (evento_id, membresia_id) values (p_evento, p_membresia)
  on conflict (evento_id, membresia_id) do update
    set estado = 'sin_contestar', ultimo_canal = 'lider', contesto_otro = false, actualizado_en = now()
    where invitaciones.estado = 'retirada';
end $$;

create function comitiva_quitar(p_evento uuid, p_membresia uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not es_del_ministerio(ministerio_del_evento(p_evento)) then raise exception 'sin permiso'; end if;
  update invitaciones set estado = 'retirada', ultimo_canal = 'lider', actualizado_en = now()
   where evento_id = p_evento and membresia_id = p_membresia and estado <> 'retirada';
end $$;

create function marcar_respuesta(p_invitacion uuid, p_estado text) returns void
  language plpgsql security definer set search_path = public as $$
declare i invitaciones;
begin
  select * into i from invitaciones where id = p_invitacion;
  if i.id is null or not es_del_ministerio(ministerio_del_evento(i.evento_id)) then raise exception 'sin permiso'; end if;
  if p_estado not in ('confirmo', 'declino') then raise exception 'respuesta no válida'; end if;
  if i.estado = 'retirada' then raise exception 'ya no está en la comitiva'; end if;
  perform copia_confirmada(p_invitacion);
  update invitaciones set estado = p_estado, ultimo_canal = 'lider', contesto_otro = false, actualizado_en = now()
   where id = p_invitacion;
end $$;

-- ───────────── Borrar sus datos (solo el líder) ─────────────

-- Recorre un JSON y, en cada objeto de esa persona, cambia el nombre (y la etiqueta del plot) y quita el teléfono.
create function limpiar_persona(doc jsonb, ref text) returns jsonb language plpgsql immutable as $$
declare k text; v jsonb; res jsonb;
begin
  if jsonb_typeof(doc) = 'array' then
    select coalesce(jsonb_agg(limpiar_persona(x, ref)), '[]') into res from jsonb_array_elements(doc) x;
    return res;
  elsif jsonb_typeof(doc) = 'object' then
    res := '{}';
    for k, v in select * from jsonb_each(doc) loop
      res := res || jsonb_build_object(k, limpiar_persona(v, ref));
    end loop;
    if res->>'id' = ref then
      if res ? 'nombre' then res := res || '{"nombre": "Persona borrada"}'; end if;
      res := res - 'telefono';
    end if;
    if res->>'integranteId' = ref and res ? 'etiqueta' then res := res || '{"etiqueta": "Persona borrada"}'; end if;
    return res;
  end if;
  return doc;
end $$;

create function borrar_datos_persona(p_membresia uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare m membresias;
begin
  select * into m from membresias where id = p_membresia;
  if m.id is null or not es_lider(m.ministerio_id) then raise exception 'sin permiso'; end if;
  update membresias set nombre_mostrar = 'Persona borrada', contacto = null, instrumento_funcion = '',
         ficha = jsonb_build_object('id', m.ref_riders, 'nombre', 'Persona borrada', 'partes', '[]'::jsonb),
         version = version + 1
   where id = p_membresia;
  update invitaciones set nota = null where membresia_id = p_membresia;
  update evento_rider r set datos = limpiar_persona(r.datos, m.ref_riders)
    from eventos e where e.id = r.evento_id and e.ministerio_id = m.ministerio_id;
  update evento_versiones v set datos = limpiar_persona(v.datos, m.ref_riders)
    from eventos e where e.id = v.evento_id and e.ministerio_id = m.ministerio_id;
end $$;

-- ───────────── Avisos del rider ─────────────

-- Compara la casilla "¿Quiénes van?" del bloque técnico con las invitaciones. Las dos apps la leen; ninguna recalcula.
create view avisos_rider with (security_invoker = true) as
with en_rider as (
  select e.id as evento_id, p->>'integranteId' as ref, 'musico' as tipo
    from eventos e join evento_rider r on r.evento_id = e.id,
         jsonb_array_elements(coalesce(r.datos->'participaciones', '[]')) p
  union
  select e.id, eq #>> '{}', 'equipo'
    from eventos e join evento_rider r on r.evento_id = e.id,
         jsonb_array_elements(coalesce(r.datos->'logistica'->'equipo', '[]')) eq
)
select i.evento_id, e.ministerio_id, m.ref_riders as ref_riders_persona, m.nombre_mostrar as nombre, m.tipo,
       case
         when i.estado = 'declino' and x.ref is not null then 'declino_y_sigue'
         when i.estado = 'retirada' and x.ref is not null then 'retirada_y_sigue'
         when i.estado = 'confirmo' and x.ref is null then 'confirmo_y_no_esta'
       end as aviso
  from invitaciones i
  join eventos e on e.id = i.evento_id and e.borrado_en is null
  join membresias m on m.id = i.membresia_id and m.borrado_en is null
  left join en_rider x on x.evento_id = i.evento_id and x.ref = m.ref_riders and x.tipo = m.tipo
 where (i.estado = 'declino' and x.ref is not null)
    or (i.estado = 'retirada' and x.ref is not null)
    or (i.estado = 'confirmo' and x.ref is null);

revoke all on avisos_rider from anon, authenticated;
grant select on avisos_rider to authenticated;

-- ───────────── El link del músico (solo service_role; la llave la revisa la función de Supabase) ─────────────

-- Nombre de pila, con la inicial del apellido si se repite en la comitiva.
create function comitiva_publica(e uuid) returns jsonb language sql stable security definer set search_path = public as $$
  with c as (
    select m.id, m.nombre_mostrar, m.instrumento_funcion, m.orden, split_part(m.nombre_mostrar, ' ', 1) as pila
      from invitaciones i join membresias m on m.id = i.membresia_id and m.borrado_en is null
     where i.evento_id = e and i.estado <> 'retirada'
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'membresiaId', c.id,
           'nombre', case when (select count(*) from c c2 where c2.pila = c.pila) > 1
                            and split_part(c.nombre_mostrar, ' ', 2) <> ''
                          then c.pila || ' ' || left(split_part(c.nombre_mostrar, ' ', 2), 1) || '.'
                          else c.pila end,
           'instrumento', c.instrumento_funcion) order by c.orden), '[]')
    from c
$$;

create function link_abrir(p_evento uuid, p_invitacion uuid default null) returns jsonb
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
                                 'horaLlegada', to_char(e.hora_llegada, 'HH24:MI')),
    'cambioAnterior', e.cambio_anterior,
    'comitiva', comitiva_publica(e.id),
    'elegido', i.membresia_id);
end $$;

-- Estado y "contestó otro" (nunca la nota), solo con el link personal o desde el dispositivo ligado a esa persona.
create function link_mi_invitacion(p_evento uuid, p_membresia uuid, p_huella text, p_personal boolean)
  returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i invitaciones; ligado uuid;
begin
  select * into i from invitaciones where evento_id = p_evento and membresia_id = p_membresia;
  if i.id is null then return '{}'; end if;
  select membresia_id into ligado from dispositivos
   where ministerio_id = ministerio_del_evento(p_evento) and huella_dispositivo = p_huella;
  if not p_personal and ligado is distinct from p_membresia then return '{}'; end if;
  return jsonb_build_object('estado', i.estado, 'contestoOtro', i.contesto_otro);
end $$;

create function contestar_link(p_evento uuid, p_membresia uuid, p_respuesta text, p_nota text, p_huella text,
                               p_no_es_yo boolean, p_canal text) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare i invitaciones; e eventos; ligado uuid; otro boolean;
begin
  select * into e from eventos where id = p_evento and borrado_en is null;
  if e.id is null then return '{"error": "link_no_sirve"}'; end if;
  if e.estado = 'cancelado' then return '{"error": "evento_cancelado"}'; end if;
  if p_respuesta not in ('voy', 'no_puedo') or p_canal not in ('grupo', 'personal') then
    return '{"error": "respuesta_no_valida"}';
  end if;
  select * into i from invitaciones where evento_id = p_evento and membresia_id = p_membresia;
  if i.id is null then return '{"error": "no_estas_en_la_comitiva"}'; end if;
  if i.estado = 'retirada' then return '{"error": "ya_no_estas"}'; end if;

  select membresia_id into ligado from dispositivos
   where ministerio_id = e.ministerio_id and huella_dispositivo = p_huella;
  -- "Contestó otro": sus 4 casos.
  otro := p_canal = 'grupo' and (p_no_es_yo or (ligado is not null and ligado <> p_membresia));

  perform copia_confirmada(i.id);
  update invitaciones set
    estado = case when p_respuesta = 'voy' then 'confirmo' else 'declino' end,
    nota = nullif(trim(coalesce(p_nota, '')), ''), ultimo_canal = p_canal, contesto_otro = otro, actualizado_en = now()
  where id = i.id;

  insert into dispositivos (ministerio_id, huella_dispositivo, membresia_id) values (e.ministerio_id, p_huella, p_membresia)
  on conflict (ministerio_id, huella_dispositivo) do update set membresia_id = excluded.membresia_id, en = now();
  return '{"ok": true}';
end $$;

-- ───────────── Quién puede llamar qué ─────────────

-- Solo las funciones de 0002 y 0003, nunca "all functions in schema public": la base se compartirá con otras apps
-- y quitarles sus funciones las apagaría. Lo prueba pruebas/convivencia.test.ts.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any (array[
      'es_del_ministerio', 'es_lider', 'ministerio_del_evento',
      'difiere', 'recalcular_reconfirmacion', 'antes_de_cambiar_evento', 'despues_de_cambiar_evento', 'reconfirmarian',
      'escribir_historial', 'copia_confirmada', 'campo_fecha', 'campo_hora', 'choque',
      'crear_ministerio', 'guardar_ministerio', 'crear_membresia', 'guardar_membresia', 'borrar_membresia',
      'guardar_evento', 'borrar_evento', 'comitiva_poner', 'comitiva_quitar', 'marcar_respuesta',
      'limpiar_persona', 'borrar_datos_persona', 'comitiva_publica', 'link_abrir', 'link_mi_invitacion', 'contestar_link'])
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function
  es_del_ministerio(uuid), es_lider(uuid), ministerio_del_evento(uuid),
  reconfirmarian(uuid, jsonb), crear_ministerio(text, jsonb), guardar_ministerio(uuid, int, jsonb),
  crear_membresia(uuid, jsonb), guardar_membresia(uuid, int, jsonb), borrar_membresia(uuid),
  guardar_evento(uuid, text, jsonb, int, jsonb, int), borrar_evento(uuid),
  comitiva_poner(uuid, uuid), comitiva_quitar(uuid, uuid), marcar_respuesta(uuid, text),
  borrar_datos_persona(uuid)
  to authenticated;
grant execute on function
  link_abrir(uuid, uuid), link_mi_invitacion(uuid, uuid, text, boolean),
  contestar_link(uuid, uuid, text, text, text, boolean, text)
  to service_role;
