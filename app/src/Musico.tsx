// Página del músico (plan, archivo 22): sin cuenta. Toca su nombre y contesta "Voy" o "No puedo".
// La página muestra solo nombres; nunca respuestas, notas ni teléfonos de otros.
import { useEffect, useState } from 'react';
import type { Abierto, EstadoInv } from './api';
import { esError, fechaCorta, idiomaDelTelefono, textoCambio, textoMiRespuesta, urlMapa } from './estado';
import { makeT, type Lang } from './i18n';
import { useApp } from './ui';

const claveDisp = (ministerioId: string) => `disp:${ministerioId}`;
const claveElegido = (ministerioId: string) => `elegido:${ministerioId}`;
const leer = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const escribir = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* sin almacenamiento: se elige el nombre cada vez */
  }
};
/** El id de este navegador para ese ministerio (el servidor solo guarda su huella). */
export function idNavegador(ministerioId: string) {
  let d = leer(claveDisp(ministerioId));
  if (!d) {
    d = crypto.randomUUID();
    escribir(claveDisp(ministerioId), d);
  }
  return d;
}

export function Musico({ tipo, token }: { tipo: 'grupo' | 'personal'; token: string }) {
  const { api } = useApp();
  const [lang, setLang] = useState<Lang>(() => idiomaDelTelefono(navigator.language));
  const t = makeT(lang);
  const [abierto, setAbierto] = useState<Abierto | { error: string } | null>(null);
  const [elegido, setElegido] = useState<string | null>(null);
  const [noEsYo, setNoEsYo] = useState(false);
  const [mia, setMia] = useState<{ estado?: EstadoInv; contestoOtro?: boolean }>({});
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [gracias, setGracias] = useState(false);

  useEffect(() => {
    api.linkAbrir(token, tipo).then(
      (r) => {
        setAbierto(r);
        if (!esError(r)) {
          // Con el link personal el nombre ya viene elegido; con el del grupo, el que recuerda este navegador.
          const recordado = r.elegido ?? leer(claveElegido(r.ministerio.id));
          if (recordado && r.comitiva.some((c) => c.membresiaId === recordado)) setElegido(recordado);
        }
      },
      () => setAbierto({ error: 'red' }),
    );
  }, [api, token, tipo]);

  useEffect(() => {
    if (!abierto || esError(abierto) || !elegido) return setMia({});
    api.linkMiInvitacion(token, tipo, elegido, idNavegador(abierto.ministerio.id)).then(setMia, () => setMia({}));
  }, [api, abierto, elegido, token, tipo]);

  const idioma = (
    <button type="button" className="link alinear-izq" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>
      {t('m_idioma')}
    </button>
  );

  if (!abierto) return <p className="musico muted">{t('cargando')}</p>;
  if (esError(abierto)) {
    const k = abierto.error === 'evento_cancelado' ? 'm_cancelado' : abierto.error === 'ya_no_estas' ? 'm_yaNoEstas' : abierto.error === 'red' ? 'm_noSeGuardo' : 'm_linkNoSirve';
    return (
      <div className="musico">
        <div className="cab">
          <h1>{t(k)}</h1>
          {k === 'm_linkNoSirve' && <span className="datos">{t('m_linkNoSirveSub')}</span>}
        </div>
        {idioma}
      </div>
    );
  }

  const { evento: e, ministerio } = abierto;
  const persona = abierto.comitiva.find((c) => c.membresiaId === elegido);
  const cambios = textoCambio(abierto.cambioAnterior, e, lang);
  const miRespuesta = textoMiRespuesta(mia.estado);
  const elegirOtro = () => {
    setElegido(null);
    setNoEsYo(true);
    setGracias(false);
    setNota('');
  };

  const contestar = async (respuesta: 'voy' | 'no_puedo') => {
    if (!elegido) return;
    setEnviando(true);
    setAviso('');
    try {
      const r = await api.linkContestar({ t: token, tipo, membresiaId: elegido, respuesta, nota, dispositivo: idNavegador(ministerio.id), noEsYo });
      if ('error' in r) setAviso(r.error === 'ya_no_estas' ? t('m_yaNoEstas') : r.error === 'no_estas_en_la_comitiva' ? t('m_noEstas') : t('m_linkNoSirve'));
      else {
        escribir(claveElegido(ministerio.id), elegido);
        setMia({ estado: respuesta === 'voy' ? 'confirmo' : 'declino', contestoOtro: false });
        setGracias(true);
        setNoEsYo(false);
      }
    } catch {
      setAviso(t('m_noSeGuardo'));
    }
    setEnviando(false);
  };

  return (
    <div className="musico">
      <div className="cab">
        <span className="eyebrow">
          {ministerio.nombre}
        </span>
        <h1>{e.nombre}</h1>
        <div className="datos">
          {e.fecha && <span>{fechaCorta(e.fecha, e.fechaFin, lang)}</span>}
          {e.lugar && (
            <a href={urlMapa(e.lugar)} target="_blank" rel="noopener noreferrer" aria-label={t('m_mapa', { l: e.lugar })}>
              {e.lugar} ↗
            </a>
          )}
          {e.horaLlegada && <span>{t('m_llegada', { h: e.horaLlegada })}</span>}
        </div>
      </div>
      {e.notas && (
        <section className="stack-xs">
          <h2>{t('m_notas')}</h2>
          <p className="nota-evento">{e.notas}</p>
        </section>
      )}
      {cambios.length > 0 && (
        <div className="aviso stack-xs">
          {cambios.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      )}

      {!persona ? (
        <section className="stack-sm">
          <h2>{t('m_tocaTuNombre')}</h2>
          <div className="nombres">
            {abierto.comitiva.map((c) => (
              <button key={c.membresiaId} type="button" onClick={() => setElegido(c.membresiaId)}>
                <b>{c.nombre}</b>
                {c.instrumento && <span>{c.instrumento}</span>}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="stack-sm">
          <div className="row-between">
            <h2>{persona.nombre}</h2>
            {tipo === 'grupo' && (
              <button type="button" className="link" onClick={elegirOtro}>
                {t('m_noEres', { n: persona.nombre })}
              </button>
            )}
          </div>
          {mia.contestoOtro && <p className="aviso">{t('m_contestoOtro')}</p>}
          {gracias && <p className="aviso-version">{t('m_gracias')}</p>}
          {miRespuesta === 'reconfirmar' && <p className="aviso">{t('m_reconfirmar')}</p>}
          {(miRespuesta === 'voy' || miRespuesta === 'no_puedo') && (
            <p className="small muted">
              {t('m_tuRespuesta', { r: miRespuesta === 'no_puedo' ? t('m_noPuedo') : t('m_voy') })} · {t('m_cambiar')}
            </p>
          )}
          <h3>{t('m_hola')}</h3>
          <label className="field">
            <span>{t('m_nota')}</span>
            <textarea value={nota} onChange={(ev) => setNota(ev.target.value)} placeholder={t('m_notaEj')} maxLength={500} />
          </label>
          <div className="respuestas">
            <button type="button" className={'btn' + (mia.estado === 'confirmo' ? ' elegida' : '')} disabled={enviando} onClick={() => contestar('voy')}>
              {t('m_voy')}
            </button>
            <button type="button" className={'btn no' + (mia.estado === 'declino' ? ' elegida' : '')} disabled={enviando} onClick={() => contestar('no_puedo')}>
              {t('m_noPuedo')}
            </button>
          </div>
          {aviso && <p className="aviso">{aviso}</p>}
        </section>
      )}
      {idioma}
    </div>
  );
}
