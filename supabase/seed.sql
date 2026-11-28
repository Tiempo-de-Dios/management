-- Datos de prueba (sin datos reales). Ids fijos para que las pruebas los usen.
-- Usuarios: 1… líder de A · 2… coordinadora de A · 3… líder de B · 4… sin ministerio.

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'lider-a@prueba.test'),
  ('22222222-2222-2222-2222-222222222222', 'coord-a@prueba.test'),
  ('33333333-3333-3333-3333-333333333333', 'lider-b@prueba.test'),
  ('44444444-4444-4444-4444-444444444444', 'nadie@prueba.test');

insert into ministerios (id, ref_riders, creado_por, nombre) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'min_a', '11111111-1111-1111-1111-111111111111', 'Ministerio A'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'min_b', '33333333-3333-3333-3333-333333333333', 'Ministerio B');

insert into cuentas_ministerio (user_id, ministerio_id, rol, correo) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000000', 'lider', 'lider-a@prueba.test'),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-0000-0000-0000-000000000000', 'coordinador', 'coord-a@prueba.test'),
  ('33333333-3333-3333-3333-333333333333', 'bbbbbbbb-0000-0000-0000-000000000000', 'lider', 'lider-b@prueba.test');

-- La persona …0001 toca en A y en B (en la v1 nadie las junta; el modelo lo permite).
insert into personas (id) values
  ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-000000000003'), ('00000000-0000-0000-0000-000000000004'),
  ('00000000-0000-0000-0000-000000000005');

insert into membresias (id, persona_id, ministerio_id, tipo, ref_riders, nombre_mostrar, instrumento_funcion, contacto, orden, ficha) values
  ('a0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000',
   'musico', 'int_juan', 'Juan Ramírez', 'Bajo', '5551111111', 0, '{"id":"int_juan","nombre":"Juan Ramírez","partes":[]}'),
  ('a0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000',
   'musico', 'int_juan2', 'Juan Pérez', 'Batería', null, 1, '{"id":"int_juan2","nombre":"Juan Pérez","partes":[]}'),
  ('a0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000000',
   'equipo', 'eq_ana', 'Ana Torres', 'Ingeniera de sala', '5553333333', 2, '{"id":"eq_ana","nombre":"Ana Torres","funcion":"Ingeniera de sala","telefono":"5553333333"}'),
  ('a0000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000000',
   'musico', 'int_pedro', 'Pedro Luna', 'Guitarra', null, 3, '{"id":"int_pedro","nombre":"Pedro Luna","partes":[]}'),
  ('a0000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000000',
   'musico', 'int_luis', 'Luis Mora', 'Teclado', null, 4, '{"id":"int_luis","nombre":"Luis Mora","partes":[]}'),
  ('b0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000',
   'musico', 'int_b_juan', 'Juan Ramírez', 'Bajo', '5551111111', 0, '{"id":"int_b_juan","nombre":"Juan Ramírez","partes":[]}');

insert into eventos (id, ministerio_id, ref_riders, nombre, lugar, fecha, fecha_fin, hora_llegada, estado) values
  ('e0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000000', 'ev_a1', 'Concierto A',
   'Auditorio Centro', '2027-02-13', '2027-02-14', '17:00', 'confirmado'),
  ('e0000000-0000-0000-0000-00000000000b', 'aaaaaaaa-0000-0000-0000-000000000000', 'ev_a2', 'Retiro A',
   'Casa de retiro', '2027-03-20', null, null, 'tentativo'),
  ('e0000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-0000-0000-0000-000000000000', 'ev_b1', 'Misa B',
   'Parroquia', '2027-02-13', null, '09:00', 'confirmado');

-- En el rider de A1: Juan R. (confirmó) y Juan P. (declinó) y Pedro (retirado) siguen marcados; Ana (confirmó) no está.
insert into evento_rider (evento_id, datos) values
  ('e0000000-0000-0000-0000-00000000000a',
   '{"id":"ev_a1","participaciones":[{"integranteId":"int_juan"},{"integranteId":"int_juan2"},{"integranteId":"int_pedro"}],
     "logistica":{"equipo":[]},
     "plot":[{"id":"el_1","integranteId":"int_juan","etiqueta":"Juan Ramírez"}]}'),
  ('e0000000-0000-0000-0000-00000000000b', '{"id":"ev_a2"}'),
  ('e0000000-0000-0000-0000-0000000000b1', '{"id":"ev_b1","participaciones":[{"integranteId":"int_b_juan"}]}');

insert into evento_versiones (evento_id, numero, emitida_en, datos) values
  ('e0000000-0000-0000-0000-00000000000a', 1, '2027-01-10',
   '{"numero":1,"ministerio":{"integrantes":[{"id":"int_juan","nombre":"Juan Ramírez"}],"equipo":[{"id":"eq_ana","nombre":"Ana Torres","telefono":"5553333333"}]}}');

insert into invitaciones (evento_id, membresia_id, estado, nota, ultimo_canal,
                          confirmado_fecha, confirmado_fecha_fin, confirmado_lugar, confirmado_llegada) values
  ('e0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000001', 'confirmo', 'llego tarde a la prueba', 'grupo',
   '2027-02-13', '2027-02-14', 'Auditorio Centro', '17:00'),
  ('e0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000002', 'declino', null, 'grupo', null, null, null, null),
  ('e0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000003', 'confirmo', null, 'lider',
   '2027-02-13', '2027-02-14', 'Auditorio Centro', '17:00'),
  ('e0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000004', 'retirada', null, 'lider', null, null, null, null),
  ('e0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000005', 'sin_contestar', null, 'lider', null, null, null, null),
  ('e0000000-0000-0000-0000-0000000000b1', 'b0000000-0000-0000-0000-000000000001', 'confirmo', null, 'grupo',
   '2027-02-13', null, 'Parroquia', '09:00');

insert into puestos (evento_id, instrumento_funcion, cantidad) values
  ('e0000000-0000-0000-0000-00000000000a', 'Bajo', 1), ('e0000000-0000-0000-0000-00000000000a', 'Voz', 2);
insert into pendientes (evento_id, texto, a_cargo) values
  ('e0000000-0000-0000-0000-00000000000a', 'Confirmar hospedaje', 'a0000000-0000-0000-0000-000000000003');
