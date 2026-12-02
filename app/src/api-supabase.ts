// Modo Supabase: el servidor real. Se usa cuando existen VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.
// No se puede probar en esta Mac sin un Supabase desplegado: está en la lista de revisión de DESPLIEGUE.md.
import { createClient } from '@supabase/supabase-js';
import { camposParaGuardar, comoGuardado, type Api, type CamposBase, type EventoFila, type MinisterioFila, type Respuesta } from './api';
import { AJUSTES_VACIOS, type QuienPoneRider } from './contratacion';

const URL_SB = import.meta.env.VITE_SUPABASE_URL as string;
// El cliente se crea al primer uso: en modo demo este archivo se carga pero nunca se usa.
let cliente: ReturnType<typeof createClient> | null = null;
const sb = () => (cliente ??= createClient(URL_SB, import.meta.env.VITE_SUPABASE_ANON_KEY as string));

async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}
const rpc = <T,>(fn: string, args: Record<string, unknown>) => ok<T>(sb().rpc(fn, args) as never);

async function funcion(nombre: string, cuerpo: unknown) {
  const { data } = await sb().auth.getSession();
  const res = await fetch(`${URL_SB}/functions/v1/${nombre}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
    body: JSON.stringify(cuerpo),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error ?? 'error');
  return j;
}
async function link(query: string, init?: RequestInit) {
  return (await fetch(`${URL_SB}/functions/v1/link${query}`, init)).json();
}
/** La función pública `cliente` (sin sesión). */
async function fnCliente(cuerpo: unknown): Promise<Respuesta> {
  return (await fetch(`${URL_SB}/functions/v1/cliente`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })).json();
}
const COLS_CONTRATACION =
  'id, evento_id, cliente_nombre, cliente_contacto, solicitud, intenciones, acepta_intenciones, contestada_en, lleno_equipo, borrador, cerrada_en, creada_en, version, paso:paso_contratacion, anticipo_sin_anotar';

const hora = (h: string | null) => (h ? h.slice(0, 5) : null);

export const apiSupabase: Api = {
  modo: 'supabase',

  async sesion() {
    const { data } = await sb().auth.getSession();
    const u = data.session?.user;
    return u ? { userId: u.id, correo: u.email ?? '' } : null;
  },
  async entrarConCorreo(correo) {
    await ok(sb().auth.signInWithOtp({ email: correo.trim(), options: { emailRedirectTo: location.origin } }) as never);
    return 'enviado';
  },
  async entrarConGoogle() {
    await ok(sb().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } }) as never);
  },
  async salir() {
    await sb().auth.signOut();
  },

  async ministerios() {
    const s = await this.sesion();
    const filas = await ok<{ rol: 'lider' | 'coordinador'; ministerios: { id: string; nombre: string; marca: MinisterioFila['marca'] } }[]>(
      sb().from('cuentas_ministerio').select('rol, ministerios(id, nombre, marca)').eq('user_id', s?.userId ?? '') as never,
    );
    return filas.map((f) => ({ id: f.ministerios.id, nombre: f.ministerios.nombre, marca: f.ministerios.marca, rol: f.rol })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  },
  crearMinisterio: (nombre) => rpc<string>('crear_ministerio', { p_ref: crypto.randomUUID(), p: { nombre } }),
  async datos(m) {
    const eventos = await ok<EventoFila[]>(
      sb()
        .from('eventos')
        .select('id, ref_riders, nombre, lugar, fecha, fecha_fin, hora_llegada, estado, notas, notas_internas, version, enviado_al_grupo_en, cambio_anterior, fecha_por_revisar')
        .eq('ministerio_id', m)
        .order('fecha', { nullsFirst: false })
        .order('orden') as never,
    );
    const ids = eventos.map((e) => e.id);
    const [membresias, invitaciones, puestos, pendientes, avisos] = await Promise.all([
      ok(sb().from('membresias').select('id, tipo, ref_riders, nombre_mostrar, instrumento_funcion, contacto, orden, solo_evento_id, version').eq('ministerio_id', m).order('tipo', { ascending: false }).order('orden') as never),
      ok(sb().from('invitaciones').select('id, evento_id, membresia_id, estado, nota, contesto_otro, ultimo_canal, actualizado_en').in('evento_id', ids) as never),
      ok(sb().from('puestos').select('*').in('evento_id', ids).order('instrumento_funcion') as never),
      ok(sb().from('pendientes').select('*').in('evento_id', ids).order('hecho').order('texto') as never),
      ok(sb().from('avisos_rider').select('*').eq('ministerio_id', m) as never),
    ]);
    return {
      eventos: eventos.map((e) => ({ ...e, hora_llegada: hora(e.hora_llegada) })),
      membresias,
      invitaciones,
      puestos,
      pendientes,
      avisos,
    } as never;
  },
  async historial(e) {
    const filas = await ok<{ invitacion_id: string; estado: string; canal: string; contesto_otro: boolean; en: string; invitaciones: unknown }[]>(
      sb().from('historial_invitacion').select('invitacion_id, estado, canal, contesto_otro, en, invitaciones!inner(evento_id)').eq('invitaciones.evento_id', e).order('id', { ascending: false }) as never,
    );
    return filas.map(({ invitaciones: _i, ...h }) => h) as never;
  },

  async guardarEvento(m, ref, b, version) {
    return comoGuardado(
      await rpc('guardar_evento', { p_ministerio: m, p_ref: ref, p_base: camposParaGuardar(b), p_version_base: version, p_rider: null, p_version_rider: null }),
    );
  },
  reconfirmarian: (e, nuevos) => rpc<number>('reconfirmarian', { e, nuevos: camposParaGuardar(nuevos) }),
  async borrarEvento(e) {
    await rpc('borrar_evento', { p_id: e });
  },
  async marcarEnviado(e) {
    await ok(sb().from('eventos').update({ enviado_al_grupo_en: new Date().toISOString() }).eq('id', e) as never);
  },

  async comitivaPoner(e, mem) {
    await rpc('comitiva_poner', { p_evento: e, p_membresia: mem });
  },
  async comitivaQuitar(e, mem) {
    await rpc('comitiva_quitar', { p_evento: e, p_membresia: mem });
  },
  async marcarRespuesta(i, est) {
    await rpc('marcar_respuesta', { p_invitacion: i, p_estado: est });
  },

  async crearMembresia(m, d) {
    const r = await rpc<{ id: string }>('crear_membresia', {
      p_ministerio: m,
      p: {
        tipo: d.tipo,
        nombre_mostrar: d.nombre,
        instrumento_funcion: d.instrumento,
        contacto: d.contacto || null,
        solo_evento_id: d.soloEventoId ?? null,
        ficha: d.tipo === 'musico' ? { nombre: d.nombre, partes: [] } : { nombre: d.nombre, funcion: d.instrumento },
      },
    });
    return r.id;
  },
  async guardarMembresia(id, version, d) {
    const p: Record<string, unknown> = {};
    if (d.nombre !== undefined) p.nombre_mostrar = d.nombre;
    if (d.instrumento !== undefined) p.instrumento_funcion = d.instrumento;
    if (d.contacto !== undefined) p.contacto = d.contacto || null;
    return comoGuardado(await rpc('guardar_membresia', { p_id: id, p_version: version, p }));
  },
  async borrarMembresia(id) {
    await rpc('borrar_membresia', { p_id: id });
  },
  async borrarDatosPersona(id) {
    await rpc('borrar_datos_persona', { p_membresia: id });
  },

  async agregarPuesto(e, inst, n) {
    await ok(sb().from('puestos').insert({ evento_id: e, instrumento_funcion: inst, cantidad: n }) as never);
  },
  async cambiarPuesto(id, n) {
    await ok(sb().from('puestos').update({ cantidad: n }).eq('id', id) as never);
  },
  async borrarPuesto(id) {
    await ok(sb().from('puestos').delete().eq('id', id) as never);
  },
  async agregarPendiente(e, texto) {
    await ok(sb().from('pendientes').insert({ evento_id: e, texto }) as never);
  },
  async cambiarPendiente(id, d) {
    await ok(sb().from('pendientes').update(d).eq('id', id) as never);
  },
  async borrarPendiente(id) {
    await ok(sb().from('pendientes').delete().eq('id', id) as never);
  },

  async linkGrupo(e, nuevo) {
    return (await funcion('link-lider', { accion: nuevo ? 'nuevo' : 'ver', eventoId: e })).url;
  },
  async linkPersonal(i, nuevo) {
    return (await funcion('link-lider', { accion: nuevo ? 'personal-nuevo' : 'personal', invitacionId: i })).url;
  },

  cuentas: (m) => ok(sb().from('cuentas_ministerio').select('user_id, rol, correo').eq('ministerio_id', m) as never),
  async invitarCoordinador(m, correo) {
    await funcion('coordinadores', { accion: 'invitar', ministerioId: m, correo });
  },
  async quitarCoordinador(m, userId) {
    await funcion('coordinadores', { accion: 'quitar', ministerioId: m, userId });
  },

  linkAbrir: (t, tipo) => link(`?t=${encodeURIComponent(t)}&tipo=${tipo}`),
  linkMiInvitacion: (t, tipo, mem, disp) =>
    link(`?t=${encodeURIComponent(t)}&tipo=${tipo}&membresia=${mem}&dispositivo=${encodeURIComponent(disp)}`),
  linkContestar: (b) => link('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }),

  async ajustesContratacion(m) {
    const filas = await ok<never[]>(
      sb().from('contratacion_ajustes').select('encendida, texto_iva, texto_incluye, url_aviso_privacidad, plan_pagos, parte_ministerio, texto_repertorio, quien_pone, version').eq('ministerio_id', m) as never,
    );
    return filas[0] ?? AJUSTES_VACIOS;
  },
  guardarAjustesContratacion: (m, v, a) => rpc('guardar_ajustes_contratacion', { p_ministerio: m, p_version: v, p: a }),
  tarifas: (m) => ok(sb().from('tarifas').select('id, nombre, filas, version').eq('ministerio_id', m).order('nombre') as never),
  guardarTarifa: (m, id, v, t) => rpc('guardar_tarifa', { p_ministerio: m, p_id: id, p_version: v, p: t }),
  async borrarTarifa(id) {
    await rpc('borrar_tarifa', { p_id: id });
  },
  async riderQuienPone(e) {
    const filas = await ok<{ qp: QuienPoneRider | null }[]>(sb().from('evento_rider').select('qp:datos->quienPone').eq('evento_id', e) as never);
    return filas[0]?.qp ?? null;
  },
  clausulasContrato: (m) => ok(sb().from('clausulas_contrato').select('id, titulo, texto, aplica, version').eq('ministerio_id', m).order('titulo') as never),
  guardarClausula: (m, id, v, c) => rpc('guardar_clausula', { p_ministerio: m, p_id: id, p_version: v, p: c }),
  async borrarClausula(id) {
    await rpc('borrar_clausula', { p_id: id });
  },

  contrataciones: (m) => ok(sb().from('contrataciones').select(COLS_CONTRATACION).eq('ministerio_id', m).order('creada_en', { ascending: false }) as never),
  async contratacion(id) {
    const [fila] = await ok<never[]>(sb().from('contrataciones').select(COLS_CONTRATACION).eq('id', id) as never);
    if (!fila) return null;
    const docs = await ok<Record<string, unknown>[]>(
      sb().from('documentos').select('tipo, numero, contenido, huella, enviado_en, aceptado_en, reemplazado_por, firma').eq('contratacion_id', id).order('enviado_en') as never,
    );
    const documentos = docs.map(({ reemplazado_por, firma, ...d }) => {
      const { dispositivo: _d, ...f } = (firma ?? {}) as Record<string, unknown>;
      return { ...d, reemplazado: reemplazado_por != null, firma: firma ? f : null };
    });
    return { fila, documentos: documentos as never };
  },
  crearContratacion: (m, e, p) => rpc('crear_contratacion', { p_ministerio: m, p_evento: e, p }),
  guardarSolicitudEquipo: (id, v, s, i, a) =>
    rpc('guardar_solicitud_equipo', { p_id: id, p_version: v, p_solicitud: s, p_intenciones: i, p_acepta: a }),
  marcarContestada: (id) => rpc('marcar_contestada', { p_id: id }),
  pasarAlEvento: (id, campos) => rpc('pasar_al_evento', { p_id: id, p_campos: campos }),
  guardarBorrador: (id, v, b) => rpc('guardar_borrador', { p_id: id, p_version: v, p: b }),
  emitirDocumento: (id, tipo, n, c) => rpc('emitir_documento', { p_id: id, p_tipo: tipo, p_numero: n, p_contenido: c }),
  async linkCliente(id, nuevo) {
    return (await funcion('link-lider', { accion: nuevo ? 'cliente-nuevo' : 'cliente', contratacionId: id })).url ?? null;
  },

  clienteAbrir: async (t) => (await fetch(`${URL_SB}/functions/v1/cliente?t=${encodeURIComponent(t)}`)).json(),
  clienteGuardar: (t, solicitud, intenciones, acepta) => fnCliente({ t, accion: 'guardar', solicitud, intenciones, acepta }),
  clienteEnviar: (t) => fnCliente({ t, accion: 'enviar' }),
  clienteAceptar: (t, numero, huella) => fnCliente({ t, accion: 'aceptar_cotizacion', numero, huella }),
  clienteFirmar: (t, numero, huella, f) => fnCliente({ t, accion: 'firmar', numero, huella, ...f }),

  pagos: (id) =>
    ok(sb().from('pagos').select('id, monto, recibido_el, nota, anotado_en, anulado').eq('contratacion_id', id).order('recibido_el').order('anotado_en') as never),
  anotarPago: (id, p) => rpc('anotar_pago', { p_id: id, p }),
  anularPago: (id) => rpc('anular_pago', { p_pago: id }),
  cerrarContratacion: (id) => rpc('cerrar_contratacion', { p_id: id }),
  borrarDatosCliente: (id) => rpc('borrar_datos_cliente', { p_id: id }),
};
