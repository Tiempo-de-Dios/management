// La sección "Contratación y pagos" del evento (plan, punto 19): por etapas que se pliegan solas; solo la activa abierta.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ContratacionFila, EventoFila, MinisterioFila, Pago, Respuesta } from './api';
import {
  etapaActiva,
  aCentavos,
  armarContrato,
  armarCotizacion,
  borradorInicial,
  completarCubre,
  ANEXO,
  CAMBIOS,
  cuandoTexto,
  dinero,
  condicionesDe,
  estadoClausulas,
  hechosDe,
  modoDe,
  prepararContrato,
  PARTES_SONIDO,
  PREGUNTAS,
  quienSonido,
  renglonesDe,
  RUBROS,
  sugerir,
  temaDe,
  temasSinDecidir,
  type Ajustes,
  type Base,
  type Borrador,
  type ClausulaContrato,
  type Documento as Doc,
  type QuienPoneRider,
  type Rubro,
  type Paso,
  type Tarifa,
  type Tema,
} from './contratacion';
import { GRUPOS, grupoTxt, nombreRenglon, temaTxt } from './AjustesContratacion';
import { fechaCorta, fechaHora, hoyLocal } from './estado';
import { Documento } from './Documento';
import { copiar } from './Evento';
import type { Lang, T } from './i18n';
import { faltaAceptar, Preguntas, type Respuestas } from './Preguntas';
import { Field, Ico, Seg, useApp, useCarga, useConfirmar, useEscape } from './ui';

export const etiquetaPaso = (t: T, p: Paso) => t(`paso_${p}`);

/** El mensaje de WhatsApp para el cliente. */
export const mensajeCliente = (t: T, fila: Pick<ContratacionFila, 'cliente_nombre' | 'paso'>, url: string) =>
  t(fila.paso === 'por_contestar' ? 'wa_preguntas' : 'wa_listo', { n: fila.cliente_nombre || '', url });

/** Copiar link, Mandar por WhatsApp y Nuevo link (R11). */
export function LinkCliente({ fila, verLink }: { fila: Pick<ContratacionFila, 'id' | 'cliente_nombre' | 'cliente_contacto' | 'paso'>; verLink?: boolean }) {
  const { t, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    api.linkCliente(fila.id).then(setUrl, () => setUrl(null));
  }, [api, fila.id]);
  if (url === null) return null;
  const tel = fila.cliente_contacto.replace(/\D/g, '');
  return (
    <div className="stack-xs">
      {verLink && (
        <div className="link-caja">
          <code>{url || t('cargando')}</code>
        </div>
      )}
    <div className="row flexwrap">
      {ventana}
      <button
        type="button"
        className="btn"
        disabled={!url}
        onClick={() => window.open(`https://wa.me/${tel.length >= 10 ? tel : ''}?text=${encodeURIComponent(mensajeCliente(t, fila, url!))}`, '_blank', 'noopener')}
      >
        <Ico n="mensaje" /> {t('mandarWhatsApp')}
      </button>
      <button
        type="button"
        className="btn ghost"
        disabled={!url}
        onClick={async () => {
          setCopiado(await copiar(url!));
          setTimeout(() => setCopiado(false), 1500);
        }}
      >
        <Ico n="copiar" /> {copiado ? t('copiado') : t('copiarLink')}
      </button>
      <button
        type="button"
        className="btn ghost"
        onClick={async () => {
          if (!(await pedir(t('k_nuevoLinkSeguro'), { si: t('k_nuevoLink') }))) return;
          setUrl(await api.linkCliente(fila.id, true));
        }}
      >
        {t('k_nuevoLink')}
      </button>
    </div>
    </div>
  );
}

/** Crear una contratación: con evento (R8) o sin él (el evento nace cuando el cliente contesta). */
export function NuevaContratacion({ ministerioId, eventoId, onCerrar, onListo }: { ministerioId: string; eventoId: string | null; onCerrar: () => void; onListo: () => void }) {
  const { t, api } = useApp();
  useEscape(onCerrar);
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [error, setError] = useState('');
  const crear = async () => {
    try {
      const r = await api.crearContratacion(ministerioId, eventoId, { cliente_nombre: nombre.trim(), cliente_contacto: contacto.trim() });
      if (r.error) return setError(t(r.error === 'ya_tiene' ? 'k_yaTiene' : r.error === 'apagada' ? 'k_apagada' : 'm_noSeGuardo'));
      onListo();
      onCerrar();
    } catch (e) {
      setError(t('error', { m: (e as Error).message }));
    }
  };
  return (
    <div className="modal-fondo" role="presentation" onClick={onCerrar}>
      <form
        className="modal stack-sm"
        role="dialog"
        aria-modal="true"
        aria-label={t('k_nueva')}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (nombre.trim()) void crear();
        }}
      >
        <h2>{t('k_nueva')}</h2>
        <p className="small muted">{t('k_nuevaSub')}</p>
        <Field label={t('k_cliente')}>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} required autoFocus maxLength={200} />
        </Field>
        <Field label={t('k_contacto')} hint={t('k_contactoSub')}>
          <input value={contacto} onChange={(e) => setContacto(e.target.value)} maxLength={200} />
        </Field>
        {error && <p className="aviso">{error}</p>}
        <div className="row flexwrap">
          <button type="submit" className="btn" disabled={!nombre.trim()}>
            {t('k_crear')}
          </button>
          <button type="button" className="btn ghost" onClick={onCerrar}>
            {t('cancelar')}
          </button>
        </div>
      </form>
    </div>
  );
}

