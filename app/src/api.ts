// Lo que las pantallas le piden al servidor. Dos formas: Supabase (api-supabase.ts) o demo en este navegador (api-demo.ts).
// Las pantallas solo conocen esta interfaz.
import type { Ajustes, Borrador, ClausulaContrato, QuienPoneRider, Contenido, Documento, Firma, Paso, Solicitud, Tarifa, TipoDocumento } from './contratacion';

export type Rol = 'lider' | 'coordinador';
export type EstadoEvento = 'tentativo' | 'confirmado' | 'cancelado';
export type EstadoInv = 'sin_contestar' | 'confirmo' | 'declino' | 'por_reconfirmar' | 'retirada';
export type Canal = 'grupo' | 'personal' | 'lider' | 'sistema';
export type TipoAviso = 'declino_y_sigue' | 'confirmo_y_no_esta' | 'retirada_y_sigue';

export interface Sesion {
  userId: string;
  correo: string;
}
export interface MinisterioFila {
  id: string;
  nombre: string;
  rol: Rol;
  marca?: { logo?: string; principal?: string; apoyo?: string } | null; // la de Riders (núcleo, model.ts); la usan los documentos y sus PDF
}
export interface EventoFila {
  id: string;
  ref_riders: string;
  nombre: string;
  lugar: string;
  fecha: string | null; // AAAA-MM-DD
  fecha_fin: string | null;
  hora_llegada: string | null; // HH:MM
  estado: EstadoEvento;
  notas: string;
  notas_internas: string;
  version: number;
  enviado_al_grupo_en: string | null;
  cambio_anterior: CambioAnterior | null;
  fecha_por_revisar: boolean;
}
export interface CambioAnterior {
  fecha?: string | null;
  fecha_fin?: string | null;
  lugar?: string | null;
  hora_llegada?: string | null;
  en?: string;
}
export interface Membresia {
  id: string;
  tipo: 'musico' | 'equipo';
  ref_riders: string;
  nombre_mostrar: string;
  instrumento_funcion: string;
  contacto: string | null;
  orden: number;
  solo_evento_id: string | null;
  version: number;
}
export interface Invitacion {
  id: string;
  evento_id: string;
  membresia_id: string;
  estado: EstadoInv;
  nota: string | null;
  contesto_otro: boolean;
  ultimo_canal: Canal;
  actualizado_en: string;
}
export interface Historial {
  invitacion_id: string;
  estado: EstadoInv;
  canal: Canal;
  contesto_otro: boolean;
  en: string;
}
export interface Puesto {
  id: string;
  evento_id: string;
  instrumento_funcion: string;
  cantidad: number;
}
export interface Pendiente {
  id: string;
  evento_id: string;
  texto: string;
  hecho: boolean;
  a_cargo: string | null;
}
export interface Aviso {
  evento_id: string;
  ref_riders_persona: string;
  nombre: string;
  tipo: 'musico' | 'equipo';
  aviso: TipoAviso;
}
export interface Cuenta {
  user_id: string;
  rol: Rol;
  correo: string | null;
}

/** Todo lo de un ministerio que necesitan el tablero y el evento (las reglas por fila ya filtran). */
export interface DatosMinisterio {
  eventos: EventoFila[];
  membresias: Membresia[];
  invitaciones: Invitacion[];
  puestos: Puesto[];
  pendientes: Pendiente[];
  avisos: Aviso[];
}

export type Guardado = { ok: true } | { choque: true };
export type CamposBase = Partial<
  Pick<EventoFila, 'nombre' | 'lugar' | 'fecha' | 'fecha_fin' | 'hora_llegada' | 'estado' | 'notas' | 'notas_internas'>
>;

/** Lo que la página del músico recibe al abrir su link. */
export interface Abierto {
  ministerio: { id: string; nombre: string };
  evento: { nombre: string; fecha: string | null; fechaFin: string | null; lugar: string; horaLlegada: string | null; notas?: string | null };
  cambioAnterior: CambioAnterior | null;
  comitiva: { membresiaId: string; nombre: string; instrumento: string }[];
  elegido?: string | null;
}
export type ErrorLink = { error: 'link_no_sirve' | 'evento_cancelado' | 'ya_no_estas' | 'no_estas_en_la_comitiva' | string };

// ───────────── Contratación ─────────────

