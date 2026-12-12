// Cálculos puros de Management (sin servidor ni pantalla). Una regla, un lugar: las pantallas los usan de aquí.
import type { Abierto, CambioAnterior, ContratacionFila, EstadoInv, EventoFila, Invitacion, Membresia, Puesto } from './api';
import type { Lang } from './i18n';

/** "Va" para el conteo: confirmó, o confirmó y se le pidió reconfirmar. */
export const cuentaComoVa = (e: EstadoInv) => e === 'confirmo' || e === 'por_reconfirmar';

export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

/** Lo que falta según los puestos: por cada puesto, cuántos de los que van tienen ese instrumento o función. */
export function faltan(puestos: Puesto[], invitaciones: Invitacion[], membresias: Membresia[]): { instrumento: string; faltan: number }[] {
  const porId = new Map(membresias.map((m) => [m.id, m]));
  const van = invitaciones.filter((i) => cuentaComoVa(i.estado)).map((i) => porId.get(i.membresia_id));
  return puestos
    .map((p) => {
      const n = van.filter((m) => m && norm(m.instrumento_funcion) === norm(p.instrumento_funcion)).length;
      return { instrumento: p.instrumento_funcion, faltan: Math.max(0, p.cantidad - n) };
    })
    .filter((f) => f.faltan > 0);
}

/** El idioma de la página del músico: inglés si el teléfono está en inglés; español en cualquier otro caso. */
export const idiomaDelTelefono = (lenguaje: string | undefined): Lang => (lenguaje?.toLowerCase().startsWith('en') ? 'en' : 'es');

