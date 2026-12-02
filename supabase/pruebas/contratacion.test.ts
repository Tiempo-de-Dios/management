// Plan de la contratación, punto 4: las reglas del bloque 1 en PGlite (0006 + seed-contratacion.sql).
import { beforeEach, describe, expect, test } from 'vitest';
import { como, falla, filas, nuevaBase, type Base } from './pglite';

const LIDER_A = '11111111-1111-1111-1111-111111111111';
const COORD_A = '22222222-2222-2222-2222-222222222222';
const LIDER_B = '33333333-3333-3333-3333-333333333333';
const MIN_A = 'aaaaaaaa-0000-0000-0000-000000000000';
const EV_A1 = 'e0000000-0000-0000-0000-00000000000a';
const EV_A2 = 'e0000000-0000-0000-0000-00000000000b';
const EV_C1 = 'e0000000-0000-0000-0000-0000000000c1';
const POR_CONTESTAR = 'c3000000-0000-0000-0000-000000000001';
const CONTESTADA = 'c3000000-0000-0000-0000-000000000002';
const JUAN = 'a0000000-0000-0000-0000-000000000001';
const TABLAS = ['contratacion_ajustes', 'tarifas', 'clausulas_contrato', 'contrataciones', 'documentos'];

let db: Base;
beforeEach(async () => {
  db = await nuevaBase(true, true);
});

type R = Record<string, any>;
const uno = async <T = R>(sql: string, p: unknown[] = []) => (await filas<T>(db, sql, p))[0];
/** Llama una función SQL como `quien` y regresa su resultado. */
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

const cot = (total = 7480000) => ({
  partes: { ministerio: 'Ministerio A', cliente: 'Colegio Guadalupe', en_nombre_de: 'Colegio Guadalupe' },
  evento: { nombre: 'Graduación', fecha: '2027-05-15', fecha_fin: null, lugar: 'Querétaro' },
  incluye: 'Música en vivo',
  cubre_cliente: ['comidas'],
  total,
  notas: 'Los precios no incluyen IVA.',
});
const con = (total = 7480000, cuotas = [2244000, 5236000]) => ({
  ...cot(total),
  cuotas: [
    { porcentaje: 30, cuando: 'al_firmar', monto: cuotas[0] },
    { porcentaje: 70, cuando: 'al_terminar', monto: cuotas[1] },
  ],
  clausulas: [{ titulo: 'Hospedaje', texto: '…', razon: 'hay hospedaje' }],
});
const firma = { nombre: 'Hna. Lucía', en_nombre_de: 'Colegio Guadalupe', trazo: [[[0.1, 0.1], [0.5, 0.5]]], dispositivo: 'h' };

/** Manda la cotización 1, la acepta y manda el contrato 1. Regresa las huellas. */
async function hastaContrato(id = CONTESTADA) {
  const c1 = await equipo('emitir_documento', id, 'cotizacion', 1, cot());
  expect(await cliente('cliente_aceptar_cotizacion', id, 1, c1.huella)).toEqual({ ok: true });
  const k1 = await equipo('emitir_documento', id, 'contrato', 1, con());
  expect(k1.ok).toBe(true);
  return { c1: c1.huella as string, k1: k1.huella as string };
}

