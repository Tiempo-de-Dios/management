-- 0002 · Reglas por fila y permisos por operación (diseño: "Quién puede ver y cambiar qué").
-- Supabase da todos los permisos de las tablas a anon y authenticated: aquí se quitan y se dan solo los necesarios.

-- Solo las tablas de esta app, nunca "all tables in schema public": la base se compartirá con otras apps
-- (p. ej. las tablas cif_* de Cifrados) y quitarles los permisos las apagaría. Lo prueba pruebas/convivencia.test.ts.
revoke all on ministerios, personas, cuentas_ministerio, eventos, membresias, evento_rider, evento_versiones,
  puestos, pendientes, invitaciones, historial_invitacion, dispositivos from anon, authenticated;
revoke all on sequence historial_invitacion_id_seq from anon, authenticated;

-- ¿El usuario es líder o coordinador de ese ministerio? (security definer para no depender de las reglas de cuentas_ministerio)
create function es_del_ministerio(m uuid) returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists (select 1 from cuentas_ministerio where ministerio_id = m and user_id = auth.uid()) $$;

create function es_lider(m uuid) returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists (select 1 from cuentas_ministerio where ministerio_id = m and user_id = auth.uid() and rol = 'lider') $$;

create function ministerio_del_evento(e uuid) returns uuid
  language sql stable security definer set search_path = public as
  $$ select ministerio_id from eventos where id = e and borrado_en is null $$;

alter table ministerios enable row level security;
alter table personas enable row level security;
alter table cuentas_ministerio enable row level security;
alter table eventos enable row level security;
alter table membresias enable row level security;
alter table evento_rider enable row level security;
alter table evento_versiones enable row level security;
alter table puestos enable row level security;
alter table pendientes enable row level security;
alter table invitaciones enable row level security;
alter table historial_invitacion enable row level security;
alter table dispositivos enable row level security;

-- Leer: líder y coordinador ven lo de sus ministerios y nada de otros. Lo borrado no se devuelve.
create policy ver on ministerios for select to authenticated using (es_del_ministerio(id));
create policy ver on cuentas_ministerio for select to authenticated using (es_del_ministerio(ministerio_id));
create policy ver on eventos for select to authenticated using (borrado_en is null and es_del_ministerio(ministerio_id));
create policy ver on membresias for select to authenticated using (borrado_en is null and es_del_ministerio(ministerio_id));
create policy ver on evento_rider for select to authenticated using (es_del_ministerio(ministerio_del_evento(evento_id)));
create policy ver on evento_versiones for select to authenticated using (es_del_ministerio(ministerio_del_evento(evento_id)));
create policy ver on puestos for select to authenticated using (es_del_ministerio(ministerio_del_evento(evento_id)));
create policy ver on pendientes for select to authenticated using (es_del_ministerio(ministerio_del_evento(evento_id)));
create policy ver on invitaciones for select to authenticated using (es_del_ministerio(ministerio_del_evento(evento_id)));
create policy ver on historial_invitacion for select to authenticated using (
  es_del_ministerio(ministerio_del_evento((select evento_id from invitaciones i where i.id = invitacion_id)))
);
-- personas y dispositivos: sin reglas para authenticated = no se leen ni se escriben desde el navegador.

grant select on ministerios, cuentas_ministerio, eventos, membresias, evento_rider, evento_versiones,
  puestos, pendientes, invitaciones, historial_invitacion to authenticated;

-- Escribir directo, solo lo que no necesita una función:
-- puestos y pendientes (líder y coordinador).
create policy escribir on puestos for all to authenticated
  using (es_del_ministerio(ministerio_del_evento(evento_id)))
  with check (es_del_ministerio(ministerio_del_evento(evento_id)));
create policy escribir on pendientes for all to authenticated
  using (es_del_ministerio(ministerio_del_evento(evento_id)))
  with check (es_del_ministerio(ministerio_del_evento(evento_id)));
grant insert, update, delete on puestos, pendientes to authenticated;

-- versiones emitidas: solo se agregan.
create policy agregar on evento_versiones for insert to authenticated
  with check (es_del_ministerio(ministerio_del_evento(evento_id)));
grant insert on evento_versiones to authenticated;

-- "Marcado como enviado al grupo": solo esa columna del evento.
create policy marcar_enviado on eventos for update to authenticated
  using (borrado_en is null and es_del_ministerio(ministerio_id))
  with check (es_del_ministerio(ministerio_id));
grant update (enviado_al_grupo_en) on eventos to authenticated;

-- Borrar un ministerio: solo el líder.
create policy borrar on ministerios for delete to authenticated using (es_lider(id));
grant delete on ministerios to authenticated;

-- Todo lo demás (crear y actualizar ministerios, membresías, eventos y rider; invitaciones; cuentas)
-- va por las funciones SQL de 0003.
