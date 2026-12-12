// Archivo 8 del plan: reglas por fila, permisos, versiones, historial, reconfirmar, avisos, borrar datos, subir y link.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, test } from 'vitest';
import { como, falla, filas, nuevaBase, type Base } from './pglite';

const LIDER_A = '11111111-1111-1111-1111-111111111111';
const COORD_A = '22222222-2222-2222-2222-222222222222';
const LIDER_B = '33333333-3333-3333-3333-333333333333';
const NADIE = '44444444-4444-4444-4444-444444444444';
const MIN_A = 'aaaaaaaa-0000-0000-0000-000000000000';
const MIN_B = 'bbbbbbbb-0000-0000-0000-000000000000';
const EV_A1 = 'e0000000-0000-0000-0000-00000000000a';
const EV_B1 = 'e0000000-0000-0000-0000-0000000000b1';
const JUAN = 'a0000000-0000-0000-0000-000000000001';
const JUAN2 = 'a0000000-0000-0000-0000-000000000002';
const ANA = 'a0000000-0000-0000-0000-000000000003';
const PEDRO = 'a0000000-0000-0000-0000-000000000004';
const LUIS = 'a0000000-0000-0000-0000-000000000005';

let db: Base;
beforeEach(async () => {
  db = await nuevaBase(true);
});

const uno = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await filas<T>(db, sql, p))[0];
const estado = async (mem: string, ev = EV_A1) =>
  (await uno<{ estado: string }>(`select estado from invitaciones where evento_id = $1 and membresia_id = $2`, [ev, mem]))
    ?.estado;

describe('ver y no ver', () => {
  test('un líder ve solo su ministerio', async () => {
    await como(db, LIDER_A);
    expect((await filas(db, 'select id from ministerios')).map((r) => r.id)).toEqual([MIN_A]);
    expect((await filas(db, 'select id from eventos')).length).toBe(2);
  });

  test('el ministerio A no ve nada de B, tampoco por avisos_rider', async () => {
    await como(db, LIDER_A);
    expect(await filas(db, 'select * from membresias where ministerio_id = $1', [MIN_B])).toEqual([]);
    expect(await filas(db, 'select * from invitaciones where evento_id = $1', [EV_B1])).toEqual([]);
    expect(await filas(db, 'select * from avisos_rider where ministerio_id = $1', [MIN_B])).toEqual([]);
    await como(db, NADIE);
    expect(await filas(db, 'select * from ministerios')).toEqual([]);
    expect(await filas(db, 'select * from avisos_rider')).toEqual([]);
  });

  test('anon no lee ninguna tabla ni vista', async () => {
    await como(db, 'anon');
    for (const t of ['ministerios', 'membresias', 'eventos', 'invitaciones', 'personas', 'dispositivos', 'avisos_rider'])
      expect(await falla(db, `select * from ${t}`)).toMatch(/permission denied/);
  });

  test('personas y dispositivos no se leen desde el navegador', async () => {
    await como(db, LIDER_A);
    expect(await falla(db, 'select * from personas')).toMatch(/permission denied/);
    expect(await falla(db, 'select * from dispositivos')).toMatch(/permission denied/);
  });

  test('lo borrado no se devuelve', async () => {
    await como(db, LIDER_A);
    await db.query('select borrar_membresia($1)', [LUIS]);
    await db.query('select borrar_evento($1)', ['e0000000-0000-0000-0000-00000000000b']);
    expect(await filas(db, 'select id from membresias where id = $1', [LUIS])).toEqual([]);
    expect((await filas(db, 'select id from eventos')).length).toBe(1);
  });
});

