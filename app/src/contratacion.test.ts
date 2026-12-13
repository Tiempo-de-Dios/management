// Plan de la contratación, punto 12: la lógica de los documentos.
import { describe, expect, test } from 'vitest';
import sql from '../../supabase/migrations/0008_clausulas_por_tema.sql?raw';
import {
  conLoSabido,
  mezclarAjustes,
  cubreDeViaje,
  PLANES_RAPIDOS,
  quienSonido,
  etapaActiva,
  AJUSTES_VACIOS,
  armarContrato,
  armarCotizacion,
  borradorInicial,
  clausulasQueAplican,
  cuotas,
  estadoClausulas,
  aplicaDe,
  completarCubre,
  modoDe,
  ordenarClausulas,
  vaEnDe,
  temasSinDecidir,
  HECHOS,
  hechosDe,
  lineasDe,
  llenar,
  sugerir,
  type Base,
  type Borrador,
  type ClausulaContrato,
  type Solicitud,
  type Tarifa,
} from './contratacion';

const tarifa: Tarifa = {
  id: 't1',
  nombre: 'Concierto de un día',
  version: 1,
  filas: [
    { personas: 8, por_persona: 800000 },
    { personas: 10, por_persona: 680000 },
  ],
};
const ajustes = { ...AJUSTES_VACIOS, texto_incluye: 'Texto viejo de ajustes', texto_iva: 'Los precios no incluyen IVA.', plan_pagos: [{ porcentaje: 30, cuando: 'al_firmar' as const }, { porcentaje: 70, cuando: 'al_terminar' as const }] };
const solicitud: Solicitud = { misa: 'si', sonido_lugar: 'no_se', cubre_comidas: 'organizador', cubre_hospedaje: 'no_se', cubre_transporte: 'ministerio' };
const nuevo = (): Borrador => borradorInicial(solicitud, ajustes);
const UN_DIA = { fecha: '2027-05-15', fecha_fin: null };
const cl = (id: string, aplica: ClausulaContrato['aplica']): ClausulaContrato => ({ id, titulo: id, texto: `texto ${id}`, aplica, version: 1 });
const base = (b: Borrador): Base => ({
  ministerio: 'Ministerio A',
  clienteNombre: 'Colegio Guadalupe',
  solicitud: { ...solicitud, en_nombre_de: 'Colegio Guadalupe' },
  evento: { nombre: 'Graduación', fecha: '2027-05-15', fecha_fin: null, lugar: 'Querétaro' },
  ajustes,
  borrador: b,
});

describe('precio', () => {
  test('10 personas a $6,800 más la parte del ministerio dan $74,800; sin fila para 11 no inventa', () => {
    expect(sugerir(tarifa, 10, true, nuevo())).toEqual({ total: 7480000 });
    expect(sugerir(tarifa, 11, true, nuevo())).toEqual({ falta: 11 });
  });

  test('solo suman los viáticos de lo que cubre el ministerio', () => {
    const b = { ...nuevo(), viaticos: { comidas: 100000, transporte: 50000 } };
    expect(sugerir(tarifa, 8, false, b)).toEqual({ total: 6400000 + 50000 });
  });

  test('las cuotas suman exacto con 100,001 centavos y un plan 30/70', () => {
    const q = cuotas(100001, ajustes.plan_pagos);
    expect(q.map((c) => c.monto)).toEqual([30000, 70001]);
    expect(q.reduce((s, c) => s + c.monto, 0)).toBe(100001);
  });
});

