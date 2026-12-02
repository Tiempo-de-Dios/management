// Plan de la contratación, punto 25: las reglas del bloque 2 (0007) en PGlite.
import { beforeEach, describe, expect, test } from 'vitest';
import { como, falla, filas, nuevaBase, type Base } from './pglite';

const LIDER_A = '11111111-1111-1111-1111-111111111111';
const COORD_A = '22222222-2222-2222-2222-222222222222';
const MIN_A = 'aaaaaaaa-0000-0000-0000-000000000000';
const EV_C1 = 'e0000000-0000-0000-0000-0000000000c1';
const POR_CONTESTAR = 'c3000000-0000-0000-0000-000000000001';
const CONTESTADA = 'c3000000-0000-0000-0000-000000000002';

let db: Base;
beforeEach(async () => {
  db = await nuevaBase(true, true);
});

type R = Record<string, any>;
const uno = async <T = R>(sql: string, p: unknown[] = []) => (await filas<T>(db, sql, p))[0];
async function f(quien: string | undefined, fn: string, args: unknown[]): Promise<R> {
  await como(db, quien);
  try {
    const ph = args.map((_, i) => `$${i + 1}`).join(', ');
    return (await uno<{ r: R }>(`select ${fn}(${ph}) r`, args)).r;
  } finally {
    await como(db);
  }
}
const equipo = (fn: string, ...args: unknown[]) => f(LIDER_A, fn, args);
const cliente = (fn: string, ...args: unknown[]) => f('service_role', fn, args);
const paso = async (id = CONTESTADA) => (await uno<{ p: string }>('select paso_contratacion(c) p from contrataciones c where id = $1', [id])).p;
const anticipo = async (id = CONTESTADA) =>
  (await uno<{ a: boolean }>('select anticipo_sin_anotar(c) a from contrataciones c where id = $1', [id])).a;

const cot = (extra: R = { total: 7480000 }) => ({
  partes: { ministerio: 'Ministerio A', cliente: 'Colegio Guadalupe', en_nombre_de: 'Colegio Guadalupe' },
  evento: { nombre: 'Graduación', fecha: '2027-05-15', fecha_fin: null, lugar: 'Querétaro' },
  incluye: 'Música en vivo',
  cubre_cliente: [],
  notas: '',
  ...extra,
});
const con30 = () => ({
  ...cot(),
  cuotas: [
    { porcentaje: 30, cuando: 'al_firmar', monto: 2244000 },
    { porcentaje: 70, cuando: 'al_terminar', monto: 5236000 },
  ],
  clausulas: [],
});
const firma = { nombre: 'Hna. Lucía', en_nombre_de: 'Colegio Guadalupe', trazo: [[[0.1, 0.1], [0.5, 0.5]]], dispositivo: 'h' };

/** Cotización 1 aceptada y contrato 1 enviado; con `firmar`, también firmado. */
async function hastaContrato(firmar = true, cotizacion: R = cot(), contrato: R = con30()) {
  const c1 = await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, cotizacion);
  await cliente('cliente_aceptar_cotizacion', CONTESTADA, 1, c1.huella);
  const k1 = await equipo('emitir_documento', CONTESTADA, 'contrato', 1, contrato);
  expect(k1.ok).toBe(true);
  if (firmar) expect(await cliente('cliente_firmar', CONTESTADA, 1, k1.huella, firma)).toEqual({ ok: true });
  return k1.huella as string;
}