describe('qué puede hacer una coordinadora', () => {
  beforeEach(async () => como(db, COORD_A));

  test('no puede', async () => {
    expect((await db.query('delete from ministerios where id = $1', [MIN_A])).affectedRows).toBe(0);
    expect(await falla(db, `insert into cuentas_ministerio values ($1, $2, 'lider')`, [COORD_A, MIN_A])).toMatch(
      /permission denied/,
    );
    expect(await falla(db, 'update eventos set link_generacion = 0 where id = $1', [EV_A1])).toMatch(/permission denied/);
    expect(await falla(db, `update invitaciones set estado = 'confirmo'`)).toMatch(/permission denied/);
    expect(await falla(db, `update eventos set fecha = '2030-01-01' where id = $1`, [EV_A1])).toMatch(/permission denied/);
    expect(await falla(db, 'select borrar_datos_persona($1)', [JUAN])).toMatch(/sin permiso/);
    expect(await falla(db, 'select link_abrir($1)', [EV_A1])).toMatch(/permission denied/);
    expect(await falla(db, `select contestar_link($1,$2,'voy','',  'x', false, 'grupo')`, [EV_A1, LUIS])).toMatch(
      /permission denied/,
    );
  });

  test('sí puede', async () => {
    const r = await uno<{ r: { id: string; ref_riders: string } }>(
      `select crear_membresia($1, '{"tipo":"musico","nombre_mostrar":"Nuevo","ficha":{}}') as r`,
      [MIN_A],
    );
    expect(r.r.ref_riders).toBe(r.r.id); // nace en Management: usa su uuid
    expect((await uno<{ orden: number }>('select orden from membresias where id = $1', [r.r.id])).orden).toBe(5); // al final
    await db.query('select comitiva_poner($1, $2)', [EV_A1, r.r.id]);
    expect(await estado(r.r.id)).toBe('sin_contestar');
    await db.query('select comitiva_quitar($1, $2)', [EV_A1, r.r.id]);
    expect(await estado(r.r.id)).toBe('retirada');
    await db.query('select comitiva_poner($1, $2)', [EV_A1, r.r.id]);
    expect(await estado(r.r.id)).toBe('sin_contestar');
    const inv = await uno<{ id: string }>('select id from invitaciones where membresia_id = $1', [LUIS]);
    await db.query(`select marcar_respuesta($1, 'confirmo')`, [inv.id]);
    expect(await estado(LUIS)).toBe('confirmo');
    const g = await uno<{ g: { ok: boolean } }>(
      `select guardar_evento($1, 'ev_nuevo', '{"nombre":"Nuevo"}', null, '{"id":"ev_nuevo"}', null) as g`,
      [MIN_A],
    );
    expect(g.g.ok).toBe(true);
    await db.query(`update eventos set enviado_al_grupo_en = now() where id = $1`, [EV_A1]);
    await db.query(`insert into pendientes (evento_id, texto) values ($1, 'Comprar cuerdas')`, [EV_A1]);
  });

  test('no puede tocar otro ministerio', async () => {
    expect(await falla(db, `select crear_membresia($1, '{"tipo":"musico"}')`, [MIN_B])).toMatch(/sin permiso/);
    expect(await falla(db, `select guardar_evento($1, 'x', '{}', null, null, null)`, [MIN_B])).toMatch(/sin permiso/);
    expect(await falla(db, 'select comitiva_poner($1, $2)', [EV_A1, 'b0000000-0000-0000-0000-000000000001'])).toMatch(
      /sin permiso/,
    );
  });
});

