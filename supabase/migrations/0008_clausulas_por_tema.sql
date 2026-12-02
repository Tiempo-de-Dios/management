-- 0008 · Cláusulas por tema (Memo, 2026-12-02: "¿qué tiene que ver el sonido es del lugar con el hospedaje?").
-- Agrega el otro lado de cada pregunta (no hay misa, lo cubre el ministerio, un día) y hace que el servidor rechace
-- lo que nunca puede salir: dos respuestas del mismo tema, o "siempre" junto con otra condición.
-- Las cláusulas ya guardadas no se tocan: la app marca con "Revisa" las que nunca salen.

create or replace function hechos_contrato() returns text[] language sql immutable as $$
  select array['siempre', 'misa', 'sin_misa', 'sonido_lugar', 'sonido_ministerio',
               'comidas_organizador', 'comidas_ministerio', 'hospedaje_organizador', 'hospedaje_ministerio',
               'transporte_organizador', 'transporte_ministerio', 'vuelos_organizador', 'vuelos_ministerio',
               'anticipo', 'donativo', 'un_dia', 'varios_dias']
$$;

-- El tema de cada hecho, igual que TEMAS en app/src/contratacion.ts.
create function tema_de(h text) returns text language sql immutable as $$
  select case h when 'sin_misa' then 'misa' when 'anticipo' then 'pago' when 'donativo' then 'pago'
                when 'un_dia' then 'dias' when 'varios_dias' then 'dias' else split_part(h, '_', 1) end
$$;

create or replace function guardar_clausula(p_ministerio uuid, p_id uuid, p_version int, p jsonb) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare c clausulas_contrato; ap text[];
begin
  if not es_del_ministerio(p_ministerio) then raise exception 'sin permiso'; end if;
  if jsonb_typeof(coalesce(p->'aplica', '[]')) <> 'array' then return error_de('no_valido', 'aplica'); end if;
  ap := array(select jsonb_array_elements_text(coalesce(p->'aplica', '[]')));
  if not ap <@ hechos_contrato() then return error_de('no_valido', 'aplica'); end if;
  if 'siempre' = any(ap) and cardinality(ap) > 1 then return error_de('no_valido', 'aplica'); end if;
  if (select count(*) <> count(distinct tema_de(x)) from unnest(ap) x) then return error_de('no_valido', 'aplica'); end if;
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

revoke all on function tema_de(text) from public, anon, authenticated;
