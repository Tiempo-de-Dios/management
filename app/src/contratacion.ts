// La lógica de la contratación (plan, punto 11): sin React y sin red. La usan las pantallas y el PDF.
// Todo el dinero va en centavos enteros. El SQL (0006) lee exactamente las mismas llaves.
import { fechaCorta } from './estado';
import type { Clave } from './i18n';

export const MONEDA = 'MXN';
export const NOMBRE_DOCUMENTO = 'Cotización';

// ───────────── Formas de los datos ─────────────

export type Centavos = number;
export type Cuando = 'al_firmar' | 'dias_antes' | 'dia_evento' | 'al_terminar';
export type Cuota = { porcentaje: number; cuando: Cuando; dias?: number };
export type CuotaContrato = Cuota & { monto: Centavos };

export const RUBROS = ['comidas', 'hospedaje', 'transporte', 'vuelos'] as const;
export type Rubro = (typeof RUBROS)[number];
export type Quien = 'organizador' | 'ministerio' | 'no_aplica' | null;
/** "¿Quién pone qué?": las cinco partes del sonido de Riders (Categoria en app-riders/model.ts), la logística y los renglones propios. */
export const SONIDO = ['pa', 'consola', 'microfonos', 'cajas', 'backline'] as const;
export type ParteSonido = (typeof SONIDO)[number];
/** Quién pone el sonido según sus cinco partes: todas iguales, mezcladas, o sin contestar. Sin cambiar cómo se guarda. */
export function quienSonido(cubre: Partial<Record<string, Quien>>): 'organizador' | 'ministerio' | 'mixto' | null {
  const v = SONIDO.map((p) => cubre[p] ?? null);
  if (v.every((x) => x === null)) return null;
  if (v.every((x) => x === 'organizador')) return 'organizador';
  if (v.every((x) => x === 'ministerio')) return 'ministerio';
  return 'mixto';
}

/** Atajos de viaje: llenan la logística de un toque; cada renglón sigue editable. "Activo" = lo normal del ministerio, o el organizador. */
export type ViajeAtajo = 'local' | 'tierra' | 'avion';
export function cubreDeViaje(v: ViajeAtajo, normal: Partial<Record<string, Exclude<Quien, null>>>): Partial<Record<Rubro, Quien>> {
  const activo = (r: Rubro): Quien => (normal[r] && normal[r] !== 'no_aplica' ? normal[r]! : 'organizador');
  if (v === 'local') return { comidas: activo('comidas'), hospedaje: 'no_aplica', transporte: 'no_aplica', vuelos: 'no_aplica' };
  if (v === 'tierra') return { comidas: activo('comidas'), hospedaje: activo('hospedaje'), transporte: activo('transporte'), vuelos: 'no_aplica' };
  return { comidas: activo('comidas'), hospedaje: activo('hospedaje'), transporte: activo('transporte'), vuelos: activo('vuelos') };
}

/** Atajos del plan de pagos del contrato; "ministerio" es el plan guardado en Ajustes. */
export const PLANES_RAPIDOS: Record<'dia_evento' | 'mitad', Cuota[]> = {
  dia_evento: [{ porcentaje: 100, cuando: 'dia_evento' }],
  mitad: [
    { porcentaje: 50, cuando: 'al_firmar' },
    { porcentaje: 50, cuando: 'dia_evento' },
  ],
};

/** Lo que dice el rider del evento (solo se lee). */
export type QuienPoneRider = Partial<Record<ParteSonido, 'ministerio' | 'lugar'>>;
export type RenglonPropio = { id: string; nombre: string };
/** Lo normal del ministerio: sin llave = depende del evento. */
export type QuienPoneAjustes = { normal: Partial<Record<string, Exclude<Quien, null>>>; extra: RenglonPropio[] };
export type Responde = 'si' | 'no' | 'no_se';

/** Lo que contesta el cliente: todo texto, máximo 20 campos. Las intenciones van aparte. */
export type Solicitud = Partial<Record<LlaveSolicitud, string>>;
export type LlaveSolicitud =
  | 'contacto_nombre' | 'contacto_cargo' | 'contacto_telefono' | 'en_nombre_de' | 'tipo_evento'
  | 'fecha' | 'fecha_fin' | 'lugar' | 'ciudad' | 'misa' | 'preside' | 'tiempo_total' | 'sonido_lugar'
  | 'cubre_comidas' | 'cubre_hospedaje' | 'cubre_transporte' | 'asistentes' | 'algo_mas';