/** R6: el equipo llena la solicitud por el cliente y la marca como contestada. */
export function LlenarSolicitud({ fila, ajustes, onCerrar, onListo }: { fila: ContratacionFila; ajustes: Ajustes; onCerrar: () => void; onListo: () => void }) {
  const { t, api } = useApp();
  useEscape(onCerrar);
  const [v, setV] = useState<Respuestas>({ solicitud: fila.solicitud, intenciones: fila.intenciones ?? '', acepta: fila.acepta_intenciones });
  const [error, setError] = useState('');
  const listo = async () => {
    try {
      const g = await api.guardarSolicitudEquipo(fila.id, fila.version, v.solicitud, v.intenciones, v.acepta);
      if (g.choque) return setError(t('choque'));
      if (g.error) return setError(t('m_noSeGuardo'));
      const r = await api.marcarContestada(fila.id);
      if (r.error) return setError(t(r.error === 'falta_aceptar' ? 'c_faltaAceptar' : 'm_noSeGuardo'));
      onListo();
      onCerrar();
    } catch (e) {
      setError(t('error', { m: (e as Error).message }));
    }
  };
  return (
    <div className="modal-fondo" role="presentation" onClick={onCerrar}>
      <div className="modal stack-sm modal-largo" role="dialog" aria-modal="true" aria-label={t('k_llenar')} onClick={(e) => e.stopPropagation()}>
        <h2>{t('k_llenar')}</h2>
        <Preguntas t={t} modo="equipo" valor={v} onCambio={setV} textoRepertorio="" urlAviso={ajustes.url_aviso_privacidad} />
        {error && <p className="aviso">{error}</p>}
        <div className="row flexwrap">
          <button type="button" className="btn" disabled={faltaAceptar(v)} onClick={listo}>
            {t('k_marcarContestada')}
          </button>
          <button type="button" className="btn ghost" onClick={onCerrar}>
            {t('cancelar')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ───────────── La sección dentro del evento ─────────────

/** Lo de la contratación del evento. Se carga en el evento: de aquí salen también su punto en la barra y el siguiente paso. */
export function useDatosContratacion(ministerioId: string, ev: EventoFila | undefined) {
  const { api } = useApp();
  return useCarga(async () => {
    if (!ev) return null;
    const [ajustes, tarifas, clausulas, lista, rider] = await Promise.all([
      api.ajustesContratacion(ministerioId),
      api.tarifas(ministerioId),
      api.clausulasContrato(ministerioId),
      api.contrataciones(ministerioId),
      api.riderQuienPone(ev.id).catch(() => null), // sin rider, el sonido arranca de lo normal
    ]);
    const fila = lista.find((c) => c.evento_id === ev.id && !c.cerrada_en) ?? lista.find((c) => c.evento_id === ev.id);
    const [det, pagos] = fila ? await Promise.all([api.contratacion(fila.id), api.pagos(fila.id)]) : [null, []];
    return { ajustes, tarifas, clausulas, det, pagos, rider };
  }, [ministerioId, ev?.id, ev?.version]);
}

export function SeccionContratacion({
  ministerio,
  ev,
  k,
  recargarEvento,
}: {
  ministerio: MinisterioFila;
  ev: EventoFila;
  k: ReturnType<typeof useDatosContratacion>;
  recargarEvento: () => void;
}) {
  const { t } = useApp();
  const [nueva, setNueva] = useState(false);
  const { datos, error, recargar } = k;

  if (error) return <p className="aviso">{t('error', { m: error })}</p>;
  if (!datos) return <p className="muted">{t('cargando')}</p>;
  // Apagada y sin contratación: es opcional; se dice dónde encenderla.
  if (!datos.ajustes.encendida && !datos.det)
    return (
      <section className="card stack-sm">
        <h2>{t('k_titulo')}</h2>
        <p className="small muted">{t('k_apagadaOpc')}</p>
        <a className="btn ghost alinear-izq" href="#/ajustes">
          {t('k_encender')} <Ico n="flechaDer" />
        </a>
      </section>
    );
  // Sin contratación, o con la anterior cerrada, se puede agregar otra (R8, R10).
  const agregar = datos.ajustes.encendida && (!datos.det || datos.det.fila.cerrada_en) && (
    <section className="card stack-sm">
      <h2>{t('k_titulo')}</h2>
      <p className="small muted">{t('k_agregarSub')}</p>
      <button type="button" className="btn ghost alinear-izq" onClick={() => setNueva(true)}>
        <Ico n="mas" /> {t('k_agregar')}
      </button>
      {nueva && <NuevaContratacion ministerioId={ministerio.id} eventoId={ev.id} onCerrar={() => setNueva(false)} onListo={recargar} />}
    </section>
  );
  if (!datos.det) return agregar || null;
  return (
    <>
    {agregar}
    <Trabajo
      key={datos.det.fila.version + ':' + datos.det.documentos.length + ':' + datos.pagos.length}
      ministerio={ministerio}
      ev={ev}
      ajustes={datos.ajustes}
      tarifas={datos.tarifas}
      clausulas={datos.clausulas}
      rider={datos.rider}
      fila={datos.det.fila}
      documentos={datos.det.documentos}
      pagos={datos.pagos}
      recargar={() => {
        recargar();
        recargarEvento();
      }}
    />
    </>
  );
}

function Trabajo({
  ministerio,
  ev,
  ajustes,
  tarifas,
  clausulas,
  rider,
  fila,
  documentos,
  pagos,
  recargar,
}: {
  ministerio: MinisterioFila;
  ev: EventoFila;
  ajustes: Ajustes;
  tarifas: Tarifa[];
  clausulas: ClausulaContrato[];
  rider: QuienPoneRider | null;
  fila: ContratacionFila;
  documentos: Doc[];
  pagos: Pago[];
  recargar: () => void;
}) {
  const { t, lang, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const [b, setB] = useState<Borrador>(() =>
    fila.borrador ? completarCubre(fila.borrador, fila.solicitud, ajustes, rider) : borradorInicial(fila.solicitud, ajustes, rider),
  );
  const [notas, setNotas] = useState<string[]>([]); // renglones con la nota abierta
  const [version, setVersion] = useState(fila.version);
  const [cambiado, setCambiado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [choque, setChoque] = useState(false);
  const [llenar, setLlenar] = useState(false);
  const [vista, setVista] = useState<'' | 'cotizacion'>('');
  const [totalTxt, setTotalTxt] = useState(b.total != null ? String(b.total / 100) : '');
  const [donTxt, setDonTxt] = useState(b.donativo?.sugerido != null ? String(b.donativo.sugerido / 100) : '');
  const [viaTxt, setViaTxt] = useState<Partial<Record<Rubro, string>>>(() =>
    Object.fromEntries(Object.entries(b.viaticos).map(([r, v]) => [r, v != null ? String(v / 100) : ''])),
  );
  const [cuotaTxt, setCuotaTxt] = useState<Record<number, string>>({}); // la cuota que se está escribiendo
  const [sonMixto, setSonMixto] = useState(() => quienSonido(b.cubre) === 'mixto');

  const poner = (cambios: Partial<Borrador>) => {
    setB((x) => ({ ...x, ...cambios }));
    setCambiado(true);
  };
  const cerrada = !!fila.cerrada_en;
  const firmada = documentos.some((d) => d.tipo === 'contrato' && d.firma);

  // Cuotas listas (con el plan del ministerio), hechos y cláusulas.
  const listo: Borrador = { ...b, contrato: prepararContrato(ajustes, b, [], []).contrato };
  const hechos = hechosDe(ev, listo, ajustes.plan_pagos);
  const estados = estadoClausulas(clausulas, hechos, temasSinDecidir(ev, listo), listo.contrato.apagadas, listo.contrato.a_mano);
  const aplican = estados.filter((x) => x.estado === 'sale').map(({ clausula, razon }) => ({ clausula, razon }));
  const renglones = renglonesDe(ajustes);
  // Lo que falta decidir: cada renglón sin marcar, y los temas que piden las cláusulas (la logística ya va en los renglones).
  const pendientes: { id: string; txt: string }[] = [
    ...[...new Set(estados.flatMap((x) => x.faltan))].filter((x) => !(RUBROS as readonly string[]).includes(x)).map((x) => ({ id: x, txt: temaTxt(t, x) })),
    ...renglones.filter((r) => b.cubre[r.id] == null).map((r) => ({ id: r.id, txt: nombreRenglon(t, r) })),
  ];
  const fijas = [...(ajustes.texto_repertorio.trim() ? ['Repertorio'] : []), CAMBIOS.titulo, ANEXO.titulo];
  const ultimaFirma = documentos.filter((d) => d.tipo === 'contrato' && d.firma).at(-1);
  const apagar = (id: string) => poner({ contrato: { ...b.contrato, apagadas: [...b.contrato.apagadas, id], a_mano: b.contrato.a_mano.filter((x) => x !== id) } });
  const ponerla = (id: string) => poner({ contrato: { ...b.contrato, a_mano: [...b.contrato.a_mano, id], apagadas: b.contrato.apagadas.filter((x) => x !== id) } });
  const automatica = (id: string) => poner({ contrato: { ...b.contrato, apagadas: b.contrato.apagadas.filter((x) => x !== id) } });
  const quitarMano = (id: string) => poner({ contrato: { ...b.contrato, a_mano: b.contrato.a_mano.filter((x) => x !== id) } });
  const deMano = estados.filter((x) => modoDe(x.clausula.aplica) === 'a_mano');
  const solas = estados.filter((x) => modoDe(x.clausula.aplica) !== 'a_mano');
  const noVan = solas.filter((x) => x.estado === 'no_sale' || x.estado === 'falta');
  /** Debajo de cada respuesta: qué agrega al contrato, o qué espera a que se decida. */
  const efecto = (tema: Tema) => {
    const toca = (x: (typeof estados)[number]) => modoDe(x.clausula.aplica) === 'cuando' && condicionesDe(x.clausula.aplica).some((h) => temaDe(h) === tema);
    const espera = estados.filter((x) => x.faltan.includes(tema)).map((x) => x.clausula.titulo);
    if (espera.length) return <span className="hint aviso-suave">{t('k_dependeDeEsto', { x: espera.join(', ') })}</span>;
    const agrega = estados.filter((x) => x.estado === 'sale' && toca(x) && !b.contrato.a_mano.includes(x.clausula.id)).map((x) => x.clausula.titulo);
    return agrega.length ? <span className="hint">{t('k_agrega', { x: agrega.join(', ') })}</span> : null;
  };
  const ir = (x: string) => {
    const el = document.getElementById(`tema-${x}`) ?? document.getElementById('tema-sonido');
    el?.closest('details')?.setAttribute('open', '');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  // Se decide al abrir y cada vez que cambia el paso; no mientras se llena (no se cierra lo que estás llenando).
  const abierta = useMemo(
    () => etapaActiva(fila.paso, !!fila.contestada_en, renglones.filter((r) => b.cubre[r.id] == null).length),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fila.paso, fila.contestada_en],
  );
  const base: Base = { ministerio: ministerio.nombre, clienteNombre: fila.cliente_nombre, solicitud: fila.solicitud, evento: ev, ajustes, borrador: listo };
  const vivos = documentos.filter((d) => !d.reemplazado);
  const aceptada = vivos.find((d) => d.tipo === 'cotizacion' && d.aceptado_en);
  const cotizacion = armarCotizacion(base);
  const contrato = aceptada ? armarContrato(base, aceptada.contenido, aplican) : null;
  const contratoVivo = contrato ?? armarContrato(base, cotizacion, aplican); // se arma a la vista mientras llenas
  const siguiente = (tipo: Doc['tipo']) => Math.max(0, ...documentos.filter((d) => d.tipo === tipo).map((d) => d.numero)) + 1;
  const tarifa = tarifas.find((x) => x.id === b.tarifa_id);
  const sug = tarifa && b.personas ? sugerir(tarifa, b.personas, ajustes.parte_ministerio, b) : null;
  const marca = { nombre: ministerio.nombre, logo: ministerio.marca?.logo, principal: ministerio.marca?.principal };

  const guardarBorrador = async (): Promise<boolean> => {
    const r = await api.guardarBorrador(fila.id, version, listo);
    if (r.choque) {
      setAviso(t('choque'));
      return false;
    }
    if (r.version) setVersion(r.version);
    setCambiado(false);
    return !r.error;
  };
  const tras = (r: Respuesta) => {
    if (r.choque) setChoque(true);
    else if (r.error) setAviso(r.error === 'no_valido' ? t('k_noValido', { m: r.motivo ?? '' }) : r.error === 'evento_cancelado' ? t('m_cancelado') : t('m_noSeGuardo'));
    else recargar();
  };
  const mandar = async (tipo: Doc['tipo']) => {
    setAviso('');
    if (tipo === 'contrato' && pendientes.length) {
      const x = pendientes.map((p) => p.txt.toLowerCase()).join(', ');
      if (!(await pedir(t('k_faltaMandar', { x }), { si: t('k_mandarAsi') }))) return;
    }
    if (!(await guardarBorrador())) return;
    tras(await api.emitirDocumento(fila.id, tipo, siguiente(tipo), tipo === 'contrato' ? contrato! : cotizacion));
  };

  const precioListo = b.modo === 'donativo' || (b.total != null && b.total > 0);
  const deLaSolicitud = (k: 'fecha' | 'fecha_fin' | 'lugar') =>
    k === 'lugar' ? [fila.solicitud.lugar, fila.solicitud.ciudad].map((x) => x?.trim()).filter(Boolean).join(', ') : (fila.solicitud[k] ?? '').trim();
  const diferencias = (['fecha', 'fecha_fin', 'lugar'] as const).filter((k) => {
    const s = deLaSolicitud(k);
    return s && s !== (ev[k] ?? '');
  });

  const renglon = (r: (typeof renglones)[number]) => {
    const nombre = nombreRenglon(t, r);
    const nota = b.notas_pone?.[r.id];
    const conNota = nota != null || notas.includes(r.id);
    return (
      <div className="renglon-pone" key={r.id} id={`tema-${r.id}`}>
        <span>
          {nombre}{' '}
          {!conNota && (
            <button type="button" className="link" onClick={() => setNotas([...notas, r.id])}>
              {t('qp_agregarNota')}
            </button>
          )}
        </span>
        <Seg
          label={nombre}
          value={b.cubre[r.id] ?? undefined}
          onChange={(v) => poner({ cubre: { ...b.cubre, [r.id]: v } })}
          options={[
            { v: 'ministerio', label: t('qp_nosotros') },
            { v: 'organizador', label: t('qp_organizador') },
            { v: 'no_aplica', label: t('k_noAplica') },
          ]}
        />
        {conNota && (
          <input
            className="nota-pone"
            value={nota ?? ''}
            maxLength={200}
            placeholder={t('qp_notaEj')}
            aria-label={t('qp_nota', { x: nombre })}
            onChange={(e) => poner({ notas_pone: { ...b.notas_pone, [r.id]: e.target.value } })}
          />
        )}
        {(RUBROS as readonly string[]).includes(r.id) && <span className="nota-pone">{efecto(r.id as Rubro)}</span>}
      </div>
    );
  };
  const sinMarcar = renglones.filter((r) => b.cubre[r.id] == null).length;
  const recibido = pagos.filter((p) => !p.anulado).reduce((x, p) => x + p.monto, 0);
  const totalK = ultimaFirma?.contenido.total ?? (b.modo === 'precio' ? b.total : null);

  return (
    <section className="card stack-sm">
      {ventana}
      <div className="row-between">
        <h2>{t('k_titulo')}</h2>
        <span className="row flexwrap">
          {fila.anticipo_sin_anotar && <span className="estado-chip por_reconfirmar">{t('k_anticipo')}</span>}
          <span className="estado-chip tentativo">{etiquetaPaso(t, fila.paso)}</span>
        </span>
      </div>
      <p className="small muted">
        {fila.cliente_nombre}
        {fila.cliente_contacto && ` · ${fila.cliente_contacto}`}
      </p>
      {cerrada ? <p className="small muted">{t('k_cerrada')}</p> : <LinkCliente fila={fila} verLink />}
      {aviso && <p className="aviso">{aviso}</p>}
      {choque && (
        <div className="choque">
          <span>{t('k_choque')}</span>
          <button type="button" className="btn ghost" onClick={recargar}>
            {t('k_verLaQueSeMando')}
          </button>
        </div>
      )}

      <Etapa titulo={t('k_solicitud')} abierta={abierta === 'solicitud'} hecha={!!fila.contestada_en} resumen={fila.cliente_nombre}>
      {!fila.contestada_en ? (
        <div className="stack-xs">
          <p className="small">{t('k_sinContestar')}</p>
          {!cerrada && (
            <button type="button" className="btn ghost alinear-izq" onClick={() => setLlenar(true)}>
              {t('k_llenar')}
            </button>
          )}
          {llenar && <LlenarSolicitud fila={fila} ajustes={ajustes} onCerrar={() => setLlenar(false)} onListo={recargar} />}
        </div>
      ) : (
        <div className="stack-xs">
          <dl className="respuestas-cliente">
            {[...PREGUNTAS.map((p) => p.llave), 'algo_mas' as const]
              .map((k) => [k, fila.solicitud[k]] as const)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{t(`p_${k}` as never)}</dt>
                  <dd>{['si', 'no', 'no_se', 'organizador', 'ministerio'].includes(v as string) ? t(RESP[v as string]) : v}</dd>
                </div>
              ))}
          </dl>
          {fila.intenciones && (
            <p className="nota-privada">
              <span className="badge">{t('k_privado')}</span> {fila.intenciones}
            </p>
          )}
          {diferencias.map((k) => (
            <div key={k} className="aviso row-between">
              <span>{t('k_diferencia', { c: t(k === 'fecha_fin' ? 'p_fecha_fin' : k === 'fecha' ? 'p_fecha' : 'p_lugar') })}</span>
              <button
                type="button"
                className="btn ghost"
                onClick={async () => {
                  // R4: igual que al guardar el evento, primero se dice a cuántos se les pedirá reconfirmar (MG-6).
                  // Una fecha que no se entiende no se puede contar: el servidor contesta fecha_no_valida y no cambia nada.
                  const n = await api.reconfirmarian(ev.id, { [k]: deLaSolicitud(k) }).catch(() => 0);
                  if (n > 0 && !(await pedir(t('seReconfirmara', { n })))) return;
                  const r = await api.pasarAlEvento(fila.id, [k]);
                  if (r.error === 'fecha_no_valida') setAviso(t('k_fechaNoValida'));
                  else recargar();
                }}
              >
                {t('k_pasarAlEvento')}
              </button>
            </div>
          ))}
        </div>
      )}
      </Etapa>

      {fila.contestada_en && !cerrada && (
        <>
          {/* ¿Quién pone qué? De aquí salen la tabla del documento y las cláusulas de misa */}
          <Etapa titulo={t('qp_titulo')} abierta={abierta === 'quien'} hecha={sinMarcar === 0}>
          <p className="hint">{t('qp_sub')}</p>
          <div className="field" id="tema-misa">
            <span>{t('p_misa')}</span>
            <Seg label={t('p_misa')} value={b.misa == null ? undefined : b.misa ? 'si' : 'no'} onChange={(v) => poner({ misa: v === 'si' })} options={[{ v: 'si', label: t('p_si') }, { v: 'no', label: t('p_no') }]} />
            {efecto('misa')}
          </div>
          {GRUPOS.map((g) => {
            const rs = renglones.filter((r) => r.grupo === g);
            if (!rs.length) return null;
            const partes = g === 'sonido' ? rs.filter((r) => (PARTES_SONIDO as readonly string[]).includes(r.id)) : [];
            const resto = rs.filter((r) => !partes.includes(r));
            const son = sonMixto ? 'mixto' : quienSonido(b.cubre);
            return (
              <div className="stack-xs" key={g}>
                <h4>{grupoTxt(t, g)}</h4>
                {g === 'sonido' && rider && Object.keys(rider).length > 0 && <span className="hint">{t('qp_delRider')}</span>}
                {partes.length > 0 && (
                  // Las cuatro partes del sonido se contestan juntas; "parte y parte" abre cada una. Se guardan igual, parte por parte.
                  <div className="renglon-pone" id="tema-sonido">
                    <span>{t('qp_sonidoQuien')}</span>
                    <Seg
                      label={t('qp_sonidoQuien')}
                      value={son ?? undefined}
                      onChange={(v) => {
                        setSonMixto(v === 'mixto');
                        if (v !== 'mixto') poner({ cubre: { ...b.cubre, ...Object.fromEntries(partes.map((r) => [r.id, v])) } });
                      }}
                      options={[
                        { v: 'organizador', label: t('qp_organizador') },
                        { v: 'ministerio', label: t('qp_nosotros') },
                        { v: 'mixto', label: t('qp_mixto') },
                      ]}
                    />
                    {son === 'mixto' && <span className="hint nota-pone">{t('qp_mixtoSub')}</span>}
                  </div>
                )}
                {son === 'mixto' && partes.map(renglon)}
                {resto.map(renglon)}
              </div>
            );
          })}
          </Etapa>

          <Etapa
            titulo={t('k_cotizacion')}
            abierta={abierta === 'cotizacion'}
            hecha={!!aceptada}
            resumen={aceptada && (aceptada.contenido.total != null ? dinero(aceptada.contenido.total) : t('k_conDonativo'))}
          >
          <Seg label={t('k_cotizacion')} value={b.modo} onChange={(modo) => poner({ modo })} options={[{ v: 'precio', label: t('k_conPrecio') }, { v: 'donativo', label: t('k_conDonativo') }]} />
          {b.modo === 'precio' ? (
            <div className="stack-xs">
              <div className="grid2">
                <Field label={t('k_tarifa')}>
                  <select value={b.tarifa_id ?? ''} onChange={(e) => poner({ tarifa_id: e.target.value || null })}>
                    <option value="">—</option>
                    {tarifas.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nombre}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t('k_personas')}>
                  <input type="number" min={1} value={b.personas ?? ''} onChange={(e) => poner({ personas: e.target.value ? Number(e.target.value) : null })} />
                </Field>
              </div>
              {sug &&
                ('falta' in sug ? (
                  <p className="aviso">{t('k_noHayPrecio', { n: sug.falta })}</p>
                ) : (
                  <p className="row-between small">
                    <span>{t('k_sugerido', { x: dinero(sug.total) })}</span>
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setTotalTxt(String(sug.total / 100));
                        poner({ total: sug.total });
                      }}
                    >
                      {t('k_usarSugerido')}
                    </button>
                  </p>
                ))}
              <Field label={t('k_total')} hint={b.total != null ? dinero(b.total) : t('k_totalSub')}>
                <input
                  inputMode="decimal"
                  value={totalTxt}
                  onChange={(e) => {
                    setTotalTxt(e.target.value);
                    poner({ total: aCentavos(e.target.value) });
                  }}
                />
              </Field>
              <Field label={t('k_motivo')} hint={t('k_motivoSub')}>
                <input value={b.motivo} onChange={(e) => poner({ motivo: e.target.value })} />
              </Field>
            </div>
          ) : (
            <div className="grid2">
              <Field label={t('k_donativoSugerido')} hint={t('k_opcional')}>
                <input
                  inputMode="decimal"
                  value={donTxt}
                  onChange={(e) => {
                    setDonTxt(e.target.value);
                    poner({ donativo: { cuando: b.donativo?.cuando ?? 'al_terminar', sugerido: aCentavos(e.target.value) } });
                  }}
                />
              </Field>
              <div className="field">
                <span>{t('k_entrega')}</span>
                <Seg
                  label={t('k_entrega')}
                  value={b.donativo?.cuando ?? 'al_terminar'}
                  onChange={(cuando) => poner({ donativo: { sugerido: b.donativo?.sugerido ?? null, cuando } })}
                  options={[
                    { v: 'dia_evento', label: cuandoTexto({ cuando: 'dia_evento' }) },
                    { v: 'al_terminar', label: cuandoTexto({ cuando: 'al_terminar' }) },
                  ]}
                />
              </div>
            </div>
          )}
          <details className="avanzado">
            <summary>{t('k_viaticos')}</summary>
            <div className="stack-xs">
              <p className="hint">{t('k_viaticosSub')}</p>
              {RUBROS.filter((r) => b.cubre[r] === 'ministerio').map((r) => (
                <Field key={r} label={t(`rubro_${r}`)}>
                  <input
                    inputMode="decimal"
                    value={viaTxt[r] ?? ''}
                    onChange={(e) => {
                      setViaTxt({ ...viaTxt, [r]: e.target.value });
                      poner({ viaticos: { ...b.viaticos, [r]: aCentavos(e.target.value) ?? undefined } });
                    }}
                  />
                </Field>
              ))}
            </div>
          </details>
          <Field label={t('k_incluye')}>
            <textarea value={b.incluye} onChange={(e) => poner({ incluye: e.target.value })} />
          </Field>
          <div className="row flexwrap">
            <button type="button" className="btn" disabled={!precioListo} onClick={() => mandar('cotizacion')}>
              {t('k_mandarCotizacion')}
            </button>
            <button type="button" className="btn ghost" onClick={() => setVista(vista === 'cotizacion' ? '' : 'cotizacion')}>
              {t('k_vistaPrevia')}
            </button>
            {cambiado && (
              <button type="button" className="btn ghost" onClick={guardarBorrador}>
                {t('guardar')}
              </button>
            )}
          </div>
          {vista === 'cotizacion' && <Documento doc={{ tipo: 'cotizacion', numero: siguiente('cotizacion'), huella: '', contenido: cotizacion, firma: null }} marca={marca} />}
          </Etapa>

          <Etapa
            titulo={t('k_contrato')}
            abierta={abierta === 'contrato'}
            hecha={firmada}
            resumen={ultimaFirma ? t('k_firmadoEl', { f: fechaCorta(ultimaFirma.aceptado_en?.slice(0, 10) ?? null, null, lang) }) : undefined}
          >
          {b.modo === 'precio' && listo.contrato.cuotas.length > 0 && (
            <div className="stack-xs">
              {listo.contrato.cuotas.map((q, i) => (
                <div className="row-between cuota" key={i}>
                  <span className="small">
                    {q.porcentaje}% · {cuandoTexto(q)}
                  </span>
                  <input
                    inputMode="decimal"
                    className="corto"
                    aria-label={t('k_monto')}
                    disabled={i === listo.contrato.cuotas.length - 1}
                    value={cuotaTxt[i] ?? String(q.monto / 100)}
                    onChange={(e) => setCuotaTxt({ ...cuotaTxt, [i]: e.target.value })}
                    onBlur={(e) => {
                      const { [i]: _, ...resto } = cuotaTxt;
                      setCuotaTxt(resto); // al salir se vuelve a mostrar el monto guardado (o el que no se aceptó se descarta)
                      const m = aCentavos(e.target.value);
                      const total = b.total ?? 0;
                      const otras = listo.contrato.cuotas.reduce((s, x, j) => s + (j === i || j === listo.contrato.cuotas.length - 1 ? 0 : x.monto), 0);
                      if (m == null || m + otras > total) return;
                      const nuevas = listo.contrato.cuotas.map((x, j) => (j === i ? { ...x, monto: m } : x));
                      nuevas[nuevas.length - 1] = { ...nuevas[nuevas.length - 1], monto: total - otras - m };
                      poner({ contrato: { ...b.contrato, cuotas: nuevas.map((x) => ({ ...x, porcentaje: total ? Math.round((x.monto * 100) / total) : x.porcentaje })) } });
                    }}
                  />
                </div>
              ))}
              <span className="hint">{t('k_cuotasSub')}</span>
            </div>
          )}
          {ultimaFirma && (
            <p className="aviso">
              {t('k_firmadoEl', { f: fechaCorta(ultimaFirma.aceptado_en?.slice(0, 10) ?? null, null, lang) })} {t('k_firmadoMandar')}
            </p>
          )}
          {pendientes.length > 0 && (
            <div className="aviso row flexwrap">
              <span>{t('k_faltaDecidir')}</span>
              {pendientes.map((x) =>
                x.id === 'dias' ? (
                  <b key={x.id}>{x.txt}</b>
                ) : (
                  <button type="button" className="link" key={x.id} onClick={() => ir(x.id)}>
                    {x.txt}
                  </button>
                ),
              )}
            </div>
          )}
          <h4>{t('k_contratoLleva')}</h4>
          <ul className="lista-clausulas">
            {solas
              .filter((x) => x.estado === 'sale' || x.estado === 'quitada')
              .map(({ clausula: c, estado, razon }) => (
                <li key={c.id} className={`clausula-estado ${estado}`}>
                  <span>
                    <span aria-hidden>{estado === 'sale' ? '✓' : '○'}</span> <b>{c.titulo}</b> <span className="hint">{razon}</span>
                  </span>{' '}
                  <button type="button" className="link" onClick={() => (estado === 'sale' ? apagar(c.id) : automatica(c.id))}>
                    {estado === 'sale' ? t('k_quitar') : t('k_volverAuto')}
                  </button>
                </li>
              ))}
            {deMano.map(({ clausula: c, estado }) => (
              <li key={c.id}>
                <label className="check">
                  <input type="checkbox" checked={estado === 'sale'} onChange={(e) => (e.target.checked ? ponerla(c.id) : quitarMano(c.id))} />
                  <span>{c.titulo}</span>
                </label>
              </li>
            ))}
          </ul>
          {noVan.length > 0 && (
            <details className="avanzado">
              <summary>{t('k_noVan', { n: noVan.length })}</summary>
              <ul className="lista-clausulas">
                {noVan.map(({ clausula: c, razon }) => (
                  <li key={c.id} className="clausula-estado no_sale">
                    <b>{c.titulo}</b> <span className="hint">{razon}</span>{' '}
                    <button type="button" className="link" onClick={() => ponerla(c.id)}>
                      {t('k_ponerla')}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <p className="hint">{t('a_fijas', { x: fijas.join(' · ') })}</p>
          <details className="avanzado contrato-vivo">
            <summary>{t('k_asiVaN', { n: aplican.length })}</summary>
            <Documento doc={{ tipo: 'contrato', numero: siguiente('contrato'), huella: '', contenido: contratoVivo, firma: null }} marca={marca} />
          </details>
          <button type="button" className={ultimaFirma ? 'btn ghost alinear-izq' : 'btn alinear-izq'} disabled={!contrato} onClick={() => mandar('contrato')}>
            {t('k_mandarContrato')}
          </button>
          {!contrato && <span className="hint">{t('k_contratoEspera')}</span>}
          </Etapa>
        </>
      )}

      {firmada && (
        <Etapa titulo={t('k_pagos')} abierta={abierta === 'pagos'} hecha={totalK != null && totalK > 0 && recibido >= totalK} resumen={totalK != null ? `${dinero(recibido)} / ${dinero(totalK)}` : undefined}>
          <Pagos contratacionId={fila.id} pagos={pagos} total={totalK} recibido={recibido} recargar={recargar} />
        </Etapa>
      )}

      <div className="row flexwrap">
        {!cerrada && !firmada && (
          <button
            type="button"
            className="btn ghost"
            onClick={async () => {
              if (!(await pedir(t('k_cerrarSeguro'), { si: t('k_cerrar'), peligro: true }))) return;
              tras(await api.cerrarContratacion(fila.id));
            }}
          >
            {t('k_cerrar')}
          </button>
        )}
        {ministerio.rol === 'lider' && (
          <button
            type="button"
            className="btn ghost"
            onClick={async () => {
              if (!(await pedir(t('k_borrarDatosSeguro'), { si: t('k_borrarDatos'), peligro: true }))) return;
              tras(await api.borrarDatosCliente(fila.id));
            }}
          >
            {t('k_borrarDatos')}
          </button>
        )}
      </div>

      <Historial fila={fila} documentos={documentos} pagos={pagos} lang={lang} t={t} />
    </section>
  );
}

/** Una etapa de la contratación: se pliega con su título (lineamientos 6: aire y líneas finas, sin cajas sobre cajas). */
function Etapa({ titulo, abierta, hecha, resumen, children }: { titulo: string; abierta: boolean; hecha?: boolean; resumen?: string; children: ReactNode }) {
  // Una etapa ya hecha se queda en un renglón: ✓, título, resumen y "Ver / Editar".
  const { t } = useApp();
  return (
    <details className={'etapa' + (hecha ? ' hecha' : '')} open={abierta}>
      <summary>
        <h3>
          {hecha && (
            <span className="pt pt-ok" aria-hidden="true">
              <Ico n="check" />
            </span>
          )}{' '}
          {titulo}
        </h3>
        {hecha && resumen && <span className="etapa-resumen">{resumen}</span>}
        {hecha && <span className="etapa-ver">{t('verEditar')}</span>}
      </summary>
      <div className="stack-sm">{children}</div>
    </details>
  );
}

const RESP: Record<string, 'p_si' | 'p_no' | 'p_noSe' | 'p_organizador' | 'p_ministerio'> = {
  si: 'p_si',
  no: 'p_no',
  no_se: 'p_noSe',
  organizador: 'p_organizador',
  ministerio: 'p_ministerio',
};

/** El historial se arma ordenando por fecha lo que ya está guardado. */
function Historial({ fila, documentos, pagos, lang, t }: { fila: ContratacionFila; documentos: Doc[]; pagos: Pago[]; lang: Lang; t: T }) {
  const nombre = (d: Doc) => t(d.tipo === 'contrato' ? 'k_contratoN' : 'k_cotizacionN', { n: d.numero });
  const filas = [
    { en: fila.creada_en, txt: t('k_h_creada') },
    ...(fila.contestada_en ? [{ en: fila.contestada_en, txt: t(fila.lleno_equipo ? 'k_h_llenoEquipo' : 'k_h_contesto') }] : []),
    ...documentos.flatMap((d) => [
      { en: d.enviado_en, txt: t('k_h_enviada', { d: nombre(d) }) + (d.reemplazado ? ` · ${t('k_reemplazado')}` : '') },
      ...(d.aceptado_en ? [{ en: d.aceptado_en, txt: t(d.tipo === 'contrato' ? 'k_h_firmo' : 'k_h_acepto', { d: nombre(d) }) }] : []),
    ]),
    ...pagos.map((p) => ({ en: p.anotado_en, txt: t('k_h_pago', { x: dinero(p.monto) }) + (p.anulado ? ` · ${t('k_anulado')}` : '') })),
    ...(fila.cerrada_en ? [{ en: fila.cerrada_en, txt: t('k_h_cerrada') }] : []),
  ].sort((a, b) => a.en.localeCompare(b.en));
  return (
    <details className="avanzado">
      <summary>{t('k_historial')}</summary>
      <ul className="historial">
        {filas.map((f, i) => (
          <li key={i}>
            {fechaHora(f.en, lang)} · {f.txt}
          </li>
        ))}
      </ul>
    </details>
  );
}


/** Los pagos (bloque 2): solo se anotan y se anulan. Arriba, cuánto se ha recibido y cuánto falta del total del contrato. */
function Pagos({ contratacionId, pagos, total, recibido, recargar }: { contratacionId: string; pagos: Pago[]; total: number | null; recibido: number; recargar: () => void }) {
  const { t, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState(() => hoyLocal());
  const [nota, setNota] = useState('');
  const [aviso, setAviso] = useState('');
  const centavos = aCentavos(monto);
  const anotar = async () => {
    setAviso('');
    const r = await api.anotarPago(contratacionId, { monto: centavos!, recibido_el: fecha, nota: nota.trim() });
    if (r.error) return setAviso(t('k_pagoNoValido'));
    recargar();
  };
  return (
    <div className="stack-xs">
      {ventana}
      <p className="hint">{t('k_pagosSub')}</p>
      {total != null && total > 0 && (
        <div className="stack-xs saldo">
          <dl className="saldo-cifras">
            <div>
              <dt>{t('k_totalContrato')}</dt>
              <dd>{dinero(total)}</dd>
            </div>
            <div>
              <dt>{t('k_recibido')}</dt>
              <dd>{dinero(recibido)}</dd>
            </div>
            <div>
              <dt>{t('k_saldo')}</dt>
              <dd>{dinero(Math.max(0, total - recibido))}</dd>
            </div>
          </dl>
          <div
            className="barra-avance"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.round((recibido * 100) / total))}
            aria-label={t('k_avance', { p: Math.min(100, Math.round((recibido * 100) / total)) })}
          >
            <span style={{ width: `${Math.min(100, (recibido * 100) / total)}%` }} />
          </div>
        </div>
      )}
      {pagos.length === 0 ? (
        <p className="small muted">{t('k_sinPagos')}</p>
      ) : (
        <ul className="lista-pagos">
          {pagos.map((p) => (
            <li key={p.id} className={p.anulado ? 'anulado' : undefined}>
              <span>
                <b>{dinero(p.monto)}</b> · {p.recibido_el}
                {p.nota && ` · ${p.nota}`}
                {p.anulado && ` · ${t('k_anulado')}`}
              </span>
              {!p.anulado && (
                <button
                  type="button"
                  className="link"
                  onClick={async () => {
                    if (!(await pedir(t('k_anularSeguro'), { si: t('k_anular'), peligro: true }))) return;
                    await api.anularPago(p.id);
                    recargar();
                  }}
                >
                  {t('k_anular')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="grid2">
        <Field label={t('k_monto')} hint={centavos != null ? dinero(centavos) : undefined}>
          <input inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} />
        </Field>
        <Field label={t('k_recibidoEl')}>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </Field>
      </div>
      <Field label={t('k_nota')}>
        <input value={nota} maxLength={500} placeholder={t('k_notaEj')} onChange={(e) => setNota(e.target.value)} />
      </Field>
      {aviso && <p className="aviso">{aviso}</p>}
      <button type="button" className="btn alinear-izq" disabled={!centavos || !fecha} onClick={anotar}>
        {t('k_anotarPago')}
      </button>
    </div>
  );
}
