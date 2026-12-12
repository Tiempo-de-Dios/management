// Archivo 24 del plan: los cálculos puros de Management.
import { describe, expect, test } from 'vitest';
import { camposParaGuardar, type Invitacion, type Membresia, type Puesto } from './api';
import { estadosSecciones, faltan, fechaCorta, fechaHora, hoyLocal, idiomaDelTelefono, leerRuta, mensajeWhatsApp, ministerioDelEvento, resumen, siguientePaso, textoCambio, textoMiRespuesta, urlMapa, urlWeb } from './estado';

const mem = (id: string, instrumento: string): Membresia => ({
  id,
  tipo: 'musico',
  ref_riders: id,
  nombre_mostrar: id,
  instrumento_funcion: instrumento,
  contacto: null,
  orden: 0,
  solo_evento_id: null,
  version: 1,
});
const inv = (membresia_id: string, estado: Invitacion['estado'], contesto_otro = false): Invitacion => ({
  id: `i-${membresia_id}`,
  evento_id: 'e',
  membresia_id,
  estado,
  nota: null,
  contesto_otro,
  ultimo_canal: 'grupo',
  actualizado_en: '',
});
const puesto = (instrumento_funcion: string, cantidad: number): Puesto => ({ id: instrumento_funcion, evento_id: 'e', instrumento_funcion, cantidad });

describe('lo que falta según los puestos', () => {
  const membresias = [mem('a', 'Bajo'), mem('b', 'Voz'), mem('c', 'voz'), mem('d', 'Batería')];
  test('cuenta a los que van (confirmó o por reconfirmar), sin acentos ni mayúsculas', () => {
    const invs = [inv('a', 'declino'), inv('b', 'confirmo'), inv('c', 'por_reconfirmar'), inv('d', 'confirmo')];
    expect(faltan([puesto('Bajo', 1), puesto('Voz', 2), puesto('bateria', 1)], invs, membresias)).toEqual([{ instrumento: 'Bajo', faltan: 1 }]);
  });
  test('sin puestos no falta nada', () => {
    expect(faltan([], [], membresias)).toEqual([]);
  });
});

test('el idioma del teléfono', () => {
  expect(idiomaDelTelefono('en-US')).toBe('en');
  expect(idiomaDelTelefono('es-MX')).toBe('es');
  expect(idiomaDelTelefono('pt-BR')).toBe('es');
  expect(idiomaDelTelefono(undefined)).toBe('es');
});

test('fechas cortas', () => {
  expect(fechaCorta('2027-02-13', null, 'es')).toBe('sáb 13 feb 2027');
  expect(fechaCorta('2027-02-13', '2027-02-14', 'es')).toBe('sáb 13 – dom 14 feb 2027');
  expect(fechaCorta('2027-01-31', '2027-02-01', 'en')).toBe('Sun 31 Jan – Mon 1 Feb 2027');
  expect(fechaCorta(null, null, 'es')).toBe('');
});

test('el mensaje de WhatsApp lleva el evento, la fecha, el lugar y el link', () => {
  const m = mensajeWhatsApp({ nombre: 'Concierto', fecha: '2027-02-13', fecha_fin: null, lugar: 'Auditorio', hora_llegada: null }, 'https://x/#/r/1.a', 'es');
  expect(m).toBe('Concierto — sáb 13 feb 2027 · Auditorio\nToca tu nombre y dinos si puedes ir:\nhttps://x/#/r/1.a');
});

test('qué cambió, a partir de cambio_anterior', () => {
  const ahora = { fecha: '2027-02-13', fechaFin: null, lugar: 'Auditorio', horaLlegada: '18:00' };
  expect(textoCambio(null, ahora, 'es')).toEqual([]);
  expect(textoCambio({ fecha: '2027-02-13', fecha_fin: null, lugar: 'Auditorio', hora_llegada: '17:00' }, ahora, 'es')).toEqual([
    'La hora de llegada cambió: antes 17:00, ahora 18:00',
  ]);
  expect(textoCambio({ fecha: '2027-02-12', fecha_fin: null, lugar: 'Otro', hora_llegada: '18:00' }, ahora, 'es')).toEqual([
    'La fecha cambió: antes vie 12 feb 2027, ahora sáb 13 feb 2027',
    'El lugar cambió: antes Otro, ahora Auditorio',
  ]);
});