/** Lo que responden las funciones SQL de la contratación (diseño: "Respuestas de las funciones"). */
export type Respuesta = {
  ok?: true;
  id?: string;
  version?: number;
  numero?: number;
  huella?: string;
  evento_id?: string;
  choque?: true;
  actual?: unknown;
  error?: string;
  motivo?: string;
};
export interface ContratacionFila {
  id: string;
  evento_id: string | null;
  cliente_nombre: string;
  cliente_contacto: string;
  solicitud: Solicitud;
  intenciones: string | null;
  acepta_intenciones: boolean | null;
  contestada_en: string | null;
  lleno_equipo: boolean;
  borrador: Borrador | null;
  cerrada_en: string | null;
  creada_en: string;
  version: number;
  paso: Paso;
  anticipo_sin_anotar: boolean;
}
/** Un pago anotado (bloque 2). No se borra: se anula. */
export interface Pago {
  id: string;
  monto: number; // centavos
  recibido_el: string;
  nota: string;
  anotado_en: string;
  anulado: boolean;
}
/** "Datos de hoy" del cliente: solo con un contrato firmado. Del rider, solo los horarios de la última versión emitida. */
export interface DatosHoy {
  evento: { fecha: string | null; fecha_fin: string | null; lugar: string; hora_llegada: string | null } | null;
  rider: { numero: number; emitida_en: string; horarios: Record<string, string> | null } | null;
}
/** Lo que la página del cliente recibe al abrir su link. */
export interface AbiertoCliente {
  ministerio: { id: string; nombre: string; marca: { logo?: string; principal?: string; apoyo?: string } | null; texto_repertorio: string; url_aviso_privacidad: string };
  solicitud: Solicitud;
  intenciones: string | null;
  acepta_intenciones: boolean | null;
  enviada: boolean;
  paso: Paso;
  documentos: Documento[];
  evento_cancelado: boolean;
  datos_hoy: DatosHoy | null;
}
export type FirmaCliente = Pick<Firma, 'nombre' | 'en_nombre_de' | 'trazo'> & { dispositivo: string };