describe('hechos y cláusulas', () => {
  test('borradorInicial copia lo que contestó el cliente y deja sin marcar el "no sé", el sonido y los vuelos', () => {
    const b = nuevo();
    expect(b.misa).toBe(true);
    expect(b.cubre).toEqual({
      pa: null, consola: null, microfonos: null, cajas: null, backline: null,
      comidas: 'organizador', hospedaje: null, transporte: 'ministerio', vuelos: null,
    });
    expect(b.incluye).toBe(''); // ya no copia texto_incluye de Ajustes
  });

  test('cuenta lo que marcó el equipo, no lo que contestó el cliente', () => {
    const b = nuevo();
    const hosp = cl('hosp', ['hospedaje_organizador']);
    expect(clausulasQueAplican([hosp], hechosDe(UN_DIA, b), [], [])).toEqual([]);
    const marcado: Borrador = { ...b, cubre: { ...b.cubre, hospedaje: 'organizador' } };
    expect(clausulasQueAplican([hosp], hechosDe(UN_DIA, marcado), [], [])[0].razon).toBe('aparece porque el organizador cubre el hospedaje');
  });

  test('una boda sin misa no saca la cláusula de repertorio', () => {
    const b = { ...nuevo(), misa: false };
    expect(clausulasQueAplican([cl('rep', ['misa'])], hechosDe(UN_DIA, b), [], [])).toEqual([]);
  });

  test('una cláusula con dos condiciones no sale si solo se cumple una', () => {
    const h = hechosDe(UN_DIA, nuevo()); // misa y comidas_organizador, sin hospedaje
    expect(clausulasQueAplican([cl('dos', ['misa', 'hospedaje_organizador'])], h, [], [])).toEqual([]);
    expect(clausulasQueAplican([cl('dos', ['misa', 'comidas_organizador'])], h, [], [])).toHaveLength(1);
    expect(clausulasQueAplican([cl('dos', ['misa'])], h, ['dos'], [])).toEqual([]);
    expect(clausulasQueAplican([cl('mano', ['vuelos_organizador'])], h, [], ['mano'])).toHaveLength(1);
  });

  test('los días salen del evento: varios solo si la fecha final es posterior; sin fecha, ninguno', () => {
    expect(hechosDe(UN_DIA, nuevo())).toContain('un_dia');
    expect(hechosDe({ fecha: '2027-05-15', fecha_fin: '2027-05-16' }, nuevo())).toContain('varios_dias');
    expect(hechosDe({ fecha: '2027-05-15', fecha_fin: '2027-05-15' }, nuevo())).toContain('un_dia');
    const sin = hechosDe({ fecha: null, fecha_fin: null }, nuevo());
    expect(sin).not.toContain('un_dia');
    expect(sin).not.toContain('varios_dias');
  });

  test('el otro lado de cada tema: no hay misa, lo cubre el ministerio; vuelos "no aplica" no da hecho', () => {
    const b: Borrador = { ...nuevo(), misa: false, cubre: { comidas: 'organizador', hospedaje: 'ministerio', transporte: 'ministerio', vuelos: 'no_aplica' } };
    const h = hechosDe(UN_DIA, b);
    expect(h).toEqual(expect.arrayContaining(['sin_misa', 'hospedaje_ministerio', 'transporte_ministerio', 'comidas_organizador']));
    expect(h.some((x) => x.startsWith('vuelos'))).toBe(false);
  });

  test('el sonido se llena con el rider del evento; "el lugar no tiene sonido" no decide nada', () => {
    const b = borradorInicial({ sonido_lugar: 'no' }, ajustes, { pa: 'lugar', microfonos: 'ministerio' });
    expect(b.cubre).toMatchObject({ pa: 'organizador', microfonos: 'ministerio', consola: null, cajas: null, backline: null });
  });

  test('lo normal del ministerio llena lo que no dicen el rider ni el cliente, también los renglones propios', () => {
    const a = {
      ...ajustes,
      quien_pone: { normal: { pa: 'ministerio', comidas: 'ministerio', backline: 'no_aplica', x_luz: 'organizador' } as const, extra: [{ id: 'x_luz', nombre: 'Iluminación' }] },
    };
    const b = borradorInicial(solicitud, a, { pa: 'lugar' });
    expect(b.cubre).toMatchObject({ pa: 'organizador', comidas: 'organizador', backline: 'no_aplica', x_luz: 'organizador', consola: null });
  });

  test('al abrir un borrador ya guardado solo se llenan los renglones que no tiene', () => {
    const viejo: Borrador = { ...nuevo(), cubre: { comidas: 'organizador', hospedaje: null, transporte: null, vuelos: null } };
    const b = completarCubre(viejo, solicitud, ajustes, { pa: 'lugar' });
    expect(b.cubre).toMatchObject({ hospedaje: null, transporte: null, pa: 'organizador', consola: null });
  });

  test('hay anticipo con el plan del ministerio aunque todavía no haya total', () => {
    expect(hechosDe(UN_DIA, nuevo())).not.toContain('anticipo');
    expect(hechosDe(UN_DIA, nuevo(), ajustes.plan_pagos)).toContain('anticipo');
  });

  test('estados: sale, quitada, no sale (con el porqué), falta decidir y a mano', () => {
    const b: Borrador = { ...nuevo(), cubre: { ...nuevo().cubre, hospedaje: 'ministerio' } }; // vuelos sin decidir
    const h = hechosDe(UN_DIA, b);
    const est = estadoClausulas(
      [cl('rep', ['misa']), cl('hosp', ['hospedaje_organizador']), cl('son', ['sonido_lugar']), cl('dos', ['sin_misa', 'sonido_lugar']), cl('fm', ['siempre']), cl('mano', []), cl('q', ['misa'])],
      h,
      temasSinDecidir(UN_DIA, b),
      ['q'],
      [],
    );
    const de = (id: string) => est.find((x) => x.clausula.id === id)!;
    expect(de('rep')).toMatchObject({ estado: 'sale', razon: 'aparece porque hay misa' });
    expect(de('hosp')).toMatchObject({ estado: 'no_sale', razon: 'no sale porque el ministerio cubre el hospedaje' });
    expect(de('son')).toMatchObject({ estado: 'no_sale', razon: 'no sale: el sonido ya va en "Quién pone qué"' }); // una de antes
    expect(de('dos').estado).toBe('no_sale');
    expect(de('fm').estado).toBe('sale');
    expect(de('mano')).toMatchObject({ estado: 'no_sale', razon: 'la pones tú en cada contrato' });
    expect(de('q').estado).toBe('quitada');
  });

  test('el contrato va por tema: misa, sonido, quién cubre, pago, días; luego las de siempre y las de a mano', () => {
    const orden = ordenarClausulas([cl('z-siempre', ['siempre']), cl('mano', []), cl('pago', ['anticipo']), cl('hosp', ['hospedaje_organizador']), cl('misa', ['misa']), cl('b-siempre', ['siempre'])]);
    expect(orden.map((c) => c.id)).toEqual(['misa', 'hosp', 'pago', 'b-siempre', 'z-siempre', 'mano']);
  });

  test('modo y "Va en"', () => {
    expect(modoDe(['siempre'])).toBe('siempre');
    expect(modoDe([])).toBe('a_mano');
    expect(modoDe(['siempre', 'misa'])).toBe('cuando');
    expect(vaEnDe(['siempre'])).toBe('siempre');
    expect(vaEnDe([])).toBe('a_mano');
    expect(vaEnDe(['anticipo'])).toBe('anticipo');
    expect(vaEnDe(['hospedaje_organizador'])).toBeNull(); // una de antes: conserva su condición
    expect(vaEnDe(['misa', 'varios_dias'])).toBeNull();
    expect(aplicaDe('a_mano')).toEqual([]);
    expect(aplicaDe('donativo')).toEqual(['donativo']);
  });

  test('llenar deja intactas las variables que no conoce', () => {
    expect(llenar('{cliente} paga {total} el {otra}', { cliente: 'Ana', total: '$1' })).toBe('Ana paga $1 el {otra}');
  });

  test('cada hecho de HECHOS está en la lista del SQL, y al revés', () => {
    const m = sql.match(/hechos_contrato\(\)[^$]*\$\$\s*select\s+array\[([^\]]+)\]/);
    expect(m).toBeTruthy();
    const enSql = [...m![1].matchAll(/'(\w+)'/g)].map((x) => x[1]);
    expect([...enSql].sort()).toEqual([...HECHOS].sort());
  });
});

