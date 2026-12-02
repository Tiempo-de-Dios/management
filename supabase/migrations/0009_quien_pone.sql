-- 0009 · ¿Quién pone qué? (Memo, 2026-12-02: "existe una versión donde el ministerio lleva una parte y el proveedor otra").
-- Una sola tabla, como en Riders: sonido (los cinco de Riders), logística y los renglones que cada ministerio agregue.
-- Ajustes guarda "lo normal"; cada evento arranca de ahí (en el borrador) y el documento la imprime en `quien_pone`.

alter table contratacion_ajustes add column quien_pone jsonb not null default '{"normal": {}, "extra": []}';

-- normal: { renglon: 'organizador' | 'ministerio' | 'no_aplica' } (sin llave = depende del evento).
-- extra: hasta 30 renglones propios { id: 'x_…', nombre }.
create function quien_pone_valido(j jsonb) returns boolean language sql immutable as $$
  select jsonb_typeof(j) = 'object'
     and jsonb_typeof(coalesce(j->'normal', '{}')) = 'object'
     and jsonb_typeof(coalesce(j->'extra', '[]')) = 'array'
     and jsonb_array_length(coalesce(j->'extra', '[]')) <= 30
     and not exists (select 1 from jsonb_each(coalesce(j->'normal', '{}')) x
                      where x.key !~ '^[a-z_0-9]{1,30}$' or x.value not in ('"organizador"', '"ministerio"', '"no_aplica"'))
     and not exists (select 1 from jsonb_array_elements(coalesce(j->'extra', '[]')) e
                      where jsonb_typeof(e) <> 'object' or coalesce(e->>'id', '') !~ '^x_[a-z0-9]{1,24}$'
                         or coalesce(trim(e->>'nombre'), '') = '' or length(e->>'nombre') > 80)
$$;

create or replace function guardar_ajustes_contratacion(p_ministerio uuid, p_version int, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare a contratacion_ajustes; v int;
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  if p ? 'plan_pagos' and not plan_valido(p->'plan_pagos') then return error_de('no_valido', 'plan'); end if;
  if p ? 'quien_pone' and not quien_pone_valido(p->'quien_pone') then return error_de('no_valido', 'quien_pone'); end if;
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
    quien_pone = coalesce(p->'quien_pone', quien_pone),
    version = version + 1
  where ministerio_id = p_ministerio returning version into v;
  return jsonb_build_object('ok', true, 'version', v);
end $$;

-- Igual que en 0006, más la llave `quien_pone`: { organizador: [texto], ministerio: [texto] }.
create or replace function emitir_documento(p_id uuid, p_tipo text, p_numero int, p_contenido jsonb) returns jsonb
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

  permitidas := array['partes', 'evento', 'incluye', 'cubre_cliente', 'quien_pone', 'total', 'donativo', 'notas'];
  if p_tipo = 'contrato' then permitidas := permitidas || array['cuotas', 'clausulas']; end if;
  if exists (select 1 from jsonb_object_keys(p_contenido) k where k <> all(permitidas)) then return error_de('no_valido', 'llave'); end if;
  if (p_contenido ? 'total') = (p_contenido ? 'donativo') then return error_de('no_valido', 'total_o_donativo'); end if;
  if p_contenido ? 'total' and not es_centavos(p_contenido->'total') then return error_de('no_valido', 'total'); end if;
  if p_contenido ? 'quien_pone' and (jsonb_typeof(p_contenido->'quien_pone') <> 'object'
     or jsonb_typeof(coalesce(p_contenido->'quien_pone'->'organizador', '[]')) <> 'array'
     or jsonb_typeof(coalesce(p_contenido->'quien_pone'->'ministerio', '[]')) <> 'array') then
    return error_de('no_valido', 'quien_pone');
  end if;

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

revoke all on function quien_pone_valido(jsonb) from public, anon, authenticated;
