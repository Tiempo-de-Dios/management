-- 0011 · Arreglos de la auditoría del 2026-12-02 (proyectos/AUDITORIA-2026-12-02.md, Etapa 0). Ninguno cambia una regla:
-- cierran huecos donde un guardado se perdía o se escribía donde no debía.

-- E4 · "Borrar sus datos" sube la versión del rider que limpió: un Riders abierto choca en vez de volver a escribir
-- el nombre y el teléfono borrados. Solo sube la de los eventos donde de verdad estaba la persona.
create or replace function borrar_datos_persona(p_membresia uuid) returns void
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
  update evento_rider r set datos = limpiar_persona(r.datos, m.ref_riders), version = r.version + 1
    from eventos e where e.id = r.evento_id and e.ministerio_id = m.ministerio_id
     and limpiar_persona(r.datos, m.ref_riders) is distinct from r.datos;
  update evento_versiones v set datos = limpiar_persona(v.datos, m.ref_riders)
    from eventos e where e.id = v.evento_id and e.ministerio_id = m.ministerio_id;
end $$;

-- SEG-2 · Un invitado de un solo evento solo puede ser de un evento del mismo ministerio. Antes, con el id de un evento
-- ajeno, se creaba una invitación en el evento de otro ministerio y salía en su comitiva.
create or replace function crear_membresia(p_ministerio uuid, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare per uuid; mem uuid; ref text; ord int; solo uuid := (p->>'solo_evento_id')::uuid;
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  if solo is not null and ministerio_del_evento(solo) is distinct from p_ministerio then raise exception 'sin permiso'; end if;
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

-- CI-4 · Guardar en un evento borrado es un choque. Antes el guardado "entraba" y Riders decía "Guardado",
-- pero el trabajo desaparecía al recargar porque el evento ya no se devuelve.
create or replace function guardar_evento(p_ministerio uuid, p_ref text, p_base jsonb, p_version_base int,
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
    if ev.borrado_en is not null
       or (p_base is not null and p_version_base is distinct from ev.version)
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

-- RC-3 · Borrar un evento borra también a sus invitados de ese solo evento. Antes, sin su evento, Riders los
-- mostraba como integrantes de planta (D-133 dice que no pasan a otros eventos).
create or replace function borrar_evento(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not es_del_ministerio((select ministerio_id from eventos where id = p_id)) then raise exception 'sin permiso'; end if;
  update eventos set borrado_en = now(), version = version + 1 where id = p_id and borrado_en is null;
  update membresias set borrado_en = now(), version = version + 1 where solo_evento_id = p_id and borrado_en is null;
  return jsonb_build_object('ok', true);
end $$;

-- SE-3 · Si cambia el lugar y nadie mandó su mapa, el mapa viejo se quita: apuntaba al lugar anterior y el rider
-- lo imprimía. Va en el disparador para cubrir a Riders, a Management y a "Pasar al evento".
-- El resto es igual que en 0010.
create or replace function antes_de_cambiar_evento() returns trigger language plpgsql as $$
begin
  if new.lugar is distinct from old.lugar and new.lugar_maps_url is not distinct from old.lugar_maps_url then
    new.lugar_maps_url := null;
  end if;
  if new.fecha is distinct from old.fecha or new.fecha_fin is distinct from old.fecha_fin
     or new.lugar is distinct from old.lugar or new.hora_llegada is distinct from old.hora_llegada then
    if exists (select 1 from invitaciones where evento_id = new.id and estado in ('confirmo', 'por_reconfirmar')) then
      new.cambio_anterior := jsonb_build_object(
        'fecha', old.fecha, 'fecha_fin', old.fecha_fin, 'lugar', old.lugar,
        'hora_llegada', to_char(old.hora_llegada, 'HH24:MI'), 'en', now());
    else
      new.cambio_anterior := null;
    end if;
  end if;
  return new;
end $$;