describe('versiones', () => {
  beforeEach(async () => como(db, LIDER_A));

  test('guardar_membresia con versión vieja regresa choque y no escribe', async () => {
    const ok = await uno<{ r: { ok: boolean; version: number } }>(
      `select guardar_membresia($1, 1, '{"nombre_mostrar":"Juan R."}') as r`,
      [JUAN],
    );
    expect(ok.r).toEqual({ ok: true, version: 2 });
    const ch = await uno<{ r: { choque: boolean } }>(`select guardar_membresia($1, 1, '{"nombre_mostrar":"Otro"}') as r`, [JUAN]);
    expect(ch.r.choque).toBe(true);
    expect((await uno<{ n: string }>('select nombre_mostrar n from membresias where id = $1', [JUAN])).n).toBe('Juan R.');
  });

  test('guardar_evento: dos partes o ninguna; base = null no choca con el tablero', async () => {
    // Management cambia el nombre (sube la versión de los datos base)…
    await db.query(`select guardar_evento($1, 'ev_a1', '{"nombre":"Concierto A2"}', 1, null, null)`, [MIN_A]);
    // …una escritura con la versión vieja de base no escribe ninguna de las dos partes.
    const ch = await uno<{ r: { choque?: boolean } }>(
      `select guardar_evento($1, 'ev_a1', '{"nombre":"X"}', 1, '{"id":"ev_a1","cambio":1}', 1) as r`,
      [MIN_A],
    );
    expect(ch.r.choque).toBe(true);
    expect((await uno<{ d: { cambio?: number } }>('select datos d from evento_rider where evento_id = $1', [EV_A1])).d.cambio).toBe(
      undefined,
    );
    // Solo lo técnico (base = null) no revisa la versión de los datos base: no choca.
    const ok = await uno<{ r: { ok?: boolean } }>(
      `select guardar_evento($1, 'ev_a1', null, null, '{"id":"ev_a1","cambio":1}', 1) as r`,
      [MIN_A],
    );
    expect(ok.r.ok).toBe(true);
  });

  test('borrar marca borrado_en y pasa sus invitaciones a retirada', async () => {
    await db.query('select borrar_membresia($1)', [JUAN]);
    await como(db);
    expect((await uno<{ b: string | null }>('select borrado_en b from membresias where id = $1', [JUAN])).b).not.toBeNull();
    expect(await estado(JUAN)).toBe('retirada');
  });
});

describe('historial', () => {
  test('cada invitación nueva y cada cambio de estado deja una sola línea, y no se edita', async () => {
    await como(db, LIDER_A);
    const antes = (await filas(db, 'select * from historial_invitacion')).length;
    await db.query('select comitiva_poner($1, $2)', [EV_A1, 'a0000000-0000-0000-0000-000000000005']); // ya estaba: sin cambio
    const inv = await uno<{ id: string }>('select id from invitaciones where membresia_id = $1', [LUIS]);
    await db.query(`select marcar_respuesta($1, 'declino')`, [inv.id]);
    const h = await filas<{ estado: string; canal: string }>(db, 'select estado, canal from historial_invitacion where invitacion_id = $1 order by id',
      [inv.id],
    );
    expect(h.at(-1)).toEqual({ estado: 'declino', canal: 'lider' });
    expect((await filas(db, 'select * from historial_invitacion')).length).toBe(antes + 1);
    expect(await falla(db, 'update historial_invitacion set canal = $1', ['grupo'])).toMatch(/permission denied/);
    expect(await falla(db, 'delete from historial_invitacion')).toMatch(/permission denied/);
  });
});

describe('reconfirmar', () => {
  beforeEach(async () => como(db, LIDER_A));

  test('cambiar la hora pasa a por_reconfirmar, guarda cambio_anterior y regresarla los devuelve', async () => {
    expect((await uno<{ n: number }>(`select reconfirmarian($1, '{"hora_llegada":"18:00"}') n`, [EV_A1])).n).toBe(2);
    await db.query(`select guardar_evento($1, 'ev_a1', '{"hora_llegada":"18:00"}', 1, null, null)`, [MIN_A]);
    expect(await estado(JUAN)).toBe('por_reconfirmar');
    expect(await estado(ANA)).toBe('por_reconfirmar');
    expect(await estado(JUAN2)).toBe('declino');
    expect(await estado(LUIS)).toBe('sin_contestar');
    const ev = await uno<{ c: { hora_llegada: string } }>('select cambio_anterior c from eventos where id = $1', [EV_A1]);
    expect(ev.c.hora_llegada).toBe('17:00');
    await db.query(`select guardar_evento($1, 'ev_a1', '{"hora_llegada":"17:00"}', 2, null, null)`, [MIN_A]);
    expect(await estado(JUAN)).toBe('confirmo');
    expect(await estado(ANA)).toBe('confirmo');
  });

  test('si nadie ha confirmado, completar el lugar no deja "qué cambió" (0010)', async () => {
    await db.query(`select guardar_evento($1, 'ev_nuevo', '{"nombre":"Retiro"}', null, null, null)`, [MIN_A]);
    const { id, version } = await uno<{ id: string; version: number }>(`select id, version from eventos where ref_riders = 'ev_nuevo'`);
    await db.query(`select comitiva_poner($1, $2)`, [id, LUIS]);
    await db.query(`select guardar_evento($1, 'ev_nuevo', '{"lugar":"Ameca, Jal."}', $2, null, null)`, [MIN_A, version]);
    const ev = await uno<{ c: unknown; lugar: string }>('select cambio_anterior c, lugar from eventos where id = $1', [id]);
    expect(ev.lugar).toBe('Ameca, Jal.');
    expect(ev.c).toBeNull();
    expect(await estado(LUIS, id)).toBe('sin_contestar');
  });

  test('guardar el mismo valor no hace nada', async () => {
    await db.query(`select guardar_evento($1, 'ev_a1', '{"hora_llegada":"17:00","lugar":"Auditorio Centro"}', 1, null, null)`, [
      MIN_A,
    ]);
    expect(await estado(JUAN)).toBe('confirmo');
    expect((await uno<{ c: unknown }>('select cambio_anterior c from eventos where id = $1', [EV_A1])).c).toBeNull();
  });
});

