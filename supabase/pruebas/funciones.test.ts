// Archivo 14 del plan: las funciones del servidor (link, link-lider, coordinadores) sobre PGlite, sin Supabase.
import { beforeEach, describe, expect, test } from 'vitest';
import { dbPglite, type Entorno } from '../functions/_shared/db.ts';
import { manejarCoordinadores, manejarLinkLider, type Auth } from '../functions/_shared/lider.ts';
import { manejarLink } from '../functions/_shared/link.ts';
import { compara, leerToken, vigente } from '../functions/_shared/llaves.ts';
import { filas, nuevaBase, type Base } from './pglite';

const LIDER_A = '11111111-1111-1111-1111-111111111111';
const COORD_A = '22222222-2222-2222-2222-222222222222';
const LIDER_B = '33333333-3333-3333-3333-333333333333';
const MIN_A = 'aaaaaaaa-0000-0000-0000-000000000000';
const EV_A1 = 'e0000000-0000-0000-0000-00000000000a';
const JUAN = 'a0000000-0000-0000-0000-000000000001';
const LUIS = 'a0000000-0000-0000-0000-000000000005';
const APP = 'https://app.prueba.test';

let db: Base;
let env: Entorno;
let hoy: string;
const sesiones: Record<string, string> = { 'tok-a': LIDER_A, 'tok-coord': COORD_A, 'tok-b': LIDER_B };
const auth: Auth = {
  usuarioDe: async (t) => sesiones[t] ?? null,
  async buscarOInvitar(correo) {
    const [ya] = await filas<{ id: string }>(db, 'select id from auth.users where lower(email) = $1', [correo]);
    if (ya) return ya.id;
    const [n] = await filas<{ id: string }>(db, 'insert into auth.users (id, email) values (gen_random_uuid(), $1) returning id', [
      correo,
    ]);
    return n.id;
  },
};

beforeEach(async () => {
  db = await nuevaBase(true); // las funciones entran como dueño de la base
  hoy = '2027-02-10';
  env = { db: dbPglite(db), secreto: 'secreto-de-prueba', urlManagement: APP, hoy: () => hoy };
});

const post = (url: string, cuerpo: unknown, token?: string) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(cuerpo),
  });