export type Donativo = { sugerido: Centavos | null; cuando: 'dia_evento' | 'al_terminar' };

export type Borrador = {
  modo: 'precio' | 'donativo';
  tarifa_id: string | null;
  personas: number | null;
  total: Centavos | null;
  motivo: string;
  donativo: Donativo | null;
  misa: boolean | null;
  /** Un valor por renglón de "¿Quién pone qué?" (sonido, logística y propios). Sin llave: se llena al abrir. */
  cubre: Partial<Record<string, Quien>>;
  notas_pone?: Partial<Record<string, string>>;
  viaticos: Partial<Record<Rubro, Centavos>>;
  incluye: string;
  contrato: { cuotas: CuotaContrato[]; apagadas: string[]; a_mano: string[] };
};

export type Linea = { tipo: 'titulo' | 'texto' | 'dato'; texto: string; valor?: string };
export type Contenido = {
  partes: { ministerio: string; cliente: string; en_nombre_de: string };
  evento: { nombre: string; fecha: string; fecha_fin: string | null; lugar: string };
  incluye: string;
  cubre_cliente?: Rubro[]; // documentos de antes de 0009
  quien_pone?: { organizador: string[]; ministerio: string[] };
  total?: Centavos;
  donativo?: Donativo;
  notas: string;
  cuotas?: CuotaContrato[];
  clausulas?: { titulo: string; texto: string; razon: string }[];
};
export type Firma = { nombre: string; en_nombre_de: string; trazo: [number, number][][]; dispositivo?: string; en: string };
export type TipoDocumento = 'cotizacion' | 'contrato';
export type Documento = {
  tipo: TipoDocumento;
  numero: number;
  contenido: Contenido;
  huella: string;
  enviado_en: string;
  aceptado_en: string | null;
  reemplazado: boolean;
  firma: Firma | null;
};

export type Paso =
  | 'por_contestar' | 'por_cotizar' | 'cotizacion_enviada' | 'cotizacion_aceptada'
  | 'contrato_enviado' | 'firmado' | 'firmado_con_cambio' | 'cerrada';

/** Las etapas de la pantalla de contratación; solo la que toca va abierta (para que en el celular no sea interminable). */
export type Etapa = 'solicitud' | 'quien' | 'cotizacion' | 'contrato' | 'pagos';
export function etapaActiva(paso: Paso, contestada: boolean, sinMarcar: number): Etapa {
  if (!contestada || paso === 'por_contestar') return 'solicitud';
  if (paso === 'por_cotizar') return sinMarcar > 0 ? 'quien' : 'cotizacion';
  if (paso === 'cotizacion_enviada' || paso === 'cotizacion_aceptada' || paso === 'contrato_enviado') return 'contrato';
  return 'pagos';
}

export type Ajustes = {
  encendida: boolean;
  texto_iva: string;
  texto_incluye: string;
  url_aviso_privacidad: string;
  plan_pagos: Cuota[];
  parte_ministerio: boolean;
  texto_repertorio: string;
  quien_pone: QuienPoneAjustes;
  version: number | null; // null: el ministerio todavía no los guarda
};
export const AJUSTES_VACIOS: Ajustes = {
  encendida: false,
  texto_iva: '',
  texto_incluye: '',
  url_aviso_privacidad: '',
  plan_pagos: [{ porcentaje: 100, cuando: 'dia_evento' }],
  parte_ministerio: false,
  texto_repertorio: '',
  quien_pone: { normal: {}, extra: [] },
  version: null,
};
/** Igualdad de datos sin importar el orden de las llaves ("¿Quién pone qué?" borra y vuelve a poner llaves). */
export const mismo = (x: unknown, y: unknown) => JSON.stringify(ordenado(x)) === JSON.stringify(ordenado(y));
const ordenado = (x: unknown): unknown =>
  Array.isArray(x) ? x.map(ordenado) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, ordenado(v)])) : x;

/** Llega una carga nueva de Ajustes: cada campo que no se tocó toma lo guardado; lo que se está editando se queda. */
export function mezclarAjustes(borrador: Ajustes, antes: Ajustes, ahora: Ajustes): Ajustes {
  const r = { ...ahora };
  for (const k of Object.keys(ahora) as (keyof Ajustes)[]) {
    if (k !== 'version' && k !== 'encendida' && !mismo(borrador[k], antes[k])) (r as Record<string, unknown>)[k] = borrador[k];
  }
  return r;
}