describe('permisos', () => {
  test('sha256 existe en PGlite y la huella sale igual dos veces', async () => {
    const a = await uno(`select encode(sha256(convert_to('{"a":1}'::jsonb::text, 'UTF8')), 'hex') h`);
    const b = await uno(`select encode(sha256(convert_to('{"a": 1}'::jsonb::text, 'UTF8')), 'hex') h`);
    expect(a.h).toMatch(/^[0-9a-f]{64}$/);
    expect(a.h).toBe(b.h);
  });

  test('anon y authenticated no llaman las funciones del cliente ni escriben en las tablas nuevas', async () => {
    for (const quien of ['anon', LIDER_A]) {
      await como(db, quien);
      expect(await falla(db, 'select cliente_abrir($1)', [CONTESTADA])).toMatch(/permission denied/);
      expect(await falla(db, `select cliente_firmar($1, 1, 'x', '{}')`, [CONTESTADA])).toMatch(/permission denied/);
      expect(await falla(db, `select cliente_guardar($1, '{}', null, null)`, [CONTESTADA])).toMatch(/permission denied/);
      expect(await falla(db, `select cliente_enviar($1)`, [CONTESTADA])).toMatch(/permission denied/);
      expect(await falla(db, `select cliente_aceptar_cotizacion($1, 1, 'x')`, [CONTESTADA])).toMatch(/permission denied/);
      expect(await falla(db, `update contrataciones set cliente_nombre = 'x'`)).toMatch(/permission denied/);
      expect(await falla(db, `insert into documentos (contratacion_id, tipo, numero, contenido, huella) values ($1, 'cotizacion', 9, '{}', 'x')`, [CONTESTADA])).toMatch(/permission denied/);
      expect(await falla(db, `delete from tarifas`)).toMatch(/permission denied/);
    }
    await como(db, 'anon');
    for (const t of TABLAS) expect(await falla(db, `select * from ${t}`)).toMatch(/permission denied/);
    expect(await falla(db, `select emitir_documento($1, 'cotizacion', 1, '{}')`, [CONTESTADA])).toMatch(/permission denied/);
  });

  test('el Líder B no ve ni toca nada del Ministerio A', async () => {
    await como(db, LIDER_B);
    for (const t of TABLAS) expect(await filas(db, `select * from ${t}`)).toEqual([]);
    await como(db);
    for (const [fn, args] of [
      ['emitir_documento', [CONTESTADA, 'cotizacion', 1, cot()]],
      ['pasar_al_evento', [CONTESTADA, ['fecha']]],
      ['guardar_solicitud_equipo', [POR_CONTESTAR, 1, {}, null, null]],
      ['crear_contratacion', [MIN_A, null, {}]],
    ] as const) {
      await como(db, LIDER_B);
      const ph = args.map((_, i) => `$${i + 1}`).join(', ');
      expect(await falla(db, `select ${fn}(${ph})`, [...args])).toMatch(/sin permiso/);
    }
  });

  test('la coordinadora puede lo mismo que el líder', async () => {
    const r = await f(COORD_A, 'crear_contratacion', [MIN_A, null, { cliente_nombre: 'Boda' }]);
    expect(r.ok).toBe(true);
  });
});