describe('pagos', () => {
  test('sin contrato firmado no se anota un pago', async () => {
    await hastaContrato(false);
    expect(await equipo('anotar_pago', CONTESTADA, { monto: 2244000, recibido_el: '2027-04-10' })).toEqual({ error: 'sin_firma' });
  });

  test('valida monto y fecha; al anular, la fila se queda', async () => {
    await hastaContrato();
    expect(await equipo('anotar_pago', CONTESTADA, { monto: 0, recibido_el: '2027-04-10' })).toEqual({ error: 'no_valido', motivo: 'monto' });
    expect(await equipo('anotar_pago', CONTESTADA, { monto: 10.5, recibido_el: '2027-04-10' })).toEqual({ error: 'no_valido', motivo: 'monto' });
    expect(await equipo('anotar_pago', CONTESTADA, { monto: 100, recibido_el: 'ayer' })).toEqual({ error: 'no_valido', motivo: 'fecha' });
    const p = await equipo('anotar_pago', CONTESTADA, { monto: 2244000, recibido_el: '2027-04-10', nota: 'Transferencia' });
    expect(p.ok).toBe(true);
    expect(await equipo('anular_pago', p.id)).toEqual({ ok: true });
    expect(await uno('select monto, nota, anulado from pagos where id = $1', [p.id])).toEqual({ monto: 2244000, nota: 'Transferencia', anulado: true });
  });

  test('el equipo de otro ministerio no anota ni ve pagos; nadie escribe la tabla directo', async () => {
    await hastaContrato();
    const p = await equipo('anotar_pago', CONTESTADA, { monto: 100, recibido_el: '2027-04-10' });
    await como(db, '33333333-3333-3333-3333-333333333333');
    expect(await falla(db, 'select anotar_pago($1, $2)', [CONTESTADA, { monto: 1, recibido_el: '2027-04-10' }])).toMatch(/sin permiso/);
    expect(await falla(db, 'select anular_pago($1)', [p.id])).toMatch(/sin permiso/);
    expect(await filas(db, 'select * from pagos')).toEqual([]);
    await como(db, LIDER_A);
    expect(await falla(db, 'delete from pagos')).toMatch(/permission denied/);
    expect(await falla(db, 'update pagos set anulado = true')).toMatch(/permission denied/);
    await como(db, 'anon');
    expect(await falla(db, 'select anotar_pago($1, $2)', [CONTESTADA, {}])).toMatch(/permission denied/);
    await como(db);
  });

  test('anticipo sin anotar: sí al firmar 30/70, no al anotar un pago, sí otra vez si se anula', async () => {
    await hastaContrato(false);
    expect(await anticipo()).toBe(false); // sin firma todavía
    await como(db);
    const k = (await uno<{ huella: string }>(`select huella from documentos where contratacion_id = $1 and tipo = 'contrato'`, [CONTESTADA])).huella;
    await cliente('cliente_firmar', CONTESTADA, 1, k, firma);
    expect(await anticipo()).toBe(true);
    const p = await equipo('anotar_pago', CONTESTADA, { monto: 2244000, recibido_el: '2027-04-10' });
    expect(await anticipo()).toBe(false);
    await equipo('anular_pago', p.id);
    expect(await anticipo()).toBe(true);
  });

  test('con donativo no hay anticipo', async () => {
    const donativo = { donativo: { sugerido: 3000000, cuando: 'al_terminar' } };
    await hastaContrato(true, cot(donativo), { ...cot(donativo), cuotas: [], clausulas: [] });
    expect(await anticipo()).toBe(false);
  });
});

describe('cerrar la contratación', () => {
  test('cerrada, el link deja de servir y sale de "Por contestar"', async () => {
    expect(await equipo('cerrar_contratacion', POR_CONTESTAR)).toEqual({ ok: true });
    expect(await paso(POR_CONTESTAR)).toBe('cerrada');
    expect(await cliente('cliente_guardar', POR_CONTESTAR, {}, null, null)).toEqual({ error: 'link_no_sirve' });
    expect(await cliente('cliente_enviar', POR_CONTESTAR)).toEqual({ error: 'cerrada' });
  });

  test('una contratación firmada no se cierra', async () => {
    await hastaContrato();
    expect(await equipo('cerrar_contratacion', CONTESTADA)).toEqual({ error: 'firmada' });
    expect(await paso()).toBe('firmado');
  });

  test('una coordinadora sí cierra; otro ministerio no', async () => {
    expect(await f(COORD_A, 'cerrar_contratacion', [POR_CONTESTAR])).toEqual({ ok: true });
    await como(db, '33333333-3333-3333-3333-333333333333');
    expect(await falla(db, 'select cerrar_contratacion($1)', [CONTESTADA])).toMatch(/sin permiso/);
    await como(db);
  });
});

describe('borrar el evento', () => {
  test('sin firma: la contratación se cierra sola y los documentos se quedan', async () => {
    await hastaContrato(false);
    await equipo('borrar_evento', EV_C1);
    expect(await paso()).toBe('cerrada');
    expect((await filas(db, 'select id from documentos where contratacion_id = $1', [CONTESTADA])).length).toBe(2);
    const a = await cliente('cliente_abrir', CONTESTADA);
    expect(a.evento_cancelado).toBe(true);
  });

  test('con firma: sigue abierta, el cliente ve lo firmado como cancelado y no puede firmar otra versión', async () => {
    await hastaContrato();
    const k2 = await equipo('emitir_documento', CONTESTADA, 'contrato', 2, { ...con30(), notas: 'Cambio de fecha' });
    expect(k2.ok).toBe(true);
    await equipo('borrar_evento', EV_C1);
    expect(await paso()).not.toBe('cerrada');
    const a = await cliente('cliente_abrir', CONTESTADA);
    expect(a.evento_cancelado).toBe(true);
    expect(a.documentos.filter((d: R) => d.firma).length).toBe(1);
    expect(await cliente('cliente_firmar', CONTESTADA, 2, k2.huella, firma)).toEqual({ error: 'evento_cancelado' });
    expect((await filas(db, 'select id from documentos where contratacion_id = $1', [CONTESTADA])).length).toBe(3);
  });
});

