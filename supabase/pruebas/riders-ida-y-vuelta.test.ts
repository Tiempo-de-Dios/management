// Archivo 34 del plan: los datos de Riders suben al servidor y regresan idénticos (canales, plot y versiones).
// Usa servidor.ts de Riders sobre PGlite. Riders no depende de este repo para compilar.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { inputList } from '../../../app-riders/app/src/calc';
import type { AppData } from '../../../app-riders/app/src/model';
import { migrar } from '../../../app-riders/app/src/store';
import { armarAppData, cambiosParaGuardar, paraSubir, type Filas } from '../../../app-riders/app/src/servidor';
import { como, filas, nuevaBase, type Base } from './pglite';

const USUARIO = '44444444-4444-4444-4444-444444444444';

/** Lo mismo que pide el modo servidor de Riders, con las reglas por fila del usuario. */
async function leerFilas(db: Base): Promise<Filas> {
  return {
    ministerios: await filas(db, `select id, ref_riders, nombre, contacto, descripcion, alcance, marca, archivado, datos, version from ministerios order by nombre`),
    roles: await filas(db, `select ministerio_id, rol from cuentas_ministerio where user_id = $1`, [USUARIO]),
    membresias: await filas(db, `select id, ministerio_id, tipo, ref_riders, nombre_mostrar, instrumento_funcion, contacto, orden, ficha, solo_evento_id, version from membresias`),
    eventos: await filas(db, `select id, ministerio_id, ref_riders, nombre, lugar, lugar_maps_url, fecha::text, fecha_fin::text, to_char(hora_llegada, 'HH24:MI') hora_llegada,
                                     notas, notas_internas, archivado, orden, fecha_por_revisar, version from eventos`),
    riders: await filas(db, `select evento_id, datos, version from evento_rider`),
    versiones: await filas(db, `select evento_id, numero, datos from evento_versiones`),
  } as Filas;
}

/** Lo que Riders trata igual: lista vacía = sin lista, texto vacío = sin texto, falso = sin marca. */
function normal(d: AppData) {
  return JSON.parse(
    JSON.stringify(d.ministerios, (k, v) => {
      if (v === '' || v === false || v === null) return undefined;
      if (Array.isArray(v) && v.length === 0 && ['equipo', 'clausulas', 'clausulasAnteriores'].includes(k)) return undefined;
      return v;
    }),
  );
}

async function idaYVuelta(original: AppData) {
  const db = await nuevaBase();
  await db.exec(`insert into auth.users (id, email) values ('${USUARIO}', 'prueba@prueba.test')`);
  await como(db, USUARIO);
  await db.query('select subir_riders($1)', [paraSubir(original)]);
  const { data } = armarAppData(await leerFilas(db), { idioma: 'es', modo: 'pro' });
  return data;
}

function revisar(original: AppData, regreso: AppData) {
  // Ordenado por nombre en el servidor: se compara por id.
  const porId = (d: AppData) => Object.fromEntries(normal(d).map((m: { id: string }) => [m.id, m]));
  expect(porId(regreso)).toEqual(porId(original));
  for (const m of original.ministerios) {
    const r = regreso.ministerios.find((x) => x.id === m.id)!;
    for (const ev of m.eventos) {
      const evR = r.eventos.find((x) => x.id === ev.id)!;
      expect(inputList(r, evR, "es")).toEqual(inputList(m, ev, "es"));
      expect(evR.plot).toEqual(ev.plot);
      expect(evR.versiones).toEqual(ev.versiones);
    }
  }
  // Y lo armado no pide guardar nada: no hay cambios fantasma.
  expect(cambiosParaGuardar(regreso, structuredClone(regreso))).toEqual([]);
}

describe('ida y vuelta de los datos de Riders', () => {
  test('con el respaldo de prueba (sin datos reales)', async () => {
    const original = migrar(JSON.parse(readFileSync(new URL('./respaldo-prueba.json', import.meta.url), 'utf8')));
    revisar(original, await idaYVuelta(original));
  });

  test('Management escribe el teléfono, Riders edita al músico, y el teléfono y el instrumento siguen (E1)', async () => {
    const original = migrar(JSON.parse(readFileSync(new URL('./respaldo-prueba.json', import.meta.url), 'utf8')));
    const db = await nuevaBase();
    await db.exec(`insert into auth.users (id, email) values ('${USUARIO}', 'prueba@prueba.test')`);
    await como(db, USUARIO);
    await db.query('select subir_riders($1)', [paraSubir(original)]);
    // Management: un músico nuevo, sin partes, con teléfono e instrumento escritos a mano.
    const m0 = original.ministerios[0];
    const { r } = (await filas<{ r: { id: string } }>(db, `select crear_membresia(id, '{"tipo":"musico","nombre_mostrar":"Chester","instrumento_funcion":"Guitarra","contacto":"3312345678","ficha":{}}') r
                                                         from ministerios where ref_riders = $1`, [m0.id]))[0];
    // Riders lo abre, lo mueve al principio y le cambia el nombre.
    const { data, indice } = armarAppData(await leerFilas(db), { idioma: 'es', modo: 'pro' });
    const pantalla = structuredClone(data);
    const lista = pantalla.ministerios.find((m) => m.id === m0.id)!.integrantes;
    const chester = lista.splice(lista.findIndex((i) => i.id === r.id), 1)[0];
    lista.unshift({ ...chester, nombre: 'Chester R.' });
    const llamadas = cambiosParaGuardar(data, pantalla).filter((l) => l.op === 'guardar_membresia');
    expect(llamadas.length).toBeGreaterThan(1);
    for (const l of llamadas) {
      const mem = indice.membresias[`${l.refMin}:${'ref' in l ? l.ref : ''}`];
      await db.query('select guardar_membresia($1, $2, $3)', [mem.id, mem.version, JSON.stringify(l.p)]);
    }
    const fila = (await filas<{ n: string; c: string; i: string }>(db, 'select nombre_mostrar n, contacto c, instrumento_funcion i from membresias where id = $1', [r.id]))[0];
    expect(fila).toEqual({ n: 'Chester R.', c: '3312345678', i: 'Guitarra' });
  });

  const REAL = new URL('../../../app-riders/respaldos/riders-memo-2026-11-27.json', import.meta.url);
  test.skipIf(!existsSync(REAL))('con el respaldo real de Memo (solo en su Mac)', async () => {
    const original = migrar(JSON.parse(readFileSync(REAL, 'utf8')));
    revisar(original, await idaYVuelta(original));
  });
});