describe('avisos del rider', () => {
  test('los tres tipos del seed, y ninguno para por_reconfirmar', async () => {
    await como(db, LIDER_A);
    const avisos = async () =>
      (await filas<{ ref_riders_persona: string; aviso: string }>(db, 'select ref_riders_persona, aviso from avisos_rider where evento_id = $1 order by ref_riders_persona',
        [EV_A1],
      )).map((a) => `${a.ref_riders_persona}:${a.aviso}`);
    expect(await avisos()).toEqual(['eq_ana:confirmo_y_no_esta', 'int_juan2:declino_y_sigue', 'int_pedro:retirada_y_sigue']);
    await db.query(`select guardar_evento($1, 'ev_a1', '{"lugar":"Otro"}', 1, null, null)`, [MIN_A]);
    expect(await avisos()).toEqual(['int_juan2:declino_y_sigue', 'int_pedro:retirada_y_sigue']); // Ana pasó a por_reconfirmar
  });
});

describe('borrar sus datos', () => {
  test('solo el líder; no queda nada personal y el historial sigue', async () => {
    const hAntes = (await filas(db, 'select * from historial_invitacion')).length; // como dueño: todas las filas
    await como(db, LIDER_A);
    for (const m of [JUAN, ANA]) await db.query('select borrar_datos_persona($1)', [m]);
    await como(db);
    const mem = await filas<{ n: string; c: string | null; f: unknown }>(db, 'select nombre_mostrar n, contacto c, ficha f from membresias where id in ($1, $2)',
      [JUAN, ANA],
    );
    expect(mem.every((m) => m.n === 'Persona borrada' && m.c === null)).toBe(true);
    const todo = JSON.stringify(
      await filas(db, `select (select json_agg(datos) from evento_rider) r, (select json_agg(datos) from evento_versiones) v,
                              (select json_agg(nota) from invitaciones where membresia_id = $1) n`, [JUAN]),
    );
    // El rider de B no tiene nombres en su bloque, así que "Juan Ramírez" no debe quedar en ningún lado.
    for (const dato of ['Juan Ramírez', 'Ana Torres', '5553333333', 'llego tarde']) expect(todo).not.toContain(dato);
    expect((await filas(db, 'select * from historial_invitacion')).length).toBe(hAntes);
    expect(
      (await uno<{ n: string }>(`select nombre_mostrar n from membresias where id = 'b0000000-0000-0000-0000-000000000001'`)).n,
    ).toBe('Juan Ramírez');
  });
});

