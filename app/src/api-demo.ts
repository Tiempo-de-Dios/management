// Modo demo: la base corre en este navegador (PGlite) con las MISMAS migraciones, reglas por fila y funciones
// que Supabase. Sirve para probar Management sin desplegar nada. Los datos de prueba vienen de supabase/seed.sql.
import { PGlite } from '@electric-sql/pglite';
import { manejarCoordinadores, manejarLinkLider, type Auth } from '../../supabase/functions/_shared/lider.ts';
import { manejarLink } from '../../supabase/functions/_shared/link.ts';
import { manejarCliente } from '../../supabase/functions/_shared/cliente.ts';
import type { Db, Entorno } from '../../supabase/functions/_shared/db.ts';
import prelude from '../../supabase/local/supabase-local.sql?raw';
import seed from '../../supabase/seed.sql?raw';
import seedContratacion from '../../supabase/seed-contratacion.sql?raw';
import { camposParaGuardar, comoGuardado, type Api, type CamposBase, type Respuesta, type Sesion } from './api';
import { AJUSTES_VACIOS, type QuienPoneRider } from './contratacion';
import { CONSULTAS } from './consultas';

const MIGRACIONES = Object.entries(import.meta.glob('../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true }))
  .sort(([a], [b]) => a.localeCompare(b)) as [string, string][];

const NOMBRE_BASE = 'management-demo';
const CLAVE_SESION = 'mg-demo-usuario';

let base: Promise<PGlite> | null = null;
function abrir(): Promise<PGlite> {
  base ??= (async () => {
    const db = new PGlite(`idb://${NOMBRE_BASE}`);
    const existe = async (tabla: string) => !!(await db.query<{ t: string | null }>(`select to_regclass($1)::text t`, [tabla])).rows[0].t;
    const nueva = !(await existe('public.ministerios'));
    if (nueva) {
      await db.exec(prelude);
      for (const [, sql] of MIGRACIONES) await db.exec(sql);
      await db.exec(seed);
      await db.exec(seedContratacion);
    } else {
      // Una demo que ya estaba abierta recibe solo lo nuevo de la contratación.
      if (!(await existe('public.contrataciones'))) {
        for (const [nombre, sql] of MIGRACIONES) if (nombre.includes('0006_')) await db.exec(sql);
        await db.exec(seedContratacion).catch(() => undefined); // sin el Ministerio A de prueba, se queda sin ejemplos
      }
      if (!(await existe('public.pagos'))) for (const [nombre, sql] of MIGRACIONES) if (nombre.includes('0007_')) await db.exec(sql);
      // 0008 no crea tablas: se nota porque hechos_contrato() aún no trae 'un_dia'.
      if (!(await db.query<{ ok: boolean }>(`select 'un_dia' = any(hechos_contrato()) ok`)).rows[0].ok)
        for (const [nombre, sql] of MIGRACIONES) if (nombre.includes('0008_')) await db.exec(sql);
      if (!(await db.query(`select 1 from information_schema.columns where table_name = 'contratacion_ajustes' and column_name = 'quien_pone'`)).rows.length)
        for (const [nombre, sql] of MIGRACIONES) if (nombre.includes('0009_')) await db.exec(sql);
    }
    // Desde la 0010, la demo anota qué migraciones ya corrió y una demo abierta recibe cada una una sola vez (SE-11).
    // Hasta la 0009 las cubren las revisiones de arriba; en una demo nueva ya corrieron todas.
    await db.exec('create table if not exists demo_migraciones (nombre text primary key)');
    const hechas = new Set((await db.query<{ nombre: string }>('select nombre from demo_migraciones')).rows.map((r) => r.nombre));
    for (const [nombre, sql] of MIGRACIONES) {
      if (hechas.has(nombre)) continue;
      if (!nueva && Number(/(\d{4})_[^/]*$/.exec(nombre)?.[1]) >= 10) await db.exec(sql);
      await db.query('insert into demo_migraciones values ($1)', [nombre]);
    }
    return db;
  })();
  return base;
}

/** Una sola consulta a la vez: cada una cambia de rol (como en Supabase) y regresa al dueño al terminar. */
let cola: Promise<unknown> = Promise.resolve();
function enCola<T>(fn: () => Promise<T>): Promise<T> {
  const r = cola.then(fn, fn);
  cola = r.catch(() => undefined);
  return r;
}

const usuario = () => {
  try {
    return localStorage.getItem(CLAVE_SESION);
  } catch {
    return null;
  }
};

/** Corre `fn` como el usuario con sesión (rol authenticated, con sus reglas por fila). */
function comoUsuario<T>(fn: (db: PGlite) => Promise<T>): Promise<T> {
  return enCola(async () => {
    const db = await abrir();
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [usuario() ?? '']);
    await db.exec('set role authenticated');
    try {
      return await fn(db);
    } finally {
      await db.exec('reset role');
      await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
    }
  });
}

async function q<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return comoUsuario(async (db) => (await db.query<T>(sql, params)).rows);
}
async function rpc<T = Respuesta>(fn: string, params: unknown[]): Promise<T> {
  const ph = params.map((_, i) => `$${i + 1}`).join(', ');
  const [r] = await q<{ r: T }>(`select ${fn}(${ph}) r`, params);
  return r.r;
}