export type FilaTarifa = { personas: number; por_persona: Centavos };
export type Tarifa ={ id: string; nombre: string; filas: FilaTarifa[]; version: number };
export type ClausulaContrato = { id: string; titulo: string; texto: string; aplica: Hecho[]; version: number };

// ───────────── Preguntas del link ─────────────

export type Pregunta =
  | { llave: LlaveSolicitud; tipo: 'texto' | 'largo' | 'fecha' | 'telefono'; etiqueta: Clave }
  | { llave: LlaveSolicitud; tipo: 'responde' | 'cubre'; etiqueta: Clave };

/** Cómo se pregunta cada llave. El orden y los bloques viven en Preguntas.tsx. */
export const PREGUNTAS: Pregunta[] = [
  { llave: 'contacto_nombre', tipo: 'texto', etiqueta: 'p_contacto_nombre' },
  { llave: 'contacto_cargo', tipo: 'texto', etiqueta: 'p_contacto_cargo' },
  { llave: 'contacto_telefono', tipo: 'telefono', etiqueta: 'p_contacto_telefono' },
  { llave: 'en_nombre_de', tipo: 'texto', etiqueta: 'p_en_nombre_de' },
  { llave: 'tipo_evento', tipo: 'texto', etiqueta: 'p_tipo_evento' },
  { llave: 'fecha', tipo: 'fecha', etiqueta: 'p_fecha' },
  { llave: 'fecha_fin', tipo: 'fecha', etiqueta: 'p_fecha_fin' },
  { llave: 'lugar', tipo: 'texto', etiqueta: 'p_lugar' },
  { llave: 'ciudad', tipo: 'texto', etiqueta: 'p_ciudad' },
  { llave: 'misa', tipo: 'responde', etiqueta: 'p_misa' },
  { llave: 'preside', tipo: 'texto', etiqueta: 'p_preside' },
  { llave: 'tiempo_total', tipo: 'texto', etiqueta: 'p_tiempo_total' },
  { llave: 'sonido_lugar', tipo: 'responde', etiqueta: 'p_sonido_lugar' },
  { llave: 'cubre_comidas', tipo: 'cubre', etiqueta: 'p_cubre_comidas' },
  { llave: 'cubre_hospedaje', tipo: 'cubre', etiqueta: 'p_cubre_hospedaje' },
  { llave: 'cubre_transporte', tipo: 'cubre', etiqueta: 'p_cubre_transporte' },
  { llave: 'asistentes', tipo: 'texto', etiqueta: 'p_asistentes' },
];

/** Lo que ya sabemos (del evento) entra solo donde la solicitud está vacía: así no aparecen diferencias de más. */
export function conLoSabido(s: Solicitud, sabido: Solicitud): Solicitud {
  return { ...s, ...Object.fromEntries(Object.entries(sabido).filter(([k, v]) => v?.trim() && !s[k as LlaveSolicitud]?.trim())) };
}

// ───────────── Hechos y cláusulas ─────────────

export const HECHOS = [
  'siempre', 'misa', 'sin_misa', 'sonido_lugar', 'sonido_ministerio',
  'comidas_organizador', 'comidas_ministerio', 'hospedaje_organizador', 'hospedaje_ministerio',
  'transporte_organizador', 'transporte_ministerio', 'vuelos_organizador', 'vuelos_ministerio',
  'anticipo', 'donativo', 'un_dia', 'varios_dias',
] as const;
export type Hecho = (typeof HECHOS)[number];

/** Cada pregunta que define el contrato y sus respuestas. Una cláusula pide a lo más una respuesta por tema.
 *  El orden es el de las cláusulas en el contrato (decisión de Memo, 2026-12-02). Igual que tema_de() en 0008. */
export type Tema = 'misa' | 'sonido' | Rubro | 'pago' | 'dias';
export const TEMAS: { tema: Tema; hechos: [Hecho, Hecho] }[] = [
  { tema: 'misa', hechos: ['misa', 'sin_misa'] },
  { tema: 'sonido', hechos: ['sonido_lugar', 'sonido_ministerio'] },
  ...RUBROS.map((r) => ({ tema: r, hechos: [`${r}_organizador`, `${r}_ministerio`] as [Hecho, Hecho] })),
  { tema: 'pago', hechos: ['anticipo', 'donativo'] },
  { tema: 'dias', hechos: ['un_dia', 'varios_dias'] },
];
export const temaDe = (h: Hecho): Tema | null => TEMAS.find((x) => x.hechos.includes(h))?.tema ?? null;