const MESES: Record<Lang, string[]> = {
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
const DIAS: Record<Lang, string[]> = {
  es: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

/** "sáb 13 feb 2027" (o "sáb 13 – dom 14 feb 2027"). Sin fecha: "". */
export function fechaCorta(fecha: string | null, fin: string | null, lang: Lang): string {
  if (!fecha) return '';
  const f = (s: string) => {
    const [a, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(a, m - 1, d));
    return { dia: DIAS[lang][dt.getUTCDay()], d, mes: MESES[lang][m - 1], a };
  };
  const x = f(fecha);
  if (!fin || fin === fecha) return `${x.dia} ${x.d} ${x.mes} ${x.a}`;
  const y = f(fin);
  return x.mes === y.mes && x.a === y.a ? `${x.dia} ${x.d} – ${y.dia} ${y.d} ${y.mes} ${y.a}` : `${x.dia} ${x.d} ${x.mes} – ${y.dia} ${y.d} ${y.mes} ${y.a}`;
}

/** Una marca de tiempo del servidor (ISO, UTC) en la hora de este teléfono: "1 dic 2026, 8:15 p.m.". */
export const fechaHora = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/** La fecha de hoy aquí ("2026-12-31"); toISOString daría la de Greenwich, que en México ya es mañana desde las 6 p.m. */
export const hoyLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Qué le dice la página del músico sobre su respuesta. Por reconfirmar no es "Voy": hubo un cambio y tiene que volver a contestar. */
export function textoMiRespuesta(e: EstadoInv | undefined): 'reconfirmar' | 'voy' | 'no_puedo' | null {
  if (e === 'por_reconfirmar') return 'reconfirmar';
  if (e === 'confirmo') return 'voy';
  if (e === 'declino') return 'no_puedo';
  return null;
}

/** Las secciones del evento, en orden (como Riders D-105): una a la vez, cada una con su dirección. */
export const SECCIONES_EVENTO = ['equipo', 'trato', 'datos'] as const;
export type SeccionEvento = (typeof SECCIONES_EVENTO)[number];

export type Ruta =
  | { v: 'eventos' }
  | { v: 'evento'; id: string; sec: SeccionEvento }
  | { v: 'integrantes' }
  | { v: 'coordinadores' }
  | { v: 'ajustes' }
  | { v: 'musico'; tipo: 'grupo' | 'personal'; t: string }
  | { v: 'cliente'; t: string };

/** La pantalla que pide el hash ("#/evento/<id>", "#/r/<llave>"…). Sin segundo tramo o con algo desconocido: el tablero. */
export function leerRuta(hash: string): Ruta {
  const h = hash.replace(/^#\/?/, '');
  const i = h.indexOf('/');
  const a = i < 0 ? h : h.slice(0, i);
  const b = i < 0 ? '' : h.slice(i + 1);
  let llave = b;
  try {
    llave = decodeURIComponent(b);
  } catch {
    /* un % suelto (link cortado): se manda tal cual y el servidor dice que no sirve */
  }
  if (a === 'r' && b) return { v: 'musico', tipo: 'grupo', t: llave };
  if (a === 'p' && b) return { v: 'musico', tipo: 'personal', t: llave };
  if (a === 'c' && b) return { v: 'cliente', t: llave };
  if (a === 'evento' && b) {
    const [id, sec] = b.split('/');
    return { v: 'evento', id, sec: (SECCIONES_EVENTO as readonly string[]).includes(sec) ? (sec as SeccionEvento) : 'equipo' };
  }
  if (a === 'integrantes') return { v: 'integrantes' };
  if (a === 'coordinadores') return { v: 'coordinadores' };
  if (a === 'ajustes') return { v: 'ajustes' };
  return { v: 'eventos' };
}

/** Link de búsqueda de Google Maps para un lugar escrito a mano. */
export const urlMapa = (lugar: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugar.trim())}`;

/** Solo se enlaza una dirección web (http o https); cualquier otra cosa ("javascript:…") no se vuelve link. */
export const urlWeb = (u: string | null | undefined) => (u && /^https?:\/\/\S+$/i.test(u.trim()) ? u.trim() : '');

/** El mensaje que se arma para WhatsApp. */
export function mensajeWhatsApp(ev: Pick<EventoFila, 'nombre' | 'fecha' | 'fecha_fin' | 'lugar' | 'hora_llegada'>, url: string, lang: Lang): string {
  const cuando = [fechaCorta(ev.fecha, ev.fecha_fin, lang), ev.lugar].filter(Boolean).join(' · ');
  return lang === 'en'
    ? `${ev.nombre || 'Event'}${cuando ? ` — ${cuando}` : ''}\nTap your name and tell us if you can come:\n${url}`
    : `${ev.nombre || 'Evento'}${cuando ? ` — ${cuando}` : ''}\nToca tu nombre y dinos si puedes ir:\n${url}`;
}

/** "Qué cambió" desde que la gente confirmó: lo arma la página con `cambio_anterior` (el servidor no redacta textos). */
export function textoCambio(
  antes: CambioAnterior | null,
  ahora: { fecha: string | null; fechaFin: string | null; lugar: string; horaLlegada: string | null },
  lang: Lang,
): string[] {
  if (!antes) return [];
  const out: string[] = [];
  const t = lang === 'en' ? { f: 'Date', l: 'Place', h: 'Arrival time', a: 'before', b: 'now' } : { f: 'La fecha', l: 'El lugar', h: 'La hora de llegada', a: 'antes', b: 'ahora' };
  const cambio = (titulo: string, a: string, b: string) => out.push(lang === 'en' ? `${titulo} changed: ${t.a} ${a || '—'}, ${t.b} ${b || '—'}` : `${titulo} cambió: ${t.a} ${a || '—'}, ${t.b} ${b || '—'}`);
  if ('fecha' in antes || 'fecha_fin' in antes) {
    const a = fechaCorta(antes.fecha ?? null, antes.fecha_fin ?? null, lang);
    const b = fechaCorta(ahora.fecha, ahora.fechaFin, lang);
    if (a !== b) cambio(t.f, a, b);
  }
  if ((antes.lugar ?? '') !== ahora.lugar) cambio(t.l, antes.lugar ?? '', ahora.lugar);
  if ((antes.hora_llegada ?? null) !== ahora.horaLlegada) cambio(t.h, antes.hora_llegada ?? '', ahora.horaLlegada ?? '');
  return out;
}

/** Conteos de un evento para el tablero. */
export function resumen(invs: Invitacion[]) {
  const vivas = invs.filter((i) => i.estado !== 'retirada');
  return {
    propuestos: vivas.length,
    van: vivas.filter((i) => cuentaComoVa(i.estado)).length,
    sinContestar: vivas.filter((i) => i.estado === 'sin_contestar').length,
    porReconfirmar: vivas.filter((i) => i.estado === 'por_reconfirmar').length,
    declinaron: vivas.filter((i) => i.estado === 'declino').length,
    contestoOtro: vivas.filter((i) => i.contesto_otro).length,
  };
}

/** ¿El link es un error? */
export const esError = (r: Abierto | { error: string }): r is { error: string } => 'error' in r;

/** En cuál de los otros ministerios está el evento: un link a un evento abre ese ministerio en vez de decir que no sirve. */
export async function ministerioDelEvento(eventoId: string, otros: string[], datosDe: (id: string) => Promise<{ eventos: { id: string }[] }>): Promise<string | null> {
  for (const id of otros) if ((await datosDe(id)).eventos.some((e) => e.id === eventoId)) return id;
  return null;
}

type Falta = { instrumento: string; faltan: number }[];
type KDelEvento = Pick<ContratacionFila, 'paso' | 'contestada_en' | 'cerrada_en' | 'anticipo_sin_anotar'> | null | undefined;

/** Lo único que conviene hacer ahora en un evento (franja de arriba del evento y renglón del tablero). */
export type Siguiente =
  | { k: 'cancelado' }
  | { k: 'cotizar' }
  | { k: 'confirmar_evento' }
  | { k: 'faltan'; puestos: Falta; sinContestar: number; porReconfirmar: number }
  | { k: 'sin_comitiva' }
  | { k: 'avisos'; n: number }
  | { k: 'listo' };

export function siguientePaso(ev: Pick<EventoFila, 'estado'>, invs: Invitacion[], falta: Falta, avisos: number, k: KDelEvento): Siguiente {
  if (ev.estado === 'cancelado') return { k: 'cancelado' };
  if (k && !k.cerrada_en && k.contestada_en && k.paso === 'por_cotizar') return { k: 'cotizar' };
  if (k && (k.paso === 'firmado' || k.paso === 'firmado_con_cambio') && ev.estado === 'tentativo') return { k: 'confirmar_evento' };
  const r = resumen(invs);
  if (falta.length || r.sinContestar || r.porReconfirmar) return { k: 'faltan', puestos: falta, sinContestar: r.sinContestar, porReconfirmar: r.porReconfirmar };
  if (!r.propuestos) return { k: 'sin_comitiva' };
  if (avisos) return { k: 'avisos', n: avisos };
  return { k: 'listo' };
}

/** El punto de cada sección en la barra: ✓ lista, ! le falta, ○ opcional. */
export type EstadoSeccion = 'ok' | 'falta' | 'opc' | 'aviso';
export function estadosSecciones(
  ev: Pick<EventoFila, 'fecha' | 'lugar' | 'fecha_por_revisar'>,
  invs: Invitacion[],
  falta: Falta,
  avisos: number,
  k: KDelEvento,
): Record<SeccionEvento, EstadoSeccion> {
  const r = resumen(invs);
  const firmado = k && (k.paso === 'firmado' || k.paso === 'firmado_con_cambio');
  return {
    equipo: falta.length || r.sinContestar || r.porReconfirmar || !r.propuestos ? 'falta' : 'ok',
    trato: !k ? 'opc' : k.cerrada_en || (firmado && !k.anticipo_sin_anotar) ? 'ok' : 'falta',
    datos: !ev.fecha || !ev.lugar.trim() || ev.fecha_por_revisar ? 'falta' : avisos ? 'aviso' : 'ok',
  };
}