describe('documentos', () => {
  test('la cotización no lleva el precio por persona ni el nombre de la tarifa', () => {
    const b = { ...nuevo(), tarifa_id: 't1', personas: 10, total: 7480000 };
    const c = armarCotizacion(base(b));
    const texto = JSON.stringify(c) + JSON.stringify(lineasDe(c));
    expect(texto).not.toContain('680000');
    expect(texto).not.toContain('6,800');
    expect(texto).not.toContain('Concierto de un día');
    expect(Object.keys(c).sort()).toEqual(['evento', 'incluye', 'notas', 'partes', 'quien_pone', 'total']);
    expect(lineasDe(c).find((l) => l.texto === 'Total')?.valor).toBe('$74,800.00 MXN');
  });

  test('con donativo dice "Donativo voluntario" o "Donativo sugerido", sin cuotas ni anticipo', () => {
    const b: Borrador = { ...nuevo(), modo: 'donativo', donativo: { sugerido: null, cuando: 'al_terminar' } };
    const c = armarCotizacion(base(b));
    expect(c.total).toBeUndefined();
    expect(lineasDe(c).some((l) => l.texto === 'Donativo voluntario')).toBe(true);
    const s = armarCotizacion(base({ ...b, donativo: { sugerido: 500000, cuando: 'dia_evento' } }));
    expect(lineasDe(s).find((l) => l.texto === 'Donativo sugerido')?.valor).toBe('$5,000.00 MXN');
    const k = armarContrato(base(b), c, []);
    expect(k.cuotas).toBeUndefined();
    expect(k.donativo).toEqual(c.donativo);
    expect(hechosDe(UN_DIA, { ...b, contrato: { ...b.contrato, cuotas: [{ porcentaje: 100, cuando: 'al_firmar', monto: 1 }] } })).not.toContain('anticipo');
  });

  test('el contrato copia el total de la cotización aceptada y llena las variables', () => {
    const b = { ...nuevo(), total: 7480000, contrato: { cuotas: cuotas(7480000, ajustes.plan_pagos), apagadas: [], a_mano: [] } };
    const aceptada = armarCotizacion(base(b));
    const k = armarContrato(base({ ...b, total: 1 }), aceptada, [{ clausula: { ...cl('h', ['siempre']), texto: '{cliente} en {lugar}' }, razon: 'r' }]);
    expect(k.total).toBe(7480000);
    expect(k.cuotas!.reduce((s, q) => s + q.monto, 0)).toBe(7480000);
    expect(k.clausulas!.map((x) => x.texto)).toContain('Colegio Guadalupe en Querétaro');
    expect(k.clausulas!.at(-2)!.titulo).toBe('Cambios');
  });
});