test('el resumen de un evento no cuenta a los retirados', () => {
  const r = resumen([inv('a', 'confirmo'), inv('b', 'por_reconfirmar'), inv('c', 'sin_contestar'), inv('d', 'declino', true), inv('e', 'retirada')]);
  expect(r).toEqual({ propuestos: 4, van: 2, sinContestar: 1, porReconfirmar: 1, declinaron: 1, contestoOtro: 1 });
});

test('al guardar solo se mandan los campos que cambiaron (cambiar la hora no borra la fecha)', () => {
  expect(camposParaGuardar({ hora_llegada: '18:30' })).toEqual({ hora_llegada: '18:30' });
  expect(camposParaGuardar({ fecha: '', lugar: 'X' })).toEqual({ fecha: null, lugar: 'X' });
});

test('un link a un evento de otro ministerio encuentra ese ministerio; si no está en ninguno, no hay', async () => {
  const datos: Record<string, { eventos: { id: string }[] }> = { a: { eventos: [{ id: 'e1' }] }, b: { eventos: [{ id: 'e2' }] } };
  const datosDe = async (id: string) => datos[id];
  expect(await ministerioDelEvento('e2', ['a', 'b'], datosDe)).toBe('b');
  expect(await ministerioDelEvento('e9', ['a', 'b'], datosDe)).toBeNull();
  expect(await ministerioDelEvento('e1', [], datosDe)).toBeNull();
});

test('la ruta sin segundo tramo no se toma a sí misma como llave, y un % suelto no tumba la app', () => {
  expect(leerRuta('#/evento')).toEqual({ v: 'eventos' });
  expect(leerRuta('#/r')).toEqual({ v: 'eventos' });
  expect(leerRuta('#/c')).toEqual({ v: 'eventos' });
  expect(leerRuta('#/evento/abc')).toEqual({ v: 'evento', id: 'abc', sec: 'equipo' });
  expect(leerRuta('#/evento/abc/trato')).toEqual({ v: 'evento', id: 'abc', sec: 'trato' });
  expect(leerRuta('#/evento/abc/datos')).toEqual({ v: 'evento', id: 'abc', sec: 'datos' });
  expect(leerRuta('#/evento/abc/otra')).toEqual({ v: 'evento', id: 'abc', sec: 'equipo' });
  expect(leerRuta('#/r/a%2Bb')).toEqual({ v: 'musico', tipo: 'grupo', t: 'a+b' });
  expect(leerRuta('#/p/a%E0b')).toEqual({ v: 'musico', tipo: 'personal', t: 'a%E0b' });
  expect(leerRuta('#/integrantes')).toEqual({ v: 'integrantes' });
  expect(leerRuta('')).toEqual({ v: 'eventos' });
});

