// Plan de la contratación, punto 9: la función pública `cliente` y las acciones nuevas de `link-lider`, sobre PGlite.
import { beforeEach, describe, expect, test } from 'vitest';
import { manejarCliente } from '../functions/_shared/cliente.ts';
import { dbPglite, type Entorno } from '../functions/_shared/db.ts';
import { manejarLinkLider, type Auth } from '../functions/_shared/lider.ts';
import { llaveCliente, llaveGrupo } from '../functions/_shared/llaves.ts';
import { como, filas, nuevaBase, type Base } from './pglite';

const LIDER_A = '11111111-1111-1111-1111-111111111111';
const POR_CONTESTAR = 'c3000000-0000-0000-0000-000000000001';
const CONTESTADA = 'c3000000-0000-0000-0000-000000000002';
const EV_C1 = 'e0000000-0000-0000-0000-0000000000c1';
const APP = 'https://app.prueba.test';
const SECRETO = 'secreto-de-prueba';

let db: Base;
let env: Entorno;
let hoy: string;
const auth: Auth = {
  usuarioDe: async (t) => ({ 'tok-a': LIDER_A, 'tok-b': '33333333-3333-3333-3333-333333333333' })[t] ?? null,
  buscarOInvitar: async () => {
    throw new Error('no se usa');
  },
};

beforeEach(async () => {
  db = await nuevaBase(true, true);
  hoy = '2027-04-10';
  env = { db: dbPglite(db), secreto: SECRETO, urlManagement: APP, hoy: () => hoy };
});

type R = Record<string, any>;
const post = (url: string, cuerpo: unknown, token?: string) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
  });
const lider = async (cuerpo: unknown, token = 'tok-a') => {
  const r = await manejarLinkLider(post('https://f/link-lider', cuerpo, token), env, auth);
  return { status: r.status, body: (await r.json()) as R };
};
const linkDe = async (id: string, accion = 'cliente') => (await lider({ accion, contratacionId: id })).body.url.split('#/c/')[1] as string;
const abrir = async (t: string): Promise<R> => (await manejarCliente(new Request(`https://f/cliente?t=${encodeURIComponent(t)}`), env)).json();
const mandar = async (cuerpo: unknown) => {
  const r = await manejarCliente(post('https://f/cliente', cuerpo), env);
  return { status: r.status, body: (await r.json()) as R };
};
const firma = (t: string, numero: number, huella: string, extra: R = {}) =>
  mandar({ t, accion: 'firmar', numero, huella, nombre: 'Hna. Lucía', en_nombre_de: 'Colegio Guadalupe', trazo: [[[0.1, 0.2], [0.3, 0.4]]], dispositivo: 'disp-1', ...extra });

/** Lo que hace el equipo desde la app: entra como el Líder A. */
async function equipo(sql: string, params: unknown[]): Promise<R> {
  await como(db, LIDER_A);
  try {
    return (await filas<{ r: R }>(db, `select ${sql} r`, params))[0].r;
  } finally {
    await como(db);
  }
}
const cot = {
  partes: { ministerio: 'Ministerio A', cliente: 'Colegio Guadalupe', en_nombre_de: 'Colegio Guadalupe' },
  evento: { nombre: 'Graduación', fecha: '2027-05-15', fecha_fin: null, lugar: 'Querétaro' },
  incluye: 'Música en vivo',
  cubre_cliente: [],
  total: 1000000,
  notas: '',
};
const con = { ...cot, cuotas: [{ porcentaje: 100, cuando: 'al_firmar', monto: 1000000 }], clausulas: [] };

describe('link-lider: cliente y cliente-nuevo', () => {
  test('da el link, y otro ministerio no puede pedirlo', async () => {
    const r = await lider({ accion: 'cliente', contratacionId: CONTESTADA });
    expect(r.body.url).toBe(`${APP}/#/c/${CONTESTADA}.${await llaveCliente(SECRETO, CONTESTADA, 1)}`);
    expect((await lider({ accion: 'cliente', contratacionId: CONTESTADA }, 'tok-b')).status).toBe(403);
    expect((await lider({ accion: 'cliente', contratacionId: 'x' })).status).toBe(400);
  });

  test('el link viejo deja de servir después de cliente-nuevo', async () => {
    const viejo = await linkDe(CONTESTADA);
    expect((await abrir(viejo)).ministerio).toBeTruthy();
    const nuevo = await linkDe(CONTESTADA, 'cliente-nuevo');
    expect(nuevo).not.toBe(viejo);
    expect(await abrir(viejo)).toEqual({ error: 'link_no_sirve' });
    expect((await abrir(nuevo)).ministerio).toBeTruthy();
  });

  test('con la contratación cerrada responde cerrada', async () => {
    await db.query(`update contrataciones set cerrada_en = now() where id = '${CONTESTADA}'`);
    expect((await lider({ accion: 'cliente', contratacionId: CONTESTADA })).body).toEqual({ error: 'cerrada' });
  });
});