const lider = async (cuerpo: unknown, token = 'tok-a') => {
  const r = await manejarLinkLider(post('https://f/link-lider', cuerpo, token), env, auth);
  return { status: r.status, body: await r.json() };
};
const coord = async (cuerpo: unknown, token = 'tok-a') => {
  const r = await manejarCoordinadores(post('https://f/coordinadores', cuerpo, token), env, auth);
  return { status: r.status, body: await r.json() };
};
/** El token (`<id>.<llave>`) que va después de `#/r/` o `#/p/` en el link. */
const tokenDeUrl = (url: string) => url.split(/#\/[rp]\//)[1];
const abrir = async (t: string, tipo = 'grupo', extra = '') =>
  (await manejarLink(new Request(`https://f/link?t=${encodeURIComponent(t)}&tipo=${tipo}${extra}`), env)).json();
const contestar = async (cuerpo: Record<string, unknown>) =>
  (await manejarLink(post('https://f/link', { tipo: 'grupo', respuesta: 'voy', dispositivo: 'disp-1', ...cuerpo }), env)).json();
const estado = async (mem: string) =>
  (await filas<{ estado: string }>(db, 'select estado from invitaciones where evento_id = $1 and membresia_id = $2', [EV_A1, mem]))[0]
    .estado;

describe('llaves', () => {
  test('leerToken y compara', () => {
    expect(leerToken(null)).toBeNull();
    expect(leerToken('no-es-token')).toBeNull();
    expect(leerToken(`${EV_A1}.corta`)).toBeNull();
    expect(compara('abc', 'abc')).toBe(true);
    expect(compara('abc', 'abd')).toBe(false);
  });

  test('caduca 2 días después del fin; sin fecha no caduca', () => {
    expect(vigente('2027-02-13', '2027-02-14', '2027-02-16')).toBe(true);
    expect(vigente('2027-02-13', '2027-02-14', '2027-02-17')).toBe(false);
    expect(vigente('2027-02-13', null, '2027-02-15')).toBe(true);
    expect(vigente(null, null, '2030-01-01')).toBe(true);
  });
});

describe('link del grupo', () => {
  test('ver dos veces da el mismo link, y abrirlo no escribe nada', async () => {
    const a = await lider({ accion: 'ver', eventoId: EV_A1 });
    const b = await lider({ accion: 'ver', eventoId: EV_A1 });
    expect(a.body.url).toBe(b.body.url);
    expect(a.body.url.startsWith(`${APP}/#/r/${EV_A1}.`)).toBe(true);
    const h = (await filas(db, 'select * from historial_invitacion')).length;
    const r = await abrir(tokenDeUrl(a.body.url));
    expect(r.comitiva.length).toBe(4);
    expect(r.ministerio.id).toBe(MIN_A);
    expect((await filas(db, 'select * from historial_invitacion')).length).toBe(h);
  });

  test('una llave inventada, con un carácter cambiado o de una generación anterior no sirve', async () => {
    const t = tokenDeUrl((await lider({ accion: 'ver', eventoId: EV_A1 })).body.url);
    expect(await abrir(`${EV_A1}.AAAAAAAAAAAAAAAAAAAAAA`)).toEqual({ error: 'link_no_sirve' });
    const cambiado = t.slice(0, -1) + (t.endsWith('A') ? 'B' : 'A');
    expect(await abrir(cambiado)).toEqual({ error: 'link_no_sirve' });
    const nuevo = await lider({ accion: 'nuevo', eventoId: EV_A1 });
    expect(await abrir(t)).toEqual({ error: 'link_no_sirve' });
    expect((await abrir(tokenDeUrl(nuevo.body.url))).comitiva).toBeDefined();
    expect(await abrir(t, 'personal')).toEqual({ error: 'link_no_sirve' }); // un link de grupo no sirve como personal
  });

  test('sirve 2 días después del fin y al tercero ya no', async () => {
    const t = tokenDeUrl((await lider({ accion: 'ver', eventoId: EV_A1 })).body.url);
    hoy = '2027-02-16';
    expect((await abrir(t)).comitiva).toBeDefined();
    hoy = '2027-02-17';
    expect(await abrir(t)).toEqual({ error: 'link_no_sirve' });
  });

  test('contestar por el link deja confirmó y "mi invitación" solo sale en el navegador ligado', async () => {
    const t = tokenDeUrl((await lider({ accion: 'ver', eventoId: EV_A1 })).body.url);
    expect(await contestar({ t, membresiaId: LUIS, nota: 'llego a las 6' })).toEqual({ ok: true });
    expect(await estado(LUIS)).toBe('confirmo');
    expect(await abrir(t, 'grupo', `&membresia=${LUIS}&dispositivo=otro`)).toEqual({});
    expect(await abrir(t, 'grupo', `&membresia=${LUIS}&dispositivo=disp-1`)).toEqual({ estado: 'confirmo', contestoOtro: false });
    // El servidor guarda solo la huella del navegador, nunca el id tal cual.
    expect(JSON.stringify(await filas(db, 'select * from dispositivos'))).not.toContain('disp-1');
  });

  test('peticiones mal hechas y otros métodos', async () => {
    const t = tokenDeUrl((await lider({ accion: 'ver', eventoId: EV_A1 })).body.url);
    expect((await manejarLink(post('https://f/link', { t, tipo: 'grupo', membresiaId: LUIS }), env)).status).toBe(400);
    expect((await manejarLink(new Request('https://f/link?t=x'), env)).status).toBe(400);
    expect((await manejarLink(new Request('https://f/link', { method: 'DELETE' }), env)).status).toBe(405);
    const pre = await manejarLink(new Request('https://f/link', { method: 'OPTIONS' }), env);
    expect(pre.status).toBe(204);
    expect(pre.headers.get('Access-Control-Allow-Origin')).toBe(APP);
  });
});

describe('link personal', () => {
  const invDe = async (mem: string) =>
    (await filas<{ id: string }>(db, 'select id from invitaciones where evento_id = $1 and membresia_id = $2', [EV_A1, mem]))[0].id;

  test('sacar link nuevo del grupo no toca los personales; personal-nuevo no toca el del grupo', async () => {
    const inv = await invDe(LUIS);
    const p1 = tokenDeUrl((await lider({ accion: 'personal', invitacionId: inv })).body.url);
    const g1 = tokenDeUrl((await lider({ accion: 'ver', eventoId: EV_A1 })).body.url);
    await lider({ accion: 'nuevo', eventoId: EV_A1 });
    expect((await abrir(p1, 'personal')).elegido).toBe(LUIS);
    const g2 = tokenDeUrl((await lider({ accion: 'ver', eventoId: EV_A1 })).body.url);
    const p2 = tokenDeUrl((await lider({ accion: 'personal-nuevo', invitacionId: inv })).body.url);
    expect(await abrir(p1, 'personal')).toEqual({ error: 'link_no_sirve' });
    expect((await abrir(p2, 'personal')).elegido).toBe(LUIS);
    expect((await abrir(g2)).comitiva).toBeDefined();
    expect(await abrir(g1)).toEqual({ error: 'link_no_sirve' });
  });

  test('con el link personal solo contesta esa persona, y ve su respuesta sin la nota', async () => {
    const t = tokenDeUrl((await lider({ accion: 'personal', invitacionId: await invDe(LUIS) })).body.url);
    expect(await contestar({ t, tipo: 'personal', membresiaId: JUAN })).toEqual({ error: 'link_no_sirve' });
    expect(await contestar({ t, tipo: 'personal', membresiaId: LUIS, respuesta: 'no_puedo', nota: 'estoy enfermo' })).toEqual({
      ok: true,
    });
    const mia = await abrir(t, 'personal', `&membresia=${LUIS}&dispositivo=cualquiera`);
    expect(mia).toEqual({ estado: 'declino', contestoOtro: false });
  });

  test('un link personal que nunca se sacó no sirve', async () => {
    expect(await abrir(`${await invDe(LUIS)}.AAAAAAAAAAAAAAAAAAAAAA`, 'personal')).toEqual({ error: 'link_no_sirve' });
  });
});

describe('quién puede pedir links', () => {
  test('sin sesión, de otro ministerio o con datos malos', async () => {
    expect((await lider({ accion: 'ver', eventoId: EV_A1 }, 'tok-falso')).status).toBe(401);
    expect((await lider({ accion: 'ver', eventoId: EV_A1 }, 'tok-b')).status).toBe(403);
    expect((await lider({ accion: 'ver', eventoId: 'x' })).status).toBe(400);
    expect((await lider({ accion: 'otra' })).status).toBe(400);
    expect((await lider({ accion: 'ver', eventoId: EV_A1 }, 'tok-coord')).status).toBe(200); // la coordinadora sí
  });
});

describe('coordinadores', () => {
  test('invitar a un correo nuevo y a uno existente', async () => {
    const n = await coord({ accion: 'invitar', ministerioId: MIN_A, correo: 'Nueva@Prueba.test' });
    expect(n.body.ok).toBe(true);
    const e = await coord({ accion: 'invitar', ministerioId: MIN_A, correo: 'lider-b@prueba.test' });
    expect(e.body.userId).toBe(LIDER_B);
    const roles = await filas<{ user_id: string; rol: string }>(db, 'select user_id, rol from cuentas_ministerio where ministerio_id = $1', [
      MIN_A,
    ]);
    expect(roles.filter((r) => r.rol === 'coordinador').map((r) => r.user_id)).toEqual(
      expect.arrayContaining([COORD_A, LIDER_B, n.body.userId]),
    );
    expect((await coord({ accion: 'invitar', ministerioId: MIN_A, correo: 'no-es-correo' })).status).toBe(400);
  });

  test('una coordinadora no puede invitar', async () => {
    expect((await coord({ accion: 'invitar', ministerioId: MIN_A, correo: 'x@prueba.test' }, 'tok-coord')).status).toBe(403);
  });

  test('quitar no borra la cuenta y no quita al líder', async () => {
    await coord({ accion: 'quitar', ministerioId: MIN_A, userId: COORD_A });
    expect(await filas(db, 'select * from cuentas_ministerio where user_id = $1', [COORD_A])).toEqual([]);
    expect((await filas(db, 'select * from auth.users where id = $1', [COORD_A])).length).toBe(1);
    await coord({ accion: 'quitar', ministerioId: MIN_A, userId: LIDER_A });
    expect((await filas(db, `select * from cuentas_ministerio where user_id = $1 and rol = 'lider'`, [LIDER_A])).length).toBe(1);
  });
});