describe('arreglos de la auditoría (0011)', () => {
  beforeEach(async () => como(db, LIDER_A));
  const versionRider = async (ev = EV_A1) =>
    (await uno<{ v: number }>('select version v from evento_rider where evento_id = $1', [ev])).v;

  test('E4: borrar sus datos sube la versión del rider, y un Riders abierto choca en vez de reescribirlo', async () => {
    const antes = await versionRider();
    await db.query('select borrar_datos_persona($1)', [JUAN]);
    expect(await versionRider()).toBe(antes + 1);
    const r = await uno<{ r: { choque?: boolean } }>(
      `select guardar_evento($1, 'ev_a1', null, null, '{"id":"ev_a1","participaciones":[{"integranteId":"int_juan","nombre":"Juan Ramírez"}]}', $2) as r`,
      [MIN_A, antes],
    );
    expect(r.r.choque).toBe(true);
  });

  test('SEG-2: no se crea un invitado en el evento de otro ministerio', async () => {
    expect(
      await falla(db, `select crear_membresia($1, jsonb_build_object('tipo','musico','solo_evento_id',$2::text))`, [MIN_A, EV_B1]),
    ).toMatch(/sin permiso/);
    await como(db);
    expect((await filas(db, `select id from membresias where solo_evento_id = $1`, [EV_B1])).length).toBe(0);
  });

  test('CI-4: guardar en un evento borrado es choque y no escribe', async () => {
    const v = await versionRider();
    await db.query('select borrar_evento($1)', [EV_A1]);
    const r = await uno<{ r: { choque?: boolean } }>(
      `select guardar_evento($1, 'ev_a1', null, null, '{"id":"ev_a1","cambio":1}', $2) as r`,
      [MIN_A, v],
    );
    expect(r.r.choque).toBe(true);
    await como(db);
    expect((await uno<{ d: { cambio?: number } }>('select datos d from evento_rider where evento_id = $1', [EV_A1])).d.cambio).toBe(
      undefined,
    );
  });

  test('RC-3: borrar el evento borra a sus invitados de ese solo evento, y no a los de planta', async () => {
    const r = await uno<{ r: { id: string } }>(
      `select crear_membresia($1, jsonb_build_object('tipo','musico','nombre_mostrar','Pedro invitado','solo_evento_id',$2::text)) as r`,
      [MIN_A, EV_A1],
    );
    await db.query('select borrar_evento($1)', [EV_A1]);
    await como(db);
    const b = async (id: string) => (await uno<{ b: string | null }>('select borrado_en b from membresias where id = $1', [id])).b;
    expect(await b(r.r.id)).not.toBeNull();
    expect(await b(JUAN)).toBeNull();
  });

  test('SE-3: si cambia el lugar sin mapa nuevo, se quita el mapa viejo; con mapa nuevo, se queda el nuevo', async () => {
    await db.query(`select guardar_evento($1, 'ev_a1', '{"lugar":"Arena","lugar_maps_url":"https://maps.app/arena"}', 1, null, null)`, [
      MIN_A,
    ]);
    const mapa = async () => (await uno<{ u: string | null }>('select lugar_maps_url u from eventos where id = $1', [EV_A1])).u;
    expect(await mapa()).toBe('https://maps.app/arena');
    await db.query(`select guardar_evento($1, 'ev_a1', '{"lugar":"Teatro"}', 2, null, null)`, [MIN_A]); // como Management
    expect(await mapa()).toBeNull();
    await db.query(`select guardar_evento($1, 'ev_a1', '{"lugar":"Foro","lugar_maps_url":"https://maps.app/foro"}', 3, null, null)`, [
      MIN_A,
    ]);
    expect(await mapa()).toBe('https://maps.app/foro');
    await db.query(`select guardar_evento($1, 'ev_a1', '{"nombre":"Otro nombre"}', 4, null, null)`, [MIN_A]); // sin cambiar el lugar
    expect(await mapa()).toBe('https://maps.app/foro');
  });
});

