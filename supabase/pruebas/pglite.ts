// Base de prueba que imita lo que Supabase trae de fábrica, sin Docker (decisión del autor: probar con PGlite).
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const AQUI = new URL('.', import.meta.url).pathname;
const MIGRACIONES = join(AQUI, '..', 'migrations');

export const SUPABASE = readFileSync(join(AQUI, '..', 'local', 'supabase-local.sql'), 'utf8');

export type Base = PGlite;

export function migraciones(): string[] {
  return readdirSync(MIGRACIONES)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(join(MIGRACIONES, f), 'utf8'));
}

/** Base nueva con las migraciones aplicadas; con `semilla`, también `seed.sql`; con `contratacion`, también `seed-contratacion.sql`. */
export async function nuevaBase(semilla = false, contratacion = false): Promise<Base> {
  const db = new PGlite();
  await db.exec(SUPABASE);
  for (const sql of migraciones()) await db.exec(sql);
  if (semilla) await db.exec(readFileSync(join(AQUI, '..', 'seed.sql'), 'utf8'));
  if (contratacion) await db.exec(readFileSync(join(AQUI, '..', 'seed-contratacion.sql'), 'utf8'));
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
