// Las preguntas del link (plan, punto 17). Las usan el cliente en su link y el equipo cuando llena la solicitud por él (R6).
import { PREGUNTAS, type LlaveSolicitud, type Solicitud } from './contratacion';
import { urlWeb } from './estado';
import type { T } from './i18n';
import { Field, Seg } from './ui';

export interface Respuestas {
  solicitud: Solicitud;
  intenciones: string;
  acepta: boolean | null;
}

export function Preguntas({
  t,
  modo,
  valor,
  onCambio,
  onSalir,
  textoRepertorio,
  urlAviso,
}: {
  t: T;
  modo: 'cliente' | 'equipo';
  valor: Respuestas;
  onCambio: (v: Respuestas) => void;
  /** Al salir de un campo (el cliente guarda ahí). */
  onSalir?: (v: Respuestas) => void;
  textoRepertorio: string;
  urlAviso: string;
}) {
  const s = valor.solicitud;
  const aviso = urlWeb(urlAviso);
  const poner = (k: LlaveSolicitud, v: string, guardar = false) => {
    const nuevo = { ...valor, solicitud: { ...s, [k]: v } };
    onCambio(nuevo);
    if (guardar) onSalir?.(nuevo);
  };
  const salir = () => onSalir?.(valor);

  return (
    <div className="stack-sm preguntas">
      {PREGUNTAS.map((p) =>
        p.tipo === 'responde' || p.tipo === 'cubre' ? (
          <div className="field" key={p.llave}>
            <span>{t(p.etiqueta)}</span>
            <Seg
              label={t(p.etiqueta)}
              value={s[p.llave] || undefined}
              onChange={(v) => poner(p.llave, v, true)}
              options={
                p.tipo === 'responde'
                  ? [
                      { v: 'si', label: t('p_si') },
                      { v: 'no', label: t('p_no') },
                      { v: 'no_se', label: t('p_noSe') },
                    ]
                  : [
                      { v: 'organizador', label: t('p_organizador') },
                      { v: 'ministerio', label: t('p_ministerio') },
                      { v: 'no_se', label: t('p_noSe') },
                    ]
              }
            />
          </div>
        ) : (
          <Field key={p.llave} label={t(p.etiqueta)}>
            <input
              type={p.tipo === 'fecha' ? 'date' : p.tipo === 'telefono' ? 'tel' : 'text'}
              value={s[p.llave] ?? ''}
              maxLength={2000}
              onChange={(e) => poner(p.llave, e.target.value)}
              onBlur={salir}
            />
          </Field>
        ),
      )}
      <Field label={t('p_intenciones')} hint={t('p_intencionesSub')}>
        <textarea value={valor.intenciones} maxLength={2000} onChange={(e) => onCambio({ ...valor, intenciones: e.target.value })} onBlur={salir} />
      </Field>
      {textoRepertorio && <p className="small muted">{textoRepertorio}</p>}
      {valor.intenciones.trim() && (
        <label className="check">
          <input
            type="checkbox"
            checked={valor.acepta === true}
            onChange={(e) => {
              const nuevo = { ...valor, acepta: e.target.checked };
              onCambio(nuevo);
              onSalir?.(nuevo);
            }}
          />
          <span>
            {modo === 'cliente' ? t('p_aceptoCliente') : t('p_aceptoEquipo')}
            {aviso && (
              <>
                {' '}
                <a href={aviso} target="_blank" rel="noopener noreferrer">
                  {t('p_aviso')}
                </a>
              </>
            )}
          </span>
        </label>
      )}
      <Field label={t('p_algo_mas')}>
        <textarea value={s.algo_mas ?? ''} maxLength={2000} onChange={(e) => poner('algo_mas', e.target.value)} onBlur={salir} />
      </Field>
    </div>
  );
}

/** ¿Falta marcar la casilla de las intenciones? */
export const faltaAceptar = (r: Respuestas) => !!r.intenciones.trim() && r.acepta !== true;