// shortcut: los textos fijos de los documentos (razones, títulos, "Total"…) van en español; si un ministerio escribe en otro idioma, pasarlos a i18n.
const RAZON: Record<Hecho, string> = {
  siempre: 'aplica siempre',
  misa: 'hay misa',
  sin_misa: 'no hay misa',
  sonido_lugar: 'el sonido es del lugar',
  sonido_ministerio: 'el sonido es del ministerio',
  comidas_organizador: 'el organizador cubre las comidas',
  comidas_ministerio: 'el ministerio cubre las comidas',
  hospedaje_organizador: 'el organizador cubre el hospedaje',
  hospedaje_ministerio: 'el ministerio cubre el hospedaje',
  transporte_organizador: 'el organizador cubre el transporte',
  transporte_ministerio: 'el ministerio cubre el transporte',
  vuelos_organizador: 'el organizador cubre los vuelos',
  vuelos_ministerio: 'el ministerio cubre los vuelos',
  anticipo: 'hay pago al firmar (anticipo)',
  donativo: 'es donativo',
  un_dia: 'es un solo día',
  varios_dias: 'son varios días',
};
const TEMA_TXT: Record<Tema, string> = {
  misa: 'misa', sonido: 'sonido', comidas: 'comidas', hospedaje: 'hospedaje', transporte: 'transporte', vuelos: 'vuelos', pago: 'pago', dias: 'días',
};

/** Cómo sale una cláusula: en todos los contratos, solo cuando se cumplen sus condiciones, o solo si el equipo la pone. */
export type ModoClausula = 'siempre' | 'cuando' | 'a_mano';
export const condicionesDe = (aplica: Hecho[]) => aplica.filter((x) => x !== 'siempre');
export const modoDe = (aplica: Hecho[]): ModoClausula => (condicionesDe(aplica).length ? 'cuando' : aplica.includes('siempre') ? 'siempre' : 'a_mano');
const indiceTema = (h: Hecho) => TEMAS.findIndex((x) => x.tema === temaDe(h));

/** "Va en": cuándo sale una cláusula. Una vieja con otra condición (hospedaje, sonido, días…) no tiene "Va en" y sigue igual. */
export const VA_EN = ['siempre', 'misa', 'anticipo', 'donativo', 'a_mano'] as const;
export type VaEn = (typeof VA_EN)[number];
export const vaEnDe = (aplica: Hecho[]): VaEn | null =>
  aplica.length === 0 ? 'a_mano' : aplica.length === 1 && (VA_EN as readonly string[]).includes(aplica[0]) ? (aplica[0] as VaEn) : null;
export const aplicaDe = (v: VaEn): Hecho[] => (v === 'a_mano' ? [] : [v]);

type EventoFechas = { fecha: string | null; fecha_fin: string | null };

/** Los hechos del evento: los días salen del evento; el pago, de las cuotas (o del plan del ministerio si aún no hay total);
 *  todo lo demás, de lo que decidió el equipo en el borrador. */
export function hechosDe(evento: EventoFechas, b: Borrador, plan: Cuota[] = []): Hecho[] {
  const h: Hecho[] = ['siempre'];
  if (b.misa != null) h.push(b.misa ? 'misa' : 'sin_misa');
  for (const r of RUBROS) {
    const q = b.cubre[r];
    if (q === 'organizador' || q === 'ministerio') h.push(`${r}_${q}`);
  }
  const q = b.contrato.cuotas.length ? b.contrato.cuotas : plan;
  if (b.modo === 'precio' && q.some((c) => c.cuando === 'al_firmar')) h.push('anticipo');
  if (b.modo === 'donativo') h.push('donativo');
  if (evento.fecha) h.push(evento.fecha_fin && evento.fecha_fin > evento.fecha ? 'varios_dias' : 'un_dia');
  return h;
}

/** Los temas que el equipo todavía no decide. El pago siempre está decidido; los días, cuando el evento tiene fecha.
 *  El sonido ya no se pregunta como tema (va por partes en "¿Quién pone qué?"). */
export const temasSinDecidir = (evento: EventoFechas, b: Borrador): Tema[] =>
  TEMAS.map((x) => x.tema).filter((t) =>
    t === 'misa' ? b.misa == null : t === 'sonido' || t === 'pago' ? false : t === 'dias' ? !evento.fecha : b.cubre[t] == null,
  );

