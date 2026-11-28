-- 0004 · Subir los datos de Riders (diseño: "Cada dato de Riders y a dónde va" y archivo 5 del plan).
-- Recibe { ministerios: Ministerio[] (ya migrados por Riders), instrumentos: { <ministerioId>: { <integranteId>: texto } } }.
-- No cambia ningún id de Riders: cada uno queda en `ref_riders`. Todo en una transacción (la de la llamada).

create function subir_riders(p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare
  mi jsonb; it jsonb; ev jsonb; ve jsonb; ref text; n int; k int;
  m uuid; e uuid; mem uuid; fecha_txt text; f date;
  subidos jsonb := '[]'; ya jsonb := '[]';
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;

  for mi in select * from jsonb_array_elements(coalesce(p->'ministerios', '[]')) loop
    if exists (select 1 from ministerios where creado_por = auth.uid() and ref_riders = mi->>'id') then
      ya := ya || to_jsonb(mi->>'nombre');
      continue;
    end if;

    m := crear_ministerio(mi->>'id', jsonb_build_object(
      'nombre', mi->>'nombre', 'contacto', mi->>'contacto', 'descripcion', mi->>'descripcion',
      'alcance', mi->>'alcance', 'marca', mi->'marca', 'archivado', coalesce(mi->'archivado', 'false'),
      'datos', mi - array['id', 'nombre', 'contacto', 'descripcion', 'alcance', 'marca', 'archivado',
                          'integrantes', 'equipo', 'eventos']));

    -- Músicos y equipo: la ficha completa, tal cual; el orden es su posición.
    for it, n in select x, o::int - 1 from jsonb_array_elements(coalesce(mi->'integrantes', '[]')) with ordinality t(x, o) loop
      perform crear_membresia(m, jsonb_build_object(
        'ref_riders', it->>'id', 'tipo', 'musico', 'nombre_mostrar', it->>'nombre', 'orden', n, 'ficha', it,
        'instrumento_funcion', coalesce(p->'instrumentos'->(mi->>'id')->>(it->>'id'), '')));
    end loop;
    for it, n in select x, o::int - 1 from jsonb_array_elements(coalesce(mi->'equipo', '[]')) with ordinality t(x, o) loop
      perform crear_membresia(m, jsonb_build_object(
        'ref_riders', it->>'id', 'tipo', 'equipo', 'nombre_mostrar', it->>'nombre', 'orden', n, 'ficha', it,
        'instrumento_funcion', coalesce(it->>'funcion', ''), 'contacto', it->>'telefono'));
    end loop;

    for ev, n in select x, o::int - 1 from jsonb_array_elements(coalesce(mi->'eventos', '[]')) with ordinality t(x, o) loop
      fecha_txt := coalesce(ev->>'fecha', '');
      f := campo_fecha(fecha_txt);
      insert into eventos (ministerio_id, ref_riders, nombre, lugar, lugar_maps_url, fecha, fecha_fin, hora_llegada,
                           notas, notas_internas, archivado, orden, fecha_por_revisar)
      values (m, ev->>'id', coalesce(ev->>'nombre', ''), coalesce(ev->>'lugar', ''), ev->>'lugarMapsUrl', f,
              campo_fecha(ev->>'fin'), campo_hora(ev->'horarios'->>'llegada'),
              coalesce(ev->>'notas', ''), coalesce(ev->>'notasInternas', ''),
              coalesce((ev->>'archivado')::boolean, false), n,
              fecha_txt <> '' and f is null)       -- una fecha vacía se queda vacía, sin marca
      returning id into e;
      insert into evento_rider (evento_id, datos) values (e, ev - 'versiones');

      for ve, k in select x, o::int from jsonb_array_elements(coalesce(ev->'versiones', '[]')) with ordinality t(x, o) loop
        insert into evento_versiones (evento_id, numero, emitida_en, datos)
        values (e, coalesce((ve->>'numero')::int, k),
                case when ve->>'fecha' ~ '^\d{4}-\d{2}-\d{2}' then (ve->>'fecha')::timestamptz end, ve);
      end loop;

      -- Quienes están marcados en el evento entran como confirmados ("lo marcó el líder"), con su copia de lo confirmado.
      for ref in
        select x->>'integranteId' from jsonb_array_elements(coalesce(ev->'participaciones', '[]')) x
        union
        select x #>> '{}' from jsonb_array_elements(coalesce(ev->'logistica'->'equipo', '[]')) x
      loop
        select id into mem from membresias where ministerio_id = m and ref_riders = ref;
        if mem is not null then
          insert into invitaciones (evento_id, membresia_id, estado, ultimo_canal,
                                    confirmado_fecha, confirmado_fecha_fin, confirmado_lugar, confirmado_llegada)
          select e, mem, 'confirmo', 'lider', x.fecha, x.fecha_fin, x.lugar, x.hora_llegada from eventos x where x.id = e
          on conflict do nothing;
        end if;
      end loop;
    end loop;

    subidos := subidos || to_jsonb(mi->>'nombre');
  end loop;

  return jsonb_build_object('subidos', subidos, 'ya_estaban', ya);
end $$;

revoke all on function subir_riders(jsonb) from public, anon;
grant execute on function subir_riders(jsonb) to authenticated;