describe('crear y contestar', () => {
  test('sin la contratación encendida responde apagada', async () => {
    await uno(`update contratacion_ajustes set encendida = false`);
    expect(await equipo('crear_contratacion', MIN_A, null, {})).toEqual({ error: 'apagada' });
  });

  test('un evento no acepta dos contrataciones abiertas, y sí una nueva si la anterior está cerrada', async () => {
    expect(await equipo('crear_contratacion', MIN_A, EV_C1, {})).toEqual({ error: 'ya_tiene' });
    await uno(`update contrataciones set cerrada_en = now() where id = $1`, [CONTESTADA]);
    expect((await equipo('crear_contratacion', MIN_A, EV_C1, {})).ok).toBe(true);
  });

  test('cliente_abrir nunca devuelve el borrador, las tarifas ni el dispositivo de la firma', async () => {
    await equipo('guardar_borrador', CONTESTADA, 1, { total: 999, tarifa_id: 'secreta' });
    const { c1 } = await hastaContrato();
    const k = await uno<{ huella: string }>(`select huella from documentos where tipo = 'contrato'`);
    expect(await cliente('cliente_firmar', CONTESTADA, 1, k.huella, firma)).toEqual({ ok: true });
    const r = await cliente('cliente_abrir', CONTESTADA);
    const texto = JSON.stringify(r);
    expect(texto).not.toContain('secreta');
    expect(texto).not.toContain('borrador');
    expect(texto).not.toContain('por_persona');
    expect(r.documentos.find((d: R) => d.tipo === 'contrato').firma.dispositivo).toBeUndefined();
    expect(r.documentos[0].huella).toBe(c1);
    expect(r.ministerio.id).toBe(MIN_A);
  });

  test('cliente_enviar crea un evento tentativo con su rider', async () => {
    await cliente('cliente_guardar', POR_CONTESTAR, { fecha: '2027-06-20', lugar: 'Templo', ciudad: 'León' }, null, null);
    const r = await cliente('cliente_enviar', POR_CONTESTAR);
    expect(r.ok).toBe(true);
    const ev = await uno(`select estado, nombre, lugar, fecha::text, fecha_por_revisar from eventos where id = $1`, [r.evento_id]);
    expect(ev).toEqual({ estado: 'tentativo', nombre: 'Parroquia San José · 2027-06-20', lugar: 'Templo, León', fecha: '2027-06-20', fecha_por_revisar: false });
    expect(await uno(`select datos from evento_rider where evento_id = $1`, [r.evento_id])).toEqual({ datos: {} });
    expect(await paso(POR_CONTESTAR)).toBe('por_cotizar');
  });

  test('con un evento que ya existía (R8) no crea otro', async () => {
    const n = await uno<{ id: string }>(`select (crear_contratacion($1, $2, '{}')->>'id') id`, [MIN_A, EV_A2]).catch(() => null);
    expect(n).toBeNull(); // como dueño no hay sesión: se crea como el líder
    const r = await equipo('crear_contratacion', MIN_A, EV_A2, { cliente_nombre: 'Retiro' });
    const antes = (await uno<{ n: number }>('select count(*)::int n from eventos')).n;
    expect((await cliente('cliente_enviar', r.id)).evento_id).toBe(EV_A2);
    expect((await uno<{ n: number }>('select count(*)::int n from eventos')).n).toBe(antes);
  });

  test('una fecha en texto libre deja el evento sin fecha y por revisar', async () => {
    await cliente('cliente_guardar', POR_CONTESTAR, { fecha: 'el sábado 20' }, null, null);
    const r = await cliente('cliente_enviar', POR_CONTESTAR);
    expect(await uno(`select fecha, fecha_por_revisar, nombre from eventos where id = $1`, [r.evento_id])).toEqual({
      fecha: null,
      fecha_por_revisar: true,
      nombre: 'Parroquia San José',
    });
  });

  test('Riders puede guardar el rider del evento que nació del link', async () => {
    const r = await cliente('cliente_enviar', POR_CONTESTAR);
    const ev = await uno<{ ref_riders: string }>(`select ref_riders from eventos where id = $1`, [r.evento_id]);
    const g = await equipo('guardar_evento', MIN_A, ev.ref_riders, null, null, { id: ev.ref_riders, plot: [1] }, 1);
    expect(g.version_rider).toBe(2);
    expect(await uno(`select datos from evento_rider where evento_id = $1`, [r.evento_id])).toEqual({ datos: { id: ev.ref_riders, plot: [1] } });
  });

  test('marcar_contestada crea el evento con lleno_equipo y pide aceptar las intenciones', async () => {
    expect((await equipo('guardar_solicitud_equipo', POR_CONTESTAR, 1, { fecha: '2027-06-20' }, 'Por la salud de mi mamá', false)).ok).toBe(true);
    expect(await equipo('marcar_contestada', POR_CONTESTAR)).toEqual({ error: 'falta_aceptar' });
    expect((await equipo('guardar_solicitud_equipo', POR_CONTESTAR, 2, { fecha: '2027-06-20' }, 'Por la salud de mi mamá', true)).ok).toBe(true);
    expect((await equipo('marcar_contestada', POR_CONTESTAR)).ok).toBe(true);
    expect(await uno(`select lleno_equipo, contestada_en is not null c from contrataciones where id = $1`, [POR_CONTESTAR])).toEqual({ lleno_equipo: true, c: true });
    expect(await equipo('guardar_solicitud_equipo', POR_CONTESTAR, 3, {}, null, null)).toEqual({ error: 'ya_enviada' });
  });

  test('después de enviar, el cliente ya no cambia la solicitud', async () => {
    expect(await cliente('cliente_guardar', CONTESTADA, { fecha: 'x' }, null, null)).toEqual({ error: 'ya_enviada' });
  });

  test('con intenciones y sin aceptar, cliente_enviar responde falta_aceptar', async () => {
    await cliente('cliente_guardar', POR_CONTESTAR, {}, 'Por los novios', null);
    expect(await cliente('cliente_enviar', POR_CONTESTAR)).toEqual({ error: 'falta_aceptar' });
    await cliente('cliente_guardar', POR_CONTESTAR, {}, 'Por los novios', true);
    expect((await cliente('cliente_enviar', POR_CONTESTAR)).ok).toBe(true);
  });

  test('una solicitud con más de 20 campos o textos muy largos se rechaza', async () => {
    const muchos = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`c${i}`, 'x']));
    expect(await cliente('cliente_guardar', POR_CONTESTAR, muchos, null, null)).toEqual({ error: 'no_valido', motivo: 'solicitud' });
    expect(await cliente('cliente_guardar', POR_CONTESTAR, { a: 'x'.repeat(2001) }, null, null)).toEqual({ error: 'no_valido', motivo: 'solicitud' });
  });
});