/** Orden del contrato: por tema (el primero de sus condiciones), luego las de siempre, luego las de a mano; dentro, por título. */
const rango = (c: ClausulaContrato) => {
  const m = modoDe(c.aplica);
  if (m !== 'cuando') return TEMAS.length + (m === 'siempre' ? 0 : 1);
  return Math.min(...condicionesDe(c.aplica).map(indiceTema));
};
export const ordenarClausulas = (cs: ClausulaContrato[]) => [...cs].sort((a, b) => rango(a) - rango(b) || a.titulo.localeCompare(b.titulo, 'es'));

export type EstadoClausula = { clausula: ClausulaContrato; estado: 'sale' | 'quitada' | 'no_sale' | 'falta'; razon: string; faltan: Tema[] };

/** Qué le pasa a cada cláusula en este evento, y por qué. Aplica si se cumplen TODAS sus condiciones (como en Riders).
 *  Si alguna depende de un tema sin decidir (y ninguna otra ya falló), queda "falta". */
export function estadoClausulas(clausulas: ClausulaContrato[], hechos: Hecho[], sinDecidir: Tema[], apagadas: string[], aMano: string[]): EstadoClausula[] {
  return ordenarClausulas(clausulas).map((c): EstadoClausula => {
    const e = (estado: EstadoClausula['estado'], razon: string, faltan: Tema[] = []) => ({ clausula: c, estado, razon, faltan });
    if (apagadas.includes(c.id)) return e('quitada', 'la quitaste');
    if (aMano.includes(c.id)) return e('sale', 'la agregó el equipo');
    const modo = modoDe(c.aplica);
    if (modo === 'a_mano') return e('no_sale', 'la pones tú en cada contrato');
    if (modo === 'siempre') return e('sale', 'aplica siempre');
    const cond = condicionesDe(c.aplica);
    const fallan = cond.filter((x) => !hechos.includes(x));
    if (!fallan.length) return e('sale', `aparece porque ${cond.map((x) => RAZON[x]).join(' y ')}`);
    const decidida = fallan.find((x) => !sinDecidir.includes(temaDe(x)!));
    if (decidida) {
      const tema = TEMAS.find((x) => x.tema === temaDe(decidida))!;
      const hay = tema.hechos.find((x) => hechos.includes(x));
      if (hay) return e('no_sale', `no sale porque ${RAZON[hay]}`);
      return e('no_sale', tema.tema === 'sonido' ? `no sale: el sonido ya va en "Quién pone qué"` : `no sale porque los ${TEMA_TXT[tema.tema]} no aplican`);
    }
    const faltan = [...new Set(fallan.map((x) => temaDe(x)!))];
    return e('falta', `falta decidir: ${faltan.map((t) => TEMA_TXT[t]).join(', ')}`, faltan);
  });
}

/** Las que salen en el contrato, ya en orden. */
export const clausulasQueAplican = (clausulas: ClausulaContrato[], hechos: Hecho[], apagadas: string[], aMano: string[]) =>
  estadoClausulas(clausulas, hechos, [], apagadas, aMano)
    .filter((x) => x.estado === 'sale')
    .map(({ clausula, razon }) => ({ clausula, razon }));

/** Sustituye {cliente}, {fecha}, {lugar} y {total}; cualquier otra cosa entre llaves queda igual. */
export const llenar = (texto: string, v: Partial<Record<'cliente' | 'fecha' | 'lugar' | 'total', string>>) =>
  texto.replace(/\{(cliente|fecha|lugar|total)\}/g, (todo, k: keyof typeof v) => v[k] ?? todo);

// ───────────── Borrador, precio y cuotas ─────────────

const quien = (s: string | undefined): Quien => (s === 'organizador' || s === 'ministerio' ? s : null);
export const deRider = (q: 'ministerio' | 'lugar' | undefined): Quien => (q === 'lugar' ? 'organizador' : q === 'ministerio' ? 'ministerio' : null);

// shortcut: los nombres van en español en los documentos (como los demás textos fijos); la pantalla usa i18n para los fijos.
const NOMBRE_FIJO: Record<ParteSonido | Rubro, string> = {
  pa: 'Bocinas (PA)', consola: 'Consola', microfonos: 'Micrófonos', cajas: 'Cajas directas', backline: 'Backline',
  comidas: 'Comidas', hospedaje: 'Hospedaje', transporte: 'Transporte', vuelos: 'Vuelos',
};
export type Renglon = { id: string; nombre: string; grupo: 'sonido' | 'logistica' | 'propio' };
/** Los renglones de "¿Quién pone qué?", en orden: sonido, logística y los propios del ministerio. */
export const renglonesDe = (a: Ajustes): Renglon[] => [
  ...SONIDO.map((id) => ({ id, nombre: NOMBRE_FIJO[id], grupo: 'sonido' as const })),
  ...RUBROS.map((id) => ({ id, nombre: NOMBRE_FIJO[id], grupo: 'logistica' as const })),
  ...a.quien_pone.extra.map((x) => ({ ...x, grupo: 'propio' as const })),
];

