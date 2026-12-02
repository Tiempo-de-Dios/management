-- Datos de prueba de la contratación (plan, punto 2). Se cargan DESPUÉS de seed.sql, solo para el Ministerio A.
-- Va aparte porque las pruebas de la etapa 1 cuentan las filas de seed.sql. Dinero en centavos.

insert into contratacion_ajustes (ministerio_id, encendida, texto_iva, texto_incluye, plan_pagos, parte_ministerio, texto_repertorio) values
  ('aaaaaaaa-0000-0000-0000-000000000000', true, 'Los precios no incluyen IVA.',
   'Música en vivo con el equipo de sonido del ministerio, prueba de sonido y acompañamiento durante el evento.',
   '[{"porcentaje": 30, "cuando": "al_firmar"}, {"porcentaje": 70, "cuando": "al_terminar"}]', true,
   'El repertorio lo elegimos en oración y discernimiento, pensando en tu evento. Si hay canciones que te gustaría escuchar, escríbelas aquí; las tomamos en cuenta.');

insert into tarifas (id, ministerio_id, nombre, filas) values
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'Concierto de un día',
   '[{"personas": 8, "por_persona": 800000}, {"personas": 10, "por_persona": 680000}, {"personas": 13, "por_persona": 500000}]');

insert into clausulas_contrato (id, ministerio_id, titulo, texto, aplica) values
  ('c2000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'Hospedaje',
   '{cliente} cubre el hospedaje del equipo del ministerio para el evento del {fecha} en {lugar}.', '{hospedaje_organizador}'),
  ('c2000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'Repertorio de la misa',
   'El repertorio de la misa se acuerda con quien preside, respetando la liturgia.', '{misa}');

-- Un evento tentativo que nació de una contratación contestada, con su rider y una versión emitida con horarios.
insert into eventos (id, ministerio_id, ref_riders, nombre, lugar, fecha, estado) values
  ('e0000000-0000-0000-0000-0000000000c1', 'aaaaaaaa-0000-0000-0000-000000000000', 'ev_c1', 'Colegio Guadalupe · 2027-05-15',
   'Colegio Guadalupe, Querétaro', '2027-05-15', 'tentativo');
insert into evento_rider (evento_id, datos) values ('e0000000-0000-0000-0000-0000000000c1', '{}');
insert into evento_versiones (evento_id, numero, emitida_en, datos) values
  ('e0000000-0000-0000-0000-0000000000c1', 1, '2027-04-01',
   '{"numero": 1, "evento": {"horarios": {"llegada": "15:00", "montaje": "15:30", "prueba": "16:30", "participacion": "18:00"},
     "contactoDia": {"nombre": "Ana Torres", "telefono": "5553333333"}}}');

insert into contrataciones (id, ministerio_id, evento_id, cliente_nombre, cliente_contacto, solicitud, contestada_en, creada_por) values
  ('c3000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', null, 'Parroquia San José', '5554440000',
   '{}', null, '11111111-1111-1111-1111-111111111111'),
  ('c3000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'e0000000-0000-0000-0000-0000000000c1',
   'Colegio Guadalupe', '5556660000',
   '{"contacto_nombre": "Hna. Lucía", "contacto_cargo": "Directora", "contacto_telefono": "5556660000",
     "en_nombre_de": "Colegio Guadalupe", "tipo_evento": "Graduación", "fecha": "2027-05-15", "fecha_fin": "",
     "lugar": "Colegio Guadalupe", "ciudad": "Querétaro", "misa": "si", "preside": "P. Andrés", "tiempo_total": "3 horas",
     "sonido_lugar": "no_se", "cubre_comidas": "organizador", "cubre_hospedaje": "no_se", "cubre_transporte": "ministerio",
     "asistentes": "400", "algo_mas": ""}',
   '2027-04-01', '11111111-1111-1111-1111-111111111111');