/** Las funciones del servidor entran como dueño (como en Supabase), también en cola. */
const dbDueño: Db = {
  query: <T,>(sql: string, params: unknown[] = []) => enCola(async () => (await (await abrir()).query<T>(sql, params)).rows),
};
const entorno = (): Entorno => ({
  db: dbDueño,
  secreto: 'secreto-de-la-demo',
  urlManagement: location.origin,
  hoy: () => new Date().toISOString().slice(0, 10),
});
const auth: Auth = {
  usuarioDe: async (t) => t || null, // en la demo, el "token" es el id del usuario
  async buscarOInvitar(correo) {
    const [ya] = await dbDueño.query<{ id: string }>('select id from auth.users where lower(email) = $1', [correo]);
    if (ya) return ya.id;
    const [n] = await dbDueño.query<{ id: string }>('insert into auth.users (id, email) values (gen_random_uuid(), $1) returning id', [correo]);
    return n.id;
  },
};

async function funcion(manejar: (r: Request, e: Entorno, a: Auth) => Promise<Response>, cuerpo: unknown) {
  const res = await manejar(
    new Request('http://demo/fn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${usuario() ?? ''}` },
      body: JSON.stringify(cuerpo),
    }),
    entorno(),
    auth,
  );
  const j = await res.json();
  if (!res.ok) throw new Error(j.error ?? 'error');
  return j;
}


/** Borra la base de la demo y empieza otra vez con los datos de prueba. */
export async function reiniciarDemo() {
  try {
    (await base)?.close();
  } catch {
    /* ya estaba cerrada */
  }
  base = null;
  await new Promise((ok) => {
    const r = indexedDB.deleteDatabase(`/pglite/${NOMBRE_BASE}`);
    r.onsuccess = r.onerror = r.onblocked = () => ok(null);
  });
  location.reload();
}