describe('documentos', () => {
  test('mandar dos veces el mismo número da choque (R7)', async () => {
    expect((await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, cot())).ok).toBe(true);
    expect((await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, cot())).choque).toBe(true);
  });

  test('sin solicitud contestada no se manda nada', async () => {
    expect(await equipo('emitir_documento', POR_CONTESTAR, 'cotizacion', 1, cot())).toEqual({ error: 'no_valido', motivo: 'sin_contestar' });
  });

  test('un contrato sin cotización aceptada se rechaza', async () => {
    await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, cot());
    expect(await equipo('emitir_documento', CONTESTADA, 'contrato', 1, con())).toEqual({ error: 'no_valido', motivo: 'sin_cotizacion' });
  });

  test('un contrato con otro total se rechaza', async () => {
    const c1 = await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, cot());
    await cliente('cliente_aceptar_cotizacion', CONTESTADA, 1, c1.huella);
    expect(await equipo('emitir_documento', CONTESTADA, 'contrato', 1, con(7000000, [2100000, 4900000]))).toEqual({ error: 'no_valido', motivo: 'total' });
  });

  test('un contrato con cuotas que no suman el total se rechaza', async () => {
    const c1 = await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, cot());
    await cliente('cliente_aceptar_cotizacion', CONTESTADA, 1, c1.huella);
    expect(await equipo('emitir_documento', CONTESTADA, 'contrato', 1, con(7480000, [2244000, 5236001]))).toEqual({ error: 'no_valido', motivo: 'cuotas' });
  });

  test('una cotización con una llave no permitida se rechaza', async () => {
    expect(await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, { ...cot(), tarifa: 'Concierto' })).toEqual({ error: 'no_valido', motivo: 'llave' });
    expect(await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, { ...cot(), personas: 10 })).toEqual({ error: 'no_valido', motivo: 'llave' });
    expect(await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, { ...cot(), cuotas: [] })).toEqual({ error: 'no_valido', motivo: 'llave' });
  });

  test('con donativo, el contrato no lleva cuotas y repite el donativo de la cotización', async () => {
    const { total: _, ...sinTotal } = cot();
    const d = { ...sinTotal, donativo: { sugerido: 500000, cuando: 'al_terminar' } };
    const c1 = await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, d);
    await cliente('cliente_aceptar_cotizacion', CONTESTADA, 1, c1.huella);
    expect(await equipo('emitir_documento', CONTESTADA, 'contrato', 1, { ...d, cuotas: [{ porcentaje: 100, cuando: 'al_firmar', monto: 1 }] })).toEqual({ error: 'no_valido', motivo: 'cuotas' });
    expect((await equipo('emitir_documento', CONTESTADA, 'contrato', 1, { ...d, clausulas: [] })).ok).toBe(true);
  });

  test('aceptar o firmar con una huella vieja, o una versión reemplazada, responde cambio y no escribe', async () => {
    const c1 = await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, cot());
    expect(await cliente('cliente_aceptar_cotizacion', CONTESTADA, 1, 'otra')).toEqual({ error: 'cambio' });
    await equipo('emitir_documento', CONTESTADA, 'cotizacion', 2, cot(8000000));
    expect(await cliente('cliente_aceptar_cotizacion', CONTESTADA, 1, c1.huella)).toEqual({ error: 'cambio' });
    expect(await uno(`select count(*)::int n from documentos where aceptado_en is not null`)).toEqual({ n: 0 });
  });

  test('firmar confirma el evento tentativo y sube su versión; uno confirmado queda igual', async () => {
    const v = (await uno<{ version: number }>(`select version from eventos where id = $1`, [EV_C1])).version;
    const { k1 } = await hastaContrato();
    expect(await cliente('cliente_firmar', CONTESTADA, 1, 'vieja', firma)).toEqual({ error: 'cambio' });
    expect(await cliente('cliente_firmar', CONTESTADA, 1, k1, firma)).toEqual({ ok: true });
    expect(await uno(`select estado, version from eventos where id = $1`, [EV_C1])).toEqual({ estado: 'confirmado', version: v + 1 });
    expect(await paso()).toBe('firmado');
    const f1 = await uno<{ firma: R }>(`select firma from documentos where tipo = 'contrato'`);
    expect(f1.firma.nombre).toBe('Hna. Lucía');
    expect(f1.firma.en).toBeTruthy();

    const r = await equipo('crear_contratacion', MIN_A, EV_A1, {});
    await cliente('cliente_enviar', r.id);
    const va = (await uno<{ version: number }>(`select version from eventos where id = $1`, [EV_A1])).version;
    const h = await hastaContrato(r.id);
    await cliente('cliente_firmar', r.id, 1, h.k1, firma);
    expect(await uno(`select estado, version from eventos where id = $1`, [EV_A1])).toEqual({ estado: 'confirmado', version: va });
  });

  test('con el evento cancelado, aceptar, firmar y mandar responden evento_cancelado sin escribir', async () => {
    const c1 = await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, cot());
    await uno(`update eventos set estado = 'cancelado' where id = $1`, [EV_C1]);
    expect(await cliente('cliente_aceptar_cotizacion', CONTESTADA, 1, c1.huella)).toEqual({ error: 'evento_cancelado' });
    expect(await equipo('emitir_documento', CONTESTADA, 'cotizacion', 2, cot())).toEqual({ error: 'evento_cancelado' });
    expect((await cliente('cliente_abrir', CONTESTADA)).evento_cancelado).toBe(true);
    expect(await uno(`select count(*)::int n from documentos where aceptado_en is not null`)).toEqual({ n: 0 });
  });

  test('una cotización nueva deja reemplazado el contrato sin firmar, y un contrato nuevo al anterior', async () => {
    const { k1 } = await hastaContrato();
    expect(await paso()).toBe('contrato_enviado');
    const c2 = await equipo('emitir_documento', CONTESTADA, 'cotizacion', 2, cot(8000000));
    expect(await paso()).toBe('cotizacion_enviada');
    expect(await cliente('cliente_firmar', CONTESTADA, 1, k1, firma)).toEqual({ error: 'cambio' });
    await cliente('cliente_aceptar_cotizacion', CONTESTADA, 2, c2.huella);
    expect(await paso()).toBe('cotizacion_aceptada');
    const k2 = await equipo('emitir_documento', CONTESTADA, 'contrato', 2, con(8000000, [2400000, 5600000]));
    const k3 = await equipo('emitir_documento', CONTESTADA, 'contrato', 3, con(8000000, [2400000, 5600000]));
    expect(await cliente('cliente_firmar', CONTESTADA, 2, k2.huella, firma)).toEqual({ error: 'cambio' });
    expect(await cliente('cliente_firmar', CONTESTADA, 3, k3.huella, firma)).toEqual({ ok: true });
  });

  test('un documento enviado no se edita y una firma no se reemplaza', async () => {
    const { k1 } = await hastaContrato();
    await cliente('cliente_firmar', CONTESTADA, 1, k1, firma);
    expect(await falla(db, `update documentos set contenido = '{}' where tipo = 'contrato'`)).toMatch(/no se edita/);
    expect(await falla(db, `update documentos set firma = '{"nombre":"otro"}' where tipo = 'contrato'`)).toMatch(/no se edita/);
    expect(await cliente('cliente_firmar', CONTESTADA, 1, k1, { ...firma, nombre: 'Otro' })).toEqual({ ok: true });
    expect((await uno<{ firma: R }>(`select firma from documentos where tipo = 'contrato'`)).firma.nombre).toBe('Hna. Lucía');
  });

  test('firmado con cambio: contrato v2, y también una cotización nueva', async () => {
    const { k1 } = await hastaContrato();
    await cliente('cliente_firmar', CONTESTADA, 1, k1, firma);
    const k2 = await equipo('emitir_documento', CONTESTADA, 'contrato', 2, con());
    expect(k2.ok).toBe(true);
    expect(await paso()).toBe('firmado_con_cambio');
    expect(await uno(`select reemplazado_por from documentos where tipo = 'contrato' and numero = 1`)).toEqual({ reemplazado_por: null });
    expect(await cliente('cliente_firmar', CONTESTADA, 2, k2.huella, firma)).toEqual({ ok: true });
    expect((await uno<{ r: string }>(`select reemplazado_por r from documentos where tipo = 'contrato' and numero = 1`)).r).toBeTruthy();
    expect(await paso()).toBe('firmado');
    expect(await uno(`select estado from eventos where id = $1`, [EV_C1])).toEqual({ estado: 'confirmado' });

    await equipo('emitir_documento', CONTESTADA, 'cotizacion', 2, cot(9000000));
    expect(await paso()).toBe('firmado_con_cambio');
  });

  test('una contratación cerrada no manda ni firma', async () => {
    const { k1 } = await hastaContrato();
    await uno(`update contrataciones set cerrada_en = now() where id = $1`, [CONTESTADA]);
    expect(await paso()).toBe('cerrada');
    expect(await equipo('emitir_documento', CONTESTADA, 'cotizacion', 2, cot())).toEqual({ error: 'cerrada' });
    expect(await cliente('cliente_firmar', CONTESTADA, 1, k1, firma)).toEqual({ error: 'link_no_sirve' });
  });
});

