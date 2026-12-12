// La página del cliente, #/c/<token> (plan, punto 18): sin cuenta. Preguntas → espera → cotización → contrato → lo firmado.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AbiertoCliente, DatosHoy, Respuesta } from './api';
import type { Documento as Doc } from './contratacion';
import { Documento } from './Documento';
import { esError, fechaCorta, idiomaDelTelefono } from './estado';
import { Firma } from './Firma';
import { makeT, type Clave, type Lang, type T } from './i18n';
import { idNavegador } from './Musico';
import { descargarPdf, type Marca } from './pdf';
import { faltaAceptar, Preguntas, type Respuestas } from './Preguntas';
import { useApp } from './ui';

export function Cliente({ token }: { token: string }) {
  const { api } = useApp();
  const [lang, setLang] = useState<Lang>(() => idiomaDelTelefono(navigator.language));
  const t = makeT(lang);
  const [abierto, setAbierto] = useState<AbiertoCliente | { error: string } | null>(null);
  const [resp, setResp] = useState<Respuestas>({ solicitud: {}, intenciones: '', acepta: null });
  const [aviso, setAviso] = useState<Clave | ''>('');
  const [enviando, setEnviando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [enNombreDe, setEnNombreDe] = useState('');
  const [trazo, setTrazo] = useState<[number, number][][] | null>(null);
  const guardado = useRef('');
  const [guardoAlgo, setGuardoAlgo] = useState(false); // para "Borrador guardado": solo tras un guardado de esta visita
  const [guardando, setGuardando] = useState(false);
  const [vuelta, setVuelta] = useState(0); // cada recarga empieza la firma de cero

  const cargar = useCallback(() => {
    api.clienteAbrir(token).then(
      (r) => {
        setAbierto(r);
        setTrazo(null);
        setVuelta((v) => v + 1);
        if (!esError(r as never)) {
          const a = r as AbiertoCliente;
          setResp({ solicitud: a.solicitud ?? {}, intenciones: a.intenciones ?? '', acepta: a.acepta_intenciones });
          guardado.current = JSON.stringify([a.solicitud ?? {}, a.intenciones ?? '', a.acepta_intenciones]);
          setNombre((n) => n || a.solicitud?.contacto_nombre || '');
          setEnNombreDe((n) => n || a.solicitud?.en_nombre_de || '');
        }
      },
      () => setAbierto({ error: 'red' }),
    );
  }, [api, token]);
  useEffect(cargar, [cargar]);

  /** Lo que pasa con cada respuesta del servidor. */
  const tras = (r: Respuesta) => {
    if (r.ok) return true;
    if (r.error === 'cambio') setAviso('c_cambio');
    else if (r.error === 'link_no_sirve') setAbierto({ error: 'link_no_sirve' });
    else if (r.error === 'evento_cancelado') setAviso('m_cancelado');
    else if (r.error === 'falta_aceptar') setAviso('c_faltaAceptar');
    else setAviso('m_noSeGuardo');
    cargar();
    return false;
  };
  const accion = async (fn: () => Promise<Respuesta>) => {
    setEnviando(true);
    setAviso('');
    try {
      if (tras(await fn())) cargar();
    } catch {
      setAviso('m_noSeGuardo');
    }
    setEnviando(false);
  };
  const guardar = async (v: Respuestas) => {
    const clave = JSON.stringify([v.solicitud, v.intenciones, v.acepta]);
    if (clave === guardado.current) return;
    setGuardando(true);
    try {
      const r = await api.clienteGuardar(token, v.solicitud, v.intenciones, v.acepta);
      if (r.ok) {
        guardado.current = clave;
        setGuardoAlgo(true);
      } else tras(r);
    } catch {
      setAviso('m_noSeGuardo');
    } finally {
      setGuardando(false);
    }
  };

  const idioma = (
    <button type="button" className="link alinear-izq" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>
      {t('m_idioma')}
    </button>
  );
  if (!abierto) return <p className="musico muted">{t('cargando')}</p>;
  if ('error' in abierto)
    return (
      <div className="musico">
        <div className="cab">
          <h1>{abierto.error === 'red' ? t('m_noSeGuardo') : t('m_linkNoSirve')}</h1>
          {abierto.error !== 'red' && <span className="datos">{t('c_linkNoSirveSub')}</span>}
        </div>
        {idioma}
      </div>
    );

  const a = abierto;
  const marca: Marca = { nombre: a.ministerio.nombre, logo: a.ministerio.marca?.logo, principal: a.ministerio.marca?.principal };
  const vivos = a.documentos.filter((d) => !d.reemplazado);
  const firmado = vivos.find((d) => d.tipo === 'contrato' && d.firma);
  const pendiente = a.evento_cancelado ? undefined : vivos.filter((d) => !d.aceptado_en).at(-1);
  const cancelado = a.evento_cancelado;

  // Pasos: 1 preguntas, 2 espera, 3 cotización, 4 contrato.
  const n = !a.enviada ? 1 : a.paso === 'por_cotizar' ? 2 : a.paso === 'cotizacion_enviada' || a.paso === 'cotizacion_aceptada' ? 3 : 4;
  const teToca = !cancelado && (!a.enviada || !!pendiente);

  return (
    <div className="musico">
      <div className="cab">
        <span className="eyebrow" style={marca.principal ? { color: marca.principal } : undefined}>
          {a.ministerio.nombre}
        </span>
        <h1>{t('c_titulo')}</h1>
        {!cancelado && (
          <div className="datos">
            <span>{t('c_paso', { n, de: 4 })}</span>
            <span>{a.paso === 'firmado' ? t('c_listo') : teToca ? t('c_teToca') : t('c_leToca')}</span>
          </div>
        )}
      </div>
      {cancelado && <p className="aviso">{t('m_cancelado')}</p>}
      {aviso && <p className="aviso">{t(aviso)}</p>}

      {!a.enviada && !cancelado && (
        <section className="stack-sm">
          <h2>{t('c_preguntas')}</h2>
          <p className="small muted">{t('c_preguntasSub')}</p>
          <Preguntas t={t} modo="cliente" valor={resp} onCambio={setResp} onSalir={guardar} textoRepertorio={a.ministerio.texto_repertorio} urlAviso={a.ministerio.url_aviso_privacidad} />
          <button
            type="button"
            className="btn"
            disabled={enviando || faltaAceptar(resp)}
            onClick={() =>
              accion(async () => {
                await guardar(resp);
                return api.clienteEnviar(token);
              })
            }
          >
            {t('c_enviar')}
          </button>
          {faltaAceptar(resp) && <span className="hint">{t('c_faltaAceptar')}</span>}
          <span className="hint" role="status">
            {guardando ? t('c_guardando') : guardoAlgo && JSON.stringify([resp.solicitud, resp.intenciones, resp.acepta]) === guardado.current ? `● ${t('c_borradorGuardado')}` : ''}
          </span>
        </section>
      )}

      {a.enviada && !pendiente && !cancelado && a.paso !== 'firmado' && (
        <p className="aviso-version">{a.paso === 'por_cotizar' ? t('c_recibimos') : a.paso === 'cotizacion_aceptada' || a.paso === 'firmado_con_cambio' ? t('c_esperaContrato') : t('c_recibimos')}</p>
      )}

      {pendiente && vistaPendiente(pendiente)}

      {firmado && (
        <section className="stack-sm">
          <h2>{t('c_loFirmado')}</h2>
          <Documento doc={firmado} marca={marca} />
          <button type="button" className="btn ghost alinear-izq" onClick={() => descargarPdf(firmado, marca)}>
            {t('c_descargarPdf')}
          </button>
        </section>
      )}
      {firmado && !cancelado && a.datos_hoy && <DatosDeHoy d={a.datos_hoy} t={t} lang={lang} />}
      {idioma}
    </div>
  );

  // Una función, no un componente: así el cuadro de firma no se reinicia en cada tecla.
  function vistaPendiente(d: Doc) {
    if (d.tipo === 'cotizacion')
      return (
        <section className="stack-sm">
          <h2>{t('c_cotizacion', { n: d.numero })}</h2>
          <Documento doc={d} marca={marca} />
          <div className="row flexwrap">
            <button type="button" className="btn" disabled={enviando} onClick={() => accion(() => api.clienteAceptar(token, d.numero, d.huella))}>
              {t('c_aceptoCotizacion')}
            </button>
            <button type="button" className="btn ghost" onClick={() => descargarPdf(d, marca)}>
              {t('c_descargarPdf')}
            </button>
          </div>
        </section>
      );
    const faltan = [!nombre.trim() && t('c_faltaNombre'), !enNombreDe.trim() && t('c_faltaEnNombreDe'), !trazo && t('c_faltaTrazo')].filter(Boolean);
    const listo = faltan.length === 0;
    return (
      <section className="stack-sm">
        <h2>{t('c_contrato', { n: d.numero })}</h2>
        <Documento doc={d} marca={marca} />
        <label className="field">
          <span>{t('c_tuNombre')}</span>
          <input value={nombre} maxLength={120} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <label className="field">
          <span>{t('c_enNombreDe')}</span>
          <input value={enNombreDe} maxLength={200} onChange={(e) => setEnNombreDe(e.target.value)} />
        </label>
        <Firma key={`${d.numero}-${vuelta}`} t={t} onCambio={setTrazo} />
        <button
          type="button"
          className="btn"
          disabled={!listo || enviando}
          onClick={() => accion(() => api.clienteFirmar(token, d.numero, d.huella, { nombre: nombre.trim(), en_nombre_de: enNombreDe.trim(), trazo: trazo!, dispositivo: idNavegador(a.ministerio.id) }))}
        >
          {t('c_acepto')}
        </button>
        {!listo && <span className="hint">{t('c_faltaFirmar', { x: faltan.join(', ') })}</span>}
      </section>
    );
  }
}

const HORARIOS = ['llegada', 'montaje', 'prueba', 'participacion'] as const;

/** "Datos de hoy" (bloque 2): lo vigente del evento y los horarios del rider emitido. Cambian sin firma nueva (R5). */
function DatosDeHoy({ d, t, lang }: { d: DatosHoy; t: T; lang: Lang }) {
  const horas = HORARIOS.filter((k) => d.rider?.horarios?.[k]);
  return (
    <section className="stack-sm card">
      <h2>{t('c_datosHoy')}</h2>
      <p className="small muted">{t('c_datosHoySub')}</p>
      <dl className="respuestas-cliente">
        {d.evento?.fecha && (
          <div>
            <dt>{t('c_hoyFecha')}</dt>
            <dd>{fechaCorta(d.evento.fecha, d.evento.fecha_fin, lang)}</dd>
          </div>
        )}
        {d.evento?.lugar && (
          <div>
            <dt>{t('c_hoyLugar')}</dt>
            <dd>{d.evento.lugar}</dd>
          </div>
        )}
        {horas.map((k) => (
          <div key={k}>
            <dt>{t(`c_h_${k}`)}</dt>
            <dd>{d.rider!.horarios![k]}</dd>
          </div>
        ))}
      </dl>
      <p className="hint">{d.rider ? t('c_riderVersion', { n: d.rider.numero, f: d.rider.emitida_en.slice(0, 10) }) : t('c_sinRider')}</p>
    </section>
  );
}