test('las horas del servidor se muestran en la hora del teléfono, y "hoy" es el de aquí', () => {
  // 8:15 p.m. del 1 de diciembre aquí; en Greenwich ya puede ser 2 de diciembre.
  const local = new Date(2026, 11, 1, 20, 15);
  expect(fechaHora(local.toISOString(), 'es')).toBe('1 dic 2026, 8:15 p.m.');
  expect(fechaHora(local.toISOString(), 'en')).toBe('Dec 1, 2026, 8:15 PM');
  expect(hoyLocal(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
  expect(hoyLocal(new Date(2027, 0, 5, 0, 5))).toBe('2027-01-05');
});

test('por reconfirmar no se muestra como "Voy"', () => {
  expect(textoMiRespuesta('por_reconfirmar')).toBe('reconfirmar');
  expect(textoMiRespuesta('confirmo')).toBe('voy');
  expect(textoMiRespuesta('declino')).toBe('no_puedo');
  expect(textoMiRespuesta('sin_contestar')).toBeNull();
  expect(textoMiRespuesta(undefined)).toBeNull();
});

test('el aviso de privacidad solo se enlaza si es una dirección web', () => {
  expect(urlWeb('https://tiempodedios.mx/privacidad')).toBe('https://tiempodedios.mx/privacidad');
  expect(urlWeb(' http://a.mx ')).toBe('http://a.mx');
  expect(urlWeb('javascript:alert(1)')).toBe('');
  expect(urlWeb('tiempodedios.mx')).toBe('');
  expect(urlWeb('')).toBe('');
  expect(urlWeb(null)).toBe('');
});

test('el lugar se abre en Google Maps', () => {
  expect(urlMapa(' Auditorio Centro, Querétaro ')).toBe('https://www.google.com/maps/search/?api=1&query=Auditorio%20Centro%2C%20Quer%C3%A9taro');
});

test('el siguiente paso del evento sigue el orden: cotizar, confirmar, comitiva, Riders, listo', () => {
  const k = (paso: 'por_cotizar' | 'firmado' | 'cotizacion_enviada', contestada = true) => ({ paso, contestada_en: contestada ? '2026-12-01' : null, cerrada_en: null, anticipo_sin_anotar: false });
  const va = [inv('a', 'confirmo')];
  const tent = { estado: 'tentativo' as const };
  expect(siguientePaso(tent, va, [], 0, k('por_cotizar'))).toEqual({ k: 'cotizar' });
  expect(siguientePaso(tent, va, [], 0, k('por_cotizar', false)).k).toBe('listo');
  expect(siguientePaso(tent, va, [], 0, k('firmado'))).toEqual({ k: 'confirmar_evento' });
  expect(siguientePaso({ estado: 'confirmado' }, va, [], 0, k('firmado')).k).toBe('listo');
  expect(siguientePaso(tent, [inv('a', 'sin_contestar'), inv('b', 'por_reconfirmar')], [], 0, null)).toEqual({ k: 'faltan', puestos: [], sinContestar: 1, porReconfirmar: 1 });
  expect(siguientePaso(tent, va, [{ instrumento: 'Bajo', faltan: 1 }], 0, null).k).toBe('faltan');
  expect(siguientePaso(tent, [], [], 0, null)).toEqual({ k: 'sin_comitiva' });
  expect(siguientePaso(tent, va, [], 2, k('cotizacion_enviada'))).toEqual({ k: 'avisos', n: 2 });
  expect(siguientePaso({ estado: 'cancelado' }, [], [], 0, k('por_cotizar'))).toEqual({ k: 'cancelado' });
});

test('los puntos de las secciones: contratación opcional sin contratación, lista al firmar con el anticipo anotado', () => {
  const ev = { fecha: '2027-01-10', lugar: 'Parroquia', fecha_por_revisar: false };
  const va = [inv('a', 'confirmo')];
  const k = (paso: 'firmado' | 'contrato_enviado', anticipo = false) => ({ paso, contestada_en: 'x', cerrada_en: null, anticipo_sin_anotar: anticipo });
  expect(estadosSecciones(ev, va, [], 0, null)).toEqual({ equipo: 'ok', trato: 'opc', datos: 'ok' });
  expect(estadosSecciones(ev, va, [], 0, k('firmado')).trato).toBe('ok');
  expect(estadosSecciones(ev, va, [], 0, k('firmado', true)).trato).toBe('falta');
  expect(estadosSecciones(ev, va, [], 0, k('contrato_enviado')).trato).toBe('falta');
  expect(estadosSecciones(ev, [], [], 0, null).equipo).toBe('falta');
  expect(estadosSecciones({ ...ev, lugar: ' ' }, va, [], 0, null).datos).toBe('falta');
  expect(estadosSecciones(ev, va, [], 1, null).datos).toBe('aviso');
});
