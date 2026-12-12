// Componentes visuales de Management, con el diseño TdD de Riders.
// shortcut: Pagina, Seg y los íconos se copiaron de app-riders/app/src/ui.tsx y se mantienen iguales a mano;
// si difieren de Riders más de una vez, pasarlos a un paquete compartido.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Api } from './api';
import type { Lang, T } from './i18n';

export interface Ctx {
  t: T;
  lang: Lang;
  setLang: (l: Lang) => void;
  api: Api;
}
export const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

/** Una página con su encabezado (lineamientos TdD 5.2): etiqueta y título a la izquierda; datos y acciones a la derecha. */
export function Pagina({
  tag,
  titulo,
  sub,
  acciones,
  volver,
  children,
}: {
  tag: string;
  titulo: ReactNode;
  sub?: ReactNode;
  acciones?: ReactNode;
  volver?: { texto: string; onClick: () => void };
  children: ReactNode;
}) {
  return (
    <div className="pagina">
      <header className="band">
        <div className="wrap band-in">
          <div className="band-titulo">
            <div className="band-arriba">
              {volver && (
                <button type="button" className="band-volver" onClick={volver.onClick}>
                  <Ico n="flechaIzq" /> {volver.texto}
                </button>
              )}
              <span className="eyebrow">{tag}</span>
            </div>
            {typeof titulo === 'string' ? <h1>{titulo}</h1> : titulo}
          </div>
          {(sub || acciones) && (
            <div className="band-lado">
              {sub && <div className="band-sub">{sub}</div>}
              {acciones && <div className="band-acciones">{acciones}</div>}
            </div>
          )}
        </div>
      </header>
      <main className="wrap contenido">{children}</main>
    </div>
  );
}

export function Seg<V extends string>({ value, options, onChange, label }: { value: V | undefined; options: { v: V; label: string }[]; onChange: (v: V) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.v} className={value === o.v ? 'on' : ''} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

export function Vacio({ icono, titulo, sub, children }: { icono: keyof typeof ICONOS; titulo: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <span className="eic">
        <Ico n={icono} />
      </span>
      <strong>{titulo}</strong>
      {sub && <p>{sub}</p>}
      {children}
    </div>
  );
}

/** La palabra destacada de un título (lineamientos 4.4): en Flame, sin cursiva, una sola por título. Igual que en Riders. */
export function conEm(texto: string, palabra: string): ReactNode {
  const i = palabra ? texto.indexOf(palabra) : -1;
  if (i < 0) return texto;
  return (
    <>
      {texto.slice(0, i)}
      <em>{palabra}</em>
      {texto.slice(i + palabra.length)}
    </>
  );
}

/** Cierra una ventana con la tecla Escape. */
export function useEscape(cerrar: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [cerrar]);
}

/**
 * Una acción del servidor: una a la vez (un doble clic no la repite) y, si falla, el error queda a la vista.
 * `correr` regresa true si salió bien. `aviso` se pinta donde se quiera que salga el error.
 */
export function useAccion() {
  const { t } = useApp();
  const corriendo = useRef(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const correr = useCallback(async (fn: () => Promise<unknown>) => {
    if (corriendo.current) return false;
    corriendo.current = true;
    setGuardando(true);
    setError('');
    try {
      await fn();
      return true;
    } catch (e) {
      setError((e as Error).message || 'error');
      return false;
    } finally {
      corriendo.current = false;
      setGuardando(false);
    }
  }, []);
  const aviso = error ? <p className="aviso">{t('error', { m: error })}</p> : null;
  return { guardando, correr, aviso };
}

/** Ventana de confirmación (manual 4.12). */
export function Confirmar({ texto, si, no, peligro, onSi, onNo }: { texto: string; si: string; no: string; peligro?: boolean; onSi: () => void; onNo: () => void }) {
  useEscape(onNo);
  return (
    <div className="modal-fondo" role="presentation" onClick={onNo}>
      <div className="modal stack-sm" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <p>{texto}</p>
        <div className="row flexwrap">
          <button type="button" className={peligro ? 'btn peligro-lleno' : 'btn'} onClick={onSi} autoFocus>
            {si}
          </button>
          <button type="button" className="btn ghost" onClick={onNo}>
            {no}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Pide confirmación con una promesa: `if (await pedir('¿Seguro?')) …`. Pinta la ventana con `ventana`. */
export function useConfirmar() {
  const { t } = useApp();
  const [pend, setPend] = useState<{ texto: string; si: string; peligro?: boolean; ok: (v: boolean) => void } | null>(null);
  const pedir = useCallback(
    (texto: string, opc: { si?: string; peligro?: boolean } = {}) =>
      new Promise<boolean>((ok) => setPend({ texto, si: opc.si ?? t('guardar'), peligro: opc.peligro, ok })),
    [t],
  );
  const ventana = pend && (
    <Confirmar
      texto={pend.texto}
      si={pend.si}
      no={t('cancelar')}
      peligro={pend.peligro}
      onSi={() => {
        pend.ok(true);
        setPend(null);
      }}
      onNo={() => {
        pend.ok(false);
        setPend(null);
      }}
    />
  );
  return { pedir, ventana };
}

/** Carga algo del servidor y lo vuelve a cargar con `recargar()`. */
export function useCarga<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [estado, setEstado] = useState<{ datos?: T; error?: string; cargando: boolean }>({ cargando: true });
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    let vivo = true;
    setEstado((e) => ({ ...e, cargando: true }));
    fn().then(
      (datos) => vivo && setEstado({ datos, cargando: false }),
      (e: Error) => vivo && setEstado({ error: e.message, cargando: false }),
    );
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, vuelta]);
  return { ...estado, recargar: () => setVuelta((v) => v + 1) };
}

const ICONOS = {
  flechaIzq: <path d="M19 12H5M12 19l-7-7 7-7" />,
  flechaDer: <path d="M5 12h14M12 5l7 7-7 7" />,
  mas: <path d="M12 5v14M5 12h14" />,
  eventos: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  integrantes: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19.5c.8-3.3 3.2-5 6-5s5.2 1.7 6 5" />
      <circle cx="17" cy="9.5" r="2.4" />
      <path d="M16 14.6c2.4 0 4.2 1.4 5 4.4" />
    </>
  ),
  llave: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M10.8 12.2 20 3M17 6l3 3M14 9l2 2" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  copiar: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h8" />
    </>
  ),
  mensaje: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  alerta: <path d="M12 3 2.5 20h19L12 3zM12 10v4M12 17.5v.5" />,
  basura: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  reloj: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  salir: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  ajustes: <path d="M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" />,
} as const;

export function Ico({ n }: { n: keyof typeof ICONOS }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONOS[n]}
    </svg>
  );
}
