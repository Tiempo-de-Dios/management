// Funciones con sesión (plan, archivos 12 y 13): `link-lider` y `coordinadores`.
// Entran a la base como dueño, así que aquí se revisa a mano quién es y qué rol tiene.
import { cors, json, tokenDe, type Entorno } from './db.ts';
import { llaveCliente, llaveGrupo, llavePersonal } from './llaves.ts';

/** Lo que estas funciones necesitan de Supabase Auth. Se inyecta para probarlas sin Supabase. */
export interface Auth {
  /** El id del usuario dueño de ese token de sesión, o null si no sirve. */
  usuarioDe(token: string): Promise<string | null>;
  /** Busca la cuenta de ese correo; si no existe, la crea con la invitación por correo (link mágico). */
  buscarOInvitar(correo: string): Promise<string>;
}

type Rol = 'lider' | 'coordinador';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function rolEn(env: Entorno, usuario: string, ministerio: string): Promise<Rol | null> {
  const [r] = await env.db.query<{ rol: Rol }>('select rol from cuentas_ministerio where user_id = $1 and ministerio_id = $2', [
    usuario,
    ministerio,
  ]);
  return r?.rol ?? null;
}

async function leerCuerpo(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json();
    return b && typeof b === 'object' ? b : null;
  } catch {
    return null;
  }
}

/** Abre la petición: método, sesión y cuerpo. Regresa una respuesta de error, o el usuario y el cuerpo. */
async function entrada(req: Request, env: Entorno, auth: Auth) {
  const u = env.urlManagement;
  if (req.method === 'OPTIONS') return { res: new Response(null, { status: 204, headers: cors(u) }) };
  if (req.method !== 'POST') return { res: json({ error: 'metodo_no_permitido' }, u, 405) };
  const token = tokenDe(req);
  const usuario = token ? await auth.usuarioDe(token) : null;
  if (!usuario) return { res: json({ error: 'sin_sesion' }, u, 401) };
  const b = await leerCuerpo(req);
  if (!b) return { res: json({ error: 'peticion_no_valida' }, u, 400) };
  return { usuario, b };
}

// ───────────── link-lider: ver, nuevo, personal, personal-nuevo, cliente, cliente-nuevo ─────────────

export async function manejarLinkLider(req: Request, env: Entorno, auth: Auth): Promise<Response> {
  const u = env.urlManagement;
  const e = await entrada(req, env, auth);
  if ('res' in e) return e.res!;
  const { usuario, b } = e;
  const accion = b.accion;

  if (accion === 'ver' || accion === 'nuevo') {
    const eventoId = String(b.eventoId ?? '');
    if (!UUID.test(eventoId)) return json({ error: 'peticion_no_valida' }, u, 400);
    const [ev] = await env.db.query<{ ministerio_id: string }>(
      'select ministerio_id from eventos where id = $1 and borrado_en is null',
      [eventoId],
    );
    if (!ev || !(await rolEn(env, usuario, ev.ministerio_id))) return json({ error: 'sin_permiso' }, u, 403);
    const [g] = await env.db.query<{ g: number }>(
      accion === 'nuevo'
        ? 'update eventos set link_generacion = link_generacion + 1 where id = $1 returning link_generacion g'
        : 'select link_generacion g from eventos where id = $1',
      [eventoId],
    );
    return json({ url: `${u}/#/r/${eventoId}.${await llaveGrupo(env.secreto, eventoId, g.g)}` }, u);
  }

  if (accion === 'personal' || accion === 'personal-nuevo') {
    const invitacionId = String(b.invitacionId ?? '');
    if (!UUID.test(invitacionId)) return json({ error: 'peticion_no_valida' }, u, 400);
    const [inv] = await env.db.query<{ ministerio_id: string; estado: string }>(
      `select e.ministerio_id, i.estado from invitaciones i join eventos e on e.id = i.evento_id and e.borrado_en is null
        where i.id = $1`,
      [invitacionId],
    );
    if (!inv || !(await rolEn(env, usuario, inv.ministerio_id))) return json({ error: 'sin_permiso' }, u, 403);
    const [g] = await env.db.query<{ g: number }>(
      accion === 'personal-nuevo'
        ? 'update invitaciones set personal_generacion = coalesce(personal_generacion, 0) + 1 where id = $1 returning personal_generacion g'
        : 'update invitaciones set personal_generacion = coalesce(personal_generacion, 1) where id = $1 returning personal_generacion g',
      [invitacionId],
    );
    return json({ url: `${u}/#/p/${invitacionId}.${await llavePersonal(env.secreto, invitacionId, g.g)}` }, u);
  }

  if (accion === 'cliente' || accion === 'cliente-nuevo') {
    const contratacionId = String(b.contratacionId ?? '');
    if (!UUID.test(contratacionId)) return json({ error: 'peticion_no_valida' }, u, 400);
    const [c] = await env.db.query<{ ministerio_id: string; cerrada: boolean }>(
      'select ministerio_id, cerrada_en is not null cerrada from contrataciones where id = $1',
      [contratacionId],
    );
    if (!c || !(await rolEn(env, usuario, c.ministerio_id))) return json({ error: 'sin_permiso' }, u, 403);
    if (c.cerrada) return json({ error: 'cerrada' }, u);
    const [g] = await env.db.query<{ g: number }>(
      accion === 'cliente-nuevo'
        ? 'update contrataciones set link_generacion = link_generacion + 1 where id = $1 returning link_generacion g'
        : 'select link_generacion g from contrataciones where id = $1',
      [contratacionId],
    );
    return json({ url: `${u}/#/c/${contratacionId}.${await llaveCliente(env.secreto, contratacionId, g.g)}` }, u);
  }

  return json({ error: 'peticion_no_valida' }, u, 400);
}

// ───────────── coordinadores: invitar, quitar (solo el líder) ─────────────

export async function manejarCoordinadores(req: Request, env: Entorno, auth: Auth): Promise<Response> {
  const u = env.urlManagement;
  const e = await entrada(req, env, auth);
  if ('res' in e) return e.res!;
  const { usuario, b } = e;
  const ministerioId = String(b.ministerioId ?? '');
  if (!UUID.test(ministerioId)) return json({ error: 'peticion_no_valida' }, u, 400);
  if ((await rolEn(env, usuario, ministerioId)) !== 'lider') return json({ error: 'sin_permiso' }, u, 403);

  if (b.accion === 'invitar') {
    const correo = String(b.correo ?? '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return json({ error: 'correo_no_valido' }, u, 400);
    const nuevo = await auth.buscarOInvitar(correo);
    // Si ya era líder o coordinador de este ministerio, no se toca su rol.
    await env.db.query(
      `insert into cuentas_ministerio (user_id, ministerio_id, rol, correo) values ($1, $2, 'coordinador', $3) on conflict do nothing`,
      [nuevo, ministerioId, correo],
    );
    return json({ ok: true, userId: nuevo }, u);
  }

  if (b.accion === 'quitar') {
    const userId = String(b.userId ?? '');
    if (!UUID.test(userId)) return json({ error: 'peticion_no_valida' }, u, 400);
    // Solo quita coordinadores: la cuenta de la persona no se borra, y el líder no se quita así.
    await env.db.query(`delete from cuentas_ministerio where user_id = $1 and ministerio_id = $2 and rol = 'coordinador'`, [
      userId,
      ministerioId,
    ]);
    return json({ ok: true }, u);
  }

  return json({ error: 'peticion_no_valida' }, u, 400);
}
