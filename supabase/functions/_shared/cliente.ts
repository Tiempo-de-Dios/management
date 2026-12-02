// Función pública `cliente` (plan de la contratación, punto 6): el link del cliente. Sin cuenta; la llave es la única entrada.
//   GET  ?t=<id>.<llave>                                   → cliente_abrir
//   POST { t, accion: 'guardar', solicitud, intenciones, acepta }
//   POST { t, accion: 'enviar' }
//   POST { t, accion: 'aceptar_cotizacion', numero, huella }
//   POST { t, accion: 'firmar', numero, huella, nombre, en_nombre_de, trazo, dispositivo }
import { cors, json, type Entorno } from './db.ts';
import { compara, DIAS_LINK_CLIENTE, huella, leerToken, llaveCliente, vigente } from './llaves.ts';

const NO_SIRVE = { error: 'link_no_sirve' } as const;
const NO_VALIDA = { error: 'peticion_no_valida' } as const;
const TEXTO = 2000;

interface Fila {
  link_generacion: number;
  cerrada: boolean;
  cancelado: boolean;
  fecha: string | null;
  fecha_fin: string | null;
}

/** Revisa la llave y la caducidad. Regresa la contratación, o null si el link no sirve. */
async function resolver(env: Entorno, t: string | null): Promise<(Fila & { id: string }) | null> {
  const tok = leerToken(t);
  if (!tok) return null;
  // Sin filtrar eventos borrados (a diferencia de link.ts): un evento borrado se ve como cancelado (R12).
  const [c] = await env.db.query<Fila>(
    `select c.link_generacion, c.cerrada_en is not null cerrada,
            (e.borrado_en is not null or e.estado = 'cancelado') is true cancelado,
            coalesce(e.fecha::text, c.solicitud->>'fecha') fecha,
            case when e.id is null then c.solicitud->>'fecha_fin' else e.fecha_fin::text end fecha_fin
       from contrataciones c left join eventos e on e.id = c.evento_id where c.id = $1`,
    [tok.id],
  );
  if (!c || !compara(tok.llave, await llaveCliente(env.secreto, tok.id, c.link_generacion))) return null;
  if (!vigente(c.fecha, c.fecha_fin, env.hoy(), DIAS_LINK_CLIENTE)) return null;
  return { ...c, id: tok.id };
}

const texto = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const entero = (v: unknown) => Number.isInteger(v) && (v as number) > 0;

/** Lista de líneas de puntos [x, y] entre 0 y 1; al menos 2 puntos, máximo 3,000, y 20 KB o menos. */
function trazoValido(v: unknown): boolean {
  if (!Array.isArray(v) || JSON.stringify(v).length > 20_000) return false;
  let n = 0;
  for (const linea of v) {
    if (!Array.isArray(linea)) return false;
    for (const p of linea) {
      if (!Array.isArray(p) || p.length !== 2 || !p.every((x) => typeof x === 'number' && x >= 0 && x <= 1)) return false;
      n++;
    }
  }
  return n >= 2 && n <= 3000;
}

function solicitudValida(v: unknown): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const vals = Object.values(v);
  return vals.length <= 20 && vals.every((x) => texto(x, TEXTO));
}

async function llamar(env: Entorno, sql: string, params: unknown[]) {
  const [r] = await env.db.query<{ r: unknown }>(`select ${sql} r`, params);
  return r.r;
}

export async function manejarCliente(req: Request, env: Entorno): Promise<Response> {
  const u = env.urlManagement;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(u) });

  if (req.method === 'GET') {
    const c = await resolver(env, new URL(req.url).searchParams.get('t'));
    if (!c || (c.cerrada && !c.cancelado)) return json(NO_SIRVE, u);
    return json(await llamar(env, 'cliente_abrir($1)', [c.id]), u);
  }

  if (req.method !== 'POST') return json({ error: 'metodo_no_permitido' }, u, 405);

  let b: Record<string, unknown>;
  try {
    b = await req.json();
    if (!b || typeof b !== 'object' || Array.isArray(b)) throw 0;
  } catch {
    return json(NO_VALIDA, u, 400);
  }

  // Lo que llega se revisa antes de tocar la base.
  const accion = b.accion;
  if (accion === 'guardar') {
    if (!solicitudValida(b.solicitud)) return json(NO_VALIDA, u, 400);
    if (b.intenciones != null && !texto(b.intenciones, TEXTO)) return json(NO_VALIDA, u, 400);
    if (b.acepta != null && typeof b.acepta !== 'boolean') return json(NO_VALIDA, u, 400);
  } else if (accion === 'aceptar_cotizacion') {
    if (!entero(b.numero) || !texto(b.huella, 100)) return json(NO_VALIDA, u, 400);
  } else if (accion === 'firmar') {
    if (!entero(b.numero) || !texto(b.huella, 100)) return json(NO_VALIDA, u, 400);
    const nombre = typeof b.nombre === 'string' ? b.nombre.trim() : '';
    const en = typeof b.en_nombre_de === 'string' ? b.en_nombre_de.trim() : '';
    if (!nombre || nombre.length > 120 || !en || en.length > 200) return json(NO_VALIDA, u, 400);
    if (!trazoValido(b.trazo) || !texto(b.dispositivo, 100) || !b.dispositivo) return json(NO_VALIDA, u, 400);
  } else if (accion !== 'enviar') {
    return json(NO_VALIDA, u, 400);
  }

  const c = await resolver(env, typeof b.t === 'string' ? b.t : null);
  if (!c) return json(NO_SIRVE, u);
  if (c.cancelado) return json({ error: 'evento_cancelado' }, u);
  if (c.cerrada) return json(NO_SIRVE, u);

  if (accion === 'guardar')
    return json(await llamar(env, 'cliente_guardar($1, $2, $3, $4)', [c.id, b.solicitud, b.intenciones ?? null, b.acepta ?? null]), u);
  if (accion === 'enviar') return json(await llamar(env, 'cliente_enviar($1)', [c.id]), u);
  if (accion === 'aceptar_cotizacion')
    return json(await llamar(env, 'cliente_aceptar_cotizacion($1, $2, $3)', [c.id, b.numero, b.huella]), u);
  const firma = {
    nombre: (b.nombre as string).trim(),
    en_nombre_de: (b.en_nombre_de as string).trim(),
    trazo: b.trazo,
    dispositivo: await huella(b.dispositivo as string),
  };
  return json(await llamar(env, 'cliente_firmar($1, $2, $3, $4)', [c.id, b.numero, b.huella, firma]), u);
}