/** Llena los renglones que el borrador todavía no tiene: el sonido con el rider del evento, la logística con lo que
 *  contestó el cliente, y si no, con lo normal del ministerio. Lo que ya está (aunque sea "sin decidir") no se toca. */
export function completarCubre(b: Borrador, s: Solicitud, a: Ajustes, rider: QuienPoneRider | null): Borrador {
  const cubre = { ...b.cubre };
  for (const { id } of renglonesDe(a)) {
    if (id in cubre) continue;
    cubre[id] = deRider(rider?.[id as ParteSonido]) ?? quien(s[`cubre_${id}` as LlaveSolicitud]) ?? a.quien_pone.normal[id] ?? null;
  }
  return { ...b, cubre };
}

/** Qué imprime el documento: cada lado con sus renglones y, si hay, la nota entre paréntesis. "No aplica" no sale. */
export function quienPoneDe(a: Ajustes, b: Borrador) {
  const lado = (q: 'organizador' | 'ministerio') =>
    renglonesDe(a)
      .filter((r) => b.cubre[r.id] === q)
      .map((r) => (b.notas_pone?.[r.id]?.trim() ? `${r.nombre} (${b.notas_pone[r.id]!.trim()})` : r.nombre));
  return { organizador: lado('organizador'), ministerio: lado('ministerio') };
}

/** El borrador nuevo: arranca de lo que dicen el rider, el cliente y lo normal del ministerio. */
export function borradorInicial(s: Solicitud, a: Ajustes, rider: QuienPoneRider | null = null): Borrador {
  return completarCubre({
    modo: 'precio',
    tarifa_id: null,
    personas: null,
    total: null,
    motivo: '',
    donativo: null,
    misa: s.misa === 'si' ? true : s.misa === 'no' ? false : null,
    cubre: {},
    viaticos: {},
    incluye: '', // lo cubren el evento y «¿Quién pone qué?»; texto_incluye queda en la base sin usarse
    contrato: { cuotas: [], apagadas: [], a_mano: [] },
  }, s, a, rider);
}

/** Solo suman los viáticos de los rubros que cubre el ministerio. */
export const viaticosQueSuman = (b: Borrador) => RUBROS.reduce((s, r) => s + (b.cubre[r] === 'ministerio' ? (b.viaticos[r] ?? 0) : 0), 0);

/** (personas + 1 si hay parte del ministerio) × precio por persona + viáticos. Sin fila exacta, no inventa. */
export function sugerir(tarifa: Tarifa, personas: number, parteMinisterio: boolean, b: Borrador): { total: Centavos } | { falta: number } {
  const fila = tarifa.filas.find((f) => f.personas === personas);
  if (!fila) return { falta: personas };
  return { total: (personas + (parteMinisterio ? 1 : 0)) * fila.por_persona + viaticosQueSuman(b) };
}

/** Reparte en centavos; la última cuota absorbe el redondeo, así siempre suman exacto. */
export function cuotas(total: Centavos, plan: Cuota[]): CuotaContrato[] {
  let resto = total;
  return plan.map((c, i) => {
    const monto = i === plan.length - 1 ? resto : Math.floor((total * c.porcentaje) / 100);
    resto -= monto;
    return { ...c, monto };
  });
}

export const entregaDonativo = (b: Borrador): Donativo => ({ sugerido: b.donativo?.sugerido ?? null, cuando: b.donativo?.cuando ?? 'al_terminar' });

/** El contrato preparado: cuotas (si cambió el total, se rehacen con el plan) y qué cláusulas salen. */
export function prepararContrato(a: Ajustes, b: Borrador, clausulas: ClausulaContrato[], hechos: Hecho[]) {
  const total = b.modo === 'precio' ? b.total : null;
  const actuales = b.contrato.cuotas;
  const suman = actuales.reduce((s, c) => s + c.monto, 0);
  const lista = total == null ? [] : actuales.length && suman === total ? actuales : cuotas(total, a.plan_pagos);
  return {
    contrato: { ...b.contrato, cuotas: lista },
    clausulas: clausulasQueAplican(clausulas, hechos, b.contrato.apagadas, b.contrato.a_mano),
  };
}

// ───────────── Armar los documentos ─────────────

