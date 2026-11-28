// Lo que las pantallas le piden al servidor. Dos formas: Supabase (api-supabase.ts) o demo en este navegador (api-demo.ts).
// Las pantallas solo conocen esta interfaz.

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
  evento: { nombre: string; fecha: string | null; fechaFin: string | null; lugar: string; horaLlegada: string | null };
  cambioAnterior: CambioAnterior | null;
  comitiva: { membresiaId: string; nombre: string; instrumento: string }[];
  elegido?: string | null;
}
export type ErrorLink = { error: 'link_no_sirve' | 'evento_cancelado' | 'ya_no_estas' | 'no_estas_en_la_comitiva' | string };

export interface Api {
  modo: 'demo' | 'supabase';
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
}

/** Convierte lo que regresan las funciones SQL de guardar. */
export const comoGuardado = (r: { ok?: boolean; choque?: boolean } | null): Guardado => (r?.choque ? { choque: true } : { ok: true });

/** Solo los campos que vienen: uno que no cambió no se manda (si se mandara vacío, la base lo borraría). Vacío en fechas y hora = null. */
export const camposParaGuardar = (b: CamposBase) =>
  Object.fromEntries(Object.entries(b).map(([k, v]) => [k, k === 'fecha' || k === 'fecha_fin' || k === 'hora_llegada' ? v || null : v]));