describe('subir los datos de Riders', () => {
  const respaldo = JSON.parse(readFileSync(new URL('./respaldo-prueba.json', import.meta.url), 'utf8'));

  test('mismos integrantes, eventos y versiones que trae el respaldo, ningún aviso, y no se duplica', async () => {
    await como(db, NADIE);
    const r = await uno<{ r: { subidos: string[]; ya_estaban: string[] } }>('select subir_riders($1) r', [
      { ministerios: respaldo.ministerios, instrumentos: {} },
    ]);
    expect(r.r.subidos.length).toBe(respaldo.ministerios.length);
    for (const mi of respaldo.ministerios) {
      const m = await uno<{ id: string }>('select id from ministerios where ref_riders = $1', [mi.id]);
      const mem = await filas<{ ref_riders: string }>(db, 'select ref_riders from membresias where ministerio_id = $1 order by tipo desc, orden', [m.id]);
      expect(mem.map((x) => x.ref_riders)).toEqual([...mi.integrantes.map((i: { id: string }) => i.id), ...(mi.equipo ?? []).map((i: { id: string }) => i.id)]);
      const evs = await filas<{ ref_riders: string }>(db, 'select ref_riders from eventos where ministerio_id = $1 order by orden', [m.id]);
      expect(evs.map((x) => x.ref_riders)).toEqual(mi.eventos.map((e: { id: string }) => e.id));
      const vers = await filas(db, 'select v.* from evento_versiones v join eventos e on e.id = v.evento_id where e.ministerio_id = $1', [m.id]);
      expect(vers.length).toBe(mi.eventos.reduce((n: number, e: { versiones: unknown[] }) => n + e.versiones.length, 0));
    }
    expect(await filas(db, 'select * from avisos_rider')).toEqual([]);
    const r2 = await uno<{ r: { subidos: string[]; ya_estaban: string[] } }>('select subir_riders($1) r', [
      { ministerios: respaldo.ministerios, instrumentos: {} },
    ]);
    expect(r2.r.subidos).toEqual([]);
    expect(r2.r.ya_estaban.length).toBe(respaldo.ministerios.length);
  });

  test('la fecha que no se entiende queda vacía y marcada; la vacía, sin marca', async () => {
    await como(db, NADIE);
    await db.query('select subir_riders($1)', [{ ministerios: respaldo.ministerios }]);
    const e = await filas<{ fecha: string | null; m: boolean; h: string | null }>(db, 'select fecha::text, fecha_por_revisar m, hora_llegada::text h from eventos order by ministerio_id, orden',
    );
    expect(e.filter((x) => x.m).length).toBe(1);
    expect(e.some((x) => x.fecha === '2027-02-13' && x.h === '17:00:00')).toBe(true);
    const r = await uno<{ d: { fecha: string } }>(`select datos d from evento_rider r join eventos e on e.id = r.evento_id where e.fecha_por_revisar`);
    expect(r.d.fecha).toBe('el sábado que viene'); // el texto original se conserva
  });
});

