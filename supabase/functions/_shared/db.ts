// Cómo hablan las funciones con la base. En Supabase: driver `postgres` con SUPABASE_DB_URL (functions/_deno/db-postgres.ts).
// En las pruebas: PGlite (dbPglite). Las funciones siempre entran como dueño: las reglas de quién puede las revisan ellas.

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

/** Para pruebas: envuelve una base PGlite (o cualquier cosa con `query(sql, params) → { rows }`). */
export function dbPglite(base: { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }): Db {
  return {
    async query<T>(sql: string, params: unknown[] = []) {
      return (await base.query(sql, params)).rows as T[];
    },
  };
}

/** Lo que cada función necesita de afuera. Se inyecta para poder probarlas sin Supabase. */
export interface Entorno {
  db: Db;
  secreto: string; // LINK_SECRETO
  urlManagement: string; // URL_MANAGEMENT, sin "/" al final
  hoy: () => string; // AAAA-MM-DD
}

export function cors(urlManagement: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': urlManagement,
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
  };
}

export function json(cuerpo: unknown, urlManagement: string, estado = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json', ...cors(urlManagement) },
  });
}

/** El token de sesión que manda la app (`Authorization: Bearer …`). */
export function tokenDe(req: Request): string | null {
  const a = req.headers.get('Authorization') ?? '';
  return a.startsWith('Bearer ') ? a.slice(7) : null;
}