export interface Base {
  ministerio: string;
  clienteNombre: string;
  solicitud: Solicitud;
  evento: { nombre: string; fecha: string | null; fecha_fin: string | null; lugar: string };
  ajustes: Ajustes;
  borrador: Borrador;
}

/** La cotización: solo un total (o el donativo), nunca la tarifa, las personas ni los viáticos. */
export function armarCotizacion(x: Base): Contenido {
  const b = x.borrador;
  const cliente = x.clienteNombre || x.solicitud.contacto_nombre || '';
  const c: Contenido = {
    partes: { ministerio: x.ministerio, cliente, en_nombre_de: x.solicitud.en_nombre_de || cliente },
    evento: { nombre: x.evento.nombre, fecha: x.evento.fecha ?? '', fecha_fin: x.evento.fecha_fin, lugar: x.evento.lugar },
    incluye: b.incluye,
    quien_pone: quienPoneDe(x.ajustes, b),
    notas: b.modo === 'precio' ? x.ajustes.texto_iva : '',
  };
  if (b.modo === 'precio') c.total = b.total ?? 0;
  else c.donativo = entregaDonativo(b);
  return c;
}

export const CAMBIOS = { titulo: 'Cambios', texto: 'Un cambio en lo escrito en este contrato pide una firma nueva.', razon: 'aplica siempre' };
export const ANEXO = {
  titulo: 'Anexo técnico',
  texto: 'El rider vigente del ministerio, que el ministerio comparte por separado. Su versión actual aparece en este link.',
  razon: 'aplica siempre',
};

/** El contrato: el total (o donativo) sale de la cotización aceptada, para que el servidor lo acepte igual. */
export function armarContrato(x: Base, aceptada: Contenido, clausulas: { clausula: ClausulaContrato; razon: string }[]): Contenido {
  const base = armarCotizacion(x);
  delete base.total;
  delete base.donativo;
  const valores = {
    cliente: base.partes.en_nombre_de,
    fecha: fechaCorta(base.evento.fecha || null, base.evento.fecha_fin, 'es'),
    lugar: base.evento.lugar,
    total: aceptada.total != null ? dinero(aceptada.total) : '',
  };
  const c: Contenido = {
    ...base,
    clausulas: [
      ...(x.ajustes.texto_repertorio.trim() ? [{ titulo: 'Repertorio', texto: x.ajustes.texto_repertorio, razon: 'aplica siempre' }] : []),
      ...clausulas.map(({ clausula, razon }) => ({ titulo: clausula.titulo, texto: llenar(clausula.texto, valores), razon })),
      CAMBIOS,
      ANEXO,
    ],
  };
  if (aceptada.total != null) {
    c.total = aceptada.total;
    // Si el borrador cambió de total después de aceptar, las cuotas se rehacen sobre el total aceptado.
    const q = x.borrador.contrato.cuotas;
    c.cuotas = q.length && q.reduce((s, k) => s + k.monto, 0) === aceptada.total ? q : cuotas(aceptada.total, x.ajustes.plan_pagos);
  } else if (aceptada.donativo) c.donativo = aceptada.donativo;
  return c;
}

// ───────────── Cómo se lee un documento ─────────────

const FORMATO = new Intl.NumberFormat('es-MX', { style: 'currency', currency: MONEDA });
export const dinero = (c: Centavos) => `${FORMATO.format(c / 100)} ${MONEDA}`;
/** Lo que escribe el equipo ("74,800" o "74800.50") a centavos. Vacío o inválido: null. */
export function aCentavos(texto: string): Centavos | null {
  const limpio = texto.replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  return Math.round(Number(limpio) * 100);
}

const RUBRO_TXT: Record<Rubro, string> = { comidas: 'Comidas', hospedaje: 'Hospedaje', transporte: 'Transporte', vuelos: 'Vuelos' };
export function cuandoTexto(c: { cuando: Cuando; dias?: number }) {
  return c.cuando === 'al_firmar'
    ? 'Al firmar'
    : c.cuando === 'dias_antes'
      ? `${c.dias ?? 0} días antes del evento`
      : c.cuando === 'dia_evento'
        ? 'El día del evento'
        : 'Al terminar el evento';
}

