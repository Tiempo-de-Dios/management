-- 0006 · Contratación, bloque 1: de la solicitud a la firma (diseño: docs/designs/contratacion.md, plan, punto 1).
-- Solo agrega tablas y funciones; no cambia nada de la etapa 1.
-- Dinero: centavos enteros dentro de los JSON (ver "Formas de los datos").

-- ───────────── Tablas ─────────────

create table contratacion_ajustes (
  ministerio_id uuid primary key references ministerios on delete cascade,
  encendida boolean not null default false,
  texto_iva text not null default '',
  texto_incluye text not null default '',
  url_aviso_privacidad text not null default '',
  plan_pagos jsonb not null default '[{"porcentaje": 100, "cuando": "dia_evento"}]',
  parte_ministerio boolean not null default false,
  texto_repertorio text not null default '',
  version int not null default 1
);

create table tarifas (
  id uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references ministerios on delete cascade,
  nombre text not null,
  filas jsonb not null default '[]',
  version int not null default 1
);

create table clausulas_contrato (
  id uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references ministerios on delete cascade,
  titulo text not null,
  texto text not null,
  aplica text[] not null default '{}',
  version int not null default 1
);

create table contrataciones (
  id uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references ministerios,          -- sin cascada: lo enviado no se pierde (0007)
  evento_id uuid references eventos on delete set null,
  cliente_nombre text not null default '',
  cliente_contacto text not null default '',
  link_generacion int not null default 1,
  solicitud jsonb not null default '{}',
  intenciones text,
  acepta_intenciones boolean,
  contestada_en timestamptz,
  lleno_equipo boolean not null default false,
  borrador jsonb,
  cerrada_en timestamptz,
  creada_por uuid,
  creada_en timestamptz not null default now(),
  version int not null default 1
);
create unique index una_abierta_por_evento on contrataciones (evento_id) where cerrada_en is null;
create index on contrataciones (ministerio_id);

create table documentos (
  id uuid primary key default gen_random_uuid(),
  contratacion_id uuid not null references contrataciones,     -- sin cascada
  tipo text not null check (tipo in ('cotizacion', 'contrato')),
  numero int not null,
  contenido jsonb not null,
  huella text not null,
  enviado_por uuid,
  enviado_en timestamptz not null default now(),
  aceptado_en timestamptz,
  firma jsonb,
  reemplazado_por uuid references documentos,
  unique (contratacion_id, tipo, numero)
);
create index on documentos (contratacion_id);

-- ───────────── Ayudas ─────────────

create function ministerio_de_contratacion(c uuid) returns uuid
  language sql stable security definer set search_path = public as
  $$ select ministerio_id from contrataciones where id = c $$;

create function error_de(codigo text, motivo text default null) returns jsonb language sql immutable as
  $$ select jsonb_strip_nulls(jsonb_build_object('error', codigo, 'motivo', motivo)) $$;

-- La misma lista que HECHOS en app/src/contratacion.ts (una prueba compara las dos).
create function hechos_contrato() returns text[] language sql immutable as $$
  select array['siempre', 'misa', 'hospedaje_organizador', 'vuelos_organizador', 'comidas_organizador',
               'transporte_organizador', 'sonido_lugar', 'sonido_ministerio', 'varios_dias', 'anticipo', 'donativo']
$$;

-- Con CASE para no convertir a número algo que no lo es.
create function es_entero(v jsonb, minimo numeric) returns boolean language sql immutable as $$
  select case when jsonb_typeof(v) = 'number'
              then (v::text)::numeric >= minimo and (v::text)::numeric = trunc((v::text)::numeric)
              else false end
$$;
create function es_centavos(v jsonb) returns boolean language sql immutable as $$ select es_entero(v, 0) $$;