describe('la puerta del cliente', () => {
  test('una llave de grupo no abre un link de cliente, ni al revés', async () => {
    const grupo = `${CONTESTADA}.${await llaveGrupo(SECRETO, CONTESTADA, 1)}`;
    expect(await abrir(grupo)).toEqual({ error: 'link_no_sirve' });
    expect(await abrir('no-es-token')).toEqual({ error: 'link_no_sirve' });
    const t = await linkDe(EV_C1).catch(() => null); // un evento no es una contratación
    expect(t).toBeNull();
  });

  test('sirve a los 90 días del evento y caduca a los 91', async () => {
    const t = await linkDe(CONTESTADA);
    hoy = '2027-08-13';
    expect((await abrir(t)).ministerio).toBeTruthy();
    hoy = '2027-08-14';
    expect(await abrir(t)).toEqual({ error: 'link_no_sirve' });
  });

  test('sin evento usa la fecha de la solicitud, y sin fecha no caduca', async () => {
    const t = await linkDe(POR_CONTESTAR);
    hoy = '2040-01-01';
    expect((await abrir(t)).enviada).toBe(false);
    expect((await mandar({ t, accion: 'guardar', solicitud: { fecha: '2030-01-01' } })).body).toEqual({ ok: true });
    expect(await abrir(t)).toEqual({ error: 'link_no_sirve' });
  });

  test('una contratación cerrada antes de firmar responde link_no_sirve', async () => {
    const t = await linkDe(CONTESTADA);
    await db.query(`update contrataciones set cerrada_en = now() where id = '${CONTESTADA}'`);
    expect(await abrir(t)).toEqual({ error: 'link_no_sirve' });
    expect((await mandar({ t, accion: 'enviar' })).body).toEqual({ error: 'link_no_sirve' });
  });

  test('con el evento cancelado, el GET muestra el aviso y lo mandado, y firmar responde evento_cancelado', async () => {
    const t = await linkDe(CONTESTADA);
    const c1 = await equipo('emitir_documento($1, $2, 1, $3)', [CONTESTADA, 'cotizacion', cot]);
    await db.query(`update eventos set estado = 'cancelado' where id = '${EV_C1}'`);
    await db.query(`update contrataciones set cerrada_en = now() where id = '${CONTESTADA}'`);
    const r = await abrir(t);
    expect(r.evento_cancelado).toBe(true);
    expect(r.documentos).toHaveLength(1);
    expect((await firma(t, 1, c1.huella)).body).toEqual({ error: 'evento_cancelado' });
  });

  test('un evento borrado se ve como cancelado', async () => {
    const t = await linkDe(CONTESTADA);
    await db.query(`update eventos set borrado_en = now() where id = '${EV_C1}'`);
    expect((await abrir(t)).evento_cancelado).toBe(true);
    expect((await mandar({ t, accion: 'aceptar_cotizacion', numero: 1, huella: 'x' })).body).toEqual({ error: 'evento_cancelado' });
  });

  test('rechaza trazos inválidos, textos demasiado largos y cuerpos que no son JSON', async () => {
    const t = await linkDe(CONTESTADA);
    for (const trazo of [[], [[[0.1, 0.1]]], [[[0.1, 1.5], [0.2, 0.2]]], [[['a', 0], [0, 0]]], 'x', [Array.from({ length: 3001 }, () => [0.5, 0.5])]])
      expect((await firma(t, 1, 'h', { trazo })).status).toBe(400);
    expect((await firma(t, 1, 'h', { nombre: '' })).status).toBe(400);
    expect((await firma(t, 1, 'h', { nombre: 'x'.repeat(121) })).status).toBe(400);
    expect((await firma(t, 1, 'h', { en_nombre_de: 'x'.repeat(201) })).status).toBe(400);
    expect((await firma(t, 0, 'h')).status).toBe(400);
    expect((await mandar({ t, accion: 'guardar', solicitud: { a: 'x'.repeat(2001) } })).status).toBe(400);
    expect((await mandar({ t, accion: 'guardar', solicitud: Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`c${i}`, ''])) })).status).toBe(400);
    expect((await mandar({ t, accion: 'guardar', solicitud: {}, intenciones: 'x'.repeat(2001) })).status).toBe(400);
    expect((await mandar({ t, accion: 'guardar', solicitud: { a: 1 } })).status).toBe(400);
    expect((await mandar({ t, accion: 'borrar' })).status).toBe(400);
    expect((await mandar('esto no es json')).status).toBe(400);
    expect((await mandar('[1]')).status).toBe(400);
  });

  test('el recorrido completo: guardar, enviar, cotización, aceptar, contrato, firmar y evento confirmado', async () => {
    const t = await linkDe(POR_CONTESTAR);
    expect((await mandar({ t, accion: 'guardar', solicitud: { fecha: '2027-06-20', lugar: 'Templo' }, intenciones: 'Por los novios', acepta: true })).body).toEqual({ ok: true });
    const env1 = (await mandar({ t, accion: 'enviar' })).body;
    expect(env1.ok).toBe(true);
    expect((await abrir(t)).paso).toBe('por_cotizar');

    const c1 = await equipo('emitir_documento($1, $2, 1, $3)', [POR_CONTESTAR, 'cotizacion', cot]);
    expect((await mandar({ t, accion: 'aceptar_cotizacion', numero: 1, huella: c1.huella })).body).toEqual({ ok: true });
    const k1 = await equipo('emitir_documento($1, $2, 1, $3)', [POR_CONTESTAR, 'contrato', con]);
    expect((await firma(t, 1, 'vieja')).body).toEqual({ error: 'cambio' });
    expect((await firma(t, 1, k1.huella)).body).toEqual({ ok: true });

    const r = await abrir(t);
    expect(r.paso).toBe('firmado');
    const firmado = r.documentos.find((d: R) => d.tipo === 'contrato');
    expect(firmado.firma).toMatchObject({ nombre: 'Hna. Lucía', en_nombre_de: 'Colegio Guadalupe' });
    expect(firmado.firma.dispositivo).toBeUndefined();
    const [guardada] = await filas<{ d: string }>(db, `select firma->>'dispositivo' d from documentos where tipo = 'contrato'`);
    expect(guardada.d).toMatch(/^[0-9a-f]{64}$/); // la huella, nunca el id del navegador
    const [ev] = await filas<{ estado: string }>(db, 'select estado from eventos where id = $1', [env1.evento_id]);
    expect(ev.estado).toBe('confirmado');
  });
});