describe('el link del músico (service_role)', () => {
  beforeEach(async () => como(db, 'service_role'));

  test('abrir no escribe y muestra nombres de pila con inicial si se repiten', async () => {
    const hAntes = (await filas(db, 'select * from historial_invitacion')).length;
    const r = await uno<{ r: { comitiva: { nombre: string }[]; evento: { horaLlegada: string }; error?: string } }>(
      'select link_abrir($1) r',
      [EV_A1],
    );
    expect(r.r.comitiva.map((c) => c.nombre)).toEqual(['Juan R.', 'Juan P.', 'Ana', 'Luis']); // Pedro está retirado
    expect(r.r.evento.horaLlegada).toBe('17:00');
    expect(JSON.stringify(r.r)).not.toMatch(/5551111111|llego tarde|confirmo/);
    // Las notas del evento sí van (las del rider); las internas nunca.
    await db.query(`update eventos set notas = 'Entrada por la puerta 3', notas_internas = 'secreto interno' where id = $1`, [EV_A1]);
    const n = await uno<{ r: { evento: { notas: string | null } } }>('select link_abrir($1) r', [EV_A1]);
    expect(n.r.evento.notas).toBe('Entrada por la puerta 3');
    expect(JSON.stringify(n.r)).not.toMatch(/secreto interno/);
    expect((await filas(db, 'select * from historial_invitacion')).length).toBe(hAntes);
  });

  test('contestar: un solo renglón de historial y "contestó otro" en sus 4 casos', async () => {
    const contestar = (mem: string, huella: string, noEsYo = false, canal = 'grupo') =>
      db.query(`select contestar_link($1, $2, 'voy', '', $3, $4, $5)`, [EV_A1, mem, huella, noEsYo, canal]);
    const otro = async (mem: string) =>
      (await uno<{ o: boolean }>('select contesto_otro o from invitaciones where evento_id = $1 and membresia_id = $2', [EV_A1, mem])).o;

    await contestar(LUIS, 'disp-luis');
    expect(await estado(LUIS)).toBe('confirmo');
    expect(await otro(LUIS)).toBe(false); // navegador nuevo: sin aviso
    const h = await filas<{ canal: string }>(db, 'select canal from historial_invitacion h join invitaciones i on i.id = h.invitacion_id where i.membresia_id = $1 order by h.id',
      [LUIS],
    );
    expect(h.at(-1)?.canal).toBe('grupo');

    await contestar(JUAN2, 'disp-luis'); // 1. dispositivo ligado a otra persona
    expect(await otro(JUAN2)).toBe(true);
    await contestar(JUAN2, 'disp-juan2'); // 3. desde su propio dispositivo (nuevo): se apaga
    expect(await otro(JUAN2)).toBe(false);
    await contestar(JUAN2, 'disp-juan2', true); // 2. "¿No eres…?"
    expect(await otro(JUAN2)).toBe(true);
    await contestar(JUAN2, 'cualquiera', false, 'personal'); // 4. su link personal: se apaga
    expect(await otro(JUAN2)).toBe(false);
  });

  test('mi invitación: vacío desde otro dispositivo; estado sin nota desde el suyo o el link personal', async () => {
    await db.query(`select contestar_link($1, $2, 'no_puedo', 'estoy enfermo', 'disp-luis', false, 'grupo')`, [EV_A1, LUIS]);
    expect((await uno<{ r: object }>('select link_mi_invitacion($1, $2, $3, false) r', [EV_A1, LUIS, 'otro'])).r).toEqual({});
    const suyo = await uno<{ r: object }>('select link_mi_invitacion($1, $2, $3, false) r', [EV_A1, LUIS, 'disp-luis']);
    expect(suyo.r).toEqual({ estado: 'declino', contestoOtro: false });
    const personal = await uno<{ r: object }>('select link_mi_invitacion($1, $2, $3, true) r', [EV_A1, LUIS, 'otro']);
    expect(JSON.stringify(personal.r)).not.toContain('enfermo');
  });

  test('fuera de la comitiva no entra; retirada recibe ya_no_estas; cancelado lo dice', async () => {
    const r1 = await uno<{ r: { error: string } }>(`select contestar_link($1, $2, 'voy', '', 'd', false, 'grupo') r`, [
      EV_A1,
      'b0000000-0000-0000-0000-000000000001',
    ]);
    expect(r1.r.error).toBe('no_estas_en_la_comitiva');
    const r2 = await uno<{ r: { error: string } }>(`select contestar_link($1, $2, 'voy', '', 'd', false, 'grupo') r`, [EV_A1, PEDRO]);
    expect(r2.r.error).toBe('ya_no_estas');
    const inv = await uno<{ id: string }>('select id from invitaciones where membresia_id = $1', [PEDRO]);
    expect((await uno<{ r: { error: string } }>('select link_abrir($1, $2) r', [EV_A1, inv.id])).r.error).toBe('ya_no_estas');
    await como(db);
    await db.query(`update eventos set estado = 'cancelado' where id = $1`, [EV_A1]);
    await como(db, 'service_role');
    expect((await uno<{ r: { error: string } }>('select link_abrir($1) r', [EV_A1])).r.error).toBe('evento_cancelado');
  });
});

test('crear_ministerio deja al usuario como líder', async () => {
  await como(db, NADIE);
  const m = (await uno<{ m: string }>(`select crear_ministerio('min_nuevo', '{"nombre":"Nuevo"}') m`)).m;
  expect((await uno<{ rol: string }>('select rol from cuentas_ministerio where ministerio_id = $1', [m])).rol).toBe('lider');
  await como(db, LIDER_B);
  expect(await filas(db, 'select * from ministerios where id = $1', [m])).toEqual([]);
});
