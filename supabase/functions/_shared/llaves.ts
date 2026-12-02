// Llaves de los links (diseño: "El link del grupo y el link personal"). Solo usa Web Crypto: corre igual en Deno y en Node.
// La llave no se guarda: se calcula con un secreto que solo conocen las funciones.

const enc = new TextEncoder();

function base64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(secreto: string, mensaje: string): Promise<string> {
  const clave = await crypto.subtle.importKey('raw', enc.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  const firma = new Uint8Array(await crypto.subtle.sign('HMAC', clave, enc.encode(mensaje)));
  return base64url(firma.slice(0, 16)); // 128 bits
}

export const llaveGrupo = (secreto: string, eventoId: string, generacion: number) =>
  hmac(secreto, `grupo:${eventoId}:${generacion}`);

export const llavePersonal = (secreto: string, invitacionId: string, generacion: number) =>
  hmac(secreto, `personal:${invitacionId}:${generacion}`);

/** El link del cliente (contratación). Otro prefijo: una llave de grupo o personal no sirve aquí, ni al revés. */
export const llaveCliente = (secreto: string, contratacionId: string, generacion: number) =>
  hmac(secreto, `cliente:${contratacionId}:${generacion}`);

/** P4: el link del cliente sirve hasta 90 días después del evento. */
export const DIAS_LINK_CLIENTE = 90;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Separa `<uuid>.<llave>`. Regresa null si no tiene esa forma. */
export function leerToken(texto: string | null): { id: string; llave: string } | null {
  if (!texto) return null;
  const i = texto.indexOf('.');
  const id = texto.slice(0, i);
  const llave = texto.slice(i + 1);
  if (i < 0 || !UUID.test(id) || !/^[A-Za-z0-9_-]{22}$/.test(llave)) return null;
  return { id: id.toLowerCase(), llave };
}

/** Compara en tiempo constante, para no revelar cuántos caracteres coinciden. */
export function compara(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const DIA = 86_400_000;

/**
 * ¿El link sigue sirviendo? Deja de servir más de `dias` días (2 para los músicos) después de `fechaFin` (o de `fecha`).
 * El margen evita depender de la zona horaria. Un evento sin fecha todavía no caduca.
 * Fechas como `AAAA-MM-DD`; `hoy` también.
 */
export function vigente(fecha: string | null, fechaFin: string | null, hoy: string, dias = 2): boolean {
  const ultimo = fechaFin || fecha;
  if (!ultimo || Number.isNaN(Date.parse(ultimo))) return true;
  return Date.parse(hoy) - Date.parse(ultimo) <= dias * DIA;
}

/** Huella (SHA-256 en hex) del id del navegador: el servidor nunca guarda el id tal cual. */
export async function huella(texto: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(texto)));
  return [...h].map((b) => b.toString(16).padStart(2, '0')).join('');
}