describe('quién pone qué', () => {
  test('el documento dice qué pone cada lado, con sus notas; "no aplica" y "sin decidir" no salen', () => {
    const b: Borrador = {
      ...nuevo(),
      total: 100,
      cubre: { ...nuevo().cubre, pa: 'organizador', consola: 'organizador', microfonos: 'ministerio', backline: 'ministerio', vuelos: 'no_aplica' },
      notas_pone: { backline: 'el organizador pone las bases de teclado', consola: '  ' },
    };
    const c = armarCotizacion(base(b));
    expect(c.quien_pone).toEqual({
      organizador: ['Bocinas (PA)', 'Consola', 'Comidas'],
      ministerio: ['Micrófonos', 'Backline (el organizador pone las bases de teclado)', 'Transporte'],
    });
    const textos = lineasDe(c).map((l) => l.texto);
    expect(textos).toContain('Pone el organizador: Bocinas (PA), Consola, Comidas.');
    expect(textos.some((x) => x.includes('Vuelos') || x.includes('Cajas'))).toBe(false);
  });

  test('un documento de antes (con cubre_cliente) se sigue leyendo igual', () => {
    const c = { ...armarCotizacion(base(nuevo())), quien_pone: undefined, cubre_cliente: ['comidas' as const] };
    expect(lineasDe(c).map((l) => l.texto)).toContain('El cliente cubre: comidas.');
  });
});

