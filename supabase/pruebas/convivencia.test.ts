// Management va a compartir base con otras apps (ECOSISTEMA.md): sus migraciones no pueden quitarles permisos.
import { PGlite } from '@electric-sql/pglite';
import { expect, test } from 'vitest';
import { filas, migraciones, SUPABASE } from './pglite';

test('las migraciones no tocan los permisos de otra app en la misma base', async () => {
  const db = new PGlite();
  await db.exec(SUPABASE);
  // Otra app que ya estaba (como Cifrados, con sus tablas cif_*): tabla, secuencia y función con los permisos de fábrica.
  await db.exec(`
    create table otra_app (id serial primary key, nombre text);
    create function otra_app_fn() returns int language sql as $$ select 1 $$;
  `);
  for (const sql of migraciones()) await db.exec(sql);

  const [p] = await filas<Record<string, boolean>>(
    db,
    `select has_table_privilege('anon', 'otra_app', 'select') as anon_lee,
            has_table_privilege('authenticated', 'otra_app', 'insert') as auth_escribe,
            has_sequence_privilege('authenticated', 'otra_app_id_seq', 'usage') as auth_secuencia,
            has_function_privilege('anon', 'otra_app_fn()', 'execute') as anon_ejecuta,
            has_function_privilege('authenticated', 'otra_app_fn()', 'execute') as auth_ejecuta`,
  );
  expect(p).toEqual({ anon_lee: true, auth_escribe: true, auth_secuencia: true, anon_ejecuta: true, auth_ejecuta: true });
});

test('anon no puede ejecutar ninguna función de Management ni leer sus tablas', async () => {
  const db = new PGlite();
  await db.exec(SUPABASE);
  for (const sql of migraciones()) await db.exec(sql);

  const funciones = await filas<{ f: string }>(
    db,
    `select p.oid::regprocedure::text as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')`,
  );
  expect(funciones.map((x) => x.f)).toEqual([]);

  const tablas = await filas<{ t: string }>(
    db,
    `select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'v') and has_table_privilege('anon', c.oid, 'select')`,
  );
  expect(tablas.map((x) => x.t)).toEqual([]);
});
