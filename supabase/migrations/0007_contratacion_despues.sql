-- 0007 · Contratación, bloque 2: después de firmar (diseño: docs/designs/contratacion.md, plan, punto 24).
-- Pagos, cerrar la contratación, borrar los datos del cliente, "Datos de hoy" y qué pasa al borrar un evento o un ministerio.
-- No cambia 0006, salvo `cliente_abrir`.

-- ───────────── Tabla ─────────────

create table pagos (
  id uuid primary key default gen_random_uuid(),
  contratacion_id uuid not null references contrataciones,      -- sin cascada: un pago no se borra, se anula
  monto bigint not null check (monto > 0),                     -- centavos
  recibido_el date not null,
  nota text not null default '',
  anotado_por uuid,
  anotado_en timestamptz not null default now(),
  anulado boolean not null default false
);
create index on pagos (contratacion_id);

-- ───────────── Ayudas ─────────────

-- Hay un contrato firmado (aunque luego haya otra versión por firmar).
create function tiene_firma(c uuid) returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists (select 1 from documentos where contratacion_id = c and tipo = 'contrato' and firma is not null) $$;

-- "Anticipo sin anotar": contrato vigente firmado con una cuota al firmar, y ningún pago sin anular.
create function anticipo_sin_anotar(c contrataciones) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from documentos d
                  where d.contratacion_id = c.id and d.tipo = 'contrato' and d.firma is not null and d.reemplazado_por is null
                    and jsonb_typeof(d.contenido->'cuotas') = 'array'
                    and exists (select 1 from jsonb_array_elements(d.contenido->'cuotas') x where x->>'cuando' = 'al_firmar'))
     and not exists (select 1 from pagos p where p.contratacion_id = c.id and not p.anulado)
$$;

-- ───────────── Funciones del equipo ─────────────