export interface Api {
  modo: 'demo' | 'supabase';
  /** Solo la demo: borra su base y vuelve a los datos de prueba. */
  reiniciar?: () => Promise<void>;
  // Cuentas
  sesion(): Promise<Sesion | null>;
  entrarConCorreo(correo: string): Promise<'enviado' | 'dentro'>;
  entrarConGoogle(): Promise<void>;
  salir(): Promise<void>;
  // Ministerios
  ministerios(): Promise<MinisterioFila[]>;
  crearMinisterio(nombre: string): Promise<string>;
  datos(ministerioId: string): Promise<DatosMinisterio>;
  historial(eventoId: string): Promise<Historial[]>;
  // Eventos
  guardarEvento(ministerioId: string, ref: string, base: CamposBase, version: number | null): Promise<Guardado>;
  reconfirmarian(eventoId: string, nuevos: CamposBase): Promise<number>;
  borrarEvento(eventoId: string): Promise<void>;
  marcarEnviado(eventoId: string): Promise<void>;
  // Comitiva
  comitivaPoner(eventoId: string, membresiaId: string): Promise<void>;
  comitivaQuitar(eventoId: string, membresiaId: string): Promise<void>;
  marcarRespuesta(invitacionId: string, estado: 'confirmo' | 'declino'): Promise<void>;
  // Integrantes
  crearMembresia(
    ministerioId: string,
    d: { tipo: 'musico' | 'equipo'; nombre: string; instrumento: string; contacto: string; soloEventoId?: string },
  ): Promise<string>;
  guardarMembresia(id: string, version: number, d: { nombre?: string; instrumento?: string; contacto?: string | null }): Promise<Guardado>;
  borrarMembresia(id: string): Promise<void>;
  borrarDatosPersona(id: string): Promise<void>;
  // Puestos y pendientes
  agregarPuesto(eventoId: string, instrumento: string, cantidad: number): Promise<void>;
  cambiarPuesto(id: string, cantidad: number): Promise<void>;
  borrarPuesto(id: string): Promise<void>;
  agregarPendiente(eventoId: string, texto: string): Promise<void>;
  cambiarPendiente(id: string, d: { hecho?: boolean; a_cargo?: string | null }): Promise<void>;
  borrarPendiente(id: string): Promise<void>;
  // Links (función link-lider)
  linkGrupo(eventoId: string, nuevo?: boolean): Promise<string>;
  linkPersonal(invitacionId: string, nuevo?: boolean): Promise<string>;
  // Coordinadores (función coordinadores)
  cuentas(ministerioId: string): Promise<Cuenta[]>;
  invitarCoordinador(ministerioId: string, correo: string): Promise<void>;
  quitarCoordinador(ministerioId: string, userId: string): Promise<void>;
  // Página del músico (función link)
  linkAbrir(t: string, tipo: 'grupo' | 'personal'): Promise<Abierto | ErrorLink>;
  linkMiInvitacion(t: string, tipo: 'grupo' | 'personal', membresiaId: string, dispositivo: string): Promise<{ estado?: EstadoInv; contestoOtro?: boolean }>;
  linkContestar(b: {
    t: string;
    tipo: 'grupo' | 'personal';
    membresiaId: string;
    respuesta: 'voy' | 'no_puedo';
    nota: string;
    dispositivo: string;
    noEsYo: boolean;
  }): Promise<{ ok: true } | ErrorLink>;
  // Contratación: ajustes, tarifas y cláusulas
  ajustesContratacion(m: string): Promise<Ajustes>;
  guardarAjustesContratacion(m: string, version: number | null, a: Partial<Ajustes>): Promise<Respuesta>;
  tarifas(m: string): Promise<Tarifa[]>;
  guardarTarifa(m: string, id: string | null, version: number | null, t: Pick<Tarifa, 'nombre' | 'filas'>): Promise<Respuesta>;
  borrarTarifa(id: string): Promise<void>;
  clausulasContrato(m: string): Promise<ClausulaContrato[]>;
  guardarClausula(m: string, id: string | null, version: number | null, c: Pick<ClausulaContrato, 'titulo' | 'texto' | 'aplica'>): Promise<Respuesta>;
  borrarClausula(id: string): Promise<void>;
  /** Del rider del evento, solo quién pone cada parte del sonido. null: el evento no tiene rider. */
  riderQuienPone(eventoId: string): Promise<QuienPoneRider | null>;
  // Contratación: el trabajo del equipo
  contrataciones(m: string): Promise<ContratacionFila[]>;
  contratacion(id: string): Promise<{ fila: ContratacionFila; documentos: Documento[] } | null>;
  crearContratacion(m: string, eventoId: string | null, p: { cliente_nombre: string; cliente_contacto: string; fecha?: string }): Promise<Respuesta>;
  guardarSolicitudEquipo(id: string, version: number, solicitud: Solicitud, intenciones: string, acepta: boolean | null): Promise<Respuesta>;
  marcarContestada(id: string): Promise<Respuesta>;
  pasarAlEvento(id: string, campos: ('fecha' | 'fecha_fin' | 'lugar')[]): Promise<Respuesta>;
  guardarBorrador(id: string, version: number, b: Borrador): Promise<Respuesta>;
  emitirDocumento(id: string, tipo: TipoDocumento, numero: number, contenido: Contenido): Promise<Respuesta>;
  /** El link del cliente (función link-lider). null si la contratación está cerrada. */
  linkCliente(id: string, nuevo?: boolean): Promise<string | null>;
  // Página del cliente (función cliente)
  clienteAbrir(t: string): Promise<AbiertoCliente | ErrorLink>;
  clienteGuardar(t: string, solicitud: Solicitud, intenciones: string, acepta: boolean | null): Promise<Respuesta>;
  clienteEnviar(t: string): Promise<Respuesta>;
  clienteAceptar(t: string, numero: number, huella: string): Promise<Respuesta>;
  clienteFirmar(t: string, numero: number, huella: string, firma: FirmaCliente): Promise<Respuesta>;
  // Contratación, bloque 2: después de firmar
  pagos(id: string): Promise<Pago[]>;
  anotarPago(id: string, p: { monto: number; recibido_el: string; nota: string }): Promise<Respuesta>;
  anularPago(pagoId: string): Promise<Respuesta>;
  cerrarContratacion(id: string): Promise<Respuesta>;
  borrarDatosCliente(id: string): Promise<Respuesta>;
}

/** Todo lo de contratación de un ministerio, para "Descargar todo" (R9). Se arma con las lecturas de siempre. */
export async function todoDelMinisterio(api: Api, m: string) {
  const [ajustes, tarifas, clausulas, filas] = await Promise.all([
    api.ajustesContratacion(m),
    api.tarifas(m),
    api.clausulasContrato(m),
    api.contrataciones(m),
  ]);
  const contrataciones = await Promise.all(
    filas.map(async (fila) => ({ ...fila, documentos: (await api.contratacion(fila.id))?.documentos ?? [], pagos: await api.pagos(fila.id) })),
  );
  return { ajustes, tarifas, clausulas, contrataciones };
}

/** Convierte lo que regresan las funciones SQL de guardar. */
export const comoGuardado = (r: { ok?: boolean; choque?: boolean } | null): Guardado => (r?.choque ? { choque: true } : { ok: true });

/** Solo los campos que vienen: uno que no cambió no se manda (si se mandara vacío, la base lo borraría). Vacío en fechas y hora = null. */
export const camposParaGuardar = (b: CamposBase) =>
  Object.fromEntries(Object.entries(b).map(([k, v]) => [k, k === 'fecha' || k === 'fecha_fin' || k === 'hora_llegada' ? v || null : v]));
