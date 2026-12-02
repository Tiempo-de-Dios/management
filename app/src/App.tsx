// Management: entrar, elegir ministerio y las secciones. La página del músico (#/r/… y #/p/…) no pide cuenta.
import { useEffect, useMemo, useState } from 'react';
import { apiDemo, reiniciarDemo } from './api-demo';
import { apiSupabase } from './api-supabase';
import type { Api, MinisterioFila, Sesion } from './api';
import { AjustesContratacion } from './AjustesContratacion';
import { Cliente } from './Cliente';
import { Coordinadores } from './Coordinadores';
import { Entrar, SinMinisterio } from './Entrar';
import { EventoPantalla } from './Evento';
import { makeT, type Lang } from './i18n';
import { Integrantes } from './Integrantes';
import { Musico } from './Musico';
import { Tablero } from './Tablero';
import { AppCtx, Ico, Seg, useApp } from './ui';

// Sin Supabase configurado, la app corre en modo demo (datos de prueba en este navegador).
// shortcut: el código de la demo (PGlite, ~400 KB de JS) también viaja en la versión con Supabase; si pesa, cargarlo con import() dinámico.
const api: Api = import.meta.env.VITE_SUPABASE_URL ? apiSupabase : apiDemo;

type Ruta =
  | { v: 'eventos' }
  | { v: 'evento'; id: string }
  | { v: 'integrantes' }
  | { v: 'coordinadores' }
  | { v: 'ajustes' }
  | { v: 'musico'; tipo: 'grupo' | 'personal'; t: string }
  | { v: 'cliente'; t: string };

function leerRuta(): Ruta {
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = [h.slice(0, h.indexOf('/') < 0 ? h.length : h.indexOf('/')), h.slice(h.indexOf('/') + 1)];
  if (a === 'r' && b) return { v: 'musico', tipo: 'grupo', t: decodeURIComponent(b) };
  if (a === 'p' && b) return { v: 'musico', tipo: 'personal', t: decodeURIComponent(b) };
  if (a === 'c' && b) return { v: 'cliente', t: decodeURIComponent(b) };
  if (a === 'evento' && b) return { v: 'evento', id: b };
  if (a === 'integrantes') return { v: 'integrantes' };
  if (a === 'coordinadores') return { v: 'coordinadores' };
  if (a === 'ajustes') return { v: 'ajustes' };
  return { v: 'eventos' };
}
export const ir = (h: string) => {
  location.hash = h;
};

const guardado = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const guardar = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* sin almacenamiento: no se recuerda */
  }
};

