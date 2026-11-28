// Base de prueba que imita lo que Supabase trae de fábrica, sin Docker (decisión del autor: probar con PGlite).
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const AQUI = new URL('.', import.meta.url).pathname;
const MIGRACIONES = join(AQUI, '..', 'migrations');

// Lo que Supabase ya tiene antes de nuestras migraciones: roles, esquema auth y permisos de entrada.
// Supabase da TODOS los permisos de las tablas nuevas a anon y authenticated; por eso 0002 los quita.
const SUPABASE = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (
  id uuid primary key,
  email text unique,
  created_at timestamptz not null default now(),
  raw_user_meta_data jsonb not null default '{}'
);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

export type Base = PGlite;

export function migraciones(): string[] {
  return readdirSync(MIGRACIONES)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(join(MIGRACIONES, f), 'utf8'));
}

/** Base nueva con las migraciones aplicadas; con `semilla`, también `seed.sql`. */
export async function nuevaBase(semilla = false): Promise<Base> {
  const db = new PGlite();
  await db.exec(SUPABASE);
  for (const sql of migraciones()) await db.exec(sql);
  if (semilla) await db.exec(readFileSync(join(AQUI, '..', 'seed.sql'), 'utf8'));
  return db;
}

/** Cambia quién hace las consultas: un usuario con sesión, `anon`, `service_role` o el dueño (sin argumento). */
export async function como(db: Base, quien?: string | 'anon' | 'service_role'): Promise<void> {
  await db.exec('reset role');
  if (!quien) {
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
    return;
  }
  if (quien === 'anon' || quien === 'service_role') {
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
    await db.exec(`set role ${quien}`);
    return;
  }
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [quien]);
  await db.exec('set role authenticated');
}

/** Atajo: una consulta y sus filas. */
export async function filas<T = Record<string, unknown>>(db: Base, sql: string, params: unknown[] = []): Promise<T[]> {
  return (await db.query<T>(sql, params)).rows;
}

/** Una consulta que debe fallar; regresa el mensaje del error. */
export async function falla(db: Base, sql: string, params: unknown[] = []): Promise<string> {
  try {
    await db.query(sql, params);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error(`Se esperaba que fallara: ${sql}`);
}