describe('borrar los datos del cliente', () => {
  test('el líder los vacía y los documentos se quedan; la coordinadora no puede', async () => {
    await hastaContrato();
    await como(db, COORD_A);
    expect(await falla(db, 'select borrar_datos_cliente($1)', [CONTESTADA])).toMatch(/sin permiso/);
    await como(db);
    await equipo('guardar_solicitud_equipo', POR_CONTESTAR, 1, { fecha: '2027-06-20' }, 'Por mi mamá', true);
    for (const id of [CONTESTADA, POR_CONTESTAR]) expect(await equipo('borrar_datos_cliente', id)).toEqual({ ok: true });
    expect(await filas(db, 'select solicitud, intenciones, acepta_intenciones, cliente_contacto from contrataciones order by id')).toEqual([
      { solicitud: {}, intenciones: null, acepta_intenciones: null, cliente_contacto: '' },
      { solicitud: {}, intenciones: null, acepta_intenciones: null, cliente_contacto: '' },
    ]);
    expect((await filas(db, 'select id from documentos where contratacion_id = $1', [CONTESTADA])).length).toBe(2);
    expect(await paso()).toBe('firmado');
  });
});

describe('datos de hoy', () => {
  test('no aparecen antes de firmar', async () => {
    await hastaContrato(false);
    expect((await cliente('cliente_abrir', CONTESTADA)).datos_hoy).toBeNull();
  });

  test('después de firmar: el evento y los horarios de la última versión emitida, nada de comitiva ni contacto', async () => {
    await hastaContrato();
    // Copia de trabajo con otra hora (no debe salir) y una versión 2 emitida con la misa a las 19:00.
    await db.query(`update evento_rider set datos = '{"evento": {"horarios": {"participacion": "20:00"}}}' where evento_id = $1`, [EV_C1]);
    await db.query(
      `insert into evento_versiones (evento_id, numero, emitida_en, datos) values ($1, 2, '2027-04-20',
       '{"numero": 2, "evento": {"horarios": {"llegada": "16:00", "participacion": "19:00"}, "contactoDia": {"nombre": "Ana", "telefono": "555"}},
         "comitiva": [{"nombre": "Juan"}]}')`,
      [EV_C1],
    );
    const hoy = (await cliente('cliente_abrir', CONTESTADA)).datos_hoy;
    expect(hoy).toEqual({
      evento: { fecha: '2027-05-15', fecha_fin: null, lugar: 'Colegio Guadalupe, Querétaro', hora_llegada: null },
      rider: { numero: 2, emitida_en: expect.stringContaining('2027-04-20'), horarios: { llegada: '16:00', participacion: '19:00' } },
    });
    expect(JSON.stringify(hoy)).not.toMatch(/Ana|555|Juan|comitiva/);
  });

  test('sin versión emitida, van sin horarios del rider', async () => {
    await db.query('delete from evento_versiones where evento_id = $1', [EV_C1]);
    await hastaContrato();
    expect((await cliente('cliente_abrir', CONTESTADA)).datos_hoy.rider).toBeNull();
  });

  test('con el evento regresado a tentativo, el paso sigue en firmado', async () => {
    await hastaContrato();
    const v = (await uno<{ version: number }>('select version from eventos where id = $1', [EV_C1])).version;
    expect((await equipo('guardar_evento', MIN_A, 'ev_c1', { estado: 'tentativo' }, v, null, null)).ok).toBe(true);
    expect(await paso()).toBe('firmado');
  });
});

describe('borrar el ministerio (como Riders)', () => {
  async function borrar(): Promise<{ code?: string; message?: string; filas?: number }> {
    await como(db, LIDER_A);
    try {
      const r = await db.query('delete from ministerios where id = $1', [MIN_A]);
      return { filas: r.affectedRows };
    } catch (e) {
      return { code: (e as { code?: string }).code, message: (e as Error).message };
    } finally {
      await como(db);
    }
  }

  test('con documentos falla con 42501 y "sin permiso"', async () => {
    await hastaContrato(false);
    const r = await borrar();
    expect(r.code).toBe('42501');
    expect(r.message).toMatch(/^sin permiso/);
    expect(await uno('select count(*)::int n from ministerios where id = $1', [MIN_A])).toEqual({ n: 1 });
  });

  test('sin documentos se borra, y sus contrataciones, ajustes, tarifas y cláusulas también', async () => {
    expect(await borrar()).toEqual({ filas: 1 });
    for (const t of ['contrataciones', 'contratacion_ajustes', 'tarifas', 'clausulas_contrato'])
      expect(await uno(`select count(*)::int n from ${t}`)).toEqual({ n: 0 });
  });
});