export function App() {
  const [ruta, setRuta] = useState(leerRuta);
  const [lang, setLangState] = useState<Lang>(() => (guardado('mg-idioma') === 'en' ? 'en' : 'es'));
  useEffect(() => {
    const f = () => {
      setRuta(leerRuta());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const ctx = useMemo(
    () => ({
      t: makeT(lang),
      lang,
      api,
      setLang: (l: Lang) => {
        guardar('mg-idioma', l);
        setLangState(l);
      },
    }),
    [lang],
  );
  return (
    <AppCtx.Provider value={ctx}>
      {ruta.v === 'musico' ? <Musico tipo={ruta.tipo} token={ruta.t} /> : ruta.v === 'cliente' ? <Cliente token={ruta.t} /> : <ConCuenta ruta={ruta} />}
    </AppCtx.Provider>
  );
}

function ConCuenta({ ruta }: { ruta: Exclude<Ruta, { v: 'musico' } | { v: 'cliente' }> }) {
  const { t, api } = useApp();
  const [sesion, setSesion] = useState<Sesion | null | undefined>(undefined);
  const [mins, setMins] = useState<MinisterioFila[] | undefined>(undefined);
  const [error, setError] = useState('');
  const [actualId, setActualId] = useState(() => guardado('mg-ministerio') ?? '');

  const cargar = async () => {
    setError('');
    try {
      const s = await api.sesion();
      setSesion(s);
      setMins(s ? await api.ministerios() : undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error)
    return (
      <div className="wrap contenido stack-sm">
        <p className="aviso">{t('error', { m: error })}</p>
        <button type="button" className="btn alinear-izq" onClick={cargar}>
          {t('reintentar')}
        </button>
      </div>
    );
  if (sesion === undefined || (sesion && !mins)) return <p className="wrap contenido muted">{t('cargando')}</p>;
  if (!sesion) return <Entrar alEntrar={cargar} />;
  if (!mins?.length) return <SinMinisterio alCrear={cargar} />;

  const actual = mins.find((m) => m.id === actualId) ?? mins[0];
  const elegir = (id: string) => {
    guardar('mg-ministerio', id);
    setActualId(id);
    ir('#/');
  };
  const secciones = [
    { v: 'eventos', h: '#/', c: 'var(--flame)', ico: 'eventos', txt: t('eventos') },
    { v: 'integrantes', h: '#/integrantes', c: 'var(--sea)', ico: 'integrantes', txt: t('integrantes') },
    { v: 'coordinadores', h: '#/coordinadores', c: 'var(--lav)', ico: 'llave', txt: t('coordinadores') },
    { v: 'ajustes', h: '#/ajustes', c: 'var(--sol)', ico: 'ajustes', txt: t('ajustes') },
  ] as const;
  const activa = ruta.v === 'evento' ? 'eventos' : ruta.v;
  const salir = async () => {
    await api.salir();
    setSesion(null);
  };

  return (
    <div className="shell">
      <aside className="side" aria-label={t('app')}>
        <button type="button" className="marca" onClick={() => ir('#/')}>
          {t('app')}
          <span className="marca-sub">{t('marcaSub')}</span>
        </button>
        <div className="side-min">
          <span className="side-label">{t('ministerio')}</span>
          {mins.length > 1 ? (
            <select className="sel-min" value={actual.id} onChange={(e) => elegir(e.target.value)} aria-label={t('ministerio')}>
              {mins.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          ) : (
            <span className="nombre-min">{actual.nombre}</span>
          )}
          <span className="hint">{actual.rol === 'lider' ? t('rolLider') : t('rolCoordinador')}</span>
        </div>
        <nav className="areanav">
          {secciones.map((s) => (
            <button key={s.v} type="button" style={{ ['--c' as string]: s.c }} aria-current={activa === s.v ? 'page' : undefined} onClick={() => ir(s.h)}>
              <span className="ic">
                <Ico n={s.ico} />
              </span>
              {s.txt}
            </button>
          ))}
        </nav>
        <Pie sesion={sesion} salir={salir} />
      </aside>
      <div className="maincol">
        <header className="movil-top">
          <span className="marca">{t('app')}</span>
          {mins.length > 1 ? (
            <select className="sel-min" value={actual.id} onChange={(e) => elegir(e.target.value)} aria-label={t('ministerio')}>
              {mins.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          ) : (
            <span className="nombre-min">{actual.nombre}</span>
          )}
          <button type="button" className="btn-tema" onClick={salir} aria-label={t('salir')} title={t('salir')}>
            <Ico n="salir" />
          </button>
        </header>
        {ruta.v === 'eventos' && <Tablero ministerio={actual} />}
        {ruta.v === 'evento' && (
          <EventoPantalla
            ministerio={actual}
            eventoId={ruta.id}
            otros={mins.filter((m) => m.id !== actual.id).map((m) => m.id)}
            alCambiar={(id) => {
              guardar('mg-ministerio', id);
              setActualId(id);
            }}
          />
        )}
        {ruta.v === 'integrantes' && <Integrantes ministerio={actual} />}
        {ruta.v === 'coordinadores' && <Coordinadores ministerio={actual} />}
        {ruta.v === 'ajustes' && <AjustesContratacion ministerio={actual} />}
        {/* En celular la barra lateral no se ve: idioma, cuenta y demo van al final de la página. */}
        <div className="wrap solo-movil">
          <Pie sesion={sesion} salir={salir} />
        </div>
        <nav className="barramovil">
          {secciones.map((s) => (
            <button key={s.v} type="button" style={{ ['--c' as string]: s.c }} aria-current={activa === s.v ? 'page' : undefined} onClick={() => ir(s.h)}>
              <span className="ic">
                <Ico n={s.ico} />
              </span>
              {s.txt}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

function Pie({ sesion, salir }: { sesion: Sesion; salir: () => void }) {
  const { t, lang, setLang, api } = useApp();
  return (
    <div className="side-pie">
      <Seg
        label="Idioma"
        value={lang}
        onChange={setLang}
        options={[
          { v: 'es', label: 'ES' },
          { v: 'en', label: 'EN' },
        ]}
      />
      <span className="small muted">{sesion.correo}</span>
      <button type="button" className="link" onClick={salir}>
        {t('salir')}
      </button>
      {api.modo === 'demo' && (
        <>
          <span className="hint">{t('demoAviso')}</span>
          <button type="button" className="link" onClick={reiniciarDemo}>
            {t('reiniciarDemo')}
          </button>
        </>
      )}
    </div>
  );
}