test('la etapa abierta de la contratación es la que toca', () => {
  expect(etapaActiva('por_contestar', false, 3)).toBe('solicitud');
  expect(etapaActiva('por_cotizar', true, 2)).toBe('quien');
  expect(etapaActiva('por_cotizar', true, 0)).toBe('cotizacion');
  expect(etapaActiva('cotizacion_enviada', true, 0)).toBe('contrato');
  expect(etapaActiva('contrato_enviado', true, 0)).toBe('contrato');
  expect(etapaActiva('firmado', true, 0)).toBe('pagos');
});

test('el sonido: las cinco partes iguales son de uno; mezcladas o a medias son parte y parte', () => {
  const todas = (q: 'organizador' | 'ministerio') => ({ pa: q, consola: q, microfonos: q, cajas: q, backline: q });
  expect(quienSonido({})).toBeNull();
  expect(quienSonido(todas('organizador'))).toBe('organizador');
  expect(quienSonido(todas('ministerio'))).toBe('ministerio');
  expect(quienSonido({ ...todas('ministerio'), backline: 'organizador' })).toBe('mixto');
  expect(quienSonido({ ...todas('organizador'), cajas: 'ministerio' })).toBe('mixto');
  expect(quienSonido({ pa: 'organizador' })).toBe('mixto');
  expect(quienSonido({ ...todas('organizador'), consola: 'no_aplica' })).toBe('mixto');
});

test('los atajos de viaje: local apaga hospedaje, transporte y vuelos; tierra solo vuelos; avión ninguno', () => {
  const normal = { comidas: 'ministerio', hospedaje: 'no_aplica' } as const;
  expect(cubreDeViaje('local', normal)).toEqual({ comidas: 'ministerio', hospedaje: 'no_aplica', transporte: 'no_aplica', vuelos: 'no_aplica' });
  // "no aplica" como normal no cuenta como activo: un viaje sí necesita hospedaje.
  expect(cubreDeViaje('tierra', normal)).toEqual({ comidas: 'ministerio', hospedaje: 'organizador', transporte: 'organizador', vuelos: 'no_aplica' });
  expect(cubreDeViaje('avion', {})).toEqual({ comidas: 'organizador', hospedaje: 'organizador', transporte: 'organizador', vuelos: 'organizador' });
});

test('los planes rápidos de pago reparten exacto', () => {
  expect(cuotas(100001, PLANES_RAPIDOS.mitad).map((c) => c.monto)).toEqual([50000, 50001]);
  expect(cuotas(100001, PLANES_RAPIDOS.dia_evento).map((c) => c.monto)).toEqual([100001]);
});

test('una carga nueva de ajustes no pisa lo que se edita en otra pestaña', () => {
  const antes = { ...AJUSTES_VACIOS, version: 1, quien_pone: { normal: { pa: 'organizador' as const, comidas: 'ministerio' as const }, extra: [] } };
  // Se guardó el IVA (versión 2) mientras "¿Quién pone qué?" tenía cambios sin guardar.
  const ahora = { ...antes, texto_iva: 'Más IVA', version: 2 };
  const borrador = { ...antes, texto_iva: 'Más IVA', quien_pone: { normal: { comidas: 'ministerio' as const, pa: 'ministerio' as const }, extra: [] } };
  const r = mezclarAjustes(borrador, antes, ahora);
  expect(r.version).toBe(2);
  expect(r.texto_iva).toBe('Más IVA');
  expect(r.quien_pone.normal.pa).toBe('ministerio');
  // Sin cambios propios (aunque las llaves vengan en otro orden), toma lo guardado.
  const reordenado = { ...antes, quien_pone: { normal: { comidas: 'ministerio' as const, pa: 'organizador' as const }, extra: [] } };
  expect(mezclarAjustes(reordenado, antes, { ...ahora, quien_pone: { normal: {}, extra: [] } }).quien_pone.normal).toEqual({});
});

describe('conLoSabido', () => {
  test('pone lo del evento solo donde la solicitud está vacía', () => {
    expect(conLoSabido({ fecha: '2027-01-02', lugar: '  ' }, { fecha: '2027-05-05', lugar: 'Casa de retiro', fecha_fin: '' })).toEqual({ fecha: '2027-01-02', lugar: 'Casa de retiro' });
    expect(conLoSabido({}, { fecha: '', lugar: '' })).toEqual({});
  });
});