/** La lista única de líneas que dibujan la hoja (Documento.tsx) y el PDF. */
export function lineasDe(c: Contenido): Linea[] {
  const contrato = Array.isArray(c.clausulas);
  const l: Linea[] = [{ tipo: 'titulo', texto: contrato ? 'Contrato de servicios' : NOMBRE_DOCUMENTO }];
  l.push({ tipo: 'dato', texto: 'Ministerio', valor: c.partes.ministerio });
  l.push({ tipo: 'dato', texto: 'Cliente', valor: c.partes.cliente });
  if (c.partes.en_nombre_de && c.partes.en_nombre_de !== c.partes.cliente) l.push({ tipo: 'dato', texto: 'En nombre de', valor: c.partes.en_nombre_de });
  if (c.evento.nombre) l.push({ tipo: 'dato', texto: 'Evento', valor: c.evento.nombre });
  l.push({ tipo: 'dato', texto: 'Fecha', valor: fechaCorta(c.evento.fecha || null, c.evento.fecha_fin, 'es') || 'Por definir' });
  if (c.evento.lugar) l.push({ tipo: 'dato', texto: 'Lugar', valor: c.evento.lugar });
  if (c.incluye.trim()) l.push({ tipo: 'titulo', texto: 'Qué incluye' }, { tipo: 'texto', texto: c.incluye });
  if (c.quien_pone) {
    const { organizador, ministerio } = c.quien_pone;
    if (organizador.length || ministerio.length) l.push({ tipo: 'titulo', texto: 'Quién pone qué' });
    if (organizador.length) l.push({ tipo: 'texto', texto: `Pone el organizador: ${organizador.join(', ')}.` });
    if (ministerio.length) l.push({ tipo: 'texto', texto: `Pone el ministerio: ${ministerio.join(', ')}.` });
  } else if (c.cubre_cliente) {
    l.push({ tipo: 'titulo', texto: 'Quién cubre qué' });
    l.push({
      tipo: 'texto',
      texto: c.cubre_cliente.length ? `El cliente cubre: ${c.cubre_cliente.map((r) => RUBRO_TXT[r].toLowerCase()).join(', ')}.` : 'El cliente no cubre gastos aparte.',
    });
  }
  if (c.total != null) {
    l.push({ tipo: 'titulo', texto: 'Precio' }, { tipo: 'dato', texto: 'Total', valor: dinero(c.total) });
    for (const q of c.cuotas ?? []) l.push({ tipo: 'dato', texto: `${q.porcentaje}% · ${cuandoTexto(q)}`, valor: dinero(q.monto) });
  } else if (c.donativo) {
    l.push({ tipo: 'titulo', texto: 'Donativo' });
    l.push(
      c.donativo.sugerido != null
        ? { tipo: 'dato', texto: 'Donativo sugerido', valor: dinero(c.donativo.sugerido) }
        : { tipo: 'texto', texto: 'Donativo voluntario' },
    );
    l.push({ tipo: 'dato', texto: 'Entrega', valor: cuandoTexto(c.donativo) });
  }
  for (const k of c.clausulas ?? []) l.push({ tipo: 'titulo', texto: k.titulo }, { tipo: 'texto', texto: k.texto });
  if (c.notas.trim()) l.push({ tipo: 'texto', texto: c.notas });
  return l;
}

// ───────────── Ejemplos de cláusulas (apagados hasta que el equipo los usa) ─────────────

/** P1: cada ejemplo se muestra con "Revísalo con un abogado antes de usarlo". */
export const EJEMPLOS: { titulo: string; texto: string; aplica: Hecho[] }[] = [
  { titulo: 'Repertorio de la misa', texto: 'El repertorio de la misa se acuerda con quien preside, respetando la liturgia.', aplica: ['misa'] },
  { titulo: 'Anticipo', texto: 'El anticipo aparta la fecha. Sin anticipo, la fecha no queda reservada.', aplica: ['anticipo'] },
  { titulo: 'Cancelación del cliente', texto: 'Si {cliente} cancela, el anticipo no se devuelve, porque la fecha quedó apartada.', aplica: ['anticipo'] },
  { titulo: 'Cancelación del ministerio', texto: 'Si el ministerio cancela, devuelve todo lo recibido.', aplica: ['siempre'] },
  { titulo: 'Fuerza mayor', texto: 'Ninguna de las partes es responsable si el evento no puede hacerse por causas ajenas a las dos.', aplica: ['siempre'] },
  { titulo: 'Cambios de fecha, lugar u horario', texto: 'Los cambios de fecha, lugar u horario se acuerdan por escrito entre las dos partes.', aplica: ['siempre'] },
  { titulo: 'Donativo', texto: 'El donativo es voluntario y ayuda a sostener el servicio del ministerio.', aplica: ['donativo'] },
];