-- Plan de pagos: lista no vacía de { porcentaje > 0, cuando, dias? } que suma 100; `dias` solo con 'dias_antes'.
create function plan_valido(p jsonb) returns boolean language plpgsql immutable as $$
declare x jsonb; suma numeric := 0;
begin
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) = 0 then return false; end if;
  for x in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(x) <> 'object' or jsonb_typeof(x->'porcentaje') is distinct from 'number' then return false; end if;
    if (x->>'porcentaje')::numeric <= 0 then return false; end if;
    if coalesce(x->>'cuando', '') not in ('al_firmar', 'dias_antes', 'dia_evento', 'al_terminar') then return false; end if;
    if (x->>'cuando' = 'dias_antes') <> (x ? 'dias') then return false; end if;
    if x ? 'dias' and not es_entero(x->'dias', 0) then return false; end if;
    suma := suma + (x->>'porcentaje')::numeric;
  end loop;
  return suma = 100;
end $$;

-- Solicitud: un objeto de hasta 20 campos, cada uno texto de hasta 2,000 caracteres.
create function solicitud_valida(s jsonb) returns boolean language sql immutable as $$
  select jsonb_typeof(s) = 'object'
     and (select count(*) from jsonb_object_keys(s)) <= 20
     and not exists (select 1 from jsonb_each(s) e where jsonb_typeof(e.value) <> 'string' or length(e.value #>> '{}') > 2000)
$$;

-- Para el cliente, un evento borrado es igual que uno cancelado (R12).
create function evento_cancelado_de(c contrataciones) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from eventos e where e.id = c.evento_id and (e.estado = 'cancelado' or e.borrado_en is not null))
$$;

-- El paso de la contratación (diseño: "Cómo avanza una contratación"; plan, punto 1). Se calcula; no es una columna.
create function paso_contratacion(c contrataciones) returns text
  language plpgsql stable security definer set search_path = public as $$
declare f documentos; d documentos;
begin
  if c.cerrada_en is not null then return 'cerrada'; end if;
  if c.contestada_en is null then return 'por_contestar'; end if;
  select * into f from documentos
   where contratacion_id = c.id and tipo = 'contrato' and aceptado_en is not null and reemplazado_por is null;
  if f.id is not null then
    if exists (select 1 from documentos where contratacion_id = c.id and id <> f.id
                and reemplazado_por is null and enviado_en > f.enviado_en) then
      return 'firmado_con_cambio';
    end if;
    return 'firmado';
  end if;
  if exists (select 1 from documentos where contratacion_id = c.id and tipo = 'contrato' and reemplazado_por is null) then
    return 'contrato_enviado';
  end if;
  select * into d from documentos where contratacion_id = c.id and tipo = 'cotizacion' and reemplazado_por is null;
  if d.id is not null then
    return case when d.aceptado_en is not null then 'cotizacion_aceptada' else 'cotizacion_enviada' end;
  end if;
  return 'por_cotizar';
end $$;

-- Lo enviado no se edita: solo se llenan una vez aceptado_en, firma y reemplazado_por.
create function documento_fijo() returns trigger language plpgsql as $$
begin
  if new.contenido is distinct from old.contenido or new.huella is distinct from old.huella
     or new.numero is distinct from old.numero or new.tipo is distinct from old.tipo
     or new.enviado_por is distinct from old.enviado_por or new.enviado_en is distinct from old.enviado_en
     or new.contratacion_id is distinct from old.contratacion_id then
    raise exception 'un documento enviado no se edita';
  end if;
  if (old.aceptado_en is not null and new.aceptado_en is distinct from old.aceptado_en)
     or (old.firma is not null and new.firma is distinct from old.firma)
     or (old.reemplazado_por is not null and new.reemplazado_por is distinct from old.reemplazado_por) then
    raise exception 'un documento enviado no se edita';
  end if;
  return new;
end $$;
create trigger documento_fijo before update on documentos for each row execute function documento_fijo();

-- ───────────── Funciones del equipo ─────────────

create function guardar_ajustes_contratacion(p_ministerio uuid, p_version int, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare a contratacion_ajustes; v int;
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  if p ? 'plan_pagos' and not plan_valido(p->'plan_pagos') then return error_de('no_valido', 'plan'); end if;
  -- El link al aviso de privacidad se abre desde la página pública: solo http(s).
  if coalesce(p->>'url_aviso_privacidad', '') !~ '^(https?://\S+)?$' then return error_de('no_valido', 'url'); end if;
  select * into a from contratacion_ajustes where ministerio_id = p_ministerio for update;
  if a.ministerio_id is null then
    insert into contratacion_ajustes (ministerio_id) values (p_ministerio) returning * into a;
  elsif p_version is distinct from a.version then
    return choque(to_jsonb(a));
  end if;
  update contratacion_ajustes set
    encendida = coalesce((p->>'encendida')::boolean, encendida),
    texto_iva = coalesce(p->>'texto_iva', texto_iva),
    texto_incluye = coalesce(p->>'texto_incluye', texto_incluye),
    url_aviso_privacidad = coalesce(p->>'url_aviso_privacidad', url_aviso_privacidad),
    plan_pagos = coalesce(p->'plan_pagos', plan_pagos),
    parte_ministerio = coalesce((p->>'parte_ministerio')::boolean, parte_ministerio),
    texto_repertorio = coalesce(p->>'texto_repertorio', texto_repertorio),
    version = version + 1
  where ministerio_id = p_ministerio returning version into v;
  return jsonb_build_object('ok', true, 'version', v);
end $$;

create function guardar_tarifa(p_ministerio uuid, p_id uuid, p_version int, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare t tarifas; v_filas jsonb := coalesce(p->'filas', '[]');
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  if coalesce(trim(p->>'nombre'), '') = '' or jsonb_typeof(v_filas) <> 'array' then return error_de('no_valido', 'tarifa'); end if;
  if exists (select 1 from jsonb_array_elements(v_filas) x where not es_entero(x->'personas', 1) or not es_centavos(x->'por_persona'))
     or (select count(*) from jsonb_array_elements(v_filas)) <> (select count(distinct x->>'personas') from jsonb_array_elements(v_filas) x) then
    return error_de('no_valido', 'filas');
  end if;
  if p_id is null then
    insert into tarifas (ministerio_id, nombre, filas) values (p_ministerio, trim(p->>'nombre'), v_filas) returning * into t;
    return jsonb_build_object('ok', true, 'id', t.id, 'version', t.version);
  end if;
  select * into t from tarifas where id = p_id for update;
  if t.id is null or t.ministerio_id <> p_ministerio then raise exception 'sin permiso'; end if;
  if p_version is distinct from t.version then return choque(to_jsonb(t)); end if;
  update tarifas set nombre = trim(p->>'nombre'), filas = v_filas, version = version + 1 where id = p_id returning * into t;
  return jsonb_build_object('ok', true, 'id', t.id, 'version', t.version);
end $$;

create function borrar_tarifa(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not es_del_ministerio((select ministerio_id from tarifas where id = p_id)) then raise exception 'sin permiso'; end if;
  delete from tarifas where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create function guardar_clausula(p_ministerio uuid, p_id uuid, p_version int, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c clausulas_contrato; ap text[];
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  if jsonb_typeof(coalesce(p->'aplica', '[]')) <> 'array' then return error_de('no_valido', 'aplica'); end if;
  ap := array(select jsonb_array_elements_text(coalesce(p->'aplica', '[]')));
  if not ap <@ hechos_contrato() then return error_de('no_valido', 'aplica'); end if;
  if coalesce(trim(p->>'titulo'), '') = '' or coalesce(trim(p->>'texto'), '') = '' then return error_de('no_valido', 'clausula'); end if;
  if p_id is null then
    insert into clausulas_contrato (ministerio_id, titulo, texto, aplica)
    values (p_ministerio, trim(p->>'titulo'), p->>'texto', ap) returning * into c;
    return jsonb_build_object('ok', true, 'id', c.id, 'version', c.version);
  end if;
  select * into c from clausulas_contrato where id = p_id for update;
  if c.id is null or c.ministerio_id <> p_ministerio then raise exception 'sin permiso'; end if;
  if p_version is distinct from c.version then return choque(to_jsonb(c)); end if;
  update clausulas_contrato set titulo = trim(p->>'titulo'), texto = p->>'texto', aplica = ap, version = version + 1
   where id = p_id returning * into c;
  return jsonb_build_object('ok', true, 'id', c.id, 'version', c.version);
end $$;

create function borrar_clausula(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not es_del_ministerio((select ministerio_id from clausulas_contrato where id = p_id)) then raise exception 'sin permiso'; end if;
  delete from clausulas_contrato where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create function crear_contratacion(p_ministerio uuid, p_evento uuid, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare nuevo uuid;
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  if not coalesce((select encendida from contratacion_ajustes where ministerio_id = p_ministerio), false) then
    return error_de('apagada');
  end if;
  if p_evento is not null then
    if (select ministerio_id from eventos where id = p_evento and borrado_en is null) is distinct from p_ministerio then
      raise exception 'sin permiso';
    end if;
    if exists (select 1 from contrataciones where evento_id = p_evento and cerrada_en is null) then return error_de('ya_tiene'); end if;
  end if;
  begin
    insert into contrataciones (ministerio_id, evento_id, cliente_nombre, cliente_contacto, solicitud, creada_por)
    values (p_ministerio, p_evento, coalesce(trim(p->>'cliente_nombre'), ''), coalesce(trim(p->>'cliente_contacto'), ''),
            case when coalesce(p->>'fecha', '') <> '' then jsonb_build_object('fecha', p->>'fecha') else '{}' end, auth.uid())
    returning id into nuevo;
  exception when unique_violation then
    return error_de('ya_tiene');
  end;
  return jsonb_build_object('ok', true, 'id', nuevo);
end $$;

-- Común a cliente_enviar y marcar_contestada (la contratación ya viene bloqueada con for update).
create function enviar_solicitud(c contrataciones, p_equipo boolean) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare ftxt text; f date; ff date; e uuid; nombre text;
begin
  if c.cerrada_en is not null then return error_de('cerrada'); end if;
  if c.contestada_en is not null then return error_de('ya_enviada'); end if;
  if coalesce(trim(c.intenciones), '') <> '' and c.acepta_intenciones is not true then return error_de('falta_aceptar'); end if;
  e := c.evento_id;
  if e is null then
    ftxt := trim(coalesce(c.solicitud->>'fecha', ''));
    f := campo_fecha(ftxt);
    ff := campo_fecha(c.solicitud->>'fecha_fin');
    nombre := coalesce(nullif(trim(c.cliente_nombre), ''), nullif(trim(c.solicitud->>'contacto_nombre'), ''), 'Contratación');
    insert into eventos (ministerio_id, ref_riders, nombre, lugar, fecha, fecha_fin, estado, fecha_por_revisar)
    values (c.ministerio_id, gen_random_uuid()::text,
            nombre || case when f is not null then ' · ' || ftxt else '' end,
            concat_ws(', ', nullif(trim(c.solicitud->>'lugar'), ''), nullif(trim(c.solicitud->>'ciudad'), '')),
            f, case when f is not null then ff end, 'tentativo',
            ftxt <> '' and f is null)              -- una fecha vacía se queda vacía, sin marca (como 0004)
    returning id into e;
    insert into evento_rider (evento_id, datos) values (e, '{}');
  end if;
  update contrataciones set contestada_en = now(), lleno_equipo = p_equipo, evento_id = e where id = c.id;
  return jsonb_build_object('ok', true, 'evento_id', e);
end $$;

create function guardar_solicitud_equipo(p_id uuid, p_version int, p_solicitud jsonb, p_intenciones text, p_acepta boolean)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare c contrataciones; v int;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or not es_del_ministerio(c.ministerio_id) then raise exception 'sin permiso'; end if;
  if c.cerrada_en is not null then return error_de('cerrada'); end if;
  if c.contestada_en is not null then return error_de('ya_enviada'); end if;
  if p_version is distinct from c.version then return choque(to_jsonb(c)); end if;
  if not solicitud_valida(p_solicitud) or length(coalesce(p_intenciones, '')) > 2000 then return error_de('no_valido', 'solicitud'); end if;
  update contrataciones set solicitud = p_solicitud, intenciones = nullif(trim(coalesce(p_intenciones, '')), ''),
         acepta_intenciones = p_acepta, version = version + 1
   where id = p_id returning version into v;
  return jsonb_build_object('ok', true, 'version', v);
end $$;

create function marcar_contestada(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or not es_del_ministerio(c.ministerio_id) then raise exception 'sin permiso'; end if;
  return enviar_solicitud(c, true);
end $$;

create function pasar_al_evento(p_id uuid, p_campos text[]) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones; e eventos; base jsonb := '{}'; t text; f date;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or not es_del_ministerio(c.ministerio_id) then raise exception 'sin permiso'; end if;
  select * into e from eventos where id = c.evento_id and borrado_en is null;
  if e.id is null then return error_de('no_valido', 'sin_evento'); end if;
  foreach t in array array['fecha', 'fecha_fin'] loop
    if t = any(p_campos) then
      f := campo_fecha(c.solicitud->>t);
      if f is null and coalesce(trim(c.solicitud->>t), '') <> '' then return error_de('fecha_no_valida'); end if;
      base := base || jsonb_build_object(t, f);
      if t = 'fecha' then base := base || '{"fecha_por_revisar": false}'; end if;
    end if;
  end loop;
  if 'lugar' = any(p_campos) then
    base := base || jsonb_build_object('lugar',
      concat_ws(', ', nullif(trim(c.solicitud->>'lugar'), ''), nullif(trim(c.solicitud->>'ciudad'), '')));
  end if;
  return guardar_evento(e.ministerio_id, e.ref_riders, base, e.version, null, null);
end $$;

create function guardar_borrador(p_id uuid, p_version int, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones; v int;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or not es_del_ministerio(c.ministerio_id) then raise exception 'sin permiso'; end if;
  if c.cerrada_en is not null then return error_de('cerrada'); end if;
  if p_version is distinct from c.version then return choque(to_jsonb(c)); end if;
  if jsonb_typeof(p) <> 'object' then return error_de('no_valido', 'borrador'); end if;
  update contrataciones set borrador = p, version = version + 1 where id = p_id returning version into v;
  return jsonb_build_object('ok', true, 'version', v);
end $$;

create function emitir_documento(p_id uuid, p_tipo text, p_numero int, p_contenido jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones; cot documentos; ultimo int; permitidas text[]; nuevo uuid; h text; suma numeric;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or not es_del_ministerio(c.ministerio_id) then raise exception 'sin permiso'; end if;
  if c.cerrada_en is not null then return error_de('cerrada'); end if;
  if c.contestada_en is null then return error_de('no_valido', 'sin_contestar'); end if;
  if evento_cancelado_de(c) then return error_de('evento_cancelado'); end if;
  if p_tipo not in ('cotizacion', 'contrato') or jsonb_typeof(p_contenido) <> 'object' then return error_de('no_valido', 'tipo'); end if;

  select coalesce(max(numero), 0) into ultimo from documentos where contratacion_id = p_id and tipo = p_tipo;
  if p_numero is distinct from ultimo + 1 then return choque(jsonb_build_object('numero', ultimo)); end if;

  permitidas := array['partes', 'evento', 'incluye', 'cubre_cliente', 'total', 'donativo', 'notas'];
  if p_tipo = 'contrato' then permitidas := permitidas || array['cuotas', 'clausulas']; end if;
  if exists (select 1 from jsonb_object_keys(p_contenido) k where k <> all(permitidas)) then return error_de('no_valido', 'llave'); end if;
  if (p_contenido ? 'total') = (p_contenido ? 'donativo') then return error_de('no_valido', 'total_o_donativo'); end if;
  if p_contenido ? 'total' and not es_centavos(p_contenido->'total') then return error_de('no_valido', 'total'); end if;

  if p_tipo = 'contrato' then
    select * into cot from documentos
     where contratacion_id = p_id and tipo = 'cotizacion' and aceptado_en is not null and reemplazado_por is null;
    if cot.id is null then return error_de('no_valido', 'sin_cotizacion'); end if;
    if p_contenido->'total' is distinct from cot.contenido->'total'
       or p_contenido->'donativo' is distinct from cot.contenido->'donativo' then
      return error_de('no_valido', 'total');
    end if;
    if p_contenido ? 'cuotas' and jsonb_typeof(p_contenido->'cuotas') <> 'array' then return error_de('no_valido', 'cuotas'); end if;
    if p_contenido ? 'total' then
      if coalesce(jsonb_array_length(p_contenido->'cuotas'), 0) = 0 then return error_de('no_valido', 'cuotas'); end if;
      if exists (select 1 from jsonb_array_elements(p_contenido->'cuotas') x where not es_centavos(x->'monto')) then
        return error_de('no_valido', 'cuotas');
      end if;
      select sum((x->>'monto')::numeric) into suma from jsonb_array_elements(p_contenido->'cuotas') x;
      if suma <> (p_contenido->>'total')::numeric then return error_de('no_valido', 'cuotas'); end if;
    elsif coalesce(jsonb_array_length(p_contenido->'cuotas'), 0) > 0 then
      return error_de('no_valido', 'cuotas');  -- con donativo no hay cuotas
    end if;
  end if;

  h := encode(sha256(convert_to(p_contenido::text, 'UTF8')), 'hex');
  insert into documentos (contratacion_id, tipo, numero, contenido, huella, enviado_por)
  values (p_id, p_tipo, p_numero, p_contenido, h, auth.uid()) returning id into nuevo;

  -- Reemplazos (diseño: "Cómo avanza una contratación"). Al contrato firmado lo marca cliente_firmar.
  update documentos set reemplazado_por = nuevo
   where contratacion_id = p_id and id <> nuevo and reemplazado_por is null
     and ((p_tipo = 'cotizacion' and (tipo = 'cotizacion' or (tipo = 'contrato' and aceptado_en is null)))
       or (p_tipo = 'contrato' and tipo = 'contrato' and aceptado_en is null));
  return jsonb_build_object('ok', true, 'numero', p_numero, 'huella', h);
end $$;

-- ───────────── Funciones del cliente (solo las llama la función Edge `cliente`) ─────────────

create function cliente_abrir(p_id uuid) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare c contrataciones; mi ministerios; a contratacion_ajustes;
begin
  select * into c from contrataciones where id = p_id;
  if c.id is null then return error_de('link_no_sirve'); end if;
  select * into mi from ministerios where id = c.ministerio_id;
  select * into a from contratacion_ajustes where ministerio_id = c.ministerio_id;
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
    'evento_cancelado', evento_cancelado_de(c));
end $$;

create function cliente_guardar(p_id uuid, p_solicitud jsonb, p_intenciones text, p_acepta boolean) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null or c.cerrada_en is not null then return error_de('link_no_sirve'); end if;
  if c.contestada_en is not null then return error_de('ya_enviada'); end if;
  if not solicitud_valida(p_solicitud) or length(coalesce(p_intenciones, '')) > 2000 then return error_de('no_valido', 'solicitud'); end if;
  update contrataciones set solicitud = p_solicitud, intenciones = nullif(trim(coalesce(p_intenciones, '')), ''),
         acepta_intenciones = p_acepta
   where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create function cliente_enviar(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null then return error_de('link_no_sirve'); end if;
  return enviar_solicitud(c, false);
end $$;

create function cliente_aceptar_cotizacion(p_id uuid, p_numero int, p_huella text) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones; d documentos;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null then return error_de('link_no_sirve'); end if;
  if evento_cancelado_de(c) then return error_de('evento_cancelado'); end if;
  if c.cerrada_en is not null then return error_de('link_no_sirve'); end if;
  select * into d from documentos where contratacion_id = p_id and tipo = 'cotizacion' and numero = p_numero;
  if d.id is null or d.reemplazado_por is not null or d.huella is distinct from p_huella then return error_de('cambio'); end if;
  if d.aceptado_en is null then update documentos set aceptado_en = now() where id = d.id; end if;
  return jsonb_build_object('ok', true);
end $$;

create function cliente_firmar(p_id uuid, p_numero int, p_huella text, p_firma jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c contrataciones; d documentos;
begin
  select * into c from contrataciones where id = p_id for update;
  if c.id is null then return error_de('link_no_sirve'); end if;
  if evento_cancelado_de(c) then return error_de('evento_cancelado'); end if;
  if c.cerrada_en is not null then return error_de('link_no_sirve'); end if;
  if jsonb_typeof(p_firma) <> 'object' or coalesce(p_firma->>'nombre', '') = '' or jsonb_typeof(p_firma->'trazo') <> 'array' then
    return error_de('no_valido', 'firma');
  end if;
  select * into d from documentos where contratacion_id = p_id and tipo = 'contrato' and numero = p_numero;
  if d.id is null or d.reemplazado_por is not null or d.huella is distinct from p_huella then return error_de('cambio'); end if;
  if d.aceptado_en is not null then return jsonb_build_object('ok', true); end if;
  update documentos set aceptado_en = now(), firma = p_firma || jsonb_build_object('en', now()) where id = d.id;
  update documentos set reemplazado_por = d.id
   where contratacion_id = p_id and tipo = 'contrato' and aceptado_en is not null and id <> d.id and reemplazado_por is null;
  update eventos set estado = 'confirmado', version = version + 1 where id = c.evento_id and estado = 'tentativo';
  return jsonb_build_object('ok', true);
end $$;

-- ───────────── Quién puede ver y llamar qué ─────────────
-- Supabase da todos los permisos de lo nuevo a anon y authenticated: aquí se quitan uno por uno.
-- No se repite el `revoke all on all functions` de 0003: le quitaría los permisos a la etapa 1.

alter table contratacion_ajustes enable row level security;
alter table tarifas enable row level security;
alter table clausulas_contrato enable row level security;
alter table contrataciones enable row level security;
alter table documentos enable row level security;

create policy ver on contratacion_ajustes for select to authenticated using (es_del_ministerio(ministerio_id));
create policy ver on tarifas for select to authenticated using (es_del_ministerio(ministerio_id));
create policy ver on clausulas_contrato for select to authenticated using (es_del_ministerio(ministerio_id));
create policy ver on contrataciones for select to authenticated using (es_del_ministerio(ministerio_id));
create policy ver on documentos for select to authenticated using (es_del_ministerio(ministerio_de_contratacion(contratacion_id)));

revoke all on contratacion_ajustes, tarifas, clausulas_contrato, contrataciones, documentos from anon, authenticated;
grant select on contratacion_ajustes, tarifas, clausulas_contrato, contrataciones, documentos to authenticated;

revoke all on function
  ministerio_de_contratacion(uuid), error_de(text, text), hechos_contrato(), es_entero(jsonb, numeric), es_centavos(jsonb), plan_valido(jsonb),
  solicitud_valida(jsonb), evento_cancelado_de(contrataciones), paso_contratacion(contrataciones), documento_fijo(),
  guardar_ajustes_contratacion(uuid, int, jsonb), guardar_tarifa(uuid, uuid, int, jsonb), borrar_tarifa(uuid),
  guardar_clausula(uuid, uuid, int, jsonb), borrar_clausula(uuid), crear_contratacion(uuid, uuid, jsonb),
  enviar_solicitud(contrataciones, boolean), guardar_solicitud_equipo(uuid, int, jsonb, text, boolean),
  marcar_contestada(uuid), pasar_al_evento(uuid, text[]), guardar_borrador(uuid, int, jsonb),
  emitir_documento(uuid, text, int, jsonb),
  cliente_abrir(uuid), cliente_guardar(uuid, jsonb, text, boolean), cliente_enviar(uuid),
  cliente_aceptar_cotizacion(uuid, int, text), cliente_firmar(uuid, int, text, jsonb)
  from public, anon, authenticated;

grant execute on function
  ministerio_de_contratacion(uuid), paso_contratacion(contrataciones),
  guardar_ajustes_contratacion(uuid, int, jsonb), guardar_tarifa(uuid, uuid, int, jsonb), borrar_tarifa(uuid),
  guardar_clausula(uuid, uuid, int, jsonb), borrar_clausula(uuid), crear_contratacion(uuid, uuid, jsonb),
  guardar_solicitud_equipo(uuid, int, jsonb, text, boolean), marcar_contestada(uuid), pasar_al_evento(uuid, text[]),
  guardar_borrador(uuid, int, jsonb), emitir_documento(uuid, text, int, jsonb)
  to authenticated;

grant execute on function
  cliente_abrir(uuid), cliente_guardar(uuid, jsonb, text, boolean), cliente_enviar(uuid),
  cliente_aceptar_cotizacion(uuid, int, text), cliente_firmar(uuid, int, text, jsonb)
  to service_role;
