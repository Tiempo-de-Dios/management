-- 0005 · El correo de cada cuenta del ministerio, para mostrar quién es líder o coordinador
-- (auth.users no se puede leer desde el navegador). Lo escriben crear_ministerio y la función `coordinadores`.

alter table cuentas_ministerio add column correo text;

create or replace function crear_ministerio(p_ref text, p jsonb) returns uuid
  language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  insert into ministerios (ref_riders, creado_por, nombre, contacto, descripcion, alcance, marca, archivado, datos)
  values (p_ref, auth.uid(), coalesce(p->>'nombre', ''), coalesce(p->>'contacto', ''), coalesce(p->>'descripcion', ''),
          coalesce(p->>'alcance', ''), p->'marca', coalesce((p->>'archivado')::boolean, false), coalesce(p->'datos', '{}'))
  returning id into m;
  insert into cuentas_ministerio (user_id, ministerio_id, rol, correo)
  values (auth.uid(), m, 'lider', (select email from auth.users where id = auth.uid()));
  return m;
end $$;

revoke all on function crear_ministerio(text, jsonb) from public, anon;
grant execute on function crear_ministerio(text, jsonb) to authenticated;
