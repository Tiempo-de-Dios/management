// Función pública `link` (plan, archivo 11): la página del músico. Sin cuenta; la llave del link es la única entrada.
//   GET  ?t=<id>.<llave>&tipo=grupo|personal                         → abre (no escribe nada)
//   GET  ?t=…&tipo=…&membresia=<id>&dispositivo=<id>                 → "mi invitación" (estado y "contestó otro", nunca la nota)
//   POST { t, tipo, membresiaId, respuesta: 'voy'|'no_puedo', nota, dispositivo, noEsYo } → contesta
import { cors, json, type Entorno } from './db.ts';
import { compara, huella, leerToken, llaveGrupo, llavePersonal, vigente } from './llaves.ts';

type Tipo = 'grupo' | 'personal';
interface Destino {
  eventoId: string;
  invitacionId: string | null;
  membresiaPersonal: string | null;
}
const NO_SIRVE = { error: 'link_no_sirve' } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Revisa la llave contra la generación vigente y la caducidad. Regresa a qué evento (e invitación) apunta, o null. */
async function resolver(env: Entorno, tipo: Tipo, t: string | null): Promise<Destino | null> {
  const tok = leerToken(t);
  if (!tok) return null;
  if (tipo === 'grupo') {
    const [ev] = await env.db.query<{ link_generacion: number; fecha: string | null; fecha_fin: string | null }>(
      `select link_generacion, fecha::text, fecha_fin::text from eventos where id = $1 and borrado_en is null`,
      [tok.id],
    );
    if (!ev || !compara(tok.llave, await llaveGrupo(env.secreto, tok.id, ev.link_generacion))) return null;
    if (!vigente(ev.fecha, ev.fecha_fin, env.hoy())) return null;
    return { eventoId: tok.id, invitacionId: null, membresiaPersonal: null };
  }
  const [inv] = await env.db.query<{
    evento_id: string;
    membresia_id: string;
    personal_generacion: number | null;
    fecha: string | null;
    fecha_fin: string | null;
  }>(
    `select i.evento_id, i.membresia_id, i.personal_generacion, e.fecha::text, e.fecha_fin::text
       from invitaciones i join eventos e on e.id = i.evento_id and e.borrado_en is null where i.id = $1`,
    [tok.id],
  );
  if (!inv || inv.personal_generacion == null) return null;
  if (!compara(tok.llave, await llavePersonal(env.secreto, tok.id, inv.personal_generacion))) return null;
  if (!vigente(inv.fecha, inv.fecha_fin, env.hoy())) return null;
  return { eventoId: inv.evento_id, invitacionId: tok.id, membresiaPersonal: inv.membresia_id };
}

const tipoDe = (v: unknown): Tipo | null => (v === 'grupo' || v === 'personal' ? v : null);

export async function manejarLink(req: Request, env: Entorno): Promise<Response> {
  const u = env.urlManagement;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(u) });

  if (req.method === 'GET') {
    const q = new URL(req.url).searchParams;
    const tipo = tipoDe(q.get('tipo'));
    if (!tipo) return json({ error: 'peticion_no_valida' }, u, 400);
    const d = await resolver(env, tipo, q.get('t'));
    if (!d) return json(NO_SIRVE, u);

    const membresia = q.get('membresia');
    if (membresia) {
      const disp = q.get('dispositivo') ?? '';
      if (!UUID.test(membresia)) return json({ error: 'peticion_no_valida' }, u, 400);
      const [r] = await env.db.query<{ r: unknown }>('select link_mi_invitacion($1, $2, $3, $4) r', [
        d.eventoId,
        membresia,
        await huella(disp),
        d.membresiaPersonal === membresia,
      ]);
      return json(r.r, u);
    }
    const [r] = await env.db.query<{ r: unknown }>('select link_abrir($1, $2) r', [d.eventoId, d.invitacionId]);
    return json(r.r, u);
  }

  if (req.method === 'POST') {
    let b: Record<string, unknown>;
    try {
      b = await req.json();
    } catch {
      return json({ error: 'peticion_no_valida' }, u, 400);
    }
    const tipo = tipoDe(b.tipo);
    const membresiaId = typeof b.membresiaId === 'string' ? b.membresiaId : '';
    const respuesta = b.respuesta === 'voy' || b.respuesta === 'no_puedo' ? b.respuesta : null;
    const dispositivo = typeof b.dispositivo === 'string' ? b.dispositivo.slice(0, 100) : '';
    const nota = typeof b.nota === 'string' ? b.nota.slice(0, 500) : '';
    if (!tipo || !respuesta || !UUID.test(membresiaId) || !dispositivo)
      return json({ error: 'peticion_no_valida' }, u, 400);

    const d = await resolver(env, tipo, typeof b.t === 'string' ? b.t : null);
    if (!d) return json(NO_SIRVE, u);
    // Con el link personal solo contesta la persona de esa invitación.
    if (tipo === 'personal' && membresiaId !== d.membresiaPersonal) return json(NO_SIRVE, u);

    const [r] = await env.db.query<{ r: unknown }>('select contestar_link($1, $2, $3, $4, $5, $6, $7) r', [
      d.eventoId,
      membresiaId,
      respuesta,
      nota,
      await huella(dispositivo),
      b.noEsYo === true,
      tipo,
    ]);
    return json(r.r, u);
  }

  return json({ error: 'metodo_no_permitido' }, u, 405);
}
