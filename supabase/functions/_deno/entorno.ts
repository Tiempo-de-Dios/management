// Solo para Supabase (Deno). Arma el Entorno y el Auth reales a partir de las variables de la función.
// No se prueba en Node: lo que hay aquí es conexión, no lógica (la lógica vive en _shared y tiene pruebas).
import postgres from 'https://deno.land/x/postgresjs@v3.4.4/mod.js';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import type { Db, Entorno } from '../_shared/db.ts';
import type { Auth } from '../_shared/lider.ts';

const falta = (k: string) => {
  throw new Error(`Falta la variable ${k}`);
};
const v = (k: string) => Deno.env.get(k) ?? falta(k);

const sql = postgres(v('SUPABASE_DB_URL'), { prepare: false, max: 3 });
const db: Db = {
  async query<T>(texto: string, params: unknown[] = []) {
    return (await sql.unsafe(texto, params as never[])) as unknown as T[];
  },
};

export const entorno: Entorno = {
  db,
  secreto: v('LINK_SECRETO'),
  urlManagement: v('URL_MANAGEMENT').replace(/\/+$/, ''),
  hoy: () => new Date().toISOString().slice(0, 10),
};

const admin = createClient(v('SUPABASE_URL'), v('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

export const auth: Auth = {
  async usuarioDe(token) {
    const { data, error } = await admin.auth.getUser(token);
    return error ? null : (data.user?.id ?? null);
  },
  async buscarOInvitar(correo) {
    const [ya] = await db.query<{ id: string }>('select id from auth.users where lower(email) = $1', [correo]);
    if (ya) return ya.id;
    const { data, error } = await admin.auth.admin.inviteUserByEmail(correo, { redirectTo: entorno.urlManagement });
    if (error || !data.user) throw new Error(`No se pudo invitar: ${error?.message ?? 'sin usuario'}`);
    return data.user.id;
  },
};
