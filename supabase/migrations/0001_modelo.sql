-- 0001 · Tablas del modelo (diseño: docs/designs/organizacion-ministerio.md, "El modelo de datos").
-- Sin permisos todavía: los pone 0002.


create table ministerios (
  id uuid primary key default gen_random_uuid(),
  ref_riders text not null,            -- el id que Riders usa para el ministerio
  creado_por uuid not null,            -- usuario que lo creó o lo subió
  nombre text not null default '',
  contacto text not null default '',
  descripcion text not null default '',
  alcance text not null default '',
  marca jsonb,
  archivado boolean not null default false,
  datos jsonb not null default '{}',   -- el resto del Ministerio de Riders, tal cual
  version int not null default 1,
  unique (creado_por, ref_riders)
);

create table personas (
  id uuid primary key default gen_random_uuid()
);

create table cuentas_ministerio (
  user_id uuid not null,
  ministerio_id uuid not null references ministerios on delete cascade,
  rol text not null check (rol in ('lider', 'coordinador')),
  primary key (user_id, ministerio_id)
);

create table eventos (
  id uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references ministerios on delete cascade,
  ref_riders text not null,
  nombre text not null default '',
  lugar text not null default '',
  lugar_maps_url text,
  fecha date,
  fecha_fin date,
  hora_llegada time,
  estado text not null default 'confirmado' check (estado in ('tentativo', 'confirmado', 'cancelado')),
  notas text not null default '',
  notas_internas text not null default '',
  archivado boolean not null default false,
  orden int not null default 0,
  borrado_en timestamptz,
  link_generacion int not null default 1,
  enviado_al_grupo_en timestamptz,
  cambio_anterior jsonb,
  fecha_por_revisar boolean not null default false,
  version int not null default 1,
  unique (ministerio_id, ref_riders)
);

create table membresias (
  id uuid primary key default gen_random_uuid(),
  persona_id uuid not null references personas,
  ministerio_id uuid not null references ministerios on delete cascade,
  tipo text not null check (tipo in ('musico', 'equipo')),
  ref_riders text not null,
  nombre_mostrar text not null default '',
  instrumento_funcion text not null default '',
  contacto text,
  orden int not null default 0,
  ficha jsonb not null default '{}',
  solo_evento_id uuid references eventos on delete cascade,
  borrado_en timestamptz,
  version int not null default 1,
  unique (ministerio_id, ref_riders)
);

create table evento_rider (
  evento_id uuid primary key references eventos on delete cascade,
  datos jsonb not null default '{}',   -- el Evento de Riders completo, sin `versiones`
  version int not null default 1
);

create table evento_versiones (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references eventos on delete cascade,
  numero int not null,
  emitida_en timestamptz,
  datos jsonb not null,                -- la VersionEmitida completa, tal cual
  unique (evento_id, numero)
);

create table puestos (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references eventos on delete cascade,
  instrumento_funcion text not null,
  cantidad int not null default 1 check (cantidad > 0)
);

create table pendientes (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references eventos on delete cascade,
  texto text not null,
  hecho boolean not null default false,
  a_cargo uuid references membresias on delete set null
);

create table invitaciones (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references eventos on delete cascade,
  membresia_id uuid not null references membresias on delete cascade,
  estado text not null default 'sin_contestar'
    check (estado in ('sin_contestar', 'confirmo', 'declino', 'por_reconfirmar', 'retirada')),
  nota text,
  personal_generacion int,
  confirmado_fecha date,
  confirmado_fecha_fin date,
  confirmado_lugar text,
  confirmado_llegada time,
  contesto_otro boolean not null default false,
  ultimo_canal text not null default 'lider' check (ultimo_canal in ('grupo', 'personal', 'lider', 'sistema')),
  actualizado_en timestamptz not null default now(),
  unique (evento_id, membresia_id)
);

create table historial_invitacion (
  id bigserial primary key,
  invitacion_id uuid not null references invitaciones on delete cascade,
  estado text not null,
  canal text not null,
  contesto_otro boolean not null,
  en timestamptz not null default now()
);

create table dispositivos (
  ministerio_id uuid not null references ministerios on delete cascade,
  huella_dispositivo text not null,
  membresia_id uuid not null references membresias on delete cascade,
  en timestamptz not null default now(),
  primary key (ministerio_id, huella_dispositivo)
);

create index on eventos (ministerio_id);
create index on membresias (ministerio_id);
create index on cuentas_ministerio (ministerio_id);
create index on evento_versiones (evento_id);
create index on puestos (evento_id);
create index on pendientes (evento_id);
create index on invitaciones (evento_id);
create index on invitaciones (membresia_id);
create index on historial_invitacion (invitacion_id);