export const apiDemo: Api = {
  modo: 'demo',
  reiniciar: reiniciarDemo,

  async sesion(): Promise<Sesion | null> {
    const id = usuario();
    if (!id) return null;
    const [u] = await dbDueño.query<{ email: string }>('select email from auth.users where id = $1', [id]);
    return u ? { userId: id, correo: u.email } : null;
  },
  async entrarConCorreo(correo) {
    const c = correo.trim().toLowerCase();
    const id = await auth.buscarOInvitar(c);
    localStorage.setItem(CLAVE_SESION, id);
    return 'dentro';
  },
  async entrarConGoogle() {
    throw new Error('En la demo no hay Google: entra con un correo.');
  },
  async salir() {
    localStorage.removeItem(CLAVE_SESION);
  },

  ministerios: () => q(CONSULTAS.ministerios, [usuario()]),
  crearMinisterio: (nombre) => rpc<string>('crear_ministerio', [crypto.randomUUID(), { nombre }]),
  async datos(m) {
    const [eventos, membresias, invitaciones, puestos, pendientes, avisos] = await Promise.all([
      q(CONSULTAS.eventos, [m]),
      q(CONSULTAS.membresias, [m]),
      q(CONSULTAS.invitaciones, [m]),
      q(CONSULTAS.puestos, [m]),
      q(CONSULTAS.pendientes, [m]),
      q(CONSULTAS.avisos, [m]),
    ]);
    return { eventos, membresias, invitaciones, puestos, pendientes, avisos } as never;
  },
  historial: (e) => q(CONSULTAS.historial, [e]),

  async guardarEvento(m, ref, b, version) {
    return comoGuardado(await rpc('guardar_evento', [m, ref, camposParaGuardar(b), version, null, null]));
  },
  reconfirmarian: (e, nuevos) => rpc<number>('reconfirmarian', [e, camposParaGuardar(nuevos)]),
  async borrarEvento(e) {
    await rpc('borrar_evento', [e]);
  },
  async marcarEnviado(e) {
    await q('update eventos set enviado_al_grupo_en = now() where id = $1', [e]);
  },

  async comitivaPoner(e, mem) {
    await rpc('comitiva_poner', [e, mem]);
  },
  async comitivaQuitar(e, mem) {
    await rpc('comitiva_quitar', [e, mem]);
  },
  async marcarRespuesta(i, est) {
    await rpc('marcar_respuesta', [i, est]);
  },

  async crearMembresia(m, d) {
    const r = await rpc<{ id: string }>('crear_membresia', [
      m,
      {
        tipo: d.tipo,
        nombre_mostrar: d.nombre,
        instrumento_funcion: d.instrumento,
        contacto: d.contacto || null,
        solo_evento_id: d.soloEventoId ?? null,
        ficha: d.tipo === 'musico' ? { nombre: d.nombre, partes: [] } : { nombre: d.nombre, funcion: d.instrumento },
      },
    ]);
    return r.id;
  },
  async guardarMembresia(id, version, d) {
    const cambios: Record<string, unknown> = {};
    if (d.nombre !== undefined) cambios.nombre_mostrar = d.nombre;
    if (d.instrumento !== undefined) cambios.instrumento_funcion = d.instrumento;
    if (d.contacto !== undefined) cambios.contacto = d.contacto || null;
    return comoGuardado(await rpc('guardar_membresia', [id, version, cambios]));
  },
  async borrarMembresia(id) {
    await rpc('borrar_membresia', [id]);
  },
  async borrarDatosPersona(id) {
    await rpc('borrar_datos_persona', [id]);
  },

  async agregarPuesto(e, inst, n) {
    await q('insert into puestos (evento_id, instrumento_funcion, cantidad) values ($1, $2, $3)', [e, inst, n]);
  },
  async cambiarPuesto(id, n) {
    await q('update puestos set cantidad = $2 where id = $1', [id, n]);
  },
  async borrarPuesto(id) {
    await q('delete from puestos where id = $1', [id]);
  },
  async agregarPendiente(e, texto) {
    await q('insert into pendientes (evento_id, texto) values ($1, $2)', [e, texto]);
  },
  async cambiarPendiente(id, d) {
    if (d.hecho !== undefined) await q('update pendientes set hecho = $2 where id = $1', [id, d.hecho]);
    if (d.a_cargo !== undefined) await q('update pendientes set a_cargo = $2 where id = $1', [id, d.a_cargo]);
  },
  async borrarPendiente(id) {
    await q('delete from pendientes where id = $1', [id]);
  },

  async linkGrupo(e, nuevo) {
    return (await funcion(manejarLinkLider, { accion: nuevo ? 'nuevo' : 'ver', eventoId: e })).url;
  },
  async linkPersonal(i, nuevo) {
    return (await funcion(manejarLinkLider, { accion: nuevo ? 'personal-nuevo' : 'personal', invitacionId: i })).url;
  },

  cuentas: (m) => q(CONSULTAS.cuentas, [m]),
  async invitarCoordinador(m, correo) {
    await funcion(manejarCoordinadores, { accion: 'invitar', ministerioId: m, correo });
  },
  async quitarCoordinador(m, userId) {
    await funcion(manejarCoordinadores, { accion: 'quitar', ministerioId: m, userId });
  },

  async linkAbrir(t, tipo) {
    const r = await manejarLink(new Request(`http://demo/link?t=${encodeURIComponent(t)}&tipo=${tipo}`), entorno());
    return r.json();
  },
  async linkMiInvitacion(t, tipo, mem, disp) {
    const u = `http://demo/link?t=${encodeURIComponent(t)}&tipo=${tipo}&membresia=${mem}&dispositivo=${encodeURIComponent(disp)}`;
    return (await manejarLink(new Request(u), entorno())).json();
  },
  async linkContestar(b) {
    const r = await manejarLink(
      new Request('http://demo/link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }),
      entorno(),
    );
    return r.json();
  },

  async ajustesContratacion(m) {
    const [a] = await q<never>(CONSULTAS.ajustes, [m]);
    return a ?? AJUSTES_VACIOS;
  },
  guardarAjustesContratacion: (m, v, a) => rpc('guardar_ajustes_contratacion', [m, v, a]),
  tarifas: (m) => q(CONSULTAS.tarifas, [m]),
  guardarTarifa: (m, id, v, t) => rpc('guardar_tarifa', [m, id, v, t]),
  async borrarTarifa(id) {
    await rpc('borrar_tarifa', [id]);
  },
  clausulasContrato: (m) => q(CONSULTAS.clausulas, [m]),
  async riderQuienPone(e) {
    const [f] = await q<{ qp: QuienPoneRider | null }>(CONSULTAS.riderQuienPone, [e]);
    return f?.qp ?? null;
  },
  guardarClausula: (m, id, v, c) => rpc('guardar_clausula', [m, id, v, c]),
  async borrarClausula(id) {
    await rpc('borrar_clausula', [id]);
  },

  contrataciones: (m) => q(CONSULTAS.contrataciones, [m]),
  async contratacion(id) {
    const [fila] = await q<never>(CONSULTAS.contratacion, [id]);
    return fila ? { fila, documentos: await q(CONSULTAS.documentos, [id]) } : null;
  },
  crearContratacion: (m, e, p) => rpc('crear_contratacion', [m, e, p]),
  guardarSolicitudEquipo: (id, v, s, i, a) => rpc('guardar_solicitud_equipo', [id, v, s, i, a]),
  marcarContestada: (id) => rpc('marcar_contestada', [id]),
  pasarAlEvento: (id, campos) => rpc('pasar_al_evento', [id, campos]),
  guardarBorrador: (id, v, b) => rpc('guardar_borrador', [id, v, b]),
  emitirDocumento: (id, tipo, n, c) => rpc('emitir_documento', [id, tipo, n, c]),
  async linkCliente(id, nuevo) {
    return (await funcion(manejarLinkLider, { accion: nuevo ? 'cliente-nuevo' : 'cliente', contratacionId: id })).url ?? null;
  },

  clienteAbrir: async (t) => (await manejarCliente(new Request(`http://demo/cliente?t=${encodeURIComponent(t)}`), entorno())).json(),
  clienteGuardar: (t, solicitud, intenciones, acepta) => cliente({ t, accion: 'guardar', solicitud, intenciones, acepta }),
  clienteEnviar: (t) => cliente({ t, accion: 'enviar' }),
  clienteAceptar: (t, numero, huella) => cliente({ t, accion: 'aceptar_cotizacion', numero, huella }),
  clienteFirmar: (t, numero, huella, f) => cliente({ t, accion: 'firmar', numero, huella, ...f }),

  pagos: (id) => q(CONSULTAS.pagos, [id]),
  anotarPago: (id, p) => rpc('anotar_pago', [id, p]),
  anularPago: (id) => rpc('anular_pago', [id]),
  cerrarContratacion: (id) => rpc('cerrar_contratacion', [id]),
  borrarDatosCliente: (id) => rpc('borrar_datos_cliente', [id]),
};

async function cliente(cuerpo: unknown): Promise<Respuesta> {
  const r = await manejarCliente(new Request('http://demo/cliente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }), entorno());
  return r.json();
}