create function anotar_pago(p_id uuid, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones; f date; nuevo uuid;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or not es_del_ministerio(c.ministerio_id) then raise exception 'sin permiso'; end if;
  if not tiene_firma(p_id) then return error_de('sin_firma'); end if;
  if jsonb_typeof(p) <> 'object' or not es_entero(p->'monto', 1) then return error_de('no_valido', 'monto'); end if;
  f := campo_fecha(p->>'recibido_el');
  if f is null then return error_de('no_valido', 'fecha'); end if;
  if length(coalesce(p->>'nota', '')) > 500 then return error_de('no_valido', 'nota'); end if;
  insert into pagos (contratacion_id, monto, recibido_el, nota, anotado_por)
  values (p_id, (p->>'monto')::bigint, f, trim(coalesce(p->>'nota', '')), auth.uid()) returning id into nuevo;
  return jsonb_build_object('ok', true, 'id', nuevo);
end $$;

create function anular_pago(p_pago uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not es_del_ministerio(ministerio_de_contratacion((select contratacion_id from pagos where id = p_pago))) then
    raise exception 'sin permiso';
  end if;
  update pagos set anulado = true where id = p_pago;
  return jsonb_build_object('ok', true);
end $$;

create function cerrar_contratacion(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or not es_del_ministerio(c.ministerio_id) then raise exception 'sin permiso'; end if;
  if tiene_firma(p_id) then return error_de('firmada'); end if;   -- el cliente nunca pierde su contrato
  update contrataciones set cerrada_en = coalesce(cerrada_en, now()), version = version + 1 where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- Como borrar_datos_persona (0003): solo el líder. Los documentos enviados no se tocan.
create function borrar_datos_cliente(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or not es_lider(c.ministerio_id) then raise exception 'sin permiso'; end if;
  update contrataciones set solicitud = '{}', intenciones = null, acepta_intenciones = null, cliente_contacto = '',
         version = version + 1
   where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- ───────────── El cliente: lo de 0006 más "Datos de hoy" ─────────────

create or replace function cliente_abrir(p_id uuid) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare c contrataciones; mi ministerios; a contratacion_ajustes; e eventos; v evento_versiones; hoy jsonb;
begin
  select * into c from contrataciones where id = p_id;
  if c.id is null then return error_de('link_no_sirve'); end if;
  select * into mi from ministerios where id = c.ministerio_id;
  select * into a from contratacion_ajustes where ministerio_id = c.ministerio_id;
  -- Datos de hoy: solo con un contrato firmado. Del rider, solo los horarios de la última versión emitida.
  if tiene_firma(c.id) then
    select * into e from eventos where id = c.evento_id;
    select * into v from evento_versiones where evento_id = c.evento_id and emitida_en is not null order by numero desc limit 1;
    hoy := jsonb_build_object(
      'evento', case when e.id is not null then jsonb_build_object('fecha', e.fecha, 'fecha_fin', e.fecha_fin,
                                                                    'lugar', e.lugar, 'hora_llegada', e.hora_llegada) end,
      'rider', case when v.id is not null then jsonb_build_object('numero', v.numero, 'emitida_en', v.emitida_en,
                                                                   'horarios', v.datos #> '{evento,horarios}') end);
  end if;
  return jsonb_build_object(
    'ministerio', jsonb_build_object('id', mi.id, 'nombre', mi.nombre, 'marca', mi.marca,
                                     'texto_repertorio', coalesce(a.texto_repertorio, ''),
                                     'url_aviso_privacidad', coalesce(a.url_aviso_privacidad, '')),
    'solicitud', c.solicitud,
    'intenciones', c.intenciones,
    'acepta_intenciones', c.acepta_intenciones,
    'enviada', c.contestada_en is not null,
    'paso', paso_contratacion(c),
    'documentos', (select coalesce(jsonb_agg(jsonb_build_object(
                      'tipo', d.tipo, 'numero', d.numero, 'contenido', d.contenido, 'huella', d.huella,
                      'enviado_en', d.enviado_en, 'aceptado_en', d.aceptado_en,
                      'reemplazado', d.reemplazado_por is not null, 'firma', d.firma - 'dispositivo')
                      order by d.enviado_en), '[]')
                     from documentos d where d.contratacion_id = c.id),
    'evento_cancelado', evento_cancelado_de(c),
    'datos_hoy', hoy);
end $$;

-- ───────────── Disparadores ─────────────

-- Al borrar un evento: su contratación sin firma se cierra sola. Con firma sigue abierta (el cliente la ve cancelada).
create function al_borrar_evento() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  update contrataciones c set cerrada_en = now(), version = version + 1
   where c.evento_id = new.id and c.cerrada_en is null and not tiene_firma(c.id);
  return null;
end $$;
create trigger al_borrar_evento after update of borrado_en on eventos
  for each row when (old.borrado_en is null and new.borrado_en is not null) execute function al_borrar_evento();

-- Riders borra ministerios como `authenticated`, sin permiso sobre contrataciones: por eso security definer.
create function antes_de_borrar_ministerio() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from documentos d join contrataciones c on c.id = d.contratacion_id where c.ministerio_id = old.id) then
    raise exception 'sin permiso: este ministerio ya mandó cotizaciones o contratos, y no se puede borrar' using errcode = '42501';
  end if;
  delete from contrataciones where ministerio_id = old.id;   -- sin documentos tampoco hay pagos
  return old;
end $$;
create trigger antes_de_borrar_ministerio before delete on ministerios
  for each row execute function antes_de_borrar_ministerio();

-- ───────────── Quién puede ver y llamar qué (como en 0006) ─────────────

alter table pagos enable row level security;
create policy ver on pagos for select to authenticated using (es_del_ministerio(ministerio_de_contratacion(contratacion_id)));
revoke all on pagos from anon, authenticated;
grant select on pagos to authenticated;

revoke all on function
  tiene_firma(uuid), anticipo_sin_anotar(contrataciones), anotar_pago(uuid, jsonb), anular_pago(uuid),
  cerrar_contratacion(uuid), borrar_datos_cliente(uuid), al_borrar_evento(), antes_de_borrar_ministerio()
  from public, anon, authenticated;

grant execute on function
  anticipo_sin_anotar(contrataciones), anotar_pago(uuid, jsonb), anular_pago(uuid),
  cerrar_contratacion(uuid), borrar_datos_cliente(uuid)
  to authenticated;