describe('el evento y los ajustes', () => {
  test('pasar_al_evento con una fecha nueva pasa a "por reconfirmar" a quien ya confirmó', async () => {
    const r = await equipo('crear_contratacion', MIN_A, EV_A1, {});
    await cliente('cliente_guardar', r.id, { fecha: '2027-02-20', lugar: 'Otro', ciudad: '' }, null, null);
    await cliente('cliente_enviar', r.id);
    expect((await equipo('pasar_al_evento', r.id, ['fecha'])).ok).toBe(true);
    expect(await uno(`select fecha::text, lugar from eventos where id = $1`, [EV_A1])).toEqual({ fecha: '2027-02-20', lugar: 'Auditorio Centro' });
    expect(await uno(`select estado from invitaciones where evento_id = $1 and membresia_id = $2`, [EV_A1, JUAN])).toEqual({ estado: 'por_reconfirmar' });
    expect((await equipo('pasar_al_evento', r.id, ['lugar'])).ok).toBe(true);
    expect(await uno(`select lugar from eventos where id = $1`, [EV_A1])).toEqual({ lugar: 'Otro' });
  });

  test('pasar_al_evento con una fecha que no se entiende responde fecha_no_valida', async () => {
    const r = await equipo('crear_contratacion', MIN_A, EV_A1, {});
    await cliente('cliente_guardar', r.id, { fecha: 'pronto' }, null, null);
    await cliente('cliente_enviar', r.id);
    expect(await equipo('pasar_al_evento', r.id, ['fecha'])).toEqual({ error: 'fecha_no_valida' });
  });

  test('el borrador choca con otra versión', async () => {
    expect((await equipo('guardar_borrador', CONTESTADA, 1, { modo: 'precio' })).version).toBe(2);
    expect((await equipo('guardar_borrador', CONTESTADA, 1, { modo: 'donativo' })).choque).toBe(true);
  });

  test('un plan que no suma 100 se rechaza, y dias solo va con dias_antes', async () => {
    const v = (await uno<{ version: number }>('select version from contratacion_ajustes')).version;
    expect(await equipo('guardar_ajustes_contratacion', MIN_A, v, { plan_pagos: [{ porcentaje: 50, cuando: 'al_firmar' }] })).toEqual({ error: 'no_valido', motivo: 'plan' });
    expect(await equipo('guardar_ajustes_contratacion', MIN_A, v, { plan_pagos: [{ porcentaje: 100, cuando: 'al_firmar', dias: 3 }] })).toEqual({ error: 'no_valido', motivo: 'plan' });
    expect(await equipo('guardar_ajustes_contratacion', MIN_A, v, { url_aviso_privacidad: 'javascript:alert(1)' })).toEqual({ error: 'no_valido', motivo: 'url' });
    expect((await equipo('guardar_ajustes_contratacion', MIN_A, v, { plan_pagos: [{ porcentaje: 50, cuando: 'dias_antes', dias: 7 }, { porcentaje: 50, cuando: 'al_terminar' }] })).ok).toBe(true);
  });

  test('un ministerio sin ajustes los crea al guardar', async () => {
    await uno(`delete from contratacion_ajustes`);
    expect(await equipo('guardar_ajustes_contratacion', MIN_A, null, { encendida: true })).toEqual({ ok: true, version: 2 });
  });

  test('una tarifa con personas repetidas se rechaza', async () => {
    expect(await equipo('guardar_tarifa', MIN_A, null, null, { nombre: 'X', filas: [{ personas: 8, por_persona: 1 }, { personas: 8, por_persona: 2 }] })).toEqual({ error: 'no_valido', motivo: 'filas' });
    expect(await equipo('guardar_tarifa', MIN_A, null, null, { nombre: 'X', filas: [{ personas: 0, por_persona: 1 }] })).toEqual({ error: 'no_valido', motivo: 'filas' });
    expect(await equipo('guardar_tarifa', MIN_A, null, null, { nombre: 'X', filas: [{ personas: 'ocho', por_persona: 1 }] })).toEqual({ error: 'no_valido', motivo: 'filas' });
    expect((await equipo('guardar_tarifa', MIN_A, null, null, { nombre: 'Retiro', filas: [{ personas: 6, por_persona: 400000 }] })).ok).toBe(true);
  });

  test('guardar_clausula rechaza un hecho que no existe', async () => {
    expect(await equipo('guardar_clausula', MIN_A, null, null, { titulo: 'X', texto: 'Y', aplica: ['boda'] })).toEqual({ error: 'no_valido', motivo: 'aplica' });
    expect((await equipo('guardar_clausula', MIN_A, null, null, { titulo: 'X', texto: 'Y', aplica: ['misa', 'varios_dias'] })).ok).toBe(true);
  });

  test('0008: acepta el otro lado de cada tema y rechaza lo que nunca sale', async () => {
    const g = (aplica: string[]) => equipo('guardar_clausula', MIN_A, null, null, { titulo: 'X', texto: 'Y', aplica });
    expect((await g(['sin_misa', 'hospedaje_ministerio', 'un_dia'])).ok).toBe(true);
    const no = { error: 'no_valido', motivo: 'aplica' };
    expect(await g(['sonido_lugar', 'sonido_ministerio'])).toEqual(no);
    expect(await g(['anticipo', 'donativo'])).toEqual(no);
    expect(await g(['misa', 'sin_misa'])).toEqual(no);
    expect(await g(['siempre', 'misa'])).toEqual(no);
    expect((await g(['siempre'])).ok).toBe(true);
    expect((await g([])).ok).toBe(true);
  });

  test('0009: "¿Quién pone qué?" guarda lo normal y los renglones propios, y rechaza lo que no es', async () => {
    const v = (await uno<{ version: number }>('select version from contratacion_ajustes')).version;
    const g = (quien_pone: unknown) => equipo('guardar_ajustes_contratacion', MIN_A, v, { quien_pone });
    const no = { error: 'no_valido', motivo: 'quien_pone' };
    expect(await g({ normal: { pa: 'el lugar' }, extra: [] })).toEqual(no);
    expect(await g({ normal: {}, extra: [{ id: 'luz', nombre: 'Iluminación' }] })).toEqual(no);
    expect(await g({ normal: {}, extra: [{ id: 'x_luz', nombre: '  ' }] })).toEqual(no);
    expect(await g([])).toEqual(no);
    const bien = { normal: { pa: 'ministerio', comidas: 'organizador', x_luz: 'no_aplica' }, extra: [{ id: 'x_luz', nombre: 'Iluminación' }] };
    expect((await g(bien)).ok).toBe(true);
    expect((await uno<{ quien_pone: unknown }>('select quien_pone from contratacion_ajustes')).quien_pone).toEqual(bien);
  });

  test('0009: la cotización y el contrato aceptan quien_pone con dos listas', async () => {
    const qp = { organizador: ['Bocinas (PA)'], ministerio: ['Micrófonos'] };
    expect(await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, { ...cot(), quien_pone: 'todo' })).toEqual({ error: 'no_valido', motivo: 'quien_pone' });
    expect((await equipo('emitir_documento', CONTESTADA, 'cotizacion', 1, { ...cot(), quien_pone: qp })).ok).toBe(true);
  });
});
